// Runs every suite in test/ and exits non-zero if any check fails.
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '../test'), only = process.argv[2] || '';
let total = 0, bad = 0;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.test.js') && f.includes(only)).sort()) {
  const r = spawnSync('node', [path.join(dir, f)], { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 600000 });
  const m = /(\d+) passed, (\d+) failed/.exec(r.stdout) || [];
  total += +m[1] || 0;
  console.log((r.status ? 'FAIL ' : 'ok   ') + f.padEnd(30) + (m[0] || 'did not finish'));
  if (r.status) { bad++; console.log(r.stdout.split('\n').filter(l => l.startsWith('FAIL')).join('\n'), r.stderr.slice(-1500)); }
}
console.log(`\n${total} checks passed` + (bad ? `, ${bad} suites failed` : ''));
process.exit(bad ? 1 : 0);
