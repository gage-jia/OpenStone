'use strict';
// Test live actions and real previews, not a duplicate copy of the pool builder.
const assert=require('node:assert/strict');
const E=require('../源码/exp-engine.cjs');
const C=E.byCode,id=k=>C(k).id,base=c=>C(c.code)||c;
const standard=new Set(E.library.filter(c=>c.constructedPool?.includes('标准')).map(c=>c.name));
const historical=c=>base(c).constructedPool?.includes('狂野')&&!standard.has(c.name);
const classOf=(c,job)=>c.jobs.includes(job)||c.jobs.includes('中立');
const tribe=(c,t)=>c.tribes.includes(t)||c.tribes.includes('全部');
const spell=c=>c.type==='spell';
const deck=cl=>({main:[['TIME_053',30]],cl,total:30,side:[]});
const hand=p=>Array.from(p.hand,E.card);
const next=(s,index=0)=>E.act(s,{type:'choose',index});
function game(k,side=0,mode='狂野',seed=227){
 const job=C(k).jobs[0]==='中立'?'法师':C(k).jobs[0];
 const s=E.constructedMatch(mode,deck(side?'战士':job),deck(side?job:'战士'),{first:side,seed});
 E.mulligan(s,[]);
 for(const p of s.p){p.deck=Array(18).fill(id('TIME_053'));p.mana=p.maxMana=10;p.hand=[];p.follow=[]}
 const p=s.p[side],q=s.p[1-side];p.hand=[id(k)];
 return {s,p,q};
}
function play(s,index=0){
 const player=s.p[s.active],name=E.card(player.hand[index]).code;
 const a=E.actions(s).find(a=>a.type==='play'&&a.index===index);
 assert(a,name);E.act(s,a);
}
function choices(s,k,test,n=3){
 assert(s.choice,k);const all=Array.from(s.choice.ids,E.card);
 assert.equal(all.length,n,k);assert.equal(new Set(all.map(c=>c.name)).size,n,k);
 for(const c of all)assert(test(c),k+' → '+c.code+' '+c.name);
}
function kill(s,p,k){const u=p.board.find(v=>E.card(v.id).code===k);assert(u,k);E.damage(s,u,200);E.settle(s)}
for(const side of [0,1]){
 for(const [k,check] of Object.entries({
   TIME_857:c=>spell(c)&&c.spellSchool==='ARCANE'&&classOf(c,'法师'),
   END_027:c=>c.hp&&tribe(c,'龙')&&classOf(c,'牧师'),
   TTN_484:c=>c.hp&&c.rarity===3&&c.jobs.includes('牧师'),
   TIME_016:c=>tribe(c,'机械')&&c.jobs.includes('圣骑士'),
   TIME_704:c=>spell(c)&&c.cost>=7&&classOf(c,'德鲁伊'),
   MIS_700:c=>c.type==='weapon'&&c.jobs.includes('圣骑士'),
   GDB_857:c=>c.hp&&base(c).cost===10&&classOf(c,'德鲁伊'),
   VAC_336:c=>c.type==='hero'&&!classOf(c,'潜行者'),
   WW_428:c=>tribe(c,'元素')
 })){
   const {s,p}=game(k,side,C(k).constructedPool.includes('标准')?'标准':'狂野');
   if(k==='WW_428')p.previousCards=[id(k)];
   play(s);
   for(let n=0;n<(k==='TIME_857'?2:1);n++){
     choices(s,k,c=>historical(c)&&check(c));
     next(s);
     const picked=hand(p).at(-1);
     if(k==='TIME_857')assert.equal(picked.cost,Math.max(0,base(picked).cost-2));
     if(k==='GDB_857')assert.equal(picked.cost,1);
     if(k==='TIME_016')assert.equal(picked.atk,base(picked).atk+5);
     if(k==='TIME_704')assert(check(E.card(picked.payload)));
   }
 }
 for(const [k,count,check] of [
   ['CATA_EVENT_000',1,c=>c.mechanics.includes('COLOSSAL')],
   ['TIME_861',3,spell],['GIL_549',1,c=>c.hp&&c.rarity===3],
   ['NX2_001',2,c=>spell(c)&&c.jobs.includes('法师')&&c.cost===Math.max(0,base(c).cost-2)]
 ]){
   const {s,p}=game(k,side);play(s);
   assert.equal(p.hand.length,count,k);assert(hand(p).every(c=>historical(c)&&check(c)),k);
 }
 for(const k of ['ETC_349','TIME_052','TIME_040']){
   const {s,p}=game(k,side);play(s);kill(s,p,k);
   const c=k==='TIME_040'?hand(p)[0]:E.card(p.board[0]?.id);
   assert(c&&c.hp&&historical(c)&&(k==='TIME_052'||c.cost===5),k);
 }
 {
   const {s,p}=game('BE_EVENT_104',side,'标准');
   const c=E.library.find(c=>c.cost===4&&c.hp&&!c.text&&c.constructedPool?.includes('狂野'));
   p.hand.push(c.id);play(s,1);play(s);
   choices(s,'BE_EVENT_104',v=>v.text.startsWith('已腐蚀')&&v.parents.length>0);
 }
 {
   const {s,p}=game('TIME_013',side,'标准');
   play(s);p.hand=[id('TIME_857')];play(s);next(s);next(s);
   choices(s,'TIME_013',c=>historical(c)&&spell(c)&&c.spellSchool==='NATURE'&&classOf(c,'萨满祭司'));
 }
 {
   const {s,p}=game('WON_040',side);play(s);
   assert.equal(p.secrets.length,5);assert(p.secrets.every(i=>E.card(i).secret&&historical(E.card(i))));
   E.act(s,{type:'end'});E.act(s,{type:'end'});assert.equal(p.secrets.length,0)
 }
 {
   const {s,p}=game('WORK_043',side);
   p.deck=['GIL_549','GIL_827','TIME_052','TIME_040','TID_714'].map(id);
   play(s);
   assert.equal(p.board.length,4);assert.equal(p.deck.length,2);
   assert.equal(new Set(p.board.slice(1).map(u=>E.card(u.id).printSet)).size,3)
 }
 {
   const {s}=game('WON_053',side);
   play(s);choices(s,'WON_053',c=>C('WON_053').links.includes(c.code)&&c.type==='location')
 }
 {
   const {s,p}=game('VAC_432',side);
   play(s);choices(s,'VAC_432',c=>classOf(c,p.job)&&c.printSet==='黑暗帝国的统治')
 }
 {
   const {s,p}=game('TIME_063',side,'标准');
   play(s);p.hand=[id('BE_EVENT_104'),id('BE_859')];p.mana=20;
   const u=p.board[0];assert.equal(u.wakeTurns,5);play(s);assert.equal(u.wakeTurns,5);
   play(s);assert.equal(u.wakeTurns,4)
 }
 for(const k of ['EDR_273','DRG_028','REV_945','DAL_416','TRL_156','TTN_925','GDB_102','WW_411','YOG_410','TOY_514']){
   const mode=C(k).constructedPool.includes('标准')?'标准':'狂野';
   const {s,p}=game(k,side,mode);
   play(s);
   choices(s,k,c=>!classOf(c,p.job)&&base(c).constructedPool.includes(mode)&&
     (k!=='REV_945'||c.secret)&&(k!=='EDR_273'||c.mechanics.includes('CHOOSE_ONE')))
 }
 for(const k of ['AT_033','BRM_030','GIL_696','GIL_827','ETC_103','UNG_856','OG_330','WON_317']){
   const {s,p,q}=game(k,side);play(s);
   if(k==='OG_330'||k==='WON_317')kill(s,p,k);
   if(s.choice){choices(s,k,c=>c.jobs.includes(q.job));next(s)}
   const received=hand(p).filter(c=>c.code!==k);assert(received.length&&received.every(c=>c.jobs.includes(q.job)),k)
 }
}
console.log('Both players passed historical, latest set, linked locations, class and opponent generation tests.');
for(const side of [0,1]){
 for(const [k,test] of Object.entries({
   AV_710:(c,p)=>!classOf(c,p.job)&&c.hp&&c.mechanics.includes('DEATHRATTLE'),
   CFM_321:c=>c.jobs.some(j=>C('CFM_321').jobs.includes(j)),
   CFM_649:c=>c.jobs.some(j=>C('CFM_649').jobs.includes(j)),
   YOD_025:c=>c.jobs.includes('术士'),
   SW_059:c=>tribe(c,'机械'),BOT_539:c=>spell(c)&&c.cost>=5,
   DAL_608:c=>spell(c)&&c.cost<=3&&c.code!=='DAL_608',LOE_006:c=>c.mechanics.includes('DEATHRATTLE'),
   JAIL_123:c=>spell(c)&&c.cost>=5,WON_116:c=>c.hp&&c.guard,
   MIS_006:c=>tribe(c,'亡灵'),TRL_077:c=>c.hp&&c.mechanics.includes('BATTLECRY'),
   BT_115:spell,NX2_003:c=>tribe(c,'元素'),SW_065:spell,
   UNG_011:c=>c.secret,GIL_116:c=>c.secret,ETC_028:c=>c.secret,
   TSC_772:c=>['FIRE','NATURE','FROST'].includes(c.spellSchool),
   CATA_484:c=>spell(c)&&c.cost===1,TLC_334:c=>spell(c)&&c.cost>=8,
   TIME_446:c=>tribe(c,'恶魔')&&c.cost>=5,TOY_374:c=>c.hp&&c.cost===3
 })){
   const mode=C(k).constructedPool.includes('标准')?'标准':'狂野';
   const {s,p}=game(k,side,mode);p.previousCards=[id('TIME_857')];
   play(s);
   if(k==='TIME_446')E.act(s,E.actions(s).find(a=>a.type==='location'));
   choices(s,k,c=>test(c,p)&&base(c).constructedPool.includes(mode));
   next(s);
   if(k==='YOD_025'){choices(s,k,test);next(s);assert.equal(p.hand.length,2)}
   if(k==='JAIL_123')assert(p.follow.some(v=>v.kind?.wellSpell));
   if(k==='TSC_772')assert.equal(E.card(p.deck[0]).code,'TSC_772t');
   if(k==='TRL_077'){
     const c=hand(p)[0];assert.deepEqual([c.atk,c.hp,c.cost],[1,1,1]);
   }
   if(['GIL_116','UNG_011','ETC_028'].includes(k))assert.equal(p.secrets.length,1);
 }
 for(const k of ['VAC_335','WW_416','TLC_516','MIS_708','ULD_328','CATA_202','GDB_876','DEEP_022']){
   const mode=C(k).constructedPool.includes('标准')?'标准':'狂野';
   const {s,p}=game(k,side,mode);play(s);
   assert(p.hand.length,k);for(const c of hand(p))assert(!classOf(c,p.job)&&base(c).constructedPool.includes(mode),k+' -> '+c.code);
   if(k==='CATA_202')assert(hand(p)[0].mechanics.includes('SHATTER'))
 }
 for(const k of ['CORE_WON_145','WON_145']){
   const {s}=game(k,side,'狂野');play(s);
   const used=s.events.filter(v=>v.type==='play'&&v.id!==id(k)).map(v=>E.card(v.id));
   assert(used.length>0);assert(used.every(v=>v.constructedPool?.includes('标准')),k)
 }
 {
   const {s,p}=game('TOT_056',side);play(s);assert.equal(s.choice.mode,'rewind');next(s);
   assert(/^TOT_\d+$/.test(hand(p)[0]?.code))
 }
 {
   const {s,p}=game('TIME_707',side);play(s);assert(p.deck.every(i=>historical(E.card(i))&&E.card(i).mechanics.includes('CHOOSE_ONE')))
 }
}
console.log('Conditional, cross-class, event and explicit Standard pack generation passed.');
for(const side of [0,1]){
 {
   const {s,p}=game('TIME_444',side,'标准');play(s);
   p.hand=[id('TIME_444')];play(s);
   assert.equal(p.hand.length,1);assert(hand(p).every(c=>historical(c)&&tribe(c,'恶魔')))
 }
 {
   const {s,p}=game('TIME_711',side,'标准');play(s);
   assert.equal(p.board.length,2);
   assert(p.board.every(u=>historical(E.card(u.id))&&E.card(u.id).cost===1))
 }
 {
   const {s,p}=game('GDB_141',side);play(s);kill(s,p,'GDB_141');
   assert.equal(new Set(hand(p).map(c=>c.name)).size,3);assert(hand(p).every(c=>c.name.endsWith('圣契')))
 }
 {
   const {s,p,q}=game('MIS_701',side);
   for(const who of [p,q])E.summon(s,who,id('TIME_053'));
   play(s);
   for(const who of [p,q]){
     const c=E.card(who.board[0].id);assert(historical(c)&&c.hp&&c.rarity===3,'MIS_701')
   }
 }
 {
   const {s,p}=game('TOY_355',side);play(s);E.summon(s,p,id('TIME_053'));kill(s,p,'TIME_053');
   const c=hand(p)[0];assert(c&&historical(c)&&c.rarity===3&&tribe(c,'野兽'));
   assert.equal(c.cost,Math.max(0,base(c).cost-2))
 }
 {
   const {s,p}=game('UNG_851',side);play(s);
   assert(p.deck.includes(id('UNG_851t1')));
   p.hand=p.deck.splice(p.deck.indexOf(id('UNG_851t1')),1);
   play(s);assert.equal(p.hand.length,5);assert(hand(p).every(c=>c.code.startsWith('UNG_')))
 }
 {
   const {s,p}=game('TSC_643',side);p.hand.push(id('TIME_857'));play(s,1);next(s);next(s);play(s);
   choices(s,'TSC_643',c=>spell(c)&&classOf(c,p.job))
 }
 {
   const {s,p}=game('YOD_023',side);play(s);
   const options=s.choice.ids.map(E.card);
   assert(options[0].name.endsWith('跟班')&&tribe(options[1],'机械')&&tribe(options[2],'龙'))
 }
}
console.log('Historical weapon, combo, Librams, transformation, Beast death, Un’Goro pack and conditional Discover passed.');
