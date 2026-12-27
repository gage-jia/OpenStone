'use strict';
const assert=require('node:assert/strict');
const E=require('../源码/exp-engine.cjs');
const id=k=>E.byCode(k).id;
const filler={main:[['TIME_053',30]],cl:'法师',total:30,side:[]};
function fresh(side){
 const s=E.constructedMatch('狂野',filler,filler,{first:side,seed:641});E.mulligan(s,[]);
 for(const p of s.p){p.deck=Array(20).fill(id('TIME_053'));p.mana=p.maxMana=10;p.hand=[];p.follow=[]}
 return s;
}
function play(s,uid){
 const a=E.actions(s).find(a=>a.type==='play'&&a.index===0&&(!uid||a.target===uid));
 assert(a,JSON.stringify(E.actions(s).slice(0,2)));E.act(s,a)
}
function select(s,index=0){assert(s.choice);E.act(s,{type:'choose',index})}
for(const side of [0,1]){
 {
   const s=fresh(side),p=s.p[side],band=['CFM_790','LOOT_516','TID_714'].map(id);
   p.constructed.side.ETC_080=band;
   E.summon(s,p,id('LOE_077'));p.hand=[id('ETC_080')];play(s);select(s,1);
   assert.deepEqual(Array.from(s.choice.ids),[band[0],band[2]]);
   const copy=JSON.parse(JSON.stringify(s));select(copy,0);
   assert.deepEqual(copy.p[side].hand,[band[1],band[0]]);
   const pp=copy.p[side];pp.hand=[id('ETC_080')];play(copy);select(copy);
   assert(!copy.choice);assert.deepEqual(pp.hand,[band[2]])
 }
 {
   const s=fresh(side),p=s.p[side],deck=['CFM_790','LOOT_516','CFM_790','FIR_911','TIME_053'].map(id);
   p.deck=deck.slice();E.summon(s,p,id('LOE_077'));p.hand=[id('TID_714')];play(s);
   assert.deepEqual(Array.from(s.choice.ids),deck.slice(0,3));
   select(s,2);assert.deepEqual(Array.from(s.choice.ids),[deck[0],deck[1],deck[3]]);
   select(s,1);assert.deepEqual(p.deck,[deck[0],deck[3],deck[4],deck[2],deck[1]])
 }
 {
   const s=fresh(side),p=s.p[side];p.hand=[id('TIME_857')];play(s);
   for(let i=0;i<2;i++){
     assert.equal(s.choice.ids.length,3);
     select(s);const c=E.card(p.hand[i]);
     assert.equal(c.spellSchool,'ARCANE');assert.equal(c.cost,Math.max(0,E.byCode(c.code).cost-2))
   }
 }
 for(const hp of [10,4,3]){
   const s=fresh(side),p=s.p[side],q=s.p[1-side],u=E.summon(s,q,id('TIME_053'));
   u.hp=u.maxHp=hp;E.give(s,p,E.byCode('WW_348'),true);play(s,u.uid);
   if(hp>3)select(s);if(hp>5)select(s);
   assert(!s.choice);if(hp===10)assert.equal(u.hp,4);else assert.equal(q.board.length,0)
 }
 for(const patch of [{},{generated:true,cost:-1},{opponentCopy:true},{foil:true}]){
   const s=fresh(side),p=s.p[side],codes=['FIR_911','FIR_914','FIR_916'];
   p.hand=codes.map(k=>E.modifyCard(E.byCode(k),patch));
   for(const level of [2,3]){
     E.act(s,{type:'end'});E.act(s,{type:'end'});
     for(const [i,k] of codes.entries()){
       const c=E.card(p.hand[i]);assert.equal(c.code,k);assert.equal(c.aLevel||c.bLevel,level);
       if(patch.cost)assert.equal(c.cost,E.byCode(k).cost-1);
       if(patch.opponentCopy)assert(c.opponentCopy);
     }
     const next=JSON.parse(JSON.stringify(s)),n=next.p[side].hand.length;
     play(next);assert.equal(next.p[side].hand.length,n+level-1)
   }
   E.act(s,{type:'end'});assert(!p.hand.some(i=>codes.includes(E.card(i).code)))
 }
}
console.log('Both sides passed band exhaustion, ordered Dredge, past Arcane spells, Quickdraw and in-hand upgrades.')
for(const side of [0,1]){
 for(const c of E.library.filter(c=>c.constructedPool&&c.text?.includes('探底'))){
   const s=fresh(side),p=s.p[side],q=s.p[1-side],owner=c.code==='TID_700'?q:p;
   p.hand=[c.id];p.mana=25;
   owner.deck=['TSC_030','TSC_925t','TID_003','FIR_911'].map(id);
   play(s);
   if(c.code==='TSC_030'){
     assert.equal(p.board.length,2);continue
   }
   if(c.code==='TSC_070')continue;
   assert(s.choice,c.code);
   const selected=+['TSC_753','TSC_925','TID_003'].includes(c.code);
   select(s,selected);
   if(c.code==='TSC_642'||c.code==='TSC_654'){
     assert.equal(E.card(p.hand[0]).code,'TSC_030');continue
   }
   const top=E.card(owner.deck.at(-1));
   assert.equal(top.code,selected?'TSC_925t':'TSC_030',c.code);
   if(c.code==='TID_700')assert.equal(top.cost,6);
   if(c.code==='TSC_753')assert(top.payHp);
   if(c.code==='TSC_925'||c.code==='TID_003')assert.equal(p.board.length,2)
 }
 const s=fresh(side),p=s.p[side];p.hand=[id('TIME_704')];play(s);
 assert(s.choice);
 const lesson=s.choice.ids[0];select(s);assert.equal(E.card(p.hand[0]).payload,lesson);
}
console.log('Checked all installed Dredge cards and historical student lessons.')
for(const n of [1,2,3]){
 const s=fresh(0),p=s.p[0],deck=['CFM_790','LOOT_516','FIR_911'].map(id).slice(0,n);
 p.deck=deck.slice();E.summon(s,p,id('LOE_077'));p.hand=[id('TID_714')];play(s);select(s);
 assert.deepEqual(Array.from(s.choice?.ids||[]),deck.slice(1));
}
