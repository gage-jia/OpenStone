'use strict';
const assert = require('node:assert/strict');
const E = require('../源码/exp-engine.cjs');
const id = code => typeof code==='number' ? code : E.byCode(code).id;
const list = {total:30,cl:'术士',main:[['TIME_053',30]],side:[]};
function match(side=0){
 const s=E.constructedMatch('狂野',list,list,{first:side,seed:4});
 E.mulligan(s,[]);
 for(const p of s.p){
   p.hand=[];p.deck=Array(12).fill(id('TIME_053'));p.mana=p.maxMana=10;
 }
 s.events=[];return s;
}
function play(s,code,extra=[]){
 const p=s.p[s.active];p.hand=[id(code),...extra.map(id)];
 const a=E.actions(s).find(a=>a.type==='play'&&a.index===0);
 assert(a,code);
 E.act(s,a);
}
const arrivals=s=>Array.from(s.events).filter(e=>e.type==='deckIn');
const types=s=>Array.from(s.events,e=>e.type);
for(const side of [0,1]){
 for(const [code,token,n,enemy] of [
   ['TIME_025',2306,2],['TIME_026',2306,2],['TIME_027',2306,2],
   ['VAC_933',2232,6],['GDB_435',2003,3],['TLC_518',2242,3],
   ['AV_277','AV_316t4',4],['TTN_083','TTN_083t',4],['LOOT_106','LOOT_106t',5],
   ['AT_035','AT_035t',3,true],['WW_372','WW_372t',3,true],
   ['CAP_402','CAP_400t2t',1,true],['BOT_511','BOT_511t',1,true]
 ]){
   const s=match(side),dest=enemy?1-side:side;
   play(s,code);
   const moves=arrivals(s);
   assert.equal(moves.length,1,code);
   const [e]=moves;
   assert.equal(e.side,dest,code);assert.equal(e.placement,'shuffle',code);
   assert.equal(e.id,id(token),code);assert.equal(e.value,n,code);
   assert.equal(s.p[dest].deck.filter(k=>k===e.id).length,n,code);
   if(code==='TIME_025'||code==='VAC_933'){
     assert.equal(e.source,id(code));
     assert.equal(e.actor,s.p[side].board[0].uid);
     assert.equal(s.p[side].bShuffleCount,1);
   }
 }
 // A replacement draw may itself cast a spell, but is never part of the
 // preceding cast. Charging pirates land on the side that drew the token.
 const chain=match(side),p=chain.p[side];
 p.deck.push(2306,2232);
 E.draw(chain,p);
 assert.deepEqual(types(chain),['draw','summon','draw','damage','draw']);
 for(const i of [0,2]){
   assert(chain.events[i].cast);
   assert.equal(chain.events[i].effectCount,1);
 }
 assert.equal(chain.events[1].target,p.board[0].uid);
 assert(p.board[0].haste);assert.equal(p.board[0].id,2231);
 assert.equal(chain.events[3].target,p.uid);assert.equal(chain.events[3].value,3);
 assert.equal(p.hand.length,1);assert.equal(p.hand[0],id('TIME_053'));
 // A battlecry can cast an existing rift without drawing a replacement.
 for(const code of ['TIME_028','TIME_029']){
   const empty=match(side);play(empty,code);
   assert(!types(empty).includes('deckCast'));
   const s=match(side),p=s.p[side];
   p.deck.push(id('TIME_025t'));play(s,code);
   const index=types(s).indexOf('deckCast');
   assert(index>0);
   assert.equal(s.events[index].effectCount,1);
   assert.equal(s.events[index+1].type,'damage');
   assert.equal(s.events[index+1].value,3);
   assert(!types(s).includes('draw'));assert.equal(p.deck.length,12);
 }
 const overdraw=match(side),q=overdraw.p[side];
 q.hand=Array(10).fill(id('TIME_053'));q.deck.push(2232);E.draw(overdraw,q);
 assert.deepEqual(types(overdraw),['burn']);
 const plague=match(side);play(plague,'TTN_850');
 assert.equal(arrivals(plague).length,3);
 assert(arrivals(plague).every(e=>e.side!==side&&E.card(e.id).code.startsWith('TTN_450t')));
 const victim=plague.p[1-side];victim.deck=[id('TIME_053'),id('TTN_450t2')];
 plague.events=[];E.draw(plague,victim);
 assert.deepEqual(types(plague),['draw','damage','summon','draw','deckIn']);
 assert.equal(plague.events[0].effectCount,2);
 assert.equal(arrivals(plague)[0].side,victim.side);
 const capped=match(side);capped.p[side].deck=Array(59).fill(id('TIME_053'));
 play(capped,'TIME_025');assert.equal(arrivals(capped)[0].value,1);
 play(capped,'TIME_025');assert.equal(arrivals(capped).length,0);
 const sim=match(side);sim.sim=true;play(sim,'VAC_933');
 assert.equal(sim.events.length,0);assert.equal(sim.p[side].deck.length,18);
}
for(const [code,placement,count] of [
 ['TTN_922','shuffle',2],['WW_398','shuffle',3],['WORK_031','top',1],['TSC_908','bottom',3]
]){
 const s=match(1);
 play(s,code,['CS2_029','CS2_029','ICC_407']);
 const a=arrivals(s);assert.equal(a.length,1,code);
 const [e]=a;assert.equal(e.value,count);assert.equal(e.id,0);assert.equal(e.from,'hand');
 assert.equal(e.placement,placement);assert(!('source' in e||'actor' in e));
 assert(!e.text.includes(E.byCode('CS2_029').name));
}
// Pre-deal replacements must carry across a save, without exposing any
// private identities or turning a regular mulligan into a deck effect.
for(const [key,token,value] of [
 ['GDB_234',2972,7],['RLK_214',id('RLK_214t'),3],['KAR_096',0,5],
 ['JAIL_430',0,20],['JAIL_397',0,10],['JAIL_384',0,1],['DMF_254',0,4],['CATA_EVENT_110',0,6]
]){
 const foe={...list,main:[[key,1],['EDR_000',1],['ICC_407',1],['TIME_053',27]],
            side:key==='JAIL_397'?[['TIME_025',1,key]]:[]};
 const s=JSON.parse(JSON.stringify(E.constructedMatch('狂野',list,foe,{first:0,seed:11})));
 E.mulligan(s,[0,1]);assert(!('openingAdds' in s.p[1]));
 assert.deepEqual(arrivals(s).map(e=>[e.side,e.id,e.value]),[[1,token,value]],key);
}
const crowded=match(),hero=crowded.p[0];
for(let i=0;i<7;i++)E.summon(crowded,hero,id('ICC_407'));
crowded.events=[];hero.deck.push(2232);E.draw(crowded,hero);
assert.deepEqual(types(crowded),['draw','draw']);assert.equal(crowded.events[0].effectCount,0);
const gift=match(1);E.give(gift,gift.p[1],E.modifyCard(id('TIME_025'),{darkGift:10}));
assert.deepEqual(arrivals(gift).map(e=>[e.placement,e.id]),[['top',0]]);
const trade=match();trade.p[0].hand=[id('TOY_509')];
E.act(trade,{type:'trade',index:0});
assert(types(trade).includes('trade'));assert.equal(arrivals(trade).length,0);
const unrelated=match();play(unrelated,'CFM_637');assert.equal(arrivals(unrelated).length,0);
console.log('Deck arrivals, public and concealed inserts, deck casts and replacement draws passed.');
