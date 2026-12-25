// Offline practice entry only. Buttons construct repeatable board positions,
// then use the production action / animation paths. No access to real saves.
(()=>{
 const id=code=>E.byCode(code).id,deck=Array(30).fill(id('TIME_053'));
 const controls=document.createElement('aside');
 controls.className='tryoutControls';
 controls.innerHTML='<button value="reset">重置</button><nav><button value="local">我方奥秘</button><button value="rival">对方奥秘</button><button value="win">胜利</button><button value="loss">败北</button></nav>';
 document.body.appendChild(controls);
 const style=document.createElement('style');
 style.textContent=`
 .tryoutControls{position:fixed;pointer-events:none;inset:0;z-index:80;color:#fff1ca}
 .tryoutControls>button{position:absolute;top:max(6px,env(safe-area-inset-top));left:max(6px,env(safe-area-inset-left))}
 .tryoutControls nav{display:flex;position:absolute;bottom:max(5px,env(safe-area-inset-bottom));left:max(6px,env(safe-area-inset-left));gap:.8vh}
 .tryoutControls button{pointer-events:auto;color:inherit;min-height:8.6vh;padding:0 1.36vh;border-radius:1.3vh;background:linear-gradient(#604328,#281a18);box-shadow:inset 0 .35vh .65vh #ffdf9736,0 .55vh 1vh #08060b6e;border:1px solid #c49e69;font:bold clamp(11px,2.85vh,21px) system-ui}
 .tryoutControls button:active{filter:brightness(1.28)}
 .tryoutControls button:disabled{filter:saturate(.2);opacity:.6}
 body:has(.endGesture) .tryoutControls,body:has(main.result) .tryoutControls nav{display:none}
 `;
 document.head.appendChild(style);
 document.title='OpenStone · 结算与奥秘试玩';
 data.opt.music=false;options();
 function deal(stage){
   clearTimeout(aiTimer);RivalPlanner.stop();
   const side=+(stage==='loss'||stage==='rival');
   const s=E.create(deck,deck,{seed:701,job:'法师',enemyJob:'猎人',first:side});
   E.mulligan(s,[]);s.turn=14;
   run=data.run={mode:'underground',stage:'match',job:'法师',deck,s,choices:[],results:[],logs:[],opponents:[0],enemyJobs:['猎人']};
   for(const p of s.p){
     p.mana=p.maxMana=10;
     p.hand=[p.side?id('EX1_610'):2498,id('CS2_029'),id('EDR_852'),id('TIME_000')];
     for(const code of (p.side?['TLC_101','EDR_421','TIME_047']:['TIME_045','SC_408','GDB_105'])){
       const c=E.byCode(code);
       p.board.push({id:c.id,uid:s.next++,atk:c.atk,hp:c.hp,maxHp:c.hp,side:p.side,
         attacks:0,fresh:false,ready:p.side===side,stealth:!!c.stealth,windfury:!!c.windfury,reborn:!!c.reborn,poison:!!c.poison});
     }
   }
   if(stage==='loss')s.p[0].hp=4;
   if(!['local','loss'].includes(stage))s.p[0].secrets=[2499];
   if(stage!=='rival')s.p[1].secrets=[id('EX1_610')];
   page('match');clearTimeout(aiTimer);
   return s
 }
 controls.addEventListener('click',async e=>{
   const btn=e.target.closest('button');if(!btn)return;
   if(btn.value==='reset'){location.reload();return}
   if(busy)return;
   S.unlock();
   const stage=btn.value,s=deal(stage);
   const buttons=[...controls.querySelectorAll('nav button')];buttons.forEach(b=>b.disabled=true);
   try{
     await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
     if(stage==='win')await ArenaFinale.concede(1);
     else if(stage==='loss')await perform({type:'attack',from:s.p[1].board[1].uid,target:0});
     else await perform({type:'play',index:0});
   }finally{
     clearTimeout(aiTimer);
     buttons.forEach(b=>b.disabled=false)
   }
 });
 deal('board')
})();
