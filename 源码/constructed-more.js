// 猎人、法师、圣骑士的构筑牌和衍生牌。保留竞技场已注册的武器、迷你和关键词规则。
{
 const C=byCode,code=i=>card(i)?.code,pick=pickOne;
 const regAll=(keys,ef)=>{for(const k of keys.split(' '))if(C(k))reg(k,{...effects[C(k).id],...ef})};
 const play=(keys,fn,target=null)=>regAll(keys,{play:fn,target});
 const battle=(keys,fn,target=null)=>play(keys,(s,p,q,t,b,u)=>{if(u)fn(s,p,q,u,t)},target);
 const death=(keys,fn)=>regAll(keys,{death:fn}),end=(keys,fn)=>regAll(keys,{end:fn});
 const list=keys=>keys.split(' ').map(C).filter(Boolean);
 const each=(n,fn)=>{for(let i=0;i<Math.min(100,n);i++)fn(i)};
 const many=(s,p,k,n)=>each(Math.min(n,openSlots(p)),()=>summon(s,p,C(k)));
 const matching=(s,test)=>{const a=constructedPool(s.constructed).filter(test);return a.length?a:cards.filter(test)};
 const rand=(s,test)=>pick(s,matching(s,test));
 const minion=c=>!!c?.hp,spell=c=>c?.type==='spell',secret=c=>!!c?.secret;
 const beast=c=>minion(c)&&hasType(c,'野兽'),dragon=c=>minion(c)&&hasType(c,'龙'),mech=c=>minion(c)&&hasType(c,'机械');
 const holy=c=>spell(c)&&c.spellSchool==='HOLY';
 const all=(p,q)=>[...crew(p),...crew(q)],mass=(s,targets,n,src)=>targets.forEach(t=>damage(s,t,n,src));
 const tempRush=u=>{if(u){u.rush=true;if(u.fresh&&!u.attacks)u.ready=true}};
 const slots=(p,pred)=>p.hand.map((id,i)=>pred(card(id))?i:-1).filter(i=>i>=0);
 const improve=(s,p,pred,patch,deck=false)=>{
   for(const i of slots(p,pred))modifyHand(s,p,i,patch);
   if(deck)p.deck=p.deck.map(i=>pred(card(i))?modifyCard(i,patch):i)
 };
 const recruit=(s,p,pred,fromHand=false)=>{
   if(!openSlots(p))return;
   const zone=fromHand?p.hand:p.deck;
   const i=pick(s,zone.map((id,i)=>pred(card(id))?i:-1).filter(i=>i>=0));
   if(i!=null)return summonFrom(s,p,fromHand?'hand':'deck',fromHand?takeFromHand(p,i):zone.splice(i,1)[0])
 };
 const statCopy=(s,p,t,patch={})=>{
   if(!alive(t))return;
   const v=summon(s,p,t.id);if(!v)return;
   Object.assign(v,JSON.parse(JSON.stringify(t)),{uid:v.uid,side:p.side,attacks:0,fresh:true,ready:!!(t.rush||t.haste)},patch);return v
 };
 const printed=(s,p,k)=>p.history.some(id=>code(id)===k),oneLife=t=>{if(alive(t))t.hp=t.maxHp=1};
 const handlers={};
 hooks.choose.unshift((s,p,ch,c)=>{
   if(!ch.mEffect||!handlers[ch.mEffect])return false;
   handlers[ch.mEffect](s,p,s.p[1-p.side],ch,c,entity(s,ch.uid));return true
 });
 // Explicit sources, including historical prints and other classes. A
 // normal class Discover must not be applied again after this selection.
 const outside=(p,c)=>!c.jobs.includes(p.job)&&!c.jobs.includes('中立');
 const different=(p,test=()=>true)=>generatedCards(p,c=>outside(p,c)&&test(c));
 const rivalCards=(p,q,test=()=>true)=>generatedCards(p,c=>c.jobs.includes(q.job)&&test(c));
 const grant=(s,p,options,count=1,patch)=>{
   if(options.length)each(count,()=>{
     const c=pick(s,options);give(s,p,patch?modifyCard(c,patch):c)
   })
 };
 death('ETC_349',(s,p)=>summon(s,p,pick(s,pastCards(c=>minion(c)&&c.cost===5))));
 battle('GIL_549',(s,p)=>grant(s,p,pastCards(c=>minion(c)&&c.rarity===3)));
 play('NX2_001',(s,p)=>grant(s,p,pastCards(c=>spell(c)&&c.jobs.includes('法师')),2,{cost:-2}));
 battle('VAC_336',(s,p)=>discover(s,p,pastCards(c=>c.type==='hero'&&outside(p,c))));
 function castTraps(s,p,options,n,temporary=false){
   for(const c of shuffle(options.slice(),s)){
     if(questSlots(p)>=5||n===0)break;
     if(setSecret(s,p,c,temporary))n--
   }
 }
 play('WON_040',(s,p)=>castTraps(s,p,pastCards(secret),5,true));
 battle('WON_053',(s,p)=>discover(s,p,C('WON_053').links.map(C).filter(c=>c?.type==='location'&&c.playable)));
 play('WON_053t',(s,p,q,t)=>{
   if(t)for(const v of all(p,q))if(v.atk<t.atk)destroy(s,v)
 },'unit');
 play('WON_053t2',(s,p)=>{
   const v=summon(s,p,pick(s,generatedCards(p,c=>minion(c)&&c.cost===3)));
   if(v)v.ready=v.haste=true
 },'space');
 play('WON_053t3',(s,p)=>p.runiBattlecry=s.turn);
 play('WON_053t4',(s,p)=>castTraps(s,p,generatedCards(p,c=>secret(c)&&c.jobs.includes('圣骑士')),3));
 play('WON_053t5',(s,p)=>grant(s,p,generatedCards(p,dragon),2,{atk:2,hp:2}));
 play('WON_053t6',(s,p)=>{
   const a=p.hand.length;draw(s,p);const b=p.hand.length;draw(s,p);
   if(b===a||p.hand.length===b)return;
   const ca=card(p.hand[a]),cb=card(p.hand[b]);
   if(ca&&cb){modifyHand(s,p,a,{setCost:cb.cost});modifyHand(s,p,b,{setCost:ca.cost})}
 });
 play('WON_053t7',(s,p,q,t)=>{
   const v=statCopy(s,p,t,{cantAttack:true,ready:false});
   if(v){buff(s,v,0,3);guard(s,v)}
 },'ally');
 battle('CORE_WON_145 WON_145',(s,p)=>{
   const pack=shuffle(formatCards('标准').filter(c=>!matchesCode(c,'WON_145')),s).slice(0,5);
   if(!pack.some(c=>c.rarity>0))pack[0]=pick(s,formatCards('标准').filter(c=>c.rarity>0&&!matchesCode(c,'WON_145')));
   for(const c of pack)playFree(s,p,c)
 });
 battle('WORK_043',(s,p)=>{
   const source=c=>c.printSet||c.set,used=new Set();
   for(let n=0;n<3&&openSlots(p);n++){
     const c=pick(s,p.deck.map(card).filter(v=>minion(v)&&source(v)&&!used.has(source(v))));
     if(!c)break;
     used.add(source(c));summonFrom(s,p,'deck',p.deck.splice(p.deck.indexOf(c.id),1)[0])
   }
 });
 // These event cards can appear as generated prints, not in collection
 // slots. Exclude the event's tokens, alternate options and this source.
 battle('TOT_056',(s,p)=>grant(s,p,library.filter(c=>/^TOT_\d+$/.test(c.code)&&c.code!=='TOT_056'&&c.playable)));
 play('TOT_341',(s,p)=>discover(s,p,pastCards(spell,'法师'),{mEffect:'repeatPast'}));
 handlers.repeatPast=(s,p,q,ch,c)=>{
   if(give(s,p,c))followCard(s,p,p.hand.length-1,{returnPast:true})
 };
 hooks.play.push((s,p,q,c,u,price,t,index,followed)=>{
   if(spell(c)&&followed?.some(mark=>mark.kind?.returnPast))give(s,p,C('TOT_341'))
 });
 battle('GIL_827',(s,p,q)=>grant(s,p,rivalCards(p,q)));
 play('GIL_696',(s,p,q)=>grant(s,p,rivalCards(p,q)));
 death('OG_330 WON_317',(s,p,q)=>grant(s,p,rivalCards(p,q)));
 battle('BRM_030',(s,p,q)=>grant(s,p,rivalCards(p,q,spell),2));
 battle('ETC_103',(s,p,q)=>{
   const held=new Set(q.deck.map(i=>card(i).name));
   discover(s,p,rivalCards(p,q,c=>spell(c)&&!held.has(c.name)))
 });
 battle('ICC_811',(s,p,q)=>{
   const candidates=rivalCards(p,q,spell);
   if(candidates.length)for(const i of slots(p,spell))p.hand[i]=pick(s,candidates).id
 });
 play('UNG_856',(s,p,q)=>discover(s,p,rivalCards(p,q)));
 play('ULD_328',(s,p)=>grant(s,p,different(p,spell),2));
 play('CATA_202',(s,p)=>grant(s,p,different(p,c=>c.mechanics?.includes('SHATTER'))));
 regAll('CATA_786',{spell:(s,p,q,u,c)=>{
   if(s.freeDepth)return;
   const options=different(p,x=>spell(x)&&x.cost===c.cost);
   if(options.length)playFree(s,p,pick(s,options))
 }});
 regAll('MAW_018',{can:(s,p)=>canSet(p,C('MAW_018')),play:(s,p)=>setSecret(s,p,C('MAW_018'))});
 hooks.start.push((s,p)=>{
   const i=p.secrets?.findIndex(v=>code(v)==='MAW_018');
   if(!(i>=0))return;
   const id=p.secrets.splice(i,1)[0];log(s,'reveal',p.side,'奥秘「伪证」触发',{id});
   discover(s,p,different(p,c=>secret(c)&&canSet(p,c)),{mEffect:'outsideSecret'})
 });
 handlers.outsideSecret=(s,p,q,ch,c)=>setSecret(s,p,c);
 // Distinguish an unrestricted Discover from a class-limited one.
 const classCards=(p,fn)=>generatedCards(p,c=>jobMatch(c,p.job)&&fn(c));
 const schoolSet=new Set(['FIRE','FROST','NATURE']);
 const deathrattlePrint=c=>c.mechanics?.includes('DEATHRATTLE');
 const cheaper=(s,p,options,n)=>discover(s,p,options,{mode:'aModified',change:{cost:-n}});
 play('AV_710',(s,p)=>cheaper(s,p,different(p,c=>minion(c)&&deathrattlePrint(c)),2));
 regAll('BT_188',{spell:(s,p,q,u,c)=>{
   if(c.secret)discover(s,p,generatedCards(p,v=>secret(v)&&!v.jobs.some(job=>c.jobs.includes(job))))
 }});
 battle('CFM_321 WON_331 CFM_649 WON_130',(s,p,q,u)=>{
   const jobs=card(u.id).jobs;
   discover(s,p,generatedCards(p,c=>c.jobs.some(job=>jobs.includes(job))))
 });
 play('YOD_025',(s,p)=>each(2,()=>discover(s,p,generatedCards(p,c=>c.jobs.includes('术士')))));
 play('DAL_608',(s,p)=>discover(s,p,classCards(p,c=>spell(c)&&c.cost<=3&&c.code!=='DAL_608')));
 battle('BOT_539',(s,p)=>discover(s,p,classCards(p,c=>spell(c)&&c.cost>=5)));
 battle('SW_059',(s,p)=>cheaper(s,p,classCards(p,mech),1));
 battle('SW_065',(s,p)=>{
   const included=new Set((p.startingCards||[]).map(i=>card(i).name));
   discover(s,p,classCards(p,c=>spell(c)&&!included.has(c.name)))
 });
 battle('LOE_006 WON_056',(s,p)=>cheaper(s,p,classCards(p,deathrattlePrint),1));
 battle('ULD_309',(s,p)=>cheaper(s,p,classCards(p,c=>c.code!=='ULD_309'),1));
 battle('WON_116',(s,p)=>discover(s,p,classCards(p,c=>minion(c)&&c.guard),{mEffect:'guardArmor'}));
 handlers.guardArmor=(s,p,q,ch,c)=>{give(s,p,c);armor(s,p,c.cost)};
 battle('MIS_006',(s,p,q,u)=>cheaper(s,p,classCards(p,c=>minion(c)&&hasType(c,'亡灵')),u.atk));
 battle('TRL_077',(s,p)=>discover(s,p,classCards(p,c=>minion(c)&&battlecry(c)&&c.code!=='TRL_077'),
   {mode:'aModified',change:{setAtk:1,setHp:1,setCost:1}}));
 battle('SW_400',(s,p)=>{if(p.quest||p.sideQuest)discover(s,p,classCards(p,spell))});
 battle('BT_115 NX2_003',(s,p,q,u)=>{
   if(p.previousCards.some(i=>spell(card(i))))discover(s,p,classCards(p,is(u,'BT_115')?spell:c=>minion(c)&&hasType(c,'元素')))
 });
 regAll('BT_022',{spell:(s,p,q,u,c)=>{if(c.secret)discover(s,p,classCards(p,spell))}});
 battle('UNG_011 GIL_116 ETC_028',(s,p,q,u)=>{
   if(!is(u,'ETC_028')||crew(p).length===1)discover(s,p,classCards(p,c=>secret(c)&&canSet(p,c)),{mEffect:'outsideSecret'})
 });
 battle('UNG_088',(s,p)=>discover(s,p,classCards(p,spell),{mEffect:'autoSpell'}));
 handlers.autoSpell=(s,p,q,ch,c)=>playFree(s,p,c);
 play('TIME_446',(s,p)=>{
   discover(s,p,generatedCards(p,c=>minion(c)&&c.cost>=5&&hasType(c,'恶魔')));
   if(!p.deck.some(i=>minion(card(i))))p.rampartDiscount=true
 });
 hooks.cost.push((s,p,c,n)=>p.rampartDiscount&&minion(c)?1:n);
 hooks.play.push((s,p,q,c)=>{if(p.rampartDiscount&&minion(c))delete p.rampartDiscount});
 battle('JAIL_123',(s,p)=>discover(s,p,classCards(p,c=>spell(c)&&c.cost>=5),{mEffect:'doubleSpell'}));
 handlers.doubleSpell=(s,p,q,ch,c)=>{
   if(give(s,p,c))followCard(s,p,p.hand.length-1,{wellSpell:true})
 };
 play('TOY_374',(s,p)=>{
   const options=classCards(p,c=>minion(c)&&c.cost===3);
   each(p.deck.some(i=>minion(card(i)))?1:2,()=>discover(s,p,options,{mEffect:'summonPick'}))
 },'space');
 handlers.summonPick=(s,p,q,ch,c)=>summon(s,p,c);
 play('AV_333',(s,p)=>discover(s,p,p.deaths.filter(i=>beast(card(i))),{mEffect:'summonPick'}),'space');
 play('TSC_772',(s,p)=>{
   discover(s,p,classCards(p,c=>spell(c)&&schoolSet.has(c.spellSchool)));
   if(p.deck.length<60){p.deck.unshift(C('TSC_772t').id);deckArrival(s,p,1,'bottom','choice')}
 });
 play('TSC_772t',(s,p)=>{
   for(const key of schoolSet)grant(s,p,generatedCards(p,c=>spell(c)&&c.jobs.includes(p.job)&&c.spellSchool===key))
 });
 battle('TSC_643',(s,p)=>{if(card(s.source.playedId)?.handActive)discover(s,p,classCards(p,spell))});
 battle('BOT_419',(s,p)=>{if(crew(p).some(v=>card(v.id).name==='树人'))discover(s,p,classCards(p,spell))});
 battle('DRG_086',(s,p,q,u)=>discover(s,p,classCards(p,dragon),{mEffect:'mHatch',uid:u.uid}));
 handlers.mHatch=(s,p,q,ch,c,v)=>{if(alive(v))v.mHatch=c.id};
 death('DRG_086',(s,p,q,u)=>{if(u.mHatch)summon(s,p,u.mHatch)});
 play('YOD_023',(s,p)=>{
   const lackeys=C('YOD_023').links.map(C).filter(c=>c?.name.endsWith('跟班'));
   const options=[pick(s,lackeys),pick(s,classCards(p,mech)),pick(s,classCards(p,dragon))];
   discover(s,p,options,{four:true})
 });
 battle('ULD_209',(s,p)=>{
   const known=shuffle(classCards(p,spell),s).slice(0,2);
   discover(s,p,[...known,C('ULD_209t')],{four:true,mEffect:'mystery'})
 });
 handlers.mystery=(s,p,q,ch,c)=>give(s,p,c.code==='ULD_209t'?pick(s,classCards(p,spell)):c);
 play('UNG_922',(s,p)=>p.deck=p.deck.map(()=>C('UNG_922t1').id));
 play('UNG_922t1',(s,p)=>discover(s,p,classCards(p,()=>true)));
 battle('ONY_019',(s,p)=>discover(s,p,classCards(p,c=>c.mechanics?.includes('CHOOSE_ONE')),{mEffect:'chooseBoth'}));
 handlers.chooseBoth=(s,p,q,ch,c)=>{if(give(s,p,c))followCard(s,p,p.hand.length-1,{twoPaths:true})};
 const recurring=(s,p)=>discover(s,p,classCards(p,c=>spell(c)&&c.cost>=1),{mEffect:'repeatThisTurn'});
 battle('SCH_507',(s,p)=>recurring(s,p));
 handlers.repeatThisTurn=(s,p,q,ch,c)=>{if(give(s,p,c))followCard(s,p,p.hand.length-1,{mRepeat:s.turn})};
 hooks.play.push((s,p,q,c,u,price,t,index,followed)=>{
   if(spell(c)&&followed?.some(mark=>mark.kind?.mRepeat===s.turn))recurring(s,p)
 });
 // 猎人。剩余肢节数属于熔喉本人，沉默、变形和死亡将停止后续补位。
 play('CATA_554',(s,p,q,t)=>{
   oneLife(t);
   if(holds(p,dragon))selectUnit(s,p,crew(q).filter(v=>v!==t&&validTarget(p,v,true)),{mEffect:'oneLife',title:'再选择一个敌方随从'})
 },'enemy');
 handlers.oneLife=(s,p,q,ch,c,v)=>oneLife(v);
 play('JAIL_877',(s,p)=>summon(s,p,C('JAIL_877t')),'space');
 death('JAIL_877t',(s,p)=>draw(s,p));
 play('CATA_557',(s,p,q,t)=>mass(s,printed(s,p,'CATA_557')?enemies(q):[t],sd(p,3)),(s,p,q)=>printed(s,p,'CATA_557')?null:[p,q,...all(p,q)]);
 death('JAIL_878',(s,p)=>summon(s,p,rand(s,c=>c.cost===1&&xRattle(c))));
 const rattlers=(s,p)=>crew(p).filter(hasRattle);
 play('JAIL_395 ICC_052',(s,p,q,t)=>{if(alive(t))rattle(s,p,q,t)},rattlers);
 play('GVG_026',(s,p,q)=>rattlers(s,p).forEach(v=>{if(alive(v))rattle(s,p,q,v)}));
 const supply=(s,p)=>each(3,()=>drawWhere(s,p,minion)),reinforce=(s,p)=>improve(s,p,minion,{atk:2,hp:2});
 play('CATA_820',(s,p)=>{supply(s,p);reinforce(s,p)});
 play('CATA_820t',supply);play('CATA_820t2',reinforce);
 battle('CATA_552 CATA_552t',(s,p,q,u,t)=>damage(s,t,u.atk,u),'any');
 battle('CATA_553 CATA_553t',(s,p)=>{p.mDragons=true;crew(p).filter(v=>belongs(v,'龙')).forEach(tempRush)});
 const limbs=list('CATA_550t CATA_550t2 CATA_550t3 CATA_550t4 CATA_550t5 CATA_550t6');
 const refill=(s,p,u)=>{
   while(u.mLimbs>0&&openSlots(p)&&alive(u)&&!u.silenced){
     const part=limbs[(99-u.mLimbs--)%limbs.length];
     if(!summon(s,p,part))break
   }
 };
 for(const limb of limbs)death(limb.code,(s,p)=>buff(s,pick(s,crew(p)),2,0));
 play('WC_007',(s,p,q,t)=>{t.poison=true},(s,p)=>crew(p).filter(v=>belongs(v,'野兽')));
 // BAR_801、DS1_184 等重印沿用构筑注册表已绑定的核心版效果。
 battle('NX2_014',(s,p)=>drawWhere(s,p,c=>spell(c)&&c.cost===1));
 end('JAM_001',(s,p)=>drawWhere(s,p,secret));
 ['ETC_207','ETC_207t','ETC_207t2'].forEach((k,i,a)=>play(k,(s,p)=>{
   summon(s,p,C('CS2_127'));if(a[i+1])give(s,p,C(a[i+1]))
 },'space'));
 const seeds=list('REV_360t REV_360t1 REV_360t2');
 const wildSeed=(s,p,c)=>summon(s,p,c,seeds.indexOf(c)+1);
 battle('REV_360',(s,p)=>wildSeed(s,p,pick(s,seeds)));
 hooks.awaken.push((s,p,q,u)=>{if(is(u,'REV_360t2'))equipWeapon(s,p,C('REV_360t4'))});
 play('REV_361',(s,p)=>{
   for(const c of shuffle(seeds.slice(),s).slice(0,2))wildSeed(s,p,c);
   for(const v of p.board.slice())if(v.dormant&&seeds.some(c=>is(v,c.code))&&--v.wakeTurns<=0)awaken(s,v)
 },'space');
 battle('LEG_CS3_015',(s,p)=>discover(s,p,p.deck.filter(id=>beast(card(id)))));
 play('DAL_377',(s,p)=>discover(s,p,p.graves.filter(v=>xRattle(card(v.id))).map(v=>v.id),{mEffect:'nineLives'}));
 handlers.nineLives=(s,p,q,ch,c)=>{give(s,p,c);const u=p.graves.find(v=>sameCard(v.id,c));if(u)rattle(s,p,q,{...u})};
 end('AT_063t',(s,p,q,u)=>mass(s,enemies(q),1,u));
 play('GIL_828',(s,p,q,t)=>{
   buff(s,t,3,3);const n=Math.min(3,Math.max(0,60-p.deck.length));
   each(n,()=>p.deck.push(modifyCard(t.id,{atk:3,hp:3})));shuffleDeck(s,p,n)
 },(s,p,q)=>all(p,q).filter(v=>belongs(v,'野兽')));
 battle('JAIL_831',(s,p)=>discover(s,p,(p.constructed?.side?.JAIL_831||[]).map(id=>modifyCard(id,{cost:-3})),{title:'发现一张私藏的野兽牌'}));
 battle('ETC_836',(s,p,q)=>each(10-q.hand.length,()=>give(s,q,C('EX1_014t'))));
 battle('BT_214',(s,p)=>each(3,()=>recruit(s,p,beast,true)));
 play('ETC_208',(s,p)=>shuffle(p.deaths.filter(id=>beast(card(id))&&card(id).cost>=5),s).forEach(id=>summonFrom(s,p,'grave',id)),'space');
 play('EX1_544',(s,p,q)=>{for(const u of all(p,q))u.stealth=false;q.secrets=[];draw(s,p)});
 hooks.summon.push((s,p,q,u)=>{
   if(!s.constructed)return;
   if(p.mDragons&&belongs(u,'龙'))tempRush(u);
   if(is(u,'CATA_550')){u.mLimbs=99;refill(s,p,u)}
 });
 // TTN_078 的召唤触发及 WW_430 的减费已经由 exp-units.js 处理。
 hooks.weaponAttack.push((s,p,q,w)=>{
   if(!s.constructed)return;
   if(is(w,'RLK_828')){improve(s,p,minion,{atk:1,hp:1},true);crew(p).forEach(v=>buff(s,v,1,1))}
 });
 hooks.play.push((s,p,q,c)=>{
   if(!s.constructed||!dragon(c))return;
   for(let i=0;i<p.hand.length;i++){
     const cur=card(p.hand[i]);
     if(!['CATA_551','CATA_552','CATA_553'].includes(cur.code))continue;
     const base=C(cur.code),up=C(cur.code+'t');
     p.hand[i]=modifyCard(up,{atk:cur.atk-base.atk,hp:cur.hp-base.hp,cost:cur.cost-base.cost})
   }
 });
 // 法师。额外法伤附在具体的卡上，魔网升级则由玩家在整场对局中保留。
 const mageSecret=c=>secret(c)&&c.jobs.includes('法师');
 const localSpell=(p,c)=>spell(c)&&(c.jobs.includes(p.job)||c.jobs.includes('中立'));
 const offerKey=(s,p)=>{
   const options=shuffle(matching(s,c=>localSpell(p,c)&&c.code!=='JAIL_319'),s).slice(0,3);
   if(options.length)discover(s,p,[...options,C('JAIL_319t')],{mEffect:'key',four:true,title:'发现一张法术牌，或刷新选项'})
 };
 play('JAIL_319',offerKey);
 handlers.key=(s,p,q,ch,c)=>{
   if(c.code!=='JAIL_319t')return give(s,p,c);
   if(rng(s)<.2)damage(s,p,5,{uid:p.uid,side:p.side,id:C('JAIL_319').id});
   if(alive(p))offerKey(s,p)
 };
 battle('CATA_484',(s,p)=>discover(s,p,generatedCards(p,c=>spell(c)&&c.cost===1)));
 play('CATA_485',(s,p,q,t)=>{damage(s,t,sd(p,2));damage(s,pick(s,crew(q)),sd(p,1))},'any');
 play('JAIL_312',(s,p)=>each(3,()=>give(s,p,C('EX1_277'))));
 const ley=list('MEND_504 MEND_500 MEND_502');
 const add=(p,k,n=1)=>p[k]=(p[k]||0)+n;
 battle('MEND_506',(s,p)=>add(p,'mLeyPower'));
 battle('MEND_501',(s,p)=>add(p,'mLeyCost'));
 death('MEND_501',(s,p)=>give(s,p,pick(s,ley)));
 battle('MEND_503',(s,p)=>add(p,'mLeyRepeat'));
 const leySpell=(k,fn,target=null)=>play(k,(s,p,q)=>each(1+(p.mLeyRepeat||0),()=>fn(s,p,q,p.mLeyPower||0)),target);
 leySpell('MEND_504',(s,p,q,n)=>draw(s,p,1,{cost:-1-n}));
 leySpell('MEND_500',(s,p,q,n)=>{
   const t=pick(s,crew(q));if(!t)return;
   // 迸发魔网的卡牌标签 ImmuneToSpellpower 只允许魔网本身的升级生效。
   const life=t.hp,dealt=damage(s,t,4+n);
   if(dealt>life)damage(s,q,dealt-life)
 },'enemies');
 leySpell('MEND_502',(s,p,q,n)=>summon(s,p,rand(s,c=>minion(c)&&c.cost===6+n)),'space');
 play('MEND_505',(s,p)=>{
   ley.forEach(c=>give(s,p,c));
   discover(s,p,list('MEND_505t MEND_505t2 MEND_505t3'),{mode:'buff',four:true,mEffect:'ley',title:'选择一项魔网升级'})
 });
 handlers.ley=(s,p,q,ch,c)=>{
   if(c.code==='MEND_505t')add(p,'mLeyRepeat');
   if(c.code==='MEND_505t2')add(p,'mLeyCost',2);
   if(c.code==='MEND_505t3')add(p,'mLeyPower',2)
 };
 for(const c of library)if(spell(c)&&c.formats&&!c.payloadKind)c.payloadKind='spellBonus';
 battle('CATA_458',(s,p)=>improve(s,p,c=>c.payloadKind==='spellBonus',c=>({payload:(c.payload||0)+1}),true));
 const surge=(s,p,q,t)=>damage(s,t,sd(p,4)),wave=(s,p,q)=>mass(s,enemies(q),sd(p,2));
 play('CATA_489',(s,p,q,t)=>{surge(s,p,q,t);wave(s,p,q)},'any');
 play('CATA_489t',surge,'any');play('CATA_489t2',wave);
 battle('JAIL_321',(s,p)=>{
   if(!p.turnCards.some(i=>spell(card(i))))return;
   // 标准内置套牌没有可直接携带的法师奥秘，从现有的标准核心牌中补足。
   const a=library.filter(c=>mageSecret(c)&&!c.generatedOnly&&c.collectible&&effects[c.id]?.play&&
     (s.constructed==='狂野'||c.constructedPool?.includes('标准')||['CORE','CORE_HIDDEN','TIME_TRAVEL'].includes(c.set)));
   each(2,()=>{const c=pick(s,a.filter(c=>canSet(p,c)));if(c)setSecret(s,p,c)})
 });
 play('CATA_452',(s,p)=>summon(s,p,C('CATA_452t')),'space');
 play('CFM_021',(s,p,q,t)=>freeze(s,t),'foe');
 play('GIFT_02',(s,p)=>discover(s,p,list('CS2_024 CORE_CS2_023 CORE_CS2_029').map(c=>modifyCard(c,{temporary:true}))));
 play('SCH_235',(s,p,q)=>each(3,()=>{
   const v=pick(s,crew(q));if(!v)return;
   const n=card(v.id).cost-1;
   if(n>=0)transform(s,v,rand(s,c=>minion(c)&&c.cost===n))
 }),'enemies');
 play('BAR_546',(s,p)=>add(p,'zFire'));
 play('ETC_532',(s,p)=>discover(s,p,p.history.filter(i=>spell(card(i))&&code(i)!=='ETC_532')));
 play('TOY_037',(s,p)=>discover(s,p,matching(s,c=>secret(c)&&c.jobs.includes(p.job)).map(c=>modifyCard(c,{setCost:1}))));
 play('ETC_206',(s,p)=>{
   discover(s,p,matching(s,c=>localSpell(p,c)&&c.code!=='ETC_206').map(c=>modifyCard(c,{cost:-1})));
   if(!p.mana)add(p,'mFinale')
 });
 battle('RLK_547',(s,p)=>discover(s,p,generatedCards(p,spell),{mode:'aModified',change:{cost:-1}}));
 play('BOT_600',(s,p,q)=>{draw(s,p,2);draw(s,q,2)});
 battle('UNG_020',(s,p)=>drawWhere(s,p,secret));
 play('ULD_726',(s,p)=>drawWhere(s,p,secret,{setCost:0}));
 play('MIS_302',(s,p,q,t)=>{freeze(s,t);statCopy(s,p,t,{frozen:true})},'unit');
 play('CS2_026',(s,p,q)=>crew(q).forEach(v=>freeze(s,v)));
 play('REV_504',(s,p)=>p.zReduce=true);
 play('SCH_352',(s,p)=>crew(p).forEach(v=>give(s,p,modifyCard(v.id,{setCost:1,setAtk:1,setHp:1}))));
 battle('TSC_087',(s,p)=>{
   const a=s.source?.followed?.find(r=>r.kind?.mSivara)?.kind.mSivara;
   if(a?.length===3)a.forEach(id=>give(s,p,id))
 });
 battle('BAR_748',(s,p,q,u)=>crew(q).forEach(v=>v.frozen?damage(s,v,4,u):freeze(s,v)));
 battle('BAR_544',(s,p,q)=>enemies(q).forEach(v=>triggerSkill(s,p,v)));
 battle('DRG_322',(s,p)=>{if(holds(p,dragon))p.mFreeSpell=true});
 battle('WORK_063',(s,p)=>{
   const a=slots(p,spell).sort((i,j)=>cost(s,p,i)-cost(s,p,j));
   if(a.length>=2){
     const low=a[0],high=a.at(-1),n=cost(s,p,low),m=cost(s,p,high);
     modifyHand(s,p,low,{setCost:m});modifyHand(s,p,high,{setCost:n})
   }
 });
 battle('DED_515',(s,p)=>{
   const last=p.history.slice().reverse().find(id=>spell(card(id))&&card(id).cost>=6);
   if(last)playFree(s,p,last)
 });
 regAll('AV_200',{
   flags:{heroSkill:{name:C('AV_200p2').name,text:C('AV_200p2').text,cost:2,target:'any'}},
   skill:(s,p,q,t)=>{
     const hp=t?.hp,hit=damage(s,t,2+(p.zFire||0)+(p.mHonorable||0),p);
     if(t?.uid>=2&&hit===hp&&t.hp<=0)add(p,'mHonorable',2)
   },
   play:(s,p)=>{
     p.mHonorable=0;
     const bySchool={};
     for(const id of p.history){const c=card(id);if(spell(c)&&c.spellSchool)(bySchool[c.spellSchool]??=[]).push(id)}
     for(const group of shuffle(Object.values(bySchool),s))playFree(s,p,pick(s,group))
   }
 });
 hooks.start.push((s,p)=>{if(s.constructed){p.zReduce=false;p.mSpellDamage=0}});
 hooks.end.push((s,p)=>{
   if(p.mFreeSpell)p.mFreeSpell=false;
   if(!s.constructed)return;
   each(p.mFinale||0,()=>give(s,p,C('ETC_206')));
   p.mFinale=0;p.mSpellDamage=0
 });
 hooks.skill.push((s,p)=>{if(s.constructed&&has(p,'AT_008')){p.used=false;p.mDrake=true}});
 hooks.damage.push((s,t,n,cause)=>{
   if(!s.constructed)return;
   const actor=s.p[cause?.side];
   if(actor&&spell(card(cause?.id))&&actor.side===s.active)add(actor,'mSpellDamage',n);
   if(t.uid<2)return;
   const q=s.p[1-t.side];
   if(has(q,'AT_063')||has(q,'WON_024')||n===1&&s.p.some(v=>has(v,'ETC_534')))destroy(s,t)
 });
 hooks.cost.push((s,p,c,n)=>{
   if(p.mFreeSpell&&spell(c))return 0;
   if(!s.constructed)return n;
   if(ley.some(o=>o.code===c.code))n-=p.mLeyCost||0;
   if(c.code==='CATA_452')n-=p.mSpellDamage||0;
   return n
 });
 hooks.play.push((s,p,q,c,u,price,t,index,followed,casts)=>{
   if(!spell(c))return;
   if(p.mFreeSpell)p.mFreeSpell=false;
   if(!s.constructed)return;
   for(const i of slots(p,x=>x.code==='TSC_087')){
     let a=p.follow?.find(r=>r.slot===i&&r.kind?.mSivara)?.kind.mSivara;
     if(!a){a=[];followCard(s,p,i,{mSivara:a})}
     each(Math.min(3-a.length,casts||1),()=>a.push(originalId(c)))
   }
 });
 // 圣骑士。光环沿用竞技场 bTimers，以便延长持续时间和判断“有光环”。
 const pure=p=>p.deck.every(id=>!card(id).jobs.includes('中立'));
 const cheap=c=>minion(c)&&c.cost<=2;
 const aura=(p,k)=>p.bTimers?.filter(x=>x.kind===k&&x.remain>0).length||0;
 const finish=(s,p,q,v)=>{
   if(!alive(v))return;
   const original=s.source;s.source=sourceOf(v);
   passive(v).end?.(s,p,q,v);passive(v).eachEnd?.(s,p,q,v);
   s.source=original
 };
 play('MEND_802',(s,p)=>each(2,()=>summon(s,p,modifyCard(C('CS2_101t'),{shield:true}))),'space');
 death('CATA_472',(s,p,q)=>finish(s,p,q,pick(s,crew(p).filter(v=>passive(v).end||passive(v).eachEnd))));
 play('JAIL_377',(s,p)=>{const top=card(p.deck.at(-1));draw(s,p);if(top&&top.cost<=2)draw(s,p)});
 for(const k of ['JAIL_327','CATA_480','LEG_TTN_908']){
   C(k).payloadKind='aura';
   play(k,(s,p)=>{p.bTimers=[...(p.bTimers||[]),{kind:k,remain:3,turn:p.turns}]})
 }
 battle('JAIL_035',(s,p)=>{if(pure(p))many(s,p,'JAIL_035',2)});
 end('CATA_474',(s,p)=>{
   const c=rand(s,c=>holy(c)&&c.jobs.includes('圣骑士'));if(c)give(s,p,modifyCard(c,{cost:-3}))
 });
 const whelps=(s,p)=>many(s,p,'CATA_479t3',2),aegis=(s,p)=>crew(p).forEach(v=>{buff(s,v,1);bubble(s,v)});
 play('CATA_479',(s,p)=>{whelps(s,p);aegis(s,p)});
 play('CATA_479t',whelps,'space');play('CATA_479t2',aegis);
 battle('JAIL_516',(s,p)=>each(2,()=>tempRush(recruit(s,p,cheap))));
 end('CATA_473',(s,p)=>crew(p).forEach(v=>v.shield?buff(s,v,3,3):bubble(s,v)));
 play('JAIL_326',(s,p,q,t)=>{
   if(!alive(t))return;
   const atk=t.atk,hp=t.hp;
   all(p,q).forEach(v=>Object.assign(v,{atk,hp,maxHp:hp,tempAtk:0}))
 },'ally');
 end('CATA_475',(s,p,q,u)=>mass(s,enemies(q),2,u));
 death('JAIL_328',(s,p)=>{
   if(!pure(p))return;
   const c=rand(s,c=>c.jobs.includes('圣骑士'));if(c)give(s,p,modifyCard(c,{cost:-2}))
 });
 const adaptations={
   UNG_999t2:(s,v)=>v.plants=true,UNG_999t3:(s,v)=>buff(s,v,3),UNG_999t4:(s,v)=>buff(s,v,0,3),
   UNG_999t5:(s,v)=>v.elusive=true,UNG_999t6:guard,UNG_999t7:(s,v)=>{v.windfury=true;if(v.attacks===1)v.ready=true},
   UNG_999t8:bubble,UNG_999t10:(s,v)=>v.stealth=v.temporaryStealth=true,
   UNG_999t13:(s,v)=>v.poison=true,UNG_999t14:(s,v)=>buff(s,v,1,1)
 };
 play('UNG_961',(s,p,q,t)=>discover(s,p,Object.keys(adaptations).map(C),{mode:'buff',mEffect:'adapt',uid:t.uid,title:'选择一项进化'}),'ally');
 handlers.adapt=(s,p,q,ch,c,v)=>{if(alive(v))adaptations[c.code](s,v)};
 battle('BAR_873',(s,p)=>drawWhere(s,p,holy));
 battle('BT_020',(s,p)=>add(p,'bLibram'));
 play('EX1_363',(s,p,q,t)=>{t.mBlessings=[...(t.mBlessings||[]),p.side]},'unit');
 play('RLK_918',(s,p,q,t)=>{buff(s,t,3);tempAttack(s,p,2)},'ally');
 play('BT_025',(s,p,q,t)=>{buff(s,t,1,1);add(t,'wisdom')},'unit');
 play('GIL_203',(s,p,q)=>{q.mRebukeAt=q.turns+1;add(q,'mRebuke',5)});
 play('TSC_079',(s,p)=>{
   const bottom=p.deck.splice(0,5),hits=bottom.filter(id=>mech(card(id)));
   p.deck.unshift(...bottom.filter(id=>!mech(card(id))));
   for(const id of hits)take(s,p,id);
   shuffle(p.deck,s)
 });
 battle('SCH_526',(s,p,q,u)=>all(p,q).filter(v=>v!==u).forEach(oneLife));
 death('SCH_526',(s,p,q,u)=>mass(s,all(p,q),1,u));
 play('SCH_302',(s,p,q,t)=>{bubble(s,t);statCopy(s,p,t,{atk:1,hp:1,maxHp:1,tempAtk:0})},'unit');
 battle('AV_343',(s,p)=>{
   const slot=p.hand.length,c=drawWhere(s,p,c=>spell(c)&&c.cost<=3);
   if(c&&sameCard(p.hand[slot],c))followCard(s,p,slot,{mFree:s.turn})
 });
 play('EX1_349',(s,p,q)=>draw(s,p,Math.max(0,q.hand.length-p.hand.length)));
 battle('DRG_225',(s,p)=>many(s,p,'DRG_225t',2));
 play('LOOT_093',(s,p)=>each(3,()=>recruit(s,p,cheap)),'space');
 battle('TSC_059',(s,p,q,u)=>crew(p).filter(v=>u!==v&&belongs(v,'机械')).forEach(v=>{bubble(s,v);guard(s,v)}));
 battle('NX2_022',(s,p,q,u)=>{if(holds(p,mech))u.windfury=true});
 play('TSC_061',(s,p,q,t)=>{buff(s,t,4,4);bubble(s,t)},'unit');
 hooks.weaponAttack.push((s,p,q,w)=>{
   if(!is(w,'BAR_875'))return;
   const options=p.deck.filter(i=>secret(card(i))&&canSet(p,card(i))),id=pick(s,options);
   if(id!=null){p.deck.splice(p.deck.indexOf(id),1);playFree(s,p,id)}
 });
 hooks.beforeAttack.push((s,p,q,u)=>{
   if(!s.constructed||u.uid<2)return;
   const n=aura(p,'LEG_TTN_908');if(n)buff(s,u,2*n,n);
   if(!u.silenced)for(const side of u.mBlessings||[])draw(s,s.p[side])
 });
 hooks.end.unshift((s,p,q)=>{
   if(!s.constructed)return;
   if(aura(p,'CATA_480'))for(const v of crew(p))finish(s,p,q,v);
   each(aura(p,'JAIL_327'),()=>recruit(s,p,cheap));
   if(p.mRebukeAt===p.turns)p.mRebuke=0;
   if(p.follow)p.follow=p.follow.filter(r=>r.kind?.mFree!==s.turn)
 });
 hooks.play.push((s,p,q,c,u,n,t,index,followed,casts)=>{
   if(!s.constructed)return;
   if(c.jobs.includes('圣骑士'))add(p,'mPaladin');
   if(holy(c))add(p,'mHoly',n);
   if(spell(c)&&t&&is(t,'TID_098')&&t.side===p.side&&alive(t))draw(s,p,casts||1)
 });
 hooks.cost.push((s,p,c,n,i)=>{
   if(!s.constructed)return n;
   if(c.code==='TID_077')n-=p.mPaladin||0;
   if(c.code==='TSC_061')n-=p.mHoly||0;
   if(spell(c)){
     if(p.mRebukeAt===p.turns)n+=p.mRebuke||0;
     if(p.follow?.some(r=>r.slot===i&&r.kind?.mFree===s.turn&&sameCard(r.id,c)))return 0
   }
   return n
 });
 // 只调整光环差额。反复结算不得叠加攻击力或永久保留冲锋。
 hooks.step.push(s=>{
   if(!s.constructed)return;
   for(const p of s.p){
     const bodies=crew(p);
     const rhino=bodies.some(v=>is(v,'DS1_178')),claws=bodies.filter(v=>is(v,'DRG_225')).length;
     const drake=bodies.some(v=>is(v,'AT_008'));
     if(drake&&p.used){p.mDrake=true;p.used=false}
     if(!drake&&p.mDrake){p.used=p.skillUsedTurn===s.turn;delete p.mDrake}
     for(const v of bodies){
       if(is(v,'CATA_550'))refill(s,p,v);
       const atk=belongs(v,'机械')?claws-Number(is(v,'DRG_225')):0;
       if(atk!==(v.mClaw||0)){v.atk=Math.max(0,v.atk+atk-(v.mClaw||0));v.mClaw=atk}
       if(rhino&&belongs(v,'野兽')){
         if(!v.haste){v.haste=v.mHaste=true;if(v.fresh&&!v.attacks)v.ready=true}
       }else if(v.mHaste){
         v.haste=v.mHaste=false;if(v.fresh&&!v.rush)v.ready=false
       }
     }
   }
 });
}
