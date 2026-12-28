// Original table-space effects. Body, cast shadow and the impact fissure use
// separate clocks. No screen captures, game textures or hidden game state.
const StageOmen=(()=>{
 'use strict';
 const {sin,cos,PI,min,max,abs,sqrt,atan2,pow}=Math;
 const {smooth,sat,hash,fade,tau}=StageBrush;
 const {rand,mist,pool,contact}=StagePatina;
 const pass=(t,a,b)=>smooth((t-a)/(b-a));
 const family=new Map();
 for(const [k,ids] of Object.entries({
   pupil:'OG_279 OG_280 WON_135 DMF_254 BE_013 BOT_424',
   deep:'BE_009 OG_134 YOG_516 OG_133 DMF_002',
   omen:'BE_017',blight:'OG_042 DMF_188 BE_784',fate:'DMF_004'
 }))for(const id of ids.split(' '))family.set(id,k);
 const irisTiles=new Map();
 window.addEventListener('openstonepressure',()=>{for(const el of irisTiles.values())el.width=1;irisTiles.clear()});
 // The iris is a fibrous muscle with a shadowed lip. Its fine striations
 // follow the radial direction and do not rotate with the surrounding shell.
 function iris(variant){
   if(irisTiles.has(variant))return irisTiles.get(variant);
   const tile=document.createElement('canvas'),g=tile.getContext('2d'),N=192;
   tile.width=tile.height=N;
   const a=g.createImageData(N,N),d=a.data;
   const dye=variant==='moss'?[157,204,45]:variant==='ice'?[50,189,232]:[248,122,23];
   for(let j=0;j<N;j++)for(let i=0;i<N;i++){
     const x=(i-95.5)/95,y=(j-95.5)/95,r=sqrt(x*x+y*y);
     if(r>=1)continue;
     const k=(j*N+i)*4,phi=atan2(y,x),noise=rand(k+19);
     const q=phi+.021*sin(r*12+phi*4)+.008*sin(phi*27-r*5);
     const fibre=.17*sin(q*97+1.8*cos(q*14))+.105*cos(q*181)+.19*sin(q*35+r*5)+.15*noise;
     const rim=sin(r*PI),aura=1-pass(r,.55,.99);
     const value=.28+rim*(.44+fibre)+.36*aura-.37*y-.06*x;
     for(let c=0;c<3;c++){
       const b=dye[c]*value+([34,24,28][c])*(1-aura)+[24,82,62][c]*aura*aura;
       d[k+c]=b*(.38+.62*pass(1-r,0,.16))+[38,18,24][c]*noise
     }
     d[k+3]=255*sat(95*(1-r))
   }
   g.putImageData(a,0,0);irisTiles.set(variant,tile);return tile
 }
 function grad(g,x,y,X,Y,...stops){
   const v=g.createLinearGradient(x,y,X,Y);stops.forEach((c,i)=>v.addColorStop(i/(stops.length-1),c));return v
 }
 function path(g,text,color,line,w=1){
   const p=new Path2D(text);
   if(color){g.fillStyle=color;g.fill(p)}
   if(line){g.strokeStyle=line;g.lineWidth=w;g.stroke(p)}
 }
 function lid(g,x,y,r,h,rot,k,t,type,seed){
   if(k<.005)return;
   const green=type==='moss',cold=type==='ice';
   const hot=green?'#a6d035':cold?'#4894bc':'#f47519';
   g.save();g.translate(x,y);g.rotate(rot);g.scale(r/65,h/95);
   const z=.14+.86*k;
   pool(g,0,0,117,158,hot,.36*k);
   // Opposed folds pull back on their own tendons. The two halves
   // are intentionally uneven. They leave only a burnt seam when shut.
   for(const d of [-1,1]){
     g.save();g.scale(d,1);
     g.beginPath();g.moveTo(1,-103);
     g.bezierCurveTo(23,-87,89*z+12,-56,64*z+17,5);
     g.bezierCurveTo(65*z+12,57,17,93,-1,101);
     g.quadraticCurveTo(53*z,0,1,-103);
     g.fillStyle=grad(g,0,-99,31,99,'#120c1a','#562233','#1b1125','#100e1c','#583037');
     g.fill();
     for(let i=0;i<19;i++){
       const v=(i+.5)/19,a=sin(PI*v),q=rand(seed+i*3+61*d),X=a*(51*z+6),Y=184*v-92;
       g.beginPath();g.moveTo(X,Y);
       g.bezierCurveTo(X+17,Y-12,X+(.45+q)*43*a,Y-29,X+(36+q*55)*a,Y+(q-.6)*60);
       g.quadraticCurveTo(X+23,Y-23,X,Y+12*a);
       const w=(29+39*q)*a;
       g.fillStyle=grad(g,X,Y,X+w,Y-8,i%3?'#381429':'#71353a',green?'#353027a0':'#210f29c1','#120d2200');
       g.fill()
     }
     g.restore()
   }
   g.save();g.scale(k,1);
   const opening=new Path2D('M0 -95 C24 -73 61 -42 59 2 C59 32 26 70 0 97 C-20 70 -57 38 -59 -1 C-55 -44 -25 -74 0 -95Z');
   g.clip(opening);
   g.drawImage(iris(type),-64,-96,128,192);
   const X=7*sin(8*t+seed%6)-3,Y=-6+3*cos(13*t);
   g.save();g.translate(X,Y);g.scale(.71+.35*sin(PI*t)+.3*pass(t,.41,.49),1);
   path(g,'M-1 -78 C8 -38 26 -8 13 29 Q4 53 -1 78 Q-3 52 -13 19 Q-22 -8 -1 -78Z',
     grad(g,-17,0,16,0,'#51201f','#170c1a','#09091a','#461928'),cold?'#a9f1e5b0':green?'#ecf8a8bb':'#ffe16ed3',1.8);
   g.restore();
   const glass=g.createRadialGradient(-13,-19,23,0,0,91);
   glass.addColorStop(0,'#fff8c203');glass.addColorStop(.55,'#48153015');glass.addColorStop(1,'#210522ed');
   g.fillStyle=glass;g.fillRect(-66,-98,132,196);
   path(g,'M-33 -43 Q-18 -72 11 -61 Q-17 -61 -32 -32Z','#fffbd9a0');
   path(g,'M-38 -18 Q-22 -45 -10 -35 Q-26 -30 -38 -18Z','#fff9e097');
   path(g,'M31 43 Q44 24 44 5 Q47 30 31 43Z','#fffed48a');
   g.restore();
   g.scale(k,1);g.lineWidth=2;
   g.strokeStyle=grad(g,-42,-62,55,71,'#a96933','#fee197','#85312d','#cc9556','#391525');g.stroke(opening);
   g.restore()
 }
 function fissure(g,u,seed,ink,rim,d){
   const power=fade(u,.165,.38,.61,.9);
   if(power<.004)return;
   g.save();g.scale(1,.59);g.globalAlpha*=power;
   const roll=k=>rand(seed+1907*k);
   for(let j=0;j<10;j++){
     const a=tau*j/10+.39*roll(j),r=(116+192*roll(22+j))*pass(u,.12+.08*roll(36+j),.475);
     g.save();g.rotate(a);g.beginPath();g.moveTo(12,1);
     const p=[];
     for(let i=1;i<=8;i++){
       const x=r*i/8,b=(roll(j*41+i)-.5)*29+i*sin(j*1.86)*3;
       p.push([x,b]);g.lineTo(x,b-5*(1-i/8))
     }
     for(let i=7;i>=0;i--)g.lineTo(p[i][0],p[i][1]+1.2*(7-i));
     g.closePath();g.fillStyle=grad(g,0,0,max(1,r),0,ink,ink+'d1',ink+'00');g.fill();
     g.beginPath();g.moveTo(14,2);
     for(let i=0;i<p.length-1;i++)g.lineTo(...p[i]);
     g.strokeStyle=grad(g,0,0,max(1,r),0,rim+'cf',rim+'54',rim+'00');g.lineWidth=2;g.stroke();
     if(d>.45){
       g.beginPath();g.moveTo(...p[3]);g.lineTo(p[4][0],p[3][1]+19);g.lineTo(p[4][0]-6,p[3][1]+28);g.lineTo(p[5][0],p[3][1]+39);
       g.strokeStyle=ink+'80';g.lineWidth=1.5;g.stroke()
     }
     g.restore()
   }
   g.restore()
 }
// The imperial housing is forged in four plates. Its catches draw in
 // first and release under pressure, followed by a short trail of shards.
 function seal(g,u,seed){
   const latch=pass(u,.05,.305),release=pass(u,.372,.545),shatter=pass(u,.41,.62);
   const opacity=fade(u,.018,.158,.455,.665);
   if(opacity<.005)return;
   g.save();g.globalAlpha*=opacity;
   const G=grad(g,-114,-109,88,85,'#9b6634','#ffe490','#7f3e28','#402028','#d5984f','#5a2517');
   const angle=(1-latch)*.62+release*.38;
   for(let i=0;i<4;i++){
     const a=tau*i/4+.68;
     g.save();g.rotate(a+angle);g.translate(33*(1-latch)+130*release,0);g.rotate(.57*shatter);
     g.beginPath();g.arc(0,0,111,-.766,.766);
     g.arc(0,0,75,.766,-.766,true);g.closePath();g.fillStyle=G;g.fill();g.strokeStyle='#250e1d';g.lineWidth=3;g.stroke();
     for(let j=0;j<4;j++){
       g.beginPath();g.arc(0,0,[78,82,99,104][j],-.72,.72);
       g.strokeStyle=['#eeb859','#683625','#35182c','#efbe70'][j];g.lineWidth=j===1?7:2;g.stroke()
     }
     for(let j=-3;j<=3;j++){
       g.save();g.rotate(j*.192);
       path(g,'M84 0L93 -7L98 0L93 7Z','#461d35','#fdd488',1.2);
       path(g,'M89 0L93 -4L96 0L93 3Z',j%2?'#e27937':'#ffb33c');g.restore()
     }
     path(g,'M98 -12L123 -23L119 -12L152 0L118 14L123 24L98 13L86 0Z',G,'#3c1c20',2);
     path(g,'M100 0L114 -10L134 0L114 10Z','#662051','#ffcd76');
     path(g,'M104 0L115 -5L127 0L114 6Z','#eb8562');
     g.restore()
   }
   lid(g,0,0,51,71,.15*(1-latch),latch*(1-shatter),u,'amber',seed);
   for(let j=0;j<24;j++){
     const a=j*2.41,r=rand(seed+13*j),f=fade(u,.284+r*.09,.392+.051*r,.464,.582+r*.06);
     if(f<=0)continue;
     g.save();g.rotate(a);g.translate(9+175*shatter*r,0);g.globalAlpha*=f;
     g.scale(f*(.18+r*.94),.4+r*.71);
     path(g,'M0 0 L48 -4L89 0L66 2L191 5L45 6Z',grad(g,0,0,191,0,'#fff39d','#ed9c27','#c4521130'));
     g.restore()
   }
   pool(g,0,0,126,124,'#f69526',.78*fade(u,.34,.425,.449,.58));
   g.restore()
 }
 function pieces(g,u,seed){
   const close=pass(u,.08,.48),pull=pass(u,.509,.675),alpha=fade(u,.016,.18,.54,.69);
   if(alpha<.003)return;
   const delta=(1-close)**.78;
   for(let j=0;j<4;j++){
     const a=PI*.5*j+.24,z=(1-pull)*.96+.04,R=10+145*delta;
     g.save();g.globalAlpha*=alpha;
     g.translate(cos(a+.77)*R*z,sin(a+.77)*R*.6*z+36*pull);
     g.scale(z,z);g.rotate(delta*(j%2?1:-1)*.54+a);
     const ice=grad(g,3,83,84,0,'#28585b','#a0b6a4','#2a354f','#29283f','#d5c66d');
     const shard=new Path2D('M0 0L46 4L56 -8L78 0L112 11L107 16L105 35L123 63L89 54L93 93L64 85L47 106L29 91L5 119L0 82L7 52L-4 42Z');
     g.fillStyle=ice;g.fill(shard);g.strokeStyle='#ad9268';g.lineWidth=3;g.stroke(shard);
     g.clip(shard);g.rotate(-a);lid(g,0,0,73,95,-.13,.95,u,'ice',seed);
     g.rotate(a);path(g,'M86 13L74 39L92 50L101 23Z','#213048','#c6bb88');
     path(g,'M86 16L78 37L90 27Z','#97c6b4');g.restore()
   }
 }
 function mechanism(g,u,seed){
   // The diaphragm slides on top of the eye, opposite the toothed collar.
   const open=fade(u,.137,.388,.44,.633);
   g.save();g.rotate(.57*u);
   for(let i=0;i<10;i++){
     g.rotate(tau/10);g.save();g.translate(open*49,0);g.rotate(open*.34);
     const plate=grad(g,3,-4,56,21,'#32333e','#627b7f','#1d2632','#6e6251');
     path(g,'M-1 0Q31 -31 63 -17L83 -8Q73 19 59 23Q18 1 -1 0Z',plate,'#141320',1.4);
     path(g,'M4 -1Q31 -29 64 -16Q21 -21 4 -1Z','#e0c79c');
     path(g,'M23 -6L38 -11L43 -9L31 -5Z','#52c0dc');g.restore()
   }
   g.restore()
 }

 function oracle(g,code,u,d,seed){
   if(code==='BE_013')return seal(g,u,seed);
   if(code==='DMF_254')return pieces(g,u,seed);
   const gear=code==='BOT_424';
   const height=pass(u,.08,.32)*(1-pass(u,.46,.685));
   if(height<=0)return;
   const emerge=pass(u,.055,.29),q=pass(u,.455,.708);
   g.save();g.translate(0,-7+59*q);
   const size=.55+.58*emerge-.69*q;
   g.scale(size,size);g.globalAlpha*=fade(u,.04,.27,.49,.65);
   // Three parallax rings, using chipped segments rather than flat rays.
   const n=gear?22:13;
   for(let i=0;i<n;i++){
     const r=rand(seed+i*673),a=tau*(i+.17*r)/n+(seed%360)*.01745;
     const delay=pass(u,.03+.09*r,.27+.11*r);
     const lift=(1-delay)*(40+r*125)+q*50*(.3+r);
     const angle=a+(gear?.86:.12)*sin(6*u)+(1-delay)*.53;
     g.save();g.rotate(angle);g.translate(66+lift,0);g.scale(gear?.63:.69+r*.63,.85);
     g.globalAlpha*=delay;
     const dark=gear?'#30333f':'#260f25';
     const shell=grad(g,1,-22,22,16,dark,gear?'#8a6850':'#62284b',gear?'#e4bf88':'#aa535a','#341c34',dark);
     if(gear){
       path(g,'M-9 -14 L29 -17 L29 -10 L49 -9 L50 9 L29 11 L29 18 L-9 14Z',shell,'#161422',2);
       path(g,'M-5 -10H22L20 7L3 11Z','#1a1820','#b88056',2)
     }else{
       path(g,'M-17 -26 Q11 -35 32 -21 Q50 -11 74 -27 Q63 4 38 15 Q12 28 -21 22 Q-7 1 -17 -26Z',shell,dark,1);
       path(g,'M-3 -18Q8 -27 26 -19Q45 -8 62 -20 Q51 -7 31 -12 Q17 -18 -3 -18Z','#bd795f');
       path(g,'M-4 12Q23 25 56 1 Q31 26 -4 18Z','#210f21');
       path(g,'M-8 -6Q12 -15 29 -4Q21 14 1 11Z','#351421');
       path(g,'M-4 -3Q13 -9 22 -3Q12 10 1 6Z','#ef7f33')
     }
     g.restore()
   }
   if(gear){
     for(let i=0;i<3;i++){
       g.beginPath();g.arc(0,0,68-i*4,0,tau);
       g.strokeStyle=['#302330','#b48857','#564134'][i];g.lineWidth=5;g.stroke()
     }
   }
   const kind=gear?'ice':'amber';
   lid(g,0,0,70,gear?65:84,(code==='OG_280'?-1:1)*(.45-.38*height),height,u,kind,seed);
   if(gear)mechanism(g,u,seed);
   g.restore()
 }
 function dream(g,u,seed){
   // One tall central aperture with two independently closing satellite eyes.
   for(let j of [1,-1,0]){
     const off=j===1?.03:j===-1?.065:0;
     const k=fade(u,.025+off,.265+off,.433+off,.575+off);
     if(k<.005)continue;
     const x=j*(99+22*(1-k));
     g.save();g.globalAlpha*=fade(u,.005+off,.18+off,.44+off,.61+off);
     lid(g,x,j?-7+4*j:-21,j?34:65,j?58:112,j*.38,k,u,'amber',seed+j);g.restore()
   }
 }
 function infection(g,code,u,d,seed,clip){
   const card=code==='BE_784',late=clip===248;
   const light=card?'#a1bd31':'#96a947',shade=card?'#253b19':'#2e2031';
   const opening=fade(u,late?.03:.14,late?.21:.35,.48,.735);
   if(opening<=0)return;
   g.save();g.globalAlpha*=opening;
   // Poison vapour rolls in on a corkscrew before the hooked blades shear it.
   for(let j=0;j<8;j++){
     const a=j*2.41+(card?1:-1)*u*4.7,r=71*opening+10*sin(j*4.6);
     mist(g,j%2?light:shade,r*cos(a),r*.67*sin(a),111,47,a+.43,.81)
   }
   for(const side of [-1,1]){
     for(let j=0;j<(card?3:1);j++){
       const q=pass(u,.04+j*.032,.41+j*.033);
       g.save();g.scale(side,1);g.translate((1-q)*175+13,9);
       g.rotate((j-1)*.45+(1-q)*.88);g.scale(1+.12*sin(j+seed),.68);
       const chitin=grad(g,92,-102,170,32,'#aea486','#4c3335','#1a0e20','#412338','#14101c','#826a54');
       path(g,'M43 36 Q74 -58 156 -69 L135 -52 Q178 -68 244 -48 Q171 -33 155 11 L161 -11 Q113 -5 100 49 L89 27 Q60 33 43 36Z',chitin);
       path(g,'M44 36 Q94 -57 157 -68 Q79 -28 44 36Z',light);
       path(g,'M98 3 Q123 -49 214 -50 Q151 -42 116 -9Z',shade);
       path(g,'M130 -20 Q160 -46 216 -48 Q161 -41 131 -16Z',light);
       g.restore()
     }
   }
   if(!card){
     for(let i=0;i<9;i++){
       const side=i%2?1:-1,w=pass(u,.16+.013*i,.49+.015*i);
       const ang=(i-4)*.286,sz=(.63+.39*rand(seed+i))*w;
       if(!sz)continue;
       g.save();g.rotate(ang);g.scale(side*sz,sz);g.translate(60,18);
       g.rotate((1-w)*1.2);
       path(g,'M-13 8Q51 -66 124 -25Q186 12 259 -37Q217 27 120 -8Q40 -25 19 32Z',
         grad(g,23,-34,10,32,'#a8af58','#3f4436','#211322','#140f19'));
       path(g,'M78 -31Q109 -37 156 -13Q124 -18 78 -31Z','#bdab60');
       path(g,'M47 -22L80 -76L71 -31L124 -66L103 -24Z','#312432','#ac9152',1.3);
       g.restore()
     }
   }
   for(let j of card?[-2,2,-1,1,0]:[-1,1,0]){
     const k=abs(j),angle=Math.sign(j)*(card?.52:.9);
     const x=j*(k===2?51:62),y=k===2?22:k===1?-25:card?0:-8;
     const op=fade(u,.07+.035*k+(late?0:.094),.32+.022*k,.45+.01*k,.68);
     lid(g,x,y,k?18:card?26:41,k?38:card?59:68,angle,op,u,'moss',seed+j*97)
   }
   g.restore()
 }
 function forCard(code,clip){
   const familyName=family.get(code);
   if(!familyName)return;
   const sea=familyName==='deep',green=familyName==='blight'&&code!=='OG_042',gear=code==='BOT_424';
   const pigment=sea?'#34548c':green?'#617d22':gear?'#50738c':'#661655';
   const edge=sea?'#68dce0':green?'#b2d338':gear?'#91b6de':'#e47539';
   const mode=green?'wild':gear?'metal':'chitin';
   return {mode,
     back(g,u,d,seed,v){
       const t=fade(u,0,.22,.505,.867);
       pool(g,0,0,392,174,'#190e26',.93*t);
       const n=d>.4?13:8;
       for(let j=0;j<n;j++){
         const q=rand(seed+j),a=j*2.4+q+u*.63,r=(1-pass(u,0,.41))*(.35+.65*q);
         const x=(120+q*159)*cos(a)*(1+r),y=(55+q*27)*sin(a);
         mist(g,j%3===0?'#251631':pigment,x,y,136+q*64,62+q*54,q*3-u*1.5,t*(.51+q*.4))
       }
       fissure(g,u,seed,'#231124',edge,d)
     },
     scripted:code!=='DMF_004'&&code!=='OG_042',
     draw(g,u,s,d,seed){
       if(sea)StageAbyss.paint(g,code,u,s,d,seed);
       else if(familyName==='pupil')oracle(g,code,u,d,seed);
       else if(familyName==='omen')dream(g,u,seed);
       else if(familyName==='blight')infection(g,code,u,d,seed,clip);

     },
     front(g,u,d,seed,v){
       const tail=pass(u,.424,.729),x=v.x*tail,y=v.y*tail,t=fade(u,.32,.48,.62,.925);
       // Pull the last strips of vapour towards the real slot. An elliptical
       // wake marks the actual portrait without covering its stats.
       for(let i=0;i<8;i++){
         const b=i*.7854+u*3.2,q=rand(seed+i*5),r=67+104*(1-tail);
         const X=x+cos(b)*r,Y=y+sin(b)*(.7*r);
         mist(g,i%3===0?edge:pigment,X,Y,64+q*50,21+16*q,b+1.3,t*(.28+.34*q))
       }
       const count=d<.4?19:38;
       for(let i=0;i<count;i++){
         const q=rand(seed+i*37),a=q*tau+u*.4;
         const f=(u-.344-rand(seed+i*301)*.125)/.433;
         if(f<=0||f>=1)continue;
         const R=62+(.61+.74*rand(seed+i))*230*(1-(1-f)**2);
         const X=cos(a)*R,Y=sin(a)*R*.53-35*sin(PI*f);
         g.save();g.translate(X,Y);g.rotate(a+f*1.2);
         g.globalAlpha*=sin(PI*f)*.86;
         g.fillStyle=i%2?edge:'#edd192';g.beginPath();g.moveTo(0,0);g.lineTo(2+16*(1-f)*q,-1.4);g.lineTo(1,1.3);g.fill();g.restore()
       }
       contact(g,mode,u,seed,d,v.x,v.y+16,true,.93)
     }
   }
 }
 return {forCard,family}
})();
