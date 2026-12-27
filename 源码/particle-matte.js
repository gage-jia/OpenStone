// Measured on the local four-column light atlases. Erase residual HUD/card
// silhouettes per frame, without reading pixels from a file://-origin canvas.
globalThis.ParticleMatte=(()=>{

 // Frame size, then feathered ellipses in normalized frame space.
 const masks={
   BE_009:[284,216,[.5,.126,.225,.050],[.5,.944,.175,.08]],
   BE_017:[232,196,[.88,.739,.286,.255],[.178,.779,.22,.195],[.5,.916,.49,.124]],
   BE_784:[316,216,[.506,.504,.219,.362]],
   TTN_903:[212,220,[.5,.52,.179,.241]],
   TTN_862:[260,208,[.5,.50,.17,.28]],
   TTN_075:[192,270,[.50,.645,.236,.245]],
   TIME_619:[150,150,[.5,.5,.19,.16]],
   TIME_000:[136,136,[.49,.5,.287,.387]]
 };

 // Never decode captures that cannot be displayed. Both the procedural
 // silhouette and its measured light samples remain available.
 const allowed=key=>!!key&&key!=='BE_784t1'&&key!=='END_037';
 const cells=[];
 function clear(){
   for(const cell of cells)if(cell)cell.canvas.width=cell.canvas.height=1;
   cells.length=0;
 }
 globalThis.addEventListener?.('openstonepressure',clear);
 function load(key,img){
   if(!allowed(key)||!img?.complete||!img.naturalWidth)return;
   const spec=masks[key];
   if(spec&&(img.naturalWidth!==4*spec[0]||img.naturalHeight%spec[1]))return;
   return img
 }
 // At most two consecutive cells are interpolated. Keep only those two
 // small masks alive, not a second copy of every decoded sprite sheet.
 function draw(g,key,img,i,w,h,dx,dy,dw,dh){
   const x=i%4*w,y=Math.floor(i/4)*h;
   const spec=masks[key];
   if(!spec)return g.drawImage(img,x+1,y+1,w-2,h-2,dx,dy,dw,dh);
   if(spec[0]!==w||spec[1]!==h)return;
   const slot=i%2;
   let cell=cells[slot];
   if(!cell){
     const canvas=document.createElement('canvas');
     canvas.width=316;canvas.height=270;
     const ctx=canvas.getContext('2d');
     if(!ctx){canvas.width=canvas.height=1;return}
     cell=cells[slot]={canvas,ctx};
   }
   const {canvas,ctx}=cell;
   if(cell.key!==key||cell.index!==i){
     ctx.clearRect(0,0,w,h);
     ctx.drawImage(img,x,y,w,h,0,0,w,h);
     ctx.save();
     ctx.globalCompositeOperation='destination-out';
     for(let j=2;j<spec.length;j++){
       const [cx,cy,rx,ry]=spec[j];
       ctx.save();ctx.translate(cx*w,cy*h);ctx.scale(rx*w,ry*h);
       const matte=ctx.createRadialGradient(0,0,.68,0,0,1);
       matte.addColorStop(0,'#ffffff');matte.addColorStop(1,'#ffffff00');
       ctx.fillStyle=matte;ctx.fillRect(-1,-1,2,2);ctx.restore();
     }
     if(key==='BE_017'&&i>19){
       ctx.globalAlpha=Math.min(1,(i-19)/4);
       const grad=ctx.createLinearGradient(0,.33*h,0,.61*h);
       grad.addColorStop(0,'#ffffff');grad.addColorStop(1,'#ffffff00');
       ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
     }
     ctx.restore();
     cell.key=key;cell.index=i
   }
   g.drawImage(canvas,1,1,w-2,h-2,dx,dy,dw,dh)
 }
 return {load,draw,allowed};
})();
