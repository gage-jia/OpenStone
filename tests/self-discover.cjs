const E=require('../源码/exp-engine.cjs'),assert=require('node:assert/strict');
const id=k=>E.byCode(k).id,U=id('TIME_045'),S=id('DS1_233'),L=id('NX2_036'),buff=E.modifyCard(S,{setCost:0});
let s,p,q,n;
assert.equal(E.cards.length,1041);
function setup(deck=[S,U]){
 s=E.create(Array(30).fill(U),Array(30).fill(U),{job:'潜行者',first:0,seed:3});
 E.mulligan(s);[p,q]=s.p;p.deck=deck.slice();p.hand=[];n=p.drawn;
}
function play(key,type='play'){
 p.hand.push(id(key));p.mana=p.maxMana=10;const a=E.actions(s).find(a=>a.type===type&&a.index===p.hand.length-1);
 assert(a&&E.act(s,a),key+' failed');
}
function choose(c=S){
 assert(s.choice);assert(s.choice.ids.includes(c));assert(E.act(s,{type:'choose',index:s.choice.ids.indexOf(c)}));
}
function spell(){assert.deepEqual([...s.choice.ids],[S]);choose();assert.equal(p.drawn,n+1);assert.deepEqual([...p.deck],[U]);assert.deepEqual([...p.hand],[S])}
for(const key of ['REV_948','CORE_REV_948','DMF_516']){
 setup([S,U,buff,S]);play(key);assert.equal(s.choice.ids.includes(U),key==='DMF_516');choose();
 assert.equal(p.drawn,n+3);assert.deepEqual([...p.deck],[U]);assert.deepEqual([...p.hand],[S,buff,S]);
 setup(key==='DMF_516'?[]:[U]);play(key);assert(!s.choice);assert.equal(p.drawn,n)
}
for(const key of ['REV_901','CORE_REV_901']){
 setup();play(key);assert(!s.choice);
 setup();play('NX2_036');play(key);choose();assert.equal(p.drawn,n);assert.deepEqual([...p.deck],[S,U]);assert.deepEqual([...p.hand],[S]);
}
setup();play('ETC_359');assert(!s.choice);
for(const k of ['overload','xLockedMana']){setup();p[k]=1;play('ETC_359');spell()}
setup();E.heal(s,p,3,p);play('WC_803');assert(!s.choice);
setup();p.hp--;E.heal(s,p,2,q);play('WC_803');assert(!s.choice);
for(const side of [0,1]){setup();s.p[side].hp--;E.heal(s,s.p[side],2,p);play('WC_803');spell()}
setup();play('ULD_236');choose();assert.equal(q.hp,25);assert.equal(p.drawn,n);assert.deepEqual([...p.deck],[U]);assert.equal(p.hand.length,0);
setup();play('SW_045');play('DED_004','trade');assert(!s.choice.ids.includes(id('DED_004')));choose();assert.equal(p.drawn,n+1);assert(p.deck.includes(id('DED_004')));assert.equal(E.card(p.hand[0]).cost,1);
setup();play('DED_004','trade');assert(!s.choice);assert.equal(p.drawn,n+1);assert(p.deck.includes(id('DED_004')));
setup([S,U]);E.effects[id('DMF_516')].play(s,p,q);E.effects[id('REV_948')].play(s,p,q);choose();assert(!s.choice);assert.deepEqual([...p.deck],[U]);
for(const [key,selected] of [['TIME_005t3',id('TIME_005t1')],['LEG_CS3_028',S]]){
 setup([U,selected]);
 play(key);E.effects[id(key)].play(s,p,q,null,false,p.board[0]);
 assert.deepEqual([...s.choice.ids],[selected]);
 E.act(s,{type:'choose',index:0});assert(!s.choice);
 assert.deepEqual([...p.deck],[U]);assert.deepEqual([...p.hand],[selected]);
}
console.log('Own deck: class, spell and name filters, doubles, reprints and normal trade passed.');
