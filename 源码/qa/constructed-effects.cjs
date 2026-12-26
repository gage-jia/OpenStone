// Exercise every supplied main-deck and sideboard card via the same action
// path as a human, including choices, silences, deathrattles and turn hooks.
const {strict:assert}=require('node:assert');
eval(require('../compile-engine.cjs')().replace('globalThis.Engine={','globalThis.Engine={summon,settle,destroy,'));
const E=Engine,sets=require('../constructed.json'),seen=new Set(),touched=new Set();
let calls=0,errors=0;
for(const [mode,{decks}] of Object.entries(sets)){
 for(const d of decks)for(const [key] of [...d.main,...d.side]){
  if(seen.has(key)||/^TOY_330t/.test(key))continue;
  seen.add(key);
  for(let pass=0;pass<3;pass++)try{
   const s=E.constructedMatch(mode,d,decks[(d.idx+7)%33],{first:0,seed:99+pass});
   E.mulligan(s,[]);s.choice=null;s.pending=[];s.active=0;
   const [p,q]=s.p;
   p.maxMana=p.mana=p.cap=100;p.corpses=25;p.hp=22;
   const i=p.constructed.main.find(i=>E.card(i).code===key)||E.byCode(key).id;
   p.hand=pass?[i,...p.hand,E.byCode('CS2_008').id]:[i];p.follow=[];
   if(pass)for(const who of [q,p]){
     E.summon(s,who,2052);E.summon(s,who,2053);
     if(pass===2){
       E.summon(s,who,2701);E.summon(s,who,2004);
       E.summon(s,who,E.byCode('DINO_410').id);who.board[0].hp=1;
     }
   }
   const options=E.actions(s).filter(a=>a.index===0&&a.type==='play');
   if(!options.length)continue;
   assert.ok(E.act(s,options[pass===2?options.length-1:0]));calls++;touched.add(key);
   for(let step=0;step<12&&s.choice&&s.phase==='battle';step++){
     const moves=E.actions(s);
     assert.ok(moves.length);assert.ok(E.act(s,moves[pass%moves.length]));
   }
   if(s.phase==='battle'&&!s.choice){
    if(pass===1&&p.board.length){
      E.destroy(s,p.board.at(-1));E.settle(s);
    }
    for(let end=0;end<2&&s.phase==='battle'&&!s.choice;end++)E.act(s,{type:'end'});
   }
   JSON.stringify(s);
  }catch(e){errors++;console.error(mode,d.name,key,pass,e.message,e.stack.split('\n').slice(1,4).join('\n').replaceAll(/ \(eval .*?<anonymous>:/g,' (line '));}
 }
}
console.log({calls,errors,tried:seen.size,played:touched.size,conditional:[...seen].filter(k=>!touched.has(k))});
if(errors)process.exitCode=1;
