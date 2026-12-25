const E=require('../exp-engine.cjs'),assert=require('node:assert');
const code=k=>E.byCode(k)?.id||k,face=i=>E.card(i),c=E.byCode;
const deck=(...x)=>Array.from({length:30},(_,i)=>code(x.length?x[i%x.length]:'CORE_GVG_085'));
const U=E.library.filter(x=>x.type==='unit');
const act=(s,a)=>{if(!a||!E.act(s,a))throw Error("Illegal action "+JSON.stringify(a))};
let failures=[],n=0,actions=0,targets=0,skips=[];
function fresh(job='法师',seed=77271,deck1,deck2){
 const d=deck('CORE_GVG_085','CORE_CS2_029','TTN_458','BE_850','CORE_EX1_319','CORE_RLK_066','BE_720','CORE_UNG_205','CORE_DRG_079','CORE_BOT_256','TTN_833','TTN_479','BE_729','TIME_619t');
 const s=E.create(deck1||d,deck2||d,{job,first:0,seed,enemyJob:'猎人'});
 E.mulligan(s,[]);
 for(let p of s.p){p.hand=[];p.board=[];p.follow=[];p.mana=p.maxMana=20;p.hp=p.maxHp=60;p.armor=20;p.corpses=12}
 s.events=[];
 return s
}
if(require.main!==module){module.exports={E,code,c,act,fresh,deck};return}
const choose=(s,index=0)=>{let count=0;while(s.choice){if(++count>20)throw Error('too many choices');let options=E.actions(s);act(s,options[count===1?index%options.length:0]);actions++}}
const step=(s,a)=>{if(s.phase==='over')return;act(s,a);actions++;choose(s)}
const validate=s=>{
 if(JSON.stringify(s).length>500000)throw Error('state too large');
 for(const p of s.p){
  if(p.board.length>7||p.hand.length>10||!Number.isFinite(p.mana+p.hp+p.atk+p.armor))throw Error('bad player '+[p.board.length,p.hand.length,p.mana,p.hp,p.atk,p.armor]);
  p.board.forEach(u=>{assert(Number.isFinite(u.atk+u.hp+u.maxHp)||u.location);assert(face(u.id),u.id)});
  for(const i of [...p.hand,...p.deck,...p.history,...p.deaths])assert(face(i),'bad id '+i);
  for(let i=0;i<p.hand.length;i++)assert(Number.isFinite(E.cost(s,p,i)),'bad price')
 }
};
for(const x of U)for(let i=0;i<4;i++){
 let s;
 try{
   const job=x.jobs.find(n=>n!=='中立')||'战士';
   s=fresh(job,4401+7*x.id+i);const [p,q]=s.p;
   if(i){
     for(const k of ['CORE_GVG_085','BE_850','CORE_RLK_121','TTN_479','CORE_UNG_809'].slice(0,i+1))E.summon(s,p,c(k));
     for(const k of ['CORE_OG_218','CORE_EX1_414','CORE_GVG_085','TTN_833'].slice(0,i+1))E.summon(s,q,c(k));
     p.board[0].hp=1;q.board[0].hp=1;
     p.xDigs=2;p.xForged=true;p.played=2;p.history=deck('CORE_CS2_029','CORE_UNG_809','BE_013','TTN_900','TIME_609t1');p.previousCards=deck('CORE_UNG_809','CORE_GVG_085','BE_850').slice(0,3);
     p.deaths=deck('CORE_EX1_414','TTN_900','WW_418','TTN_470t','TTN_719t').slice(0,6);
     p.weapon={id:code('TOY_810'),name:'画师的美德',atk:2,durability:3};
     p.startingCards=Array.from(new Set(p.startingCards));p.xCure=s.turn;
     p.turnCards=[code('CORE_CS2_029')];p.xOneDrops=3;
   }
   if(i>1)for(const k of ['BE_720','CORE_GVG_085','CORE_CS2_029','CORE_DRG_079','TTN_458','CORE_RLK_066','BE_850'])E.give(s,p,c(k));
   const index=p.hand.length;
   E.give(s,p,i===3?E.modifyCard(x,{atk:1,hp:1}):x);
   if(i===1)E.give(s,p,c('BE_720'));
   p.mana=1000;
   const legal=E.actions(s).filter(a=>a.type==='play'&&a.index===index);
   if(!legal.length){skips.push(x.code);continue}
   if(legal[0].target!=null)targets++;
   const a=legal[i%legal.length];act(s,a);actions++;choose(s,i);
   validate(s);
   s=JSON.parse(JSON.stringify(s));
   const [r,t]=s.p;
   for(let k=0;k<2&&s.phase!=='over';k++){
     const attack=E.actions(s).find(a=>a.type==='attack'&&face(E.entity(s,a.from)?.id)?.code===x.code);if(attack)step(s,attack);
     step(s,{type:'end'});validate(s)
   }
   if(s.phase!=='over'){
     const v=r.board.find(u=>face(u.id)?.code===x.code);
     if(v&&!v.dormant){v.hp=0;E.settle(s);choose(s);validate(s)}
   }
   n++;
 }catch(e){
  if(!failures.includes(x.code)){failures.push(x.code);console.log(x.code,x.name,'case',i,String(e.stack).split('\n').slice(0,5).join(' '))}
 }
}
console.log({n,actions,targets,skips,failures,units:U.length});
if(failures.length||skips.length)process.exitCode=1;
