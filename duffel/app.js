(()=>{
const E=ethers,$=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),nf=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:6});
const short=a=>a.slice(0,6)+'…'+a.slice(-4),lc=s=>String(s).toLowerCase(),wait=ms=>new Promise(r=>setTimeout(r,ms)),isA=a=>/^0x[0-9a-fA-F]{40}$/.test(String(a).trim());
const CHAIN=4663,HEX='0x1237',RPC='https://rpc.mainnet.chain.robinhood.com',BS='https://robinhoodchain.blockscout.com';
const DUFFEL='@@DUFFEL@@',FACTORY='0x4e59b44847b379578588920cA78FbF26c0B4956C',DEPLOY='@@DEPLOY@@',MC='0xcA11bde05977b3631167028862bE2a173976CA11';
const REG='0x000000006551c19487814612e58FE06813775758',IMP='0x41C8f39463A868d3A88af00cd0fe7102F30E44eC',DEAD='0x000000000000000000000000000000000000dead',Z32='0x'+'0'.repeat(64);
/* these go into a Stash but can never come out (tested Dec 16 to 18) */
const STUCK={'0x726a36e0941e1ff845fe41bf0702385fa921375f':'Hoodrai','0x7a543c61c021e9a5c7949fabdc2f4e0a58088daf':'LAMMBs','0x6eecd2f903a8d8ca0086dc16bec11b3c22fbf5cb':'Bamboo Ronins'};
const THUMB={'0x2cfc8d1a8cdd573cf80b613275efe4b19c091ef4':''};
const mk=u=>new E.JsonRpcProvider(u,CHAIN,{staticNetwork:true,batchMaxCount:8,cacheTimeout:-1}),pub=mk(RPC);let mine='';try{mine=localStorage.getItem('duffel:rpc')||''}catch(e){}
/* everything runs in the visitor's browser: their own link if they saved one, else the chain's public one. Never ours. */
const rd=/^https:\/\//.test(mine)?mk(mine):pub;
const I=new E.Interface(['function owner() view returns(address)','function name() view returns(string)','function symbol() view returns(string)','function decimals() view returns(uint8)','function maxSupply() view returns(uint256)','function totalSupply() view returns(uint256)','function supportsInterface(bytes4) view returns(bool)','function ownerOf(uint256) view returns(address)','function balanceOf(address) view returns(uint256)','function allowance(address,address) view returns(uint256)','function approve(address,uint256) returns(bool)','function isApprovedForAll(address,address) view returns(bool)','function setApprovalForAll(address,bool)','function transfer(address,uint256) returns(bool)','function transferFrom(address,address,uint256)','function safeTransferFrom(address,address,uint256)']);
const I2=new E.Interface(['function balanceOf(address,uint256) view returns(uint256)','function safeTransferFrom(address,address,uint256,uint256,bytes)']);
const D=new E.Interface(['function loadTokenSame(address,address,uint256[],uint256)','function loadToken(address,address,uint256[],uint256[])','function loadNFTs(address,address,uint256[],uint256[])','function loadEditionSame(address,address,uint256,uint256[],uint256)','function loadETHSame(address,uint256[],uint256) payable','event LoadedTokens(address indexed,address indexed,address indexed,uint256,uint256)','event LoadedNFTs(address indexed,address indexed,address indexed,uint256)','event LoadedETH(address indexed,address indexed,uint256,uint256)','error Error(string)']);
const TB=new E.Interface(['function token() view returns(uint256,address,uint256)']);
const M=new E.Interface(['function aggregate3((address target,bool allowFailure,bytes callData)[]) payable returns((bool success,bytes returnData)[])']);
const reverted=e=>e?.code==='CALL_EXCEPTION'||e?.info?.error?.code===3||/revert/i.test(e?.info?.error?.message||e?.error?.message||e?.message||'');
async function again(f,n=5){for(let i=0;;i++)try{return await f()}catch(e){if(reverted(e)||i>=n-1)throw e;await wait(350*2**i)}}
const call=(to,fn,a=[],i=I)=>again(()=>rd.call({to,data:i.encodeFunctionData(fn,a)})).then(r=>i.decodeFunctionResult(fn,r)[0]);
const maybe=(to,fn,a=[])=>call(to,fn,a).catch(e=>{if(e.code==='CALL_EXCEPTION'||e.code==='BAD_DATA'||reverted(e))return null;throw e});
async function multi(calls,step=400,tick){const out=Array(calls.length);let k=0,done=0;const go=async()=>{while(k<calls.length){const s=k;k+=step;const part=calls.slice(s,s+step);const r=await again(()=>rd.call({to:MC,data:M.encodeFunctionData('aggregate3',[part.map(c=>[c[0],true,c[1]])])}));M.decodeFunctionResult('aggregate3',r)[0].forEach((x,i)=>out[s+i]=x.success&&x.returnData!=='0x'?x.returnData:null);done+=part.length;tick&&tick(done)}};await Promise.all([go(),go(),go()]);return out}
const INIT=E.concat(['0x3d60ad80600a3d3981f3363d3d373d3d3d363d73',IMP,'0x5af43d82803e903d91602b57fd5bf3']);
const stash=(c,id)=>E.getCreate2Address(REG,Z32,E.keccak256(E.concat([INIT,E.AbiCoder.defaultAbiCoder().encode(['bytes32','uint256','address','uint256'],[Z32,CHAIN,c,id])])));
window.stashOf=stash;
/* ---- state ---- */
const LS={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const S={addr:new URLSearchParams(location.search).get('c')||LS.get('duffel:c',''),max:'',kind:'token',tok:'',tokP:'',amt:'',nft:'',nftP:'',nfts:'',ed:'',edP:'',edI:'',who:'minted',from:'1',to:'',pick:'',list:'',spr:'same',win:'',seed:1,show:8,tiles:24,ok:false};
let prov=null,me='',C=null,cErr='',cBusy='',live=null,W={tok:null,nft:null,ed:null},A=null,aErr='',held=null,heldKey='',job=null,busy=false,msg='',tok=0,wtok=0,atok=0;
const KIND={token:'Tokens',nft:'NFTs',ed:'Editions',eth:'ETH'},GAS={token:34e3,nft:52e3,ed:43e3,eth:41e3},PER={token:300,nft:250,ed:250,eth:300};
/* ---- wallet ---- */
async function connect(){msg='';let p=null;try{p=window.pickWallet?await window.pickWallet():window.ethereum}catch(e){}if(!p)return;try{const a=await p.request({method:'eth_requestAccounts'});if(a&&a[0])attach(p,a[0])}catch(e){msg=say(e);draw()}}
function attach(p,a){if(prov!==p){prov=p;try{p.on&&p.on('accountsChanged',x=>{if(p!==prov)return;if(x&&x[0]){if(lc(x[0])!==lc(me))setMe(x[0])}})}catch(e){}}setMe(a)}
function setMe(a){me=E.getAddress(a);try{window.MMWallet?.remember?.(me,prov)}catch(e){}W={tok:null,nft:null,ed:null};A=null;held=null;heldKey='';S.tok=S.nft=S.ed='';job=LS.get(jk(),null);busy=false;msg='';checkCol();loadWallet();fields();draw();checkAsset()}
async function restore(){for(let i=0;i<20&&!window.MMWallet?.restore;i++)await wait(100);if(me)return;try{const p=await window.MMWallet?.restore?.();if(p&&!me){const a=await p.request({method:'eth_accounts'});if(a&&a[0]&&!me)attach(p,a[0])}}catch(e){}}
async function ready(){const a=await prov.request({method:'eth_accounts'}).catch(()=>[]);let x=a&&a[0];if(!x)x=(await prov.request({method:'eth_requestAccounts'}))[0];if(lc(x)!==lc(me)){setMe(x);throw Error('Your wallet switched accounts. Check everything again.')}
 const on=async()=>Number(await prov.request({method:'eth_chainId'}))===CHAIN;if(await on())return;
 try{await prov.request({method:'wallet_switchEthereumChain',params:[{chainId:HEX}]})}catch(e){if(e?.code===4001)throw e;await prov.request({method:'wallet_addEthereumChain',params:[{chainId:HEX,chainName:'Robinhood Chain',nativeCurrency:{name:'Ether',symbol:'ETH',decimals:18},rpcUrls:[RPC],blockExplorerUrls:[BS]}]})}
 if(!await on())throw Error('Your wallet isn’t on Robinhood Chain. Switch it, then try again.')}
async function send(tx){const h=x=>'0x'+BigInt(x).toString(16);const q={from:me,to:tx.to,data:tx.data};if(tx.value)q.value=h(tx.value);if(tx.gas)q.gas=h(tx.gas);return prov.request({method:'eth_sendTransaction',params:[q]})}
async function mined(hash,alt){for(let i=0;i<200;i++){let r=null;try{r=await rd.getTransactionReceipt(hash)}catch(e){}if(r){if(r.status===1)return true;throw Error('That transaction failed on the chain. Nothing in it moved.')}if(alt&&i>20&&i%10===0&&await alt().catch(()=>false))return true;await wait(i<20?900:2500)}throw Error('Still waiting on the chain. Check your wallet, then come back and tap Keep going.')}
const why=e=>{let d=e?.data||e?.info?.error?.data||e?.error?.data;if(d&&typeof d==='object')d=d.data||d.result;try{const p=d&&D.parseError(d);if(p)return p.args[0]}catch(x){}return e?.reason||''};
function say(e){const c=e?.code??e?.info?.error?.code,m=String(e?.info?.error?.message||e?.shortMessage||e?.message||e);if(c===4001||c==='ACTION_REJECTED'||/reject|denied|cancel/i.test(m))return'You cancelled it. Nothing moved on that one.';if(c===-32002)return'Your wallet already has a request open. Finish that one first.';if(c==='INSUFFICIENT_FUNDS'||/insufficient funds/i.test(m))return'Not enough ETH in this wallet for the gas.';if(/429|rate|network|fetch|timeout/i.test(m)&&!/robinhood chain/i.test(m))return'The chain is slow to answer. Wait a few seconds and try again.';return m.slice(0,180)}
/* ---- collection ---- */
let ct=0;const checkLater=()=>{clearTimeout(ct);C=null;cErr='';ct=setTimeout(checkCol,350);draw()};
async function creators(a){const r=[];try{const j=await(await fetch(BS+'/api/v2/addresses/'+a)).json();if(j.creator_address_hash)r.push(j.creator_address_hash);const t=j.creation_transaction_hash||j.creation_tx_hash;if(t){const x=await again(()=>rd.getTransaction(t));if(x)r.push(x.from)}}catch(e){}return r.map(lc)}
async function checkCol(){const k=++tok,a=S.addr.trim();C=null;cErr='';cBusy='';if(!a){draw();return}if(!isA(a)){cErr='That’s not a collection address. It starts with 0x and has 42 characters.';draw();return}
 LS.set('duffel:c',a);cBusy='Checking the collection…';draw();try{const code=await again(()=>rd.getCode(a));if(k!==tok)return;if(code==='0x')throw Error('No collection at that address on Robinhood Chain.');
 const [is721,name,own,mx,ts]=await Promise.all([maybe(a,'supportsInterface',['0x80ac58cd']),maybe(a,'name'),maybe(a,'owner'),maybe(a,'maxSupply'),maybe(a,'totalSupply')]);if(k!==tok)return;
 if(!is721)throw Error('That one isn’t a standard NFT collection (ERC-721), so its NFTs have no Stashes.');
 const c={a:E.getAddress(a),n:name||'This collection',own:own?lc(own):'',mx:mx&&mx<=100000n?Number(mx):0,ts:ts!=null&&ts<=100000n?Number(ts):null,st:null,zero:false};
 let boss=false;if(me){boss=c.own===lc(me);if(!boss)boss=(await creators(a)).includes(lc(me));if(k!==tok)return}c.boss=boss;if(!boss&&S.who==='all')S.who='minted';
 S.max=String(c.mx||c.ts||'');S.to=S.max;C=c;cBusy='';fields();draw();if(me)await scan(k)}
 catch(e){if(k!==tok)return;cBusy='';cErr=C?'':say(e);if(C)C.scanErr=true;draw()}}
const top=()=>Math.min(20000,C?(C.mx||parseInt(S.max)||0):0);
async function scan(k=tok){const c=C;if(!c||!me)return;const n=top();if(!n){draw();return}c.scanErr=false;c.st=null;c.prog=0;draw();
 try{const r=await multi(Array.from({length:n+1},(_,i)=>[c.a,I.encodeFunctionData('ownerOf',[i])]),400,d=>{c.prog=d;if(C===c)$('n1')&&n1()});if(C!==c||k!==tok)return;
 /* 0 = not there yet, 1 = minted, 2 = burned */
 const st=r.map(x=>{if(!x||x.length<66)return 0;const o='0x'+x.slice(26,66);return o===E.ZeroAddress?0:lc(o)===DEAD?2:1});c.zero=st[0]===1;if(c.zero&&c.mx)st.length=c.mx;c.st=st;c.minted=st.filter((x,i)=>x===1&&(i||c.zero)).length;c.burned=st.filter(x=>x===2).length;if(c.boss&&!c.minted&&S.who==='minted'){S.who='all';fields()}draw()}
 catch(e){if(C===c){c.scanErr=true;draw()}}}
/* ---- what's in the wallet ---- */
async function pages(u,cap=60){const out=[];let q='';for(let i=0;i<cap;i++){const r=await fetch(u+(q?(u.includes('?')?'&':'?')+q:''));if(!r.ok)throw Error('explorer');const j=await r.json();out.push(...(j.items||[]));if(!j.next_page_params)break;q=new URLSearchParams(j.next_page_params).toString()}return out}
async function loadWallet(){const k=++wtok,w=me,b=BS+'/api/v2/addresses/'+w,ad=t=>t.address_hash||t.address;
 pages(b+'/tokens?type=ERC-20',6).then(r=>{if(k!==wtok)return;W.tok=r.map(x=>({a:ad(x.token),n:x.token.symbol||'Token',v:x.value,d:+(x.token.decimals||18)})).filter(x=>isA(x.a));fields();draw()}).catch(()=>{if(k===wtok){W.tok=[];fields()}});
 pages(b+'/nft/collections?type=ERC-721',6).then(r=>{if(k!==wtok)return;W.nft=r.map(x=>({a:ad(x.token),n:x.token.name||'NFTs',v:x.amount})).filter(x=>isA(x.a));fields();draw()}).catch(()=>{if(k===wtok){W.nft=[];fields()}});
 pages(b+'/nft?type=ERC-1155',10).then(r=>{if(k!==wtok)return;W.ed=r.map(x=>({a:ad(x.token),id:String(x.id),n:(x.metadata&&x.metadata.name)||(x.token.name||'Edition')+' #'+x.id,v:x.value})).filter(x=>isA(x.a));fields();draw()}).catch(()=>{if(k===wtok){W.ed=[];fields()}})}
/* the chosen item, read fresh from the chain */
const pickA=()=>S.kind==='token'?(S.tok==='paste'?S.tokP.trim():S.tok):S.kind==='nft'?(S.nft==='paste'?S.nftP.trim():S.nft):S.kind==='ed'?(S.ed==='paste'?S.edP.trim():S.ed.split('|')[0]):'';
const pickId=()=>S.ed==='paste'?S.edI.trim():S.ed.split('|')[1]||'';
let at=0;const assetLater=()=>{A=null;aErr='';held=null;heldKey='';clearTimeout(at);at=setTimeout(checkAsset,250)};
async function checkAsset(){const k=++atok,kind=S.kind;A=null;aErr='';if(!me){draw();return}
 try{if(kind==='eth'){const b=await again(()=>rd.getBalance(me));if(k===atok){A={kind,a:'',n:'ETH',d:18,bal:b};draw()}return}
 const a=pickA();if(!a){draw();return}if(!isA(a)){aErr='That address doesn’t look right.';draw();return}
 if(C&&lc(a)===lc(C.a)){aErr='You can’t load a collection into itself. It would lock both for good.';draw();return}
 if(STUCK[lc(a)]){aErr=STUCK[lc(a)]+' NFTs can go into a Stash but never come out, so Duffel won’t load them.';draw();return}
 if(await again(()=>rd.getCode(a))==='0x')throw Error('Nothing at that address on Robinhood Chain.');
 let x;if(kind==='token'){const [n,d,b]=await Promise.all([maybe(a,'symbol'),maybe(a,'decimals'),maybe(a,'balanceOf',[me])]);if(d==null||b==null)throw Error('That one isn’t a token.');x={kind,a:E.getAddress(a),n:n||'Token',d:Number(d),bal:b}}
 else if(kind==='nft'){const [n,is,b]=await Promise.all([maybe(a,'name'),maybe(a,'supportsInterface',['0x80ac58cd']),maybe(a,'balanceOf',[me])]);if(!is)throw Error('That one isn’t a standard NFT collection.');x={kind,a:E.getAddress(a),n:n||'NFT',bal:b||0n}}
 else{const id=pickId();if(!/^\d+$/.test(id)){if(k===atok){aErr=S.edI?'Edition number has to be a number.':'';draw()}return}const [n,is,b]=await Promise.all([maybe(a,'name'),maybe(a,'supportsInterface',['0xd9b67a26']),call(a,'balanceOf',[me,id],I2).catch(e=>{if(reverted(e))return null;throw e})]);if(!is||b==null)throw Error('That one isn’t an edition (ERC-1155).');x={kind,a:E.getAddress(a),id,n:(W.ed||[]).find(y=>lc(y.a)===lc(a)&&y.id===id)?.n||(n||'Edition')+' #'+id,d:0,bal:b}}
 if(k!==atok)return;A=x;draw();if(kind==='nft')loadHeld(x)}catch(e){if(k===atok){aErr=say(e);draw()}}}
async function loadHeld(x){const key=me+x.a;if(heldKey===key&&held)return;heldKey=key;held=null;tilesNft();try{const r=await pages(`${BS}/api/v2/tokens/${x.a}/instances?holder_address_hash=${me}`,60);if(heldKey!==key)return;held=r.map(i=>({id:String(i.id),im:/^https:/.test(i.image_url||'')?i.image_url:''})).sort((a,b)=>BigInt(a.id)<BigInt(b.id)?-1:1)}catch(e){if(heldKey===key)held=[]}tilesNft();draw()}
/* ---- numbers ---- */
const nums=(t,lim,big)=>{const o=new Set();for(const p of String(t).split(/[\s,]+/).filter(Boolean)){const m=p.match(/^#?(\d{1,78})(?:-#?(\d{1,78}))?$/);if(!m)return{e:`“${p.slice(0,14)}” isn’t a number.`};if(!m[2]){if(!big&&m[1].length>7)return{e:`#${m[1].slice(0,12)} is too high.`};o.add(big?String(BigInt(m[1])):+m[1]);continue}const a=BigInt(m[1]),b=BigInt(m[2]);if(b<a)return{e:`${p.slice(0,20)}: the second number has to be bigger.`};if(b-a>20000n)return{e:'That range is too big.'};for(let i=a;i<=b;i++)o.add(big?String(i):Number(i))}return{l:[...o]}};
const squash=l=>{l=[...l].map(BigInt).sort((a,b)=>a<b?-1:1);const o=[];for(let i=0;i<l.length;){let j=i;while(j+1<l.length&&l[j+1]===l[j]+1n)j++;o.push(j>i?`${l[i]}-${l[j]}`:`${l[i]}`);i=j+1}return o.join(', ')};
const mix=(l,seed)=>{l=[...l];let x=seed>>>0||1;for(let i=l.length-1;i>0;i--){x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;const j=x%(i+1);[l[i],l[j]]=[l[j],l[i]]}return l};
const newSeed=()=>{S.seed=crypto.getRandomValues(new Uint32Array(1))[0]||1};newSeed();
const wei=(t,d)=>{t=String(t).replace(/,/g,'').trim();if(!/^\d*\.?\d+$|^\d+\.$/.test(t))return null;try{const v=E.parseUnits(t.replace(/\.$/,''),d);return v>0n?v:null}catch(e){return null}};
const unit=()=>A?A.kind==='nft'?'NFTs':A.n:'';
const fmt=(v,d)=>{const s=E.formatUnits(v,d);const n=Number(s);return n&&n<1e-6?s:nf(n)};
function plan(){const P={list:[],e1:'',e2:'',e3:'',burn:0,un:0,soon:0};
 if(!C||!me||!C.st){P.e1='x'}
 const kind=S.kind,own=kind==='token'&&S.who==='list';let v=null,items=null;
 if(!A||A.kind!==kind)P.e2=aErr||'x';else if(kind==='nft'){const r=nums(S.nfts,0,true);if(r.e)P.e2=r.e;else if(!r.l.length)P.e2='x';else items=r.l;if(items&&held&&held.length&&held.length<3000){const h=new Set(held.map(x=>x.id)),bad=items.find(i=>!h.has(i));if(bad&&BigInt(held.length)>=A.bal)P.e2=`${A.n} #${bad} isn’t in this wallet.`}}
 else if(!own){v=wei(S.amt,A.d);if(!v)P.e2=S.amt.trim()?(kind==='ed'?'Editions go in whole numbers.':'That amount doesn’t work.'):'x'}
 if(P.e1)return fin(P);
 const max=C.st.length-1,min=C.zero?0:1;let who=[],amts=null;
 if(own){amts=new Map();for(const l of S.list.split(/\n/).map(x=>x.trim()).filter(Boolean)){const m=l.match(/^#?(\d{1,7})[\s,;:\t]+([\d.,]+)$/);const w=m&&A&&A.kind==='token'?wei(m[2],A.d):1n;if(!m||!w){P.e3=`Can’t read this line: “${l.slice(0,24)}”. Use: number, amount`;break}if(amts.has(+m[1])){P.e3=`#${m[1]} is on the list twice.`;break}amts.set(+m[1],w)}who=[...amts.keys()];if(!who.length&&!P.e3)P.e3='x'}
 else if(S.who==='minted'||S.who==='all'){for(let i=min;i<=max;i++)if((S.who==='all'&&C.boss)||C.st[i]===1)who.push(i);if(!who.length)P.e3=C.boss?'Nothing is minted yet. Pick “All, minted or not”.':'Nothing is minted yet. Until then, only the collection’s owner can load it.'}
 else{const r=nums(S.who==='pick'?S.pick:`${S.from||'x'}-${S.to||'x'}`);if(r.e)P.e3=(S.who==='range'&&(!S.from||!S.to))?'x':r.e;else who=r.l;if(!P.e3&&!who.length)P.e3='x'}
 if(!P.e3){const bad=who.find(i=>i<min||i>max);if(bad!==undefined)P.e3=`#${bad} isn’t in this collection. It runs from ${min} to ${nf(max)}.`}
 if(!P.e3){const n=who.length;who=who.filter(i=>C.st[i]!==2);P.burn=n-who.length;if(!who.length)P.e3='Those are all burned.';else if(!C.boss){const m=who.length;who=who.filter(i=>C.st[i]===1);P.soon=m-who.length;if(!who.length)P.e3='Those aren’t minted yet. Only the collection’s owner can load them.'}}
 let rec=who;if(!P.e3&&S.spr==='rand'&&!own)rec=mix(who,S.seed);
 if(items&&!P.e3){if(items.length>who.length)P.e3=`${nf(items.length)} NFTs to load but only ${nf(who.length)} Stashes picked.`;rec=rec.slice(0,items.length)}
 else if(S.spr==='rand'&&!own&&!P.e3){const w=parseInt(S.win)||0;if(w<1||w>who.length)P.e3=S.win?`Pick between 1 and ${nf(who.length)} lucky NFTs.`:'x';rec=rec.slice(0,w)}
 if(!P.e3&&!P.e2){P.list=rec.map((id,i)=>[id,String(items?items[i]:own?amts.get(id):v)]);P.un=rec.filter(i=>C.st[i]===0).length;P.total=items?BigInt(items.length):P.list.reduce((a,x)=>a+BigInt(x[1]),0n);
  if(kind!=='nft'&&P.total>A.bal){P.e2=`That needs ${fmt(P.total,A.d)} ${A.n}. This wallet has ${fmt(A.bal,A.d)}.`;P.list=[]}else if(kind==='nft'&&P.total>A.bal){P.e2=`This wallet only has ${A.bal} of those.`;P.list=[]}}
 return fin(P)}
const fin=P=>(P.err=P.e1||P.e2||P.e3,P.err&&(P.list=[]),P);
/* ---- the load ---- */
const jk=()=>'duffel:job:'+lc(me),save=()=>LS.set(jk(),job),left=()=>job.list.length-job.i;
const sum=l=>l.reduce((a,x)=>a+BigInt(x[1]),0n);
function txFor(b){const j=job,ids=b.map(x=>x[0]);
 if(j.direct)return{to:j.a,data:I.encodeFunctionData('safeTransferFrom',[me,stash(j.c,ids[0]),b[0][1]])};
 if(j.kind==='eth')return{to:DUFFEL,data:D.encodeFunctionData('loadETHSame',[j.c,ids,b[0][1]]),value:sum(b)};
 if(j.kind==='nft')return{to:DUFFEL,data:D.encodeFunctionData('loadNFTs',[j.c,j.a,ids,b.map(x=>x[1])])};
 if(j.kind==='ed')return{to:DUFFEL,data:D.encodeFunctionData('loadEditionSame',[j.c,j.a,j.id,ids,b[0][1]])};
 return b.every(x=>x[1]===b[0][1])?{to:DUFFEL,data:D.encodeFunctionData('loadTokenSame',[j.c,j.a,ids,b[0][1]])}:{to:DUFFEL,data:D.encodeFunctionData('loadToken',[j.c,j.a,ids,b.map(x=>x[1])])}}
/* did the batch we last asked for already land? (closed tab, sped-up transaction) */
async function landed(q){const j=job,b=j.list.slice(j.i,j.i+q.n);if(j.kind==='nft')return lc(await call(j.a,'ownerOf',[b[0][1]]))===lc(stash(j.c,b[0][0]));
 const ev=j.kind==='eth'?'LoadedETH':j.kind==='ed'?'LoadedNFTs':'LoadedTokens';const l=await again(()=>pub.getLogs({address:DUFFEL,fromBlock:q.block+1,toBlock:'latest',topics:[D.getEvent(ev).topicHash,E.zeroPadValue(j.c,32),E.zeroPadValue(me,32)]}));
 return l.some(x=>{const a=D.parseLog(x).args;return Number(a[3])===q.n&&(j.kind==='ed'||a[4]===sum(b))&&(j.kind==='eth'||lc(a[2])===lc(j.a))})}
const step1=(t,s,c='')=>{job.log=[...(job.log||[]).slice(-3),[t,s,c]]};const stepEnd=(s,c='ok')=>{const l=job.log[job.log.length-1];l[1]=s;l[2]=c};
async function outCheck(){const j=job,to='0x000000000000000000000000000000000000bEEF',v=j.list[j.i][1];const data=j.kind==='nft'?I.encodeFunctionData('transferFrom',[me,to,v]):j.kind==='ed'?I2.encodeFunctionData('safeTransferFrom',[me,to,j.id,v,'0x']):I.encodeFunctionData('transfer',[to,v]);
 const code=E.concat(['0x363d3d373d3d3d363d73',IMP,'0x5af43d82803e903d91602b57fd5bf3',E.AbiCoder.defaultAbiCoder().encode(['bytes32','uint256','address','uint256'],[Z32,CHAIN,j.c,j.list[j.i][0]])]);
 try{await again(()=>rd.send('eth_call',[{from:me,to:j.a,data},'latest',{[me]:{code}}]),3);return true}catch(e){if(reverted(e))return false;return null}}
/* right before loading: are the NFTs still there, and would anything end up locked inside itself? */
async function targets(j){const l=j.list.slice(j.i),own=x=>x&&x.length>=66?lc('0x'+x.slice(26,66)):'';const o=(await multi(l.map(x=>[j.c,I.encodeFunctionData('ownerOf',[x[0]])]))).map(own);
 const g=o.findIndex(a=>a===DEAD||(j.gone&&(!a||a===E.ZeroAddress)));if(g>=0)throw Error(`${j.cn} #${l[g][0]} is burned or gone, so nothing was loaded. Start over and Duffel will skip it.`);
 if(j.kind!=='nft')return;const mv=new Set(l.map(x=>x[1]));let at=o.map((a,i)=>[a,i]).filter(x=>x[0]&&x[0]!==E.ZeroAddress);
 for(let d=0;at.length;d++){if(d>7)throw Error('These NFTs sit too many Stashes deep to check, so nothing was loaded.');const t=await multi(at.map(x=>[x[0],TB.encodeFunctionData('token')]));const up=[];at.forEach((x,i)=>{let y=null;try{y=t[i]&&TB.decodeFunctionResult('token',t[i])}catch(e){}if(!y||Number(y[0])!==CHAIN)return;if(lc(y[1])===lc(j.a)&&mv.has(String(y[2])))throw Error(`${j.cn} #${l[x[1]][0]} already sits inside ${j.n} #${y[2]}. Loading that one would lock both for good, so nothing was loaded.`);up.push([y[1],y[2],x[1]])});
  if(!up.length)return;at=(await multi(up.map(u=>[u[0],I.encodeFunctionData('ownerOf',[u[1]])]))).map((x,i)=>[own(x),up[i][2]]).filter(x=>x[0])}}
async function start(one){const P=plan();if(!P.list.length||busy)return;msg='';
 if(P.un&&!C.boss)return;
 if(P.un&&!S.ok){msg='Tick the box first. Those NFTs don’t exist yet.';draw();return}
 job={c:C.a,cn:C.n,kind:S.kind,a:A.a,id:A.id||'',n:A.n,d:A.d||0,list:P.list,i:0,skip:[],got:0,q:null,log:[],per:PER[S.kind],gone:!C.boss,direct:false,out:false};save();await run(one?1:0)}
async function run(stop=0){if(busy||!job)return;busy=true;msg='';draw();const j=job,w=me;const live2=()=>{if(job!==j||me!==w)throw Error('Your wallet changed, so Duffel stopped.')};
 try{await ready();live2();
 if((await again(()=>rd.getCode(DUFFEL)))==='0x')throw Error('Duffel isn’t switched on yet.');
 if(j.q){step1('Checking your last batch','looking');draw();let ok=false;if(j.q.hash){try{const r=await rd.getTransactionReceipt(j.q.hash);ok=r?.status===1;if(!r&&!(ok=await landed(j.q))&&await rd.getTransaction(j.q.hash)){ok=await mined(j.q.hash,()=>landed(j.q))}}catch(e){if(!/failed on the chain/.test(e.message))throw e}}else ok=await landed(j.q);live2();if(ok){j.i+=j.q.n;j.got+=j.q.n}j.q=null;stepEnd(ok?'it landed':'not sent, going again');save();draw()}
 if(!left())return finish();
 if(j.kind!=='eth'&&!j.out){step1('Can it come back out of a Stash?','checking');draw();const o=await outCheck();live2();if(o===false){stepEnd('no','bad');throw Error(`${j.n} can’t be sent out of a Stash, so it would be stuck. Nothing was loaded.`)}if(o===null){stepEnd('no answer','bad');throw Error('Couldn’t check that this can come back out of a Stash, so nothing was loaded. Try again in a minute.')}stepEnd('yes');j.out=true;save()}
 await targets(j);live2();
 if(j.kind==='nft'){const l=j.list.slice(j.i),r=await multi(l.map(x=>[j.a,I.encodeFunctionData('ownerOf',[x[1]])]));live2();const k=r.findIndex(x=>!x||lc('0x'+x.slice(26,66))!==lc(me));if(k>=0)throw Error(`${j.n} #${l[k][1]} isn’t in this wallet anymore. Start over and pick again.`)}
 if(j.kind==='token'){const need=sum(j.list.slice(j.i));if(await call(j.a,'allowance',[me,DUFFEL])<need){step1(`Let Duffel move ${fmt(need,j.d)} ${j.n}`,'confirm in wallet');draw();await mined(await send({to:j.a,data:I.encodeFunctionData('approve',[DUFFEL,need])}));live2();for(let i=0;i<6;i++){if(await call(j.a,'allowance',[me,DUFFEL])>=need)break;if(i===5)throw Error('The limit you set in your wallet is lower than the total. Try again and keep the amount shown.');await wait(700)}stepEnd('done')}}
 else if(j.kind!=='eth'&&!j.direct&&!await call(j.a,'isApprovedForAll',[me,DUFFEL])){step1(`Let Duffel move your ${j.n}`,'confirm in wallet');draw();await mined(await send({to:j.a,data:I.encodeFunctionData('setApprovalForAll',[DUFFEL,true])}));live2();stepEnd('done')}
 const cap=j.direct?1:PER[j.kind];let per=j.direct?1:(stop?1:cap),bad=0;const goal=stop?Math.min(j.list.length,j.i+stop):j.list.length;
 while(j.i<goal){live2();const b=j.list.slice(j.i,Math.min(goal,j.i+per)),tx=txFor(b);let g;
  try{g=await again(()=>rd.estimateGas({from:me,to:tx.to,data:tx.data,value:tx.value||0n}))}catch(e){const m=String(e?.info?.error?.message||e?.message);if(e.code==='INSUFFICIENT_FUNDS'||/insufficient funds/i.test(m))throw e;if(!reverted(e)&&!/gas/i.test(m))throw e;
   if(b.length>1){per=Math.ceil(b.length/2);continue}
   if(j.kind==='nft'&&!j.direct&&!j.got){const x={to:j.a,data:I.encodeFunctionData('safeTransferFrom',[me,stash(j.c,b[0][0]),b[0][1]])};const ok=await rd.estimateGas({from:me,...x}).then(()=>true,()=>false);if(ok){j.ask=true;save();return}}
   j.skip.push([b[0][0],b[0][1],why(e)||'the chain refused it']);j.i++;save();if(++bad>=3&&!j.got){j.i-=bad;j.skip=[];save();throw Error(`The chain refuses this load${why(e)?': '+why(e):''}. Nothing moved.`)}continue}
  live2();const from=j.i+1,to=j.i+b.length;step1(b.length>1?`${nf(from)} to ${nf(to)} of ${nf(j.list.length)}`:`${nf(from)} of ${nf(j.list.length)}`,'confirm in wallet');draw();
  j.q={n:b.length,block:await again(()=>rd.getBlockNumber()),hash:''};save();let h;try{const G=g*125n/100n;h=await send({...tx,gas:G>32000000n?32000000n:G})}catch(e){const c=e?.code??0;if(c===4001||/reject|denied/i.test(String(e?.message)))j.q=null;save();stepEnd('stopped','bad');throw e}
  if(job!==j)return;j.q.hash=h;save();stepEnd('sending','');draw();try{await mined(h,()=>landed(j.q))}catch(e){if(/failed on the chain/.test(e.message))j.q=null;save();stepEnd('not done','bad');throw e}
  j.i+=b.length;j.got+=b.length;j.q=null;stepEnd('loaded');per=Math.min(cap,per*2);save();draw()}
 if(!left())finish()}
 catch(e){if(job===j)msg=say(e)}finally{if(me===w){busy=false;draw()}}}
function finish(){job.done=true;save();if(job.got)confirmCount()}
async function confirmCount(){const j=job;try{const l=j.list.filter(x=>!j.skip.some(s=>s[0]===x[0])).slice(0,2000);let r;if(j.kind==='nft')r=(await multi(l.map(x=>[j.a,I.encodeFunctionData('ownerOf',[x[1]])]))).filter((x,i)=>x&&lc('0x'+x.slice(26,66))===lc(stash(j.c,l[i][0]))).length;else if(j.kind==='token')r=(await multi(l.map(x=>[j.a,I.encodeFunctionData('balanceOf',[stash(j.c,x[0])])]))).filter((x,i)=>x&&BigInt(x)>=BigInt(l[i][1])).length;else return;j.seen=[r,l.length];if(job===j){save();draw()}}catch(e){}}
async function revoke(){if(busy)return;busy=true;msg='';draw();try{await ready();await mined(await send({to:job.a,data:I.encodeFunctionData('setApprovalForAll',[DUFFEL,false])}));job.off=true;save()}catch(e){msg=say(e)}busy=false;draw()}
async function switchOn(){if(busy)return;if(!me){connect();return}busy=true;msg='';draw();try{await ready();if(await rd.getCode(DUFFEL)==='0x'){const g=await rd.estimateGas({from:me,to:FACTORY,data:DEPLOY});await mined(await send({to:FACTORY,data:DEPLOY,gas:g*12n/10n}))}await isLive();if(!live)throw Error('It confirmed but I can’t see it yet. Refresh in a minute.')}catch(e){msg=say(e)}busy=false;draw()}
async function saveRpc(){const u=$('rpc').value.trim(),m=$('rpcM');if(busy){m.textContent='Wait for the load to finish first.';return}if(!u){try{localStorage.removeItem('duffel:rpc')}catch(e){}location.reload();return}
 if(!/^https:\/\/\S+$/.test(u)){m.textContent='The link has to start with https://';return}m.textContent='Testing it…';try{const r=await(await fetch(u,{method:'POST',headers:{'content-type':'application/json'},body:'{"jsonrpc":"2.0","id":1,"method":"eth_chainId","params":[]}'})).json();if(Number(r.result)!==CHAIN)throw Error('x');localStorage.setItem('duffel:rpc',u);location.reload()}catch(e){m.textContent=String(e.message)==='x'?'That link is for another chain. Pick Robinhood Chain when you make it.':'That link didn’t answer. Check it and try again.'}}
async function isLive(){try{live=(await again(()=>rd.getCode(DUFFEL)))!=='0x'}catch(e){live=null}draw()}
/* ---- screen ---- */
const seg=(el,o,cur,key)=>{el.innerHTML=Object.entries(o).map(([k,v])=>`<button type="button" data-k="${key}" data-v="${k}" aria-pressed="${k===cur}">${esc(v)}</button>`).join('')};
const inp=(id,lab,cls='',x='')=>`<label class="${cls}">${lab}<input id="${id}" value="${esc(S[id])}" ${x} autocomplete="off" spellcheck="false"></label>`;
const pickr=(id,lab,l,val,txt)=>`<label class="w">${lab}<select id="${id}"><option value="">${l?l.length?'Pick one':'None found, paste it instead':'Looking in your wallet…'}</option>${(l||[]).map(x=>`<option value="${esc(val(x))}"${val(x)===S[id]?' selected':''}>${esc(txt(x))}</option>`).join('')}<option value="paste"${S[id]==='paste'?' selected':''}>Paste an address</option></select></label>`;
function fields(){const f=document.activeElement?.id,ae=f&&f in S?[f,document.activeElement.selectionStart]:null;
 if($('addr').value!==S.addr)$('addr').value=S.addr;$('maxF').hidden=!(C&&me&&!C.mx);if($('max')!==document.activeElement)$('max').value=S.max;seg($('kinds'),KIND,S.kind,'kind');const v=x=>{try{return fmt(BigInt(x.v||0),x.d)}catch(e){return''}};
 $('kindF').innerHTML=S.kind==='token'?pickr('tok','Token',W.tok,x=>x.a,x=>`${x.n} (${v(x)})`)+(S.tok==='paste'?inp('tokP','Token address','w','placeholder="0x…"'):'')+(S.who==='list'?'':inp('amt','Each Stash gets','w','inputmode="decimal" placeholder="100"')):
 S.kind==='eth'?inp('amt','ETH in each Stash','w','inputmode="decimal" placeholder="0.001"'):
 S.kind==='ed'?pickr('ed','Edition',W.ed,x=>x.a+'|'+x.id,x=>`${x.n} (${x.v})`)+(S.ed==='paste'?inp('edP','Collection address','w','placeholder="0x…"')+inp('edI','Edition number','w','inputmode="numeric"'):'')+inp('amt','Each Stash gets','w','inputmode="numeric" placeholder="1"'):
 pickr('nft','Collection',W.nft,x=>x.a,x=>`${x.n} (${x.v})`)+(S.nft==='paste'?inp('nftP','Collection address','w','placeholder="0x…"'):'')+`<div class="w" id="hold"></div>`+inp('nfts','NFT numbers to load','w','placeholder="1-50, 77, 120"');
 seg($('whos'),{minted:C&&!C.boss?'All minted':'Minted ones',...(C&&!C.boss?{}:{all:'All, minted or not'}),range:'A range',pick:'Pick numbers',...(S.kind==='token'?{list:'My own list'}:{})},S.who,'who');
 $('whoF').innerHTML=S.who==='range'?inp('from','From #','','inputmode="numeric"')+inp('to','To #','','inputmode="numeric"'):S.who==='pick'?inp('pick','NFT numbers','w','placeholder="1-20, 88, 1440"'):S.who==='list'?`<label class="w">One per line: NFT number, amount<textarea id="list" rows="5" spellcheck="false" placeholder="1, 500&#10;2, 250">${esc(S.list)}</textarea></label>`:'';
 $('spr').hidden=S.who==='list';seg($('spr'),S.kind==='nft'?{same:'One each, in order',rand:'Shuffle them'}:{same:'Same for everybody',rand:'Random lucky ones'},S.spr,'spr');
 $('sprF').innerHTML=S.spr==='rand'&&S.who!=='list'?(S.kind==='nft'?'':inp('win','How many get lucky','','inputmode="numeric"'))+`<button type="button" class="lnk" id="shuf" style="align-self:end">Shuffle again</button>`:'';
 if(ae&&$(ae[0])){$(ae[0]).focus();try{$(ae[0]).setSelectionRange(ae[1],ae[1])}catch(e){}}tilesNft()}
function tilesNft(){const h=$('hold');if(!h)return;if(!A||A.kind!=='nft'){h.innerHTML='';return}if(!held){h.innerHTML='<p class="n">Getting your NFTs…</p>';return}if(!held.length){h.innerHTML='<p class="n">Couldn’t list them. Type the numbers below.</p>';return}
 const s=new Set(nums(S.nfts,0,true).l||[]);h.innerHTML=`<div class="tiles">${held.slice(0,S.tiles).map(x=>`<button type="button" class="tile${s.has(x.id)?' in':''}" data-nft="${x.id}" aria-pressed="${s.has(x.id)}">${x.im?`<img loading="lazy" src="${esc(x.im)}" alt="">`:`<em></em>`}<b>#${x.id.length>9?x.id.slice(0,6)+'…':x.id}</b></button>`).join('')}</div><div class="two">${held.length>S.tiles?'<button type="button" class="lnk" id="moreN">Show more</button>':''}<button type="button" class="lnk" id="allN">${s.size>=held.length?'Clear all':`Take all ${nf(held.length)}`}</button></div>`;
 h.querySelectorAll('img').forEach(i=>i.onerror=()=>{const e=document.createElement('em');i.replaceWith(e)})}
function n1(){const n=$('n1');let bad=false,h='';if(cErr){bad=true;h=esc(cErr)}else if(cBusy)h=esc(cBusy);else if(!me)h='Connect your wallet to load it.';else if(!C)h='Paste any collection’s contract address.';
 else{const y=C.boss?'<b>It’s yours.</b> ':'';if(C.scanErr)h='<span class="badt">Couldn’t read who’s minted.</span> <button type="button" class="lnk in" id="rescan">Try again</button>';else if(!top())h=y+'Add the highest NFT number.';else if(!C.st)h=`${y}Counting NFTs… ${nf(C.prog||0)}`;
 else{const u=C.st.length-(C.zero?0:1)-C.minted-C.burned;h=`${y}${nf(C.minted)} minted${u>0?`, ${nf(u)} not minted`:''}${C.burned?`, ${nf(C.burned)} burned`:''}.${!C.boss&&u>0?' Only the owner can load the ones that aren’t minted.':''}`}}n.className='n'+(bad?' bad':'');n.innerHTML=h}
const x=t=>t==='x'?'':t;
function draw(){const P=plan(),n=P.list.length,L=P.list,J=job;
 $('who').hidden=!me;$('conn').hidden=!!me;if(me)$('who').textContent=short(me);
 const setup=new URLSearchParams(location.search).has('setup');$('setup').hidden=!(live===false&&setup);$('soon').hidden=!(live===false&&!setup);$('on').textContent=!me?'Connect to switch it on':busy?'Working…':'Switch Duffel on';$('on').disabled=busy;$('onMsg').textContent=setup&&live===false?msg:'';
 $('colNote').textContent=C?C.n:'';n1();
 $('n2').className='n'+(x(P.e2)&&(A||aErr)?' bad':'');$('n2').textContent=x(P.e2)||(A&&A.kind!=='nft'?`You have ${fmt(A.bal,A.d)} ${A.n}.`:A?`You have ${A.bal} of them.`:'');
 $('n3').className='n'+(x(P.e3)&&!P.e1?' bad':'');$('n3').textContent=P.e1?'':x(P.e3)||[P.burn?`${nf(P.burn)} burned ${P.burn===1?'one':'ones'} skipped.`:'',P.soon?`${nf(P.soon)} not minted yet, skipped.`:''].filter(Boolean).join(' ');
 document.body.classList.toggle('off',!me||!C);document.body.classList.toggle('job',!!J);
 const lab=v=>J?(J.kind==='nft'?`${J.n} #${v}`:`${fmt(v,J.d)} ${J.n}`):A?A.kind==='nft'?`${A.n} #${v}`:`${fmt(v,A.d)} ${A.n}`:'';
 const src=J?J.list:L,col=J?J.c:C?.a,sk=J?new Set(J.skip.map(s=>s[0])):null,off=J?Math.max(0,Math.min(src.length-8,J.i-4)):0;
 $('picT').textContent=src.length?`${nf(src.length)} ${src.length===1?'Stash':'Stashes'}`:'No Stashes picked yet';$('picS').textContent=J?`${nf(J.got)} loaded`:src.length>8?'First 8 shown':'';
 $('bar').hidden=!J;if(J)$('fill').style.width=(100*J.i/J.list.length)+'%';
 const pre=col?THUMB[lc(col)]:undefined;put($('tiles'),src.slice(off,off+8).map(([id,v],i)=>{const k=off+i,d=J&&k<J.i;return`<div data-nid="${id}" class="tile${d&&!sk.has(id)?' in':''}">${pre!==undefined?`<img src="https://momothumbs.pages.dev/${pre}${id}.webp" alt=""><u>#${id}</u>`:`<em>#${id}</em>`}<b>${d&&sk.has(id)?'Skipped':esc(lab(v))}</b></div>`}).join(''));
 const g=$('go'),o=$('one'),R=[];let warn='';o.hidden=true;$('again').hidden=true;$('okB').hidden=true;$('rev').hidden=true;
 if(J){R.push(['Collection',J.cn],['Loading',J.kind==='nft'?J.n:`${fmt(sum(J.list),J.d)} ${J.n}`],['Done',`${nf(J.got)} of ${nf(J.list.length)}`]);if(J.skip.length)R.push(['Skipped',J.skip.slice(0,6).map(s=>'#'+s[0]).join(', ')+(J.skip.length>6?` +${J.skip.length-6}`:'')]);if(J.seen)R.push(['Checked on the chain',`${nf(J.seen[0])} of ${nf(J.seen[1])} Stashes have it`]);
  if(J.skip.length&&J.skip[0][2])warn+=`<p class="n"><b>Skipped because:</b> ${esc(J.skip[0][2])}</p>`;
  if(J.done){g.disabled=busy;g.textContent='Load something else';$('rev').hidden=!(J.kind==='nft'||J.kind==='ed')||J.off||J.direct;warn+=`<p class="n">Whoever holds the NFT opens its Stash at <a href="https://momowallet.app" target="_blank" rel="noopener">momowallet.app</a>.</p>`}
  else if(J.ask){g.disabled=busy;g.textContent=`Send ${nf(left())} one by one`;warn=`<p class="n"><b>Heads up:</b> ${esc(J.n)} blocks bulk loading. They can still go in, but your wallet has to confirm each one.</p>`;$('again').hidden=busy}
  else{g.disabled=busy;g.textContent=busy?'Loading… keep this page open':J.i?`Load the other ${nf(left())}`:'Keep going';$('again').hidden=busy}}
 else if(n){R.push(['Going in',A.kind==='nft'?`${nf(n)} ${A.n}`:`${fmt(P.total,A.d)} ${A.n}`],['Into',`${nf(n)} ${n===1?'Stash':'Stashes'} of ${C.n}`],['Wallet confirms',(A.kind==='eth'?'':'1 approval + ')+nf(Math.ceil(n/PER[A.kind]))]);if(gp)R.push(['Gas, about',(+E.formatEther(BigInt(Math.round(n*GAS[A.kind]+5e4))*gp)).toPrecision(2).replace(/e.*/,m=>m)+' ETH']);R.push(['Duffel’s cut','Free']);
  if(P.un){$('okB').hidden=false;$('okT').textContent=`${nf(P.un)} of these ${P.un===1?'isn’t':'aren’t'} on the chain (not minted yet, or burned). If ${P.un===1?'it never mints':'they never mint'}, what’s inside is stuck for good. I’m good with that.`}
  if(!C.boss)warn+='<p class="n"><b>Heads up:</b> this is a gift. Whoever holds each NFT gets what you put in it, and you can’t pull it back.</p>';
  if(P.un||S.spr==='rand')warn+='<p class="n"><b>Heads up:</b> anybody can see on the chain which numbers got loaded. If it’s a surprise, load after the mint.</p>';
  g.disabled=busy||!live;g.textContent=live===false?'Opening soon':`Load ${nf(n)} ${n===1?'Stash':'Stashes'}`;o.hidden=n<2||!live}
 else{g.disabled=!!me;g.textContent=me?'Finish the steps above':'Connect wallet'}
 $('sum').innerHTML=R.map(r=>`<div class="row"><span>${r[0]}</span><b>${esc(r[1])}</b></div>`).join('');$('warn').innerHTML=warn;$('msg').textContent=setup&&live===false?'':msg;
 $('bt').innerHTML=J?(J.log||[]).map(l=>`<div class="${l[2]}"><span>${esc(l[0])}</span><b>${esc(l[1])}</b></div>`).join(''):'';
 $('det').hidden=!src.length;if($('det').open)$('ads').innerHTML=src.slice(0,S.show).map(([id,v])=>{const a=stash(col,id);return`<div class="ad"><b>#${id}</b><a href="${BS}/address/${a}" target="_blank" rel="noopener"><code>${a.slice(0,8)}…${a.slice(-6)}</code></a><span>${esc(lab(v))}</span></div>`}).join('');$('more').hidden=S.show>=src.length}
function put(g,html){const t=document.createElement('template');t.innerHTML=html;const old=new Map([...g.children].map(x=>[x.dataset.nid,x]));const out=[...t.content.children].map(n=>{const o=old.get(n.dataset.nid),oi=o&&o.querySelector('img'),ni=n.querySelector('img');if(!oi||!ni||oi.src!==ni.src)return n;o.className=n.className;o.querySelector('b').textContent=n.querySelector('b').textContent;return o});out.forEach((x,i)=>{if(g.children[i]!==x)g.insertBefore(x,g.children[i]||null)});while(g.children.length>out.length)g.lastElementChild.remove()}
let gp=0n;
document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const b=t.dataset;
 if(b.k){if(busy||S[b.k]===b.v)return;S[b.k]=b.v;S.ok=false;$('okC').checked=false;if(b.k==='kind'){S.amt='';if(b.v!=='token'&&S.who==='list')S.who='pick';assetLater();fields()}else fields();draw();document.querySelector(`[data-k="${b.k}"][data-v="${S[b.k]}"]`)?.focus()}
 else if(b.nft){const s=new Set(nums(S.nfts,0,true).l||[]);s.has(b.nft)?s.delete(b.nft):s.add(b.nft);S.nfts=squash(s);$('nfts').value=S.nfts;tilesNft();draw();document.querySelector(`[data-nft="${b.nft}"]`)?.focus()}
 else switch(t.id){case'conn':connect();break;case'who':swap();break;case'go':if(!me)connect();else if(job?.done){LS.set(jk(),null);job=null;msg='';S.ok=false;$('okC').checked=false;S.nfts='';assetLater();fields();checkAsset();if(C)scan();draw()}else if(job){if(job.ask){job.ask=false;job.direct=true;save()}run()}else start();break;case'one':start(true);break;
 case'again':if(!busy){if(job.q){msg='Your last batch may still land. Tap the gold button first so Duffel can check it.';draw();break}LS.set(jk(),null);job=null;msg='';if(C)scan();checkAsset();draw()}break;case'rev':revoke();break;case'rpcS':saveRpc();break;case'on':switchOn();break;case'rescan':scan();break;case'shuf':newSeed();draw();break;case'more':S.show+=24;draw();break;case'moreN':S.tiles+=48;tilesNft();break;case'allN':{const s=nums(S.nfts,0,true).l||[];S.nfts=s.length>=held.length?'':squash(held.map(x=>x.id));$('nfts').value=S.nfts;tilesNft();draw()}}});
async function swap(){if(busy)return;const p=prov;prov=null;me='';job=null;A=null;try{window.MMWallet?.forget?.()}catch(e){}try{await p.request({method:'wallet_revokePermissions',params:[{eth_accounts:{}}]})}catch(e){}checkCol();fields();draw()}
let mt=0;document.addEventListener('input',e=>{const i=e.target.id;if(i==='okC'){S.ok=e.target.checked;msg='';draw();return}if(!(i in S)||busy)return;S[i]=e.target.value;if(i==='addr'){LS.set('duffel:c',S.addr.trim());checkLater();return}if(i==='max'){if(C)C.st=null;S.to=S.max;clearTimeout(mt);mt=setTimeout(()=>scan(),600)}
 if(['tok','nft','ed'].includes(i)){if(i==='nft'){S.nfts='';S.tiles=24}assetLater();fields()}if(['tokP','nftP','edP','edI'].includes(i))assetLater();if(i==='nfts')tilesNft();draw()});
$('det').addEventListener('toggle',draw);
addEventListener('beforeunload',e=>{if(busy)e.preventDefault()});
if(mine){$('rpc').value=mine;$('rpcM').textContent='Using your own link.'}
$('ctr').href=BS+'/address/'+DUFFEL;fields();draw();if(S.addr)checkCol();isLive();rd.getFeeData().then(f=>{gp=f.gasPrice||0n;draw()}).catch(()=>{});restore();
})();
