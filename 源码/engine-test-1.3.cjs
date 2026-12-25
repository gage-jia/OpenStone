'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
const catalog=JSON.parse(read('catalog.json'));
const jobs=['jobsA.js','jobsB.js'].filter(f=>fs.existsSync(__dirname+'/'+f)).map(read).join('\n');
const engineSource=require('./model/embed.cjs')+'\n'+read('engine.js').replace('/*CATALOG*/',()=>JSON.stringify(catalog)).replace('/*JOBS*/',()=>jobs)
 .replace('/*DRAFTDATA*/',()=>read('draftdata.json')).replace('/*QUESTS*/',()=>fs.existsSync(__dirname+'/quests.js')?read('quests.js'):'')
 .replace('globalThis.Engine={','globalThis.Engine={tours,titanOptions,rattle,hooks,damage,heal,buff,transform,modifyCard,modifyHand,drawModified,discardAt,silence,destroy,settle,imbue,playFree,darkGift,darkDiscover,summon,locations,launch,building,crew,draw,readyTeam,setSecret,give,isStarting,');
eval(engineSource);
const E=Engine,N=+process.argv[2]||88,code=id=>E.card(id).code,id=k=>E.byCode(k).id;
console.log('Library',E.library.length,'playable',E.cards.length,'legendaries',E.cards.filter(c=>c.rarity===3).length);
assert.equal(E.library.length,Object.keys(catalog).length);
assert.equal(E.cards.length,1185);
assert.equal(E.cards.filter(c=>c.draft==='传说主牌'&&E.jobs.some(job=>E.readyTeam(c,job))).length,141);
assert.equal(E.boardLimit,7);
assert.equal(new Set(E.cards.map(c=>c.code)).size,E.cards.length);
for(const [idx,[key,raw]] of Object.entries(catalog).entries()){
 const c=E.card(idx+1);assert.equal(c.code,key);assert.equal(c.name,raw.name);assert.equal(c.cost,raw.cost||0);
 if(c.type==='weapon'){assert.equal(c.hp,0);assert.equal(c.durability,raw.durability||raw.health);assert(c.durability>0)}
 assert.equal(c.playable,E.cards.includes(c));assert.equal(c.desc,raw.desc);assert(Array.isArray(c.tribes));
}
function validate(s){
 const used=new Set([0,1]);
 for(const p of s.p){
   assert(p.hand.length<=10);assert(p.mana>=0&&p.maxMana<=p.cap);assert(p.board.length<=E.boardLimit);
   assert(!p.weapon||Number.isInteger(p.weapon.atk)&&p.weapon.atk>=0&&Number.isInteger(p.weapon.durability)&&p.weapon.durability>0);
   assert(p.atk>=0);
   assert(p.hp<=p.maxHp);assert(s.phase==='over'||p.hp>0);
   for(const u of p.board){
     assert(u.side===p.side);assert(u.hp<=u.maxHp&&u.hp>0&&u.atk>=0,JSON.stringify(u));
     assert(!used.has(u.uid));used.add(u.uid);assert(E.card(u.id));
   }
   for(const key of ['hand','deck','deaths'])assert(p[key].every(id=>E.card(id)?.playable),key+' '+p[key]);
 }
 if(s.choice)assert(s.choice.ids.length>0&&s.choice.ids.length<=4&&s.choice.ids.every(id=>E.card(id)?.playable));
}
function expect(s,a){assert(E.act(s,a),JSON.stringify(a));validate(s)}
function start(job='法师',enemyJob='猎人'){
 const s=E.create(null,null,{first:0,job,enemyJob,seed:765});
 E.mulligan(s);s.p[0].mana=s.p[0].maxMana=10;s.p[1].board=[];s.next=2;return s;
}
function play(s,k,target=null){
 const p=s.p[s.active];p.hand=[id(k)];p.mana=10;
 expect(s,{type:'play',index:0,target});
}
function copyTests(){
 const reload=s=>JSON.parse(JSON.stringify(s)),end=s=>expect(s,{type:'end'}),round=s=>{end(s);end(s)};
 const choose=(s,i=0)=>expect(s,{type:'choose',index:i});
 const playSlot=(s,i=0,target=null)=>expect(s,{type:'play',index:i,target});
 const base=id('TIME_045'),spell=id('CS2_029'),w=id('VAC_330');
 let s=start(),p=s.p[0],q=s.p[1];
 p.hand=[base,base,spell,w];q.hand=p.hand.slice();
 const first=E.modifyHand(s,p,0,{cost:-1,atk:2,hp:3,rush:true,guard:true,lifesteal:true});
 const other=E.modifyCard(base,{setCost:0,atk:2,shield:true});
 const powerful=E.modifyCard(base,{atk:409,hp:505,setCost:251,guard:true,shield:true,haste:true,rush:true,stealth:true,windfury:true,elusive:true,lifesteal:true,poison:true,reborn:true,temporary:true,autoDiscount:true,spellGift:true});
 assert(Number.isSafeInteger(powerful));assert.equal(E.card(powerful).atk,410);
 assert.equal(E.card(powerful).hp,509);assert(E.card(powerful).temporary);
 assert.equal(E.cost(s,p,0),2);assert.equal(E.cost(s,p,1),3);assert.deepEqual(q.hand,[base,base,spell,w]);
 assert.deepEqual([E.card(first).atk,E.card(first).hp,E.card(base).hp],[3,7,4]);
 assert.equal(E.modifyCard(E.modifyCard(base,{atk:2,cost:-3}),{atk:-2,cost:3}),base);
 assert(E.sameCard(E.modifyCard(5000+base,{cost:2}),base));assert.equal(E.originalId(other),base);
 E.modifyHand(s,p,2,{setCost:0});E.modifyHand(s,p,3,{atk:1,hp:3,cost:2});
 const saved=reload(s);
 eval(engineSource);const clean=globalThis.Engine;globalThis.Engine=E;
 assert.equal(clean.card(first).hp,7);assert.equal(clean.card(powerful).atk,410);
 assert.deepEqual(clean.actions(saved),E.actions(s));
 assert( clean.act(saved,{type:'play',index:2,target:1}) );assert.equal(saved.p[1].hp,24);
 assert.equal(saved.p[0].mana,10);assert.equal(s.p[1].hp,30);
 const untouched=JSON.stringify(s);E.ai(s);assert.equal(JSON.stringify(s),untouched);
 playSlot(s);const v=p.board[0];assert.equal(v.id,base);assert(v.guard&&v.rush&&v.lifesteal);assert.equal(v.hp,7);
 E.silence(s,v);assert.equal(v.hp,4);assert.equal(v.atk,1);assert(!v.guard);
 playSlot(s,2);assert.equal(p.weapon.atk,4);assert.equal(p.weapon.durability,5);
 p.deck=[base,spell];const found=E.drawModified(s,p,c=>c.hp,{atk:4,hp:5});assert.equal(found.atk,5);
 assert.equal(E.discardAt(s,p,p.hand.length-1).hp,9);assert.equal(E.card(base).hp,4);
 s=start();play(s,'GDB_723');assert.equal(s.p[0].hand.length,3);assert(s.p[0].hand.every(n=>E.card(n).temporary));
 end(s);assert.equal(s.p[0].hand.length,0);
 s=start();play(s,'TIME_102');const a=s.p[0].hand[0];assert.equal(E.card(a).cost,8);round(s);assert.equal(E.card(s.p[0].hand[0]).cost,7);
 s=start();s.p[0].hand=[id('WON_140'),base,base];playSlot(s);
 assert(s.p[0].hand.every(n=>E.card(n).atk===2&&E.card(n).cost===2));
 s=start();s.p[0].hand=[id('GDB_341'),spell,id('GDB_341'),id('GDB_341')];playSlot(s,1,1);
 assert.deepEqual(s.p[0].hand.map(n=>E.card(n).cost),[7,7,8]);
 s=start();play(s,'GDB_143');s.p[0].hand=[spell,base];playSlot(s,0,1);
 assert(E.card(s.p[0].hand[0]).spellGift);playSlot(s);
 s.p[0].hand=[spell,base];s.p[0].mana=10;playSlot(s,0,1);assert(E.card(s.p[0].hand[0]).spellGift);
 s=start();play(s,'LOE_076');const picks=s.choice.ids.map(n=>E.card(n).skillJob);
 assert.equal(picks.length,3);assert(!picks.includes('法师'));s=reload(s);choose(s,1);
 assert.equal(s.p[0].job,'法师');assert.equal(E.skillFor(s.p[0]).job,picks[1]);
 s=start();play(s,'EDR_469');assert(s.p[0].board[0].dormant);
 assert(!E.actions(s).some(x=>x.target===2));expect(s,{type:'skill',target:1});assert(!s.p[0].board[0].dormant);
 s=start();play(s,'EDR_979');round(s);assert.equal(s.p[0].armor,3);assert.equal(s.p[0].board[0].wakeTurns,1);
 round(s);assert.equal(s.p[0].armor,6);assert(!s.p[0].board[0].dormant);assert(!s.p[0].board[0].ready);
 s=start();play(s,'TIME_045');round(s);play(s,'TLC_243');assert(s.p[0].board[1].immune);end(s);assert(!s.p[0].board[1].immune);
 s=start();play(s,'TLC_251');round(s);play(s,'TLC_429');assert.equal(s.p[0].board.length,6);assert(!s.p[0].moreKindred);
 s=start();play(s,'TIME_004');assert.equal(s.choice.mode,'rewind');
 const keep=reload(s);choose(keep);choose(s,1);assert.equal(s.p[1].hp,23);assert.equal(keep.p[1].hp,23);
 assert.equal(s.p[0].history.length,1);assert.equal(s.p[0].mana,10-E.byCode('TIME_004').cost);
 s=start();play(s,'TIME_038');for(let j=3;j>=1;j--){assert.equal(s.choice.left,j);s=reload(s);choose(s,1)}
 assert.equal(s.p[0].history.length,1);assert(s.p[0].board.length>=3);
 s=start();play(s,'TIME_045');play(s,'TLC_252',2);const bones=E.card(s.p[0].hand[0]);
 assert.equal(bones.payload,2049);assert.equal(bones.hp,0);s=reload(s);playSlot(s,0,3);assert.equal(E.entity(s,3).atk,4);
 s=start();s.p[0].deck=[base,other,spell];play(s,'VAC_935');s=reload(s);playSlot(s);assert.deepEqual(s.p[0].hand,[spell,other]);
 s=start();s.p[0].hand=[spell,id('TOY_054')];playSlot(s,0,1);playSlot(s);assert.equal(s.choice.mode,'grader');
 s=start();s.p[0].hand=[id('TIME_051'),id('TOY_341')];playSlot(s);assert(!E.card(s.p[0].hand[0]).handActive);
 s=start();s.p[0].hand=[id('EDR_978'),id('TOY_341')];playSlot(s);s.p[0].mana=10;playSlot(s,0,1);assert.equal(s.p[1].hp,26);
 s=start();play(s,'VAC_444');const arranged=[];for(let i=0;i<3;i++){arranged.push(s.choice.ids[0]);choose(s)}
 assert.deepEqual(s.p[0].deck.slice(-3).reverse(),arranged);
 s=start();play(s,'LEG_CS3_033');assert.deepEqual(s.p[0].hand,[2082,2083,2084,2085,id('DREAM_05')]);
 s.p[0].mana=10;playSlot(s,2);playSlot(s,1);assert.equal(s.p[0].hp,25);assert.equal(s.p[1].hp,25);
 assert.equal(s.p[0].board[0].hp,E.byCode('LEG_CS3_033').hp);assert.equal(s.p[0].board[1].hp,1);
 playSlot(s,2,3);assert.equal(s.p[0].board[1].hp,6);round(s);assert.equal(s.p[0].board.length,1);
 console.log('Independent hand copies, clean reload, skill replacement, temporary, dormant, kindred and rewind passed');
}
function draft(){
 const rand={seed:9429};
 assert.deepEqual(['常规选牌','传说主牌','仅组合附带'].map(label=>E.library.filter(c=>c.draft===label).length),[874,141,170]);
 assert.equal(E.library.filter(c=>c.runes.some(Boolean)).length,58);
 for(const c of E.library){
   if(c.runeCost)assert.deepEqual(c.runes,[c.runeCost.blood,c.runeCost.frost,c.runeCost.unholy]);
 }
 for(const [k,rest] of Object.entries(JSON.parse(read('draftdata.json')).teams)){
   for(const job of E.byCode(k).jobs){
     assert.deepEqual(E.bundle(id(k),job),[k,...rest].map(id));
     assert(E.runes(E.bundle(id(k),job)).reduce((a,b)=>a+b)<=3);
   }
 }
 assert.deepEqual(E.bundle(id('GDB_120'),'战士').map(code),['GDB_120','GDB_100','GDB_101','SC_500']);
 assert.deepEqual(E.bundle(id('TOY_829'),'战士'),[]);
 assert.deepEqual(E.runes([id('TOY_829'),id('TOY_829'),id('GDB_475')]),[2,0,1]);
 const valid=d=>E.runes(d).reduce((a,b)=>a+b)<=3;
 assert(!valid([id('TOY_829'),id('TLC_435')]));
 for(let i=0;i<300;i++){
   const d=[id('TOY_829'),id('GDB_475')];
   for(const pick of E.offer(d,rand,'死亡骑士'))assert(valid([...d,pick]));
 }
 for(const job of ['中立',...E.jobs]){
   const types=E.cards.filter(c=>c.jobs.includes(job));let count=0;
   for(let i=0;i<24;i++){
     const d=[];
     for(let j=0;d.length<30;j++){
       const a=E.offer(d,rand,job);
       assert.equal(a.length,3);assert.equal(new Set(a).size,3);
       for(const n of a){
         const c=E.card(n);assert(c.playable);
         assert(!c.generatedOnly);
         assert(c.jobs.includes(job)||c.jobs.includes('中立'));
         assert(j?c.rarity<3&&c.draft==='常规选牌':c.rarity===3&&c.draft==='传说主牌');
         if(!j)assert(E.bundle(n,job).every(x=>E.card(x).playable));
         if(job==='死亡骑士')assert(valid([...d,n]));
       }
       const pick=E.pick(d,a,i%4,rand);
       assert(a.includes(pick));d.push(...E.bundle(pick,job));
       if(E.card(pick).jobs.includes(job))count++;
     }
     assert.equal(d.length,30);
     const ai=E.deck(i%4,rand,job),team=E.bundle(ai[0],job);
     assert.equal(ai.length,30);assert(team.length===4||team.length===6);
     assert.deepEqual(ai.slice(0,team.length),team);
     assert(ai.slice(team.length).every(n=>E.card(n).draft==='常规选牌'));
     assert(valid(ai));
   }
   console.log(job,types.length,'legend',types.filter(c=>c.rarity===3).length,'picked',(count/24).toFixed(1));
 }
}
function arenaCases(){
 const clone=s=>JSON.parse(JSON.stringify(s)),end=s=>expect(s,{type:'end'}),round=s=>{end(s);end(s)};
 const power=(s,target=null)=>expect(s,{type:'skill',target}),choose=(s,index=0)=>expect(s,{type:'choose',index});
 let s=start(),p=s.p[0],q=s.p[1];
 play(s,'TIME_045');play(s,'TIME_053');
 p.hand=[id('EDR_800')];assert.deepEqual(E.positions(s,0),[0,1,2]);
 assert(!E.act(s,{type:'play',index:0,pos:-1}));assert(!E.act(s,{type:'play',index:0,pos:3}));
 expect(s,{type:'play',index:0,pos:1});assert.deepEqual(p.board.map(u=>u.uid),[2,4,3]);
 assert.equal(E.skillFor(p).name,'小精灵的祝福');play(s,'EDR_852');power(s);assert.equal(q.hp,28);assert.equal(p.board.length,6);
 for(const [job,name] of Object.entries({德鲁伊:'魔像的祝福',牧师:'月亮的祝福',萨满祭司:'轻风的祝福',猎人:'巨狼的祝福',圣骑士:'巨龙的祝福'})){
   s=start(job);p=s.p[0];E.imbue(s,p);E.imbue(s,p);assert.equal(E.skillFor(p).name,name);
   if(job==='猎人')p.hand=[id('TLC_248')];
   if(job==='萨满祭司')play(s,'TIME_045');
   if(job==='圣骑士')p.deck=[id('TIME_045')];
   power(s,job==='萨满祭司'?2:null);
   if(job==='德鲁伊')assert.deepEqual([p.board[0].atk,p.board[0].hp],[2,2]);
   if(job==='牧师'){assert(s.choice);choose(s);assert(E.card(p.hand.at(-1)).temporary)}
   if(job==='萨满祭司')assert.equal(E.card(p.board[0].id).cost,5);
   if(job==='猎人'){assert.equal(E.card(p.hand[0]).atk,16);assert.equal(E.cost(s,p,0),9)}
   if(job==='圣骑士'){assert.equal(p.deck.filter(n=>E.sameCard(n,2706)).length,2);assert.equal(p.mana,9)}
 }
 s=start('战士');p=s.p[0];E.imbue(s,p);assert.equal(E.skillFor(p).name,'全副武装！');
 play(s,'GDB_101');play(s,'GDB_100');let [core,gem]=p.board;
 core.shield=false;core.atk=9;E.destroy(s,core);E.destroy(s,gem);E.settle(s);
 assert.equal(p.armor,4);assert.equal(E.crew(p).length,0);
 let b=E.building(p);assert(b&&b.atk===5&&b.hp===6);
 assert(!E.actions(s).some(a=>a.type==='attack'&&a.from===b.uid));
 p.launchDiscount=2;s=clone(s);p=s.p[0];p.mana=5;
 assert.equal(E.launchCost(p),3);expect(s,{type:'launch',uid:b.uid});assert.equal(p.mana,2);
 const ship=p.board[0];assert(ship.ship&&ship.shield&&ship.guard&&!E.building(p));
 E.destroy(s,ship);E.settle(s);assert.equal(p.armor,8);assert(!E.building(p));
 play(s,'SC_400');assert.equal(p.armor,13);assert.equal(E.skillFor(p).name,'强化剂');
 assert.equal(p.launched.length,2);power(s);assert.equal(p.board.at(-1).atk,4);
 s=start('死亡骑士');p=s.p[0];q=s.p[1];E.summon(s,q,id('TIME_045'));E.summon(s,q,id('TLC_248'));
 play(s,'TOY_829');assert.equal(q.board.length,1);assert.equal(p.armor,5);assert(p.deck.includes(2705));
 p.deck=[id('TIME_045'),2705];E.draw(s,p);power(s,1);assert.equal(q.hp,27);assert(s.choice);choose(s);
 s=start('法师');p=s.p[0];play(s,'SC_754');assert.equal(p.board.length,2);assert(p.board[0].haste);
 power(s,2);assert(p.shield&&p.board[0].shield&&p.atk===1&&p.board[0].atk===4);
 s=start();p=s.p[0];play(s,'GDB_101');E.destroy(s,p.board[0]);E.settle(s);play(s,'GDB_120');
 assert(s.choice?.command);choose(s,s.choice.ids.indexOf(2707));assert.equal(p.armor,4);
 if(E.byCode('SC_403').playable){
   s=start('战士');p=s.p[0];play(s,'SC_403');const loc=p.board[0];assert(loc.location&&loc.hp===2&&!loc.cooldown);
   const trigger={type:'location',uid:loc.uid};expect(s,trigger);assert.equal(loc.hp,1);assert.equal(loc.cooldown,2);
   round(s);assert(!E.act(s,trigger));assert.equal(loc.cooldown,1);round(s);expect(s,trigger);
   assert.equal(p.deaths.length,0);assert.equal(E.locations(p).length,0);assert.equal(p.locationCount,2);
 }
 s=start();p=s.p[0];p.hand=[id('TOY_509')];p.deck=[id('TIME_045')];expect(s,{type:'trade',index:0});
 assert.equal(p.mana,9);assert.equal(p.played,0);assert.equal(p.hand[0],id('TIME_045'));assert.equal(E.card(p.deck[0]).trades,1);
 if(E.byCode('YOG_502').playable){
   p.hand=[id('YOG_502')];expect(s,{type:'forge',index:0});assert(E.card(p.hand[0]).forged);
   expect(s,{type:'play',index:0});assert.equal(p.armor,3);
 }
 s=start();p=s.p[0];play(s,'BOT_700');for(let i=0;i<6;i++)E.summon(s,p,id('TIME_045'));
 assert.deepEqual(E.positions(s,0),[0]);expect(s,{type:'play',index:0,pos:0});assert.equal(p.board.length,7);
 assert.equal(p.board[0].atk,4);assert.equal(p.board[0].hp,6);assert(p.board[0].magnets);end(s);assert.equal(p.hand.length,0);
 s=start();p=s.p[0];play(s,'EDR_105');assert(s.choice);
 assert.equal(new Set(s.choice.ids.map(n=>E.card(n).darkGift)).size,3);
 for(let i=0;i<3;i++)choose(clone(s),i);
 for(let i=0;i<150;i++){
   const gift=E.darkGift(s,id('TIME_045')+(i%2)*5000);
   assert(E.sameCard(gift,id('TIME_045'))&&E.card(gift).darkGift&&Number.isSafeInteger(gift));
   assert.equal(E.card(gift).golden||false,!!(i%2));
 }
 s=start();p=s.p[0];p.hand=[id('EDR_846'),id('TIME_024')];expect(s,{type:'play',index:1});
 p.mana=10;expect(s,{type:'play',index:0});assert.equal(p.hand.length,5);assert(p.hand.every(n=>E.card(n).name.startsWith('已腐蚀')));
 s=start();p=s.p[0];p.extraTurn=true;end(s);assert.equal(s.active,0);assert.equal(p.turns,2);
 s.turn=89;end(s);assert.equal(s.winner,-1);
 console.log('Arena drafts, runes, positions, ship, locations, heroes, imbues, trade, forge, gifts, magnetism, turns passed');
}
function moreArenaCases(){
 const clone=s=>JSON.parse(JSON.stringify(s)),end=s=>expect(s,{type:'end'}),round=s=>{end(s);end(s)};
 const choose=(s,index=0)=>expect(s,{type:'choose',index});
 const use=(s,index=0,target=null)=>expect(s,{type:'play',target,index});
 let s=start('法师'),p=s.p[0],q=s.p[1];
 p.hand=[id('TIME_045')];p.startingCards=p.hand.slice();
 E.give(s,p,id('TIME_045'));assert(E.isStarting(p,p.hand[0]));assert(!E.isStarting(p,p.hand[1]));
 E.summon(s,q,id('VAC_440'));assert.equal(E.cost(s,p,1)-E.cost(s,p,0),2);
 s=start();p=s.p[0];q=s.p[1];E.setSecret(s,q,id('EX1_610'));
 assert(!E.setSecret(s,q,id('EX1_610')));const a=E.summon(s,p,2050);
 expect(s,{type:'attack',from:a.uid,target:1});assert.equal(p.hp,28);assert.equal(q.hp,30);assert(!p.board.length);
 assert(!q.secrets.length);assert.deepEqual(q.revealed,[id('EX1_610')]);
 E.setSecret(s,q,id('AV_226'));play(s,'CS2_029',1);assert.equal(q.hp,30);assert.equal(E.cost(s,p,0),5);
 assert(!q.secrets.length);use(s,0,1);assert.equal(q.hp,24);
 E.setSecret(s,q,id('MIS_105'));const n=q.hand.length;q.deck=[id('CS2_029'),id('TIME_045')];
 play(s,'TIME_053');assert.equal(q.hand.length,n+1);assert.equal(q.hand.at(-1),id('CS2_029'));
 s=start('猎人');p=s.p[0];play(s,'TIME_620');play(s,'TIME_045');end(s);play(s,'CS2_029',2);
 assert.equal(p.board.length,2);assert.equal(p.board[0].id,id('TIME_045'));assert(!p.secrets.length);
 s=start();p=s.p[0];play(s,'TOY_520');assert.equal(p.secrets.length,2);round(s);assert.equal(p.secrets.length,0);
 s=start();p=s.p[0];p.hand=[E.modifyCard(id('TIME_045'),{payHpTurn:true})];p.armor=10;p.mana=0;
 assert.equal(E.payment(s,p,0),'hp');use(s);assert.deepEqual([p.hp,p.hurt,p.armor,p.mana],[27,0,10,0]);
 p.hand=[id('TIME_045')];p.payCorpses=s.turn;p.corpses=2;
 assert(!E.actions(s).some(a=>a.type==='play'));p.corpses=3;use(s);assert.equal(p.usedCorpses,3);
 s=start();p=s.p[0];p.startingCards=[];
 for(const c of E.cards)if(!p.startingCards.some(n=>E.card(n).cost===c.cost))p.startingCards.push(c.id);
 play(s,'TLC_100');assert(s.choice);
 const i=s.choice.ids.indexOf(2741);assert(i>=0);choose(s,i);
 s.choice.ids=[2750];choose(s);s.choice.ids=[2754];choose(s);
 const custom=E.card(p.hand[0]);assert.equal(custom.type,'location');assert.equal(custom.cost,5);
 assert(custom.text.includes('迅猛龙')&&custom.text.includes('亡语'));
 s=clone(s);p=s.p[0];use(s);const uid=p.board.at(-1).uid;
 expect(s,{type:'location',uid});assert.equal(E.crew(p).length,4);
 const site=E.entity(s,uid);site.cooldown=0;site.hp=1;
 expect(s,{type:'location',uid});assert.equal(s.p[1].hp,25);assert(!E.entity(s,uid));
 s=start();p=s.p[0];play(s,'VAC_523');s.choice.ids=[2731];choose(s);s.choice.ids=[2735];choose(s);
 assert.equal(E.card(p.hand[0]).name,'大师特调');use(s);assert.equal(p.armor,4);assert.equal(p.hand.length,1);
 s=start();p=s.p[0];play(s,'TSC_052');s.choice.ids=[id('CS2_029')];choose(s);use(s,0,1);assert.equal(s.p[1].hp,24);
 s=start();p=s.p[0];play(s,'GDB_145');round(s);
 assert.equal(p.portal,2);assert.equal(p.deck.length,30);const d=E.card(p.hand.at(-1));
 assert(d.tribes.includes('恶魔')||d.tribes.includes('全部'));assert.equal(d.atk,E.card(E.originalId(d)).atk+2);
 while(p.board.length<7)E.summon(s,p,id('VAC_441'));
 E.draw(s,p,10);E.settle(s);assert.equal(p.hand.length,10);assert.equal(p.deck.length,30);
 s=start();p=s.p[0];p.hand=[E.modifyCard(id('TIME_053'),{temporary:true}),id('VAC_304'),id('TLC_603')];
 p.tide=[null,[2016],null];p.follow=[{n:1,slot:1,id:id('VAC_304'),kind:'discard'}];end(s);
 assert.equal(p.follow[0].slot,0);assert.deepEqual(p.tide,[[2016],null]);
 if(E.byCode('TIME_618').playable){
   s=start('死亡骑士');p=s.p[0];p.corpses=23;play(s,'TIME_618');
   s=clone(s);p=s.p[0];E.damage(s,p,50,s.p[1]);E.settle(s);
   assert.deepEqual([p.hp,p.corpses,p.usedCorpses,s.phase],[20,3,20,'battle']);
   E.damage(s,p,20,s.p[1]);E.settle(s);assert.equal(s.winner,1);
 }
 if(E.byCode('OG_006').playable&&E.byCode('TLC_632').playable){
   s=start('圣骑士');p=s.p[0];play(s,'OG_006');assert.equal(E.skillFor(p).name,'鱼人动员');
   expect(s,{type:'skill'});assert.equal(p.board.at(-1).id,2568);play(s,'TLC_632');expect(s,{type:'skill'});
   round(s);s=clone(s);expect(s,{type:'skill'});assert.equal(s.p[1].hp,14);assert.equal(E.skillFor(s.p[0]).name,'鱼人动员');
 }
 s=start();p=s.p[0];p.deck=[id('TIME_053')];p.hand=[id('TIME_053'),id('TLC_603')];use(s,1);
 assert.equal(p.hand.length,2);use(s);E.destroy(s,p.board[0]);E.settle(s);assert.equal(p.hand.length,0);
 s=start();p=s.p[0];q=s.p[1];q.deck=[id('CS2_029'),id('TIME_053')];play(s,'GDB_129');
 assert.deepEqual(p.hand,[id('TIME_053')]);end(s);assert.equal(p.hand.length,0);assert.equal(q.hand.at(-1),id('TIME_053'));
 s=start();p=s.p[0];p.hand=[id('VAC_304'),2016,2016,2016];use(s,1);use(s,1);use(s,1);use(s);
 assert.deepEqual(s.choice.ids,[2016]);choose(s);
 s=start();p=s.p[0];p.hand=[id('GDB_142')];p.drawn=99;assert.equal(E.cost(s,p,0),1);
 s=start();p=s.p[0];play(s,'VAC_958');const old=p.board[0];old.atk=12;old.hp=old.maxHp=17;old.guard=true;
 E.destroy(s,old);E.settle(s);const copy=p.deck.find(x=>E.sameCard(x,id('VAC_958'))&&E.card(x).modified);
 assert(copy);assert.equal(E.card(copy).atk,12);assert.equal(E.card(copy).hp,17);assert(E.card(copy).guard);
 const mimic=E.summon(s,p,copy);mimic.id=copy;E.destroy(s,mimic);E.settle(s);validate(s);
 if(E.byCode('TLC_460').playable){
   s=E.create([...Array(29).fill(id('TIME_045')),id('TLC_460')],null,{first:0,job:'法师',seed:7});
   assert.equal(s.p[0].hand[0],id('TLC_460'));E.mulligan(s);use(s);assert(s.p[0].quest);
   s.p[0].hand=[id('TLC_460')];s.p[0].mana=10;assert(!E.actions(s).some(a=>a.type==='play'));
   p=s.p[0];p.sideQuest={};for(const k of ['AV_226','EX1_610','MIS_105'])assert(E.setSecret(s,p,id(k)));
   assert(!E.setSecret(s,p,id('TIME_620')));
 }
 console.log('Secrets, alternate costs, held cards, card origin, custom items, portal and quest opening passed');
}
function auraCases(){
 const clone=s=>JSON.parse(JSON.stringify(s)),end=s=>expect(s,{type:'end'}),round=s=>{end(s);end(s)};
 const use=(s,index=0,target=null)=>expect(s,{type:'play',target,index});
 let s=start('萨满祭司'),p=s.p[0],q=s.p[1];
 play(s,'WW_382');p.hp=10;assert.equal(p.overload,2);
 for(let i=0;i<5;i++)E.summon(s,q,2701);
 assert(!E.actions(s).some(a=>a.type==='attack'&&a.target===1));
 for(let i=0;i<4;i++)expect(s,{type:'attack',from:p.board[0].uid,target:q.board[0].uid});
 assert.equal(p.hp,26);assert(!E.actions(s).some(a=>a.type==='attack'));round(s);assert.equal(p.mana,8);
 play(s,'VAC_328');round(s);assert(p.board[1].frozen);E.silence(s,p.board[1]);assert(!p.board[1].frozen);
 s=start();p=s.p[0];q=s.p[1];play(s,'GDB_441');play(s,'VAC_920');p.hand=[id('CS2_029'),id('TIME_045')];
 const server=p.board[1];E.damage(s,server,1,q);E.heal(s,server,3,p);assert.equal(server.hp,5);assert.equal(server.maxHp,5);
 E.heal(s,server,2,p);assert.equal(server.hp,7);E.buff(s,server,1,0);assert.equal(E.cost(s,p,0),3);
 s=start('牧师');p=s.p[0];q=s.p[1];q.hp=20;p.hp=10;play(s,'TLC_821');expect(s,{type:'skill',target:1});
 assert.equal(q.hp,16);assert.equal(p.hp,16);
 s=start();p=s.p[0];q=s.p[1];play(s,'TLC_228');play(s,'EDR_480');play(s,'TIME_053');
 E.damage(s,q,2,p.board[2]);assert.equal(q.hp,24);
 s=start();p=s.p[0];play(s,'EDR_529');E.transform(s,p.board[0],E.card(2701));assert.equal(E.card(p.board[0].id).cost,2);
 s=start();p=s.p[0];play(s,'TIME_214');play(s,'TIME_217');
 for(const v of p.board.slice())E.damage(s,v,9,{side:0,uid:0,id:id('EDR_262')});
 assert.equal(p.board.length,3);assert.equal(p.board[0].atk,3);assert.equal(p.board[0].hp,5);assert.equal(p.board[1].hp,5);
 s=start();p=s.p[0];play(s,'GDB_448');p.hand=[id('TLC_427')];assert.equal(E.cost(s,p,0),1);use(s);
 assert.equal(p.board.length,1);assert.equal(p.deaths.length,1);assert.equal(p.hand.length,1);
 s=start();p=s.p[0];play(s,'TLC_836');p.hand=[E.modifyCard(id('TIME_045'),{setCost:1}),E.modifyCard(id('CS2_029'),{setCost:1})];
 use(s);assert.equal(p.board[1].atk,2);assert.equal(p.board[1].hp,8);use(s,0,1);assert.equal(s.p[1].hp,18);
 s=start();p=s.p[0];play(s,'EDR_464');for(let i=3;i>0;i--){play(s,'CS2_029',1);assert.equal(p.twinSpells,i-1)}
 assert.equal(s.winner,0);
 s=start();p=s.p[0];play(s,'EDR_895');round(s);round(s);p.hand=[id('TIME_045')];assert.equal(E.cost(s,p,0),3);
 round(s);assert.equal(E.cost(s,p,0),1);
 s=start('牧师');p=s.p[0];p.hp=12;p.hand=[id('EDR_460'),id('EDR_461'),id('FIR_918'),2016,2016,2016];
 use(s,3);use(s,3);use(s,3);s=clone(s);p=s.p[0];assert(p.hand.every(n=>E.card(n).name.startsWith('满月')));
 const moon=E.summon(s,s.p[1],id('VAC_328'));use(s,0,moon.uid);assert.equal(p.hp,18);
 use(s);assert.equal(p.board.length,2);assert(p.board.every(v=>E.card(v.id).cost===6));
 p.mana=3;use(s,0,moon.uid);assert.equal(E.card(p.hand[0]).name,'新月辉光');assert.equal(moon.atk,6);
 s=start();p=s.p[0];E.summon(s,p,2702);play(s,'SC_757',2);E.damage(s,p.board[1],1,p);assert.equal(p.board[1].hp,2);
 s=start();p=s.p[0];play(s,'EDR_258');for(let i=0;i<3;i++){E.damage(s,p.board[0],20,p);assert.equal(p.board[0].shield,i<2)}
 assert.equal(p.board[0].hp,4);
 s=start();p=s.p[0];play(s,'VAC_919');p.hp=10;play(s,'CS2_029',1);assert.equal(p.hp,16);play(s,'CS2_029',1);assert.equal(p.hp,16);
 E.damage(s,p,2,p);p.hand=[id('VAC_418')];round(s);assert.equal(E.cost(s,p,0),4);
 s=start();p=s.p[0];play(s,'TLC_241');assert.equal(E.card(p.hand[0]).spellSchool,'HOLY');
 use(s,0,2);use(s,0,2);assert.equal(p.hand.length,1);assert.equal(p.board[0].atk,6);assert(p.board[0].shield);
 E.silence(s,p.board[0]);E.settle(s);assert.equal(p.hand.length,0);
 s=start();p=s.p[0];q=s.p[1];play(s,'EDR_421');
 for(let i=0;i<2;i++)expect(s,{type:'attack',from:2,target:E.summon(s,q,2701).uid});
 E.destroy(s,p.board[0]);E.settle(s);assert.equal(q.hp,27);
 s=start();p=s.p[0];q=s.p[1];q.hand=[2016,2016,2016,2016];play(s,'EDR_526');play(s,'EDR_526');end(s);s=clone(s);q=s.p[1];
 assert.equal(q.hand.filter((_,i)=>E.locked(q,i)).length,3);
 assert.equal(E.actions(s).filter(a=>a.type==='play'&&a.index<4).length,1);round(s);assert(!q.hand.some((_,i)=>E.locked(q,i)));
 s=start('术士');p=s.p[0];q=s.p[1];play(s,'SC_023');play(s,'SC_019');assert.equal(p.board[0].atk,4);
 const active={type:'location',uid:3};expect(s,active);assert.equal(q.hp,29);p.hp=8;
 round(s);assert(!E.actions(s).some(a=>a.type==='attack'&&a.from===2));play(s,'SC_020',3);play(s,'SC_020',3);
 assert.equal(p.hp,24);assert.equal(p.board[0].atk,1);assert(p.board[1].rush);assert.equal(p.board[1].atk,8);assert.equal(q.hp,29);
 s=start('术士');p=s.p[0];q=s.p[1];play(s,'GDB_127');play(s,'TOY_826');play(s,'TOY_826');
 assert.equal(q.hp,26);assert.equal(p.board[0].hp,7);assert(!p.board[0].burst);p.hand=[2016,2016];use(s);use(s);assert.equal(q.hp,24);
 s=start('猎人');p=s.p[0];p.deck=[id('TIME_053')];play(s,'WW_811');s=clone(s);p=s.p[0];use(s);
 assert.equal(p.board[0].atk,8);assert(E.hasRattle(p.board[0]));E.destroy(s,p.board[0]);E.settle(s);assert(E.sameCard(p.hand[0],id('WW_811')));
 s=E.create([id('GDB_234'),...Array(29).fill(id('TIME_053'))],null,{first:0,job:'战士',seed:880});
 E.mulligan(s);p=s.p[0];assert.equal([...p.deck,...p.hand].filter(n=>n===2972).length,7);play(s,'GDB_234');assert.equal(p.board.length,2);
 p.mana=10;p.hand=[2972];use(s);assert.equal(p.board.length,4);assert.equal(p.board[1].id,p.board[2].id);
 s=start('圣骑士');p=s.p[0];play(s,'GDB_141');E.destroy(s,p.board[0]);E.settle(s);
 assert.deepEqual(p.hand.slice().sort(),[2973,2974,2975]);
 E.summon(s,p,2702);use(s,p.hand.indexOf(2973),3);E.destroy(s,p.board[0]);E.settle(s);assert.equal(p.hand.at(-1),2973);
 s=start('圣骑士');p=s.p[0];p.hand=[id('TOY_809'),id('GDB_140'),id('TIME_700')];use(s);use(s);
 assert.equal(p.starAura,4);assert.equal(p.board[0].atk,10);p.mana=10;use(s);assert.equal(p.bTimers.at(-1).remain,4);
 round(s);assert.equal(p.starAura,3);assert.equal(p.board[0].atk,E.byCode('TOY_809').atk);assert.equal(p.board.length,2);
 s=start('圣骑士');p=s.p[0];p.hp=5;p.hand=[id('EDR_259'),id('GDB_125'),id('TIME_045')];use(s);
 assert.equal(p.ursol.length,1);assert.equal(p.hand.length,1);p.hurt=4;round(s);assert.equal(p.ursol[0].remain,2);
 assert.equal(p.hp,9);round(s);round(s);assert.equal(p.ursol.length,0);
 console.log('Continuous abilities, locked cards, spell repeats, overhealing, shields, mega-windfury passed');
}
function extraTriggers(){
 const end=s=>expect(s,{type:'end'}),choose=(s,index=0)=>expect(s,{type:'choose',index});
 const seen=[];
 for(const event of ['armor','reborn','awaken'])E.hooks[event].push((s,p,q,u,v)=>seen.push([event,p.side,q.side,typeof u==='number'?u:u.uid,v?.hp]));
 let s=start('战士');expect(s,{type:'skill',target:null});play(s,'TIME_045');play(s,'CS2_029',2);
 s=start('法师');play(s,'EDR_469');expect(s,{type:'skill',target:1});
 assert.deepEqual(seen,[['armor',0,1,2,undefined],['reborn',0,1,2,1],['awaken',0,1,2,undefined]]);
 for(const event of ['armor','reborn','awaken'])E.hooks[event].pop();
 s=start();play(s,'TLC_242');choose(s);assert.equal(s.p[0].discoveries,0);
 play(s,'TOY_006');choose(s);play(s,'TOY_006');choose(s);assert.equal(s.p[0].discoveries,2);assert.equal(s.p[0].discoveryTurn,1);
 if(E.byCode('GDB_237').playable){s.p[0].hand=[id('GDB_237')];assert.equal(E.cost(s,s.p[0],0),3)}
 s=start();s.p[0].aAsteroid=2;s.p[0].deck=[id('TIME_045'),2003,2003];
 end(s);end(s);assert.equal(s.p[1].hp,22);assert.equal(s.p[0].drawTurn,3);
 if(E.byCode('GDB_434').playable){
   s=start();play(s,'GDB_434');s.p[0].deck=[id('TIME_045'),2003];end(s);end(s);
   assert.equal(s.p[1].hp,27);assert.equal(s.p[0].aAsteroid,1);
 }
 s=start();play(s,'TIME_045');s.p[0].board[0].id=id('VAC_527');
 const meal=s.p[0].board[0];assert.equal(E.damage(s,meal,8),1);assert.equal(meal.hp,3);
 meal.id=id('GDB_144');s.p[0].armor=3;assert.equal(E.damage(s,s.p[0],2),2);assert.equal(s.p[0].armor,1);
 assert(s.p[0].immune);assert.equal(E.damage(s,s.p[0],2),0);assert.equal(E.damage(s,s.p[1],4),4);assert(s.p[1].immune);
 end(s);assert(!s.p[0].immune&&!s.p[1].immune);
 if(E.byCode('TIME_008').playable){
   s=start();s.p[0].hand=[id('TIME_008'),id('CS2_029')];s.p[1].hand=[id('TLC_427')];
   expect(s,{type:'play',index:0,target:null});
   assert.equal(s.choice.mode,'rewind');assert(s.choice.title.includes('火球术'));assert(s.choice.title.includes('抛石鱼人'));
   assert.equal(s.p[1].hand.length,1);choose(s,1);assert.equal(s.p[1].hand.length,0);assert.equal(s.p[0].hand.length,0);
 }
 if(E.byCode('TIME_433').playable){
   s=start();play(s,'RLK_833');end(s);play(s,'TIME_433');
   assert.equal(s.choice.mode,'rewind');assert(s.choice.title.includes('沉默'));assert(s.choice.title.includes(E.byCode('RLK_833').name));
   choose(s);assert.equal(s.p[0].board.length,0);
 }
 for(const code of ['TIME_000','TIME_018','TIME_610','TIME_034','TIME_441','TIME_001'])if(E.byCode(code).playable){
   s=start();play(s,code);assert.equal(s.choice.mode,'rewind');
   s=JSON.parse(JSON.stringify(s));choose(s,1);assert.equal(s.p[0].history.length,1);
 }
 console.log('Discovery counts, asteroid upgrades, armor, awaken, reborn, immunity, rewind outcomes passed');
}
function lateCases(){
 const clone=s=>JSON.parse(JSON.stringify(s)),end=s=>expect(s,{type:'end'}),round=s=>{end(s);end(s)};
 const use=(s,index=0,target=null)=>expect(s,{type:'play',target,index}),choose=(s,index=0)=>expect(s,{type:'choose',index});
 let s=start(),p=s.p[0],q=s.p[1];
 const vine=E.summon(s,p,id('BOT_700'));vine.vines=1;
 E.rattle(s,p,q,{...vine,id:id('TLC_228'),vines:1});assert.equal(vine.vines,2);
 vine.id=id('TLC_228');E.rattle(s,p,q,vine);assert.equal(vine.vines,4);
 s=start();p=s.p[0];p.deck=[id('TIME_045'),id('CS2_029')];play(s,'VAC_420');
 assert(p.hand.every(n=>E.sameCard(n,id('CS2_029'))));E.draw(s,p);E.settle(s);assert(E.sameCard(p.hand[0],id('TIME_045')));
 s=start();p=s.p[0];p.deck=Array(5).fill(id('GDB_341'));play(s,'WORK_006');assert.equal(p.hand.length,3);
 p.hand=[id('WORK_006')];round(s);assert(E.card(p.hand[0]).payload>=1);
 s=start();p=s.p[0];play(s,'DINO_427');assert(E.card(p.hand[0]).name.endsWith('面具'));
 s=start();p=s.p[0];play(s,'MIS_706');E.destroy(s,p.board[0]);E.settle(s);assert.equal(p.hand.length,2);
 s=start();p=s.p[0];q=s.p[1];E.summon(s,p,2701);for(let i=0;i<5;i++)E.summon(s,q,2702);
 play(s,'DINO_414',2);assert(s.choice&&s.choice.ids.length===4);choose(s,3);s=clone(s);choose(s);assert.equal(s.p[0].board[0].id,2702);
 s=start();p=s.p[0];play(s,'TOY_353');assert.equal(p.hand.length,3);assert(p.hand.every(n=>E.card(n).cost===2));
 use(s);use(s);assert.equal(p.board[0].atk,5);E.silence(s,p.board[1]);E.settle(s);assert.equal(p.board[0].atk,4);
 s=start();p=s.p[0];play(s,'EDR_853');p.hand=[2016];use(s);assert.equal(p.board.length,2);
 s=start();p=s.p[0];p.deck=[id('TIME_053')];play(s,'GDB_304');E.draw(s,p);use(s);play(s,'CS2_029',1);assert.equal(s.p[1].hp,23);
 s=start();p=s.p[0];p.previousCards=[id('TIME_053')];p.deck=[id('CS2_029')];play(s,'TLC_223');use(s,0,1);assert.equal(s.p[1].hp,22);
 s=start();p=s.p[0];play(s,'TOY_501');assert.equal(p.hand[0],2982);play(s,'TLC_427');assert.equal(p.hand.length,3);
 s=start();p=s.p[0];p.hand=[id('VAC_449'),id('CS2_029'),id('CS2_023')];use(s,1,1);use(s,1);assert(E.card(p.hand[0]).text.includes('战吼'));
 p.mana=10;use(s);assert.equal(s.p[1].hp,18);assert.equal(p.hand.length,4);
 s=start();p=s.p[0];play(s,'VAC_702');assert.deepEqual(s.choice.ids,[2764,2765,2766,2767]);choose(s,3);assert.equal(p.hand[0],2767);
 s=start();p=s.p[0];play(s,'TOY_373');assert.equal(p.weapon.durability,6);end(s);assert.equal(p.weapon.durability,5);
 s=start();p=s.p[0];p.hand=[id('TLC_452')];E.settle(s);const first=p.hand[0];assert(E.card(first).titanEffect);round(s);
 assert(E.card(p.hand[0]).titanEffect&&first!==p.hand[0]);
 assert.equal(E.titanOptions.length,31);assert.equal(E.titanOptions.find(x=>x.titanEffect===13).target,'any');
 const covered=new Set(),generated=[...E.tours.flat(),...E.titanOptions.map(c=>c.id),2495,2498,2499,2985,2986];
 for(const n of generated){
   s=start();p=s.p[0];q=s.p[1];p.mana=30;
   p.hand=[n,id('TIME_045'),2016];p.hp=15;q.hp=20;
   for(const who of [p,q])for(const k of ['TIME_053','TLC_228','TLC_427'])E.summon(s,who,id(k));
   for(const a of E.actions(s).filter(a=>a.type==='play'&&!a.index)){
     const f=clone(s);expect(f,a);covered.add(n);
     for(let k=0;k<20&&f.choice;k++)choose(f);
     if(f.phase==='battle')end(f);
   }
 }
 assert.equal(covered.size,new Set(generated).size);
 {
   assert.deepEqual(E.tours.map(a=>a.length),[21,19,19]);
   assert.deepEqual(E.bundle(id('WORK_027'),'法师'),[id('WORK_027'),...Array(3).fill(id('TOY_700t9t2'))]);
   assert.deepEqual(E.bundle(id('EDR_526'),'潜行者'),Array(4).fill(id('EDR_526')));
   for(let i=0;i<3;i++){
     s=start();p=s.p[0];play(s,'WORK_027');choose(s,s.choice.ids.indexOf(2690+i));
     assert.equal(p.hand.length,2);assert(p.hand.every(n=>E.tours[i].some(k=>E.sameCard(n,k))));
   }
   s=start();p=s.p[0];q=s.p[1];q.hp=2;play(s,'TOY_700t9t2');assert.equal(s.choice.ids.length,3);choose(s);assert.equal(p.hand.length,1);
   s=start();p=s.p[0];q=s.p[1];q.hp=3;E.setSecret(s,q,2661);play(s,'CS2_029',1);assert.equal(q.hp,3);assert(q.immune);end(s);assert(!q.immune);
   for(const n of [1,2,3]){
     s=start('萨满祭司');p=s.p[0];q=s.p[1];p.hand=[2611];use(s);
     assert.equal(p.overload,2);assert(p.weapon.windfury);p.weapon.durability=n;
     for(let i=0;i<Math.min(n,2);i++)expect(s,{type:'attack',from:p.uid,target:q.uid});
     assert.equal(q.hp,30-2*Math.min(n,2));assert.equal(p.weapon?.durability||0,Math.max(0,n-2));
     assert(!E.actions(s).some(a=>a.type==='attack'&&a.from===p.uid));
     round(s);assert.equal(p.mana,8);
   }
 }
 console.log('Tour pools, copies, four choices, class mechanics and all titan abilities passed',covered.size);
}
function powers(){
 const names=['火焰冲击','稳固射击','全副武装！','援军','匕首精通','图腾召唤','变形','生命分流','次级治疗术','恶魔之爪','食尸鬼冲锋'];
 const options=s=>E.actions(s).filter(a=>a.type==='skill').map(a=>a.target);
 const power=(s,target=null)=>expect(s,{type:'skill',target});
 const end=s=>expect(s,{type:'end'});
 const attack=(s,from=0,target=1)=>expect(s,{type:'attack',from,target});
 const faced=s=>E.actions(s).some(a=>a.type==='attack'&&a.from===0&&a.target===1);
 const round=s=>{end(s);end(s)};
 const staticDeck=Array(30).fill(id('TIME_053'));
 for(const first of [0,1]){
   const s=E.create(staticDeck,staticDeck,{first,seed:57});
   const p=s.p[first],q=s.p[1-first];
   assert.equal(p.hand.length,3);assert.equal(q.hand.length,4);assert(!q.hand.includes(2016));
   assert(E.mulligan(s,[0,1,2,3]));assert(!p.board.length&&!q.board.length);
   assert.equal(p.hand.length,4);assert.equal(q.hand.length,5);assert.equal(q.hand.at(-1),2016);
   assert.equal(p.opening.length,3);assert.equal(q.opening.length,4);assert.equal(q.deck.length,26);
   end(s);assert.equal(q.hand.length,6);assert.equal(q.mana,1);
   expect(s,{type:'play',index:4,target:null});assert.equal(q.mana,2);assert.equal(q.maxMana,1);
   assert.equal(q.played,1);assert.equal(q.hand.length,5);assert.equal(E.card(2016).cost,0);
   round(s);assert.equal(q.mana,2);assert.equal(q.maxMana,2);
 }
 for(const [i,job] of E.jobs.entries()){
   const s=start(job),p=s.p[0],ability=E.skillFor(p),price=job==='恶魔猎手'?1:2;
   assert.equal(ability.name,names[i]);assert.equal(ability.cost,price);assert(ability.text);
   p.mana=price-1;assert(!options(s).length);assert.equal(E.skillBlocked(p),'法力值不足');
   p.mana=price;assert.deepEqual(options(s),['法师','牧师'].includes(job)?[1,0]:[null]);
   power(s,options(s)[0]);assert.equal(p.mana,0);assert.equal(p.used,true);assert.equal(p.played,0);
   p.mana=10;assert(!options(s).length);assert.equal(E.skillBlocked(p),'本回合已用过');
   round(s);assert(options(s).length);assert(!p.used);
   if(ability.target==='space'){
     const full=start(job);play(full,'ONY_021');full.p[0].mana=10;
     assert(!options(full).length);assert.equal(E.skillBlocked(full.p[0]),'随从已满');
   }
 }
 let s=start('法师');play(s,'GDB_310');play(s,'EDR_598');play(s,'GDB_343');
 assert.deepEqual(options(s),[1,0,2,4]);power(s,1);assert.equal(s.p[1].hp,29);
 s=start('牧师','法师');s.p[0].hp=29;power(s,0);assert.equal(s.p[0].hp,30);
 play(s,'GDB_343');play(s,'EDR_598');play(s,'EDR_470');end(s);s.p[1].mana=10;
 assert.deepEqual(options(s),[0,4,1]);power(s,0);assert.equal(s.p[0].hp,29);
 s=start('战士');power(s);round(s);power(s);assert.equal(s.p[0].armor,4);
 s=start('猎人');play(s,'TOY_528');play(s,'EDR_470');const guard=s.p[0].board[1],hp=guard.hp;
 power(s);assert.equal(s.p[1].hp,26);assert.equal(guard.hp,hp+2);assert(s.p[0].used);
 s=start('圣骑士');power(s);assert.equal(s.p[0].board[0].id,2200);
 assert(!E.actions(s).some(a=>a.type==='attack'));round(s);attack(s,2);assert.equal(s.p[1].hp,29);
 s=start('死亡骑士');power(s);assert(s.p[0].board[0].haste);attack(s,2);assert.equal(s.p[1].hp,29);
 end(s);assert.equal(s.p[0].board.length,0);assert.equal(s.p[0].corpses,1);assert.deepEqual(s.p[0].deaths,[2050]);
 s=start('德鲁伊');power(s);assert(faced(s));assert.equal(s.p[0].armor,1);attack(s);assert(!faced(s));
 end(s);assert.equal(s.p[0].atk,0);assert.equal(s.p[0].armor,1);
 s=start('恶魔猎手');s.p[0].mana=1;power(s);attack(s);play(s,'BT_175');assert(!faced(s));end(s);assert.equal(s.p[0].atk,0);
 s=start('潜行者');power(s);const rogue=s.p[0];assert.equal(rogue.weapon.durability,2);
 attack(s);assert.equal(rogue.weapon.durability,1);end(s);assert.equal(rogue.atk,0);end(s);
 assert.equal(rogue.atk,1);power(s);assert.equal(rogue.atk,1);assert.equal(rogue.weapon.durability,2);
 play(s,'BT_175');assert.equal(rogue.atk,3);attack(s);assert.equal(rogue.weapon.durability,1);round(s);
 assert.equal(rogue.atk,1);attack(s);assert.equal(rogue.atk,0);assert.equal(rogue.weapon,null);
 power(s);assert(!faced(s));assert.equal(rogue.weapon.durability,2);
 s=JSON.parse(JSON.stringify(s));round(s);assert(faced(s));assert.equal(s.p[0].atk,1);
 s=start('潜行者');power(s);end(s);play(s,'EDR_470');end(s);assert(!faced(s));
 const block=s.p[1].board[0],before=block.hp;attack(s,0,block.uid);
 assert.equal(s.p[0].hp,30-block.atk);assert.equal(block.hp,before-1);assert.equal(s.p[0].weapon.durability,1);
 s=start('潜行者');power(s);s.p[0].frozen=true;assert(!faced(s));round(s);assert(faced(s));assert.equal(s.p[0].weapon.durability,2);
 s=start('术士');s.p[0].hand=Array(10).fill(id('TIME_045'));s.p[0].armor=1;power(s);
 assert.equal(s.p[0].hp,29);assert.equal(s.p[0].hand.length,10);assert.deepEqual(s.events.map(e=>e.type),['skill','burn','damage']);
 s=start('术士');s.p[0].hp=3;s.p[0].deck=[];power(s);assert.equal(s.winner,1);
 assert.deepEqual(s.events.filter(e=>e.type==='damage').map(e=>e.value),[1,2]);
 s=start('萨满祭司');for(let i=0;i<4;i++){power(s);round(s)}
 assert.deepEqual(s.p[0].board.map(u=>u.id).sort(),[2051,2052,2053,2054]);
 assert.equal(E.skillBlocked(s.p[0]),'已有全部基础图腾');assert(!options(s).length);
 assert.equal(E.spellDamage(s.p[0]),1);const stone=s.p[0].board.find(u=>u.id===2052);
 assert(stone.guard);stone.hp=1;s.p[0].hp=20;round(s);assert.equal(stone.hp,2);assert.equal(s.p[0].hp,20);
 play(s,'CS2_029',stone.uid);assert.equal(E.skillBlocked(s.p[0]),'');power(s);assert.equal(s.p[0].board.at(-1).id,2052);
 for(const job of ['猎人','法师','死亡骑士','潜行者','德鲁伊','恶魔猎手']){
   const a=start(job);a.p[0].mana=2;a.p[0].hand=[];a.p[1].hp=job==='猎人'?2:1;
   assert.equal(E.ai(a).type,'skill');expect(a,E.ai(a));
   if(a.phase!=='over')expect(a,E.ai(a));
   assert.equal(a.winner,0,job+' failed to close a game');
 }
 s=start('德鲁伊');play(s,'EDR_847');s.p[0].mana=0;
 assert.equal(E.skillFor(s.p[0]).cost,0);power(s);assert.equal(s.p[0].skillCount,1);
 assert.equal(E.skillFor(s.p[0]).cost,2);assert(!s.p[0].nextSkillFree);assert(!options(s).length);
 end(s);play(s,'CS2_029',2);end(s);assert.equal(E.skillFor(s.p[0]).cost,0);
 power(s);assert.equal(s.p[0].skillCount,2);s.p[0].hand=[id('EDR_477')];assert.equal(E.cost(s,s.p[0],0),4);
 s=start('猎人');play(s,'TIME_606');s.p[0].hand=staticDeck.slice(0,4);assert.equal(E.skillFor(s.p[0]).cost,2);
 s.p[0].hand.pop();assert.equal(E.skillFor(s.p[0]).cost,0);power(s);assert.equal(s.p[1].hp,28);
 s=start('牧师');play(s,'TOY_381');play(s,'TOY_528');s.p[0].mana=0;s.p[0].hp=20;
 power(s,0);assert.equal(s.p[0].hp,24);assert.equal(s.p[0].skillCount,1);assert(!options(s).length);
 console.log('All 11 hero powers, dynamic costs, equipment, combat, AI and opening coin passed');
}
function weapons(){
 const pool=E.cards.filter(c=>c.type==='weapon');
 for(const c of pool){
   let s=start(c.jobs[0]);
   play(s,'GDB_310');play(s,'TLC_256');play(s,c.code);
   let p=s.p[0];
   assert.equal(p.weapon?.id,c.id,c.code);assert(p.weapon.durability>=c.durability,c.code);
   assert(!p.board[0].burst&&!p.board[1].shield,'weapon triggered a spell effect '+c.code);
   const serialized=JSON.stringify(s);E.ai(s);assert.equal(JSON.stringify(s),serialized);
   s=JSON.parse(serialized);p=s.p[0];
   if(p.atk>0&&!s.choice){
     assert(p.ready);expect(s,{type:'attack',from:0,target:1});
     if(s.phase==='battle'&&!s.choice)assert(!E.actions(s).some(a=>a.from===0),'extra attack '+c.code);
   }
 }
 if(E.byCode('VAC_330').playable){
   let s=start('潜行者');play(s,'GDB_333');play(s,'CS2_029',2);
   const p=s.p[0];p.hand=[id('VAC_330'),id('VAC_330')];
   assert.equal(E.cost(s,p,0),2);expect(s,{type:'play',index:0,target:null});assert.equal(E.cost(s,p,0),3);
   play(s,'BT_175');assert.equal(p.atk,5);expect(s,{type:'skill',target:null});
   assert(p.hand.includes(2016));assert.equal(p.atk,3);assert.equal(p.weapon.durability,2);
   expect(s,{type:'end'});assert.equal(p.atk,0);expect(s,{type:'end'});assert.equal(p.atk,1);
   s=start('潜行者');play(s,'VAC_330');expect(s,{type:'attack',from:0,target:1});
   expect(s,{type:'end'});expect(s,{type:'end'});expect(s,{type:'attack',from:0,target:1});
   assert.equal(s.p[0].weapon,null);assert.equal(s.p[0].atk,0);assert.equal(s.p[0].hand.at(-1),2016);
 }
 if(E.byCode('EDR_253').playable){
   const s=start('圣骑士');play(s,'EDR_253');expect(s,{type:'attack',from:0,target:1});
   assert.equal(s.p[0].hand.length,1);assert.equal(s.p[0].weapon.durability,1);
 }
 if(E.byCode('VAC_932').playable){
   const s=start('恶魔猎手');play(s,'TIME_051');play(s,'VAC_932');expect(s,{type:'attack',from:0,target:1});
   assert.equal(s.p[0].weapon.durability,E.byCode('VAC_932').durability);
 }
 {
   const s=start('死亡骑士');s.p[0].corpses=3;play(s,'MIS_101');expect(s,{type:'attack',from:0,target:1});
   assert.equal(s.p[0].corpses,0);assert.equal(s.p[0].weapon.durability,1);
   expect(s,{type:'end'});expect(s,{type:'end'});expect(s,{type:'attack',from:0,target:1});
   assert.equal(s.p[0].weapon,null);
 }
 {
   const s=start('圣骑士');play(s,'BT_018');expect(s,{type:'attack',from:0,target:1});
   const c=E.card(s.p[0].hand[0]);assert(c.tribes.some(t=>['鱼人','全部'].includes(t)));
 }
 {
   const s=start('恶魔猎手');play(s,'WORK_016');expect(s,{type:'attack',from:0,target:1});
   assert.equal(s.p[0].hp,27);
 }
 {
   const s=start('猎人');s.p[0].deck=[id('GDB_333')];play(s,'VAC_960');expect(s,{type:'attack',from:0,target:1});
   assert.equal(s.p[0].board[0].id,id('GDB_333'));assert.equal(s.p[0].deck.length,0);
 }
 {
   const s=start('战士');play(s,'EX1_058');play(s,'TLC_478');expect(s,{type:'attack',from:0,target:1});
   assert.equal(s.p[0].board[0].hp,2);
   play(s,'VAC_524');s.p[0].hand=[id('VAC_330'),id('CS2_029')];
   assert.equal(E.cost(s,s.p[0],0),3);assert.equal(E.cost(s,s.p[0],1),5);
 }
 {
   const s=start('战士');play(s,'VAC_330');s.p[0].hand=[id('EDR_457'),id('TIME_051')];s.p[0].mana=10;
   expect(s,{type:'play',index:0,target:null});assert.equal(s.p[0].weapon.atk,2);assert.equal(s.p[0].hand.at(-1),2016);
 }
 console.log('Weapon integration tested',pool.length);
}
function fixed(){
 let s=start();
 play(s,'TLC_427');play(s,'EX1_058');assert(s.p[0].board[0].guard);
 s=start();play(s,'TLC_427');play(s,'GDB_877');play(s,'TLC_427');
 const base=E.byCode('TLC_427');play(s,'CS2_029',3);
 assert.equal(s.p[0].board.length,2);assert(s.p[0].board.every(v=>v.atk===base.atk+1&&v.hp===base.hp+1&&v.rush));
 s=start();play(s,'TOY_340');assert.deepEqual(s.p[0].hand,[2055]);expect(s,{type:'play',index:0,target:null});
 play(s,'CS2_029',1);play(s,'CS2_029',1);assert.deepEqual(s.p[0].board.map(u=>[u.atk,u.hp]),[[4,5],[3,3]]);
 s=start();play(s,'VAC_531');play(s,'VAC_533');assert.equal(s.p[1].board.length,0);assert.equal(s.p[0].board.length,1);
 s=start();play(s,'VAC_432');assert(s.choice.ids.every(n=>E.card(n).set==='TIME_TRAVEL'));expect(s,{type:'choose',index:0});
 s=start();
 play(s,'TOY_006');assert(s.choice);assert(s.choice.ids.every(n=>E.card(n).cost===2));
 const x=s.choice.ids[0];assert(!E.act(s,{type:'end'}));expect(s,{type:'choose',index:0});assert.equal(s.p[0].hand[0],x);
 s=start();play(s,'GDB_343');const rush=s.p[0].board[0];assert(rush.ready&&rush.stealth&&rush.guard);assert(!E.actions(s).some(a=>a.type==='attack'));
 expect(s,{type:'end'});play(s,'TIME_051');assert(!E.actions(s).some(a=>a.type==='attack'));
 expect(s,{type:'end'});expect(s,{type:'attack',from:rush.uid,target:1});assert(!rush.stealth);
 s=start();play(s,'TIME_045');expect(s,{type:'end'});play(s,'TIME_051');expect(s,{type:'attack',from:3,target:2});
 assert.equal(s.p[1].board.length,0);assert.equal(s.p[0].board[0].hp,1);assert(!s.p[0].board[0].reborn);
 s=start();play(s,'EDR_598');assert(!E.actions(s).some(a=>a.type==='skill'&&a.target===2));play(s,'VAC_327',2);assert(s.p[0].board[0].frozen);
 s=start();play(s,'YOP_035');expect(s,{type:'end'});play(s,'TIME_051');expect(s,{type:'attack',from:3,target:2});assert.equal(s.p[0].board[0].hp,2);
 s=start();s.p[0].hand=[id('EX1_105'),id('TIME_045'),id('TIME_045')];assert.equal(E.cost(s,s.p[0],0),10);
 s=start();s.p[0].deck=[];s.p[1].deck=[];for(let i=0;i<15;i++)expect(s,{type:'end'});assert.equal(s.winner,0);
 s=start();play(s,'TLC_242');const copy=JSON.parse(JSON.stringify(s));
 expect(copy,{type:'choose',index:copy.choice.ids.indexOf(2021)});
 assert(copy.p[0].board[0].poison);assert.equal(copy.p[0].hand.length,0);
 s=start();play(s,'DINO_430');const found=E.card(s.choice.ids[0]);
 expect(s,{type:'choose',index:0});assert.equal(s.p[0].board[0].atk,2+found.atk);
 assert.equal(s.p[0].board[0].beast,found.id);
 s=start();play(s,'GDB_720');play(s,'GDB_861');play(s,'GDB_874');
 assert.equal(s.p[0].board[1].atk,E.byCode('GDB_861').atk+2);
 assert(s.p[0].board[2].rush);
 if(E.byCode('CS2_029').playable){
   s=start();play(s,'GDB_343');s.p[0].hand=[id('CS2_029')];
   assert(E.actions(s).some(a=>a.type==='play'&&a.target===2));
   expect(s,{type:'end'});play(s,'TIME_051');s.p[1].mana=10;s.p[1].hand=[id('CS2_029')];
   assert(!E.actions(s).some(a=>a.type==='play'&&a.target===2));
   assert(!E.actions(s).some(a=>a.type==='attack'&&a.target===2));
   s.p[1].board[0].fresh=false;
   assert(E.actions(s).some(a=>a.type==='attack'&&a.target===0));
   expect(s,{type:'end'});expect(s,{type:'attack',from:2,target:1});expect(s,{type:'end'});
   assert(E.actions(s).some(a=>a.type==='attack'&&a.target===2));
   assert(!E.actions(s).some(a=>a.type==='attack'&&a.target===0));
   s=start();s.p[1].armor=4;play(s,'CS2_029',1);
   const hit=s.events.find(e=>e.type==='damage');
   assert.equal(hit.id,id('CS2_029'));assert.equal(hit.from,0);assert.equal(hit.target,1);
   assert.equal(s.p[1].armor,0);assert.equal(s.p[1].hp,28);assert.equal(s.p[1].hpChangeTurn,1);
   s.p[1].shield=true;play(s,'CS2_029',1);assert.equal(s.p[1].hp,28);assert(!s.p[1].shield);
   s.p[1].immuneUntilStart=true;s.p[0].hand=[id('CS2_029')];
   assert(!E.actions(s).some(a=>a.type==='play'&&a.target===1));
   s=start();play(s,'EDR_598');s.p[0].hand=[id('CS2_029')];assert(!E.actions(s).some(a=>a.type==='play'&&a.target===2));
   s=start();s.p[1].deck=[2002];expect(s,{type:'end'});
   assert.deepEqual(s.events.filter(e=>e.type==='damage').map(e=>[e.id,e.value]),[[2002,5],[undefined,1]]);
   if(E.byCode('WORK_008').playable){
     s=start();play(s,'RLK_833');play(s,'TLC_249');play(s,'TIME_060');play(s,'WORK_008');
     assert.deepEqual(s.events.filter(e=>e.type==='death').map(e=>e.target),[2,3]);
     assert.deepEqual(s.p[0].board.map(u=>[u.id,u.hp]),[[2005,3],[id('TIME_060'),1]]);
     assert.deepEqual(s.events.filter(e=>e.type==='damage'&&e.target===1).map(e=>e.from),[3,3]);
   }
   s=start();play(s,'GDB_310');s.p[0].deck=[id('TLC_249'),id('CS2_029'),id('CS2_029')];
   play(s,'CS2_029',1);assert.equal(s.p[1].hp,23);assert.equal(s.p[0].hand.length,2);
   play(s,'CS2_029',1);assert.equal(s.p[1].hp,16);assert.equal(s.p[0].hand.length,0);
   if(E.byCode('TIME_856').playable&&E.byCode('TOY_807').playable){
     s=start();play(s,'TIME_856');play(s,'TOY_807');assert.equal(E.spellDamage(s.p[0]),6);
     play(s,'CS2_029',1);assert.equal(s.p[1].hp,18);
     play(s,'WW_427');assert.equal(s.p[1].hp,2);
   }
 }
 s=start();play(s,'TID_711');assert.equal(s.p[0].board.length,7);
 assert.deepEqual(s.p[0].board.map(u=>u.id),[2045,2045,2045,id('TID_711'),2045,2045,2045]);
 s.p[0].hand=['TIME_045','ONY_021','CS2_029'].map(id);s.p[0].mana=10;
 assert(E.actions(s).filter(a=>a.type==='play').every(a=>a.index===2));
 expect(s,{type:'end'});play(s,'ONY_021');assert.equal(s.p[1].board.length,7);
 play(s,'CS2_029',s.p[0].board[3].uid);
 assert.equal(s.p[0].board.length,6);assert.equal(s.p[1].board.length,1);
 play(s,'VAC_533');assert.equal(s.p[0].board.length,7);
 s.p[1].mana=10;s.p[1].hand=[id('VAC_533')];assert(!E.actions(s).some(a=>a.type==='play'));
 s=start();play(s,'TIME_045');play(s,'TID_711');assert.equal(s.p[0].board.filter(u=>u.id===2045).length,5);
 s=start();s.p[0].corpses=8;play(s,'RLK_506');assert.equal(s.p[0].corpses,2);assert.equal(s.p[0].board.length,7);
 s=start();play(s,'TIME_872');assert.equal(s.p[1].board.length,7);
 s=start();play(s,'GDB_233');assert.equal(s.p[0].board.length,7);
 s=start();play(s,'TIME_045');play(s,'DINO_402',2);
 assert.equal(s.p[0].board.length,7);assert(s.p[0].board.every(u=>u.hp===1&&u.atk===1));
 s=start();play(s,'TOY_354');assert.equal(s.p[0].board.length,6);
 play(s,'RLK_833');assert.equal(s.p[0].board.length,7);
 s=start();play(s,'GDB_882');play(s,'GDB_882');
 assert.equal(s.p[0].board.length,6);assert(s.p[0].board.every(u=>u.atk===2&&u.hp===3));
 play(s,'GDB_882');assert.equal(s.p[0].board.length,7);assert(s.p[0].board.every(u=>u.atk===3&&u.hp===4));
 s=start();play(s,'TIME_064');play(s,'TLC_427');assert.equal(s.p[0].hand.length,2);
 s=start();play(s,'TIME_045');play(s,'LOOT_516',2);
 assert(E.card(s.p[0].hand[0]).golden);assert.equal(code(s.p[0].hand[0]),'TIME_045');
 s=start();s.p[0].hand=[id('ETC_113'),id('TIME_045'),id('TIME_045')];
 expect(s,{type:'play',index:0,target:null});assert(s.p[0].deck.includes(2046));
 s.p[0].hand=[2046,2046];expect(s,{type:'play',index:0,target:null});assert.equal(s.p[0].hand.length,3);
 expect(s,{type:'play',index:0,target:null});assert.equal(s.p[0].hand.length,2);
 s=start();play(s,'REV_022');
 for(let i=0;i<3;i++){
   assert(s.choice.title);expect(s,{type:'choose',index:s.choice.ids.indexOf(s.choice.yes)});
 }
 assert.equal(s.p[0].hand.length,3);
 s=start();play(s,'TIME_064');play(s,'REV_022');
 for(let i=0;i<6;i++){
   assert.equal(s.choice.answers.length,i%3);
   expect(s,{type:'choose',index:s.choice.ids.indexOf(s.choice.yes)});
 }
 assert.equal(s.p[0].hand.length,6);
 s=start();play(s,'DINO_410');
 for(let i=0;i<5;i++){
   expect(s,{type:'end'});play(s,'CS2_029',s.p[0].board[0].uid);
   assert.equal(s.p[0].board[0].id,2040+i);expect(s,{type:'end'});
 }
}
function smoke(){
 const coverage=new Set(),activated=new Set();
 for(const c of E.cards)for(let mode=0;mode<3;mode++){
   let s=start(c.jobs[0]==='中立'?'法师':c.jobs[0]);let p=s.p[0],q=s.p[1];p.hp=16;q.hp=25;
   if(mode){
     play(s,'TIME_045');play(s,'TLC_427');play(s,'TIME_053');p.board[2].hp=1;if(mode===2){play(s,'RLK_833');p.board[0].shield=true;p.board[1].atk=5;p.armor=10;p.hurt=1;p.hpChangeTurn=s.turn;}
     if(c.code==='TOY_603')E.summon(s,p,id('BOT_700'));
     if(c.code==='EDR_804')E.summon(s,p,2701);
     if(c.code==='SC_757')E.summon(s,p,2702);
     if(c.code==='SC_020')E.summon&&E.byCode('SC_403').playable&&play(s,'SC_403');
     q.board=p.board.map(u=>({...u,side:1,uid:s.next++}));p.corpses=20;
   }
   p.hand=[c.id];if(mode===2){
     p.hand.push(id('TIME_056'),id('TLC_249'),id('RLK_590'));
     p.weapon={name:'邪恶短刀',atk:1,durability:2};p.atk=1;p.ready=true;
   }
   p.mana=30;
   if(c.code==='GDB_142')p.drawn=99;
   let a=E.actions(s).filter(a=>a.type==='play'&&a.index===0);
   for(let x of a){
     const copy=JSON.parse(JSON.stringify(s));
     try{
       expect(copy,x);coverage.add(c.id);
       for(let k=0;k<12&&copy.choice;k++)expect(copy,{type:'choose',index:0});
       if(c.type==='location'){
         const u=copy.p[0].board.at(-1);
         for(const action of E.actions(copy).filter(a=>a.type==='location'&&a.uid===u?.uid)){
           const fork=JSON.parse(JSON.stringify(copy));expect(fork,action);activated.add(c.id);
           for(let k=0;k<12&&fork.choice;k++)expect(fork,{type:'choose',index:0});
         }
       }
       if(copy.phase==='battle')expect(copy,{type:'end'});
     }catch(err){console.log('SMOKE FAILURE',c.code,c.name,x,mode);throw err}
   }
 }
 console.log('Smoke',coverage.size,'untested conditional cards',E.cards.filter(c=>!coverage.has(c.id)).map(c=>c.code));
 console.log('Activated locations',activated.size,'untested conditional locations',E.cards.filter(c=>c.type==='location'&&!activated.has(c.id)).map(c=>c.code));
 assert.equal(coverage.size,E.library.length);
 assert.equal(activated.size,24);
}
draft();arenaCases();moreArenaCases();auraCases();copyTests();powers();weapons();extraTriggers();lateCases();fixed();smoke();
let total=0,first=0,turns=0,highest=0,ms=0;const coverage=new Set(),choiceStats=[0,0];
const teams=process.argv[4]==='teams'?E.cards.filter(c=>c.draft==='传说主牌'&&E.jobs.some(j=>E.readyTeam(c,j))):[];
const seenTeams=new Set();
function fromTeam(index,style,seed){
 const face=teams[index%teams.length];
 const jobs=E.jobs.filter(j=>E.readyTeam(face,j)),job=jobs[(index+Math.floor(index/teams.length))%jobs.length];
 const ids=E.bundle(face.id,job);
 seenTeams.add(face.code);
 while(ids.length<30)ids.push(E.pick(ids,E.offer(ids,seed,job),style,seed));
 assert.equal(ids.length,30);
 assert(E.runes(ids).reduce((x,y)=>x+y)<=3);
 return {ids,job,face};
}
console.time('games');
for(let i=0;i<N;i++){
 const seeds={seed:((i+9)*3739301)>>>0},styles=[(i>>3)%4,i%4];
 const specs=teams.length?[fromTeam(i*2,styles[0],seeds),fromTeam(i*2+1,styles[1],seeds)]:[];
 const [job,enemyJob]=[specs[0]?.job||E.jobs[i%11],specs[1]?.job||E.jobs[(i*5+3)%11]];
 let s=E.create(specs[0]?.ids||E.deck(styles[0],seeds,job),specs[1]?.ids||null,{first:(i>>2)%2,style:styles[1],job,enemyJob,seed:seeds.seed});
 for(const [side,spec] of specs.entries())if(spec.face.quest)assert(s.p[side].hand.includes(spec.face.id));
 E.mulligan(s,s.p[0].hand.map((id,k)=>E.card(id).cost>3?k:-1).filter(i=>i>=0));let steps=0;
 const history=[];
 while(s.phase==='battle'){
   try{
    s.style=styles[s.active];if((total&31)===0)s=JSON.parse(JSON.stringify(s));
    const before=steps%13===0?JSON.stringify(s):null;
    const st=performance.now();let a;
    if(process.argv[3]==='random'){
      const list=E.actions(s);
      seeds.seed=(Math.imul(1664525,seeds.seed)+1013904223)>>>0;
      a=list[Math.floor(seeds.seed/4294967296*list.length)];
    }else a=E.ai(s);
    ms=Math.max(ms,performance.now()-st);
    if(before)assert.equal(JSON.stringify(s),before,'AI mutated input');
    if(a.type==='play')coverage.add(s.p[s.active].hand[a.index]);
    if(s.choice){choiceStats[+(s.choice.side===s.active)]++}
    history.push([s.active,a,a.type==='play'?code(s.p[s.active].hand[a.index]):'']);expect(s,a);
    if(++steps>800)throw Error('Unexpected loop');total++;
   }catch(err){console.log('GAME FAILURE',i,job,enemyJob,history.slice(-12),JSON.stringify(s).slice(-3200));throw err}
 }
 first+=+(s.winner===s.first);highest=Math.max(highest,s.turn);turns+=s.turn;
}
console.timeEnd('games');console.log({N,first,pct:(first/N*100).toFixed(2),turns:turns/N,highest,total,ms,coverage:coverage.size,choiceStats});
if(teams.length){assert.equal(seenTeams.size,Math.min(2*N,teams.length));console.log('Tested team kits in full games',seenTeams.size)}
