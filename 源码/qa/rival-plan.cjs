'use strict';
const assert=require('node:assert/strict'),sets=require('../constructed.json');
// Inspect static presets without publishing any debug functions in the game.
eval(require('../compile-engine.cjs')().replace('globalThis.Engine={','globalThis.Engine={rivalPlan,'));
const E=globalThis.Engine,id=k=>E.byCode(k).id,code=i=>E.card(i).code;
const list=(m,n)=>sets[m].decks[n];
function state(m,n,first=1,seed=17){
 const s=E.constructedMatch(m,{...list(m,0),idx:1000},list(m,n),{first,seed});
 assert.equal(E.rivalPlan.get(s.p[0]),false);
 return s;
}
function play(s,k){
 const a=E.ai(s);
 assert.equal(a.type,'play',k);
 assert.equal(code(s.p[1].hand[a.index]),k);
 assert.ok(E.act(s,a));
}
function position(m,n,mana,...hand){
 const s=state(m,n);E.mulligan(s,[]);
 Object.assign(s.p[1],{hand:hand.map(id),mana,maxMana:mana,turns:Math.max(mana,2),follow:[]});
 return s;
}
const styles=[0,0,0,0];let tasks=0;
for(const [m,{decks}] of Object.entries(sets)){
 for(const d of decks){
  const s=state(m,d.idx),p=s.p[1],r=E.rivalPlan.get(p);
  assert.ok(r,d.name);assert.equal(s.style,r.style);
  styles[s.style]++;
  const codes=new Set(d.main.map(x=>x[0]));
  for(const k of [...r.keep,...r.pay])assert.ok(codes.has(k),d.name+' '+k);
  E.mulligan(s);assert.ok(E.actions(s).length);
  const key=[...codes].find(k=>E.byCode(k).quest);
  if(key)for(const first of [0,1])for(const seed of [1,17,22,776]){
    const s=state(m,d.idx,first,seed);E.mulligan(s);
    assert.ok(s.p[1].opening.some(i=>code(i)===key));
    if(!first)assert.ok(E.act(s,{type:'end'}));
    assert.equal(s.active,1);play(s,key);
    assert.equal(s.p[1].quest?.code,key);tasks++;
  }
 }
}
assert.ok(styles.every(x=>x>0));assert.equal(tasks,72);
{
 const s=state('狂野',29);E.mulligan(s);play(s,'SW_091');
 const p=s.p[1];p.turns=2;p.maxMana=p.mana=1;p.hand=['SCH_311','BOT_447','MIS_707'].map(id);
 const copy=structuredClone(s);
 copy.p[0].deck.fill(id('SW_091t4'));copy.p[0].hand.fill(id('SW_091t4'));copy.seed=99;
 assert.deepEqual(E.ai(copy),E.ai(s));
 play(s,'BOT_447');assert.equal(p.quest.n,5);
 p.hp=5;p.armor=0;p.mana=p.maxMana=2;p.hand=['MIS_707','BOT_447','EDR_482'].map(id);
 play(s,'EDR_482');assert.equal(p.hp,17);
}
{
 const s=state('狂野',29);E.mulligan(s);play(s,'SW_091');
 const p=s.p[1];p.turns=6;p.mana=p.maxMana=6;p.quest.n=11;p.quest.stage=2;
 p.hand=['MIS_707','TSC_908'].map(id);
 play(s,'MIS_707');assert.equal(p.quest,null);play(s,'SW_091t4');
 assert.ok(p.zTamsin);
}
{
 const s=position('狂野',31,3,'OG_312','GVG_075');play(s,'GVG_075');play(s,'OG_312');
 const t=position('狂野',16,3,'TTN_860','TSC_928');play(t,'TSC_928');play(t,'TTN_860');
}
{
 const s=position('标准',27,10,'TIME_005');
 assert.notEqual(E.ai(s).type,'play');
 s.p[1].history=Array.from({length:9},(_,i)=>id('TIME_005t'+(i+1)));
 play(s,'TIME_005');assert.equal(s.winner,1);
}
{
 const s=position('狂野',28,6,'LOE_011');
 assert.notEqual(E.ai(s).type,'play');s.p[1].hp=10;
 const locked=structuredClone(s);
 locked.p[1].deck.push(id('EX1_116'),id('CORE_EX1_116'));
 assert.notEqual(E.ai(locked).type,'play');
 play(s,'LOE_011');assert.equal(s.p[1].hp,40);
}
if(process.argv.includes('--full'))for(const [m,{decks}] of Object.entries(sets))for(const d of decks){
 const s=state(m,d.idx,1,d.idx+17);E.mulligan(s);
 let n=0;while(s.phase==='battle'&&++n<800)assert.ok(E.act(s,E.ai(s)),d.name);
 assert.equal(s.phase,'over',d.name);console.log(m,d.name,n,s.winner);
}
console.log('PASS 66 presets',styles,tasks,'quest openings; seed, self-damage, payoff, survival, pressure, singleton, combos, privacy');
