'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(__dirname+'/../'+file,'utf8');
const runtime=require('../model/embed.cjs');
const bundled=read('../App/index.html');
assert(bundled.includes(runtime));
const fixture=JSON.parse(read('model/fixture.json'));
const sandbox={};
vm.runInNewContext(runtime.replace('globalThis.OpenStoneValue=', 'globalThis.score=predict;globalThis.OpenStoneValue='),sandbox);
fixture.inputs.forEach((f,i)=>assert(Math.abs(sandbox.score(f)-fixture.logits[i])<1e-6));
console.log('PASS Python training and offline JS agree on',fixture.inputs.length,'fixtures');
vm.runInThisContext(bundled.split('<script id="arenaRules">')[1].split('</script>')[0]);
const E=Engine,net=OpenStoneValue,seed={seed:4329187};
let count=0,calls=0,changed=0,tests=0;
for(let i=0;i<11;i++){
 const job=E.jobs[i],b=E.create(E.deck(i%4,seed,job),null,{seed:seed.seed,job,enemyJob:E.jobs[(i+1)%11],style:i%4});
 E.mulligan(b,[]);
 for(let j=0;j<36&&b.phase==='battle';j++){
   const side=b.choice?.side??b.active;
   if(j===0){
    const other=structuredClone(b);other.p[1-side].hand.fill(E.byCode('CS2_029').id);other.p[0].deck.reverse();other.p[1].deck.reverse();
    assert.equal(net(b,1-side),net(other,1-side));
    other.p[1-side].hp=1;assert(net(b,1-side)>net(other,1-side));tests++;
   }
   const before=JSON.stringify(b);
   globalThis.OpenStoneValue=null;const a=E.ai(b);
   globalThis.OpenStoneValue=(state,whom)=>{
     assert(state.sim&&state.phase==='battle'&&state.active!==whom);
     const v=net(state,whom);assert(Number.isFinite(v));calls++;return v;
   };
   const choice=E.ai(b);count++;
   assert.equal(before,JSON.stringify(b));
   if(JSON.stringify(a)!==JSON.stringify(choice))changed++;
   assert(E.act(b,choice));
 }
}
assert(changed&&calls);
console.log('PASS blinded input, sensitivity to own health, stable state, legal moves',{tests,count,calls,changed});
