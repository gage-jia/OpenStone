// Constructed pilots. Only a preset opponent receives a plan. The same search,
// neural evaluator, lethal checks and hidden-information mask run in both modes.
// No local-language matching occurs during search: the table is keyed by the
// stable preset index, and all card comparisons use registry codes.
const rivalPlan=(()=>{
 const styles={tempo:0,aggro:1,control:2,combo:3};
 const presets={狂野:[],标准:[]};
 function table(mode,rows){
   for(const [style,axes,keep,payoff] of rows){
     presets[mode].push({style:styles[style],tags:new Set(axes.split(' ')),
       keep:new Set(keep.split(' ')),pay:new Set(payoff.split(' '))});
   }
 }
 table('狂野',[
   ['control','blood highlander','SC_000 JAIL_442 LEG_RLK_715 EDR_814 VAC_514 BE_285 BAR_074','EDR_817 LOE_011 BE_287'], // 0 40宇宙血DK
   ['control','blood attrition','JAIL_442 EDR_814 BE_285 DEEP_017 LEG_RLK_125 EX1_007','RLK_706 BE_287'], // 1 40血DK
   ['control','highlander rainbow','SC_000 EDR_813 EDR_814 VAC_514 BAR_074','WW_373 LOE_011'], // 2 40宇宙彩虹DK
   ['tempo','highlander portal','YOP_001 WW_331 TIME_020 EDR_840 BAR_074','WW_401 AV_204'], // 3 宇宙瞎
   ['combo','quest draw token','SW_039 SC_000 SW_041 SC_010 DEEP_014 JAIL_206','SW_037 END_004'], // 4 奋战任务瞎
   ['combo','eye portal','YOP_001 CATA_528 EDR_840 TIME_020 BE_877 TIME_020t1','BE_013 VAC_501'], // 5 克苏恩瞎
   ['combo','mill ramp','TSC_654 TIME_701 BOT_054 DED_002 VAC_949 AV_205','TSC_935 TLC_106'], // 6 40爆牌德
   ['control','highlander ramp','TSC_654 TIME_701 BOT_054 CS2_013 VAC_949 AV_205','WW_824 AT_045 TTN_903'], // 7 40宇宙德
   ['combo','miracle auction','TSC_654 TIME_701 BOT_054 AV_295 JAIL_718','JAIL_718 VAC_519'], // 8 奇迹德
   ['tempo','highlander beast','BAR_801 WW_331 SC_000 DS1_184 BAR_074 TOY_353','JAIL_831 WW_815'], // 9 40宇宙猎
   ['combo','egg beast','DS1_184 DINO_411 NX2_014 EX1_610 TOY_351','ETC_208 ETC_836'], // 10 荆棘谷之心猎
   ['combo','highlander beast','CORE_BAR_801 SC_000 CORE_DS1_184 BE_730 LEG_CS3_015 MIS_105','BT_214 DS1_178 EDR_480'], // 11 40宇宙兽王猎
   ['combo','quest highlander discover','TLC_460 CATA_484 SW_108 TIME_EVENT_999 UNG_941 ULD_726','AT_008 EX1_295'], // 12 40宇宙任务法
   ['tempo','imbue','BAR_546 VAC_520 CS2_024 EDR_871 EDR_852','BAR_544 EDR_860'], // 13 灌注法
   ['combo','freeze','JAM_001 UNG_020 WW_425 WORK_006 EX1_295','DRG_322 WW_427 TOY_378'], // 14 乘龙冰箱法
   ['combo','libram','BAR_873 BT_020 BOT_909 ETC_418 GDB_726','VAC_507 GDB_138'], // 15 莱妮莎圣契骑
   ['aggro','mech swarm','TTN_860 ETC_106 TSC_928 WORK_002 TSC_079','LEG_TTN_908 NX2_022'], // 16 克隆机械骑
   ['aggro','call swarm','EX1_363 WW_344 FP1_017 YOP_031 BAR_875 LOOT_093','LOOT_093 LEG_TTN_908'], // 17 40号角骑
   ['aggro','burn shadow','WW_331 SW_012 GVG_009 SW_444 SW_446','DS1_233 VAC_419'], // 18 暗牧
   ['combo','quest big','SW_433 UNG_029 DMF_187 VAC_457 KAR_114','ICC_235 TTN_429'], // 19 大哥任务牧
   ['control','thief','BOT_435 REV_246 VAC_408 TTN_430 REV_253','REV_011'], // 20 20张脏牧
   ['combo','miracle giant','TSC_916 TOY_510 DED_004 DEEP_014 DMF_515','BE_721 KAR_711'], // 21 奇迹贼
   ['combo','rattle illusion','TSC_916 SCH_259 TTN_922 TLC_515 SW_405','RLK_217 REV_015 BE_017'], // 22 恩佐斯贼
   ['combo','illusion','TSC_916 TOY_510 TID_078 TRL_074 WC_016','LOOT_412 BE_009'], // 23 幻术师贼
   ['combo','highlander shudder','MIS_307 BAR_074 VAC_408 DEEP_008 VAC_323','LOOT_358 FP1_030 GIL_820'], // 24 40宇宙战吼萨
   ['combo','quest highlander shudder','ULD_291 VAC_408 RLK_222 WC_005 TOY_507','AV_255 WC_030 GIL_820'], // 25 40宇宙任务萨
   ['combo','quest eye shudder','ULD_291 YOP_032 WW_327 JAIL_EVENT_100 VAC_408 TOY_507','BE_013 DMF_254'], // 26 40任务萨
   ['combo','boar rattle','TLC_451 WW_092 SW_075 BAR_910 EDR_485','UNG_830 BE_017'], // 27 恩佐斯野猪术
   ['control','highlander attrition','TLC_451 ICC_041 GVG_015 BE_005','ETC_085 LOE_011 TTN_960'], // 28 40宇宙术
   ['combo','quest seed','SW_091 MIS_707 BOT_447 LOOT_014 DEEP_030 YOP_033','SCH_140 EX1_620'], // 29 40任务术
   ['control','armor highlander','SCH_259 TTN_469 LOOT_367 EX1_606 VAC_949','BE_557 DEEP_020 WW_372'], // 30 40宇宙百甲战
   ['aggro','pirate swarm','TOY_518 OG_312 CAP_107 DRG_024 GVG_075','CAP_106 ETC_372'], // 31 海盗战
   ['control','armor highlander forge','SCH_259 TTN_469 LOOT_367 FIR_929 ETC_417','ETC_417 RLK_593 REV_316'], // 32 40黑石宇宙战
 ]);
 table('标准',[
   ['control','blood signs','JAIL_460 EDR_814 BE_285 BE_298 RLK_708','CATA_497 CATA_190h'], // 0 兆示血DK
   ['control','blood','JAIL_460 EDR_814 BE_285 BE_298 RLK_708','EDR_817 BE_287 BE_784'], // 1 纯血DK
   ['tempo','rainbow','EDR_813 CATA_467 EDR_814 BE_298 RLK_708','CATA_213 JAIL_446'], // 2 彩虹威拉诺兹DK
   ['combo','eye void','CORE_YOP_001 CATA_528 EDR_840 JAIL_892 JAIL_719','JAIL_719 BE_013'], // 3 虚空克苏恩瞎
   ['combo','attack portal','CORE_YOP_001 TIME_020 EDR_840 BE_877 TIME_020t1','CORE_TTN_843 END_004'], // 4 走A瞎
   ['combo','eye portal','CORE_YOP_001 CORE_UNG_205 CATA_528 TIME_020 EDR_840 BE_877','BE_013 END_004'], // 5 传送门克苏恩瞎
   ['aggro','beast swarm','TLC_EVENT_400 JAIL_202 TLC_603 EDR_849 CATA_130 BE_193','JAIL_860 CORE_EDR_004_2026'], // 6 主厨德
   ['combo','ramp eye','TIME_701 END_011 END_007 TIME_702 CATA_131','BE_EVENT_106 BE_013'], // 7 克苏恩德
   ['control','ramp rattle','TIME_701 EDR_270 END_011 TIME_702 CATA_131','JAIL_875 DINO_421'], // 8 亡语德
   ['tempo','mech rattle','BE_207 BE_588 CORE_DS1_184 JAIL_877 JAIL_878','BE_550 BE_017'], // 9 恩佐斯机械猎
   ['aggro','dragon','CORE_BAR_801 CATA_556 CATA_558 EDR_889 CATA_111','CATA_820 CATA_553'], // 10 龙猎
   ['tempo','rattle egg','BE_207 CATA_210 CORE_DS1_184 JAIL_877 TIME_603','CATA_897 BE_017'], // 11 恩佐斯亡语猎
   ['aggro','burn','CORE_SW_108 END_022 CATA_485 CORE_DRG_107 FIR_911','CATA_458 TIME_855 CATA_452'], // 12 直伤法
   ['tempo','quest discover','TLC_460 JAIL_319 CATA_484 TIME_EVENT_999 CORE_BAR_541 JAIL_EVENT_100','END_036'], // 13 任务法
   ['combo','burn ley','CORE_SW_108 JAIL_319 CORE_BAR_541 MEND_506 MEND_504','CATA_458 MEND_505 MEND_500'], // 14 魔网法
   ['tempo','aura swarm','CORE_ICC_038 END_011 CATA_472 TLC_438 JAIL_327','CATA_479 TIME_009'], // 15 纯净光环骑
   ['control','aura holy','EDR_251 MEND_802 END_011 CORE_EX1_619 CORE_CS2_093','EDR_259 BE_009'], // 16 神圣骑
   ['combo','egg infinity','CORE_UNG_205 CORE_ICC_038 CORE_EX1_619 DINO_411 DINO_410','END_012 END_013'], // 17 无穷之手骑
   ['combo','quest faith','TLC_817 BE_223 BE_220 CORE_CS2_004 JAIL_941','BE_017 CATA_308'], // 18 任务牧
   ['control','thief','JAIL_432 EDR_449 EDR_970 TIME_432','TIME_890 JAIL_912'], // 19 剽窃牧
   ['tempo','quest faith shadow','TLC_817 BE_223 BE_220 CORE_CS2_004 CATA_301','BE_227 TLC_819'], // 20 暗牧
   ['combo','mill aya','CAP_004 CATA_200 TLC_515 TIME_875t1 JAIL_720','TIME_875 JAIL_504'], // 21 爆牌贼
   ['tempo','rattle aya','CAP_004 CATA_200 TLC_515 TIME_875t1 JAIL_720','JAIL_504 BE_017'], // 22 恩佐斯贼
   ['combo','aya','CATA_200 TLC_515 TIME_875t1 JAIL_720 CATA_203','JAIL_504 BE_009'], // 23 艾雅贼
   ['tempo','signs elemental','CORE_WC_042 TLC_603 CORE_UNG_809 CATA_565 JAIL_850','CATA_497 CATA_190h'], // 24 随从萨
   ['tempo','signs eye elemental','CORE_WC_042 TLC_603 CORE_UNG_809 CATA_565 BE_014','BE_013 CATA_497'], // 25 克苏恩随从萨
   ['combo','nature','JAIL_987 CORE_GIL_836 TLC_464 CATA_561 CAP_407','JAIL_800 JAIL_805'], // 26 法术萨
   ['combo','rafaam','TLC_451 TIME_005t1 CORE_UNG_205 CATA_725 BE_EVENT_103','TIME_005'], // 27 拉法姆术
   ['control','signs ritual','TLC_451 CORE_UNG_205 CORE_ICC_055 CAP_404 CATA_725','CATA_497 CATA_190h'], // 28 兆示术
   ['combo','imp ritual','TLC_451 CAP_404 JAIL_997 EDR_482 BE_EVENT_103','JAIL_398 JAIL_513'], // 29 小鬼地狱火术
   ['control','armor token','CAP_107 CATA_585 BE_558 CORE_REV_990 BE_572','BE_561 BE_557'], // 30 霍格护甲战
   ['tempo','armor rattle','END_020 CATA_585 CORE_EX1_391 BE_572 FIR_929 CORE_EX1_606','TIME_850 BE_017'], // 31 洛戈什战
   ['aggro','pirate swarm','CAP_107 CORE_DRG_024 CAP_104 CAP_105 CORE_NEW1_027','CAP_103 CAP_106'], // 32 海盗战
 ]);

 function get(p){
   const m=p.constructed;return p.side===1&&m&&presets[m.mode]?.[m.idx];
 }
 function opening(p){
   const base=draftStrategy.mulligan(p.hand,p.job),r=get(p);
   if(!r)return base;
   // Keep the general opening curve as a fallback, but don't let a 3/4
   // crowd out the tutor, enabler or quest this particular list needs.
   const out=[],seen=new Set();
   p.hand.forEach((id,i)=>{
     const c=card(id),k=c.code,duplicate=seen.has(k);
     seen.add(k);
     if(c.quest)return;
     const small=c.hp&&c.cost<=2;
     if(k==='CFM_637'||(duplicate&&!(small&&r.style===1)))out.push(i);
     else if(r.keep.has(k)||k==='TLC_EVENT_400')return;
     else if(r.style===1&&small)return;
     else if(base.includes(i)||c.cost>=4||r.style===3&&c.cost>=3)out.push(i);
   });
   return out;
 }

 // A mandatory opening comes after checking for a win. Only choose among
 // actual legal plays, never create a quest or bypass a pending discovery.
 function priority(s,side,actions){
   const p=s.p[side],r=get(p);
   if(!r||s.choice||p.turns!==1||!(r.tags.has('quest')||r.keep.has('TLC_EVENT_400')))return null;
   for(const a of actions)if(a.type==='play'){
     const c=card(p.hand[a.index]);
     if((c.quest&&!p.quest)||(c.code==='TLC_EVENT_400'&&!p.sideQuest))return a;
   }
   return null;
 }
 const health=p=>p.hp+p.armor;
 const power=p=>p.board.reduce((n,u)=>n+(alive(u)&&!u.frozen&&!u.cantAttack?
   Math.max(0,u.atk)*attackCount(u):0),0);
 const owns=(p,k)=>p.hand.some(id=>card(id).code===k);
 const rewards=new Set(['SW_091t4','SW_039t3_t','SW_433t3','SW_433t3a']);
 const rafPart=k=>/^TIME_005t[1-9]$/.test(k);
 const rafPlayed=p=>new Set(p.history.map(id=>card(id).code).filter(rafPart));
 const bigBeast=id=>{const c=card(id);return c.cost>=5&&hasType(c,'野兽')};
 const swept=new Set(['WW_0700','GDB_142','TOY_826','CORE_CS2_093','JAIL_805']);
 const cheapCast=(p,i)=>p.hand.some((id,j)=>j!==i&&card(id).type==='spell'&&card(id).cost<=2);
 const holding=(p,i,tribe)=>p.hand.some((id,j)=>i!==j&&hasType(card(id),tribe));
 const played=(p,k)=>p.history.some(id=>card(id)?.code===k);

 function questDelta(p,b,safe){
   let score=0;
   for(const key of ['quest','sideQuest']){
     const old=p[key],next=b[key];
     if(!old)continue;
     // Stage advances reset n and can otherwise look like *losing* progress.
     // Later self-damage in the same resolution may count for the new stage.
     const advanced=!next||next.stage!==old.stage;
     const delta=(advanced?old.goal:0)+(next?.n||0)-old.n;
     if(delta<=0)continue;
     const seed=old.code==='SW_091';
     score+=delta*(seed?(safe?1.24:.12):old.code==='SW_039'?.84:1.85);
     if(advanced)score+=next?4.2:8;
   }
   return score;
 }
 function pickBonus(r,p,q,c,danger){
   const k=c.code;
   if(k==='DRG_069')return q.armor>=6?9:-2;
   if(k==='GDB_145')return p.deck.length<=5?8:-2;
   if(k==='YOP_033'&&r.tags.has('seed'))return !danger&&p.hand.length<8?5:0;
   if(k==='DS1_178'&&r.tags.has('beast')&&p.hand.some(bigBeast))return 5;
   if(k==='RLK_051')return danger||p.corpses>=3?6:0;
   if(swept.has(k))return power(q)>=7||q.board.length>=3?5:-1;
   if(r.tags.has('rafaam')&&rafPart(k)&&!rafPlayed(p).has(k))return 6;
   if(r.tags.has('boar')&&k==='SW_075')return 6;
   if(r.tags.has('faith')&&p.quest?.code==='TLC_817'){
     const a=p.quest;
     if(c.spellSchool==='HOLY'&&a.holy<a.shadow||c.spellSchool==='SHADOW'&&a.shadow<a.holy)return 3;
   }
   if(danger&&(c.guard||c.lifesteal)&&c.cost<=p.maxMana+1)return 3;
   if(r.pay.has(k))return 3;
   if(r.keep.has(k)&&p.turns<=4)return 2;
   if(r.style===1&&(c.haste||c.cost<=2&&c.hp))return 1.5;
   return 0;
 }

 // Add only changes caused by this action. Search accumulates these terms
 // along a line; static health/board/hand values already live in value().
 function adjust(x,y,a,side,depth){
   const p=x.p[side],r=get(p);
   if(!r||y.phase==='over')return 0;
   const b=y.p[side],q=x.p[1-side],d=y.p[1-side],t=r.tags;
   const before=power(q),after=power(d);
   const danger=health(b)<=after+(d.weapon?.atk||0)+6;
   const hit=health(q)-health(d),gain=health(b)-health(p);
   let v=questDelta(p,b,!danger);
   if(r.style===1){
     v+=hit*(danger?.12:t.has('burn')?1.26:1.03);
     if(t.has('swarm')&&p.board.length<5)v+=.43*(b.board.length-p.board.length);
   }else if(r.style===2){
     v+=.55*(before-after)+.25*gain;
   }else if(r.style===3){
     // Keep the pieces already assembled while cycling towards missing ones.
     if(a.type==='play'||a.type==='skill'){
       const drawn=b.hand.length-p.hand.length+(a.type==='play'?1:0);
       if(drawn>0&&p.hand.length<=8)v+=Math.min(drawn,3)*.55;
       if(drawn<0&&!t.has('imp')&&!danger)v+=1.2*drawn;
     }
   }
   if(danger)v+=.7*(before-after)+Math.min(5,gain)*.85;
   if(t.has('seed')){
     if(danger&&gain<0)v+=gain*2;
     if(b.zTamsin)v+=hit*.95;
   }
   if(t.has('ramp'))v+=2.3*(b.maxMana-p.maxMana);
   if(t.has('armor'))v+=.26*(b.armor-p.armor);
   if(t.has('blood'))v+=.25*(b.maxHp-p.maxHp);
   if(t.has('token')&&owns(p,'END_004'))v+=.75*(b.deaths.length-p.deaths.length);
   if(t.has('draw')&&p.quest?.code==='SW_039'&&b.quest?.stage===p.quest.stage&&
      b.mana===0&&p.quest.n<2&&p.hand.length>5&&!danger)v-=1.7*(b.quest.n-p.quest.n);
   if(t.has('imbue'))v+=2.1*(b.imbues-p.imbues);
   if(t.has('signs'))v+=1.65*((b.zSigns||0)-(p.zSigns||0));
   if(t.has('eye'))v+=3.2*((b.xEye?.length||0)-(p.xEye?.length||0));
   if(t.has('rattle'))v+=1.2*((b.xRattlesBorn||0)-(p.xRattlesBorn||0));
   if(t.has('boar')&&b.deaths.length>p.deaths.length){
     for(let i=p.deaths.length;i<b.deaths.length;i++)if(card(b.deaths[i]).code==='SW_075')v+=5;
   }
   if(t.has('mill')&&q.deck.length>d.deck.length){
     const drawn=q.deck.length-d.deck.length;
     v+=Math.max(0,drawn-(d.hand.length-q.hand.length))*4;
     if(d.deck.length<7)v+=drawn*1.4;
   }
   if(a.type==='choose'){
     const ch=x.choice,c=card(ch.ids[a.index]);
     if(c&&ch.target==null&&!ch.unitPage&&!['buff','clue','rewind','bBook','bHand','bDeck'].includes(ch.mode))
       v+=pickBonus(r,p,q,c,danger);
     return v;
   }
   if(a.type==='prepare'&&card(p.hand[a.index]).code==='JAIL_718')return v+(danger?0:3);
   if(a.type==='attack'){
     if(t.has('attack')&&a.from===p.uid)v+=1;
     if(t.has('portal')&&a.from===p.uid&&p.weapon&&card(p.weapon.id)?.code==='TIME_020t1'&&
        a.target>=2&&!alive(entity(y,a.target)))v+=3;
     return v;
   }
   if(a.type!=='play')return v;
   const c=card(p.hand[a.index]),k=c.code;
   if(c.quest||k==='TLC_EVENT_400')v+=5;
   if(rewards.has(k))v+=16;
   if(p.turns<=4&&r.keep.has(k))v+=.9/(1+depth*.2);
   if(r.pay.has(k))v+=1.1;
   // The search mask replaces every unknown draw with the same token.
   // Value a singleton payoff, a tutor or an Eye in the remaining deck by
   // intent. Never reconstruct the shuffled pile or inspect hidden cards.
   if(t.has('highlander')&&k==='LOE_011'){
     const missing=p.maxHp-p.hp;
     if(missing<10&&!danger)v-=22;
     else if(gain<missing)v+=Math.min(28,missing*.96)+(danger?7:0);
   }
   if(t.has('highlander')&&k==='WW_0700'&&before===after)v+=before+2*q.board.length;
   if(t.has('eye')&&(k==='BE_014'||k==='BE_EVENT_106')&&!owns(p,'BE_013')&&!played(p,'BE_013'))v+=5;
   if(t.has('call')&&k==='LOOT_093'&&p.board.length<5&&p.deck.length>8)v+=8;
   if(t.has('big')&&k==='ICC_235'&&p.deck.length>=4)v+=4;
   if(t.has('illusion')&&k==='RLK_217'&&p.deck.length>=4)v+=3;
   if(t.has('thief')&&c.opponentCopy&&has(p,'REV_011'))v+=3;
   if(t.has('thief')&&k==='REV_246')v+=Math.min(5,p.hand.filter(id=>card(id).opponentCopy).length);
   if(t.has('seed')){
     if(k==='GDB_125'&&gain<=1)v-=4;
     if(k==='EDR_482'&&p.maxHp-p.hp<7)v-=5;
     if(k==='SCH_514'&&!p.deaths.length&&!p.zTamsin&&p.quest?.n<9)v-=5;
     if(k==='BOT_568'&&b.mana<2)v-=4;
     if(k==='TSC_908'&&p.hand.some(id=>rewards.has(card(id).code)||r.pay.has(card(id).code)))v-=18;
   }
   if(!danger){
     if(swept.has(k)&&q.board.length<2&&before<6)v-=8;
     if(k==='RLK_051'&&p.corpses<3)v-=6;
     if(k==='TSC_908'&&r.style===3&&p.hand.some(id=>r.pay.has(card(id).code)))v-=8;
     if(k==='BE_013'&&t.has('eye')&&(p.xEye?.length||0)<4&&p.deck.length>5)v-=8;
     if(k==='CATA_190h'&&(p.zSigns||0)<2)v-=5;
     if(k==='GIL_820'&&p.history.filter(id=>battlecry(card(id))).length<4)v-=19;
     if(k==='ETC_208'&&!p.deaths.some(bigBeast))v-=16;
     if(k==='BT_214'&&!p.hand.some(bigBeast))v-=20;
     if(k==='LOOT_412'&&!owns(p,'BE_009'))v-=11;
     if(k==='DRG_322'&&(!holding(p,a.index,'龙')||!(owns(p,'WW_427')||owns(p,'TOY_378'))))v-=14;
     if((k==='JAIL_718'||k==='VAC_507')&&!cheapCast(p,a.index))v-=12;
     if(k==='TOY_378'&&!played(p,'WW_427'))v-=7;
     if(k==='LEG_TTN_908'&&!p.board.some(u=>alive(u)&&u.ready))v-=5;
     if(k==='END_012'&&before===0)v-=4;
     if(k==='TLC_106'&&t.has('mill')&&!p.deaths.some(id=>card(id).code==='TSC_935'))v-=16;
     if(k==='EDR_259'&&!p.hand.some(id=>card(id).type==='spell'&&card(id).cost>=4))v-=17;
     if(k==='BE_561'&&p.armor<3&&p.mana>=5&&!p.used)v-=3;
     if(k==='BAR_544'&&p.imbues<2&&q.board.length<2)v-=7;
     if(k==='BE_227'&&!p.turnCards.some(id=>card(id).spellSchool==='SHADOW'))v-=3;
   }
   if(t.has('attrition')&&k==='RLK_706')v+=5;
   if(t.has('rainbow')&&(k==='JAIL_446'||k==='CATA_213'))v+=3;
   if(t.has('freeze')&&k==='EX1_295')v+=health(p)<=16?5:1.5;
   if(t.has('discover')&&c.mechanics?.includes('DISCOVER')&&p.quest)v+=1.2;
   if(t.has('shadow')&&is(p.weapon,'BE_227')&&c.spellSchool==='SHADOW')v+=2;
   if(t.has('ritual')&&(k==='BE_005'||k==='BE_726')&&p.hand.length<=7)v+=2;
   if(t.has('aura')&&k==='TIME_009'&&p.board.length>=2)v+=4;
   if(t.has('holy')&&c.spellSchool==='HOLY'&&gain>0)v+=.3*gain;
   if(t.has('nature')&&c.hp&&!p.turnCards.some(id=>card(id).hp)&&p.turns>=3)v+=1;
   if(t.has('miracle')&&k==='VAC_519')v+=3;
   if(t.has('rafaam')){
     if(k==='TIME_005'&&rafPlayed(p).size<9)v-=70;
     if(rafPart(k)&&!rafPlayed(p).has(k))v+=4;
   }
   if(t.has('shudder')&&battlecry(c)&&p.zHeart===x.turn)v+=3;
   if(t.has('auction')&&c.type==='spell'){
     if(has(p,'JAIL_718'))v+=2;
     else if(!danger&&owns(p,'JAIL_718')&&p.hand.length<=5&&c.cost===0)v-=2;
   }
   if(t.has('libram')){
     if(k==='BT_020'||k==='GDB_726')v+=2;
     if(c.type==='spell'&&has(p,'VAC_507'))v+=2;
   }
   if(t.has('giant')&&p.played&&c.mechanics?.includes('COMBO'))v+=1.4;
   if(t.has('aya')&&k==='JAIL_504')v+=p.hand.length<=8?4:-5;
   if(t.has('pirate')&&hasType(c,'海盗')&&has(p,'GVG_075'))v+=1.8;
   if(t.has('mech')&&hasType(c,'机械')&&has(p,'TSC_928'))v+=1.25;
   if(t.has('beast')&&hasType(c,'野兽')&&has(p,'DS1_178'))v+=1.8;
   if(t.has('egg')&&k.startsWith('DINO_410'))v+=2;
   if(t.has('dragon')&&holding(p,a.index,'龙')&&battlecry(c))v+=.85;
   if(t.has('elemental')&&hasType(c,'元素')&&!p.turnCards.some(id=>hasType(card(id),'元素')))v+=1;
   if(t.has('burn')&&c.type==='spell'&&hit>0)v+=1;
   if(t.has('ley')&&k==='MEND_505'&&p.hand.length<=8)v+=3;
   if(t.has('void')&&k==='JAIL_719'&&p.deck.length>=8)v+=3;
   if(t.has('forge')&&k==='ETC_417')v+=Math.min(p.deck.length,20)*.28;
   return v;
 }
 return {opening,priority,adjust,get};
})();
