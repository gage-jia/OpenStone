// Installed after the collection text compiler. Use printed tokens so rule
// execution, deck arrivals and card previews all share the same identity.
{
 const available=(...codes)=>codes.every(k=>byCode(k));
 const install=(code,ef)=>{reg(code,ef).collectionRule='special'};
 const insert=(s,p,k,n)=>{
   const count=Math.min(n,60-p.deck.length);
   if(count<=0)return;
   for(let i=0;i<count;i++)p.deck.push(byCode(k).id);
   shuffleDeck(s,p,count);
 };
 // take() already draws a replacement. Only a copy played directly from
 // hand (e.g. a stolen candle) must explicitly draw its replacement.
 const drawn=(k,fn)=>install(k,{castOnDraw:fn,play(s,p,q){
   fn(s,p,q,byCode(k));draw(s,p);
 }});
 if(available('SW_447'))install('SW_447',{play(s,p){
   p.moonSpells=(p.moonSpells||0)+3;
 }});
 if(available('DRG_320','DRG_320t')){
   install('DRG_320',{play:(s,p)=>insert(s,p,'DRG_320t',7)});
   drawn('DRG_320t',(s,p)=>{
     if(!openSlots(p))return;
     const pool=p.constructed?constructedPool(p.constructed.mode):cards;
     const dragons=pool.filter(c=>c.hp&&!c.generatedOnly&&hasType(c,'龙')&&
       !c.mechanics?.includes('COLOSSAL')&&!/(^|_)EX1_560$/.test(c.code));
     summon(s,p,pickOne(s,dragons));
   });
 }
 if(available('ONY_034','ONY_034t')){
   install('ONY_034',{play:(s,p,q)=>insert(s,q,'ONY_034t',3)});
   drawn('ONY_034t',(s,p)=>resolveFatigue(s,p));
 }
 if(available('MAW_005','MAW_005t')){
   install('MAW_005',{play:(s,p,q)=>insert(s,q,'MAW_005t',3)});
   drawn('MAW_005t',(s,p,q,c)=>{
     p.overload+=2;
     log(s,'overload',p.side,label(p)+'过载（2）',{target:p.uid,value:2,id:c.id});
   });
 }
 if(available('LOOT_526','LOOT_526t')){
   // Summoning without playing still creates a dormant unit but no candles.
   hibernation.LOOT_526=-1;
   install('LOOT_526',{play:(s,p,q)=>insert(s,q,'LOOT_526t',3)});
   drawn('LOOT_526t',(s,p,q)=>{
     for(const u of q.board.slice())if(u.dormant&&is(u,'LOOT_526')){
       u.candlesLeft=(u.candlesLeft??3)-1;
       log(s,'candle',q.side,'剩余蜡烛 '+u.candlesLeft,{target:u.uid,id:u.id,value:u.candlesLeft});
       if(!u.candlesLeft){delete u.candlesLeft;awaken(s,u)}
     }
   });
 }
 if(available('TRL_541','TRL_541t')){
   install('TRL_541',{death(s,p,q){
     insert(s,p,'TRL_541t',1);insert(s,q,'TRL_541t',1);
   }});
   install('TRL_541t',{
     castOnDraw(s,p,q,c){
       damage(s,p,3);
       // Share the deferred plague queue. Consecutive Bloods must resolve
       // through the final draw (even fatigue) before any copy returns.
       (p.xReturnPlagues??=[]).push(c.id,c.id);
     },
     play(s,p){damage(s,p,3);draw(s,p);insert(s,p,'TRL_541t',2)}
   });
 }
 if(available('TSC_912','TSC_912t','TSC_912t2','TSC_912t3')){
   const pirates=(s,p,k)=>{
     for(let i=0;i<2&&openSlots(p);i++)summon(s,p,byCode(k));
   };
   install('TSC_912',{play(s,p){
     pirates(s,p,'TSC_912t3');
     if(p.deck.length>=60)return;
     p.deck.unshift(byCode('TSC_912t').id);deckArrival(s,p,1,'bottom');
   }});
   drawn('TSC_912t',(s,p)=>pirates(s,p,'TSC_912t2'));
 }
 // Reveal only the sampled cards, using their printed costs. Keep the
 // exact sampled deck slot so an enchanted duplicate is drawn intact.
 function joust(s,p,q,type='unit',drawWinner=false){
  const eligible=v=>pickOne(s,v.deck.map((id,index)=>({index,id,c:card(originalId(id))}))
    .filter(r=>r.c&&(!type||r.c.type===type)));
  const mine=eligible(p);
  if(!mine)return false;
  const theirs=eligible(q),won=!theirs||mine.c.cost>theirs.c.cost;
  const draw=won&&drawWinner;
  if(!s.sim){
    const vs=theirs?' 对 '+theirs.c.name+'（'+theirs.c.cost+'）':'，对方无可揭示卡牌';
    log(s,'joust',p.side,'揭示 '+mine.c.name+'（'+mine.c.cost+'）'+vs+(won?'，胜出':'，未胜出'),
      {mine:mine.c.id,theirs:theirs?.c.id||0,won,draw});
  }
  // The two return flights already express the shuffle in this case.
  if(draw)p.deck.splice(mine.index,1);
  else shuffle(p.deck,s);
  if(theirs)shuffle(q.deck,s);
  if(draw)take(s,p,mine.id);
  return won
 }
 for(const [code,win] of Object.entries({
  AT_077(s,p){if(p.weapon)p.weapon.durability++},
  AT_104(s,p){heal(s,p,7)},
  AT_108(s,p,u){if(alive(u)){bonus(s,u,'haste');u.ready=!u.attacks}},
  AT_112(s,p,u){bonus(s,u,'guard');bonus(s,u,'shield')},
  AT_133(s,p,u){buff(s,u,1,1)}
 }))if(available(code))install(code,{play(s,p,q,t,combo,u){
  if(joust(s,p,q))win(s,p,u)
 }});
 if(available('AT_128'))install('AT_128',{death(s,p,q,u){
  if(joust(s,p,q))give(s,p,byCode('AT_128'))
 }});
 for(const code of ['WON_320','AT_048'])if(available(code))install(code,{
  target:'any',play(s,p,q,t){heal(s,t,joust(s,p,q)?16:8)}
 });
 for(const code of ['AT_058','LOOT_170','REV_931','CORE_REV_931'])if(available(code)){
  const banner=code.endsWith('REV_931');
  install(code,{play(s,p,q){
    for(let i=0;i<(banner?3:1)&&alive(p)&&alive(q);i++)joust(s,p,q,banner?null:code==='LOOT_170'?'spell':'unit',true);
  }});
 }
}
