// Run against the compiled season without a browser: node qa/exp-highlight.cjs
const assert=require('node:assert/strict');
const {fresh,c,act,E}=require('./exp-units.cjs');
const id=k=>c(k).id;
const set=(p,...ks)=>{p.hand=ks.map(k=>typeof k==='string'?id(k):k);p.follow=[]};
const hint=(s,i=0)=>E.handHighlight(s,s.p[0],i);
const play=(s,index=0,target=null)=>act(s,{type:'play',index,target});
const round=s=>{act(s,{type:'end'});act(s,{type:'end'})};
const save=s=>JSON.parse(JSON.stringify(s));
const now=(s,expected)=>assert.deepEqual(s.p[0].hand.map((_,i)=>hint(s,i)),expected);
let n=0;
function test(title,fn){
 try{fn();n++;console.log('PASS',title)}
 catch(e){process.exitCode=1;console.error('FAIL',title,e.stack)}
}
test('TIME_029 / TIME_028 draw from the same rift pool and consume exactly one',()=>{
 let s=fresh('术士'),p=s.p[0];
 set(p,'TIME_025','TIME_029','TIME_028','TIME_029');
 now(s,[false,false,false,false]);
 play(s);s=save(s);p=s.p[0];
 const count=()=>p.deck.filter(k=>E.sameCard(k,id('TIME_025t'))).length;
 assert.equal(count(),2);now(s,[true,true,true]);
 const hp=p.hp+p.armor;
 play(s);assert.equal(count(),1);assert.equal(hp-p.hp-p.armor,3);
 assert.equal(p.board.filter(v=>E.card(v.id).code==='TIME_029').length,2);
 now(s,[true,true]);play(s);assert.equal(count(),0);
 assert.equal(p.board.at(-1).atk,c('TIME_028').atk+3);assert.equal(p.board.at(-1).hp,c('TIME_028').hp+3);
 now(s,[false]);play(s);assert.equal(p.board.filter(v=>E.card(v.id).code==='TIME_029').length,3)
});
test('Printed, original, golden, and modified versions of the rift agree',()=>{
 for(const k of [2306,id('TIME_025t'),id('TIME_025t')+5000,E.modifyCard(id('TIME_025t'),{setCost:1})]){
  const s=fresh('术士'),p=s.p[0];set(p,'TIME_029');p.deck=[k];
  assert(hint(s));play(s);assert.equal(p.deck.length,0);assert.equal(p.board.length,2)
 }
});
test('A rift in hand, discard pile, or opponent deck does not count. Drawing the last rift extinguishes both hints',()=>{
 const s=fresh('术士'),[p,q]=s.p;
 set(p,'TIME_028','TIME_029','TIME_025t');q.deck.push(id('TIME_025t'));p.history.push(id('TIME_025t'));now(s,[false,false,false]);
 p.deck.push(id('CORE_GVG_085'),id('TIME_025t'));now(s,[true,true,false]);E.draw(s,p);now(s,[false,false,false,false]);
 assert.equal(E.card(p.hand.at(-1)).code,'CORE_GVG_085')
});
test('Another dragon is required. A targeted bonus also needs a legal target',()=>{
 const s=fresh(),[p,q]=s.p;set(p,'WW_820');assert(!hint(s));
 E.summon(s,q,c('CORE_EX1_319'));assert(!hint(s));p.hand.push(id('WW_819'));now(s,[true,true]);
 q.board[0].stealth=true;now(s,[false,true]);q.board[0].stealth=false;
 play(s,0,q.board[0].uid);assert.equal(q.board.length,0);assert(!hint(s))
});
test('The card cannot satisfy its own cost requirement',()=>{
 for(const [key,other] of [['WW_901','CORE_GVG_085'],['WW_433','WW_363'],['WW_906','CORE_CS2_029']]){
  const s=fresh(),[p]=s.p;set(p,key);assert(!hint(s),key);
  p.hand.push(id(other));assert(hint(s),key);p.hand.pop();assert(!hint(s))
 }
});
test('An attack or hero power does not count for Combo, a coin does',()=>{
 const s=fresh(),[p]=s.p;set(p,'CORE_EX1_134','BE_724','CORE_GVG_085',2016);
 now(s,[false,false,false,false]);act(s,{type:'skill',target:1});assert(!hint(s));
 const u=E.summon(s,p,c('CORE_EX1_319'));u.fresh=false;u.ready=true;
 act(s,{type:'attack',from:u.uid,target:1});assert(!hint(s));play(s,3);
 now(s,[true,false,false]);const before=s.p[1].armor;play(s,0,1);assert.equal(before-s.p[1].armor,3)
});
test('Quickdraw follows a copy through shifts and save, expires next turn. Quickdraw or Combo accepts either',()=>{
 let s=fresh(),p=s.p[0];set(p,'WW_417','WW_379','WW_411');
 E.give(s,p,c('WW_417'));E.give(s,p,c('WW_363'));now(s,[false,false,false,true,true]);
 play(s);s=save(s);p=s.p[0];now(s,[false,false,true,true,false]);assert.equal(p.xDigs,1);
 round(s);assert(!hint(s,2)&&!hint(s,3));p.hand.push(2016);play(s,p.hand.length-1);assert(!hint(s,2)&&hint(s,3))
});
test('Outcast and center positions recalculate in a changing hand',()=>{
 const s=fresh(),[p]=s.p;set(p,'CORE_BT_491','TIME_600','WW_406');now(s,[true,true,true]);
 p.hand.push(id('BE_264'));now(s,[true,false,false,true]);p.hand.unshift(2016);now(s,[false,false,true,false,true]);
 play(s,0);now(s,[true,false,false,true])
});
test('Finale checks the amount actually due, including discounts',()=>{
 const s=fresh(),p=s.p[0];set(p,'DEEP_029');p.mana=4;assert(!hint(s));p.mana=3;assert(hint(s));
 p.hand[0]=E.modifyCard(p.hand[0],{cost:-1});assert(!hint(s));p.mana=2;assert(hint(s));
 const armor=s.p[1].armor;play(s);assert.equal(p.mana,0);assert.equal(armor-s.p[1].armor,p.maxMana)
});
test('Held-school records belong to each instance, including after earlier cards leave hand',()=>{
 let s=fresh(),p=s.p[0];set(p,'CORE_CS2_024','BE_171','BE_303','CORE_CS2_029');
 play(s,0,1);p.hand.push(id('BE_171'));now(s,[false,false,false,false]);play(s,2,1);
 s=save(s);now(s,[true,true,false]);play(s);assert.equal(s.p[0].board.length,2);now(s,[true,false])
});
test('Elementals and Kindred check cards actually played last turn',()=>{
 const s=fresh(),[p]=s.p;set(p,'CORE_UNG_809','WW_024','END_015');
 E.summon(s,p,c('CORE_UNG_809'));assert(!hint(s,1));play(s);assert(!hint(s));round(s);assert(hint(s));assert(!hint(s,1));
 p.previousCards=[id('TTN_712')];assert(hint(s,1));assert(!hint(s));assert(hint(s,1));assert.equal(p.previousCards.length,1)
});
test('New and legacy Paladin auras both enable TIME_019, delayed draws do not',()=>{
 for(const k of ['BE_146','VAC_922','TTN_851','YOG_401']){
  const s=fresh('圣骑士'),[p,q]=s.p;set(p,k,'TIME_019');assert(!hint(s,1));play(s);
  const ok=k!=='YOG_401';assert.equal(hint(s),ok,k);const armor=q.armor;play(s);assert.equal(armor-q.armor,ok?3:0,k)
 }
});
test('Core undead battlecry discovers from the unholy rune pool',()=>{
 const s=fresh('死亡骑士'),[p,q]=s.p;set(p,'CORE_RLK_116');assert(!hint(s));
 E.summon(s,p,c('TIME_614'));E.damage(s,p.board[0],99,q);E.settle(s);assert(hint(s));
 play(s);assert(s.choice?.ids.length);assert(s.choice.ids.every(k=>E.card(k).runes[2]>0))
});
test('Stateful conditions react to resource, turn, spell history and hand changes',()=>{
 const cases=[
  ['TTN_751',p=>p.xForged=true],['WW_437',p=>p.xDigs=2],['YOG_411',p=>p.history=Array(5).fill(id('CORE_CS2_029'))],
  ['WW_337',p=>p.startingCards=[id('TIME_029'),id('TIME_028')]],['BE_784',p=>p.xUnitMana=21],
  ['BE_014',p=>p.deck.push(id('BE_013'))],['BE_169',p=>p.weapon={atk:1,durability:2}],
  ['BE_588',(p,s)=>E.summon(s,p,c('CORE_GVG_085'))],['TIME_703',p=>p.hp=10],
  ['BE_560',p=>p.armor=10],
  ['BE_565',(p,s)=>{p.xDeadTurn=s.turn;p.xDead=5}],['WON_052',p=>p.hand[0]=E.modifyCard(p.hand[0],{atk:2})],
  ['CORE_RLK_066',p=>p.corpses=1],['TTN_457',p=>p.corpses=3],['BE_559',(p,s)=>p.armoredTurn=s.turn],
  ['TIME_750',p=>p.hand.push(id('TIME_029'))],['CORE_RLK_814',p=>p.hand.push(id('BE_724'))],
  ['TIME_213',p=>p.follow=[{slot:0,id:p.hand[0],kind:'aReady'}]]
 ];
 for(const [k,apply] of cases){
  const s=fresh(),[p]=s.p;set(p,k);p.armor=p.corpses=0;assert(!hint(s),k);apply(p,s);assert(hint(s),k)
 }
});
test('All 1,759 records can be queried without modifying a saved match or advancing its seed',()=>{
 const s=fresh(),[p]=s.p;
 assert.equal(E.library.length,1759);
 for(let j=0;j<E.library.length;j+=10){
  const pile=E.library.slice(j,j+10).map(x=>x.id);set(p,...pile);
  const snapshot=JSON.stringify(s);
  for(let i=0;i<pile.length;i++){
   const state=hint(s,i);assert.equal(typeof state,'boolean');assert.equal(state,E.handHighlight(s,0,i));
   assert.equal(hint(s,i),state)
  }
  assert.equal(JSON.stringify(s),snapshot)
 }
 set(p,'CORE_GVG_085','TIME_029');p.deck.push(id('TIME_025t'));assert(hint(s,1));
 s.choice={side:0};assert(!hint(s,1));s.choice=null;s.active=1;assert(!hint(s,1));assert(!hint(s,2))
});
console.log('Hand highlight checks',n)
