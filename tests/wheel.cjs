'use strict';
const assert=require('node:assert/strict'),E=require('../源码/exp-engine.cjs');
const id=k=>E.byCode(k).id,code=i=>E.card(i)?.code;
const deck={main:[['TIME_053',30]],cl:'法师',total:30,side:[]};
const copy=s=>JSON.parse(JSON.stringify(s));
const results=s=>Array.from(s.events.filter(e=>e.type==='ability'&&/^DMF_004t[1-6]$/.test(code(e.id))));
function fresh(side,seed,n=10,k='DMF_004'){
 const s=E.constructedMatch('狂野',deck,deck,{first:side,seed});
 E.mulligan(s,[]);
 const p=s.p[side],q=s.p[1-side];
 p.history=[id('TIME_053'),...Array(n).fill(id('GAME_005'))];
 p.hand=[id(k)];q.hand=[];p.mana=p.maxMana=10;
 s.seed=seed;return s;
}
function spin(s){
 assert(E.act(s,{type:'play',index:0,target:null}));
 const player=s.p[s.active],summon=s.events.find(e=>e.type==='summon');
 for(const e of results(s)){
   assert.equal(e.from,summon.target);assert.equal(e.side,player.side);
   assert(e.text.includes(E.card(e.id).name));
 }
 assert(!s.spinningWheel);return results(s).map(e=>code(e.id));
}
// Fixed inputs exercise the actual PRNG and public actions without overriding a result.
for(const side of [0,1]){
 for(const n of [0,9,10,11]){
   const s=fresh(side,87,n);s.p[1-side].history=Array(25).fill(id('GAME_005'));
   assert.equal(E.handHighlight(s,side,0),n>=10);
   assert.deepEqual(spin(s),n>=10?['DMF_004t2']:[]);
   if(n<10)assert.equal(s.seed,87);
 }
 for(const n of [10,12]){
   const s=fresh(side,1989,n);
   assert.deepEqual(spin(s),['DMF_004t1']);
   const casts=s.events.filter(e=>e.type==='play'&&e.autoCast);
   assert.equal(casts.length,n);assert(casts.every(e=>E.card(e.id).type==='spell'));
 }
 {
   const s=fresh(side,87),p=s.p[side];p.hand.push(id('TIME_053'));
   assert.deepEqual(spin(s),['DMF_004t2']);assert.equal(p.hand.length,10);
   for(let i=1;i<10;i++){assert.equal(E.card(p.hand[i]).type,'spell');assert.equal(E.cost(s,p,i),0)}
   assert(E.act(s,{type:'end'}));assert(E.act(s,{type:'end'}));
   assert(p.hand.slice(1).some((k,i)=>E.cost(s,p,i+1)>0));
 }
 {
   const s=fresh(side,577),p=s.p[side],q=s.p[1-side];
   assert.deepEqual(spin(s),['DMF_004t3']);
   assert.equal(p.board.length,7);assert.equal(q.board.length,7);
   assert(!p.board[0].rush);assert(p.board.slice(1).every(v=>v.rush));
 }
 {
   const s=fresh(side,1068),p=s.p[side],q=s.p[1-side];
   for(let i=0;i<4;i++)E.summon(s,q,id('TIME_053'));
   assert.deepEqual(spin(s),['DMF_004t4']);
   assert.equal(p.board.length,4);assert.equal(q.board.length,1);
   assert(p.board.every(v=>v.side===side));
 }
 {
   const s=fresh(side,1558),p=s.p[side],q=s.p[1-side];
   E.summon(s,p,id('TIME_053'));E.summon(s,q,id('TIME_053'));
   assert.deepEqual(spin(s),['DMF_004t5']);assert.equal(q.board.length,0);
   assert.equal(p.board.length,1);assert.deepEqual([p.board[0].atk,p.board[0].hp],[21,9]);
 }
 {
   const s=fresh(side,1900);
   assert.deepEqual(spin(s),['DMF_004t6']);assert.equal(s.phase,'over');
   assert(s.events.some(e=>e.type==='play'&&e.autoCast&&code(e.id)==='EX1_279'));
   assert(s.p.some(p=>p.hp<=0));
   const blocked=fresh(side,1900);blocked.p.forEach(p=>p.immune=true);
   assert.deepEqual(spin(blocked),['DMF_004t6']);assert.equal(blocked.phase,'battle');
   assert(blocked.events.filter(e=>e.autoCast).length<=50);
 }
 {
   const s=fresh(side,577),p=s.p[side];E.summon(s,p,id('LOE_077'));
   for(let i=0;i<4;i++)E.summon(s,s.p[1-side],id('TIME_053'));
   const saved=copy(s),sim=copy(s);sim.sim=true;
   const a=spin(s);assert.deepEqual(a,['DMF_004t3','DMF_004t4']);assert.deepEqual(spin(saved),a);
   assert(E.act(sim,{type:'play',index:0,target:null}));assert.equal(sim.events.length,0);
   assert.deepEqual(copy(sim.p),copy(s.p));assert.equal(sim.seed,s.seed);
 }
 {
   const s=fresh(side,87,10,'BE_EVENT_105');
   assert.deepEqual(spin(s),[]);
   const god=fresh(side,87,0,'BE_EVENT_105');god.p[side].history=[id('BE_009')];
   assert.deepEqual(spin(god),['DMF_004t2']);
 }
}
console.log('Wheel: both sides, 9/10 threshold, six actual outcomes, public event IDs, double battlecry, immunity bounds, saved state, simulation and Horusath passed.');
