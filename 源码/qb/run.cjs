const fs=require('fs'),path=require('path'),assert=require('assert');process.chdir(path.join(__dirname,'..'));
const read=f=>fs.readFileSync(f,'utf8');
let src=read('engine.js').replace('/*DRAFTDATA*/',()=>read('draftdata.json')).replace('/*CATALOG*/',()=>read('catalog.json')).replace('/*QUESTS*/',()=>fs.existsSync('quests.js')?read('quests.js'):'').replace('/*JOBS*/',()=>read('jobsA.js')+read('jobsB.js')).replace('globalThis.Engine={','globalThis.Engine={tourHectic,effects,settle,gainCorpses,darkGift,locations,building,launch,openLocation,placeLocation,modifyCard,summon,destroy,damage,heal,draw,run,crew,shuffle,discover,');
eval(src);
const E=Engine;
const ours=E.cards.filter(c=>c.jobs.some(j=>['圣骑士','死亡骑士','战士','恶魔猎手','潜行者'].includes(j)));
console.log('global',E.cards.length,'five classes',ours.length,'bad types',ours.filter(c=>!['unit','spell','weapon','hero','location'].includes(c.type)).map(c=>c.code));
for(const j of ['圣骑士','死亡骑士','战士','恶魔猎手','潜行者'])console.log(j,E.cards.filter(c=>c.jobs.includes(j)).length);
const t=(code)=>E.byCode(code).id;
const state=(job='圣骑士',seed=1591)=>{
 const s=E.create(Array(30).fill(t('TIME_053')),Array(30).fill(t('TIME_053')),{first:0,job,enemyJob:'猎人',seed});E.mulligan(s);
 const [p,q]=s.p;for(const x of s.p){x.board=[];x.hand=[];x.mana=x.maxMana=x.cap=10}
 return {s,p,q};
};
module.exports={E,ours,t,state,assert};
