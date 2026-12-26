const E=require('../exp-engine.cjs'),D=require('../constructed.json'), assert=require('node:assert/strict');
const C=E.byCode,I=k=>C(k).id,keys=p=>p.hand.map(i=>E.card(i).code);
function test(mode,idx){
 const d=D[mode].decks[idx],s=E.constructedMatch(mode,d,d,{seed:17,first:0});E.mulligan(s);
 const p=s.p[0],q=s.p[1];p.mana=p.maxMana=p.cap=80;p.hand=[];p.follow=[];p.maxHp=p.hp=q.maxHp=q.hp=80;
 const act=(key,target)=>{const id=typeof key==='number'?key:I(key);p.hand.push(id);
    const a=E.actions(s).find(a=>a.type==='play'&&a.index===p.hand.length-1&&(target===undefined||target===a.target));assert(a,'no legal action for '+key+' '+JSON.stringify(s.choice));assert(E.act(s,a))};
 const choose=(n=0)=>{assert(s.choice,'no choice');assert(E.act(s,{type:'choose',index:n}))};
 const step=()=>assert(E.act(s,{type:'end'}));
 return {s,p,q,act,choose,step};
}
{
 const {s,p,q,act,step}=test('标准',2);p.corpses=8;act('JAIL_446');
 const a=E.actions(s).find(x=>x.type==='blood'),copy=JSON.parse(JSON.stringify(s));
 assert(a);assert(E.act(copy,a));assert(E.act(s,a));assert(!E.act(s,a));
 assert.equal(p.board[0].atk,7);assert.equal(p.corpses,5);assert.equal(p.mana,76);assert.equal(copy.p[0].corpses,5);
 assert(!p.used);assert(E.act(s,{type:'skill',target:null}));step();step();assert(E.actions(s).some(x=>x.type==='blood'));
 console.log('OK independent skill')
}
{
 const {s,p,q,act}=test('标准',0);act('CATA_155');assert.equal(p.board.length,3);
 // Seed 17 in the expanded pool gives one healer and one passive body.
 // Check the two payments independently of card order, including the
 // subsequent healing into the two newly created health slots.
 assert.equal(keys(p).length,2);const hp=p.hp,max=p.maxHp;
 const healer=keys(p).indexOf('TIME_015');assert.ok(healer>=0);
 for(const index of [1-healer,healer]){
   const copy=structuredClone(s),owner=copy.p[0];
   assert.equal(E.payment(copy,owner,index),'hp');
   assert.ok(E.act(copy,E.actions(copy).find(x=>x.type==='play'&&x.index===index)));
   assert.equal(owner.hp,index===healer?hp+2:hp);assert.equal(owner.maxHp,max+2);
   if(index===healer)assert.ok(owner.shield);
 }
 console.log('OK Onyxia health payment')
}
{
 const {s,p,q,act,choose}=test('标准',0);p.zSigns=6;act('CATA_190h');
 for(let j=4;j;j--){assert.equal(s.choice.ids.length,j);choose()}
 assert.equal(p.board[0].atk,12);assert.equal(p.armor,12);assert(E.act(s,{type:'skill',target:null}));assert.equal(p.atk,5);
 console.log('OK Deathwing all disasters')
}
{
 const {s,p,q,act,choose}=test('标准',27);act('CAP_405');choose();choose();choose(1);
 let k=p.hand.pop();assert.equal(E.card(k).code,'CAP_405tb2');assert(E.card(k).payload);assert(!E.card(k).text.includes('本次选择'));
 act(k);assert.equal(p.zLater[0].at,p.turns+1);assert.equal(p.zLater[0].parts.length,2);
 console.log('OK trial spell',E.card(k).text)
}
{
 const {s,p,q,act,choose}=test('狂野',28);act('TTN_960');assert(p.board[1].dormant);let a=E.actions(s).find(x=>x.type==='location');assert(a);assert(E.act(s,a));choose(2);assert.equal(p.board[1].zLegion,1);E.act(s,{type:'end'});assert.equal(p.board.length,4);assert(p.board[2].guard);assert.equal(p.board[3].hp,4);
 console.log('OK Sargeras portal')
}
{
 const {s,p,q,act}=test('标准',8);act('MEND_046');assert.equal(p.hand.length,3);assert.equal(p.hand.map(i=>E.card(E.card(i).payload).cost).reduce((a,b)=>a+b),12);console.log('OK nature spells',p.hand.map(i=>E.card(i).text))
}
{
 const {s,p,q,act}=test('标准',12);p.hand=[I('CS2_008')];E.give(s,p,E.modifyCard(C('CATA_489'),{payload:1}));E.settle(s);
 assert.deepEqual(keys(p),['CATA_489t','CS2_008','CATA_489t2']);
 assert(E.act(s,{type:'play',index:1,target:1}));E.settle(s);E.settle(s);
 assert.deepEqual(keys(p),['CATA_489']);assert.equal(E.card(p.hand[0]).payload,1);
 console.log('OK split and join')
}
{
 const {s,p,q,act}=test('标准',18);act('TLC_817');assert.equal(p.quest.goal,12);assert(p.quest.detail.includes('6个'));console.log('OK quest thresholds')
}
{
 const {s,p,q,act}=test('狂野',29);act('SW_091');for(let j=0;j<3;j++)E.damage(s,p,12);
 assert(!p.quest);assert.equal(keys(p).pop(),'SW_091t4');act('SW_091t4');const n=q.hp;E.damage(s,p,4);assert.equal(q.hp,n-4);console.log('OK questline Tamsin')
}
{
 const {s,p,q,act}=test('狂野',21);for(const key of ['RLK_567','CORE_RLK_567']){p.hand=[I(key)];act('CS2_008',1);assert.equal(keys(p)[0],'CS2_008');act('CFM_630');assert.equal(keys(p)[0],'CFM_630')}
 console.log('OK conditional two shadow spells')
}
{
 const {s,p,q,act}=test('狂野',21);const v=E.summon(s,q,I('JAIL_446'));act('CATA_203',v.uid);assert(!q.board.length);console.log('OK legendary target')
}
