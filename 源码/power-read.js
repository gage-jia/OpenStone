// Both buttons read the live power, including zero-cost auras and overrides.
// A pending hold is separate from a cast or drag. An AI redraw may replace
// the physical button, so keep the reader on the persistent shell.
const PowerRead=(()=>{
 let hold=null;
 const button='.battle .heroRow button.skill,.battle .heroRow button.conditionToken.quest';
 function finish(e){
   if(!hold||e?.pointerId!=null&&hold.id!==e.pointerId)return;
   const h=hold;hold=null;
   clearTimeout(h.timer);
   if(h.panel){
     h.panel.remove();
     ignoreClick=Date.now()+300;
   }
 }
 function fill(panel,pl){
   const sk=E.skillFor(pl),icon=powerIcon(sk);
   const key=[sk.cost,sk.name,sk.text,icon].join('|');
   if(panel._power===key)return;
   panel._power=key;
   panel.className='powerRead '+(pl.side?'foe':'own');
   panel.setAttribute('role','tooltip');
   panel.innerHTML='<div class="prIcon">'+icon+'</div><div class="prFrame"></div>'+
     '<b class="prCost"></b><strong class="prTitle"></strong>'+
     '<div class="prRules"><div><b>英雄技能</b><span></span></div></div>';
   panel.querySelector('.prCost').textContent=sk.cost;
   panel.querySelector('.prTitle').textContent=sk.name;
   const rules=panel.querySelector('.prRules');
   rules.querySelector('span').textContent=sk.text==='装备一把1/2的匕首。'?'装备一把1/2的\n匕首。':sk.text;
   // Size the text in the actual device font only when the skill changes.
   for(const size of [7.5,6.75,6.1,5.6,5.15,4.75,4.4,4.1]){
     rules.style.fontSize=size+'cqw';
     if(rules.scrollHeight<=rules.clientHeight&&rules.scrollWidth<=rules.clientWidth)break;
   }
 }
 // Keep the badge tied to its own quest, even when a side quest is also
 // active. Quest lines use the current stage print, not the original card.
 function fillQuest(panel,q,sideQuest){
   const card=(q.code==='VAC_464'&&E.byCode('VAC_464t'))||C(q.id)||E.byCode(q.code);
   if(!card)return finish();
   const key=[card.id,q.label,q.detail].join('|');
   if(panel._power===key)return;
   panel._power=key;
   const line=['SW_433','SW_091','SW_039'].includes(q.code);
   const kind=sideQuest?'支线任务':line?'任务线':'任务';
   const tip=sideQuest?'完成后即可获得奖励。':line?'起始手牌中必有此牌。完成当前阶段后继续下一阶段。':'起始手牌中必有此牌。完成任务即可获得奖励。';
   let detail=q.detail||card.text;
   if(q.code==='SW_433')detail='还需使用 '+[[2,3,4],[5,6],[7,8]][q.stage].filter(n=>!q.seen.includes(n)).join('、')+' 费的牌。';
   if(q.code==='ULD_291')detail=E.byCode('ULD_291p')?.text||detail;
   const fraction=Math.min(1,Math.max(0,q.n/q.goal));
   panel.className='questRead';
   panel.setAttribute('role','tooltip');
   panel.innerHTML='<div class="qrDisplay">'+face(card)+'<div class="qrCount"><i style="width:'+(100*fraction)+'%"></i><b></b></div></div>'+
     '<div class="qrNotes"><div><b></b><span></span></div><div><b></b><span></span></div></div>';
   panel.querySelector('.qrCount b').textContent='进度　'+q.n+' / '+q.goal;
   const [a,b]=panel.querySelectorAll('.qrNotes div');
   a.firstChild.textContent=kind+(line?'　'+(q.stage+1)+' / 3':'');
   a.lastChild.textContent=tip;
   b.firstChild.textContent=q.code==='ULD_291'?'维尔纳尔之心':q.code==='SW_433'?'当前目标':q.name;
   b.lastChild.textContent=detail;
 }
 function refresh(){
   if(!hold)return;
   if(!isMatch()||hold.state!==run.s||panels.length)return finish();
   const pl=run.s.p[hold.side];
   if(hold.quest){
     const q=pl[hold.quest];
     if(!q||q.code!==hold.code)return finish();
     if(hold.panel)fillQuest(hold.panel,q,hold.quest==='sideQuest');
   }else if(hold.panel)fill(hold.panel,pl)
 }
 document.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return;
   finish();
   const el=e.target.closest(button);
   if(!el||!isMatch()||panels.length||drag?.moving)return;
   const h=hold={id:e.pointerId,side:+!!el.closest('.h1'),state:run.s,x:e.clientX,y:e.clientY};
   if(el.classList.contains('quest')){
     const pl=run.s.p[h.side];
     const first=el.closest('.conditions').querySelector('.quest');
     h.quest=pl.quest&&first===el?'quest':'sideQuest';
     h.code=pl[h.quest]?.code;
     if(!h.code)return finish();
   }
   h.timer=setTimeout(()=>{
     if(h!==hold)return;
     if(!isMatch()||h.state!==run.s||panels.length||drag?.moving)return finish();
     if(drag?.type==='skill'&&drag.id===h.id)stopDrag();
     h.panel=document.createElement('aside');
     shell.append(h.panel);refresh();
     if(h===hold&&shell.hasPointerCapture(h.id)===false){
       try{shell.setPointerCapture(h.id)}catch{}
     }
   },holdTime)
 },true);
 document.addEventListener('pointermove',e=>{
   if(hold&&e.pointerId===hold.id&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>10)finish(e)
 },true);
 for(const type of ['pointercancel','pointerup'])document.addEventListener(type,finish,true);
 shell.addEventListener('lostpointercapture',e=>{if(e.target===shell)finish(e)});
 window.addEventListener('blur',finish);
 window.addEventListener('resize',()=>{if(hold?.panel){hold.panel._power=null;refresh()}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()});
 return {refresh,finish,fill,fillQuest};
})();
