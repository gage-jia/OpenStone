// Decorations are driven by live board state. No cached keyword values or game events.
const Pieces=(()=>{
 // The supplied illustrations include narrow paper margins. Frame the
 // *whole painting*, including its background, inside the oval aperture.
 // Numbers describe rectangular artwork bounds. No foreground extraction.
 const margins=/*BOUNDS*/{};
 function portrait(c,face=artOf(c)){
   const code=face.match(/Cards\/A([A-Za-z0-9_]+)\.webp/)?.[1];
   const box=margins[code];
   let crop='';
   if(box){
     const [l,t,r,b]=box,w=r-l-8,h=b-t-8;
     const height=Math.min(h,w/.753),width=.753*height;
     const x=Math.min(r-4-width,Math.max(l+4,255-width/2));
     const y=t+4+(h-height)*.26;
     crop=' style="--fit-x:'+(51200/width).toFixed(2)+'%;--fit-y:'+(51200/height).toFixed(2)+'%;--cx:'+(100*x/(512-width)).toFixed(2)+'%;--cy:'+(100*y/(512-height)).toFixed(2)+'%"';
   }
   return '<span class="portrait"'+crop+'>'+face+'<i class="lens"></i><i class="ovalFrame"></i></span>';
 }
 // Live keywords can change without changing the underlying printed card.
 // Walking Mountain's four attacks are an ability outside of the Windfury flag.
 const mega=(u,c=C(u.id))=>!u.silenced&&c?.code==='WW_382';
 const flags=[['frozen','冻结'],['stealth','潜行'],['elusive','扰魔'],['reborn','复生'],['lifesteal','吸血'],['poison','剧毒'],['spellPower','法强'],['silenced','沉默']];
 function describe(u){
   if(u.location)return u.cooldown?' 地标 冷却 '+u.cooldown:' 地标';
   if(u.building)return ' 建造 '+(u.parts?.length||0);
   if(u.dormant)return ' 休眠 '+(u.wakeTurns||'');
   return [u.immune||u.immuneUntilStart?' 免疫':'',u.guard?' 嘲讽':'',u.shield?' 圣盾':'',mega(u)?' 超级风怒':u.windfury?' 风怒':'',E.hasRattle(u)?' 亡语':'',...flags.map(([key,title])=>u[key]?' '+title:'')].join('');
 }
 function counter(what,n,style=''){
   const size=String(n).length;
   return '<i class="gem '+what+(size>=3?' tiny':size===2?' twin':'')+style+'"><b>'+n+'</b></i>';
 }
 function statsFor(u,weapon=false){
   const loc=u.location||u.type==='location';
   // Location cards have hp=0 in the catalogue. Deployed locations store remaining durability in hp.
   const hp=u.location?u.hp:loc||weapon?u.durability:u.hp;
   const base=u.id!=null?C(u.id):null;
   return '<span class="stats'+(loc?' wear':'')+'">'+
     (loc?'<i></i>':counter('edge',showStat(u.atk),u.atk>base?.atk?' higher':''))+
     counter(loc||weapon?'wearGem':'ruby',hp,!loc&&!weapon&&hp>=u.maxHp&&u.maxHp>base?.hp?' higher':'')+'</span>';
 }
 function veil(uid=0){
   const phase=Math.round(document.timeline.currentTime||0)+(uid%13)*173;
   return '<span class="elusiveVeil" aria-hidden="true" style="--mist-phase:-'+phase+'ms"><i></i></span>';
 }
 function body(c,u){
   const loc=u.location||c.type==='location',post=loc||u.building;
   let face=artOf(c);
   if(post){
     if(u.cooldown)face+='<span class="portcullis"><b>'+u.cooldown+'</b></span>';
     face+='<span class="stonePortal"></span>';
     if(u.building)face+='<span class="placeMark">建造 '+(u.parts?.length||0)+'</span>';
   }else{
     face=portrait(c,face);
     if(u.guard)face+='<span class="buckler"></span>';
     const seed=(Math.abs(u.uid??c.id)||1)%13;
     if(!u.dormant&&!u.frozen&&u.fresh&&!u.ready&&!u.haste&&!u.rush&&!u.cantAttack&&u.atk>0)
       face+='<span class="restMote" aria-hidden="true" style="--start:-'+seed*.17+'s"><i>Z</i><i>Z</i></span>';

     if(u.dormant)face+='<span class="placeMark">休眠 '+(u.wakeTurns||'')+'</span>';
     else{
       // Distinguish states at counter height, leaving the top of the
       // illustration unobstructed. Full names belong to the accessible label.
       if(u.elusive)face+=veil(u.uid);
       const icons=[];
       if(E.hasRattle(u))icons.push('bone');
       if(u.lifesteal)icons.push('drain');
       if(u.poison)icons.push('venom');
       if(u.silenced)icons.push('mute');
       if(!u.silenced&&!icons.length&&c.mechanics?.includes('TRIGGER_VISUAL'))icons.push('trigger');
       if(icons.length)face+='<span class="emblems" aria-hidden="true">'+icons.map(kind=>'<i class="'+kind+'"></i>').join('')+'</span>';
       if(u.reborn)face+='<span class="rebirth" aria-hidden="true"></span>';
       if(u.immune||u.immuneUntilStart)face+='<span class="immuneVeil" aria-hidden="true"></span>';
       const gale=mega(u,c),wind=u.windfury||gale;
       if(u.stealth||wind){
         // The board is rebuilt on selection. Stay on the same timeline
         // across redraws while giving identical neighbours different phases.
         const phase=' style="--phase:-'+(Math.round(document.timeline.currentTime||0)+seed*137)+'ms"';
         if(u.stealth)face+='<span class="smoke" aria-hidden="true"'+phase+'></span>';
         if(wind)face+='<span class="gust'+(gale?' gale':'')+'" aria-hidden="true"'+phase+'><i></i><i></i></span>';
       }
       if(u.spellPower&&!u.frozen)face+='<span class="arcaneLight" aria-hidden="true"></span>';
       if(u.frozen)face+='<span class="rime" aria-hidden="true"></span>';
     }
   }
   return face+statsFor(u)
 }
 // Compare the two committed states. Animating every redraw would close
 // the portcullis again on each tap, and would replay it on resume.
 function settle(el,prev,speed=1){
   if(!data.opt.motion||document.hidden||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
   const gate=el.querySelector('.portcullis'),was=prev.querySelector('.portcullis');
   if(el.classList.contains('place')&&!!was!==!!gate){
     const panel=gate||was.cloneNode(true);
     if(!gate)el.querySelector('.stonePortal')?.before(panel);
     const up={clipPath:'inset(0 0 92% 0)',opacity:0,transform:'translateY(-5%)'};
     const down={clipPath:'inset(0)',opacity:1,transform:'none'};
     const frames=gate?[up,{...down,offset:.68},{...down,transform:'translateY(-4%)',offset:.82},down]:[down,up];
     const anim=panel.animate(frames,{duration:(gate?360:290)*speed,easing:gate?'ease-in':'ease-out'});
     if(!gate)anim.onfinish=anim.oncancel=()=>panel.remove();
   }
   if(prev.classList.contains('stealth')&&!el.classList.contains('stealth')){
     const smoke=prev.querySelector('.smoke')?.cloneNode(true);
     if(smoke){
       el.appendChild(smoke);
       const fade=smoke.animate([{opacity:.82,transform:'none'},{opacity:0,transform:'translateY(-13%) scale(1.16)'}],
         {duration:220*speed,easing:'ease-out'});
       fade.onfinish=fade.oncancel=()=>smoke.remove();
     }
   }
   if(!prev.classList.contains('shield')&&el.classList.contains('shield')){
     const glint=document.createElement('i');
     glint.className='gildFlash';el.appendChild(glint);
     const anim=glint.animate([{opacity:0,transform:'scale(.71)'},{opacity:.93,transform:'scale(1.05)',offset:.42},
       {opacity:0,transform:'scale(1.15)'}],{duration:370*speed,easing:'ease-out'});
     anim.onfinish=anim.oncancel=()=>glint.remove()
   }
   pulseStats(el,prev,speed)
 }
 function pulseStats(el,prev,speed){
   for(const gem of el.querySelectorAll('.gem')){
     const key=gem.classList.contains('edge')?'.edge':'.ruby';
     const old=prev.querySelector('.gem'+key);
     if(old&&+old.textContent<+gem.textContent)
       gem.animate([{transform:'scale(.93)'},{transform:'scale(1.23)',filter:'brightness(1.35)',offset:.38},{transform:'scale(1)'}],
         {duration:318*speed,easing:'ease-out'})
   }
 }
 return {veil,body,describe,statsFor,settle,pulseStats,portrait}
})();
