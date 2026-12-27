// The engine has already resolved the action. The painter reads that event
// list once and never samples a deck, reveals a private card or rolls the RNG.
const Sorcery=(()=>{
 const TAU=2*Math.PI,{sin,cos}=Math;
 const clamp=t=>Math.min(1,Math.max(0,t)),ease=t=>1-(1-t)**3;
 const lerp=(a,b,t)=>a+(b-a)*t;
 const rnd=i=>{const x=sin(74.67*i+7.4)*37654.113;return x-Math.floor(x)};
 const smooth=t=>{const u=clamp(t);return u*u*(3-2*u)};
 const pulse=t=>smooth(t*4.6)*smooth((1-t)*2.67);
 const colors={
   FIRE:['#e93007','#ff7c0d','#ffe887'], FROST:['#1452ef','#32c4ff','#c4ffff'],
   SHADOW:['#460e80','#a738f4','#ff89eb'], FEL:['#277408','#84f524','#f4ff94'],
   NATURE:['#007762','#21e88d','#dcff89'], ARCANE:['#6512db','#ce6bff','#f6dbff'],
   HOLY:['#ec7614','#ffbe2d','#fff6b2'], SKY:['#1d49bb','#5fc8ff','#feffff'],
   ARROW:['#37781c','#cfd130','#ffffb9'], BLOOD:['#b31026','#ff3468','#ffcd96'],
   SECRET:['#60018d','#f352da','#ffe9ff'], IRON:['#69453b','#d59852','#fff6cc']
 };
 const schools={战士:'IRON',牧师:'HOLY',圣骑士:'HOLY',萨满祭司:'SKY',猎人:'ARROW',
   潜行者:'NATURE',恶魔猎手:'FEL',法师:'FIRE',术士:'SHADOW',死亡骑士:'FROST',德鲁伊:'NATURE'};
 // The main power event carries only a target. Match the pre-action skill
 // against unique power entries, never the current class or a spell name.
 const powerCodes=new Map();
 for(const card of E.library)if(card.type==='power'&&card.name)
   powerCodes.set(card.name,powerCodes.has(card.name)?null:card.code);
 const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
 const offset=(p,x,y)=>({x:p.x+x,y:p.y+y});
 const mix=(p,q,t)=>({x:lerp(p.x,q.x,t),y:lerp(p.y,q.y,t)});
 const dist=(p,q)=>Math.hypot(q.y-p.y,q.x-p.x);
 const dir=(p,q)=>Math.atan2(q.y-p.y,q.x-p.x);
 const polar=(p,r,a)=>offset(p,cos(a)*r,sin(a)*r);
 // Reuse a bounded set of small radial textures across consecutive casts.
 // In particular, drawing a moving fireball must not rebuild its gradient
 // or create a new backing store on each frame.
 const sprites=new Map();
 function radial(key,col,core){
   let canvas=sprites.get(key);
   if(canvas)return canvas;
   if(sprites.size>=24){
     const oldest=sprites.keys().next().value;
     canvas=sprites.get(oldest);sprites.delete(oldest)
   }else{
     canvas=document.createElement('canvas');canvas.width=canvas.height=128
   }
   const ctx=canvas.getContext('2d');if(!ctx)return;
   const grad=ctx.createRadialGradient(64,64,0,64,64,64);
   if(core){
     grad.addColorStop(0,'#fffdd4');grad.addColorStop(.4,core[2]);
     grad.addColorStop(.7,core[1]);grad.addColorStop(.87,'#ff440b')
   }else{
     grad.addColorStop(0,col);grad.addColorStop(.36,col+'93')
   }
   grad.addColorStop(1,col+'00');
   ctx.globalCompositeOperation='copy';ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
   sprites.set(key,canvas);return canvas;
 }
 window.addEventListener('pagehide',()=>{
   for(const canvas of sprites.values())canvas.width=canvas.height=1;
   sprites.clear()
 });

 // A delayed phone frame should not force the next cast to upload the
 // same large texture. Only the translucent FX buffer is adjustable.
 let loadBias=0;
 function scene(ctx,school,serial=false){
   const {n,s,at}=ctx,root=shell.getBoundingClientRect(),{width:w,height:h}=root;
   // The fatigue card owns its own hit. Exclude it when choosing spell
   // trajectories so a draw spell cannot also send a bolt at the hero.
   const events=ctx.events.filter(e=>!e.fatigueLevel&&(serial||!ctx.volley?.held.has(e)));
   const scale=Math.min(h/393,w/760);
   const baseSpeed=ctx.speed||1;
   const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
   if(!g||!w||!h)return;
   const lean=baseSpeed<.7||w<700||h<405;
   const ratio=Math.min(window.devicePixelRatio||1,(lean?1.65:2)*(1-.22*loadBias),Math.sqrt(1550000/(w*h)));
   canvas.className='spellPlane';canvas.setAttribute('aria-hidden','true');
   const [deep,mid,light]=colors[school],tracks=[];
   const center={x:w*.5,y:h*.5};
   const point=(selector,alt)=>{
     const r=$(selector)?.getBoundingClientRect();
     return r&&r.width>0&&r.height>0?{x:r.left+r.width/2-root.left,y:r.top+r.height/2-root.top,
       w:r.width,h:r.height}:alt
   };
   const hero=at(n)||{x:w*.5,y:h*(n?.15:.85)};
   const release=valid(ctx.from)?ctx.from:hero;
   // A released card sheds its outline at the drop. A damage cast starts
   // at the caster's portrait, including when a left-hand copy is visible.
   const cast=!ctx.countered&&ctx.c?.type==='spell'&&!ctx.c.secret;
   const from=cast&&events.some(e=>e.type==='damage'||e.type==='freeze')?hero:release;
   // Only local, single-target support/removal casts can use a scissor.
   // Damage spells have a full-width exposure layer; never crop those.
   let left=0,right=w;
   // A local spell still needs a contact clock, but its artwork already
   // lives on the bounded layer. Avoid allocating a second full-size bitmap.
   const clockOnly=cast&&!serial&&!ctx.preview&&!ctx.hidden&&StageIntent.support(ctx.c,StageFields.get(ctx.c.code),events,n)&&CardStage.get(ctx,ctx.c);
   if(!serial&&(ctx.a?.type==='skill'||ctx.a?.type==='blood')){
     const points=[hero,release,ctx.to,powerPoint(),...events.map(e=>e.target==null?null:at(e.target))].filter(valid);
     function powerPoint(){return point('.h'+n+' .blade',hero)}
     if(!events.some(e=>['summon','draw','gain','deckIn'].includes(e.type))){
       left=Math.max(0,Math.floor(Math.min(...points.map(q=>q.x))-108*scale));
       right=Math.min(w,Math.ceil(Math.max(...points.map(q=>q.x))+108*scale))
     }
   }
   if(cast&&!serial&&valid(ctx.to)&&!ctx.preview&&ctx.a&&
       !/所有|每个|全场|全部|随机|相邻/.test(ctx.c.text||'')&&
       events.every(e=>['play','death','heal','armor','silence','buff','freeze','shield','remove','banish','cast'].includes(e.type)&&
         (e.target==null||e.target===ctx.a.target))){
     const profile=ExpMotion.lookup(ctx.c.id);
     if(!profile||(!profile.sheet&&!['nova','tide','storm','sky'].includes(profile.form))){
       const radius=ExpMotion.extent(profile)*h/393;
       left=Math.max(0,Math.floor(Math.min(ctx.to.x,hero.x,release.x)-radius));
       right=Math.min(w,Math.ceil(Math.max(ctx.to.x,hero.x,release.x)+radius))
     }
   }
   canvas.width=clockOnly?1:Math.ceil((right-left)*ratio);canvas.height=clockOnly?1:Math.ceil(h*ratio);
   if(left||right!==w){canvas.style.left=left+'px';canvas.style.width=(right-left)+'px'}
   g.setTransform(ratio,0,0,ratio,-left*ratio,0);g.lineJoin='round';g.lineCap='round';
   const pile=!serial&&point('.h'+n+' .pile',{x:w*.84,y:h*(n?.33:.67)});
   const hand=!serial&&point(n?'.backs':'.bottomhand .handcard:last-child .handStock',{x:w*(n?.3:.75),y:h*(n?.05:.94)});
   const zones=[],zone=side=>zones[side]??=point('.z'+side,{x:w*.49,y:h*(side?.38:.62)});
   function arrival(e){
     const side=e.side,board=s.p[side].board,k=board.findIndex(u=>u.uid===e.target);
     const row=zone(side);
     if(k<0||!row.w)return row;
     const slots=board.length,{w:width,h:height}=row;
     const spacing=Math.min(height*.82+width*.025,width*.97/Math.max(1,slots));
     return offset(row,(k-(slots-1)*.5)*spacing,0);
   }
   function add(start,duration,paint){
     tracks.push({start,end:start+duration,paint});
   }
   function stroke(size,col,a){
     g.globalAlpha=clamp(a);g.strokeStyle=col;g.lineWidth=size*scale;
     g.stroke();
   }
   function line(points,size,col,a=1){
     if(a<=0||size<=0)return;
     g.beginPath();g.moveTo(points[0].x,points[0].y);
     for(let i=1;i<points.length;i++)g.lineTo(points[i].x,points[i].y);
     stroke(size,col,a)
   }
   function ring(o,r,col,a,width=1.2,ry=r,start=0,end=TAU){
     if(a<=0||r<=0||ry<=0)return;
     g.globalAlpha=clamp(a);g.strokeStyle=col;g.lineWidth=width*scale;
     g.beginPath();g.ellipse(o.x,o.y,r*scale,ry*scale,0,start,end);g.stroke();
   }
   function glow(p,r,col,a=1){
     if(a<.002||r<=0)return;
     const sprite=radial(col,col);if(!sprite)return;
     const R=r*scale;
     g.globalAlpha=clamp(a);g.drawImage(sprite,p.x-R,p.y-R,2*R,2*R);
   }
   // Local coordinates allow each icon and particle to rotate around its centre.
   function stamp(o,angle,size,points,fill,a=1,edge){
     if(a<.002||size<=0)return;
     const k=size*scale;
     g.save();g.translate(o.x,o.y);g.rotate(angle);g.scale(k,k);
     g.globalAlpha=clamp(a);g.fillStyle=fill;
     const path=points===shard?shardPath:points===sparkShape?sparkPath:null;
     if(path)g.fill(path);
     else{
       g.beginPath();g.moveTo(points[0],points[1]);
       for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
       g.closePath();g.fill()
     }
     if(edge){g.lineWidth=1/size;g.strokeStyle=edge;if(path)g.stroke(path);else g.stroke()}
     g.restore();
   }
   const sparkShape=[-1,0,-.15,-.14,0,-.84,.15,-.14,1,0,.15,.14,0,.84,-.15,.14];
   const shard=[-1,0,0,-.33,1,0,.12,.29];
   const [sparkPath,shardPath]=[sparkShape,shard].map(pts=>{
     if(typeof Path2D==='undefined')return;
     const path=new Path2D();path.moveTo(pts[0],pts[1]);
     for(let i=2;i<pts.length;i+=2)path.lineTo(pts[i],pts[i+1]);
     path.closePath();return path
   });
   function star(p,r,a,t=0,col=light){
     glow(p,r*1.2,mid,a*.7);stamp(p,t,r,sparkShape,col,a);
   }
   // Put a dark edge under luminous marks. Pure additive drawing quickly
   // washes out the shape of a spell against the light centre of the table.
   function opaque(draw){
     g.save();g.globalCompositeOperation='source-over';draw();g.restore();
   }
   function flare(p,r,t,shade=light){
     const a=sin(t*Math.PI);
     line([offset(p,-r*scale*a,0),offset(p,r*scale*a,0)],1.3,shade,a*.82);
     stamp(p,0,r*a,[-1,0,0,-.076,1,0,0,.076],shade,.73*a);
     glow(p,r*.46,shade,.72*a);
   }
   // Read each portrait's *old* bounds. A subsequent death may change the
   // centre of its row, but the incoming mark must stay on the original slot.
   // Leave the bottom two corners open for the attack and life numerals.
   function traceTarget(p,time,help=false,compact=false){
     const rx=(p.w||60*scale)*.54/scale,ry=(p.h||77*scale)*.52/scale;
     const tone=help?'#52ffbd':mid,bright=help?'#edffb7':light;
     const lead=Math.min(time,compact?111:176);
     add(time-lead,lead+58,t=>{
       const u=clamp(t*(lead+58)/lead),a=pulse(t),r=1+.4*(1-ease(u));
       const arc=.97*ease(u),x=rx*r,y=ry*r;
       for(const side of [-1,1]){
         const start=Math.PI*1.5+side*.17,end=start+side*arc*2.04;
         const low=Math.min(start,end),high=Math.max(start,end);
         opaque(()=>ring(p,x,'#24132d',a*.64,3.8,y,low,high));
         ring(p,x,tone,a*.85,2.4,y,low,high);
         ring(p,x,bright,a,1,y,low,high);
         const tip=offset(p,x*scale*cos(end),y*scale*sin(end));
         stamp(tip,end+Math.PI*.5,compact?4:7,shard,bright,a);
       }
     });
   }
   // A distinct silhouette for each contact. Keep the centre clear for the
   // damage badge; repeated hits use fewer fragments and a shorter tail.
   function residue(p,start,size=1,small=false,frozen=false){
     const ice=frozen||school==='FROST',cinder=school==='FIRE'||school==='FEL';
     const dark=school==='SHADOW'||school==='BLOOD';
     const count=small?(lean?3:4):lean?6:8;
     const lo=ice?'#1252d4':deep,hi=ice?'#c7ffff':light;
     const tangent=dir(from,p),seed=p.x*.07+p.y*.11;
     // The pressure wave follows the contact flash. Leave the final part
     // for embers to drift in the air rather than a second white flash.
     add(start+(small?14:22),small?200:331,t=>{
       const u=ease(t),fade=smooth(t*7)*(1-t)**1.35,a=smooth(t*7.6)*smooth((1-t)*1.43);
       const r=(15+33*u)*size;
       const foot=offset(p,0,16*scale*size);
       opaque(()=>{
         glow(foot,55*size,dark?'#180928':'#271222',fade*.49);
         ring(foot,r,lo,a*.48,2.3,r*.48);
       });
       ring(foot,r,hi,a*.52,.94,r*.48,-.3,.95*Math.PI);
       if(!small&&t<.34)flare(p,42*size,t/.34,mid);
       for(let j=0;j<count;j++){
         const f=rnd(32+j),b=j*2.4+seed;
         if(ice){
           const len=(13+13*f)*size*u;
           const root=offset(foot,cos(b)*r*scale*.64,sin(b)*r*scale*.32);
           const angle=-1.57+cos(b)*.67;
           const tip=polar(root,len*.92*scale,angle);
           opaque(()=>{
             stamp(tip,angle,len,[-1,-.26,-.22,-.35,1,0,-.14,.29,-1,.19],lo,.78*a,hi);
             stamp(tip,angle,len,[-1,-.26,-.22,-.35,1,0,-.28,-.04,-1,.19],hi,.89*a);
           });
           if(j%2===0)star(polar(tip,len*scale,angle),6,a,t,hi);
         }else if(cinder){
           const q=offset(p,cos(b)*r*.89*scale,(sin(b)*r*.63-t*t*(16+30*f))*scale);
           const angle=-1.57+cos(b)*.66+.29*sin(j+9*t);
           const len=(12+20*f)*size*(1-t*.66);
           opaque(()=>stamp(q,angle,len,[1,0,-.06,-.35,-.7,-.16,-.87,.1,-.2,.32,.4,.03],lo,.87*a));
           glow(q,16*size,mid,a*.44);
           stamp(q,angle,len*.65,shard,hi,a*.69);
         }else if(dark){
           const angle=b+2*u;
           const q=polar(p,scale*(16+28*(1-t))*size,angle);
           opaque(()=>stamp(q,angle-1.2,16*size,[1,0,-.25,.1,-1,.65,-.34,-.16], '#220e31',a,mid));
           ring(p,(18+16*f)*size,hi,a*.56,1.2,(20+14*f)*size,angle,angle+.71);
         }else{
           const angle=tangent+sin(b)*.89+(j%3===0?Math.PI:0);
           const q=polar(p,scale*(14+u*(25+32*f))*size,angle);
           if(school==='NATURE')stamp(q,angle-1.3*t,11*size,[1,0,.2,.38,-.54,.26,-1,0,.08,-.38],mid,a,hi);
           else stamp(q,angle+t*.24,(5+8*f)*size,shard,j%2?hi:mid,a);
         }
       }
     });
   }
   // Recovery wraps upward around the portrait. A curse reverses the motion.
   function blessing(p,start,restore,curse,small=false,gentle=false){
     const tone=curse?'#cb59f3':restore?'#46efaf':mid;
     const tint=curse?'#f5ceff':restore?'#efffc6':light;
     add(Math.max(0,start-86),gentle?(small?344:422):small?273:352,t=>{
       const phase=gentle?smooth(t):t;
       const a=pulse(t),r=26+7*sin(phase*Math.PI);
       const u=curse?1-phase:phase;
       const q=offset(p,0,(27-61*u)*scale);
       glow(q,40,tone,.44*a);
       for(let j=0;j<2;j++){
         const theta=u*6.1+j*Math.PI;
         ring(q,r,tone,a*.54,4,r*.34,theta-2.27,theta);
         ring(q,r,tint,a,1.2,r*.34,theta-1.75,theta);
         star(offset(q,r*scale*cos(theta),r*scale*.34*sin(theta)),6,a,u,tint);
       }
       for(let i=0;i<(small||lean?3:6);i++){
         const progress=gentle?clamp((t-.24*rnd(i+21))/.76):0;
         const v=gentle?(curse?1-progress:progress):(u+rnd(i))%1;
         const x=offset(p,(i%2?-1:1)*scale*(14+14*rnd(i+64)),(39-74*v)*scale);
         if(restore){
           const k=(2+2*rnd(i+30))*scale;
           line([offset(x,-k,0),offset(x,k,0)],2,tint,a*sin(v*Math.PI));
           line([offset(x,0,-k),offset(x,0,k)],2,tint,a*sin(v*Math.PI));
         }else stamp(x,curse?1.57:-1.57,6,[1,0,-.15,-.82,-.58,-.82,.13,0,-.58,.82,-.15,.82],tint,a*sin(v*Math.PI));
       }
     });
   }
   function sigil(p,r,t,a,flat=1){
     const place=(a,radius)=>offset(p,cos(a)*radius*scale,sin(a)*radius*scale*flat);
     ring(p,r,mid,.75*a,1.5,r*flat);
     ring(p,r*.82,light,a*.8,.8,r*.82*flat);
     for(let j=0;j<8;j++){
       const start=j*TAU/8+t;
       ring(p,r*.95,light,a,1.7,r*.95*flat,start,start+.44);
       stamp(place(start+.61,r*.91),start+.61,r*.092,shard,light,a);
     }
   }
   function charge(p=from,delay=0,duration=190){
     add(delay,duration,t=>{
       const a=pulse(t),r=lerp(34,14,ease(t));
       glow(p,51,deep,.74*a);glow(p,25,mid,.86*a);
       sigil(p,r,t*1.3,a*.85);
       for(let i=0;i<10;i++){
         const angle=i*2.4+t*.95;
         const q=polar(p,(r+(1-t)*rnd(i)*32)*scale,angle);
         line([q,polar(q,-9*scale,angle+.2)],1.1,light,a*(.4+.6*rnd(99+i)));
       }
       star(p,10+14*t,a,t*1.5);
     });
   }
   // Longitudinal and transverse falloff share the radial sprite cache.
   // Each pass has a soft edge, even on a high-DPI landscape viewport.
   function lens(p,angle,rx,ry,col,a){
     if(a<.004||rx<.01||ry<.01)return;
     const sprite=radial(col,col);if(!sprite)return;
     g.save();g.translate(p.x,p.y);g.rotate(angle);g.globalAlpha=clamp(a);
     const x=rx*scale,y=ry*scale;
     g.drawImage(sprite,-x,-y,x*2,y*2);g.restore()
   }
   function impact(p,start,duration=180,size=1,soft=false){
     const small=size<.8,count=small?4:lean||soft?6:9;
     add(start,duration,t=>{
       const u=ease(t),a=smooth(t*7)*smooth((1-t)*1.23),flash=a*(1-smooth(t*2.1));
       const radius=(9+35*u)*size;
       opaque(()=>lens(offset(p,0,12*scale),0,56*size,16*size,deep,.51*a));
       lens(p,0,(43+29*u)*size,8*size,light,.53*flash);
       glow(p,34*size,mid,.48*flash);
       for(let i=0;i<count;i++){
         const angle=i*2.399+1.9*size,seed=rnd(71+i);
         const q=polar(p,scale*radius*(.64+.69*seed),angle);
         lens(q,angle+1.57,13*size,6*size,mid,.56*a);
         if(soft)star(q,3+5*seed,sin(t*Math.PI)*.78,t);
         else lens(q,angle,(5+13*seed)*size*(1-t),2*size,light,.93*a)
       }
     });
   }
   // The position and velocity are sampled from one lifted path. Project
   // it onto the board too, so the contact shadow catches the leading orb
   // just as its altitude goes to zero at the recorded destination.
   function shot(start,end,delay=50,duration=220,kind=school,size=1,bend=1,strike=false,drive=0){
     const D=dist(start,end),angle=dir(start,end),wind=Math.min(D*.13,32*scale)*bend;
     const dx=end.x-start.x,dy=end.y-start.y;
     const wx=-wind*sin(angle),wy=wind*cos(angle);
     if(D<6*scale)return delay+duration;
     const small=size<.7,arrow=kind==='arrow',ice=kind==='FROST',fire=kind==='FIRE';
     const shadow=kind==='SHADOW',blood=kind==='BLOOD',leaf=kind==='NATURE',sun=kind==='HOLY';
     const fel=kind==='FEL',dark=blood||shadow;
     const [root,tint,lit]=colors[kind]||colors[school];
     const smoke=SpellForce.vapor(colors[kind]?kind:school);
     const phase=(start.x+.63*end.y)/scale;
     const height=Math.min(D*.085,scale*(small?12:ice||arrow?9:22));
     function track(t){
       const arc=sin(Math.PI*t);
       return {x:start.x+dx*t+wx*arc,y:start.y+dy*t+(wy-height)*arc}
     }
     const tail=Math.min(.91,(small?97:fire?149:ice?117:135)*(1+.43*drive)*scale/D);
     const fade=strike&&!small?164:lean||small?110:138;
     const v0=ice?.46:.23,v1=fire?1.09:shadow?.85:1;
     const progress=t=>t*(v0+t*(3-2*v0-v1+t*(v0+v1-2)));
     const steps=small?9:lean?11:16;
     // Spend part of the existing flight on compression at the caster.
     // Long casts get a longer windup, not a slow-moving projectile.
     const windup=drive?Math.min(.59,Math.max(0,1-(small?199:fire?340:323)/duration,
       (small?.14:fire?.34:.27)*smooth((duration-75)/173))):0;
     const kick=drive*Math.min(D*.068,scale*(small?7:17));
     const normalAtStart=angle+Math.PI*.5;
     function launch(ms,load){
       const v=clamp(ms/(small?75:117)),force=drive*(1-v)**2;
       const e=clamp(1+ms/Math.max(1,duration*windup));
       if(ms<0&&e<.02||v>=1)return;
       // Particles contract to the muzzle, then flare out across the
       // firing axis. The origin and the health gems never move.
       if(ms<0){
         const radius=(67-51*load)*size,alpha=smooth(e*3.1);
         for(let j=0;j<(small?5:lean?8:12);j++){
           const a=j*2.4+e*1.29,dist=radius*(.69+.58*rnd(64+j));
           const q=polar(start,scale*dist,a);
           lens(q,a-.26,(6+12*load)*size,1.74*size,lit,alpha*.84);
           glow(q,6*size,tint,.51*alpha)
         }
         return
       }
       const blast=polar(start,-kick*(1+v),angle);
       lens(blast,normalAtStart,size*(57+58*ease(v)),6*size,lit,force*.95);
       glow(blast,37*size,tint,force*.72);
       for(let j=0;j<6;j++){
         const a=angle+Math.PI+(j%2?1:-1)*(.48+j*.19);
         const q=polar(blast,(13+29*ease(v))*size*scale,a);
         lens(q,a,26*size,4*size,tint,force);
         lens(q,a,19*size,1.9*size,lit,force*.88)
       }
     }
     // The leading rim forms an opaque, incandescent shell. Jet lengths
     // respond to forward speed; a resting core never sprays a long tail.
     function fireHead(p,theta,head,speed,ms){
       const phase=ms*.026,r=head*scale;
       const center=polar(p,r*2,theta);
       const core=radial('head:FIRE',root,colors.FIRE);
       const pos=(x,y)=>offset(center,r*(x*cos(theta)-y*sin(theta)),r*(x*sin(theta)+y*cos(theta)));
       opaque(()=>{
         if(core){g.globalAlpha=1;g.drawImage(core,center.x-r*25,center.y-r*25,50*r,50*r)}
       });
       // Replace a uniform stream with tongues of incandescent gas torn
       // off the surface. Their roots follow the rotating molten shell.
       for(let i=0;i<7;i++){
         const f=i/3-1,phaseI=phase+2.4*i,y=f*17+sin(phaseI)*2;
         const jet=1-.81*Math.abs(f),length=16+speed*jet*(61+13*cos(phaseI));
         const q=pos(-length*.61,y*(1-.34*speed)),dirn=theta+.012*y+.1*sin(phaseI);
         SpellForce.cloud(g,'ember',q,r*length*1.79,r*23,.87,dirn);
         lens(q,dirn,head*length*.69,head*4.1,'#ff9924',.6);
         lens(q,dirn,head*length*.61,head*1.82,'#fff49d',.36+.49*jet)
       }
       SpellForce.cloud(g,'melt',center,48*r,48*r,1,theta+phase*.35);
       glow(pos(1,0),14*head,'#ff7612',.47);
       lens(pos(-11,1),theta,24*head,7*head,'#ffeb68',.66);
       // A heated compression front, just ahead of the incandescent core.
       for(let i=-3;i<=3;i++){
         const a=i*.395,q=pos(20*cos(a),19*sin(a));
         lens(q,theta+a+Math.PI*.5,11*head,4.5*head,'#ff650e',.78);
         lens(q,theta+a+Math.PI*.5,8*head,1.78*head,'#fff895',.82)
       }
     }
     // Rarefaction moves forward after the head arrives. No extra hit and
     // no change to the action clock, including when a hero is nearly adjacent.
     add(delay,duration+fade,x=>{
       const elapsed=x*(duration+fade),t=Math.min(1,elapsed/duration);
       const released=elapsed-duration*windup,flight=clamp((t-windup)/(1-windup));
       const load=windup?smooth(t/windup):0;
       const u=drive?flight*(.24+.76*flight):strike?progress(t):fire?t*(.32+.68*t):t*t*(2.6-1.6*t);
       const setback=load*(1-smooth(flight*2.4));
       const p=drive?polar(track(u),-kick*setback,angle):track(u);
       const theta=dir(track(u-.01),track(u+.01)),normal=theta+Math.PI*.5;
       const after=elapsed-duration,drift=elapsed*.015,alt=sin(u*Math.PI);
       const release=drive?smooth((after-17)/(fade-17)):smooth(after/fade);
       const energy=smooth(t*5)*(1-release);
       const trail=Math.min(u,tail)*(1-release);
       const z=size*(1+.20*alt+drive*(.06+.09*flight));
       const press=drive?1+.16*load-.38*setback:1;
       const head=z*smooth(t*6)*press*(1-smooth(after/(strike?57:44)));
       const above=height*alt;
       const room=clamp(D*trail/(49*scale*z)),opacity=energy*room;
       if(energy<.003)return;
       if(drive)launch(released,load);
       // A wider, cooler penumbra and the warm reflection of the core.
       if(!small){
         const floor=offset(p,0,above+10*scale*z);
         opaque(()=>lens(floor,0,37*z,13*z,'#1d0c17',energy*(.56-.23*alt)));
         lens(floor,0,44*z,14*z,tint,.26*energy);
       }
       // Draw old smoke first. The inner stream overtakes it, with the
       // helical filaments crossing in front and behind the brighter axis.
       for(let i=steps;i>0&&opacity>.002;i--){
         const f=i/steps,v=1-f,age=f*trail,spin=drift-f*8+phase;
         const pos=u-age,q=track(pos),r=z*(.42+.58*v);
         const axis=dir(track(pos-.01),track(pos+.01)),side=axis+Math.PI*.5;
         const k=sin(f*Math.PI),weight=opacity*(.18+.82*v)*smooth(v*5);
         const swirl=k*scale*z*(dark?16:leaf?13:fire?10:7);
         const curl=polar(q,swirl*sin(spin),side);
         if(!arrow&&i%2===0){
           const w=(fire?68:dark?62:53)*r*scale;
           const height=w*(fire?.74:dark?.83:.64);
           const haze=offset(curl,0,-f*f*scale*(fire?14:4));
           SpellForce.cloud(g,smoke,haze,w,height,weight*(dark?.96:.72),axis+.46*cos(spin));
         }
         opaque(()=>lens(q,axis,24*r,(arrow?4:dark?17:fire?19:13)*r,dark?'#1a052d':root,weight*.75));
         if(!arrow)lens(curl,axis,20*r,9*r,tint,(dark?.26:.51)*weight);
         lens(q,axis,19*r,(fire?10:arrow?1.45:4.9)*r,fire?'#ffb31a':dark?tint:lit,(dark?.32:.61)*weight);
         if(!arrow){
           const w=(.6+1.7*v)*r;
           const fork=polar(q,-swirl*sin(spin),side);
           lens(fork,axis+.27*cos(spin),15*r,w,lit,weight*.73);
           if(fire||fel)lens(curl,axis-.39*cos(spin),16*r,4*r,lit,weight*.74)
         }
       }
       const driftTime=elapsed/duration;
       if(drive&&opacity>.01){
         // Narrow streaks, shed tangentially, make the short acceleration
         // leg readable even with the head moving several pixels per frame.
         const speed=flight*opacity*drive;
         for(let i=0;i<(small?5:lean?8:13);i++){
           const f=(rnd(76+i)+elapsed*.0026)%1;
           const a=theta+(i%2?-1:1)*(.05+.17*rnd(41+i));
           const q=polar(track(u-trail*f),scale*z*(i%2?-1:1)*(12+28*f),normal);
           const radius=(6+24*rnd(376+i))*speed;
           lens(q,a,radius*1.4*z,3.1*z,tint,speed*(1-f));
           lens(q,a,radius*z,1.2*z,lit,speed*(1-f));
         }
         lens(polar(p,-28*z*scale,theta),theta,z*57,z*7,lit,.57*speed)
       }
       for(let i=0;i<steps;i++){
         if(i%2&&!detail)continue;
         const seed=rnd(i*133.62+phase),f=(seed+driftTime*1.18)%1;
         const alpha=sin(Math.PI*f)*opacity*(i%2?detail:1);
         const q=polar(track(u-f*trail),f**.7*(rnd(i+31)-.5)*57*scale*z,normal);
         const length=(1-f*.67)*(2+6*rnd(i+201))*z;
         if(leaf&&i%3===0)stamp(q,theta+drift+seed,length,[1,0,.08,.53,-1,0,-.25,-.38],i%2?'#a8ed50':tint,alpha);
         else if(ice&&i%2)stamp(q,theta+seed*1.5,length,shard,lit,.94*alpha);
         else lens(q,theta+f*(seed-.5),length,1.46*z,i%3?lit:tint,alpha);
       }
       if(head<.018)return;
       const turn=theta+drift,side=(o,a,r)=>polar(o,r*scale*head,a);
       opaque(()=>glow(p,(dark?38:30)*head,root,.88));
       glow(p,45*head,tint,dark?.29:.41);
       if(arrow){
         stamp(p,theta,30*head,[.22,0,-.22,.18,-.13,.04,-1,.04,-1.15,.16,-1.37,.16,-1.23,0,-1.37,-.16,-1.15,-.16,-1,-.04,-.13,-.04,-.22,-.18],lit,1,tint);
       }else if(ice){
         const crystal=(q,a,r)=>{
           opaque(()=>{
             stamp(q,a,r,[-1,0,-.39,-.43,.27,-.3,1,0,-.26,.44],root,.96);
             stamp(q,a,r,[-1,0,-.39,-.43,.27,-.3,1,0,-.33,.08],lit,.96);
             stamp(q,a,r,[-.33,.08,1,0,-.26,.44],tint,.98);
             stamp(q,a,r,[-.39,-.43,.27,-.3,-.33,.08],tint,.6);
           });
           lens(q,a,r*.87,r*.136,'#ffffff',.93);
         };
         for(const sign of [-1,1])crystal(side(p,theta+sign*2.46,12),theta-sign*.42,14*head);
         crystal(p,theta,23*head);
         star(side(p,theta-.39,13),8*head,.87,drift*.3,'#ffffff');
       }else if(fire&&drive){
         fireHead(p,theta,head,flight,elapsed);
       }else if(fire){
         const r=18*head*scale,core=radial('head:FIRE',root,colors.FIRE);
         opaque(()=>{
           if(core){g.globalAlpha=1;g.drawImage(core,p.x-r,p.y-r,2*r,2*r)}
           for(let i=0;i<5;i++){
             const a=turn+i*TAU/5,q=side(p,a,13+2*sin(3*a+drift));
             SpellForce.cloud(g,'ember',q,1.38*r,1.07*r,.86,theta+a*.4);
           }
         });
         glow(p,16*head,'#ffce31',.84);
         lens(side(p,theta,4),theta,13*head,9*head,'#fff9b5',.83);
         for(const sign of [-1,1]){
           const v=side(p,theta+sign*(.53+.21*sin(drift)),13);
           lens(v,theta+sign*.64,13*head,3.8*head,'#fff665',.91)
         }
       }else if(dark){
         // A dark pupil stays opaque in the centre of the violet spiral.
         opaque(()=>{
           glow(p,25*head,blood?'#450016':'#120321',1);
           ring(p,7*head,blood?'#550015':'#170222',1,14*head);
         });
         for(let j=0;j<3;j++){
           const a=j*TAU/3-drift;
           for(let k=0;k<6;k++){
             const d=a+k*.26,q=side(p,d,11+k*1.42);
             lens(q,d+1.22,(7+k)*head,(4-k*.24)*head,tint,.62-k*.08);
             if(k<3)lens(q,d+1.26,5*head,1.45*head,lit,.87-k*.22);
           }
         }
         lens(p,theta,7*head,2.5*head,lit,.92);
       }else if(sun){
         SpellForce.cloud(g,'sun',p,45*scale*head,45*scale*head,.91,turn);
         for(let j=0;j<4;j++)lens(p,Math.PI*.25*j+.06*sin(drift),head*(j%2?22:37),head*2,lit,.83);
         opaque(()=>ring(p,12*head,'#ffdc78',.91,1.16*head));
         glow(p,16*head,'#fffbc3',.85);
       }else if(leaf||fel){
         for(let j=-1;j<=1;j++){
           const a=theta+j*(.75+.16*sin(drift));
           const q=side(p,a+Math.PI,j?13:0);
           const r=(j?16:19)*head;
           opaque(()=>{
             stamp(q,a,r,leaf?[1,0,.58,.29,.08,.46,-.47,.35,-1,0,-.26,-.35,.15,-.36]:
                [1,0,.22,.37,-1,.22,-.48,0,-1,-.29,.22,-.26],root,.98);
             stamp(q,a,r,[1,0,.25,.37,-.45,.28,-1,0,.1,-.08],leaf?'#67be25':tint,.94);
           });
           lens(q,a,r*.96,r*.16,lit,.96);
         }
         glow(p,15*head,lit,.71);
       }else{
         SpellForce.cloud(g,smoke,p,45*scale*head,45*scale*head,.84,turn);
         for(let j=0;j<3;j++){
           const a=turn+j*TAU/3,q=side(p,a,14);
           lens(q,a+1.57,12*head,2.2*head,lit,.97);
           star(q,5*head,.9,a,lit)
         }
         star(p,13*head,.93,t*2.2,'#fff8ff');
       }
     });
     return delay+duration;
   }
   // An ionised channel has a luminous core with a wide falloff and
   // rotating wisps. The channel stops at the last recorded endpoint.
   function channel(tail,tip,thick,a,t,voidRay=false){
     const d=dist(tail,tip),angle=dir(tail,tip),normal=angle+Math.PI*.5;
     if(d<scale||a<.004)return;
     const center=mix(tail,tip,.5),r=d*.5/scale,count=lean?9:14;
     opaque(()=>lens(center,angle,r*1.25,26*thick,deep,.97*a));
     for(let i=0;i<=count;i++){
       const u=i/count,v=sin(u*Math.PI),phase=u*13-t*8;
       const q=mix(tail,tip,u);
       const arc=thick*scale*v*(5+3*sin(t*4))*sin(phase);
       if(i%2===0)SpellForce.cloud(g,SpellForce.vapor(school),q,49*scale*thick,32*scale*thick,.53*a,angle+phase*.2);
       lens(q,angle,thick*28,thick*13,mid,.62*a);
       lens(q,angle,r/count*2.8,thick*3.8,voidRay?mid:light,a*.9);
       for(const sign of [-1,1])lens(polar(q,sign*arc,normal),angle+sign*.3*cos(phase),r/count*2.2,thick*1.5,light,.66*a);
     }
     glow(tip,25*thick,mid,.63*a);
     lens(tip,normal,33*thick,4*thick,light,.87*a);
   }
   function beam(origin,dest,start,end,small=false){
     if(dist(origin,dest)<scale*3)return;
     const thick=small?.68:1,travel=Math.max(20,end-start),decay=small?84:144;
     add(start,travel+decay,x=>{
       const elapsed=x*(travel+decay),u=clamp(elapsed/travel);
       const v=clamp((elapsed-travel)/decay),a=clamp(u*4)*(1-v);
       channel(mix(origin,dest,v*v),mix(origin,dest,u*u),thick,a,x);
     });
   }
   function gather(p,start,duration=260){
     add(start,duration,t=>{
       const a=pulse(t);
       glow(p,55,deep,.56*a);sigil(p,22+14*ease(t),1.9*t,a,.52);
       for(let j=0;j<11;j++){
         const q=polar(p,scale*(58-46*ease(t)),j*2.4+t*1.75);
         star(q,3+4*rnd(j),a,t*2);
       }
       glow(p,24,light,a*t);
     });
   }
   function column(p,start,duration=340,size=1){
     add(start,duration,t=>{
       const a=pulse(t),r=25*size*(.6+.4*t);
       for(let j=0;j<9;j++){
         const q=offset(p,(j-4)*r*scale*.23,scale*28),l=(60+60*rnd(j))*size;
         line([q,offset(q,0,-l*scale*t)],j%2?3:8,mid,a*.15);
         line([q,offset(q,0,-l*.75*scale*t)],1,light,a*.48);
         if(j%2)star(offset(q,0,-l*.75*scale*t),4,a,t);
       }
       ring(offset(p,0,23*scale),r*1.2,light,a,1.5,r*.45);
       glow(p,43*size,light,a*.65);
     });
   }
   // Spell-summoned pieces resolve into their actual positions. The flare
   // contracts into an oval before the board brings the portrait forward.
   function summonVortex(o,start,count){
     const span=count===1?1240:count<4?865:645;
     const gold=['#e36e17','#ffae3c','#fff4b1'];
     const [edge,flame,core]=['SHADOW','FEL','FROST'].includes(school)?[deep,mid,light]:gold;
     const weight=count>3?.75:1;
     add(start,span,t=>{
       const fill=smooth(t*3.6),fade=smooth((1-t)*3.1),power=fill*fade;
       const size=weight*(.37+.63*fill-.36*smooth((t-.74)*4));
       const alpha=smooth(t*6)*fade;
       glow(o,73*size,edge,alpha*.35);
       glow(o,54*size,flame,power*.64);
       glow(o,42*size,core,power*.83);
       for(let j=0;j<5;j++){
         const points=[],angle=j*TAU/5+5.7*t;
         for(let k=0;k<=13;k++){
           const u=k/13,r=(10+u*(49-26*fill)+2*sin(t*14+u*5+j))*size*scale;
           points.push(offset(o,cos(angle-u*1.57)*r,1.24*sin(angle-u*1.57)*r));
         }
         line(points,7*size,flame,alpha*(.37-.21*t));
         line(points,2*size,core,alpha*.52);
       }
       for(let j=0;j<(lean||count>2?14:34);j++){
         const u=(t*1.4+rnd(j+413))%1,angle=j*2.4+t*3;
         const r=(28+u*32)*size*scale;
         const q=offset(o,cos(angle)*r,sin(angle)*r-19*u*scale);
         const a=alpha*sin(u*Math.PI);
         glow(q,4*size,flame,.54*a);stamp(q,angle,1.9*size,shard,core,.94*a);
       }
       if(t>.46){
         const u=clamp((t-.46)/.49),radius=22+u*37;
         ring(o,radius,flame,sin(Math.PI*u)*.54,3,radius*.98);
         ring(o,radius+1,core,sin(Math.PI*u)*.92,1,radius*.98);
       }
     });
   }
   function portal(e,delay=0,count=1){
     if(cast){summonVortex(arrival(e),delay+95,count);return}
     const o=arrival(e),base=offset(o,0,20*scale),start=delay+100;
     gather(base,start,310);
     if(school==='HOLY')column(o,start+45,325);
     else if(school==='SKY')lightning(offset(o,28*scale,-86*scale),o,start+40,230);
     else add(start+35,295,t=>{
       const a=pulse(t);
       for(let j=0;j<9;j++){
         const dx=cos(j*2.4+t*2)*26*scale;
         const q=offset(base,dx,-(45+30*rnd(63+j))*scale*t);
         line([offset(base,dx*.62,0),q],4,mid,a*.33);
         stamp(q,t*3+j,4+6*rnd(45+j),shard,light,a*.9);
       }
       glow(o,28,light,a*t);
     });
   }
   function lightning(p,q,start,duration=230,small=false){
     const theta=dir(p,q),normal=theta+Math.PI*.5,base=q.x*.047+q.y*.013+p.x*.051;
     const distance=dist(p,q),width=small?.79:1;
     const strength=Math.min((small?31:38)*scale,distance*.24);
     const count=small?9:14;
     if(distance<scale)return;
     add(start,duration,t=>{
       const pts=[p],a=pulse(t),phase=t*4.75,seed=Math.floor(phase),blend=smooth(phase-seed);
       if(a<.005)return;
       // Split the path into persistent bends and shorter flickering steps.
       // The secondary discharge changes at successive pulses, never per frame.
       for(let i=1;i<count;i++){
         const key=base+seed+i*71,u=i/count;
         const drift=lerp(rnd(key),rnd(key+1),blend)-.5;
         const len=strength*(drift+.39*sin(base+u*9+phase*.89))*(1-.38*t)*sin(u*Math.PI);
         pts.push(polar(mix(p,q,u),len,normal));
       }
       pts.push(q);
       const flicker=.78+.22*cos(phase*6.28);
       opaque(()=>{
         for(let i=0;i<count;i+=2)glow(pts[i],34*width,'#24168f',.50*a);
       });
       for(let i=1;i<=count;i++){
         const prev=pts[i-1],end=pts[i],o=mix(prev,end,.5);
         const len=dist(prev,end)/scale,dirn=dir(prev,end);
         lens(o,dirn,len*.78+12,18*width,'#5167ff',a*.54);
         lens(o,dirn,len*.72+7,8*width,'#82dfff',a*.71);
       }
       line(pts,width*5.4,'#5ab2ff',a*.68);
       stroke((1.84+.95*flicker)*width,'#f1ffff',a*.95);
       for(let i=2;i<count-1;i+=small?4:3){
         const v=(i%2?-1:1),r=scale*(13+22*rnd(i+base));
         let u=pts[i];
         for(let j=0;j<4;j++){
           const angle=theta+v*(.35+1.12*rnd(base+seed+i*7+j));
           const next=polar(u,r*(.56-j*.086),angle);
           const alpha=a*(1-.22*j);
           lens(mix(u,next,.5),angle,13,4.3,'#569dff',alpha*.9);
           line([u,next],width*(1.37-.22*j),'#b7f5ff',alpha);
           u=next;
         }
       }
       glow(q,24*width,'#7fd8ff',a*.48);
       lens(q,0,32*width,3.8*width,'#b9faff',a*.61);
     });
   }
   // Pockets of ink first thicken beneath the row. Their bright centres
   // climb at different speeds, leaving a few motes above the settling haze.
   function shadowBank(o,width){
     const count=lean?18:29;
     add(79,709,t=>{
       const rise=ease(t),a=smooth(t*4.1)*smooth((1-t)*1.64);
       for(let i=0;i<count;i++){
         const f=(i+.5)/count;
         const u=clamp((t-rnd(i+42)*.118)*1.16);
         const x=(f-.5)*width*(.87+.24*rise)+sin(i+u*5)*scale*9;
         const y=scale*((rnd(i+19)-.5)*42+15-26*u+sin(u*7+f*17)*8);
         const p=offset(o,x,y),r=(26+25*rnd(i+34))*(.41+rise*.82);
         const alpha=pulse(u)*a;
         if(alpha<.01)continue;
         opaque(()=>glow(p,r*1.07,'#27053d',alpha*.79));
         glow(p,r,deep,alpha*.46);
         glow(offset(p,0,-8*scale),r*.71,mid,alpha*.29);
         if(i%2===0)star(offset(p,0,(1-u)*24*scale),2.8,alpha*.71,2*u+i);
       }
     });
   }
   // The beam is narrow against the table. Its source glows first, then the
   // contact darkens from the middle while the last wisps leave both ends.
   function shadowRay(origin,dest){
     const start=284,hit=416;
     add(0,631,t=>{
       const a=smooth(t*2.35)*smooth((1-t)*2.32);
       opaque(()=>glow(origin,51,'#210638',a*.94));
       for(let i=0;i<8;i++){
         const d=13+9*sin(i*2+t*8),p=polar(origin,scale*d,i*2.4-t*3.6);
         glow(p,15+rnd(55+i)*9,mid,a*.34);
       }
       glow(origin,23,light,a*.37);
     });
     add(start,475,t=>{
       const elapsed=475*t,head=smooth(elapsed/(hit-start));
       const tail=smooth((elapsed-237)/238),a=smooth(t*6.8)*smooth((1-t)*1.74);
       const first=mix(origin,dest,tail),last=mix(origin,dest,head);
       channel(first,last,.93,a,t,true);
     });
     add(hit-32,464,t=>{
       const a=pulse(t);
       opaque(()=>glow(dest,40,'#26013a',.75*a));
       glow(dest,31,mid,.59*a);
       for(let i=0;i<8;i++){
         const q=polar(dest,(9+25*ease(t))*scale,2.4*i+.4*t);
         glow(q,9+rnd(i)*8,mid,a*.41);
       }
     });
     return hit;
   }
   function area(side,rounds,targets){
     const row=zone(side),lane=row.w||w*.54;
     // A short formation should light up its occupied stretch, not the
     // whole table. Hero effects have their own track outside this row.
     const xs=targets.map(uid=>at(uid).x);
     const left=xs.length?Math.min(...xs):row.x-lane*.5,right=xs.length?Math.max(...xs):row.x+lane*.5;
     const o={x:(left+right)*.5,y:row.y},width=Math.min(lane,Math.max(lane*.43,right-left+124*scale));
     const span=width*.49/scale,ground=offset(o,0,17*scale);
     if(school==='SHADOW'){
       shadowBank(row,Math.min(w*.72,lane+h*.085));
       return;
     }
     // A foreshortened break in the table under the row. A second damage
     // pass should travel over the same seam, not spawn a second blizzard.
     for(let j=0;j<Math.min(rounds,4);j++){
       const delay=162+j*108;
       add(delay,237,t=>{
         const r=span*(.05+.95*ease(t)),a=pulse(t);
         const y=27*ease(t);
         opaque(()=>{
           ring(ground,r,'#210d23',.63*a,7,y);
           ring(ground,r,deep,.86*a,4.6,y);
         });
         ring(ground,r,mid,a*.68,2.2,y);
         ring(ground,r*.97,light,.6*a,.9,y*.93);
         for(let i=-1;i<=1;i+=2){
           const q=offset(ground,i*r*scale,0);
           flare(q,24,t);
           stamp(q,i>0?0:Math.PI,12,shard,light,a);
         }
       });
     }
     add(60,400,t=>{
       const a=pulse(t);
       g.save();g.translate(o.x,o.y);g.scale(width/(104*scale),1);
       glow({x:0,y:0},62,deep,.53*a);
       g.restore();
       for(let i=0;i<(lean?22:36);i++){
         const x=(rnd(i+103)-.5)*width;
         const u=clamp((t-rnd(19+i)*.18-Math.abs(x/width)*.22)*1.43);
         const dx=x+((school==='FROST'?-.47:.1)*u*80+14*sin(i+4*u))*scale;
         const y=(rnd(i+52)-.5)*37+(u-.5)*90*(school==='FROST'?1:-1);
         const p=offset(o,dx,y*scale),v=pulse(u)*.84;
         if(!v)continue;
         if(school==='FROST'){
           stamp(p,1.99,7+rnd(i+300)*10,shard,light,v*.94);
           line([p,offset(p,13*scale,-26*scale)],4,mid,.53*v);
           if(i%3===1)star(offset(p,0,7*scale),6,v,t);
         }else if(school==='FIRE'||school==='FEL'){
           glow(p,18,mid,.73*v);stamp(p,-1.6+sin(i+t*6)*.24,7+rnd(i+50)*11,shard,light,v*.88);
         }else star(p,5+rnd(i+4)*7,v,t+i);
       }
       ring(o,(width*.43/scale)*ease(t),mid,a*.5,1.2,33*ease(t));
     });
   }
   function ward(p){
     const tint=SecretUI.tint(ctx.c),height=Math.min(24*scale,dist(from,p)*.23);
     const arc=t=>offset(mix(from,p,t),sin(t*Math.PI)*height*(n?1:-1),-sin(t*Math.PI)*height);
     add(0,248,t=>{
       const a=smooth(t*8)*smooth((1-t)*5),pos=arc(smooth(t));
       for(let j=5;j>0;j--){
         const q=arc(smooth(t-j*.044));
         line([q,arc(smooth(t-(j-1)*.044))],5-j*.73,tint,a*(6-j)*.1);
       }
       glow(pos,18,tint,a*.94);
       stamp(pos,t,9,sparkShape,'#ffffe8',a);
     });
     add(172,173,t=>{
       const u=ease(t),a=smooth(t*3);
       glow(p,38-16*u,tint,.76*a);glow(p,18,'#ffec93',a);
       stamp(p,.58+u*.42,22*a,sparkShape,'#ffffff',a);
       for(let i=0;i<7;i++){
         const q=polar(p,scale*(9+14*rnd(i))*ease(t),i*2.4);
         stamp(q,i*.37+t,4.1*(1-t),sparkShape,'#fff9cf',pulse(t))
       }
     });
   }
   function counterSpark(p){
     shot(from,p,52,178,'orb',.82);
     add(136,305,t=>{
       const v=pulse(t);
       glow(p,43,deep,.8*v);sigil(p,27+4*t,t,v);
       for(const sign of [1,-1])line([offset(p,-15*scale,sign*15*scale),offset(p,15*scale,-sign*15*scale)],4,light,v);
     });
   }
   // Pair each visible impact with its actual resolution record. A slow
   // frame can cross several contacts, so keep the schedule independent
   // of the particle track's visibility window.
   const contacts=[];
   const cue=(time,list,meta)=>contacts.push({time,list,meta});
   const hurts=e=>e.type==='damage'||e.type==='shield'&&!e.value;
   const restores=e=>e.type==='heal';
   const modifies=e=>e.type==='buff'||e.type==='silence'||e.type==='armor'||e.type==='shield'&&e.value;
   const ends=e=>['death','remove','banish'].includes(e.type);
   // Stagger the crystal facets and the forward edge of the frost cloud.
   // The static frozen state is drawn only when the effect completes.
   function frostBloom(o,start,small){
     const strength=small?.67:1;
     add(start,493,t=>{
       const u=ease(t),a=pulse(t),w=scale*strength;
       glow(o,42*strength,'#5eb9fd',a*.42);
       for(let j=0;j<11;j++){
         const angle=TAU*j/11+.17,r=24+17*rnd(j+71);
         const z=smooth((t-.1*rnd(j))*4),p=polar(o,r*w*(.35+.65*u),angle);
         stamp(p,angle,12*z*strength,[1,0,-.38,.32,-1,0,-.41,-.31],'#70b8ff',a*.66,'#ceffff');
         line([p,polar(p,8*w*z,angle)],1,'#e6ffff',a*.88);
       }
       for(let j=0;j<12;j++){
         const p=polar(o,w*(32+17*rnd(j+151))*u,j*2.4);
         glow(offset(p,0,-9*t*w),14*strength,'#95d9fa',a*.19);
       }
     });
   }
   function contactFX(p,time,list,small=false){
     const hurt=list.find(hurts),ice=list.some(e=>e.type==='freeze');
     const heal=list.some(restores),alter=list.some(modifies);
     const curse=list.some(e=>e.type==='silence'||e.type==='buff'&&(e.value<0||e.hp<0));
     const vanishes=!hurt&&list.some(ends);
     const size=small?.71:Math.min(1.36,.89+Math.sqrt(Math.max(0,hurt?.value||1))*.16);
     if(ice)frostBloom(p,time,small);
     if(hurt||ice||vanishes){
       residue(p,time,size,small,ice);
       if(vanishes&&!small)gather(p,time-92,220);
     }else if(heal||alter){
       blessing(p,time,heal,curse,small);
       if(!small&&heal)column(p,time-118,302);
       if(list.some(e=>e.type==='armor'))crest(p,time-72,.79);
     }
     impact(p,time,small?142:187,size,!hurt&&!vanishes);
   }
   // Split by ordinal hit on each target, preserving the actual event
   // references. Multiple ticks of a row clear are separate contacts.
   function wavefront(list,rows,storm){
     const times=new Map(),rounds=[[]];
     for(const e of list){
       const count=times.get(e.target)||0;
       const index=hurts(e)?count:Math.max(0,count-1);
       if(hurts(e))times.set(e.target,count+1);
       (rounds[index]??=[]).push(e);
     }
     for(const side of rows){
       const targets=[...new Set(list.filter(e=>e.target>=2&&e.side===side).map(e=>e.target))];
       area(side,rounds.length,targets);
     }
     const step=Math.min(108,324/Math.max(1,rounds.length-1));
     for(const [index,group] of rounds.entries()){
       const t=247+index*step;
       cue(t,group);
       if(index>0&&rounds.length>4&&index%Math.ceil((rounds.length-1)/3)!==0)continue;
       const targets=new Set(group.map(e=>e.target));
       for(const uid of targets){
         const p=at(uid);
         if(!index&&storm)lightning(from,p,80,192);
         else if(!index&&uid<2)shot(from,p,55,192,school,.75);
         const contact=group.filter(e=>e.target===uid);
         if(!index&&(uid<2||targets.size<=(lean?3:5)))traceTarget(p,t,contact.some(restores),true);
         // Numbers are simultaneous. The softer surface effects fan out
         // from the centre, never delaying the underlying contact signal.
         const ripple=t+Math.min(45,Math.abs(p.x-center.x)*.22/scale);
         if(index||targets.size>7){
           add(ripple,148,x=>star(p,17*(1-x),pulse(x)*.75,x*2));
           if(contact.some(e=>e.type==='freeze'))residue(p,ripple,.65,true,true);
           else if(!index&&contact.some(modifies))blessing(p,t,false,false,true);
         }else contactFX(p,ripple,contact,true);
       }
     }
   }
   function chain(hits,to,domino){
     const uid=ctx.a?.target,first=hits.filter(e=>e.target===uid);
     traceTarget(to,231);
     beam(from,to,70,231);
     cue(231,first);contactFX(to,231,first);
     let prev=to,when=231;
     for(const id of new Set(hits.map(e=>e.target))){
       if(id===uid)continue;
       const next=at(id),group=hits.filter(e=>e.target===id);
       const start=domino?when:231;
       when=start+(domino?66:102);
       beam(prev,next,start,when,true);
       cue(when,group);contactFX(next,when,group,true);
       if(domino)prev=next;
     }
   }
   // A soft cast follows the released card. Each point on the silk is a
   // slightly earlier sample of the same route, so it gathers at both ends.
   function silk(src,dst,delay,span,tint,core){
     const distance=dist(src,dst);
     if(distance<12*scale)return;
     const bend=Math.min(distance*.19,48*scale);
     const room=n?h-Math.max(src.y,dst.y):Math.min(src.y,dst.y);
     const nx=(dst.y-src.y)/distance,ny=(src.x-dst.x)/distance;
     const dx=nx*bend*.64,dy=(n?1:-1)*Math.min(bend,Math.max(0,room*.68));
     const sample=t=>{
       const u=smooth(t),arc=4*u*(1-u);
       return offset(mix(src,dst,u),dx*arc,dy*arc);
     };
     const trail=.37,count=lean?7:11;
     add(delay,span*(1+trail),x=>{
       const t=x*(1+trail),a=smooth(t*5)*smooth((1+trail-t)/trail);
       let p=sample(t);
       glow(p,26,tint,a*.77);stamp(p,t*1.8,11,sparkShape,core,a);
       let filament=p;
       for(let j=1;j<=count;j++){
         const q=sample(t-j*trail/count),v=1-(j-.5)/count;
         if(q.x===p.x&&q.y===p.y)continue;
         line([p,q],12*v,tint,.29*a*v);
         line([p,q],2.4*v,core,.84*a*v);
         const wave=9*scale*sin(Math.PI*v)*sin(v*6+t*4);
         const trace=offset(q,nx*wave,ny*wave);
         line([filament,trace],1.6,core,.64*v*a*detail);
         filament=trace;
         if(j%2===0)stamp(offset(q,0,scale*8*sin(j*4+t*7)*(1-v)),t+j,3*v,shard,core,a*v*detail);
         p=q;
       }
     });
   }
   // Use only the public destination of a draw, never its identity. The
   // last warm highlight meets the deck lift in Motion.draws. A gained
   // card instead materialises right where the spell left the hand.
   function supply(src,event,start,profile){
     const gained=event.type==='gain',side=event.side??n;
     const dst=gained?release:side===n?pile:point('.h'+side+' .pile',{x:w*.84,y:h*(side?.33:.67)});
     const span=gained?266:224+95*clamp(dist(src,dst)/(350*scale));
     const arrive=start+span;
     if(profile)add(start-44,span+133,t=>ExpMotion.paint(g,profile,src,h,t,.71,.48,'spell',n,detail));
     silk(src,dst,start,span,mid,light);
     add(arrive-115,235,t=>{
       const u=smooth(t),a=pulse(t),r=(gained?46:34)-19*u;
       glow(dst,47,deep,a*.32);
       glow(dst,33,'#ffc871',a*.54);
       for(let i=0;i<2;i++){
         const angle=Math.PI*i+u*2.42,b=angle-1.86;
         ring(dst,r,mid,a*.54,3,.7*r,b,angle);
         ring(dst,r,'#fff4bd',a*.91,1,.7*r,b+.6,angle);
         const tip=offset(dst,cos(angle)*r*scale,sin(angle)*r*scale*.7);
         stamp(tip,angle,5,sparkShape,'#fff4bd',a);
       }
       star(dst,10*u,smooth(t*2)*smooth((1-t)*3),u,'#fff3c7');
     });
   }
   function support(hits,delivery){
     const profile=ExpMotion.lookup(ctx.c.id,4);
     const targets=[...new Set(hits.map(e=>e.target))];
     charge(release,0,248);
     if(!targets.length){supply(release,delivery,114,profile);return}
     const many=targets.length>1,heal=hits.some(restores);
     const curse=hits.some(e=>e.type==='silence'||e.type==='buff'&&(e.value<0||e.hp<0));
     const anchor=many?targets.reduce((p,id,i)=>mix(p,at(id),1/(1+i)),release):at(targets[0]);
     const span=188+118*clamp(dist(release,anchor)/(265*scale)),contact=131+span;
     if(profile)add(89,span+326,t=>ExpMotion.paint(g,profile,anchor,h,t,many?.95:.8,profile.sheet?.68:.39,'spell',n,detail));
     silk(release,anchor,131,span,curse?'#c463e2':heal?'#4deab1':mid,heal?'#eaffd3':light);
     // State changes stay simultaneous. Only the rim travels outwards.
     cue(contact,hits);
     for(const id of targets){
       const p=at(id),list=hits.filter(e=>e.target===id),restore=list.some(restores);
       const dark=list.some(e=>e.type==='silence'||e.type==='buff'&&(e.value<0||e.hp<0));
       const time=contact+Math.min(76,dist(anchor,p)*.37/scale);
       if(!many)traceTarget(p,contact,restore);
       if(list.some(e=>e.type==='armor'))crest(p,time-68,.81);
       if(targets.length<=7)blessing(p,time,restore,dark,many,true);
       else add(time-66,294,t=>glow(p,32,restore?'#64ffce':mid,pulse(t)*.51));
     }
     if(delivery)supply(anchor,delivery,contact+30);
   }
   let sourceTimed=false;
   function spell(){
     if(ctx.countered){
       charge(from,0,236);counterSpark(mix(from,center,.62));return;
     }
     const {c,to}=ctx,text=c?.text||'',slot=point('.h'+n+' .conditions',offset(hero,0,-7.1*scale));
     const profile=cast&&!ctx.hidden&&!ctx.preview&&CardStage.get(ctx,c);
     if(cast&&!n&&!profile){
       // A few pieces of blue foil drift away at the actual release point.
       add(103,397,t=>{
         const a=pulse(t),u=ease(t);
         for(let i=0;i<(lean?15:24);i++){
           if(i%2&&!detail)continue;
           const opacity=a*(i%2?detail:1);
           const theta=i*2.39996,r=scale*(19+u*(14+42*rnd(i+25)));
           const p=offset(release,r*cos(theta),1.32*r*sin(theta)-16*t*scale);
           stamp(p,theta+t*2,1.8+2.3*rnd(i+7),shard,'#bef5ff',opacity*.77);
           glow(p,5,'#65c8ff',opacity*.31);
         }
       });
     }
     if(c?.secret){ward(SecretUI.landing(s.p[n],w,h));return}

     const validHits=events.filter(e=>['damage','shield','armor','heal','buff','freeze','silence','death','banish','remove'].includes(e.type)&&
       e.target!=null&&valid(at(e.target)));
     // Keep health restoration tied to the hit that caused it. Never route
     // a reflected ray to a hero just because they have lifesteal.
     const returns=new Map();
     let source;
     const hits=validHits.filter(e=>{
       if(hurts(e))source=e;
       if(source&&e.target!==source.target&&restores(e)){
         if(!returns.has(source))returns.set(source,[]);
         returns.get(source).push(e);return false;
       }
       return true;
     });
     const harm=hits.filter(hurts);
     const splits=to&&(/相邻随从|相邻的随从|向左侧或右侧/.test(text)||c?.code==='MIS_027');
     const wave=/所有|每个|全部|全场/.test(text)&&(!to||new Set(harm.map(e=>e.target)).size>1);
     const multi=harm.length>1&&(!wave||/随机分配|随机.*次/.test(text));
     const main=harm.length&&!wave?harm:hits,unique=[...new Map(main.map(e=>[e.target,e])).values()];
     const summoned=events.filter(e=>e.type==='summon'&&e.side===n).slice(0,7);
     const isLightning=/闪电|雷霆|雷击/.test(c?.name||'');
     const isBeam=/射线|光束|激光|光炮|贯穿/.test(c?.name||'');
     if(profile){
       const design=StageFields.get(c.code);
       const gates=summoned.map(arrival);
       const local=design&&StageSupport.plan(ctx,design,{events,hits:validHits,gates,hero,hand,pile,slot,center,point,scale});
       if(local?.length){
         const end=CardStage.contact(profile),many=local.length>2;
         // Schedule all targets on one contact. Extra decoration must not
         // duplicate a heal, re-time a draw, or hold input for a long tail.
         for(const [index,{pt,local:mode,cards}] of local.entries()){
           const power=many?.78:1;
           CardStage.start(ctx,c,pt,profile,{power,scale:many?.78:1,batch:{local:mode,cards,index}})
         }
         sourceTimed=true;
         if(validHits.length)cue(end,validHits);
         add(0,end+80,()=>{});
         return
       }
       const area=wave&&harm.length>1||design?.area;
       const first=harm[0]||hits[0];
       const row=area&&first&&hits.every(e=>e.side===first.side)?zone(first.side):
         area&&!first&&/敌方|敌人/.test(text)?zone(1-n):area&&!first&&/友方/.test(text)?zone(n):center;
       const mana=()=>point('.h'+n+' .fraction')||point('.h'+n+' .manaCount',hero);
       const route=design?.route;
       const draws=events.filter(e=>e.type==='draw'&&(e.side==null||e.side===n));
       const giving=route==='gain'||route==='draw'||route==='return';
       const portalCenter=gates.length?gates.reduce((prev,pt,j)=>mix(prev,pt,1/(j+1))):undefined;
       const anchor=route==='mana'?mana():route==='deck'?pile:giving?hand:
         route==='discover'||route==='split'?center:route==='equip'?point('.h'+n+' .blade',hero):undefined;
       const dst=area?row:at(first?.target)||to||
         (anchor|| (profile.dest==='deck'?pile:profile.dest==='hand'?hand:profile.dest==='hero'?hero:
          portalCenter|| (events.some(e=>e.type==='shuffle')?pile:
          events.some(e=>e.type==='gain'||e.type==='draw')?hand:c.quest?slot:hero)));
       // Only expose counts and landing offsets already announced by the engine.
       const transfers=events.filter(e=>(e.side==null||e.side===n)&&
         (route==='deck'?e.type==='shuffle':route==='draw'?e.type==='draw':e.type==='gain'||e.type==='return'));
       const batch={area:!!area,direct:!!harm.length,cards:transfers.length,gates:gates.map(pt=>[(pt.x-dst.x)/scale,(pt.y-dst.y)/scale])};
       sourceTimed=CardStage.start(ctx,c,dst,profile,{power:harm.length&&!area?.82:1,batch});
       if(!harm.length){
         const end=CardStage.contact(profile);
         const span=Math.min(end,profile.flight?.[1]||255);
         const origin=route==='draw'&&draws.length?pile:from;
         if(dist(origin,dst)>scale*44)silk(origin,dst,end-span,span,mid,light);
         if(origin===pile){
           for(let i=1;i<Math.min(4,draws.length);i++){
             const delta=(n?1:-1)*i;
             silk(pile,offset(dst,delta*18*scale,0),end-span+58*i,span,mid,light)
           }
         }
         // Each actual body lights its own slot; a blocked summon creates no ghost.
         if(gates.length>1)gates.forEach((pt,j)=>{
           const span=Math.min(219,end),lag=Math.min(90,j*26);
           const off=offset(dst,0,(n?1:-1)*47*scale);
           silk(off,pt,end-span+lag,span,mid,light);
           add(end-71+lag,286,t=>{
             const a=pulse(t),r=13+29*ease(t);
             glow(pt,39,mid,.51*a);
             ring(pt,r,mid,a*.38,4,r*.64);
             ring(pt,r,light,a*.79,1,r*.64)
           })
         });
         if(['buff','heal','armor','freeze'].includes(route)&&unique.length>1)
           unique.slice(0,7).forEach(e=>blessing(at(e.target),end,route==='heal',false,true,true));
         if(validHits.length)cue(end,validHits);
         // Keep the action alive until contact without blocking on afterglow.
         add(0,end+80,()=>{});
         return
       }
     }
     const directed=harm.length&&SpellForce.choreograph(ctx,{g,w,h,scale,lean,school,hits,add,cue,hero,zone,center,profile,
       glow,line,ring,stamp,opaque,shot,lightning,beam,blessing,frostBloom,shard,deep,mid,light,lens});
     if(cast&&!harm.length&&!summoned.length&&!ctx.volley&&!ctx.hidden){
       const delivery=events.find(e=>e.type==='draw'||e.type==='burn'||e.type==='shuffle')||events.find(e=>e.type==='gain');
       if(hits.length?hits.every(e=>restores(e)||modifies(e)):delivery&&!to){
         support(hits,delivery);return;
       }
     }
     if(!directed)charge(from,0,236);
     // Resource spells resolve on the mana bank. A temporary discount
     // goes to the hand rather than jumping straight onto the portrait.
     if(cast&&!hits.length&&!to&&!summoned.length&&!ctx.volley&&!ctx.hidden){
       const profile=ExpMotion.lookup(c.id,4);
       const discount=profile?.code==='CORE_EX1_145';
       if(discount||profile?.code==='GAME_005'||profile?.code==='CORE_EX1_169'){
         // The expanded fan swaps the compact count for a vertical bank.
         // Hidden targets have an empty rect at the viewport origin.
         const dst=discount?hand:point('.h'+n+' .fraction')||point('.h'+n+' .manaCount',hero);
         const span=198+78*clamp(dist(from,dst)/(350*scale));
         const [,tone,core]=profile.color;
         silk(from,dst,101,span,tone,core);
         add(98,span+247,t=>ExpMotion.paint(g,profile,dst,h,t,.74,.78,'spell',n,detail));
         return;
       }
     }
     if(!directed&&ExpMotion.cast(ctx,{g,h,add,cue,hits:validHits,arrival,summoned,hero,hand,pile,zone,center,portal,contactFX}))return;
     if(!directed){
     if(splits){
       chain(hits,to,c?.code==='MIS_027');
     }else if(multi){
       volley(harm);
     }else if(wave||unique.length>1&&!to){
       const rows=new Set(unique.filter(e=>e.target>=2).map(e=>e.side));
       if(!rows.size&&wave&&!unique.length){
         if(/敌方|敌人/.test(text))rows.add(1-n);
         else if(/友方|你的随从/.test(text))rows.add(n);
         else if(/随从/.test(text)){rows.add(0);rows.add(1)}
       }
       wavefront(hits,rows,isLightning);
     }else if(to||unique.length){
       const p=to||at(unique[0].target);
       const dark=school==='SHADOW'&&harm.length&&dist(from,p)>scale*39;
       const flight=258+104*clamp((dist(from,p)/scale-68)/352);
       const t=dark?shadowRay(from,p):isLightning?232:isBeam?271:
         shot(from,p,94,flight,school,school==='FIRE'?1.19:1);
       if(!dark){
         traceTarget(p,t,!harm.length&&hits.some(restores));
         if(isLightning)lightning(from,p,127,217);
         else if(isBeam)beam(from,p,93,t);
       }
       cue(t,hits);contactFX(p,t,hits);
     }else if(summoned.length){
       shot(from,arrival(summoned[0]),57,169,'orb',.85);
     }else if(events.some(e=>e.type==='draw'||e.type==='burn'||e.type==='shuffle'||e.type==='fatigue')){
       shot(from,pile,48,185,'orb',.74);gather(pile,115,193);
     }else if(events.some(e=>e.type==='gain')){
       const end=shot(from,hand,59,166,'orb',.75);impact(hand,end,124,.82,true);
     }else{
       const p=c?.quest?slot:s.choice?center:hero;
       silk(from,p,108,235,mid,light);gather(p,228,281);
     }
     }
     const healed=new Map();
     for(const [hit,results] of returns){
       const source=at(hit.target);
       const start=contacts.find(item=>item.list.includes(hit))?.time??260;
       for(const result of results){
         const dest=at(result.target),last=healed.get(result.target);
         // Cap art density independently of the number of heal events.
         if(last===undefined||start-last>120){
           healed.set(result.target,start);
           add(start,167,t=>{
             const p=polar(mix(source,dest,t),sin(Math.PI*t)*34*scale,dir(source,dest)+Math.PI*.5);
             glow(p,15,'#74ffc1',pulse(t));stamp(p,dir(p,dest),11,shard,'#d5ffcc',pulse(t));
           });
           blessing(dest,start+167,true,false,true);
         }
         cue(start+167,[result]);
       }
     }
     if(!ctx.water)summoned.forEach((e,i)=>portal(e,i*53,summoned.length));
   }
   function volley(events,first=303){
     const hits=events.filter(e=>e.target!=null&&valid(at(e.target)));
     const spacing=Math.max(108,Math.min(297,3600/Math.max(1,hits.length-1)));
     hits.forEach((e,j)=>{
       const hit=first+j*spacing,span=Math.min(hit,227),start=hit-span,p=at(e.target);
       cue(hit,[e],{sequence:true,dirs:new Map([[e.target,dir(from,p)]]),size:.21,school,
         origin:from,point:p,wide:false,beat:j,blocked:e.type==='shield',stop:21});
       const bend=(j%2?1:-1)*(.78+rnd(j));
       const origin=polar(from,scale*22,2.4*j);
       add(start-60,90,t=>{
         const q=mix(from,origin,ease(t));
         glow(q,17,mid,pulse(t)*.62);star(q,9,pulse(t),t);
       });
       const end=shot(origin,p,start,span,school,.63,bend);
       if(j===hits.length-1||!lean&&hits.length<=5)residue(p,end,.7,true);
       impact(p,end,132,.58);
     });
   }
   const bladeShape=[0,-1,.12,-.6,.08,.26,.4,.17,.27,.4,.07,.4,.06,.84,.13,.87,0,1,-.13,.87,-.06,.84,-.07,.4,-.27,.4,-.4,.17,-.08,.26,-.12,-.6];
   function crest(o,delay,size=1){
     add(delay,300,t=>{
       const r=size*(1+.63*(1-ease(t))),a=pulse(t);
       glow(o,40*r,mid,a*.88);
       g.save();g.globalCompositeOperation='source-over';
       const shield=[0,-1,.86,-.68,.75,.23,.49,.62,0,1,-.49,.62,-.75,.23,-.86,-.68];
       stamp(o,0,23*r,shield,mid,a*.94,light);
       stamp(o,0,19*r,shield,'#4c647a',a*.88,light);
       stamp(o,0,18*r,[0,-1,.86,-.68,.75,.23,.49,.62,0,1],'#b6ccd8',a*.74);
       g.restore();star(o,10*r,a,t*.35);
       ring(o,(15+18*ease(t))*r,light,a*.8,1.3);
     });
   }
   function claws(p,delay){
     add(delay,271,t=>{
       const a=pulse(t),u=ease(t);
       glow(p,44,deep,.7*a);
       for(let i=-1;i<=1;i++){
         const x=i*11*scale,y=i*5*scale;
         const q=offset(p,x+scale*15,y-25*scale),r=offset(p,x+scale*(15-31*u),y+scale*(-25+50*u));
         line([q,r],7,mid,.62*a);line([q,r],2.6,light,a);
         star(r,8,a,t);
       }
     });
   }
   function power(){
     const {skill,to}=ctx,job=skill.job;
     const activation=events.find(e=>e.type==='skill'&&e.side===n);
     const code=skill.powerCode||(activation?.id!=null?C(activation.id)?.code:powerCodes.get(skill.name));
     const blood=ctx.a?.type==='blood';
     const summons=events.filter(e=>e.type==='summon'&&e.side===n).slice(0,7);
     const side=n?1:-1;
     const attack=point('.h'+n+' .hero .power',offset(hero,-32*scale,24*scale));
     const armor=point('.h'+n+' .hero .armor',offset(hero,-34*scale,-21*scale));
     // Button-sized ring. The icon flips on the compositor's clock.
     // No hero power ever borrows the stage of its hero card.
     // Ring fitted to the actual button, even if the arena UI is resized.
     const rim=($('.h'+n+(blood?' .bloodPower':' .skill'))?.offsetWidth||56*scale)/scale*.44;
     add(0,288,t=>{
       const a=pulse(t),r=rim*(1+t*.27);
       for(let j=0;j<3;j++){
         const start=j*TAU/3+side*1.25*ease(t);
         const tip=polar(from,r*scale,start);
         ring(from,r,deep,a*.48,4,r,start,start+1.57);
         ring(from,r,light,a,1.2,r,start,start+1.57);
         stamp(tip,start+1.57,6,shard,light,a);
       }
       flare(from,r*1.36,clamp((t-.28)*2.5));
     });
     // Life Tap is a quick transfer from the hero, not a board-wide cast.
     // Leave the actual card flight to Motion.draws to avoid a second trail.
     if(!blood&&(code==='HERO_07bp'||code==='HERO_07bp2'||
         job==='术士'&&(skill.name==='生命分流'||skill.name==='灵魂分流'))){
       shot(from,hero,43,126,'orb',.53,.28);
       cue(169,events);
       add(95,276,t=>{
         const a=pulse(t),u=ease(t),r=33-20*u;
         glow(hero,31,deep,.53*a);
         for(let j=0;j<6;j++){
           const angle=TAU*j/6+side*u*1.3;
           const p=polar(hero,scale*r,angle);
           lens(p,angle+side*.89,10,3.3,mid,.72*a);
           star(p,2.8,a,t*2)
         }
         glow(hero,14,light,a*u*.62)
       });
       return
     }
     if(blood||skill.imbued||skill.hero||skill.powerCode){
       const c=E.byCode(code)||skill;
       const hits=events.filter(e=>hurts(e)&&e.target!=null&&valid(at(e.target)));
       const affected=events.filter(e=>e.target!=null&&valid(at(e.target))&&
         ['buff','armor','heal','shield','freeze','silence'].includes(e.type)&&!hurts(e));
       // A changed button may choose a new power while resolving the old one.
       // Every hit has a cue, but no more than five short trails are needed.
       const visited=new Set();
       function local(pt,mode,step){
         if(!pt||visited.has(pt)||visited.size>=5)return;
         visited.add(pt);
         if(visited.size===1)shot(from,pt,42,153,'orb',.47,.19);
         add(91+step*22,337,t=>{
           g.save();g.translate(pt.x,pt.y);g.scale(scale*.53,scale*.53);
           StageSupport.paint(g,{d:337,s:c.dbfId||1,tone:'arc'},code,t*337,113,n,detail,.85,false,{local:mode,cards:1});
           g.restore()
         });
       }
       if(hits.length){
         const pts=[...new Set(hits.map(e=>at(e.target)))];
         for(const [i,pt] of pts.slice(0,7).entries()){
           if(i<3)shot(from,pt,51,166,school,.49,.21);
           impact(pt,217,147,.47)
         }
       }
       for(const e of affected)local(at(e.target),StageIntent.typeOf(e),visited.size);
       for(const e of summons)local(arrival(e),'portal',visited.size);
       if(!hits.length&&!visited.size){
         const mode=StageIntent.local(StageIntent.typeOf(events.find(e=>
           ['draw','gain','weapon','deckIn'].includes(e.type)&&e.side===n)||{})||
           StageIntent.role(c,StageFields.get(code)));
         const pt=to||(['deck','draw'].includes(mode)?pile:
           mode==='gain'?hand:mode==='equip'?point('.h'+n+' .blade',hero):hero);
         local(pt,mode,0)
       }
       cue(hits.length?217:204,events);
       return
     }
     if(['法师','牧师','猎人','战士','德鲁伊','恶魔猎手'].includes(job)){
       cue(({法师:277,牧师:220,猎人:273,战士:189,德鲁伊:188,恶魔猎手:217})[job],events);
     }
     switch(job){
       case '法师':{
         if(!to)break;
         traceTarget(to,277);
         const end=shot(from,to,73,204,'FIRE',.58);
         impact(to,end,158,.58);break;
       }
       case '牧师':{
         if(!to)break;
         traceTarget(to,220,true);
         shot(from,to,47,173,'orb',.64);
         column(to,128,269,.49);
         add(175,239,t=>{
           const o=offset(to,0,(6-t*19)*scale);
           stamp(o,0,13+ease(t)*4,[-.29,-1,.29,-1,.29,-.29,1,-.29,1,.29,.29,.29,.29,1,-.29,1,-.29,.29,-1,.29,-1,-.29,-.29,-.29],light,pulse(t),mid);
         });
         if(events.some(restores))blessing(to,220,true,false,true);
         impact(to,220,165,.52,true);break;
       }
       case '猎人':{
         const p=at(1-n)||to;if(!p)break;
         add(0,307,t=>{
           const r=(46-25*ease(t))*scale,a=pulse(t);
           ring(p,r/scale,light,a,1.3);
           for(let j=0;j<4;j++){
             const u=j*Math.PI*.5+t*.25;
             line([polar(p,r*.69,u),polar(p,r*1.3,u)],1.7,light,a);
           }
         });
         shot(from,p,82,191,'arrow',.62,.04);
         impact(p,273,152,.53);break;
       }
       case '战士':{
         shot(from,armor,55,124,'orb',.66);
         crest(armor,97,.72);impact(armor,189,160,.54,true);
         add(182,212,t=>flare(armor,44,t));break;
       }
       case '德鲁伊':{
         shot(from,hero,44,133,'orb',.55);crest(armor,112,.76);
         add(75,330,t=>{
           for(let j=0;j<16;j++){
             const angle=j*TAU/16+2*t;
             const p=polar(hero,(29+19*ease(t))*scale,angle);
             stamp(p,angle+2,6+5*rnd(j),[1,0,.4,.32,-.27,.4,-1,0,-.33,-.36,.26,-.36],j%2?mid:light,pulse(t));
           }
         });
         claws(attack,172);break;
       }
       case '潜行者':{
         const p=point('.h'+n+' .blade',{x:2*hero.x-from.x,y:from.y});
         shot(from,p,50,180,'orb',.72,side);
         add(79,330,t=>{
           const a=pulse(t),u=ease(t);glow(p,45,deep,.69*a);
           for(const sign of [-1,1]){
             const o=offset(p,sign*(1-u)*43*scale,-side*(1-u)*21*scale);
             stamp(o,sign*(1.56-u*.83),27,bladeShape,'#c5efff',a,mid);
           }
         });
         impact(p,205,173,.55,true);break;
       }
       case '恶魔猎手':{
         shot(from,attack,45,153,'FEL',.56,side);claws(attack,114);
         impact(attack,217,167,.73,true);break;
       }
       case '圣骑士':case '萨满祭司':case '死亡骑士':{
         if(summons.length)shot(from,arrival(summons[0]),38,166,'orb',.73);
         summons.forEach((e,i)=>{
           impact(arrival(e),204+i*36,168,.57,true);
           const p=arrival(e);
           if(job==='死亡骑士')residue(p,189+i*36,.47,true,true);
           if(job==='圣骑士')add(190+i*36,170,t=>flare(p,41,t));
         });
         break;
       }
       default:gather(hero,90,223);
     }
   }
   let detail=1;
   // Schedule visual tracks independently from gameplay callbacks. Group
   // long effects into time slices once, preserving the original draw order.
   async function play(isPower){
     const call=(time,run)=>contacts.push({time,run});
     if(serial)Volley.paint(ctx,{add,call,cue,glow,line,stamp,shard,ring,opaque,colors,shot,impact,scale,lean});
     else if(isPower)power();else spell();
     // Death and damage share the same clock. Never infer an earlier death
     // from the post-action board (it already contains every later hit).
     if(ctx.retire&&!ctx.preview){
       const deaths=new Map(),damaged=new Set();
       for(const item of contacts)for(const e of item.list||[]){
         if(e.target<2||e.target==null)continue;
         if(e.type==='damage'){
           damaged.add(e.target);
           if(e.lifeAfter<=0)deaths.set(e.target,item.time+(serial?270:Motion.pace.spellBreak))
         }
       }
       // Execute / Blast Charge destroy without producing a damage value.
       // Break the token while the flare recedes, not after the entire tail.
       for(const item of contacts)for(const e of item.list||[])
         if(e.type==='death'&&!damaged.has(e.target)&&!ctx.volley?.held.has(e))
           deaths.set(e.target,item.time+146);
       for(const [uid,time] of deaths)call(time,()=>ctx.retire(uid));
     }
     contacts.sort((a,b)=>a.time-b.time);
     const blood=ctx.a?.type==='blood';
     const button=isPower?$('.h'+n+(blood?' .bloodPower':' .skill')):null;
     const spent=button?.classList.contains('spent');
     // Leave enough time to read both sides on a fast opponent turn.
     // Keep the midpoint inside the canvas lifetime on a slow compositor.
     const length=Math.max(1,...tracks.map(track=>track.end),(contacts.at(-1)?.time||0)+24);
     const slices=tracks.length>24&&length>480?[]:null;
     if(slices)for(const track of tracks){
       const first=Math.max(0,Math.floor(track.start/240)),limit=Math.ceil(track.end/240);
       for(let i=first;i<limit;i++)(slices[i]??=[]).push(track)
     }
     // Extra time is bounded on multi-wave casts. Every track and every
     // contact still advances on the same clock (including the last pulse).
     // A longer fade must not speed up the approach. Bound the time
     // added to long sequences using the final strike instead of its tail.
     const lastStrike=contacts.findLast(item=>item.meta?.damageCast);
     const tempo=lastStrike?Math.min(length,lastStrike.time+235):length;
     const speed=sourceTimed?1:baseSpeed*(serial?1:isPower?1.14:Math.min(Motion.pace.spell,1+405/tempo));
     const flipMs=button?Math.max(237,385*speed):0;
     const duration=Math.max(flipMs,length*speed);
     let flip;
     fx.append(canvas);
     try{
       if(button){
         const frame=(angle,zoom,bright)=>({transform:'perspective(350px) rotateY('+angle+'deg) scale('+zoom+')',filter:'brightness('+bright+')'});
         flip=button.animate([
           {...frame(0,1,1),easing:'ease-out'},
           {...frame(-8,1.068,1.21),offset:.13,easing:'cubic-bezier(.28,0,.65,.86)'},
           {...frame(74,1.042,1.23),offset:.37},
           {...frame(90,1.024,1.19),offset:.5},
           {...frame(106,1.006,1.15),offset:.63,easing:'cubic-bezier(.35,.14,.72,1)'},
           {...frame(183,.979,1.035),offset:.875,easing:'ease-in-out'},
           frame(180,1,1)
         ],{duration:flipMs,easing:'linear',fill:'both'});
       }
       await new Promise((resolve,reject)=>{
         let id,prev=sourceTimed?document.timeline.currentTime:null,elapsed=0,index=0,pressure=0,painted=false,frames=0,late=0;
         const done=()=>{
           clearTimeout(expiry);cancelAnimationFrame(id);
           document.removeEventListener('visibilitychange',done);resolve();
         };
         // A transient stall should cost frames, never an entire projectile.
         // Keep the contact queue ordered even on 30 Hz or after a GC pause.
         const expiry=setTimeout(done,Math.max(2000,duration*2.5+550));
         function tick(now){
           try{advance(now)}catch(err){reject(err);done()}
         }
         function advance(now){
           if(document.hidden||!canvas.isConnected||!data.opt.motion||run?.s!==s&&!ctx.preview){done();return}
           const step=now-(prev??now);prev=now;
           if(step>0&&step<140&&!ctx.preview){
             frames++;if(step>24)late++;
             if(frames===15){
               loadBias=Math.max(0,Math.min(1,loadBias+(late>=4?.5:late<=1?-.12:0)));
               frames=late=0
             }
           }
           elapsed+=sourceTimed?Math.max(0,step):Math.min(52,step);
           // Back off only the decorative trail sparks during sustained
           // slow frames, without changing flight, impacts or damage time.
           pressure=Math.max(0,Math.min(6,pressure+(step>25?1:-.5)));
           detail=clamp(detail+(pressure>=3?-.18:.08));
           let time=elapsed/speed;
           if(button&&!button.classList.contains('spent')&&(flip.currentTime??elapsed)>=flipMs*.5)
             button.classList.add('spent');
           while(index<contacts.length&&time>=contacts[index].time){
             const item=contacts[index++];
             if(item.run){item.run();continue}
             ctx.contact?.(item.list,item.meta);
             const tolerance=item.meta?.damageCast?10:18;
             if(!sourceTimed&&item.meta&&time-item.time>tolerance){
               time=item.time+tolerance;elapsed=time*speed
             }
           }
           if(elapsed>=duration){done();return}
           if(painted)g.clearRect(0,0,w,h);
           g.globalCompositeOperation='lighter';painted=false;
           const current=slices?slices[Math.floor(time/240)]:tracks;
           if(current)for(const track of current){
             if(time>=track.start&&time<track.end){
               track.paint((time-track.start)/(track.end-track.start));painted=true
             }
           }
           id=requestAnimationFrame(tick);
         }
         document.addEventListener('visibilitychange',done);
         id=requestAnimationFrame(tick);
       });
     }finally{
       flip?.cancel();
       if(button&&!spent)button.classList.toggle('spent',blood?s.p[n].zBloodUsed===s.turn:!!s.p[n].used);
       canvas.remove();canvas.width=canvas.height=1;
     }
   }
   return play;
 }
 async function animate(ctx,isPower){
   if(document.hidden||!data.opt.motion)return;
   const counter=ctx.countered;
   // Keep an opponent's hidden secret indistinguishable until its reveal.
   let school=isPower?(ctx.a?.type==='blood'?'BLOOD':schools[ctx.skill.job]):counter||ctx.c?.secret?'SECRET':ctx.c?.spellSchool;
   if(!isPower&&!counter&&!ctx.c?.secret){
     const name=ctx.c?.name||'';
     if(/麦芽岩浆|炎爆术|火球术|烈焰风暴/.test(name))school='FIRE';
     else if(/闪电|雷霆|雷击|雷暴/.test(name))school='SKY';
     else if(/邪爆|血液沸腾|尸爆/.test(name))school='BLOOD';
     else if(/暴风雪|冰霜新星/.test(name))school='FROST'
   }
   if(!school&&!isPower){
     const name=ctx.c?.name||'';
     if(/匕首|刀|刃|斧|剑|锤/.test(name))school='IRON';
     else if(/血|撕咬/.test(name))school='BLOOD';
     else if(/喷发|炽热|火焰|熔岩/.test(name))school='FIRE';
     else if(/星光|星域|轨道|时空/.test(name))school='ARCANE';
     else if(ctx.events.some(e=>e.type==='freeze'))school='FROST';
     else if(ctx.events.some(e=>e.type==='heal'))school='HOLY';
     else if(ctx.events.some(e=>e.type==='buff'))school='NATURE';
   }
   const play=scene(ctx,colors[school]?school:'SKY');
   if(play)await play(isPower);
 }
 async function volley(ctx){
   if(!ctx.volley||document.hidden||!data.opt.motion)return;
   const paint=scene(ctx,Volley.school(ctx.volley.rows[0]),true);
   if(paint)await paint(false)
 }
 return {cast:ctx=>animate(ctx,false),power:ctx=>animate(ctx,true),volley};
})();
