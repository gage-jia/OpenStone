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
 const vapors={FIRE:'ember',FROST:'mist',SKY:'ion',HOLY:'sun',SHADOW:'void',BLOOD:'blood',
   NATURE:'seed',FEL:'fel',ARCANE:'arc',IRON:'smoke',SECRET:'void',ARROW:'seed'};
 const vapor=school=>vapors[school]||'arc';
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
   // The same warped field gives each wake a soft edge. The low end is
   // intentionally chromatic, so the flame is visible over a light board.
   const ramps={
     ember:[134,29,6,211,213,123],mist:[39,128,225,190,122,30],
     smoke:[35,23,26,40,25,17],blood:[122,5,35,136,134,44],
     void:[32,5,64,82,25,115],fel:[24,99,5,143,150,38],
     seed:[8,80,56,52,145,61],sun:[154,71,3,99,149,87],
     arc:[80,25,144,137,97,111],ion:[21,28,138,50,120,117]
   };
   for(const [type,ramp] of Object.entries(ramps)){
     const el=document.createElement('canvas');el.width=el.height=N;
     const ctx=el.getContext('2d');if(!ctx)return;
     const pixels=ctx.createImageData(N,N),d=pixels.data;
     for(let i=0;i<map.length;i++){
       const val=map[i],a=sat((val-.19)*2.7),l=sat((val-.41)*1.99);
       const k=i*4;
       d[k]=ramp[0]+ramp[3]*(type==='ember'||type==='blood'?a:l);
       d[k+1]=ramp[1]+ramp[4]*l;
       d[k+2]=ramp[2]+ramp[5]*(type==='ember'?l*l:l);d[k+3]=a*a*255
     }
     ctx.putImageData(pixels,0,0);masks.set(type,el)
   }
   // A rotating shell of fractured lava. The warped crack pattern lives
   // on a sphere, so the leading edge is denser than the glowing centre.
   const rock=document.createElement('canvas');rock.width=rock.height=N;
   const ctx=rock.getContext('2d');if(!ctx)return;
   const pixels=ctx.createImageData(N,N),rgba=pixels.data;
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){
     const u=(x/N-.5)*2.46,v=(y/N-.5)*2.46,r=hypot(u,v);
     const z=Math.sqrt(max(0,1-r*r)),a=field(u*3.6+z,v*3.6),b=field(v*2.7,u*2.7-z);
     const f=field(u*4+a*1.7,v*4+b*1.7)+.33*field(u*13-b,v*13+a);
     const cracks=1-soft(Math.abs(f-.66)*8);
     const heat=sat(.1+.87*z*z+.86*cracks+.4*(a-.53)-.25*r);
     const i=4*(x+y*N);
     rgba[i]=117+206*heat;rgba[i+1]=14+241*heat*heat;
     rgba[i+2]=6+132*heat**4;rgba[i+3]=255*(1-soft((r-.84+(f-.67)*.21)*5));
   }
   ctx.putImageData(pixels,0,0);masks.set('melt',rock)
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
     shot,lightning,beam,blessing,frostBloom,shard,deep,mid,light,lens}=b;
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
   const measured=!tide?.length&&b.profile&&CardStage.contact(b.profile);
   const prime=pyro?364:fireball?272:salvo?129:storm?185:161+122*force;
   const flight=measured?min(measured,b.profile.flight?.[1]||measured*.69):pyro?294+105*reach:fireball?251+109*reach:storm?118:salvo?187:
     183+115*reach+37*force;
   const first=measured|| (tide?.length?384:wide?(snow?510:storm?469:magma?363:blood?285:holy?418:334+113*force):prime+flight);
   // A sweep travels across the row. A barrage launches a fresh shot
   // for every hit even if the previous missile struck the same target.
   const scatterStep=max(108,min(salvo?309:242,3860/max(1,beats.length-1)));
   const step=tide?.length?297:wide?max(195,min(blood?377:342,2990/max(1,beats.length-1))):
     kind==='chain'?208:scatterStep;
   const pal=blood?['#440816','#cb193b','#ffc583']:storm?['#233087','#4098ff','#d1fcff']:[deep,mid,light];
   const [root,tint,hot]=pal,off=(o,x,y)=>({x:o.x+x*s,y:o.y+y*s});
   const point=(o,r,a)=>off(o,r*cos(a),r*sin(a));
   const strength=pyro?1.5:fireball?1.12:salvo?.59:.76+.43*force;
   const direct=!wide&&!tide?.length&&!StageFields.get(c.code)?.area&&
     !matchMedia('(prefers-reduced-motion: reduce)').matches;
   // Dense light is local. The background eases back to normal immediately
   // after contact, leaving the number and the board easy to read.
   const shade=pyro?.34:storm?.23:shadow?.2:wide?.15:.075+.105*force;
   const mobile=lean||!!touchBridge||matchMedia('(pointer: coarse)').matches;
   if(!mobile&&!b.profile)add(0,first+130,t=>{
     const ms=t*(first+130);
     const a=out(ms/(first*.67))*(1-out((ms-first)/130));
     opaque(()=>{g.globalAlpha=a*shade;g.fillStyle=shadow?'#1c0a33':'#140d23';g.fillRect(0,0,w,h)})
   });
   // Bright seeds spiral inward at the hero, tightening before launch.
   const wait=wide?min(246,first*.68):measured?max(1,first-flight):prime;
   const spill=salvo?86:128;
   add(0,wait+spill,t=>{
     const v=t*(wait+spill),u=soft(v/wait),fall=soft((v-wait)/spill);
     const a=soft(1.7*v/wait)*(1-fall);
     const r=(4+12*u+1.8*sin(PI*u)-4*fall)*strength;
     glow(hero,(36+20*u+12*fall)*strength,tint,.42*a);
     cloud(g,vapor(school),hero,r*s*3.4,r*s*3.1,.84*a,3*u);
     opaque(()=>glow(hero,r*1.7,root,.84*a));
     for(let i=0;i<(lean?8:13);i++){
       const q=noise(magic+i),rot=i*2.4+u*2.6,rr=18+q*24;
       const l=rr*(1-u)+r*(.6+.39*sin(i+2*t));
       const x=point(hero,l,rot);
       lens(x,rot-1.12,4+5*(1-u),1.43+q,hot,a*.87);
       glow(x,4+4*q,tint,a*.66)
     }
     glow(hero,r*1.29,tint,.89*a);glow(hero,r*1.1,hot,.77*a);
     if(ice)stamp(hero,-u,1.5*r,shard,'#dcffff',a);
     else lens(hero,0,2.3*r,.19*r,hot,.73*a)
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
   // The shock front wraps around the old bounds. Keep its centre hollow:
   // the damage badge and the next number of a barrage use that space.
   function burst(o,t0,weight,small,blocked,index,axis){
     const z=(small?.62:.96)*(blocked?.76:1)*(.79+.72*weight);
     const seed=magic+index*108,life=small?(salvo?235:283):blocked?290:312+171*weight;
     const count=small?(mobile?6:9):(mobile?15:23);
     const edge=blocked?'#fff5c8':hot,flank=blocked?'#efb743':tint;
     const inky=!blocked&&(shadow||blood),blaze=!blocked&&(flame||school==='FEL');
     const tone=blocked?'sun':blood?'blood':storm?'ion':vapor(school);
     const scale=small?.78:1;
     const drive=direct&&!blocked?(small?.64:.72+.28*weight):0;
     const hold=drive?(small?17:26+24*weight):0;
     if(!small){
       const lead=storm?46:88,radius=max(23,min(39,(o.h||64*s)*.46/s));
       const spin=axis+PI,spread=blocked?.28:ice?.52:flame?1.17:.82;
       add(t0-lead,lead+life*.77,t=>{
         const ms=t*(lead+life*.77)-lead;
         if(drive&&ms<0)return;
         const approach=soft(-ms/lead),after=sat(ms/(life*.77)),wave=out((after-.055)/.945);
         const v=(1-approach)*(1-soft(after));
         const r=radius+approach*approach*15+wave*(blocked?8:14+23*weight);
         for(const sign of [-1,1])for(let i=0;i<5;i++){
           const a=spin+sign*(spread*wave+i*.27);
           const p=point(o,r,a),k=v*(1-i*.16);
           lens(p,a+PI*.5,r*.47,10,flank,k*.72);
           lens(p,a+PI*.5,r*.34,2,edge,k*.83);
         }
       })
     }
     add(t0,life,frame=>{
       // Hold the compressed impact pose for one or two frames; advance
       // only the FX clock faster after release. Damage is already committed.
       const u=hold?sat((frame*life-hold)/(life-hold)):frame;
       const ms=life*u,flash=1-soft(ms/(small?54:79));
       const fade=(1-u)*(1-u*u),spread=out((u-.035)*1.26),R=z*(13+39*spread);
       const ground=off(o,0,z*13);
       // An elliptical reflection under the airborne fragments.
       opaque(()=>lens(ground,0,R*1.55,R*.58,blocked?'#9d5b07':root,.54*fade));
       if(!small||blocked){
         for(let i=0;i<12;i++){
           const a=seed+i*tau/12+spread*.39;
           const q=off(ground,R*cos(a),R*.49*sin(a));
           const v=fade*(.43+.32*sin(3*a+u*2));
           lens(q,Math.atan2(.49*cos(a),-sin(a)),R*.53,6*z,flank,v);
           lens(q,Math.atan2(.49*cos(a),-sin(a)),R*.37,1.6*z,edge,v);
         }
       }
       // A brief, colour-biased flash. Dissipate before the number settles.
       if(flash>.002){
         glow(o,(34+29*spread)*z,flank,.54*flash);
         glow(o,(16+14*spread)*z,edge,.72*flash);
         const r=z*(22+49*out(ms/59)),angle=axis+PI*.5;
         lens(o,angle,r,5*z,edge,.84*flash);
         lens(o,axis,r*.62,3*z,edge,.64*flash);
       }
       const puffs=small?4:mobile?8:12;
       for(let j=0;j<puffs;j++){
         const f=noise(seed+j*31),a=(j+f*.52)*tau/puffs+seed+(inky?2.23:.49)*spread;
         const radius=R*(.71+.56*f)+(inky?z*16*(1-u):0);
         const front=off(point(o,radius,a),0,(blaze?-79*f:inky?-24*f:11)*u*u*z);
         const width=z*(27+24*f)*(1+.45*u);
         const direction=a+PI*.5+(j%2?1:-1)*u*1.7;
         const alpha=fade*(small?.62:.83)*(.69+.31*f)*(.52+.48*spread);
         if(blaze){
           if(!small&&j%2)cloud(g,'smoke',front,width*s*1.76,width*s*1.24,alpha*.64,direction);
           cloud(g,tone,front,width*s*1.59,width*s*.94,alpha,direction);
           lens(front,direction,width*.64,width*.25,flank,alpha*.72);
           lens(front,direction,width*.35,width*.14,edge,alpha*.62);
         }else if(inky){
           const angle=a+1.79;
           cloud(g,tone,front,width*s*1.83,width*s*.66,alpha,angle);
           lens(front,angle,width*.69,width*.11,flank,alpha*.76);
         }else if(storm&&!blocked){
           const tip=point(front,8+16*f,a);
           const fork=point(front,11+9*f,a+.65);
           lens(front,a,width*.59,width*.14,flank,.76*alpha);
           line([front,fork,tip],1.14,edge,alpha*.88);
         }else if(holy&&!blocked){
           const q=off(front,0,-z*26*u);
           lens(q,-1.57,width*(1.35+u),width*.18,flank,alpha*.79);
           lens(q,-1.57,width*.86,width*.051,edge,alpha*.81);
         }else{
           if(!blocked&&j%2)cloud(g,tone,front,width*s*1.68,width*s*.97,alpha*.52,direction);
           lens(front,ice?a:direction,width*.66,width*.23,flank,alpha*.73);
           if(ice&&!blocked)lens(front,a,width*.63,width*.062,edge,alpha*.7);
         }
       }
       for(let j=0;j<count;j++){
         const r=noise(seed+j*2.91),a=(j+r*.4)*tau/count+seed;
         const age=sat((u-.08*r)/(1-.08*r)),advance=out(age);
         const dist=z*(12+(26+59*r)*advance);
         const carry=small||blocked?0:z*(9+17*weight)*advance;
         const end=off(o,cos(a)*dist+carry*cos(axis),sin(a)*dist+carry*sin(axis)+z*(49*u*u-17*u));
         const alpha=fade*min(1,1.3-u+r)*(.38+.62*spread);
         const rot=a+u*(r-.55)*5,span=(6+10*r)*z*(1-u*.64);
         if(ice||blocked){
           opaque(()=>{
             stamp(end,rot,span,shard,edge,alpha);
             stamp(end,rot,span,[-1,0,1,0,0,.33],flank,alpha)
           });
           lens(end,rot,span*1.25,2*z,edge,alpha*.73)
         }else if(school==='NATURE'&&!storm){
           opaque(()=>{
             stamp(end,rot,span,[1,0,.21,.43,-.49,.31,-1,0,-.47,-.41,.18,-.32],j%2?'#83cd36':flank,alpha);
             stamp(end,rot,span,[-1,0,1,0,-.35,.29],root,alpha*.78)
           });
           lens(end,rot,.79*span,1.4*z,edge,alpha)
         }else if(inky){
           const p=point(o,dist*(1-.41*u),a+1.7*u);
           lens(p,a+1.38,1.26*span,3*z,flank,alpha);
           lens(p,a+1.38,.92*span,1.8*z,edge,alpha)
         }else{
           const len=z*(3+17*r)*(1-u);
           const angle=holy?-1.57+.48*cos(a):a+.27*u;
           const pt=holy?off(end,0,-u*u*47):end;
           lens(pt,angle,len*(holy?1.83:1),scale*(2+1.67*r),flank,alpha);
           lens(pt,angle,len*.77,scale*1.54,edge,alpha);
           if(!small&&j%3===0)glow(pt,(3+5*r)*z,edge,alpha*.85)
         }
       }
       if(drive){
         // A short crosswise shock followed by forward fragments. Preserve
         // an opening for the number, including on a shield's second hit.
         const recoil=out(ms/(small?66:109)),front=out(ms/(small?122:190));
         const force=drive*fade,plane=axis+PI*.5;
         const r=z*(32+56*recoil);
         const wave=force*(1-soft(ms/141));
         for(const sign of [-1,1]){
           const rim=point(o,r,plane+(sign<0?PI:0));
           lens(rim,plane,29*z,5*z,flank,wave*.93);
           lens(rim,plane,22*z,1.72*z,edge,wave);
           for(let i=0;i<5;i++){
             const a=axis+sign*(.28+i*.29);
             const end=point(o,z*(18+14*sin(a)+recoil*(48+19*sin(i+seed))),a);
             lens(end,a,28*z,(7-i*.62)*z,flank,wave*.74);
             lens(end,a,23*z,1.9*z,edge,wave*.84);
           }
         }
         const pieces=small?7:mobile?14:20;
         for(let i=0;i<pieces;i++){
           const f=noise(seed+i*14.7),k=noise(seed+i*32.7);
           const a=axis+(i%2?-1:1)*(.14+1.61*f+(i%5?0:1.24));
           const d=z*(22+12*f+front*(32+79*k));
           const chip=off(point(o,d,a),0,z*63*u*u);
           const weight=force*(1-soft((u-.31)/.59));
           const len=(2.1+7*k)*z*(1-u*.58);
           const spin=a+u*(f*12-6),angle=a+sin(a*3)*u;
           lens(chip,angle,len*(1+2.7*(1-front)),len*.53,flank,weight*.88);
           if(i%3===0&&!holy){
             opaque(()=>stamp(chip,spin,len,shard,blaze?'#551905':root,weight,flank));
           }else stamp(chip,angle,len*(1.45-front*.63),shard,edge,weight*.86);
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
         if(/光束|射线|激光|光炮|眼棱/.test(name))beam(origin,primary,delay,t0);
         else
           shot(origin,primary,delay,t0-delay,school==='ARROW'?'arrow':school,scatter?.67:strength,bend,true,
             direct?(scatter?.72:.79+.21*size):0)
       }
     }
     if(prof&&!b.profile&&(!i||wide&&i<3)){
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
           // The storm enters from the caster's edge, including when the
           // board is viewed from the opposite side. Single bolts still
           // originate at the actor's portrait or the last chain target.
           const p=wide?{x:o.x+(noise(j*7+f)-.5)*203*s,y:n?-18*s:h+18*s}:origin;
           lightning(p,o,t0-52-(count-1-f)*122,wide?158:190,wide);
           if(wide)add(t0-72-(count-1-f)*122,151,t=>{
             // A soft ionised wake follows each strike. The storm canopy
             // belongs to the separate card stage, not this local path.
             const axis=Math.atan2(o.y-p.y,o.x-p.x),v=sin(t*PI)**1.4;
             for(let r=1;r<=3;r++){
               const q=r/4,anchor={x:p.x+(o.x-p.x)*q,y:p.y+(o.y-p.y)*q};
               const node=point(anchor,11*sin(q*PI*3+t*6+j+3*f),axis+PI*.5);
               cloud(g,'ion',node,58*s,42*s,.34*v,axis+t);
               glow(node,17,'#61bcff',.38*v);
             }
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
     // Motion applies the impulse to the struck portrait. Keep rapid
     // barrages below the heavy camera-shake threshold.
     const impulse=direct&&contacts.some(e=>e.type==='damage')?
       min(scatter?.51:1,scatter?.22+.71*size:.24+1.17*size):size;
     if(!sweep&&contacts.length)cue(t0,group,{dirs,size:impulse,wide,sequence:salvo||beats.length>1&&!wave,school:storm?'SKY':blood?'BLOOD':school,origin,beat:i,point:primary,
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
 return {choreograph,preview,cloud,vapor};
})();
