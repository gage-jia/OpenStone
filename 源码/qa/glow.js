// Compare the same hand with zero or one Shred in the deck. Real plays
// use the normal action path. No practice records enter the season save.
(()=>{
 const id=k=>E.byCode(k).id;
 const controls=document.createElement('nav');
 controls.className='riftTrial';
 controls.innerHTML='<span aria-live="polite"></span><button value="one">有撕裂</button><button value="none">无撕裂</button><button value="reset">从洗牌开始</button>';
 const style=document.createElement('style');
 style.textContent=`.riftTrial{display:flex;align-items:center;gap:1vh;position:fixed;bottom:max(8px,env(safe-area-inset-bottom));left:max(9px,env(safe-area-inset-left));z-index:66;color:#ffefcf;font-size:clamp(11px,2.7vh,18px)}
 .riftTrial span{padding:.65vh 1.3vh;background:#180c06d9;border-radius:1vh}.riftTrial button{border:1px solid #ce9c53;border-radius:1vh;color:#fff3ce;padding:1.45vh 1.8vh;font:inherit;background:linear-gradient(#654329,#28170f)}
 body:has(.shade,.endGesture,.choiceLayer,.fanOpen) .riftTrial{display:none}`;
 document.head.append(style);document.body.append(controls);document.title='OpenStone · 手牌黄光试玩';
 data.opt.music=false;options();
 const update=()=>{
   const p=run?.s?.p[0];if(!p)return;
   const amount=p.deck.filter(k=>E.sameCard(k,id('TIME_025t'))).length;
   controls.querySelector('span').textContent='牌库中有 '+amount+' 张时空撕裂'
 };
 function deal(mode){
   clearTimeout(aiTimer);RivalPlanner.stop();
   const deck=Array(30).fill(id('CORE_GVG_085'));
   const s=E.create(deck,deck,{seed:912,job:'术士',enemyJob:'猎人',first:0});
   E.mulligan(s,[]);s.turn=19;
   const p=s.p[0];p.mana=p.maxMana=10;p.board=[];p.follow=[];
   p.hand=['TIME_029','TIME_028','CORE_GVG_085'].map(id);
   if(mode==='reset')p.hand.unshift(id('TIME_025'));
   if(mode==='one')p.deck.unshift(id('TIME_025t'));
   run=data.run={mode:'underground',stage:'match',job:p.job,deck,s,choices:[],results:[],logs:[],opponents:[0],enemyJobs:['猎人']};
   page('match');clearTimeout(aiTimer);update()
 }
 controls.addEventListener('click',e=>{
   const mode=e.target.closest('button')?.value;
   if(!mode||panels.length||busy)return;
   S.unlock();deal(mode)
 });
 new MutationObserver(update).observe(main,{childList:true});
 deal('one')
})();
