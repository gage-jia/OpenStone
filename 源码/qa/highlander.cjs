'use strict';
// Run against the offline engine, including imported collection prints.
const assert=require('node:assert/strict'),E=require('../exp-engine.cjs');
const C=E.byCode,id=k=>C(k).id,code=n=>E.card(n)?.code;
const main=['JAIL_384','WW_0700','WW_337','WW_824','WW_815','WW_392','WW_401','DEEP_020','DEEP_037','WW_010','LOE_011','EX1_116','ETC_080','CS2_029','CS2_025'];
const specs=E.library.filter(c=>c.text?.includes('没有相同的牌'));
assert.equal(specs.length,24);
let s,p,q;
function fresh(duplicate=false,mode='狂野'){
 const keys=duplicate?[...main,'CORE_EX1_116']:main;
 const d={cl:'法师',name:'宇宙判定测试',idx:999,total:keys.length,main:keys.map(k=>[k,1]),
   side:['EX1_116','CS2_029','CS2_025'].map(k=>[k,1,'ETC_080'])};
 s=E.constructedMatch(mode,d,d,{seed:1000,first:0});
 E.mulligan(s,[]);[p,q]=s.p;
 assert.equal(p.startingCards.filter(k=>code(k)==='WW_0700').length,2);
 // Hogger has already doubled the legendaries, before any synthetic
 // post-draw fixture is installed. Check the opening exactly as dealt.
 assert(p.deck.some((k,i)=>p.deck.indexOf(k)!==i));
 p.hand=[id('WW_0700'),id('LOE_011')];p.follow=[];
 assert.equal(E.handHighlight(s,p,0),!duplicate);
 assert.equal(E.handHighlight(s,p,1),false);
 for(const v of s.p){
   v.hand=[];v.board=[];v.follow=[];v.mana=v.maxMana=v.cap=70;
   v.hp=10;v.maxHp=30;v.deck=[id('EX1_116')];
 }
 s.active=0;s.choice=null;s.pending=[];
 if(!duplicate)p.deck.push(E.modifyCard(id('CORE_EX1_116'),{cost:-1}));
}
function act(type,test=()=>true){
 const a=E.actions(s).find(a=>a.type===type&&test(a));
 assert(a,'missing '+type+' '+(s.choice?.title||'')+' '+p.hand.map(code).join());
 assert(E.act(s,a),'rejected '+JSON.stringify(a));
}
function play(k){p.hand.unshift(id(k));act('play',a=>a.index===0)}
function save(){s=JSON.parse(JSON.stringify(s));[p,q]=s.p}
for(const mode of ['标准','狂野'])for(const duplicate of [false,true]){
 fresh(duplicate,mode);save();
 for(const c of specs){
   p.hand=[c.id];
   assert.equal(E.handHighlight(s,p,0),c.text.includes('套牌')?!duplicate:duplicate,c.code+' '+mode);
 }
}
for(const duplicate of [false,true]){
 fresh(duplicate);
 E.summon(s,q,C('TIME_053'));
 E.summon(s,q,C('CFM_621_m2'),2);
 q.board.push({location:true,hp:2,uid:s.next++,side:1,id:id('WW_824t')});
 play('WW_0700');
 assert.equal(q.board.some(u=>code(u.id)==='TIME_053'),duplicate);
 assert(q.board.some(u=>u.location));assert(q.board.some(u=>u.dormant));
 assert.match(code(p.powerOverride),/^WW_0700p/);
 fresh(duplicate);play('DEEP_020');assert.equal(!!p.deepBrann,!duplicate);
 fresh(duplicate);play('WW_010');assert.equal(code(p.weapon?.id)==='WW_010t',!duplicate);
 fresh(duplicate);play('WW_824');assert.equal(p.board.some(u=>code(u.id)==='WW_824t'),!duplicate);
 fresh(duplicate);play('WW_337');assert.equal(p.hand.length,duplicate?0:1);
 fresh(duplicate);play('WW_392');assert.equal(p.board.length,duplicate?1:3);
 fresh(duplicate);play('DEEP_037');assert.equal(!!s.choice,!duplicate);
 fresh(duplicate);q.hand=[id('CFM_621_m4')];play('WW_401');assert.equal(q.hand.length,duplicate?1:0);
 fresh(duplicate);play('WW_815');assert.equal(q.hp<10,!duplicate);
 for(const k of ['LOE_011','CORE_LOE_011']){
   fresh(duplicate);play(k);assert.equal(p.hp,duplicate?30:10);
 }
 fresh(duplicate);play('CFM_020');save();assert.equal(E.skillFor(p).cost,duplicate?0:2);
 fresh(duplicate);E.summon(s,q,C('CFM_621_m3'));play('CFM_687');p.hand=[id('CS2_025'),id('CS2_025')];
 assert.equal(E.cost(s,p,0),duplicate?0:2);
 act('play',a=>a.index===0);assert.equal(E.cost(s,p,0),2);
 for(const k of ['CFM_750','WON_324']){
   fresh(duplicate);p.hand=[id('CFM_621_m4'),id('CS2_025'),id('CFM_621_m2')];play(k);
   assert.equal(p.board.length,duplicate?3:1);assert.equal(p.hand.length,duplicate?1:3);
 }
 fresh(duplicate);play('DRG_089');assert.equal(p.hand.length,duplicate?2:0);
 assert(p.hand.every(k=>E.card(k).cost===0&&code(k)!=='DRG_089'));
 fresh(duplicate);p.hand=[id('CS2_029')];play('ULD_139');assert.equal(p.hand.length,duplicate?2:1);
 fresh(duplicate);play('ULD_156');assert.equal(p.board.some(u=>code(u.id)==='ULD_156t3'),duplicate);
 fresh(duplicate);E.summon(s,q,C('CFM_621_m2'));play('ULD_238');
 assert.equal(q.board.length,duplicate?0:1);assert.equal(q.hp,10);
 fresh(duplicate);play('UNG_851');assert.equal(p.hand.length,duplicate?1:0);
 assert.equal(p.deck.some(k=>code(k)==='UNG_851t1'),!duplicate);
 if(duplicate){act('play');assert.equal(p.hand.length,5);assert(p.hand.every(n=>code(n).startsWith('UNG_')))}
 fresh(duplicate);E.summon(s,q,C('CFM_621_m3'));play('WON_066');assert.equal(!!s.choice,duplicate);
 if(duplicate){
   const n=s.choice.ids[0];act('choose',a=>a.index===0);assert.equal(code(p.hand[0]),code(n));
   assert.equal(q.board[0]?.hp||0,Math.max(0,8-E.card(n).cost));assert.equal(p.board[0].hp,C('WON_066').hp);
 }
 for(const k of ['CFM_621','ULD_003','ULD_500']){
   fresh(duplicate);play(k);assert.equal(!!s.choice,duplicate,k);
 }
}
for(const [tier,cost] of [1,5,10].entries()){
 fresh(true);play('CFM_621');act('choose',a=>a.index===tier);
 act('choose');save();act('choose');save();
 const c=E.card(p.hand[0]);assert.equal(c.cost,cost);
 assert.equal(c.components.length,2);assert.notEqual(c.components[0].id,c.components[1].id);
 assert.equal(E.card(E.modifyCard(c,{cost:-1})).text,c.text);
 act('play');
}
console.log('PASS: 9 submitted-list and 15 live-deck checks, Hogger, ETC, alternate prints, saves and actual card plays.');
