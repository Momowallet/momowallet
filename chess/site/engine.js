/* The computer player. Runs in its own thread so the table never freezes.
   In: {id, fen, ms, depth, noise, past}. Out: {id, from, to, promotion}. past = the FEN of every earlier position in this game.
   Board is 0x88: square = rank*16 + file, a8 = 0. White pieces 1-6, black 9-14 (pawn, knight, bishop, rook, queen, king). */
const VAL = [0, 100, 320, 335, 500, 950, 0];
const N = [-33, -31, -18, -14, 14, 18, 31, 33], D = [-17, -15, 15, 17], O = [-16, -1, 1, 16], A = [...D, ...O];
const STEP = [null, null, N, D, O, A, A];
/* where each piece likes to stand, seen from White, a8 first */
const T = {
  1: '0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,27,27,10,5,5,0,0,0,25,25,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-25,-25,10,10,5,0,0,0,0,0,0,0,0',
  2: '-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-20,-30,-30,-20,-40,-50',
  3: '-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-40,-10,-10,-40,-10,-20',
  4: '0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0',
  5: '-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20',
  6: '-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20',
  7: '-50,-40,-30,-20,-20,-30,-40,-50,-30,-20,-10,0,0,-10,-20,-30,-30,-10,20,30,30,20,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,20,30,30,20,-10,-30,-30,-30,0,0,0,0,-30,-30,-50,-30,-30,-30,-30,-30,-30,-50'};
for (const k in T) T[k] = T[k].split(',').map(Number);
const b = new Int8Array(128);
let side, castle, ep, king = [0, 0], stop, nodes, hist, killers;

function load(fen) {
  b.fill(0); const [p, s, c, e] = fen.split(' '); let q = 0;
  for (const ch of p) if (ch === '/') q += 8; else if (ch < '9') q += +ch;
  else { const t = 'pnbrqk'.indexOf(ch.toLowerCase()) + 1, w = ch < 'a'; b[q] = w ? t : t + 8; if (t === 6) king[w ? 0 : 1] = q; q++ }
  side = s === 'w' ? 0 : 1; castle = (c.includes('K') ? 1 : 0) | (c.includes('Q') ? 2 : 0) | (c.includes('k') ? 4 : 0) | (c.includes('q') ? 8 : 0);
  ep = e === '-' ? -1 : 'abcdefgh'.indexOf(e[0]) + (8 - e[1]) * 16;
}
function hit(q, by) { // is square q attacked by that side
  const c = by * 8, up = by ? -16 : 16;
  for (const d of [up - 1, up + 1]) if (!((q + d) & 136) && b[q + d] === c + 1) return true;
  for (const d of N) if (!((q + d) & 136) && b[q + d] === c + 2) return true;
  for (let i = 0; i < 8; i++) { const d = A[i]; let t = q + d, first = true; while (!(t & 136)) { const x = b[t]; if (x) { if (x >> 3 === by) { const k = x & 7; if (k === 5 || k === (i < 4 ? 3 : 4) || (first && k === 6)) return true } break } t += d; first = false } }
  return false;
}
/* move = from | to<<7 | promotion<<14 | flag<<17 (1 double step, 2 en passant, 3 castle) */
function gen(caps) {
  const l = [], up = side ? 16 : -16, home = side ? 1 : 6, end = side ? 7 : 0;
  const pawn = (f, t, g) => { if (t >> 4 === end) for (const p of caps ? [5] : [5, 4, 3, 2]) l.push(f | t << 7 | p << 14); else l.push(f | t << 7 | g << 17) };
  for (let f = 0; f < 128; f++) { if (f & 136) { f += 7; continue } const p = b[f]; if (!p || p >> 3 !== side) continue; const k = p & 7;
    if (k === 1) {
      const t = f + up; if (!b[t] && (!caps || t >> 4 === end)) { pawn(f, t, 0); if (!caps && f >> 4 === home && !b[t + up]) pawn(f, t + up, 1) }
      for (const d of [up - 1, up + 1]) { const c = f + d; if (c & 136) continue; if (b[c] ? b[c] >> 3 !== side : false) pawn(f, c, 0); else if (c === ep) pawn(f, c, 2) }
    } else {
      for (const d of STEP[k]) { let t = f + d; while (!(t & 136)) { const x = b[t]; if (x) { if (x >> 3 !== side) l.push(f | t << 7); break } if (!caps) l.push(f | t << 7); if (k === 2 || k === 6) break; t += d } }
      if (k === 6 && !caps) { const r = side ? 4 : 1, K = side ? 4 : 116; if (f === K && !hit(f, 1 - side)) {
        if (castle & r && !b[K + 1] && !b[K + 2] && !hit(K + 1, 1 - side)) l.push(f | (K + 2) << 7 | 3 << 17);
        if (castle & r * 2 && !b[K - 1] && !b[K - 2] && !b[K - 3] && !hit(K - 1, 1 - side)) l.push(f | (K - 2) << 7 | 3 << 17) } }
    } }
  return l;
}
const LOSE = { 116: 3, 4: 12, 119: 1, 112: 2, 7: 4, 0: 8 };
function make(m) { // returns the undo record, or null if it leaves the king hanging
  const f = m & 127, t = m >> 7 & 127, pr = m >> 14 & 7, g = m >> 17, p = b[f], u = [m, b[t], castle, ep, p];
  b[t] = pr ? pr + side * 8 : p; b[f] = 0; ep = -1;
  if (g === 1) ep = (f + t) >> 1; else if (g === 2) b[t + (side ? -16 : 16)] = 0; else if (g === 3) { const s = t > f; b[s ? t - 1 : t + 1] = b[s ? t + 1 : t - 2]; b[s ? t + 1 : t - 2] = 0 }
  if ((p & 7) === 6) king[side] = t; castle &= ~((LOSE[f] || 0) | (LOSE[t] || 0)); side = 1 - side;
  if (hit(king[1 - side], side)) { undo(u); return null } return u;
}
function undo([m, cap, c, e, p]) {
  const f = m & 127, t = m >> 7 & 127, g = m >> 17; side = 1 - side; castle = c; ep = e; b[f] = p; b[t] = cap;
  if (g === 2) b[t + (side ? -16 : 16)] = side ? 1 : 9; else if (g === 3) { const s = t > f; b[s ? t + 1 : t - 2] = b[s ? t - 1 : t + 1]; b[s ? t - 1 : t + 1] = 0 }
  if ((p & 7) === 6) king[side] = f;
}
function score() {
  let s = 0, heavy = 0; const bis = [0, 0], files = [new Int8Array(8), new Int8Array(8)];
  for (let q = 0; q < 128; q++) { if (q & 136) { q += 7; continue } const p = b[q]; if (!p) continue; const k = p & 7, c = p >> 3, i = (q >> 4) * 8 + (q & 7), j = c ? i ^ 56 : i; if (k > 1 && k < 6) heavy += VAL[k]; if (k === 3) bis[c]++; if (k === 1) files[c][q & 7]++; if (k !== 6) s += (c ? -1 : 1) * (VAL[k] + T[k][j]) }
  for (const c of [0, 1]) { const q = king[c], i = (q >> 4) * 8 + (q & 7), g = c ? -1 : 1; s += g * T[heavy < 2700 ? 7 : 6][c ? i ^ 56 : i]; if (bis[c] > 1) s += g * 30; for (let f = 0; f < 8; f++) if (files[c][f]) { if (files[c][f] > 1) s -= g * 14; if (!files[c][f - 1] && !files[c][f + 1]) s -= g * 12 } }
  return side ? -s : s;
}
const order = (l, ply, first) => { const v = new Map(); for (const m of l) { const c = b[m >> 7 & 127] & 7; v.set(m, m === first ? 1e9 : c ? 1e6 + VAL[c] * 10 - (b[m & 127] & 7) : (m >> 14 & 7) ? 9e5 : killers[ply] === m ? 8e5 : hist[m & 16383] || 0) } return l.sort((x, y) => v.get(y) - v.get(x)) };
function quiet(a, z, d) {
  if ((++nodes & 1023) === 0 && Date.now() > stop) throw 0; const s = score(); if (s >= z || d > 8) return s; if (s > a) a = s;
  for (const m of order(gen(true), 63, 0)) { if (s + VAL[b[m >> 7 & 127] & 7] + 220 < a && !(m >> 14 & 7)) continue; const u = make(m); if (!u) continue; const v = -quiet(-z, -a, d + 1); undo(u); if (v >= z) return v; if (v > a) a = v } return a;
}
function search(d, a, z, ply) {
  if ((++nodes & 1023) === 0 && Date.now() > stop) throw 0; const chk = hit(king[side], 1 - side); if (chk && ply < 20) d++; if (d <= 0) return quiet(a, z, 0);
  let any = false; for (const m of order(gen(false), ply, 0)) { const u = make(m); if (!u) continue; any = true; const v = -search(d - 1, -z, -a, ply + 1); undo(u);
    if (v >= z) { if (!u[1]) { killers[ply] = m; hist[m & 16383] = (hist[m & 16383] || 0) + d * d } return v } if (v > a) a = v }
  return any ? a : chk ? ply - 1e5 : 0;
}
const name = q => 'abcdefgh'[q & 7] + (8 - (q >> 4));
/* So that no two games go the same way: a few sound first moves to pick from, and a little doubt in the opening even at the top level */
const BOOK = { 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w': ['e2e4', 'e2e4', 'e2e4', 'd2d4', 'd2d4', 'd2d4', 'c2c4', 'g1f3', 'g1f3'], 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b': ['e7e5', 'e7e5', 'e7e5', 'c7c5', 'c7c5', 'e7e6', 'c7c6'], 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b': ['d7d5', 'd7d5', 'g8f6', 'g8f6'], 'rnbqkbnr/pppppppp/8/8/2P5/8/PP1PPPPP/RNBQKBNR b': ['e7e5', 'g8f6', 'c7c5'], 'rnbqkbnr/pppppppp/8/8/8/5N2/PPPPPPPP/RNBQKB1R b': ['d7d5', 'g8f6', 'c7c5'] };
const key = () => { let s = ''; for (let q = 0; q < 120; q++) if (!(q & 136)) s += String.fromCharCode(65 + b[q]); return s + side + castle };
/* noise makes the easy levels miss things: each move is misjudged by up to that much */
function best({ fen, ms, depth, noise, past }) {
  const f = fen.split(' '), turn = +f[5] || 99, open = BOOK[f[0] + ' ' + f[1]]; if (open && noise <= 150) { const m = open[Math.floor(Math.random() * open.length)]; return { from: m.slice(0, 2), to: m.slice(2, 4) } }
  /* positions this game has already been in: walking back into one is a step toward a draw, so it is only worth it when losing */
  const seen = new Map(); for (const p of Array.isArray(past) ? past.slice(-120) : []) { try { load(p); const k = key(); seen.set(k, (seen.get(k) || 0) + 1) } catch (e) { } }
  noise = Math.max(noise, turn <= 6 ? 18 : turn <= 12 ? 8 : 3);
  load(fen); hist = []; killers = []; nodes = 0; stop = Date.now() + ms;
  let l = gen(false).filter(m => { const u = make(m); if (u) undo(u); return !!u }), pick = l[0]; const off = new Map(l.map(m => [m, Math.round((Math.random() - .5) * 2 * noise)])); /* whole numbers only: with fractions, a move that was cut off as worse could come back a hair above the best one and get played */
  if (!l.length) return null; order(l, 0, 0); const keep = [b.slice(), side, castle, ep, [...king]];
  for (let d = 1; d <= depth; d++) { let a = -1e6, top = l[0]; try { for (const m of l) { const u = make(m), rep = seen.get(key()) || 0, o = off.get(m), z = o - a, r = search(d - 1, -1e6, z, 1); const cut = r >= z; let v = cut ? -1e7 : o - r; undo(u); /* a third visit ends the game as a draw: a gift when clearly losing, otherwise something to stay away from */ if (rep >= 2) { if (a < -150 || (!cut && v < -150)) v = o; else if (!cut) v = Math.min(v, o) - 60 } else if (rep === 1 && !cut && v > -50 && v < 9e4) v -= 30; if (v === -1e7) continue; if (v > a) { a = v; top = m } } } catch (e) { b.set(keep[0]); [, side, castle, ep] = keep; king = [...keep[4]]; break }
    pick = top; l = [top, ...l.filter(m => m !== top)]; if (Math.abs(a) > 9e4) break }
  return { from: name(pick & 127), to: name(pick >> 7 & 127), promotion: 'pnbrq'[(pick >> 14 & 7) - 1] };
}
self.onmessage = e => self.postMessage({ id: e.data.id, move: best(e.data) });
