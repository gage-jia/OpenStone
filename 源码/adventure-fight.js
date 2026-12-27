// Adventure data is optional. It stays outside the constructed and arena pools.
// Per-match counters are on players, never in this shared registry.
const adventureUnitNames=new Map();
function advCard(k){return typeof k==='number'?card(k):typeof k==='string'?byCode(k):k}
function advSpawn(s,p,k,n=1){
 let last=null;
 for(let i=0;i<n&&i<7&&openSlots(p);i++)last=summon(s,p,advCard(k));
 return last;
}
function advSetPower(p,k){
 const c=advCard(k);
 if(!c?.heroSkill)return false;
 p.powerOverride=c.id;p.used=false;delete p.skillJob;delete p.imbued;
 return true;
}
function advPower(p){return card(p.powerOverride)?.code||''}
function advBody(s,p,n,a,h,flags={},name=''){
 if(!openSlots(p))return;
 const c=advCard(n)||adventureUnitNames.get(name)||card(2701);
 const u=summon(s,p,{...c,atk:a,hp:h,...flags});
 if(u&&flags.rush)u.rush=u.ready=true;
 return u;
}
function adventureSetup(s,spec){
 if(!s||!spec||s.advStarted)return s;
 s.adventure=spec;s.advStarted=true;
 const [p,q]=s.p;
 for(const u of s.p){
   const i=u.side;
   const hp=Number(spec.hp?.[i]);
   if(Number.isFinite(hp)&&hp>0)u.hp=u.maxHp=hp;
   u.armor=Math.max(0,Number(spec.armor?.[i])||0);
   u.advBoss=spec.bossId;
   u.advStage=0;
   const owner=advCard(i?spec.bossId:spec.playerId);
   const key=i?spec.bossPower:spec.playerPower;
   if(!advSetPower(u,key)&&owner?.heroPowerDbfId){
     const found=Object.values(codes).find(c=>c.dbfId===owner.heroPowerDbfId&&c.type==='power');
     advSetPower(u,found);
   }
   const weapon=advCard(i?spec.bossWeapon:spec.playerWeapon);
   if(weapon){
     equipWeapon(s,u,weapon);
     // start() adds the equipped weapon's attack once on the first turn.
     u.atk=0;u.ready=false;
   }
   for(const id of (i?spec.bossBoard:spec.playerBoard)||[]){
     const v=advSpawn(s,u,id);
     if(v&&spec.mode===9){v.advShrine=true;u.advShrine=v.id;v.cantAttack=true}
   }
 }
 q.advNoDeck=!!spec.noDeck;
 const H=spec.heroic;
 if(advPower(q)==='BOM_06_Xurgon_004p')advSpawn(s,p,'BOM_06_SniperTavish_004t');
 if(advPower(q)==='LOOTA_BOSS_17p')p.deepBrann=q.deepBrann=true;
 switch(spec.bossId){
  case 'NAX7_01':advSpawn(s,q,'NAX7_02',2);give(s,p,byCode('NAX7_05'));break;
  case 'NAX9_01':for(const n of ['02','03','04'])advSpawn(s,q,'NAX9_'+n+(H?'H':''));break;
  case 'NAX10_01':equipWeapon(s,q,byCode(H?'NAX10_02H':'NAX10_02'));break;
  case 'NAX13_01':if(H){advSpawn(s,q,'NAX13_04H');advSpawn(s,q,'NAX13_05H')}break;
  case 'NAX14_01':if(!H)advSpawn(s,p,'NAX14_03');break;
  case 'BRMA03_1':advSpawn(s,q,H?'BRMA03_3H':'BRMA03_3');break;
  case 'BRMA04_1':advSpawn(s,q,H?'BRMA04_3H':'BRMA04_3',7);break;
  case 'BRMA08_1':p.cap=1;q.cap=H?2:1;break;
  case 'LOEA01_01':advSpawn(s,q,byCode(H?'LOEA01_11h':'LOEA01_11')||byCode('LOEA01_11h'));break;
  case 'LOEA07_02':case 'LOEA04_01':q.advNoDeck=true;break;
  case 'KARA_06_02':advSpawn(s,q,H?'KARA_06_01heroic':'KARA_06_01');break;
  case 'KARA_04_01h':advSpawn(s,p,'KARA_04_01');break;
  case 'KARA_07_01':q.advGuard=true;break;
  case 'KARA_11_01':p.maxMana=q.maxMana=10;break;
  case 'KARA_09_01':advSpawn(s,q,H?'KARA_09_03a_heroic':'KARA_09_03a',2);break;
  case 'KARA_12_01':p.advSpell=q.advSpell=H?5:3;break;
 }
 return s;
}
function adventurePhase(s){
 if(!s.adventure||s.phase!=='battle')return;
 for(const p of s.p){
  const phases=s.adventure.phases?.filter(x=>(x.side??1)===p.side);
  const v=phases?.[p.advStage];
  if(!v||p.hp>(v.hp||0))continue;
  p.advStage++;
  if(!(v.hp>0)){p.hp=p.maxHp=Math.max(1,v.maxHp||s.adventure.hp?.[p.side]||30);p.armor=v.armor||0}
  p.fatigue=0;
  if(v.deck?.length){
    p.deck=shuffle(v.deck.slice(),s);
    p.startingCards=v.deck.slice();
    while(p.hand.length)takeFromHand(p,p.hand.length-1);
    p.hand=p.deck.splice(0,Math.min(4,p.deck.length));
    p.advNoDeck=false;
  }
  advSetPower(p,v.power);
  log(s,'buff',p.side,label(p)+'进入阶段 '+(p.advStage+1),{target:p.uid,value:0});
 }
}
function adventureDamage(s,u,n,source){
 if(u.advHide)return 0;
 if(u.uid>=2)return s.adventure.heroic&&s.adventure.bossId==='LOEA14_1'&&u.side?1:n;
 const p=advPower(u),k=s.adventure.bossId;
 if(p==='BOM_06_Xurgon_004p'&&card(source?.id)?.code!=='BOM_06_SniperTavish_004t')return 0;
 if(p==='BOM_05_Cornelius_008p'&&source?.uid>=2)return 0;
 if(p==='BOM_07_Scabbs_Thelwater_004p'&&crew(u).some(x=>card(x.id).name.includes('锁头')))return 0;
 if(u.side===1){
   if(k==='NAX9_01'&&crew(u).some(x=>/^NAX9_0[234]/.test(card(x.id).code)&&!x.silenced))return 0;
   if(k==='KARA_06_02'&&crew(u).some(x=>is(x,'KARA_06_01')||is(x,'KARA_06_01heroic')))return 0;
   if(k==='KARA_09_01'&&!source?.advImp)return 0;
   if(k==='LOEA14_1')return 1;
 }
 if(k==='LOEA01_01'&&(u.side||!s.adventure.heroic)&&crew(u).some(x=>/^LOEA01_11/.test(card(x.id).code)&&!x.silenced))return 0;
 if((p==='ICCA09_001p'||p==='BOM_04_Neeru_007p')&&!(source?.uid===1-u.side&&s.p[1-u.side].weapon))return 0;
 return n;
}
function adventureProgram(c,clause){
 const special=advAction(c);if(special)return special;
 const parts=c.text.replace(/^英雄技能/,'').replace(/^吸血，/,'').replace(/[。]$/,'').split('。').filter(Boolean);
 const ops=parts.map(t=>clause(c,t)).filter(Boolean);
 if(!ops.length)return null;
 return {target:ops.find(x=>x.target)?.target||null,run(s,p,q,t){for(const op of ops)op.fn(s,p,q,t,null)}};
}
function installAdventureRules(clause){
 const imports=Object.values(codes).filter(c=>c.adventureOnly);
 if(!imports.length)return;
 for(const c of Object.values(codes)){
  if(c.hp&&c.type==='unit'&&!adventureUnitNames.has(c.name))adventureUnitNames.set(c.name,c);
  if(c.type==='weapon'&&!adventureWeapons.has(c.name))adventureWeapons.set(c.name,c);
 }
 for(const c of imports)if(!c.playable)reg(c.code,{});
 for(const c of imports)if(c.type==='power'){
   const passive=c.text.startsWith('被动')||/^(BOM_04_Neeru_007p|BOM_05_EllingTrias_005p|BOM_07_Scabbs_Thelwater_004p)/.test(c.code)||/^(LOEA04_02|LOEA07_03|DALA_BOSS_75p)/.test(c.code);
   const op=passive?null:adventureProgram(c,clause);
   const practice=!op&&!passive&&c.text&&c.cost<=10;
   const heroSkill={powerCode:c.code,name:practice?c.name+"·演练":c.name,text:practice?"演练效果：随机获得一张职业牌。":c.text,cost:c.cost,target:typeof op?.target==="function"?"unit":op?.target||null,passive:passive||(!op&&!practice)};
   c.adventureRule=passive||!practice&&!op?(advPassives.test(c.code)||c.text.includes('选择一位在战斗中协助')?'passive':'inactive'):practice?'practice':'active';
   reg(c.code,{flags:{heroSkill},skill:practice?(s,p)=>advRefill(s,p):op?.run});
 }
 advDetails();advPowerHooks();
}


// Generic reinforcements are confined to unhandled adventure-specific actions.
// Use the match's seeded stream in both simulations and the resolved match.
const advPools=new Map();
function advPool(key,test){
 if(!advPools.has(key))advPools.set(key,library.filter(x=>x.playable&&x.collectible&&test(x)));
 return advPools.get(key);
}
function advRefill(s,p,fee){
 const options=fee==null?advPool('job-'+p.job,x=>x.jobs?.includes(p.job)):
   advPool('spells-'+fee,x=>x.type==='spell'&&x.cost===fee&&!x.quest);
 give(s,p,pickOne(s,options)||pickOne(s,advPool('units',x=>x.hp&&x.cost<=4)));
}
function advTake(p,q,v,borrow=false){
 if(!v||!openSlots(p)||!q.board.includes(v))return;
 q.board.splice(q.board.indexOf(v),1);
 v.side=p.side;v.fresh=true;v.ready=!!(borrow||v.haste||v.rush);
 if(borrow){v.attacks=0;v.advLoan=true;v.fresh=false}
 p.board.push(v);
}
function advAction(c){
 const use=(run,target=null)=>({run,target});
 const k=c.code,d=c.text;
 const companion=advCompanion(c,use)||advCommands(c,use);if(companion)return companion;
 switch(k){
  case 'NAX1_04':case 'NAX1h_04':return use((s,p)=>advSpawn(s,p,k.replace('04','03')),'space');
  case 'NAX2_03':case 'NAX2_03H':return use((s,p,q)=>{
   for(let i=q.hand.length;i;i--)damage(s,pickOne(s,[q,...crew(q)]),1,p);
  });
  case 'NAX3_02':case 'NAX3_02H':return use((s,p,q)=>{
   for(let i=k.endsWith('H')?2:1;i;i--){
    const v=pickOne(s,crew(q));if(!v)break;
    q.board.splice(q.board.indexOf(v),1);give(s,q,v.id,false,v.uid);
   }
  });
  case 'NAX5_02':case 'NAX5_02H':return use((s,p,q)=>damage(s,crew(q)[0],k.endsWith('H')?3:2,p));
  case 'NAX11_02':case 'NAX11_02H':return use((s,p,q)=>{
    const h=k.endsWith('H'),targets=h?[q,...crew(q)]:[...crew(p),...crew(q)];
    for(const v of targets)damage(s,v,h?2:1,p);
    p.advSlimes=targets.filter(v=>v.uid>=2&&!alive(v)).length;
  });
  case 'NAX12_02':case 'NAX12_02H':return use((s,p,q)=>{
   for(const v of k.endsWith('H')?crew(q):[...crew(p),...crew(q)])v.hp=v.maxHp=1;
  });
  case 'NAX13_02':return use((s,p,q)=>{for(const v of [...crew(p),...crew(q)]){
   const a=v.atk;v.atk=v.hp;v.hp=v.maxHp=a;
  }});
  case 'NAX14_02':return use((s,p,q)=>{
   const board=crew(q);
   board.forEach((v,i)=>{
    if(!v.frozen&&!is(v,'NAX14_03')&&!is(board[i-1],'NAX14_03')&&!is(board[i+1],'NAX14_03'))destroy(s,v);
   });
  });
  case 'NAX15_02':case 'NAX15_02H':return use((s,p,q)=>{damage(s,q,k.endsWith('H')?3:2,p);freeze(s,q)});
  case 'NAX15_04':case 'NAX15_04H':return use((s,p,q)=>advTake(p,q,pickOne(s,crew(q)),!k.endsWith('H')),'space');
  case 'BRMA01_2':case 'BRMA01_2H':return use((s,p,q)=>{
   for(const side of [p,q]){
    if(!openSlots(side))continue;
    const id=pickOne(s,side.deck.filter(i=>card(i)?.hp));
    if(id)summonFrom(s,side,'deck',side.deck.splice(side.deck.indexOf(id),1)[0]);
   }
  });
  case 'BRMA03_2':case 'BRMA03_2H':return use((s,p,q,t)=>damage(s,t,30,p),'any');
  case 'BRMA05_2':case 'BRMA05_2H':return use((s,p,q)=>{if(q.mana>0)damage(s,q,k.endsWith('H')?10:5,p)});
  case 'BRMA07_2':case 'BRMA07_2H':return use((s,p,q)=>destroy(s,pickOne(s,crew(q).filter(x=>x.hp<x.maxHp))));
  case 'KAR_A10_22':return use((s,p)=>discover(s,p,['02','04','05','08','09'].map(id=>byCode('KAR_A10_'+id)).filter(Boolean)));
  case 'KAR_A10_22H':return use((s,p,q,t)=>{const i=p.board.indexOf(t);if(i>0){[p.board[i-1],p.board[i]]=[p.board[i],p.board[i-1]];p.used=false}},'ally');
  case 'KAR_A10_33':return use((s,p,q)=>destroy(s,crew(q)[0]));
  case 'LOEA04_02':case 'LOEA07_03':return null; // encounter timers, handled on turn start
  case 'LOEA06_02':case 'LOEA06_02h':return use((s,p,q)=>{
   for(const side of [p,q])advBody(s,side,null,0,2,{},'雕像');
  });
  case 'KARA_04_02hp':return use((s,p,q,t)=>damage(s,t,100,p),'any');
  case 'KARA_06_03hp':case 'KARA_06_03hpheroic':return use((s,p)=>{
   if(!crew(p).some(v=>/^KARA_06_01/.test(card(v.id).code)))
    advSpawn(s,p,s.adventure.heroic?'KARA_06_01heroic':'KARA_06_01');
  },'space');
  case 'BOM_01_Rokara_01p':return use((s,p)=>equipWeapon(s,p,byCode('BOM_01_RokarasAxe_01w')));
  case 'BOM_01_Rokara_08p':return use((s,p)=>equipWeapon(s,p,byCode('BOM_01_RokarasGreatAxe_08w')));
  case 'BOM_01_Brukan_01p':return use((s,p)=>{
    for(const id of remainingTotems(p))advSpawn(s,p,id);
    p.overload++;
  },'space');
  case 'BOM_01_Brukan_02p1':return use((s,p,q)=>{for(const v of crew(q))damage(s,v,1+Math.floor(rng(s)*2),p)});
  case 'BOM_01_HezrulBloodmark_02p':return use((s,p)=>advSpawn(s,p,'BOM_01_SwiftHyena'),'space');
  case 'BOM_01_Golem_05p':return use((s,p)=>{
   const v=crew(p).find(x=>is(x,'BOM_01_SecurityGolem_05t'));
   if(v)buff(s,v,2,2);else advSpawn(s,p,'BOM_01_SecurityGolem_05t');
  });
  case 'BOM_01_IshaAwak_04p':return use((s,p)=>{
   const pool=advPool('barrens',x=>x.hp&&/^(BAR_|WC_)/.test(x.code));
   advSpawn(s,p,pickOne(s,pool));
  },'space');
  case 'BOM_01_Twinbraid_06p':return use((s,p,q,t)=>{armor(s,p,1);damage(s,t,p.armor,p)},'unit');
  case 'BOM_01_Feegly_07p':return use((s,p,q,t)=>transform(s,t,byCode('BOM_01_PerplexedTrogg_07t')),'unit');
  case 'BOM_01_Garrosh_08p':return use((s,p)=>{equipWeapon(s,p,byCode('EX1_411')||byCode('CORE_EX1_411')||{name:'血吼',atk:7,durability:1});p.attackImmune=true});
  case 'BOM_01_Tamsin_04p3':return use((s,p)=>advBody(s,p,null,3,2,{},'小鬼魔仆'),'space');
  case 'BOM_01_Guff_04p2':return use((s,p)=>{tempAttack(s,p,2);armor(s,p,2)});
  case 'BOM_01_Dawngrasp_05p4':return use((s,p,q,t)=>freeze(s,t),'enemy');
 }
 let m=k.match(/^BRMA09_([2-5])(H?)$/);
 if(m)return use((s,p)=>{
   advSpawn(s,p,k+'t',[0,0,3,2,1,1][m[1]]);
   advSetPower(p,'BRMA09_'+(m[1]==='5'?2:+m[1]+1)+m[2]);
   p.used=true;
 },'space');
 if((m=d.match(/装备一把(\d+)\/(\d+)/))){
   const a=+m[1],hits=+m[2],prefix=k.split('_').slice(0,2).join('_')+'_';
   const weapon=Object.values(codes).find(x=>x.type==='weapon'&&x.code.startsWith(prefix)&&x.atk===a&&x.durability===hits);
   return use((s,p)=>equipWeapon(s,p,weapon||{name:c.name,atk:a,durability:hits}));
 }
 if(/召唤.*(?:死亡|死去)的友方|复活.*友方|召唤.*友方.*(?:死亡|死去)/.test(d)){
   const n=/所有/.test(d)?7:/两/.test(d)?2:1;
   return use((s,p)=>{
     const gone=p.deaths.filter(id=>card(id)?.hp&&(!d.includes('亡语')||card(id).text.includes('亡语')));
     for(const id of shuffle(gone,s).slice(0,n))advSpawn(s,p,id);
   },'space');
 }
 if((m=d.match(/^(?:英雄技能。?)?召唤([一两二三四五六七\d])(?:个|只|名|条|头|具|把|位)(\d+)\/(\d+)([^。]*)/))){
   const count=+m[1]||'一二三四五六七'.indexOf(m[1])+1||2;
   const flags={guard:d.includes('嘲讽'),rush:d.includes('突袭'),haste:d.includes('冲锋'),shield:d.includes('圣盾'),lifesteal:d.includes('吸血')};
   const name=m[4].split('的').pop().replace(/[，、].*/,'');
   return use((s,p)=>{for(let i=0;i<count&&openSlots(p);i++)advBody(s,p,null,+m[2],+m[3],flags,name)},'space');
 }
 if((m=d.match(/^(?:英雄技能。?)?对所有(敌方随从|敌人|随从)造成(\d+)(?:[-至](\d+))?点伤害/))){
   return use((s,p,q)=>{
     const targets=m[1]==='敌人'?[q,...crew(q)]:m[1]==='随从'?[...crew(p),...crew(q)]:crew(q);
     for(const x of targets)damage(s,x,+m[2]+(m[3]?Math.floor(rng(s)*(+m[3]-m[2]+1)):0),p);
   });
 }
 return null;
}


function advDetails(){
 const custom=(keys,ef)=>{
  for(const k of keys.split(' ')){
   const c=byCode(k);if(!c?.adventureOnly)continue;
   reg(k,ef);c.collectionRule='scenario';
  }
 };
 custom('BOM_06_SniperTavish_004t',{flags:{cantAttack:true},end:(s,p,q,u)=>damage(s,q,3,u),death:(s,p)=>{p.hp=0}});
 custom('NAX10_02 NAX10_02H',{death:(s,p,q,w)=>give(s,p,w.id)});
 custom('NAX4_05',{play:(s,p,q)=>{for(const v of [...crew(p),...crew(q)])if(!/^NAX4_03/.test(card(v.id).code))destroy(s,v)}});
 custom('NAX5_03',{play:(s,p,q)=>{for(const u of [p,q]){draw(s,u,2);u.maxMana=Math.min(u.cap,u.maxMana+1)}}});
 custom('NAX6_03',{target:'unit',play:(s,p,q,t)=>{damage(s,t,sd(p,5));advSpawn(s,p,'NAX6_03t')}});
 custom('NAX6_04',{play:(s,p,q)=>{for(const v of crew(q))damage(s,v,sd(p,1));advSpawn(s,p,'NAX6_03t')}});
 custom('NAX6_03t',{death:(s,p,q)=>{for(const v of crew(q))buff(s,v,8,0)}});
 custom('NAX7_05',{play:(s,p,q)=>{for(const v of crew(q))if(is(v,'NAX7_02'))advTake(p,q,v)}});
 for(const key of ['NAX8_03','NAX8_04','NAX8_05'])custom(key,{death:(s,p,q)=>advSpawn(s,q,key+'t')});
 custom('NAX9_07',{play:(s,p)=>{
  for(const v of crew(p))buff(s,v,1,1);
  if(p.weapon){p.weapon.atk++;p.weapon.durability++;p.atk++}
 }});
 custom('BRMA04_3 BRMA04_3H',{death:(s,p,q,u)=>{
  if(p.advErupt?.turn!==s.turn)p.advErupt={turn:s.turn,n:0};
  const count=1+crew(p).filter(v=>v.hp<=0&&/^BRMA04_3/.test(card(v.id).code)).length;
  damage(s,q,(is(u,'BRMA04_3H')?3:1)*(p.advErupt.n+count),p);
  p.advErupt.n++;
 }});
 custom('BRMA04_4',{play:(s,p)=>{advSpawn(s,p,s.adventure?.heroic?'BRMA04_3H':'BRMA04_3',3);p.overload+=2}});
 custom('LOEA07_21',{play:s=>{if(s.adventure?.bossId==='LOEA07_02')s.advExit=Math.max(1,(s.advExit||10)-1)}});
 custom('KARA_09_03 KARA_09_03heroic',{play:(s,p)=>advSpawn(s,p,s.adventure.heroic?'KARA_09_03a_heroic':'KARA_09_03a',2)});
 custom('KARA_09_03a KARA_09_03a_heroic',{death:(s,p,q,u)=>{
  advSpawn(s,p,u.id);damage(s,p,2,{side:p.side,uid:u.uid,advImp:true});
 }});
 for(const c of Object.values(codes)){
  if(!c.adventureOnly||c.type!=='spell'||c.collectionRule!=='unknown'||effects[c.id]?.play)continue;
  const op=advAction(c);
  if(op)custom(c.code,{target:op.target,play:op.run});
  else{
   reg(c.code,{play:(s,p)=>advRefill(s,p,c.cost)});
   c.collectionRule='practice';
  }
 }
 hooks.summon.push((s,p,q,u)=>{
  if(!s.adventure)return;
  const k=card(u.id).code;
  if(k==='BOM_06_SniperTavish_004t')u.cantAttack=true;
  if(/^KAR_A10_\d+/.test(k)){
   if(/^KAR_A10_0[78]$/.test(k))u.noFace=true;
   else u.cantAttack=true;
  }
  if(!p.side&&s.adventure.bossId==='KARA_05_01h')u.atk=u.hp=u.maxHp=1;
 });
 hooks.cost.push((s,p,c,n)=>{
   if(!s.adventure)return n;
   const k=s.adventure.bossId;
   if(k==='BRMA08_1')return 1;
   if((!p.side||s.adventure.heroic)&&k==='KARA_05_01h'&&c.hp)return 1;
   if(!p.side&&k==='LOEA05_01'){
    const type=advPower(s.p[1]).startsWith('LOEA05_02')?'unit':'spell';
    return type===c.type?(s.adventure.heroic?11:n+2):n;
   }
   return n;
 });
 hooks.start.push((s,p,q)=>{
   if(!s.adventure)return;
   const spec=s.adventure,k=spec.bossId;
   for(const id of spec.gifts?.[p.side]?.[p.turns]||[])give(s,p,id);
   const drawId=spec.draws?.[p.side]?.[p.turns];
   if(drawId){
    const i=p.deck.findIndex(id=>sameCard(id,drawId));
    if(i!==-1)p.deck.push(p.deck.splice(i,1)[0]);
   }
   if(p.advShrineAt&&p.turns>=p.advShrineAt&&openSlots(p)){
    const v=advSpawn(s,p,p.advShrine);
    if(v){v.advShrine=true;v.cantAttack=true;delete p.advShrineAt}
   }
   for(const u of crew(p)){
    const id=card(u.id).code;
    if(/^KAR_A10_0[78]$/.test(id))u.noFace=true;
    if(/^NAX2_05/.test(id)&&!u.silenced)tempAttack(s,p,id.endsWith('H')?3:1);
   }
   if(!p.side)return;
   if(k==='LOEA05_01'&&p.turns>1){
     const next=advPower(p).startsWith('LOEA05_02')?'03':'02';
     advSetPower(p,'LOEA05_'+next+(spec.heroic?'h':''))||advSetPower(p,'LOEA05_'+next);
   }
   if(k==='NAX15_01'&&!p.advGuardians&&p.hp<=10){
     p.advGuardians=true;advSpawn(s,p,spec.heroic?'NAX15_03t':'NAX15_03n',2);
     advSetPower(p,spec.heroic?'NAX15_04H':'NAX15_04');
   }
   if(k==='KARA_09_01'&&!crew(p).some(v=>/^KARA_09_03a/.test(card(v.id).code))){
    advSpawn(s,p,spec.heroic?'KARA_09_03a_heroic':'KARA_09_03a');
   }
   if(k==='LOEA04_01'||k==='LOEA07_02'||k==='DALA_BOSS_75h')advEncounterTurn(s,p,q,k);
 });
 hooks.step.push(s=>{
  if(!s.adventure)return;
  const [p,q]=s.p;
  if(q.advSlimes&&openSlots(q)){
    const n=q.advSlimes;q.advSlimes=0;advSpawn(s,q,'NAX11_03',n);
  }
  if(s.adventure.bossId==='KARA_04_01h'){
   const ally=crew(p),i=ally.findIndex(v=>is(v,'KARA_04_01'));
   q.advShielded=i>=0;
   for(let j=0;j<ally.length;j++){
    const v=ally[j];
    if(v.advGuardGranted&&j<=i||v.advGuardGranted&&i<0){v.guard=false;delete v.advGuardGranted}
    if(v.advHasteGranted&&j>=i){v.haste=false;delete v.advHasteGranted;if(v.fresh&&!v.rush)v.ready=false}
    if(j<i&&!v.haste){v.advHasteGranted=v.haste=true;if(v.fresh&&!v.attacks)v.ready=true}
    if(i>=0&&j>i&&!v.guard)v.advGuardGranted=v.guard=true;
   }
  }
  if(s.adventure.bossId==='BRMA03_1')q.advShielded=crew(q).some(v=>/^BRMA03_3/.test(card(v.id).code)&&!v.silenced);
 });
 hooks.death.push((s,p,q,u)=>{
   if(!s.adventure)return;
   if(u.advShrine)p.advShrineAt=p.turns+3;
   const power=advPower(q);
   if(/^NAX4_04/.test(power))advSpawn(s,q,power.replace('04','03'));
   if(hasRattle(u))for(const owner of [p,q]){
    const w=owner.weapon;
    if(/^NAX12_03/.test(card(w?.id)?.code||'')){w.atk+=2;if(owner.side===s.active)owner.atk+=2}
   }
 });
 hooks.end.push((s,p,q)=>{
   if(!s.adventure)return;
   if(s.adventure.bossId==='KAR_a10_Boss2')advChess(s,p,q);
   for(const v of crew(p))if(v.advLoan){
     delete v.advLoan;if(openSlots(q))advTake(q,p,v);else destroy(s,v);
   }
 });
}
// Position is measured relative to the middle of each line. Offset rows
// can expose two targets to one piece, with no discretionary target choice.
function advChess(s,p,q){
 const allies=crew(p),foes=crew(q);
 for(let i=0;i<allies.length;i++){
  const v=allies[i],m=card(v.id).code.match(/^KAR_A10_(\d+)$/);
  if(!m||v.silenced||v.frozen||!alive(v))continue;
  const n=+m[1];
  if(n===5||n===6){
    for(const t of [allies[i-1],allies[i+1]])if(alive(t))heal(s,t,2);
  }else if(n<=4||n===9||n===10){
    const at=i+(foes.length-allies.length)/2;
    const row=[...new Set([foes[Math.floor(at)],foes[Math.ceil(at)]])].filter(alive);
    for(const t of row.length?row:[q])damage(s,t,n<=2?1:n<=4?2:4,v);
  }
 }
}
function advEncounterTurn(s,p,q,k){
 const mine=k==='LOEA07_02',n=p.turns;
 if(k==='DALA_BOSS_75h'){
  const fee=Math.min(8,n+1);
  const options=advPool('wave-'+fee,c=>c.hp&&c.cost===fee);
  advSpawn(s,p,pickOne(s,options),n%3===0?2:1);
  return;
 }
 const exit=s.advExit||(mine?10:9);
 if(n>=exit){p.hp=0;return}
 if(!mine&&n===5){for(const v of [...crew(p),...crew(q)])destroy(s,v)}
 else{
  const pool=mine?['LOEA07_09','LOEA07_11','LOEA07_12','LOEA07_14']:['LOEA04_13bt','LOEA04_24','LOEA04_25','LOEA04_23'];
  const key=pool[(n-1)%pool.length];
  advSpawn(s,p,s.adventure.heroic&&byCode(key+'h')?key+'h':key,n>6?2:1);
 }
 log(s,'buff',p.side,'距离出口还有 '+(exit-n)+' 回合',{target:p.uid,value:0});
}

// Adapt scripted companion skills to the same choices and targeting rules
// as a normal turn. Choices are serializable and use the active hero.
function advCompanion(c,use){
 const k=c.code,d=c.text,random=(s,key,pred)=>pickOne(s,advPool(key,pred));
 const hand=(s,p,fn)=>pickOne(s,p.hand.map((id,i)=>fn(card(id))?i:-1).filter(i=>i>=0));
 const weapon=(s,p,atk,dur=0)=>{
   if(!p.weapon)return;
   p.weapon.atk+=atk;p.weapon.durability+=dur;
   if(p.side===s.active)p.atk+=atk;
 };
 switch(k){
  case 'BOM_02_Xyrella_01p2':case 'BOM_06_Cariel_006p2':return use((s,p)=>{
   const dead=[...p.deaths].reverse().find(i=>/^BOM_/.test(card(i)?.code));
   if(dead)advSpawn(s,p,dead);
   advSetPower(p,s.adventure.powers?.[0]);p.used=true;
  },'space');
  case 'BOM_02_Trixie_05p':return use((s,p,q,t)=>destroy(s,t),'unit');
  case 'BOM_02_Sniggles_06p':return use((s,p)=>give(s,p,pickOne(s,p.deck.filter(i=>card(i)?.secret))));
  case 'BOM_02_Garona_08p':return use((s,p)=>equipWeapon(s,p,byCode('LOOT_542')));
  case 'BOM_03_Guff_01p':case 'BOM_03_Guff_08p':return use((s,p,q,t)=>{
   if(!t)return;
   const n=k.endsWith('01p')?2:4;
   tempAttack(s,t,n);buff(s,t,0,n);t.advTempHp=(t.advTempHp||0)+n;
  },'unit');
  case 'BOM_03_Brukan_02p':return use((s,p,q,t)=>{
   damage(s,t,2,p);p.advSpell=(p.advSpell||0)+2;p.advTempSpell=(p.advTempSpell||0)+2;
  },'any');
  case 'BOM_03_Tamsin_02p':return use((s,p)=>modifyHand(s,p,hand(s,p,x=>x.type==='spell'),{cost:-3}));
  case 'BOM_03_Barak_03p':return use((s,p)=>drawWhere(s,p,x=>x.type==='spell'&&x.cost>=1&&x.cost<=3));
  case 'BOM_04_Rathorian_005p':return use((s,p)=>{
   const i=hand(s,p,x=>x.hp);
   if(i!=null&&i>=0)advSpawn(s,p,takeFromHand(p,i));
  },'space');
  case 'BOM_04_Kurtrus_001p4':return use((s,p)=>weapon(s,p,1));
  case 'BOM_04_Kazakus_006p':return use((s,p)=>give(s,p,random(s,'potion',x=>x.type==='spell'&&x.name.includes('药水'))));
  case 'BTA_02p':return use((s,p)=>tempAttack(s,p,crew(p).some(v=>v.attacks>0)?2:1));
  case 'BOM_05_Hooktusk_002p':return use((s,p,q)=>{
   const t=pickOne(s,crew(q));if(!t)return;
   damage(s,t,2,p);if(!alive(t))p.used=false;
  });
  case 'BOM_05_Rokara_004p':return use((s,p)=>armor(s,p,crew(p).length));
  case 'BOM_06_YoungTamsin_001p':return use((s,p)=>give(s,p,random(s,'secret',x=>x.secret)));
  case 'BOM_06_Kurtrus_002p':return use((s,p)=>equipWeapon(s,p,byCode('BOM_04_Glaive1_001w')));
  case 'BOM_06_Anetheron_005p':case 'BOM_06_Anetheron_005p2':return use((s,p,q)=>{
   const row=crew(q);damage(s,row[0],2,p);
   if(k.endsWith('p2')&&row.length>1)damage(s,row[row.length-1],2,p);
  });
  case 'BOM_08_Tavish_Kazakusan_008p':return use((s,p)=>drawWhere(s,p,x=>hasType(x,'龙'),{cost:-2}));
  case 'BOM_09_Guff_003p':return use((s,p,q,t)=>{if(t){buff(s,t,2,2);guard(s,t)}},'unit');
  case 'BOM_09_Rokara_003p':return use((s,p,q,t)=>{
   if(!t)return;
   const exact=t.hp===2;damage(s,t,2,p);if(exact&&!alive(t))armor(s,p,4);
  },'any');
  case 'BOM_09_Snivvle_004p':return use((s,p,q,t)=>{if(t){damage(s,t,1,p);buff(s,t,2,0)}},'ally');
  case 'BOM_09_Dawngrasp_003p':return use((s,p)=>give(s,p,pickOne(s,p.history.filter(i=>card(i)?.type==='spell'))));
  case 'BOM_09_Primalist_005p':return use((s,p)=>drawWhere(s,p,x=>x.spellSchool==='NATURE',{setCost:1}));
  case 'BOM_10_Lorthemar_002p':return use((s,p,q)=>modifyHand(s,q,hand(s,q,()=>true),{cost:p.turns}));
  case 'BOM_10_Varian_003p':return use((s,p)=>equipWeapon(s,p,byCode('BOM_10_Shalamayne_003w')));
  case 'BOM_10_OnyxiaPhase2_005p':return use((s,p)=>advSpawn(s,p,'BOM_10_OnyxiaEgg_005t'),'space');
  case 'DRGA_BOSS_37p':return use((s,p)=>{
   for(let i=0;i<5&&openSlots(p);i++){
    const j=p.deck.findIndex(id=>card(id)?.hp);if(j<0)break;
    const u=advSpawn(s,p,p.deck.splice(j,1)[0]);if(u){buff(s,u,0,3);guard(s,u)}
   }
  },'space');
 }
 if(/^BOM_04_Kurtrus_001p[123]?$/.test(k))return use((s,p)=>{
   const i=+(k.split('p').pop()||0)+1;
   equipWeapon(s,p,byCode('BOM_04_Glaive'+i+'_001w'));
   advSetPower(p,'BOM_04_Kurtrus_001p'+i);p.used=true;
 });
 if(d.includes('大钳蟹。如果他已经在场'))return use((s,p)=>{
   const pet=crew(p).find(v=>card(v.id)?.name==='大钳蟹');
   if(pet)heal(s,pet,Number(d.match(/恢复(\d+)/)?.[1])||1);
   else advSpawn(s,p,k.endsWith('001p')?'BOM_08_Tavish_Crabby_001p':'BOM_08_Tavish_Crabby_003p');
 });
 if(d==='将一张恶魔猎手法术牌置入你的手牌。')return use((s,p)=>give(s,p,random(s,'dh',x=>x.jobs?.includes('恶魔猎手')&&x.type==='spell')));
 if(d.includes('一张你的招牌法术牌'))return use((s,p)=>give(s,p,pickOne(s,p.startingCards.filter(i=>card(i)?.type==='spell'))));
 if(d==='召唤一个元素。')return use((s,p)=>advSpawn(s,p,random(s,'elemental',x=>x.hp&&hasType(x,'元素'))),'space');
 if(d.startsWith('召唤一个海盗。'))return use((s,p)=>advSpawn(s,p,random(s,'pirate',x=>x.hp&&hasType(x,'海盗'))),'space');
 if(d.startsWith('装备一把战士武器'))return use((s,p)=>equipWeapon(s,p,random(s,'war-weapon',x=>x.jobs?.includes('战士')&&x.type==='weapon')));
 if(d==='使一个受伤的随从获得圣盾。')return use((s,p,q,t)=>{if(t&&t.hp<t.maxHp)bubble(s,t)},'unit');
 if(d==='触发一个友方随从的亡语。')return use((s,p,q,t)=>{if(t&&hasRattle(t))rattle(s,p,q,t,true)},'ally');
 return null;
}

const advPassives=/^(NAX4_04|BRMA08_2|BRMA15_2|LOEA01_02|LOEA04_02|LOEA05_0[23]|LOEA07_03|LOEA14_2|KAR_A01_02|KARA_(?:05|07|09|11|12)_|ICCA09_001p|ICCA07_00[235]p|LOOTA_BOSS_(?:17|19|31|33)p|DALA_BOSS_75p|BOM_02_SludgeBeast|BOM_03_(?:Smythe|Murstrosity)|BOM_04_(?:Neeru|Sangtusk)|BOM_05_(?:Kurtrus|Tamsin|Xyrella|Cornelius|EllingTrias)|BOM_06_(?:Cornelius|Xurgon|Monstrosity)|BOM_07_Scabbs_(?:Cookie|EdwinVanCleef|Sneed|Thelwater)|BOM_08_(?:Vanndar|Tavish_Morloch)|BOM_10_UndeadOnyxia)/;
function advPowerHooks(){
 hooks.choose.push((s,p,ch,c)=>{
   if(!ch.advCompanion)return;
   advSetPower(p,c);
   return true;
 });
 hooks.start.push((s,p,q)=>{
  if(!s.adventure)return;
  const spec=s.adventure,power=advPower(p);
  if(!p.side&&p.turns===1&&spec.mode===16&&(spec.powers||[]).length>1){
   const options=spec.powers.map(advCard).filter(c=>c?.heroSkill&&!c.heroSkill.passive);
   if(options.length>1&&!options.some(x=>/等级[1-4]|复活术/.test(x.name))){
    discover(s,p,options,{four:true,advCompanion:true,title:'选择一位队友协助你'});
   }
  }
  if(p.side&&/^BOM_07_Scabbs_(?:Mr)?Smite_006p/.test(power))advSetPower(p,'BOM_07_Scabbs_MrSmite_006p'+(1+(p.turns-1)%3));
  if(p.side&&power==='BOM_01_Garrosh_08p')p.attackImmune=true;
  switch(power){
   case 'BOM_02_SludgeBeast_03p':advBody(s,p,null,2,4,{},'回声软泥怪');break;
   case 'BOM_05_Kurtrus_001p':p.twinSpells=Math.max(p.twinSpells||0,1);break;
   case 'BOM_07_Scabbs_Cookie_007p':p.advHide=p.turns%3===0;break;
   case 'BOM_10_UndeadOnyxia_007p':{
    const pool=advPool('dragons',x=>x.hp&&hasType(x,'龙')&&x.cost<=5);
    advSpawn(s,p,pickOne(s,pool),2);break;
   }
  }
 });
 hooks.damage.push((s,u)=>{
   if(!s.adventure||u.uid>=2||advPower(u)!=='BOM_08_Vanndar_001hp'||!u.hand.length)return;
   modifyHand(s,u,Math.floor(rng(s)*u.hand.length),{cost:-2});
 });
 hooks.death.push((s,p,q,u)=>{
  if(!s.adventure)return;
  if(/^LOEA01_11/.test(card(u.id).code)&&!u.silenced)advSpawn(s,q,u.id);
  if(u.advRebirth&&!u.silenced)advSpawn(s,p,u.id);
  if(u.advLegend&&!u.silenced)advSpawn(s,p,pickOne(s,advPool('legendary',x=>x.hp&&x.rarity===3)));
  if(advPower(q)==='BOM_06_Cornelius_003p')armor(s,q,1);
  if(advPower(q)==='BOM_06_Monstrosity_007p'){
    if(!q.weapon)equipWeapon(s,q,byCode('BOM_06_ForsakenArm_007w'));
    else{q.weapon.atk++;q.weapon.durability++;if(s.active===q.side)q.atk++}
  }
  if(!p.side&&/^BOM_/.test(card(u.id).code)&&!u.silenced){
    const rescue=s.adventure.powers?.map(advCard).find(x=>x?.name==='复活术');
    if(rescue)advSetPower(p,rescue);
  }
 });
 hooks.summon.push((s,p,q,u)=>{
   if(!s.adventure||u.dormant)return;
   const k=advPower(s.p[1]);
   if(k==='BRMA15_2'||k==='BRMA15_2H'){
     const plus=p.side&&k.endsWith('H')?2:0;
     const a=u.atk;u.atk=u.hp+plus;u.hp=u.maxHp=a+plus;
   }
   if(advPower(p)==='BOM_03_Murstrosity_07p'&&belongs(u,'鱼人'))buff(s,u,1,1);
 });
 hooks.cost.push((s,p,c,n)=>{
  if(!s.adventure)return n;
  if(p.advZero===s.turn&&c.type==='spell')return 0;
  switch(advPower(s.p[1])){
   case 'ICCA07_002p':if(c.secret)return 0;break;
   case 'ICCA07_003p':if(c.type==='weapon')return 1;break;
   case 'ICCA07_005p':return 5;
  }
  switch(advPower(p)){
   case 'BOM_04_Sangtusk_003p':return n-2;
   case 'BOM_05_Xyrella_006p':if(c.spellSchool==='HOLY')return n-2;
  }
  return n;
 });
 hooks.play.push((s,p,q,c,u,price)=>{
  if(!s.adventure)return;
  const k=advPower(p),r=advPower(q),boss=advPower(s.p[1]);
  if(c.hp&&/^KAR_A01_02/.test(boss))advSpawn(s,boss.endsWith('H')?s.p[1]:p,{...c,hp:1,atk:1});
  if(c.type==='spell'){
   if(r==='LOOTA_BOSS_19p'||r==='BOM_08_Tavish_Morloch_002p')advSpawn(s,q,'LOE_018');
   if(r==='LOOTA_BOSS_33p')draw(s,q,1,{setCost:1});
  }
  switch(k){
   case 'BOM_03_Smythe_04p':if(c.secret)advBody(s,p,null,3,3,{},'士兵');break;
   case 'BOM_04_Sangtusk_003p':damage(s,p,2,p);break;
   case 'BOM_05_Tamsin_005p':case 'BOM_05_Tamsin_007p':{
     const next=k.endsWith('005p')?1:0;
     if(c.spellSchool==='SHADOW'&&price>next)give(s,p,modifyCard(c,{setCost:next}));break;
   }
   case 'LOOTA_BOSS_31p':if(u&&c.hp)u.haste=u.ready=true;break;
   case 'BOM_07_Scabbs_EdwinVanCleef_008p':if(u&&c.hp){const n=Math.max(0,p.turnCards.length-1);buff(s,u,n,n)}break;
   case 'BOM_07_Scabbs_Sneed_005p':if(c.hp&&u)u.advLegend=true;break;
  }
 });
 hooks.end.push((s,p,q)=>{
  if(!s.adventure)return;
  for(const u of [...crew(p),...crew(q)])if(u.advTempHp){
   if(!u.silenced){u.maxHp=Math.max(1,u.maxHp-u.advTempHp);u.hp=Math.min(u.hp,u.maxHp)}
   delete u.advTempHp;
  }
  if(p.advTempSpell){p.advSpell-=p.advTempSpell;delete p.advTempSpell}
 });
}

// Resolve common variations of the encounter-card wording. Only match the
// complete operation when it has a well-defined counterpart in this engine.
function advCommands(c,use){
 const text=c.text.replace(/^英雄技能。?/,'').replace(/。$/,'');
 const all=(p,q)=>[...crew(p),...crew(q)];
 const count=w=>({一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7})[w]||+w;
 const damageFor=(p,n)=>c.type==='spell'?sd(p,n):n;
 const pick=(s,key,fn)=>pickOne(s,advPool(key,fn));
 const handRandom=(s,p)=>p.hand.length?Math.floor(rng(s)*p.hand.length):-1;
 const key=c.code;
 switch(key){
  case 'LOEA10_5':case 'LOEA10_5H':return use((s,p,q)=>{
   const gone=[...p.deaths,...q.deaths].filter(i=>hasType(card(i),'鱼人'));
   for(const i of shuffle(gone,s).slice(0,key.endsWith('H')?5:3))advSpawn(s,p,i);
  },'space');
  case 'BOM_04_GoingAlone_002s':return use((s,p)=>{
   let n=0;
   for(let i=p.hand.length-1;i>=0;i--)if(!card(p.hand[i]).text.includes('流放')){discardAt(s,p,i);n++}
   if(n)draw(s,p,n);
  });
  case 'BOM_10_TailSweep_006s':return use((s,p,q,t)=>{
   if(!t)return;
   const row=crew(s.p[t.side]),i=row.indexOf(t),other=pickOne(s,[row[i-1],row[i+1]].filter(Boolean));
   damage(s,t,sd(p,3));if(other&&alive(t)){damage(s,other,t.atk,t);damage(s,t,other.atk,other)}
  },'unit');
  case 'Story_11_SeaSummoning':return use((s,p)=>{
   for(const i of p.hand)if(card(i).type==='spell')advBody(s,p,null,2,2,{},'闪光狮子鱼');
  },'space');
  case 'Story_03_MightofHellscream':return use((s,p)=>{for(const u of crew(p))if(u.hp<u.maxHp)buff(s,u,2,0)});
  case 'Story_04_LibramofCompassion':return use((s,p,q,t)=>{if(t)heal(s,pickOne(s,crew(p)),t.atk)},'ally');
  case 'Story_05_AllianceCommander':return use((s,p)=>{
    for(let i=0;i<2;i++)advBody(s,p,null,2,2,{guard:true},'侍从');
    advBody(s,p,null,1,4,{},'联盟攻城塔');
  },'space');
  case 'KARA_00_05':return use((s,p)=>{p.advZero=s.turn});
  case 'KAR_A02_10':return use((s,p)=>draw(s,p,crew(p).filter(x=>card(x.id).name==='餐盘').length));
  case 'KAR_A02_09':return use((s,p)=>{for(const v of crew(p))if(card(v.id).name==='餐盘')buff(s,v,1,1)});
  case 'KARA_09_05':return use((s,p)=>advSpawn(s,p,s.adventure.heroic?'KARA_09_08_heroic':'KARA_09_08'),'space');
  case 'ICCA04_002':return use((s,p,q)=>damage(s,q,sd(p,q.hand.filter(i=>card(i)?.type==='spell').length*3)));
  case 'GILA_BOSS_41t':return use((s,p,q,t)=>{for(let i=0;i<5&&alive(t);i++)damage(s,t,sd(p,1))},'unit');
  case 'BTA_BOSS_07s3':return use((s,p,q)=>{
   damage(s,pickOne(s,crew(q)),sd(p,8));advTake(p,q,pickOne(s,crew(q)));
  });
  case 'DRGA_BOSS_05t2':return use((s,p,q)=>{
   for(let i=0;i<7;i++){
    const v=pickOne(s,crew(q));if(!v)break;
    damage(s,v,sd(p,2+Math.floor(rng(s)*3)));if(alive(v))break;
   }
  });
  case 'DRGA_BOSS_13t':return use((s,p,q)=>{
    for(const u of crew(q)){q.board.splice(q.board.indexOf(u),1);give(s,q,modifyCard(u.id,{setCost:Math.floor(card(u.id).cost/2)}),false,u.uid)}
  });
  case 'BOM_07_Scabbs_MrSmite_006p1':case 'BOM_07_Scabbs_Smite_006p':return use((s,p,q)=>{
   for(let i=0;i<2;i++)damage(s,pickOne(s,[q,...crew(q)]),2,p);
  });
  case 'BOM_10_DarkNaaru_008p':return use((s,p,q)=>{
   const id=pickOne(s,q.deaths.filter(i=>card(i).hp));if(id)advSpawn(s,p,id);
   else advBody(s,p,null,3,3,{},'梦魇');
  },'space');
  case 'BOM_03_Naralex_08p':return use((s,p)=>{
   const cards=advPool('dream',x=>x.hp&&hasType(x,'龙'));
   advSpawn(s,p,pickOne(s,cards));
  },'space');
  case 'BOM_08_Tavish_Campfire_004p':return use((s,p)=>{for(const v of [p,...crew(p)])heal(s,v,3)});
  case 'BOM_10_Memorial_001p':return use((s,p)=>{for(const v of crew(p))if(/^BOM_/.test(card(v.id).code))bubble(s,v)});
  case 'BTA_BOSS_01p':return use((s,p,q,t)=>{if(t){rattle(s,p,q,t,true);destroy(s,t)}},'ally');
  case 'DALA_BOSS_53p':case 'DALA_BOSS_53px':return use((s,p,q,t)=>{if(t)t.advRebirth=true},'ally');
 }
 let m;
 if((m=text.match(/^装备([^。]+)$/))&&!text.includes('一把')){
  const w=adventureWeapons.get(m[1]);
  if(w)return use((s,p)=>equipWeapon(s,p,w));
 }
 if((m=text.match(/^(?:英雄技能)?召唤([一两二三四五六七\d]?)(?:个|只|头|名|条)?([^。]+)$/))){
  const u=adventureUnitNames.get(m[2]);
  if(u)return use((s,p)=>advSpawn(s,p,u,count(m[1])||1),'space');
 }
 if((m=text.match(/^随机对([一二两三四五六七\d])个(敌人|随从|敌方随从)(?:各)?造成(\d+)(?:[-至到](\d+))?点伤害$/))){
  return use((s,p,q)=>{
   const group=m[2]==='敌人'?[q,...crew(q)]:m[2]==='随从'?all(p,q):crew(q);
   for(const u of shuffle(group,s).slice(0,count(m[1])))damage(s,u,damageFor(p,+m[3]+(m[4]?Math.floor(rng(s)*(m[4]-m[3]+1)):0)));
  });
 }
 if((m=text.match(/^对一个友方随从造成(\d+)点伤害，并使其获得\+(\d+)攻击力/)))return use((s,p,q,t)=>{
  damage(s,t,damageFor(p,+m[1]));if(alive(t))buff(s,t,+m[2],0);
 },'ally');
 if((m=text.match(/^对一个敌人造成(\d+)点伤害，或为一个友方角色恢复(\d+)点生命值/)))return use((s,p,q,t)=>{
  if(!t)return;
  if(t.side===p.side)heal(s,t,+m[2]);else damage(s,t,damageFor(p,+m[1]));
 },'any');
 if((m=text.match(/^对一个(?:敌方)?随从造成(\d+)点伤害[，。]相邻的随从均会受到超过其生命值的伤害/)))return use((s,p,q,t)=>{
  if(!t)return;
  const row=crew(s.p[t.side]),i=row.indexOf(t),n=damageFor(p,+m[1]),spill=n-t.hp;
  damage(s,t,n);if(!alive(t)&&spill>0)for(const u of [row[i-1],row[i+1]])if(u)damage(s,u,spill);
 },text.includes('敌方')?'enemy':'unit');
 if((m=text.match(/^在本回合中，你拥有法术伤害\+(\d+)/)))return use((s,p)=>{
   p.advSpell=(p.advSpell||0)+ +m[1];p.advTempSpell=(p.advTempSpell||0)+ +m[1];
 });
 if((m=text.match(/^用(\d+)\/(\d+)的(.+)填满你的面板/)))return use((s,p)=>{
   for(let i=0;i<7&&openSlots(p);i++)advBody(s,p,null,+m[1],+m[2],{},m[3]);
 },'space');
 if((m=text.match(/^消灭攻击力最(低|高)的(?:一个)?随从/)))return use((s,p,q)=>{
   const list=all(p,q),best=list.map(x=>x.atk).sort((a,b)=>m[1]==='高'?b-a:a-b)[0];
   destroy(s,pickOne(s,list.filter(x=>x.atk===best)));
 });
 if((m=text.match(/^使一个友方随从获得潜行和\+(\d+)攻击力/)))return use((s,p,q,t)=>{
   if(t){t.stealth=true;buff(s,t,+m[1],0)}
 },'ally');
 if((m=text.match(/^随机使你的一张手牌法力值消耗减少（(\d+)）点/)))return use((s,p)=>modifyHand(s,p,handRandom(s,p),{cost:-Number(m[1])}));
 if(/^消灭最左边的敌方随从/.test(text))return use((s,p,q)=>{
  destroy(s,crew(q)[0]);if(text.includes('手牌')&&q.hand.length)publicLoss(s,q,takeFromHand(q,0),'摧毁','手牌');if(text.includes('牌库顶'))publicLoss(s,q,q.deck.pop());
 });
 if(text==='随机消灭每个玩家的一个随从')return use((s,p,q)=>{for(const side of [p,q])destroy(s,pickOne(s,crew(side)))});
 if(text==='随机消灭一个受伤的随从')return use((s,p,q)=>destroy(s,pickOne(s,all(p,q).filter(v=>v.hp<v.maxHp))));
 if(text==='随机交换每个玩家的一张手牌')return use((s,p,q)=>{
   if(!p.hand.length||!q.hand.length)return;
   const a=takeFromHand(p,handRandom(s,p)),b=takeFromHand(q,handRandom(s,q));give(s,p,b);give(s,q,a);
 });
 if(text==='随机对一个敌方随从造成等同于其攻击力的伤害')return use((s,p,q)=>{
   const u=pickOne(s,crew(q));if(u)damage(s,u,damageFor(p,u.atk));
 });
 if(text.includes('你的回合结束')&&text.includes('夺取一个敌方随从的控制权')||text==='直到回合结束，获得一个敌方随从的控制权')return use((s,p,q,t)=>advTake(p,q,t,true),'enemy');
 if(text==='随机召唤任意图腾')return use((s,p)=>advSpawn(s,p,pickOne(s,[2051,2052,2053,2054])),'space');
 if(text==='随机装备一把武器，并将其耐久度变为1点')return use((s,p)=>equipWeapon(s,p,{...pick(s,'weapons',x=>x.type==='weapon'),durability:1}));
 if(text==='随机将一张你对手职业的法术牌置入你的手牌')return use((s,p,q)=>give(s,p,pick(s,'spell-'+q.job,x=>x.type==='spell'&&x.jobs?.includes(q.job))));
 if(text==='随机将一张卡牌置入你的手牌。它的法力值消耗为（0）点')return use((s,p)=>give(s,p,modifyCard(pick(s,'random',()=>true),{setCost:0})));
 if(text==='随机将一张传送门牌置入你的手牌')return use((s,p)=>give(s,p,pick(s,'portal',x=>x.name.includes('传送门'))));
 return null;
}
const adventureWeapons=new Map();
