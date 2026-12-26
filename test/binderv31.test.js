const ganache=require('ganache');const {ethers}=require('ethers');const O=require('../out/binderv31.json');
const REG='0x000000006551c19487814612e58FE06813775758';
(async()=>{
const g=ganache.provider({logging:{quiet:true},chain:{chainId:4663},wallet:{totalAccounts:5,defaultBalance:100}});
const p=new ethers.BrowserProvider(g);p.pollingInterval=20;const [A,B,C,D]=await Promise.all([0,1,2,3].map(i=>p.getSigner(i)));
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('PASS',m)}else{fail++;console.log('FAIL',m)}};
const why=e=>{const seen=new Set(),out=[];const walk=o=>{if(!o||typeof o!=='object'||seen.has(o))return;seen.add(o);for(const k of Object.keys(o)){const v=o[k];if(typeof v==='string'&&/^0x08c379a0/.test(v)){try{out.push(ethers.AbiCoder.defaultAbiCoder().decode(['string'],'0x'+v.slice(10))[0])}catch(_){}}else walk(v)}};walk(e);if(e.reason)out.push(e.reason);return out.join(' / ')};
const rv=async(pr,msg,m)=>{try{const t=await pr;if(t&&t.wait)await t.wait();fail++;console.log('FAIL (no revert)',m)}catch(e){const r=why(e);if(!msg||r.includes(msg)){pass++;console.log('PASS',m)}else{fail++;console.log('FAIL wrong revert',m,'=>',r)}}};
const dep=async(n,s,...a)=>{const f=new ethers.ContractFactory(O[n].abi,O[n].bin,s);const c=await f.deploy(...a);await c.waitForDeployment();return c};
const tr=await dep('TestRegistry',A);const code=await p.getCode(await tr.getAddress());
await p.send('evm_setAccountCode',[REG,code]);
const SIG=ethers.Wallet.createRandom();const {k1Sign}=require('./k1sign.js');const b=await dep('BinderV31',A,'https://momowallet.app/m/',SIG.address);
const mkPass=async(who,qty,dl,key)=>{const h=await b.passHash(who,qty,dl);return k1Sign(ethers.getBytes(ethers.hashMessage(ethers.getBytes(h))),BigInt((key||SIG).privateKey))};
const now0=async()=>(await p.getBlock('latest')).timestamp;const BA=await b.getAddress();
const nft=await dep('MockNFT',A);const N=await nft.getAddress();const tok=await dep('MockToken',A);
const acc=w=>new ethers.Contract(w,O.BinderAccount.abi,p);
const a=A.address,bb=B.address,cc=C.address;
{const dl=(await now0())+600;
await rv(b.mint(2,dl,'0x'+'11'.repeat(65)),'','no pass rejected');
await rv(b.mint(2,dl,await mkPass(a,2,dl,ethers.Wallet.createRandom())),'momowallet.app','wrong signer rejected');
await rv(b.connect(B).mint(2,dl,await mkPass(a,2,dl)),'momowallet.app','pass for other wallet rejected');
await rv(b.mint(3,dl,await mkPass(a,2,dl)),'momowallet.app','qty mismatch rejected');
const old=(await now0())-10;await rv(b.mint(2,old,await mkPass(a,2,old)),'expired','expired pass rejected');
const far=(await now0())+7200;await rv(b.mint(2,far,await mkPass(a,2,far)),'too long','long pass rejected');
const sg=await mkPass(a,2,dl);await (await b.mint(2,dl,sg)).wait();ok(Number(await b.totalSupply())===2,'valid pass mints');
await rv(b.mint.staticCall(2,dl,sg),'momowallet.app','pass cannot be reused');
await rv(b.connect(B).setSigner(bb),'','non-owner cannot set signer');
const S2=ethers.Wallet.createRandom();const dl2=(await now0())+600;const sOld=await mkPass(bb,1,dl2);await (await b.setSigner(S2.address)).wait();
await rv(b.connect(B).mint(1,dl2,sOld),'momowallet.app','old signer pass rejected after rotate');
await (await b.connect(B).mint(1,dl2,await mkPass(bb,1,dl2,S2))).wait();ok((await b.ownerOf(3))===bb,'new signer pass works');
await (await b.connect(B).transferFrom(bb,a,3)).wait();}
const w1=await b.account(1),w2=await b.account(2);ok((await p.getCode(w1)).length>10,'wallet 1 deployed');
ok(Number(await b.idOfWallet(w1))===1,'idOfWallet');
const W1=acc(w1);const t=await W1.token();ok(t[1]===BA&&Number(t[2])===1&&Number(t[0])===4663,'token() footer');
ok((await W1.owner())===a,'owner()');
await (await nft.mint(a,5)).wait();await (await nft.mint(a,6)).wait();
await (await nft['safeTransferFrom(address,address,uint256)'](a,w1,5)).wait();ok((await nft.ownerOf(5))===w1,'NFT into Binder');
await (await tok.transfer(w1,1000n)).wait();await (await A.sendTransaction({to:w1,value:ethers.parseEther('1')})).wait();
const NI=new ethers.Interface(O.MockNFT.abi),TI=new ethers.Interface(O.MockToken.abi);
const takeNFT=(s,to,id)=>W1.connect(s).execute(N,0,NI.encodeFunctionData('safeTransferFrom(address,address,uint256)',[w1,to,id]),0);
// unbound holder moves
await (await takeNFT(A,a,5)).wait();ok((await nft.ownerOf(5))===a,'unbound: take out to wallet');
await (await nft['safeTransferFrom(address,address,uint256)'](a,w1,5)).wait();
await rv(takeNFT(B,bb,5),'not the holder','stranger cannot take out');
await rv(W1.connect(A).execute(N,0,NI.encodeFunctionData('setApprovalForAll',[bb,true]),0),'only sending','approve blocked');
await rv(W1.connect(A).execute(await tok.getAddress(),0,TI.encodeFunctionData('approve',[bb,1]),0),'only sending','ERC20 approve blocked');
await rv(W1.connect(A).execute(N,0,NI.encodeFunctionData('transferFrom',[a,bb,6]),0),'own things','transferFrom other owner blocked');
await rv(W1.connect(A).execute(N,0,'0x',1),'only call','delegatecall blocked');
ok((await W1.isValidSignature(ethers.ZeroHash,'0x'))==='0xffffffff','never signs');
await (await W1.connect(A).execute(await tok.getAddress(),0,TI.encodeFunctionData('transfer',[a,10n]),0)).wait();ok((await tok.balanceOf(w1))===990n,'ERC20 out unbound');
const gb=async x=>BigInt(await p.send('eth_getBalance',[x,'latest']));const e0=await gb(cc);await (await W1.connect(A).execute(cc,ethers.parseEther('0.1'),'0x',0)).wait();console.log('w1 bal',await p.getBalance(w1));const e1=await gb(cc);console.log('eth diff',e1-e0);ok(e1-e0===ethers.parseEther('0.1'),'ETH out unbound');
// marketplace while unbound
await (await b.setApprovalForAll(D.address,true)).wait();
await rv(b.connect(D).transferFrom(a,cc,1),'must be bound','marketplace sale blocked while unbound');
// direct send unbound
await (await b.transferFrom(a,bb,1)).wait();ok((await b.ownerOf(1))===bb,'holder can send unbound directly');
await (await b.connect(B).transferFrom(bb,a,1)).wait();
// bind
const now=(await p.getBlock('latest')).timestamp;
await rv(b.bind(1,now+6*365*86400),'max 5 years','5 year cap');
await rv(b.connect(B).bind(1,now+3600),'not the holder','stranger cannot bind');
await (await b.bind(1,now+3600)).wait();ok(await b.isBound(1),'bound');
await rv(b.bind(1,now+7200),'already bound','no double bind');
await rv(takeNFT(A,a,5),'bound','bound: cannot take out');
await rv(W1.connect(A).execute(cc,1,'0x',0),'bound','bound: cannot send ETH');
await rv(b.unbind(1),'locked until','cannot unbind before date');
await rv(b.extend(1,now+60),'later date','extend must be later');
await (await b.extend(1,now+7200)).wait();ok(Number((await b.bindInfo(1))[1])===now+7200,'extend works');
// add while bound
await (await nft['safeTransferFrom(address,address,uint256)'](a,w1,6)).wait();ok((await nft.ownerOf(6))===w1,'add while bound');
// sale while bound
try{await b.connect(D).transferFrom.staticCall(a,cc,1);console.log('STATIC OK')}catch(e){console.log('STATIC ERR',e.shortMessage, e.reason)}console.log('DBG',await b.isBound(1),await b.isVaulted(1),await b.ownerOf(1)===a);await (await b.connect(D).transferFrom(a,cc,1,{gasLimit:600000})).wait();ok((await b.ownerOf(1))===cc,'marketplace sale while bound');
ok(await b.isBound(1),'bind carries over to buyer');
await rv(takeNFT(C,cc,5),'bound','buyer cannot take out while bound');
console.log('owner now',await b.ownerOf(1),'A',a,'C',cc,'w1.owner',await W1.owner());try{await W1.connect(A).execute.staticCall(N,0,NI.encodeFunctionData('safeTransferFrom(address,address,uint256)',[w1,a,5]),0)}catch(e){console.log('static:',why(e))}
await rv(W1.connect(A).execute.staticCall(N,0,NI.encodeFunctionData('safeTransferFrom(address,address,uint256)',[w1,a,5]),0),'not the holder','old owner locked out');
// time passes, stays bound
await p.send('evm_increaseTime',[8000]);await p.send('evm_mine',[]);
ok(await b.isBound(1),'still bound after date');
ok((await b.bindInfo(1))[2]===true,'canUnbind true');
// resale after date still works (bound)
await (await b.connect(C).setApprovalForAll(D.address,true)).wait();
await (await b.connect(D).transferFrom(cc,bb,1)).wait();ok((await b.ownerOf(1))===bb,'resale after date while still bound');
await rv(b.connect(C).unbind(1),'not the holder','seller cannot unbind after sale');
await (await b.connect(B).unbind(1)).wait();ok(!(await b.isBound(1)),'new owner unbinds');
await (await takeNFT(B,bb,5)).wait();ok((await nft.ownerOf(5))===bb,'new owner takes out');
await (await b.connect(B).setApprovalForAll(D.address,true)).wait();
await rv(b.connect(D).transferFrom(bb,a,1),'must be bound','unbound again: sale blocked');
// batch take out (binder 1 owned by B, unbound, holds nft 6)
await (await nft.connect(B)['safeTransferFrom(address,address,uint256)'](bb,w1,5)).wait();
const ops=[5,6].map(i=>({to:N,value:0,data:NI.encodeFunctionData('safeTransferFrom(address,address,uint256)',[w1,bb,i]),operation:0}));
await (await W1.connect(B).executeBatch(ops)).wait();ok((await nft.ownerOf(5))===bb&&(await nft.ownerOf(6))===bb,'executeBatch takes out all');
await rv(W1.connect(A).executeBatch(ops),'not the holder','batch stranger blocked');
await rv(W1.connect(B).executeBatch([{to:N,value:0,data:NI.encodeFunctionData('setApprovalForAll',[cc,true]),operation:0}]),'only sending','batch approve blocked');
// time vault (binder 2 is inside w1; use a fresh one)
{await (await b.setSigner(SIG.address)).wait();const dl=(await now0())+600;await (await b.connect(C).mint(1,dl,await mkPass(cc,1,dl))).wait();const vid=Number(await b.totalSupply());
const nowv=await now0();await rv(b.connect(C).bindVault(vid,nowv-5),'future date','vault needs future date');
await (await b.connect(C).bindVault(vid,nowv+3600)).wait();ok(await b.isVaulted(vid),'vaulted');ok(await b.isBound(vid),'vault is bound');
await rv(b.connect(C).transferFrom(cc,a,vid),'time vault','vault blocks direct send');
await (await b.connect(C).setApprovalForAll(D.address,true)).wait();await rv(b.connect(D).transferFrom(cc,a,vid),'time vault','vault blocks marketplace sale');
await rv(b.connect(C).unbind(vid),'locked until','vault cannot unbind early');
await (await b.connect(C).extend(vid,nowv+7200)).wait();ok(await b.isVaulted(vid),'extend keeps vault');
await p.send('evm_increaseTime',[7300]);await p.send('evm_mine',[]);
ok(!(await b.isVaulted(vid)),'vault ends at date');ok(await b.isBound(vid),'still bound after vault date');
await (await b.connect(D).transferFrom(cc,a,vid,{gasLimit:600000})).wait();ok((await b.ownerOf(vid))===a,'sellable after vault date while bound');
await (await b.unbind(vid,{gasLimit:600000})).wait();ok(!(await b.isBound(vid)),'unbind after vault');}
// loops
await rv(b.connect(B).transferFrom(bb,w1,1),'inside itself','no Binder into itself');
await rv(b.connect(B)['safeTransferFrom(address,address,uint256)'](bb,w1,1),'inside itself','no Binder into itself (safe)');
await (await b.transferFrom(a,w1,2)).wait();ok((await b.ownerOf(2))===w1,'Binder 2 inside Binder 1');
await rv(b.connect(B).transferFrom(bb,w2,1),'inside itself','no 2-loop');
// nested: binder 2 inside binder1: holder of 1 controls 2 via w1 execute
const W2=acc(w2);ok((await W2.owner())===w1,'nested owner');
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
