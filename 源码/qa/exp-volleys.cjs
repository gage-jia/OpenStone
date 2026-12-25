// Run node qa/exp-volleys.cjs [--json [name ...]]. In a browser fixture,
// restore the untouched case.s and call perform(case.a) once. case.events
// captures the corresponding rules trace, with no animation-only events.
// volleyIndices are zero-based indices into events for damage/shield
// contacts in the separate minion barrage, excluding direct trades and spells.
const assert=require('node:assert/strict');
const {E,c,fresh,act}=require('./exp-units.cjs');
const miner='WW_426', body='CS2_200', loot='CORE_EX1_096', shield='CORE_GVG_085';
const copy=o=>JSON.parse(JSON.stringify(o));
const fixture=(key,{shots=5,enemy=[],allies=[],armor=0,hero=30,health=30,side=0,seed=1,end=false,corpses=4,aim,twice=false,attack,ability,ping=false}={})=>{
 const job=c(key).jobs.find(n=>n!=='中立')||'法师';
 const s=fresh(side===0?job:'猎人',77271),p=s.p[side],q=s.p[1-side];
 s.active=side;s.turn=19+side;
 for(const h of s.p){
  h.turns=10;h.maxMana=h.mana=10;h.hp=h.maxHp=30;h.armor=0;h.corpses=corpses;
 }
 p.job=job;p.hp=health;q.armor=armor;q.hp=hero;
 if(twice)p.deepBrann=true;
 const put=(owner,unit)=>{
  const [code,hp]=typeof unit==='number'?[body,unit]:Array.isArray(unit)?unit:[unit];
  const u=E.summon(s,owner,c(code));if(hp!=null)u.hp=hp;
  assert(u.hp>0&&u.hp<=u.maxHp);
  u.ready=owner===p;u.fresh=false;
 };
 for(const unit of enemy)put(q,unit);
 for(const unit of allies)put(p,unit);
 p.hand=end||attack!=null?[]:[c(key).id,...Array(key===miner?shots-1:2).fill(c('TIME_053').id)];
 q.hand=Array(3).fill(c('CORE_CS2_029').id);
 s.seed=seed;s.events=[];
 let a;
 if(ping){
   a={type:'skill',target:q.board[0].uid};
 }else if(attack!=null){
   a={type:'attack',from:p.board[attack].uid,target:aim==null?q.uid:q.board[aim].uid};
 }else if(ability){
   if(key==='BE_012'){
     p.hand.push(c('CORE_EX1_302').id);
     act(s,{type:'play',index:p.hand.length-1,target:q.board[0].uid});
     assert(E.card(p.hand[0]).handActive);
   }
   act(s,{type:'play',index:0});
   a={type:'choose',index:s.choice.ids.indexOf(c(ability).id)};
   assert(a.index>=0);
   s.events=[];
 }else a=end?{type:'end'}:E.actions(s).find(a=>a.type==='play'&&a.index===0&&(aim==null||a.target===q.board[aim].uid));
 assert(a,key+' needs a legal action');
 const after=copy(s);act(after,a);
 const events=copy(after.events),hits=events.filter(e=>['damage','shield'].includes(e.type));
 // Independent expectations from these known setups, not Volley.plan.
 const direct=attack!=null?(aim==null?1:2):key==='CORE_CS2_029'?1:
   c(key).type==='spell'&&!ability?hits.length:0;
 const volleyIndices=hits.slice(direct).map(e=>events.indexOf(e));
 return {code:key,s,a:copy(a),events,hits,volleyIndices};
};

const setup={
 ping:['CORE_CS2_029',{ping:true,enemy:[['CORE_BT_201',1]],allies:[1,1],seed:3},'2:0 0:29 3:0'], one:[miner,{enemy:[1],shots:1,seed:3},'2:0'],
 repeat:[miner,{enemy:[7],shots:3,seed:3},'2:6 2:5 2:4'],
 last:[miner,{enemy:[3],shots:3,seed:3},'2:2 2:1 2:0'],
 switch:[miner,{enemy:[1,2,3],shots:7},'2:0 3:1 4:2 1:29 3:0 4:1 4:0'],
 shield:[miner,{enemy:[shield],shots:4,seed:3},'2s 2:1 2:0 1:29'],
 mixed:[miner,{enemy:[shield,loot,1],shots:9},'2s 3:0 4:0 1:29 1:28 2:1 2:0 1:27 1:26'],
 armor:[miner,{armor:2},'1:30+1 1:30 1:29 1:28 1:27'],
 enemy:[miner,{enemy:[1,2,3],shots:7,side:1},'2:0 3:1 4:2 0:29 3:0 4:1 4:0'],
 double:[miner,{enemy:[1,2,3],twice:true},'2:0 3:1 4:2 1:29 3:0 4:1 1:28 4:0 1:27 1:26 1:25'],
 rattle:[miner,{enemy:[['CORE_BT_201',1]],shots:6},'1:29 2:0 1:28 1:27 1:26 1:25 3:3 0:29'],
 lethal:[miner,{hero:3},'1:2 1:1 1:0'],
 robot:['TTN_458',{enemy:[5]},'2:4 2:3 2:2 2:1 2:0'],
 forged:['TTN_458t',{enemy:[5],health:15},'2:4 2:3 2:2 2:1 2:0'],
 sweep:['TTN_478',{enemy:[1,2,3]},'2:0 3:1 4:2'],
 ghoul:['CORE_OG_149',{enemy:[1,2],allies:[1,2]},'4:0 5:1 2:0 3:1'],
 corpses:['BE_283',{enemy:[1,2,4]},'2:0 3:1 4:3 3:0 4:2 4:1 4:0'],
 end:['CORE_BT_493',{enemy:[2,3],allies:['CORE_BT_493'],end:true},'1:29 2:1 2:0 3:2 1:28 1:27'],
 spell:['WW_405',{enemy:[1,2,3]},'2:0 3:1 3:0 4:2 4:1 4:0'],
 arcane:['EX1_277',{enemy:[1,2]},'1:29 2:0 3:1'],
 magma:['VAC_323',{enemy:[1,shield,loot]},'1:29 2:0 3s 4:0'],
 shock:['DEEP_010',{enemy:[1,2,3,4],allies:[shield]},'6s 2:0 3:1 4:2 5:3 6:1 3:0 4:1 5:2 6:0 4:0 5:1'],
 explosion:['RLK_035',{enemy:[1,2,3]},'2:0 3:1 4:2 3:0 4:1 4:0'],
 drain:['BE_183',{enemy:[1,2,3],health:14},'1:29 2:0 3:1 4:2 1:28 3:0 4:1 4:0'],
 pyro:['CORE_CS2_029',{enemy:[1,2,3],allies:['CORE_NEW1_020'],aim:0},'2:-5 5:1 3:1 4:2'],
 fireball:['CORE_CS2_029',{enemy:[7],aim:0},'2:1'],
 deacon:['BE_012',{enemy:[7],ability:'BE_013t1'},'1:29 1:28 2:5 2:4 1:27 1:26'],
 brute:['CORE_BT_510',{enemy:['CORE_BT_510'],allies:['CORE_ULD_133',5,3],attack:0,aim:0},'2:5 3:1 0:29 3:0 4:4 5:2'],
 gunners:['VAC_532',{allies:['VAC_532','TTN_478','VAC_532'],attack:1},'1:27 1:26 1:25'],
 kroon:['BE_732',{allies:['TTN_478','TIME_053']},'1:27 1:20 1:14']
};
const seq=hits=>hits.map(e=>e.target+(e.type==='shield'?'s':':'+e.lifeAfter+(e.armorAfter?'+'+e.armorAfter:''))).join(' ');
function get(name){
 const [key,options,want]=setup[name];
 const f=fixture(key,options),{events,hits}=f;
 assert.equal(seq(hits),want,name);
 // A replay must not depend on non-serializable fields of the original.
 const replay=copy(f.s);act(replay,f.a);
 assert.deepEqual(copy(replay.events),events,name);
 const dead=new Set();
 for(const e of hits){
   assert(!dead.has(e.target),'another hit after lethal damage in '+name);
   if(e.type==='shield')continue;
   if(e.lifeAfter<=0)dead.add(e.target);
   if(e.id===c(miner).id){
     assert.equal(e.from,events.find(e=>e.type==='summon').target);
     assert.equal(e.value,1)
   }
 }
 for(const uid of dead)assert(events.some(e=>uid<2?e.type==='over':e.type==='death'&&e.target===uid),name);
 if(name==='mixed')assert(events.findIndex(e=>e.type==='draw')>events.findIndex(e=>e.type==='death'&&e.target===3));
 if(name==='rattle')assert(hits.slice(6).every(e=>e.from===2&&e.id===c('CORE_BT_201').id));
 if(name==='forged'||name==='drain')assert.equal(events.filter(e=>e.type==='heal').length,hits.length);
 if(name==='double')assert.equal(events.filter(e=>e.type==='excavate').length,2);
 if(name==='deacon'){
   assert.equal(events[0].type,'ability');
   assert.equal(events[0].id,c('BE_013t1').id);
   assert.equal(hits.length,6);
   assert(hits.every(e=>e.value===1));
 }
 if(name==='brute'){
   assert.deepEqual(hits.map(e=>e.value),[1,3,1,1,1,1]);
   assert.deepEqual(f.volleyIndices,[3,4,5,6]);
 }
 if(name==='gunners'){
   assert.deepEqual(hits.map(e=>e.from),[3,2,4]);
   assert.deepEqual(f.volleyIndices,[2,3]);
 }
 if(name==='kroon'){
   assert.deepEqual(hits.map(e=>e.from),[2,3,4]);
   assert.deepEqual(f.volleyIndices,[2,3,4]);
 }
 return f;
}
if(require.main===module){
 const json=process.argv.includes('--json'),args=process.argv.slice(2).filter(x=>x!=='--json');
 const cases=Object.fromEntries((args.length?args:Object.keys(setup)).map(name=>[name,get(name)]));
 if(json)process.stdout.write(JSON.stringify(cases));
 else for(const [name,f] of Object.entries(cases))console.log('PASS',name,f.code,c(f.code).name,seq(f.hits));
}
module.exports={fixture,get};
