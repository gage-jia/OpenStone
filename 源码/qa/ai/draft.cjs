'use strict';
const assert=require('node:assert/strict'),{load}=require('./fixture.cjs');
const E=load('new');
let rounds=0,changed=0;
for(const [j,job] of E.jobs.entries())for(let style=0;style<4;style++)for(let i=0;i<10;i++){
 const seed=((i*44+j*4+style+103)*7685719)>>>0;
 const old=E.deck(style,{seed},job),fresh=E.rivalDeck(style,{seed},job);
 assert.deepEqual(fresh,E.rivalDeck(style,{seed},job));
 if(JSON.stringify(fresh)!==JSON.stringify(old))changed++;
 assert.equal(fresh.length,30);
 const team=E.bundle(fresh[0],job);
 assert.deepEqual(fresh.slice(0,team.length),team);
 assert(fresh.every(id=>E.card(id).playable&&E.card(id).jobs.some(j=>j==='中立'||j===job)));
 assert(E.runes(fresh).reduce((n,v)=>n+v,0)<=3);
 const s=E.create(old,null,{job,enemyJob:job,seed,style});
 const t=E.create(old.slice().reverse(),null,{job,enemyJob:job,seed,style});
 assert.deepEqual(s.p[1].startingCards,t.p[1].startingCards);
 rounds++;
}
assert(changed>0);console.log('PASS reproducible 30-card drafts, job, team, runes and independence of player order',{rounds,changed});
