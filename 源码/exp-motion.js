// Data from 162 local captures. Each tuple gives the card id, clip number,
// event mask, choreography, palette, observed hue, spread, intensity,
// peak seconds and six [light, dx, dy] samples in a 256x144 reference.
// Local art contains only the light pass, never a video of another board.
const ExpMotion=(()=>{
 const samples=ExpAll.primary,frames=ExpAll.frames;
 const TAU=Math.PI*2,{sin,cos}=Math;
 const clamp=t=>Math.max(0,Math.min(1,t)),lerp=(a,b,t)=>a+(b-a)*t;
 const ease=t=>1-(1-clamp(t))**3;
 const pulse=(t,a=.21,b=.36)=>ease(t/a)*ease((1-t)/b);
 const random=t=>{const n=sin(t*44.652+13.41)*7385.31;return n-Math.floor(n)};
 const colors=[
  ['#900e04','#ff5311','#ffe075'],['#8d3e0b','#ffab2c','#fff0ac'],['#817509','#fcdf35','#fffcc0'],
  ['#2d5210','#92e721','#ebff86'],['#00542e','#18da78','#afeebe'],['#045769','#11d6b2','#acfdea'],
  ['#0d398f','#1a9fff','#aefaff'],['#143ba1','#698eff','#dbf0ff'],['#4b0b85','#a658ff','#eeccff'],
  ['#620372','#df35ed','#ffbcf8'],['#93073c','#ff42a4','#ffc8f3'],['#630216','#ff1740','#ffb07e']
 ];
 const ids=new Map(),textures=new Map();
 const bits={enter:1,cry:2,spell:4,summon:8,death:16,equip:32,ability:64,forge:128,magnet:256,change:512,attack:1024,location:2048,trade:4096,end:8192,start:16384,react:32768,combo:65536};
 for(const [code,ref,mask,form,tone,hue,span,heat,peak,path] of samples.concat(ExpAll.samples)){
   if(!ids.has(code))ids.set(code,[]);
   const sheet=frames[code]?code:code.startsWith('VAC_323t')?'VAC_323':code==='TIME_020t4'?'TIME_020t3':null;
   const seed=[...code].reduce((a,c)=>(a*33+c.charCodeAt(0))%65521,ref);
   const color=colors[tone],energy=heat*.01,reach=span*.01;
   const length=sheet?Math.round(720+frames[sheet][2]*10+heat*1.6):Math.round(470+span*1.33+heat*1.55+seed%83);
   ids.get(code).push({code,ref,mask,form,color,hue:colors[hue][1],reach,energy,peak,path,sheet,seed,length});
 }
 // Fixed engine tokens and their numbered illustrations share a profile.
 const aliases={
   2016:'GAME_005',2050:'HERO_11bpt',2078:'TIME_000tb',
   2136:'VAC_323t2',2137:'VAC_323t',2200:'CS2_101t',2201:'HERO_11bpt',2202:'CS2_101t',2204:'TIME_700t',2210:'TOY_811',
   2218:'RLK_061t',2232:'VAC_933t',2245:'VAC_917t',2415:'TIME_042t',2418:'WORK_030t',2529:'VAC_923t',2541:'TIME_713t',
   2590:'VAC_525t1',2591:'VAC_525t2',2617:'EX1_279',2636:'CORE_CS1_112',2669:'CORE_EX1_559',2674:'EX1_298',
   2691:'WORK_027t2',2718:'CORE_RLK_086',2766:'VAC_702t3',2977:'VAC_420t'
 };
 function codeOf(id){
   if(typeof id==='string'&&ids.has(id))return id;
   const c=C(id);
   if(!c)return null;
   const name=c.code||C(c.originalId)?.code;
   if(ids.has(name))return name;
   if(ExpAll.aliases[name])return ExpAll.aliases[name];
   if(name&&ids.has('CORE_'+name))return 'CORE_'+name;
   if(name?.startsWith('CORE_')&&ids.has(name.slice(5)))return name.slice(5);
   return aliases[c.originalId||id]||null
 }
 // Reference selection is confined to the offline gallery. Live matches
 // continue to resolve against the exact event mask and the normal priority.
 let selectedReference=null;
 function selectReference(code,index=0){
   const records=ids.get(code)||[];
   selectedReference=records[index]||null;
   return {count:records.length,mask:selectedReference?.mask||0}
 }
 function lookup(id,mask=0){
   const code=codeOf(id),list=ids.get(code);
   if(selectedReference&&selectedReference.code===code&&(!mask||selectedReference.mask&mask))return selectedReference;
   return mask?list?.find(p=>p.mask&mask):list?.[0];
 }
 // Atlas admission uses decoded RGBA dimensions. A count-only FIFO can
 // evict a still-playing texture and request it on every animation frame.
 // The leading action may replace a tail. Secondary layers within budget
 // use their own images; the rest keep the sampled light and geometry.
 let pixels=0,deadline=0,quietUntil=0;
 function release(key){
   const entry=textures.get(key);
   if(!entry)return;
   // Drop the final reference without mutating src. Clearing a loaded
   // src can create a persistent internal broken-image placeholder.
   textures.delete(key);pixels-=entry.pixels
 }
 function retire(){
   deadline=0;
   const cutoff=performance.now()-2600;
   for(const [key,entry] of textures)if(entry.last<=cutoff)release(key);
   if(textures.size)deadline=setTimeout(retire,1400)
 }
 function load(p,leading=false){
   const key=p?.sheet;
   if(!ParticleMatte.allowed(key)||document.hidden)return;
   const now=performance.now();
   if(now<quietUntil)return;
   const cached=textures.get(key);
   if(cached){cached.last=now;return cached.img}
   const [w,h,n]=frames[key],cost=4*w*h*Math.ceil(n/4);
   const budget=(touchBridge?3:6)*1024*1024;
   if(cost>budget)return;
   while(pixels+cost>budget||textures.size>=5){
     let victim,oldest=Infinity;
     for(const [name,item] of textures)if(item.last<oldest){victim=name;oldest=item.last}
     if(!victim||!leading&&now-oldest<900)return;
     release(victim)
   }
   const img=new Image();img.decoding='async';
   img.src='Cards/Effects/'+key+'.webp';
   textures.set(key,{img,pixels:cost,last:now});pixels+=cost;
   if(!deadline)deadline=setTimeout(retire,3000);
   img.decode?.().catch(()=>{});
   return img
 }
 // Never query enemy hand images for concealed actions or borrow the card RNG.
 function prepare(k){
   if(!k.hidden){load(lookup(k.c?.id),true);EntranceVoice.preload(k.c)}
   for(const e of k.events){
     if(e.type==='summon'||e.type==='ability')load(lookup(e.id));
   }
 }
 function at(p,t,axis){
   const idx=clamp(t)*5,left=Math.min(4,Math.floor(idx));
   // Hermite interpolation with monotone tangents. The recorded peaks
   // are unchanged, but neither position nor opacity kinks at a sample.
   const u=idx-left,j=left*3+axis,v=p.path[j],z=p.path[j+3],d=z-v;
   if(!d)return v;
   const a=left?v-p.path[j-3]:d,b=left<4?p.path[j+6]-z:d;
   const m=a*d>0?2*a*d/(a+d):0,n=b*d>0?2*b*d/(b+d):0;
   return v+u*(m+u*(3*d-2*m-n+u*(m+n-2*d)))
 }
 const emberCache=new Map();
 window.addEventListener('openstonepressure',()=>{
   clearTimeout(deadline);deadline=0;
   quietUntil=document.hidden?0:performance.now()+2600;
   for(const key of textures.keys())release(key);
   for(const c of emberCache.values())c.width=c.height=1;
   emberCache.clear();
 });
 function stamp(tint){
   let img=emberCache.get(tint);if(img)return img;
   img=document.createElement('canvas');img.width=img.height=72;
   const c=img.getContext('2d'),grad=c.createRadialGradient(36,36,.01,36,36,36);
   for(const [x,a] of [[0,'ff'],[.12,'c9'],[.37,'6a'],[.66,'1f'],[1,'00']])grad.addColorStop(x,tint+a);
   c.fillStyle=grad;c.fillRect(0,0,72,72);emberCache.set(tint,img);return img
 }
 // This painter uses local lengths in 1/393 of the board height. All points
 // are captured from the current match, including the opponent's row and
 // reflected/redirected spell targets. Nothing in it advances the rules.
 // Fit each native-frame reference to five local energy peaks. No screen
 // image is played here. The light follows the actual target or caster.
 const lightSamples=new WeakMap(),lightPalette=Array.from({length:256},(_,c)=>{
   const r=(c&7)/7,g=((c>>3)&7)/7,b=(c>>6)/3;
   const closest=colors.reduce((best,current)=>{
     const val=parseInt(current[1].slice(1),16);
     const d=(r-(val>>16)/255)**2+(g-((val>>8)&255)/255)**2+(b-(val&255)/255)**2;
     return d<best.d?{d,col:current[1]}:best
   },{d:4,col:'#ffe8c4'});
   return Math.min(r,g,b)>.78?'#fff4d5':closest.col
 });
 // Bounds include all of the sampled lights, including those outside a
 // minion's silhouette. A linear interpolation cannot exceed either end.
 function lightData(p){
   if(!lightSamples.has(p)){
     const packed=ExpAll.lights[p.ref+':'+p.code];
     const light=packed?atob(packed):'';
     const radius=34+p.reach*23+p.energy*12;
     let extent=212; // nova ring, rays, dark envelope and debris
     for(let i=0;i<light.length;i+=6)for(let j=i;j<i+2;j++){
       const reach=Math.abs(light.charCodeAt(j)-128)/3+light.charCodeAt(j+2)*.39;
       extent=Math.max(extent,radius*(.18+reach*.081))
     }
     if(p.sheet){
       const [w,b,,screen]=frames[p.sheet];
       extent=Math.max(extent,screen*3.93*Math.max(p.code==='TTN_800'?.659:.5,.75*b/w))
     }
     lightSamples.set(p,{light,extent:extent+3});
   }
   return lightSamples.get(p)
 }
 function lightPass(g,p,t,radius,alpha,turn){
   if(alpha<.012||!p)return;
   const {light}=lightData(p);if(!light)return;
   const tick=clamp(t)*15,index=Math.min(14,Math.floor(tick)),mix=tick-index;
   const w=radius*.081;
   for(let n=0;n<5;n++){
     const start=index*30+n*6,stop=start+30;
     const sample=i=>lerp(light.charCodeAt(start+i),light.charCodeAt(stop+i),mix);
     const a=alpha*sample(4)/255;
     if(a<.015)continue;
     const x=(sample(0)-128)*w/3,y=(sample(1)-128)*w/3*turn;
     const rx=radius*.18+sample(2)*w*.39,ry=radius*.18+sample(3)*w*.39;
     const color=lightPalette[light.charCodeAt(start+5)],next=lightPalette[light.charCodeAt(stop+5)];
     const blend=color===next?0:mix*mix*(3-2*mix);
     g.globalAlpha=clamp(a*.59*(1-blend));
     g.drawImage(stamp(color),x-rx,y-ry,2*rx,2*ry);
     if(blend){g.globalAlpha=clamp(a*.59*blend);g.drawImage(stamp(next),x-rx,y-ry,2*rx,2*ry)}
     if(a>.34){
       g.globalAlpha=clamp(a*.30);
       g.drawImage(stamp(p.color[2]),x-rx*.39,y-ry*.39,rx*.78,ry*.78)
     }
   }
 }
 // Keep the clean light pass from this exact card when a measured stage
 // takes over its timing. The matte is optional on file:// and iOS.
 function drawMatte(g,p,plate,t,opacity){
     const [w,b,count,screen,strength,lag]=frames[p.sheet];
     const u=clamp((t-lag)/(1-lag));
     const idx=u*(count-1),idx0=Math.floor(idx);
     const W=3.93*screen,H=W*b/w;
     const shift=p.code==='TTN_075'?-H*.14:p.code==='TIME_209'?-H*.22:p.code==='TTN_800'?-H*.25:0;
     const xShift=p.code==='TTN_800'?W*.159:0;
     g.globalCompositeOperation='source-over';
     const draw=(i,v)=>{
       if(i>=count||v<=0)return;
       opacity(pulse(u,.15,.24)*strength*v);
       ParticleMatte.draw(g,p.sheet,plate,i,w,b,xShift-W/2,-H/2+shift,W,H);
     };
     draw(idx0,1-(idx-idx0));draw(idx0+1,idx-idx0);
     g.globalCompositeOperation='lighter';
   }
 function accent(code,unit){
   const p=ids.get(code)?.find(x=>x.mask&(unit?bits.enter|bits.summon:bits.spell));
   if(!p||!p.sheet&&!ExpAll.lights[p.ref+':'+p.code])return;
   load(p);
   return (g,t,alpha,side)=>{
     g.save();g.globalCompositeOperation='lighter';
     lightPass(g,p,t,42,alpha*.82,side?-1:1);
     // The layer may outlive admission. Never pin a retired sheet in a
     // renderer closure, including across a memory-pressure callback.
     const item=textures.get(p.sheet),img=item?.img;
     if(item)item.last=performance.now();
     if(img?.complete&&img.naturalWidth){
       const plate=ParticleMatte.load(p.sheet,img);
       if(plate)drawMatte(g,p,plate,t,v=>g.globalAlpha=clamp(alpha*v));
     }
     g.restore()
   }
 }
 function paint(g,p,pos,h,t,size=1,alpha=1,stage='enter',side=0,detail=1){
   if(!p||!pos||t<=0||t>=1)return;
   const {form,energy,reach,seed}=p,[low,mid,hi]=p.color;
   const top=stage==='enter'||stage==='spell'||stage==='ability';
   const ink=(top||stage==='summon'&&!(p.mask&bits.spell))&&load(p);
   const gain=at(p,t,0)*.01,glide=ease(t),blow=sin(t*Math.PI),progress=clamp((t-.14)/.61);
   const turn=side?-1:1;
   const a=pulse(t)*alpha,scale=h/393*size;
   const dx=(at(p,t,1)-p.path[1])*.24,dy=(at(p,t,2)-p.path[2])*.23*turn;
   const radius=34+reach*23+energy*12;
   const rotation=seed*.157;
   const plate=ink&&ink.complete&&ink.naturalWidth>0&&ParticleMatte.load(p.sheet,ink);
   const groundRing=!p.sheet&&(stage==='enter'||stage==='summon')&&
     ['gate','door','grave','blood','shade'].includes(form);
   const intensity=(.42+gain*.44+energy*.31)*(plate?.72:1);
   g.save();g.translate(pos.x,pos.y);g.scale(scale,scale);
   g.globalCompositeOperation='lighter';g.lineJoin='round';g.lineCap='round';
   function opacity(v){g.globalAlpha=clamp(a*v)}
   function glow(x,y,r,col,v=1,ry=r){
     if(r<.25||ry<.25||v<.005)return;
     opacity(v);g.drawImage(stamp(col),x-r,y-ry,r*2,ry*2);
   }
   function arc(x,y,rx,ry,w,col,v,start=0,end=TAU,angle=0){
     if(rx<.1||ry<.1||v<.005)return;
     opacity(v);g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.ellipse(x,y,rx,ry,angle,start,end);g.stroke()
   }
   function beam(x,y,X,Y,w,col,v){
     if(a*v<.004)return;
     opacity(v);g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
   }
   function shard(x,y,l,b,theta,c,v){
     if(a*v<.004)return;
     opacity(v);
     const dx=cos(theta),dy=sin(theta),u=l*dx,w=l*dy,xx=b*dx,yy=b*dy;
     g.fillStyle=c;g.beginPath();g.moveTo(x-u,y-w);g.lineTo(x+yy,y-xx);g.lineTo(x+u*.63,y+w*.63);g.lineTo(x-yy,y+xx);g.closePath();g.fill();
   }
   function bolt(x,y,X,Y,width,id){
     const nx=(Y-y)/64,ny=(x-X)/64;
     const end=Math.min(1,progress*2.8);
     const phase=id+seed+Math.round(t*17)*13;
     g.beginPath();g.moveTo(x,y);
     for(let i=1;i<=15;i++){
       const d=i/15*end;
       const slope=sin(d*Math.PI)*(random(phase+i)-.5)*13;
       g.lineTo(lerp(x,X,d)+nx*slope,lerp(y,Y,d)+ny*slope);
     }
     opacity(.32);g.lineWidth=width*4.3;g.strokeStyle=mid;g.stroke();
     opacity(.94);g.lineWidth=width;g.strokeStyle=hi;g.stroke();
   }
   if(top&&p.sheet){
     // Let the dark envelope precede the impact, keeping UI and rails readable.
     g.globalCompositeOperation='source-over';
     glow(0,0,185,'#100923',.49);
     if(['eye','rift','triad','void','storm','grave','blood'].includes(form)){
       glow(0,0,120,low,.54);
     }
     g.globalCompositeOperation='lighter';
   }
   glow(dx,dy,radius*(1.11+blow*.52),mid,intensity*(groundRing?.13:.48));
   const core=.3+blow*.7;
   if(form==='eye'||form==='triad'||form==='rift'||form==='void'){
     const n=form==='triad'?3:form==='eye'?1:0;
     const dark=sin(Math.PI*clamp((t-.025)*1.26));
     for(let j=0;j<8;j++){
       const phase=j*TAU/8+glide*1.9+rotation,rad=radius*(.57+.72*blow);
       const x=cos(phase)*rad,y=sin(phase)*rad*.81;
       g.globalCompositeOperation='source-over';glow(x,y,radius*.94,low,.74*dark);
       g.globalCompositeOperation='lighter';glow(x,y,radius*.52,mid,.37*dark);
       if(form==='void'||form==='rift'){
         const z=phase+.61*turn;bolt(0,0,cos(z)*radius*2,sin(z)*radius*1.53,1.14,j*113)
       }
     }
     for(let j=0;j<n;j++){
       const x=(j-(n-1)*.5)*42*core,u=j===1||n===1?1:.62;
       const r=core*29*u*dark;
       glow(x,0,r*1.31,'#ff901c',.96,r*2.31);
       shard(x,0,r*1.35,r*.55,Math.PI/2,'#ffac17',.86);
       g.globalCompositeOperation='source-over';shard(x,0,r*.94,r*.18,Math.PI/2,'#371231',dark*.98);
       g.globalCompositeOperation='lighter';glow(x-2,-r*.45,r*.26,'#fff5ce',.9)
     }
   }else if(form==='storm'||form==='sky'){
     const flash=pulse(t,.28,.52);
     for(let i=0;i<(form==='sky'?2:5);i++){
       const theta=rotation+i*TAU/5;
       let x=cos(theta)*114,y=sin(theta)*96;
       if(form==='sky'){x=28*(i-.5);y=-154*turn}
       bolt(x,y,0,0,i===0?2.2:1.06,i*39);
       glow(x*.36,y*.36,26,mid,flash*.42)
     }
     glow(0,0,43,hi,flash);
   }else if(form==='clock'||form==='wheel'||form==='rune'||form==='coil'){
     const r=radius*core*(form==='wheel'?1.63:1.02);
     g.save();g.rotate(rotation*.01+glide*(form==='clock'?-1.22:.78));
     const half=form==='coil'?.56:1;
     g.scale(1,half);
     arc(0,0,r,r,1.6,hi,.67);arc(0,0,r*.91,r*.91,3.7,mid,.39);
     const count=form==='clock'?36:form==='coil'?14:12;
     for(let i=0;i<count;i++){
       const j=i*TAU/count;
       if(form==='clock'||form==='coil')beam(r*cos(j),r*sin(j),r*(i%3?.86:.73)*cos(j),r*(i%3?.86:.73)*sin(j),i%3?1.1:2.5,hi,.9);
       else{
         arc(0,0,r*.74,r*.74,1.7,hi,.9,j,j+.34);
         shard(r*.85*cos(j),r*.85*sin(j),4.2,2.7,j,hi,.76)
       }
     }
     if(form==='clock'){
       const j=-glide*TAU*1.31;
       shard(r*.34*cos(j),r*.34*sin(j),r*.44,2.1,j+Math.PI,hi,.93);
       shard(r*.19*cos(j*.2),r*.19*sin(j*.2),r*.29,2.8,j*.2+Math.PI,hi,.93);
     }
     if(form==='wheel')for(let i=0;i<6;i++){const j=i*TAU/6;beam(0,0,cos(j)*r,sin(j)*r,1,hi,.65)}
     if(form==='rune')for(let j=0;j<2;j++){
       g.rotate(Math.PI/4);
       g.strokeStyle=hi;g.lineWidth=1.6;opacity(.55);
       g.strokeRect(-r*.47,-r*.47,r*.94,r*.94)
     }
     g.restore();
   }else if(['gate','door','grave','blood','shade'].includes(form)){
     const r=radius*core*(form==='blood'?1.41:.93);
     // Set the ring on the board as the minion descends. Keep the
     // portrait clear. Death, spell and ability effects retain full depth.
     if(groundRing){
       const v=clamp((t-.18)/.41),land=v*v*(3-2*v);
       g.save();g.translate(0,15+16*land);g.scale(1.08,.43-.19*land)
     }
     g.globalCompositeOperation='source-over';
     glow(0,0,r*1.45,low,groundRing?.15:.91);glow(0,0,r,'#0a0615',groundRing?.13:.96);
     g.globalCompositeOperation='lighter';
     for(let i=0;i<14;i++){
       let phi=(i%2?-1:1)*(i*.99+glide*5.6);
       const u=r*(.66+.27*random(i+seed)+.33*(1-glide));
       arc(0,0,u*.81,u,1+random(i+34)*3,i%3?mid:hi,i%3?.6:.78,phi,phi+.42+random(seed+i)*1.1);
       glow(cos(phi)*u*.81,sin(phi)*u,16,mid,.58);
     }
     if(form==='door')for(let i=-1;i<=1;i+=2){
       const x=(1.25-progress)*r*i;
       beam(x,-r,x,r,3,hi,.76);glow(x,0,17,mid,.76,r*1.3)
     }
     if(groundRing)g.restore();
     if(form==='grave')for(let j=0;j<7;j++){
       const u=(t+j/7)%1;
       const x=groundRing?(j%2?-1:1)*(33+sin(j*3.7+t)*5):sin(j*3.7+t)*32;
       glow(x,24-u*101,12,mid,1-u,23)
     }
   }else if(form==='frost'||form==='grove'||form==='wing'){
     const wings=form==='wing',ice=form==='frost';
     for(let i=0;i<(wings?12:23);i++){
       const j=i*2.399+rotation,theta=wings?((i%2?1:-1)*(.66+.65*t)+Math.PI*~~(i%2)):j;
       const u=(glide*.91+.09)*radius*(.56+.62*random(seed+i));
       let x=cos(theta)*u,y=sin(theta)*u*.83;
       if(wings){x=(i%2?-1:1)*(18+u*.78);y=-sin(i*.28+3*t)*u*.69}
       const b=ice?11:8,l=(b+10*random(i))*blow;
       shard(x,y,l,l*.26,theta-t*.62,mid,.68);
       shard(x,y,l*.73,l*.13,theta-t*.62,hi,.92);
       if(!ice)glow(x,y,9,mid,.64)
     }
   }else if(form==='flare'||form==='flame'||form==='dig'||form==='forge'){
     const flame=form==='flame';
     for(let j=0;j<16;j++){
       const u=(t+j*.381)%1,x=(random(j+seed)-.5)*(flame?67:90);
       const y=flame?34-u*(36+random(j+2)*79):28-4*(26+random(j+3)*55)*u*(1-u)+8*u;
       if(flame){glow(x+sin(3*u+j)*9,y,18*(1.25-u),mid,1-u*.81,29*(1.12-u));glow(x,y,9,hi,.7*(1-u))}
       else{
         const theta=j+t*6.54;
         g.globalCompositeOperation='source-over';shard(x*u,y,6,3.7,theta,low,.78);
         g.globalCompositeOperation='lighter';shard(x*u,y-2,5,.97,theta,hi,.96)
       }
     }
     if(!flame)arc(0,28,radius*glide,radius*glide*.34,3.6,mid,1-progress*.71)
   }else if(form==='tide'){
     for(let j=0;j<17;j++){
       const x=(j-8)*11.5*(.5+.74*glide),y=sin(j*.6+t*6)*10;
       glow(x,y,26,mid,.38,19);glow(x,y-4,8,hi,.46,11);
       if(j%2===0&&p.ref!==3)arc(x,y,16,11,1.6,hi,.72,Math.PI+progress,TAU+progress)
     }
   }else if(form==='slash'||form==='arc'||form==='ray'||form==='shaft'){
     for(let i=0;i<3;i++){
       const j=rotation+progress*4+i*.19;
       if(form==='ray'||form==='shaft'){
         const x=10*(i-1);beam(x,0,x+(i-1)*11,-85*turn,4-i,mid,.64);
         glow(x,0,13,hi,.47,94)
       }else{
         arc(0,0,59-6*i,39-6*i,5-i*1.6,i?mid:hi,.92,j,j+1.83,-.74);
         glow(cos(j)*45,sin(j)*43,13,mid,.66)
       }
     }
   }else{
     const nova=form==='nova',r=radius*glide*(nova?2.82:1.3);
     for(let j=0;j<12;j++){
       const theta=j*TAU/12+t*.25;
       shard(cos(theta)*r*.55,sin(theta)*r*.55,r*.51,j%2?2:6,theta,hi,.55);
     }
     arc(0,0,r,r*.86,6,mid,.65);arc(0,0,r*.92,r*.79,2,hi,.74);
     if(form==='shrine'||form==='sun')glow(0,-40,28,hi,.64,128)
   }
   // Interpolate adjacent matte frames at the current compositor time.
   // The shape and motion belong to the source, anchoring belongs to this match.
   if(plate)drawMatte(g,p,plate,t,opacity);
   lightPass(g,p,t,radius,a*(groundRing?.22:plate?.31:.94),turn);
   const n=stage==='summon'?9:22;
   for(let i=0;i<n;i++){
     if(i%2&&detail<=0)continue;
     const phi=(i*2.39996+rotation),q=random(seed+i),u=clamp((t-.28*q)/.72);
     if(u<=0||u>=1)continue;
     const distance=radius*(.61+q*1.13)*ease(u);
     const x=cos(phi)*distance+dx*u,y=sin(phi)*distance*.72+(u*u*42-u*31)*turn+dy*u;
     const v=intensity*pulse(u,.08,.69)*(i%2?detail:1);
     if(i%3===0)glow(x,y,5+q*5,mid,.89*v);
     shard(x,y,(1.4+q*3.61)*(1-u*.55),.6+q,phi+u*2.91,i%5===0?p.hue:hi,v);
   }
   glow(dx*.29,dy*.29,radius*.52,hi,(groundRing?.11:.54)*intensity*(1-progress));
   g.restore();
 }
 // Extra trails use the same time origin as the glow envelope. Sampled
 // screen-space movement bends the curve but never moves its endpoints.
 function flight(g,p,src,dst,h,t,i=0,alpha=1){
   if(t<=0||t>=1)return;
   const [dark,tint,light]=p.color;
   const axis=Math.atan2(dst.y-src.y,dst.x-src.x),s=h/393,dist=Math.hypot(dst.x-src.x,dst.y-src.y);
   const bend=clamp(dist/(h*.38))*((p.path[10]-p.path[1])*.42+17*((p.seed+i)%2?-1:1));
   const x=u=>dist*u,y=u=>s*bend*sin(u*Math.PI);
   g.save();g.translate(src.x,src.y);g.rotate(axis);g.globalCompositeOperation='lighter';
   const head=clamp(t*1.27)**1.37,opacity=pulse(t,.14,.38)*alpha;
   const laser=/^(storm|sky|ray|shaft|slash)$/.test(p.form);
   if(laser){
     g.beginPath();g.moveTo(0,0);
     const storm=p.form==='sky'||p.form==='storm';
     for(let k=1;k<=14;k++){
       const u=head*k/14;
       const kink=storm?sin(u*Math.PI)*(random(p.seed+Math.floor(t*16)*13+k)-.5)*23:0;
       g.lineTo(x(u),y(u)+s*kink);
     }
     for(let j=0;j<3;j++){
       g.lineWidth=[10,3.7,.98][j]*s;g.strokeStyle=[dark,tint,light][j];
       g.globalAlpha=[.35,.66,.95][j]*opacity;
       g.stroke();
     }
   }
   for(let j=13;j>=0;j--){
     const u=Math.max(0,head-j*.026),r=(j===0?14:10-j*.57)*s*(laser?.71:1);
     g.globalAlpha=opacity*(1-j/14);
     const px=x(u),py=y(u)+s*(j===0?0:sin(j*4+20*t)*j*.29);
     g.drawImage(stamp(j<2?light:tint),px-r*1.54,py-r,3.08*r,2*r)
   }
   g.restore()
 }
 // One shared transparent plane handles overlapping arrivals, equipment,
 // deathrattles and triggers. Foreground animations have a bounded lifetime.
 let active;
 function end(){
   if(!active)return;
   const {canvas,request,veil}=active;
   veil?.remove();
   cancelAnimationFrame(request);canvas.remove();canvas.width=canvas.height=1;active=null;
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)end()});
 window.addEventListener('pagehide',end);
 // Grow the transparent surface once per batch, in device pixels. Adjacent
 // summons share the same backing store, while a lone impact no longer needs
 // a full-screen clear/upload. Leave the drawing API in board coordinates.
 function fit(surface){
   const {canvas,g,left,top,right,bottom,ratio}=surface;
   const width=Math.max(1,right-left),height=Math.max(1,bottom-top);
   if(canvas.width!==width)canvas.width=width;
   if(canvas.height!==height)canvas.height=height;
   Object.assign(canvas.style,{left:left/ratio+'px',top:top/ratio+'px',
     width:width/ratio+'px',height:height/ratio+'px'});
   g.setTransform(ratio,0,0,ratio,-left,-top);
   surface.resize=false
 }
 function tick(now){
   if(!active)return;
   const {g,canvas,s,w,h,queue}=active;
   if(!canvas.isConnected||s!==run?.s||!data.opt.motion||document.hidden)return end();
   for(let i=queue.length-1;i>=0;i--)if(now>=queue[i].until)queue.splice(i,1);
   if(!queue.length)return end();
   // A stalled frame never discards a hit, matte or trail. Fade alternate
   // background sparks only when the compositor is repeatedly behind.
   const cost=now-(active.last??now);
   const eco=shell.classList.contains('eco');
   if(eco&&active.last&&cost<31){active.request=requestAnimationFrame(tick);return}
   active.last=now;
   active.pressure=Math.max(0,Math.min(6,active.pressure+(cost>(eco?42:25)?1:-.5)));
   active.detail=clamp(active.detail+(active.pressure>=3?-.18:.08));
   if(active.resize)fit(active);
   if(active.painted)g.clearRect(0,0,w,h);
   active.painted=false;
   let opacity=0;
   const detail=Math.min(active.detail,eco?.58:1,queue.length>5?.32:queue.length>2?.73:1);
   // One leading scene at a time; retain the other actors' personal hit
   // flashes. A settling tail gives way smoothly when the next play begins.
   let lead,top=0;
   for(const item of queue){
     if(!item.priority||now<item.start)continue;
     const score=item.priority*Math.max(.1,1-(now-item.start)/item.ms);
     if(score>top){lead=item;top=score}
   }
   for(const item of queue){
     const u=(now-item.start)/item.ms;
     if(u>0&&u<1){
       if(item.exposure)opacity=Math.max(opacity,item.exposure(u));
       const dose=item===lead||!item.priority?1:queue.length>3?0:.16;
       item.dose=lerp(item.dose??dose,dose,Math.min(1,cost/96));
       item.paint(g,h,u,detail,item.dose);active.painted=true
     }
   }
   if(opacity>.002&&!active.veil){
     active.veil=document.createElement('div');active.veil.className='stageVeil';
     active.veil.setAttribute('aria-hidden','true');canvas.before(active.veil)
   }
   if(active.veil){
     if(opacity>.002)active.veil.style.opacity=opacity.toFixed(3);
     else{active.veil.remove();active.veil=null}
   }
   active.request=requestAnimationFrame(tick)
 }
 function layer(k,p,ms,delay,paint,src,dst,radius,exposure,priority=0){
   if(!p||document.hidden||!data.opt.motion)return;
   if(active&&(active.s!==k.s||!active.canvas.isConnected))end();
   if(!active){
     const w=k.width||shell.clientWidth,h=k.height||shell.clientHeight;if(!w||!h)return;
     const canvas=document.createElement('canvas'),g=canvas.getContext('2d');if(!g)return;
     const eco=shell.classList.contains('eco');
     const ratio=Math.min(devicePixelRatio||1,eco?1.2:k.speed<.6?1.3:touchBridge?1.65:1.85,
       Math.sqrt((touchBridge?920000:1250000)/(w*h)));
     canvas.className='captureLayer';canvas.setAttribute('aria-hidden','true');
     active={canvas,g,queue:[],s:k.s,w,h,ratio,detail:1,pressure:0,request:requestAnimationFrame(tick),
       left:Infinity,top:Infinity,right:0,bottom:0};
     fx.append(canvas)
   }
   if(active.queue.length>=14){
     // Prefer a new public action over the fading tail of an earlier one.
     const now=performance.now();
     let old=active.queue.findIndex(v=>v.start+v.ms*.55<now);
     if(old<0)old=active.queue.findIndex(v=>v.priority<=priority);
     if(old<0)return;
     active.queue.splice(old,1);
   }
   const {w,h,ratio}=active,r=radius*h/393;
   const left=src?Math.max(0,Math.min(src.x,dst.x)-r):0;
   const top=src?Math.max(0,Math.min(src.y,dst.y)-r):0;
   const right=src?Math.min(w,Math.max(src.x,dst.x)+r):w;
   const bottom=src?Math.min(h,Math.max(src.y,dst.y)+r):h;
   active.left=Math.min(active.left,Math.floor(left*ratio));
   active.top=Math.min(active.top,Math.floor(top*ratio));
   active.right=Math.max(active.right,Math.ceil(right*ratio));
   active.bottom=Math.max(active.bottom,Math.ceil(bottom*ratio));
   active.resize=true;
   const start=(document.timeline.currentTime??performance.now())+delay;
   active.queue.push({start,until:start+ms,ms,paint,exposure,priority});
 }
 function mark(k,p,point,stage,{delay=0,ms=p?.length*k.speed,scale=1,power=1,side=k.n}={}){
   if(!p||!point)return;
   if(['enter','spell','ability','summon'].includes(stage))load(p);
   const card=E.byCode(p.code);
   const local=StageFields.get(p.code)?.local||StageIntent.quiet(card)||
     k.a?.type==='skill'||k.a?.type==='blood'||card?.type==='unit'&&stage!=='enter';
   if(local&&!k.hidden&&!k.preview&&(stage!=='attack'||StageIntent.quiet(card))){
     return CardStage.start(k,p.code,point,{d:ms,hit:ms*.38,s:p.seed},{side,delay,scale,power,secondary:true,
       batch:{local:StageIntent.local(StageIntent.role(card,StageFields.get(p.code)))}})
   }
   const scene=!k.hidden&&!k.preview&&['enter','summon','death','equip','location','ability','end','start','react','trigger','change','magnet','spell'].includes(stage);
   const w=k.width||shell.clientWidth;
   layer(k,p,ms,delay,(g,h,t,detail,dose=1)=>{
     if(scene){
       const view={x:point.x*852/w-426,y:point.y*393/h-196.5};
       g.save();g.translate(w/2,h/2);g.scale(w/852,h/393);
       StagePanorama.paint(g,{d:ms,s:p.seed},p.code,t*ms,ms*.39,side,detail,power*dose,'trigger',view);
       g.restore()
     }
     paint(g,p,point,h,t,scene?scale*1.28:scale,power,stage,side,detail)
   },scene?null:point,point,lightData(p).extent*scale,undefined,scene?1:0)
 }
 function ray(k,p,from,to,ms,delay=0,i=0){
   if(p&&from&&to)layer(k,p,ms,delay,(g,h,t)=>flight(g,p,from,to,h,t,i),
     from,to,54+Math.abs(p.path[10]-p.path[1])*.42)
 }
 // Only public events select an effect. The actor snapshot survives
 // removal of the attacker, a spent location or a sacrificed minion.
 function before(a,s){
   const actors=new Map();
   for(const player of s.p)for(const v of player.board)if(!v.silenced&&!v.dormant)actors.set(v.uid,v.id);
   const ch=a.type==='choose'?s.choice:null;
   const choice=ch?.side===0?ch:null;
   // The rewind button and local effect branches can be inspected. A normal
   // Discover result, including an opposing choice, stays in the hand.
   const selected=choice&&!choice.unitPage&&!choice.xAssembly&&!choice.xGod&&['buff','rewind'].includes(choice.mode)?choice.ids?.[a.index]:null;
   // A public Druid branch is visible on resolution. Never read a rival
   // Discover offer, a target-page card or an uncommitted Titan selection.
   const branch=ch&&(ch.castBranch||ch.xChoice==='fork')?ch.ids[a.index]:null;
   const sun=ch?.xChoice==='sun',hand=s.p[0].hand?.slice();
   const quick=a.type==='play'&&s.p[s.active].follow?.some(x=>x.slot===a.index&&x.kind.quick===s.turn&&E.sameCard(x.id,s.p[s.active].hand[a.index]));
   return {actors,quick,selected,branch,sun,hand,treasure:!!ch?.treasure,rewinding:ch?.mode==='rewind'&&a.index===1};
 }
 function arrival(k,el,dst,primary,delay,ms){
   const uid=+el.dataset.uid;
   const summon=primary?null:k.events.find(e=>e.type==='summon'&&e.target===uid);
   const id=primary?k.c?.id:summon?.id||E.entity(k.s,uid)?.id;
   // A Rewind minion actually hits the board during the choice action.
   const delayedPlay=summon&&k.a.type==='choose'&&k.events.some(e=>e.type==='play'&&!k.counteredPlays?.has(e)&&e.side===summon.side&&E.sameCard(e.id,id));
   const face=C(id);
   const arrivalId=face?.code==='VAC_449'&&face.payload===6?E.byCode('VAC_449t7').id:id;
   const staged=CardStage.arrive(k,arrivalId,dst,!!(primary||delayedPlay),primary?k.n:summon?.side,delay);
   if(staged)return staged;
   const p=lookup(id,primary||delayedPlay?bits.enter|bits.cry|bits.location|bits.combo|bits.magnet|bits.change|bits.react|bits.summon|bits.ability:bits.summon|bits.enter|bits.react);
   if(!p)return {ms};
   const big=primary&&!!p.sheet;
   const duration=primary||delayedPlay?Math.max(ms,p.length*k.speed):ms;
   const start=delay+duration*(primary?(big?.19:.30):0);
   const length=primary?duration*(big?.85:.78):ms*.98;
   const side=primary?k.n:summon?.side;
   mark(k,p,dst,primary?'enter':'summon',{delay:start,ms:length,side,scale:primary||delayedPlay?1:.64,power:primary||delayedPlay?.99:.71});
   return {ms:duration,p,big};
 }
 // A pair of open arcs follows the portrait's shoulders. Drive the turn
 // from the same landing time as the shadow and keep the centre readable.
 // The arcs finish during the existing release, without adding a wait.
 function battlecryLanding(k,dst,start,landing,finish){
   const c=k.c;
   if(!k.cryReady || (c.rarity!==2 && c.rarity!==3))return false;
   const legendary=c.rarity===3;
   const tint=legendary?'#ff9225':'#a454ff',lit=legendary?'#fff1a4':'#f3cbff';
   const begin=lerp(start,landing,.24),rise=landing-begin,settle=finish-landing;
   const ms=rise+settle*1.36,scale=dst.h/78;
   const glow=stamp(tint);
   layer(k,c,ms,begin,(g,h,t,detail)=>{
     const elapsed=t*ms,u=clamp(elapsed/rise),v=clamp((elapsed-rise)/(settle*1.36));
     const lift=1-u*u,release=ease(v),a=ease(u)*((1-v)**2);
     const rx=30+11*lift+release*(legendary?22:14),ry=40+10*lift+release*9;
     const turn=-.84*lift+.96*release,arc=(legendary?1.07:.81)*(.58+.42*u)*(1-.66*v);
     g.save();g.translate(dst.x,dst.y-dst.h*.19*lift);g.scale(scale,scale);
     g.globalCompositeOperation='lighter';g.lineCap='round';
     for(const side of [0,Math.PI]){
       const theta=turn+side;
       g.beginPath();g.ellipse(0,0,rx,ry,0,theta-arc,theta+arc);
       g.globalAlpha=.48*a;g.lineWidth=4;g.strokeStyle=tint;g.stroke();
       g.globalAlpha=.94*a;g.lineWidth=1.35;g.strokeStyle=lit;g.stroke();
       const x=rx*cos(theta+arc),y=ry*sin(theta+arc);
       g.drawImage(glow,x-16,y-16,32,32);
     }
     // Preserve the main contour under frame pressure. Only the smaller
     // streaks fade when the compositor is already missing frames.
     for(let j=0;j<(legendary?10:6);j++){
       const q=j*2.4,spin=q+.34*turn,d=release*(9+j%3*4);
       const x=(rx+d)*cos(spin),y=(ry+d)*sin(spin)-14*v;
       g.globalAlpha=a*(j%2?detail:1);
       g.strokeStyle=j%3?lit:tint;g.lineWidth=j%3?1.3:2.1;
       g.beginPath();g.moveTo(x,y);g.lineTo(x+sin(spin)*(2+7*lift),y-cos(spin)*(2+7*lift));g.stroke();
     }
     g.restore();
   },dst,dst,Math.ceil(dst.h*393/(k.height||shell.clientHeight)*1.1));
   return true
 }
 function cry(k,dst,targets){
   const benefit=k.events.some(e=>['buff','heal','armor'].includes(e.type));
   if(benefit&&!k.events.some(e=>e.type==='damage'))return false;
   const p=lookup(k.c?.id,bits.cry|bits.combo);
   if(!p)return false;
   const ms=211*k.speed;
   let i=0;
   for(const to of targets){
     ray(k,p,dst,to,ms,15*i*k.speed,i);
     mark(k,p,to,'cry',{ms:266*k.speed,delay:ms*.66,scale:.39,power:.68});i++
   }
   if(!targets.size){
     const gain=k.events.some(e=>e.type==='gain'||e.type==='draw');
     const hand=gain&&locate($(k.n?'.backs':'.bottomhand .handcard:last-child .handStock'));
     if(hand)ray(k,p,dst,hand,303*k.speed,0);
   }
   return true
 }
 function event(k,id,stage,point,opts){
   const channel={change:'change',death:'death',equip:'main',location:'trigger',ability:'trigger',react:'trigger',magnet:'main'}[stage];
   if(channel&&CardStage.event(k,id,channel,point,opts))return;
   mark(k,lookup(id,bits[stage]),point,stage,opts)
 }
 function attack(k,evt,to){
   const code=k.beforeFX.actors.get(evt.from)||k.weapon?.id;
   const c=C(code),face=c?.code||c?.faceCode;
   if(face&&StageScore.cue(face,'attack')&&CardStage.event(k,face,'attack',to,{side:k.n}))return;
   const p=lookup(code,bits.attack|bits.react|(evt.from<2?bits.ability:0));if(!p||!to)return;
   mark(k,p,to,'attack',{ms:321*k.speed,scale:.67,power:.69})
 }
 function bank(k,dest){
   const p=lookup(k.c?.id,k.a.type==='forge'?bits.forge:bits.trade);
   if(!k.hidden&&p)mark(k,p,dest,'bank',{ms:377*k.speed,scale:.95,power:.96});
 }
 // Hand changes have no board UID. Compare only the viewer's surviving
 // physical slots, preserving identity when two cards share the same face.
 function handChanges(k){
   const before=k.beforeFX.hand,slots=k.hands?.[0]?.();
   if(!before||!slots)return;
   const own=k.s.p[0];
   let fan;
   const seen=new Set();
   for(const [i,slot] of slots.entries()){
     if(!Number.isInteger(slot)||before[slot]===own.hand[i])continue;
     const old=C(before[slot]),next=C(own.hand[i]);
     if(!old||!next)continue;
     const tag=own.follow?.find(x=>x.slot===i&&(x.kind?.fortune||x.kind?.xMirage));
     const full=p=>p&&!!(p&(p-1));
     const code=old.code==='VAC_449'&&next.code===old.code&&!full(old.payload)&&full(next.payload)?'VAC_449':
       tag?.kind?.fortune?'VAC_420t':tag?.kind?.xMirage?'WW_337t':null;
     if(!code||seen.has(code))continue;
     fan??=$$('.battle .handcard');
     const el=fan.find(el=>el.dataset.a?.split(':')[1]===String(slot));
     const pt=el&&locate(el);
     if(!pt)continue;
     seen.add(code);
     CardStage.event(k,code,code==='VAC_449'?'change':'trigger',
       {x:pt.x,y:Math.min(pt.y,k.height*.91)},{side:0,batch:{local:'hand'}})
   }
 }
 function branchEffect(k,center){
   const {n,events,at,beforeFX:{branch,selected,sun}}=k;
   const choice=C(branch??selected),code=sun?'ONY_018t2':choice?.code||choice?.faceCode;
   if(!code)return false;
   const hit=events.find(e=>['damage','shield','buff','heal'].includes(e.type)&&at(e.target));
   // Solar Heart has a separate targeting page. The first click merely
   // opens it. A blocked summon must not create a phantom landing.
   if(code==='ONY_018t2'&&!sun)return true;
   const gate=events.find(e=>e.type==='summon'&&e.side===n);
   const portal=code==='EX1_160a'||code==='TTN_940a';
   const channel=StageScore.cue(code,'choice')?'choice':
     ['EX1_154a','EX1_154b','TTN_940a'].includes(code)?'main':
     ['WORK_027t2','TIME_619t4','ONY_018t2'].includes(code)?'trigger':null;
   if(!channel)return false;
   if(portal&&!gate||sun&&!hit)return true;
   const beam=hit&&['damage','shield'].includes(hit.type);
   const ally=portal&&k.positions[n].find(uid=>at(uid));
   const pt=at(hit?.target) || (portal&&at(ally)) || at(n) || center;
   k.choiceEffect=code;
   CardStage.event(k,code,channel,pt,{side:n,scale:.94,batch:beam?{direct:true}:{local:portal?'portal':'buff'}});
   return true
 }
 const gifts={2:'EDR_100t3',4:'EDR_100t6',5:'EDR_100t13',8:'EDR_100t7',9:'EDR_100t5'};
 function triggers(k){
   const {a,n,c,events,at,speed,beforeFX:{actors,selected,rewinding}}=k;
   let hold=0;
   const center={x:(k.width||shell.clientWidth)*.5,y:(k.height||shell.clientHeight)*.5};
   if(!k.hidden&&!k.preview){
     // Legacy effects can have only a faceCode. Use their resolved public
     // play if the active spell director did not find a profile for it.
     if(a.type==='play'&&!k.countered&&!k.deferredPlay&&c?.type==='spell'&&!c.code&&c.faceCode&&
        StageScore.cue(c.faceCode)&&!CardStage.get(k,c)?.score){
       const dst=events.find(e=>e.target!=null&&['damage','heal','buff'].includes(e.type));
       const pts=events.some(e=>e.type==='summon'&&e.side===n);
       CardStage.event(k,c.faceCode,'main',at(dst?.target)||(pts?{x:center.x,y:center.y*(n?.76:1.24)}:at(n)),
         {side:n,batch:dst?.type==='damage'?{direct:true}:{local:pts?'portal':'gain'}})
     }
     handChanges(k);
     // The public deck reel consumes the original draw/cast entries before
     // this pass. Restrict its afterglow to a real hit or a successful drop.
     const drawn=new Set();
     for(const item of k.deckFX?.items||[]){
       const e=item.cast;
       if(!e?.id||!e.effectCount)continue;
       const face=C(e.id),code=face?.code||face?.faceCode;
       if(!code||drawn.has(code)||!/^TTN_450t[23]?$|^VAC_933t$/.test(code))continue;
       const target=item.hits?.find(v=>v.type==='damage')?.target;
       if(code!=='VAC_933t'&&target==null)continue;
       const pt=at(target)||{x:center.x,y:center.y*(e.side?.76:1.24)};
       CardStage.event(k,code,'main',pt,{side:e.side,batch:{local:target==null?'portal':'hit'}});
       drawn.add(code)
     }
     for(const e of k.s?.events||[]){
       if(e.autoCast&&e.id&&!k.counteredPlays?.has(e)&&['TIME_009t1','TIME_009t2'].includes(C(e.id)?.code))
         CardStage.event(k,e.id,'trigger',at(e.side),{side:e.side,batch:{local:'vow'}})
       // The shared pass filters out common/rare gains. Their actual
       // Dark Gifts are still visible to the player receiving the card.
       if(a.type==='choose'&&e.type==='gain'&&!e.side&&e.id){
         const gift=gifts[C(e.id)?.darkGift];
         if(gift){
           k.choiceEffect=gift;
           CardStage.event(k,gift,'choice',{x:center.x,y:center.y*1.76},{side:0,batch:{local:'gain'}})
         }
       }
     }
     const uid=a.type==='attack'?a.from:a.type==='location'?a.uid:null;
     if(uid!=null&&actors.has(uid)){
       const prev=C(actors.get(uid)),next=C(E.entity(k.s,uid)?.id);
       if(prev?.code==='VAC_923'&&next?.faceCode==='VAC_923t'||prev?.faceCode==='VAC_923t'&&next?.code==='VAC_923')
         CardStage.event(k,'VAC_923','change',at(uid),{side:n})
     }
   }
   if(rewinding&&!k.hidden&&!k.preview&&StageScore.cue('TIME_000tb','trigger')){
     CardStage.event(k,'TIME_000tb','trigger',center,{side:n});
     hold=460*speed
   }else if(rewinding&&!k.hidden&&!k.preview){
     const p=ids.get('TIME_000tb')[0];
     const ms=613*speed;
     layer(k,p,ms,0,(g,h,t)=>{
       paint(g,p,center,h,t,1.34,.97,'ability');
       // Diagonal bronze sand curtains sweep from right to left.
       g.save();g.globalCompositeOperation='lighter';
       for(let j=0;j<14;j++){
         const x=center.x+h*(1.91-4.09*t+random(j)*.75),y=center.y;
         g.globalAlpha=pulse(t)*.27;g.translate(x,y);g.rotate(.56);
         g.drawImage(stamp(j%4?'#ff9915':'#ffd689'),-h*.33,-h*1.45,h*.66,h*2.9);
         g.rotate(-.56);g.translate(-x,-y);
       }
       g.restore()
     });
     hold=ms*.77;
   }else if(!k.hidden&&!k.preview&&branchEffect(k,center)){
     hold=218*speed;
   }else if(selected!=null&&!events.some(e=>e.type==='ability')&&!StageSupport.choice(k,selected)){
     const p=lookup(selected,bits.ability|bits.summon);
     if(p){
       mark(k,p,at(n)||center,'ability',{ms:427*speed,scale:.94});
       hold=247*speed
     }
   }
   if(!k.countered&&!k.deferredPlay&&c?.magnetic&&a.type==='play'&&!events.some(e=>e.type==='summon'&&E.sameCard(e.id,c.id))){
     const point=at(k.positions[n][a.pos])||at(a.target);
     event(k,c.id,'magnet',point,{ms:398*speed,scale:.92});
   }
   if(a.type==='end'){
     for(const [uid,id] of actors){
       const side=k.positions[n].includes(uid)?n:1-n;
       if(side!==n&&C(id)?.code?.replace(/^CORE_/,'')==='NEW1_021'&&
          events.some(e=>e.type==='turn'&&e.side===side)&&events.some(e=>e.type==='death'&&e.target===uid)){
         CardStage.event(k,id,'trigger',at(uid),{side});continue
       }
       event(k,id,side===n?'end':'start',at(uid),{ms:398*speed,scale:.89,side})
     }
   }
   if(!n&&!k.countered&&!k.deferredPlay&&c&&k.s.choice?.side===0){
     CardStage.event(k,c,'choice',center,{power:.48,scale:.85});
   }
   const treasure=k.beforeFX.treasure&&!k.s.choice?.treasure;
   if(!events.some(e=>e.type==='deckIn')&&(treasure||!k.countered&&!k.deferredPlay&&c&&events.some(e=>e.type==='shuffle'&&e.side===n))){
     const pile=locate($('.h'+n+' .pile'));
     if(pile)CardStage.event(k,treasure?'VAC_702':c,'shuffle',pile,{power:.73,scale:.62})
   }
   if(a.type==='location')event(k,actors.get(a.uid),'location',at(a.uid),{side:n,ms:480*speed});
   const reacted=new Set(),handCues=new Set();
   const primary=a.type==='play'&&events.find(e=>e.side===n&&(e.type==='play'||e.type==='secret'));
   let i=0,chain=0;
   for(const e of events){
     // A real hit or restoration from a board unit can be its only trigger
     // event. A regular attack and its counter-hit are not a triggered spell.
     if(e.responders&&!k.counteredPlays?.has(e))for(const uid of e.responders){
       if(reacted.has(uid))continue;
       if(CardStage.react(k,actors.get(uid),at(uid),{side:e.side,delay:Math.min(3,reacted.size)*104}))reacted.add(uid)
     }
     const fromUid=e.from??e.effectUid;
     const actor=fromUid>=2&&(actors.get(fromUid)||events.find(r=>r.type==='summon'&&r.target===fromUid)?.id);
     if(actor&&['damage','shield','heal','buff'].includes(e.type)&&
        !k.volley?.held.has(e)&&!reacted.has(fromUid)&&
        !(a.type==='attack'&&(a.from===fromUid&&a.target===e.target||a.target===fromUid&&a.from===e.target))){
       const owner=k.positions[n].includes(fromUid)?n:k.positions[1-n].includes(fromUid)?1-n:n;
       const mode=StageIntent.typeOf(e);
       if(CardStage.react(k,actor,at(e.target)||at(fromUid),{side:owner,delay:Math.min(3,reacted.size)*75,
          batch:{local:StageIntent.local(mode)}}))reacted.add(fromUid)
     }
     if(e.type==='ability'){
       if(C(actors.get(e.from))?.code==='TTN_075'&&C(e.id)?.code?.startsWith('TTN_075t')){
         CardStage.event(k,actors.get(e.from),'trigger',at(e.from),{side:e.side,scale:.72});
         reacted.add(e.from)
       }
       if(CardStage.event(k,e.id,'trigger',at(e.target)||at(e.from)||at(e.side),{side:e.side,scale:.81}))continue;
       const p=lookup(e.id,bits.ability|bits.spell)||lookup(actors.get(e.from),bits.ability);
       if(!p)continue;
       const from=at(e.from)||at(e.side),to=at(e.target);
       hold=Math.max(hold,(p.sheet?672:407)*speed);
       const delay=Math.min(3,i++)*73*speed;
       if(to&&from&&from!==to)ray(k,p,from,to,303*speed,delay);
       mark(k,p,to||from,'ability',{delay:delay+(to?130*speed:0),side:e.side,scale:to?.86:1,power:.89,ms:Math.min(772,p.length)*speed});
     }else if(e.type==='reveal'&&(C(e.id)?.secret||e.countered)){
       // The previously hidden effect may now be shown at the defending hero.
       const publicAction={...k,hidden:false};
       const atReveal=at(e.target)||at(e.side);
       if(!CardStage.event(publicAction,e.id,'trigger',atReveal,{side:e.side,scale:.95})&&C(e.id)?.secret)
         CardStage.event(publicAction,e.id,'main',atReveal,{side:e.side,scale:.93});
     }else if(e.type==='quest'&&C(e.id)?.code==='VAC_464'){
       if(e.value===0||e.value===3)CardStage.event(k,'VAC_464t',e.value?'trigger':'main',
         at(e.side),{side:e.side,batch:{local:'vow'}})
     }else if(e.type==='awaken'){
       event(k,e.id,'ability',at(e.target),{ms:434*speed,side:e.side})
     }else if(e.type==='armor'&&k.s.p[e.side]?.xOdyn){
       CardStage.event(k,'TTN_811','main',at(e.side),{side:e.side,batch:{local:'armor'}})
     }else if(e.type==='reborn'&&e.target<2&&C(e.id)?.code==='TIME_618'){
       event(k,E.byCode('TIME_618t')?.id,'death',at(e.target),{ms:592*speed,side:e.side})
     }else if(e.type==='draw'&&e.cast){
       if(CardStage.event(k,e.id,'trigger',at(e.side),{side:e.side,scale:.77})||
          CardStage.event(k,e.id,'main',at(e.side),{side:e.side,scale:.77}))continue;
       const p=lookup(e.id,bits.spell|bits.summon);
       if(p)mark(k,p,at(e.side),'spell',{ms:522*speed,side:e.side,scale:.91})
     }else if(e.type==='gain'&&!e.side&&e.id&&!k.volley?.held.has(e)){
       const offered=C(e.id),token=offered?.code||offered?.faceCode;
       if(['VAC_525t1','VAC_420t','WW_337t'].includes(token)){
         if(handCues.has(token))continue;
         handCues.add(token);
         const pt={x:center.x,y:center.y*1.76};
         CardStage.event(k,token,'trigger',pt,{side:0,batch:{local:'gain'}});continue
       }
       if(k.countered&&e.id===c?.id||k.choiceEffect||StageFields.get(c?.code)?.local)continue;
       const p=lookup(e.id,bits.react|bits.ability);
       if(p)mark(k,p,at(0),'trigger',{ms:386*speed,scale:.69,power:.83})
     }else if(['play','cast','autocast','plague','trigger','effect','castOnDraw','spell'].includes(e.type)&&e.id&&e!==primary&&!C(e.id)?.secret){
       if(k.counteredPlays?.has(e)||k.choiceEffect&&C(e.id)?.code===k.choiceEffect)continue;
       if(e.type==='play'&&events.some(other=>other.type==='summon'&&other.side===e.side&&E.sameCard(other.id,e.id)))continue;
       const opts={side:e.side,scale:.91,delay:Math.min(chain++,6)*93};
       const pt=at(e.target)||at(e.from)||at(e.side);
       if(e.type==='trigger'?CardStage.react(k,e.id,pt,opts):CardStage.event(k,e.id,'main',pt,opts))continue;
       const p=lookup(e.id,bits.spell|bits.react|bits.ability);
       if(p)mark(k,p,at(e.target)||at(e.side),'trigger',{ms:422*speed,scale:.81,power:.86,side:e.side});
     }
   }
   return hold
 }
 // Spells keep the shared painter, impact callbacks, and glow buffers from
 // Sorcery. Their light curve, delay and projectile route use the film data.
 function cast(k,scene){
   const p=lookup(k.c?.id,bits.spell|bits.ability|bits.summon|bits.react);
   if(!p||k.hidden||k.c.secret)return false;
   const {g,h,add,cue,hits,arrival,summoned,hero,hand,pile,zone,center,portal,contactFX}=scene;
   const {form}=p,n=k.n,anchor=k.to||k.at(hits[0]?.target);
   const rows=new Set(hits.filter(e=>e.target>=2).map(e=>e.side));
   const reflected=hits.filter(e=>['damage','heal','buff','armor','shield','freeze','death'].includes(e.type));
   const harmed=hits.filter(e=>['damage','death','shield'].includes(e.type));
   const targets=[...new Set(harmed.map(e=>e.target))];
   const wide=/所有|全场|全部|每个/.test(k.c.text||'')||form==='nova'||form==='tide'&&p.ref===3;
   const splash=wide||targets.length>1;
   const handTarget=k.events.some(e=>e.type==='draw'||e.type==='gain');
   const deckTarget=k.events.some(e=>e.type==='shuffle')&&!k.events.some(e=>e.type==='deckIn');
   const primary=anchor||(summoned.length?arrival(summoned[0]):handTarget?hand:deckTarget?pile:hero);
   const root=p.ref===3?zone(1-n):form==='nova'?center:wide&&rows.size===1?zone([...rows][0]):splash?center:primary;
   const origin=hero||k.from;
   const ms=p.sheet?Math.min(889,p.length):p.length;
   const impact=170+Math.floor(111*(1-p.energy)+47*p.reach);
   const beam=splash?null:root;
   const timed=!!p.sheet||form==='nova';
   // Resolve each actual hit once; repeated hits are paced independently.
   const schedules=new Map();
   let last=0;
   for(const e of hits){
     const count=schedules.get(e.target)||0;
     schedules.set(e.target,count+1);
     const when=impact+Math.min(4,count)*89+(splash?Math.min(114,last++*18):0);
     cue(when,[e]);
     if(!count&&k.at(e.target)&&reflected.includes(e))contactFX(k.at(e.target),when,[e],splash||!!p.sheet)
   }
   if(beam&&beam!==origin){
     add(26,(impact-26)*1.22,t=>flight(g,p,origin,beam,h,t));
   }else if(splash&&targets.length>1&&!timed){
     targets.slice(0,7).forEach((target,i)=>{
       const to=k.at(target);if(to)add(27+i*12,impact+17,t=>flight(g,p,origin,to,h,t,i,.72))
     })
   }
   const at=timed?15:Math.max(0,impact-ms*.32);
   add(at,ms,t=>paint(g,p,root,h,t,timed?1:wide?1.35:.87,.96,'spell',n));
   summoned.forEach((e,i)=>portal(e,Math.min(i,4)*53,summoned.length));
   return true;
 }
 return {layer,end,accent,lookup,extent:p=>p?lightData(p).extent:215,paint,before,selectReference,preload:id=>{EntranceVoice.preload(C(id));return load(lookup(id),true)},prepare,arrival,battlecryLanding,cry,attack,event,bank,triggers,cast};
})();
