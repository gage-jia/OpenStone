const vm=require('node:vm'),assert=require('node:assert/strict');
const script=require('./compile-engine.cjs')();
const ctx={};vm.createContext(ctx);vm.runInContext(script,ctx);
const E=ctx.Engine;assert.equal(E.cards.length,1041);assert.equal(E.library.length,1759);let moves=0;
for(const [i,job]of E.jobs.entries()){
 const seed={seed:99421+i};const deck=E.deck(i%4,seed,job);
 assert.equal(deck.length,30);let b=E.create(deck,null,{job,enemyJob:E.jobs[(i+2)%11],seed:seed.seed});
 E.mulligan(b,[]);let n=0;
 while(b.phase!=='over'&&n<800){b=JSON.parse(JSON.stringify(b));assert(E.act(b,E.ai(b)));n++;moves++}
 assert.equal(b.phase,'over');console.log(job,n,b.turn,b.winner)
}
console.log('No require or network interface available. Inline engine passed after JSON rehydration before every one of '+moves+' actions.');
