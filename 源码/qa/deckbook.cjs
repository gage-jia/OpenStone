'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
eval(require('../compile-engine.cjs')().replace('globalThis.Engine={','globalThis.Engine={modifyCard,effects,'));
eval(fs.readFileSync(require.resolve('../deckbook.js'),'utf8')
 .replace('/*HERO_ALIASES*/{}',JSON.stringify(require('../draftdata.json').deckHeroes)));
const E=Engine,B=DeckBook,get=E.byCode,all=require('../constructed.json');
const blank=(cl='法师',mode='狂野')=>({cl,mode,main:[],side:[],name:'新套牌',total:0});
let decks=0,bands=0;
for(const [mode,{decks:presets}] of Object.entries(all)){
 const pool=B.pool[mode],keys=new Set(pool.map(B.key));
 assert.equal(keys.size,pool.length);
 assert.ok(pool.every(c=>c.collectible&&c.playable&&c.constructedPool.includes(mode)&&!B.parent[c.code]));
 for(const c of E.library.filter(c=>c.constructedPool?.includes(mode)))assert.ok(keys.has(B.key(c)),c.code);
 for(const d of presets){
   const decoded=B.decode('### 组牌测试\n#\n'+d.code+'\n# 从剪贴板复制');
   assert.equal(decoded.cl,d.cl);assert.equal(decoded.name,'组牌测试');
   assert.equal(B.encode(decoded),d.code);
   const match=E.constructedMatch(mode,{...decoded,idx:1011},presets[(d.idx+1)%33],{seed:77});
   assert.equal(match.p[0].constructed.main.length,d.total);
   if(d.band.length){
     assert.deepEqual(match.p[0].constructed.side.ETC_080.map(id=>E.card(id).code).sort(),d.band.slice().sort());
     bands++;
   }
   decks++;
 }
}
for(const c of E.library){
 if(c.extended){
   const copy=E.modifyCard(c,{cost:-2,atk:1,hp:1,opponentCopy:true,shield:true});
   assert.ok(Number.isSafeInteger(copy),c.code);
   const restored=E.card(JSON.parse(JSON.stringify(copy)));
   assert.equal(restored.code,c.code);assert.equal(restored.opponentCopy,true);
   assert.equal(E.effects[copy],E.effects[c.id]);
   if(c.type==='unit'&&c.hp&&c.hp<62&&c.atk<62){
     assert.equal(restored.atk,c.atk+1,c.code);assert.equal(restored.hp,c.hp+1,c.code);
   }
   const foil=E.modifyCard(c,{foil:true});
   assert.equal(E.card(foil).golden,true);assert.equal(E.card(foil).code,c.code);
 }
 for(const prefix of ['F','A'])assert.ok(fs.existsSync(path.join(__dirname,'../../App/Cards/'+prefix+c.code+'.webp')),c.code);
}
assert.notEqual(B.key(get('CORE_EDR_001')),B.key(get('EDR_001')));
for(const text of ['','AAEAAAAAA','AAE'+'A'.repeat(4000),all.狂野.decks[0].code.slice(0,-8)])assert.throws(()=>B.decode(text));
const deck=blank('战士');
assert.equal(B.change(deck,'ETC_080',1),'');
assert.ok(B.change(deck,'ETC_080',1));
for(const k of ['CFM_790','LOOT_516','TID_714'])assert.equal(B.change(deck,k,1,'ETC_080'),'');
assert.equal(deck.total,1);
assert.ok(B.change(deck,'LOOT_516',1,'ETC_080'));
assert.equal(B.change(deck,'ETC_080',-1),'');assert.equal(deck.side.length,0);
for(const [k,children] of Object.entries(B.parent)){
 const d=blank(get(children).jobs[0]);assert.ok(B.change(d,k,1));
 assert.equal(B.change(d,children,1),'');assert.ok(B.has(d,k));assert.equal(B.change(d,k,-1),'');assert.equal(d.total,0);
}
assert.equal(decks,66);console.log({decks,bands,prints:E.library.length,wild:B.pool.狂野.length,standard:B.pool.标准.length});
