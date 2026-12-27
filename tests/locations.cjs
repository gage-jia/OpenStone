'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const E=require('../源码/exp-engine.cjs'),id=k=>E.byCode(k).id;
const catalog=require('../源码/catalog.json');
const src=name=>fs.readFileSync(require.resolve('../源码/'+name),'utf8');
const ui={E,C:E.card,showStat:x=>x,artOf:()=>''};
vm.runInNewContext(src('pieces.js')+'\n'+src('active-text.js')+'\nglobalThis.pieces=Pieces;globalThis.ink=CardInk;',ui);
// Independent snapshot of the supplied 生命或耐久 column, including reprints and forms.
const charges={
 2:'BE_251 BE_561 CATA_477 CATA_492 CORE_REV_333 CORE_REV_371 CORE_REV_750 CORE_REV_942 DEEP_019 EDR_454 ETC_449 ETC_533 GDB_136t JAIL_511 JAIL_877 JAM_009 MEND_044 MIS_919 REV_333 REV_371 REV_750 REV_942 SC_000 SC_403 TIME_890t2 TLC_100t1 TLC_100t2 TLC_100t3 TLC_433t2 TLC_449 TOY_507 TTN_465 WON_015 WON_053t WON_053t2 WON_053t3 WON_053t4 WON_053t5 WON_053t6 WON_053t7 WON_103 WW_001t11',
 3:'BE_780 CATA_301 CATA_584 CORE_REV_290 CORE_REV_362 CORE_REV_602 CORE_REV_923 CORE_REV_983 CORE_REV_990 EDR_520 FIR_907 JAIL_887 JAIL_987 NX2_036 REV_290 REV_362 REV_602 REV_923 REV_983 REV_990 SC_019 SC_751 TIME_044 TIME_044t1 TIME_044t2 TIME_211t1 TIME_211t1t TIME_211t2 TIME_211t2t TIME_436 TIME_436t1 TIME_436t2 TIME_446 TIME_810 TIME_810t1 TIME_810t2 TOY_359 TOY_512 TOY_850 TTN_090 VAC_409 VAC_517 VAC_522 VAC_929 WW_359t',
 4:'VAC_334',5:'CATA_527 VAC_425',8:'VAC_923t'
};
const expected=new Map(Object.entries(charges).flatMap(([n,codes])=>codes.split(' ').map(k=>[k,+n])));
const loc=c=>c.type==='location';
assert.deepEqual(new Set(Array.from(E.library.filter(loc),c=>c.code)),new Set(expected.keys()));
const deck={main:[['TIME_053',30]],cl:'法师',total:30,side:[]};
function start(first=0,mode='',seed=655){
 const s=mode?E.constructedMatch(mode,deck,deck,{first,seed}):E.create([],[],{first,seed,job:'法师',enemyJob:'法师'});
 s.phase='battle';
 for(const p of s.p){p.hand=[];p.deck=Array(20).fill(id('TIME_053'));p.mana=p.maxMana=10}
 return s;
}
const play=(s,k,target)=>{
 const p=s.p[s.active];p.mana=20;
 const index=p.hand.push(typeof k==='number'?k:id(k))-1;
 assert(E.act(s,{type:'play',index,target:target?.uid??null}),String(k));
};
const choose=(s,index=0)=>assert(E.act(s,{type:'choose',index}));
const use=(s,u,t)=>assert(E.act(s,{type:'location',uid:u.uid,target:t?.uid??null}),E.card(u.id).name);
const canUse=(s,u)=>E.actions(s).some(a=>a.type==='location'&&a.uid===u.uid);
const end=s=>assert(E.act(s,{type:'end'}));
const reload=s=>JSON.parse(JSON.stringify(s));
const token=(s,p)=>E.summon(s,p,id('TIME_053'));
const fresh=(u,n)=>{
 assert(u.location);
 assert.deepEqual([u.hp,u.maxHp,u.cooldown],[n,n,0],E.card(u.id).name);
 assert(ui.pieces.statsFor(u).includes('wearGem"><b>'+n+'</b>'));
};
for(const [k,n] of expected){
 const c=E.byCode(k);
 assert.deepEqual([catalog[k].health,catalog[k].durability,c.durability,c.hp],[n,n,n,0],k);
 assert(ui.pieces.statsFor(c).includes('wearGem"><b>'+n+'</b>'));
 for(const v of [c.id,E.modifyCard(c,{foil:true}),E.modifyCard(c,{generated:true,cost:-1}),E.modifyCard(c,{opponentCopy:true})]){
   const s=start(),p=s.p[0];
   assert.equal(E.card(v).durability,n,k);play(s,v);
   assert.equal(p.board.length,1,k);fresh(p.board[0],n);
   assert.equal(p.locationCount,0);assert(!s.choice);
 }
}
for(const n of [2312,2449,2527,2528,2529,2740,2741,2742]){
 const c=E.card(n);assert.equal(c.durability,expected.get(c.faceCode),c.name);
}
console.log('91 printed locations, normal/foil/generated/copied hands, live counters and 8 internal forms passed.');
for(const mode of ['','标准','狂野']){
 const pool=new Set(Array.from((mode?E.library:E.cards).filter(c=>loc(c)&&!c.generatedOnly&&(!mode||c.constructedPool?.includes(mode))),c=>c.name));
 const seen=new Set();
 for(let i=0;i<700&&seen.size<pool.size;i++){
   const side=i%2,s=start(side,mode,10103*i+1),p=s.p[side];
   play(s,'VAC_506');
   assert.equal(p.board.length,3);
   for(const u of p.board.slice(1)){
     const c=E.card(u.id);assert(pool.has(c.name));seen.add(c.name);fresh(u,expected.get(c.code));
   }
 }
 assert.deepEqual(seen,pool);
 console.log('Captain',mode||'Arena',seen.size,'distinct location names passed.');
}
for(const side of [0,1]){
 {
   let s=start(side);const p=s.p[side];play(s,'VAC_522');const u=p.board[0];fresh(u,3);
   use(s,u);assert(s.choice.ids.every(i=>E.card(i).type==='spell'&&E.card(i).cost<=3));choose(s);
   assert.deepEqual([u.hp,u.maxHp,u.cooldown],[2,3,2]);assert(!canUse(s,u));
   assert(ui.ink.stats({...E.card(u.id),originalId:u.id,durability:u.hp}).includes('>2</text>'));
   play(s,2016);assert(canUse(s,u));assert.equal(u.hp,2);
   use(s,u);choose(s);assert.equal(u.hp,1);assert.equal(u.cooldown,2);
   s=reload(s);E.restoreLocations(s);
   const v=s.p[side].board[0];assert.equal(v.hp,1);
   end(s);end(s);assert.equal(v.cooldown,1);assert(!canUse(s,v));
   end(s);end(s);assert(canUse(s,v));use(s,v);choose(s);assert(!E.entity(s,v.uid));
   assert.equal(s.p[side].locationCount,3);assert.equal(s.p[side].deaths.length,0);
 }
 {
   const s=start(side),p=s.p[side];play(s,'VAC_522');const u=p.board[0];
   u.hp=u.maxHp=1;E.restoreLocations(s);fresh(u,3);E.restoreLocations(s);fresh(u,3);
   use(s,u);choose(s);play(s,'VAC_529',u);const v=p.board.at(-1);
   assert.notEqual(v.uid,u.uid);assert.deepEqual([v.hp,v.maxHp,v.cooldown],[2,3,2]);
   play(s,2016);assert(canUse(s,u)&&canUse(s,v));use(s,v);choose(s);assert.equal(u.hp,2);
   assert.deepEqual([v.hp,v.cooldown],[1,2]);assert.equal(u.cooldown,0);
 }
 {
   const s=start(side),p=s.p[side];play(s,'BE_561');const u=p.board[0];
   for(let i=0;i<6;i++)token(s,p);
   assert(!canUse(s,u));assert(!E.playFree(s,p,id('VAC_522')));
   p.hp=10;play(s,'SC_020',u);assert.equal(p.hp,18);
   assert.deepEqual([u.hp,u.cooldown,p.locationCount],[1,0,0]);
   use(s,u);assert.equal(p.board.length,7);assert(!E.entity(s,u.uid));
   assert.equal(E.card(p.board.at(-1).id).code,'BE_561t');
 }
 {
   const s=start(side),p=s.p[side];for(let i=0;i<5;i++)token(s,p);
   play(s,'VAC_506');assert.equal(p.board.length,7);const u=p.board.at(-1);
   fresh(u,expected.get(E.card(u.id).code));
 }
 {
   const s=start(side),p=s.p[side];play(s,'BE_780');const u=p.board[0];
   assert(!canUse(s,u));
   for(const i of [0,1,2])p.history.push(E.cards.find(c=>c.code!=='BE_780'&&c.runes?.[i]).id);
   use(s,u);assert.equal(u.hp,2);assert.equal(E.card(p.board.at(-1).id).cost,5);
 }
 for(const k of ['CORE_REV_023','REV_023']){
   const s=start(side,'狂野'),p=s.p[side];play(s,'SC_019');const u=p.board[0];end(s);
   play(s,k,u);assert(!E.entity(s,u.uid));assert.equal(p.board[0].hp,8);assert(!p.deaths.length);
 }
 {
   const s=start(side,'狂野'),p=s.p[side];play(s,'CATA_527');const u=p.board[0];
   use(s,u,s.p[1-side]);play(s,2016);assert.equal(u.cooldown,2);
   play(s,'BT_753');assert(canUse(s,u));assert.equal(u.hp,4);
 }
 {
   const s=start(side),p=s.p[side],t=token(s,p);
   play(s,'TIME_044');const u=p.board.at(-1);play(s,'SC_020',u);use(s,u,t);
   assert(!t.bSpread&&!t.shield);assert.equal(u.hp,1);assert.equal(E.card(u.id).faceCode,'TIME_044t1');
   play(s,'TIME_EVENT_997',u);use(s,u,t);assert(t.bSpread);assert(!t.shield);assert(!E.entity(s,u.uid));
   assert.equal(E.card(p.board.at(-1).id).cost,3);
 }
 {
   const s=start(side),p=s.p[side];play(s,'VAC_438');
   assert(s.choice.ids.every(k=>loc(E.card(k))));choose(s);const c=E.card(p.hand[0]);
   assert(E.act(s,{type:'play',index:0}));fresh(p.board.at(-1),expected.get(c.code));
 }
}
console.log('Both sides passed cooldown, reopen, spending, old saves, copy, board capacity, rune locks, removal, deathrattles and discovery.');
// Test every collectible in an actual battle, with room, legal targets and
// resources for conditional activations. Some abilities ask a follow-up question.
const printed=E.library.filter(c=>loc(c)&&c.collectible);
for(const c of printed){
 const s=start(0,'狂野'),[p,q]=s.p;
 const ally=E.summon(s,p,id('CORE_EX1_096'));ally.hp=1;
 E.summon(s,p,id('EX1_572'));token(s,q).hp=1;
 p.corpses=4;p.hand=[id('TIME_053'),id('CS2_029')];
 for(const i of [0,1,2])p.history.push(E.cards.find(x=>x.code!=='BE_780'&&x.runes?.[i]).id);
 play(s,c.code);const u=p.board.find(v=>v.location);
 const a=E.actions(s).find(a=>a.type==='location'&&a.uid===u.uid);
 assert(a,c.code+' '+c.name);
 assert(E.act(s,a));assert.equal(u.hp,expected.get(c.code)-1,c.code);
 assert.equal(p.locationCount,1,c.code);
 for(let i=0;i<12&&s.choice;i++)choose(s);
 assert(!s.choice,c.code);
}
for(const side of [0,1]){
 const mode='狂野';
 {
   const s=start(side,mode),p=s.p[side];play(s,'CATA_477');const u=p.board[0];
   assert(!canUse(s,u));p.hand=[2016,...Array(5).fill(id('TIME_053'))];use(s,u);choose(s,3);choose(s,1);
   assert.deepEqual(Array.from(p.hand,i=>E.card(i).hp),[0,2,2,2,2,4]);
 }
 {
   const s=start(side,mode),p=s.p[side];play(s,'ETC_533');const u=p.board[0],t=token(s,p);
   assert(!canUse(s,u));p.corpses=3;use(s,u,t);assert(t.reborn);assert.equal(p.corpses,0);
 }
 {
   const s=start(side,mode),p=s.p[side];play(s,'CORE_REV_942');use(s,p.board[0]);play(s,'REV_943');
   assert.deepEqual(Array.from(E.crew(p),v=>v.hp),[1,1,2,2]);
   play(s,'REV_943');assert.deepEqual(Array.from(E.crew(p),v=>v.hp),[1,1,2,2,3,3]);
 }
 {
   const s=start(side,mode),p=s.p[side];play(s,'JAIL_887');const u=p.board[0];assert(!canUse(s,u));
   p.hand=[id('TIME_053')];use(s,u);choose(s);assert.equal(p.board.at(-1).id,id('JAIL_887t3'));
   play(s,'SC_020',u);play(s,'SC_020',u);assert(p.board.some(x=>x.id===id('JAIL_887t2')));
   end(s);assert(p.board.some(x=>x.id===id('TIME_053')));
 }
 {
   const s=start(side,mode),p=s.p[side],q=s.p[1-side];play(s,'GDB_136t');const u=p.board[0];assert(!canUse(s,u));
   play(s,'CS2_029',q);play(s,'VAC_529',u);const copy=p.board.at(-1);
   use(s,copy,q);assert.deepEqual([q.hp,u.hp,copy.hp],[18,2,1]);
 }
 {
   const s=start(side,mode),p=s.p[side];p.startingCards=Array.from({length:10},(_,i)=>E.cards.find(c=>c.cost===i).id);
   play(s,'TLC_100');choose(s);choose(s);choose(s);
   const custom=E.card(p.hand[0]);assert.equal(custom.components.length,2);assert.equal(custom.durability,2);
   assert(E.act(s,{type:'play',index:0}));const u=p.board[1];fresh(u,2);
   play(s,'VAC_529',u);const v=p.board.at(-1);assert.equal(v.id,u.id);
   assert.equal(E.card(v.id).components.length,2);
 }
}
console.log(printed.length,'collectible prints activated, plus hand selection, relic, discard, projection and crafted copies.');
for(const side of [0,1]){
 {
   const s=start(side),p=s.p[side];play(s,'VAC_334');const u=p.board[0];
   p.hand=[id('TIME_053')];use(s,u);
   assert(E.act(s,{type:'play',index:0}));assert.equal(u.cooldown,2);
   assert(E.act(s,{type:'play',index:0}));assert(canUse(s,u));assert.equal(u.hp,3);
 }
 {
   const s=start(side),p=s.p[side];play(s,'VAC_409');const u=p.board[0];
   use(s,u);p.hand=[id('VAC_506')];assert.equal(E.cost(s,p,0),5);
   assert(E.act(s,{type:'play',index:0}));assert(canUse(s,u));assert.equal(u.hp,2);
 }
 {
   const s=start(side),p=s.p[side];play(s,'VAC_517');const u=p.board[0];
   E.summon(s,p,id('VAC_956'));use(s,u);if(s.choice)choose(s);
   assert(canUse(s,u));assert.deepEqual([u.hp,p.armor],[2,3]);
   p.hand=[id('VAC_439')];assert.equal(E.cost(s,p,0),8);
   play(s,'SC_020',u);assert.equal(E.cost(s,p,0),8);assert.equal(p.armor,3);
 }
 {
   const s=start(side),p=s.p[side];play(s,'VAC_425');const u=p.board[0];use(s,u);
   const t=token(s,p);E.damage(s,t,20);E.settle(s);assert(canUse(s,u));assert.equal(u.hp,4);
 }
 {
   const s=start(side),p=s.p[side],q=s.p[1-side];play(s,'VAC_929');const u=p.board[0];
   use(s,u);p.atk=1;p.ready=true;assert(E.act(s,{type:'attack',from:p.uid,target:q.uid}));assert(canUse(s,u));
 }
 {
   const s=start(side),p=s.p[side],q=s.p[1-side];play(s,'VAC_923');const u=p.board[0],t=token(s,q);
   assert(E.act(s,{type:'attack',from:u.uid,target:t.uid}));
   assert(u.location);assert.deepEqual([u.hp,u.maxHp],[1,8]);E.restoreLocations(s);assert.equal(u.hp,1);
   const friend=token(s,p);use(s,u,friend);assert(friend.rush);assert.equal(friend.atk,10);assert(!E.entity(s,u.uid));
 }
 for(const k of ['TIME_436','TIME_810','TIME_044']){
   const s=start(side),p=s.p[side],q=s.p[1-side],ally=token(s,p);
   play(s,k);const u=p.board.at(-1);
   for(let i=1;i<=3;i++){
     if(k==='TIME_810')token(s,q);
     use(s,u,k==='TIME_044'?ally:undefined);
     if(s.choice)choose(s);
     assert.equal(u.hp,3-i);
     if(i<3){
       const c=E.card(u.id);assert.equal(c.faceCode||c.code,k+'t'+i);
       assert.equal(u.cooldown,2);end(s);end(s);end(s);end(s);
     }
   }
   assert(!E.entity(s,u.uid));if(k==='TIME_044')assert(ally.shield);
 }
}
console.log('Both sides passed all six vacation reopen conditions, activation counters, transformation and three time advances.');
