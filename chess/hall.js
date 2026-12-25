import { DurableObject } from 'cloudflare:workers';
import { Chess } from './chess.mjs';
import { proofText, signer, checksum } from './wallet.mjs';

/* MoneyMomos Chess: one hall that holds every waiting table and every live game.
   The server owns the board, the clocks and the reconnect rule; phones only show them. */
const BACK = 90e3, TOTAL = 180e3, NOSHOW = 60e3, AWAY = 180e3, KEEP = 3600e3, STALE = 80e3;
const CLOCKS = [300, 600, 1800], MAX_TABLES = 300, LIVE = ['w', 'b'], other = s => s === 'w' ? 'b' : 'w', idx = s => s === 'w' ? 0 : 1;
const uid = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => (b % 36).toString(36)).join('');
const cleanName = s => String(s || '').normalize('NFKC').replace(/[^\p{L}\p{N}_ .\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 18);

export class Hall extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.tables = new Map(); this.games = new Map(); this.boards = new Map(); this.rate = new Map();
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS wallets (pid TEXT PRIMARY KEY, addr TEXT NOT NULL, at INTEGER NOT NULL)');
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => { for (const [k, v] of await ctx.storage.list()) (k[0] === 't' ? this.tables : this.games).set(v.id, v) });
  }
  async fetch(req) {
    const u = new URL(req.url);
    if (u.pathname === '/tables') return Response.json(this.hallView(''));
    const pair = new WebSocketPair(); this.ctx.acceptWebSocket(pair[1]); let h = 'chess.moneymomos.com'; try { h = new URL(req.headers.get('Origin')).host } catch { } pair[1].serializeAttachment({ at: Date.now(), h });
    return new Response(null, { status: 101, webSocket: pair[0] });
  }
  /* ---------- sockets ---------- */
  who(ws) { try { return ws.deserializeAttachment() || {} } catch { return {} } }
  socks(f) { return this.ctx.getWebSockets().filter(w => w.readyState === 1 && f(this.who(w))) }
  tell(ws, m) { try { ws.send(JSON.stringify(m)) } catch { } }
  playing(pid) { for (const g of this.games.values()) if (!g.over && (g.w.pid === pid || g.b.pid === pid)) return g }
  tableOf(pid) { for (const t of this.tables.values()) if (t.pid === pid) return t }
  walletOf(pid) { return this.ctx.storage.sql.exec('SELECT addr FROM wallets WHERE pid = ?', pid).toArray()[0]?.addr || '' }
  hallView(pid) {
    const now = Date.now(), list = [...this.tables.values()].sort((a, b) => a.at - b.at).map(t => ({ id: t.id, name: t.name, face: t.face, clock: t.clock, waited: Math.round((now - t.at) / 1000), away: !!t.off, mine: !!pid && t.pid === pid }));
    const g = pid && this.playing(pid); let live = 0; for (const x of this.games.values()) if (!x.over) live++;
    return { t: 'hall', tables: list, live, game: g ? g.id : '' };
  }
  sendHall() { for (const w of this.socks(a => a.pid && !a.g)) this.tell(w, this.hallView(this.who(w).pid)) }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 600) return ws.close(1009, 'too big');
    const now = Date.now(), r = this.rate.get(ws) || { n: 0, t: now }; if (now - r.t > 5000) { r.n = 0; r.t = now } if (++r.n > 40) return ws.close(1008, 'too fast'); this.rate.set(ws, r);
    let m; try { m = JSON.parse(raw) } catch { return } if (!m || typeof m !== 'object') return; const a = this.who(ws);
    if (m.t === 'hi') {
      if (!/^[a-z0-9]{32}$/.test(m.pid || '')) return ws.close(1008, 'no id');
      const g = m.g ? this.games.get(String(m.g)) : null, side = g && LIVE.find(s => g[s].pid === m.pid);
      if (m.g && !side) return this.tell(ws, { t: 'none' });
      ws.serializeAttachment({ pid: m.pid, g: side ? g.id : '', at: now, h: a.h });
      if (side) { await this.arrive(g, side); return }
      this.tell(ws, { t: 'wallet', addr: this.walletOf(m.pid) });
      const t = this.tableOf(m.pid); if (t?.off) { t.off = 0; await this.putT(t); this.sendHall(); await this.plan() } else this.tell(ws, this.hallView(m.pid)); return;
    }
    if (!a.pid) return;
    if (a.g) return this.play(ws, a, m);
    /* a wallet counts only after its owner signed our one-time text; the browser's word is never enough */
    if (m.t === 'prove') { const addr = checksum(m.addr); if (!addr) return this.tell(ws, { t: 'no', why: 'wallet' }); const p = { addr, n: uid(20), at: now }; ws.serializeAttachment({ ...a, p }); return this.tell(ws, { t: 'sign', addr, text: proofText(a.h, p) }) }
    if (m.t === 'signed') { const p = a.p; ws.serializeAttachment({ ...a, p: undefined }); if (!p || now - p.at > 600e3 || signer(proofText(a.h, p), m.sig) !== p.addr) return this.tell(ws, { t: 'no', why: 'wallet' });
      this.ctx.storage.sql.exec('INSERT OR REPLACE INTO wallets (pid, addr, at) VALUES (?, ?, ?)', a.pid, p.addr, now); for (const w of this.socks(x => x.pid === a.pid && !x.g)) this.tell(w, { t: 'wallet', addr: p.addr, fresh: true }); return }
    if (m.t === 'unwallet') { this.ctx.storage.sql.exec('DELETE FROM wallets WHERE pid = ?', a.pid); for (const w of this.socks(x => x.pid === a.pid && !x.g)) this.tell(w, { t: 'wallet', addr: '' }); return }
    if (m.t === 'open') {
      const name = cleanName(m.name); if (!name) return this.tell(ws, { t: 'no', why: 'name' }); if (this.playing(a.pid)) return this.tell(ws, this.hallView(a.pid));
      const old = this.tableOf(a.pid); if (old) await this.dropT(old); if (this.tables.size >= MAX_TABLES) return this.tell(ws, { t: 'no', why: 'full' });
      const t = { id: uid(8), pid: a.pid, name, face: this.face(m.face), clock: CLOCKS.includes(m.clock) ? m.clock : 600, at: now, off: 0 }; this.tables.set(t.id, t); await this.putT(t); this.sendHall(); return;
    }
    if (m.t === 'close') { const t = this.tableOf(a.pid); if (t) { await this.dropT(t); this.sendHall() } return }
    if (m.t === 'sit') {
      const t = this.tables.get(String(m.id)), name = cleanName(m.name); if (!name) return this.tell(ws, { t: 'no', why: 'name' }); if (!t) return this.tell(ws, { t: 'no', why: 'gone' }); if (t.pid === a.pid) return this.tell(ws, { t: 'no', why: 'own' }); if (this.playing(a.pid)) return this.tell(ws, this.hallView(a.pid));
      const mine = this.tableOf(a.pid); if (mine) await this.dropT(mine); await this.dropT(t);
      const host = { pid: t.pid, name: t.name, face: t.face }, guest = { pid: a.pid, name, face: this.face(m.face) }, flip = crypto.getRandomValues(new Uint8Array(1))[0] & 1;
      const g = { id: uid(12), clock: t.clock, w: flip ? host : guest, b: flip ? guest : host, moves: [], used: [0, 0], at: now, turnAt: 0, on: { w: false, b: false }, came: { w: false, b: false }, off: { w: 0, b: 0 }, lost: { w: 0, b: 0 }, draw: '', over: '', how: '', end: 0 };
      this.games.set(g.id, g); await this.putG(g);
      for (const w of this.socks(x => !x.g && (x.pid === host.pid || x.pid === guest.pid))) this.tell(w, { t: 'start', id: g.id, opp: this.who(w).pid === host.pid ? guest.name : host.name }); this.sendHall(); await this.plan();
    }
  }
  face(f) { return Number.isInteger(f) && f >= 0 && f < 12 ? f : 1 }
  async webSocketClose(ws) { this.rate.delete(ws); try { ws.close(1000) } catch { } await this.left(ws) }
  async webSocketError(ws) { this.rate.delete(ws); await this.left(ws) }
  async left(ws) {
    const a = this.who(ws); if (!a.pid) return; const now = Date.now(), still = this.ctx.getWebSockets().some(w => w !== ws && w.readyState === 1 && this.who(w).pid === a.pid && this.who(w).g === a.g); if (still) return;
    if (a.g) { const g = this.games.get(a.g), s = g && LIVE.find(s => g[s].pid === a.pid); if (!s || g.over || !g.on[s]) return; g.on[s] = false; g.off[s] = now; await this.putG(g); this.sendG(g); await this.plan() }
    else { const t = this.tableOf(a.pid); if (t && !t.off) { t.off = now; await this.putT(t); this.sendHall(); await this.plan() } }
  }

  /* ---------- a game ---------- */
  board(g) { let c = this.boards.get(g.id); if (!c) { c = new Chess(); for (const m of g.moves) c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }); this.boards.set(g.id, c) } return c }
  async arrive(g, s) {
    const now = Date.now(); if (!g.over) { if (g.off[s]) { g.lost[s] += now - g.off[s]; g.off[s] = 0 } g.on[s] = g.came[s] = true; if (!g.turnAt && g.came.w && g.came.b) g.turnAt = now; await this.putG(g); await this.plan() } this.sendG(g);
  }
  view(g, s) {
    const now = Date.now(), o = other(s), turn = g.moves.length % 2 ? 'b' : 'w', used = g.used.map(x => x / 1000); if (!g.over && g.turnAt) used[idx(turn)] += (now - g.turnAt) / 1000;
    const wait = !g.over && !g.on[o] ? (g.came[o] ? Math.max(1, Math.min(BACK, TOTAL - g.lost[o]) - (now - g.off[o])) : Math.max(1, NOSHOW - (now - g.at))) / 1000 : 0;
    return { t: 'g', id: g.id, me: s, name: g[s].name, face: g[s].face, opp: { name: g[o].name, face: g[o].face }, clock: g.clock, moves: g.moves, used, run: !!g.turnAt, gone: wait, came: g.came[o], left: Math.max(0, TOTAL - g.lost[s]) / 1000, draw: g.draw ? (g.draw === s ? 'me' : 'opp') : '', over: g.over, how: g.how };
  }
  sendG(g) { for (const w of this.socks(a => a.g === g.id)) { const s = LIVE.find(s => g[s].pid === this.who(w).pid); if (s) this.tell(w, this.view(g, s)) } }
  async finish(g, over, how) { const now = Date.now(); if (g.turnAt) { const i = g.moves.length % 2; g.used[i] = Math.min(g.clock * 1000, g.used[i] + now - g.turnAt) } g.over = over; g.how = how; g.end = now; g.draw = ''; this.boards.delete(g.id); await this.putG(g); this.sendG(g); this.sendHall(); await this.plan() }
  async play(ws, a, m) {
    const g = this.games.get(a.g); if (!g) return this.tell(ws, { t: 'none' }); const s = LIVE.find(s => g[s].pid === a.pid), now = Date.now(); if (!s || g.over) return this.sendG(g);
    if (m.t === 'move') {
      const c = this.board(g), i = idx(s), bad = () => this.tell(ws, { ...this.view(g, s), force: true });
      if (!g.turnAt || c.turn() !== s || m.n !== g.moves.length || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m.m || '')) return bad();
      if (g.used[i] + now - g.turnAt >= g.clock * 1000) return this.finish(g, other(s), 'time');
      const mv = c.move({ from: m.m.slice(0, 2), to: m.m.slice(2, 4), promotion: m.m[4] }); if (!mv) return bad();
      g.used[i] += now - g.turnAt; g.turnAt = now; g.moves.push(mv.from + mv.to + (mv.promotion || '')); if (g.draw && g.draw !== s) g.draw = '';
      if (c.in_checkmate()) { g.turnAt = 0; return this.finish(g, s, 'mate') } if (c.game_over()) { g.turnAt = 0; return this.finish(g, 'draw', c.in_stalemate() ? 'stalemate' : c.insufficient_material() ? 'few' : c.in_threefold_repetition() ? 'three' : 'fifty') }
      await this.putG(g); this.sendG(g); await this.plan(); return;
    }
    if (m.t === 'resign') return this.finish(g, g.moves.length < 2 ? 'void' : other(s), g.moves.length < 2 ? 'early' : 'resign');
    if (m.t === 'draw') { if (g.draw && g.draw !== s) return this.finish(g, 'draw', 'agreed'); if (g.draw === s || g.moves.length < 2 || g.asked === g.moves.length + s) return; g.asked = g.moves.length + s; g.draw = s; await this.putG(g); this.sendG(g); return }
    if (m.t === 'nodraw' && g.draw && g.draw !== s) { g.draw = ''; await this.putG(g); this.sendG(g) }
  }

  /* ---------- one timer for every deadline ---------- */
  due(g) { if (g.over) return g.end + KEEP; const d = []; for (const s of LIVE) { if (!g.came[s]) d.push(g.at + NOSHOW); else if (!g.on[s]) d.push(g.off[s] + Math.min(BACK, TOTAL - g.lost[s])) } if (g.turnAt) d.push(g.turnAt + g.clock * 1000 - g.used[g.moves.length % 2]); return Math.min(...d) }
  async plan() {
    let n = Infinity; for (const g of this.games.values()) n = Math.min(n, this.due(g)); for (const t of this.tables.values()) if (t.off) n = Math.min(n, t.off + AWAY);
    if (this.tables.size || [...this.games.values()].some(g => !g.over)) n = Math.min(n, Date.now() + 30e3); if (n < Infinity) await this.ctx.storage.setAlarm(Math.max(Date.now() + 50, n)); else await this.ctx.storage.deleteAlarm();
  }
  async alarm() {
    const now = Date.now(); let hall = false;
    /* a phone that lost signal never says goodbye: close sockets that stopped answering */
    for (const w of this.ctx.getWebSockets()) { const last = this.ctx.getWebSocketAutoResponseTimestamp(w)?.getTime() || 0, a = this.who(w); if (now - Math.max(last, a.at || 0) > STALE) { try { w.close(1001, 'quiet') } catch { } await this.left(w) } }
    for (const t of [...this.tables.values()]) if (t.off && now >= t.off + AWAY) { await this.dropT(t); hall = true }
    for (const g of [...this.games.values()]) { if (now < this.due(g)) continue;
      if (g.over) { this.games.delete(g.id); await this.ctx.storage.delete('g:' + g.id); continue }
      const ghost = LIVE.find(s => !g.came[s]); if (ghost && now >= g.at + NOSHOW) { await this.finish(g, 'void', 'noshow'); continue }
      const gone = LIVE.filter(s => g.came[s] && !g.on[s] && now >= g.off[s] + Math.min(BACK, TOTAL - g.lost[s])).sort((x, y) => g.off[x] - g.off[y])[0]; if (gone) { await this.finish(g, g.moves.length < 2 ? 'void' : other(gone), 'left'); continue }
      const turn = g.moves.length % 2 ? 'b' : 'w'; if (g.turnAt && g.used[idx(turn)] + now - g.turnAt >= g.clock * 1000) await this.finish(g, other(turn), 'time') }
    if (hall) this.sendHall(); await this.plan();
  }
  putT(t) { return this.ctx.storage.put('t:' + t.id, t) } putG(g) { return this.ctx.storage.put('g:' + g.id, g) }
  async dropT(t) { this.tables.delete(t.id); await this.ctx.storage.delete('t:' + t.id) }
}

const TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json', webp: 'image/webp', png: 'image/png' };
const PAGES = { '/': 'index.html', '/play': 'index.html', '/backroom': 'lobby.html' };
export default {
  async fetch(req, env) {
    const u = new URL(req.url); if (u.hostname.endsWith('.workers.dev') && u.pathname !== '/ws') return Response.redirect('https://chess.moneymomos.com' + u.pathname + u.search, 302); const hall = () => env.HALL.get(env.HALL.idFromName('main'));
    if (u.pathname === '/ws') { if (req.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket only', { status: 426 }); const o = req.headers.get('Origin'); if (o && new URL(o).host !== u.host) return new Response('No', { status: 403 }); return hall().fetch(new Request('https://hall/ws', req)) }
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('No', { status: 405 });
    if (u.pathname === '/tables') return hall().fetch('https://hall/tables');
    if (u.pathname === '/' && u.searchParams.has('t')) return Response.redirect(u.origin + '/backroom' + u.search, 302);
    const name = PAGES[u.pathname] || u.pathname.slice(1); if (!/^[a-z0-9]+\.(html|js|json|webp|png)$/.test(name)) return Response.redirect(u.origin + '/', 302);
    const f = await env.KV.getWithMetadata('site:' + name, { type: 'arrayBuffer', cacheTtl: 60 }); if (!f.value) return new Response('Not found', { status: 404 });
    const tag = `"${f.metadata?.v || f.value.byteLength}"`, h = { 'content-type': TYPE[name.split('.')[1]], etag: tag, 'cache-control': 'public, max-age=0, must-revalidate', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin' };
    return req.headers.get('If-None-Match')?.includes(tag) ? new Response(null, { status: 304, headers: h }) : new Response(f.value, { headers: h });
  }
};
