const ganache=require('ganache');const {ethers}=require('ethers');const O=require('../out/loader.json');
const REG='0x000000006551c19487814612e58FE06813775758';
(async()=>{
const g=ganache.provider({logging:{quiet:true},chain:{chainId:4663},wallet:{totalAccounts:4,defaultBalance:100}});
const p=new ethers.BrowserProvider(g);p.pollingInterval=20;const [A,B]=await Promise.all([0,1].map(i=>p.getSigner(i)));
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS',m)}else{fail++;console.log('FAIL',m)}};
const why=e=>{const seen=new Set(),out=[];const walk=o=>{if(!o||typeof o!=='object'||seen.has(o))return;seen.add(o);for(const k of Object.keys(o)){const v=o[k];if(typeof v==='string'&&/^0x08c379a0/.test(v)){try{out.push(ethers.AbiCoder.defaultAbiCoder().decode(['string'],'0x'+v.slice(10))[0])}catch(_){}}else walk(v)}};walk(e);if(e.reason)out.push(e.reason);if(e.shortMessage)out.push(e.shortMessage);return out.join(' / ')};
const rv=async(pr,msg,m)=>{try{const t=await pr;if(t&&t.wait)await t.wait();fail++;console.log('FAIL (no revert)',m)}catch(e){const r=why(e);if(!msg||r.includes(msg)){pass++;console.log('PASS',m)}else{fail++;console.log('FAIL wrong revert',m,'=>',r)}}};
const dep=async(n,s,...a)=>{const f=new ethers.ContractFactory(O[n].abi,O[n].bin,s);const c=await f.deploy(...a);await c.waitForDeployment();return c};
const tr=await dep('TestRegistry',A);await p.send('evm_setAccountCode',[REG,await p.getCode(await tr.getAddress())]);
const SIG=ethers.Wallet.createRandom();const {k1Sign}=require('./k1sign.js');const b=await dep('BinderV31',A,'https://momowallet.app/m/',SIG.address);const BA=await b.getAddress();
const now0=async()=>(await p.getBlock('latest')).timestamp;
const mkPass=async(who,qty,dl)=>{const h=await b.passHash(who,qty,dl);return k1Sign(ethers.getBytes(ethers.hashMessage(ethers.getBytes(h))),BigInt(SIG.privateKey))};
const L=await dep('MomoLoader',A,BA);const LA=await L.getAddress();
const n1=await dep('MockNFT',A),n2=await dep('MockNFT',A);const N1=await n1.getAddress(),N2=await n2.getAddress();
const t1=await dep('MockToken',A),t2=await dep('MockToken',A);const T1=await t1.getAddress(),T2=await t2.getAddress();
const a=A.address,bb=B.address;
let dl=(await now0())+600;await (await b.mint(2,dl,await mkPass(a,2,dl),{gasLimit:900000})).wait();
dl=(await now0())+600;await (await b.connect(B).mint(1,dl,await mkPass(bb,1,dl),{gasLimit:900000})).wait();
const v1=await b.account(1),v3=await b.account(3);
for(const id of [1,2,3,4,5])await (await n1.mint(a,id)).wait();for(const id of [1,2])await (await n2.mint(a,id)).wait();await (await n1.mint(bb,9)).wait();
// no approval -> fails
await rv(L.load(1,[N1],[1],[],[]),'','needs approval first');
await (await n1.setApprovalForAll(LA,true)).wait();await (await n2.setApprovalForAll(LA,true)).wait();
await (await t1.approve(LA,ethers.MaxUint256)).wait();await (await t2.approve(LA,ethers.MaxUint256)).wait();
const r=await (await L.load(1,[N1,N1,N1,N2,N2],[1,2,3,1,2],[T1,T2],[1000n,2500n],{value:ethers.parseEther('0.5'),gasLimit:2000000})).wait();
ok((await n1.ownerOf(1))===v1&&(await n1.ownerOf(3))===v1&&(await n2.ownerOf(2))===v1,'5 NFTs in one tx');
ok((await t1.balanceOf(v1))===1000n&&(await t2.balanceOf(v1))===2500n,'2 tokens in same tx');
ok((await p.getBalance(v1))===ethers.parseEther('0.5'),'ETH in same tx');
console.log('gas used',r.gasUsed.toString());
await rv(L.load.staticCall(3,[N1],[4],[],[]),'not your Binder','cannot load into someone else\'s Binder');
await rv(L.connect(B).load(3,[N1],[4],[],[],{gasLimit:900000}),'','cannot pull NFTs you do not own');
await rv(L.connect(B).load(3,[],[],[T1],[1n],{gasLimit:900000}),'','cannot pull tokens from another wallet');
await rv(L.load.staticCall(1,[N1],[4,5],[],[]),'length mismatch','length mismatch');
await rv(L.load.staticCall(1,[],[],[],[]),'nothing to load','empty load');
await rv(L.load(1,[BA],[1],[],[],{gasLimit:900000}),'','Binder cannot go inside itself');
ok((await p.getBalance(LA))===0n&&(await t1.balanceOf(LA))===0n,'loader holds nothing');
// bound binder: loading still allowed in, nothing out
await (await b.bind(2,0,{gasLimit:500000})).wait();await (await L.load(2,[N1],[4],[],[],{gasLimit:900000})).wait();ok((await n1.ownerOf(4))===await b.account(2),'can load a bound Binder');
// loader works after Binder sold? new owner only
await (await b.transferFrom(a,bb,1,{gasLimit:500000})).wait();await rv(L.load.staticCall(1,[N1],[5],[],[]),'not your Binder','old holder blocked after transfer');
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
