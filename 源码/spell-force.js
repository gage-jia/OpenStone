// Schedule the light, projectile, sound and damage on one presentation clock.
// Only committed events enter a match. Preview targets exist in the gallery only.
const SpellForce=(()=>{
 const {sin,cos,PI,hypot,min,max}=Math,tau=PI*2;
 const sat=x=>min(1,max(0,x)),out=x=>1-(1-sat(x))**3;
 const soft=x=>{const t=sat(x);return t*t*(3-2*t)};
 const noise=i=>{const n=sin(i*31.125+11.7)*8192.81;return n-Math.floor(n)};
 // Low-frequency, warped value noise generates small reusable billows. Build
 // off the action path. Only textured quads are drawn in the animation loop.
 const masks=new Map();
 function buildClouds(){
   if(masks.size)return;
   const N=96,grid=Float32Array.from({length:4096},(_,i)=>noise(i+11));
   function field(x,y){
     const a=Math.floor(x),b=Math.floor(y),i=a&63,j=b&63,r=(i+1)&63,k=(j+1)&63;
     let dx=x-a,dy=y-b;dx*=dx*(3-2*dx);dy*=dy*(3-2*dy);
     return (grid[i+j*64]*(1-dx)+grid[r+j*64]*dx)*(1-dy)+(grid[i+k*64]*(1-dx)+grid[r+k*64]*dx)*dy
   }
   const map=new Float32Array(N*N);
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){
     const i=x/N-.5,j=y/N-.5;
     let u=6*i+field(3*i+10,4*j)*2.1,v=6*j+field(4*i,3*j+21)*2.1;
     let sum=0,amp=.59;
     for(let l=0;l<5;l++){
       sum+=amp*field(u,v);amp*=.52;const next=1.37*u-1.57*v;v=1.57*u+1.37*v;u=next
     }
     map[y*N+x]=sat((.59+sum*.77-1.8*hypot(i,j))*sat(4.5-9*hypot(i,j)))
   }
   for(const type of ['ember','mist','smoke','blood']){
     const el=document.createElement('canvas');el.width=el.height=N;
     const ctx=el.getContext('2d');if(!ctx)return;
     const pixels=ctx.createImageData(N,N),d=pixels.data;
     for(let i=0;i<map.length;i++){
       const val=map[i],a=sat((val-.19)*2.7),l=sat((val-.41)*1.99);
       const col=type==='ember'?[134+211*a,29+213*l,6+123*l*l]:
         type==='mist'?[39+190*l,128+122*l,225+30*l]:
         type==='blood'?[122+136*a,5+134*l,35+44*l]:[35+40*l,23+25*l,26+17*l];
       const k=i*4;d[k]=col[0];d[k+1]=col[1];d[k+2]=col[2];d[k+3]=a*a*255
     }
     ctx.putImageData(pixels,0,0);masks.set(type,el)
   }
 }
 if('requestIdleCallback' in window)requestIdleCallback(buildClouds,{timeout:1300});
 else setTimeout(buildClouds,220);
 function cloud(g,kind,p,w,h,a,theta){
   const sprite=masks.get(kind);if(!sprite||a<=.01)return;
   g.save();g.translate(p.x,p.y);g.rotate(theta);
   g.globalCompositeOperation='source-over';g.globalAlpha=sat(a);
   g.drawImage(sprite,-w*.5,-h*.5,w,h);g.restore()
 }
 const isHit=e=>e.type==='damage'||(e.type==='shield'&&(!e.value||e.from!=null));
 const isStorm=name=>/闪电|雷电|雷霆|雷击|电击|雷暴|放电|雷鸣/.test(name);
 const amount=list=>max(0,...list.filter(isHit).map(e=>Number(e.value)||0));
 const intensity=(v,count=1)=>min(1,.08+.079*v+.09*Math.sqrt(count-1));
 const mode=(name,text)=>/随机分配|飞弹|随机.*(?:重复|发射|次)|分成.*伤害/.test(text)||/飞弹|奥术弹幕/.test(name)?'volley':
   /所有|每个|全场|全部|每一个/.test(text)||/邪爆|麦芽岩浆|烈焰风暴|暴风雪|神圣新星/.test(name)?'wave':
   /相邻|再对|弹射|传递|连环/.test(text)?'chain':'single';
 // A death, freeze or secondary debuff belongs to the strike that caused it.
 // Count damaging contacts alone when deciding which pulse owns an event.
 function schedule(hits,kind,uid){
   const beats=[],last=new Map(),pre=[];
   for(const e of hits){
     if(!isHit(e)){pre.push(e);continue}
     const index=kind==='wave'?(last.get(e.target)??-1)+1:beats.length;
     last.set(e.target,index);
     (beats[index]??=[]).push(e)
   }
   if(!beats.length)return [];
   for(const e of pre)beats[last.get(e.target)??0].push(e);
   if(kind==='chain'&&uid!=null){
     const first=beats.findIndex(a=>a.some(e=>e.target===uid));
     if(first>0)beats.unshift(...beats.splice(first,1))
   }
   return beats
 }
 function choreograph(k,b){
   const {c,n,at}=k;
   const {g,w,h,scale:s,lean,school,hits,add,cue,hero,zone,center,glow,line,ring,stamp,opaque,
     shot,lightning,beam,blessing,frostBloom,shard,deep,mid,light}=b;
   if(!hits.some(isHit)||k.hidden)return false;
   const prof=ExpMotion.lookup(c.id,4)||ExpMotion.lookup(c.code,4);
   const name=c.name||'',text=c.text||'',magic=(prof?.seed??name.length*33)+.11;
   const pyro=/炎爆术/.test(name),fireball=/火球术/.test(name),magma=/麦芽岩浆/.test(name);
   const blood=/邪爆|血液沸腾|尸爆/.test(name),storm=isStorm(name),snow=/暴风雪/.test(name);
   const ice=school==='FROST',flame=school==='FIRE'||magma,holy=school==='HOLY',shadow=school==='SHADOW';
   const kind=/分配到|随机分配/.test(text)?'volley':mode(name,text),wide=kind==='wave',salvo=kind==='volley';
   const tide=k.water&&k.events.filter(e=>e.type==='attack'&&k.water.has(e.from)&&at(e.target));
   const beats=schedule(hits,kind,k.a.target);
   if(tide?.length){
     const chunks=tide.map(()=>[]);let ix=0;
     for(const e of k.events){
       if(tide.includes(e))ix=tide.indexOf(e);
       if(hits.includes(e))chunks[ix].push(e)
     }
     beats.splice(0,beats.length,...chunks)
   }
   const force=intensity(amount(hits),wide?beats[0].filter(isHit).length:1);
   const target=at(tide?.[0]?.target??beats[0][0].target),range=hypot(target.x-hero.x,target.y-hero.y)/s;
   // Range is in board units. Preserve the beat of a volley when its
   // target changes, and let a single missile travel visibly across a row.
   const reach=sat((range-53)/258);
   const prime=pyro?364:fireball?272:salvo?129:storm?185:161+122*force;
   const flight=pyro?294+105*reach:fireball?251+109*reach:storm?118:salvo?187:
     183+115*reach+37*force;
   const first=tide?.length?384:wide?(snow?510:storm?469:magma?363:blood?285:holy?418:334+113*force):prime+flight;
   // A sweep travels across the row. A barrage launches a fresh shot
   // for every hit even if the previous missile struck the same target.
   const scatterStep=max(108,min(salvo?309:242,3860/max(1,beats.length-1)));
   const step=tide?.length?297:wide?max(195,min(blood?377:342,2990/max(1,beats.length-1))):
     kind==='chain'?208:scatterStep;
   const pal=blood?['#440816','#cb193b','#ffc583']:storm?['#233087','#4098ff','#d1fcff']:[deep,mid,light];
   const [root,tint,hot]=pal,off=(o,x,y)=>({x:o.x+x*s,y:o.y+y*s});
   const point=(o,r,a)=>off(o,r*cos(a),r*sin(a));
   const strength=pyro?1.5:fireball?1.12:salvo?.59:.76+.43*force;
   // Dense light is local. The background eases back to normal immediately
   // after contact, leaving the number and the board easy to read.
   const shade=pyro?.34:storm?.23:shadow?.2:wide?.15:.075+.105*force;
   const mobile=lean||!!touchBridge||matchMedia('(pointer: coarse)').matches;
   if(!mobile)add(0,first+130,t=>{
     const ms=t*(first+130);
     const a=out(ms/(first*.67))*(1-out((ms-first)/130));
     opaque(()=>{g.globalAlpha=a*shade;g.fillStyle=shadow?'#1c0a33':'#140d23';g.fillRect(0,0,w,h)})
   });
   // Bright seeds spiral inward at the hero, tightening before launch.
   const wait=wide?min(246,first*.68):prime;
   const spill=salvo?86:128;
   add(0,wait+spill,t=>{
     const v=t*(wait+spill),u=soft(v/wait),fall=soft((v-wait)/spill);
     const a=soft(1.7*v/wait)*(1-fall);
     const r=(4+12*u+1.8*sin(PI*u)-4*fall)*strength;
     glow(hero,(32+16*u+12*fall)*strength,tint,.6*a);
     opaque(()=>glow(hero,r*1.8,root,.97*a));
     for(let i=0;i<(lean?8:13);i++){
       const q=noise(magic+i),rot=i*2.4+u*2.6,rr=18+q*24;
       const l=rr*(1-u)+r*(.6+.39*sin(i+2*t));
       const x=point(hero,l,rot);
       line([x,point(hero,l+5*(1-u),rot-.23)],.65+q*1.25,hot,a*.79);
       glow(x,4+4*q,tint,a*.66)
     }
     glow(hero,r*1.29,tint,a);glow(hero,r*1.1,hot,a);
     if(ice)stamp(hero,-u,1.5*r,shard,'#dcffff',a);
     else ring(hero,r*.82,hot,a*.84,1.1,r*.76,v*.013,v*.013+4.18)
   });
   // A wave has no visible projectile. Carry light out of the source
   // towards the row before the banks open, even on a small screen.
   if(wide&&!storm&&!holy&&!ice&&!blood){
     const start=wait*.63,span=first-start;
     const rows=new Set(beats[0].filter(isHit).map(e=>e.side));
     for(const side of rows){
       const goal=zone(side);
       add(start,span,t=>{
         const x=soft(t),v=sin(PI*t)**2;
         const p={x:hero.x+(goal.x-hero.x)*x,y:hero.y+(goal.y-hero.y)*x};
         const r=12+84*x*x;
         opaque(()=>glow(p,39,root,.67*v));
         glow(p,36,tint,.83*v);
         for(const sign of [-1,1]){
           const q=off(p,sign*r,0);
           line([p,off(p,sign*r*.6,n?-9:9),q],3,tint,.54*v);
           glow(q,16,hot,.74*v);
         }
       })
     }
   }
   // Draw a broken, expanding, hollow edge instead of leaving a white disk
   // over the victim. Each ember follows a deterministic ballistic arc.
   function burst(o,t0,weight,small,blocked,index,axis){
     const z=(small?.56:.87)*(blocked?.68:1)*(.76+.74*weight);
     const seed=magic+index*108,life=small?(salvo?235:283):blocked?290:312+171*weight;
     const count=small?(lean?6:9):(lean?14:23);
     const edge=blocked?'#ffe89e':hot,flank=blocked?'#edb73c':tint;
     // Compress towards the incoming shot, then split round the perimeter.
     // The empty middle leaves the portrait and impact number unobstructed.
     // Volleys and row spells share their own wake instead of one per hit.
     if(!small){
       const lead=storm?46:88,radius=max(23,min(39,(o.h||64*s)*.46/s));
       const spin=axis+PI,spread=blocked?.28:ice?.52:flame?1.17:.82;
       add(t0-lead,lead+life*.77,t=>{
         const ms=t*(lead+life*.77)-lead;
         const approach=soft(-ms/lead),after=sat(ms/(life*.77)),wave=out((after-.055)/.945);
         const alpha=(1-approach)*(1-soft(after));
         const r=radius+approach*approach*15+wave*(blocked?8:14+23*weight);
         const width=.11+.87*(1-approach)+.34*wave;
         const a=spin+spread*wave,b=spin-spread*wave;
         if(mobile)opaque(()=>glow(o,3*r,root,alpha*(.34+shade)));
         ring(o,r,flank,.56*alpha,4,r,b-width,a+width);
         ring(o,r,edge,.98*alpha,1.35,r,b-width,b);
         ring(o,r,edge,.98*alpha,1.35,r,a,a+width);
         glow(point(o,r,a+width),11,flank,alpha);
         glow(point(o,r,b-width),11,flank,alpha)
       })
     }
     add(t0,life,u=>{
       const ms=life*u,flash=1-soft(ms/(small?78:100+weight*54));
       const fade=(1-u)*(1-u*u),spread=out((u-.035)*1.26),R=z*(9+38*spread);
       if(!blocked){
         opaque(()=>{
           glow(o,R*1.3,root,.58*fade);
           if(flame||shadow||blood)for(let j=0;j<(small?4:9);j++){
             const a=seed+j*2.3999+.73*u,r=R*(.7+.24*sin(j*55+6*u));
             const puff=off(point(o,r,a),0,(flame?-17:8)*u*u);
             glow(puff,(12+13*u)*z,flame?'#532013':root,.8*fade)
           }
         })
       }
       glow(o,(34+50*spread)*z,flank,.6*fade);
       glow(o,(21+18*spread)*z,'#fffdec',flash);
       if(!small&&flash){
         const r=z*(17+47*out(ms/79)),cross=axis+PI*.5;
         line([point(o,-r,cross),point(o,r,cross)],1.4,'#fffbd2',.8*flash);
         stamp(o,cross,r,[-1,0,-.08,-.055,0,-.49,.08,-.055,1,0,.08,.052,0,.49,-.08,.052],edge,flash)
       }
       for(let j=0;j<count;j++){
         const r=noise(seed+j*2.91),a=(j+r*.4)*tau/count+seed;
         const inner=R*(.69+.44*r),v=point(o,inner,a+u*.47);
         if((flame||blood||shadow)&&(small?j%3===0:!mobile||j%2===0)){
           const d=(34+47*r)*z,spin=(j%3?-1:1)*u*2.6+a;
           const front=off(point(o,inner*(1.05+.31*r),a+.29*u),0,-21*u*u);
           if(j%2===0)cloud(g,'smoke',front,d*s*1.48,d*s*1.3,.73*(1-u),spin);
           if(flame||blood)cloud(g,blood?'blood':'ember',front,d*s*1.4,d*s*.94,.89*(1-u*u),spin)
         }
         if(!small&&j%2===0){
           glow(v,(11+8*r)*z,flank,.8*fade);
           if(flame||blood||shadow)glow(v,(4+5*r)*z,edge,.91*fade)
         }
         const age=sat((u-.08*r)/(1-.08*r)),advance=out(age);
         const dist=z*(10+(22+56*r)*advance);
         const carry=small||blocked?0:z*(9+17*weight)*advance;
         const end=off(o,cos(a)*dist+carry*cos(axis),sin(a)*dist+carry*sin(axis)+z*(44*u*u-17*u));
         const alpha=fade*min(1,1.3-u+r);
         if(ice||blocked){
           stamp(end,a+u*(r-.55)*5,(6+10*r)*z*(1-u*.64),shard,edge,alpha,flank);
           stamp(end,a+u*(r-.55)*5,(3+7*r)*z,[-1,0,1,0,0,.33],flank,alpha)
         }else{
           const len=z*(2+14*r)*(1-u);
           line([end,point(end,-len,a+.26*u)],.72+1.44*r,j%3?edge:flank,alpha);
           if(j%2)glow(end,(3+4*r)*z,flank,alpha)
         }
       }
     })
   }
   function plane(side,t0,idx){
     const o=zone(side),width=min(w*.33,h*.711)/s;
     if(magma||flame){
       // Two folded banks of flame open at the centre as the damage lands.
       add(t0-112,480,t=>{
         const a=soft(t*4)*(1-soft((t-.54)/.46)),gap=out((t-.24)*1.5);
         const height=magma?1:1.14;
         const columns=mobile?17:33;
         for(let bank=0;bank<2;bank++)for(let j=0;j<=columns;j++){
           const f=j/columns,x=f*2-1,z=noise(22*j+magic+idx+bank*33);
           const y=height*(8*sin(13*x+t*7)+5*cos(29*x-t*13)+19*(z-.5)-26*t*t+14*bank);
           const p=off(o,width*x*(.82+.19*out(4*t))+14*(z-.5),y+10*sin(21*x+z*5+t*9));
           const v=a*soft((t-.12*Math.abs(x))/.23)*sat(1.06+Math.abs(x)*1.17-gap*1.52);
           const r=height*(27+19*z+6*sin(j+t*17));
           cloud(g,'ember',p,(2.8+z)*s*r,s*(1.7+z)*r,v*.94,4*z+(bank?-1:1)*t*2.7);
           glow(p,r*.97,'#ff7510',.4*v);glow(p,r*.67,'#ffcb31',.58*v);
           const tip=off(p,sin(7*t+j)*12,-22*z-12*t);
           if(j%3===0)cloud(g,'ember',tip,r*1.6*s,2.1*r*s,v*.74,z+t*5);
           if(bank)glow(off(p,0,-14*z+11*t),r*.87,'#fff265',v*.52);
           if(j%2)line([tip,off(tip,4,-6*z)],1.09,'#fff5a2',.84*v);
           if(j%2===0)glow(off(p,3,-23*t*z),r*.44,'#fff5a9',v*.77)
         }
       })
     }else if(snow||ice){
       const sign=side?1:-1;
       add(t0-321,503,t=>{
         for(let j=0;j<(lean?30:54);j++){
           const v=(2.4*t+noise(j*9+magic))%1,alpha=sin(PI*v)*sin(PI*t);
           const p=off(o,width*(2*noise(j+8)-1)+(1-v)*45,sign*((v-1)*139+27));
           const edge=off(p,6+6*noise(j),-sign*(11+18*noise(j)));
           const size=3+noise(65+j)*12;
           stamp(p,2.07,size,[-1,0,-.31,-.24,.71,-.08,1,0,.23,.27],hot,alpha);
           stamp(p,2.07,size,[-1,0,1,0,.23,.27],tint,alpha);
           if(j%4===0)cloud(g,'mist',off(p,6,-12),72*s,51*s,alpha*.48,j+t*1.7);
           line([edge,p],2.3+noise(j*3)*4,tint,.54*alpha);
           line([edge,p],1.2,hot,alpha);glow(p,9,hot,.55*alpha)
         }
         for(let i=-5;i<=5;i++){
           const q=off(o,i*width/6,sign*12*sin(t*8+i));
           glow(q,54,tint,.42*sin(PI*t)**2);
           cloud(g,'mist',q,147*s,88*s,.69*sin(PI*t)**2,i+t*1.3)
         }
       })
     }else if(blood){
       const center=off(o,width*.59*cos(idx*2.4),0);
       add(t0-100,278,t=>{
         const v=sin(t*PI),radius=out(t)*width;
         opaque(()=>glow(center,radius*.77,root,.85*v));
         for(let i=-3;i<=3;i++){
           const p=off(o,width*i/4,sin(i+4*t)*9);
           glow(p,50,tint,.52*v);line([center,p],1.3,hot,.47*v)
         }
       })
     }else if(!storm){
       add(t0-193,346,t=>{
         const a=sin(PI*t);
         for(let j=-6;j<=6;j++){
           const x=j*width/6.8,p=off(o,x,(side?-1:1)*(t-.56)*87+7*cos(j*.74));
           glow(p,69,tint,.51*a);glow(p,32,hot,a*.44);
           if(holy)line([p,off(p,0,69*(1-t))],2,hot,a*.54)
         }
       })
     }
   }
   const seen=new Set();
   for(const [i,group] of beats.entries()){
     const t0=first+i*step,contacts=group.filter(isHit),size=intensity(amount(group),contacts.length);
     const wave=tide?.[i];
     const primary=at(wave?.target??contacts[0]?.target);
     const origin=wave?at(wave.from):kind==='chain'&&i?at(beats[i-1][0].target):hero;
     const scatter=salvo||beats.length>1&&!wide&&kind!=='chain';
     const dirs=new Map();
     const rows=new Set(contacts.filter(e=>e.target>=2).map(e=>e.side));
     if(wave){
       const el=k.water.get(wave.from);
       const direction=Math.atan2(primary.y-origin.y,primary.x-origin.x);
       const distance=max(0,hypot(primary.x-origin.x,primary.y-origin.y)-39*s);
       const begin=43+i*44,span=t0+208-begin;
       add(begin,span,t=>{
         const clock=begin+t*span,delta=clock-t0;
         const swing=sat(1+delta/165),fade=out(t*span/137);
         const y=delta<0?swing*swing*(1.4-.4*swing):1-out((delta-29)/170);
         const kick=sin(PI*swing)*(.09-y*.04),z=fade*(1+y*.09+kick);
         const dx=cos(direction)*distance*y,dy=sin(direction)*distance*y+(n?-1:1)*s*(19*(1-fade)+9*sin(PI*swing));
         el.style.opacity=String(fade);el.style.zIndex='6';
         el.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+z+') rotate('+(-cos(direction)*y*12)+'deg)';
         const head={x:origin.x+dx,y:origin.y+dy};
         cloud(g,'mist',head,108*s,114*s,.46*(1-t),direction+4*t);
         if(y>.02){
           line([origin,head],13,tint,.25*y);
           for(let j=0;j<12;j++){
             const v=(j/12+3*t)%1;
             glow(off(head,-cos(direction)*v*64+sin(j*3)*15,-sin(direction)*v*60),6+9*v,'#37c5ff',y*(1-v))
           }
         }
       });
     }else if(wide){
       if(!rows.size)for(const e of contacts)rows.add(e.side);
       if(i<6||i===beats.length-1)for(const side of rows)plane(side,t0,i);
       if(holy&&i===0)add(33,t0,t=>{
         const radius=t*h*.72/s;
         ring(hero,radius,'#f9b21b',sin(PI*t)*.47,21);ring(hero,radius,hot,sin(PI*t)*.81,4)
       })
     }else{
       const delay=kind==='chain'&&i?t0-step:t0-flight;
       const bend=fireball||pyro?.085:scatter?(i%2?-1.22:1.19):shadow?.5:.29;
       if(!storm){
         if(/光束|射线|激光|光炮/.test(name))beam(origin,primary,delay,t0);
         else
           shot(origin,primary,delay,t0-delay,school==='ARROW'?'arrow':school,scatter?.67:strength,bend,true)
       }
     }
     if(prof&&(!i||wide&&i<3)){
       // Retain the measured light pass, now timed from contact. Keep the
       // impact silhouette readable even when seven targets share one row.
       const dst=wide?(rows.size===1?zone([...rows][0]):center):primary;
       const life=prof.sheet?495:wide?342:282;
       add(t0-(wide?90:0),life,t=>ExpMotion.paint(g,prof,dst,h,t,wide?1.1:.82,prof.sheet?.72:.38,'spell',n))
     }
     const sweep=wide&&!wave&&contacts.length>1&&contacts.every(e=>e.type==='shield'||e.value===1);
     const stride=sweep?min(104,(beats.length>1?step*.64:460)/(contacts.length-1)):0;
     for(const [j,e] of contacts.entries()){
       const o=at(e.target),a=wide?Math.atan2(o.y-hero.y,(o.x-center.x)*.7):Math.atan2(o.y-origin.y,o.x-origin.x);
       dirs.set(e.target,a);
       if(storm){
         const count=wide&&!i?3:1;
         for(let f=0;f<count;f++){
           const p=wide?off(o,(noise(j*7+f)-.5)*150,n?-114:114):origin;
           lightning(p,o,t0-52-(count-1-f)*122,wide?158:190);
           if(wide)add(t0-72-(count-1-f)*122,151,t=>{
             const axis=Math.atan2(o.y-p.y,o.x-p.x),pts=[p],v=sin(t*PI)**.7;
             for(let r=1;r<=16;r++){
               const q=r/17;
               const anchor={x:p.x+(o.x-p.x)*q,y:p.y+(o.y-p.y)*q};
               const node=point(anchor,(noise(103*r+37*j+7*f+Math.floor(t*5))-.5)*29*sin(q*PI),axis+PI*.5);
               pts.push(node);
               if(r===6||r===11)line([node,off(node,-10,-16),off(node,-8,-22),off(node,-22,-37)],1.26,'#ccfaff',.91*v)
             }
             pts.push(o);line(pts,8,'#3150ff',v*.36);line(pts,3,'#62c9ff',v*.88);line(pts,1.29,'#ffffff',v)
           })
         }
       }
       const blocked=e.type==='shield';
       const when=t0+stride*j;
       if(i<8||!seen.has(e.target)||i===beats.length-1)burst(o,when,size,wide||scatter,blocked,31*i+j,a);
       else add(when,115,t=>glow(o,21,hot,(1-t)**2));
       if(sweep){
         const list=group.filter(v=>v.target===e.target);
         cue(when,list,{dirs:new Map([[e.target,a]]),size:.19,wide,school:blood?'BLOOD':school,origin,
           beat:i*16+j,point:o,blocked,stop:24,sequence:true,damageCast:true})
       }
       seen.add(e.target)
     }
     for(const e of group){
       if(e.type==='freeze')frostBloom(at(e.target),t0,true);
       else if(e.type==='heal'||e.type==='armor'||e.type==='buff')blessing(at(e.target),t0,e.type==='heal',e.value<0,true)
     }
     if(!sweep&&contacts.length)cue(t0,group,{dirs,size,wide,sequence:salvo||beats.length>1&&!wave,school:storm?'SKY':blood?'BLOOD':school,origin,beat:i,point:primary,
       blocked:contacts.every(e=>e.type==='shield'),stop:19+40*size,damageCast:!wave})
   }
   if(tide?.length){
     // A prevented strike may leave a newly summoned elemental without a lunge.
     for(const [id,el] of k.water)if(!tide.some(e=>e.from===id))el.style.opacity='1'
   }
   return true
 }
 async function preview({s,code,name,text='',school,n=0}){
   // ALL-only cards have no playable ID. Do not create a fake card in Engine
   // or mutate health. Demonstrate the animation against the sandbox pieces.
   if(!/造成.{0,8}点伤害|火球术|炎爆术|麦芽岩浆/.test(name+text))return false;
   const k=Motion.capture({type:'preview'},s);
   const foes=s.p[1-n].board.filter(u=>k.at(u.uid)),kind=mode(name,text);
   if(!foes.length||!k.at(n))return false;
   const foe=foes[Math.floor(foes.length/2)];
   let group=kind==='wave'?foes.slice():[foe];
   if(kind==='chain')group=[foe,...foes.filter(u=>u!==foe)];
   const value=Number(text.match(/造成[^。]{0,6}?(\d+)点伤害/)?.[1])||(/炎爆术/.test(name)?10:/火球术/.test(name)?6:1);
   if(kind==='volley')group=Array.from({length:min(8,value)},(_,i)=>foes[(i*2+1)%foes.length]);
   if(/敌方英雄/.test(text)&&!/随从/.test(text))group=[s.p[1-n]];
   const events=group.map(u=>({type:'damage',value:kind==='volley'?1:value,side:1-n,target:u.uid}));
   Object.assign(k,{preview:true,n,c:{id:code,code,name,text,type:'spell',spellSchool:school},events,from:k.at(n),lastVitals:new Map()});
   if(!data.opt.motion||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches)return true;
   k.contact=(list,meta)=>Motion.previewContact(k,list,meta);
   S.fx('spell');await Sorcery.cast(k);return true
 }
 return {choreograph,preview,cloud};
})();
