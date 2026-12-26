'use strict';
// These are real offline game actions. Validate the selected face, resource
// deductions and resulting state independently of the presence of a browser.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const E=require('../exp-engine.cjs'),decks=require('../constructed.json').狂野.decks;
const C=E.byCode,id=k=>C(k).id,code=n=>E.card(n)?.code;
const icon=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../power-icons.js'),'utf8')+'\npowerIcon',{E,heroImage:()=>''});
let s,p,q;
function fresh(job='牧师',seed=1029){
 const d=decks.find(d=>d.cl===job)||decks[0];
 s=E.constructedMatch('狂野',d,d,{seed,first:0});E.mulligan(s,[]);
 [p,q]=s.p;s.active=0;s.pending=[];s.choice=null;
 for(const v of s.p){
   v.hand=[];v.board=[];v.deck=Array(20).fill(id('TIME_053'));v.follow=[];
   v.mana=v.maxMana=v.cap=70;v.hp=v.maxHp=100;
   delete v.powerOverride;delete v.cpCheapBase;
 }
}
const replay=()=>{s=JSON.parse(JSON.stringify(s));[p,q]=s.p};
function act(type,match=()=>true){
 const a=E.actions(s).find(a=>a.type===type&&match(a));
 assert(a,'missing '+type+' '+(s.choice?.title||'')+' '+p.hand.map(code).join());
 assert(E.act(s,a),'rejected '+JSON.stringify(a));
}
function play(k){p.hand.unshift(id(k));act('play',a=>a.index===0)}
function choose(k){act('choose',a=>!k||code(s.choice.ids[a.index])===k)}
function chooseAll(){
 let n=0;
 while(s.choice){assert(++n<15,'choice loop');choose()}
}
function expectPower(k,owner=p){
 const sk=E.skillFor(owner);
 assert.equal(sk.name,C(k).name);
 assert(icon(sk).includes('Cards/A'+k+'.webp'),k+' image');
}
const cardFile=k=>path.join(__dirname,'../../App/Cards/A'+k+'.webp');
const distinct=new Set();
for(const c of E.library.filter(c=>c.type==='power')){
 assert(fs.statSync(cardFile(c.code)).size>32);
 if(/^WW_0700p[1-7]$/.test(c.code)){
   const img=fs.readFileSync(cardFile(c.code));
   distinct.add(img.toString('base64'));
   expectPower(c.code,{job:'法师',powerOverride:c.id});
 }
}
assert.equal(distinct.size,7);
const heroes=E.library.filter(c=>c.type==='hero'&&c.collectible);
for(const c of heroes){
 try{
   fresh(c.jobs[0]);E.summon(s,p,id('TIME_053'));E.summon(s,q,id('TIME_053'));
   play(c.code);chooseAll();replay();
   const sk=E.skillFor(p);
   assert(sk.hero&&sk.name&&icon(sk).includes('Cards/A'),c.code+' missing skill');
   if(!sk.passive&&!E.skillBlocked(p)){
     act('skill');chooseAll();
   }
   act('end');chooseAll();act('end');chooseAll();
   assert(E.skillFor(p).name);
 }catch(err){throw Error(c.code+' '+err.stack.slice(0,480))}
}
console.log('Hero cards, ability actions and turn transitions',heroes.length);
fresh('法师');play('WW_0700');const firstBullet=code(p.powerOverride);expectPower(firstBullet);
act('end');act('end');assert.notEqual(code(p.powerOverride),firstBullet);expectPower(code(p.powerOverride));
fresh('萨满祭司');play('ULD_291');
for(let i=0;i<6;i++)play('REV_246');
assert(!p.quest);expectPower('ULD_291p');act('skill');assert.equal(p.zHeart,s.turn);
fresh('法师');E.summon(s,p,id('TIME_053'));E.summon(s,q,id('TIME_053'));play('YOD_009');
expectPower('YOD_009h');assert.equal(p.board.length+q.board.length+p.deaths.length+q.deaths.length,0);
assert(E.skillFor(p).passive);assert(!E.actions(s).some(a=>a.type==='skill'));
fresh('牧师');play('AV_207');expectPower('AV_207p');act('end');act('end');expectPower('AV_207p2');
fresh('潜行者');play('AV_203');act('skill');p.hand=[id('JAIL_430')];assert.equal(E.cost(s,p,0),5);
fresh('术士');play('BT_429');expectPower('BT_429p');act('skill',a=>a.target===q.uid);expectPower('BT_429p2');
replay();act('end');act('end');act('skill',a=>a.target===q.uid);assert.equal(E.skillFor(p).name,'生命分流');
fresh('圣骑士');play('AV_206');const hp=p.hp,armor=p.armor;E.damage(s,p,5);assert.equal(hp+armor-p.hp-p.armor,3);
fresh('圣骑士');play('ICC_829');for(let i=0;i<4;i++){p.used=false;act('skill')}assert.equal(s.winner,0);
fresh('牧师');play('ICC_830');act('skill',a=>a.target===q.uid);assert(p.used);play('REV_246');assert(!p.used);
fresh('法师');play('AT_132');expectPower('HERO_08bp2');
fresh('德鲁伊');play('VAC_907');
for(let i=1;i<=3;i++){
 const expected='VAC_907t'+i;
 assert.deepEqual(Array.from(s.choice.ids,n=>E.card(n).faceCode).sort(),['VAC_907t1','VAC_907t2','VAC_907t3']);
 act('choose',a=>E.card(s.choice.ids[a.index]).faceCode===expected);
}
assert(!s.choice);assert.equal(p.armor,5);
console.log('Seven Reno portraits, power swaps, quests and three choices OK');

// A mirror match rules out using card names to deduce which cards came from
// the opponent. Discount one copy in hand, one in deck and one made later.
const mirror=decks.find(d=>d.main.some(([k])=>k==='JAIL_430'));
s=E.constructedMatch('狂野',mirror,mirror,{seed:1029,first:0});E.mulligan(s,[]);[p,q]=s.p;
for(const v of [p,q])assert.equal(v.startingCards.filter(n=>E.card(n).opponentCopy).length,20);
const copy=p.startingCards.find(n=>E.card(n).opponentCopy&&code(n)==='JAIL_430');
const own=id('JAIL_430');assert(copy&&copy!==own);
p.hand=[own,copy];p.follow=[];p.deck=[copy];q.hand=[own];q.follow=[];q.deck=[own];
p.mana=p.maxMana=p.cap=60;
const costs=()=>p.hand.map((_,i)=>E.cost(s,p,i)).join(',');
play('REV_246');assert.equal(costs(),'7,5');
E.draw(s,p);assert.equal(costs(),'7,5,5');replay();
play('REV_253');chooseAll();assert.equal(costs(),'7,5,5,5,5');
play('REV_246');assert.equal(costs(),'7,3,3,3,3');assert.equal(E.cost(s,q,0),7);
p.hand[1]=E.modifyCard(p.hand[1],{cost:-1,atk:2});replay();
assert.equal(costs(),'7,2,3,3,3');
p.hand.push(id('JAIL_430'));assert.equal(costs(),'7,2,3,3,3,7');
console.log('Visitor copies, duplicate names, hand/deck/future discounts, stacking and save/restore OK');

for(const [key,ability] of Object.entries({ULD_131:'ULD_131p',ULD_140:'ULD_140p',ULD_155:'ULD_155p',ULD_326:'ULD_326p',ULD_431:'ULD_431p',ULD_433:'ULD_433p',ULD_711:'ULD_711p3',ULD_724:'ULD_724p'})){
 fresh(C(key).jobs[0]);play(key);assert.equal(p.quest.code,key);
 p.quest.n=p.quest.goal-1;replay();
 if(key==='ULD_131')act('end');
 if(key==='ULD_140')E.draw(s,p);
 if(key==='ULD_155')E.summon(s,p,id('TIME_053'));
 if(key==='ULD_326')E.give(s,p,id('CS2_029'));
 if(key==='ULD_431')play(E.library.find(c=>c.hp&&c.reborn&&c.collectible&&c.cost<=3).code);
 if(key==='ULD_433')play('GAME_005');
 if(key==='ULD_711'){p.atk=2;p.ready=true;act('attack',a=>a.from===p.uid)}
 if(key==='ULD_724'){p.hp-=4;E.heal(s,p,3,p)}
 assert(!p.quest,'incomplete '+key);
 expectPower(ability);
}
console.log('Eight Uldum quest power rewards OK');
fresh('潜行者');play('END_001');expectPower('END_000p');act('skill');assert.equal(s.choice.mode,'rewind');
assert(E.rewindResults(s).rows.length);replay();assert(E.rewindResults(s).rows.length);act('choose',a=>a.index===1);
assert(p.used);assert.equal(p.hand.length,1);
fresh('死亡骑士');play('END_003');expectPower('END_003p');assert(E.skillFor(p).passive);
fresh('萨满祭司');p.startingCards=[id('DRG_620')];p.deck=[id('DRG_620')];play('DRG_218');
assert.equal(code(p.deck[0]),'DRG_620t2');play('DRG_218');assert.equal(code(p.deck[0]),'DRG_620t3');
console.log('Imbued powers, rewind in a saved match, and Galakrond upgrades OK');
