// node model/match.cjs <first pair> <number of pairs> [older source directory]
// Both games within a pair use identical jobs, decks, hands and RNG.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
function load(dir){
 const read=f=>fs.readFileSync(path.join(dir,f),'utf8');
 new Function(read('engine.js').replace('/*CATALOG*/',()=>read('catalog.json'))
 .replace('/*DRAFTDATA*/',()=>read('draftdata.json')).replace('/*JOBS*/',()=>read('jobsA.js')+'\n'+read('jobsB.js'))
 .replace('/*QUESTS*/',()=>read('quests.js')).replace('globalThis.Engine={','globalThis.Engine={opening,'))();
 return Engine;
}
const old=process.argv[4]?load(path.resolve(process.argv[4])):null;
const E=load(root);
new Function(require('./embed.cjs'))();
const net=OpenStoneValue;
const first=Number(process.argv[2]||0),count=Number(process.argv[3]||22);
const times=[[],[]];
let games=0,wins=0,draws=0,pairs=[0,0,0],inferences=0;
const neural=(s,side)=>{inferences++;return net(s,side)};
for(let i=first;i<first+count;i++){
 const r={seed:Math.imul(i+97429,2740579)>>>0},random=()=>((r.seed=(Math.imul(r.seed,1664525)+1013904223)>>>0)/4294967296);
 const styles=[i%4,Math.floor(random()*4)],jobs=[E.jobs[i%11],E.jobs[Math.floor(random()*11)]];
 const decks=jobs.map((j,k)=>E.deck(styles[k],r,j));
 const state=E.create(...decks,{job:jobs[0],enemyJob:jobs[1],seed:r.seed,style:styles[1]});
 E.mulligan(state,E.opening(state.p[0]));
 let diff=0;
 for(const modelSide of [0,1]){
   const s=structuredClone(state);
   for(let step=0;step<1000&&s.phase==='battle';step++){
     const side=s.choice?.side??s.active,withModel=+(side===modelSide);
     s.style=styles[side];
     globalThis.OpenStoneValue=withModel?neural:null;
     const input=old&&!withModel?structuredClone(s):s;
     const t=performance.now();
     const a=(old&&!withModel?old:E).ai(input);
     times[withModel].push(performance.now()-t);
     if(!E.act(s,a))throw Error('Rejected '+[i,modelSide,step,JSON.stringify(a)]);
   }
   if(s.phase!=='over')throw Error('Unfinished pair '+i+' side '+modelSide);
   games++;
   if(s.winner<0)draws++;
   else if(s.winner===modelSide){wins++;diff++}else diff--;
 }
 pairs[Math.sign(diff)+1]++;
 if((i+1-first)%20===0)console.log(i+1-first,wins,games,draws);
}
console.log(JSON.stringify({first,count,baseline:old?'legacy':'search',games,wins,draws,pairs,inferences,
 times:times.map(t=>{t.sort((a,b)=>a-b);return {n:t.length,ms:t.reduce((a,b)=>a+b,0),p95:t[Math.floor(t.length*.95)],max:t.at(-1)}})}));
