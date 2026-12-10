// Binder card v2 (paper). Pure string builder; used in the momowallet-app worker.
// bmCard({id,title,chip,chipDark,pics,nN,toks,foot,gift})
//  pics: [{nm,d}] images for the NFTs to show (already in order), nN: total NFTs inside
//  toks: [{sym,amt,num,v,stock,c}] all tokens (v=verified)
function bmShort(x){x=Number(x);if(!isFinite(x))return '?';const a=Math.abs(x);const f=(v,s)=>(Math.round(v*10)/10).toString().replace(/\.0$/,'')+s;
 if(a>=1e9)return f(x/1e9,'B');if(a>=1e6)return f(x/1e6,'M');if(a>=1e4)return f(x/1e3,'K');if(a>=100)return Math.round(x).toLocaleString('en-US');if(a>=1)return (Math.round(x*100)/100).toString();if(a===0)return '0';return Number(x.toPrecision(2)).toString()}
function bmTokSort(toks){const rk=t=>t.v?(t.sym==='USDG'?0:t.sym==='ETH'?1:t.sym==='WETH'?2:t.stock?3:4):5;return toks.slice().sort((a,b)=>rk(a)-rk(b)||(b.num||0)-(a.num||0))}
const BMC_COL=['#111111','#627EEA','#C2412D','#1E8A4C','#8A6110','#3B6FB6','#7A4FB3','#D9822B','#2A9D8F','#555555'];
function bmTokLogo(t,cx,cy,r){const sym=String(t.sym||'?');let col=t.sym==='ETH'||t.sym==='WETH'?'#627EEA':t.sym==='USDG'?'#111111':BMC_COL[[...sym].reduce((a,ch)=>a+ch.charCodeAt(0),0)%BMC_COL.length];if(!t.v)col='#B8B8B0';
 const g=t.sym==='ETH'||t.sym==='WETH'?'Ξ':t.sym==='USDG'?'$':sym.slice(0,1).toUpperCase();
 if(t.logo)return '<clipPath id="lg'+cx+'_'+cy+'"><circle cx="'+cx+'" cy="'+cy+'" r="'+r+'"/></clipPath><circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="#fff"/><image clip-path="url(#lg'+cx+'_'+cy+')" x="'+(cx-r)+'" y="'+(cy-r)+'" width="'+2*r+'" height="'+2*r+'" href="'+t.logo+'"/>';
 return '<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="'+col+'"/><text x="'+cx+'" y="'+(cy+r*0.36)+'" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="'+Math.round(r*1.05)+'" fill="#fff">'+bmEsc(g)+'</text>'}
// one token row box (x,y,w,h)
function bmTokBox(t,x,y,w,h){const r=Math.min(h*0.28,26),cx=x+16+r,cy=y+h/2;const fs=Math.round(Math.min(h*0.34,40));
 const tag=t.v?'<tspan fill="#8A6110"> ✓</tspan>':'';
 let s='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="20" fill="#FFFFFF" stroke="#E8E8E2" stroke-width="2"/>'+bmTokLogo(t,cx,cy,r);
 s+='<text x="'+(cx+r+16)+'" y="'+(cy-2)+'" font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="'+fs+'" fill="#111">'+bmEsc(bmShort(t.num))+'</text>';
 s+='<text x="'+(cx+r+16)+'" y="'+(cy+fs*0.72)+'" font-family="Helvetica,Arial,sans-serif" font-weight="700" font-size="'+Math.round(fs*0.52)+'" fill="#55554F">'+bmEsc(String(t.sym).slice(0,10))+tag+(t.v?'':'<tspan fill="#9A9A92" font-weight="600"> · unverified</tspan>')+'</text>';
 return s}
function bmMoreBox(x,y,w,h,label,sub){const fs=Math.round(Math.min(w,h)*0.22);return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="20" fill="#111111"/><text x="'+(x+w/2)+'" y="'+(y+h/2+(sub?fs*0.15:fs*0.35))+'" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="'+fs+'" fill="#FFFFFF">'+bmEsc(label)+'</text>'+(sub?'<text x="'+(x+w/2)+'" y="'+(y+h/2+fs*0.9)+'" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="600" font-size="'+Math.round(fs*0.42)+'" fill="#C9C9C2">'+bmEsc(sub)+'</text>':'')}
function bmPic(p,x,y,s,i){if(p&&p.d)return '<clipPath id="c'+i+'"><rect x="'+x+'" y="'+y+'" width="'+s+'" height="'+s+'" rx="22"/></clipPath><rect x="'+x+'" y="'+y+'" width="'+s+'" height="'+s+'" rx="22" fill="#EFEFEA"/><image clip-path="url(#c'+i+')" x="'+x+'" y="'+y+'" width="'+s+'" height="'+s+'" preserveAspectRatio="xMidYMid slice" href="'+p.d+'"/>';
 return '<rect x="'+x+'" y="'+y+'" width="'+s+'" height="'+s+'" rx="22" fill="#EFEFEA"/><text x="'+(x+s/2)+'" y="'+(y+s/2+10)+'" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="'+Math.max(16,Math.min(30,s/9))+'" fill="#6B6B64">'+bmEsc(String((p&&p.nm)||'NFT')).slice(0,18)+'</text>'}
const BMC_LAY={1:[1,1],2:[2,1],3:[3,1],4:[2,2],5:[3,2],6:[3,2],7:[4,2],8:[4,2],9:[3,3]};
function bmSlots(n,X,Y,W,H,G){const [c,r]=BMC_LAY[n];const s=Math.floor(Math.min((W-(c-1)*G)/c,(H-(r-1)*G)/r));const th=r*s+(r-1)*G,oy=Y+(H-th)/2;const out=[];let k=0;
 for(let y=0;y<r;y++){const inRow=Math.min(c,n-k);const ox=X+(W-(inRow*s+(inRow-1)*G))/2;for(let x=0;x<inRow;x++){out.push([ox+x*(s+G),oy+y*(s+G),s]);k++}}return out}
function bmCard(o){const X=60,Y=150,W=880,H=730,G=16;const toks=bmTokSort(o.toks||[]);const nN=o.nN||0,nT=toks.length,pics=o.pics||[];let body='';
 const mode=!nN?(nT?'bag':'empty'):(nT>=3&&nN<=2)?'mixed':'grid';
 if(mode==='empty'){body='<rect x="'+X+'" y="'+Y+'" width="'+W+'" height="'+H+'" rx="36" fill="none" stroke="#DCDCD5" stroke-width="4" stroke-dasharray="16 14"/><text x="500" y="530" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="700" font-size="46" fill="#9A9A92">Empty Binder</text>'}
 else if(mode==='grid'){const tile=nT>0;let slots=nN+(tile?1:0);const over=slots>9;if(over)slots=9;const R=bmSlots(slots,X,Y,W,H,G);
  R.forEach((p,i)=>{const last=i===R.length-1;
   if(over&&last){const m=nN-8+(tile?nT:0);body+=bmMoreBox(p[0],p[1],p[2],p[2],'+'+m,tile?'NFTs & tokens':'more NFTs')}
   else if(tile&&!over&&last){const box=[p[0],p[1],p[2],p[2]];body+='<rect x="'+box[0]+'" y="'+box[1]+'" width="'+box[2]+'" height="'+box[3]+'" rx="22" fill="#FFFFFF" stroke="#E8E8E2" stroke-width="2"/>';
     const show=toks.slice(0,nT>3?2:3),rows=show.length+(nT>3?1:0);const pad=p[2]*0.08,rh=(p[2]-pad*2-p[2]*0.1)/rows,top=p[1]+pad+p[2]*0.1;
     body+='<text x="'+(p[0]+pad)+'" y="'+(p[1]+pad+p[2]*0.05)+'" font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="'+Math.round(p[2]*0.055)+'" letter-spacing="3" fill="#8A6110">TOKENS</text>';
     show.forEach((t,j)=>{const cy=top+rh*j+rh/2,r=Math.min(rh*0.3,p[2]*0.08);const fs=Math.round(Math.min(rh*0.42,p[2]*(show.length===1?0.2:0.13)));body+=bmTokLogo(t,p[0]+pad+r,cy,r)+'<text x="'+(p[0]+pad+2*r+p[2]*0.05)+'" y="'+(cy+fs*0.1)+'" font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="'+fs+'" fill="#111">'+bmEsc(bmShort(t.num))+'</text><text x="'+(p[0]+pad+2*r+p[2]*0.05)+'" y="'+(cy+fs*0.1+fs*0.62)+'" font-family="Helvetica,Arial,sans-serif" font-weight="700" font-size="'+Math.round(fs*0.45)+'" fill="'+(t.v?'#55554F':'#9A9A92')+'">'+bmEsc(String(t.sym).slice(0,8))+(t.v?'<tspan fill="#8A6110"> ✓</tspan>':' · unverified')+'</text>'});
     if(nT>3)body+='<text x="'+(p[0]+pad)+'" y="'+(top+rh*2+rh*0.6)+'" font-family="Helvetica,Arial,sans-serif" font-weight="700" font-size="'+Math.round(p[2]*0.065)+'" fill="#55554F">+ '+(nT-2)+' more tokens</text>'}
   else body+=bmPic(pics[i],p[0],p[1],p[2],i)})}
 else{const top=mode==='mixed';let y0=Y;if(top){const ps=Math.min(nN,2),s=330;const ox=X+(W-(ps*s+(ps-1)*G))/2;for(let i=0;i<ps;i++)body+=bmPic(pics[i],ox+i*(s+G),Y,s,i);y0=Y+s+G}
  const rows=top?3:4,cap=rows*2,show=nT>cap?cap-1:nT;const bw=(W-G)/2,bh=(Y+H-y0-(rows-1)*G)/rows;
  for(let j=0;j<show;j++){const cx=X+(j%2)*(bw+G),cy=y0+Math.floor(j/2)*(bh+G);body+=bmTokBox(toks[j],cx,cy,bw,bh)}
  if(nT>cap){const j=cap-1;body+=bmMoreBox(X+(j%2)*(bw+G),y0+Math.floor(j/2)*(bh+G),bw,bh,'+'+(nT-show)+' more','')}}
 const chipT=o.chip||'',cw=chipT.length*17+44;
 let g='';if(o.gift){g='<rect x="470" y="0" width="60" height="1000" fill="#C2412D" opacity=".92"/><rect x="0" y="470" width="1000" height="60" fill="#C2412D" opacity=".0"/><g transform="translate(500 64)"><ellipse cx="-46" cy="0" rx="50" ry="28" fill="#C2412D" transform="rotate(-18)"/><ellipse cx="46" cy="0" rx="50" ry="28" fill="#C2412D" transform="rotate(18)"/><circle r="20" fill="#9E2F1F"/></g>'}
 const title=bmEsc(o.title||'BINDER');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000"><defs><linearGradient id="gd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7DC8A"/><stop offset=".45" stop-color="#E9B949"/><stop offset="1" stop-color="#B8862B"/></linearGradient></defs><rect width="1000" height="1000" fill="#F6F6F3"/>'
 +(o.gift?'<rect x="470" y="0" width="60" height="1000" fill="#C2412D"/>':'')
 +'<g transform="translate(60 58) scale(.62)"><rect x="6" y="6" width="88" height="88" rx="22" fill="#0B0907" stroke="url(#gd)" stroke-width="8"/><path d="M33 68 V38 L50 54 L67 38 V68" fill="none" stroke="url(#gd)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></g>'
 +'<text x="140" y="108" font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="'+(title.length>22?30:40)+'" letter-spacing="1" fill="#111">'+title+'</text>'
 +'<rect x="'+(940-cw)+'" y="70" width="'+cw+'" height="50" rx="25" fill="'+(o.chipDark===false?'#F2EEE2':'#111111')+'"/><text x="'+(940-cw/2)+'" y="103" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="20" letter-spacing="2" fill="'+(o.chipDark===false?'#8A6110':'#FFFFFF')+'">'+bmEsc(chipT)+'</text>'
 +body
 +(o.gift?'<g transform="translate(500 0)"><path d="M-30 0 L-30 40 L30 40 L30 0 Z" fill="#C2412D"/><ellipse cx="-58" cy="44" rx="56" ry="30" fill="#C2412D" transform="rotate(-20 -58 44)"/><ellipse cx="58" cy="44" rx="56" ry="30" fill="#C2412D" transform="rotate(20 58 44)"/><circle cx="0" cy="44" r="22" fill="#9E2F1F"/></g>':'')
 +'<text x="60" y="950" font-family="Helvetica,Arial,sans-serif" font-weight="600" font-size="28" fill="#55554F">'+bmEsc(o.foot||'')+'</text><text x="940" y="950" text-anchor="end" font-family="Helvetica,Arial,sans-serif" font-weight="600" font-size="26" fill="#6B6B64">'+bmEsc(o.footR||'momowallet.app')+'</text></svg>'}
if(typeof module!=='undefined')module.exports={bmCard,bmShort};
