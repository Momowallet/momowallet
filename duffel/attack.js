// attack + random tests on the exact creation bytes the live page will deploy
const L='/home/claude/loader/node_modules/',fs=require('fs'),ganache=require(L+'ganache'),{ethers}=require(L+'ethers'),solc=require(L+'solc');
const im=p=>{try{return{contents:fs.readFileSync(L+p.replace('contracts@5.0.2/','contracts/'),'utf8')}}catch(e){return{error:p}}};
const src=`// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";import "@openzeppelin/contracts/token/ERC721/ERC721.sol";import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
interface IDuf{function loadTokenSame(address,address,uint256[] calldata,uint256) external;function loadToken(address,address,uint256[] calldata,uint256[] calldata) external;function loadNFTs(address,address,uint256[] calldata,uint256[] calldata) external;function loadETHSame(address,uint256[] calldata,uint256) external payable;function loadEditionSame(address,address,uint256,uint256[] calldata,uint256) external;}
contract E20 is ERC20("T","T"){constructor(){_mint(msg.sender,1e30);}}
contract NoRet{mapping(address=>uint)public balanceOf;mapping(address=>mapping(address=>uint))public allowance;constructor(){balanceOf[msg.sender]=1e30;}function approve(address s,uint a)external{allowance[msg.sender][s]=a;}function transferFrom(address f,address t,uint a)external{require(allowance[f][msg.sender]>=a);allowance[f][msg.sender]-=a;require(balanceOf[f]>=a);balanceOf[f]-=a;balanceOf[t]+=a;}}
contract Liar{function transferFrom(address,address,uint)external pure returns(bool){return false;}}
contract N7 is ERC721("N","N"){function mint(address t,uint a,uint b)external{for(uint i=a;i<=b;i++)_mint(t,i);}}
contract N11 is ERC1155(""){constructor(){_mint(msg.sender,1,1e9,"");}}
contract Evil{address d;address vt;address vn;address victim;address col;bool public hit;uint public tries;constructor(address a,address b,address c,address e,address f){d=a;vt=b;vn=c;victim=e;col=f;}
 function _go()internal{tries++;uint256[] memory a=new uint256[](1);a[0]=1;bool k;(k,)=d.call(abi.encodeCall(IDuf.loadTokenSame,(col,vt,a,1)));hit=hit||k;(k,)=d.call(abi.encodeCall(IDuf.loadNFTs,(col,vn,a,a)));hit=hit||k;(k,)=d.call(abi.encodeCall(IDuf.loadETHSame,(col,a,1)));hit=hit||k;}
 function transferFrom(address,address,uint)external returns(bool){_go();return true;}function safeTransferFrom(address,address,uint)external{_go();}function safeTransferFrom(address,address,uint,uint,bytes calldata)external{_go();}function ownerOf(uint)external pure returns(address){return address(1);}
 function direct()external{_go();}receive()external payable{_go();}}`;
const o=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources:{'X.sol':{content:src}},settings:{evmVersion:'paris',optimizer:{enabled:true,runs:200},outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}}),{import:im}));(o.errors||[]).filter(e=>e.severity=='error').forEach(e=>console.log(e.formattedMessage));const X=o.contracts['X.sol'];
const O=require('/home/claude/loader/out.json'),info=require('./info.json');const FAC='0x4e59b44847b379578588920cA78FbF26c0B4956C',REG='0x000000006551c19487814612e58FE06813775758',IMP='0x41C8f39463A868d3A88af00cd0fe7102F30E44eC';
const page=fs.readFileSync(process.argv[2],'utf8'),dep=page.match(/0x[0-9a-f]{4000,}/g).sort((a,b)=>b.length-a.length)[0];
(async()=>{let P=0,F=0;const ok=(n,c,x='')=>{c?P++:F++;console.log(c?'PASS':'FAIL',n,c?'':x)};
const g=ganache.provider({logging:{quiet:true},chain:{chainId:4663},miner:{blockGasLimit:32e6},wallet:{totalAccounts:4,defaultBalance:1000}});const p=new ethers.BrowserProvider(g,undefined,{cacheTimeout:-1});p.pollingInterval=5;const [A,V,Z]=await Promise.all([0,1,2].map(i=>p.getSigner(i)));
const w=async t=>(await t).wait(),G={gasLimit:30e6};const D=async(x,s,...a)=>{const c=await new ethers.ContractFactory(x.abi,x.evm?x.evm.bytecode.object:x.bin,s).deploy(...a,{gasLimit:9e6});await c.waitForDeployment();return c};
const set=(a,c)=>p.send('evm_setAccountCode',[a,c]);await set(REG,await p.getCode(await (await D(O.TestRegistry,A)).getAddress()));await set(IMP,await p.getCode(await (await D(O.MockAccount,A)).getAddress()));await set(FAC,'0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffe03601600081602082378035828234f58015156039578182fd5b8082525050506014600cf3');
ok('page deploy bytes = reviewed source + right registry and Stash code',dep==='0x'+'0'.repeat(64)+O.Duffel.bin+ethers.AbiCoder.defaultAbiCoder().encode(['address','address'],[REG,IMP]).slice(2));
await w(Z.sendTransaction({to:FAC,data:dep,gasLimit:3e6}));const code=await p.getCode(info.D);ok('lands at the fixed address',code.length>100);
const ops=[];{const b=Buffer.from(code.slice(2),'hex');const end=b.length-2-b.readUInt16BE(b.length-2);for(let i=0;i<end;i++){const c=b[i];ops.push(c);if(c>=0x60&&c<=0x7f)i+=c-0x5f}}ok('no SELFDESTRUCT, DELEGATECALL, CALLCODE, SSTORE except the lock',!ops.includes(0xff)&&!ops.includes(0xf4)&&!ops.includes(0xf2),1);console.log('   SSTORE count',ops.filter(x=>x===0x55).length);
const duf=s=>new ethers.Contract(info.D,O.Duffel.abi,s),T=await D(X.E20,V),NR=await D(X.NoRet,V),N=await D(X.N7,V),C=await D(X.N7,V),M=await D(X.N11,V),LI=await D(X.Liar,V);const a=c=>c.target;
await w(C.mint(V.address,1,150,G));await w(C.mint(V.address,151,300,G));await w(N.mint(V.address,1,150,G));await w(N.mint(V.address,151,300,G));
for(const t of[T,NR])await w(t.approve(info.D,ethers.MaxUint256));for(const n of[N,M,C])await w(n.setApprovalForAll(info.D,true));
const rev=async(n,f)=>{try{await f();ok(n,false,'did not revert')}catch(e){ok(n,true)}};const S=i=>duf(p).stashOf(a(C),i);
// victim has given every permission to Duffel; can a thief use any of it?
const z=duf(Z);await rev('thief: victim tokens',()=>z.loadTokenSame.staticCall(a(C),a(T),[1],1));await rev('thief: victim NFTs',()=>z.loadNFTs.staticCall(a(C),a(N),[1],[1]));await rev('thief: victim editions',()=>z.loadEditionSame.staticCall(a(C),a(M),1,[1],1));await rev('thief: NFT dressed up as token',()=>z.loadTokenSame.staticCall(a(C),a(N),[1],1));await rev('thief: no-return token',()=>z.loadToken.staticCall(a(C),a(NR),[1],[1]));
const ev=await D(X.Evil,Z,info.D,a(T),a(N),V.address,a(C));await w(ev.direct(G));for(const [f,x] of [['loadTokenSame',[a(C),a(ev),[1],1]],['loadNFTs',[a(C),a(ev),[1],[1]]],['loadEditionSame',[a(C),a(ev),1,[1],1]]])await w(duf(V)[f](...x,G));
{const b=await T.balanceOf(V.address);ok('evil token calling back in while the victim loads: gets nothing',!(await ev.hit())&&await ev.tries()===4n&&b===10n**30n&&await N.balanceOf(V.address)===300n,[await ev.hit(),await ev.tries()])}
await rev('token that lies (returns false) reverts',()=>duf(V).loadTokenSame.staticCall(a(C),a(LI),[1],1));
await rev('ETH too little',()=>duf(V).loadETHSame.staticCall(a(C),[1,2],10,{value:19}));await rev('ETH too much',()=>duf(V).loadETHSame.staticCall(a(C),[1,2],10,{value:21}));await rev('ETH amount overflow trick',()=>duf(V).loadETHSame.staticCall(a(C),[1,2],1n<<255n,{value:0}));await rev('plain ETH sent to Duffel bounces',()=>V.sendTransaction({to:info.D,value:1,gasLimit:1e5}).then(t=>t.wait()));
await rev('token sum overflow',()=>duf(V).loadToken.staticCall(a(C),a(ev),[1,2],[ethers.MaxUint256,1]));await rev('lengths differ',()=>duf(V).loadNFTs.staticCall(a(C),a(N),[1,2],[1]));await rev('collection that is a plain wallet',()=>duf(V).loadTokenSame.staticCall(Z.address,a(T),[1],1));await rev('into itself',()=>duf(V).loadNFTs.staticCall(a(C),a(C),[1],[2]));await rev('empty list',()=>duf(V).loadTokenSame.staticCall(a(C),a(T),[],1));await rev('one bad NFT in the batch: whole batch reverts',()=>duf(V).loadNFTs.staticCall(a(C),a(N),[1,2],[1,9999]));
await w(C.transferFrom(V.address,await duf(p).stashOf(a(N),300),300));await rev('two NFTs holding each other',()=>duf(V).loadNFTs.staticCall(a(C),a(N),[300],[300]));
// random rounds: nothing lost, nothing left behind, exact amounts
let R=12345;const rnd=n=>(R=(R*1103515245+12345)%2147483648)%n;const exp={},exN={},exE={},exEth={};let nid=1,sentT=0n,sentE=0n,bad=0;const BN=BigInt;
for(let r=0;r<120;r++){const n=1+rnd(12),ids=Array.from({length:n},()=>1+rnd(450)),k=rnd(5);if(k===0){const v=BN(1+rnd(1e6));await w(duf(V).loadTokenSame(a(C),a(T),ids,v,G));ids.forEach(i=>exp[i]=(exp[i]||0n)+v);sentT+=v*BN(n)}
 if(k===1){const v=ids.map(()=>BN(1+rnd(1e6)));await w(duf(V).loadToken(a(C),a(T),ids,v,G));ids.forEach((i,q)=>{exp[i]=(exp[i]||0n)+v[q];sentT+=v[q]})}
 if(k===2&&nid+n<299){const q=ids.map(()=>nid++);await w(duf(V).loadNFTs(a(C),a(N),ids,q,G));q.forEach((x,i)=>exN[x]=ids[i])}
 if(k===3){const v=BN(1+rnd(9));await w(duf(V).loadEditionSame(a(C),a(M),1,ids,v,G));ids.forEach(i=>exE[i]=(exE[i]||0n)+v);sentE+=v*BN(n)}
 if(k===4){const v=BN(1+rnd(1e9));await w(duf(V).loadETHSame(a(C),ids,v,{...G,value:v*BN(n)}));ids.forEach(i=>exEth[i]=(exEth[i]||0n)+v)}}
for(let i=1;i<=450;i++){const s=await S(i);if(await T.balanceOf(s)!==(exp[i]||0n)||await M.balanceOf(s,1)!==(exE[i]||0n)||await p.getBalance(s)!==(exEth[i]||0n))bad++}for(const x in exN)if(await N.ownerOf(x)!==await S(exN[x]))bad++;
ok('120 random loads: every one of 450 Stashes has exactly the right amount',bad===0,bad);ok('sender paid exactly that, not a unit more',await T.balanceOf(V.address)===10n**30n-sentT&&await M.balanceOf(V.address,1)===10n**9n-sentE);ok('Duffel kept nothing',await T.balanceOf(info.D)===0n&&await M.balanceOf(info.D,1)===0n&&await N.balanceOf(info.D)===0n&&await p.getBalance(info.D)===0n);
// preload, mint later, holder takes everything out
const id=450,s=await S(id);await w(duf(V).loadTokenSame(a(C),a(T),[id],777,G));await w(duf(V).loadNFTs(a(C),a(N),[id],[299],G));await w(duf(V).loadETHSame(a(C),[id],10n**18n,{...G,value:10n**18n}));const tb=await T.balanceOf(s),eb=await p.getBalance(s);await w(C.mint(Z.address,id,id));
const rg=new ethers.Contract(REG,O.TestRegistry.abi,Z);await w(rg.createAccount(IMP,ethers.ZeroHash,4663,a(C),id,{gasLimit:1e6}));const ac=(x)=>new ethers.Contract(s,O.MockAccount.abi,x);
await rev('someone else can’t take it out',()=>ac(V).execute.staticCall(a(T),0,T.interface.encodeFunctionData('transfer',[V.address,1]),0));
await w(ac(Z).execute(a(T),0,T.interface.encodeFunctionData('transfer',[Z.address,tb]),0,G));await w(ac(Z).execute(a(N),0,N.interface.encodeFunctionData('transferFrom',[s,Z.address,299]),0,G));await w(ac(Z).execute(Z.address,eb,'0x',0,G));
ok('loaded before mint, holder takes out tokens, NFT and ETH after',await T.balanceOf(Z.address)===tb&&await N.ownerOf(299)===Z.address&&await p.getBalance(s)===0n);
console.log(P,'pass',F,'fail');process.exit()})().catch(e=>{console.log('ERR',e.shortMessage||e.message,e.stack.slice(0,500));process.exit(1)});
