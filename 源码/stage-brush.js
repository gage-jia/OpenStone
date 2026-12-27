// Table-space light primitives. All samples depend on the event clock, never on the frame rate.
const StageBrush=(()=>{
 'use strict';
 const {sin,cos,PI,abs,min,max,sqrt,imul,atan2,hypot}=Math,tau=2*PI;
 const sat=x=>min(1,max(0,x)),ease=x=>1-(1-sat(x))**3;
 const smooth=x=>{x=sat(x);return x*x*(3-2*x)};
 const fade=(t,start,peak,fall,end)=>smooth((t-start)/(peak-start))*(1-smooth((t-fall)/(end-fall)));
 const hash=n=>{n=imul(n^(n>>>16),0x7feb352d);n=imul(n^(n>>>15),0x846ca68b);return (n^(n>>>16))>>>0};
 function brushes(g,P,seed,opacity=1){
   const [D,A,B,H]=P,rand=i=>hash(seed+imul(i,0x9e3779b1))/4294967296;
   function alpha(a){g.globalAlpha=sat(a*opacity)}
   function glow(x,y,w,h,c,a,angle=0,smoke=false){
     if(a*opacity<.006||w<=0||h<=0)return;
     const tile=StageFields.sprite(c,smoke);
     alpha(a);
     if(angle){g.save();g.translate(x,y);g.rotate(angle);g.drawImage(tile,-w,-h,w*2,h*2);g.restore()}
     else g.drawImage(tile,x-w,y-h,w*2,h*2)
   }
   function path(col,width,a){if(width>0){g.lineWidth=width;g.strokeStyle=col;alpha(a);g.stroke()}}
   function fill(c,a){alpha(a);g.fillStyle=c;g.fill()}
   function tint(x,y,X,Y,...colors){
     const p=g.createLinearGradient(x,y,X,Y);
     for(let i=0;i<colors.length;i++)p.addColorStop(i/(colors.length-1),colors[i]);
     return p;
   }
   // A tapered, curved stroke has an opaque leading edge and a sub-pixel tip.
   function curl(x,y,bx,by,X,Y,width,c,a,rim=0){
     if(a*opacity<.008||width<.08)return;
     const len=hypot(Y-y,X-x)||1,nx=(y-Y)*width/len,ny=(X-x)*width/len;
     g.beginPath();g.moveTo(x,y);
     g.quadraticCurveTo(bx+nx,by+ny,X,Y);
     g.quadraticCurveTo(bx-nx,by-ny,x,y);
     fill(c,a);if(rim)path(H,rim,a*.84)
   }
   function flare(x,y,r,col,a,rot=0){
     glow(x,y,r,r*.91,col,a*.57);
     glow(x,y,r*1.9,r*.094,H,a,rot);
     glow(x,y,r*.086,r*.85,H,a,rot);
   }
   function oval(x,y,r,h,angle=0,start=0,end=tau){
     g.beginPath();g.ellipse(x,y,max(.001,r),max(.001,h),angle,start,end)
   }
   function bolt(x,y,X,Y,i,spike,t,a,col=A){
     if(a*opacity<.01)return;
     const d=hypot(X-x,Y-y)||1,f=Math.floor(t*24)*496+13*i;
     g.beginPath();g.moveTo(x,y);
     for(let j=1;j<13;j++){
       const k=j/13,b=(rand(f+j)-.5)*spike*sin(PI*k);
       g.lineTo(x+(X-x)*k+(Y-y)/d*b,y+(Y-y)*k+(x-X)/d*b)
     }
     g.lineTo(X,Y);path(col,10,a*.22);path(B,3.5,a*.51);path(H,1.08,a)
   }
   return {D,A,B,H,rand,alpha,glow,path,fill,tint,curl,flare,oval,bolt}
 }
 return {sat,ease,smooth,fade,hash,brushes,tau};
})();
