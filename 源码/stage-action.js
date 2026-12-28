// Motions painted from the subject's pose. Distances are in tabletop units.
// The cook's spoon and its reflection share one orbit. The breath is formed
// by successive cross sections of a tapering, curling jet.
const StageAction=(()=>{
 const keys='soup dreamfire seedfire greenflame palm punch lance sludge camera needle gavel palette candle'.split(' ');
 const {PI,sin,cos,abs,max,min,pow}=Math,{tau,hash,sat,ease,smooth,fade}=StageBrush;
 const paths=new Map;
 function paint(key,g,u,s,P,seed,detail=1,plan={}){
   const t=u*tau,rnd=i=>hash(seed+709*i)/4294967296;
   const D='#291b18',cream='#fff5d0';
   const step=(a,b)=>smooth((u-a)/(b-a)),release=step(.71,1),enter=ease(u/.29),beat=sin(PI*sat((u-.42)/.22));
   function at(x,y,a,fn,z=1,h=z){g.save();g.translate(x,y);g.rotate(a);g.scale(z,h);fn();g.restore()}
   function tint(k,fn){if(k>0){g.save();g.globalAlpha*=sat(k);fn();g.restore()}}
   const grad=(x,y,X,Y,...p)=>{const a=g.createLinearGradient(x,y,X,Y);p.forEach((c,i)=>a.addColorStop(i/(p.length-1),c));return a};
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
   function halo(x,y,w,h,c,edge=c.slice(0,7)+'00'){
     at(x,y,0,()=>{
       const a=g.createRadialGradient(0,0,0,0,0,w);
       a.addColorStop(0,c);a.addColorStop(.62,c.slice(0,7)+('0'+Math.round(parseInt(c.slice(7)||'ff',16)*.3).toString(16)).slice(-2));
       a.addColorStop(1,edge);
       oval(0,0,w,w,a,null)
     },1,h/w)
   }
   function bubble(x,y,r){
     oval(x,y,r,.85*r,grad(x,y-r,x,y+r,'#bdbd77','#426d37','#25351d','#c3bc6e'),null);
     oval(x-.25*r,y-.43*r,.33*r,.135*r,'#ecffe6c3',null)
   }
   function leaf(x,y,z,a,c){
     at(x,y,a,()=>{
       art('M-19 1Q-10-7-6-6L-4-10Q1-12 5-8L17-6Q9 4-1 6Q-4 2-8 4Z',grad(-13,0,1,8,c,'#173522'),null);
       art('M-22 2Q-4-1 11-5',null,'#daba788c',1)
     },z)
   }
   function soup(){
     // The spoon lifts clear of the broth before tipping forward.
     const a=2.25*t-1.05,stir=1-step(.59,.74),scoop=sin(PI*sat((u-.59)/.38));
     const x=67*cos(a)*stir+45*(1-stir),y=-13+19*sin(a)*stir-83*scoop;
     const lip=grad(-129,0,129,0,'#47271b','#e49d5c','#8a462a','#c79155','#582915','#3b2017','#c87f4c');
     const aged=grad(-117,-29,117,22,'#1b1716','#52483b','#281e1a','#141820','#273543','#14151a','#763925');
     const belly='M-125-11C-122 19-111 20-112 38Q-80 105-25 105Q59 112 93 71Q117 43 124-10Z';
     at(0,126*(1-enter)+80*release,-.094*(1-enter)+.02*beat,()=>{
       halo(0,112,232,36,'#190d0be7');
       halo(0,92,203,79,'#e15414ab');
       // Embers lodged in splintered oak. The live seam bends with the wood.
       for(const d of [-1,1])at(0,103+d*4,.1*d,()=>{
         art('M-157-5L-138-16L-119-11L-51-16L104-8L138-11L116 6L47 9L-31 4L-121 15L-149 9Z',
           grad(0,-13,0,12,'#843713','#38190f','#8c381a','#160e0e'),null);
         art('M-144 4L-109-6L-36-2L-79 1L-122-2ZM-130 9L-112 4L-64 3L-84 6Z','#170f0c',null);
         line('#fb8541',1,-116,-7,-75,-4,-47,-10,36,-6,44,-3,125,-7)
       },d,1);
       for(let j=-7;j<=7;j++){
         const f=(u*4+rnd(j+81))%1;
         at(j*18,101+8*sin(j),.39*sin(j*6+t*2),()=>{
           art('M-13 2C-5-13-28-15-10-38Q-12-22-3-26C11-35-14-52 9-75Q4-49 18-37Q21-25 13-18L23-27Q22-8 9 3Z',
             grad(0,0,0,-71,'#ffcd60','#da551cf2','#ac301764','#bd331000'),null);
           art('M-9 3Q5-9-6-21Q-3-21 2-14Q7-29 4-35Q17-22 9 1Z',grad(0,0,0,-34,'#ffea91','#ff8619','#ed4f0d30'),null)
         },.78,.42+.52*sin(PI*f))
       }
       for(const d of [-1,1])at(0,0,0,()=>{
         const bail='M108 2C148-14 160-1 147 21Q140 37 111 49';
         art(bail,null,'#170e0a',13);art(bail,null,grad(0,-8,0,48,'#ba8050','#473224','#13191c','#ba6638'),8);
         art('M119-4Q152-16 152 6',null,'#f9c086',1.5)
       },d,1);
       art(belly,aged,'#241512',1.5);
       g.save();g.clip(paths.get(belly));
       halo(-59,57,74,55,'#bcc7c348');
       halo(9,111,106,39,'#ea481898');
       halo(75,88,61,29,'#d87b25aa');
       art('M-132-34H128L125 11Q28 96-126 13Z',grad(0,16,0,58,'#110c0af9','#0a0a0ac8','#00000000'),null);
       // Planished steel: overlapping paired highlights, pits and patches of oxide.
       for(let k=0;k<5;k++){
         g.beginPath();
         for(let j=0;j<(detail<.7?23:53);j++){
           const q=k*163+j*3,xx=242*rnd(q)-121,yy=19+86*rnd(q+1),v=.4+3.4*rnd(q+2);
           g.moveTo(xx,yy);g.lineTo(xx+v,yy-1-.005*v*xx);g.lineTo(xx+2*v,yy-.015*v*xx);g.lineTo(xx+v,yy+v*.86)
         }
         block(null,['#fdb78024','#09090a5e','#b956252f','#1a0e0b50','#fbf1c621'][k],null)
       }
       for(let d of [-1,1])at(0,0,0,()=>{
         art('M98 8Q106 22 81 53L77 70L91 65Q114 40 118 17Z',grad(83,37,108,54,'#211510','#765035','#371b10','#9f4d21'),'#181210',1);
         for(const [xx,yy] of [[99,35],[88,55]]){
           oval(xx+1,yy+2,6,5,'#141010b5',null);
           oval(xx,yy,4.8,4.3,grad(xx,yy-5,xx+3,yy+3,'#f1c77f','#875331','#261611'),null);
           line('#ffdfa0',.85,xx-3,yy-2,xx,yy-4)
         }
         art('M34 102Q88 86 109 38',null,'#eb662d7e',2);
         art('M31 96Q60 85 77 70',null,'#a75b3e91',1.25)
       },d,1);
       g.restore();
       oval(0,-4,130,51,'#251b14',lip,3);
       oval(0,-8,130,51,lip,'#301b14',1.2);
       oval(0,-12,128,48,aged,lip,2);
       oval(0,-10,121,44,grad(0,-54,0,35,'#171611','#050a05','#626350','#2a2218'),null);
       oval(0,-6,118,38,grad(-25,-47,3,32,'#263827','#324328','#6f7936','#2c451e','#111d15'),'#91884c',.7);
       g.save();g.clip();
       halo(x,y,60,22,'#c4af4f9c');
       // Heterogeneous trails of oil are sheared by the faster inner vortex.
       at(0,-7,0,()=>{
         for(let k=0;k<15;k++){
           const r=13+7*k,b=a*(1-.048*k)+k*1.42;
           g.beginPath();
           for(let j=0;j<=24;j++){
             const h=b+.102*j,l=r-j*.41+2*sin(4*h+t);
             g.lineTo(l*cos(h),l*sin(h))
           }
           block(null,null,['#e8d88680','#0925178c','#ab9f4a7d','#c5ba7369','#172712ae'][k%5],1.2+4*rnd(k))
         }
       },1,.32);
       for(let j=0;j<25;j++){
         const b=a*.63+j*2.4,f=(u*2.6+rnd(j))%1,d=.47+.53*rnd(j+93);
         const xx=104*d*cos(b),yy=-8+30*d*sin(b);
         if(j%7===0)leaf(xx,yy,.46+.42*d,b,'#a79b39');
         else if(j%5===0)at(xx,yy,b,()=>{
           art('M-15 1Q-12-10 0-4Q8 2 16-1Q11 6-8 4Z',grad(-6,-4,-1,6,'#d38536','#923316','#481411'),null);
           line('#b6a46a',1.45,-11,-3,-15,-5,-19,-4)
         });
         else if(f<.74)bubble(xx,yy,1+4*sin(PI*f));
         else oval(xx,yy,4+29*(f-.74),2+9*(f-.74),null,'#b9b784a4',.74)
       }
       oval(x+4,y+8,24,7,'#0a231cb8',null);
       g.restore();
       art('M-115 9Q-89 35-34 36M39 35Q88 32 107 15',null,'#fdd48f8c',1.25);
       // A slick, gently writhing piece of the catch hangs over the rim.
       at(-98,-1,.061*sin(2*t),()=>{
         art('M13 3C-12-14-44 9-18 38Q-7 55-40 63C-9 67 7 50-6 26Q-11 17 20 14Z',
           grad(-35,42,-1,13,'#361823','#984b3c','#612e2b','#382125','#73483d'),null);
         art('M-7 58Q-10 60-26 62Q-3 54-14 34Q-25 16-11 12',null,'#bc754b95',2);
         for(let j=0;j<6;j++)oval(-10+6*sin(j*.63),16+6.7*j,3.6-.32*j,2.2,'#451b17','#d49b71',1.25)
       });
       at(x,y,-.48-.21*sin(a)+scoop*.74,()=>{
         art('M-5 2Q-1-57-8-98L-11-137L-7-146L1-143L6-129L4-116L3-96L6 1Z',
           grad(-10,0,7,0,'#2f150b','#d9984e','#6b371d','#88512c','#321912'),'#2a160b',1.2);
         art('M-3-140Q-6-123-2-99L-1-35M1-114L3-122V-132M-3-89L-3-32',null,'#30160eac',1.1);
         for(let j=0;j<6;j++)line(j%2?'#5f3618':'#be8b54',2.3,-7,-111+2.5*j,4,-114+2.5*j);
         art('M-2-22Q-21-18-18 3Q-11 32 9 24Q24 14 12-10Q8-22-2-22Z',grad(-15,-6,15,4,'#48230f','#b07439','#603119'),'#341e11',1.25);
         oval(0,1,13,18,grad(0,-18,0,15,'#38180b','#82441d','#bd7a3b'),'#e2a85b',.92);
         oval(1,6,11,9,grad(0,-1,1,15,'#999547','#4b6620','#445428'),null);
         line('#efdf9a99',1,-6,2,-1,0,4,1)
       },1,.76-.26*scoop);
       if(scoop>0)for(let j=0;j<3;j++){
         const fall=(u*7+.3*j)%1;
         oval(x-6+j*7,y+14+(64*scoop)*fall*fall,2,3+5*fall,'#899331','#a99f51',.7)
       }
       for(let i=0;i<5;i++){
         const age=(u*.95+rnd(23+i))%1;
         tint(.24*sin(PI*age),()=>at(61*cos(i*3),-19-70*age,.21*sin(i+t),()=>{
           art('M-16 13Q8 11-6-14C-19-39 23-28-1-63Q14-54 8-36C1-10 30 6-16 13Z',
             grad(0,-60,4,18,'#f5f1d000','#ecf8deab','#efe3b000'),null)
         },sin(t+i)*1.4,.81+age))
       }
       // Soft overlapping vapour swells; never outline a steam trail.
       for(let j=0;j<(detail<.7?9:19);j++){
         const f=(u*1.84+rnd(j+230))%1,q=sin(t+9*f+j),xx=94*cos(j*4.7)+27*f*q;
         tint(sin(PI*f),()=>halo(xx,-13-f*125,12+29*f,23+35*f,j%2?'#e9f5cd36':'#f9ebc553'))
       }
       for(let j=0;j<31;j++){
         const f=(u*2.45+rnd(j+200))%1,d=j%2?-1:1;
         const xx=d*(96+87*f+18*cos(t+j)),yy=95-(84+rnd(j)*115)*f;
         tint(sin(PI*f),()=>line(j%4?'#e68028':'#f9c765',1.7,xx,yy,xx-4*d,yy+6*rnd(j)))
       }
     })
   }
   function breath(){
     const down=key==='seedfire',classic=key==='dreamfire';
     const rootX=down?0:-249,rootY=down?-87:classic?42:52,angle=down?PI*.53:classic?-.138:-.238;
     const inhale=step(.012,.265),jet=ease((u-.205)/.39),stop=step(.59,.91);
     const length=down?181:classic?547:457,baseWidth=down?55:classic?75:95;
     const body=down?'#78bc3e':classic?'#2bc975':'#65c843';
     const dark=down?'#263c13':classic?'#08342e':'#16392a';
     const heat=down?'#fff68a':classic?'#acef71':'#cde75a';
     const moss=down?'#63812b':classic?'#066348':'#407434';
     const flame=down?'#efda58':classic?'#77e552':'#9ae650';
     // Suction turns dust and leaf tips into a tightening spiral.
     tint(sin(PI*inhale),()=>{
       halo(rootX,rootY,93,63,'#1e3e34b8');
       for(let j=0;j<23;j++){
         const a=j*2.37+inhale*(3.75+rnd(j)),r=5+(1-inhale)*(60+117*rnd(j));
         at(rootX+r*cos(a),rootY+r*.62*sin(a),a-1.08,()=>{
           art('M-13 4Q-1-3 20-2Q1-2-10 7Z',j%4?moss:heat,null)
         },.29+.68*rnd(j+63))
       }
     });
     at(rootX,rootY,angle,()=>{
       const reach=max(.0001,jet-stop),full=sin(PI*sat((u-.205)/.7));
       function center(v){
         return (sin(7*v-t*3+seed%7)*13+sin(17*v-t*6)*6)*v-(down?4:13)*v*v
       }
       // The roll at the head floats up as its thermal core cools.
       if(jet>0){
         const clouds=detail<.7?10:17;
         for(let j=0;j<clouds;j++){
           const f=(u*1.66+rnd(391+j))%1,q=rnd(j+91),d=j%2?-1:1;
           const v=jet*(.36+.59*q);
           const xx=v*length+f*(down?31:67),yy=center(v)+d*baseWidth*v*(.48+.56*f)-(down?0:41*f*f);
           const r=(13+baseWidth*v)*(.7+f*.54);
           tint(sin(PI*f)*fade(u,.19,.43,.72,.99),()=>{
             halo(xx,yy,r*1.36,r,j%3?'#142d2878':'#18513964');
             halo(xx-19*v,yy+7*d,r*.89,r*.77,'#6f877645')
           })
         }
       }
       if(jet<=stop)return;
       // Tapered turbulent strips draw the flow in perspective. Each edge
       // advects at its own speed, and the hotter core breaks up first.
       tint(smooth(reach/.23),()=>{
       const sheets=[
         [1.18,.99,grad(0,0,length,0,dark,moss,dark,'#114736'),.57],
         [1,.995,grad(0,0,length,0,moss,body,moss,body),.71],
         [.79,.92,grad(0,0,length,0,body,flame,body,moss),.97],
         [.49,.85,grad(0,0,length,0,heat,'#e4f7a7',heat,body),.9],
         [.27,.67,grad(0,0,length,0,'#ffffc7','#f7ffd3',heat,flame),.95]
       ];
       halo(.56*length*jet,10,jet*length*.6+10,full*112+17,'#67b7594e');
       const n=detail<.72?27:48;
       sheets.forEach(([w,h,c,alpha],k)=>tint(alpha,()=>{
         g.beginPath();
         for(let d=-1;d<=1;d+=2)for(let i=0;i<=n;i++){
           const q=d===1?1-i/n:i/n;
           const z=q*h,v=stop+reach*z;
           const z0=22*z-9*t+.71*k,turn=sin(z0*1.84+d)+.73*sin(z0*3.6-k-d);
           const billow=.84+.27*sin(z0+d)+.133*turn;
           const thick=pow(.068+.96*v,.82)*baseWidth*w*billow;
           const rise=smooth(q*6)*(.35+.65*Math.sqrt(reach))*pow(max(0,1-pow(q,6)),.59);
           const x=length*v+(down?4:15)*turn*q*rise-28*rise*(1-q)*stop;
           const y=center(v)+d*thick*rise+.16*baseWidth*v*sin(13*z-6*t+k)*rise;
           g.lineTo(x,y)
         }
         g.closePath();block(null,c,null)
       }));
       // Roll the coloured gases round irregular thermal pockets. Each
       // pocket has a cool underside, a half-lit rim and a soft interior.
       const billows=detail<.7?21:39;
       for(let j=0;j<billows;j++){
         const d=j%2?1:-1,w=rnd(j+612),q=rnd(j+92),f=(u*(1.36+.66*q)+rnd(j+171))%1;
         const v=stop+reach*(.29+.72*f),r=baseWidth*(.5+.51*w)*(.19+.82*v);
         const x=length*v+sin(f*tau+j)*r*.24,y=center(v)+d*r*(.38+q*.59);
         tint(sin(PI*f)*.81,()=>at(x,y,(q-.5)*.9+d*f,()=>{
           const h=g.createRadialGradient(-8,18,0,0,0,48);
           const c=j%3?body:flame;
           h.addColorStop(0,c+'cf');h.addColorStop(.42,c+'94');h.addColorStop(.84,dark+'83');h.addColorStop(1,dark+'00');
           art('M-54 6C-66-7-32-14-33-22C-26-37-9-27-8-30C-4-58 20-39 24-32C44-29 48-12 43-7Q55 5 38 19Q35 34 11 24Q-12 33-30 20Q-42 28-54 6Z',h,null);
           art('M-43 11C-26 3-33-15-12-17Q17-19 12-36Q27-22 7-16C-2-14-5-21-15-8Q-26 7-43 11Z',c+'94',null)
         },r*.033,-d*r*.023))
       }
       for(let j=0;j<13;j++){
         const q=rnd(j+45),v=stop+reach*(.05+.8*((u*2.91+q*17)%1));
         const xx=v*length,r=(.08+.63*v)*baseWidth;
         halo(xx,center(v),r*2.6,r,j%2?heat+'81':flame+'7d')
       }
       // Counter-rotating pockets of hot gas along the two shear layers.
       const curl='M-89 2C-52 5-20-10-7-32C9-57 49-52 38-21Q29-7 14-19Q30-20 24-31C8-41 7-10-16-1Q-44 12-89 2Z';
       const filament='M-88 7C-38 6-15-2 0-30C13-50 36-47 41-32Q23-54 4-27C-21 7-34 6-88 7Z';
       const tongue='M-89-2C-7 7-42-28-10-28Q-23-15-11-16C10-15 14-44 44-32Q23-32 17-14Q7 11-20 6Q-56-1-89-2Z';
       for(let j=0;j<(detail<.7?22:39);j++){
         const f=(u*(2.22+.35*rnd(j))+rnd(j+101))%1,q=rnd(j+21),d=j%2?-1:1;
         const v=stop+reach*(j%4===0?.71+.28*f:f);
         const k=sin(PI*f),radius=(.16+.92*v)*(.52+.73*q);
         const xx=length*v,yy=center(v)+d*baseWidth*(.18+v)*(.21+.68*q)*k;
         tint(k*min(1,reach*3),()=>at(xx,yy,d*(.11+.37*q+.22*sin(t*5+j)),()=>{
           const c=j%3?body:moss;
           const l=j%3===0?body:j%4===1?flame:heat;
           art(j%3?curl:tongue,grad(-50,6,14,-40,c,l,c),null);
           if(j%3)art(filament,j%2?heat:flame,null)
         },(.33+.66*f)*radius*(down?.59:1)*Math.sqrt(reach),-d*radius*(.73+.29*k)*Math.sqrt(reach)))
       }
       for(let j=0;j<18;j++){
         const f=(u*3.7+rnd(231+j))%1,d=j%2?1:-1,v=stop+reach*f;
         const b=baseWidth*(.07+.84*v),xx=length*v;
         const y=center(v)+b*d*(.07+.37*rnd(j))*sin(PI*f);
         tint(sin(PI*f)*full,()=>at(xx,y,d*(.04+.38*v*sin(11*v+t+j)),()=>{
           art('M-79 8Q-57-7-13 1Q10 5 36-19Q19 8-11 5Q-53-3-79 8Z',
             j%3===0?'#fffeea':heat,null)
         },(.2+.63*rnd(j+94))*(down?.56:1),.56+.41*v))
       }
       });
       // Grit and sparks are flung ahead of the pressure front.
       for(let j=0;j<(detail<.7?31:66);j++){
         const d=j%2?1:-1,f=(u*(1.87+.83*rnd(j))+rnd(j+30))%1,q=rnd(j+331);
         const v=jet*(.23+.73*q),x=v*length+f*(down?32:94);
         const y=center(v)+d*baseWidth*v*(.41+f*(.92+.6*rnd(j+33)))-(down?0:18*f*f);
         tint(sin(PI*f)*min(1,reach*3),()=>{
           const hue=j%5===0?'#15271c':j%3?heat:'#fdedba';
           line(hue,.69+1.54*q,x,y,x+3+7*q,y+d*(1+6*f)*v)
         })
       }
     });
     if(down)for(const d of [-1,1]){
       const k=ease((u-.39)/.39);
       at(0,71,0,()=>{
         art('M-3-4C61-24 94 30 204-99C94 49 77-11-4 7Z',
           grad(40,0,148,-58,'#4f3622','#698146','#1c3026'),null);
         for(let j=0;j<9;j++)leaf(22*j+23,-j*j*1.29+5,.52+j*.106,j%2?.64:-1.1,j%2?'#89a041':'#aeb253');
         at(208+51*stop,-102-43*stop,-.54,()=>{
           for(let j of [-1,1])at(0,0,0,()=>{
             art('M0 3Q5-17 24-19Q21-4 12-2Q19 2 12 9L0 5Z',grad(2,5,18,-18,'#291c0e','#bb6831','#f3ca68','#573521'),'#362215',1.25);
             line('#3e3528',.67,0,3,12,-5,19,-15)
           },j*(.16+abs(cos(31*u))),1);
           line('#352815',2,0,-9,0,8)
         })
       },d*k,k)
     }
   }
   function gesture(){
     const f=step(.09,.45),hit=sin(PI*sat((u-.365)/.23));
     const leather=grad(-85,-21,91,48,'#291612','#64402c','#44231a','#1f1714','#46241b');
     const brassBar=(x,y,X,Y)=>grad(x,y,X,Y,'#4e2714','#ce8c45','#ffe7a2','#986138','#39261a','#8d4820');
     const plate=(x,y,X,Y)=>grad(x,y,X,Y,'#151727','#405460','#b3ae96','#70818a','#29303f','#11111b','#6e5840');
     function rivet(x,y,z=3){
       oval(x+1,y+2,z*1.2,z,'#17131490',null);
       oval(x,y,z,z,grad(x,y-z,x+.33*z,y+z,'#ffe4ac','#be8544','#472616'),null);
       line('#fff4c8',.7,x-z*.51,y-z*.4,x,y-z*.75)
     }
     function jewel(x,y,r){
       at(x,y,0,()=>{
         poly(brassBar(-21,-8,16,18),0,-28,21,-4,17,13,0,26,-17,13,-21,-4);
         poly(grad(-14,-18,13,12,P[1],P[2],P[0]),0,-21,15,-2,12,9,0,20,-12,9,-15,-2);
         art('M-15-2L0-21L-3-2L-12 9Z','#edfaff71',null);
         art('M-3-2L15-2L0 20Z','#09111877',null);
         line('#faf4ca',1.5,-12,-4,-4,-15)
       },r/28)
     }
     function nick(x,y,w,h,n){
       g.beginPath();
       for(let j=0;j<n;j++){
         const xx=x+w*rnd(j+13),yy=y+h*rnd(j+8),v=.4+3*rnd(j+44);
         g.moveTo(xx,yy);g.lineTo(xx+v,yy-v*.69);g.lineTo(xx+v*1.8,yy-1)
       }
       block(null,'#ece5ba54',null)
     }
     function debris(radius,dy){
       if(u<=.38||u>=.84)return;
       const r=(u-.38)/.46;
       tint(sin(PI*r),()=>{
         for(let j=0;j<24;j++){
           const q=rnd(j),x=(j%2?1:-1)*(34+radius*(.29+q)*ease(r)),y=dy-122*rnd(j+32)*sin(PI*r)+69*r*r;
           at(x,y,(j%2?1:-1)*r*13,()=>art('M-4-1L2-3L6 2L-3 1Z',j%4?'#473523':'#ffcf71',null),.26+q)
         }
       })
     }
     if(key==='lance'){
       // The arc forks into two roots; the ash shaft bows as it catches the charge.
       const end=186-177*f+13*hit;
       at(0,end,.16*(1-f)-.068*sin(t)*f,()=>{
         art('M-9 170L-13-13L13-21L7 172Z',grad(-11,0,11,0,'#432316','#b56e44','#693923','#25120f'),'#1f1511',1.4);
         for(let j=0;j<13;j++)line(j%2?'#351914':'#976545',4,-12,67+5*j,10,60+5*j);
         for(let yy of [5,13,22,53,130,138])line(brassBar(-16,0,16,0),5,-15,yy,14,yy);
         const n=seed%3;
         art(['M0-149L12-90L37-62L26-59L29-24L0-5L-29-24L-26-59L-37-62L-12-90Z',
           'M0-153L9-92L32-68L21-77L19-47L34-43L16-14L0 0L-16-14L-34-43L-19-47L-21-77L-32-68L-9-92Z',
           'M0-158L14-87L37-72L14-66L33-43L18-17L0-1L-18-17L-33-43L-14-66L-37-72L-14-87Z'][n],plate(-30,-54,27,-38),'#231a14',1.2);
         art('M0-149L0-11L25-29L16-49L9-77Z','#161c2b88',null);
         line('#f8f8d3',1,0,-145,-3,-30);
         nick(-11,-72,17,39,18);
         for(const d of [-1,1])at(0,0,0,()=>{
           art('M6 0L34-19L53-42L47-63L39-42L6-19Z',brassBar(19,-43,51,-4),'#321c10',1.2);
           art('M19-20L44-40L46-50L42-35Z','#fff0b6a1',null);
           rivet(34,-27)
         },d,1);
         jewel(0,-14,28)
       });
       tint(fade(u,.18,.36,.58,.78),()=>{
         for(const d of [-1,1]){
           const pts=[0,end-146],n=13;
           for(let j=1;j<n;j++){
             const q=j/n;
             pts.push(d*(4+q*(152+108*rnd(d))+14*sin(j*74+t*8)+19*sin(j*32+t*12)),end-146+q*215+15*sin(t*7+j))
           }
           line('#20162972',6,...pts);line(P[2],3.4,...pts);line(cream,.98,...pts);
           line(P[2],1.5,pts[10],pts[11],pts[10]+d*39,pts[11]+18,pts[10]+d*48,pts[11]+13,pts[10]+d*73,pts[11]+45)
         }
       });
       debris(155,55);return
     }
     if(key==='sludge'){
       const poison=seed%2===0;
       const shade=poison?'#2b4e29':'#33172f',slick=poison?'#8a9d39':'#863746',thin=poison?'#e3d368':'#fba973';
       for(let i=0;i<10;i++){
         const phase=(i+1)*t*.53,x=(i-4.5)*41,y=52+13*cos(phase);
         const h=(18+94*abs(sin(phase*.52))+22*rnd(i))*f*(1-.63*step(.52,.81));
         const dx=54*cos(phase);
         halo(x,y,88,41,'#1b150ed2');
         oval(x+12,y+12,69,16,grad(x,y-12,x,y+24,shade,'#1a1417',shade),null);
         for(let j=0;j<4;j++){
           const q=rnd(i*9+j);
           oval(x+(q-.5)*129,y+29*q,5+6*q,2+3*q,shade,null)
         }
         g.beginPath();g.moveTo(x-39,y+13);
         g.bezierCurveTo(x-4,y-14,x-46+dx,y-h,x+dx,y-h);
         g.bezierCurveTo(x+34+dx,y-h,x+9,y-7,x+51,y+13);
         g.quadraticCurveTo(x+9,y+19,x-39,y+13);
         block(null,grad(x-8,y-h,x+3,y+19,slick,shade,'#1a1417',shade),null);
         if(h>1){
           g.beginPath();g.moveTo(x+dx+4,y-h+2);g.quadraticCurveTo(x+dx-25,y-h+1,x+dx-18,y-h*.59);
           block(null,null,thin,1.2);
           g.beginPath();g.moveTo(x+dx+3,y-h+2);
           g.bezierCurveTo(x+dx+20,y-h+4,x+21,y-5,x+42,y+11);
           g.bezierCurveTo(x+6,y-11,x+dx+14,y-h+7,x+dx+3,y-h+2);
           block(null,slick+'91',null);
           for(let j=0;j<8;j++)bubble(x+dx*.66-11+23*rnd(i*8+j),y-h*.8+rnd(j+8)*h*.52,1+rnd(j+111)*3.3)
         }
         const age=(u*2.2+rnd(i))%1;
         tint(sin(PI*age),()=>{halo(x,y-h-67*age,29,66,slick+'4b');bubble(x+dx-16,y-h-73*age,3+5*age)})
       }
       for(let j=0;j<10;j++){
         const x=-193+42*j,y=72+sin(t+j*3)*15;
         oval(x,y,47,10,grad(x,y-10,x,y+11,shade,'#1a1417',shade),null);
         for(let k=0;k<4;k++)bubble(x-33+70*rnd(j*4+k),y-5+9*rnd(j+8*k),2+4*rnd(k+3))
       }
       const q=sin(PI*sat((u-.22)/.67));
       for(const d of [-1,1])at(0,63,-.13*sin(t*2),()=>{
         const acid=grad(34,0,121,-168,shade,slick,'#291c20');
         art('M0 0Q25-103 69-114Q119-132 134-79C92-137 31-88 63-54Q16-75 57-106Q14-62 29 0Z',acid,null);
         art('M12-54Q37-132 103-109Q68-126 43-81Q40-92 47-98Q30-90 12-54Z',thin+'86',null);
         for(let j=0;j<9;j++){
           const z=(u*2+rnd(j+292))%1;
           oval(98+132*z*rnd(j),-108-47*sin(z*PI)+61*z,2+rnd(j)*5,3+rnd(j+5)*6,slick,null)
         }
       },d*q,q*(1+.37*d*sin(t)))
       return
     }
     if(key==='palette'){
       const pigments=['#78232a','#b74f2d','#c7893b','#657833','#27586b','#313e66','#73385a'];
       for(let i=0;i<7;i++)for(let j=0;j<6;j++){
         const q=6*i+j,k=8*i+2*j,a=f*(.83+.17*rnd(q+4));
         g.beginPath();
         for(let n=0;n<32;n++){
           const v=a*n/31;
           g.lineTo(474*v-238+(rnd(q)-.5)*17,1152*(v-.5)**2*.57-89+k+sin(v*26+q)*1.5+18*sin(10*v+i*.65))
         }
         block(null,null,pigments[i],1.2+2*rnd(q));
         const v=a*rnd(q+44),xx=474*v-238+(rnd(q)-.5)*17,yy=657*(v-.5)**2-89+k;
         at(xx,yy+(i%2?1:-1)*rnd(q+322)*74,-.8+v*2,()=>{
           oval(0,0,3+rnd(q)*8,1+rnd(q)*4,pigments[i],null);
           oval(18,-6,2.1,1.1,pigments[i],null)
         },f)
       }
       at(474*f-238,657*(f-.5)**2-62,-1.1+f*2.4,()=>{
         art('M-10-55L-4-136L0-157L7-136L11-52Z',grad(-10,0,8,0,'#69371f','#c28648','#6c371d','#2b170f'),'#38180f',1);
         art('M-11-64L10-64L13-28L-13-28Z',brassBar(-11,-39,10,-34),null);
         for(let j=0;j<15;j++){
           const xx=1.51*j-11;
           line(j%3===0?'#874f26':'#42221f',3,xx,-27,xx*.94-6,-5,xx*.57-18,15+rnd(j)*9);
           line(pigments[j%7],2.8,xx*.94-6,-4,xx*.57-18,23+rnd(j)*9)
         }
       });return
     }
     if(key==='needle'||key==='gavel'||key==='candle'){
       at(0,8*beat-82*(1-f),key==='needle'?1.2:key==='gavel'?-1.3*(1-f)-.92:0,()=>{
         if(key==='gavel'){
           art('M-15-56L15-56L11 92L18 124L9 144H-9L-18 124L-11 92Z',grad(-15,0,17,0,'#382117','#b56b35','#723318','#281810'),'#261509');
           for(let i=0;i<11;i++)line(i%2?'#492113':'#925634',4,-12,31+5*i,13,25+5*i);
           for(let yy of [-8,2,17,90,122,129])line(brassBar(-16,0,19,0),6,-17,yy,17,yy);
           art('M-125-116H-87L-79-104L76-102L85-116H120L126-105V-33L119-22H85L78-34H-76L-86-22H-124L-131-34V-104Z',
             grad(0,-116,0,-23,'#39190c','#9e602b','#d18d4c','#642816','#432011','#20120d','#65311e'),'#2c130a',1.4);
           for(let x of [-117,-91,-72,67,87,116])line(brassBar(0,-113,0,-22),9,x,-112,x,-25);
           nick(-97,-101,196,59,32);
           for(const d of [-1,1])at(0,-68,0,()=>{
             art('M8 14L44-23L58-21L25 2L58 17L53 23L20 11Z',brassBar(28,-24,29,21),'#2c180d',.8);rivet(41,-3)
           },d,1);
           jewel(0,-67,31)
         }else if(key==='candle'){
           halo(0,-54,132,153,'#ef803556');
           art('M-52-34Q2-20 52-34L49 59Q40 94 77 105L62 112L18 106L-11 111L-79 100Q-45 78-51 59Z',
             grad(-54,0,53,2,'#7b391c','#c87130','#b68848','#79502c','#472915'),'#653616',1);
           art('M-53-27Q-18-50 54-30L49 4Q37 35 39-9Q28-18 22 27Q19 42 17 11Q3-22-6-7L-11 69Q-18 80-20 28Q-31-28-39 24Q-45 39-48 17Z',
             grad(-50,0,44,4,'#e99d46','#ffda87','#b6692e','#603017'),'#6d381c',.85);
           oval(0,-29,53,15,grad(-44,-32,32,-27,'#f3b85d','#994527','#ffab3f'),null);
           oval(2,-30,36,9,grad(0,-40,0,-22,'#ac591d','#ffea95'),null);
           line('#2e1c0f',4,0,-29,-6,-44,1,-50);
           at(-3,-42,.11*cos(23*u),()=>{
             art('M0 0C-46-9-3-49-22-73Q-5-66-8-54Q10-61 5-91Q24-79 14-49Q46-13 0 0Z',grad(0,-92,0,4,'#d1611300','#ff971c','#ffec82'),null);
             art('M-7-1Q-16-9 3-45Q20-8 1-2Z',grad(0,0,5,-46,'#bd4911','#fffaad','#ffbf52'),null)
           },1,.95+.13*cos(t*6))
         }else{
           line('#1c1d21',6,0,-61,0,-159);line('#fff9e2',1,-2,-61,-2,-160);
           art('M-26-60L-10-74V-87H10V-74L26-60L33 84H-33Z',plate(-31,0,33,0),'#272122',1.4);
           poly(grad(-22,0,22,0,'#4b150e','#e36c44','#ab2326','#631824','#330d11'),-23,72,-22,-52+87*f,23,-52+87*f,24,72);
           for(let i=0;i<8;i++)line('#3c2416',1.5,-24,15*i-47,i%2?-16:-8,15*i-47);
           line('#fcf7d182',3,11,-46,11,74);
           for(const yy of [-58,72,86])line(brassBar(-40,0,43,0),8,-41,yy,41,yy);
           line(plate(-11,0,9,0),19,0,86,0,154-61*f);
           line(brassBar(-35,0,35,0),10,-34,154-61*f,34,154-61*f)
         }
       });
       if(key==='gavel')debris(137,4);return
     }
     if(key==='camera'){
       const dark='#18202a';
       at(-155*(1-f),0,.22*(1-f),()=>{
         art('M-124-84H126L142-69V62L131 86H-121L-141 64V-64Z',leather,'#201716',1.7);
         art('M-132-76H130L131-63H-129ZM-131 61H133V75H-130Z',brassBar(-131,0,129,0),null);
         for(const d of [-1,1])at(0,0,0,()=>{
           for(let j=0;j<10;j++)line(j%2?'#452318':'#945834',1.2,85+j*4,-57,85+j*4,59);
           art('M111-88L130-83L143-70V65L131 85H114L111 60L124 53V-50L111-62Z',
             grad(119,-88,119,90,'#51301b','#af824f','#63422c','#3e2517','#a8653e'),null);
           for(let y of [-68,69])rivet(126,y,5)
         },d,1);
         for(let j=0;j<6;j++)oval(0,0,85-j*6,85-j*6,j%2?dark:brassBar(-72,-62,66,73),'#211913',1);
         for(let i=0;i<28;i++)at(0,0,i*tau/28,()=>line('#a69463',1,0,-79,0,-73));
         for(let i=0;i<8;i++)at(0,0,i*tau/8,()=>{
           const aperture=16+26*hit;
           poly(plate(-35,-17,35,-29),0,-53,38,-39,-13,-43+aperture,-38,-27)
         });
         oval(0,0,39-31*hit,39-31*hit,grad(-22,-42,20,42,'#10172a','#266278','#08151c','#314753'),'#101519',1);
         for(let yy of [-28,-20])line('#e6ffff74',4,-25*(1-hit),yy*(1-hit),-7*(1-hit),(yy-3)*(1-hit));
         oval(95,-43,11,11,brassBar(82,-42,111,-44),null);oval(95,-43,8,8,grad(95,-53,95,-38,'#ec8547','#88281b','#411511'),null);
         halo(0,0,45,45,'#a3fafb3d');
         if(u>.5)at(0,63+58*step(.5,.88),.087,()=>{
           art('M-64-17H64V52L51 51L47 55H-64Z',grad(-41,-12,50,53,'#a78759','#ecdca2','#b59c76'),'#533e2c',1.4);
           poly(grad(0,-6,0,34,'#203139','#847457','#101c23'),-54,-9,55,-9,55,36,-54,36);
           oval(26,7,9,9,'#caba88',null);
           art('M-54 23L-36 7L-18 13L-8 4L-4 0L3 11L11 9L22 22L34 20L55 31V36H-54Z','#18303a',null);
           art('M-54 18L-36 10L-41 19L-31 17L-37 22L-18 15L-7 4L-10 14L-4 12L0 21L-6 17L-21 27L-17 32L-37 26Z','#e0ce9d63',null)
         })
       });return
     }
     // Foreshortened articulated gauntlet. Each knuckle folds independently.
     const punch=key==='punch';
     at((punch?114:0)*(1-f),punch?0:32,-.34+.26*f,()=>{
       const fist=plate(-78,-36,68,9);
       art('M-72 149L-56 8H63L73 143L47 133L28 152L7 138L-3 147L-32 131Z',
         grad(-10,84,8,159,'#291611','#463326','#39251a80','#3f251300'),null);
       art('M-81-47L-72-78L24-88L89-57L74 60L43 89L-69 72L-79 29Z',fist,'#20151b',2);
       for(let j=0;j<4;j++){
         const h=punch?51:87+16*sin(j),flex=.35*sin(t*.62+j*.31);
         at(-58+41*j,-54-.34*(h-50),punch?-.08:((j-1.65)*.25+flex*.46),()=>{
           const hh=h*.59;
           at(0,0,0,()=>{
             art('M-18 54L-19-40L-13-56L3-63L16-54L21-31L19 48Z',
               plate(-22,-6,17,-2),'#181821',1.56);
             art('M-18-26L-2-17L20-26L20-17L-2-6L-18-16ZM-18 8L-1 16L20 7L19 17L0 28L-18 18Z',
               grad(-18,0,21,0,'#2c2020','#6d391a','#10131a','#392414'),null);
             art('M-15-53L-1-58L15-50L1-33L-15-42Z',brassBar(-14,-39,11,-55),'#473223',.9);
             line('#dedaac',1.2,-15,-22,0,-14,15,-22);
             if(seed%2)art('M-3-53L7-94L11-47L2-36Z',plate(-4,0,11,0),'#24171a',.9);
             nick(-14,11,25,32,9)
           },1,hh/62)
         })
       }
       if(punch){
         art('M-83-22L-36-10L5-24L46-8L81-24L76 39L-3 73L-78 48Z',
           plate(-6,-41,0,65),'#291717',1.2);
         art('M-71-18L-42-7L3-18L38-4L65-15L36 14L4 4L-45 19Z',
           brassBar(-61,-21,77,12),null);
         nick(-63,2,121,42,41);
         for(let j=0;j<4;j++)rivet(-45+30*j,7+7*sin(j),5)
       }
       at(-48,16,punch?1.23:.88,()=>{
         art('M-31 17L-22-29L4-54L27-39L31-11L9 28L-4 44L-22 39Z',plate(-39,0,20,12),'#141318',2);
         art('M-25-18L25-7L22 6L-30-6Z',brassBar(-27,-6,20,-3),null);rivet(1,-19,6);line('#ffe49f78',1.5,-28,17,-19,33,-4,37,9,21)
       });
       art('M-94 49L-13 64L76 48L87 54L83 104L1 129L-87 105Z',brassBar(-89,-43,71,112),'#231819',2);
       art('M-88 64L-7 79L81 61L78 97L1 117L-86 94Z',plate(-91,81,84,91),'#251817',1);
       for(const x of [-65,-37,34,62])rivet(x,92-abs(x)*.17,4.7);
       jewel(-4,89,33);
       if(!punch){
         const y=-39-49*f;
         halo(0,y,98,92,'#e8ac4a42');
         oval(0,y,49,49,grad(-32,y-38,33,y+56,P[2],P[1],P[0],'#10121b'),brassBar(-44,y-27,44,y+41),2);
         at(0,y,0,()=>{
           g.beginPath();g.arc(0,0,47,0,tau);g.clip();
           at(0,0,t*.6,()=>{
             for(let j=0;j<4;j++)at(0,0,j*PI*.5,()=>{
               art('M-17 21C-80-6-30-52 0-47Q-48-35-25-14Q-32-23-15-35Q-24-19-12-12Q-4-8 0-13Q6 20-21 9Q-9 23 2 16Z',
                 grad(-33,-47,0,16,'#f2efbd18',P[2],'#f6ebaa5e'),null)
             })
           });
           halo(-12,-13,35,29,'#ffd87b54');
           art('M-40-8Q-31-43-3-41Q-26-35-40-8Z','#efffffaa',null);
           art('M-37 23Q-3 56 39 13Q12 63-37 23Z','#d4f2ff4a',null)
         });
         for(let j=0;j<3;j++)at(0,y,t*.58+j*2.4,()=>{
           art('M-83 5Q-26-36 73-5Q-7-23-83 5Z',j%2?P[2]:'#dfc282c1',null)
         })
       }
     },.55+.37*f+.16*hit);
     if(punch)debris(160,-17)
   }
   g.save();g.lineJoin=g.lineCap='round';g.globalAlpha*=fade(u,0,.1,.83,1);
   if(key==='soup')soup();
   else if(['greenflame','dreamfire','seedfire'].includes(key))breath();
   else gesture();
   g.restore()
 }
 return {keys,paint}
})();
