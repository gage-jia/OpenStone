// Run with node check-ai-async.cjs [source-directory]. No network or WebView.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const dir=path.resolve(process.argv[2]||path.join(__dirname,'..','源码'));
const code=require(path.join(dir,'compile-engine.cjs'))(),decks=JSON.parse(fs.readFileSync(path.join(dir,'constructed.json')));
const context={setTimeout,performance};
vm.runInNewContext(code,context);
const E=context.Engine;
async function run(){
 let n=0;
 for(const mode of ['标准','狂野']){
   const lists=decks[mode].decks;
   for(let j=0;j<lists.length;j++){
     const s=E.constructedMatch(mode,lists[(j+1)%lists.length],lists[j],{seed:1024+j,first:1});
     E.mulligan(s);
     const p=s.p[1];p.mana=p.maxMana=9;p.turns=10;
     const scout={face:.5,wide:.2,walls:.1},before=JSON.stringify(s);
     const immediate=E.ai(s,scout);
     assert.equal(JSON.stringify(s),before);
     assert.equal(await E.aiAsync(s,scout,()=>true),null);
     const cooperative=await E.aiAsync(s,scout,()=>false);
     assert.equal(JSON.stringify(cooperative),JSON.stringify(immediate));
     assert.equal(JSON.stringify(s),before);
     assert(E.act(s,cooperative));n++
   }
 }
 // Advance the virtual clock at every check to force a yield even on fast CPUs.
 let tick=0,checks=0;
 context.performance={now:()=>tick+=9};
 const d=decks.标准.decks,s=E.constructedMatch('标准',d[0],d[1],{seed:18,first:1});
 E.mulligan(s);s.p[1].mana=s.p[1].maxMana=10;s.p[1].turns=8;
 const before=JSON.stringify(s);
 assert.equal(await E.aiAsync(s,null,()=>++checks===2),null);
 assert.equal(checks,2);assert.equal(JSON.stringify(s),before);
 console.log('PASS',n,'matching synchronous and cooperative moves, legal replay, cancellation and state isolation');
}
run().catch(e=>{console.error(e);process.exitCode=1});
