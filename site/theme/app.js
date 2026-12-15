/* noir toggle + perks v1 */
(function(){var H=document.documentElement,L=null;try{L=localStorage}catch(e){}
 if(!L||L.momoLook!=='1')return;
 var SUN='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>',MOON='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.2A8 8 0 0 1 9.8 4a8 8 0 1 0 10.2 10.2z"/></svg>';
 var b=document.createElement('button');b.type='button';b.id='thT';b.className='pill';
 function set(d){H.classList.toggle('dk',d);try{L.momoTheme=d?'dark':'light'}catch(e){}b.innerHTML=d?SUN:MOON;b.title=d?'Switch to light mode':'Switch to dark mode';b.setAttribute('aria-label',b.title);var m=document.querySelector('meta[name="theme-color"]');if(m)m.content=d?'#09090B':'#F6F6F3'}
 b.onclick=function(){set(!H.classList.contains('dk'))};
 var who=document.getElementById('who');if(who)who.parentNode.insertBefore(b,who);set(H.classList.contains('dk'));
 function row(a,c){return '<div class="dpr"><span>'+a+'</span><b>'+c+'</b></div>'}
 var html='<summary>Dough and MoneyMomos perks</summary>'+
 '<details><summary>What is Dough?</summary><div class="dpb">Dough is the MoneyMomos reward points. It is not money. MoneyMomos earn it in the <a href="https://jail.moneymomos.com" target="_blank" rel="noopener">Jail</a>, every day:'+row('Thug','10 a day')+row('Gangster','20 a day')+row('Baller','30 a day')+row('Capo','40 a day')+row('El Jefe','100 a day')+'</div></details>'+
 '<details><summary>What you can burn Dough on</summary><div class="dpb">Burned Dough is gone for good. Each burn is one free signature, no gas.'+row('Spotlight your bound Binder on the Momo home page for 24 hours','500')+row('1 more Binder after your daily limit','50')+row('Cook a New Blood Thug (opening soon)','500')+row('Cook a New Blood Gangster','1,000')+row('Cook a New Blood Baller','1,500')+row('Cook a New Blood Capo','2,000')+row('Cook a New Blood El Jefe','5,000')+row('Make a proposal in The Council','5,000')+'</div></details>'+
 '<details><summary>Binders you can make each day</summary><div class="dpb">'+row('No MoneyMomo in your wallet','3')+row('At least one MoneyMomo','20')+row('An El Jefe or an Elite','No limit')+'</div></details>'+
 '<details><summary>Frames for your Binder</summary><div class="dpb">'+row('Clean, Lacquer, Steel','Free for everyone')+row('Deco, Jade, Royal, Rose, Ice, Ember','Hold 1 MoneyMomo')+row('Gold Binder','El Jefe inside')+row('Elite crown frame','Elites only')+'</div></details>'+
 '<details><summary>El Jefe perks</summary><div class="dpb"><b>No daily Binder limit.</b> Make as many as you want.<br><b>Gold Binder.</b> Put an El Jefe in a Binder and it turns Gold by itself. The buyer keeps the Gold frame while the El Jefe stays inside.<br><b>All 6 MoneyMomos frames.</b><br><b>100 Dough a day in the Jail</b>, the top rank rate.</div></details>'+
 '<details><summary>Elite perks</summary><div class="dpb"><b>No daily Binder limit.</b><br><b>Elite crown frame.</b> Only Elites can use it.<br><b>Gold Binder frame</b> on any Binder, even with no El Jefe inside.<br><b>All 6 MoneyMomos frames.</b></div></details>';
 function mk(id){var d=document.createElement('details');d.className='dpx';d.id=id;d.innerHTML=html;return d}
 try{var vh=document.getElementById('vHome');if(vh&&!document.getElementById('dpxH'))vh.appendChild(mk('dpxH'))}catch(e){}
 function bn(){try{var bx=document.getElementById('bnBox');if(bx&&!document.getElementById('dpxB'))bx.parentNode.insertBefore(mk('dpxB'),bx)}catch(e){}}
 bn();if(typeof show==='function'){var _s=show;show=function(){var r=_s.apply(this,arguments);setTimeout(bn,50);return r}}
})();
