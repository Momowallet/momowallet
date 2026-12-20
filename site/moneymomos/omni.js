/* omnivein first v5: one "Trade" button per NFT opens a marketplace picker (Omnivein first, then OpenSea) */
(function(){if(window.__omni5)return;window.__omni5=1;window.__omni4=1;window.__omni3=1;window.__omni2=1;window.__omni1=1;
var D=document,SL={},MARK='data-omni';
function slug(c){c=String(c).toLowerCase();if(c==='0x2cfc8d1a8cdd573cf80b613275efe4b19c091ef4')return Promise.resolve('moneymomosreal');if(c==='0x6a67f519a241d818c7ca88c018e1bbcefe3de65a')return Promise.resolve('pixel-momos-322497601');
 if(!SL[c])SL[c]=fetch('https://momowallet.app/oslug?c='+c).then(function(r){return r.ok?r.json():null}).then(function(j){return j&&j.slug||null}).catch(function(){return null});return SL[c]}
function target(href){var u;try{u=new URL(href,location.href)}catch(e){return null}if(!/(^|\.)opensea\.io$/i.test(u.hostname))return null;var p=u.pathname.split('/').filter(Boolean);
 if(p[0]==='collection'&&p[1])return Promise.resolve('https://omnivein.com/collections/'+encodeURIComponent(p[1]));
 if((p[0]==='item'||p[0]==='assets')&&p.length>=4&&/^0x[0-9a-f]{40}$/i.test(p[2])&&/^\d+$/.test(p[3]))return slug(p[2]).then(function(s){return s?'https://omnivein.com/collections/'+encodeURIComponent(s)+'/'+p[3]:null});
 if((p[0]==='item'||p[0]==='assets')&&p.length===3&&/^0x[0-9a-f]{40}$/i.test(p[2]))return slug(p[2]).then(function(s){return s?'https://omnivein.com/collections/'+encodeURIComponent(s):null});
 if(p.length===1&&/^0x[0-9a-f]{40}$/i.test(p[0]))return Promise.resolve('https://omnivein.com/profile');
 return Promise.resolve('https://omnivein.com/')}
function same(a,b){return String(a).replace(/[#?].*$/,'').replace(/\/+$/,'').toLowerCase()===String(b).replace(/[#?].*$/,'').replace(/\/+$/,'').toLowerCase()}
var WEAK=/^(view|see|open|check|check it|check out|go|visit|browse|view it|see it|trade|market|marketplace)$/i;
function relabel(a){var w=D.createTreeWalker(a,NodeFilter.SHOW_TEXT),n,hit=[],up=false;while(n=w.nextNode()){if(/open\s*sea/i.test(n.nodeValue)){var m=n.nodeValue.match(/open\s*sea/i)[0];if(m===m.toUpperCase())up=true;hit.push(n)}}
 a.querySelectorAll('img,svg').forEach(function(x){var s=(x.getAttribute('src')||'')+(x.getAttribute('alt')||'')+x.outerHTML.slice(0,200);if(/opensea/i.test(s))x.remove()});
 if(!hit.length)return;
 hit.forEach(function(n){n.nodeValue=n.nodeValue.replace(/\s*[\u00b7|\/-]\s*open\s*sea/gi,'').replace(/(\b(on|via|at|in)\s+)?open\s*sea/gi,'').replace(/\s{2,}/g,' ')});
 var left=(a.textContent||'').replace(/[^A-Za-z ]+/g,' ').replace(/\s+/g,' ').trim();
 if(!left||left.length<2||WEAK.test(left)){var f=hit[0],tail=(f.nodeValue.match(/[\s>\u2197\u203a\u2192\u00bb]*$/)||[''])[0];hit.forEach(function(n){n.nodeValue=''});
  var w2=D.createTreeWalker(a,NodeFilter.SHOW_TEXT),x;while(x=w2.nextNode()){if(x!==f&&/[A-Za-z]/.test(x.nodeValue))x.nodeValue=''}
  f.nodeValue=(up?'TRADE':'Trade')+(tail.trim()?' '+tail.trim():'')}
 else hit.forEach(function(n){n.nodeValue=n.nodeValue.replace(/\s+$/,' ').replace(/^\s+/,n.previousSibling?' ':'')});
 ['aria-label','title'].forEach(function(k){var v=a.getAttribute(k);if(v)a.setAttribute(k,v.replace(/(\b(on|via|at)\s+)?open\s*sea/gi,'').trim()||'Trade')})}
function fix(a){if(a.hasAttribute(MARK)||a.closest('#omPick'))return;a.setAttribute(MARK,'t');relabel(a);
 var t=target(a.getAttribute('href')||'');t&&t.then(function(om){if(!om||!a.isConnected)return;var par=a.parentElement;if(!par)return;
  [].slice.call(par.querySelectorAll('a[href*="omnivein.com"]')).forEach(function(x){if(x.parentElement===par&&same(x.href,om)&&!x.closest('#omPick')){x.style.display='none';x.setAttribute('data-omhid','1');var s=x.previousSibling;if(s&&s.nodeType===3&&!s.nodeValue.trim())s.nodeValue=''}})}).catch(function(){})}
function css(){if(D.getElementById('omPickCss'))return;var st=D.createElement('style');st.id='omPickCss';st.textContent=
 '#omPick{position:fixed;inset:0;z-index:2147483600;background:rgba(0,0,0,.62);display:flex;align-items:flex-end;justify-content:center;font-family:Inter,system-ui,-apple-system,sans-serif;-webkit-font-smoothing:antialiased}'+
 '@media(min-width:640px){#omPick{align-items:center}}'+
 '#omPick .omb{width:100%;max-width:420px;box-sizing:border-box;background:#14100a;border:1px solid #b8902f;border-radius:18px 18px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom));color:#f4ead2;text-align:left}'+
 '@media(min-width:640px){#omPick .omb{border-radius:18px}}'+
 '#omPick h3{margin:0 0 4px;font:800 20px/1.2 Inter,system-ui,sans-serif;color:#f6e27a;letter-spacing:.02em}'+
 '#omPick p{margin:0 0 14px;font:400 14px/1.4 Inter,system-ui,sans-serif;color:#cdbf9c}'+
 '#omPick a.omo,#omPick button{display:flex!important;align-items:center;justify-content:space-between;width:100%!important;box-sizing:border-box;margin:0 0 10px!important;padding:14px 16px!important;border-radius:12px!important;font:700 16px/1 Inter,system-ui,sans-serif!important;text-decoration:none!important;cursor:pointer;border:1px solid #b8902f!important;text-transform:none!important;letter-spacing:0!important;min-height:0!important;height:auto!important}'+
 '#omPick a.om1{background:linear-gradient(135deg,#f6e27a,#b8902f)!important;color:#1a1204!important}'+
 '#omPick a.om2{background:#1e1810!important;color:#f4ead2!important}'+
 '#omPick a.omo small{font:600 12px/1 Inter,system-ui,sans-serif;opacity:.75}'+
 '#omPick button{background:transparent!important;color:#cdbf9c!important;border-color:#3a3020!important;justify-content:center;margin:4px 0 0!important}';
 (D.head||D.documentElement).appendChild(st)}
function inApp(){var ua=navigator.userAgent||'';return /Android|iPhone|iPad/i.test(ua)&&(!!window.ethereum||/; wv\)|MetaMask/i.test(ua))}
function close(){var o=D.getElementById('omPick');if(o)o.remove();D.removeEventListener('keydown',esc)}
function esc(e){if(e.key==='Escape')close()}
function pick(a){close();css();var os=a.href,sell=/sell|list/i.test(a.textContent||'');
 var o=D.createElement('div');o.id='omPick';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Pick a marketplace');
 var tg=inApp()?'_self':'_blank';
 o.innerHTML='<div class="omb"><h3>'+(sell?'Where you selling?':'Pick your market')+'</h3><p>'+(sell?'Connect this same wallet there, then list it.':'Same NFT, two spots. Pick one.')+'</p>'+
  '<a class="omo om1" id="omPick1" rel="noopener" target="'+tg+'" href="https://omnivein.com/">Omnivein <small>\u2197</small></a>'+
  '<a class="omo om2" rel="noopener" target="'+tg+'" href="">OpenSea <small>\u2197</small></a>'+
  '<button type="button">Cancel</button></div>';
 o.querySelector('.om2').href=os;
 o.addEventListener('click',function(e){if(e.target===o||e.target.closest('button'))return close();if(e.target.closest('a.omo'))setTimeout(close,300)});
 D.body.appendChild(o);D.addEventListener('keydown',esc);
 var t=target(os),b=o.querySelector('#omPick1');if(t)t.then(function(om){if(om&&b)b.href=om}).catch(function(){})}
window.addEventListener('click',function(e){if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;var a=e.target.closest&&e.target.closest('a[href*="opensea.io"]');if(!a||a.closest('#omPick')||a.hasAttribute('data-ls'))return;
 if(getComputedStyle(a).pointerEvents==='none')return;e.preventDefault();e.stopPropagation();e.stopImmediatePropagation&&e.stopImmediatePropagation();pick(a)},true);
function scan(root){(root.querySelectorAll?root:D).querySelectorAll('a[href*="opensea.io"]:not(['+MARK+'])').forEach(fix)}
var q=false;function later(){if(q)return;q=true;setTimeout(function(){q=false;try{scan(D)}catch(e){}},250)}
function start(){scan(D);try{new MutationObserver(later).observe(D.documentElement,{childList:true,subtree:true})}catch(e){}}
if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',start);else start()})();
