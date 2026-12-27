'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
process.chdir(path.resolve(__dirname,'..'));
const read=k=>fs.readFileSync('源码/'+k,'utf8');
const repairs=require('../源码/print-repairs.cjs')();
const {alpha,aliases,gems}=repairs;
const box=vm.createContext({console,performance,structuredClone,URL,atob,Blob,main:{addEventListener(){}},b:(a,c)=>c});
vm.runInContext(require('../源码/compile-engine.cjs')(),box);
box.E=box.Engine;
const ui=read('ui.js').replace('/*FACE_REPAIRS*/{}',()=>JSON.stringify(repairs));
vm.runInContext(ui.slice(ui.indexOf('const prints='),ui.indexOf('const printed='))+
 ui.slice(ui.indexOf('function face('),ui.indexOf('function chooseJob(')),box);
vm.runInContext(read('deckbook.js')+'\n'+read('collection.js').replace(
 'return {active,reset,open,render,action,back};',
 'return {pageOfCards,filter(mode,cost){state={...blank(),mode,cost,job:"全部"};return candidates()}};'),box);
for(const mode of ['标准','狂野']){
 const book=box.Collection,all=book.filter(mode,-1);
 let n=0;
 for(let i=0;i<=7;i++){
   const cards=book.filter(mode,i);
   assert.ok(cards.every(c=>i===7?c.cost>=7:c.cost===i));
   assert.doesNotMatch(book.pageOfCards(),/仅基础效果|部分效果/);
   n+=cards.length;
 }
 assert.equal(n,all.length);
}
const whitemane=box.Collection.filter('狂野',6).find(c=>c.name==='大检察官怀特迈恩');
assert.ok(whitemane);
assert.match(box.face(whitemane),/FCORE_EX1_190\.webp/);
assert.deepEqual([whitemane.cost,whitemane.atk,whitemane.hp],[6,5,7]);
for(const [id,ref] of Object.entries({...aliases,...gems})){
 const c=box.E.byCode(id);
 assert.equal(c.cost,box.E.byCode(ref).cost);
 assert.ok(box.face(c).includes('Cards/F'+ref+'.webp'));
}
assert.equal(Object.keys(aliases).length,4);
assert.equal(Object.keys(gems).length,5);
assert.equal(Object.keys(alpha).length,11);
const colors=b=>b.subarray(38+b.readUInt32LE(34)+(b.readUInt32LE(34)&1));
for(const [id,data] of Object.entries(alpha)){
 const raw=fs.readFileSync('App/Cards/F'+id+'.webp'),tex=Buffer.from(data,'base64');
 assert.equal(tex.readUInt32LE(4),tex.length-8);
 assert.ok(colors(raw).equals(colors(tex)),id+' source RGB');
 assert.ok(tex.readUInt32LE(34)>raw.readUInt32LE(34));
 const c=box.E.byCode(id),url=box.fullFaceURL(c);
 assert.ok(url.startsWith('blob:')&&box.face(c).includes(url));
 assert.equal(box.fullFaceURL({...c,faceCode:id,code:'test'}),url);
 URL.revokeObjectURL(url);
}
console.log('Collection filters, 9 mana prints and 11 alpha planes passed');
