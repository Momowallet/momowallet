const {ethers}=require('ethers');const j=JSON.parse(require('fs').readFileSync(process.argv[2],'utf8'));
const stash='c81f530757976699e7539e2e48442b45ded9bb41';const want=BigInt(j.state.r);
const SEL={execute:'51945447',batch:null};
const bI=new ethers.Interface(['function executeBatch((address to,uint256 value,bytes data,uint8 operation)[] ops)']);SEL.batch=bI.getFunction('executeBatch').selector.slice(2);
console.log('want',j.state.r,'batch sel',SEL.batch);
const txs=j.txs.slice().sort((a,b)=>Number(BigInt(a.block)-BigInt(b.block))||Number(BigInt(a.idx)-BigInt(b.idx)));
// find inner calls to the stash: packed execution = stash(20) | value(32) | calldata
const inner=[];
for(const t of txs){const h=t.input.slice(2).toLowerCase();let found=[];let i=-1;while((i=h.indexOf(stash,i+1))>=0){const after=h.slice(i+40+64,i+40+64+8);found.push({pos:i,after})}
 console.log(t.h.slice(0,10),'len',h.length/2,'stash hits',found.map(f=>f.pos+':'+f.after).join(' '));
 // candidates: packed single (to end of an abi bytes blob) — locate the bytes blob that contains it
 for(const f of found){if(f.after!==SEL.execute&&f.after!==SEL.batch)continue;
  // the enclosing bytes: length word sits 32 bytes before the stash start
  const lenWord=h.slice(f.pos-64,f.pos);let L=null;try{L=Number(BigInt('0x'+lenWord))}catch(e){}
  const start=f.pos+40+64;const cands=[];if(L&&L>52&&L<100000)cands.push(h.slice(start,f.pos+L*2));
  inner.push({tx:t.h,cands,lenWord:L})}}
const enc=(s,d)=>BigInt(ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(['uint256','bytes'],[s,'0x'+d])));
let s=0n;for(const x of inner){console.log('inner',x.tx.slice(0,10),'L',x.lenWord,'calldata bytes',x.cands[0]&&x.cands[0].length/2,x.cands[0]&&x.cands[0].slice(0,8));if(!x.cands[0]){console.log('no cand');continue}s=enc(s,x.cands[0]);console.log(' ->',ethers.toBeHex(s,32))}
console.log(s===want?'MATCH: full history proven':'NO MATCH');
const eI=new ethers.Interface(['function execute(address to,uint256 value,bytes data,uint8 operation)']);
const NAMES={'0x23b872dd':'send NFT (transferFrom)','0x42842e0e':'send NFT (safeTransferFrom)','0xb88d4fde':'send NFT (safeTransferFrom+data)','0xf242432a':'send 1155','0x2eb2c2d6':'send 1155 batch','0xa9059cbb':'send token','0xa22cb465':'PERMISSION setApprovalForAll','0x095ea7b3':'PERMISSION approve','0x':'send ETH'};
for(const x of inner){const cd='0x'+x.cands[0];let ops=[];if(cd.startsWith('0x51945447')){const d=eI.decodeFunctionData('execute',cd);ops=[{to:d[0],data:d[2],op:d[3]}]}else{const d=bI.decodeFunctionData('executeBatch',cd);ops=d[0].map(o=>({to:o[0],data:o[2],op:o[3]}))}
 console.log(x.tx.slice(0,10),ops.map(o=>(NAMES[o.data.slice(0,10)]||('OTHER '+o.data.slice(0,10)))+(Number(o.op)?' [op '+o.op+']':'')).join('; '))}
