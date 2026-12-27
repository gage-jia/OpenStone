// Eight hand-choreographed entrances. The compositor supplies an absolute clock,
// a transparent plane and a separate portrait mask. No random values per frame.
globalThis.StageSpecial=(()=>{
 const {sin,cos,PI,exp,abs,min,max,sqrt}=Math, tau=2*PI;
 const sat=x=>max(0,min(1,x)),smooth=x=>{x=sat(x);return x*x*(3-2*x)};
 const out=x=>1-(1-sat(x))**3;
 const signs=[-1,1];
 // These channels must be independent or debris forms a visible lattice.
 let seed=74119;
 const sample=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const seeds=Array.from({length:128},()=>[sample(),sample(),sample(),sample()]);
 const colors={
   EX1_559:['#6225d6','#ff8d2f','#fff4a4'],LOE_077:['#129c99','#ffb949','#fff4a3'],
   ETC_080:['#de4fff','#ffbd46','#fff2ae'],BE_013:['#9829f6','#ff8dfb','#ffd55e'],
   BE_009:['#12b1fd','#4ff3da','#e698ff'],EX1_298:['#ff400c','#ffa20d','#fff382'],
   GIL_820:['#158da1','#61efb8','#f2ff80'],VAC_702:['#ec3166','#ffb127','#fff8b5']
 };
 // Shared soft sprites with transparent gutters for bilinear filtering.
 const kernels=new Map();
 window.addEventListener('openstonepressure',()=>kernels.clear());
 function kernel(color){
   if(!kernels.has(color)){
     const c=document.createElement('canvas');c.width=c.height=128;
     const g=c.getContext('2d'),p=g.createRadialGradient(64,64,0,64,64,63);
     for(const [r,a] of [[0,'ff'],[.12,'da'],[.33,'83'],[.51,'3e'],[.77,'0b'],[1,'00']])p.addColorStop(r,color+a);
     g.fillStyle=p;g.fillRect(0,0,128,128);if(kernels.size>=64)kernels.delete(kernels.keys().next().value);kernels.set(color,c);
   }
   return kernels.get(color);
 }
 // A second, irregular falloff is used for spray and rolling smoke. Compose
 // it from soft puffs once, avoiding filters and readback during a frame.
 function cloud(c){
   const key='mist'+c;
   if(!kernels.has(key)){
     const canvas=document.createElement('canvas');canvas.width=canvas.height=144;
     const m=canvas.getContext('2d'),spot=kernel(c);
     for(let i=0;i<95;i++){
       const [x,y,z,k]=seeds[i],r=5+24*z*z;
       m.globalAlpha=.22+.38*k;
       m.drawImage(spot,72+43*sin(x*tau)*y-r,72+43*cos(x*tau)*y-r,r*2,r*2);
     }
     if(kernels.size>=64)kernels.delete(kernels.keys().next().value);kernels.set(key,canvas);
   }
   return kernels.get(key);
 }
 function paint(g,code,ms,duration,hit,side,detail=1,point={x:0,y:42}){
   const id=typeof code==='string'?code.replace(/^CORE_/,''):'';
   if(!Object.prototype.hasOwnProperty.call(colors,id))return false;
   if(!(ms>0&&ms<duration&&Number.isFinite(duration)))return true;
   const [shade,light,white]=colors[id],level=sat(detail),t=ms/1000;
   const land=min(duration*.98,max(hit||duration*.35,1)),age=ms-land,life=duration-land;
   const u=sat(ms/land),r=sat(age/life),rise=smooth(u),peak=exp(-((age/min(208,duration*.14))**2));
   const fade=g.globalAlpha*smooth(ms/min(265,.54*land))*(1-smooth((r-.51)/.49));
   if(fade<.001)return true;
   const force=.34+.66*smooth(u/.85)-.32*smooth(r/.57);
   const sweep=out((age+85)/min(1020,life)),tail=1-smooth((age-90)/min(1420,life*.86));
   const full=id==='EX1_559'||id==='LOE_077';
   g.save();g.scale(1,!full&&side===1?-1:1);
   g.globalCompositeOperation='source-over';g.lineCap='round';g.lineJoin='round';
   function opacity(a){g.globalAlpha=fade*sat(a)}
   function glow(x,y,w,h,c,a,angle=0){
     if(!full&&!angle)h=min(h,110-y,220+y);
     if(a<.004||w<.1||h<.1)return;
     opacity(a);
     if(angle){g.save();g.translate(x,y);g.rotate(angle);g.drawImage(kernel(c),-w,-h,w*2,h*2);g.restore()}
     else g.drawImage(kernel(c),x-w,y-h,w*2,h*2);
   }
   function puff(x,y,w,h,c,a){
     if(!full)h=min(h,110-y,220+y);if(a<.01||h<.1)return;
     opacity(a);g.drawImage(cloud(c),x-w,y-h,w*2,h*2);
   }
   function line(c,w,a=1){opacity(a);g.lineWidth=w;g.strokeStyle=c;g.stroke()}
   function fill(c,a=1){opacity(a);g.fillStyle=c;g.fill()}
   function tint(x,y,X,Y,...stops){
     const p=g.createLinearGradient(x,y,X,Y);
     stops.forEach((c,i)=>p.addColorStop(i/(stops.length-1),c));
     return p;
   }
   function ellipse(x,y,a,b,rot=0){g.beginPath();g.ellipse(x,y,a,b,rot,0,tau)}
   function star(x,y,w,c,a,angle=0){
     if(w<.3||a<.01)return;
     glow(x,y,w*1.55,w*1.55,c,a*.65);
     g.save();g.translate(x,y);g.rotate(angle);g.beginPath();
     g.moveTo(0,-w);g.quadraticCurveTo(.06*w,-.06*w,.82*w,0);
     g.quadraticCurveTo(.06*w,.06*w,0,w);g.quadraticCurveTo(-.06*w,.06*w,-.82*w,0);
     g.quadraticCurveTo(-.06*w,-.06*w,0,-w);fill('#fffde9',a);g.restore();
   }
   // Curved veils of vapor. Each strand widens, folds across the next and
   // disappears at its ends. Vary their tilt independently of the floor.
   function veil(s,x,y,dx,dy,bend,w,angle,c,h,a){
     if(a<.005)return;
     g.save();g.translate(x,y);g.scale(s,1);g.rotate(angle);
     const p=tint(0,0,dx,dy,c+'00',c,h,c+'00');
     g.beginPath();g.moveTo(0,0);
     g.bezierCurveTo(dx*.3,bend+w,dx*.55,dy-bend+w,dx,dy);
     g.bezierCurveTo(dx*.55,dy-bend-w*.33,dx*.33,bend-w,0,0);
     fill(p,a*.46);
     g.beginPath();g.moveTo(0,0);g.bezierCurveTo(dx*.3,bend+w,dx*.55,dy-bend+w,dx,dy);
     line(p,1.3,a*.76);g.restore();
   }
   function flash(x,y,w,a,tilt=0){
     glow(x,y,w,6,white,a*.88,tilt);glow(x,y,w*.68,2,'#fffedd',a,tilt);
     glow(x,y,w*.36,40,light,.61*a);star(x,y,22,white,a,tilt);
   }
   // A pressure wave in the plane of the board. Skip the dim back edge
   // behind the portrait and use streaks that disperse in perspective.
   function ground(y,k,c,h,a,bands=3){
     glow(0,y,211*k,46*k,c,.56*a);
     for(const s of signs){
       g.save();g.scale(s,1);
       for(let j=0;j<bands;j++){
         const x=(93+j*27+63*sweep)*k,b=(23+j*6)*k,dy=sin(t*2+j+s)*5;
         const grad=tint(17,y,x,y,c+'00',h,c,h+'00');
         g.beginPath();g.moveTo(16,y+b);g.bezierCurveTo(x*.8,y+b+dy,x*1.3,y-b*.51,39,y-b*.8);
         line(grad,6-j,.21*a);line(grad,1.7-.32*j,a*.72);
       }
       g.restore();
     }
   }
   function sparks(c,h,n,distance,height,a){
     if(a<.01)return;
     for(let i=0;i<n*(.46+.54*level);i++){
       const [q,v,z,k]=seeds[i],f=sat((age+land*min(.46,.16+v*.36))/(min(life,1320)*(.61+k*.68)));
       const power=sin(PI*f)*a;if(power<.01)continue;
       const d=out(f),x=(i%2?1:-1)*(18+d*(30+q*distance)),y=12+f*43-d*(18+z*height);
       const rot=Math.atan2(y-12,x),w=(6+12*k)*(1-f)+1;
       glow(x,y,w*1.6,5+k*4,c,power*.85,rot);
       ellipse(x,y,w,1.18+v*.66,rot);fill(i%4?h:c,power);
       if(!(i%8))star(x,y,(4+7*q)*power,c,power,t);
     }
   }
   if(full){
     // These two sequences begin in screen space. A moving focus connects the
     // central set piece to the actual slot, even at either end of a full row.
     const x=Number.isFinite(point?.x)?point.x:0,y=Number.isFinite(point?.y)?point.y:42;
     const mage=id==='EX1_559',direction=side===1?-1:1;
     const gather=smooth(u/.55),release=out((u-.72)/.28),echo=out(r/.82);
     const aim=smooth((u-.58)/.42),cx=x*aim,cy=-24+(y+24)*aim;
     const accent=mage?'#cb92ff':'#ffe28c',mist=mage?'#4823cf':'#c07316';
     const power=(.23+.77*gather)*(1-smooth((r-.28)/.72));
     // Far light, a middle layer of vapor, and closer motes. Their motion is
     // independent of the target slot so the edge of the field stays active.
     for(const s of signs){
       glow(s*210,-27,321,223,mist,.54*power);
       for(let i=0;i<9;i++){
         const [q,v,z]=seeds[i+(s+1)*11];
         const f=t*1.44+q*tau,px=s*(37+330*v+37*sin(f)),py=303*z-147+36*cos(f);
         puff(px,py,103,83,i%3?mist:light,power*(.15+.13*q));
       }
     }
     for(let i=0;i<44+72*level;i++){
       const [q,z,v,k]=seeds[i],f=(v+t*(.25+.32*q))%1;
       const px=(i%2?1:-1)*(22+389*z+17*sin(f*6+k*8)),py=208-421*f;
       const a=sin(f*PI)*power,w=.72+1.3*k,c=i%3===0?white:light;
       glow(px,py,w*6,w*6,c,a*.65);
       if(i%7){ellipse(px,py,w,w*1.3,q*PI);fill(c,a)}
       else star(px,py,5+6*z,c,a*.82,f);
     }
     if(mage){
       // A tilted, counter-rotating celestial dial. Broken luminous arcs,
       // constellations and cut crystals occupy three different orbital planes.
       const open=out(u/.62),disk=gather*(1-smooth((r-.14)/.66));
       const spin=direction*(.59*t+.41*release+.65*echo);
       const centerX=x*aim*.26,centerY=-19+(y+19)*aim*.29;
       const radius=(.3+.7*open)*(1+.11*peak+.27*echo);
       glow(centerX,centerY,370,228,'#5c3de5',.73*disk);
       glow(centerX,centerY,207,192,'#28229a',.78*disk);
       for(let j=0;j<3;j++){
         const rad=[308,223,135][j],tilt=[.48,.65,.82][j]+.09*sin(t*1.9+j);
         const a=(.42+.48*open)*(1-smooth((r-.05*j)/.73));
         if(a<.01)continue;
         g.save();g.translate(centerX,centerY);
         g.rotate((j-1)*.21+.16*sin(spin*1.3+j));g.scale(radius,tilt*radius);
         g.rotate(spin*(j%2?-1.34:1.07)+j*.78);
         const c=j===1?'#8cfaff':'#e6acff',h=j===1?'#8279ff':'#bd63ff';
         const n=12-j*3;
         g.beginPath();
         for(let i=0;i<n;i++){
           const l=i*tau/n;
           g.moveTo(rad*cos(l+.04),rad*sin(l+.04));g.arc(0,0,rad,l+.04,l+tau/n-.034);
         }
         line(h,14,a*.18);line(c,4.2,a*.61);line('#fdf4ff',1.04,a);
         for(let i=0;i<n;i++){
           const theta=i*tau/n;
           g.save();g.rotate(theta);
           g.beginPath();g.arc(0,0,rad-15,.035,tau/n-.035);
           g.lineTo((rad-31)*cos(tau/n*.5),(rad-31)*sin(tau/n*.5));
           g.closePath();line(c,1.18,a*.79);
           if(level>.29){
             g.beginPath();
             for(let k=1;k<6;k++){
               const phi=k*tau/(6*n),r=rad+(k===3?15:9);
               g.moveTo((rad+4)*cos(phi),(rad+4)*sin(phi));g.lineTo(r*cos(phi),r*sin(phi));
             }
             line(c,1.15,a*.56);
           }
           g.beginPath();g.moveTo(rad-19,0);g.lineTo(rad,-7);g.lineTo(rad+15,0);
           g.lineTo(rad,7);g.closePath();fill(h,a);line(c,1.25,a);
           glow(rad,0,34,29,c,a*.83);star(rad,0,10+6*cos(t*2+i),c,a);
           g.restore();
         }
         g.restore();
       }
       // A fireball follows a quadratic flight path. Sample its own recent
       // positions for the tapered tail, never a straight tangent line.
       function meteor(ax,ay,bx,by,ex,ey,f,w,a,seed){
         if(a<.01||f<=0||f>=1)return;
         const X=q=>(1-q)*(1-q)*ax+2*(1-q)*q*bx+q*q*ex;
         const Y=q=>(1-q)*(1-q)*ay+2*(1-q)*q*by+q*q*ey;
         const px=X(f),py=Y(f),last=max(0,f-.34);
         const rot=Math.atan2(py-Y(f-.018),px-X(f-.018));
         const flow=tint(X(last),Y(last),px,py,'#a51cf000','#f4397090','#ff7112','#ffeb65');
         for(let i=0;i<3+5*level;i++){
           const q=last+(f-last)*i/(3+5*level),v=i/(3+5*level);
           const wx=X(q),wy=Y(q),r=w*(1.74-v*.5);
           puff(wx,wy,r*1.51,r*1.44,i%2?'#ef4751':'#ffa616',a*.63*v);
           if(i%2)glow(wx+w*sin(i*3+seed),wy+w*cos(i*3+seed),w*.72,w*.62,'#ffc043',a*v);
         }
         for(let j=0;j<3;j++){
           const span=last+(f-last)*j*.17;
           g.beginPath();g.moveTo(X(span),Y(span));
           for(let l=1;l<=9;l++){
             const q=span+(f-span)*l/9,k=sin(l*.71+t*5+seed)*w*(1-l/9);
             g.lineTo(X(q)-k*sin(rot),Y(q)+k*cos(rot));
           }
           line(flow,w*(1.62-j*.58),a*(.23+.19*j));
         }
         glow(px,py,w*4.6,w*3.2,'#ff4d07',a,rot);
         g.save();g.translate(px,py);g.rotate(rot);g.scale(w,w);
         for(let j=0;j<4;j++){
           const k=sin(6*t+j*2+seed)*.47,dy=(j-1.5)*.34;
           g.beginPath();g.moveTo(.41,dy-.39);
           g.bezierCurveTo(-1,-.8+dy,-1.7,k+dy,-3.7+.5*j,dy+k*.44);
           g.quadraticCurveTo(-1.37,.83+k+dy,.54,dy+.32);
           fill(j%2?'#ff9424':'#ff4416',a*.78);
         }
         ellipse(0,0,1.1,.93);fill('#ffba23',a*.86);
         ellipse(.16,-.03,.79,.72);fill('#fff390',a*.87);
         glow(.22,-.09,1.33,1.16,'#fffbd9',a);
         puff(-.27,-.35,1.36,1.01,'#fff8aa',a*.86);
         g.restore();
       }
       // Ignition, inward spiral, then two staggered volleys across the field.
       for(let i=0;i<8;i++){
         const angle=tau*i/8+.29*direction,f=sat((u-.06-.12*seeds[i][1])/.81);
         const a=sin(f*PI)**.55;
         meteor(479*cos(angle),269*sin(angle),331*cos(angle+direction*1.26),
           224*sin(angle+direction*1.26),cx,cy,f,9+9*seeds[i][0],a,i);
       }
       for(let i=0;i<12+Math.floor(level*7);i++){
         const [q,v,z,k]=seeds[i],s=i%2?1:-1;
         const f=sat((age+land*(.35-.19*v)-life*(i%3===1?.17:0))/(land*.24+life*(.41+.37*z)));
         const a=smooth(f/.16)*(1-smooth((f-.82)/.18));
         meteor(x,y,s*(66+223*k),-334+565*q,s*(438+94*z),-283+569*v,f,8+11*q,a,i);
       }
       const core=smooth(u/.5)*(1-smooth((u-.76)/.24));
       glow(cx,cy,159,149,'#f5495f',core);
       glow(cx,cy,80,80,'#ffb522',core);glow(cx,cy,42,39,'#fff5b7',core);
       for(let i=0;i<11;i++){
         const theta=i*2.4+spin*2,dist=(19+12*cos(i+t*2))*core;
         puff(cx+cos(theta)*dist,cy+sin(theta)*dist,38,37,i%2?'#ffab21':'#ffe383',core*.72);
       }
       flash(cx,cy,323,core*.79,-.13);flash(x,y-26,411,peak,-.06);
     }else{
       // An expedition relic wakes under the sand. Gold flight feathers
       // unfold behind a turquoise scarab. Two successive echoes crack the seal.
       const open=out((u-.14)/.75),fold=smooth((r-.09)/.6);
       const wingPower=smooth(u/.47)*(1-smooth((r-.19)/.62));
       const drift=.18*sin(t*3),shift=x*aim,seat=-15+(y+15)*aim;
       for(const s of signs){
         g.save();g.scale(s,1);
         for(let i=0;i<10;i++){
           const [q,v]=seeds[i+(s+1)*9],top=78+401*q;
           const p=tint(top,-220,39+234*q,169,'#f7be5200','#f9cb6b','#ffa93100');
           g.beginPath();g.moveTo(top,-222);g.lineTo(top+16+27*v,-226);
           g.lineTo(66+193*q+21*sin(t+i),182);g.lineTo(32+205*q,179);
           fill(p,power*(.045+.112*v));
         }
         for(let i=0;i<6;i++){
           const f=(t*.53+seeds[i][2])%1;
           puff(353-211*f,146-133*f+14*sin(t*3+i),121,78,'#e69226',sin(f*PI)*.48*power);
         }
         g.restore();
       }
       // Hundreds of overlapping, nearly transparent brush strokes can
       // quantize to black on 8-bit premultiplied software canvases.
       if(wingPower*fade>.022)for(const s of signs){
         g.save();g.translate(shift,seat);g.scale(s,1);
         const hinge=.88*(1-open)+.58*fold-.17*peak+.11*sin(t*2.8+s*.17)-seat*.0019;
         const span=max(.61,min(1.46,1-s*shift/443));
         g.rotate(hinge);g.scale((.35+.65*open-.29*fold)*span,.63+.37*open);
         glow(173,-39,248,153,'#138e91',wingPower*.73,-.19);
         // Each overlapping feather pivots at a different rate. Warm bevel,
         // dark shaft, cool enamel and a moving edge glint give it depth.
         for(let j=14;j>=0;j--){
           const q=j/14,w=13+7*sin(PI*q),angle=-.42+q*1.54;
           const length=(359-185*q+27*sin(PI*q))*(.9+.1*cos(q*6+t));
           const bend=-29-54*q+32*sin(t*4+j*.34+s*.08)+9*cos(j*2.63);
           g.save();g.translate(29+20*q,-14+24*q);
           g.rotate(angle+(1-open)*(.68-q)+drift*q);
           const gold=tint(0,-20,length,0,'#895423','#f4b334','#ffe69a','#a04a1a','#ffcf63','#fff9c6');
           const enamel=tint(0,0,length,0,'#034158','#10747a','#14c8bb','#226084','#5effdc');
           g.beginPath();g.moveTo(0,0);
           g.bezierCurveTo(length*.36,-2*w,length*.74,bend-w,length,bend*.42);
           g.bezierCurveTo(length*.81,bend+2.3*w,length*.31,2*w,0,0);
           fill(gold,wingPower*.92);line('#fff1a3',1.1,wingPower*.68);
           g.beginPath();g.moveTo(32,0);
           g.bezierCurveTo(length*.43,-1.49*w,length*.73,bend-.44*w,length*.964,bend*.46);
           g.bezierCurveTo(length*.75,bend+1.38*w,length*.41,1.39*w,32,0);
           fill(enamel,wingPower*.94);
           glow(length*.67,bend*.46,54,16,'#2ae3ee',wingPower*.38);
           g.beginPath();g.moveTo(29,1);g.bezierCurveTo(length*.29,0,length*.7,bend*.52,length*.95,bend*.47);
           line('#ffde72',1.21,wingPower*.88);
           if(j%3===0||level>.62){
             const k=.5+.5*sin(t*4+j);
             glow(length*.89,bend*.56,40,9,'#f7ffcf',k*wingPower*.71);
             if(j%3===0)star(length,bend*.42,6+5*k,'#ffbc32',wingPower*.95,.48);
           }
           g.restore();
         }
         // Swept gold shoulders cover the joints of both fans.
         const shell=tint(7,15,207,-112,'#783a14','#ffe184','#bb6d24','#fff0a0','#c68331');
         for(let j=0;j<3;j++){
           g.save();g.rotate(j*.235);
           g.beginPath();g.moveTo(16,-11);g.quadraticCurveTo(89,-133,220-j*26,-119);
           g.bezierCurveTo(141,-97,124,16,16,22);
           fill(shell,wingPower*.94);line('#fff3be',1.66,wingPower);
           g.beginPath();g.moveTo(32,3);g.quadraticCurveTo(92,-103,176-j*19,-105);
           g.quadraticCurveTo(110,-23,32,3);fill('#0e6171',wingPower*.8);
           const tip=137-15*j;
           g.beginPath();g.moveTo(44,-6);g.quadraticCurveTo(88,-83,tip,-91);
           g.quadraticCurveTo(98,-48,44,-6);fill('#3ac9bd',wingPower*.82);
           star(tip-10,-79,9,'#53ffc9',wingPower*.8,t);
           g.restore();
         }
         g.restore();
       }
       for(let i=0;i<28+22*level;i++){
         const [q,v,z,k]=seeds[i],f=(z+t*(.42+.39*k))%1;
         const px=(i%2?1:-1)*(356*v+49*f),py=125-273*q+54*sin(f*PI);
         const vis=sin(f*PI)*wingPower;
         puff(px,py,67,57,i%2?'#f4b326':'#6ffadb',vis*.32);
         if(i%4===0)star(px,py,4+7*k,'#fff3b0',vis,t);
       }
       // A faceted stone rises out of the wing casing, then collapses to the
       // chosen minion. Keep the wings wide while the stone travels.
       const stone=smooth(u/.36)*(1-smooth((u-.81)/.19));
       if(stone>.01){
         const scale=.49+.51*stone;
         g.save();g.translate(cx,cy);g.scale(scale,scale);
         glow(0,0,124,141,'#2bffe7',.77*stone);
         const gold=tint(-54,-61,55,54,'#864723','#ffd777','#995317','#fffacc','#ffc151','#bd6625');
         ellipse(0,0,52,66);fill(gold,stone);line('#fff9c2',2,stone);
         ellipse(0,0,43,57);fill('#0d5861',stone);line('#774117',3.5,stone);
         for(const s of signs){
           g.save();g.scale(s,1);
           g.beginPath();g.moveTo(3,-46);g.bezierCurveTo(42,-48,58,16,4,50);
           g.quadraticCurveTo(18,6,3,-46);
           fill(tint(0,0,41,-2,'#063e4a','#28bca6','#a6ffcd','#0e6b80'),stone);line('#f4c451',2,stone);
           g.beginPath();g.moveTo(0,-34);g.bezierCurveTo(46,-48,56,-77,56,-92);
           g.quadraticCurveTo(73,-35,0,-12);
           fill(gold,stone);
           g.restore();
         }
         g.beginPath();g.moveTo(0,-34);g.lineTo(21,-2);g.lineTo(0,35);g.lineTo(-21,-2);g.closePath();
         fill('#39ffd4',stone);line('#ffe687',2.8,stone);
         g.beginPath();g.moveTo(0,-33);g.lineTo(0,32);g.lineTo(-19,-2);fill('#e0fff4',.86*stone);
         flash(0,-13,145,stone);star(-24,-34,14,'#fffda2',stone,t);g.restore();
       }
       for(let j=0;j<2;j++){
         const f=sat((age+188-j*life*.22)/(life*.56+195)),a=sin(PI*f)**.71;
         if(a<.005)continue;
         const w=56+429*out(f),h=32+176*out(f);
         ellipse(x*(1-.57*f),y*(1-.5*f),w,h,j?.16:-.16);
         line(j?'#ffbb22':'#38ffe3',21,.18*a);line('#ffe697',3,.69*a);line('#fff8c1',.88,a);
         for(const s of signs){
           const px=x*(1-.57*f)+s*w,py=y*(1-.5*f)+s*w*(j?.16:-.16);
           star(px,py,21,a>.78?'#fff794':'#6efcd5',a,t*.63);
         }
       }
       flash(x,y-28,371,peak,.03);
     }
     // Near-plane debris follows the final shock front. A much wider spread
     // than the minion itself preserves the effect in both edge slots.
     for(let i=0;i<38+76*level;i++){
       const [q,v,z,k]=seeds[i],f=sat((age+land*(.28-.4*v))/(.06*land+life*(.53+.43*q)));
       const a=sin(f*PI);if(a<.004)continue;
       const s=i%2?1:-1,px=x+(s*(166+327*q)-x)*out(f);
       const py=y+(z*451-202-y)*out(f)-87*k*sin(f*PI)+41*f*f;
       const angle=Math.atan2(py-y,px-x),c=i%4===0?accent:white;
       const w=2+5*k;
       if(i%4===0)star(px,py,w*1.41,c,a,t+q);
       else{
         glow(px,py,w*3,8,light,a*.79,angle);
         ellipse(px,py,w*1.36,.78+z*1.12,angle);fill(c,a*.98);
       }
     }
     g.restore();return true;
   }
   // Soft backlight and drifting motes stay behind the larger foreground effects.
   glow(0,-51,287,161,shade,.4*force);
   for(let i=0;i<35+41*level;i++){
     const [q,v,z,k]=seeds[i],f=(t*(.23+.28*q)+z)%1;
     const x=(i%2?-1:1)*(37+240*v+28*f+9*sin(q*tau+3*f));
     const y=63-f*(75+181*k),power=sin(PI*f)**2*(.46+.42*k)*force;
     if(power<.01)continue;
     const c=i%3===0?white:light;
     glow(x,y,4+12*q,4+12*q,c,power*.75);
     if(i%4){ellipse(x,y,.55+1.3*q,.85+1.7*z,k*PI);fill(c,power)}
     else star(x,y,2+5*k,c,power,q+t*.5);
   }

   if(id==='ETC_080'){
     // Moving stage spots, columns of reflected violet light and footlights.
     const show=smooth(u/.58)*(1-smooth((r-.37)/.62));
     const beat=.55+.45*cos(age*.006);
     for(const s of signs){
       g.save();g.scale(s,1);
       glow(121,-15,164,116,'#6b1ac9',show*.57);
       for(let i=0;i<3;i++){
         const phase=t*(1.21+.41*i)+i*2+s*.41;
         const x=58+i*73+36*sin(phase),y=-175+i*17+6*cos(phase);
         const target=19+i*54+55*sin(phase*1.21)*(1-.67*peak);
         const c=i===1?'#d26bff':i?'#ff8936':'#ffcf60';
         const a=show*(.75+.14*cos(phase));
         for(const w of [58,26]){
           const beam=tint(x,y,target,32,c+'00',c+'be',c+'94',c+'26',c+'00');
           g.beginPath();g.moveTo(x-4,y);g.lineTo(target-w,38);
           g.quadraticCurveTo(target,54,target+w,38);g.lineTo(x+4,y);fill(beam,a*(w===58?.38:.58));
         }
         glow(target,27,76,19,c,a*.83);
         glow((target+x)/2,(y+32)/2,107,37,c,.29*a,Math.atan2(32-y,target-x));
         glow(x,y,63,37,c,a*.79);flash(x,y,66,a*.9,-.23);
       }
       for(let i=0;i<26;i++){
         const x=42+8.4*i,y=30-.06*x+8*sin(4*t+i*.17);
         const a=show*(1-smooth((i-13)/13)),h=(8+22*beat+50*(.54+.46*sin(4.9*t+i*.49+s))**2+18*cos(2*t+i*.8)**2)*a;
         if(h<1)continue;
         const grad=tint(x,y+8,x,y-h,'#8713ce00','#dc42ff66','#fe91ff','#fff3ff');
         g.beginPath();g.moveTo(x,y+8);g.lineTo(x,y-h);line(grad,4.1,.8*a);
         glow(x,y-h,10,12,'#f67eff',.68*a);
       }
       for(let i=0;i<4;i++){
         const f=sin(t*2+i*.48+s);
         veil(1,28,25,234,18*f-57,59*f,11,.06*i,'#ba2bff','#ffc7ff',show*.8);
       }
       g.restore();
     }
     glow(0,9,155,123,'#f361fa',show*.48);
     ground(32,1.18,'#f66cff','#fffdca',force);
     sparks('#ff9861','#fff7ad',64,240,183,1);
     flash(0,-47,255,peak);
     for(let i=0;i<16+level*16;i++){
       const [q,v,z]=seeds[i],f=(z+t*(.39+.21*v))%1;
       const x=(i%2?1:-1)*(38+q*219+30*f),y=24-(78+118*v)*f;
       star(x,y,(4+10*z)*sin(f*PI),'#ffbf42',sin(f*PI)*show,.3+t*.8+q);
     }
   }else if(id==='BE_013'){
     // The golden iris breaks through a bank of violet smoke. Its shell tears
     // apart just before impact, then the last wisps recede behind the actor.
     const open=smooth(u/.46)*(1-smooth((u-.76)/.24)),a=force*(.51+.49*tail);
     const y=-42+29*smooth((u-.69)/.31);
     for(const s of signs){
       g.save();g.scale(s,1);
       for(let j=0;j<7;j++){
         const phase=1.91*t+1.33*j+.7*s,dx=50+24*j+32*sweep;
         const w=23+10*cos(phase),dy=45*sin(phase*.54)-36;
         glow(dx,dy,w*2,50,'#7515de',a*.56);
         glow(dx+6*sin(phase),dy-13,39,48,'#ff4ff2',a*.4);
         veil(1,12,y,132+j*15,dy,72*sin(phase),w,-.18+.29*cos(phase),'#6a0ccd','#ff7aff',a*.84);
         puff(dx,dy,67,69,'#8115f3',a*.57);
         puff(dx-21,dy+13*cos(phase),49,52,'#ff59fe',a*.47);
       }
       g.restore();
     }
     glow(0,y,160,133,'#601695',a);glow(0,y,116,98,'#e33aff',.82*a);
     for(let j=0;j<9;j++){
       const rot=j*tau/9+t*1.06+.8*sweep,reach=39+33*open+52*sweep;
       g.save();g.translate(0,y);g.scale(1.36,.72);g.rotate(rot);
       const grad=tint(0,0,reach,0,'#f98aff00','#c236ef','#ffca64','#ffe98c00');
       g.beginPath();g.moveTo(21,-23);g.bezierCurveTo(reach*.96,-30,reach*.65,4,reach+9,23);
       g.bezierCurveTo(reach*.58,8,reach*.71,-16,22,1);
       fill(grad,a*(.86-.54*sweep));line(grad,1.4,a);g.restore();
     }
     if(open>.005){
       g.save();g.translate(0,y);g.scale(.6+.42*open,open);
       const bevel=tint(0,-57,0,57,'#ffe65e','#fc8b2f','#b940a2','#ffab44','#fff3aa');
       g.beginPath();g.moveTo(-73,1);g.bezierCurveTo(-42,-73,36,-70,73,0);
       g.bezierCurveTo(26,68,-26,68,-73,1);
       fill(tint(0,-50,0,50,'#55106d','#d122bf','#8e2cc6','#3b0c7e'),.94);
       line(bevel,6,1);line('#fff6b2',1.6,.91);
       const x=9*sin(t*4.7);
       glow(x,0,61,54,'#ff7831',.86);
       ellipse(x,0,29,45);fill(tint(x-29,0,x+29,0,'#cf3d13','#ffdb45','#fffbbf','#ffcf31','#fa650f'));
       for(let i=0;i<32;i++){
         const a=i*tau/32+sin(t)*.13;
         g.beginPath();g.moveTo(x+13*cos(a),32*sin(a));g.lineTo(x+28*cos(a),43*sin(a));
         line(i%2?'#ff8a2a':'#fff6b9',1.2,.75);
       }
       g.beginPath();g.moveTo(x,-41);g.quadraticCurveTo(x-24,0,x,41);g.quadraticCurveTo(x+24,0,x,-41);
       fill('#45105a');line('#fff5bb',2);
       star(x-11,-16,11,'#fff9ed',.98,-.3);g.restore();
     }
     ground(22,1,'#c040ea','#fff292',a,1);
     for(let j=0;j<17+13*level;j++){
       const [q,v,z]=seeds[j],angle=q*tau+t*(.73+v*.87),radius=36+32*v+101*sweep;
       const x=cos(angle)*radius,y=sin(angle)*radius*.38-6;
       puff(x,y,41+28*z,39+31*v,j%2?'#f433ed':'#8513f5',a*(.16+.39*sweep));
       glow(x,y,35,16,'#ffba4e',peak*.54,angle);
     }
     flash(0,y,244,peak,-.11);
     for(const s of signs)glow(s*(44+63*sweep),y,53,78,'#ffbd35',peak*.8);
     sparks('#dd59ff','#fff693',85,252,183,1);
   }else if(id==='BE_009'){
     // Electric forks drift coherently, while the water columns and tentacles
     // move at different speeds. No per-frame jitter or full-screen flashes.
     const storm=smooth(u/.63)*(1-smooth((age-50)/min(1880,life)));
     const lift=smooth(u/.87)*(1-smooth((age-65)/min(960,life)));
     for(const s of signs){
       g.save();g.scale(s,1);
       for(let j=0;j<3;j++){
         const n=3*j+s,dx=308-69*j,dy=j===0?-74:j===1?-165:61;
         const a=storm*(.58+.33*sin(5*t+n));
         const p=tint(25,0,dx,dy,'#b500fc00','#ff4dff','#fbd7ff','#cf3ef900');
         g.beginPath();g.moveTo(23,0);
         for(let i=1;i<=30;i++){
           const q=i/30,f=sin(q*PI);
           const x=23+(dx-23)*q+f*(19*sin(i*1.7+n+2*t)+7*cos(i*.6+t*3));
           const y=dy*q+f*(21*cos(i*.5+n+t*2.7)+9*sin(i*2.3+n+3*t));
           g.lineTo(x,y);
           if(i%6===0)glow(x,y,54,35,'#cc1eff',a*.49);
         }
         line(p,13,.13*a);line(p,5,.52*a);line(p,1.75,a);
       }
       glow(85,-39,143,128,'#136ac9',.78*storm);
       for(let j=0;j<5;j++){
         const f=sin(t*2.13+j+s*.5),b=42+11*j;
         veil(1,28,27,52+j*29,-(146-j*11+14*f)*storm,38*f,b*.45,-.1,'#1fbdee','#abfff8',storm);
       }
       // Model the curling tapered limbs around a cubic centre line. Carry
       // the surface highlights and suckers with the normal at each point.
       if(lift>.02)for(let j=2;j>=0;j--){
         const phase=t*2.46+s*.39+j*1.71,k=lift*(1-.06*j);
         const x=15+16*j,y=29-8*j,tx=x+k*(42+51*j+20*sin(phase)),ty=y-k*(163-61*j+12*cos(phase));
         const ax=x+k*(99+j*49+16*sin(phase)),ay=y+k*(67*j*.36-42);
         const bx=tx+k*(72+24*cos(phase)),by=ty+k*(-49+24*sin(phase));
         const outer=[],inner=[],points=[];
         for(let i=0;i<=24;i++){
           const v=i/24,w=1-v,c=w*w*w,d=3*v*w*w,e=3*v*v*w,f=v*v*v;
           const cx=c*x+d*ax+e*bx+f*tx,cy=c*y+d*ay+e*by+f*ty;
           const dx=w*w*(ax-x)+2*w*v*(bx-ax)+v*v*(tx-bx);
           const dy=w*w*(ay-y)+2*w*v*(by-ay)+v*v*(ty-by);
           const scale=k*(23*w+1)*(1+.18*sin(phase+v*7))/(sqrt(dx*dx+dy*dy)||1);
           outer.push([cx+dy*scale,cy-dx*scale]);inner.push([cx-dy*scale,cy+dx*scale]);
           points.push([cx,cy,Math.atan2(dy,dx)]);
         }
         const p=tint(x,y,tx,ty,'#27539200','#107fa4','#109a86','#7affaf','#bffce5');
         g.beginPath();for(const [x,y] of outer)g.lineTo(x,y);
         for(let i=24;i>=0;i--)g.lineTo(...inner[i]);
         fill(p,lift*.94);
         g.beginPath();for(const [x,y] of outer)g.lineTo(x,y);
         line(tint(x,y,tx,ty,'#adff8b00','#ddff77','#caffe3'),3,lift*.85);
         g.beginPath();for(const [x,y] of inner)g.lineTo(x,y);
         line(tint(x,y,tx,ty,'#07ced400','#5feeff','#b5ffe9'),2,lift*.91);
         for(let i=2;i<22;i+=level>.45?2:4){
           const [x,y,rot]=points[i],r=(5-i*.19)*lift;
           ellipse(x,y,r,r*1.3,rot);fill('#40a2b9',lift);line('#a7ff90',r*.39,lift);
         }
       }
       g.restore();
     }
     ground(21,1.32,'#20c3f0','#b3fff1',force,2);
     for(let j=0;j<16+16*level;j++){
       const [q,z,v,k]=seeds[j],theta=t*2+q*tau;
       const x=(j%2?1:-1)*(22+61*z+v*134*sweep),y=15+21*sin(theta)-k*38*sweep;
       puff(x,y,47,33+22*v,'#49d3ff',storm*.74);
       puff(x,y+4,37,22+15*v,'#ddfffe',storm*.55);
     }
     glow(0,-18,119,102,'#62ffcf',storm*.48);
     for(let j=0;j<24+28*level;j++){
       const [q,z,v,k]=seeds[j],p=(t*(.7+q*.53)+v)%1,a=sin(PI*p)*storm;
       const s=j%2?1:-1,x=s*(32+202*k*p),y=28-4*p*(1-p)*(56+127*z)+34*p;
       const angle=Math.atan2((8*p-4)*(56+127*z)+34,s*202*k);
       glow(x,y,17,9,'#5ce2ff',a,angle);ellipse(x,y,2+6*q,1+2*k,angle);fill('#bdffff',a);
     }
     flash(0,-22,174,peak);
     sparks('#36cbf5','#d7ffff',63,231,185,1);
   }else if(id==='EX1_298'){
     // The fault opens slowly. A hotter, faster front breaks through the
     // darker smoke, flinging fragments out on individual ballistic paths.
     const heat=.18+.82*smooth(u/.8),erupt=smooth((u-.5)/.5)*(.34+.66*tail);
     const radius=.36+.64*smooth(u/.8);
     glow(0,12,293*radius,92,'#bf2608',heat*.87);
     for(let i=0;i<20;i++){
       const [q,v,z]=seeds[i],theta=i*tau/20;
       const x=cos(theta),y=sin(theta)*.29;
       const length=radius*(110+149*v+26*sweep);
       const p=tint(x*28,21+y*28,x*length,21+y*length,'#fff699','#ffbc1b','#ff6220','#f6540900');
       g.beginPath();g.moveTo(x*16,21+y*16);
       for(let j=1;j<10;j++){
         const r=length*j/9,w=8*sin(j*1.82+q*22)+5*sin(j*3.81+z*13);
         g.lineTo(x*r+w,21+y*r+.55*w);
       }
       line('#803012',5,heat*.66);line(p,4.3,heat);line(p,1.4,.96*heat);
     }
     for(const s of signs){
       g.save();g.scale(s,1);
       for(let i=0;i<9;i++){
         const [q,v,z]=seeds[i+(s+1)*5],f=(t*(.52+q*.35)+z)%1;
         const x=(42+v*141+f*45)*radius,y=23-f*136;
         const a=heat*sin(f*PI);
         puff(x,y,79,76,'#8d251c',a*.76);glow(x-11,y+20,56,66,'#ff4c0b',a*.77);
       }
       for(let j=14;j>=0;j--){
         const x=17+12*j,y=20+7*sin(j*2.2),a=t*(3.5+j*.09)+j*1.54+s*.35;
         const h=(41+29*sin(a)+99*erupt)*(1-.044*j)*heat;
         const bend=23*sin(a*.72)+j*2,w=15+9*cos(a*.58);
         glow(x,y-.4*h,w*3,.73*h,'#ff5909',heat*.83);
         const p=tint(x,y,x+bend,y-h,'#ffbe10','#ff9023','#fe460a','#ff522000');
         g.beginPath();g.moveTo(x-w,y);
         g.bezierCurveTo(x+14,y-h*.45,x+bend-37,y-h*.51,x+bend,y-h);
         g.bezierCurveTo(x+bend-19,y-h*.57,x+49,y-h*.37,x+w,y);
         g.quadraticCurveTo(x,y+9,x-w,y);
         fill(p,heat*.9);
         g.beginPath();g.moveTo(x-w*.5,y);
         g.bezierCurveTo(x+8,y-h*.28,x+bend-12,y-h*.4,x+bend*.8,y-h*.73);
         g.quadraticCurveTo(x+28,y-h*.26,x+9,y);
         fill(tint(x,y,x,y-h*.73,'#fffdae','#ffe332','#ff970f00'),heat*.91);
       }
       g.restore();
     }
     glow(0,-5,116*radius,125*radius,'#ffb10e',tail*.92);
     glow(0,-13,65*radius,72*radius,'#fff398',heat*tail);
     for(let i=0;i<54+39*level;i++){
       const [q,z,v,k]=seeds[i],f=(t*(.45+.52*q)+v)%1,a=sin(f*PI)*heat;
       const x=(i%2?-1:1)*(24+radius*177*z+75*k*f),y=31-f*(95+125*k);
       glow(x,y,7+6*k,11+14*z,'#ff5b15',a);
       ellipse(x,y,(.6+1.6*v)*a,(2.5+4*z)*a,(i%2?-1:1)*q*.58);
       fill(i%3?'#fff68b':'#ff9822',a);
     }
     for(let i=0;i<10+12*level;i++){
       const [q,z,v,k]=seeds[i],f=sat((age+385-328*k)/(932+626*q));
       if(!f||f===1)continue;
       const x=(i%2?-1:1)*(27+(70+171*q)*f),y=24-4*f*(1-f)*(64+133*z)+42*f,w=3+6*v;
       const a=sin(f*PI);
       glow(x,y,32,26,'#ff5006',a);
       g.save();g.translate(x,y);g.rotate(f*8+z*PI);g.beginPath();
       g.moveTo(-w,-w*.25);g.lineTo(-w*.5,-w*.93);g.lineTo(w*.85,-w*.82);
       g.lineTo(w*.7,w*.93);g.lineTo(-w*.63,w*.58);g.closePath();
       fill(tint(0,-w,0,w,'#6f2717','#943119','#fe930f'),a);line('#ffbc35',1.1,a);g.restore();
     }
     for(let i=0;i<11+12*level;i++){
       const [q,v,z]=seeds[i],f=(v+t*(.62+.51*q))%1;
       const x=(i%2?1:-1)*(19+z*148*erupt+f*41),y=28-f*(68+97*q)*erupt;
       puff(x,y,44+38*q,66,i%3?'#ffab0f':'#ff6308',sin(f*PI)*erupt*.85);
       puff(x,y+17,31,38,'#fffaaf',sin(f*PI)**2*erupt*.72);
     }
     ground(27,1.17,'#ff6410','#ffe869',heat,0);
     sparks('#ff5415','#fff377',76,244,179,1);
     flash(0,-15,192,peak,.08);
   }else if(id==='GIL_820'){
     // A spectral jaw sweeps in through the mist and snaps shut at contact.
     const mist=smooth(u/.58)*(1-smooth((r-.16)/.79)),snap=smooth((u-.5)/.5)*(1-smooth(r/.48));
     for(const s of signs){
       g.save();g.scale(s,1);
       for(let j=0;j<7;j++){
         const a=t*1.55+j*.84+s*.22,v=sin(a);
         glow(67+j*22,-30-48*cos(a),92,89,'#07536c',mist*.68);
         glow(47+j*24,-15-53*cos(a),72,64,'#04e0a8',mist*.44);
         veil(1,33,34,182+j*17,-93+32*v,65*v,26,-.15+.14*cos(a),'#06718b','#a5ffcc',mist*.93);
       }
       const dx=(1-snap)*54,dy=sin(t*2.3+s)*8;
       g.save();g.translate(dx,dy);
       const jade=tint(35,-40,224,-93,'#bcff95','#119783','#086887','#1fd4a200');
       g.beginPath();g.moveTo(32,46);g.bezierCurveTo(115,36,144,-58,64,-44);
       g.quadraticCurveTo(131,-85,225,-125);g.bezierCurveTo(166,-69,177,70,32,46);
       fill(jade,mist*.88);line(jade,4,mist);
       for(let i=0;i<3;i++){
         g.beginPath();g.moveTo(23+i*16,-60-i*10);
         g.bezierCurveTo(104,-144-i*22,128,-84,209,-146+i*14);
         g.bezierCurveTo(157,-64,97,-86,23+i*16,-60-i*10);fill(jade,mist*.69);
       }
       for(let i=0;i<19;i++){
         const [q,z,v]=seeds[i+12*(1+s)],theta=t*2+q*tau;
         const x=72+103*v+22*cos(theta),y=-101+137*z+16*sin(theta);
         puff(x,y,57,53,i%3?'#2acce1':'#98ffb8',mist*.32);
         if(i%2===0)veil(1,x-46,y,98,-51,47*sin(theta),10,-.18,'#a4ff6d','#d6ffcf',mist*.67);
       }
       glow(67,-68,70,32,'#b8ff20',mist*.8,-.35);
       g.beginPath();g.moveTo(32,-55);g.quadraticCurveTo(62,-46,104,-90);
       g.quadraticCurveTo(66,-82,32,-55);fill('#efff66',mist);
       ellipse(62,-66,3,10,.38);fill('#175462',mist);
       star(71,-73,8,'#e1ff28',mist,.58);
       for(let j=0;j<9;j++){
         const q=j/8,x=69+39*sin(PI*q)-17*q,y=-43+87*q;
         const length=(.63+.37*snap)*(14+15*abs(cos(q*PI))+6*sin(j*2));
         g.beginPath();g.moveTo(x,y-8);
         g.quadraticCurveTo(x-length*.2,y-5,x-length,y+(1-2*q)*24);
         g.quadraticCurveTo(x-length*.34,y+9,x+2,y+7);
         fill(tint(x,y,x-length,y,'#369890','#deffa9','#ffffe2'),mist*.93);
       }
       g.restore();g.restore();
     }
     ground(22,1.15,'#36d699','#deff83',force,1);
     sparks('#4eeab1','#dfff8c',50,241,162,1);
     flash(0,-14,214,peak,-.1);
   }else{
     // The launch ribbon flutters, is cut, and recoils as two independent
     // pieces. The shears and the airborne coins carry moving specular light.
     const cut=out((u-.68)/.32),recoil=out((age+54)/820);
     const cloth=smooth(u/.29)*(1-smooth((age+63)/704));
     if(cloth>.01)for(const s of signs){
       g.save();g.scale(s,1);
       const start=4*cut+172*cut**2+73*recoil,end=337;
       const rows=[];
       for(let j=0;j<=36;j++){
         const q=j/36,x=start+(end-start)*q;
         const theta=x*.026+s*t*4.16;
         const y=-28+sin(theta)*19*s+sin(x*.049+3*t)*7
           +cut*(46*cos(q*6.3+s*t)-37)+recoil*q*55;
         const w=(15+8*cos(theta*.69))*(1-.23*cut);
         rows.push([x,y,w]);
       }
       function stripe(top,bottom,c,a){
         const p=tint(start,0,end,0,...c,c[c.length-1]+'00');
         g.beginPath();
         for(const [x,y,w] of rows)g.lineTo(x,y+top*w);
         for(let i=rows.length-1;i>=0;i--){const [x,y,w]=rows[i];g.lineTo(x,y+bottom*w)}
         fill(p,a*cloth);
       }
       stripe(-1,1,['#e70e25','#ac0b37','#f82121','#ff4c23','#a80435'],1);
       stripe(-.62,.34,['#ff622e','#f21521','#ff9b2b','#ff4423','#ce1633'],.72);
       for(const k of [-1,.86])stripe(k,k+.115,['#ffec6c','#ff9520','#ffff7e','#fff083','#ffdb4c'],1);
       for(let i=0;i<8;i++){
         const [x,y,w]=rows[i*4+1];star(x,y-w,3+5*sin(t*5+i)**2,'#ffd147',cloth*.83,t);
       }
       g.restore();
     }
     const snip=smooth((u-.22)/.28)*(1-smooth((u-.69)/.21));
     if(snip>.01){
       g.save();g.translate(-42,-4+55*(1-snip));g.rotate(-.84);
       for(const s of signs){
         g.save();g.rotate(s*(.04+.44*(1-smooth((u-.44)/.25))));
         const p=tint(0,-10,0,11,'#73c4dc','#e0faff','#fffdf3','#8da5b6');
         g.beginPath();g.moveTo(-24,4);g.lineTo(129,4);g.quadraticCurveTo(109,-10,72,-9);
         g.lineTo(2,-5);g.lineTo(-24,-3);g.closePath();fill(p,snip);line('#fff5bd',1.1,snip);
         ellipse(-35,0,16,12);line('#a14d13',6,snip);line('#ffe582',3.1,snip);g.restore();
       }
       ellipse(0,0,6,6);fill('#fcc353',snip);line('#fff6bb',1.54,snip);
       g.restore();flash(-3,-33,163,snip*smooth((u-.46)/.2),-.84);
     }
     ground(25,1.06,'#f7a322','#fff6ad',force);
     for(let i=0;i<18+19*level;i++){
       const [q,v,z,k]=seeds[i],f=sat((age+342-527*v)/(1117+962*z));
       const vis=smooth(f/.16)*(1-smooth((f-.72)/.28));if(!vis)continue;
       const x=(i%2?-1:1)*(22+(84+194*k)*f+12*sin(q*tau+f*4)),y=29-(73+141*q)*4*f*(1-f)+48*f;
       const h=5+6*z,w=h*(.14+.86*abs(cos(9*f+q*tau))),rot=f*4+v*tau;
       glow(x,y,25,25,'#ffa51e',vis*.52);
       ellipse(x,y+2,w,h,rot);fill('#b0671c',vis);line('#e79628',1.5,vis);
       ellipse(x,y,w,h,rot);fill(tint(x,y-h,x,y+h,'#fff87d','#ffcc35','#d98617'),vis);line('#fff8ac',1.3,vis);
       if(w>2){ellipse(x,y,w*.67,h*.67,rot);line('#cb811f',1.2,vis)}
       if(i%3===0)star(x+2,y-4,7.8,'#ffffce',vis,t);
     }
     const paper=['#fc4582','#ffd73c','#784cdb','#42f7ba','#fb8e27'];
     for(let i=0;i<29+56*level;i++){
       const [q,v,z,k]=seeds[i],f=sat((age+295-793*v)/(1604+1362*q));
       if(f===0||f===1)continue;
       const x=(i%2?1:-1)*(47+272*q+9*sin(f*9+k*6)),y=-179+242*f+21*z;
       const angle=k*tau+f*5.3,w=2.5+2.8*cos(f*14+v*5),a=sin(PI*f);
       g.save();g.translate(x,y);g.rotate(angle);g.beginPath();
       g.moveTo(-w,-4);g.quadraticCurveTo(2,0,-w,5);g.lineTo(w,6);g.quadraticCurveTo(w+2,0,w,-5);fill(paper[i%5],a);g.restore();
     }
     sparks('#ff9c34','#fff4aa',42,236,172,1);
     flash(0,-23,198,peak,-.22);
   }
   g.restore();return true;
 }
 return paint;
})();
