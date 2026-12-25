'use strict';
// Run from any working directory with node path/to/test-core.cjs.
// Expectations follow img3/UI/01, especially chapters 04, 07–15 and 22.
const assert = require('node:assert/strict');
for (const name of ['core','recruit','powers','spells','fight','bots']) require('./'+name+'.js');

const clone = s => JSON.parse(JSON.stringify(s));
const ids = a => a.map(v=>v.id);
const uids = a => a.map(v=>v.uid);
const action = (s,type,u,extras={}) => BG.action(s,s.players[0],{type,uid:u?.uid,...extras});
const slot = (s,label) => s.players[0][label];
const reward = 'TB_BaconShop_Triples_01';
const rider = 'BG25_001'; // 嘲讽、复生，无招募阶段经济效果
const coin = 'BG28_810', banana = 'BG28_897';
const scenarios = [];
function test(name,run){scenarios.push({name,run});}

// Select a hero with a voluntary power. Put it in a user-facing slot if the
// current seed or a catalogue update placed it elsewhere in the offers.
function game(seed=2){
 const s=BG.start(seed), id='TB_BaconShop_HERO_41';
 const src=s.offers.includes(id)?s.offers:s.reserve, i=src.indexOf(id);
 assert.ok(i>=0);
 [s.offers[1],src[i]]=[src[i],s.offers[1]];
 assert.ok(BG.select(s,id));
 return s;
}
function next(s){
 assert.ok(BG.combat(s));assert.equal(s.phase,'combat');
 assert.ok(BG.advance(s));assert.equal(s.phase,'recruit');
}
function grant(s,id){const u=BG.give(s,s.players[0],id);assert.ok(u,id);return u;}
function place(s,id){const u=BG.summon(s,s.players[0],id);assert.ok(u,id);return u;}
// Real shop copies are removed from the shared pool before a purchase.
function offer(s,id){
 const u=BG.unit(s,id);
 if(BG.min(u)){assert.ok(s.stock[id]>0,id);s.stock[id]--;u.copies=1;}
 slot(s,'shop').push(u);return u;
}
function clearShop(s){
 const p=s.players[0];for(const u of p.shop)BG.release(s,u);p.shop=[];
}
function stats(u){return [u.atk,u.hp,u.maxHp];}
function warpRound(s,n){s.turn=n;BG.round(s);return s.players[0].warp;}

test('英雄候选、重掷栏位和未选英雄隔离',()=>{
 const s=BG.start(427), initial=s.offers.slice(), pool=s.reserve.slice();
 assert.equal(s.duo,false);assert.equal(s.phase,'hero');
 assert.equal(new Set(s.tribes).size,5);assert.equal(new Set(s.offers).size,16);
 assert.equal(BG.select(s,s.offers[2]),false);
 for(const index of [-1,2,11])assert.equal(BG.reroll(s,index),false);
 assert.ok(BG.reroll(s,1));assert.equal(s.offers[0],initial[0]);assert.ok(pool.includes(s.offers[1]));
 assert.deepEqual(s.offers.slice(2),initial.slice(2));
 assert.equal(BG.reroll(s,1),false);assert.ok(BG.reroll(s,0));
 assert.ok(pool.includes(s.offers[0]));assert.equal(new Set([...initial,...s.offers.slice(0,2)]).size,18);
 assert.equal(BG.select(s,initial[0]),false);
 const hero=s.offers[0];assert.ok(BG.select(s,hero));assert.equal(s.players[0].hero,hero);
 assert.equal(BG.reroll(s,0),false);assert.equal(BG.select(s,hero),false);
 assert.equal(new Set(s.players.map(p=>p.hero)).size,8);
 assert.deepEqual(s.pairs.flat().sort(),[0,1,2,3,4,5,6,7]);
 for(const [i,j] of s.pairs){assert.equal(s.players[i].nextEnemy,j);assert.equal(s.players[j].nextEnemy,i);}
});

test('三枚开局、购买入手、出牌占位、出售和刷新',()=>{
 const s=game(),p=s.players[0];
 assert.deepEqual([p.tier,p.gold,p.maxGold,p.upgrade],[1,3,3,5]);
 assert.equal(p.shop.filter(BG.min).length,3);assert.equal(p.shop.filter(BG.tavern).length,1);
 assert.ok(p.shop.every(u=>BG.card(u).tier===1));
 const x=p.shop.find(u=>BG.min(u)&&BG.price(s,p,'buy',u)===3);
 const stock=s.stock[x.id];
 assert.ok(action(s,'buy',x));assert.deepEqual([p.gold,p.hand.length,p.board.length],[0,1,0]);
 assert.equal(p.hand[0].uid,x.uid);assert.equal(s.stock[x.id],stock);
 assert.equal(action(s,'buy',x),false);assert.equal(action(s,'refresh'),false);
 assert.equal(action(s,'sell',x),false);
 assert.ok(action(s,'play',x));assert.deepEqual([p.hand.length,p.board.length],[0,1]);
 assert.equal(action(s,'play',x),false);
 assert.ok(action(s,'sell',x));assert.equal(p.gold,1);assert.equal(s.stock[x.id],stock+1);
 assert.equal(action(s,'sell',x),false);assert.ok(action(s,'refresh'));assert.equal(p.gold,0);
 assert.deepEqual([p.round.buy,p.round.play,p.round.sell,p.round.refresh,p.round.spent],[1,1,1,1,4]);
});

test('自然铸币只补当轮额度，升级费用逐轮递减',()=>{
 const s=game(),p=s.players[0];
 for(let n=1;n<=10;n++){
  assert.equal(s.turn,n);assert.equal(p.gold,Math.min(10,n+2));
  assert.equal(p.maxGold,p.gold);assert.equal(p.upgrade,Math.max(0,6-n));
  if(p.warp)assert.ok(action(s,'leave'));
  if(n<10)next(s);
 }
});

test('升级不更换原货架，六级禁止继续升级',()=>{
 const s=game(),p=s.players[0],before=uids(p.shop);
 assert.equal(action(s,'upgrade'),false);assert.equal(p.tier,1);
 p.gold=100;
 for(let tier=2;tier<=6;tier++){
  const cost=BG.price(s,p,'upgrade'),gold=p.gold;
  assert.ok(action(s,'upgrade'));assert.equal(p.tier,tier);assert.equal(p.gold,gold-cost);
  assert.deepEqual(uids(p.shop),before);
 }
 const gold=p.gold;assert.equal(action(s,'upgrade'),false);assert.equal(p.gold,gold);
});

test('冻结保留剩余商品并填空缺，不继承未用金币',()=>{
 const s=game(),p=s.players[0];
 assert.ok(action(s,'buy',p.shop.find(BG.min)));
 const old=uids(p.shop),hand=uids(p.hand);
 assert.ok(action(s,'freeze'));assert.equal(p.frozen,true);assert.equal(p.gold,0);
 next(s);assert.equal(p.frozen,false);assert.equal(p.gold,4);
 assert.equal(p.shop.length,4);assert.deepEqual(uids(p.hand),hand);
 assert.ok(old.every(uid=>p.shop.some(x=>x.uid===uid)));
 const thawed=uids(p.shop);next(s);assert.ok(p.shop.every(u=>!thawed.includes(u.uid)));
});

test('再次点击解冻，手动刷新丢弃冻结货架',()=>{
 const s=game(),p=s.players[0],first=uids(p.shop);
 assert.ok(action(s,'freeze'));assert.ok(action(s,'freeze'));assert.equal(p.frozen,false);
 next(s);assert.ok(p.shop.every(v=>!first.includes(v.uid)));
 const old=uids(p.shop);assert.ok(action(s,'freeze'));assert.ok(action(s,'refresh'));
 assert.equal(p.gold,3);assert.equal(p.frozen,false);assert.ok(p.shop.every(v=>!old.includes(v.uid)));
});

test('库存不足的随从不可刷新，换货和出售不凭空增减份数',()=>{
 const s=game(),p=s.players[0];clearShop(s);
 const before={...s.stock};for(const id in s.stock)s.stock[id]=0;
 s.stock[rider]=2;BG.refresh(s,p);assert.deepEqual(ids(p.shop.filter(BG.min)),[rider,rider]);
 assert.equal(s.stock[rider],0);assert.ok(!BG.pool(s,p).includes(rider));
 const x=p.shop.find(BG.min);assert.ok(action(s,'buy',x));assert.ok(action(s,'play',x));
 assert.ok(action(s,'sell',x));assert.equal(s.stock[rider],1);
 clearShop(s);assert.equal(s.stock[rider],2);assert.ok(before[rider]>=2);
});

test('手牌和战队满位拒绝普通买入或打出，换位不重放战吼',()=>{
 const s=game(),p=s.players[0];const chosen=p.shop.find(BG.min);
 for(let j=0;j<10;j++)grant(s,coin);
 assert.equal(BG.give(s,p,coin),null);assert.equal(action(s,'buy',chosen),false);
 assert.ok(p.shop.includes(chosen));assert.equal(p.gold,3);assert.equal(p.hand.length,10);
 p.hand=[];const source=grant(s,'BG20_100');assert.ok(action(s,'play',source));
 assert.equal(p.hand.length,2);const n=p.count.cry;
 for(const id of [rider,'BG20_101','BG31_149','BG35_814','BG26_146','BG28_300'])place(s,id);
 const last=grant(s,'BG20_100');assert.equal(action(s,'play',last),false);assert.ok(p.hand.includes(last));
 assert.ok(action(s,'move',source,{pos:6}));assert.equal(p.board.at(-1).uid,source.uid);
 assert.equal(p.count.cry,n);assert.equal(p.board.length,7);assert.equal(p.hand.length,3);assert.equal(p.gold,3);
});

test('三级合成、四级打出、五级使用，发现等级锁定在打出时',()=>{
 const s=game(),p=s.players[0];clearShop(s);
 p.tier=3;p.upgrade=8;p.gold=40;
 const initial=s.stock[rider];
 const a=offer(s,rider),b=offer(s,rider),c=offer(s,rider);
 BG.buff(a,2,3);BG.buff(b,1,1);
 assert.ok(action(s,'buy',a));assert.ok(action(s,'play',a));assert.ok(action(s,'buy',b));
 assert.equal(p.count.triple||0,0);assert.equal(p.board.length,1);assert.equal(p.hand.length,1);
 assert.ok(action(s,'buy',c));assert.equal(p.count.triple,1);
 assert.equal(p.board.length,0);assert.equal(p.hand.length,1);
 const g=p.hand[0],card=BG.card(g);assert.ok(g.golden);assert.equal(card.base,rider);
 assert.deepEqual(stats(g),[card.atk+3,card.health+4,card.health+4]);
 assert.equal(g.copies,3);assert.equal(s.stock[rider],initial-3);
 assert.ok(action(s,'upgrade'));assert.equal(p.tier,4);assert.ok(action(s,'play',g));
 const prize=p.hand[0];assert.equal(prize.id,reward);assert.equal(prize.data.tier,5);
 assert.ok(action(s,'upgrade'));assert.equal(p.tier,5);
 assert.ok(action(s,'play',prize));assert.equal(p.choices.length,1);
 const options=p.choices[0].ids;assert.equal(new Set(options).size,3);
 assert.ok(options.every(id=>BG.card(id).tier===5));
 const id=options[0],n=s.stock[id];assert.ok(action(s,'choose',null,{id}));
 assert.equal(p.hand[0].id,id);assert.equal(s.stock[id],n-1);
 assert.ok(action(s,'sell',g));assert.equal(s.stock[rider],initial);
});

test('六级三连不越级，原地变金无额外奖励',()=>{
 const s=game(),p=s.players[0];p.tier=6;
 const t=place(s,'BG35_814');BG.golden(s,p,t);assert.ok(t.golden);assert.equal(p.hand.length,0);
 for(let i=0;i<3;i++)grant(s,rider);
 assert.ok(action(s,'play',p.hand[0]));assert.equal(p.hand[0].id,reward);assert.equal(p.hand[0].data.tier,6);
 assert.ok(action(s,'play',p.hand[0]));assert.ok(p.choices[0].ids.every(id=>BG.card(id).tier===6));
});

test('特殊同名主题不混合，惊喜元素与两张元素可三连',()=>{
 const s=game(),p=s.players[0];
 grant(s,'BG_CFM_315');grant(s,'BG_CFM_315');grant(s,'BG34_Giant_009');
 assert.equal(p.hand.length,3);assert.ok(!p.hand.some(u=>u.golden));
 grant(s,'BGS_119');grant(s,'BGS_119');grant(s,'BG26_175');
 assert.equal(p.hand.length,4);assert.ok(p.hand.some(u=>u.golden&&BG.base(u)==='BGS_119'));
});

test('酒馆法术依标价购买，不三连、不出售，错误目标不消耗',()=>{
 const s=game(),p=s.players[0];clearShop(s);
 const spell=offer(s,banana),t=place(s,rider),a=stats(t);
 assert.ok(action(s,'buy',spell));assert.equal(p.gold,3-BG.card(spell).cost);
 assert.equal(p.count.spell,0);grant(s,banana);grant(s,banana);assert.equal(p.hand.length,3);
 assert.ok(p.hand.every(u=>u.id===banana&&!u.golden));assert.equal(action(s,'sell',spell),false);
 assert.equal(action(s,'play',spell),false);assert.equal(action(s,'play',spell,{target:p.hand[1].uid}),false);
 assert.equal(p.hand.length,3);assert.equal(p.count.spell,0);
 assert.ok(action(s,'play',spell,{target:t.uid}));assert.deepEqual(stats(t),a.map(n=>n+2));
 assert.deepEqual([p.count.spell,p.count.tavern,p.gold,p.hand.length],[1,1,2,2]);
});

test('发现待选项跨存档恢复，拒绝伪造候选和抢先操作',()=>{
 const s=game(),p=s.players[0],u=grant(s,'BG33_101');
 assert.ok(action(s,'play',u));const ids=p.choices[0].ids;
 assert.equal(new Set(ids).size,3);assert.ok(ids.every(k=>BG.card(k).tier===1));
 const saved=clone(s);assert.equal(action(saved,'choose',null,{id:'BG_LOE_077'}),false);
 assert.equal(action(saved,'refresh'),false);assert.deepEqual(saved,clone(s));
 for(const state of [s,saved]){
  assert.ok(action(state,'choose',null,{id:ids[1]}));assert.equal(slot(state,'hand')[0].id,ids[1]);
  assert.ok(action(state,'refresh'));
 }
 assert.deepEqual(clone(s),clone(saved));
});
test('第六和第九轮各五个选项、两枚标记，离开不结转',()=>{
 const s=game(),p=s.players[0];
 for(let turn=1;turn<=10;turn++){
  assert.equal(s.turn,turn);
  if([6,9].includes(turn)){
   const w=p.warp;
   assert.equal(w.title,turn===6?'小型时空扭曲':'大型时空扭曲');
   assert.equal(w.marks,2);assert.equal(w.items.length,5);assert.equal(new Set(ids(w.items)).size,5);
   assert.ok(w.items.every(u=>BG.card(u).category===w.title&&[1,2].includes(BG.card(u).cost)));
   const old=uids(p.shop),gold=p.gold;
   assert.ok(action(s,'leave'));assert.equal(p.warp,null);
   assert.equal(p.gold,gold);assert.deepEqual(uids(p.shop),old);
  }else assert.ok(!p.warp);
  if(turn<10)next(s);
 }
});

test('扭曲购物禁止常规动作，未花完标记可续购，满手临时扩容',()=>{
 const s=game(),p=s.players[0];const t=place(s,rider);
 for(let n=0;n<10;n++)grant(s,coin);
 const w=warpRound(s,6),old=clone(s);
 for(const [type,u] of [['buy',p.shop[0]],['play',p.hand[0]],['sell',t],['freeze'],['refresh'],['upgrade'],['power']]){
  assert.equal(action(s,type,u,{target:t.uid}),false,type);
 }
 assert.deepEqual(clone(s),old);
 // Fixed merchandise separates spending limits from the random offer rolls.
 const [a,b]=['BG34_Giant_001','BG34_Giant_007'].map(id=>BG.unit(s,id));
 const two=BG.unit(s,BG.all.find(c=>c.category===w.title&&c.cost===2&&BG.min(c)).id);
 w.items=[a,b,two];const money=p.gold;
 assert.ok(action(s,'warp',a));assert.equal(w.marks,1);assert.equal(p.hand.length,11);
 assert.equal(action(s,'warp',a),false);assert.equal(action(s,'warp',two),false);
 assert.equal(w.marks,1);assert.equal(p.gold,money);assert.ok(w.items.includes(two));
 const restored=clone(s);
 for(const state of [s,restored]){
  assert.ok(action(state,'warp',b));const q=state.players[0];
  assert.equal(q.warp,null);assert.equal(q.gold,money);assert.equal(q.hand.length,12);
  assert.equal(q.count.buy,0);assert.equal(q.count.spent,0);
  assert.ok(action(state,'play',a));assert.equal(q.hand.length,11);
 }
 assert.deepEqual(clone(s),clone(restored));
});

test('两枚标记一次花完自动离开，普通金币不变',()=>{
 const s=game(),p=s.players[0],w=warpRound(s,9),money=p.gold;
 const id=BG.all.find(c=>c.category===w.title&&c.cost===2&&BG.min(c)).id;
 const u=BG.unit(s,id);w.items=[u];assert.ok(action(s,'warp',u));
 assert.equal(p.warp,null);assert.equal(p.gold,money);assert.deepEqual(ids(p.hand),[id]);
 assert.equal(action(s,'warp',u),false);
});

test('额外铸币只加指定回合，临时增益和关键字不跨战斗',()=>{
 const s=game(),p=s.players[0],u=place(s,rider),initial=stats(u);
 BG.tempBuff(u,2,3);BG.temp(u,'shield');assert.ok(u.shield);
 p.flags.nextGold=2;next(s);assert.equal(p.gold,6);assert.equal(u.shield,false);
 assert.ok(u.taunt&&u.reborn);assert.deepEqual(stats(u),initial);
 next(s);assert.equal(p.gold,5);
});

function arena(turn,alive){
 const s=game();s.turn=turn;
 // No random hero powers, items or shops modify this fixed combat.
 for(const p of s.players){
  p.power='TB_BaconShop_HP_046';p.heroData={};p.flags={};p.hand=[];p.choices=[];p.board=[];p.warp=null;
  p.out=p.i>=alive;p.hp=30;p.armor=2;p.nextEnemy=p.i^1;
 }
 s.dead=s.players.filter(p=>p.out).map(p=>p.i);
 s.pairs=[[0,1],[2,3],[4,5],[6,7]].slice(0,Math.ceil(alive/2));
 const q=s.players[1];q.tier=6;q.board=['BG_LOE_077','BG26_ICC_901','BG25_354'].map(id=>BG.unit(s,id));
 return s;
}
test('五名及以上的分段伤害上限，前四取消上限，护甲优先',()=>{
 for(const [turn,n,cap] of [[1,8,5],[3,5,5],[4,6,10],[7,8,10],[8,5,15],[12,8,15],[3,4,Infinity],[9,2,Infinity]]){
  const s=arena(turn,n),p=s.players[0],expected=Math.min(cap,21);
  assert.equal(BG.cap(s),cap);assert.ok(BG.combat(s));
  assert.equal(s.replay.winner,1);assert.equal(s.replay.damage,expected);
  assert.equal(p.armor,0);assert.equal(p.hp,32-expected);assert.equal(p.last,-expected);
  assert.equal(s.players[1].last,expected);assert.equal(s.players[1].hp,30);
 }
});

test('平局不扣血，主动损失生命不受战斗伤害上限影响',()=>{
 const s=arena(1,8),p=s.players[0];s.players[1].board=[];
 assert.equal(BG.hurt(s,p,9),9);assert.equal(p.hp,23);assert.equal(p.armor,0);
 assert.ok(BG.combat(s));assert.equal(s.replay.winner,-1);assert.equal(s.replay.damage,0);
 assert.equal(p.hp,23);assert.equal(p.last,0);assert.equal(action(s,'freeze'),false);
});

test('最后两人决胜，战斗回放和名次跨存档保持一致',()=>{
 const s=arena(12,2);s.players[0].hp=1;
 assert.ok(BG.combat(s));assert.ok(s.replay.frames.length);
 const restored=clone(s);
 for(const state of [s,restored]){
  assert.equal(state.players[0].rank,2);assert.equal(state.players[1].rank,1);
  assert.ok(state.players[0].out);assert.ok(BG.advance(state));assert.equal(state.phase,'result');
  assert.equal(BG.advance(state),false);assert.equal(BG.combat(state),false);assert.equal(action(state,'refresh'),false);
 }
 assert.deepEqual(clone(s),clone(restored));
});

test('单人图鉴、英雄候选、商店、发现和召唤均隔离双打专属牌',()=>{
 const allIds=new Set(BG.all.map(c=>c.id));
 const blocked=Object.values(BG.cards).filter(c=>c.mode==='仅双打'||c.id.startsWith('BGDUO')||BG.card(c.base)?.mode==='仅双打');
 assert.ok(blocked.length>0);
 for(const c of blocked)assert.equal(allIds.has(c.id),false,c.id);
 const s=game(),p=s.players[0];
 for(const c of blocked){
  assert.equal(BG.give(s,p,c.id),null,c.id);
  assert.equal(BG.summon(s,p,c.id),null,c.id);
 }
 BG.choice(s,p,[blocked[0].id,rider]);assert.deepEqual(p.choices[0].ids,[rider]);
 assert.equal(action(s,'choose',null,{id:blocked[0].id}),false);
 assert.equal(action(s,'pass',p.shop[0]),false);
 for(let seed=10;seed<55;seed++){
  const state=BG.start(seed*913);
  assert.ok([...state.offers,...state.reserve,...Object.keys(state.stock)].every(id=>allIds.has(id)));
  BG.select(state,state.offers[0]);
  for(const player of state.players){
   assert.equal(BG.mate(state,player),null);
   for(const id of [...ids(player.shop),...BG.pool(state,player,7),...BG.pool(state,player,6,'酒馆法术')]){
    const c=BG.card(id);assert.ok(allIds.has(id));
    assert.ok(!c.subsets?.length||c.subsets.some(r=>state.tribes.includes(r)),id);
   }
  }
  for(const large of [false,true]){
   const q=state.players[0];BG.warp(state,q,large);
   assert.ok(q.warp.items.every(v=>allIds.has(v.id)));
  }
 }
});

test('招募与战斗存档可重放相同的完整下一轮',()=>{
 const s=game(),p=s.players[0];assert.ok(action(s,'freeze'));assert.ok(p.frozen);
 const saved=clone(s);
 for(const state of [s,saved]){
  assert.ok(BG.combat(state));assert.equal(state.phase,'combat');
  assert.ok(BG.advance(state));assert.ok(action(state,'refresh'));
 }
 assert.deepEqual(clone(s),clone(saved));
});

test('小型时空扭曲的全部第二技能均在购买时生效',()=>{
 const skills=BG.all.filter(c=>c.category==='小型时空扭曲'&&c.id.includes('_HeroPowerSpell_'));
 assert.equal(skills.length,14);
 for(const c of skills){
  const s=game(),p=s.players[0],u=BG.unit(s,c.id),gold=p.gold;
  p.warp={marks:c.cost,items:[u]};
  assert.ok(action(s,'warp',u));
  assert.equal(p.flags.extraPower,c.related[0],c.id);
  assert.equal(p.gold,gold);
  assert.ok(!p.hand.includes(u));
 }
});
test('单人图鉴及所有衍生选择排除双打内容',()=>{
 for(const c of BG.all){
  assert.ok(!c.id.startsWith('BGDUO')&&!/双打|队友/.test(c.text),c.name)
 }
});
let failed=0;
for(const {name,run} of scenarios){
 try{run();}catch(error){failed++;console.error(name,error.stack);}
}
console.log('单人核心规则通过 '+(scenarios.length-failed)+' / '+scenarios.length);
if(failed)process.exitCode=1;
