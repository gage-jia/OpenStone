'use strict';
// node qa/ai/paired.cjs FIRST COUNT RUN_NAME [same] [full]
// "same" is an A/A control. Standard output is JSON, per-pair data are saved locally.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {engines,position}=require('./engine.cjs');
const first=Number(process.argv[2]||0),count=Number(process.argv[3]||22),tag=process.argv[4]||'pairs';
const flags=process.argv.slice(5),same=flags.includes('same'),full=flags.includes('full');
const {fullPair}=require('./draft-pairs.cjs');
assert(Number.isInteger(first)&&first>=0&&Number.isInteger(count)&&count>0&&/^[A-Za-z0-9_-]+$/.test(tag));
const log=fs.openSync(path.join(process.cwd(),tag+'.jsonl'),'w');
const refs=engines(same,{audit:full}),E=refs[0].E,identical=refs[0].info.engine===refs[1].info.engine;
const times=[[],[]];
function counters(){return {n:0,turns:0,actionable:0,pass:0,withGuard:0,guardPass:0,tall:0,tallPass:0,tallCanAttack:0,tallAttackPass:0,tallFree:0,tallFreePassed:0,spareFace:0,spareFree:0,spareDeploy:0,choices:0}}
function turnStats(metric,s,side,a,firstMove){
 const p=s.p[side],q=s.p[1-side],legal=E.actions(s);
 const end=a.type==='end',guard=E.hasGuard(q),tall=guard&&q.board.some(u=>u.guard&&E.alive(u)&&!u.stealth&&!u.immune&&!u.immuneUntilStart&&u.hp>=8);
 const attacks=legal.filter(a=>a.type==='attack');
 const free=attacks.some(a=>{
  const u=E.entity(s,a.from),v=E.entity(s,a.target);
  return u.uid>=2&&!u.stealth&&v.uid>=2&&v.guard&&v.hp>=8&&!v.atk;
 });
 if(firstMove){
  metric.turns++;
  if(legal.length>1){
   metric.actionable++;metric.pass+=+end;
   if(guard){metric.withGuard++;metric.guardPass+=+end}
   if(tall){
    metric.tall++;metric.tallPass+=+end;
    if(attacks.length){metric.tallCanAttack++;metric.tallAttackPass+=+end}
    if(free){metric.tallFree++;metric.tallFreePassed+=+end}
   }
  }
 }
 // Indicators only. Some holds are desirable (life steal, immunity, combos, etc.).
 if(end){
  metric.spareFace+=+attacks.some(a=>a.target===q.uid&&!E.entity(s,a.from).stealth);
  metric.spareFree+=+free;
  metric.spareDeploy+=+legal.some(a=>a.type==='play'&&E.card(p.hand[a.index]).type==='unit'&&E.cost(s,p,a.index)>0);
 }
}
function duel(input,modelSide,i){
 const s=structuredClone(input.state),stats=[counters(),counters()],trace=[];
 let lastTurn=-1,step=0;
 while(s.phase==='battle'&&step<1000){
  const side=s.choice?.side??s.active,version=+(side===modelSide);
  s.style=input.styles[side];
  const before=JSON.stringify(s);
  const t=performance.now(),a=refs[version].E.ai(s);
  times[version].push(performance.now()-t);
  assert.equal(before,JSON.stringify(s),'AI state mutation in pair '+i);
  if(identical)trace.push(a);
  const m=stats[version];m.n++;
  if(!s.choice){turnStats(m,s,side,a,lastTurn!==s.turn);lastTurn=s.turn}
  else m.choices++;
  assert(E.act(s,a),'Illegal action in pair '+JSON.stringify([i,modelSide,step,a]));
  step++;
 }
 assert.equal(s.phase,'over','Unfinished match '+i);
 return {modelSide,first:s.first,winner:s.winner,score:s.winner===modelSide?1:s.winner===1-modelSide?-1:0,turn:s.turn,stats,trace};
}
const summary={first,count,identical,versions:refs.map(x=>x.info),games:0,wins:0,losses:0,draws:0,netPairScores:[0,0,0,0,0],stats:[counters(),counters()]};
const t0=Date.now();
for(let i=first;i<first+count;i++){
 const input=full?fullPair(refs,i,same):position(E,i);
 const games=[i%2,1-i%2].map(side=>duel(full?input.setups[side]:input,side,i));
 assert.equal(games[0].first,games[1].first);
 if(identical){assert.deepEqual(games[0].trace,games[1].trace);assert.equal(games[0].winner,games[1].winner)}
 for(const g of games){
  delete g.trace;
  summary.games++;summary[g.score>0?'wins':g.score<0?'losses':'draws']++;
  for(let j=0;j<2;j++)for(const k in summary.stats[j])summary.stats[j][k]+=g.stats[j][k];
 }
 summary.netPairScores[2+games[0].score+games[1].score]++;
 fs.writeSync(log,JSON.stringify({pair:i,jobs:input.jobs,styles:input.styles,draft:input.draft,games})+'\n');
 if((i-first+1)%20===0)console.error('Pairs',i-first+1,'of',count,'sec',(Date.now()-t0)/1000);
}
fs.closeSync(log);
fs.writeFileSync(path.join(process.cwd(),tag+'-times.json'),JSON.stringify(times)+'\n');
summary.time=times.map(t=>{
 t.sort((a,b)=>a-b);const n=t.length,at=q=>t[Math.min(n-1,Math.floor(n*q))];
 return {calls:n,mean:t.reduce((a,b)=>a+b,0)/n,p50:at(.5),p95:at(.95),p99:at(.99),max:t.at(-1)};
});
summary.elapsedSec=(Date.now()-t0)/1000;
fs.writeFileSync(path.join(process.cwd(),tag+'.json'),JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify(summary));
