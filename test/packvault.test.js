const ganache=require('ganache');const {ethers}=require('ethers');const O=require('../out/packvault.json');
const REG='0x000000006551c19487814612e58FE06813775758',ARBA='0x0000000000000000000000000000000000000064';
(async()=>{
const g=ganache.provider({logging:{quiet:true},chain:{chainId:4663},wallet:{totalAccounts:5,defaultBalance:100}});
const p=new ethers.BrowserProvider(g);p.pollingInterval=20;p.estimateGas=async()=>8000000n;const [A,B,C,D]=await Promise.all([0,1,2,3].map(i=>p.getSigner(i)));
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS',m)}else{fail++;console.log('FAIL',m)}};
const why=e=>{const seen=new Set(),out=[];const walk=o=>{if(!o||typeof o!=='object'||seen.has(o))return;seen.add(o);for(const k of Object.keys(o)){const v=o[k];if(typeof v==='string'&&/^0x08c379a0/.test(v)){try{out.push(ethers.AbiCoder.defaultAbiCoder().decode(['string'],'0x'+v.slice(10))[0])}catch(_){}}else walk(v)}};walk(e);if(e.reason)out.push(e.reason);if(e.shortMessage)out.push(e.shortMessage);return out.join(' / ')};
const rv=async(pr,msg,m)=>{try{await pr;fail++;console.log('FAIL (no revert)',m)}catch(e){const r=why(e);if(r.includes(msg)){pass++;console.log('PASS',m)}else{fail++;console.log('FAIL wrong revert',m,'=>',r)}}};
const dep=async(n,s,...a)=>{const f=new ethers.ContractFactory(O[n].abi,O[n].bin,s);const c=await f.deploy(...a);await c.waitForDeployment();return c};
const W=t=>t.wait();const mine=async n=>{for(let i=0;i<n;i++)await p.send('evm_mine',[])};const skip=async s=>{await p.send('evm_increaseTime',[s]);await mine(1)};
const now0=async()=>(await p.getBlock('latest')).timestamp;
await p.send('evm_setAccountCode',[REG,await p.getCode(await (await dep('TestRegistry',A)).getAddress())]);
await p.send('evm_setAccountCode',[ARBA,await p.getCode(await (await dep('MockArbSys',A)).getAddress())]);
const SIG=ethers.Wallet.createRandom();const {k1Sign}=require('./k1sign.js');
const b=await dep('BinderV31',A,'https://momowallet.app/m/',SIG.address);const BA=await b.getAddress();
const mintB=async(bc,s,q)=>{const dl=(await now0())+600;const h=await bc.passHash(s.address,q,dl);await W(await bc.connect(s).mint(q,dl,k1Sign(ethers.getBytes(ethers.hashMessage(ethers.getBytes(h))),BigInt(SIG.privateKey))))};
await mintB(b,A,10);await mintB(b,A,2);
const dr=await dep('MockDrand',A);const v=await dep('MomoPackVault2',A,BA,await dr.getAddress());const V=await v.getAddress();
const nft=await dep('MockNFT',A);const N=await nft.getAddress();const m1=await dep('Mock1155',A);
for(let i=10;i<60;i++)await W(await nft.mint(A.address,i));await W(await m1.mint(A.address,7,100));
await W(await nft.setApprovalForAll(V,true));await W(await m1.setApprovalForAll(V,true));
const it=id=>({c:N,id,amt:0});const own=async id=>await nft.ownerOf(id);
const enc=ethers.AbiCoder.defaultAbiCoder();const sigFor=r=>{const h=ethers.keccak256(enc.encode(['string','uint64'],['drand',r]));return ethers.concat([h,h,h,h])};
const sendS=(s,from,id,data)=>b.connect(s)['safeTransferFrom(address,address,uint256,bytes)'].staticCall(from,V,id,data||'0x');
const send=(s,from,id,data)=>b.connect(s)['safeTransferFrom(address,address,uint256,bytes)'](from,V,id,data||'0x');
const st=async id=>Number((await v.packState(BA,id))[0]);const rnd=async id=>(await v.packState(BA,id))[2];
const inStash=async id=>{const s=await b.account(id);let c=0;for(let i=10;i<60;i++)if(await own(i)===s)c++;return c};
// guards
await rv(v.createDrop.staticCall(BA,[1],0,false),'1 to 25','perPack 0 rejected');
await rv(v.createDrop.staticCall(BA,[1],26,false),'1 to 25','perPack 26 rejected');
await rv(v.connect(B).createDrop.staticCall(BA,[1],1,false),'hold every pack','must hold packs');
const other=await dep('MockNFT',A);await W(await other.mint(A.address,1));
await rv(other['safeTransferFrom(address,address,uint256)'].staticCall(A.address,V,1),'not a pack','random NFT cannot be sent to the vault');
// drop 0: random, packs 1-3, 2 each
await W(await v.createDrop(BA,[1,2,3],2,false));await W(await v.addItems(0,[10,11,12,13,14,15].map(it)));
await rv(sendS(A,A.address,1),'not sealed','cannot open before seal');
await W(await v.seal(0,0,ethers.ZeroHash,0));ok(await st(1)===1,'sealed');
await rv(v.addItems.staticCall(0,[it(16)]),'sealed','no adding after seal');
// open pack 1 -> locked in vault
await W(await send(A,A.address,1));ok(await b.ownerOf(1)===V,'OPEN: pack is held by the vault (locked)');ok(await st(1)===2,'state opening');
const r1=await rv1();async function rv1(){return await rnd(1)}
const t1=await now0();ok(Number(await v.roundTime(r1))>=t1+30,'round is at least 30 s after the open');
await rv(b.transferFrom.staticCall(A.address,B.address,1),'','opener cannot sell or move a pack while it opens');
await rv(v.finishOpen.staticCall(BA,1,'0x'+'11'.repeat(128)),'not a valid drand','fake signature rejected');
await rv(v.finishOpen.staticCall(BA,1,sigFor(r1-1n)),'not a valid drand','signature of another round rejected');
await skip(10*86400);// NO EXPIRY
await W(await v.connect(C).finishOpen(BA,1,sigFor(r1)));
ok(await b.ownerOf(1)===A.address,'NO EXPIRY: delivered 10 days later by a stranger, pack back to opener');
ok(await inStash(1)===2,'pack 1 got exactly 2 prizes in its Stash');ok(await st(1)===3,'state opened');
await rv(sendS(A,A.address,1),'already opened','cannot open twice');
await rv(v.finishOpen.staticCall(BA,1,sigFor(r1)),'not opening','cannot deliver twice');
// buyer opens after a marketplace sale (bound)
await W(await b.bind(2,(await now0())+60));await W(await b.setApprovalForAll(D.address,true));await W(await b.connect(D).transferFrom(A.address,B.address,2));
await W(await send(B,B.address,2));const r2=await rnd(2);await W(await v.finishOpen(BA,2,sigFor(r2)));
ok(await b.ownerOf(2)===B.address&&await inStash(2)===2,'buyer opened, prizes in the Stash, pack back to buyer');
ok(await b.isBound(2),'pack stays bound after opening');
// backup path on pack 3
await W(await send(A,A.address,3));
await rv(v.triggerBackup.staticCall(BA,3),'wait 30 days','backup refused before 30 days');
await skip(31*86400);await W(await v.triggerBackup(BA,3));
await rv(v.triggerBackup.staticCall(BA,3),'backup draw in progress','backup cannot be triggered again while it runs');
await rv(v.finishOpen.staticCall(BA,3,sigFor(await rnd(3))),'backup draw in progress','drand refused while backup window is open');
await mine(3);await W(await v.finishBackup(BA,3));ok(await b.ownerOf(3)===A.address&&await inStash(3)===2,'backup delivers after 30 days');
ok(Number(await v.left(0))===0,'drop 0 empty');
// expired backup -> drand again
await W(await v.createDrop(BA,[4],1,false));await W(await v.addItems(1,[it(16)]));await W(await v.seal(1,0,ethers.ZeroHash,0));
await W(await send(A,A.address,4));await skip(31*86400);await W(await v.triggerBackup(BA,4));await mine(260);
await rv(v.finishBackup.staticCall(BA,4),'no backup in progress','expired backup cannot finish');
await rv(v.triggerBackup.staticCall(BA,4),'wait a day','missed backup cannot be re-rolled right away');
await skip(86400+5);await v.triggerBackup.staticCall(BA,4);ok(true,'missed backup can be triggered again a day later (pack can never be stuck)');
await W(await v.finishOpen(BA,4,sigFor(await rnd(4))));ok(await inStash(4)===1,'after an expired backup, drand settles it');
// time lock + public window
await W(await v.createDrop(BA,[5],1,false));await W(await v.addItems(2,[it(17)]));const tl=await now0();await W(await v.seal(2,tl+86400,ethers.ZeroHash,0));
await rv(sendS(A,A.address,5),'too early','PUBLIC WINDOW: no opening before the creator date');
ok((await v.poolOf(2)).length===1,'pool visible during the window');
await skip(86401);await W(await send(A,A.address,5));await W(await v.finishOpen(BA,5,sigFor(await rnd(5))));ok(await inStash(5)===1,'opens after the window');
// hidden drop: packs 6,7 x2, items 18..21; pack 6 -> [3,0], pack 7 -> [1,2]
await W(await v.createDrop(BA,[6,7],2,true));await W(await v.addItems(3,[18,19,20,21].map(it)));
const leaf=(drop,id,idx,salt)=>ethers.keccak256(ethers.concat([ethers.keccak256(enc.encode(['address','uint256','address','uint256','uint256[]','bytes32'],[V,drop,BA,id,idx,salt]))]));
const pair=(x,y)=>ethers.keccak256(ethers.concat(BigInt(x)<BigInt(y)?[x,y]:[y,x]));
const sa=ethers.hexlify(ethers.randomBytes(32)),sb=ethers.hexlify(ethers.randomBytes(32));
const L6=leaf(3,6,[3,0],sa),L7=leaf(3,7,[1,2],sb);await W(await v.seal(3,0,pair(L6,L7),86400));
const hd=(idx,salt,proof)=>enc.encode(['uint256[]','bytes32','bytes32[]'],[idx,salt,proof]);
await rv(sendS(A,A.address,6),'open with its reveal','hidden: random open refused before the safety net');
await rv(sendS(A,A.address,6,hd([3,0],sb,[L7])),'does not match','wrong salt rejected');
await rv(sendS(A,A.address,6,hd([0,3],sa,[L7])),'does not match','swapped prizes rejected');
ok(await b.ownerOf(6)===A.address,'failed open leaves the pack with its holder');
await W(await send(A,A.address,6,hd([3,0],sa,[L7])));ok(await own(21)===await b.account(6)&&await own(18)===await b.account(6)&&await b.ownerOf(6)===A.address,'HIDDEN: exact prizes, instant, pack returned');
// hidden clash -> random via drand
await W(await v.createDrop(BA,[8,9],2,true));await W(await v.addItems(4,[22,23,24,25].map(it)));
const L8=leaf(4,8,[0,1],sa),L9=leaf(4,9,[0,1],sb);await W(await v.seal(4,0,pair(L8,L9),86400));
await W(await send(A,A.address,8,hd([0,1],sa,[L9])));
await W(await send(A,A.address,9,hd([0,1],sb,[L8])));ok(await st(9)===2&&await b.ownerOf(9)===V,'CLASH: pack 9 locked for a random draw');
await W(await v.finishOpen(BA,9,sigFor(await rnd(9))));ok(await own(24)===await b.account(9)&&await own(25)===await b.account(9),'clash: pack 9 got the 2 unused prizes');
// hidden with no reveal -> random after the safety net
await W(await v.createDrop(BA,[10],1,true));await W(await v.addItems(5,[it(26)]));await W(await v.seal(5,0,ethers.id('x'),2*86400));
await skip(86400);await rv(sendS(A,A.address,10),'open with its reveal','safety net still waiting after 1 of 2 days');
await skip(86400+60);await W(await send(A,A.address,10));await W(await v.finishOpen(BA,10,sigFor(await rnd(10))));ok(await own(26)===await b.account(10),'after the safety net: random open works');
// cancel
await W(await v.createDrop(BA,[11],2,false));await W(await v.addItems(6,[it(27),it(28)]));await W(await v.cancel(6,[11]));
ok(await own(27)===A.address&&await own(28)===A.address,'cancel returns prizes');
// broken prize
const bad=await dep('MockNFT',A);const BD=await bad.getAddress();await W(await bad.mint(A.address,1));await W(await bad.setApprovalForAll(V,true));
await W(await v.createDrop(BA,[12],2,false));const DX=Number(await v.dropCount())-1;await W(await v.addItems(DX,[{c:BD,id:1,amt:0},it(29)]));await W(await v.seal(DX,0,ethers.ZeroHash,0));
const goodCode=await p.getCode(BD);await p.send('evm_setAccountCode',[BD,'0x60006000fd']);await W(await send(A,A.address,12));const rc=await W(await v.finishOpen(BA,12,sigFor(await rnd(12))));
ok(await own(29)===await b.account(12)&&await b.ownerOf(12)===A.address,'broken prize skipped, good prize and pack delivered');
ok(rc.logs.some(l=>{try{return v.interface.parseLog(l).name==='Owed'}catch(e){return false}}),'broken prize is kept for the opener');
ok(await v.owed721(BD,1)===A.address,'owed prize recorded for the opener');
await p.send('evm_setAccountCode',[BD,goodCode]);
await rv(v.connect(B).claim.staticCall([{c:BD,id:1,amt:0}],A.address,B.address),'not yours','stranger cannot claim an owed prize');
await W(await v.claim([{c:BD,id:1,amt:0}],A.address,A.address));ok(await bad.ownerOf(1)===A.address,'opener claims the prize once the token works again (nothing lost)');
await rv(v.claim.staticCall([{c:BD,id:1,amt:0}],A.address,A.address),'not yours','cannot claim twice');
// new Binder contract (renumbers on Bind)
const b5=await dep('BinderV5',A,'https://momowallet.app/m/',SIG.address);const B5=await b5.getAddress();await mintB(b5,A,1);await W(await v.allowBinder(B5));
await W(await v.createDrop(B5,[1],1,false));const D5=Number(await v.dropCount())-1;await W(await v.addItems(D5,[it(30)]));await W(await v.seal(D5,0,ethers.ZeroHash,0));
await W(await b5.bind(1,0));const T=await b5.tokenOf(1);ok(T===1000001n,'v5 pack renumbered by Bind');
await W(await b5['safeTransferFrom(address,address,uint256,bytes)'](A.address,V,T,'0x'));const r5=(await v.packState(B5,1))[2];
await W(await v.finishOpen(B5,T,sigFor(r5)));ok(await b5.ownerOf(T)===A.address&&await own(30)===await b5.account(1),'v5 pack opens and comes back with the same number');
// ---- audit Dec 18 ----
// finish order: packs of a drop settle in open order, so order/timing can't change prizes
for(let i=100;i<110;i++)await W(await nft.mint(A.address,i));
await mintB(b,A,6);const P0=Number(await b.totalSupply())-5; // 6 fresh Binders
await W(await v.createDrop(BA,[P0,P0+1,P0+2],1,false));const DQ=Number(await v.dropCount())-1;await W(await v.addItems(DQ,[100,101,102].map(it)));await W(await v.seal(DQ,0,ethers.ZeroHash,0));
await W(await send(A,A.address,P0));await W(await send(A,A.address,P0+1));
await rv(v.finishOpen.staticCall(BA,P0+1,sigFor(await rnd(P0+1))),'finish earlier packs first','second pack cannot be finished before the first (no re-roll by order)');
const nu=await v.nextUp(DQ);ok(Number(nu[0])===P0&&Number(nu[2])===2,'nextUp shows the pack to deliver and how many wait');
await W(await v.finishOpen(BA,P0,sigFor(await rnd(P0))));await W(await v.finishOpen(BA,P0+1,sigFor(await rnd(P0+1))));
ok(await b.ownerOf(P0)===A.address&&await b.ownerOf(P0+1)===A.address&&Number((await v.nextUp(DQ))[2])===0,'both delivered in order');
// a prize already in the vault cannot be listed again by someone else (non-standard NFT that ignores `from`)
const sl=await dep('SloppyNFT',A);const SL=await sl.getAddress();await W(await sl.mint(A.address,1));await W(await sl.setApprovalForAll(V,true));
await W(await v.createDrop(BA,[P0+3],1,false));const DS=Number(await v.dropCount())-1;await W(await v.addItems(DS,[{c:SL,id:1,amt:0}]));
await W(await b.transferFrom(A.address,B.address,P0+4));await W(await v.connect(B).createDrop(BA,[P0+4],1,false));const DT=Number(await v.dropCount())-1;
await rv(v.connect(B).addItems.staticCall(DT,[{c:SL,id:1,amt:0}]),'hold every prize','THEFT BLOCKED: a prize held for another drop cannot be listed twice');
// pack opened from inside another Binder; a prize that can't be delivered is claimable by the person holding the outer Binder
await mintB(b5,A,2);const bad2=await dep('MockNFT',A);const BD2=await bad2.getAddress();await W(await bad2.mint(A.address,1));await W(await bad2.setApprovalForAll(V,true));
await W(await v.createDrop(B5,[3],1,false));const DR=Number(await v.dropCount())-1;await W(await v.addItems(DR,[{c:BD2,id:1,amt:0}]));await W(await v.seal(DR,0,ethers.ZeroHash,0));
const wY=await b5.account(2);await W(await b5.transferFrom(A.address,wY,3));
const accY=new ethers.Contract(wY,O.BinderAccountV5.abi,A);const code2=await p.getCode(BD2);
await W(await accY.execute(B5,0,b5.interface.encodeFunctionData('safeTransferFrom(address,address,uint256,bytes)',[wY,V,3,'0x']),0));
ok(await b5.ownerOf(3)===V,'pack opened from inside another Binder');
await p.send('evm_setAccountCode',[BD2,'0x60006000fd']);await W(await v.finishOpen(B5,3,sigFor((await v.packState(B5,3))[2])));
ok(await b5.ownerOf(3)===wY&&await v.owed721(BD2,1)===wY,'pack went back inside the outer Binder; prize is kept for it');
await p.send('evm_setAccountCode',[BD2,code2]);
await rv(v.connect(B).claim.staticCall([{c:BD2,id:1,amt:0}],wY,B.address),'not yours','stranger cannot claim for a Binder wallet');
await W(await v.claim([{c:BD2,id:1,amt:0}],wY,wY));ok(await bad2.ownerOf(1)===wY,'holder of the outer Binder claims it into that Binder');
// a prize token that burns all gas cannot block a pack (and cannot block the packs queued behind it)
const hog=await dep('MockNFT',A);const HG=await hog.getAddress();await W(await hog.mint(A.address,1));await W(await hog.setApprovalForAll(V,true));
await W(await v.createDrop(BA,[P0+5],1,false));const DH=Number(await v.dropCount())-1;await W(await v.addItems(DH,[{c:HG,id:1,amt:0}]));await W(await v.seal(DH,0,ethers.ZeroHash,0));
await p.send('evm_setAccountCode',[HG,'0x5b600056']);/* JUMPDEST PUSH1 0 JUMP: infinite loop */
await W(await send(A,A.address,P0+5));const rcH=await W(await v.finishOpen(BA,P0+5,sigFor(await rnd(P0+5)),{gasLimit:3000000}));
ok(await b.ownerOf(P0+5)===A.address&&await v.owed721(HG,1)===A.address&&rcH.gasUsed<1200000n,'gas-burning prize token: pack still comes back, prize kept for claim (gas '+rcH.gasUsed+')');
// pool cap, allow-list is add-only
ok(Number(await v.MAX_POOL())===5000,'pool cap 5000');
ok(!O.MomoPackVault2.abi.some(f=>f.name==='setBinder'),'owner cannot un-allow a Binder collection (cannot freeze packs)');
// 1155 owed + claim
// owner powers
ok(!O.MomoPackVault2.abi.some(f=>f.type==='function'&&/withdraw|rescue|sweep/i.test(f.name)),'no owner withdraw function');
await rv(v.connect(B).allowBinder.staticCall(B5),'','non-owner cannot set binder');
// built-in drand checker: address(0) deploys Momo's own verifier in the same transaction
const v0=await dep('MomoPackVault2',A,BA,ethers.ZeroAddress);const dAddr=await v0.drand();
ok(dAddr!==ethers.ZeroAddress&&(await p.getCode(dAddr)).length>1000,'vault with 0 deploys its own drand checker');
const dv=new ethers.Contract(dAddr,O.MomoDrandVerifier.abi,p);ok((await dv.CHAIN_HASH()).toLowerCase()==='0x52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971','checker is drand quicknet');
const [okShort]=await dv.randomnessIfValid(1,'0x1234');ok(okShort===false,'checker rejects a bad-length signature');
{
// ---- ERC-20 token prizes + 25 per pack ----
const MAXU=ethers.MaxUint256;const T20=(c,a)=>({c,id:MAXU,amt:a});
const E=n=>ethers.parseUnits(String(n),18);
const tz1=await dep('MockToken',A);const T1=await tz1.getAddress();await W(await tz1.approve(V,MAXU));
ok(Number(await v.MAX_PER_PACK())===25,'max 25 NFTs/prizes per pack');
await mintB(b,A,2);const Q0=Number(await b.totalSupply())-1;
await W(await v.createDrop(BA,[Q0,Q0+1],2,false));const DT=Number(await v.dropCount())-1;
await W(await v.addItems(DT,[T20(T1,E(500)),T20(T1,E(100)),it(45),it(46)]));
ok((await tz1.balanceOf(V))===E(600),'token prizes moved into the vault');
await W(await v.seal(DT,0,ethers.ZeroHash,0));
await W(await send(A,A.address,Q0));await W(await v.finishOpen(BA,Q0,sigFor(await rnd(Q0))));
await W(await send(A,A.address,Q0+1));await W(await v.finishOpen(BA,Q0+1,sigFor(await rnd(Q0+1))));
const s0=await b.account(Q0),s1=await b.account(Q0+1);
const tok=(await tz1.balanceOf(s0))+(await tz1.balanceOf(s1));const nfts=[await own(45),await own(46)].filter(x=>x===s0||x===s1).length;
ok(tok===E(600)&&nfts===2&&(await tz1.balanceOf(V))===0n,'tokens and NFTs delivered into the opened packs ('+ethers.formatUnits(await tz1.balanceOf(s0))+' + '+ethers.formatUnits(await tz1.balanceOf(s1))+')');
ok(await b.ownerOf(Q0)===A.address&&await b.ownerOf(Q0+1)===A.address,'packs came back to the holder');
// fee-on-transfer refused
const ft=await dep('FeeToken',A);const FT=await ft.getAddress();await W(await ft.approve(V,MAXU));
await mintB(b,A,1);const Q2=Number(await b.totalSupply());await W(await v.createDrop(BA,[Q2],1,false));const DF=Number(await v.dropCount())-1;
await rv(v.addItems.staticCall(DF,[T20(FT,E(10))]),'prize did not arrive','fee-on-transfer token refused');
await rv(v.addItems.staticCall(DF,[T20(T1,0n)]),'','zero token amount refused');
// token with no return value (USDT style) works
const nr=await dep('NoRetToken',A);const NR=await nr.getAddress();await W(await nr.approve(V,MAXU));
await W(await v.addItems(DF,[T20(NR,E(7))]));await W(await v.seal(DF,0,ethers.ZeroHash,0));
await W(await send(A,A.address,Q2));await W(await v.finishOpen(BA,Q2,sigFor(await rnd(Q2))));
ok((await nr.balanceOf(await b.account(Q2)))===E(7),'no-return-value token delivered');
// token that refuses delivery: kept for claim, nothing lost
const bt=await dep('BlockToken',A);const BT=await bt.getAddress();await W(await bt.approve(V,MAXU));
await mintB(b,A,1);const Q3=Number(await b.totalSupply());await W(await v.createDrop(BA,[Q3],1,false));const DB=Number(await v.dropCount())-1;
await W(await v.addItems(DB,[T20(BT,E(3))]));await W(await v.seal(DB,0,ethers.ZeroHash,0));
const s3=await b.account(Q3);await W(await bt.setBlocked(s3));
await W(await send(A,A.address,Q3));await W(await v.finishOpen(BA,Q3,sigFor(await rnd(Q3))));
ok(await b.ownerOf(Q3)===A.address&&(await v.owed1155(BT,MAXU,A.address))===E(3),'refused token: pack still comes back, amount kept for claim');
await rv(v.connect(B).claim.staticCall([T20(BT,E(3))],A.address,B.address),'not yours','stranger cannot claim tokens');
await W(await v.claim([T20(BT,E(3))],A.address,A.address));ok((await bt.balanceOf(V))===0n&&(await v.owed1155(BT,MAXU,A.address))===0n,'pack holder claims the tokens');
// cancel returns tokens
await mintB(b,A,1);const Q4=Number(await b.totalSupply());await W(await v.createDrop(BA,[Q4],1,false));const DC=Number(await v.dropCount())-1;
const bef0=await tz1.balanceOf(A.address);await W(await v.addItems(DC,[T20(T1,E(9))]));await W(await v.cancel(DC,[Q4]));
ok((await tz1.balanceOf(A.address))===bef0,'cancel before seal returns tokens');
// 25 prizes in one pack: gas check
for(let i=200;i<224;i++)await W(await nft.mint(A.address,i));
await mintB(b,A,1);const Q5=Number(await b.totalSupply());await W(await v.createDrop(BA,[Q5],25,false));const D25=Number(await v.dropCount())-1;
const items25=[];for(let i=200;i<224;i++)items25.push(it(i));items25.push(T20(T1,E(1)));
await W(await v.addItems(D25,items25));await W(await v.seal(D25,0,ethers.ZeroHash,0));
await W(await send(A,A.address,Q5));const rc25=await W(await v.finishOpen(BA,Q5,sigFor(await rnd(Q5)),{gasLimit:24000000}));
let c25=0;const s5=await b.account(Q5);for(let i=200;i<224;i++)if(await own(i)===s5)c25++;
ok(c25===24&&(await tz1.balanceOf(s5))===E(1),'25-prize pack delivered in full');
ok(rc25.gasUsed<16000000n,'25-prize open gas '+rc25.gasUsed+' (< 16M, RPC cap 25M)');
}
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(2)});
