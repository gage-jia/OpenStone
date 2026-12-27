const assert=require('node:assert/strict');
const E=require('../源码/exp-engine.cjs');
const id=k=>E.byCode(k).id;
const filler={total:30,cl:'术士',main:[['ICC_407',30]],side:[]};
function match(seed,side=0){
 const s=E.constructedMatch('狂野',filler,filler,{first:side,seed});E.mulligan(s,[]);
 for(const p of s.p){p.hand=[];p.deck=Array(24).fill(id('TIME_053'));p.mana=p.maxMana=10}
 return s;
}
function play(s,k){
 const p=s.p[s.active];
 p.hand=[id(k)];
 const a=E.actions(s).find(x=>x.type==='play'&&x.index===0);
 assert(a,k);
 E.act(s,a);
}
for(const side of [0,1]){
 for(const k of ['ICC_407','CORE_ICC_407','WC_030','VAC_340','LEG_RLK_071']){
   const s=match(5,side),q=s.p[1-side];
   q.hand=[id('EDR_000')];
   play(s,k);
   if(k==='VAC_340')E.act(s,{type:'end'});
   const losses=s.events.filter(e=>e.loss);
   assert.equal(losses.length,k==='LEG_RLK_071'?2:1,k);
   for(const e of losses){
     assert.equal(e.side,1-side);
     assert.equal(e.id,id(e.zone==='手牌'?'EDR_000':'TIME_053'));
   }
 }
 const empty=match(12,side);empty.p[1-side].deck=[];
 play(empty,'ICC_407');assert(!empty.events.some(e=>e.loss));
 const s=match(63,side);
 s.p[side].deck=Array(20).fill(id('CS2_029'));
 play(s,'TOY_372');
 const casts=s.events.filter(e=>e.autoCast||e.type==='secret');
 assert.equal(casts.length,5);
 assert(casts.every(e=>e.side===side&&(e.id?E.card(e.id).cost>=5:e.type==='secret')));
 assert(!casts.some(e=>e.side&&e.id&&E.card(e.id).secret));
}
for(const k of ['CORE_REV_018','REV_018']){
 const own={...filler,cl:'法师',main:[[k,1],['KAR_096',1],['EDR_000',1],['TIME_053',27]]};
 const s=E.constructedMatch('狂野',own,filler,{first:0,seed:24});E.mulligan(s,[]);
 assert.equal(s.p[0].maxHp,40);assert.equal(s.p[0].extraLegends,5);assert(s.p.every(p=>p.cap===15));
}
console.log('Public losses, both sides, random casts, empty libraries, opening limits passed.');
function startWith(k,rest,enemy=filler){
 const own={...filler,cl:'德鲁伊',main:[[k,1],[rest,29]]};
 const s=E.constructedMatch('狂野',own,enemy,{first:0,seed:15});E.mulligan(s,[]);
 return s.p[0].startSignals?.includes(id(k))||false;
}
for(const [k,accept,reject] of [
 ['SW_448','ICC_407','CS2_029'],['CORE_SW_448','ICC_407','CS2_029'],
 ['GIL_692','ICC_407','TIME_053'],['CORE_GIL_692','ICC_407','TIME_053'],
 ['GIL_826','TIME_053','ICC_407'],['CORE_GIL_826','TIME_053','ICC_407'],
 ['JAIL_384','EDR_000','ICC_407'],['JAIL_860','TIME_053','EDR_000'],
 ['EDR_845','ICC_407','CS2_029'],['RLK_214','ICC_407','CS2_029']
]){
 assert(startWith(k,accept),'expected successful opening '+k+' '+accept);
 assert(!startWith(k,reject),'failed deck check leaked '+k+' '+reject);
}
const held={...filler,cl:'恶魔猎手',main:[['RLK_214',1],['ICC_407',1],['TIME_053',1],['YOG_514',1],['CS2_029',26]]};
const souls=E.constructedMatch('狂野',held,filler,{first:0,seed:37});
assert(souls.p[0].hand.every(i=>E.card(i).type!=='unit'));
E.mulligan(souls,[]);
for(let i=3;i>0;i--){
 souls.p[0].mana=10;
 play(souls,'RLK_214t');
 assert.equal(souls.choice.ids.length,i);
 const chosen=souls.choice.ids[0];
 E.act(souls,{type:'choose',index:0});
 assert(!souls.p[0].boundSouls.includes(chosen));
}
console.log('Conditional openings and three consecutive Bound Souls passed.');
