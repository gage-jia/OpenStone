'use strict';
const fs=require('fs'),assert=require('node:assert/strict'),path=require('path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const lib=read('engine.js').replace('/*DRAFTDATA*/',()=>read('draftdata.json')).replace('/*CATALOG*/',()=>read('catalog.json')).replace('/*JOBS*/',()=>read('jobsA.js')+'\n'+read('jobsB.js')).replace('/*QUESTS*/',()=>read('quests.js')).replace('globalThis.Engine={','globalThis.Engine={effects,discover,damage,summon,settle,destroy,shuffled,crew,modifyCard,hooks,playFree,');
eval(lib);
const E=Engine,C=E.card,eq=assert.deepEqual,ok=assert.ok,id=code=>typeof code==='number'?code:E.byCode(code).id;
let s,p,q,checks=0;
const act=a=>{assert(E.act(s,a),JSON.stringify(a)+' '+JSON.stringify(E.actions(s)));checks++};
const save=()=>{const before=E.actions(s);s=JSON.parse(JSON.stringify(s));[p,q]=s.p;eq(E.actions(s),before)};
function start(code){
 const job=E.byCode(code).jobs[0],deck=[...Array(29).fill(2000),id(code)];
 s=E.create(deck,Array(30).fill(2000),{first:0,job,seed:331});[p,q]=s.p;
 if(code!=='VAC_464')eq(p.hand[0],id(code));
 ok(E.mulligan(s,[]));p.hand=[id(code)];p.mana=p.maxMana=10;
 q.hand=[];p.deck=Array(30).fill(2000);q.deck=Array(30).fill(2000);
 eq(p.quest,undefined);act({type:'play',index:0,target:null});
 const r=code==='VAC_464'?p.sideQuest:p.quest;
 eq(r.code,code);ok(r.detail&&r.label);eq(r.n,0);save();
}
const summon=(who,key)=>E.summon(s,who,id(key)),kill=u=>{E.destroy(s,u);E.settle(s)};
const play=(key,t=null)=>{p.hand.push(id(key));p.mana=10;act({type:'play',index:p.hand.length-1,target:t?.uid??null})};
const use=(key,t=null)=>{p.mana=10;const i=p.hand.findIndex(v=>E.sameCard(v,id(key)));ok(i>=0,'missing '+key);act({type:'play',index:i,target:t?.uid??null})};
const choose=(idx=0)=>act({type:'choose',index:idx}),end=()=>act({type:'end'}),cycle=()=>{end();end()};
const checkReward=key=>{eq(p.quest,null);ok(p.hand.some(x=>E.sameCard(x,key)),'expected '+key);save()};
start('TLC_433');p.corpses=15;E.settle(s);eq(p.quest.n,0);
for(let i=0;i<3;i++){p.usedCorpses=(p.usedCorpses||0)+5;p.corpses-=5;E.settle(s)}
checkReward(2311);use(2311);kill(p.board[0]);ok(p.board[0].location);eq(p.board[0].hp,2);
const location=()=>act({type:'location',uid:p.board[0].uid,target:1});location();eq(q.hp,26);cycle();ok(p.board[0].cooldown);cycle();location();eq(q.hp,22);eq(p.board[0].id,2311);
start('TLC_631');q.hp=q.maxHp=60;
for(let i=0;i<12;i++)E.damage(s,q,2,p);checkReward(2313);use(2313);E.damage(s,q,2,p);eq(q.hp,32);E.damage(s,q,3,p);eq(q.hp,29);
start('TLC_239');for(let i=0;i<7;i++)summon(p,2000);eq(p.quest.n,1);kill(p.board[0]);summon(p,2000);eq(p.quest.n,1);cycle();eq(p.quest.n,2);cycle();checkReward(2315);use(2315);act({type:'attack',from:0,target:1});ok(p.board.every(v=>v.atk===3&&v.hp===3));
start('TLC_830');summon(p,2000);eq(p.quest.n,0);for(const atk of [1,3,5,7])play(E.modifyCard(2000,{setAtk:atk}));checkReward(2316);use(2316);
for(const atk of [8,6,4]){ok(s.choice.ids.every(k=>C(k).atk===atk));save();choose();eq(C(p.hand.at(-1)).cost,2)}
start('TLC_460');p.hand=[id('TLC_433')];ok(!E.actions(s).some(a=>a.type==='play'));p.hand=[];
E.discover(s,p,[2000,2001],{mode:'buff'});choose();eq(p.quest.n,0);
for(let i=0;i<7;i++){E.discover(s,p,[2000,2001]);choose()}checkReward(2317);use(2317);E.discover(s,p,[2000,2001,2051]);choose();eq(p.weapon.durability,7);eq(p.board.length,2);
start('TLC_426');for(let i=0;i<10;i++){const u=summon(p,2075);eq(u.atk,C(2075).atk+Math.floor(i/5));kill(u)}
eq(p.quest.rounds,2);eq(p.quest.n,0);eq(summon(p,2075).atk,C(2075).atk+2);
start('TLC_817');for(let i=0;i<4;i++)play('TIME_447',p);eq(p.quest.holy,4);eq(p.quest.shadow,0);ok(p.hand.includes(2318));
for(let i=0;i<4;i++){play('GDB_123');p.hand=p.hand.filter(v=>v===2318||v===2319||v===2320)}checkReward(2320);eq(p.hand,[2320]);use(2320);eq(p.board.length,2);kill(p.board[0]);eq(q.hp,25);eq(p.board.length,2);
start('TLC_513');play('TLC_518');eq(p.quest.n,1);eq(p.deck.filter(v=>v===2242).length,3);for(let i=0;i<4;i++)play('TLC_518');checkReward(2314);use(2314);eq(p.armor,8);eq(p.board.length,2);eq(E.skillFor(p).cost,1);const n=p.deck.length;kill(p.board[0]);eq(p.deck.length,n+1);act({type:'skill',target:null});ok(p.board.length>=3);
start('TLC_229');for(const k of [2000,2000,2051,2075,2050,2121,'TIME_856'])play(k);checkReward(2321);p.board=[];use(2321);choose();choose();eq(p.adaptChoices.length,2);save();play(2000);ok(p.board.length>=2);
start('TLC_602');for(let i=0;i<10;i++){p.hand=[];cycle()}checkReward(2322);p.hand=[2322];const size=p.deck.length;use(2322);eq(p.hand.length,2);eq(p.deck.length,size+7);eq(new Set([...p.hand,...p.deck.filter(v=>v!==2000)]).size,9);
start('VAC_464');play('TLC_513');ok(p.sideQuest&&p.quest);play(2000);eq(p.sideQuest.n,0);for(let i=0;i<3;i++)play('TIME_447',p);eq(p.sideQuest,null);for(let i=0;i<2;i++){eq(s.choice.mode,'questLoot');save();choose()}eq(p.hand.length,2);p.hand=[2369,2370];E.settle(s);eq(p.hand,[2371]);
console.log('All 10 main quests, independent side quest, progress, rewards, merges, and save/restore passed in',checks,'actions.');
start('VAC_464');play(2365);eq(p.board.length,7);ok(p.board.slice(1).every(v=>v.id>=2376&&v.id<=2380));save();
start('VAC_464');kill(summon(p,2379));eq(p.board.filter(u=>u.id===2376&&u.guard&&u.shield).length,3);
const target=summon(q,2000);play(2380,target);ok(target.cantAttack);kill(p.board.at(-1));ok(!target.cantAttack);
console.log('Treasure 28/28, full board, random pool, death effect and bounce battlecry passed.');
start('VAC_464');play('TIME_016');eq(s.choice.ids.slice().sort(),[2378,2379]);save();const selected=C(s.choice.ids[0]);choose();
eq(C(p.hand.at(-1)).atk,selected.atk+5);eq(C(p.hand.at(-1)).hp,selected.hp+5);
console.log('Paladin historical Mech selection and +5/+5 enhancement passed.');
