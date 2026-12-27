// Four physical set pieces, all posed in tabletop coordinates.
const NatureActs=(()=>{
 const keys=['hourglass','bow','glass','caldera'];
 const {PI,sin,cos,min,abs}=Math,{sat,smooth,ease,fade,tau}=StageBrush;
 function paint(key,g,u,s,P,seed){
   const gold='#daa24f',cream='#fff1b4',line='#462430',wood='#89442b',bronze='#bb7735';
   const pull=smooth(u/.45),release=ease((u-.45)/.45),tail=smooth((u-.65)/.35);
   const rand=i=>StageBrush.hash(seed+23*i)/4294967296;
   const poly=(c,...points)=>{
     g.beginPath();for(let j=0;j<points.length;j+=2)g.lineTo(points[j],points[j+1]);
     if(c){g.closePath();g.fillStyle=c;g.fill()}g.stroke()
   };
   function ellipse(c,x,y,w,h){g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fill();g.stroke()}
   g.save();g.lineJoin='round';g.lineCap='round';
   g.globalAlpha*=fade(u,0,.13,.76,1);g.strokeStyle=line;g.lineWidth=2;
   if(key==='hourglass'){
     const fall=smooth((u-.24)/.52);
     g.translate(0,-27*(1-pull)+28*tail);g.rotate(PI*(1-smooth(u/.27))-.28*sin(PI*release));
     for(const d of [-1,1]){
       g.save();g.scale(1,d);
       for(const h of [-1,1]){
         const x=69*h;
         poly(wood,x-6,-1,x+6,-1,x+5,99,x-5,99);
         ellipse(gold,x,1,9,9);ellipse(cream,x,67,8,4);
       }
       poly('#84d8eab3',-6,-1,-19,17,-49,43,-55,63,-49,92,49,92,55,63,49,43,19,17,6,-1);
       const w=d>0?fall:1-fall;
       g.strokeStyle='#90572c';poly('#efbd54',-48,88,-43,84-w*26,0,87-w*54,43,84-w*26,48,88);
       g.strokeStyle=line;
       ellipse(bronze,0,99,89,13);ellipse(gold,0,93,87,9);ellipse(cream,0,91,71,4);
       g.strokeStyle='#edffff';poly(null,-21,29,-40,47,-45,68);
       g.restore()
     }
     for(let i=0;i<29;i++){
       let h=((i/29+3*fall)%1);
       g.fillStyle=i%2?gold:cream;g.fillRect((rand(i)-.5)*(3+10*abs(h-.5)),h*89-37,2.6,3.8)
     }
   }else if(key==='bow'){
     const draw=pull*(1-ease((u-.455)/.072)),x=30-131*draw+606*release;
     g.rotate(-.16+.08*sin(u*6));g.translate(-65+34*pull-290*tail,0);
     for(const d of [-1,1]){
       g.save();g.scale(1,d);g.strokeStyle=cream;poly(null,30-131*draw,0,22,148);
       g.strokeStyle=line;poly(wood,48,-1,61,21,58,61,37,99,36,124,16,154,20,117,21,87,37,54,36,0);
       poly(gold,36,76,48,50,49,19,68,41,55,87,27,112);
       for(let i=0;i<6;i++)ellipse(i%2?bronze:gold,47,6*i,16,3);
       g.restore()
     }
     g.translate(x,0);poly(gold,0,-3,219,-3,219,3,0,3);
     poly('#a4c2cf',190,-6,182,-22,240,0,182,22,190,5);
     for(let i=0;i<4;i++)for(const d of [-1,1])poly('#b84536',i*10,d*4,i*10-11,d*21,i*10+2,d*19,i*10+10,d*5)
   }else if(key==='glass'){
     for(let i=-1;i<=1;i++){
       g.save();
       g.translate(i*179*ease(u*3),-18*i*i+270*tail*tail);g.rotate(i*(.15+tail*.6));
       g.scale(.15+.85*abs(cos(PI*(pull+.22*i*release))),1);
       const m=g.createLinearGradient(-75,-60,67,82);
       ['#405e79','#a9dbde','#7192b3','#e2f3ed','#557897'].forEach((c,i)=>m.addColorStop(i/4,c));
       ellipse(wood,0,2,81,115);ellipse(gold,0,-4,78,111);ellipse(m,0,-4,68,101);
       for(let j=0;j<12;j++)ellipse(j%3?bronze:cream,73*sin(j*PI/6),-4+107*cos(j*PI/6),4,4);
       if(release>0)for(let j=0;j<7;j++){
         g.save();g.rotate(j*.895);
         g.strokeStyle='#273852';poly(null,0,0,23*release,4,39*release,-6,64*release,-9);g.restore()
       }
       g.restore()
     }
   }else if(key==='caldera'){
     g.translate(0,220*(1-pull)+175*tail);
     for(let i=0;i<21;i++){
       const f=sat((u-.28-.18*rand(i))/.47),h=4*f*(1-f);
       if(!h)continue;
       g.save();g.translate((rand(i+21)-.5)*610*f,-38-h*(55+72*rand(i+42))+114*f*f);
       g.rotate(13*f);poly(i%3?wood:'#ee6222',-11,0,-4,-10,10,-3,8,8,-9,5);g.restore()
     }
     poly('#613628',-216,93,-99,2,-61,-46,57,-47,128,30,213,91);
     for(let i=-3;i<=3;i++){
       const x=i*18;
       poly(i%2?'#854f35':'#472a26',x,-38,x*2-21,28,x*3.5-32,84,x*3.3+31,90,x*1.48+15,10);
       if(i%2)poly('#ef6022',x,-35,x*1.9-10,17*release,x*3,92*release-31,x*2.2,1,x+8,-35)
     }
     ellipse('#ff9629',0,-44,65,13);ellipse(cream,0,-44,43,7)
   }
   g.restore()
 }
 return {keys,paint}
})();
