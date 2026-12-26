'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function load(src) {
 const dir=src==='new'?path.resolve(__dirname,'../..'):path.resolve(src);
 if(src==='new'){
   const runtime=require(path.join(dir,'compile-engine.cjs'))();
   new Function(runtime.replace('globalThis.Engine={','globalThis.Engine={summon,'))();
   return globalThis.Engine;
 }
 const read=name=>fs.readFileSync(path.join(dir,name),'utf8');
 const script=require(path.join(dir,'model/embed.cjs'))+'\n'+read('engine.js')
   .replace('/*CATALOG*/',()=>read('catalog.json')).replace('/*DRAFTDATA*/',()=>read('draftdata.json'))
   .replace('/*QUESTS*/',()=>read('quests.js')).replace('/*JOBS*/',()=>read('jobsA.js')+'\n'+read('jobsB.js'))
   .replace('globalThis.Engine={','globalThis.Engine={summon,');
 new Function(script)();
 return globalThis.Engine;
}
function setup(E,{job='法师',enemy='战士',style=0,seed=701,side=1,mana=0,otherMana=0,hand=[],opponent=[],life=30,otherLife=30,friends=[],foes=[],turn=11}={}){
 const d=Array(30).fill(E.byCode('TIME_053').id);
 const s=E.create(d,d,{job:side?enemy:job,enemyJob:side?job:enemy,first:side,seed,style});
 assert(E.mulligan(s,[]));const p=s.p[side],q=s.p[1-side];
 const id=k=>typeof k==='string'?E.byCode(k).id:k;
 s.turn=turn;p.turns=Math.ceil(turn/2);q.turns=Math.floor(turn/2);
 p.hand=hand.map(id);q.hand=opponent.map(id);
 p.mana=p.maxMana=mana;q.mana=q.maxMana=otherMana;
 p.hp=life;q.hp=otherLife;
 const summon=(p,u)=>{
   const [atk,hp,extra={},card=2200]=Array.isArray(u)?u:[, ,{},u];
   let v=E.summon(s,p,id(card));
   if(atk!=null)v.atk=atk;if(hp!=null)v.hp=v.maxHp=hp;
   Object.assign(v,{ready:true,fresh:false,...extra});
 };
 friends.forEach(u=>summon(p,u));foes.forEach(u=>summon(q,u));s.events=[];
 return {s,p,q};
}
function playTurn(E,params,prepare=()=>{}){
 const {s,p,q}=setup(E,params);prepare(s,p,q);
 const actions=[];const events=[];
 for(let i=0;i<32&&s.phase==='battle'&&s.active===p.side&&(!s.choice||s.choice.side===p.side);i++){
   const before=JSON.stringify(s),a=E.ai(s);
   if(before!==JSON.stringify(s))throw Error('AI modified state');
   actions.push(a);assert(E.act(s,a),JSON.stringify(a));events.push(...s.events);
 }
 if(actions.length>=32)throw Error('Action limit');
 return {s,p,q,actions,events};
}
module.exports={load,setup,playTurn};
