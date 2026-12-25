// End-to-end checks through the same legal actions used by drag/drop and by AI.
// Run with node qa/exp-units-rules.cjs from the source tree.
const {fresh,c,act,E}=require('./exp-units.cjs');
const check=require('node:assert/strict');
const {equal:eq,deepEqual:list}=check;
let count=0,failures=0;
const scenario=(name,fn)=>{
 const s=fresh(),[p,q]=s.p;
 const hand=(...codes)=>codes.forEach(k=>E.give(s,p,c(k)));
 const play=(i=0,target=null,pos)=>act(s,{type:'play',index:i,target:target?.uid??target,pos});
 const deploy=(k,t=null,pos)=>{hand(k);play(p.hand.length-1,t,pos)};
 const pick=(n=0)=>act(s,{type:'choose',index:n});
 const tryPlay=(index=0)=>E.actions(s).filter(a=>a.type==='play'&&a.index===index);
 const summon=(owner,k)=>E.summon(s,owner,c(k));
 const hit=(u,t)=>act(s,{type:'attack',from:u.uid,target:t.uid});
 const rounds=n=>{for(let i=0;i<n;i++){act(s,{type:'end'});act(s,{type:'end'})}};
 try{fn({s,p,q,play,deploy,hand,pick,tryPlay,summon,hit,rounds});count++}
 catch(e){console.error(name,e.stack);failures++}
};
const stats=u=>[u.atk,u.hp];
scenario('身材及护盾、吸血、潜行等初始关键词',()=>{
 const keys={TAUNT:'guard',STEALTH:'stealth',MEGA_WINDFURY:'windfury',WINDFURY:'windfury',RUSH:'rush',MAGNETIC:'magnetic',CHARGE:'haste',DIVINE_SHIELD:'shield',LIFESTEAL:'lifesteal',POISONOUS:'poison',TRADEABLE:'tradeable',ELUSIVE:'elusive',REBORN:'reborn'};
 for(const unit of E.cards.filter(x=>x.type==='unit')){
   check(unit.hp>0&&unit.atk>=0,unit.code);
   for(const m of unit.mechanics||[])if(keys[m])check(unit[keys[m]],unit.code+' '+m);
 }
});
scenario('坦克战团复制与亡语',({s,p,q,deploy})=>{
 deploy('BE_550');eq(p.board.length,3);p.board.forEach(u=>u.hp=0);E.settle(s);eq(q.armor,11);eq(p.board.length,0)
});
scenario('火羽凤凰和冰川裂片指向过滤',({p,q,play,hand,tryPlay,summon})=>{
 const v=summon(p,'TTN_471'),w=summon(q,'TTN_711');
 hand('CORE_UNG_084','CORE_UNG_205');
 list(Array.from(tryPlay(),a=>a.target).sort(),[p.uid,q.uid,v.uid,w.uid].sort());
 list(Array.from(tryPlay(1),a=>a.target).sort(),[q.uid,w.uid].sort());
 play(0,w);eq(w.hp,2);play(0,q);check(q.frozen)
});
scenario('王牌猎人只允许高攻击力随从',({p,q,play,hand,tryPlay,summon})=>{
 const w=summon(q,'TTN_724');summon(p,'BE_550');hand('CORE_EX1_005');
 list(Array.from(tryPlay(),a=>a.target),[w.uid]);play(0,w);eq(q.board.length,0)
});
scenario('石头穴居人的存活条件',({p,q,deploy,summon})=>{
 const w=summon(q,'TTN_724');deploy('BE_994',w);eq(w.hp,2);eq(p.board[0].hp,c('BE_994').hp+6);check(p.board[0].guard)
});
scenario('托维尔受击抽牌',({p,q,summon,hit})=>{
 const t=summon(q,'TTN_711'),v=summon(p,'TTN_733');hit(v,t);eq(q.hand.length,1)
});
scenario('机械磁力合体、顺劈、手牌增益',({p,q,deploy,hand,summon,hit})=>{
 const a=summon(q,'TTN_471'),w=summon(q,'TTN_711'),b=summon(q,'TTN_471'),v=summon(p,'TTN_852');
 v.ready=true;v.fresh=false;
 deploy('TTN_471',null,0);eq(p.board.length,1);eq(v.atk,3);
 hand('BE_550');hit(v,w);check(a.hp<=0&&b.hp<=0);eq(w.hp,2);list(stats(E.card(p.hand[0])),[4,4])
});
scenario('磁力潜行持续一回合',({p,deploy,summon,rounds})=>{
 const v=summon(p,'TTN_852');deploy('TTN_923',null,0);check(v.stealth);rounds(1);check(!v.stealth)
});
scenario('锻造后磁力附加回合结束复制',({s,p,deploy,summon})=>{
 summon(p,'TTN_852');deploy('TTN_730t',null,0);eq(p.board.length,1);act(s,{type:'end'});eq(p.board.length,2)
});
scenario('火焰法术与狂野炎术师',({p,q,deploy})=>{
 deploy('CORE_NEW1_020');deploy('CORE_CS2_029',q);eq(p.board[0].hp,c('CORE_NEW1_020').hp-1);eq(q.armor,14)
});
scenario('友方圣盾破裂强化手牌',({s,p,deploy,hand})=>{
 deploy('CORE_SW_047');hand('BE_550');E.damage(s,p.board[0],2);list(stats(E.card(p.hand[0])),[8,8])
});
scenario('石心之王重复召唤土灵',({s,p,summon})=>{
 for(let i=0;i<2;i++){const v=summon(p,'TTN_900');v.hp=0;E.settle(s)}
 list(Array.from(p.board,stats),[[2,2],[4,4]])
});
scenario('星界自动机互相强化',({p,summon})=>{
 summon(p,'TTN_401');summon(p,'TTN_401');list(Array.from(p.board,stats),[[2,3],[2,3]])
});
scenario('晶石雕像抽四张唤醒',({s,p,deploy})=>{
 deploy('TTN_840');const u=p.board[0];E.draw(s,p,3);check(u.dormant);E.draw(s,p);check(!u.dormant&&u.ready)
});
scenario('矿车巡逻兵过载及上回合元素条件',({p,deploy})=>{
 deploy('WW_326');eq(p.overload,2);p.previousCards=[c('TTN_479').id];deploy('WW_326');eq(p.overload,2)
});
scenario('培育腔掘洞者只生成其他职业幼虫',({p,deploy})=>{
 deploy('BE_720');const t=E.card(p.hand[0]);check(t.code.startsWith('BE_720t'));eq(t.cost,1);check(!t.jobs.includes(p.job))
});
scenario('日斑巨龙快枪与吸血',({p,q,deploy})=>{
 p.hp=30;deploy('WW_434',q);eq(q.armor,14);eq(p.hp,36)
});
scenario('日斑巨龙跨回合失去快枪',({q,hand,rounds,tryPlay,play})=>{
 hand('WW_434');rounds(1);eq(tryPlay()[0].target,null);play();eq(q.armor,20)
});
scenario('棘尾幼龙手牌需要另一张龙',({q,hand,summon,tryPlay,play})=>{
 const t=summon(q,'TTN_711');hand('WW_820');eq(tryPlay()[0].target,null);hand('WW_434');eq(tryPlay()[0].target,t.uid);play(0,t);eq(q.board.length,0)
});
scenario('锻造手牌强化，普通牌及法术不变',({s,p,hand,play})=>{
 hand('YOG_525','BE_550','CORE_CS2_029');act(s,{type:'forge',index:0});check(p.xForged);play();
 list(stats(E.card(p.hand[0])),[5,5]);eq(E.card(p.hand[1]).code,'CORE_CS2_029')
});
scenario('风暴巨人重复锻造',({s,p,hand})=>{
 hand('TTN_724');for(let n=6;n>=0;n-=2){act(s,{type:'forge',index:0});eq(E.cost(s,p,0),n)}
});
scenario('独眼突击者锻造',({s,p,hand,play})=>{
 hand('TTN_042');act(s,{type:'forge',index:0});list(stats(E.card(p.hand[0])),[6,5]);play();check(p.board[0].rush)
});
scenario('伊格尼斯三次选择后装备武器',({s,p,deploy,pick,play,tryPlay})=>{
 p.xForged=true;deploy('TTN_751');for(const step of ['base','part','ability']){eq(s.choice?.xChoice,step);pick()}
 const crafted=JSON.parse(JSON.stringify(p.follow.find(m=>m.kind?.xWeapon)?.kind.xWeapon));
 play(0,tryPlay()[0].target);list(JSON.parse(JSON.stringify(p.weapon.xWeapon)),crafted);eq(p.weapon.durability,[2,4,6][crafted.n])
});
scenario('腐蚀触发前后',({s,p,hand,play})=>{
 hand('BE_EVENT_104','BE_EVENT_104','TTN_724');play();check(!s.choice);check(!E.card(p.hand[0]).handActive);
 play(1);check(E.card(p.hand[0]).handActive);play();eq(s.choice.ids.length,3);
 check(s.choice.ids.every(k=>E.card(k).name.startsWith('已腐蚀')))
});
scenario('迅猛龙先锋回溯及黑暗之赐',({s,p,deploy,pick})=>{
 deploy('CORE_EDR_004_2026');eq(s.choice.mode,'rewind');pick();check(s.choice.ids.every(i=>E.card(i).tribes.some(t=>t==='野兽'||t==='全部')));pick();check(E.card(p.hand[0]).darkGift)
});
scenario('纯净圣母第二页选择第四张',({s,p,hand,deploy,pick})=>{
 hand(...Array(7).fill('TTN_724'));deploy('BE_036');pick(3);eq(s.choice.offset,3);pick();
 list(Array.from(p.hand,(_,i)=>E.cost(s,p,i)),[6,5,4,3,4,5,6])
});
scenario('秘典翻译官两回合自动解译',({p,hand,rounds})=>{
 hand('BE_327');rounds(1);eq(E.card(p.hand[0]).code,'BE_327');rounds(1);check(c('BE_327').links.includes(E.card(p.hand[0]).code))
});
for(const k of ['TSC_052','TIME_704'])scenario(k+' 小学生及所学法术',({s,p,deploy,pick,tryPlay,play})=>{
 deploy(k);const spell=E.card(s.choice.ids[0]);eq(spell.type,'spell');check(k==='TIME_704'?spell.cost>=7:spell.cost<=3);
 pick();const student=E.card(p.hand[0]);eq(student.payload,spell.id);eq(student.code,k+'t');play(0,tryPlay()[0].target)
});
scenario('歌唱明星双派系战吼',({p,q,deploy})=>{
 deploy('VAC_449t');eq(q.armor,14);eq(p.hand.length,2)
});
scenario('许愿井识别开局和衍生两种幸运币',({s,p,deploy,play})=>{
 for(const id of [2016,7016,E.modifyCard(2016,{setCost:1})]){
   eq(E.card(id).code,'GAME_005');check(E.sameCard(id,c('GAME_005')))
 }
 deploy('WW_415');deploy('GAME_005');E.give(s,p,2016);play(1);eq(p.hand.length,2);
 for(const k of p.hand){const t=E.card(k);eq(t.cost,1);eq(t.rarity,3);check(!t.jobs.includes(p.job)&&!t.jobs.includes('中立'))}
});
scenario('磁力赋予突袭',({s,p,q,summon,deploy})=>{
 const v=summon(p,'TTN_852'),w=summon(q,'TTN_711');deploy('TTN_087',null,0);
 check(v.rush&&v.ready);check(E.actions(s).some(a=>a.type==='attack'&&a.from===v.uid&&a.target===w.uid))
});
scenario('抽到四名冰霜霸主立即召唤且补抽',({s,p,deploy})=>{
 p.deck=[];deploy('TTN_083');eq(p.deck.length,4);p.deck.unshift(c('BE_550').id);E.draw(s,p);
 eq(p.board.length,5);eq(p.hand.length,1);eq(E.card(p.hand[0]).code,'BE_550')
});
for(const x of E.cards.filter(x=>x.type==='unit'&&x.target))scenario('指向战吼 '+x.code,({s,p,q,summon,deploy,tryPlay,play,hand})=>{
 s.active=1;E.give(s,q,c('BE_561'));play();s.active=0;
 deploy('BE_561');
 const ally=[summon(p,'TTN_950t2'),summon(p,'TTN_852'),summon(p,'HERO_11bpt')];
 const enemy=[summon(q,'TTN_711'),summon(q,'TTN_724'),summon(q,'HERO_11bpt')];
 const ownLocation=p.board[0],enemyLocation=q.board[0];
 p.armor=0;E.damage(s,p,1);E.damage(s,enemy[0],1);
 p.weapon={id:c('TOY_810').id,name:'画师的美德',atk:2,durability:3};
 p.turnCards=[c('CORE_CS2_029').id];p.xDigs=2;
 hand(x.code,'CORE_CS2_029','WW_434');
 const characters=[...ally,...enemy,p,q],targets=Array.from(tryPlay(),a=>a.target);
 const byType={any:characters,unit:[...ally,...enemy],ally,enemy,foe:[...enemy,q],location:[ownLocation]};
 const special={
   RLK_958:[ally[2]],YOG_501:[enemy[0]],CS3_022:characters,CORE_EX1_134:characters,WW_413:enemy,
   CATA_EVENT_002:byType.unit,TTN_457:characters,TTN_927:[ally[0]],CORE_REV_023:[enemyLocation],TIME_614:enemy,
   DEEP_024:characters,WW_906:characters,VAC_341:enemy.filter(v=>v.atk<=x.atk),WW_820:enemy,CORE_EX1_005:[enemy[1]],
   YOG_527:characters,CORE_BOT_576:ally,TIME_435:enemy.filter(v=>v.hp<=x.hp),WW_434:characters
 };
 const expected=special[x.code]||byType[x.target];
 check(expected?.length,'未定义目标期望值');list(targets.sort(),expected.map(v=>v.uid).sort());play(0,targets[0])
});
scenario('手牌攻击力变化更新断生鱿鱼战吼的可选目标',({s,p,q,summon,tryPlay})=>{
 const t=summon(q,'BE_850');E.give(s,p,E.modifyCard(c('VAC_341'),{atk:2}));eq(tryPlay()[0].target,t.uid)
});
for(const k of ['TTN_484','WW_428','TIME_040','TIME_052','TIME_013','TIME_861','TIME_704'])scenario('来自过去 '+k,({s,p,q,deploy})=>{
 p.previousCards=[c('TTN_479').id];deploy(k);
 if(k==='TIME_013')deploy('CORE_CS2_029',q);
 if(k==='TIME_040'||k==='TIME_052'){p.board[0].hp=0;E.settle(s)}
 const values=Array.from(s.choice?.ids??(k==='TIME_052'?p.board.map(v=>v.id):p.hand),E.card);
 eq(values.length,k==='TIME_040'||k==='TIME_052'?1:3);
 for(const face of values){
   check(face.legacy&&!E.cards.includes(face),'过去卡牌误混入选牌池');
   if(k==='TTN_484')check(face.hp>0&&face.rarity===3&&face.jobs.includes('牧师'));
   if(k==='WW_428')check(face.tribes.some(t=>t==='元素'||t==='全部'));
   if(k==='TIME_040')check(face.hp>0&&face.cost===5);
   if(k==='TIME_013')eq(face.spellSchool,'NATURE')
 }
});
scenario('原始石牙兽复制两侧亡语与被消灭的随从',({s,p,summon,deploy})=>{
 const victim=summon(p,'TTN_852');deploy('TTN_754',victim);summon(p,'CORE_LOOT_413');deploy('BE_731',null,1);
 const state=JSON.parse(JSON.stringify(s)),owner=state.p[0];owner.board[1].hp=0;E.settle(state);
 eq(owner.armor,23);check(owner.board.some(v=>E.card(v.id).code==='TTN_852'))
});
console.log({scenarios:count,failures});if(failures)process.exitCode=1;
