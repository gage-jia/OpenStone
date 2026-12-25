'use strict';
const fs=require('node:fs'),path=require('node:path');
const features=require('./features.js');
const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
// Fast self-play teacher. Reduce computation only in data collection.
let src=read('engine.js').replace('/*CATALOG*/',()=>read('catalog.json'))
.replace('/*DRAFTDATA*/',()=>read('draftdata.json')).replace('/*JOBS*/',()=>read('jobsA.js')+'\n'+read('jobsB.js'))
.replace('/*QUESTS*/',()=>read('quests.js')).replace('globalThis.Engine={','globalThis.Engine={opening,')
.replace('395,155+live.length*8','68,32+live.length*2').replace('depth<maxDepth','depth<Math.min(maxDepth,4)')
.replace('next.slice(0,5)','next.slice(0,3)').replace('candidates.slice(0,6)','candidates.slice(0,2)')
.replace('ply<3','ply<1').replace('replies.slice(0,5)','replies.slice(0,2)');
new Function(src)();
const E=Engine,offset=Number(process.argv[2]||0),count=Number(process.argv[3]||80);
const file=fs.openSync(process.argv[4]||'selfplay.csv','w');
let samples=0,moves=0,start=Date.now();
for(let game=offset;game<offset+count;game++){
 const rng={seed:((game+347001)*2374391)>>>0};
 const random=()=>((rng.seed=(Math.imul(rng.seed,1664525)+1013904223)>>>0)/4294967296);
 const jobs=[E.jobs[game%E.jobs.length],E.jobs[Math.floor(random()*11)]];
 const styles=[game%4,Math.floor(4*random())], decks=jobs.map((j,k)=>E.deck(styles[k],rng,j));
 const s=E.create(...decks,{job:jobs[0],enemyJob:jobs[1],seed:rng.seed,style:styles[1]});
 E.mulligan(s,E.opening(s.p[0]));
 const rows=[];
 for(let i=0;s.phase==='battle'&&i<750;i++){
   const side=s.choice?.side??s.active;
   s.style=styles[side];
   let a;
   if(random()<(game%4)*.038){
     const all=E.actions(s).filter(x=>x.type!=='end');a=all[Math.floor(random()*all.length)];
   }
   if(!a)a=E.ai(s);
   if(!E.act(s,a))throw Error('Rejected move, game '+game);
   moves++;
   if(a.type==='end'&&s.phase==='battle'&&s.active!==side){
     const row=features(s,side);
     if(!row.every(Number.isFinite))throw Error('Bad vector '+game);
     rows.push([side,row]);
   }
 }
 if(s.phase!=='over')throw Error('Unfinished game '+game);
 if(s.winner>=0) {
   fs.writeSync(file,rows.map(([side,f])=>game+','+Number(s.winner===side)+','+f.join(',')+'\n').join(''));
   samples+=rows.length;
 }
 if((game-offset+1)%100===0)console.log(game-offset+1,moves,samples,(Date.now()-start)/1000);
}
fs.closeSync(file);
console.log('done',count,moves,samples,(Date.now()-start)/1000);
