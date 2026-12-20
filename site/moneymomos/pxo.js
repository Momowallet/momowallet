/* pxo v1: take NFTs out of a Stash + sell links */
function __pxoBoot(){
if(window.__pxo)return;window.__pxo=1;
var D=document,W=window,RPC='https://rpc.mainnet.chain.robinhood.com',BSX='https://robinhoodchain.blockscout.com',CH=4663,CHX='0x1237';
var REGA='0x000000006551c19487814612e58fe06813775758',IMPLA='0x41c8f39463a868d3a88af00cd0fe7102f30e44ec';
var MMC='0x2cfc8d1a8cdd573cf80b613275efe4b19c091ef4',PXC='0x6a67f519a241d818c7ca88c018e1bbcefe3de65a';
var SLUG={'0x2cfc8d1a8cdd573cf80b613275efe4b19c091ef4':'moneymomosreal','0x6a67f519a241d818c7ca88c018e1bbcefe3de65a':'pixel-momos-322497601'};
var MAIN=(typeof drawHold==='function'&&typeof render==='function'&&typeof cur!=='undefined');
var IFR=!MAIN&&(typeof drawDet==='function'&&typeof CUR!=='undefined');
if(!MAIN&&!IFR)return;
function E(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function sh(a){a=String(a||'');return a.slice(0,6)+'\u2026'+a.slice(-4)}
function P(a){return String(a).replace(/^0x/,'').toLowerCase().padStart(64,'0')}
function N(v){return BigInt(v).toString(16).padStart(64,'0')}
function low(a){return String(a||'').toLowerCase()}
/* ---------- adapters ---------- */
function me(){try{return MAIN?(acct?low(acct):null):(ME?low(ME):null)}catch(e){return null}}
function prov(){try{return MAIN?EP():W}catch(e){return null}}
function ctx(){try{
 if(MAIN){var c=cur;if(!c||!c.wallet||!c.owner)return null;return{key:'m'+c.id,nft:MMC,id:String(c.id),name:'MoneyMomo #'+c.id,stash:low(c.wallet),owner:low(c.owner),live:!!c.live,until:0,hd:c.hd||null,ref:c}}
 var d=CUR;if(!d||!d.w||!d.owner||!d.col)return null;return{key:d.col.addr+':'+d.id,nft:low(d.col.addr),id:String(d.id),name:(d.col.name||'NFT')+' #'+d.id,stash:low(d.w),owner:low(d.owner),live:!!d.live,until:+d.until||0,hd:d.hd||null,ref:d}
}catch(e){return null}}
function mine(c){var m=me();return !!(c&&m&&c.owner===m)}
function anchor(){if(MAIN){var b=D.getElementById('pbody');return b&&b.querySelector('.mw-addr')}var d=D.getElementById('det');return d&&d.querySelector('.addr')}
function reload(c){try{if(MAIN){if(cur===c.ref){if(c.ref.live&&typeof afterOk==='function')afterOk();else render()}}else setTimeout(function(){try{if(CUR===c.ref)openNft(c.id)}catch(e){}},2500)}catch(e){}}
/* ---------- items ---------- */
var GWY='https://gateway.pinata.cloud/ipfs/';
function ipf(u){if(!u)return '';var m=String(u).match(/^ipfs:\/\/(?:ipfs\/)?(.+)$/);return m?GWY+m[1]:u}
function colName(a,n){if(a===MMC)return 'MoneyMomos';var s=String(n||'NFT');return s.replace(/^MoneyMomosReal$/i,'MoneyMomos')}
function items(c){var hd=c.hd;if(!hd||!hd.nfts)return [];return hd.nfts.map(function(n){var t=n.token||{},a=low(n.addr||t.address_hash||t.address),id=String(n.id),is=t.type==='ERC-1155';
 var img=a===PXC?'https://momowallet.app/pxi/'+id+'.png':(a===MMC&&MAIN&&typeof THUMB==='function'?THUMB(id):ipf(n.image_url||n.media_url||(n.metadata&&(n.metadata.image||n.metadata.image_url))||''));
 return{a:a,id:id,k:a+':'+id,is:is,amt:is?BigInt(n.amt||n.value||1):1n,name:colName(a,t.name||t.symbol)+' #'+id,img:img}}).filter(function(x){return /^0x[0-9a-f]{40}$/.test(x.a)&&/^\d+$/.test(x.id)&&!gone(x.k)})}
var GONE={};function gone(k){var t=GONE[k];return t&&Date.now()-t<240000}
/* ---------- chain ---------- */
var rid=1;function rpc(m,p){return fetch(RPC,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:rid++,method:m,params:p})}).then(function(r){return r.json()})}
async function rpcR(m,p){for(var t=0;t<4;t++){try{var j=await rpc(m,p);if(j&&!j.error)return {ok:true,r:j.result};if(j&&j.error&&j.error.code!==429&&!/rate|limit|busy|capacity/i.test(j.error.message||''))return {ok:false,e:j.error}}catch(e){}await new Promise(function(z){setTimeout(z,500*(t+1))})}return {ok:null}}
function xfer(stash,to,it){return it.is?'0xf242432a'+P(stash)+P(to)+N(it.id)+N(it.amt)+N(160)+N(0):'0x42842e0e'+P(stash)+P(to)+N(it.id)}
function exec1(to,data){var d=data.replace(/^0x/,''),l=d.length/2;return '0x51945447'+P(to)+N(0)+N(128)+N(0)+N(l)+d.padEnd(Math.ceil(l/32)*64,'0')}
function execN(ops){var n=ops.length,tp=ops.map(function(o){var d=o.data.replace(/^0x/,''),l=d.length/2;return P(o.to)+N(0)+N(128)+N(0)+N(l)+d.padEnd(Math.ceil(l/32)*64,'0')}),off=n*32,offs='';tp.forEach(function(x){offs+=N(off);off+=x.length/2});return '0x43629a73'+N(32)+N(n)+offs+tp.join('')}
function callFor(stash,to,list){var ops=list.map(function(it){return{to:it.a,data:xfer(stash,to,it)}});return list.length===1?exec1(ops[0].to,ops[0].data):execN(ops)}
async function sim(from,to,data){var r=await rpcR('eth_call',[{from:from,to:to,data:data},'latest']);return r.ok}
async function gasOf(from,to,data,n){var r=await rpcR('eth_estimateGas',[{from:from,to:to,data:data}]);if(r.ok&&r.r){var g=BigInt(r.r);return '0x'+(g*13n/10n+20000n).toString(16)}return '0x'+(250000+170000*n).toString(16)}
async function chainOk(p){try{if(MAIN&&typeof ensureChain==='function'){await ensureChain();return}}catch(e){throw e}
 var c=await p.request({method:'eth_chainId'});if(parseInt(c,16)===CH)return;
 try{await p.request({method:'wallet_switchEthereumChain',params:[{chainId:CHX}]})}catch(e){if(e&&(e.code===4902||/unrecognized|not added|unknown chain/i.test(e.message||'')))await p.request({method:'wallet_addEthereumChain',params:[{chainId:CHX,chainName:'Robinhood Chain',nativeCurrency:{name:'Ether',symbol:'ETH',decimals:18},rpcUrls:[RPC],blockExplorerUrls:[BSX]}]});else throw e}}
async function wsend(tx,say){var p=prov(),m=me();if(!p||!m)throw new Error('Connect your wallet first.');await chainOk(p);say('Confirm in your wallet\u2026');
 var h=await p.request({method:'eth_sendTransaction',params:[Object.assign({from:m},tx)]});say('Waiting for the chain\u2026');
 for(var i=0;i<120;i++){await new Promise(function(z){setTimeout(z,1500)});var r=await rpcR('eth_getTransactionReceipt',[h]);if(r.ok&&r.r){if(r.r.status!=='0x1')throw new Error('The chain refused it. Nothing moved.');return h}}
 throw new Error('Still waiting on the chain. Check your wallet activity.')}
function why(e){var s=(e&&(e.shortMessage||e.message))||String(e||'');if(e&&(e.code===4001||e.code==='ACTION_REJECTED')||/reject|denied|cancel/i.test(s))return 'Cancelled in your wallet. Nothing moved.';if(/insufficient funds|gas required exceeds/i.test(s))return 'Not enough ETH on Robinhood Chain for gas.';return s.slice(0,180)}
/* ---------- slugs + links ---------- */
var SL={};function slug(a){if(SLUG[a])return Promise.resolve(SLUG[a]);if(SL[a])return SL[a];SL[a]=fetch('https://momowallet.app/oslug?c='+a).then(function(r){return r.ok?r.json():null}).then(function(j){return j&&j.slug||null}).catch(function(){return null});return SL[a]}
function osUrl(a,id){return 'https://opensea.io/item/robinhood/'+a+'/'+id}
async function omUrl(a,id){var s=await slug(a);return s?'https://omnivein.com/collections/'+encodeURIComponent(s)+'/'+id:null}
async function sellLinks(list,box){if(!box)return;var rows=await Promise.all(list.slice(0,12).map(async function(it){var om=await omUrl(it.a,it.id);return '<div class="pxo-sl"><img src="'+E(it.img)+'" alt="" onerror="this.style.visibility=\'hidden\'"><span>'+E(it.name)+'</span>'+(om?'<a class="pxo-om" href="'+E(om)+'" target="_blank" rel="noopener">Omnivein</a>':'')+'<a class="pxo-os" href="'+E(osUrl(it.a,it.id))+'" target="_blank" rel="noopener">OpenSea</a></div>'}));
 var m=me();box.innerHTML='<div class="pxo-lt">List for sale</div>'+rows.join('')+(list.length>1&&m?'<a class="pxo-all" href="https://opensea.io/'+m+'" target="_blank" rel="noopener">List them all at once on OpenSea (your profile, tap Select)</a>':'')+(list.length>12?'<div class="pxo-n">Showing 12. The rest are in your wallet too.</div>':'')}
/* ---------- state ---------- */
var S={key:null,sel:{},busy:false,msg:'',bad:false,done:null,init:{}};
function css(DD){DD=DD||D;if(DD.getElementById('pxoCss'))return;var s=DD.createElement('style');s.id='pxoCss';s.textContent=
'.pxo{margin:12px 0;border:2px solid #E9B949;border-radius:16px;background:#130e07;padding:14px;color:#f3e6c4;font:400 14px/1.45 Inter,system-ui,sans-serif;text-align:left}'+
'.pxo h4{margin:0 0 2px;font:800 17px Inter,system-ui,sans-serif;color:#ffd873;letter-spacing:0;text-transform:none}.pxo .pxo-d{margin:0 0 10px;color:#cbbf9f;font-size:13px}'+
'.pxo-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(86px,1fr));gap:8px;max-height:330px;overflow:auto;padding:2px}'+
'#pxo button.pxo-t{box-sizing:border-box!important;position:relative!important;cursor:pointer!important;border:2px solid #3e2f15!important;border-radius:12px!important;background:#1d150b!important;padding:4px!important;text-align:center!important;box-shadow:none!important;margin:0!important;width:auto!important;min-height:0!important;letter-spacing:0!important;text-transform:none!important;font-family:Inter,sans-serif!important;color:#f3e6c4!important;display:block!important}'+
'.pxo .pxo-t img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px;display:block;background:#2a1f10}.pxo .pxo-t span{display:block;font:600 11px/1.25 Inter,sans-serif;margin-top:4px;color:#f3e6c4;word-break:normal;overflow-wrap:anywhere}'+
'#pxo button.pxo-t.on{border-color:#E9B949!important;background:#2a1e0b!important}.pxo-t i{position:absolute;top:6px;right:6px;width:22px;height:22px;border-radius:50%;border:2px solid #f3e6c4;background:rgba(0,0,0,.55);font-style:normal;display:grid;place-items:center;font:900 13px Inter,sans-serif;color:#1A1307}.pxo-t.on i{background:#E9B949;border-color:#E9B949}.pxo-t.on i:after{content:"\\2713"}'+
'.pxo-b{display:flex;justify-content:space-between;align-items:center;margin:10px 0 8px;font-size:13px;color:#cbbf9f}#pxo .pxo-b button{cursor:pointer!important;color:#ffd873!important;font-weight:700!important;text-decoration:underline!important;background:none!important;border:0!important;padding:0!important;box-shadow:none!important;border-radius:0!important;letter-spacing:0!important;text-transform:none!important;font-size:13px!important;font-family:Inter,sans-serif!important;min-height:0!important;width:auto!important}'+
'#pxo button.pxo-go{box-sizing:border-box!important;display:flex!important;align-items:center!important;justify-content:center!important;width:100%!important;min-height:54px!important;border-radius:14px!important;background:linear-gradient(180deg,#f7dc8a,#d9a53a)!important;color:#1A1307!important;font-family:Inter,sans-serif!important;font-size:16px!important;font-weight:800!important;letter-spacing:0!important;text-transform:none!important;cursor:pointer!important;text-align:center!important;padding:0 12px!important;border:0!important;box-shadow:none!important;margin:0!important}#pxo button.pxo-go[disabled]{opacity:.55!important;cursor:default!important}'+
'.pxo-2{display:flex;gap:8px;margin-top:8px}#pxo .pxo-2 button{box-sizing:border-box!important;flex:1!important;min-height:46px!important;display:flex!important;align-items:center!important;justify-content:center!important;border-radius:12px!important;border:1px solid #E9B949!important;background:transparent!important;color:#f3e6c4!important;font-family:Inter,sans-serif!important;font-size:14px!important;font-weight:700!important;letter-spacing:0!important;text-transform:none!important;cursor:pointer!important;text-align:center!important;padding:0 8px!important;box-shadow:none!important;margin:0!important;width:auto!important}#pxo .pxo-2 button[disabled]{opacity:.5!important;cursor:default!important}'+
'.pxo-h{font-size:12px;color:#9a8f80;margin:6px 0 0;text-align:center}'+
'.pxo-m{margin-top:10px;font-size:14px;color:#d9cfbb}.pxo-m.bad{color:#ff9c8a}.pxo-m.ok{color:#9be37a}.pxo-m a{color:#ffd873}'+
'.pxo-o{margin-top:10px}.pxo-o summary{cursor:pointer;color:#cbbf9f;font-size:13px}.pxo-o div{display:flex;gap:8px;margin-top:8px}.pxo-o input{flex:1;min-width:0;height:44px;border-radius:10px;border:1px solid #3e2f15;background:#0d0a05;color:#f3e6c4;padding:0 10px;font:500 13px Inter,sans-serif}#pxo .pxo-o button{cursor:pointer!important;border:1px solid #E9B949!important;border-radius:10px!important;padding:0 14px!important;font-family:Inter,sans-serif!important;font-size:13px!important;font-weight:700!important;color:#f3e6c4!important;background:transparent!important;letter-spacing:0!important;text-transform:none!important;box-shadow:none!important;min-height:44px!important;width:auto!important}'+
'.pxo-sell{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 12px;padding-bottom:12px;border-bottom:1px solid #3e2f15}.pxo-sell b{flex:1 1 100%;font:700 13px Inter,sans-serif;color:#cbbf9f}'+
'#pxo .pxo-sell a,#pxo .pxo-sl a{flex:1;min-height:42px;display:inline-flex;align-items:center;justify-content:center;border-radius:11px;font:800 14px Inter,sans-serif;text-decoration:none;padding:0 10px}#pxo .pxo-om{background:#E9B949!important;color:#1A1307!important}#pxo .pxo-os{border:1px solid #E9B949!important;color:#f3e6c4!important;background:transparent!important}'+
'#pxoArr{margin:12px 0;border:2px solid #9be37a;border-radius:16px;background:#0f1408;padding:12px;color:#f3e6c4;font:400 14px/1.45 Inter,system-ui,sans-serif;text-align:left}#pxoArr .pxo-ah{display:flex;justify-content:space-between;align-items:center;gap:8px}#pxoArr .pxo-ah b{font:800 16px Inter,sans-serif;color:#9be37a}#pxoArr .pxo-ah button{all:unset;cursor:pointer;color:#cbbf9f;font:600 13px Inter,sans-serif;text-decoration:underline}#pxoArr .pxo-ad{font-size:13px;color:#cbbf9f;margin:2px 0 6px}#pxoArr .pxo-sl span{white-space:normal;overflow:visible;font-size:12.5px;line-height:1.25}#pxoArr .pxo-sl a{flex:0 0 auto;min-height:36px;display:inline-flex;align-items:center;justify-content:center;border-radius:11px;font:800 13px Inter,sans-serif;text-decoration:none;padding:0 10px}#pxoArr .pxo-om{background:#E9B949!important;color:#1A1307!important}#pxoArr .pxo-os{border:1px solid #E9B949!important;color:#f3e6c4!important;background:transparent!important}'+
'.pxo-lt{font:800 14px Inter,sans-serif;color:#ffd873;margin:12px 0 6px}.pxo-sl{display:flex;align-items:center;gap:8px;margin-bottom:8px}.pxo-sl img{width:40px;height:40px;border-radius:8px;object-fit:cover;flex:none;background:#2a1f10}.pxo-sl span{flex:2;min-width:0;font:600 13px Inter,sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pxo-sl a{flex:0 0 auto;min-height:36px;font-size:13px}.pxo-all{display:block;margin-top:6px;color:#ffd873;font:700 13px Inter,sans-serif}.pxo-n{font-size:12px;color:#9a8f80}';
(DD.head||DD.documentElement).appendChild(s)}
/* ---------- render ---------- */
function mount(){try{var c=ctx(),a=anchor(),box=D.getElementById('pxo');
 if(!c||!a||!mine(c)){if(box)box.remove();return}
 if(S.key!==c.key){S={key:c.key,sel:{},busy:false,msg:'',bad:false,done:null,init:{}}}
 css();if(!box){box=D.createElement('div');box.id='pxo';box.className='pxo'}if(box.previousElementSibling!==a)a.insertAdjacentElement('afterend',box);draw(box,c)}catch(e){try{console.warn('[pxo]',e)}catch(x){}}}
function draw(box,c){var L=items(c),m=me(),locked=c.until>Date.now()/1000,n=0;
 L.forEach(function(it){if(!(it.k in S.init)){S.init[it.k]=1;S.sel[it.k]=true}});Object.keys(S.sel).forEach(function(k){if(!L.some(function(x){return x.k===k}))delete S.sel[k]});
 L.forEach(function(it){if(S.sel[it.k])n++});
 var h='<div class="pxo-sell"><b>Sell '+E(c.name)+' (it\u2019s in your wallet, everything in its Stash goes with it)</b><a class="pxo-om" data-om="'+E(c.nft)+'" data-id="'+E(c.id)+'" href="#" target="_blank" rel="noopener">List on Omnivein</a><a class="pxo-os" href="'+E(osUrl(c.nft,c.id))+'" target="_blank" rel="noopener">List on OpenSea</a></div>';
 if(!c.hd){h+='<div class="pxo-d">Checking what\u2019s inside this Stash\u2026</div>';box.innerHTML=h;fixOm(box);return}
 if(!L.length){h+='<h4>Nothing inside to take out</h4><div class="pxo-d">This Stash holds no NFTs right now.</div>'+(S.done?'<div id="pxoSell"></div>':'')+(S.msg?'<div class="pxo-m '+(S.bad?'bad':'ok')+'">'+S.msg+'</div>':'');box.innerHTML=h;fixOm(box);if(S.done)sellLinks(S.done,box.querySelector('#pxoSell'));return}
 h+='<h4>Take NFTs out to my wallet</h4><div class="pxo-d">Tap to pick. They go straight to your wallet '+E(sh(m))+'.</div>';
 h+='<div class="pxo-g">'+L.map(function(it){return '<button type="button" class="pxo-t'+(S.sel[it.k]?' on':'')+'" data-k="'+E(it.k)+'"'+(S.busy?' disabled':'')+'><i></i><img src="'+E(it.img)+'" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'"><span>'+E(it.name)+'</span></button>'}).join('')+'</div>';
 h+='<div class="pxo-b"><span>'+n+' of '+L.length+' picked</span><button type="button" data-all="'+(n===L.length?'0':'1')+'">'+(n===L.length?'Clear':'Pick all')+'</button></div>';
 var steps=c.live?'':' (2 steps)';
 h+='<button type="button" class="pxo-go" id="pxoGo"'+(!n||S.busy||locked?' disabled':'')+'>'+(locked?'Stash locked until '+new Date(c.until*1000).toLocaleDateString():S.busy?'Working\u2026':n?'Send '+(n===1?'it':n===L.length&&n>1?'all '+n:n)+' to my wallet'+steps:'Pick something to send')+'</button>';
 h+='<div class="pxo-2"><button type="button" data-sell="om"'+(!n||S.busy||locked?' disabled':'')+'>Sell on Omnivein</button><button type="button" data-sell="os"'+(!n||S.busy||locked?' disabled':'')+'>Sell on OpenSea</button></div>';
 h+='<div class="pxo-h">Selling takes the picked NFTs out to your wallet first. Then the page jumps to your wallet with the listing buttons.'+(c.live?'':' This Stash isn\u2019t switched on yet, so your wallet asks twice: switch it on, then send.')+'</div>';
 h+='<details class="pxo-o"><summary>Send to a different address instead</summary><div><input id="pxoTo" placeholder="0x\u2026" autocomplete="off" spellcheck="false"><button type="button" id="pxoTo2"'+(S.busy?' disabled':'')+'>Send</button></div></details>';
 h+='<div class="pxo-m'+(S.bad?' bad':S.done?' ok':'')+'" id="pxoM">'+S.msg+'</div><div id="pxoSell"></div>';
 var open=box.querySelector('.pxo-o')&&box.querySelector('.pxo-o').open,tv=box.querySelector('#pxoTo')&&box.querySelector('#pxoTo').value;
 box.innerHTML=h;if(open){box.querySelector('.pxo-o').open=true;box.querySelector('#pxoTo').value=tv||''}fixOm(box);if(S.done)sellLinks(S.done,box.querySelector('#pxoSell'))}
function fixOm(box){box.querySelectorAll('a[data-om]').forEach(function(a){omUrl(a.getAttribute('data-om'),a.getAttribute('data-id')).then(function(u){if(u)a.href=u;else a.remove()})})}
function say(t,bad,html){S.msg=html?t:E(t);S.bad=!!bad;var m=D.getElementById('pxoM');if(m){m.className='pxo-m'+(bad?' bad':'');m.innerHTML=S.msg}}
function topW(){try{if(W.parent&&W.parent!==W&&W.parent.document)return W.parent}catch(e){}return W}
function landed(c,sent,toMe){var T=topW(),TD=T.document;
 try{if(T.loadOwned&&T.drawGrid)Promise.resolve(T.loadOwned()).then(function(){try{T.drawGrid();T.loadBulk&&T.loadBulk()}catch(e){}}).catch(function(){})}catch(e){}
 try{var f=TD.getElementById('mw3if'),fw=f&&f.contentWindow;if(fw&&fw!==W&&typeof fw.loadMine==='function')fw.loadMine();else if(fw===W&&typeof loadMine==='function')loadMine()}catch(e){}
 try{var pv=TD.getElementById('pxv');if(pv&&pv.classList.contains('open')){var pb=TD.getElementById('pxvConn');if(pb)setTimeout(function(){pb.click()},1500)}}catch(e){}
 if(!toMe||!sent.length)return;
 var mine=TD.getElementById('mwmine'),host=mine&&(mine.querySelector('.card')||mine);if(!host)return;css(TD);
 var a=TD.getElementById('pxoArr');if(!a){a=TD.createElement('div');a.id='pxoArr'}var wm=TD.getElementById('wmsg');if(wm&&wm.parentNode===host)wm.insertAdjacentElement('afterend',a);else host.insertBefore(a,host.firstChild);
 a.innerHTML='<div class="pxo-ah"><b>Just landed in your wallet</b><button type="button" id="pxoArrX">Hide</button></div><div class="pxo-ad">'+(sent.length===1?E(sent[0].name)+' came out of '+E(c.name)+'\u2019s Stash.':sent.length+' NFTs came out of '+E(c.name)+'\u2019s Stash.')+' List them for sale right here.</div><div id="pxoArrL"></div>';
 TD.getElementById('pxoArrX').onclick=function(){a.remove()};
 sellLinks(sent,TD.getElementById('pxoArrL')).then(function(){var h=TD.getElementById('pxoArrL');if(h){var t=h.querySelector('.pxo-lt');if(t)t.remove()}});
 setTimeout(function(){try{var bar=TD.getElementById('mmbar'),off=(bar&&T.getComputedStyle(bar).position==='sticky'?bar.offsetHeight:0)+10,y=Math.max(0,mine.getBoundingClientRect().top+T.scrollY-off);T.scrollTo({top:y,behavior:'smooth'})}catch(e){try{mine.scrollIntoView()}catch(x){}}},500)}
/* ---------- actions ---------- */
async function go(dest,sell){var c=ctx(),m=me();if(!c||!mine(c)||S.busy)return;var L=items(c).filter(function(x){return S.sel[x.k]});if(!L.length)return;
 dest=low(dest||m);if(!/^0x[0-9a-f]{40}$/.test(dest)){say('That address looks off. It starts with 0x and has 42 characters.',true);return}
 if(dest===c.stash){say('That is this Stash itself. Pick another address.',true);return}
 if(dest!==m&&!confirm('Send '+L.length+' NFT'+(L.length===1?'':'s')+' to '+dest+'? This can\u2019t be undone.'))return;
 S.busy=true;S.done=null;var key=S.key;
mount();
 try{
  if(!c.live){say('Step 1 of 2: switch on this Stash.');await wsend({to:REGA,data:'0x8a54c52f'+P(IMPLA)+N(0)+N(CH)+P(c.nft)+N(c.id),gas:'0x7A120'},function(t){say('Step 1 of 2: '+t)});
   for(var w=0;w<10;w++){var cd=await rpcR('eth_getCode',[c.stash,'latest']);if(cd.ok&&cd.r&&cd.r!=='0x')break;await new Promise(function(z){setTimeout(z,1500)})}c.ref.live=true;c.live=true}
  var pre=c.live?'':'Step 2 of 2: ';
  say(pre+'Checking each one can leave the Stash\u2026');
  var ok=L,stuck=[];var all=await sim(m,c.stash,callFor(c.stash,dest,L));
  if(all===false){ok=[];for(var i=0;i<L.length;i++){var r=await sim(m,c.stash,callFor(c.stash,dest,[L[i]]));if(r===false)stuck.push(L[i]);else ok.push(L[i])}}
  if(!ok.length){throw new Error(stuck.length===1?stuck[0].name+' can\u2019t leave the Stash. Its collection blocks Stashes from sending it out.':'None of these can leave the Stash right now. Their collections block Stashes from sending them out.')}
  var sent=[],G=[];for(var j=0;j<ok.length;j+=25)G.push(ok.slice(j,j+25));
  for(var g=0;g<G.length;g++){var data=callFor(c.stash,dest,G[g]),gas=await gasOf(m,c.stash,data,G[g].length);
   await wsend({to:c.stash,data:data,gas:gas},function(t){say(pre+(G.length>1?'Batch '+(g+1)+' of '+G.length+': ':'')+t)});sent=sent.concat(G[g])}
  sent.forEach(function(it){GONE[it.k]=Date.now();delete S.sel[it.k]});
  if(S.key===key){S.done=null;S.msg=(sent.length===1?sent[0].name+' is':sent.length+' NFTs are')+(dest===m?' now in your wallet.':' sent to '+E(sh(dest))+'.')+(stuck.length?' Not moved: '+E(stuck.map(function(x){return x.name}).join(', '))+' (that collection blocks Stashes from sending it out).':'')+(dest===m?' They\u2019re at the top of the page under Your MoneyMomos and partner NFTs.':'');S.bad=false}
  try{W.mwAfterTx&&W.mwAfterTx()}catch(e){}
  reload(c);landed(c,sent,dest===m)}
 catch(e){if(S.key===key){S.msg=E(why(e));S.bad=true}}
 finally{S.busy=false;mount()}}
D.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#pxo button,#pxo a[data-om]');if(!b)return;
 if(b.matches('a[data-om]')){if(b.getAttribute('href')==='#')e.preventDefault();return}
 e.preventDefault();if(S.busy)return;
 if(b.hasAttribute('data-k')){var k=b.getAttribute('data-k');S.sel[k]=!S.sel[k];S.msg='';S.bad=false;mount();return}
 if(b.hasAttribute('data-all')){var on=b.getAttribute('data-all')==='1',c=ctx();if(c)items(c).forEach(function(x){S.sel[x.k]=on});mount();return}
 if(b.id==='pxoGo'){go(null,false);return}
 if(b.hasAttribute('data-sell')){go(null,true);return}
 if(b.id==='pxoTo2'){var v=(D.getElementById('pxoTo')||{}).value||'';go(v.trim(),false);return}},true);
/* ---------- hooks ---------- */
if(MAIN){var r0=render;render=async function(){var x=await r0.apply(this,arguments);mount();try{var c=ctx();if(c&&mine(c)&&!c.live&&!c.hd&&typeof holdings==='function'){var ref=c.ref;holdings(c.stash).then(function(hd){if(cur===ref&&!ref.hd){ref.hd=hd;mount()}}).catch(function(){})}}catch(e){}return x};
 var d0=drawHold;drawHold=function(){var x=d0.apply(this,arguments);mount();return x}}
else{var d1=drawDet;drawDet=function(){var x=d1.apply(this,arguments);mount();return x}}
var lastMe=me();setInterval(function(){var m=me();if(m!==lastMe){lastMe=m;mount()}},1000);
W.__pxoDbg={callFor:callFor,sim:sim,items:items,ctx:ctx,mine:mine,landed:landed};
mount();
}
__pxoBoot();
(function(){var SRC='('+__pxoBoot.toString()+')()';setInterval(function(){try{var f=document.getElementById('mw3if'),w=f&&f.contentWindow;if(w&&!w.__pxo&&w.document&&w.document.readyState==='complete'&&typeof w.drawDet==='function'&&w.document.body){var s=w.document.createElement('script');s.textContent=SRC;w.document.body.appendChild(s)}}catch(e){}},800)})();
