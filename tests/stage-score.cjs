// The two pipelines must be exclusive. Tint or seed alone never counts as a new action.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const E=require('../源码/exp-engine.cjs'),book=require('../源码/stage-design.json');
const source=file=>fs.readFileSync(require.resolve('../源码/stage-'+file+'.js'),'utf8');
const json=fs.readFileSync(require.resolve('../scripts/stage-cues.json'),'utf8');
const film=JSON.parse(json);
const code='brush nature relic scenes wild workshop action poses objects theatre take-a take-b take-c patina abyss omen score motion'.split(' ')
 .map(source).join('\n').replace('/*ARTIST_CUES*/{}',()=>json);
const {StageScore,CardStage,StageTheatre,StagePoses}=vm.runInNewContext(code+'\n;({StageScore,CardStage,StageTheatre,StagePoses})',
  {window:{addEventListener(){}},E,C:E.card,StageFields:{get:k=>book[k],palettes:{}}});
const patterns=new Map(),names=new Set(),custom=new Set(),props=new Set();
let total=0,collectible=0;
for(const c of E.library){
  if(c.rarity!==3||c.type!=='unit')continue;
  total++;if(c.collectible)collectible++;
  const desc=StageScore.describe(c.code);
  const p=CardStage.get({s:{}},c);
  assert(p.score&&p.hit>0&&p.hit<p.d,c.code);
  assert(!CardStage.get({preview:true},c));
  names.add(c.name);
  if(p.score.art){
    assert(!p.score.play,c.code);custom.add(c.code);continue;
  }
  assert(desc&&StageTheatre.stageFor(desc.scene),c.code+' '+desc.scene);
  if(StagePoses[c.code])assert.equal(desc.scene,StagePoses[c.code]);
  assert(!patterns.has(desc.key),c.code+' matched '+patterns.get(desc.key));
  props.add(desc.scene);patterns.set(desc.key,c.code);
  for(const dir of [-1,1]){
    const points=StageTheatre.landing(desc,.72,.8,dir);
    assert(points.every((p,i)=>!p.transform.match(/NaN|Infinity/)&&(!i||points[i-1].offset<p.offset)),c.code);
    assert.equal(points.at(-1).offset,1)
  }
}
let clips=0;
const seen=new Set;
for(const [id,events] of Object.entries(film))for(const [event,art] of Object.entries(events)){
  const c=E.byCode(id);
  assert(c,id);
  const track=CardStage.get({s:{}},c,event);
  assert.equal(track.score.art.clip,art.clip);
  assert(!track.score.play,id);
  for(const a of [art,...art.variants||[]]){
    assert(StageScore.director(a.clip),id+' missing director');
    assert(Number.isFinite(a.span)&&a.span>0&&!seen.has(a.clip));seen.add(a.clip)
  }
  clips++;
}
assert.equal(seen.size,282);
assert.equal(StagePoses.DED_522,'soup');assert.equal(StagePoses.EX1_572,'dreamfire');
assert.equal(StagePoses.EDR_000,'seedfire');
console.log({total,collectible,names:names.size,storyboards:custom.size,generated:patterns.size,
   poses:props.size,actions:clips,clips:seen.size,cards:Object.keys(film).length});
