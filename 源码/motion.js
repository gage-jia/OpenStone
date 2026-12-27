// One legal action is committed to the rules and storage before it is
// presented. Coordinates and animation handles stay outside the save file.
const Motion=(()=>{
 // Scale only the action that needs reading time. Input, drawing the
 // next hand, choices and the opponent keep their own clocks.
 const classic=Object.freeze({spell:1.43,unit:1.34,summon:1.30,cry:1.48,attack:1.16,return:1.16,spellBreak:198,shards:388,slide:245});
 const normal=Object.freeze({spell:1.43,unit:1.78,summon:1.67,cry:1.66,attack:1.86,return:1.82,spellBreak:254,shards:675,slide:340});
 let pace=normal;
 function setPreviewPace(mode){
   if(typeof trialStorage!=='undefined'&&!busy)pace=mode==='classic'?classic:normal
 }
 // Board dimensions are captured before the first mutation. Querying
 // clientHeight after each spark/fragment otherwise forces a sync layout.
 const H=()=>playing?.height||shell.clientHeight,W=()=>playing?.width||shell.clientWidth;
 const center=(x=.5,y=.5)=>({x:W()*x,y:H()*y});
 const mul=(v,k)=>Math.max(1,Math.round(v*k));
 const frame=(pt,scale=1,deg=0,flip=0)=>
  'translate3d('+pt.x+'px,'+pt.y+'px,0) translate(-50%,-50%) perspective(800px) rotate('+deg+'deg) rotateY('+flip+'deg) scale('+scale+')';
 const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const motion=()=>data.opt.motion&&!reduced.matches&&!document.hidden;
 const glide='cubic-bezier(.24,.02,.18,1)',spring='cubic-bezier(.19,.88,.29,1.08)';
 const smooth=t=>t*t*(3-2*t);
 const curve=(a,b,t,dx=0,dy=0)=>{
   const w=4*t*(1-t);
   return {x:a.x+(b.x-a.x)*t+dx*w,y:a.y+(b.y-a.y)*t+dy*w};
 };
 // Sample one continuous path into compositor keyframes. No DOM measurements
 // take place during flight, including the instant the card turns edge-on.
 function path(steps,at){
   return Array.from({length:steps+1},(_,i)=>({...at(i/steps),offset:i/steps}));
 }
 let last=null,playing=null;
 // While an effect is visible, the game has already committed its result.
 // Only a surviving hand slot or board UID can be picked up in that gap.
 function early(s,el){
   const k=playing;
   if(!k||k.s!==s||k.n||s.active||s.choice||s.phase!=='battle'||s===last||
      !['attack','play','skill'].includes(k.a.type))return null;
   if(el.classList.contains('handcard')){
     if(el===k.srcEl||el.classList.contains('incoming')||el.classList.contains('handGone'))return null;
     const i=+el.dataset.a.split(':')[1],slot=k.hands[0]()?.indexOf(i)??-1;
     if(slot<0||s.p[0].hand[slot]!==+el.dataset.id)return null;
     return {slot,id:+el.dataset.id}
   }
   const uid=+el.dataset.uid;
   if(el.matches('.unit.can,.hero.can')&&k.a.from!==uid&&E.entity(s,uid)?.side===0)
     return {uid};
   return null
 }
 function node(cls,html=''){
   const el=document.createElement('div');el.className='mv-'+cls;
   if(html)el.innerHTML=html;
   fx.appendChild(el);return el;
 }
 function anim(el,keys,ms,delay=0,easing='cubic-bezier(.2,.69,.23,1)',remove=false){
   const a=el.animate(keys,{duration:ms,delay,easing,fill:'both'});
   if(remove)a.finished.then(()=>el.remove(),()=>el.remove());
   return a;
 }
 function temp(el,keys,ms,delay=0,easing){return anim(el,keys,ms,delay,easing,true)}
 // Use actual contact and landing frames rather than a second JS clock.
 async function landed(a){
   if(!a)return;
   const finish=()=>{if(document.hidden&&a.playState==='running')a.finish()};
   document.addEventListener('visibilitychange',finish);
   try{finish();await a.finished}catch{/* the visible scene changed */}
   finally{document.removeEventListener('visibilitychange',finish)}
 }
 // Hand the motion to another layer while preserving the full animation.
 // Count from the compositor's start. Finishing on hide or cancellation
 // releases the cue even when the browser has suspended timers.
 function beat(animation,ms,done){
   const cue=animation.ready.then(()=>wait(Math.max(0,ms-(animation.currentTime||0))),()=>{});
   return Promise.race([done,cue])
 }
 function cue(t,fn){
   if(!t)return fn();
   setTimeout(()=>{if(motion()&&isMatch())fn()},t)
 }
 // Only prime already committed local faces. Leave the opponent's hidden
 // cards alone, and let the game proceed if a texture is unavailable.
 function prepareArrivals(events){
   const faces=[],seen=new Set();
   for(const e of events){
     if(e.side!==0||e.id==null||e.type!=='draw'&&e.type!=='gain')continue;
     const card=C(e.id);
     if(!card||!printed(card))continue;
     const url=fullFaceURL(card);
     if(seen.has(url))continue;
     seen.add(url);
     const img=new Image();
     img.decoding='async';
     img.src=url;
     img.decode?.().catch(()=>{});
     faces.push(img);
     if(faces.length===3)break;
   }
   return faces
 }
 function cardEl(id,back=false,mine=false){
   if(back||!C(id))return node('back'+(mine?' mine':''),rose());
   const c=C(id);
   return node('card',printed(c)?handFace(c)+(c.payload||c.aLevel||c.bLevel||c.handUpgrade?ActiveText.face(run?.s,run?.s?.p[0],c):''):
    '<div class="mv-proxy">'+artOf(c)+'<strong>'+c.name+'</strong><small>'+prose(c)+'</small>'+(c.type==='unit'?stats(c):'')+'</div>');
 }
 function pop(pt,tint='#ff9c2e',speed=1,strength=1,delay=0){
   if(!pt||!motion())return;
   const r=node('ring');r.style.setProperty('--glint',tint);
   temp(r,[{transform:frame(pt,.16),opacity:0},{opacity:.96,offset:.16},
    {transform:frame(pt,1.2*strength),opacity:0}],mul(315,speed),delay);
   const n=Math.round(strength*(fx.childElementCount>48?3:8)),height=H();
   for(let i=0;i<n;i++){
     const a=i*2.399,r=height*(.07+.078*(i%4)/3)*strength;
     const x=Math.cos(a)*r,y=Math.sin(a)*r;
     const g=node('spark');g.style.setProperty('--glint',tint);
     temp(g,[{transform:frame(pt,.44,i*19),opacity:0},{opacity:1,offset:.1},
       {transform:frame({x:pt.x+x*.7,y:pt.y+y*.8},1.14,i*19+90),opacity:1,offset:.51},
       {transform:frame({x:pt.x+x,y:pt.y+y+height*.051},.16,i*19+155),opacity:0}],mul(320+i%4*39,speed),delay,'ease-out');
   }
 }
 function flare(pt,speed=1){
   const w=node('wisp');
   temp(w,[{transform:frame(pt,.21),opacity:0},{opacity:1,offset:.24},{transform:frame(pt,1.25),opacity:0}],mul(320,speed));
 }
 // A following wind-up can start while a simple hit is springing back.
 // Sample the resting slot, never the last midair transform, for that hit.
 const returning=new WeakMap();
 function mark(el,root){
   if(!el)return null;
   const tail=returning.get(el);
   if(tail)return tail.origin;
   const r=el.getBoundingClientRect();root??=shell.getBoundingClientRect();
   return {x:r.left+r.width/2-root.left,y:r.top+r.height/2-root.top,w:r.width,h:r.height};
 }
 // getBoundingClientRect includes rotation. Keep the natural size separate
 // so the last frame fits both the exposed strip and the art beneath it.
 function handPose(el,n,root){
   if(!el)return;
   const live=!n&&HandUI.fanMotion.sample(el,root);
   if(live)return {...live,height:live.h,card:C(+el.dataset.id)};
   const face=n?el:el.querySelector('.handStock,.face,.art')||el;
   const roll=parseFloat(el.style.getPropertyValue(n?'--a':'--angle'))||0;
   return {...mark(face,root),angle:n?-roll:roll,
     height:face.offsetHeight,card:n?null:C(+el.dataset.id)};
 }
 const hand=(n)=>n?$$('.backs i'):$$('.battle .handcard');
 function capture(a,s){
   last=playing=null;
   const n=s.choice?.side??s.active,p=s.p[n],old=new Map(),root=shell.getBoundingClientRect();
   for(const el of $$('main [data-uid]'))old.set(+el.dataset.uid,{el,...mark(el,root)});
   const c=['play','trade','forge','prepare'].includes(a.type)?C(p.hand[a.index]):null;
   // Evaluate gated effects while this exact card is still in hand.
   // A passive bonus mentioning battlecries never qualifies on its own.
   const cryReady=a.type==='play'&&(c?.code==='WW_0700'?E.handHighlight(s,p,a.index):c?.type==='unit'&&
     (c.mechanics?.includes('BATTLECRY')||c.text?.includes('战吼：'))&&
     (!/战吼：(?:在本局对战中，)?如果/.test(c.text||'')||E.handHighlight(s,p,a.index)));
   // Some battlecries assign stats directly, without a damage or buff event.
   const recipient=cryReady&&a.target>=2&&E.entity(s,a.target);
   const cryStats=recipient&&{atk:recipient.atk,hp:recipient.hp,maxHp:recipient.maxHp};
   const hidden=n&&(c?.secret||a.type==='forge'||a.type==='prepare'||a.type==='trade');
   const srcEl=c?hand(n)[a.index]:null;
   const held=c&&!n?HandUI.origin():null;
   const {surface,...pose}=held||{};
   const area=held?pose:null;
   const from=area||handPose(srcEl,n,root)||mark(
     a.type==='skill'?$('.h'+n+' .skill'):a.type==='blood'?$('.h'+n+' .bloodPower'):a.type==='choose'?$('.workCentre')||$('.discover [data-a="discover:'+a.index+'"]')||getUnit(s.choice?.actor):getUnit(a.from??a.uid??n)
   )||center(n?.27:.76,n?.06:.88);
   return {a,s,n,c,cryReady,cryStats,hidden,old,from,srcEl,surface,hands:s.p.map(E.traceHand),width:root.width,height:root.height,beforeFX:ExpMotion.before(a,s),skill:E.skillFor(p),weapon:p.weapon&&{...p.weapon},
     at:uid=>old.get(uid),to:old.get(a.target)||null,speed:n?rivalTiming.durationScale:1,
     positions:s.p.map(v=>v.board.map(u=>u.uid))};
 }
 // Anchor the two reading positions to the table height. The outer rails
 // remain in the same place in a wider or more compact landscape window.
 function readingPoint(left){
   const margin=H()*(left?.241:.184);
   return {x:W()*.5+(left?-1:1)*Math.min(H()*(left?.54:.49),Math.max(0,W()*.5-margin)),y:H()*(left?.519:.604)};
 }
 // Attacks may finish before a draw reaches the hand. Bind its hidden
 // destination to the matching slot on the new board until actual landing.
 const arrivals=new Set();
 function landedCard(j){
   if(!arrivals.delete(j))return;
   if(j.route)j.el.removeEventListener('fanchange',j.route);
   j.el.classList.remove('incoming');j.el.style.visibility='';
 }
 function rebindDraws(s){
   if(!arrivals.size)return;
   const hands=[hand(0),hand(1)];
   for(const j of arrivals){
     if(j.s!==s){landedCard(j);continue}
     if(j.el.isConnected)continue;
     const el=hands[j.n][j.slot];
     if(!el||(!j.n&&el.dataset.id!==j.el.dataset.id)){landedCard(j);continue}
     if(j.route)j.el.removeEventListener('fanchange',j.route);
     j.el=el;el.style.visibility='hidden';
     if(!j.n)el.classList.add('incoming');
     if(j.route){el.addEventListener('fanchange',j.route);j.route()}
   }
 }
 // Preserve the individual landing angle as well as the expanded hand size.
 // The final hand slots are reserved before the first composited frame.
 async function draws(events,speed=1,includeGains=false,source=null,lead=0,origins=null,action=null){
   if(!motion()||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
   const list=events.filter(e=>!e.loss&&['draw','burn'].includes(e.type)||includeGains&&e.type==='gain');
   if(!list.length)return;
   const hands=[hand(0),hand(1)],ix=hands.map(a=>a.length);
   const jobs=list.map(e=>({e})).reverse();
   for(const j of jobs){
     const {side,type,cast}=j.e;
     if(type!=='burn'&&!cast&&ix[side]>0){
       const slots=origins?.[side]();
       const k=slots?slots.indexOf(j.e):--ix[side];
       if(k<0||!hands[side][k])continue;
       j.el=hands[side][k];j.el.style.visibility='hidden';
       if(!side)j.el.classList.add('incoming');
     }
   }
   const total=list.length,many=total>2,height=H();
   const pacing=Math.min(1,Math.max(.63,6/total));
   const decks=[0,1].map(n=>$('.battle .h'+n+' .pile'));
   const piles=decks.map((el,n)=>locate(el)||center(.84,n?.32:.68));
   const flights=jobs.reverse().map(({e,el},index)=>{
     const n=e.side,gain=e.type==='gain',burn=e.type==='burn',open=!n||burn||e.cast;
     const start=action?.deckFX?.reveals.get(e)||(gain?(action?.at?.(e.returnedUid)||source||center(.5,n?.3:.63)):piles[n]);
     const end=handPose(el,n)||center(n?.27:.76,n?.04:.9);
     // One prominent read at the right rail. On long draws let the next
     // leaf exit the pack as the first one descends, one slot at a time.
     const lane=total>1?(index%2?1:-1):0;
     const stand=readingPoint(n===1);
     stand.x+=lane*height*(many?.046:.026);
     const scale=(n?1.15:.91)*(many?.92:1);
     const selected=gain&&!n&&total===1&&source?.selected&&el;
     const t=mul(selected?706:open?many?1060:burn||e.cast?1120:gain?1070:total===2?1540:1690:865,speed*pacing);
     return {e,el,n,gain,burn,open,start,end,stand,scale,t,lane,selected};
   });
   // Leave enough time to see each face. Starts overlap the previous card's
   // descent so large draws no longer lock the board for one full turn per card.
   let delay=lead;
   const done=[];
   try{
     for(const j of flights){
       const {e,el,n,gain,burn,open,start,end,stand,scale,t,lane,selected}=j;
       if(el){j.s=run.s;j.slot=hands[n].indexOf(el);arrivals.add(j)}
       const angle=end.angle||0;
       const {reach,pitch}=Opener.approach(angle,hands[n].length);
       const fit=h=>Math.min(1.06,(h||height*.24)/(height*.53)),dest=fit(end.height);
       let travel;
       cue(delay,()=>S.fx('draw'));
       if(!gain&&decks[n]){
         StageSupport.lift(action,e,start,delay,t);
         // Only the cover moves. The new deck count was committed already.
         decks[n].animate([{translate:'0 0',easing:'ease-in-out'},
           {translate:'.87cqh -.5cqh',offset:.3,easing:'ease-in-out'},
           {translate:'-.12cqh .06cqh',offset:.72,easing:'ease-in-out'},{translate:'0 0'}],
           {delay,duration:Math.min(246*speed,t*.47)});
         if(!n)wake(start,'#ffdf9d',.31,Math.min(t*.25,332*speed),delay);
       }
       if(!open){
         const back=cardEl(null,true);
         // The unseen side leaves the upper deck edge-on, banks left
         // and levels off into the reserved slot without creating a face.
         travel=temp(back,path(30,x=>{
           const u=smooth(Math.min(1,Math.max(0,(x-.15)/.85)));
           const rise=Math.sin(u*Math.PI),open=smooth(Math.min(1,x/.4));
           const pt=curve(start,end,u,height*.077,-height*.044);
           pt.x+=height*.034*Math.sin(Math.PI*open);
           return {opacity:Math.min(1,x*9),transform:frame(pt,.336+(dest-.336)*u+.093*rise,
             angle*u-26*rise,69*(1-open)+11*rise)};
         }),t,delay,'linear');
       }else{
         // The back and face meet edge-on with identical angular velocity.
         // One smooth rotation avoids a stall at 90° or a reverse flip at rest.
         const reveal=selected?.49:gain?.35:.37,turnTime=reveal*.85,edge=.375;
         const halfway=gain?0:turnTime*edge,rank=C(e.id)?.rarity||0;
         const tint=burn?'#ff611d':e.cast?'#ac74ff':['#ffc67a','#53c8ff','#dd89ff','#ff981d'][rank];
         const out=burn||e.cast ? .64 : many||gain ? .665 : .714;
         const bank=n?-1:1,goal=p=>({x:p.x,y:p.y,angle:p.angle||0,size:fit(p.height)});
         let target=goal(end),redirect;
         const landing=x=>{
           if(!redirect)return target;
           const {at,from}=redirect,u=smooth(Math.max(0,(x-at)/(1-at)));
           return {...mix(from,target,u),angle:from.angle+(target.angle-from.angle)*u,
             size:from.size+(target.size-from.size)*u};
         };
         const pose=x=>{
           if(x<reveal){
             const u=x/reveal,q=smooth(u),arc=Math.sin(q*Math.PI);
             // An outward pull clears the stack before the inward glide.
             // A gain enters from its source instead of taking the deck path.
             const pt=curve(start,stand,q,bank*height*(gain?.025:.04),-height*(gain?.06:.035));
             if(!gain)pt.x+=bank*height*.89*u*(1-u)**3;
             const flip=gain?0:90*(1-smooth(Math.min(1,x/turnTime)))/(1-smooth(edge));
             const lift=1-(1-u)**3*(1+3*u);
             const initial=selected?start.h/(height*.53):gain?.09:.335;
             const size=initial+(scale-initial)*lift+.026*arc;
             return frame(pt,size,bank*(gain?-6:-19)*arc,flip)+' rotateX('+(-10*arc)+'deg)';
           }
           const read=smooth(Math.min(1,(x-reveal)/(out-reveal)));
           const high={x:stand.x-bank*height*.012*read,y:stand.y-height*.009*read};
           if(x<=out)return frame(high,scale)+' rotateX(0deg)';
           const phase=(x-out)/(1-out);
           if(burn)return frame(high,scale);
           if(e.cast)return frame(high,scale*(1+.075*Math.sin(phase*Math.PI)-.46*phase**3),-8*phase**2);
           // Peak speed in the first third; feather the last few pixels.
           const drop=1-(1-phase)**3*(1+3*phase),bow=Math.sin(drop*Math.PI);
           const settle=Math.sin(Math.PI*Math.max(0,(phase-.56)/.44))**2;
           const slot=landing(x);
           const pt=curve(high,slot,drop,height*(bank*reach*.55-lane*.024),-height*.037);
           pt.y+=height*.011*settle;
           return frame(pt,scale+(slot.size-scale)*drop-.013*settle,
             slot.angle*drop+bank*5*bow+.94*settle,-7*bow)+' rotateX('+pitch*.66*bow+'deg)';
         };
         if(!gain){
           const back=cardEl(null,true,!n);
           temp(back,path(8,q=>({opacity:Math.min(1,q*5),transform:pose(q*halfway)+' rotateY(180deg)'})),t*halfway,delay,'linear');
         }
         const faceEl=cardEl(e.id);
         if(!n)carryPrice(faceEl,el);
         polish(faceEl,tint,t*.258,delay+t*.209);
         if(burn||e.cast||rank===3)wake(stand,tint,scale*.83,t*.29,delay+t*.208,rank===3);
         const flightFrames=()=>path(redirect?16:48,q=>{
           const first=redirect?.at??halfway,x=first+q*(1-first),fade=smooth(Math.max(0,(x-out)/(1-out)));
           const key={transform:pose(x),opacity:selected?1:gain?Math.min(1,x*8):Math.min(1,(x-halfway)*100)};
           if(burn){
             const y=103-107*fade;
             key.clipPath='polygon(0 0,100% 0,'+[1,-3,1,3,-2,0,-3,2,0].map((dy,i)=>(100-i*12.5)+'% '+(y+dy)+'%').join(',')+')';
             key.opacity*=Math.min(1,(1-fade)*5);
           }else if(e.cast){
             key.opacity*=1-fade**1.5;
             key.filter='brightness('+(1+2.5*fade)+') saturate('+(1+.84*fade)+')';
           }
           return key
         });
         travel=temp(faceEl,flightFrames(),t*(1-halfway),delay+t*halfway,'linear');
         if(!n&&el&&!burn&&!e.cast){
           // If the fan opens during descent, bend the remaining path from
           // its current pose. Replacing the endpoint alone teleports it.
           j.route=()=>{
             const next=handPose(j.el,0),effect=travel.effect;
             if(!next||!effect?.setKeyframes||travel.playState==='finished')return;
             if(next.x===target.x&&next.y===target.y&&next.angle===target.angle&&fit(next.height)===target.size)return;
             const first=redirect?.at??halfway,q=effect.getComputedTiming().progress||0;
             const at=first+q*(1-first);
             if(at>out&&at<1&&effect.updateTiming){
               redirect={at,from:landing(at)};
               effect.updateTiming({delay:travel.currentTime,duration:Math.max(185*speed,t*(1-at))});
             }
             target=goal(next);
             effect.setKeyframes(flightFrames());
           };
           el.addEventListener('fanchange',j.route);
         }
         if(burn||e.cast){
           pop(stand,tint,speed,many?.57:.91,delay+t*.64);
           if(burn)scorch(stand,scale,height,t*.36,delay+t*.64,many);
           else cue(delay+t*.64,()=>S.fx('spell'));
         }
       }
       j.travel=travel;
       done.push(landed(travel).then(()=>landedCard(j)));
       delay+=Math.round(t*(open?(many?.56:.65):.48));
     }
     await Promise.all(done);
   }finally{for(const j of flights)landedCard(j)}
 }
 // The displayed fee is already computed for this card in the real hand.
 // Carry an existing cost change rather than guessing it from catalogue data.
 function carryPrice(sheet,slot){
   const live=slot?.querySelector('.handStock>.liveRules');
   if(live){sheet.querySelector('.liveRules')?.remove();sheet.append(live.cloneNode(true))}
   const fee=slot?.querySelector('.handStock>.mana');
   if(fee&&sheet.querySelector('.face'))sheet.append(fee.cloneNode(true));
 }
 // The travelling specular stripe is clipped to the card's opaque artwork.
 // Dealt faces are the only source of rarity tints; private backs stay plain.
 function polish(el,tint,duration,delay=0){
   const glass=document.createElement('span'),line=document.createElement('i');
   glass.className='cardGlass';glass.setAttribute('aria-hidden','true');
   glass.style.setProperty('--glint',tint);
   const src=el.querySelector('img.face')?.getAttribute('src')||el.querySelector('.face .basePrint')?.getAttribute('href');
   if(location.protocol==='file:')glass.classList.add('localGloss');
   else if(src)glass.style.setProperty('--picture','url("'+src+'")');
   glass.append(line);el.append(glass);
   anim(line,[{opacity:0,transform:'translate3d(-64%,0,0)'},{opacity:1,offset:.28},
     {opacity:.52,offset:.73},{opacity:0,transform:'translate3d(64%,0,0)'}],duration,delay,'linear');
 }
 function wake(pt,tint,scale,duration,delay,legend=false){
   if(fx.childElementCount>48)return;
   const glint=node('cardLight');
   glint.style.setProperty('--glint',tint);
   temp(glint,[{opacity:0,transform:frame(pt,scale*.51,-12)},
     {opacity:legend?.92:.66,transform:frame(pt,scale*1.03),offset:.32},
     {opacity:0,transform:frame(pt,scale*1.16,8)}],duration,delay,'ease-out');
   if(legend){
     const rays=node('cardHalo');rays.style.setProperty('--glint',tint);
     temp(rays,[{opacity:0,transform:frame(pt,scale*.74,-12)},
       {opacity:.7,offset:.35},{opacity:0,transform:frame(pt,scale*1.12,11)}],duration,delay);
   }
 }
 // The ignition line tracks the upward, torn edge of the disappearing leaf.
 function scorch(pt,z,h,duration,delay,many){
   const y=pt.y-h*.012,span=h*z*.53;
   const burn=node('charLine');
   temp(burn,path(14,x=>{
     const pos={x:pt.x,y:y+span*(.52-1.04*smooth(x))};
     return {opacity:Math.min(1,x*7,(1-x)*8),transform:frame(pos,z*(.87+.16*Math.sin(x*Math.PI)))};
   }),duration,delay,'linear');
   if(fx.childElementCount>54)return;
   for(let i=0;i<(many?4:10);i++){
     const u=i/(many?4:10),offset=((i*7)%11-5)*.043;
     const from={x:pt.x+span*offset,y:y+span*(.36-.72*smooth(u))};
     const ember=node('cardAsh');
     temp(ember,path(6,x=>({
       opacity:Math.min(1,x*7,2.6*(1-x)),
       transform:frame({x:from.x+span*x*(offset*.55+.09*Math.sin(i+x*2.1)),
         y:from.y-span*(.42+.15*(i%3))*(1-(1-x)**2)},
         .37+.79*(1-x),i*74+x*163)
     })),duration*(.87+.2*(i%3)),delay+duration*(u*.74+.14),'linear');
   }
 }
 // The opponent's public reading copy lives at the left rail independently
 // of the physical card on the table. It never owns input or delays an act.
 function revealPlay(k){
   const {n,c,a,skill,hidden,speed}=k;
   if(!n||hidden||!motion()||a.type!=='play'&&a.type!=='skill')return;
   const power=a.type==='skill';
   if(!power&&(!c||c.secret))return;
   const pt=readingPoint(true);
   const leftmost=Math.min(k.to?.x??Infinity,...[...k.old.values()].filter(v=>v.el?.classList.contains('unit')).map(v=>v.x));
   const close=leftmost<pt.x+H()*.258;
   const scale=power?1:close?1.11:1.3;
   if(close)pt.x=Math.max(H()*.185,Math.min(pt.x,leftmost-H()*.298));
   let el;
   if(power){
     const picture=powerIcon(skill);
     el=node('powerRead','<div class="readMedal">'+picture+'</div><b class="readFee">'+skill.cost+
       '</b><strong>'+skill.name+'</strong><span class="readRule">'+(skill.text||'')+'</span>');
   }else el=cardEl(c.id);
   el.classList.add('readCopy');
   el.setAttribute('aria-hidden','true');
   const duration=mul(power?2990:c.type==='spell'?3150:2840,speed);
   const start={x:pt.x+H()*.073,y:pt.y-H()*.019};
   temp(el,[
     {transform:frame(start,scale*.81,-2),opacity:0,easing:'cubic-bezier(.12,.7,.21,1)'},
     {transform:frame(pt,scale*1.016),opacity:1,offset:.094,easing:'ease-out'},
     {transform:frame(pt,scale),opacity:1,offset:.164},
     {transform:frame(pt,scale),opacity:1,offset:.911,easing:'ease-in'},
     {transform:frame({x:pt.x-H()*.113,y:pt.y},scale*.91,-2),opacity:0}
   ],duration,0,'linear');
 }
 // A read, a long cast or a battlecry can keep the current board alive
 // for seconds. Close just the vacated slot, without previewing future draws.
 function closePlayedSlot(k){
   const {n,srcEl:src,a}=k;
   if(playing!==k||last||!src.isConnected)return;
   const slots=k.hands[n](),row=src.parentElement;
   if(!slots||row.childElementCount<2)return;
   const kept=slots.filter(Number.isInteger);
   if(kept.length!==row.childElementCount-1||kept.some((v,i)=>v!==(i<a.index?i:i+1)))return;
   if(!n){HandUI.closeSlot(src);return}
   // Retain the hidden node for traceHand. Use only the number of backs,
   // never the identity of an opponent's remaining or incoming cards.
   const cards=Array.from(row.children).filter(el=>el!==src);
   const root=shell.getBoundingClientRect(),old=cards.map(el=>handPose(el,1,root));
   src.style.display='none';
   row.style.setProperty('--cards',cards.length);
   if(!a.index)cards[0].style.marginLeft='0';
   cards.forEach((el,i)=>el.style.setProperty('--a',backAngle(i,cards.length)+'deg'));
   const next=cards.map(el=>handPose(el,1,root));
   cards.forEach((el,i)=>{
     const b=old[i],p=next[i];
     const at=(x,y,r)=>'translateY(var(--fall,0px)) translate3d('+x+'px,'+y+'px,0) rotate('+r+'deg)';
     el.animate([{transform:at(b.x-p.x,b.y-p.y,b.angle)},{transform:at(0,0,p.angle)}],
       {duration:mul(300,k.speed),easing:'cubic-bezier(.3,.15,.26,1)'});
   })
 }
 async function lift(k){
   const {a,c,n,speed,hidden,from,srcEl}=k;
   if(!c)return;
   if(srcEl)srcEl.style.visibility='hidden';
   if(srcEl&&a.type==='play'&&k.s.phase==='battle'){
     // Leave the release frame to the lifted surface and its aiming line.
     cue(mul(64,speed),()=>closePlayedSlot(k));
   }
   const bank=a.type==='trade'||a.type==='forge'||a.type==='prepare',board=c.type==='unit'||c.type==='location';
   // Continue the finger pose using the same point, dimensions and angle.
   // The row is measured after the placeholder has been installed in deploy.
   // A lifted printed face already has its decoded art, mana and any live
   // text. Keep that particular face mounted across the release boundary.
   const reuse=!n&&k.surface?.isConnected&&printed(c)&&k.surface.querySelector('.face');
   const el=k.card=reuse?k.surface:cardEl(c.id,!!n);
   if(reuse){
     el.className='mv-card carriedCard';
     el.removeAttribute('style');
   }else if(!n)carryPrice(el,srcEl);
   const height=H(),angle=from.angle||0;
   const initial=Math.min(1.38,(from.height||from.h||height*.22)/(height*.53));
   k.scale=initial;
   el.style.transform=frame(from,initial,angle,from.yaw||0);
   if(board&&!bank&&k.events.some(e=>e.type==='summon'&&e.side===n&&E.sameCard(e.id,c.id)))return;
   const dropped=!n&&from.y<height*.815;
   const concealed=n&&a.type==='play'&&c.secret;
   const dest=concealed?{x:from.x+(W()*.32-from.x)*.48,y:height*.208}:bank?locate($('.battle .h'+n+' .pile'))||center(.84,n?.32:.67):
     c.type==='weapon'?center(.396,n?.19:.817):n?center(.477,.19):
     dropped?{x:from.x,y:Math.min(from.y,height*.66)}:center(.48,.61);
   const scale=bank?.34:n?.51:board?.83:.67;
   const casting=c.type==='spell'&&!bank&&!n;
   const timed=casting&&!k.countered&&!k.deferredPlay&&CardStage.get(k,c);
   const duration=timed?Math.min(212,118+Math.hypot(from.x-dest.x,from.y-dest.y)/height*202):
     mul(concealed?234:n?502:dropped?(bank?150:casting?151:132):243,speed);
   if(!hidden&&!bank&&!n)polish(el,'#b9eaff',duration*1.16,duration*.09);
   k.from=dest;k.scale=scale;
   await landed(anim(el,path(timed?36:22,t=>{
     const u=casting?smooth(t):1-(1-t)**2*(1+.91*t),arc=Math.sin(Math.PI*u);
     const pt=curve(from,dest,u,(n?-1:1)*height*(dropped?.011:.041),-height*(dropped?.013:.045));
     const size=initial+(scale-initial)*u+arc*(bank?.025:dropped?.009:.04);
     return {transform:frame(pt,size,angle*(1-u)+(n?-6:casting?1.6:4)*arc,(casting?-4:-8)*arc+(from.yaw||0)*(1-u))};
   }),duration,0,'linear'));
   if(concealed)SecretUI.announce(SecretUI.jobOf(c),speed);
   if(bank){
     if(a.type==='forge'){
       if(!hidden&&c?.code&&StageScore.cue(c.code,'forge'))CardStage.event(k,c,'forge',dest,{side:n,hit:Math.round(277*speed)});
       return ForgeImpact.play(k,el,dest,from,scale,{H,node,frame,anim,landed,beat,cardEl,pop,motion})
     }
     if(!CardStage.subtle(c))ExpMotion.bank(k,dest);
     if(a.type==='trade'){
       temp(el,[{transform:frame(dest,scale)},{transform:frame(dest,.25,-8,hidden?0:90),opacity:.08}],mul(142,speed));
     }else{
       pop(dest,'#ffa431',speed);
       temp(el,[{transform:frame(dest,scale)},{transform:frame(dest,.61),filter:'brightness(2.7)',offset:.38},
        {transform:frame(from,.4),opacity:.15}],mul(315,speed));
     }
     await wait(mul(a.type==='trade'?142:315,speed));k.card=null;
   }
 }
 function dissolve(k){
   if(!k.card)return;
   const {from,scale,speed}=k;
   // Burn away the ink while the cast gathers. Keep the sheet upright
   // through the bright edge so it never turns into a spinning sliver.
   const selfCast=!k.n&&k.c?.type==='spell'&&!k.countered&&!k.deferredPlay;
   const cueTrack=selfCast&&CardStage.get(k,k.c);
   const stamp=cueTrack?Math.max(142,Math.min(305,CardStage.contact(cueTrack)*.81)):mul(k.n?281:selfCast?305:255,speed),end={x:from.x,y:from.y-H()*.025};
   // Keep an outline for a beat as the picture turns to blue glass (151.20 s).
   // Hidden opponent cards only show their back, never a spell silhouette.
   if(selfCast){
     const glass=node('spellTrace','<svg viewBox="0 0 140 212" fill="none" stroke-linejoin="round"><path d="M14 106Q12 52 20 25Q62 11 108 19M124 59Q130 126 122 182Q102 196 55 190" style="fill:none"/><path style="fill:none" d="M26 33Q43 23 73 23M115 168Q115 184 89 183"/></svg>');
     temp(glass,[
       {transform:frame(from,scale*.99),opacity:0},
       {transform:frame(mix(from,end,.3),scale*1.012),opacity:.79,offset:.36},
       {transform:frame(end,scale*.985),opacity:.44,offset:.61},
       {transform:frame({...end,y:end.y-H()*.026},scale*.968),opacity:0}
     ],stamp*.98,0,'linear');
     // Keep the already decoded card on its own compositor layer. Let
     // the glass supply the glint without filtering a moving image.
     temp(k.card,path(27,t=>{
       const u=smooth(t),size=scale*(1+.019*Math.sin(Math.PI*u)-.047*u*u);
       return {transform:frame(mix(from,end,u),size),opacity:1-smooth(Math.max(0,(t-.17)/.83))};
     }),stamp,0,'linear');
     k.card=null;
     return;
   }
   const tint=k.n?'#ffb880':'#88cfff';
   const light=level=>'brightness('+level+') drop-shadow(0 0 .83cqh '+tint+')';
   temp(k.card,[{transform:frame(from,scale),opacity:1,filter:'brightness(1)',easing:'ease-out'},
    {transform:frame(mix(from,end,.34),scale*1.023),opacity:.94,filter:light(1.37),offset:.27},
    {transform:frame(mix(from,end,.8),scale*1.01),opacity:.43,filter:light(1.77),offset:.63},
    {transform:frame(end,scale*.95),opacity:0,filter:light(1.91)}],stamp,0,'linear');
   k.card=null;
 }
 // A short-lived layer on the tabletop, measured in local board coordinates.
 // Each fragment is deterministic. Never consume the game or AI random stream.
 function fitted(cls,at){
   const el=node(cls);
   el.style.width=at.w+'px';el.style.height=at.h+'px';
   return el
 }
 function dust(at,speed,delay=0,weight=1){
   if(!motion()||fx.childElementCount>46)return;
   for(const side of [-1,1]){
     const cloud=node('dust');
     const p={x:at.x+at.w*.25*side,y:at.y};
     const end={x:at.x+at.w*side*(.75+.24*weight),y:at.y-at.h*.068};
     temp(cloud,[
       {transform:frame(p,.25),opacity:0},
       {transform:frame(mix(p,end,.46),.62*weight,-side*7),opacity:.65,offset:.23},
       {transform:frame(end,1.32*weight,-side*12),opacity:0}
     ],mul(268+weight*62,speed),delay,'cubic-bezier(.28,.58,.39,1)');
   }
 }
 // Eject chips from the contact edge in the plane of attack, then let
 // them tumble under gravity. Cap extra particles on crowded boards.
 function spray(at,angle,weight,speed,metal=false){
   if(!motion()||fx.childElementCount>54)return;
   const count=speed<.7?4:Math.round(5+weight*5),h=H();
   for(let i=0;i<count;i++){
     const theta=angle+(i%2?-1:1)*(.68+(i*7%5)*.41),r=h*(.05+i%4*.025)*(.65+.81*weight);
     const dx=r*Math.cos(theta),dy=r*Math.sin(theta),deg=theta*180/Math.PI;
     const chip=node('filing'+(metal?' silver':''));
     temp(chip,path(8,t=>{
       const d=t*(2-t),p={x:at.x+d*dx,y:at.y+d*dy+h*(.095*t*t-.042*t)};
       return {transform:frame(p,.46+.57*weight,deg+t*(i%2?80:-80),142*t)+' scaleX('+(2.4-1.84*d)+')',opacity:1-t*t}
     }),mul(185+(i%4)*42,speed),0,'linear')
   }
 }
 // A radial seam opens just before the cut pieces separate.
 function fissure(at,speed,delay,kind){
   const crack=fitted('fissure '+kind,at);
   crack.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-linejoin="bevel"><path stroke-width="2.3" d="M13 12L35 27 32 36 46 47 54 62 66 67 76 98M46 47L63 36 67 39 96 25M46 47L32 58 28 73 7 80"/><path d="M36 27L44 20 43 0M63 36L62 25 82 0M54 62L45 76 51 99M66 67L81 61 100 76M32 58L20 53 0 54"/></svg>';
   temp(crack,[{transform:frame(at,.69),opacity:0},{transform:frame(at,1.02),opacity:1,offset:.22},
     {transform:frame(at,1.14),opacity:0}],mul(175,speed),delay,'ease-out');
 }
 function shatterShield(el,at,speed,delay){
   if(el)cue(delay,()=>el.classList.remove('shield'));
   const count=fx.childElementCount>36||speed<.7?4:9;
   const ward=fitted('ward',at);
   cue(delay,()=>S.fx('glass'));
   temp(ward,[{transform:frame(at,1.05),opacity:.84},{transform:frame(at,1.14),opacity:1,offset:.2},
     {transform:frame(at,1.42),opacity:0}],mul(178,speed),delay,'linear');
   if(count>4)fissure(at,speed,delay,'glass');
   for(let i=0;i<count;i++){
     const shard=node('splinter'),theta=(i+.3)*Math.PI*2/count;
     const x=Math.cos(theta)*at.w*.55,y=Math.sin(theta)*at.h*.51;
     temp(shard,path(10,t=>{
       const d=1+(1.39+i%3*.21)*t-.58*t*t;
       const pt={x:at.x+x*d,y:at.y+y*d+at.h*(t*t*.99-.44*t)};
       return {transform:frame(pt,1.21-.78*t,theta*57.3+t*(i%2?-128:105),152*t),opacity:1-t*t};
     }),mul(288+i%3*42,speed),delay+mul(28,speed),'linear');
   }
 }
 // Use only the committed stats. An intermediate missile must not
 // display the result of hits that have not landed yet.
 function contactVitals(el,e,speed){
   if(!el.isConnected)return;
   const hero=e.target<2,life=el.querySelector(hero?'.life':'.gem.ruby');
   if(!life)return;
   const value=Math.max(0,e.lifeAfter),label=String(value),old=+life.textContent;
   const digit=hero?life:life.querySelector('b');
   if(digit)digit.textContent=label;
   if(hero){
     const armor=el.querySelector('.armor');
     if(armor)e.armorAfter?armor.textContent=e.armorAfter:armor.remove();
     life.classList.toggle('hurtLife',value<(e.maxLife||30))
   }else{
     life.classList.toggle('twin',label.length===2);
     life.classList.toggle('tiny',label.length>2);
     const hurt=e.maxLife!=null?value<e.maxLife:e.type==='damage';
     if(hurt)life.classList.remove('higher');
     el.classList.toggle('hurt',hurt)
   }
   if(old!==value)life.animate([{scale:'1'},{scale:'1.34',offset:.27},{scale:'1'}],
     {duration:mul(258,speed),easing:'ease-out'})
 }
 function refreshVitals(k,el,e){
   const unit=E.entity(k.s,e.target);
   if(!el.isConnected)return;
   if(!unit){
     // Do not leave a stale health gem on a lethal hit, or invent an
     // HP value when poison or a triggered effect removed the unit.
     if(k.events.some(a=>a.type==='death'&&a.target===e.target)){
       const gems=el.querySelector('.stats');
       if(gems)anim(gems,[{opacity:1},{opacity:0}],mul(88,k.speed),0,'linear');
     }
     return
   }
   if(e.target<2){
     const life=el.querySelector('.life'),armor=el.querySelector('.armor');
     if(life){
       life.textContent=Math.max(0,unit.hp);
       life.classList.toggle('hurtLife',unit.hp<unit.maxHp)
     }
     if(armor)unit.armor?armor.textContent=unit.armor:armor.remove()
   }else if(e.type==='buff'&&!unit.location&&!unit.building&&!unit.dormant){
     // A final, unambiguous stat gain belongs to its contact frame. If
     // later auras or transformations also changed the values, let the
     // board refresh handle those as usual.
     const stats=el.querySelector('.stats'),atk=e.value||0,hp=e.hp||0;
     if(!stats||atk<0||hp<0||!(atk||hp)||
        +stats.querySelector('.edge')?.textContent+atk!==unit.atk||
        +stats.querySelector('.ruby')?.textContent+hp!==unit.hp)return;
     stats.outerHTML=Pieces.statsFor(unit);
     el.classList.toggle('hurt',unit.hp<unit.maxHp);
     Pieces.pulseStats(el,stats,k.speed);
   }else if(e.type==='damage'&&!unit.location&&!unit.building){
     const stats=el.querySelector('.stats');
     if(stats)stats.outerHTML=Pieces.statsFor(unit);
     el.classList.toggle('hurt',unit.hp<unit.maxHp)
   }
 }
 // A single cadence for a row, independent reactions at each contact.
 function spellShock(k,m){
   const {size,point,wide,blocked,school,origin}=m;
   const pan=Math.min(.72,Math.max(-.72,(point.x/(k.width||W())-.5)*1.5));
   if(blocked){S.fx('shield');return}
   S.fx('impact'+school,size,wide?0:pan);
   // Target recoil already conveys the strike on touch screens. Moving the
   // whole interface also offsets the fingertip, damage labels and reticle.
   if(touchBridge||matchMedia('(pointer: coarse)').matches||drag?.moving)return;
   const distance=(k.height||H())*Math.max(0,size-.29)*(wide?.011:.019);
   if(distance<.32||reduced.matches||m.beat>0&&size<.55)return;
   const angle=Math.atan2(point.y-origin.y,point.x-origin.x);
   const dx=wide?0:Math.cos(angle),dy=wide?(k.n?1:-1):Math.sin(angle);
   const offset=(d,v)=>({translate:distance*(d*dx-v*dy)+'px '+distance*(d*dy+v*dx)+'px'});
   for(const el of [main.querySelector('.battle'),fx])el?.animate([
     offset(0,0),{...offset(1,-.2),offset:.15},{...offset(-.47,.13),offset:.34},
     {...offset(.21,-.07),offset:.57},{...offset(-.08,0),offset:.76},offset(0,0)
   ],{duration:mul(108+92*size,k.speed),easing:'linear'})
 }
 // Record the temporary elementals at their actual slots before the spell
 // painter measures the board. The same elements are reused by settleBoard.
 function formTide(k){
   const row=$('.battle .z'+k.n);
   if(!row||k.c?.code!=='VAC_509')return;
   const incoming=k.events.filter(e=>e.type==='summon'&&e.side===k.n&&[2101,E.byCode('VAC_509t').id].includes(e.id));
   const waves=new Map();
   for(const e of incoming){
     const c=E.byCode('VAC_509t'),el=document.createElement('div');
     el.className='unit piece';el.dataset.uid=e.target;
     el.innerHTML=Pieces.body(c,{...c,maxHp:c.hp});
     el.style.opacity='0';el.setAttribute('aria-label',c.name);
     row.append(el);waves.set(e.target,el)
   }
   if(!waves.size)return;
   const root=shell.getBoundingClientRect();
   for(const el of row.querySelectorAll('[data-uid]')){
     const dst={el,...mark(el,root)},uid=Number(el.dataset.uid);
     if(k.old.has(uid))slideUnit(el,k.old.get(uid),dst,k.speed);
     k.old.set(uid,dst)
   }
   k.water=waves
 }
 // Shape the force on the target. Compression leads displacement and
 // fades before the small counter-motion. Both endpoints are at rest.
 function spellResponse(pose,weight,twist,blocked,support){
   return path(24,t=>{
     const phase=(a,b)=>smooth(Math.min(1,Math.max(0,(t-a)/(b-a))));
     if(support){
       const lift=phase(0,.39)*(1-phase(.39,1));
       return {transform:pose(0,1+.046*lift,0)};
     }
     const load=phase(0,.15)*(1-phase(.15,.47));
     const push=phase(.065,.36)*(1-phase(.36,.78));
     const rebound=phase(.45,.72)*(1-phase(.72,1));
     const move=push+.083*load-.126*rebound;
     const squeeze=(blocked?.025:.041+.051*weight)*load;
     const lean=(blocked?.36:.76)*twist*(push-.25*rebound);
     return {transform:pose(move,1-squeeze+.017*rebound,lean)};
   });
 }
 function impacts(k,events=k.events,spell=null){
   const seen=new Map(),height=k.height||H(),impact=k.collision;
   let lastDelay=0,sound=null;
   k.reported??=new Set();
   k.bursts??=new Map();
   for(const e of events){
     if(!['damage','heal','armor','shield','buff'].includes(e.type))continue;
     if(k.deckFX?.held.has(e)||k.reported.has(e)||k.volley?.held.has(e)&&!spell?.sequence)continue;
     const pt=k.at(e.target)||mark(getUnit(e.target));
     if(!pt)continue;
     k.reported.add(e);
     const el=pt.el?.isConnected?pt.el:getUnit(e.target);
     const hit=e.type==='damage',aegis=e.type==='armor'||e.type==='shield';
     const contact=spell?.dirs.has(e.target)&&(hit||e.type==='shield');
     if(contact&&!k.n&&!k.preview&&!k.felt){
       k.felt=true;
       const force=spell.damageCast&&!spell.blocked?spell.size:0;
       arenaPulse(force>=.54?'heavy':force>=.22?'hit':'land');
     }
     const shade=hit?'#ff6926':aegis?'#ffcc20':'#68ffbf';
     const repeats=seen.get(e.target)||0,prior=k.bursts.get(e.target)||0;
     // Stagger a batch locally. A later missile gets its own contact frame
     // but uses a different lane so the first number stays legible.
     const extra=prior>0&&!repeats;
     const delay=Math.round(Math.min(repeats,5)*128*k.speed);
     seen.set(e.target,repeats+1);
     lastDelay=Math.max(1,delay,lastDelay);
     if(el&&!k.preview){
       // The last visible portrait is still alive on screen even when its
       // UID has disappeared from the engine. Never read the final HP early.
       if(e.lifeAfter!=null)
         cue(delay,()=>contactVitals(el,e,k.speed));
       else if(k.lastVitals.get(e.target)===e)cue(delay,()=>refreshVitals(k,el,e))
     }
     if(e.type==='shield'&&!e.value){
       const point=impact?.source===e.target?{...pt,...impact.at}:pt;
       shatterShield(el,point,k.speed,delay)
     }
     const striker=impact?.source===e.target,defender=impact?.target===e.target;
     if(!repeats){
       if(hit||aegis){
         // A collision produces one shared burst at the contact edge,
         // not mirrored rings over both portraits.
         if(!contact&&!striker&&!defender&&!extra&&fx.childElementCount<52)
           pop(pt,shade,k.speed,events.length>7?.44:.68);
       }
       else flare(pt,k.speed);
       if(el&&!striker&&!(contact&&k.water?.has(e.target))){
         const base=e.target<2?'translateX(-50%) ':'';
         const mass=contact?spell.size:0,theta=contact?spell.dirs.get(e.target):0;
         const kick=contact?height*(.009+.034*mass)*(e.target<2?.6:1)*(hit?1:.44)*(spell.wide?.8:1):0;
         const dx=defender?impact.kick.x:kick*Math.cos(theta),dy=defender?impact.kick.y:kick*Math.sin(theta);
         const pose=(d,z,r)=>base+'translate3d('+dx*d+'px,'+dy*d+'px,0) rotate('+r+'deg) scale('+z+')';
         const twist=(dx<0?-1:1)*(defender?1.4+impact.mass*7:contact?1+5*mass:2);
         const strike=contact&&spell.damageCast;
         const support=!contact&&!defender&&k.c?.type==='spell'&&!hit;
         const responseMs=strike?(spell.sequence?209:hit?276+128*mass:222):support?294:contact?176+148*mass:extra?161:235;
         const ms=defender?impact.duration:mul(responseMs,k.speed);
         const stop=defender?impact.stop:contact?spell.stop*k.speed/ms:.085;
         const frames=strike||support?spellResponse(pose,mass,twist,!hit,support):[
           {transform:pose(.04,contact?.97-mass*.06:hit?.962:1,0),filter:contact?'brightness('+(1.56+mass*.74)+')':'brightness(1.8)'},
           {transform:pose(.09,contact?.955-mass*.058:hit?.952:1.03,0),filter:'brightness(1.64)',offset:stop,easing:'cubic-bezier(.12,.63,.24,1)'},
           {transform:pose(1,hit?(defender?.989-impact.mass*.057:.94):1.06,twist),filter:'brightness(1.13)',offset:.39,easing:'ease-in-out'},
           {transform:pose(-.17,1.03,-.34*twist),filter:'brightness(1)',offset:.75,easing:'ease-out'},
           {transform:pose(0,1,0),filter:'brightness(1)'}];
         // The contact core already lights the hit. Avoid re-rasterising
         // the whole moving target on top of that on the phone.
         if(touchBridge&&defender)for(const key of frames)delete key.filter;
         const response=anim(el,frames,ms,0,'linear');
         if(defender)impact.response=response;
       }
     }
     if(hit)sound='hit';else sound??=aegis?'shield':'heal';
     if(e.type==='buff'&&!e.value&&!e.hp)continue;
     // Let shield contact speak through the shell, shards and sound. It
     // must not reserve a lane for the number on a follow-up strike.
     if(!prior||spell?.sequence)for(const old of fx.querySelectorAll('.mv-hit[data-burst="'+e.target+'"]')){
       if(old.sequence!==k.bursts)old.remove();
       else if(spell?.sequence&&!old.retiring){
         old.retiring=true;
         old.animate([{opacity:1},{opacity:0}],{duration:mul(74,k.speed),fill:'forwards'}).onfinish=()=>old.remove()
       }
     }
     if(e.type==='shield')continue;
     k.bursts.set(e.target,prior+1);
     const signed=x=>x>0?'+'+showStat(x):''+x;
     const title=hit?'−'+showStat(e.value):e.type==='buff'&&e.hp?signed(e.value)+'/'+signed(e.hp):signed(e.value);
     const major=hit&&e.value>=6;
     const badge=node('hit '+(aegis?'aegis':hit?major?'crushing':'':'positive')+(title.length>3?' wide':''),title);
     if(title.length>4)badge.style.fontSize=Math.max(3,22/title.length)+'cqh';
     const lane=spell?.sequence?0:prior?prior%2?1:-1:0;
     badge.dataset.burst=e.target;
     badge.sequence=k.bursts;
     const target={x:pt.x+lane*height*.059,y:Math.max(height*.097,pt.y)};
     const crowded=!spell?.sequence&&(prior||events.filter(v=>v.target===e.target&&['damage','heal','armor'].includes(v.type)).length>1);
     const drift=target.y<height*.2?1:-1;
     // Let a single lethal number finish in the independent FX plane.
     // Repeated hits still hand their lane to the next missile immediately.
     const lethal=pace===normal&&hit&&!crowded&&!spell?.sequence&&
       k.events?.some(v=>v.type==='death'&&v.target===e.target);
     badge.readThroughDeath=lethal;
     const ms=mul(spell?.sequence?hit?1610:750:crowded?618:lethal?1170:hit?1940:1370,Math.max(.59,k.speed));
     const weight=(spell?.sequence?.86:crowded?.82:defender&&hit?.92+.25*impact.mass:major?1.11:1)*(events.length>9?.89:1);
     // Retaliation stays attached to the moving attacker on its way home.
     temp(badge,path(48,u=>{
       const intro=lethal?u*1170/1940:u;
       const punch=spell?.damageCast&&!crowded?smooth(Math.min(1,intro/(spell.sequence?.067:.078))):
         1-(1-Math.min(1,intro/(crowded?.14:impact?.044:.063)))**3;
       const swell=Math.sin(Math.min(1,intro/(crowded?.24:.115))*Math.PI);
       const fade=smooth(Math.max(0,(u-(crowded?.59:.74))/(crowded?.41:.26)));
       const size=(.24+.76*punch+.14*swell-.09*fade)*weight;
       let pt={x:target.x,y:target.y+height*drift*(crowded?.115:hit?.003:.025)*u*u};
       if(impact?.source===e.target&&!repeats)
         pt=mix(pt,impact.at,impact.returnAt(Math.min(1,u*ms/impact.duration)));
       return {transform:frame(pt,size,-9+5*punch),opacity:Math.min(1,punch*1.84)*(1-fade)}
     }),ms,delay,'linear');
   }
   if(spell?.restore&&sound)S.fx('heal');
   else if(spell&&sound)spellShock(k,spell);
   else if(impact)S.fx('collision',impact.mass,impact.pan);
   else if(sound)S.fx(sound);
   return lastDelay;
 }
 // A hit travels along the line of attack, rebounds across it and damps out.
 // Use one compositor animation so the wooden table, portraits, cards, hit
 // numbers and lights stay registered, even if a frame is late.
 let jolt=null;
 function steadyCamera(forInput=false){
   if(forInput===true&&jolt?.effect?.target!==shell)return;
   jolt?.cancel();jolt=null
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)steadyCamera()});
 reduced.addEventListener('change',()=>{if(reduced.matches)steadyCamera()});
 function shakeBoard(k,power,nx,ny,blocked){
   if(power<3||!motion())return;
   steadyCamera();
   const h=k.height,w=k.width,weight=Math.max(0,Math.min(1,(power-5)/8));
   const held=drag?.moving;
   // On a phone, keep the hitboxes, HUD, and fingertip in fixed screen
   // coordinates. The two combatants already have independent recoil.
   const local=held||!!touchBridge||power<6;
   const layer=local?$('.stageBoard'):shell;
   if(!layer)return;
   const strength=(held?.46:local?.83:1)*(power<6?.48:1);
   const reach=h*(.0105+.0165*weight)*(blocked?.72:1)*strength;
   const turn=(nx<0?-1:1)*(.065+.19*weight)*(blocked?.68:1)*strength;
   // Overscan just enough to keep the outermost corners inside the timber.
   // The first impulse is short. The smaller return has a longer tail.
   const frameAt=(offset,u,v,spin,focus)=>{
     const x=reach*(nx*u-ny*v),y=reach*(ny*u+nx*v),roll=turn*spin;
     const cover=2*Math.max(Math.abs(x)/w,Math.abs(y)/h)+Math.abs(roll)*Math.PI/180*w/h;
     const z=1+Math.max(cover,focus*strength*(.011+.017*weight));
     return {offset,transform:'translate3d('+x+'px,'+y+'px,0) rotate('+roll+'deg) scale('+z+')'}
   };
   const keys=[
     frameAt(0,0,0,0,0),frameAt(.084,1,-.15,1,1),
     frameAt(.227,-.47,.21,-.51,.87),frameAt(.372,.39,.05,.47,.8),
     frameAt(.505,-.26,-.17,-.26,.58),frameAt(.65,.132,.083,.15,.37),
     frameAt(.817,-.055,-.03,-.06,.15),frameAt(1,0,0,0,0)
   ];
   const a=jolt=layer.animate(keys,{duration:mul(245+121*weight,k.speed),easing:'linear'});
   a.id='board-impact';
   a.onfinish=()=>{if(jolt===a)jolt=null}
 }
 // The two stages share a single contact position. Weight is the outgoing
 // hit, not the defender's retaliation or splash damage elsewhere.
 async function strike(k){
   const {a,n,speed,old,events,s}=k;
   const evt=events.find(e=>e.type==='attack'&&e.from===a.from);
   const f=old.get(a.from),t=old.get(evt?.target);
   if(!evt||!f||!t||!motion()){
     // A secret can remove an attacker or its target before the swing.
     const delay=impacts(k);
     if(delay)await wait(delay+mul(94,speed));
     return
   }
   // Aim only between actors of a committed attack. A secret that stops
   // the swing has no public attack event and never reaches this branch.
   if(n&&f.el.isConnected&&t.el.isConnected){
     const arrow=HandUI.opponentAim(f,t);
     if(arrow){
       t.el.classList.add('rivalFocus');
       try{
         await landed(anim(arrow,[
           {transform:'scale(.22)',opacity:0,easing:'cubic-bezier(.21,.6,.32,1)'},
           {transform:'scale(1)',opacity:1,offset:.17},
           {transform:'scale(1)',opacity:1,offset:.923},
           {transform:'scale(1)',opacity:0}
         ],rivalTiming.aimMs,0,'linear'));
       }finally{
         t.el.classList.remove('rivalFocus');arrow.remove();
       }
       if(!motion()||!f.el.isConnected||!t.el.isConnected)return;
     }
   }
   const hero=a.from<2,arm=hero&&k.weapon,height=H();
   const dx=t.x-f.x,dy=t.y-f.y,dist=Math.max(1,Math.hypot(dx,dy));
   const nx=dx/dist,ny=dy/dist,angle=Math.atan2(dy,dx),deg=angle*180/Math.PI;
   const radius=r=>.5/Math.max(.0001,Math.hypot(nx/r.w,ny/r.h));
   // The attack event snapshots the power after pre-attack buffs. This
   // keeps a shield, a damage cap or a large counter-hit from changing
   // the feel of the attack. Re-evaluate separately on every swing.
   const force=Math.max(1,evt.power??arm?.atk??1);
   const tier=force<3?0:force<6?1:force<8?2:3;
   const mass=Math.min(1,[.08,.33,.61,.86][tier]+[.055,.05,.065,.025][tier]*(force-[1,3,6,8][tier]));
   const heavy=tier>=2;
   const load=pace===normal?Math.min(1,Math.max(0,(force-5)/7)):0;
   const reach=Math.min(.965,Math.max(.33+.24*mass,1-(radius(f)+radius(t))*(.83-.244*mass-.07*load)/dist));
   const at=mix(f,t,reach),point=mix(at,t,radius(f)/(radius(f)+radius(t)));
   const relaxed=pace===normal;
   const wind=mul(118+mass*102+(hero?32:0)+Math.min(42,dist/height*55),speed*(hero&&relaxed?1.52:pace.attack));
   const duration=mul(172+mass*122+(hero?24:0),speed*(hero&&relaxed?1.53:pace.return));
   const stop=Math.min(.34,mul(relaxed?59+mass*69+load*24:9+mass*51,speed)/duration);
   const base=hero?'translateX(-50%) ':'';
   const tilt=(n?1:-1)*(dx>0?1:-1);
   const pose=(p,z,r=0,side=0,pitch=0)=>base+'translate3d('+(dx*p-side*ny)+'px,'+(dy*p+side*nx)+'px,0) perspective(590px) rotate('+r+'deg) rotateX('+pitch*ny+'deg) rotateY('+(-pitch*nx)+'deg) scale('+z+')';
   // The active side is already on top. Only elevate a row when a
   // triggered strike is made from the opposite side of the table.
   const row=f.el.closest('.zone:not(.myWatch .z0,.theirWatch .z1)');
   if(row)row.style.zIndex='12';
   f.el.style.zIndex='18';f.el.style.pointerEvents='none';
   f.el.classList.remove('selected','can');
   const blade=arm&&$('.h'+n+' .blade');
   if(blade)anim(blade,[
     {filter:'brightness(1)',transform:'none'},
     {filter:'brightness(1.68)',transform:'scale(1.2) rotate(-23deg)',offset:.27},
     {filter:'brightness(1.96)',transform:'scale(1.06) rotate(14deg)',offset:wind/(wind+duration)},
     {filter:'brightness(1)',transform:'none'}
   ],wind+duration,0,'linear');
   const pan=Math.max(-.6,Math.min(.6,(point.x/W()-.5)*1.65));
   if(!n)arenaPulse('brace');
   S.fx('swing',mass,pan,wind);
   const bend=height*(arm?.027:.002+.009*mass)*tilt;
   const pull=Math.min(.36,height*(.024+.048*mass+load*.013)/dist);
   const lift=1.048+mass*.095+.027*load,tiltBack=tilt*(arm?12:1.5+mass*4+load*2);
   const impactPose=pose(reach,1.033+mass*.052,(2+mass*4)*tilt,0,-6);
   const release=relaxed?.54+.115*mass+.05*load:.27+.213*mass;
   const pushOff=heavy?'cubic-bezier(.53,.01,.83,.41)':'cubic-bezier(.43,.04,.76,.47)';
   // Project the weight onto the leather. The contact shadow stays
   // on the ground as the actual attacking piece banks into the attack.
   let shade,trace;
   if(!hero){
     shade=node('ground');
     shade.style.width=f.w*1.15+'px';shade.style.height=f.h*.52+'px';
     trace=(p,y,z,opacity)=>({transform:frame({x:f.x+dx*p,y:f.y+dy*p+f.h*y},z),opacity});
     anim(shade,[trace(0,.42,.84,0),{...trace(-pull,.5,.72,.41),offset:release*.84},
       {...trace(-pull,.5,.74,.44),offset:release,easing:pushOff},trace(reach,.37,1,.71)],wind,0,'linear')
   }
   const start=anim(f.el,[
     {transform:pose(0,1),easing:'cubic-bezier(.23,.46,.36,1)'},
     {transform:pose(-pull,lift,-tiltBack,bend,8),offset:release*.84,easing:'ease-in-out'},
     {transform:pose(-pull*.96,lift*.995,-tiltBack*.91,bend,7),offset:release,easing:pushOff},
     {transform:impactPose}
   ],wind,0,'linear');
   // A tapered slipstream opens only along the line the body crossed.
   const launch={x:f.x-dx*pull-ny*bend,y:f.y-dy*pull+nx*bend};
   const trail=fitted('wake'+(arm?' silver':''),{w:Math.max(f.w*.87,Math.hypot(at.x-launch.x,at.y-launch.y)),h:f.w*1.13});
   const runAngle=Math.atan2(at.y-launch.y,at.x-launch.x)*180/Math.PI;
   temp(trail,[{transform:frame(launch,.35,runAngle),opacity:0},
     {transform:frame(mix(launch,at,.5),1,runAngle),opacity:.92,offset:.57},
     {transform:frame(mix(launch,at,.83),.58,runAngle),opacity:0}],wind*(1.1-release),wind*release,'linear');
   if(hero){
     const slice=node('slash'+(arm?' forged':''),'<svg viewBox="0 0 240 80"><path fill="currentColor" d="M0 77Q90 -23 239 12Q95 7 0 77M39 71Q116 6 224 17Q122 18 39 71"/><path fill="#fffedb" d="M5 72Q95 -11 239 12Q102 2 5 72M71 28Q113 -4 179 0Q123 0 71 28"/></svg>');
     temp(slice,[{transform:frame(mix(f,t,.26),.21,deg-31),opacity:0},
       {transform:frame(point,arm?1.36:.91,deg+29),opacity:1,offset:.47},
       {transform:frame(t,.94,deg+87),opacity:0}],wind*.86,wind*.59,'linear');
   }
   // Contact freeze, spring back, then settle. Retaliation counters use
   // this same curve to stay locked to a moving portrait.
   // Keep the attack clock and the full hit stop. Recover most of the
   // distance early so the tail can absorb the weight at the home slot.
   const home=relaxed&&!hero?.745+.09*mass:.82;
   const overshoot=relaxed&&!hero?Math.min(.023+.012*mass,height*.005/(dist*reach)):.031;
   const returnAt=u=>{
     if(u<=stop)return 1;
     if(u>=home)return -overshoot*(1-smooth((u-home)/(1-home)));
     const v=(u-stop)/(home-stop);
     return 1-(1+overshoot)*(1-(1-v)**2*(1+1.36*v))
   };
   // Start recoil, impact, health counters and audio from the same
   // completion. A busy compositor must not return the piece before impact.
   const recovery=path(30,u=>{
     const p=returnAt(u);
     const progress=Math.max(0,(u-stop)/(1-stop));
     const hop=relaxed&&!hero?Math.sin(Math.PI*progress*(2-progress))*.56:Math.sin(Math.PI*progress);
     const squeeze=smooth(Math.min(1,u/stop))*(1-smooth(Math.min(1,progress/.21)));
     const z=1+(.033+.052*mass)*p+.049*hop-(.063+.052*mass)*squeeze;
     return {transform:pose(p*reach,z,tilt*((2+mass*4)*p-5*hop),-bend*hop,-6*p+11*hop)}
   });
   await landed(start);
   if(!motion()){
     shade?.remove();
     if(row)row.style.zIndex='';
     return
   }
   const recoil=anim(f.el,recovery,duration,0,'linear');
   if(!n){k.felt=true;arenaPulse(heavy?'heavy':'hit')}
   if(shade)temp(shade,path(16,u=>{
     const air=Math.sin(Math.PI*u);
     return trace(returnAt(u)*reach,.37+.12*air,1-.26*air,.71*(1-u))
   }),duration,0,'linear');
   const blocked=events.some(e=>e.type==='shield'&&e.target===evt.target);
   const push=height*(.013+.048*mass+.021*load)*(blocked?.55:t.el.classList.contains('guard')?.79:1);
   k.collision={at,source:evt.from,target:evt.target,duration,returnAt,stop,mass,pan,kick:{x:nx*push,y:ny*push}};
   ExpMotion.attack(k,evt,point);
   const delay=impacts(k);
   if(arm)S.fx('clang');
   // White contact core first, then elongated yellow rays and fragments.
   // A shield already has its own shards and should not double the burst.
   const shock=node('shock contactFlash');
   shock.dataset.power=force;
   const size=.39+.85*mass+.16*load;
   temp(shock,[{transform:frame(point,size*.62,deg),opacity:1},
     {transform:frame(point,size,deg+4),opacity:1,offset:.2},
     {transform:frame(point,size*1.31,deg+9),opacity:0}],mul(98+mass*83,speed),0,'ease-out');
   if(!blocked)spray(point,angle,mass,speed,!!arm);
   if(relaxed)shakeBoard(k,force,nx,ny,blocked);
   if(heavy){
     if(!relaxed){
       const tremor=height*(.004+.014*(mass-.55)/.45);
       const move=(u,v)=>({transform:'translate3d('+((nx*u-ny*v)*tremor)+'px,'+((ny*u+nx*v)*tremor)+'px,0)'});
       for(const layer of [main.querySelector('.battle'),fx])layer?.animate([
         move(0,0),{...move(1,-.27),offset:.12},{...move(-.61,.21),offset:.29},
         {...move(.37,.09),offset:.49},{...move(-.15,-.08),offset:.72},move(0,0)
       ],{duration:mul(100+mass*98,speed),easing:'linear'})
     }
     const wave=node('shockwave');
     temp(wave,[{transform:frame(point,.28,deg),opacity:.86},
       {transform:frame(point,1.21*size,deg),opacity:0}],mul(140+mass*62+load*85,speed),0,'ease-out');
   }
   if(heavy&&!hero)dust({...f,y:f.y+f.h*.34},speed,duration*.782,.72);
   const done=landed(recoil);
   const simple=!n&&!hero&&!heavy&&!k.volley&&!s.choice&&s.phase==='battle'&&
     events.every(e=>e.type==='attack'||e.type==='damage'||e.type==='armor')&&
     Object.getOwnPropertyDescriptor(globalThis.KeyframeEffect?.prototype||{},'target')?.set;
   if(simple){
     // Preserve impact, hit stop and the first part of the return. Only
     // overlap the tail with a *different* attack that has been released.
     await Promise.all([HandUI.untilInput(s,done),wait(Math.max(delay,Math.round(duration*.38)))]);
     if(recoil.playState==='running')k.tails=[[a.from,recoil],[evt.target,k.collision.response]];
   }else await Promise.all([done,delay>duration?wait(delay):Promise.resolve()]);
   start.cancel();if(!k.tails)recoil.cancel();steadyCamera();
   if(!k.tails){
     // A settled attacker no longer needs its flying layer. Remove only
     // the inline overrides we own so the resting portrait can survive.
     f.el.style.zIndex='';f.el.style.pointerEvents='';
     if(f.el.getAttribute('style')==='')f.el.removeAttribute('style')
   }
   if(row)row.style.zIndex='';
 }
 function resumeReturns(k){
   for(const [uid,animation] of k.tails){
     const el=getUnit(uid);
     if(!el||!animation||animation.playState!=='running')continue;
     const {x,y,w,h}=k.at(uid);
     // Transfer the same timeline across the DOM swap. No restarted
     // animation, duplicate hit area or second damage event.
     animation.effect.target=el;
     const tail={origin:{x,y,w,h}};
     returning.set(el,tail);
     landed(animation).then(()=>{
       if(returning.get(el)===tail)returning.delete(el);
       animation.cancel()
     });
   }
 }
 function breakApart(el,pt,speed,hero=false,crowd=false){
   if(!el||!pt||!motion())return;
   const metal=el.classList.contains('blade'),crowded=!hero&&(crowd||fx.childElementCount>42||speed<.65);
   const ms=mul(hero?604:metal?311:pace.shards,speed);
   const split=!hero&&!metal&&pace===normal;
   const opening=split?.18:.105;
   if(!crowded||split)fissure(pt,split?speed*1.54:speed,0,metal?'glass':'ember');
   if(split)S.fx('fracture',0,Math.min(.64,Math.max(-.64,(pt.x/W()-.5)*1.42)));
   if(!crowded){
     spray(pt,-Math.PI*.5,hero?1.6:metal?.75:.5,speed,metal);
     dust({...pt,y:pt.y+pt.h*.28},speed,Math.round(ms*opening),hero?1.55:.81);
     if(hero)pop(pt,'#ffb432',speed,1.63,mul(94,speed));
   }
   const hull=node('raze');hull.style.cssText='width:'+pt.w+'px;height:'+pt.h+'px;left:'+(pt.x-pt.w/2)+'px;top:'+(pt.y-pt.h/2)+'px';
   hull.setAttribute('inert','');hull.setAttribute('aria-hidden','true');
   // Paint the existing crop and metal rim directly on the fracture planes.
   // No duplicate buttons, text, status animations or moving nested filters.
   const portrait=el.querySelector('.portrait'),art=portrait?.querySelector('.art.source');
   let snap;
   if(art?.style.backgroundImage){
     for(const key of ['--fit-x','--fit-y','--cx','--cy'])
       hull.style.setProperty(key,portrait.style.getPropertyValue(key));
     hull.style.setProperty('--picture',art.style.backgroundImage);
     if(art.style.backgroundSize)hull.style.setProperty('--crop',art.style.backgroundSize);
     if(art.style.backgroundPosition)hull.style.setProperty('--focus',art.style.backgroundPosition);
     for(const tag of ['guard','r3','golden','ice'])
       if(el.classList.contains(tag))hull.classList.add(tag)
   }else{
     snap=el.cloneNode(true);
     snap.removeAttribute('data-uid');snap.removeAttribute('data-a');snap.classList.remove('selected','can','target','shield');
     snap.style.cssText='position:absolute;inset:0;width:100%;height:100%;max-height:none;transform:none;margin:0';
     for(const label of snap.querySelectorAll('.rebirth,.immuneVeil,.tags,.stats,.placeMark,.bone,.sigil,.life,.power,.armor,.restMote,.gust,.smoke'))label.remove();
   }
   el.style.visibility='hidden';
   const count=hero?10:crowded?4:metal?5:6;
   // Shared crooked cuts make the intact silhouette tile exactly at t=0.
   const angleAt=i=>((i%count)+.12*Math.sin((i%count)*3.7))*2*Math.PI/count;
   const xy=(t,r)=>(46+Math.cos(t)*r)+'% '+(47+Math.sin(t)*r)+'%';
   const notch=i=>xy(angleAt(i)+.16*Math.cos((i%count)*2.8),19+4*(i%count%3));
   for(let i=0;i<count;i++){
     const a=angleAt(i),b=i+1===count?Math.PI*2:angleAt(i+1);
     const part=document.createElement('div');part.className=snap?'battle':'razeShard';
     part.style.clipPath='polygon(46% 47%,'+notch(i)+','+xy(a,145)+','+xy(b,145)+','+notch(i+1)+')';
     if(snap)part.append(snap.cloneNode(true));
     hull.append(part);
     const angle=(a+b)/2+.07*(i%3-1);
     const range=(hero?1.32:.54)+.077*(i%3);
     const x=Math.cos(angle)*pt.w*range,y=Math.sin(angle)*pt.h*range;
     const spin=(i%2?-1:1)*(32+i%4*21);
     const pause=opening+(split?.017*(i%3):0);
     temp(part,path(14,t=>{
       const u=Math.max(0,(t-pause)/(1-pause)),spread=u*(2-u),size=1+.038*Math.sin(t*Math.PI)-.76*u*u;
       const dx=x*spread,dy=y*spread+pt.h*(1.46*u*u-.47*u);
       return {transform:'translate3d('+dx+'px,'+dy+'px,0) perspective(520px) rotate('+spin*u+'deg) rotateY('+(i%2?-127:89)*u+'deg) scale('+size+')',opacity:Math.min(1,2.13*(1-u))};
     }),ms,0,'linear');
   }
   const burst=temp(hull,[{filter:'brightness(1)'},{filter:'brightness(1.51)',offset:opening},
     {filter:'brightness(.98)',offset:.34},{filter:'brightness(.56)'}],ms,0,'linear');
   return burst
 }
 // Place a temporary portrait in the real row. This also gives a battlecry
 // a physical source before it resolves or its own minion is destroyed.
 function slideUnit(el,before,after,speed){
   const dx=before.x-after.x,dy=before.y-after.y;
   const z=before.w/after.w;
   if(Math.abs(dx)+Math.abs(dy)<.4&&Math.abs(z-1)<.006)return;
   const pose=(t,lift)=>'translate3d('+dx*t+'px,'+(dy*t-lift*after.h)+'px,0) scale('+(1+(z-1)*t)+')';
   const slide=el.animate([
     {transform:pose(1,0),easing:'cubic-bezier(.25,.1,.2,1)'},
     {transform:pose(-.021,.014),offset:.77,easing:'ease-in-out'},
     {transform:pose(0,0)}
   ],{duration:mul(pace.slide,speed),easing:'linear'});
   HandUI.trackSlide(el,slide);
   return slide;
 }
 function arrive(el,dst,k,step=0,primary=false){
   const {from}=k,height=H();
   const relaxed=pace===normal;
   const speed=k.speed*(primary?(relaxed&&k.n?1.53:pace.unit):pace.summon);
   const sheet=primary&&k.card;
   // The player has already held and positioned this card. Keep the
   // opponent's reading time, shorten the local handoff to the board.
   const baseline=mul(sheet?k.n?1320:(relaxed?505:435)+Math.min(95,Math.hypot(from.x-dst.x,from.y-dst.y)*.25):327,speed);
   const {ms,p:profile,big,stage}=ExpMotion.arrival({...k,speed},el,dst,primary,step,baseline);
   const floor={x:dst.x,y:dst.y+dst.h*.38,w:dst.w,h:dst.h};
   const rare=el.classList.contains('golden')||el.classList.contains('r3');
   const massive=primary&&(k.c?.cost>=6||el.classList.contains('place'));
   const weight=primary?Math.min(1,.32+.053*(k.c?.cost||0)+.075*(k.c?.rarity||0)):.14;
   const heft=primary&&(massive||rare);
   if(sheet){
     // Slide the entire leaf over its final board space before the printed
     // outline evaporates. The portrait beneath is a separate, intact token.
     const angle=from.angle||0,span=stage?
       Math.min(k.n?790:549,ms,stage.begin+(stage.hit-stage.begin)*.43):ms*(big?.61:relaxed?.652:.70);
     const hover={x:dst.x,y:dst.y-dst.h*(k.n?.32:.24)};
     const ink=!k.n?'#ffe496':profile?'#61dbff':k.n?'#ff6d34':rare?'#ffd147':'#69e6ff';
     const size=k.n?.815:.703;
     temp(sheet,path(stage?Math.max(36,Math.min(96,Math.ceil(span/12))):35,t=>{
       const slide=Math.min(1,t/.678),u=1-(1-slide)**2*(1+.91*slide);
       const heat=smooth(Math.min(1,Math.max(0,(t-.23)/.47)));
       const fade=smooth(Math.max(0,(t-.668)/.332));
       const bow=Math.sin(u*Math.PI);
       const pt=curve(from,hover,u,height*(k.n?.075:.015),-height*(k.n?.028:.03));
       const zoom=k.scale+(size-k.scale)*u+.021*heat-.155*fade;
       const light=1+heat*(rare?.64:.39)+fade*.53;
       const key={transform:frame(pt,zoom,angle*(1-u)+(k.n?-4:1.4)*bow,4*bow+(from.yaw||0)*(1-u)),opacity:1-fade};
       if(!touchBridge)key.filter='brightness('+light+') saturate('+(1+.48*heat)+') drop-shadow(0 0 '+(8*heat)+'px #6fe5ffb8)';
       return key;
     }),span,step,'linear');
     if(!k.n)polish(sheet,ink,span*.57,step+span*.303);
     k.card=null;
   }
   const start=step+(stage?stage.begin:sheet?ms*(big?.50:relaxed?.409:.47):0),span=step+ms-start;
   const seat=stage?(stage.hit-stage.begin)/span:relaxed?.598:.63,landing=start+span*seat;
   const reveal=stage?.visible?Math.min(seat,Math.max(0,(stage.visible-stage.begin)/span)):0;
   // The projection grows sharper as the portrait approaches the leather.
   const shadow=node('ground');
   shadow.style.width=dst.w*1.42+'px';shadow.style.height=dst.h*.47+'px';
   temp(shadow,[{transform:frame(floor,.75),opacity:0},
     {transform:frame(floor,1.11),opacity:.29,offset:seat*.42,easing:'ease-in'},
     {transform:frame(floor,.91),opacity:.93,offset:seat},
     {transform:frame(floor,.94),opacity:.83,offset:seat+(1-seat)*.22},
     {transform:frame(floor,.89),opacity:0}],span,start,'linear');
   const accented=!!stage||primary&&ExpMotion.battlecryLanding(k,dst,start,landing,start+span);
   if(!accented){
     const halo=node(k.a.type==='skill'?'rift':'wisp');
     temp(halo,[{transform:frame(floor,.35),opacity:0},{transform:frame(floor,.94),opacity:.63,offset:.614},
       {transform:frame(floor,1.35),opacity:0}],span,start,'linear');
   }
   const pose=(y,sx,sy,pitch=0)=>'translate3d(0,'+y+'%,0) perspective(480px) rotateX('+pitch+'deg) scale('+sx+','+sy+')';
   const stats=el.querySelector('.stats');
   if(stats)stats.animate([{opacity:0},{opacity:1}],{
     duration:span*.18,delay:start+span*Math.max(.085,reveal),fill:'backwards'});
   // Keep the authored contact time. The last part of the descent
   // accelerates, then the token holds against the board before settling.
   const raise=big?-36:sheet?-21-weight*9:-12;
   const crest=big?1.24:1.075+.071*weight;
   const landingFrames=stage?.play?StageTheatre.landing(stage.play,seat,weight,dst.x>W()/2?-1:1):[
     {opacity:0,transform:sheet?pose(-14,.95,.95,5):pose(-4,.74,.74,-11),
       filter:'brightness(1.27)',easing:'cubic-bezier(.18,.58,.35,1)'},
     {opacity:1,transform:pose(raise,crest,crest,big?-11:-7),
       filter:'brightness(1.04)',offset:seat*.395,easing:'ease-in-out'},
     {transform:pose(raise*.96,crest,crest,-6),offset:seat*.525,easing:'cubic-bezier(.52,.01,.84,.39)'},
     {transform:pose(2+weight*1.5,1.022+.019*weight,.971-.028*weight,4),
       filter:'brightness(1.16)',offset:seat},
     {transform:pose(2,1.023,.967,3),filter:'brightness(1.04)',offset:seat+(1-seat)*.245,easing:'cubic-bezier(.11,.69,.3,1)'},
     {transform:pose(-.66,1,1.006,-.55),filter:'brightness(1)',offset:seat+(1-seat)*.68,easing:'ease-in-out'},
     {opacity:1,transform:pose(0,1,1),filter:'brightness(1)'}
   ];
   // The halo and ripple mark contact. Avoid filtering the entire moving
   // portrait every frame in WebKit, keeping all landing timings unchanged.
   if(touchBridge||stage?.film)for(const key of landingFrames)delete key.filter;
   if(reveal){
     for(const key of landingFrames)delete key.opacity;
     el.animate([{opacity:0},{opacity:1}],{duration:Math.min(100,span*.23),delay:start+span*reveal,fill:'backwards'})
   }
   const body=el.animate(landingFrames,{duration:span,delay:start,easing:'linear',fill:'backwards'});
   if(primary&&relaxed&&k.cryReady&&!k.volley&&!k.s.choice&&k.s.phase==='battle'&&
      !k.events.some(e=>e.type==='ability')){
     // Launch during the last rebound, never before seat contact.
     k.cryCue={body,at:Math.max(landing,start+span-mul(180,k.speed))};
   }
   if(!step){
     // Anchor sound and haptics to the compositor's clock. A busy
     // main thread can delay the first displayed frame after release.
     if(primary&&!k.n&&landing>126)cue(landing-112,()=>{
       if(playing===k&&heft)arenaPulse('brace')
     });
     const contact=()=>{
       if(playing!==k||run?.s!==k.s||!motion()||!el.isConnected)return;
       if(primary&&!k.n)arenaPulse(heft?'heavy':weight>.46?'hit':'land');
       S.fx('seat',weight,Math.max(-.56,Math.min(.56,(dst.x/W()-.5)*1.5)));
       if(primary&&!big&&!drag?.moving){
         const floorLayer=$('.stageBoard'),dy=height*(.0023+.0051*weight);
         // Cover the top and bottom edges while the table gives under the piece.
         const sink=y=>'translateY('+y+'px) scaleY('+(1+2.1*Math.abs(y)/height)+')';
         floorLayer?.animate([{transform:sink(0)},{transform:sink(dy),offset:.135},
           {transform:sink(-dy*.34),offset:.406},{transform:sink(0)}],
           {duration:165+78*weight,easing:'ease-out'})
       }
     };
     body.ready.then(()=>cue(Math.max(0,landing-(body.currentTime||0)),contact),()=>{})
   }
   if(!stage)dust(floor,speed,landing,massive?1.43:primary?1.1:.7);
   if(!stage&&(primary||!step)){
     const ripple=node('ripple');
     temp(ripple,[{transform:frame(floor,.15),opacity:0},
       {transform:frame(floor,.64),opacity:.94,offset:.26},
       {transform:frame(floor,massive?1.43:1.03),opacity:0}],mul(257,speed),landing,'ease-out');
   }
   if(!big&&!accented&&(rare||primary))pop(floor,rare?'#ffe887':'#ffa043',k.speed,rare?.73:.47,landing);
   return landed(body)
 }
 async function deploy(k){
   const {a,c,events,n,old,speed}=k;
   if(a.type!=='play'||!['unit','location'].includes(c.type))return;
   const e=events.find(e=>e.type==='summon'&&e.side===n&&E.sameCard(e.id,c.id));
   if(!e)return;
   const row=$('.battle .z'+n),gap=row?.querySelector('.handGap');
   if(!row)return;
   const token=document.createElement('div');
   token.className='unit piece r'+c.rarity+(c.type==='location'?' place':'')+(c.golden?' golden':'')+(c.guard?' guard':'')+(c.shield?' shield':'');
   token.setAttribute('aria-label',c.name);
   token.setAttribute('aria-hidden','true');
   // The arrival shows the printed face until the battlecry resolves, but
   // the shimmer and wind already belong to this specific summoned unit.
   token.innerHTML=Pieces.body(c,{...c,uid:e.target});
   if(gap)gap.replaceWith(token);
   else row.insertBefore(token,row.children[a.pos]||null);
   const root=shell.getBoundingClientRect();
   const next=[...row.querySelectorAll('[data-uid]')].map(el=>({el,uid:+el.dataset.uid,...mark(el,root)}));
   const dst={el:token,...mark(token,root)};
   for(const pos of next){
     if(old.has(pos.uid))slideUnit(pos.el,old.get(pos.uid),pos,speed);
     old.set(pos.uid,pos);
   }
   old.set(e.target,dst);
   if(!k.hidden&&!CardStage.openingOnly(c))EntranceVoice.play(c);
   const settled=arrive(token,dst,k,0,true);
   k.from=dst;
   if(CardStage.openingOnly(c))return settled;
   // A volley emits its own projectiles from the landed token.
   if(k.volley?.rows.some(r=>r.uid===e.target))return settled;
   // A battlecry beam only reaches pieces affected by the action. The
   // hand and subsequent summons use this same position as their origin.
   const targets=new Set();
   for(const action of events.slice(events.indexOf(e)+1)){
     if(k.deckFX?.held.has(action)||k.volley?.held.has(action)||!['damage','heal','armor','buff','freeze','shield','death'].includes(action.type))continue;
     const to=old.get(action.target);
     if(!to||to===dst||targets.has(to)||targets.size>=5)continue;
     targets.add(to);
   }
   if(!targets.size&&k.cryStats&&k.cryCue&&old.has(a.target)){
     const after=E.entity(k.s,a.target);
     if(after&&Object.keys(k.cryStats).some(key=>after[key]!==k.cryStats[key]))
       targets.add(old.get(a.target));
   }
   if(targets.size&&k.cryCue)await beat(k.cryCue.body,k.cryCue.at,settled);
   else await settled;
   if(!motion())return settled;
   const crySpeed=speed*pace.cry;
   if(!CardStage.subtle(c)&&ExpMotion.cry({...k,speed:crySpeed},dst,targets)){
     if(targets.size)await Promise.all([settled,wait(mul(213+15*(targets.size-1),crySpeed))]);
     return
   }
   for(const to of targets){
     const hostile=to.el?.closest('.z'+(1-n)+',.h'+(1-n));
     const tint=hostile?'#ff6f32':'#76ffde';
     const ms=mul(n?194:183,crySpeed);
     for(let i=0;i<3;i++){
       const ray=node('pulse');ray.style.setProperty('--glint',tint);
       temp(ray,path(12,u=>{
         const p=curve(dst,to,u*u,0,-dst.h*.48);
         return {transform:frame(p,(1-i*.25)*(.78+.35*Math.sin(u*Math.PI))),opacity:i?.62:.96};
       }),ms,ms*i*.095,'linear');
     }
   }
   if(targets.size){
     flare(dst,speed);
     await Promise.all([settled,wait(mul(n?211:197,crySpeed))]);
   }
 }
 // Board pieces keep identity across the render. Move survivors from their
 // previous coordinates, avoiding a snap when a gap opens or a body dies.
 // Only the real resummon event can start this transition. Copies and
 // ordinary resurrection of the same card keep their normal arrival.
 function rise(el,dst,gone,speed,delay){
   const ms=mul(309*pace.summon,speed),source=gone||dst;
   const rim=fitted('rebirthEcho',{w:dst.w,h:dst.h});
   temp(rim,path(12,t=>{
     const pt=curve(source,dst,smooth(t),0,-dst.h*.34);
     return {transform:frame(pt,.51+.74*Math.sin(t*Math.PI*.72),-11+11*t),opacity:1-t*t};
   }),ms,delay,'linear');
   const scale=(dy,v)=>'translateY('+dy+'%) scale('+v+')';
   const up=el.animate([
     {transform:scale(19,.42),opacity:0,filter:'brightness(2)',easing:'ease-out'},
     {transform:scale(-13,1.1),opacity:1,filter:'brightness(1.54)',offset:.52,easing:'ease-in'},
     {transform:scale(2,.98),opacity:1,filter:'brightness(1.09)',offset:.85},
     {transform:scale(0,1),opacity:1,filter:'brightness(1)'}
   ],{duration:ms,delay,fill:'backwards'});
   cue(delay,()=>S.fx('revive'));
   return landed(up);
 }
 function settleBoard(k){
   const {n,a,speed,old,c,events}=k;
   const moves=[];
   let index=0;
   const root=shell.getBoundingClientRect();
   const pieces=$$('main .unit[data-uid]').map(el=>({el,origin:old.get(+el.dataset.uid),dst:mark(el,root)}));
   for(const {el,origin,dst} of pieces){
     if(!origin){
       const entry=events.find(e=>e.type==='summon'&&e.target===+el.dataset.uid);
       const delay=Math.round(Math.min(index++,4)*72*speed);
       moves.push(entry?.rebornOf!=null?rise(el,dst,old.get(entry.rebornOf),speed,delay):
         arrive(el,dst,k,deckScene.arrival(k,entry,dst,delay)));
       continue;
     }
     deckScene.status(k,el,dst,+el.dataset.uid);
     if(origin.el===el){
       const slide=slideUnit(el,origin,dst,speed);
       if(slide)moves.push(landed(slide));
       continue
     }
     Pieces.settle(el,origin.el,speed);
     const changed=origin.el.getAttribute('aria-label')?.split(' ')[0]!==el.getAttribute('aria-label')?.split(' ')[0];
     const slide=slideUnit(el,origin,dst,speed);
     if(slide)moves.push(landed(slide));
     const art=el.querySelector('.portrait,.art');
     if(changed&&art){
       const actor=E.entity(k.s,+el.dataset.uid);
       if(!CardStage.subtle(actor?.id)||actor&&C(actor.id)?.code&&StageScore.cue(C(actor.id).code,'change'))ExpMotion.event(k,actor?.id,'change',dst,{ms:356*speed,side:actor?.side});
       art.animate([{transform:'perspective(350px) rotateY(-80deg)',filter:'brightness(2.5)'},
        {transform:'perspective(350px) rotateY(0)',filter:'brightness(1)'}],{duration:mul(250,speed),easing:glide});
     }else if(art&&el.classList.contains('ice')!==origin.el.classList.contains('ice')){
       pop(dst,'#a4eeff',speed,.56);
       art.animate([{filter:'brightness(1.8) saturate(.32)'},{filter:'brightness(1)'}],{duration:mul(276,speed)});
     }
   }
   for(const e of events){
     if(e.type!=='weapon'||!e.value)continue;
     const blade=$('.h'+e.side+' .blade');
     if(!blade)continue;
     const pt=mark(blade);
     if(k.card&&c?.type==='weapon'){
       temp(k.card,[{transform:frame(k.from,k.scale)},{transform:frame(pt,.31,16),opacity:0}],mul(215,speed));
       k.card=null;
     }
     if(!k.weapon||!k.weapon.id||k.weapon.id!==e.id||a.type==='play'){
       moves.push(landed(anim(blade,[{opacity:0,transform:'scale(.25) rotate(-110deg)'},{opacity:1,transform:'scale(1.22) rotate(11deg)',offset:.71},{transform:'none'}],mul(295,speed))));
       ExpMotion.event(k,e.id,'equip',pt,{ms:455*speed,side:e.side});
       flare(pt,speed);S.fx('clang')
     }else anim(blade,[{filter:'brightness(2.1)'},{filter:'brightness(1)'}],mul(270,speed));
   }
   // A magnetic fusion, transformation or instant destroy has no new uid.
   if(k.card){
     const anchor=k.at(k.positions[n][a.pos]);
     if(c?.magnetic&&anchor)pop(anchor,'#58c4ff',speed);
     dissolve(k)
   }
   return Promise.all(moves);
 }
 // Preview the excavated card as the first missile leaves. The real hand
 // stays intact for queued input until render() reconciles the final slots.
 function showTreasure(k,e,source){
   if(!motion()||!isMatch())return;
   const n=e.side,root=shell.getBoundingClientRect();
   const el=cardEl(e.id,!!n),stand=n?{x:root.width*.32,y:root.height*.19}:readingPoint(false);
   if(!n){
     const right=Math.max(0,...k.positions[1].map(uid=>{
       const p=k.at(uid);return p?p.x+p.w*.5:0
     }));
     stand.x=Math.min(root.width-root.height*.18,Math.max(stand.x,right+root.height*.17))
   }
   const amount=k.treasures?.size||0;
   const last=handPose(hand(n).at(-1),n,root);
   const dest=last?{x:last.x+(n?-1:1)*root.height*(.034+amount*.044),y:last.y}:stand;
   const z=last?last.height/(root.height*.53):.45,angle=last?.angle||0;
   el.landingHeight=z*root.height*.53;el.landingAngle=angle;
   (k.treasures??=new Map()).set(e,el);
   el.classList.add('digReward');el.dataset.id=n?'':e.id;
   S.fx('draw');
   anim(el,path(52,t=>{
     const rise=1-(1-Math.min(1,t/.35))**3,fall=smooth(Math.max(0,(t-.74)/.26));
     const pos=mix(curve(source,stand,rise,0,-root.height*.065),dest,fall);
     const zoom=n?.48:.93;
     return {transform:frame(pos,(.11+(zoom-.11)*rise)*(1-fall)+z*fall,angle*fall-17*(1-rise),69*(1-rise)),
       opacity:Math.min(1,t*9)}
   }),mul(n?827:1210,k.speed),0,'linear')
 }
 function render(k){
   // Drag release can overlap the fan closing. Sample that fan immediately
   // before swapping the board rather than rewinding to the release frame.
   // Reuse one shell rect per synchronous layout pass. The board may
   // have resized during a flight, so resample after the DOM swap.
   const prior=motion()&&shell.getBoundingClientRect();
   const rows=prior?[hand(0),hand(1)]:[[],[]];
   const handBefore=rows.map((cards,n)=>k.events.some(e=>e.type==='handExchange'&&e.side===n)?[]:cards.map(el=>handPose(el,n,prior)));
   deckScene.clearExchange(k);
   // Read the entire fan before cancelling any of its transforms. Reused
   // nodes must report their resting positions on the next layout pass.
   rows[0].forEach(HandUI.fanMotion.settle);
   if(k.treasures){
     for(const [e,el] of k.treasures){
       if(prior)handBefore[e.side].push({...mark(el,prior),angle:el.landingAngle,height:el.landingHeight});
       el.remove()
     }
   }
   const previous=k.events.some(e=>e.type==='secret')?[0,1].map(n=>$$('.h'+n+' .conditions .secret').length):null;
   const held=drag?.early&&drag.moving?sel:null;
   if(held)sel=null;
   for(const j of arrivals)if(j.s===k.s){
     j.slot=k.hands[j.n]()?.indexOf(j.slot)??-1;
     if(j.slot<0){j.travel?.cancel();landedCard(j)}
   }
   playing=null;
   drawBattle(true);
   if(held&&drag)sel=held;
   last=k.s;
   if(!motion())return;
   if(previous)SecretUI.arrive(previous,k.speed);
   // Read the final fan before changing any transforms. Move each card
   // from its previous art centre and angle, including survivors of a draw.
   const shifts=[],changed=[],root=shell.getBoundingClientRect();
   for(const n of [0,1]){
     const old=handBefore[n],current=hand(n);
     const slots=k.hands[n]();
     let index=0,i=0;
     for(const el of current){
       if(n===k.n&&k.c&&k.a.type!=='forge'&&k.a.type!=='prepare'&&index===k.a.index)index++;
       const slot=slots?.[i++];
       const before=old[slots?(Number.isInteger(slot)?slot:-1):index++];
       if(!before)continue;
       const after=handPose(el,n,root),box=n?after:mark(el,root);
       if(!box.h||!after.height)continue;
       if(!n&&before.card?.code===after.card?.code&&after.card?.type==='unit'&&
          (before.card.atk!==after.card.atk||before.card.hp!==after.card.hp))changed.push(el);
       const dx=before.x-after.x,dy=before.y-after.y,da=before.angle-after.angle;
       const dz=before.height/after.height-1;
       if(Math.abs(dx)+Math.abs(dy)+Math.abs(da)<.25&&Math.abs(dz)<.01)continue;
       // Both stocks now rotate around their own centres. Retain the
       // opponent's downward fan offset while the remaining backs close.
       const pivot=n?'50% 50%':(after.x-box.x+box.w/2)+'px '+(after.y-box.y+box.h/2)+'px';
       const pose=t=>({
         transformOrigin:pivot,
         transform:(n?'translateY(var(--fall,0px)) ':'')+'translate3d('+dx*t+'px,'+dy*t+'px,0) rotate('+((n?after.angle:0)+da*t)+'deg) scale('+(1+dz*t)+')'
       });
       shifts.push({el,n,frames:[pose(1),pose(0)]});
     }
   }
   for(const {el,n,frames} of shifts){
     const a=el.animate(frames,{duration:mul(283,k.speed),easing:spring});
     if(!n)HandUI.fanMotion.track(el,a);
   }
   // One small lift per changed face. No extra turn delay or new hit target.
   for(const el of changed)el.animate([
     {translate:'0 0',filter:'brightness(1)'},
     {translate:'0 -5%',filter:'brightness(1.36)',offset:.33},
     {translate:'0 0',filter:'brightness(1)'}
   ],{duration:mul(480,k.speed),easing:'ease-out'});
   const gem=$('.h'+k.s.active+' .manaCount');
   if(gem&&k.a.type==='end'){
     tempGlow(gem,k.speed);
   }
 }
 function tempGlow(el,speed){
   const a=anim(el,[{filter:'brightness(2.4)',transform:'scale(1.21)'},{filter:'brightness(1)',transform:'scale(1)'}],mul(260,speed));
   a.finished.then(()=>a.cancel(),()=>{});
 }
 // A counter is logged immediately after the play it stopped. In particular
 // Oh My Yogg! may then generate another play with a counter of its own.
 const counters=new Set(['AV_226','EX1_287','MAW_006','DMF_236']);
 function markCounters(k){
   const stopped=k.counteredPlays=new Set();
   let primary;
   for(const [i,e] of k.events.entries()){
     if(e.type!=='play'&&e.type!=='secret')continue;
     if(k.a.type==='play'&&e.side===k.n)primary??=e;
     const next=k.events[i+1];
     if(next?.type==='reveal'&&next.side!==e.side&&
        (next.countered||counters.has(C(next.id)?.code?.replace(/^CORE_/,''))))stopped.add(e);
   }
   k.countered=stopped.has(primary);
   k.deferredPlay=k.a.type==='play'&&!primary&&k.s.choice?.mode==='rewind';
 }
 // Build the rail from events that really resolved, including nested casts.
 // Secret identities on the opposing side never enter the public queue.
 function publicQueue(k){
   const out=[];
   for(const e of k.events){
     const c=e.id==null?null:C(e.id);
     if(!c)continue;
     const who=e.side?'对手':'我方';
     if(e.autoCast&&!e.fromDeck&&!(e.side&&c.secret)){
       out.push({...e,countered:k.counteredPlays?.has(e),title:who+(k.counteredPlays?.has(e)?' · 被反制':' · 自动施放')});
     }else if(e.loss||e.type==='discard'){
       out.push({...e,title:who+(e.zone||'手牌')+' · '+(e.loss||'弃掉')});
     }
   }
   return out;
 }
 // Auto-casts already have a dedicated display. A card moving into a
 // hand should not replay its entrance. Keep the full event list for
 // damage, playback, game history and the next decision.
 function secondaryTriggers(k){
   const events=k.events.filter(e=>!e.autoCast&&!deckScene.drawn(e)&&!(e.type==='gain'&&CardStage.subtle(e.id)));
   return ExpMotion.triggers(events.length===k.events.length?k:{...k,events});
 }
 async function showPublic(k,queue,opening){
   if(!queue.length||k.preview)return;
   const many=queue.length,root=shell.getBoundingClientRect();
   for(const [i,e] of queue.entries()){
     if(view!=='match'||run?.s!==k.s||document.hidden||opening?.stopped)break;
     const c=C(e.id),loss=!!e.loss||e.type==='discard',side=e.side;
     const target=e.focus&&$('.battle .h'+side+' '+e.focus);
     const pt=mark(target,root)||k.at?.(e.target)||
       mark($('.battle .h'+side+' .hero'),root)||center(.5,side?.26:.74);
     const spot=readingPoint(true),scale=opening?1.05:.95;
     spot.y=H()*.45;
     const timing=opening?(many>3?990:1320):many===1?1120:many<=5?803:many<=10?652:473;
     const ms=timing*Math.max(.84,Math.min(1,k.speed));
     const sheet=cardEl(e.id);
     sheet.classList.add('mv-public',opening?'mv-opening':loss?'mv-loss':'mv-cast');
     sheet.dataset.code=c.code||'';
     const caption=document.createElement('div');
     caption.className='mv-caption';
     const line=document.createElement('b');
     line.textContent=c.name;
     const tag=document.createElement('span');
     tag.textContent=(opening?(side?'对手 · ':'我方 · '):'')+e.title+(many>1?'  '+(i+1)+' / '+many:'');
     caption.append(line,tag);sheet.append(caption);
     const stand=frame(spot,scale);
     sheet.style.transform=stand;
     try{
       if(!motion()){
         if(!opening)await wait(Math.min(707,ms));
         continue;
       }
       const from=loss?mark($('.battle .h'+side+' .pile'),root):null;
       const initial=from?mix(spot,from,.5):{x:spot.x-H()*.053,y:spot.y+H()*.04};
       const end=loss?{x:spot.x,y:spot.y+H()*.04}:mix(spot,pt,.29);
       const steps=[
         {transform:frame(initial,.41,-8),opacity:0,easing:'cubic-bezier(.14,.61,.27,.98)'},
         {transform:frame(spot,scale*1.035,1),opacity:1,offset:.18},
         {transform:stand,opacity:1,offset:.29},
         {transform:stand,opacity:1,offset:.82,easing:'ease-in'},
         {transform:frame(end,loss?.52:.63,loss?8:-4),opacity:0}
       ];
       if(opening){
         const spec=CardStage.get(k,e.id);
         const scene={...spec,kind:spec?.kind==='dust'?'spark':spec?.kind||'spark',d:ms,hit:ms*.52,s:spec?.s||e.id};
         CardStage.start(k,e.id,pt,scene,{unit:true,opening:true,side,hit:scene.hit});
         const focus=e.focus==='.manaCount'?$$('.battle .manaCount'):[target];
         for(const el of focus)if(el)opening.play(el,[
           {filter:'brightness(1)'},{filter:'brightness(2.6) drop-shadow(0 0 5px #fff7a2)',offset:.47},
           {filter:'brightness(1)'}],ms*.64,ms*.22);
         EntranceVoice.play(c);S.fx('summon',.62);
         await opening.play(sheet,steps,ms,0,'linear');
       }else{
         if(e.autoCast&&!e.countered){
           const spec=CardStage.get(k,e.id);
           if(spec)CardStage.start(k,e.id,pt,{...spec,d:ms,hit:ms*.53},{side,hit:ms*.53,power:.74});
         }
         S.fx(loss?'pick':'spell',.55);
         await landed(anim(sheet,steps,ms,0,'linear'));
       }
     }finally{sheet.remove()}
   }
 }
 const deckScene=deckMotion({H,hand,handPose,center,mix,curve,path,frame,smooth,cardEl,temp,landed,beat,wake,polish,motion,impacts});
 // Opening draws normally bypass Motion.play. Their result already appears
 // on the first board, so only play the explicit trips to/from the stack.
 async function openingDeck(s,opening){
   const k={s,events:s.events,opening,n:s.first,speed:1,at:uid=>mark(getUnit(uid)),lastVitals:new Map()};
   k.deckFX=deckScene.plan(k);
   if(!k.deckFX.items.length)return s.events;
   await deckScene.play(k);
   return s.events.filter(e=>!deckScene.drawn(e))
 }
 async function play(k){
   const {n,s,c,a,speed}=k;
   const events=k.events=s.events.slice();
   markCounters(k);
   const publicCards=publicQueue(k);
   if(!k.hidden&&!k.countered&&!k.deferredPlay&&a.type==='play'&&c){
     const landed=events.some(e=>e.side===n&&(e.type==='summon'||e.type==='weapon'&&e.value)&&E.sameCard(e.id,c.id));
     if(!CardStage.openingOnly(c)&&((landed&&(!motion()||c.type==='weapon'))||c.type==='hero'))EntranceVoice.play(c);
   }
   if(!k.hidden&&a.type==='choose')for(const e of events){
     if(e.type==='summon'&&events.some(v=>v.type==='play'&&!k.counteredPlays.has(v)&&v.side===e.side&&E.sameCard(v.id,e.id))){
       if(!CardStage.openingOnly(e.id))EntranceVoice.play(C(e.id));break
     }
   }
   const drawFirst=a.type==='skill'&&k.skill.job==='术士'&&events.findIndex(e=>e.type==='draw')>=0;
   const turn=events.find(e=>e.type==='turn');
   // Retire a prior reading copy before starting the next public action.
   const replaceRail=!n||a.type==='play'||a.type==='skill'||a.type==='blood'||a.type==='end'||s.phase==='over';
   for(const sheet of fx.querySelectorAll(replaceRail?'.readCopy,.secretRail':'.readCopy')){
     if(!motion())sheet.remove();
     else temp(sheet,[{opacity:getComputedStyle(sheet).opacity},{opacity:0}],mul(117,speed));
   }
   if(!motion()){
     S.fx(k.countered||k.deferredPlay?'pick':c?c.hp?'summon':'spell':a.type==='end'?'turn':a.type==='choose'?'pick':a.type==='blood'?'skill':a.type);
     if(n&&c&&!k.hidden&&!document.hidden){
       const el=cardEl(c.id);el.style.transform=frame(readingPoint(true),1.3);
       await wait(mul(670,speed));el.remove()
     }
     await showPublic(k,publicCards);
     if(s.phase!=='over')render(k);
     else await ArenaFinale.show(s);
     for(const e of events)if(e.type==='fatigue'||e.type==='burn'&&!e.loss)say(e.text);
     return;
   }
   // Resolve damage feedback on the spell's collision frame. impacts()
   // de-duplicates events also visited by the common end-of-action pass.
   playing=k;
   const faces=prepareArrivals(events);
   ExpMotion.prepare(k);
   k.volley=Volley.plan(k);
   k.deckFX=deckScene.plan(k);
   k.retired=new Set();
   const scattering=[],wipe=events.filter(e=>e.type==='death').length>=2;
   // Surviving neighbours can move as soon as the silhouette splits.
   // Keep the full sequence for summons, rebirth, choices and triggers.
   const swing=a.type==='attack'&&a.from>=2&&a.target>=2&&
     events.every(e=>['attack','damage','shield','armor','death'].includes(e.type));
   const direct=a.type==='play'&&c?.type==='spell'&&
     events.filter(e=>e.type==='damage').length===1&&
     events.every(e=>['play','damage','draw','death'].includes(e.type));
   const closeRanks=(swing||direct)&&!k.volley&&!s.choice&&s.phase==='battle'&&
     events.some(e=>e.type==='death'&&(s.p[e.side].board.length||direct&&events.some(v=>v.type==='draw')));
   k.retire=uid=>{
     if(k.retired.has(uid))return;
     const death=events.find(e=>e.type==='death'&&e.target===uid);
     const gone=k.at(uid);
     if(!death||!gone||!gone.el?.isConnected||!motion())return;
     k.retired.add(uid);
     for(const star of fx.querySelectorAll('[data-burst="'+uid+'"]')){
       if(star.readThroughDeath&&star.sequence===k.bursts)continue;
       star.animate([{opacity:1},{opacity:0}],{duration:mul(155,speed),fill:'forwards'}).onfinish=()=>star.remove()
     }
     ExpMotion.event(k,death.id,'death',gone,{ms:(pace===normal?615:418)*speed,side:death.side});
     const burst=breakApart(gone.el,gone,speed,false,wipe);
     if(burst&&pace===normal){
       const done=landed(burst);
       scattering.push(closeRanks?beat(burst,mul(pace.shards*.32,speed),done):done);
     }
   };
   k.showTreasure=(e,source)=>showTreasure(k,e,source);
   if(!drawFirst)k.contact=(list,meta)=>impacts(k,list,meta);
   k.lastVitals=new Map();
   for(const e of events)if(['damage','heal','armor','buff'].includes(e.type))
     k.lastVitals.set(e.target,e);
   try{
     revealPlay(k);
     if(c||a.type==='skill'){
       const gem=$('.h'+n+' .manaCount'),p=s.p[n];
       if(gem){Harbor.spend(gem,p,speed);tempGlow(gem,speed)}
     }
     if(c){
       if(n||!k.surface)S.fx('pick');
       await lift(k);
     }
     for(const e of events.filter(e=>e.type==='reveal').slice(0,3)){
       await Harbor.reveal(cardEl(e.id),e.side,speed);
     }
     if(a.type==='attack'){
     // Triggered abilities and revealed traps share the attack's public log.
     // The initial exchange already has a dedicated contact animation.
     await strike(k);
     await deckScene.play(k);
     await showPublic(k,publicCards);
     secondaryTriggers(k)
   }
     else{
       if(k.countered||k.deferredPlay){
         dissolve(k);
         if(k.countered)await Sorcery.cast(k);
       }else if(a.type==='skill'||a.type==='blood'){
         if(n)await wait(mul(343,speed));
         S.fx('skill');await Sorcery.power(k)
       }else if(a.type==='play'&&c?.type==='spell'){
         S.fx('spell');dissolve(k);formTide(k);await Sorcery.cast(k)
       }else if(a.type==='play'&&c?.code==='WW_0700'){
         dissolve(k);S.fx('spell');
         if(motion())await StageWest.play(k,anim,landed)
       }else if(a.type==='location'||a.type==='launch'||a.type==='play'&&c?.type==='hero'){
         dissolve(k);S.fx('spell');
         if(!(c?.type==='hero'&&CardStage.event(k,c,'main',k.at(n))))pop(k.from,'#75ccff',speed,1.35);
         await wait(mul(215,speed))
       }else if(a.type==='end'){
         S.fx('turn');
         const el=$('.middle .end');
         // Swap the two sides at their shared edge. An outgoing animation
         // cannot continue on the new button once the board is committed.
         const half=mul(155,speed);
         if(el&&turn&&events.every(e=>['turn','draw'].includes(e.type))){
           k.turnEdge=anim(el,[
             {transform:'perspective(360px) rotateX(0deg)'},
             {transform:'perspective(360px) rotateX(90deg)'}
           ],half,0,'cubic-bezier(.38,0,.72,.55)');
           await landed(k.turnEdge);
         }else await wait(half)
       }else if(a.type==='choose'&&!n){
         S.fx('pick');
         const bench=$('.workLayer.decided .workBench');
         if(bench)await landed(bench.getAnimations()[0]);
         const el=$('.discover [data-a="discover:'+a.index+'"]');
         if(el){
           el.classList.add('chosen');
           el.closest('.choiceLayer')?.classList.add('decided');
           // Carry a single public selection through the board swap.
           // A deck draw, a reroll or another choice keeps its own entrance.
           const gain=events.length===1&&events[0].type==='gain'&&events[0];
           const carry=gain&&!gain.side&&!s.choice&&el.matches('.offers .pickcard')&&
             E.sameCard(gain.id,+el.dataset.id)&&k.hands[0]()?.includes(gain);
           await landed(anim(el,carry?[
             {transform:'scale(1)',easing:'ease-out'},
             {transform:'scale(1.026)',offset:.36,easing:'ease-in-out'},
             {transform:'scale(1)'}
           ]:[
             {transform:'scale(1)',opacity:1,easing:'ease-out'},
             {transform:'scale(1.026)',opacity:1,offset:.24},
             {transform:'scale(1.012)',opacity:1,offset:.8,easing:'ease-in'},
             {transform:'scale(.946)',opacity:0}
           ],carry?416:el.closest('.rewindLayer')?190:580,0,'linear'));
           if(carry&&el.isConnected)k.from={...mark(el),selected:true};
         }
       }
       if(a.type==='play'&&c&&!k.countered&&!k.deferredPlay)await deploy(k);
       await deckScene.play(k);
       await showPublic(k,publicCards);
       const pause=secondaryTriggers(events.some(e=>e.type==='ability')?{...k,speed:speed*pace.unit}:k);
       if(pause)await wait(pause);
       if(k.volley)await Sorcery.volley(k);
       if(!drawFirst){
         const delay=impacts(k);
         const pending=events.some(e=>e.type==='death'&&!k.retired.has(e.target));
         if(delay||pending)await wait(delay+mul(pending&&pace===normal?263:97,speed));
       }
     }
     if(a.type==='attack'&&k.volley){k.collision=null;await Sorcery.volley(k)}
     const dead=new Set();
     for(const e of events){
       if(e.type==='death'&&!dead.has(e.target)){
         if(k.retired.has(e.target))continue;
         k.retire(e.target);
         dead.add(e.target);
       }
       if(e.type==='weapon'&&e.value===0){
         const el=$('.h'+e.side+' .blade');
         if(el){ExpMotion.event(k,e.id,'death',mark(el),{ms:407*speed,side:e.side});S.fx('clang');breakApart(el,mark(el),speed);dead.add('blade')}
       }
       if(e.type==='burn'&&!e.loss)say(e.text)
     }
     // Death may already have started within the spell timeline. Wait
     // for only the remaining motion, in parallel even for a full wipe.
     // Debris is already animated independently in the FX layer.
     if(scattering.length)await HandUI.untilInput(s,Promise.all(scattering));
     else if(dead.size)await wait(mul(226,speed));
     if(s.phase==='over'){
       dissolve(k);
       await ArenaFinale.show(s);
       return
     }
     const oldLife=drawFirst?$('.h'+n+' .life')?.textContent:null;
     render(k);
     if(k.turnEdge){
       k.turnEdge.cancel();
       if(motion())$('.middle .end')?.animate([
         {transform:'perspective(360px) rotateX(-90deg)',easing:'cubic-bezier(.27,.47,.54,1)'},
         {transform:'perspective(360px) rotateX(4deg)',offset:.76,easing:'ease-in-out'},
         {transform:'perspective(360px) rotateX(0deg)'}
       ],{duration:mul(192,speed)});
     }
     const life=drawFirst?$('.h'+n+' .life'):null;
     if(life&&oldLife)life.textContent=oldLife;
     const settled=settleBoard(k);
     if(k.tails)resumeReturns(k);
     if(turn)Harbor.newWatch(turn.side,speed);
     // Reserve the new hand slot now. The normal turn draw leaves the
     // stack during the banner's exit, separate from opening and spell draws.
     const lead=a.type==='end'&&turn?.side===0?mul(800,speed):0;
     const arrivals=events.filter(e=>!deckScene.drawn(e)&&!k.treasures?.has(e));
     const reading=draws(arrivals,turn?.side===0?1:speed,true,k.from,lead,k.hands,k);
     // Only the board motion is a prerequisite to the next attack. Let
     // non-interactive card flights land at their full original speed.
     await Promise.all([HandUI.untilInput(s,reading,true),settled]);
     if(drawFirst){
       if(life)life.textContent=s.p[n].hp;
       impacts(k);await wait(mul(130,speed));
     }
   }finally{
     playing=null;
     deckScene.clearExchange(k);
     if(k.treasures)for(const el of k.treasures.values())el.remove();
     if(k.water)for(const el of k.water.values())el.remove();
     faces.length=0;
     k.card?.remove();
   }
 }
 return {openingDeck,showPublic,publicQueue,get pace(){return pace},setPreviewPace,steadyCamera,early,capture,play,draws,rebindDraws,previewContact:impacts,presented:s=>last===s};
})();
