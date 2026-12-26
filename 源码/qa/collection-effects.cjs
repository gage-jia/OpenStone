'use strict';
const assert=require('node:assert/strict'),data=require('../constructed.json');
eval(require('../compile-engine.cjs')().replace('globalThis.Engine={','globalThis.Engine={effects,summon,settle,destroy,draw,'));
const E=globalThis.Engine,C=k=>E.byCode(k),id=k=>C(k).id;
const lists=data.狂野.decks;
const start=E.constructedMatch('狂野',{...lists[31],idx:1377},lists[31],{seed:1701,first:0});
E.mulligan(start);
function fixture(){
 const s=structuredClone(start),[p,q]=s.p;
 p.hand=[];p.mana=p.maxMana=30;p.turns=3;
 p.follow=[];p.board=[];p.hp=15;q.hp=22;
 s.choice=null;s.pending=[];s.active=0;
 const add=(owner,k='CS2_182')=>E.summon(s,owner,C(k));
 const play=(k,target)=>{
   p.hand.unshift(typeof k==='number'?k:id(k));
   const a=E.actions(s).find(a=>a.type==='play'&&a.index===0&&(target==null||a.target===target.uid));
   assert(a,'illegal '+k);assert.ok(E.act(s,a));return s;
 };
 return {s,p,q,add,play};
}
{
 const ids=new Set();
 for(let a=92;a<99;a++)for(let b=a+1;b<=99;b++){
   const parts=[a,b].map(n=>'TOY_330t'+n),u=E.constructedMech(parts);
   assert.ok(u);assert.equal(E.constructedMech(parts.toReversed()).id,u.id);
   assert.deepEqual(u.tModules,[a,b]);ids.add(u.id);
   for(const key of ['atk','hp','cost'])assert.equal(u[key],parts.reduce((n,k)=>n+C(k)[key],0));
   const {s,p,q,add,play}=fixture(),ally=add(p),base=ally.atk,initial=p.hp;
   p.hand=[u.id];assert.equal(E.cost(s,p,0),u.cost-Number([a,b].includes(98)));p.hand=[];
   play(u.id);assert.equal(p.board.length,[a,b].includes(97)?3:2);
   const mech=p.board[1];
   assert.equal(mech.poison,[a,b].includes(96));assert.equal(mech.elusive,mech.poison);
   for(const key of ['guard','shield','rush','lifesteal'])assert.equal(mech[key],b===99);
   assert.equal(ally.atk,base+([a,b].includes(95)?p.board.length-1:0));
   const attack=mech.atk;
   E.act(s,{type:'end'});assert.equal(p.hp,initial-([a,b].includes(93)&&b!==99?3*(p.board.length-1):0));E.act(s,{type:'end'});
   if([a,b].includes(94))assert.equal(mech.atk,attack*2);
   if(a===92){E.destroy(s,mech);E.settle(s);assert.ok(p.deck.includes(u.id))}
 }
 assert.equal(ids.size,28);
 assert.equal(E.constructedMech(['TOY_330t93','TOY_330t93']),undefined);
 assert.equal(E.constructedMech(['TOY_330t93']),undefined);
}
{
 const {s,p,q,add,play}=fixture(),target=add(q),other=add(p);
 play('CS2_022',target);assert.equal(E.card(target.id).code,'CS2_tk1');
 play('CS2_092',other);assert.equal(other.atk,C('CS2_182').atk+4);
 play('CS2_025');assert.ok(!q.board.includes(target));assert.equal(p.hp,15);
 const n=p.hand.length;play('CS2_077');assert.equal(p.hand.length,n+4);
}
{
 const {s,p,q,add,play}=fixture();
 play('AV_309');E.destroy(s,p.board[0]);E.settle(s);
 assert.equal(E.card(p.board[0].id).code,'AV_309t');
}
{
 const {s,p,q,add,play}=fixture(),target=add(q);
 play('DAL_350');
 const hit=s.choice.ids.indexOf(id('DAL_350a'));assert.ok(hit>=0);
 assert.ok(E.act(s,{type:'choose',index:hit}));
 const copy=JSON.parse(JSON.stringify(s)),aim=copy.choice.unitPage.indexOf(target.uid);
 assert.ok(aim>=0);assert.ok(E.act(copy,{type:'choose',index:aim}));
 assert.equal(copy.p[1].board[0].hp,target.hp-2);
}
{
 const {s,p,play}=fixture();play('EX1_165');
 const cat=s.choice.ids.indexOf(id('EX1_165a'));
 assert.ok(cat>=0);assert.ok(E.act(s,{type:'choose',index:cat}));
 assert.deepEqual([p.board[0].atk,p.board[0].hp,p.board[0].rush],[7,6,true]);
}
{
 const {s,p,play}=fixture();play('CFM_602');
 const n=p.deck.length,shuffle=s.choice.ids.indexOf(id('CFM_602b'));
 assert.ok(E.act(s,{type:'choose',index:shuffle}));
 assert.equal(p.deck.length,n+3);
}
{
 const {s,p,play}=fixture();play('CORE_GIFT_05');
 assert.deepEqual(s.choice.ids.map(i=>E.card(i).name),['生而平等','奉献','王者祝福']);
 assert.ok(E.act(s,{type:'choose',index:2}));assert.equal(E.card(p.hand[0]).temporary,true);
}
{
 const {s,p,q,play}=fixture();play('EX1_294');assert.equal(p.secrets.length,1);
 assert.ok(E.act(s,{type:'end'}));q.hand=[id('CS2_182')];q.mana=10;
 assert.ok(E.act(s,{type:'play',index:0,target:null}));assert.equal(p.secrets.length,0);
 assert.equal(p.board[0].id,q.board[0].id);
}
{
 const {s,p,play}=fixture();p.hand=[id('CS2_182'),id('CS2_029')];play('CFM_305');
 assert.equal(E.card(p.hand[0]).atk,C('CS2_182').atk+1);
 assert.equal(p.hand[1],id('CS2_029'));
}
{
 const {s,q,play,add}=fixture(),target=add(q);play('BAR_306');
 const before=target.hp;assert.equal(before,C('CS2_182').hp);
 E.act(s,{type:'end'});assert.equal(target.hp,before);
 E.act(s,{type:'end'});assert.equal(target.hp,before-3);
}
{
 const {s,p,q,play,add}=fixture();add(p);add(q);
 play('LOOT_008');assert.equal(p.board.length+q.board.length,0);assert.ok(q.deck.includes(id('CS2_182')));
}
{
 const {s,p,play,add}=fixture(),body=add(p),{atk,hp}=body;
 play('CS2_222');E.settle(s);E.settle(s);
 assert.deepEqual([body.atk,body.hp],[atk+1,hp+1]);
 E.destroy(s,p.board[1]);E.settle(s);
 assert.deepEqual([body.atk,body.hp],[atk,hp]);
}
const compiled=E.library.filter(c=>c.collectionRule&&c.collectionRule!=='unknown');
console.log('PASS 28 module kits and collection behavior',compiled.reduce((n,c)=>(n[c.collectionRule]=(n[c.collectionRule]||0)+1,n),{}));
if(process.argv.includes('--all')){
 let legal=0,checked=0;
 for(const c of compiled){
   const {s,p,q,add}=fixture();
   try{
     add(p);add(q);p.hand=[c.id,id('CS2_182')];p.mana=p.maxMana=Math.max(c.cost,30);
     const a=E.actions(s).find(a=>a.type==='play'&&a.index===0);
     if(!a)continue;
     assert.ok(E.act(s,a));legal++;
     for(let i=0;i<8&&s.phase==='battle';i++){
       if(s.choice){const choice=E.actions(s)[0];if(!choice)break;assert.ok(E.act(s,choice));continue}
       if(i>1)break;assert.ok(E.act(s,{type:'end'}));
     }
     if(s.phase==='battle'&&!s.choice)for(const u of [...p.board,...q.board]){E.destroy(s,u);E.settle(s)}
     for(const hero of [p,q]){
       assert.ok(Number.isFinite(hero.hp+hero.mana+hero.armor));
       for(const u of hero.board)assert.ok(Number.isFinite(u.hp+u.atk));
       for(const i of [...hero.hand,...hero.deck])assert.ok(E.card(i));
     }
     checked++;
   }catch(e){console.error('FAIL',c.code,c.text,e.stack.slice(0,420));process.exitCode=1}
 }
 console.log('full sample',legal,checked);
}
