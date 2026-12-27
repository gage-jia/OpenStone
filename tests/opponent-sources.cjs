'use strict';
const E=require('../源码/exp-engine.cjs'), assert=require('node:assert/strict');
const id=k=>E.byCode(k).id,deck=cl=>({cl,main:[['TIME_053',30]],side:[],total:30});
const hand=id('DS1_233'),top=id('TIME_045'),past=id('TIME_053');
const dragon=E.library.find(c=>c.hp&&c.tribes.includes('龙')).id;
for (const side of [0,1]){
 for (const k of ['DAL_729','CORE_DAL_729','CFM_605','CORE_CFM_605','ETC_074','BAR_081']){
   const lady=k.endsWith('DAL_729'),spy=k.endsWith('CFM_605'),mixtape=k==='ETC_074',draw=k==='BAR_081';
   for(const ok of [false,true]){
     const s=E.constructedMatch('狂野',deck('牧师'),deck('牧师'),{first:side,seed:645});
     E.mulligan(s,[]);
     const p=s.p[side],q=s.p[1-side];
     q.hand=ok||!lady?[hand]:[];q.deck=ok||!draw?[top]:[];q.history=ok||!mixtape?[past]:[];
     p.hand=spy&&ok?[id(k),dragon]:[id(k)];p.mana=p.maxMana=10;
     const action=E.actions(s).find(a=>a.type==='play'&&a.index===0);
     assert(action&&E.act(s,action),k);
     if(!ok){assert(!s.choice,k);continue}
     const expected=lady?hand:mixtape?past:top;
     assert.deepEqual([...s.choice.ids],[expected],k);
     if(draw)E.effects[id(k)].play(s,p,q,null,false,p.board[0]);
     const a=E.ai(s);assert.equal(a.type,'choose',k);
     assert(E.act(s,a));assert(!s.choice);assert.equal(E.card(p.hand.at(-1)).code,E.card(expected).code,k);
     assert(E.card(p.hand.at(-1)).opponentCopy,k);
     assert.deepEqual([...q.deck],draw?[]:[top]);
     assert.deepEqual([...q.hand],draw?[hand,top]:[hand]);
   }
 }
}
console.log('Both sides: opponent hand, deck, history, matching draw and failed conditions passed.');
