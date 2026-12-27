// Season 37.2.2. All state lives in the match; no registered closures escape
// into a save, a branch of the local opponent's search or a pending choice.
function expQuick(s,p,index){
 return index==null||index<0?s.xQuick===true:!!p.follow?.some(x=>x.slot===index&&x.kind.quick===s.turn&&sameCard(x.id,p.hand[index]))
}
function expGain(s,p,c){
 const index=p.hand.length-1;
 if(c.text.includes('快枪'))followCard(s,p,index,{quick:s.turn});
 for(const fn of hooks.gain)fn(s,p,s.p[1-p.side],c,index)
}
const xPlagueCodes=['TTN_450t','TTN_450t2','TTN_450t3'];
function expPlague(s,p,n=1,all=false){
 const q=s.p[1-p.side];
 for(let i=0;i<n;i++)q.deck.push(byCode(all?xPlagueCodes[i%3]:pickOne(s,xPlagueCodes)).id);
 p.xPlagues=(p.xPlagues||0)+n;
 shuffleDeck(s,q,n);
 log(s,'shuffle',p.side,'洗入'+n+'张疫病牌',{value:n})
}
const xTreasure=library.filter(c=>/^(WW_001t|DEEP_999t)/.test(c.code));
function expDig(s,p){
 const legend=xTreasure.find(c=>c.cost===4&&c.jobs.includes(p.job));
 const tier=(p.xDigs||0)%(legend?4:3)+1;
 p.xDigs=(p.xDigs||0)+1;
 const item=tier===4?legend:pickOne(s,xTreasure.filter(c=>c.cost===tier));
 log(s,'excavate',p.side,'发掘了第'+tier+'层宝藏',{value:tier});
 give(s,p,item)
}
const xPowers={
 BE_013:['t1','t2','t3','t4'],BE_009:['t1','t2','t3','t4'],BE_784:['t1','t2','t3','t4'],BE_017:['t3','t4','t5','t6'],
 TTN_903:['t','t2','t3'],TTN_075:['t','t2','t3'],TTN_415:['t','t2','t3'],TTN_092:['t1','t2','t3'],
 TTN_800:['t','t2','t3'],TTN_858:['t1','t2','t3'],TTN_862:['t1','t2','t3'],YOG_516:['t','t2','t3']
};
const xRattle=c=>c.hp&&!!(effects[c.id]?.death||c.mechanics?.includes('DEATHRATTLE'));
function expAbilities(u){
 const c=u?.id&&card(u.id);
 if(!c||u.silenced)return [];
 return xPowers[c.code]?.map(k=>c.code+k).filter(k=>!u.xSpent?.includes(k))||[]
}
function expTargets(s,p,k,u){
 const q=s.p[1-p.side];
 switch(k){
  case 'YOG_516t':return openSlots(p)?crew(q).filter(v=>validTarget(p,v,false)):[];
  case 'BE_013t3':return crew(q).filter(v=>validTarget(p,v,false));
  case 'BE_017t4':return crew(p).filter(v=>v!==u&&hasRattle(v));
  case 'BE_017t6':return crew(p).filter(v=>v!==u);
  case 'TTN_800t2':return [...crew(q),...crew(p)].filter(v=>v!==u&&validTarget(p,v,false));
  case 'TTN_075t':case 'BE_009t2':return [...enemies(q),...enemies(p)].filter(v=>v!==u&&validTarget(p,v,false));
  default:return null
 }
}
function abilityMenu(s,p,u,n=1,previous=[]){
 const choices=(u?expAbilities(u):xPowers.BE_013.map(x=>'BE_013'+x)).filter(k=>!previous.includes(k));
 const available=choices.filter(k=>expTargets(s,p,k,u)?.length!==0);
 if(!available.length)return;
 const title=u?card(u.id).name:'克苏恩';
 return {side:p.side,mode:'buff',four:true,xGod:true,actor:u?.uid,count:n,previous,
   ids:available.map(k=>byCode(k).id),title:title+' · 选择一项技能'}
}
function expMenu(s,p,u=null,n=1,previous=[]){
 const menu=abilityMenu(s,p,u,n,previous);if(!menu)return;
 if(s.sim)choose(s,menu,0);
 else if(s.choice)s.pending.push(menu);else s.choice=menu
}
function abilityAim(s,ch,index){
 const p=s.p[ch.side],skill=card(ch.ids[index]);
 const targets=expTargets(s,p,skill.code,entity(s,ch.actor));
 if(!targets?.length)return;
 return targetChoice(p,targets,{xAim:skill.id,actor:ch.actor,count:ch.count,previous:ch.previous,
   title:skill.name+' · 选择目标',playRef:ch.playRef,xMenu:ch})
}
function previousAbilityMenu(s,ch){
 if(ch.xMenu)return ch.xMenu;
 const menu=abilityMenu(s,s.p[ch.side],entity(s,ch.actor),ch.count,ch.previous);
 if(menu&&ch.playRef!=null)menu.playRef=ch.playRef;
 return menu
}
function canCancelChoice(s){
 const ch=s?.choice;
 if(!ch||s.phase!=='battle'||s.sim)return false;
 if(ch.xAim)return !!previousAbilityMenu(s,ch);
 return !!(ch.xGod&&ch.actor!=null&&!s.pending.length&&alive(entity(s,ch.actor)))
}
function cancelChoice(s){
 if(!canCancelChoice(s))return false;
 s.choice=s.choice.xAim?previousAbilityMenu(s,s.choice):null;
 return true
}
{
 const C=byCode,repeat=(n,fn)=>{for(let i=0;i<n;i++)fn(i)};
 const cast=(k,play,target=null)=>reg(k,{play,target});
 const unitAt=(s,cost)=>pickOne(s,cards.filter(x=>x.hp&&x.cost===cost));
 const spellAt=(s,cost)=>pickOne(s,cards.filter(x=>x.type==='spell'&&x.cost===cost));
 const mix=(s,a,n)=>shuffle(a.slice(),s).slice(0,n);
 const around=(p,v)=>{const i=p.board.indexOf(v);return [p.board[i-1],p.board[i+1]].filter(alive)};
 const tags=(p,n)=>{for(let j=0;j<p.hand.length;j++)if(card(p.hand[j]).hp)modifyHand(null,p,j,n)};
 const mass=(s,list,n,src)=>list.forEach(v=>damage(s,v,n,src));
 const giveStat=(s,v,a,h)=>{if(v){v.atk=a;v.hp=v.maxHp=h;v.tempAtk=0;log(s,'buff',v.side,nameOf(v)+'变为'+a+'/'+h,{target:v.uid})}};
 const summonN=(s,p,k,n)=>repeat(Math.min(n,openSlots(p)),()=>summon(s,p,C(k)));
 const copyBack=(s,v)=>{
   if(!alive(v))return;
   const p=s.p[v.side];p.board.splice(p.board.indexOf(v),1);
   give(s,p,v.id,false,v.uid);log(s,'return',p.side,'移回手牌',{target:v.uid,id:v.id})
 };
 for(const k of xPlagueCodes)reg(k,{castOnDraw(s,p,q,c){
   damage(s,p,2,{id:c.id,uid:q.uid,side:q.side});
   if(k==='TTN_450t')heal(s,q,2);
   else if(k==='TTN_450t2')summon(s,q,C('RLK_070t'));
   else p.xFrost=(p.xFrost||0)+1;
   // Reinsert only once the replacement draw chain is complete.
   if(p.xEndless)(p.xReturnPlagues??=[]).push(c.id)
 }});
 cast('WW_001t',(s,p,q,t)=>damage(s,t,sd(p,3)),'any');
 cast('WW_001t2',(s,p,q,t)=>{heal(s,t,3);draw(s,p)},'any');
 cast('DEEP_999t1',(s,p,q,t)=>{buff(s,t,2,2);damage(s,pickOne(s,crew(q)),sd(p,2))},'ally');
 for(const [code,cost] of [['WW_001t3',2],['WW_001t9',3],['WW_001t14',5]])
   cast(code,(s,p)=>discover(s,p,pool(p,c=>c.cost===cost).map(c=>modifyCard(c,{setCost:0}))));
 cast('WW_001t18',(s,p)=>repeat(2,()=>give(s,p,2016)));
 cast('WW_001t8',(s,p,q,t)=>[t,...around(s.p[t.side],t)].forEach(v=>buff(s,v,1,2)),'unit');
 cast('WW_001t7',(s,p,q,t)=>copyBack(s,t),'enemy');
 cast('WW_001t5',(s,p,q,t)=>{damage(s,t,sd(p,3));damage(s,q,sd(p,3))},'unit');
 cast('WW_001t12',(s,p,q)=>mass(s,enemies(q),sd(p,3)));
 cast('WW_001t11',(s,p,q,t)=>giveStat(s,t,6,7),'unit');
 reg('WW_001t16',{death:(s,p)=>summon(s,p,unitAt(s,2))});
 reg('DEEP_999t2',{end:(s,p,q,u)=>mass(s,enemies(q),2,u)});
 cast('DEEP_999t3',(s,p)=>discover(s,p,cards.filter(c=>c.hp&&hasType(c,'元素')),{xSummon:true,xKeep:true}));
 cast('WW_001t27',(s,p)=>repeat(2,()=>discover(s,p,cards.filter(c=>c.hp&&c.cost===8),{xSummon:true})));
 cast('WW_001t25',(s,p,q)=>{q.hp-=10;q.maxHp=Math.max(1,q.maxHp-10);p.hp+=10;p.maxHp+=10;log(s,'damage',p.side,'偷取10点生命值',{target:q.uid,value:10})});
 cast('WW_001t23',(s,p)=>repeat(4,()=>{const c=pickOne(s,cards.filter(x=>x.type==='spell'));give(s,p,modifyCard(c,{setCost:Math.max(1,c.cost-(p.xDigs||0))}))}));
 cast('DEEP_999t5',(s,p,q,t,b,u)=>crew(p).forEach(v=>{if(v!==u){const d=card(v.id).cost,x=unitAt(s,d+3);if(x)transform(s,v,card(modifyCard(x,{setCost:d})))}}));
 cast('WW_001t24',(s,p)=>give(s,p,modifyCard(pickOne(s,cards.filter(c=>xPowers[c.code]?.length===3)),{setCost:1})));
 cast('WW_001t26',(s,p)=>{const id=p.deaths.slice().sort((a,b)=>card(b).cost-card(a).cost)[0];if(id)summonFrom(s,p,'grave',modifyCard(id,{atk:2,hp:2,reborn:true,lifesteal:true}))});
 cast('DEEP_999t4',(s,p,q,t,b,u)=>{tags(p,{atk:3,hp:3});p.deck=p.deck.map(id=>card(id).hp?modifyCard(id,{atk:3,hp:3}):id);crew(p).forEach(v=>{if(v!==u)buff(s,v,3,3)})});
 // Rituals count their caster's turns. Merely playing one never counts as its completion.
 for(const key of ['BE_005','BE_085','BE_726'])cast(key,(s,p)=>(p.xRituals??=[]).push({key,at:p.turns+2}));
 cast('BE_204',(s,p)=>expMenu(s,p));
 cast('BE_014',(s,p)=>{if(p.deck.some(id=>card(id).code==='BE_013'))expMenu(s,p)});
 cast('BE_EVENT_106',(s,p)=>{p.maxMana=Math.min(p.cap,p.maxMana+1);if(p.deck.some(id=>card(id).code==='BE_013'))expMenu(s,p)});
 cast('BE_778',(s,p)=>expMenu(s,p,null,2));
 cast('BE_012',(s,p)=>{if(card(s.source.playedId)?.handActive)expMenu(s,p)});
 cast('BE_EVENT_107',(s,p)=>{if(p.armor>=3){p.armor-=3;expMenu(s,p)}});
 cast('TIME_EVENT_999',(s,p)=>discover(s,p,generatedCards(p,c=>c.type==='spell'&&(s.rewound?c.jobs.includes(p.job):!c.jobs.includes('中立')))));
 hooks.start.push((s,p)=>{
   if(p.xTitanTaxUntil<p.turns)delete p.xTitanTax;
   for(const v of crew(p))if(v.xImmune){delete v.xImmune;v.immune=false}
   const due=p.xRituals?.filter(x=>x.at<=p.turns)||[];
   if(due.length)p.xRituals=p.xRituals.filter(x=>x.at>p.turns);
   for(const x of due){
     p.xCompleted=(p.xCompleted||0)+1;
     log(s,'ability',p.side,'完成「'+C(x.key).name+'」',{id:C(x.key).id,from:p.uid});
     if(x.key==='BE_005')repeat(2,()=>{const i=p.hand.length;draw(s,p);if(i<p.hand.length)modifyHand(s,p,i,{cost:-2})});
     if(x.key==='BE_085')summonN(s,p,'BE_085t',2);
     if(x.key==='BE_726')expMenu(s,p)
   }
 });
 hooks.weaponAttack.push((s,p,q,w)=>{
   if(is(w,'BE_771')){p.xEyeDiscount=(p.xEyeDiscount||0)+1;expMenu(s,p)}
   if(w.xDraw)draw(s,p,w.xDraw);
   if(w.xGuard)summonN(s,p,'TTN_092e2t',w.xGuard)
 });
 hooks.cost.push((s,p,c,n)=>{
   if(p.xFrost)n+=Math.min(p.xFrost,Math.max(0,10-n));
   if(p.xOff)n-=p.xOff;
   if(p.xTitanTax&&p.xTitanTaxUntil===p.turns)n+=p.xTitanTax;
   if(c.code==='BE_013')n-=p.xEyeDiscount||0;
   if(c.code==='BE_017')n-=p.xRattlesBorn||0;
   if(c.type==='spell'&&!p.turnCards.some(i=>card(i).type==='spell'))n-=3*crew(p).filter(u=>is(u,'TTN_800')).length;
   return n
 });
 hooks.summon.push((s,p,q,u)=>{if(hasRattle(u))p.xRattlesBorn=(p.xRattlesBorn||0)+1});
 hooks.rattle.push((s,p,q,u)=>{if(u.xNinth)mass(s,crew(q),2*u.xNinth,u)});
 hooks.end.push((s,p)=>{
   for(const u of crew(p))if(u.xOverdrive)destroy(s,u);
   if(p.xTwinYogg){p.twinSpells=Math.max(0,(p.twinSpells||0)-p.xTwinYogg);delete p.xTwinYogg}
 });
 reg('TTN_092',{play:(s,p)=>equipWeapon(s,p,C('TTN_092t'))});
 reg('BE_784',{play:(s,p,q,t,b,u)=>{if(u&&p.xUnitMana>=30)u.xImmune=u.immune=true}});
 reg('BE_009',{play:(s,p)=>{if(!p.xYoggDone){p.xYoggDone=true;p.xAutoNext=true;p.extraTurn=true}}});
 hooks.step.push(s=>{
   for(const p of s.p){
     const ids=crew(p).filter(v=>is(v,'TTN_862')).map(v=>p.board.indexOf(v));
     for(const v of crew(p)){
       const i=p.board.indexOf(v);
       for(const [k,field,on] of [['xLeft','rush',ids.some(n=>i<n)],['xRight','lifesteal',ids.some(n=>n<i)]]){
         if(on&&!v[field]){v[field]=v[k]=true;if(field==='rush'&&v.fresh&&!v.attacks)v.ready=true}
         else if(!on&&v[k]){delete v[k];v[field]=!!card(v.id)[field]&&!v.silenced;if(field==='rush'&&v.fresh&&!v.haste&&!v.rush)v.ready=false}
       }
     }
   }
 });
 function trigger(s,p,u,skill,t){
   const q=s.p[1-p.side],key=skill.code,rank=u?.xSpent?.length||0;
   const multiplier=key.startsWith('BE_013')&&p.xEye?.length===4&&is(u,'BE_013')?4:1;
   if(key.startsWith('BE_013')&&!(p.xEye??=[]).includes(key))p.xEye.push(key);
   if(u){u.xSpent=[...(u.xSpent||[]),key];u.attacks++;if(u.xSpent.length===4&&u.attacks===1)u.xFinalAttack=true;u.ready=expAbilities(u).length===0&&u.attacks<(xPowers[card(u.id).code].length===4?2:1)}
   const source=u||p,prior=s.source;
   s.source={uid:source.uid,id:skill.id,side:p.side};
   log(s,'ability',p.side,skill.name,{id:skill.id,from:source.uid,target:t?.uid});
   switch(key){
    case 'BE_013t1':repeat(6*multiplier,()=>damage(s,pickOne(s,enemies(q)),1,source));break;
    case 'BE_013t2':mix(s,crew(p).filter(v=>v!==u),2*multiplier).forEach(v=>buff(s,v,2*multiplier,2*multiplier));break;
    case 'BE_013t3':damage(s,t,5*multiplier,{...source,lifesteal:true});break;
    case 'BE_013t4':summonN(s,p,'BE_013t5',2*multiplier);break;
    case 'BE_017t3':discover(s,p,cards.filter(c=>c.cost>=5&&xRattle(c)),{xSummon:true});break;
    case 'BE_017t4':if(t)repeat(2,()=>rattle(s,p,q,t,true));break;
    case 'BE_017t5':{
      const a=[...new Set(p.deaths.map(coreId))].filter(i=>xRattle(card(i)));
      mix(s,a,4).forEach(i=>summon(s,p,i));break
    }
    case 'BE_017t6':if(t)t.xNinth=(t.xNinth||0)+1;break;
    case 'BE_009t1':p.twinSpells=(p.twinSpells||0)+1;p.xTwinYogg=1;break;
    case 'BE_009t2':damage(s,t,10,source);break;
    case 'BE_009t3':p.hand=p.hand.map(i=>{const c=card(i),to=c.type==='spell'&&spellAt(s,c.cost+3);return to?modifyCard(to,{setCost:c.cost}):i});break;
    case 'BE_009t4':repeat(5,()=>drawWhere(s,p,c=>c.type==='spell'));break;
    case 'BE_784t1':for(const v of crew(q))if(alive(u))strike(s,v,u);break;
    case 'BE_784t2':{const c=pickOne(s,cards.filter(x=>x.hp&&x.cost>=8));summon(s,p,c);give(s,p,c);break}
    case 'BE_784t3':if(u)around(p,u).forEach(v=>buff(s,u,v.atk,v.hp));break;
    case 'BE_784t4':p.xOff=(p.xOff||0)+5;break;
    case 'TTN_903t':draw(s,p,Math.max(0,10-p.hand.length));break;
    case 'TTN_903t2':heal(s,p,p.maxHp);break;
    case 'TTN_903t3':p.mana=p.maxMana;break;
    case 'TTN_075t':damage(s,t,5*2**rank,source);break;
    case 'TTN_075t2':q.xTitanTax=(q.xTitanTax||0)+2**rank;q.xTitanTaxUntil=q.turns+1;break;
    case 'TTN_075t3':mix(s,generatedCards(p,c=>c.secret&&c.jobs.includes('法师')&&canSet(p,c)),2**rank).forEach(c=>setSecret(s,p,c));break;
    case 'TTN_415t':buff(s,u,2,2);drawWhere(s,p,c=>c.type==='weapon');break;
    case 'TTN_415t2':buff(s,u,5,0);tempAttack(s,p,5);break;
    case 'TTN_415t3':buff(s,u,0,5);armor(s,p,5);break;
    case 'TTN_092t1':if(p.weapon)p.weapon.xDraw=(p.weapon.xDraw||0)+1;break;
    case 'TTN_092t2':if(p.weapon)p.weapon.xGuard=(p.weapon.xGuard||0)+1;break;
    case 'TTN_092t3':if(p.weapon){p.weapon.atk+=2;p.atk+=2;p.weapon.xShield=true}break;
    case 'TTN_800t2':damage(s,t,20,source);break;
    case 'TTN_800t3':repeat(3,()=>drawWhere(s,p,c=>c.text.includes('过载')));break;
    case 'TTN_800t':mass(s,enemies(q),3,source);enemies(p).forEach(v=>heal(s,v,6,source));break;
    case 'TTN_858t1':repeat(2,()=>drawWhere(s,p,c=>c.hp,{setAtk:2,setHp:2,setCost:2}));break;
    case 'TTN_858t2':crew(p).forEach(v=>{if(v!==u)buff(s,v,2,2)});break;
    case 'TTN_858t3':crew(q).forEach(v=>giveStat(s,v,2,2));break;
    case 'TTN_862t1':discover(s,p,cards.filter(xRattle).map(c=>modifyCard(c,{cost:-3})));break;
    case 'TTN_862t2':tags(p,{cost:-2});break;
    case 'TTN_862t3':summonN(s,p,'TTN_862t4',4);break;
    case 'YOG_516t':if(t&&openSlots(p)){q.board.splice(q.board.indexOf(t),1);t.side=p.side;t.fresh=true;t.attacks=0;t.ready=!!(t.haste||t.rush);p.board.push(t)}break;
    case 'YOG_516t2':for(const v of crew(q))strike(s,v,pickOne(s,crew(q).filter(w=>v!==w)));break;
    case 'YOG_516t3':repeat(10-p.hand.length,()=>give(s,p,C('YOG_514')));break;
   }
   if(is(u,'TTN_903'))summon(s,p,C('TTN_903t4'));
   if(is(u,'TTN_415')){u.tempImmune=u.immune=true;strike(s,u,pickOne(s,crew(q)))}
   if(is(u,'YOG_516'))repeat(2,()=>playFree(s,p,pickOne(s,cards.filter(c=>c.type==='spell')),true));
   s.source=prior
 }
 hooks.choose.push((s,p,ch,c)=>{
   if(ch.xSummon){summon(s,p,c);if(ch.xKeep)for(const id of ch.ids)if(c.id!==id)give(s,p,id);return true}
   if(!ch.xGod&&!ch.xAim)return false;
   const u=entity(s,ch.actor),skill=ch.xAim?card(ch.xAim):c;
   if(ch.actor!=null&&!alive(u))return true;
   const targets=ch.xGod&&expTargets(s,p,c.code,u);
   // Live games pass through abilityAim first, including sole targets.
   // Only the AI's private simulation resolves the first target immediately.
   if(ch.xGod&&targets&&!targets.length)return true;
   trigger(s,p,u,skill,ch.xAim?entity(s,ch.uid):targets?.[0]);
   if(ch.count>1)expMenu(s,p,null,ch.count-1,[...ch.previous,skill.code]);
   return true
 });
}
