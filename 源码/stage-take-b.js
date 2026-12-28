// Timed studies of takes M... in the local collection. All paths are in stage
// coordinates. Only the supplied card illustrations are sampled at runtime.
const StageTakeB=(()=>{
 'use strict';
 const {PI,sin,cos,max,min,abs,sqrt,floor}=Math,T=PI*2;
 const keys=Array.from({length:100},(_,i)=>i+80);
 const clamp=x=>min(1,max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x));
 const paths=new Map(),D='#281621',W='#fffbe3',Y='#ffdb69',B='#8be9ff',F='#ff9428',A='#4cbbff',H='#b4ff44';
 function paint(index,g,u,s,P,seed=1,detail=1,assets=[]){
  index=+index;
  if(u<=0||u>=1||index<80||index>179)return;
  const t=(a,b)=>clamp((u-a)/(b-a)),e=(a,b)=>smooth(t(a,b)),gate=(a,b,c,d)=>e(a,b)*(1-e(c,d)),v=u*T;
  const rand=i=>{const x=sin(i*192.77+index*815.26+(seed%997))*8761;return x-floor(x)};
  const both=fn=>{fn(-1);fn(1)};
  function pose(x,y,a,fn,z=1,h=z){
   if(abs(z)<1e-5||abs(h)<1e-5)return;
   g.save();g.translate(x,y);if(a)g.rotate(a);g.scale(z,h);fn();g.restore()
  }
  function fade(a,fn){if(a<=0)return;g.save();g.globalAlpha*=clamp(a);fn();g.restore()}
  function grad(q,cs){cs.forEach((c,i)=>q.addColorStop(i/(cs.length-1),c));return q}
  const vert=(y,h,...c)=>grad(g.createLinearGradient(0,y,0,h),c),
    hor=(x,w,...c)=>grad(g.createLinearGradient(x,0,w,0),c),
    rad=(x,y,r,...c)=>grad(g.createRadialGradient(x,y,0,x,y,r),c),
    brass=(x,w)=>hor(x,w,'#3a1e22','#b57833','#fff3ae','#cb7731','#5b3021',Y),
    chrome=(x,w)=>hor(x,w,'#303338','#b0a789',W,'#5c757d','#263544','#8998a2',W,'#4b5456');
  function fill(c,b,l=1.5,p){
   if(c){g.fillStyle=c;if(p)g.fill(p);else g.fill()}
   if(b){g.strokeStyle=b;g.lineWidth=l;if(p)g.stroke(p);else g.stroke()}
  }
  function path(d,c,b,l){
   let p=paths.get(d);
   if(!p){p=new Path2D(d);if(paths.size<180)paths.set(d,p)}
   fill(c,b,l,p)
  }
  function oval(x,y,w,h,c,b,l){if(w<=0||h<=0)return;g.beginPath();g.ellipse(x,y,w,h,0,0,T);fill(c,b,l)}
  function rect(x,y,w,h,c,b,l,r=3){g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);fill(c,b,l)}
  function line(c,l,...p){g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);fill(null,c,l)}
  function wash(x,y,w,h,c,k){
   if(k>0)fade(k,()=>pose(x,y,0,()=>oval(0,0,1,1,rad(0,0,1,c,c+'87',c+'00')),w,h))
  }
  // The art collection has both landscape crops and square scans with white side gutters.
  function image(i,x,y,w,h){
   const img=assets?.[i];if(!img?.naturalWidth||!img.naturalHeight)return false;
   const a=img.naturalWidth,b=img.naturalHeight,sw=min(a*(abs(a/b-1)<.1?.61:.92),b*.925*w/h),sh=sw*h/w;
   g.drawImage(img,(a-sw)/2,(b-sh)*.41,sw,sh,x,y,w,h);return true
  }
  function face(i,x,y,z,a=0,c='#b0aca8',fallback){
   pose(x,y,a,()=>{
    oval(1,4,39,48,'#1a0c1aa0');
    oval(0,0,39,48,chrome(-39,39),D,2);
    oval(0,0,35,44,rad(-9,-18,65,c,'#493d50',D),'#29202d',2);
    g.save();g.clip();if(!image(i,-35,-44,70,88)){
     if(fallback)fallback();
     else {path('M-30 27Q-21 8-7 6L-18-6 -9-27 12-32 22-5 10 7Q30 18 31 38L-28 46Z',brass(-28,28),D);oval(3,-8,9,15,c,D)}
    }g.restore();
    oval(0,0,36,45,null,c,1.7);
    path('M-34-16Q-26-46 4-45Q-18-41-34-16Z',W)
   },z)
  }
  function card(i,x,y,z,a=0,c='#d7a64c',flip=1){
   pose(x,y,a,()=>{
    rect(-39,-53,81,115,'#160c1a7a',null,0,7);
    rect(-41,-57,82,114,brass(-41,41),D,2,6);
    rect(-37,-53,74,106,vert(-53,53,'#473532','#29192a',c,'#673820'),c,2);
    g.save();g.clip();
    if(!image(i,-36,-52,72,104)){
     path('M0-50L32 0 0 50-32 0Z',hor(-30,30,D,c,D),Y,2);
     path('M-7 16C-40-2 3-38 18-10Q23 8 3 11C-9 10-10-7 2-7Q-8 3 3 4C18 2 9-16-4-11C-20-6-12 9-7 16Z',D,W,1)
    }g.restore();
    both(d=>path(d<0?'M-38-54L-21-51-34-39ZM36 55L22 51 34 41Z':'M38-54L21-51 34-39ZM-36 55L-22 51-34 41Z',c,D,1))
   },z*flip,z)
  }
  function specks(x,y,k,w,h,c,n=18,gravity=0){
   if(k<=0||k>=1)return;
   fade(sin(k*PI),()=>{for(let i=0;i<n;i++){
    const a=rand(i+10)*T,f=.2+rand(i+81)*.8,r=rand(i+25)*2+.6;
    oval(x+cos(a)*w*k*f,y+sin(a)*h*k*f+gravity*k*k,r,r*(.55+rand(i+15)),i%3?c:W)
   }})
  }
  // Soft-edged individual billows, in rings or drifting trails.
  function mist(x,y,r,h,k,c,d,n=17,off=0){
   if(k<=0||k>=1)return;
   const f=.24+.76*Math.pow(k,.67);
   fade(min(1,k*6,(1-k)*2.6),()=>{if(detail<.5)n=Math.ceil(n*.7);
   for(let i=0;i<n;i++){
    const a=i*T/n+.23*sin(3*i*T/n+v)+off,L=.67+.33*rand(i+63);
    const X=x+r*f*cos(a)*L,R=min(r,h)*(.25+.45*rand(i+24))*(.7+k*.5),Z=y+h*f*sin(a)*L;
    oval(X,Z,R,R,rad(X-R*.11,Z-R*.12,R,c+'a8',d+'88',d+'00'));
    if(i%2===0&&detail>.36)pose(X,Z,a+k*1.4,()=>{
     path('M-11-15Q-17-5-9 2Q-20 4-9 12Q4 19 13 11L9 11Q21 2 5-9Q9 4 0 1Q-11-1-11-15Z',vert(-14,14,d+'25',d+'88',c+'77'));
     path('M-16-5Q-18 9-5 10Q-10 13-16 10Q0 23 14 10Q-4 16-16-5Z',c+'8a')
    },R*.044,R*.039)
   }})

  }
  function arc(x,y,r,a,span,c,w=4){
   if(r<=0)return;g.beginPath();g.arc(x,y,r,a,a+span,span<0);fill(null,c,w)
  }
  function bolt(x,y,tx,ty,c,l=3,i=0,n=10){
   if(l<.02)return;
   let p=[x,y],phase=floor(u*30)*53+i*17;
   for(let j=1;j<n;j++){let q=j/n,r=(rand(phase+j)-.5)*.128;
    p.push(x+(tx-x)*q+(ty-y)*r,y+(ty-y)*q-(tx-x)*r)}
   p.push(tx,ty);line(c+'48',l*5,...p);line(c,l*2,...p);line(W,l*.69,...p)
  }
  function ribbon(x,y,tx,ty,h,c,w){
   pose(x,y,Math.atan2(ty-y,tx-x),()=>{
    let length=Math.hypot(ty-y,tx-x);
    g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(length*.65,h-w,length,0);
    g.quadraticCurveTo(length*.65,h+w,0,0);fill(hor(0,length,c+'00',c,c,W))
   })
  }
  function flame(x,y,z,a,c=F,d='#b21e17'){
   pose(x,y,a,()=>{
    path('M0 7Q-18 1-9-26L-5-16Q-3-35 6-45C2-27 19-21 10-4Q17-5 16-14Q21 10 0 7Z',vert(-44,6,d+'00',d,c,Y));
    path('M-1 7Q-11 4-3-22Q-1-11 2-20C12-7 6 3-1 7',vert(-23,8,c,W))
   },z)
  }
  function ember(x,y,k,r=89,c=Y,d=F){
   if(k<=0||k>=1)return;
   mist(x,y,r,r*.82,k,c,d,17,v*.35);
   wash(x,y,r*.95,r*.75,c,gateLocal(k));
   specks(x,y,k,r*1.6,r*1.45,c,23,r*.58)
  }
  const gateLocal=k=>smooth(k/.12)*(1-smooth((k-.12)/.56));
  function toss(i,k,x,y,X,Z,h=85,c=Y,z=.77){
   if(k<=0||k>=1)return;
   const q=smooth(k);fade(clamp(k*8)*clamp((1-k)*7),()=>card(i,x+(X-x)*q,y+(Z-y)*q-h*sin(PI*k),z*(.46+.54*sin(PI*k)),.4-1.1*q,c,.18+.82*abs(cos(PI*k))))
  }
   function frozen(x,y,z,a,c=B){
    pose(x,y,a,()=>{
     path('M0-37L16-10 14 16 0 35-15 20-18-11Z',hor(-18,18,'#336abb',c,W,'#3749ab'),c);
     path('M0-37L0 35-15 20-2 2-18-11Z','#346dd6b8',c,1)
    },z)
   }
  function swarm(k,n,c,d,r=45){
   for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*r*1.84,q=clamp(k*1.29-.26*rand(i+100));
    if(!q)continue;
    wash(x,0,r*1.37,r*1.6,c,1-q);mist(x,0,r,r*1.1,q,c,d,7,i);
    if(index!==146&&assets?.[1+i]?.naturalWidth)face(i+1,x,0,smooth(q*1.65)*r/50,0,c);
    else pose(x,0,(i%2?.4:-.4)*(1-q),()=>{
      oval(0,0,r*.72,r*.95,rad(-6,-8,r,c+'ce',d+'b4',d+'40'),c,1.7);
      if(index===109) {
       frozen(0,0,1,v*.15,H);both(d=>frozen(d*15,6,.48,.4*d,H))
      }else if(index===112){
       path('M-25 27Q-25 12-10 4L-16-11-1-29 15-16 11 5Q27 16 23 28Z',vert(-29,27,B,'#577cc0','#273956'),c);
       both(d=>line(W,2,d*3,-7,d*11,-11))
      }else{
       both(d=>pose(0,0,0,()=>path('M0 26Q-9-14 28-28Q26 6 0 26Z',hor(0,29,'#2e6b1e',H,'#478735'),W,1),d,1));
       line('#e3ffa8',2,0,34,0,-17)
      }
     },smooth(q*2));

   }
  }
  g.save();g.beginPath();g.rect(-386,-161,772,322);g.clip();g.lineJoin=g.lineCap='round';g.globalAlpha*=gate(0,.055,.88,1);
  try{

   function marin(){
    const expand=e(.01,.22),stretch=e(.20,.34),cut=e(.448,.524),jump=e(.5,.83),fly=e(.05,.40);
    const rise=e(.16,.395),slide=e(.585,.90);
    face(0,-264+212*fly+52*slide,65+20*fly-85*slide,.82-.19*slide,-.33*(1-slide),'#edcc8b');
    function silk(sign){
     const rip=1-stretch,breakaway=jump*143,lo=sign<0?-380:breakaway,hi=sign<0?-breakaway:380;
     const end=min(hi,-380+760*expand);if(end<=lo)return;
     const middle=x=>-12+sin(.018*x+v*3)*24*rip+x*.036+sign*jump*8+sin(abs(x)*.029-6*jump)*jump*42;
     const width=x=>10+7*rip+7*jump*sin(x*.021+v*2);
     const silkBand=(a,b,c)=>{
      g.beginPath();for(let j=0;j<=48;j++){const x=lo+(end-lo)*j/48;g.lineTo(x,middle(x)+width(x)*a)}
      for(let j=48;j>=0;j--){const x=lo+(end-lo)*j/48;g.lineTo(x,middle(x)+width(x)*b)}
      g.closePath();fill(c)
     };
     silkBand(-1,1,hor(-385,385,'#450c1e','#931726','#420b19','#df5033','#710b1d','#ad2230','#380d22','#760f14'));
     silkBand(-.98,-.84,'#ff9b59');silkBand(.74,.97,'#530814');silkBand(.72,.81,'#d99561');silkBand(-.74,-.65,'#ffd39485');silkBand(-.61,-.31,'#ff634335');
     if(expand<1&&sign===((end<0||hi===0&&expand<.5)?-1:1)&&end<hi)fade(1-stretch,()=>{wash(end-32,middle(end),86,43,Y,.89);
      ribbon(end-162,middle(end)-9,end+3,middle(end),35,Y,10)});
     if(jump>0)for(let i=0;i<3;i++)ribbon(sign*breakaway,middle(sign*breakaway)+i*8,sign*365,57-16*i,-136*jump,Y,2.5)
    }
    const x=-280+246*fly+23*slide,y=44+25*fly-18*slide;
    const size=(.41+.71*rise+.17*sin(PI*t(.36,.56)))*(1-e(.672,.86));
    function half(d){
     const spread=.034+.14*e(.1,.28)+.34*rise-.50*cut;
     pose(x,y,-1.06*fly+.07*sin(v)-spread*d,()=>{
      const metal=vert(-12,10,'#3b413f','#b3d2c6',W,'#80b3b9','#315468','#131c28');
      path('M0-8L89-12Q120-11 141-3Q128 5 97 7L11 7Z',metal,D,1.3);
      path('M14 0L135-3Q111 6 13 6Z',vert(-3,7,'#c6e8e0','#f2ffff','#93cdd8'));
      path('M61-9L87-10 70 3 50 4ZM93-11L98-10 81 3 76 3Z','#ffffff57');
      path('M9-6L105-9 16-2Z','#283637');
      path('M15-6Q24-15 32-8Q34-2 39-6Q45-11 61-7L35-4 21 1Z',brass(13,60),D,1);
      for(let j=0;j<9;j++){const h=55+72*rand(100+j);line('#2f252677',.79,h,-9,h-5,-3+rand(j)*5)}
      path('M0-7Q-27-7-31-21Q-25-23-22-21Q-13-15 0-15L10 0-1 9-23 1-33 7-40-6Z',brass(-39,11),D,1.6);
      oval(-41,-12,17,12,null,D,8);oval(-41,-12,17,12,null,brass(-62,-19),6);
      arc(-41,-12,15,3.3,1.98,W,1.7);
      path('M-70-6Q-57-16-57-26Q-49-34-40-30Q-31-26-35-21Q-43-30-51-21L-53-11Z',brass(-68,-39),D,1.4);
      path('M-34-11Q-16-14-19-26Q-19-31-12-26Q-7-14 2-10L1-1Z',brass(-34,1),D,1.3);
      oval(-14,-14,4,6,rad(-15,-16,8,'#f59460','#9e1b29','#361428'),D,1);
      oval(0,0,11,10,brass(-11,11),D,1.5);
      oval(0,0,5,5,rad(-1,-2,8,W,'#baa671','#47383e'),D,1);
      line('#585849',1.5,-2,2,3,-2)
     },size,size*d)
    }
    half(1);fade(1-e(.655,.87),()=>both(silk));half(-1);
    const snap=t(.438,.606);if(snap>0&&snap<1){
     wash(1,-6,104,86,'#ffe286',sin(PI*snap)*.38);
     specks(0,-10,snap,105,91,Y,31)
    }
    const cheer=t(.45,.99);
    both(d=>{
     for(let j=0;j<24;j++){
      const q=clamp(cheer*1.45-.39*rand(411+j));if(!q||q===1)continue;
      let X=d*(299-(120*rand(j)-37)*q),Z=143-q*(335+211*rand(j+38))+320*q*q;
      if(j<8&&q<.58)ribbon(d*292,146,X,Z,-14*d,Y,4.6);
      if(abs(Z)<147)pose(X,Z,q*13+j,()=>rect(-2,-4,4,9,['#56644b','#893530','#c95840','#d5a950','#eed7a0','#48807b'][j%6],null,0,0),.38+.62*abs(cos(q*11)),1)
     }
    })
   }
   function parachute(k,x,z,i,side=1){
    if(k<=0)return;
    const swing=sin((k-.02)*PI*2.52)*(1-smooth((k-.42)/.29)),drop=1-(1-clamp(k/.445))**2;
    const size=z*(1.17-.17*drop),cx=x+side*(128*(1-drop)-17*swing)*z,cy=(-46+112*drop-7*sin(drop*PI))*z;
    const spread=smooth((k-.070)/.158),sink=smooth((k-.41)/.35),drift=-.22*swing*side;
    const canopyY=-104+84*sink+64*(1-drop),canopyX=-24*side*swing;
    pose(cx,cy,drift,()=>{
     fade((1-sink)*spread,()=>{
      both(d=>{
       for(let j=0;j<2;j++){
        const ax=canopyX+d*(j?86:52),ay=canopyY+18+sin(d*drift)*12;
        g.beginPath();g.moveTo(d*(j?29:18),-20);g.quadraticCurveTo(d*(j?75:55),-40,ax,ay);
        fill(null,'#3f2f19',2.7);fill(null,'#f9db95',1.05)
       }
      })
     });
     face(i,0,0,.97+.04*sin(v*1.5),.09*side,'#a6adb1',()=>{
      // Undercarriage behind the propeller housing.
      oval(-11,-3,18,24,'#92c8ca',D);rect(-35,4,70,6,'#d98142',D);
      both(d=>{oval(d*20,8,13,13,'#bd3428',D);oval(d*20,8,10,10,'#361729');oval(d*20,8,5,5,Y)})
     });
     fade(spread*(1-smooth((k-.43)/.39)),()=>pose(canopyX,canopyY,drift*.86,()=>{
      const canopy='M-94 30C-117-12-83-68-28-75Q25-86 71-56Q105-32 100 15L93 30Q67 17 45 26Q18 16 0 26Q-26 18-45 30Q-71 21-94 30Z';
      path(canopy,rad(-27,-57,129,'#d8d890','#91a43b','#52652c','#2e4625','#132219'),'#23291b',2);
      g.save();g.clip(new Path2D(canopy));
      for(let m=-3;m<=3;m++){
       const q=m*32;
       g.beginPath();g.moveTo(-11,-76);g.quadraticCurveTo(q*1.69,-62,q,28);
       g.quadraticCurveTo(q*1.64+22,-63,-11,-76);fill(vert(-76,29,'#acb77677','#18211666','#182916bd'),'#242b17aa',1.2)
      }
      for(let j=0;j<33;j++){
       const a=rand(j+91)*175-90,h=rand(j+31)*83-66;
       line(j%2?'#20171042':'#fff6b633',.8,a,h,a+rand(j+80)*4,h+rand(j)*8)
      }
      g.restore();
      path('M-94 29C-116-12-80-69-18-76Q-78-59-73-8L-56 24Z','#c7f75054');
      path('M0 25Q16-60-12-77Q37-72 57-47L44 26Q27 16 0 25Z','#baff3a2b');
      path('M70-53Q95-26 69 21L94 30Q112-14 70-53Z','#276a2161');
      path('M-95 27Q-81 9-47 17Q-21 8 0 19Q23 8 46 20Q80 9 96 25L93 30Q65 17 45 27Q21 15 0 26Q-22 19-45 30Q-71 22-94 30Z','#254d13a5');
      path('M-46 26Q-74-57-11-77M0 25Q12-49-10-77M46 24Q63-44-7-77',null,'#ebe7a875',1.3);
      path('M-89-25Q-58-78-2-77Q-57-68-89-25Z','#efffb3');
      for(let j=0;j<14;j++)oval(-79+j*12,17+3*cos(j*1.54),1.1,.75,'#ffd877')
     },.83+.17*spread,1-sink*.17))
    },size);
    if(sink)mist(x,cy-8,86*z,58*z,clamp((k-.47)/.49),'#9faa57','#5d8b30',18);
    if(k>.76)mist(x,cy-5,49*z,36*z,clamp((k-.76)/.24),'#bbbc69','#2a5a1b',16)
   }
   function toast(y,top){
    const crust='M-60-16Q-67-29-51-41Q-21-58 38-46Q68-41 62-24L53-15 55 28Q58 42 40 42L-46 40Q-60 39-56 25L-53-9Z';
    pose(0,y,0,()=>{
     pose(0,8,0,()=>path(crust,hor(-65,61,'#63201a','#b23613','#dc7321','#922617','#56282a'),D,2.2));
     path(crust,rad(-22,-25,96,'#fff4a5','#fbc765','#e47b28','#a73416'),'#952f13',5);
     path('M-57-24Q-42-55 32-42L10-38Q-40-40-57-24Z','#fff3bd');
     if(top)for(let j=0;j<75;j++){
       const x=-45+91*rand(j),h=-35+66*rand(j+70),r=.4+rand(j+154)**4*5;
       oval(x,h+1,r+1,r*.73+1,'#ffe499b0');oval(x,h,r,r*.76,rad(x,h,r,'#773024','#ce5922','#d08535'))
     }
    })
   }
   function food(){
    if(index===172){
     const q=e(.18,.41),f=e(.33,.53);
     for(let i=0;i<3;i++)fade(1-e(.36,.56),()=>card(1+i,(i-1)*87*(1-q),-8-21*abs(i-1),.87,(i-1)*.1,Y,1-.9*q));
     both(d=>fade(1-e(.59,.74),()=>pose(d*242*(1-f),0,.16*d+f*.09,()=>toast(0,true),(.31+.69*f)*(.25+.72*abs(sin(f*PI)))*d,1.59)));
     ember(0,0,t(.38,.92),127,'#ffd74c','#ed6221');
     if(u>.51)fade(e(.51,.69),()=>card(1,0,0,.94,0,Y));
    }else{
     const q=e(.04,.44),jump=e(.34,.51),open=e(.49,.58);
     const y=53-97*sin(PI*t(.02,.49))+10*jump;
     for(let j=0;j<3;j++){
      const k=e(.43+j*.041,.69+j*.02);
      if(k)pose((j-1)*152*k,41-98*k-47*sin(k*PI),(j-1)*.17*(1-k),()=>face(j+1,0,0,k*.85,0,'#edaf62'))
     }
     mist(0,y+14,97,49,t(.0,.57),'#f58731','#a23215',11);
     fade(1-open,()=>pose(0,y-24,jump*.32-.21+sin(v*2)*.11,()=>{
      const turn=cos(PI*q*1.15);
      pose(0,0,0,()=>{
       toast(39,false);
       path('M-54-12Q-76-17-69-1Q-72 15-51 13Q-25 36-7 19Q8 30 26 21Q67 34 62 9Q81-10 50-15Z',vert(-16,17,'#9bdf19','#b1f337','#428621'),'#46680b',2);
       path('M-53-18Q-88 6-34 9L5 5Q52 21 64-10Q58-34 29-24Z',hor(-64,60,'#a11b17','#ff5824','#e32e1a','#801413'),'#8c2012',2.6);
       path('M-60-18L-34 6-21-8 36 2 56-20Z',vert(-15,6,'#fed344','#f58c16'),'#ce6519');
       toast(-47,true)
      },1,.72+.23*turn)
     },1.14+.23*sin(v)));
     ember(0,26,t(.42,.95),95,'#fff67a','#d75d17');
     specks(0,29,t(.45,.79),170,112,'#ffbf49',46,24)
    }
   }

   function tunnel(x,y,R,k,c,d,n=7){
    if(!R||k<=0||k>=1)return;
    pose(x,y,k*2,()=>{
     oval(0,0,R,R,rad(0,0,R,'#110f29ee',d+'e3',c+'6c',d+'00'));
     for(let j=0;j<n;j++){
      let a=T*j/n+v,r=R*(.83+.14*rand(j+27));
      g.beginPath();
      for(let p=0;p<=20;p++){
       let q=p/20,f=a+2.7*q,L=r*(1-q*.9);g.lineTo(cos(f)*L,sin(f)*L)}
      for(let p=20;p>=0;p--){
       let q=p/20,f=a+2.7*q,L=r*(1-q*.9-.28*sin(PI*q));g.lineTo(cos(f)*L,sin(f)*L)}
      fill(rad(0,0,R,c+'00',j%2?c:d,c+'00'))
     }
     arc(0,0,R*.65,v,1.6,c,2.3);arc(0,0,R*.68,-v,1.45,W,.85)
    })
   }
   function hit(x,y,k,r=25){
    if(!k||k>=1)return;
    pose(x,y,.11*sin(k*11),()=>{
     path('M1-42L10-27 30-36 27-14 48-8 32 7 39 30 15 26 3 44-9 25-29 36-28 12-48 1-27-12-35-36-8-24Z',rad(-10,-11,59,W,Y,'#ec8f2e','#8a361c'),'#6a351c',2.4);
     path('M-26-22Q0-30 19-16L7-7Q-12-13-22-4Z','#fff7bd94')
    },r*.023*min(1,k*6,(1-k)*3))
   }
   function gear(x,y,z,a,blue=false){
    pose(x,y,a,()=>{
     let m=blue?chrome(-29,29):brass(-29,29);
     for(let i=0;i<10;i++)pose(0,0,T*i/10,()=>path('M-8-21L-5-32 5-32 8-21Z',m,D,1));
     oval(0,0,25,25,m,D,1);oval(0,0,16,16,'#563722','#ffec95',2);
     oval(0,0,12,12,m,D,1);oval(0,0,6,6,'#291a20',W,1)
    },z)
   }
   function arrow(k,x0,y0,x,y,knife){
    if(!k||k>=1)return;
    const f=1-(1-k)**1.45,X=x0+(x-x0)*f,Y0=y0+(y-y0)*f;
    ribbon(x0,y0,X,Y0,knife?17:2,'#ffc058',knife?8:4.5);
    pose(X,Y0,Math.atan2(y-y0,x-x0),()=>{
     if(knife){
      path('M0 0Q-14 10-42 4L-43-5Z',vert(-5,6,W,Y,'#a55b22'),W,1);
      rect(-68,-2,26,4,brass(-68,-41),D,1);line(Y,4,-43,-8,-43,9)
     }else{
      line('#fb9d25',4,-83,0,-9,0);line(W,1.7,-79,0,-9,0);
      path('M4 0L-19-7-14 0-19 7Z',W,Y,1);
      path('M-65 0L-72-6-90-8-82 0-90 8-72 6Z',Y,W,1)
     }
    })
   }
   function gnome(){
    mist(0,2,96,80,t(.12,.82),'#67cdff','#084b9b',21);
    const q=e(.54,.83);
    if(q)face(0,0,4,.89*q,0,B);
    pose(0,14-27*sin(v*.45),.15*sin(v*2)+q*.9,()=>{
     both(d=>gear(d*52,0,.67,v*2*d));
     path('M-45-23L-22-43 19-43 45-19 44 20 12 48-23 42-43 22Z',brass(-43,41),'#743521',2);
     path('M-39-13L-7-7 0 2 6-6 40-13 31 13 8 13 0 7-10 15-32 9Z',vert(-13,17,'#884119','#f9860f','#fff069'),'#934f18');
     both(d=>pose(0,0,0,()=>{
      path('M4 17Q13 33 52 6Q48 33 17 42L1 31Z',vert(12,43,'#da891e',W,Y,'#ac5519'),'#a5521c');
      path('M7-4L32-8Q28 9 12 5Z',W);
      path('M0-33L32-54 22-27 46-34 34-18 2-22Z',brass(1,38),'#844c19')
     },d,1));
     oval(0,11,13,12,rad(-5,6,19,W,Y,'#af4b1c'),'#9d481d')
    },(1-q)*e(0,.1)*1.35);
    const k=gate(.40,.54,.687,.78);
    if(k){bolt(-342,-57,-122,-131,F,k*6);bolt(-122,-131,0,0,F,k*7,2);bolt(47,-153,4,-7,F,k*4,3);
     for(let j=0;j<4;j++)bolt(0,0,57*cos(v+j*1.57),51*sin(v+j*1.57),Y,k*1.6,j,6)}
    ember(0,0,t(.60,.91),66,'#ffff89','#fdad16')
   }
   function sword(x,y,a,z,c){
    pose(x,y,a,()=>{
     path('M-14-5L-10-86 0-115 11-87 14-5 0 6Z',chrome(-15,14),D,2);
     path('M0-108L7-88 8-19 0-3Z',c);
     rect(-5,0,10,46,brass(-5,6),D);
     path('M-42-16L0-6 42-16 26 6 0 10-25 5Z',brass(-40,40),D);
     oval(0,-1,9,11,rad(-4,-6,17,W,c,D),Y);oval(0,45,7,8,Y,D)
    },z)
   }
   function crackle(k,x,y,r,c,d){
    if(k<=0||k>=1)return;
    let a=sin(k*PI),L=r*a**.38;
    mist(x,y,r*.91,r*.85,k,c,d,21);
    oval(x,y,L,L,rad(x,y,L,c+'72',d+'55',c+'d1',d+'00'));
    for(let j=0;j<6;j++){
     const f=j*T/6+k*2;
     bolt(x+.37*L*cos(f-.6),y+.37*L*sin(f-.6),x+L*cos(f),y+L*sin(f),c,(1+rand(j))*a,j,6)
    }
   }
   function storm(k,n,color,top){
    if(!k||k>=1)return;
    for(let j=0;j<n;j++){
     const x=(j-(n-1)/2)*min(154,417/n),f=clamp(k*1.16-.16*rand(j));
     if(f<=0||f>=1)continue;
     const Y0=top?-146:146,ty=top?31:-52;
     const width=sin(PI*f)*(4.6+rand(j)*4),xx=x+92*sin(j*4+floor(u*16));
     bolt(xx,Y0,x,ty,color,width,j,12);
     bolt((x+xx)/2,(ty+Y0)/2,x+63*cos(j*4),ty-14,color,width*.25,j,7);
     wash(x,ty,66,40,color,sin(PI*f))
    }
   }
   function comet(k,x,y,X,Z,c,r){
    if(k<=0||k>=1)return;
    let q=smooth(k),tx=x+(X-x)*q,ty=y+(Z-y)*q;
    ribbon(x,y,tx,ty,18,c,14);
    pose(tx,ty,Math.atan2(Z-y,X-x),()=>{
     path('M19 0Q6-18-17-14L-7-8-39-6-10 2-28 10Q8 15 19 0Z',hor(-35,16,c+'00',c,W));
     oval(0,0,9,6,W)
    },r/15)
   }
   switch(index){
    case 80:{
     const f=e(.03,.20);
     face(0,-95+95*f,35,1.41-.62*f,-.3*(1-f),Y);
     const xs=[-157,-52,45,147];
     for(let j=0;j<12;j++){
      const col=(j*3+floor(j/4))%4,q=(u-.13-j*.047)/.205,d=j%2?1:-1;
      arrow(clamp(q),d*295,-112+rand(j)*120,xs[col],-39,false);
      specks(xs[col],-39,clamp((q-.86)*.91),59,52,Y,9,17)
     }
     break
    }
    case 81:gnome();break;
    case 82:case 83:{
     const k=e(.05,.45),d=index===82?1:-1;
     card(0,135-265*k,-21-43*sin(k*PI)+36*k,1.26+.16*k,-d*.26*(1-k),index===82?'#efd298':Y);
     if(k>.75)pose(-131,10,v*.06,()=>{
      let t=e(.27,.65);arc(0,0,104,-1.5,T*t,Y,2);
      if(index===83)arc(0,0,111,1.8,-T*t,'#ffc85e',1.4)
     });break
    }
    case 84:{
     const k=e(.32,.76);
     face(0,-58,13-65*(1-e(.03,.3)),.92,.15*(1-k),Y);
     mist(-57,17,66,61,t(.04,.58),W,'#dda34b',12);
     card(1,253-155*k,-79+87*k,.6+.57*k,.42*(1-k),Y,.28+.72*k);
     specks(95,5,t(.65,.99),67,93,Y);break
    }
    case 85:{
     const q=e(.24,.55);
     face(0,0,59-14*q,.81,0,Y);wash(0,42,72,87,Y,1-e(.4,.68));
     ribbon(0,22,0,-53*e(.24,.52),-16,'#78ca31',16*q);
     mist(0,-49,50,54,t(.37,.97),'#b5fb27','#268710',12);
     pose(0,-49,0,()=>{oval(0,0,32,39,rad(-6,-11,47,H,'#609e1a','#1f3817'),Y);
      path('M-20 1Q-9 7-4 0M5 0Q11 6 20 0',null,'#365516',3)},q);break
    }
    case 86:{
     const k=e(.30,.77);
     fade(1-k,()=>card(0,0,5,1.48,0,'#d631eb'));
     both(d=>{if(k)card(1,d*72*k,9,.71+.38*k,d*.17*k,'#d636cc',k)});
     mist(0,0,66,112,t(.09,.89),'#fca3ed','#a028ac');break
    }
    case 87:{
     const k=e(.06,.46);
     face(0,0,-75+88*k,.84+.21*sin(PI*k),.08*(1-k),Y);
     both(d=>pose(0,0,0,()=>path('M8 44Q66 42 70-13L40 0 28-13 33 15Z',vert(-8,45,W,Y,'#bb5722'),'#d48334'),d*e(.29,.63),e(.29,.63)));
     specks(0,9,t(.36,.92),87,71,Y);break
    }
    case 88:{
     const f=gate(.00,.35,.5,.91);
     tunnel(0,12,124*f,t(0,.86),'#52e8ff','#1b4da0');
     for(let i=0;i<11;i++){
      let q=clamp((u-.06)*2-.43*rand(i));
      frozen(cos(i*1.9+v)*98,-104*q+43, .36*sin(PI*q),v+i)
     }
     const k=e(.09,.42);face(0,0,49-126*k+81*e(.38,.75),.41+.44*k,-.5+.5*k,B);
     crackle(t(.28,.93),0,4,72,B,'#0e477d');break
    }
    case 89:{
     const f=e(.05,.4);
     pose(0,0,v*.57-.92,()=>{
      path('M-19 19C-95 79-105-73-36-44C-8-32 13 33 45 34C80 33 63-37 30-15L19-1 5-22C93-104 121 79 34 58C-8 47-41-45-59-10Q-68 30-35 3Z',vert(-50,57,W,Y,'#ffa318','#b6500e'),'#f9f794',2)
     },.85*(1-f)+.07);
     mist(0,0,54,55,t(.20,.99),W,'#db9e22');wash(0,0,79,80,'#fce875',sin(u*PI));break
    }
    case 90:{
     const k=e(.04,.37);
     mist(-9,77,58,69,t(.01,.46),Y,'#dd7812',15);
     face(0,-17+17*k,69-64*k,1.41-.59*k,.15*k,Y);
     for(let j=-1;j<=1;j++)fade(1-e(.36,.53),()=>arc(0,48-47*k,65+j*4,v+j*1.06,4.05,Y,3));
     ember(0,-12,t(.32,.81),125,'#fff196','#ff9717');
     const q=t(.42,.85);
     if(q>0)fade(1-q,()=>pose(0,-7,0,()=>{
      for(let j=0;j<3;j++)oval(0,0,q*(334+j*10),q*(98+j*10),null,j===1?W:F,j===2?11:4);
      for(let j=0;j<21;j++){
       const a=T*j/21;flame(cos(a)*q*306,sin(a)*q*103,(.52+rand(j)*.74)*(1-q*.59),a+PI/2)
      }
     }));
     for(let j=0;j<4;j++)specks(j*95-142,-45,t(.51+j*.03,.96),86,56,Y,12,37);break
    }
    case 91:case 92:{
     const f=e(.01,.24)*(1-e(.57,.91)),r=index===91?85:103;
     tunnel(0,-9,r*f,t(.0,.95),'#a8fa22','#176116',9);
     mist(0,-9,r*.72,r*.72,t(.01,.9),'#caff38','#327e0d',22);
     if(index===92)pose(0,0,-v,()=>arc(0,-4,r*.51*f,0,5.31,'#d2ff44',4));
     let q=e(.22,.67);if(assets?.[1]?.naturalWidth)face(1,0,8-13*q,q*.82,.12*(1-q),H);
     else pose(0,1,0,()=>{
      path('M-8-21Q-42-15-42-56Q-28-32-12-39L0-31 14-40Q32-34 42-56Q42-18 15-14L12 15 1 28-16 13Z',vert(-44,22,'#93f53c','#213b22','#45553a'),H);
      both(d=>line(H,3,d*5,-7,d*16,-13))
     },q*.8);
     specks(0,3,t(.5,.96),99,66,H,24,56);break
    }
    case 93:{
     bolt(32,-147,0,-7,B,6*gate(0,.09,.18,.34),2,14);
     crackle(t(.08,.51),0,-7,102,A,'#103079');
     face(0,0,0,e(.18,.38)*.91,0,B);
     const k=e(.48,.78);
     if(k)pose(176*k,-11*sin(PI*k),k*7+.3,()=>{
      rect(-4,-38,8,105,vert(-38,55,'#7c4825','#4b251f','#d79857'),D);
      rect(-40,-46,80,37,vert(-42,-8,W,'#82a4c3','#25375a'),D,3);
      both(d=>rect(d*37-6,-50,12,46,brass(-44,45),D));
      frozen(0,-28,.49,0)
     },.92*k);
     if(k&&k<1)bolt(0,0,k*176,0,B,3);break
    }
    case 94:{
     storm(t(.03,.33),3,'#418ef0',true);
     face(0,0,6,.81*(1-e(.29,.78)),e(.24,.78)*1.6,B);
     for(let j=0;j<4;j++)hit((j-1.5)*82,-35,t(.10,.33),25);
     comet(t(.28,.59),0,10,0,102,Y,24);
     crackle(t(.52,.95),0,46,78,B,'#2c5f9b');
     break
    }
    case 95:{
     let k=e(.05,.52);
     crackle(t(0,.58),0,103-104*k,76,B,'#176ca8');
     face(1,0,16,.89,0,B);mist(0,13,75,73,t(.32,.92),'#a7edff','#2257ab');break
    }
    case 96:{
     const f=e(.02,.33),q=e(.31,.62);
     pose(0,0,-.46,()=>{
      for(let i=0;i<13;i++){
       let x=-256+41*i,k=clamp(f*2-i/15);
       if(abs(x*.43)<126)wash(x,sin(i*.6)*18,94,50,'#41475e',.6*k*(1-q))
      }
      for(let i=0;i<18;i++){let x=273-531*((u*2+rand(i))%1),y=(rand(i+40)-.5)*75;
       if(abs(x*.43-y)<136)ribbon(x+40,y,x-16,y,0,Y,1.35*(1-q))}
     });
     comet(t(.0,.32),55,-136,-202,42,Y,20);
     ribbon(-249,73,0,0,12,'#65718e',30*q);
     for(let i=0;i<9;i++){let a=(i-4)*.143,k=t(.427,.79);ribbon(0,0,(121+rand(i)*52)*k*cos(a),k*138*sin(a),0,Y,9*sin(PI*k))}
     face(0,0,1,e(.54,.79)*.82,.06,B);break
    }
    case 97:{
     const k=e(.02,.42),a=k*3.6-3.6;
     const trace=q=>[-273*(1-q),98*cos(q*PI*1.56)];
     for(let j=0;j<24;j++){
      const q=k-j*.026;if(q<0)break;
      let [x,y]=trace(q);wash(x,y,62,51,j%3?'#cc842a':'#248ceb',.64*(1-j/24)*(1-e(.32,.60)))
     }
     let [x,y]=trace(k);face(0,x,y,1.15-.32*k,a,B);
     ember(0,7,t(.26,.57),66,Y,'#cd7020');
     const q=e(.45,.84);if(q){crackle(t(.43,.92),144,-27,80,B,'#1858a8');
      pose(144,-24,-.14*(1-q),()=>{
       rect(-42,-26,84,59,vert(-25,34,'#813f2c','#d68739','#542a28'),D,3,11);
       line(Y,5,-41,-5,41,-5);both(d=>rect(d*30-4,-25,8,58,brass(-36,39),D));
       rect(-10,-9,20,17,brass(-10,9),D);oval(0,-1,3,4,D)
      },.87*q)}
     break
    }
    case 98:{
     const k=e(.07,.32),w=e(.31,.43);
     both(d=>fade(1-e(.51,.91),()=>pose(0,0,d*.84,()=>{
      path('M-7 105L-4-112 5-93 12 116Z',vert(-112,105,'#7d080b','#e22212','#670809'))
     },.73+1.2*w,k)));
     mist(0,0,83,66,t(.06,.51),'#392231','#131322');
     ember(0,0,t(.37,.9),82,W,'#ed8930');break
    }
    case 99:{
     const k=e(.10,.78);
     pose(0,69-143*sin(u*PI),1.5*u,()=>{
      oval(0,4,43,43,'#794016',D);oval(0,0,43,43,brass(-40,42),'#ffe189',2);
      oval(0,0,31,31,'#db9420','#fff8b6',3);
      path('M13-21L0-23Q-31-15-15 7Q-5 21 9 10Q22 2 7-7L-4-3Q8-1-4 4C-20-8 0-14 11-12Z',W,'#bb6c19',2)
     },.13+.87*abs(cos(v*1.44)),1);
     specks(0,20,k,83,78,Y,19,36);break
    }

    case 100:{
     for(let j=0;j<10;j++){const q=clamp((u-.024*j)/.50),x=(j-4.5)*48;
      arrow(q,x*.09,91,x,-67-22*cos(j*.9),true);specks(x,-71,clamp((u-.45-.024*j)*3),43,26,Y,9)}
     break
    }
    case 101:{
     const k=e(.02,.23);
     comet(t(0,.24),291,-73,0,-10,Y,21);
     for(let j=0;j<14;j++){let q=clamp(k*1.8-j*.07);
      wash(225*(1-q),-19-58*(1-q)**2,43,24,'#dc8321',.19*(1-e(.18,.48)))}
     ember(0,-10,t(.06,.63),90,Y,'#af6119');face(0,0,-6,e(.22,.58)*.92,.06,Y);
     for(let j=0;j<4;j++){let q=e(.45+j*.06,.82+j*.04);
      fade(q,()=>card(j+1,(j-1.5)*62*q,118-41*q,.63,(j-1.5)*.15,Y))}
     mist(0,94,132,38,t(.43,.96),Y,'#cf7531',21);break
    }
    case 102:case 103:{
     const q=e(.04,.43),multi=index===103;
     for(let j=-1;j<=1;j++){
      const x=j*103*q;
      mist(x,-8,44,56,t(.03,.83),W,Y,8);
      if(multi){wash(x,-8,80,84,'#fffbb9',gate(.03,.28,.53,.74));
       oval(x,-8,37*q,46*q,rad(x,-11,56,W,'#fff6c6','#ffb743'),Y)}
      else pose(x,-5,0,()=>{
       path('M-25-27Q-18-56 0-50Q27-48 27-21L18 6 0 20-19 8Z',chrome(-24,24),D);
       path('M-23-19L0-13 24-19 18-3 1 1-21-6Z',D);line(Y,5,0,-49,0,17);
       path('M-33 6Q0 22 33 6L28 29 0 48-29 25Z',vert(4,43,'#3663aa','#244176'),Y,4)
      },q*.91);
      if(assets?.[1]?.naturalWidth)face(1,x,-7,.86*e(.4,.69),0,Y)
     }
     if(!multi)sword(-184,17,.18,.69*e(.57,.81),Y);
     else arc(0,0,142*q,v,4.4,Y,2);break
    }
    case 104:{
     const f=e(0,.55);
     for(let j=0;j<20;j++){
      let q=clamp(1.6*u-rand(j)*.36),x=-270+520*q,y=78-165*q+sin(j*2.43)*43;
      wash(x,y,129,71,j%2?'#c07925':'#b87936',.68*sin(q*PI));
      if(j<12)ribbon(-302,78+j*6,x,y,-35,Y,2.6*sin(q*PI))
     }
     specks(0,0,t(.08,.99),364,134,Y,92);
     if(f)fade(sin(u*PI),()=>pose(0,0,-v,()=>{
      arc(0,0,64,.3,-5.51,Y,4);path('M50 60L45 23 78 38Z',Y);line(Y,3,-33,18,0,0,0,-46)
     },f));break
    }
    case 105:{
     const q=t(.06,.68),f=e(.28,.57),r=94*gate(.01,.19,.46,.69);
     if(r)oval(0,-10,r,r,rad(-19,-24,r,B,'#3ce5ff','#1461bb','#17223d'),B,3);
     crackle(q,0,-10,111,'#3dd9ff','#07489e');
     for(let j=0;j<9;j++){let a=j*T/9+q*.67;
      bolt(0,-9,cos(a)*276,sin(a)*141,'#4685ff',sin(PI*q)*(j%3+2),j)}
     face(0,0,-14,f*1.04,.13*(1-f),'#88eaff');
     comet(t(.48,.73),0,2,0,107,'#0589ff',31);
     mist(0,75,89,50,t(.52,.94),'#42dbff','#082580',18);
     break
    }
    case 106:{
     let k=e(.04,.48),q=e(.44,.91);
     for(let j=0;j<7;j++)ribbon(-274,89+j*7,0,-13+j*5,cos(j*1.61)*91,B,9*sin(k*PI));
     face(0,-235*(1-k),102*(1-k)-9,1.24-.47*k,.41*(1-k),B);
     tunnel(0,0,113*q,t(.33,.99),'#71ffff','#0947b7');
     crackle(t(.34,.99),0,0,108,'#59faff','#0c4788');break
    }
    case 107:{
     crackle(t(.01,.46),0,3,72,'#dceffe','#5491cf');
     mist(0,0,79,75,t(.05,.42),W,'#ffbd58');face(0,0,0,.74,0,B);
     for(let j=0;j<4;j++){
      let x=(j-1.5)*90,a=e(.29,.51),b=e(.55+j*.069,.77+j*.069);
      fade(a*(1-b),()=>card(1,x*a+(234-x)*b,-37*sin(PI*b),1.10-.46*b,.62*b,B))
     }break
    }
    case 108:{
     const k=e(.01,.39),p=e(.33,.71);
     for(let j=0;j<4;j++)fade(1-p,()=>pose(0,0,j*PI*.5+v*1.7,()=>{
       path('M-288-6C-70-125-127 90 0 0Q-39 76-109 30Q-189-51-288-6Z',vert(-56,54,'#42b7ff00','#01dfa0','#4ecbff','#06418100'));
       path('M-260-16Q-177-54-109 9Q-49 68 0 0',null,'#99ffc4',4)
     },k*(1-.62*p)*(.5+.5*abs(cos(j*PI*.5+v*1.7))),.75*k));
     tunnel(0,0,130*gate(.14,.35,.49,.88),t(.14,.90),'#61ffd0','#107e5c');
     mist(0,4,112,103,t(.31,.92),'#4eeeba','#09675b');
     face(0,0,0,.93*p,0,'#8effcd');break
    }
    case 109:{
     both(d=>pose(d*129,0,0,()=>swarm(t(.04,.91),2,'#c5ff2f','#207665',43)));
     break
    }
    case 110:{
     const rotor=k=>[-265+265*min(1,k*2.6)+181*sin(k*PI*2.3)*sin(k*PI),25-83*sin(k*PI*2.75-2.1)*sin(k*PI)-20*k];
     const k=t(.01,.49),[x,y]=rotor(k);
     for(let i=0;i<20;i++){
      let q=k-i*.043;if(q<=0)break;
      const [a,b]=rotor(q);
      wash(a,b,36+i*.76,38,i<4?'#92e8ff':'#1c2029',(1-i/24)*.75*(1-e(.48,.80)));
      if(i%4===0)gear(a,b+sin(q*68)*18,.19,v*3)
     }
     pose(x,y,-k*6.27,()=>{
      line(Y,6,0,-52,0,-29);
      oval(0,31,28,13,brass(-28,29),D);
      path('M-29-21Q-42 4-29 31Q0 44 29 31Q41 1 28-21Z',hor(-39,38,'#3e91c4','#6be6ff','#c0ffff','#4ad2e8','#177ab5'),W,2);
      path('M-30-20Q-22-48 9-36Q26-33 30-20Z',brass(-30,30),D);
      bolt(-26,-19,16,30,B,1.6,7,8);
      pose(0,-53,0,()=>{
       oval(0,0,58,11,null,'#fffde557',2);
       pose(0,0,v*14,()=>{both(d=>oval(d*29,0,31,8,vert(-7,8,W,'#77889b','#bdc4c2'),W,.9))},1,1)
      },1,.24);
      oval(0,-53,7,6,Y,D)
     },(1.27-.68*k)*(1-e(.451,.518)));
     ember(0,0,t(.43,.67),63,'#e7ffff','#ff602a');
     face(0,0,0,.8*e(.47,.71),0,B);crackle(t(.47,.95),0,1,68,B,'#208a99');break
    }
    case 111:{
     const k=e(.10,.54);
     crackle(t(.02,.64),0,-4,88,B,'#2759a5');
     for(let j=0;j<3;j++){
      let a=v*1.3+j*T/3;
      bolt(0,0,91*cos(a),79*sin(a),B,1.85*gate(.03,.15,.46,.80),j)
     }
     face(0,0,-9+10*k,.89*k,.19*(k-1),B);
     mist(0,0,80,80,t(.38,.84),'#c6feff','#4b92de');break
    }
    case 112:{
     face(0,0,0,.85*(1-e(.05,.34)),u,B);
     mist(0,-3,54,63,t(.03,.56),'#ffa1c7','#ac4951',13);
     swarm(t(.23,.91),6,'#ccecff','#4460ba',43);break
    }
    case 113:{
     const q=e(.09,.67);
     for(let j=0;j<5;j++){
      let k=t(.03+j*.059,.39+j*.062),x=(k-.5)*326,y=133-131*sin(k*PI);
      if(k&&k<1){flame(x,y,sin(k*PI)*1.67,k*3.8);ribbon(-193,122,x,y,-67,F,13)}
     }
     face(0,0,4,.94*q,0,Y);ember(0,4,t(.31,.91),81,Y,'#d9320a');
     for(let j=0;j<9;j++){const a=j*T/9;flame(54*cos(a),46*sin(a),sin(q*PI),a+PI/2)}
     break
    }
    case 114:{
     both(d=>{const z=d*53;ember(0,z,t(.01,.46),45,Y,'#ed4f0b');flame(0,z,gate(.01,.14,.34,.54)*1.41,.14*d)});
     pose(0,12-e(.42,.63)*82,v*.19,()=>sword(0,3,1.10,1,F),gate(.32,.49,.62,.77));
     hit(0,-52,t(.5,.85),41);mist(0,-40,83,53,t(.6,.98),'#f9ca83','#ae6a3d');break
    }
    case 115:{
     const k=e(.03,.34);
     fade(gate(.02,.17,.38,.58),()=>{
      for(let i=0;i<4;i++)ribbon(-136+i*17,-144,36+16*i,78,26,'#abbfea',10+i*2)
     });
     tunnel(0,9,84*k,t(.03,.6),'#6c83bd','#151b3c');
     face(0,0,8,.85*k,0,'#5775b9');
     for(let j=0;j<3;j++){
      const f=e(.35,.50),p=e(.61+j*.066,.84+j*.054);
      fade(f*(1-p),()=>card(j+1,(j-1)*96*f-194*p,-42*sin(p*PI),1.07-.51*p,-1.33*p,['#dd3b20','#82b5ee','#6eb343'][j]))
     }break
    }
    case 116:case 117:case 118:{
     const j=index-116,c=['#ff4531','#5bfc8d',B][j],d=['#690e0c','#084728','#4778af'][j];
     const k=e(.02,.23);
     fade(1-e(.29,.55),()=>pose(89+115*(1-k),-28-57*(1-k),.53*(1-k),()=>{
      card(0,0,0,1,0,c);
      fade(e(.24,.44),()=>rect(-41,-56,82,112,d,c,3,7))
     }));
     mist(86,-30,59,78,t(.31,.78),c,d,22);
     if(j===0){
      comet(t(.33,.71),-64,-89,-64,84,c,19);ember(-64,73,t(.58,.97),57,c,d)
     }else if(j===1){
      for(let i=0;i<6;i++){let f=gate(.45,.65,.75,.99);frozen(-73+57*cos(i),63+34*sin(i),.28*f,v*i,c)}
      if(assets?.[1]?.naturalWidth)face(1,-73,39,e(.62,.87)*.75,.04,c);
      else mist(-69,43,56,57,t(.5,.96),H,d)
     }else{
      crackle(t(.34,.86),-65,-53,68,W,d);
      for(let j=0;j<7;j++)frozen(-64+53*cos(j*.9),-52+54*sin(j*.9),.44*gate(.33,.49,.65,.89),j*.9-PI/2)
     }break
    }
    case 119:{
     both(d=>pose(54*d*e(.04,.48),27*(1-e(.05,.29)),d*.21*(1-e(.05,.29)),()=>{
      if(assets?.[1]?.naturalWidth)face(1,0,0,.91,0,'#daa067');
      else {rect(-32,-18,64,41,chrome(-33,33),D,2);
       for(let j=0;j<3;j++)rect(-29,-15+j*12,58,9,vert(-15,19,'#ad673b','#704031'),D);
       both(a=>gear(a*20,24,.38,v));rect(-36,-22,72,8,brass(-36,36),D)}
     },e(.02,.28)));
     mist(0,12,94,37,t(.12,.58),W,'#d8a267');break
    }
    case 120:{
     const f=e(.02,.25),q=e(.22,.52);
     const X=-271+361*f-90*q-96*sin(PI*q),Z=-24-39*sin(PI*f)+41*q;
     if(f<1)for(let i=0;i<4;i++)ribbon(-357,21*i-53,X,Z,41*(i-2),H,13-i*1.65);
     mist(X,Z,47,45,t(.08,.54),'#77d627','#165b18',10);
     face(0,X,Z,.85*e(.03,.10),.32*sin(v*2)*(1-q),'#85f142');
     for(let j=0;j<7;j++){
      let a=.18+.078*j,k=t(a,a+.131),x=j<3?(j%2?-267:273):(j-4.5)*82,y=j<3?122:-126;
      comet(k,X,Z,x,y,'#91ff38',11);specks(x,y,t(a+.1,a+.31),54,36,'#91fa3a',12,18)
     }break
    }
    case 121:{
     const k=e(.02,.32),f=1-e(.39,.61);
     for(let j=0;j<7;j++){
      let a=j*T/7+u*2;ribbon(297*cos(a),118*sin(a),0,6,43,B,sin(PI*k)*16)
     }
     // An angular spectral wolf coalesces from the streams.
     fade(f,()=>pose(0,0,0,()=>{
      both(d=>pose(0,0,0,()=>{
       path('M0-47Q22-36 54-83Q61-43 51-26L72-7 57-7 80 19 59 15 65 32 44 29 46 48 21 51 2 69-8 53-5-40Z',vert(-78,67,'#4c7cd8','#378ae5','#153b94','#5eb3ed'),'#86dfff',1.3);
       path('M44-60L40-33 24-28Z',B);
       path('M3-9Q16-21 43-21L22-5 11-3Z','#b4fbff',B,2);
       path('M44 2L25 15 46 10 23 25 32 26 6 52 9 25Z','#76e3f5aa');
       path('M2 16L13 13 11 45Z',W)
      },d,1));
      path('M-14 2L0-2 14 2 0 15Z','#1b306d',B)
     },1.08*k));
     mist(0,-7,83,73,t(.39,.78),'#b3e7ff','#4671da');
     face(0,0,0,.83*e(.46,.77),0,B);break
    }
    case 122:{
     let k=e(.11,.72);
     pose(142-142*k,-52+63*k,.37*(1-k),()=>{
      card(k<.55?0:1,0,0,1.4,0,B,.07+.93*abs(cos(k*PI)));
      mist(0,-5,61,90,t(.29,.85),B,'#216387')
     });break
    }
    case 123:{
     const k=e(.04,.24),q=e(.44,.74);
     for(let j=0;j<7;j++)ribbon(-355,-91+25*j,-310+628*k,19,-79+22*j,j%2?'#ff5949':Y,18*sin(k*PI));
     for(let j=0;j<11;j++)flame(173*cos(5*j+v),77*sin(5*j+v),gate(.12,.19,.31,.47)*1.48,1.4+j*.33);
     mist(0,0,177,81,t(.11,.57),'#ff7941','#a41023',23);
     tunnel(0,2,110*gate(.19,.33,.43,.72),t(.18,.76),'#ffd663','#cf2327');
     face(0,-49*q,10,e(.3,.56)*.94,0,'#f99467');
     if(q)pose(58,6,0,()=>{
      if(assets?.[1]?.naturalWidth)face(1,0,0,.84,0,Y);
      else {oval(0,-8,24,35,rad(-9,-17,50,W,'#ff7851','#6d2025'),Y);
       for(let j=0;j<7;j++)arc(0,21,24+j*2,-.41+j*.05,4.37,j%2?'#73331e':'#d19543',4)}
     },q);
     ember(49,0,t(.48,.93),58,Y,'#ec3542');break
    }
    case 124:marin();break;
    case 125:{
     comet(t(.02,.28),-148,117,155,-57,'#ff9454',22);
     mist(131,-29,76,48,t(.06,.37),'#f2847e','#9b2571');
     for(let j=0;j<3;j++)toss(1+j,t(.09+j*.27,.47+j*.26),218,-21,-22+63*j,84,56,'#eb9d7a',1.10);break
    }
    case 126:{
     const k=gate(.02,.22,.46,.69);
     if(k){bolt(-5,107,0,-73,B,k*5,0,17);
      for(let j=0;j<5;j++)ribbon(11*j-22,106,0,-70,25*sin(v+j),B,4*k)}
     for(let j=0;j<9;j++)frozen(61*cos(j*2.11),-61+51*sin(j*2.11),.38*gate(.10,.26,.48,.76),2*j,B);
     mist(0,-54,69,58,t(.18,.78),B,'#3d91e6',15);hit(0,-55,t(.53,.95),28);break
    }
    case 127:{
     const k=t(.05,.51),q=e(.54,.79);
     face(0,22*sin(k*PI),-56*sin(k*PI),.96*e(.07,.31),.2*sin(k*T),'#83daf5');
     mist(0,14,73,51,k,'#b9ff78','#3ca3df',22);
     both(d=>{
      ember(92*d,3,t(.49,.84),44,W,'#ffcb68');
      if(q)pose(92*d*q,0,.07*d,()=>{
       if(assets?.[d<0?1:2]?.naturalWidth)card(d<0?1:2,0,0,.76);
       else {rect(-33,-44,66,88,vert(-46,40,'#ebb4ba','#7856a0','#34265c'),Y,3,12);
        path('M-24 22L-15-9 0-34 16-13 24 22Z','#5a3d65',Y);line(Y,3,-26,24,26,24)}
      },q)
     });break
    }

    case 128:{
     let k=e(.05,.51);
     face(0,0,-63+74*k,.88+.19*sin(PI*k),-.14*(1-k),Y);
     for(let j=0;j<2;j++){
      const f=t(.1+j*.15,.75+j*.2);
      pose(0,7,0,()=>{arc(0,0,41+f*31,v,5.8,'#ffdf7d8a',2.8*sin(PI*f))},.91,1.10)
     }
     mist(0,4,62,79,t(.25,.92),W,'#ffd055',13);
     break
    }
    case 129:{
     for(let j=0;j<10;j++){
      const k=.013+.063*j,f=t(k,k+.14);
      comet(f,-28,90,-18,-103,'#ffd65b',20);
      ember(-17,-85,t(k+.089,k+.197),39,'#ffee6f','#ffc44b')
     }
     const f=e(.68,.91);
     if(f){face(1,40,28,f*.88,0,'#ef6b34');ember(41,28,t(.66,.99),69,'#ffb741','#e13017')}
     break
    }
    case 130:parachute(u,0,1,0);break;
    case 131:{
     const q=gate(.02,.24,.51,.97);
     specks(-12,38,t(.02,.57),118,90,'#fffce4',22,-43);
     fade(q,()=>pose(0,0,.1,()=>{
      both(d=>pose(0,0,0,()=>{
       path('M0 54L-15 27Q-57 18-33-8L-21 1Q-14-12-31-29L-10-40Q-34-64-77-70Q-49-61-54-33L-68-42Q-71-11-50 7Q-65 29-28 37Z',hor(-64,0,'#1b6614','#afff36','#3fd129','#025711'),'#152b1a');
       path('M-24-13L-45-19-24 3Z',W)
      },d,1));mist(0,5,78,74,t(.02,.68),'#66ff4e','#239c2a',12)
     },.94+q*.17));break
    }
    case 132:{
     parachute(clamp(u*1.88),-84,.79,1);
     parachute(clamp((u-.39)*1.67),66,.76,1);break
    }
    case 133:{
     const f=gate(.012,.18,.71,.93),q=e(.32,.67),r=98*f;
     mist(0,0,149,107,t(.02,.97),'#af39ff','#5a07bb',24);
     pose(0,0,sin(v)*.22,()=>{
      oval(0,0,101,101,rad(-4,-4,102,'#0b092d','#1b0258','#2e10ab','#a519f1'),'#ff83ff',3.8);
      for(let j=0;j<69;j++){
       let a=T*rand(j)+v*.10,rr=sqrt(rand(j+102))*96,L=rand(j+61)**8*2.1+.46;
       oval(rr*cos(a),rr*sin(a),L,L,j%3?'#9782ff':'#ffe2ff')
      }
      fade(q,()=>face(0,0,0,1.29,.14,'#fa72ff'));
      wash(0,0,97,114,'#e459ff',sin(PI*q)*.78);
      pose(43,-70,.69,()=>{oval(0,0,25,7,'#ffffff98');oval(4,-1,16,4,W)});
      arc(0,0,95,2.79,1.05,'#d889ff',2)
     },f);
     if(r)pose(0,0,-.27,()=>{
      arc(0,0,143,v,.82,'#ea9dff',17);
      arc(0,0,149,v+PI,1.2,'#cc31f6',12)
     },f,.32*f);
     if(u>.53)both(d=>{
      const q=t(.54,.92);wash(59*d,55,45,54,'#d835ff',sin(q*PI));arc(58*d,55,20*q,v,5,'#f17bff',3)
     });break
    }
    case 134:{
     const k=e(.19,.74);
     both(d=>{
      pose(d*62,10,d*.11,()=>{
       card(k>.5?1:0,0,0,1.33,0,k>.5?B:'#bf4bf8',.04+.96*abs(cos(k*PI)));
       mist(-3,6,68,70,t(.05,.95),'#e14aff','#7211cd',16)
      })
     });break
    }
    case 135:{
     const f=e(.01,.32),q=e(.41,.69);
     face(0,74-74*f,22*(1-f),.83*f,0,Y);
     if(q)both(d=>pose(d*64*q,59-53*q,d*.085,()=>{
      card(1,0,0,1.18,0,B);
      fade(1-e(.58,.95),()=>rect(-47,-69,94,138,'#4fbdff6a',B,2,6));
      specks(-37,-51,t(.53,.93),47,42,B)
     },q));break
    }
    case 136:{
     const q=e(.11,.59);
     for(let j=0;j<3;j++){
      const a=v*1.6+j*T/3;
      ribbon(0,-94,0,-85+190*q,58*sin(a),'#8326b7',14*sin(PI*t(.01,.74)));
      flame(31*cos(a),-85+190*q,.82*sin(q*PI),PI,'#c934a8','#711282')
     }
     mist(0,59,58,56,t(.39,.92),'#af55fa','#510f78',15);break
    }
    case 137:{
     face(0,0,54-13*e(.1,.28),.81,0,Y);
     mist(0,16,125,93,t(.02,.41),'#eed8ff','#9041d9',22);
     for(let j=0;j<6;j++){
      const x=(j-2.5)*76,k=t(.03,.18);if(k>0&&k<1)ribbon(0,36,x*k,-64*k,0,'#e3b2ff',19);
      hit(x,-54,t(.10,.69),29);specks(x,-45,t(.41,.93),49,52,Y,15,47)
     }break
    }
    case 138:{
     const q=e(.05,.48);
     face(0,0,-48+62*q,1.18-q*.34,0,B);
     mist(0,0,58,61,t(.12,.62),'#c7eeff','#3e6aeb',14);
     mist(0,10,62,61,t(.32,.89),'#fee6b1','#c88e4a',12);
     break
    }
    case 139:{
     const q=e(.17,.52);
     face(0,0,0,.92*(1-q),.5*q,Y);
     hit(0,0,t(.015,.41),38);mist(0,7,53,56,t(.39,.92),'#ffbad0','#bc4958');
     for(let j=0;j<8;j++)frozen(65*q*cos(j*.79),59*q*sin(j*.79),.25*sin(q*PI),j,'#ffb695');
     break
    }
    case 140:{
     const k=e(.02,.42),q=e(.27,.49);
     both(d=>ribbon(-95+22*d,143,-73+31*d,-47,5,B,15*sin(k*PI)));
     face(0,-75* (1-q),85-132*k+57*q,1.15-.28*q,.35*(1-q),B);
     const swing=e(.024,.36),a=-.44+3.44*swing;
     const sx=-67-104*sin(a),sy=8-68*cos(a);
     if(swing<1)pose(sx,sy,.87-4*swing,()=>{
      path('M-11 6L-15-48-29-74-13-65 0-88 15-66 29-75 13-48 11 6Z',brass(-29,29),Y,2);
      path('M0-84L0-1-9-11-6-62Z',W);
      rect(-4,0,8,35,brass(-4,4),D);line(Y,6,-19,0,19,0)
     },.9);
     if(swing>.16&&swing<1)arc(-67,7,104,-1.64,-3.16*swing,'#ffe368b2',12);
     crackle(t(.31,.75),-5,0,92,A,'#124678');comet(t(.43,.83),0,19,-147,88,A,20);break
    }
    case 141:{
     const k=e(.00,.58);
     sword(-67,13,-.76,.82,B);crackle(t(.02,.68),-57,0,56,B,'#237695');
     pose(0,0,0,()=>arc(-26,14,111,-2.61,2.78*k,'#b0e7ff',sin(PI*k)*10+.1),1,.86);break
    }
    case 142:{
     let k=e(.04,.27),l=e(.24,.51),f=gate(.07,.16,.28,.48),X=261*e(.34,.53);
     for(let i=0;i<4;i++)ribbon(67*cos(v+i),-145,37,41,cos(v+i)*117,Y,f*38);
     wash(32,-38,79,129,'#ffbd00',f);face(0,34,28,.88*k,0,Y);
     fade(gate(.34,.45,.67,.86),()=>{
      rect(-X,-25,X*2,29,vert(-25,4,'#ffbc1c','#fff598','#ffb02a'),Y);
      rect(-X,-22,X*2,4,W);
      for(let i=0;i<9;i++){
       let x=(i-4)*X/4.5;
       pose(x,-11,0,()=>path('M-24-10L0-16 23-10 22 6 0 23-22 5Z',vert(-16,23,'#fffb9084','#f7b01789'),W),l)
      }
     });specks(0,-19,t(.55,.94),297,47,Y,51,15);break
    }
    case 143:{
     const q=e(.022,.33),k=e(.37,.75);
     both(d=>pose(0,0,0,()=>{
      for(let i=0;i<5;i++)pose(0,i*5,-.06*i,()=>path('M0 0Q65-59 179-18Q155 17 79 23L22 13Z',hor(0,182,'#fffcb3','#ffb313','#ffc33249'),Y,1.6),1-i*.067,.83)
     },d*q*(1-k),.79));
     pose(0,0,0,()=>path('M0-54L38-37Q51 29 0 58Q-48 31-37-37Z',vert(-56,58,'#ffffe0','#ffdb4982','#99601771'),Y,4),gate(.11,.38,.68,.99));
     break
    }
    case 144:{
     const k=e(.12,.44);
     for(let i=0;i<4;i++){
      let a=-v*1.68+T*i/4,l=gate(.01,.20,.34,.51);
      bolt(277*cos(a),116*sin(a),201*cos(a+1.27),94*sin(a+1.27),'#1c6eef',l*2.8,i,16)
     }
     const f=gate(.27,.38,.52,.77);
     if(f){ribbon(253,-153,0,0,19,'#458bff',44*f);bolt(232,-149,0,0,B,6*f,6,17);
      bolt(222,-145,32,35,'#2971ff',4*f,5)}
     face(0,0,2,k*.93,0,B);
     crackle(t(.32,.82),0,7,65,'#b4eaff','#2b73db');break
    }
    case 145:{
     for(let j=0;j<3;j++){
      const f=t(.01+j*.286,.42+j*.28);toss(j+1,f,183,-33,-62,98,53,B,1.25);
      if(f&&f<1)bolt(162,-87,67,-50,B,1.6*sin(PI*f),j)
     }break
    }
    case 146:{
     let f=e(.04,.38);
     face(0,0,0,f*.87,0,H);
     mist(0,0,70,67,t(.05,.61),'#a0ff47','#2d7b21',17);
     for(let i=0;i<11;i++){
      let q=t(.23,.71),x=100*q*cos(i*.56),y=70*q*sin(i*.56);
      pose(x,y,v+i,()=>path('M0-15Q20 2 0 15Q-13 0 0-15Z',hor(-9,8,'#3e9322','#dbf956','#568914'),'#397725'),sin(q*PI))
     }
     both(d=>pose(108*d,5,0,()=>swarm(t(.49,.99),1,H,'#3e8a25',44)));break
    }
    case 147:case 148:{
     const k=t(.00,.64);
     if(index===147)swarm(k,2,'#b4fa15','#5e9a1f',56);
     else {
      mist(0,0,65,73,k,'#d2ff4d','#52900b');face(0,0,0,e(.17,.7)*.96,0,H);
      both(d=>ribbon(74*d,3,2,-39*e(.14,.51),d*33,H,sin(PI*k)*17))
     }break
    }
    case 149:{
     crackle(t(.01,.46),-64,48,52,B,'#2f64af');
     toss(1,t(.22,.99),174,-12,-51,92,57,'#e7c65f',1.26);break
    }
    case 150:{
     const k=e(.01,.29),q=e(.68,.89);
     for(let i=0;i<3;i++)fade((i===1?1:1-q)*k,()=>{
      card(i+1,(i-1)*114*k,53-54*k+92*q,1.23-.65*q,.06*(i-1),B);
      if(i===1&&q<1)bolt(0,-139,0,-67,B,2.2*gate(.43,.62,.65,.80),3)
     });break
    }
    case 151:{
     storm(t(.02,.66),4,'#7978ff',false);
     for(let j=0;j<4;j++){let x=(j-1.5)*104;
      hit(x,-51,t(.46,.93),31);
      specks(x,-49,t(.5,.95),43,55,Y,11)}
     break
    }
    case 152:{
     const k=e(.08,.49);
     for(let j=0;j<5;j++){
      const x=(j-2)*92;
      pose(x,-74+87*k,.05*(j-2),()=>{
       oval(0,0,35,44,rad(-5,-5,46,'#f87946','#b1261a','#412319'),H,3);
       both(d=>pose(0,0,0,()=>path('M3-12L10-33 12-19 31-35 25-9 7 7Z',brass(5,28),Y),d,1));
       sword(0,16,.63,.38,Y)
      },.14+k*.78,.89);
      if(assets?.[1]?.naturalWidth)face(1,x,-74+87*k,.91*k,0,H);
      mist(x,22,48,37,t(.23,.82),H,'#7da711',7)
     }break
    }

    case 153:case 154:case 155:case 166:{
     const q=e(.00,.33),x=index===155?0:-57,y=38,iron=index===166;
     pose(x,y,0,()=>{
      path('M-41-30L0-44 41-30 34 18 0 48-34 18Z',chrome(-41,41),D,2.8);
      path('M-32-26L0-35 32-26 26 14 0 38-26 14Z',vert(-32,42,'#344153',iron?'#9377c1':'#9e8668','#44303a'),Y,1.8);
      path('M0-34L32-25 26 14 0 38Z','#27222973');
      for(let j=0;j<6;j++)oval(29*cos(j*T/6),22*sin(j*T/6)-6,2,2,W,D,1)
     },q*(1-.24*e(.5,.84)));
     if(index===155){
      comet(t(.03,.33),-116,81,0,-48,B,24);hit(0,-48,t(.31,.86),36)
     }else if(iron){
      mist(x,y,51,47,t(.35,.9),'#ef61e0','#7305a6');frozen(x,y,e(.45,.85),v,'#fa76ff')
     }else{
      if(index===153)sword(x-40,20,-.41,e(.21,.50)*.66,Y);
      specks(x,y,t(.23,.74),78,54,Y);
      toss(1,t(index===153?.44:.32,.97),203,0,49,98,82,'#daae83',1.16)
     }
     break
    }
    case 156:{
     const q=e(.31,.55);face(0,0,-53+65*e(.03,.20),.84,0,Y);
     both(d=>pose(d*97*q,8+21*sin(q*PI),d*.28*(1-q),()=>{
      oval(0,0,37,44,vert(-44,44,'#55c3ee','#b4f1fd','#719e24'),Y,3);
      both(z=>pose(0,0,0,()=>{
       path('M8-22Q30-27 27-39Q40-19 20-15L35-6 10 4Z',vert(-36,-4,W,'#b48458','#783b2b'),D)
      },z,1));
      path('M-19-16Q0-28 19-18L23 11 18 29-19 30-25 6Z','#f5eddf',D,2);
      path('M-19-16Q-2-16 0 7L-20 14-23-1Z','#54322b');
      both(z=>oval(z*11,-4,3,4,D,W,1));
      oval(0,20,25,14,'#edac92',D);both(z=>oval(z*11,16,3,4,'#613131'));
      if(assets?.[1]?.naturalWidth)face(1,0,0,.93,0,Y)
     },q));
     mist(0,12,113,57,t(.19,.74),'#fffebb','#ffaf37');break
    }
    case 157:{
     const k=gate(.015,.10,.30,.48),f=e(.26,.56);
     const colors=['#f55eee','#6154fe','#943cea','#51d4ff','#ffd465','#52e2fc','#fa57cc'];
     for(let i=0;i<7;i++){
      const x=(i-3)*16+14*cos(v*2+i);
      let c=colors[i];if(!k)continue;
      ribbon(x,-154,0,8,i%2?22:-21,c,29*k);
      bolt(x,-145,0,1,c,k*2,i+61,9)
     }
     crackle(t(.1,.73),0,4,98,B,'#4948ea');
     pose(0,3,v*2,()=>{
      colors.forEach((c,i)=>arc(0,0,69,i*T/7,.95,c,6))
     },gate(.26,.32,.52,.8));
     face(0,0,1,.86*f,-.61*(1-f),B);mist(0,0,62,64,t(.41,.94),B,'#676bd6');break
    }
    case 158:{
     const f=e(.03,.89);
     for(let i=0;i<3;i++){
      let x=107*(i-1)*f;
      ribbon(0,72,x,-73*f,45*sin(v+i),['#5470ff','#f8ad62','#c564fa'][i],18*sin(f*PI));
      mist(x,61-119*f,47,49,t(i*.041,.93),'#6dd8ff',i===1?'#b147d3':'#476ac8',9)
     }
     pose(0,37-87*f,.21*sin(v),()=>{
      path('M0 31Q-23 14-54 29L-60-28Q-26-43 0-24Q27-44 58-26L54 30Q21 13 0 31Z',hor(-57,57,'#dcae62','#fcf0ac','#9a6445','#f3da91','#b57c59'),'#5d342a',3);
      both(d=>{for(let j=0;j<4;j++)line('#965738',1.6,9*d,-12+j*8,24*d,-15+j*8,44*d,-12+j*8)})
     },sin(f*PI)*.74);break
    }
    case 159:{
     const f=e(.14,.64);
     crackle(t(.03,.66),0,15,66,'#987bff','#0e61bc');
     both(d=>pose(d*62*f,-43*f,0,()=>{
      oval(0,0,24,24,rad(-7,-11,36,W,'#b57ffa','#361893'),Y,2);
      path('M-8-9Q0-20 9-11Q15-4 6 1L1 6M1 12L1 13',null,W,4)
     },f));break
    }
    case 160:{
     const k=e(.01,.37),f=gate(.27,.40,.6,.74);
     tunnel(0,67,66*k,t(.01,.63),'#f6ceff','#9652d8',6);
     if(f)for(let i=-2;i<=2;i++){
      const c=[B,'#ef9fff',W,Y,'#e2acff'][i+2];
      ribbon(i*6,64,17*i,-123,19*sin(v*3+i),c,24*f);
      bolt(i*6,65,i*21,-127,c,3*f,44+i)
     }
     ember(0,-72,t(.41,.83),75,W,'#f8b5ff');
     for(let j=0;j<15;j++){
      let k=t(.51,.99);pose((rand(j)-.5)*387*k,-74+168*k*k,v+j*1.77,
       ()=>path('M-7-8L10-1 6 8-3 4Z',j%2?'#71523a':Y,D),sin(PI*k))
     }break
    }
    case 161:case 162:{
     const heal=index===162,k=e(.04,.70);
     const x=heal?81:-14;
     for(let j=0;j<9;j++){
      const a=j*T/9+v,q=t(j*.024,.66+j*.023);
      const X=(heal?0:65*cos(a))*q+x*(1-q),Z=heal?116*q-52:98-136*q;
      if(q>0&&q<1){
       ribbon(x,heal?-38:97,X,Z,46*sin(a),'#a1fb23',10*sin(PI*q));
       if(!heal)frozen(X,Z,.44*sin(q*PI),.39*cos(a),'#d6ff34')
      }
     }
     if(heal)mist(0,53,70,47,t(.35,.91),H,'#1e770a');
     else mist(0,0,69,76,t(.39,.95),'#e1ff5d','#289e20');
     if(heal)pose(0,53,0,()=>path('M-8-29H8V-9H27V9H8V28H-8V9H-27V-9H-8Z','#c1ff50',W,2),sin(PI*k));
     break
    }
    case 163:{
     hit(0,-53,t(.04,.45),34);crackle(t(.27,.61),0,69,46,B,'#468ad7');
     for(let j=0;j<11;j++){const a=T*j/11,k=t(.58,.97);frozen(83*cos(a)*k,57+58*sin(a)*k,.47*sin(PI*k),a+v,B)}
     ember(0,66,t(.43,.89),64,Y,'#bb7025');
     if(assets?.[18]?.naturalWidth)toss(18,t(.59,.98),0,75,-115,81,80,B,.81);break
    }
    case 164:{
     const q=e(.01,.38);
     face(0,-36,11-61*sin(q*PI),.91*q,0,B);
     mist(-37,4,56,78,t(.03,.54),Y,'#37a9ed');
     comet(t(.51,.77),-24,5,124,6,Y,27);
     mist(113,9,54,52,t(.55,.95),'#ffdb67','#3cd4ed');
     if(assets?.[1]?.naturalWidth)face(1,112,0,.83*e(.74,.91),0,Y);
     break
    }
    case 165:{
     let k=e(.05,.39),f=e(.41,.62);
     const y=43-118*sin(k*PI)-43*k;
     face(0,0,y,.74+.12*f,-.5*(1-k),B);
     for(let j=0;j<20;j++){
      let a=T*j/20,r=(61+46*rand(j))*k;
      let X=cos(a)*r,Z=sin(a)*r+(1-f)*12+f*27;
      pose(X,Z,a+v,()=>{
       path('M0-13Q-13 3-4 6Q6 12 7 2Z',rad(-1,2,10,W,B,'#1c92ce'),B,1);
       oval(-2,1,1.7,2.5,W)
      },sin(t(.17,.92)*PI)*(.39+.8*rand(j)))
     }
     mist(0,0,73,62,t(.25,.89),'#c2fffc','#328bbc',20);
     wash(0,0,88,80,'#fcffaa',.9*sin(f*PI));break
    }
    case 167:{
     const k=e(.28,.77);
     pose(0,0,.11*sin(u*17),()=>{
      path('M-32 30L-46 2-23-36 12-43 45-10 34 31 4 46Z',vert(-37,44,'#523554','#251928','#412528'),'#301a27');
      path('M-16-39L-6-22-14-3 8 19 17 37M8 18L27 3 37 8',null,F,4)
     },1-k);
     for(let j=0;j<9;j++)flame((j-4)*14,26+9*cos(j*4),(.8+.97*rand(j))*sin(PI*t(.05,.97)),.55*cos(j+v));
     face(0,0,-8,k*.91,0,F);
     ember(0,1,t(.14,.99),94,Y,'#ec4211');break
    }
    case 168:{
     const f=e(.02,.25),q=e(.20,.37),k=e(.51,.72);
     pose(-49,22-71*sin(f*PI),-.83+.88*f,()=>{
      path('M-49-19L-30-57 23-68 57-39 60 1 34 55-20 62-56 27Z',vert(-57,63,'#c753bb','#852778','#381567'),'#ef76bf',3);
      path('M-49-19L-30-57 23-68 15-30-24-7Z','#f19bce');
      path('M15-30L23-68 57-39 37-8Z','#834692');
      path('M-50-19L-24-7-20 31-56 27Z','#9b52b0');
      path('M-23-7L15-31 34-8 9 16-20 31Z',rad(-4,0,35,W,'#ffbbd7','#ae3471'),B,3);
      path('M-12-62L-16-24 8-10 0 7 25 42M0 7L-38 31',null,B,3)
     },f*(1-q));
     for(let j=0;j<4;j++)pose(-47,4,-.36,()=>arc(0,0,64+j*14,v+j,2.07,'#ff91da',4),sin(PI*q),sin(PI*q)*.55);
     face(0,-49,10,.85*q,0,'#fda6cf');mist(-49,-6,62,76,t(.16,.53),'#ff85d7','#8e1e87');
     if(k)both(d=>pose(103+53*k*d,0,.19*d*k,()=>{
      g.save();g.beginPath();g.rect(d<0?-52:0,-69,52,138);g.clip();card(1,0,0,1.15,0,'#ff6cba');g.restore();
      line('#ffa8e3',3,-d*2,-59,d*3,3,-d*2,61)
     },e(.42,.6)));
     if(u>.73)both(d=>toss(1,t(.72,.98),105+51*d,0,13*d,108,53,'#ee60b2'));
     mist(106,0,79,104,t(.53,.92),'#ff99f6','#b801a4');break
    }
    case 169:{
     const k=e(.00,.62)**.61;
     for(let j=0;j<12;j++){
      const a=j*T/12,r=k*(39+23*rand(j+11));
      flame(cos(a)*r,sin(a)*r,1.23*k*(.61+rand(j)*.88),a+1.61+.21*sin(j*4+v))
     }
     face(0,0,6,.91*k,-.11,F);mist(0,0,65,61,t(.18,.88),Y,'#f5480a');break
    }
    case 170:{
     const f=e(.02,.26),k=e(.62,.93);
     face(0,0,54-54*f,.93,.17*sin(v),Y);
     for(let i=0;i<5;i++){
      let a=T*i/5+v*2.2,r=169*(1-f)+98*k;
      if(assets?.[1+i]?.naturalWidth)face(1+i,cos(a)*r,sin(a)*r*.48,.67,a)
     }
     for(let i=0;i<27;i++){
      let a=i*T/27+v*1.3+sin(v+i),r=32+62*rand(i),l=f*(1-k);
      wash(r*sin(a),r*cos(a)*.72,76,69,['#efb569','#ffd785','#f9c879'][i%3],l*.94)
     }
     for(let j=0;j<3;j++){
      const q=t(.23+j*.18,.53+j*.16);
      pose(137*cos(v+j),-88*sin(q*PI),q*10,()=>{
       rect(-4,-18,8,53,brass(-4,4),D);rect(-22,-25,44,21,chrome(-22,22),D)
      },sin(q*PI)*.74)
     }
     specks(0,6,t(.48,.94),214,109,'#b25f2d',28);break
    }
    case 171:{
     const f=e(.06,.67);
     mist(0,7,48,61,t(.06,.85),W,'#ffc44b',13);
     oval(0,0,f*43,f*57,rad(-14,-27,104,'#fff9e259','#efff7859','#ffe65fcd'),'#ffe674',2);
     specks(0,3,t(.58,.98),72,75,Y,16);break
    }
    case 172:case 173:food();break;
    case 174:{
     const q=e(.04,.27);
     face(0,-65,4,.82*q,0,Y);
     for(let j=0;j<3;j++)toss(j+1,t(.16+j*.24,.55+j*.221),207,0,-22+41*j,81,94,B,1.06);
     mist(-67,0,45,49,t(.03,.31),W,Y,11);break
    }
    case 175:{
     let f=gate(.02,.28,.39,.58),k=e(.28,.5);
     tunnel(0,28,92*f,t(.01,.57),'#4ebaff','#172c9a',9);
     pose(0,28,0,()=>{
      arc(0,0,64,-v,4.65,B,3.5);
      for(let j=0;j<6;j++)frozen(52*cos(v+j),52*sin(v+j),.39,v+j,B)
     },f);
     face(0,0,22,.84*k,.04,B);
     comet(t(.54,.73),0,27,26,-88,B,17);
     mist(23,-83,55,39,t(.61,.91),'#4f90c2','#151726');
     hit(23,-80,t(.66,.93),25);break
    }
    case 176:{
     const k=e(.1,.43),q=e(.52,.83);
     face(0,0,22,(1-k)*.85,.3*k,B);
     hit(0,18,t(.05,.37),30);
     mist(0,19,57,48,t(.11,.55),'#ffa4a5','#a84148',13);
     comet(t(.22,.41),0,21,31,-65,B,21);
     hit(31,-69,t(.32,.61),31);
     mist(0,22,45,52,t(.38,.94),'#bce7ff','#3a8ccc',14);
     face(0,0,66-q*49,q*.78,0,B);break
    }
    case 177:{
     for(let j=0;j<3;j++){
      let q=e(.14+j*.29,.29+j*.29),x=(j-1)*80;
      fade(1-q,()=>card(1,119-j*22,-69+34*j,.65,0,B));
      if(q)pose(x,22+9*sin(v+j),0,()=>{
       if(assets?.[1]?.naturalWidth)face(1,0,0,.72,0,H);
       else{path('M-33 0L-49-21-48 20-32 11Q0 41 36 6Q4-34-33 0Z',vert(-19,26,'#126c85','#9fcc77','#ea7741'),D);
        oval(16,-2,5,5,W,D);oval(17,-1,3,3,D);line(D,2,32,6,13,14)}
      },q);
      mist(x,15,43,43,t(.08+j*.27,.40+j*.27),W,B,9)
     }break
    }
    case 178:{
     for(let i=0;i<6;i++){
      const k=t(.025+i*.054,.68+i*.053);if(!k||k===1)continue;
      const X=-247+491*k,a=v*6.3+i*3.24,y=61+19*cos(i*2)-87*k+9*sin(a*2);
      wash(X-24,y+23,93,36,'#daa25e',.55);
      pose(X,y,.08*sin(a),()=>{
       both(d=>pose(0,0,0,()=>{
        line('#628a29',7,0,1,-4,21,-17,29,-6,38);line('#dbed74',3,0,0,-4,20,-18,29,-6,38)
       },d*sin(a),.83));
       path('M-16 3Q-62-10-92-3L-33-10Q-1-21 15-12L25-33 54-33 62-23 36-17Q33-2 17 4Q-6 12-16 3Z',vert(-33,7,'#f7ef96','#c6ea62','#67912c'),'#e3fa80');
       path('M55-26L44-23 59-24M46-29L41-30',null,'#6a6c2e',2);
       for(let j=0;j<11;j++)line('#69862e',2,-35+j*5,-11+sin(j*.5)*3,-31+j*5,-7+sin(j*.5)*4)
      },.77+.18*sin(i*4))
     }
     mist(250,-18,44,41,t(.57,.98),'#e9ff74','#4e981c');break
    }
    case 179:{
     const k=e(.01,.21);
     face(0,-43,13-43*sin(k*PI),.82*k,-.14*(1-k),Y);
     mist(-43,8,47,42,t(.08,.32),W,'#efa954');
     toss(0,t(.18,.56),225,-56,43,66,43,Y,1.13);
     toss(0,t(.61,.99),-143,-66,-35,75,36,Y,.91);break
    }
   }
  }finally{g.restore()}
 }
 return {keys,paint}
})();
