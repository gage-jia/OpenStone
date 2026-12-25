'use strict';
// node qa/ai/frontier.cjs new|sourceDirectory
// Controlled one-on-one probes. Measure progress, not wins. This does not
// assume that every legal attack is good. Keep distinct classes for attackers
// taking zero damage, favorable trades surviving an entire retaliation, and
// immediate one-sided deaths against large defenders.
const {load,playTurn,setup}=require('./fixture.cjs');
const E=load(process.argv[2]||'new');
const assert=require('node:assert/strict');
const rows={};
for(let ta=0;ta<=7;ta++)for(const th of [8,10,12,16,20,30])
for(const a of [1,2,3,4,6,7])for(const h of [1,2,3,4,5,6,7,8,10,12,15]){
  const type=!ta?'free':a>ta&&h>2*ta?'favorable':ta> a&&h<=ta&&th>2*a?'fatal':null;
  if(!type)continue;
  const stats=rows[type]??={n:0,attack:0,end:0};
  const {actions}=playTurn(E,{friends:[[a,h]],foes:[[ta,th,{guard:true}]]});
  stats.n++;stats[actions[0].type]++;
}
console.log('Single attacker',JSON.stringify(rows));
// One actual board, not seven independent re-creations. Both sides pass
// without playing any new cards to isolate the attack decision. Stop before
// killing the defender to avoid changing the value of the deathrattle.
const {s,p,q}=setup(E,{friends:[2200],foes:['TLC_467']});
const health=[q.board[0].hp];
for(let i=0;i<7;i++){
 assert.equal(s.active,p.side);
 p.hand=[];p.mana=0;
 let act=E.ai(s);assert(E.act(s,act));
 if(s.active===p.side)assert(E.act(s,{type:'end'}));
 health.push(q.board[0].hp);
 assert.equal(s.active,q.side);assert(E.act(s,{type:'end'}));
}
console.log('Stone HP each turn',health.join(' -> '));
