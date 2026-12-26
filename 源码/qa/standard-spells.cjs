'use strict';
const assert=require('node:assert/strict');
const E=require('../exp-engine.cjs'),lists=require('../constructed.json').标准.decks,I=k=>E.byCode(k).id;
const sample=E.constructedMatch('标准',lists[3],lists[15],{seed:119,first:0});
E.mulligan(sample,[]);
function scenario(){
 const s=structuredClone(sample),[p,q]=s.p;
 s.active=0;s.choice=null;s.pending=[];
 for(const side of [p,q])Object.assign(side,{follow:[],hand:[],board:[],deck:Array(19).fill(I('CS2_029')),mana:50,maxMana:50});
 function play(k,target){
   p.hand.unshift(typeof k==='number'?k:I(k));
   const a=E.actions(s).find(a=>a.type==='play'&&a.index===0&&(!target||a.target===target.uid));
   assert.ok(a&&E.act(s,a),k);
 }
 const add=(side,k='CS2_182')=>E.summon(s,side,I(k));
 const pick=()=>assert.ok(E.act(s,{type:'choose',index:0}));
 return {s,p,q,play,add,pick};
}
{
 const {s,p,play,pick}=scenario();
 play('TIME_448');pick();pick();assert.equal(p.hand.length,2);
 for(const i of p.hand)assert.ok(E.card(i).costDelta===-2);
}
{
 const {s,p,play,add}=scenario();
 const u=add(p);add(p);const before=u.atk;
 play('CATA_138',u);assert.equal(u.atk,before+2);
 play('JAIL_876',u);E.settle(s);u.dead=true;E.settle(s);
 assert.equal(p.board.length,3);assert.ok(p.board.slice(-2).every(u=>E.card(u.id).cost===4));
 play('MEND_805');assert.equal(E.card(p.hand[0]).atk,before+3);
}
{
 const {s,q,add,play}=scenario();
 const body=add(q);play('CATA_215',body);
 assert.equal(q.hand.length,1);assert.equal(q.follow[0].kind.lockUntil,q.turns+2);
 E.act(s,{type:'end'});assert.ok(!E.actions(s).some(a=>a.type==='play'&&a.index===0));
}
{
 const {s,p,play,pick}=scenario();
 play('TLC_446');
 for(let i=0;i<6;i++)play(E.modifyCard(I('CS2_182'),{temporary:true}));
 assert.equal(p.quest,null);assert.equal(p.hand[0],I('TLC_446t'));
 p.board=[];p.hand=[];play('TLC_446t');
 E.give(s,p,I('CS2_182'));
 const a=E.actions(s).find(a=>a.type==='location');assert.ok(a&&E.act(s,a));pick();
 assert.equal(p.hand.length,0);assert.equal(p.board.length,3);
 assert.ok(!E.actions(s).some(a=>a.type==='location'));
}
{
 const {s,p,play}=scenario();play('END_017');
 for(let i=0;i<10;i++)E.give(s,p,I('CS2_182'));
 assert.equal(p.quest.n,1);
 p.hand=[];E.settle(s);
 assert.equal(p.hand[0],I('END_017t'));
}
console.log('PASS two-part quest and temporary quest, token choices, discounts, lock, buffs and deathrattles');
