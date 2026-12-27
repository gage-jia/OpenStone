// The presentation observes the committed match. No additional simulation,
// persistent state or timeouts that can advance a turn.
const Harbor=(()=>{
 const live=()=>!!data.opt.motion&&!document.hidden;
 const names=['lamp','shard'];
 function docks(){
   return names.map((name,i)=>b('noop','','dockProp '+name,'data-dock="'+name+'" aria-label="'+(i?'点亮烛光':'转动望远镜')+'"')).join('')
 }
 function pile(p){
   const len=p.deck.length;
   if(!len&&!p.advNoDeck){
     const next=(p.fatigue||0)+1;
     return b(p.side?'who:1':'remain',Fatigue.slot(next),'pile spentPile depleted',
       'aria-label="牌库已空，下次疲劳 '+next+' 点"')
   }
   return b(p.side?'who:1':'remain','<i>'+len+'</i>','pile'+(!len?' spentPile':''),'aria-label="剩余牌库 '+len+'" style="--depth:'+Math.max(.15,Math.min(1,len/24))+'"')
 }
 function crystalState(p,i){return i<p.mana?'lit':i<p.maxMana?'spent':'sleep'}
 function crystals(p){
   const n=Math.max(10,p.maxMana,p.mana);
   return Array.from({length:n},(_,i)=>'<i class="'+crystalState(p,i)+'"></i>').join('')
 }
 function bank(p){
   return '<div class="tideBank" aria-label="可用法力 '+p.mana+'，上限 '+p.maxMana+'"><b class="manaCount">'+p.mana+'/'+p.maxMana+'</b><span class="tideGlass">'+crystals(p)+'</span><strong class="fraction"><i>'+p.mana+'</i><i>'+p.maxMana+'</i></strong></div>'
 }
 function spend(count,p,speed){
   const row=count.parentElement.querySelector('.tideGlass');
   count.textContent=p.mana+'/'+p.maxMana;
   count.parentElement.querySelectorAll('.fraction i').forEach((i,k)=>i.textContent=k?p.maxMana:p.mana);
   count.parentElement.setAttribute('aria-label','可用法力 '+p.mana+'，上限 '+p.maxMana);
   if(!row)return;
   const prev=row.querySelectorAll('.lit').length;
   // Keep unchanged mana gems and their backing layers alive.
   if(row.childElementCount!==Math.max(10,p.maxMana,p.mana))row.innerHTML=crystals(p);
   else for(let i=0;i<row.childElementCount;i++){
     const cell=row.children[i],state=crystalState(p,i);
     if(cell.className!==state)cell.className=state
   }
   for(let i=prev-1;i>=p.mana&&i>=0;i--){
     row.children[i]?.animate([{filter:'brightness(4)',transform:'scale(1.18)'},{filter:'none',transform:'scale(1)'}],
       {duration:240*speed,delay:(prev-i-1)*22*speed})
   }
 }
 function banner(message,speed=1){
   if(!live())return;
   const enemy=message.includes('对手'),secret=message.includes('奥秘');
   if(message==='你的回合'){
     const sun=document.createElement('div');
     sun.className='dawn';sun.setAttribute('aria-label',message);
     sun.innerHTML='<i></i><b></b>';
     sun.style.setProperty('--dur',1340*speed+'ms');
     fx.querySelector('.dawn')?.remove();fx.append(sun);
     setTimeout(()=>sun.remove(),1350*speed);return
   }
   const el=document.createElement('div');
   el.className='watchFlag'+(enemy?' other':'')+(secret?' oracle':'');
   el.innerHTML='<i></i><div><span>'+message+'</span></div><i></i>';
   el.style.setProperty('--dur',Math.round(730*speed)+'ms');
   fx.querySelector('.watchFlag')?.remove();
   fx.append(el);
   setTimeout(()=>el.remove(),Math.round(800*speed))
 }
 // The sigil starts at the secret socket, blooms over the middle seam and
 // recedes while its real card is still readable on the left of the board.
 async function reveal(card,side,speed=1){
   if(!live()){card.remove();return}
   const origin=$('.h'+side+' .conditionToken.secret');
   const pane=document.createElement('div');
   pane.className='secretFlare';pane.setAttribute('aria-label','奥秘');
   const marks=['M-7 0L1 11 8 0 3 2V-6H-4V3Z','M-7 8L-4-7 7-1 1 7-4 0','M-7-6L0 0 7-6V6L3 9V3L-7 9Z','M-6 6V-4L0-8 6-4V6L0 2V-2','M-7 0L0 8 7 0 2-5-2-5Z'];
   const ring=Array.from({length:22},(_,i)=>'<path transform="rotate('+(360*i/22)+') translate(0 -89)" d="'+marks[i%marks.length]+'"/>').join('');
   pane.innerHTML='<div class="secretGlyph">'+
     '<svg viewBox="-160 -160 320 320" fill="none" stroke="#ffe9ff" stroke-width="2" aria-hidden="true">'+
      '<circle r="118"/><circle r="78"/><circle r="102"/>'+
      '<path d="M-91 78 A92 66 21 1 1 60 12M76 43 A76 98 29 1 0 -31 -68"/>'+
      '<g fill="#fff5ff" stroke-width="2.4">'+ring+
       '<path d="M-126 0L-107-3 -102-18 -97-2 -83 0 -99 4 -102 15 -106 4ZM122-17L129-6 143-1 128 4 122 16 120 4 109 0 120-4ZM-24-135V-99M-27-124L-21-129 -11-124 -21-119Z"/>'+
      '</g></svg><i></i></div><div class="secretSash"></div>';
   card.classList.add('secretRead');
   fx.append(pane);
   S.fx('shield');
   const t=Math.max(.35,speed),duration=2810*t;
   if(origin)origin.animate([{filter:'brightness(1)'},{filter:'brightness(3.8)',offset:.22},{opacity:0}],{duration:420*t,fill:'forwards'});
   pane.animate([{transform:'scale(.16)',opacity:0},{transform:'scale(1.41)',opacity:1,offset:.087},
    {transform:'scale(.89)',offset:.15},{transform:'scale(1)',offset:.23},{transform:'scale(1)',opacity:1,offset:.81},
    {transform:'scale(.43)',opacity:.97,offset:.9},{transform:'scale(.09)',opacity:0}],
    {duration,easing:'linear',fill:'both'});
   pane.firstElementChild.firstElementChild.animate([{transform:'rotate(-14deg)'},{transform:'rotate(24deg)'}],{duration,fill:'both'});
   card.animate([{transform:'translate(-83%,-50%) scale(.72)',opacity:0},
     {transform:'translate(-50%,-50%) scale(1.05)',opacity:1,offset:.14},
     {transform:'translate(-50%,-50%) scale(1)',opacity:1,offset:.23},
     {transform:'translate(-50%,-50%) scale(1)',opacity:1,offset:.9},
     {transform:'translate(-50%,-50%) scale(.88)',opacity:0}],
     {duration:1680*t,delay:1280*t,fill:'both'});
   await wait(2960*t);
   card.remove();pane.remove();
 }
 function newWatch(n,speed){
   if(!live())return;
   const gems=$$('.h'+n+' .tideGlass .lit');
   for(const [i,gem] of gems.entries()){
     gem.animate([{transform:'scale(.4)',opacity:.5},{transform:'scale(1.3)',filter:'brightness(2.5)',offset:.63},{transform:'scale(1)',opacity:1}],
      {duration:245*speed,delay:34*i*speed,fill:'backwards'});
   }
   if(!n)S.fx('glass');
   if(!n)banner('你的回合',Math.min(1,speed||1))
 }
 document.addEventListener('click',e=>{
   const el=e.target.closest('.dockProp');
   if(!el||busy||drag||sel||panels.length||!isMatch())return;
   const lamp=el.dataset.dock==='lamp';
   S.fx(lamp?'lamp':'glass');if(!live()||el.getAnimations().length)return;
   el.animate([{opacity:.5},{opacity:1,transform:'scale(1.75)',offset:.26},{opacity:.25}],{duration:660});
   const p=locate(el);
   for(let i=0;i<10;i++){
     const spark=document.createElement('i');spark.className='seaDust'+(lamp?' gold':'');
     spark.style.left=p.x+'px';spark.style.top=p.y+'px';fx.append(spark);
     const x=(i*17%23-11),y=(i*13%18+4)*(lamp?1:-1);
     const a=spark.animate([{transform:'scale(.1)',opacity:0},{opacity:1,offset:.2},{transform:'translate('+x+'cqh,'+y+'cqh) rotate(170deg)',opacity:0}],
       {duration:560+27*i,delay:i*18,fill:'both',easing:'ease-out'});
     a.finished.catch(()=>{}).then(()=>spark.remove())
   }
 });
 return {pile,bank,docks,spend,banner,newWatch,reveal};
})();
