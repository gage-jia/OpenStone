// The no-save practice build alone loads this scene. Both speeds use the
// same three legal actions, including the real Battlecry and counterattack.
(()=>{
 const id=code=>E.byCode(code).id;
 const hand=['TIME_051','CORE_CS2_029','CORE_CS2_024','GAME_005'].map(id);
 const field=[['CORE_GVG_085','TIME_053'],['TIME_053','CORE_ETC_111','BE_725']];
 // Printed attack values, from left to right: 1, 4, 6, 9, 12.
 const strikers=['CORE_GVG_085','TIME_856','WW_421','BE_036','TIME_020'];
 const deck=Array.from({length:30},(_,i)=>id(['TIME_053','CORE_EX1_096','CORE_GVG_085'][i%3]));
 const tray=document.createElement('nav');
 tray.className='cadenceTray';
 tray.setAttribute('aria-label','战斗节奏对比');
 tray.innerHTML='<button value="normal" title="以新版节奏播放">新版</button>'+
   '<button value="classic" title="以原速播放">原速</button>'+
   '<button value="force" title="依次用 1、4、6、9、12 攻随从攻击敌方英雄">力度</button>'+
   '<button value="replay" title="重播当前节奏">重播</button>'+
   '<button value="manual" title="还原初始局面，自己拖牌">手动</button>';
 const css=document.createElement('style');
 css.textContent=`
 .cadenceTray{position:fixed;z-index:60;bottom:max(2.5vh,env(safe-area-inset-bottom));left:max(1.7vw,env(safe-area-inset-left));display:flex;gap:.65vh;align-items:center;padding:.8vh;border:1px solid #b09466;border-radius:1.65vh;background:linear-gradient(#46302b,#25181bd9 47%,#17111b);box-shadow:inset 0 0 0 .25vh #20150d,0 .45vh 1.2vh #140a07a6}
 .cadenceTray{max-width:calc(50vw - 12vh - max(1.7vw,env(safe-area-inset-left)))}
 .cadenceTray button{width:min(6.7vw,11.8vh);white-space:nowrap;height:clamp(32px,9.2vh,58px);border:1px solid #b88e53;border-radius:.95vh;background:linear-gradient(#795036,#513021 47%,#42251d 53%,#57351e);color:#ffedc8;box-shadow:inset 0 .29vh .25vh #ffdf9754,0 .36vh .5vh #0805069c;font:700 clamp(11px,min(2vw,3.14vh),21px)/1 var(--kai);text-shadow:0 .2vh .2vh #150e0a}
 .cadenceTray button[aria-pressed=true]{color:#fffbe1;background:radial-gradient(ellipse at 50% 100%,#217784,transparent 75%),linear-gradient(#214468,#14233a);border-color:#9dd7e5;box-shadow:inset 0 .24vh .34vh #aeedfa66,0 0 1vh #46d3ff75}
 .cadenceTray button[value=replay]{margin-left:1.1vh}
 .cadenceTray button:focus-visible{outline:.45vh solid #ffed91;outline-offset:.15vh}
 body:not(:has(main.match .battle)) .cadenceTray,body:has(.choiceLayer,.shade,.fanOpen,.handRead,.handFlight,.handAim,.endGesture) .cadenceTray{display:none}`;
 document.head.append(css);document.body.append(tray);
 document.title='OpenStone · 战斗节奏试玩';
 data.opt.music=false;options();
 function deal(force){
   clearTimeout(aiTimer);RivalPlanner.stop();
   const s=E.create(deck,deck,{job:'法师',enemyJob:'牧师',seed:21,first:0});
   E.mulligan(s,[]);s.turn=19;
   for(const pl of s.p){
     pl.turns=10-pl.side;pl.mana=pl.maxMana=10;
     pl.board=(force&&!pl.side?strikers:field[pl.side]).map(code=>{
       const {id,atk,hp,guard,shield}=E.byCode(code);
       return {id,uid:s.next++,side:pl.side,atk,hp,maxHp:hp,guard,shield,attacks:0,fresh:false,ready:!pl.side}
     })
   }
   const [p,q]=s.p;
   if(force)q.armor=10;
   p.hand=hand.slice();s.events=[];
   run=data.run={mode:'underground',stage:'match',job:p.job,deck,s,choices:[],results:[],logs:[],opponents:[0],enemyJobs:[q.job]};
   page('match');
   ExpMotion.preload(hand[0]);ExpMotion.preload(hand[1]);
   return s
 }
 let mode='normal',playing=false,pending=null;
 async function show(cmd){
   if(drag||panels.length||busy&&!playing)return;
   if(cmd==='manual'){if(mode==='force')mode='normal'}
   else if(cmd!=='replay')mode=cmd;
   for(const b of tray.children)if(b.value!=='replay')
     b.setAttribute('aria-pressed',b.value===mode||b.value==='manual'&&cmd==='manual');
   // If the player changes speed mid-strike, let that contact finish
   // before rebuilding. Never run two presentations against the same board.
   if(playing){pending=cmd;return}
   Motion.setPreviewPace(mode==='classic'?'classic':'normal');
   const force=mode==='force',s=deal(force);
   if(cmd==='manual')return;
   const [p,q]=s.p,melee=q.board[1].uid,spell=q.board[2].uid;
   const actions=force?p.board.map(u=>()=>({type:'attack',from:u.uid,target:1})):[
     ()=>({type:'play',index:0}),
     ()=>({type:'attack',from:p.board.at(-1).uid,target:melee}),
     ()=>({type:'play',index:0,target:spell})
   ];
   playing=true;main.inert=true;tray.setAttribute('aria-busy','true');
   try{
     for(const [i,action] of actions.entries()){
       await wait(i?175:380);
       if(pending||run?.s!==s||!isMatch()||panels.length||document.hidden)break;
       await perform(action());
       if(pending)break
     }
   }finally{
     playing=false;main.inert=false;tray.setAttribute('aria-busy','false');
     if(pending){const next=pending;pending=null;show(next)}
   }
 }
 tray.addEventListener('click',e=>{
   e.stopPropagation();
   const button=e.target.closest('button');
   if(button){S.unlock();show(button.value)}
 });
 if(document.hidden){
   document.addEventListener('visibilitychange',function start(){
     if(document.hidden)return;
     document.removeEventListener('visibilitychange',start);show('normal')
   })
 }else show('normal')
})();
