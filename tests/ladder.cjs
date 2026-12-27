// Pure calendar and scoring tests, independent of the private card database.
const assert=require('node:assert/strict');
require('../源码/ladder.js');
const d=new Date(2026,11,21),p={},s=Ladder.sync(p,d),r=s.标准;
const result=w=>Ladder.settle(s,'标准',w,d);
assert.equal(s.coins,100);
assert.equal(Ladder.title(0),'青铜 10');
result(0);result(0);result(2);result(0);
assert.equal(r.points,8);
result(1);assert.equal(r.points,8);
result(0);result(0);
assert.equal(s.coins,200);
assert.equal(s.狂野.points,0);
for(const points of [30,45,60,75,90,105,120,135]){
 r.points=points+1;result(1);result(1);
 assert.equal(r.points,points);
}
r.points=134;r.streak=2;result(0);assert.equal(r.points,136);
result(0);assert.equal(r.points,137);
r.points=149;result(0);assert.equal(r.position,500);
result(0);assert.equal(r.position,455);
Ladder.sync(p,new Date(2026,11,23));assert.equal(r.position,461);
Ladder.sync(p,new Date(2026,11,22));assert.equal(r.position,461);
Ladder.sync(p,new Date(2026,11,23));assert.equal(r.position,461);
Ladder.settle(s,'狂野',0,d);
const before=s.coins;
Ladder.sync(p,new Date(2027,0,1));
assert.equal(s.coins,before+370);
assert.equal(s.标准.bonus,10);assert.equal(s.狂野.bonus,2);
assert.equal(s.标准.position,0);assert.equal(s.狂野.points,0);
Ladder.sync(p,d);Ladder.sync(p,new Date(2027,0,2));
assert.equal(s.coins,before+370);
Ladder.sync(p,new Date(2027,5,2));assert.equal(s.coins,before+370);
s.标准.points=15;assert.equal(Ladder.multiplier(s.标准),9);
s.标准.points=135;assert.equal(Ladder.multiplier(s.标准),1);
for(let i=0;i<=12;i++){
 const a={},saved=globalThis.data={};
 Ladder.sync(saved);
 Ladder.pay(a,i);Ladder.pay(a,i);
 assert.equal(saved.ladder.coins,100+Ladder.prizes[i]);
 if(i)assert(Ladder.prizes[i]>Ladder.prizes[i-1]);
}
assert.equal(Ladder.prizes[5],100);assert.equal(Ladder.prizes[12],500);
console.log('PASS ladder, streaks, floors, calendar, two formats and once-only arena payouts');
