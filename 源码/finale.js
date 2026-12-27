// JJC1 and JJC3 share the same beat: break the losing hero on the real board,
// let the debris fall, then expand the local player's crest over that board.
const ArenaFinale=(()=>{
 const sounded=new WeakSet();
 const preload=['Crests','Crater'].map(name=>{
   const el=new Image();el.decoding='async';el.src='Cards/BoardV2/'+name+'.webp';return el
 });
 const motion=()=>data.opt.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const ease='cubic-bezier(.16,.78,.22,1)';
 const rad=Math.PI/180;
 function part(parent,cls,html=''){
   const el=document.createElement('div');
   el.className=cls;if(html)el.innerHTML=html;parent.append(el);return el;
 }
 function play(el,frames,ms,delay=0,easing='linear'){
   return el.animate(frames,{duration:ms,delay,easing,fill:'both'});
 }
 const pose=(t,o=1)=>({transform:t,opacity:o});
 const xy=(x,y)=>'translate3d('+x+'px,'+y+'px,0)';
 // A tap may shorten the shatter sequence. Once the crest is visible only
 // a fresh tap or keypress can dismiss it, even after a background/resume.
 function timeline(s){
   const guard=document.createElement('button');
   guard.className='endGesture';guard.type='button';
   guard.setAttribute('aria-label','跳过结算前动画');
   fx.append(guard);
   const inert=main.inert;
   main.inert=true;guard.focus({preventScroll:true});
   const live=()=>run?.s===s&&view==='match'&&guard.isConnected;
   let stop,armed=0,pointer=null;
   function cancel(){pointer=null}
   function advance(){
     if(!live()||document.hidden||performance.now()<armed||!stop)return;
     ignoreClick=Date.now()+360;
     stop(true)
   }
   function keydown(e){
     if(e.key!=='Enter'&&e.key!==' ')return;
     e.preventDefault();e.stopPropagation();
     if(!e.repeat)advance()
   }
   guard.addEventListener('pointerdown',e=>{
     if(e.isPrimary&&e.button===0&&performance.now()>=armed)pointer=e.pointerId
   });
   guard.addEventListener('pointerup',e=>{
     if(e.pointerId!==pointer)return;
     cancel();advance()
   });
   guard.addEventListener('pointercancel',cancel);
   guard.addEventListener('click',e=>{
     e.preventDefault();e.stopPropagation();
     // Assistive clicks have no pointerdown/up pair.
     if(!e.detail&&!e.pointerType)advance()
   });
   document.addEventListener('keydown',keydown,true);
   document.addEventListener('visibilitychange',cancel);
   window.addEventListener('blur',cancel);
   const observer=new MutationObserver(()=>{if(!live())stop?.(false)});
   observer.observe(fx,{childList:true});
   function wait(ms,min){
     if(!live())return Promise.resolve(false);
     armed=performance.now()+min;cancel();
     return new Promise(resolve=>{
       const timer=ms==null?null:setTimeout(()=>stop(false),ms);
       stop=skipped=>{clearTimeout(timer);stop=null;cancel();resolve(skipped)}
     })
   }
   return {live,wait,confirm(crest){
     guard.setAttribute('aria-label',crest.getAttribute('aria-label')+'，点击继续');
     return wait(null,0)
   },end(){
     observer.disconnect();
     document.removeEventListener('keydown',keydown,true);
     document.removeEventListener('visibilitychange',cancel);
     window.removeEventListener('blur',cancel);
     main.inert=inert;guard.remove()
   }}
 }
 // Cache a few soft particle stamps. A single small transparent canvas replaces
 // per-particle DOM layers. Ballistics are in seconds and board-height units.
 function stamp(colors){
   const c=document.createElement('canvas');c.width=c.height=80;
   const brush=c.getContext('2d'),g=brush.createRadialGradient(40,40,0,40,40,40);
   colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
   brush.fillStyle=g;brush.fillRect(0,0,80,80);
   return c
 }
 let smoke,spark,lilac;
 function cloud(parent,mode,x,y,h){
   const end=mode==='salute',ashes=mode==='ashes';
   const dim=end?100:88;
   // Crop particles outside the board, leaving room for the camera shake.
   // Soft particles have their own budget, independent of the portrait DPR.
   const unit=h/100,top=Math.max(-dim/2,-y/unit-2),bottom=Math.min(dim/2,(h-y)/unit+2);
   const width=Math.max(256,Math.min(576,Math.round(unit*devicePixelRatio*dim)));
   const canvas=document.createElement('canvas');
   canvas.width=width;canvas.height=Math.ceil(width*(bottom-top)/dim);
   canvas.style.cssText='position:absolute;pointer-events:none;left:'+(x-unit*dim/2)+'px;top:'+(y+unit*top)+'px;width:'+dim+'cqh;height:'+(bottom-top)+'cqh;z-index:15';
   parent.appendChild(canvas);
   const ctx=canvas.getContext('2d');if(!ctx)return {start(){},clear(){canvas.remove()}};
   ctx.setTransform(width/dim,0,0,width/dim,width/2,-top*width/dim);
   smoke??=stamp(['#d7c7afcc','#93776199','#74503700']);
   spark??=stamp(['#fff','#fff7bc','#ffcb634c','#fc863300']);
   lilac??=stamp(['#fcffff','#ead9ff','#ae81ff44','#bd93ff00']);
   const seed=i=>Math.sin(i*973.51)*1253.17%1*.5+.5;
   const points=Array.from({length:end?68:ashes?19:92},(_,i)=>{
     const a=i*137.51*rad,d=seed(i+8),r=seed(i+2);
     return {i,dx:Math.cos(a),dy:Math.sin(a),d,r,start:seed(i+18),size:seed(i+42)}
   });
   let handle=0,t0;
   function clear(){cancelAnimationFrame(handle);canvas.remove();canvas.width=canvas.height=1}
   const life=end?2.5:3.8;
   function tick(now){
     const t=(now-t0)*.001;
     if(t>life||!canvas.isConnected||document.hidden){clear();return}
     ctx.clearRect(-50,-50,100,100);
     if(!end){
       ctx.globalCompositeOperation='source-over';
       for(let i=0;i<(ashes?9:19);i++){
         const p=points[i],u=(t-p.start*.74)/(1.7+1.25*p.size);
         if(u<0||u>1)continue;
         const D=ashes?14:10+12*p.d;
         const b=D*(.25+1-Math.pow(1-u,2.1)),w=(3+u*13)*(.75+p.r*.56);
         ctx.globalAlpha=.57*Math.sin(Math.PI*Math.pow(u,.64));
         ctx.drawImage(smoke,p.dx*b-w,p.dy*b-w-u*5,w*2,w*2);
       }
     }
     ctx.globalCompositeOperation='lighter';
     if(!ashes)for(const p of points){
       const u=(t-.034-p.start*(end?.39:.27))/(.77+p.d*1.29);
       if(u<=0||u>=1)continue;
       const v=(1-(1-u)**2)*(8+p.r*(end?39:23));
       const x=p.dx*v,y=p.dy*v+(end?3:7)*u*u;
       const life=(1-u)*Math.min(1,u*14);
       ctx.globalAlpha=life*(.66+.34*Math.cos(u*11+p.i));
       const w=(.27+1.01*p.size)*(.87+life*.33);
       ctx.drawImage(end||p.i%3?spark:lilac,x-w,y-w,w*2,w*2);
       if(p.i%6===0){ctx.fillStyle='#fffbe5';ctx.fillRect(x-.047,y-w*1.4,.094,2.8*w);ctx.fillRect(x-w*1.4,y-.047,w*2.8,.094)}
     }
     handle=requestAnimationFrame(tick)
   }
   return {start(){t0=performance.now();handle=requestAnimationFrame(tick)},clear}
 }
 // Build and parse the effects in the existing pre-impact beat. The actual
 // contact frame only mounts the prepared nodes and starts their clocks.
 function prepareBlast(t,h,cleanup){
   const body=document.createDocumentFragment(),animations=[];
   function ready(el,frames,duration,delay=0,easing='linear'){
     const a=play(el,frames,duration,delay,easing);a.pause();animations.push(a)
   }
   const {x,y,w,h:height}=t;
   const where=xy(x,y);
   const base=part(body,'blastCenter');base.style.transform=where;
   const pit=part(base,'blastCrater');
   if(y<h*.5)pit.style.rotate='180deg';
   const dirt=part(base,'blastLines');
   const groups=Array.from({length:4},(_,i)=>{
     const group=part(dirt,'blastBundle');
     ready(group,[{transform:'scale(.21)'},{transform:'scale(1)'}],114+i*20,0,ease);
     return group
   });
   for(let i=0;i<23;i++){
     const ray=part(groups[i%4],'blastLine'),a=i*137.51,sz=16+((i*43)%25);
     ray.style.cssText='width:'+sz+'cqh;rotate:'+a+'deg';
   }
   ready(pit,[pose('scale(.74)',.45),pose('scale(1.04)'),pose('scale(1)')],198,0,ease);
   const glare=part(base,'blastGlare');
   ready(glare,[pose('scale(.23)',.03),{...pose('scale(.56)'),offset:.11},
     {...pose('scale(1.02) rotate(8deg)'),offset:.47},pose('scale(1.21) rotate(15deg)',0)],787);
   const sparks=part(base,'blastBeams');
   for(let i=0;i<13;i++){
     const d=part(sparks,'beam');d.style.cssText='rotate:'+i*137.5+'deg;width:'+(10+i*17%19)+'cqh;';
   }
   ready(sparks,[pose('scale(.18)',0),pose('scale(.48)'),pose('scale(1.08)',.92),pose('scale(1.33)',0)],681);
   const wave=part(base,'blastRing');
   ready(wave,[pose('scale(.08)',0),{...pose('scale(.41)',.96),offset:.15},{...pose('scale(.57)',.55),offset:.51},pose('scale(1.36)',0)],2780,250);
   const particles=cloud(body,'burst',x,y,h);
   cleanup.push(particles.clear);
   const start=action=>{
     action.append(body);
     for(const a of animations)a.play();
     particles.start()
   };
   // Break the actual portrait and bezel into adjoining wedges, then give
   // each shard a separate spin, depth and parabolic trajectory.
   const face=t.el.querySelector('.arch');
   if(!face)return start;
   const paint=face.querySelector('.art')?.style;
   const texture=paint?.backgroundImage;
   const hero=part(body,'blastPortrait');
   if(texture){
     hero.style.setProperty('--image',texture);
     if(paint.backgroundSize)hero.style.setProperty('--fit',paint.backgroundSize);
     if(paint.backgroundPosition)hero.style.setProperty('--anchor',paint.backgroundPosition)
   }
   hero.style.cssText+=';left:'+(x-w/2)+'px;top:'+(y-height/2)+'px;width:'+w+'px;height:'+height+'px';
   const rim=[[0,0],[39,0],[76,0],[100,0],[100,38],[100,64],[100,100],[55,100],[20,100],[0,100],[0,56],[0,23]];
   // Give the compositor tightly bounded triangles instead of twelve
   // complete portrait subtrees. Keep the pivot in the original frame.
   hero.style.setProperty('--pw',w+'px');hero.style.setProperty('--ph',height+'px');
   for(let i=0;i<rim.length;i++){
     const j=(i+1)%rim.length;
     const ox=(rim[i][0]+rim[j][0])/200-.5,oy=(rim[i][1]+rim[j][1])/200-.5;
     const shard=part(hero,'heroShard');
     const corners=[[49,54],rim[i],rim[j]],xs=corners.map(p=>p[0]),ys=corners.map(p=>p[1]);
     const l=Math.min(...xs),top=Math.min(...ys);
     const X=v=>(v-l)*w/100+'px',Y=v=>(v-top)*height/100+'px';
     const polygon=corners.map(([a,b])=>X(a)+' '+Y(b)).join(',');
     shard.style.cssText='left:'+l+'%;top:'+top+'%;width:'+X(Math.max(...xs))+';height:'+Y(Math.max(...ys))+
       ';clip-path:polygon('+polygon+');transform-origin:'+X(50+ox*63)+' '+Y(50+oy*63)+';--dx:'+X(0)+';--dy:'+Y(0);
     if(!texture){shard.classList.add('fallback');shard.append(face.cloneNode(true))}
     const duration=2.04+i*37%129/100;
     const vx=(ox*1.12+(i%2?.11:-.11))*(.68+.087*(i%5));
     const vy=oy*.55-.21+(y<h*.5?.11:0);
     const frames=Array.from({length:17},(_,k)=>{
       const u=k/16,sec=duration*u;
       const xx=vx*sec,yy=vy*sec+.145*sec*sec;
       const scale=1+Math.min(.78,.95*sec)-.54*u;
       const rot=(i%2?1:-1)*sec*(67+17*(i%7));
       return pose(xy(xx*h,yy*h)+' perspective(52cqh) rotateZ('+rot+'deg) rotateY('+sec*(173+i*27)+'deg) rotateX('+sec*(85-i*23)+'deg) scale('+scale+')',Math.min(1,(1-u)*5))
     });
     ready(shard,frames,duration*1000,68+i%4*19)
   }
   return start
 }
 function medal(root,s,still){
   const won=s.winner===0,draw=s.winner!==0&&s.winner!==1;
   const crest=part(root,'endCrest '+(won?'winCrest':draw?'tieCrest':'lossCrest'));
   crest.setAttribute('role','img');crest.setAttribute('aria-label',won?'胜利':draw?'平局':'败北');
   const hero=s.p[0],pic=hero.heroCard?artOf(C(hero.heroCard)):hero.advPortrait?Adventure.portraitArt(hero):heroImage(hero.job);
   if(won)part(crest,'endSun');
   const fg=part(crest,'endFigure');
   // The left and right halves of Crests.webp share the original 886-unit height.
   // Articulated flags, branches and horns all pivot about their actual fittings.
   function decal(name,points,pivot,frames,duration,delay=0){
     const el=part(fg,'endDecal '+name);
     el.style.clipPath='polygon('+points.map(([x,y])=>100*x/900+'% '+100*y/886+'%').join(',')+')';
     el.style.transformOrigin=100*pivot[0]/900+'% '+100*pivot[1]/886+'%';
     if(!still&&frames)play(el,frames,duration,delay,ease);
     return el
   }
   const face=part(fg,'endPortrait',pic);
   if(!still)play(face.firstChild,[pose('scale(1.03)'),pose('scale(1.078) translateY(.5%)'),pose('scale(1.039)')],2320);
   if(won){
     for(const side of [1,-1]){
       const flip=p=>p.map(([x,y])=>[side===1?x:900-x,y]);
       const pivot=flip([[262,363]])[0];
       decal('horn',flip([[0,0],[320,0],[338,185],[270,267],[267,333],[265,525],[242,531],[211,551],[202,579],[0,564]]),pivot,
        [pose('rotate('+side*-75+'deg) scale(.44)',0),pose('rotate('+side*-56+'deg) scale(.85)',.96),pose('rotate('+side*4+'deg)'),pose('none')],644,78);
       decal('silk',flip([[77,345],[165,345],[234,435],[266,460],[266,531],[245,532],[217,554],[214,632],[264,656],[331,657],[334,830],[80,855]]),flip([[165,345]])[0],
        [pose('scaleY(.02)',0),pose('scaleY(.054)'),pose('scaleY(1.15) skewX(-1deg)'),pose('scaleY(.95)'),pose('none')],689,312);
     }
     decal('crown',[[303,50],[614,50],[577,196],[566,213],[637,319],[634,528],[721,564],[716,644],[555,657],[547,712],[309,714],[308,660],[208,637],[211,554],[248,529],[267,526],[266,340],[296,239],[350,205]],[450,501]);
   }else{
     decal('bentHorn',[[146,183],[318,180],[362,337],[358,522],[327,523],[328,642],[372,743],[304,807],[190,694]],[360,359],
       [pose('rotate(26deg) scale(.58)',0),pose('rotate(-8deg)'),pose('rotate(3deg)'),pose('none')],584);
     decal('fallenHorn',[[604,225],[869,241],[864,408],[719,432],[633,460],[640,366]],[625,315],
       [pose('scaleX(.08) rotate(-19deg)',0),pose('scaleX(1.09) rotate(-6deg)'),pose('none')],486,200);
     decal('tornSilk',[[631,344],[706,339],[710,439],[763,717],[748,851],[596,854],[602,643],[653,640],[689,619],[685,560],[661,539],[631,536]],[654,346],
       [pose('scaleY(.03)',0),pose('scaleY(1.15) rotate(-3deg)'),pose('scaleY(.96) rotate(2deg)'),pose('none')],857,474);
     decal('brokenArch',[[362,201],[478,205],[558,213],[612,262],[630,348],[631,529],[693,537],[708,621],[652,643],[325,641],[333,520],[358,518],[357,345]],[470,456]);
     decal('dizzyStars',[[357,110],[632,97],[630,237],[552,230],[513,214],[467,231],[359,212]],[495,182],
       [pose('rotate(-14deg)'),pose('rotate(5deg)'),pose('rotate(-4deg)'),pose('rotate(2deg)'),pose('none')],1590);
     if(draw)part(fg,'tiePlate','平局')
   }
   if(!still)play(fg,[
      {...pose('scale(.065)',.05),easing:'cubic-bezier(.24,.61,.31,1)'},
      {...pose('scale(1.086)'),offset:.49,easing:'ease-in-out'},
      {...pose('scale(.988)'),offset:.81},pose('scale(1)')],won?499:536);
   return crest
 }
 async function show(s,conceded=false,restored=false){
   const board=main.querySelector('.battle');
   if(!board||run?.s!==s||view!=='match')return;
   PowerRead.finish();
   for(const el of preload)el.decode?.().catch(()=>{});
   const clock=timeline(s),still=restored||document.hidden||!motion(),won=s.winner===0,cleanup=[];
   const fallen=s.p.filter(p=>p.hp<=0||s.winner===1-p.side);
   const action=part(board,'endAction'),h=shell.clientHeight;
   const burstRoot=part(fx,'endFront');
   const bounds=shell.getBoundingClientRect();
   const losers=fallen.map(p=>{
      const el=getUnit(p.side);if(!el)return null;
      const r=el.getBoundingClientRect(),b=bounds;
      return {el,x:r.left+r.width/2-b.x,y:r.top+r.height/2-b.y,w:r.width,h:r.height,side:p.side}
   }).filter(Boolean);
   try{
     for(const stale of $$('.choiceLayer,.mv-card.readCopy,.mv-powerRead,.secretPeek,.secretRail,.handRead,.watchFlag,.dawn'))stale.remove();
     if(!still){
       if(conceded){
         const t=losers[0];
         if(t){
           const flag=part(action,'endQuote '+(t.side?'opponent':'player'),t.side?'好吧，今天的<br>胜利属于你。':'我认输。');
           play(flag,[pose('scale(.1)',0),pose('scale(1.12)'),pose('scale(1)')],220,0,ease);
         }
       }
       const pending=clock.wait(conceded?956:453,169);
       const blasts=losers.map(t=>prepareBlast(t,h,cleanup));
       const early=await pending;
       if(!clock.live())return;
       for(const t of losers)t.el.closest('.heroRow')?.classList.add('fallen');
       for(const start of blasts)start(action);
       const shake=[0,-.015,.01,-.012,.008,-.006,.004,-.006,.003,-.002,.002,-.001,0];
       // Keep the board, pieces and effects on one camera. Release the layer
       // immediately after the shake, even when the crest remains indefinitely.
       const shakeFrames=shake.map((d,i)=>({transform:xy(h*d*Math.sin(i*2.3),h*d)+' scale('+(1+2*Math.abs(d))+')'}));
       const camera=shell.animate(shakeFrames,{duration:693,easing:'linear'});
       cleanup.push(()=>camera.cancel());
       S.fx('collapse');
       await clock.wait(early?501:4400,363);
       if(!clock.live())return;
       for(const end of cleanup.splice(0))end();
       action.querySelectorAll('.blastPortrait,.endQuote,.blastBeams,.blastGlare,.blastRing').forEach(el=>el.remove())
     }
     for(const child of [...fx.children])if(child!==burstRoot&&child!==fx.querySelector('.endGesture'))child.remove();
     const dim=part(burstRoot,'endVignette');
     for(const field of [main,$('.stageBoard')]){
       const wash=play(field,[{filter:'saturate(1) blur(0) brightness(1)'},{filter:'saturate(.17) blur('+Math.max(1,h*.0038)+'px) brightness(.81)'}],still?1:231);
       cleanup.push(()=>wash.cancel());
     }
     if(!still)play(dim,[{opacity:0},{opacity:1}],236);
     const crest=medal(burstRoot,s,still);
     if(!still){
       const sparks=cloud(burstRoot,won?'salute':'ashes',shell.clientWidth/2,h*.45,h);
       sparks.start();cleanup.push(sparks.clear);
       if(won)for(let i=0;i<4;i++){
         const light=part(burstRoot,'endFire');
         light.style.cssText='left:calc(50% + '+[-56,44,58,-38][i]+'cqh);top:'+ [37,19,58,14][i]+'%;';
         play(light,[pose('scale(.12)',0),pose('scale(.56) rotate(4deg)',.85),pose('scale(1) rotate(8deg)',.41),pose('scale(1.23) rotate(12deg)',0)],847,i*353+34)
       }
     }
     if(!restored)S.fx(won?'win':s.winner===1?'lose':'turn');
     sounded.add(s);
     await clock.confirm(crest);
     if(!still&&clock.live()){
       play(crest,[pose('scale(1)'),pose('scale(1.027)'),pose('scale(.068)',0)],273,0,'cubic-bezier(.68,.02,.71,.48)');
       await clock.wait(288,500);
     }
   }finally{
     for(const clean of cleanup)clean();
     clock.end();burstRoot.remove();action.remove()
   }
 }
 // The engine saves its terminal state before any presentation. Recover a
 // pending result without playing a second attack or crediting a second win.
 async function restore(s){
   if(busy||view!=='match'||run?.s!==s)return;
   busy=true;
   try{
     drawBattle(true);
     await show(s,false,true)
   }finally{
     busy=false;
     if(run?.s===s&&view==='match')finish(s.winner)
   }
 }
 async function concede(side=0){
   if(!isMatch()||busy)return;
   const s=run.s;
   busy=true;clearTimeout(aiTimer);endPress();stopDrag();
   try{
     panels=[];modal();sel=null;
     s.phase='over';s.winner=1-side;
     run.logs.push({type:'over',text:side?'对手认输':'我方认输'});
     save();await show(s,true)
   }finally{
     busy=false;
     if(run?.s===s&&view==='match')finish(s.winner)
   }
 }
 return {show,concede,restore,sounded:s=>sounded.has(s)}
})();
