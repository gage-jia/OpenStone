const E=require('../exp-engine.cjs'),assert=require('node:assert/strict');
const code=k=>E.byCode(k)?.id;
// Include products of the season which are actually cast, not unplayable menu labels.
const special=E.library.filter(x=>x.type!=='unit'&&x.type!=='power'&&(x.group==='选牌'||x.group==='起始牌组补充'||E.effects[x.id]?.play));
const filler=code('TIME_053');
const deck=Array(30).fill(filler);
const prime=(k,side=0,seed=145,extra=true)=>{
 const c=E.byCode(k); const job=c.jobs[0]==='中立'?'猎人':c.jobs[0];
 const s=E.create(deck,deck,{first:side,seed,job,enemyJob:job});
 E.mulligan(s,[]);
 for(const p of s.p){
  p.board=[];p.hand=[];p.deck=[];p.mana=p.maxMana=p.cap=20;p.hp=25;p.corpses=8;p.armor=8;p.turns=3;
  p.deck=E.cards.filter((v,j)=>j%37===2).map(v=>v.id).slice(0,25);
  p.deck.push(...E.cards.filter(v=>v.jobs.includes(job)).slice(0,8).map(v=>v.id));
  p.history=E.cards.filter(v=>v.runes?.some(Boolean)).slice(0,35).map(v=>v.id);
  p.deaths=E.cards.filter(v=>v.hp&&v.jobs.includes(job)).slice(0,6).map(v=>v.id);
  if(extra){
   for(let i=0;i<3;i++){
    const body=i===0&&['CORE_EDR_002','YOG_513'].includes(k)?code('RLK_503'):i===0&&k==='BE_553t'?code('TTN_719t1'):filler;
    const x=E.summon(s,p,body);x.fresh=false;x.ready=true;x.hp=i===0?3:i===1?2:4;x.maxHp=i===1?2:5;x.atk=i+2;
   }
   p.hand=[filler,code('CORE_CS2_029'),code('CORE_EX1_323')];
   p.weapon={id:code('CORE_GVG_059'),atk:1,durability:2};p.atk=1;p.ready=true;
  }
 }
 s.p[side].hand.unshift(c.id);s.events=[];s.turn=9+side;E.settle(s);
 return [s,s.p[side],s.p[1-side]];
};
function act(s,fn){
 const a=E.actions(s).find(fn);if(a)assert(E.act(s,a));return a
}
function resolve(s,side,seed){
 if(s.phase==='over')return;
 let n=0;
 while(s.phase==='battle'&&s.choice){
   assert(s.choice.ids.every(id=>E.card(id)),JSON.stringify(s.choice));
   const moves=E.actions(s);
   assert(moves.length,'no choices');
   const a=moves[seed%moves.length];
   assert(E.act(s,a));
   if(++n>100)throw Error('too many choices');
 }
 for(const p of s.p){
   for(const id of [...p.hand,...p.deck])assert(E.card(id),'invalid id '+id);
   for(const u of [p,...p.board])for(const k of ['hp','atk'])assert(Number.isFinite(u[k]),'NaN '+k+' on '+u.id);
   for(const u of p.board)assert(E.card(u.id),'unknown card');
   assert(p.board.length<=7&&p.hand.length<=10);
 }
 if(s.phase==='battle') E.actions(JSON.parse(JSON.stringify(s)));
}
if(require.main===module){
 let n=0,tc=0,skips=[],fail=[],tested=new Set();
 for(const c of special){
   for(let i=0;i<4;i++)try{
     const [s,p,q]=prime(c.code,i%2,178+i,i!==2);
     if(i===1){p.follow=[...(p.follow||[]),{kind:{quick:s.turn},id:c.id,slot:0}];p.played=1}
     if(i===3)p.hand[0]=E.modifyCard(c,{setCost:0});
     const played=act(s,a=>a.type==='play'&&a.index===0);if(!played)continue;
     n++;tested.add(c.code);
     resolve(s,p.side,i);
     if(c.type==='location')act(s,a=>a.type==='location');
     if(c.type==='weapon')act(s,a=>a.type==='attack'&&a.from===p.uid);
     if(c.type==='hero')act(s,a=>a.type==='skill');
     resolve(s,p.side,i);
     for(let k=0;k<3&&s.phase==='battle';k++){
        act(s,a=>a.type==='end');resolve(s,p.side,i);
        if(c.secret&&s.active===q.side){
          q.mana=10;q.hand=[filler,code('CORE_CS2_029'),code('CORE_EX1_169')];
          for(let j=0;j<3;j++){act(s,a=>a.type==='play');resolve(s,q.side,i)}
          act(s,a=>a.type==='attack');resolve(s,q.side,i);
        }
     }
     tc++;
   }catch(e){fail.push([c.code,c.name,i,e.stack.split('\n').slice(0,4).join(' | ')]);break}
   if(!tested.has(c.code))skips.push(c.code+' '+c.name);
 }
 console.log(JSON.stringify({n,tc,total:special.length,names:tested.size,skips,errors:fail.length}));
 console.log(fail.slice(0,24));
 if(fail.length)process.exitCode=1;
 // A hand-only copy cannot be played until its owner casts a spell.
 assert.deepEqual(skips,['CORE_RLK_567 殒命暗影']);
}
module.exports={E,act,prime,code,resolve,assert};
