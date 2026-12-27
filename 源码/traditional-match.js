// A constructed match has its own save slot. Only the existing battle view,
// card engine and offline opponent are shared with an arena run.
globalThis.CONSTRUCTED=/*BUILTIN_DECKS*/{};
globalThis.startConstructed=function(mode,idx){
 if(busy||view!=='constructed')return;
 const saved=data.constructedRun?.constructed;
 const selected=data.userDecks?.find(d=>d.mode===mode&&d.idx===idx);
 if(mode==null||saved?.mode===mode&&saved.idx===idx&&data.constructedRun.s&&saved.list===JSON.stringify(selected)){
   if(!data.constructedRun?.s)return;
   run=data.constructedRun;
 }else{
   const sets=CONSTRUCTED[mode].decks,deck=data.userDecks?.find(d=>d.mode===mode&&d.idx===idx);
   if(!deck)return;
   const issue=DeckBook.check(deck);if(issue)return say(issue);
   const last=data.lastConstructed?.[mode],other=sets.filter(d=>d!==deck&&d.idx!==last);
   const rival=other[Math.floor(Math.random()*other.length)];
   const style=/海盗|快攻|激怒|走A|号角|机械|光环/.test(rival.name)?1:/宇宙|控制|血DK|护甲|百甲|冰箱/.test(rival.name)?2:/奇迹|任务|战吼|野猪|爆牌/.test(rival.name)?3:0;
   const next=E.constructedMatch(mode,deck,rival,{style});
   (data.lastConstructed??={})[mode]=rival.idx;
   run={mode:'constructed',constructed:{mode,idx,enemyIdx:rival.idx,name:deck.name,job:deck.cl,list:JSON.stringify(deck)},job:deck.cl,
     deck:next.p[0].constructed.main,enemyJobs:[rival.cl],opponents:[style],stage:'match',
     results:[],logs:[],choices:[],s:next};
   save();
 }
 page('match');
 if(run.s.phase==='battle')queueAI();
};
globalThis.finishConstructed=function(winner){
 if(!run?.constructed||!run.s)return;
 const {mode,idx,enemyIdx}=run.constructed;
 const decks=CONSTRUCTED[mode].decks;
 const history=data.constructedHistory??=[];
 const name=run.constructed.name||decks[idx]?.name||run.job;
 const earned=Ladder.settle(Ladder.current(),mode,winner);
 history.unshift({mode,idx,enemyIdx,name,job:run.job,winner,...earned,turn:run.s.turn,at:Date.now()});
 data.constructedHistory=history.slice(0,50);
 data.constructedRun=null;
 run=data.run;
 save();
 Constructed.open(mode,idx);
 say((winner===0?'胜利':winner===1?'败北':'平局')+' · '+earned.rank+(earned.coins?'　+'+earned.coins+' 金币':''));
};
