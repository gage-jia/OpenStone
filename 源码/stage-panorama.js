// Board-space artwork. The camera covers the whole viewport; the landing
// position is a point in that space, not the origin of the frame.
const StagePanorama=(()=>{
 'use strict';
 const {abs,min,max,cos,sin,exp,sqrt,PI}=Math,tau=PI*2;
 const sat=x=>max(0,min(1,x)),smooth=x=>{x=sat(x);return x*x*(3-2*x)};
 const out=x=>1-(1-sat(x))**3,blend=(a,b,t)=>a+(b-a)*t;
 const directRoutes=new Set(['strike','barrage','break','freeze']);
 function role(code,p,unit,secondary,batch){
   if(p.kind==='dust')return 'basic';
   const s=StageFields.get(code);
   if(unit)return s?.motif==='special'?'special':'unit';
   // A later buff from a battlecry must not replay its entrance over a draw.
   if(batch?.local||s?.local||secondary&&s?.featured)return 'local';
   if(batch?.area||s?.area||p.spread||p.kind==='wave'&&!batch?.direct)return 'field';
   if(secondary||s?.route==='crest')return 'trigger';
   if(batch?.direct||directRoutes.has(s?.route))return 'impact';
   return 'support'
 }
 // Stationary random values. Every scale and frame-rate uses the same motion.
 const noise=Float32Array.from({length:2048},(_,i)=>{
   let x=Math.imul(i+16557,0x85ebca6b);x=Math.imul(x^(x>>>15),0xc2b2ae35);
   return ((x^(x>>>16))>>>0)/4294967296
 });
 const signs=[-1,1];
 function paint(g,p,code,ms,hit,side,detail,power,kind,frame){
   if(ms<=0||ms>=p.d||power<.006||kind==='basic')return;
   const s=StageFields.get(code)||{},seed=(p.s??p.seed??s.seed??1)>>>0;
   const dice=i=>noise[(seed+i*19)&2047],t=ms*.001;
   const unit=kind==='unit'||kind==='special',big=s.legend||kind==='special';
   const area=kind==='field',impact=kind==='impact',reaction=kind==='trigger';
   const support=kind==='support',special=kind==='special',route=s.route;
   const tone=s.tone||p.tone||'sun';
   const [deep,ink,mid,hot]=StageFields.palettes[tone]||StageFields.palettes.sun;
   const c=code?.replace(/^CORE_/,'');
   const flip=side===1?-1:1;
   const x=frame.x,y=frame.y*flip; // caster at the lower edge
   const u=sat(ms/hit),age=ms-hit,settle=p.d-hit,post=sat(age/max(1,settle));
   const rise=smooth(u),sunset=1-smooth((post-.46)/.54);
   const reach=out((age+28)/(area?585:424));
   const fast=out((age+6)/295),peak=exp(-((age/(area?169:impact?72:211))**2));
   const bank=area?max(790,min(1450,p.spread?.[1]||930)):impact?368:unit?990:588;
   const hold=1-smooth((age-bank*.21)/(bank*.93));
   const fade=smooth(ms/min(hit*.63,unit?307:157))*sunset;
   // Early warmup for long entrances, short crisp impact on a hit.
   const charge=smooth(u*1.26),signal=power*fade*(special?.56:1);
   const phase=(seed%997)*.022,hand=(seed%2?-1:1);
   const row=area?min(82,max(-82,y)):unit?37:reaction?min(74,max(-74,y)):0;
   const active=(unit?.49+.51*charge:charge)*hold;
   const size=area?1:reaction?.82:unit&&big?1:.91;
   if(signal<.002||age>max(1390,bank*1.15))return;
   g.save();g.scale(1,flip);g.lineCap='round';g.lineJoin='round';
   const over=()=>g.globalCompositeOperation='source-over',add=()=>g.globalCompositeOperation='lighter';
   function alpha(a){g.globalAlpha=sat(a*signal)}
   function blur(x,y,w,h,col,a,rot=0,cloud=false){
     if(a*signal<.004||min(w,h)<.15)return;
     const tile=StageFields.sprite(col,cloud);
     alpha(a);
     if(rot){g.save();g.translate(x,y);g.rotate(rot);g.drawImage(tile,-w,-h,2*w,2*h);g.restore()}
     else g.drawImage(tile,x-w,y-h,2*w,2*h)
   }
   function line(col,w,a){
     if(a*signal<.003||w<=0)return;
     alpha(a);g.strokeStyle=col;g.lineWidth=w;g.stroke()
   }
   function fill(col,a){alpha(a);g.fillStyle=col;g.fill()}
   function path(x0,y0,x1,y1){
     g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1)
   }
   function arc(px,py,rx,ry,z=0,start=0,end=tau){
     g.beginPath();g.ellipse(px,py,max(.01,rx),max(.01,ry),z,start,end)
   }
   function gleam(px,py,r,col,a,z=0){
     if(a*signal<.012||r<.2)return;
     blur(px,py,r*3.6,r*2.2,col,a*.4);
     g.save();g.translate(px,py);g.rotate(z);g.beginPath();g.moveTo(0,-r);
     for(let j=0;j<4;j++){g.quadraticCurveTo(r*.055,-r*.055,r,0);g.rotate(PI/2)}
     fill(hot,a);g.restore()
   }
   function ramp(x0,y0,x1,y1,...colors){
     const m=g.createLinearGradient(x0,y0,x1,y1);
     colors.forEach((v,i)=>m.addColorStop(i/(colors.length-1),v));return m
   }
   function shard(px,py,z,r,w,a){
     if(a<.007||r<1)return;
     g.save();g.translate(px,py);g.rotate(z);
     over();path(0,-r,-w,-.14*r);g.lineTo(-.65*w,.15*r);g.lineTo(w,.10*r);g.lineTo(.84*w,-.32*r);g.closePath();
     fill(ramp(-w,0,w,0,mid,ink,deep,mid),a);line(mid,.87,a);
     add();path(0,-r,0,.12*r);g.lineTo(.84*w,-.32*r);fill(mid,a*.61);
     path(-w,-.14*r,0,-r);line(hot,1.5,a);g.restore()
   }
   // A tapered light trail with a visible front and a transparent trailing end.
   function stream(x0,y0,xa,ya,xb,yb,x1,y1,w,col,edge,a){
     if(a<.01)return;
     const glow=ramp(x0,y0,x1,y1,col+'00',col+'88',col,edge);
     g.beginPath();g.moveTo(x0,y0);g.bezierCurveTo(xa,ya,xb,yb,x1,y1);
     line(glow,w*1.77,a*.087);line(glow,w*.88,a*.22);
     g.bezierCurveTo(xb,yb-w*.72,xa,ya+w*.49,x0,y0);
     fill(glow,a*.8);line(glow,max(.74,w*.073),a*.82)
   }
   // A bank of turbulent colour sweeps in from outside the play area.
   function horizon(){
     over();
     for(let j=0;j<10;j++){
       const q=dice(j),z=dice(42+j),h=(.76+.38*q)*(area?151:114);
       const X=(j-4.5)*90+(q-.5)*52+sin(j+t*1.7)*22;
       const Y=row-24+sin(j*3.21+phase+t*.87)*62+z*22-34*reach;
       const a=active*(.63+.23*q);
       blur(X,Y,147+z*42,h,deep,a*.79,(z-.5)*1.3,true);
       if(j%2===0||detail>.28)blur(X,Y+16,104,h*.89,ink,a*.48,-q*.71,true)
     }
     add();
     for(const sign of signs){
       const Y=row-40+sin(t*3+sign)*28;
       blur(sign*263,Y,253,141,ink,.26*active,sign*.27);
       blur(sign*244,Y+45,243,19,mid,.32*peak,sign*-.17)
     }
   }
   // Orbiting ribbons converge at the real slot even if that slot is near an edge.
   function currents(){
     const lift=1-smooth((age+22)/524),flow=out(u*.84),targetX=x*(.34+.66*rise);
     const n=unit&&big?3:2;
     for(const sign of signs)for(let i=0;i<n;i++){
       const b=dice(38+i*7+sign),k=i/(n-1)-.5;
       const startY=row+k*281+sin(phase+t*2+i)*42;
       const X=blend(sign*424,targetX,.31+.69*flow),Y=blend(startY,y,.48+.52*flow);
       const bend=(i%2?-1:1)*(62+b*109);
       const a=lift*(.5+.45*rise);
       stream(sign*465,startY,sign*(192+b*80),startY+bend,sign*137+.39*x,row-bend,X,Y,9+15*b,ink,mid,.91*a);
       const q=(t*.97+b)%1,m=1-q;
       const px=m**3*sign*465+3*q*m*m*sign*(192+b*80)+3*q*q*m*(sign*137+.39*x)+q**3*X;
       const py=m**3*startY+3*q*m*m*(startY+bend)+3*q*q*m*(row-bend)+q**3*Y;
       gleam(px,py,9+9*b,mid,a*sin(q*PI),t+sign*.7)
     }
   }
   // Huge stepped vaults emerge behind the board; the inner spokes rotate
   // independently of the outer glyphs. Their centre stays over the board.
   function vault(){
     const radius=(170+34*charge+59*reach)*size,a=active;
     const z=phase*.55+hand*(.57*t+.39*charge),slots=tone==='bronze'?24:12;
     g.save();g.translate(.14*x,row-17);g.scale(1.62,.89);
     for(let j=0;j<3;j++){
       const R=radius*(1-j*.113),rot=z*(j%2?-.71:1);
       for(let k=0;k<6;k++){
         const start=rot+k*PI/3;
         arc(0,0,R,R,0,start,start+.94);
         line(ink,9,a*.17);line(j===1?mid:hot,j===1?2:1,a*(j===1?.74:.56))
       }
     }
     g.rotate(z);
     for(let j=0;j<slots;j++){
       const r=radius*.94;
       path(r-6,-5,r+4,0);g.lineTo(r-6,5);line(hot,1.8,a*.93);
       if(j%2===0){
         path(r-11,0,r-30,-10);g.lineTo(r-46,0);g.lineTo(r-30,10);g.closePath();
         line(mid,1.5,a*.8);fill(ink,.35*a);
         blur(r-30,0,18,22,mid,.76*a)
       }
       g.rotate(tau/slots)
     }
     g.restore()
   }
   // Branch topology is stable while the small return strokes oscillate.
   function bolt(X,Y,tx,ty,i,w,a){
     const n=17;
     g.beginPath();g.moveTo(X,Y);
     for(let j=1;j<=n;j++){
       const u=j/n,f=sin(u*PI),jag=(dice(100*i+j)-.5)*39+sin(t*53+7*j+i)*5;
       const px=blend(X,tx,u)+jag*f,py=blend(Y,ty,u)+f*4*sin(j*17+i);
       g.lineTo(px,py);
       if(j===6||j===10){
         const d=(i%2?-1:1)*(13+j*1.13);
         g.lineTo(px+d,py+13);g.lineTo(px+.8*d,py+17);g.lineTo(px+1.77*d,py+43);g.moveTo(px,py)
       }
     }
     line(ink,w*5.4,.21*a);line(mid,w*2.2,.43*a);line(hot,w,a);
     blur(tx,ty,92,46,mid,.75*a);gleam(tx,ty,7*w,ink,.86*a,.34)
   }
   function tempest(){
     const n=area?11:7;
     for(let j=0;j<n;j++){
       const X=((j*5%n+.5)/n-.5)*808;
       const q=dice(j),v=(age+hit*.71-(j%3)*73-q*(area?426:167))/(area?372:540);
       if(v<=0||v>=1)continue;
       const a=smooth(v*8)*(1-smooth((v-.35)/.65))*(.74+.26*cos(22*v));
       const Y=row+sin(j*7+phase)*51;
       bolt(X+hand*(125*q+11),-223,X,Y,j,1.4+2*q,a);
       if(detail>.3)blur(X,Y-47,66,123,ink,.62*a,0,true)
     }
   }
   function frost(){
     const n=area?22:14;
     for(let j=0;j<n;j++){
       const q=dice(63+j),a=(j+.44+.26*q)/n;
       const v=sat((age+60-(j%4)*26)/137),h=(43+99*q)*v;
       const X=(a-.5)*849,Y=row+51+sin(j*15)*27;
       shard(X,Y,(a-.5)*1.23-.15,h,7+14*q,hold*(.66+.29*q)*v)
     }
     for(let i=0;i<(detail>.44?41:27);i++){
       const q=dice(i),z=dice(i+100),k=dice(i+200);
       const v=(age+267-(i%7)*72-k*368)/(362+z*90);if(v<=0||v>=1)continue;
       const X=blend(-505,412,q)+(1-v)*127,Y=row+z*167-65-(1-v*v)*322;
       const a=sin(v*PI)**.52;
       blur(X,Y,17+z*14,117,mid,a*.57,.45);
       shard(X,Y,PI+.45,22+z*87,3+q*9,a)
     }
   }
   // Two opposing flame fronts cross the floor from the central seam.
   // Every tongue has a transparent tip and a continuous curved outline.
   function hellfire(){
     const front=out((age+302)/590),lift=out((age+80)/432);
     const a=smooth((age+390)/294)*(1-smooth((age-184)/774));
     if(a<.005)return;
     for(const direction of signs){
       const Y=direction*(16+79*front);
       add();
       arc(0,Y,138+307*front,12+53*front,0,0,tau);
       line(ink,20,a*.19);line(mid,3,a*.73);line(hot,1,a*.72);
       for(let i=0;i<17;i++){
         const q=dice(i+(direction<0?84:0)),jitter=dice(i+96);
         const X=(i-8)*49+(q-.5)*27;
         const v=sat((age+358-abs(X)*.38-q*79)/958);
         if(v<=0||v>=1)continue;
         const opacity=a*sin(PI*v)**.81;
         const rootY=Y+direction*(17*jitter+12*sin(i*1.69));
         const topY=rootY-direction*(57+114*q)*(.47+.53*lift);
         const tip=X+32*sin(t*7+i*12.2)+X*.13;
         const r=17+26*jitter;
         const m=blend(rootY,topY,.48),base=blend(rootY,topY,.21);
         over();
         blur(X,m,85,93,'#ab2d27',.60*opacity);
         const plume=ramp(X,rootY,X,topY,ink+'00',ink+'d4',mid+'c4',hot+'00');
         g.beginPath();g.moveTo(X-r,rootY);
         g.bezierCurveTo(X-r*1.4,base,tip+r*.2,m,tip,topY);
         g.bezierCurveTo(tip+r*.78,m,X+r*1.4,base,X+r,rootY);
         fill(plume,opacity);
         add();
         blur(X,base,1.45*r,51,ink,.78*opacity);
         blur(X,m,r*.58,47,mid,.64*opacity);
         if(i%2||detail>.4){
           const spark=blend(base,topY,v);
           gleam(blend(X,tip,v),spark,3+5*q,hot,.93*opacity,v*2)
         }
       }
     }
     blur(0,0,426,29,mid,.74*peak)
   }
   function wildfire(){
     const green=tone==='fel'||tone==='soul',base=green?deep:'#af181c';
     for(let j=0;j<21;j++){
       const X=(j-10)*43,q=dice(j),k=dice(j+90);
       const v=sat((age+hit*.73-abs(X)*.32+56*k)/369);
       const a=smooth(v*1.66)*hold,h=(43+129*q+56*peak)*(.36+.64*v);
       const Y=row+29+sin(phase+j*3.73)*30;
       const w=18+q*23,tilt=sin(t*9+j*21+q)*29+(X*.11);
       if(a<.003)continue;
       over();blur(X,Y-41,96,h*1.13,base,a*.82,tilt*.006,true);
       const flame=ramp(X,Y+23,X,Y-h,hot+'00',mid+'ae',ink+'99',ink+'00');
       g.beginPath();g.moveTo(X-w,Y+34);
       g.bezierCurveTo(X-w*1.6,Y-62,X+tilt*.64+w,Y-h*.51,X+tilt,Y-h);
       g.bezierCurveTo(X+tilt+w,Y-h*.57,X+w*1.36,Y-48,X+w,Y+31);fill(flame,a*.6);
       add();blur(X,Y-h*.31,w*1.65,h,ink,a*.67,tilt*.005,true);
       blur(X,Y-h*.16,w*1.42,41,mid,.59*a);
       if(j%3===0){
         const f=(t*1.29+q)%1;
         blur(X+tilt*f,Y-h*f-31,28,56,mid,.83*a*sin(PI*f),tilt*.02,true)
       }
     }
   }
   function bursting(){
     const a=active*(area?.83:.69),r=.57+.43*rise+.68*reach;
     for(const j of signs){
       const R=r*(1+j*.12);
       arc(0,row,329*R,141*R,j*.18);
       line(ink,27,.24*a);line(mid,4.1,.77*a);line(hot,1.34,a);
     }
     for(let i=0;i<28;i++){
       const theta=phase+i*2.39996,q=dice(i),extent=R=>R*(.69+.29*q)*r;
       const X=cos(theta)*extent(519),Y=sin(theta)*extent(271);
       const px=x*.2;
       const f=sat(1.35*rise-.24*q);
       g.beginPath();g.moveTo(px+(X-px)*f*.22,row+Y*f*.22);
       for(let j=2;j<=8;j++){
         const m=f*j/8;
         g.lineTo(px+(X-px)*m+sin(i+j*7)*28*m,row+Y*m+cos(i*7+j*19)*25*m)
       }
       over();line(deep,9*q+3,a*.74);
       add();line(ink,8*q+3,a*.48);line(mid,1.2+q*1.14,a*.8);
       blur(X*f,row+Y*f,71,34,ink,.66*a,theta,true)
     }
   }
   function knives(){
     for(let i=0;i<17;i++){
       const a=(i-8)/8,q=dice(35+i),v=sat((age+min(hit*.77,334)-61*q)/381);
       const omega=hand*.24+1.33*a;
       const X=blend(.62*x,393*a,v)+61*sin(PI*v)*a;
       const Y=blend(193,row-38+51*abs(a),v)-56*sin(v*PI);
       const f=smooth(v*3)*(1-smooth((age-33-i%4*28)/324));
       if(f<.01)continue;
       const angle=omega+v*tau*(i%2?-1:1)+age*.00127;
       stream(X-a*97,Y+145,X-141*a,Y+74,X-43*a,Y+45,X,Y,16,ink,mid,f);
       shard(X,Y,angle,51+35*q,9+4*q,f);
       g.save();g.translate(X,Y);g.rotate(angle);
       path(0,6,0,30);line(deep,7,f);line(mid,2,f*.8);
       path(-14,6,14,6);line(mid,4,f);line(hot,1.3,f);
       g.restore();gleam(X,Y,9,mid,f,t)
     }
   }
   function garden(){
     // Spring vines or curling surf travel from the two edges to the actor.
     const sea=tone==='water',a=active;
     for(const side of signs)for(let j=0;j<3;j++){
       const X=side*(358-j*108),q=dice(j+11+side),Y=row+38+sin(phase+j*3)*39;
       const h=(56+q*153)*(.27+.73*charge);
       const z=side*(.54+q*.48);
       g.save();g.translate(X,Y);g.scale(side,1);
       g.beginPath();g.moveTo(71,43);g.bezierCurveTo(33,-39,4,-h*.97,-67,-h);
       g.bezierCurveTo(-131,-h,-166,-h*.37,-200,-h*.53);
       g.quadraticCurveTo(-135,-h*.12,-107,-h*.47);
       g.quadraticCurveTo(-82,17,71,43);
       over();if(sea)fill(ramp(5,31,-25,-h,deep+'00',deep,ink,mid),a*.68);
       add();
       g.beginPath();g.moveTo(71,43);g.bezierCurveTo(33,-39,4,-h*.97,-67,-h);
       g.bezierCurveTo(-131,-h,-166,-h*.37,-200,-h*.53);
       line(ink,13,a*.21);line(hot,1.37,a*.65);
       for(let k=0;k<8;k++){
         const u=(q+k*.157+t*.62)%1;
         const m=1-u;
         const px=71*m**3+99*m*m*u+12*m*u*u-67*u**3;
         const py=43*m**3-117*m*m*u-2.91*h*m*u*u-h*u**3;
         const f=sin(u*PI)*a;
         if(sea){
           blur(px,py,24,24,mid,.74*f);arc(px,py,6,6);line(hot,1.6,f)
         }else{
           g.save();g.translate(px,py);g.rotate(z*.68+u*3.6+sin(k+t*2)*.54+(k%2?1.24:0));
           path(-21,0,-21,0);g.quadraticCurveTo(-3,-20,21,0);g.quadraticCurveTo(4,16,-21,0);
           fill(ink,f*.68);line(mid,1.55,f);path(-15,0,20,0);line(hot,.85,f);g.restore()
         }
       }
       g.restore()
     }
   }
   function rays(){
     const a=active,holy=tone==='holy'||tone==='sun',D=holy?1:-1;
     const n=holy?13:10;
     for(let j=0;j<n;j++){
       const dx=(j/(n-1)-.5)*795;
       const z=dice(j+1),w=19+z*47;
       const px=dx*(.9+.1*rise),py=row+42+58*sin(phase+j*.81);
       const X=dx*(1.28-.44*reach),Y=-254*D;
       g.beginPath();g.moveTo(px-w*.58,py);g.lineTo(X-w,Y);g.lineTo(X+w,Y);g.lineTo(px+w*.58,py);g.closePath();
       fill(ramp(X,Y,px,py,mid+'00',ink+'77',mid,mid+'00'),a*(.21+.3*z));
       path(X,Y,px,py);line(mid,1.4,a*.49);
       blur(px,py,67,57,ink,.67*a);
       gleam(px,py,13+z*26,mid,a*(.44+.36*sin(t*8+j)),.08)
     }
   }
   // A high-speed radial spray leaves the landing clear. Particles have
   // continuous trajectories across the contact frame, not frame-wise jitter.
   function wake(){
     const n=area?121:unit?99:impact?55:68;
     const drift=tone==='leaf'||tone==='water'||tone==='soul';
     const jets=unit||area,span=jets?1120:impact?470:814;
     const dust=unit?.72:1;
     for(let i=0;i<n;i++){
       if(detail<.5&&i%2)continue;
       const q=dice(450+i),z=dice(253+i),b=dice(782+i),k=dice(111+i);
       const near=i%3===0;
       let X,Y,v,dir,len,bright;
       if(near){
         v=(ms/max(1,hit+span*.35)+q*.72)%1;
         const px=(2*z-1)*466,py=(b*2-1)*213;
         const f=smooth(v)*.62;
         X=blend(px,x,f)+sin(v*PI)*48*hand;Y=blend(py,y,f)-35*sin(v*tau);
         dir=Math.atan2(y-py,x-px);
         len=2+6*q;bright=sin(PI*v)*hold*.84
       }else{
         v=(age+81-b*163)/(span*(.56+.65*z));if(v<=0||v>=1)continue;
         const f=out(v);
         const endX=(q-.5)*(impact?685:1007),endY=(k-.5)*479;
         X=blend(x*(area?.19:1),endX,f);
         Y=blend(y,endY,f)+dust*124*v*(v-.74);
         const dx=endX-x*(area?.19:1),dy=endY-y;
         dir=Math.atan2(dy,dx);len=min(64,4+sqrt(dx*dx+dy*dy)*.112)*(1-v)**2;
         bright=smooth(v*9)*(1-smooth((v-.28)/.68))
       }
       bright*=i%2?detail:1;
       if(bright<.008)continue;
       if(i%4===0)gleam(X,Y,3+9*k,mid,bright,phase+t*2);
       else if(drift&&i%3===1){
         arc(X,Y,2+8*z,1.4+2*k,q*7+v*6);fill(mid,bright*.84)
       }else{
         path(X,Y,X-len*cos(dir),Y-len*sin(dir));
         line(ink,4.2,bright*.56);line(i%3?hot:mid,1+1.9*k,bright*.94);
         if(i%4===2)blur(X,Y,7+9*q,7+9*q,mid,bright*.7)
       }
     }
   }
   if(impact){
     // No pre-lit target. The spell's own projectile owns the approach.
     if(age>=0){
       add();
       const a=(1-smooth((age-64)/315))*smooth(age/39);
       if(tone==='fire'||tone==='fel'){
         // Pressure front and burning fragments grow from the hit point.
         const strong=c==='CS2_029'||c==='EX1_279';
         const shock=out(age/366),zoom=strong?1:.64;
         for(let j=0;j<(strong?15:9);j++){
           const theta=phase+j*2.39996;
           const d=zoom*(43+117*dice(j))*shock;
           const px=x+cos(theta)*d,py=y+sin(theta)*d*.82;
           over();blur(px,py,52,30,deep,a*.73,theta,true);
           add();blur(px,py,58,27,ink,a*.88,theta,true);
           blur(px,py,37,14,mid,a*.79,theta)
         }
       }
       arc(x,y,23+277*fast,13+153*fast,-.21*hand);
       line(ink,14,a*.27);line(mid,1.68,a*.79);
       for(const k of signs){
         const f=fast*(k>0?1:.82);
         blur(x+k*113*f,y-k*27*f,134*f,6+13*(1-f),mid,.77*a,-.21)
       }
       wake()
     }
   }else{
     horizon();add();
     if(special){wake()}
     else{
       if(!area||route==='sweep'&&tone==='arc')currents();
       if(s.motif==='hellfire')hellfire();
       else if(tone==='storm')tempest();
       else if(tone==='frost')frost();
       else if(tone==='fire'||tone==='fel'||tone==='soul')wildfire();
       else if(tone==='steel')knives();
       else if(tone==='blood'||route==='break')bursting();
       else if(tone==='leaf'||tone==='water')garden();
       else if(tone==='holy'||tone==='sun')rays();
       else vault();
       if(area&&tone==='void')bursting();
       if(big&&tone==='bronze')rays();
       add();
       const a=peak*(reaction?.63:.95);
       blur(0,row,472,19,mid,a*.52);
       if(!support&&tone!=='blood'&&tone!=='storm'){
         const v=sat((age+81)/632),q=out(v);
         arc(x*.21,row+12,35+491*q,10+175*q,.09*hand);
         line(ink,16,hold*sin(v*PI)*.23);line(mid,1.85,hold*sin(v*PI)*.58)
       }
       wake()
     }
   }
   g.restore()
 }
 return {paint,role}
})();
