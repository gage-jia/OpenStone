// 在 bg 目录运行 node test-powers.cjs。使用实际卡表、价格、动作和发现队列。
'use strict';
const assert=require('node:assert/strict');
for(const f of ['core','powers','recruit','spells','fight'])require('./'+f+'.js');
const heroes=BG.all.filter(c=>c.category==='英雄');
const bySkill=name=>heroes.find(c=>c.ability===name);
const load=(n,seed=83)=>{
  const c=typeof n==='string'?bySkill(n):n,s=BG.start(seed);
  // 确保定向测试中的英雄所需类型都在场；其余席位用不产生开局资源的英雄。
  s.tribes=[...BG.tribes];for(const c of BG.all.filter(c=>c.category==='随从'))s.stock[c.id]=20;
  s.offers.fill(bySkill('左膀右臂').id);s.offers[0]=c.id;
  assert.ok(BG.select(s,c.id));
  return [s,s.players[0]];
};
function resolve(s,p){
  let guard=64;
  while(p.choices.length){
    assert.ok(--guard>0,'发现循环');
    const c=p.choices[0];
    for(const id of c.ids)assert.ok(BG.card(id),c.mode+' '+id);
    assert.ok(BG.action(s,p,{type:'choose',id:c.ids[0]}));
  }
  if(p.warp)assert.ok(BG.action(s,p,{type:'leave'}));
}
const use=(s,p,u,power)=>BG.action(s,p,{type:'power',power,target:u?.uid});
const buy=(s,p,u)=>BG.action(s,p,{type:'buy',uid:u.uid});
const play=(s,p,u,t)=>BG.action(s,p,{type:'play',uid:u.uid,target:t?.uid});
function again(s,p){
  BG.trigger(s,p,'end');
  BG.trigger(s,p,'after',{won:true,lost:false,damage:1});s.turn++;BG.round(s);
}
function assertValid(s,p){
  const units=[...p.board,...p.hand,...p.shop];
  assert.equal(new Set(units.map(u=>u.uid)).size,units.length);
  for(const u of units){
    assert.ok(BG.card(u));assert.ok(Number.isFinite(u.hp)&&Number.isFinite(u.atk));
  }
  assert.ok(p.board.length<=7&&p.gold>=0);
  assert.ok(JSON.stringify(s).length<2000000);
}
let active=0;
for(const c of heroes){
  const [s,p]=load(c);
  const initial=BGPowers.info(s,p);
  assert.equal(initial.passive,!c.use.includes('主动'),c.name);
  assert.equal(initial.cost,BG.card(c.power).cost,c.name);
  resolve(s,p);assertValid(s,p);
  if(initial.passive)continue;
  active++;
  s.turn=7;p.tier=5;p.gold=20;
  p.heroData.lastDead=['BG20_100'];p.heroData.lastSpell='BG28_810';
  p.heroData.previous=[{id:'BG20_100'}];
  BG.summon(s,p,'BG20_100');BG.summon(s,p,'BG25_001');
  BG.give(s,p,'BG20_100');
  const q=s.players[p.nextEnemy];BG.summon(s,q,'BG25_001');q.heroData.lastWar=['BG25_001'];
  const info=BGPowers.info(s,p);
  assert.equal(info.reason,'',c.name);
  assert.ok(use(s,p,info.targets?.[0]),c.name);
  assert.equal(p.count.spent,info.cost,c.name);
  resolve(s,p);assertValid(s,p);
}
assert.equal(heroes.length,118);
{
  const [s,p]=load('挂机成瘾');assert.ok(!buy(s,p,p.shop[0]));
  again(s,p);assert.ok(!buy(s,p,p.shop[0]));
  again(s,p);resolve(s,p);assert.deepEqual(p.hand.map(u=>BG.card(u).tier),[3,4]);
}
{
  const [s,p]=load('远行计划');resolve(s,p);
  assert.deepEqual(p.hand.map(u=>BG.card(u).tier),[6,4,2]);
  p.tier=4;assert.ok(BG.lock(s,p,p.hand[0]));assert.equal(BG.lock(s,p,p.hand[1]),'');
}
{
  const [s,p]=load('挑选勇士');resolve(s,p);
  p.gold=100;BG.spend(s,p,59);assert.ok(BG.lock(s,p,p.hand[0]));
  BG.spend(s,p,1);assert.equal(BG.lock(s,p,p.hand[0]),'');
}
{
  const [s,p]=load('永恒黎明');assert.ok(p.warp);
  assert.ok(BG.action(s,p,{type:'warp',uid:p.warp.items.find(v=>BG.card(v).cost<=2).uid}));
  assert.ok(BG.lock(s,p,p.hand[0]));assert.equal(p.count.spent,0);
  resolve(s,p);assert.ok(!buy(s,p,p.shop[0]));
}
{
  const [s,p]=load('禁锢');const u=p.shop[0];
  assert.ok(use(s,p,u));assert.equal(p.hand[0],u);assert.ok(BG.lock(s,p,u));
  again(s,p);assert.ok(BG.lock(s,p,u));again(s,p);assert.equal(BG.lock(s,p,u),'');
}
{
  const [s,p]=load('灵魂互换');const [a,b]=p.shop;const total=a.atk+b.atk;
  assert.ok(use(s,p,a));assert.ok(!use(s,p,a));assert.ok(use(s,p,b));
  assert.equal(a.atk,total);assert.equal(b.atk,total);assert.ok(!use(s,p,a));
}
{
  const [s,p]=load('大调颂歌');const u=p.shop[0],a=u.atk;
  assert.ok(use(s,p,u));assert.ok(use(s,p,u));assert.ok(!use(s,p,u));assert.equal(u.atk,a+2);
  again(s,p);assert.ok(BGPowers.has(p,'小调颂歌'));const v=p.shop[0],h=v.hp;
  assert.ok(use(s,p,v));assert.equal(v.hp,h+1);
}
{
  const [s,p]=load('血脉连接');p.flags.extraPower=bySkill('圣光恩泽').power;
  assert.ok(use(s,p));assert.ok(use(s,p));assert.ok(!use(s,p));
  const u=BG.summon(s,p,'BG20_100');
  assert.ok(use(s,p,u,p.flags.extraPower));assert.ok(u.shield);assert.equal(p.hand.length,4);
}
{
  const [s,p]=load('神圣遗物学会研究');p.gold=20;
  for(const cost of [1,1,0,1]){
    const v=BG.unit(s,'BG28_810');p.shop.push(v);
    assert.equal(BG.price(s,p,'buy',v),cost);assert.ok(buy(s,p,v));
  }
}
{
  const [s,p]=load('冰冷静滞');assert.equal(p.shop.filter(BG.min).length,2);const u=p.shop[0];
  assert.equal(BG.price(s,p,'buy',u),2);again(s,p);assert.ok(p.shop.includes(u));
}
{
  const [s,p]=load('好事成霜');const frozen=p.shop.filter(v=>v.data.frozen);
  assert.equal(frozen.length,2);assert.equal(frozen[0].id,frozen[1].id);
  assert.notEqual(frozen[0].uid,frozen[1].uid);again(s,p);
  assert.ok(frozen.every(u=>p.shop.includes(u)));
}
{
  const [s,p]=load('双倍速');for(let i=0;i<2;i++)BG.give(s,p,'BG25_001');
  assert.ok(p.hand[0].golden);assert.ok(play(s,p,p.hand[0]));assert.equal(p.hand[0].id,'BG28_810');
}
{
  const [s,p]=load('要发财了！');const u=BG.summon(s,p,'BG25_001');
  assert.ok(use(s,p,u));assert.ok(u.golden);assert.equal(p.hand.length,0);
  again(s,p);assert.ok(!use(s,p,BG.summon(s,p,'BG20_100')));
}
{
  const [s,p]=load('黑暗仪式');assert.ok(use(s,p));assert.equal(p.hand.length,2);
  const [a,b]=p.hand;a.id='BG25_001';assert.ok(play(s,p,a));assert.equal(p.count.discard,1);assert.ok(!p.hand.includes(b));
}
{
  const [s,p]=load('奇诡尖啸');const u=BG.summon(s,p,'BG20_100');
  assert.ok(!use(s,p,u));s.turn=3;assert.ok(use(s,p,u));assert.equal(p.hand.length,2);
}
{
  const [s,p]=load('升空');assert.equal(p.board[0].atk,2);
  const upgrade=p.shop.find(v=>!BG.min(v)&&v.id.startsWith('BG31_HERO_801pt'));
  assert.equal(BG.price(s,p,'buy',upgrade),1);assert.ok(buy(s,p,upgrade));
  assert.ok(play(s,p,upgrade));BG.cast(s,p,'BG31_HERO_801pta2');assert.ok(p.board[0].atk>=10);
}
{
  const [s,p]=load('孵化池');resolve(s,p);const v=p.board[0];BG.buff(v,5,5);p.gold=10;
  assert.ok(use(s,p));assert.ok(BGPowers.has(p,'进化腔'));assert.ok(!use(s,p));
  again(s,p);resolve(s,p);assert.equal(p.board[0].atk,7);
}
{
  const [s,p]=load('悬案疑云');resolve(s,p);
  const q=p.heroData.quest;
  p.count.spell=60;p.heroData.deaths=p.heroData.spent=p.heroData.bought=p.heroData.attacks=p.heroData.kills=60;
  const v=BG.summon(s,p,'BG25_001');BG.buff(v,50,50);
  for(let i=0;i<12;i++){BG.trigger(s,p,'gain',{u:v});BG.trigger(s,p,'summon',{u:v})}
  assert.ok(q.done);assert.ok(BGPowers.info(s,p).desc.includes('已完成'));
}
for(const [power,n] of [['藏品增生',8],['神奇宝藏',5]]){
  const [s,p]=load(power);s.turn=n;BG.round(s);assert.equal(p.choices[0].mode,'h:trinket');
  const id=p.choices[0].ids[0],cost=BG.card(id).cost;
  resolve(s,p);assert.ok(p.heroData.trinkets.includes(id));assert.equal(p.round.spent,cost);
}
for(const c of heroes.filter(c=>!c.use.includes('主动'))){
  const [s,p]=load(c,381);
  for(let i=1;i<=12;i++){
    resolve(s,p);if(i===1)BG.summon(s,p,'BG20_100');
    p.heroData.attacks=i*2;p.heroData.dmg=i*20;p.heroData.deaths=i;assertValid(s,p);
    again(s,p);
  }
}
let ornaments=0;
function trinketBench(){
  const [s,p]=load('圣光恩泽');
  p.gold=60;p.tier=6;p.god=BG.unit(s,BG.all.find(c=>c.category==='畸变怪神明').id);
  for(const id of ['BG20_100','BG25_001','BG26_146','BG_CFM_315'])BG.summon(s,p,id);
  return [s,p];
}
for(const kind of ['小型饰品','大型饰品']){
  const ids=BGPowers.trinketOptions(...trinketBench(),kind);assert.ok(ids.length>=65);
  for(const id of ids){
    const [s,p]=trinketBench();
    try {
      BG.choice(s,p,[id],kind,'h:trinket');resolve(s,p);
      for(const v of [...p.hand])if(v.data.crafted){
        const t=BG.target(s,p,v);
        if(!t||t.length){assert.ok(play(s,p,v,t?.[0]));resolve(s,p)}
      }
      BG.refresh(s,p);resolve(s,p);
      if(p.shop.length)buy(s,p,p.shop[0]);resolve(s,p);
      BG.cast(s,p,'BG28_810');BG.cast(s,p,'BG28_897',p.board[0]);resolve(s,p);
      BG.trigger(s,p,'play',{u:p.board[0]});resolve(s,p);
      BG.trigger(s,p,'cry',{u:p.board[0]});resolve(s,p);
      p.heroData.lastDead=Array(12).fill('BG25_001');
      for(let i=0;i<3;i++){again(s,p);resolve(s,p);assertValid(s,p)}
      ornaments++;
    }catch(e){throw new Error(id+' '+BG.card(id).name,{cause:e})}
  }
}
console.log('饰品入手、法术及多轮状态检查通过 '+ornaments+' 张');
console.log('单人英雄 '+heroes.length+'，主动技能 '+active+'，开局、锁牌、价格、触发、装备及多轮状态检查通过');

// 穷举可出现的任务与奖励。逐项使用真实选择和触发入口，校验解锁、一次性效果和跨回合计数。
const goals=new Map(), rewards=new Map();
for(let seed=1;seed<=240;seed++){
  const [s,p]=load('悬案疑云',seed*8111);
  const ch=p.choices[0];
  for(const candidate of Object.values(ch.data.quests)){
    goals.set(candidate.id,candidate);rewards.set(candidate.reward,candidate);
    assert.ok(BG.card(candidate.reward));assert.ok(ch.data.labels[candidate.id].includes(BG.card(candidate.reward).name));
  }
}
assert.equal(goals.size,10);assert.equal(rewards.size,32);
for(const q of rewards.values()){
  const [s,p]=trinketBench();p.heroData.quest={...q,done:false,progress:0};
  const job=p.heroData.quest;
  job.id=[...goals.keys()].find(t=>BG.card(t).name==='追查钱财');job.goal=7;
  BG.spend(s,p,6);assert.ok(!job.done);
  BG.spend(s,p,1);assert.ok(job.done);resolve(s,p);
  BG.cast(s,p,'BG28_810');resolve(s,p);
  BG.give(s,p,'BG25_001');assertValid(s,p);
  again(s,p);resolve(s,p);assertValid(s,p);
}
{
  const [s,p]=trinketBench();
  const id=n=>BG.all.find(c=>c.category==='小型饰品'&&c.name===n).id;
  const select=n=>{BG.choice(s,p,[id(n)],n,'h:trinket');resolve(s,p)};
  select('战鼓');
  BG.cry(s,p,p.board[0]);assert.equal(p.hand.length,6);
  BG.cry(s,p,p.board[0]);assert.equal(p.hand.length,8);
  select('野猪之神标签');const v=p.board[0],a=v.atk,h=v.hp;BG.gem(s,p,v);
  assert.deepEqual([v.atk-a,v.hp-h],[3,2]);
}
{
  const [s,p]=trinketBench(), t=p.board[0];
  BG.cast(s,p,'BG24_Reward_719t',t);assert.ok(t.golden);
  BG.buff(t,1,2);again(s,p);
  assert.ok(!t.golden);assert.equal(t.atk,BG.card(t).atk+1);assert.equal(t.hp,BG.card(t).health+2);
}
console.log('任务候选 '+goals.size+'、奖励 '+rewards.size+'、战鼓与宝石增益、临时变金恢复通过');
