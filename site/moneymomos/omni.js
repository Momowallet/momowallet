/* omnivein first v4: every OpenSea link gets an Omnivein link placed before it */
(function(){if(window.__omni4)return;window.__omni4=1;window.__omni3=1;window.__omni2=1;window.__omni1=1;
var D=document,SL={},MARK='data-omni';
function slug(c){c=String(c).toLowerCase();if(c==='0x2cfc8d1a8cdd573cf80b613275efe4b19c091ef4')return Promise.resolve('moneymomosreal');if(c==='0x6a67f519a241d818c7ca88c018e1bbcefe3de65a')return Promise.resolve('pixel-momos-322497601');
 if(!SL[c])SL[c]=fetch('https://momowallet.app/oslug?c='+c).then(function(r){return r.ok?r.json():null}).then(function(j){return j&&j.slug||null}).catch(function(){return null});return SL[c]}
function target(href){var u;try{u=new URL(href,location.href)}catch(e){return null}if(!/(^|\.)opensea\.io$/i.test(u.hostname))return null;var p=u.pathname.split('/').filter(Boolean);
 if(p[0]==='collection'&&p[1])return Promise.resolve('https://omnivein.com/collections/'+encodeURIComponent(p[1]));
 if((p[0]==='item'||p[0]==='assets')&&p.length>=4&&/^0x[0-9a-f]{40}$/i.test(p[2])&&/^\d+$/.test(p[3]))return slug(p[2]).then(function(s){return s?'https://omnivein.com/collections/'+encodeURIComponent(s)+'/'+p[3]:null});
 if((p[0]==='item'||p[0]==='assets')&&p.length===3&&/^0x[0-9a-f]{40}$/i.test(p[2]))return slug(p[2]).then(function(s){return s?'https://omnivein.com/collections/'+encodeURIComponent(s):null});
 if(p.length===1&&/^0x[0-9a-f]{40}$/i.test(p[0]))return Promise.resolve('https://omnivein.com/profile');
 if(p.length===0)return Promise.resolve('https://omnivein.com/');
 return null}
function retext(el){var w=D.createTreeWalker(el,NodeFilter.SHOW_TEXT),n,any=false;while(n=w.nextNode()){if(/open\s*sea/i.test(n.nodeValue)){n.nodeValue=n.nodeValue.replace(/open\s*sea/gi,'Omnivein');any=true}}return any}
function same(a,b){return a.replace(/\/+$/,'').toLowerCase()===b.replace(/\/+$/,'').toLowerCase()}
function fix(a){if(a.hasAttribute(MARK))return;a.setAttribute(MARK,'1');var t=target(a.getAttribute('href')||'');if(!t)return;
 t.then(function(om){if(!om||!a.isConnected)return;var par=a.parentElement;if(!par)return;
  var ex=[].slice.call(par.querySelectorAll('a[href*="omnivein.com"]')).filter(function(x){return x.parentElement===par&&same(x.href,om)});
  if(ex.length){var o=ex[0];if(a.compareDocumentPosition(o)&Node.DOCUMENT_POSITION_FOLLOWING)par.insertBefore(o,a);return}
  var c=a.cloneNode(true);c.setAttribute(MARK,'om');c.removeAttribute('id');c.querySelectorAll('[id]').forEach(function(x){x.removeAttribute('id')});c.href=om;c.target='_blank';c.rel='noopener';
  var had=retext(c);c.querySelectorAll('img,svg').forEach(function(x){var s=(x.getAttribute('src')||'')+(x.getAttribute('alt')||'')+(x.outerHTML.slice(0,200));if(had||/opensea/i.test(s))x.remove()});
  if(!had){var t2=(c.textContent||'').trim();if(!t2||c.querySelector('img,svg')&&t2.length<2)c.textContent='Omnivein';else{var lw=function(el,sfx){var w=D.createTreeWalker(el,NodeFilter.SHOW_TEXT),n,last=null;while(n=w.nextNode()){if(n.nodeValue.trim())last=n}if(last)last.nodeValue=last.nodeValue.replace(/\s*$/,'')+sfx+(/\s$/.test(last.nodeValue)?' ':'')};lw(c,' \u00b7 Omnivein');if(!a.hasAttribute('data-omsfx')){a.setAttribute('data-omsfx','1');lw(a,' \u00b7 OpenSea')}}}
  if(c.getAttribute('aria-label'))c.setAttribute('aria-label',c.getAttribute('aria-label').replace(/open\s*sea/gi,'Omnivein'));if(c.title)c.title=c.title.replace(/open\s*sea/gi,'Omnivein');
  a.__omC=c;c.__omA=a;
  if(a.matches('.frame3d .os')){c.classList.remove('os');c.classList.add('omos');css3d();c.addEventListener('click',function(e){if(getComputedStyle(a).pointerEvents==='none')e.preventDefault()},true)}
  par.insertBefore(c,a);var cs=getComputedStyle(par);if(!/flex|grid/.test(cs.display)&&getComputedStyle(a).display!=='block'){par.insertBefore(D.createTextNode(' '),a)}fit(par);
 }).catch(function(){})}
function css3d(){if(D.getElementById('omCss3d'))return;var st=D.createElement('style');st.id='omCss3d';st.textContent='.frame3d .omos{position:absolute;top:calc(var(--fw)*.015);left:14%!important;right:51%!important;height:calc(var(--fw)*.12);display:flex;align-items:center;justify-content:center;box-sizing:border-box;border-radius:999px;font:600 calc(var(--fw)*.052) Inter,system-ui,sans-serif;background:linear-gradient(135deg,#f6e27a,#b8902f);color:#1a1204;text-decoration:none;cursor:pointer;z-index:2;-webkit-font-smoothing:antialiased}.frame3d .os[data-omni]{left:51%!important;right:14%!important}';(D.head||D.documentElement).appendChild(st)}
function resync(a){var c=a.__omC;if(!c)return;var hr=a.getAttribute('href')||'';if(a.__omLast===hr)return;a.__omLast=hr;var t=target(a.getAttribute('href')||'');if(!t)return;t.then(function(om){if(om&&c.href!==om)c.href=om}).catch(function(){})}
function fit(par){try{var vw=D.documentElement.clientWidth||innerWidth,ov=function(){return [].slice.call(par.children).some(function(x){return x.getBoundingClientRect().right>vw+1})};if(!ov())return;var el=par;for(var k=0;k<2&&el&&el!==D.body;k++){if(/flex/.test(getComputedStyle(el).display)){el.style.flexWrap='wrap';if(!el.style.rowGap)el.style.rowGap='6px'}if(!ov())break;el=el.parentElement}par.setAttribute('data-omfit','1')}catch(e){}}
addEventListener('resize',function(){D.querySelectorAll('[data-omni="om"]').forEach(function(x){if(x.parentElement)fit(x.parentElement)})});
function scan(root){(root.querySelectorAll?root:D).querySelectorAll('a[href*="opensea.io"]:not(['+MARK+'])').forEach(fix);if(root.matches&&root.matches('a[href*="opensea.io"]:not(['+MARK+'])'))fix(root)}
var q=false;function later(recs){try{(recs||[]).forEach(function(r){if(r.type==='attributes'&&r.target&&r.target.__omC)resync(r.target)})}catch(e){}if(q)return;q=true;setTimeout(function(){q=false;try{scan(D)}catch(e){}},250)}
function start(){scan(D);try{new MutationObserver(later).observe(D.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['href']})}catch(e){}}
if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',start);else start()})();
