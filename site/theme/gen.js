window.__gen=function(){
 function parse(tok){tok=tok.trim().toLowerCase();var r,g,b,a=1,m;
  if(tok==='white')return[255,255,255,1];if(tok==='black')return[0,0,0,1];
  if(tok[0]==='#'){var h=tok.slice(1);if(h.length===3||h.length===4)h=h.split('').map(function(c){return c+c}).join('');r=parseInt(h.slice(0,2),16);g=parseInt(h.slice(2,4),16);b=parseInt(h.slice(4,6),16);if(h.length===8)a=parseInt(h.slice(6,8),16)/255;return[r,g,b,a]}
  m=tok.match(/[\d.]+%?/g);if(!m||m.length<3)return null;r=+m[0];g=+m[1];b=+m[2];if(m[3]!==undefined)a=/%/.test(m[3])?parseFloat(m[3])/100:+m[3];return[r,g,b,a]}
 function info(c){var r=c[0]/255,g=c[1]/255,b=c[2]/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,ch=mx-mn,h=0;if(ch){if(mx===r)h=((g-b)/ch)%6;else if(mx===g)h=(b-r)/ch+2;else h=(r-g)/ch+4;h*=60;if(h<0)h+=360}return{l:l,ch:ch,h:h,a:c[3]}}
 function rgba(r,g,b,a){return 'rgba('+r+','+g+','+b+','+(Math.round(a*100)/100)+')'}
 function map(tok,role,darkBg){var c=parse(tok);if(!c)return null;var i=info(c),neu=i.ch<0.09,gold=i.h>=22&&i.h<=62&&i.ch>=0.09,a=i.a;
  if(a===0)return null;
  if(role==='bg'){
   if(a<1){if(neu&&i.l>0.6)return rgba(11,11,13,Math.max(a,.9));if(neu&&i.l<0.3)return rgba(0,0,0,Math.min(1,a+.28));return null}
   if(neu){if(i.l>0.965)return '#131316';if(i.l>0.955)return '#0D0D10';if(i.l>0.78)return '#1C1C20';if(i.l>0.5)return '#34343B';if(i.l<0.3)return '#E9B949';return '#A6A6AD'}
   if(gold&&i.l>0.82)return 'rgba(233,185,73,.14)';return null}
  if(role==='fg'){
   if(neu){if(i.l<0.3)return darkBg?'#0B0B0C':'#F5F5F2';if(i.l<0.38)return '#A6A6AD';if(i.l<0.55)return '#8A8A93';if(i.l>0.9)return darkBg?'#0B0B0C':null;return null}
   if(gold&&i.l<0.47)return '#E9B949';
   if(i.h>120&&i.h<170&&i.l<0.4)return '#6FDB8F';
   if((i.h<20||i.h>340)&&i.l<0.5&&i.ch>0.3)return '#F08A7A';return null}
  if(role==='line'){
   if(neu){if(a<1){if(i.l<0.3)return rgba(0,0,0,Math.min(1,a+.3));if(i.l>0.7)return rgba(9,9,11,a);return null}if(i.l>0.7)return '#2A2A30';if(i.l<0.3)return '#E9B949';return null}
   return null}
  return null}
 var RE=/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|\bwhite\b|\bblack\b/gi;
 function conv(val,role,darkBg){if(!val||val.indexOf('var(')>=0)return null;var ch=false;var out=val.replace(RE,function(t){var m=map(t,role,darkBg);if(m){ch=true;return m}return t});return ch?out:null}
 var ROLE={'background-color':'bg','background-image':'bg','color':'fg','fill':'fg','stroke':'fg','caret-color':'fg','border-top-color':'line','border-right-color':'line','border-bottom-color':'line','border-left-color':'line','outline-color':'line','box-shadow':'line','text-decoration-color':'fg','-webkit-text-fill-color':'fg'};
 function sel(s){return s.split(',').map(function(p){p=p.trim();if(/^(:root|html)$/.test(p))return 'html.dk';if(/^html\b/.test(p))return p.replace(/^html/,'html.dk');if(/^body\b/.test(p))return 'html.dk '+p;return 'html.dk '+p}).join(',')}
 function rule(r){if(/\.pv[A-Z]|\.pvBox/.test(r.selectorText))return '';var st=r.style,decl=[];var bc=st.getPropertyValue('background-color'),dark=false;if(bc&&bc.indexOf('var(')<0){var c=parse(bc);if(c){var i=info(c);dark=i.ch<0.09&&i.l<0.3&&i.a===1}}
  for(var k in ROLE){var v=st.getPropertyValue(k);if(!v)continue;var nv=conv(v,ROLE[k],dark);if(nv)decl.push(k+':'+nv+(st.getPropertyPriority(k)?'!important':''))}
  return decl.length?sel(r.selectorText)+'{'+decl.join(';')+'}':''}
 function walk(rules){var o='';for(var j=0;j<rules.length;j++){var r=rules[j];if(r.type===1)o+=rule(r);else if(r.type===4){var inner=walk(r.cssRules);if(inner)o+='@media '+r.conditionText+'{'+inner+'}'}}return o}
 var out='';[].forEach.call(document.styleSheets,function(s){var n=s.ownerNode;if(n&&(n.id==='thDk'||n.id==='thGen'))return;try{out+=walk(s.cssRules)}catch(e){}});
 return out};
window.__applyGen=function(){var t=__gen();var s=document.getElementById('thGen');if(!s){s=document.createElement('style');s.id='thGen';document.head.appendChild(s)}s.textContent=t;var d=document.getElementById('thDk');if(d)document.head.appendChild(d);return t.length};
