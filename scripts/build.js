// Compiles every contract with the exact settings used for deployment and writes ABI + bytecode to out/.
// `unit` is the file name the contract had when it was deployed. It is part of the on-chain
// metadata hash, so keeping it lets anyone reproduce the deployed bytecode byte for byte.
const fs = require('fs'), path = require('path'), solc = require('solc');
const root = path.join(__dirname, '..'), at = p => path.join(root, p);

const mocks = { 'Mocks.sol': 'contracts/mocks/Mocks.sol', 'TestRegistry.sol': 'contracts/mocks/TestRegistry.sol' };
const packMocks = {
  'TestRegistry.sol': 'contracts/mocks/TestRegistry.sol', 'PMocks2.sol': 'contracts/mocks/PMocks2.sol',
  'PackMocks.sol': 'contracts/mocks/PackMocks.sol', 'PackMocks2.sol': 'contracts/mocks/PackMocks2.sol', 'PackMocks3.sol': 'contracts/mocks/PackMocks3.sol',
};
const suites = {
  binderv2: { 'BinderV2.sol': 'contracts/binders/BinderV2.sol' },
  binderv3: { 'BinderV3.sol': 'contracts/binders/BinderV3.sol', ...mocks },
  binderv31: { 'BinderV31.sol': 'contracts/binders/BinderV31.sol', ...mocks },
  bindersbymomo: { 'BindersByMomo.sol': 'contracts/binders/BindersByMomo.sol' },
  collections: { 'BinderCollections.sol': 'contracts/collections/BinderCollections.sol' },
  loader: { 'BinderV31.sol': 'contracts/binders/BinderV31.sol', 'MomoLoader.sol': 'contracts/tools/MomoLoader.sol', ...mocks },
  momopacks: { 'BindersByMomoV3.sol': 'contracts/binders/MomoPacks.sol', 'MomoLoader.sol': 'contracts/tools/MomoLoader.sol', ...packMocks },
  packvault: { 'BindersByMomo.sol': 'contracts/binders/BindersByMomo.sol', 'BindersByMomoV3.sol': 'contracts/binders/MomoPacks.sol',
    'MomoPackVault2.sol': 'contracts/packs/MomoPackVault2.sol', 'MomoDrandVerifier.sol': 'contracts/packs/MomoDrandVerifier.sol', ...packMocks },
  faucet: { 'MomoFaucet.sol': 'contracts/tools/MomoFaucet.sol', ...mocks },
  pixelmomos: { 'PixelMomos.sol': 'contracts/nfts/PixelMomos.sol' },
  momopot: { 'MomoPot.sol': 'contracts/games/MomoPot.sol', ...mocks, 'PackMocks.sol': 'contracts/mocks/PackMocks.sol' },
};

function findImports(sources) {
  return p => {
    if (sources[p.replace('./', '')]) return { contents: sources[p.replace('./', '')].content };
    const oz = p.replace(/^https:\/\/github\.com\/OpenZeppelin\/openzeppelin-contracts\/blob\/v5\.0\.2\/contracts\//, '@openzeppelin/contracts/')
      .replace('@openzeppelin/contracts@5.0.2/', '@openzeppelin/contracts/');
    try { return { contents: fs.readFileSync(at('node_modules/' + oz), 'utf8') }; } catch { return { error: 'not found: ' + p }; }
  };
}

function compile(files) {
  const sources = {};
  for (const [unit, file] of Object.entries(files)) sources[unit] = { content: fs.readFileSync(at(file), 'utf8') };
  // MomoPackVault2's tests use both Binder generations. Their helper types share names, so the newer ones get a suffix here (tests only).
  if (sources['BindersByMomo.sol'] && sources['BindersByMomoV3.sol']) {
    const s = sources['BindersByMomoV3.sol'];
    s.content = s.content.replace(/contract BinderAccount /, 'contract BinderAccountV5 ').replace(/new BinderAccount\(\)/, 'new BinderAccountV5()');
  }
  const input = { language: 'Solidity', sources, settings: { optimizer: { enabled: true, runs: 200 }, evmVersion: 'paris',
    outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object', 'evm.deployedBytecode.immutableReferences'] } } } };
  const out = JSON.parse(solc.compile(JSON.stringify(input), { import: findImports(sources) }));
  const errors = (out.errors || []).filter(e => e.severity === 'error');
  if (errors.length) throw new Error(errors.map(e => e.formattedMessage).join('\n'));
  const res = {};
  for (const unit of Object.keys(sources)) for (const [name, c] of Object.entries(out.contracts[unit] || {}))
    res[name] = { abi: c.abi, bin: '0x' + c.evm.bytecode.object, runtime: '0x' + c.evm.deployedBytecode.object,
      immutables: Object.values(c.evm.deployedBytecode.immutableReferences || {}).flat() };
  return res;
}

module.exports = { suites, compile };
if (require.main === module) {
  fs.mkdirSync(at('out'), { recursive: true });
  for (const [name, files] of Object.entries(suites)) {
    const o = compile(files);
    fs.writeFileSync(at(`out/${name}.json`), JSON.stringify(o));
    console.log(name.padEnd(14), Object.keys(o).length, 'contracts');
  }
}
