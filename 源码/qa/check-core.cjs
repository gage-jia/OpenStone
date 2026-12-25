'use strict';
// Execute from any working directory with node work/qa/check-core.cjs.
// Each case starts fresh. The merged sources are evaluated in memory only.
// References are to the user's local img2/特性 and img2/<职业>/英雄技能.txt.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
eval(read('engine.js').replace('/*CATALOG*/',()=>read('catalog.json'))
  .replace('/*DRAFTDATA*/',()=>read('draftdata.json'))
  .replace('/*JOBS*/',()=>read('jobsA.js')+'\n'+read('jobsB.js'))
  .replace('/*QUESTS*/',()=>read('quests.js')));
const E=globalThis.Engine, id=k=>typeof k==='number'?k:E.byCode(k).id;
const eq=assert.deepEqual, ok=assert.ok;
let s,p,q,passed=0,failed=0;
function fresh(job='法师',enemyJob='术士'){
  const d=Array(30).fill(id('TIME_053'));
  s=E.create(d,d,{job,enemyJob,first:0,seed:31337});
  ok(E.mulligan(s,[]));[p,q]=s.p;
  for(const who of s.p){who.hand=[];who.deck=d.slice(0,20);who.mana=who.maxMana=10}
}
function reload(){
  const a=E.actions(s);s=JSON.parse(JSON.stringify(s));[p,q]=s.p;eq(E.actions(s),a);
}
function test(name,run){
  try{run();console.log('PASS',name);passed++}
  catch(err){failed++;console.error('FAIL',name,err.message,err.stack.split('\n').find(v=>v.includes('check-core.cjs')))}
}
function act(a){ok(E.act(s,a),'非法动作 '+JSON.stringify(a)+' 可用动作 '+JSON.stringify(E.actions(s)))}
const use=(index=0,target=null)=>act({type:'play',index,target});
const power=(target=null)=>act({type:'skill',target}),end=()=>act({type:'end'});
const play=(code,target=null)=>{const h=s.p[s.active].hand;h.push(id(code));use(h.length-1,target)};
const choose=(index=0)=>act({type:'choose',index});
const hand=who=>who.hand.map(E.card);
const temporary=who=>hand(who).filter(c=>c.temporary);
const skills={战士:['全副武装！',2],萨满祭司:['图腾召唤',2],潜行者:['匕首精通',2],圣骑士:['援军',2],猎人:['稳固射击',2],德鲁伊:['变形',2],术士:['生命分流',2],法师:['火焰冲击',2],牧师:['次级治疗术',2],恶魔猎手:['恶魔之爪',1],死亡骑士:['食尸鬼冲锋',2]};
for(const [job,[name,cost]] of Object.entries(skills))test('英雄技能 / '+job,()=>{
  fresh(job);const sk=E.skillFor(p);eq([sk.job,sk.name,sk.cost],[job,name,cost]);
  if(job==='术士'){p.hand=Array(10).fill(id('TIME_053'));p.armor=1}
  const target=job==='牧师'?p.uid:job==='法师'?q.uid:null;
  power(target);eq(p.mana,10-cost);ok(!E.actions(s).some(x=>x.type==='skill'));eq(p.skillCount,1);
  if(job==='战士')eq(p.armor,2);
  if(job==='术士')eq([p.hand.length,p.deck.length,p.hp,p.armor],[10,19,29,0]);
  if(job==='潜行者')eq([p.atk,p.weapon.name,p.weapon.durability],[1,'邪恶短刀',2]);
  if(job==='猎人'||job==='法师')eq(q.hp,job==='猎人'?28:29);
  if(job==='牧师')eq(p.hp,30);
  if(job==='德鲁伊'||job==='恶魔猎手')eq([p.atk,p.armor],[1,job==='德鲁伊'?1:0]);
  if(job==='死亡骑士'||job==='圣骑士'){
    const u=p.board[0];eq([u.atk,u.hp,!!u.haste],[1,1,job==='死亡骑士']);
    eq(E.actions(s).some(x=>x.type==='attack'&&x.from===u.uid&&x.target===1),job==='死亡骑士');
  }
  if(job==='萨满祭司')ok(['灼热图腾','石爪图腾','空气之怒图腾','治疗图腾'].includes(E.card(p.board[0].id).name));
  reload();end();eq(p.atk,0);
  if(job==='死亡骑士')eq([p.board.length,p.corpses],[0,1]);
  if(job==='德鲁伊'||job==='战士')eq(p.armor,job==='德鲁伊'?1:2);
});
test('英雄技能 / 触发两次和使用一次分别统计',()=>{
  fresh('法师');play('TOY_528');play('EDR_470');const h=p.board[1].hp;
  power(q.uid);eq([q.hp,p.skillCount,p.board[1].hp],[28,1,h+2]);
});
test('英雄技能 / 牧师初次灌注保留本回合已使用技能记录',()=>{
  fresh('牧师');power(p.uid);play('EDR_852');eq(E.skillFor(p).name,'月亮的祝福');
  reload();play('FIR_777');const u=p.board.at(-1);eq([u.atk,u.hp],[4,6]);
});
test('英雄技能 / 德鲁伊初次灌注后火炭变色龙仍能指定友方目标',()=>{
  fresh('德鲁伊');power();play('EDR_852');reload();
  const ally=p.board[0],a=ally.atk,h=ally.hp;p.hand=[id('FIR_908')];
  eq(E.actions(s).filter(x=>x.type==='play').map(x=>x.target),[ally.uid]);
  use(0,ally.uid);eq([ally.atk,ally.hp,ally.rush],[a+1,h+2,true]);
});
test('从牌库发现 / 伴唱机加追踪术必须按前一份结果刷新候选',()=>{
  fresh('猎人');play('TOY_528');play('GDB_846');p.deck=['TIME_053','TIME_045'].map(id);
  power();eq(s.choice.ids.length,2);choose();reload();eq(p.deck.length,1);
  eq(s.choice.ids,p.deck);choose();eq([p.deck.length,p.hand.length],[0,2]);
});
test('从牌库发现 / 追踪术选到小行星时触发伤害并补抽',()=>{
  fresh('猎人');play('GDB_846');p.deck=[id('TIME_053'),2003];power();
  const i=s.choice.ids.indexOf(2003);ok(i>=0);choose(i);
  eq([q.hp,p.hand,p.deck],[28,[id('TIME_053')],[]]);
});
test('临时 / 对手回合死亡的坑道恐怪给的两张临时牌留至本人回合结束',()=>{
  fresh('法师','术士');end();play('TLC_469');end();const u=q.board[0];play('CS2_029',u.uid);
  eq(temporary(q).length,2);reload();end();eq(temporary(q).length,2);end();eq(temporary(q).length,0);
});
test('临时 / 己方回合自然到期按弃牌事件处理',()=>{
  fresh('猎人');play('MIS_104');eq(temporary(p).length,5);end();
  eq([p.hand.length,s.events.filter(e=>e.side===p.side&&e.type==='discard').length],[0,5]);
});
test('本回合可重复使用 / 光速手动打出一次只留一份临时复制',()=>{
  fresh('牧师');play('TIME_045');const t=p.board[0],a=t.atk,h=t.hp;
  play('GDB_457',t.uid);eq([t.atk,t.hp,t.rush],[a+1,h+2,true]);eq(temporary(p).map(c=>c.code),['GDB_457']);
  use(0,t.uid);eq(temporary(p).map(c=>c.code),['GDB_457']);end();eq(p.hand.length,0);
});
test('微缩 / 甜蜜雪灵的微型牌回到原手牌位置',()=>{
  fresh();p.hand=['TIME_053','TOY_307','TIME_045'].map(id);use(1);reload();
  eq(p.hand.slice(0,3),[id('TIME_053'),2071,id('TIME_045')]);eq(temporary(p).length,2);
});
test('任务详解·寻求平衡 / 泰兰德双重施放的神圣法术只出一张牌并累计两次施法',()=>{
  fresh('牧师');play('TLC_817');play('EDR_464');
  p.hand=['TIME_447','TIME_045'].map(id);const h=E.card(p.hand[1]).hp;use(0,0);
  eq(E.card(p.hand[0]).hp,h+4);eq(p.history.filter(n=>E.sameCard(n,id('TIME_447'))).length,1);
  eq([p.quest.holy,p.quest.n],[2,2]);
});
test('英雄亡语与残骸复活 / 多次打出哈斯克只复活一次，消耗量最多20',()=>{
  fresh('死亡骑士','法师');p.corpses=25;p.hp=1;play('TIME_618');play('TIME_618');end();power(0);
  eq([p.hp,p.corpses,p.usedCorpses],[20,5,20]);ok(!p.bHusk);
});
test('战吼 / 搬运工检查手牌的时点早于玩具船的召唤后抽牌',()=>{
  fresh('潜行者');play('TOY_505');p.deck=['TIME_053','TIME_712'].map(id);
  play('VAC_521');
  eq([p.board.length,p.hand,p.deck],[2,[id('TIME_712')],[id('TIME_053')]]);
});
test('战吼 / 已持有高费法术时两次召唤分别触发玩具船',()=>{
  fresh('潜行者');play('TOY_505');p.hand=[id('TIME_712')];p.deck=['TIME_053','TIME_045'].map(id);
  play('VAC_521');eq([p.board.length,p.hand.length,p.deck.length],[3,3,0]);
});
test('战吼 / 血帆征兵员先完成发现再让玩具船抽牌，读档保留待处理事件',()=>{
  fresh('潜行者');play('TOY_505');p.deck=[id('TIME_712')];play('VAC_430');
  eq([p.hand.length,p.deck.length],[0,1]);reload();
  const chosen=s.choice.ids[0];choose();eq(p.hand.length,2);
  ok(E.sameCard(p.hand[0],chosen));eq(p.hand[1],id('TIME_712'));eq(p.deck,[]);
});
test('从牌库发现 / 第一轮选中最后一张就结束，不凭空新增选择',()=>{
  fresh('猎人');play('TOY_528');play('GDB_846');p.deck=[id('TIME_045')];
  power();reload();choose();eq([s.choice,s.pending,p.hand,p.deck],[null,[],[id('TIME_045')],[]]);
});
test('从牌库发现 / 两张同名原牌允许各选择一次',()=>{
  fresh('猎人');play('TOY_528');play('GDB_846');p.deck=Array(2).fill(id('TIME_045'));
  power();choose();reload();choose();eq(p.hand,Array(2).fill(id('TIME_045')));eq(p.deck,[]);
});
test('本回合可重复使用 / 光速的复制可减至零，回响大铡蟹最低一费',()=>{
  fresh('牧师');play('TIME_053');play('GDB_457',p.board[0].uid);play('TLC_450');
  eq(E.cost(s,p,0),0);
  fresh('术士');play('BOT_700');play('TLC_450');play('TLC_450');eq(E.cost(s,p,0),1);
});
test('任务详解·寻求平衡 / 最后一档双重施法只发一次奖励',()=>{
  fresh('牧师');play('TLC_817');for(let i=0;i<3;i++)play('TIME_447',0);
  end();end();play('EDR_464');play('TIME_447',0);eq([p.quest.n,p.quest.holy,p.quest.shadow],[4,4,0]);
  eq(p.hand.filter(n=>E.sameCard(n,2318)).length,1);
});
test('微缩 / 十张手牌时优先保留小雪灵，手牌标记与记录指向原槽',()=>{
  fresh();p.hand=['TIME_053','TOY_307','VAC_304',...Array(7).fill('TIME_045')].map(id);
  p.tide=[null,null,[2016]];p.follow=[{slot:2,n:1,id:p.hand[2],kind:'discard'}];
  use(1);reload();eq(p.hand.length,10);eq(p.hand[1],2071);eq(p.follow[0].slot,2);eq(p.tide[2],[2016]);
});
const originals=E.cards.filter(c=>c.mechanics?.includes('MINIATURIZE'));
eq(originals.length,18);
for(const c of originals)test('微缩 / '+c.name+'保留原槽位且只出现一张微型牌',()=>{
  fresh(c.jobs[0]==='中立'?'法师':c.jobs[0]);
  p.hand=[id('TIME_045'),c.id,id('TIME_053')];use(1);
  while(s.choice)choose();
  const mini=E.card(p.hand[1]);
  eq(p.hand.slice(0,3),[id('TIME_045'),c.miniId,id('TIME_053')]);
  eq([mini.name,mini.cost,mini.atk,mini.hp||mini.durability],[c.name,1,1,1]);eq(mini.tribes,c.tribes);
  eq(hand(p).filter(v=>v.miniature).length,1);ok(!mini.miniId);
});
console.log({passed,failed});if(failed)process.exitCode=1;
