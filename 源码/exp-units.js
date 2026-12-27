// 37.2.2 arena. Extra choices and enchantments use only numeric card IDs,
// board UIDs and JSON hand markers, so the AI and a resumed match see the same effects.
{
 const C=byCode, id=k=>C(k)?.id, unit=c=>!!c?.hp, spell=c=>c?.type==='spell';
 const regUnit=(keys,ef)=>{for(const k of keys.split(' '))if(C(k))reg(k,{...effects[id(k)],...ef})};
 const play=(k,fn,target=null)=>regUnit(k,{play:fn,target});
 const body=(k,fn,target)=>play(k,(s,p,q,t,combo,u,i)=>{if(u)fn(s,p,q,u,t,combo,i)},target);
 const death=(k,fn)=>regUnit(k,{death:fn}),end=(k,fn)=>regUnit(k,{end:fn});
 const twice=(k,fn)=>{body(k,fn);death(k,fn)};
 const repeated=(n,fn)=>{for(let i=0;i<n&&i<100;i++)fn(i)};
 const all=(p,q)=>[...crew(p),...crew(q)], other=(p,q,u)=>all(p,q).filter(v=>v!==u);
 const random=(s,cond)=>pickOne(s,cards.filter(cond)), roll=(s,n,test=()=>true)=>random(s,c=>unit(c)&&c.cost===n&&test(c));
 const mixed=(s,pred,n)=>shuffle(pred.slice(),s).slice(0,n);
 const hits=(s,targets,n,source)=>targets.forEach(t=>damage(s,t,n,source));
 const missiles=(s,q,count,amount=1,u)=>repeated(count,()=>damage(s,pickOne(s,enemies(q)),amount,u));
 const healAll=(s,p,n)=>enemies(p).forEach(t=>heal(s,t,n));
 const kill=(s,q)=>destroy(s,pickOne(s,crew(q)));
 const nearby=(s,p,u)=>{
   const i=p.board.includes(u)?p.board.indexOf(u):s.spawnBefore==null?p.board.length:p.board.findIndex(v=>v.uid===s.spawnBefore);
   return [p.board[i-1],p.board[i+Number(p.board.includes(u))]].filter(alive)
 };
 const summonN=(s,p,k,n=1)=>repeated(n,()=>summon(s,p,C(k)));
 const gain=(s,p,k,n=1)=>repeated(n,()=>give(s,p,C(k)));
 const adjust=(s,p,pred,patch,deck=false)=>{
   p.hand.forEach((id,i)=>{if(pred(card(id)))modifyHand(s,p,i,patch)});
   if(deck)p.deck=p.deck.map(id=>pred(card(id))?modifyCard(id,patch):id);
 };
 const doubleStats=c=>({setAtk:c.atk*2,setHp:c.hp*2});
 const modifyOne=(s,p,pred,patch)=>{const i=slot(s,p,pred);if(i!=null)modifyHand(s,p,i,patch)};
 const slot=(s,p,pred)=>pickOne(s,p.hand.map((id,i)=>pred(card(id),i)?i:-1).filter(i=>i>=0));
 const pull=(s,p,pred,hand=false)=>{
   if(!openSlots(p))return null;
   const list=hand?p.hand:p.deck,i=pickOne(s,list.map((id,i)=>unit(card(id))&&pred(card(id))?i:-1).filter(i=>i>=0));
   if(i!=null)return summonFrom(s,p,hand?'hand':'deck',hand?takeFromHand(p,i):list.splice(i,1)[0])
 };
 const put=(s,p,value,n=1,from)=>{if(!card(value))return;p.deck.push(...Array(n).fill(value));shuffleDeck(s,p,n,from)};
 const school=type=>c=>spell(c)&&c.spellSchool===type;
 const type=t=>c=>unit(c)&&hasType(c,t);
 const dragon=type('龙'),elem=type('元素'),beast=type('野兽'),mech=type('机械'),naga=type('纳迦'),demon=type('恶魔'),undead=type('亡灵');
 const nonClass=(p,c)=>!c.jobs.includes(p.job)&&!c.jobs.includes('中立');
 const grab=(s,p,pred,patch)=>{const c=pickOne(s,pool(p,pred));if(c)give(s,p,patch?modifyCard(c,patch):c)};
 const discoverIn=(s,p,pred,extra={})=>discover(s,p,pool(p,pred),extra);
 const hasDeath=c=>unit(c)&&!!(effects[c.id]?.death||c.text.includes('亡语：'));
 const spend=(p,n)=>{if(p.corpses<n)return false;p.corpses-=n;p.usedCorpses=(p.usedCorpses||0)+n;return true};
 const refill=(p,n)=>p.mana=Math.min(p.maxMana,p.mana+n);
 const copy=(s,p,u)=>{
   if(!u?.id)return;
   const v=summon(s,p,u.id);if(!v)return;
   Object.assign(v,u,{uid:v.uid,side:p.side,fresh:true,attacks:0,ready:!!(u.haste||u.rush),hp:Math.max(1,u.hp),dead:false});
   return v
 };
 const bounce=(s,p,u)=>{if(!alive(u))return;p.board.splice(p.board.indexOf(u),1);give(s,p,u.id,false,u.uid)};
 const chooseHand=(s,p,key,offset=0)=>{
   if(!p.hand.length)return;
   const many=p.hand.length>4,ids=many?p.hand.slice(offset,offset+3):p.hand.slice();
   if(many)ids.push(2586);
   const ch={ids,xHand:key,offset,side:p.side,mode:'buff',title:'选择一张手牌'};
   if(s.sim)choose(s,ch,0);else if(s.choice)s.pending.push(ch);else s.choice=ch
 };
 const drawMarked=(s,p,n,patch)=>{
   for(let i=0;i<n;i++){if(!p.deck.length){draw(s,p);continue}take(s,p,modifyCard(p.deck.pop(),patch))}
 };
 const prevElements=p=>p.previousCards.filter(k=>elem(card(k))).length;
 const used=(p,fn)=>p.history.reduce((n,k)=>n+Number(fn(card(k))),0);
 const spellCount=p=>used(p,spell);
 const differentSchools=p=>new Set(p.history.map(i=>card(i)?.spellSchool).filter(Boolean)).size;
 const handFlag=k=>s=>s.source?.followed?.some(x=>x.kind?.[k]);
 const attackOther=(s,p,q,u)=>strike(s,u,pickOne(s,enemies(q)));
 const condTarget=(cond,side='any')=>(s,p,q,i)=>cond(s,p,q,i)?side==='any'?[...enemies(q),...enemies(p)]:side==='ally'?crew(p):side==='enemy'?crew(q):all(p,q):null;
 const conditionalCombo=condTarget((s,p)=>p.played);
 const quickTarget=condTarget((s,p,q,i)=>expQuick(s,p,i));
 const quick=(s,p,t,n)=>{if(t&&expQuick(s,p))damage(s,t,n)};
 const coin=(s,p)=>give(s,p,id('GAME_005')||2016);
 const linked=(s,k,pred=()=>true)=>pickOne(s,(C(k)?.links||[]).map(C).filter(c=>c&&pred(c)));
 const cheapest=(s,list)=>pickOne(s,list.filter(v=>v.hp===Math.min(...list.map(u=>u.hp))));
 const setStats=(u,a,h)=>{if(alive(u)){u.atk=a;u.hp=u.maxHp=h;u.tempAtk=0}};
 const ready=(u)=>{if(alive(u)&&!u.attacks&&u.fresh)u.ready=true};
 const rush=u=>{if(alive(u)){u.rush=true;ready(u)}};
 const fire=school('FIRE'),holy=school('HOLY'),dark=school('SHADOW');
 const secretRattle=(s,p,q,u)=>nearby(s,p,u).forEach(v=>buff(s,v,2,2));

 // Neutral minions
 play('BE_036',(s,p)=>chooseHand(s,p,'mother'));
 twice('BE_151',secretRattle);
 body('BE_169',(s,p,q,u)=>{if(p.weapon){buff(s,u,1,1);rush(u)}});
 death('BE_207',(s,p)=>adjust(s,p,unit,{atk:1}));
 body('BE_734',(s,p,q,u)=>u.xSplit=true);
 end('BE_734',(s,p,q,u)=>{if(u.xSplit){delete u.xSplit;copy(s,p,u)}});
 death('BE_861',(s,p)=>heal(s,p,3));
 death('BE_993',(s,p)=>modifyOne(s,p,dark,{cost:-2}));
 body('BE_994',(s,p,q,u,t)=>{if(t){damage(s,t,6);if(alive(t)){buff(s,u,0,6);guard(s,u)}}},'unit');
 regUnit('BE_998',{hurt:(s,p,q)=>kill(s,q)});
 play('CATA_EVENT_000',(s,p)=>give(s,p,pickOne(s,pastCards(c=>unit(c)&&c.mechanics?.includes('COLOSSAL')))));
 Object.assign(hibernation,{CORE_BT_156:2,WW_375:6,TTN_840:-1});
 play('CORE_CFM_790',(s,p,q)=>pull(s,q,unit,true));
 twice('CORE_DMF_067',(s,p,q)=>{draw(s,p);draw(s,q)});
 play('CORE_DRG_403',(s,p,q)=>q.xSkillTax=(q.xSkillTax||0)+2);
 end('CORE_ETC_111',(s,p,q)=>{const k=pickOne(s,pool(p,spell));if(k){q.deck.push(k.id);deckArrival(s,q,1,'top','hidden')}});
 play('CORE_EX1_005',(s,p,q,t)=>{if(t?.atk>=7)destroy(s,t)},(s,p,q)=>all(p,q).filter(v=>v.atk>=7));
 regUnit('CORE_EX1_007',{hurt:(s,p)=>draw(s,p)});
 death('CORE_EX1_096 RLK_708',(s,p)=>draw(s,p));
 body('CORE_GIL_623',(s,p,q,u)=>buff(s,u,0,-q.hand.length));
 body('CORE_LOE_039',(s,p,q,u)=>{if(hasOther(p,u,'机械'))discoverIn(s,p,mech)});
 death('CORE_LOOT_413',(s,p)=>armor(s,p,3));
 regUnit('CORE_NEW1_020',{spell:(s,p,q,u)=>hits(s,all(p,q),1,u)});
 play('CORE_REV_023',(s,p,q,t)=>{if(t?.location)t.hp=0},(s,p,q)=>locations(q));
 play('CORE_REV_308',(s,p)=>summon(s,p,roll(s,2)));
 play('CORE_SCH_713',(s,p,q)=>q.xTax=(q.xTax||0)+1);
 play('CORE_SW_066 BE_228',(s,p,q,t)=>silence(s,t),'unit');
 death('CORE_SW_068',(s,p)=>armor(s,p,8));
 play('CORE_SW_072',(s,p,q)=>destroyWeapon(s,q));
 play('CORE_ULD_191',(s,p,q,t)=>buff(s,t,0,2),'ally');
 body('CORE_ULD_271',(s,p,q,u)=>damage(s,u,3));
 play('CORE_UNG_084',(s,p,q,t)=>damage(s,t,3),'any');
 play('CORE_UNG_205',(s,p,q,t)=>{if(t)freeze(s,t)},'foe');
 play('CORE_UNG_809',(s,p)=>gain(s,p,'UNG_809t1'));
 body('CORE_UNG_848',(s,p,q,u)=>hits(s,other(p,q,u),2));
 body('CORE_WON_141',(s,p,q,u)=>{
   const seen=new Set();
   for(const v of shuffle(crew(p),s)){
     if(v===u)continue;
     const t=card(v.id).tribes.find(t=>!seen.has(t));if(!t)continue;
     seen.add(t);buff(s,v,1,1);if(seen.size===3)break
   }
 });
 play('CS3_022',(s,p,q,t)=>{if(p.weapon)damage(s,t,2)},condTarget((s,p)=>p.weapon));
 play('Core_UNG_072',(s,p)=>discoverIn(s,p,c=>c.guard&&unit(c)));
 play('DEEP_034',(s,p)=>{if(prevElements(p))draw(s,p)});
 death('DEEP_035',(s,p)=>crew(p).forEach(v=>bonus(s,v)));
 death('DEEP_036',(s,p)=>adjust(s,p,elem,doubleStats,true));
 play('EDR_950',(s,p)=>{
   const i=p.hand.length;draw(s,p);
   if(p.hand[i]!=null)followCard(s,p,i,{xFee:1})
 });
 play('END_034',(s,p,q)=>{kill(s,q);const v=pickOne(s,locations(q));if(v)v.hp=0;if(q.weapon)destroyWeapon(s,q)});
 play('END_036',(s,p)=>discover(s,p,generatedCards(p,c=>c.text.includes('回溯')&&c.code!=='END_036')));
 play('END_037',(s,p,q)=>{const n=openSlots(p);repeated(n,()=>summon(s,p,random(s,dragon)));heal(s,p,p.maxHp);q.extraTurn=true});
 death('TIME_EVENT_300',(s,p)=>summon(s,p,C('CORE_NEW1_021')));
 regUnit('CORE_NEW1_021',{start:(s,p,q)=>all(p,q).forEach(v=>destroy(s,v))});
 body('TIME_EVENT_301',(s,p,q,u)=>repeated(1+p.hand.filter(i=>dragon(card(i))).length,()=>destroy(s,pickOne(s,other(p,q,u)))));
 for(const suffix of ['','t']){
   play('TTN_039'+suffix,(s,p)=>{grab(s,p,holy);if(suffix)heal(s,p,6)});
   play('TTN_076'+suffix,(s,p)=>discover(s,p,pool(p,spell).map(c=>suffix?modifyCard(c,{cost:-3}):c.id)));
   play('TTN_458'+suffix,(s,p,q)=>repeated(5,()=>damage(s,pickOne(s,crew(q)),1)));
 }
 play('TTN_083',(s,p)=>put(s,p,id('TTN_083t'),4));
 regUnit('TTN_083t',{castOnDraw:(s,p)=>summon(s,p,C('TTN_083t'))});
 play('TTN_714',(s,p)=>discover(s,p,generatedCards(p,c=>c.type==='weapon')));
 play('TTN_718',(s,p)=>give(s,p,pickOne(s,p.opening||[])));
 play('TTN_723',(s,p)=>{drawWhere(s,p,mech);p.xMech=(p.xMech||0)+2});
 play('TTN_832',(s,p)=>damage(s,p,4));
 death('TTN_859',(s,p,q)=>give(s,p,opponentCopy(q.lastCard)));
 play('TTN_860',(s,p)=>give(s,p,linked(s,'TTN_860')));
 play('WW_001 WW_002',(s,p)=>expDig(s,p));
 death('WW_044',(s,p)=>gain(s,p,'WW_044t'));
 death('WW_331',(s,p)=>gain(s,p,'WW_331t'));
 death('WW_332',(s,p,q)=>put(s,q,id('WW_331t'),2));
 body('WW_360',(s,p,q,u)=>repeated(1+Number(!!expQuick(s,p)),()=>copy(s,p,u)));
 const flint=(s,p)=>{const c=pickOne(s,pool(p,c=>c.text.includes('快枪')&&c.code!=='WW_379'));if(c&&give(s,p,c))followCard(s,p,p.hand.length-1,{xFlint:s.turn})};
 play('WW_379',flint);
 play('WW_383',(s,p)=>p.xEchoSpell=(p.xEchoSpell||0)+1);
 end('WW_391',(s,p)=>draw(s,p));
 death('WW_397',(s,p,q)=>hits(s,[...crew(q),...crew(p).filter(v=>!belongs(v,'元素'))],2));
 death('WW_399',(s,p,q)=>{
   const victims=[p,q].map(v=>({v,i:v.hand.length}));draw(s,p);draw(s,q);
   for(const {v,i} of victims){const j=v===p?1:0,w=victims[j].v;
     if(card(v.hand[i])?.cost<card(w.hand[victims[j].i])?.cost)takeFromHand(v,i)}
 });
 play('WW_421',(s,p)=>p.deaths.filter(k=>['WW_418','WW_419','WW_420','CS2_200'].includes(card(k).code)).forEach(k=>{const v=summonFrom(s,p,'grave',k);if(v)v.windfury=true}));
 play('WW_428',(s,p)=>{if(prevElements(p))discover(s,p,pastPool(elem))});
 end('WW_431',(s,p,q,u)=>u.xBullets=(u.xBullets||0)+2);
 death('WW_431',(s,p,q,u)=>missiles(s,q,u.xBullets||0));
 play('WW_433',(s,p)=>{if(holds(p,c=>c.cost===3))summon(s,p,roll(s,3))});
 play('WW_434',(s,p,q,t)=>quick(s,p,t,6),quickTarget);
 end('WW_827',(s,p)=>gain(s,p,'WW_816t'));
 play('WW_901',(s,p)=>{if(holds(p,c=>c.cost===2))coin(s,p)});
 play('WW_906',(s,p,q,t)=>{if(holds(p,c=>c.cost===4))damage(s,t,4)},condTarget((s,p,q,i)=>p.hand.some((k,j)=>i!==j&&card(k).cost===4)));
 play('YOG_411',(s,p,q)=>{if(spellCount(p)>=5)hits(s,enemies(q),2)});
 play('YOG_514',(s,p)=>{p.xTentacle=Math.min(10,(p.xTentacle||0)+1);playFree(s,p,random(s,c=>spell(c)&&c.cost===p.xTentacle))});
 play('YOG_515',(s,p)=>gain(s,p,'YOG_514',2));

 // Paladin, Druid and Demon Hunter
 play('BE_143',(s,p)=>{
   const list=p.deck.filter(i=>holy(card(i))).map(i=>modifyCard(i,{temporary:true}));
   p.xHoly=(p.xHoly||[]).concat(list);for(const k of list)put(s,p,k,1,'hidden')
 });
 end('BE_152',(s,p)=>gain(s,p,'BE_152t'));
 regUnit('CORE_BAR_878',{spell:(s,p,q,u,c)=>{if(holy(c))summon(s,p,C('BAR_878t'))}});
 play('CORE_CFM_753 YOG_525',(s,p)=>adjust(s,p,unit,{atk:1,hp:1}));
 play('YOG_525t',(s,p)=>adjust(s,p,unit,{atk:2,hp:2}));
 play('CORE_EX1_362',(s,p,q,t)=>bubble(s,t),'ally');
 play('CORE_KAR_057',(s,p)=>discoverIn(s,p,spell,{xChoice:'ivory'}));
 play('CORE_ONY_022',(s,p)=>discoverIn(s,p,holy));
 body('DEEP_033',(s,p,q,u)=>{bonus(s,u);bonus(s,u);expDig(s,p)});
 play('TIME_009',(s,p)=>{
   const seen=new Set();
   for(const k of p.deck.slice())if(spell(card(k))&&card(k).name.includes('光环')&&!seen.has(coreId(k))){
     const i=p.deck.indexOf(k);if(i<0)continue;seen.add(coreId(k));p.deck.splice(i,1);playFree(s,p,k)
   }
 });
 play('TIME_EVENT_998',(s,p)=>{
   const ids=[];
   for(let i=p.hand.length-1;i>=0;i--)if(unit(card(p.hand[i])))ids.unshift(modifyCard(takeFromHand(p,i),{atk:5,hp:5}));
   p.xFuture=[...(p.xFuture||[]),{at:p.turns+2,ids}]
 });
 end('TTN_856',(s,p)=>summon(s,p,C('TTN_900t')));
 death('TTN_900',(s,p)=>summon(s,p,C('TTN_900t')));
 play('TTN_857',(s,p)=>[2,3,4].forEach(n=>summonFrom(s,p,'grave',pickOne(s,p.deaths.filter(i=>card(i)?.atk===n&&card(i).jobs.includes(p.job))))));
 death('TTN_906',(s,p,q,u)=>(u.magnets||[]).forEach(i=>give(s,p,i)));
 regUnit('WW_337t',{can:()=>false});
 play('WW_337',(s,p)=>{if(singletonList(p)&&give(s,p,C('WW_337t')))followCard(s,p,p.hand.length-1,{xMirage:true})});
 body('WW_342',(s,p,q,u)=>buff(s,u,p.hand.length,0));
 death('WW_344',(s,p)=>drawWhere(s,p,holy));
 death('YOG_510',(s,p)=>drawWhere(s,p,c=>unit(c)&&c.code!=='YOG_510',{setCost:5,setAtk:5,setHp:5}));
 play('DEEP_007',(s,p,q)=>{if(p.xDigs>=2)crew(q).forEach(v=>transform(s,v,C('CORE_LOEA10_3')))});
 body('BE_850t',(s,p,q,u)=>summon(s,p,modifyCard(C('BE_850'),{setAtk:u.hp,setHp:u.atk})));
 body('BE_852',(s,p,q,u)=>p.xMoreDeaths=u.uid);
 body('BE_855',(s,p,q,u)=>tempAttack(s,p,u.atk));
 play('BE_856',(s,p)=>adjust(s,p,beast,doubleStats,true));
 death('BE_859',(s,p,q,u)=>draw(s,p,Math.min(u.atk,40)));
 play('CATA_EVENT_400',(s,p)=>{const n=p.mana;p.mana=0;summon(s,p,roll(s,n))});
 body('CORE_CATA_006',(s,p,q,u)=>crew(p).forEach(v=>{if(v!==u)v.xSame=(v.xSame||0)+1}));
 hooks.rattle.push((s,p,q,u)=>{if(u.xSame)repeated(u.xSame,()=>summon(s,p,roll(s,card(u.id).cost)))});
 const branching=(k,a,b)=>play(k,(s,p,q,t,combo,u)=>discover(s,p,[C(a),C(b)],{mode:'buff',aBoth:true,xChoice:'fork',sourceUID:u?.uid,title:'抉择'}));
 branching('CORE_ONY_018','ONY_018t','ONY_018t2');
 branching('TIME_211','TIME_211a','TIME_211b');
 branching('TTN_940','TTN_940a','TTN_940b');
 branching('END_010','END_010a','END_010b');
 branching('DEEP_027','DEEP_027a','DEEP_027b');
 branching('CFM_308','CFM_308a','CFM_308b');
 twice('CORE_RLK_657',(s,p)=>armor(s,p,6));
 death('CORE_SW_439',(s,p)=>put(s,p,id('SW_439t'),4));
 regUnit('SW_439t',{castOnDraw:(s,p)=>summon(s,p,C('SW_439t2'))});
 play('CORE_TRL_240',(s,p,q,t)=>damage(s,t,p.atk),'enemy');
 end('CORE_ULD_133',(s,p)=>{if(p.mana)draw(s,p)});
 play('TTN_927',(s,p,q,t)=>{if(t)transform(s,t,C('TTN_903t4'))},(s,p)=>crew(p).filter(v=>card(v.id).name==='树人'));
 play('WW_819',(s,p)=>{if(holds(p,dragon))p.maxMana=Math.min(p.cap,p.maxMana+1)});
 play('WW_820',(s,p,q,t)=>{if(holds(p,dragon))damage(s,t,5)},condTarget((s,p,q,i)=>p.hand.some((k,j)=>i!==j&&dragon(card(k))),'enemy'));
 body('WW_822',(s,p,q,u)=>repeated(p.hand.filter(i=>dragon(card(i))).length,()=>copy(s,p,u)));
 play('WW_824',(s,p)=>{if(singletonList(p)){const nest=summon(s,p,C('WW_824t'),-1);if(nest)nest.xNest=true}});
 play('WW_826',(s,p)=>{if(holds(p,dragon))refill(p,4)});
 twice('YOG_403',(s,p)=>summon(s,p,C('TTN_950t2')));
 play('YOG_528',(s,p)=>{if(spellCount(p)>=5)refill(p,4)});
 play('DEEP_029',(s,p,q)=>{if(p.mana===0)missiles(s,q,p.maxMana)});
 const edge=(p,i)=>i===0||i===p.hand.length;
 const outcast=c=>c.text.includes('流放');
 body('BE_264',(s,p,q,u,t,combo,i)=>{if(edge(p,i))grab(s,p,outcast)});
 death('BE_264',(s,p)=>grab(s,p,outcast));
 body('BE_564',(s,p,q,u)=>{if(p.xDeadTurn===s.turn)attackOther(s,p,q,u)});
 play('BE_565',(s,p)=>{if(p.xDeadTurn===s.turn&&p.xDead>=5)p.xQuickRush=true});
 play('BE_566',(s,p)=>chooseHand(s,p,'worm'));
 play('CORE_BT_321',(s,p)=>discoverIn(s,p,demon));
 play('CORE_BT_416',(s,p)=>p.xDemon=(p.xDemon||0)+2);
 body('CORE_BT_480',(s,p,q,u,t,combo,i)=>{if(edge(p,i))draw(s,p)});
 end('CORE_BT_493',(s,p,q,u)=>missiles(s,q,6,1,u));
 body('CORE_CATA_001',(s,p,q,u)=>p.xFreeDemon=u.uid);
 death('CORE_WC_701',(s,p,q)=>hits(s,crew(q),1));
 play('END_006',(s,p)=>{tempAttack(s,p,3);p.xKron=[...(p.xKron||[]),p.turns+2]});
 for(let i=2;i<=5;i++){
   const k='TIME_020t'+i;
   play(k,(s,p,q)=>summon(s,q,C(k+'t')));
   death(k+'t',(s,p,q)=>{if(i===5)gain(s,q,'TIME_020');else{draw(s,q);put(s,q,id('TIME_020t'+(i+1)))}});
 }
 play('TTN_842',(s,p)=>p.xJotun=true);
 death('TTN_861',(s,p)=>summonN(s,p,'TTN_862t4',2));
 end('TTN_866',(s,p,q,u)=>crew(q).forEach(v=>strike(s,v,u)));
 play('WW_400',(s,p)=>{
   const a=1+Math.floor(rng(s)*6),b=1+Math.floor(rng(s)*6);
   for(const n of a===b?[a,b,a]:[a,b])discoverIn(s,p,c=>c.cost===n,{title:'蛇眼 · '+n+' 费'})
 });
 play('WW_401',(s,p,q)=>{if(singletonList(p))repeated(6,()=>{
   const i=slot(s,q,unit);if(i!=null){if(card(q.hand[i]).hp<=2)publicLoss(s,q,takeFromHand(q,i),'消灭','手牌');else modifyHand(s,q,i,{hp:-2})}
 })});
 body('WW_406',(s,p,q,u,t,combo,i)=>{if(edge(p,i))copy(s,p,u)});
 play('WW_407',(s,p)=>{if(handFlag('xSpells')(s))tempAttack(s,p,3)});
 play('WW_408',(s,p)=>{
   const i=p.hand.length;drawWhere(s,p,outcast);
   if(p.hand.length>i){
     moveHandOrigin(p,i,0);
     const [k]=p.hand.splice(i,1);p.hand.unshift(k);
     for(const m of p.follow||[])if(m.slot<=i)m.slot=m.slot===i?0:m.slot+1
   }
 });
 play('YOG_402',(s,p,q,t)=>damage(s,t,p.drawTurn),'any');
 play('YOG_521',(s,p)=>{if(spellCount(p)>=5)tempAttack(s,p,4)});

 // Warrior, Warlock
 play('BE_055',(s,p)=>discoverIn(s,p,spell,{xChoice:'hammer'}));
 play('BE_557',(s,p)=>{armor(s,p,20);p.xGolem=[...(p.xGolem||[]),p.turns+2]});
 body('BE_560',(s,p,q,u)=>{if(p.armor>=10)buff(s,u,4,4)});
 twice('BE_572',(s,p)=>armor(s,p,3));
 play('CATA_EVENT_002',(s,p,q,t)=>{if(p.turnCards.some(k=>fire(card(k))))destroy(s,t)},condTarget((s,p)=>p.turnCards.some(k=>fire(card(k))),'unit'));
 body('CORE_BT_120',(s,p,q,u,t)=>{for(let i=0;i<100&&alive(t)&&alive(u);i++)strike(s,u,t)},'enemy');
 play('CORE_DRG_024',(s,p)=>grab(s,p,type('海盗')));
 body('CORE_OG_149',(s,p,q,u)=>hits(s,other(p,q,u),1));
 play('DEEP_020',(s,p)=>{if(singletonList(p))p.deepBrann=true});
 play('END_021',(s,p)=>adjust(s,p,c=>unit(c)||c.type==='weapon',{atk:2}));
 death('TIME_850 TIME_850t TIME_850t1',(s,p,q,u)=>{
   const v=pull(s,p,c=>c.code.startsWith('TIME_850'),true);if(!v)return;
   buff(s,v,5,5);if(is(u,'TIME_850t'))guard(s,v);else if(is(u,'TIME_850t1'))v.elusive=true;else attackOther(s,p,q,v)
 });
 play('TTN_468',(s,p)=>{drawWhere(s,p,spell);modifyOne(s,p,fire,{cost:-1})});
 play('TTN_469',(s,p)=>{if(p.xArmorChanged===s.turn||p.armor!==p.xStartArmor)draw(s,p,2)});
 play('TTN_811',(s,p)=>p.xOdyn=true);
 play('WW_329',(s,p)=>adjust(s,p,c=>unit(c)&&c.guard,{atk:2,hp:2}));
 body('WW_346',(s,p,q,u)=>hits(s,crew(q),u.atk));
 body('WW_349',(s,p,q,u)=>{const list=all(p,q),win=p.xDigs>=2?u:pickOne(s,list);for(const v of list)if(v!==win)destroy(s,v)});
 death('WW_367',(s,p)=>adjust(s,p,c=>unit(c)&&c.guard,{atk:1,hp:1},true));
 play('YOG_500',(s,p)=>armor(s,p,4));
 death('YOG_500',(s,p,q,u)=>{if(p.armor>=4){p.armor-=4;summon(s,p,u.id)}});
 body('YOG_501',(s,p,q,u,t)=>{if(t){transform(s,u,card(t.id));setStats(u,t.atk,t.maxHp);u.hp=t.hp}},(s,p,q)=>all(p,q).filter(v=>v.hp<v.maxHp));
 body('BE_093',(s,p,q,u)=>nearby(s,p,u).forEach(v=>{transform(s,v,card(u.id));setStats(v,u.atk,u.maxHp)}));
 play('BE_728',(s,p)=>adjust(s,p,c=>unit(c)||spell(c),c=>({cost:unit(c)?-1:1}),true));
 play('BE_EVENT_103',(s,p)=>{
   const pair=s.track=(s.track||0)+1;
   for(let n=0;n<2;n++){const i=p.hand.length;draw(s,p);if(i<p.hand.length)followCard(s,p,i,{xPair:pair})}
 });
 play('CATA_EVENT_001',(s,p)=>chooseHand(s,p,'flame'));
 const discard=(s,p,pred=()=>true)=>discardAt(s,p,slot(s,p,pred));
 play('CORE_EX1_310',(s,p)=>repeated(2,()=>discard(s,p)));
 play('CORE_EX1_319',(s,p)=>damage(s,p,3));
 play('CORE_ICC_407',(s,p,q)=>publicLoss(s,q,q.deck.pop(),'移除'));
 play('CORE_LOOT_013',(s,p)=>damage(s,p,2));
 death('CORE_LOOT_368',(s,p)=>summonN(s,p,'CS2_065',3));
 play('CORE_ULD_165',(s,p,q,t)=>{if(t){const n=t.hp;destroy(s,t);damage(s,p,n)}},'unit');
 play('CORE_WON_096',(s,p)=>discoverIn(s,p,c=>c.cost===1));
 death('CORE_YOD_026',(s,p,q,u)=>buff(s,pickOne(s,crew(p)),u.atk,0));
 twice('DEEP_030',(s,p)=>{draw(s,p);damage(s,p,2)});
 body('END_018',(s,p,q,u)=>{const i=slot(s,p,()=>true);if(i!=null)followCard(s,p,i,{xLocked:u.uid})});
 death('END_018',(s,p,q,u)=>p.follow=(p.follow||[]).filter(x=>x.kind?.xLocked!==u.uid));
 play('TTN_456',(s,p,q)=>damage(s,pickOne(s,crew(q)),2));
 for(const suffix of ['','t'])play('TTN_490'+suffix,(s,p)=>{
   if(discard(s,p,spell))repeated(2,()=>summon(s,p,suffix?modifyCard(C('TTN_960t6'),{guard:true,hp:2}):C('TTN_960t6')))
 });
 twice('WW_041',(s,p)=>{if(id('WW_044t')){p.deck.unshift(id('WW_044t'));deckArrival(s,p,1,'bottom')}});
 end('WW_042',(s,p)=>p.deck.splice(0,3).forEach(k=>{if(['WW_044t','WW_441'].includes(card(k).code))playFree(s,p,k)}));
 regUnit('WW_043',{hurt:(s,p)=>{gain(s,p,'WW_044t');if(id('WW_044t')){p.deck.unshift(id('WW_044t'));deckArrival(s,p,1,'bottom')}}});
 play('WW_091',(s,p)=>gain(s,p,'WW_044t',2));
 play('WW_437',(s,p)=>{if(p.xDigs>=2)summonN(s,p,'WW_437t',6)});
 death('WW_442',(s,p)=>expDig(s,p));
 end('YOG_517',(s,p)=>gain(s,p,'YOG_514'));
 body('END_019',(s,p,q,u)=>{if(p.hits)buff(s,u,3,3)});

 // Death Knight
 body('BE_283',(s,p,q,u)=>{const n=Math.min(4,p.corpses);spend(p,n);repeated(n,()=>hits(s,other(p,q,u),1))});
 body('BE_287',(s,p,q,u)=>{
   let n=6+p.history.reduce((sum,i)=>sum+(card(i).runes?.[0]||0),0);
   for(const v of shuffle(enemies(q),s).sort((a,b)=>a.hp-b.hp)){
     const take=Math.min(n,v.hp);n-=take;if(!take)break;v.hp-=take;buff(s,u,0,take)
   }
 });
 body('BE_298',(s,p,q,u)=>discoverIn(s,p,c=>c.runes?.some(Boolean),{xChoice:'rune',sourceUID:u.uid}));
 death('BE_749',(s,p)=>{repeated(2,()=>summon(s,p,roll(s,1)));crew(p).forEach(v=>buff(s,v,3,0))});
 const runeForms=[];
 for(let n=1;n<=19;n++){
   const k='BE_781t'+n,face=C(k);if(!face)continue;
   const counts=face.runes||[0,0,0];runeForms.push(face);
   play(k,(s,p,q,t)=>{
     if(counts[0]&&t)destroy(s,t);
     repeated(Math.max(0,counts[0]-1),()=>kill(s,q));
     drawMarked(s,p,counts[1],{cost:-3});
     if(counts[2])repeated(2,()=>summon(s,p,roll(s,3*counts[2])))
   },counts[0]?'enemy':null)
 }
 play('CORE_RLK_066',(s,p)=>{if(spend(p,1))discoverIn(s,p,c=>c.runes?.[0]>0)});
 regUnit('CORE_RLK_083',{spell:(s,p,q,u)=>hits(s,mixed(s,enemies(q),2),1,u)});
 play('CORE_RLK_505',(s,p,q)=>{const n=Math.min(5,p.corpses);if(spend(p,n))missiles(s,q,n,2)});
 play('CORE_RLK_706',(s,p)=>p.xMograine=(p.xMograine||0)+3);
 end('CORE_RLK_745',(s,p,q,u)=>{if(spend(p,4))copy(s,p,u)});
 end('RLK_061',(s,p)=>{if(openSlots(p)&&spend(p,1))summon(s,p,C('RLK_061t'))});
 twice('RLK_223',(s,p,q)=>missiles(s,q,1,2));
 play('RLK_503',(s,p)=>gainCorpses(s,p));
 death('RLK_511',(s,p)=>drawWhere(s,p,school('FROST')));
 play('RLK_708',(s,p)=>draw(s,p));
 end('RLK_720',(s,p,q,u)=>strike(s,u,cheapest(s,enemies(q))));
 play('RLK_958',(s,p,q,t)=>buff(s,t,2,0),(s,p)=>crew(p).filter(v=>belongs(v,'亡灵')));
 const boon=(s,p)=>discover(s,p,['TIME_619t3','TIME_619t4','TIME_619t5'].map(C),{xChoice:'boon',mode:'buff',title:'选择恩泽'});
 play('TIME_619',(s,p)=>{
   if(p.deaths.some(i=>card(i).code==='TIME_619t'))summonFrom(s,p,'grave',C('TIME_619t'));else drawWhere(s,p,c=>c.code==='TIME_619t');
   boon(s,p)
 });
 play('TIME_619t2',(s,p,q)=>{hits(s,enemies(q),sd(p,2));boon(s,p)});
 death('TIME_619t',(s,p)=>summon(s,p,roll(s,Math.min(10,4+2*(p.xBoons?.length||0)))));
 death('TTN_450',(s,p)=>expPlague(s,p,2));
 play('TTN_455',(s,p,q)=>{
   const i=q.deck.findIndex(k=>card(k).code.startsWith('TTN_450t'));
   if(i>=0){publicLoss(s,q,q.deck.splice(i,1)[0]);hits(s,crew(q),3)}
 });
 play('TTN_457',(s,p,q,t)=>{if(t&&spend(p,3))damage(s,t,3)},condTarget((s,p)=>p.corpses>=3));
 play('TTN_457t',(s,p,q,t)=>{gainCorpses(s,p,3);damage(s,t,3)},'any');
 play('TTN_850',(s,p,q)=>{expPlague(s,p,3,true);q.xEndless=true});
 play('WW_322',(s,p)=>{const i=p.hand.length;expDig(s,p);if(p.hand.length>i)modifyHand(s,p,i,{setCost:0})});
 death('WW_324',(s,p)=>p.xBones=[...(p.xBones||[]),p.xDigs||0]);
 body('WW_356',(s,p,q,u)=>{if(p.xDigs>=2)p.xDiscount7=u.uid});
 play('WW_358',(s,p)=>discover(s,p,pool(p,undead).map(c=>expQuick(s,p)?modifyCard(c,{cost:-2}):c.id)));
 play('END_004 BE_721 YOG_518',(s,p)=>{if(card(s.source?.id)?.code!=='YOG_518'||spellCount(p)>=5)draw(s,p,2)});
 death('END_002',(s,p)=>{if(p.weapon){p.weapon.atk+=2;if(p.side===s.active)p.atk+=2}else equipWeapon(s,p,{name:'匕首',atk:1,durability:2})});

 // Mage
 play('BE_150',(s,p)=>discoverIn(s,p,spell,{xChoice:'coil'}));
 twice('BE_256',(s,p)=>playFree(s,p,random(s,c=>spell(c)&&c.cost===3)));
 play('BE_259',(s,p)=>repeated(2,()=>{const v=summon(s,p,C('BE_254'));if(v){v.frozen=true;v.xThaw=15}}));
 play('BE_270',(s,p)=>{for(let i=0;i<2;i++){const k=card(p.deck.at(-1));draw(s,p);if(k&&!unit(k))summon(s,p,C('CS2_033'))}});
 const oldGod=c=>['BE_009','BE_013','BE_017','BE_784'].includes(c.code);
 // Both prints use the same wheel. The local card text gives no odds, so
 // keep the existing Horusath weights: 19% each, 5% for Rod of Roasting.
 function spinWheel(s,p,q,u){
   const running=()=>s.phase==='battle'&&alive(p)&&alive(q);
   if(!running()||s.spinningWheel)return;
   const roll=Math.min(6,1+Math.floor(rng(s)/.19)),result=C('DMF_004t'+roll);
   log(s,'ability',p.side,'命运之轮转到「'+result.name+'」',{id:result.id,from:u.uid});
   // Guard nested replays only. A second battlecry rolls independently.
   s.spinningWheel=true;
   try{
     if(roll===1){
       // Count before casting: the new spells also enter the match history.
       const n=Math.min(30,spellCount(p));
       const options=generatedCards(p,c=>spell(c)&&effects[c.id]?.play);
       for(let i=0;i<n&&running()&&options.length&&(s.freeDepth||0)<8;i++){
         const remaining=options.slice();
         while(remaining.length){
           const j=Math.floor(rng(s)*remaining.length);
           if(playFree(s,p,remaining.splice(j,1)[0]))break;
         }
       }
     }else if(roll===2){
       const options=generatedCards(p,spell);
       repeated(10-p.hand.length,()=>{if(give(s,p,pickOne(s,options)))followCard(s,p,p.hand.length-1,{xFree:s.turn})});
     }else if(roll===3){
       const options=generatedCards(p,unit);
       for(const owner of [p,q])repeated(openSlots(owner),()=>{
         const v=summon(s,owner,pickOne(s,options));if(owner===p)rush(v);
       });
     }else if(roll===4){
       for(const v of mixed(s,crew(q),Math.min(3,openSlots(p)))){
         q.board.splice(q.board.indexOf(v),1);p.board.push(v);
         Object.assign(v,{side:p.side,attacks:0,fresh:true,ready:!!(v.rush||v.haste)});
       }
     }else if(roll===5){
       for(const v of other(p,q,u)){buff(s,u,v.atk,v.hp);destroy(s,v)}
     }else{
       // Resolve actual Pyroblasts, including secrets and immunity. An
       // invulnerable board must not lock the live game or the AI worker.
       for(let i=0;i<50&&running();i++)if(!playFree(s,p,C('EX1_279')))break;
     }
   }finally{delete s.spinningWheel}
 }
 body('BE_EVENT_105',(s,p,q,u)=>{if(used(p,oldGod))spinWheel(s,p,q,u)});
 body('DMF_004',(s,p,q,u)=>{if(spellCount(p)>=10)spinWheel(s,p,q,u)});
 play('CORE_BOT_256',(s,p)=>summon(s,p,roll(s,p.hand.length)));
 death('CORE_DRG_107',(s,p)=>gain(s,p,'EX1_277'));
 play('CORE_EDR_001',(s,p)=>repeated(2,()=>give(s,p,random(s,c=>spell(c)&&c.jobs.includes('法师')))));
 regUnit('CORE_EX1_559',{beforeSpell:(s,p)=>gain(s,p,'CORE_CS2_029')});
 regUnit('TTN_077 CS2_033',{flags:{freezeHit:true}});
 play('TTN_095',(s,p)=>p.xElement=(p.xElement||0)+2);
 play('TTN_475',(s,p)=>draw(s,p,1+prevElements(p)));
 play('TTN_478',(s,p,q)=>hits(s,crew(q),1+differentSchools(p)));
 play('WW_426',(s,p,q)=>{expDig(s,p);missiles(s,q,p.hand.length)});
 play('WW_429',(s,p)=>{
   const i=p.hand.length,c=drawWhere(s,p,elem);if(!c||i>=p.hand.length)return;
   const half=f=>modifyCard(c,{setAtk:f(c.atk/2),setHp:Math.max(1,f(c.hp/2)),setCost:f(c.cost/2)});
   p.hand[i]=half(Math.floor);give(s,p,half(Math.ceil))
 });
 play('YOG_519',(s,p,q)=>{if(prevElements(p))missiles(s,q,7)});
 // Rogue
 death('BE_541',(s,p)=>give(s,p,pickOne(s,p.hand.filter(k=>hasDeath(card(k))&&card(k).code!=='BE_541'))));
 death('BE_703',(s,p)=>{if(!drawWhere(s,p,oldGod))give(s,p,random(s,oldGod))});
 const grub=(s,p,free)=>{const c=linked(s,'BE_720',c=>c.code.startsWith('BE_720t')&&nonClass(p,c));if(c)give(s,p,free?modifyCard(c,{setCost:0}):c)};
 play('BE_720',(s,p)=>grub(s,p,false));
 death('BE_722',(s,p)=>repeated(2,()=>grub(s,p,true)));
 const comboCard=c=>c.text.includes('连击：')||c.text.includes('快枪或连击');
 play('BE_725',(s,p)=>adjust(s,p,c=>unit(c)&&comboCard(c),{setAtk:6,setHp:6}));
 play('CORE_BOT_576',(s,p,q,t,combo)=>{if(combo)buff(s,t,4,0)},condTarget((s,p)=>p.played,'ally'));
 play('CORE_DMF_511',(s,p)=>p.xCombo=(p.xCombo||0)+2);
 play('CORE_EX1_131',(s,p,q,t,combo)=>{if(combo)summon(s,p,C('EX1_131t'))});
 play('CORE_EX1_134',(s,p,q,t,combo)=>{if(combo)damage(s,t,3)},conditionalCombo);
 play('CORE_KAR_069',(s,p)=>give(s,p,pickOne(s,generatedCards(p,c=>nonClass(p,c)))));
 death('CORE_ULD_280',(s,p,q)=>bounce(s,q,pickOne(s,crew(q))));
 play('TIME_875',(s,p,q)=>{const i=q.hand.findIndex(k=>card(k).code==='TIME_875t');if(i>=0){takeFromHand(q,i);q.hp=Math.ceil(q.hp/2)}});
 body('TIME_875t',(s,p,q,u)=>{draw(s,p);if(p.board.includes(u))p.board.splice(p.board.indexOf(u),1);put(s,p,u.id)});
 end('TTN_730 TTN_730t VAC_464t26',(s,p,q,u)=>copy(s,p,u));
 play('TTN_925',(s,p)=>discover(s,p,generatedCards(p,c=>spell(c)&&c.cost<=3&&nonClass(p,c))));
 play('WW_363',(s,p,q,t,combo)=>{if(combo||expQuick(s,p))coin(s,p)});
 regUnit('WW_364t',{afterAttack:(s,p)=>discover(s,p,generatedCards(p,c=>nonClass(p,c)).map(c=>modifyCard(c,{cost:-3})))});
 play('WW_413',(s,p,q,t)=>{if(p.xDigs>=2)destroy(s,t)},condTarget((s,p)=>p.xDigs>=2,'enemy'));
 play('WW_417',(s,p)=>{const extra=expQuick(s,p);expDig(s,p);if(extra)expDig(s,p)});
 death('WW_417',(s,p)=>expDig(s,p));
 body('YOG_527',(s,p,q,u,t)=>{if(hasOther(p,u,'机械'))damage(s,t,4)},condTarget((s,p)=>crew(p).some(v=>belongs(v,'机械'))));
 body('DEEP_012',(s,p,q,u)=>{if(p.weapon){u.xWeapon={...p.weapon};buff(s,u,p.weapon.atk,p.weapon.durability);p.atk=Math.max(0,p.atk-p.weapon.atk);p.weapon=null}});
 death('DEEP_012',(s,p,q,u)=>{if(u.xWeapon)equipWeapon(s,p,u.xWeapon)});
 body('END_032',(s,p,q,u,t,combo)=>{if(combo){p.overload+=2;u.windfury=u.immune=u.tempImmune=true}});
 for(let i=1;i<=11;i++){
   play('BE_720t'+i,(s,p,q,t,combo)=>{
     if(!combo)return;
     if(i===1)heal(s,t,2);
     if(i===2)summon(s,p,pickOne(s,remainingTotems(p)));
     if(i===3)equipWeapon(s,p,{name:'匕首',atk:1,durability:2});
     if(i===4)summon(s,p,C('CS2_101t')||2200);
     if(i===5)damage(s,q,2);
     if(i===6){armor(s,p,1);tempAttack(s,p,1)}
     if(i===7){draw(s,p);damage(s,p,2)}
     if(i===8)damage(s,t,1);
     if(i===9)armor(s,p,2);
     if(i===10)tempAttack(s,p,1);
     if(i===11)summon(s,p,C('HERO_11bpt')||2050);
   },[1,8].includes(i)?conditionalCombo:null)
 }

 // Priest, Hunter, Shaman
 end('BE_196',(s,p,q)=>{const t=pickOne(s,crew(q));if(t)strike(s,copy(s,p,t),t)});
 body('BE_790',(s,p,q,u)=>{for(let a=0;a<3;a++){const v=pull(s,p,c=>c.atk===a);if(v)buff(s,u,v.atk,v.hp)}});
 death('CORE_BAR_310',(s,p)=>healAll(s,p,8));
 body('CORE_BAR_313',(s,p,q,u)=>{if(p.xCure===s.turn)buff(s,u,3,3)});
 const reviveHighest=(s,p)=>{const highest=Math.max(...p.deaths.map(i=>card(i).cost));return summonFrom(s,p,'grave',pickOne(s,p.deaths.filter(i=>card(i).cost===highest)))};
 play('CORE_CATA_002',reviveHighest);
 play('CORE_EX1_193',(s,p,q)=>give(s,p,opponentCopy(pickOne(s,q.deck))));
 death('CORE_ICC_214 DAL_039',killEnemy);
 function killEnemy(s,p,q){kill(s,q)}
 body('CORE_RLK_814',(s,p,q,u)=>{if(holds(p,dark))buff(s,u,1,1)});
 play('DEEP_024',(s,p,q,t)=>quick(s,p,t,5),quickTarget);
 play('DEEP_024t',(s,p,q,t)=>damage(s,t,5),'any');
 body('TIME_890',(s,p,q,u)=>other(p,q,u).forEach(v=>{silence(s,v);destroy(s,v)}));
 body('TTN_441',(s,p,q,u)=>{const k=pickOne(s,p.hand.filter(i=>unit(card(i))));if(k){transform(s,u,card(originalId(k)));setStats(u,8,8)}});
 death('TTN_481',(s,p)=>{for(const k of p.xCreated||[])if(card(k).code!=='TTN_481')summon(s,p,k)});
 death('TTN_482',(s,p,q,u)=>put(s,p,modifyCard(u.id,{setAtk:u.atk+3,setHp:u.maxHp+3})));
 // A discovery explicitly labelled “来自过去” may use an installed,
 // playable older card. Keep these out of the draft and ordinary discoveries.
 const pastPool=pred=>pastCards(pred);
 play('TTN_484',(s,p)=>discover(s,p,pastPool(c=>unit(c)&&c.rarity===3&&c.jobs.includes('牧师'))));
 death('TIME_040',(s,p)=>give(s,p,pickOne(s,pastPool(c=>unit(c)&&c.cost===5))));
 death('TIME_052',(s,p)=>summon(s,p,pickOne(s,pastPool(unit))));
 regUnit('TIME_013',{spell:(s,p)=>discover(s,p,pastCards(school('NATURE'),'萨满祭司'))});
 play('TIME_861',(s,p)=>{
   const key=s.track=(s.track||0)+1;
   for(const c of mixed(s,pastPool(spell),3)){
     if(give(s,p,c))followCard(s,p,p.hand.length-1,{aToki:key})
   }
 });
 regUnit('VAC_341',{target:(s,p,q,i)=>crew(q).filter(v=>v.atk<=(card(p.hand[i])?.atk??C('VAC_341').atk))});
 body('WW_381',(s,p,q,u)=>damage(s,u,4));
 play('WW_384',(s,p,q)=>discover(s,p,(expQuick(s,p)?q:p).deck.filter(i=>spell(card(i)))));
 play('WW_392',(s,p)=>{if(singletonList(p))mixed(s,p.deck.filter(i=>unit(card(i))),4).forEach(i=>summon(s,p,modifyCard(i,{setAtk:5,setHp:5})))});
 play('WW_394',(s,p)=>p.hand.filter(i=>card(i).cost===1).forEach(i=>give(s,p,i)));
 play('YOG_300',(s,p)=>p.xConvertHeal=true);
 end('DEEP_023',(s,p)=>healAll(s,p,2));
 end('END_029',(s,p)=>grab(s,p,dark));
 body('BE_550',(s,p,q,u)=>repeated(2,()=>copy(s,p,u)));
 death('BE_550',(s,p,q)=>missiles(s,q,1,3));
 body('BE_588',(s,p,q,u)=>{
   if(!crew(p).some(v=>belongs(v,'机械')))return;
   const answers=[
     q.weapon&&C('CORE_SW_072'),
     crew(q).some(v=>v.atk>=7)&&C('CORE_EX1_005'),
     locations(q).length&&C('CORE_REV_023'),
     q.hp<=6&&C('CORE_CS2_029'),
     p.hp<14&&C('CORE_BAR_310'),
     crew(q).length>=3&&C('CORE_UNG_848'),
     crew(q).some(v=>hasRattle(v)||v.guard)&&C('CORE_SW_066'),
     ...mixed(s,cards.filter(c=>c.cost<=Math.max(p.mana,2)&&(c.guard||c.rush||c.text.includes('造成'))),3)
   ].filter(Boolean);
   discover(s,p,answers.slice(0,3))
 });
 // Store the captured deathrattles, not a reference to the adjacent body.
 // In particular, a Kraken's swallowed card and magnetic riders survive silence
 // on the original minion, save/restore and subsequent board movement.
 const rattleData=['eaten','egg','xWeapon','xSame','xSerpent','xNinth','magnets','drawDeath','plants','vines','bThread','bPlesio','aSpirit','bSpread','aDormantCopies','aMask','hat','wisdom','jarCount','aInheritance','aOuroboros','bPrison','bDragon','bKills'];
 body('BE_731',(s,p,q,u)=>{
   const inherited=nearby(s,p,u).filter(hasRattle).flatMap(v=>{
     if(is(v,'BE_731'))return v.xRattles||[];
     const saved={id:v.id};
     for(const k of rattleData)if(v[k]!=null)saved[k]=Array.isArray(v[k])?v[k].slice():v[k];
     return [saved]
   });
   u.xRattles=[...(u.xRattles||[]),...inherited].slice(0,64)
 });
 death('BE_731',(s,p,q,u)=>{
   for(const item of u.xRattles||[]){
     const saved=typeof item==='number'?{id:item}:item;
     if(!sameCard(saved.id,u.id))rattle(s,p,q,{...saved,uid:u.uid,side:p.side,atk:u.atk,hp:u.hp,maxHp:u.maxHp},true)
   }
 });
 play('BE_732',(s,p,q)=>crew(p).forEach(v=>missiles(s,q,1,v.atk,v)));
 death('BE_900',(s,p)=>{for(let n=4;n>0&&openSlots(p);){const c=random(s,c=>mech(c)&&c.cost>0&&c.cost<=n);if(!c)break;n-=c.cost;summon(s,p,c)}});
 death('CORE_AV_337',(s,p)=>summonN(s,p,'AV_337t',2));
 death('CORE_BT_201',(s,p,q,u)=>missiles(s,q,u.atk));
 const beastPrize=(s,p)=>grab(s,p,hasDeath,{cost:-2});
 play('END_015',(s,p)=>{if(kindred(p,C('END_015')))beastPrize(s,p)});
 death('END_015',beastPrize);
 const sisters=['TIME_609','TIME_609t1','TIME_609t2'];
 sisters.forEach((k,i)=>play(k,(s,p,q)=>{
   const times=1+sisters.filter(name=>name!==k&&p.history.some(a=>card(a).code===name)).length;
   if(i===0)repeated(times,()=>hits(s,enemies(q),2));
   if(i===1)repeated(times,()=>discoverIn(s,p,spell));
   if(i===2)p.deck=p.deck.map(a=>unit(card(a))?modifyCard(a,{atk:times,hp:times}):a)
 }));
 body('TTN_080',(s,p,q,u)=>{if(crew(p).some(v=>v.atk>=4))buff(s,u,2,2)});
 body('TTN_752',(s,p,q,u)=>{p.xHodir=(p.xHodir||0)+3;p.xHodirOwner=u.uid});
 death('WW_807',(s,p)=>{drawWhere(s,p,beast);adjust(s,p,unit,{atk:1,hp:1})});
 body('WW_808',(s,p,q,u)=>{if(expQuick(s,p))u.immune=u.tempImmune=true});
 death('WW_809',(s,p,q,u)=>{if(u.atk>=4)summon(s,p,u.id)});
 twice('WW_814',(s,p,q,u)=>summon(s,p,roll(s,u.atk,beast)));
 body('WW_815',(s,p,q,u)=>{if(singletonList(p)){u.immune=u.tempImmune=true;enemies(q).forEach(v=>strike(s,u,v))}});
 death('YOG_506',(s,p,q,u)=>{if(u.atk)summon(s,p,modifyCard(C('YOG_506t'),{setAtk:u.atk,setHp:u.atk}))});
 play('END_013',(s,p)=>darkDiscover(s,p,pool(p,c=>unit(c)&&c.cost===1)));
 body('BE_171',(s,p,q,u)=>{if((s.source?.followed||[]).some(x=>x.kind?.xSchools?.length>=2))copy(s,p,u)});
 play('BE_209',(s,p)=>p.xFive=true);
 play('BE_303',(s,p,q)=>{if((s.source?.followed||[]).some(x=>x.kind?.xSchools?.length>=2))hits(s,enemies(q),4)});
 play('BE_337',(s,p)=>p.xDoubleSchool=Object.fromEntries(sirenSchools.map(k=>[k,true])));
 body('BE_870',(s,p,q,u)=>discover(s,p,cards.filter(c=>spell(c)&&c.cost===u.atk),{xChoice:'free'}));
 play('CORE_CS2_042',(s,p,q,t)=>damage(s,t,4),'any');
 play('CORE_GIL_531',(s,p)=>give(s,p,random(s,c=>spell(c)&&c.jobs.includes('萨满祭司'))));
 body('TIME_209',(s,p,q,u)=>{const w=C('TIME_209t');buff(s,u,(w?.atk||3)+(p.xWarhammer||0),0);u.windfury=true;u.xHammer=true});
 death('TIME_209',(s,p)=>give(s,p,modifyCard(C('TIME_209t'),{atk:p.xWarhammer||0})));
 for(const suffix of ['','t'])regUnit('TTN_801'+suffix,{spell:(s,p,q,u,c)=>{if(c.spellSchool==='NATURE')summon(s,p,C(suffix?'TTN_801t2':'TTN_801t1'))}});
 const overloaded=c=>c.overload||c.text.includes('过载：')||c.text.startsWith('过载（');
 end('TTN_833',(s,p)=>modifyOne(s,p,overloaded,{cost:-1}));
 play('TTN_835',(s,p)=>{const n=(p.xLockedMana||0)+p.overload;refill(p,p.xLockedMana||0);p.overload=p.xLockedMana=0;draw(s,p,n)});
 play('WW_024',(s,p)=>{if(prevElements(p))summonN(s,p,'WW_024t',2)});
 play('WW_026',(s,p,q)=>hits(s,enemies(q),1+(p.xElementChain||0)));
 body('WW_327',(s,p,q,u)=>{const i=p.hand.length;drawWhere(s,p,spell);if(i<p.hand.length)followCard(s,p,i,{xWater:u.uid,at:s.turn})});
 death('YOG_523',(s,p)=>gain(s,p,'YOG_514',2));
 play('YOG_524',(s,p)=>grab(s,p,overloaded));
 end('DEEP_008',(s,p)=>{armor(s,p,2);draw(s,p)});

 // Supplementary and generated units; draft access remains controlled by the pool.
 death('AV_143',(s,p,q,u)=>{if(!u.xHonored)summon(s,p,u.id)});
 body('BAR_069',(s,p,q,u)=>damage(s,u,6));
 play('CS3_031',(s,p,q,t)=>{if(t?.side===p.side)heal(s,t,8);else damage(s,t,8)},'any');
 play('DEEP_037',(s,p)=>{if(singletonList(p))discoverIn(s,p,elem,{xChoice:'marut'})});
 play('ETC_102',(s,p)=>{if(p.weapon)p.weapon.durability++});
 end('EX1_298',(s,p,q,u)=>missiles(s,q,1,8,u));
 play('LOE_011',(s,p)=>{if(singletonLibrary(p))heal(s,p,p.maxHp)});
 play('TOT_332',(s,p)=>{
   const c=random(s,c=>unit(c)&&c.text.includes('奇闻')&&c.code!=='TOT_332');
   if(c){give(s,p,c);for(const key of c.links||[])if(!key.endsWith('tt')&&/^TIME_\d+t\d?$/.test(key)&&C(key)?.cost>0)gain(s,p,key)}
 });
 play('TSC_826',(s,p)=>{if(handFlag('xSpells')(s))drawWhere(s,p,naga)});
 body('UNG_099',(s,p,q,u)=>u.noFace=true);
 body('SCH_149',(s,p,q,u)=>{const a=all(p,q);setStats(u,Math.max(...a.map(v=>v.atk)),Math.max(...a.map(v=>v.hp)))});
 regUnit('SCH_532',{burst:(s,p,q,u)=>bubble(s,u)});
 body('SW_317',(s,p,q,u,t)=>damage(s,t,u.atk),'enemy');
 body('WON_052',(s,p,q,u)=>{if(u.atk>=5)copy(s,p,u)});
 play('ETC_376',(s,p)=>repeated(2,()=>drawWhere(s,p,c=>c.cost>=6,p.mana===0?{cost:-1}:{})));
 play('NX2_026',(s,p)=>{if(s.source?.followed?.some(x=>x.kind?.xSpells>=3))pull(s,p,c=>demon(c)&&c.code!=='NX2_026')});
 regUnit('RLK_212',{hurt:(s,p,q,u,n)=>{if(alive(u))damage(s,q,n,u)}});
 play('MAW_029',(s,p)=>{if(p.weapon){p.weapon.atk++;p.weapon.durability++;p.atk++}else drawWhere(s,p,c=>c.type==='weapon')});
 play('TID_716',(s,p,q,t)=>{damage(s,t,5);armor(s,p,8)},'any');
 play('RLK_504',(s,p)=>{const n=Math.min(10,p.corpses);if(n&&spend(p,n))summon(s,p,modifyCard(C('RLK_506t'),{setAtk:n,setHp:n}))});
 play('CATA_566',(s,p)=>chooseHand(s,p,'sculptor'));
 body('CFM_335',(s,p,q,u,t)=>damage(s,t,u.atk),'any');
 play('RLK_825',(s,p,q,t)=>damage(s,t,1+(p.xAttacks||0)),'any');
 play('TID_099',(s,p)=>discover(s,p,p.deck.slice(0,3),{mode:'buff',title:'探底',xChoice:'bottom'}));
 death('CORE_FP1_007',(s,p)=>summon(s,p,C('FP1_007t')));
 body('ETC_109',(s,p,q,u,t)=>{if(t)u.xPrevent=t.uid},'unit');
 death('GDB_331t1',(s,p)=>summonN(s,p,'GDB_331t2',2));
 death('GDB_331t2',(s,p)=>summonN(s,p,'GDB_331t3',2));
 death('GVG_110t',(s,p,q)=>missiles(s,q,1,1+Math.floor(rng(s)*4)));
 death('VAC_464t22',(s,p,q,u)=>summon(s,p,u.id));
 play('VAC_464t6',(s,p,q,t)=>repeated(6,()=>{const v=summon(s,p,C('ONY_005ta5t'));if(t)strike(s,v,t)}),'enemy');
 body('VAC_464t8',(s,p,q,u,t)=>{if(t){buff(s,u,t.atk,t.hp);destroy(s,t)}},'unit');
 play('VAC_702t4',(s,p)=>{p.hand=p.hand.map(i=>modifyCard(random(s,c=>unit(c)&&c.rarity===3),{cost:-1})||i);p.follow=[]});
 death('ETC_321',(s,p)=>summonN(s,p,'CORE_GVG_085',3));
 death('BE_802t',(s,p)=>summon(s,p,C('BE_002')));
 death('TTN_470t',(s,p)=>crew(p).forEach(v=>{if(is(v,'TTN_470t'))buff(s,v,1,1)}));
 death('VAC_533t',(s,p,q)=>pull(s,q,unit));
 death('VAC_945t',(s,p)=>{const i=slot(s,p,unit);if(i!=null)followCard(s,p,i,{xOuro:true})});
 end('HERO_11bpt WW_368t',(s,p,q,u)=>destroy(s,u));
 death('TIME_713t',(s,p,q)=>repeated(10-q.hand.length,()=>coin(s,q)));
 death('FP1_011',(s,p)=>grab(s,p,beast));
 play('UNG_920t2',(s,p)=>draw(s,p));
 end('NEW1_009',(s,p)=>crew(p).forEach(v=>heal(s,v,1)));
 death('VAC_305t',(s,p)=>armor(s,p,4));
 regUnit('VAC_410t',{flags:{alwaysImmuneAttacking:true}});
 regUnit('VAC_509t',{flags:{freezeHit:true}});
 regUnit('DEEP_002t2',{flags:{spellPower:2}});
 regUnit('CS2_052 END_031 CS3_007 CATA_EVENT_401',{flags:{spellPower:1}});
 play('CORE_AT_052 CS3_007',(s,p)=>p.overload++);
 play('CORE_EX1_250',(s,p)=>p.overload+=2);
 play('WW_326',(s,p)=>{if(!prevElements(p))p.overload+=2});
 // Choices are serialized by ID. A page turn only advances the selection,
 // never a draw, hand operation or paid action.
 const option=(s,p,k)=>{
   if(k==='ONY_018t')heal(s,p,8);
   if(k==='ONY_018t2')selectUnit(s,p,[...enemies(s.p[1-p.side]),...enemies(p)],{xChoice:'sun',title:'造成4点伤害'});
   if(k==='CFM_308a')armor(s,p,10);
   if(k==='CFM_308b')refill(p,p.maxMana);
   if(k==='DEEP_027a')repeated(2,()=>discard(s,p));
   if(k==='DEEP_027b'){p.maxMana=Math.max(0,p.maxMana-1);p.mana=Math.min(p.mana,p.maxMana)}
   if(k==='TTN_940b')p.hand.slice().forEach(i=>give(s,p,i));
   if(k==='TIME_211a'||k==='TIME_211b'){
     const good=k==='TIME_211a'?'TIME_211t2':'TIME_211t1',bad=k==='TIME_211a'?'TIME_211t1':'TIME_211t2';
     const keep=id(good+'t');
     for(const v of locations(p)){
       if(is(v,good))v.id=keep;
       if(is(v,bad))v.hp=0
     }
     for(let i=p.hand.length-1;i>=0;i--)if(card(p.hand[i]).code===bad)takeFromHand(p,i);
     p.deck=p.deck.filter(i=>card(i).code!==bad);
     for(const list of [p.hand,p.deck])list.forEach((i,j)=>{if(card(i).code===good)list[j]=keep})
   }
 };
 play('TTN_751',(s,p)=>{if(p.xForged)discover(s,p,['TTN_060t','TTN_060t1','TTN_060t2'].map(C),{xChoice:'base',mode:'buff',title:'选择武器'})});
 const craft=(s,p,base,a,b)=>{
   const n=['TTN_060t','TTN_060t1','TTN_060t2'].indexOf(base),k=id(base);if(n<0||!k)return;
   const attrs={setAtk:[2,3,5][n],setHp:[2,4,6][n],poison:a===3,lifesteal:a===4,windfury:a===5};
   if(give(s,p,modifyCard(k,attrs)))followCard(s,p,p.hand.length-1,{xWeapon:{n,a,b}})
 };
 hooks.choose.push((s,p,ch,c)=>{
   if(ch.xHand){
     const i=ch.offset+ch.selected;
     if(c.id===2586){chooseHand(s,p,ch.xHand,i>=p.hand.length?0:i);return true}
     switch(ch.xHand){
       case 'mother':p.hand.forEach((k,j)=>{const n=5-Math.abs(i-j);if(n>0)modifyHand(s,p,j,{cost:-n})});break;
       case 'worm':if(p.hand[i])put(s,p,modifyCard(takeFromHand(p,i),{cost:-1}),1,'hand');break;
       case 'flame':followCard(s,p,i,{xFlame:p.turns+3});break;
       case 'sculptor':followCard(s,p,i,{xSculpt:true});break
     }
     return true
   }
   const q=s.p[1-p.side],k=c.code,u=entity(s,ch.sourceUID);
   switch(ch.xChoice){
     case 'lesson':
       if(sameCard(p.hand[ch.slot],ch.pupil))modifyHand(s,p,ch.slot,{payload:originalId(c)});
       return true;
     case 'fork':
       option(s,p,k);
       if(k==='TTN_940a')crew(p).filter(v=>v!==u).forEach(v=>copy(s,p,v));
       if(k==='END_010a'||k==='END_010b')other(p,q,u).forEach(v=>{if(k==='END_010a'){v.atk=1;v.tempAtk=0}else v.hp=v.maxHp=1});
       return true;
     case 'ivory':heal(s,p,c.cost);give(s,p,c);return true;
     case 'sun':damage(s,entity(s,ch.uid),4,{side:p.side});return true;
     case 'rune':
       give(s,p,c);
       if(alive(u)){if(c.runes[0])u.lifesteal=true;if(c.runes[1])u.reborn=true;if(c.runes[2])rush(u)}
       return true;
     case 'boon':{
       const flag={'TIME_619t3':'guard','TIME_619t4':'lifesteal','TIME_619t5':'rush'}[k];
       if(flag){
         p.xBoons=[...(p.xBoons||[]),flag];
         for(const v of crew(p))if(is(v,'TIME_619t')){v[flag]=true;if(flag==='rush')ready(v)}
         adjust(s,p,c=>c.code==='TIME_619t',{[flag]:true},true)
       }
       return true
     }
     case 'coil':p.deck.push(modifyCard(c,{cost:-2}));deckArrival(s,p,1,'top','choice');return true;
     case 'marut':summon(s,p,c);ch.ids.filter(i=>i!==c.id).forEach(i=>give(s,p,i));return true;
     case 'free':if(give(s,p,c))followCard(s,p,p.hand.length-1,{xFree:s.turn});return true;
     case 'bottom':{
       const i=ch.selected;
       if(p.deck[i]!==c.id)return true;
       p.deck.splice(i,1);
       if(unit(c)&&c.cost===1&&openSlots(p))summonFrom(s,p,'deck',c);
       else{p.deck.push(c.id);deckArrival(s,p,1,'top','choice')}
       return true
     }
     case 'hammer':if(give(s,p,modifyCard(C('BE_055t'),{setCost:c.cost,setAtk:3,setHp:3})))followCard(s,p,p.hand.length-1,{xCast:c.id});return true;
     case 'base':discover(s,p,[3,4,5,6,9].map(n=>C('TTN_060t'+n)),{xChoice:'part',base:k,mode:'buff',title:'选择属性'});return true;
     case 'part':{
       const extra=k=>C('TTN_060t'+k+(ch.base==='TTN_060t'?'':ch.base==='TTN_060t1'?'t':'t1'));
       discover(s,p,[7,8,10,12,13].map(extra),{xChoice:'ability',base:ch.base,part:Number(k.slice(8)),mode:'buff',title:'选择能力'});return true
     }
     case 'ability':craft(s,p,ch.base,ch.part,parseInt(k.slice(8),10));return true
   }
 });
 for(const k of ['TTN_060t','TTN_060t1','TTN_060t2']){
   play(k,(s,p,q,t)=>{
     const w=p.weapon;if(!w)return;
     w.xWeapon=s.source?.followed?.find(x=>x.kind?.xWeapon)?.kind.xWeapon;
     if(w.xWeapon?.b===12)damage(s,t||pickOne(s,enemies(q)),[2,4,6][w.xWeapon.n])
   },condTarget((s,p,q,i)=>p.follow?.some(m=>m.slot===i&&m.kind?.xWeapon?.b===12)));
   death(k,(s,p,q,w)=>{if(w.xWeapon?.b===7)hits(s,enemies(q),[1,2,4][w.xWeapon.n])})
 }
 play('BE_055t',(s,p)=>{if(p.weapon)p.weapon.xCast=s.source?.followed?.find(x=>x.kind?.xCast)?.kind.xCast});
 hooks.weaponAttack.push((s,p,q,w,t)=>{
   if(w.xCast)playFree(s,p,w.xCast);
   const m=w.xWeapon;if(!m)return;
   if(m.b===8)armor(s,p,[2,4,8][m.n]);
   if(m.b===10)summon(s,p,roll(s,[2,4,8][m.n]));
   if(m.b===13)draw(s,p,1+m.n)
 });

 // Price adjustments must be side-effect free: drag preview and AI may call
 // this repeatedly before a card is committed.
 hooks.cost.push((s,p,c,n,i)=>{
   if(p.xDiscount7)n-=7;
   if(spell(c)){
     n+=(p.xTax||0)-(p.xNextSpell||0);
     for(const hero of s.p)for(const v of hero.board)if(alive(v)){
       if(is(v,'BE_729'))n++;
       if(hero!==p)continue;
       if(is(v,'WW_091')&&c.spellSchool==='FEL')n-=2;
       if(is(v,'TIME_852')&&c.spellSchool==='ARCANE'&&hasOther(p,v,'龙'))n-=2;
       if(is(v,'DEEP_002t'))n--;
     }
   }
   if(mech(c))n-=p.xMech||0;
   if(demon(c)){if(p.xFreeDemon)return 0;n-=p.xDemon||0}
   if(elem(c))n-=p.xElement||0;
   if(comboCard(c))n-=p.xCombo||0;
   switch(c.code){
     case 'BE_733':n-=crew(s.p[1-p.side]).length;break;
     case 'END_033':if(p.hand.some((x,j)=>i!==j&&dragon(card(x))))n-=3;break;
     case 'WW_025':n-=p.xElementChain||0;break;
     case 'WW_825':n-=p.xDragons||0;break;
     case 'TTN_462':n-=p.xPain||0;break;
     case 'TTN_459':n-=p.xPlagues||0;break;
     case 'END_004':for(const a of s.p)if(a.xDeadTurn===s.turn)n-=a.xDead;break;
     case 'BE_721':n-=2*p.turnCards.filter(k=>comboCard(card(k))).length;break;
     case 'TIME_890':if(p.board.some(v=>is(v,'TIME_890t2')))n=0;break;
     case 'WW_387':n-=p.xOneDrops||0;break;
     case 'END_030':n-=p.xOverdraw||0;break;
     case 'DMF_226':if(p.atk>=6)n=1;break
   }
   if(n>1&&has(p,'WW_430')&&!isStarting(p,c))n=Math.max(1,n-4);
   for(const x of p.follow||[])if(x.slot===i&&x.kind){
     if(x.kind.xLocked)return 1000;
     if(x.kind.xFree===s.turn)return 0;
     if(x.kind.xFee)n-=x.kind.xFee
   }
   return n
 });
 hooks.skill.push((s,p)=>{
   delete p.xSkillTax;
   for(const v of crew(p))if(is(v,'END_008'))refill(p,2)
 });
 hooks.armor.push((s,p,q,n)=>{
   p.xArmorChanged=s.turn;
   if(p.xOdyn)tempAttack(s,p,n);
   for(const v of crew(p))if(is(v,'BE_600'))draw(s,p)
 });
 hooks.damage.push((s,u,n,actor)=>{
   if(u.uid>=2){
     if(is(u,'AV_143')&&u.hp===0&&s.active===actor?.side)u.xHonored=true;
     for(const p of s.p)for(const v of p.board)if(alive(v)&&is(v,'CORE_EX1_604'))buff(s,v,1,0)
   }else{
     if(s.active===u.side)u.xPain=(u.xPain||0)+n;
     if(u.xStartArmor!==u.armor)u.xArmorChanged=s.turn
   }
   if(is(actor,'TTN_466'))armor(s,s.p[actor.side],n)
 });
 hooks.shieldLost.push((s,p,q,u)=>{
   if(u.uid>=2)for(const v of crew(p))if(is(v,'CORE_SW_047'))modifyOne(s,p,unit,{atk:5,hp:5})
 });
 hooks.gain.push((s,p,q,c,i)=>{
   if(c.code==='BE_327')followCard(s,p,i,{xTranslate:p.turns+2});
   if(s.xPanda||!has(p,'BE_997'))return;
   s.xPanda=true;
   try{for(const v of crew(p))if(is(v,'BE_997')){grab(s,p,spell);grab(s,q,spell)}}
   finally{delete s.xPanda}
 });
 hooks.draw.push((s,p,q,c,i)=>{
   if(c.code==='TTN_715')grab(s,p,dragon);
   if(spell(c)){
     if(p.xEchoSpell){const n=p.xEchoSpell;delete p.xEchoSpell;repeated(n,()=>give(s,p,c))}
     const holyAt=p.xHoly?.indexOf(c.id)??-1;
     if(holyAt>=0&&p.hand[i]===c.id){p.xHoly.splice(holyAt,1);takeFromHand(p,i);playFree(s,p,c);draw(s,p)}
     if(p.xJotun&&p.xJotunTurn!==s.turn){p.xJotunTurn=s.turn;playFree(s,p,c,true)}
   }
   for(const v of p.board.slice()){
     if(is(v,'TTN_840')&&v.dormant){v.xDraws=(v.xDraws||0)+1;if(v.xDraws>=4)awaken(s,v)}
     if(!alive(v))continue;
     if(is(v,'TTN_843'))summon(s,p,C('TTN_843t1'));
     if(is(v,'TTN_731')&&p.drawTurn===2)destroy(s,v)
   }
 });
 const hasPart=(u,k)=>is(u,k)||!!u.magnets?.some(i=>card(i).code===k);
 hooks.beforeAttack.push((s,p,q,u,t)=>{
   if(is(t,'TTN_711'))draw(s,q);
   if(is(u,'WW_420')){if(rng(s)<.5)bubble(s,u);else u.lifesteal=true}
   if(hasPart(u,'TTN_921'))coin(s,p);
   if(is(u,'TTN_727'))repeated(2,()=>strike(s,summon(s,p,C('TTN_727t')),t));
   if(u===p){
     if(p.weapon?.xWeapon?.a===9)u.attackImmune=true;
     if(t.uid>=2&&has(p,'RLK_827'))t.hp=t.maxHp=1
   }
 });
 hooks.attack.push((s,p,q,u,t)=>{
   if(t.uid>=2&&(is(u,'CORE_SCH_605')||hasPart(u,'TTN_471')||u===p&&p.weapon?.xWeapon?.a===6))
     hits(s,nearby(s,q,t),u.atk,u);
   if(is(t,'CORE_BT_510'))hits(s,enemies(p),1,t);
   if(hasPart(u,'TTN_852'))modifyOne(s,p,unit,{atk:1,hp:1});
   if(is(u,'TTN_812'))gain(s,p,'TTN_812t');
   if(t.uid>=2&&!alive(t)){
     if(is(u,'TTN_733'))heal(s,u,u.maxHp);
     if(is(u,'BT_487')&&alive(u)){u.attacks=0;u.ready=true}
   }
   if(is(u,'VAC_464t27')&&t.uid>=2&&alive(u))transform(s,u,C('VAC_464t27t'));
   if(u===p){
     p.xAttacks=(p.xAttacks||0)+1;
     for(const v of crew(p)){
       if(is(v,'CORE_GIL_534'))buff(s,v,1,1);
       if(is(v,'CORE_BT_351'))buff(s,v,1,0);
       if(is(v,'CORE_NX2_028')){armor(s,p,4);draw(s,p)}
     }
   }else for(const v of [u,...nearby(s,p,u)])if(is(v,'CORE_CATA_004'))gain(s,p,'CORE_EX1_238')
 });
 hooks.death.push((s,p,q,u)=>{
   if(p.xDeadTurn!==s.turn){p.xDeadTurn=s.turn;p.xDead=0}
   p.xDead++;
   for(const v of [p,q])if(holds(v,c=>c.code==='LOOT_149'))adjust(s,v,c=>c.code==='LOOT_149',{cost:-1});
   if(undead(card(u.id)))for(const v of crew(p))if(is(v,'CORE_RLK_121'))draw(s,p);
   if(card(u.id).text.includes('不会留下残骸'))p.corpses=Math.max(0,p.corpses-1)
 });
 hooks.summon.push((s,p,q,u)=>{
   const c=card(u.id);
   if(is(u,'TTN_900t')){const n=(p.xEarth||0)*2;p.xEarth=n/2+1;buff(s,u,n,n)}
   if(is(u,'TIME_619t'))for(const k of p.xBoons||[]){u[k]=true;if(k==='rush')ready(u)}
   if(is(u,'TTN_923'))u.stealth=u.temporaryStealth=true;
   if(is(u,'TTN_931')||is(u,'EX1_298'))u.cantAttack=true;
   if(is(u,'CORE_CATA_001')){p.xBoundImmune=true;p.immune=true}
   if(is(u,'TTN_401')){
     p.xBots=(p.xBots||0)+1;
     for(const v of crew(p))if(is(v,'TTN_401')){const a=v===u?p.xBots-1:1;buff(s,v,a,a)}
   }
   if(is(u,'VAC_464t11')){const n=spellCount(p);buff(s,u,n,n)}
   if(dragon(c))p.xDragons=(p.xDragons||0)+1;
   if(elem(c)&&p.xFive)setStats(u,5,5);
   if(u.rush&&p.xQuickRush)u.haste=true;
   if(c.code.startsWith('TSC_638'))for(const v of crew(p))if(v!==u&&!v.silenced&&card(v.id).code.startsWith('TSC_638'))buff(s,v,1,0)
 });
 hooks.afterSummon.push((s,p,q,u)=>{
   for(const v of crew(p)){
     if(v===u)continue;
     if(is(v,'TTN_479')&&belongs(u,'元素'))buff(s,u,1,1);
     if(is(v,'TTN_078')&&u.atk>v.atk)crew(p).forEach(t=>buff(s,t,1,0))
   }
   if(!s.xKhadgar&&has(p,'DAL_575')&&s.active===p.side&&u.playedTurn==null&&s.source){
     s.xKhadgar=true;try{summon(s,p,u.id)}finally{delete s.xKhadgar}
   }
 });
 // Per-hand history is attached to the slot, never the static card.
 const mark=(s,p,i,key,val)=>{
   const m=p.follow?.find(x=>x.slot===i&&x.kind?.[key]!=null);
   if(m)m.kind[key]=val(m.kind[key]);else followCard(s,p,i,{[key]:val()})
 };
 function runeShift(c,face){
   const arr=c.code==='BE_781'?[0,0,0]:(c.runes||[]).slice();
   for(let i=0;i<3;i++)arr[i]+=Math.min(3-arr.reduce((a,b)=>a+b,0),face.runes?.[i]||0);
   const result=runeForms.find(v=>v.runes?.every((n,i)=>n===arr[i]));
   return result?modifyCard(result,{setAtk:c.atk,setHp:c.hp,cost:c.costDelta||0}):c.id
 }
 hooks.play.push((s,p,q,c,u,price,t,index,history,casts)=>{
   if(price===1)p.xOneDrops=(p.xOneDrops||0)+1;
   if(p.xDiscount7&&p.xDiscount7!==u?.uid)delete p.xDiscount7;
   if(spell(c)){delete p.xNextSpell;if(p.xDoubleSchool)delete p.xDoubleSchool[c.spellSchool]}
   if(mech(c)&&c.code!=='TTN_723')delete p.xMech;
   if(demon(c)){if(c.code!=='CORE_BT_416')delete p.xDemon;if(u?.uid!==p.xFreeDemon)delete p.xFreeDemon}
   if(elem(c)&&c.code!=='TTN_095')delete p.xElement;
   if(comboCard(c))delete p.xCombo;
   if(u){
     if(!isStarting(p,c))p.xCreated=[...(p.xCreated||[]),u.id];
     if(p.xHodir&&u.uid!==p.xHodirOwner){p.xHodir--;setStats(u,8,8)}
     if(p.xMoreDeaths&&p.xMoreDeaths!==u.uid&&hasDeath(c))summon(s,p,u.id);
     for(const v of crew(q))if(is(v,'WW_300'))strike(s,v,u)
   }
   for(const v of crew(p)){
     if(v===u)continue;
     if(is(v,'BE_008')&&c.jobs.includes('中立'))p.xNextSpell=(p.xNextSpell||0)+1;
     if(is(v,'BE_255')&&unit(c))buff(s,v,0,1);
     if(is(v,'BE_701')&&unit(c))draw(s,p);
     if(is(v,'BE_723')&&comboCard(c))missiles(s,q,1,3,v);
     if(is(v,'CORE_WC_042')&&elem(c))buff(s,v,1,0);
     if(is(v,'TTN_920')&&mech(c))give(s,p,linked(s,'TTN_920',spell));
     if(is(v,'END_026')&&spell(c)&&t?.uid>=2)draw(s,p);
     if(is(v,'VAC_464t11')&&spell(c))buff(s,v,1,1);
     if(is(v,'AV_601')&&hasDeath(c)){transform(s,v,card(u?.id??c.id));setStats(v,2,2);rush(v)}
     if(is(v,'WW_402')&&(v.xToggle?spell(c):naga(c))){
       v.xToggle=!v.xToggle;missiles(s,q,1,2,v);drawWhere(s,p,v.xToggle?spell:naga)
     }
     if(v.xThaw&&spell(c)){v.xThaw=Math.max(0,v.xThaw-price);if(!v.xThaw)v.frozen=false}
   }
   for(const m of history||[]){
     const f=m.kind||{};
     if(f.xFlint===s.turn)flint(s,p);
     if(f.xPair){const peer=p.follow?.find(x=>x.kind?.xPair===f.xPair);if(peer)discardAt(s,p,peer.slot)}
     if(f.xWater&&f.at===s.turn){const v=entity(s,f.xWater);buff(s,v,1,2);guard(s,v)}
     if(f.xMirage&&give(s,p,c))followCard(s,p,p.hand.length-1,{xMirage:true});
     if(f.xOuro&&u)u.xSerpent=true
   }
   p.hand.forEach((k,i)=>{
     const h=card(k);
     if(!h)return;
     if(h.code==='WW_364'&&nonClass(p,c))p.hand[i]=modifyCard(C('WW_364t'),{setAtk:h.atk,setHp:h.hp,cost:h.costDelta||0});
     if(h.code.startsWith('BE_781')&&c.runes?.some(Boolean))p.hand[i]=runeShift(h,c);
     if(spell(c)){
       if(h.code==='DEEP_004')modifyHand(s,p,i,{cost:-Math.max(1,casts)});
       if(['NX2_026','TSC_826','WW_407'].includes(h.code))mark(s,p,i,'xSpells',(n=0)=>n+Math.max(1,casts));
       if(c.spellSchool&&['BE_171','BE_303'].includes(h.code))mark(s,p,i,'xSchools',(a=[])=>[...new Set([...a,c.spellSchool])])
     }
   })
 });
 hooks.rattle.push((s,p,q,u)=>{if(u.xSerpent)summon(s,p,C('VAC_945t'))});

 // Corrupted prints are non-collectible upgrades. Restrict them to the
 // original Darkmoon Faire set and its mini-set, not the Dream tokens.
 const corruptedPrints=library.filter(c=>/^(DMF|YOP)_/.test(c.code)&&c.text?.startsWith('已腐蚀')&&c.parents?.length);
 play('BE_EVENT_104',(s,p)=>{
   if(card(s.source.playedId)?.handActive)discover(s,p,corruptedPrints.filter(c=>c.playable),{title:'发现一张已腐蚀的牌'})
 });
 regUnit('CORE_EDR_004_2026',effects[id('CORE_EDR_004')]);
 regUnit('TIME_038t1 TIME_038t2 TIME_038t3',effects[id('TIME_038')]);
 for(const k of ['TOY_652','TOY_513','TOY_307'])regUnit(k+'t',effects[id(k)]);
 for(const k of ['TSC_052','TIME_704']){
   const pupil=id(k+'t');
   regUnit(k+'t',{flags:{payloadKind:'student'},play:effects[2717].play});
   play(k,(s,p)=>{
     if(!give(s,p,pupil))return;
     const poolOfSpells=k==='TSC_052'?pool(p,c=>spell(c)&&c.cost<=3&&!c.quest)
       :pastCards(c=>spell(c)&&c.cost>=7,'德鲁伊');
     discover(s,p,poolOfSpells,{xChoice:'lesson',slot:p.hand.length-1,pupil,title:'教给小学生一项法术'})
   })
 }
 for(const k of C('VAC_449')?.links||[]){
   const text=C(k)?.text.replace('消灭2个','消灭两个');
   const payload=sirenNames.reduce((bits,phrase,i)=>text?.includes(phrase)?bits|(1<<i):bits,0);
   const playedId=modifyCard(C('VAC_449'),{payload});
   body(k,(s,p,q,u,t,combo)=>{
     const previous=s.source;
     s.source={...previous,playedId};
     try{effects[id('VAC_449')].play(s,p,q,t,combo,u)}finally{s.source=previous}
   })
 }
 // Alternate translated texts for the same minion.
 body('BE_327',(s,p,q,u,t,combo,i)=>{
   const interpretation=linked(s,'BE_327');
   effects[interpretation?.id]?.play?.(s,p,q,t,combo,u,i)
 });
 play('BE_327t',(s,p)=>repeated(2,()=>summon(s,p,roll(s,2,hasDeath))));
 play('BE_327t1',(s,p)=>p.xNextSpell=(p.xNextSpell||0)+4);
 body('BE_327t2',(s,p,q,u)=>repeated(6,()=>damage(s,pickOne(s,other(p,q,u)),1)));
 body('BE_327t3',(s,p,q,u)=>{const v=pickOne(s,nearby(s,p,u));if(v)buff(s,u,v.atk,v.hp)});
 function evenHand(s,p){
   const q=s.p[1-p.side];
   for(let i=0;i<p.hand.length;i++){
     const c=card(p.hand[i]);
     if(c.code==='BE_327'&&!p.follow?.some(x=>x.slot===i&&x.kind?.xTranslate!=null))followCard(s,p,i,{xTranslate:p.turns+2});
     if(c.code==='TTN_741'&&!p.follow?.some(x=>x.slot===i&&x.kind?.xDisguise))followCard(s,p,i,{xDisguise:true});
   }
   for(const m of p.follow||[]){
     const f=m.kind,i=m.slot;
     if(!f||!p.hand[i])continue;
     if(f.xDisguise){const k=pickOne(s,q.deck);if(k&&m.id!==k)p.hand[i]=m.id=k}
     if(p.side!==s.active)continue;
     if(f.xMirage){const k=pickOne(s,p.deck.filter(k=>unit(card(k))));if(k)p.hand[i]=m.id=k}
     if(f.xTranslate!=null&&p.turns>=f.xTranslate){
       const face=linked(s,'BE_327');if(face){p.hand[i]=m.id=face.id;delete f.xTranslate}
     }
     if(f.xSculpt)modifyHand(s,p,i,{cost:-1});
     if(f.xFlame&&p.turns>=f.xFlame){discardAt(s,p,i);summon(s,p,C('CATA_EVENT_001'))}
   }
 }
 function storyOpen(s){
   const swaps=[];
   for(const p of s.p){
     for(const list of [p.hand,p.deck]){
       for(let i=list.length-1;i>=0;i--){
         const c=card(list[i]);
         if(!['TIME_020','TIME_875t'].includes(c.code))continue;
         swaps.push([p,list===p.hand,c]);
         if(list===p.hand)takeFromHand(p,i);else list.splice(i,1)
       }
     }
   }
   for(const [p,held,c] of swaps){
     startSignal(p,c.code);
     if(held)draw(s,p);
     if(c.code==='TIME_020')gain(s,p,'TIME_020t2');
     else put(s,s.p[1-p.side],c.id)
   }
 }
 hooks.start.push((s,p,q)=>{
   if(s.turn===1)storyOpen(s);
   p.xStartArmor=p.armor;p.xOverPrev=0;
   p.xElementChain=prevElements(p)?(p.xElementChain||0)+1:0;
   evenHand(s,p);evenHand(s,q);
   if(p.xKron){p.xKron=p.xKron.filter(t=>t>=p.turns);if(p.xKron.length)tempAttack(s,p,3*p.xKron.length)}
   if(p.xGolem){
     p.xGolem=p.xGolem.filter(at=>{
       if(at>p.turns)return true;
       if(p.armor){const n=p.armor;p.armor=0;summon(s,p,modifyCard(C('BE_561t'),{setAtk:n,setHp:n,guard:true}))}
       return false
     })
   }
   if(p.xFuture){
     p.xFuture=p.xFuture.filter(m=>{
       if(m.at>p.turns)return true;
       for(const k of m.ids)give(s,p,k);return false
     })
   }
   for(const v of all(p,q))if(is(v,'BE_999'))attackOther(s,s.p[v.side],s.p[1-v.side],v);
   for(const v of p.board)if(v.xNest)discover(s,p,pool(p,dragon).map(c=>modifyCard(c,{cost:-4})));
   if(holds(p,c=>c.code==='WORK_024t'))adjust(s,p,c=>c.code==='WORK_024t',{atk:1,hp:1})
 });
 hooks.end.push((s,p,q)=>{
   for(const u of crew(p))for(const i of u.magnets||[])if(card(i)?.code==='TTN_730t')copy(s,p,u);
   if(p.xMograine)damage(s,q,p.xMograine,{side:p.side,id:id('CORE_RLK_706')});
   for(const k of ['xTax','xNextSpell','xCombo','xDiscount7','xFreeDemon'])delete p[k];
   if(p.follow)p.follow=p.follow.filter(x=>!x.kind?.xFee&&x.kind?.xFree!==s.turn&&x.kind?.xFlint!==s.turn)
 });
 // Recompute only the aura delta. Repeated settlement or simulation cannot
 // accumulate extra stats. A silenced base can still receive another unit's aura.
 function sync(s,p,q){
   const own=crew(p),enemy=crew(q),left=own[0],right=own.at(-1);
   const leokk=own.filter(v=>is(v,'NEW1_033')).length;
   const rabbit=own.some(v=>is(v,'WW_435')),raviz=own.some(v=>is(v,'BE_230'));
   if(has(p,'CORE_CATA_001'))p.immune=p.xBoundImmune=true;
   else if(p.xBoundImmune&&!has(p,'CORE_CATA_001')){if(!p.tempImmune)p.immune=false;delete p.xBoundImmune}
   const increased=p.overload-(p.xOverPrev||0);
   if(increased>0)p.xOverdraw=(p.xOverdraw||0)+increased;
   p.xOverPrev=p.overload;
   for(const v of own){
     if(v.xThaw)v.frozen=true;
     if(v.rush&&v.fresh&&!v.attacks&&v.magnets?.some(i=>card(i)?.rush))v.ready=true;
     const cloaks=(v.magnets||[]).filter(i=>card(i)?.code==='TTN_923').length;
     if(cloaks>(v.xCloaks||0)){v.xCloaks=cloaks;v.temporaryStealth=v.stealth=true}
     if(hasPart(v,'TTN_077'))v.freezeHit=true;
     if(is(v,'TTN_071'))v.spellPower=1+differentSchools(p);
     if(is(v,'END_022'))v.spellPower=v.hp<v.maxHp?2:0;
     const aura=(is(v,'CORE_UNG_928')&&p.side!==s.active?2:0)+(is(v,'TTN_713')&&p.side===s.active?4:0)
       +(is(v,'TTN_844')?p.drawTurn:0)+(is(v,'CORE_EX1_414')&&v.hp<v.maxHp?6:0)+(is(v,'CORE_OG_218')&&v.hp<v.maxHp?3:0)
       +leokk-Number(is(v,'NEW1_033'));
     const delta=aura-(v.xBonus||0);
     if(delta){v.atk=Math.max(0,v.atk+delta);v.xBonus=aura}
     const grantRush=rabbit&&belongs(v,'野兽')||raviz&&v===left;
     if(grantRush&&!v.rush){v.xRush=true;rush(v)}
     if(!grantRush&&v.xRush){delete v.xRush;v.rush=false;if(v.fresh&&!v.haste)v.ready=false}
     if(raviz&&v===right&&!v.attackImmune)v.attackImmune=v.xImmuneEdge=true;
     if(v.xImmuneEdge&&(!raviz||v!==right)){v.attackImmune=false;delete v.xImmuneEdge}
     if(v.rush&&p.xQuickRush&&!v.haste){v.haste=true;ready(v)}
     const stopped=own.some(t=>t.xPrevent===v.uid)||enemy.some(t=>t.xPrevent===v.uid);
     if(stopped&&!v.cantAttack)v.cantAttack=v.xStopped=true;
     if(!stopped&&v.xStopped){v.cantAttack=false;delete v.xStopped}
   }
   if(p.hand.length<3&&own.some(v=>is(v,'WW_333'))){
     const candidates=pool(p,type('鱼人'));if(candidates.length)repeated(3-p.hand.length,()=>give(s,p,pickOne(s,candidates)))
   }
   const n=p.xDigs||0,added=n-(p.xCountedDigs||0);
   if(added>0){
     p.xCountedDigs=n;
     for(const v of p.board)if(is(v,'WW_375')&&v.dormant){v.wakeTurns-=added*2;if(v.wakeTurns<=0)awaken(s,v)}
     if(p.xBones)p.xBones=p.xBones.filter(at=>{if(at>=n)return true;summon(s,p,C('WW_324'));return false})
   }
 }
 hooks.step.push(s=>{for(const p of s.p)sync(s,p,s.p[1-p.side])});
 hooks.death.push((s,p,q,u)=>{if(['NEW1_033','BE_230','CORE_CATA_001','WW_435','ETC_109'].includes(card(u.id).code)){sync(s,p,q);sync(s,q,p)}});
}

// Own-deck discoveries share Tracking's deferred choice queue. Filter when
// each choice opens so a repeated battlecry cannot offer cards already drawn.
const rafaamCard=c=>/^TIME_005(t[1-9])?$/.test(c?.code);
function selfTutorPool(ids,kind){
 if(kind==='rafaam')return ids.filter(id=>rafaamCard(card(id)));
 if(kind==='class')return ids.filter(id=>card(id)?.jobs.some(job=>job!=='中立'));
 if(kind==='spell'||kind==='cast')return ids.filter(id=>card(id)?.type==='spell');
 return ids;
}
{
 const tutor=(s,p,kind)=>discover(s,p,p.deck,{mode:'toyBox',selfTutor:kind});
 const register=(keys,play)=>{for(const code of keys.split(' '))if(byCode(code))reg(code,{play})};
 register('DMF_516',(s,p)=>tutor(s,p,'all'));
 register('REV_948 CORE_REV_948',(s,p)=>tutor(s,p,'class'));
 register('REV_901 CORE_REV_901',(s,p)=>{if(locations(p).length)tutor(s,p,'copy')});
 register('ETC_359',(s,p)=>{if(p.overload>0||p.xLockedMana>0)tutor(s,p,'spell')});
 register('WC_803',(s,p)=>{if(p.tutorHealTurn===s.turn)tutor(s,p,'spell')});
 register('ULD_236',(s,p)=>tutor(s,p,'cast'));
 if(byCode('SW_045'))reg('SW_045',{});
 hooks.choose.unshift((s,p,ch,c)=>{
   const kind=ch.selfTutor;
   if(!kind)return;
   if(kind==='copy'){give(s,p,c);return true}
   if(kind==='cast'){
     const i=p.deck.lastIndexOf(c.id);
     if(i>=0)playFree(s,p,p.deck.splice(i,1)[0]);
     return true;
   }
   // Snapshot actual prints, including discounts and foil variants. Draw
   // triggers may shuffle fresh copies into the deck as we resolve.
   const copies=kind==='class'||kind==='all'
     ?p.deck.filter(id=>card(id)?.name===c.name).reverse():[c.id];
   for(const id of copies){
     const i=p.deck.lastIndexOf(id);
     if(i>=0)take(s,p,p.deck.splice(i,1)[0]);
   }
   if(kind==='trade')finishTrade(s,p,ch.tradeId,ch.tradeCode);
   return true;
 });
}
