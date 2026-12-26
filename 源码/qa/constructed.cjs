'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const sets=require('../constructed.json');
try{eval(require('../compile-engine.cjs')())}catch(e){console.error(e.message,e.stack.slice(0,500));process.exit(1)}
const E=globalThis.Engine,code=i=>E.card(i).code,id=k=>E.byCode(k).id;
const ai=process.argv.includes('--ai'),shard=+process.argv[3],offset=+process.argv[4]||0;
let played=0,choices=0,turns=0,bands=0,cards=new Set();
function play(s,d){
 let step=0;
 while(s.phase==='battle'&&step++<800){
  const a=E.ai(s);
  if(s.choice)choices++;
  assert.ok(E.act(s,a),'动作无效 '+JSON.stringify(a));
 }
 assert.equal(s.phase,'over');
 console.log('OK',s.constructed,d.name,s.turn,step,s.winner);
 turns+=s.turn;
}
function band(mode,d,other,side){
 const args=side?[other,d]:[d,other];
 const s=E.constructedMatch(mode,...args,{first:side,seed:39041});
 E.mulligan(s,[]);s.active=side;s.choice=null;s.pending=[];
 const p=s.p[side];p.hand=[id('ETC_080')];p.mana=p.maxMana=10;p.follow=[];
 const action=E.actions(s).find(a=>a.type==='play'&&a.index===0);
 assert.ok(action&&E.act(s,action));
 assert.equal(s.choice?.side,side);
 assert.deepEqual(s.choice.ids.map(code),d.band);
 assert.equal(s.choice.ids.length,3);
 assert.ok(!s.choice.ids.some(i=>code(i).startsWith('TOY_330t')));
 // Choices must survive a full round trip through the browser save format.
 const saved=JSON.stringify(s);
 for(let index=0;index<3;index++){
  const copy=JSON.parse(saved);
  assert.ok(E.act(copy,{type:'choose',index}));
  assert.deepEqual(copy.p[side].hand.map(code),[d.band[index]]);
  assert.deepEqual(copy.p[1-side].hand,s.p[1-side].hand);
 }
 const m=E.ai(s);assert.equal(m.type,'choose');assert.ok(E.act(s,m));
 assert.deepEqual(s.p[side].hand.map(code),[d.band[m.index]]);
 bands++;
}
for(const [mode,{decks,cards:entries}] of Object.entries(sets)){
 assert.equal(decks.length,33);
 assert.equal(new Set(decks.map(d=>d.cl)).size,11);
 for(const cl of E.jobs)assert.equal(decks.filter(d=>d.cl===cl).length,3);
 for(const [k,c] of Object.entries(entries)){
   cards.add(k);assert.ok(E.byCode(k)?.playable,'卡牌缺失 '+k);
   if(c.path)assert.ok(fs.existsSync(path.join(__dirname,'../../App',c.path)),c.path);
   else assert.equal(k,'JAIL_EVENT_100t');
 }
 for(const d of decks){
  if(ai&&Number.isInteger(shard)&&d.idx%3!==shard)continue;
  const enemy=decks[(d.idx+13+offset)%decks.length];
  let s;
  try{
   s=E.constructedMatch(mode,d,enemy,{seed:1701+d.idx+offset,style:d.idx%4});
   const p=s.p[0];
   assert.equal(p.job,d.cl);assert.equal(p.constructed.main.length,d.total);
   assert.deepEqual(p.constructed.main.map(code),d.main.flatMap(([k,n])=>Array(n).fill(k)));
   assert.deepEqual((p.constructed.side.ETC_080||[]).map(code),d.band);
   const has=k=>p.constructed.main.map(code).includes(k);
   if(has('REV_018')||has('JAIL_430'))assert.equal(p.hp,40);
   if(has('JAIL_430'))assert.equal(p.startingCards.length,d.total+20);
   if(has('JAIL_397'))assert.equal(p.startingCards.length,d.total+10);
   if(has('JAIL_504')&&!s.p[1].constructed.main.map(code).includes('JAIL_504'))assert.equal(s.first,1);
   if(has('DMF_254'))assert.equal(p.startingCards.map(code).filter(k=>/^DMF_254t[3457]$/.test(k)).length,4);
   if(has('TOY_330'))assert.ok(E.card(p.constructed.main.find(i=>code(i)==='TOY_330')).hp>0);
   if(!ai&&d.band.length){
    assert.equal(d.band.length,3);
    for(const side of [0,1])band(mode,d,decks[d.idx===30?32:30],side);
   }
   assert.ok(E.mulligan(s,[]));assert.ok(E.actions(s).length);
   if(ai)play(s,d);
   played++;
  }catch(e){
   console.error('FAIL',mode,d.name,enemy.name,s?.turn,s?.p?.[s.active].hand.map(code),e.message,e.stack.slice(0,560));
   process.exitCode=1;
  }
 }
}
if(!ai){
 // Zola can copy E.T.C. The golden replay must use the same band, even with
 // another E.T.C. deck on the opposite side and a Zilliax kit in both decks.
 const list=sets.狂野.decks;
 const s=E.constructedMatch('狂野',list[30],list[32],{seed:77,first:0});
 E.mulligan(s,[]);const p=s.p[0];
 p.hand=[id('ETC_080')];p.mana=p.maxMana=20;
 const playFirst=()=>assert.ok(E.act(s,E.actions(s).find(a=>a.type==='play'&&a.index===0)));
 playFirst();
 assert.ok(E.act(s,{type:'choose',index:1}));
 assert.equal(code(p.hand[0]),'LOOT_516');
 playFirst();
 assert.equal(code(p.hand[0]),'ETC_080');
 assert.ok(E.card(p.hand[0]).golden);
 playFirst();
 assert.deepEqual(s.choice.ids.map(code),list[30].band);
 assert.notDeepEqual(s.choice.ids.map(code),list[32].band);
 assert.throws(()=>E.constructedMatch('狂野',{...list[30],side:list[30].side.slice(1)},list[32]),/酋长/);
 assert.equal(cards.size,1362);
}
console.log({played,turns,choices,bands,cards:cards.size});
if(!ai){assert.equal(played,66);assert.equal(bands,34)}
