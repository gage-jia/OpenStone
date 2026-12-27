// Original, resolution-independent field choreography. Positions are expressed
// at a 393-high table. All timing uses elapsed time, including after dropped frames.
const StageFields=(()=>{
 'use strict';
 const book=/*STAGE_DESIGN*/{};
 const {abs,cos,sin,PI,exp,min,max}=Math,tau=2*PI;
 const sat=x=>max(0,min(1,x)),smooth=x=>{x=sat(x);return x*x*(3-2*x)},out=x=>1-(1-sat(x))**3;
 const mix=(x,y,t)=>x+(y-x)*t;
 const palettes={
   frost:['#21409f','#30b7ff','#9ff7ff','#f4ffff'],fire:['#8a1735','#ff4a0b','#ffab18','#fffbc4'],
   steel:['#393865','#6ca0c9','#c6f0ff','#fff3cb'],arc:['#4b199d','#994cff','#69cdff','#fbeaff'],
   soul:['#084762','#16c3b4','#88ffd8','#e5ffff'],void:['#481270','#b12bfa','#fb85f4','#ffdc9a'],
   water:['#1546a6','#168cf4','#3fe9fb','#eaffff'],leaf:['#135c48','#74cb12','#d6fe5f','#fffad3'],
   blood:['#630e36','#ec133c','#ff6436','#fff3cd'],storm:['#35228e','#686fff','#57dcff','#fbffff'],
   sun:['#9d4520','#ff942c','#ffe991','#fffce3'],holy:['#bb5e11','#ffb51b','#ffea7b','#fffef2'],
   bronze:['#85331f','#ef8422','#ffce61','#fffbca'],fel:['#27732e','#60de14','#c4ff2c','#ffffc4']
 };
 // Decouple plume direction, particle speed and lifetime.
 const phases=Array.from({length:379},(_,i)=>Array.from({length:4},(_,j)=>{
   let z=(i*4+j+15487)|0;
   z=Math.imul(z^(z>>>16),0x7feb352d);z=Math.imul(z^(z>>>15),0x846ca68b);
   return ((z^(z>>>16))>>>0)/4294967296
 }));
 const cache=new Map();
 window.addEventListener('openstonepressure',()=>cache.clear());
 function sprite(col,cloud=false){
   const key=col+(cloud?'c':'');if(cache.has(key))return cache.get(key);
   const tile=document.createElement('canvas'),w=cloud?128:72;
   tile.width=tile.height=w;
   const b=tile.getContext('2d');
   if(cloud){
     // Make a transparent, softly eroded smoke volume from four scales of
     // noise once per hue. Do not sample, scale or blur the entire game.
     const data=b.createImageData(w,w),a=data.data;
     const rgb=Number.parseInt(col.slice(1),16);
     const values=Array.from({length:8192},(_,j)=>{const q=sin(j*15.234567+3.46)*43788.51;return q-Math.floor(q)});
     function noise(x,y){
       const X=Math.floor(x),Y=Math.floor(y),u=smooth(x-X),v=smooth(y-Y),i=(X+87*Y)&4095;
       return mix(mix(values[i],values[i+1],u),mix(values[i+87],values[i+88],u),v)
     }
     for(let j=0;j<w;j++)for(let i=0;i<w;i++){
       const x=(i-64)/63,y=(j-64)/63,r=x*x+y*y;if(r>=1)continue;
       const xx=(x+.9)*3.25,yy=(y+1)*3.25;
       const n=.49*noise(xx,yy)+.27*noise(xx*2,yy*2)+.16*noise(xx*5,yy*5)+.08*noise(xx*12,yy*12);
       const k=(j*w+i)*4,light=.69+n*.57;
       a[k]=(rgb>>16)*light;a[k+1]=(rgb>>8&255)*light;a[k+2]=(rgb&255)*light;
       a[k+3]=Math.round(255*smooth((1-r)*1.36)*smooth((n-.22-r*.12)*2.25))
     }
     b.putImageData(data,0,0);
   }else{
     const grad=b.createRadialGradient(36,36,0,36,36,35);
     for(const [v,a] of [[0,'ff'],[.13,'c9'],[.37,'67'],[.63,'1f'],[.84,'05'],[1,'00']])grad.addColorStop(v,col+a);
     b.fillStyle=grad;b.fillRect(0,0,w,w)
   }
   if(cache.size>=64)cache.delete(cache.keys().next().value);cache.set(key,tile);return tile
 }
 const sample=(row,u)=>{
   const n=sat(u)*(row.length-1),i=min(row.length-2,Math.floor(n));
   return mix(row[i],row[i+1],smooth(n-i))
 };
 function draw(g,p,code,ms,hit,unit,side,detail=1,power=1,secondary=false,spread=1,batch){
   if(!(ms>0&&ms<p.d))return;
   const spec=book[code],base=p.kind==='dust',themed=spec&&!base&&!secondary;
   const tone=themed?spec.tone:p.tone||'sun';
   const [low,ink,mid,hot]=palettes[tone]||palettes.sun;
   const seed=((themed?Math.imul(spec.seed,33):0)^p.s)>>>0,hand=(seed%2?1:-1),flip=side?-1:1;
   const route=themed?spec.route:unit?'crest':'surge';
   const motif=themed?spec.motif:tone,custom=unit&&motif==='special';
   const wide=!unit&&!!(themed&&spec.area||p.spread||p.kind==='wave');
   const big=!!(unit&&themed&&spec.legend),d=p.d,time=ms*.001,age=ms-hit;
   const u=sat(ms/hit),release=sat(age/max(1,d-hit)),rise=smooth(u),wave=out(age/535);
   const weight=themed?spec.weight:base?.18:.45;
   const ref=themed&&spec.ref;
   const lead=age<=0?.57*u:.57+.43*sat(age/min(1050,max(1,d-hit)));
   const exposure=ref?mix(1,.8+.36*sample(ref[2],lead),ref[0]):1;
   const breathe=ref?mix(1,.89+.28*sat(sample(ref[3],lead)/.68),ref[0]):1;
   const opacity=sat(power*exposure)*smooth(ms/min(148,hit*.65))*(1-smooth((ms-d*.7)/(.30*d)));
   const pulse=exp(-((age/(wide?215:big?183:135))**2));
   const after=age>0?exp(-age/(wide?510:big?468:336)):0;
   const wind=age<=0?smooth(u):after;
   const energy=wind*.62+pulse*.38;
   const full=themed?spec.radius:base?87:118;
   const R=(wide?max(288,full)*spread:full)*breathe;
   const floor=unit?29:0,tilt=wide?.36:unit?.46:.67,rotation=(seed%371)*.017;
   const turn=hand*(time*.89+rise*.42),aim=unit?flip:1;
   const fade=1-smooth((release-.12)/.88),puff=1-smooth((age-240)/830);
   g.save();g.lineCap='round';g.lineJoin='round';
   function alpha(a){g.globalAlpha=sat(a*opacity)}
   function spot(x,y,w,h,col,a,cloud=false,angle=0){
     if(w<=.02||h<=.02||a*opacity<.004)return;
     alpha(a);
     const tile=sprite(col,cloud);
     if(angle){g.save();g.translate(x,y);g.rotate(angle);g.drawImage(tile,-w,-h,w*2,h*2);g.restore()}
     else g.drawImage(tile,x-w,y-h,w*2,h*2)
   }
   function stroke(col,width,a){
     if(a*opacity<.004||width<=0)return;
     g.strokeStyle=col;g.lineWidth=width;alpha(a);g.stroke()
   }
   function fill(col,a){g.fillStyle=col;alpha(a);g.fill()}
   function oval(x,y,w,h,angle=0,a=0,b=tau){
     g.beginPath();g.ellipse(x,y,max(.01,w),max(.01,h),angle,a,b)
   }
   function line(x,y,X,Y,col,width,a){
     g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);stroke(col,width,a)
   }
   function glint(x,y,r,col,a){
     if(a<.015||r<.32)return;
     g.beginPath();g.moveTo(x,y-r);g.quadraticCurveTo(x+r*.07,y-r*.05,x+r*.83,y);
     g.quadraticCurveTo(x+r*.07,y+r*.05,x,y+r);g.quadraticCurveTo(x-r*.07,y+r*.05,x-r*.83,y);
     g.quadraticCurveTo(x-r*.07,y-r*.05,x,y-r);fill(col,a);
     spot(x,y,r*1.9,r*1.9,col,a*.47)
   }
   function blade(x,y,r,w,a,bright=1){
     g.save();g.translate(x,y);g.rotate(a);
     g.beginPath();g.moveTo(0,-r);g.lineTo(w,.37*r);g.lineTo(-.6*w,.72*r);g.lineTo(-w,.16*r);g.closePath();
     fill(ink,bright*.92);stroke(mid,.65,bright);
     g.beginPath();g.moveTo(0,-r);g.lineTo(w,.37*r);g.lineTo(0,.23*r);fill(hot,bright);
     g.beginPath();g.moveTo(0,-r);g.lineTo(-w,.16*r);g.lineTo(0,.23*r);fill(mid,.75*bright);
     g.restore()
   }
   // Soft ground illumination and a colored, backlit cloud bank. Keep the
   // footprint non-uniform: the light expands at a different speed than the ash.
   if(energy>.003){
     const h=unit?R*.43:wide?103:R*.74;
     spot(0,floor,R*1.29,h,low,energy*(base?.19:.45));
     if(!base){
       const count=custom?5:wide?10:big?9:6;
       for(let i=0;i<count;i++){
         const [q,z,j]=phases[(seed+i*43)%379];
         const a=rotation+i*tau/count+time*(q-.5)*.79;
         const r=R*(.19+.32*j+.27*wave);
         const x=cos(a)*r,y=floor+(sin(a)*r*tilt-17*rise-28*wave)*aim;
         const width=(.33+.24*z)*R;
         spot(x,y,width,width*(wide?.54:.77),i%3?low:ink,energy*(custom?.29:wide?.42:.5),true,a*.45)
       }
     }
     g.globalCompositeOperation='lighter';
     spot(0,floor,R*(.77+wave*.45),h*.78,ink,energy*(base?.32:.58));
     spot(0,floor,R*.74,h*.18,mid,.55*pulse);
     if(!custom&&!base){
       spot(0,floor,R*.44,h*.78,mid,.55*pulse);
       spot(0,floor,R*.32,19,hot,.72*pulse)
     }
   }
   g.globalCompositeOperation='lighter';
   if(age>-60&&age<760&&!custom){
     const v=sat((age+60)/780),r=R*(.14+.88*out(v)),a=sin(PI*v)**.7*(1-.62*v);
     for(let j=0;j<3;j++){
       const start=rotation+j*tau/3+.39*v;
       oval(0,floor,r,r*tilt,0,start,start+1.89);
       stroke(ink,6*(1-v)+.65,.44*a);stroke(mid,1.2*(1-v)+.4,.94*a)
     }
   }

   // Signature entrances. Foreground silhouettes cross the centre only before
   // contact, then split apart to let the portrait and its numbers resolve.
   if(!custom&&!base&&energy>.004){
     const t=time,a=energy,step=age<0?rise:1,ageOut=out(age/560);
     if(motif==='iris'||motif==='eyes'){
       const three=motif==='iris',n=three?3:7;
       const open=smooth(u*1.6)*(1-smooth((age-86)/500));
       for(let i=n-1;i>=0;i--){
         const pair=Math.ceil(i/2),y=i?(three?-17:-73+pair*39):-62;
         const x=i?(i%2?1:-1)*(three?81:69+24*sin(pair*1.1)):0;
         const width=(three?i?25:43:i?29:39)*open,height=three?i?54:87:37;
         const angle=(!i?0:(i%2?1:-1)*(three?.53:1.07));
         g.save();g.translate(x*(.74+.26*rise+.53*wave),(y-16*wave)*aim);g.rotate(angle*aim);
         const c=three?'#ff8420':'#79ff13';
         spot(0,0,width*3,height*1.5,c,open*.82);
         if(width>0){
           g.beginPath();g.moveTo(0,-height);g.quadraticCurveTo(2*width,0,0,height);
           g.quadraticCurveTo(-2*width,0,0,-height);fill(c,open*.8);stroke(hot,1.8,open);
           g.globalCompositeOperation='source-over';
           oval(0,0,width*.68,height*.57);fill(three?'#ffcc23':'#c2ff56',open);
           oval(0,0,width*.17,height*.5);fill(three?'#9d3028':'#326620',open);
           g.globalCompositeOperation='lighter';glint(-width*.23,-height*.31,9,hot,open)
         }
         g.restore()
       }
     }else if(motif==='axes'||motif==='fan'){
       const fan=motif==='fan',n=fan?11:2;
       for(let i=0;i<n;i++){
         const q=2*i/(n-1)-1;
         const angle=q*(fan?1.29:1.12-u*.61);
         const r=fan?R*(.34+wave*.69):R*(1.22-.98*rise+.24*wave);
         g.save();g.scale(1,aim);g.rotate(angle);
         const y=fan?R*.36-r:-r;
         spot(0,y,16,76,mid,a*.78);line(0,y,0,y+96,ink,6,a*.5);
         if(fan)blade(0,y,33,4,0,a);
         else{
           g.globalCompositeOperation='source-over';line(0,y,0,y+123,'#742d2b',11,a);
           line(-3,y,-3,y+123,'#ffc272',2,a);
           for(const sign of [1,-1]){
             g.save();g.scale(sign,1);g.beginPath();g.moveTo(0,y-11);g.quadraticCurveTo(30,y-11,41,y-44);
             g.quadraticCurveTo(64,y,39,y+41);g.quadraticCurveTo(22,y+12,0,y+14);g.closePath();
             fill('#9d2d26',a);stroke('#fff6cb',3,a);
             g.beginPath();g.moveTo(40,y-36);g.quadraticCurveTo(56,y,39,y+36);stroke('#ffbd2d',7,a);
             g.restore()
           }
         }
         g.restore()
       }
     }else if(motif==='fuse'){
       // Three burning fuses spiral inward, then scatter toward the deck.
       for(let j=0;j<3;j++){
         const theta=j*tau/3+turn*1.55,rad=R*(.9-.48*rise+.47*wave);
         const x=cos(theta)*rad,y=sin(theta)*rad*.57-32*aim;
         g.save();g.translate(x,y);g.rotate(theta+.4);
         g.globalCompositeOperation='source-over';
         for(let k=-1;k<=1;k++){
           const dx=k*12;
           g.beginPath();g.rect(dx-6,-27,12,55);fill('#a12318',a);stroke('#f79240',1.25,a);
           line(dx-3,-24,dx-3,25,'#eb5c26',2.6,a);
           oval(dx,-27,6,3);fill('#eeb369',a)
         }
         for(const h of [-12,12])line(-18,h,18,h,'#562b25',6,a);
         const v=1-.9*rise;
         const tip=32*v*v-10*v;
         g.beginPath();g.moveTo(0,-27);g.quadraticCurveTo(-5*v,-27-21*v,tip,-27-42*v);
         stroke('#f1b078',3,a);
         g.globalCompositeOperation='lighter';
         spot(tip,-27-42*v,39,41,'#ff5c10',a);
         glint(tip,-27-42*v,13+5*sin(40*t),hot,a);g.restore();
       }
       spot(0,0,R*(.53+wave),R*(.41+.51*wave),'#ff7517',pulse*.9,true,t)
     }else if(motif==='fireRunes'||motif==='echo'||motif==='venom'||motif==='scales'){
       const echo=motif==='echo',acid=motif==='venom';
       for(let j=0;j<2;j++){
         const vx=(j?1:-1)*R*(.66-.39*step+.39*wave);
         const radius=R*(.14+.21*step+.10*wave);
         spot(vx,-29*aim,radius*1.5,radius*1.44,ink,a*.73,true,turn);
         for(let k=0;k<3;k++){
           const theta=turn*(j?2:-2)+k*tau/3;
           oval(vx,-29*aim,radius,radius*.73,.38*(j?1:-1),theta,theta+1.87);
           stroke(mid,5,a*.34);stroke(hot,1.38,a*.91)
         }
         for(let k=0;k<(echo?16:9);k++){
           const f=turn+j*2+k*tau/(echo?16:9),x=vx+cos(f)*radius,y=-29*aim+sin(f)*radius*.8;
           if(echo)line(x,y,x+cos(f)*11,y+sin(f)*11,hot,2,a);
           else if(acid){
             oval(x,y,4+(k%4)*2,4+(k%4)*2);fill('#7bf32d',a*.38);stroke('#edffc9',1.25,a);
             spot(x+2,y-2,4,4,hot,a)
           }else if(motif==='scales')blade(x,y,17,8,f,a);
           else{
             const size=16;
             spot(x,y,size*2,size*2,'#fd4909',a*.89);
             spot(x,y,size,size,'#ffb413',a);spot(x,y,size*.48,size*.48,'#fff8da',a)
           }
         }
       }
     }else if(route==='gain'||route==='draw'||route==='deck'||route==='return'){
       const inward=route==='deck',flow=inward?1-rise:rise;
       // Tangible cards, staggered into a small fan just above the hand.
       const count=min(10,batch?.cards??(route==='return'?1:3));
       const facing=side?-1:1;
       for(let i=0;i<count;i++){
         const k=(i-(count-1)/2)*min(1,3/max(1,count-1));
         const x=k*R*(.21+.32*flow);
         const y=-facing*(22+flow*(52-12*abs(k))-min(1,wave*1.52)*88);
         g.save();g.translate(x,y);g.rotate(k*flow*.43*facing+sin(t*5)*.07);
         const sway=cos((1-rise)*PI*1.48+i*.35);
         g.scale(max(.12,abs(sway)),1);
         spot(0,0,43,49,ink,.79*a);
         g.globalCompositeOperation='source-over';
         g.beginPath();g.moveTo(-16,-21);g.lineTo(0,-26);g.lineTo(16,-21);g.lineTo(16,24);g.lineTo(-16,24);g.closePath();
         fill(low,.84*a);stroke(mid,2.3,a);
         g.globalCompositeOperation='lighter';
         g.beginPath();g.rect(-13,-18,26,39);stroke(hot,.92,.82*a);
         oval(0,0,8,11);fill(ink,.58*a);stroke(mid,1.6,a);glint(0,0,7,hot,a);
         g.restore()
       }
     }else if(route==='mana'){
       const coin=motif==='mana'&&tone==='bronze';
       const y=(side?1:-1)*(41+36*rise)*(1-.96*wave);
       g.save();g.translate(0,y);g.scale(.2+.8*abs(cos(turn*3.9)),1);
       if(coin){
         oval(0,0,37,37);fill('#d88a17',.46*a);stroke('#ff9318',6,a);
         oval(0,0,31,31);stroke(hot,2.4,a);
         for(let i=0;i<14;i++)line(33*cos(tau*i/14),33*sin(tau*i/14),37*cos(tau*i/14),37*sin(tau*i/14),hot,2.2,a)
       }else blade(0,0,43,31,0,a);
       glint(0,0,24,hot,a);g.restore();
       spot(0,y,91,85,mid,.64*a)
     }else if(motif==='helix'||motif==='temple'||route==='heal'||route==='revive'||route==='buff'||route==='armor'||route==='vow'||unit&&tone==='holy'){
       const tall=motif==='helix'||motif==='temple';
       const width=R*(tall?.58:.66),height=tall?256:148;
       if(route==='armor'||motif==='temple'){
         for(let j=0;j<2;j++){
           const r=width*(1+wave*.32-.24*rise)*(j?.92:1),y=floor+42;
           g.beginPath();g.moveTo(0,y);g.bezierCurveTo(-r*.92,y-19,-r,y-57,-r,y-111);
           g.lineTo(0,y-149);g.lineTo(r,y-111);g.bezierCurveTo(r,y-57,r*.92,y-19,0,y);
           fill(ink,.09*a);stroke(j?mid:hot,j?4:1.2,a*.96)
         }
       }
       for(let i=-3;i<=3;i++){
         const x=i*width*.23,y=-aim*height*.39;
         spot(x,y,14+5*sin(t*6+i*2),height*1.16,i%2?ink:mid,a*(.39-.056*abs(i)),false,.073*i);
         line(x,floor,x-i*14,-aim*height,mid,.65,a*.29)
       }
       for(let j=0;j<2;j++){
         g.beginPath();
         for(let i=0;i<=45;i++){
           const f=i/45,theta=j*PI+f*8.3+turn*3.7;
           g.lineTo(cos(theta)*width*(.5-.27*f),floor-f*height*aim*(.38+.62*step));
         }
         stroke(ink,6,a*.42);stroke(mid,2.4,a*.82);stroke(hot,.78,a)
       }
       for(let i=0;i<12;i++){
         const f=(i*.382+t*.73)%1,z=turn*2.6+i;
         glint(sin(z)*width*(.35+(i%3)*.22),floor-aim*height*f,4+(i%3)*3,hot,sin(PI*f)*a)
       }
     }else if(route==='portal'&&tone==='leaf'){
       // Uncurl new growth over the summon plane.
       const roots=batch?.gates??[[-40,0],[40,0]];
       for(let j=0;j<roots.length;j++){
         const [baseX,baseY]=roots[j],pct=.19+.71*rise+.1*wave;
         const x=baseX+9*sin(turn+j*2.4),y=baseY-(81+17*cos(j*5.4))*pct*flip;
         const curl=22*sin(turn+1.5*j);
         g.beginPath();g.moveTo(baseX,baseY+19);g.bezierCurveTo(baseX-curl,baseY+3,x+curl,(baseY+y)*.5,x,y);
         stroke(ink,7,.34*a);stroke(mid,2.1,.87*a);
         for(const sign of [-1,1]){
           g.save();g.translate(x,y);g.scale(sign,flip);g.rotate(.92*(1-pct));
           g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(1,-25*pct,33*pct,-20*pct);
           g.quadraticCurveTo(24*pct,2,0,0);
           fill(ink,a*.48);stroke(mid,1.3,a);line(0,0,24*pct,-16*pct,hot,1.15,.81*a);g.restore()
         }
         glint(x,y,7,hot,a)
       }
       oval(0,12,R*(.65+.32*rise),R*.24);stroke(mid,4,a*.71);stroke(hot,1.2,a)
     }else if(motif==='thunder'||tone==='storm'){
       const count=wide?9:4;
       for(let i=0;i<count;i++){
         const q=(i+.5)/count-.5;
         const x=q*1.85*R,y=sin(i*14)*27;
         const v=(age+216-abs(q)*280)/568;
         if(v<0||v>1)continue;
         const alpha=sin(v*PI)*(.74+.23*sin(52*v+i))*(wide?.55:1);
         const flip=(wide&&i%3!==1?1:-1)*aim;
         g.beginPath();g.moveTo(x,y);
         for(let j=1;j<=12;j++){
           const f=j/12;
           g.lineTo(x+f*q*R*.88+sin(j*43+i*41+v*16)*15*sin(f*PI),y+flip*271*f)
         }
         stroke(ink,13,alpha*.25);stroke(mid,4.5,alpha*.8);stroke(hot,1.65,alpha);
         spot(x,y,41,49,mid,alpha*.8);glint(x,y,wide?11:17,hot,alpha*.76)
       }
     }else if(motif==='blizzard'||tone==='frost'||route==='freeze'){
       const n=wide?Math.min(32,p.spread?.[0]||15):8;
       const span=p.spread?.[1]||620;
       for(let i=0;i<n;i++){
         const [q,z]=phases[(i*7+seed)%379],angle=(i/n-.5)*2.69;
         const f=smooth((age+60)/124)*(1-smooth((age-133)/360));
         if(wide){
           const x=(q-.5)*R*1.87,y=(z-.5)*121;
           const v=sat((ms-i*span/max(1,n-1))/500);
           if(v<=0||v>=1)continue;
           const h=(1-v*v)*240;
           spot(x+h*.36,y-h,18,85,mid,sin(PI*v)*.85,false,.34);
           blade(x+h*.36,y-h,39+z*21,6+q*5,PI+.34,sin(PI*v));
           spot(x,y,42,17,hot,v**4)
         }else{
           if(f<=.001)continue;
           const h=R*(.27+q*.39)*f,x=sin(angle)*R*.67;
           blade(x,32-h*.39,h,(9+4*z)*f,angle*.56,a*min(1,2*f));
           spot(x,24,29,34,mid,a*f*.61)
         }
       }
     }else if(motif==='detonate'||tone==='blood'||route==='break'){
       const r=(.25+.17*rise+.49*wave)*R,red=motif==='detonate'||tone==='blood';
       const glow=red?'#ff143f':ink;
       g.globalCompositeOperation='source-over';
       spot(0,0,r*1.57,r*1.42,red?'#670526':low,.92*a,true,turn);
       g.globalCompositeOperation='lighter';
       for(let j=0;j<3;j++){
         oval(0,0,r*(.75+j*.072),r*(.74+j*.067));
         stroke(glow,17-j*5,a*(.48-j*.1));stroke(j===1?hot:mid,2,a*.87)
       }
       for(let i=0;i<28;i++){
         const [q,z]=phases[(seed+i*17)%379],f=i*tau/28+turn*.15;
         const rx=r*(1.06+.63*q);
         line(r*cos(f)*.74,r*sin(f)*.74,cos(f)*rx,sin(f)*rx,glow,1+z*6,a*.6);
         spot(r*cos(f)*.84,r*sin(f)*.84,35,17,mid,.42*a,false,f)
       }
       glint(0,0,min(89,.78*r),hot,a)
     }else if(route==='split'||route==='discover'||route==='mirror'||route==='swap'||route==='portal'||route==='ward'||route==='mute'||tone==='arc'||tone==='void'||tone==='bronze'||tone==='soul'){
       const question=route==='discover'||route==='split'||route==='mirror',count=question?(route==='discover'?3:2):1;
       const r=(.45+.14*step+.3*wave)*R,depth=route==='portal'||unit?.52:.84;
       for(let j=0;j<count;j++){
         const x=(j-(count-1)/2)*R*.8*rise,y=floor-(question?31:0);
         const rr=r/(question?1.76:1);
         spot(x,y,rr*1.56,rr*depth*1.6,ink,a*.5,true,turn);
         for(let k=0;k<3;k++){
           const theta=turn*(k%2?-1:1)+k*tau/3;
           oval(x,y,rr,rr*depth,0,theta,theta+4.3);
           stroke(ink,6.2,a*.51);stroke(mid,1.28,a);
           const px=x+rr*cos(theta),py=y+rr*depth*sin(theta);
           glint(px,py,9+2*k,hot,.85*a)
         }
         if(route==='ward'||tone==='bronze'||unit||route==='portal'){
           const N=tone==='bronze'?22:12;
           for(let i=0;i<N;i++){
             const f=i*tau/N-turn;
             const z=rr+(i%2?14:8);
             line(x+rr*cos(f),y+rr*sin(f)*depth,x+z*cos(f),y+z*depth*sin(f),mid,tone==='bronze'?4:1.3,a*.82)
           }
         }
         if(question)blade(x,y,31*rise,14,turn*.4,.89*a);
       }
     }else if(tone==='leaf'||tone==='water'||tone==='fel'){
       for(let j=0;j<8;j++){
         const sign=j%2?1:-1,v=.35+j*.079;
         const x=sign*R*v*(.54+.47*rise+.23*wave),y=-aim*R*(.4+.42*sin(j*7))*step;
         g.beginPath();g.moveTo(0,floor);
         g.bezierCurveTo(.48*x,-52*aim,x*.52,y-48*aim,x,y);
         stroke(ink,10,a*.31);stroke(mid,2.9,a*.72);stroke(hot,.85,a);
         spot(x,y,31,26,mid,a*.52,true,time);
         for(let k=0;k<5;k++){
           const r=10+4*sin(j+k*5),f=k*2.4+turn;
           oval(x+17*cos(f),y+13*sin(f),r,r*.38,f+.25);
           fill(k%2?ink:mid,a*.89);stroke(hot,.71,a*.79)
         }
       }
     }else{
       // Hot jets, sparks and a crown of shards. The footprint follows
       // cost and rarity while the seeded silhouettes stay card-specific.
       const n=wide?19:unit?13:9;
       for(let i=0;i<n;i++){
         const [q,z]=phases[(seed+i*13)%379];
         const x=(i/(n-1)-.5)*R*1.53,y=floor-aim*(13+21*z);
         const h=R*(.23+q*.42)*(.58+rise*.42)*(wide?.52:1);
         const f=(.73+.22*sin(t*11+i))*(1-.37*wave);
         if(tone==='steel'||route==='equip'){
           blade(x,y-h*.23,h*.72,8,(x/R)*1.36,a*.86);
         }else{
           spot(x,y-f*h*.36*aim,18+21*z,h*f,ink,a*.68,true,x/R*.4);
           spot(x,y,21+q*15,h*.45,mid,a*.53,false,x/R*.24)
         }
       }
     }
   }

   // A trailing bank of debris separates from the source instead of scaling
   // an entire still image. Parallax, drag and gravity vary with each seed.
   const density=Math.round((wide?69:big?56:unit?41:35)*(.91+.24*weight));
   const count=base?12:custom?19:secondary?22:density;
   const shatter=tone==='frost'||tone==='steel',botanic=tone==='leaf';
   for(let i=0;i<count;i++){
     const level=i%3?detail:1;if(level<=0)continue;
     const [q,z,j,o]=phases[(seed+i*29)%379],theta=i*2.39996+rotation;
     const pre=i%4===0,life=min(1450,d-hit+250)*(.55+q*.65);
     const v=pre?u:(age+74-j*140)/life;
     if(v<=0||v>=1)continue;
     const f=pre?1-smooth(v):out(v),r=R*(pre?.17+(.3+z*.57)*f:.08+(.46+j*.58)*f);
     const spin=theta+hand*(pre?1.79*v:v*.31);
     const x=cos(spin)*r,y=floor+sin(spin)*r*tilt-aim*(pre?8:4*v*(1-v)*(unit?68:49)*o);
     const A=sin(PI*v)**.69*level*(base?.55:1);
     if(i%4!==1)spot(x,y,4+q*10,5+z*8,ink,A*.84);
     if(i%5===0)glint(x,y,(3+o*8)*(1-.41*v),hot,A);
     else if(shatter&&i%2)blade(x,y,(3+q*8)*(1-v*.61),1.5+z,spin*3+v*7,A*.85);
     else if(botanic&&i%3){
       oval(x,y,3+q*5,1.5+cos(v*9),spin-v*3);fill(i%2?mid:hot,A*.93)
     }else{
       const l=(pre?4:15)*(1-v)**2*(.71+z);
       line(x,y,x-l*cos(spin),y-l*sin(spin)*tilt,i%3?hot:mid,.74+o*1.9,A*.92);
       if(i%4===1)spot(x,y,3,3,hot,A)
     }
   }
   if(!base&&p.bursts)for(let i=0;i<p.bursts.length;i++){
     const [begin,amount]=p.bursts[i],v=(ms-begin)/430;if(v<=0||v>=1)continue;
     const a=rotation+i*2.4,r=R*(.13+.42*out(v)),x=r*cos(a),y=floor+r*sin(a)*tilt;
     spot(x,y,24+min(amount,8)*3,13,mid,sin(PI*v)**2*min(.72,.27+amount*.06))
   }
   if(age>40&&!base&&!custom){
     for(let j=0;j<16;j++){
       const [q,z,x,y]=phases[(seed+j*7)%379],v=(q+release*1.42)%1,spin=turn+z*tau;
       const rad=R*(.23+.55*x),px=rad*cos(spin),py=floor+rad*tilt*sin(spin)-aim*v*(14+78*y);
       const brightness=sin(PI*v)**2*(.24+after*.63)*smooth(age/275)*fade;
       spot(px,py,10,10,mid,brightness);glint(px,py,2+3.7*z,hot,brightness)
     }
   }
   g.restore()
 }
 // Use a single graduated exposure envelope. Simultaneous arrivals compete
 // for its maximum instead of stacking seven dark layers on the same table.
 function veil(code,p,side,unit,secondary,hit){
   const a=book[code];
   if(!a||a.local||p.kind==='dust')return;
   const dark=a.ref?min(.16,a.ref[1]*.48*a.ref[0]):0;
   const amp=min(.62,(a.legend?.5:a.area?.47:unit?.31:.18)+dark);
   return t=>{
     const ms=t*p.d,age=ms-hit;
     return (secondary?.25:amp)*smooth(ms/min(590,hit*.81))*(1-smooth((age+16)/(a.legend?706:400)))*(1-smooth((t-.82)/.18))
   }
 }
 return {get:code=>book[code],draw,veil,sprite,palettes};
})();
