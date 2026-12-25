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
   const events=ctx.volley&&!serial?ctx.events.filter(e=>!ctx.volley.held.has(e)):ctx.events;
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
   const cast=ctx.c?.type==='spell'&&!ctx.c.secret;
   const from=cast&&events.some(e=>e.type==='damage'||e.type==='freeze')?hero:release;
   // Only local, single-target support/removal casts can use a scissor.
   // Damage spells have a full-width exposure layer; never crop those.
   let left=0,right=w;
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
   canvas.width=Math.ceil((right-left)*ratio);canvas.height=Math.ceil(h*ratio);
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
   function impact(p,start,duration=180,size=1,soft=false){
     const small=size<.8,count=small?4:lean||soft?6:9;
     add(start,duration,t=>{
       const ms=t*duration,u=ease(t),a=smooth(ms/26)*smooth((1-t)*1.18);
       const core=a*smooth((122-ms)/93);
       glow(p,(27+40*u)*size,mid,.51*a);glow(p,24*size,light,.63*core);
       ring(p,(11+32*u)*size,light,.48*a,soft?1:1.45);
       if(!soft)star(p,25*size*core,.62*core,.32+t);
       for(let i=0;i<count;i++){
         const angle=i*2.399+1.9*size,r=(9+u*(16+34*rnd(i)))*size;
         const q=polar(p,scale*r,angle);
         if(soft)star(q,3+5*rnd(i+20),sin(t*Math.PI)*.78,t);
         else line([q,polar(q,-(4+10*rnd(i+36))*(1-t)*scale,angle)],.8+1.2*rnd(78+i),i%3?light:mid,.76*a);
       }
     });
   }
   // Tapered trail on a curved flight path. Sparks follow earlier points on
   // the same path and drift away. No DOM particle is left after a cast.
   function shot(start,end,delay=50,duration=220,kind=school,size=1,bend=1,strike=false){
     const D=dist(start,end),angle=dir(start,end),wind=Math.min(D*.13,32*scale)*bend;
     const dx=end.x-start.x,dy=end.y-start.y;
     const wx=-wind*sin(angle),wy=wind*cos(angle);
     function track(t){
       const arc=sin(Math.PI*t);
       return {x:start.x+dx*t+wx*arc,y:start.y+dy*t+wy*arc}
     }
     if(D<6*scale)return delay+duration;
     const tail=Math.min(.82,117*scale/D),fade=strike&&size>=.7?164:lean||size<.7?110:138;
     // Hermite velocities. Build speed out of the charged core, then
     // enter the target with momentum without skipping the last few cm.
     const v0=kind==='FROST'?.46:.23,v1=kind==='FIRE'?1.09:kind==='SHADOW'?.85:1;
     const progress=t=>t*(v0+t*(3-2*v0-v1+t*(v0+v1-2)));
     const steps=lean||size<.7?10:16;
     add(delay,duration+fade,x=>{
       // Keep the impact on its original frame. The tail follows through
       // the contact point instead of disappearing with the leading spark.
       const elapsed=x*(duration+fade),t=Math.min(1,elapsed/duration);
       const u=strike?progress(t):kind==='FIRE'?t*(.32+.68*t):t*t*(2.6-1.6*t),p=track(u);
       const theta=u<.02?dir(p,track(u+.02)):dir(track(u-.02),p);
       const after=elapsed-duration;
       const remain=smooth(t*5)*(1-smooth(after/fade));
       // Fill the ribbon from the source, then let the head dissolve into
       // the contact and the wake contract at its own slower rate.
       const trail=strike?Math.min(u,tail)*(1-smooth(after/fade)):Math.min(u,tail*(1-.89*smooth(after/fade)));
       const head=strike?size*smooth(t*6)*(1+.09*sin(Math.PI*t))*(1-smooth(after/83)):
         smooth(t*5.5)*(1-smooth((after+8)/54))*size;
       const driftTime=elapsed/duration;
       if(kind!=='arrow'&&size>=.7&&remain>.02){
         const spine=[p],left=[p],right=[p];
         for(let i=1;i<=8;i++){
           const f=i/8,pos=u-f*trail;
           if(pos<0)break;
           const q=track(pos),radius=size*scale*remain*sin(f*Math.PI)*(kind==='FIRE'?15:9);
           const drift=sin(driftTime*12-f*7)*radius;
           spine.push(q);
           left.push(polar(q,drift,theta+Math.PI*.5));right.push(polar(q,-drift,theta+Math.PI*.5));
         }
         if(spine.length>1){
           opaque(()=>line(spine,size*(8+7*remain),kind==='SHADOW'?'#260433':deep,.54*remain));
           line(left,size*1.94,mid,.65*remain);
           line(right,size*1.03,light,.71*remain);
         }
       }
       let last=p;
       for(let i=1;i<steps;i++){
         const f=i/steps,l=(1-f)*remain,pos=u-f*trail;
         if(pos<0)break;
         const q=track(pos);
         if(kind==='FIRE'){
           const swirl=sin(i*.8-driftTime*16)*9*scale*size*l;
           if(i%2===0)SpellForce.cloud(g,'ember',q,(62-13*f)*scale*size,34*scale*size,l*.87,theta+.22*sin(t*12+i));
           const plume=polar(q,swirl,theta+Math.PI/2);
           glow(plume,(18+9*l)*size,deep,.36*l);
           const curl=polar(plume,scale*l*(11+cos(i+driftTime*11)*5),theta+1.5);
           glow(curl,(15+7*l)*size,'#ff941c',.23*l);
           glow(plume,(8+7*l)*size,'#ffae3d',.25*l);
           if(i%3===0)stamp(plume,theta+swirl*.028,14*size*l,shard,mid,.71*l);
         }
         g.beginPath();g.moveTo(last.x,last.y);g.lineTo(q.x,q.y);
         stroke((16*l+1)*size,deep,.18*l);
         stroke((7*l+.65)*size,mid,.43*l);
         stroke((2.5*l+.12)*size,light,.56*l);
         if(i%2&&kind!=='arrow')glow(q,22*size*l,mid,.16*l);
         last=q;
       }
       for(let i=0;i<steps;i++){
         if(i%2&&!detail)continue;
         const seed=rnd(i*133.62),f=(seed+driftTime*1.25)%1;
         const alpha=sin(Math.PI*f)*remain*(i%2?detail:1);
         const q=polar(track(Math.max(0,u-f*trail)),f*(rnd(i+31)-.5)*56*scale*size,theta+Math.PI/2);
         stamp(q,theta,(1-f*.67)*(2+5*rnd(i+201))*size,shard,i%2?light:mid,.83*alpha);
       }
       if(head<.018)return;
       glow(p,35*head,deep,.58);glow(p,22*head,mid,.62);
       if(kind==='arrow'){
         stamp(p,theta,30*head,[.22,0,-.22,.18,-.13,.04,-1,.04,-1.15,.16,-1.37,.16,-1.23,0,-1.37,-.16,-1.15,-.16,-1,-.04,-.13,-.04,-.22,-.18],light,1,mid);
       }else if(kind==='FROST'){
         for(const sign of [-1,1])stamp(polar(p,-6*scale,theta),theta+sign*.36,11*head,shard,mid,.84);
         stamp(p,theta,19*head,shard,'#bdf9ff',1,'#ffffff');
         stamp(p,theta,13*head,[-1,0,1,0,0,.3],mid);
       }else if(kind==='FIRE'){
         SpellForce.cloud(g,'ember',p,55*head*scale,52*head*scale,.93,theta+7*t);
         for(let i=0;i<6;i++){
           const q=polar(p,head*scale*(5+5*rnd(i)),theta+Math.PI+sin(i*5+t*10)*.84);
           glow(q,9*head,mid,.8);
           stamp(q,theta+.72*cos(i*4+t*12),head*(9+rnd(45+i)*9),[-1,0,-.28,-.2,.39,0,0,.18,-.46,.16],light,.63);
         }
         g.save();g.globalCompositeOperation='source-over';
         const r=head*scale*14;
         const core=radial('head:'+school,deep,colors[school]);
         if(core&&r>0){
           g.globalAlpha=.98;
           g.drawImage(core,p.x-r,p.y-r,r*2,r*2);
         }
         g.restore();
         glow(p,9*head,light,.56);star(p,8*head,.73,t+.25,'#ffffff');
       }else if(kind==='SHADOW'||kind==='BLOOD'){
         opaque(()=>{
           glow(p,18*head,'#10001c',1);
           ring(p,5*head,'#16041d',1,10*head);
         });
         for(let j=0;j<3;j++){
           const ang=j*TAU/3-t*6;
           ring(p,11*head,light,.93,1.5,11*head,ang,ang+1.4);
           stamp(polar(p,scale*11*head,ang),ang+1.4,7*head,shard,mid,.97);
         }
       }else if(kind==='NATURE'||kind==='HOLY'||kind==='FEL'){
         for(const side of [-1,1]){
           const a=theta+side*(2.14+.28*sin(t*14));
           const q=polar(p,12*head*scale,a);
           stamp(q,a,18*head,[1,0,-.2,-.28,-.84,0,-.25,.27,.18,.15],mid,.95,light);
         }
         star(p,17*head,.95,theta,'#ffffff');
       }else{
         star(p,16*head,.82,t*2.2);star(p,10*head,.7,-t*2.4,'#ffffff');
         ring(p,10*head,light,.85,1.1,10*head,t*6,t*6+4.5);
       }
     });
     return delay+duration;
   }
   // The beam reaches the last recorded endpoint, then retracts from its
   // source. Only actual engine records can create secondary endpoints.
   function beam(origin,dest,start,end,small=false){
     const angle=dir(origin,dest),d=dist(origin,dest);
     if(d<scale*3)return;
     const thick=small?.58:1,travel=Math.max(20,end-start),decay=small?84:144;
     add(start,travel+decay,x=>{
       const elapsed=x*(travel+decay),u=clamp(elapsed/travel);
       const v=clamp((elapsed-travel)/decay),a=clamp(u*4)*(1-v);
       const tip=mix(origin,dest,u*u),tail=mix(origin,dest,v*v);
       const length=(u*u-v*v)*d;
       opaque(()=>line([tail,tip],16*thick,deep,.72*a));
       line([tail,tip],10*thick,mid,a*.84);line([tail,tip],3*thick,'#ffffff',a);
       for(const side of [-1,1]){
         const points=[tail];
         for(let i=1;i<9;i++){
           const f=i/9,k=thick*side*scale*sin(f*Math.PI)*sin(f*12-u*7)*8;
           points.push(polar(mix(tail,tip,f),k,angle+Math.PI*.5));
         }
         points.push(tip);line(points,1.45,light,a*.9);
       }
       stamp(tip,angle,Math.min(27*thick,length/scale),shard,light,a);
       star(tip,18*thick,a,u);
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
   function lightning(p,q,start,duration=230){
     const normal=dir(p,q)+Math.PI*.5,base=q.x*.047+q.y*.013;
     const strength=Math.min(26*scale,dist(p,q)*.19);
     add(start,duration,t=>{
       const pts=[p],a=pulse(t),phase=t*4.75,seed=Math.floor(phase),blend=smooth(phase-seed);
       for(let i=1;i<11;i++){
         const key=base+seed+i*71;
         const drift=lerp(rnd(key),rnd(key+1),blend)-.5;
         const len=strength*drift*(1-.55*t)*sin(i*Math.PI/11);
         pts.push(polar(mix(p,q,i/11),len,normal));
       }
       pts.push(q);
       if(a>0){line(pts,10,deep,a*.31);stroke(3.8,mid,a*.65);stroke(1.42,light,a*.81)}
       for(const i of [3,6])line([pts[i],offset(pts[i+1],scale*14,0),offset(pts[i+2],scale*20,scale*7)],.85,light,a*.67);
       star(q,20,a*.66,t*3);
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
       const normal=dir(origin,dest)+Math.PI*.5;
       const spine=[first];
       for(let i=1;i<13;i++){
         const u=i/13,bow=sin(u*Math.PI)*(head-tail);
         spine.push(polar(mix(first,last,u),scale*bow*(.92*sin(28*u+t*18)+.85*cos(17*u-t*13)),normal));
       }
       spine.push(last);
       opaque(()=>line(spine,9,'#330055',.76*a));
       line(spine,7,mid,.57*a);line(spine,2.6,mid,.85*a);
       line(spine,1.06,light,.91*a);
       for(let i=0;i<6;i++){
         const f=(.61*t+i*.154)%1,p=polar(mix(first,last,f),scale*4.2*sin(t*9+i),normal);
         glow(p,5,mid,a*.72);
       }
       glow(last,19,mid,.83*a);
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
   function spell(){
     const {c,to}=ctx,text=c?.text||'',slot=point('.h'+n+' .conditions',offset(hero,0,-7.1*scale));
     if(cast&&!n){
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
     if(events.some(e=>e.type==='reveal'&&['AV_226','CORE_EX1_287','EX1_287'].includes(C(e.id)?.code))){
       charge(from,0,236);counterSpark(mix(from,center,.62));return;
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
     const directed=harm.length&&SpellForce.choreograph(ctx,{g,w,h,scale,lean,school,hits,add,cue,hero,zone,center,
       glow,line,ring,stamp,opaque,shot,lightning,beam,blessing,frostBloom,shard,deep,mid,light});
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
   function volley(events){
     const hits=events.filter(e=>e.target!=null&&valid(at(e.target)));
     const spacing=Math.max(108,Math.min(297,3600/Math.max(1,hits.length-1)));
     hits.forEach((e,j)=>{
       const start=76+j*spacing,p=at(e.target),hit=start+227;
       cue(hit,[e],{sequence:true,dirs:new Map([[e.target,dir(from,p)]]),size:.21,school,
         origin:from,point:p,wide:false,beat:j,blocked:e.type==='shield',stop:21});
       const bend=(j%2?1:-1)*(.78+rnd(j));
       const origin=polar(from,scale*22,2.4*j);
       add(start-60,90,t=>{
         const q=mix(from,origin,ease(t));
         glow(q,17,mid,pulse(t)*.62);star(q,9,pulse(t),t);
       });
       const end=shot(origin,p,start,227,school,.63,bend);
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
     const summons=events.filter(e=>e.type==='summon'&&e.side===n).slice(0,7);
     const side=n?1:-1;
     const attack=point('.h'+n+' .hero .power',offset(hero,-32*scale,24*scale));
     const armor=point('.h'+n+' .hero .armor',offset(hero,-34*scale,-21*scale));
     charge(from,0,156);
     // Ring fitted to the actual button, even if the arena UI is resized.
     const rim=($('.h'+n+' .skill')?.offsetWidth||56*scale)/scale*.54;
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
     if(skill.imbued||skill.hero){
       const d=events.filter(e=>hurts(e)&&e.target!=null&&valid(at(e.target)));
       if(d.length)volley(d);
       else if(to){
         shot(from,to,66,197);gather(to,160,230);
         if(skill.hero==='SC_754'){
           beam(from,hero,67,263,true);
           crest(hero,167,.8);crest(to,167,.8);
         }else blessing(to,263,false,false);
         cue(263,events);
       }else if(!summons.length){
         const p=skill.imbued&&job==='猎人'?hand:skill.imbued&&job==='圣骑士'?pile:s.choice?center:hero;
         shot(from,p,55,169);gather(p,125,236);
       }
       summons.forEach((e,i)=>portal(e,i*20));return;
     }
     if(['法师','牧师','猎人','战士','德鲁伊','恶魔猎手'].includes(job)){
       cue(({法师:277,牧师:220,猎人:273,战士:189,德鲁伊:188,恶魔猎手:217})[job],events);
     }
     switch(job){
       case '法师':{
         if(!to)break;
         traceTarget(to,277);
         const end=shot(from,to,73,204,'FIRE',.93);
         impact(to,end,173,.94);residue(to,end,.84,true);break;
       }
       case '牧师':{
         if(!to)break;
         traceTarget(to,220,true);
         shot(from,to,47,173,'orb',.64);
         column(to,128,330);
         add(175,239,t=>{
           const o=offset(to,0,(6-t*19)*scale);
           stamp(o,0,13+ease(t)*4,[-.29,-1,.29,-1,.29,-.29,1,-.29,1,.29,.29,.29,.29,1,-.29,1,-.29,.29,-1,.29,-1,-.29,-.29,-.29],light,pulse(t),mid);
         });
         if(events.some(restores))blessing(to,220,true,false,true);
         impact(to,220,205,.92,true);break;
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
         shot(from,p,82,191,'arrow',1.04,.04);
         impact(p,273,175,1.03);residue(p,273,.8,true);break;
       }
       case '术士':{
         shot(from,hero,47,118,'orb',.7);gather(hero,41,249);
         for(const sign of [1,-1])shot(hero,pile,116,205,'SHADOW',.74,sign*1.5);
         impact(pile,291,137,.72,true);break;
       }
       case '战士':{
         shot(from,armor,55,124,'orb',.66);
         crest(armor,97);impact(armor,189,180,.85,true);
         add(182,212,t=>flare(armor,44,t));break;
       }
       case '德鲁伊':{
         shot(from,hero,44,133);crest(armor,112,.76);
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
         impact(p,205,195,.86,true);break;
       }
       case '恶魔猎手':{
         shot(from,attack,45,153,'FEL',.78,side);claws(attack,114);
         impact(attack,217,167,.73,true);break;
       }
       case '圣骑士':case '萨满祭司':case '死亡骑士':{
         if(summons.length)shot(from,arrival(summons[0]),38,166,'orb',.73);
         summons.forEach((e,i)=>{
           portal(e,i*36);
           const p=arrival(e);
           if(job==='死亡骑士')residue(p,189+i*36,.86,true,true);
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
     const button=isPower?$('.h'+n+' .skill'):null;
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
     const speed=baseSpeed*(serial?1:isPower?1.14:Math.min(Motion.pace.spell,1+405/tempo));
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
         let id,prev,elapsed=0,index=0,pressure=0,painted=false,frames=0,late=0;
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
           elapsed+=Math.min(52,step);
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
             if(item.meta&&time-item.time>tolerance){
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
       if(button&&!spent)button.classList.toggle('spent',!!s.p[n].used);
       canvas.remove();canvas.width=canvas.height=1;
     }
   }
   return play;
 }
 async function animate(ctx,isPower){
   if(document.hidden||!data.opt.motion)return;
   const counter=ctx.events.some(e=>e.type==='reveal'&&['AV_226','CORE_EX1_287','EX1_287'].includes(C(e.id)?.code));
   // Keep an opponent's hidden secret indistinguishable until its reveal.
   let school=isPower?schools[ctx.skill.job]:counter||ctx.c?.secret?'SECRET':ctx.c?.spellSchool;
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
