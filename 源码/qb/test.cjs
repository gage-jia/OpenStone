const {E,ours,t,state,assert}=require('./run.cjs');
const id=c=>typeof c==='number'?c:t(c);
let checks=0;
function test(name,f){
 const {s,p,q}=state();
 const put=(c,...arr)=>{p.hand=[id(c),...arr.map(id)];p.mana=10};
 const use=(c,target=null,other=[],i=0)=>{
   p.hand=other.map(id);p.hand.splice(i,0,id(c));p.mana=10;
   const legal=E.actions(s).filter(a=>a.type==='play'&&a.index===i);
   const action=legal.find(a=>(a.target??null)===(target?.uid??target))||legal[0];
   assert(action&&E.act(s,action),c+' illegal '+JSON.stringify(legal));
   assert((action.target??null)===(target?.uid??target),c+' wrong target');
 };
 const end=()=>assert(E.act(s,{type:'end'}));
 const choose=(n=0)=>assert(E.act(s,{type:'choose',index:n}));
 const die=u=>{E.destroy(s,u);E.settle(s)};
 const add=(x,c)=>E.summon(s,x,id(c));
 const my=c=>add(p,c),enemy=c=>add(q,c);
 const hit=(u,v)=>{u.ready=true;u.fresh=false;assert(E.act(s,{type:'attack',from:u.uid,target:v.uid}))};
 try{f({s,p,q,put,use,end,choose,die,my,enemy,hit})}catch(e){console.error('TEST',name);throw e}
 checks++;
}
test('护盾条件',({s,p,q,use,my,enemy,put})=>{
 let x=my(2200),y=enemy('TIME_017');put('TOY_881');assert.deepEqual(E.actions(s).filter(a=>a.type==='play').map(a=>a.target),[y.uid]);
 use('TOY_881',y);assert(y.atk===4&&y.hp===4);
 use('VAC_916',x);assert(x.shield&&p.hand[0]===2211);use(2211,p);assert(p.shield&&p.hand[0]===2212);use(2212,q);assert(q.shield&&!p.hand.length);
});
test('英雄受伤',({s,p,q,use,my,enemy})=>{
 const x=my(2200),y=enemy(2200);
 use('RLK_922',x);assert(p.hp===27&&x.shield&&x.atk===4);
 use('TIME_614',y);assert(!q.board.length);
 use('TIME_015');assert(p.shield&&p.hp===30);
});
test('强化并限制攻击',({s,p,q,use,my,enemy,end})=>{
 const x=my('TOY_811'),y=enemy(2200);x.fresh=false;
 use('SCH_138',x);assert(x.atk===11&&x.maxHp===10&&x.noFace);
 assert.deepEqual(E.actions(s).filter(a=>a.from===x.uid).map(a=>a.target),[y.uid]);end();assert(!x.noFace)
});
test('升级延迟',({s,p,q,use,my,end})=>{
 const x=my(2200);
 use('DINO_405');end();assert(x.atk===1);end();end();assert(x.atk===3&&x.hp===3);end();end();assert(x.atk===3);
});
test('圣光费用',({s,p,q,use,my,put,end})=>{
 const x=my(2200);use('VAC_916',x);put('MIS_709');assert.equal(E.cost(s,p,0),1);
 put('VAC_558');assert.equal(E.cost(s,p,0),9);
 end();end();put('MIS_709');assert.equal(E.cost(s,p,0),4);
});
test('抽取极值',({s,p,q,use,die})=>{
 p.deck=['TIME_015','WW_366','TIME_043'].map(t);
 use('VAC_917');assert.deepEqual(p.hand,[t('TIME_015')]);die(p.board[0]);assert.deepEqual(p.hand,[t('TIME_015'),t('WW_366')]);
});
test('光环三回合',({s,p,q,use,end})=>{
 use('TIME_700');use('VAC_922');use('TIME_019');assert.equal(q.hp,27);for(let i=1;i<=4;i++){end();assert.equal(p.board.length,1+Math.min(i,3));assert.equal(p.hand.filter(n=>n===2245).length,Math.min(i,3));end()}
});
test('亡语触发',({s,p,q,use,my,die})=>{
 use('DEEP_017');assert.deepEqual(p.board.map(v=>v.id),[2202,2202]);die(p.board[1]);assert.equal(p.board[1].id,2201);
 use('TLC_477',p.board[0]);die(p.board[0]);assert.equal(p.board.length,3);assert(p.board.some(x=>E.card(x.id).cost===4));
});
test('传说发现',({s,p,q,use,choose})=>{
 use('DINO_424');assert.equal(s.choice.ids.length,3);const chosen=s.choice.ids[0];choose();const v=p.board.find(x=>E.sameCard(x.id,chosen));assert.deepEqual([v.hp,v.atk],[10,10]);
 p.board=[];use('TLC_514');const options=[...s.choice.ids],n=p.deck.length;choose(1);assert.equal(p.deck.length,n+2);assert.equal(p.hand[0],options[1]);assert(p.deck.includes(options[0])&&p.deck.includes(options[2]));
});
test('残骸消耗',({s,p,q,use,put,end})=>{
 p.corpses=4;use('TOY_827');assert.equal(p.board.length,1);assert.equal(p.corpses,4);
 p.corpses=8;use('TOY_827');assert.equal(p.board.length,3);assert.equal(p.corpses,3);
 put('RLK_744');assert.equal(E.cost(s,p,0),4);
 use('VAC_427',q);assert(q.hp===27&&p.corpses===0&&!p.hand.length);end();assert.equal(p.hand[0],t('VAC_427'));
});
test('野兽亡语和复生',({s,p,q,use,die})=>{
 use('TLC_443');die(p.board[0]);assert.equal(p.board.length,2);assert.equal(p.board[1].reborn,false);die(p.board[1]);assert(p.board.every(u=>u.guard));
});
test('攻击限制和自毁',({s,p,q,use,my,enemy,end})=>{
 const x=my(2200),y=enemy(2200);
 use('DINO_417');assert(x.rush&&x.atk===2);assert.deepEqual(E.actions(s).filter(a=>a.from===x.uid).map(a=>a.target),[y.uid]);end();assert(!p.board.length);
});
test('残骸成长',({s,p,q,use,end})=>{
 use('WW_357');end();assert.equal(p.corpses,5);end();assert.equal(p.corpses,0);assert.equal(p.maxHp,35);assert.equal(p.hp,35);
 use('GDB_113');assert.equal(p.hp,40);p.corpses=5;use('GDB_113');assert.equal(p.hp,50);
});
test('冰冻与冻牌减费',({s,p,q,use,my,enemy,put})=>{
 enemy(2200);enemy(2200);enemy(2200);use('TIME_611',q);assert.equal(q.board.filter(u=>u.frozen).length,2);
 put('VAC_429');assert.equal(E.cost(s,p,0),1);
 use('VAC_513',q);assert.equal(p.hand.length,3)
});
test('额外亡语',({s,p,q,use,my,enemy,die})=>{
 const a=my(2200),b=my(2200),c=enemy(2200);use('TOY_826');die(a);assert.equal(p.board.length+q.board.length,0);
});
test('僵尸复生',({s,p,q,use,my,enemy,die})=>{
 my('VAC_436');use('VAC_514');const x=p.board.at(-1);assert(x.reborn);die(x);assert(p.board[1].reborn&&!p.board[2].reborn);assert.equal(p.board[2].hp,1);
});
test('攻击相邻与吸血',({s,p,q,use,my,enemy,hit})=>{
 p.hp=10;const x=my('JAM_004');enemy(2200);const y=enemy(2200);enemy(2200);hit(x,y);assert.equal(q.board.length,0);assert.equal(p.hp,19);
});
test('禁抽一回合',({s,p,q,use,end})=>{
 use('TIME_617');end();end();assert.equal(p.hand.length,0);assert.equal(q.hand.length,1);
});
test('冰冻多次',({s,p,q,use,my,enemy,die})=>{
 const x=my('VAC_402');enemy(2223);enemy(2223);die(x);assert([q,...q.board].every(y=>y.frozen));
 die(my('VAC_402'));assert(!q.board.length&&q.hp===25);
});
test('随从攻击亡语',({s,p,q,use,my,enemy,die,end})=>{
 p.hp=20;use('TOY_642');die(p.board[0]);assert.equal(p.hp,26);assert.equal(q.hp,24);
});
test('护甲费用',({s,p,q,put,use,my,enemy})=>{
 put('TOY_907');assert.equal(E.cost(s,p,0),0);use('TOY_907');assert.equal(p.armor,6);assert.equal(p.mana,10);
 put('TOY_907');assert.equal(E.cost(s,p,0),2);
 const u=enemy('EDR_471');u.elusive=false;use('TLC_620',u);assert.equal(p.armor,9);assert.equal(u.hp,21);assert.equal(q.armor,1);
});
test('持续全场伤害',({s,p,q,use,my,enemy})=>{
 const a=my('WORK_023'),b=enemy('TLC_623');use('BT_117');assert(!q.board.length);assert.equal(a.hp,2);assert.equal(p.armor,12);
});
test('上回合出牌',({s,p,q,use,my,enemy,end})=>{
 const a=enemy(2200);end();q.hand=[t('FIR_961')];q.mana=10;assert(E.act(s,{type:'play',index:0}));end();use('TIME_714');assert.deepEqual(q.board.map(u=>u.id),[2200]);
});
test('作用回合',({s,p,q,use,put,end})=>{
 use('TIME_716');use('TLC_439');end();q.hand=[t('TIME_700'),t('FIR_961')];assert.deepEqual(q.hand.map((x,i)=>E.cost(s,q,i)),[6,5]);end();end();assert.deepEqual(q.hand.slice(0,2).map((x,i)=>E.cost(s,q,i)),[5,2]);
});
test('龙的复活',({s,p,q,use,my,die,choose})=>{
 die(my('EDR_465'));assert.equal(p.board.length,1);use('EDR_455');choose();assert.equal(p.board.at(-1).id,t('EDR_465'))
});
test('流放位置',({s,p,q,use})=>{
 use('VAC_928',null,[2200,2200],1);assert.equal(p.hand.length,5);assert.equal(q.hand.length,3);
 use('VAC_928',null,[2200,2200],2);assert.equal(q.hand.length,3);use('VAC_928',null,[2200,2200]);assert.equal(q.hand.length,3);
});
test('免疫持续',({s,p,q,use,end})=>{
 use('TIME_021');assert(p.immuneUntilStart);end();E.damage(s,p,5);assert.equal(p.hp,30);end();E.damage(s,p,5);assert.equal(p.hp,25);
});
test('吸血和溢出',({s,p,q,use,enemy})=>{
 p.hp=5;enemy(2223);const y=enemy(2200);enemy(2223);use('TOY_640',y);
 assert.deepEqual(q.board.map(v=>v.hp),[1,1]);assert.equal(p.hp,18);
});
test('咒符',({s,p,q,use,end})=>{
 use('VAC_925');use('FIR_902');assert(!p.board.length&&q.hp===30);end();end();assert.equal(q.hp,24);assert.equal(p.board.length,2);assert(p.board.every(v=>v.haste));
});
test('流放免疫',({s,p,q,use,enemy,hit,end})=>{
 const target=enemy(2224);use('DINO_136');const x=p.board[0];hit(x,target);assert.equal(x.hp,1);assert.equal(target.hp,7);end();assert(!x.attackImmune)
});
test('英雄攻击',({s,p,q,use,my,hit,end})=>{
 my('CS3_020');my('MIS_911');use('BT_175');assert(p.atk===2&&p.hand[0]===2230);
 hit(p,q);assert.equal(q.hp,20);assert.equal(p.board.length,3);end();assert.equal(p.atk,0);
});
test('潜行者连击',({s,p,q,use,die,end})=>{
 use('VAC_460',q);assert.equal(p.hand.length,0);use('VAC_460',q);assert.deepEqual(p.hand,[2016]);
 use('TOY_516');assert.equal(p.board.length,2);use('TIME_710');assert.equal(p.board.length,4);assert(p.board.slice(2).every(v=>v.stealth));
 use('TLC_522');assert.equal(p.hand.length,2);die(p.board.at(-1));assert.equal(p.hand.length,3)
});
test('回手与替代',({s,p,q,use,my})=>{
 const x=my(2224);use('ETC_076',x);assert.equal(p.hand[0],2224);assert(p.board[0].rush&&p.board[0].hp===9);
 use('EDR_523',p.board[0]);assert(p.board[0].stealth&&p.board[0].hp===4);
});
test('背包复制',({s,p,q,use,my,choose})=>{
 use('TOY_514');choose();assert.equal(p.hand.length,2);assert.equal(p.hand[0],p.hand[1]);
 use('EDR_522');assert.deepEqual(p.hand.map(E.originalId),q.hand.map(E.originalId));
 use('UNG_060');assert.equal(p.hand.length,2);
});
test('攻击免疫与强化',({s,p,q,use,my,hit,enemy,end})=>{
 const x=my('GDB_229');use('GDB_229');use('GDB_232');assert.equal(q.hp,25);use('GDB_229');assert.equal(p.atk,3);
});
test('抽到时召唤',({s,p,q,use,my,die,end})=>{
 use('TLC_518');assert.equal(p.deck.filter(id=>id===2242).length,3);
 p.deck=[2200,2242,2242];E.draw(s,p,1);assert.equal(p.hand.length,1);assert.equal(p.board.length,2);assert(p.board.every(x=>x.stealth));
});
test('爆发和抽牌',({s,p,q,use,my,hit,enemy,end})=>{
 const x=my('GDB_870');use('EX1_129');assert(x.atk===3&&x.stealth);use('EX1_129');assert.equal(x.atk,3);
 my('TOY_505');my('TOY_516');assert.equal(p.hand.length,2);
});
test('法强快照',({s,p,q,use,my,enemy})=>{
 const a=my(2200),b=enemy(2224);a.spellPower=1;assert.equal(E.spellDamage(p),1);use('BT_514');assert(!p.board.length);assert.equal(b.hp,5);
});
test('法强英雄伤害',({s,p,q,use,my,enemy})=>{
 const a=my(2200);a.spellPower=2;use('VAC_460',q);assert.equal(q.hp,26);
 use('RLK_922',a);assert.equal(p.hp,25);
 use('EDR_255');assert.equal(q.hp,12);assert.equal(p.hp,30)
});
test('法强不重复加成',({s,p,q,use,my,enemy,end})=>{
 const a=my(2200);a.spellPower=2;const x=enemy(2224),y=enemy(2200);use('TOY_640',y);assert.equal(x.hp,3);
 use('FIR_902');q.board=[];end();end();assert.equal(q.hp,22);
});
test('法强固定附加',({s,p,q,use,my,enemy,end})=>{
 const a=my(2200);a.spellPower=2;const x=enemy(2224);use('RLK_730');end();assert.equal(x.hp,7);
});
test('受护甲和法强同时影响',({s,p,q,use,my,enemy,end})=>{
 const a=my(2200);a.spellPower=2;const x=enemy(2224);use('TLC_620',x);assert.equal(x.hp,4);assert.equal(p.armor,3);
});
test('双战吼仍只微缩一次',({s,p,q,use,my,enemy})=>{
 my('TIME_064');const x=enemy(2200);use('TOY_813',x);assert.equal(x.hp,7);assert.equal(p.hand.length,1);
 use('TOY_811');assert.equal(p.hand.length,1);
});
test('七格与新兵',({s,p,q,my,end})=>{
 p.job='圣骑士';
 for(let i=0;i<6;i++)my(2200);
 assert(E.act(s,{type:'skill',target:null}));assert.equal(p.board.length,7);assert.equal(p.board[6].id,2200);
 end();end();assert(!E.actions(s).some(a=>a.type==='skill'));
});
test('食尸鬼',({s,p,q,use,die,end})=>{
 p.job='死亡骑士';use('DEEP_017');die(p.board[0]);assert(p.board.some(v=>v.haste));
 assert(E.act(s,{type:'skill',target:null}));assert(p.board.at(-1).haste);end();assert.equal(p.board.length,1);
});
test('匕首与快刀',({s,p,q,put,use,end})=>{
 p.job='潜行者';put('WORK_005');assert(!E.actions(s).some(a=>a.type==='play'));
 assert(E.act(s,{type:'skill',target:null}));assert.equal(p.atk,1);
 use('WORK_005');assert.equal(p.atk,3);assert.equal(p.weapon.durability,4);
 use('VAC_701');assert.equal(p.atk,3);assert.equal(p.weapon.durability,3);
 assert(E.act(s,{type:'attack',from:0,target:1}));assert.equal(q.hp,27);assert.equal(p.weapon.durability,2);
 end();assert.equal(p.atk,0);end();assert.equal(p.atk,3);
});
test('战士武器替换与攻击',({s,p,q,put,use,enemy,end})=>{
 p.job='战士';use('EDR_457');assert(!p.weapon);use('EDR_457',null,['EDR_465']);assert.equal(p.atk,2);
 const a=enemy(2224),b=enemy(2224),c=enemy(2224);use('WORK_022');assert.equal(p.atk,5);
 assert(E.act(s,{type:'attack',from:0,target:b.uid}));assert.equal(p.hp,24);assert.equal(p.weapon.durability,1);assert([a,b,c].every(u=>u.hp===4));
 end();end();assert.equal(p.atk,2);assert(E.act(s,{type:'attack',from:0,target:b.uid}));assert.equal(b.hp,2);assert.equal(a.hp,4);assert.equal(p.atk,0);assert(!p.weapon);
});
test('新英雄攻击触发',({s,p,q,my,use,end})=>{
 p.job='恶魔猎手';my('CS3_020');my('MIS_911');assert(E.act(s,{type:'skill',target:null}));assert.equal(p.atk,1);
 assert(E.act(s,{type:'attack',from:0,target:1}));assert.equal(q.hp,21);assert.equal(p.board.length,3);end();assert.equal(p.atk,0);
});
test('免疫与交换',({s,p,q,my,use,enemy,hit,end})=>{
 const a=my('GDB_230'),b=enemy(2224);hit(a,b);assert.equal(a.hp,2);end();assert.equal(a.hp,7);assert.equal(a.atk,2);end();assert.equal(a.hp,2);
});
test('从手牌选一张',({s,p,q,use,choose})=>{
 const n=p.deck.length;use('REV_507',null,[2200,2200,2224]);assert.equal(p.atk,3);assert.equal(s.choice.ids.length,3);
 choose();assert.equal(p.hand.length,2);assert.equal(p.deck.length,n+1);assert(!p.discoveryTurn);
});
test('检视敌方卡牌',({s,p,q,use,choose})=>{
 q.deck=[2200,2224,2054];use('TLC_521');const id=s.choice.ids[1];choose(1);assert.equal(q.deck.at(-1),id);assert.equal(q.deck.length,3);
});
test('圣契消耗与返还',({s,p,q,my,use,die,end,put})=>{
 const u=my(2200);
 use('GDB_721');die(p.board[1]);put('GDB_138');assert.equal(E.cost(s,p,0),2);use('BT_026');put('GDB_138');assert.equal(E.cost(s,p,0),0);
 use('GDB_138',u);assert.equal(u.atk,4);assert.equal(p.hand.length,0);end();assert.equal(p.hand[0],t('GDB_138'));
});
test('圣契召唤条件',({s,p,q,use,put})=>{
 use('WW_335');put('GDB_139');assert.equal(E.cost(s,p,0),4);
 use('BT_026');use('BT_026');put('GDB_139');assert.equal(E.cost(s,p,0),0);
 use('GDB_139');assert(p.board.slice(-3).every(v=>v.shield&&v.rush));assert.equal(p.bHolyOff,0);
});
test('微缩与下一张牌减费',({s,p,q,use,put,end})=>{
 p.job='潜行者';use('TOY_521');assert.equal(E.cost(s,p,0),0);assert.equal(p.hand.length,1);use(2249);put('EX1_129');assert.equal(E.cost(s,p,0),0);end();end();assert.equal(E.cost(s,p,0),2);
});
test('打出下一张连击减费',({s,p,q,use,put,end})=>{
 p.job='潜行者';use('GDB_875');put('VAC_460');assert.equal(E.cost(s,p,0),1);use('VAC_460',q);assert.equal(p.hand[0],2016);put('VAC_460');assert.equal(E.cost(s,p,0),2);
});
test('金色其他职业牌',({s,p,q,use})=>{
 p.job='潜行者';use('DEEP_022');assert.equal(p.hand.length,2);assert(p.hand.every(id=>E.card(id).golden&&!E.card(id).jobs.includes(p.job)));
});
test('符文剑单色和双色',({s,p,q,use})=>{
 use('TOY_826');use('EDR_812');assert.deepEqual([p.atk,p.weapon.durability],[2,3]);
 use('WW_368');use('EDR_812');assert.deepEqual([p.atk,p.weapon.durability],[3,2]);
 use('GDB_113');use('EDR_812');assert.deepEqual([p.atk,p.weapon.durability],[3,3]);
});
test('武器亡语和战吼减费',({s,p,q,use,put})=>{
 use('GDB_726');put('GDB_139');assert.equal(E.cost(s,p,0),5);use('DMF_238');put('GDB_139');assert.equal(E.cost(s,p,0),4);
 assert(p.board[0].guard&&p.board[0].atk===6);
});
test('棱晶獠牙先洗左侧再亡语抽二',({s,p,q,use,put})=>{
 let size=p.deck.length;use('DINO_408',null,[2224,2200],1);assert.deepEqual(p.hand,[2200]);assert.equal(p.deck.length,size+1);assert(p.deck.includes(2224));
 use('DMF_238');assert.equal(p.hand.length,2);assert.equal(p.deck.length,size-1);
});
test('微缩武器每次送一次亡语',({s,p,q,use,my,end})=>{
 my('TIME_017');use('TOY_604');assert.equal(p.hand[0],2252);use(2252);assert.deepEqual([p.atk,p.weapon.durability],[1,1]);assert.equal(p.board.at(-1).id,2203);
 assert(E.act(s,{type:'attack',from:0,target:1}));assert(!p.weapon&&p.board.length===3);assert.equal(p.board.at(-1).id,2203);
});
test('随机另一个敌人和英雄攻击加成',({s,p,q,use,enemy,end})=>{
 const x=enemy(2224);use('EDR_842');use('BT_175');assert.equal(p.atk,4);
 assert(E.act(s,{type:'attack',from:0,target:1}));assert.equal(q.hp,26);assert.equal(x.hp,5);
});
test('防晒霜',({s,p,q,use,my})=>{
 my(2200);use('VAC_921');assert(E.act(s,{type:'attack',from:0,target:1}));assert.equal(p.hand[0],2245);use(2245,p.board[0]);assert.equal(p.board[0].hp,3);
});
test('召唤海盗和突袭幼虫',({s,p,q,use,end})=>{
 use('TOY_522');assert(E.act(s,{type:'attack',from:0,target:1}));assert.equal(q.hp,26);assert.equal(p.board[0].id,2251);
 end();end();use('TLC_833');assert(E.act(s,{type:'attack',from:0,target:1}));assert.equal(p.board[1].id,2233);assert(p.board[1].rush);
});
console.log('passed',checks,'targeted tests');
