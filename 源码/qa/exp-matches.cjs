// Validate every opener and exercise the actual serialized rules in headless matches.
const E=require('../exp-engine.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
const count=+process.argv[2]||11,offset=+process.argv[3]||0;
const codes=new Set(E.library.map(c=>c.code)),heads=E.cards.filter(c=>c.draft==='传说主牌');
assert.equal(codes.size,1759);assert.equal(heads.length,127);assert.equal(E.cards.length,1041);
const check=(c,job)=>{assert(!c.legacy,c.code);assert(!c.only||c.only.includes(job),c.code);assert(c.jobs.includes(job)||c.jobs.includes('中立'),c.code)};
let groups=0;const extras=new Set();
for(const c of E.library)for(const a of ['F','A'])assert(fs.statSync(__dirname+'/../../App/Cards/'+a+c.code+'.webp').size>600);
for(const l of heads)for(const job of E.jobs){
 const ids=E.bundle(l.id,job);if(!ids.length)continue;
 groups++;assert.equal(ids.length,4);assert.equal(new Set(ids).size,4);
 for(const i of ids){const c=E.card(i);check(c,job);if(c.group==='起始牌组补充')extras.add(i)}
 assert(E.runes(ids).reduce((a,b)=>a+b)<=3)
}
console.log('Current library, leaders, groups, extras:',codes.size,heads.length,groups,extras.size);
let actions=0,max=0;
for(let i=offset;i<offset+count;i++){
 const job=E.jobs[i%11],enemyJob=E.jobs[(i+3)%11],style=i%4;
 let s=E.create(null,null,{seed:i*713+1544,job,enemyJob,style,first:i%2});
 for(const p of s.p){
  assert.equal(p.startingCards.length,30+5*p.startingCards.filter(id=>E.card(id).code==='CATA_EVENT_110t2').length);
  for(const id of p.startingCards)check(E.card(id),p.job)
 }
 E.mulligan(s);let k=0,trace=[];
 try{
 while(s.phase==='battle'&&++k<=410){
   s=JSON.parse(JSON.stringify(s));const p=s.p[s.choice?.side??s.active];
   const t=Date.now(),a=E.ai(s);max=Math.max(max,Date.now()-t);
   if(!a)throw Error('No action');
   const c=E.card(s.choice?.ids[a.index]||p.hand[a.index]||E.entity(s,a.uid)?.id);
   trace.push([a.type,c?.code,a.target,s.turn]);
   if(!E.act(s,a))throw Error('Illegal '+JSON.stringify(a));
   actions++;
   for(const side of s.p){
    assert(side.hand.length<=10&&side.board.length<=7);
    assert(Number.isFinite(side.mana+side.hp+side.atk+side.armor));
    for(const i of side.hand)assert(E.card(i));
   }
 }
 if(s.phase!=='over')throw Error('stalled');
 console.log('OK',i,job,enemyJob,k,s.turn,s.winner)
 }catch(e){console.error(i,job,enemyJob,JSON.stringify(trace.slice(-11)),s.choice,e.stack);process.exitCode=1}
}
console.log('actions',actions,'peak ms',max);
