// Deterministic practice positions. Only the practice bundle contains this code.
(()=>{
 const id=code=>E.byCode(code).id,deck=Array(30).fill(id('TIME_053'));
 const classes=['潜行者','法师','猎人','德鲁伊','圣骑士','萨满祭司','牧师','战士','术士','恶魔猎手','死亡骑士'];
 const controls=document.createElement('nav');
 controls.className='powerTrial';
 controls.innerHTML='<button value="reset">重置</button><button value="attack">武器攻击</button><button value="next">换职业</button><button value="bless">灌注</button>';
 const css=document.createElement('style');
 css.textContent=`
 .powerTrial{display:flex;gap:.9vh;position:fixed;left:max(8px,env(safe-area-inset-left));bottom:max(7px,env(safe-area-inset-bottom));z-index:60}
 .powerTrial button{background:linear-gradient(#66503d,#271911);color:#fff4ce;border:1px solid #b28b4e;border-radius:1vh;min-height:8.4vh;padding:0 1.57vh;font:600 clamp(11px,2.77vh,20px) system-ui;box-shadow:inset 0 .35vh .5vh #ffdf9760,0 .5vh .7vh #08060b87}
 .powerTrial button:active{filter:brightness(1.3)}
 body:has(.endGesture,.choiceLayer,.shade) .powerTrial{display:none}
 `;
 document.head.append(css);document.body.append(controls);
 document.title='OpenStone · 技能与手牌试玩';
 data.opt.music=false;options();
 function deal(job){
   clearTimeout(aiTimer);RivalPlanner.stop();
   const s=E.create(deck,deck,{seed:534,job,enemyJob:'潜行者',first:0});
   E.mulligan(s,[]);
   s.turn=15;
   for(const p of s.p){p.mana=p.maxMana=10;p.board=[]}
   const p=s.p[0];
   p.hand=[id('TOY_810')];
   E.act(s,{type:'play',index:0});p.mana=10;
   p.hand=['TIME_053','EDR_852','EDR_518','EDR_000'].map(id);
   run=data.run={mode:'underground',stage:'match',job,deck,s,choices:[],results:[],logs:[],opponents:[0],enemyJobs:['潜行者']};
   page('match');clearTimeout(aiTimer);
 }
 controls.addEventListener('click',e=>{
   const key=e.target.closest('button')?.value;
   if(!key||busy||panels.length)return;
   S.unlock();
   if(key==='reset'||!isMatch())return deal(classes[0]);
   const p=run.s.p[0],index=classes.indexOf(p.job);
   if(key==='next')return deal(classes[(index+1)%classes.length]);
   if(key==='attack'){
     const a=E.actions(run.s).find(a=>a.type==='attack'&&a.from===0&&a.target===1);
     if(a&&p.weapon?.id===id('TOY_810'))return perform(a);
     say('点重置可再试一次武器攻击');return
   }
   // Start with a class that supports Imbue. Use an actual battlecry.
   if(index<1||index>6)deal('法师');
   const hand=run.s.p[0].hand;
   const position=hand.findIndex(c=>['EDR_852','EDR_518'].includes(C(c).code));
   const a=E.actions(run.s).find(a=>a.type==='play'&&a.index===position);
   if(a)return perform(a);
   say('点换职业可体验其他技能')
 });
 deal(classes[0])
})();
