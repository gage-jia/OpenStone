'use strict';
const assert=require('node:assert/strict');
require('./core.js');
require('./recruit.js');
const game=()=>{
 const s=BG.start(909);
 BG.select(s,s.offers[0]);
 const p=s.players[0];
 s.tribes=BG.tribes.slice();for(const c of BG.all)if(c.category==="随从")s.stock[c.id]??=15;
 p.tier=6;p.gold=99;p.hero='';p.power='';p.choices=[];p.board=[];p.shop=[];p.hand=[];
 p.god=BG.unit(s,'BGFYM_002t');
 p.god.atk=p.god.hp=p.god.maxHp=1;
 const unit=id=>BG.unit(s,id);
 const summon=id=>BG.summon(s,p,id);
 const give=id=>BG.give(s,p,id);
 const act=(type,u,t)=>BG.action(s,p,{type,uid:u?.uid,target:t?.uid});
 const play=(id,t)=>{const u=give(id);assert.ok(act('play',u,t),id);return u;};
 const pick=i=>BG.action(s,p,{type:'choose',id:p.choices[0].ids[i]});
 return {s,p,unit,summon,give,act,play,pick};
};
const stats=u=>[u.atk,u.hp];
const delta=(u,initial)=>stats(u).map((n,i)=>n-initial[i]);
let cases=0;
function test(name,fn){
 try{fn(game());cases++;}
 catch(e){console.error(name);throw e;}
}
test('打出与召唤分离，铜须只重复战吼',({p,summon,play})=>{
 summon('BG_LOE_077');summon('BG20_100');assert.equal(p.hand.length,0);
 play('BG20_100');assert.equal(p.hand.length,4);
 assert.ok(p.hand.every(x=>x.id==='BG20_GEM'));
});
test('雄斑虎的衍生物插在右边',({p,play})=>{
 play('BG_CFM_315');assert.deepEqual(p.board.map(x=>x.id),['BG_CFM_315','BG_CFM_315t']);
});
test('金色地卜师给四颗宝石，夺金健将没有三连奖励',({p,play})=>{
 play(BG.card('BG20_100').gold);assert.equal(p.hand.filter(t=>t.id==='BG20_GEM').length,4);
 p.hand=[];const v=play('BG32_236');assert.ok(v.golden);assert.equal(p.hand.length,0);
});
test('出售商贩，三连，自动机不重复获得光环',({s,p,play,act,give})=>{
 let x=play('BGS_115');assert.ok(act('sell',x));assert.equal(p.hand[0].id,'BGS_115t');
 const a=play('BG_TTN_401'),start=stats(a),b=play('BG_TTN_401');
 assert.deepEqual(delta(a,start),[4,2]);assert.deepEqual(stats(b),stats(a));
 BGRecruit.sync(s,p);BGRecruit.sync(s,p);assert.deepEqual(delta(a,start),[4,2]);
 give('BG_TTN_401');assert.equal(p.board.length,0);assert.ok(p.hand.some(u=>u.golden));
});
test('主动弃牌，成长软泥怪与神明强化，一回合只发动一次',({s,p,play,give,act})=>{
 const v=play('BG36_099'),start=stats(v);
 assert.ok(act('activate',v,give('BG36_305')));assert.deepEqual(delta(v,start),[2,1]);
 assert.deepEqual(stats(p.god),[5,4]);assert.equal(p.count.discard,1);
 const t=give('BG36_305');assert.equal(act('activate',v,t),false);
 s.turn++;assert.ok(act('activate',v,t));assert.deepEqual(delta(v,start),[5,3]);
});
test('无畏的食客抉择按选项结算',({s,p,play,pick})=>{
 play('BG30_123');assert.equal(p.choices[0].ids.length,2);assert.ok(pick(0));
 assert.deepEqual([p.flags.gemA,p.flags.gemH],[1,1]);play('BG30_123');pick(1);
 assert.equal(p.hand.length,4);const u=p.board[0],a=stats(u);BG.gem(s,p,u);assert.deepEqual(delta(u,a),[2,2]);
});
test('机变甲虫抉择延后应用，保存目标 uid',({s,p,play,summon})=>{
 const beast=summon('BG_CFM_315'),a=stats(beast);
 play('BG27_084',beast);assert.equal(beast.reborn,false);
 const state=JSON.parse(JSON.stringify(s)),q=state.players[0];
 assert.ok(BG.action(state,q,{type:'choose',id:q.choices[0].ids[0]}));
 assert.ok(q.board[0].reborn);assert.deepEqual(delta(q.board[0],a),[1,1]);
});
test('达卡莱，磁力不额外占位，叠加回合结束效果',({s,p,play,summon})=>{
 const bot=summon('BG_TTN_401');summon('BG26_ICC_901');const initial=stats(bot);
 const magnet=play('BG26_146',bot);
 assert.equal(p.board.length,2);assert.deepEqual(bot.data.magnets,['BG26_146']);
 BG.trigger(s,p,'end');assert.deepEqual(delta(bot,initial),[magnet.atk,magnet.hp+2]);
});
test('回溯招募伤害，战斗损失不会被回溯',({s,p,summon})=>{
 const u=summon('BG26_174'),old=stats(u),hp=p.hp+p.armor;
 BG.hurt(s,p,3);assert.equal(p.hp+p.armor,hp);assert.deepEqual(delta(u,old),[0,2]);
 BG.hurt(s,p,2,true);assert.equal(p.hp+p.armor,hp-2);
});
test('刷新费用先消耗免费次数，后消耗两次生命',({p,summon,act})=>{
 summon('BG26_524');p.free=1;const hp=p.hp+p.armor;
 assert.ok(act('refresh'));assert.equal(p.hp+p.armor,hp);
 assert.ok(act('refresh'));assert.ok(act('refresh'));assert.equal(p.hp+p.armor,hp-2);
 assert.ok(act('refresh'));assert.equal(p.gold,98);
});
test('装满七格只奖励一次',({s,p,summon})=>{
 const u=summon('BG37_400'),a=stats(u);
 for(const id of ['BG36_099','BG20_100','BG35_814','BGS_115','BG26_174','BG_TTN_401'])summon(id);
 BGRecruit.sync(s,p);BGRecruit.sync(s,p);assert.ok(u.data.done);assert.deepEqual(delta(u,a),[2,1]);
});
test('加属性使命在触发后保留，增益不会反复叠加',({s,p,summon})=>{
 const target=summon('BG35_814'),v=summon('BG37_887'),a=stats(v);BG.buff(target,6);
 BGRecruit.sync(s,p);BGRecruit.sync(s,p);assert.ok(target.shield);
 assert.deepEqual(delta(v,a),[3,4]);
});
test('八次定向法术强化宝石，战吼效果精准区分',({s,p,summon})=>{
 const t=summon('BG37_037'),u=BG.unit(s,'BG20_GEM');
 for(let j=0;j<7;j++)BG.trigger(s,p,'spell',{u,t});
 assert.ok(!t.data.done);BG.trigger(s,p,'spell',{u,t});assert.ok(t.data.done);assert.equal(p.flags.gemH,2);
});
test('购买五次完成使命，给出四级发现',({s,p,summon})=>{
 const u=summon('BG37_001');for(let i=0;i<6;i++)BG.trigger(s,p,'buy',{u,cost:3});
 assert.equal(p.choices.length,1);assert.ok(p.choices[0].ids.every(id=>BG.card(id).tier===4));
});
test('商店减费一次性，购买后清除',({s,p,unit,play,act})=>{
 play('BG31_330');const u=unit('BG28_897');p.shop.push(u);
 assert.equal(BG.price(s,p,'buy',u),Math.max(0,BG.card(u).cost-1));assert.ok(act('buy',u));assert.equal(p.flags.spellDiscount,0);
});
test('永久商店元素强化与其他随从分开计算',({s,p,unit,play})=>{
 play('BG31_815');const elem=unit('BGS_115'),cat=unit('BG_CFM_315');
 const a=stats(elem),b=stats(cat);BGRecruit.decorate(s,p,elem);BGRecruit.decorate(s,p,cat);
 assert.deepEqual(delta(elem,a),[1,1]);assert.deepEqual(delta(cat,b),[0,0]);
});
test('两名鲁古格不会互相无限施放',({s,p,summon})=>{
 const a=summon('BG28_583'),b=summon('BG28_583');const v=stats(b);
 BG.gem(s,p,a);assert.deepEqual(delta(b,v),[1,1]);
});
test('连锁弃牌按组隔离',({s,p,play,act})=>{
 const v=play('BG36_100');assert.ok(act('sell',v));assert.equal(p.hand.length,2);
 const u=p.hand.shift();BG.trigger(s,p,'spell',{u});assert.equal(p.hand.length,0);assert.equal(p.count.discard,1);
});
test('时空扭曲发动消耗和新回合恢复',({s,p,act,summon})=>{
 const u=summon('BG34_Giant_604');assert.ok(act('activate',u));assert.equal(p.gold,98);
 assert.equal(p.flags.cap,1);assert.equal(act('activate',u),false);s.turn++;assert.ok(act('activate',u));assert.equal(p.flags.cap,2);
});
test('时空扭曲发现小型随从按标记费用过滤',({p,summon,act})=>{
 const u=summon('BG37_Giant_899');assert.ok(act('activate',u));assert.ok(p.choices.length);
 assert.ok(p.choices[0].ids.every(id=>BG.card(id).cost===2&&BG.card(id).type==='随从'&&BG.card(id).category==='小型时空扭曲'));
});
test('时空扭曲的随从被吞食后不触发出售',({p,summon,act})=>{
 const u=summon('BG34_Giant_583'),t=summon('BGS_115'),a=stats(u);
 assert.ok(act('activate',u,t));assert.deepEqual(delta(u,a),stats(t));assert.equal(p.hand.length,0);assert.equal(p.gold,102);
});
test('时空扭曲的磁力先合体再翻倍',({p,summon,play})=>{
 const u=summon('BG_TTN_401'),a=stats(u),v=play('BG34_Giant_677',u);
 assert.equal(p.board.length,1);assert.deepEqual(stats(u),[(a[0]+v.atk)*2,(a[1]+v.hp)*2]);
});
test('技能不接收手牌以外的弃牌目标',({s,p,summon,give})=>{
 const u=summon('BG28_582');const t=give('BG20_GEM');
 assert.deepEqual(BGRecruit.active(s,p,u).targets,[t]);
 assert.equal(BG.action(s,p,{type:'activate',uid:u.uid,target:u.uid}),false);
 assert.equal(p.hand[0],t);
});

require('./powers.js');
require('./spells.js');
require('./fight.js');
test('金色三连自动机只继承永久增益，不重复叠加其他自动机数量',({s,p,play,give})=>{
 play('BG_TTN_401');play('BG_TTN_401');give('BG_TTN_401');BGRecruit.sync(s,p);
 const u=p.hand.find(t=>t.golden),g=BG.card(u.id);
 assert.deepEqual(stats(u),[g.atk+8,g.health+4]);
});
test('回响咆哮受达卡莱和高效机师影响',({s,p,summon,play,act})=>{
 const v=summon('BG_TTN_401'),a=stats(v);summon('BG26_ICC_901');
 const mech=summon('BG31_301');play('BG28_814',v);
 assert.ok(act('activate',mech,v));assert.deepEqual(delta(v,a),[3,3]);
 BG.trigger(s,p,'end');assert.deepEqual(delta(v,a),[9,9]);
});
test('附魔哨卫通过磁力提供酒馆法术增益，移除宿主时光环消失',({s,p,summon,play,act})=>{
 const t=summon('BG_TTN_401');play('BG35_341',t);const a=stats(t);
 assert.equal(BGRecruit.aura(p),1);play('BG28_897',t);
 assert.deepEqual(delta(t,a),[3,3]);act('sell',t);assert.equal(BGRecruit.aura(p),0);
});
test('上锁宝箱只能加速，提前打开后交付金色随从',({s,p,act})=>{
 BGRecruit.chest(s,p);const box=p.hand[0];assert.equal(box.data.left,5);
 assert.equal(act('play',box),false);BGRecruit.chest(s,p,2);assert.equal(box.data.left,3);
 BGRecruit.chest(s,p,3);assert.equal(p.hand.length,1);assert.ok(p.hand[0].golden);
});
test('塑造法术仅本回合持有，下回合刷新',({s,p,play})=>{
 play('BG34_Giant_035');assert.ok(p.hand.some(v=>v.id==='BG34_Giant_035t'));
 BG.trigger(s,p,'end');assert.ok(!p.hand.some(v=>v.data.crafted));
 s.turn++;BG.trigger(s,p,'start');assert.ok(p.hand.some(v=>v.data.crafted));
});
test('消灭亡灵会触发亡语并获取原始版复制',({s,p,summon,play})=>{
 const target=summon('BG28_300');assert.ok(target);
 BG.buff(target,4);play('BG28_303',target);
 assert.equal(p.board.filter(v=>v.id==='BG_ICC_026t').length,2);
 const copy=p.hand.find(v=>v.id==='BG28_300');assert.equal(copy.atk,BG.card(copy).atk);
});
test('手动法术与自动施放分别计入使用、施放',({s,p,summon,play})=>{
 const watch=BG.all.find(c=>c.category==='大型时空扭曲'&&c.text.includes('在你使用一张等级3或以下的牌后提升'));
 const v=summon(watch.id);
 BG.cast(s,p,'BG28_897',v);assert.ok(!v.data.growth);
 play('BG28_897',v);assert.equal(v.data.growth,1);
});
test('时空扭曲真菌学家的发现会教给衍生鱼人',({s,p,summon,act,pick})=>{
 const v=summon('BG37_Giant_805');assert.ok(act('activate',v));
 const taught=p.choices[0].ids[0];pick(0);assert.equal(p.hand[0].data.taught,taught);
});
console.log('招募用例通过',cases);
// Optional execution sweep. This checks wiring, finite stats and queued choices,
// not whether an individual rule's numeric result matches its description.
if(process.argv.includes('--catalogue')){
 let checked=0,activated=0;
 for(const card of BG.all.filter(c=>c.type==='随从')){
  const {s,p,unit,summon,give,act,pick}=game();
  p.flags={};p.heroData={};p.warp=null;
  p.shop=['BG20_100','BGS_115','BG28_897','BG_CFM_315','BG25_011'].map(unit);
  s.players[p.nextEnemy].board=[unit('BG26_174')];
  const source=summon('BG_TTN_401');source.data.all=true;source.atk=30;
  const other=summon('BG20_100');other.data.all=true;
  const spell=give('BG28_897');give('BG25_011');
  const u=give(card.id);
  function resolve(){
   let limit=50;
   while(p.choices.length&&limit-->0)assert.ok(pick(0),card.id+' 未能完成选择');
   assert.equal(p.choices.length,0,card.id+' 选择队列未清空');
  }
  try{
   assert.ok(u);assert.ok(act('play',u,BG.target(s,p,u)?.[0]));resolve();
   const a=BGRecruit.active(s,p,u);
   if(a&&!a.reason){assert.ok(act('activate',u,a.targets?.[0]));activated++;resolve();}
   for(const e of ['start','buy','play','summon','gain','sell','magnet','gem','discard','spend','hurt','overflow','refresh','keyword','discover','power','cry','spell','eat','end']){
    BG.trigger(s,p,e,{u:e==='spell'?spell:other,t:source,cost:0,n:8,power:'',pos:1});
    BGRecruit.sync(s,p);resolve();
   }
   for(const t of [...p.board,...p.hand,...p.shop,p.god])assert.ok(Number.isFinite(t.atk)&&Number.isFinite(t.hp),t.id);
   if(p.board.includes(u))BG.sell(s,p,u);
   resolve();checked++;
  }catch(e){console.error(card.id,card.name);throw e;}
 }
 console.log('图鉴招募流程执行',checked,'发动',activated);
}
