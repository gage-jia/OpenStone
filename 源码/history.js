// Private draws and transfers never become history rows. Public losses
// retain both sides of the interaction, including after a save and resume.
const PlayHistory=(()=>{
 function append(logs,events){
  const index=new Map(),actors=new Map(),batch=[new Map(),new Map()],changed=new Set();
  for(const e of logs){
   if(e.playRef&&e.side===0)index.set(e.playRef,e);
   if(e.boardUid)actors.set(e.boardUid,e)
  }
  for(const {text,type,id,side,playRef,producedBy,secretClass,loss,zone,lossSource,lossSide,boardUid,lossActor} of events){
   const item={text,type,id,side};
   if(boardUid){item.boardUid=boardUid;actors.set(boardUid,item)}
   if((type==='play'||type==='reveal')&&id&&!(side&&type==='play'&&C(id)?.secret))batch[side].set(id,item);
   if(id&&(loss||type==='discard'||type==='burn')){
    item.loss=loss||(type==='discard'?'弃掉':'爆牌');
    item.zone=zone||(type==='discard'?'手牌':'牌库');
    if(lossSource&&C(lossSource)){
     item.lossSource=lossSource;
     const source=lossActor?actors.get(lossActor):batch[lossSide]?.get(lossSource);
     if(source&&source.side===lossSide&&E.sameCard(source.id,lossSource)){
      // Retain the latest activation on the originating minion. Each
      // earlier victim still has a distinct, inspectable history row.
      if(!changed.has(source)){source.losses=[];changed.add(source)}
      source.losses.push({id,side,loss:item.loss,zone:item.zone})
     }
    }
   }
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
 const lost=e=>e.loss||(e.type==='discard'?'弃掉':e.type==='burn'?'爆牌':'');
 const visible=e=>masked(e)||e?.id&&C(e.id)&&(lost(e)||e.type==='reveal'||e.type==='play'&&!(e.side&&C(e.id).secret));
 const lossTitle=e=>(e.side?'敌方':'我方')+(e.zone||(e.type==='discard'?'手牌':'牌库'))+' · '+lost(e);
 const rip='<svg class="tornMark" aria-hidden="true" viewBox="0 0 32 32"><path d="M27 0L13 14 20 13 5 32 8 32 27 11 20 12 30 0Z" fill="#ffe6b3" stroke="#451311" stroke-width="1.6" stroke-linejoin="round"/></svg>';
 function track(logs){
  const icons=[];
  for(let i=logs.length-1;i>=0&&icons.length<8;i--){
   const e=logs[i];if(!visible(e))continue;
   if(masked(e)){
     icons.push(b('noop','<span class="veilHistory '+SecretUI.tone(e.secretClass)+'"></span>','recent team1',
        'data-history="'+i+'" aria-label="敌方'+e.secretClass+'奥秘"'));
     continue;
   }
   const c=C(e.id),loss=lost(e);
   const title=loss?lossTitle(e):(e.side?'敌方':'我方')+' · ';
   icons.push(b('noop',artOf(c)+(loss?rip:''),'recent team'+e.side+(loss?' recordLost':''),
     'data-history="'+i+'" aria-label="'+title+c.name+'"'))
  }
  return '<div class="track">'+icons.join('')+'</div>'
 }
 function cardView(c,n=1){
  const art=printed(c)?handFace(c)+(c.payload||c.aLevel||c.bLevel||c.handUpgrade||run?.s?.choice?.xGod?ActiveText.face(run?.s,run?.s?.p[0],c):"")+modifier(c):
   '<div class="recordToken"><div>'+artOf(c)+'</div><strong>'+c.name+'</strong><small>'+prose(c)+'</small>'+mana(c.cost)+stats(c)+'</div>';
  return '<div class="recordFace r'+c.rarity+'" data-card="'+c.id+'">'+art+(n>1?'<b class="recordCount">×'+n+'</b>':'')+'</div>'
 }
 const arrow='<svg class="recordArrow" viewBox="0 0 100 100" aria-hidden="true"><path d="M5 6L96 50 5 94 27 50Z" fill="#f7deb1" stroke="#463727" stroke-width="5" stroke-linejoin="round"/><path d="M15 17L87 50 34 50Z" fill="#fff3de"/><path d="M15 83L87 50 34 50Z" fill="#806854"/></svg>';
 function preview(item){
  if(masked(item))return SecretUI.hiddenCard(item.secretClass);
  const group=new Map(),loss=lost(item);
  const add=(id,caption='')=>{
   if(!C(id))return;
   const key=id+'/'+caption;
   if(group.has(key))group.get(key).count++;
   else group.set(key,{id,caption,count:1})
  };
  const show=(id,count,caption)=>caption?
   '<div class="recordTarget">'+cardView(C(id),count)+'<strong>'+caption+'</strong></div>':cardView(C(id),count);
  if(loss){
   if(!C(item.lossSource))return '<div class="recordSingle">'+show(item.id,1,lossTitle(item))+'</div>';
   add(item.id,lossTitle(item))
  }else{
   if(item.side===0)for(const id of item.products||[])add(id);
   for(const e of item.losses||[])add(e.id,lossTitle(e))
  }
  const n=group.size,cols=n<3?n:Math.ceil(Math.sqrt(n)),rows=n?Math.ceil(n/cols):0;
  const products=n?arrow+'<div class="recordProducts" style="--cols:'+cols+';--rows:'+rows+'">'+
    [...group.values()].map(({id,count,caption})=>show(id,count,caption)).join('')+'</div>':'';
  return cardView(C(loss?item.lossSource:item.id))+products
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
