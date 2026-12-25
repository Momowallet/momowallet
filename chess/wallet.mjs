import { secp256k1 } from '@noble/curves/secp256k1';
import { keccak_256 } from '@noble/hashes/sha3';
const enc = new TextEncoder(), hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
export function checksum(a) { if (typeof a !== 'string' || !/^0x[0-9a-fA-F]{40}$/.test(a)) return ''; const l = a.slice(2).toLowerCase(), h = hex(keccak_256(enc.encode(l))); return '0x' + [...l].map((c, i) => parseInt(h[i], 16) > 7 ? c.toUpperCase() : c).join('') }
/* the standard "sign in with Ethereum" layout, so wallets can show it nicely and warn if the site is not ours */
export const proofText = (host, p) => `${host} wants you to sign in with your Ethereum account:\n${p.addr}\n\nThis proves the wallet is yours. It is free and moves nothing.\n\nURI: https://${host}\nVersion: 1\nChain ID: 4663\nNonce: ${p.n}\nIssued At: ${new Date(p.at).toISOString()}`;
/* the address that signed the text, or '' */
export function signer(text, sig) { try { if (!/^0x[0-9a-fA-F]{130}$/.test(sig || '')) return ''; const b = Uint8Array.from(sig.slice(2).match(/../g), x => parseInt(x, 16)), v = b[64] >= 27 ? b[64] - 27 : b[64]; if (v > 1) return '';
  const t = enc.encode(text), pre = enc.encode('\x19Ethereum Signed Message:\n' + t.length), all = new Uint8Array(pre.length + t.length); all.set(pre); all.set(t, pre.length);
  const key = secp256k1.Signature.fromCompact(b.slice(0, 64)).addRecoveryBit(v).recoverPublicKey(keccak_256(all)).toRawBytes(false); return checksum('0x' + hex(keccak_256(key.slice(1)).slice(12))) } catch { return '' } }
