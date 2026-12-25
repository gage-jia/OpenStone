'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(__dirname+'/../'+file,'utf8');
eval(read('engine.js').replace('/*CATALOG*/',()=>read('catalog.json'))
 .replace('/*DRAFTDATA*/',()=>read('draftdata.json'))
 .replace('/*JOBS*/',()=>read('jobsA.js')+'\n'+read('jobsB.js'))
 .replace('/*QUESTS*/',()=>read('quests.js'))
 .replace('globalThis.Engine={','globalThis.Engine={opening,'));
const E=Engine,id=code=>E.byCode(code).id;
const hand=(job,...codes)=>{
 const cards=Object.freeze(codes.map(id));
 // Only the class and opening hand are observable, never the draw order.
 const p={job,hand:cards,get deck(){throw Error('peeked at the deck')},get startingCards(){throw Error('peeked at the shuffle')}};
 return E.opening(p).map(i=>codes[i]);
};
assert.deepEqual(hand('法师','TLC_460','TLC_987','VAC_509'),['VAC_509']);
assert.deepEqual(hand('战士','EDR_457','TIME_045','TOY_866'),['TOY_866']);
assert.deepEqual(hand('圣骑士','GDB_101','GDB_130','TOY_866','TIME_700'),['TOY_866','TIME_700']);
assert.deepEqual(hand('法师','TIME_053','TIME_045','VAC_509'),['TIME_053','TIME_045','VAC_509']);
assert.deepEqual(hand('圣骑士','TLC_249','GDB_101','TIME_100'),['TIME_100']);
assert.deepEqual(hand('圣骑士','TLC_249','GDB_101','TIME_100','TIME_700'),['TIME_700']);
assert.equal(hand('战士','TIME_750','SC_411','FIR_939').length,2);
// Test preferences across seeds, leaving room for variation on close choices.
function prefer(job,leader,choices,expected,extra=[]){
 const pool=Object.freeze([...(leader?E.bundle(id(leader),job):[]),...extra.map(id)]);
 const offered=Object.freeze(choices.map(id));
 let wins=0;
 for(let i=0;i<40;i++){
   const pick=E.pick(pool,offered,0,{seed:i*57151},job);
   assert(offered.includes(pick));
   if(pick===id(expected))wins++;
 }
 assert(wins>=32,job+' '+leader+' expected '+expected+', got '+wins+'/40');
}
const pair=['EDR_457','GDB_130','EDR_852'];
prefer('战士','GDB_120',pair,'GDB_130');
prefer('战士','EDR_844',pair,'EDR_457');
prefer('牧师','TLC_817',['GDB_460','GDB_101','EDR_852'],'GDB_460');
prefer('法师','TLC_460',['TLC_987','GDB_101','GDB_130'],'TLC_987');
prefer('法师','TOY_373',['GDB_130','EDR_852','TLC_987'],'EDR_852');
prefer('法师','TLC_460',['TOY_006','TLC_249','TOY_866'],'TOY_006');
prefer('法师','TOY_373',['VAC_509','GDB_101','TOY_866'],'GDB_101',['VAC_509','VAC_509','VAC_509']);
prefer('法师',null,['GDB_142','TOY_373','EDR_844'],'TOY_373');
const sample=Array.from({length:4},()=>({runs:0,early:0,late:0}));
for(const [j,job] of E.jobs.entries())for(const [style,s] of sample.entries())for(let i=0;i<8;i++){
 const seed=(((i*11+j)*4+style+41)*7685719)>>>0;
 const deck=E.deck(style,{seed},job),team=E.bundle(deck[0],job);
 assert.equal(deck.length,30);assert(team.length>=4);
 assert.deepEqual(deck.slice(0,team.length),team);
 assert(E.runes(deck).reduce((a,b)=>a+b)<=3);
 assert(deck.every(k=>E.card(k).playable&&E.card(k).jobs.some(x=>x==='中立'||x===job)));
 assert(deck.slice(team.length).every(k=>E.card(k).draft==='常规选牌'));
 if(!i)assert.deepEqual(E.deck(style,{seed},job),deck);
 const cards=deck.map(E.card);
 s.runs++;
 s.early+=cards.filter(c=>c.cost<=2&&c.atk&&c.hp&&!/起始休眠|无法攻击/.test(c.text)).length;
 s.late+=cards.filter(c=>c.cost>=6).length;
}
for(const s of sample)assert(s.early>=s.runs*5);
assert(sample[1].early>sample[2].early+sample[1].runs);
assert(sample[2].late>sample[1].late+sample[2].runs);
console.log('Draft and mulligan checks passed',sample);
