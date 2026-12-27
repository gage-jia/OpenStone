// Physical props for the living world. All poses are sampled directly at u.
// The actor and the board are drawn by the compositor, outside this layer.
const StageWild=(()=>{
 'use strict';
 const keys='nzoth cthun yogg yshaarj eonar sprout ysera alex dragon frost cocoon critters thorn breaker'.split(' ');
 const {sin,cos,PI,min,max,abs,hypot,atan2,exp,imul}=Math,T=2*PI,both=[-1,1];
 const sat=x=>min(1,max(0,x)),S=x=>{x=sat(x);return x*x*(3-2*x)};
 const lerp=(a,b,t)=>a+(b-a)*t;
 const outlines=new Map();
 function path(d){
   let p=outlines.get(d);
   if(!p){p=new Path2D(d);outlines.set(d,p)}
   return p
 }
 function paint(key,g,u,s,P,seed,detail=1){
   if(!(u>0&&u<1))return;
   const rise=(a,b)=>S((u-a)/(b-a)),window=(a,b,c,d)=>rise(a,b)*(1-rise(c,d));
   const hit=exp(-((u-.45)**2)/.0027),out=rise(.56,.95),on=rise(.02,.37);
   const rand=i=>{let v=imul((i+seed)|0,0x9e3779b1);v=imul(v^(v>>>16),0x21f0aaad);return ((v^(v>>>15))>>>0)/4294967296};
   const dark='#1a101c',bone='#ffe6b2',leafDark='#0c352d';
   const rich=detail>.53;
   g.save();
   g.globalAlpha*=window(0,.105,.76,1);g.globalCompositeOperation='source-over';
   g.lineJoin='round';g.lineCap='round';
   // Mirror lateral staging only. Trees, falling ice and animals obey gravity.
   g.scale(s<0?-1:1,1);
   function at(x,y,a=0,w=1,h=w){g.save();g.translate(x,y);if(a)g.rotate(a);g.scale(w,h)}
   function end(){g.restore()}
   function grad(p,colors){
     for(let k=0;k<colors.length;k++)p.addColorStop(k/(colors.length-1),colors[k]);
     return p
   }
   const lin=(x,y,X,Y,...colors)=>grad(g.createLinearGradient(x,y,X,Y),colors);
   const rad=(x,y,r,...colors)=>grad(g.createRadialGradient(x,y,0,x,y,r),colors);
   function ink(p,c,b,w=1.5){
     if(c){g.fillStyle=c;g.fill(p)}
     if(b){g.strokeStyle=b;g.lineWidth=w;g.stroke(p)}
   }
   const draw=(d,c,b,w)=>ink(path(d),c,b,w);
   function oval(x,y,w,h,c,b,line,a=0){
     const p=new Path2D();p.ellipse(x,y,max(.01,w),max(.01,h),a,0,T);ink(p,c,b,line)
   }
   function poly(pts,c,b,w){
     const p=new Path2D();p.moveTo(pts[0],pts[1]);
     for(let i=2;i<pts.length;i+=2)p.lineTo(pts[i],pts[i+1]);
     if(c)p.closePath();ink(p,c,b,w)
   }
   const stroke=(p,c,w)=>poly(p,null,c,w);
   function shade(x,y,w,h){
     if(w<.1||h<.1)return;
     at(x,y,0,w,h);oval(0,0,1,1,rad(0,0,1,'#19091adb','#270e2180','#23112000'));end()
   }
   // A curved strip swept along a centreline. Offset bands follow local
   // normals, so folds, wet highlights and suckers stay on a flexing limb.
   function tendril(curve,r,pal,style,phase=0){
     const n=rich?30:21,L=[];
     for(let j=0;j<=n;j++){
       const t=j/n,[x,y]=curve(t),[X,Y]=curve(t+.002);
       const a=atan2(Y-y,X-x),w=r*(.036+.964*(1-t)**.71)*(1+.055*cos(t*44+phase));
       L.push({x,y,a,w,dx:-sin(a)*w,dy:cos(a)*w})
     }
     function stripe(l,h,col,edge,start=0,last=n){
       const pts=[];
       for(let k=start;k<=last;k++){const q=L[k];pts.push(q.x+q.dx*l,q.y+q.dy*l)}
       for(let k=last;k>=start;k--){const q=L[k];pts.push(q.x+q.dx*h,q.y+q.dy*h)}
       poly(pts,col,edge,1.8)
     }
     stripe(-1,1,pal[0],dark);
     stripe(-.91,.55,pal[1]);stripe(-.7,-.26,pal[2]);stripe(.34,.8,'#14091c54');
     stripe(-.78,-.69,pal[3],null,2,n-4);
     for(let j=2;j<n-2;j+=rich?2:3){
       const q=L[j];at(q.x,q.y,q.a,q.w/10);
       draw('M-3 -8 Q1 -4 -2 5 Q4 -1 -3 -8','#130b2559');
       if(style==='sucker'){
         const y=4+1.6*sin(phase+u*8+j*.32);
         oval(0,y,3.8,3,pal[3],pal[0],1.2,.2);
         oval(.4,y+.5,2.5,1.8,pal[0]);oval(-1.3,y-1.2,1.4,.63,'#ffffd9bc')
       }else if(style==='spike'){
         at(0,0,0,1,j%4?1:-1);
         draw('M-3 -7 Q-1 -17 13 -24 Q4 -13 6 -6Z',lin(0,-8,3,-24,pal[1],pal[3],bone),dark,1.7);end()
       }else{
         stroke([-1,-7,4,-5,10,-6],pal[3],.7);
         stroke([2,1,5,2,10,1],pal[0],1)
       }
       end()
     }
     return L[n]
   }
   function eye(x,y,angle,w,op,look,j){
     at(x,y,angle,w,w);
     const shell='M-63 0C-55 -30 -21 -48 3 -43C35 -38 43 -21 64 1Q45 36 7 40Q-33 42 -63 0Z';
     draw(shell,lin(0,-40,0,40,'#ae5381','#68254f','#260e2c','#732337'),dark,3);
     for(const d of both){
       at(0,0,0,1,d);
       draw('M-62 0Q-26 -64 39 -24Q-14 -53 -62 0','#ef9d9585');
       for(let i=0;i<7;i++){
         const x=(i-3)*13,y=-32+.01*x*x;
         at(x,y,.02*x,.8+.3*sin(i));
         draw('M-4 0Q1 -12 11 -14Q3 -8 3 0Z','#481736',dark,1);
         end()
       }
       end()
     }
     const p=new Path2D();
     p.moveTo(-58,0);p.bezierCurveTo(-25,-45*op,26,-45*op,58,0);p.bezierCurveTo(24,44*op,-20,44*op,-58,0);
     ink(p,rad(-6,4,51,'#fff0a3','#ffab39','#d74716','#71134c'),dark,4);
     g.save();g.clip(p);
     for(let k=0;k<15;k++){
       const a=(k+.3)*T/15;
       stroke([55*cos(a),34*sin(a),47*cos(a+.05),25*sin(a),35*cos(a),22*sin(a)],'#b534239c',1)
     }
     g.translate(look*13,3*sin(4*u+j));
     oval(0,0,24,29,rad(0,0,28,'#fbd458','#ff720a','#933020'),'#762124',1.6);
     for(let k=0;k<(rich?35:19);k++){
       const a=k*2.4,d=13+9*rand(k+j);
       stroke([d*cos(a),d*sin(a),23*cos(a),28*sin(a)],k%2?'#ffc947':'#9f2717',1)
     }
     at(0,0,0,.56+hit*.84+.32*sin(u*12+j),1);
     draw('M0 -30 Q-18 2 0 31Q18 1 0 -30','#2b081a','#ffd649',1.3);
     end();
     oval(-10,-10,7.8,4.8,'#fff4c8d9',null,0,-.5);oval(1,-16,2.6,2.6,'#fff9ea');
     end();
     ink(p,null,'#1a0d1d',3.6);
     end()
   }
   const sea=['#211131','#713568','#bd6089','#eaa2af'],jade=['#0c2337','#12616f','#2ab498','#acdba9'];
   function abyss(){
     const old=key==='nzoth',chaos=key==='yogg',n=chaos?8:old?4:6;
     shade(0,23,200*on,87*on);
     for(let k=0;k<n;k++){
       const sign=k%2?1:-1,i=k>>1,r=rand(k),live=window(.016*i,.31+.054*i,.54+.035*i,.88+.029*i);
       if(live<.01)continue;
       const phase=6*r+u*6,step=chaos?1.3:1;
       at(0,12,0,sign,1);
       const bend=(i-1)*.64-.32;
       const tip=t=>{
         const v=t*live;
         const roll=(2+sin(phase)*.6+2.8*(1-live))*v*v;
         const a=bend+v*(.4+.2*r)-roll*step;
         return [24+v*(110+32*r)*cos(bend)+v*v*(61*cos(a)+22*sin(phase)),
           14+v*(118*sin(bend)+28*sin(phase+v*3))+v*v*69*sin(a)]
       };
       const z=tendril(tip,(chaos?18:23)*live,chaos&&k%3!==1?jade:sea,chaos?'sucker':old?'spike':'sucker',k);
       if(chaos&&u>.28&&u<.72&&(k+i)%2===Math.floor(u*19)%2){
         const p=[z.x,z.y];
         for(let j=1;j<=10;j++){
           const t=j/10,v=(rand(j+47*k+Math.floor(u*29))-.5)*39*sin(PI*t);
           p.push(lerp(z.x,8,t)+v,lerp(z.y,-1,t)-v*.7)
         }
         stroke(p,'#3d1a6a',5);stroke(p,'#b275e3',2.8);stroke(p,'#fff0fd',1.15);
         stroke([p[6],p[7],p[6]-6,p[7]-19,p[6]+8,p[7]-33],'#caa7ff',1.4)
       }
       end()
     }
     const power=window(.035,.235,.55,.79);
     if(chaos){
       at(0,6,0,power);
       oval(0,0,48,34,'#15102d','#38545f',4);
       for(let i=0;i<18;i++){
         const a=i*T/18+u;
         at(43*cos(a),29*sin(a),a+PI/2,.5+rand(i)*.48);
         draw('M-7 -5 Q3 0 5 21 Q8 7 7 -6Z',lin(-6,0,8,0,'#5d3456','#fff3c5','#8d6765'),dark,1.3);
         end()
       }
       end()
     }else{
       const count=old?3:1;
       for(let j=0;j<count;j++){
         const d=j-1,op=window(.1+j*.03,.27+j*.04,.49+.04*j,.68+.02*j);
         const look=1.45*rise(.22,.32)-1.05*rise(.34,.44)-.5+.2*d;
         eye(old?d*85*power:0,old?(d?4:-24):5,d*(old?.38:.055),(old?(d?.78:1.04):1.42)*power,
            op*(1-.86*window(.355,.377,.384,.41)),look,j)
       }
     }
   }
   function rake(){
     const slam=rise(.2,.452),pull=rise(.49,.89);
     for(const d of both){
       at(0,-10,.18, d,1);
       for(let i=0;i<4;i++){
         const x=21+i*32;
         if(u>.29){
           const q=rise(.29,.458)*(1-out);
           at(x,-43+i*7,-.24,q,q);
           draw('M-1 4L-7 34 -4 42 -9 72 0 127 5 75 1 67 8 40Z','#4c1a20','#1b0d20',2);
           stroke([0,8,-4,33,1,49,-3,71,0,114],'#f18c46',2.3);
           stroke([6,41,18,31,20,20],'#3a131f',2);
           end()
         }
       }
       at(151-88*slam+169*pull,-93+118*slam-105*pull,.7-.9*slam+pull,on*(1-pull*.65));
       draw('M-20 13Q-34 -41 0 -50L44 -91 39 -61 90 -77 83 -57 145 -46 97 -30Q89 2 61 13Z',
         lin(0,-68,9,13,'#141020','#612349','#b6484b','#281325'),dark,3);
       draw('M-23 -4L-11 -49 39 -85 18 -54 72 -67 44 -41 89 -55 124 -45 55 -19Z',
          lin(-6,-18,15,-67,'#321228','#832044','#df6951','#351125'),dark,1.8);
       for(let j=0;j<4;j++){
         at(j*21-3,-41-6*sin(j*2),-.33+.24*j,.85+.13*cos(j));
         draw('M-12 6L-1 -14 25 -21 12 -9 12 4 6 11Z',lin(-4,-14,8,13,'#8d4757','#3a1a39','#8e3450'),dark,1.7);
         draw('M-10 6L-1 -12 21 -20 1 -9Z','#cf8562');
         stroke([-7,3,1,-4,8,0,16,-7],'#ef602d',1.7);
         end()
       }
       for(let i=3;i>=0;i--){
         at(i*30-23,i*7,-.28+i*.14+.48*(1-slam),1-.06*i);
         draw('M-13 6Q-36 -18 -3 -36L18 -26 12 0Z',lin(-18,-12,17,-12,'#2b1b34','#a55b64','#5f1933'),dark,2);
         draw('M-14 -3Q-36 20 -24 65Q-17 36 13 -2Q1 -16 -14 -3',lin(-30,3,5,12,'#442031','#96616a','#ffdc9c','#694242'),dark,2);
         draw('M-22 43Q-20 8 -8 -1L-4 0Q-19 16 -22 43',bone);
         stroke([-14,-13,-6,-17,7,-12],'#d84e40',2);
         end()
       }
       end();end()
     }
   }
   const bark=['#321b24','#815129','#b67a3b','#e4be75'],ivy=['#112b26','#346337','#84a338','#d3de7b'];
   function leaf(x,y,a,scale,fresh=false){
     if(scale<.025)return;
     at(x,y,a,scale);
     draw('M0 0Q5 -17 20 -14L18 -11Q35 -15 43 -4Q37 -3 31 6L29 3C20 15 8 8 0 0',
       lin(20,-14,18,11,...(fresh?['#e1df62','#86bf46','#267440','#10312b']:['#9ed780','#359d66','#13654a','#0c342b'])),leafDark,1.9);
     draw('M0 0Q18 -5 39 -5Q16 -4 0 2','#ece087');
     if(rich){
       stroke([9,-1,13,-9,19,-12],'#c6da7d',.85);
       stroke([17,-2,23,3,27,3],'#97c972',1);
       stroke([22,-4,28,-10],'#dce893',.82)
     }
     end()
   }
   function bloom(x,y,scale,a,rose=false){
     if(scale<.015)return;
     at(x,y,a,scale);
     const hue=rose?['#6c1330','#e03c57','#ff9571']:['#ab4378','#ff9caf','#fff3ce'];
     const col=lin(-3,2,2,-17,...hue);
     for(let i=0;i<5;i++){
       at(0,0,i*T/5);
       draw('M-2 0C-15 -15 -3 -19 0 -15C8 -21 11 -8 2 1Z',col,rose?'#5e1428':'#832849',1.3);
       stroke([0,-1,-2,-10,0,-13],hue[2],.8);
       end()
     }
     oval(0,0,5,5,'#f8b349','#7a312a',1);oval(-1,-1,2,2,'#fff1a0');
     end()
   }
   function petals(n,blue=false){
     for(let j=0;j<n;j++){
       const t=sat((u-.31-rand(j+14)*.23)/.5);
       if(t<=0||t>=1)continue;
       at((rand(j*31)-.5)*(190+198*t)+t*44,-72+178*t*t+sin(7*t+j)*27,j+6*t,
          sin(PI*t)*(.5+rand(j)),sin(5*t+j));
       draw('M0 0 Q-4 -11 8 -8 Q10 0 0 0',blue?'#91e6da':j%3?'#ffb99d':'#ffc863',blue?'#245865':'#a64d47',.7);end()
     }
   }
   function garden(){
     const tree=key==='eonar',thorns=key==='thorn';
     shade(0,43,159*on,31*on);
     const live=window(0,.33,.65,.99);
     at(0,45,0,live);
     if(tree){
       // Two trunks entwine, then the roots take hold as the canopy opens.
       for(const d of both){
         at(0,0,0,d,1);
         for(let j=0;j<3;j++){
           const w=rise(.08*j,.38+.03*j),wave=sin(u*4+j);
           const stem=t=>[t*w*(90+j*27)+17*sin(5*t)*t,(-82+j*23-62*sin(t*2.1))*t*w+9*t*wave];
           tendril(stem,15-j*2,bark,'wood');
           for(let i=0;i<6;i++){
             const [x,y]=stem(.46+.105*i),v=window(.13+i*.04,.37+i*.04,.58+i*.027,.96);
             leaf(x,y,(i%2?-1.5:.21)+wave*.42,v*(.58+.48*rand(j*5+i)),i%3!==0);
             if(i===1||i===4)bloom(x,y,v*(.73-.08*j),i+u*.6)
           }
           tendril(t=>[(94+24*j)*t,15*sin(t*4+j)*t+4],9-j,bark,'wood')
         }
         tendril(t=>[16*sin(8*t)+t*15,-126*t],16,bark,'wood');
         end()
       }
       bloom(0,-128,rise(.27,.455)*1.48,u)
     }else if(thorns){
       for(const d of both){
         at(0,0,0,d,1);
         for(let j=0;j<2;j++){
           const turn=4.5*rise(.01+.09*j,.56+j*.024)*(1-.35*out);
           const trail=t=>{
             const a=turn*t;
             return [t*117+(41+15*j)*sin(a),-(.5-.5*cos(a))*(117-27*j)+t*9]
           };
           const point=tendril(trail,13-3*j,ivy,'spike');
           leaf(point.x,point.y,point.a,.74,true);
           const [x,y]=trail(.63);
           bloom(x,y,window(.24+j*.06,.47+j*.05,.63,.88)*1.46,turn,true)
         }
         end()
       }
     }else{
       for(const d of both){
         at(0,0,0,d,1);
         at(10+18*on,0,.2+on*.74,1);
         draw('M-4 17 Q-1 -4 -7 -8L0 -13 -7 -25 0 -33 -6 -47 C29 -28 22 8 -4 17',
            lin(-3,0,20,-13,'#422128','#a66032','#dfb068','#5d382b'),dark,2);
         stroke([5,-26,11,-13,9,4],'#eec77d',1.7);end();
         const a=rise(.105,.494),phase=4+.27*d+u*2;
         const tip=tendril(t=>[a*108*t+24*t*sin(t*phase),-a*81*sin(t*2.35)],8,ivy,'wood');
         leaf(tip.x,tip.y,-.85+.4*sin(u*8),1.42*a,true);
         leaf(tip.x,tip.y,.48+.2*sin(u*8),a,true);
         end()
       }
       const k=rise(.12,.36),tip=tendril(t=>[9*sin(t*6+u*4)*t,-129*t*k],8,ivy,'wood');
       for(let j=0;j<4;j++){
         const v=rise(.1+j*.045,.28+j*.047);
         leaf(3,-34-19*j,(j%2?-.52:-2.58)+.4*sin(j+8*u),v*(1.71-.14*j),j<2);
       }
       bloom(tip.x,tip.y,2*window(.28,.46,.63,.9),u*1.3)
     }
     end();petals(rich?20:10)
   }
   function dream(){
     const moon=window(.01,.29,.63,.92),tilt=-.45+.58*on+.78*out;
     at(-27+21*on,-28-25*moon,tilt,moon);
     const crescent='M19 -69 C-43 -57 -56 24 5 42 Q43 53 67 20 C54 87 -43 96 -67 25 C-87 -30 -37 -86 19 -69Z';
     draw(crescent,lin(-61,60,-38,-53,'#306781','#64b8a7','#dbf7bf','#ffedb5'),'#183451',2.6);
     draw('M-19 -64 Q-85 -29 -55 40 Q-95 -26 -19 -64','#fff0d2');
     for(let i=0;i<13;i++){
       const a=2+2.25*rand(i),r=50+10*rand(i+35);
       oval(cos(a)*r,sin(a)*r,1+4*rand(i+10),1+3*rand(i+17),'#326a8055','#e1eece8c',.72,a)
     }
     end();
     for(let j=0;j<7;j++){
       const k=sat((u-.042*j)/.7),sign=j%2?1:-1,a=k*3.45+j*.19;
       const w=(.6+.51*rand(j))*sin(k*PI);
       if(w<.02)continue;
       at(sign*(36+125*sin(a*.79))*(1-.62*out),-124+211*k+27*cos(a*2),sign*(.8+3.3*k+sin(a*3)*.4),w,w*(.62+.36*sin(6*k+j)));
       draw('M-36 2 C-31 -33 -12 -32 -7 -31 L-15 -22 Q4 -33 17 -23L11 -19 Q27 -22 47 0 Q23 -3 12 6L19 0 Q-6 18 -25 15L-17 10Q-30 14 -36 2Z',
          lin(2,-31,6,15,'#c8ffc5','#64debe','#2a94a3','#344474'),'#132e53',1.7);
       for(let i=0;i<9;i++){
         const x=-31+i*7,y=x*x*.006-10;
         stroke([x,y,x-1,y-6,x+6,y-16+abs(x)*.32],'#b9f9e89c',1.2);
         stroke([x,y,x+6,y+8,x+12,y+10],'#133b777e',1.4)
       }
       draw('M-48 17 Q-15 -26 46 0Q-13 -20 -48 19',bone);
       end()
     }
     for(const d of both){
       for(let j=0;j<3;j++)bloom(d*(35+33*j),50+10*sin(j+u*5),window(.19+.05*j,.43+.037*j,.59,.88)*(.76+rand(j)*.6),u+j)
     }
     petals(13,true)
   }
   function wing(width,angle,fold,flame){
     at(0,0,angle,width,width*(.83-.23*fold));
     const x=83-23*fold,y=-44-25*fold;
     const fingers=[[x+49,-50+fold*52],[x+71,7+fold*55],[x+40,48+fold*39],[x+1,66+fold*36],[21,52],[4,21]];
     for(let i=4;i>=0;i--){
       const [a,b]=fingers[i],[c,d]=fingers[i+1],p=new Path2D();
       p.moveTo(x,y);p.lineTo(a,b);p.quadraticCurveTo((a+c)*.39,(b+d)*.43-24,c,d);p.closePath();
       ink(p,lin(x,y,a,b,...(flame?['#330f25','#9c2832','#f16d31','#762431']:['#121126','#36315b','#745279','#201531'])),dark,2);
       for(let j=1;j<=4;j++){
         const q=j*.18;
         stroke([x,y,lerp(a,c,q)*.82,lerp(b,d,q)*.78-13],j%2?'#100d213f':'#f2b88340',1.35);
       }
       stroke([x,y,a,b],dark,4);stroke([x,y,a,b],flame?'#cd734b':'#736183',1.2)
     }
     poly([0,0,25,-25,x-12,y-7,x,y-15,x+8,y-7,x+24,y-19,x+16,y-3,...fingers[0],x+2,y+3,29,-10,0,16],
       lin(15,0,7,-53,'#100e20',flame?'#842332':'#4e3c59','#1b1425'),dark,2);
     stroke([3,0,26,-21,x-4,y-4,x+14,y-14],flame?'#f6ad63':'#afa2ad',1.8);
     at(x,y-8,.15);
     draw('M-5 2 Q-11 -8 1 -25 Q-3 -9 5 -4Z',bone,dark,1.4);
     end();end()
   }
   function flight(){
     const pass=rise(.01,.89);
     const x=-253+pass*506,y=112-140*pass-42*sin(pass*PI);
     const flap=sin(15*u-1.9);
     const k=.5+.61*sin(pass*PI);
     shade(x,34,169*k,50*k);
     at(x,y,1.12-.39*sin(u*6),k);
     // Tip lags three beats behind the body as the wings fold in sequence.
     tendril(t=>[t*(22*sin(5*t-12*u)+19*sin(5*u)),t*132],12,['#141123','#342841','#6d5477','#c59698'],'spike');
     for(const d of both){
       at(0,-21,.12*flap,d,1);
       wing(1.06-.31*flap,-.33*flap+.15*d,.49+.48*flap,false);
       end()
     }
     draw('M-2 73Q-33 21 -20 -23Q-13 -44 -10 -71L-21 -96 -6 -90 0 -116 8 -88 21 -95 11 -71Q10 -44 23 -17Q29 21 -2 73Z',
       lin(-22,1,22,-5,'#151225','#3e334b','#7a5c71','#352b48','#100e1b'),dark,2);
     for(let i=0;i<10;i++){
       at(0,-60+12*i,.1*sin(i+4*u),.85+.22*sin(i*.72));
       draw('M-8 -2L0 2 9 -4 0 14Z','#594062',dark,1.4);stroke([-7,-3,0,2,7,-3],'#bd918a',1);end()
     }
     for(const d of both){
       at(0,-11,0,d,1);
       draw('M8 -44L18 -12 15 11 9 35 Q13 8 4 -11Z','#322441',dark,1.5);
       stroke([9,-26,14,-9,11,13],P?.[2]||'#9fb0c6',1.1);
       end()
     }
     for(const d of both){
       at(0,0,0,d,1);
       draw('M9 10Q32 5 34 25L22 49 19 62 14 55 13 65 9 49 21 27 11 27', '#241d33',dark,1.6);
       oval(7,-86,1.6,3.4,'#ffbb59');end()
     }
     end()
   }
   function breath(){
     const sweep=rise(.09,.49),release=rise(.43,.81),spread=window(.1,.38,.55,.82);
     at(-144+42*on-47*release,-92+41*on,.16+.24*sweep,.89*window(0,.19,.6,.9));
     at(-8,4,-.34,-1,.85);wing(1,-.17,.25+.22*sin(u*14),true);end();
     // Jaw hinges around the base. Both streams emerge from the same palate.
     at(0,0,.32*spread);
     draw('M-55 4Q-21 21 8 7L10 15 23 8 30 14 48 1 39 24 3 35 -42 26Z',
       lin(-5,1,-7,36,'#441123','#dc5937','#70152e'),dark,2.4);
     for(let i=0;i<5;i++)poly([i*10-11,19,i*10-9,2+3*(i%3),i*10-4,17],bone,dark,1.15);
     end();
     draw('M-66 -3L-98 -18 -64 -24 -95 -60 -35 -41 -48 -62 -2 -39 11 -22 47 -19 51 -8 44 4 17 1 4 9 -23 -2 -58 13Z',
       lin(0,-57,8,13,'#3d0f2b','#cb412f','#992032','#511532'),dark,2.5);
     draw('M-64 -30Q-93 -34 -112 -68 Q-85 -46 -49 -44ZM-32 -35L-55 -68 -9 -35',lin(-64,-57,-59,-33,bone,'#be8057','#522039'),dark,2);
     draw('M-32 -27L-9 -17 3 -19 Q-6 -5 -32 -27','#ffca56',dark,2);
     oval(-10,-16,1,4,dark);oval(39,-12,5,3,'#351021');
     stroke([-38,-34,-8,-23,16,-23,23,-18,39,-18],'#e9814b',2);
     for(let j=0;j<3;j++)stroke([-52+j*7,-16,-36+j*6,-10,-45+j*5,-23],'#72212b',2);
     for(let i=0;i<4;i++)poly([i*10+2,1,i*10+4,12+i%2*3,i*10+8,0],bone,dark,1.1);
     if(spread>.02){
       at(31,9,.04*sin(u*20),1);
       const length=278*sweep,start=length*release;
       for(let j=0;j<4;j++){
         const w=(1-j*.21)*spread,top=[],base=[];
         for(let k=0;k<=36;k++){
           const t=k/36,x=lerp(start,length,t),y=sin(t*6-18*u)*t*11;
           const h=(6+70*t**.9)*(1-.68*release)*w*(1+.19*sin(23*t-29*u+j)+.14*sin(56*t-74*u));
           const tongue=sin(34*t-42*u+j)*t*16;
           top.push(x+tongue,y-h);base.unshift(x-tongue,y+h*(.8+.21*cos(t*19+27*u)))
         }
         const colors=[['#591227','#a52721','#79242400'],['#db3715','#ed481d','#c6341100'],['#ffa128','#ff9224','#f8701900'],['#fff0b2','#ffc555','#ffb84000']];
         poly([...top,...base],lin(start,0,length,0,...colors[j]))
       }
       for(let i=0;i<8;i++){
         const t=(rand(i)+1.73*u)%1,d=i%2?1:-1,f=sin(PI*t)*spread;
         at(lerp(start,length,t),d*(15+33*t)*spread,.22*d,f*(.62+rand(i)),d*f);
         draw('M-38 -6C-5 15 -12 -34 21 -12Q6 -16 7 -6C2 11 31 0 28 -13 Q38 -7 28 1 Q24 8 42 5Q29 17 5 12Q-7 11 -9 1Q-21 8 -38 -6Z',
           lin(0,-16,0,14,'#a61d13','#ef4514','#ffad26','#ffc34467'));end()
       }
       for(let i=0;i<(rich?26:15);i++){
         const t=(rand(i+7)+u*2)%1,y=(rand(i+24)-.5)*150*t*spread;
         const r=sin(T*t/2)*spread;
         at(lerp(start,length,t),y,.2*sin(i+u*11),r*(.5+rand(i)),r);
         draw('M-20 0Q-1 -8 13 0Q3 1 -5 5L-2 1Z',i%3?'#ffb43c':'#b03218');end()
       }
       end()
     }
     end()
   }
   function shard(x,y,a,w,h,large){
     at(x,y,a,w,h);
     const pts=[-1,0,-.95,-.64,.25,-1,1,-.76,.78,0,.09,.13];
     poly(pts,lin(-1,-.2,.6,0,'#22528b','#a0edfa','#4478ac','#81cedd'));
     poly([-.95,-.64,.25,-1,1,-.76,-.1,-.55],'#c6f5f3');
     poly([-.1,-.55,1,-.76,.78,0,.08,.13],'#224c838c');
     poly([-.78,-.61,-.49,-.58,-.63,-.12],'#e2fffc');
     // Convert the bevel to table pixels to keep a constant-width outline.
     end();
     const points=[];
     for(let i=0;i<pts.length;i+=2){
       const X=pts[i]*w,Y=pts[i+1]*h;
       points.push(x+X*cos(a)-Y*sin(a),y+X*sin(a)+Y*cos(a))
     }
     if(large){
       stroke([...points,points[0],points[1]],'#193863',1.8);
       stroke(points.slice(2,8),'#ddfffa',2.1)
     }
   }
   function freeze(){
     const crack=rise(.394,.465),split=rise(.448,.82);
     shade(0,42,162*on,33*on);
     for(let i=0;i<11;i++){
       const d=i%2?-1:1,t=window(i*.014,.31+i*.01,.52+.012*i,.885);
       if(t<.01)continue;
       const x=d*(9+i*9+split*(85+rand(i)*83)),y=35-13*cos(i)-sin(split*PI)*64+split*split*99;
       const a=d*(i*.12+split*(2+rand(i)));
       const h=t*(102+34*rand(i)-i*4);
       shard(x,y,a,19*t,h,true);
       if(crack>.01){
         at(x,y,a,crack,t);
         stroke([-17,-15,-4,-32,-9,-56,12,-72],'#264477',2);
         stroke([-15,-13,-2,-31,-7,-54,12,-72],'#e4ffff',1.2);
         stroke([-5,-32,9,-35,13,-46],'#21416c',1.5);
         end()
       }
     }
     for(let i=0;i<(rich?31:15);i++){
       const k=sat((u-.417-.08*rand(i))/.47);
       if(k<=0||k>=1)continue;
       const z=sin(k*PI),x=(rand(41+i)-.5)*480*k,y=11-145*z*rand(i)+85*k*k;
       shard(x,y,15*k+i,(3+7*rand(i))*z,(6+18*rand(i+1))*z,false)
     }
   }
   function bind(){
     // Frame strands stretch first, then the spider walks a shrinking spiral.
     const n=13,span=window(.015,.33,.69,.98),spin=rise(.09,.669);
     const point=(j,f)=>{
       const a=(j+n)%n,b=a*T/n+.032*sin(4*a),r=span*(177+49*rand(a))*f;
       return [r*cos(b),.59*r*sin(b)]
     };
     const strand=(p,end,width)=>{
       const q=new Path2D();q.moveTo(...p);
       q.quadraticCurveTo((p[0]+end[0])*.44,(p[1]+end[1])*.44+6+hit*11,...end);
       ink(q,null,'#383048',width+1.36);ink(q,null,'#dcdcec',width)
     };
     for(let i=0;i<n;i++){
       const loose=rise(.602+.08*rand(i),.95);
       strand(point(i,loose),point(i,1),1.34)
     }
     let endPoint=point(0,1);
     for(let i=0;i<n*5;i++){
       const t=sat(spin*n*5-i);
       if(t===0)break;
       const f=1-i/(n*5.7),a=point(i,f),b=point(i+1,f-.014);
       endPoint=[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
       if(rise(.52,.83)>(i+1)/(5*n))continue;
       strand(a,endPoint,1);
       if(i%5===0){
         oval(a[0],a[1],2.5,3.2,'#bacad9','#345272',.8);
         oval(a[0]-1,a[1]-1,1,1,'#f0fffa')
       }
     }
     const silk=window(.265,.542,.62,.88);
     if(silk>.02){
       at(0,0,-.28*sin(21*u),silk);
       oval(0,0,48,59,lin(-47,5,42,7,'#373046','#a6adbc','#fff9e0','#99a3c2','#403457'),'#2d263e',2);
       g.save();const mask=new Path2D();mask.ellipse(0,0,48,59,0,0,T);g.clip(mask);
       for(let i=0;i<32;i++){
         const y=i*4-60;
         const a=i%2?-29:29;
         stroke([-50,y+a,-21,y+8+a*.5,18,y+4-a*.26,49,y-a],i%2?'#30315070':'#f1fffe9c',i%3?1.3:3)
       }
       end();end()
     }
     const crawl=window(.08,.21,.66,.85);
     if(crawl<.02)return;
     at(endPoint[0],endPoint[1]-98*rise(.65,.86),spin*T*5+.3,crawl);
     for(const d of both){
       for(let j=0;j<4;j++){
         const bend=sin(j*3.1+u*70+d)*6,y=j*10-15;
         const joints=[d*6,0,d*17,.6*y,d*(24+bend),y*1.7,d*(36+bend),y*1.6+10];
         stroke(joints,dark,4);stroke(joints.slice(0,6),'#8c5068',1.4)
       }
     }
     oval(0,-12,13,17,rad(-6,-19,23,'#7e507e','#331d43','#100d24'),dark,1.8);
     draw('M-6 -21H6L-5 -4H5Z','#ed5731');oval(0,4,10,9,'#271932',dark,2);
     for(const d of both)oval(4*d,7,2,2,'#febd37');
     end()
   }
   function rabbit(x,y,a,size,j,compress){
     at(x,y,a,size,size*(1-compress*.2));
     const col=j?'#e68e4c':'#f8eac9',rim=j?'#9c4029':'#bf907a';
     const fur=lin(0,-21,1,17,'#fff4ce',col,rim);
     const eyeColor='#2a1b28';
     // Hind foot kicks back during flight and tucks under on contact.
     at(-14,4,-.37+compress*.6);
     draw('M0 0Q-13 0 -15 5L-24 4Q-32 6 -25 11L2 15 8 4Z',fur,dark,1.6);end();
     oval(-27,-1,10,9,fur,dark,1.5);
     draw('M-20 11 Q-34 -7 -14 -18 Q4 -26 17 -8L18 10Q-2 21 -20 11Z',fur,dark,1.8);
     draw('M-16 -10Q-1 -17 1 2Q-4 -8 -15 -5','#ffe3a597');
     draw('M9 3Q21 2 29 11Q32 17 22 17L8 11',fur,dark,1.5);
     at(14,-12,.22*sin(u*27+j));
     for(const d of both){
       at(-d*3,-7,-.65+d*.29-.55*sin(u*13+j)+.18*compress);
       draw('M-5 5 Q-13 -31 -3 -36Q7 -39 4 3',fur,dark,1.6);
       draw('M-3 1Q-10 -34 -2 -32Q2 -17 -3 1','#d87573');end()
     }
     draw('M-12 -2Q-5 -19 9 -9Q14 -5 15 1Q24 5 13 11Q-8 20 -12 -2Z',fur,dark,1.55);
     oval(8,4,6.6,6,'#fff4db');oval(16,3,2.4,2,'#7d4753');
     const blink=1-.92*window(.55,.582,.59,.615);
     oval(6,-3,3,4*blink,eyeColor);oval(5,-4,1.3,1.2*blink,'#fff');
     stroke([9,7,14,8,16,5],rim,.8);
     stroke([11,5,29,0],'#fff1cc',.8);stroke([12,6,29,9],'#f9d7b0',.7);
     end();end()
   }
   function meadow(){
     for(let j=0;j<3;j++){
       const t=sat((u-j*.073)/.83),d=j%2?-1:1;
       const stride=t<.5?t*2:2*t-1;
       const arc=sin(stride*PI),w=window(j*.075,.19+j*.07,.74,.95+j*.017);
       const x=-215+440*t,y=30+j*11-arc*(j?79:123);
       at(0,0,0,d,1);
       shade(x,43+j*10,43*w*(1-arc*.34),11);
       rabbit(x,y,-.39*cos(PI*stride)*S(arc*4),w*(j===0?1.13:.79),j%2,1-arc);
       end()
     }
     for(let i=0;i<6;i++){
       const w=window(.01+i*.033,.26+i*.026,.67,.99);
       at(149*sin(i+u*5),-52+52*cos(i*4+u*7),sin(13*u+i)*.66,w*.89);
       for(const d of both){
         at(0,0,0,d*(.55+.41*sin(42*u+i)),1);
         draw('M0 0Q3 -15 17 -13Q24 -11 9 1Q16 11 7 11Q2 11 0 0',
            i%2?'#ffb640':'#56d9db','#362433',1.5);
         stroke([0,0,12,-10],'#754437',1);oval(12,-7,2.2,1.4,'#fff4ce');end()
       }
       oval(0,0,1.5,5,dark);end()
     }
     for(let d of both)for(let j=0;j<4;j++){
       const x=d*(32+30*j),y=54+11*sin(j*5);
       leaf(x,y,-.75+d*.36,.48*on*(1-out));bloom(x,y,.5*on*(1-out),j+u);
     }
   }
   function tide(){
     const push=rise(.025,.46),recede=rise(.47,.884);
     for(let d of both){
       const x=278-181*push+114*recede;
       at(x,38+21*recede,0,d*on,on*(1-.8*recede));
       const swell='M-104 21Q-53 12 -23 -28 Q15 -90 -49 -83 Q-101 -78 -73 -48 Q-115 -57 -98 -93 Q-50 -161 29 -116 C78 -83 68 -32 117 -20 L146 12 Q105 -7 83 12 Q38 27 -9 16 L-37 28Z';
       draw(swell,lin(-37,-123,46,16,'#d6ffea','#31cbbf','#087496','#11335a','#177489'),'#142c4d',2);
       draw('M-78 -100 Q-30 -141 11 -103Q49 -68 13 -38 Q39 -100 -28 -104 Q-49 -110 -78 -100','#c6ffe9bc');
       for(let j=0;j<7;j++){
         at(j*4,-3*j,.065*j);
         draw('M4 -102 C62 -88 6 -8 68 -8 Q33 -1 28 -45 Q30 -90 4 -102',
           j%2?'#3fdee67d':'#0e426e94');end()
       }
       draw('M-73 -48 Q-112 -67 -95 -96 Q-104 -121 -76 -121 Q-60 -148 -38 -132 Q-14 -139 -6 -123 Q-15 -109 -41 -111Q-71 -82 -89 -91 Q-97 -70 -73 -48',
          lin(-44,-134,-52,-73,'#fff9db','#afe9db','#5cafc5'),'#2c7f91',1.4);
       for(let i=0;i<13;i++){
         const X=-34-i*6,Y=-116+sin(i*2+u*12)*8+.17*i*i;
         oval(X,Y,6+rand(i)*4,5+4*rand(i+14),'#eafbe9')
       }
       end()
     }
     // A breaching pair emerges between the two opposing wave fronts.
     for(const d of both){
       const k=sat((u-.225-.046*d)/.51),h=sin(PI*k);
       if(h<.01)continue;
       at(d*(k*258-129),39-139*h+d*14,-d*atan2(180*cos(PI*k),143),d*h,h);
       at(-21,1,.56*sin(k*19));
       draw('M9 0Q-12 -20 -26 -16Q-16 -8 -24 2L-31 13Q-15 10 9 0',d>0?'#d9582c':'#759cb5',dark,1.6);
       stroke([-18,-11,3,0,-26,10],bone,1);
       end();
       draw('M-12 -3L-18 -18 -6 -14 0 -22 12 -10 16 -4Z','#ba7253',dark,1.6);
       draw('M-26 1C-6 -19 21 -13 30 -2Q30 6 17 11Q1 16 -26 1Z',
         lin(3,-12,-2,11,d>0?'#a22b16':'#285b80',d>0?'#ff8126':'#74b7c7',bone),dark,1.7);
       for(let i=0;i<4;i++){
         at(i*6-13,-4+cos(i*2),.1*i);
         draw('M0 -2Q-7 0 -2 4 M4 3Q0 5 4 8',null,'#5023418f',1.1);end()
       }
       draw('M6 -7Q0 2 10 10 M7 4Q-8 4 -11 17 Q4 17 7 4',d>0?'#eb6a37':'#70afce',dark,1);
       oval(17,-3,4.8,4.8,bone,dark,1.1);oval(19,-3,2.7,3,dark);
       stroke([24,1,31,2,36,8,41,8],bone,1.1);end()
     }
     for(let j=0;j<(rich?38:19);j++){
       const t=sat((u-.28-rand(10+j)*.16)/.47);
       if(!t||t===1)continue;
       const x=(rand(j+25)-.5)*(180+220*t),y=36-148*sin(PI*t)*rand(j)+t*47;
       at(x,y,x/120,t<.5?t*2:2*(1-t));
       draw('M0 -12Q12 5 0 6Q-9 5 0 -12','#94e6e4','#175679',1.35);
       oval(-1,0,1.5,3,'#fffde8');end()
     }
   }
   if(key==='nzoth'||key==='cthun'||key==='yogg')abyss();
   else if(key==='yshaarj')rake();
   else if(key==='eonar'||key==='sprout'||key==='thorn')garden();
   else if(key==='ysera')dream();
   else if(key==='dragon')flight();
   else if(key==='alex')breath();
   else if(key==='frost')freeze();
   else if(key==='cocoon')bind();
   else if(key==='critters')meadow();
   else if(key==='breaker')tide();
   end()
 }
 return {paint,keys}
})();
