// Motions painted from the subject's pose. Distances are in tabletop units.
// The cook's spoon and its reflection share one orbit. The breath is formed
// by successive cross sections of a tapering, curling jet.
const StageAction=(()=>{
 const keys='soup dreamfire seedfire greenflame palm punch lance sludge camera needle gavel palette candle'.split(' ');
 const {PI,sin,cos,abs,max,min,pow}=Math,{tau,hash,sat,ease,smooth,fade}=StageBrush;
 const paths=new Map;
 function paint(key,g,u,s,P,seed,detail=1,plan={}){
   const t=u*tau,rnd=i=>hash(seed+709*i)/4294967296;
   const D='#261a26',bronze='#af612b',H='#ffdfa0',cream='#fff5d0',iron='#6e8798',wood='#733322';
   const step=(a,b)=>smooth((u-a)/(b-a)),release=step(.71,1),enter=ease(u/.29),beat=sin(PI*sat((u-.42)/.22));
   function at(x,y,a,fn,z=1,h=z){g.save();g.translate(x,y);g.rotate(a);g.scale(z,h);fn();g.restore()}
   function tint(k,fn){if(k>0){g.save();g.globalAlpha*=sat(k);fn();g.restore()}}
   const grad=(x,y,X,Y,...p)=>{const a=g.createLinearGradient(x,y,X,Y);p.forEach((c,i)=>a.addColorStop(i/(p.length-1),c));return a};
   const brass=(x,X)=>grad(x,0,X,0,wood,'#f5ba52',cream,bronze,'#592717');
   const metal=(x,X)=>grad(x,0,X,0,'#282434',iron,'#e7efea','#91a4ac','#3e3542');
   function block(path,fill,edge=D,width=2){
     if(fill){g.fillStyle=fill;if(path)g.fill(path);else g.fill()}
     if(edge){g.strokeStyle=edge;g.lineWidth=width;if(path)g.stroke(path);else g.stroke()}
   }
   function art(d,...inks){if(!paths.has(d))paths.set(d,new Path2D(d));block(paths.get(d),...inks)}
   function oval(x,y,w,h,...inks){g.beginPath();g.ellipse(x,y,w,h,0,0,tau);block(null,...inks)}
   function line(color,w,...xy){
     g.beginPath();for(let j=0;j<xy.length;j+=2)g.lineTo(xy[j],xy[j+1]);block(null,null,color,w)
   }
   function poly(c,...xy){
     g.beginPath();for(let j=0;j<xy.length;j+=2)g.lineTo(xy[j],xy[j+1]);g.closePath();block(null,c)
   }
   function bubble(x,y,z){
     oval(x,y,z,z*.84,'#638a24','#b7e33f',1.4);
     oval(x-z*.25,y-z*.29,z*.49,z*.21,'#efffa2',null)
   }
   function steam(x,y,z,phi){
     tint(.48*sin(PI*phi),()=>{
       g.beginPath();g.moveTo(x,y-12*phi);
       g.bezierCurveTo(x+34*z*cos(t+phi),y-48*phi,x-46*z,y-61*phi,x+16*z,y-109*phi);
       block(null,null,'#eeffd0',1+6*phi)
     })
   }
   function leaf(x,y,z,a,c){
     at(x,y,a,()=>{
       art('M-17 0Q-4-20 19-3Q6 16-17 0Z',c,'#204b30',1);
       art('M-19 1Q-8-1 11-3',null,'#edf5a4',1)
     },z)
   }
   function soup(){
     const a=2.25*t-1.05,stir=1-step(.61,.76);
     const scoop=sin(PI*sat((u-.59)/.38));
     const x=65*cos(a)*stir+48*(1-stir),y=-13+19*sin(a)*stir-85*scoop;
     // Logs sit behind the cast-iron belly. Ember movement is slow at the base.
     at(0,130*(1-enter)+68*release,0,()=>{
       oval(0,112,174,22,'#5224138f',null);
       for(let d of [-1,1])at(0,105,.113*d,()=>{
         poly(wood,-136,-10,119,-14,130,10,-139,12);oval(-136,1,12,11,bronze);oval(-135,1,7,6,wood);
         line(bronze,3,-112,-2,112,-7)
       });
       for(let j=-6;j<=6;j++)at(j*18,107+6*sin(j),.33*sin(j*6+t*2),()=>{
         art('M-13 0Q-27-17-12-32Q-15-22-8-25Q-11-49 9-63Q4-45 14-37Q25-19 10 4Z',grad(0,0,0,-53,'#ffec86','#fc8324','#da311b'),null)
       },.77,.71+.4*sin(j*7+t*5));
       for(const d of [-1,1])at(0,0,0,()=>{
         art('M99 1C159-12 153 31 110 48',null,D,17);art('M99-1C152-9 148 28 110 44',null,iron,6)
       },d,1);
       art('M-124-10C-117 73-80 103 0 105C77 106 114 66 124-10Z',
         grad(-2,-12,9,103,'#282128','#52404a','#302637','#191527','#a94e22'),D,4);
       art('M-92 41Q-69 80-33 85',null,'#a28b806e',6);
       for(const d of [-1,1])oval(101*d,32,5,6,brass(101*d-5,101*d+5));
       oval(0,-8,129,51,'#221d29',bronze,5);oval(0,-11,126,50,'#383343',iron,3);
       oval(0,-14,115,42,grad(-96,-41,39,33,'#3c6720','#8cc624','#d3ed48','#69902a'),'#23222a',5);
       // The eddies turn around the spoon's bowl, not the pot's exterior.
       at(0,-13,0,()=>{
         for(let k=0;k<5;k++){
           const r=21+16*k;
           g.beginPath();g.ellipse(0,0,r,r,0,a-.8*k,a+3-.8*k);
           block(null,null,k%2?'#679421':'#d9f464',4)
         }
       },1,.34);
       for(let j=0;j<10;j++){
         const b=a*.63+j*2.4,f=(u*2.6+rnd(j))%1;
         const xx=96*cos(b),yy=-12+29*sin(b);
         if(j%3===0)leaf(xx,yy,.74,b,'#5d922d');
         else if(j===1)at(xx*.7,yy,b,()=>{oval(0,0,11,8,cream,wood);oval(0,0,6,6,'#d84522');oval(1,0,2,3,D)});
         else bubble(xx,yy-8*f,1+6*sin(PI*f))
       }
       // A hooked, spotted tentacle hangs over the front left rim.
       art('M-75 2C-110-22-141 9-121 36Q-103 56-132 57C-94 67-95 40-107 26Q-113 6-83 19Z',
         grad(-130,12,-69,46,'#47223f','#a45592','#481f53'),D,2.5);
       for(let j=0;j<4;j++)oval(-116+4*sin(j*1.3),17+8*j,2.7,2,'#e59fbb','#762957',1);
       at(x,y,-.47-.19*sin(a),()=>{
         art('M-5-4L-6-104Q-19-135 2-139Q22-135 6-105L5-2Z',brass(-14,13),wood,3);
         oval(0,-121,7,12,wood,bronze,1);
         oval(0,0,18,24,grad(-11,-14,21,16,'#e9b45d','#954316',wood),D);
         oval(-1,-2,13,17,'#672e1a',bronze,1);
         oval(-1,3,12,11+scoop*4,'#8fc72e','#ccf136',1)
       },1,.75-.23*scoop);
       if(scoop>0)for(let j=0;j<3;j++){
         const fall=(u*7+.3*j)%1;
         oval(x-6+j*6,y+12+(66*scoop)*fall*fall,3,5+3*fall,'#a8ca29','#849d24',1)
       }
       for(let j=0;j<7;j++){
         const f=(u*2+.145*j)%1;
         steam(25*(j-3),-29,j%2?-1:1,f);
         if(f<.72)bubble(69*(j%2?1:-1)+j*5,-36-74*f,3+f*6)
       }
     })
   }
   function breath(){
     const down=key==='seedfire',classic=key==='dreamfire';
     const light=down?'#eaf78a':classic?'#e2ffb3':'#e0ff77';
     const edge=down?'#53ac28':classic?'#094f35':'#125334',body=down?'#bccd25':classic?'#48d850':'#6cc332';
     const inhaling=step(.03,.25),blast=ease((u-.265)/.32),stop=step(.59,.88);
     const rootX=down?0:-225,rootY=down?-92:36,angle=down?PI*.53:classic?-.134:-.23;
     // Draw charged air from the sides into the mouth.
     for(let j=0;j<12;j++){
       const a=j*tau/12+.9*inhaling;
       const r=22+(1-inhaling)*(72+74*rnd(j));
       tint(sin(PI*inhaling),()=>leaf(rootX+r*cos(a),rootY+r*.62*sin(a),.38+.45*rnd(3*j),a,body))
     }
     // A spray of layered, curling tongues breaks the leading edge.
     at(rootX,rootY,angle,()=>{
       if(blast>stop){
         const length=down?179:classic?528:387;
         const sample=(v,k,side)=>{
           let b=(.85+.15*sin(t*8-13*v))*sin(PI*v),sway=sin(9*v-5*t+seed%6)*16*v+sin(13*v+t*3)*5*v;
           let width=(down?51:classic?44:68)*(.16+v*.75)*k*(.71+.23*sin(v*21-6*t+side))*(.7+.5*b);
           const progress=(v-stop)/max(.0001,blast-stop);
           const tip=smooth((progress-.71)/.29),neck=smooth(progress/.115);
           const trail=(down?27:71)*tip*(1.13-k*.74+side*.23);
           return [length*v-trail,sway+side*width*neck*(1-tip**3)]
         };
         for(const [z,c] of [[1.52,edge],[1.19,body],[.78,light],[.32,'#fff6cc']]){
           g.beginPath();
           for(let i=0;i<=60;i++)g.lineTo(...sample(stop+(blast-stop)*i/60,z,-1));
           for(let i=60;i>=0;i--)g.lineTo(...sample(stop+(blast-stop)*i/60,z,1));
           block(null,c,null)
         }
         for(let j=0;j<23;j++){
           const q=rnd(j+21),f=(t*1.36+q*19)%1,d=j%2?-1:1;
           const xx=(.83+.18*rnd(j+1))*length*blast,yy=d*(10+q*(down?25:55));
           tint(sin(PI*f)*(1-stop),()=>at(xx-10*f,yy*f,d*(.25+.49*q+.21*sin(t*3+j)),()=>{
             art('M-89 8Q-62-10-39-4Q-16 0 3-17Q21-39 36-29Q17-28 7-4Q-3 13-20 16Q-61 14-89 8Z',j%4===2?light:j%4===1?edge:body,null)
           },(.46+.64*f)*blast*(down?.75:1),.41+q))
         }
         for(let j=0;j<28;j++){
           const f=(u*3.1+rnd(j+4))%1,v=mix(stop,blast,f),d=j%2?1:-1;
           const [x,y]=sample(v,1.25+1.5*rnd(j),d);
           tint(sin(PI*f),()=>at(x,y,d*(.2+.43*f),()=>{
             art('M-46 0Q-7-8 6-4Q33-4 38-13Q42 5 19 6Q6 8-46 0Z',j%3?body:light,null)
           },(.15+.74*v)*(down?.6:1),.37+v))
         }
       }
     });
     // The emerald form makes two shoots and opens the wings of a butterfly.
     if(down)for(const d of [-1,1]){
       const k=ease((u-.39)/.39);
       at(0,71,0,()=>{
         g.beginPath();g.moveTo(0,0);g.bezierCurveTo(61,-24,94,30,196,-89);block(null,null,'#376327',8);
         for(let j=0;j<8;j++)leaf(22*j+23,-j*j*1.42+5,1.4-j*.08,j%2?.55:-1.25,j%2?'#89bd3b':'#b7cf51');
         at(208+51*stop,-102-72*stop,-.54,()=>{
           for(let j of [-1,1])at(0,0,0,()=>{
             oval(8,-7,11,8,d>0?'#ea5653':'#ffb327',D,1);oval(5,4,6,5,cream,D,1)
           },j*(.16+abs(cos(31*u))),1);
           line(D,2,0,-11,0,8)
         })
       },d*k,k)
     }
   }
function mix(a,b,f){return a+(b-a)*f}
   function gesture(){
     const f=step(.09,.45),hit=sin(PI*sat((u-.365)/.23));
     if(key==='lance'){
       // A forked bolt follows the raised point, then jumps to the rim.
       const end=196-153*f;
       const lines=[];
       for(let j=0;j<14;j++)lines.push([-10+18*cos(j*8+seed)+j*2,-169+17*j]);
       for(let i=0;i<3;i++){
         const pts=lines.flatMap(([x,y],j)=>[x+16*sin(t*7+j*5)*i,y]);
         line(i?P[2]:'#634589',12-i*4,...pts);
         line(cream,1.6,...pts);
       }
       at(-36,end,.41,()=>{
         poly(wood,-11,129,-11,-26,12,-26,11,131);
         poly(metal(-29,29),0,-143,34,-32,12,-2,-11,-2,-34,-32);
         poly(brass(-35,35),-46,-27,0,0,46,-27,21,13,-21,13);
         line(H,2,0,-126,0,-19)
       });return
     }
     if(key==='sludge'){
       for(let i=0;i<9;i++){
         const phase=(i+1)*t;
         const x=(i-4)*43,y=14+13*cos(phase),h=48+36*abs(sin(phase*.2));
         oval(x,y,37,h,grad(x-30,y,x+37,y,'#356038','#a5d740','#537527'),'#234428');
         bubble(x+12,y-h*.57,h*.13);
         bubble(x-6,y-h-63*((u*2.1+rnd(i))%1),5)
       }return
     }
     if(key==='palette'){
       const pigments=['#d83142','#fc9c20','#ffd96b','#74bf5d','#308dbc','#3e3882','#942677'];
       for(let i=0;i<7;i++){
         g.beginPath();g.moveTo(-215,103+6*i);g.quadraticCurveTo(57*f,-255+16*i,429*f-215,54+12*i);block(null,null,pigments[i],10)
       }
       at(429*f-215,82*4*(f-.5)**2-32,.75,()=>{
         poly(brass(-9,11),-8,-148,8,-148,11,0,-9,0);poly(wood,-11,-27,11,-26,13,1,-8,38,-18,-3)
       });return
     }
     if(key==='needle'||key==='gavel'||key==='candle'){
       at(0,8*beat-82*(1-f),key==='needle'?1.2:key==='gavel'?-1.3*(1-f)-.92:0,()=>{
         if(key==='gavel'){
           poly(brass(-11,11),-13,-50,13,-50,13,129,-13,129);
           poly(grad(0,-113,0,-26,wood,bronze,H,wood),-118,-112,118,-112,118,-28,-118,-28);
           for(let x of [-96,91])line(H,10,x,-108,x,-34)
         }else if(key==='candle'){
           poly(grad(-49,0,49,0,bronze,H,cream,bronze),-49,-23,49,-23,48,95,-48,95);
           oval(0,-21,49,17,cream,bronze);line(D,5,0,-21,4,-48);
           at(4,-40,.12*cos(23*u),()=>{
             art('M0 0Q-53-21 5-96Q4-68 20-55Q49-23 0 0Z',grad(0,-84,0,0,'#de5120','#f59626',cream),bronze)
           })
         }else{
           line(iron,5,0,-61,0,-159);poly(metal(-31,33),-31,-62,30,-62,32,81,-31,81);
           poly('#9e2448',-23,72,-22,-44+89*f,23,-44+89*f,24,72);
           for(let i=0;i<8;i++)line(D,2,-24,15*i-47,-7,15*i-47);
           line(iron,15,0,68,0,154-61*f);line(D,9,-34,154-61*f,34,154-61*f)
         }
       });return
     }
     if(key==='camera'){
       const dark='#253640';
       at(-155*(1-f),0,.22*(1-f),()=>{
         poly(grad(0,-84,0,87,'#83603e',D,'#564536',dark),-132,-80,132,-80,132,83,-132,83);
         for(let x of [-112,114])line(H,5,x,-80,x,82);
         for(let j=0;j<6;j++)oval(0,0,86-j*9,86-j*9,j%2?dark:brass(-80,80));
         oval(0,0,44,44,grad(-22,-42,20,42,'#428c9c',D,'#416b90'));
         for(let i=0;i<7;i++)at(0,0,i*tau/7,()=>poly(iron,0,-45,34,-27,-13,-30+28*hit,-34,-30));
         oval(95,-45,9,9,'#bf3329');oval(11,-15,11,8,'#f9f6be90',null);
         if(u>.5)at(0,90+61*step(.5,.88),.08,()=>{
           poly(cream,-61,-14,61,-14,61,51,-61,51);poly('#367a7e',-50,-6,50,-6,50,34,-50,34);
           poly('#2b5056',-45,34,-18,5,8,18,21,4,45,34)
         })
       });return
     }
     const punch=key==='punch';
     at((punch?114:0)*(1-f),punch?0:32,-.34+.26*f,()=>{
       const fist=metal(-80,91);
       poly(wood,-72,147,-53,-5,67,-15,82,147);
       oval(0,0,93,87,fist);
       for(let j=0;j<4;j++){
         const h=punch?51:97+24*sin(j);
         at(-58+41*j,-54-.34*(h-50),punch?0:(j-2)*.24,()=>{
           oval(0,0,23,h*.62,metal(-24,25));line(D,4,-19,6,19,6);
           oval(-5,-12,11,10,H,bronze)
         })
       }
       at(-59,17,.9,()=>oval(0,0,35,61,fist));
       poly(brass(-95,96),-96,61,95,61,84,108,-81,108);
       oval(0,83,23,23,bronze);oval(0,83,16,16,P[2]);
       if(!punch){
         const y=-43-59*f;oval(0,y,47,47,grad(-32,y-38,33,y+56,cream,P[2],P[1],P[0]),D);
         oval(-18,y-20,12,7,'#ffffff98',null);
         for(let j=0;j<3;j++)at(0,y,t*1.4+j,()=>oval(0,0,72,22,null,H,2))
       }
     },.56+.41*f+.32*hit)
   }
   g.save();g.lineJoin=g.lineCap='round';g.globalAlpha*=fade(u,0,.1,.83,1);
   if(key==='soup')soup();
   else if(['greenflame','dreamfire','seedfire'].includes(key))breath();
   else gesture();
   g.restore()
 }
 return {keys,paint}
})();
