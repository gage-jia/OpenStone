// 37.2.2. Resolve every effect on the actual board. All delayed triggers,
// pending choices and per-card conditions are serializable for AI and saves.
{
 const act=(id,fn,target=null,extra={})=>reg(id,{play:fn,target,...extra});
 const rep=(n,f)=>{for(let i=0;i<n;i++)f(i)};
 const idOf=code=>byCode(code)?.id;
 const self=s=>card(s.source?.id);
 const spell=c=>c?.type==='spell',minion=c=>!!c?.hp,weapon=c=>c.type==='weapon';
 const other=(c,p)=>!c.jobs.includes('中立')&&!c.jobs.includes(p.job);
 const arc=c=>c?.spellSchool==='ARCANE',nature=c=>c?.spellSchool==='NATURE',shadow=c=>c?.spellSchool==='SHADOW';
 const unitList=(p,q)=>[...crew(p),...crew(q)];
 const pick=(s,f)=>pickOne(s,cards.filter(f));
 const sample=(s,a,n)=>shuffle([...a],s).slice(0,n);
 const minionAt=(s,n)=>pick(s,c=>c.hp&&c.cost===n);
 const summonAt=(s,p,n)=>summon(s,p,minionAt(s,n));
 const many=(s,p,code,n,patch)=>rep(Math.min(n,openSlots(p)),()=>summon(s,p,patch?modifyCard(byCode(code),patch):byCode(code)));
 const surround=(s,t)=>{if(!t||t.uid<2)return [];const b=s.p[t.side].board,i=b.indexOf(t);return [b[i-1],b[i+1]].filter(alive)};
 const spend=(p,n)=>{if(p.corpses<n)return false;p.corpses-=n;p.usedCorpses=(p.usedCorpses||0)+n;return true};
 const extraMana=(p,n)=>{p.mana=Math.min(p.maxMana,p.mana+n)};
 const awake=(s,p,n)=>{p.mana=Math.min(p.cap,p.mana+n)};
 const hit=(s,p,t,n)=>damage(s,t,sd(p,n));
 const aoe=(s,p,a,n)=>{const d=sd(p,n);for(const t of a)damage(s,t,d)};
 const split=(s,p,get,n)=>rep(sd(p,n),()=>damage(s,pickOne(s,get()),1));
 const buffAll=(s,p,a,h)=>crew(p).forEach(u=>buff(s,u,a,h));
 const hpTo=(t,h)=>{if(alive(t))t.hp=t.maxHp=h};
 const statsTo=(t,a,h)=>{if(alive(t)){hpTo(t,h);t.atk=a;t.tempAtk=0}};
 const modifyAll=(s,p,test,patch)=>p.hand.forEach((id,i)=>{if(test(card(id)))modifyHand(s,p,i,patch)});
 const extreme=(s,list,val,sign=1)=>{
   if(!list.length)return;
   const n=Math.max(...list.map(x=>val(x)*sign));
   return pickOne(s,list.filter(x=>val(x)*sign===n));
 };
 const lowest=(s,a)=>extreme(s,a,t=>t.hp,-1);
 const handIndex=(s,p,f,order=0)=>{
   const indices=p.hand.map((id,i)=>f(card(id))?i:-1).filter(i=>i>=0);
   return order?extreme(s,indices,i=>cost(s,p,i),order):pickOne(s,indices);
 };
 const drawCard=(s,p,test,patch)=>drawWhere(s,p,test,patch);
 const hold=(s,p,c,mark)=>{if(give(s,p,c))followCard(s,p,p.hand.length-1,mark)};
 const nextDraw=(s,p,patch)=>{const i=p.hand.length;draw(s,p);if(p.hand.length>i&&patch)modifyHand(s,p,i,patch);return card(p.hand[i])};
 const shuffleIn=(s,p,id)=>{if(!id)return;p.deck.push(id);shuffle(p.deck,s);shuffled(s,p)};
 const pickFrom=(s,p,f,extra)=>discover(s,p,pool(p,f),extra);
 const takeCard=(s,p,c,patch)=>{
   const i=p.deck.lastIndexOf(c.id);if(i===-1)return;
   p.deck.splice(i,1);take(s,p,patch?modifyCard(c,patch):c.id);
 };
 const bounce=(s,t,p=s.p[t.side],patch=null)=>{
   const owner=s.p[t.side],i=owner.board.indexOf(t);if(i<0)return;
   if(p.hand.length===10){destroy(s,t);return}
   owner.board.splice(i,1);give(s,p,patch?modifyCard(t.id,patch):t.id);
 };
 const clone=(s,p,u)=>{
   if(!alive(u))return null;
   const v=summon(s,p,u.id);if(!v)return null;
   const keep={uid:v.uid,side:p.side,fresh:true,attacks:0,ready:!!(u.rush||u.haste)};
   Object.assign(v,JSON.parse(JSON.stringify(u)),keep);return v;
 };
 const fatigue=(s,p)=>{
   p.fatigue++;log(s,'fatigue',p.side,label(p)+'英雄疲劳（'+p.fatigue+'）',{target:p.uid,value:p.fatigue});
   damage(s,p,p.fatigue,{uid:p.uid,side:p.side,fatigue:true});
 };
 const schools=p=>new Set(p.history.map(id=>card(id)?.spellSchool).filter(Boolean));
 // The location itself has all three deckbuilding runes, but its own placement must not unlock it.
 const rune=(p,i)=>p.history.some(id=>card(id)?.code!=='BE_780'&&card(id)?.runes?.[i]>0);
 const sign=(p,mode,t)=>{(p.castSigns??=[]).push({mode,at:p.turns+t})};
 const queue=(p,kind,amount,turn=0)=>{(p.castFees??=[]).push({kind,amount,turn,after:p.played})};
 const discount=(c,kind)=>{
   switch(kind){
     case 'naga':return hasType(c,'纳迦');
     case 'fel':return c.spellSchool==='FEL';
     case 'elemental':return hasType(c,'元素');
     case 'outcast':return c.mechanics?.includes('OUTCAST');
     case 'any':return true;
     default:return c.type===kind;
   }
 };
 hooks.cost.push((s,p,c,price)=>{
   for(const d of p.castFees||[])if((!d.turn||d.turn===s.turn)&&discount(c,d.kind))price-=d.amount;
   if(hasType(c,'机械'))price-=(p.castSigns||[]).filter(a=>a.mode==='mech').length;
   if(spell(c)){
     price+=(s.p[1-p.side].castSigns||[]).filter(a=>a.mode==='resist').length;
     price-=crew(p).filter(u=>is(u,'DEEP_002t')).length;
     if(nature(c)&&p.natureTurn===p.turns)price--;
   }
   if(['BE_013','BE_784','BE_017','BE_009'].includes(c.code))price-=p.oldDiscount||0;
   return price
 });
 hooks.play.push((s,p,q,c,u,price,t,index,followed)=>{
   if(p.castFees)p.castFees=p.castFees.filter(d=>d.after===p.played||!discount(c,d.kind));
   if(c.spellSchool==='HOLY')for(const a of p.castSigns||[])if(a.mode==='holy'&&price&&c.code!=='BE_146')
     summon(s,p,modifyCard(byCode('BE_142t'),{setAtk:price,setHp:price,shield:true}));
 });
 hooks.armor.push((s,p)=>{p.armoredTurn=s.turn});
 hooks.death.push((s,p,q,u)=>{p.lostMinionOn=s.turn});
 hooks.start.push((s,p,q)=>{
   if(p.castFees)for(const d of p.castFees)d.after=-1;
   if(p.castSigns)p.castSigns=p.castSigns.filter(a=>{
     if(a.mode==='mana')awake(s,p,1);
     if(a.at>p.turns)return true;
     if(a.mode==='draw')draw(s,p,3);
     if(a.mode==='spawn')many(s,p,'BE_873t',3,{rush:true});
     return false;
   });
 });
 hooks.end.push((s,p)=>{
   if(p.castFees)p.castFees=p.castFees.filter(d=>!d.turn);
 });
 // Paladin.
 act('BE_142',(s,p,q,t,c,u,i,price)=>{const n=price||1;summon(s,p,modifyCard(byCode('BE_142t'),{setAtk:n,setHp:n,shield:true}))},'space',{cost:(s,p)=>Math.max(1,p.mana)});
 act('WW_365',(s,p,q,t)=>{statsTo(t,1,1);if(expQuick(s,p))hit(s,p,t,1)},'unit');
 act('WW_051',(s,p,q)=>{many(s,p,'WW_051t',3,{rush:true});many(s,q,'WW_051t',3)});
 act('TTN_854',(s,p)=>sign(p,'mech',2));
 act('CORE_TRL_307',(s,p,q,t)=>{heal(s,t,4);draw(s,p)},'any');
 act('TTN_851',(s,p)=>sign(p,'resist',2));
 act('CORE_EX1_619',(s,p,q)=>unitList(p,q).forEach(t=>hpTo(t,1)));
 act('BE_153',(s,p,q)=>{aoe(s,p,crew(q),1);shuffleIn(s,p,idOf('BE_153t'))});
 act('BE_153t',(s,p,q)=>aoe(s,p,crew(q),3),null,{flags:{lifesteal:true}});
 act('CORE_BT_292',(s,p,q,t)=>{buff(s,t,2,1);draw(s,p)},'unit');
 act('CORE_GVG_061',(s,p)=>{many(s,p,'CS2_101t',3);equipWeapon(s,p,byCode('CS2_091'))});
 act('CORE_CS2_093',(s,p,q)=>aoe(s,p,enemies(q),2));
 act('CORE_CS2_094',(s,p,q,t)=>{hit(s,p,t,3);draw(s,p)},'any');
 act('BE_146',(s,p)=>sign(p,'holy',3));
 act('WW_341',(s,p)=>sign(p,'law',3));
 hooks.step.push(s=>{
   for(const p of s.p){
     const count=(p.castSigns||[]).filter(a=>a.mode==='law').length;
     const first=crew(p)[0];
     for(const u of p.board){
       const n=u===first?count:0;if(n===(u.law||0))continue;
       u.atk=Math.max(0,u.atk+2*(n-(u.law||0)));
       if(n&&!u.law){u.prevDrain=u.lifesteal;u.lifesteal=true}
       if(!n){u.lifesteal=u.prevDrain;delete u.prevDrain}
       u.law=n;
     }
   }
 });
 act('BE_154',(s,p)=>rep(3,()=>{const c=nextDraw(s,p);if(c?.hp)modifyHand(s,p,p.hand.length-1,{setAtk:2,setHp:2})}));
 act('CORE_KAR_077',(s,p,q,t)=>{buff(s,t,2,2);summonAt(s,p,2)},'unit');
 act('TTN_853',(s,p,q,t)=>{hpTo(t,1);aoe(s,p,enemies(q),1)},'enemy');
 act('CORE_UNG_952',(s,p,q,t)=>{buff(s,t,2,6);guard(s,t);t.dinos=(t.dinos||0)+1},'unit');
 for(const [code,n] of [['TTN_855t',3],['TTN_855',4]])act(code,(s,p)=>{
   const ids=[...new Set(p.deaths.filter(id=>card(id).jobs.includes(p.job)))];
   for(const id of sample(s,ids,n))summon(s,p,modifyCard(id,{setAtk:2,setHp:2}));
 },'space');
 act('WW_345',(s,p)=>{for(const k of shuffle([1,2,3,4,5,6,7,8],s)){
   const x=byCode('WW_345t'+k);
   if(p.hand.length<10)give(s,p,x);else summon(s,p,x)
 }});
 act('WW_336',(s,p,q)=>aoe(s,p,enemies(q),3),null,{cost:(s,p)=>byCode('WW_336').cost-crew(s.p[1-p.side]).length});
 act('BE_183',(s,p,q)=>{split(s,p,()=>enemies(q),8);summonAt(s,p,8)},null,{flags:{lifesteal:true}});
 act('BOT_909',(s,p)=>rep(2,()=>drawCard(s,p,c=>c.hp&&c.atk===1)));
 act('YOG_509',(s,p,q,t)=>{buff(s,t,2,2);aoe(s,p,unitList(p,q).filter(v=>v!==t),t.atk)},'ally');
 act('DEEP_018',(s,p,q,t)=>{bubble(s,t);expDig(s,p)},'unit');
 // Druid. Choice cards are resolved against the same target and spell power
 // used for the initial play. Their option ids survive a reload.
 const choices={
   YOG_529:['YOG_529a','YOG_529b'],Core_LOE_115:['LOE_115a','LOE_115b'],
   CORE_AT_037:['AT_037a','AT_037b'],WW_821:['WW_821t1','WW_821t2'],
   CORE_EX1_154:['EX1_154a','EX1_154b'],TTN_955:['TTN_955A','TTN_955B'],
   CORE_EX1_160:['EX1_160b','EX1_160a'],CORE_OG_047:['OG_047a','OG_047b']
 };
 for(const [code,options] of Object.entries(choices))act(code,(s,p,q,t)=>{
   const n=code==='YOG_529'?p.mana:0;if(n)p.mana=0;
   discover(s,p,options.map(idOf),{mode:'buff',title:'抉择',aBoth:true,forceBoth:s.source?.followed?.some(x=>x.kind.bothSpells),
     castBranch:code,energy:n,originalTarget:t?.uid,bonusDamage:sd(p,0)});
 },code==='CORE_EX1_154'?'unit':null);
 hooks.choose.push((s,p,ch,c)=>{
   if(!ch.castBranch)return;
   const q=s.p[1-p.side],t=entity(s,ch.originalTarget);
   switch(c.code){
     case 'YOG_529a':tempAttack(s,p,ch.energy);break;
     case 'YOG_529b':armor(s,p,ch.energy*2);break;
     case 'LOE_115a':pickFrom(s,p,minion);break;
     case 'LOE_115b':pickFrom(s,p,spell);break;
     case 'AT_037a':selectUnit(s,p,[...enemies(q),...enemies(p)].filter(v=>validTarget(p,v,true)),{castTarget:'roots',n:2+ch.bonusDamage,title:'造成伤害'});break;
     case 'AT_037b':many(s,p,'AT_037t',2);break;
     case 'WW_821t1':case 'WW_821t2':rep(2,()=>give(s,p,pick(s,x=>hasType(x,'龙')&&((x.cost<=5)===(c.code==='WW_821t1')))));break;
     case 'EX1_154a':damage(s,t,3+ch.bonusDamage);break;
     case 'EX1_154b':damage(s,t,1+ch.bonusDamage);draw(s,p);break;
     case 'TTN_955A':rep(2,()=>give(s,p,pick(s,x=>nature(x)&&spell(x))));break;
     case 'TTN_955B':modifyAll(s,p,spell,{cost:-1});break;
     case 'EX1_160b':buffAll(s,p,1,1);break;
     case 'EX1_160a':summon(s,p,byCode('EX1_160t'));break;
     case 'OG_047a':tempAttack(s,p,4);break;
     case 'OG_047b':armor(s,p,8);break;
   }
   return true;
 });
 act('CORE_EX1_169',(s,p)=>awake(s,p,1));
 act('WW_818',(s,p)=>pickFrom(s,p,c=>c.hp&&c.cost===2,{castPick:'cactus'}));
 act('TTN_950',(s,p)=>many(s,p,'TTN_950t',2),'space');
 act('TTN_950t3',(s,p)=>many(s,p,'TTN_950t2',2),'space');
 act('BE_208',(s,p)=>{drawCard(s,p,minion);modifyAll(s,p,c=>hasType(c,'野兽'),{atk:2,hp:2})});
 act('BE_802',(s,p)=>rep(2,()=>give(s,p,modifyCard(byCode('BE_802t'),{setCost:2}))));
 act('BE_801',(s,p)=>{
   const c=drawCard(s,p,x=>spell(x)&&x.code!=='BE_801');
   if(nature(c)){
     const i=p.hand.lastIndexOf(c.id);if(i>=0)takeFromHand(p,i);
     rep(2,()=>playFree(s,p,c))
   }
 });
 for(const code of ['TTN_951','TTN_951t'])act(code,(s,p)=>{
   const i=p.hand.length;
   drawCard(s,p,c=>c.text.includes('抉择'));
   if(code==='TTN_951t'&&p.hand[i])followCard(s,p,i,{bothSpells:true})
 });
 act('WW_823',(s,p,q,t)=>{heal(s,t,7);if(expQuick(s,p))extraMana(p,2)},'any');
 act('CORE_CS2_009',(s,p,q,t)=>{buff(s,t,2,3);guard(s,t)},'unit');
 act('BE_854',(s,p,q,t)=>{hit(s,p,t,3);summonAt(s,p,3)},'any');
 act('TTN_930',(s,p)=>{draw(s,p);armor(s,p,5)});
 act('TTN_930t',(s,p)=>{draw(s,p,2);armor(s,p,10)});
 act('WW_816',(s,p)=>rep(2,()=>drawCard(s,p,c=>hasType(c,'龙'),{atk:1,hp:1})));
 act('CORE_LOOT_309',(s,p)=>{
   armor(s,p,6);
   const i=pickOne(s,p.deck.map((id,i)=>minion(card(id))&&card(id).cost<=4?i:-1).filter(i=>i>=0));
   if(i!=null&&openSlots(p))summon(s,p,p.deck.splice(i,1)[0])
 });
 const tree=c=>c?.name==='树人';
 hooks.summon.push((s,p,q,u)=>{if(u&&tree(card(u.id)))p.trees=(p.trees||0)+1});
 act('END_009',(s,p)=>{const n=p.deaths.filter(id=>tree(card(id))).length;many(s,p,'END_009t',2,{atk:n,hp:n})},'space');
 act('CORE_SW_429',(s,p)=>many(s,p,'SW_429t',2,{guard:true}),'space');
 act('TTN_954',(s,p)=>buffAll(s,p,2,2),'allies',{cost:(s,p)=>byCode('TTN_954').cost-(p.trees||0)});
 act('BT_129',(s,p,q,t)=>guard(s,clone(s,p,t)),'ally');
 act('END_011',(s,p)=>sign(p,'mana',3));
 act('END_007',(s,p,q,t)=>{hit(s,p,t,1);tempAttack(s,p,1);draw(s,p);armor(s,p,1)},'any');
 act('DEEP_026',(s,p)=>discover(s,p,p.deck.filter(id=>minion(card(id))),{castPick:'pendant'}));
 act('DEEP_025',(s,p,q,t)=>{const id=t.side===p.side?t.id:opponentCopy(t.id);give(s,p,id);shuffleIn(s,p,id);clone(s,p,t)},'unit');
 act('SCH_427',(s,p)=>{extraMana(p,2);p.overload+=2});
 hooks.step.push(s=>{
   for(const p of s.p)p.hand.forEach((id,i)=>{
     const c=card(id);if(!['TTN_950','TTN_930'].includes(c.code))return;
     if(!p.follow?.some(x=>x.slot===i&&x.kind.seedling))followCard(s,p,i,{seedling:p.turns+1});
   })
 });
 hooks.start.push((s,p)=>{
   for(const x of p.follow||[])if(x.kind.seedling){
     const c=card(p.hand[x.slot]);if(!c||!sameCard(c,x.id))continue;
     if(c.code==='TTN_950'&&p.turns>=x.kind.seedling+1)p.hand[x.slot]=idOf('TTN_950t3');
     if(c.code==='TTN_930'&&p.turns>=x.kind.seedling+2)p.hand[x.slot]=idOf('TTN_930t');
   }
 });
 // Demon Hunter.
 const edge=(p,i,held=false)=>i===0||i===p.hand.length-(held?1:0);
 act('CORE_YOP_001',(s,p)=>{pickFrom(s,p,x=>x.mechanics?.includes('OUTCAST'));queue(p,'outcast',1)});
 act('WW_404',(s,p)=>pickFrom(s,p,c=>hasType(c,'纳迦'),{castPick:'naga',cheap:s.source?.followed?.some(x=>x.kind.naga)}));
 hooks.play.push((s,p,q,c)=>{
   if(hasType(c,'纳迦'))p.hand.forEach((id,i)=>{if(card(id).code==='WW_404')followCard(s,p,i,{naga:true})})
 });
 act('CORE_BT_491',(s,p,q,t,c,u,i)=>draw(s,p,edge(p,i)?2:1));
 act('CORE_BT_035',(s,p)=>{tempAttack(s,p,2);draw(s,p)});
 act('JAIL_EVENT_101',(s,p)=>{
   const power=idOf('JAIL_EVENT_101hp');
   p.starDamage=p.powerOverride===power?(p.starDamage||2)+1:2;
   p.powerOverride=power;p.used=false;
 });
 reg('JAIL_EVENT_101hp',{flags:{heroSkill:{name:'坍缩之星',text:'随机对一个敌人造成2点伤害。每当你召唤一个恶魔，复原此技能。',cost:1}},skill:(s,p,q)=>damage(s,pickOne(s,enemies(q)),p.starDamage||2)});
 hooks.summon.push((s,p,q,u)=>{if(p.powerOverride&&p.powerOverride===idOf('JAIL_EVENT_101hp')&&belongs(u,'恶魔'))p.used=false});
 act('TTN_845',(s,p)=>pickFrom(s,p,c=>spell(c)&&c.cost<=3,{castPick:'shuffleSpell'}));
 hooks.draw.push((s,p,q,c,i)=>{
   if(!p.castOnPick?.includes(c.id)||p.hand[i]!==c.id)return;
   p.castOnPick.splice(p.castOnPick.indexOf(c.id),1);takeFromHand(p,i);
   playFree(s,p,c);draw(s,p);
 });
 act('WW_403',(s,p,q,t)=>{hit(s,p,t,3);if(expQuick(s,p)){queue(q,'any',-1);q.castFees.at(-1).after=-1}},'any');
 act('BE_877',(s,p,q,t)=>hit(s,p,t,2),'any',{flags:{lifesteal:true},cost:(s,p)=>p.lostMinionOn===s.turn?0:byCode('BE_877').cost});
 act('TTN_865',(s,p)=>draw(s,p,2));
 act('TTN_865t',(s,p,q)=>{draw(s,p,Math.max(0,q.hand.length-p.hand.length));draw(s,p,2)});
 act('YOG_401',(s,p)=>sign(p,'draw',1));
 act('CORE_BT_801',(s,p,q,t)=>hit(s,p,t,3),'unit',{flags:{lifesteal:true},cost:(s,p,i)=>edge(p,i,true)?1:byCode('CORE_BT_801').cost});
 act('WW_409',(s,p,q,t)=>{hit(s,p,t,2);for(const k of ['naga','fel','weapon'])queue(p,k,1)},'any');
 act('BE_873',(s,p)=>sign(p,'spawn',1));
 act('WW_405',(s,p,q)=>rep(sd(p,6),()=>damage(s,lowest(s,enemies(q)),1)));
 act('TTN_841',(s,p)=>tempAttack(s,p,4),null,{cost:(s,p)=>byCode('TTN_841').cost-p.drawTurn});
 act('BE_265',(s,p,q)=>{many(s,p,'BE_873t',5,{rush:true});summonAt(s,q,1)});
 act('BT_354',(s,p,q)=>aoe(s,p,sample(s,crew(q),3),p.atk),'enemies');
 act('AV_269',(s,p)=>{const t=summon(s,p,byCode('AV_269t'));if(t)t.satyr=s.turn},'space');
 act('DMF_224',(s,p)=>{
   p.castTeam={turn:s.turn,ids:[]};
   rep(7,()=>{const v=summon(s,p,byCode('BT_036t'));if(v)p.castTeam.ids.push(v.uid)})
 },'space');
 hooks.death.push((s,p,q,u)=>{
   if(u.satyr===s.turn)summon(s,p,byCode('AV_269t'));
   if(p.castTeam?.turn===s.turn&&p.castTeam.ids.includes(u.uid)){
     p.castTeam.fallen=(p.castTeam.fallen||0)+1;
     if(p.castTeam.fallen===7){delete p.castTeam;many(s,p,'BT_036t',7)}
   }
 });
 // Warrior.
 const injured=t=>t.hp<t.maxHp;
 const wounded=(s,p,q)=>crew(q).filter(injured);
 act('CORE_CS2_108',(s,p,q,t)=>destroy(s,t),wounded);
 act('CORE_EX1_391',(s,p,q,t)=>{hit(s,p,t,2);if(alive(t))draw(s,p)},'unit');
 act('CORE_WON_350',(s,p)=>pickFrom(s,p,c=>c.hp&&c.guard,{castPick:'taunt'}));
 act('BE_559',(s,p,q,t)=>p.armoredTurn===s.turn?destroy(s,t):hit(s,p,t,3),'unit');
 act('CORE_AT_064',(s,p,q,t)=>{hit(s,p,t,3);armor(s,p,3)},'any');
 act('TTN_803',(s,p)=>{
   const n=p.armor>=3?2:1;if(n===2)p.armor-=3;
   rep(n,()=>modifyHand(s,p,handIndex(s,p,minion),{atk:3,hp:3}))
 });
 act('CORE_EX1_606',(s,p)=>{armor(s,p,5);draw(s,p)});
 act('WW_348',(s,p,q,t)=>{
   const targets=unitList(p,q);
   const first=t||pickOne(s,targets);hit(s,p,first,3);
   const next=sample(s,targets.filter(v=>v!==first&&alive(v)),2);
   if(t)selectUnit(s,p,targets.filter(v=>v!==t&&validTarget(p,v,true)),{castTarget:'bomb',first:t.uid,title:'再造成2点伤害',n:sd(p,2)});
   else next.forEach((v,i)=>hit(s,p,v,2-i))
 },(s,p,q,i)=>expQuick(s,p,i)?unitList(p,q):null);
 act('WW_380',(s,p,q,t)=>{destroy(s,t);expDig(s,p)},wounded);
 act('BE_042',(s,p)=>tempAttack(s,p,4),null,{payment:()=> 'armor'});
 act('WW_334',(s,p)=>{armor(s,p,6);expDig(s,p)});
 act('TTN_753',(s,p,q,t)=>hit(s,p,t,5),'unit');
 act('TTN_753t',(s,p,q,t)=>{hit(s,p,t,5);split(s,p,()=>crew(q),5)},'unit');
 act('CORE_WON_337',(s,p)=>{armor(s,p,4);summonAt(s,p,4)});
 act('TTN_470',(s,p)=>many(s,p,'TTN_470t',5,{rush:true}),'space');
 const improve=(s,p,n,d=0)=>{if(p.weapon){p.weapon.atk+=n;p.weapon.durability+=d;if(s.active===p.side)p.atk+=n}};
 act('EX1_409',(s,p)=>p.weapon?improve(s,p,1,1):equipWeapon(s,p,byCode('EX1_409t')));
 act('BT_124',(s,p)=>drawCard(s,p,weapon,{atk:1,hp:1}));
 act('EX1_407',(s,p,q)=>{const a=unitList(p,q),last=pickOne(s,a);for(const u of a)if(u!==last)destroy(s,u)},null,{can:(s,p,q)=>unitList(p,q).length>=2});
 act('DEEP_011',(s,p,q,t)=>{hit(s,p,t,2);if(alive(t))tempAttack(s,p,3)},'unit');
 // Warlock.
 act('WW_378',(s,p,q,t)=>{hit(s,p,t,1);if(!alive(t))expDig(s,p)},'unit');
 act('CORE_EX1_302',(s,p,q,t)=>{hit(s,p,t,1);if(!alive(t))draw(s,p)},'unit');
 act('WW_092',(s,p)=>discover(s,p,p.deck.slice(0,3),{castPick:'frack',mode:'buff',title:'抽取一张，摧毁其余牌'}));
 act('TTN_932',(s,p,q,t)=>{
   const list=crew(q).filter(v=>validTarget(p,v,true));
   if(!list.length)return;
   destroy(s,t);
   selectUnit(s,p,list,{castTarget:'consume',title:'消灭一个敌方随从'});
 },'ally',{can:(s,p,q)=>crew(q).some(v=>validTarget(p,v,true))});
 act('BE_094',(s,p,q,t,c,u,i,price)=>{
   const n=price*2;
   buff(s,t,n,n);modifyHand(s,p,handIndex(s,p,minion),{atk:n,hp:n});
 },'unit');
 act('CORE_BOT_222',(s,p,q,t)=>aoe(s,p,[t,p],4),'unit');
 act('TTN_486',(s,p,q,t)=>{buff(s,t,3,3);t.expShape=(t.expShape||0)+3},'ally');
 hooks.start.push((s,p)=>crew(p).forEach(v=>{
   if(!v.expShape)return;
   v.atk=Math.max(0,v.atk-v.expShape);
   v.maxHp=Math.max(1,v.maxHp-v.expShape);v.hp=Math.min(v.maxHp,v.hp);
   delete v.expShape
 }));
 act('CORE_ICC_055',(s,p,q,t)=>hit(s,p,t,3),'unit',{flags:{lifesteal:true}});
 act('WW_436',(s,p)=>{
   if(!expQuick(s,p))discardAt(s,p,handIndex(s,p,spell,-1));
   many(s,p,'WW_437t',2,{rush:true});
 },'space');
 act('CORE_CS2_062',(s,p,q)=>aoe(s,p,[...enemies(q),...enemies(p)],3));
 act('YOG_301',(s,p,q)=>rep(2,()=>{fatigue(s,p);fatigue(s,q)}));
 act('TTN_460',(s,p,q)=>{const count=crew(q).length;split(s,p,()=>crew(q),5);heal(s,p,2*Math.max(0,count-crew(q).length))},'enemies');
 const destroySpell=(s,p,q,c)=>{
   if(c.code==='WW_441')draw(s,p,2);
   if(c.code==='WW_044t')hit(s,p,lowest(s,enemies(q)),4)
 };
 hooks.discard.push(destroySpell);
 act('WW_441',(s,p)=>draw(s,p,2));
 act('WW_044t',(s,p,q)=>hit(s,p,lowest(s,enemies(q)),4));
 act('CORE_SW_088',(s,p,q,t)=>{hit(s,p,t,3);many(s,p,'CS2_065',2,{guard:true})},'any');
 act('BE_086',(s,p,q,t,c,u,i,price)=>rep(p.hand.every((id,j)=>cost(s,p,j)<=price)?2:1,()=>aoe(s,p,enemies(q),2)));
 act('CORE_EX1_309',(s,p,q,t)=>{destroy(s,t);heal(s,p,3)},'unit');
 act('TTN_463',(s,p,q)=>{
   const i=handIndex(s,p,()=>true,1);if(i==null)return;
   const n=cost(s,p,i);discardAt(s,p,i);aoe(s,p,unitList(p,q),n)
 });
 act('CORE_EX1_312',(s,p,q)=>{unitList(p,q).forEach(v=>destroy(s,v));for(const t of [...locations(p),...locations(q)])t.hp=0});
 act('SCH_702',(s,p,q,t,c,u,index)=>{
   const i=handIndex(s,p,x=>hasType(x,'恶魔'),-1);if(i==null)return;
   if(edge(p,index))modifyHand(s,p,i,{atk:1,hp:1});
   give(s,p,p.hand[i]);
 });
 act('END_020',(s,p,q,t)=>{hit(s,p,t,1);if(alive(t))draw(s,p);else summonAt(s,p,1)},'unit');
 // Death Knight.
 act('WW_354',(s,p,q,t)=>hit(s,p,t,p.corpses),'unit');
 act('YOG_511',(s,p)=>pickFrom(s,p,weapon,{castPick:'rune'}));
 act('TTN_744',(s,p,q)=>{
   draw(s,p,2);rep(2,()=>{const i=q.hand.length;draw(s,q);if(q.hand[i])followCard(s,q,i,{lockUntil:q.turns+2})});
 });
 act('RLK_025',(s,p,q,t)=>{hit(s,p,t,3);if(!alive(t))pickFrom(s,p,c=>c.runes?.[1]>0)},'unit');
 act('BE_325',(s,p,q,t)=>{const n=t.hp;destroy(s,t);heal(s,s.p[t.side],n)},'unit');
 act('TTN_735',(s,p)=>discover(s,p,p.deck.filter(id=>spell(card(id))),{castPick:'north'}));
 act('CORE_CATA_009',(s,p,q,t)=>{freeze(s,t);pickFrom(s,p,spell)},'any');
 act('TTN_454',(s,p,q,t)=>{hit(s,p,t,3);expPlague(s,p,2)},'any');
 act('CORE_EDR_002',(s,p,q,t)=>bonus(s,t,'poison'),(s,p)=>crew(p).filter(v=>belongs(v,'亡灵')));
 act('CORE_RLK_712',(s,p)=>{const n=spend(p,2)?2:1;modifyAll(s,p,minion,{atk:n,hp:n})});
 act('BE_284',(s,p,q,t)=>{aoe(s,p,surround(s,t),2);hit(s,p,t,4)},'unit');
 act('RLK_048',(s,p)=>crew(p).forEach(v=>{buff(s,v,1,1);v.elusive=true}),'allies');
 act('CORE_RLK_087',(s,p,q)=>destroy(s,extreme(s,crew(q),v=>v.atk)),'enemies');
 act('WW_352',(s,p,q,t)=>{hit(s,p,t,3);expDig(s,p)},'any');
 act('RLK_709',(s,p,q)=>{aoe(s,p,enemies(q),2);draw(s,p)});
 act('CORE_CATA_007',(s,p,q)=>{const a=sample(s,crew(q),2);aoe(s,p,a,3);draw(s,p,a.filter(v=>!alive(v)).length)},'enemies');
 act('CORE_RLK_118',(s,p)=>many(s,p,'RLK_118t3',2,{guard:true,reborn:spend(p,4)}),'space');
 act('RLK_707',(s,p)=>buffAll(s,p,spend(p,5)?3:1,0),'allies');
 act('RLK_024',(s,p,q,t)=>hit(s,p,t,6),'unit',{flags:{lifesteal:true}});
 act('RLK_060',(s,p)=>{const n=Math.min(5,p.corpses,openSlots(p));spend(p,n);many(s,p,'RLK_008t',n,{rush:true})},'space');
 act('BE_EVENT_100',(s,p)=>{rep(2,()=>drawCard(s,p,minion));extraMana(p,5);p.xOnly={turn:s.turn,type:'unit'}});
 act('CORE_RLK_063',(s,p,q,t)=>{hit(s,p,t,5);crew(q).forEach(v=>freeze(s,v));summon(s,p,byCode('RLK_063t'))},'any');
 act('RLK_715',(s,p)=>drawCard(s,p,weapon,spend(p,1)?{cost:-1}:null));
 act('RLK_051',(s,p)=>{const both=spend(p,3);p.maxHp+=both?10:5;p.hp+=both?10:5;if(both)draw(s,p)});
 act('RLK_512',(s,p,q,t)=>{hit(s,p,t,4);queue(p,'spell',2,s.turn)},'any');
 act('RLK_035',(s,p,q)=>{
   for(let pass=0;pass<120&&s.phase==='battle'&&unitList(p,q).length&&spend(p,1);pass++){
     aoe(s,p,unitList(p,q),1);settle(s);
   }
 });
 act('END_005',(s,p,q,t,c,u,i)=>rep(1+Number(spend(p,4))+Number(edge(p,i)),()=>summonAt(s,p,4)),'space');
 act('DEEP_001',(s,p)=>pickFrom(s,p,c=>hasType(c,'野兽'),{castPick:'fossil'}));

 // Mage and Hunter secrets. Only public actions go to log(); names are
 // disclosed when a secret is removed, not when an opponent sets it.
 const traps=['CORE_EX1_610','DEEP_000','CORE_EX1_289','END_024','CORE_EX1_287','CORE_LOOT_101','CORE_BAR_812','WW_422','CORE_EX1_611','CORE_ULD_152','CORE_GIL_577','TTN_504'];
 for(const code of traps)act(code,(s,p)=>setSecret(s,p,byCode(code)),null,{flags:{secret:true},can:(s,p)=>canSet(p,byCode(code))});
 hooks.beforeAttack.push((s,p,q,u,t)=>{
   if(u.uid>=2&&reveal(s,q,'CORE_EX1_611')){
     bounce(s,u,p,{cost:2});u.dead=true;return;
   }
   if(t.uid>=2&&t.side===q.side){
     if(openSlots(q))reveal(s,q,'CORE_BAR_812',()=>summon(s,q,byCode('CS2_033')));
     reveal(s,q,'TTN_504',()=>buff(s,t,3,3));
   }
 });
 hooks.end.push((s,p,q)=>{
   if(crew(p).length)reveal(s,q,'END_024',()=>damage(s,extreme(s,crew(p),v=>v.hp),999999,{side:q.side,uid:q.uid,id:idOf('END_024')}));
   if(openSlots(q)&&crew(q).length)reveal(s,q,'DEEP_000',()=>clone(s,q,extreme(s,crew(q),v=>card(v.id).cost)));
 });
 hooks.play.push((s,p,q,c,u,price,t,index,followed)=>{
   if(!q.secrets?.length)return;
   if(spell(c)&&crew(p).length)reveal(s,q,'CORE_ULD_152',()=>destroy(s,pickOne(s,crew(p))));
   if(u&&alive(u))reveal(s,q,'CORE_LOOT_101',()=>{
     const n=6+spellDamage(q),life=u.hp,src={side:q.side,uid:q.uid,id:idOf('CORE_LOOT_101')};
     const dealt=damage(s,u,n,src);
     if(dealt>life)damage(s,p,dealt-life,src);
   });
   if(p.played===3&&openSlots(q))reveal(s,q,'CORE_GIL_577',()=>summon(s,q,byCode('GIL_577t')));
   if(followed?.some(x=>x.kind.freshSpell===s.turn))reveal(s,q,'WW_422',()=>give(s,q,opponentCopy(c,{setCost:0})));
 });
 hooks.gain.push((s,p,q,c,i)=>{
   if(s.active===p.side&&q.secrets?.some(id=>card(id).code==='WW_422'))followCard(s,p,i,{freshSpell:s.turn})
 });
 act('CORE_SW_108',(s,p,q,t)=>{hit(s,p,t,2);give(s,p,byCode('SW_108t'))},'unit');
 act('SW_108t',(s,p,q,t)=>hit(s,p,t,2),'unit');
 act('TTN_476',(s,p)=>{const played=schools(p);discover(s,p,cards.filter(x=>spell(x)&&x.spellSchool&&!played.has(x.spellSchool)))});
 act('WW_009',(s,p,q,t)=>{freeze(s,t);expDig(s,p)},'foe');
 act('CORE_CS2_024',(s,p,q,t)=>{hit(s,p,t,3);freeze(s,t)},'any');
 act('BE_252',(s,p,q,t)=>summonAt(s,p,card(t.id).cost),'ally');
 act('WW_377',(s,p,q,t)=>aoe(s,p,expQuick(s,p)||!t?enemies(q):[t,...surround(s,t)],2),(s,p,q,i)=>expQuick(s,p,i)?null:crew(q));
 act('CORE_BAR_541',(s,p,q,t)=>{hit(s,p,t,2);pickFrom(s,p,spell)},'any');
 act('WW_425',(s,p)=>{
   const i=p.hand.length;drawCard(s,p,c=>arc(c)&&spell(c)&&c.code!=='WW_425');
   if(p.hand[i])followCard(s,p,i,{doubleSpell:s.turn});
 });
 act('BE_250',(s,p)=>{
   p.deck=p.deck.filter(id=>!spell(card(id))).concat(p.deck.filter(id=>spell(card(id))));
   p.castDisc=true;
 });
 hooks.start.push((s,p)=>{if(p.castDisc&&!has(p,'TIME_617')){
   if(!p.deck.length)draw(s,p);else discover(s,p,['BE_250t','BE_250t2'].map(idOf),{mode:'buff',title:'诺甘农的圆盘',castPick:'disc'})
 }});
 act('BE_201',(s,p,q,t)=>{freeze(s,t);freeze(s,summonAt(s,p,5))},'foe');
 act('BE_258',(s,p,q)=>rep(5,()=>hit(s,p,pickOne(s,crew(q)),2)),'enemies');
 act('TTN_085',(s,p)=>draw(s,p,2),null,{cost:(s,p)=>byCode('TTN_085').cost-schools(p).size});
 act('BE_EVENT_101',(s,p)=>{rep(2,()=>drawCard(s,p,spell));extraMana(p,6);p.xOnly={turn:s.turn,type:'spell'}});
 act('TTN_480',(s,p)=>rep(schools(p).size,()=>summon(s,p,byCode('TTN_480t'+(Math.floor(rng(s)*8)||'')))),'space');
 act('CORE_CS2_032',(s,p,q)=>aoe(s,p,crew(q),5),'enemies');
 act('TRL_310',(s,p)=>queue(p,'elemental',2,s.turn));
 for(const code of ['DAL_177','DAL_177ts'])act(code,(s,p,q,t)=>{
   const side=s.p[t.side],n=card(t.id).cost;destroy(s,t);rep(2,()=>summonAt(s,side,n));
   if(code==='DAL_177')give(s,p,byCode('DAL_177ts'));
 },'unit');
 act('UNG_948',(s,p,q,t)=>clone(s,p,t),'ally');
 act('END_023',(s,p,q,t)=>[t,...surround(s,t)].forEach(v=>{freeze(s,v);if(injured(v))destroy(s,v)}),'unit');
 act('DEEP_032',(s,p,q,t)=>{const a=[t,...surround(s,t)];a.forEach(v=>freeze(s,v));damage(s,p,a.length)},'unit');
 act('DEEP_031',(s,p,q,t)=>{hit(s,p,t,6);summonAt(s,p,6);for(const id of p.deck.splice(0,6))destroySpell(s,p,q,card(id))},'any');
 act('JAM_031',(s,p,q,t)=>{const v=clone(s,p,t);if(v)v.fragileCast=true;t.fragileCast=true},'unit');
 hooks.damage.push((s,u)=>{if(u.fragileCast)destroy(s,u)});
 act('END_025',(s,p,q,t)=>{hit(s,p,t,3);if(!alive(t))p.returnFire=(p.returnFire||0)+1},'unit',{flags:{lifesteal:true}});
 hooks.end.push((s,p)=>{if(p.returnFire){rep(p.returnFire,()=>give(s,p,byCode('END_025')));delete p.returnFire}});
 // Rogue.
 act('CORE_EX1_145',(s,p)=>queue(p,'spell',2,s.turn));
 act('BE_071',(s,p,q)=>aoe(s,p,enemies(q).filter(t=>!injured(t)),1));
 reg('CORE_RLK_567',{can:()=>false});
 hooks.play.push((s,p,q,c,u,price,t,i,followed)=>{
   if(!spell(c))return;
   if(p.castAimed===s.turn&&c.code!=='YOG_522'){
     delete p.castAimed;
     if(t?.uid>=2)for(const v of surround(s,t))if(alive(v))playFree(s,p,c,false,v);
   }
   if(followed?.some(x=>x.kind.doubleSpell===s.turn)||followed?.some(x=>x.kind.wellSpell))playFree(s,p,c,false,t);
   p.hand.forEach((id,j)=>{
     if(card(id).code==='CORE_RLK_567'||p.follow?.some(x=>x.slot===j&&x.kind.shadowCopy)){
       p.hand[j]=c.id;p.follow=(p.follow||[]).filter(x=>x.slot!==j||!x.kind.shadowCopy);followCard(s,p,j,{shadowCopy:true});
     }
   });
 });
 act('CORE_CS2_072',(s,p,q,t)=>hit(s,p,t,2),(s,p,q)=>unitList(p,q).filter(v=>!injured(v)));
 act('WW_411',(s,p)=>discover(s,p,cards.filter(c=>other(c,p)&&c.text.includes('快枪'))));
 act('YOG_410',(s,p)=>discover(s,p,cards.filter(c=>other(c,p)&&hasType(c,'机械'))));
 act('CORE_CS2_074',(s,p)=>improve(s,p,2),null,{can:(s,p)=>!!p.weapon});
 act('CORE_TID_931',(s,p)=>rep(2,()=>give(s,p,pick(s,c=>spell(c)&&c.cost>=5&&other(c,p)))));
 act('BE_724',(s,p)=>{for(const k of sample(s,[1,2,3,4,5,6,7,8,9,10,11].filter(n=>byCode('BE_720t'+n)?.jobs[0]!==p.job),3))give(s,p,byCode('BE_720t'+k))});
 act('TTN_719',(s,p)=>rep(3,()=>give(s,p,byCode('TTN_719t'+(Math.floor(rng(s)*8)||'')))));
 act('TTN_728',(s,p)=>discover(s,p,p.deck.filter(id=>hasType(card(id),'机械')),{castPick:'station'}));
 act('CORE_EX1_278',(s,p,q,t)=>{hit(s,p,t,1);draw(s,p)},'any');
 act('YOG_526',(s,p,q,t,c)=>{hit(s,p,t,3);if(c)give(s,p,byCode('YOG_514'))},'any');
 act('WW_006',(s,p,q)=>{
   const a=pickOne(s,crew(q));hit(s,p,a,2);
   const b=pickOne(s,crew(q));hit(s,p,b,2);if(a&&b===a)give(s,p,2016)
 },'enemies');
 act('CATA_EVENT_402',(s,p,q,t,c)=>{destroy(s,t);give(s,q,2016);if(c)give(s,p,2016)},'unit');
 act('BE_EVENT_108',(s,p)=>{p.oldDiscount=(p.oldDiscount||0)+2;draw(s,p,2)});
 act('CORE_CS2_076',(s,p,q,t)=>destroy(s,t),'enemy');
 act('WW_410',(s,p,q,t)=>{hit(s,p,t,7);draw(s,p,7)},'unit');
 act('ONY_032',(s,p,q,t)=>{const h=t.hp;if(hit(s,p,t,3)===h&&!alive(t))discover(s,p,cards.filter(c=>spell(c)&&other(c,p)))},'any');
 act('REV_939',(s,p,q,t)=>{hit(s,p,t,3);if(!alive(t))queue(p,'any',2,s.turn)},'unit');
 act('SW_405',(s,p,q)=>{
   const x=drawCard(s,p,c=>c.cost<=4&&(effects[c.id]?.death||c.text.includes('亡语')));
   if(x)effects[x.id]?.death?.(s,p,q,{id:x.id,side:p.side,uid:-1,atk:x.atk,hp:0,maxHp:x.hp});
 });
 const mix={'11':'1t4','12':'1t2','13':'1t3','14':'1t1','15':'t1','22':'2t2','23':'2t1','24':'4t1','25':'t4',
   '33':'3t','34':'4t2','35':'t2','44':'4t3','45':'t3','55':'t5'};
 const potion=k=>'RLK_570t'+k;
 const pour=(s,p,q,t,k)=>{
   if(k==='1')summonAt(s,p,3);
   if(k==='2')destroy(s,pickOne(s,crew(q)));
   if(k==='3')hit(s,p,t,3);
   if(k==='4')give(s,p,modifyCard(pick(s,x=>other(x,p)),{cost:-3}));
   if(k==='5')draw(s,p,2);
 };
 for(const [keys,name] of [...Object.entries(mix),...['1','2','3','4','5'].map(k=>[k,k])])
   act(potion(name),(s,p,q,t)=>{for(const k of keys)pour(s,p,q,t,k)},keys.includes('3')?'any':null);
 act('RLK_569',(s,p)=>rep(2,()=>discover(s,p,[1,2,3,4,5].map(k=>byCode(potion(k))),{castPick:'potion'})));
 // Priest. Store the excess in each bottle's encoded payload, not on a
 // shared player counter, so multiple bottles can coexist in either hand.
 const bottle=(s,p,code,n)=>{if(n>0)give(s,p,modifyCard(byCode(code),{payload:n}))};
 const ancient=(s,p,q,code)=>{
   if(code==='BE_223')hit(s,p,pickOne(s,enemies(q)),3);
   if(code==='BE_221')nextDraw(s,p,{cost:-2});
   if(code==='BE_222')many(s,p,'BE_222t',2,{lifesteal:true});
 };
 for(const code of ['BE_221','BE_222','BE_223'])act(code,(s,p,q)=>{ancient(s,p,q,code);(p.castWords??=[]).push({code,after:p.played})});
 hooks.play.push((s,p,q,c)=>{
   if(!p.castWords||!spell(c)||!shadow(c))return;
   const earlier=p.castWords.filter(x=>x.after!==p.played);
   p.castWords=p.castWords.filter(x=>x.after===p.played);
   for(const {code} of earlier)ancient(s,p,q,code);
 });
 hooks.end.push((s,p)=>{for(const x of p.castWords||[])x.after=-1});
 act('CORE_AT_055',(s,p,q,t)=>heal(s,t,5),'any');
 act('END_027',(s,p)=>{
   const past=library.filter(c=>c.group==='起始牌组补充'&&c.hp&&hasType(c,'龙')&&isPast(c));
   darkDiscover(s,p,past);
 });
 act('BE_220',(s,p)=>rep(2,()=>give(s,p,pick(s,c=>spell(c)&&shadow(c)))));
 act('CORE_CS2_004',(s,p,q,t)=>{buff(s,t,0,2);draw(s,p)},'unit');
 act('CORE_CS1_130',(s,p,q,t)=>hit(s,p,t,3),'unit');
 act('YOG_508',(s,p,q,t)=>t.side===p.side?heal(s,t,6):hit(s,p,t,3),'any');
 act('WW_395',(s,p,q,t)=>bottle(s,p,'WW_395t',8-heal(s,t,8)),(s,p,q)=>[...enemies(p),...enemies(q)].filter(injured));
 act('WW_395t',(s,p,q,t)=>heal(s,t,self(s).payload||1),'any',{flags:{payloadKind:'bottle'}});
 act('TTN_745',(s,p,q,t)=>{const n=8-heal(s,t,8);pickFrom(s,p,x=>x.cost===n)},'any');
 act('CORE_BAR_311',(s,p,q)=>split(s,p,()=>crew(q),4),'enemies',{flags:{lifesteal:true}});
 act('TTN_485',(s,p)=>p.hand.forEach((id,i)=>{const c=card(id);if(!c.hp)return;const x=minionAt(s,c.cost+3);if(x)p.hand[i]=modifyCard(x,{setCost:c.cost})}));
 act('CORE_CS1_112',(s,p,q)=>{aoe(s,p,crew(q),2);enemies(p).forEach(t=>heal(s,t,2))});
 act('WW_600',(s,p,q)=>summon(s,p,modifyCard(pickOne(s,q.hand.filter(id=>minion(card(id)))),{setAtk:4,setHp:4})),'space');
 act('TTN_483',(s,p,q)=>crew(q).forEach(v=>{buff(s,v,-2,0);if(v.atk===0)destroy(s,v)}),'enemies');
 act('CORE_CFM_604',(s,p,q,t)=>{heal(s,t,12);draw(s,p)},'friendly');
 act('WW_393',(s,p,q,t)=>{const h=t.hp;bottle(s,p,'WW_393t',hit(s,p,t,10)-h)},'enemy');
 act('WW_393t',(s,p,q,t)=>hit(s,p,t,self(s).payload||1),'enemy',{flags:{payloadKind:'bottle'}});
 act('CORE_EX1_197',(s,p,q)=>unitList(p,q).filter(t=>t.atk>=5).forEach(t=>destroy(s,t)));
 act('CORE_SW_442',(s,p,q,t)=>hit(s,p,t,4),'any',{flags:{lifesteal:true}});
 act('WW_053',(s,p,q)=>{for(const id of q.turnCards)give(s,p,id)});
 act('WW_052',(s,p)=>{const n=Math.min(10,openSlots(p));many(s,p,'WW_052t',n,{lifesteal:true});bottle(s,p,'WW_052t2',10-n)});
 act('WW_052t2',(s,p)=>many(s,p,'WW_052t',self(s).payload||1,{lifesteal:true}),'space',{flags:{payloadKind:'bottle'}});
 act('BE_EVENT_102',(s,p,q,t)=>{const a=crew(s.p[t.side]),i=a.indexOf(t);a.forEach((v,j)=>damage(s,v,sd(p,5)-Math.abs(j-i)))},'unit');
 act('CORE_SCH_512',(s,p,q,t)=>{hit(s,p,t,4);if(!alive(t))summon(s,p,t.id)},'unit');
 act('AT_015',(s,p,q,t)=>give(s,p,opponentCopy(t.id,{setCost:1})),'enemy');
 act('DEEP_021',(s,p,q,t)=>bounce(s,t,p),'enemy');
 act('JAM_022',(s,p,q,t,c)=>{silence(s,t);if(c)hit(s,p,t,2)},'unit');
 act('END_028',(s,p,q)=>{unitList(p,q).filter(t=>t.atk<=4).forEach(t=>destroy(s,t));p.overload+=2});

 // Hunter.
 act('CORE_BAR_801',(s,p,q,t)=>{hit(s,p,t,1);many(s,p,'BAR_035t',1,{rush:true})},'any');
 act('CORE_DS1_185',(s,p,q,t)=>hit(s,p,t,2),'any');
 act('DEEP_003',(s,p,q,t)=>{hit(s,p,t,1);summonAt(s,p,sd(p,1))},'any');
 act('CORE_DS1_184',(s,p)=>discover(s,p,p.deck,{mode:'toyBox'}));
 act('YOG_505',(s,p)=>{
   modifyAll(s,p,minion,{atk:1});buffAll(s,p,1,0);
   p.deck=p.deck.map(id=>minion(card(id))?modifyCard(id,{atk:1}):id)
 });
 act('BE_730',(s,p)=>many(s,p,'BE_730t',2,{haste:true}),'space');
 act('CORE_BRM_013',(s,p,q,t)=>{hit(s,p,t,3);if(!p.hand.length)draw(s,p)},'any');
 act('TTN_079',(s,p,q,t)=>{buff(s,t,2,0);t.castExcess=true},'unit');
 hooks.beforeAttack.push((s,p,q,u,t)=>{if(u.castExcess&&t.uid>=2)u.castBefore=t.hp});
 hooks.attack.push((s,p,q,u,t)=>{
   if(!u.castExcess||t.uid<2||!u.castBefore)return;
   if(t.hp<0)damage(s,q,-t.hp,u);
   delete u.castBefore;
 });
 const companions=['NEW1_032','NEW1_033','NEW1_034'];
 act('CORE_NEW1_031',(s,p)=>summon(s,p,byCode(pickOne(s,companions))),'space');
 act('CORE_AT_062',(s,p)=>many(s,p,'FP1_011',3),'space');
 act('YOG_082',(s,p,q,t)=>{hit(s,p,t,3);p.nextSpellPower=(p.nextSpellPower||0)+2},'any');
 act('WW_812',(s,p)=>crew(p).forEach(v=>v.saddle=(v.saddle||0)+1),'allies');
 act('WW_810',(s,p,q,t)=>{
   const keys=['shield','guard','rush','windfury','elusive','poison','lifesteal','reborn'];
   const k=pickOne(s,keys.filter(x=>!t[x]))||pickOne(s,keys);
   buff(s,t,3,3);bonus(s,t,k);(t.chameleons??=[]).push(keys.indexOf(k)+1);
 },'unit');
 hooks.rattle.push((s,p,q,u)=>{
   if(u.dinos)many(s,p,'UNG_810',u.dinos);
   for(const n of u.chameleons||[])summon(s,p,byCode('WW_810t'+n));
   if(u.saddle)rep(u.saddle,()=>summon(s,p,pick(s,c=>c.hp&&c.cost<=3&&hasType(c,'野兽'))));
 });
 act('BE_554',(s,p,q)=>rep(crew(p).some(t=>belongs(t,'机械'))?2:1,()=>{destroy(s,pickOne(s,crew(q)));hit(s,p,q,3)}));
 act('CORE_OG_211',(s,p)=>companions.forEach(code=>summon(s,p,byCode(code))),'space');
 act('BE_555',(s,p)=>pickFrom(s,p,spell,{castPick:'reload',cheap:8}));
 act('END_014',(s,p,q,t)=>{hit(s,p,t,3);if(!alive(t))buff(s,pickOne(s,crew(p)),3,3)},'foe');
 act('DEEP_002',(s,p)=>summon(s,p,byCode(pickOne(s,['DEEP_002t','DEEP_002t2','DEEP_002t3']))),'space');
 // Shaman.
 act('CORE_BOT_451',(s,p)=>{many(s,p,'BOT_102t',2,{rush:true});p.overload++},'space');
 act('CORE_GIL_836',(s,p)=>pickFrom(s,p,c=>c.hp&&battlecry(c),{castPick:'cry'}));
 act('BE_302',(s,p,q,t)=>{
   hit(s,p,t,2);p.overload++;
   selectUnit(s,p,enemies(q).filter(v=>v!==t&&validTarget(p,v,true)),{castTarget:'shock',title:'选择第二个敌人',n:sd(p,2)})
 },'foe');
 act('TTN_317',(s,p)=>pickFrom(s,p,c=>nature(c)&&spell(c),{castPick:'lightning'}));
 hooks.play.push((s,p,q,c,u,price,t,i,followed)=>{
   if(followed?.some(x=>x.kind.lightning===s.turn))pickFrom(s,p,x=>nature(x)&&spell(x));
 });
 act('CORE_EX1_238',(s,p,q,t)=>{hit(s,p,t,3);p.overload++},'any');
 act('WW_080',(s,p,q,t)=>{heal(s,t,5);pickFrom(s,p,spell)},'any');
 act('BE_842',(s,p,q,t)=>{freeze(s,t);armor(s,p,3);draw(s,p)},'foe');
 act('WW_027',(s,p,q,t)=>{buff(s,t,2,3);const a=card(t.id).tribes;if(a.length)drawCard(s,p,x=>!!x.tribes.length&&(a.includes('全部')||hasType(x,...a)))},'unit');
 act('YOG_522',(s,p)=>{p.castAimed=s.turn});
 act('TTN_830',(s,p)=>{draw(s,p);p.natureTurn=p.turns+1});
 act('CORE_EX1_246',(s,p,q,t)=>transform(s,t,byCode('hexfrog')),'unit');
 act('CORE_LOOT_373',(s,p)=>rep(12,()=>heal(s,pickOne(s,enemies(p).filter(injured)),1)));
 act('TTN_722',(s,p)=>{tempAttack(s,p,3);many(s,p,'TTN_833t',1,{rush:true});p.overload++});
 act('JAIL_EVENT_102',(s,p,q)=>{
   for(const side of [p,q])rep(2,()=>summonAt(s,side,2));
   for(const t of crew(p))transform(s,t,minionAt(s,card(t.id).cost+1));
 });
 act('WW_325',(s,p,q,t)=>hit(s,p,t,4),'unit',{flags:{lifesteal:true},cost:(s,p,i)=>expQuick(s,p,i)?1:byCode('WW_325').cost});
 act('CORE_CS2_053',(s,p)=>nextDraw(s,p,{cost:-3}));
 act('CORE_EX1_259',(s,p,q)=>{aoe(s,p,crew(q),3);p.overload++},'enemies');
 act('DEEP_009',(s,p,q,t)=>{hit(s,p,t,8);expDig(s,p)},'unit');
 act('TTN_831',(s,p,q)=>aoe(s,p,enemies(q),3),null,{cost:(s,p)=>byCode('TTN_831').cost-p.turnCards.filter(id=>nature(card(id))).length});
 act('CORE_AV_107',(s,p)=>pickFrom(s,p,c=>c.hp&&c.cost===8,{castPick:'chill'}),'space');
 act('WW_090',(s,p,q)=>{aoe(s,p,unitList(p,q),6);summon(s,p,byCode('WW_090t'))});
 act('SW_114',(s,p,q,t)=>{
   const n=(p.xLockedMana||0)+p.overload;extraMana(p,p.xLockedMana||0);
   p.xLockedMana=p.overload=0;hit(s,p,t,n)
 },'any');
 act('TSC_631',(s,p)=>rep(3,()=>give(s,p,byCode('TSC_638'+pickOne(s,['','t','t2','t3','t4'])))));
 act('OG_206',(s,p,q,t)=>{hit(s,p,t,4);p.overload++},'unit');
 act('AT_051',(s,p,q)=>{for(const v of unitList(p,q))hit(s,p,v,rng(s)<.5?4:5);p.overload+=2});
 act('DEEP_010',(s,p,q)=>rep(3,()=>aoe(s,p,unitList(p,q),1)),null,{cost:(s,p)=>byCode('DEEP_010').cost-(p.previousCards.some(id=>spell(card(id)))?2:0)});
 // Locations, including independent Fabled companions.
 act('TTN_090',(s,p,q,t)=>rep(4,()=>playFree(s,p,pick(s,spell),false,t)),'any');
 act('CORE_REV_990',(s,p,q,t)=>{damage(s,t,1);buff(s,t,2,0)},'unit');
 act('BE_561',(s,p)=>{const paid=p.armor>=3;if(paid)p.armor-=3;const v=summon(s,p,byCode('BE_561t'));if(paid)buff(s,v,3,3)},'space');
 act('BE_780',(s,p)=>summonAt(s,p,5),'space',{can:(s,p)=>[0,1,2].every(i=>rune(p,i))});
 act('BE_251',(s,p)=>{const c=nextDraw(s,p);if(c&&!c.hp)extraMana(p,2)});
 act('TIME_890t2',(s,p)=>rep(2,()=>summonAt(s,p,8)),'space',{cost:(s,p)=>is(p.weapon,'TIME_890t')?0:10});
 act('TIME_852t3',(s,p)=>{for(const id of p.deaths)if(hasType(card(id),'龙'))summon(s,p,id)},'space');
 for(const suffix of ['','t']){
   act('TIME_211t1'+suffix,(s,p)=>{
     rep(10-p.hand.length,()=>{
       const x=modifyCard(pick(s,spell),{temporary:true});
       if(suffix)hold(s,p,x,{wellSpell:true});else give(s,p,x)
     });
   });
   act('TIME_211t2'+suffix,(s,p,q,t)=>{const v=clone(s,p,t);if(v&&suffix)buff(s,v,v.atk,v.hp)},'ally');
 }
 const greatDragon=c=>c.hp&&c.cost>=5&&hasType(c,'龙');
 act('TIME_436t1',(s,p,q,t,c,u)=>{
   discover(s,p,cards.filter(greatDragon),{castPick:'dragon'});
   if(u)u.id=idOf('TIME_436t2')
 },'space');
 act('TIME_436t2',(s,p)=>discover(s,p,cards.filter(greatDragon),{castPick:'dragon',extra:true}),'space');
 act('TIME_009t1',(s,p)=>sign(p,'restore',3));
 act('TIME_009t2',(s,p)=>sign(p,'shield',3));
 hooks.end.push((s,p)=>{
   for(const x of p.castSigns||[]){
     if(x.mode==='restore')enemies(p).forEach(v=>heal(s,v,4));
     if(x.mode==='shield'){const v=pickOne(s,crew(p));buff(s,v,4,4);bubble(s,v)}
   }
 });
 // Weapons and the hero replacement. Weapons always refer to their current
 // board object, not the card in the deck, when reading attack and durability.
 const readyArmor=(s,p)=>{
   const w=p.weapon;
   if(!is(w,'CORE_LOOT_044'))return;
   if(s.active===p.side)p.atk=Math.max(0,p.atk+p.armor-w.atk);
   w.atk=p.armor;
 };
 reg('BE_000',{flags:{lifesteal:true}});
 act('END_012',(s,p)=>tempAttack(s,p,999999-p.atk));
 act('CORE_GVG_059',(s,p)=>{const v=pickOne(s,crew(p));guard(s,v);bubble(s,v)});
 reg('WC_032',{death:(s,p)=>crew(p).forEach(v=>bubble(s,v))});
 reg('JAM_011',{flags:{windfury:true}});
 reg('CORE_BT_921',{flags:{lifesteal:true}});
 reg('CORE_LOOT_044',{play:readyArmor});
 reg('CORE_BT_781');
 reg('WW_347');
 reg('BE_558');
 reg('TTN_467');
 reg('TTN_736');
 reg('TLC_EVENT_402',{death:(s,p,q)=>unitList(p,q).forEach(t=>destroy(s,t))});
 reg('DEEP_016',{flags:{lifesteal:true,freezeHit:true}});
 reg('CORE_RLK_086',{death:(s,p,q,w)=>{for(const id of w.deadMinions||[])summon(s,p,id)}});
 reg('RLK_516');
 reg('WW_412',{death:(s,p)=>expDig(s,p)});
 reg('CORE_DAL_720',{death:(s,p)=>{const t=pickOne(s,crew(p));if(t)bounce(s,t,p,{cost:-2})}});
 reg('BOT_286',{death:(s,p,q)=>{const t=pickOne(s,crew(p).filter(hasRattle));if(t)rattle(s,p,q,t)}});
 reg('DEEP_014');
 reg('BE_227');
 act('CORE_TRL_111',(s,p)=>{if(p.weapon&&crew(p).some(v=>belongs(v,'野兽')))p.weapon.durability++});
 reg('BE_552');
 reg('WW_813');
 reg('TTN_088',{cost:(s,p)=>byCode('TTN_088').cost-(p.revealed?.length||0)});
 reg('LOOT_222');
 reg('END_016');
 reg('BE_349');
 reg('TTN_725');
 reg('CORE_OG_031',{death:(s,p)=>summon(s,p,byCode('OG_031a'))});
 reg('TIME_890t',{cost:(s,p)=>has(p,'TIME_890')?0:10});
 reg('TIME_209t',{flags:{windfury:true},death:(s,p,q,w)=>shuffleIn(s,p,modifyCard(w.id,{setAtk:w.atk+2}))});
 reg('CORE_EX1_323',{flags:{armor:5,heroSkill:{name:'地狱火！',cost:2,text:'召唤一个6/6的地狱火。',target:'space'}},
   skill:(s,p)=>summon(s,p,byCode('EX1_tk34')),play:(s,p)=>equipWeapon(s,p,byCode('EX1_323w'))});
 hooks.play.push((s,p,q,c,u)=>{if(u&&u.guard&&is(p.weapon,'WW_347'))p.weapon.durability++});
 hooks.step.push(s=>{
   for(const p of s.p){
     readyArmor(s,p);
     const locked=is(p.weapon,'END_012')||is(p.weapon,'CORE_LOOT_044');
     if(locked||p.castNoFace){p.noFace=locked;p.castNoFace=locked}
   }
 });
 hooks.beforeAttack.push((s,p,q,u,t)=>{
   if(p!==u)return;
   if(t.uid>=2&&is(p.weapon,'JAM_011'))statsTo(t,3,3);
   if(is(p.weapon,'TTN_467'))armor(s,p,4);
   if(is(p.weapon,'LOOT_222')&&!p.attackImmune)p.attackImmune=p.castAttackImmune=true;
   if(is(p.weapon,'BE_000'))p.dualDrain=true;
 });
 hooks.damage.push((s,v,n,cause)=>{if(cause?.uid<2&&s.p[cause.side]?.dualDrain)heal(s,s.p[1-cause.side],n)});
 hooks.attack.push((s,p,q,u,t)=>{
   if(p!==u)return;
   if(p.castAttackImmune){delete p.attackImmune;delete p.castAttackImmune}
   delete p.dualDrain;
 });
 hooks.weaponAttack.push((s,p,q,w,t)=>{
   switch(card(w.id)?.code){
     case 'BE_558':p.hp-=5;armor(s,p,5);break;
     case 'TTN_736':expPlague(s,p);break;
     case 'CORE_RLK_086':if(t.uid>=2&&t.hp<=0)(w.deadMinions??=[]).push(t.id);break;
     case 'RLK_516':if(t.uid>=2)damage(s,q,2);break;
     case 'DEEP_014':draw(s,p);break;
     case 'BE_552':give(s,p,byCode('BE_553t'));break;
     case 'WW_813':give(s,p,byCode('CORE_DS1_185'));break;
     case 'END_016':discardAt(s,p,handIndex(s,p,()=>true,1));break;
     case 'BE_349':many(s,p,'BE_349t',2,{rush:true});break;
     case 'TTN_725':damage(s,lowest(s,enemies(q)),3);break;
   }
 });
 hooks.end.push((s,p,q)=>{if(is(p.weapon,'BE_227'))fatigue(s,p.turnCards.some(id=>shadow(card(id)))?q:p)});

 // Neutral quest and event cards.
 act('TLC_EVENT_400',(s,p)=>{
   const x=byCode('TLC_EVENT_400');
   p.sideQuest={code:x.code,id:x.id,name:x.name,n:0,goal:3,label:'0/3',detail:x.text};
   log(s,'quest',p.side,label(p)+'开启「'+x.name+'」',{id:x.id,value:0});
 },null,{flags:{quest:false},can:(s,p)=>!p.sideQuest&&questSlots(p)<5});
 const beastPart=c=>c.hp&&c.cost<=5&&hasType(c,'野兽')&&!c.payloadKind&&c.text&&!zombieExtras.includes(c);
 hooks.play.push((s,p,q,c)=>{
   const task=p.sideQuest;
   if(task?.code!=='TLC_EVENT_400'||!hasType(c,'野兽','亡灵'))return;
   task.n++;task.label=task.n+'/3';
   log(s,'quest',p.side,task.name+' '+task.label,{id:task.id,value:task.n});
   if(task.n<3)return;
   p.sideQuest=null;
   discover(s,p,cards.filter(beastPart),{castPick:'zombie',title:'选择僵尸兽的基础形态'})
 });
 act('TIME_EVENT_999t',(s,p)=>discover(s,p,cards.filter(c=>spell(c)&&c.jobs.includes(p.job))));
 act('CATA_EVENT_110',(s,p)=>{const parts=[idOf('CATA_EVENT_110')];expSplitSoul(s,parts);for(const id of parts)give(s,p,id)});
 const essence=c=>/^CATA_EVENT_110t[2-7]$/.test(c?.code||'');
 for(let n=2;n<=7;n++)act('CATA_EVENT_110t'+n,(s,p,q,t,c,u,i)=>{
   const rest=[];
   if(i>=0){
     while(i>0&&essence(card(p.hand[i-1])))rest.unshift(takeFromHand(p,--i));
     while(essence(card(p.hand[i])))rest.push(takeFromHand(p,i));
   }
   if(n===2)hit(s,p,t,8);
   if(n===3)rep(3,()=>drawCard(s,p,spell));
   if(n===4)extraMana(p,8);
   if(n===5)armor(s,p,12);
   if(n===6)summon(s,p,byCode('CATA_EVENT_110t6t'));
   if(n===7)aoe(s,p,crew(q),4);
   for(const id of rest)playFree(s,p,id,true);
 },n===2?'foe':null);
 // Additional playable products of battlecries, Fabled minions and options.
 act('BE_553t',(s,p,q,t)=>{buff(s,t,2);bonus(s,t,'rush');t.expire=true},(s,p)=>crew(p).filter(v=>belongs(v,'机械')));
 act('DREAM_04',(s,p,q,t)=>bounce(s,t),'unit');
 act('DREAM_05',(s,p,q,t)=>{buff(s,t,5,5);t.nightmare=(t.nightmare||0)|(1<<p.side)},'unit');
 act('DREAM_02',(s,p,q)=>aoe(s,p,[...enemies(q),...enemies(p)].filter(v=>!card(v.id)?.name.includes('伊瑟拉')),5));
 act('GAME_005',(s,p)=>awake(s,p,1));
 act('WW_331t',(s,p,q,t)=>hit(s,p,t,0),'any',{flags:{tradeable:true}});
 act('EX1_277',(s,p,q)=>split(s,p,()=>enemies(q),3));
 act('BE_152t',(s,p,q,t)=>buff(s,t,2,3),'unit');
 act('VAC_917t',(s,p,q,t)=>buff(s,t,1,2),'unit');
 act('EX1_014t',(s,p,q,t)=>buff(s,t,1,1),'unit');
 act('TIME_042t',(s,p,q,t)=>{buff(s,t,1,1);give(s,p,byCode('TIME_042t'))},'unit');
 act('EX1_279',(s,p,q,t)=>hit(s,p,t,10),'any');
 reg('TIME_025t',{castOnDraw:(s,p)=>damage(s,p,3),play:(s,p)=>hit(s,p,p,3)});
 reg('TIME_875t1');
 hooks.weaponAttack.push((s,p,q,w)=>{if(is(w,'TIME_875t1')){drawCard(s,p,c=>c.rarity===3);drawCard(s,q,c=>c.rarity===3)}});
 act('TIME_209t2',(s,p,q,t)=>{tempAttack(s,t,2);t.castHammer=s.turn},'friendly');
 hooks.attack.push((s,p,q,u)=>{if(u.castHammer===s.turn)enemies(q).forEach(v=>damage(s,v,2,u))});
 for(let k=1;k<=6;k++)act('WW_400t'+k,(s,p)=>pickFrom(s,p,c=>c.cost===k));
 act('TTN_920t5',(s,p)=>queue(p,'any',2,s.turn));
 act('TTN_920t6',(s,p,q,t)=>{buff(s,t,3,0);if(!t.stealth)t.temporaryStealth=t.stealth=true},'ally');
 act('TTN_920t7',(s,p,q,t)=>selectUnit(s,p,unitList(p,q).filter(v=>v!==t&&validTarget(p,v,true)),{castTarget:'swap',first:t.uid,title:'交换属性值'}),'unit');
 act('TTN_920t8',(s,p,q,t)=>{guard(s,t);bubble(s,t)},'unit');
 act('TTN_920t9',(s,p,q,t)=>bounce(s,t),'unit');
 act('TTN_920t10',(s,p,q,t)=>hit(s,p,t,3),'any');
 // Choices only carry primitive data. Recheck board targets and deck
 // membership when an earlier queued decision has already changed them.
 hooks.choose.push((s,p,ch,c)=>{
   const q=s.p[1-p.side];
   if(ch.castTarget){
     const t=entity(s,ch.uid);
     if(!alive(t))return true;
     if(ch.castTarget==='consume')destroy(s,t);
     else if(ch.castTarget==='swap'){
       const a=entity(s,ch.first);if(!alive(a))return true;
       const atk=t.atk,hp=t.hp;statsTo(t,a.atk,a.hp);statsTo(a,atk,hp)
     }else{
       damage(s,t,ch.n);
       if(ch.castTarget==='bomb')selectUnit(s,p,unitList(p,q).filter(v=>v.uid!==ch.first&&v!==t&&validTarget(p,v,true)),{castTarget:'last',title:'再造成1点伤害',n:ch.n-1})
     }
     return true
   }
   if(!ch.castPick)return;
   switch(ch.castPick){
     case 'zombie':{
       const parts=shuffle(zombieExtras.filter(x=>x.id!==c.id),s);
       const options=parts.map(x=>makeAssembly(c,x,'zombie',{cost:-3}));
       discover(s,p,options,{castPick:'zombieBody',first:c.id,zombieParts:parts.map(x=>x.id),four:true,title:'拼合僵尸兽'});
       break;
     }
     case 'zombieBody':{
       if(ch.zombieParts){give(s,p,c);break}
       const base=card(ch.first),patch={atk:c.atk,hp:c.hp,cost:c.cost-3};
       for(const key of Object.keys(keywords))if(c[key])patch[key]=true;
       give(s,p,modifyCard(base,patch));break;
     }
     case 'cactus':give(s,p,c);summon(s,p,modifyCard(c,{setAtk:1,setHp:2}));break;
     case 'pendant':takeCard(s,p,c);heal(s,p,c.cost);break;
     case 'naga':give(s,p,ch.cheap?modifyCard(c,{cost:-1}):c);break;
     case 'shuffleSpell':{
       give(s,p,c);
       const id=modifyCard(c,{setCost:c.cost});
       (p.castOnPick??=[]).push(id,id);p.deck.push(id,id);shuffle(p.deck,s);shuffled(s,p,2);break;
     }
     case 'taunt':give(s,p,modifyCard(c,{atk:1,hp:2}));break;
     case 'frack':{
       const a=p.deck.splice(0,3),i=a.indexOf(c.id);
       if(i!==-1)take(s,p,a.splice(i,1)[0]);
       for(const id of a)destroySpell(s,p,q,card(id));
       break;
     }
     case 'rune':give(s,p,spend(p,3)?modifyCard(c,{atk:1,hp:1}):c);break;
     case 'north':takeCard(s,p,c);if(c.spellSchool==='FROST')freeze(s,pickOne(s,crew(q)));break;
     case 'fossil':discover(s,p,pool(p,x=>x.hp&&hasType(x,'亡灵')),{castPick:'swapFossil',first:c.id});break;
     case 'swapFossil':{
       const a=card(ch.first);
       give(s,p,modifyCard(a,{setAtk:c.atk,setHp:c.hp}));give(s,p,modifyCard(c,{setAtk:a.atk,setHp:a.hp}));break
     }
     case 'disc':if(c.code==='BE_250t2'&&p.deck.length)take(s,p,p.deck.shift());else draw(s,p);break;
     case 'station':takeCard(s,p,c,{atk:2,hp:1});break;
     case 'potion':{
       const i=p.hand.findIndex(id=>/^RLK_570t[1-5]$/.test(card(id).code));
       if(i<0)give(s,p,c);
       else{
         const key=[card(p.hand[i]).code.slice(-1),c.code.slice(-1)].sort().join('');
         p.hand[i]=idOf(potion(mix[key]));
       }
       break;
     }
     case 'reload':{
       if(give(s,p,modifyCard(c,{cost:-ch.cheap}))&&c.cost<ch.cheap&&p.hand.length<10)
         pickFrom(s,p,spell,{castPick:'reload',cheap:ch.cheap-c.cost});
       break;
     }
     case 'cry':give(s,p,modifyCard(c,{cost:-1}));break;
     case 'lightning':hold(s,p,c,{lightning:s.turn});break;
     case 'chill':freeze(s,summon(s,p,c));break;
     case 'dragon':summon(s,p,c);if(ch.extra)give(s,p,c);break;
   }
   return true;
 });

}

function expSplitSoul(s,pile){
 const soul=byCode('CATA_EVENT_110').id;
 if(!pile.includes(soul))return;
 for(let i=pile.length-1;i>=0;i--)if(pile[i]===soul){
   const ids=[2,3,4,5,6,7].map(n=>byCode('CATA_EVENT_110t'+n).id);
   pile.splice(i,1,...ids);
 }
 shuffle(pile,s);
}
