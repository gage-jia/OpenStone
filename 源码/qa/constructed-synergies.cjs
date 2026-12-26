const assert=require('node:assert/strict'),E=require('../exp-engine.cjs'),D=require('../constructed.json');
const C=k=>E.byCode(k),I=k=>C(k).id,code=i=>E.card(i)?.code;
let s,p,q;
const reset=(job='猎人',mode='狂野')=>{
 const d=D[mode].decks.find(d=>d.cl===job);
 s=E.constructedMatch(mode,d,d,{seed:84,first:0});E.mulligan(s);
 p=s.p[0];q=s.p[1];p.mana=p.maxMana=p.cap=70;p.hand=[];p.follow=[];q.hp=q.maxHp=70;
 if(s.choice)throw Error('Opening '+s.choice.title);
};
const act=(type,f=()=>true)=>{const a=E.actions(s).find(a=>a.type===type&&f(a));assert(a,'missing '+type+' '+p.hand.map(code).join(','));assert(E.act(s,a));};
const hand=(...ks)=>{p.hand=ks.map(I);p.follow=[]};
const play=(k,v)=>act('play',a=>code(p.hand[a.index])===k&&(!v||v.uid===a.target));
const choose=(i=0)=>act('choose',a=>a.index===i);
const unit=(pl,k)=>E.summon(s,pl,I(k));
const end=()=>act('end');
const remove=v=>{v.hp=0;E.settle(s)};
let t,a,b;
reset();hand('JAIL_831');play('JAIL_831');assert.equal(s.choice.ids.length,3);for(const i of s.choice.ids){assert(p.constructed.side.JAIL_831.some(j=>code(j)===code(i)));assert.equal(E.card(i).cost,Math.max(0,C(code(i)).cost-3))}
choose(1);assert.equal(p.hand.length,1);console.log('JAIL_831 OK');
reset();hand('CATA_550');play('CATA_550');assert.equal(p.board.length,7);assert.equal(p.board[0].mLimbs,93);for(let n=0;n<99;n++)remove(p.board[1]);assert.equal(p.board.length,1);assert.equal(p.board[0].mLimbs,0);console.log('CATA_550 OK');
reset();hand('CATA_552','CATA_553','CATA_551','CATA_484');play('CATA_484');choose();assert.equal(code(p.hand[0]),'CATA_552t');play('CATA_553t');play('CATA_552t',q);assert.equal(q.hp,62);assert(p.board.every(u=>u.rush));console.log('dragon OK');
reset();hand('JAIL_877','JAIL_395');play('JAIL_877');act('location');t=p.board.find(v=>code(v.id)==='JAIL_877t');assert(t);a=p.deck.length;play('JAIL_395',t);remove(t);assert.equal(p.deck.length,a-2);console.log('JAIL_877+395 OK');
reset();hand('REV_361');play('REV_361');assert.equal(p.board.length,2);end();end();end();end();assert(p.board.every(v=>!v.dormant));if(p.board.some(v=>code(v.id)==='REV_360t2'))assert.equal(code(p.weapon.id),'REV_360t4');console.log('REV_361 OK');
reset('法师','标准');hand('CATA_458','CATA_485','CATA_452','JAIL_321');play('CATA_458');play('CATA_485',q);assert.equal(q.hp,67);assert.equal(E.cost(s,p,0),7);play('JAIL_321');assert.equal(p.secrets.length,2);assert(p.secrets.every(i=>!['EX1_295','MAW_006'].includes(code(i))));console.log('CATA_458+485+452 JAIL_321 OK');
reset('法师','标准');hand('MEND_505','MEND_506','MEND_501','MEND_503');play('MEND_505');choose(2);play('MEND_506');play('MEND_501');play('MEND_503');assert.equal(p.mLeyPower,3);assert.equal(E.cost(s,p,0),1);a=p.deck.length;play('MEND_504');assert.equal(p.deck.length,a-2);t=unit(q,'CS2_101t');play('MEND_500');assert.equal(q.hp,64);play('MEND_502');assert.equal(p.board.filter(v=>E.card(v.id).cost===9).length,2);console.log('MEND_500..506 OK');
reset('法师');hand('TSC_087','CS2_024','BAR_546','REV_504');play('CS2_024',q);play('BAR_546');play('REV_504');play('TSC_087');assert.equal(p.hand.length,3);let life=p.hp;E.damage(s,p,5);assert.equal(p.hp,life-1);end();end();E.damage(s,p,5);assert.equal(p.hp,life-6);console.log('TSC_087+REV_504 OK');
reset('法师');hand('AV_200','AT_008');play('AV_200');play('AT_008');t=unit(q,'AT_063');act('skill',a=>a.target===t.uid);assert.equal(p.mHonorable,2);act('skill',a=>a.target===q.uid);assert.equal(q.hp,66);remove(p.board[0]);assert(p.used);console.log('AV_200+AT_008 OK');
reset('圣骑士');hand('MEND_802','BT_020','BT_025');play('MEND_802');assert.equal(p.board.length,2);assert(p.board.every(v=>v.shield));play('BT_020');assert.equal(E.cost(s,p,0),1);t=p.board[0];play('BT_025',t);remove(t);assert.equal(code(p.hand[0]),'BT_025');console.log('MEND_802+BT_025 OK');
reset('圣骑士');hand('CATA_480','CATA_475','JAIL_327');p.deck=Array(10).fill(I('CS2_101t'));play('CATA_480');play('CATA_475');play('JAIL_327');for(let j=0;j<3;j++){end();assert.equal(p.board.length,2+j);assert.equal(q.hp,66-j*4);end()}end();assert.equal(p.board.length,4);assert.equal(q.hp,56);console.log('CATA_480+475+JAIL_327 OK');
reset('圣骑士');hand('DRG_225');play('DRG_225');assert.equal(p.board.length,3);assert.equal(p.board[1].atk,2);remove(p.board[0]);assert.equal(p.board[0].atk,1);console.log('DRG_225 OK');
reset('法师');unit(p,'WW_430');hand('CATA_452');assert.equal(E.cost(s,p,0),6);console.log('WW_430 单次减4 OK');
reset();t=unit(p,'TTN_078');b=t.atk;a=unit(p,'AT_063');assert.equal(t.atk,b+1);assert.equal(a.atk,C('AT_063').atk+1);console.log('TTN_078 单次加1 OK');
for(const k of ['EX1_559','BAR_801','DS1_184','SW_108','CS2_024']){
 const e=E.effects[I(k)];assert(e.play||e.beforeSpell,k);assert((e.play||e.beforeSpell)===(E.effects[I('CORE_'+k)].play||E.effects[I('CORE_'+k)].beforeSpell),k)
}
console.log('5 × 核心重印 OK');
