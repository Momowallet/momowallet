/* binder frames v1 */
var BFR=[['none','No frame','#fff','f'],['clean','Clean','linear-gradient(135deg,#fff,#d9d9d2)','f'],['lacquer','Lacquer','linear-gradient(135deg,#3a3a3c,#000)','f'],['steel','Steel','linear-gradient(135deg,#f2f4f6,#8a8f96,#fff,#5d6168)','f'],
 ['deco','Deco','repeating-linear-gradient(45deg,#0b0b0c 0 5px,#f0c75a 5px 7px)','d'],['jade','Jade','linear-gradient(135deg,#3fc79a,#0b6b50,#f0c75a)','d'],['royal','Royal','linear-gradient(135deg,#7a4be0,#2c1166,#f0c75a)','d'],['rose','Rose','linear-gradient(135deg,#f6cdbf,#c98274,#ffe9e0)','d'],['ice','Ice','linear-gradient(135deg,#f4fcff,#7cc4ea,#fff)','d'],['ember','Ember','linear-gradient(135deg,#ff7a1a,#7a1405,#ffd36b)','d'],
 ['gold','Gold Binder','linear-gradient(135deg,#6b4a0c,#f7dc8a,#b8862b,#fff3c4,#a06a12)','g'],['crown','Elite','linear-gradient(135deg,#f7dc8a,#060606 40%,#060606 60%,#f7dc8a)','e']];
styleCard=function(){var k=String(CUR.addr).toLowerCase()+':'+CUR.id,P=ST.pk&&ST.pk.k===k?ST.pk.v:null;
 if(!P&&ST.pkBusy!==k&&ME){ST.pkBusy=k;fetch('/m/'+String(CUR.addr).toLowerCase()+'/'+CUR.id+'?do=perks&w='+String(ME).toLowerCase()).then(function(r){return r.json()}).then(function(j){ST.pk={k:k,v:j||{}};ST.pkBusy='';if(CUR&&String(CUR.addr).toLowerCase()+':'+CUR.id===k)drawStash()}).catch(function(){ST.pk={k:k,v:{}};ST.pkBusy=''})}
 var bg=ST.bstyle||(P&&P.style)||'paper';if(bg==='gold')bg='paper';
 var fr=ST.bfr&&ST.bfr.k===k?ST.bfr.v:(P&&P.frame)||'';if(!fr&&P&&P.jefe)fr='gold';if(!fr)fr='none';
 function ring(on){return 'box-shadow:0 0 0 '+(on?'3px #E9B949':'1px var(--line)')}
 function bgBtn(key,lab,col,ink){return '<button type="button" data-bsty="'+key+'" style="border:0;border-radius:14px;padding:12px 4px;background:'+col+';color:'+ink+';font:600 13px Inter,sans-serif;cursor:pointer;'+ring(bg===key)+'">'+lab+'</button>'}
 function fBtn(s){var lock=s[3]==='d'?!(P&&P.pack):s[3]==='g'?!(P&&P.gold):s[3]==='e'?!(P&&P.elite):false;
  return '<button type="button" data-bfr="'+s[0]+'"'+(lock?' data-flock="'+s[3]+'"':'')+' style="border:0;border-radius:14px;padding:8px 4px 9px;background:#fff;color:#111;font:600 12px Inter,sans-serif;cursor:pointer;opacity:'+(lock?'.6':'1')+';'+ring(fr===s[0])+'"><span style="display:block;width:44px;height:44px;margin:0 auto 6px;border-radius:6px;background:'+s[2]+';padding:'+(s[0]==='none'?'0':'7px')+';box-sizing:border-box;'+(s[0]==='none'?'border:1px dashed #bbb':'')+'"><span style="display:block;width:100%;height:100%;border-radius:2px;background:'+(bg==='midnight'?'#0E0D0B':'#F6F6F3')+'"></span></span>'+s[1]+(lock?' 🔒':'')+'</button>'}
 function grp(g){return '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:8px">'+BFR.filter(function(s){return s[3]===g}).map(fBtn).join('')+'</div>'}
 var n=Number((P&&P.dough)||0).toLocaleString('en-US');
 var dl=!P?'Checking your Dough…':P.elite?'Unlocked by your Elite.':P.pack?'Unlocked. You have '+n+' Dough.':'Unlock at 5,000 Dough. You have '+n+'. Nothing is spent.';
 var gl=!P?'':P.jefe?'Unlocked. This Binder holds an El Jefe.':P.elite?'Unlocked by your Elite.':'Put a MoneyMomos El Jefe in this Binder and it turns Gold by itself.';
 var el=!P?'':P.elite?'Unlocked by your Elite.':'Only for MoneyMomos Elites.';
 return '<div class="card2"><b>Picture style</b><span>How this Binder looks on OpenSea. Each change is one free signature, no gas. Your own uploaded picture still wins if you set one.</span>'+
  '<b style="margin-top:6px">Background</b><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'+bgBtn('paper','White','#F6F6F3','#111')+bgBtn('midnight','Black','#0E0D0B','#fff')+'</div>'+
  '<b style="margin-top:12px">Frame</b><span>Free for everyone.</span>'+grp('f')+
  '<b style="margin-top:12px">Dough frames</b><span>For MoneyMomos and partner NFTs holders. '+dl+'</span>'+grp('d')+
  '<b style="margin-top:12px">Gold Binder</b><span>'+(gl||'For Binders that hold a MoneyMomos El Jefe.')+'</span>'+grp('g')+
  '<b style="margin-top:12px">Elite frame</b><span>'+(el||'Only for MoneyMomos Elites.')+'</span>'+grp('e')+
  '<a class="link" target="_blank" rel="noopener" href="/m/'+String(CUR.addr).toLowerCase()+'/'+CUR.id+'/image?fr='+(fr==='none'?'gold':fr)+'&th='+bg+'&t='+Date.now()+'" id="bfrPrev" style="margin-top:10px;display:inline-block">Preview this Binder’s picture ↗</a></div>'};
document.addEventListener('click',async function(e){var b=e.target.closest&&e.target.closest('[data-bfr]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();var P=(ST.pk&&ST.pk.v)||{},fk=b.getAttribute('data-bfr'),lk=b.getAttribute('data-flock');
 if(lk){var pv='\n\nTo see it on this Binder first, open: momowallet.app/m/'+String(CUR.addr).toLowerCase()+'/'+CUR.id+'/image?fr='+fk;
  mwAlert(lk==='g'?'Gold Binder\n\nA Binder turns Gold when it holds a MoneyMomos El Jefe. The frame stays with the Binder, so a buyer keeps it. Take the El Jefe out and the frame goes away.':lk==='e'?'Elite frame\n\nOnly MoneyMomos Elites unlock this frame.':'Dough frames\n\nThese 6 frames unlock when your MoneyMomos and partner NFTs hold 5,000 Dough or more. You have '+Number(P.dough||0).toLocaleString('en-US')+'. Nothing is spent.\n\nEarn Dough in SteamVille Jail. Dough is reward points, not money.');return}
 if(ST.busy)return;ST.busy=true;var k=String(CUR.addr).toLowerCase()+':'+CUR.id;
 try{stMsg('Sign in your wallet (free, no gas)…');var sg=await bpSign(['MomoWallet Binder style','Contract: '+String(CUR.addr).toLowerCase(),'Binder: '+String(CUR.id),'Style: frame:'+fk,'Time: '+Date.now()]);
  var j=await (await fetch('/m/'+String(CUR.addr).toLowerCase()+'/'+CUR.id+'?do=style',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({message:sg.message,signature:sg.signature})})).json();if(!j.ok)throw new Error(j.error||'Could not save the frame.');
  ST.bfr={k:k,v:j.frame};drawStash();stMsg('Frame saved. OpenSea shows it within a few minutes.','ok')}catch(x){stMsg(why(x),'bad')}finally{ST.busy=false}},true);
