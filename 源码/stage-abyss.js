// The sea below the board. All form shading is drawn in board coordinates.
// No painted frames, surface copies, images, compositor filters or game RNG.
const StageAbyss=(()=>{
 'use strict';
 const {PI,sin,cos,min,max,pow,abs,atan2,hypot,floor}=Math;
 const {smooth,sat,fade,hash,tau}=StageBrush;
 const water=['#171832','#23284a','#305372','#36768b','#63bca8','#32658a','#263858','#251c44','#372044','#693850','#ad7563'];
 const flesh=['#211632','#38204a','#60376a','#95628e','#d19490','#905671','#612c52','#321632','#2a1630','#502943','#95575e'];
 const glass=['#18172f','#153352','#1c6378','#1F9086','#a9e1bf','#37aea3','#1b7786','#175364','#192b48','#1c4c50','#88ae5f'];
 const palettes=[water,flesh,glass];
 function paint(g,code,u,s,detail,seed){
   if(u<=0||u>=.99)return;
   const crest=code==='BE_009',unbound=code==='YOG_516',deep=code==='DMF_002',sea=deep||code==='OG_133';
   const rand=k=>hash((seed|0)+Math.imul(k,78091))/4294967296;
   const high=detail>.55,phase=6.28*rand(3),step=(a,b)=>smooth((u-a)/(b-a));
   const breath=fade(u,.012,.154,.74,.987),m=step(.14,.438),dive=step(.58,.88);
   const t=u*7+phase, tint=crest?2:sea?0:1;
   function fill(c){g.fillStyle=c;g.fill()}
   function stroke(c,w){g.strokeStyle=c;g.lineWidth=w;g.stroke()}
   function dot(x,y,w,h,angle,c){
     g.beginPath();g.ellipse(x,y,w,h,angle,0,tau);fill(c)
   }
   function shade(x,y,x1,y1,...stops){
     const a=g.createLinearGradient(x,y,x1,y1);
     stops.forEach((c,i)=>a.addColorStop(i/(stops.length-1),c));return a
   }
   function fog(x,y,w,h,c){
     g.save();g.translate(x,y);g.scale(w,h);
     const a=g.createRadialGradient(0,0,.05,0,0,1);
     a.addColorStop(0,c);a.addColorStop(.54,c+'91');a.addColorStop(1,c+'00');
     dot(0,0,1,1,0,a);g.restore()
   }
   // Churning foam follows a collapsing elliptical spiral. The advancing lip
   // and trailing aerated water travel together, rather than spinning a disc.
   function undertow(){
     const speed=2.55*u+3.1*dive,reach=(sea?285:223)*(.37+.73*breath-.24*dive);
     const spread=deep?.395:sea?.308:.361;
     g.save();g.translate(0,sea?17:28);g.rotate(-.054+.05*cos(t));
     fog(0,0,reach*1.16,reach*spread*1.18,sea?'#122441':'#270e36');
     const n=high?22:13;
     for(let j=0;j<n;j++){
       const a=tau*j/n+.19*sin(j*4)+speed*(.32+.71*rand(j+8));
       const length=1.3+rand(32+j)*1.71,r=(.62+.51*rand(j+70))*reach;
       const size=(.11+.11*rand(j+111))*r;
       g.beginPath();
       for(let k=0;k<=30;k++){
         const f=k>15?(30-k)/15:k/15,b=a+f*length;
         const dr=sin(PI*f)**1.8*size*(.69+.28*sin(15*f+j+u*5));
         const v=(.2+.8*f)*r+(k>15?dr:0)+7*sin(j+k*.22+u*8)*sin(f*PI);
         const x=cos(b)*v,y=sin(b)*spread*v+6*sin(2*b)+5*cos(b*6-t);
         if(!k)g.moveTo(x,y);else g.lineTo(x,y)
       }
       fill(sea?['#14223eb0','#092946b0','#1962829f','#4e869178'][j%4]:
          ['#2016349a','#26133eae','#39185877','#38205168'][j%4]);
       stroke(j%3?'#748cb31e':sea?'#9bded95e':'#b276cd39',j%4===1?1.5:.82);
       if(high&&j%2===0)for(let k=0;k<9;k++){
         const f=.54+.42*rand(j*17+k),b=a+f*length,v=(.18+.87*f)*r;
         dot(cos(b)*v,sin(b)*spread*v+6*sin(2*b)+5*cos(b*6-t),.9+rand(j+k)*2,.56,b*.25,'#b9dbdf8c')
       }
     }
     fog(0,0,reach*.69,reach*spread*.75,'#100b23');
     g.restore()
   }
   // A bent tapered tube. A moving fold travels out from the base. Bands use
   // the projected normals of the spine. The underside turns to reveal cups.
   function limb(j,hand,back){
     const dir=j%2?1:-1,lag=.026*(j%4)+.025*rand(j);
     const out=step(.035+lag,.405+lag),inward=step(.49+lag,.876+lag);
     const extend=out*(1-inward),pulse=fade(u,.044+lag,.194+lag,.59+lag,.898+lag);
     if(pulse<.009)return;
     const reach=(hand?205:back?260:321)*(j===0?.83:1);
     const x0=hand?20:back?42:41;
     const w=(back?24:hand?26:42)*(1-.38*inward);
     const drag=(sea?1.32:1)*(dir===-1?1.35:.64);
     const lift=(hand?53:back?115:78)*(1+.22*sin(3*j+phase))*(dir===-1?.85:1.2);
     const ox=dir*x0*(.6+.36*out),oy=hand?30:back?7:24;
     const length=reach*(.39+.51*rand(j+6)*.31+.48*extend);
     const dy=back?-1:1;
     const twist=(crest?1.1:1.36)*(.7+rand(j+28)*.53)*extend;
     const freq=t*1.32+j;
     const n=high?31:20,L=palettes[hand?tint:back?(sea?0:tint):deep?0:tint];
     function point(f){
       const h=f*extend;
       const wave=f*.31*sin(freq-5*h)+cos(PI*h*1.38+j)*.105;
       const tip=h*h*h;
       const x=ox+dir*(length*(h-.118*tip)+twist*wave*17+47*tip*sin(t+2.4*j)
         +24*sin(h*PI)*inward+18*h);
       const y=oy+dy*lift*(sin(h*2.24-.12)*.93+wave*.77)*extend-
         dy*tip*(hand?64:94)*drag*(1.19+.51*sin(t*1.8+j*2.74))+
         (back?1:-1)*inward*48*tip;
       return [470*Math.tanh(x/470),159*Math.tanh(y/159)]
     }
     const path=[],tube=(a,b,k)=>{const v=path[k];return v[a]+b*v[a+2]};
     for(let i=0;i<=n;i++){
       const f=i/n,p=point(f),p1=point(f+.002),dx=p1[0]-p[0],dy=p1[1]-p[1];
       const width=w*(.045+.96*pow(1-f,.91))*(1+.046*sin(f*52-t*2)+.14*sin(f*13-t+j));
       const q=dir*width/(hypot(dx,dy)||1);
       path.push([p[0],p[1],-dy*q,dx*q,width])
     }
     g.save();g.globalAlpha*=pulse*(back?.73:1);g.lineJoin='round';
     const root=path[0];
     dot(root[0],root[1],w*.97,w,0,L[1]);
     function strip(a,b,c,shift=0){
       g.beginPath();
       for(let z=0;z<=n;z++){
         const v=a+shift*sin(z*6/n+freq);
         g.lineTo(tube(0,v,z),tube(1,v,z))
       }
       for(let z=n;z>=0;z--){
         const v=b+shift*sin(z*6/n+freq);
         g.lineTo(tube(0,v,z),tube(1,v,z))
       }
       g.closePath();fill(c)
     }
     strip(-1.055,1.025,L[0]);strip(-1,.88,L[1]);
     strip(-.97,.7,L[2]);strip(-.86,.4,L[3]);
     strip(-.84,-.739,L[4],.06);strip(-.52,.38,L[5],.08);
     strip(-.33,.5,L[6],.11);strip(.07,.69,L[7],.08);
     strip(.45,.945,L[8],.05);strip(.56,.906,L[9],.05);
     strip(.866,.907,L[10],.04);
     // Arcing skin creases, alternating ridge and fine wet highlight.
     for(let i=1;i<n-1;i+=high?1:2){
       const q0=tube(0,-.84,i),q1=tube(1,-.84,i),p=path[i];
       g.beginPath();g.moveTo(q0,q1);
       g.quadraticCurveTo(p[0]+dir*p[4]*.58,p[1]+1,tube(0,.63,i),tube(1,.63,i));stroke('#160d2855',.6+rand(j*n+i)*1.43);
       if(i%3>0&&high)dot(tube(0,-.57,i),tube(1,-.57,i),.48+p[4]*.084,.51,
         atan2(-p[2],p[3]),'#d2f1d4a8');
       if(i%2||i>n*.83||back)continue;
       const roll=.45+.22*sin(.23*i+freq),x=tube(0,roll,i),y=tube(1,roll,i);
       const size=max(.68,p[4]*.212),rot=atan2(-p[2],p[3]);
       dot(x+1,y+1,size*1.18,size*1.06,rot,'#1b102c');
       dot(x,y,size*1.01,size*.81,rot,L[10]);
       dot(x-.55,y+.65,size*.74,size*.51,rot,'#230f2c');
       dot(x-.34,y-size*.62,size*.56,size*.13,rot,'#d7debcad')
     }
     g.restore()
   }
   // Concentric folds invert at the throat. The outer contraction catches up
   // with the inner one. Length and curvature keep neighboring teeth distinct.
   function maw(){
     const p=fade(u,crest?.195:.123,.418,.54,crest?.728:.776);
     if(p<.01)return;
     const A=crest?'#29523d':'#481437',B=crest?'#8fae39':'#a04d57',C=crest?'#2a7e68':'#562143';
     const dark=crest?'#102d35':'#230b24',edge=crest?'#acce57':'#d3866a';
     const clench=step(.48,.615),push=step(.256,.414);
     const open=.3+.65*push-.47*clench+.13*sin(13*u);
     const body=(crest?.81:unbound?1.13:1)*(.29+.71*p+.122*fade(u,.348,.426,.44,.53));
     g.save();
     g.translate(6*cos(t),crest?8:11-19*p);
     g.rotate((crest?-.036:unbound?.281:-.273)+.08*sin(1.2*t));
     g.scale(body,body*(.66+.34*push));
     g.globalAlpha*=min(p*2.28,1);
     if(crest||unbound)corona();
     const knots=high?52:35,skin=[],swell=sin(t+u*8)*.028;
     for(let i=0;i<knots;i++){
       const a=i*tau/knots,aspect=crest?1:unbound?.88:.82;
       const lump=1+.09*sin(3*a+t*.31)+.067*cos(5*a+u*5)+.028*cos(19*a+t*.57);
       skin.push([lump*cos(a)*aspect,lump*sin(a)*(1.12+.056*cos(7*a+t))])
     }
     function ring(R,color,line,w,x=0,y=0,wave=0){
       g.beginPath();
       for(let j=0;j<knots;j++){
         const f=skin[j],r=R+wave*sin(t+j*tau/knots*7);
         g.lineTo(x+f[0]*r,y+f[1]*r)
       }
       g.closePath();fill(color);if(w>0)stroke(line,w)
     }
     ring(92,shade(-54,-89,40,86,crest?'#163855':'#221126',C,dark,'#170e23'),dark,3,0,8,4);
     ring(89,shade(-63,-60,35,70,C,crest?'#42b179':'#973760',dark,A),edge,1,1,4,3);
     // Coiled mucosal folds with little mineral nodules.
     for(let j=0;j<knots;j+=2){
       const f=skin[j],k=rand(j+8),x=f[0]*81,y=f[1]*81,r=4+k*7,a=atan2(y,x);
       dot(x,y+3,r*1.39,r*.99,a,dark);
       dot(x,y,r*1.31,r*.84,a,A);
       dot(x,y-3,r*1.15,r*.57,a,C);
       dot(x-2,y-5,r*.78,r*.27,a,B);
       if(k>.58)dot(x-3,y-6,r*.32,.93,a,edge)
     }
     const aperture=36+open*26;
     ring(74,shade(-29,-75,13,82,dark,A,B,dark),dark,2,0,-1,1);
     ring(69,shade(-28,-65,20,76,B,A,dark,edge),C,2,0,-1,3);
     ring(aperture+7,shade(-46,-58,33,46,edge,A,B,edge),A,2,0,0,3);
     ring(aperture,shade(0,-57,0,63,dark,A,C),edge,1,0,1,1);
     for(let j=0;j<knots;j++){
       const f=skin[j],q=skin[(j+1)%knots],v=aperture+3;
       g.beginPath();g.moveTo(f[0]*v,f[1]*v);
       g.quadraticCurveTo(f[0]*.95*v-5,f[1]*.95*v+1,q[0]*v*.65,q[1]*v*.65);
       stroke(j%2?dark:edge,j%2?3.3:1)
     }
     // The farther ring of teeth moves a little later than the front ring.
     const crook=9*sin(t*.48);
     ring(aperture*.8,dark,A,4,crook*.4,3);
     ring(aperture*.62,'#0d071b',dark,2,crook*.46,4,1);
     if(!crest){
       const ember=fade(u,.29,.446,.478,.611);
       if(ember>.001){
         g.save();g.globalAlpha*=ember;fog(0,4,aperture*.7,aperture*.82,'#8325b3');
         for(let i=0;i<5;i++){
           const b=i*1.26+t*3.7;
           g.beginPath();g.moveTo(19*cos(b),15*sin(b));
           g.quadraticCurveTo(11*cos(b+.85),11*sin(b+.85),4*cos(b+.8),4*sin(b+.8));stroke('#cf679e70',1.3)
         }
         g.restore()
       }
     }
     for(let z=1;z>=0;z--){
       const count=z?13:crest?21:24;
       const dentin=crest?['#647840','#e2e7a3','#87aa54','#3d6846']:['#89434b','#f6d599','#bf8b69','#663744'];
       const bone=shade(0,-9,-2,7,...dentin);
       for(let j=0;j<count;j++){
         const h=j*tau/count+z*.1+.044*(rand(22+j)-.5);
         const i=Math.round(h*knots/tau)%knots,r=aperture*(z?.69:1.02)+2*sin(h*4+t);
         const a=skin[i],x=a[0]*r,y=a[1]*r;
         const tooth=(z?.46:.92)*(18+rand(79+j)*14+((j+1)%6===1?16:0));
         const w=2.2+tooth*.135,dx=-(.42+.58*open)*tooth;
         const dy=tooth*(swell+.26*sin(h*3+t*.45))+(j%2?3:-3);
         g.save();g.translate(x,y);g.rotate(atan2(y,x));if(z)g.globalAlpha*=.54;
         g.beginPath();g.moveTo(6,-w);g.quadraticCurveTo(.26*dx,-1.32*w,dx,dy);
         g.quadraticCurveTo(.31*dx,.46*dy+w,5,w);g.quadraticCurveTo(11,0,6,-w);
         fill(bone);stroke(dark,z?.8:1.55);
         g.beginPath();g.moveTo(4,-w*.66);g.quadraticCurveTo(.33*dx,-.66*w,.91*dx,dy*.91);
         g.quadraticCurveTo(.32*dx,-w*.2,0,-.25*w);fill(crest?'#ffffa39e':'#ffe6bf94');
         g.beginPath();g.moveTo(6,w*.47);g.quadraticCurveTo(-1,w*.3,dx*.69,dy*.8+w*.34);stroke('#48152786',.95);
         g.restore()
       }
     }
     g.restore()
   }
   // Irregular folded shards fan up behind the jaws, with a quiet cyan edge.
   function corona(){
     const spike=step(.174,.375)*(1-step(.447,.642));
     const sides=high?15:10;
     const face=unbound?shade(-15,-79,11,0,'#b5886a','#813744','#46254c','#22152e'):shade(-15,-79,11,0,'#b6f6df','#5bc9dc','#256bab','#123254','#172038');
     for(let i=0;i<sides;i++){
       if(unbound&&i%2)continue;
       const a=(i/(sides-1)-.5)*(unbound?5.4:2.26)+.09*sin(t+i),f=rand(i+17),h=(49+67*f)*(.33+.67*spike)*(unbound?.68:1);
       g.save();g.rotate(a);g.translate(3,-63);g.scale(.76+f*.64,h/96);
       g.beginPath();g.moveTo(-17,31);g.lineTo(-24,-32);g.lineTo(-10,-92);g.lineTo(-3,-78);
       g.lineTo(8,-104);g.lineTo(17,-56);g.lineTo(9,23);g.closePath();fill(face);stroke('#112a45',2.3);
       g.beginPath();g.moveTo(7,-99);g.lineTo(5,-39);g.lineTo(-12,16);g.lineTo(6,22);g.lineTo(16,-55);fill(unbound?'#632040d2':'#0c5079cd');
       g.beginPath();g.moveTo(-21,-31);g.lineTo(-11,-85);g.lineTo(-4,-41);g.lineTo(-10,-15);fill(unbound?'#b68c719a':'#7bd5dd93');
       g.beginPath();g.moveTo(-11,-84);g.lineTo(-18,-33);g.lineTo(-3,-55);stroke(unbound?'#ffcfa0bd':'#adecdcc1',1.4);
       g.restore()
     }
   }
function surge(){
     const power=fade(u,.21,.379,.464,.67);
     if(power<.01)return;
     // An arc follows a rolling channel. Only the fine branches flicker.
     // Successive points share tangents rather than a random zigzag.
     const beat=floor(u*29),n=high?5:3;
     for(let j=0;j<n;j++){
       const d=j%2?-1:1,b=rand(j+172),extent=123+b*188+53*step(.32,.493),up=(j-2)*58;
       const y=up*.26+17*sin(t+j);
       g.save();g.globalAlpha*=power*(.7+.29*cos(j*13+t*2.1));
       let x=37*d,v=y;
       const pts=[[x,y]];
       for(let k=1;k<=27;k++){
         const f=k/27,key=beat*419+j*41+k;
         x=d*(37+f*extent+7*(rand(key+12)-.5));
         v=y+up*f+21*sin(f*7+t*1.72+j*4)+4*sin(f*28-t*2)+(rand(key)-.5)*8;
         pts.push([x,v])
       }
       g.beginPath();g.moveTo(37*d,y);
       for(let i=1;i<pts.length-1;i++){
         const p=pts[i],next=pts[i+1];
         g.quadraticCurveTo(p[0],p[1],(p[0]+next[0])/2,(p[1]+next[1])/2)
       }
       const l=g.createLinearGradient(0,y,x,v);
       l.addColorStop(0,'#a63dde00');l.addColorStop(.43,'#a83bde72');l.addColorStop(1,'#b941e911');
       stroke('#57137927',24);stroke(l,11);
       const core=g.createLinearGradient(0,y,x,v);
       core.addColorStop(0,'#604ffc09');core.addColorStop(.25,'#b36ff7c7');
       core.addColorStop(.69,'#ffb7ee');core.addColorStop(1,'#c875ed00');
       stroke(core,2.45);
       g.beginPath();
       for(let i=4;i<24;i+=4){
         const p=pts[i],key=beat*337+i+j*44,sign=rand(key)>.5?-1:1;
         g.moveTo(...p);
         for(let k=1;k<6;k++){
           g.lineTo(p[0]+d*k*7+12*rand(key+k),p[1]+sign*(k*5+12*rand(key+37*k))+6*sin(k*1.7+t))
         }
       }
       stroke(core,.64);g.restore()
     }
   }
   // Links take the strain, then separate into two free bundles. The break
   // happens just before the mass strikes, so it needn't obscure the face.
   function fetters(){
     const pull=step(.091,.318),snap=step(.317,.546);
     const strength=fade(u,.06,.218,.49,.669);
     if(strength<.01)return;
     g.save();g.globalAlpha*=strength;
     const bronze=shade(-6,-12,0,9,'#6d5152','#ecbd76','#855a40','#352539','#8f6360');
     for(let j=0;j<2;j++){
       const side=j?1:-1;
       for(let i=-10;i<=10;i++){
         const d=i<0?-1:1,k=abs(i)/10,a=(1-k)**1.3;
         const x=i*28+snap*(119+a*114)*d,y=side*x*.313+(1-pull)*a*103+snap*a*43*sin(i*.23+j*3+snap*1.7);
         g.save();g.translate(x,y);g.rotate(side*.307+snap*(rand(55+i)-.5)*1.98);
         g.beginPath();g.ellipse(0,0,19,i%2?8.6:2.8,0,0,tau);
         stroke('#140f20',10);stroke(bronze,6.9);
         g.beginPath();g.ellipse(-1,-2,18,i%2?9:3,0,-PI*.93,-PI*.53);stroke('#ffe4adad',1.52);
         g.restore()
       }
     }
     g.restore()
   }
   // Ancient ribs pierce the surface in sequence. They tilt back with the
   // current before the receding vortex takes them.
   function ribs(){
     const n=deep?13:9;
     const shell=shade(-18,-82,12,7,'#a9d5bb','#43938d','#305569','#172942','#0b152d');
     const bone=shade(-24,-33,20,-12,'#53607a','#b1b490','#7a827a','#515369','#17203e');
     for(let i=0;i<n;i++){
       const f=i/(n-1),life=fade(u,.096+.12*f,.41+.09*f,.56+.1*f,.78+.14*f);
       if(life<.02)continue;
       const a=f*PI*1.1-.14+t*.036*life,amp=rand(282+i);
       const x=cos(a)*(deep?136:106)*life,y=11-(deep?54:32)*sin(a)*life;
       g.save();g.translate(x,y);g.rotate(cos(a)*.88-.41+.27*life);g.scale(.78+amp*.45,life*(.61+amp*.69));
       g.globalAlpha*=min(1,life*2);
       g.beginPath();g.moveTo(-18,9);g.bezierCurveTo(-35,-24,-27,-78,27,-107);
       g.quadraticCurveTo(-11,-68,7,-45);g.lineTo(21,-64);g.bezierCurveTo(10,-28,17,-17,28,7);
       g.quadraticCurveTo(-5,15,-18,9);fill(deep?shell:bone);stroke('#15142b',2);
       g.beginPath();g.moveTo(-14,4);g.bezierCurveTo(-30,-33,-17,-69,17,-95);
       g.bezierCurveTo(-13,-62,-16,-39,2,7);fill(deep?'#254255bf':'#25233cab');
       g.beginPath();g.moveTo(-21,-28);g.quadraticCurveTo(-22,-66,16,-97);stroke(deep?'#86cfc3':'#cfc595',1.39);
       for(let j=0;j<4;j++){
         g.beginPath();g.moveTo(-18,-12-11*j);g.quadraticCurveTo(-11,-5-11*j,7-2*j,-10-10*j);stroke('#1a153890',1.66)
       }
       g.restore()
     }
   }
   // A carapace with layered bent plates closes around the well. A current
   // pulls fragments up through the aperture as the pressure releases.
   function well(){
     const a=fade(u,.096,.332,.607,.825);
     if(a<.01)return;
     const swell=step(.18,.426);
     g.save();g.translate(0,12);
     g.globalAlpha*=min(1,.27+a);g.scale(.37+a*.68,.46+.63*a);
     fog(0,-5,170,108,'#10233e');
     const wash=shade(-63,-56,91,23,'#214166','#172239','#0d1127','#17273d');
     dot(0,-4,115,deep?67:45,0,wash);
     const color=deep?'#3dd8b1':'#86cec1',bevel=deep?'#337584':'#557480';
     const n=high?18:12,t0=t*.039;
     const plate=shade(-5,-85,10,-7,bevel,'#224562','#16273f','#0c1b32');
     for(let k=0;k<n;k++){
       const b=t0+k*tau/n,h=sin(b);
       if(!deep&&h>-.23)continue;
       const extent=.46+.54*swell+.11*sin(b*5+3*t0);
       const x=(79+8*sin(k*6.74))*cos(b)*extent,y=54*h*extent;
       g.save();g.translate(x,y);g.rotate(b+PI*.57+.31*sin(k*8.53));
       g.scale(1+.16*rand(k),.45+.52*rand(k+17));g.translate(0,31);
       g.beginPath();g.moveTo(-28,-13);g.bezierCurveTo(-33,-32,-16,-71,4,-76);
       g.quadraticCurveTo(23,-67,32,-27);g.lineTo(18,-11);g.quadraticCurveTo(-14,2,-28,-13);
       fill(plate);stroke('#13213c',2);
       g.beginPath();g.moveTo(-25,-17);g.quadraticCurveTo(-22,-57,4,-76);g.quadraticCurveTo(-13,-68,-7,-13);
       fill('#8ba79133');
       g.beginPath();g.moveTo(-2,-71);g.quadraticCurveTo(-18,-56,-20,-36);stroke('#afdacc85',1.48);
       for(let j=1;j<4;j++){
         g.beginPath();g.moveTo(-19+j*3,-26-j*9);g.lineTo(-9+j*3,-20-j*9);g.lineTo(12,-27-j*9);stroke('#120d30a8',2.1)
       }
       g.restore()
     }
     g.scale(deep?1:1.39,deep?.65:.46);
     const well=42+(deep?22:44)*swell-39*dive;
     const pool=g.createRadialGradient(0,0,1,0,0,well);
     pool.addColorStop(0,'#0d1027');pool.addColorStop(.46,'#191634');pool.addColorStop(.79,'#15435d');
     pool.addColorStop(.92,deep?'#358f81':'#527c90');pool.addColorStop(1,'#173550');
     dot(0,0,well+3,well+1,.13,pool);stroke('#0c102d95',4);
     for(let k=0;k<n;k++){
       const b=k*2.4+t*2.6,r=well*(.5+.5*rand(381+k)),f=1.14+rand(24+k);
       g.beginPath();
       for(let i=0;i<12;i++){
         const theta=b+f*i/11,v=r*(1-.31*i/11);
         g.lineTo(v*cos(theta),v*sin(theta))
       }
       stroke(k%3?color+'71':'#0f192faf',k%3?.98:3.8)
     }
     g.restore();
     // Silhouettes break the surface and stream back toward the summoning rank.
     for(let j=0;j<5;j++){
       const f=(u-.278-rand(7+j)*.195)/.375;
       if(f<=0||f>=1)continue;
       const w=sin(PI*f),h=-32-f*118,x=(j-2)*67*f+sin(j*4+9*f)*17;
       g.save();g.globalAlpha*=w*.91;
       g.beginPath();g.moveTo(0,9);g.bezierCurveTo(x*.78,15,x-8,h+22,x-14*w,h);
       g.quadraticCurveTo(x,h-18*w,x+11*w,h);g.bezierCurveTo(x+16,h+12,x*.65,9,0,9);
       fill(shade(x,h,0,9,color+'bf',bevel+'97','#29589909'));
       g.beginPath();g.moveTo(2,2);g.bezierCurveTo(x*.81,-7,x-18,h+14,x+2*w,h-17*w);
       g.quadraticCurveTo(x+15*w,h-3*w,x+3*w,h+22*w);g.lineTo(x,h-3*w);
       g.quadraticCurveTo(x+3*w,h+15,0,9);
       fill(shade(x,h,0,9,'#b8d7a887',color+'4e','#20344510'));
       g.restore()
     }
   }
   // Underwater bubbles and drops share a launch vector. At the surface
   // they cease to float and fall into the trough.
   function spray(){
     const cold=sea||crest,n=high?49:23;
     const ink=cold?'#397989c7':'#442044ce',spec=cold?'#8bddd8df':'#db867eac';
     for(let j=0;j<n;j++){
       const f=(u-.149-.29*rand(j+621))/.47;if(f<=0||f>=1)continue;
       const h=sin(PI*f),d=j%2?1:-1,b=rand(j+7),r=rand(j+333);
       const x=d*(31+(90+245*b)*(1-(1-f)**2)),y=28+82*(rand(j)-.38)*f-(45+130*r)*4*f*(1-f);
       const w=h*(.8+2.77*rand(66+j)),rot=atan2((f-.5)*265,d*124);
       dot(x,y,w*1.62,w,rot,ink);dot(x-.4*w,y-.38*w,w*.78,w*.29,rot,spec)
     }
   }
   // The artwork never mutates the board or resolves a card effect.
   g.save();g.globalAlpha*=breath;
   g.scale(s<0?-1:1,1);g.lineCap='round';g.lineJoin='round';
   undertow();
   if(!crest){
     if(!sea||deep)limb(2,false,true);limb(3,false,true)
   }
   if(sea)ribs();
   if(crest)surge();
   if(!crest){
     limb(0,false,false);if(!unbound&&(!sea||deep))limb(1,false,false)
   }
   if(crest||deep){
     limb(4,true,false);limb(5,true,false)
   }
   if(!sea)maw();else well();
   if(unbound)fetters();
   spray();
   g.restore()
 }
 return {paint}
})();
