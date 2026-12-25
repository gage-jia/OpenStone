'use strict';
// node qa/ai/guard.cjs new|sourceDirectory [--strict] [--verbose]
// Fixed tactical checks. Each position runs on both sides and with all four styles.
// Tuples use a modified vanilla recruit to isolate a mechanic; bare IDs and card
// codes are summoned with their original stats and passives, without battlecries.
const {load,playTurn,setup}=require('./fixture.cjs');
const assert=require('node:assert/strict');
const version=process.argv[2]||'new', E=load(version);
const g=(a,h,extra={})=>[a,h,{guard:true,...extra}];
const safe=(atk,hp,wall)=>({friends:[[atk,hp]],foes:[wall]});
const chip=after=>({p,q})=>p.board.length>=1&&q.board.length===1&&q.board[0].hp===after;
const hold=({actions})=>actions.length===1&&actions[0].type==='end';
const win=({s,p})=>s.phase==='over'&&s.winner===p.side;
const wall3={friends:[9,5,2,6,6,7,7].map(a=>[a,5,{poison:a===2}]),foes:[g(5,5,{shield:true}),g(5,12,{shield:true}),g(5,9)],otherLife:14};
// Independent proof of lethal. Resolve every move via the same public validator.
{
 const {s,p,q}=setup(E,wall3);
 const a=p.board.map(u=>u.uid),b=q.board.map(u=>u.uid);
 for(const [i,j] of [[0,2],[1,0],[3,0],[4,1],[2,1],[5,-1],[6,-1]])
   assert(E.act(s,{type:'attack',from:a[i],target:j===-1?q.uid:b[j]}));
 assert(win({s,p}));
}
const cases=[
 ['chip','1/1 hits 0/8 stone',{friends:[2200],foes:['TLC_467']},chip(7)],
 ['chip','both 1/1s hit 0/8 stone',{friends:[2200,2200],foes:['TLC_467']},chip(6)],
 ['chip','3/6 into 0/10',safe(3,6,g(0,10)),chip(7)],
 ['chip','3/6 into 1/12',safe(3,6,g(1,12)),chip(9)],
 ['chip','3/6 into 2/10',safe(3,6,g(2,10)),chip(7)],
 ['chip','3/7 into 2/12',safe(3,7,g(2,12)),chip(9)],
 ['chip','free immune attack into 4/20',{friends:['GDB_230'],foes:['VAC_934']},x=>chip(13)(x)&&x.p.board[0].hp===7],
 ['hold','3/2 must not die into 7/10',safe(3,2,g(7,10)),hold],
 ['hold','do not feed lifesteal at 1 HP',{friends:[2200,2200],foes:['TLC_605'],otherLife:1},hold],
 ['hold','do not buff growing taunt',{friends:[2200,2200],foes:['EDR_471']},hold],
 ['hold','retain attacker versus 7/12 lifesteal',{friends:['TIME_053'],foes:['TLC_605'],otherLife:4,life:30},hold],
 ['tactics','pop shield then poison for lethal',{friends:[2200,'TIME_045','TIME_053'],foes:[g(8,14,{shield:true})],otherLife:7},win],
 ['tactics','pop shield then 8x minion damage',{friends:['VAC_936',2200],foes:['GDB_452']},({p,q})=>!q.board.length&&p.board.length===1&&p.board[0].hp===4],
 ['tactics','ignore 30 HP taunt with fireball',{friends:['TIME_053'],foes:['EDR_471'],mana:4,hand:['CS2_029'],otherLife:6},win],
 ['tactics','remove taunt before attacking',{friends:[[3,2]],foes:[g(7,10)],mana:2,hand:['WORK_007']},({p,q})=>p.board.length&&q.hp===27],
 ['tactics','two windfuries clear growing 1/30',{friends:[[8,8,{windfury:true}],[7,7,{windfury:true}]],foes:['EDR_471']},({p,q})=>!q.board.length&&p.board.length===2],
 ['tactics','three taunts, seven attacks, lethal',wall3,win],
];
const scores={};let fail=0;
for(const [group,name,spec,check] of cases){
 let ok=0,first;
 for(const side of [1,0])for(const style of [0,1,2,3]){
   const turn=playTurn(E,{...spec,side,style});
   if(check(turn))ok++;
   else first??={side,style,actions:turn.actions};
 }
 fail+=8-ok; const s=scores[group]??={ok:0,n:0};s.ok+=ok;s.n+=8;
 console.log(group,ok+'/8',name,first&&process.argv.includes('--verbose')?JSON.stringify(first):'');
}
console.log(version,JSON.stringify(scores),'failures',fail);
if(fail&&process.argv.includes('--strict'))process.exitCode=1;
