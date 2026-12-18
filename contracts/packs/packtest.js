const ganache=require('ganache');const {ethers}=require('ethers');const O=require('./outPack.json');
const REG='0x000000006551c19487814612e58FE06813775758',ARBA='0x0000000000000000000000000000000000000064';
(async()=>{
const g=ganache.provider({logging:{quiet:true},chain:{chainId:4663},wallet:{totalAccounts:5,defaultBalance:100}});
const p=new ethers.BrowserProvider(g);p.estimateGas=async()=>8000000n;const [A,B,C,D]=await Promise.all([0,1,2,3].map(i=>p.getSigner(i)));
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS',m)}else{fail++;console.log('FAIL',m)}};
const why=e=>{const seen=new Set(),out=[];const walk=o=>{if(!o||typeof o!=='object'||seen.has(o))return;seen.add(o);for(const k of Object.keys(o)){const v=o[k];if(typeof v==='string'&&/^0x08c379a0/.test(v)){try{out.push(ethers.AbiCoder.defaultAbiCoder().decode(['string'],'0x'+v.slice(10))[0])}catch(_){}}else walk(v)}};walk(e);if(e.reason)out.push(e.reason);if(e.shortMessage)out.push(e.shortMessage);return out.join(' / ')};
const rv=async(pr,msg,m)=>{if(pr&&pr.then)pr.catch(()=>{});try{const t=await pr;if(t&&t.wait)await t.wait();fail++;console.log('FAIL (no revert)',m)}catch(e){const r=why(e);if(!msg||r.includes(msg)){pass++;console.log('PASS',m)}else{fail++;console.log('FAIL wrong revert',m,'=>',r)}}};
const dep=async(n,s,...a)=>{const f=new ethers.ContractFactory(O[n].abi,O[n].bin,s);const c=await f.deploy(...a);await c.waitForDeployment();return c};
const W=t=>t.wait();const mine=async n=>{for(let i=0;i<n;i++)await p.send('evm_mine',[])};
const tr=await dep('TestRegistry',A);await p.send('evm_setAccountCode',[REG,await p.getCode(await tr.getAddress())]);
const ma=await dep('MockArbSys',A);await p.send('evm_setAccountCode',[ARBA,await p.getCode(await ma.getAddress())]);
const SIG=ethers.Wallet.createRandom();const {k1Sign}=require('./k1sign.js');const b=await dep('BinderV31',A,'https://momowallet.app/m/',SIG.address);const BA=await b.getAddress();
const now0=async()=>(await p.getBlock('latest')).timestamp;
const mintB=async(s,q)=>{const dl=(await now0())+600;const h=await b.passHash(s.address,q,dl);const sg=k1Sign(ethers.getBytes(ethers.hashMessage(ethers.getBytes(h))),BigInt(SIG.privateKey));await W(await b.connect(s).mint(q,dl,sg))};
await mintB(A,8); // Binders 1..8 to A
const v=await dep('MomoPackVault',A,BA);const V=await v.getAddress();
const nft=await dep('MockNFT',A);const N=await nft.getAddress();const m1=await dep('Mock1155',A);const M=await m1.getAddress();
for(let i=10;i<30;i++)await W(await nft.mint(A.address,i));await W(await m1.mint(A.address,7,100));
await W(await nft.setApprovalForAll(V,true));await W(await m1.setApprovalForAll(V,true));
const it=(id)=>({c:N,id,amt:0});const own=async id=>await nft.ownerOf(id);
// --- guards
const fake=await dep('MockNFT',A);
await rv(v.createDrop.staticCall(await fake.getAddress(),[1],1,false),'not allowed','unknown Binder collection rejected');
await rv(v.connect(B).createDrop.staticCall(BA,[1],1,false),'hold every pack','must hold packs');
await rv(v.createDrop.staticCall(BA,[1],0,false),'1 to 25','perPack 0 rejected');
await rv(v.createDrop.staticCall(BA,[1],26,false),'1 to 25','perPack 26 rejected');
// --- random drop 0: packs 1,2 x2
await W(await v.createDrop(BA,[1,2],2,false));
await rv(v.createDrop.staticCall(BA,[2],1,false),'already used','pack reuse rejected');
await rv(v.connect(B).addItems.staticCall(0,[it(10)]),'only the creator','stranger cannot add items');
await W(await v.addItems(0,[it(10),it(11),it(12),{c:M,id:7,amt:5}]));ok(await own(10)===V,'prizes pulled into vault');
ok((await m1.balanceOf(V,7))===5n,'1155 pulled');
await rv(v.seal.staticCall(0,0,ethers.ZeroHash.replace(/0$/,'1'),0),'no root','random drop with root rejected');
await rv(v.requestOpen.staticCall(BA,1),'not sealed','cannot open unsealed');
await rv(v.seal.staticCall(0,0,ethers.ZeroHash,86400),'no safety net','random drop with safety net rejected');
await W(await v.seal(0,0,ethers.ZeroHash,0));
await rv(v.addItems.staticCall(0,[it(13)]),'sealed','no adding after seal');
await rv(v.cancel.staticCall(0,[1,2]),'sealed','no cancel after seal');
ok(Number((await v.packState(BA,1))[0])===1,'state sealed');
// sell pack 1 to B while bound (marketplace path)
await W(await b.bind(1,(await now0())+60));await W(await b.setApprovalForAll(D.address,true));await W(await b.connect(D).transferFrom(A.address,B.address,1));
ok(await b.ownerOf(1)===B.address,'sealed pack sold via operator while bound');
await rv(v.requestOpen.staticCall(BA,1),'only the pack holder','old owner cannot open');
await W(await v.connect(B).requestOpen(BA,1));ok(Number((await v.packState(BA,1))[0])===2,'state opening');
await rv(v.connect(B).requestOpen.staticCall(BA,1),'already opening','double request rejected');
await rv(v.openHidden.staticCall(BA,1,[0,1],ethers.ZeroHash,[]),'only the pack holder','hidden open on random by stranger');
await rv(v.connect(C).finishOpen.staticCall(BA,1),'wait a moment','finish too early');
await mine(3);
await W(await v.connect(C).finishOpen(BA,1));// anyone can finish
const s1=await b.account(1);
const inS=async s=>{let c=0;for(let i=10;i<30;i++)if(await own(i)===s)c++;c+=Number(await m1.balanceOf(s,7))>0?1:0;return c};
ok(await inS(s1)===2,'pack 1 got exactly 2 prizes in its Stash (bound Binder)');
ok(await v.isOpened(BA,1),'opened');ok(Number(await v.left(0))===2,'2 left');
await rv(v.connect(B).requestOpen.staticCall(BA,1),'already opened','cannot open twice');
// expiry path on pack 2
await W(await v.requestOpen(BA,2));await mine(260);await W(await v.finishOpen(BA,2));
ok(Number(await v.pendingBlock(BA,2))===0&&!(await v.isOpened(BA,2)),'expired request cleared, not opened');
await W(await v.requestOpen(BA,2));await mine(3);await W(await v.finishOpen(BA,2));
const s2=await b.account(2);ok(await inS(s2)===2,'pack 2 got 2 prizes');ok(Number(await v.left(0))===0,'pool empty');
ok((await v.poolOf(0)).length===0,'random pool popped');
// --- hidden drop 1: packs 3,4 x2, items 13,14,15,16
await W(await v.createDrop(BA,[3,4],2,true));await W(await v.addItems(1,[it(13),it(14),it(15),it(16)]));
const enc=(drop,id,idx,salt)=>ethers.keccak256(ethers.concat([ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(['address','uint256','address','uint256','uint256[]','bytes32'],[V,drop,BA,id,idx,salt]))]));
const pair=(x,y)=>ethers.keccak256(ethers.concat(BigInt(x)<BigInt(y)?[x,y]:[y,x]));
const sa=ethers.hexlify(ethers.randomBytes(32)),sb=ethers.hexlify(ethers.randomBytes(32));
const L3=enc(1,3,[3,0],sa),L4=enc(1,4,[1,2],sb);const root=pair(L3,L4);
await rv(v.seal.staticCall(1,0,ethers.ZeroHash,86400),'needs a root','hidden needs root');
const t0=await now0();await rv(v.seal.staticCall(1,t0+100,root,3600),'1 to 365','safety net under 1 day rejected');await rv(v.seal.staticCall(1,t0+100,root,366*86400),'1 to 365','safety net over 365 days rejected');
await W(await v.seal(1,t0+100,root,86400));
await rv(v.openHidden.staticCall(BA,3,[3,0],sa,[L4]),'too early','openFrom respected');
await p.send('evm_increaseTime',[200]);await mine(1);
await rv(v.requestOpen.staticCall(BA,3),'open with its reveal','hidden: no random before grace');
await rv(v.openHidden.staticCall(BA,3,[3,0],sb,[L4]),'does not match','wrong salt rejected');
await rv(v.openHidden.staticCall(BA,3,[0,3],sa,[L4]),'does not match','swapped contents rejected');
await rv(v.openHidden.staticCall(BA,3,[3],sa,[L4]),'wrong number','wrong count rejected');
await W(await v.openHidden(BA,3,[3,0],sa,[L4]));const s3=await b.account(3);
ok(await own(16)===s3&&await own(13)===s3,'hidden pack 3 got exactly its assigned prizes');
await rv(v.openHidden.staticCall(BA,3,[3,0],sa,[L4]),'already opened','hidden reopen rejected');
// --- hidden drop 2 with a cheating creator: packs 5,6 both assigned [0,1]
await W(await v.createDrop(BA,[5,6],2,true));await W(await v.addItems(2,[it(17),it(18),it(19),it(20)]));
const L5=enc(2,5,[0,1],sa),L6=enc(2,6,[0,1],sb);await W(await v.seal(2,0,pair(L5,L6),86400));
await W(await v.openHidden(BA,5,[0,1],sa,[L6]));
await W(await v.openHidden(BA,6,[0,1],sb,[L5]));const s6=await b.account(6);
ok(await own(19)===s6&&await own(20)===s6,'clash: pack 6 got the 2 unused prizes instead');
// --- hidden drop 3: creator never reveals -> grace fallback
await W(await v.createDrop(BA,[7],1,true));await W(await v.addItems(3,[it(21)]));await W(await v.seal(3,0,ethers.id('x'),2*86400));
await rv(v.requestOpen.staticCall(BA,7),'open with its reveal','before grace blocked');
await p.send('evm_increaseTime',[86400]);await mine(1);await rv(v.requestOpen.staticCall(BA,7),'open with its reveal','creator-set 2-day safety net still waiting after 1 day');await p.send('evm_increaseTime',[86400+60]);await mine(1);
await W(await v.requestOpen(BA,7));await mine(3);await W(await v.finishOpen(BA,7));ok(await own(21)===await b.account(7),'after the creator-set 2 days: holder opens without reveal');
// --- cancel before seal
await W(await v.createDrop(BA,[8],2,false));await W(await v.addItems(4,[it(22),it(23)]));
await W(await v.cancel(4,[8]));ok(await own(22)===A.address&&await own(23)===A.address,'cancel returns prizes');
await W(await v.createDrop(BA,[8],1,false));ok(true,'cancelled pack reusable');
// broken prize token can't block a pack
const bad=await dep('MockNFT',A);const BD=await bad.getAddress();await W(await bad.mint(A.address,1));await W(await bad.setApprovalForAll(V,true));
await mintB(A,1);await W(await v.createDrop(BA,[9],2,false));const DX=Number(await v.dropCount())-1;await W(await v.addItems(DX,[{c:BD,id:1,amt:0},it(24)]));
await W(await v.seal(DX,0,ethers.ZeroHash,0));
// make the bad token reject transfers by replacing its code with a reverting stub
await p.send('evm_setAccountCode',[BD,'0x60006000fd']);
await W(await v.requestOpen(BA,9));await mine(3);const rc=await W(await v.finishOpen(BA,9));
ok(await own(24)===await b.account(9),'good prize delivered even though the other prize token is broken');
ok(rc.logs.some(l=>{try{return v.interface.parseLog(l).name==='PrizeStuck'}catch(e){return false}}),'broken prize logged as stuck');
// --- random drop with a time lock
await mintB(A,1);const TL=Number(await b.totalSupply());await W(await v.createDrop(BA,[TL],1,false));const DT=Number(await v.dropCount())-1;await W(await v.addItems(DT,[it(25)]));
const tl0=await now0();await W(await v.seal(DT,tl0+7*86400,ethers.ZeroHash,0));
await rv(v.requestOpen.staticCall(BA,TL),'too early','time lock: cannot open before the creator date');
await p.send('evm_increaseTime',[7*86400+10]);await mine(1);await W(await v.requestOpen(BA,TL));await mine(3);await W(await v.finishOpen(BA,TL));
ok(await own(25)===await b.account(TL),'time lock: opens after the creator date');
// owner has no withdraw
ok(!O.MomoPackVault.abi.some(f=>f.type==='function'&&/withdraw|rescue|sweep/i.test(f.name)),'no owner withdraw function');
await rv(v.connect(B).setBinder.staticCall(B.address,true),'','non-owner cannot set binder');
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(2)});
