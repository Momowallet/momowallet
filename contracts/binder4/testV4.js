const ganache=require('ganache');const {ethers}=require('ethers');const O=require('./outV4.json');
const REG='0x000000006551c19487814612e58FE06813775758';
(async()=>{
const g=ganache.provider({logging:{quiet:true},chain:{chainId:4663},wallet:{totalAccounts:5,defaultBalance:100}});
const p=new ethers.BrowserProvider(g);p.estimateGas=async()=>8000000n;const [A,B,C,D]=await Promise.all([0,1,2,3].map(i=>p.getSigner(i)));
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS',m)}else{fail++;console.log('FAIL',m)}};
const why=e=>{const seen=new Set(),out=[];const walk=o=>{if(!o||typeof o!=='object'||seen.has(o))return;seen.add(o);for(const k of Object.keys(o)){const v=o[k];if(typeof v==='string'&&/^0x08c379a0/.test(v)){try{out.push(ethers.AbiCoder.defaultAbiCoder().decode(['string'],'0x'+v.slice(10))[0])}catch(_){}}else walk(v)}};walk(e);if(e.reason)out.push(e.reason);if(e.shortMessage)out.push(e.shortMessage);return out.join(' / ')};
const rv=async(pr,msg,m)=>{try{await pr;fail++;console.log('FAIL (no revert)',m)}catch(e){const r=why(e);if(r.includes(msg)){pass++;console.log('PASS',m)}else{fail++;console.log('FAIL wrong revert',m,'=>',r)}}};
const dep=async(n,s,...a)=>{const f=new ethers.ContractFactory(O[n].abi,O[n].bin,s);const c=await f.deploy(...a);await c.waitForDeployment();return c};
const W=t=>t.wait();const now0=async()=>(await p.getBlock('latest')).timestamp;const skip=async s=>{await p.send('evm_increaseTime',[s]);await p.send('evm_mine',[])};
const tr=await dep('TestRegistry',A);await p.send('evm_setAccountCode',[REG,await p.getCode(await tr.getAddress())]);
const SIG=ethers.Wallet.createRandom();const {k1Sign}=require('./k1sign.js');const b=await dep('BinderV4',A,'https://momowallet.app/m/',SIG.address);
const mintB=async(s,q)=>{const dl=(await now0())+600;const h=await b.passHash(s.address,q,dl);await W(await b.connect(s).mint(q,dl,k1Sign(ethers.getBytes(ethers.hashMessage(ethers.getBytes(h))),BigInt(SIG.privateKey))))};
await mintB(A,8);const a=A.address,bb=B.address,cc=C.address;
const nft=await dep('MockNFT',A);const N=await nft.getAddress();const acc=w=>new ethers.Contract(w,O.BinderAccount.abi,p);const NI=new ethers.Interface(O.MockNFT.abi);
await W(await b.setApprovalForAll(D.address,true)); // D = marketplace
ok(Number(await b.MAX_LOCK())===364*86400,'max lock is 364 days');
let t=await now0();
await rv(b.bind.staticCall(1,t+365*86400),'max 364 days','cannot bind longer than 364 days');
await rv(b.bindVault.staticCall(1,t+365*86400),'max 364 days','vault cannot be longer than 364 days');
// --- problem 3: fixed date can't be extended
await W(await nft.mint(a,5));await W(await nft['safeTransferFrom(address,address,uint256)'](a,await b.account(1),5));
await W(await b.bind(1,t+3600));
await rv(b.extend.staticCall(1,t+300*86400),'fixed','PROBLEM 3: seller cannot lengthen a fixed Bind');
ok(Number((await b.lockInfo(1))[0])===1,'mode fixed');
// --- sale wait
await rv(b.connect(D).transferFrom.staticCall(a,bb,1),'just bound','marketplace sale blocked in the first 5 minutes');
ok(!(await b.sellable(1)),'not sellable yet');
await skip(301);ok(await b.sellable(1),'sellable after 5 minutes');
await W(await b.connect(D).transferFrom(a,bb,1));ok(await b.ownerOf(1)===bb,'sold through marketplace');
ok(Number((await b.bindInfo(1))[1])===t+3600,'fixed date unchanged for the buyer');
await rv(b.connect(B).unbind.staticCall(1),'locked until','buyer waits for the fixed date');
await rv(acc(await b.account(1)).connect(B).execute.staticCall(N,0,NI.encodeFunctionData('transferFrom',[await b.account(1),bb,5]),0),'bound','nothing leaves while bound');
// --- problem 2: unbind, empty, re-bind, old listing fills
await W(await nft.mint(a,6));await W(await nft['safeTransferFrom(address,address,uint256)'](a,await b.account(2),6));
await W(await b.bind(2,0));await skip(301);ok(await b.sellable(2),'no-minimum Bind is sellable');
await W(await b.unbind(2));
await W(await acc(await b.account(2)).connect(A).execute(N,0,NI.encodeFunctionData('transferFrom',[await b.account(2),a,6]),0));ok(await nft.ownerOf(6)===a,'seller emptied it');
await W(await b.bind(2,0));await skip(301);
await rv(b.connect(D).transferFrom.staticCall(a,bb,2),'opened','PROBLEM 2: emptied and re-bound Binder cannot be sold');
ok(!(await b.sellable(2))&&(await b.opened(2)),'opened flag set, not sellable');
await W(await b.transferFrom(a,cc,2));ok(await b.ownerOf(2)===cc,'holder can still send an opened Binder directly');
await W(await b.connect(C).setApprovalForAll(D.address,true));await rv(b.connect(D).transferFrom.staticCall(cc,bb,2),'opened','opened stays unsellable for the next holder too');
// --- flexible date
t=await now0();await W(await b.bindFlex(3,t+3600));ok(Number((await b.lockInfo(3))[0])===2,'mode flexible');
await W(await b.extend(3,t+200*86400));ok(Number((await b.bindInfo(3))[1])===t+200*86400,'flexible date can be extended');
await rv(b.unbind.staticCall(3),'locked until','flexible: holder waits');
await skip(301);const rc=await W(await b.connect(D).transferFrom(a,bb,3));
ok(rc.logs.some(l=>{try{return b.interface.parseLog(l).name==='LockReleased'}catch(e){return false}}),'flexible: sale releases the date');
ok((await b.bindInfo(3))[2]===true&&await b.isBound(3),'flexible: still bound, buyer can unbind right away');
await W(await b.connect(B).unbind(3));ok(!(await b.isBound(3)),'buyer unbinds a flexible Binder at once');
// --- HODL Vault
t=await now0();await W(await b.bindVault(4,t+3600));ok(Number((await b.lockInfo(4))[0])===3,'mode vault');
await rv(b.transferFrom.staticCall(a,bb,4),'HODL Vault','vault cannot be sent before its date');
await rv(b.connect(D).transferFrom.staticCall(a,bb,4),'HODL Vault','vault cannot be sold before its date');
await W(await b.extend(4,t+7200));await skip(7201);ok(await b.sellable(4),'vault sellable after its date');
await rv(b.extend.staticCall(4,(await now0())+86400),'fixed','vault date is fixed once it has passed');
// --- unbound cannot be sold
await rv(b.connect(D).transferFrom.staticCall(a,bb,5),'must be bound','unbound cannot be sold');
ok(Number((await b.lockInfo(5))[0])===0,'mode none');
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(2)});
