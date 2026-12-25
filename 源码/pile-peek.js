// Keep a read-only count on the opponent's physical deck button. The
// temporary attribute also invalidates that row on a partial board redraw,
// even when the deck length is unchanged and the timer is still pending.
(()=>{
 let hold=null;
 function end(e){
   if(!hold||e?.pointerId!=null&&e.pointerId!==hold.id)return;
   clearTimeout(hold.timer);
   hold.pile.removeAttribute('data-pile-hold');
   hold.tip?.remove();
   hold=null
 }
 document.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return;
   end();
   const pile=e.target.closest('.battle .h1 button.pile');
   if(!pile||!isMatch()||panels.length||drag||run.s.choice||document.hidden)return;
   const h=hold={pile,id:e.pointerId,x:e.clientX,y:e.clientY,state:run.s};
   pile.setAttribute('data-pile-hold','');
   h.timer=setTimeout(()=>{
     if(hold!==h)return;
     if(!pile.isConnected||!isMatch()||run.s!==h.state||panels.length||document.hidden)return end();
     const tip=h.tip=document.createElement('span');
     tip.className='pilePeek';
     tip.setAttribute('role','tooltip');
     tip.innerHTML='<strong>对手牌库</strong><span>剩余 <b></b> 张</span>';
     tip.querySelector('b').textContent=h.state.p[1].deck.length;
     pile.append(tip)
   },holdTime)
 },true);
 document.addEventListener('pointermove',e=>{
   if(e.pointerId!==hold?.id)return;
   if(Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>10||
      !hold.pile.contains(document.elementFromPoint(e.clientX,e.clientY)))end(e)
 },true);
 for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,end,true);
 document.addEventListener('pointerleave',end);
 document.addEventListener('visibilitychange',end);
 for(const type of ['blur','pagehide','resize'])window.addEventListener(type,end);
})();
