// WW_0700. The rules have already committed the hero swap and any removals.
// The old row stays in layout until Motion.render reconciles the survivors.
const StageWest=(()=>{
 'use strict';
 const {sat,smooth,ease,fade,brushes,tau}=StageBrush;
 const {min,max,cos,sin,PI}=Math;
 const brass=['#7f311c','#fa7c1a','#ffd366','#fffee6'];
 function cylinder(g,b,x,y,t,short){
   const {A,B,H,glow,oval,tint,path,fill,flare}=b;
   const turn=ease(t/.71),lock=smooth((t-.64)/.13),kick=sin(PI*sat((t-.74)/.22));
   const size=(short?.64:1)*(.38+.62*ease(t/.45)+.14*kick-.27*smooth((t-.82)/.18));
   g.save();g.translate(x,y);g.scale(size,size);g.rotate(-.18*(1-turn)-kick*.09);
   glow(0,0,184,136,A,.8);glow(0,0,220,10,B,.83);
   const gold=tint(-43,-54,42,55,'#53201a',A,H,'#af5b22','#642618',B,H,'#a24d21');
   const metal=tint(-47,41,48,-43,'#161735','#735653','#262339','#614843','#fff1b3','#57443a');
   const cap=tint(-14,-9,16,13,'#67311b',H,'#da8d34','#8b421f',B);
   function disk(x,y,r,c,edge,w=1){
     oval(x,y,r,r);if(c)fill(c,1);if(edge)path(edge,w,1)
   }
   g.scale(1,.74+.26*turn);
   disk(-1,6,65,metal,gold,5);disk(0,0,65,metal,'#72301a',3);
   disk(0,0,63,null,gold,4);disk(0,0,58,null,'#281925',2);
   for(let i=0;i<3;i++){
     const a=i*tau/3+turn*4;
     oval(0,0,75+12*kick,75+12*kick,0,a,a+1.42);path(B,1.6,.76);
     oval(0,0,81,81,0,a+.17,a+.91);path(H,.8,.7)
   }
   g.rotate((turn-1)*tau*1.23+.16*sin(lock*tau));
   for(let i=0;i<6;i++){
     g.save();g.rotate(i*PI/3);
     disk(0,-38,19,'#351b23',gold,2);
     disk(0,-37,16,'#130f1d','#975925',1.7);
     const load=ease((t-.065*i-.07)/.25);
     if(load>0){
       g.save();g.translate(0,-37);g.scale(load,load);
       disk(0,0,14,cap,'#f8c777',1.2);disk(0,0,11,null,'#83401e');
       disk(0,0,7,'#6c402c',H);disk(0,0,5.6,cap);
       glow(0,0,28,28,B,.83*sin(PI*load)+.85*lock);
       g.restore()
     }
     g.rotate(PI/6);disk(0,-53,2.4,gold,H,.6);disk(0,-60,4,'#311a21',gold);
     g.restore()
   }
   disk(0,0,22,metal,gold,2);disk(0,0,18,'#562124',B);
   g.beginPath();
   for(let i=0;i<12;i++){
     const a=i*PI/6,r=i%2?9:19;g.lineTo(r*sin(a),-r*cos(a))
   }
   g.closePath();fill(cap,1);path(H,.85,.87);disk(0,0,5,'#9d2714',H);
   flare(0,0,16+67*kick,A,.65+kick*.32);
   flare(-48*sin(t*PI),-50*cos(t*PI),27,B,.85);
   g.restore()
 }

 function horizon(g,b,cx,y,r,u,front){
   const {A,B,H,oval,fill,glow,path,tint,flare}=b;
   const rise=ease((u-.16)/.23);
   glow(cx,y,r*1.46,107,'#eb4912',.68);
   glow(cx,y,r,54,A,.74);
   const height=52*rise;
   g.save();g.beginPath();g.rect(cx-r,y-119,2*r,119);g.clip();
   glow(cx,y-height*.5,125,104,B,.75);
   oval(cx,y+36-height,45,45);
   fill(tint(cx,y-60,cx,y,H,B,'#fa6412'),.86);
   // Silhouettes have no opaque backing. The untouched row remains readable.
   for(const d of [-1,1]){
     g.save();g.translate(cx,y);g.scale(d*r/200,rise);
     g.beginPath();g.moveTo(28,0);
     for(const [x,h] of [[65,9],[72,23],[85,24],[89,10],[101,2],[135,12],[139,41],[143,42],[146,52],[162,50],[166,28],[174,24],[179,9],[214,0]])g.lineTo(x,-h);
     fill(tint(25,0,212,0,'#a5311700','#93331c','#652836','#ad392500'),.77);
     g.restore()
   }
   g.restore();
   g.save();g.translate(cx,y);
   g.globalCompositeOperation='lighter';
   const line=tint(-r,0,r,0,A+'00',A,H,B,A+'00');
   for(let i=0;i<4;i++){
     g.beginPath();g.moveTo(-r,-i*5);g.lineTo(r,-i*5);
     path(line,i?1:2.6,i?.28:.97)
   }
   glow(0,0,r*1.14,13,B,.83);
   flare(front-cx,0,65,A,1);glow(front-cx,0,4,91,H,.81);
   g.restore()
 }

 function scatter(g,b,p,t,detail,d){
   const {rand,A,B,H,glow,flare,curl}=b;
   const v=ease(t),f=1-smooth((t-.42)/.58);
   const x=p.x+d*v*48,y=p.y-v*13;
   g.globalCompositeOperation='source-over';
   for(let i=0;i<4;i++){
     const a=rand(i+13);
     glow(x+d*(110*a-40)*v,y+(rand(i+15)-.5)*69*v,18+v*73,17+v*27,
       i%2?A:'#e5a265',f*.84,-.4*d,true)
   }
   g.globalCompositeOperation='lighter';
   flare(p.x,p.y,72*(1-t),A,f*.87,.16*d);
   for(let i=0;i<14+20*detail;i++){
     const r=rand(i*3),h=rand(i*3+1),z=rand(i*3+2);
     const X=p.x+d*((r-.37)*151*v+45*t),Y=p.y-(h-.37)*145*v+63*t*t;
     curl(X,Y,X-d*8,Y-2,X-d*(5+21*z)*(1-t),Y+(h-.41)*17,1+z*2,i%3?B:H,f*.94);
     if(i%5===1)glow(X,Y,11,8,A,.84*f)
   }
 }

 async function play(k,anim,landed){
   const {n,events,s,cryReady,height,speed}=k,hero=k.at(n);
   if(!hero?.el?.isConnected||!height)return;
   const scale=height/393,d=n?-1:1,foe=1-n;
   const removed=new Set(events.filter(e=>e.type==='remove'&&e.side===foe).map(e=>e.target));
   const points=[];
   // No prediction from the remaining deck or the opponent's board size.
   // Dormant minions and locations have no matching remove event.
   if(cryReady)for(const uid of k.positions[foe]){
     const p=k.at(uid);
     if(removed.has(uid)&&p?.el?.isConnected&&p.el.matches('.unit')&&!E.entity(s,uid))
       points.push({uid,el:p.el,x:p.x/scale,y:p.y/scale});
   }
   points.sort((a,b)=>d*(a.x-b.x));
   const short=!points.length,ms=Math.round((short?676:1640+points.length*76)*speed);
   const x=hero.x/scale,y=hero.y/scale-d*(short?39:72);
   const first=points[0]?.x??x,last=points.at(-1)?.x??x;
   const row=points.reduce((sum,p)=>sum+p.y,0)/(points.length||1);
   const cx=(first+last)/2,r=max(145,(last-first)*d/2+72);
   for(const p of points)p.hit=.36+.41*(.5+d*(p.x-cx)/(2*r));
   const start=u=>short?u:u/.535;
   const render=(g,h,u,detail,dose=1)=>{
     g.save();g.scale(scale,scale);
     const t=start(u);
     if(!short&&u>.16&&u<.9){
       const front=cx+d*r*(sat((u-.36)/.41)*2-1);
       horizon(g,brushes(g,brass,700,dose*fade(u,.16,.38,.72,.90)),cx,row,r,u,front)
     }
     if(t<1)cylinder(g,brushes(g,brass,700,dose*fade(t,0,.25,.8,1)),x,y,t,short);
     for(const p of points){
       const z=(u-p.hit)/.28;
       if(z>=0&&z<1)scatter(g,brushes(g,brass,p.uid+731,dose),p,z,detail,d)
     }
     g.restore()
   };
   const p={x:x*scale,y:y*scale};
   ExpMotion.layer(k,k.c,ms,0,render,short?p:null,p,150,
     short?null:u=>.29*fade(u,0,.27,.63,.98),4);
   const pending=[];
   for(const {el,hit} of points){
     const clip=amount=>'inset(0 '+(n?amount:0)+'% 0 '+(n?0:amount)+'%)';
     pending.push(landed(anim(el,[
       {clipPath:clip(0),opacity:1,filter:'brightness(1)',transform:'none'},
       {clipPath:clip(3),opacity:1,filter:'brightness(2.6) sepia(.6)',offset:.21},
       {clipPath:clip(58),opacity:.85,filter:'brightness(1.8) sepia(1)',offset:.62},
       {clipPath:clip(100),opacity:0,transform:'translate('+d*19+'%,-11%) rotate('+d*11+'deg) scale(.85)'}
     ],ms*.118,(hit-.033)*ms,'linear')))
   }
   // Keep the same compositor clock as the row. landed() finishes on hide.
   const shine=anim(hero.el,[{filter:'brightness(1)'},{filter:'brightness(1.52) saturate(1.35)',offset:short?.62:.36},{filter:'brightness(1)'}],ms,0,'linear');
   try{await Promise.all([landed(shine),...pending])}finally{shine.cancel()}
 }
 return {play}
})();
