// Deterministic product tests of the 37.2.2 spell and weapon interactions.
const {E,act,prime,code,resolve,assert}=require('./exp-casts.cjs');
const c=E.card;
const eq=(actual,expected)=>assert.equal(JSON.stringify(actual),JSON.stringify(expected));
let n=0;
function fixture(key){
  const [s,p,q]=prime(key,0,941,false);
  p.history=[];q.history=[];p.armor=q.armor=0;
  p.deck=q.deck=Array(8).fill(code('TIME_053'));q.deck=q.deck.slice();
  const put=(k='TIME_053',side=q,health=5)=>{
   const v=E.summon(s,side,code(k));assert(v,k);v.maxHp=v.hp=health;v.fresh=false;v.ready=true;return v;
  };
  const play=(k=key,t)=>{
    const who=s.p[s.active];
    const i=who.hand.findIndex(id=>c(id).code===k);
    if(i===-1)E.give(s,who,E.byCode(k));
    const j=who.hand.findIndex(id=>c(id).code===k);
    const action=act(s,a=>a.type==='play'&&a.index===j&&(t==null||a.target===t.uid));
    assert(action,'Missing '+k+' ('+who.mana+' mana, '+JSON.stringify(s.choice)+')');return action
  };
  const end=()=>assert(act(s,a=>a.type==='end'));
  const choose=k=>assert(act(s,a=>a.type==='choose'&&(k===undefined||c(s.choice.ids[a.index]).code===k)));
  return {s,p,q,put,play,end,choose};
}
function test(k,run){
 try{run(fixture(k));n++;}catch(e){console.log('FAIL',k,e.stack.split('\n').slice(0,6).join(' | '));process.exitCode=1}
}
test('BE_042',({s,p,play})=>{assert(!E.actions(s).some(a=>a.type==='play'));p.armor=4;play();eq([p.atk,p.mana,p.armor],[4,20,2])});
test('BE_142',({s,p,play})=>{p.mana=7;play();eq([p.mana,p.board[0].atk,p.board[0].hp,p.board[0].shield],[0,7,7,true])});
test('WW_365',({s,p,q,put,play})=>{const t=put();play(undefined,t);eq([t.atk,t.hp],[1,1]);play('WW_365',t);eq(q.board.length,0)});
test('CORE_EX1_619',({s,p,q,put,play})=>{const a=put(),b=put(undefined,p);play();eq([a.hp,b.hp,a.maxHp,b.maxHp],[1,1,1,1])});
test('BE_153',({s,p,q,put,play})=>{const t=put();play();eq(t.hp,4);assert(p.deck.includes(code('BE_153t')))});
test('CORE_UNG_952',({s,p,q,put,play})=>{const t=put(undefined,p);play(undefined,t);assert(t.guard);E.damage(s,t,90);E.settle(s);eq(c(p.board[0].id).code,'UNG_810')});
test('WW_345',({s,p,q,put,play})=>{p.hand.push(...Array(5).fill(code('TIME_053')));play();eq([p.hand.length,p.board.length],[10,3])});
test('CORE_EX1_154',({p,q,put,play,choose})=>{const t=put();play(undefined,t);choose('EX1_154b');eq([t.hp,p.hand.length],[4,1])});
test('CORE_AT_037',({p,q,put,play,choose})=>{play();choose('AT_037b');eq(p.board.length,2)});
test('YOG_529',({p,q,put,play,choose})=>{p.mana=8;play();choose('YOG_529b');eq([p.armor,p.mana],[16,0])});
test('CORE_BT_491',({p,play})=>{play();eq(p.hand.length,2)});
test('WW_403',({p,s,q,play,end})=>{p.hand=[];play(undefined,q);end();q.hand=[code('CORE_CS2_029')];eq(E.cost(s,q,0),5);play('CORE_CS2_029',p);q.hand=[code('CORE_CS2_029')];eq(E.cost(s,q,0),4)});
test('JAIL_EVENT_101',({s,p,q,play,put})=>{play();play();assert(act(s,a=>a.type==='skill'));eq([q.hp,p.used],[22,true]);put('CS2_065',p);assert(!p.used)});
test('TTN_753',({s,p,q,put,play})=>{const t=put(undefined,q,6),b=put(undefined,q,8);assert(act(s,a=>a.type==='forge'));eq(c(p.hand[0]).code,'TTN_753t');play('TTN_753t',t);eq(t.hp+b.hp,4)});
test('WW_441',({s,p,q,put,play})=>{play();eq(p.hand.length,2)});
test('WW_092',({s,p,q,put,play,choose})=>{p.deck=['WW_044t','WW_441','CORE_CS2_029','TIME_053','TIME_053'].map(code);play();choose('CORE_CS2_029');eq([q.hp,p.hand.length,p.deck.length],[21,3,0])});
test('WW_354',({s,p,q,put,play})=>{const t=put(undefined,q,12);play(undefined,t);eq(t.hp,4)});
test('CORE_RLK_712',({s,p,q,play})=>{p.hand.push(code('TIME_053'));play();eq([p.corpses,c(p.hand[0]).atk,c(p.hand[0]).hp],[6,9,4])});
test('TTN_454',({s,p,q,play})=>{play(undefined,q);eq([q.deck.length,q.hp,p.xPlagues],[10,22,2])});
test('BE_284',({s,p,q,put,play})=>{const a=put(),b=put(),d=put();play(undefined,b);eq([a.hp,b.hp,d.hp],[3,1,3])});
test('CORE_EDR_002',({s,p,q,put,play})=>{const t=put('RLK_503',p);play(undefined,t);assert(t.poison)});
test('YOG_513',({s,p,q,put,play})=>{const t=put('RLK_503',p);play(undefined,t);eq(p.board.length,2)});
test('BE_553t',({s,p,q,put,play,end})=>{const t=put('TTN_719t1',p);play(undefined,t);assert(t.rush);end();eq(p.board.length,0)});
test('CORE_EX1_287',({s,p,q,play,end})=>{play();end();play('CORE_CS2_029',p);eq([p.hp,p.secrets.length],[25,0])});
test('CORE_EX1_289',({s,p,q,play,end,put})=>{play();end();put(undefined,q);assert(act(s,a=>a.type==='attack'&&a.target===0));eq([p.hp,p.armor,p.secrets.length],[25,1,0])});
test('CORE_EX1_610',({s,p,q,play,end,put})=>{play();end();put(undefined,q);assert(act(s,a=>a.type==='attack'&&a.target===0));eq([q.hp,p.secrets.length],[23,0])});
test('WW_422',({s,p,q,play,end})=>{play();end();play('CORE_CS2_029',p);eq([p.secrets.length,c(p.hand[0]).cost],[0,0])});
test('DEEP_000',({s,p,q,put,play,end})=>{put(undefined,p);play();end();end();eq([p.board.length,p.secrets.length],[2,0])});
test('CORE_LOOT_101',({p,q,play,end})=>{play();end();play('TIME_053');eq([p.secrets.length,q.hp,q.board.length],[0,21,0])});
test('CORE_EX1_611',({s,p,q,play,end,put})=>{play();end();put(undefined,q);assert(act(s,a=>a.type==='attack'&&a.target===0));eq([p.secrets.length,q.board.length,p.hp,c(q.hand.at(-1)).cost],[0,0,25,5])});
test('CORE_RLK_567',({s,p,q,play})=>{assert(!E.actions(s).some(a=>a.type==='play'));play('CORE_CS2_029',q);eq(c(p.hand[0]).code,'CORE_CS2_029');play('CORE_EX1_169');eq(c(p.hand[0]).code,'CORE_EX1_169')});
test('CORE_EX1_145',({s,p,q,play})=>{p.hand.push(code('CORE_CS2_029'));play();eq(E.cost(s,p,0),2);play('CORE_CS2_029',q);p.hand=[code('CORE_CS2_029')];eq(E.cost(s,p,0),4)});
test('WW_393',({s,p,q,put,play})=>{play(undefined,put());eq(c(p.hand[0]).payload,5);const t=put(undefined,q,6);play('WW_393t',t);eq(t.hp,1)});
test('WW_395',({s,p,q,put,play})=>{play(undefined,p);eq(c(p.hand[0]).payload,3);play('WW_395t',q);eq(q.hp,28)});
test('BE_221',({s,p,q,put,play})=>{play();eq(c(p.hand[0]).cost,1);play('CORE_EX1_302',put());eq(p.hand.length,2)});
test('WW_052',({p,q,play})=>{play();eq([p.board.length,c(p.hand[0]).payload],[7,3])});
test('CORE_REV_990',({s,p,q,put,play})=>{const t=put();play();assert(act(s,a=>a.type==='location'&&a.target===t.uid));eq([t.hp,t.atk],[4,9])});
test('CORE_BT_781',({s,p,play})=>{play();const d=p.weapon.durability;E.damage(s,p,9);eq([p.hp,p.weapon.durability],[25,d-1])});
test('CORE_RLK_086',({s,p,q,put,play})=>{play();const t=put(undefined,q,1);p.weapon.durability=1;assert(act(s,a=>a.type==='attack'&&a.target===t.uid));eq(p.board.length,1)});
test('LOOT_222',({s,p,q,put,play})=>{play();const t=put();assert(act(s,a=>a.type==='attack'&&a.target===t.uid));eq(p.hp,25)});
test('CORE_EX1_323',({s,p,q,play})=>{play();eq([p.weapon.atk,p.weapon.durability,E.skillFor(p).name],[3,8,'地狱火！']);assert(act(s,a=>a.type==='skill'));eq([p.board[0].atk,p.board[0].hp],[6,6])});
test('CATA_EVENT_110t2',({s,p,q,play})=>{p.hand.push(code('CATA_EVENT_110t5'),code('CATA_EVENT_110t6'));play(undefined,q);eq([q.hp,p.armor,p.board.length],[17,12,1])});
test('TLC_EVENT_400',({s,p,q,play,choose})=>{play();for(let i=0;i<3;i++)play('RLK_503');choose();choose();assert(!p.sideQuest);assert(c(p.hand[0]).hp>0)});
test('BE_250',({s,p,q,play,end,choose})=>{p.deck=[code('TIME_053'),code('CORE_CS2_029')];play();end();end();choose('BE_250t2');eq(c(p.hand[0]).code,'TIME_053')});
test('TTN_932',({s,p,q,play,put,choose})=>{
 const ally=put(undefined,p);assert(!E.actions(s).some(a=>a.type==='play'));const a=put();put();play(undefined,ally);
 assert(act(s,a=>a.type==='choose'&&a.index===1));eq([p.board.length,q.board.map(v=>v.uid)],[0,[a.uid]]);
});
test('END_027',({s,p,play,choose})=>{play();eq(s.choice.ids.length,3);for(const id of s.choice.ids){const x=c(id);assert(x.darkGift&&x.tribes.includes('龙')&&x.group==='起始牌组补充')}choose();eq(p.hand.length,1)});
test('BE_302',({s,p,q,play,put,choose})=>{const t=put();play(undefined,q);choose();eq([t.hp,q.hp,p.overload],[3,23,1])});
test('TTN_950',({s,p,play,end})=>{end();end();eq(c(p.hand[0]).code,'TTN_950');end();end();eq(c(p.hand[0]).code,'TTN_950t3');play('TTN_950t3');eq(p.board.map(u=>[u.atk,u.hp]),[[2,2],[2,2]])});
test('BE_780',({s,p,play})=>{play();assert(!E.actions(s).some(a=>a.type==='location'));p.history.push(...[0,1,2].map(i=>E.cards.find(x=>x.code!=='BE_780'&&x.runes?.[i]>0).id));assert(act(s,a=>a.type==='location'));eq(c(E.crew(p)[0].id).cost,5)});
console.log('Passed',n);
