// Minimal secp256k1 signer for the Momo pass (runs in the Cloudflare worker; no dependencies).
// k1Sign(digest32 Uint8Array, privKey BigInt) -> 65-byte hex signature (r,s,v) with low-s.
const K1P = 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEFFFFFC2Fn;
const K1N = 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141n;
const K1G = [0x79BE667EF9DCBBAC55A06295CE870B07029BFCDB2DCE28D959F2815B16F81798n, 0x483ADA7726A3C4655DA4FBFC0E1108A8FD17B448A68554199C47D08FFB10D4B8n];
function k1mod(a, m) { const r = a % m; return r >= 0n ? r : r + m }
function k1inv(a, m) { let [x0, x1, r0, r1] = [0n, 1n, m, k1mod(a, m)]; while (r1) { const q = r0 / r1;[r0, r1] = [r1, r0 - q * r1];[x0, x1] = [x1, x0 - q * x1] } return k1mod(x0, m) }
// Jacobian
function k1dbl(p) { if (!p || p[1] === 0n) return null; const [X, Y, Z] = p; const S = k1mod(4n * X * Y * Y, K1P), M = k1mod(3n * X * X, K1P); const X3 = k1mod(M * M - 2n * S, K1P); const Y3 = k1mod(M * (S - X3) - 8n * Y * Y * Y * Y, K1P); const Z3 = k1mod(2n * Y * Z, K1P); return [X3, Y3, Z3] }
function k1add(p, q) { if (!p) return q; if (!q) return p; const [X1, Y1, Z1] = p, [X2, Y2, Z2] = q; const Z1Z1 = k1mod(Z1 * Z1, K1P), Z2Z2 = k1mod(Z2 * Z2, K1P); const U1 = k1mod(X1 * Z2Z2, K1P), U2 = k1mod(X2 * Z1Z1, K1P); const S1 = k1mod(Y1 * Z2 * Z2Z2, K1P), S2 = k1mod(Y2 * Z1 * Z1Z1, K1P); if (U1 === U2) return S1 === S2 ? k1dbl(p) : null; const H = k1mod(U2 - U1, K1P), R = k1mod(S2 - S1, K1P); const H2 = k1mod(H * H, K1P), H3 = k1mod(H * H2, K1P), U1H2 = k1mod(U1 * H2, K1P); const X3 = k1mod(R * R - H3 - 2n * U1H2, K1P); const Y3 = k1mod(R * (U1H2 - X3) - S1 * H3, K1P); const Z3 = k1mod(H * Z1 * Z2, K1P); return [X3, Y3, Z3] }
function k1mul(k) { let R = null, Q = [K1G[0], K1G[1], 1n]; while (k > 0n) { if (k & 1n) R = k1add(R, Q); Q = k1dbl(Q); k >>= 1n } if (!R) return null; const zi = k1inv(R[2], K1P), zi2 = k1mod(zi * zi, K1P); return [k1mod(R[0] * zi2, K1P), k1mod(R[1] * zi2 * zi, K1P)] }
function k1b2n(b) { let x = 0n; for (const v of b) x = (x << 8n) | BigInt(v); return x }
function k1n2h(x, len = 32) { return x.toString(16).padStart(len * 2, '0') }
function k1rand() { const b = new Uint8Array(48); crypto.getRandomValues(b); return k1mod(k1b2n(b), K1N - 1n) + 1n }
function k1Sign(digest, d) {
  const z = k1b2n(digest);
  for (;;) {
    const k = k1rand(); const R = k1mul(k); const r = k1mod(R[0], K1N); if (!r) continue;
    let s = k1mod(k1inv(k, K1N) * (z + r * d), K1N); if (!s) continue;
    let rec = Number(R[1] & 1n) | (R[0] >= K1N ? 2 : 0);
    if (s > K1N / 2n) { s = K1N - s; rec ^= 1 }
    return '0x' + k1n2h(r) + k1n2h(s) + (27 + (rec & 1)).toString(16)
  }
}
function k1Pub(d) { const P = k1mul(d); return Uint8Array.from((k1n2h(P[0]) + k1n2h(P[1])).match(/../g).map(h => parseInt(h, 16))) }
if (typeof module !== 'undefined') module.exports = { k1Sign, k1Pub, k1b2n, K1N };
