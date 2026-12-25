// These isolated practice hands exercise the same choices as a live match.
(()=>{
 const id=k=>E.byCode(k).id,deck=Array(30).fill(id('CORE_GVG_085'));
 const scenes=[
   ['拼装','死亡骑士',['BE_571','BE_740','CORE_EX1_096']],
   ['古神','牧师',['BE_784','BE_012','WW_393','GAME_005']],
   ['宝藏','潜行者',['VAC_702','GAME_005']],
   ['衍生牌','法师',['GAME_005','VAC_323','WORK_017','WW_393']],
   ['攻击','法师',['CORE_CS2_029','EX1_279','CORE_GVG_085']]
 ];
 const controls=document.createElement('nav');
 controls.className='labTray';
 controls.innerHTML=scenes.map(([name],i)=>'<button value="'+i+'">'+name+'</button>').join('');
 const css=document.createElement('style');
 css.textContent='.labTray{display:flex;gap:.7vh;position:fixed;bottom:3vh;left:max(env(safe-area-inset-left),1.9vw);z-index:60}.labTray button{font:700 2.9vh/1 var(--kai);height:8.6vh;padding:0 1.43vh;background:#2c1912de;color:#ffe3ad;border:.34vh ridge #b99454;border-radius:1vh}.labTray button[aria-pressed=true]{box-shadow:0 0 1.25vh #65c6ff;border-color:#c0eeff}body:has(.choiceLayer,.shade,.fanOpen,.handRead,.endGesture,.handFlight) .labTray{display:none}';
 document.head.append(css);document.body.append(controls);
 document.title='OpenStone · 拼装与技能试玩';
 data.opt.music=false;options();
 function deal(i){
   if(busy||panels.length||drag)return;
   clearTimeout(aiTimer);RivalPlanner.stop();
   for(const el of controls.children)el.setAttribute('aria-pressed',+el.value===i);
   const [,job,hand]=scenes[i],s=E.create(deck,deck,{job,enemyJob:'猎人',seed:77271,first:0});
   E.mulligan(s,[]);s.turn=17;
   const [p,q]=s.p;
   for(const pl of s.p){pl.board=[];pl.follow=[];pl.mana=pl.maxMana=10}
   p.hand=hand.map(id);
   const put=(owner,k,extra={})=>{
     const c=E.byCode(k);
     owner.board.push({id:c.id,uid:s.next++,atk:c.atk,hp:c.hp,maxHp:c.hp,side:owner.side,
       attacks:0,ready:!owner.side,fresh:false,...extra})
   };
   if(i===1){
     put(p,'BE_017');put(p,'CORE_EX1_096');put(p,'TTN_075');
     p.xUnitMana=19;p.xRattlesBorn=1
   }
   if(i===4)for(const [k,atk] of [['TIME_053',1],['WW_333',4],['TTN_833',7],['CORE_EX1_414',10]])put(p,k,{atk});
   for(const k of ['WW_333','TTN_039','VAC_532'])put(q,k);
   q.board[0].hp=3;q.board[0].maxHp=Math.max(3,q.board[0].maxHp);
   s.events=[];run=data.run={mode:'underground',stage:'match',job,deck,s,choices:[],results:[],logs:[],opponents:[0],enemyJobs:['猎人']};
   page('match');clearTimeout(aiTimer);
   if(i===0||i===2)perform(E.actions(s).find(a=>a.type==='play'&&a.index===0))
 }
 controls.addEventListener('click',e=>{
   const el=e.target.closest('button');if(el){S.unlock();deal(+el.value)}
 });
 deal(0)
})();
