// Gestures are local to this board. No costs, positions or targets are
// committed until a legal action is handed to perform().
let drag=null;
function stopDrag(){HandUI.reset()}
const HandUI=(()=>{
 let source=null,spreadState=null,hoverCard=null;
 // A pointer belongs to the finger only until release. Store accepted
 // intentions by entity, never by DOM position or by the next pointer ID.
 const pending=[];
 let wake=null;
 function markPending(){
   for(const item of pending){
     const a=item.action;
     if(a.type==='attack')getUnit(a.from)?.classList.add('queuedAttack');
     if(item.cardId!=null){
       const el=handCard(a.index);
       if(el&&+el.dataset.id===item.cardId&&!el.classList.contains('incoming')){
         item.el=el;el.classList.add('handGone')
       }
     }
   }
 }
 function discard(item){
   if(item.action.type==='attack')getUnit(item.action.from)?.classList.remove('queuedAttack');
   item.el?.classList.remove('handGone');
   item.animation?.cancel();item.surface?.remove()
 }
 function clearPending(){
   pending.forEach(discard);pending.length=0
 }
 function reset(){clearPending();cancel()}
 // Only a strike can overlap a recoil. After render, a card already in
 // hand may also interrupt the passive wait for a draw, never its flight.
 function untilInput(s,work,draw=false){
   if(s.active||s.choice||s.phase!=='battle')return work;
   const ready=()=>pending[0]?.s===s&&(draw||pending[0].action.type==='attack');
   if(ready())return Promise.resolve();
   const gate={ready};
   const signal=new Promise(resolve=>gate.resolve=resolve);
   wake=gate;
   return Promise.race([work,signal]).finally(()=>{if(wake===gate)wake=null});
 }
 // Keep the same decoded face moving on release, clear of both rows and
 // the aiming line. Lift can take it back at any point along this curve.
 function park(item,d){
   const el=item.surface=d.flight,a=d.rect,h=d.shell.height;
   const depth=pending.filter(x=>x.surface).length;
   item.el=d.el;
   item.cardId=run.s.p[0].hand[d.k];
   const b={x:clamp(a.x,d.shell.width*.5-h*.54,d.shell.width*.5+h*.54),
     y:h*(.726-.043*Math.min(depth,3)),h:h*.183,w:h*.183*256/388,angle:0,yaw:0};
   const at=t=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),w:mix(a.w,b.w,t),h:mix(a.h,b.h,t),
     angle:(a.angle||0)*(1-t),yaw:(a.yaw||0)*(1-t)});
   el.classList.replace('handFlight','queuedPlay');
   move(el,b);
   item.animation=animate(el,[{transform:transform(el,a)},{transform:transform(el,b)}],226);
   item.resume=()=>{
     const anim=item.animation,t=anim?anim.effect.getComputedTiming().progress??(anim.pending?0:1):1;
     anim?.cancel();el.classList.replace('queuedPlay','handFlight');
     return {...at(t),surface:el}
   }
 }
 // Follow exactly the reserved copy through discards and insertions.
 function committed(s,slots){
   for(let i=pending.length-1;i>=0;i--){
     const item=pending[i];
     if(item.cardId==null)continue;
     const next=slots?.indexOf(item.action.index)??-1;
     if(s===item.s&&next>=0&&s.p[0].hand[next]===item.cardId)item.action.index=next;
     else{
       pending.splice(i,1);discard(item);say('手牌已变化，后续出牌已取消')
     }
   }
 }
 function flush(){
   if(busy||drag)return false;
   while(pending.length){
     const item=pending.shift(),{action:a,s,turn}=item;
     if(document.hidden||panels.length||!isMatch()||run.s!==s||s.turn!==turn||
        s.active||s.choice||s.phase!=='battle'||autoYogg(s)){
       discard(item);clearPending();return false
     }
     const strike=a.type==='attack',p=s.p[0];
     const legal=strike?E.attackActions(s,a.from):E.actions(s);
     const next=legal.find(b=>b.type===a.type&&b.from===a.from&&b.index===a.index&&
       b.uid===a.uid&&b.target===a.target);
     // Preserve the neighbour the player saw, including a magnetic host.
     if(next&&a.pos!=null)next.pos=item.right==null?p.board.length:p.board.findIndex(u=>u.uid===item.right);
     if(!next||item.cardId!=null&&(p.hand[a.index]!==item.cardId||
        !item.el.isConnected||item.el.classList.contains('incoming')||
        a.pos!=null&&!E.positions(s,a.index).includes(next.pos))){
       discard(item);say(strike?'战场已变化，原攻击已取消':'条件已变化，后续操作已取消');continue
     }
     if(item.surface){
       capture({flight:item.surface,k:a.index,rect:item.resume()});
       sel={type:'play',k:a.index}
     }else discard(item);
     perform(next);return true
   }
   return false
 }
 function reserve(action,d){
   const s=run.s,item={s,turn:s.turn,action:{...action}};
   if(action.pos!=null)item.right=s.p[0].board[action.pos]?.uid;
   if(d.flight){clearGap(d,true);park(item,d)}
   pending.push(item);
   if(action.type==='attack')getUnit(action.from)?.classList.add('queuedAttack');
   if(wake?.ready())wake.resolve();
   flush()
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const canMove=()=>data.opt.motion&&!reduced.matches;
 const expanded=s=>spreadState===s;
 // Keep the printed face and current cost in a single rotating
 // plane. Motion and Opener also read the resolved angle from the button.
 function arc(i,n,open){
   const offset=i-(n-1)/2;
   const fraction=n>1?offset*2/(n-1):0;
   const slope=open?Math.min(24,(n-1)*6):[0,0,2,4.5,15][n]??24;
   const drop=open?Math.min(6.3,(n-1)**2*.39):Math.min(3.25,(n-1)**3*.052);
   return {angle:(fraction*slope).toFixed(2)+'deg',dip:(drop*fraction*fraction).toFixed(2)+'cqh'};
 }
 function cardStyle(i,n,open){
   const {angle,dip}=arc(i,n,open);
   return '--column:'+(i-(n-1)/2)+';--angle:'+angle+';--dip:'+dip;
 }
 const box=el=>el.getBoundingClientRect();
 const center=r=>({x:r.left+r.width/2,y:r.top+r.height/2});
 const inside=(r,x,y,pad=0)=>x>=r.left-pad&&x<=r.right+pad&&y>=r.top-pad&&y<=r.bottom+pad;
 const bounds=(el,s=box(shell))=>{
   const r=box(el);
   return {x:r.left+r.width/2-s.left,y:r.top+r.height/2-s.top,w:r.width,h:r.height}
 };
 const front=el=>el.querySelector('.handStock,.face,.art')||el;
 const handCard=k=>$('.handcard[data-a="hand:'+k+'"]');
 // Use the illustrated face, not the much smaller strip of clickable
 // space. Its bounding box is larger than the card when the fan tilts.
 function pose(el,root){
   const image=front(el),r=bounds(image,root);
   const transform=getComputedStyle(el).transform;
   const m=transform==='none'?new DOMMatrixReadOnly():new DOMMatrixReadOnly(transform);
   const angle=Math.atan2(m.b,m.a)*180/Math.PI;
   const t=getComputedStyle(image).transform;
   const art=t==='none'?null:new DOMMatrixReadOnly(t);
   const scale=Math.hypot(m.a,m.b);
   return {...r,w:image.offsetWidth*scale,h:image.offsetHeight*scale,
     angle:angle+(art?Math.atan2(art.b,art.a)*180/Math.PI:0)};
 }
 function origin(){
   const rect=source?.state===run?.s&&sel?.type==='play'&&source.k===sel.k?source.rect:null;
   // Motion.capture has sampled the visible neighbours. Return the spacer
   // to its actual insertion index before the real minion replaces it.
   if(source?.gap)finishGap(source.gap);
   source=null;
   return rect;
 }
 function capture(d){
   const surface=d.flight;
   source={state:run.s,k:d.k,rect:{...d.rect,surface},gap:d.gap};
   // lift() takes ownership before the next paint. Rejected, skipped or
   // reduced-motion actions leave no unclaimed artwork on the board.
   queueMicrotask(()=>{if(surface.classList.contains('handFlight'))surface.remove()});
 }
 function animate(el,frames,duration,done,easing='cubic-bezier(.18,.74,.23,1)'){
   if(!canMove()||!el.animate){done?.();return}
   const a=el.animate(frames,{duration,easing});
   if(done)a.onfinish=a.oncancel=done;
   return a;
 }
 // Sample the in-flight positions before retargeting so a change of
 // direction does not first snap the whole row to its previous endpoint.
 const transitions=new WeakMap();
 function settle(el){
   transitions.get(el)?.cancel();transitions.delete(el);
 }
 // The same cards can survive a board refresh. Track only the transform
 // owned by the fan or its reflow, leaving draws and face effects alone.
 const fanMotion={
   settle,
   track(el,animation){transitions.set(el,animation)},
   sample(el,root){
     const a=transitions.get(el);
     if(a&&a.playState!=='finished'&&a.playState!=='idle')return pose(el,root);
   }
 };
 function reflow(nodes,change,old){
   if(!nodes.length||!canMove()){change();return}
   old??=nodes.map(box);
   nodes.forEach(settle);
   change();
   const after=nodes.map(el=>box(el));
   nodes.forEach((el,i)=>{
     const a=old[i],r=after[i],x=a.left-r.left+(a.width-r.width)/2,y=a.top-r.top+(a.height-r.height)/2;
     if(!r.width||Math.abs(x)+Math.abs(y)<1)return;
     const anim=animate(el,[{transform:'translate3d('+x+'px,'+y+'px,0) scale('+a.width/r.width+','+a.height/r.height+')'},{transform:'none'}],196,null,'cubic-bezier(.2,.8,.25,1.07)');
     transitions.set(el,anim);
   });
 }
 // Close the visual gap while the released card is still flying. Leave the
 // source button and all original indices in place until Motion.render maps
 // the committed hand. An early second gesture can still identify its copy.
 function closeSlot(source){
   if(drag||!canMove()||source.parentElement.querySelector('.incoming,.handReading,.playedSlot'))return;
   fan(expanded(run.s),source)
 }
 function fan(open,spent=null){
   const holder=$('.bottomhand:not(.open)');if(!holder||!spent&&holder.classList.contains('fanOpen')===open)return;
   const cards=$$('.handcard:not(.playedSlot)').filter(el=>el!==spent);
   if(!cards.length)return;
   const prior=canMove()&&box(shell);
   const before=prior&&cards.map(el=>pose(el,prior));
   const bank=prior&&!spent&&$('.h0 .tideBank');
   const oldBank=bank&&box(bank);
   if(bank)settle(bank);
   cards.forEach(settle);
   if(spent){
     spent.classList.add('playedSlot');
     spent.parentElement.style.setProperty('--n',cards.length);
     if(!spent.nextElementSibling)cards.at(-1).style.width='var(--fan-width)';
   }
   spreadState=open?run.s:null;
   holder.classList.toggle('fanOpen',open);
   cards.forEach((el,i)=>{
     const {angle,dip}=arc(i,cards.length,open);
     if(spent)el.style.setProperty('--column',i-(cards.length-1)/2);
     el.style.setProperty('--angle',angle);el.style.setProperty('--dip',dip);
     el.setAttribute('aria-expanded',String(open));
   });
   if(!before)return;
   const r=box(shell),after=cards.map(el=>pose(el,r));
   const cardsAt=cards.map(el=>box(el));
   if(bank){
     // Carry the lower edge of the resource display with the fan. Keep
     // layout and hit regions fixed during the change of aspect ratio.
     const dst=box(bank),dx=oldBank.left-dst.left,dy=oldBank.bottom-dst.bottom;
     const size=open?.42:.88;
     const movement=animate(bank,[
       {transformOrigin:'50% 100%',transform:'translate3d('+dx+'px,'+dy+'px,0) scale(.92,'+size+')',opacity:.12},
       {transformOrigin:'50% 100%',transform:'translate3d(0,0,0) scale(1,1)',opacity:1}
     ],open?222:186,null,'cubic-bezier(.24,.23,.24,1)');
     fanMotion.track(bank,movement);
   }
   cards.forEach((el,i)=>{
     if(el.classList.contains('incoming')){
       el.dispatchEvent(new Event('fanchange'));
       return;
     }
     if(el.classList.contains('handGone')){
       returns.get(el)?.(after[i],open);
       return;
     }
     const a=before[i],b=after[i],hit=cardsAt[i];
     if(!b.w||!b.h)return;
     if(spent&&Math.abs(a.x-b.x)+Math.abs(a.y-b.y)<.3&&Math.abs(a.angle-b.angle)<.1)return;
     el.style.transformOrigin=(b.x+r.left-hit.left)+'px '+(b.y+r.top-hit.top)+'px';
     const start='translate3d('+(a.x-b.x)+'px,'+(a.y-b.y)+'px,0) rotate('+(a.angle-b.angle)+'deg) scale('+(a.w/b.w)+','+(a.h/b.h)+')';
     const duration=spent?252:(open?236:194)+Math.min(6,open?i:cards.length-i-1)*8;
     const hop=Math.min(b.h*.078,Math.hypot(a.x-b.x,a.y-b.y)*.055);
     const settleAt='translate3d('+((b.x-a.x)*.016)+'px,'+(-hop*.15)+'px,0) rotate('+((b.angle-a.angle)*.036)+'deg) scale(1.004)';
     const anim=animate(el,[
       {transform:start,easing:'cubic-bezier(.3,.13,.33,1)'},
       {transform:settleAt,offset:.83,easing:'ease-in-out'},
       {transform:'none'}
     ],duration,null,'linear');
     fanMotion.track(el,anim);
   });
 }
 // Only a tap outside the hand folds it. Pressing a visible face only reads it.
 function tap(k){
   const el=handCard(k);
   if(el&&!drag&&!sel)fan(true);
   return true;
 }
 let readingTap=false;
 // Sliding from one button to another dispatches click on the common hand.
 // Eat only that synthetic click, without delaying the next physical press.
 document.addEventListener('pointerdown',e=>{
   if(!e.isPrimary)return;
   readingTap=!!e.target.closest('.battle .track [data-history]');
   // A new physical press can follow a long press without a debounce delay.
   if(isMatch()&&e.target.closest('.battle,.choiceLayer'))ignoreClick=0;
 },true);
 document.addEventListener('click',e=>{
   if(readingTap&&(e.detail||e.pointerType)){readingTap=false;e.stopImmediatePropagation()}
 },true);
 function collapse(){clearHover();if($('.fanOpen'))fan(false)}
 // Mobile WebKit may omit a synthetic click on an empty stretch of board.
 document.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||drag||panels.length||!isMatch()||e.target.closest('button,.preview,.prompt'))return;
   collapse();
 },true);
 document.addEventListener('click',e=>{
   if(!drag&&!panels.length&&Date.now()>=ignoreClick&&!e.target.closest('.handcard'))collapse();
 },true);
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&pending.length){e.stopImmediatePropagation();reset();return}
   if(e.key==='Escape'&&!busy&&!panels.length&&(drag||$('.fanOpen'))){
     e.stopImmediatePropagation();if(drag)cancel();else collapse()
   }
 },true);

 function cardArt(k,c,cost,kind){
   const p=run.s.p[0];
   c??=C(p.hand[k]);cost??=E.cost(run.s,p,k);kind??=E.payment(run.s,p,k);
   const price=printed(c)?CardInk.cost(c,cost,kind):'';
   return printed(c)?handFace(c)+(!c.xDonor?ActiveText.face(run.s,p,c,k):"")+price:
     '<span class="heldToken">'+artOf(c)+fee(cost,kind)+'<b>'+c.name+'</b>'+stats(c)+'</span>';
 }
 function detail(d){
   if(!d||d!==drag&&d!==hoverCard||d.moving||!d.el.isConnected||panels.length||!isMatch())return;
   const unit=d.unit,c=C(unit?unit.id:run.s.p[0].hand[d.k]);
   if(!c)return;
   const pane=document.createElement('div');
   pane.className='handRead r'+c.rarity+(!unit&&d.el.classList.contains('conditionMet')?' conditionMet':'')+(d.el.classList.contains('can')&&!unit?' legalRead':'')+
     ((unit&&bounds(d.el).x<shell.clientWidth*.48)?' fromLeft':'');
   // Generated units without a printed bitmap still need self-contained rules.
   const owner=run.s.p[unit?.side??0];
   const live=unit?.location?{...c,originalId:c.originalId||c.id,durability:unit.hp}:
     unit?.hp?{...c,originalId:c.originalId||c.id,atk:unit.atk,hp:unit.hp}:c;
   const info=unit&&!c.xDonor?ActiveText.face(run.s,owner,c,-1,unit):'';
   const art=printed(c)?(unit?handFace(live)+info+CardInk.cost(c):cardArt(d.k)):PlayHistory.cardView(c);
   const panel=ActiveText.panel(run.s,owner,c,unit);
   if(panel)pane.classList.add('hasPowers');
   pane.innerHTML='<div class="readCard recordPeek">'+art+'</div>'+panel;
   if(!unit&&d.el.classList.contains('handcard')){
     const x=shell.clientWidth*(.298+.407*(d.k/Math.max(1,run.s.p[0].hand.length-1)));
     pane.style.setProperty('--read-x',clamp(x,shell.clientHeight*.37,shell.clientWidth-shell.clientHeight*.37)+'px');
   }
   const scanning=d.touch&&d.wasRead;
   fx.append(pane);d.detail=pane;d.wasRead=true;
   d.el.classList.add('handReading');
   if(!scanning)animate(pane.firstElementChild,[{opacity:.45,transform:'translateY(1%) scale(.96)'},{opacity:1,transform:'none'}],94);
 }
 function endRead(d){
   clearTimeout(d.timer);d.timer=null;
   d.detail?.remove();d.detail=null;d.el.classList.remove('handReading');
 }
 function clearHover(){
   if(hoverCard)endRead(hoverCard);
   hoverCard=null;
 }
 const fanHit=el=>el?.closest('.battle .fanOpen:not(.fanHeld) .handcard:not(.incoming,.handGone)');
 function browse(el){
   if(hoverCard?.el===el)return;
   clearHover();
   if(!el||!isMatch()||sel||panels.length)return;
   hoverCard={el,k:+el.dataset.a.split(':')[1]};
   detail(hoverCard);
 }
 function held(k,src){
   const el=document.createElement('div');el.className='handFlight';
   // Reuse already decoded art, cost, live counters and stat overlays.
   const stock=src?.querySelector('.handStock');
   if(stock)for(const child of stock.children)el.append(child.cloneNode(true));
   else el.innerHTML=cardArt(k);
   fx.append(el);return el;
 }
 const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
 const mix=(a,b,t)=>a+(b-a)*t;
 const smooth=t=>t*t*(3-2*t);
 // The lifted card has one backing layer. Finger motion changes only its
 // transform, never its layout size. No layout reads in the pointer loop.
 function transform(el,r){
   const {w,h}=el.base;
   // Match Motion.lift's projection, including the last pose of a flick.
   return 'translate3d('+(r.x-w/2)+'px,'+(r.y-h/2)+'px,0) perspective(800px) rotate('+
     (r.angle||0)+'deg) rotateY('+(r.yaw||0)+'deg) scale('+(r.w/w)+','+(r.h/h)+')';
 }
 function move(el,r,base=r){
   if(!el.base){
     el.base={w:base.w,h:base.h};
     el.style.width=base.w+'px';el.style.height=base.h+'px';
     el.style.setProperty('--carried-width',base.w+'px');
   }
   el.style.transform=transform(el,r);
 }
 function paint(d,changed=false){
   if(d!==drag)return;
   const now=performance.now(),moving=canMove();
   // First-paint timing starts after the art and insert slot are ready.
   // A synchronous layout or a cold decode must not skip the grab pose.
   if(d.lift==null){
     d.lift=now;
     // Starting a grip consumes the small motion that ended inspection.
     // Keep the face still for that transfer, then follow every new delta.
     if(d.readLift){d.pick.x-=d.dx;d.pick.y-=d.dy}
   }
   const rise=d.mouse?83:148;
   const travel=d.readLift?Math.max(0,(d.travel-.12)/.88):d.travel;
   const t=moving?clamp(Math.max((now-d.lift)/rise,travel),0,1):1;
   const ease=smooth(t);
   // Let the art finish lifting at its original pace while the contact
   // point already follows the finger. A fast flick can skip the lift.
   const grip=d.touch&&moving?smooth(clamp(Math.max((now-d.lift)/(d.readLift?113:79),travel),0,1)):ease;
   const a=d.pick,b=d.dest,dt=now-d.paintAt;
   d.paintAt=now;
   // The centre tracks the latest finger sample immediately. Only the
   // rotation has inertia. Use elapsed time so 60/120 Hz settle alike.
   const decay=moving?Math.exp(-(now-d.movedAt)/42):0;
   const follow=moving?1-Math.exp(-dt/38):1;
   d.angle=mix(d.angle,d.bank*decay,follow);
   d.yaw=mix(d.yaw,d.turn*decay,follow);
   const turning=Math.max(Math.abs(d.angle),Math.abs(d.yaw),Math.abs(d.turn)*decay,Math.abs(d.bank)*decay)>.09;
   if(!turning)d.yaw=d.angle=0;
   const size=moving&&!d.readLift?1+.009*Math.sin(Math.PI*t):1;
   // Start exactly at the visible fan angle and grab point. Only blend the
   // finger offset and screen margins, never two different pointer samples.
   // Clamping to full carry height on frame one would jump half a card.
   d.rect={x:mix(a.x+d.dx,b.x,grip),y:mix(a.y+d.dy,b.y,grip),
     w:mix(a.w,b.w,ease)*size,h:mix(a.h,b.h,ease)*size,angle:mix(a.angle,d.angle,ease),yaw:d.yaw*ease};
   // Rasterize at carry size even on a small closed hand.
   move(d.flight,d.rect,d.carry);
   if(d.arrow&&!d.deck&&(t<1||!d.aimAtRest||changed)){
     point(d,d.xx,d.yy,d.ok);
     d.aimAtRest=t===1
   }
   if(moving&&!d.releasing&&(t<1||turning))queueFrame(d);
 }
 // Only the lift and residual tilt need a clock. Never wait on this callback
 // to move the card or arrow when WebKit delivers a new pointer sample.
 function queueFrame(d){
   if(d.frame)return;
   d.frame=requestAnimationFrame(()=>{
     d.frame=0;
     if(d!==drag)return;
     if(d.flight)paint(d);
   })
 }
 const returns=new WeakMap();
 function rebound(el,to,a){
   if(!el)return;
   if(!canMove()||!to?.isConnected||!a){to?.classList.remove('handGone');el.remove();return}
   const b=pose(to),dx=b.x-a.x,dy=b.y-a.y,dist=Math.hypot(dx,dy);
   const frame=(t,lift,scale,tilt)=>({transform:transform(el,{
     x:a.x+t*dx,y:a.y+t*dy-lift,w:mix(a.w,b.w,t)*scale,h:mix(a.h,b.h,t)*scale,
     angle:mix(a.angle||0,b.angle,t)+tilt,yaw:(a.yaw||0)*Math.max(0,1-t)
   })});
   to.classList.add('handGone');
   el.classList.remove('handLegal');
   const done=()=>{returns.delete(to);to.classList.remove('handGone');el.remove()};
   let flight=animate(el,[
     {...frame(0,0,1,0),easing:'cubic-bezier(.28,.12,.57,.62)'},
     {...frame(.54,Math.min(dist*.12,b.h*.19),1.02,clamp(dx*.026,-8,8)),offset:.36,easing:'cubic-bezier(.15,.55,.31,1)'},
     {...frame(1.012,0,.981,0),offset:.78,easing:'ease-out'},
     frame(1,0,1,0)
   ],clamp(180+dist*.27,188,305),done,'linear');
   // A second tap can fold the hand during a return. Carry the visible
   // transform to the new slot before unmasking the real hand card.
   if(flight)returns.set(to,(target,open)=>{
     const current=getComputedStyle(el).transform;
     flight.onfinish=flight.oncancel=null;
     flight.cancel();
     flight=animate(el,[{transform:current},{transform:transform(el,target)}],
       open?263:218,done,'cubic-bezier(.3,.13,.33,1)');
   });
 }

 // Insertion is a visual spacer, never a real unit or a target. Use the
 // pre-drag centres when crossing neighbours; the layout itself is moving.
 function rowSnapshot(d){
   d.row=$('.z0');d.area=box(d.row);
   d.units=Array.from(d.row.querySelectorAll('.unit'));
   d.unitRects=d.units.map(box);
   d.stops=d.unitRects.map(r=>r.left+r.width/2)
 }
 function finishGap(g,remove=false){
   for(const el of g.units){
     settle(el);
     if(g.shifts.has(el)){
       el.style.removeProperty('transition');
       el.style.removeProperty('translate')
     }
   }
   if(remove)g.el.remove();
   else if(g.index!==g.at)g.row.insertBefore(g.el,g.units[g.at]||null)
 }
 function gapAt(d,pos){
   const {row,units,card,gap:prior}=d;
   const u=run.s.p[0].board[pos];
   const merge=card.magnetic&&u&&!u.dormant&&C(u.id).tribes.some(t=>t==='机械'||t==='全部');
   // A normal slot and a unit have identical width. Keep a single flex
   // spacer in the row so even a seven-slot row only lays out once. Each
   // crossing then moves only the neighbours between the old and new slot.
   if(prior&&!prior.merge&&!merge){
     const lo=Math.min(prior.at,pos),hi=Math.max(prior.at,pos);
     for(let i=lo;i<hi;i++){
       const el=units[i],shift=(+(i>=pos)-+(i>=prior.index))*prior.step;
       if(!prior.shifts.has(el)&&canMove())el.style.transition='translate 190ms cubic-bezier(.2,.78,.25,1)';
       prior.shifts.add(el);
       el.style.translate=shift+'px'
     }
     prior.at=pos;return prior
   }
   const gap=document.createElement('div');
   gap.className='handGap'+(merge?' handMerge':'')+(card.type==='location'?' handPlace':'');
   if(merge)gap.innerHTML=Pieces.portrait(card);
   if(merge){
     const r=d.unitRects[pos];
     gap.style.left=(d.stops[pos]-d.area.left)+'px';
     gap.style.width=r.width+'px';
   }
   const place=()=>{if(prior)finishGap(prior,true);row.insertBefore(gap,units[pos]||null)};
   reflow(units,place,d.openedGap?undefined:d.unitRects);
   d.openedGap=true;
   if(merge)animate(gap,[{opacity:.2,scale:'.72'},{opacity:1,scale:'1'}],156);
   const step=!merge&&units.length?box(gap).width+parseFloat(getComputedStyle(row).columnGap):0;
   return {el:gap,row,units,merge,index:pos,at:pos,step,shifts:new Set()};
 }
 function clearGap(d,animateBack=false){
   if(!d.gap)return;
   const clear=()=>{finishGap(d.gap,true);d.gap=null;d.pos=null};
   if(animateBack&&d.row.isConnected)reflow(d.units,clear);else clear();
 }
 // A slide can start after rebind(), or the finger can land mid-slide.
 // Sample only moving pieces while aiming. Leave the locked UID and raw
 // finger position untouched, including the final 7px release tolerance.
 const slides=new WeakMap();
 function trackSlide(el,animation){
   slides.set(el,animation);
   if(drag?.aim)followSlides(drag);
 }
 function followSlides(d){
   if(d.slideFrame)return;
   d.slideFrame=requestAnimationFrame(()=>{
     d.slideFrame=0;
     if(d!==drag||!d.arrow?.isConnected)return;
     let running=false,focus;
     const read=el=>{
       const a=slides.get(el);
       if(!a)return;
       if(a.playState==='running')running=true;
       else slides.delete(el);
       return box(el)
     };
     const from=!d.flight&&read(d.el);
     for(const t of d.targets){
       const rect=read(t.el);
       if(!rect)continue;
       t.rect=rect;t.mid=center(rect);
       if(d.focus===t.el)focus=t
     }
     if(focus)focusTarget(d,focus);
     if(from){d.from=center(from);point(d,d.xx,d.yy,d.ok)}
     if(running)followSlides(d)
   })
 }
 function acquireTargets(d){
   const result=[];
   for(const a of d.commits){
     if(a.target==null)continue;
     const el=getUnit(a.target);if(!el)continue;
     const rect=box(el);
     result.push({el,action:a,rect,mid:center(rect),marked:el.classList.contains('target')})
   }
   if(slides.has(d.el)||result.some(t=>slides.has(t.el)))followSlides(d);
   // Only a legal hero target needs the side offset. Reacquire its
   // bounds with the other targets after a queued board replacement.
   d.home=d.card?.type==='spell'&&result.find(t=>t.action.target===0);
   if(d.home)d.homeSide??=d.x<d.home.mid.x?-1:1;
   return result
 }
 function rebind(d){
   // The pointer capture belongs to main, which survives the board swap.
   // Keep the lifted artwork and exact finger pose while relinking the DOM.
   const el=d.type==='play'?handCard(d.k):getUnit(d.k);
   if(!el||d.early.id!=null&&+el.dataset.id!==d.early.id)return;
   endRead(d);
   d.el=el;d.early=null;
   if(!d.moving)return;
   const previousTarget=d.focus?.dataset.uid;
   d.gap=null;
   if(d.flight){
     d.pile=$('.h0 .pile');d.pileRect=box(d.pile);
     d.el.classList.add('handGone');
     d.el.closest('.bottomhand').classList.add('fanHeld');
     if(d.other)d.pile.classList.add('handPile');
     if(d.places.length){
       rowSnapshot(d);
       d.pos=null;
     }
   }
   if(d.aim){
     d.from=center(box(d.el));
     d.targets=acquireTargets(d);
     // render() builds this board without a selection. A preserved target
     // class is ours to remove on release even if the DOM survived.
     d.targets.forEach(t=>{t.marked=false;t.el.classList.add('target')});
     if(d.home)d.home.el.classList.add('castClear');
     d.el.classList.add('handCasting')
     if(d.lockedHit){
       d.reflowHit=d.lockedHit;
       const hit=d.targets.find(t=>t.action.target===d.lockedHit.uid);
       focusTarget(d,hit);
       point(d,d.xx,d.yy,!!hit)
     }else if(previousTarget!=null){
       focusTarget(d,d.targets.find(t=>t.el.dataset.uid===previousTarget))
     }
   }
 }
 function update(){
   clearHover();
   if(pending.length){
     if(pending[0].s!==run.s||pending[0].turn!==run.s.turn||run.s.choice||run.s.active)clearPending();
     else markPending()
   }
   if(drag?.early)rebind(drag);
   if(drag&&!drag.el.isConnected)cancel();
   if(!sel||sel.type!=='play'||source?.state!==run.s)source=null;
   // A board refresh (for example the other player drawing) should not
   // fold a fan that the player is reading.
   const row=$('.bottomhand:not(.open) .hand');
   if(!row||!row.querySelector('.handcard')||!expanded(run.s))spreadState=null;
   row?.parentElement.classList.toggle('fanOpen',!!spreadState);
   const open=String(!!spreadState);
   $$('.handcard').forEach(el=>{if(el.getAttribute('aria-expanded')!==open)el.setAttribute('aria-expanded',open)});
 }
 function blockedReason(k){
   const s=run.s,p=s.p[0],c=C(p.hand[k]),price=E.cost(s,p,k),resource=E.payment(s,p,k);
   const turns=E.locked(p,k);
   if(turns)return '被困 '+turns+' 回合';
   if(resource==='armor'&&price>p.armor)return '护甲不足';
   if(resource==='mana'&&price>p.mana)return '法力值不足';
   if(resource==='corpses'&&price>p.corpses)return '残骸不足';
   if(resource==='hp'&&price>=p.hp||resource==='enemyHp'&&price>=s.p[1].hp)return '生命值不足';
   if((c.hp||c.type==='location')&&p.board.length>=E.boardLimit)return '战场已满';
   return '条件不满足';
 }
 function dragStart(d){
   // A queued drag can start midway through a heavy impact. Get the
   // stationary geometry before capturing slots, reticle and finger pose.
   Motion.steadyCamera(true);
   const cards=d.type==='play';
   d.commits=d.actions.filter(a=>matches(a,d.type,d.k));
   d.direct=d.commits.find(a=>a.target==null);
   d.other=cards&&d.actions.find(a=>matches(a,'trade',d.k)||matches(a,'forge',d.k)||matches(a,'prepare',d.k));
   d.places=cards&&d.commits.length?E.positions(run.s,d.k):[];
   d.aim=!d.direct&&d.commits.some(a=>a.target!=null);
   d.battlecry=d.aim&&d.places.length>0;
   // Snapshot all hitboxes together, before applying any highlight or
   // removing the magnified face. Dragging never has to remeasure targets.
   d.shell=box(shell);
   d.from=center(box(d.el));
   if(cards){
     // Sample the visible inspection, including its entrance transform.
     // The large face may be far from the touched card in a narrow fan.
     const reading=d.touch&&canMove()&&d.detail?.firstElementChild;
     d.readLift=!!reading;
     d.pick=reading?{...bounds(reading,d.shell),angle:0}:pose(d.el,d.shell);
     d.card=C(run.s.p[0].hand[d.k]);
     d.pile=$('.h0 .pile');d.pileRect=box(d.pile);
     const h=d.shell.height*(d.places.length?.395:.452);
     d.carry={w:h*256/388,h};
     if(d.places.length)rowSnapshot(d);
   }
   if(d.aim){
     d.targets=acquireTargets(d);
   }
   d.pos=null;
   sel={type:d.type,k:d.k};
   endRead(d);endPress();d.moving=true;d.el.classList.remove('pressReady');
   if(cards){
     if(!d.commits.length)d.reason=blockedReason(d.k);
     d.flight=held(d.k,d.el);
     d.flight.classList.toggle('conditionMet',d.el.classList.contains('conditionMet'));
     d.angle=d.bank=d.yaw=d.turn=d.travel=0;d.prevX=d.x;d.prevY=d.y;
     d.movedAt=d.paintAt=performance.now();
     settle(d.el);
     d.el.classList.add('handGone');
     d.flight.classList.toggle('handPlayable',!!d.commits.length);
     // Keep the existing fan for placements. Aimed spells tuck it away
     // once the selected artwork is on its independent flight layer.
     d.el.closest('.bottomhand').classList.add('fanHeld');
     if(d.other)d.pile.classList.add('handPile');
   }
   if(d.aim){
     d.targets.forEach(t=>t.el.classList.add('target'));
     if(d.home)d.home.el.classList.add('castClear');
     if(d.card?.type==='spell'&&expanded(run.s)){
       d.restoreFan=true;fan(false)
     }
     d.arrow=aimArrow();fx.append(d.arrow);
     d.el.classList.add('handCasting');
   }
   try{main.setPointerCapture(d.id)}catch{}
   if(d.commits.length){
     if(cards&&canMove())S.fx('grip',.43);
     if(d.touch)arenaPulse('grab');
   }
 }
 function aimArrow(){
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.setAttribute('class','handAim');
   svg.setAttribute('aria-hidden','true');
   // One matrix keeps the bevel, head and moving red segments together.
   svg.innerHTML='<g class="aimRail"><path class="aimEdge"/><path class="aimFill"/><path class="aimShine"/>'+
     '<path class="aimTail" d="M-.24 0 -.49 -.41 .28 -.41 .72 0 .28 .41 -.49 .41Z"/>'+
     '<g class="aimHead"><path class="aimTip" d="M.16 0 -.64 -.62 -.54 -.39 -1.02 -.39 -.8 0 -1.02 .39 -.54 .39 -.64 .62Z"/>'+
     '<path class="aimFacet" d="M.06 0 -.58 -.51 -.5 -.33 -.93 -.33 -.79 -.12Z"/></g></g>';
   return svg;
 }
 function point(d,x,y,ok){
   const r=d.shell,start=d.flight?d.rect:{x:d.from.x-r.left,y:d.from.y-r.top};
   // Keep the arrowhead and shaft outside the portrait and its counters.
   // Only the painted tip moves; the release still uses the raw pointer.
   if(d.home&&d.focus===d.home.el){
     const home=d.home,side=d.homeSide;
     x=home.mid.x-r.left+side*(home.rect.width*.5+r.height*.028);
     y=home.rect.top-r.top-r.height*.008;
     if((start.x-x)*side<0){
       d.arrow.classList.add('locked');d.arrow.style.visibility='hidden';return
     }
   }
   aimLine(d.arrow,start,x,y,r.height,ok,d.mouse);
 }
 // The opponent borrows only the public arrow geometry. No selection,
 // pointer capture, legality lookup or local hand state is involved.
 function opponentAim(from,to){
   if(drag||!canMove()||document.hidden)return;
   const arrow=aimArrow();
   arrow.classList.add('rivalAim');
   arrow.style.transformOrigin=from.x+'px '+from.y+'px';
   aimLine(arrow,from,to.x,to.y,shell.clientHeight,true);
   fx.append(arrow);
   return arrow;
 }
 function aimLine(arrow,start,x,y,height,ok,mouse=false){
   const dx=x-start.x,dy=y-start.y,len=Math.hypot(dx,dy);
   arrow.classList.toggle('locked',ok);
   const visibility=len<19?'hidden':'visible';
   if(arrow.style.visibility!==visibility)arrow.style.visibility=visibility;
   if(len<19)return;
   // A stationary tip can be delivered again on release. A legal-state
   // change only affects the paint, so leave the SVG geometry untouched.
   if(arrow.sx===start.x&&arrow.sy===start.y&&arrow.tx===x&&arrow.ty===y)return;
   arrow.sx=start.x;arrow.sy=start.y;arrow.tx=x;arrow.ty=y;
   // The first vertex of .aimTip extends .16 units past the head origin.
   const size=Math.min(height*.064,len*.26),distance=len/size-(mouse ? .16 : 0);
   const rail=arrow.firstElementChild;
   rail.setAttribute('transform','translate('+start.x+' '+start.y+') rotate('+(Math.atan2(dy,dx)*180/Math.PI)+') scale('+size+')');
   if(arrow.span===distance)return;
   arrow.span=distance;
   const path='M.88 0 H'+(distance-1.13);
   const [edge,fill,shine,,tip]=rail.children;
   for(const line of [edge,fill,shine])line.setAttribute('d',path);
   tip.setAttribute('transform','translate('+distance+' 0)');
 }
 function targetAt(d,x,y){
   // Use a fixed origin for the dead band. Slow intentional motion must
   // still leave it even when every individual move spans only one pixel.
   if(d.reflowHit){
     const {x:x0,y:y0,uid}=d.reflowHit;
     if(Math.hypot(x-x0,y-y0)<=7)return d.targets.find(t=>t.action.target===uid);
     d.reflowHit=null;
   }
   // Keep the last visibly locked UID through a row reflow and the
   // small coordinate change WebKit can report as a fingertip lifts.
   const hit=d.lockedHit;
   if(d.releasing&&hit&&Math.hypot(x-hit.x,y-hit.y)<=7)
     return d.targets.find(t=>t.action.target===hit.uid);
   // Prefer a direct hit. In the small touch margin choose the nearest
   // legal centre, so adjacent units never steal one another's hits.
   const pad=d.touch?clamp(d.shell.height*.03,8,15):4;
   let best,dist=Infinity;
   for(const t of d.targets){
     if(inside(t.rect,x,y))return t;
     if(!inside(t.rect,x,y,pad))continue;
     const n=(t.mid.x-x)**2+(t.mid.y-y)**2;
     if(n<dist){best=t;dist=n}
   }
   return best;
 }
 function slot(d,x){
   // A small dead band prevents two neighbouring units from vibrating
   // when the fingertip rests exactly over their shared insertion boundary.
   // Keep the indicated slot when a finger lifts inside the same dead band.
   const dead=d.pos==null?0:d.touch?6:d.releasing?0:3;
   let order=0;
   while(order<d.stops.length&&x>d.stops[order]+(order>=d.pos?dead:-dead))order++;
   if(d.places.includes(order))return order;
   // Magnetic plays on a full board can only merge with a legal mech.
   return d.places.reduce((best,j)=>Math.abs(d.stops[j]-x)<Math.abs(d.stops[best]-x)?j:best,d.places[0]);
 }
 function insertion(d,x){
   const pos=slot(d,x);
   if(pos===d.pos)return;
   sel.pos=d.pos=pos;
   if(!d.stops.length)return;
   // Mark the insertion point without shifting an ally away from the finger.
   if(!d.marker){
     d.marker=document.createElement('div');d.marker.className='handInsert';
     fx.append(d.marker);
   }
   const lt=d.stops[pos-1],rt=d.stops[pos],half=d.shell.height*.093;
   const left=lt==null?rt-half:rt==null?lt+half:(lt+rt)/2;
   d.marker.style.transform='translate3d('+(left-d.shell.left)+'px,'+(d.area.top+d.area.height/2-d.shell.top)+'px,0) translate(-50%,-50%)';
 }
 function focusTarget(d,focus){
   const r=d.shell;
   if(d.focus!==focus?.el)d.focus?.classList.remove('handFocus');
   d.focus=focus?.el;
   if(focus){
     d.focus.classList.add('handFocus');
     // Reuse one pair of pointers when sweeping across a row.
     if(!d.reticle){
       d.reticle=document.createElement('div');
       d.reticle.className='handReticle';
     }
     const mark=d.reticle,rect=focus.rect;
     mark.style.width=rect.width+'px';mark.style.height=rect.height+'px';
     mark.style.transform='translate3d('+(rect.left-r.left)+'px,'+(rect.top-r.top)+'px,0)';
     if(!mark.isConnected)fx.append(mark);
   }else d.reticle?.remove();
 }
 function hover(e,d){
   const x=e.clientX,y=e.clientY,r=d.shell,h=r.height,dx=x-d.x,dy=y-d.y;
   const distance=Math.hypot(dx,dy);
   // The centre card of an expanded fan can start directly over the hero.
   // A lifted spell may return there after leaving the portrait.
   const returning=d.home&&d.leftHome&&inside(d.home.rect,x,y);
   const far=returning||distance>clamp(h*.037,12,20);
   if(d.home&&y<d.home.rect.top-h*.018)d.leftHome=true;
   const deck=!!d.other&&far&&inside(d.pileRect,x,y,9);
   // The whole desk accepts a drop. The x coordinate decides the order,
   // never whether the action is legal. Only the hand and HUD are outside.
   const arena=inside(r,x,y)&&Math.abs(x-r.left-r.width/2)<=Math.min(r.width*.485,h*.787)&&
     y>=r.top+h*.077&&y<=r.top+h*.783;
   const row=d.places.length&&arena&&!deck;
   let action=null,text='',focus,lock;
   if(deck){
     action=d.other;
   }else if(d.aim&&far){
     const target=targetAt(d,x,y);
     // One gesture covers both insertion and aiming. Crossing our row
     // sets the slot; a flick straight to any legal target works too.
     if(d.battlecry&&(inside(d.area,x,y)||d.pos==null&&target))insertion(d,x);
     if(target){
       action=d.battlecry?{...target.action,pos:d.pos}:target.action;
       focus=target;lock=target.mid;
     }
   }else if(row&&far&&!d.aim){
     const i=slot(d,x);
     if(d.pos!==i){
       if(!d.early&&(!d.releasing||d.gap))d.gap=gapAt(d,i);
       sel.pos=d.pos=i
     }
     action={...d.direct,pos:i};
   }else if(!d.places.length&&d.direct&&arena&&far)action=d.direct;
   if(d.touch&&d.type==='attack'&&!d.releasing)
     d.lockedHit=action?{x,y,uid:action.target}:null;
   if(d.gap&&(deck||!action))clearGap(d,true);
   if(d.marker)d.marker.hidden=deck||!far;
   if(d.focus!==focus?.el)focusTarget(d,focus);
   if(d.other)d.pile.classList.toggle('handOver',deck);
   const ok=!!action;
   const xx=x-r.left,yy=y-r.top;
   // A finger benefits from aim assist. Keep the mouse tip at the cursor.
   // The legal target always uses the raw release point.
   const pull=lock&&!d.mouse ? .14*smooth(clamp(1.22-Math.max(Math.abs(x-lock.x)*2/focus.rect.width,
     Math.abs(y-lock.y)*2/focus.rect.height),0,1)):0;
   d.xx=lock?mix(xx,lock.x-r.left,pull):xx;
   d.yy=lock?mix(yy,lock.y-r.top,pull):yy;d.deck=deck;d.ok=ok;
   if(d.arrow&&d.wasDeck!==deck){d.arrow.style.display=deck?'none':'';d.wasDeck=deck}
   if(d.flight){
     const pile=d.pileRect;
     // Trade and forge use the same card. Ease the art towards the pile
     // without widening its actual drop zone.
     const edge=Math.max(pile.left-x,x-pile.right,pile.top-y,y-pile.bottom);
     const near=d.other&&far?clamp(1-(edge-9)/(h*.086),0,1):0;
     // Lift clear of the finger while browsing the fan. As the finger
     // enters the board, lower the piece over the chosen slot. A spell
     // stays closer to the hand so its destination remains visible.
     const aim=d.aim?(1-near)*clamp(distance/(h*.24),0,1):0;
     // As the finger approaches a legal self-cast, park the spell beside
     // the hero. Stay on the pickup side when crossing the portrait centre.
     const home=d.home?.rect;
     const margin=home?Math.max(home.left-x,x-home.right,home.top-y,y-home.bottom):Infinity;
     const clear=home&&!deck?smooth(clamp((h*.175-margin)/(h*.175-clamp(h*.03,8,15)),0,1)):0;
     const height=mix(mix(d.carry.h,h*.275,aim)*(1-.39*near),h*.243,clear);
     const width=height*256/388;
     const lift=clamp((yy/h-.56)/.32,0,1);
     // A fixed separation keeps targets visible without pinning a spell
     // back at the hand when the player aims across the entire board.
     const back=aim*Math.min(.43,h*.192/Math.max(1,distance));
     const travel=clamp(distance/(h*.276),0,1);
     let px=xx-dx*back;
     let py=yy-dy*back-(d.mouse?0:height*(.09+.32*lift)*(1-aim));
     if(clear){
       px=mix(px,d.home.mid.x-r.left+d.homeSide*h*.343,clear);
       py=mix(py,d.home.mid.y-r.top-h*.183,clear)
     }
     if(!d.releasing&&(x!==d.prevX||y!==d.prevY)){
       // Measure in board heights per second, independent of resolution.
       // The outside cards also turn gently when lifted straight upwards.
       const now=performance.now(),rate=1000/(h*Math.max(8,now-d.movedAt));
       const vx=(x-d.prevX)*rate,vy=(y-d.prevY)*rate;
       d.bank=clamp(vx*.83,-3.8,3.8);
       d.turn=clamp(vx*2.6+clamp(d.pick.angle*.08,-1,1)*clamp(vy*1.16,-5,5),-11,11);
       d.prevX=x;d.prevY=y;d.movedAt=now;
     }
     d.travel=Math.max(d.travel,travel);d.dx=dx;d.dy=dy;
     d.dest={x:clamp(px,width*.52,r.width-width*.52),y:clamp(py,height*.5,h-height*.5),w:width,h:height};
     d.flight.classList.toggle('handLegal',ok);
     paint(d,true);
   }else if(d.arrow)point(d,d.xx,d.yy,ok);
   if(!d.aim&&!ok&&far&&yy<h*.8)text=d.reason||'';
   if(!d.flight&&!d.aim&&ok)text='✓';
   if(text&&!d.badge){
     d.badge=document.createElement('span');d.badge.className='handBadge';fx.append(d.badge);
   }
   if(d.badge){
     if(d.badge.textContent!==text)d.badge.textContent=text;
     d.badge.classList.toggle('handYes',ok);
     d.badge.style.transform='translate('+(xx+(deck?0:32))+'px,'+(yy-h*.12)+'px) translate(-50%,-50%)';
   }
   return action;
 }
 function finishDrag(d,commit){
   drag=null;endRead(d);d.el.classList.remove('pressReady');
   if(pending.length&&!busy)queueMicrotask(flush);
   if(d.moving||d.blocked||d.wasRead||d.expandedRead)readingTap=true;
   if(!d.moving)return;
   if(d.frame)cancelAnimationFrame(d.frame);
   d.el.classList.remove('handCasting');
   try{if(main.hasPointerCapture(d.id))main.releasePointerCapture(d.id)}catch{}
   d.arrow?.remove();d.marker?.remove();d.badge?.remove();d.reticle?.remove();d.focus?.classList.remove('handFocus');
   d.pile?.classList.remove('handPile','handOver');
   d.targets?.forEach(t=>{if(!t.marked)t.el.classList.remove('target')});
   if(d.home)d.home.el.classList.remove('castClear');
   if(d.flight&&d.el.isConnected){
     d.el.closest('.bottomhand')?.classList.remove('fanHeld');
   }
   // Preserve the gap until the next board render. Motion.capture uses the
   // positions of both neighbours to continue the landing from this frame.
   if(!commit)clearGap(d,true);
   if(!commit){
     if(d.el.isConnected)sel=d.previous;
     if(d.restoreFan&&d.el.isConnected)fan(true);
     rebound(d.flight,d.el,d.rect);
     if(!d.flight||!d.el.isConnected)d.el.classList.remove('handGone');
   }else{
     if(d.flight&&commit!==true)capture(d);
   }
 }
 function cancel(){
   clearHover();
   if(drag)finishDrag(drag,false);
 }
 // Browsing follows the finger immediately. A lift starts at the last
 // deliberate stop, never at a card brushed while moving diagonally.
 const pickSource=({el,k,x,y,pickId})=>({el,k,x,y,pickId});
 function commitBrowse(d,e){
   if(d.crossedAt!=null&&e.timeStamp-d.crossedAt>=(d.touch?115:80)){
     d.anchor=pickSource(d);d.crossedAt=null
   }
 }
 const unchanged=d=>d.type!=='play'||d.el.isConnected&&
   +d.el.dataset.id===d.pickId&&run.s.p[0].hand[d.k]===d.pickId;
 function takeCard(d){
   if(d.anchor&&d.el!==d.anchor.el){
     endRead(d);Object.assign(d,d.anchor)
   }
   if(!unchanged(d)){cancel();return false}
   dragStart(d);return true
 }
 // A shallow diagonal from either end of a full fan crosses several
 // other cards before reaching the hero. Keep horizontal browsing intact
 // unless this is a deliberate rise into the interior of a legal portrait.
 function selfLift(d,e){
   const r=d.heroArea;
   if(!r||!inside(r,e.clientX,e.clientY,-r.height*.09))return false;
   const src=d.anchor;
   return src.y-e.clientY>r.height*.18&&C(run.s.p[0].hand[src.k])?.type==='spell'&&
     d.actions.some(a=>matches(a,'play',src.k)&&a.target===0)
 }
 document.addEventListener('pointerdown',e=>{
   const mouse=e.pointerType==='mouse';
   if(e.isPrimary&&(!mouse||hoverCard?.el!==e.target.closest('.handcard')))clearHover();
   if(e.target.closest('.handcard.incoming,.handcard.handGone'))return;
   if(drag||!isMatch()||run.s.choice&&!main.querySelector('.choiceLayer.peeking')||!e.isPrimary||e.button!==0||panels.length||Date.now()<ignoreClick)return;
   const el=e.target.closest('.battle button');
   if(!el)return;
   // After render() the new board is authoritative even if the previous
   // draw or landing is still settling. Let the next drag start immediately,
   // but never accept the incoming card itself or submit two actions at once.
   const early=busy&&!sel?Motion.early(run.s,el):null;
   const drawing=busy&&!run.s.active&&!run.s.choice&&!sel&&(early||
     Motion.presented(run.s)&&el.matches('.handcard:not(.incoming),.unit.can,.hero.can,.skill.can')||
     Opener.drawing(run.s)&&el.matches('.handcard:not(.incoming)'));
   const expandedRead=!early&&!!fanHit(el);
   if(busy&&!drawing&&(!expandedRead||!Motion.presented(run.s)))return;
   const [cmd,val]=(el.dataset.a||'').split(':'),k=early?.slot??+val;
   if(!['target','skill','hand'].includes(cmd))return;
   if(cmd==='hand'&&+el.dataset.id!==run.s.p[0].hand[k])return;
   const v=cmd==='target'?E.entity(run.s,k):null;
   const type=v?v.location?'location':v.building?'launch':'attack':cmd==='skill'?'skill':'play';
   if(pending.some(({action:a})=>type==='attack'?a.from===k:type==='play'?a.index===k:
      type==='skill'?a.type==='skill':a.uid===k)){
     readingTap=true;return
   }
   const actions=run.s.active||autoYogg(run.s)||run.s.choice?[]:
     type==='attack'?E.attackActions(run.s,k):E.actions(run.s);
   const can=(!busy||drawing)&&!autoYogg(run.s)&&!run.s.active&&!run.s.choice&&(cmd==='hand'||!v?.side&&(!v||!sel||sel.type==='attack'||sel.type===type&&sel.k===k)&&
     actions.some(a=>matches(a,type,k)));
   const read=cmd==='hand'||v&&k>=2;
   if(can&&cmd==='hand'&&canMove())ExpMotion.preload(run.s.p[0].hand[k]);
   if(!read&&!can)return;
   drag={el,type,k,early,mouse,touch:e.pointerType==='touch',drawing,expandedRead,unit:v,previous:sel,id:e.pointerId,x:e.clientX,y:e.clientY,actions,moving:false,can};
   if(type==='play')drag.pickId=+el.dataset.id;
   if(expandedRead){
     drag.anchor=pickSource(drag);
     drag.slop=drag.touch?clamp(shell.clientHeight*.029,9,16):4
   }
   if(can&&drag.touch&&type==='attack'&&canMove())el.classList.add('pressReady');
   // A previous attack can replace the pressed button before the very
   // first move. Keep WebKit's capture on the persistent board in that gap.
   if(early&&can&&drag.touch&&type==='attack'){
     try{main.setPointerCapture(drag.id)}catch{}
   }
   if(expandedRead&&can&&actions.some(a=>a.type==='play'&&a.target===0))drag.heroArea=box(getUnit(0));
   if(read){
     endPress();const d=drag;
     if(expandedRead&&hoverCard?.el===el&&hoverCard.k===k&&hoverCard.detail){
       d.detail=hoverCard.detail;d.wasRead=true;hoverCard=null;
     }else{
       clearHover();
       // Do not flash the full-size preview on the way into a quick flick.
       if(expandedRead&&!d.touch)detail(d);
       else d.timer=setTimeout(()=>{d.timer=null;detail(d)},expandedRead?56:holdTime);
     }
   }
 });
 document.addEventListener('pointermove',e=>{
   const d=drag;
   if(!d){
     if(e.pointerType==='mouse'&&!e.buttons)browse(fanHit(e.target));
     return;
   }
   if(d.id!==e.pointerId)return;
   if((busy&&!d.drawing&&!d.expandedRead)||!isMatch()||panels.length||!d.el.isConnected||run.s.choice&&!main.querySelector('.choiceLayer.peeking')){cancel();return}
   if(!d.moving){
     const dx=e.clientX-d.x,dy=e.clientY-d.y;
     if(Math.hypot(dx,dy)<(d.touch?5:3))return;
     if(d.expandedRead){
       commitBrowse(d,e);
       const rising=dy<-(d.touch?6:4);
       const upward=rising&&-dy>Math.abs(dx)*.28||selfLift(d,e);
       const over=upward?null:fanHit(document.elementFromPoint(e.clientX,e.clientY));
       const lifting=upward||rising&&!over;
       if(!lifting){
         if(over&&over!==d.el&&Math.abs(dx)<d.slop)return;
         if(d.el!==over||dy>20)endRead(d);
         if(over&&over!==d.el){
           d.el=over;d.k=+over.dataset.a.split(':')[1];d.pickId=+over.dataset.id;
           if(!unchanged(d)){cancel();return}
           d.x=e.clientX;d.y=e.clientY;d.crossedAt=e.timeStamp;detail(d);
         }else if(over&&!d.timer&&!d.detail&&Math.abs(dy)<18)detail(d);
         return;
       }
     }
     if(!d.can){endRead(d);d.blocked=true;return}
     if(takeCard(d))hover(e,d);return
   }
   const input=e.getCoalescedEvents?.();
   hover(input?.length?input[input.length-1]:e,d);
 });
 document.addEventListener('pointerup',e=>{
   const d=drag;if(!d||d.id!==e.pointerId)return;
   if(busy&&!d.drawing||!isMatch()||panels.length||run.s.active||!d.el.isConnected){cancel();return}
   // A fast flick can end before WebKit dispatches its first move.
   if(!d.moving&&d.can&&!d.blocked&&(!d.expandedRead||e.clientY<d.y-12)&&
      Math.hypot(e.clientX-d.x,e.clientY-d.y)>(d.touch&&d.type==='attack'?5:24)){
     if(d.expandedRead)commitBrowse(d,e);
     if(!takeCard(d))return
   }
   if(!d.moving||!sel||!unchanged(d)){cancel();return}
   // A queued attack can span a slide into a new row position.
   if(d.drawing&&d.targets&&!d.early)for(const t of d.targets){
     t.rect=box(t.el);t.mid=center(t.rect);
   }
   // Never rely on the last move being at the released position.
   d.releasing=true;
   if(d.frame){cancelAnimationFrame(d.frame);d.frame=0}
   const action=hover(e,d);
   if(action&&(busy||pending.length)){
     finishDrag(d,true);sel=null;
     reserve(action,d);return
   }
   finishDrag(d,action);
   if(action)perform(action);
 });
 document.addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId)cancel()});
 document.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId&&drag.moving&&e.target===main)cancel()});
 document.addEventListener('pointerleave',()=>{clearHover();if(drag&&!drag.moving)cancel()});
 window.addEventListener('blur',reset);
 window.addEventListener('pagehide',reset);
 return {tap,update,origin,cancel,reset,flush,untilInput,committed,cardStyle,cardArt,expanded,opponentAim,fanMotion,trackSlide,closeSlot};
})();
document.addEventListener('visibilitychange',()=>{
  shell.classList.toggle('offstage',document.hidden);
  if(document.hidden){stopDrag();endPress();save()}
});
window.addEventListener('pagehide',()=>{if(!busy)save()});
