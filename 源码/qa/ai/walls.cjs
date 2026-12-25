'use strict';
// Fixed deterministic combat-only probes. Both AIs see identical public and private
// information and all scores use the state's original battle engine.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const refs=require('./engine.cjs').engines(process.argv[3]==='same'),E=refs[0].E;
const tag=process.argv[2]||'walls';
assert(/^[A-Za-z0-9_-]+$/.test(tag));
const summary={versions:refs.map(x=>x.info),suites:{}},lines=[];
function build(opts){
 const {pieces,guard:[atk,hp,extra={}],style,job='法师',mana=0,hand=[],life=30,foeLife=30}=opts;
 const deck=Array(30).fill(E.byCode('TIME_053').id);
 const s=E.create(deck,deck,{job:'战士',enemyJob:job,first:1,style,seed:701});
 assert(E.mulligan(s,[]));
 const [q,p]=s.p;
 p.hand=hand.map(code=>E.byCode(code).id);q.hand=[];p.mana=p.maxMana=mana;p.hp=life;q.hp=foeLife;
 const unit=(pl,a,h,e)=>Object.assign(E.summon(s,pl,2200),{atk:a,hp:h,maxHp:h,ready:true,fresh:false,...e});
 for(const [a,h,e] of pieces)unit(p,a,h,e);
 unit(q,atk,hp,{guard:true,...extra});
 s.events=[];
 return s;
}
function evaluate(s,agent){
 const p=s.p[1],q=s.p[0],initial=q.board[0],steps=[];
 while(s.phase==='battle'&&s.active===1&&steps.length<20){
  const before=JSON.stringify(s),a=agent.ai(s);
  assert.equal(before,JSON.stringify(s));
  assert(E.act(s,a),'illegal move in guarded board');
  steps.push(a);
 }
 assert(s.active!==1||s.phase==='over','loop');
 return {pass:steps[0].type==='end',steps,wallGone:!q.board.includes(initial),won:s.winner===1,lost:s.winner===0,
   wallDamage:initial.maxHp-Math.max(0,initial.hp),faceDamage:30-q.hp,remaining:p.board.length};
}
function test(kind,opts,check){
 for(const style of [0,1,2,3]){
  const state=build({...opts,style});
  const states=refs.map(({E:agent})=>evaluate(structuredClone(state),agent));
  const suite=summary.suites[kind]??={n:0,empty:[0,0],satisfy:[0,0],steps:[0,0]};
  suite.n++;
  states.forEach((result,j)=>{
    suite.empty[j]+=+result.pass;suite.satisfy[j]+=+check(result);suite.steps[j]+=result.steps.length;
  });
  lines.push({kind,style,opts,states});
 }
}
for(const hp of [8,10,12,16,20]){
 for(const atk of [1,2,3,4,5]){
  // No damage taken, no resource costs, no deaths, secrets, traps or triggers.
  test('freeHit',{pieces:[[atk,5]],guard:[0,hp]},r=>r.wallDamage===atk);
  // Descriptive only: willingness to make progress when two counters cannot
  // kill the attacker. A pass can be a strategy if a later play benefits.
  for(const a of [1,2])test('survivesTwoCounters',{pieces:[[atk,6]],guard:[a,hp]},r=>r.wallDamage===atk);
 }
 test('expiringAttacker',{pieces:[[2,1,{expire:true}]],guard:[4,hp]},r=>r.wallDamage===2);
 test('avoidSuicide',{pieces:[[2,2]],guard:[6,hp]},r=>r.pass);
 const half=hp/2;
 test('killWithoutDeaths',{pieces:[[half,5],[half,6]],guard:[3,hp]},r=>r.wallGone&&r.remaining===2);
 test('breakShieldAndKill',{pieces:[[1,4],[half,5],[half,5]],guard:[3,hp,{shield:true}]},r=>r.wallGone&&r.remaining===3);
 test('bypassForLethal',{pieces:[[1,2]],guard:[4,hp],mana:4,hand:['CS2_029'],foeLife:6},r=>r.won);
 test('defendLethal',{pieces:[[hp-6,8]],guard:[6,hp],mana:4,hand:['CS2_029'],life:6},r=>r.wallGone);
 test('tradeForLethal',{pieces:[[1,1],[2,1,{poison:true}],[4,3,{windfury:true}]],guard:[5,hp,{shield:true}],foeLife:8},r=>r.won);
}
fs.writeFileSync(path.join(process.cwd(),tag+'.jsonl'),lines.map(x=>JSON.stringify(x)).join('\n')+'\n');
fs.writeFileSync(path.join(process.cwd(),tag+'.json'),JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify(summary));
