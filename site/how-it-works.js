/* how it works v5 */
(function(){
var MMC='0x2cfc8d1a8cdd573cf80b613275efe4b19c091ef4';
function im(id){return '/img?c='+MMC+'&id='+id}
var S=[
["Switch on","Switch on your Stashes","Every NFT has its own wallet, called its Stash. Switch them on once so they can send things back out."],
["Fill Stash","Fill the Stash","Tap ＋ on NFTs, then put them inside another NFT. They travel with it."],
["Bind","Bind NFTs together","Tap ＋ on a few NFTs, then Bind together. You get one Binder NFT."],
["Picture","Pick the Binder picture","Choose how the Binder looks in wallets and on OpenSea."],
["Vault","Momo HODL Vaults","Lock a Binder until a date. A gift, a set you keep together, or proof you're holding."],
["Send","Send it","Send one NFT and everything inside goes with it."],
["List","List it on OpenSea","The Binder sells as one, with everything inside."],
["Unbind","Buy and unbind","The buyer unbinds and gets every NFT back."]];
var css='.hw{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:14px;margin:14px 0}'+
'.hw .hd{display:flex;align-items:center;gap:8px;margin-bottom:10px}.hw .sp{font:600 12px Inter,system-ui,sans-serif;color:#8A6110;background:#FBF1D6;padding:3px 10px;border-radius:999px}'+
'.hw .tt{font:700 13px Inter,system-ui,sans-serif;color:var(--text)}.hw .ic{margin-left:auto;display:flex;gap:6px}.hw .ic button{border:1px solid var(--line2);background:transparent;border-radius:999px;width:30px;height:30px;font-size:13px;line-height:1;color:var(--mute)}'+
'#momoHowTop{order:1;padding:14px 20px 0}@media(min-width:1000px){#momoHowTop{padding:16px 32px 0}}#momoHowTop .hw,#momoHowTop .hwbar{margin:0}'+
'.hw .stg{position:relative;height:300px;border-radius:14px;background:#F6F6F3;border:1px solid var(--line);overflow:hidden;font:500 11px Inter,system-ui,sans-serif;color:#111;display:flex;flex-direction:column;user-select:none}'+
'.hw .stg *{box-sizing:border-box}.hw .tb{display:flex;align-items:center;gap:6px;padding:8px 10px 4px;font-weight:800;letter-spacing:.06em}.hw .tb .lg{width:18px;height:18px;border-radius:5px;background:#111;border:2px solid #E9B949;color:#E9B949;font-size:9px;display:flex;align-items:center;justify-content:center}.hw .tb .wl{margin-left:auto;font-weight:600;letter-spacing:0;border:1px solid #DCDCD5;border-radius:999px;padding:2px 8px;background:#fff;font-size:10px}'+
'.hw .nv{display:flex;gap:4px;padding:2px 10px 6px}.hw .nv span{padding:4px 9px;border-radius:999px;color:#6B6B64;font-weight:600}.hw .nv span.on{background:#111;color:#fff}'+
'.hw .vw{position:relative;flex:1;padding:0 10px;overflow:hidden}.hw .gr{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}@media(max-width:619px){.hw .gr{grid-template-columns:repeat(4,minmax(0,1fr))}.hw .gr .t:nth-child(n+9){display:none}}'+
'.hw .t{position:relative;border-radius:9px;background:#fff;border:1px solid #E8E8E2;padding:3px;transition:all .3s}.hw .t img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:6px;display:block;background:#EFEFEA}.hw .t .tn{display:block;font-size:9px;color:#55554F;padding:2px 2px 0;white-space:nowrap;overflow:hidden}.hw .t.pk{border-color:#E9B949;box-shadow:0 0 0 2px #E9B949}.hw .t.gone{opacity:0;transform:scale(.6)}.hw .t.dim{opacity:.35}.hw .t .tp{position:absolute;top:6px;left:6px;width:15px;height:15px;border-radius:50%;background:#fff;border:1px solid #CFCFC8;font:700 11px/13px Inter,system-ui,sans-serif;text-align:center;color:#111;box-shadow:0 1px 3px rgba(0,0,0,.2)}.hw .t .tp:before{content:"+"}.hw .t.pk .tp{background:#E9B949;border-color:#E9B949}.hw .t.pk .tp:before{content:"✓";font-size:9px}.hw .t .bg{position:absolute;top:-5px;right:-5px;background:#E9B949;color:#1A1307;font-weight:700;font-size:9px;border-radius:999px;padding:2px 6px}'+
'.hw .trb{display:flex;align-items:center;gap:6px;margin:6px 10px 6px;flex:none;padding:6px 8px;border:1px solid #DCDCD5;border-radius:12px;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.06);min-height:34px}.hw .trb .th{display:flex;gap:3px}.hw .trb .th img{width:20px;height:20px;border-radius:5px;object-fit:cover}.hw .trb .sp2{margin-left:auto;display:flex;gap:4px}'+
'.hw .bt{border-radius:999px;padding:5px 10px;font-weight:700;font-size:10px;background:#fff;border:1px solid #DCDCD5;white-space:nowrap;display:inline-block}.hw .bt.g{background:#E9B949;border-color:#E9B949;color:#1A1307}.hw .bt.k{background:#111;border-color:#111;color:#fff}'+
'.hw .pn{position:absolute;right:8px;top:0;bottom:6px;width:46%;min-width:150px;background:#fff;border:1px solid #DCDCD5;border-radius:12px;padding:8px;box-shadow:0 8px 24px rgba(0,0,0,.14);display:flex;flex-direction:column;gap:5px}.hw .pn img{width:54px;height:54px;border-radius:8px;object-fit:cover}.hw .pn b{font-size:12px}.hw .pn .rw{display:flex;justify-content:space-between;color:#55554F;border-top:1px solid #EFEFEA;padding-top:4px}.hw .pn .rw i{font-style:normal;font-weight:700}.hw .ok{color:#1E8A4C}.hw .off{color:#6B6B64}.hw .fld{border:1px solid #DCDCD5;border-radius:8px;padding:5px 7px;background:#F6F6F3;min-height:24px;font-family:ui-monospace,Menlo,monospace;font-size:10px}'+
'.hw .bp{background:#fff;border:1px solid #E8E8E2;border-radius:12px;padding:8px;display:flex;gap:10px;align-items:flex-start}.hw .bp .col{flex:1;display:flex;flex-direction:column;gap:6px;min-width:0}.hw .pv{flex:none;width:92px;height:92px;border-radius:10px;background:#E9B949;padding:5px;display:grid;gap:3px}.hw .pv img{width:100%;height:100%;object-fit:cover;border-radius:4px;min-height:0}.hw .chs{display:flex;gap:4px;flex-wrap:wrap}.hw .rowx{display:flex;align-items:center;justify-content:space-between;gap:6px}.hw .tg2{width:30px;height:17px;border-radius:9px;background:#CFCFC8;position:relative;transition:background .25s;flex:none}.hw .tg2:after{content:"";position:absolute;left:2px;top:2px;width:13px;height:13px;border-radius:50%;background:#fff;transition:left .25s}.hw .tg2.on{background:#1E8A4C}.hw .tg2.on:after{left:15px}'+
'.hw .bc{background:#fff;border:1px solid #E8E8E2;border-radius:12px;padding:8px;display:flex;gap:10px;align-items:center}.hw .bc .lk{display:flex;gap:5px;flex-wrap:wrap;margin-top:5px}.hw .os{background:#fff;border:1px solid #DCDCD5;border-radius:12px;overflow:hidden}.hw .os .oh{background:#2081E2;color:#fff;font-weight:800;padding:5px 9px}.hw .os .ob{display:flex;gap:10px;padding:8px;align-items:center}'+
'.hw .cur{position:absolute;left:0;top:0;width:22px;height:22px;z-index:9;pointer-events:none;transition:transform .6s cubic-bezier(.4,0,.2,1);transform:translate(40px,40px)}.hw .cur:before{content:"";position:absolute;left:-9px;top:-9px;width:26px;height:26px;border-radius:50%;background:rgba(233,185,73,.55);transform:scale(0);opacity:0}.hw .cur.ck:before{animation:hwck .45s ease-out}@keyframes hwck{0%{transform:scale(.2);opacity:1}100%{transform:scale(1.5);opacity:0}}'+
'.hw .cap{flex:none;margin:0 8px 8px;background:#111;color:#fff;border-radius:10px;padding:7px 10px;font:600 12px/1.35 Inter,system-ui,sans-serif;text-align:center;min-height:46px;display:flex;align-items:center;justify-content:center}'+
'.hw h3{margin:12px 0 3px;font:700 17px Inter,system-ui,sans-serif;color:var(--text)}.hw p{margin:0;color:var(--mute);font-size:14px;line-height:1.5}'+
'@media(min-width:720px){.hw .bd{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:22px;align-items:center}.hw .stg{height:330px;font-size:12px}.hw h3{margin-top:0;font-size:20px}}'+
'.hw .dt{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:12px}.hw .dt button{position:relative;display:flex;align-items:center;gap:6px;padding:7px 8px;border:1px solid var(--line);border-radius:10px;background:var(--tile);color:var(--mute);font:600 12px Inter,system-ui,sans-serif;text-align:left;min-width:0}.hw .dt b{flex:none;width:18px;height:18px;border-radius:50%;background:var(--card);color:var(--dim);font-size:11px;display:flex;align-items:center;justify-content:center}.hw .dt span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hw .dt button.on{border-color:#E9B949;background:#FBF1D6;color:#1A1307}.hw .dt button.on b{background:#E9B949;color:#1A1307}.hw .dt button.dn b{background:#1E8A4C;color:#fff}.hw .dt i{position:absolute;left:8px;right:8px;bottom:0;height:2px;background:#E9B949;transform:scaleX(0);transform-origin:left;border-radius:2px}'+
'.hw .dt em{display:none;position:absolute;left:50%;bottom:calc(100% + 8px);transform:translateX(-50%);width:190px;z-index:20;background:#111;color:#fff;border-radius:10px;padding:8px 10px;font:500 12px/1.4 Inter,system-ui,sans-serif;font-style:normal;text-align:left;white-space:normal;box-shadow:0 8px 24px rgba(0,0,0,.25)}.hw .dt em strong{display:block;margin-bottom:2px;color:#F7DC8A}.hw .dt button:nth-child(4n+1) em{left:0;transform:none}.hw .dt button:nth-child(4n) em{left:auto;right:0;transform:none}@media(hover:hover){.hw .dt button:hover em,.hw .dt button:focus-visible em{display:block}}'+
'@media(max-width:619px){.hw .stg{height:330px}.hw .trb .tx{display:none}.hw .dt button{flex-direction:column;justify-content:center;gap:3px;padding:6px 2px;text-align:center}.hw .dt span{font-size:11px;max-width:100%}.hw .pn{width:56%}}'+
'.hw .dt button{flex-direction:column;justify-content:center;gap:3px;padding:7px 2px;text-align:center}.hw .dt span{max-width:100%}'+
'.hwbar{display:flex;align-items:center;gap:10px;width:100%;margin:10px 0;padding:10px 14px;border:1px solid var(--line);border-radius:14px;background:var(--card);color:var(--text);font:600 14px Inter,system-ui,sans-serif;text-align:left}.hwbar span.g{width:26px;height:26px;border-radius:8px;background:#FBF1D6;display:flex;align-items:center;justify-content:center}';
var old=document.getElementById('hwcss');if(old)old.remove();var st=document.createElement('style');st.id='hwcss';st.textContent=css;document.head.appendChild(st);
var A=[111,333,777,2025,7,42,1234,3000,1,88,500,64];
function tile(id){return '<div class="t" data-i="'+id+'"><span class="tp"></span><img alt="" src="'+im(id)+'"><span class="tn">MoneyMomos #'+id+'</span></div>'}
function grid(ids){return '<div class="gr">'+ids.map(tile).join('')+'</div>'}
function pv(ids,cols){return '<div class="pv" style="grid-template-columns:repeat('+cols+',1fr)">'+ids.map(function(i){return '<img alt="" src="'+im(i)+'">'}).join('')+'</div>'}
function shell(tab,view,tray){return '<div class="tb"><span class="lg">M</span>MOMO<span class="wl">0xa6f3…7d36</span></div><div class="nv"><span data-n="0"'+(tab===0?' class="on"':'')+'>My NFTs</span><span data-n="1"'+(tab===1?' class="on"':'')+'>My Binders</span><span data-n="2">Look up</span></div><div class="vw">'+view+'</div>'+(tray?'<div class="trb"><span class="th"></span><span class="tx">Move tray · tap NFTs to add</span><span class="sp2"></span></div>':'')}
var CUR='<svg class="cur" viewBox="0 0 22 22"><path d="M3 2l14 7-6 2-2 6z" fill="#111" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>';
function binderCard(lock){return '<div class="bc">'+pv([7,42,2025,111],2).replace('class="pv"','class="pv" style="width:70px;height:70px;grid-template-columns:repeat(2,1fr)"').replace(/ style="grid-template-columns:repeat\(2,1fr\)"/,'')+'<div><b style="font-size:12px">Binder #12</b><div style="color:#55554F">3 NFTs'+(lock?' · opens Jan 11':'')+'</div><div class="lk"><span class="bt">View inside</span><span class="bt lo">List on OpenSea ↗</span><span class="bt ub">'+(lock?'Unbind 🔒':'Unbind')+'</span></div></div></div>'}
function mount(root,opt){opt=opt||{};
 root.innerHTML='<div class="hw" role="region" aria-label="How Momo works"><div class="hd"><span class="sp">Step 1 of 8</span><span class="tt">How Momo works</span><span class="ic"><button type="button" class="pp" aria-label="Pause">❚❚</button>'+(opt.close?'<button type="button" class="cl" aria-label="Close">✕</button>':'')+'</span></div><div class="bd"><div class="stg"></div><div class="rt"><h3></h3><p></p><div class="dt"></div></div></div></div>';
 var q=function(s){return root.querySelector(s)},stg=q('.stg'),dots=q('.dt'),cur=0,play=true,auto=true,tm=[],dead=false,pbA=null;
 function $(s){return stg.querySelector(s)}
 function T(f,ms){tm.push(setTimeout(f,ms))}
 function clr(){tm.forEach(clearTimeout);tm=[];if(pbA){try{pbA.cancel()}catch(e){}pbA=null}}
 S.forEach(function(s,i){var b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Step '+(i+1)+': '+s[1]);b.innerHTML='<b>'+(i+1)+'</b><span>'+s[0]+'</span><i></i><em><strong>'+(i+1)+'. '+s[1]+'</strong>'+s[2]+'</em>';b.onclick=function(){auto=false;play=true;setPP();go(i)};dots.appendChild(b)});
 function tray(ids){var th=$('.trb .th'),tx=$('.trb .tx'),sp=$('.trb .sp2');th.innerHTML=ids.map(function(i){return '<img alt="" src="'+im(i)+'">'}).join('');tx.textContent=ids.length?ids.length+' in tray':'Move tray · tap NFTs to add';sp.innerHTML=ids.length?'<span class="bt pi">Put inside an NFT</span>'+(ids.length>1?'<span class="bt g bt3">Bind together</span>':''):''}
 function view(h){$('.vw').innerHTML=h}
 function tab(n){[].forEach.call(stg.querySelectorAll('.nv span'),function(e,i){e.classList.toggle('on',i===n)})}
 function pick(id){return function(){$('.t[data-i="'+id+'"]').classList.add('pk');var ids=[].map.call(stg.querySelectorAll('.t.pk'),function(e){return +e.dataset.i});tray(ids)}}
 var G=A.slice(0,12);
 var SC=[
 function(){return {html:shell(0,'<div style="text-align:center;margin-bottom:6px"><span class="bt sw1">Switch on all 12 Stashes</span></div>'+grid(G)),steps:[
  {cap:'Every NFT already has its own wallet, called its Stash',h:1000},
  {to:'.sw1',cap:'In My NFTs, tap Switch on all Stashes',fn:function(){$('.sw1').textContent='Confirm in wallet…'}},
  {cap:'Confirm once in your wallet. It is free, you only pay gas',fn:function(){$('.sw1').textContent='All Stashes on ✓';[].forEach.call(stg.querySelectorAll('.t'),function(t){t.insertAdjacentHTML('beforeend','<span class="bg" style="background:#1E8A4C;color:#fff">Active</span>')})}},
  {cap:'Now every NFT can send things back out of its Stash'}]}},
 function(){return {html:shell(0,grid(G),true),steps:[
  {to:'.t[data-i="777"] .tp',cap:'Tap the ＋ on each NFT you want to move. It goes in the Move tray',fn:pick(777)},
  {to:'.t[data-i="2025"] .tp',cap:'Add as many as you like',fn:pick(2025)},
  {to:'.trb .pi',cap:'In the tray, tap Put inside an NFT',fn:function(){[].forEach.call(stg.querySelectorAll('.t.pk'),function(e){e.classList.add('dim')});$('.trb .tx').textContent='Pick the NFT to fill'}},
  {to:'.t[data-i="333"]',cap:'Pick the NFT that will hold them',fn:function(){[].forEach.call(stg.querySelectorAll('.t.pk'),function(e){e.classList.add('gone')});var t=$('.t[data-i="333"]');t.insertAdjacentHTML('beforeend','<span class="bg">2 inside</span>');tray([])}},
  {cap:'They now sit in #333’s Stash and travel with it'}]}},
 function(){return {html:shell(0,grid(G),true),steps:[
  {to:'.t[data-i="7"] .tp',cap:'Tap the ＋ on each NFT you want to bundle',fn:pick(7)},
  {to:'.t[data-i="42"] .tp',cap:'Tap the ＋ on each NFT you want to bundle',fn:pick(42),h:250},
  {to:'.t[data-i="2025"] .tp',cap:'Tap the ＋ on each NFT you want to bundle',fn:pick(2025),h:250},
  {to:'.trb .bt3',cap:'In the tray, tap Bind together',fn:function(){view('<div class="bp">'+pv([7,42,2025,111],2)+'<div class="col"><b style="font-size:12px">Bind 3 NFTs</b><div style="color:#55554F">MoneyMomos #7, #42, #2025</div><span class="bt g b1" style="align-self:flex-start">Bind</span></div></div>');stg.querySelector('.trb').style.display='none'}},
  {to:'.bp .b1',cap:'Check the list, tap Bind and confirm in your wallet',fn:function(){tab(1);view(binderCard())}},
  {cap:'Your new Binder is in My Binders. One NFT holding all three'}]}},
 function(){return {html:shell(0,'<div class="bp">'+pv([7,42,2025,111],2)+'<div class="col"><b style="font-size:12px">Binder picture</b><div class="chs"><span class="bt k c0">Grid</span><span class="bt c1">Big grid</span><span class="bt c2">One picture</span></div><div style="color:#55554F">This is what wallets and OpenSea show.</div></div></div>'),steps:[
  {cap:'On the Bind page you choose the Binder’s picture',h:900},
  {to:'.bp .c1',cap:'Tap a style and the preview changes',fn:function(){var p=$('.pv');p.style.gridTemplateColumns='repeat(3,1fr)';p.innerHTML=[7,42,2025,111,333,777,1234,3000,1].map(function(i){return '<img alt="" src="'+im(i)+'">'}).join('');$('.c0').className='bt c0';$('.c1').className='bt k c1'}},
  {to:'.bp .c2',cap:'One picture puts a single NFT on the cover',fn:function(){var p=$('.pv');p.style.gridTemplateColumns='1fr';p.innerHTML='<img alt="" src="'+im(42)+'">';$('.c1').className='bt c1';$('.c2').className='bt k c2'}},
  {cap:'That picture is what shows in wallets and on OpenSea'}]}},
 function(){return {html:shell(0,'<div class="bp">'+pv([7,42,2025,111],2)+'<div class="col"><b style="font-size:12px">Bind 3 NFTs</b><div class="rowx"><span>Momo HODL Vault</span><span class="tg2"></span></div><div class="fld dte" style="display:none">Pick a date</div><span class="bt g b1" style="align-self:flex-start">Bind</span></div></div>'),steps:[
  {to:'.bp .tg2',cap:'On the Bind page, switch on Momo HODL Vault',fn:function(){$('.tg2').classList.add('on');$('.dte').style.display=''}},
  {to:'.bp .dte',cap:'Pick the date it opens. A birthday works well for a gift',fn:function(){$('.dte').textContent='Opens Jan 11, 2027'}},
  {to:'.bp .b1',cap:'Tap Bind. The Binder is locked until that date',fn:function(){tab(1);view(binderCard(true))}},
  {cap:'Nobody can unbind it early. Good for gifts, sets and holding'}]}},
 function(){return {html:shell(0,grid(G)),steps:[
  {to:'.t[data-i="42"]',cap:'Tap the NFT you want to send to open its details',fn:function(){view(grid(G)+'<div class="pn"><img alt="" src="'+im(42)+'"><b>MoneyMomos #42</b><div class="rw">Stash <i class="ok">2 inside</i></div><span class="bt b1" style="text-align:center">Send NFT</span></div>')}},
  {to:'.pn .b1',cap:'Tap Send NFT and paste the wallet address',fn:function(){var b=$('.pn .b1');b.insertAdjacentHTML('beforebegin','<div class="fld">0x7a3f…e21c</div>');b.className='bt g b1';b.textContent='Send now'}},
  {to:'.pn .b1',cap:'Tap Send now and confirm in your wallet',fn:function(){var p=$('.pn');if(p)p.remove();$('.t[data-i="42"]').classList.add('gone')}},
  {cap:'Sent. Everything inside its Stash went with it. Send bulk moves many at once'}]}},
 function(){return {html:shell(1,binderCard()),steps:[
  {to:'.nv span[data-n="1"]',cap:'Open My Binders',h:300},
  {to:'.bc .lo',cap:'Tap List on OpenSea',fn:function(){view('<div class="os"><div class="oh">OpenSea</div><div class="ob">'+pv([7,42,2025,111],2).replace('class="pv"','class="pv" style="width:70px;height:70px;grid-template-columns:repeat(2,1fr)"')+'<div><b style="font-size:12px">Binder #12</b><div style="color:#55554F">3 NFTs inside</div><span class="bt k b1" style="margin-top:6px">List item</span></div></div></div>')}},
  {to:'.os .b1',cap:'Set your listing on OpenSea like any other NFT',fn:function(){var b=$('.os .b1');b.textContent='Listed ✓';b.className='bt b1 ok'}},
  {cap:'The Binder sells as one, with everything inside'}]}},
 function(){return {html:shell(1,binderCard()),steps:[
  {cap:'The buyer finds the Binder in My Binders',h:900},
  {to:'.bc .ub',cap:'Tap Unbind and confirm in the wallet',fn:function(){tab(0);view(grid([7,42,2025].concat(G.filter(function(x){return [7,42,2025].indexOf(x)<0}).slice(0,9))));[7,42,2025].forEach(function(i){$('.t[data-i="'+i+'"]').classList.add('pk')})}},
  {cap:'Every NFT is back in their wallet, in My NFTs'}]}}];
 function total(st){var t=500;st.forEach(function(s){t+=(s.to?900:0)+(s.h===undefined?1500:s.h)+300});return t+900}
 function run(sc,done){var c=stg.querySelector('.cur'),cap=stg.querySelector('.cap'),t=500;
  sc.steps.forEach(function(s){
   T(function(){cap.textContent=s.cap;if(s.to){var e=$(s.to);if(e){var r=e.getBoundingClientRect(),o=stg.getBoundingClientRect();c.style.transform='translate('+(r.left-o.left+r.width/2-3)+'px,'+(r.top-o.top+r.height/2-2)+'px)'}}},t);
   if(s.to){t+=700;T(function(){c.classList.remove('ck');void c.offsetWidth;c.classList.add('ck')},t);t+=200}
   if(s.fn)T(function(){try{s.fn()}catch(e){}},t);
   t+=(s.h===undefined?1500:s.h)+300});
  T(done,t+900)}
 function go(i){if(dead)return;clr();if(!stg.clientWidth){T(function(){go(i)},500);return}cur=(i+S.length)%S.length;
  var sc=SC[cur]();stg.innerHTML=sc.html+'<div class="cap"></div>'+CUR;
  q('h3').textContent=S[cur][1];q('p').textContent=S[cur][2];q('.sp').textContent='Step '+(cur+1)+' of 8';
  [].forEach.call(dots.children,function(b,j){b.classList.toggle('on',j===cur);if(auto&&j<cur)b.classList.add('dn');if(!auto)b.classList.remove('dn')});
  if(!play){stg.querySelector('.cap').textContent=sc.steps[0].cap;return}
  var pb=dots.children[cur].querySelector('i');if(pb.animate)pbA=pb.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:total(sc.steps),fill:'none'});
  run(sc,function(){if(auto&&cur<S.length-1)go(cur+1);else{auto=false;play=false;setPP();[].forEach.call(dots.children,function(b){b.classList.remove('dn')})}})}
 function setPP(){var p=q('.pp');p.textContent=play?'❚❚':'↻';p.setAttribute('aria-label',play?'Pause':'Play all again')}
 q('.pp').onclick=function(){if(play){play=false;clr();this.textContent='▶';this.setAttribute('aria-label','Play')}else{var again=this.textContent==='↻';play=true;auto=true;setPP();go(again?0:cur)}};
 if(opt.close)q('.cl').onclick=function(){dead=true;clr();ls('mw:howTop','bar');opt.close()};
 var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;if(rm){play=false;auto=false;setPP()}
 go(0);return {stop:function(){dead=true;clr()}}}
window.momoHow=mount;
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
function init(){
 var top=document.getElementById('momoHowTop');if(top&&!top.dataset.on){top.dataset.on=1;
  var tbar=function(){top.innerHTML='<button type="button" class="hwbar"><span class="g">▶</span>How Momo works<span style="margin-left:auto;color:var(--dim);font-weight:400;font-size:13px">8 steps</span></button>';top.querySelector('.hwbar').onclick=topen};
  var topen=function(){ls('mw:howTop','open');mount(top,{close:tbar})};
  if(ls('mw:howTop')==='bar'||ls('mw:hwSeen')==='1')tbar();else{ls('mw:hwSeen','1');topen()}}
 var home=document.getElementById('momoHowHome');if(home&&!home.dataset.on){home.dataset.on=1;mount(home)}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
