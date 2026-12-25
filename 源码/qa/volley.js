// Loaded only in the no-save practice build. Replay by dealing the same
// opening position. The ordinary rules determine every hit and its target.
(()=>{
 const id=k=>E.byCode(k).id;
 const miner='WW_426',fire='CORE_CS2_029',ice='CORE_CS2_024',bot='CORE_GVG_085';
 const field=['CORE_ETC_111','WW_002','BE_725','WW_421'];
 const fragile=['CORE_EX1_096','TIME_053','WW_333','VAC_532'];
 const deck=Array.from({length:30},(_,i)=>[bot,'TIME_053','CORE_EX1_096'][i%3]).map(id);
 const scenes=[
   // At 09:08 the mage holds eight cards and has already excavated twice.
   {name:'连射',job:'法师',enemy:field,seed:3166961,play:1,
    hand:['TTN_458',miner,'TTN_478','TIME_053','GAME_005','CORE_EX1_096',ice,fire]},
   {name:'破盾',job:'法师',enemy:[bot],seed:3,play:0,hand:[miner,ice,'TTN_478',fire]},
   {name:'群伤',job:'死亡骑士',enemy:fragile,play:0,hand:['BE_283',bot,'TTN_458','TIME_053']},
   {name:'法术',job:'恶魔猎手',enemy:fragile.slice(0,3),play:0,hand:['WW_405',bot,'TTN_458','TIME_053']},
   {name:'拖牌',job:'法师',enemy:field,seed:3166961,
    hand:[miner,'TTN_458','TTN_478','TIME_053','GAME_005',bot,ice,fire]}
 ];
 const tray=document.createElement('nav');
 tray.className='volleyTray';
 tray.setAttribute('aria-label','连续命中试玩，点当前场景可重播');
 tray.innerHTML=scenes.map(({name},i)=>'<button type="button" value="'+i+'">'+name+'</button>').join('');
 const css=document.createElement('style');
 css.textContent=`
 .volleyTray{display:flex;gap:.7vh;position:fixed;bottom:max(2.7vh,env(safe-area-inset-bottom));left:max(1.7vw,env(safe-area-inset-left));z-index:60}
 .volleyTray button{width:min(10.9vh,6.8vw);height:8.55vh;padding:0;border:1px solid #bd9559;border-radius:1vh;background:linear-gradient(#65422c,#241610);box-shadow:inset 0 .27vh .38vh #ffdf9759,0 .4vh 1vh #09060697;color:#fff1c7;font:700 clamp(11px,2.93vh,21px)/1 var(--kai)}
 .volleyTray button[aria-pressed=true]{color:#fff9e1;border-color:#adebff;box-shadow:inset 0 0 1.2vh #5ab0df68,0 0 1vh #54bfff;background:linear-gradient(#254968,#152033)}
 .volleyTray button:active{filter:brightness(1.32)}
 .volleyTray[aria-busy=true]{pointer-events:none;opacity:.65}
 body:not(:has(main.match .battle)) .volleyTray,body:has(.choiceLayer,.shade,.fanOpen,.handRead,.handFlight,.handAim,.endGesture) .volleyTray{display:none}`;
 document.head.append(css);document.body.append(tray);
 document.title='OpenStone · 连续命中试玩';
 data.opt.music=false;options();
 async function deal(i){
   if(busy||panels.length||drag)return;
   clearTimeout(aiTimer);RivalPlanner.stop();
   const {job,seed=1,hand,enemy,play}=scenes[i];
   for(const button of tray.children)button.setAttribute('aria-pressed',+button.value===i);
   const s=E.create(deck,deck,{job,enemyJob:'德鲁伊',seed:77271,first:0});
   E.mulligan(s,[]);s.turn=19;
   const [p,q]=s.p;
   for(const pl of s.p){pl.board=[];pl.follow=[];pl.mana=pl.maxMana=10;pl.turns=10-pl.side}
   p.hand=hand.map(id);
   if(job==='死亡骑士')p.corpses=4;
   if(enemy===field){p.hp=23;p.xDigs=2;q.hp=26;q.armor=1}
   const put=(owner,code)=>{
     const {id,atk,hp,guard,shield,rush}=E.byCode(code);
     owner.board.push({id,uid:s.next++,side:owner.side,atk,hp:code==='BE_725'?2:hp,maxHp:hp,
       guard,shield,rush,attacks:0,fresh:false,ready:!owner.side})
   };
   for(const code of enemy)put(q,code);
   if(play==null)for(const code of ['WW_333','TIME_053'])put(p,code);
   s.seed=seed;s.events=[];
   run=data.run={mode:'underground',stage:'match',job,deck,s,choices:[],results:[],logs:[],opponents:[0],enemyJobs:[q.job]};
   page('match');clearTimeout(aiTimer);
   if(play==null)return;
   tray.setAttribute('aria-busy','true');
   try{
     ExpMotion.preload(p.hand[play]);
     await perform(E.actions(s).find(a=>a.type==='play'&&a.index===play))
   }finally{tray.setAttribute('aria-busy','false')}
 }
 tray.addEventListener('click',e=>{
   e.stopPropagation();
   const button=e.target.closest('button');
   if(button){S.unlock();deal(+button.value)}
 });
 if(document.hidden){
   document.addEventListener('visibilitychange',function start(){
     if(document.hidden)return;
     document.removeEventListener('visibilitychange',start);deal(0)
   })
 }else deal(0)
})();
