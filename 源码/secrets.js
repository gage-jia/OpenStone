// JJC2 / JJC3. Only the public colour, base cost and class of an enemy
// Secret ever enter the renderer. No card-specific asset requests or ids.
const SecretUI=(()=>{
 const schools={
   法师:['mage',3,'#fc71ef'],猎人:['hunter',2,'#9cfe60'],
   圣骑士:['paladin',1,'#ffd951'],潜行者:['rogue',2,'#b9adce']
 };
 const family=job=>schools[job]||['neutral',null,'#ffe3a2'];
 const jobOf=c=>c?.jobs?.find(j=>schools[j])||'';
 const canMove=()=>data.opt.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.hidden;
 const selector='.battle .conditions .secret';
 function mark(id,n){
   const c=C(id),job=jobOf(c);
   return {cmd:'noop',label:n?'敌方'+job+'奥秘':'奥秘 '+c.name,kind:'secret '+family(job)[0],
     icon:'<span aria-hidden="true" class="sealEye" data-school="'+job+'"'+(n?'':' data-owned="'+id+'"')+'></span>'};
 }
 // Both the projectile and the marker use this same arc (quests first).
 function offset(i){
   const x=[0,-5.59,5.59,-9.66,9.66,-11.75,11.75],y=[0,2.36,2.36,6.76,6.76,12.25,12.25];
   return {x:x[i]||0,y:y[i]||0}
 }
 function landing(pl,w,h){
   const index=Number(!!pl.quest)+Number(!!pl.sideQuest)+(pl.secrets?.length||1)-1;
   const d=offset(index);
   return {x:w*.5+h*(d.x-.61)/100,y:h*((pl.side?6.2:76.67)+d.y)/100}
 }
 function ribbon(text){
   return [...text].map((ch,i)=>{
     const d=i-(text.length-1)/2;
     return '<span style="transform:translateY('+d*d*.073+'em) rotate('+5*d+'deg)">'+ch+'</span>'
   }).join('');
 }
 function hiddenCard(job){
   const [tone,cost]=family(job);
   return '<div class="veiledCard '+tone+'" role="img" aria-label="'+(cost?job+'奥秘，'+cost+'费':'未知奥秘')+'">'+
     '<div class="veilBoard"></div><div class="veilRays"></div>'+
     '<div class="veilBand">'+ribbon(cost?job+'奥秘':'未知奥秘')+'</div>'+
     '<div class="veilGem">'+(cost??'?')+'</div></div>'
 }
 // Generated secrets now use the same face as the one in the player's hand.
 function ownCard(c){
   if(printed(c))return '<div class="ownedSecret">'+face(c)+'</div>';
   return '<div class="ownedSecret madeSecret" aria-label="'+c.name+'">'+
     '<div class="mageImage">'+artOf(c)+'</div>'+
     '<div class="mageName">'+ribbon(c.name)+'</div><div class="mageText"><span>'+
     c.text.replace(/^奥秘：/,'<b>奥秘：</b>')+'</span></div>'+
     (c.code==='EX1_287'?'':'<div class="mageSchool">冰霜</div>')+'</div>'
 }
 function announce(job,speed){
   const rail=document.createElement('div');
   rail.className='secretRail';
   rail.innerHTML=hiddenCard(job);
   fx.append(rail);
   // The read copy remains at the rail without holding the action lock.
   const a=rail.animate([
     {opacity:0,transform:'scale(.7)',easing:'cubic-bezier(.1,.75,.2,1)'},
     {opacity:1,transform:'scale(1.015)',offset:.027},
     {transform:'scale(1)',offset:.046},
     {opacity:1,transform:'scale(1)',offset:.978,easing:'ease-in'},
     {opacity:0,transform:'scale(.77)'}
   ],{duration:2960*speed,fill:'both'});
   a.finished.then(()=>rail.remove(),()=>rail.remove());
 }
 function arrive(before,speed){
   for(const n of [0,1]){
     const markers=$$('.h'+n+' .conditions .secret');
     for(const el of markers.slice(before[n])){
       const p=locate(el),spark=document.createElement('div');
       spark.className='secretSet';
       spark.style.cssText='left:'+p.x+'px;top:'+p.y+'px;--spark:'+family(el.firstElementChild.dataset.school)[2];
       spark.innerHTML='<i></i><b></b>';fx.append(spark);
       el.animate([{transform:'scale(.42)'},{transform:'scale(1.16)',offset:.55},{transform:'scale(1)'}],
          {duration:245*speed,easing:'ease-out'});
       const a=spark.animate([
         {opacity:1,transform:'scale(.86) rotate(-20deg)'},
         {opacity:1,transform:'scale(1.12) rotate(6deg)',offset:.13},
         {opacity:.74,transform:'scale(.74) rotate(34deg)',offset:.38},
         {opacity:0,transform:'scale(.42) rotate(74deg)'}
       ],{duration:990*speed,fill:'both'});
       a.finished.then(()=>spark.remove(),()=>spark.remove());
     }
   }
 }
 // A quick tap must remain legible even after a touchend. A held read
 // follows the finger and retracts on release. The preview lives outside
 // main so an opponent's animation can rebuild the board beneath it.
 let reading=null,held=null;
 function retract(now=false){
   if(!reading)return;
   const {pane,timer,watch,fold}=reading;
   reading=null;clearTimeout(timer);watch.disconnect();
   if(now||!canMove()){pane.remove();return}
   const a=pane.animate([{transform:getComputedStyle(pane).transform,opacity:1},{transform:fold,opacity:0}],
     {duration:76,easing:'cubic-bezier(.48,0,.79,.48)',fill:'forwards'});
   a.finished.then(()=>pane.remove(),()=>pane.remove())
 }
 function show(el){
   if(!isMatch()||panels.length||drag||!el.isConnected)return;
   const n=el.closest('.h1')?1:0,button=el.querySelector('.sealEye');
   if(!button)return;
   const job=button.dataset.school,own=+button.dataset.owned;
   const state=run.s;
   if(!n&&(!state.p[0].secrets.includes(own)||!C(own)))return;
   retract(true);
   if(n){
     const rail=fx.querySelector('.secretRail');
     if(rail){
       const a=rail.animate([{opacity:1},{opacity:0}],{duration:75,fill:'both'});
       a.finished.then(()=>rail.remove(),()=>rail.remove())
     }
   }
   const pt=locate(el),x=shell.clientWidth*.5,y=shell.clientHeight*(n?.452:.395);
   const pane=document.createElement('div');
   pane.className='secretPeek '+(n?'upperSeal':'lowerSeal');
   pane.setAttribute('role','tooltip');pane.innerHTML=n?hiddenCard(job):ownCard(C(own));
   shell.append(pane);
   const fold='translate3d('+(pt.x-x)+'px,'+(pt.y-y)+'px,0) scale(.105)';
   if(canMove())pane.animate([
     {transform:fold,opacity:.32,easing:'cubic-bezier(.18,.54,.19,1)'},
     {transform:'scale(1.015)',opacity:1,offset:.78},
     {transform:'scale(1)',opacity:1}
   ],{duration:113,easing:'linear'});
   const watch=new MutationObserver(()=>{
     if(!isMatch()||run.s!==state||panels.length||!state.p[n].secrets.length||!n&&!state.p[0].secrets.includes(own))retract(true)
   });
   watch.observe(main,{childList:true});watch.observe(layer,{childList:true});
   reading={pane,watch,fold,el};
   return true
 }
 function timeout(){
   if(reading)reading.timer=setTimeout(()=>retract(),1480);
 }
 const end=()=>{held=null;retract(true)};
 window.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return;
   const el=e.target.closest(selector);
   if(!el){end();return}
   const toggle=reading?.el===el;
   end();
   if(!toggle&&show(el)){
     held={id:e.pointerId,time:performance.now(),x:e.clientX,y:e.clientY};
     S.unlock();
   }
 },true);
 window.addEventListener('pointermove',e=>{
   if(!held||e.pointerId!==held.id||Math.hypot(e.clientX-held.x,e.clientY-held.y)<11)return;
   const el=document.elementFromPoint(e.clientX,e.clientY)?.closest(selector);
   if(!el){retract();return}
   if(reading?.el!==el)show(el);
 },true);
 window.addEventListener('pointerup',e=>{
   if(!held||e.pointerId!==held.id)return;
   if(performance.now()-held.time>205)retract();else timeout();
   held=null;
 },true);
 window.addEventListener('click',e=>{
   const el=e.target.closest(selector);
   if(!el)return;
   e.stopImmediatePropagation();
   if(!e.detail&&!e.pointerType&&show(el))timeout();
 },true);
 window.addEventListener('pointercancel',end,true);
 window.addEventListener('blur',end);
 window.addEventListener('resize',end);
 document.addEventListener('visibilitychange',end);
 return {mark,offset,landing,jobOf,announce,arrive,hiddenCard,
   tone:job=>family(job)[0],tint:c=>family(jobOf(c))[2]};
})();
