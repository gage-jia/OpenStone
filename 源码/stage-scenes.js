// Small mechanical theatres. The same normalized clock drives all joints and
// trajectories. No bitmap lighting, card face, strings or independent timer.
const StageScenes=(()=>{
 'use strict';
 const keys='marin biplane explorer rock grimoire court brood workshop fuse duel fangtrap ship'.split(' ');
 const {PI,cos,sin,max,min,abs,floor}=Math,tw=PI*2;
 const sat=x=>max(0,min(1,x)),out=x=>1-(1-sat(x))**3;
 function smooth(x){x=sat(x);return x*x*(3-2*x)}
 const paths=new Map();
 function paint(key,g,u,s,P,seed=42,detail=1){
   if(u<=0||u>=1)return;
   const t=(a,b)=>sat((u-a)/(b-a)),go=(a,b)=>smooth(t(a,b)),pop=(a,b)=>out(t(a,b));
   const a=go(.0,.15),f=go(.73,.99),beat=sin(PI*t(.39,.54)),v=u*tw;
   const D='#25111a',N='#101729',B='#553020',G='#f9be50',I='#fff1ad',W='#fbf6e7',C='#5ff0ed';
   const signs=[-1,1],rand=i=>{const n=sin((seed%13301)+i*324.79)*8736;return n-floor(n)};
   function pose(x,y,r,fn,z=1,h=z){
     if(!z||!h)return;
     g.save();g.translate(x,y);g.rotate(r);g.scale(z,h);fn();g.restore()
   }
   function fade(k,fn){if(k<=0)return;g.save();g.globalAlpha*=sat(k);fn();g.restore()}
   function grad(p,...c){c.forEach((v,i)=>p.addColorStop(i/(c.length-1),v));return p}
   const h=(x,w,...c)=>grad(g.createLinearGradient(x,0,w,0),...c);
   const y=(x,w,...c)=>grad(g.createLinearGradient(0,x,0,w),...c);
   const gold=(l,r)=>h(l,r,'#71351a',G,I,'#cb7421','#753418',G,I,'#984113');
   const brass=(l,r)=>y(l,r,'#733314',I,G,'#d77718','#833b1e');
   const steel=(l,r)=>y(l,r,N,'#8593a3','#f9ffff','#6b8299','#354362',N);
   const wood=(l,r)=>y(l,r,'#461b1a','#cf7042','#91432c','#492028');
   const red=(l,r)=>y(l,r,'#56152c','#ff7046','#e32f22','#941431','#56152c');
   const gem=(x,z,r,...c)=>grad(g.createRadialGradient(x-r*.3,z-r*.41,0,x,z,r),W,...c,N);
   function ink(c,b,w){
     if(c){g.fillStyle=c;g.fill()}
     if(b&&w){g.lineWidth=w;g.strokeStyle=b;g.stroke()}
   }
   function art(d,c,b=D,w=2){
     let p=paths.get(d);
     if(!p){p=new Path2D(d);if(paths.size<320)paths.set(d,p)}
     if(c){g.fillStyle=c;g.fill(p)}
     if(b&&w){g.lineWidth=w;g.strokeStyle=b;g.stroke(p)}
   }
   const line=(d,c,w=1)=>art(d,null,c,w);
   function seg(c,w,...p){
     g.beginPath();g.moveTo(p[0],p[1]);
     for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);ink(null,c,w)
   }
   function oval(x,z,r,q,c,b=D,w=2){
     g.beginPath();g.ellipse(x,z,r,q,0,0,tw);ink(c,b,w)
   }
   function box(x,z,w,l,r,c,b=D,n=2){
     g.beginPath();
     if(g.roundRect)g.roundRect(x,z,w,l,r);else g.rect(x,z,w,l);
     ink(c,b,n)
   }
   function both(fn){for(const d of signs)pose(0,0,0,()=>fn(d),d,1)}
   function spin(n,angle,fn){for(let i=0;i<n;i++)pose(0,0,angle+i*tw/n,()=>fn(i))}
   function star(x,z,r,c,theta=0,b=D){
     pose(x,z,theta,()=>art('M0-10L3-3 10-2 5 3 6 9 0 6-6 9-5 3-10-2-3-3Z',c,b,1.25),r/10)
   }
   function bolt(x,z,r=2.5){
     oval(x,z,r,r,B,D,1);oval(x,z-.5,r*.8,r*.74,G,null);
     oval(x-r*.29,z-r*.49,r*.34,r*.28,W,null)
   }
   function grain(x,z,k=1){
     if(detail<.4)return;
     pose(x,z,0,()=>{
       line('M-17 0C-4 0-7-4 4-2Q10 1 21-1M-21 3Q-9 1-4 3Q3 6 13 2','#3f161997',1.25);
       line('M-8-1Q-2-7 8-2M-14 4L-5 5','#ffc079bf',.95);
       oval(1,1,4,1.6,'#431e1d','#dd863d',.7)
     },k)
   }
   function shade(x,z,r,q){
     pose(x,z,0,()=>oval(0,0,1,1,grad(g.createRadialGradient(0,0,0,0,0,1),'#190e18b0','#21121b7a','#29101b00'),null),r,q)
   }
   function cloud(x,z,r,q,k){
     fade(k,()=>pose(x,z,0,()=>{
       art('M-33 8Q-45-8-26-11Q-26-22-14-19C-5-35 13-31 17-14Q31-17 31-5Q48 2 34 12Q21 22 9 15C1 27-16 22-21 14Q-31 16-33 8Z',y(-30,19,'#fffce3','#e2ceb3','#917f8a','#544757'),'#463139',1);
       line('M-24-10Q-18-18-10-14Q-7-28 5-23M12-12Q21-13 25-7',W,3)
     },r/40,q/27))
   }
   function coin(x,z,r,angle){
     pose(x,z,angle*.31,()=>{
       oval(0,2,13,13,'#a04b16',D,1.7);
       oval(0,0,13,13,brass(-14,13),B,1.6);
       oval(0,0,9,9,'#dc791a',I,1.5);star(0,0,7,I,.2,'#ad591a')
     },r*(.15+.85*abs(cos(angle))),r)
   }
   function silk(x,z,r,zs=1){
     pose(x,z,r,()=>{
       const bend=sin(v*3+r)*.14;
       art('M-8-11C42-48 70 15 110-17L112 12C54 36 45-18-8 16Z',h(0,109,'#6f0b25','#ed2826','#94102b','#f45229','#731125'));
       line('M1-12C44-40 68 20 106-10M1 8C52-23 53 29 108 8',G,1.7);
       pose(107,0,bend,()=>{
         art('M-4 10Q-5-28 34-32L24-18 48-6Q21-15 10 4Q4 11-4 10Z',red(-34,6));
         line('M1 3Q9-19 27-27',I,1.5)
       })
     },zs)
   }
   function chest(){
     const open=go(.16,.36)*(1-go(.67,.86)),lift=pop(.25,.49)*(1-go(.6,.79));
     shade(0,51,127,21);
     both(d=>pose(67,9,-.23+sin(v*1.8)*.2,()=>silk(0,0,-.12,1.07),pop(.02,.28)*(1-f),.92));
     // The lid folds about the rear hinge, showing its padded underside.
     pose(0,-15-9*open,0,()=>{
       art('M-89 5L-82-40Q0-75 82-40L89 5Z',wood(-59,5),D,4);
       fade(open,()=>art('M-78-2L-73-34Q0-62 73-34L78-2Z',red(-56,3),G,2));
       line('M-68-28Q0-53 68-28M-66-14Q0-36 66-14','#fda753',1.5);
       both(()=>{art('M45 1L44-53L61-50L65 2Z',gold(42,65));bolt(54,-39);bolt(54,-10)});
       star(0,-26,14,brass(-40,-9),0,B)
     },1,.9-.59*sin(PI*open)+.18*open);
     fade(open*2,()=>{
       oval(0,-16,90,15*open,'#441821',G,4);
       for(let i=0;i<15;i++)coin((i%9-4)*17,-13-(i%3)*5*open,.8*open,i*.67)
     });
     for(let i=0;i<(detail<.5?9:16);i++){
       const p=t(.22+rand(i)*.14,.79+rand(i+5)*.16);
       if(p<=0||p>=1)continue;
       coin((i%2?1:-1)*(15+p*(90+rand(2*i)*183)),-21-4*p*(1-p)*(55+78*rand(i+9))+149*p*p,
         (.56+.43*rand(i+23))*(1-p**4),p*(11+i)+i)
     }
     pose(3,-12-10*lift,.95-.65*lift-.24*sin(v),()=>{
       box(-8,-110,16,114,6,gold(-8,8));box(-6,-78,12,66,3,h(-6,6,'#10123c','#665ace','#25255a'));
       for(let i=0;i<4;i++)seg(G,3,-6,-63+i*15,6,-68+i*15);
       star(0,-116,32,gold(-26,26),.22);star(0,-116,21,'#7335ae',.22,B);
       oval(0,-116,10,10,gem(0,-116,10,C,'#086f90'),I,2)
     },lift*.8);
     art('M-91-17Q0-3 91-17L83 43Q0 63-83 43Z',wood(-23,52),D,4);
     line('M-81 7Q0 20 81 7M-81 23Q0 38 81 23','#33141c',2.4);
     line('M-78 11Q0 24 78 11M-67 32Q-40 38-29 34','#e38744',1.4);
     grain(-37,20,.84);grain(25,37,.74);grain(75,1,.54);
     art('M-94-20Q0-6 94-20L92-7Q0 6-92-7ZM-86 36Q0 55 86 36L83 49Q0 66-83 49Z',gold(-95,95));
     both(()=>{art('M49-14L68-17 64 50 45 52Z',gold(45,69));bolt(57,-6,3.5);bolt(54,43,3.5)});
     art('M-19-13L19-13 17 18 0 31-17 18Z',brass(-16,31),D,3);oval(0,2,5,5,D);seg(D,6,0,5,0,13)
   }
   function biplane(){
     const flight=t(.02,.78),flightX=-585+1180*flight;
     const altitude=x=>-25+27*sin(x*tw+.52);
     const drop=t(.34,.83),x=flightX-26;
     const puffs=detail<.5?10:15;
     for(let i=0;i<puffs;i++){
       const j=i/puffs,age=flight-.1-.24*j;
       cloud(x-114-249*j,altitude(age)+9*sin(j*16+v*2)-j*18,(12+j*43)*(.88+.24*rand(i)),8+j*34,(1-j)*.76)
     }
     pose(flightX,altitude(flight),.17*cos(flight*tw+.52),()=>{
       // Undercarriage and rear wing.
       art('M-118-7Q-114-52-136-55L-103-60Q-90-56-78-13Z',red(-55,-4));
       art('M-146-1L-111-12-63-3-96 7-138 9Z',brass(-12,11));
       for(const i of [-1,1]){
         seg(D,7,22,17,34+i*17,45,61,15);seg('#98a3a4',3,22,17,34+i*17,45,61,15);
         oval(34+i*17,46,13,14,'#242133',D,3);bolt(34+i*17,46,7)
       }
       art('M-5-20C-8-48 25-46 35-25L40-7Z',h(-6,38,'#13404a','#87dcd2',W,'#176678'),B,3);
       art('M-124-8L-23-23Q-9-2 13-24L71-25Q97-6 70 24Q-25 35-124 3Z',wood(-28,27),D,4);
       line('M-105-4Q-67-2-27-13M-105 1Q-47 9 4 7M18-13L62-16M47-10L67-12','#f89b56',1.5);
       grain(-56,-3,.92);grain(15,-17,.64);
       art('M-83-12L-72-13-65 14-76 10ZM-54-18L-43-19-30 20-43 17Z',brass(-17,25));
       box(51,-27,26,54,7,steel(-26,30));box(44,-27,11,54,3,brass(-26,24));
       for(let i=-2;i<=2;i++)bolt(64,10*i);
       oval(12,0,19,18,'#25616a',I,2);star(12,0,13,I,.2);
       // Upper and lower wings share diagonal tension rods.
       for(const x of [-48,33]){
         seg(N,5,x-22,-43,x+23,30);seg(G,2,x-22,-43,x+23,30);
         seg(N,3,x+18,-43,x-16,30)
       }
       for(let i of [-1,1])pose(7,i===1?28:-49,0,()=>{
         art('M-117 0Q-124-16-87-16L77-12Q115-9 112 1Q111 10 78 11L-91 9Q-118 8-117 0Z',red(-16,11),D,3);
         line('M-103-7L91-4M-83 4L79 6',G,2);
         for(let k=-4;k<=4;k++)seg('#651528',1.5,k*19,-11,k*19+5,5);
         bolt(76,0);bolt(-94,0)
       },1,i===1?.8:1);
       // The apparent ellipse is the projected plane of the spinning prop.
       pose(93,0,0,()=>{
         oval(0,0,64,64,'#ffe4c024','#fff7cb87',2);
         spin(3,v*7,()=>{art('M-5-5Q-19-63-4-66Q9-67 5-6Z',brass(-67,2),D,3);seg('#eb451f',7,-7,-54,5,-54)})
       },.36,1);
       oval(89,0,15,12,gem(89,0,15,G,'#bf661c'));bolt(99,-1,5)
     },1.03);
     if(!drop)return;
     const lift=pop(.34,.48);
     pose(-104+106*drop+24*sin(drop*tw),-17+73*drop,.19*sin(drop*8),()=>{
       pose(0,0,0,()=>{
         for(let i=-2;i<=2;i++)seg('#382031',2.4,i*36,-61,i*8,-4);
         for(let i=-2;i<=2;i++)seg('#ffeccc',1,i*36,-61,i*8,-4);
         art('M-74-60C-63-147 61-147 74-60Q55-73 37-56Q18-72 0-56Q-18-72-37-56Q-55-73-74-60Z',
           y(-120,-54,'#245c2f','#b1ed57','#429f43','#154430'),D,3);
         both(()=>{
           art('M0-123Q27-125 37-56Q18-72 0-56Z',h(0,38,'#2d8540','#87d83c','#307a3c'),'#215138',1.3);
           line('M5-121Q43-124 61-68',I,2);
           star(18,-89,11,I,.15,'#3e6c2b');star(48,-83,7,I,.1,'#326537')
         })
       },lift,lift);
       box(-25,-8,50,37,4,wood(-9,29));box(-24,3,48,7,1,red(3,10));box(-5,-9,10,39,1,brass(-9,30));bolt(0,7,5)
     },.49+.44*lift)
   }
   function page(sorcery){
     const paper=h(0,124,'#835131','#edb976','#ffefbc','#e6c68c','#ffedb5','#aa6636');
     art('M0-53Q43-79 122-57L110 59Q57 45 0 69Z',paper,B,2);
     line('M9-48Q43-66 111-50L101 46Q47 35 9 55Z',sorcery?'#633478':'#995333',1.5);
     if(!sorcery)return;
     pose(58,-9,.07,()=>{
       const hue='#482351';
       oval(0,0,32,32,null,hue,2);
       spin(6,u,()=>line('M0-32L10-14 -10-14ZM0-24L0-20',hue,1.9));
       star(0,0,15,'#7a4191',.23,hue)
     });
     line('M20 31L49 27 79 28 88 29M22 37L57 34 73 35','#6e3e36',2)
   }
   function book(sorcery){
     shade(0,59,165,33);
     both(()=>{
       const mat=sorcery?y(-69,72,'#171d45','#5854a3','#121a4b','#363873'):wood(-71,70);
       art('M-4-55Q36-86 130-66L118 74Q61 62 0 84Z',mat,D,4);
       line('M8-54Q49-77 125-61L114 68Q55 56 6 78Z',G,2);
       art('M-1-46Q46-70 124-51L109 66Q40 54 0 76Z',y(-62,77,'#874627','#fbe095','#773a24','#f2c584','#6b331b'),D);
       line('M2 72Q48 53 106 61M2 68Q38 50 110 56','#ffdb97',1.2);
       page(sorcery);
       art('M98-61L128-65 121-33 114-53ZM87 54L113 36 117 70 87 66Z',gold(88,125),B,1.6);bolt(108,58)
     });
     art('M-10 74L12 74 11 90 3 84-9 91Z',red(73,89),D);
     line('M0-55Q-6 2 0 68',B,3);
     if(sorcery)return;
     for(const [x,z,k] of [[-91,-17,.6],[-65,-29,.8],[-42,-20,.57],[16,-27,.46],[91,30,.51]])
       pose(x,z,0,()=>{
         art('M-19 7L0-20 17 7Z','#bc7538','#713e24',1.6);
         art('M0-20L0-4 10 2 17 7Z','#874925',null);
         art('M-9-8L0-20 8-8 2-10-2-5Z','#fff4cf',B,1)
       },k);
     g.save();g.setLineDash([4,5]);g.lineDashOffset=-u*49;
     line('M-91 21Q-42 6-18 20Q24 39 26 3C27-17 42-20 63-18','#913621',2.6);g.restore();
     line('M53-26L72-11M55-10L71-29','#b12126',4);
     line('M-68 33Q-35 40-25 28M15 37Q45 36 49 16Q52 7 80 7','#437573',2)
   }
   function explorer(){
     pose(-12,0,-.08,book);
     const spinTime=pop(.09,.63);
     pose(-98+25*spinTime,-64+78*spinTime,.13,()=>{
       shade(0,40,67,21);
       oval(0,-53,13,15,null,D,8);oval(0,-53,13,15,null,G,4);
       oval(0,3,52,52,wood(-49,56),D,3);oval(0,0,51,51,gold(-50,50),D,3);
       oval(0,0,44,44,y(-46,46,'#1f3434','#246966','#17373f','#13242b'),B,2);
       oval(0,0,38,38,null,G,1.2);
       spin(32,.02,i=>seg(i%4?G:I,i%4?1:2,0,-42,0,i%4?-38:-32));
       spin(8,0,()=>{art('M-5-7L0-28 6-7Z',brass(-30,-7),B,1);line('M0-27L0-11',B,1)});
       pose(0,0,spinTime*tw*1.67+sin(v*4)*.17,()=>{
         art('M0-38L8 0 0 38-8 0Z',W,N,2.5);
         art('M0-38L8 0-8 0Z','#f33723',null);line('M0-34L0 33',B,1);
         bolt(0,0,6)
       });
       line('M-39-3Q-34-28-13-37','#fff4d38a',4)
     },.76+.18*spinTime);
     // Wax seal stays on the path after the handle springs back.
     const press=go(.24,.45),rise=go(.48,.74);
     if(press===1)pose(50,-21,-.13,()=>{
       spin(12,0,()=>oval(0,-20,8,8,'#9f1224',null));
       oval(0,0,24,24,red(-24,24),B,1.4);oval(0,0,19,19,null,'#ffe597',1.8);star(0,0,16,G,.18,B)
     },1+.17*beat);
     fade(1-go(.58,.73),()=>pose(50+33*(1-press),-24-61*(1-press)-87*rise,.22*(1-press)+.48*rise,()=>{
       shade(0,11,37,9);
       art('M-12-12Q-6-29-19-51C-34-87 34-87 19-51Q6-30 12-12Z',h(-23,23,'#321526','#bd5435','#e7a567','#65261e','#311625'),D,3);
       box(-14,-29,28,10,3,gold(-15,15));
       box(-28,-15,56,18,6,gold(-28,28));oval(0,-13,26,4,brass(-17,-8),B,1.5);
       bolt(0,-54,7)
     }))
   }
   function grimoire(){
     const rise=go(.02,.22);
     const pulse=sin(u*16)*.035;
     pose(0,24+8*sin(v),pulse,()=>{
       both(()=>pose(99,-50,.3,()=>silk(0,0,-.15,.76)));
       book(true);
       for(let i=0;i<4;i++){
         const turn=t(.015+i*.095,.21+i*.095);
         if(turn>0&&turn<1)pose(0,-27*sin(PI*turn),0,()=>page(true),cos(PI*turn),1)
       }
       line('M-98 51Q-61 37-16 52M16 52Q66 33 95 51','#ffde76',1.4)
     },.58+.42*rise,.75);
     for(let i=0;i<5;i++){
       const j=i-2,p=t(.19+.056*i,.61+.063*i);
       if(!p||p===1)continue;
       const x=j*(24+96*p),z=10-p*83-57*sin(p*PI);
       pose(x,z,Math.atan2(-83-180*cos(p*PI),j*96),()=>{
         art('M-78-6Q-42 7-18-10Q-4-18 10-6Q21 9-1 15Q-22 18-43 8L-28 7Q-64 5-78-6Z',
           h(-76,12,'#52248500','#783ac9','#9c78fa','#ffac44'),'#411a70',1.5);
         line('M-56-1Q-25 6-10-3M-30 10L-8 9',I,2);
         oval(0,0,13,13,gem(0,0,13,'#ffca50','#ef6412'),B);
         star(0,0,10,I,-p*7,'#bd451c')
       },sin(PI*p)**.45)
     }
   }
   function rock(){
     const riff=sin(u*tw*6),jump=abs(riff);
     both(d=>pose(143*pop(.02,.29),6-14*jump,.18-.12*jump,()=>{
       shade(0,71,61,15);
       box(-47,-64,94,132,9,h(-47,47,'#321827','#914428','#3c1e25','#c15f37'),D,4);
       box(-38,-57,76,113,6,y(-61,52,'#464462','#1c1529','#393045'),B);
       for(let k=-4;k<=4;k++)seg('#5b4e63',1,k*8,-50,k*8,51);
       for(const z of [-27,23])pose(0,z,0,()=>{
         const r=(z<0?22:29)*(1+jump*.089);
         oval(0,0,r,r,steel(-r,r),N,2);
         oval(0,0,r-4,r-4,gem(3,6,r,'#735775','#292039'),N,2);
         oval(0,0,9+jump*3,9+jump*3,brass(-13,11),N)
       });
       for(let x of [-38,38])for(let z of [-56,58])bolt(x,z,3);
       box(-31,56,62,9,2,brass(56,66));for(let i=-2;i<=2;i++)bolt(i*11,61,2);
       for(let i=0;i<6;i++)box(-33,45-i*6,5,4,1,i>jump*6?N:i<4?'#78ee88':G,N,.9)
     },.85));
     for(let i=0;i<7;i++){
       const k=t(.16+i*.047,.56+i*.058),d=i%2?1:-1;
       if(!k||k===1)continue;
       pose(d*(55+153*k),-16-(77+27*sin(i))*k,.43*d+.28*sin(v*4),()=>{
         art('M0 0L0-27 23-35 23-8 18-7 18-25 5-20 5 0Z',brass(-32,0),D,2);
         oval(-2,0,8,6,G,D);oval(16,-8,8,6,I,D)
       },sin(PI*k))
     }
     pose(5,4-11*jump,-.42+.13*riff,()=>{
       shade(-36,51,84,18);
       art('M9-15Q2-33 19-48Q-7-54-32-39L-86-69-72-26Q-122-9-102 28C-83 73-33 43-19 28Q22 49 31 17Q4 22 9-15Z',
         red(-55,54),D,5);
       line('M8-46Q-9-46-32-31L-77-57-67-24Q-110-2-95 26Q-70 60-21 23L5 28',G,3);
       art('M-75-26L-24-14 8 16-22 18-15 33-76 4-46 6Z',brass(-29,28),B);
       box(-15,-9,129,19,3,wood(-10,11),G,2);
       for(let j=0;j<13;j++)seg('#dbc293',1.5,-12+j*9,-9,-12+j*9,9);
       art('M100-9L135-19 142-7 125 13 100 9Z',red(-18,12),B,2);
       for(let j=0;j<4;j++)bolt(108+8*j,-7-2*j,3);
       for(let x of [-66,-39,-16])box(x,-13,10,26,2,steel(-14,14));
       for(let j=-2;j<=2;j++)seg('#fff8d8',1,-62,j*3,-33,j*3+riff*(2+j*.38),13,j*3,120,j*2);
       pose(-49+20*riff,18*riff,-.38,()=>art('M-9-3Q0-12 9-3L2 12Q0 15-9-3Z','#ddf6ff',N,1.6));
       for(let k=0;k<3;k++)bolt(-76+k*14,27-k*3,4)
     })
   }
   function court(){
     const velvet=(l,r)=>h(l,r,'#230c17','#651224','#350b1b','#922839','#3f0c21','#76162f','#2f0a15','#540e26','#190e1b');
     const gild=(l,r)=>h(l,r,'#3c1f19','#a9652d','#403029','#d8a958','#ffffcf','#9e6229','#53311e','#b37834','#3c1c17');
     const split=go(.07,.38),landing=t(.17,.45);
     both(()=>{
       pose(55+split*85,0,0,()=>{
         art('M-66-99L67-93 68 84Q43 70 17 85L-37 74Q-4-6-66-99Z',velvet(-55,68),D,3);
         line('M-60-96Q-5-6-32 69L16 79Q42 64 62 77',G,3);
         line('M-37-91Q0-6-9 74M33-92Q5-36 30 67','#bd713c',1.1);
         art('M-10-6Q39 2 69-20L69-7Q35 13-9 5Z',brass(-18,11),D,1.5);
         seg(G,3,-7,1,-19,32);bolt(-19,31,6);
         art('M-23 35L-13 35-9 55-29 55Z',gold(-28,-9),B)
       },1.03);
       pose(0,-93,0,()=>{
         art('M-7 0Q72 72 202 9L202-19-9-19Z',velvet(-9,204));
         line('M-7-7Q72 64 201 3M-7-15Q54 37 188 4',G,2)
       })
     });
     shade(0,74,133,21);
     pose(0,55+7*beat,0,()=>{
       art('M-106-21Q-59-4 0-17Q48-10 106-20Q89 0 108 26Q48 14 0 27Q-47 13-107 26Q-89 3-106-21Z',velvet(-102,102),D,3);
       line('M-97 4Q0 16 97 4',G,3);
       both(()=>{bolt(104,23,5);seg(G,3,105,24,101,41)})
     });
     pose(0,-96+105*landing**2+9*beat-6*sin(t(.45,.58)*PI),.33*(1-landing)+.03*beat,()=>{
       oval(0,6,69,27,red(-23,33),B,3);
       art('M-68 37L-88-38-48-3-40-46-18-8 0-66 18-8 40-46 48-3 88-38 68 37Q0 52-68 37Z',gild(-90,90),D,3.6);
       art('M-68 15Q0 30 68 15L68 36Q0 51-68 36Z',brass(15,45),B,2);
       for(let i=-3;i<=3;i++)bolt(i*20,33-i*i*.78,4);
       both(()=>{line('M4-56L20-3 40-37 53 5 84-34M19 15L28-4 40-21 48 12 74-17M9 15Q17 7 26 11Q41 19 60 11L79-19','#51311c',3);
         art('M31 14L20 10 37-20 46 8 38 17Z',gild(22,48),B,1);
         art('M34 12L27 5 37-11 42 5Z',gem(35,3,13,'#9a182a','#331026'),B,1);
         line('M71 12L78-13 64 1M32 20Q49 23 65 15','#f3d696',1.6);
         art('M87-52L94-35 86-28 80-37Z',gild(80,95),B,1);
         art('M40-60L48-44 40-39 34-43Z',gild(34,48),B,1)});
       art('M0-86L11-66 0-54-11-66Z',gild(-11,11),B);
       art('M0-78L6-66 0-61-6-66Z','#880e26',B,1);
       art('M0-42L20-2 0 22-20-2Z',red(-42,21),B,3);
       art('M0-38L-2-5-15-2Z','#ffad76',null);
       art('M0-38L16-3 0 18-3-6Z','#540819',null);
       art('M0 18L16-3-3-6Z','#a31631',null);
       line('M0-39L18-2 0 20-18-2Z',I,1.5)
     })
   }
   function brood(){
     const crack=pop(.24,.45),wing=pop(.28,.47)*(1-go(.69,.91));
     const emerald=y(-54,65,'#122c38','#39a5a5','#7bec9e','#167868','#0a2533');
     shade(0,74,158,24);
     both(()=>{
       for(let i=0;i<5;i++)pose(13+i*19,56-.6*i,.26*i+crack*.24,()=>{
         art('M0 10C-10-20-16-58 0-76C3-47 30-25 0 10Z',h(-10,14,'#224739','#7a983c','#4d7a35','#1c4a32'),D);
         line('M0 7Q4-15-1-59','#ecce77',1.6)
       },.78);
       pose(16,-1,-.16+.22*sin(v*3)*wing,()=>{
         art('M-1 19L23-27 69-60 164-53Q126-37 122-8Q91-18 83 14Q60-1 47 34Q29 18-1 19Z',
           h(18,158,'#3a1633','#be4026','#e98c41','#882331','#f15d31'),D,3);
         art('M-6 14Q31-69 66-63L75-82 81-62Q132-73 174-55Q117-53 70-48Q38-32 9 17Z',
           y(-83,-4,'#f5dd77','#339488','#17353e','#a6e078'),N,3);
         line('M65-54Q73-30 82 12M66-53Q112-42 122-9M62-51Q41-7 46 30',B,5);
         line('M65-54Q73-30 82 12M66-53Q112-42 122-9M62-51Q41-7 46 30','#f4b050',2);
         bolt(69,-55,5)
       },wing,wing*(.91+.11*sin(v*4)))
     });
     pose(0,5-45*crack,0,()=>{
       both(()=>{
         art('M13-22Q38-48 31-67Q55-47 32-6Z',brass(-66,-8),D,2.5);
         art('M26-19Q64-39 52-32L43-17 60-17 33 11Z',emerald,D)
       });
       art('M-30 16Q-50-31-12-33L0-43 13-33Q48-29 30 15L19 33-19 33Z',emerald,N,3);
       both(()=>{
         art('M6-4Q15-14 30-10Q14 10 6-4Z',I,N,2);oval(16,-6,2,4,N,null);
         line('M4-9L32-18','#154e46',4)
       });
       oval(0,16,26,14,y(3,28,'#ace9a4','#347b68','#245850'),N);
       for(const d of signs)oval(d*10,15,4,3,N,null)
     },crack);
     const egg=y(-65,60,'#3c1242','#b43861','#ed6581','#a6243c','#551c44');
     art('M-53-1L-33 10-20-5-7 17 10-4 24 10 38-1 51 4Q53 68 0 68Q-56 68-53-1Z',egg,D,3);
     line('M-51 2L-33 13-20-1-7 20 10-1 24 13 38 2 49 6','#ffce90',2);
     pose(-109*crack**2,45*crack**2-49*sin(PI*crack),-1.49*crack,()=>{
       art('M-53-1Q0-143 51 4L38-1 24 10 10-4-7 17-20-5-33 10Z',egg,D,3);
       line('M-37-21Q-25-50-9-56','#ffc1a8',4);
       for(const i of [-1,1])oval(i*14,-24+7*i,6,9,'#75223e',G,1.5)
     },1-.53*crack);
     for(let i=-4;i<=4;i++)coin(i*24,52+13*cos(i*.55),.82+(i%2)*.19,i*.34);
     both(()=>pose(31,2+sin(v*3)*3,0,()=>{
       for(let i=0;i<3;i++)pose(i*8,0,.13*i,()=>art('M-4-4Q4-12 6 0L0 15Z',brass(-7,14),D))
     },wing))
   }
   function cog(x,z,r,turn){
     pose(x,z,turn,()=>{
       spin(12,0,()=>box(-3.8,-33,7.6,11,1,'#c07a31',D,1.9));
       oval(0,0,27,27,brass(-29,29),B,2.6);oval(0,0,20,20,N,G,2);
       spin(6,0,()=>seg(G,4,0,-4,0,-19));
       oval(0,0,9,9,steel(-9,9),D);bolt(0,0,5)
     },r)
   }
   function workshop(){
     const close=go(.06,.43),back=go(.56,.85);
     shade(0,75,159,23);
     both(()=>{
       const dx=105*(1-close)+142*back;
       pose(dx,0,0,()=>{
         // Spring-loaded shoulder, piston and two opposed tongs.
         box(76,-17,124,34,8,steel(-17,18),D,3);
         for(let i=0;i<8;i++)box(93+i*10,-21,5,42,2,brass(-21,21));
         box(156,-28,47,56,7,steel(-28,28),N,3);
         for(const d of signs)pose(90,9*d,.68*d*(1-close+back),()=>{
           art('M11-13L-21-37-51-33-57-17-47-21-19-18-6 5Z',steel(-37,5),N,4);
           line('M-46-29L-20-29-6-17',G,2)
         },1,d);
         cog(89,0,.63,v*2)
       });
       cog(44+dx*.74,-33,.93,-v*1.3);
       cog(63+dx*.74,23,.81,v*1.5);
       pose(19+dx*.48,-52,.35,()=>{
         seg(N,7,0,0,0,-36);seg(G,2,0,0,0,-36);
         oval(0,-39,8,8,gem(0,-39,8,G,'#e7331b'))
       })
     });
     pose(0,0,.07*sin(v*3),()=>{
       box(-55,-55,110,114,22,steel(-62,68),N,4);
       box(-45,-46,90,89,13,h(-47,45,'#722e1d','#d05918','#ff9d38','#9e3822'),D,3);
       for(const d of signs)for(const j of signs)bolt(j*44,d*46,4);
       box(-27,41,54,12,3,N);
       for(let i=-2;i<=2;i++)seg('#9ab9be',3,i*9,43,i*9,50);
       oval(0,-5,38,38,gold(-39,39),N,3);
       oval(0,-5,31,31,gem(0,-5,31,'#61eabb','#19759a'),N,3);
       const awake=go(.39,.52)*(1-go(.68,.8));
       oval(11*awake*sin(u*22),-5,12,20,N,I,2);
       oval(2,-14,6,5,W,null);
       pose(0,-5,v,()=>spin(8,0,()=>{
         pose(0,-3-22*awake,.23,()=>art('M-2 6L-14-12-11-26 10-28 12-20 4 4Z',steel(-28,4),N,1.4),1,1-.85*awake)
       }))
     },pop(.02,.42))
   }
   function fuse(){
     const roll=pop(.02,.43),explode=go(.454,.565);
     shade(0,62,125,23);
     fade(1-explode,()=>pose(-336*(1-roll),-51*sin(PI*roll),-4*(1-roll)+.07*sin(v*10)*roll,()=>{
       // Braided match shortens until the shell opens.
       const burn=t(.04,.45);
       let x=43,z=-42;
       for(let i=1;i<=26*(1-burn)+1;i++){
         const X=43+i*3,Y=-42-i*1.57-38*sin(i*.157);
         seg(D,8,x,z,X,Y);seg(i%2?G:'#b3602c',4,x,z,X,Y);x=X;z=Y
       }
       star(x,z,18+7*sin(v*12),G,v*4,B);star(x,z,10,I,v*6,B);
       pose(37,-41,.72,()=>box(-18,-25,36,33,4,gold(-18,18),N,3));
       oval(0,0,69,69,gem(0,0,69,'#778197','#273042','#111528'),N,4);
       line('M-53-28Q-35-59-10-57','#d6e6eb',5);
       art('M-67 9Q-7-25 61-30L68-4Q0 4-62 34Z',h(-61,69,'#72122b','#eb4726','#a91228','#401c27'),D,3);
       for(let i=0;i<6;i++)bolt(-57+23*i,18-i*6.4,3);
       pose(0,3,.02,()=>{
         oval(0,0,35,35,gold(-35,35),D,3);oval(0,0,28,28,y(-29,27,W,'#f7d392','#c18354'),N,2);
         for(let i=-5;i<=5;i++)pose(0,0,i*.39,()=>seg(i>2?'#d21d29':B,2,0,-18,0,-24));
         pose(0,3,-1.87+burn*3.71,()=>art('M-3 3L0-25 3 3Z','#ee3020',D,1));
         bolt(0,3,6)
       })
     },1+.12*explode));
     const shock=t(.454,.83);
     if(!shock)return;
     fade(1-shock*shock,()=>{
       spin(13,.1,i=>pose(0,-pop(.43,.67)*(93+46*rand(i)),2*shock+i,()=>{
         art('M-19-8L0-12 22 3-10 11Z',steel(-11,12),N,2.5);
         bolt(-4,0,3)
       },.85-.52*shock));
       pose(0,1,0,()=>spin(11,.12,()=>art('M-16-18L0-96 22-20Z',brass(-19,-92),'#a0441c',3)),sin(shock*PI)*1.26);
       for(let i=0;i<9;i++){
         const a=i*tw/9,k=pop(.454,.59);
         cloud(cos(a)*109*k,sin(a)*61*k-43*shock,61*k,43*k,.96)
       }
     })
   }
   function duel(){
     const cut=go(.17,.45),retreat=go(.55,.85),split=pop(.44,.75);
     shade(0,81,122,20);
     for(let i=-1;i<=1;i++)pose(46*i,0,.21*i,()=>{
       for(const d of signs)pose(12*d*split,split*(d>0?4:-23),-.69*i*split*(d<0),()=>{
         const bamboo=h(-13,14,'#214036','#618449','#d4eb88','#57853c','#203631');
         art('M-13-9L14 6 14 89-13 90Z',bamboo,N,2);
         line('M-7 23L-6 84','#f9e897',1);
         box(-16,43,32,7,3,brass(42,52),B,1.6);
         if(d===-1)both(()=>art('M0 46Q33 25 41 66Q24 47 0 46Z',bamboo,N,1.5))
       },d,d)
     });
     both(d=>pose(118+88*(1-cut)+34*retreat,76-123*(1-cut),.58+1.15*(1-cut)-.23*retreat,()=>{
       art('M0-11Q-98 2-241-36Q-232-18-214-11Q-127 15 0 9Z',steel(-28,14),N,3.2);
       line('M-227-25Q-115 4-6 0',W,2.8);
       oval(0,0,8,32,gold(-9,8),D,3);
       box(5,-8,74,16,3,d>0?'#42234d':'#213844');
       for(let i=0;i<7;i++)seg(d>0?'#ef695b':'#84d8c6',3.4,9+i*9,-6,17+i*9,6);
       box(73,-10,10,20,2,brass(-11,10));bolt(1,1,5);
       pose(84,0,sin(v*4)*.44,()=>art('M-2 0Q42-13 56 16L30 6 29 17Q21 0-2 5Z',red(-6,15),D))
     }));
     if(split>0)for(let i=0;i<9;i++)pose((i%2?1:-1)*split*(56+120*rand(i)),17-sin(PI*split)*(101*rand(i)+54),i+10*split,
       ()=>art('M-3-6Q20-13 29 7Q11-2-8 4Z',h(-8,24,'#39542f','#baee53','#24502b'),D),smooth(split*3)*(1-.6*split))
   }
   function fangtrap(){
     const armed=pop(.015,.19),snap=t(.36,.454)**3,release=go(.52,.88);
     const jaw=armed*(1-.88*snap+.28*release);
     shade(0,69,170,27);
     both(d=>{
       for(let i=0;i<8;i++){
         const x=i*22+19+(i<2?0:118*release);
         pose(x,-32+24*sin(i*.35)+release*(i-6)*23,.26*sin(3*v+i)*release,()=>{
           const q=i%2?6:10;
           oval(0,0,16,q,null,D,9);oval(0,0,16,q,null,steel(-q,q),5);
           line('M-12-3Q-7-7 2-6',W,1.4)
         })
       }
     });
     // Steel teeth close in the vertical plane, leaving the sprung latch visible.
     for(const d of [-1,1])pose(0,-4,0,()=>{
       const y0=42*jaw+23;
       for(let i=-4;i<=4;i++)pose(i*22,y0-i*i*1.6,-.041*i,()=>{
         art('M-11 8L-4-24 3-37 11 8Z',h(-11,11,'#705b49',I,W,'#c0a984','#654333'),D,2.8);
         line('M2-26L6 4','#b79f7a',1.2)
       },1,1-i*i*.021);
       pose(0,y0,0,()=>{
         art('M-113-34Q-34 6 21-1Q68-3 113-34L118-8Q0 63-118-8Z',steel(-27,28),N,4);
         line('M-99-22Q0 27 99-22',G,3);
         for(let i=-4;i<=4;i++)bolt(i*23,14-i*i*1.25,4)
       });
       both(()=>{oval(114,0,20,29,steel(-26,26),N,3);bolt(114,1,11)})
     },1,d);
     pose(0,37+.25*beat,-.14,()=>{
       art('M-39-28L-14-21 0-30 14-21 39-28 28 8 0 38-28 8Z',brass(-33,36),N,3);
       art('M-30-20L-5-6 0-21 5-6 30-20 18 4 0 27-18 4Z',wood(-20,25),B);
       for(let d of signs)pose(12*d,-3,-d*.4,()=>oval(0,0,7,3,I,D,1.6));
       art('M-8 12L8 12 0 20Z',N,D)
     },.97+.15*beat);
     if(snap>0)for(let i=0;i<6;i++)pose((i%2?1:-1)*release*(85+73*rand(i)),-21-80*sin(release*PI)+73*release,v*(3+i),()=>{
       art('M-8 4Q-4-11 13-6L7 0-2 1-1 7Z',gold(-8,8),D)
     },.86-release*.5)
   }
   function ship(){
     const sail=pop(.07,.37)*(1-go(.64,.85)),boom=t(.418,.79);
     const wave=(x,z,c,k)=>pose(x,z,0,()=>{
       for(let i=-3;i<=3;i++)pose(i*51,4*sin(v*3+i),0,()=>{
         art('M-33 10Q-9 4 8-18Q26-37 41-16Q20-20 29-4L45 7-6 17Z',c,N,1.4);
         line('M-24 7Q-9 4 8-16Q26-35 39-17Q21-20 18-7','#f6f3dc',4)
       })
     },k);
     const sea=y(-24,18,'#beeee8','#2788ad','#124572','#162344');
     wave(-14+22*sin(v*2),48,sea,.97);
     pose(-327*(1-pop(.04,.39))+174*go(.58,.9)-19*beat,7*sin(v*2.1),-.08+.08*cos(v*2),()=>{
       seg(B,6,-142,9,165,-18);
       for(const [x,k] of [[-69,.7],[69,.7],[0,1]])pose(x,4,0,()=>{
         box(-5,-141,11,155,3,gold(-5,6));
         seg(B,2,-63,5,0,-124,57,21);
         pose(0,-125,.05*sin(v*5),()=>art('M2-11Q33-29 56-8L33-6 44 4Q28-3 2 6Z',red(-18,6),B,2));
         box(-54,-104,111,8,3,wood(-106,-95));
         pose(0,-99,0,()=>{
           art('M-48 0L50 0Q68 46 54 97Q17 74-52 95Q-31 44-48 0Z',
             h(-50,61,'#99684c','#edd292','#fff2cd','#f4da9c','#a06646'),B,2.4);
           line('M-38 3Q-20 34-40 89M39 2Q54 51 46 88','#ae7956',2);
           art('M-12 1L12 1Q32 38 17 84L-12 84Q0 44-12 1Z',red(0,83),B,1);
           oval(6,43,22,22,'#223351',G,2);
           if(x===0)pose(6,43,0,()=>{
             line('M-13 11L12-10M-12-10L12 11',I,3);
             art('M-6 4Q-16 0-10-10Q0-18 10-10Q16 0 6 4L5 10-6 10Z',W,N,1.5);
             both(()=>{oval(5,-3,3,4,N,null);seg(N,1.4,2,6,2,10)})
           });else star(6,43,15,I,-.11,B)
         },1,sail)
       },k);
       art('M-138-13Q7 21 134-13L92 54Q13 73-101 49Z',wood(-11,65),D,4);
       line('M-137-11Q6 23 134-11M-108 40Q-3 63 103 42',G,5);
       line('M-119 5Q0 31 118 6M-112 31Q0 56 107 31',B,2);
       grain(-72,6,.7);grain(-49,38,.58);grain(36,38,.66);
       for(let x=-80;x<=80;x+=40){
         box(x-12,14,24,23,4,B,G,2);oval(x,24,10,10,steel(15,34),N);oval(x,24,6,6,N,null)
       }
       pose(120,10,-.37,()=>{
         box(-27-12*beat,-12,65,24,5,steel(-13,12),N,3);
         box(30-12*beat,-14,11,28,3,brass(-14,15),N);
         if(boom){
           const cx=36+368*boom,cz=86*boom**2;
           oval(cx,cz,13,13,gem(cx,cz,13,'#62737a',N),N);
           cloud(49+86*boom,-39*boom,23+43*boom,21+41*boom,1-boom)
         }
       })
     },1,.89);
     wave(-17+45*cos(v*2),66,sea,.86)
   }
   g.save();g.globalCompositeOperation='source-over';g.lineJoin=g.lineCap='round';
   g.globalAlpha*=a*(1-f);
   const stage={marin:chest,biplane,explorer,rock,grimoire,court,brood,workshop,fuse,duel,fangtrap,ship};
   const size=key==='biplane'?1-.18*f:.73+.27*pop(0,.2)-.68*f;
   const direction=key==='biplane'||key==='ship'?s:1;
   if(stage[key])pose(0,-s*(9*(1-f)+13*(1-pop(.05,.34))),0,stage[key],direction*size,size);
   g.restore()
 }
 return {paint,keys}
})();
