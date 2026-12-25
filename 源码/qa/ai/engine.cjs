'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const newDir=path.resolve(__dirname,'../..');
if(!process.env.OPENSTONE_OLD_SOURCE)throw Error('请用 OPENSTONE_OLD_SOURCE 指定旧版源码目录');
const oldDir=path.resolve(process.env.OPENSTONE_OLD_SOURCE);
function load(dir,{audit=false}={}){
 const read=f=>fs.readFileSync(path.join(dir,f),'utf8');
 const embed=require(path.join(dir,'model/embed.cjs')).replaceAll('TidesValue','OpenStoneValue');
 const data=JSON.parse(read('catalog.json'));
 for(const c of Object.values(data))for(const f of ['flavor','artist','howToEarn','howToEarnGolden','dbfId','collectionText'])delete c[f];
 const engine=read('engine.js').replaceAll('TidesValue','OpenStoneValue')
  .replace('/*CATALOG*/',()=>JSON.stringify(data)).replace('/*DRAFTDATA*/',()=>read('draftdata.json'))
  .replace('/*JOBS*/',()=>read('jobsA.js')+'\n'+read('jobsB.js')).replace('/*QUESTS*/',()=>read('quests.js'))
  .replace('globalThis.Engine={','globalThis.Engine={opening,summon,hasGuard,alive,attackCount,');
 // Model features reference the lexical Engine. A local globalThis keeps both
 // engines and networks separate; generated ids are decoded by each engine.
 const box=Object.create(null);
 const compiled=audit?engine.replace('function offer(',`
 function offer(deckIds=[],rand=null,job='法师'){
   const seed=rand?.seed;
   const ids=rawOffer(deckIds,rand,job);
   if(globalThis.observed)globalThis.observed.push({seed,after:rand.seed,job,deck:deckIds.slice(),ids:ids.slice()});
   return ids;
 }
 function rawOffer(`):engine;
 const E=Function('globalThis',embed+'\n'+compiled+'\nconst Engine=globalThis.Engine;return Engine;')(box);
 const net=box.OpenStoneValue;
 assert.equal(typeof net,'function');assert.equal(typeof E.ai,'function');
 const info={engine:createHash('sha256').update(engine).digest('hex').slice(0,16),model:createHash('sha256').update(embed).digest('hex').slice(0,16),inferences:0};
 box.OpenStoneValue=(s,side)=>{const v=net(s,side);assert(Number.isFinite(v));info.inferences++;return v};
 function observe(fn){
  assert(audit);
  const calls=box.observed=[];
  try{return {deck:fn(),calls}}finally{delete box.observed}
 }
 return {E,info,observe};
}
function engines(same=false,{audit=false}={}){
 const refs=[load(oldDir,{audit}),load(same?oldDir:newDir,{audit})];
 const [o,n]=refs.map(t=>t.E);
 assert.deepEqual(o.library.map(c=>[c.code,c.id]),n.library.map(c=>[c.code,c.id]));
 assert.deepEqual(o.jobs,n.jobs);
 assert.equal(refs[0].info.model,refs[1].info.model,'Expected identical local model');
 return refs;
}
function position(E,i){
 const r={seed:Math.imul(i+97429,2740579)>>>0},rand=()=>((r.seed=(Math.imul(r.seed,1664525)+1013904223)>>>0)/4294967296);
 const styles=[i%4,Math.floor(rand()*4)],jobs=[E.jobs[i%11],E.jobs[Math.floor(rand()*11)]];
 const decks=jobs.map((j,k)=>E.deck(styles[k],r,j));
 const state=E.create(...decks,{job:jobs[0],enemyJob:jobs[1],seed:r.seed,style:styles[1]});
 assert(E.mulligan(state,E.opening(state.p[0])));
 return {jobs,styles,state};
}
module.exports={engines,position};
