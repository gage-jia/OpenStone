'use strict';
// Run from any working directory with node qa/tactics.cjs. Set up small
// boards via the engine's summon helper. Every move must pass normal act().
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
eval(require('../model/embed.cjs')+'\n'+read('engine.js').replace('/*CATALOG*/',()=>read('catalog.json'))
 .replace('/*DRAFTDATA*/',()=>read('draftdata.json')).replace('/*QUESTS*/',()=>read('quests.js'))
 .replace('/*JOBS*/',()=>read('jobsA.js')+'\n'+read('jobsB.js'))
 .replace('globalThis.Engine={','globalThis.Engine={summon,'));
const E=globalThis.Engine,id=k=>E.byCode(k).id,eq=assert.deepEqual;
const fire=id('CS2_029'),draw=id('CS2_023'),body=id('TIME_053');
let s,p,q,n=0,steps=0;
function board(job='法师',mana=0,enemyJob='牧师',side=0){
 const d=Array(30).fill(body);
 s=E.create(d,d,{job:side?enemyJob:job,enemyJob:side?job:enemyJob,first:side,seed:701});
 assert(E.mulligan(s,[]));
 p=s.p[side];q=s.p[1-side];
 p.hand=[];q.hand=[];p.mana=p.maxMana=mana;
}
function piece(pl,atk,hp,extra={}){
 return Object.assign(E.summon(s,pl,2200),{atk,hp,maxHp:hp,ready:true,fresh:false,...extra});
}
function decide(){
 const before=JSON.stringify(s),a=E.ai(s);
 eq(JSON.stringify(s),before,'模拟不得改变原始对局');
 return a;
}
function step(){
 const a=decide();assert(E.act(s,a),'非法动作 '+JSON.stringify(a));steps++;return a;
}
function win(){
 for(let i=0;i<14&&s.phase==='battle'&&s.active===p.side;i++)step();
 eq(s.winner,p.side,'当回合应能获胜');
}
function test(name,fn){
 try{fn();console.log('PASS',name);n++}
 catch(e){console.error('FAIL',name,e.message);process.exitCode=1}
}
test('六个随从和英雄技能合计七步斩杀，忽略无关大怪',()=>{
 board('猎人',2,'牧师',1);q.hp=8;
 for(let i=0;i<6;i++)piece(p,1,1);
 for(let i=0;i<7;i++)piece(q,9,1);win();
});
test('用最小攻击破圣盾，过墙后风怒斩杀',()=>{
 board();q.hp=13;q.armor=1;
 piece(p,7,7,{windfury:true});piece(p,2,2);const small=piece(p,1,1);
 const guard=piece(q,3,2,{guard:true,shield:true});
 eq(step(),{type:'attack',from:small.uid,target:guard.uid});win();
});
test('七费先后使用硬币和两张火球术，越过嘲讽',()=>{
 board('法师',7);p.hand=[fire,draw,2016,fire];q.hp=12;
 piece(q,9,10,{guard:true});win();
});
test('发现优先获取本回合致胜牌',()=>{
 board('法师',4);q.hp=6;s.choice={side:p.side,ids:[body,fire,draw]};
 eq(step(),{type:'choose',index:1});win();
});
test('进化选择风怒以完成斩杀',()=>{
 board();q.hp=8;
 const u=piece(p,4,4);s.choice={side:p.side,ids:[2023,2020,2027],target:u.uid,mode:'buff'};
 eq(step(),{type:'choose',index:2});win();
});
test('新职业技能可以立即用于斩杀',()=>{
 board('牧师',2);q.hp=2;s.choice={side:p.side,ids:[2062,2061,2060],mode:'newPower'};
 eq(step(),{type:'choose',index:1});win();
});
test('选择技能时考虑本回合可用法力和最后一点攻击力',()=>{
 board('牧师',1);q.hp=1;s.choice={side:p.side,ids:[2061,2060,2069],mode:'newPower'};
 eq(step(),{type:'choose',index:2});win();
});
test('星舰指令精准直伤获胜',()=>{
 board('猎人',0);q.hp=4;s.choice={side:p.side,ids:[2707,2709,2708],mode:'buff',command:{atk:4,hp:8,parts:[body,body]}};
 eq(step(),{type:'choose',index:2});eq(s.winner,p.side);
});
test('对手下回合的攻击与英雄技能合计致死，治疗自己',()=>{
 board('牧师',2,'猎人');p.hp=6;q.maxMana=1;piece(q,4,4);
 piece(p,1,1,{ready:false,maxHp:4});eq(step(),{type:'skill',target:p.uid});
});
test('用火球解除致死威胁，避免盲目抢血',()=>{
 board('法师',4);p.hp=7;q.hp=8;p.hand=[fire];const u=piece(q,7,6);
 eq(step(),{type:'play',index:0,target:u.uid});
});
test('以小换大并保护高价值随从',()=>{
 board();const big=piece(p,7,7);piece(p,2,1);piece(q,7,2);
 for(let i=0;i<2;i++)step();
 eq(q.board.length,0);eq(p.board.map(u=>u.uid),[big.uid]);eq(q.hp,23);
});
test('拒绝无法获利的送死攻击',()=>{
 board();piece(p,3,2);piece(q,7,10,{guard:true});
 eq(step(),{type:'end'});
});
test('利用剩余法力击杀一血威胁',()=>{
 board('法师',5);p.hand=[body];piece(q,5,1);
 for(let i=0;i<2;i++)step();eq(q.board.length,0);eq(p.board.length,1);eq(p.mana,0);
});
test('不浪费无用的硬币',()=>{
 board('战士',0);p.hand=[2016];eq(step(),{type:'end'});
});
test('术士残血时不把自己送入猎人技能射程',()=>{
 board('术士',2,'猎人');p.hp=4;q.maxMana=1;eq(step(),{type:'end'});
});
test('不读取暗牌、未揭晓的奥秘、抽牌顺序或随机种子',()=>{
 board('法师',6);p.hand=[draw,fire,body];p.hp=6;q.hp=13;
 piece(p,3,2);piece(q,4,4);q.hand=[fire,body];q.secrets=[id('EX1_610')];
 const a=decide();
 q.hand=[draw,draw];q.secrets=[id('AV_226')];q.deck.fill(fire);q.startingCards.fill(fire);
 p.deck.fill(fire);s.seed^=1234567;
 eq(decide(),a);eq(step(),a);
});
test('猜牌及出拳不会使用藏在规则中的正确答案',()=>{
 board('猎人',3);
 for(const ch of [{quiz:true,ids:[draw,fire,body],yes:draw},{rps:true,ids:[2770,2771,2769],answer:2770}]){
   s.choice={side:p.side,mode:'buff',...ch};const a=decide();
   if(ch.quiz)s.choice.yes=body;else s.choice.answer=2769;
   eq(decide(),a);
 }
});
test('案卷书虫反复翻页时锁定同一张手牌且不算发现',()=>{
 board('恶魔猎手',2);
 const expensive=E.cards.find(c=>c.cost===10&&c.hp&&!c.quest).id;
 p.hand=[body,body,body,body,body,body,body,body,expensive];
 p.quest={code:'TLC_460',n:0,goal:7,id:id('TLC_460')};
 const count=p.deck.length;
 s.choice={side:p.side,ids:[body,body,2586],mode:'bBook',offset:0};
 for(let i=0;i<5&&s.choice;i++)step();
 assert(!s.choice);eq(p.hand.length,8);eq(p.deck.length,count+1);
 assert(!p.hand.includes(expensive));eq(p.quest.n,0);
});
console.log(n,'tactics passed,',steps,'legal moves');
