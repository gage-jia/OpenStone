// Card text such as "discover a Quickdraw card" must not itself glow. Check
// the rule on this particular copy, before payment, without simulating a play.
// The UI still checks the actual list of legal play actions independently.
const handHighlight=(()=>{
 const tear=byCode('TIME_025t');
 // TIME_025/26/27 put the original token in the deck. Link it to the freshly
 // imported token so both the battlecry's sameCard check and its hint agree.
 Object.assign(catalog[2306],{sourceId:tear.id,code:tear.code,art:tear.art});
 const auraModes=new Set(['mech','resist','holy','law','mana','restore','shield']);
 const activeAura=p=>p.bTimers?.some(a=>a.kind!=='hatch')||p.ursol?.length||p.starAura>0||
   p.castSigns?.some(a=>auraModes.has(a.mode));
 // The legacy trigger only knew about the first group of persistent auras.
 reg('TIME_019',{play:(s,p,q,t,combo,u)=>{
   if(activeAura(p))for(const v of enemies(q))damage(s,v,3,u)
 }});
 const sisters=['TIME_609','TIME_609t1','TIME_609t2'];
 const gods=new Set(['BE_009','BE_013','BE_017','BE_784']);
 const other=(p,i,test)=>p.hand.some((n,j)=>i!==j&&test(card(n)));
 const dragon=c=>c.hp&&hasType(c,'龙');
 const targets=(s,p,c,i)=>legalTargets(s,p,s.p[1-p.side],c,i)?.length>0;
 const spent=(s,p,i)=>payment(s,p,i)==='mana'?cost(s,p,i):0;
 const marked=(p,i,test)=>p.follow?.some(x=>x.slot===i&&sameCard(x.id,p.hand[i])&&test(x.kind));
 function active(s,p,i,c,rule){
   // A combined card inherits the other card's rules but keeps its own
   // attack, health, cost, hand position and history.
   const code=rule.code;
   if(c.handActive)return true;
   if(code==='END_005'&&p.corpses>=4)return true;
   if(rule.mechanics?.includes('OUTCAST'))return i===0||i===p.hand.length-1;
   if(rule.mechanics?.includes('QUICKDRAW')&&expQuick(s,p,i))return true;
   if(rule.mechanics?.includes('COMBO')&&code!=='BE_724'&&code!=='BE_720t12'){
     if(!p.played)return false;
     return !c.hp||!c.target||targets(s,p,c,i)
   }
   switch(code){
     // Optional targeted battlecries already expose a conditional target list.
     // An empty list still permits summoning the body but gives no bonus.
     case 'CS3_022':case 'WW_906':case 'WW_820':case 'CATA_EVENT_002':
     case 'TTN_457':case 'WW_413':case 'YOG_527':case 'TIME_614':
       return targets(s,p,c,i);
     case 'TIME_028':case 'TIME_029':return p.deck.some(k=>sameCard(k,tear));
     case 'BE_014':case 'BE_EVENT_106':return p.deck.some(k=>card(k).code==='BE_013');
     case 'BE_013':return p.xEye?.length===4;
     case 'BE_784':return (p.xUnitMana||0)+spent(s,p,i)>=30;
     case 'BE_EVENT_105':return p.history.some(k=>gods.has(card(k).code));
     case 'DMF_004':return p.history.filter(k=>card(k)?.type==='spell').length>=10;
     case 'TTN_712':return p.deck.some(k=>!isStarting(p,card(k)));
     case 'LOOT_537':return other(p,i,h=>!isStarting(p,h));
     case 'WW_337':case 'WW_824':case 'WW_815':case 'WW_392':case 'WW_0700':
     case 'WW_401':case 'DEEP_020':case 'DEEP_037':case 'WW_010':
       return singletonList(p);
     case 'LOE_011':case 'CORE_LOE_011':case 'ULD_003':case 'ULD_500':
     case 'ULD_139':case 'ULD_156':case 'ULD_238':case 'UNG_851':
     case 'CFM_020':case 'CFM_621':case 'CFM_687':case 'CFM_750':
     case 'DRG_089':case 'WON_066':case 'WON_324':
       return singletonLibrary(p);
     case 'TIME_006':case 'TIME_062':case 'CORE_KAR_062':case 'WW_819':
     case 'WW_826':case 'WW_822':case 'TIME_EVENT_301':
       return other(p,i,dragon);
     case 'CORE_RLK_814':return other(p,i,h=>h.type==='spell'&&h.spellSchool==='SHADOW');
     case 'WW_901':return other(p,i,h=>h.cost===2);
     case 'WW_433':return other(p,i,h=>h.cost===3);
     case 'TIME_750':return other(p,i,h=>h.hp&&h.cost>=5);
     case 'VAC_521':return other(p,i,h=>h.type==='spell'&&h.cost>=5);
     case 'CORE_BRM_013':return p.hand.length===1;
     case 'WORK_021':return p.hand.filter(k=>card(k).hp).length===1;
     case 'TIME_600':return i*2===p.hand.length-1;
     case 'BE_086':{
       const price=cost(s,p,i);
       return p.hand.every((_,j)=>j===i||cost(s,p,j)<=price)
     }
     case 'TIME_213':case 'TIME_702':return marked(p,i,k=>k==='aReady');
     case 'WW_404':return marked(p,i,k=>k?.naga);
     case 'BE_171':case 'BE_303':return marked(p,i,k=>k?.xSchools?.length>=2);
     case 'WW_407':case 'TSC_826':return marked(p,i,k=>k?.xSpells>0);
     case 'NX2_026':return marked(p,i,k=>k?.xSpells>=3);
     case 'VAC_304':return p.tide?.[i]?.length>=3;
     case 'BE_588':case 'CORE_LOE_039':case 'BE_554':return hasOther(p,null,'机械');
     case 'CORE_TRL_111':return hasOther(p,null,'野兽');
     case 'TTN_080':return c.atk>=4||crew(p).some(v=>v.atk>=4);
     case 'WON_052':return c.atk>=5;
     case 'BE_169':case 'EX1_409':case 'MAW_029':return !!p.weapon;
     case 'TIME_019':return activeAura(p);
     case 'JAIL_EVENT_101':return p.powerOverride===byCode('JAIL_EVENT_101hp').id;
     case 'BE_560':return p.armor>=10;
     case 'BE_EVENT_107':case 'TTN_803':return p.armor>=3;
     case 'TTN_469':return p.xArmorChanged===s.turn||p.armor!==p.xStartArmor;
     case 'BE_559':return p.armoredTurn===s.turn;
     case 'TIME_703':return p.hp<=10;
     case 'VAC_417':return p.hp<=20;
     case 'VAC_945':return p.aWounds>=8;
     case 'END_019':return p.hits>0;
     case 'WORK_032':case 'VAC_414':return p.hurt>0;
     case 'CORE_BAR_313':return p.xCure===s.turn;
     case 'CORE_ETC_523':return p.xHealed===s.turn;
     case 'BE_564':return p.xDeadTurn===s.turn;
     case 'BE_565':return p.xDeadTurn===s.turn&&p.xDead>=5;
     case 'CORE_RLK_116':return p.bUndeadTurn>=s.turn-1;
     case 'TTN_751':return p.xForged;
     case 'TTN_835':return p.xLockedMana>0||p.overload>0;
     case 'DEEP_029':case 'ETC_376':return p.mana===spent(s,p,i);
     case 'END_015':case 'CORE_EDR_004':case 'CORE_EDR_004_2026':return kindred(p,c);
     case 'YOG_411':case 'YOG_521':case 'YOG_528':case 'YOG_518':
       return p.history.filter(k=>card(k).type==='spell').length>=5;
     case 'WW_356':case 'WW_349':case 'WW_437':case 'DEEP_007':return p.xDigs>=2;
     case 'DEEP_034':case 'WW_428':case 'YOG_519':case 'WW_024':case 'WW_326':case 'TTN_475':
       return p.previousCards.some(k=>card(k).hp&&hasType(card(k),'元素'));
     case 'WW_424':return p.aElementRun>0;
     case 'VAC_961':return !!p.aLastOne;
     case 'VAC_333':return p.history.some(k=>{
       const v=card(k);return v.code!=='VAC_333'&&!v.jobs.includes('中立')&&!v.jobs.includes(p.job)
     });
     case 'TIME_609':case 'TIME_609t1':case 'TIME_609t2':
       return p.history.some(k=>card(k).code!==code&&sisters.includes(card(k).code));
     case 'TIME_619':return p.deaths.some(k=>card(k).code==='TIME_619t');
     // The border cannot reveal the contents of an opponent's hidden hand.
     case 'TIME_875':return false;
     case 'CORE_RLK_066':case 'RLK_715':case 'RLK_035':case 'WW_374':
     case 'BE_283':case 'CORE_RLK_505':case 'RLK_504':case 'CORE_RLK_506':case 'RLK_060':
       return p.corpses>0;
     case 'CORE_RLK_712':return p.corpses>=2;
     case 'YOG_511':case 'VAC_427':case 'RLK_051':return p.corpses>=3;
     case 'CORE_RLK_118':return p.corpses>=4;
     case 'WORK_070':case 'RLK_707':case 'YOG_513':case 'GDB_113':return p.corpses>=5;
     default:return false
   }
 }
 return (s,p,i)=>{
   if(typeof p==='number')p=s.p[p];
   if(!p||s.phase!=='battle'||s.choice||s.active!==p.side||!Number.isInteger(i))return false;
   const c=card(p.hand[i]);if(!c||locked(p,i))return false;
   const output=c.xHalf==='top'||c.xHalf==='zombie'?c.originalId:c.xDonor;
   return !!active(s,p,i,c,output?card(output):c)
 }
})();
