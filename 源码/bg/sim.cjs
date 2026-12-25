'use strict';
const assert=require('node:assert/strict');
for(const name of ['core','recruit','powers','spells','fight','bots'])require('./'+name+'.js');
const games=Number(process.argv[2]||40),from=Number(process.argv[3]||1);
let total=0,ms=[],ranks=Array(8).fill(0),heroes=new Set(),top=0;
for(let seed=from;seed<games+from;seed++){
 let s=BG.start(seed*15543);
 try{
  BG.select(s,s.offers[0]);
  for(let p of s.players)heroes.add(p.hero);
  for(let i=0;i<45&&s.phase==='recruit';i++){
   let t=performance.now();BGBots.finish(s,true,true);
   ms.push(performance.now()-t);total++;
   for(let p of s.players){
    assert.ok(p.board.length<=7,'overflow '+p.hero);
    assert.ok(p.gold>=0,'gold '+p.hero);
    let ids=new Set();
    for(let u of [...p.board,...p.shop,...p.hand]){
     assert.ok(Number.isFinite(u.atk)&&Number.isFinite(u.hp),'stats '+u.id);
     assert.ok(!ids.has(u.uid),'duplicated '+u.uid+' '+u.id+' '+p.hero);ids.add(u.uid);
     assert.ok(!u.id.startsWith('BGDUO')&&BG.card(u).mode!=='仅双打','solo '+u.id)
    }
   }
   assert.ok(s.replay&&s.replay.frames.length);
   if(seed%5===0){let json=JSON.stringify(s);top=Math.max(top,json.length);s=JSON.parse(json)}
   BG.advance(s)
  }
  assert.equal(s.phase,'result');ranks[s.players[0].rank-1]++;
 }catch(e){console.error('seed',seed,'turn',s.turn,e.stack);process.exit(1)}
}
ms.sort((a,b)=>a-b);
console.log({games,total,ranks,heroes:heroes.size,p95:ms[Math.floor(.95*ms.length)],max:ms.at(-1),top})
