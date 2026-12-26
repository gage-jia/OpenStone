// Exercise generated cards in the same registry as an offline arena match.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {fresh,c,act,E}=require('./exp-units.cjs');
const root=path.resolve(__dirname,'../../App/Cards');
const id=k=>c(k).id,save=s=>JSON.parse(JSON.stringify(s));
const play=(s,index=0,target)=> {
 const actions=E.actions(s).filter(a=>a.type==='play'&&a.index===index);
 act(s,actions.find(a=>a.target===target)||actions[0]);
};
const codes=list=>Array.from(list,k=>E.card(k).code);
const round=s=>{act(s,{type:'end'});act(s,{type:'end'})};
const asset=file=>assert(fs.statSync(path.join(root,file)).size>500,file);
const print=(n,k)=>{
 const x=E.card(n),face=c(k);
 assert.equal(x.code,k);assert(E.sameCard(n,face.id));
 for(const field of ['name','text','cost','type'])assert.equal(x[field],face[field],k+' '+field);
 assert.equal(E.card(E.modifyCard(n,{setCost:1})).code,k);
 assert.equal(E.card(5000+n%5000).code,k);
 asset('F'+k+'.webp');asset('A'+k+'.webp');
};
const drinks=[
 ['VAC_323','VAC_323t','VAC_323t2'],['VAC_404','VAC_404t1','VAC_404t2'],
 ['VAC_916','VAC_916t2','VAC_916t3'],['VAC_520','VAC_520t','VAC_520t2'],
 ['VAC_951','VAC_951t','VAC_951t2'],['VAC_338','VAC_338t','VAC_338t2']
];
for(const chain of drinks){
 for(let first=0;first<3;first++){
   // A gallery scene can start with any of the supplied prints.
   let s=fresh();const t=E.summon(s,s.p[1],c('CORE_EX1_414'));t.hp=t.maxHp=30;
   s.p[0].hand=[id(chain[first]),id('CORE_GVG_085')];
   const name=c(chain[0]).name;
   for(let i=first;i<3;i++){
     s=save(s);
     const p=s.p[0],slot=p.hand.findIndex(k=>E.card(k).name===name);
     assert(slot>=0);print(p.hand[slot],chain[i]);
     play(s,slot,t.uid);
     if(i<2)assert(s.events.some(e=>e.type==='gain'&&E.card(e.id)?.code===chain[i+1]));
   }
   assert(!s.p[0].hand.some(k=>E.card(k).name===name));
   if(chain[0]==='VAC_323')assert.equal(s.p[1].armor,20-(3-first));
 }
}
console.log('PASS six drinks, all 18 starting stages, copies, discounts, reload, last serving');
{
 const fronts=['WORK_050','WORK_017','WORK_030'];
 let s=fresh();s.p[0].hand=fronts.map(k=>E.modifyCard(5000+id(k),{cost:-1}));
 round(s);s=save(s);
 for(const [i,k] of fronts.entries()){
   const x=E.card(s.p[0].hand[i]);
   assert.equal(E.originalId(x),7416+i);assert.equal(x.cost,c(k).cost-1);
   print(2416+i,k+'t');
 }
 const fork=save(s),enemy=E.summon(fork,fork.p[1],c('CORE_EX1_414'));
 const before=enemy.hp;play(fork,1,enemy.uid);assert(enemy.silenced);assert.equal(enemy.hp,before-2);
 round(s);s=save(s);assert.deepEqual(codes(s.p[0].hand.slice(0,3)),fronts);
 for(const [i,k] of fronts.entries())assert.equal(E.card(s.p[0].hand[i]).cost,c(k).cost-1);
 s.p[0].hand=fronts.map(k=>id(k+'t'));round(s);
 assert.deepEqual(codes(s.p[0].hand.slice(0,3)),fronts);
}
console.log('PASS three double-sided brochures and Gilneas target, round-trip on golden and canonical faces');
const treasures=['VAC_702t','VAC_702t2','VAC_702t3','VAC_702t4'];
for(const [pick,k] of treasures.entries()){
 let s=fresh();s.p[0].hand=[id('VAC_702')];s.p[0].deck=[];
 play(s);s=save(s);assert.deepEqual(codes(s.choice.ids),treasures);
 s.choice.ids.forEach((n,i)=>print(n,treasures[i]));
 act(s,{type:'choose',index:pick});s=save(s);
 const p=s.p[0];assert.deepEqual(codes(p.hand),[k]);
 assert.deepEqual(codes(p.deck).sort(),treasures.filter(name=>name!==k).sort());
 E.draw(s,p,3);assert.deepEqual(codes(p.hand).sort(),treasures.slice().sort());
 if(pick===0){
   play(s);assert.equal(s.choice.mode,'treasureCrown');const chosen=s.choice.ids[0];
   act(s,{type:'choose',index:0});assert(p.board.slice(-2).every(u=>E.sameCard(u.id,chosen)));
 }else if(pick===1){
   p.deck=[id('CORE_CS2_029')];play(s);assert.equal(p.hand.length,10);
   assert(codes(p.hand.slice(3)).every(code=>code==='CORE_CS2_029'));
 }else if(pick===2){
   p.deck=['EX1_279','CORE_CS2_029','GAME_005'].map(id);play(s);
   assert.deepEqual(p.hand.slice(0,3).map(n=>E.card(n).cost),[3,3,3]);
   assert.deepEqual(p.hand.slice(3).map(n=>E.card(n).cost),[1,1,1]);
   assert(s.events.filter(e=>e.type==='draw').every(e=>E.card(e.id).cost===1));
 }else{
   play(s);assert(p.board.at(-1).guard);
   assert(p.hand.every(n=>E.card(n).rarity===3&&E.card(n).costDelta===-1));
 }
}
console.log('PASS all four Marin choices, shuffle, redraw, effects, Wand sets only its own draws to 1');
{
 let faceCount=0,artCount=0,extraCount=0;
 for(let n=2000;n<3000;n++){
   const x=E.card(n);if(!x)continue;
   if(x.faceCode){
     const face=c(x.faceCode);assert(face);assert.equal(x.type,face.type);
     asset('F'+x.faceCode+'.webp');asset('A'+x.faceCode+'.webp');faceCount++;
     if(x.tMech){
       const stats={97:[9,6,5],95:[7,3,5],93:[7,7,6]};
       assert.equal(x.faceCode,'TOY_330');
       assert.deepEqual([x.cost,x.atk,x.hp],stats[x.tMech]);
     }else if(E.effects[n]?.play)assert.equal(x.cost,face.cost,x.name);
   }
   if(x.artCode){asset('A'+x.artCode+'.webp');artCount++}
   if(x.extraFace){asset('TokenFaces/'+x.extraFace+'.png');extraCount++}
 }
 assert.equal(E.card(2591).cost,2);assert.equal(E.card(2591).faceCode,'VAC_525t2');
 assert.equal(E.cards.length,1041);assert.equal(E.library.filter(x=>!x.constructedOnly).length,1759);assert.equal(E.library.length,Object.keys(require('../catalog.json')).length);
 for(const [first,codes] of [
   [2145,['VAC_907t1','VAC_907t2','VAC_907t3']], [2769,['MIS_916a','MIS_916b','MIS_916c']],
   [2502,['FIR_951t2','FIR_951t3','FIR_951t4']], [2593,['EDR_813a','EDR_813b','EDR_570A','EDR_570B']]
 ])codes.forEach((code,i)=>{
   const item=E.card(first+i);
   assert.equal(item.faceCode,code);
   assert.equal(item.name,E.byCode(code).name);
   assert.equal(item.cost,0);
 });
 for(let i=2060;i<=2070;i++)assert.equal(E.byCode(E.card(i).faceCode).name,E.card(i).name);
 assert(faceCount>=245&&extraCount>=70);
 console.log('PASS generated artwork tables',JSON.stringify({faceCount,artCount,extraCount}));
}
