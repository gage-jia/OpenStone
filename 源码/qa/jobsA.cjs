'use strict';
const assert=require('node:assert/strict'), fs=require('fs'), path=require('path');
const read=x=>fs.readFileSync(path.join(__dirname,'..',x),'utf8');
const source=read('jobsA.js'),catalogue=JSON.parse(read('catalog.json'));
const lib=read('engine.js').replace('/*DRAFTDATA*/',()=>read('draftdata.json')).replace('/*QUESTS*/',()=>read('quests.js')).replace("require('./catalog.json')","catalogue").replace('/*JOBS*/','globalThis.startA=cards.length;\n'+source+'\nglobalThis.jobsA=cards.slice(startA);\n'+read('jobsB.js'))
   .replace('globalThis.Engine={','globalThis.Engine={effects,summon,damage,destroy,settle,crew,byCode,shuffle,give,modifyCard,tourModest,');
eval(process.env.TEST_HERO_COST?require('./skill-cost.cjs')(lib):lib);
const E=Engine,ID=code=>typeof code==='number'?code:E.byCode(code).id,card=E.card;
const allA=new Set(jobsA.map(c=>c.code)),eq=assert.deepEqual,ok=assert.ok;
let s,p,q,checks=0,scenarios=0;
const check=fn=>{checks++;assert(fn)};
function reset(job='法师'){
 s=E.create([],[],{first:0,seed:5832,job,enemyJob:'牧师'});p=s.p[0];q=s.p[1];
 s.phase='battle';s.turn=9;p.maxMana=p.mana=10;q.maxMana=q.mana=10;
 p.deck=q.deck=Array(8).fill(ID('CS2_029'));q.deck=q.deck.slice();
}
const summon=(player,code)=>E.summon(s,player,ID(code));
const end=()=>assert(E.act(s,{type:'end'}));
const hit=(t,n)=>{E.damage(s,t,n);E.settle(s)};
const doomed=u=>{E.destroy(s,u);E.settle(s)};
function play(code,t=null,index=0){
 p.hand.splice(index,0,ID(code));p.mana=10;
 assert(E.act(s,{type:'play',index,target:t?.uid??null}),code+' not playable');
}
function choose(){while(s.choice&&s.phase==='battle')assert(E.act(s,{type:'choose',index:0}))}
function legal(){
 for(const pl of s.p){
   assert(pl.hand.length<=10&&pl.board.length<=E.boardLimit);
   for(const id of [...pl.deck,...pl.hand,...pl.deaths])assert(card(id)?.playable,'bad id '+id);
   for(const u of pl.board){
     assert(Number.isFinite(u.atk)&&Number.isFinite(u.hp)&&u.hp>0&&u.hp<=u.maxHp&&u.atk>=0);
     assert(u.side===pl.side);
   }
 }
 const copy=JSON.parse(JSON.stringify(s));eq(E.actions(copy),E.actions(s));
}
for(const c of jobsA){
 assert(c.playable&&catalogue[c.code]);
 const line=catalogue[c.code];
 if(c.type==='spell'&&line.text?.includes('$')){
   const body=source.split('\n').find(t=>t.includes("play('"+c.code+"'")||t.includes("servings('"+c.code+"'"));
   assert(body.includes('sd(p,'),'missing spell power '+c.code);
 }
 let played=0;
 for(let mode=0;mode<6;mode++){
   reset(c.jobs[0]);s.seed+=mode;
   if(mode){
    summon(p,'WORK_018');summon(q,'TIME_601');
    if(mode>1){
       p.hurt=5;p.used=true;p.hp=8;q.hp=21;
       p.deaths=['DINO_132','TOY_914','FIR_777','TIME_856','WORK_018','SC_010',...Array(15).fill('DINO_132')].map(ID);
       q.deaths=p.deaths.slice();
       p.hand=['CS2_029','TIME_856','MIS_301','DMF_059','TLC_821'].map(c=>ID(c)).filter(id=>card(id).playable);
       p.deck=['CS2_029','UNG_852','TIME_601','DINO_132','FIR_909','WORK_018','VAC_942','TOY_914','MIS_301'].map(ID);
       summon(q,'DMF_059');summon(p,'TIME_856');summon(p,'TOY_807');
       if(mode>2){summon(q,'SC_010');summon(p,'WORK_011');summon(p,'GDB_442')}
       if(mode>3){summon(p,'GDB_452');p.discoveryTurn=s.turn}
       if(mode>4){p.deck=[];q.deck=[];p.hand=[];p.deaths=[];q.deaths=[]}
    }
   }
   if(c.code==='EDR_804'&&!mode)summon(p,2701);
   if(c.cost>10)p.mana=p.maxMana=p.cap=c.cost;const idx=mode===3?2:0;p.hand.splice(idx,0,c.id);
   const events=E.actions(s).filter(a=>a.type==='play'&&a.index===idx);
   const base=JSON.stringify(s);
   for(const a of events){
    try{
     s=JSON.parse(base);[p,q]=s.p;
     assert(E.act(s,a));played++;choose();legal();
     if(s.phase!=='battle')continue;
     const me=p.board.find(u=>u.id===c.id);
     if(me){
       if(E.effects[c.id]?.spell||E.effects[c.id]?.burst){play('FIR_909');choose()}
       if(E.effects[c.id]?.hurt&&me.hp>0)hit(me,1);
       if(E.effects[c.id]?.death&&me.hp>0)doomed(me);
       choose();legal();
     }
     if(s.phase==='battle'){end();choose();legal()}
     if(s.phase==='battle'){end();choose();legal()}
    }catch(err){console.error(c.code,c.name,mode,a);throw err}
   }
 }
 assert(played>0,c.code+' never played');scenarios+=played;
}
console.log('Executed',jobsA.length,'user-supplied cards in',scenarios,'legal plays. State and save/reload checks passed. By class:');
for(const job of ['法师','德鲁伊','术士','猎人','牧师','萨满祭司'])console.log(job,jobsA.filter(c=>c.jobs.includes(job)).length);
// Controlled damage, trigger, discovery and conditional checks
let a,b;
reset();play('TIME_006');eq(p.board.length,1);p.hand=[ID('TIME_856')];play('TIME_006');eq(p.board.length,3);ok(p.board.every(u=>u.guard&&u.hp===4));
reset();play('TLC_461');ok(s.choice.ids.every(id=>card(id).cost===9));choose();play('TLC_462');eq(card(p.board.at(-1).id).cost,4);
reset();play('TLC_462');eq(card(p.board.at(-1).id).cost,2);
reset();play('CS2_023');eq(p.hand.length,2);play('FIR_910',q);eq(q.hp,24);eq(p.hand.length,1);
reset();a=summon(p,'TIME_856');eq(E.spellDamage(p),2);play('CS2_029',q);eq(q.hp,22);
play('TOY_807');eq(E.spellDamage(p),6);play('VAC_428',a);eq(E.spellDamage(p),8);play('CS2_029',q);eq(q.hp,8);
reset();a=summon(p,'TIME_856');b=summon(q,'DMF_059');play('CS2_012',q);eq([b.hp,q.hp],[7,24]);play('CS2_028');eq(b.hp,3);ok(b.frozen);
reset();summon(p,'TIME_856');a=summon(q,'DMF_059');b=summon(q,'DMF_059');play('TIME_855',q);eq([q.hp,a.hp,b.hp],[25,6,6]);play('FIR_909');eq([q.hp,a.hp,b.hp],[21,2,2]);
reset();summon(p,'TIME_856');play('WW_427');eq(q.hp,18);eq(card(p.board.at(-1).id).cost,10);
reset();a=summon(p,'TIME_856');b=summon(q,'DMF_059');play('VAC_953');eq(b.hp,2);ok(!p.board.length);
reset();play('BT_072',q);ok(q.frozen);eq(p.board.length,2);a=p.board[0];hit(a,1);ok(a.freezeHit);
reset();p.deaths=Array(19).fill(2000);play('EDR_430');eq(q.hp,30);p.deaths.push(2000);play('EDR_430');eq(q.hp,10);
reset();play('GDB_134');play('CS2_023');eq(p.board.length,2);end();eq(q.hp,24);
reset();a=summon(q,'TIME_601');play('TIME_858',a);eq(p.hand.length,4);
reset();a=summon(p,'TIME_856');play('TOY_851');choose();eq(p.deck.length,7);eq(p.hand.length,2);p.hand=[ID('TOY_804')];eq(E.cost(s,p,0),2);doomed(a);eq(E.cost(s,p,0),5);
reset();p.hand=[ID('BT_132'),ID('BT_134')];p.maxMana=6;eq([E.cost(s,p,0),E.cost(s,p,1)],[2,3]);p.maxMana=7;eq([E.cost(s,p,0),E.cost(s,p,1)],[0,0]);
reset();a=summon(p,'DINO_130');doomed(a);eq([p.board[0].atk,p.board[0].hp],[4,4]);play('TLC_232');end();eq(p.board.length,1);end();eq(p.board.length,4);
reset();play('VAC_949');eq([p.maxMana,p.cap],[11,13]);play('DEEP_028');eq([p.maxMana,p.board.length],[13,1]);ok(p.board[0].guard);
reset();p.hp=11;play('TIME_703');eq(p.board.length,1);p.hp=10;play('TIME_703');eq(p.board.map(v=>v.atk),[5,10,10]);
reset();play('ONY_021');ok(p.board.length===7&&p.board.every(v=>v.atk===2&&v.rush));
reset();play('GDB_855');play('CS2_023');eq([p.atk,p.armor],[8,8]);play('CS2_023');eq([p.atk,p.armor],[8,8]);end();eq(p.atk,0);
reset();play('MIS_707');eq([p.hp,p.hand.length,p.deck.length],[27,2,8]);play('VAC_942');eq([p.board[0].hp,p.board[0].atk],[4,4]);
reset();a=summon(q,'TIME_601');p.hp=20;play('SW_090',a);eq(p.hp,23);a=summon(q,'DMF_059');play('SW_090',a);eq(p.hp,23);
reset();a=summon(p,'VAC_943');play('VAC_939',a);eq(p.hand.length,3);eq([p.board[0].hp,p.board[0].guard],[6,true]);
reset();a=summon(p,'DMF_059');play('VAC_944',a);end();end();eq(p.hp,27);
reset();a=summon(q,'SC_010');b=summon(p,'DINO_132');play('GDB_126');eq(q.board.length,0);eq(p.board.length,1);
reset();play('SC_010');play('SC_021');eq(p.board.map(u=>[u.atk,u.hp]),[[3,2],[3,2]]);play('SC_008');eq(q.hp,24);
reset();play('TIME_600',q);eq(q.hp,25);p.hand=[2000];play('TIME_600',q);eq(q.hp,22);p.hand=[2000,2000];play('TIME_600',q,1);eq(q.hp,17);
reset();play('TLC_826');eq(p.deck.length,18);play(2118);eq(p.hand.length,1);
reset();a=summon(p,'WORK_018');play('JAM_005',a);eq(p.board.length,6);
reset();a=summon(p,'TIME_601');b=summon(p,'TIME_601');play('EDR_261',a);doomed(a);eq([b.atk,b.hp,b.aSpirit],[5,3,1]);
reset();summon(p,'SC_010');summon(p,'SC_010');play('TOY_354');eq(p.board.length,7);ok(p.board.slice(2).every(v=>v.atk===2&&v.hp===2));
reset();a=summon(q,'DMF_059');play('VAC_410',a);eq(a.hp,4);eq(p.board.map(v=>v.hp),[3,3]);
reset();q.hp=15;a=summon(p,'GDB_454');play('TOY_384');ok(a.silenced);doomed(a);eq(q.hp,15);
reset();a=summon(p,'VAC_512');hit(a,2);eq(p.hp,28);
reset();play('FIR_777');eq(p.board[0].hp,3);p.used=true;play('FIR_777');eq(p.board[1].hp,6);
reset();play('TIME_432');ok(s.choice);eq(s.pending.length,1);choose();eq(p.hand.length,2);eq([p.deck.length,q.deck.length],[8,8]);
reset();a=summon(q,'DMF_059');p.hp=18;play('TIME_427',a);eq([p.hp,a.hp],[21,7]);play('EDR_476');eq([p.hp,q.hp,a.hp],[25,26,3]);
reset();p.hp=12;play('GDB_440');eq([p.hp,p.maxHp],[42,42]);play('TLC_835');eq([p.hp,p.maxHp],[40,40]);
reset();a=summon(q,'TIME_601');play('TIME_435',a);eq(q.board.length,0);eq(p.board.length,2);eq(a.side,p.side);
reset();play('MIS_306');eq(p.overload,4);end();end();eq(p.mana,6);eq(p.overload,0);
reset();a=summon(p,'DMF_059');p.hp=9;play('TOY_500');eq([p.hp,p.board.length,p.overload],[19,0,1]);
reset();play('TLC_221',q);eq(p.board.length,3);doomed(p.board[0]);eq(q.hp,25);
reset();a=summon(p,'RLK_551');p.hp=20;doomed(a);eq([p.hp,q.hp],[23,27]);eq([p.board[0].hp,p.board[0].reborn],[1,false]);
reset();a=summon(p,'SC_010');b=summon(q,'TOY_914');play('EDR_232');eq(p.board.length+q.board.length,0);eq(p.deck.length+q.deck.length,18);
reset();a=summon(p,'SC_010');b=summon(q,'TOY_914');play('GDB_445');eq(p.deck.filter(id=>id===2003).length,5);
console.log('Additional branch, cost, spell-power, school, death, overload and target regressions passed.');
const grab=id=>{const i=s.choice.ids.indexOf(id);assert(i>=0,'missing choice '+id);assert(E.act(s,{type:'choose',index:i}))};
const spend=index=>assert(E.act(s,{type:'play',index,target:null}));
const drink=(code,t=null)=>{
 play(code,t);for(let i=0;i<2;i++){
  const id=p.hand.at(-1);ok(card(id).text.includes('还剩'+(2-i)));
  ok(E.act(s,{type:'play',index:p.hand.length-1,target:t?.uid??null}));
 }
};
reset();a=summon(p,'DMF_059');drink('ETC_201',a);eq(a.hp,13);
reset();a=summon(q,'DMF_059');drink('VAC_520');eq(a.hp,4);
reset();a=summon(q,'DMF_059');p.hp=5;drink('VAC_951',a);eq([p.hp,a.hp],[14,1]);
reset();a=summon(q,'DMF_059');drink('VAC_404',a);eq([p.hp,a.hp],[24,4]);
reset();drink('VAC_323');eq(q.hp,27);
reset();play('WORK_025');grab(2143);grab(2144);grab(2143);eq([p.board[0].atk,p.board[0].hp],[6,3]);
reset();play('TSC_650');grab(2142);ok(p.board.length===6&&p.board.every(u=>u.rush));
reset();play('VAC_907');grab(2145);grab(2146);grab(2147);eq([p.hand.length,p.armor,p.mana],[2,5,5]);
reset();play('EDR_209');grab(2149);grab(2148);grab(2148);eq(p.board.map(u=>u.hp),[8,11]);
reset();summon(p,'TIME_856');play('EDR_263');grab(2150);eq(q.hp,24);
reset();play('EDR_233');grab(2153);ok(p.board.length===2&&p.board.every(u=>u.windfury));
reset();play('DAL_578');choose();eq(p.board.length,2);eq(p.board[0].id,p.board[1].id);eq(card(p.board[0].id).cost,6);
reset();play('GDB_479');
// Test the spell's two chosen bodies. An Ozumat choice can fill all seven
// slots with the first body and its six appendages, covered by engine-test.
while(s.choice){
 const i=s.choice.ids.findIndex(n=>card(n).code!=='TID_711'&&!card(n).text.includes('休眠'));
 ok(i>=0);ok(E.act(s,{type:'choose',index:i}));
}
ok(p.board.length===2&&p.board.every(u=>u.guard&&u.elusive));
reset();play('DINO_426');choose();eq([p.board[0].atk,p.board[0].hp],[2,3]);
reset();play('GDB_451');choose();eq([p.hand.length,p.deck.length],[1,10]);
reset();play('AV_360');for(let n=0;n<4;n++){end();end();eq(p.board.length,Math.min(n+1,3))}
reset();play('TLC_466');eq(p.board.length,0);end();eq(p.board.length,7);
reset();play('GDB_456');eq(q.hp,26);play('TOY_370');end();end();play('GDB_456',q);eq(q.hp,16);
reset();play('VAC_509');eq(q.hp,21);ok(q.frozen);eq(p.board.length,3);
reset();p.maxMana=5;play('VAC_508');end();end();eq([p.mana,p.maxMana],[8,8]);end();end();eq([p.mana,p.maxMana],[7,7]);
reset();p.hand=[ID('CS2_029')];play('VAC_524');eq(E.cost(s,p,0),5);end();end();eq(E.cost(s,p,0),5);end();eq(E.cost(s,p,0),4);
reset();play('TOY_800',q);p.hand=[ID('CS2_029'),ID('CS2_029')];eq(E.cost(s,p,0),2);assert(E.act(s,{type:'play',target:1,index:0}));eq(E.cost(s,p,0),4);
reset();play('GDB_455');play('WORK_031');play('WORK_031');play('WORK_031');eq(p.board.length,6);
reset();play('SW_419');play('SC_010');eq(p.board.length,4);
reset();play('TOY_384');play('VAC_419');p.hand=[ID('TLC_819')];eq(E.cost(s,p,0),1);end();end();eq(E.cost(s,p,0),6);
reset();play('TOY_380');eq(p.hand.length,1);spend(0);ok(p.board[1].guard);doomed(p.board[1]);ok(p.board[1].elusive&&p.board[1].atk===4);
reset();a=summon(q,'DMF_059');play('TOY_375',a);eq(p.armor,10);ok(a.frozen);ok(E.act(s,{type:'play',index:0,target:a.uid}));eq(p.armor,20);
if(allA.has('EDR_847')){
 const skill=(t=null)=>ok(E.act(s,{type:'skill',target:t?.uid??null}));
 reset('德鲁伊');play('EDR_847');eq(E.skillFor(p).cost,0);skill();eq([p.mana,p.armor,p.atk],[7,1,1]);eq(E.skillFor(p).cost,2);
 doomed(p.board[0]);end();end();eq(E.skillFor(p).cost,0);skill();eq(p.skillCount,2);
 reset('牧师');p.hp=20;play('TOY_381');skill(p);eq([p.hp,p.mana],[22,8]);
 reset('猎人');p.hand=[2000,2000,2000,2000];play('TIME_606');eq(E.skillFor(p).cost,2);p.hand.pop();eq(E.skillFor(p).cost,0);skill();eq([q.hp,p.mana],[28,9]);
 reset('萨满祭司');p.hand=[ID('EDR_477')];eq(E.cost(s,p,0),6);skill();eq(E.cost(s,p,0),5);
 console.log('Hero-skill pricing and consumption tests passed.');
}
console.log('New choice, miniature, multi-use, summoning, cost and end-of-turn tests passed.');
const attackHero=()=>ok(E.act(s,{type:'attack',from:0,target:1}));
reset('猎人');play('TOY_358');attackHero();eq(q.hp,29);eq([p.weapon.durability,p.board[0].atk,p.board[0].hp],[2,1,1]);
reset('猎人');p.deck=[ID('SC_010'),ID('FIR_909')];play('VAC_960');attackHero();eq(p.deck,[ID('FIR_909')]);eq(p.board.length,1);
reset('法师');play('VAC_524');p.hand=[ID('ETC_521'),ID('CS2_029')];eq([E.cost(s,p,0),E.cost(s,p,1)],[2,5]);spend(0);play('CS2_029',q);eq([p.board[1].atk,p.board[1].hp,p.weapon.durability],[5,5,2]);play('CS2_023');play('CS2_023');eq(p.weapon,null);
reset('法师');play('ETC_521');play(2016);eq([p.board.length,p.weapon.durability],[0,2]);
reset('萨满祭司');a=summon(p,'DED_522');doomed(a);eq([p.atk,p.weapon.durability,p.weapon.lifesteal],[2,3,true]);p.hp=20;attackHero();eq([q.hp,p.hp,p.weapon.durability],[28,22,2]);
console.log('Weapon attack, durability, deathrattle and spell/weapon price tests passed.');
// Per-copy modifiers in hand and deck, including serialization and zone changes.
const freshState=()=>{s=JSON.parse(JSON.stringify(s));[p,q]=s.p;legal()};
const body=x=>[x.atk,x.hp],held=i=>card(p.hand[i]),drawn=i=>card(p.deck[i]);
const firstChoice=()=>{const v=card(s.choice.ids[0]);ok(E.act(s,{type:'choose',index:0}));return v};
const prices=()=>p.hand.map((_,i)=>E.cost(s,p,i));
reset();p.hand=[2000,ID('CS2_029'),ID('TOY_358')];a=summon(q,2115);play('AV_212',a);eq(prices(),[1,4,2]);
reset();p.hand=[2000,ID('CS2_029')];a=summon(q,'SC_012');play('AV_212',a);eq(prices(),[1,3]);eq(card(ID('CS2_029')).cost,4);
reset();p.hand=[2000];play('GDB_301');eq(p.hand.length,10);ok(p.hand.slice(1).every(id=>card(id).spellSchool==='FIRE'&&card(id).cost===1));
reset();p.deck=[];play('GDB_303');eq(p.deck.length,5);ok(p.deck.every(id=>card(id).spellSchool==='FIRE'&&card(id).cost===Math.max(0,card(card(id).originalId).cost-2)));
reset();p.previousCards=[ID('TLC_249')];play('TLC_226');eq(p.board.length,2);doomed(p.board[0]);eq(p.hand,[ID('CS2_029')]);
reset();play('TLC_334');ok(s.choice.ids.every(id=>card(id).cost>=8));freshState();firstChoice();eq(prices(),[1]);
reset();p.deck=[ID('CS2_028')];play('TOY_376');eq(prices(),[6]);end();end();eq(prices(),[5]);
reset();play('UNG_941');freshState();a=firstChoice();eq(held(0).cost,Math.max(0,a.cost-2));
reset();play('VAC_435');p.hand=[ID('CS2_029'),ID('CS2_029')];eq(prices(),[2,2]);ok(E.act(s,{type:'play',index:0,target:q.uid}));eq(prices(),[4]);end();end();eq(prices()[0],2);
reset();p.hand=[2000,ID('CS2_029')];p.deck=[2000,ID('CS2_029')];doomed(summon(p,'DINO_421'));freshState();eq(body(held(0)),[4,4]);eq(body(drawn(0)),[4,4]);eq(body(card(2000)),[1,1]);spend(0);eq(p.board[0].id,2000);eq(body(p.board[0]),[4,4]);doomed(p.board[0]);eq(p.deaths.at(-1),2000);
reset();play('GDB_852');eq(prices(),[3]);p.deck=[2000];play('GDB_852');eq(prices(),[3,1]);
reset();play('TIME_705');eq(p.deck.map(id=>card(id).cost),[1,1,1,1,1,4,4,4]);
reset();p.deck=[ID('DMF_059')];play('TLC_231');eq([p.armor,held(0).hp],[5,15]);
reset();p.deck=[2000,ID('TIME_601'),ID('TLC_226'),ID('TLC_825')];p.previousCards=[ID('EDR_270')];play('TLC_236');eq(prices(),[0,1,2,3]);eq(p.deck.length,0);
reset();p.deck=[ID('TLC_825'),2000,ID('CS2_029')];play('TOY_805');eq([drawn(0).cost,drawn(0).atk,drawn(1).atk,drawn(2).cost],[3,4,0,4]);
reset();p.deck=[];play('TOY_806');eq(p.deck.length,10);ok(p.deck.every(id=>card(id).cost===1&&card(id).rarity===3));
reset();p.deck=[ID('VAC_518'),ID('DINO_421')];doomed(summon(p,'VAC_518'));eq(p.deck,[ID('VAC_518')]);eq(prices(),[6]);
reset('术士');p.hand=[ID('ETC_083')];p.mana=2;spend(0);freshState();a=firstChoice();b=firstChoice();eq(body(held(0)),[a.atk+1,a.hp+2]);eq(body(held(1)),[b.atk+1,b.hp+2]);
reset('术士');a=summon(p,'TLC_463');play('GDB_122',a);eq(body(a),[10,10]);p.hand=[a.id,a.id];eq(prices(),[2,2]);spend(0);eq(p.aDemon,0);
reset('术士');play('GDB_123');ok(held(1).temporary);end();eq(p.hand.length,1);
reset('术士');a=summon(p,'DMF_059');b=summon(q,'DMF_059');p.previousCards=[ID('GDB_122')];play('TLC_447',b);eq([a.hp,q.board.length],[8,0]);
reset('术士');p.hand=[2000];q.hand=[2000];p.previousCards=[ID('TLC_825')];play('TLC_463');eq([p.hand.length,q.hand.length],[1,0]);
reset('术士');play('TLC_450');doomed(summon(p,'TLC_469'));eq(prices(),[0,0]);ok(p.hand.every(id=>card(id).temporary));end();eq(p.hand.length,0);
reset('术士');a=summon(q,2000);play('VAC_952',a);p.hand=[ID('DINO_421'),ID('DMF_059')];eq(prices()[0],5);spend(0);eq(p.aDeath,0);
console.log('Per-copy buffs, battlecry and deathrattle discounts, forced discard, finale, temporary and permanent cards passed.');
reset('猎人');play('GDB_844');a=firstChoice();ok(a.tribes.includes('野兽')&&a.cost>=5);eq(prices(),[a.cost-2]);eq(p.discoveries,1);p.hand=[ID('GDB_237')];eq(prices(),[4]);spend(0);ok(p.board.length===2&&p.board.every(u=>u.guard&&u.atk===2&&u.hp===5));
reset('猎人');play('MIS_104');eq(p.hand.length,5);ok(p.hand.every(id=>card(id).temporary));freshState();end();eq(p.hand.length,0);
reset('猎人');p.deck=[ID('SC_012')];play('TIME_037');eq(p.hand.length,2);ok(p.hand.every(id=>card(id).code==='SC_012'&&card(id).hp===4));spend(0);spend(0);eq(body(p.board.at(-1)),[3,6]);
reset('猎人');p.hand=[ID('TLC_366')];p.previousCards=[ID('TLC_825')];eq(prices(),[4]);a=summon(q,'DMF_059');play('TLC_823',a);eq(prices(),[2]);spend(0);eq(p.aBeast,0);
reset('猎人');p.hand=[ID('TLC_827'),2000];p.deck=[ID('TLC_827')];a=summon(p,'TLC_827');play('TLC_822');end();eq([held(0).atk,drawn(0).atk,a.atk,held(0).cost],[1,1,1,2]);
reset('猎人');a=summon(q,'DMF_059');play('TLC_825');eq(a.hp,10);p.previousCards=[ID('TLC_827')];play('TLC_825',a);eq(a.hp,5);
reset('猎人');a=summon(p,'TLC_827');p.deck=[a.id,2050];p.hand=p.deck.slice();play('TLC_828');eq(body(held(0)),[2,7]);eq(body(drawn(0)),[2,7]);eq(body(a),[2,7]);eq(body(held(1)),[1,1]);
reset('牧师');a=summon(p,2000);play('GDB_457',a);ok(a.rush&&a.ready);eq(body(a),[2,3]);ok(held(0).temporary);end();eq(p.hand.length,0);
reset('牧师');a=summon(q,2000);p.hand=[2000];play('GDB_460',a);eq(body(held(0)),[1,4]);play('TIME_429');eq(body(held(0)),[4,4]);play('TIME_447',p);ok(p.shield);eq(held(0).hp,6);hit(p,10);eq(p.hp,30);
reset('牧师');play('MIS_305');firstChoice();ok(p.board[0].dormant);play('EDR_232');eq(p.board.length,1);ok(p.board[0].dormant);end();end();ok(p.board[0].dormant);end();end();ok(!p.board[0].dormant);
reset('牧师');play('SCH_233');a=firstChoice();eq(prices(),[Math.max(0,a.cost-1)]);play('TIME_856');eq(p.aDragon,0);
reset('牧师');p.previousCards=[ID('TIME_447')];p.hand=[ID('TLC_816')];eq(prices(),[2]);p.moreKindred=true;eq(prices(),[0]);spend(0);eq(p.hand.length,2);eq(p.moreKindred,false);
reset('牧师');p.deaths=Array(7).fill(2000);p.deck=[];play('TOY_383');eq(p.deck.length,5);ok(p.deck.every(id=>card(id).cost===0));
reset('牧师');p.deck=[2000];play('TOY_388');eq([held(0).rarity,held(0).atk,held(0).hp,held(0).cost],[3,1,1,1]);
reset('牧师');play('VAC_423');eq([drawn(7).cost,drawn(6).cost],[0,4]);
reset('牧师');for(let i=0;i<5;i++)summon(p,2000);a=summon(q,2000);play('TIME_435',a);eq([p.board.length,q.board.length],[7,0]);
reset('牧师');for(let i=0;i<6;i++)summon(p,2000);a=summon(q,2000);play('TIME_435');eq([p.board.length,q.board.length],[7,1]);
reset('牧师');a=summon(q,2118);p.hand=[ID('TIME_435')];play('TIME_447',p);ok(E.act(s,{type:'play',index:0,target:a.uid}));eq(q.board.length,0);
reset('萨满祭司');p.previousCards=[ID('TLC_825')];a=summon(q,'DMF_059');b=summon(q,'DMF_059');play('DINO_413');ok(a.frozen&&b.frozen&&a.hp===8&&b.hp===8);
reset('萨满祭司');p.deck=[2000,2000,ID('CS2_029'),2000,2000];play('EDR_230');eq(p.deck.map(id=>card(id).atk),[1,5,0,5,5]);
reset('萨满祭司');p.deck=[2000,ID('CS2_028')];play('GDB_443');firstChoice();eq(p.deck,[2000]);eq(prices(),[1]);
reset('萨满祭司');p.deck=[ID('TLC_825'),ID('TLC_226'),2016];play('TLC_222');eq(p.deck,[2016]);eq(p.hand.length,2);ok(p.hand.every(id=>card(id).atk===card(card(id).originalId).atk+1));
reset('萨满祭司');p.previousCards=[ID('TLC_226')];summon(p,'TLC_249');play('TLC_482');eq([p.board.length,q.hp],[4,24]);
reset('萨满祭司');play('TOY_046');firstChoice();eq([held(0).cost,held(0).atk,held(0).hp],[4,7,7]);
reset('萨满祭司');p.hand=[2000];p.deck=[2000];a=summon(p,2000);play('TOY_877');for(const v of [a,held(0),drawn(0)])eq(body(v),[3,4]);
reset('萨满祭司');play('VAC_329');eq(p.hand.length,2);ok(held(0).tribes.includes('纳迦')||held(0).tribes.includes('全部'));eq(held(1).type,'spell');
reset('萨满祭司');p.hand=[ID('CS2_029'),ID('CS2_029'),ID('CS2_028')];play('VAC_954');eq(prices().sort(),[2,4,4]);
reset('萨满祭司');play('GDB_444');p.hand=[ID('TIME_429')];eq(prices(),[2]);spend(0);eq(p.overload,2);end();end();eq(p.mana,8);
console.log('Combat targeting, end-of-turn scaling, kindred, group buffs, dormant slots, spell schools and stacking prices passed.');
// Interaction checks for nested choices, transformations and cast-on-draw.
reset('猎人');p.deck=[ID('TLC_825'),ID('CS2_029'),2000,2050];play('TSC_070');attackHero();ok(!s.choice.ids.includes(2050));ok(E.act(s,{type:'choose',index:s.choice.ids.indexOf(ID('TLC_825'))}));eq(drawn(3).cost,2);eq(p.discoveries,0);
reset('牧师');p.deck=[ID('CS2_029'),ID('CS2_028'),ID('CS2_029'),2000];play('TSC_210');firstChoice();eq(drawn(3).cost,Math.max(0,card(drawn(3).originalId).cost-3));eq(p.discoveries,0);
reset('德鲁伊');p.deck=[2000];play('TSC_654');firstChoice();eq(p.hand,[2000]);eq(p.drawn,1);
reset('德鲁伊');p.deck=[ID('CS2_029')];p.mana=1;p.hand=[ID('TSC_654')];spend(0);firstChoice();eq(p.hand.length,0);eq(p.deck.length,1);
reset('猎人');p.deck=[ID('TLC_825')];play('TOY_351');doomed(p.board[0]);eq(prices(),[1,1]);spend(0);doomed(p.board[0]);eq(prices(),[1,1]);eq(p.deck.length,1);
reset('术士');a=summon(p,'TLC_463');play('TOY_915',a);eq(a.atk,9);hit(a,8);eq(a.hp,7);end();eq(a.atk,7);ok(!a.immune);
reset('萨满祭司');play('TOY_513');attackHero();spend(0);attackHero();eq(q.hp,27);end();ok(!p.windfury);eq(p.atk,0);
reset('猎人');play('EDR_416');attackHero();ok(p.board[0].dormant);eq(p.board[0].wakeTurns,2);
reset('德鲁伊');play('VAC_511');end();eq(p.board.length,2);end();end();eq(p.board.length,3);end();end();ok(!p.board[0].dormant);eq(p.board.length,3);
reset('猎人');play('GDB_842');summon(p,2000);end();eq([p.board.length,p.board[0].wakeTurns],[1,3]);end();summon(p,2000);end();ok(!p.board[0].dormant);
reset('术士');p.deck=[];play('TIME_025');eq(p.deck,[2306,2306]);play('TIME_028');eq(body(p.board[1]),[7,7]);eq(p.hp,27);play('TIME_029');eq([p.hp,p.board.length,p.deck.length],[24,4,0]);
reset('术士');p.deck=[];play('TIME_026');p.deck.unshift(2000,2050);play('CS2_023');eq(p.hp,24);eq(p.hand,[2050,2000]);eq(p.deck.length,0);
reset('术士');p.deck=[ID('GDB_123')];play('TOY_916');ok(!held(0).temporary&&held(1).temporary);end();eq(p.hand.length,1);
reset('术士');p.maxMana=5;play('EDR_483');eq(p.maxMana,4);end();end();eq(p.maxMana,5);end();end();eq([p.maxMana,p.mana],[8,8]);
reset();play('RLK_546');a=firstChoice();freshState();b=firstChoice();eq(prices(),[b.cost,a.cost]);
reset('德鲁伊');play('TIME_730');a=firstChoice();b=firstChoice();eq(body(drawn(1)),[a.atk+5,a.hp+5]);eq(body(drawn(0)),[b.atk+5,b.hp+5]);
reset('术士');play('TLC_451');firstChoice();ok(held(0).temporary);eq(p.deck.length,7);
reset();play('GDB_133');choose();ok(p.discoveries>=2&&p.hand.length>=2);
reset();play('EDR_872');ok(E.act(s,{type:'choose',index:s.choice.ids.indexOf(2307)}));ok(s.choice.ids.every(id=>card(id).type==='spell'&&card(id).jobs.includes('法师')));choose();eq(p.discoveries,1);
reset('潜行者');p.deck=[2000,ID('SC_783'),ID('SC_750')];play(2016);play('SC_761');eq(prices(),[1]);play('SC_750');eq(p.deck,[2000]);eq(body(p.board[0]),[3,4]);ok(p.board[0].haste);
reset();play('SC_759');p.hand=[ID('SC_753'),ID('SC_783')];eq(prices(),[0,3]);a=summon(q,2000);ok(E.act(s,{type:'play',index:0,target:a.uid}));eq(prices(),[2]);play('SC_755');eq(prices(),[0]);spend(0);eq(body(p.board[0]),[5,4]);
reset('牧师');p.hand=[ID('SC_762')];doomed(summon(p,'SC_764'));doomed(summon(p,'SC_764'));eq(prices(),[10]);spend(0);doomed(p.board[0]);eq(p.hand.length,4);ok(p.hand.every(id=>card(id).code.startsWith('SC_')));
reset();play('TIME_000');eq(s.choice.mode,'rewind');freshState();firstChoice();eq(p.hand.length,1);ok(held(0).hp&&held(0).cost===Math.max(0,card(held(0).originalId).cost-3));
reset();p.hand=[2000,2001];q.hand=[2000,2001];play('TIME_008');eq(s.choice.mode,'rewind');ok(E.act(s,{type:'choose',index:1}));eq([p.hand.length,q.hand.length],[1,1]);
reset();a=summon(q,'TLC_226');play('TIME_433');eq(s.choice.mode,'rewind');firstChoice();eq([q.board.length,q.hand.length],[0,0]);
reset('萨满祭司');p.deck=[];play('GDB_434');play(2016);play(2016);eq(p.deck,[2003,2003,2003]);p.deck.unshift(2000,2001);play('CS2_023');eq(q.hp,21);
console.log('Dredge, miniatures, chained discovery, wake-up, rifts, Protoss, rewind, asteroid draw and skill triggers passed.');
reset();play('FIR_913');play('CS2_029',q);eq(p.hand.length,1);ok(held(0).tribes.includes('元素')||held(0).tribes.includes('全部'));eq(held(0).cost,Math.max(0,card(held(0).originalId).cost-3));
reset('德鲁伊');play('EDR_270');a=firstChoice();eq(a.spellSchool,'NATURE');eq(prices(),[Math.max(0,a.cost-2)]);
reset('牧师');p.previousCards=[ID('GDB_123')];play('TLC_815');eq(p.board.length,2);ok(p.board.every(u=>u.guard&&card(u.id).cost===4));
reset('术士');p.deck=[];summon(p,'TIME_856');play('TIME_027');eq(q.hp,22);eq(p.deck,[2306,2306]);
reset('法师');a=summon(q,'DMF_059');play('SC_760',a);eq(a.hp,5);ok(held(0).type==='spell'&&held(0).code.startsWith('SC_'));
console.log('Elemental, Nature, Shadow, spell-power and Protoss branches passed.');
// Targeted integration checks for the UI/traits update, including delayed actions.
const aTap=(type,u,t=null)=>ok(E.act(s,{type,uid:u.uid,target:t?.uid??null}));
const aUse=(index,t=null)=>{p.mana=10;ok(E.act(s,{type:'play',index,target:t?.uid??null}))};
const aRound=()=>{end();choose();end();choose()};
reset('法师');play('EDR_519');ok(p.imbued&&p.imbues===1&&!p.used);eq([p.board.at(-1).id,q.hp],[2701,29]);
reset('萨满祭司');p.hp=20;play('EDR_231',p);eq([p.imbues,p.hp,p.hand.length],[1,24,1]);
reset('德鲁伊');play('EDR_871');eq(p.hand,[2701]);aUse(0);play('EDR_804',p.board.at(-1));eq(p.hand.length,3);
reset('猎人');play('GDB_111');doomed(p.board[0]);eq(q.hp,28);ok(p.board[0].building);aTap('launch',p.board[0]);doomed(p.board[0]);eq(q.hp,26);
reset('法师');play('SC_751');aTap('location',p.board[0]);p.hand=[ID('SC_783'),ID('SC_783')];eq(prices(),[0,0]);aUse(0);eq(prices(),[3]);
reset('法师');play('VAC_522');aTap('location',p.board[0]);choose();eq(p.board[0].cooldown,2);play(2016);eq(p.board[0].cooldown,0);
reset('牧师');p.hand=[ID('TTN_430')];p.deck=[2000];ok(E.act(s,{type:'forge',index:0}));aUse(0);choose();eq(p.hand,[2000,2000]);
reset('术士');play('EDR_489');a=q.hp;play('CS2_029',q);eq(q.hp,a-10);eq(p.mana,10);
reset('术士');doomed(summon(p,'TLC_467'));eq(p.hand.length,2);ok(p.hand.every(x=>card(x).payHp));
reset('术士');doomed(summon(p,'TLC_479'));eq(p.board.length,1);ok([2444,2445,2446].includes(p.board[0].id));
reset('牧师');doomed(summon(p,'TLC_820'));a=summon(p,2000);aUse(0,a);eq(a.hp,3);doomed(summon(p,'TLC_820'));b=summon(q,2000);aUse(0,b);eq(q.board.length,0);
reset('术士');doomed(summon(p,'TLC_820'));play('EDR_491');freshState();doomed(p.board[0]);eq(p.hand,[2443,2443]);aRound();play('EDR_491');ok(!p.board[0].aInheritance);
reset('术士');hit(p,8);play('VAC_945');eq(p.board[1].id,2448);p.hand=[2000];doomed(p.board[1]);freshState();aUse(0);doomed(p.board.at(-1));eq(p.board.at(-1).id,2448);
reset('术士');p.deck=[ID('TLC_463')];play('TOY_524');eq(p.hand,[ID('TLC_463')]);freshState();doomed(p.board[0]);eq(p.board[0].id,ID('TLC_463'));eq(p.hand,[ID('TOY_524')]);
reset('术士');p.hand=[ID('DMF_059')];play('TIME_030');eq(p.hand.length,2);for(const key of ['atk','hp','cost'])eq(held(0)[key]+held(1)[key],card(ID('DMF_059'))[key]);
reset('德鲁伊');p.deck=[ID('TOY_803')];p.hand=[ID('TOY_803')];doomed(summon(p,'TOY_803'));eq(p.deck.length,3);ok([...p.deck,...p.hand].every(id=>card(id).atk===2&&card(id).hp===2));aUse(0);doomed(p.board[0]);ok(p.deck.every(id=>card(id).atk===3&&card(id).hp===3));
reset('法师');play('EDR_874');freshState();aUse(0,q);eq(q.hp,28);aUse(0,q);eq(q.hp,22);eq(p.hand.length,1);
reset('德鲁伊');p.hand=[2000,ID('TIME_702')];aUse(0);freshState();aUse(0,q);eq([q.hp,p.armor],[27,5]);play('TIME_702',q);eq(p.armor,5);
reset('萨满祭司');p.hand=[ID('TIME_702'),ID('TIME_213')];aUse(0,q);freshState();aUse(0);eq(body(p.board[0]),[3,4]);eq(p.hand.length,1);
reset('法师');p.hand=[ID('FIR_911'),ID('FIR_916')];aRound();eq(held(0).aLevel,2);aRound();eq(held(1).aLevel,3);a=summon(q,'DMF_059');aUse(1);eq(a.hp,7);end();ok(!p.hand.some(id=>card(id).code==='FIR_911'));
reset('法师');p.hand=[ID('WORK_050'),ID('WORK_017'),ID('WORK_030')];aRound();eq(p.hand.slice(0,3),[2416,2417,2418]);freshState();aRound();eq(p.hand.slice(0,3),['WORK_050','WORK_017','WORK_030'].map(ID));
reset('德鲁伊');p.deck=[2000,2001];play('WORK_050');ok(p.hand.every(x=>card(x).atk>=3&&card(x).hp>=3));
reset('法师');play('WORK_026');eq(p.hand.length,3);freshState();aRound();aRound();eq(p.hand.length,5);aRound();eq(p.hand.length,3);
reset('法师');play('EDR_517');a=firstChoice();freshState();grab(2440);eq(q.deck.at(-1),a.id);eq(p.hand.length,0);
reset('法师');play('TIME_704');a=firstChoice();eq(held(0).payload,a.id);ok(a.cost>=7&&held(0).text.includes(a.name));
reset('猎人');p.deck=[2000,2000];p.hand=[2000];a=summon(p,2000);play('VAC_408');choose();eq([a.atk,held(0).atk,held(1).atk,drawn(0).atk],[3,3,3,3]);
reset('猎人');play('GDB_843');eq(p.atk,2);play('VAC_408');ok(p.immune);play('GDB_844');choose();eq(p.atk,4);aRound();eq(p.atk,2);ok(!p.immune);play(2016);ok(!p.immune);
reset('萨满祭司');doomed(summon(p,'GDB_447'));ok(!E.actions(s).some(x=>x.type==='location'));play('CS2_029',q);freshState();aTap('location',p.board[0],q);eq([q.hp,p.board[0].hp],[18,1]);
reset('牧师');summon(p,2000);summon(q,2001);q.deck=[];play('TOY_879');eq([p.board.length,q.board.length],[0,0]);freshState();end();ok(E.act(s,{type:'play',index:0,target:null}));eq(q.hand,[2000,2001]);
reset('术士');for(let i=0;i<3;i++)summon(q,'DMF_059');play('MIS_027',q.board[0]);eq(q.board.map(v=>v.hp),[8,7,6]);
reset('德鲁伊');play('TTN_503');play('TTN_926');eq(p.board.length,5);ok(p.board.slice(2).every(v=>v.atk===5&&v.guard));ok(!s.choice);
reset('德鲁伊');p.deck=[ID('CS2_029'),2001];play('WON_015');aTap('location',p.board[0]);play('EDR_843');eq(p.hand,[ID('CS2_029'),2001]);ok(!s.choice);
reset('德鲁伊');p.hand=[ID('EDR_843')];p.deck.unshift(2000);aRound();aRound();freshState();aRound();aUse(0);ok(!s.choice);eq(p.hand.at(-1),2000);
reset('德鲁伊');play('EDR_273');ok(s.choice.ids.every(id=>!card(id).jobs.includes('德鲁伊')&&card(id).mechanics.includes('CHOOSE_ONE')));choose();
reset('德鲁伊');play('TIME_707');ok(p.deck.every(id=>card(id).costDelta===-1&&card(id).mechanics.includes('CHOOSE_ONE')));
reset('德鲁伊');p.hand=[ID('GDB_854')];aRound();freshState();aUse(0);ok(s.choice.aFork);choose();legal();
reset('德鲁伊');summon(q,2000);play('GDB_851');grab(2455);freshState();choose();ok(q.board[0].dormant);aRound();ok(q.board[0].dormant);aRound();ok(!q.board[0].dormant);
reset('牧师');for(let i=0;i<6;i++)summon(q,2000);a=q.board[3].uid;play('EDR_463');grab(2456);grab(2772);freshState();firstChoice();eq(q.board.length,5);ok(!q.board.find(v=>v.uid===a));
reset('术士');play('EDR_490');grab(2458);aRound();eq(p.board.length,2);ok(!E.actions(s).find(x=>x.type==='attack'));
console.log('Imbue, location, starship, forge, linked death effects, variants, timing, power and paged dual-choice checks passed.');
const aGift=(i,t='TLC_463',extra={})=>E.give(s,p,E.modifyCard(ID(t),{darkGift:i,...extra}));
reset('术士');p.deck=[ID('EDR_487')];p.hand=p.deck.slice();aGift(1);aGift(2);aGift(5);aGift(6);aGift(9);freshState();
for(const c of [drawn(0),held(0)]){eq(body(c),[9,10]);ok(c.lifesteal&&c.guard&&c.shield&&c.windfury&&c.reborn)}
aUse(0);eq(p.board.length,2);eq(body(p.board[1]),[2,2]);doomed(p.board[0]);eq(p.board.length,2);ok(p.board.some(v=>v.hp===10&&!v.reborn));
reset('术士');p.hand=[ID('EDR_487')];aGift(10);eq(p.hand.length,0);eq(body(drawn(p.deck.length-2)),[10,11]);
reset('术士');aGift(1,'EDR_487',{atk:3,lifesteal:true});eq(body(held(0)),[12,6]);
console.log('Wallow gift stacking, hand, deck, extra copies, rebirth, relocation and self-grant passed.');
eq(E.tourModest.length,21);eq(new Set(E.tourModest).size,21);
for(const id of E.tourModest){
  reset();s.seed+=id;p.hp=17;const own=summon(p,2000),weak=summon(q,2001),strong=summon(q,'DMF_059');
  strong.atk=7;p.hand=[id];
  const action=E.actions(s).find(a=>a.type==='play'&&a.index===0);ok(action,'no legal play for '+id);ok(E.act(s,action));choose();legal();
  if(id===2634)ok(weak.frozen&&strong.frozen);
  if(id===2637)eq(p.overload,1);
  if(id===2638){eq(weak.side,0);ok(weak.ready);end();eq(weak.side,1)}
  if(id===2641)eq([p.board.length,strong.hp],[0,9]);
  if(id===2643)eq(p.board.length+q.board.length,1);
  if(id===2645)eq([p.board.length,q.board.length,p.hand.length,q.hand.length],[0,0,1,2]);
  if(id===2646)eq([p.board.length,q.board.length],[0,0]);
}
reset();play('SC_751');summon(q,2000);play(2646);eq(p.board.length+q.board.length,0);
reset();a=summon(q,'DMF_059');play(2644);grab(2647);freshState();firstChoice();eq(q.board[0].hp,5);
console.log('21 modest-tour candidates, temporary control, locations and single-target Starfall passed.');
