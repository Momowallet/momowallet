const ganache=require('ganache');const {ethers}=require('ethers');const O=require('../out/pixelmomos.json').PixelMomos;const {k1Sign}=require('./k1sign.js');
(async()=>{
const g=ganache.provider({logging:{quiet:true},chain:{chainId:4663},wallet:{totalAccounts:5,defaultBalance:1000},miner:{blockGasLimit:100000000}});
const p=new ethers.BrowserProvider(g);p.pollingInterval=20;const [A,B,C]=await Promise.all([0,1,2].map(i=>p.getSigner(i)));
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS',m)}else{fail++;console.log('FAIL',m)}};
const why=e=>{const seen=new Set(),out=[];const walk=o=>{if(!o||typeof o!=='object'||seen.has(o))return;seen.add(o);for(const k of Object.keys(o)){const v=o[k];if(typeof v==='string'&&/^0x08c379a0/.test(v)){try{out.push(ethers.AbiCoder.defaultAbiCoder().decode(['string'],'0x'+v.slice(10))[0])}catch(_){}}else walk(v)}};walk(e);if(e.reason)out.push(e.reason);return out.join(' / ')};
const rv=async(pr,msg,m)=>{try{const t=await pr;if(t&&t.wait)await t.wait();fail++;console.log('FAIL (no revert)',m)}catch(e){const r=why(e);if(!msg||r.includes(msg)){pass++;console.log('PASS',m)}else{fail++;console.log('FAIL wrong revert',m,'=>',r)}}};
const SIG=ethers.Wallet.createRandom();
const f=new ethers.ContractFactory(O.abi,O.bin,A);const c=await f.deploy('https://momowallet.app/px/',SIG.address);await c.waitForDeployment();const CA=(await c.getAddress()).toLowerCase();
const now=async()=>(await p.getBlock('latest')).timestamp;
const mk=async(who,qty,dl,key)=>{const h=await c.passHash(who,qty,dl);return k1Sign(ethers.getBytes(ethers.hashMessage(ethers.getBytes(h))),BigInt((key||SIG).privateKey))};
ok(await c.name()==='Pixel Momos','name');ok(await c.owner()===A.address,'owner');
ok((await c.contractURI())==='https://momowallet.app/px/'+CA+'/collection','contractURI');
// airdrop
const stash='0x'+'ab'.repeat(20);
await (await c.airdrop([B.address,C.address,stash])).wait();ok(Number(await c.totalSupply())===3,'airdrop 3');
ok((await c.ownerOf(3)).toLowerCase()===stash,'airdrop to any address (stash)');ok((await c.tokenURI(1))==='https://momowallet.app/px/'+CA+'/1','tokenURI');
await rv(c.connect(B).airdrop([B.address]),'','non-owner cannot airdrop');await rv(c.airdrop([]),'empty','empty airdrop');
await rv(c.airdrop([ethers.ZeroAddress]),'zero','zero address');
// big batch gas
const many=Array.from({length:200},(_,i)=>ethers.getAddress('0x'+(1000+i).toString(16).padStart(40,'0')));const tx=await c.airdrop(many);const rc=await tx.wait();ok(Number(await c.totalSupply())===203,'airdrop 200');console.log('gas for 200:',rc.gasUsed.toString());
// claim
let dl=(await now())+600;let s=await mk(B.address,2,dl);
await (await c.connect(B).claim(2,dl,s)).wait();ok(Number(await c.claimed(B.address))===2,'claim 2');ok(Number(await c.balanceOf(B.address))===3,'B has 3');
await rv(c.connect(B).claim.staticCall(2,dl,s),'momowallet','pass reuse blocked');
dl=(await now())+600;await rv(c.connect(C).claim(2,dl,await mk(B.address,2,dl)),'momowallet','pass for other wallet');
await rv(c.connect(B).claim(3,dl,await mk(B.address,2,dl)),'momowallet','qty mismatch');
await rv(c.connect(B).claim(1,dl,await mk(B.address,1,dl,ethers.Wallet.createRandom())),'momowallet','wrong signer');
const old=(await now())-5;await rv(c.connect(B).claim(1,old,await mk(B.address,1,old)),'expired','expired');
const far=(await now())+7200;await rv(c.connect(B).claim(1,far,await mk(B.address,1,far)),'too long','too long');
dl=(await now())+600;await rv(c.connect(B).claim(51,dl,await mk(B.address,51,dl)),'bad qty','over 50');
await (await c.setClaimOpen(false)).wait();dl=(await now())+600;await rv(c.connect(B).claim(1,dl,await mk(B.address,1,dl)),'closed','claim closed');await (await c.setClaimOpen(true)).wait();
const S2=ethers.Wallet.createRandom();await (await c.setSigner(S2.address)).wait();dl=(await now())+600;await rv(c.connect(B).claim(1,dl,await mk(B.address,1,dl)),'momowallet','old signer rejected');
await (await c.connect(B).claim(1,dl,await mk(B.address,1,dl,S2))).wait();ok(Number(await c.claimed(B.address))===3,'new signer works');
await rv(c.connect(B).setSigner(B.address),'','non-owner setSigner');
// cap
let left=10000-Number(await c.totalSupply());while(left>0){const n=Math.min(500,left);const a=Array.from({length:n},(_,i)=>ethers.getAddress('0x'+(50000+left-i).toString(16).padStart(40,'0')));await (await c.airdrop(a,{gasLimit:90000000})).wait();left-=n}
ok(Number(await c.totalSupply())===10000,'reaches 10,000');await rv(c.airdrop([B.address]),'10,000','cap airdrop');
dl=(await now())+600;await rv(c.connect(B).claim(1,dl,await mk(B.address,1,dl,S2)),'10,000','cap claim');
// royalty + interfaces
await (await c.setRoyalty(A.address,500)).wait();const ri=await c.royaltyInfo(1,10000);ok(Number(ri[1])===500,'royalty 5%');await rv(c.setRoyalty(A.address,1001),'max','royalty cap');
ok(await c.supportsInterface('0x49064906'),'4906');ok(await c.supportsInterface('0x2a55205a'),'2981');ok(await c.supportsInterface('0x80ac58cd'),'721');
await rv(c.tokenURI(10001),'','tokenURI nonexistent');
// ownership 2 step
await (await c.transferOwnership(B.address)).wait();ok(await c.owner()===A.address,'still owner until accept');await (await c.connect(B).acceptOwnership()).wait();ok(await c.owner()===B.address,'ownership moved');
console.log('\n'+pass+' passed, '+fail+' failed');process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
