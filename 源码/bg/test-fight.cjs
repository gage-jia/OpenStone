// Run: node bg/test-fight.cjs. Uses the actual local catalogue and modules.
'use strict';
const assert=require('node:assert/strict');
for(const k of ['core','spells','powers','recruit','fight'])require('./'+k+'.js');
function setup(seed=13) {
  const s=BG.start(seed);
  BG.select(s,s.offers[0]);
  const [a,b]=s.players;
  for(const p of [a,b]){
    p.board=[];p.hand=[];p.choices=[];p.heroData={};p.flags={};p.power='TB_BaconShop_HP_001';p.god=null;
  }
  s.tribes=[...BG.tribes];s.seed=seed;
  const add=(p,atk,hp,opts={},id='BG_ICC_026t')=>{
    const u=BG.unit(s,id);if(atk!=null)u.atk=atk;if(hp!=null)u.hp=u.maxHp=hp;
    Object.assign(u,opts);p.board.push(u);return u;
  };
  const run=(record=true)=>BGFight.fight(s,[a],[b],record);
  return {s,a,b,add,run};
}
function battleTests(){
  {
    const {a,b,add,run}=setup();
    add(a,0,5);add(b,0,4);
    const r=run();assert.equal(r.winner,-1);assert.equal(r.damage,0);
    assert.deepEqual(r.frames.map(x=>x.kind),['open','end']);
  }
  {
    const {a,b,add,run}=setup();
    const u=add(a,5,5,{taunt:true});add(a,0,3);add(a,0,3);
    add(b,0,1);const v=add(b,2,5,{taunt:true,sturdy:true});
    const r=run(),f=r.frames.find(x=>x.kind==='attack'),hits=r.frames.filter(x=>x.kind==='hit');
    assert.equal(f.from,u.uid);assert.equal(f.target,v.uid);
    assert.deepEqual(hits[0].hits,[{uid:v.uid,n:3},{uid:u.uid,n:2}]);
    assert.equal(hits[1].hits.at(-1).n,5,'sturdy is inactive against retaliation');
    assert.equal(u.hp,5);assert.equal(v.hp,5);assert.equal(f.boards[1][1].hp,5);
  }
  {
    const {a,b,add,run}=setup();
    const x=add(a,1,7,{venom:true,windfury:true});add(a,0,2);add(a,0,2);
    add(b,0,20,{taunt:true,shield:true});add(b,0,5);
    const r=run(),hits=r.frames.filter(f=>f.kind==='hit');
    assert.equal(hits[0].hits[0].n,0);assert.ok(hits[0].boards[0][0].venom);
    assert.equal(hits[1].boards[0][0].venom,false);
    assert.equal(hits.length,7);assert.equal(r.winner,0);assert.equal(r.damage,4);assert.ok(x.venom);
  }
  {
    const {a,b,add,run}=setup();
    add(a,3,3,{},'BG25_016');add(a,0,1);
    add(b,2,3,{reborn:true,sturdy:true,taunt:true,shield:true});
    const r=run(),v=r.frames.find(f=>f.kind==='hit').boards[1][0];
    assert.equal(v.reborn||v.sturdy||v.taunt,false);assert.equal(v.hp,3);assert.equal(r.winner,0);
    assert.equal(r.frames.filter(f=>f.kind==='summon').length,0);
  }
  {
    const {a,b,add,run}=setup();
    add(a,1,1,{reborn:true},'BG19_010');add(a,0,3,{},'BG25_354');add(b,1,1);
    const r=run();
    assert.deepEqual(r.survivors.map(x=>x.id),['BG19_010t','BG19_010t','BG19_010','BG25_354']);
    assert.equal(r.survivors[2].hp,1);assert.equal(r.survivors[2].reborn,false);
    assert.equal(a.board.length,2);assert.equal(a.heroData.deaths,1);
  }
  {
    const {a,b,add,run}=setup();
    add(a,5,5,{cleave:true});for(let j=0;j<3;j++)add(a,0,2);
    add(b,1,1);add(b,1,1,{taunt:true});add(b,1,1);
    const r=run();assert.equal(r.winner,0);assert.equal(r.survivors[0].hp,4);
    assert.equal(a.heroData.kills,3);assert.equal(b.heroData.deaths,3);
  }
  {
    const {a,b,add,run}=setup();
    const x=add(a,2,2,{},'BG21_015'),y=add(a,2,2,{},'BG26_963');
    add(b,0,1);run();assert.equal(x.atk,3);assert.equal(x.hp,3);assert.equal(y.atk,2);
  }
  {
    const {a,b,add,run}=setup();
    const v=add(a,1,5,{},'BG33_883');add(a,0,3);add(b,3,4);
    const r=run();assert.equal(v.atk,5);assert.equal(v.hp,9);assert.equal(r.survivors[0].hp,6);
  }
  {
    const {s,a,b,add,run}=setup();
    add(a,5,3,{},'BG30_103');add(b,0,3);run(false);
    assert.equal(a.hand[0].id,'TB_BaconShop_Triples_01');assert.equal(a.board[0].data.done,true);
    run(false);assert.equal(a.hand.length,1);
    const v=BG.unit(s,'BG34_690');BGFight.rattle(s,a,v,0);assert.equal(a.flags.undeadA,6);
    BGFight.rattle(s,a,BG.unit(s,'BG19_010_G'),0);assert.equal(a.board[0].id,'BG19_010_Gt');
  }
  {
    const {s,a,b,add,run}=setup();
    a.god=BG.unit(s,'BGFYM_009');
    for(let i=0;i<3;i++)add(a,1,1,{},'BGFYM_002t');
    add(b,5,30);
    const r=run();assert.ok(r.frames.some(f=>f.text.includes('神明苏醒')));assert.equal(a.board.length,3);
  }
  {
    const {a,b,add,run}=setup();
    a.heroData.raf=true;add(a,9,7);add(b,0,2);
    a.power='BG20_HERO_100p';const r=run(false);
    assert.deepEqual(r.frames,[]);assert.equal(a.hand[0].id,'BG_ICC_026t');assert.equal(a.board[0].atk,10);
  }
  {
    const {a,b,add,run}=setup();
    add(a,1,1,{},'BG19_010');add(b,0,1);
    b.flags.secrets=['TB_Bacon_Secrets_07'];
    const r=run();assert.equal(b.flags.secrets.length,0);assert.equal(r.frames.find(x=>x.kind==='hit').hits[0].n,0);
  }
}
function catalogueTests(){
  const cards=BG.all.filter(x=>x.type==='随从'&&x.health>0).map(x=>x.id);
  for(let n=0;n<cards.length;n++){
    const {s,a,b,add,run}=setup(n+1);
    try {
      s.turn=12;a.tier=6;b.tier=6;
      const u=add(a,null,null,{},cards[n]);
      add(a,3,7,{},'BG19_010');add(a,2,5,{},'BG25_022');
      add(b,9,9,{taunt:true});add(b,25,25);
      a.hand.push(BG.unit(s,'BG32_330'),BG.unit(s,'BG34_142'));
      const r=run(n%11===0);
      assert.ok([-1,0,1].includes(r.winner)&&Number.isFinite(r.damage));
      assert.ok(r.frames.every(f=>f.boards.every(q=>q.length<=7&&q.every(x=>Number.isFinite(x.hp)&&Number.isFinite(x.atk)))));
      assert.ok(r.survivors.every(x=>x.hp>0));assert.ok(a.board.length<=7);assert.ok(u.hp>0);
      if(/亡语[：，]/.test(BG.card(u).text))BGFight.rattle(s,a,u,0);
      if(/进击：/.test(BG.card(u).text))BGFight.strike(s,a,u);
      JSON.stringify(s);
    }catch(e){e.message=cards[n]+' '+e.message;throw e;}
  }
  console.log('逐卡运行与状态检查通过，共 '+cards.length+' 个目录条目');
}
function extraTests(){
  {
    const {a,b,add,run}=setup();
    add(a,1,1,{data:{dark:['BG36_MidGameEffect_000t60']}});add(a,0,1);add(b,9,1);
    const r=run();assert.equal(r.winner,0);assert.equal(r.survivors[0].hp,1);
  }
  {
    const {a,b,add,run}=setup();
    add(a,0,4,{shield:true,data:{dark:['BG36_MidGameEffect_000t15']}});add(b,4,1);
    assert.deepEqual(run().frames.filter(x=>x.kind==='hit').map(x=>x.hits[0].n),[0,0,0,4]);
  }
  {
    const {a,b,add,run}=setup();
    add(a,1,12,{reborn:true,data:{dark:['BG36_MidGameEffect_000t12']}});add(b,20,1);
    const r=run();assert.equal(r.winner,0);assert.equal(r.survivors[0].hp,12);assert.equal(r.survivors[0].reborn,false);
  }
  {
    const {a,b,add,run}=setup();
    a.heroData.quest={done:true,reward:'BG27_Reward_803'};
    a.heroData.trinkets=['BG30_MagicItem_700'];add(a,1,1,{},'BG19_010');add(b,1,1);
    const r=run();assert.equal(r.survivors.length,3);assert.equal(a.count.rattle,3);
  }
  {
    const {a,b,add,run}=setup();
    a.heroData.trinkets=['BG35_MagicItem_732'];
    add(a,1,1,{},'BG19_010');add(a,8,8);add(b,5,5);
    const r=run();assert.ok(r.frames.some(f=>f.text.includes('灵魂酵罐 · ')));
    assert.equal(a.board.length,2);
  }
  {
    const {a,b,add,run}=setup();
    add(a,2,2,{},'BG37_018');add(b,0,1);
    const r=run();assert.equal(a.count.automaton,1);
    const bot=r.survivors.find(x=>x.id==='BG_TTN_401');
    assert.ok(bot);assert.equal(bot.hp,BG.card(bot).health);
  }
  const ids=['BG30_MagicItem_902','BG30_MagicItem_411','BG30_MagicItem_981','BG30_MagicItem_437','BG32_MagicItem_360','BG30_MagicItem_962','BG30_MagicItem_952','BG36_MagicItem_213','BG30_MagicItem_403','BG35_MagicItem_711','BG30_MagicItem_546','BG32_MagicItem_306','BG30_MagicItem_540','BG30_MagicItem_995','BG35_MagicItem_754','BG30_MagicItem_442','BG35_MagicItem_732','BG35_MagicItem_701','BG36_MagicItem_200','BG30_MagicItem_886','BG36_MagicItem_217','BG32_MagicItem_363','BG32_MagicItem_200','BG36_MagicItem_416','BG30_MagicItem_700','BG32_MagicItem_301','BG30_MagicItem_310'];
  for(const id of ids){
    const {s,a,b,add,run}=setup();
    a.heroData.trinkets=[id];
    for(const k of ['BG19_010','BG33_886','BG25_354','BG25_022','BG34_142','BG22_402'])add(a,null,null,{data:{all:true,gemA:3,gemH:3}},k);
    a.god=BG.unit(s,'BGFYM_000');a.hand.push(BG.unit(s,'BG27_556'));
    add(b,20,40,{cleave:true});add(b,20,40);
    const r=run();assert.ok(Number.isFinite(r.damage),id);
    assert.ok(r.frames.every(f=>f.boards.every(q=>q.length<=7)));
  }
  console.log('27 种战斗饰品运行检查通过');
}
function replayTests() {
  const ids=BG.all.filter(c=>c.type==='随从'&&c.health>0).map(c=>c.id);
  const gifts=BG.all.filter(c=>c.id.startsWith('BG36_MidGameEffect_000t')).map(c=>c.id);
  const powers=BG.all.filter(c=>c.category==='英雄技能').map(c=>c.id);
  for(let seed=1000;seed<1064;seed++){
    const {s,a,b,run}=setup(seed);s.turn=12;
    for(const p of [a,b]){
      p.power=BG.pick(s,powers);p.tier=6;p.heroData.raf=true;
      p.hand=BG.sample(s,ids,4).map(id=>BG.unit(s,id));
      p.board=BG.sample(s,ids,7).map(id=>BG.unit(s,id));
      for(const v of p.board){
        v.reborn=!!BG.rand(s,2);v.shield=!!BG.rand(s,2);v.taunt=!!BG.rand(s,2);
        v.data.skeleton=BG.rand(s,2);v.data.dark=BG.sample(s,gifts,2);
      }
    }
    const copy=JSON.parse(JSON.stringify(s)),r=run(),fast=BGFight.fight(copy,[copy.players[0]],[copy.players[1]],false);
    assert.equal(r.damage,fast.damage);assert.equal(r.winner,fast.winner);assert.deepEqual(r.survivors,fast.survivors);
    assert.equal(JSON.stringify(s),JSON.stringify(copy));
    assert.equal(r.frames[0].kind,'open');assert.equal(r.frames.at(-1).kind,'end');
    for(const f of r.frames)for(const board of f.boards){
      assert.ok(board.length<=7);assert.equal(board.length,new Set(board.map(v=>v.uid)).size);
      assert.ok(board.every(v=>Number.isFinite(v.atk)&&Number.isFinite(v.hp)));
    }
  }
  console.log('64 组战斗回放与快速结算的结果、随机种子、持久状态一致');
}
battleTests();extraTests();catalogueTests();replayTests();
