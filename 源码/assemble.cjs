process.chdir(__dirname);
const fs=require('fs');
// Keep large data tables out of JavaScriptCore's object-literal bytecode.
const table=json=>'JSON.parse('+JSON.stringify(json)+')';
function read(f){
 const source=fs.readFileSync(f,'utf8');
 if(f==='exp-all.js'&&source.startsWith('const ExpAll={')){
   const json=source.slice('const ExpAll='.length).trim().replace(/;$/,'');
   return 'const ExpAll='+table(JSON.stringify(JSON.parse(json)))+';'
 }
 if(f==='ui.js')return source.replace('/*FACE_REPAIRS*/{}',()=>JSON.stringify(require('./print-repairs.cjs')()));
 if(f!=='boardv2.css')return source;
 return source.replace('__LOCAL_FIGURES__',()=>fs.readFileSync('figures.ttf').toString('base64'));
}
// Keep room images out of the DOM and the CSS custom properties inherited
// by every element. The offline pack and native builds share these files.
const pics=['lobby','table','desk','playroom','draftroom'];
const rooms='../App/Cards/Rooms';
fs.mkdirSync(rooms,{recursive:true});
for(const name of pics)fs.copyFileSync(name+'.jpg',rooms+'/'+name+'.jpg');
// Bundle the board fittings as local vector textures. WebKit shares them across both rows.
const fittings=fs.readdirSync('metal').filter(f=>f.endsWith('.svg')).sort().map(f=>
 '--metal-'+f.slice(0,-4)+':url(data:image/svg+xml;base64,'+fs.readFileSync('metal/'+f).toString('base64')+');').join('');
let html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"><meta name="theme-color" content="#072433"><link rel="icon" type="image/png" href="Cards/OpenStone.png"><link rel="apple-touch-icon" href="Cards/OpenStone.png"><title>OpenStone</title>';
html+='<style>:root{'+fittings+pics.map(p=>'--'+p+':url(Cards/Rooms/'+p+'.jpg);').join('')+'}\n'+read('ui.css')+read('land.css')+read('theme.css')+read('season.css')+read('handbook.css')+read('arena.css')+read('lobby.css')+read('motion.css')+read('sorcery.css')+read('opener.css')+read('touch.css')+read('history.css')+read('bg/style.css')+read('pieces.css')+read('harbor.css')+read('impact.css')+'</style>';
html+='<style>'+['replay.css','starting.css','fan.css','timing.css','boardv2.css','draftv2.css','details.css','rewind.css','secrets.css','finale.css','retire.css','power-read.css','live-stats.css','exp-motion.css','exp-season.css','hand-highlight.css','active-text.css','assembly-ui.css','pile-peek.css','forge.css','fatigue.css','constructed.css','collection.css','adventure.css','ladder.css'].map(read).join('\n')+'</style>';
html+='<body><div id="sea"></div><div id="shell"><main></main><div id="layer"></div><div id="fx"></div><div id="message" role="status"></div></div>';
const engine=require('./compile-engine.cjs')();
eval(engine);
console.log(Engine.library.length,Engine.cards.length,Engine.jobs.map(j=>j+' '+Engine.cards.filter(c=>c.jobs.includes(j)).length));
for(let f of ['engine.js','replay.js','audio.js','entrance-voice.js','heroes.js','ui.js','ladder.js','dashboard.js','power-icons.js','power-read.js','adaptation.js','season.js','handbook.js','pieces.js','harbor.js','secrets.js','finale.js','rival-worker.js','active-text.js','assembly-ui.js','battle.js','spell-force.js','volley.js','sorcery.js','forge.js','fatigue.js','deck-motion.js','motion.js','exp-all.js','particle-matte.js','stage-special.js','stage-intent.js','stage-fields.js','stage-support.js','stage-panorama.js','stage-brush.js','stage-nature.js','stage-relic.js','stage-scenes.js','stage-workshop.js','stage-wild.js','stage-action.js','stage-poses.js','stage-objects.js','stage-theatre.js','stage-take-a.js','stage-take-b.js','stage-take-c.js','stage-patina.js','stage-abyss.js','stage-omen.js','stage-score.js','stage-west.js','stage-motion.js','exp-motion.js','opener.js','touch.js','history.js','pile-peek.js','traditional-match.js','deckbook.js','collection.js','constructed-ui.js','adventure.js'])html+=(f==='engine.js'?'<script id="arenaRules">\n':'<script>\n')+(f==='engine.js'?engine:read(f).replace('/*ARTIST_CUES*/{}',()=>table(read('../scripts/stage-cues.json'))).replace('/*ENTRANCE_VOICES*/{}',()=>fs.existsSync('entrance-voices.json')?read('entrance-voices.json'):'{}').replace('/*STAGE_DESIGN*/{}',()=>fs.existsSync('stage-design.json')?table(read('stage-design.json')):'{}').replace('/*STAGE_DATA*/{}',()=>fs.existsSync('stage-data.json')?table(read('stage-data.json')):'{}').replace('/*HERO_ALIASES*/{}',()=>JSON.stringify(JSON.parse(read('draftdata.json')).deckHeroes||{})).replace('/*ADVENTURE_DATA*/{}',()=>fs.existsSync('adventure-data.json')?table(require('./adventure-catalog.cjs')(read('adventure-data.json'))):'{}').replace('/*BUILTIN_DECKS*/{}',()=>read('constructed.json')).replace('/*BOUNDS*/{}',()=>read('art-bounds.json')).replace('/*HANDBOOK*/',()=>read('handbook.json'))).replaceAll('</script>','<\\/script>')+'\n</script>';
for(const f of ['core','recruit','powers','spells','fight','bots','view']){
 const js=read('bg/'+f+'.js').replace('/*BGDATA*/',()=>table(read('bg/cards.json'))).replace('/*BGTERMS*/',()=>table(read('bg/terms.json')));
 new Function(js);
 html+='<script>\n'+js.replaceAll('</script>','<\\/script>')+'\n</script>';
}
html+='<script>\n'+read('startup.js')+'\n</script>';
html+='</body></html>\n'; fs.writeFileSync('../App/index.html',html);
// The optional QA build runs scripted game states with saves disabled.
const trial=`if(location.hash==='#cadence'){${read('qa/cadence.js')}}else if(location.hash==='#volley'){${read('qa/volley.js')}}else if(location.hash==='#workshop'){${read('qa/workshop.js')}}else if(location.hash==='#glow'){${read('qa/glow.js')}}else if(location.hash==='#season'){${read('qa/exp-trial.js')}}else if(location.hash==='#power'){${read('qa/powers.js')}}else if(location.hash==='#jjc'){${read('qa/jjc.js')}}else{${read('qa/tryout.js')}}`;
new Function(trial);
const preview=html.replace('<meta charset="utf-8"/>','<meta charset="utf-8"/><base href="App/">')
 .replace('<title>OpenStone</title>','<title>OpenStone · 手感试玩</title>')
 .replaceAll('localStorage.', 'trialStorage.')
 .replace('<body>','<body><script>const trialStorage={getItem(){return null},setItem(){}};</script>')
 .replace(read('startup.js'),()=>trial);
if(preview.includes('localStorage.')||!preview.includes(trial))throw Error('手感试玩构建失败');
fs.writeFileSync('../手感试玩.html',preview);
