// Card identities refer to the supplied Chinese face files. All extra state is
// JSON-safe. Effects are resolved in the same engine for humans and AI search.
{
 const play=(id,fn,target=null,extra={})=>reg(id,{play:fn,target,...extra});
 const death=(id,fn,extra={})=>reg(id,{death:fn,...extra});
 const repeat=(n,f)=>{for(let i=0;i<n;i++)f(i)};
 const allUnits=(p,q)=>[...crew(p),...crew(q)];
 const characters=(p,q)=>[p,q,...allUnits(p,q)];
 const hasSpace=(s,p)=>openSlots(p)>0;
 const randomUnit=(s,price,test=()=>true)=>pickOne(s,cards.filter(x=>x.hp&&(price==null||x.cost===price)&&test(x)));
 const collect=(s,p,fn)=>give(s,p,pickOne(s,pool(p,fn)));
 const sample=(s,list,n)=>shuffle(list.slice(),s).slice(0,n);
 // A golden copy counts as the same minion. Preserve the chosen frame.
 const distinctDead=(p,filter)=>{
   const seen=new Set();
   return p.deaths.filter(id=>{
     const key=coreId(id);
     if(seen.has(key)||!filter(card(id)))return false;
     seen.add(key);return true;
   });
 };
 const manaOrder=(s,ids)=>shuffle(ids.slice(),s).sort((a,b)=>card(b).cost-card(a).cost);
 const blast=(s,list,n,source)=>list.forEach(t=>damage(s,t,n,source));
 const distribute=(s,f,n,source)=>repeat(n,()=>damage(s,pickOne(s,f()),1,source));
 const summonMany=(s,p,c,n)=>Array.from({length:n},()=>summon(s,p,c)).filter(Boolean);
 const addAll=(s,p,a,h)=>crew(p).forEach(v=>buff(s,v,a,h));
 const lifeTo=(s,u,n)=>{u.hp=u.maxHp=n;u.enraged=false;log(s,'buff',u.side,nameOf(u)+'的生命值变为'+n,{target:u.uid})};
 const statsTo=(s,u,a,h)=>{u.atk=a;u.tempAtk=0;lifeTo(s,u,h)};
 const copyOf=(s,p,u)=>{
   const v=summon(s,p,u.id);if(!v)return null;
   const identity={uid:v.uid,side:v.side,attacks:0,fresh:true,ready:!!(u.haste||u.rush)};
   Object.assign(v,u,identity);
   return v;
 };
 const discard=(s,p,fn)=>{
   const i=pickOne(s,p.hand.map((id,i)=>fn(card(id))?i:-1).filter(i=>i>=0));
   if(i==null)return false;
   return !!discardAt(s,p,i);
 };
 const fromPile=(s,p,fn)=>{
   if(!hasSpace(s,p))return;
   const id=pickOne(s,p.deck.filter(id=>fn(card(id))));
   if(id!=null)return summonFrom(s,p,'deck',p.deck.splice(p.deck.lastIndexOf(id),1)[0]);
 };
 const intoPile=(s,p,c,n,from)=>{const before=p.deck.length;repeat(n,()=>{if(p.deck.length<60)p.deck.push(c.id)});shuffleDeck(s,p,p.deck.length-before,from)};
 const callAttackers=(s,p,t,c,n)=>summonMany(s,p,c,n).forEach(v=>{if(alive(t)&&alive(v))strike(s,v,t)});
 // 法师
 const mirror=token(2100,'镜像',0,4,[],{guard:true});
 const water=token(2101,'水元素',3,6,['元素'],{freezeHit:true,text:'冻结受到本随从伤害的角色。'},4);
 const guardian=token(2102,'奥术魔像',5,6,[],{guard:true,elusive:true},5);
 play('TIME_006',(s,p)=>summonMany(s,p,mirror,holds(p,x=>hasType(x,'龙'))?2:1),'space');
 play('TLC_461',(s,p)=>discover(s,p,pool(p,x=>x.cost===p.mana&&x.code!=='TLC_461')));
 play('TLC_462',(s,p)=>summon(s,p,randomUnit(s,p.discoveryTurn===s.turn?4:2)),'space');
 play('CS2_023',(s,p)=>draw(s,p,2));
 play('EDR_941',(s,p,q,t)=>damage(s,t,sd(p,1+p.deaths.length)),'unit');
 play('FIR_910',(s,p,q,t)=>{damage(s,t,sd(p,3));if(discard(s,p,x=>x.spellSchool==='FIRE'))damage(s,t,sd(p,3))},'any');
 play('GDB_302',(s,p)=>{for(const id of p.deck.splice(-3).reverse()){
   const x=card(id);if(x.spellSchool==='FIRE'||hasType(x,'元素'))take(s,p,id);
   else log(s,'burn',p.side,label(p)+'摧毁了「'+x.name+'」',{id});
 }});
 play('SC_783',(s,p,q,t,c,u,i,paid)=>{if(paid===0)buff(s,u,2,2)});
 play('TIME_855',(s,p,q,t)=>{damage(s,t,sd(p,3));blast(s,sample(s,enemies(q).filter(v=>v!==t),2),sd(p,2))},'foe');
 play('VAC_953',(s,p,q)=>{const a=allUnits(p,q),d=sd(p,2);blast(s,a,d);if(a.every(alive))blast(s,a,d)});
 play('CS2_029',(s,p,q,t)=>damage(s,t,sd(p,6)),'any');
 reg('EDR_940',{end:(s,p)=>armor(s,p,1+crew(p).filter(v=>card(v.id).name==='小精灵').length)});
 play('TOY_370',(s,p,q,t,c,u)=>repeat(3,()=>damage(s,pickOne(s,enemies(q)),2,u)));
 play('TOY_377',(s,p,q,t)=>{damage(s,t,sd(p,3));if(!alive(t))summon(s,p,water)},'any');
 play('GDB_305',(s,p,q)=>blast(s,enemies(q),sd(p,2)),null,{cost:(s,p)=>5-crew(p).filter(u=>belongs(u,'元素')).length});
 play('CS2_028',(s,p,q)=>{const d=sd(p,2);crew(q).forEach(v=>{damage(s,v,d);freeze(s,v)})});
 reg('GDB_134',{end:(s,p,q,u)=>damage(s,pickOne(s,enemies(q)),3,u),burst:(s,p,q,u)=>summon(s,p,u.id)});
 play('VAC_431',(s,p)=>{const c=drawWhere(s,p,x=>x.type==='spell'&&x.code!=='VAC_431');if(c)summon(s,p,randomUnit(s,c.cost))});
 play('BT_072',(s,p,q,t)=>{freeze(s,t);summonMany(s,p,water,2)},'foe');
 play('KAR_076',(s,p,q,t)=>{damage(s,t,sd(p,6));summon(s,p,randomUnit(s,6))},'any');
 play('TIME_858',(s,p,q,t,c,u)=>{if(!t)return;const n=t.hp;draw(s,p,Math.max(0,damage(s,t,5,u)-n))},'enemy');
 play('EDR_430',(s,p,q,t,c,u)=>{if(p.deaths.length>=20)distribute(s,()=>enemies(q),20,u)});
 play('RLK_544',(s,p)=>summonMany(s,p,guardian,2),'space');
 play('WW_427',(s,p,q)=>{distribute(s,()=>enemies(q),sd(p,10));summon(s,p,randomUnit(s,10))});
 // 德鲁伊
 const hatch=token(2103,'长颈龙幼崽',3,3,['野兽'],{},3);
 const treant=token(2104,'树人',2,2,[],{},2);
 const fledgling=token(2105,'啸天龙宝宝',2,1,['野兽']);
 const bee=token(2106,'蜜蜂',1,1,['野兽']);
 const natureTree=token(2107,'树人',2,2,[],{text:'亡语：随机获取一张自然法术牌。'},2,{death:(s,p)=>collect(s,p,x=>x.spellSchool==='NATURE')});
 const spaceGuard=token(2108,'宇宙元素',2,3,['元素'],{guard:true},2);
 const crystal=token(2109,'结晶元素',3,7,['元素'],{guard:true},5);
 const baby=token(2110,'雏龙',2,1,['龙'],{rush:true});
 play('FIR_908',(s,p,q,t)=>{if(t){buff(s,t,1,2);bonus(s,t,'rush')}},(s,p)=>p.used||p.skillUsedTurn===s.turn?crew(p):[]);
 play('TLC_235',(s,p,q,t)=>{const player=s.p[t.side],price=card(t.id).cost;destroy(s,t);summon(s,player,randomUnit(s,price))},'unit');
 play('BT_132',(s,p,q,t)=>{buff(s,t,1,3);guard(s,t)},'unit',{cost:(s,p)=>p.maxMana>=7?0:2});
 death('DINO_130',(s,p)=>{summon(s,p,hatch);addAll(s,p,1,1)});
 play('BT_134',(s,p,q,t)=>damage(s,t,sd(p,3)),'unit',{cost:(s,p)=>p.maxMana>=7?0:3});
 play('CS2_012',(s,p,q,t)=>{damage(s,t,sd(p,4));blast(s,enemies(q).filter(v=>v!==t),sd(p,1))},'foe');
 play('EDR_848',(s,p,q,t)=>{heal(s,t,6);repeat(3,()=>give(s,p,pickOne(s,generatedCards(p,x=>x.jobs.includes('德鲁伊')&&x.type==='spell'&&x.code!=='EDR_848'))))},'any');
 play('FIR_906',(s,p)=>{addAll(s,p,1,1);if(discard(s,p,x=>x.spellSchool==='NATURE'))addAll(s,p,1,1)});
 play('MIS_301',(s,p)=>{summon(s,p,treant);draw(s,p,crew(p).filter(v=>card(v.id).name==='树人').length)});
 play('TIME_023',(s,p)=>repeat(2,()=>p.deck.length?take(s,p,p.deck.shift()):draw(s,p)));
 play('TLC_233',(s,p,q,t,c,u)=>crew(p).filter(v=>v!==u&&v.atk<=2).forEach(v=>{buff(s,v,1,1);guard(s,v)}));
 death('TLC_237',(s,p)=>summonMany(s,p,fledgling,4));
 play('ULD_134',(s,p,q,t)=>callAttackers(s,p,t,bee,4),'unit',{can:hasSpace});
 play('VAC_949',(s,p)=>{p.cap+=3;p.maxMana++});
 play('BOT_404',(s,p)=>[7,8,9,10].forEach(n=>drawWhere(s,p,x=>x.hp&&x.cost===n)));
 play('DINO_432',(s,p,q,t)=>{statsTo(s,t,5,4);t.stealth=true;draw(s,p,2)},'unit');
 play('GDB_883',(s,p)=>{repeat(2,()=>summon(s,p,randomUnit(s,2)));p.mana=Math.min(p.maxMana,p.mana+2)});
 play('EDR_060',(s,p)=>{armor(s,p,5);guard(s,summon(s,p,randomUnit(s,5)))});
 reg('EDR_271',{spell:(s,p,q,u,c)=>{if(c.spellSchool==='NATURE')summon(s,p,natureTree)}});
 play('GDB_882',(s,p)=>{summonMany(s,p,spaceGuard,3);if(!hasSpace(s,p))addAll(s,p,1,1)});
 play('TIME_703',(s,p,q,t,c,u)=>{if(p.hp<=10){buff(s,u,5,5);copyOf(s,p,u)}});
 play('TLC_230',(s,p,q,t)=>callAttackers(s,p,t,treant,4),'unit',{can:hasSpace});
 reg('EDR_272');
 play('MIS_712',(s,p,q,t,c,u)=>{if(p.maxMana>=10)buff(s,u,7,7)});
 play('DEEP_028',(s,p)=>repeat(3,()=>p.maxMana<p.cap?p.maxMana++:summon(s,p,crystal)));
 play('ONY_021',(s,p)=>summonMany(s,p,baby,openSlots(p)),'space');
 reg('VAC_950',{cost:(s,p)=>p.maxMana>=10?1:7});
 reg('GDB_855',{burst:(s,p)=>{tempAttack(s,p,8);armor(s,p,8)}});
 play('VAC_948',(s,p)=>manaOrder(s,distinctDead(p,c=>c.guard)).slice(0,3).forEach(id=>summon(s,p,id)),'space');
 reg('DMF_059');reg('UNG_852');
 play('TLC_365',(s,p,q,t)=>damage(s,t,sd(p,3)),'unit',{cost:(s,p)=>p.discoveryTurn===s.turn?0:3});
 reg('TLC_220');
 hooks.afterSummon.push((s,p,q,u)=>{if(belongs(u,'元素'))for(const v of crew(p))if(v!==u&&is(v,'TLC_220'))damage(s,pickOne(s,enemies(q)),3,v)});
 play('TLC_232',(s,p)=>{p.nextHatch=(p.nextHatch||0)+3});
 hooks.start.push((s,p)=>{if(p.nextHatch){summonMany(s,p,fledgling,p.nextHatch);p.nextHatch=0}});
 // 术士
 const fel=token(2111,'邪能兽',1,1,['恶魔']);
 const imp=token(2112,'小鬼',6,6,['恶魔'],{guard:true},6);
 const knight=token(2113,'骑士',4,6,['恶魔'],{guard:true},5);
 const demonCard=x=>hasType(x,'恶魔');
 play('SCH_514',(s,p)=>{damage(s,p,sd(p,3));sample(s,p.deaths,2).forEach(id=>give(s,p,id))});
 death('EDR_485',(s,p)=>drawWhere(s,p,x=>x.hp&&x.cost>=7));
 play('FIR_954',(s,p,q,t)=>{damage(s,t,sd(p,5));draw(s,s.p[t.side])},'unit');
 play('MIS_707',(s,p)=>{draw(s,p,2);damage(s,p,sd(p,3));intoPile(s,p,byCode('MIS_707'),2)});
 play('SC_010',(s,p,q,t,c,u)=>summon(s,p,u.id));
 play('SW_090',(s,p,q,t)=>{damage(s,t,sd(p,2));if(!alive(t))heal(s,p,3)},'unit');
 play('VAC_940',(s,p,q,t,c,u)=>{summonMany(s,p,fel,2);damage(s,p,3,u)});
 play('GVG_015',(s,p,q,t)=>{damage(s,t,sd(p,3));if(!alive(t))drawWhere(s,p,x=>x.spellSchool==='SHADOW')},'any');
 play('TOY_886',(s,p)=>summonFrom(s,p,'grave',p.deaths.slice().reverse().find(id=>demonCard(card(id)))),'space');
 play('VAC_939',(s,p,q,t)=>{destroy(s,t);draw(s,p,3)},'ally');
 play('VAC_942',(s,p,q,t,c,u)=>buff(s,u,p.hurt,p.hurt));
 play('VAC_944',(s,p,q,t)=>{buff(s,t,3,3);t.curses=(t.curses||0)+1},'unit');
 hooks.start.push((s,p)=>crew(p).forEach(u=>{if(u.curses)repeat(u.curses,()=>damage(s,p,3))}));
 play('WORK_009',(s,p,q,t)=>{if(t)bonus(s,t,'lifesteal')},'ally');
 play('TOY_526',(s,p,q,t,c,u)=>strike(s,u,p));
 death('VAC_943',(s,p)=>{if(s.active===p.side)summon(s,p,imp)});
 play('MIS_703',(s,p)=>{p.hp=Math.min(15,p.maxHp);log(s,'buff',p.side,nameOf(p)+'的生命值变为'+p.hp,{target:p.uid})});
 play('TIME_031',(s,p)=>{const seen=new Set();repeat(3,()=>{const x=drawWhere(s,p,c=>!seen.has(c.cost));if(x)seen.add(x.cost)})});
 play('WORK_008',(s,p,q)=>{const d=sd(p,4);for(const u of allUnits(p,q)){const hp=u.hp,n=damage(s,u,d);if(n>hp)damage(s,p,n-hp)}});
 death('DINO_131',(s,p)=>{const v=fromPile(s,p,x=>hasType(x,'野兽'));if(v)bonus(s,v,'lifesteal')});
 play('ETC_082',(s,p,q,t)=>{damage(s,t,sd(p,3));if(!alive(t))fromPile(s,p,demonCard)},'any');
 reg('DINO_132',{end:(s,p,q,u)=>damage(s,pickOne(s,crew(q)),5,u)});
 play('DINO_402',(s,p,q,t)=>{statsTo(s,t,1,1);repeat(openSlots(p),()=>copyOf(s,p,t))},(s,p)=>crew(p).filter(u=>card(u.id).rarity!==3));
 death('EDR_494',(s,p,q,u)=>(u.meals||[]).forEach(id=>give(s,p,id)),{end:(s,p,q,u)=>{
   const id=pickOne(s,p.deck.filter(i=>card(i).hp));if(id==null)return;
   p.deck.splice(p.deck.lastIndexOf(id),1);u.meals=[...(u.meals||[]),id];buff(s,u,card(id).atk,card(id).hp);
 }});
 play('GDB_126',(s,p,q)=>allUnits(p,q).filter(v=>!belongs(v,'恶魔')).forEach(v=>destroy(s,v)));
 play('TOY_884',(s,p)=>sample(s,p.deck.filter(id=>demonCard(card(id))),2).forEach(id=>summon(s,p,id)),'space');
 death('TOY_914',(s,p)=>summonMany(s,p,knight,2));
 play('TOY_883',(s,p,q)=>blast(s,crew(q),sd(p,3)),null,{cost:(s,p)=>10-(p.hand.length-1)});
 // 猎人
 const iceWorm=token(2114,'冰虫',4,1,['野兽']);
 const bait=token(2115,'鱼虫',2,1,['野兽']);
 const snake=token(2116,'蛇',1,1,['野兽'],{stealth:true});
 const alien=token(2117,'异星兽',3,5,['野兽'],{},4);
 const raptor=token(2118,'迅猛龙',3,2,['野兽'],{text:'战吼：抽一张牌。'},1,{play:(s,p)=>draw(s,p)});
 const wolf=token(2119,'狼',3,2,['野兽'],{rush:true},3);
 const pony=token(2120,'小马',2,1,['野兽']);
 const hound=token(2121,'猎犬',1,1,['机械','野兽']);
 const zerg=u=>card(u.id).zerg||['SC_001','SC_002','SC_003','SC_008','SC_009','SC_010','SC_012','SC_018','SC_022','SC_023'].includes(card(u.id).code);
 const soft=(s,list)=>pickOne(s,list.filter(u=>u.hp===Math.min(...list.map(v=>v.hp))));
 play('SW_460',(s,p,q,t)=>{
   const a=crew(p);for(const v of a)if(alive(v)&&alive(t))strike(s,v,t);
   a.filter(v=>!alive(v)).forEach(v=>give(s,p,v.id));
 },'enemy',{can:(s,p)=>!!crew(p).length});
 play('DINO_434',(s,p)=>collect(s,p,x=>x.hp&&x.cost===1&&x.code!=='DINO_434'),null,{death:(s,p)=>collect(s,p,x=>x.type==='spell'&&x.cost===1)});
 play('TOY_352',(s,p)=>{const x=drawWhere(s,p,c=>c.hp);if(hasType(x,'野兽'))drawWhere(s,p,c=>c.type==='spell')});
 play('TTN_081',(s,p)=>repeat(3,()=>give(s,p,iceWorm)));
 play('UNG_912',(s,p)=>collect(s,p,x=>hasType(x,'野兽')&&x.code!=='UNG_912'));
 play('VAC_412',(s,p,q)=>summon(s,q,bait));
 play('WW_806',(s,p)=>summonMany(s,p,snake,2),'space');
 play('FIR_909',(s,p,q)=>blast(s,sample(s,enemies(q),3),sd(p,2)));
 death('GDB_840',(s,p,q)=>strike(s,summon(s,p,alien),soft(s,enemies(q))));
 play('SC_021',(s,p)=>crew(p).forEach(u=>zerg(u)?buff(s,u,2,1):buff(s,u,1,0)));
 play('TIME_600',(s,p,q,t,c,u,i)=>damage(s,t,sd(p,i*2===p.hand.length?5:3)),'any');
 play('TIME_601',(s,p)=>draw(s,p,Math.max(0,3-p.hand.length)));
 death('TIME_603',(s,p,q)=>destroy(s,pickOne(s,crew(q))));
 play('TLC_826',(s,p)=>intoPile(s,p,raptor,10));
 play('TOY_350',(s,p,q,t,c,u)=>crew(p).filter(v=>v!==u&&belongs(v,'野兽')).forEach(v=>bonus(s,v)));
 play('EDR_262',(s,p,q,t)=>{damage(s,t,sd(p,3));if(!alive(t))summon(s,p,wolf)},'unit');
 play('SC_008',(s,p,q,t,c,u)=>repeat(1+crew(p).filter(v=>v!==u&&zerg(v)).length,()=>damage(s,pickOne(s,enemies(q)),2,u)));
 death('WORK_018',(s,p)=>summonMany(s,p,pony,2));
 play('EDR_481',(s,p,q,t,c,u)=>{if(u.atk>=4)copyOf(s,p,u)});
 play('JAM_005',(s,p,q,t)=>{if(t)repeat(2,()=>rattle(s,p,q,t))},(s,p)=>crew(p).filter(v=>hasRattle(v)));
 play('TOY_354',(s,p)=>{const a=summonMany(s,p,hound,6);a.forEach(v=>buff(s,v,6-a.length,6-a.length))},'space');
 play('FIR_960',(s,p)=>give(s,p,manaOrder(s,p.hand.filter(id=>hasType(card(id),'野兽'))).at(-1)));
 play('VAC_416',(s,p,q,t)=>{const n=sd(p,t.atk);destroy(s,t);distribute(s,()=>enemies(q),n)},'enemy');
 reg('WORK_019',{hurt:(s,p)=>give(s,p,2016)});
 death('DEEP_005',(s,p)=>repeat(2,()=>summon(s,p,randomUnit(s,null,x=>x.cost<=3&&effects[x.id]?.death))));
 death('DINO_422',(s,p,q)=>repeat(2,()=>strike(s,summon(s,p,randomUnit(s,3,x=>hasType(x,'野兽'))),pickOne(s,enemies(q)))));
 play('TIME_605',(s,p,q,t,c,u)=>copyOf(s,p,u));
 death('TOY_356',(s,p,q,u)=>damage(s,pickOne(s,enemies(q)),7,u));
 play('DINO_403',(s,p,q,t)=>{statsTo(s,t,8,8);bonus(s,t,'haste');if(!t.attacks)t.ready=true},'unit');
 reg('FIR_953',{afterAttack:(s,p,q,u,t)=>{if(t.uid>=2&&alive(u))distribute(s,()=>enemies(q),u.atk,u)}});
 play('TOY_357',(s,p,q,t,c,u)=>{for(const pl of [p,q]){
   const gone=crew(pl).filter(v=>v.atk<u.atk);
   pl.board=pl.board.filter(v=>!gone.includes(v));
   const before=pl.deck.length;
   gone.forEach(v=>{if(pl.deck.length<60)pl.deck.push(v.id)});
   if(gone.length)shuffleDeck(s,pl,pl.deck.length-before,'board',gone.length)
 }});
 // 牧师
 const bandage=token(2122,'绷带',0,0,[],{text:'恢复3点生命值。'},0,{target:'any',play:(s,p,q,t)=>heal(s,t,3)});
 play('GDB_464',(s,p,q)=>allUnits(p,q).forEach(v=>{const n=Math.min(v.hp,v.atk);statsTo(s,v,n,n)}));
 play('BT_252',(s,p,q,t)=>{heal(s,t,3);discover(s,p,pool(p,x=>x.type==='spell'&&x.code!=='BT_252'))},'any');
 death('GDB_454',(s,p,q)=>heal(s,q,6),{burst:(s,p,q,u)=>silence(s,u)});
 death('UNG_032',(s,p,q)=>give(s,p,opponentCopy(pickOne(s,q.deck))));
 play('VAC_419',(s,p,q)=>blast(s,[p,q],sd(p,4)));
 reg('VAC_512',{hurt:(s,p,q,u,n)=>damage(s,p,n,u)});
 play('FIR_777',(s,p,q,t,c,u)=>{if(p.used||p.skillUsedTurn===s.turn)buff(s,u,3,3)});
 reg('ICC_210',{end:(s,p,q,u)=>buff(s,pickOne(s,crew(p).filter(v=>v!==u)),1,1)});
 play('TIME_431',(s,p,q,t,c,u)=>heal(s,t,u.hp),'any');
 play('TOY_384',(s,p)=>{crew(p).forEach(v=>silence(s,v));addAll(s,p,1,2)});
 play('TOY_387',(s,p)=>{
   for(const side of ['pop','shift']){
     const id=manaOrder(s,p.deck.filter(i=>hasType(card(i),'龙')))[side]();
     if(id!=null)drawWhere(s,p,x=>x.id===id);
   }
 });
 play('UNG_029',(s,p)=>discover(s,p,p.deck.filter(id=>card(id).type==='spell')));
 play('WORK_031',(s,p)=>{
   if(!p.hand.length)return;
   const fees=p.hand.map((_,i)=>cost(s,p,i)),max=Math.max(...fees);
   const at=pickOne(s,fees.map((n,i)=>n===max?i:-1).filter(i=>i>=0));
   p.deck.push(takeFromHand(p,at));deckArrival(s,p,1,'top','hand');
 });
 play('EDR_472',(s,p,q,t,c,u)=>damage(s,t,3,u),(s,p,q,i)=>p.hand.some((id,j)=>j!==i&&card(id).type==='spell'&&cost(s,p,j)>=5)?characters(p,q):[]);
 reg('GDB_442',{burst:(s,p,q,u,c)=>{summon(s,p,randomUnit(s,3));if(c.spellSchool==='HOLY')u.burst=false}});
 play('MIS_714',(s,p,q,t)=>strike(s,copyOf(s,p,t),t),'enemy',{can:hasSpace});
 play('TIME_432',(s,p,q)=>{discover(s,p,p.deck);discover(s,p,q.deck,{z:'stealCopy'})});
 death('TLC_814',(s,p)=>['HOLY','SHADOW'].forEach(k=>collect(s,p,x=>x.spellSchool===k)));
 death('TOY_382',(s,p)=>repeat(2,()=>give(s,p,bandage)));
 play('TOY_714',(s,p,q)=>repeat(1+p.hand.filter(id=>hasType(card(id),'龙')).length,()=>blast(s,crew(q),sd(p,1))));
 play('VAC_414',(s,p,q)=>{blast(s,enemies(q),sd(p,2));if(p.hurt)blast(s,enemies(q),sd(p,1))});
 play('VAC_457',(s,p,q)=>[p,q].forEach(pl=>summonFrom(s,pl,'grave',manaOrder(s,pl.deaths)[0])));
 play('WORK_032',(s,p,q,t,c,u)=>{if(p.hurt)copyOf(s,p,u)});
 reg('EDR_462',{end:(s,p)=>collect(s,p,x=>hasType(x,'龙')&&x.code!=='EDR_462')});
 play('GDB_440',(s,p,q)=>{if(p.hp+q.hp===42)lifeTo(s,p,42)});
 death('MAW_022',(s,p,q)=>sample(s,q.hand,2).forEach(id=>give(s,p,opponentCopy(id))));
 play('TIME_427',(s,p,q,t,c,u)=>damage(s,t,u.hp,u),'enemy');
 death('AV_325',(s,p,q,u)=>blast(s,crew(q),u.atk,u));
 play('EDR_476',(s,p,q)=>{blast(s,enemies(q),sd(p,4));[p,...crew(p)].forEach(u=>heal(s,u,4))});
 reg('GDB_452');
 play('TIME_435',(s,p,q,t,c,u)=>{
   if(!t||!hasSpace(s,p)||t.hp>u.hp)return;
   q.board=q.board.filter(v=>v!==t);t.side=p.side;t.fresh=true;t.attacks=0;t.ready=!!(t.rush||t.haste);
   p.board.push(t);log(s,'buff',p.side,'夺取「'+card(t.id).name+'」的控制权',{target:t.uid});
 },(s,p,q,i)=>openSlots(p)>=2?crew(q).filter(v=>v.hp<=(card(p.hand[i])?.hp??2)):[]);
 play('TLC_818',(s,p)=>[1,2,3].forEach(n=>{const u=summonFrom(s,p,'grave',pickOne(s,p.deaths.filter(id=>card(id).cost===n)));if(u)u.reborn=true}),'space');
 play('VAC_417',(s,p,q,t)=>{copyOf(s,p,t);if(p.hp<=20)destroy(s,t)},'enemy',{can:(s,p)=>hasSpace(s,p)||p.hp<=20});
 play('DINO_428',(s,p,q,t)=>{statsTo(s,t,8,10);bonus(s,t,'lifesteal');strike(s,pickOne(s,crew(q).filter(v=>v!==t)),t)},'unit');
 death('DINO_431',(s,p)=>summon(s,p,randomUnit(s,null,x=>x.guard&&x.cost>=5&&x.code!=='DINO_431')));
 play('TLC_835',(s,p)=>lifeTo(s,p,40));
 // 萨满祭司
 const frog=token(2123,'青蛙',0,1,['野兽'],{guard:true},0);
 const spark=byCode('TLC_249');
 const brute=token(2125,'看守元素',3,5,['元素'],{guard:true},4);
 const frost=token(2126,'冰霜元素',2,4,['元素'],{guard:true,text:'嘲讽。亡语：获得4点护甲值。'},3,{death:(s,p)=>armor(s,p,4)});
 play('TIME_218',(s,p,q,t)=>{damage(s,t,sd(p,1));tempAttack(s,p,1)},'unit');
 reg('DINO_412',{end:(s,p)=>collect(s,p,x=>x.tribes.length>=2||x.tribes.includes('全部'))});
 play('GDB_864',(s,p)=>{repeat(2,()=>summon(s,p,randomUnit(s,1)));p.overload++},'space');
 play('TIME_212',(s,p,q,t)=>{const d=sd(p,2);damage(s,t,d);damage(s,pickOne(s,crew(q)),d+2)},'ally');
 play('TOY_508',(s,p,q,t)=>{damage(s,t,sd(p,2));summonMany(s,p,frog,2)},'any');
 play('BOT_533',(s,p)=>collect(s,p,x=>hasType(x,'元素')&&x.code!=='BOT_533'));
 play('FIR_923',(s,p,q)=>damage(s,pickOne(s,crew(q)),sd(p,p.hand.some((_,i)=>cost(s,p,i)>=8)?8:4)),'enemies');
 play('TIME_215',(s,p,q)=>{blast(s,allUnits(p,q),sd(p,1));give(s,p,byCode('TIME_218'))});
 death('TLC_225',(s,p)=>summon(s,p,spark));
 reg('WORK_011',{end:(s,p,q,u)=>{const i=p.board.indexOf(u);[p.board[i-1],p.board[i+1]].forEach(v=>buff(s,v,1,1))}});
 play('DINO_406',(s,p,q,t)=>{damage(s,t,sd(p,4));crew(p).filter(v=>belongs(v,'元素')).forEach(v=>buff(s,v,1,1))},'any');
 play('GDB_901',(s,p,q,t,c,u)=>{damage(s,t,3,u);intoPile(s,p,card(2003),3)},'enemy');
 play('TIME_216',(s,p,q,t)=>{damage(s,t,sd(p,5));if(alive(t))draw(s,p,2)},'unit');
 play('TLC_227',(s,p,q)=>{const d=sd(p,2);repeat(3,()=>damage(s,soft(s,enemies(q)),d));p.overload++});
 play('REV_936',(s,p)=>summon(s,p,brute));
 reg('TLC_224',{spell:(s,p,q,u,c,n)=>{if(c.spellSchool==='FIRE')buff(s,u,n,n)}});
 play('TOY_500',(s,p,q)=>{distribute(s,()=>allUnits(p,q),sd(p,10),{side:p.side,lifesteal:true});p.overload++});
 play('VAC_324',(s,p,q,t)=>{transform(s,t,randomUnit(s,card(t.id).cost+1));copyOf(s,p,t)},'unit');
 play('MIS_306',(s,p)=>{p.overload+=4});
 play('ONY_011',(s,p,q)=>{distribute(s,()=>crew(q),sd(p,10));p.overload++},'enemies');
 play('VAC_305',(s,p)=>summonMany(s,p,frost,2),'space');
 play('EDR_238',(s,p)=>shuffle(distinctDead(p,c=>c.cost>=8),s).forEach(id=>summon(s,p,id)));
 play('GDB_445',(s,p,q)=>{blast(s,allUnits(p,q),sd(p,5));intoPile(s,p,card(2003),5)});
 play('TLC_221',(s,p,q,t)=>summonMany(s,p,spark,damage(s,t,sd(p,3))),'any');
 play('TOY_506',(s,p)=>['野兽','龙','元素','鱼人'].forEach(kind=>summon(s,p,randomUnit(s,3,x=>hasType(x,kind)))),'space');
 death('RLK_551',(s,p,q,u)=>damage(s,pickOne(s,enemies(q)),3,u));
 play('TOY_503',(s,p,q,t,c,u)=>copyOf(s,p,u));
 death('FIR_778',(s,p,q,u)=>blast(s,crew(q),9,u));
 play('EDR_232',(s,p,q)=>{
   const pack=allUnits(p,q),before=p.deck.length,other=q.deck.length;p.board=p.board.filter(v=>!alive(v));q.board=q.board.filter(v=>!alive(v));
   for(const u of pack){const pl=pickOne(s,[p,q]);if(pl.deck.length<60)pl.deck.push(u.id)}
   deckArrival(s,p,p.deck.length-before,'shuffle','board');
   deckArrival(s,q,q.deck.length-other,'shuffle','board');
   shuffle(p.deck,s);shuffle(q.deck,s);shuffled(s,p,p.deck.length-before);
 });
 // 可叠加的额外亡语及攻击时免疫
 const bird=token(2124,'小鸟',3,3,['野兽'],{alwaysImmuneAttacking:true,text:'攻击时免疫。'},3);
 play('VAC_410',(s,p,q,t)=>callAttackers(s,p,t,bird,2),'foe',{can:hasSpace});
 const spirit=(s,t)=>{if(alive(t)){buff(s,t,2,2);t.aSpirit=(t.aSpirit||0)+1}};
 play('EDR_261',(s,p,q,t)=>spirit(s,t),'unit');
 hooks.rattle.push((s,p,q,u)=>{if(u.aSpirit)repeat(u.aSpirit,()=>spirit(s,pickOne(s,crew(p).filter(v=>v!==u))))});
 // 法术伤害与发现
 reg('TIME_856',{flags:{spellPower:2}});
 reg('TOY_807',{flags:{spellPower:1,doublePower:true}});
 const beetle=token(2127,'甲虫',2,5,['野兽'],{guard:true},3);
 play('TOY_804',(s,p)=>summonMany(s,p,beetle,2),'space',{cost:(s,p)=>spellDamage(p)>0?2:5});
 play('VAC_428',(s,p,q,t)=>{
   if(t.side!==p.side){freeze(s,t);return}
   t.spellPower=(t.spellPower||0)+1;
   log(s,'buff',p.side,nameOf(t)+'获得法术伤害+1',{target:t.uid});
 },'unit');
 play('TOY_851',(s,p)=>discover(s,p,p.deck,{mode:'toyBox',again:spellDamage(p)>0}));
 hooks.choose.push((s,p,choice,c)=>{
   if(choice.mode!=='toyBox')return;
   const i=p.deck.lastIndexOf(c.id);
   if(i>=0){p.deck.splice(i,1);take(s,p,c.id);if(choice.again)give(s,p,c)}
   return true;
 });
 // Multiple servings use distinct card ids so separate copies track their own
 // charges even when traded, shuffled, copied, or restored from a saved hand.
 const servings=(code,id,target,resolve)=>{
   const original=byCode(code);
   const use=remaining=>(s,p,q,t)=>{resolve(s,p,q,t);if(remaining>1)give(s,p,id+remaining-2)};
   for(let i=1;i<3;i++){
     const text=original.text.replace('还剩3','还剩'+i);
     const v=token(id+i-1,original.name,0,0,[],{text,spellSchool:original.spellSchool,lifesteal:original.lifesteal},original.cost,{target,play:use(i)});
     v.jobs=original.jobs;
   }
   play(code,use(3),target);
 };
 servings('VAC_520',2130,'enemies',(s,p,q)=>distribute(s,()=>crew(q),sd(p,2)));
 servings('VAC_951',2132,'unit',(s,p,q,t)=>damage(s,t,sd(p,3),{side:p.side,lifesteal:true}));
 servings('VAC_404',2134,'unit',(s,p,q,t)=>{const n=sd(p,2);damage(s,t,n);damage(s,p,n)});
 servings('VAC_323',2136,null,(s,p,q)=>blast(s,enemies(q),sd(p,1)));
 servings('ETC_201',2138,'unit',(s,p,q,t)=>buff(s,t,1,1));
 const banana=token(2140,'香蕉',0,0,[],{text:'使一个随从获得+1/+1。'},1,{target:'unit',play:(s,p,q,t)=>buff(s,t,1,1)});
 play('WORK_020',(s,p)=>repeat(8,()=>p.hand.length<10?give(s,p,banana):buff(s,pickOne(s,crew(p)),1,1)));
 // Each choice carries its own parameters so sequences survive suspend/resume.
 const options=(s,p,title,ids,data={})=>discover(s,p,ids,{title,mode:'buff',aMode:'pick',aBoth:title.includes('抉择'),...data});
 const menu=(id,name,text)=>token(id,name,0,0,[],{text},0);
 menu(2141,'虎鲸','召唤一只6/6并具有嘲讽的虎鲸。');
 menu(2142,'海獭','召唤六只1/1并具有突袭的海獭。');
 menu(2143,'攻击力','获得+2攻击力。');menu(2144,'生命值','获得+2生命值。');
 menu(2145,'抽牌','抽两张牌。');menu(2146,'护甲','获得5点护甲值。');menu(2147,'法力','复原三个法力水晶。');
 menu(2148,'鼓舞','使你的其他随从获得+1/+3。');menu(2149,'古树','召唤一棵5/5并具有嘲讽的古树。');
 menu(2150,'巨狼之怒','对敌方英雄造成4点伤害。');menu(2151,'狼群','召唤两只3/2并具有突袭的狼。');
 menu(2152,'狼群','召唤三只2/3并具有嘲讽的狼。');menu(2153,'猎鹰','召唤两只4/3并具有风怒的猎鹰。');
 const whale=token(2154,'虎鲸',6,6,['野兽'],{guard:true},6),otter=token(2155,'海獭',1,1,['野兽'],{rush:true});
 const ancient=token(2156,'古树',5,5,[],{guard:true},5),woods=token(2157,'狼',2,3,['野兽'],{guard:true},2);
 const eagle=token(2158,'猎鹰',4,3,['野兽'],{windfury:true},4);
 const thrice=(s,p,ids,u)=>repeat(3,i=>options(s,p,'选择效果 · '+(i+1)+' / 3',ids,{unit:u?.uid}));
 play('WORK_025',(s,p,q,t,c,u)=>thrice(s,p,[2143,2144],u));
 play('VAC_907',(s,p)=>thrice(s,p,[2145,2146,2147]));
 play('EDR_209',(s,p,q,t,c,u)=>thrice(s,p,[2148,2149],u));
 play('TSC_650',(s,p)=>options(s,p,'划水好友 · 抉择',[2141,2142]),'space');
 play('EDR_263',(s,p)=>options(s,p,'巨狼的恩赐 · 抉择',[2150,2151],{n:sd(p,4)}));
 play('EDR_233',(s,p)=>options(s,p,'森林之灵 · 抉择',[2152,2153]),'space');
 hooks.choose.push((s,p,ch,c)=>{
   if(ch.aMode!=='pick')return;
   const u=entity(s,ch.unit);
   switch(c.id){
     case 2141:summon(s,p,whale);break;
     case 2142:summonMany(s,p,otter,6);break;
     case 2143:buff(s,u,2,0);break;
     case 2144:buff(s,u,0,2);break;
     case 2145:draw(s,p,2);break;
     case 2146:armor(s,p,5);break;
     case 2147:p.mana=Math.min(p.maxMana,p.mana+3);break;
     case 2148:crew(p).filter(v=>v!==u).forEach(v=>buff(s,v,1,3));break;
     case 2149:summon(s,p,ancient);break;
     case 2150:damage(s,s.p[1-p.side],ch.n);break;
     case 2151:summonMany(s,p,wolf,2);break;
     case 2152:summonMany(s,p,woods,3);break;
     case 2153:summonMany(s,p,eagle,2);break;
   }
   return true;
 });
 const findUnit=(s,p,test,mode)=>discover(s,p,pool(p,x=>x.hp&&test(x)),{mode});
 play('DAL_578',(s,p)=>findUnit(s,p,x=>x.cost===6,'aTwin'),'space');
 play('DINO_426',(s,p)=>findUnit(s,p,x=>x.cost===3,'aRitual'),'space');
 play('UNG_854',(s,p)=>findUnit(s,p,x=>x.cost>=8,'aAmber'),'space');
 play('GDB_479',(s,p)=>repeat(2,()=>findUnit(s,p,x=>x.cost===8,'aNebula')),'space');
 play('TIME_701',(s,p)=>discover(s,p,p.deck,{mode:'aWaves'}));
 play('GDB_451',(s,p)=>discover(s,p,p.deck.filter(i=>card(i).type==='spell'&&card(i).code!=='GDB_451'),{mode:'aTriangle'}));
 play('UNG_835',(s,p,q,t,c,u)=>discover(s,p,pool(p,x=>x.type==='spell'),{mode:'aDig',source:sourceOf(u)}));
 hooks.choose.push((s,p,ch,c)=>{
   switch(ch.mode){
     case 'aTwin':summonMany(s,p,c,2);break;
     case 'aRitual':{const v=summon(s,p,c);if(v)statsTo(s,v,2,3);break}
     case 'aAmber':summon(s,p,c);break;
     case 'aNebula':{const v=summon(s,p,c);if(v){guard(s,v);v.elusive=true}break}
     case 'aDig':give(s,p,c);damage(s,p,c.cost,ch.source);break;
     case 'aWaves':case 'aTriangle':{
       const i=p.deck.lastIndexOf(c.id);if(i<0)break;
       p.deck.splice(i,1);give(s,p,c,true);
       if(ch.mode==='aTriangle')intoPile(s,p,c,3,'choice');
       else for(const id of ch.ids)if(id!==c.id&&p.deck.includes(id)){
         p.deck.splice(p.deck.lastIndexOf(id),1);p.deck.unshift(id);deckArrival(s,p,1,'bottom','choice');
       }
       break;
     }
     default:return;
   }
   return true;
 });
 // Persistent effects are keyed to the owning player's turn.
 const frostWolf=token(2159,'霜狼',2,2,['野兽'],{stealth:true},2),lakkari=token(2160,'小鬼',3,2,['恶魔'],{},2);
 const carrier=token(2161,'拦截机',4,1,['机械'],{},1);
 play('AV_360',(s,p)=>{p.wolfDen=[...(p.wolfDen||[]),3]});
 play('TLC_466',(s,p)=>{p.impStory=[...(p.impStory||[]),3]});
 hooks.end.push((s,p)=>{
   if(p.wolfDen)p.wolfDen=p.wolfDen.map(n=>{summon(s,p,frostWolf);return n-1}).filter(Boolean);
   if(p.impStory)p.impStory=p.impStory.map(n=>{discard(s,p,()=>true);summonMany(s,p,lakkari,openSlots(p));return n-1}).filter(Boolean);
   p.aElementRun=p.elementTurn===s.turn?(p.aElementRun||0)+1:0;
   p.aHoly=p.aShadow=false;
   if(p.aBorrowed){p.maxMana=Math.max(0,p.maxMana-p.aBorrowed);p.aBorrowed=0}
 });
 play('GDB_456',(s,p,q,t)=>damage(s,t||pickOne(s,enemies(q)),sd(p,4)),(s,p,q)=>p.aElementRun?characters(p,q):null);
 play('WW_424',(s,p,q,t,c,u)=>repeat(Math.min(boardLimit,p.aElementRun||0),()=>copyOf(s,p,u)));
 play('VAC_509',(s,p,q)=>summonMany(s,p,water,3).forEach(v=>strike(s,v,pickOne(s,enemies(q)))),'space');
 reg('SC_756',{end:(s,p,q)=>summonMany(s,p,carrier,4).forEach(v=>strike(s,v,pickOne(s,enemies(q))))});
 play('VAC_508',(s,p)=>{p.aBorrow=(p.aBorrow||0)+2});
 play('FIR_927',(s,p)=>{p.aBorrow=(p.aBorrow||0)+1;discover(s,p,pool(p,x=>x.cost===5))});
 hooks.start.push((s,p)=>{
   if(p.aBorrow){p.aBorrowed=Math.min(p.aBorrow,p.cap-p.maxMana);p.mana+=p.aBorrowed;p.maxMana+=p.aBorrowed;p.aBorrow=0}
 });
 play('VAC_524',(s,p)=>{s.aTideUntil=s.turn+2});
 play('TLC_257',(s,p)=>{p.aMinionsFive=true});
 play('TOY_800',(s,p,q,t)=>{p.aVialNext=damage(s,t,sd(p,2))},'any');
 hooks.cost.push((s,p,c,price)=>{
   if((c.hp&&p.aMinionsFive)||(c.type==='spell'&&s.aTideUntil>=s.turn))price=5;
   if(p.aVialTurn===s.turn)price-=p.aVial||0;
   return price;
 });
 reg('SW_419');
 play('GDB_135',(s,p)=>{p.aReturnManaNext=(p.aReturnManaNext||0)+1});
 play('GDB_455',(s,p)=>{p.aDraeneiNext=(p.aDraeneiNext||0)+1});
 hooks.play.push((s,p,q,c,u,n)=>{
   if(hasType(c,'元素'))p.elementTurn=s.turn;
   if(c.spellSchool==='HOLY')p.aHoly=true;
   if(c.spellSchool==='SHADOW')p.aShadow=true;
   if(u&&hasType(c,'德莱尼')){
     if(p.aReturnMana){p.mana=Math.min(p.maxMana,p.mana+p.aReturnMana*u.atk);p.aReturnMana=0}
     p.aDraenei=(p.aDraenei||[]).map(left=>{if(alive(u))copyOf(s,p,u);return left-1}).filter(Boolean);
   }
   if(p.aReturnManaNext){p.aReturnMana=p.aReturnManaNext;p.aReturnManaNext=0}
   if(p.aDraeneiNext){p.aDraenei=[...(p.aDraenei||[]),...Array(p.aDraeneiNext).fill(2)];p.aDraeneiNext=0}
   if(u&&n<=2&&alive(u))for(const v of crew(p))if(v!==u&&is(v,'SW_419'))copyOf(s,p,u);
   p.aVial=p.aVialNext||0;p.aVialTurn=s.turn;p.aVialNext=0;
 });
 reg('TLC_819',{cost:(s,p)=>p.aHoly&&p.aShadow?1:6});
 play('SC_763',(s,p,q,t,c,u)=>{if(p.mana>=4){p.mana-=4;buff(s,u,u.atk,u.hp)}});
 play('EDR_014',(s,p,q,t,c,u,i,price)=>{if(price<=3)for(const v of sample(s,crew(q),2))if(alive(u))strike(s,u,v)});
 const schools=p=>new Set(p.history.map(id=>card(id).spellSchool).filter(Boolean));
 play('VAC_301',(s,p)=>repeat(1+schools(p).size,()=>summon(s,p,randomUnit(s,5))));
 play('VAC_308',(s,p)=>{const a=schools(p);repeat(2,()=>collect(s,p,x=>x.spellSchool&&!a.has(x.spellSchool)))});
 play('TIME_032',(s,p,q)=>{
   for(const pl of [p,q])repeat(2,()=>{
     const a=manaOrder(s,p.deck),id=pl===p?a[0]:a.at(-1);
     if(id!=null){p.deck.splice(p.deck.lastIndexOf(id),1);take(s,pl,id)}
   });
 });
 const adapt=(s,p,u)=>discover(s,p,[2020,2021,2022,2023,2024,2025,2026,2027,2028],{target:u.uid,title:'选择进化效果',mode:'buff'});
 play('UNG_047',(s,p,q,t,c,u)=>{if(t){destroy(s,t);adapt(s,p,u);adapt(s,p,u)}},'ally');
 const frostSkater=(s,p,q,t)=>{if(t){freeze(s,t);armor(s,p,t.atk)}};
 token(2162,'滑冰元素',1,1,['元素'],{text:'战吼：冻结一个敌方随从，获得等同于其攻击力的护甲值。'},1,{target:'enemy',play:frostSkater});
 const clayDragon=token(2163,'雏龙',4,4,['龙'],{elusive:true},4);
 token(2164,'黏土巢母',1,1,['龙'],{guard:true,text:'嘲讽。亡语：召唤一条4/4并具有扰魔的雏龙。'},1,{death:(s,p)=>summon(s,p,clayDragon)});
 play('TOY_375',frostSkater,'enemy');
 death('TOY_380',(s,p)=>summon(s,p,clayDragon));
 // Skills that alter the price of a single or all uses rely on skillFor(p)
 // resolving costs dynamically. Keep them out of earlier builds of the engine.
 if(skillFor({job:'德鲁伊',board:[],hand:[],nextSkillFree:true}).cost===0){
   const freeSkill=(s,p)=>{p.nextSkillFree=true};
   play('EDR_847',freeSkill,null,{death:freeSkill});
   reg('TOY_381');
   reg('TIME_606');
   reg('EDR_477',{cost:(s,p)=>6-(p.skillCount||0)});
 }
 // Weapons and weapon-granting deathrattles. Price is the actual mana paid.
 reg('TOY_358');
 reg('VAC_960');
 hooks.weaponAttack.push((s,p,q,w)=>{
   if(is(w,'TOY_358'))summon(s,p,hound);
   if(is(w,'VAC_960'))fromPile(s,p,x=>x.hp&&x.cost===1);
 });
 const ladle=token(2165,'搅汤棒',2,0,[],{type:'weapon',durability:3,lifesteal:true},2);
 death('DED_522',(s,p)=>equipWeapon(s,p,ladle));
 reg('ETC_521');
 const notes=Array.from({length:21},(_,i)=>token(2166+i,'星界元素',i,Math.max(i,1),['元素'],{},i));
 hooks.play.push((s,p,q,c,u,price)=>{
   if(c.type!=='spell'||!is(p.weapon,'ETC_521'))return;
   const note=summon(s,p,notes[Math.min(20,price)]);
   if(note&&price===0)statsTo(s,note,0,0);
   spendWeapon(s,p);
 });
 // 牌库和手牌里的变化附着于单张卡，所有发现选择只保存数字 id 和普通对象。
 const unit=x=>x.type==='unit',spell=x=>x.type==='spell',beast=x=>hasType(x,'野兽'),devil=x=>hasType(x,'恶魔');
 const fire=x=>x.spellSchool==='FIRE',legend=x=>x.hp&&x.rarity===3;
 const inHand=(s,p,test,change)=>p.hand.forEach((id,i)=>{if(test(card(id)))modifyHand(s,p,i,change)});
 const oneHand=(s,p,test,change)=>{
   const i=pickOne(s,p.hand.map((id,i)=>test(card(id))?i:-1).filter(i=>i>=0));
   if(i!=null)modifyHand(s,p,i,change);
 };
 const inDeck=(p,test,change,n=Infinity)=>{
   for(let i=p.deck.length-1;i>=0&&n>0;i--)if(test(card(p.deck[i]))){p.deck[i]=modifyCard(p.deck[i],change);n--}
 };
 const bothZones=(s,p,test,change)=>{inHand(s,p,test,change);inDeck(p,test,change)};
 const rollCards=(s,p,list,n,change,intoDeck=false)=>{
   if(!list.length)return;
   const before=p.deck.length;
   repeat(n,()=>{
     const id=modifyCard(pickOne(s,list),change);
     if(intoDeck){if(p.deck.length<60)p.deck.push(id)}else give(s,p,id);
   });
   if(intoDeck)shuffleDeck(s,p,p.deck.length-before,'hidden',n)
 };
 const findChanged=(s,p,list,change)=>discover(s,p,list,{mode:'aModified',change});
 hooks.choose.push((s,p,ch,x)=>{
   if(ch.mode==='aModified'){give(s,p,modifyCard(x,ch.change));return true}
 });
 // 法师
 play('AV_212',(s,p,q,t)=>{damage(s,t,sd(p,2));if(t.uid>=2&&t.hp===0)inHand(s,p,spell,{cost:-1})},'any');
 reg('FIR_913',{spell:(s,p,q,u,x)=>{if(fire(x))rollCards(s,p,pool(p,v=>hasType(v,'元素')&&v.code!=='FIR_913'),1,{cost:-3})}});
 play('GDB_301',(s,p)=>rollCards(s,p,pool(p,x=>fire(x)&&x.code!=='GDB_301'),10-p.hand.length,{setCost:1}));
 play('GDB_303',(s,p)=>rollCards(s,p,pool(p,fire),5,{cost:-2},true));
 death('TLC_226',(s,p)=>drawWhere(s,p,spell),{play:(s,p,q,t,c,u)=>repeat(kindredTimes(p,u.id),()=>copyOf(s,p,u))});
 play('TLC_334',(s,p)=>findChanged(s,p,generatedCards(p,x=>!x.generatedOnly&&spell(x)&&x.cost>=8),{setCost:1}));
 play('TOY_376',(s,p)=>drawModified(s,p,x=>x.spellSchool==='FROST',{autoDiscount:true}));
 play('UNG_941',(s,p)=>findChanged(s,p,pool(p,x=>spell(x)&&x.code!=='UNG_941'),{cost:-2}));
 reg('VAC_435');
 hooks.cost.push((s,p,x,n)=>{
   if(spell(x)&&!p.turnCards?.some(id=>spell(card(id))))return n-2*crew(p).filter(v=>is(v,'VAC_435')).length;
 });
 // 德鲁伊
 death('DINO_421',(s,p)=>bothZones(s,p,unit,{atk:3,hp:3}));
 play('EDR_270',(s,p)=>findChanged(s,p,pool(p,x=>x.spellSchool==='NATURE'&&x.code!=='EDR_270'),{cost:-2}));
 play('GDB_852',(s,p)=>{
   const i=p.deck.length-1;
   if(i>=0&&spell(card(p.deck[i])))p.deck[i]=modifyCard(p.deck[i],{cost:-1});
   draw(s,p);
 });
 play('TIME_705',(s,p)=>{for(let i=0;i<Math.min(5,p.deck.length);i++)p.deck[i]=modifyCard(p.deck[i],{setCost:1})});
 play('TLC_231',(s,p)=>{
   const x=drawModified(s,p,unit,v=>v.atk>=5?{hp:5}:{});
   if(x?.atk>=5)armor(s,p,5);
 });
 play('TLC_236',(s,p)=>{
   const cost=-kindredTimes(p,byCode('TLC_236'));
   for(const n of [1,2,3,4])drawModified(s,p,x=>x.hp&&x.cost===n,{cost});
 });
 play('TOY_805',(s,p)=>inDeck(p,unit,{cost:-1,atk:-1}));
 play('TOY_806',(s,p)=>rollCards(s,p,cards.filter(x=>!x.generatedOnly&&legend(x)&&x.code!=='TOY_806'),10,{setCost:1},true));
 death('VAC_518',(s,p)=>drawModified(s,p,x=>x.hp&&x.guard&&x.code!=='VAC_518',{cost:-2}));
 // 术士
 play('ETC_083',(s,p)=>repeat(2,()=>findChanged(s,p,pool(p,devil),p.mana===0?{atk:1,hp:2}:{})));
 play('GDB_122',(s,p,q,t)=>{buff(s,t,3,3);if(belongs(t,'恶魔'))p.aDemon=(p.aDemon||0)+2},'unit');
 play('GDB_123',(s,p)=>{
   rollCards(s,p,pool(p,devil),1,{cost:-2});
 });
 play('TLC_447',(s,p,q,t)=>{const d=sd(p,2);destroy(s,t);repeat(kindredTimes(p,byCode('TLC_447')),()=>blast(s,allUnits(p,q),d))},'enemy');
 play('TLC_450',(s,p)=>{p.aTempNext=(p.aTempNext||0)+2});
 play('TLC_463',(s,p,q,t,c,u)=>{
   const n=kindredTimes(p,u.id);
   if(n)repeat(n,()=>discard(s,q,()=>true));else discard(s,p,()=>true);
 });
 death('TLC_469',(s,p)=>rollCards(s,p,cards.filter(x=>!x.generatedOnly&&x.hp&&x.cost===2),2,{temporary:true}));
 play('VAC_952',(s,p,q,t)=>{damage(s,t,sd(p,4));if(!alive(t))p.aDeath=(p.aDeath||0)+3},'unit');
 const deathCard=x=>x.hp&&!!effects[x.id]?.death;
 hooks.cost.push((s,p,x,n)=>{
   if(p.aDemon&&devil(x))n-=p.aDemon;
   if(p.aTemp&&x.temporary)n-=p.aTemp;
   if(p.aDeath&&deathCard(x))n-=p.aDeath;
   return n;
 });
 hooks.play.push((s,p,q,x)=>{
   if(p.aDemon&&devil(x))p.aDemon=0;
   if(p.aTemp&&x.temporary)p.aTemp=0;
   if(p.aTempNext){p.aTemp=(p.aTemp||0)+p.aTempNext;p.aTempNext=0}
   if(p.aDeath&&deathCard(x))p.aDeath=0;
 });
 // 猎人
 play('GDB_844',(s,p)=>findChanged(s,p,pool(p,x=>beast(x)&&x.cost>=5),{cost:-2}));
 play('MIS_104',(s,p)=>rollCards(s,p,pool(p,beast),5,{temporary:true}));
 play('SC_012',(s,p,q,t,c,u)=>{if(crew(p).some(v=>v!==u&&zerg(v)))buff(s,u,1,2)});
 hooks.draw.push((s,p,q,x)=>{if(x.code==='SC_012')give(s,p,x)});
 const kindredPrice=(s,p,i)=>{
   const x=card(originalId(p.hand[i]));
   return x.cost-(kindred(p,x)?(p.moreKindred?4:2):0);
 };
 play('TLC_366',(s,p,q,t,c,u)=>kindredTimes(p,u.id),null,{cost:kindredPrice});
 reg('TLC_822',{end:(s,p)=>oneHand(s,p,beast,{cost:-1})});
 play('TLC_823',(s,p,q,t)=>{damage(s,t,sd(p,3));p.aBeast=(p.aBeast||0)+2},'unit');
 play('TLC_825',(s,p,q,t,c,u)=>repeat(kindredTimes(p,u.id),()=>damage(s,t,u.atk,u)),(s,p,q)=>kindred(p,byCode('TLC_825'))?crew(q):null);
 reg('TLC_827',{end:(s,p,q,u)=>buff(s,u,1,0)});
 hooks.end.push((s,p)=>{bothZones(s,p,x=>x.code==='TLC_827',{atk:1});p.aBeast=0});
 play('TLC_828',(s,p)=>{
   bothZones(s,p,beast,{atk:2,hp:2});
   crew(p).filter(v=>belongs(v,'野兽')).forEach(v=>buff(s,v,2,2));
 });
 // 牧师
 play('GDB_457',(s,p,q,t)=>{
   buff(s,t,1,2);bonus(s,t,'rush');
 },'unit');
 play('GDB_460',(s,p,q,t)=>{damage(s,t,sd(p,3));oneHand(s,p,unit,{hp:3})},'unit');
 play('MIS_305',(s,p)=>discover(s,p,pool(p,x=>x.hp&&x.cost>=8),{mode:'aAsleep'}),'space');
 play('SCH_233',(s,p)=>{discover(s,p,pool(p,x=>hasType(x,'龙')));p.aDragon=(p.aDragon||0)+1});
 play('TIME_037',(s,p)=>{drawWhere(s,p,unit);inHand(s,p,unit,{hp:2})});
 play('TIME_429',(s,p)=>inHand(s,p,unit,x=>({setAtk:Math.max(x.atk,x.hp),setHp:Math.max(x.atk,x.hp)})));
 play('TIME_447',(s,p,q,t)=>{bubble(s,t);inHand(s,p,unit,{hp:2})},'any');
 play('TLC_815',(s,p)=>repeat(1+kindredTimes(p,byCode('TLC_815')),()=>guard(s,summon(s,p,randomUnit(s,4)))),'space');
 play('TLC_816',(s,p)=>{kindredTimes(p,byCode('TLC_816'));draw(s,p,2)},null,{cost:kindredPrice});
 play('TOY_383',(s,p)=>{
   const before=p.deck.length;
   for(const id of sample(s,p.deaths,5))if(p.deck.length<60)p.deck.push(modifyCard(id,{setCost:0}));
   shuffleDeck(s,p,p.deck.length-before,'hidden',Math.min(5,p.deaths.length));
 });
 play('TOY_388',(s,p)=>{
   const i=p.hand.length,x=drawWhere(s,p,unit);
   if(!x||i>=p.hand.length||!sameCard(x,p.hand[i]))return;
   const v=pickOne(s,cards.filter(y=>legend(y)&&!y.generatedOnly));
   if(v)p.hand[i]=modifyCard(v,{setCost:x.cost,setAtk:x.atk,setHp:x.hp});
 });
 play('VAC_423',(s,p)=>inDeck(p,()=>true,{setCost:0},1));
 // 萨满祭司
 play('DINO_413',(s,p,q,t,c,u)=>{
   const ice=kindredTimes(p,u.id);
   for(const v of sample(s,crew(q),2)){damage(s,v,2,u);if(ice)freeze(s,v)}
 });
 play('EDR_230',(s,p)=>inDeck(p,unit,{atk:4,hp:4},3));
 play('GDB_443',(s,p)=>discover(s,p,p.deck.filter(id=>spell(card(id))),{mode:'aDeckSpell'}));
 play('TLC_222',(s,p)=>{
   const first=drawModified(s,p,x=>x.hp&&x.tribes.length,{atk:1,hp:1});
   if(first)drawModified(s,p,x=>x.hp&&x.tribes.some(t=>!first.tribes.includes(t)),{atk:1,hp:1});
 });
 play('TLC_482',(s,p,q,t,c,u)=>{
   summonMany(s,p,spark,2);
   repeat(kindredTimes(p,u.id),()=>{for(const v of crew(p))if(sameCard(v.id,spark)&&hasRattle(v))rattle(s,p,q,v)});
 });
 play('TOY_046',(s,p)=>findChanged(s,p,pool(p,x=>x.hp&&x.cost===4),{setAtk:7,setHp:7}));
 play('TOY_877',(s,p)=>{bothZones(s,p,unit,{atk:2,hp:3});addAll(s,p,2,3)});
 play('VAC_329',(s,p)=>{
   rollCards(s,p,pool(p,x=>hasType(x,'纳迦')),1,{cost:-2});
   rollCards(s,p,pool(p,x=>spell(x)&&x.code!=='VAC_329'),1,{cost:-2});
 });
 play('VAC_954',(s,p)=>{
   const types=new Set(p.hand.map(id=>card(id).spellSchool).filter(Boolean));
   for(const type of types)oneHand(s,p,x=>x.spellSchool===type,{cost:-2});
 });
 hooks.cost.push((s,p,x,n)=>{
   if(p.aDragon&&hasType(x,'龙'))n-=p.aDragon;
   if(p.aBeast&&beast(x))n-=p.aBeast;
   if(p.aPilot&&hasType(x,'德莱尼'))n-=p.aPilot;
   return n;
 });
 hooks.play.push((s,p,q,x)=>{
   if(p.aDragon&&hasType(x,'龙'))p.aDragon=0;
   if(p.aBeast&&beast(x))p.aBeast=0;
   if(p.aPilot&&hasType(x,'德莱尼')){p.overload+=p.aPilot;p.aPilot=0}
   if(p.aPilotNext){p.aPilot=(p.aPilot||0)+p.aPilotNext;p.aPilotNext=0}
 });
 play('GDB_444',(s,p)=>{p.aPilotNext=(p.aPilotNext||0)+2});
 hooks.choose.push((s,p,ch,x)=>{
   if(ch.mode==='aAsleep'){summon(s,p,x,2);return true}
   if(ch.mode==='aDeckSpell'){
     const i=p.deck.lastIndexOf(x.id);
     if(i>=0){p.deck.splice(i,1);give(s,p,modifyCard(x,{cost:-5}),true)}
     return true;
   }
 });
 // 探底是从牌库底的三张中选一张移至顶端，不计为发现。
 const dredge=(s,p,code)=>discover(s,p,p.deck.slice(0,3),{title:'探底 · 选择置于牌库顶的牌',mode:'buff',aDredge:code});
 reg('TSC_070');
 hooks.weaponAttack.push((s,p,q,w)=>{if(is(w,'TSC_070'))dredge(s,p,'TSC_070')});
 play('TSC_210',(s,p)=>dredge(s,p,'TSC_210'));
 play('TSC_654',(s,p)=>dredge(s,p,'TSC_654'));
 hooks.choose.push((s,p,ch,x)=>{
   if(!ch.aDredge)return;
   const i=ch.selected;if(p.deck[i]!==x.id)return true;
   let id=p.deck.splice(i,1)[0];
   if(ch.aDredge==='TSC_070'&&beast(x))id=modifyCard(id,{cost:-2});
   if(ch.aDredge==='TSC_210'&&spell(x))id=modifyCard(id,{cost:-3});
   p.deck.push(id);deckArrival(s,p,1,'top','choice');
   if(ch.aDredge==='TSC_654'&&cost(s,{...p,hand:[...p.hand,id]},p.hand.length)<=p.mana)draw(s,p);
   return true;
 });
 // 微缩、暂时的关键词及独立回合计时
 const eggGift=(s,p)=>{
   const id=pickOne(s,p.deck.filter(id=>beast(card(id))));
   if(id!=null)give(s,p,modifyCard(id,{cost:-3}));
 };
 token(2300,'神秘的蛋',1,1,[],{text:'亡语：获取你牌库中一张随机野兽牌的一张复制，其法力值消耗减少（3）点。'},1,{death:eggGift});
 death('TOY_351',eggGift);
 const roleTarget=(s,p)=>crew(p).filter(v=>belongs(v,'恶魔'));
 const rolePlay=(s,p,q,t)=>{if(t){tempAttack(s,t,2);if(!t.immune)t.immune=t.tempImmune=true}};
 token(2301,'桌游角色扮演玩家',1,1,[],{text:'战吼：在本回合中，使一个友方恶魔获得+2攻击力和免疫。'},1,{target:roleTarget,play:rolePlay});
 play('TOY_915',rolePlay,roleTarget);
 const sandPlay=(s,p)=>{tempAttack(s,p,1);if(!p.windfury){bonus(s,p,'windfury');p.aWind=true}};
 token(2302,'沙画元素',1,1,['元素'],{text:'战吼：在本回合中，使你的英雄获得+1攻击力和风怒。'},1,{play:sandPlay});
 play('TOY_513',sandPlay);
 hooks.end.push((s,p)=>{if(p.aWind)p.windfury=p.aWind=false});
 const sheep=token(2304,'懒洋羊',3,3,['野兽'],{},2);
 reg('EDR_416');
 hooks.weaponAttack.push((s,p,q,w)=>{if(is(w,'EDR_416'))summon(s,p,sheep,2)});
 const sleepDragon=token(2305,'躁动的雏龙',3,5,['龙'],{guard:true},4);
 hibernation.VAC_511=2;hibernation.GDB_842=5;
 reg('VAC_511');reg('GDB_842');
 hooks.end.push((s,p)=>{
   for(const u of p.board.slice())if(u.dormant){
     if(is(u,'VAC_511'))summon(s,p,sleepDragon);
     if(is(u,'GDB_842')){
       const next=p.board[p.board.indexOf(u)+1];
       if(alive(next)){destroy(s,next);u.wakeTurns-=2;if(u.wakeTurns<=0)awaken(s,u)}
     }
   }
 });
 // 抽到时施放的时空撕裂。由随从战吼从牌库施放时没有额外抽牌。
 const tearHit=(s,p)=>{const src=s.source;s.source={side:p.side,uid:p.uid,id:2306};damage(s,p,sd(p,3));s.source=src};
 const tear=token(2306,'时空撕裂',0,0,[],{text:'抽到时施放。对你的英雄造成3点伤害。'},0,{castOnDraw:tearHit,play:tearHit});
 const rift=(s,p)=>intoPile(s,p,tear,2);
 const consumeTear=(s,p)=>{
   const i=p.deck.findIndex(id=>sameCard(id,tear));
   if(i<0)return false;
   const [id]=p.deck.splice(i,1);
   log(s,'deckCast',p.side,'从牌库施放「'+tear.name+'」',{id});
   resolveDeckCast(s,p,card(id),tearHit);return true;
 };
 play('TIME_025',rift);
 play('TIME_026',(s,p)=>{addAll(s,p,1,1);rift(s,p)});
 play('TIME_027',(s,p,q)=>{distribute(s,()=>enemies(q),sd(p,6));rift(s,p)});
 play('TIME_028',(s,p,q,t,c,u)=>{if(consumeTear(s,p))buff(s,u,3,3)});
 play('TIME_029',(s,p,q,t,c,u)=>{if(consumeTear(s,p))copyOf(s,p,u)});
 play('TOY_916',(s,p)=>{const x=drawWhere(s,p,v=>v.spellSchool==='SHADOW');if(x)give(s,p,modifyCard(x,{temporary:true}))});
 play('EDR_483',(s,p)=>{
   p.maxMana=Math.max(0,p.maxMana-1);
   p.mana=Math.min(p.mana,p.maxMana);
   p.aCrystals=[...(p.aCrystals||[]),p.turns+2];
 });
 hooks.start.push((s,p)=>{
   if(!p.aCrystals?.length)return;
   const gain=Math.min(p.cap-p.maxMana,2*p.aCrystals.filter(n=>n<=p.turns).length);
   p.maxMana+=gain;p.mana+=gain;p.aCrystals=p.aCrystals.filter(n=>n>p.turns);
 });
 // 多步发现，提交选择时再改变手牌或牌库。
 const cheapSpell=x=>spell(x)&&x.cost<=3&&x.code!=='RLK_546';
 play('RLK_546',(s,p)=>discover(s,p,pool(p,cheapSpell),{mode:'aSwapFirst'}));
 play('TIME_730',(s,p)=>repeat(2,()=>discover(s,p,pool(p,beast),{mode:'aBeastBottom'})));
 play('TLC_451',(s,p)=>discover(s,p,p.deck.filter(id=>card(id).code!=='TLC_451'),{mode:'aTempDeck'}));
 const pocket=(s,p,seen=[])=>discover(s,p,pool(p,x=>spell(x)&&x.code!=='GDB_133'),{mode:'aPocket',seen});
 play('GDB_133',(s,p)=>pocket(s,p));
 const sparkPaths=['法师','德鲁伊'].map((job,i)=>token(2307+i,job+'法术',0,0,[],{text:'发现一张'+job+'法术牌。'},1));
 play('EDR_872',(s,p)=>discover(s,p,sparkPaths,{mode:'buff',aBoth:true,aSpark:true,title:'生命火花 · 抉择'}));
 hooks.choose.push((s,p,ch,x)=>{
   if(ch.aSpark){
     const job=x.id===2307?'法师':'德鲁伊';
     discover(s,p,generatedCards(p,v=>!v.generatedOnly&&spell(v)&&v.jobs.includes(job)&&v.code!=='EDR_872'));
     return true;
   }
   switch(ch.mode){
     case 'aSwapFirst':discover(s,p,pool(p,cheapSpell),{mode:'aSwapSecond',other:x.id});break;
     case 'aSwapSecond':
       give(s,p,modifyCard(ch.other,{setCost:x.cost}));
       give(s,p,modifyCard(x,{setCost:card(ch.other).cost}));break;
     case 'aBeastBottom':if(p.deck.length<60){p.deck.unshift(modifyCard(x,{atk:5,hp:5}));deckArrival(s,p,1,'bottom','choice')}break;
     case 'aTempDeck':{
       const i=p.deck.lastIndexOf(x.id);
       if(i>=0){p.deck.splice(i,1);give(s,p,modifyCard(x,{temporary:true}),true)}
       break;
     }
     case 'aPocket':
       give(s,p,x);
       if(!ch.ids.some(id=>ch.seen.includes(id)))pocket(s,p,[...ch.seen,...ch.ids]);
       break;
     default:return;
   }
   return true;
 });
 // 星灵：本回合、下一张及整局的折扣分别记录，费用只在打出时结算。
 const protoss=x=>x.protoss||/^SC_(75[0-9]|76[0-5]|783)$/.test(x.code);
 const zealot=card(2702);
 play('SC_761',(s,p,q,t,combo)=>drawModified(s,p,x=>x.hp&&protoss(x),combo?{cost:-2}:{}));
 play('SC_750',(s,p)=>{repeat(2,()=>drawWhere(s,p,protoss));summon(s,p,zealot)});
 play('SC_753',(s,p,q,t)=>{damage(s,t,sd(p,3));if(t.uid>=2&&!alive(t))p.aProtoss=(p.aProtoss||0)+1},'any');
 play('SC_755',(s,p)=>{p.aPylonNext=2});
 play('SC_759',(s,p)=>{armor(s,p,6);p.aChargeNext=2});
 play('SC_760',(s,p,q,t)=>{damage(s,t,sd(p,5));collect(s,p,x=>protoss(x)&&spell(x)&&x.code!=='SC_760')},'unit');
 const fleet=(s,p)=>repeat(2,()=>collect(s,p,x=>x.hp&&protoss(x)&&x.code!=='SC_762'));
 death('SC_762',fleet,{play:fleet});
 death('SC_764',(s,p)=>{p.aProtoss=(p.aProtoss||0)+1});
 hooks.cost.push((s,p,x,n)=>{
   if(!protoss(x))return;
   return n-(p.aPylon||0)-(x.hp?(p.aProtoss||0)+(p.protossDiscount||0)+(p.aGate||0):spell(x)?p.aCharge||0:0);
 });
 hooks.play.push((s,p,q,x)=>{
   if(!protoss(x))return;
   if(x.hp)p.aGate=0;
   p.aPylon=p.aPylonNext||0;p.aPylonNext=0;
   if(spell(x)){p.aCharge=p.aChargeNext||0;p.aChargeNext=0}
 });
 hooks.end.push((s,p)=>{p.aPylon=0});
 // 已启用回溯预览的效果均由同一份种子状态结算。
 play('TIME_000',(s,p)=>give(s,p,modifyCard(randomUnit(s,null),{cost:-3})));
 play('TIME_008',(s,p,q)=>{discard(s,p,()=>true);discard(s,q,()=>true)});
 play('TIME_433',(s,p,q)=>{const t=pickOne(s,crew(q));if(t){silence(s,t);destroy(s,t)}},'enemies');
 const contactBeast=token(2310,'觅食的狡兽',2,5,['野兽'],{guard:true},3);
 play('GDB_237',(s,p)=>summonMany(s,p,contactBeast,2),'space',{cost:(s,p)=>5-(p.discoveries||0)});
 play('GDB_434',(s,p)=>{p.aAsteroid=(p.aAsteroid||0)+1},null,{burst:(s,p)=>intoPile(s,p,card(2003),3)});
 // 灌注与英雄技能。触发技能和主动点击技能消耗不同。
 play('EDR_226',(s,p)=>{drawWhere(s,p,beast);imbue(s,p)});
 death('EDR_227',imbue);
 play('EDR_871',(s,p)=>{give(s,p,2701);imbue(s,p)});
 play('EDR_519',(s,p)=>{imbue(s,p);triggerSkill(s,p)});
 play('EDR_804',(s,p,q,t)=>{destroy(s,t);draw(s,p,3)},(s,p)=>crew(p).filter(v=>card(v.id).name==='小精灵'));
 play('EDR_449',imbue);
 play('EDR_970',(s,p,q)=>{
   for(const u of crew(q)){
     const n=Math.min(u.atk,2);u.aPriest=(u.aPriest||0)+n;buff(s,u,-n,0);
   }
   imbue(s,p);
 });
 hooks.start.push((s,p,q)=>{for(const v of crew(q))if(v.aPriest){buff(s,v,v.aPriest,0);delete v.aPriest}});
 play('EDR_231',(s,p,q,t)=>{heal(s,t,4);draw(s,p);imbue(s,p)},'any');
 play('EDR_518',(s,p)=>{imbue(s,p);oneHand(s,p,unit,{cost:-1})});
 play('GDB_846',(s,p)=>{p.powerOverride=byCode('GDB_846').id;p.used=false},null,{
   flags:{heroSkill:{name:'追踪术',text:'从你的牌库中发现一张牌。',cost:1}},skill:(s,p)=>discover(s,p,p.deck,{mode:'toyBox'})
 });
 // 主要组合牌和第二次选择。只记录刚拿到的那张实例，不用牌名作凭据。
 const mapOptions=(s,p,test)=>discover(s,p,pool(p,test),{mode:'aMap'});
 play('TLC_824',(s,p)=>mapOptions(s,p,x=>beast(x)&&x.atk%2===1));
 play('TLC_464',(s,p)=>{
   const seen=new Set(p.history.flatMap(id=>card(id).tribes));
   mapOptions(s,p,x=>x.hp&&x.tribes.some(t=>!seen.has(t)));
 });
 hooks.choose.push((s,p,ch,x)=>{
   if(ch.mode==='aMap'){
     if(give(s,p,x))followCard(s,p,p.hand.length-1,{aMap:ch.ids.filter(id=>id!==x.id),turn:s.turn});
     return true;
   }
 });
 hooks.play.push((s,p,q,x,u,price,t,index,followed=[])=>{
   for(const r of followed)if(r.kind?.aMap&&r.kind.turn===s.turn)discover(s,p,r.kind.aMap,{mode:'buff',title:'选择另一张地图奖励'});
 });
 const bud=token(2400,'永生花芽',0,1,[],{text:'亡语：召唤一个5/1的永生血瓣花。'},4,{death:(s,p)=>summon(s,p,byCode('TLC_234'))});
 death('TLC_234',(s,p)=>summon(s,p,bud));
 const sunken=token(2401,'沉没的刃豹',4,3,['野兽'],{rush:true,text:'突袭。亡语：从你的牌库中召唤一只野兽。'},4,{death:(s,p)=>fromPile(s,p,beast)});
 death('TSC_945',(s,p)=>{p.deck.unshift(sunken.id);deckArrival(s,p,1,'bottom')});
 play('ONY_029',(s,p)=>repeat(2,()=>findUnit(s,p,x=>hasType(x,'龙'),'aAmber')),'space');
 play('VAC_522',(s,p)=>discover(s,p,pool(p,x=>spell(x)&&x.cost<=3)));
 play('SC_751',(s,p)=>{p.aGate=(p.aGate||0)+3});
 play('GDB_439',(s,p,q,t)=>{buff(s,t,1,1);bubble(s,t)},'unit',{cost:(s,p,i)=>card(p.hand[i])?.handActive?0:2});
 play('TTN_430',(s,p)=>discover(s,p,p.deck.filter(id=>card(id).hp),{mode:'aProtocol',twice:!!card(s.source.id).forged}));
 play('TTN_477',(s,p,q,t)=>{const d=sd(p,3);repeat(card(s.source.id).forged?2:1,()=>{damage(s,t,d);collect(s,p,x=>spell(x)&&x.code!=='TTN_477')})},'any');
 play('TOY_802',(s,p)=>{p.mana=Math.min(p.maxMana,p.mana+1+(card(s.source.playedId)?.trades||0))});
 play('FIR_924',(s,p)=>darkDiscover(s,p,pool(p,devil),{mode:'aPanther'}));
 play('EDR_488',(s,p)=>darkDiscover(s,p,pool(p,deathCard)));
 play('EDR_654',(s,p)=>inHand(s,p,x=>x.hp&&x.darkGift,{cost:-2}));
 hooks.choose.push((s,p,ch,x)=>{
   if(ch.mode==='aProtocol'||ch.mode==='aPanther'){
     give(s,p,x);if(ch.twice||ch.mode==='aPanther')give(s,p,x);
     return true;
   }
 });
 const leafChoices=[token(2402,'绒草生长',0,0,[],{text:'获得法术伤害+1。'},0),token(2403,'悉心栽培',0,0,[],{text:'抽一张法术牌。'},0)];
 const leafPlay=(s,p,q,t,c,u)=>discover(s,p,leafChoices,{mode:'buff',aBoth:true,aLeaf:u.uid,title:'绿植幼龙 · 抉择'});
 token(2404,'绿植幼龙',1,1,['龙'],{text:'抉择：获得法术伤害+1；或者抽一张法术牌。'},1,{play:leafPlay});
 play('TOY_801',leafPlay);
 const rageChoices=[token(2405,'脊刺异变',0,0,[],{text:'本回合使你的英雄获得+4攻击力。'},0),token(2406,'鳞甲异变',0,0,[],{text:'获得8点护甲值。'},0)];
 const fury=token(2407,'野性之怒',0,0,[],{text:'抉择：本回合你的英雄获得+4攻击力；或者获得8点护甲值。'},3,{play:(s,p)=>discover(s,p,rageChoices,{mode:'buff',aBoth:true,aRage:true,title:'野性之怒 · 抉择'})});
 const excess=token(2408,'法力过剩',0,0,[],{text:'抽一张牌。'},0,{play:(s,p)=>draw(s,p)});
 const growth=token(2409,'野性成长',0,0,[],{spellSchool:'NATURE',text:'获得一个空的法力水晶。'},2,{play:(s,p)=>{if(p.maxMana<p.cap)p.maxMana++;else give(s,p,excess)}});
 play('GIFT_10',(s,p)=>findChanged(s,p,[fury,growth,byCode('CS2_012')],{temporary:true}));
 hooks.choose.push((s,p,ch,x)=>{
   if(ch.aLeaf){
     const v=entity(s,ch.aLeaf);
     if(x.id===2403)drawWhere(s,p,spell);else if(alive(v))v.spellPower=(v.spellPower||0)+1;
     return true;
   }
   if(ch.aRage){if(x.id===2405)tempAttack(s,p,4);else armor(s,p,8);return true}
 });
 const reopen=(s,p,code)=>locations(p).forEach(u=>{if(is(u,code))openLocation(s,u)});
 hooks.play.push((s,p,q,x)=>{if(spell(x))reopen(s,p,'VAC_522')});
 // 地标。结算使用效果时耐久已经扣除，最后一层也可用来召唤。
 const battleCry=x=>x.hp&&x.mechanics?.includes('BATTLECRY');
 play('VAC_517',(s,p)=>discover(s,p,pool(p,x=>x.hp&&x.guard)));
 hooks.armor.push((s,p)=>reopen(s,p,'VAC_517'));
 play('VAC_409',(s,p)=>{p.aParrot=(p.aParrot||0)+1});
 hooks.cost.push((s,p,c,n)=>p.aParrot&&battleCry(c)?n-p.aParrot:n);
 hooks.play.push((s,p,q,c)=>{if(battleCry(c)){p.aParrot=0;reopen(s,p,'VAC_409')}});
 play('TOY_359',(s,p,q)=>repeat(1+crew(p).filter(u=>belongs(u,'野兽')).length,()=>damage(s,pickOne(s,enemies(q)),1)));
 play('TOY_507',(s,p)=>drawModified(s,p,battleCry,{cost:-1}));
 play('TOY_850',(s,p)=>{p.tempPower=(p.tempPower||0)+1});
 hooks.end.push((s,p)=>{p.tempPower=0});
 play('TLC_449',(s,p)=>findChanged(s,p,pool(p,x=>x.hp&&x.cost===1),{temporary:true}));
 play('MIS_919',(s,p,q,t)=>give(s,p,opponentCopy(t.id,{setAtk:1,setHp:1,setCost:1})),'enemy');
 play('EDR_520',(s,p)=>{
   const n=p.mana;p.mana=0;
   playFree(s,p,pickOne(s,cards.filter(x=>spell(x)&&x.cost===n&&!x.generatedOnly)));
 });
 play('FIR_907',(s,p,q,t,combo,u)=>{
   const n=u.aTree=(u.aTree||0)+1;
   summon(s,p,randomUnit(s,n));armor(s,p,n);draw(s,p,n);p.mana=Math.min(p.maxMana,p.mana+n);
 });
 play('VAC_506',(s,p)=>{
   const sites=generatedCards(p,x=>x.type==='location');
   repeat(Math.min(2,openSlots(p)),()=>placeLocation(s,p,pickOne(s,sites)));
 });
 const silvermoon=(s,p,q,t,combo,u)=>{
   const n=u.aCity=(u.aCity??(is(u,'TIME_810t2')?2:is(u,'TIME_810t1')?1:0))+1;
   const v=n>=3?soft(s,crew(q)):pickOne(s,crew(q));
   if(!v)return;
   const hp=v.hp,d=damage(s,v,5);if(n>=2&&d>hp)damage(s,q,d-hp);
   if(u.hp&&n<3)u.id=byCode('TIME_810t'+n).id;
 };
 for(const k of ['TIME_810','TIME_810t1','TIME_810t2'])play(k,silvermoon,'enemies');
 play('TIME_436',(s,p,q,t,combo,u)=>{
   const n=u.aStream=(u.aStream||0)+1,test=x=>x.cost>=5&&hasType(x,'龙');
   if(n===1)summon(s,p,randomUnit(s,null,test));
   else discover(s,p,pool(p,test),{mode:'aDragonStream',copy:n>=3});
   if(u.hp&&n<3)u.id=byCode('TIME_436t'+n).id;
 },null,{can:(s,p,q,v)=>roomForLocationEffect(p,v)});
 hooks.choose.push((s,p,ch,x)=>{
   if(ch.mode==='aDragonStream'){summon(s,p,x);if(ch.copy)give(s,p,x);return true}
 });
 // 组件的主动能力只在牌面指定的时机触发，其余被动效果由星舰继承。
 const piece={piece:true};
 reg('GDB_103',{flags:piece});
 hooks.cost.push((s,p,x,n)=>{
   if(spell(x)&&!p.turnCards.some(id=>spell(card(id))))return n-crew(p).reduce((a,v)=>a+parts(v,'GDB_103'),0);
 });
 reg('GDB_108',{flags:piece,spell:(s,p,q,u,x)=>{
   if(x.spellSchool==='ARCANE'&&!p.aReactor){p.aReactor=true;playFree(s,p,x);delete p.aReactor}
 }});
 reg('GDB_107',{flags:piece});
 hooks.play.push((s,p,q,x,u)=>{
   if(u)for(const v of crew(q))repeat(parts(v,'GDB_107'),()=>{if(alive(v)&&alive(u))strike(s,v,u)});
 });
 death('GDB_111',(s,p,q,u)=>damage(s,pickOne(s,enemies(q)),u.atk,u),{flags:piece});
 reg('GDB_104',{flags:piece,burst:(s,p,q,u)=>blast(s,sample(s,crew(q),2),u.atk,u)});
 reg('GDB_109',{flags:piece});
 const missiles=(s,p,q,u)=>blast(s,enemies(q),1,u);
 play('SC_409',(s,p,q,t,combo,u)=>missiles(s,p,q,u),null,{flags:piece,launch:missiles});
 play('SC_407',(s,p,q,t)=>{lifeTo(s,t,1);p.launchDiscount=(p.launchDiscount||0)+2},'unit');
 play('SC_413',(s,p,q,t,c,u)=>{
   const v=pickOne(s,crew(q));if(!v)return;
   const hp=v.hp,n=damage(s,v,10,u);
   if(p.launched?.length&&n>hp)damage(s,q,n-hp,u);
 });
 play('GDB_856',(s,p)=>{
   if(building(p))for(const x of sample(s,cards.filter(x=>!x.generatedOnly&&x.spellSchool==='ARCANE'),3))give(s,p,modifyCard(x,{cost:-2}));
 });
 play('GDB_845',(s,p,q,t)=>{const d=sd(p,3),row=s.p[t.side].board,i=row.indexOf(t);damage(s,t,d);if(building(p))blast(s,[row[i-1],row[i+1]],d)},'unit');
 const dread=token(2410,'邪脉大恶魔',6,6,['恶魔'],{guard:true},6);
 play('GDB_124',(s,p)=>{
   if(building(p))summonMany(s,p,dread,2);else p.aDread=[...(p.aDread||[]),p.turns+2];
 });
 hooks.start.push((s,p)=>{
   if(!p.aDread?.length)return;
   p.aDread=p.aDread.filter(turn=>{if(turn>p.turns)return true;summonMany(s,p,dread,2);return false});
 });
 // 抽牌、额外法术来源及套牌外卡牌。
 reg('GDB_841');reg('TLC_483');
 hooks.afterChoice.push((s,p,ch,x)=>{
   if(['buff','clue','rewind'].includes(ch.mode))return;
   const scouts=crew(p).filter(v=>is(v,'GDB_841')).length;
   const discount=crew(p).filter(v=>is(v,'TLC_483')).length;
   if(discount){
     const i=p.hand.length-1;
     if(i>=0&&sameCard(p.hand[i],x))modifyHand(s,p,i,{cost:-discount});
   }
   repeat(scouts,()=>give(s,p,x));
 });
 play('GDB_125',(s,p)=>heal(s,p,p.hurt));
 play('WORK_007',(s,p,q,t)=>destroy(s,t),'unit',{flags:{temporary:true}});
 play('EDR_489',(s,p)=>{p.payEnemyHp=true});
 death('TLC_467',(s,p)=>rollCards(s,p,pool(p,x=>x.spellSchool==='FEL'),2,{payHp:true}));
 play('TLC_364',(s,p)=>inHand(s,p,x=>!isStarting(p,x),{cost:-1}));
 play('LOOT_537',(s,p)=>inHand(s,p,x=>!isStarting(p,x),{cost:-2}));
 reg('DINO_409',{cost:(s,p)=>7-(p.aOut||0)});
 play('GDB_121',(s,p)=>{p.aDemonDeal=(p.aDemonDeal||0)+1});
 hooks.cost.push((s,p,x,n)=>p.aDemonDeal&&devil(x)&&!isStarting(p,x)?n-p.aDemonDeal:n);
 hooks.play.push((s,p,q,x,u,price,t,index)=>{
   if(index!==-1&&!isStarting(p,x)){
     p.aOut=(p.aOut||0)+1;
     if(devil(x))p.aOutsideDemons=[...(p.aOutsideDemons||[]),originalId(x)];
   }
 });
 play('GDB_128',(s,p)=>shuffle((p.aOutsideDemons||[]).slice(),s).forEach(id=>summon(s,p,id)));
 play('VAC_941',(s,p)=>{
   p.skillJob='术士';p.imbued=false;delete p.powerOverride;p.used=false;
   const list=generatedCards(p,v=>!v.generatedOnly&&v.jobs.includes('术士')&&v.code!=='VAC_941');
   for(const zone of [p.deck,p.hand])zone.forEach((id,i)=>{
     if(!card(id).jobs.includes('术士'))zone[i]=modifyCard(pickOne(s,list),{cost:-1,generated:true});
   });
 });
 reg('FIR_955');
 hooks.damage.push((s,t,n)=>{
   if(t.uid>=2||s.active!==t.side)return;
   const p=s.p[t.side],q=s.p[1-t.side];
   for(const v of crew(p))if(is(v,'FIR_955'))damage(s,pickOne(s,crew(q)),3,v);
 });
 play('EDR_482',(s,p)=>{const d=sd(p,3);heal(s,p,12);p.aApples=[...(p.aApples||[]),{d,left:2,id:byCode('EDR_482').id}]});
 hooks.end.push((s,p)=>{
   if(p.aApples?.length)p.aApples=p.aApples.map(a=>{
     damage(s,p,a.d,{id:a.id,side:p.side,uid:p.uid});return {...a,left:a.left-1};
   }).filter(a=>a.left>0);
 });
 play('EDR_234',(s,p)=>repeat(2,()=>{const i=p.hand.length;draw(s,p);if(p.hand.length>i)followCard(s,p,i,{lockUntil:p.turns+2})}));
 play('TIME_033',(s,p)=>repeat(2,()=>playFree(s,p,pickOne(s,cards.filter(x=>x.spellSchool==='NATURE'&&!x.generatedOnly)))));
 play('TIME_602',(s,p,q)=>strike(s,summon(s,p,randomUnit(s,3,beast)),pickOne(s,enemies(q))),'space');
 play('TIME_014',(s,p)=>{
   let mana=12;
   while(mana>0&&openSlots(p)){
     const x=pickOne(s,cards.filter(c=>c.hp&&c.cost>0&&c.cost<=mana&&!c.generatedOnly));if(!x)break;
     summon(s,p,x);mana-=x.cost;
   }
   p.overload+=3;
 },'space');
 play('GDB_857',(s,p)=>findChanged(s,p,pastCards(x=>x.hp&&x.cost===10,'德鲁伊'),{setCost:1}));
 play('TIME_857',(s,p)=>repeat(2,()=>findChanged(s,p,pastCards(x=>spell(x)&&x.spellSchool==='ARCANE','法师'),{cost:-2})));
 reg('TIME_013',{spell:(s,p)=>discover(s,p,pastCards(x=>spell(x)&&x.spellSchool==='NATURE','萨满祭司'))});
 play('MIS_701',(s,p,q)=>allUnits(p,q).forEach(v=>transform(s,v,pickOne(s,pastCards(x=>x.hp&&legend(x))))));
 reg('TOY_355');
 hooks.death.push((s,p,q,u)=>{
   if(!belongs(u,'野兽'))return;
   for(const v of crew(p))if(is(v,'TOY_355'))rollCards(s,p,pastCards(x=>legend(x)&&beast(x)),1,{cost:-2});
 });
 play('TOY_385',(s,p)=>{
   if(!p.aWarp&&p.history.filter(id=>hasType(card(id),'龙')).length>=8)p.extraTurn=p.aWarp=true;
 });
 reg('TLC_811');
 hooks.beforeAttack.push((s,p,q,u)=>{
   if(u===p)return;
   for(const v of crew(p))if(v!==u&&is(v,'TLC_811'))lifeTo(s,u,v.hp);
 });
 const bigBear=token(2411,'抱抱泰迪熊',8,8,['野兽'],{guard:true,elusive:true,lifesteal:true},8);
 reg('MIS_300');
 const babyFish=token(2412,'模塑鱼人宝宝',1,1,['鱼人'],{rush:true});
 const playBaby=(s,p,q,t,combo,u)=>summon(s,p,modifyCard(babyFish,{setAtk:u.atk,setHp:u.hp}));
 const bigFish=token(2413,'水宝宝鱼人',8,8,['鱼人'],{text:'大型。战吼：召唤一个与本随从属性相同的突袭鱼人宝宝。'},8,{play:playBaby});
 play('MIS_307',playBaby);
 hooks.play.push((s,p,q,x)=>{
   if(x.code==='MIS_307')give(s,p,bigFish);
   if(x.code==='MIS_300')give(s,p,bigBear);
 });
 const firmBear=token(2414,'稳重的小熊',3,3,['野兽'],{guard:true,text:'嘲讽。在你的回合开始时，若仍在手牌中则获得+1/+1。'},3);
 play('WORK_024',(s,p)=>repeat(2,()=>give(s,p,firmBear)));
 hooks.start.push((s,p)=>inHand(s,p,x=>sameCard(x,firmBear),{atk:1,hp:1}));
 play('TOY_527',(s,p,q,t)=>{t.aDormantCopies=(t.aDormantCopies||0)+2},'ally');
 play('DINO_429',(s,p,q,t)=>{statsTo(s,t,1,1);t.aMask=(t.aMask||0)+1},'unit');
 hooks.rattle.push((s,p,q,u)=>{
   if(u.aDormantCopies)repeat(u.aDormantCopies,()=>summon(s,p,u.id,2));
   if(u.aMask)repeat(u.aMask,()=>blast(s,allUnits(p,q),2,u));
 });
 const endlessBanana=token(2415,'无穷香蕉',0,0,[],{text:'使一个随从获得+1/+1。本牌会保留在你手中。'},1,{
   target:'unit',play:(s,p,q,t)=>{buff(s,t,1,1);give(s,p,2415)}
 });
 play('TIME_042',(s,p)=>{for(let i=p.hand.length-1;i>=0;i--)discardAt(s,p,i);give(s,p,endlessBanana)});
 play('GDB_136',(s,p)=>archmage(s,p));
 const archmage=(s,p)=>discover(s,p,pool(p,spell),{mode:'aArchmage'});
 play('YOG_507',(s,p)=>discover(s,p,pool(p,x=>spell(x)&&x.code!=='YOG_507'),{mode:'aCopyCast'}));
 hooks.choose.push((s,p,ch,x)=>{
   if(ch.mode==='aArchmage'){
     if(give(s,p,modifyCard(x,{cost:-1})))followCard(s,p,p.hand.length-1,{aArchmage:s.turn});
     return true;
   }
   if(ch.mode==='aCopyCast'){
     if(give(s,p,x)&&cost(s,p,p.hand.length-1)<=p.mana)playFree(s,p,x,true);
     return true;
   }
 });
 hooks.play.push((s,p,q,x,u,n,t,index,followed=[])=>{
   if(followed.some(r=>r.kind?.aArchmage===s.turn))archmage(s,p);
 });
 reg('MIS_303',{spell:(s,p,q,u,c,price)=>{
   if(!p.aMagician){p.aMagician=true;playFree(s,p,pickOne(s,cards.filter(v=>spell(v)&&v.cost===price+1&&!v.generatedOnly)));delete p.aMagician}
 }});
 play('TOY_378',(s,p)=>{
   const byCost=new Map();
   for(const id of p.history){const c=card(id);if(!spell(c)||c.code==='TOY_378')continue;
     if(!byCost.has(c.cost))byCost.set(c.cost,[]);byCost.get(c.cost).push(id);
   }
   for(const n of [...byCost.keys()].sort((a,b)=>a-b))playFree(s,p,pickOne(s,byCost.get(n)),true);
 });
 play('VAC_415',(s,p)=>{
   if(p.aParrotReplay)return;
   p.aParrotReplay=true;
   for(const id of p.previousCards||[])if(card(id).code!=='VAC_415')playFree(s,p,id);
   delete p.aParrotReplay;
 });
 play('VAC_407',(s,p)=>{if(p.aLastEnemy)playFree(s,p,p.aLastEnemy,true)});
 play('VAC_961',(s,p)=>{if(p.aLastOne&&!p.aRepeatOne){p.aRepeatOne=true;playFree(s,p,p.aLastOne);delete p.aRepeatOne}});
 hooks.play.push((s,p,q,x,u,n,t,i)=>{
   if(spell(x)&&t?.side===q.side)p.aLastEnemy=originalId(x);
   if(i!==-1&&n===1)p.aLastOne=originalId(x);
 });
 // 持有进度附着于单张手牌，抽到同名牌时互不继承。
 const heldReady=s=>s.source?.followed?.some(mark=>mark.kind==='aReady');
 play('TIME_702',(s,p,q,t)=>{damage(s,t,sd(p,3));if(heldReady(s))armor(s,p,5)},'any');
 play('TIME_213',(s,p,q,t,c,u)=>{if(heldReady(s)){buff(s,u,1,1);draw(s,p)}});
 hooks.play.push((s,p,q,x,u,n,t,index,followed=[])=>{
   const code=unit(x)?'TIME_702':x.spellSchool==='NATURE'?'TIME_213':null;
   if(code)for(let i=0;i<p.hand.length;i++){
     if(card(p.hand[i]).code===code&&!p.follow?.some(r=>r.slot===i&&r.kind==='aReady'))followCard(s,p,i,'aReady');
   }
   for(const mark of followed){
     if(mark.kind?.aToki){
       const key=mark.kind.aToki,count=(p.aToki?.[key]||0)+1;
       p.aToki={...p.aToki,[key]:count};
       if(count===3)give(s,p,byCode('TIME_861'));
     }
     if(u&&mark.kind==='aOuroboros')u.aOuroboros=(u.aOuroboros||0)+1;
   }
 });
 play('TIME_861',(s,p)=>{
   const key=s.track=(s.track||0)+1;
   for(const c of sample(s,pastCards(spell),3)){
     if(give(s,p,c))followCard(s,p,p.hand.length-1,{aToki:key});
   }
 });
 play('WORK_026',(s,p)=>repeat(3,()=>{
   const i=p.hand.length;draw(s,p);
   if(i<p.hand.length)followCard(s,p,i,{aBurn:p.turns+3});
 }));
 hooks.start.push((s,p)=>{
   for(const mark of (p.follow||[]).filter(r=>r.kind?.aBurn<=p.turns).sort((a,b)=>b.slot-a.slot)){
     const id=takeFromHand(p,mark.slot);if(id!=null)log(s,'burn',p.side,label(p)+'的「'+card(id).name+'」被烧毁',{id});
   }
 });
 play('TIME_030',(s,p)=>{
   const i=pickOne(s,p.hand.map((id,i)=>card(id).hp?i:-1).filter(i=>i>=0));if(i==null)return;
   const x=card(takeFromHand(p,i));
   for(const round of [Math.floor,Math.ceil])give(s,p,modifyCard(x,{setCost:round(x.cost/2),setAtk:round(x.atk/2),setHp:Math.max(1,round(x.hp/2))}));
 });
 play('TOY_524',(s,p,q,t,c,u)=>{
   const i=p.hand.length,x=drawWhere(s,p,devil);
   if(x&&p.hand[i]===x.id)u.aSwap=[...(u.aSwap||[]),followCard(s,p,i,'aSwap')];
 },null,{death:(s,p,q,u)=>{
   for(const key of u.aSwap||[]){
     const mark=p.follow?.find(r=>r.n===key);
     if(!mark||!openSlots(p)||!sameCard(p.hand[mark.slot],mark.id))continue;
     summonFrom(s,p,'hand',takeFromHand(p,mark.slot));give(s,p,u.id,true);
   }
 }});
 // 改换牌面保留该张牌已有的费用调整、临时状态和金色版本。
 const aFace=changeSpellFace;
 const aFlyer=(s,p,q,t,d,extra)=>{
   const row=s.p[t.side].board,i=row.indexOf(t),others=[row[i-1],row[i+1]].filter(alive);
   damage(s,t,d);
   for(const u of others)if(extra)damage(s,u,extra);else freeze(s,u);
 };
 play('WORK_050',(s,p)=>repeat(2,()=>drawModified(s,p,unit,{atk:2,hp:2})));
 play('WORK_017',(s,p,q,t)=>{buff(s,t,2,2);t.immune=t.tempImmune=true},'unit');
 play('WORK_030',(s,p,q,t)=>aFlyer(s,p,q,t,sd(p,3),0),'unit');
 token(2416,'达拉然宣传单',0,0,[],{jobs:['德鲁伊'],spellSchool:'ARCANE',text:'抽两张法术牌，其法力值消耗减少（1）点。（每回合翻面。）'},4,
   {play:(s,p)=>repeat(2,()=>drawModified(s,p,spell,{cost:-1}))});
 token(2417,'吉尔尼斯宣传单',0,0,[],{jobs:['牧师'],spellSchool:'SHADOW',text:'沉默一个随从并使其获得-2/-2。（每回合翻面。）'},2,
   {target:'unit',play:(s,p,q,t)=>{silence(s,t);buff(s,t,-2,-2)}});
 token(2418,'黑石山宣传单',0,0,[],{jobs:['萨满祭司'],spellSchool:'FIRE',text:'对一个随从造成3点伤害并对其相邻随从造成1点。（每回合翻面。）'},2,
   {target:'unit',play:(s,p,q,t)=>aFlyer(s,p,q,t,sd(p,3),sd(p,1))});
 const aFlyerCodes=['WORK_050','WORK_017','WORK_030'];
 hooks.start.push((s,p)=>{
   p.hand.forEach((id,i)=>{
     const c=card(id),front=aFlyerCodes.indexOf(c.code);
     // Only the three legacy flyer tokens and their gold variants flip by ID.
     // Extended prints can have the same remainder modulo 5000.
     const base=originalId(c);
     const back=c.code?.endsWith('t')?aFlyerCodes.indexOf(c.code.slice(0,-1)):base<8192?base%5000-2416:-1;
     if(front>=0)p.hand[i]=aFace(c,2416+front);
     else if(back>=0&&back<3)p.hand[i]=aFace(c,byCode(aFlyerCodes[back]).id);
   });
 });
 play('FIR_911',(s,p)=>draw(s,p));
 play('FIR_916',(s,p,q)=>blast(s,crew(q),sd(p,1)));
 for(const n of [2,3]){
   const tail=n===3?'本回合结束时弃掉！':'2回合后弃掉！';
   token(2417+n,'焚火林地',0,0,[],{jobs:['法师'],code:'FIR_911',spellSchool:'FIRE',aLevel:n,text:'抽'+n+'张牌。'+tail},2,{play:(s,p)=>draw(s,p,n)});
   token(2419+n,'焚火飞升',0,0,[],{jobs:['牧师'],code:'FIR_916',spellSchool:'FIRE',aLevel:n,text:'对所有敌方随从造成'+n+'点伤害。'+tail},2,{play:(s,p,q)=>blast(s,crew(q),sd(p,n))});
 }
 hooks.end.push((s,p)=>{
   for(let i=p.hand.length-1;i>=0;i--){
     const x=card(p.hand[i]);
     if(x.code!=='FIR_916'&&x.code!=='FIR_911')continue;
     if(x.aLevel===3)discardAt(s,p,i);
     else p.hand[i]=aFace(x,(x.code==='FIR_911'?2418:2420)+(x.aLevel||1));
   }
 });
 play('VAC_443',(s,p)=>{p.aSurf=true});
 hooks.draw.push((s,p,q,x,i)=>{
   if(!p.aSurf||!spell(x)||!sameCard(p.hand[i],x))return;
   p.aSurf=false;playFree(s,p,takeFromHand(p,i));draw(s,p);
 });
 const aLesson=(s,p,q,t)=>{
   const id=card(s.source.playedId)?.payload;
   if(id)playFree(s,p,id,false,t);
 };
 token(2423,'上层精灵小学生',2,2,[],{payloadKind:'student',text:'战吼：施放学会的法术。'},2,{play:aLesson});
 play('TIME_704',(s,p)=>{
   if(give(s,p,2423))discover(s,p,pastCards(x=>spell(x)&&x.cost>=7,'德鲁伊'),{mode:'aTeach',slot:p.hand.length-1,title:'教给小学生一项法术'});
 });
 for(let i=1;i<=15;i++)token(2423+i,'童话泥浆怪',i,i,[],{payloadKind:'student',text:'战吼：施放学会的法术。'},i,{play:aLesson});
 play('TOY_504',(s,p)=>repeat(2,()=>{
   const i=p.hand.length,x=drawWhere(s,p,v=>spell(v)&&v.cost>=5);
   if(x&&p.hand[i]===x.id)p.hand[i]=modifyCard(2423+Math.min(15,x.cost),{payload:originalId(x)});
 }));
 play('VAC_408',(s,p)=>discover(s,p,p.deck.filter(id=>card(id).hp),{mode:'aBird'}));
 menu(2439,'保留法术','将发现的法术牌置入你的手牌。');
 menu(2440,'交给对手','将发现的法术牌置于你对手的牌库顶。');
 play('EDR_517',(s,p)=>discover(s,p,pool(p,spell),{mode:'aFate'}));
 hooks.choose.push((s,p,ch,x)=>{
   if(ch.mode==='aTeach'){if(sameCard(p.hand[ch.slot],2423))modifyHand(s,p,ch.slot,{payload:originalId(x)});return true}
   if(ch.mode==='aBird'){
     const i=p.deck.lastIndexOf(x.id);if(i<0)return true;
     p.deck.splice(i,1);give(s,p,x,true);
     bothZones(s,p,v=>sameCard(v,x),{atk:2,hp:1});
     for(const u of crew(p))if(sameCard(u.id,x))buff(s,u,2,1);
     return true;
   }
   if(ch.mode==='aFate'){discover(s,p,[2439,2440],{mode:'buff',aFate:x.id,title:'如何处理「'+x.name+'」？'});return true}
   if(ch.aFate){if(x.id===2439)give(s,p,ch.aFate);else{const q=s.p[1-p.side];q.deck.push(ch.aFate);deckArrival(s,q,1,'top','hidden')}return true}
 });
 reg('EDR_031',{end:(s,p)=>repeat(3,()=>{if(p.deck.length&&s.phase==='battle')playFree(s,p,p.deck.pop())})});
 // 由存档牌面指定的衍生效果。每个选择和每个箱子均可单独存读档。
 token(2441,'月火术',0,0,[],{jobs:['德鲁伊'],spellSchool:'ARCANE',payloadKind:'spellBonus',text:'造成1点伤害。'},0,{target:'any',play:(s,p,q,t)=>damage(s,t,sd(p,1))});
 token(2442,'星火术',0,0,[],{jobs:['德鲁伊'],spellSchool:'ARCANE',payloadKind:'spellBonus',text:'造成5点伤害。抽一张牌。'},6,{target:'any',play:(s,p,q,t)=>{damage(s,t,sd(p,5));draw(s,p)}});
 play('EDR_874',(s,p)=>[2441,2442].forEach(id=>give(s,p,modifyCard(id,{payload:1}))));
 token(2443,'纯净藤蔓',0,0,[],{jobs:['牧师'],spellSchool:'HOLY',text:'选择一个随从。如果是友方随从，使其获得+2生命值；如果是敌方随从，使其获得-2生命值。'},1,
   {target:'unit',play:(s,p,q,t)=>buff(s,t,0,t.side===p.side?2:-2)});
 death('TLC_820',(s,p)=>give(s,p,2443));
 const aFelBeasts=[
   token(2444,'邪能啸天龙',5,3,['恶魔','野兽'],{rush:true,lifesteal:true},5),
   token(2445,'邪能迅猛龙',4,4,['恶魔','野兽'],{haste:true,elusive:true},5),
   token(2446,'邪能恐角龙',3,5,['恶魔','野兽'],{guard:true,reborn:true},5)
 ];
 death('TLC_479',(s,p)=>summon(s,p,pickOne(s,aFelBeasts)));
 token(2447,'打包箱',0,0,[],{payloadKind:'aBox',text:'将打包的随从置入你的手牌。'},2,{
   play:(s,p)=>{for(const id of s.aBoxes?.[card(s.source.id)?.payload]||[])give(s,p,id)}
 });
 play('TOY_879',(s,p,q)=>{
   const items=allUnits(p,q).map(u=>u.id),key=s.track=(s.track||0)+1;
   for(const v of [p,q])v.board=v.board.filter(u=>!alive(u));
   s.aBoxes={...s.aBoxes,[key]:items};intoPile(s,q,card(modifyCard(2447,{payload:key})),1);
 });
 token(2448,'世界之蛇乌洛波斯',8,8,['野兽'],{guard:true,text:'嘲讽。亡语：使你手牌中的一张随从牌获得亡语，召唤乌洛波斯。'},8,{
   death:(s,p)=>{
     const i=pickOne(s,p.hand.map((id,i)=>card(id).hp?i:-1).filter(i=>i>=0));
     if(i!=null)followCard(s,p,i,'aOuroboros');
   }
 });
 hooks.damage.push((s,u,n)=>{if(u.uid<2&&u.side===s.active)u.aWounds=(u.aWounds||0)+n});
 play('VAC_945',(s,p)=>{if(p.aWounds>=8)summon(s,p,2448)});
 hooks.death.push((s,p,q,u)=>{
   if(!hasRattle(u))return;
   p.aFallen=[...(p.aFallenTurn===s.turn?p.aFallen:[]),p.graves.length-1];p.aFallenTurn=s.turn;
 });
 play('EDR_491',(s,p,q,t,c,u)=>{
   if(p.aFallenTurn===s.turn)u.aInheritance=[...(u.aInheritance||[]),...p.aFallen.map(idx=>[p.side,idx])];
 });
 hooks.rattle.push((s,p,q,u)=>{
   if(u.aOuroboros)summonMany(s,p,2448,u.aOuroboros);
   for(const [side,idx] of u.aInheritance||[]){
     const lost=s.p[side].graves[idx];
     if(lost)rattle(s,p,q,{...lost,side:p.side,uid:u.uid,atk:u.atk,maxHp:u.maxHp,hp:u.hp},true);
   }
 });
 death('TOY_803',(s,p)=>{
   p.aJade=(p.aJade||0)+1;
   for(const v of crew(p))if(is(v,'TOY_803'))buff(s,v,1,1);
   bothZones(s,p,x=>x.code==='TOY_803',{atk:1,hp:1});
   intoPile(s,p,card(modifyCard(byCode('TOY_803'),{atk:p.aJade,hp:p.aJade})),2);
 });
 hooks.summon.push((s,p,q,u)=>{
   if(is(u,'TOY_803')&&p.aJade&&u.atk===1&&u.hp===1)buff(s,u,p.aJade,p.aJade);
 });
 play('TIME_859',(s,p)=>{
   const group=[summon(s,p,randomUnit(s,10)),summon(s,p,randomUnit(s,1))].filter(Boolean);
   const vals=shuffle(group.flatMap(u=>[u.atk,u.hp]),s);
   for(const v of group)statsTo(s,v,vals.pop(),vals.pop());
 },'space');
 play('SC_758',(s,p,q,t,c,u)=>{
   const n=1+p.history.filter(id=>spell(card(id))&&protoss(card(id))).length;
   repeat(2,()=>blast(s,enemies(q),n,u));
 });
 play('MIS_027',(s,p,q,t)=>aDomino(s,t,sd(p,2)),'unit');
 const aDomino=(s,t,n)=>{
   const row=s.p[t.side].board.slice(),i=row.indexOf(t),d=pickOne(s,[-1,1].filter(d=>alive(row[i+d])));
   damage(s,t,n);
   if(d)for(let k=i+d;alive(row[k]);k+=d)damage(s,row[k],++n);
 };
 const aBeam=(s,p)=>{
   if(!is(p.weapon,'GDB_843'))return;
   const w=p.weapon,gain=(p.discoveryTurn===s.turn?2:0)-(w.aBoost||0);
   w.atk+=gain;w.aBoost=(w.aBoost||0)+gain;
   if(p.side===s.active)p.atk+=gain;
 };
 play('GDB_843',aBeam);
 hooks.afterChoice.push((s,p)=>aBeam(s,p));
 hooks.play.push((s,p,q,x)=>{
   if(spell(x)&&is(p.weapon,'GDB_843')&&!p.weapon.burst)p.weapon.burst=p.immune=p.tempImmune=true;
 });
 hooks.end.push((s,p)=>{
   if(p.weapon?.aBoost){p.weapon.atk-=p.weapon.aBoost;p.atk=Math.max(0,p.atk-p.weapon.aBoost);delete p.weapon.aBoost}
 });
 token(2449,'星系投影',0,0,[],{type:'location',durability:2,payloadKind:'student',text:'法术迸发：吸收下一个法术的能量。'},5,{
   can:(s,p,q,v)=>!!card(v.id)?.payload,
   play:(s,p,q,t,c,u)=>playFree(s,p,card(u.id).payload,false,t)
 });
 reg('GDB_136t',effects[2449]);
 death('GDB_447',(s,p)=>placeLocation(s,p,2449));
 hooks.play.push((s,p,q,x)=>{
   if(!spell(x))return;
   for(const v of locations(p))if((sameCard(v.id,2449)||is(v,'GDB_136t'))&&!card(v.id).payload)
     v.id=modifyCard(card(v.id).golden?foilId(2449):2449,{payload:originalId(x)});
 });
 // 选择分支后才请求合法目标。保留存档中的 34.0 抉择牌和旧版本牌范围。
 const aOne=c=>c?.mechanics?.includes('CHOOSE_ONE');
 play('WON_015',(s,p)=>{p.aFortress=s.turn});
 play('TTN_503',(s,p)=>{p.aChooseBoth=(p.aChooseBoth||0)+1});
 play('EDR_273',(s,p)=>discover(s,p,generatedCards(p,x=>aOne(x)&&!x.jobs.includes(p.job)&&!x.generatedOnly)));
 play('TIME_707',(s,p)=>{
   const list=pastCards(aOne);
   if(!list.length)return;
   const change=()=>modifyCard(pickOne(s,list),{cost:-1,generated:true});
   p.hand=p.hand.map(change);p.deck=p.deck.map(change);
   p.follow=[];p.tide=[];
 });
 menu(2450,'森林之援','抽一张法术牌。');
 menu(2451,'施加肥料','抽一张随从牌。');
 menu(2452,'树人生长','召唤三个2/2的树人。');
 menu(2453,'古树生长','将你的树人变形成为5/5并具有嘲讽的古树。');
 menu(2454,'致命射线','随机对两个敌方随从造成2点伤害。');
 menu(2455,'晕击星光','使一个敌方随从休眠2回合。');
 menu(2456,'操纵荆棘','消灭一个攻击力小于或等于3的随从。');
 menu(2457,'控制藤蔓','随机召唤一个法力值消耗为（2）的随从。');
 menu(2458,'暗处的身影','召唤两个3/6并具有嘲讽且无法攻击的恶魔。');
 menu(2459,'神智的终结','消灭一个敌方随从。');
 token(2460,'暗夜恐魔',3,6,['恶魔'],{guard:true,text:'嘲讽。无法攻击。'},3);
 hooks.summon.push((s,p,q,u)=>{if(sameCard(u.id,2460))u.cantAttack=true});
 const aAim=(p,q,id,magical=true)=>(id===2456?allUnits(p,q):crew(q)).filter(v=>validTarget(p,v,magical)&&(id!==2456||v.atk<=3));
 const aAimIds=[2455,2456,2459];
 const aFork=(s,p,ids,title,extra={})=>discover(s,p,ids,{mode:'buff',aBoth:true,aFork:true,title:title+' · 抉择',...extra});
 play('EDR_843',(s,p)=>aFork(s,p,[2450,2451],'森林再生',{forceBoth:s.source.followed?.some(r=>r.kind?.aGrowth<=p.turns)}));
 play('TTN_926',(s,p)=>aFork(s,p,[2452,2453],'生长古树'));
 play('GDB_851',(s,p,q)=>aFork(s,p,aAim(p,q,2455).length?[2454,2455]:[2454],'星域相变射线',{n:sd(p,2)}),'enemies');
 const aForkIds=(p,q,kill,spawn)=>[aAim(p,q,kill).length?kill:null,openSlots(p)?spawn:null].filter(Boolean);
 play('EDR_463',(s,p,q)=>aFork(s,p,aForkIds(p,q,2456,2457),'暮光侵扰'),null,{can:(s,p,q)=>!!aForkIds(p,q,2456,2457).length});
 play('EDR_490',(s,p,q)=>aFork(s,p,aForkIds(p,q,2459,2458).reverse(),'麻痹睡眠'),null,{can:(s,p,q)=>!!aForkIds(p,q,2459,2458).length});
 const aUluuPool=[2141,2142,2150,2151,2152,2153,2307,2308,2402,2403,2450,2451,2452,2453,2454,2455,2456,2457,2458,2459];
 const aUluuOptions=s=>{
   const id=pickOne(s,aUluuPool);
   return [id,pickOne(s,aUluuPool.filter(i=>i!==id&&!(aAimIds.includes(i)&&aAimIds.includes(id))))];
 };
 hooks.start.push((s,p)=>{
   if(p.follow?.some(r=>r.kind?.aUluu))p.follow=p.follow.filter(r=>!r.kind?.aUluu);
   p.hand.forEach((id,i)=>{
     const x=card(id);
     if(x.code==='EDR_843'&&!p.follow?.some(r=>r.slot===i&&r.kind?.aGrowth))followCard(s,p,i,{aGrowth:p.turns+2});
     if(x.code==='GDB_854')followCard(s,p,i,{aUluu:aUluuOptions(s)});
   });
 });
 play('GDB_854',(s,p,q,t,c,u)=>{
   const pair=s.source.followed?.find(r=>r.kind?.aUluu)?.kind?.aUluu;
   if(pair)aFork(s,p,pair.filter(i=>!aAimIds.includes(i)||aAim(p,q,i,false).length),'乌鲁，泛天巨兽',{aUluu:u.uid});
 });
 hooks.choose.push((s,p,ch,x)=>{
   const q=s.p[1-p.side];
   if(ch.aChooseTarget){
     const v=entity(s,ch.uid);if(!alive(v))return true;
     if(ch.aChooseTarget===2455)sleepUnit(v,2);else destroy(s,v);
     return true;
   }
   if(!ch.aFork)return;
   const u=entity(s,ch.aUluu);
   switch(x.id){
     case 2141:summon(s,p,whale);break;
     case 2142:summonMany(s,p,otter,6);break;
     case 2150:damage(s,q,4,u);break;
     case 2151:summonMany(s,p,wolf,2);break;
     case 2152:summonMany(s,p,woods,3);break;
     case 2153:summonMany(s,p,eagle,2);break;
     case 2307:case 2308:discover(s,p,generatedCards(p,v=>spell(v)&&v.jobs.includes(x.id===2307?'法师':'德鲁伊')&&v.code!=='EDR_872'));break;
     case 2402:if(alive(u))u.spellPower=(u.spellPower||0)+1;break;
     case 2403:case 2450:drawWhere(s,p,spell);break;
     case 2451:drawWhere(s,p,unit);break;
     case 2452:summonMany(s,p,treant,3);break;
     case 2453:for(const v of crew(p))if(card(v.id).name==='树人')transform(s,v,ancient);break;
     case 2454:blast(s,sample(s,crew(q),2),ch.n||2,u);break;
     case 2455:case 2456:case 2459:selectUnit(s,p,aAim(p,q,x.id,!ch.aUluu),{aChooseTarget:x.id,title:x.text});break;
     case 2457:summon(s,p,randomUnit(s,2));break;
     case 2458:summonMany(s,p,2460,2);break;
   }
   return true;
 });
 // 瓦洛只接收已经给予随从的赐福。未选中的候选项不会触发。
 reg('EDR_487');
 hooks.darkGift.push((s,p,c)=>{
   const which=c.darkGift,wallow=x=>x.code==='EDR_487';
   const enhance=x=>modifyCard(x,{...gifts[which-1][1],darkGift:x.darkGift===9?9:which});
   const top=[];
   let copies=0;
   for(let i=p.deck.length-1;i>=0;i--){
     const x=card(p.deck[i]);if(!wallow(x))continue;
     copies++;
     if(which===10){p.deck.splice(i,1);top.push(enhance(x))}else p.deck[i]=enhance(x);
   }
   for(let i=p.hand.length-1;i>=0;i--){
     const x=card(p.hand[i]);if(!wallow(x))continue;
     copies++;
     if(which===10){takeFromHand(p,i);top.push(enhance(x))}else p.hand[i]=enhance(x);
   }
   if(top.length)p.deck.push(...top);
   if(which===9&&(copies||wallow(c)))p.aWallowEcho=(p.aWallowEcho||0)+(wallow(c)?2:1);
   if(wallow(c))return card(enhance(c));
 });
 hooks.summon.push((s,p,q,v)=>{
   if(is(v,'EDR_487')&&v.reborn&&v.darkGift)v.darkGift=6;
 });
 hooks.play.push((s,p,q,c,u)=>{
   if(!is(u,'EDR_487')||c.darkGift!==9)return;
   repeat(Math.min(openSlots(p),(p.aWallowEcho||1)-1),()=>summon(s,p,modifyCard(c,{setAtk:2,setHp:2})));
 });
 // 简便之行的 21 个候选效果。仅供相关旅行路线生成，不进入竞技场选牌。
 const modestSpell=(id,job,name,cost,school,text,target,play,can=null)=>
   token(id,name,0,0,[],{jobs:[job],spellSchool:school,text},cost,{target,play,can});
 token(2630,'酸性沼泽软泥怪',3,2,[],{text:'战吼：摧毁对手的武器。'},2,{play:(s,p,q)=>destroyWeapon(s,q)});
 modestSpell(2631,'圣骑士','生而平等',2,'HOLY','将所有随从的生命值变为1。',null,(s,p,q)=>allUnits(p,q).forEach(v=>lifeTo(s,v,1)));
 modestSpell(2632,'牧师','暗言术：灭',2,'SHADOW','消灭一个攻击力大于或等于5的随从。',(s,p,q)=>allUnits(p,q).filter(v=>v.atk>=5),(s,p,q,t)=>destroy(s,t));
 modestSpell(2633,'圣骑士','奉献',3,'HOLY','对所有敌人造成2点伤害。',null,(s,p,q)=>blast(s,enemies(q),sd(p,2)));
 modestSpell(2634,'法师','冰霜新星',3,'FROST','冻结所有敌方随从。',null,(s,p,q)=>crew(q).forEach(v=>freeze(s,v)));
 modestSpell(2635,'萨满祭司','妖术',3,'NATURE','将一个随从变为0/1并具有嘲讽的青蛙。','unit',(s,p,q,t)=>transform(s,t,frog));
 modestSpell(2636,'牧师','神圣新星',3,'HOLY','对所有敌方随从造成2点伤害，为所有友方角色恢复2点生命值。',null,(s,p,q)=>{
   blast(s,crew(q),sd(p,2));for(const target of [p,...crew(p)])heal(s,target,2);
 });
 modestSpell(2637,'萨满祭司','闪电风暴',3,'NATURE','对所有敌方随从造成3点伤害。过载（1）。',null,(s,p,q)=>{blast(s,crew(q),sd(p,3));p.overload++});
 modestSpell(2638,'牧师','暗影狂乱',3,'SHADOW','本回合内控制一个攻击力不超过3的敌方随从。',(s,p,q)=>crew(q).filter(v=>v.atk<=3),(s,p,q,t)=>{
   if(!alive(t)||!openSlots(p))return;
   q.board=q.board.filter(v=>v!==t);p.board.push(t);t.side=p.side;t.aBorrow=true;t.attacks=0;t.ready=true;t.fresh=false;
   log(s,'buff',p.side,'暂时控制「'+card(t.id).name+'」',{target:t.uid});
 },(s,p)=>openSlots(p)>0);
 hooks.end.push((s,p,q)=>{
   for(const t of p.board.filter(v=>v.aBorrow&&present(v))){
     delete t.aBorrow;
     if(!openSlots(q)){destroy(s,t);continue}
     p.board=p.board.filter(v=>v!==t);q.board.push(t);t.side=q.side;t.ready=false;t.fresh=true;t.attacks=0;
   }
 });
 modestSpell(2639,'牧师','群体驱散',4,'HOLY','沉默所有敌方随从，抽一张牌。',null,(s,p,q)=>{crew(q).forEach(v=>silence(s,v));draw(s,p)});
 modestSpell(2640,'牧师','暗言术：毁',4,'SHADOW','消灭所有攻击力大于或等于5的随从。',null,(s,p,q)=>allUnits(p,q).filter(v=>v.atk>=5).forEach(v=>destroy(s,v)));
 modestSpell(2641,'术士','暗影烈焰',4,'SHADOW','消灭一个友方随从，对所有敌方随从造成等同于其攻击力的伤害。','ally',(s,p,q,t)=>{
   const d=sd(p,t.atk);blast(s,crew(q),d);destroy(s,t);
 });
 modestSpell(2642,'术士','灵魂虹吸',4,'SHADOW','消灭一个随从，为你的英雄恢复3点生命值。','unit',(s,p,q,t)=>{destroy(s,t);heal(s,p,3)});
 modestSpell(2643,'战士','绝命乱斗',5,null,'随机保留一个随从，消灭其余所有随从。',null,(s,p,q)=>{
   const list=allUnits(p,q),survivor=pickOne(s,list);for(const v of list)if(v!==survivor)destroy(s,v);
 },(s,p,q)=>allUnits(p,q).length>=2);
 menu(2647,'星辰打击','对一个随从造成5点伤害。');
 menu(2648,'星辰陨落','对所有敌方随从造成2点伤害。');
 const starfallAims=(p,q)=>allUnits(p,q).filter(v=>validTarget(p,v,true));
 modestSpell(2644,'德鲁伊','星辰坠落',5,'ARCANE','抉择：对一个随从造成5点伤害；或者对所有敌方随从造成2点伤害。',null,(s,p,q)=>{
   const n=sd(p,2);discover(s,p,starfallAims(p,q).length?[2647,2648]:[2648],{mode:'buff',title:'星辰坠落 · 抉择',aBoth:true,aStarfall:n,source:s.source});
 });
 hooks.choose.push((s,p,ch,x)=>{
   if(!ch.aStarfall)return;
   const q=s.p[1-p.side];
   if(ch.uid!=null)damage(s,entity(s,ch.uid),ch.aStarfall+3,ch.source);
   else if(x.id===2647)selectUnit(s,p,starfallAims(p,q),{aStarfall:ch.aStarfall,source:ch.source,title:'选择星辰坠落的目标'});
   else blast(s,crew(q),ch.aStarfall,ch.source);
   return true;
 });
 modestSpell(2645,'潜行者','消失',6,null,'将所有随从移回其拥有者的手牌。',null,(s,p,q)=>{
   for(const t of allUnits(p,q).sort((a,b)=>a.uid-b.uid)){
     const player=s.p[t.side];
     if(player.hand.length>=10){destroy(s,t);continue}
     player.board=player.board.filter(v=>v!==t);give(s,player,t.id,true);
   }
 });
 modestSpell(2646,'术士','扭曲虚空',8,'SHADOW','消灭所有随从和地标。',null,(s,p,q)=>{
   allUnits(p,q).forEach(v=>destroy(s,v));for(const v of [...locations(p),...locations(q)])v.hp=0;
 });
 tourModest=[2630,2631,2632,2633,2634,2635,2636,2637,2638,byCode('CS2_012').id,2639,2984,2640,2641,2642,2643,2644,byCode('CS2_028').id,2645,2988,2646];
}
