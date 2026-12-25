// A choice is only a preview until the player presses the button below the
// centre card. The actual combination always comes from the current match.
const ChoiceUI=(()=>{
 const safe=s=>String(s||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const rows=(text,cols)=>Math.ceil(Array.from(text).reduce((n,c)=>n+(c.charCodeAt(0)<128?.6:1),0)/cols);
 function lettering(value,height,max){
   let size=max;
   while(size>4&&rows(value,Math.floor(94/size))*size*1.18>height)size-=.25;
   return '<span style="font-size:'+size+'cqw">'+safe(value)+'</span>'
 }
 function rules(c){
   if(!c?.xDonor)return '';
   const title=c.xHalf==='zombie'?'<span class="zombieTitle">僵尸兽</span>':'';
   return title+'<span class="assemblyText">'+lettering(c.text,40,10.2)+'</span>'
 }
 function piece(c,i){
   const box=(part,j)=>b('graft:'+(i*2+j),lettering(part,29,9.25),'graftSlot in'+j,
     'aria-pressed="false" aria-label="'+c.name+'，'+(j?'下':'上')+'半部，'+part+'"');
   return '<div class="workPiece workSide side'+i+'">'+face(c)+'<i></i>'+
     box(c.top,0)+box(c.bottom,1)+'</div>'
 }
 function body(c,selected=false){
   const changed=c.xHalf;
   const panel=(v,half)=>'<div class="workSocket '+half+(selected&&changed===half?' fitted':'')+'">'+lettering(v,27,9.5)+'</div>';
   const cost=c.originalId&&C(c.originalId)?.cost!==c.cost?'<b class="workCost">'+c.cost+'</b>':'';
   return handFace(c,false)+cost+'<div class="workSockets">'+panel(c.top,'top')+panel(c.bottom,'bottom')+'</div>'
 }
 function workbench(a){
   const title=a.passive?'拼装被动技能':'选择一个部分替换';
   return '<div class="choiceSpread" id="discoveryCards"><div class="workVortex"></div>'+
    '<h2 id="discoveryTitle" class="choiceScroll"><span>'+title+'</span></h2>'+
    '<div class="workTray"><div class="workPipes"></div>'+piece(a.parts[0],0)+piece(a.parts[1],1)+
     '<div class="workBench"><div class="workPiece workCentre" aria-live="polite">'+body(a.body)+'</div></div></div>'+
    b('assemble','拼装','workOK','disabled')+
    (a.bonus?'<small class="workBonus">'+safe(a.bonus)+'</small>':'')+'</div>'
 }
 function select(s,layer,index){
   const a=E.assemblyPreview(s),c=a?.options[index];
   if(!c||a.zombie||layer.classList.contains('peeking'))return;
   const origin=layer.querySelector('[data-a="graft:'+index+'"]'),slot=layer.querySelector('.workCentre');
   if(!origin||!slot)return;
   const reset=origin.getAttribute('aria-pressed')==='true';
   layer.querySelectorAll('.graftSlot').forEach(el=>el.setAttribute('aria-pressed',String(!reset&&el===origin)));
   const preview=reset?a.body:c;
   slot.innerHTML=body(preview,!reset);
   slot.setAttribute('aria-label',[preview.name,preview.cost+'费',preview.atk+'攻',preview.hp+'血',preview.text].join('，'));
   const ok=layer.querySelector('.workOK');
   ok.disabled=reset;
   if(reset){delete layer.dataset.graft;return}
   layer.dataset.graft=index;
   if(data.opt.motion&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
     const tile=slot.querySelector('.fitted'),r=origin.getBoundingClientRect(),t=tile.getBoundingClientRect();
     const dx=r.x-t.x+(r.width-t.width)/2,dy=r.y-t.y+(r.height-t.height)/2;
     tile.animate([
       {transform:'translate3d('+dx+'px,'+dy+'px,0) scale('+r.width/t.width+')',filter:'brightness(1.1)',easing:'cubic-bezier(.24,.58,.27,1)'},
       {transform:'translate3d(0,0,0) scale(1.036)',filter:'brightness(1.4)',offset:.77},
       {transform:'none',filter:'brightness(1)'}
     ],{duration:350,easing:'linear'})
   }
 }
 function mount(s,layer){
   const ch=s.choice,targets=E.boardTargets(s),canBack=E.canCancelChoice(s);
   if(targets.length){
     layer.className='choiceLayer boardAim';
     for(const id of targets)getUnit(id)?.classList.add('target','aimLegal');
     if(ch.actor!=null)getUnit(ch.actor)?.classList.add('selected');
     const title=ch.xAim?C(ch.xAim).name+' · 选择目标':ch.title||'选择目标';
     layer.innerHTML='<div class="boardHint" role="status"><span id="discoveryTitle">'+safe(title)+'</span>'+
       (canBack?b('choiceBack','返回','boardBack'):'')+'</div>';
     return true
   }
   const a=E.assemblyPreview(s);
   if(a&&!a.zombie){
     layer.className='choiceLayer choosing workLayer';
     layer.innerHTML=workbench(a)
   }else{
     const marin=ch.ids.length===4&&ch.ids.every(id=>/^VAC_702t/.test(printCode(C(id))));
     if(!marin&&!ch.xGod&&!a?.zombie)return false;
     const label=marin?'进行选择':a?.zombie?'选择合成的僵尸兽':'选择一项技能';
     layer.className='choiceLayer choosing '+(marin?'marinMenu':ch.xGod?'abilityMenu':'zombieMenu');
     const choices=ch.ids.map((id,i)=>{
       const c=C(id);
       const owner=s.p[ch.side];
       const description=ch.xGod&&ActiveText.text(s,owner,c);
       const art=a?.zombie?handFace(c)+modifier(c):face(c)+(description?ActiveText.face(s,owner,c):'');
       return printed(c)?b('discover:'+i,art,'pickcard r'+c.rarity,
         'data-id="'+id+'" aria-label="'+safe(c.name+' '+(description||c.text))+'"'):picker(id,'discover:'+i)
     });
     layer.innerHTML='<div class="choiceSpread" id="discoveryCards">'+
       (canBack?b('choiceBack','','choiceBackground','aria-label="取消技能选择"'):'')+
       '<h2 id="discoveryTitle" class="choiceScroll"><span>'+label+'</span></h2>'+
       '<div class="offers discover" style="--choices:'+choices.length+'">'+(marin?[choices[1],choices[0],choices[2],choices[3]]:choices).join('')+'</div></div>'
   }
   layer.insertAdjacentHTML('beforeend',b('choicePeek','隐藏','choicePeek','aria-controls="discoveryCards" aria-expanded="true"'));
   return true
 }
 function back(){
   if(busy||!isMatch()||panels.length||run.s.choice?.side!==0||!E.cancelChoice(run.s))return;
   sel=null;endPress();save();drawBattle()
 }
 function input(s,layer,cmd,i){
   if(cmd==='choiceBack'){back();return true}
   if(layer.classList.contains('peeking'))return false;
   if(cmd==='graft'){select(s,layer,i);return true}
   if(cmd==='assemble'){
     const index=Number(layer.dataset.graft);
     if(Number.isInteger(index)&&s.choice.xParts&&s.choice.ids[index]!=null){
       layer.classList.add('decided');perform({type:'choose',index})
     }
     return true
   }
   if(layer.classList.contains('boardAim')){
     const j=cmd==='target'?E.boardTargets(s).indexOf(i):-1;
     if(j!==-1)perform({type:'choose',index:j});
     else if(cmd==='cancel')back();
     return true
   }
   return false
 }
 document.addEventListener('click',e=>{
   if(busy||panels.length||!isMatch()||run.s.choice?.side!==0||!e.target.closest('.battle')||
      e.target.closest('button')||!main.querySelector('.boardAim'))return;
   back()
 });
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!e.repeat)back()
 });
 return {rules,mount,input};
})();
