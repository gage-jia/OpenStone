'use strict';
// Local img2/特性 examples. Construct the starting board with the same summon
// helper as card effects. Run attacks and card plays through the public API.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
eval(read('engine.js').replace('/*CATALOG*/',()=>read('catalog.json'))
 .replace('/*DRAFTDATA*/',()=>read('draftdata.json')).replace('/*QUESTS*/',()=>read('quests.js'))
 .replace('/*JOBS*/',()=>read('jobsA.js')+'\n'+read('jobsB.js'))
 .replace('globalThis.Engine={','globalThis.Engine={damage,destroy,summon,settle,silence,transform,draw,buff,'));
const E=globalThis.Engine, id=k=>typeof k==='number'?k:E.byCode(k).id,eq=assert.deepEqual,ok=assert.ok;
let s,p,q,passed=0,failed=0;
function fresh(){
 const d=Array(30).fill(id('TIME_053'));
 s=E.create(d,d,{job:'死亡骑士',enemyJob:'死亡骑士',first:0,seed:331});
 ok(E.mulligan(s,[]));[p,q]=s.p;
 for(const who of s.p){who.hand=[];who.deck=d.slice(0,20);who.mana=who.maxMana=10}
}
function test(name,run){
 try{fresh();run();console.log('PASS',name);passed++}
 catch(err){failed++;console.error('FAIL',name,err.message,err.stack.split('\n').find(v=>v.includes('check-chain.cjs')))}
}
function act(a){ok(E.act(s,a),'非法动作 '+JSON.stringify(a))}
const actives=()=>E.actions(s),attack=(a,b)=>act({type:'attack',from:a.uid,target:b.uid});
const end=()=>act({type:'end'}),cycle=()=>{end();end()};
const play=(key,t)=>{p.hand.push(id(key));act({type:'play',index:p.hand.length-1,target:t?.uid??null})};
const summon=(pl,k,patch={})=>Object.assign(E.summon(s,pl,id(k)),patch);
const me=(k,patch)=>summon(p,k,patch),foe=(k,patch)=>summon(q,k,patch);
const combatant=(a,h,patch={})=>me(2200,{atk:a,hp:h,maxHp:h,fresh:false,ready:true,...patch});
const destroy=u=>{E.destroy(s,u);E.settle(s)};
test('圣盾和免疫分别阻止剧毒及吸血',()=>{
 p.hp=17;const a=combatant(7,6,{poison:true,lifesteal:true}),b=foe(2200,{shield:true});
 eq(E.damage(s,b,0,a),0);ok(b.shield);attack(a,b);eq([p.hp,b.hp,b.shield],[17,1,false]);
 const t=foe(2200,{immune:true});eq(E.damage(s,t,7,a),0);eq([p.hp,t.hp],[17,1]);
});
test('过量伤害按实际伤害吸血，反击致命不取消伤害',()=>{
 p.hp=23;const a=combatant(4,1,{lifesteal:true}),b=foe(2200);attack(a,b);
 eq([p.hp,p.deaths.length,q.deaths.length],[27,1,1]);
});
test('剧毒反击与死亡同时发生，仍消灭对方',()=>{
 const a=combatant(8,10),b=foe('EDR_110');attack(a,b);eq([p.board.length,q.board.length],[0,0]);
 eq([p.corpses,q.corpses],[1,1]);ok(s.events.findLastIndex(e=>e.type==='damage')<s.events.findIndex(e=>e.type==='death'));
});
test('剧毒亡语只杀死无圣盾目标',()=>{
 const t=foe(2200,{shield:true,hp:15,maxHp:15});destroy(me('EDR_110'));eq([t.shield,t.hp],[false,15]);
 destroy(me('EDR_110'));eq(q.board.length,0);
});
test('剧毒对英雄只造成普通伤害',()=>{attack(combatant(2,2,{poison:true}),q);eq(q.hp,28)});
test('受伤并存活才变形',()=>{
 const u=foe('TIME_055',{shield:true});E.damage(s,u,8,p);eq(u.id,id('TIME_055'));E.damage(s,u,1,p);eq(E.card(u.id).cost,7);
 const v=foe('TIME_055');E.damage(s,v,6,p);E.settle(s);eq(q.deaths,[id('TIME_055')]);
});
for(const [hp,shield,called] of [[6,false,true],[7,false,false],[6,true,false]])test('超杀 / '+hp+'血'+(shield?'带盾':''),()=>{
 const a=me('TRL_542'),b=foe(2200,{hp,maxHp:hp,shield});p.hand=[id('TIME_053')];attack(a,b);
 eq([p.board.length,p.hand.length],called?[2,0]:[1,1]);
});
test('乌达斯塔反击不触发超杀',()=>{
 const a=combatant(1,4),b=foe('TRL_542');q.hand=[id('TIME_053')];attack(a,b);eq(q.hand.length,1);
});
test('复生前亡语可占据唯一余位',()=>{
 p.deaths=[id('BAR_072')];const u=me('GDB_468');for(let i=0;i<6;i++)me(2200);destroy(u);
 eq(p.board.length,7);ok(p.board.some(v=>v.id===id('BAR_072')));ok(!p.board.some(v=>v.id===u.id));
});
test('复生不继承强化，复生后再次死亡只增加一次残骸',()=>{
 const u=me('TIME_045');E.buff(s,u,4,4);destroy(u);const v=p.board[0];
 eq([v.atk,v.hp,v.maxHp,v.reborn],[1,1,4,false]);destroy(v);eq([p.board.length,p.deaths.length,p.corpses],[0,2,2]);
});
test('尸魔花攻击的是已复生的一血随从，不能被稍后写回一血',()=>{
 const u=me('TIME_045');foe('EDR_815');q.corpses=2;destroy(u);
 eq([q.corpses,p.board.length,p.deaths.length,p.corpses],[0,0,2,2]);
});
test('复生后的鱼人获得已完成的鱼人任务加成',()=>{
 const u=me(2075,{reborn:true});p.fins=1;destroy(u);eq(p.board[0].hp,2);
});
test('金色和普通同名随从只占一个不同的复活名额',()=>{
 p.deaths=[id('GDB_468'),id('GDB_468')+5000,id('EDR_258'),id('EDR_470')];
 play('VAC_948');eq(p.board.map(u=>E.card(u.id).code).sort(),['EDR_258','EDR_470','GDB_468']);
});
test('灵魂唤醒者的不同亡语随从排除同名金色版本',()=>{
 p.deaths=[id('GDB_468')+5000];destroy(me('GDB_468'));eq(p.board.length,1);eq([p.board[0].reborn,p.board[0].hp],[false,1]);
});
test('不同高费随从只复活一次并保留金色外观',()=>{
 const gold=id('GDB_468')+5000;p.deaths=[gold,id('GDB_468')];play('EDR_238');
 eq(p.board.filter(u=>E.sameCard(u.id,gold)).map(u=>u.id),[gold]);
});
test('复活不同的高费亡语随从时排除同名金色牌',()=>{
 p.deaths=[id('EDR_892')+5000];destroy(me('EDR_892'));eq(p.board.length,0);
});
test('金色和普通伊森德雷共用死亡统计',()=>{
 p.deaths=[id('EDR_465')+5000];destroy(me('EDR_465'));eq(p.board.length,2);
});
test('沉默及变形不额外产生死亡和原亡语',()=>{
 const a=me('BAR_072'),b=me('EDR_110');E.silence(s,a);E.transform(s,b,E.card(2200));
 eq(p.deaths.length,0);destroy(a);destroy(b);eq(p.board.length,0);eq(p.deaths,[id('BAR_072'),2200]);
});
test('同时死亡按入场先后结算，不依赖当前站位',()=>{
 const a=me('BAR_072'),b=me('BT_761');p.board.reverse();E.destroy(s,b);E.destroy(s,a);E.settle(s);
 eq(p.deaths,[a.id,b.id]);eq(p.board.map(u=>[u.atk,u.hp]),[[5,8],[5,9]]);
});
test('潜行和免疫嘲讽不拦路，正常嘲讽及亡语新嘲讽须先清除',()=>{
 const a=combatant(9,8),b=combatant(9,8);foe(2200,{guard:true,stealth:true});foe(2200,{guard:true,immune:true});
 const options=u=>actives().filter(x=>x.type==='attack'&&x.from===u.uid).map(x=>x.target);
 eq(options(a),[1]);const v=foe('BAR_072',{guard:true});eq(options(a),[v.uid]);attack(a,v);
 const next=q.board.find(k=>k.hp===8);ok(next.guard);eq(options(b),[next.uid]);
});
test('地标死亡不计随从，双方随从均推进通道沉眠者',()=>{
 const u=me('TOY_866');play('SC_019');const loc=p.board.find(x=>x.location);loc.hp=1;act({type:'location',uid:loc.uid});
 eq([u.wakeDeaths,p.corpses,p.deaths.length,q.hp],[7,0,0,29]);ok(p.board.some(v=>v.atk===8&&v.rush));
 for(let i=0;i<7;i++)destroy(i%2?me(2200):foe(2200));ok(!u.dormant);
});
test('回合开始变形，时空封冻者跳过自然抽牌但不阻止主动抽牌',()=>{
 const a=me('TIME_049');me('TIME_617');cycle();eq(E.card(a.id).cost,5);eq(p.hand.length,0);
 E.draw(s,p);eq(p.hand.length,1);
});
test('沙漏侍者回合结束只强化留在手里的随从，敌方回合不触发',()=>{
 p.hand=[id('VAC_512')];play('TIME_100');play('VAC_512');cycle();
 const c=E.card(p.hand[0]);eq([c.atk,c.hp,p.board[1].atk,p.board[1].hp],[3,4,2,3]);
});
test('死灵殡葬师不会统计自己上回合或敌方的亡灵',()=>{
 destroy(me('VAC_512'));cycle();destroy(foe('VAC_512'));play('RLK_116');ok(!s.choice);
});
test('死灵殡葬师统计对手回合死亡的友方亡灵',()=>{
 end();destroy(me('VAC_512'));end();play('RLK_116');ok(s.choice);eq(s.choice.ids.length,3);eq(p.corpses,1);
});
test('本回合多只友方亡灵死亡仍只发现一次且不消耗残骸',()=>{
 destroy(me('VAC_512'));destroy(me('VAC_512'));play('RLK_116');ok(s.choice);
 act({type:'choose',index:0});ok(!s.choice);eq([p.corpses,p.hand.length],[2,1]);
});
test('次元核心死亡后只按基础身材和原圣盾构筑星舰',()=>{
 const u=me('GDB_101');E.buff(s,u,4,5);E.damage(s,u,1,q);ok(!u.shield);destroy(u);
 const x=p.board[0];eq([x.building,x.atk,x.hp],[true,2,2]);eq(E.damage(s,x,9,q),0);
 act({type:'launch',uid:x.uid});eq([x.shield,x.hp,p.mana],[true,2,5]);destroy(me('GDB_101'));
 eq(p.board.length,2);eq(p.board[1].parts,[id('GDB_101')]);
});
test('潮汐之池重新开启不消耗额外耐久',()=>{
 play('VAC_522');const v=p.board[0],h=v.hp;act({type:'location',uid:v.uid});act({type:'choose',index:0});
 ok(v.cooldown>0);play(2016);eq([v.hp,v.cooldown],[h-1,0]);
});
console.log({passed,failed});if(failed)process.exitCode=1;
