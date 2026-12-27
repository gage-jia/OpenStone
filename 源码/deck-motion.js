// Motion for cards crossing zones. The engine has already committed the
// action. Never inspect a hidden hand or reconstruct a deck from its diff.
function deckMotion({H,hand,handPose,center,mix,curve,path,frame,smooth,cardEl,temp,landed,beat,wake,polish,motion,impacts}){
 const clamp=x=>Math.max(0,Math.min(1,x));
 const ease=x=>smooth(clamp(x));
 const pulse=x=>Math.sin(Math.PI*clamp(x));
 const stack=n=>$('.battle .h'+n+' .pile');
 const deck=n=>locate(stack(n))||center(.84,n?.32:.68);
 const fan=n=>center(n?.275:.69,n?.071:.91);
 const face=id=>id&&C(id);
 const theme=id=>{
   const c=face(id),code=c&&printCode(c)||'';
   if(code==='DRG_320t')return ['portal','#70df92','#fbffbd'];
   if(code==='TRL_541t'||code==='ONY_034t')return ['blood','#e54542','#ffd6ae'];
   if(code==='MAW_005t')return ['storm','#599dff','#aaffff'];
   if(code==='LOOT_526t')return ['fire','#ff8132','#fff8a9'];
   if(code==='TIME_025t')return ['rift','#a561ff','#f7daff'];
   if(code==='VAC_933t')return ['chute','#22caff','#fff0ac'];
   if(/^TTN_450t/.test(code))return ['plague','#88d349','#ccffd8'];
   if(/炸弹|小行星|地雷/.test(c?.name))return ['ember','#ff622e','#ffe694'];
   if(/碎片|灵魂/.test(c?.name))return ['soul','#25dbaa','#cffffc'];
   if(/传送门|裂隙/.test(c?.name))return ['portal','#78a3ff','#ddfffa'];
   return ['card','#dc9634','#fff2b2'];
 };
 const drawn=e=>e.type==='draw'&&e.cast||e.type==='deckCast';
 // Group adjacent insertions by destination, never by the active player.
 // Index spans are measured on the original event list, before filtering.
 function plan(k){
   const items=[],held=new Set(),summons=new Map(),reveals=new Map(),events=k.events;
   let group;
   for(let i=0;i<events.length;i++){
     const e=events[i];
     if(e.type==='handExchange'){group=null;items.push({exchange:e});continue}
     if(e.type==='deckIn'&&e.exchanged)continue;
     if(e.type==='deckIn'){
       if(!e.value)continue;
       if(!group||e.side!==group.side||e.placement!==group.placement){
         group={side:e.side,placement:e.placement,total:0,cards:[]};
         items.push(group)
       }
       group.total+=e.value;
       for(let j=0;j<e.value&&group.cards.length<6;j++)group.cards.push(e);
       continue
     }
     group=null;
     if(['deckOrder','deckClear','deckSwap','liveRattle','joust','deckPortal'].includes(e.type)){
       const prev=items.at(-1);
       if(e.type==='liveRattle'&&prev?.special?.type===e.type&&prev.special.target===e.target)prev.repeat+=e.value;
       else{
         items.push({special:e,repeat:e.value});
         const next=events[i+1];
         if(e.type==='joust'&&e.draw&&next?.side===e.side&&['draw','burn'].includes(next.type)){
           reveals.set(next,contestPoint(e,e.side))
         }
       }
       continue
     }
     if(e.type==='fatigue'){
       const hit=events.find(v=>v.fatigueLevel===e.value&&v.target===e.target&&v.type==='damage');
       if(hit)held.add(hit);
       items.push({fatigue:e,hit});
       continue
     }
     if(!drawn(e)||!e.id)continue;
     const effects=events.slice(i+1,i+1+(e.effectCount||0));
     const hits=[];
     for(const v of effects){
       if(drawn(v))break;
       if(v.type==='summon')summons.set(v.target,theme(e.id));
       if(!v.fatigueLevel&&['damage','heal','armor','shield'].includes(v.type)&&!k.volley?.held.has(v)){
         held.add(v);hits.push(v)
       }
     }
     const cue=effects.find(v=>v.type==='candle'||v.type==='overload');
     // Keep ordinary chains fully readable. For long runs (e.g. Blood)
     // show the first three casts and a counted fourth instead of
     // blocking input for a minute. Preserve all individual hit events.
     const prev=items.at(-1);
     const streak=!cue&&!prev?.cue&&prev?.cast?.id===e.id&&prev.cast.side===e.side
       ?prev.streak+1:1;
     if(streak>4){
       prev.repeat++;prev.hits.push(...hits)
     }else items.push({cast:e,hits,cue,streak,repeat:1})
   }
   return {items,held,summons,reveals}
 }
 function gleam(g,x,y,r,tint,strength){
   if(r<=0||strength<=0)return;
   const fade=g.createRadialGradient(x,y,0,x,y,r);
   fade.addColorStop(0,tint);fade.addColorStop(1,tint+'00');
   g.globalAlpha=clamp(strength);g.fillStyle=fade;g.fillRect(x-r,y-r,2*r,2*r)
 }
 // A narrow wake follows the last section of each physical card path.
 // The existing cropped FX surface is shared with battlecries and impacts.
 function trail(k,style,a,b,flight,ms,delay=0){
   const [kind,shade,light]=style;
   ExpMotion.layer(k,style,ms,delay,(g,h,t,detail)=>{
     const pt=flight(t),f=pulse(t);
     g.save();g.globalCompositeOperation='lighter';g.lineCap='round';
     const branches=kind==='rift'?3:2;
     for(let j=0;j<branches;j++){
       const d=(j-(branches-1)/2)*h*.018;
       g.beginPath();
       for(let i=0;i<=12;i++){
         const u=Math.max(0,t-.21*i/12),p=flight(u);
         const r=kind==='rift'?Math.sin(44*u+i*9+j)*.007:0;
         g.lineTo(p.x,p.y+(d+r*h)*pulse(u))
       }
       g.lineWidth=h*(j?.003:.011);g.strokeStyle=j?light:shade;
       g.globalAlpha=f*(j?.74:.32);g.stroke();
     }
     gleam(g,pt.x,pt.y,.067*h,shade,.85*f);
     for(let j=0;j<(detail>.6?9:5);j++){
       const u=(j*.618+t*1.75)%1,p=flight(Math.max(0,t-u*.31));
       const x=p.x+Math.cos(j*17)*u*h*.046,y=p.y+Math.sin(j*11)*u*h*.082;
       g.globalAlpha=pulse(u)*f;g.fillStyle=j%3?light:shade;
       g.beginPath();g.arc(x,y,h*(j%2?.0026:.0041),0,Math.PI*2);g.fill()
     }
     g.restore()
   },a,b,112)
 }
 function flash(k,point,style,ms,delay=0){
   const [kind,shade,light]=style;
   ExpMotion.layer(k,style,ms,delay,(g,h,t)=>{
     const f=pulse(t),r=h*.103;
     g.save();g.translate(point.x,point.y);g.globalCompositeOperation='lighter';
     gleam(g,0,0,r*1.3,shade,.68*f);
     g.scale(r,r);g.lineCap='round';
     if(kind==='rift'){
       // Two split edges briefly expose a luminous fissure.
       g.rotate(-.42);
       for(const dir of [-1,1]){
         g.beginPath();
         for(const [x,y] of [[0,-1.44],[-.14,-.35],[.09,-.51],[-.07,.37],[.13,.24],[0,1.5]]){
           g.lineTo(x+dir*.22*f*(1-Math.abs(y)/1.5),y*f)
         }
         g.globalAlpha=f;g.strokeStyle=shade;g.lineWidth=.19;g.stroke();
         g.strokeStyle=light;g.lineWidth=.043;g.stroke()
       }
     }else{
       g.scale(1,.66);g.rotate(t*1.8);
       for(let i=0;i<3;i++){
         g.rotate(2*Math.PI/3);g.beginPath();
         g.arc(0,0,.33+.96*ease(t),0,1.63);
         g.strokeStyle=i?shade:light;g.lineWidth=.048+.032*f;g.globalAlpha=f;g.stroke()
       }
     }
     g.restore()
   },point,point,85)
 }
 async function insert(k,batch,rate){
   const {side,placement,cards,total}=batch;
   const h=H(),pile=stack(side),p=deck(side),sign=side?1:-1;
   const count=cards.length,gap=46*rate,ms=827*rate,duration=ms+(count-1)*gap;
   const end={x:p.x,y:p.y+(placement==='top'?-.053:placement==='bottom'?.053:0)*h};
   const jobs=[];
   cards.forEach((e,i)=>{
     const behind=!e.id||!face(e.id),delay=i*gap,style=theme(e.id);
     const start=e.from==='hand'?fan(side):e.from==='board'&&k.to||k.at?.(e.actor)||k.from||k.at?.(k.n)||center(.48,.5);
     const card=cardEl(e.id,behind,!side);
     card.classList.add('mv-deposit');
     card.dataset.zone=placement;card.dataset.side=side;
     if(!behind)card.dataset.code=printCode(face(e.id))||'';
     const lane=(count-1)*.5-i;
     const radius=count>3?.115:.155;
     const mid={x:Math.max(h*(.18+radius*(count-1)/2),Math.min(p.x-h*(count>3?.465:.287),(start.x+p.x)*.5))+lane*h*radius,
       y:h*(side?.36:.64)+sign*h*(.112-.011*lane*lane)};
     const track=t=>t<.36?curve(start,mid,ease(t/.36),-h*.023,sign*h*.056):
       curve(mid,end,ease((t-.55)/.45),h*.048,-sign*h*.034);
     const size=count>3?.52:.59;
     const fly=path(28,t=>{
       const reveal=ease(t/.365),fold=ease((t-.477)/.523);
       const roll=(1-fold)*(-sign*lane*6+(side?1:-1)*5*pulse(t))+(side?-1:1)*12*fold;
       const zoom=.105+reveal*(size-.105)-fold*(size-.235);
       return {transform:frame(track(t),zoom,roll,52*(1-reveal)+79*fold),
         opacity:ease(t/.13)*(1-ease((t-.903)/.097))}
     });
     if(!behind)polish(card,style[2],ms*.36,delay+ms*.15);
     if(i===0||i===count-1)trail(k,style,start,end,track,ms,delay);
     jobs.push(landed(temp(card,fly,ms,delay,'linear')))
   });
   if(!jobs.length)return;
   const style=theme(cards[0].id);
   flash(k,end,style,rate*352,ms*.73);
   if(pile){
     pile.animate([{transform:'translateX(0)'},{transform:'translateX(.94cqh)',offset:.4},
       {transform:'translateX(0)'}],{duration:duration-ms*.82,delay:ms*.82,easing:'ease-out'});
   }
   if(total>count){
     const label=document.createElement('b');
     label.className='mv-stack-count';label.textContent='×'+total;fx.append(label);
     temp(label,[{transform:frame({x:p.x-.12*h,y:p.y},.6),opacity:0},
       {opacity:1,offset:.18},{opacity:1,offset:.8},
       {transform:frame({x:p.x-.12*h,y:p.y+sign*.08*h}),opacity:0}],duration*.75,ms*.26)
   }
   S.fx('draw',.52);
   await Promise.all(jobs)
 }
 async function cast(k,item,rate){
   const {cast:e,hits}=item,n=e.side,h=H(),pile=deck(n);
   const style=theme(e.id),ms=964*rate;
   const stand=k.deckFX.reveals.get(e)||{x:pile.x-h*.245,y:h*(n?.372:.628)};
   const extra=item.cue;
   const target=extra?.type==='overload'?locate($('.h'+n+' .manaCount'))||pile:
      k.at?.(extra?.target??hits[0]?.target)||center(.5,n?.39:.61);
   if(item.repeat>1)counterBadge('×'+item.repeat,{x:stand.x-h*.18,y:stand.y},ms*.72,ms*.18);
   const card=cardEl(e.id);
   card.classList.add('mv-deck-cast');card.dataset.code=printCode(C(e.id))||'';
   card.dataset.side=n;
   const fly=temp(card,path(32,t=>{
     const rise=ease(t/.33),fire=ease((t-.58)/.42);
     const pt=curve(pile,stand,rise,h*.049,-h*.055);
     return {transform:frame(mix(pt,target,fire*.23),.226+.542*rise-.42*fire,
       -15*pulse(rise)+6*fire,78*(1-rise)),opacity:ease(t/.105)*(1-ease((t-.64)/.3))}
   }),ms,0,'linear');
   const done=landed(fly);
   polish(card,style[2],ms*.36,ms*.15);wake(stand,style[1],.59,ms*.49,ms*.15);
   S.fx('draw',.6);
   if(hits.length||extra){
     const flight=t=>curve(stand,target,t*t,0,-h*.065);
     trail(k,style,stand,target,flight,ms*.27,ms*.54);
     flash(k,target,style,ms*.37,ms*.72)
   }
   await beat(fly,ms*.8,done);
   if(extra&&motion()&&view==='match'&&run?.s===k.s){
     counterBadge(extra.type==='candle'?('蜡烛 '+(3-extra.value)+'/3'):'过载 +'+extra.value,target,788)
   }
   if(run?.s===k.s&&view==='match'){
     if(motion())S.fx('spell',.54);
     for(const v of hits)k.deckFX.held.delete(v);
     if(hits.length&&motion()){
       if(item.repeat>1&&hits.length>4&&hits.every(v=>v.type==='damage'&&v.target===hits[0].target)){
         k.reported??=new Set();
         for(const v of hits)k.reported.add(v);
         impacts(k,[{...hits.at(-1),value:hits.reduce((sum,v)=>sum+v.value,0)}])
       }else impacts(k,hits)
     }
   }
   await done
 }
 // Both public cards leave their own stack. Cost gems stay legible after
 // a tie. Only the initiator can earn a bonus, including when uncontested.
 function contestPoint(e,side){
   const pt=center(.5,!e.theirs?.5:side?.409:.591);
   if(e.theirs)pt.x+=(side?1:-1)*H()*.202;
   return pt
 }
 async function contest(k,e,rate){
  const h=H(),ms=1480*rate,jobs=[];
  const tied=e.theirs&&C(e.mine).cost===C(e.theirs).cost;
  for(const side of [0,1]){
    const owner=side===e.side,id=owner?e.mine:e.theirs;
    if(!id)continue;
    const sheet=cardEl(id),pile=deck(side),sign=side?1:-1;
    const pt=contestPoint(e,side);
    const winner=owner&&e.won;
    sheet.classList.add('mv-joust');
    sheet.dataset.side=side;sheet.dataset.code=printCode(C(id));
    const frames=path(36,t=>{
      const a=ease(t/.293),b=ease((t-.721)/.279),bump=pulse((t-.339)/.331);
      const fall=owner&&e.draw?0:b;
      const pos=curve(pile,pt,a-fall,0,-sign*h*.125);
      return {transform:frame(pos,.19+.672*a+(winner?.114:0)*bump-.61*b,
          sign*(14*pulse(a)-11*pulse(b)),76*(1-a+fall)),
        opacity:ease(t/.09)*(1-ease((t-.905)/.095)),
        filter:'brightness('+(1+(winner?.35:tied?0:-.32)*bump)+')'}
    });
    if(winner){
      polish(sheet,'#ffe991',.324*ms,.302*ms);
      wake(pt,'#ffc24d',.84,ms*.449,ms*.3)
    }
    jobs.push(landed(temp(sheet,frames,ms,0,'linear')))
  }
  S.fx('draw',.45);
  await Promise.all(jobs)
 }
 function counterBadge(str,target,ms,delay=0){
  const badge=document.createElement('b');badge.className='mv-stack-count';
  badge.textContent=str;badge.style.fontSize='3.9cqh';fx.append(badge);
  return landed(temp(badge,[{opacity:0,transform:frame(target,.67)},{opacity:1,offset:.21},
    {opacity:1,offset:.74},{opacity:0,transform:frame({...target,y:target.y-H()*.1})}],ms,delay))
 }
 async function portal(k,e,rate){
  const h=H(),pile=deck(e.side),ms=rate*(e.value?525:931);
  const style=['fel','#a3eb44','#edffac'];
  ExpMotion.layer(k,style,ms,0,(g,h,t)=>{
    g.save();g.translate(pile.x,pile.y);
    const f=ease(t/.27)*(1-ease((t-.65)/.35));
    const radius=h*(e.value?.079:.145)*f;
    if(radius>0){
      g.globalAlpha=.92*f;g.scale(.73,1);
      g.beginPath();g.arc(0,0,radius,0,2*Math.PI);g.fillStyle='#180e29';g.fill();
      g.globalCompositeOperation='lighter';
      for(let j=0;j<3;j++){
        g.rotate(2*Math.PI/3);g.beginPath();
        for(let i=0;i<=26;i++){
          const a=i*.131+t*4.5,r=radius*(.16+.84*i/26);
          g.lineTo(r*Math.cos(a),r*Math.sin(a))
        }
        g.strokeStyle=j===1?'#b968ff':'#aadc4e';g.lineWidth=radius*.09;g.stroke();
        gleam(g,radius*Math.cos(t*7),radius*Math.sin(t*7),radius*.47,'#bfff62',f)
      }
    }
    g.restore()
  },pile,pile,155);
  flash(k,pile,style,ms);
  if(e.value)await counterBadge('+'+e.value+'/+'+e.value,{x:pile.x-h*.146,y:pile.y},ms);
  else{
    S.fx('spell',.45);
    const anchor=stack(e.side);
    if(anchor)await landed(anchor.animate([{filter:'none'},{filter:'brightness(1.55) hue-rotate(55deg)'},{filter:'none'}],{duration:ms}))
  }
 }
 // Swapping, reordering and destroying a deck never expose its contents.
 async function special(k,item,rate){
   const e=item.special,side=e.side,h=H(),ms=653*rate;
   if(e.type==='joust')return contest(k,e,rate);
   if(e.type==='deckPortal')return portal(k,e,rate);
   if(e.type==='liveRattle'){
     const at=k.at(e.target);
     if(!at)return;
     const duration=353*rate;
     for(let i=0;i<Math.min(3,item.repeat);i++){
       flash(k,at,['grave','#38ddb9','#cefef3'],duration,i*duration*.56)
     }
     const sigil=at.el?.querySelector('.bone,.sigil,.portrait,.art');
     if(sigil)await landed(sigil.animate([{filter:'brightness(1)'},{filter:'brightness(1.88)',offset:.39},
       {filter:'brightness(1)'}],{duration,iterations:Math.min(2,item.repeat)}));
     return
   }
   const jobs=[],swap=e.type==='deckSwap',destroy=e.type==='deckClear';
   for(const n of swap?[side,1-side]:[side]){
     const count=Math.min(4,swap?n===side?e.sent:e.received:e.value);
     const start=deck(n),other=deck(1-n);
     for(let i=0;i<count;i++){
       const sheet=cardEl(null,true,!n);
       sheet.classList.add('mv-deck-change');sheet.dataset.zone=e.type;
       const msDelay=rate*i*43;
       jobs.push(landed(temp(sheet,path(24,t=>{
         const q=ease(t),w=pulse(t),x=h*(.055+.027*i);
         let pt;
         if(swap)pt=curve(start,other,q,(n?.1:-.17)*h,0);
         else pt={x:start.x-w*x,y:start.y+h*((i-1.5)*.04*w-(destroy?.18*q:0))};
         const frameData={opacity:ease(t/.18)*(1-ease((t-.75)/.25)),
           transform:frame(pt,.25+w*.095,(i-1.5)*w*12,55*(1-w))};
         if(destroy)frameData.clipPath='inset('+ease((t-.36)/.64)*100+'% 0 0)';
         return frameData
       }),ms,msDelay,'linear')))
     }
     if(count)flash(k,start,destroy?['ash','#ff4412','#ffd695']:theme(null),ms,0)
   }
   if(jobs.length)S.fx(destroy?'spell':'draw',.4);
   await Promise.all(jobs)
 }
// A swap has two separate waves, but neither half fires draw triggers.
 // Only the player's own cards have faces. Keep the new fan in the overlay
 // until the same frame that installs the committed hand.
 function clearExchange(k){
   if(!k.swapFan)return;
   for(const el of k.swapFan.copies)el.remove();
   for(const [el,visibility] of k.swapFan.hidden)el.style.visibility=visibility;
   k.swapFan=null
 }
 async function exchange(k,e,rate){
   const n=e.side,h=H(),pile=deck(n),dir=n?1:-1;
   const slots=hand(n).filter(el=>el!==k.srcEl);
   const rect=shell.getBoundingClientRect();
   const points=slots.map(el=>handPose(el,n,rect));
   const origin=(i,len)=>{
     const lane=i-(len-1)*.5;
     return points[i]||{x:fan(n).x+h*lane*.118,y:fan(n).y,angle:-dir*lane*5,height:h*.33}
   };
   const duration=Math.max(.62,rate);
   clearExchange(k);
   const state=k.swapFan={copies:[],hidden:new Map()};
   const wave=async(ids,out)=>{
     if(!ids.length)return;
     const gap=(ids.length>5?48:78)*duration,ms=(out?552:n?572:785)*duration;
     const jobs=[];
     for(let i=0;i<ids.length;i++){
       const id=ids[i],leaf=cardEl(id,!!n,!n),dest=origin(i,ids.length);
       state.copies.push(leaf);
       const delay=(out?ids.length-1-i:i)*gap;
       leaf.dataset.exchange=out?'out':'in';
       const lane=i-(ids.length-1)*.5,spread=h*Math.min(.187,1.15/ids.length);
       const at={x:pile.x-h*.475+spread*lane,y:h*(n?.334:.666)+dir*h*(out?.047:.136)-dir*lane*lane*h*.004};
       const z=Math.max(.25,Math.min(1.06,dest.height/(h*.53)));
       const pathKeys=path(36,t=>{
         const a=out?t:1-t,first=ease(a/.418),dive=ease((a-.524)/.476);
         const pos=a<.5?curve(dest,at,first,-h*.032,h*dir*.033):curve(at,pile,dive,h*.024,h*dir*.068);
         const scale=z*(1-first)+(out?.524:n?.54:.745)*first;
         const tilt=(dest.angle||0)*(1-first)-dir*lane*3.4*first*(1-dive)+dir*11*dive;
         return {transform:frame(pos,scale*(1-.76*dive),tilt,dir*61*dive),
           opacity:(1-ease((a-.91)/.09))*(out||i<slots.length?1:first)}
       });
       const anim=leaf.animate(pathKeys,{duration:ms,delay,fill:'both',easing:'linear'});
       if(!out&&!n&&i===0)polish(leaf,'#84f5ff',ms*.45,ms*.22);
       jobs.push(landed(anim));
     }
     if(out)for(const el of slots){state.hidden.set(el,el.style.visibility);el.style.visibility='hidden'}
     S.fx(out?'grip':'draw',.51);
     flash(k,pile,['tide','#2692ae','#dbfffc'],ms*.64,out?ms*.68:0);
     await Promise.all(jobs)
   };
   await wave(e.outgoing,true);
   if(k.s===run?.s&&motion()&&view==='match')await wave(e.incoming,false)
 }
 async function play(k){
   const items=k.deckFX.items;
   if(!items.length||k.preview)return;
   const rate=Math.max(.42,Math.min(1,k.speed)*Math.min(1,4/items.length));
   for(const item of items){
     if(run?.s!==k.s||view!=='match'||!motion()||k.opening?.stopped)break;
     if(item.fatigue)await Fatigue.play(k,item,rate,{H,deck,center,curve,path,frame,temp,landed,beat,impacts,motion});
     else if(item.exchange)await exchange(k,item.exchange,rate);
     else if(item.special)await special(k,item,rate);
     else if(item.cast)await cast(k,item,rate);
     else await insert(k,item,rate)
   }
   k.deckFX.held.clear()
 }
 // The new DOM supplies the final, measured board slots. Keep hands and
 // unrevealed entries face down, including when a recruit dies on arrival.
 function arrival(k,e,dst,delay){
   if(!e)return delay;
   const h=H(),ms=380*k.speed,style=k.deckFX?.summons.get(e.target);
   if(style?.[0]==='chute'){
     canopy(k,dst,delay,ms*1.86);return delay+ms*.49
   }
   if(style){flash(k,dst,style,ms*1.4,delay);return delay}
   if(!e.origin)return delay;
   if(e.origin==='grave'){
     flash(k,dst,['grave','#69f5da','#fffad8'],ms*1.51,delay);
     const base={x:dst.x,y:dst.y+.104*h};
     trail(k,theme(0),base,dst,t=>mix(base,dst,t),ms,delay);return delay+ms*.34
   }
   const start=e.origin==='hand'?fan(e.side):deck(e.side);
   const track=t=>curve(start,dst,ease(t),.02*h,-.114*h);
   const back=cardEl(null,true,!e.side);
   back.classList.add('mv-recruit');back.dataset.zone=e.origin;
   temp(back,path(20,t=>({transform:frame(track(t),.245+.121*pulse(t),-18*pulse(t),66*(1-t)),
     opacity:ease(t/.16)*(1-ease((t-.66)/.34))})),ms,delay,'linear');
   trail(k,theme(0),start,dst,track,ms,delay);
   return delay+ms*.72
 }
 // Canvas lines are anchored to the resolved pirate's real slot. No canopy
 // is drawn for a full board, a failed summon or an unrelated 1/1 Pirate.
 function canopy(k,dst,delay,ms){
   const top={x:dst.x,y:dst.y-dst.h*1.35};
   ExpMotion.layer(k,dst,ms,delay,(g,h,t)=>{
     g.save();g.translate(dst.x+Math.sin(6*t)*dst.w*.14,dst.y-dst.h*(.69+.71*(1-ease(t))));
     g.scale(dst.w,dst.w);g.rotate(.16*Math.sin(7*t));
     g.globalAlpha=ease(t/.15)*(1-ease((t-.62)/.38));
     g.strokeStyle='#593722';g.lineWidth=.014;
     for(const x of [-.69,-.23,.23,.69]){
       g.beginPath();g.moveTo(x,-.02);g.lineTo(.09*Math.sign(x),.47);g.stroke()
     }
     for(let j=0;j<3;j++){
       const x=(j-1)*.46;
       g.beginPath();g.moveTo(x-.23,0);
       g.bezierCurveTo(x-.22,-.46,-.25,-.51,0,-.54);
       g.bezierCurveTo(.25,-.51,x+.22,-.46,x+.23,0);
       g.quadraticCurveTo(x,-.14,x-.23,0);
       const sheen=g.createLinearGradient(0,-.54,0,.02);
       sheen.addColorStop(0,'#fff3c2');sheen.addColorStop(.54,j===1?'#fff2ce':'#ef6143');
       sheen.addColorStop(1,j===1?'#c4894f':'#922839');
       g.fillStyle=sheen;g.fill();g.stroke()
     }
     g.restore()
   },top,dst,92)
 }
 // These state transitions can occur on either side during another card's
 // action. A cue belongs to the affected piece, never the source's rarity.
 function status(k,el,dst,uid){
   const priorSide=k.positions.findIndex(row=>row.includes(uid)),side=E.entity(k.s,uid)?.side;
   if(side==null)return;
   if(priorSide>=0&&priorSide!==side){
     const src=k.at(uid),ms=330*k.speed;
     if(src)trail(k,['control','#bd84ff','#fffaca'],src,dst,t=>mix(src,dst,ease(t)),ms);
     flash(k,dst,['control','#be82ff','#f9e7ff'],ms,ms*.61);
   }
   const e=k.events.find(v=>v.target===uid&&(v.type==='awaken'||v.type==='silence'));
   if(!e)return;
   const mute=e.type==='silence';
   flash(k,dst,mute?['mute','#97b9d7','#e5faff']:['wake','#ffb931','#fff7bb'],527*k.speed);
   const art=el.querySelector('.portrait,.art');
   if(art)art.animate(mute?[{filter:'brightness(1.6)'},{filter:'grayscale(1) brightness(.67)',offset:.46},{filter:'none'}]:
     [{filter:'brightness(.3)'},{filter:'brightness(1.63)',offset:.56},{filter:'none'}],{duration:425*k.speed})
 }
 return {plan,play,arrival,status,drawn,clearExchange}
}
