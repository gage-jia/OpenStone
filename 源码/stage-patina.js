// Relief, ground contact and weathering. Alpha operations stay on a reusable
// transparent celsheet so one cast can never stain the board or another cast.
const StagePatina=(()=>{
 'use strict';
 const {min,max,sin,cos,abs,floor,PI,sqrt}=Math;
 const {smooth,sat,hash,fade,tau}=StageBrush;
 const rand=i=>hash(i)/4294967296;
 const clouds=new Map(),skins=new Map();
 let field,slab,pen,reclaim,lastPaint=0;
 function releaseWhenIdle(){
   reclaim=null;
   if(!slab)return;
   const delay=2350-(performance.now()-lastPaint);
   if(delay>0){reclaim=setTimeout(releaseWhenIdle,delay+40);return}
   slab.width=slab.height=1;slab=pen=null
 }
 function clear(){
   if(reclaim!=null)clearTimeout(reclaim);reclaim=null;
   for(const tile of [...clouds.values(),...skins.values(),slab])if(tile)tile.width=tile.height=1;
   clouds.clear();skins.clear();field=slab=pen=null
 }
 window.addEventListener('openstonepressure',clear);
 function tile(w,h){
   const el=document.createElement('canvas');el.width=w;el.height=h;
   return el
 }
 // A stationary five-octave density field. It only generates alpha masks,
 // never reads the main canvas. Two stamps moving at different depths make
 // the displaced material roll instead of pulsing uniformly.
 function noise(){
   if(field)return field;
   const n=128,values=Float32Array.from({length:4096},(_,i)=>rand(2741*i+13));
   const arr=new Float32Array(n*n);
   for(let s=32,a=.48;s>=2;s/=2,a*=.64){
     for(let j=0;j<n;j++){
       const y=j/s|0,b=smooth(j/s-y);
       for(let i=0;i<n;i++){
         const x=i/s|0,c=smooth(i/s-x),k=(y*63+x+s*179)&4095;
         arr[j*n+i]+=a*((1-b)*((1-c)*values[k]+c*values[(k+1)&4095])+b*((1-c)*values[(k+63)&4095]+c*values[(k+64)&4095]))
       }
     }
   }
   return field=arr
 }
 function cloud(color){
   if(clouds.has(color))return clouds.get(color);
   const n=128,c=tile(n,n),g=c.getContext('2d'),p=g.createImageData(n,n);
   const a=noise(),ink=parseInt(color.slice(1),16);
   for(let i=0;i<n*n;i++){
     const x=(i%128-63.5)/63,y=((i>>7)-63.5)/63,r=sqrt(x*x+y*y);
     const density=smooth((1-r)*1.32+(a[i]-.57)*2.85)*smooth((1-r)*3.2);
     const light=.3+.48*a[i]+.35*a[((i%128)<<7)+(127-(i>>7))];
     p.data[4*i]=(ink>>16)*light;p.data[4*i+1]=(ink>>8&255)*light;
     p.data[4*i+2]=(ink&255)*light;p.data[4*i+3]=density*250
   }
   g.putImageData(p,0,0);
   if(clouds.size>=24)clouds.delete(clouds.keys().next().value);
   clouds.set(color,c);return c
 }
 function mist(g,tint,x,y,w,h,angle,opacity){
   if(opacity<.008||w<.1||h<.1)return;
   g.save();g.translate(x,y);g.rotate(angle);g.globalAlpha*=sat(opacity);
   g.drawImage(cloud(tint),-w,-h,w*2,h*2);g.restore()
 }
 function pool(g,x,y,w,h,color,alpha,angle=0){
   if(alpha<.005||w<.3||h<.3)return;
   g.save();g.translate(x,y);g.rotate(angle);g.scale(w,h);g.globalAlpha*=sat(alpha);
   const r=g.createRadialGradient(0,0,0,0,0,1);
   r.addColorStop(0,color);r.addColorStop(.48,color+'87');r.addColorStop(1,color+'00');
   g.fillStyle=r;g.fillRect(-1,-1,2,2);g.restore()
 }
 const groups={
   chitin:'yogg cthun nzoth yshaarj heart orbits ossuary sludge mask portal tomb greenflame',
   metal:'airship anvil automaton axe blade bow camera cannon chain clockwork coin duel fangtrap guard hammer holster lance minecart needle pistols train workshop',
   frost:'glass frost prism reliquary vial breaker tide',
   hide:'banner banquet court crown grimoire explorer marin scroll palette roulette soup skillet',
   wild:'ysera seedfire eonar thorn cocoon sprout critters bananas wings dreamfire toadstool',
   ember:'alex dragon caldera candle fuse lantern phoenix rock punch gavel'
 };
 const group=new Map(Object.entries(groups).flatMap(([k,s])=>s.split(' ').map(x=>[x,k])));
 const pigments={
   chitin:['#210e2b','#5c416a','#c0928d'],metal:['#271a17','#695958','#c79965'],
   frost:['#0e2335','#326484','#9ab5c9'],hide:['#33141a','#844532','#c78749'],
   wild:['#15281c','#486631','#acc788'],ember:['#331618','#a73416','#d98438'],
   earth:['#221814','#745341','#c2996a']
 };
 // Metal picks up narrow scratches. The other surfaces carry pitted
 // shadows, broad brush marks and a warm key light above the left rim.
 function skin(mode){
   if(skins.has(mode))return skins.get(mode);
   const w=448,h=208,glass=mode==='frost',iron=mode==='metal',organic=mode==='chitin';
   const c=tile(w,h),g=c.getContext('2d'),p=g.createImageData(w,h),a=noise();
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const j=y*w+x,k=j*4;
     const fine=rand(j*19+537),m=a[((y&127)<<7)+(x&127)]-.54;
     const q=((x*3+(y>>2))&127)+(((y*3-(x>>3))&127)<<7);
     const hatch=rand((y+((x*.23)|0))*347+18);
     const v=(fine-.55)*.46+m*.76+(a[q]-.53)*.74+(iron?(hatch-.57)*.47:0);
     const key=v>.21;
     p.data[k]=key?(glass?179:233):organic?25:33;
     p.data[k+1]=key?203:organic?14:21;p.data[k+2]=key?(iron||glass?206:155):organic?37:24;
     p.data[k+3]=(glass?53:iron?111:94)*abs(v)+(!key&&fine<.025?44:0)
   }
   g.putImageData(p,0,0);skins.set(mode,c);return c
 }
 function grade(g,mode,u,seed,strong){
   const [dark]=pigments[mode];
   g.save();g.globalCompositeOperation='source-atop';
   const tilt=sin(seed)*42,pan=(u-.5)*64;
   const grad=g.createLinearGradient(-98+tilt+pan,-147,50+tilt+pan,127);
   grad.addColorStop(0,'#ffe0a11c');grad.addColorStop(.32,'#b4b1b604');
   grad.addColorStop(.64,dark+'25');grad.addColorStop(.88,dark+'67');grad.addColorStop(1,'#1d152250');
   g.fillStyle=grad;g.fillRect(-428,-199,856,398);
   g.globalAlpha=strong?.98:.68;
   g.drawImage(skin(mode),-428,-199,856,398);g.restore()
 }
 function material(g,mode,u,seed,detail,draw,strong){
   lastPaint=performance.now();
   if(reclaim==null)reclaim=setTimeout(releaseWhenIdle,2400);
   const tr=g.getTransform();
   const r=abs(tr.a)<.55?.5:abs(tr.a)<1.18?1:1.5;
   if(!slab||slab.width!==852*r){
     if(slab)slab.width=slab.height=1;
     slab=tile(852*r,Math.ceil(394*r));pen=slab.getContext('2d')
   }
   const h=slab.height;
   pen.setTransform(r,0,0,r,426*r,h*.5);pen.clearRect(-427,-200,854,400);
   pen.save();draw(pen);pen.restore();
   grade(pen,mode,u,seed,strong);
   g.drawImage(slab,-426,-197,852,394)
 }
// Prop-specific table lighting. Sparks follow a ballistic arc. Dust stays
 // close to the ground with a second slower eddy on the leeward side.
 function contact(g,mode,u,seed,detail,x,y,hard,weight=1){
   const [soil,haze,rim]=pigments[mode],f=(u-.397)/.55;
   if(f<=0||f>=1)return;
   const v=fade(f,0,.099,.38,1)*weight;
   const n=hard?14:7,amount=detail<.45?n>>1:n;
   const roll=j=>rand(seed+341*j);
   g.save();g.translate(x,y);g.globalAlpha*=v;
   pool(g,5,5,123+36*f,28,soil,.62);
   for(let k=0;k<(hard?5:3);k++){
     const d=k%2===1?1:-1,F=1-(1-f)**3;
     const r=roll(k),X=d*(16+F*(60+r*109)),Y=(r-.55)*32-14*f;
     mist(g,haze,X,Y,(24+r*50)*(1+f),12+22*f,.18*d*(.5-r),.32);
     mist(g,rim,X*.91,Y-7,25+38*f,5+12*f,.16*d,.17*(1-f))
   }
   for(let k=0;k<amount;k++){
     const q=roll(124+k),t=f*(1.17+.78*q),d=k%2?1:-1;
     if(t>=1)continue;
     const h=4*t*(1-t),X=d*(12+t*(47+146*roll(73+k))),Y=t*(q-.5)*70;
     const b=roll(87+k),size=(hard?4:1.9)*(.3+.9*b);
     g.save();g.translate(X,Y);g.globalAlpha*=sat((1-t)*4);
     g.fillStyle=soil+'73';g.beginPath();g.ellipse(4*h,2,size*1.45,size*.53,0,0,tau);g.fill();
     g.translate(0,-h*(11+b*(hard?95:35)));g.rotate(4*q+6*d*t);
     g.scale(size,size);g.fillStyle=soil;
     g.beginPath();g.moveTo(-1.2,0);g.lineTo(-.4,-.72);g.lineTo(.8,-.67);g.lineTo(1,.28);g.lineTo(-.22,.93);g.fill();
     g.fillStyle=rim;g.beginPath();g.moveTo(-1.2,0);g.lineTo(-.4,-.72);g.lineTo(.8,-.67);g.lineTo(.3,-.28);g.fill();
     g.restore()
   }
   g.restore()
 }
 function surround(g,t,dark,depth){
   if(depth<=.002)return;
   g.save();g.scale(1,.646);g.globalAlpha*=depth;
   const v=g.createRadialGradient(-22+18*t,0,28,4,2,441);
   v.addColorStop(0,dark+'18');v.addColorStop(.49,dark+'7a');v.addColorStop(.86,dark+'d4');v.addColorStop(1,dark);
   g.fillStyle=v;g.fillRect(-427,-310,854,620);g.restore()
 }
 function scene(g,score,u,detail,view,draw,omen){
   const {seed,play}=score,what=play?.scene;
   const mode=omen?.mode||group.get(what)||({124:'metal',130:'hide',21:'frost'})[score.art?.clip]||'earth';
   const [shade,haze]=pigments[mode],d=detail;
   const t=fade(u,.005,.24,.49,.84),anchor=smooth((u-.47)/.34);
   const hard=mode==='metal'||mode==='ember'||['slam','charge','crack'].includes(play?.move);
   const strength=omen?.67:play?.45:.37;
   // The camera stays fixed. Shadow and smoke yield to the real token
   // as the hand-authored silhouette gives way to its landing point.
   surround(g,u,omen?'#120d21':'#201727',strength*t);
   if(omen){
     omen.back(g,u,d,seed,view)
   }else{
     const ax=view.x*anchor,ay=view.y*anchor;
     const high=what==='dreamfire'||what==='airship'||what==='wings'||what==='phoenix'||what==='seedfire';
     const floor=high?69:89;
     const shadow=t*(what==='train'?.27:.7);
     pool(g,ax+12,ay+floor*(1-anchor),152-58*anchor,29,shade,shadow*.62,-.03);
     if(!high)pool(g,ax+3,ay+floor*(1-anchor),88-29*anchor,11,shade,shadow*.64);
     // Cast shadow through the ground haze instead of a perfect ellipse.
     for(let k=-1;k<=1;k+=2){
       const phase=rand(seed+k);
       mist(g,shade,k*(64+u*46),52+27*phase,151,35,k*.08,t*.4);
       mist(g,haze,k*(108+u*27),14+37*phase,139,71+.8*phase,k*(1.2*u-.78),t*.21)
     }
   }
   material(g,mode,u,seed,d,draw,!!play);
   if(omen)omen.front(g,u,d,seed,view);
   else contact(g,mode,u,seed,d,view.x,view.y+19,hard,play?1:.54)
 }
 return {scene,contact,surround,pool,mist,rand,clear}
})();
