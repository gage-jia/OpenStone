// Offline review tool. Uses the same painter and clock as the personal build.
// The reference pane alone reads the original local GIF after an explicit click.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),src=path.join(root,'源码');
const E=require('../源码/exp-engine.cjs'),film=require('../scripts/stage-cues.json');
const book=require('../源码/stage-design.json');
const read=f=>fs.readFileSync(path.join(src,f),'utf8');
const make=v=>JSON.stringify(v).replaceAll('<','\\u003c');
const sources='brush nature relic scenes wild workshop action poses objects theatre take-a take-b take-c patina abyss omen score'.split(' ')
 .map(k=>read('stage-'+k+'.js')).join('\n').replace('/*ARTIST_CUES*/{}',()=>make(film));
const actors=E.library.filter(c=>c.rarity===3&&c.type==='unit'||film[c.code]);
const ids=new Set(actors.flatMap(c=>[c.code,...(c.links||[])]));
const cast=E.library.filter(c=>ids.has(c.code)).map(({code,faceCode,extraFace,name,set,jobs,links,secret,type,rarity,dbfId,collectible,text,tribes})=>
 ({code,pic:extraFace||faceCode||code,name,set,jobs,links,secret,type,rarity,dbfId,collectible,text,tribes}));
const entries=Object.entries(film).flatMap(([id,cues])=>Object.entries(cues)
 .flatMap(([part,take])=>[take,...take.variants||[]].map(({clip,span})=>[id,part,clip,span])));
const refsPath=path.join(src,'private','references.json');
const references=fs.existsSync(refsPath)?JSON.parse(fs.readFileSync(refsPath,'utf8')):{};
const style=Object.fromEntries(actors.map(c=>{
 const {tone,local,area}=book[c.code]||{};return [c.code,{tone,local,area}]
}));
const palettes=read('stage-fields.js').match(/const palettes=\{[\s\S]*?\n \};/)[0];
const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>OpenStone · 动画预览</title>'+
read('stage-review.html').replace('/*RUNTIME*/',()=>[
 'const cast='+make(cast)+',entries='+make(entries)+',refs='+make(references)+',styles='+make(style)+';',
 palettes,sources].join('\n').replaceAll('</script>','<\\/script>'));
fs.writeFileSync(path.join(root,'动画预览.html'),html);
console.log('Reference actions',entries.length,'Legendary minions',actors.filter(c=>c.rarity===3&&c.type==='unit').length);
