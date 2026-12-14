/* launch polish v1 */
var HPT={
 tray:'<b>Put inside an NFT</b> picks one of your NFTs to hold these. <b>Bind together</b> bundles them into one Binder NFT you can sell as one. <b>Send to address</b> sends them all to another wallet. Nothing moves until you confirm in your wallet.',
 panel:'<b>Open</b> shows what is inside this NFT and lets you fill it or take things out. <b>Send NFT</b> sends it, with everything inside, to another wallet. <b>Bind</b> starts a Binder with it. <b>Add to tray</b> picks it so you can move, bind or send it with others.',
 stash:'<b>Fill</b> puts NFTs or tokens inside this NFT. <b>Take out</b> brings them back to your wallet. <b>Send NFT</b> sends this NFT with everything inside. <b>Receive</b> shows this Stash address so anyone can send to it.',
 binders:'<b>View inside</b> shows what a Binder holds. <b>Extend</b> keeps it bound longer. <b>Unbind</b> releases everything back to your wallet. <b>Add</b> puts more NFTs in. <b>List on OpenSea</b> sells it as one.'};
function hpMk(id,key,fold){var d=document.createElement(fold?'details':'div');d.id=id;d.className='hp';d.innerHTML=(fold?'<summary>What do these buttons do?</summary>':'')+'<span>'+HPT[key]+'</span>';return d}
function hpAfter(anchor,id,key,fold){if(!anchor)return;var n=anchor.nextElementSibling;if(n&&n.id===id)return;var old=document.getElementById(id);if(old)old.remove();anchor.insertAdjacentElement('afterend',hpMk(id,key,fold))}
function hpRun(){try{
 var f=document.querySelector('.tray [data-a="fill"]'),t=document.getElementById('hpTray');if(f)hpAfter(f.parentNode,'hpTray','tray',true);else if(t)t.remove();
 var o=document.querySelector('[data-mpa="open"]');if(o){var pa=o.parentNode,ks=pa.querySelectorAll('[data-mpa],a[href*="opensea.io/item"]'),la=ks[ks.length-1];hpAfter(la&&la.parentNode===pa?la:pa,'hpPanel','panel',false)}
 var vs=$('vStash');if(vs&&!vs.hidden){var rb=[].filter.call(vs.querySelectorAll('button'),function(b){return b.textContent.trim()==='Receive'})[0];if(rb)hpAfter(rb.parentNode,'hpStash','stash',false)}
 var vb=$('vBinders');if(vb&&!vb.hidden&&!document.getElementById('hpBinders')){var ip=[].filter.call(vb.querySelectorAll('p,div'),function(e){return e.children.length<=1&&/^Every Binder you hold/.test(e.textContent.trim())})[0];if(ip)hpAfter(ip,'hpBinders','binders',false)}
 var c=$('connect');if(c){var on=!!ME;if(c.hidden!==on)c.hidden=on;var orr=c.parentNode.querySelector('.or');if(orr){var tx=on?'Look up any NFT':'or look up any NFT';if(orr.textContent!==tx)orr.textContent=tx}}
 fcDraw()}catch(e){}}
var hpT=null;new MutationObserver(function(){clearTimeout(hpT);hpT=setTimeout(hpRun,160)}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
/* faucet v1 */
var FC=null,FCI=new ethers.Interface(['function claim(uint256 qty,uint256 deadline,bytes sig)','function left(address) view returns(uint256)']);
function fcLoad(){return fetch('/faucet/info').then(function(r){return r.json()}).then(function(j){FC=j&&j.on?j:null;fcDraw()}).catch(function(){})}
function fcDraw(){var on=FC&&!FC.paused&&FC.remaining>0;
 ['vMine','vHome'].forEach(function(v){var m=$(v),e=document.getElementById('fc_'+v);if(!m)return;if(!on){if(e)e.remove();return}if(e)return;
  e=document.createElement('div');e.id='fc_'+v;e.className='fcb';var fn=esc(FC.name||'Pixel Momos');e.innerHTML='<div><b>New here? Get '+FC.perWallet+' free '+fn+'</b><span>Free NFTs from the Momo faucet, so you can try filling, binding and sending. You only pay gas.</span></div><button type="button" class="btn">Get free '+fn+'</button>';
  e.querySelector('button').onclick=fcOpen;var a=v==='vMine'?m.querySelector('.filters'):m.children[1];if(a)m.insertBefore(e,a);else m.appendChild(e)})}
function fcClose(){var x=document.getElementById('fcM');if(x)x.remove()}
async function fcOpen(){fcClose();if(!ME){mwAlert('Connect your wallet first\n\nTap Connect wallet, then tap Get free NFTs again.');return}if(!FC)return;
 var w=document.createElement('div');w.id='fcM';w.className='fcm';w.innerHTML='<div class="fcx" role="dialog" aria-label="Get free NFTs"><button type="button" class="fcq" aria-label="Close">✕</button><h3>Get free '+esc(FC.name||'Pixel Momos')+'</h3><p>The Momo faucet gives each wallet up to '+FC.perWallet+' free <b>'+esc(FC.name||'Pixel Momos')+'</b>. They are real NFTs on Robinhood Chain, made for trying Momo.</p><p class="fcs" id="fcS">Checking how many you can claim…</p><div class="fcn"><button type="button" id="fcMi" aria-label="One less">−</button><b id="fcQ">1</b><button type="button" id="fcPl" aria-label="One more">+</button></div><button type="button" class="btn" id="fcGo" disabled>Claim</button><p class="msg" id="fcMsg"></p><ol><li>Tap Claim and confirm one transaction in your wallet. You only pay gas.</li><li>The NFTs land in your wallet in a few seconds and show in My NFTs.</li><li>Try it: tap ＋ on two of them, then tap Bind together.</li></ol></div>';
 document.body.appendChild(w);w.onclick=function(e){if(e.target===w)fcClose()};w.querySelector('.fcq').onclick=fcClose;
 var q=1,max=0,go=$('fcGo'),ms=$('fcMsg'),busy=false;function dr(){$('fcQ').textContent=q;go.textContent='Claim '+q+' free NFT'+(q>1?'s':'');go.disabled=busy||max<1}
 $('fcMi').onclick=function(){if(q>1){q--;dr()}};$('fcPl').onclick=function(){if(q<max){q++;dr()}};
 try{var r=await rpcBatch([['eth_call',[{to:FC.addr,data:FCI.encodeFunctionData('left',[ME])},'latest']]]);max=Math.min(Number(BigInt(r[0])),FC.remaining);q=Math.max(1,max);
  $('fcS').textContent=max>0?'You can claim '+max+' more. '+Number(FC.remaining).toLocaleString('en-US')+' left in the faucet.':'You already claimed all '+FC.perWallet+'. Find them in My NFTs.'}catch(e){$('fcS').textContent='Could not check the faucet. Close this and try again.'}
 dr();
 go.onclick=async function(){if(busy)return;busy=true;dr();ms.className='msg';
  try{ms.textContent='Getting your pass…';var pr=await fetch('/faucet/pass',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({wallet:ME,qty:q})});var pj=await pr.json();if(!pr.ok)throw new Error(pj.error||'Could not get a pass. Try again.');
   var s=await signer();ms.textContent='Confirm in your wallet (gas only)…';var tx=await s.sendTransaction({to:FC.addr,data:FCI.encodeFunctionData('claim',[q,pj.deadline,pj.sig])});ms.textContent='Sending your NFTs…';await tx.wait();
   ms.className='msg ok';ms.textContent='Done. '+q+' free NFT'+(q>1?'s are':' is')+' in your wallet. They show in My NFTs in a few seconds.';go.textContent='See them in My NFTs';max=0;busy=false;go.disabled=false;
   go.onclick=function(){fcClose();try{show('vMine')}catch(z){}};setTimeout(function(){try{window.__quiet=true;load00().finally(function(){window.__quiet=false})}catch(z){}fcLoad()},3500)}
  catch(e){var t=String(why(e)||'');if(/insufficient funds/i.test(t+String(e&&e.message)))t='You need a little ETH on Robinhood Chain to pay gas. Add some, then try again.';ms.className='msg bad';ms.textContent='Not claimed. '+t;busy=false;dr()}}}
fcLoad();setTimeout(hpRun,600);
function sideDraw(){var a=sideEl();
