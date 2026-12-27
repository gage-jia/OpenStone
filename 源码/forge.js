/* One compositor timeline for both seats. The striker is pure geometry and
   never receives the card object or the upgrade ID of an opposing player. */
const ForgeImpact=(()=>{
 const hammer=`<svg viewBox="-76 -58 152 116" aria-hidden="true">
   <defs>
     <linearGradient id="forgeMetal" x1="0" y1="0" x2=".25" y2="1">
       <stop stop-color="#fffed1"/><stop offset=".25" stop-color="#ffde54"/>
       <stop offset=".54" stop-color="#ff9110"/><stop offset=".82" stop-color="#b53a04"/><stop offset="1" stop-color="#ffb112"/>
     </linearGradient>
   </defs>
   <g stroke-linejoin="round" stroke="#fff595" stroke-width="1.6" fill="url(#forgeMetal)">
     <path d="M-9 13H9L7 106L12 112L9 124H-9L-12 112L-7 106Z"/>
     <path fill="#903303" d="M-5 50H5V104H-5Z"/>
     <path d="M-6 59L6 54M-6 70L6 65M-6 81L6 76M-6 92L6 87M-6 103L6 98"/>
     <path d="M-15 24H15V34L10 42H-10L-15 34ZM-14 107H14L17 119L10 128H-10L-17 119Z"/>
     <path d="M-58-18L-44-29H43L59-16V18L45 27H-46L-58 15Z"/>
     <path fill="#ffc32b" d="M-55-14L-41-25H43L55-14Z"/>
     <path fill="#a93604" d="M-44-10H44V13L36 19H-36L-44 13Z"/>
     <path d="M-65-19L-53-27H-43V25H-58L-65 18ZM65-19L53-27H43V25H58L65 18Z"/>
     <path d="M-40-11L-23-1L-38 10L-12 6L0 22L12 6L38 10L23-1L40-11Z"/>
     <path d="M0-31L23-4L0 25L-23-4Z"/>
     <path fill="#ff6507" d="M0-20L14-4L0 14L-14-4Z"/>
     <path fill="#fffedf" d="M2-14L-7-1H0L-2 8L7-5H1Z"/>
   </g>
 </svg>`;
 const sparks='<svg viewBox="-100 -100 200 200" aria-hidden="true">'+
   Array.from({length:27},(_,i)=>{
     const r=56+(i*13)%44,w=2+(i*7)%10;
     return '<path transform="rotate('+i*137.51+')" fill="'+['#fffcec','#ff6704','#ffcb27'][i%3]+
       '" d="M-'+w+' 31Q0 45 7 '+r+'L0 '+(r-18)+'Z"/>'
   }).join('')+'</svg>';
 async function play(k,el,pt,from,scale,{H,node,frame,anim,landed,beat,cardEl,pop,motion}){
   const {n,speed}=k,h=H(),dir=n?-1:1,angle=n?144:36;
   const at=(x,y)=>({x:pt.x+x*h,y:pt.y+y*h*dir});
   const ms=Math.round(710*speed),hit=.39,head=node('forgeHammer',hammer);
   const swing=anim(head,[
     {transform:frame(at(-.36,-.08),.61,angle+dir*89),opacity:0},
     {transform:frame(at(-.25,-.20),1.16,angle+dir*63),opacity:1,offset:.21,easing:'cubic-bezier(.6,0,1,.7)'},
     {transform:frame(at(-.039,-.024),.96,angle),opacity:1,offset:hit},
     {transform:frame(at(-.046,-.044),1,angle+dir*3),opacity:1,offset:.47},
     {transform:frame(at(-.11,-.093),.87,angle+dir*16),opacity:.9,offset:.63},
     {transform:frame(at(-.18,-.14),.62,angle+dir*31),opacity:0,offset:.84},
     {opacity:0}
   ],ms,0,'linear');
   const end=landed(swing);
   let upgraded,fire;
   try{
     anim(el,[{transform:frame(pt,scale)},{transform:frame(pt,.48)},{transform:frame(pt,.37)}],hit*ms);
     await beat(swing,hit*ms,end);
     if(!motion()||!head.isConnected||run?.s!==k.s)return;
     S.fx('clang');if(!n)arenaPulse('heavy');
     el.remove();
     // Keep both the old and new faces concealed for the opponent.
     upgraded=cardEl(n?null:k.s.p[0].hand[k.a.index],!!n);
     const back=k.srcEl?.isConnected?k.srcEl.getBoundingClientRect():null;
     const box=back&&shell.getBoundingClientRect();
     const target=back?.width?{x:back.left+back.width/2-box.left,y:back.top+back.height/2-box.top}:from;
     anim(upgraded,[
       {transform:frame(pt,.36)},
       {transform:frame(at(-.03,0),.52),offset:.46},
       {transform:frame(target,.41),opacity:0}
     ],ms*(1-hit),0,'cubic-bezier(.35,.05,.55,1)');
     fire=node('forgeFlash',sparks);
     anim(fire,[
       {transform:frame(pt,.18,-12),opacity:1},
       {transform:frame(pt,.86,0),opacity:1,offset:.28},
       {transform:frame(pt,1.12,9),opacity:0}
     ],ms*.55);
     pop(pt,'#ff941b',speed,1.28);
     await end;
   }finally{
     for(const item of [el,upgraded,head,fire])item?.remove();
     k.card=null
   }
 }
 return {play}
})();
