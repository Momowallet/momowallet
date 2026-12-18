const solc=require('solc'),fs=require('fs'),path=require('path');
const srcs={};for(const f of ['BindersByMomo.sol','TestRegistry.sol','PMocks2.sol','PackMocks.sol','MomoPackVault.sol'])srcs[f]={content:fs.readFileSync(f,'utf8')};
const input={language:'Solidity',sources:srcs,settings:{optimizer:{enabled:true,runs:200},evmVersion:'paris',outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object']}}}};
const out=JSON.parse(solc.compile(JSON.stringify(input),{import:p=>{try{return{contents:fs.readFileSync(path.join('node_modules',p.replace('@5.0.2','')),'utf8')}}catch(e){return{error:'nf '+p}}}}));
let bad=false;for(const e of out.errors||[]){console.log(e.severity,e.formattedMessage.split('\n').slice(0,3).join(' | '));if(e.severity==='error')bad=true}
if(bad)process.exit(1);
const o={};for(const f in out.contracts)for(const c in out.contracts[f])o[c]={abi:out.contracts[f][c].abi,bin:'0x'+out.contracts[f][c].evm.bytecode.object,size:out.contracts[f][c].evm.deployedBytecode.object.length/2};
fs.writeFileSync('outPack.json',JSON.stringify(o));for(const c in o)console.log(c,o[c].size,'bytes');
