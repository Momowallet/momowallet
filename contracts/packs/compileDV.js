const solc=require('solc'),fs=require('fs');
const input={language:'Solidity',sources:{'MomoDrandVerifier.sol':{content:fs.readFileSync('MomoDrandVerifier.sol','utf8')}},settings:{optimizer:{enabled:true,runs:200},evmVersion:'paris',outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object']}}}};
const out=JSON.parse(solc.compile(JSON.stringify(input)));for(const e of out.errors||[])console.log(e.severity,e.formattedMessage.split('\n')[0]);
const c=out.contracts['MomoDrandVerifier.sol'].MomoDrandVerifier;fs.writeFileSync('outDV.json',JSON.stringify({abi:c.abi,bin:'0x'+c.evm.bytecode.object,rt:'0x'+c.evm.deployedBytecode.object}));console.log('size',c.evm.deployedBytecode.object.length/2);
