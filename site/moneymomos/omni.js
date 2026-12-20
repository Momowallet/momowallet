/* omnivein first v3: every OpenSea link gets an Omnivein link placed before it */
(function(){if(window.__omni3)return;window.__omni3=1;window.__omni2=1;window.__omni1=1;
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
  par.insertBefore(c,a);var cs=getComputedStyle(par);if(!/flex|grid/.test(cs.display)&&getComputedStyle(a).display!=='block'){par.insertBefore(D.createTextNode(' '),a)}fit(par);
 }).catch(function(){})}
function fit(par){try{var vw=D.documentElement.clientWidth||innerWidth,ov=function(){return [].slice.call(par.children).some(function(x){return x.getBoundingClientRect().right>vw+1})};if(!ov())return;var el=par;for(var k=0;k<2&&el&&el!==D.body;k++){if(/flex/.test(getComputedStyle(el).display)){el.style.flexWrap='wrap';if(!el.style.rowGap)el.style.rowGap='6px'}if(!ov())break;el=el.parentElement}par.setAttribute('data-omfit','1')}catch(e){}}
addEventListener('resize',function(){D.querySelectorAll('[data-omni="om"]').forEach(function(x){if(x.parentElement)fit(x.parentElement)})});
function scan(root){(root.querySelectorAll?root:D).querySelectorAll('a[href*="opensea.io"]:not(['+MARK+'])').forEach(fix);if(root.matches&&root.matches('a[href*="opensea.io"]:not(['+MARK+'])'))fix(root)}
var q=false;function later(){if(q)return;q=true;setTimeout(function(){q=false;try{scan(D)}catch(e){}},250)}
function start(){scan(D);try{new MutationObserver(later).observe(D.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['href']})}catch(e){}}
if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',start);else start()})();
