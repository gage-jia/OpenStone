// Reign of the Black Empire. Store the two printed sources and the half that
// changed, never callbacks or a cache index. The same IDs work in AI searches,
// in an old save, and after copies, bounces, deaths and resurrections.
const assemblyBodies=library.filter(c=>c.group==='选牌'&&c.hp).sort((a,b)=>a.id-b.id);
const assemblyIndex=new Map(assemblyBodies.map((c,i)=>[c.id,i]));
// Append only. Slots 0..607 of the second field belong to 1.4/1.5. Slots
// 608..1019 store two choices per split card, 1020..1023 a Zombeast partner.
// Use only independent trigger/effect pairs from this season's local catalog.
// A battlecry requiring a specific target cannot be moved onto a deathrattle.
const assemblyCodes=`
CORE_GIL_531 BE_207 CORE_UNG_205 WW_044 CORE_KAR_069 BE_720 WW_331 CORE_UNG_912 VAC_412
CORE_EX1_193 RLK_503 TTN_860 TIME_613 CORE_ULD_191 CORE_SW_439 TIME_058 CORE_UNG_809 BE_228
CORE_DRG_024 CORE_DRG_107 CORE_YOD_026 YOG_524 RLK_958
CORE_ICC_407 WW_367 CORE_CFM_790 TTN_450 CORE_DMF_067 WW_344 RLK_511 END_029 WW_383
CORE_SCH_713 TIME_015 WORK_002 WORK_041 VAC_514 CORE_EX1_096 BE_572 TIME_601 WW_041
CORE_EX1_058 TTN_742 TIME_428 CORE_ICC_210 WORK_009 WW_408 CORE_CFM_753 WW_423 TTN_095
WW_391 DEEP_030 TIME_431 CORE_LOOT_413 WW_807 TTN_456 TIME_603 CORE_REV_308 CORE_TRL_240
DEEP_008 CORE_EX1_362 DEEP_023 WW_827 BE_993 VAC_461 WORK_011 TTN_833 BE_152 CORE_RLK_083
CORE_NEW1_020
VAC_327 WORK_018 CORE_EDR_001 TTN_859 CORE_DRG_403 RLK_708 BE_855 VAC_518 CORE_WON_141
CORE_BT_201 TIME_059 TIME_434 TTN_718 CORE_OG_149 END_021 DEEP_035 TIME_037 WW_394
WW_335 YOG_403 CORE_EX1_007 YOG_517 WW_043 CORE_WC_701 CORE_SW_072 TTN_861 VAC_402
TIME_427 WORK_023 CORE_ETC_111 VAC_406 TIME_017 TIME_057 YOG_506 YOG_510 VAC_919 VAC_341
BE_861 CORE_BT_416 WW_329 BE_900 TIME_100 CORE_ULD_280 TIME_040 CORE_UNG_084 WW_397
CORE_SW_066 CORE_EX1_005 TTN_475 TIME_429 TTN_503 RLK_223 WW_332 YOG_523 BE_859 BE_196
VAC_954 TIME_EVENT_300
WW_351 END_006 VAC_443 TTN_723 BE_151 VAC_423 YOG_515 WW_429 BE_749 TTN_856 WORK_019
CORE_CATA_002 CORE_BAR_310 TIME_032 BE_337 CATA_EVENT_000 VAC_506 BE_856 TTN_857 TIME_714
TIME_713 WORK_015 TIME_705 WORK_010 DEEP_005 CORE_RLK_657 DEEP_036 CORE_EX1_559
CORE_AV_337 CORE_BT_493 VAC_421 CORE_BOT_256 BE_143 TIME_872 CORE_UNG_848 TIME_052
END_034 CORE_SW_068 TTN_083 CORE_LOOT_368 CORE_ICC_214
`.trim().split(/\s+/);
const zombieExtras=['CORE_GIL_558','BE_193','TIME_053'].map(byCode);
const assemblySlots=new Map(assemblyCodes.map((code,i)=>[byCode(code).id,i]));
if(assemblyBodies.length>608||assemblyCodes.length>206||assemblySlots.size!==assemblyCodes.length||
   zombieExtras.length>4||extraKeys.length>13)throw Error('检查拼装编号空间');
const assemblyCuts=new Map();
function splitPart(c){
 const prior=assemblyCuts.get(c.id);if(prior)return prior;
 // Trigger boundaries are explicit. Never splice arbitrary text at a comma.
 const cut=/战吼，亡语：|战吼：|亡语：|在你的回合结束时，|每当本随从受到伤害时?，|在你施放一个法术后，|每当你施放一个法术，/.exec(c.text);
 if(!cut||!assemblyIndex.has(c.id)||c.payloadKind)throw Error('缺少可拼装规则 '+c.code);
 const pos=cut.index+cut[0].length;
 const top=c.text.slice(0,pos),bottom=c.text.slice(pos);
 const triggers=cut[0]==='战吼，亡语：'?['play','death']:cut[0]==='战吼：'?['play']:
   cut[0]==='亡语：'?['death']:cut[0].includes('回合结束')?['end']:cut[0].includes('受到伤害')?['hurt']:
   cut[0].startsWith('每当')?['beforeSpell']:['spell'];
 const ef=effects[c.id];
 if(!bottom||ef?.can||!triggers.every(k=>typeof ef?.[k]==='function'))throw Error('检查拼装组件 '+c.code);
 // Punctuation varies on printed cards (e.g. 嘲讽，战吼 and 嘲讽。战吼).
 // Offers must differ in rules, not just in their separators.
 const inputKey=top.replace(/[。，：]/g,'');
 const part=Object.freeze({...c,top,bottom,triggers,inputKey});
 assemblyCuts.set(c.id,part);
 return part
}
function packAssembly(base,donor,fee=0,atk=0,hp=0,flags=0,half){
 const i=assemblyIndex.get(base);
 let j=assemblyIndex.get(donor);
 if(half==='zombie')j=1020+zombieExtras.findIndex(x=>x.id===donor);
 else if(half)j=608+2*assemblySlots.get(donor)+(half==='bottom'?1:0);
 if(i==null||base===donor||!Number.isInteger(j)||j<0||j>=1024||
    half==='zombie'&&j<1020)throw Error('拼装材料无效');
 const f=fee>=256?32+Math.min(31,fee-256):fee>=128?32+Math.max(-16,fee-256):Math.min(15,fee);
 return -(i+1024*(j+1024*(f+64*(Math.min(atk,127)+128*(Math.min(hp,127)+128*flags)))));
}
function unpackAssembly(id){
 if(!Number.isSafeInteger(id))return;
 if(variantCache.has(id))return variantCache.get(id);
 const n=-id,i=n%1024,j=Math.floor(n/1024)%1024;
 const base=assemblyBodies[i],zombie=j>=1020;
 const donor=zombie?zombieExtras[j-1020]:j>=608?byCode(assemblyCodes[Math.floor((j-608)/2)]):assemblyBodies[j];
 if(!base||!donor||base===donor)return;
 const value=Math.floor(n/1048576),f=value%64;
 const fee=f>=16?f+224:f;
 const atk=Math.floor(value/64)%128,hp=Math.floor(value/8192)%128,flags=Math.floor(value/1048576);
 let made;
 if(j<608){
   const normal=card(base.id+8192*(fee+512*(atk+512*(hp+512*flags))));
   made={...normal,id,xDonor:donor.id,originalId:base.id,mechanics:donor.mechanics,text:donor.text,target:donor.target}
 }else{
   const half=zombie?'zombie':j%2?'bottom':'top';
   const natural=-(i+1024*j);
   // Re-read the trigger's innate keywords before applying the individual
   // copy's bonuses. Removed keywords must not come back on a later hand buff.
   if(!zombie&&!assemblySlots.has(base.id))return;
   const a=zombie?base:splitPart(half==='top'?donor:base),b=zombie?donor:splitPart(half==='bottom'?donor:base);
   const price=base.cost+(zombie?donor.cost:0),costSet=fee>=256,costDelta=costSet?0:fee>=128?fee-256:fee;
   const top=zombie?donor.text+(donor.text?'。':''):a.top,bottom=zombie?base.text:b.bottom;
   made={...base,id,modified:true,originalId:base.id,xDonor:donor.id,xHalf:half,xNatural:natural,generated:true,
     top,bottom,text:top+bottom,target:zombie?base.target:b.target,tradeable:!!a.tradeable,
     costDelta,costSet,cost:costSet?fee-256:Math.max(0,price+costDelta),
     atk:atk?atk-1:base.atk+(zombie?donor.atk:0),hp:hp?hp-1:base.hp+(zombie?donor.hp:0)};
   if(zombie){
     made.name='僵尸兽';made.tribes=['亡灵','野兽'];
   }
   const tags=[],mechanics=(a.mechanics||[]).filter(k=>k!=='DISCOVER');
   if((zombie?base:b).mechanics?.includes('DISCOVER'))mechanics.push('DISCOVER');
   for(let idx=0;idx<extraKeys.length;idx++){
     const key=extraKeys[idx];
     const innate=!!(a[key]||zombie&&donor[key]),bonus=!!(flags&(1<<idx));
     made[key]=innate||bonus;
     if(made[key]&&keywords[key]&&!mechanics.includes(keywords[key]))mechanics.push(keywords[key]);
     if(bonus&&!innate&&words[key])tags.push(words[key])
   }
   if(tags.length)made.text=tags.join('，')+'。'+made.text;
   if(made.spellGift)made.text+='法术迸发：使你手牌中的一张随从牌获得+3/+3和此法术迸发效果。';
   if(made.autoDiscount)made.text+='在你的回合开始时，法力值消耗减少（1）点。';
   made.mechanics=mechanics;made.desc=made.text;
   made.attack=made.atk;made.health=made.hp;
 }
 if(variantCache.size>=4096)variantCache.clear();
 variantCache.set(id,Object.freeze(made));return made
}
const assemblyActions=new Map();
function assembledEffects(c){
 if(!c)return;
 if(!c.xHalf)return effects[c.xDonor];
 if(c.xHalf==='zombie')return effects[c.originalId];
 if(assemblyActions.has(c.xNatural))return assemblyActions.get(c.xNatural);
 const top=splitPart(card(c.xHalf==='top'?c.xDonor:c.originalId));
 const bottom=splitPart(card(c.xHalf==='bottom'?c.xDonor:c.originalId));
 const action=bottom.triggers[0];
 // Rajh can borrow from another class. A Paladin may have no Shadow
 // spells in its own card pool; use the local Shadow pool in that case.
 const run=bottom.code==='END_029'?(s,p)=>{
   const dark=c=>c.type==='spell'&&c.spellSchool==='SHADOW';
   const local=pool(p,dark);
   give(s,p,pickOne(s,local.length?local:cards.filter(dark)))
 }:effects[bottom.id][action];
 const result={};
 // A deathrattle may now run on a living minion. Conversely a former
 // battlecry may run on death. Supply the actual assembled minion to both.
 for(const event of top.triggers){
   if(event==='play')result.play=(s,p,q,t,combo,u,index,price)=>action==='play'?
     run(s,p,q,t,combo,u,index,price):run(s,p,q,u);
   else result[event]=(s,p,q,u)=>action==='play'?run(s,p,q,null,false,u,-1,0):run(s,p,q,u);
 }
 if(assemblyActions.size>=1024)assemblyActions.clear();
 assemblyActions.set(c.xNatural,result);
 return result
}
function assembledRule(p,i){
 const c=card(p.hand[i]);return c?.xDonor?(c.xHalf?c:card(c.xDonor)):undefined
}
const assemblyBonus={
 BE_114:'法力值消耗减少（2）点',BE_740:'获得 +2/+3',BE_571:'手牌中的所有随从获得 +2/+2',
 BE_257:'每个己方回合结束时减 1 费',BE_553:'额外获取一张超负荷运转',BE_004:'变为被动英雄技能'
};
function assemblyPreview(s){
 const ch=s?.choice;
 if(ch?.castPick==='zombieBody'&&ch.zombieParts){
   return {zombie:true,body:card(ch.first),parts:ch.zombieParts.map(card),options:ch.ids.map(card),source:byCode(ch.cpRexxar?'ICC_828p':'TLC_EVENT_400'),
     bonus:ch.cpRexxar?'两只野兽的费用与属性相加':'两只野兽的费用与属性相加，费用再减 3 点',passive:false}
 }
 if(!ch?.xAssembly||!ch.xParts)return;
 return {body:splitPart(card(ch.body)),parts:ch.xParts.map(k=>splitPart(card(k))),options:ch.ids.map(card),
   source:byCode(ch.xAssembly),passive:ch.xAssembly==='BE_004',bonus:assemblyBonus[ch.xAssembly]||''}
}
function makeAssembly(body,side,half,patch){
 return modifyCard(packAssembly(body.id,side.id,0,0,0,0,half),patch)
}
{
 const assembly={
   BE_114:c=>true,BE_553:c=>hasType(c,'机械'),BE_740:c=>c.guard,BE_851:c=>hasType(c,'野兽'),
   BE_702:(c,p)=>!c.jobs.includes(p.job)&&!c.jobs.includes('中立'),BE_229:c=>c.triggers.includes('end'),
   BE_087:c=>true,BE_257:c=>c.jobs.includes('法师'),BE_044:c=>c.cost===4,BE_262:c=>c.cost===1,
   BE_571:c=>c.triggers.includes('death'),BE_004:c=>true,BE_045:c=>c.cost<=3
 };
 const solar=new Set(['BE_152','END_029','TIME_428','CORE_ICC_210','WW_391','DEEP_008','WW_827','YOG_517',
   'CORE_RLK_083','TIME_100','CORE_EX1_559','CORE_EX1_007','CORE_NEW1_020','TTN_856','CORE_ETC_111']);
 const world=new Map();
 function accepts(trigger,source){
   if(source.target&&!(trigger.triggers.length===1&&trigger.triggers[0]==='play'))return false;
   // Exclude infinite self-damage chains and impossible positional effects.
   if(trigger.triggers.includes('hurt')&&['CORE_NEW1_020','CORE_OG_149','CORE_UNG_848','WW_397'].includes(source.code))return false;
   if(trigger.triggers.includes('death')&&['CORE_EX1_058','WORK_011','BE_151'].includes(source.code))return false;
   return true
 }
 function combinations(k,p){
   const key=k+'-'+p.job;
   if(world.has(key))return world.get(key);
   const parts=assemblyCodes.map(code=>splitPart(byCode(code)));
   const pool=parts.filter(c=>k==='BE_004'?solar.has(c.code):c.jobs.includes(p.job)||c.jobs.includes('中立'));
   const bodies=(k==='BE_702'||k==='BE_257'?parts:pool).filter(c=>assembly[k](c,p));
   const list=[];
   for(const body of bodies){
     const options=pool.filter(c=>c.id!==body.id&&
       (k==='BE_004'||(k==='BE_045'?c.cost>=5:c.cost>=Math.min(8,body.cost)&&c.cost<=body.cost+2))&&
       c.inputKey!==body.inputKey&&c.bottom!==body.bottom&&accepts(body,c)&&accepts(c,body));
     if(options.some(a=>options.some(b=>a.inputKey!==b.inputKey&&a.bottom!==b.bottom)))list.push({body,options});
   }
   if(!list.length)throw Error('缺少可拼装候选 '+key);
   world.set(key,list);return list
 }
 for(const k of Object.keys(assembly))reg(k,{play(s,p,q,t,combo){
   if(k==='BE_702'&&!combo)return;
   if(k==='BE_087')for(let i=0;i<2;i++)summon(s,p,byCode('BE_087t'));
   const {body,options}=pickOne(s,combinations(k,p));
   const available=options.filter(a=>options.some(b=>a.inputKey!==b.inputKey&&a.bottom!==b.bottom));
   const left=pickOne(s,available);
   const right=pickOne(s,available.filter(x=>x.inputKey!==left.inputKey&&x.bottom!==left.bottom));
   const patch=k==='BE_114'?{cost:-2}:k==='BE_740'?{atk:2,hp:3}:k==='BE_571'?{atk:2,hp:2}:{};
   const ids=[left,right].flatMap(x=>['top','bottom'].map(half=>makeAssembly(body,x,half,patch)));
   discover(s,p,ids,{mode:'buff',xAssembly:k,body:body.id,xParts:[left.id,right.id],four:true,title:'拼装「'+body.name+'」'})
 }});
 reg('BE_004p',{flags:{heroSkill:{name:'阳炎耀光',cost:0,passive:true,text:'被动英雄技能。'}}});
 // Saves made while a pre-1.6 discovery was open still finish that choice.
 function oldParts(k,base){
   return cards.filter(c=>{
     if(c.id===base.id||!c.hp||!c.text||assembly[c.code]||xPowers[c.code])return false;
     const ef=effects[c.id];if(!ef)return false;
     if(k==='BE_004')return solar.has(c.code)&&!!ef.end;
     if(k==='BE_045'&&c.cost<5)return false;
     if(k==='BE_571')return !!ef.death;
     if(k==='BE_229')return !!ef.end;
     return !!(ef.death||ef.end||battlecry(c)&&ef.play&&!ef.can)
   })
 }
 hooks.choose.push((s,p,ch,c)=>{
   const k=ch.xAssembly;if(!k)return false;
   if(!ch.body){
     discover(s,p,oldParts(k,c),{mode:'buff',xAssembly:k,body:c.id,title:'拼装「'+c.name+'」· 选择效果'});return true
   }
   if(k==='BE_004'){
     p.xPassive=c.id;p.powerOverride=byCode('BE_004p').id;p.used=false;
     if(c.shield)p.shield=true;
     log(s,'skill',p.side,'阳炎耀光 · '+c.name,{id:p.powerOverride});return true
   }
   const old=k==='BE_114'?{cost:-2}:k==='BE_740'?{atk:2,hp:3}:{};
   const id=ch.xParts?c.id:modifyCard(ch.body,{...old,xDonor:c.id});
   const n=p.hand.length;
   if(give(s,p,id)&&k==='BE_257')followCard(s,p,n,{decay:true});
   if(k==='BE_553')give(s,p,byCode('BE_553t'));
   if(k==='BE_571'){
     for(let i=0;i<p.hand.length;i++)if((!ch.xParts||i!==n)&&card(p.hand[i]).hp)modifyHand(s,p,i,{atk:2,hp:2});
   }
   return true
 });
 hooks.end.push((s,p,q)=>{
   for(const tag of p.follow||[])if(tag.kind?.decay&&sameCard(p.hand[tag.slot],tag.id))modifyHand(s,p,tag.slot,{cost:-1});
   solarRule(p)?.end?.(s,p,q,p)
 });
}
function solarRule(p){return p.xPassive&&p.powerOverride===byCode('BE_004p').id?effects[p.xPassive]:undefined}
