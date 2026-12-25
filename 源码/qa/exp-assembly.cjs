// Run with node qa/exp-assembly.cjs. All offers come from the actual actions
// and the same JSON state used in a resumed match.
const assert=require('node:assert/strict');
const {E,c,fresh,act}=require('./exp-units.cjs');
const copy=s=>JSON.parse(JSON.stringify(s));
const play=(s,k,target)=>{
 const p=s.p[s.active],i=p.hand.length;
 E.give(s,p,c(k));
 act(s,E.actions(s).find(a=>a.type==='play'&&a.index===i&&(target==null||a.target===target)))
};
const choose=(s,index)=>act(s,{type:'choose',index});
function offer(k,job,seed=77271){
 const s=fresh(job,seed);
 s.p[0].played=1;play(s,k);
 assert(s.choice?.xParts,k+' had no assembly choice');return s
}
const source=E.cards.filter(x=>x.text.includes('拼装')&&x.group==='选牌');
assert.equal(source.length,13);
const counters={offers:0,choices:0,casts:0,targets:0};
const pred={
 BE_553:c=>c.tribes.includes('机械'),BE_740:c=>c.guard,BE_851:c=>c.tribes.includes('野兽'),
 BE_702:(c,p)=>!c.jobs.includes(p.job)&&!c.jobs.includes('中立'),BE_229:c=>c.triggers.includes('end'),
 BE_257:c=>c.jobs.includes('法师'),BE_044:c=>c.cost===4,BE_262:c=>c.cost===1,
 BE_571:c=>c.triggers.includes('death'),BE_045:c=>c.cost<=3
};
const late=[];
for(const job of E.jobs)for(const src of source){
 const k=src.code,s=offer(k,job,80+src.id),before=JSON.stringify(s);
 const view=E.assemblyPreview(s),{body,parts,options}=view;
 assert.equal(JSON.stringify(s),before,'preview changed match or random seed');
 assert.equal(body.top+body.bottom,body.text);
 assert(!pred[k]||pred[k](body,s.p[0]),body.code);
 assert.equal(view.source.code,k);assert.equal(parts.length,2);
 assert.equal(E.actions(s).length,4);assert.equal(options.length,4);
 assert.equal(new Set(options.map(x=>x.text.replace(/[。，：]/g,''))).size,4);
 assert.equal(new Set([body,...parts].map(x=>x.top.replace(/[。，：]/g,''))).size,3);
 assert(!options.some(x=>x.text===body.text));
 for(const part of parts){
   assert.equal(part.top+part.bottom,part.text);
   if(k!=='BE_004')assert(part.jobs.includes(job)||part.jobs.includes('中立'));
   if(k==='BE_045')assert(part.cost>=5);
   else if(k!=='BE_004')assert(part.cost>=Math.min(8,body.cost)&&part.cost<=body.cost+2);
 }
 counters.offers++;
 for(let i=0;i<4;i++){
   const b=copy(s),[p,q]=b.p,part=parts[i>>1],o=options[i];
   assert(Number.isSafeInteger(o.id));assert.equal(o.xDonor,part.id);
   assert.equal(o.xHalf,i%2?'bottom':'top');
   assert.equal(o.top,(i%2?body:part).top);
   assert.equal(o.bottom,(i%2?part:body).bottom);
   assert.equal(o.text,o.top+o.bottom);assert.equal(o.name,body.name);assert.equal(o.originalId,body.id);
   assert.deepEqual(o.tribes,body.tribes);assert.equal(o.rarity,body.rarity);
   assert.equal(o.cost,Math.max(0,body.cost-(k==='BE_114'?2:0)));
   assert.equal(o.atk,body.atk+(['BE_740','BE_571'].includes(k)?2:0));
   assert.equal(o.hp,body.hp+(k==='BE_740'?3:k==='BE_571'?2:0));
   for(const word of ['shield','guard','rush','lifesteal','reborn','stealth','elusive','haste','tradeable']){
     assert.equal(!!o[word],!!(i%2?body:part)[word],word+' '+o.text);
   }
   const ef=E.effects[o.id];
   for(const e of ['end','death','play','beforeSpell','spell','hurt'])assert.equal(!!ef[e],(i%2?body:part).triggers.includes(e));
   choose(b,i);assert(!b.choice);counters.choices++;
   if(k==='BE_004'){
     assert(!p.hand.length);assert.equal(p.xPassive,o.id);
     assert(E.skillFor(p).passive);assert(E.skillFor(p).text.includes(o.text));
     assert(!E.actions(b).some(a=>a.type==='skill'));
     play(b,'CORE_CS2_029',q.uid);act(b,{type:'end'});continue
   }
   assert.equal(p.hand[0],o.id);assert.equal(E.assembledRule(p,0).text,o.text);
   if(k==='BE_553')assert.equal(E.card(p.hand[1]).code,'BE_553t');
   if(k==='BE_087')assert.equal(p.board.filter(u=>u.guard&&u.hp===3&&u.atk===0).length,2);
   assert.equal(E.cost(b,p,0),o.cost);
   if(k==='BE_257'){
     const x=copy(b);act(x,{type:'end'});assert.equal(E.card(x.p[0].hand[0]).cost,Math.max(0,o.cost-1))
   }
   E.summon(b,p,c('CORE_GVG_085')); E.summon(b,q,c('CORE_GVG_085'));
   const a=E.actions(b).find(x=>x.type==='play'&&x.index===0);
   if(a?.target!=null)counters.targets++;
   assert(a,k+' '+o.text);act(b,a);counters.casts++;
   const unit=p.board.find(u=>u.id===o.xNatural);
   assert(unit,k+' '+o.text);assert.equal(E.card(unit.id).text,o.text);
   assert.equal(E.hasRattle(unit),!!ef.death);
   if(ef.spell||ef.beforeSpell)play(b,'CORE_CS2_029',q.uid);
   if(ef.hurt||ef.death){E.damage(b,unit,99);E.settle(b)}
   if(ef.end)act(b,{type:'end'});
   for(const x of b.p)for(const u of x.board)assert(Number.isFinite(u.hp+u.atk));
   assert.equal(p.history.includes(o.xNatural),true);
   if(i===3)late.push(o);
 }
}
console.log('13 assembly cards across 11 classes',counters);
for(const o of late){
 const buff=E.modifyCard(o,{setCost:0,atk:2,hp:3,windfury:true});
 assert(Number.isSafeInteger(buff));assert(E.sameCard(buff,o));assert(!E.sameCard(buff,o.originalId));
 const changed=E.card(copy(buff));assert.equal(changed.cost,0);
 assert.equal(changed.atk,o.atk+2);assert.equal(changed.hp,o.hp+3);
 assert.equal(changed.xNatural,o.xNatural);assert.equal(changed.xHalf,o.xHalf);
 assert(changed.windfury);assert(changed.text.includes(o.text));
}
{
 const s=fresh('潜行者');play(s,'BE_702');assert(!s.choice);assert.equal(s.p[0].hand.length,0)
}
{
 const s=fresh('死亡骑士'),[p]=s.p;E.give(s,p,c('CORE_GVG_085'));play(s,'BE_571');
 const view=E.assemblyPreview(s);choose(s,1);
 assert.equal(E.card(p.hand[0]).hp,c('CORE_GVG_085').hp+2);
 assert.equal(p.hand[1],view.options[1].id)
}
{
 // The quest uses two different beasts, not the Black Empire half-swap.
 const s=fresh('猎人');play(s,'TLC_EVENT_400');for(let i=0;i<3;i++)play(s,'RLK_503');
 assert.equal(s.choice.castPick,'zombie');choose(s,0);
 const {zombie,body,parts,options}=E.assemblyPreview(s);assert(zombie);assert.equal(parts.length,3);
 for(let i=0;i<3;i++){
   const b=copy(s),p=b.p[0],o=options[i],part=parts[i];
   choose(b,i);assert.equal(p.hand[0],o.id);assert.equal(o.name,'僵尸兽');
   assert.equal(o.hp,body.hp+part.hp);assert.equal(o.atk,body.atk+part.atk);
   assert.equal(E.cost(b,p,0),Math.max(0,body.cost+part.cost-3));
   assert.equal(o.tribes.join(','),'亡灵,野兽');assert(o.text.includes(body.text));
   if(part.poison)assert(o.poison);if(part.lifesteal)assert(o.lifesteal);
   const boosted=E.card(E.modifyCard(o,{atk:1,hp:2}));
   assert.equal(boosted.atk,o.atk+1);assert.equal(boosted.hp,o.hp+2);
   assert.equal(boosted.cost,o.cost);assert.equal(boosted.text,o.text);
   const u=E.summon(b,p,boosted);assert.equal(u.atk,boosted.atk);assert.equal(E.card(u.id).hp,o.hp);
 }
}
console.log('PASS buffs, copied cards, JSON saves, no combo, whole-hand +2/+2 and all three Zombeast partners');
{
 // Same body, different triggers. A live board must follow the text shown
 // during the choice. Killing this minion, not casting it, buffs our Taunts.
 const s=offer('BE_740','战士'),[p]=s.p;
 const o=E.assemblyPreview(s).options[0];assert(o.reborn&&o.guard);
 choose(s,0);const guard=c('BE_861');E.give(s,p,guard);
 act(s,{type:'play',index:0});const u=p.board[0];
 assert(E.hasRattle(u)&&u.reborn);assert.equal(E.card(p.hand[0]).atk,guard.atk);
 E.damage(s,u,99);E.settle(s);assert.equal(E.card(p.hand[0]).atk,guard.atk+2);
 assert.equal(p.board[0].id,o.xNatural);assert(!p.board[0].reborn);assert.equal(p.board[0].hp,1);
 assert(E.hasRattle(p.board[0]));
}
{
 // Swap the lower half. The heal fires once as a Battlecry, never on death.
 const s=offer('BE_740','战士'),[p]=s.p;p.hp=40;choose(s,1);
 act(s,{type:'play',index:0});const u=p.board[0];assert.equal(p.hp,43);
 assert(!E.hasRattle(u)&&!u.reborn&&u.guard);E.damage(s,u,99);E.settle(s);
 assert.equal(p.hp,43);assert.equal(p.board.length,0);
}
{
 // Target selection uses the resulting attack, not the donor's printed attack.
 const s=offer('BE_740','战士'),[p,q]=s.p;
 const o=E.assemblyPreview(s).options[3];assert(o.target);choose(s,3);
 const small=E.summon(s,q,c('CORE_GVG_085')),big=E.summon(s,q,c('CORE_GVG_085'));
 small.atk=o.atk;big.atk=o.atk+1;
 const valid=E.actions(s).filter(x=>x.type==='play');assert.equal(valid.length,1);assert.equal(valid[0].target,small.uid);
 act(s,valid[0]);assert.equal(q.board.length,1);assert.equal(q.board[0].uid,big.uid);
 const u=p.board[0];play(s,'WW_423',u.uid);assert.equal(p.board.length,1);
 const returned=E.card(p.hand[0]);assert.equal(returned.text,o.text);assert.equal(returned.xNatural,o.xNatural);
 assert.equal(returned.atk,E.card(o.originalId).atk+2);
 const cloned=E.summon(s,p,returned);assert.equal(E.card(cloned.id).text,o.text);
}
{
 // Losing Taunt and gaining Tradeable must survive shuffling and a real draw.
 const s=offer('BE_740','战士',32),[p]=s.p;const o=E.assemblyPreview(s).options[0];
 assert(o.tradeable&&!o.guard);choose(s,0);p.deck=[c('CORE_GVG_085').id];
 act(s,{type:'trade',index:0});E.draw(s,p);
 const reloaded=copy(s).p[0],b=E.card(reloaded.hand.find(i=>i===o.id));
 assert(b.tradeable&&!b.guard);assert.equal(o.text,b.text);assert.equal(o.atk,b.atk);
}
{
 const s=offer('BE_004','圣骑士',1),[p]=s.p;
 choose(s,2);assert(p.shield);E.damage(s,p,1);assert(!p.shield);
 act(s,{type:'end'});assert.equal(p.hand.length,1);assert.equal(E.card(p.hand[0]).spellSchool,'SHADOW');
 assert(!p.shield);
}
console.log('PASS battlecry, deathrattle, reborn, legal targets by live attack, bounce, trade and passive hero shield');
