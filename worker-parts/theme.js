function bmTheme(svg,th){if(!th||th==='paper')return svg;
 const M={midnight:[['#F6F6F3','#0E0D0B'],['fill="#111"','fill="#F5F1E8"'],['#FFFFFF','#1A1712'],['#E8E8E2','#2A2318'],['#EFEFEA','#1F1B14'],['#55554F','#B9B0A0'],['#6B6B64','#8F8676'],['#DCDCD5','#3A3122'],['#111111','#E9B949'],['#F2EEE2','#2A2318']],
  xmas:[['#F6F6F3','#123A2B'],['letter-spacing="1" fill="#111"','letter-spacing="1" fill="#FFF8E7"'],['font-size="28" fill="#55554F"','font-size="28" fill="#CFE3D8"'],['font-size="26" fill="#6B6B64"','font-size="26" fill="#A9CBB9"'],['font-size="46" fill="#9A9A92"','font-size="46" fill="#CFE3D8"'],['#DCDCD5','#2E5E4A'],['#111111','#C2412D'],['#EFEFEA','#1C4A38'],['#F2EEE2','#1C4A38']],
  vault:[['#F6F6F3','#1B1E22'],['fill="#111"','fill="#EDEFF2"'],['#FFFFFF','#262A30'],['#E8E8E2','#3A3F46'],['#EFEFEA','#22262B'],['#55554F','#AEB4BC'],['#6B6B64','#8C939C'],['#DCDCD5','#3A3F46'],['#111111','#E9B949'],['#F2EEE2','#2E3238']]}[th];
 if(!M)return svg;let s=svg;M.forEach(p=>{s=s.split(p[0]).join(p[1])});
 if(th==='xmas')s=s.replace(/(<rect [^>]*fill="#FFFFFF"[^>]*\/>(?:<clipPath[^]*?<\/clipPath>)?<circle[^>]*\/>(?:<text[^>]*>[^<]*<\/text>)?)<text([^>]*)fill="#FFF8E7"/g,'$1<text$2fill="#111"');
 let deco='';
 if(th==='xmas'){let r=11;const R=()=>(r=(r*16807)%2147483647)/2147483647;for(let i=0;i<70;i++){deco+='<circle cx="'+(R()*1000).toFixed(0)+'" cy="'+(R()*1000).toFixed(0)+'" r="'+(1.5+R()*3.5).toFixed(1)+'" fill="#FFFFFF" opacity="'+(.25+R()*.5).toFixed(2)+'"/>'}deco+='<rect x="18" y="18" width="964" height="964" rx="44" fill="none" stroke="#C2412D" stroke-width="6" stroke-dasharray="26 16"/>'}
 if(th==='vault'){deco='<rect x="18" y="18" width="964" height="964" rx="44" fill="none" stroke="#4A5058" stroke-width="10"/>'+[[44,44],[956,44],[44,956],[956,956]].map(p=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="10" fill="#5C636C"/><circle cx="'+p[0]+'" cy="'+p[1]+'" r="4" fill="#2A2E34"/>').join('')}
 if(th==='midnight'){deco='<rect x="18" y="18" width="964" height="964" rx="44" fill="none" stroke="url(#gd)" stroke-width="4"/>'}
 return s.replace(/(<rect width="1000" height="1000" fill="[^"]+"\/>)/,'$1'+deco)}
if(typeof module!=='undefined')module.exports={bmTheme};
