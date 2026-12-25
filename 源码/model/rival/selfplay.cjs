'use strict';
// Produce a synthetic dataset. No browser save, hand history or player data.
// Each side records its opening and next eight pre-shuffled cards before any
// move. Conditioning instead on cards *played* would credit win-more plays.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const folder=path.resolve(process.argv[2]),start=+process.argv[3],n=+process.argv[4],out=fs.openSync(process.argv[5],'w');
const read=f=>fs.readFileSync(path.join(folder,f),'utf8');
let engine=read('engine.js').replace('/*CATALOG*/',()=>read('catalog.json'))
.replace('/*DRAFTDATA*/',()=>read('draftdata.json')).replace('/*JOBS*/',()=>read('jobsA.js')+'\n'+read('jobsB.js'))
.replace('/*QUESTS*/',()=>read('quests.js')).replace('globalThis.Engine={','globalThis.Engine={opening,');
// Faster teacher for data generation only. Both seats have identical budgets.
engine=engine.replace(/const budget=s.active!==side\?8:Math.min\(.*?;/,'const budget=18;')
 .replace('depth<maxDepth','depth<Math.min(maxDepth,3)').replace('next.slice(0,5)','next.slice(0,2)')
 .replace('candidates.slice(0,6)','candidates.slice(0,1)').replace('finalists.length>=9','finalists.length>=1')
 .replace('if(hold&&!finalists','if(false&&hold&&!finalists')
 .replace("n.x.phase==='over'?n.v:reply(n.x,side)","n.x.phase==='over'?n.v:n.v-n.adjust")
 .replace("n.x.phase==='over'?n.v:reply(n.x,side)+n.adjust","n.v");
new Function(engine)();
const E=Engine,t0=Date.now();
let draws=0;
for(let i=start;i<start+n;i++){
 const rng={seed:Math.imul(i+81273,2839013)>>>0};
 const roll=()=>((rng.seed=(Math.imul(rng.seed,1664525)+1013904223)>>>0)/4294967296);
 const jobs=[E.jobs[i%11],E.jobs[Math.floor(roll()*11)]],styles=[i%4,Math.floor(roll()*4)];
 const decks=jobs.map((job,j)=>E.deck(styles[j],rng,job));
 const s=E.create(...decks,{job:jobs[0],enemyJob:jobs[1],seed:rng.seed,style:styles[1]});
 assert(E.mulligan(s,E.opening(s.p[0])));
 const seats=s.p.map((p,j)=>({job:jobs[j],style:styles[j],cards:p.hand.filter(id=>id!==2016).concat(p.deck.slice(-8)).map(id=>E.card(id).code).filter(Boolean)}));
 const first=s.first;
 for(let k=0;s.phase==='battle'&&k<750;k++){
  const side=s.choice?.side??s.active;s.style=styles[side];
  assert(E.act(s,E.ai(s)),'illegal play '+i);
 }
 assert.equal(s.phase,'over');if(s.winner===-1)draws++;
 fs.writeSync(out,JSON.stringify({i,first,seats,winner:s.winner})+'\n');
 if((i-start+1)%250===0)console.log(i-start+1,draws,(Date.now()-t0)/1000);
}
fs.closeSync(out);
