'use strict';
// Exercise the same production simulation, card ids and action validator.
const {load,setup}=require('./ai/fixture.cjs'),assert=require('node:assert/strict');
const E=load('new'),id=k=>E.byCode(k).id;
const copy=x=>JSON.parse(JSON.stringify(x));
const play=(s,index)=>assert(E.act(s,{type:'choose',index}));
function preview(code,opts={}){
 const {s,p}=setup(E,{job:'法师',mana:10,hand:[code,'CS2_029'],opponent:['TLC_427'],foes:[[5,4],[7,6]],side:0,...opts});
 const before=copy(s.p),seed=s.seed;
 assert(E.act(s,{type:'play',index:0}));
 assert.equal(s.choice.mode,'rewind');assert.deepEqual(copy(s.p),before);
 assert.equal(s.seed,seed);assert(!s.events.length);
 return s;
}
const ids=s=>E.rewindResults(s).rows.map(x=>x.id);
for(const code of ['CORE_EDR_004','TIME_000','TIME_001','TIME_002','TIME_003','TIME_004','TIME_008','TIME_014','TIME_018','TIME_033','TIME_034','TIME_038','TIME_433','TIME_441','TIME_602','TIME_610']){
 const s=preview(code),prior=copy(s),view=E.rewindResults(s);
 assert(view.rows.length,code);
 const saved=copy(s);
 assert.deepEqual(E.rewindResults(saved),view,code);
 assert.deepEqual(copy(s),prior);
 assert.deepEqual(copy(saved),prior);
 const shown=ids(s);
 play(saved,0);play(s,0);
 assert.deepEqual(copy(saved),copy(s));
 if(['TIME_000','TIME_002','TIME_003','TIME_018'].includes(code))assert.deepEqual(shown,s.p[0].hand.slice(1),code);
 if(code==='TIME_000')assert.equal(E.card(shown[0]).cost,Math.max(0,E.card(E.originalId(shown[0])).cost-3));
 if(code==='TIME_003')assert.equal(E.card(shown[0]).atk,E.byCode('TIME_053').atk+2);
 if(code==='CORE_EDR_004')assert.deepEqual(shown,s.choice.ids);
 if(code==='TIME_033')assert.deepEqual(shown,s.events.filter(x=>x.type==='play').slice(1).map(x=>x.id));
 if(code==='TIME_610')assert(view.rows.length===4&&view.rows.every(x=>x.note.includes(' · ')));
 if(code==='TIME_034')assert.deepEqual(shown.map(id=>[E.originalId(id),E.card(id).atk,E.card(id).durability]),s.p.map(pl=>[pl.weapon.id,pl.weapon.atk,pl.weapon.durability]));
 if(code==='TIME_008')assert.deepEqual(shown,[id('CS2_029'),id('TLC_427')]);
 if(code==='TIME_014')assert.deepEqual(shown,s.p[0].board.map(u=>u.id));
 if(code==='TIME_001')assert.deepEqual(view.rows.map(x=>x.note),['−2','−2','−2']);
 if(code==='TIME_433')assert.equal(view.rows[0].note,'沉默并消灭');
}
{
 const s=preview('TIME_038'),prior=copy(s.p);
 for(let n=3;n>=1;n--){
   assert.equal(n,s.choice.left);assert.deepEqual(copy(s.p),prior);
   const keep=copy(s),shown=ids(s);play(keep,0);
   assert.deepEqual(keep.p[0].board.slice(1).map(x=>x.id),shown);
   const seed=s.choice.nextSeed;play(s,1);
   if(n>1)assert.equal(seed,s.seed);
 }
 assert.equal(s.choice,null);assert.equal(s.p[0].board.length,3);assert.equal(s.p[0].history.length,1);
}
{
 const s=preview('TIME_000'),initial=ids(s)[0];play(s,1);
 assert.equal(s.choice,null);assert.notEqual(s.p[0].hand.at(-1),initial);assert.equal(s.p[0].hand.length,2);
 assert.equal(s.p[0].history.length,1);
 const other=preview('TIME_000',{side:1});assert.equal(E.rewindResults(other),undefined);
 const burn=preview('TIME_002',{hand:['TIME_002',...Array(9).fill('CS2_029')]});
 assert(E.rewindResults(burn).rows[1].note.includes('烧毁'));
}
console.log('PASS 16 rewind cards, exact replay after reload, hidden opponent results, burn, keep, multi-retry and final roll');
