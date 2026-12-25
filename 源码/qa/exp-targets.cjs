const assert=require('node:assert/strict');
const {E,c,fresh,act}=require('./exp-units.cjs');
const copy=x=>JSON.parse(JSON.stringify(x));
const targetIDs=s=>Array.from(E.boardTargets(s));
const pick=(s,i)=>act(s,{type:'choose',index:i});
const aim=(s,t)=>pick(s,targetIDs(s).indexOf(t.uid));
const use=(s,k)=>pick(s,s.choice.ids.indexOf(c(k).id));
const open=(s,t)=>act(s,E.actions(s).find(a=>a.type==='location'&&a.uid===t.uid));
const place=(s,p,k='RLK_503')=>E.summon(s,p,c(k));
const play=(s,k,patch)=>{
 const p=s.p[s.active];E.give(s,p,patch?E.modifyCard(c(k),patch):c(k));
 act(s,E.actions(s).find(a=>a.type==='play'&&a.index===p.hand.length-1))
};
const sameState=(s,expected)=>{
 const data=copy(s);delete data.events;
 assert.deepEqual(data,expected)
};
const snapshot=s=>{const data=copy(s);delete data.events;return data};
function assertBoard(s,n){
 const before=JSON.stringify(s),ids=targetIDs(s);
 assert.equal(ids.length,n);
 assert.equal(new Set(ids).size,n);
 assert(ids.every(uid=>E.entity(s,uid)));
 assert.deepEqual(Array.from(E.actions(s),a=>a.index),ids.map((_,i)=>i));
 assert.equal(JSON.stringify(s),before)
}
for(const [k,power,fixture] of [
 ['BE_013','BE_013t3','enemy'],['BE_017','BE_017t4','death'],['BE_017','BE_017t6','friend'],
 ['TTN_800','TTN_800t2','enemy'],['YOG_516','YOG_516t','enemy'],['BE_009','BE_009t2','heroes'],['TTN_075','TTN_075t','heroes']
]){
 const s=fresh(),[p,q]=s.p,u=place(s,p,k);
 if(fixture!=='heroes')place(s,fixture==='enemy'?q:p,fixture==='death'?'CORE_EX1_096':'CORE_GVG_085');
 const initial=snapshot(s);
 open(s,u);assert(E.canCancelChoice(s));assert.equal(targetIDs(s).length,0);
 const menu=snapshot(s);
 for(let i=0;i<3;i++){
  use(s,power);assertBoard(s,fixture==='heroes'?2:1);
  if(fixture==='heroes')assert.deepEqual(targetIDs(s),[1,0]);
  assert.equal(s.choice.xAim,c(power).id);assert(E.canCancelChoice(s));
  assert(!u.xSpent);assert.equal(u.attacks,0);
  const loaded=copy(s);
  assert(E.cancelChoice(loaded));sameState(loaded,menu);
  assert(E.cancelChoice(loaded));sameState(loaded,initial);
  assert(!E.cancelChoice(loaded));
  assert(E.cancelChoice(s));sameState(s,menu)
 }
 assert(E.cancelChoice(s));sameState(s,initial);
 open(s,u);use(s,power);pick(s,0);
 assert.equal(u.attacks,1);assert.deepEqual(Array.from(u.xSpent),[power]);
 assert.equal(s.events.filter(e=>e.type==='ability'&&e.id===c(power).id).length,1);
 assert(!E.cancelChoice(s));
}
console.log('PASS all 7 targeted powers, sole target, hero IDs 0/1, repeated cancel, saves and exactly one charge');
{
 const s=fresh(),[p,q]=s.p,t=place(s,q);t.hp=t.maxHp=14;
 play(s,'BE_012',{handActive:true});const paid=snapshot(s);
 assert(s.choice.xGod);assert.equal(s.pending.length,1);
 assert(!E.cancelChoice(s));sameState(s,paid);
 use(s,'BE_013t3');assertBoard(s,1);assert(E.cancelChoice(s));sameState(s,paid);
 use(s,'BE_013t3');aim(s,t);
 assert.equal(t.hp,9);assert.equal(p.board.length,1);assert.equal(s.pending.length,0);
 assert.equal(p.mana,paid.p[0].mana);assert.equal(p.history.length,1);
 assert.equal(s.events.filter(e=>e.type==='ability').length,1);assert(!s.choice)
}
{
 const s=fresh(),[p,q]=s.p;place(s,q);
 play(s,'BE_EVENT_107');const armor=p.armor;assert.equal(armor,17);
 use(s,'BE_013t3');assert(E.cancelChoice(s));assert(!E.cancelChoice(s));use(s,'BE_013t4');
 assert.equal(p.armor,armor);assert.equal(p.board.length,3);
}
{
 const s=fresh(),[p,q]=s.p;place(s,q);
 play(s,'BE_778');use(s,'BE_013t4');const menu=snapshot(s);
 use(s,'BE_013t3');assert(E.cancelChoice(s));sameState(s,menu);
 assert(!s.choice.ids.includes(c('BE_013t4').id));assert(!E.cancelChoice(s));
 use(s,'BE_013t2');assert.equal(p.board.length,2);assert(p.board.every(u=>u.atk===4))
}
console.log('PASS Dark Attendant payment and after-summon queue, armor, two distinct skills and prior results');
{
 const s=fresh(),[p,q]=s.p,titan=place(s,p,'TTN_075');
 for(let i=0;i<7;i++)place(s,q);
 for(let i=0;i<6;i++)place(s,p);
 q.board[1].stealth=true;q.board[2].immune=true;q.board[3].immuneUntilStart=true;
 open(s,titan);const menu=snapshot(s);use(s,'TTN_075t');assertBoard(s,12);
 const last=p.board[6],old=copy(s),ch=old.choice;
 ch.ids=ch.ids.slice(3,6).concat(2772);ch.unitIndex=3;ch.unitOffset=6;delete ch.xMenu;
 assertBoard(old,12);const back=copy(old);
 assert(E.cancelChoice(back));sameState(back,menu);
 const before=JSON.stringify(old);assert(E.ai(old));assert.equal(JSON.stringify(old),before);
 aim(old,last);
 assert(!old.p[0].board.find(u=>u.uid===last.uid));assert.equal(old.p[0].board[0].attacks,1);
 assert(!E.cancelChoice(old))
}
{
 const s=fresh(),[p,q]=s.p;place(s,p);const t=place(s,q);
 play(s,'TTN_932');assertBoard(s,1);assert(!E.cancelChoice(s));aim(s,t);assert(!q.board.length)
}
for(const k of ['EDR_813','EDR_570','SC_013']){
 const s=fresh(),[p,q]=s.p;
 for(let i=0;i<7;i++){const v=place(s,q);v.hp=12;v.maxHp=13}
 play(s,k);if(k!=='SC_013')pick(s,1);assertBoard(s,7);
 const ch=s.choice;assert(!ch.ids.includes(2772));assert(!E.canCancelChoice(s));
 // Simulate a 1.5 save on page two. Resolve a target outside that page.
 delete ch.unitPage;delete ch.unitIndex;ch.aims=ch.aims.slice(2,4);ch.ids=ch.ids.slice(2,4).concat(2772);ch.offset=4;
 assertBoard(s,7);const last=q.board[6];aim(s,last);
 if(k==='EDR_813'){assert.equal(last.hp,8);assert.equal(p.corpses,10)}
 if(k==='EDR_570')assert.equal(last.hp,14);
 if(k==='SC_013'){assert.equal(s.choice.shots.length,3);assert(s.events.some(e=>e.target===last.uid))}
}
console.log('PASS full board, stale pages, AI, invisibility, immunity, consume, both Choose One targets and flung murlocs');
for(const [payment,setup] of [
 ['hp',(s,p)=>p.hand[0]=E.modifyCard(p.hand[0],{payHp:true})],
 ['enemyHp',(s,p)=>p.payEnemyHp=true],
 ['corpses',(s,p)=>p.payCorpses=s.turn],
 ['mana',()=>{}]
]){
 const s=fresh(),[p]=s.p;p.xUnitMana=21;p.hand=[c('BE_784').id];setup(s,p);
 assert.equal(E.payment(s,p,0),payment);
 assert.equal(E.handHighlight(s,p,0),payment==='mana');
 act(s,{type:'play',index:0});
 assert.equal(p.xUnitMana,payment==='mana'?30:21);
 assert.equal(!!p.board[0].immune,payment==='mana');
}
console.log('PASS Y’Shaarj counts actual mana only, no health, enemy health or corpse payments');

{
 const s=fresh(),[p,q]=s.p;
 place(s,p,'CORE_WC_701');place(s,q).hp=1;
 play(s,'TTN_932');assert(!s.choice);assert(!q.board.length);
 assert(E.actions(s).some(x=>x.type==='end'))
}
console.log('PASS skip dead second target when an intervening deathrattle clears the board');
