'use strict';
// Fit outcome differences between seats, controlling for first player,
// class and play style. No label or move from a real player is used.
// node fit.cjs /path/to/source output.json shard1.jsonl ... shardN.jsonl
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const dir=path.resolve(process.argv[2]),read=f=>fs.readFileSync(path.join(dir,f),'utf8');
new Function(read('engine.js').replace('/*CATALOG*/',()=>read('catalog.json'))
.replace('/*DRAFTDATA*/',()=>read('draftdata.json')).replace('/*JOBS*/',()=>read('jobsA.js')+'\n'+read('jobsB.js'))
.replace('/*QUESTS*/',()=>read('quests.js')))();
const E=Engine,items=new Map();
const rows=process.argv.slice(4).flatMap(f=>fs.readFileSync(f,'utf8').trim().split('\n').map(line=>JSON.parse(line))).sort((a,b)=>a.i-b.i);
assert.equal(new Set(rows.map(r=>r.i)).size,rows.length);
const labels=[],val=[],features=new Map(),columns=new Map();
const side=(x,sign,s)=>{
 const add=(id,v=1)=>x.set(id,(x.get(id)||0)+sign*v);
 add('class/'+s.job);add('style/'+s.style);
 for(const code of s.cards){
  let tags=items.get(code);
  if(!tags){
   const c=E.byCode(code);if(!c?.playable)continue;
   const m=Math.min(8,c.cost),t=c.text;
   tags=['card/'+code,'cost/'+m,'type/'+c.type];
   if(c.hp){
    tags.push('body/'+m);
    if(c.atk+c.hp>=m*2+1)tags.push('stats');
    for(const k of ['guard','shield','rush','lifesteal','reborn','poison','haste','windfury','elusive','stealth'])if(c[k])tags.push(k);
    if(c.atk>0&&m<=2)tags.push('early');
   }
   if(/造成.+伤害|消灭|变形/.test(t))tags.push('remove');
   if(/召唤|复活/.test(t))tags.push('spawn');
   if(/抽|发现/.test(t))tags.push('resource');
   if(/所有敌方|所有随从|其他所有/.test(t))tags.push('area');
   if(/战吼/.test(t))tags.push('battlecry');
   if(/亡语/.test(t))tags.push('deathrattle');
   items.set(code,tags);
  }
  for(const tag of tags)add(tag);
 }
};
for(const r of rows){
 if(r.winner<0)continue;
 const x=new Map([['first',r.first? -1:1]]);
 side(x,1,r.seats[0]);side(x,-1,r.seats[1]);
 // Entire games held out, with all four styles represented in each split.
 if(r.i%5===0){val.push([x,1-r.winner]);continue}
 const i=labels.length;labels.push(1-r.winner);
 for(const [k,v] of x)if(v){
  if(!columns.has(k))columns.set(k,{k,r:[],z:[],weight:0});
  const col=columns.get(k);col.r.push(i);col.z.push(v);
 }
}
const order=[...columns.values()].sort((a,b)=>b.r.length-a.r.length);
function fit(control){
 const linear=new Float64Array(labels.length);
 const subset=order.filter(c=>!control||/^(class\/|style\/|first)/.test(c.k));
 for(const col of subset){
  col.weight=0;
  col.penalty=col.k.startsWith('card/')?36:/^(class\/|style\/|first)/.test(col.k)?6:110;
  col.bound=col.penalty+col.z.reduce((v,z)=>v+.25*z*z,0);
 }
 // Convex logistic objective with ridge shrinkage. Global per-coordinate
 // curvature bound gives deterministic updates, including rare cards.
 for(let pass=0;pass<65;pass++){
  let max=0;
  for(const col of subset){
   const {r,z}=col;
   let grad=-col.penalty*col.weight;
   for(let j=0;j<r.length;j++)grad+=z[j]*(labels[r[j]]-1/(1+Math.exp(-linear[r[j]])));
   const step=grad/col.bound;col.weight+=step;
   for(let j=0;j<r.length;j++)linear[r[j]]+=z[j]*step;
   max=Math.max(max,Math.abs(step));
  }
  if(max<1e-6)break;
 }
 const weights=new Map(subset.map(col=>[col.k,col.weight]));
 let logloss=0,correct=0;
 for(const [x,y] of val){
  let v=0;for(const [key,z] of x)v+=z*(weights.get(key)||0);
  logloss+=Math.log1p(Math.exp(y?-v:v));correct+=+(Number(v>=0)===y);
 }
 return {logloss:logloss/val.length,accuracy:correct/val.length,weights};
}
const {weights:_,...prior}=fit(true),{weights,...model}=fit(false);
const byCode={},report={games:rows.length,train:labels.length,validation:val.length,draws:rows.length-labels.length-val.length,prior,model};
for(const [code,tags] of [...items].sort(([a],[b])=>a<b?-1:a>b?1:0)){
 const card=columns.get('card/'+code);if(!card||card.r.length<8)continue;
 const score=tags.reduce((v,k)=>v+(weights.get(k)||0),0);
 // Small, bounded adjustment. Curve, rune legality and synergy remain primary.
 const boost=Math.round(Math.max(-1.2,Math.min(1.2,4.6*score))*100);
 if(boost)byCode[code]=boost;
}
fs.writeFileSync(process.argv[3],JSON.stringify({report,byCode})+'\n');
console.log(report,Object.keys(byCode).length);
const top=Object.entries(byCode).sort((a,b)=>b[1]-a[1]);
for(const [c,v] of top.slice(0,10).concat(top.slice(-10)))console.log(c,E.byCode(c).name,v);
