// Embedded once, no downloads, timers, sampling or writes to the live state.
(()=>{
 /*FEATURES*/
 const params=/*WEIGHTS*/;
 const {mean,inv,layers}=params;
 function predict(input){
   let x=input;
   for(let i=0;i<x.length;i++)x[i]=Math.max(-5,Math.min(5,(x[i]-mean[i])*inv[i]));
   for(let i=0;i<layers.length;i++){
     const {w,b}=layers[i],y=[];
     for(let j=0;j<w.length;j++){
       const row=w[j];
       let z=b[j];
       for(let k=0;k<row.length;k++)z+=x[k]*row[k];
       if(i===layers.length-1)return z;
       y.push(z>0?z:0);
     }
     x=y;
   }
 }
 globalThis.OpenStoneValue=(state,side)=>predict(positionFeatures(state,side));
})();
