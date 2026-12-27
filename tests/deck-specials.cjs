'use strict';
const assert=require('node:assert/strict');
const E=require('../源码/exp-engine.cjs');
const id=code=>E.byCode(code).id;
const filler={main:[['TIME_053',30]],cl:'术士',total:30,side:[]};
const events=(s,type)=>Array.from(s.events).filter(e=>e.type===type);
const incoming=s=>events(s,'deckIn').map(e=>[e.side,E.card(e.id).code,e.value,e.placement]);
const drawChain=(s,p,...codes)=>{
 s.events=[];
 p.deck=codes.map(id).reverse();
 E.draw(s,p);
 return events(s,'draw').filter(e=>e.cast);
};
function start(side,code,slots=7){
 const s=E.constructedMatch('狂野',filler,filler,{first:side,seed:641});
 E.mulligan(s,[]);
 for(const p of s.p){
   p.deck=Array(10).fill(id('TIME_053'));p.hand=[];p.mana=p.maxMana=10;
 }
 const p=s.p[side];
 for(let i=slots;i<7;i++)E.summon(s,p,id('TIME_053'));
 p.hand.push(id(code));
 const a=E.actions(s).find(a=>a.type==='play'&&a.index===0);
 assert(a,code);E.act(s,a);
 return s;
}
for(const side of [0,1]){
 const other=1-side;
 {
   const s=start(side,'DRG_320'),p=s.p[side];
   assert.deepEqual(incoming(s),[[side,'DRG_320t',7,'shuffle']]);
   assert.equal(p.deck.filter(i=>i===id('DRG_320t')).length,7);
   const casts=drawChain(s,p,...Array(7).fill('DRG_320t'),'TIME_053');
   assert.equal(casts.length,7);assert.equal(p.hand.length,1);
   assert.equal(p.board.length,7);assert.equal(casts.at(-1).effectCount,0);
   for(const u of p.board.slice(1)){
     const c=E.card(u.id);
     assert(!c.code.endsWith('EX1_560'));assert(c.tribes.some(t=>t==='龙'||t==='全部'));
   }
 }
 {
   const s=start(side,'ONY_034'),q=s.p[other];
   assert.deepEqual(incoming(s),[[other,'ONY_034t',3,'shuffle']]);
   q.fatigue=2;
   drawChain(s,q,'ONY_034t','ONY_034t','ONY_034t','TIME_053');
   assert.deepEqual(events(s,'damage').map(e=>e.value),[3,4,5]);
   assert.equal(q.hp,18);assert.equal(q.fatigue,5);assert.equal(q.hand.length,1);
   E.draw(s,q);assert.equal(q.hp,12);assert.equal(q.fatigue,6);
 }
 {
   const s=start(side,'MAW_005'),q=s.p[other];
   assert.deepEqual(incoming(s),[[other,'MAW_005t',3,'shuffle']]);
   drawChain(s,q,'MAW_005t','MAW_005t','TIME_053');
   assert.equal(q.overload,4);assert.equal(q.hand.length,1);
   assert.equal(s.p[side].overload,0);
   q.deck.push(id('TIME_053'));E.act(s,{type:'end'});
   assert.equal(q.mana,6);assert.equal(q.overload,0);
 }
 {
   const s=start(side,'LOOT_526'),p=s.p[side],q=s.p[other];
   assert.deepEqual(incoming(s),[[other,'LOOT_526t',3,'shuffle']]);
   assert(p.board[0].dormant);assert(!E.crew(p).length);
   drawChain(s,p,'LOOT_526t','TIME_053');assert(!('candlesLeft' in p.board[0]));
   drawChain(s,q,'LOOT_526t','LOOT_526t','TIME_053');
   assert(p.board[0].dormant);assert.equal(p.board[0].candlesLeft,1);
   const saved=JSON.parse(JSON.stringify(s));
   drawChain(saved,saved.p[other],'LOOT_526t','TIME_053');
   const woken=saved.p[side].board[0];
   assert(!woken.dormant);assert.equal(events(saved,'awaken')[0].target,woken.uid);
   assert.equal(woken.atk,20);assert.equal(woken.hp,20);
   saved.events=[];
   assert(E.summon(saved,saved.p[side],id('LOOT_526')).dormant);
   assert.equal(incoming(saved).length,0);
 }
 {
   const s=start(side,'TRL_541'),p=s.p[side],q=s.p[other];
   assert.equal(incoming(s).length,0);
   E.damage(s,p.board[0],6);E.settle(s);
   assert.deepEqual(incoming(s),[[side,'TRL_541t',1,'shuffle'],[other,'TRL_541t',1,'shuffle']]);
   // Even an all-Blood pile completes its replacement draw (fatigue)
   // before the first returned Blood becomes available.
   drawChain(s,q,'TRL_541t','TRL_541t');
   assert.deepEqual(events(s,'damage').map(e=>e.value),[3,3,1]);
   assert.equal(q.fatigue,1);assert.equal(q.deck.length,4);
   assert.deepEqual(incoming(s),[[other,'TRL_541t',4,'shuffle']]);
   assert.equal(s.events.at(-1).type,'deckIn');
   assert(!q.xReturnPlagues);
   p.armor=200;
   drawChain(s,p,...Array(60).fill('TRL_541t'));
   assert.equal(p.deck.length,60);assert.equal(p.armor,19);
   assert.deepEqual(incoming(s),[[side,'TRL_541t',60,'shuffle']]);
 }
 {
   const s=start(side,'TSC_912'),p=s.p[side];
   assert.deepEqual(incoming(s),[[side,'TSC_912t',1,'bottom']]);
   assert.equal(p.deck[0],id('TSC_912t'));
   assert.equal(p.board.length,2);
   assert(p.board.every(u=>u.id===id('TSC_912t3')&&u.stealth));
   drawChain(s,p,'TSC_912t','TIME_053');
   assert.equal(p.board.length,4);
   assert(p.board.slice(2).every(u=>u.id===id('TSC_912t2')&&u.stealth&&u.atk===3&&u.hp===3));
   const full=start(side,'TSC_912',1);
   assert.equal(full.p[side].board.length,7);
   assert.equal(full.p[side].deck[0],id('TSC_912t'));
 }
}
console.log('Ysera, Agony, Framester, Darkness, Hakkar and Azsharan Vessel passed for both sides.');
function duel(side,code,mine=['TIME_053'],theirs=['CS2_171']){
 const s=E.constructedMatch('狂野',filler,filler,{first:side,seed:641});
 E.mulligan(s,[]);
 const p=s.p[side],q=s.p[1-side];
 p.deck=mine.map(k=>typeof k==='number'?k:id(k));q.deck=theirs.map(id);
 p.hand=[id(code)];p.mana=p.maxMana=10;p.hp=5;
 const a=E.actions(s).find(a=>a.type==='play'&&a.index===0&&(a.target==null||a.target===p.uid));
 assert(a,code);E.act(s,a);
 return {s,p,q,events:events(s,'joust')};
}
for(const side of [0,1]){
 const win=duel(side,'AT_058');
 assert.equal(win.events.length,1);
 assert.equal(win.events[0].mine,id('TIME_053'));assert.equal(win.events[0].theirs,id('CS2_171'));
 assert.equal(win.p.hand[0],id('TIME_053'));assert.equal(win.q.deck.length,1);
 const cheap=E.modifyCard(id('TIME_053'),{setCost:0});
 assert.equal(duel(side,'AT_058',[cheap]).p.hand[0],cheap);
 const tie=duel(side,'AT_058',['CS2_171']);
 assert.equal(tie.p.hand.length,0);assert.equal(tie.events[0].won,false);
 assert.equal(duel(side,'AT_108',['CS2_029']).events.length,0);
 const sole=duel(side,'AT_108',['CS2_171'],[]);
 assert.equal(sole.events[0].theirs,0);assert(sole.p.board[0].haste&&sole.p.board[0].ready);
 const shield=duel(side,'AT_112').p.board[0];assert(shield.shield&&shield.guard);
 assert.equal(duel(side,'AT_104').p.hp,12);
 assert.equal(duel(side,'AT_077').p.weapon.durability,3);
 assert.equal(duel(side,'AT_133').p.board[0].atk,2);
 const knight=duel(side,'AT_128');assert(!knight.events.length);
 E.damage(knight.s,knight.p.board[0],12);E.settle(knight.s);
 assert.equal(knight.p.hand[0],id('AT_128'));
 for(const code of ['WON_320','AT_048']){
   assert.equal(duel(side,code).p.hp,21);
   assert.equal(duel(side,code,[]).p.hp,13)
 }
 const raven=duel(side,'LOOT_170',['CS2_029','TRL_541'],['CS2_024','TRL_541']);
 assert.equal(raven.p.hand[0],id('CS2_029'));assert.equal(raven.p.deck[0],id('TRL_541'));
 for(const code of ['REV_931','CORE_REV_931']){
   const triple=duel(side,code,['TIME_053','CS2_029','TRL_541']);
   assert.equal(triple.events.length,3);assert.equal(triple.p.hand.length,3);
   assert.equal(triple.p.deck.length,0);assert.equal(triple.q.deck.length,1)
 }
 const portal=duel(side,'GDB_145');
 assert.equal(events(portal.s,'deckPortal')[0].value,0);assert.equal(portal.p.deck.length,30);
 E.act(portal.s,{type:'end'});assert.equal(events(portal.s,'deckPortal')[0].value,2);
}
console.log('Joust, draw and return, no legal reveal, ties, triple reveals and portal growth passed.');
for(const side of [0,1]){
 const s=start(side,'SW_447'),p=s.p[side];
 assert.equal(p.moonSpells,3);
 drawChain(s,p,'TIME_053');
 assert.equal(p.moonSpells,3);
 const r=drawChain(s,p,'CS2_029','CS2_029','CS2_029','CS2_029');
 assert.equal(r.length,3);assert.equal(p.moonSpells,0);
 assert.equal(events(s,'play').filter(e=>e.fromDeck&&e.autoCast).length,3);
 assert.equal(p.hand.at(-1),id('CS2_029'));
 const t=start(side,'SW_447'),v=t.p[side];v.castOnPick=[id('CS2_024')];
 const secret=drawChain(t,v,'CS2_024','EX1_287','TIME_053');
 assert.equal(secret.length,2);assert.equal(v.moonSpells,2);assert.equal(v.castOnPick.length,0);
 if(side)assert(!secret.at(-1).id);
 v.hand=Array(10).fill(id('CS2_171'));drawChain(t,v,'CS2_029');
 assert.equal(v.moonSpells,2);
}
console.log('Granted casts, concealed secrets, duplicate grants and burns passed.');
