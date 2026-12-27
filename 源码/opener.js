// Presentation only. Confirm commits the whole opening once, before any
// exchange animation. Backgrounding or interrupting a flight never re-deals.
const Opener=(()=>{
 const seen=new WeakSet();
 let intro=null,transition=null;
 const visible=s=>view==='match'&&run?.s===s;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const motion=()=>data.opt.motion&&!reduced.matches&&!document.hidden&&typeof Element.prototype.animate==='function';
 const centre=node=>{
   const r=node.getBoundingClientRect();
   return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height};
 };
 // Sample curved paths once. The compositor only interpolates transforms
 // and opacity, with no layout reads or per-frame script in flight.
 const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
 const arc=x=>4*x*(1-x);
 const mix=(a,b,k)=>a+(b-a)*k;
 const path=(n,sample)=>Array.from({length:n+1},(_,i)=>({...sample(i/n),offset:i/n}));
 const pose=(x,y,scale=1,bank=0,flip=0,pitch=0)=>
  'translate3d('+x+'px,'+y+'px,0) perspective(840px) rotateZ('+bank+'deg) rotateX('+pitch+'deg) rotateY('+flip+'deg) scale('+scale+')';
 const drift='cubic-bezier(.18,.78,.24,1)';
 // Project towards the actual slot and its current angle. On the outer
 // leaves, or when the fan is crowded, pitch the card up to clear its
 // neighbour and reduce the sideways bow. Both deal paths use this.
 function approach(angle,count){
   const packed=ease((count-4)/6),edge=Math.min(1,Math.abs(angle)/18);
   return {reach:.095-.033*packed-.018*edge,pitch:7+6*packed+5*edge};
 }
 function timeline(){
   const animations=new Set(),timers=new Set();
   return {
     stopped:false,
     play(node,frames,duration,delay=0,easing='ease-in-out'){
       if(this.stopped||!motion()||!node)return Promise.resolve();
       const a=node.animate(frames,{duration,delay,easing,fill:'backwards'});
       animations.add(a);
       return a.finished.catch(()=>{}).finally(()=>animations.delete(a));
     },
     cue(name,delay){
       const id=setTimeout(()=>{
         timers.delete(id);
         if(!this.stopped&&motion()&&view==='match'&&!panels.length)S.fx(name);
       },delay);
       timers.add(id);
     },
     stop(){
       this.stopped=true;
       for(const a of animations)a.cancel();
       for(const id of timers)clearTimeout(id);
       animations.clear();timers.clear();
     }
   };
 }
 const skipIntro=()=>{
   intro?.stop();intro=null;
   main.querySelector('.dealSkip')?.remove();
   main.querySelector('.opPrologue')?.remove();
 };
 const skipAll=()=>{skipIntro();transition?.stop()};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)skipAll()});
 window.addEventListener('pagehide',skipAll);
 reduced.addEventListener?.('change',()=>{if(reduced.matches)skipAll()});
 const back=()=>'<span class="opBack" aria-hidden="true">'+rose()+'</span>';
 const streak='<span class="opShine" aria-hidden="true"><i></i></span>';
 const coinArt='<span class="opCoinArt" aria-hidden="true"></span>';
 function card(id,i){
   const box=document.createElement('template');
   box.innerHTML=picker(id,'swap:'+i,swap.includes(i));
   const btn=box.content.firstElementChild,leaf=document.createElement('span');
   btn.setAttribute('aria-pressed',String(swap.includes(i)));
   btn.setAttribute('aria-label',C(id).name+'，替换');
   leaf.className='opLeaf';
   leaf.append(...btn.childNodes);
   leaf.insertAdjacentHTML('beforeend',streak+back());
   const src=leaf.querySelector('img.face')?.getAttribute('src')||leaf.querySelector('.face .basePrint')?.getAttribute('href');
   if(location.protocol==='file:')leaf.classList.add('localGloss');
   else if(src)leaf.style.setProperty('--picture','url("'+src+'")');
   btn.append(leaf);
   btn.insertAdjacentHTML('beforeend','<span class="opCross" aria-hidden="true"><i></i><i></i><b>替换</b></span>');
   return btn;
 }
 function board(s){
   const backs=s.p[1].hand.map((_,i,h)=>'<i style="--a:'+((i-(h.length-1)/2)*9)+'deg">'+rose()+'</i>').join('');
   return '<div class="mullscene battle" aria-hidden="true" inert><div class="backs" style="--cards:'+s.p[1].hand.length+'">'+backs+'</div>'+
    s.p.map(p=>'<div class="heroRow h'+p.side+'"><div class="hero">'+(p.advPortrait?Adventure.portrait(p):heroIcon(p.job))+'</div>'+
     '<div class="skill">'+(p.advPortrait?powerIcon(E.skillFor(p)):heroImage(p.job,'Power'))+mana(E.skillFor(p).cost)+'</div>'+
     Harbor.pile(p)+Harbor.bank(p)+'</div>').join('')+
    '<div class="middle"><div class="end">结束回合</div></div></div>';
 }
 const ready=()=>swap.length?'确认替换 '+swap.length+' 张':'确认全部保留';
 function role(h,s){
   const name=h.side?Season.rivalName():h.advName||heroData[h.job].name;
   const emblem='';
   return '<div class="opRole"><b>'+name+'</b><small>'+h.job+' · '+(s.first===h.side?'先手':'后手')+'</small>'+emblem+'</div>';
 }
 function draw(s){
   skipIntro();
   main.classList.add('mulligan');
   const [p,q]=s.p;
   main.innerHTML=board(s)+'<div class="opShade"></div>'+
    '<div class="mullRibbon"><strong>起始手牌</strong><small>保留或替换卡牌</small></div>'+
    '<div class="opening"></div><div class="openingFoot">'+role(q,s)+
    b('ready','确认','confirm','aria-label="'+ready()+'"')+role(p,s)+'</div>';
   const cards=p.hand.map(card);
   $('.opening').append(...cards);
   if(seen.has(s)||!motion())return;
   seen.add(s);
   const t=intro=timeline();
   // Relative times from the recording: portraits settle at 0.7 s, fly
   // home at 5.65 s. Deal, then display initiative before enabling redraw.
   const dealAt=6250,chooseAt=12220;
   const lead=document.createElement('div');
   lead.className='opPrologue';
   lead.setAttribute('aria-hidden','true');
   const coin=s.first?'你获得了幸运币':'你获得了先手';
   lead.innerHTML='<div class="versusMark"><i>V</i><i>S</i></div>'+
     [q,p].map(h=>'<section class="versusHero v'+h.side+'">'+(h.advPortrait?Adventure.portrait(h):heroIcon(h.job))+
       '<b>'+(h.advName||heroData[h.job].name)+'</b><small>'+h.job+'</small></section>').join('')+
     '<div class="firstMedal"><div>'+(s.first?coinArt:'<b>1</b>')+'</div><strong>'+coin+'</strong></div>';
   const skip=document.createElement('button');
   skip.type='button';skip.className='dealSkip';skip.setAttribute('aria-label','跳过开场动画');
   skip.onclick=e=>{e.stopPropagation();skipIntro()};
   main.append(lead,skip);
   const duel=lead.querySelector('.versusMark');
   const fade=[{opacity:0},{opacity:1,offset:.11},{opacity:1,offset:.92},{opacity:0}];
   t.play($('.opShade'),[{opacity:0},{opacity:1}],640);
   for(const side of [1,0]){
     const hero=lead.querySelector('.v'+side),arch=hero.querySelector('.arch');
     const socket=$('.mullscene .h'+side+' .hero .arch'),r=centre(arch),end=centre(socket);
     const dx=end.x-r.x,dy=end.y-r.y,z=end.w/r.w;
     t.play(socket,[{opacity:0},{opacity:0,offset:.98},{opacity:1}],6080);

     t.play(arch,[
       {transform:pose(0,0,1.06)},{transform:pose(0,0,1),offset:.15},
       {transform:pose(0,0,1.022),offset:.916,easing:'ease-in'},
       {transform:pose(dx*.15,dy*.42,.94,side?7:-7),offset:.956},
       {transform:pose(dx,dy,z)}],6050,0,'linear');
     t.play(hero,[{opacity:0},{opacity:1,offset:.11},{opacity:1,offset:.985},{opacity:0}],6080,0,'linear');
     for(const label of hero.querySelectorAll('b,small'))t.play(label,fade,5670,92,'linear');
     const h=$('.mullscene .h'+side+' .hero');
     t.play(h,[{filter:'brightness(1)'},{filter:'brightness(1.92) drop-shadow(0 0 4cqh #ffdf73)',offset:.26},{filter:'none'}],1375,side?7240:9230);
   }
   t.play(duel,[{opacity:0,transform:'scale(1.38)'},{opacity:1,transform:'scale(.98)',offset:.115},
     {opacity:1,transform:'scale(1)',offset:.95},{opacity:0,transform:'scale(.87)'}],5980,0,'linear');
   t.cue('summon',435);
   const pile=centre($('.mullscene .h0 .pile'));
   const spread=$('.opening');
   const offsetX=-main.clientWidth*(cards.length===4?.074:.102);
   cards.forEach((el,i)=>{
     deal(t,el,{...pile,x:pile.x-offsetX},dealAt+i*184);
     t.cue('draw',dealAt+i*184);
   });
   t.play(spread,[{transform:'translateX('+offsetX+'px) scale(.88)'},{transform:'none'}],430,chooseAt-492,drift);
   const medal=lead.querySelector('.firstMedal');
   if(cards.length===4)medal.classList.add('fourth');
   t.play(medal,[{opacity:0},{opacity:1,offset:.08},{opacity:1,offset:.862},{opacity:0}],4440,7480,'linear');
   t.play(medal.firstElementChild,[
     {transform:pose(0,0,.38,19,0,76)},{transform:pose(0,0,2,-20,37,319),offset:.067},
     {transform:pose(0,0,.91,4,0,703),offset:.177},{transform:pose(0,0,1,0,0,720),offset:.244},
     {transform:pose(0,0,1.045,0,0,720),offset:.86},{transform:pose(0,0,.35,0,0,720)}],4350,7460,'linear');
   t.play(medal.lastElementChild,fade,3430,8240,'linear');t.cue('pick',7910);
   t.play($('.mullRibbon'),[
     {opacity:0,transform:'translateY(-33%) scale(.71)'},{opacity:1,transform:'translateY(3%) scale(1.035)',offset:.68},
     {opacity:1,transform:'none'}],370,chooseAt-180,drift);
   t.play($('.openingFoot'),[{opacity:0},{opacity:1}],380,220);
   t.play($('.openingFoot .confirm'),[{opacity:0,scale:'.6'},{opacity:1,scale:'1'}],260,chooseAt,drift).then(()=>{
     if(intro===t)skipIntro();
   });
 }
 function toggle(k){
   if(busy||view!=='match'||run?.s?.phase!=='mulligan'||panels.length)return;
   const btn=main.querySelector('.opening [data-a="swap:'+k+'"]');
   if(!btn||!Number.isInteger(k))return;
   skipIntro();
   const selected=!swap.includes(k);
   swap=selected?[...swap,k]:swap.filter(i=>i!==k);
   btn.classList.toggle('replace',selected);
   btn.classList.toggle('opKept',!selected);
   btn.setAttribute('aria-pressed',String(selected));
   $('.openingFoot .confirm').setAttribute('aria-label',ready());
 }
 // Flip only at the edge. Explicit face visibility is needed on iOS when
 // the card glow flattens descendants of a perspective transform.
 function deal(t,button,pile,delay,phase='intro'){
   const out=phase==='return',refill=phase==='refill';
   const r=centre(button),dx=pile.x-r.x,dy=pile.y-r.y;
   const h=r.h,small=Math.max(.24,Math.min(.41,pile.h/(h*.83)));
   const duration=out?640:refill?900:521,edge=out?.53125:refill?.21875:.375;
   const deck=$('.mullscene .h0 .pile');
   const clearance=refill?Math.min(h*.22,Math.max(0,main.getBoundingClientRect().right-pile.x-r.w*.34)):0;
   t.play(deck,[{translate:'0 0'},{translate:'8% -2%',offset:.37},
     {translate:'-2.5% 0',offset:.78},{translate:'0 0'}],153,delay+(out?482:24),drift);
   const frames=path(32,x=>{
     if(out){
       // Sweep almost horizontally, tip onto the narrow edge, then slip
       // behind the pack. Leave the red marker at its original table slot.
       const sweep=1-(1-x)**2.5,drop=ease((x-.22)/.73),turn=ease((x-edge+.405)/.81);
       const tuck=arc(drop),reach=Math.min(h*.135,pile.w*.85);
       return {transform:pose(dx*sweep+reach*tuck,dy*drop-h*.037*arc(sweep),
         mix(1,small,.28*sweep+.72*drop),3*arc(sweep)+8*tuck,-180*turn,11*arc(sweep)),
         opacity:1-.76*ease((x-.45)/.21)-.24*ease((x-.78)/.22)};
     }
     if(refill){
       // Turn outside the pack before dealing in. The second card can be
       // read at the edge while the first is already settling in its slot.
       const lift=ease(x/.49),turn=ease((x-edge+.215)/.43);
       const glide=ease((x-.47)/.53),bow=arc(glide);
       return {transform:pose((dx+clearance*lift)*(1-glide),dy*(1-glide)-h*(.055*lift*(1-glide)+.028*bow),
         mix(mix(small,.637,lift),1,glide),7*arc(lift)-2.3*bow,-180*(1-turn),-9*arc(lift)-5*bow),
         opacity:ease(x/.25)};
     }
     const turn=ease((x-edge+.25)*2);
     const u=ease(x/.85),lift=arc(u),land=arc(Math.max(0,(x-.76)/.24));
     return {transform:pose(dx*(1-u)-h*.051*lift,dy*(1-u)-h*(.24*lift-.018*land),
       mix(small,1,u)+.173*lift-.023*land,8*(1-u)-12*lift+1.55*land,-180*(1-turn),-13*lift),
       opacity:ease(x/.12)};
   });
   const side=(node,start)=>t.play(node,[{opacity:start},{opacity:start,offset:edge-.003},
     {opacity:1-start,offset:edge+.003},{opacity:1-start}],duration,delay,'linear');
   side(button.querySelector('.opBack'),out?0:1);
   side(button.querySelector('.face'),out?1:0);
   if(out){
     t.play(button.querySelector('.opCross'),[{opacity:1},{opacity:1,offset:.68},{opacity:0}],484,delay);
   }else{
     t.play(button.querySelector('.opShine i'),[
       {transform:'translateX(-70%)',opacity:0},{opacity:refill?.46:.85,offset:.22},
       {opacity:.32,offset:.71},{transform:'translateX(70%)',opacity:0}
     ],321,delay+(refill?419:186),'linear');
   }
   return t.play(button.querySelector('.opLeaf'),frames,duration,delay,'linear');
 }
 async function replace(t,p,buttons,selected){
   const deck=$('.mullscene .h0 .pile'),pile=centre(deck);
   const stride=500/Math.max(1,selected.length-1);
   // Build the new faces off-screen while the old ones leave. The slot order
   // comes from the committed opening, including identical card copies.
   const changes=selected.sort((a,b)=>a-b).map(i=>({i,old:buttons[i],next:card(p.opening[i],i)}));
   await Promise.all(changes.map(async({i,old,next},j)=>{
     old.classList.add('opReturning');
     if(j)t.cue('draw',stride*j);
     await deal(t,old,pile,stride*j,'return');
     if(t.stopped)return;
     next.style.visibility='hidden';
     buttons[i]=next;
     old.replaceWith(next);
   }));
   if(t.stopped)return;
   // Stagger the covers in the shaded scene. Waiting on the last animation
   // keeps the shuffle cancellable on pagehide and reduced motion changes.
   const covers=Array.from({length:3},()=>{
     const leaf=document.createElement('span');
     leaf.className='opCover';
     deck.append(leaf);
     return leaf;
   });
   await Promise.all(covers.map((leaf,j)=>t.play(leaf,[
     {transform:pose(0,0,1,0,-69),opacity:0},
     {transform:pose(pile.w*.73,-pile.h*.05,1.12,8,-54),opacity:1,offset:.24},
     {transform:pose(pile.w*.28,pile.h*.02,1.03,2,-68),opacity:1,offset:.54},
     {transform:pose(-pile.w*.14,-pile.h*.07,1,-6,-74),opacity:.9,offset:.83},
     {transform:pose(0,0,1,0,-83),opacity:0}
   ],960,j*270).finally(()=>leaf.remove())));
   if(t.stopped)return;
   await Promise.all(changes.map(({next},j)=>{
     next.style.visibility='';
     next.classList.add('opArriving');
     t.cue('draw',stride*j+152);
     return deal(t,next,pile,stride*j,'refill').finally(()=>next.classList.remove('opArriving'));
   }));
   if(t.stopped)return;
   // A brief reading beat before the cards collapse together into the fan.
   await t.play($('.opening'),[{opacity:1},{opacity:1}],1590);
 }
 function travel(t,button,target,i){
   const r=centre(button),art=target?.querySelector('.face,.art');
   if(!art)return t.play(button,[{opacity:1},{opacity:0}],260);
   const dest=centre(art),dx=dest.x-r.x,dy=dest.y-r.y;
   const angle=parseFloat(target.style.getPropertyValue('--angle'))||0;
   const scale=art.offsetWidth/r.w;
   const {reach,pitch}=approach(angle,target.parentElement.childElementCount);
   const frames=path(29,x=>{
     const u=1-(1-x)**4.1,bow=arc(u),seat=arc(Math.max(0,(x-.61)/.39));
     return {transform:pose(dx*u+r.h*reach*bow,dy*u-r.h*(.063*bow-.012*seat),
       mix(1,scale,u)-.008*seat,angle*u-5*bow+1.2*seat,-5*bow,pitch*bow)};
   });
   button.style.transform=frames.at(-1).transform;
   return t.play(button,frames,366,i*13,'linear');
 }
 async function award(t,s,target,container){
   if(!target||t.stopped)return;
   const own=!!s.first;
   const token=document.createElement('div');
   token.className=own?'opCoin':'opSpare';
   token.innerHTML=own?'<span class="opRays"></span><div>'+coinArt+streak+'</div><b>幸运币</b>':back();
   container.append(token);
   const r=centre(token),art=target.querySelector('.face,.art')||target,to=centre(art);
   const angle=parseFloat(target.style.getPropertyValue(own?'--angle':'--a'))||0;
   const scale=art.offsetWidth*(own?.455:1/.88)/r.w;
   if(own){
     S.fx('pick');
     const disc=token.querySelector('div');
     // Land on the gem in the rotated printed face, above card centre.
     const rise=art.offsetHeight*.184,turn=angle*Math.PI/180;
     to.x+=Math.sin(turn)*rise;to.y-=Math.cos(turn)*rise;
     target.style.visibility='';
     t.play(target,[{opacity:0},{opacity:1}],145,661,'ease-out');
     // Keep the caption readable. Only the metal disc spins, then moves
     // down a shallow arc to its own slot in the player's hand.
     t.play(token.querySelector('.opRays'),[
       {opacity:0,transform:'scale(.36) rotate(-33deg)'},
       {opacity:.96,offset:.38},{opacity:0,transform:'scale(1.13) rotate(3deg)'}],603);
     t.play(token.querySelector('b'),[{opacity:0,transform:'translateY(17%)'},
       {opacity:1,transform:'none',offset:.28},{opacity:1,offset:.79},{opacity:0}],460,183);
     t.play(token.querySelector('.opShine i'),[{opacity:.8,transform:'translateX(-65%)'},
       {opacity:0,transform:'translateX(62%)'}],321,259,'linear');
     await t.play(disc,path(38,x=>{
       const u=ease((x-.62)/.38),bow=arc(u),lift=ease(x/.42);
       const size=mix(.18,1,lift)+.183*arc(lift)-.06*arc(Math.min(1,x/.62));
       return {opacity:ease(x/.11)*(1-ease((x-.9)/.1)),transform:pose((to.x-r.x)*u+r.h*.14*bow,
         (to.y-r.y)*u+r.h*(.36*(1-lift)-.36*bow-.06*arc(lift)),mix(size,scale,u),
         angle*u+12*bow,-355*(1-lift),13*(1-lift))};
     }),806,0,'linear');
   }else{
     await t.play(token,path(16,x=>{
       const u=ease(x);
       return {opacity:ease(x/.18),transform:pose((to.x-r.x)*u,(to.y-r.y)*u-r.h*.28*arc(u),
         mix(.38,scale,u)+.18*arc(u),mix(9,angle,u)-12*arc(u))};
     }),331,0,'linear');
   }
   target.style.visibility='';
   token.remove();
 }
 // Run once, after the mulligan is committed. Only successful public effects
 // qualify. Never infer a trigger from just the words on an opponent's card.
 const openingTitles={
   REV_018:'初始生命值 40',JAIL_430:'初始生命值 40',EDR_000:'双方法力值上限 +5',
   GIL_692:'英雄技能变为 1 费',GIL_826:'升级英雄技能',SW_448:'暗影形态',
   EDR_845:'灌注英雄技能',JAIL_800:'替换英雄技能',JAIL_509:'保留过量抽取的牌',
   JAIL_860:'五回合后提升法力值',JAIL_397:'加入十张复制',JAIL_384:'复制其他传说牌',
   JAIL_504:'后手出战',DMF_254:'破碎成片',CATA_EVENT_110:'灵魂分裂',GDB_234:'洗入复制孢子',
   TIME_020:'消失',TIME_875t:'藏进敌方牌库',RLK_214:'吞食随从，留下灵魂'
 };
 function openingQueue(s){
   const queue=[];
   for(const side of [s.first,1-s.first]){
     const p=s.p[side];
     for(const id of p.startSignals||[]){
       const code=C(id)?.code?.replace(/^CORE_/,'');
       const title=code==='KAR_096'?'加入 '+p.extraLegends+' 张传说随从':openingTitles[code];
       const focus=code==='EDR_000'?'.manaCount':/^(REV_018|JAIL_430)$/.test(code)?'.hero .life':
         /^(GIL_692|GIL_826|SW_448|EDR_845|JAIL_800)$/.test(code)?'.skill':'.pile';
       if(title)queue.push({id,side,title,focus});
     }
   }
   return queue;
 }
 async function confirm(s){
   if(busy||!visible(s)||s.phase!=='mulligan'||panels.length)return;
   busy=true;clearTimeout(aiTimer);endPress();skipIntro();
   const t=transition=timeline(),[p,q]=s.p,hidden=[];
   const overlay=document.createElement('div');
   const reveal=()=>{for(const el of hidden)el.style.visibility='';overlay.remove()};
   let drawn=false;
   try{
     S.fx('start');
     const selected=swap.slice();
     if(!E.mulligan(s,swap))return;
     swap=[];remember(s);
     const buttons=$$('.opening [data-a^="swap:"]');
     if(motion()&&buttons.length&&buttons.length===p.opening.length){
       const confirmButton=$('.openingFoot .confirm');
       confirmButton.style.opacity=0;
       confirmButton.disabled=true;
       $('.mullRibbon').style.opacity=0;
       const flash=t.play(confirmButton,[
         {opacity:1,filter:'brightness(1)',transform:'scale(.96)'},
         {opacity:1,filter:'brightness(3.3)',transform:'scale(1.04)',offset:.28},
         {opacity:.78,filter:'brightness(2.4)',transform:'scale(1.01)',offset:.51},
         {opacity:0,filter:'brightness(1.05)',transform:'scale(.97)'}
       ],556);
       main.querySelector('.opening').classList.add('opLocked');
       // Clear transient hover and press transforms before computing flight poses.
       for(const el of buttons)el.classList.remove('opKept');
       if(selected.length)await replace(t,p,buttons,selected);
       else await flash;
       if(!visible(s))return;
       if(!t.stopped){
         // Transport the same faces to the effect layer before drawBattle
         // creates the real hand. Endpoints include rotation and fan spacing.
         const fan=$$('.mullscene .backs i').map(el=>el.style.getPropertyValue('--a'));
         overlay.className='opFlights';
         overlay.setAttribute('aria-hidden','true');
         overlay.append(...$$('.opShade,.mullRibbon,.opening,.openingFoot'));
         fx.append(overlay);
         drawBattle();drawn=true;
         const own=$$('.battle .handcard'),other=$$('.battle .backs i');
         hidden.push(...own,...other.slice(q.opening.length));
         for(const el of hidden)el.style.visibility='hidden';
         other.slice(0,fan.length).forEach((el,i)=>{
           const angle=el.style.getPropertyValue('--a');
           t.play(el,[{transform:'rotate('+fan[i]+')'},{transform:'rotate('+angle+')'}],364,0,drift);
         });
         for(const el of $$('.battle .middle .end,.battle .hero .life,.battle .nameplate,.battle .round')){
           t.play(el,[{opacity:0},{opacity:1}],169);
         }
         const shade=overlay.querySelector('.opShade'),footer=overlay.querySelector('.openingFoot');
         footer.style.opacity=shade.style.opacity=0;
         t.play(footer,[{opacity:1},{opacity:0}],109);
         const brighten=t.play(shade,[{opacity:1},{opacity:1,offset:.23},
           {opacity:.54,offset:.7},{opacity:0}],1570,0,'linear');
         t.cue('draw',83);
         await Promise.all(buttons.map(async(el,i)=>{
           await travel(t,el,own[i],i);
           // Keep the printed card above the fading shade until the hand
           // can take over. Slots with no destination may have been cast.
           if(!own[i]?.querySelector('.face,.art'))el.style.visibility='hidden';
         }));
         if(!visible(s))return;
         await Promise.all([brighten,award(t,s,s.first?own[p.opening.length]:other[q.opening.length],overlay)]);
         reveal();
       }
     }
     if(!visible(s))return;
     if(!drawn){drawBattle();drawn=true}
     if(!t.stopped&&motion()){
       await Motion.showPublic({s,speed:1},openingQueue(s),t);
       if(!visible(s)||t.stopped||!motion())return;
       const pendingDraws=await Motion.openingDeck(s,t);
       if(!visible(s)||t.stopped||!motion())return;
       banner(s.active?'对手先手':'你的回合');
       dealing=s;
       await HandUI.untilInput(s,Motion.draws(pendingDraws,1,false,null,s.active?0:802),true);
     }
   }finally{
     dealing=null;reveal();t.stop();transition=null;
     busy=false;
     if(!drawn&&visible(s)&&s.phase==='battle')drawBattle();
     if(!HandUI.flush())queueAI();
   }
 }
 let dealing=null;
 return {draw,toggle,confirm,approach,openingQueue,drawing:s=>s===dealing};
})();
