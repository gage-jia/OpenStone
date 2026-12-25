// node test-bots.cjs   (optionally append a path to an earlier bots.js and a seed count)
'use strict';
const assert=require('node:assert/strict');
for(const name of ['core','recruit','powers','spells','fight','bots'])require('./'+name+'.js');
const current=BGBots;
let tests=0;
function test(name,fn){fn();tests++;console.log('ok',name)}
function game(gold=0,board=[],shop=[],hand=[]){
 const s=BG.start(54);BG.select(s,s.offers[0]);
 // Seed 54 has dragons, pirates, undead, elementals and demons.
 const p=s.players[1];
 const units=ids=>ids.map(id=>BG.unit(s,id));
 Object.assign(p,{power:'TB_BaconShop_HP_010',used:true,flags:{},heroData:{},choices:[],warp:null,
  tier:6,free:0,gold,board:units(board),shop:units(shop),hand:units(hand),hp:30,armor:0});
 const actions=[];
 function run(){
  const act=BG.action;
  BG.action=(state,owner,a)=>{
   assert.equal(owner,p);
   const ok=act(state,owner,a);if(ok)actions.push(a);
   assert.ok(owner.gold>=0&&owner.board.length<=7);
   return ok
  };
  try{current.recruit(s,p)}finally{BG.action=act}
  return actions
 }
 return {s,p,run}
}
const full=['BG28_300','BG37_031','BG26_963','BG31_815','BG25_001','BG29_300','BG26_817'];
test('先留出买怪费用，避免英雄技能挤掉前期场面',()=>{
 const {p,run}=game(3,['BG25_001'],['BG31_815']);
 p.used=false;
 const moves=run();
 assert.equal(moves[0].type,'buy');
 assert.equal(p.board.length,2);
 assert.equal(p.gold,0);
});
test('缺一枚铸币时出售其他随从，保住对子并完成三连',()=>{
 const {p,run}=game(2,['BG28_300','BG28_300','BG37_031','BG31_815'],['BG28_300']);
 const ids=p.board.slice(0,2).map(u=>u.uid);
 const moves=run();
 assert.equal(moves[0].type,'sell');
 assert.ok(!ids.includes(moves[0].uid));
 assert.equal(moves[1].type,'buy');
 assert.equal(p.count.triple,1);
 assert.ok(p.board.some(u=>u.golden&&BG.base(u)==='BG28_300'))
});
test('识别双倍速、惊喜元素与上锁的随从',()=>{
 const {p,s}=game(0,['BG31_815'],['BG31_815'],['BG26_175']);
 const target=p.shop[0];
 assert.ok(current.plan(s,p).triple(target));
 p.hand[0].data.unlock=s.turn+1;
 assert.equal(current.plan(s,p).triple(target),false);
 p.power='BG34_HERO_002p';
 assert.ok(current.plan(s,p).triple(target))
});
test('满场磁力不卖怪',()=>{
 const {p,run}=game(3,['BG26_146',...full.slice(1)],['BG_BOT_911']);
 const mech=p.board[0];
 assert.ok(!run().some(a=>a.type==='sell'));
 assert.ok(mech.shield&&mech.taunt);
 assert.equal(p.board.length,7)
});
test('同费用优先选择匹配阵容的持续成长随从',()=>{
 const {p,s}=game(3,['BG31_815','BG26_175','BG31_818'],['BG24_003','BG37_883']);
 const plan=current.plan(s,p);
 assert.ok(plan.score(p.shop[1])>plan.score(p.shop[0]));
 assert.equal(plan.matches(p.board[0]),0)
});
test('满场拿群体战吼，替换最弱一格并保留核心',()=>{
 const {p,run}=game(3,full,['BG31_148','BG29_300']);
 const carry=p.board.at(-1);BG.buff(carry,35);
 const attack=carry.atk;
 run();
 assert.ok(p.board.includes(carry)&&carry.atk>attack);
 assert.ok(p.board.some(x=>x.id==='BG31_148'))
});
test('为有顺劈的随从加圣盾，已有圣盾的目标不重复消耗',()=>{
 const {p,run}=game(4,['BG25_001','BG26_817','BGS_119'],['BG28_507']);
 const carry=p.board[1];BG.buff(carry,21);BG.buff(p.board[2],70);
 run();assert.ok(carry.shield)
});
test('拒绝无合法目标的吞食与无收益的护甲重设',()=>{
 const {p,run}=game(3,['BG25_001'],['BG36_880','BG28_500','BG31_815']);
 p.armor=8;
 const target=p.shop[2];
 run();assert.ok(p.board.includes(target));assert.equal(p.armor,8)
});
test('低血量拒绝扣血换钱、伤害刷新与过度升级',()=>{
 const {p,run}=game(1,['BG26_524'],['BG28_571','BG28_897']);
 p.hp=3;p.tier=5;p.upgrade=1;
 run();
 assert.equal(p.hp,3);assert.equal(p.tier,5);assert.equal(p.round.refresh,0);
 assert.equal(p.round.spell,1)
});
test('回溯伤害的阵容可利用换钱法术',()=>{
 const {p,run}=game(0,['BG26_174'],['BG28_571','BG28_897']);
 run();assert.equal(p.hp,30);assert.equal(p.round.spell,2)
});
test('灵魂互换在同一阶段完成两个目标',()=>{
 const {p,run}=game(0,['BG26_817','BG31_815']);
 p.used=false;p.power='BG20_HERO_201p';
 const actions=run();
 assert.equal(actions.filter(x=>x.type==='power').length,2);
 assert.equal(p.round.soul,undefined);
 assert.ok(p.board.every(x=>x.atk===6))
});
test('顺劈先攻、嘲讽靠边，亡语吸收溅射',()=>{
 const {p,run}=game(0,['BG37_031','BG29_300','BG28_300','BG26_817']);
 BG.buff(p.board[3],15);run();
 assert.deepEqual(p.board.map(x=>x.id),['BG26_817','BG37_031','BG28_300','BG29_300'])
});
test('待处理的强化抉择优先选己方随从，不给酒馆加属性',()=>{
 const {s,p,run}=game(0,['BG26_817'],['BG37_031']);
 BG.choice(s,p,['BG31_886t','BG31_886t2'],'抉择','s:option',{a:0,h:0});
 const target=p.board[0];
 run();assert.equal(target.atk,15);assert.equal(target.hp,14);assert.equal(p.choices.length,0)
});
test('评估不改状态，隐藏手牌和酒馆不影响决策',()=>{
 const {p,s,run}=game(3,['BG25_001'],['BG31_815','BG31_148']);
 const before=JSON.stringify(s);
 const plan=current.plan(s,p);
 for(const u of p.shop)plan.score(u);
 assert.equal(JSON.stringify(s),before);
 for(const q of s.players)if(q!==p)for(const k of ['shop','hand'])
  Object.defineProperty(q,k,{get(){throw Error('read private '+k)}});
 const first=run()[0];
 assert.equal(first.type,'buy')
});
console.log(tests,'bot scenarios passed');

// Four seats per policy. Replay each seed with the policies swapped across
// seats, finishing the lobby even when the user seat is eliminated early.
if(process.argv[2]){
 require(require('node:path').resolve(process.argv[2]));
 const previous=BGBots;globalThis.BGBots=current;
 const games=Number(process.argv[3]||50),start=Number(process.argv[4]||1);
 const results=[previous,current].map(()=>({seats:0,rank:0,top4:0,first:0}));
 for(let i=start;i<start+games;i++)for(let mirror=0;mirror<=1;mirror++){
  const s=BG.start(i*15543);BG.select(s,s.offers[0]);
  const side=p=>(p.i%2)^mirror;
  while(BG.alive(s).length>1&&s.turn<=45){
   for(const p of BG.sample(s,BG.alive(s),8))(side(p)?current:previous).recruit(s,p);
   BG.combat(s,false);
   if(BG.alive(s).length>1){s.turn++;BG.round(s)}
  }
  for(const p of s.players){
   assert.ok(p.rank,'missing final rank at seed '+i);
   const r=results[side(p)];r.seats++;r.rank+=p.rank;
   if(p.rank<=4)r.top4++;if(p.rank===1)r.first++
  }
 }
 console.log({games:2*games,start});
 results.forEach((r,i)=>console.log(i?'current':'previous',{...r,mean:r.rank/r.seats,top4Rate:r.top4/r.seats}))
}
