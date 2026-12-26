const ganache=require('ganache');const {ethers}=require('ethers');const O=require('../out/momopacks.json');
const REG='0x000000006551c19487814612e58FE06813775758';
(async()=>{
const g=ganache.provider({logging:{quiet:true},chain:{chainId:4663},wallet:{totalAccounts:5,defaultBalance:100}});
const p=new ethers.BrowserProvider(g);p.pollingInterval=20;p.estimateGas=async()=>8000000n;const [A,B,C,D]=await Promise.all([0,1,2,3].map(i=>p.getSigner(i)));
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS',m)}else{fail++;console.log('FAIL',m)}};
const why=e=>{const seen=new Set(),out=[];const walk=o=>{if(!o||typeof o!=='object'||seen.has(o))return;seen.add(o);for(const k of Object.keys(o)){const v=o[k];if(typeof v==='string'&&/^0x08c379a0/.test(v)){try{out.push(ethers.AbiCoder.defaultAbiCoder().decode(['string'],'0x'+v.slice(10))[0])}catch(_){}}else walk(v)}};walk(e);if(e.reason)out.push(e.reason);if(e.shortMessage)out.push(e.shortMessage);return out.join(' / ')};
const rv=async(pr,msg,m)=>{try{await pr;fail++;console.log('FAIL (no revert)',m)}catch(e){const r=why(e);if(r.includes(msg)){pass++;console.log('PASS',m)}else{fail++;console.log('FAIL wrong revert',m,'=>',r)}}};
const dep=async(n,s,...a)=>{const f=new ethers.ContractFactory(O[n].abi,O[n].bin,s);const c=await f.deploy(...a);await c.waitForDeployment();return c};
const W=t=>t.wait();const now0=async()=>(await p.getBlock('latest')).timestamp;const skip=async s=>{await p.send('evm_increaseTime',[s]);await p.send('evm_mine',[])};
const tr=await dep('TestRegistry',A);await p.send('evm_setAccountCode',[REG,await p.getCode(await tr.getAddress())]);
const SIG=ethers.Wallet.createRandom();const {k1Sign}=require('./k1sign.js');const b=await dep('BinderV5',A,'https://momowallet.app/m/',SIG.address);
const mintB=async(s,q)=>{const dl=(await now0())+600;const h=await b.passHash(s.address,q,dl);await W(await b.connect(s).mint(q,dl,k1Sign(ethers.getBytes(ethers.hashMessage(ethers.getBytes(h))),BigInt(SIG.privateKey))))};
await mintB(A,8);const a=A.address,bb=B.address,cc=C.address;
const nft=await dep('MockNFT',A);const N=await nft.getAddress();const acc=w=>new ethers.Contract(w,O.BinderAccount.abi,p);const NI=new ethers.Interface(O.MockNFT.abi);
await W(await b.setApprovalForAll(D.address,true)); // D = marketplace
const M=1000000n;const tok=async n=>await b.tokenOf(n);
ok(Number(await b.MAX_LOCK())===364*86400,'max lock is 364 days');
ok(await b.name()==='Momo Packs'&&await b.symbol()==='PACK','collection name Momo Packs, ticker PACK');
let t=await now0();
await rv(b.bind.staticCall(1,t+365*86400),'max 364 days','cannot bind longer than 364 days');
// --- problem 3: fixed date can't be extended
await W(await nft.mint(a,5));await W(await nft['safeTransferFrom(address,address,uint256)'](a,await b.account(1),5));
const w1=await b.account(1);
await W(await b.bind(1,t+3600));
ok((await tok(1))===M+1n,'Bind gives a new token number (1000001)');
await rv(b.ownerOf.staticCall(M*5n+1n),'','unknown number has no owner');
ok(await b.ownerOf(M+1n)===a&&await b.ownerOf(1)===a,'holder found by new number and by Binder number');
ok(await b.account(M+1n)===w1&&await b.account(1)===w1,'same wallet and contents after Bind');
ok(await acc(w1).owner()===a,'Binder wallet still knows its holder');
ok((await b.tokenURI(M+1n)).endsWith('/1?s=1'),'metadata link keeps the Binder number');
await rv(b.extend.staticCall(1,t+300*86400),'fixed','PROBLEM 3: seller cannot lengthen a fixed Bind');
// --- no wait: sold right after Bind
await W(await b.connect(D).transferFrom(a,bb,M+1n));ok(await b.ownerOf(1)===bb,'sold through marketplace right after Bind, no wait');
ok(Number((await b.bindInfo(1))[1])===t+3600,'fixed date unchanged for the buyer');
await rv(b.connect(B).unbind.staticCall(1),'locked until','buyer waits for the fixed date');
await rv(acc(w1).connect(B).execute.staticCall(N,0,NI.encodeFunctionData('transferFrom',[w1,bb,5]),0),'bound','nothing leaves while bound');
await rv(acc(w1).connect(A).execute.staticCall(N,0,NI.encodeFunctionData('transferFrom',[w1,a,5]),0),'not the holder','seller has no access after the sale');
// --- problem 2a: list while unbound, empty, bind, old listing fills
await W(await nft.mint(a,6));const w2=await b.account(2);await W(await nft['safeTransferFrom(address,address,uint256)'](a,w2,6));
// "listing" = marketplace D will try transferFrom(a, buyer, 2)
await W(await acc(w2).connect(A).execute(N,0,NI.encodeFunctionData('transferFrom',[w2,a,6]),0));
await W(await b.bind(2,0));
await rv(b.connect(D).transferFrom.staticCall(a,bb,2),'','PROBLEM 2: listing made before Bind can never fill');
// --- problem 2b: bind, list, unbind, empty, re-bind, old listing fills
await W(await nft['safeTransferFrom(address,address,uint256)'](a,w2,6));
const listed=await tok(2); // listing made on this number
await W(await b.unbind(2));ok((await tok(2))===listed,'unbind keeps the number');
await rv(b.connect(D).transferFrom.staticCall(a,bb,listed),'must be bound','listing cannot fill while unbound');
await W(await acc(w2).connect(A).execute(N,0,NI.encodeFunctionData('transferFrom',[w2,a,6]),0));ok(await nft.ownerOf(6)===a,'seller emptied it');
await W(await b.bind(2,0));ok((await tok(2))===M*2n+2n,'re-bind gives another new number');
await rv(b.connect(D).transferFrom.staticCall(a,bb,listed),'','PROBLEM 2: emptied and re-bound, the old listing can never fill');
await rv(b.bind.staticCall(listed,0),'old Binder number','old numbers are refused everywhere');
await W(await b.connect(D).transferFrom(a,cc,await tok(2)));ok(await b.ownerOf(2)===cc,'a fresh listing on the new number sells normally');
// --- flexible date
t=await now0();await W(await b.bindFlex(3,t+3600));ok(Number((await b.lockInfo(3))[0])===2,'mode flexible');
await W(await b.extend(3,t+200*86400));ok(Number((await b.bindInfo(3))[1])===t+200*86400,'flexible date can be extended');
await rv(b.unbind.staticCall(3),'locked until','flexible: holder waits');
const rc=await W(await b.connect(D).transferFrom(a,bb,await tok(3)));
ok(rc.logs.some(l=>{try{return b.interface.parseLog(l).name==='LockReleased'}catch(e){return false}}),'flexible: sale releases the date');
await W(await b.connect(B).unbind(3));ok(!(await b.isBound(3)),'buyer unbinds a flexible Binder at once');
// --- HODL Vault
t=await now0();await W(await b.bindVault(4,t+3600));ok(Number((await b.lockInfo(4))[0])===3,'mode vault');
await rv(b.transferFrom.staticCall(a,bb,await tok(4)),'HODL Vault','vault cannot be sent before its date');
await rv(b.connect(D).transferFrom.staticCall(a,bb,await tok(4)),'HODL Vault','vault cannot be sold before its date');
await W(await b.extend(4,t+7200));await skip(7201);ok(await b.sellable(4),'vault sellable after its date');
// --- unbound cannot be sold; self-insert guards
await rv(b.connect(D).transferFrom.staticCall(a,bb,5),'must be bound','unbound cannot be sold');
await W(await b.bind(6,0));
await rv(b['safeTransferFrom(address,address,uint256)'].staticCall(a,await b.account(6),await tok(6)),'inside itself','bound Binder cannot go inside itself');
await W(await b.transferFrom(a,await b.account(6),7));await rv(b.transferFrom.staticCall(a,await b.account(7),await tok(6)),'inside itself','no loops through other Binders');
// showcase by either number
await W(await nft.mint(a,9));await W(await nft['safeTransferFrom(address,address,uint256)'](a,await b.account(8),9));await W(await b.bind(8,0));
await W(await b.setShowcase(await tok(8),[N],[9]));ok((await b.showcase(8))[1][0]===9n,'showcase works after Bind');
// --- burn empty
await rv(b.connect(B)['burnEmpty(uint256)'].staticCall(5),'not the holder','stranger cannot burn');
await rv(b['burnEmpty(uint256)'].staticCall(8),'unbind it first','bound Binder cannot be burned');
await W(await A.sendTransaction({to:await b.account(5),value:1n}));await rv(b['burnEmpty(uint256)'].staticCall(5),'ETH out first','Binder holding ETH cannot be burned');
await mintB(A,1);await W(await b['burnEmpty(uint256)'](9));await rv(b.ownerOf.staticCall(9),'','burned Binder is gone');
await rv(b.bind.staticCall(9,0),'','burned Binder cannot be bound');
ok(Number(await b.totalSupply())===9&&Number(await b.balanceOf(a))>=1,'supply counts Binders, not numbers');
// --- audit Dec 18: loops through another NFT's Stash, depth limit, checked burn
await mintB(A,1); // Binder 10
await W(await nft.mint(a,77));await W(await nft['safeTransferFrom(address,address,uint256)'](a,await b.account(10),77));
const tba=await dep('MockTBA',A,N,77);const TB=await tba.getAddress();
await rv(b.transferFrom.staticCall(a,TB,await tok(10)),'inside itself','Binder cannot go into the Stash of an NFT that is inside it');
await W(await nft.mint(a,78));const tba3=await dep('MockTBA',A,N,78);
await W(await b.transferFrom(a,await tba3.getAddress(),await tok(10)));ok(await b.ownerOf(10)===await tba3.getAddress(),'Binder can go into a Stash of an NFT held outside it');
const tbaSelf=await dep('MockTBA',A,await b.getAddress(),11);await mintB(A,1); // Binder 11
await rv(b.transferFrom.staticCall(a,await tbaSelf.getAddress(),11),'inside itself','Binder cannot go into its own other Stash');
for(let i=0;i<4;i++)await mintB(A,10); // Binders 12..51
let deep=0,stopped='';for(let n=13;n<=51;n++){try{await b.transferFrom.staticCall(a,await b.account(n-1),n);await W(await b.transferFrom(a,await b.account(n-1),n));deep++}catch(e){stopped=why(e);break}}
ok(deep===31&&stopped.includes('nested too deep'),'nesting stops at 32 levels instead of skipping the loop check ('+deep+')');
const tk=await dep('MockToken',A);await W(await tk.transfer(await b.account(11),5n));
await rv(b['burnEmpty(uint256,address[])'].staticCall(11,[await tk.getAddress()]),'take everything out first','checked burn refuses a Binder holding a token');
await rv(b['burnEmpty(uint256)'].staticCall(12),'take the Binders out first','Binder holding another Binder cannot be burned');
await mintB(A,1);await W(await b['burnEmpty(uint256,address[])'](52,[await tk.getAddress(),N]));await rv(b.ownerOf.staticCall(52),'','checked burn works on an empty Binder');
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(2)});
