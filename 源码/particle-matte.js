// Measured on the local four-column light atlases. Erase residual HUD/card
// silhouettes once, without reading pixels from a file://-origin canvas.
globalThis.ParticleMatte=(()=>{
 const cache=new WeakMap();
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
 function load(key,img){
   if(!img?.complete||!img.naturalWidth)return null;
   // These two captures contain legible card text or numbers across the
   // effect itself. Leave their procedural accents in charge of the shot.
   if(key==='BE_784t1'||key==='END_037')return null;
   if(!Object.hasOwn(masks,key))return img;
   if(cache.has(img))return cache.get(img);
   const [w,h,...cuts]=masks[key],width=img.naturalWidth,height=img.naturalHeight;
   if(width!==4*w||height%h)return null;
   const canvas=document.createElement('canvas');
   canvas.width=width;canvas.height=height;
   const ctx=canvas.getContext('2d');
   if(!ctx)return null;
   ctx.drawImage(img,0,0);
   ctx.globalCompositeOperation='destination-out';
   for(let y=0;y<height;y+=h)for(let x=0;x<width;x+=w){
     ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
     for(const [cx,cy,rx,ry] of cuts){
       ctx.save();ctx.translate(cx*w,cy*h);ctx.scale(rx*w,ry*h);
       const matte=ctx.createRadialGradient(0,0,.68,0,0,1);
       matte.addColorStop(0,'#ffffff');matte.addColorStop(1,'#ffffff00');
       ctx.fillStyle=matte;ctx.fillRect(-1,-1,2,2);ctx.restore();
     }
     // The final blast moves down. Fade out the upper residual edge
     // over four frames before the compression specks at frames 24–27.
     if(key==='BE_017'){
       const i=4*y/h+x/w;
       if(i>19){
         ctx.globalAlpha=Math.min(1,(i-19)/4);
         const grad=ctx.createLinearGradient(0,.33*h,0,.61*h);
         grad.addColorStop(0,'#ffffff');grad.addColorStop(1,'#ffffff00');
         ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
       }
     }
     ctx.restore();
   }
   cache.set(img,canvas);return canvas;
 }
 return {load};
})();
