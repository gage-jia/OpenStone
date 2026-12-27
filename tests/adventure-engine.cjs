'use strict';
const fs=require('fs'),vm=require('vm'),{strict:assert}=require('assert');
// Exercise the personal catalogue without opening or altering a save.
process.chdir(require('node:path').resolve(__dirname,'..'));
const src=s=>fs.readFileSync('源码/'+s,'utf8');
const box={console,performance,structuredClone,CONSTRUCTED:JSON.parse(src('constructed.json')),data:{},say:m=>{throw Error(m)},localPrint:(c,p)=>{const path="App/Cards/"+(c.adventureOnly?"Adventure/":"")+p+(c.faceCode||c.code)+".webp";assert.ok(fs.existsSync(path),path);return path},b:()=>'',view:'test'};
vm.createContext(box);
vm.runInContext(require('../源码/compile-engine.cjs')(),box);
const E=box.E=box.Engine;
assert.ok(!E.library.some(c=>c.adventureOnly));
assert.ok(!E.cards.some(c=>c.adventureOnly));
for(const k in JSON.parse(src('adventure-cards.json'))){
 const c=E.byCode(k);
 assert.equal(E.card(c.id).code,k);
 for(const prefix of ['A','F'])box.localPrint(c,prefix);
}
box.jobs=E.jobs;
vm.runInContext(src('heroes.js')+'\n'+src('adventure.js').replace('/*ADVENTURE_DATA*/{}',()=>require('../源码/adventure-catalog.cjs')(src('adventure-data.json'))).replace('return {open,action,render,finish,portrait,portraitArt}',[
 'return {build,lists,groups,readyPage,modes,',
 'set(x,i=0){m=x;mid=m.id;roster=groups(m);pos=i;route=null},',
 'readyFor(r){route=r;return readyPage()},',
 'trip(a,z){pos=roster.findIndex(x=>x.name===a.hero);zone=z;pickStart=starters().indexOf(a);journey();return route},',
 '}'].join('\n')),box);
const A=box.Adventure;
assert.equal(A.modes.length,17);
assert.ok(A.modes.every(m=>m.id!==18&&m.id!==19));
// Random generation can give a ten-health adventure boss this battlecry.
for (const cap of [10,30]) {
 const deck=Array(30).fill(E.byCode('MIS_703').id);
 const state=E.create(deck.slice(),deck.slice(),{first:1,seed:12,job:'术士',enemyJob:'术士'});
 E.mulligan(state,[]);
 const player=state.p[1];
 player.hp=4;player.maxHp=cap;player.mana=player.maxMana=10;
 player.hand=[deck[0]];
 const action=E.actions(state).find(x=>x.type==='play'&&x.index===0);
 assert.ok(action);
 E.act(state,action);
 assert.equal(player.hp,Math.min(15,cap));
 assert.equal(player.maxHp,cap);
}
let runs=0,steps=0,failures=0,starts=0;
const bad=(e,...info)=>{console.log('FAIL',...info,e.message,e.stack.split('\n').slice(1,4).join(' '));failures++};
const fast=process.argv.includes('--fast');
function test(r,count=fast?2:44){
 const run=A.build(r),s=run.s;
 assert.ok(s.p[0].startingCards.length,'empty player deck');
 assert.equal(s.phase,'mulligan');
 E.mulligan(s,[]);
 for(let i=0;i<count&&s.phase!=='over';i++){
   for(const p of s.p){
    assert.ok(p.hp<=p.maxHp&&Number.isFinite(p.hp));
    assert.ok(E.skillFor(p)?.name,'missing hero power '+p.job);
   }
   const actions=E.actions(s);if(!actions.length)throw Error('no actions '+s.phase);
   const best=actions.filter(a=>a.type!=='end');
   const a=best.length?best[Math.floor(Math.random()*best.length)]:actions[0];
   E.act(s,a);steps++;
 }
 JSON.stringify(s);runs++;
}
for(const m of A.modes){
 A.set(m);let groups=A.groups(m);
 for(let i=0;i<m.fights.length;i++){
  const f=m.fights[i];
  let index=groups.findIndex(x=>x.name===f.group);
  if(index<0)index=0;
  A.set(m,index);
  const r={mid:m.id,pos:index,track:[i],index:0,job:groups[index].job,self:0,ally:0,variant:0,heroic:false,extra:[]};
  if(m.starts.length&&!f.last){
   const a=m.starts[0];Object.assign(r,{job:a.job,skill:a.powers[0],base:a.cards,shrine:a.shrine,heroName:a.hero,start:a.id});
  }
  try{
   A.readyFor(r);
   if(f.event||f.steps)continue;
   test(r);
   for(let j=1;j<=f.variants.length;j++)test({...r,variant:j},2);
   if([1,2,3,4,10,11,12].includes(m.id))test({...r,heroic:true},4);
  }catch(e){bad(e,m.id,i,f.name)}
 }
 for(const a of m.starts)for(let z=1;z<=(m.id===10?5:m.id===11?4:1);z++){
  try{
   const r=A.trip(a,z);
   assert.ok(r.base.length>0,'empty starter '+a.id);
   assert.equal(new Set(r.track).size,r.track.length);
   starts++;
   test(r,1);
  }catch(e){bad(e,m.id,a.id,z)}
 }
 console.log(m.name,runs,steps,failures)
}
console.log({runs,steps,failures,starts,library:E.library.length,arena:E.cards.length});
if(failures)process.exitCode=1;
