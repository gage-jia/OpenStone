// Arena history. The stored record contains only successful products attached
// to a specific friendly play, never guesses based on later hand contents.
const PlayHistory=(()=>{
 function append(logs,events){
  const index=new Map();
  for(const e of logs)if(e.playRef&&e.side===0)index.set(e.playRef,e);
  for(const {text,type,id,side,playRef,producedBy,secretClass,loss} of events){
   const item={text,type,id,side};
   if(loss)item.loss=loss;
   if(side&&type==='secret'&&secretClass)item.secretClass=secretClass;
   if(side===0&&id){
    if(playRef){item.playRef=playRef;index.set(playRef,item)}
    const source=producedBy&&index.get(producedBy);
    if(source)(source.products??=[]).push(id)
   }
   logs.push(item)
  }
  return logs.slice(-350)
 }
 const masked=e=>e?.type==='secret'&&e.side===1&&!!e.secretClass;
 const visible=e=>masked(e)||e?.id&&C(e.id)&&(e.loss||e.type==='discard'||e.type==='reveal'||e.type==='play'&&!(e.side&&C(e.id).secret));
 function track(logs){
  const icons=[];
  for(let i=logs.length-1;i>=0&&icons.length<8;i--){
   const e=logs[i];if(!visible(e))continue;
   if(masked(e)){
     icons.push(b('noop','<span class="veilHistory '+SecretUI.tone(e.secretClass)+'"></span>','recent team1',
        'data-history="'+i+'" aria-label="敌方'+e.secretClass+'奥秘"'));
     continue;
   }
   const c=C(e.id);
   icons.push(b('noop',artOf(c),'recent team'+e.side,'data-history="'+i+'" aria-label="'+(e.side?'敌方':'我方')+' · '+(e.loss||(e.type==='discard'?'弃掉':''))+c.name+'"'))
  }
  return '<div class="track">'+icons.join('')+'</div>'
 }
 function cardView(c,n=1){
  const art=printed(c)?(c.xDonor?handFace(c):face(c))+(c.payload||run?.s?.choice?.xGod?ActiveText.face(run?.s,run?.s?.p[0],c):"")+modifier(c):
   '<div class="recordToken"><div>'+artOf(c)+'</div><strong>'+c.name+'</strong><small>'+prose(c)+'</small>'+mana(c.cost)+stats(c)+'</div>';
  return '<div class="recordFace r'+c.rarity+'" data-card="'+c.id+'">'+art+(n>1?'<b class="recordCount">×'+n+'</b>':'')+'</div>'
 }
 const arrow='<svg class="recordArrow" viewBox="0 0 100 100" aria-hidden="true"><path d="M5 6L96 50 5 94 27 50Z" fill="#f7deb1" stroke="#463727" stroke-width="5" stroke-linejoin="round"/><path d="M15 17L87 50 34 50Z" fill="#fff3de"/><path d="M15 83L87 50 34 50Z" fill="#806854"/></svg>';
 function preview(item){
  if(masked(item))return SecretUI.hiddenCard(item.secretClass);
  const group=new Map();
  if(item.side===0)for(const id of item.products||[])if(C(id))group.set(id,(group.get(id)||0)+1);
  const n=group.size,cols=n<3?n:Math.ceil(Math.sqrt(n)),rows=n?Math.ceil(n/cols):0;
  const products=n?arrow+'<div class="recordProducts" style="--cols:'+cols+';--rows:'+rows+'">'+
    [...group].map(([id,count])=>cardView(C(id),count)).join('')+'</div>':'';
  return cardView(C(item.id))+products
 }
 let pointer=null;
 function hide(){
  if(!pointer)return;

  pointer.el?.classList.remove('reading');
  pointer.pane?.remove();pointer.el=pointer.pane=null
 }
 function reset(){hide();pointer=null}
 function show(el){
  if(!pointer||pointer.el!==el||!el.isConnected||!isMatch()||panels.length)return;
  const item=run.logs[+el.dataset.history];if(!visible(item))return;
  const pane=document.createElement('div');
  pane.className='recordPeek';pane.innerHTML=preview(item);
  el.closest('.battle').append(pane);pointer.pane=pane;
  el.classList.add('reading');
  if(data.opt.motion)pane.animate([{opacity:0,transform:'translateX(-2%) scale(.96)'},{opacity:1,transform:'none'}],{duration:120,easing:'ease-out'})
 }
 function update(el){
  if(!pointer||pointer.el===el)return;
  hide();
  if(!el)return;
  pointer.el=el;
  show(el)
 }
 const hit=el=>el?.closest('.battle .track [data-history]')||null;
 window.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||!isMatch()||panels.length)return;
  reset();
  const el=hit(e.target);
  if(!el)return;
  pointer={id:e.pointerId};update(el)
 },true);
 window.addEventListener('pointermove',e=>{
  if(!pointer&&e.pointerType==='mouse'&&!e.buttons&&hit(e.target)&&isMatch()&&!panels.length&&!drag)pointer={id:e.pointerId};
  if(e.pointerId!==pointer?.id)return;
  if(!isMatch()||panels.length){reset();return}
  update(hit(document.elementFromPoint(e.clientX,e.clientY)))
 },true);
 for(const kind of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(kind,e=>{
  if(e.pointerId===pointer?.id)reset()
 },true);
 document.addEventListener('pointerleave',reset);
 window.addEventListener('blur',reset);
 document.addEventListener('visibilitychange',reset);
 return {append,track,cardView}
})();
