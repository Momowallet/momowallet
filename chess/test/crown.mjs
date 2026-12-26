import { Miniflare } from 'miniflare'; import { readFileSync, writeFileSync } from 'fs'; import WebSocket from 'ws'; import { execSync } from 'child_process'; import { sitdown } from './sit.mjs';
const { Wallet } = await import('../escrow/node_modules/ethers/lib.esm/index.js'); const BOSS = Wallet.createRandom(), TWIN = Wallet.createRandom();
let src = readFileSync('hall.js', 'utf8'); const sw = (a, b) => { if (!src.includes(a)) throw Error(a); src = src.replace(a, b) }; sw('NEED = 2, MINMOVES = 16', 'NEED = 2, MINMOVES = 4');
writeFileSync('hall.crown.js', src); execSync('npx --prefix .. esbuild hall.crown.js --bundle --format=esm --external:cloudflare:workers --outfile=worker.crown.js', { stdio: 'pipe' });
const make = (port, bindings) => new Miniflare({ port, modules: [{ type: 'ESModule', path: 'worker.crown.js' }], compatibilityDate: '2025-01-01', durableObjects: { HALL: { className: 'Hall', useSQLite: true } }, kvNamespaces: ['KV'], bindings });
let pass = 0, fail = 0; const ok = (n, c) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n) }, sleep = ms => new Promise(r => setTimeout(r, ms)), P = c => c.repeat(32);
let PORT = 8793; const C = (pid, g = '') => new Promise(res => { const w = new WebSocket(`ws://127.0.0.1:${PORT}/ws`, { headers: { Origin: 'http://127.0.0.1:' + PORT } }), c = { w, last: {}, send: m => w.send(JSON.stringify(m)) }; w.on('message', d => { d = String(d); if (d === 'pong') return; const m = JSON.parse(d); c.last[m.t] = m }); w.on('error', () => { }); w.on('open', async () => { c.send({ t: 'hi', pid, g }); await sleep(150); res(c) }) });
const prove = async (c, wal) => { c.send({ t: 'prove', addr: wal.address }); await sleep(80); c.send({ t: 'signed', sig: await wal.signMessage(c.last.sign.text) }); await sleep(120); return c.last.wallet?.addr === wal.address };
/* host x opens, guest y sits. how: 'black' = fool's mate for black, 'short' = resign after 2 moves, 'draw' = agreed draw after 4. wantWin = pid letter that must win */
async function game(x, y, how, win) { const a = await C(P(x)), b = await C(P(y)); a.send({ t: 'open', name: 'N' + x, face: 2, clock: 600 }); await sleep(120); const boss = b.last.hall.tables.find(t => t.name === 'N' + x)?.boss; b.send({ t: 'sit', id: b.last.hall.tables.find(t => t.name === 'N' + x).id, name: 'N' + y, face: 3 }); await sleep(160); const id = a.last.start.id; a.w.close(); b.w.close();
  const A = await C(P(x), id), B = await C(P(y), id); await sleep(100); const [W, K] = A.last.g.me === 'w' ? [A, B] : [B, A], wl = A.last.g.me === 'w' ? x : y, kl = wl === x ? y : x, mv = async (c, m, n) => { c.send({ t: 'move', m, n }); await sleep(70) };
  if (how === 'short') { await mv(W, 'e2e4', 0); await mv(K, 'e7e5', 1); (win === wl ? K : W).send({ t: 'resign' }) }
  else if (how === 'draw') { await mv(W, 'e2e4', 0); await mv(K, 'e7e5', 1); await mv(W, 'g1f3', 2); await mv(K, 'b8c6', 3); W.send({ t: 'draw' }); await sleep(60); K.send({ t: 'draw' }) }
  else if (win === kl) { await mv(W, 'f2f3', 0); await mv(K, 'e7e5', 1); await mv(W, 'g2g4', 2); await mv(K, 'd8h4', 3) }
  else { await mv(W, 'e2e4', 0); await mv(K, 'f7f6', 1); await mv(W, 'd2d4', 2); await mv(K, 'g7g5', 3); await mv(W, 'd1h5', 4) }
  await sleep(150); const over = W.last.g.over; W.w.close(); K.w.close(); await sleep(60); return { over, won: over === 'w' ? wl : over === 'b' ? kl : '', boss } }
const hall = async pid => { const c = await C(P(pid)); const h = c.last.hall; c.w.close(); return h };

let mf = make(8793, { SIT_ALWAYS: '1', BOSS: BOSS.address }); await mf.ready;
let h = await hall('a'); ok('the hour is open and has times', h.sit.on === true && h.sit.end - h.sit.start === 3600e3); ok('empty board before any game', h.crown.top.length === 0 && h.crown.took === null);
let r = await game('a', 'b', 'mate', 'a'); ok('a wins by mate', r.won === 'a'); h = await hall('a'); ok('one win on the board', h.crown.top.length === 1 && h.crown.top[0].name === 'Na' && h.crown.top[0].wins === 1 && h.crown.top[0].me === true); ok('others see it too, not as theirs', (await hall('c')).crown.top[0].me === false);
r = await game('b', 'a', 'mate', 'a'); h = await hall('a'); ok('beating the same player twice counts once', r.won === 'a' && h.crown.top[0].wins === 1);
r = await game('a', 'c', 'mate', 'a'); h = await hall('a'); ok('a second player beaten: two wins', h.crown.top[0].wins === 2 && h.crown.need === 2);
r = await game('d', 'c', 'short', 'd'); h = await hall('a'); ok('a two-move resignation does not count', r.won === 'd' && !h.crown.top.some(x => x.name === 'Nd'));
r = await game('d', 'e', 'draw'); h = await hall('a'); ok('a draw does not count', r.over === 'draw' && !h.crown.top.some(x => x.name === 'Nd' || x.name === 'Ne'));
r = await game('c', 'b', 'mate', 'c'); h = await hall('a'); ok('second place is listed under first', h.crown.top.length === 2 && h.crown.top[0].name === 'Na' && h.crown.top[1].name === 'Nc' && h.crown.top[1].wins === 1);
r = await game('b', 'c', 'mate', 'b'); r = await game('b', 'd', 'mate', 'b'); h = await hall('a'); ok('a tie goes to whoever got there first', h.crown.top[0].name === 'Na' && h.crown.top[1].name === 'Nb' && h.crown.top[1].wins === 2);
/* the boss */
{ const z = await C(P('z')); ok('boss wallet proven', await prove(z, BOSS)); z.w.close() }
r = await game('z', 'e', 'mate', 'z'); h = await hall('a'); ok('the boss table is marked for visitors', r.boss === true); ok('the boss is never on his own board', r.won === 'z' && !h.crown.top.some(x => x.name === 'Nz') && h.crown.took === null);
r = await game('z', 'e', 'mate', 'e'); h = await hall('e'); ok('first to beat the boss is named', r.won === 'e' && h.crown.took?.name === 'Ne' && h.crown.took.me === true);
r = await game('z', 'f', 'mate', 'f'); h = await hall('a'); ok('a later one does not replace the first', r.won === 'f' && h.crown.took.name === 'Ne'); ok('a normal table is not marked', (await game('g', 'h', 'short', 'g')).boss === undefined);
/* one person with the same wallet on two phones cannot feed himself wins */
{ const p = await C(P('p')), q = await C(P('q')); await prove(p, TWIN); await prove(q, TWIN); p.w.close(); q.w.close(); r = await game('p', 'q', 'mate', 'p'); h = await hall('a'); ok('same wallet on both sides does not count', r.won === 'p' && !h.crown.top.some(x => x.name === 'Np')) }
{ const pg = await (await fetch('http://127.0.0.1:8793/crown')).text(); ok('results page lists the winner, wallet line and boss line', pg.includes('<b>Na</b>, 2 wins') && pg.includes('takes the crown') && pg.includes('Beat the boss first: <b>Ne</b>') && pg.includes('no wallet connected yet')) }
{ const j = await (await fetch('http://127.0.0.1:8793/tables')).json(); ok('/tables carries the hour and the board', j.sit.on && j.crown.top.length >= 2 && j.crown.top.every(x => x.me === false)) }
await mf.dispose();
/* real clock: nothing is counted outside the hour, and the times match the schedule */
PORT = 8794; mf = make(8794, {}); await mf.ready; const s = sitdown(Date.now()); h = await hall('a'); ok('real clock matches the schedule', h.sit.on === s.on && h.sit.start === s.start && h.sit.end === s.end);
r = await game('a', 'b', 'mate', 'a'); h = await hall('a'); ok(s.on ? 'inside the hour the win counts' : 'outside the hour nothing is counted', r.won === 'a' && (s.on ? h.crown?.top[0]?.wins === 1 : h.crown === null));
console.log(pass + ' passed, ' + fail + ' failed'); await mf.dispose(); process.exit(0);
