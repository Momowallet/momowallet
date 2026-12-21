const solc=require('solc'),fs=require('fs'),path=require('path');
const srcs={};for(const f of ['BindersByMomo.sol','BindersByMomoV3.sol','TestRegistry.sol','PMocks2.sol','PackMocks.sol','PackMocks2.sol','PackMocks3.sol','MomoPackVault2.sol','MomoDrandVerifier.sol'])srcs[f]={content:fs.readFileSync(f,'utf8')};
srcs['BindersByMomoV3.sol'].content=srcs['BindersByMomoV3.sol'].content.replace(/contract BinderAccount /,'contract BinderAccountV5 ').replace(/new BinderAccount\(\)/,'new BinderAccountV5()').replace(/interface (\w+)/g,'interface $1V5').replace(/\b(IBinderBound|IERC6551Registry|IBalance)\b(?!V5)/g,'$1V5');
const input={language:'Solidity',sources:srcs,settings:{optimizer:{enabled:true,runs:200},evmVersion:'paris',outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object']}}}};
const out=JSON.parse(solc.compile(JSON.stringify(input),{import:p=>{try{return{contents:fs.readFileSync(p.startsWith('./')||srcs[p]?p.replace('./',''):path.join('node_modules',p.replace('@5.0.2','')),'utf8')}}catch(e){return{error:'nf '+p}}}}));
let bad=false;for(const e of out.errors||[]){if(e.severity==='error'||!/SPDX|shadows/.test(e.message))console.log(e.severity,e.formattedMessage.split('\n').slice(0,3).join(' | '));if(e.severity==='error')bad=true}
if(bad)process.exit(1);
const o={};for(const f in out.contracts)for(const c in out.contracts[f])o[c]={abi:out.contracts[f][c].abi,bin:'0x'+out.contracts[f][c].evm.bytecode.object,size:out.contracts[f][c].evm.deployedBytecode.object.length/2};
fs.writeFileSync('outPack2.json',JSON.stringify(o));for(const c of ['MomoDrandVerifier','MomoPackVault2','BinderV31','BinderV5','MockDrand'])console.log(c,o[c]&&o[c].size);
