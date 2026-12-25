'use strict';
// node qa/ai/clear-proof.cjs new|sourceDirectory [sampleCount] [--strict]
// Generate seeded attack-only positions with 5-7 one-hit minions, no spells
// or triggers, and 2-3 taunts. Compute an independent exact face-damage bound,
// then use the public engine to prove the win and to check the AI's real turn.
const {load,setup,playTurn}=require('./fixture.cjs');
const assert=require('node:assert/strict');
const E=load(process.argv[2]||'new');
const nSamples=+process.argv[3]||500;
let rng=14399;
function rand(scale){rng=(Math.imul(rng,1664525)+1013904223)>>>0;return Math.floor(scale*rng/4294967296)}
function proof(a,g,cache=new Map()){
 if(!g.length)return {power:a.reduce((sum,x)=>sum+x[0],0),play:[]};
 if(a.length<g.length)return {power:-1,play:[]};
 const key=a.map(x=>x[0]+(x[1]?'!':'')).join(',')+'/'+g.map(x=>x[0]+(x[1]?'*':'')).join(',');
 if(cache.has(key))return cache.get(key);
 let best={power:-1,play:[]};
 // Defenders don't interact and hit back for exactly 5, so all attacks that
 // belong to one defender can be grouped without loss of generality.
 const [hp,shield]=g[0];
 for(let i=0;i<a.length;i++){
   const [atk,p]=a[i],rest=a.filter((_,k)=>k!==i),next=g.slice();
   if(shield)next[0]=[hp,0];else if(atk>=hp||p)next.shift();else next[0]=[hp-atk,0];
   const result=proof(rest,next,cache);
   if(result.power>best.power)best={power:result.power,play:[i,...result.play]};
 }
 cache.set(key,best);return best;
}
function verify(params,answer){
 const {s,p,q}=setup(E,params);
 function hit(i,uid){assert(E.act(s,{type:'attack',from:p.board[i].uid,target:uid}));}
 for(const i of answer.play)hit(i,q.board[0].uid);
 assert.equal(q.board.length,0);
 for(const u of [...p.board])assert(E.act(s,{type:'attack',from:u.uid,target:q.uid}));
 assert.equal(s.winner,p.side);
}
let legal=0,mistake=0,pass=0;
for(let i=0;i<nSamples;i++){
 const count=5+rand(3);
 const a=Array.from({length:count},()=>[rand(9)+1,rand(12)===0]);
 const g=Array.from({length:2+rand(2)},()=>[rand(10)+4,rand(4)===1]);
 if(!g.some(v=>v[0]>=8))continue;
 const answer=proof(a,g);if(answer.power<=0||answer.power>30)continue;
 const params={friends:a.map(([atk,poison])=>[atk,5,{poison}]),foes:g.map(([hp,shield])=>[5,hp,{guard:true,shield:!!shield}]),otherLife:answer.power};
 verify(params,answer);legal++;
 const {s,p,actions}=playTurn(E,params);
 if(s.winner!==p.side){
   mistake++;if(actions[0].type==='end')pass++;
   if(mistake<6)console.log(JSON.stringify({i,a,g,answer,actions}));
 }
}
console.log('Total',nSamples,'proven lethal',legal,'missed',mistake,'of which immediate pass',pass);
if(mistake&&process.argv.includes('--strict'))process.exitCode=1;
