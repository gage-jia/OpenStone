// Use the same season registry and rule modules in the browser, worker and offline tests.
const fs=require('node:fs'),read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
// Repeated field names used to outweigh the card text. Store each key
// sequence once and preserve input order, empty arrays and optional fields.
function packCatalogue(current){
 const keys=[],rows=[],index=new Map();
 for(const [code,card] of Object.entries(current)){
   const fields=Object.keys(card),key=JSON.stringify(fields);
   if(!index.has(key)){index.set(key,keys.length);keys.push(fields)}
   rows.push([code,index.get(key),...Object.values(card)])
 }
 return {keys,rows}
}
function source(){
 const current=JSON.parse(read('catalog.json')),old=JSON.parse(read('compat.json'));
 let n=1760;
 for(const [code,c] of Object.entries(old)){
   if(current[code]&&!current[code].constructedOnly)continue;
   // Previous definitions are private effect dependencies and fixed training scenarios.
   // Never expose them as pack contents, random discoveries or book entries.
   if(n===2000)n=4186;
   if(current[code]){
     if(current[code].number!==n)throw Error('兼容编号冲突 '+code);
     n++;continue;
   }
   current[code]={...c,number:n++,legacy:true}
 }
 if(fs.existsSync(__dirname+'/adventure-cards.json')){
   const local=JSON.parse(read('adventure-cards.json'));
   for(const [code,c] of Object.entries(local)){
     if(current[code]||!c.adventureOnly||c.number<32768*8192||c.number>=(32768+6384)*8192)
       throw Error('冒险卡牌编号冲突 '+code);
     current[code]=c;
   }
 }
 const ids=Object.values(current).map(c=>c.number);
 if(new Set(ids).size!==ids.length||ids.some(id=>id<=0||id>=5000&&id%8192!==0||id>=2000&&id<=3000))
   throw Error('卡牌编号重复或占用衍生物区间');
 for(const c of Object.values(current))for(const k of ['flavor','artist','howToEarn','howToEarnGolden','collectionText'])delete c[k];
 const rules=['jobsA.js','jobsB.js','quests.js','exp-units.js','exp-casts.js','exp-features.js','exp-assembly.js','exp-highlight.js','constructed-rules.js','constructed-more.js','traditional-engine.js','rival-plan.js','collection-effects.js','collection-powers.js','standard-spells.js','adventure-fight.js','adventure-items.js','deck-specials.js'].map(read).join('\n');
 // Parse card data without compiling thousands of object literals in both
 // WebKit and the offline opponent worker. Preserve numeric IDs and order.
 const catalog='JSON.parse('+JSON.stringify(JSON.stringify(packCatalogue(current)))+')';
 return require('./model/embed.cjs')+'\n'+read('engine.js').replace('/*CATALOG*/',()=>catalog).replace('/*DRAFTDATA*/',()=>read('draftdata.json')).replace('/*JOBS*/',()=>rules).replace('/*TOKEN_FACES*/',()=>read('exp-token-faces.js'))
}
module.exports=source;
