'use strict';
// node qa/ai/report.cjs TAG
// One independent observation per seed. A game win is 1, a draw 1/2.
// Do not estimate uncertainty as if the two games per seed were independent.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const tag=process.argv[2]||'pairs';
assert(/^[A-Za-z0-9_-]+$/.test(tag));
const read=ext=>fs.readFileSync(path.join(process.cwd(),tag+ext),'utf8');
const result=JSON.parse(read('.json'));
const pairs=read('.jsonl').trim().split('\n').map(x=>JSON.parse(x));
const n=pairs.length;
assert.equal(n,result.count);
assert.equal(result.games,n*2);
const hist=[0,0,0,0,0],bySeat=[0,1].map(()=>({n:0,points:0,wins:0,losses:0,draws:0}));
const stats=result.stats.map(m=>Object.fromEntries(Object.keys(m).map(k=>[k,0])));
for(const [i,pair] of pairs.entries()){
 assert.equal(pair.pair,i+result.first);
 const [a,b]=pair.games;
 assert.equal(a.modelSide,1-b.modelSide);
 assert.equal(a.first,b.first);
 for(const g of pair.games){
  assert.equal(g.score,g.winner<0?0:g.modelSide===g.winner?1:-1);
  const group=bySeat[+(g.first===g.modelSide)];
  group.n++; group.points+=(g.score+1)/2;
  group[g.score===0?'draws':g.score===1?'wins':'losses']++;
  for(const j of [0,1])for(const k in stats[j])stats[j][k]+=g.stats[j][k];
 }
 hist[a.score+b.score+2]++;
}
assert.deepEqual(hist,result.netPairScores);
assert.deepEqual(stats,result.stats);
assert.deepEqual(bySeat.map(g=>g.n),[n,n]);
for(const k of ['wins','losses','draws'])assert.equal(bySeat[0][k]+bySeat[1][k],result[k]);
const points=(result.wins+.5*result.draws)/(n*2);
assert.equal(hist.reduce((a,b,i)=>a+b*i,0)/(4*n),points);
const variance=hist.reduce((a,b,i)=>a+b*(i/4-points)**2,0)/(n-1);
const margin=1.96*Math.sqrt(variance/n);
// Pair bootstrap for a sensitivity check. Draw n seed pairs with replacement
// per replica. This resamples the aggregate of the two games, never singles.
function boot(){
 let seed=0x63757735;
 const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const score=pairs.map(p=>p.games[0].score+p.games[1].score+2);
 const results=[];
 for(let rep=0;rep<20000;rep++){
  let sum=0;
  for(let j=0;j<n;j++)sum+=score[Math.floor(rng()*n)];
  results.push(sum/(4*n));
 }
 results.sort((a,b)=>a-b);
 return [results[500],results[19499]];
}
const favourable=hist[3]+hist[4],adverse=hist[0]+hist[1],informative=favourable+adverse;
// Exact conditional two-sided sign test over non-tied seed pairs.
let logTerm=-informative*Math.log(2),p=Math.exp(logTerm);
for(let k=1;k<=Math.min(favourable,adverse);k++){
 logTerm+=Math.log((informative-k+1)/k);
 p+=Math.exp(logTerm);
}
const out={games:n*2,wins:result.wins,losses:result.losses,draws:result.draws,points,
 pairedNormal95:n>=30&&variance>0?[points-margin,points+margin]:null,
 pairedBootstrap95:n>=30&&variance>0?boot():null,
 pairs:{favourable,adverse,tied:hist[2],twoSidedSignP:Math.min(1,2*p)},
 bySeat:{first:bySeat[1],second:bySeat[0]},
 checkedActions:result.stats[0].n+result.stats[1].n};
if(pairs[0].draft){
 const drafts={checkedDecks:0,checkedPicks:[0,0],sharedOffers:0,changedLeaders:0,changedLists:0,
  changedCards:0,balancedRoles:n%44===0&&result.first%44===0};
 const roles=[new Map(),new Map()],seeds=new Set();
 for(const row of pairs){
  const {first,hands,seats,battleSeed,draftSeeds}=row.draft;
  assert.equal(first,row.games[0].first);
  for(const seed of [battleSeed,...draftSeeds]){assert(!seeds.has(seed));seeds.add(seed)}
  for(const k of [0,1]){
   assert.equal(hands[k],k===first?3:4);
   const map=roles[+(k===first)],key=row.jobs[k]+'/'+row.styles[k];
   map.set(key,(map.get(key)||0)+1);
   const {picks,decks,shared}=seats[k];drafts.checkedDecks+=2;
   const [base,newer]=decks;
   assert.equal(base.length,30);assert.equal(newer.length,30);
   for(const j of [0,1])drafts.checkedPicks[j]+=picks[j];
   drafts.sharedOffers+=shared;
   drafts.changedLeaders+=+(base[0]!==newer[0]);
   const pool=base.slice();
   for(const id of newer){const i=pool.indexOf(id);if(i>=0)pool.splice(i,1)}
   drafts.changedLists+=+(!!pool.length);drafts.changedCards+=pool.length;
  }
 }
 if(drafts.balancedRoles)for(const m of roles){
   assert.equal(m.size,44);
   assert([...m.values()].every(k=>k===n/44));
 }
 out.draft=drafts;
}
fs.writeFileSync(path.join(process.cwd(),tag+'-report.json'),JSON.stringify(out,null,2)+'\n');
console.log(JSON.stringify(out));
