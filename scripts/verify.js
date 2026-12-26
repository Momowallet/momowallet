// Compares the code in this repository with what is live on Robinhood Chain.
//   exact   same bytecode including the compiler's source fingerprint
//   code    same instructions; only the fingerprint differs (for example another file name at deployment)
//   DIFFERS the source here is not what is deployed
// Constructor-set immutables are blanked on both sides before comparing.
const fs = require('fs'), path = require('path'), { suites, compile } = require('./build');
const d = JSON.parse(fs.readFileSync(path.join(__dirname, '../deployments/robinhood-chain.json')));
const ci = !!process.env.GITHUB_ACTIONS;
const rpc = async (method, params) => {
  const r = await fetch(d.rpc, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  const j = await r.json(); if (j.error) throw new Error(j.error.message); return j.result;
};
const plain = h => h.replace(/a2646970667358221220[0-9a-f]{64}/g, 'a2646970667358221220' + '0'.repeat(64));
function same(chain, art) {
  let a = chain.toLowerCase().slice(2), b = art.runtime.slice(2);
  if (a.length !== b.length) return 'DIFFERS';
  for (const { start, length } of art.immutables) { const z = '0'.repeat(length * 2), cut = s => s.slice(0, start * 2) + z + s.slice((start + length) * 2); a = cut(a); b = cut(b) }
  return a === b ? 'exact' : plain(a) === plain(b) ? 'code' : 'DIFFERS';
}
(async () => {
  const cache = {}, get = s => cache[s] ||= compile(suites[s]);
  let bad = 0;
  for (const c of d.contracts) {
    const code = await rpc('eth_getCode', [c.address, 'latest']);
    const r = same(code, get(c.suite)[c.contract]);
    if (r === 'DIFFERS') bad++;
    const line = `${r.padEnd(8)}${c.label.padEnd(28)}${c.address}`;
    console.log(line); if (ci) console.log(`::${r === 'DIFFERS' ? 'error' : 'notice'} title=${c.label}::${line}`);
  }
  for (const address of process.argv.slice(2)) { // name an unknown address
    const code = await rpc('eth_getCode', [address, 'latest']); let hit = 'no match, ' + (code.length / 2 - 1) + ' bytes';
    for (const s of Object.keys(suites)) for (const [n, a] of Object.entries(get(s))) { const r = same(code, a); if (r !== 'DIFFERS') hit = `${r} ${s}/${n}` }
    console.log(address, hit); if (ci) console.log(`::notice title=identify::${address} ${hit}`);
  }
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2) });
