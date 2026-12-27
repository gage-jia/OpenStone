/* Standalone arena rules. Numeric card ids follow the user's catalog in file order. */
(function(){
'use strict';
function* catalogueRows(){
 const packed=[/*CATALOG*/][0];
 if(!packed){for(const [k,v] of Object.entries(require('./catalog.json')))yield [k,{...v}];return}
 if(!Array.isArray(packed.rows)){yield* Object.entries(packed);return}
 for(const row of packed.rows){
   const fields=packed.keys[row[1]],src={};
   for(let i=0;i<fields.length;i++)src[fields[i]]=row[i+2];
   yield [row[0],src]
 }
}
const draftData=[/*DRAFTDATA*/][0] || (()=>{
 if(typeof require==='function'){
   for(const file of ['./draftdata.json','../draftdata.json','./work/draftdata.json']){
     try{return require(file)}catch{}
   }
 }
 throw Error('未载入竞技场选牌表');
})();
const teamHeads=new Set(draftData.heads),companions=new Set(draftData.extras);
const cards=[],library=[],catalog=Object.create(null),codes=Object.create(null);
let tourModest=[],tourHectic=[];
const effects=Object.create(new Proxy(Object.create(null),{get(_,id){
 if(typeof id==='string'&&+id<0)return isCollectionCopy(+id)?effects[originalId(+id)]:assembledEffects(card(+id));
 if(typeof id==='string'&&+id>=8192){
   const key=originalId(+id);
   if(key!==+id)return effects[key];
 }
}}));
const hooks={gain:[],shieldLost:[],start:[],end:[],summon:[],afterSummon:[],play:[],death:[],attack:[],beforeAttack:[],choose:[],cost:[],rattle:[],skill:[],weaponAttack:[],draw:[],discard:[],armor:[],reborn:[],awaken:[],shuffled:[],damage:[],afterChoice:[],step:[],corpses:[],darkGift:[]};
// The supplied printed faces sometimes predate the catalog's wording.
const tribes=['野兽','恶魔','龙','元素','机械','鱼人','纳迦','海盗','野猪人','图腾','亡灵','德莱尼','全部'];
const raceMap={BEAST:'野兽',DEMON:'恶魔',DRAGON:'龙',ELEMENTAL:'元素',MECHANICAL:'机械',MURLOC:'鱼人',NAGA:'纳迦',PIRATE:'海盗',QUILBOAR:'野猪人',TOTEM:'图腾',UNDEAD:'亡灵',DRAENEI:'德莱尼',ALL:'全部'};
const keywords={guard:'TAUNT',shield:'DIVINE_SHIELD',haste:'CHARGE',rush:'RUSH',stealth:'STEALTH',windfury:'WINDFURY',elusive:'ELUSIVE',lifesteal:'LIFESTEAL',poison:'POISONOUS',reborn:'REBORN'};
const words={guard:'嘲讽',shield:'圣盾',haste:'冲锋',rush:'突袭',stealth:'潜行',windfury:'风怒',elusive:'扰魔',lifesteal:'吸血',poison:'剧毒',reborn:'复生'};
const rules={
  嘲讽:'敌人必须先攻击具有嘲讽的随从。法术和战吼不受影响。',
  冲锋:'召唤的当回合即可攻击，包括攻击敌方英雄。',
  突袭:'召唤的当回合可攻击随从，不能攻击英雄。',
  圣盾:'抵挡下一次伤害。无法阻止消灭效果。',
  战吼:'从手牌中打出该随从时触发。没有目标时仍可打出。',
  连击:'你本回合已打出过其他牌时触发。攻击和英雄技能不计入。',
  亡语:'该随从死亡时触发。',
  回合结束:'在指定玩家的回合结束时触发。',
  潜行:'在攻击前，不能被敌人选为攻击或法术目标，嘲讽也暂不生效。',
  扰魔:'不能成为法术或英雄技能的目标。',
  吸血:'造成伤害时，为你的英雄恢复等量生命值。',
  剧毒:'消灭受到该随从伤害的随从。',
  风怒:'每回合可攻击两次。',
  超级风怒:'每回合最多攻击四次。突袭随从在登场回合仍然不能攻击英雄。',
  复生:'首次死亡后，重新召唤该随从，剩余1点生命值并失去复生。',
  冻结:'跳过下一次攻击机会。',
  护甲:'先于英雄的生命值承受伤害。',
  发现:'从随机提供的至多三张牌中选择一张。',
  法术迸发:'在你施放一个法术后触发一次。',
  微缩:'从手牌中打出后，获得一张法力值消耗为1、属性值为1/1的迷你版复制。',
  临时:'如果本回合没有打出，在回合结束时失去这张手牌。',
  休眠:'占用战场空位，唤醒前不能攻击、被选中或受到伤害。',
  延系:'如果在你的上个回合中使用过同随从类型或同法术派系的牌，则触发额外效果。',
  回溯:'看到随机效果后，可以选择保留当前结果，或重新结算一次。',
  法术伤害:'提高法术造成的伤害。随机分配的伤害只增加总量。',
  沉默:'移除该随从的特殊效果和强化，不改变它的随从类型。',
  巨型:'召唤时一同召唤附属物，直到场地已满。',
  超杀:'在你的回合中，造成超过目标剩余生命值的伤害时触发。',
  过载:'下回合可用的法力水晶减少指定数量。',
  灌注:'首次灌注替换本职业的英雄技能，后续灌注会增强该技能。灌注本身不消耗法力值。',
  地标:'占用一个战场位置。使用后失去1点耐久度，并在下个己方回合冷却。',
  星舰组件:'死亡时为你的星舰提供基础属性和效果。可支付5点法力值发射星舰。',
  可交易:'消耗1点法力值，抽一张牌，再将此牌随机插入你的牌库。',
  锻造:'消耗2点法力值，升级手中的这张牌。',
  黑暗之赐:'为发现的随从附加一项强化。每个候选项的强化都不同。',
  磁力:'放在友方机械紧邻的左侧与之合体。即使随从已满也可以合体。',
  回响:'打出后获得一张仅限本回合使用的临时复制。复制的法力值消耗不能低于1点。',
  残骸:'友方随从死亡时获得。部分卡牌可消耗残骸。',
  任务:'起手必有。使用后按牌面累计进度，达成条件时获得奖励。',
  奥秘:'在对方回合满足条件时触发。奥秘与任务合计最多5个。'
};
// The 11 powers are defined by the supplied per-class 英雄技能.txt files.
const skills={
 法师:{name:'火焰冲击',text:'造成1点伤害。',cost:2,target:'any'},
 猎人:{name:'稳固射击',text:'对敌方英雄造成2点伤害。',cost:2,target:null},
 战士:{name:'全副武装！',text:'获得2点护甲值。',cost:2,target:null},
 圣骑士:{name:'援军',text:'召唤一个1/1的白银之手新兵。',cost:2,target:'space'},
 潜行者:{name:'匕首精通',text:'装备一把1/2的匕首。',cost:2,target:null},
 萨满祭司:{name:'图腾召唤',text:'随机召唤一个基础图腾。',cost:2,target:'space'},
 德鲁伊:{name:'变形',text:'本回合获得+1攻击力。获得1点护甲值。',cost:2,target:null},
 术士:{name:'生命分流',text:'抽一张牌。对你的英雄造成2点伤害。',cost:2,target:null},
 牧师:{name:'次级治疗术',text:'恢复2点生命值。',cost:2,target:'any'},
 恶魔猎手:{name:'恶魔之爪',text:'本回合获得+1攻击力。',cost:1,target:null},
 死亡骑士:{name:'食尸鬼冲锋',text:'召唤一个1/1并具有冲锋的脆弱的食尸鬼。在你的回合结束时，它会死亡。',cost:2,target:'space'}
};
for(const [job,skill] of Object.entries(skills))skill.job=job;
const imbueJobs=['法师','猎人','萨满祭司','牧师','德鲁伊','圣骑士'];
function imbuedPower(job,n){
 const [name,text,target]={
   法师:['小精灵的祝福','召唤'+n+'个1/1的小精灵。造成'+n+'点伤害，随机分配到所有敌人身上。'],
   猎人:['巨狼的祝福','随机使手牌中的一张野兽牌获得+'+n+'攻击力，法力值消耗减少（'+n+'）点。'],
   德鲁伊:['魔像的祝福','召唤一个'+n+'/'+n+'的植物魔像。','space'],
   圣骑士:['巨龙的祝福','将两张翡翠传送门洗入牌库。抽到时随机召唤一条法力值消耗为（'+n+'）的龙。'],
   萨满祭司:['轻风的祝福','将一个友方随从随机变形成法力值消耗增加（'+n+'）点的随从。','ally'],
   牧师:['月亮的祝福','选择一张可用的牧师随从牌或法术牌，法力值消耗减少（'+n+'）点，但为临时牌。']
 }[job];
 return {job,name,text,cost:job==='圣骑士'?1:2,target:target||null,imbued:true};
}
function heroPower(p){
 const override=card(p.heroCard)?.heroSkill;
 if(override)return {job:p.job,hero:'custom',cost:2,target:null,...override};
 const code=card(p.heroCard)?.code;
 const preset={
   TOY_829:['跃动的南瓜','造成3点伤害。'+(p.foundHead?'发现一张亡灵牌。':''),'any'],
   SC_754:['双刃','使一个友方随从和你的英雄获得圣盾，在本回合中获得+1攻击力。','ally'],
   SC_400:['强化剂','召唤一个2/2并具有嘲讽的陆战队员。使你的人族随从获得+2攻击力。']
 }[code];
 // Restored matches can contain a hero from another catalogue version.
 if(!preset)return skills[p.job]||skills.法师;
 const [name,text,target]=preset;
 return {job:p.job,name,text,target:target||null,cost:2,hero:code};
}
function imbue(s,p){
 if(!imbueJobs.includes(p.job))return;
 if(!p.imbued)p.used=false;
 p.imbued=true;p.imbues=(p.imbues||0)+1;delete p.skillJob;delete p.powerOverride;
 const skill=skillFor(p);
 log(s,'imbue',p.side,label(p)+'灌注了「'+skill.name+'」共'+p.imbues+'次',{target:p.uid,value:p.imbues});
}
function skillFor(p){
 let base=p?.powerOverride?{job:p.job,cost:2,target:null,hero:'custom',...card(p.powerOverride)?.heroSkill}:p?.imbued?imbuedPower(p.job,p.imbues):p?.heroCard&&!p.skillJob?heroPower(p):skills[typeof p==='string'?p:p?.skillJob||p?.job]||skills.法师;
 if(p?.cpLoan&&p.cpLoan.cost!=null&&p.cpLoan.key===card(p.powerOverride)?.code)base={...base,cost:p.cpLoan.cost};
 else if(p?.cpCheapBase&&(!base.hero&&!base.imbued||/^HERO_\d+bp2$/.test(base.powerCode)))base={...base,cost:1};
 if(p?.cpImbue&&['END_000p','END_003p'].includes(base.powerCode)){
   base={...base,text:base.text.replace('（1）','（'+p.cpImbue+'）').replace('+1攻击力','+'+p.cpImbue+'攻击力')};
 }
 if(base.passive&&p.xPassive)return {...base,text:'被动。'+card(p.xPassive).text.replaceAll('本随从','你的英雄')};
 if(base.name==='坍缩之星')base.text=base.text.replace('2点',(p.starDamage||2)+'点');
 if(typeof p==='object'&&p&&(p.nextSkillFree||p.raza||p.board&&(has(p,'TOY_381')||p.hand?.length<=3&&has(p,'TIME_606'))))return {...base,cost:0};
 if(p?.xSkillTax)return {...base,cost:base.cost+p.xSkillTax};

 return base;
}
const styles=[
 {name:'均衡',text:'灵活使用随从和法术，争夺场面优势。'},
 {name:'快攻',text:'利用冲锋随从和伤害法术，猛攻敌方英雄。'},
 {name:'守备',text:'用嘲讽和治疗稳住场面，再召唤高攻随从。'},
 {name:'连击',text:'先打出法力值消耗较低的牌，触发连击。'}
];
// The low 13 bits select the (possibly golden) printed card. Higher bits
// describe this copy only. No saved hand depends on process-local state.
const byCode=code=>codes[code],extraKeys=[...Object.keys(keywords),'temporary','autoDiscount','spellGift'];
const adjacentActive=c=>c.code==='GDB_462'||c.code==='GDB_475'||c.code==='GDB_439';
const activationBit=c=>c.code==='BE_012'||c.code==='BE_EVENT_104'||c.code==='TSC_643'||c.code==='TOY_054'||c.code==='TOY_341'||c.code==='EDR_846'||c.id%8192%5000===2079||adjacentActive(c);
// Old Dark Gifts reserve 3001..4185 only when the 4-bit gift tag is nonzero.
// Empty slots hold distinct constructed prints. Retain the old golden offset
// below 3000 and use the existing gift foil bit for these extended prints.
const extendedFoil=2**39;
// Old saved assemblies only use body indices 0..607. Tag the unused high
// quarter for modified copies of new prints. All fields fit in 53 bits and
// survive JSON round trips, background workers and restoring an older game.
const isCollectionCopy=id=>id<0&&(-id)%1024>=768;
const extendedPrint=id=>id>=8192&&id%8192===0;
function collectionCopy(base,fee,atk,hp,gift,flags,fromRival=false){
 // New prints and stolen cards share a portable encoding. A provenance
 // bit follows just this copy into a shuffled deck or a future draw.
 // Independent print slots keep saved hand buffs and stolen cards portable.
 // Adventure foils share their base print, without borrowing the provenance bit.
 const slot=extendedPrint(base)?(base>=32768*8192?26384+(base/8192)%8192:base/8192):16384+printId(base)+(catalog[base]?.golden?5000:0);
 const cost=fee>=256?32+Math.min(31,fee-256):fee>=128?32+Math.max(-16,fee-256):Math.min(15,fee);
 const body=slot+(fromRival?32768:0)+65536*(cost+64*(Math.min(63,atk)+64*(Math.min(63,hp)+64*(gift+16*flags))));
 return -(768+body%256+1024*Math.floor(body/256));
}
const copyFields=id=>((-id)%256)+256*Math.floor(-id/1024);
const foilId=id=>extendedPrint(id)?id+8192*8192:id>3000&&id<5000?id+extendedFoil:id+5000;
const printId=id=>catalog[id]?.baseId??id;
// 8000..8191 are outside the original arena, including all golden tokens.
// A compact index there stores tagged cards beyond the original gift table.
const giftPrints=[],giftIndices=new Map();
const originalId=value=>{
 const id=typeof value==='object'?value?.id:value,low=id%8192;
 if(extendedPrint(id))return id;
 if(isCollectionCopy(id)){
   const slot=copyFields(id)%32768;
   if(slot>=26384)return (slot-26384+32768)*8192;
   return slot<16384?slot*8192:slot>=21384?foilId(slot-21384):slot-16384;
 }
 if(id<0)return assemblyBodies[(-id)%1024]?.id;
 if(low>=8000){
   const base=giftPrints[low-8000+192*(Math.floor(id/2**32)%8)];
   return Math.floor(id/extendedFoil)%2?foilId(base):base;
 }
 if(low>3000&&low<5000){
   const base=low<=4185&&Math.floor(id/2**35)%16?low-3000:low;
   return Math.floor(id/extendedFoil)%2?foilId(base):base;
 }
 return low;
};
const coreId=c=>{
 const id=typeof c==='object'?c?.id:c;
 if(id<0&&card(id)?.xNatural)return card(id).xNatural;
 const k=printId(originalId(c));return catalog[k]?.sourceId||k};
const sameCard=(a,b)=>a!=null&&b!=null&&coreId(a)===coreId(b);
// CORE and expansion reprints can have different print ids. Ignore cost,
// buffs, foil and ownership when testing copies of the same card.
function singletonDeck(ids,distinctBack){
 const seen=new Set();
 for(const id of ids){
   if(id===distinctBack)continue;
   const c=card(coreId(id))||card(id),key=c?.name||coreId(id);
   if(seen.has(key))return false;
   seen.add(key);
 }
 return true;
}
// The submitted main deck excludes sideboards and precedes Hogger, C'Thun,
// etc. startingCards is the already transformed pile used for other rules.
const singletonList=p=>singletonDeck(p.constructed?.main??p.startingCards??p.deck);
const singletonLibrary=p=>singletonDeck(p.deck,p.distinctBack);
const variantCache=new Map();
const sirenSchools=['ARCANE','FIRE','NATURE','HOLY','SHADOW','FEL','FROST'];
const sirenNames=['抽两张牌','对敌方英雄造成6点伤害','获得+2/+2和嘲讽','为你的英雄恢复6点生命值','随机消灭两个敌方随从','对所有敌方随从造成2点伤害','随机冻结三个敌方随从'];
const music=c=>sirenSchools.map((school,i)=>c.payload&(1<<i)?i:-1).filter(i=>i>=0);
const facePayload=c=>c.payloadKind==='dial'||c.payloadKind==='music';
function card(id){
 const extended=isCollectionCopy(id);
 if(id<0&&!extended)return unpackAssembly(+id);
 if(!extended&&!(id>=8192)||catalog[id])return catalog[id];
 id=Number(id);
 if(!Number.isSafeInteger(id))return;
 if(variantCache.has(id))return variantCache.get(id);
 const base=catalog[originalId(id)];if(!base)return;
 let bits=Math.floor(id/8192);
 let fee=bits%512;bits=Math.floor(bits/512);
 let atk=bits%512;bits=Math.floor(bits/512);
 let hp=bits%512;bits=Math.floor(bits/512);
 let gift=0;
 if(extended){
   let m=Math.floor(copyFields(id)/65536),f=m%64;
   fee=f>=16?f+224:f;
   m=Math.floor(m/64);atk=m%64;m=Math.floor(m/64);hp=m%64;
   m=Math.floor(m/64);gift=m%16;bits=Math.floor(m/16);
 }else if(id%8192>=8000){
   const slot=atk+512*hp;
   gift=Math.floor(slot/8192)%16;
   if(base.payloadKind){atk=slot%512;hp=Math.floor(slot/512)%2}
   else{atk=slot%32;hp=Math.floor(slot/32)%32}
 }else if(id%8192>3000&&id%8192<=4185){
   const slot=atk+512*hp;
   gift=Math.floor(slot/8192)%16;
   if(base.payloadKind&&base.id%8192>3000){atk=slot%512;hp=Math.floor(slot/512)%16}
   else{atk=slot%64;hp=Math.floor(slot/64)%128}
 }else if(id%8192>4185&&id%8192<5000)hp%=256;
 const costSet=fee>=256,costDelta=costSet?0:fee>=128?fee-256:fee;
 const c={...base,id,modified:true,originalId:base.id,costDelta,costSet,
   cost:costSet?fee-256:Math.max(0,base.cost+costDelta)};
 if(extended&&Math.floor(copyFields(id)/32768)%2)c.opponentCopy=true;
 if(base.payloadKind){
   c.payload=atk+hp*512;
   if(facePayload(base)){
     const tag=Math.floor(c.payload/1024);
     c.payload%=1024;
     if(tag%16)c.atk=tag%16-1;
     if(tag>=16)c.hp=Math.floor(tag/16);
     if(base.payloadKind==='dial')c.text='战吼：抽取法力值消耗为'+String(c.payload?c.payload-1:888).padStart(3,'0').split('').join('，')+'的牌各一张。（每回合随机拨号！）';
     else if(music(c).length>=2){
       c.mechanics=['BATTLECRY'];c.text='战吼：'+music(c).map(i=>sirenNames[i]+'。').join('');
     }
   }
   if(typeof classPayloadText==='function')classPayloadText(c);
   if(base.payloadKind==='spellBonus'&&c.payload)c.text='法术伤害+'+c.payload+'。'+c.text;
   if(base.payloadKind==='moon'){
     if(c.payload>=3){
       c.name=c.name.replace('新月','满月');
       c.text={EDR_460:'吸血。对一个随从造成6点伤害。',EDR_461:'随机召唤两个法力值消耗为（6）的随从。',FIR_918:'使一个随从获得+3/+3。获取一张新月辉光。'}[base.code];
       if(base.code==='EDR_460')c.lifesteal=true;
     }else if(c.payload)c.text=c.text.replace('施放3个法术','再施放'+(3-c.payload)+'个法术');
   }
   if(base.payloadKind==='bones')c.text='使一个随从获得+'+atk+'/+'+hp+'。';
   if(base.payloadKind==='student'&&c.payload){
     if(c.payload>=65536)c.payload=(c.payload-65536)*8192;
     const lesson=card(c.payload);
     if(lesson){
       c.text='战吼：施放「'+lesson.name+'」。'+lesson.text;
       c.target=lesson.target;
     }else c.payload=0;
   }
   if(base.payloadKind==='cheese')c.text='随机召唤三个法力值消耗为（'+(c.payload||1)+'）的随从。（每回合都会升级！）';
   if(base.payloadKind==='portal')c.text='抽到时施放。随机召唤一条法力值消耗为（'+(c.payload||1)+'）的龙。';
   if(base.payloadKind==='craft'&&c.payload){
     c.components=[card(Math.floor(c.payload/100)+2700),card(c.payload%100+2700)];
     c.text=c.components.map(x=>x.text).join('');
     c.target=c.components.find(x=>x.aim)?.aim||null;
   }
 }else{
   if(atk)c.atk=atk-1;
   if(hp)c[base.type==='weapon'?'durability':'hp']=hp-1;
 }
 const tags=[];
 for(const field of extraKeys){
   const key=field==='autoDiscount'&&activationBit(base)?'handActive':field;
   if(bits%2){c[key]=true;if(words[key]&&!base[key])tags.push(words[key])}
   bits=Math.floor(bits/2);
 }
 if(c.temporary)tags.unshift('临时');
 if(tags.length)c.text=tags.join('，')+'。'+c.text;
 if(c.spellGift)c.text+='法术迸发：使你手牌中的一张随从牌获得+3/+3和此法术迸发效果。';
 if(c.autoDiscount)c.text+='在你的回合开始时，法力值消耗减少（1）点。';
 if(gift===11||gift===12){
   c[gift===11?'payHpTurn':'payHp']=true;
   c.text=(gift===11?'本回合':'')+'消耗生命值而非法力值。'+c.text;
 }else if(gift===14||gift===15){c.firePower=gift-13;c.text='火焰法术伤害+'+c.firePower+'。'+c.text}
 else if(gift===13)c.generated=true;
 else if(gift){c.darkGift=gift;c.giftText=gifts[gift-1][0];c.text='黑暗之赐：'+c.giftText+'。'+c.text}
 if(variantCache.size>=4096)variantCache.clear();
 variantCache.set(id,Object.freeze(c));return c;
}
function modifyCard(value,patch={}){
 const c=typeof value==='number'?card(value):value;
 if(!c)return null;
 if(typeof patch==='function')patch=patch(c)||{};
 const base=card(c.xNatural||originalId(c)),limit=(n,min,max)=>Math.max(min,Math.min(max,Math.trunc(n)));
 const fixed=patch.setCost!=null||(!patch.resetCost&&c.costSet);
 const delta=(patch.resetCost?0:c.costDelta||0)+(patch.cost||0);
 const fee=fixed?256+limit((patch.setCost??c.cost)+(patch.cost||0),0,255):(256+limit(delta,-128,127))%256;
 const weapon=base.type==='weapon',key=weapon?'durability':'hp';
 const a=limit((patch.setAtk??c.atk)+(patch.atk||0),0,510);
 const h=limit((patch.setHp??c[key]??0)+(patch.hp||0),1,510);
 let payload=patch.payload??c.payload??0;
 // Historical spells from the full collection have sparse 8192-aligned
 // IDs. Store their index in the student's 18-bit lesson field.
 if(base.payloadKind==='student'&&extendedPrint(payload))payload=65536+payload/8192;
 payload=limit(payload,0,262143);
 if(facePayload(base))payload+=1024*((a!==base.atk?Math.min(a+1,15):0)+(h!==base.hp?16*Math.min(h,15):0));
 const atk=base.payloadKind?payload%512:(base.hp||weapon)&&a!==base.atk?a+1:0;
 const hp=base.payloadKind?Math.floor(payload/512):(base.hp||weapon)&&h!==base[key]?h+1:0;
 let flags=0;
 for(let i=0;i<extraKeys.length;i++){
   const k=extraKeys[i]==='autoDiscount'&&activationBit(base)?'handActive':extraKeys[i];
   if(!base[k]&&(patch[k]??c[k]))flags+=2**i;
 }
 const fire=patch.firePower??c.firePower;
 const gift=(patch.payHpTurn??c.payHpTurn)?11:(patch.payHp??c.payHp)?12:(patch.darkGift??c.darkGift)||(fire?13+Math.min(2,fire):(patch.generated??c.generated)?13:0);
 const donor=patch.xDonor||c.xDonor;
 if(donor)return packAssembly(originalId(c),donor,fee,atk,hp,flags,c.xHalf);
 const fromRival=patch.opponentCopy??c.opponentCopy;
 if(extendedPrint(base.id)||fromRival||gift&&printId(base.id)>1185&&!giftIndices.has(printId(base.id))&&!base.payloadKind){
   const print=patch.foil&&!base.golden?foilId(base.id):base.id;
   return fromRival||fee||atk||hp||gift||flags?collectionCopy(print,fee,atk,hp,gift,flags,fromRival):print;
 }
 const plain=printId(base.id);
 if(gift&&plain<=1185){
   const slot=Math.min(atk,63)+64*Math.min(hp,127)+8192*(gift+(base.golden?16:0));
   return 3000+plain+8192*(fee+512*(slot+262144*flags));
 }
 if(gift&&giftIndices.has(plain)){
   const position=giftIndices.get(plain);
   const values=base.payloadKind?Math.min(payload,1023):Math.min(atk,31)+32*Math.min(hp,31);
   const slot=values+1024*Math.floor(position/192)+8192*(gift+(base.golden?16:0));
   return 8000+position%192+8192*(fee+512*(slot+262144*flags));
 }
 if(plain>3000&&plain<=4185){
   const slot=base.payloadKind?Math.min(payload,8191):Math.min(atk,63)+64*Math.min(hp,127);
   return base.id+8192*(fee+512*(slot+262144*flags));
 }
 if(plain>4185&&plain<5000)return base.id+8192*(fee+512*(atk+512*(Math.min(hp,255)+512*flags)));
 return base.id+8192*(fee+512*(atk+512*(hp+512*flags)));
}
// A generated or copied card can use an indirect (including negative)
// ID. Re-encode the enchantments on the next printed face.
function changeSpellFace(c,id){
 const next=card(c.golden?foilId(id):id);
 const patch={generated:c.generated,opponentCopy:c.opponentCopy,firePower:c.firePower,darkGift:c.darkGift,payHp:c.payHp,payHpTurn:c.payHpTurn};
 if(c.costSet)patch.setCost=c.cost;else patch.cost=c.costDelta||0;
 for(const key of extraKeys)if(c[key])patch[key]=true;
 return modifyCard(next,patch)
}
const gifts=[
 ['+3攻击力，吸血',{atk:3,lifesteal:true},c=>!c.lifesteal],
 ['+4生命值，嘲讽',{hp:4,guard:true},c=>!c.guard],
 ['+2/+2，扰魔',{atk:2,hp:2,elusive:true},c=>!c.elusive],
 ['冲锋',{haste:true},c=>c.atk>0&&!c.haste],
 ['圣盾，风怒',{shield:true,windfury:true},c=>!c.shield&&!c.windfury],
 ['复生时保留附加效果并恢复全部生命值',{reborn:true},c=>!c.reborn],
 ['法力值消耗减少（2）点，-2攻击力',{cost:-2,atk:-2},c=>c.atk>=3],
 ['战吼触发两次',{},c=>c.mechanics?.includes('BATTLECRY')],
 ['使用时召唤一个2/2的复制',{}],
 ['+4/+5，置于你的牌库顶',{atk:4,hp:5}]
];
function darkGift(s,c,used=[]){
 if(typeof c==='number')c=card(c);
 if(!c?.hp)return c?.id;
 const plain=printId(originalId(c));
 if(plain>1185&&!giftIndices.has(plain))return c.id;
 const ids=gifts.map((g,i)=>i+1).filter(i=>!used.includes(i)&&(!gifts[i-1][2]||gifts[i-1][2](c)));
 if(!ids.length)return c.id;
 const which=pickOne(s,ids);used.push(which);
 return modifyCard(c,{...gifts[which-1][1],darkGift:which});
}
function darkDiscover(s,p,options,extra={}){
 const used=[],ids=shuffle([...new Set(options.filter(Boolean).map(c=>typeof c==='number'?c:c.id))],s).slice(0,3);
 discover(s,p,ids.map(id=>darkGift(s,id,used)),{title:'发现具有黑暗之赐的随从',...extra});
}
function modifyHand(s,p,index,patch){
 const prev=p.hand[index];if(prev==null)return null;
 const id=modifyCard(prev,patch);p.hand[index]=id;
 return id;
}
// A presentation may span an entire rule action. Track the original slot
// (or the particular draw event), even for two identical copies. Nothing
// is stored in the state, saved, or attached to a simulation.
const handOrigins=new WeakMap();
function traceHand(p){
 const hand=p.hand,slots=hand.map((_,i)=>i);
 handOrigins.set(hand,slots);
 return ()=>hand===p.hand?slots:null
}
function moveHandOrigin(p,from,to){
 const slots=handOrigins.get(p.hand);
 if(slots)slots.splice(to,0,...slots.splice(from,1))
}
function takeFromHand(p,i){
 handOrigins.get(p.hand)?.splice(i,1);
 if(p.follow)p.follow=p.follow.filter(x=>x.slot!==i).map(x=>x.slot>i?{...x,slot:x.slot-1}:x);
 if(p.tide)p.tide=p.tide.slice(0,i).concat(p.tide.slice(i+1));
 return p.hand.splice(i,1)[0];
}
// Preserve the positions of cards that remember a label or a lesson.
function insertMini(s,p,c,index){
 if(!give(s,p,c.golden?foilId(c.miniId):c.miniId))return;
 if(index>=p.hand.length-1)return;
 moveHandOrigin(p,p.hand.length-1,index);
 p.hand.splice(index,0,p.hand.pop());
 if(p.follow)p.follow=p.follow.map(x=>x.slot>=index?{...x,slot:x.slot+1}:x);
 if(p.tide)p.tide=[...p.tide.slice(0,index),null,...p.tide.slice(index)];
}
function followCard(s,p,slot,kind){
 const id=p.hand[slot];if(id==null)return null;
 const n=s.track=(s.track||0)+1;
 p.follow=[...(p.follow||[]),{n,slot,id,kind}];return n;
}
// Only public destruction is revealed. Stealing, copying and moving a
// hidden card between zones must not expose it to the other player.
function publicLoss(s,p,id,loss='摧毁',zone='牌库'){
 if(id==null)return;
 const c=card(id);
 if(c)log(s,'burn',p.side,label(p)+zone+'中的「'+c.name+'」被'+loss,{id,loss,zone});
 return id;
}
function discardAt(s,p,i){
 if(!Number.isInteger(i)||i<0||i>=p.hand.length)return null;
 const id=takeFromHand(p,i),c=card(id);
 log(s,'discard',p.side,label(p)+'弃掉「'+c.name+'」',{id});
 for(const fn of hooks.discard)fn(s,p,s.p[1-p.side],c);
 return c;
}
for(const [code,src] of catalogueRows()){
  const id=src.number||library.length+1, type={POWER:'power',MINION:'unit',SPELL:'spell',HERO:'hero',LOCATION:'location',WEAPON:'weapon'}[src.type];
  const c=Object.assign(src,{id,code,rawType:src.type,rawRarity:src.rarity,rarity:({FREE:0,COMMON:0,RARE:1,EPIC:2,LEGENDARY:3})[src.rarity]||0,
    type,art:0,name:src.name,cost:src.cost||0,atk:src.attack||0,hp:type==='unit'?src.health||0:0,
    text:src.group?src.desc:src.displayText||(src.desc||'').split('@')[0].split('0抉择：')[0].replace('{0}','1/1').replace(/（(?:获得|恢复|召唤)0(?:点|个)）$/,''),
    tribes:(src.races||(src.race?[src.race]:[])).map(t=>raceMap[t]).filter(Boolean),jobs:src.jobs||[],target:null,playable:false});
  for(const [key,tag] of Object.entries(keywords))c[key]=(src.mechanics||[]).includes(tag);
  c.spellPower=Number(c.text.match(/^(?:(?:预备|突袭|嘲讽|圣盾)[。，])?法术伤害\+(\d+)/)?.[1]||0);
  // Older merged catalogues wrote a placeholder 1 over the location's
  // durability, but retained its actual printed charge count in health.
  if(type==='location')c.durability=src.health||src.durability;
  if(type==='weapon')c.durability=src.durability||src.health||0;
  c.draft=src.constructedOnly||src.generatedOnly?src.group:teamHeads.has(code)?'传说主牌':companions.has(code)?'仅组合附带':'常规选牌';
  c.runes=draftData.runes[code]||[0,0,0];
  // A few core reprints still look up rune names (e.g. Necrotic Mortician).
  if(c.runes.some(Boolean))c.runeCost={blood:c.runes[0],frost:c.runes[1],unholy:c.runes[2]};
  if(src.mechanics?.includes('TRADEABLE'))c.tradeable=true;
  if(src.mechanics?.includes('FORGE'))c.forgeable=true;
  if(src.mechanics?.includes('STARSHIP_PIECE'))c.piece=true;
  if(src.mechanics?.includes('QUEST'))c.quest=true;
  if(src.mechanics?.includes('MAGNETIC'))c.magnetic=true;
  if(src.mechanics?.includes('SECRET'))c.secret=true;
  // The 34.0 repeatable spells do not have Echo's one-mana floor.
  if(code==='GDB_457'||code==='GDB_123')c.repeatable=true;
  else if(src.mechanics?.includes('ECHO'))c.echo=true;
  if(/^SC_4\d\d$/.test(code))c.terran=true;
  if(/^SC_7\d\d$/.test(code))c.protoss=true;
  catalog[id]=codes[code]=c;if(!src.legacy&&!src.adventureOnly)library.push(c);
}
for(const c of library.filter(c=>c.formats&&c.id>1185).sort((a,b)=>a.id-b.id)){
 giftIndices.set(c.id,giftPrints.length);giftPrints.push(c.id);
}
if(giftPrints.length>8*192)throw Error('黑暗之赐编号空间不足');
function reg(code,ef={}){
 const c=byCode(code); if(!c)throw Error('卡面目录中没有 '+code);
 if(!c.playable&&!c.adventureOnly)cards.push(c);
 c.playable=true;Object.assign(c,ef.flags||{});c.target=ef.target||null;effects[c.id]=ef;return c;
}
function token(id,name,atk,hp,tribes=[],flags={},cost=1,ef={}){
 if(catalog[id])throw Error('重复衍生牌编号 '+id);
 const c={id,code:'',art:0,name,cost,atk,hp,rarity:0,type:hp?'unit':'spell',tribes,jobs:['中立'],target:ef.target||null,
   text:Object.keys(words).filter(k=>flags[k]).map(k=>words[k]).join('，'),...flags,playable:true};
 catalog[id]=c;effects[id]=ef;return c;
}
// These two legacy tokens can still be present in an older saved game.
token(2000,'幼蟹',1,1,['野兽']);token(2001,'寄居蟹',1,2,['野兽']);
token(2050,'脆弱的食尸鬼',1,1,['亡灵'],{haste:true,text:'冲锋。在你的回合结束时死亡。'},1,{end:(s,p,q,u)=>destroy(s,u)});
token(2051,'灼热图腾',1,1,['图腾']);
token(2052,'石爪图腾',0,2,['图腾'],{guard:true});
token(2053,'空气之怒图腾',0,2,['图腾'],{spellPower:1,text:'法术伤害+1'});
token(2054,'治疗图腾',0,2,['图腾'],{text:'在你的回合结束时，为所有友方随从恢复1点生命值。'},1,
 {end:(s,p)=>crew(p).forEach(v=>heal(s,v,1))});
token(2700,'植物魔像',1,1,[],{},1);
token(2701,'小精灵',1,1,[],{},0);
token(2702,'狂热者',3,4,[],{haste:true,protoss:true},3);
token(2703,'陆战队员',2,2,[],{guard:true,terran:true},2);
token(2704,'星舰',1,1,[],{text:'具有所装入的全部星舰组件的属性值和效果。'},0);
token(2705,'无头骑士的头',0,0,[],{text:'抽到时施放。你的英雄技能还会发现一张亡灵牌。'},2,{
 castOnDraw:(s,p)=>{if(card(p.heroCard)?.code==='TOY_829')p.foundHead=true}
});
token(2706,'翡翠传送门',0,0,[],{payloadKind:'portal',text:'抽到时施放。随机召唤一条龙。'},1,{
 castOnDraw:(s,p,q,c)=>summon(s,p,pickOne(s,cards.filter(x=>x.hp&&x.cost===(c.payload||1)&&hasType(x,'龙'))))
});
token(2707,'紧急修复',0,0,[],{text:'获得等同于星舰生命值的护甲值，触发两次。'},0);
token(2708,'攻击队形',0,0,[],{text:'造成等同于星舰攻击力的伤害，随机分配到所有敌人身上。'},0);
token(2709,'乘务转运',0,0,[],{text:'获取所有星舰组件的复制，将其法力值消耗变为（1）点。'},0);
function rng(s){
 if(!s)return Math.random();
 s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;
}
function shuffle(a,s){
 for(let i=a.length-1;i>0;i--){const j=Math.floor(rng(s)*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a;
}
const pickOne=(s,a)=>a.length?a[Math.floor(rng(s)*a.length)]:null;
const pool=(p,fn=()=>true)=>(p.constructed?constructedPool(p.constructed.mode):cards).filter(c=>!c.generatedOnly&&jobMatch(c,p.job)&&fn(c));
const present=u=>!!u&&u.hp>0&&!u.dead;
const alive=u=>present(u)&&!u.dormant&&!u.location&&!u.building;
const crew=p=>p.board.filter(alive);
const boardLimit=7;
const openSlots=p=>Math.max(0,boardLimit-p.board.filter(present).length);
const hasGuard=p=>p.board.some(u=>u.guard&&!u.stealth&&!u.immune&&!u.immuneUntilStart&&alive(u));
const hasType=(c,...types)=>!!c&&c.tribes.some(t=>t==='全部'||types.includes(t));
const belongs=(u,...types)=>!!u&&hasType(card(u.id),...types);
const hasOther=(p,except,...types)=>p.board.some(u=>u!==except&&alive(u)&&belongs(u,...types));
const label=p=>p.side===0?'我方':'敌方';
const nameOf=u=>u.uid<2?label(u)+'英雄':label(u)+card(u.id).name;
const entity=(s,uid)=>uid===0||uid===1?s.p[uid]:s.p[0].board.find(u=>u.uid===uid)||s.p[1].board.find(u=>u.uid===uid);
const matchesCode=(c,k)=>!!c&&(c.code===k||c.code==='CORE_'+k);
const is=(u,code)=>!!u&&!u.silenced&&(!u.xHalf||u.xHalf==='zombie')&&matchesCode(card(u.xHalf?u.id:u.xDonor||u.id),code);
const attackCount=u=>u.xFinalAttack?2:is(u,'WW_382')?4:u.windfury||u.weapon?.windfury?2:1;
const battlecry=c=>!!(c.mechanics?.includes('BATTLECRY')||c.text?.includes('战吼：'));
const noEffects={};
const passive=u=>u.silenced?noEffects:u.ship?shipEffects(u):effects[u.id]||noEffects;
const hasRattle=u=>!!(passive(u).death||u.bookRattles?.length||u.xSame||u.xNinth||u.xSerpent||u.dinos||u.chameleons?.length||u.saddle||u.magnets?.length||u.drawDeath||u.plants||u.vines||u.bThread||u.bPlesio||u.aSpirit||u.bSpread?.length||u.jarCount||u.aDormantCopies||u.aMask||u.hat||u.wisdom||u.aInheritance||u.aOuroboros);
const holds=(p,pred)=>p.hand.some(id=>pred(card(id)));
const enemies=q=>[q,...crew(q)].filter(alive);
const has=(p,code)=>p.board.some(u=>alive(u)&&is(u,code));
// Only a rule explicitly asking for another format or historical cards can
// leave the active pool. Resolve after the entire catalogue is registered.
const generationPools=new Map();
function formatCards(mode){
 if(!generationPools.has(mode)){
   const names=new Set(),prints=constructedPool(mode).filter(c=>{
     if(!c.playable||c.golden||c.generatedOnly||c.quest||c.type==='power'||names.has(c.name))return false;
     names.add(c.name);return true
   });
   generationPools.set(mode,prints)
 }
 return generationPools.get(mode)
}
function generatedCards(p,pred){
 const list=p.constructed?formatCards(p.constructed.mode):cards;
 return list.filter(c=>!c.generatedOnly&&!c.quest&&pred(c))
}
// A reprint still legal in Standard is not a card from the past, even
// when its original print has a Wild-only code.
let olderCards;
function pastCards(pred,job){
 if(!olderCards){
   const active=new Set(constructedPool('标准').map(c=>c.name));
   olderCards=formatCards('狂野').filter(c=>!active.has(c.name));
 }
 return olderCards.filter(c=>(!job||jobMatch(c,job))&&pred(c))
}
// The latest expansion in the bundled catalogue. Both client set codes
// occur in imported prints. Do not replace missing cards with other sets.
const latestExpansion=c=>c.set==='BLACK_EMPIRE'||c.set==='BE'||c.printSet==='黑暗帝国的统治';
function isStarting(p,c){
 if(typeof c==='number')c=card(c);
 return !!c&&!c.generated&&!c.darkGift&&!c.payHp&&!c.payHpTurn&&(p.startingCards||[]).some(id=>sameCard(id,c)||card(id).code&&card(id).code===c.code);
}
function sharesKind(a,b){
 if(!a||!b)return false;
 if(a.type==='spell')return !!a.spellSchool&&b.type==='spell'&&a.spellSchool===b.spellSchool;
 if(!a.hp||!b.hp||!a.tribes.length||!b.tribes.length)return false;
 return a.tribes.includes('全部')||hasType(b,...a.tribes);
}
const kindred=(p,c)=>!!c&&!!p.previousCards?.some(id=>sharesKind(typeof c==='number'?card(c):c,card(id)));
function kindredTimes(p,c){
 if(!kindred(p,c))return 0;
 const extra=p.moreKindred;p.moreKindred=false;return extra?2:1;
}
const hibernation={EDR_469:-1,EDR_979:2,TIME_046:3,TIME_063:5,TLC_253:-1,TOY_866:-1};
function sleepUnit(u,n){
 if(!u||!n)return;
 u.dormant=true;u.ready=false;
 if(n>0)u.wakeTurns=n;
 if(is(u,'TOY_866'))u.wakeDeaths=7;
}
function awaken(s,u){
 if(!u.dormant||!present(u))return;
 delete u.dormant;delete u.wakeTurns;delete u.wakeDeaths;
 u.fresh=true;u.attacks=0;u.ready=!!(u.haste||u.rush);
 log(s,'awaken',u.side,nameOf(u)+'已唤醒',{target:u.uid,id:u.id});
 for(const fn of hooks.awaken)fn(s,s.p[u.side],s.p[1-u.side],u);
}
function spellDamage(p,spell){
 let raw=(p.nextSpellPower||0)+(p.tempPower||0)+(p.advSpell||0),mult=1;
 if(spell?.payloadKind==='spellBonus')raw+=spell.payload||0;
 for(const u of p.board)if(alive(u)){
   raw+=u.spellPower||0;
   if(spell?.spellSchool==='FIRE')raw+=u.firePower||0;
   if(u.doublePower)mult*=2;
 }
 return raw*mult;
}
function sd(p,n){return n+(p.castingPower??spellDamage(p))}
// A play and its own results share a number. Deferred discoveries keep
// the number across saves. No hand contents or simulation state are copied.
const resolvingPlay=new WeakMap();
function withPlay(s,ref,fn){
 if(!ref)return fn();
 const prior=resolvingPlay.get(s),start=s.pending.length,before=s.choice;
 resolvingPlay.set(s,{ref,source:s.source});
 try{return fn()}finally{
   if(s.choice&&s.choice!==before)s.choice.playRef??=ref;
   for(let i=start;i<s.pending.length;i++)s.pending[i].playRef??=ref;
   if(prior)resolvingPlay.set(s,prior);else resolvingPlay.delete(s);
 }
}
function log(s,type,side,text,extra,product=false){
 if(['burn','remove','discard'].includes(type))s.lostCards=(s.lostCards||0)+1;
 if(s.sim)return;
 const event={type,side,text,...extra};
 // Attach only a public source, never an unrevealed secret or a private
 // draw. A delayed board trigger can occur several turns after its play.
 if((event.loss||type==='discard')&&s.source?.id){
   const src=s.source,id=src.playedId??src.id;
   if(src.side!=null&&((src.uid>=2&&s.p[src.side].board.some(u=>u.uid===src.uid&&u.id===src.id))||
      s.events.some(e=>e.side===src.side&&e.id===id&&(e.type==='play'||e.type==='reveal')))){
     event.lossSource=id;event.lossSide=src.side;
     if(src.uid>=2)event.lossActor=src.uid;
   }
 }
 // Presentation can look up an already visible actor from its board uid.
 // Keep buff metadata separate from damage, card production and targeting.
 if(type==='buff'&&s.source?.uid>=2)event.effectUid=s.source.uid;
 if((type==='draw'||type==='gain')&&!event.cast){
   const h=s.p[side].hand,slots=handOrigins.get(h);
   if(slots&&h.length)slots[h.length-1]=event
 }
 if(!side&&event.id){
   const owner=resolvingPlay.get(s);
   if(owner&&owner.source===s.source){
     const newSecret=type==='secret'&&!sameCard(event.id,s.source?.id);
     if(product||newSecret||['gain','draw','play','top'].includes(type))event.producedBy=owner.ref;
   }
   if(type==='play'||type==='reveal')event.playRef=s.playSeq=(s.playSeq||0)+1;
 }
 s.events.push(event);
 return event.playRef;
}
const locations=p=>p.board.filter(u=>u.location&&present(u));
const building=p=>p.board.find(u=>u.building&&present(u))||null;
const launchCost=p=>Math.max(0,5-(p.launchDiscount||0));
function insertAtAnchor(s,p,u){
 const slot=s.spawnBefore==null?-1:p.board.findIndex(v=>v.uid===s.spawnBefore);
 if(slot<0)p.board.push(u);else p.board.splice(slot,0,u);
}
function restoreLocations(s){
 // Migrate only untouched 1/1 locations from the faulty arena import.
 // A spent 1/3, a transformed minion and the permanent rift are legitimate.
 for(const p of s?.p||[])for(const u of p.board||[]){
   if(!u.location||u.hp!==1||u.maxHp!==1||u.bSandAtk!=null)continue;
   const c=card(u.id);
   if(c?.type==='location'&&!c.constructedOnly&&c.health>1)u.hp=u.maxHp=c.durability;
 }
}
const roomForLocationEffect=(p,u)=>openSlots(p)>0||u?.location&&u.hp===1;
function placeLocation(s,p,c,copy=null){
 if(typeof c==='number')c=card(c);
 if(!c||c.type!=='location'||!openSlots(p))return null;
 // A board copy inherits remaining charges, cooldown, stage, enchantments
 // and any stored spell. New summons always start on the printed value.
 const u=copy?JSON.parse(JSON.stringify(copy)):{
   id:c.payloadKind?c.id:originalId(c),location:true,atk:0,hp:c.durability,maxHp:c.durability,cooldown:0
 };
 u.uid=s.next++;u.side=p.side;
 insertAtAnchor(s,p,u);
 log(s,'summon',p.side,label(p)+'放置了「'+c.name+'」',{id:u.id,target:u.uid});
 return u;
}
function openLocation(s,u){
 if(u?.location&&present(u)&&u.cooldown){
   u.cooldown=0;
   log(s,'location',u.side,nameOf(u)+'重新开启',{id:u.id,target:u.uid});
 }
}
function spendLocation(s,p,u){
 if(!u?.location||!present(u))return;
 u.hp--;
 log(s,'location',p.side,nameOf(u)+'剩余'+u.hp+'点耐久度',{id:u.id,target:u.uid,value:u.hp});
}
const parts=(u,code)=>!u||u.silenced?0:is(u,code)?1:u.ship?u.parts.filter(id=>card(id).code===code).length:0;
function shipEffects(u){
 const all={};
 for(const id of u.parts){
   const ef=effects[id];
   if(!ef)continue;
   for(const name of ['death','beforeSpell','spell','burst','hurt','start','end','afterAttack']){
     const next=ef[name],prior=all[name];
     if(next)all[name]=prior?(...args)=>{prior(...args);next(...args)}:next;
   }
 }
 return all;
}
function assemble(s,p,c){
 let u=building(p);
 if(!u){
   if(!openSlots(p))return;
   u={id:2704,uid:s.next++,side:p.side,building:true,atk:0,hp:0,maxHp:0,parts:[]};
   insertAtAnchor(s,p,u);
 }
 u.atk+=c.atk;u.hp+=c.hp;u.maxHp+=c.hp;
 u.parts=[...u.parts,c.id];
 log(s,'build',p.side,label(p)+'将「'+c.name+'」装入星舰',{target:u.uid,id:c.id});
}
function launch(s,p,kit=null){
 const pending=kit?null:building(p);
 const items=kit||pending?.parts;
 if(!items?.length||!pending&&!openSlots(p))return null;
 let u=pending;
 if(u){delete u.building;p.launchDiscount=0}
 else{
  u={id:2704,uid:s.next++,side:p.side,parts:items.slice(),atk:0,hp:0};
  for(const id of items){const c=card(id);u.atk+=c.atk;u.hp+=c.hp}
  u.maxHp=u.hp;insertAtAnchor(s,p,u);
 }
 u.ship=true;u.fresh=true;u.attacks=0;
 for(const id of items){
   const c=card(id);
   for(const key of Object.keys(keywords))if(c[key])u[key]=true;
   if(c.terran)u.terran=true;
 }
 u.ready=!!(u.haste||u.rush);
 p.launched=[...(p.launched||[]),items.slice()];
 const origin=s.source;
 s.source=sourceOf(u);
 log(s,'launch',p.side,label(p)+'发射了一艘'+u.atk+'/'+u.hp+'的星舰',{id:u.id,target:u.uid});
 for(const fn of hooks.summon)fn(s,p,s.p[1-p.side],u);
 for(const id of items)effects[id]?.launch?.(s,p,s.p[1-p.side],u);
 afterSummon(s,u);
 s.source=origin;
 return u;
}
// Auras and innate properties apply immediately. After-summon triggers
// wait until the battlecry and any choices it created have completed.
function afterSummon(s,u){
 if(!alive(u))return;
 const p=s.p[u.side],q=s.p[1-u.side];
 if(!p.board.includes(u))return;
 if(belongs(u,'海盗'))for(const v of crew(p))if(v!==u&&is(v,'TOY_518'))buff(s,u,1,0);
 for(const fn of hooks.afterSummon)fn(s,p,q,u);
}
// Explicit provenance only. The same card may be played, copied, recruited
// or resurrected in a single resolution. Only a successful summon gets a cue.
function summonFrom(s,p,origin,c){
 return summon(s,p,c,null,false,null,origin)
}
function summon(s,p,c,dormantTurns=null,played=false,rebornFrom=null,origin=null){
 if(typeof c==='number')c=card(c);
 if(!c||!c.hp||!openSlots(p))return null;
 if(p.roaming&&!played&&([2979,2980,2981].includes(c.id)||/^NEW1_03[234]$/.test(c.code))){
   c=pickOne(s,constructedPool(p.constructed?.mode||'狂野').filter(x=>x.hp&&x.cost===3+p.roaming&&hasType(x,'野兽')))||c;
 }
 const u={uid:s.next++,side:p.side,id:originalId(c),atk:c.atk,hp:c.hp,maxHp:c.hp,ready:!!(c.haste||c.rush),fresh:true,attacks:0};
 if(c.xDonor){u.xDonor=c.xDonor;u.xHalf=c.xHalf;u.id=c.xNatural||packAssembly(originalId(c),c.xDonor)}
 if(c.spellGift)u.spellGift=true;
 if(c.generated||c.darkGift)u.generated=true;
 if(c.darkGift)u.darkGift=c.darkGift;
 for(const key of Object.keys(keywords))u[key]=!!c[key];
 if(c.freezeHit)u.freezeHit=true;
 if(c.spellPower)u.spellPower=c.spellPower;
 if(c.firePower)u.firePower=c.firePower;
 if(c.doublePower)u.doublePower=true;
 if(c.code==='VAC_328')u.frozen=true;
 if(c.code==='VAC_958'&&c.sourceId)Object.assign(u,s.memories?.[c.sourceId+'-'+originalId(c)%5000]);
 // Summon effects must see the new body's initial health and spent Reborn.
 // Any damage, buffs or fresh Reborn granted by those effects then persist.
 if(rebornFrom){
   if(rebornFrom.darkGift===6){
     const uid=u.uid;
     Object.assign(u,rebornFrom,{uid,hp:rebornFrom.maxHp,dead:false,fresh:true,attacks:0,ready:!!(rebornFrom.rush||rebornFrom.haste)});
   }else u.hp=1;
   u.reborn=false;
   if(is(u,'TLC_101')&&u.hp<u.maxHp){u.enraged=true;u.atk+=3}
 }
 insertAtAnchor(s,p,u);
 if(is(u,'TOY_000')||is(u,'TLC_605'))syncTar(s,u);
 log(s,'summon',p.side,nameOf(u)+'登场',{id:u.id,target:u.uid,...(origin?{origin}:{}),...(rebornFrom?{rebornOf:rebornFrom.uid}:{})},!played&&!rebornFrom);
 sleepUnit(u,dormantTurns??hibernation[c.code]);
 if(u.dormant)return u;
 for(const fn of hooks.summon)fn(s,p,s.p[1-p.side],u);
 if(!played)afterSummon(s,u);
 if(is(u,'TID_711')){
  const anchor=s.spawnBefore;
  for(let i=0;i<6&&openSlots(p);i++){s.spawnBefore=i%2?anchor:u.uid;summon(s,p,card(2045))}
  s.spawnBefore=anchor;
 }
 return u;
}
function destroy(s,t){if(t&&t.uid>=2&&!t.dormant&&!t.location&&!t.building){t.dead=true;t.hp=Math.min(t.hp,0)}}
function gainCorpses(s,p,n=1){
 n*=2**crew(p).filter(u=>is(u,'CORE_EDR_003')).length;
 p.corpses+=n;for(const fn of hooks.corpses)fn(s,p,n);
}
function shuffled(s,p,n=1){if(n>0)for(const fn of hooks.shuffled)fn(s,p,n)}
// Capture the inserted range before shuffling. Concealed cards generate
// a single count only, without per-id groups, source or card names.
function deckArrival(s,p,n=1,placement='top',from='effect',product=false){
 if(s.sim||!s.events||n<=0)return;
 const zone=from==='choice'||from==='hidden'?'effect':from;
 const action=placement==='shuffle'?'洗入牌库':placement==='top'?'置于牌库顶':'置于牌库底';
 if(from==='hidden'||p.side&&(from==='hand'||from==='choice')){
   log(s,'deckIn',p.side,n+'张卡牌'+action,{id:0,value:n,placement,from:zone});
   return;
 }
 const at=placement==='bottom'?0:p.deck.length-n,source=s.source;
 for(let i=at;i<at+n;){
   const id=p.deck[i],c=card(id);
   let end=i+1;
   while(end<at+n&&p.deck[end]===id)end++;
   if(c){
     const extra={id,value:end-i,placement,from:zone};
     if(source&&!card(source.id)?.secret){
       extra.source=source.id||0;
       if(source.uid!=null)extra.actor=source.uid;
     }
     log(s,'deckIn',p.side,'「'+c.name+'」×'+extra.value+' '+action,extra,product);
   }
   i=end;
 }
}
// Preserve the rule's existing trigger count independently of animation
// counts. Some rules count an entire batch as one shuffle.
function shuffleDeck(s,p,n=1,from='effect',triggers=n){
 deckArrival(s,p,n,'shuffle',from);
 shuffle(p.deck,s);
 shuffled(s,p,triggers);
}
// Relative lengths survive playFree's nested event-list concatenation.
// The replacement draw belongs to the next event, never this cast.
function resolveDeckCast(s,p,c,cast){
 const start=s.sim?0:s.events.length,signal=start&&s.events[start-1];
 cast(s,p,s.p[1-p.side],c);
 if(signal)signal.effectCount=s.events.length-start;
}
function armor(s,p,n){
 if(!p||n<=0)return;
 p.armor=(p.armor||0)+n;log(s,'armor',p.side,nameOf(p)+'获得'+n+'点护甲值',{target:p.uid,value:n});
 for(const fn of hooks.armor)fn(s,p,s.p[1-p.side],n);
}
function freeze(s,t){
 if(!alive(t))return;
 t.frozen=true;
 log(s,'freeze',t.side,nameOf(t)+'被冻结',{target:t.uid});
}
function bonus(s,u,key=null){
 if(!alive(u))return;
 const tag=key||pickOne(s,['guard','shield','rush','windfury','lifesteal','poison','stealth','elusive','reborn'].filter(k=>!u[k]));
 if(!tag)return;
 u[tag]=true;
 if(tag==='rush'&&!u.attacks||tag==='windfury'&&u.attacks===1)u.ready=true;
 log(s,'buff',u.side,nameOf(u)+'获得'+words[tag],{target:u.uid,value:0});return tag;
}
function vine(s,p){
 const t=pickOne(s,crew(p));if(!t)return;
 bonus(s,t);t.vines=(t.vines||0)+1;
}
// Capture the attacker's properties before the other half of a simultaneous hit
// can transform or remove it. Store only values that survive a JSON round trip.
const sourceOf=u=>({side:u.side,uid:u.uid,id:u.id,silenced:u.silenced,poison:u.poison,lifesteal:u.lifesteal,freezeHit:u.freezeHit});
function damage(s,u,n,source=null){
 if(!alive(u)||!(n>0))return 0;
 if(u.immune||u.immuneUntilStart)return 0;
 if(u.uid<2&&is(u.weapon,'CORE_BT_781')){spendWeapon(s,u);return 0}
 if(u.uid>=2&&has(s.p[u.side],'TTN_858'))n=Math.min(n,2);
 const cause=!source?s.source:source.uid==null&&s.source?{...s.source,...source}:source;
 if(s.adventure){n=adventureDamage(s,u,n,cause);if(!(n>0))return 0}
 const face=card(cause?.id),actor=s.p[cause?.side];
 if(face?.type==='spell'&&is(actor?.weapon,'TIME_890t'))n*=2;
 if(u.uid<2&&s.tripling!=null&&s.tripling!==u.side&&cause?.side===s.tripling&&cause?.uid===s.triplingUnit)return 0;
 if(is(u,'FIR_959')&&face?.spellSchool==='FIRE')return 0;
 if(face?.spellSchool==='NATURE'&&cause.side===u.side){
   if(is(u,'TIME_214')){buff(s,u,2,1);return 0}
   if(is(u,'TIME_217')){summon(s,actor,pickOne(s,cards.filter(x=>x.hp&&x.cost===5)));return 0}
 }
 if(u.shield){
   if(has(s.p[u.side],'EDR_258')&&(u.shieldHits||0)<2){
      u.shieldHits=(u.shieldHits||0)+1;
      log(s,'shield',u.side,nameOf(u)+'的圣盾还可抵挡'+(3-u.shieldHits)+'次伤害',{value:3-u.shieldHits,target:u.uid,from:cause?.uid??cause?.side,id:cause?.id});
   }else{
      u.shield=false;delete u.shieldHits;for(const fn of hooks.shieldLost)fn(s,s.p[u.side],s.p[1-u.side],u);
      log(s,'shield',u.side,nameOf(u)+'失去圣盾',{value:0,target:u.uid,from:cause?.uid??cause?.side,id:cause?.id});
   }
   return 0;
 }
 if(actor&&face?.hp){
   if(hasType(face,'元素'))for(const v of crew(actor))if(is(v,'TLC_228'))n++;
   if(hasType(face,'野兽'))for(const v of crew(actor))if(is(v,'EDR_480'))n*=2;
 }
 if(is(cause,'VAC_936')&&u.uid>=2)n*=8;
 if(u.uid>=2){
   if(s.tarSplash)n*=2**s.tarSplash;
   if(u.hp===u.maxHp)for(const v of s.p[1-u.side].board)if(alive(v)&&is(v,'GDB_472'))n*=2;
 }
 if(u.uid<2&&is(u.weapon,'AV_146'))n=Math.ceil(n/2);
 if(is(u,'YOP_035')||is(u,'VAC_527'))n=1;
 if(is(u,'TIME_060'))n*=2;
 if(u.hallucination)n*=2;
 const blocked=Math.min(n,u.armor||0);
 if(u.uid<2&&n-blocked>=u.hp&&reveal(s,u,'EX1_295')){
    u.immune=u.tempImmune=true;return 0;
 }
 if(blocked)u.armor-=blocked;
 u.hp-=n-blocked;
 for(const fn of hooks.damage)fn(s,u,n,cause);
 log(s,'damage',u.side,nameOf(u)+'受到'+n+'点伤害',{target:u.uid,value:n,from:cause?.uid??cause?.side,id:cause?.id,lifeAfter:u.hp,armorAfter:u.armor||0,maxLife:u.maxHp,...(cause?.fatigueLevel?{fatigueLevel:cause.fatigueLevel}:{})});
 if(u.uid<2){
   u.hurt+=n;u.hits++;if(n>blocked)u.hpChangeTurn=s.turn;
   if(s.active===u.side)u.selfTurnHits=(u.selfTurnHits||0)+1;
   if(alive(u)&&s.p.some(p=>has(p,'GDB_144'))){
     u.immune=u.tempImmune=true;
     log(s,'buff',u.side,nameOf(u)+'在本回合中获得免疫',{target:u.uid,value:0});
   }
 }
 if(u.hp===0&&u.uid>=2&&s.active===cause?.side&&!cause.silenced&&
    (is(cause,'TOY_312')||(card(cause.id)?.baseId||cause.id)===2072))draw(s,s.p[cause.side]);
 if(cause?.freezeHit)freeze(s,u);
 if(cause?.poison&&u.uid>=2)destroy(s,u);
 if(cause?.lifesteal||face?.type==='spell'&&cause.side===s.source?.side&&s.source?.lifesteal)heal(s,s.p[cause.side],n,cause);
 if(u.uid<2)solarRule(u)?.hurt?.(s,u,s.p[1-u.side],u,n,cause);
 else passive(u).hurt?.(s,s.p[u.side],s.p[1-u.side],u,n,cause);
 if(u.fragile&&alive(u))destroy(s,u);
 if(is(cause,'TRL_542')&&s.active===cause.side&&u.hp<0){
   const p=s.p[cause.side],i=pickOne(s,p.hand.map((id,i)=>hasType(card(id),'野兽')?i:-1).filter(i=>i>=0));
   if(i!=null&&openSlots(p))summonFrom(s,p,'hand',card(takeFromHand(p,i)));
 }
 if(alive(u)){
  if(is(u,'TIME_050')){const at=u.atk;u.atk=u.hp;u.maxHp=u.hp=at}
  if(is(u,'TLC_101')&&!u.enraged){u.enraged=true;u.atk+=3}
  if(is(u,'TIME_055'))transform(s,u,pickOne(s,cards.filter(c=>c.hp&&c.cost===7)));
  if(is(u,'GDB_321'))bonus(s,u);
 }
 return n;
}
function heal(s,u,n,source=s.source){
 if(!alive(u)||u.noHeal||!(n>0))return 0;
 const healer=s.p[source?.side];
 if(healer?.xConvertHeal){delete healer.xConvertHeal;return damage(s,u,n,source)}
 if(card(source?.id)?.type==='spell'&&is(healer?.weapon,'TIME_890t'))n*=2;
 const value=Math.min(u.maxHp-u.hp,n);
 if(value>0){(healer||s.p[u.side]).tutorHealTurn=s.turn;s.p[u.side].xCure=s.turn;if(u.uid<2)u.xHealed=s.turn}
 if(n>value&&is(u,'WW_381'))for(const v of crew(s.p[1-u.side]))damage(s,v,2,u);
 if(value>0){
   u.hp+=value;
   if(healer?.quest?.code==='ULD_724')collectionHealQuest(s,healer,value);
   if(u.uid<2)u.hpChangeTurn=s.turn;
   if(u.enraged&&u.hp===u.maxHp){u.enraged=false;u.atk=Math.max(0,u.atk-3)}
   log(s,'heal',u.side,nameOf(u)+'恢复'+value+'点生命值',{value,target:u.uid,lifeAfter:u.hp,armorAfter:u.armor||0,maxLife:u.maxHp,...(source?.uid>=2?{effectUid:source.uid}:{})});
 }
 if(u.uid>=2&&n>value)for(const p of s.p)for(const v of crew(p))if(v!==u&&is(v,'GDB_441'))buff(s,u,0,n-value);
 if(value>0&&source?.side===1-u.side)for(const v of crew(s.p[source.side]))if(is(v,'TLC_821'))strike(s,v,u);
 return value;
}
function gainedAttack(s,u,n){
 if(n<=0||!is(u,'VAC_920'))return;
 const p=s.p[u.side],fees=p.hand.map((_,i)=>cost(s,p,i)),max=Math.max(...fees);
 const i=pickOne(s,fees.map((v,i)=>v===max?i:-1).filter(i=>i>=0));
 if(i!=null)modifyHand(s,p,i,{cost:-1});
}
function buff(s,u,atk=0,hp=0){
 if(!alive(u))return;
 if(u.uid<2){tempAttack(s,u,atk);return}
 if(atk<0)atk=Math.max(-u.atk,atk);
 if(!atk&&!hp)return;
 u.atk+=atk;u.hp+=hp;u.maxHp+=hp;
 gainedAttack(s,u,atk);
 log(s,'buff',u.side,nameOf(u)+(atk<0||hp<0?'属性降低':'获得'+(atk&&hp?'+'+atk+'/+'+hp:atk?'+'+atk+'攻击力':'+'+hp+'生命值')),{target:u.uid,value:atk,hp});
}
function tempAttack(s,t,n){
 if(!alive(t))return;
 n=Math.max(-t.atk,n);t.atk+=n;t.tempAtk=(t.tempAtk||0)+n;
 gainedAttack(s,t,n);
 if(t.uid<2&&s.active===t.side&&!t.attacks)t.ready=true;
 log(s,'buff',t.side,nameOf(t)+'本回合攻击力'+(n>=0?'+':'')+n,{target:t.uid,value:n});
}
function bubble(s,u){
 if(!alive(u)||u.shield)return;
 u.shield=true;log(s,'shield',u.side,nameOf(u)+'获得圣盾',{value:1,target:u.uid});
}
function guard(s,u){
 if(!alive(u)||u.guard)return;
 u.guard=true;log(s,'buff',u.side,nameOf(u)+'获得嘲讽',{target:u.uid,value:0});
}
function give(s,p,c,original=false,returnedUid=null){
 if(p.zCoin&&(c===2016||c?.id===2016||c?.code==='GAME_005'||typeof c==='number'&&card(c)?.code==='GAME_005'))c=p.zCoin;
 if(typeof c==='number')c=card(c);
 if(!c)return false;
 if(!original&&isStarting(p,c))c=card(modifyCard(c,{generated:true}));
 if(c.darkGift&&!original)for(const fn of hooks.darkGift)c=fn(s,p,c)||c;
 if(c.darkGift===10){
   p.deck.push(c.id);
   deckArrival(s,p,1,'top','choice',true);
   return false;
 }
 if(p.hand.length>=10){log(s,'burn',p.side,label(p)+'手牌已满，失去「'+c.name+'」',{id:c.id});return false}
 p.hand.push(c.id);expGain(s,p,c);
 const gain=p.side?{}:{id:c.id};
 if(returnedUid!=null)gain.returnedUid=returnedUid;
 log(s,'gain',p.side,p.side?'敌方获得一张牌':'获得「'+c.name+'」',gain);return true;
}
function take(s,p,id){
 const c=card(id);if(!c)return;
 p.drawn++;p.drawTurn++;
 const burned=p.hand.length>=10;
 const innate=effects[id]?.castOnDraw;
 const chosen=p.castOnPick?.indexOf(id)??-1;
 const granted=!innate&&c.type==='spell'&&(chosen>=0||p.moonSpells>0);
 if(burned)log(s,'burn',p.side,label(p)+'手牌已满，失去「'+c.name+'」',{id});
 else{
   p.hand.push(id);
   const cast=innate||granted;
   const visible=cast&&!(p.side&&c.secret);
   log(s,'draw',p.side,p.side?'敌方抽了一张牌':'抽到「'+c.name+'」',
     visible?{id,cast:true}:cast?{cast:true}:p.side?{}:{id});
 }
 if((innate||granted)&&!burned){
   const origin=s.source;
   s.source={id,uid:p.uid,side:p.side};
   p.hand.pop();
   if(granted){
     // An enchanted draw consumes the grant once, even when the spell
     // has no legal target. Natural draw effects resolve independently.
     if(chosen>=0)p.castOnPick.splice(chosen,1);
     else p.moonSpells--;
     resolveDeckCast(s,p,c,()=>{
       const first=s.sim?0:s.events.length;
       if(!playFree(s,p,c)||s.sim)return;
       // Only this automatic play shares the reveal. Nested spells still
       // get their own public entry. Opposing secrets have no public id.
       const play=s.events[first];
       if(play?.autoCast&&play.id===c.id)play.fromDeck=true;
     })
   }else resolveDeckCast(s,p,c,innate);
   s.source=origin;
   draw(s,p);
   if(p.xReturnPlagues?.length){
     const ids=p.xReturnPlagues.slice(0,Math.max(0,60-p.deck.length));delete p.xReturnPlagues;
     if(ids.length){p.deck.push(...ids);shuffleDeck(s,p,ids.length)}
   }
 }else if(!burned){
   const i=p.hand.length-1;expGain(s,p,c);
   for(const fn of hooks.draw)fn(s,p,s.p[1-p.side],c,i);
 }
 // Cards burned by a full hand never enter it or trigger a fresh draw.
 if(!burned)for(const v of crew(p))if(is(v,'VAC_441')&&rng(s)<.5)draw(s,p);
 return c;
}
// Fatigue can come from an empty draw or an explicit card effect. Name
// each tick before prevention, then pair it only with the hit it caused.
function resolveFatigue(s,p,empty=false){
 const value=++p.fatigue;
 log(s,'fatigue',p.side,label(p)+'英雄疲劳（'+value+'）',{target:p.uid,value,empty});
 damage(s,p,value,{uid:p.uid,side:p.side,fatigue:true,fatigueLevel:value});
 return value
}
function draw(s,p,n=1,patch){
 if(p.advNoDeck)return;
 for(let i=0;i<n&&alive(p);i++){
   if(p.portal!=null)fillPortal(s,p);
   if(!p.deck.length){
     resolveFatigue(s,p,true);continue;
   }
   // Patch only this draw, before logging it. Cards generated by draw triggers
   // or a second, independent draw do not inherit the Wand's one-mana cost.
   const id=p.deck.pop();
   take(s,p,patch?modifyCard(id,patch):id);
 }
}
function fillPortal(s,p){
 if(p.portal==null)return;
 p.deck=p.deck.filter(id=>hasType(card(id),'恶魔')&&card(id).code!=='GDB_145').slice(-30);
 if(p.deck.length===30)return;
 const demons=cards.filter(c=>c.hp&&hasType(c,'恶魔')&&c.code!=='GDB_145');
 if(!demons.length)return;
 while(p.deck.length<30)p.deck.unshift(modifyCard(pickOne(s,demons),{atk:p.portal,hp:p.portal}));
}
function drawWhere(s,p,pred,patch){
 const ids=p.deck.filter(id=>pred(card(id)));const id=pickOne(s,ids);
 if(id==null)return null;
 p.deck.splice(p.deck.lastIndexOf(id),1);return take(s,p,patch?modifyCard(id,patch):id);
}
const drawModified=(s,p,pred,patch)=>drawWhere(s,p,pred,patch);
function giftSpellburst(s,p){
 const list=p.hand.map((id,i)=>{
   const c=card(id);return c.hp&&!c.spellGift&&c.code!=='GDB_143'?i:-1;
 }).filter(i=>i>=0);
 const target=pickOne(s,list);if(target!=null)modifyHand(s,p,target,{spellGift:true,atk:3,hp:3});
}
// Board decisions store entity IDs, never board positions or card identity.
// Two copies of a minion remain distinct, and heroes use their real IDs 0/1.
// Older saves keep every original UID for unitPage, but bAim and shots used
// to keep only one page. Rebuild their legal targets from the paused battle.
function choiceTargets(s,ch){
 if(!ch)return null;
 const p=s.p[ch.side],q=s.p[1-ch.side];
 if(ch.xAim)return expTargets(s,p,card(ch.xAim).code,entity(s,ch.actor))||[];
 if(ch.shots)return crew(q).filter(v=>validTarget(p,v,false));
 if(ch.mode==='bAim')return [...crew(p),...crew(q)].filter(v=>validTarget(p,v,true)&&(ch.bite||v.hp<v.maxHp));
 const ids=ch.unitPage||ch.aims;
 if(!ids)return null;
 return ids.map(uid=>entity(s,uid)).filter(v=>ch.castTarget||ch.dance!=null?validTarget(p,v,true):alive(v))
}
function boardTargets(s){
 return choiceTargets(s,s.choice)?.map(v=>v.uid)||[]
}
function targetChoice(p,units,extra){
 const ids=units.map(v=>v.uid<2?2686+(v.side===p.side?0:1):modifyCard(v.id,{setAtk:v.atk,setHp:v.hp}));
 const uids=units.map(v=>v.uid);
 const choice={side:p.side,mode:'buff',...extra,ids,unitPage:uids,unitIndex:0};
 if(extra.aims||extra.shots||extra.mode==='bAim')choice.aims=uids;
 return choice
}
// These are physical zones, not a fixed Discover pool. Recompute when
// each queued decision opens (including old saved double battlecries).
const isDredge=ch=>ch.z==='dredge'||ch.aDredge||ch.xChoice==='bottom';
const bandLeft=p=>(p.constructed?.side?.ETC_080||[]).filter(id=>!p.bandPicked?.includes(id));
function currentChoice(s,ch){
 if(ch.tPick==='band'||isDredge(ch)){
   const p=s.p[ch.side];
   const deck=s.p[ch.forSide??ch.side].deck;
   const ids=ch.tPick==='band'?bandLeft(p):deck.slice(0,Math.min(3,Math.max(0,deck.length-(ch.skipTop||0))));
   if(ids.length!==ch.ids.length||ids.some((id,i)=>id!==ch.ids[i]))return {...ch,ids}
 }
 if(ch.shots){
   const shots=ch.shots.filter(uid=>alive(entity(s,uid)));
   if(!shots.length)return {...ch,ids:[]};
   if(shots.length!==ch.shots.length)ch={...ch,shots}
 }
 const targets=choiceTargets(s,ch);
 if(!targets||ch.unitIndex===0&&ch.ids.length===targets.length&&
    targets.every((v,i)=>v.uid===ch.unitPage?.[i]))return ch;
 const {unitExtra,unitOffset,offset,...extra}=ch;
 return targetChoice(s.p[ch.side],targets,extra)
}
function refreshBoardChoice(s){
 // The first target of a spell can kill the second one through a
 // deathrattle. Skip an empty step and resume any queued effects.
 while(s.phase==='battle'&&s.choice){
   const ch=currentChoice(s,s.choice);
   if(ch.ids.length){s.choice=ch;return}
   resumeChoices(s);settle(s)
 }
}
function choose(s,choice,index){
 const p=s.p[choice.side],c=card(choice.ids[index]);
 choice.selected=index;
 if(choice.unitPage)choice.uid=choice.unitPage[index];
 resolveChoice(s,choice,p,c);
 for(const fn of hooks.afterChoice)fn(s,p,choice,c);
}
function selectUnit(s,p,targets,extra={}){
 const units=targets.filter(alive);
 if(!units.length)return;
 const choice=targetChoice(p,units,extra);
 if(s.sim)choose(s,choice,0);
 else if(s.choice)s.pending.push(choice);else s.choice=choice;
}
function resolveChoice(s,choice,p,c){
 for(const fn of hooks.choose)if(fn(s,p,choice,c)===true)return;
 if(choice.target==null)return give(s,p,c);
 const t=entity(s,choice.target);if(!alive(t))return;
 if(choice.mode==='beast'){t.beast=c.id;buff(s,t,c.atk,c.hp);return}
 switch(c.id){
   case 2020:guard(s,t);break;
   case 2021:t.poison=true;break;
   case 2022:buff(s,t,1,1);break;
   case 2023:buff(s,t,3,0);break;
   case 2024:bubble(s,t);break;
   case 2025:t.plants=true;break;
   case 2026:t.elusive=true;break;
   case 2027:t.windfury=true;break;
   case 2028:t.stealth=t.temporaryStealth=true;break;
 }
 log(s,'buff',p.side,nameOf(t)+'获得「'+c.name+'」',{target:t.uid,value:0});
}
// Deferred effects store only ids and data. A nested choice resolves
// before resuming the effects that were waiting for the original choice.
function resumeChoices(s){
 s.choice=null;
 while(s.phase==='battle'&&!s.choice&&s.pending.length){
   const next=s.pending.shift();
   if(!next.deferred){
     const current=currentChoice(s,next);
     if(!current.ids.length)continue;
     s.choice=current;break
   }
   const waiting=s.pending.splice(0);
   if(next.deferred==='afterSummon')afterSummon(s,entity(s,next.uid));
   if(next.deferred==='fromDeck'){
     const p=s.p[next.side],owner=s.p[next.options.forSide??next.side];
     withPlay(s,next.playRef,()=>discover(s,p,owner.deck,next.options));
   }
   if(s.phase==='battle')s.pending.push(...waiting);
 }
}
function discover(s,p,options,extra={}){
 // Resolve repeated discoveries against the remaining deck after the first
 // pick and all of its draw triggers, including casts that replace a draw.
 if(!s.sim&&s.choice&&(extra.mode==='toyBox'||extra.z==='southsea')){
   s.pending.push({deferred:'fromDeck',side:p.side,options:{...extra}});return;
 }
 if(extra.selfTutor)options=selfTutorPool(options,extra.selfTutor);
 const raw=options.filter(Boolean).map(c=>typeof c==='number'?c:c.id);
 // Two identical prints at the bottom are still two separate cards.
 const items=isDredge(extra)?raw:[...new Set(raw)];
 if(extra.mode==='buff'&&extra.aBoth&&items.length&&(p.aChooseBoth>0||s.source?.followed?.some(x=>x.kind?.twoPaths)||p.aFortress===s.turn||card(p.powerOverride)?.code==='ULD_131p'||extra.forceBoth)){
   if(p.aFortress===s.turn)delete p.aFortress;else if(p.aChooseBoth>0)p.aChooseBoth--;
   for(let i=0;i<items.length;i++)choose(s,{side:p.side,ids:items,...extra},i);
   return;
 }
 const ids=isDredge(extra)?items.slice(0,3):extra.four?items.slice(0,4):shuffle(items,s).slice(0,3);
 if(!ids.length)return;
 if(!['buff','clue'].includes(extra.mode)){p.discoveryTurn=s.turn;p.discoveries=(p.discoveries||0)+1}
 const choice={side:p.side,ids,...extra};
 if(s.sim){choose(s,choice,0);return}
 if(s.choice)s.pending.push(choice);else s.choice=choice;
}
function transform(s,t,c){
 if(!alive(t)||!c?.hp)return;
 if(is(t,'EDR_529'))c=pickOne(s,cards.filter(x=>x.hp&&x.cost===c.cost+2))||c;
 const ready=t.side===s.active&&(!t.fresh||c.rush||c.haste)&&t.attacks<(c.code==='WW_382'?4:c.windfury?2:1);
 const u={id:c.id,side:t.side,uid:t.uid,hp:c.hp,maxHp:c.hp,atk:c.atk,attacks:t.attacks,fresh:t.fresh,ready:!!ready};
 for(const k of Object.keys(keywords))u[k]=!!c[k];
 if(c.xDonor){u.xDonor=c.xDonor;u.xHalf=c.xHalf;u.id=c.xNatural||packAssembly(originalId(c),c.xDonor)}
 if(c.freezeHit)u.freezeHit=true;
 if(c.spellPower)u.spellPower=c.spellPower;
 if(c.doublePower)u.doublePower=true;
 if(c.code==='VAC_328')u.frozen=true;
 for(const k of Object.keys(t))delete t[k]; Object.assign(t,u);
 if(is(t,'TOY_000')||is(t,'TLC_605'))syncTar(s,t);
 if(is(t,'TLC_241'))s.p[t.side].hasIdo=true;
 log(s,'buff',t.side,'变形为「'+c.name+'」',{target:t.uid,id:c.id});
}
function silence(s,t){
 if(!alive(t)||t.uid<2)return;
 const c=card(t.id),hp=Math.min(t.hp+Math.max(0,c.hp-t.maxHp),c.hp);
 const body={uid:t.uid,side:t.side,id:t.id,atk:c.atk,hp,maxHp:c.hp,silenced:true,
   fresh:t.fresh,attacks:t.attacks,ready:!t.fresh&&!t.attacks&&t.side===s.active};
 for(const key of Object.keys(t))delete t[key];Object.assign(t,body);
 log(s,'silence',t.side,nameOf(t)+'被沉默',{target:t.uid});
}
function syncTar(s,u){
 const at=s.active===u.side?0:is(u,'TOY_000')?2:is(u,'TLC_605')?6:0;
 u.atk=Math.max(0,u.atk+at-(u.tar||0));u.tar=at;
}
function rattle(s,p,q,u,single=false){
 const n=!single&&has(p,'TIME_064')?2:1,origin=s.source;
 // A living minion can trigger its own deathrattle (e.g. Boom Wrench).
 // Vines granted during that resolution belong to the next trigger.
 const vineCount=u.vines||0;
 if(!s.sim&&alive(u)&&p.board.includes(u)&&hasRattle(u)){
   log(s,'liveRattle',p.side,nameOf(u)+'触发亡语',{id:u.id,target:u.uid,value:n});
 }
 s.source=sourceOf(u);
 for(let action=0;action<n;action++){
  passive(u).death?.(s,p,q,u);
  for(const id of u.magnets||[])effects[id]?.death?.(s,p,q,u);
  for(const fn of hooks.rattle)fn(s,p,q,u);
  if(u.drawDeath)draw(s,p,u.drawDeath);
  if(u.hat)give(s,p,byCode('WW_811'));
  for(let k=0;k<(u.wisdom||0);k++)give(s,p,s.constructed?byCode('BT_025'):2973);
  if(u.plants){summon(s,p,card(2029));summon(s,p,card(2029))}
  for(let i=0;i<vineCount;i++)vine(s,p);
 }
 s.source=origin;
}
function settle(s){
 for(const p of s.p)if(p.portal!=null)fillPortal(s,p);
 for(const fn of hooks.step)fn(s);
 const anchor=s.spawnBefore;
 for(let pass=0;pass<40;pass++){
  const fallen=[],before={};
  for(const p of [s.p[s.active],s.p[1-s.active]]){
    let right;
    for(let i=p.board.length-1;i>=0;i--){
      const u=p.board[i];
      if(present(u)){right=u.uid;continue}
      fallen.push(u);before[u.uid]=right;
    }
    p.board=p.board.filter(present);
  }
  if(!fallen.length)break;
  fallen.sort((a,b)=>a.uid-b.uid);
  for(const u of fallen){
    const p=s.p[u.side],q=s.p[1-u.side],cb=hasRattle(u);
    if(u.location||u.building){
      log(s,'remove',u.side,nameOf(u)+'已移除',{target:u.uid,id:u.id});
      if(u.location&&cb){s.spawnBefore=before[u.uid];rattle(s,p,q,u)}
      continue;
    }
    gainCorpses(s,p);p.deaths.push(u.id);
    if(cb)p.graves.push({...u});
    log(s,'death',u.side,nameOf(u)+'死亡'+(cb?'，触发亡语':''),{target:u.uid,id:u.id});
    for(const v of [...crew(p),...crew(q)])if(is(v,'EDR_484'))buff(s,v,u.atk,0);
    s.spawnBefore=before[u.uid];
    if(!u.silenced&&card(u.id).piece)assemble(s,p,card(u.id));
    rattle(s,p,q,u);
    for(const fn of hooks.death)fn(s,p,q,u);
    if(u.reborn){
      const v=summon(s,p,card(u.id),null,false,u);
      if(alive(v))for(const fn of hooks.reborn)fn(s,p,q,u,v);
    }
  }
 }
 s.spawnBefore=anchor;
 for(const p of s.p){
   if(p.hasIdo)syncIdo(s,p);
   if(p.follow?.some(x=>x.kind?.fortune)){
     const top=p.deck.at(-1)||2977;
     p.follow=p.follow.map(x=>{
       if(!x.kind?.fortune||p.hand[x.slot]==null)return x;
       if(x.kind.fortune===top)return x;
       const copy=top===2977?top:modifyCard(top,{generated:true});
       p.hand[x.slot]=copy;return {...x,id:copy,kind:{fortune:top}};
     });
   }
   if(p.leokk||has(p,'EDR_853')||p.board.some(v=>sameCard(v.id,2980)))syncLeokk(s,p);
   if(p.starAura!=null)syncStarAura(p);
   if(p.hand.includes(titanBase.id)||p.hand.includes(titanBase.id+5000)||p.hand.some(id=>id>=8192&&originalId(id)%5000===titanBase.id))rollTitan(s,p,false);
   for(const v of crew(p))if(is(v,'SC_023')){
     const active=locations(p).length>0;
     if(active!==!!v.spine){buff(s,v,active?3:-3,0);v.spine=active}
   }
 }
 for(const p of s.p)if(p.hp<=0&&p.bHusk){
   const spent=Math.min(20,p.corpses);p.bHusk=false;
   if(!spent)continue;
   p.corpses-=spent;p.usedCorpses=(p.usedCorpses||0)+spent;
   p.hp=Math.min(spent,p.maxHp);p.hpChangeTurn=s.turn;
   log(s,'reborn',p.side,label(p)+'英雄消耗'+spent+'份残骸复活',{target:p.uid,value:p.hp,id:byCode('TIME_618').id});
   for(const fn of hooks.step)fn(s);
 }
 if(s.adventure)adventurePhase(s);
 const a=alive(s.p[0]),b=alive(s.p[1]);
 if((!a||!b)&&s.phase!=='over'){
   s.phase='over';s.winner=a?0:b?1:-1;s.choice=null;s.pending=[];
   log(s,'over',s.winner,s.winner===-1?'平局':label(s.p[s.winner])+'获胜');
 }
}

// Secret ids are private to their owner. History reveals a face only when
// that secret responds. Each trigger rechecks the remaining active secrets.
const secretSet=['AV_226','EX1_610','MIS_105','TIME_620'];
const questSlots=p=>(p.secrets?.length||0)+Number(!!p.quest)+Number(!!p.sideQuest);
const canSet=(p,c)=>questSlots(p)<5&&!p.secrets?.some(id=>sameCard(id,c));
function setSecret(s,p,c,short=false){
 if(typeof c==='number')c=card(c);
 if(!c||!canSet(p,c))return false;
 p.secrets=[...(p.secrets||[]),originalId(c)];
 if(short)p.shortSecrets=[...(p.shortSecrets||[]),originalId(c)];
 log(s,'secret',p.side,label(p)+'施放了一个奥秘',p.side?{}:{id:c.id});
 return true;
}
function reveal(s,p,code,apply){
 if(s.active===p.side||!p.secrets?.length)return false;
 const id=p.secrets.find(n=>matchesCode(card(n),code));if(!id)return false;
 p.secrets=p.secrets.filter(n=>n!==id);
 p.shortSecrets=p.shortSecrets?.filter(n=>n!==id);
 p.revealed=[...(p.revealed||[]),id];
 const ref=log(s,'reveal',p.side,label(p)+'的奥秘「'+card(id).name+'」触发',{id});
 if(apply)withPlay(s,ref,apply);
 return true;
}
for(const code of secretSet)reg(code,{
 can:(s,p)=>canSet(p,byCode(code)),play:(s,p)=>setSecret(s,p,byCode(code))
});
hooks.beforeAttack.push((s,p,q,u,t)=>{
 if(t===q&&reveal(s,q,'EX1_289'))armor(s,q,8);
 if(t!==q||!reveal(s,q,'EX1_610'))return;
 const n=2+spellDamage(q),origin=s.source;
 s.source={side:q.side,uid:q.uid,id:byCode('EX1_610').id};
 for(const v of enemies(p))damage(s,v,n);
 s.source=origin;
});
hooks.play.push((s,p,q,c)=>{
 const types=['unit','spell','weapon'];
 if(types.includes(c.type))reveal(s,q,'MIS_105',()=>{
  for(const type of types)if(type!==c.type)drawWhere(s,q,v=>v.type===type);
 });
});
hooks.death.push((s,p,q,u)=>{
 if(u.playedTurn===s.turn-1)reveal(s,p,'TIME_620',()=>summon(s,p,u.id));
});
hooks.start.push((s,p)=>{
 if(!p.shortSecrets?.length)return;
 p.secrets=p.secrets.filter(id=>!p.shortSecrets.includes(id));p.shortSecrets=[];
});
reg('TOY_520',{play:(s,p)=>{
 const options=secretSet.map(byCode).filter(c=>canSet(p,c));
 for(const c of shuffle(options,s).slice(0,2))setSecret(s,p,c,true);
}});
reg('TTN_302',{play:(s,p)=>{
 for(let n=card(s.source.id)?.forged?2:1;n>0;n--)discover(s,p,secretSet.map(byCode).filter(c=>canSet(p,c)),{mode:'forgeSecret'});
}});
reg('MIS_914',{play:(s,p)=>{for(const id of p.revealed||[])setSecret(s,p,id)}});
reg('TIME_860',{play:(s,p)=>discover(s,p,shuffle(secretSet.map(byCode),s).slice(0,2),{title:'选择为自己施放的奥秘',mode:'buff',shareSecret:true})});
hooks.choose.push((s,p,ch,c)=>{
 if(!ch.shareSecret&&ch.mode!=='forgeSecret')return false;
 setSecret(s,p,c);
 if(ch.shareSecret)setSecret(s,s.p[1-p.side],ch.ids.find(id=>id!==c.id));
 return true;
});
reg('BAR_030',{play:(s,p)=>discover(s,p,pool(p,c=>hasType(c,'野兽')||c.type==='weapon'||c.secret))});
// Seven different Lackeys are generated by the shaman quest companion.
{
 const lackey=(id,name,text,play,target=null)=>token(id,name,1,1,[],{text:'战吼：'+text,mechanics:['BATTLECRY'],lackey:true},1,{play,target});
 const list=[
  lackey(2773,'无面跟班','随机召唤一个法力值消耗为（2）的随从。',(s,p)=>summon(s,p,pickOne(s,cards.filter(c=>c.hp&&c.cost===2)))),
  lackey(2774,'狗头人跟班','造成2点伤害。',(s,p,q,t,combo,u)=>damage(s,t,2,u),'any'),
  lackey(2775,'女巫跟班','将一个友方随从随机变形成法力值消耗增加（1）点的随从。',(s,p,q,t)=>{
    if(t)transform(s,t,pickOne(s,cards.filter(c=>c.hp&&c.cost===card(t.id).cost+1)));
  },'ally'),
  lackey(2776,'地精跟班','使一个友方随从获得+1攻击力和突袭。',(s,p,q,t)=>{buff(s,t,1,0);bonus(s,t,'rush')},'ally'),
  lackey(2777,'虚灵跟班','发现一张法术牌。',(s,p)=>discover(s,p,pool(p,c=>c.type==='spell'))),
  lackey(2778,'龙族跟班','发现一张龙牌。',(s,p)=>discover(s,p,pool(p,c=>hasType(c,'龙')))),
  lackey(2779,'泰坦造物跟班','使一个友方随从获得+2生命值和嘲讽。',(s,p,q,t)=>{buff(s,t,0,2);guard(s,t)},'ally')
 ];
 reg('ULD_276',{end:(s,p)=>give(s,p,pickOne(s,list))});
}
// Hero replacements keep the player's class, current health and equipment.
reg('TOY_829',{play:(s,p,q)=>{
 const foes=crew(q),highest=Math.max(...foes.map(v=>v.atk));
 destroy(s,pickOne(s,foes.filter(v=>v.atk===highest)));
 p.deck.push(2705);shuffleDeck(s,p);
}});
reg('SC_400',{play:(s,p)=>{
 const history=(p.launched||[]).slice();
 for(const items of history)if(openSlots(p))launch(s,p,items);
}});
reg('SC_754',{play:(s,p)=>{
 summon(s,p,2702);summon(s,p,2702);p.protossDiscount=(p.protossDiscount||0)+2;
}});
// Effects with a continuous modifier are checked at the event, including
// copies, silences and transformations. Storing only ids keeps saves portable.
for(const code of ['GDB_441','TLC_821','EDR_480','EDR_529','TIME_214','TIME_217','TLC_228','VAC_328','GDB_448','TLC_836','EDR_258','VAC_920'])reg(code);
reg('WW_382',{play:(s,p)=>{p.overload+=2}});
reg('SC_757',{
 target:(s,p)=>openSlots(p)?crew(p).filter(u=>card(u.id).protoss):[],
 play:(s,p,q,t)=>{
   if(!alive(t))return;
   const v=summon(s,p,t.id);if(!v)return;
   Object.assign(v,t,{uid:v.uid,fresh:true,attacks:0,ready:!!(t.haste||t.rush),hallucination:true});
 }
});
reg('EDR_464',{play:(s,p)=>{p.twinSpells=3}});
reg('EDR_895',{play:(s,p)=>{p.moonAt=Math.min(p.moonAt??Infinity,p.turns+3)}});
reg('VAC_418',{cost:(s,p)=>5-(p.selfTurnHits||0)});
reg('VAC_919',{play:(s,p)=>{p.lifeSpell=true}});
reg('SC_023');
token(2971,'雷兽',8,8,['野兽'],{rush:true,zerg:true},8);
reg('SC_019',{play:(s,p,q)=>enemies(q).forEach(v=>damage(s,v,1)),death:(s,p)=>summon(s,p,2971)});
reg('SC_020',{target:'location',play:(s,p,q,t)=>{if(present(t)){spendLocation(s,p,t);heal(s,p,8)}}});
reg('WW_811',{play:(s,p)=>{
 const i=p.hand.length,c=drawModified(s,p,x=>x.hp,{atk:1,hp:1});
 if(c&&p.hand[i]===c.id)followCard(s,p,i,{hat:true});
}});
reg('GDB_127',{burst:(s,p,q,u,c)=>{
 const t=pickOne(s,enemies(q));if(!t)return;
 const n=Math.min(2,t.hp);t.hp-=n;t.maxHp-=n;
 if(t.uid<2)t.hpChangeTurn=s.turn;
 buff(s,u,0,n);
 if(c.spellSchool==='SHADOW')u.burst=false;
}});
token(2972,'复制孢子',0,0,[],{jobs:['战士'],text:'随机召唤一个法力值消耗为（5）的随从。你此后的复制孢子也会召唤该随从。'},5,{
 target:'space',play:(s,p)=>{
   const next=pickOne(s,cards.filter(c=>c.hp&&c.cost===5));if(!next)return;
   p.spores=[...(p.spores||[]),next.id];
   for(const id of p.spores)if(openSlots(p))summon(s,p,id);
 }
});
reg('GDB_234',{play:(s,p)=>playFree(s,p,2972)});
token(2977,'预知命运',0,0,[],{text:'变为你牌库顶牌的复制。'},0,{can:()=>false});
reg('VAC_420',{play:(s,p)=>{
 for(let i=0;i<2;i++)if(give(s,p,2977))followCard(s,p,p.hand.length-1,{fortune:-1});
}});
reg('DINO_427',{play:(s,p,q,t,combo)=>{
 const faces=generatedCards(p,c=>c.code.startsWith('DINO_')&&c.name.endsWith('面具')&&!c.jobs.includes(p.job)&&!c.jobs.includes('中立'));
 const face=pickOne(s,faces);if(face)give(s,p,combo?modifyCard(face,{cost:-2}):face);
}});
reg('DINO_414',{
 target:(s,p,q)=>{const a=[...crew(p),...crew(q)].filter(v=>validTarget(p,v,true));return a.length>=2?a:[]},
 play:(s,p,q,t)=>selectUnit(s,p,[...crew(p),...crew(q)].filter(v=>v!==t&&validTarget(p,v,true)),{title:'选择另一个随从',dance:t.uid})
});
hooks.choose.push((s,p,ch)=>{
 if(ch.dance==null)return false;
 const a=entity(s,ch.dance),b=entity(s,ch.uid);if(!alive(a)||!alive(b))return true;
 transform(s,a,card(b.id));return true;
});
token(2978,'邪恶短刀',1,0,[],{type:'weapon',durability:2},1);
const junk=(s,p)=>give(s,p,pickOne(s,[2016,2006,2140,2978]));
reg('MIS_706',{play:junk,death:junk});
reg('WORK_006',{flags:{payloadKind:'dial',text:'战吼：抽取法力值消耗为8，8和8的牌各一张。（每回合随机拨号！）'},play:(s,p)=>{
 const n=card(s.source.playedId).payload||889;
 for(const d of String(n-1).padStart(3,'0'))drawWhere(s,p,c=>c.cost===Number(d));
}});
hooks.start.push((s,p)=>{
 if(p.turns>1)for(let i=0;i<p.hand.length;i++)if(card(p.hand[i]).code==='WORK_006')modifyHand(s,p,i,{payload:1+Math.floor(rng(s)*1000)});
});
token(2979,'米莎',4,4,['野兽'],{guard:true},3);
token(2980,'雷欧克',2,4,['野兽'],{text:'你的其他随从获得+1攻击力。'},3);
token(2981,'霍弗',4,2,['野兽'],{haste:true},3);
const companionsOfHunter=[2979,2980,2981];
function syncLeokk(s,p){
 const units=crew(p),leokks=units.filter(v=>!v.silenced&&sameCard(v.id,2980));
 p.leokk=leokks.length;
 for(const v of units){
   const count=leokks.length-(leokks.includes(v)?1:0),delta=count-(v.leokkBonus||0);
   if(delta)buff(s,v,delta,0);v.leokkBonus=count;
 }
}
hooks.summon.push((s,p,q,u)=>{if(p.leokk||sameCard(u.id,2980))syncLeokk(s,p)});
reg('EDR_853',{spell:(s,p)=>summon(s,p,pickOne(s,companionsOfHunter))});
reg('TOY_353',{play:(s,p)=>{for(const id of companionsOfHunter)give(s,p,modifyCard(id,{cost:-1}))}});
reg('GDB_304',{play:(s,p)=>{
 p.deck=p.deck.map(id=>hasType(card(id),'元素')?modifyCard(id,{firePower:(card(id).firePower||0)+1}):id);
}});
reg('TLC_223',{play:(s,p,q,t,c,u)=>{
 const i=p.hand.length,spell=drawWhere(s,p,v=>v.spellSchool==='FIRE'),n=kindredTimes(p,u.id);
 if(n&&spell&&p.hand[i]===spell.id)modifyHand(s,p,i,{payload:(spell.payload||0)+n*2});
}});
const chargeShudder=(s,p)=>{p.shudder=true};
token(2982,'沙德木刻',1,1,byCode('TOY_501').tribes,{text:'微型。战吼：你的下一个战吼会触发3次，但无法伤害敌方英雄。'},1,{play:chargeShudder});
reg('TOY_501',{play:chargeShudder});
reg('VAC_449',{flags:{payloadKind:'music'},play:(s,p,q,t,c,u)=>{
 const list=music(card(s.source.playedId));if(list.length<2)return;
 for(const i of list)switch(sirenSchools[i]){
   case 'ARCANE':draw(s,p,2);break;
   case 'FIRE':damage(s,q,6,u);break;
   case 'NATURE':buff(s,u,2,2);guard(s,u);break;
   case 'HOLY':heal(s,p,6);break;
   case 'SHADOW':for(const v of shuffle(crew(q),s).slice(0,2))destroy(s,v);break;
   case 'FEL':for(const v of crew(q))damage(s,v,2,u);break;
   case 'FROST':for(const v of shuffle(crew(q),s).slice(0,3))freeze(s,v);break;
 }
}});
{
 const holy={jobs:['圣骑士'],spellSchool:'HOLY'};
 token(2973,'智慧圣契',0,0,[],{...holy,text:'使一个随从获得+1/+1和“亡语：获取一张智慧圣契”。'},2,{
   target:'unit',play:(s,p,q,t)=>{buff(s,t,1,1);t.wisdom=(t.wisdom||0)+1}
 });
 token(2974,'正义圣契',0,0,[],{...holy,text:'装备一把1/4的武器。将所有敌方随从的生命值变为1。'},5,{
   play:(s,p,q)=>{equipWeapon(s,p,{name:'圣光的正义',atk:1,durability:4});for(const v of crew(q))v.hp=v.maxHp=1}
 });
 token(2975,'希望圣契',0,0,[],{...holy,text:'恢复8点生命值。召唤一个8/8并具有嘲讽和圣盾的守卫。'},9,{
   target:'any',play:(s,p,q,t)=>{heal(s,t,8);summon(s,p,2976)}
 });
 token(2976,'守卫',8,8,[],{shield:true,guard:true},8);
 reg('GDB_141',{death:(s,p)=>shuffle([2973,2974,2975],s).forEach(id=>give(s,p,id))});
}
function syncStarAura(p){
 const units=crew(p),star=p.starAura>0&&units.length===1?units[0]:null;
 for(const v of units){
   if(v===star&&!v.star){
     v.star={attack:10-v.atk,health:10-v.maxHp};
     v.atk=v.hp=v.maxHp=10;
   }else if(v!==star&&v.star){
     v.atk=Math.max(0,v.atk-v.star.attack);v.maxHp=Math.max(1,v.maxHp-v.star.health);
     v.hp=Math.min(v.maxHp,v.hp-Math.min(v.star.health,0));delete v.star;
   }
 }
 if(!p.starAura)delete p.starAura;
}
{
 const auras=['GDB_140','VAC_922','TOY_808','TIME_700'];
 for(const code of auras)byCode(code).payloadKind='aura';
 reg('GDB_140',{play:(s,p)=>{
   p.starAura=Math.max(p.starAura||0,3+(card(s.source.id)?.payload||0));syncStarAura(p);
 }});
 reg('TOY_809',{play:(s,p)=>{
   for(const zone of [p.hand,p.deck]){
     for(let i=0;i<zone.length;i++){
       const c=card(zone[i]);
       if(c.payloadKind==='aura')zone[i]=modifyCard(c,{payload:(c.payload||0)+1});
     }
   }
   if(p.starAura)p.starAura++;
   if(p.bTimers)p.bTimers=p.bTimers.map(a=>a.kind==='hatch'?a:{...a,remain:a.remain+1});
   if(p.ursol)p.ursol=p.ursol.map(a=>({...a,remain:a.remain+1}));
 }});
 reg('EDR_259',{play:(s,p)=>{
   const slots=p.hand.map((id,i)=>card(id).type==='spell'?i:-1).filter(i=>i>=0);
   const max=Math.max(...slots.map(i=>cost(s,p,i)));
   const slot=pickOne(s,slots.filter(i=>cost(s,p,i)===max));if(slot==null)return;
   const id=takeFromHand(p,slot);p.ursol=[...(p.ursol||[]),{id,remain:3}];
   log(s,'aura',p.side,label(p)+'的乌索尔将在每个回合结束时施放「'+card(id).name+'」',{id});
 }});
 hooks.start.push((s,p)=>{if(p.starAura){p.starAura--;syncStarAura(p)}});
 hooks.summon.push((s,p)=>{if(p.starAura)syncStarAura(p)});
 hooks.play.push((s,p,q,c)=>{
   if(c.payloadKind==='aura'&&c.payload&&c.code!=='GDB_140'&&p.bTimers?.length){
     p.bTimers=p.bTimers.map((a,i)=>i===p.bTimers.length-1?{...a,remain:a.remain+c.payload}:a);
   }
 });
 hooks.end.push((s,p)=>{
   if(!p.ursol?.length)return;
   const active=p.ursol;
   p.ursol=active.filter(a=>a.remain>1).map(a=>({...a,remain:a.remain-1}));
   for(const a of active)playFree(s,p,a.id);
 });
}
reg('EDR_421',{
 afterAttack:(s,p,q,u)=>{u.omen=(u.omen||1)+1},
 death:(s,p,q,u)=>{for(const v of enemies(q))damage(s,v,u.omen||1,u)}
});
reg('TLC_241');
token(2970,'呼叫蛇颈龙群',0,0,[],{jobs:['圣骑士'],spellSchool:'HOLY',payloadKind:'ido',text:'使一个随从获得+2/+2和圣盾。（当伊度存活时，本牌会保留在你手中！）'},2,
 {target:'unit',play:(s,p,q,t)=>{buff(s,t,2,2);bubble(s,t)}});
function syncIdo(s,p){
 const active=crew(p).filter(v=>is(v,'TLC_241')).map(v=>v.uid);
 const missing=new Set(active);
 for(let i=p.hand.length-1;i>=0;i--){
   const c=card(p.hand[i]);
   if(c.payloadKind!=='ido'||!c.payload)continue;
   if(!active.includes(c.payload))takeFromHand(p,i);else missing.delete(c.payload);
 }
 for(const uid of missing)if(p.hand.length<10)give(s,p,modifyCard(2970,{payload:uid}));
 p.hasIdo=!!active.length;
}
hooks.summon.push((s,p,q,u)=>{if(is(u,'TLC_241')){p.hasIdo=true;syncIdo(s,p)}});
hooks.awaken.push((s,p,q,u)=>{if(is(u,'TLC_241')){p.hasIdo=true;syncIdo(s,p)}});
reg('EDR_460',{flags:{payloadKind:'moon'},target:'unit',play:(s,p,q,t)=>damage(s,t,sd(p,6))});
reg('EDR_461',{flags:{payloadKind:'moon'},target:'space',play:(s,p)=>{
 const cost=card(s.source.id).payload>=3?6:3,units=cards.filter(c=>c.hp&&c.cost===cost);
 for(let i=0;i<2&&openSlots(p);i++)summon(s,p,pickOne(s,units));
}});
reg('FIR_918',{flags:{payloadKind:'moon'},target:'unit',play:(s,p,q,t)=>{
 buff(s,t,3,3);if(card(s.source.id).payload>=3)give(s,p,byCode('FIR_918'));
}});
const locked=(p,index)=>Math.max(0,...(p.follow||[]).filter(x=>x.slot===index&&x.kind?.lockUntil&&sameCard(x.id,p.hand[index])).map(x=>x.kind.lockUntil-p.turns));
reg('EDR_526',{play:(s,p,q)=>{
 const count=1+p.history.filter(id=>sameCard(id,byCode('EDR_526'))).length;
 const slots=q.hand.map((_,i)=>i).filter(i=>!locked(q,i));
 for(const i of shuffle(slots,s).slice(0,count))followCard(s,q,i,{lockUntil:q.turns+2});
}});
hooks.start.push((s,p)=>{
 if(p.follow)p.follow=p.follow.filter(x=>x.kind?.prepared||!x.kind?.lockUntil||x.kind.lockUntil>p.turns);
 if(p.moonAt===p.turns)log(s,'buff',p.side,label(p)+'的满月升起，所有牌的法力值消耗为（1）点。',{target:p.uid});
});
// Neutral cards. References are the supplied card-face file names.
{
 const death=(id,fn)=>reg(id,{death:fn}),end=(id,fn)=>reg(id,{end:fn}),play=(id,fn,target=null)=>reg(id,{play:fn,target});
 const unitPool=(p,fn)=>pool(p,c=>c.hp&&fn(c));
 const dragon=c=>hasType(c,'龙');
 const all=(s,p,q)=>[p,q,...crew(p),...crew(q)];
 const handDragon=(s,p,q)=>holds(p,dragon)?all(s,p,q):[];
 const copyTarget=(s,p,q,t,c,u)=>{if(t){u.eaten=t.id;destroy(s,t)}};
 const bound=(n,fn)=>{for(let i=0;i<n;i++)fn()};
 const both=(p,q)=>[...crew(p),...crew(q)];
 const batch=(s,p,c,n)=>bound(n,()=>summon(s,p,c));
 const randomMinion=(s,n)=>pickOne(s,cards.filter(c=>c.hp&&c.cost===n));
 // In the supplied 34.0 card pool no card can Shatter.
 reg('TIME_101');
 death('TIME_040',(s,p)=>give(s,p,pickOne(s,pastCards(c=>c.hp&&c.cost===5))));
 death('TIME_052',(s,p)=>summon(s,p,pickOne(s,pastCards(c=>c.hp))));
 reg('GDB_142',{
   cost:s=>100-(s.lostCards||0)-s.p.reduce((n,p)=>n+p.drawn+p.history.length+p.deaths.length,0),
   play:(s,p,q,t,c,u)=>both(p,q).forEach(v=>{if(v!==u)destroy(s,v)})
 });
 play('GDB_145',(s,p)=>{
   p.deck=[];p.portal=0;fillPortal(s,p);
   log(s,'deckPortal',p.side,'恶魔传送门开启',{value:0});
 });
 hooks.end.push((s,p)=>{
   if(p.portal==null)return;
   const n=has(p,'TIME_064')?4:2;
   p.portal+=n;p.deck=p.deck.map(id=>modifyCard(id,{atk:n,hp:n}));
   log(s,'deckPortal',p.side,'传送门中的恶魔获得+'+n+'/+'+n,{value:n});
 });
 play('FIR_959',(s,p,q)=>{
   const fire=cards.filter(c=>c.type==='spell'&&c.spellSchool==='FIRE'&&c.cost>0);
   let budget=15;
   while(budget>0&&s.phase==='battle'){
     const list=fire.filter(c=>{
       if(c.cost>budget)return false;
       const targets=legalTargets(s,p,q,c,-1);
       return !targets||targets.some(v=>v.side===q.side);
     });
     const c=pickOne(s,list);if(!c)break;
     budget-=c.cost;playFree(s,p,c,true);
   }
 });
 play('EDR_800',imbue);
 play('EDR_852',imbue);
 play('EDR_102',(s,p)=>darkDiscover(s,p,unitPool(p,c=>c.rarity===3)));
 play('EDR_105',(s,p)=>darkDiscover(s,p,unitPool(p,c=>c.cost===3)));
 play('CORE_EDR_004',(s,p,q,t,combo,u)=>{
   const n=kindredTimes(p,card(u.id));
   darkDiscover(s,p,unitPool(p,c=>hasType(c,'野兽')).map(c=>n?modifyCard(c,{cost:-n}):c));
 });
 play('EDR_856',(s,p)=>discover(s,p,p.deck.filter(id=>card(id).hp),{mode:'xavius'}));
 hooks.choose.push((s,p,ch,c)=>{
   if(ch.mode!=='xavius')return false;
   const i=p.deck.lastIndexOf(c.id);
   if(i>=0)give(s,p,darkGift(s,p.deck.splice(i,1)[0]));
   return true;
 });
 play('FIR_921',(s,p)=>{if(p.imbues>=2)draw(s,p,2)});
 play('EDR_860',(s,p,q,t,combo,u)=>damage(s,t,4,u),(s,p,q)=>p.imbues>=2?both(p,q):[]);
 play('EDR_888',(s,p)=>{
   const gods=['EDR_031','EDR_209','EDR_421','EDR_430','EDR_480','EDR_471','EDR_527','EDR_259','EDR_489','EDR_895','EDR_819'].map(byCode).filter(c=>c.playable);
   discover(s,p,gods.map(c=>p.imbues>=4?modifyCard(c,{setCost:1}):c));
 });
 reg('GDB_100',{flags:{piece:true},death:(s,p)=>armor(s,p,4)});
 reg('GDB_101',{flags:{piece:true}});
 play('GDB_130',(s,p,q,t,combo,u)=>{if(building(p))buff(s,u,2,2)});
 const probe=(s,p)=>give(s,p,pickOne(s,cards.filter(c=>c.piece)));
 reg('SC_500',{play:probe,death:probe});
 play('GDB_120',(s,p)=>{
   const u=launch(s,p);if(!u)return;
   discover(s,p,[2707,2708,2709],{mode:'buff',title:'埃索达 · 选择一项指令',command:{hp:u.hp,atk:u.atk,parts:u.parts.slice()}});
 });
 hooks.choose.push((s,p,ch,c)=>{
   if(!ch.command)return false;
   const {hp,atk,parts}=ch.command,q=s.p[1-p.side];
   if(c.id===2707){armor(s,p,hp);armor(s,p,hp)}
   if(c.id===2708)for(let n=0;n<atk&&alive(q);n++)damage(s,pickOne(s,enemies(q)),1);
   if(c.id===2709)for(const id of parts)give(s,p,modifyCard(id,{setCost:1}));
   return true;
 });
 play('GDB_340',(s,p,q,t)=>{if(t?.building)t.dead=true;else destroy(s,t)},(s,p,q)=>q.board.filter(u=>u.building||u.ship||card(u.id).piece));
 play('TLC_255',(s,p,q)=>{p.maxMana=Math.max(p.maxMana,Math.min(p.cap,q.maxMana))});
 play('TOY_509',(s,p,q,t,combo,u)=>{
   const n=1+(card(s.source.playedId)?.trades||0);
   for(const v of crew(q))damage(s,v,n,u);
 });
 play('TOY_891',(s,p)=>{if(locations(p).length)draw(s,p,2)});
 play('VAC_438',(s,p)=>discover(s,p,generatedCards(p,c=>c.type==='location')));
 reg('VAC_439',{cost:(s,p)=>10-(p.locationCount||0)*2});
 play('VAC_529',(s,p,q,t)=>{if(t)placeLocation(s,p,t.id,t)},'location');
 reg('VAC_956');
 death('WORK_041',(s,p)=>{p.locationDiscount=(p.locationDiscount||0)+2});
 play('TTN_712',(s,p)=>{
   drawWhere(s,p,c=>!isStarting(p,c));
 });
 play('TLC_987',(s,p,q,t,combo,u)=>damage(s,t,3,u),(s,p,q)=>p.history.some(id=>card(id).quest)?crew(q):[]);
 reg('VAC_440');
 play('GDB_129',(s,p,q)=>{
   if(!q.deck.length)return;
   const i=p.hand.length,id=q.deck.pop(),c=take(s,p,id);
   if(c&&sameCard(p.hand[i],id))followCard(s,p,i,'borrow');
 });
 hooks.end.push((s,p,q)=>{
   const list=(p.follow||[]).filter(x=>x.kind==='borrow').sort((a,b)=>b.slot-a.slot);
   for(const x of list)if(sameCard(p.hand[x.slot],x.id)){q.deck.push(takeFromHand(p,x.slot));deckArrival(s,q,1,'top','hidden')}
   if(list.length)p.follow=p.follow.filter(x=>x.kind!=='borrow');
 });
 reg('TLC_603',{
   play:(s,p,q,t,c,u)=>{
     const i=p.hand.length;draw(s,p);const n=followCard(s,p,i,'discard');
     if(n)u.follows=[...(u.follows||[]),n];
   },
   death:(s,p,q,u)=>{
     for(const n of u.follows||[]){
       const x=p.follow?.find(v=>v.n===n);
       if(x&&sameCard(p.hand[x.slot],x.id))discardAt(s,p,x.slot);
     }
   }
 });
 reg('VAC_304',{play:(s,p,q,t,combo,u)=>{
   if(u.learned?.length>=3)discover(s,p,u.learned);
 }});
 death('GDB_131',(s,p,q,u)=>{
   for(const id of p.history.slice()){
     const c=card(id);if(c.code==='GDB_131'||!hasType(c,'德莱尼'))continue;
     const ef=effects[id];if(!ef)continue;
     if(c.mechanics?.includes('BATTLECRY')&&ef.play){
       const targets=legalTargets(s,p,q,c,-1);
       ef.play(s,p,q,targets?.length?pickOne(s,targets):null,false,u,-1,card(u.id).cost);
     }
     if(c.mechanics?.includes('DEATHRATTLE'))ef.death?.(s,p,q,u);
   }
 });
 // The paging token survives only for resolving pre-1.6 saves.
 token(2772,'其他目标',0,0,[],{text:'查看下一组敌方随从。'},0);
 function fling(s,p,queue){
   const q=s.p[1-p.side],shots=queue.filter(uid=>alive(entity(s,uid)));
   const choices=crew(q).filter(t=>validTarget(p,t,false));
   if(!shots.length||!choices.length)return;
   const title=card(entity(s,shots[0]).id).name+' · 选择攻击目标';
   selectUnit(s,p,choices,{title,shots});
 }
 play('SC_013',(s,p)=>{
   const list=cards.filter(c=>c.hp&&hasType(c,'鱼人')&&c.code!=='SC_013'),queue=[];
   for(let n=0;n<4&&openSlots(p);n++){
     const t=summon(s,p,pickOne(s,list));if(t)queue.push(t.uid);
   }
   fling(s,p,queue);
 });
 hooks.choose.push((s,p,ch,c)=>{
   if(!ch.shots)return false;
   const u=entity(s,ch.shots[0]),v=entity(s,ch.uid);
   if(alive(u)&&alive(v))strike(s,u,v);
   fling(s,p,ch.shots.slice(1));
   return true;
 });
 const amalgam=death('VAC_958',(s,p,q,u)=>{
   const c=card(u.id),id=c.sourceId?originalId(u.id)%5000:2780+(s.memoryCursor||0)%50;
   if(!c.sourceId)s.memoryCursor=(s.memoryCursor||0)+1;
   const metadata={};
   for(const key of ['magnets','drawDeath','plants','vines','bThread','bPlesio','aSpirit','bSpread','aDormantCopies','aMask','hat','wisdom','jarCount','spellGift','spellPower','doublePower','freezeHit','darkGift']){
     if(u[key])metadata[key]=u[key];
   }
   s.memories={...s.memories,[amalgam.id+'-'+id]:metadata};
   const stats={setAtk:Math.max(0,u.atk-(u.tempAtk||0)),setHp:u.maxHp};
   for(const key of Object.keys(keywords))if(u[key])stats[key]=true;
   p.deck.push(modifyCard(id+(c.golden?5000:0),stats));shuffleDeck(s,p,1,'board');
 });
 for(let id=2780;id<2830;id++){
   catalog[id]={...amalgam,id,sourceId:amalgam.id};
   effects[id]=effects[amalgam.id];
 }
 death('VAC_406',(s,p,q)=>both(p,q).forEach(v=>{v.ready=false;v.fresh=true}));
 death('TOY_897',(s,p,q,u)=>{
   p.deck.push(modifyCard(u.id,{setAtk:u.atk*2,setHp:u.maxHp*2}));shuffleDeck(s,p,1,'board');
 });
 reg('TIME_024',{
   play:(s,p,q,t,combo,u)=>{u.infinityTurn=p.turns+1},
   start:(s,p,q,u)=>{if(p.turns===u.infinityTurn)u.atk=1000000}
 });
 play('TOY_391',(s,p)=>drawWhere(s,p,c=>c.hp&&c.cost>=5));
 token(2715,'微型机器人',1,1,['机械']);
 death('BOT_700',(s,p)=>batch(s,p,2715,2));
 death('TTN_700',(s,p)=>summon(s,p,randomMinion(s,8)));
 token(2716,'美味奶酪',0,0,[],{payloadKind:'cheese',text:'随机召唤三个法力值消耗为（1）的随从。（每回合都会升级！）'},2,{
   play:(s,p)=>{
     const n=card(s.source.id).payload||1;
     bound(3,()=>summon(s,p,randomMinion(s,n)));
   },target:'space'
 });
 play('VAC_955',(s,p)=>give(s,p,2716));
 hooks.start.push((s,p)=>{
   for(let i=0;i<p.hand.length;i++)if(sameCard(p.hand[i],2716))modifyHand(s,p,i,{payload:Math.min(10,(card(p.hand[i]).payload||1)+1)});
 });
 token(2717,'纳迦小学生',1,1,['纳迦'],{payloadKind:'student',text:'战吼：施放学会的法术。'},1,{
   play:(s,p,q,t)=>{
     const learned=card(s.source.playedId)?.payload;
     if(learned)playFree(s,p,learned,false,t);
   }
 });
 play('TSC_052',(s,p)=>{
   if(give(s,p,2717))discover(s,p,pool(p,c=>c.type==='spell'&&c.cost<=3&&!c.quest),{mode:'teach',slot:p.hand.length-1,title:'教小学生一项法术'});
 });
 hooks.choose.push((s,p,ch,c)=>{
   if(ch.mode!=='teach')return false;
   if(sameCard(p.hand[ch.slot],2717))modifyHand(s,p,ch.slot,{payload:c.id});
   return true;
 });
 const lichKing=[
   token(2718,'霜之哀伤',5,0,[],{type:'weapon',durability:3,text:'亡语：召唤被这把武器消灭的所有随从。'},7,
     {death:(s,p,q,w)=>{for(const id of w.kills||[])summon(s,p,id)}}),
   token(2719,'冰封王座卫队',0,0,[],{text:'移除牌库顶的五张牌，召唤其中的所有随从。'},6,{
      play:(s,p)=>{for(const id of p.deck.splice(-5).reverse())if(card(id).hp)summon(s,p,id)}
   }),
   token(2720,'末日契约',0,0,[],{text:'消灭所有随从。每消灭一个，移除牌库顶的一张牌。'},5,{
      play:(s,p,q)=>{for(const v of both(p,q)){destroy(s,v);p.deck.pop()}}
   }),
   token(2721,'死亡之握',0,0,[],{text:'从对手的牌库中偷取一张随从牌。'},2,{
      play:(s,p,q)=>{const id=pickOne(s,q.deck.filter(id=>card(id).hp));if(id)give(s,p,q.deck.splice(q.deck.lastIndexOf(id),1)[0])}
   }),
   token(2722,'凋零缠绕',0,0,[],{text:'对一个敌人造成5点伤害，或为一个友方角色恢复5点生命值。'},2,{
      target:'any',play:(s,p,q,t)=>t.side===p.side?heal(s,t,5):damage(s,t,sd(p,5))
   }),
   token(2723,'湮灭',0,0,[],{text:'消灭一个随从。你的英雄受到等同于该随从生命值的伤害。'},2,{
      target:'unit',play:(s,p,q,t)=>{const n=t.hp;destroy(s,t);damage(s,p,n)}
   }),
   token(2724,'反魔法护罩',0,0,[],{text:'使你的所有随从获得+2/+2和扰魔。'},4,{
      play:(s,p)=>{for(const v of crew(p)){buff(s,v,2,2);v.elusive=true}}
   }),
   token(2725,'死亡凋零',0,0,[],{text:'对所有敌人造成3点伤害。'},3,{
      play:(s,p,q)=>{const n=sd(p,3);for(const v of enemies(q))damage(s,v,n)}
   })
 ];
 hooks.weaponAttack.push((s,p,q,w,t)=>{if(sameCard(w.id,2718)&&t.uid>=2&&!present(t))w.kills=[...(w.kills||[]),t.id]});
 death('ICC_854',(s,p)=>give(s,p,pickOne(s,lichKing)));
 // Custom spells and locations encode the two chosen component ids. The
 // card text and any required target are recovered even before a save loads.
 token(2726,'迅猛龙',2,1,['野兽'],{rush:true});
 token(2727,'暗金教恶魔',2,2,['恶魔'],{},2);
 const ingredient=(id,name,text,runEffect,aim=null,expiry=false)=>token(id,name,0,0,[],{text,aim,expiry},0,{runEffect});
 const potions=[
   ingredient(2730,'火焰之心','造成3点伤害。',(s,p,q,t)=>damage(s,t,sd(p,3)),'any'),
   ingredient(2731,'石鳞鱼油','获得4点护甲值。',(s,p)=>armor(s,p,4)),
   ingredient(2732,'邪能花','对所有随从造成2点伤害。',(s,p,q)=>both(p,q).forEach(v=>damage(s,v,sd(p,2)))),
   ingredient(2733,'冰盖草','随机冻结一个敌方随从。',(s,p,q)=>freeze(s,pickOne(s,crew(q)))),
   ingredient(2734,'金棘草','使你的所有随从获得+2生命值。',(s,p)=>crew(p).forEach(v=>buff(s,v,0,2))),
   ingredient(2735,'皇血草','抽一张牌。',(s,p)=>draw(s,p)),
   ingredient(2736,'暗影之油','随机获取一张恶魔牌。',(s,p)=>give(s,p,pickOne(s,cards.filter(c=>c.hp&&hasType(c,'恶魔'))))),
   ingredient(2737,'虚空花','召唤一个2/2的恶魔。',(s,p)=>summon(s,p,2727)),
   ingredient(2738,'亡灵腐液','召唤一个在本局对战中死亡的友方随从。',(s,p)=>summonFrom(s,p,'grave',pickOne(s,p.deaths)))
 ];
 const craftEffect=(s,p,q,c,t,expiry=false)=>{
   for(const item of c?.components||[])if(item.expiry===expiry)effects[item.id].runEffect(s,p,q,t);
 };
 token(2739,'大师特调',0,0,[],{payloadKind:'craft',text:'组合两项调制效果。'},1,{
   play:(s,p,q,t)=>craftEffect(s,p,q,card(s.source.id),t)
 });
 const sites=[],siteParts={};
 for(let i=0;i<3;i++){
   const [price,hit,bonus,cost,raptors,shield]=[[1,3,1,1,1,3],[5,5,2,4,3,6],[10,10,4,7,6,12]][i];
   const key=2740+i,zone=2743+i*7;
   const durability=byCode('TLC_100t'+(i+1))?.durability??2;
   sites.push(token(key,['安戈洛丛林','恐惧小道','火羽山'][i],0,0,[],{type:'location',payloadKind:'craft',durability,text:'制造一个'+price+'费地标，拥有'+durability+'点耐久度。'},price,{
     play:(s,p,q,t,combo,u)=>craftEffect(s,p,q,card(u.id),t),
     death:(s,p,q,u)=>craftEffect(s,p,q,card(u.id),null,true)
   }));
   siteParts[key]=[
     ingredient(zone,'喷涌热泉','亡语：对所有敌人造成'+hit+'点伤害。',(s,p,q)=>enemies(q).forEach(t=>damage(s,t,hit)),null,true),
     ingredient(zone+1,'皎洁月光','你的下一个法术拥有法术伤害+'+bonus+'。',(s,p)=>{p.nextSpellPower=(p.nextSpellPower||0)+bonus}),
     ingredient(zone+2,'符文雕刻','发现一张法术牌，法力值消耗减少（'+cost+'）点。',(s,p)=>discover(s,p,pool(p,c=>c.type==='spell').map(c=>modifyCard(c,{cost:-cost})))),
     ingredient(zone+3,'食人植物','本回合使你的角色获得+'+bonus+'攻击力。',(s,p)=>[p,...crew(p)].forEach(t=>tempAttack(s,t,bonus))),
     ingredient(zone+4,'居巢之地','召唤'+raptors+'只2/1并具有突袭的迅猛龙。',(s,p)=>batch(s,p,2726,raptors)),
     ingredient(zone+5,'流淌熔岩','获得'+shield+'点护甲值。',(s,p)=>armor(s,p,shield)),
     ingredient(zone+6,'映光水晶','召唤一个友方随从的一个'+price+'/'+price+'的复制。',(s,p,q,t)=>{
       if(t)summon(s,p,modifyCard(t.id,{setAtk:price,setHp:price}));
     },'ally')
   ];
 }
 const partsChoice=(s,p,craft,first=0)=>{
   const options=craft===2739?potions:siteParts[craft];
   discover(s,p,options.filter(c=>c.id!==first),{mode:'buff',title:card(craft).name+' · 选择第'+(first?'二':'一')+'项效果',craft,first});
 };
 play('VAC_523',(s,p)=>partsChoice(s,p,2739));
 play('TLC_100',(s,p)=>{
   if(new Set((p.startingCards||[]).map(id=>card(id).cost)).size>=10)discover(s,p,sites,{mode:'buff',selectSite:true,title:'制造地标 · 选择法力值消耗'});
 });
 hooks.choose.push((s,p,ch,c)=>{
   if(ch.selectSite){partsChoice(s,p,c.id);return true}
   if(!ch.craft)return false;
   if(!ch.first)partsChoice(s,p,ch.craft,c.id);
   else give(s,p,modifyCard(ch.craft,{payload:(ch.first-2700)*100+c.id-2700}));
   return true;
 });
 const treasure=[
   token(2764,'扎罗格的王冠',0,0,[],{text:'发现一张传说随从牌，召唤两个它的复制。'},3,{
     play:(s,p)=>discover(s,p,pool(p,c=>c.hp&&c.rarity===3),{mode:'treasureCrown'}),target:'space'
   }),
   token(2765,'托林的酒杯',0,0,[],{text:'抽一张牌，用它的复制填满你的手牌。'},3,{
     play:(s,p)=>{const n=p.hand.length;draw(s,p);if(p.hand.length>n)bound(10-p.hand.length,()=>give(s,p,p.hand[n]))}
   }),
   token(2766,'奇迹之杖',0,0,[],{text:'抽三张牌，这些牌的法力值消耗变为（1）点。'},3,{
     play:(s,p)=>draw(s,p,3,{setCost:1})
   }),
   token(2767,'黄金狗头人',6,6,[],{text:'嘲讽。战吼：将手牌替换成传说随从，其法力值消耗减少（1）点。',guard:true},3,{
     play:(s,p)=>{const legends=cards.filter(c=>c.hp&&c.rarity===3);p.hand=p.hand.map(()=>modifyCard(pickOne(s,legends),{cost:-1}));p.follow=[];p.tide=[]}
   })
 ];
 token(2768,'另两件宝藏',0,0,[],{text:'改选奇迹之杖或黄金狗头人。'},0);
 play('VAC_702',(s,p)=>discover(s,p,[2764,2765,2766,2767],{mode:'buff',treasure:true,four:true,title:'选择神奇宝藏'}));
 hooks.choose.push((s,p,ch,c)=>{
   if(ch.mode==='treasureCrown'){batch(s,p,c,2);return true}
   if(!ch.treasure)return false;
   if(c.id===2768)discover(s,p,[2766,2767],{mode:'buff',treasure:true,title:'选择神奇宝藏'});
   else{give(s,p,c);p.deck.push(...treasure.filter(v=>v.id!==c.id).map(v=>v.id));shuffleDeck(s,p,3,'choice')}
   return true;
 });
 const rps=['石头','布','剪刀'].map((name,i)=>token(2769+i,name,0,0,[],{
   text:'如果对手选择了'+['剪刀','石头','布'][i]+'，抽两张牌。'
 },0));
 play('MIS_916',(s,p)=>discover(s,p,rps,{mode:'buff',rps:true,title:'剪刀石头布 · 出拳'}));
 hooks.choose.push((s,p,ch,c)=>{
   if(!ch.rps)return false;
   const q=s.p[1-p.side];
   if(ch.answer==null)q.rps=[...(q.rps||[]),c.id];
   else{
     const result=(c.id-ch.answer+3)%3;
     log(s,'rps',p.side,label(p)+'出了'+c.name+'，'+label(q)+'出了'+card(ch.answer).name+'。'+(result?'胜者抽两张牌。':'平局。'));
     if(result)draw(s,result===1?p:q,2);
   }
   return true;
 });
 hooks.start.push((s,p)=>{
   for(const answer of p.rps||[])discover(s,p,rps,{mode:'buff',rps:true,answer,title:'剪刀石头布 · 接受挑战'});
   if(p.rps)p.rps=[];
 });
 const bomb=token(2002,'炸弹',0,0,[],{text:'抽到时施放。对你的英雄造成5点伤害。'},5,{castOnDraw:(s,p)=>damage(s,p,5)});
 const asteroid=token(2003,'小行星',0,0,[],{text:'抽到时施放。随机对一个敌人造成2点伤害。'},1,{castOnDraw:(s,p,q)=>damage(s,pickOne(s,enemies(q)),2+(p.aAsteroid||0))});
 const duck=token(2004,'小鸭子',1,1,['野兽'],{rush:true});
 const chicken=token(2005,'亡灵小鸡',3,3,['亡灵','野兽'],{},3);
 const rock=token(2006,'石头',0,0,[],{text:'造成3点伤害。'},1,{target:'any',play:(s,p,q,t)=>damage(s,t,sd(p,3))});
 const stone=token(2007,'分裂块岩',4,4,['元素'],{},4);
 const demon=token(2008,'恶魔生物',5,8,['恶魔'],{guard:true},5);
 const toy=token(2009,'小玩具',1,2,['机械'],{guard:true,shield:true});
 const slimeA=token(2010,'剧毒黏团',2,2,['元素'],{poison:true},2);
 const slimeB=token(2011,'嘲讽黏团',2,2,['元素'],{guard:true},2);
 const paradox=token(2012,'悖论活体',2,1,['元素'],{elusive:true});
 const shadow=token(2013,'影子',4,1,[],{},2);
 const egg=token(2014,'蛛魔之卵',0,2,[],{text:'亡语：召唤一个4/4的蛛魔。'},2,{death:(s,p)=>summon(s,p,spider)});
 const spider=token(2015,'蛛魔',4,4,['亡灵'],{},4);
 // Keep 2016 in saved openings, but give every Coin the same printed face
 // and identity, including generated, discounted and golden copies.
 const coinFace=byCode('GAME_005');
 const coin=token(2016,coinFace.name,0,0,[],{
   code:coinFace.code,sourceId:coinFace.id,text:coinFace.text,generatedOnly:true
 },coinFace.cost,{play:(s,p)=>{p.mana=Math.min(p.cap,p.mana+1)}});
 const dragonEgg=token(2017,'幻影绿翼龙',4,5,['龙'],{guard:true},4,{castOnDraw:(s,p)=>summon(s,p,dragonEgg)});
 // Simple keywords and persistent modifiers implemented by the shared combat rules.
 for(const id of ['YOP_035','EDR_844','TRL_542','TOY_000','TOY_518','EDR_470','EDR_598','EDR_484','EDR_486','GDB_343','TIME_045','TIME_050','TIME_053','TIME_055','TIME_056','TIME_060','TLC_101','TLC_605','VAC_936','VAC_938','TOY_528','GDB_320','SW_062','EX1_105','TOY_530','TLC_248'])reg(id);
 play('TSC_908',(s,p)=>{
   const a=p.hand;
   if(!a.length)return;
   // Finley exchanges with the bottom in hand order. No shuffle, draw,
   // on-draw spells or fatigue, even with fewer cards left in the deck.
   p.hand=p.deck.splice(0,a.length).reverse();
   p.deck.unshift(...a.slice().reverse());
   p.follow=[];p.tide=[];
   if(s.sim)return;
   const start=s.events.length;
   deckArrival(s,p,a.length,'bottom','hand');
   for(let i=start;i<s.events.length;i++)s.events[i].exchanged=true;
   const view=list=>p.side?list.map(()=>0):list.slice();
   log(s,'handExchange',p.side,'与牌库底交换手牌',{outgoing:view(a),incoming:view(p.hand)})
 });
 death('FIR_958',(s,p,q,u)=>enemies(q).forEach(t=>damage(s,t,s.active===q.side?4:1,u)));
 play('EDR_000',(s,p)=>{const n=Math.min(3,p.cap-p.maxMana);p.maxMana+=n;p.mana+=n});
 play('WC_030',(s,p,q,t,c,u)=>{
   const i=pickOne(s,q.hand.map((id,i)=>card(id).hp?i:-1).filter(i=>i>=0));
   if(i!=null){const meal=card(takeFromHand(q,i));buff(s,u,meal.atk,meal.hp);publicLoss(s,q,meal.id,'吞噬','手牌')}
 });
 end('TLC_480',(s,p,q)=>crew(q).forEach(v=>{v.enraged=false;v.hp=v.maxHp=v.atk=1}));
 play('RLK_590',(s,p)=>{const options=pool(p,c=>c.type==='spell'&&c.code!=='RLK_590');if(options.length)bound(10-p.hand.length,()=>give(s,p,pickOne(s,options)))});
 play('DMF_125',(s,p)=>{
   if(p.hand.length){const min=Math.min(...p.hand.map((_,i)=>cost(s,p,i))),i=pickOne(s,p.hand.map((_,i)=>cost(s,p,i)===min?i:-1).filter(i=>i>=0));p.deck.push(takeFromHand(p,i));shuffleDeck(s,p,1,'hand')}
   draw(s,p);
 });
 end('EDR_971',(s,p,q)=>{heal(s,p,3);heal(s,q,3)});
 play('EDR_999',(s,p)=>give(s,p,pickOne(s,unitPool(p,c=>hasType(c,'鱼人')))));
 death('RLK_833',(s,p)=>summon(s,p,chicken));
 death('TLC_249',(s,p,q,u)=>bound(2,()=>damage(s,pickOne(s,enemies(q)),1,u)));
 play('TOY_006',(s,p)=>discover(s,p,pool(p,c=>c.cost===2)));
 play('DINO_411',(s,p)=>drawWhere(s,p,c=>c.hp&&c.atk===0));
 play('DRG_070',(s,p,q,t)=>{if(t)give(s,p,card(t.id))},(s,p)=>crew(p).filter(u=>belongs(u,'龙')));
 end('EDR_530',(s,p)=>give(s,p,pickOne(s,pool(p,c=>c.spellSchool==='NATURE'))));
 death('EDR_861',(s,p,q)=>[p,q].forEach(v=>{v.maxMana=Math.min(v.cap,v.maxMana+1)}));
 end('EDR_889',(s,p,q,u)=>buff(s,pickOne(s,crew(p).filter(v=>v!==u&&belongs(v,'龙'))),1,1));
 death('FIR_929',(s,p)=>drawWhere(s,p,c=>c.spellSchool==='FIRE'));
 play('GDB_435',(s,p)=>{p.deck.push(asteroid.id,asteroid.id,asteroid.id);shuffleDeck(s,p,3)});
 play('GDB_874',(s,p)=>{p.discoverSpells=(p.discoverSpells||0)+1});
 play('GDB_878',(s,p,q,t,c,u)=>crew(p).forEach(v=>{if(v!==u&&belongs(v,'鱼人'))v.drawDeath=(v.drawDeath||0)+1}));
 play('KAR_062',(s,p)=>{if(holds(p,dragon))discover(s,p,unitPool(p,dragon))});
 play('NEW1_016',(s,p)=>drawWhere(s,p,c=>hasType(c,'海盗')));
 reg('TIME_049',{start:(s,p,q,u)=>transform(s,u,randomMinion(s,5))});
 play('TIME_061',(s,p)=>p.deck.reverse());
 end('TIME_428',(s,p,q,u)=>crew(p).forEach(v=>{if(u!==v)buff(s,v,0,1)}));
 play('TLC_427',(s,p)=>give(s,p,rock));
 play('TSC_069',(s,p,q,t)=>{
    if(!t)return;
    const types=card(t.id).tribes;
    discover(s,p,unitPool(p,c=>types.includes('全部')?c.tribes.length>0:hasType(c,...types)));
 },(s,p)=>crew(p).filter(u=>card(u.id).tribes.length));
 play('VAC_430',(s,p)=>discover(s,p,unitPool(p,c=>hasType(c,'海盗'))));
 play('DINO_419',(s,p,q,t)=>{if(t){buff(s,t,2,2);t.rush=true;if(!t.attacks)t.ready=true}},(s,p)=>crew(p).filter(u=>belongs(u,'野兽')));
 reg('EDR_254',{spell:(s,p,q,u,c,n)=>buff(s,u,n,0)});
 death('EDR_571',(s,p)=>drawWhere(s,p,c=>c.type==='spell'&&c.cost>=5));
 death('GDB_333',(s,p)=>{p.weaponDiscount=(p.weaponDiscount||0)+1});
 play('EX1_058',(s,p,q,t,c,u)=>{
   const i=p.board.indexOf(u);
   for(const v of [p.board[i-1],p.board[i+1]])guard(s,v);
 });
 death('GDB_877',(s,p,q,u)=>{
   const i=p.board.indexOf(u);
   const split=s.spawnBefore==null?p.board.length:p.board.findIndex(v=>v.uid===s.spawnBefore);
   const targets=i>=0?[p.board[i-1],p.board[i+1]]:[p.board[split-1],p.board[split]];
   for(const v of targets)if(alive(v)){buff(s,v,1,1);bonus(s,v,'rush')}
 });
 reg('VAC_531');
 hooks.afterSummon.push((s,p,q,u)=>{
   if(p.side!==s.active&&has(q,'VAC_531')){silence(s,u);destroy(s,u)}
 });
 // TIME_TRAVEL is the most recent expansion in this local catalog.
 play('VAC_432',(s,p)=>discover(s,p,pool(p,latestExpansion)));
 const firstSpell=(s,p,q,u)=>{if(!u.spellSeen){u.spellSeen=true;buff(s,u,2,2)}};
 token(2055,'恋旧的新生',1,1,[],{text:'在你施放本随从登场后的第一个法术时获得+2/+2。'},1,{beforeSpell:firstSpell});
 reg('TOY_340',{beforeSpell:firstSpell});
 // Card-specific modifications are encoded in the copy, never the catalog.
 const indices=(p,fn)=>p.hand.map((v,i)=>fn(card(v),i)?i:-1).filter(i=>i>=0);
 const changeSome=(s,p,fn,n,patch)=>shuffle(indices(p,fn),s).slice(0,n).forEach(i=>modifyHand(s,p,i,patch));
 const changeAll=(s,p,fn,patch)=>indices(p,fn).forEach(i=>modifyHand(s,p,i,patch));
 const spellCard=c=>c.type==='spell',minion=c=>c.type==='unit';
 death('EDR_495',(s,p,q)=>[p,q].forEach(pl=>changeSome(s,pl,minion,1,{atk:-2})));
 death('EDR_572',(s,p)=>bound(2,()=>drawModified(s,p,dragon,{cost:-1})));
 death('EDR_978',(s,p,q,u)=>{p.deck.unshift(modifyCard(u.id,{setCost:1}));deckArrival(s,p,1,'bottom','board')});
 play('EDR_780',(s,p,q,t,combo,u)=>{
   const copy=summon(s,p,u.id);
   if(copy){
     const identity={uid:copy.uid,side:copy.side};
     Object.assign(copy,u,identity);
   }
   const chosen=pickOne(s,[u,copy]);if(chosen)chosen.fragile=true;
 });
 play('FIR_940',(s,p)=>{
   const costs=p.hand.map((_,i)=>cost(s,p,i));
   if(new Set(costs).size===costs.length)changeAll(s,p,()=>true,{cost:-2});
 });
 reg('GDB_311',{burst:(s,p,q,u,c,price)=>give(s,p,modifyCard(randomMinion(s,price),{setCost:0}))});
 reg('GDB_143',{burst:giftSpellburst});
 reg('GDB_341');
 const crewBoost=(s,p)=>changeAll(s,p,c=>hasType(c,'德莱尼'),{atk:2,hp:1});
 reg('GDB_722',{play:crewBoost,death:crewBoost});
 play('GDB_723',(s,p)=>{
   const a=unitPool(p,c=>hasType(c,'德莱尼'));bound(3,()=>give(s,p,modifyCard(pickOne(s,a),{temporary:true})));
 });
 death('GDB_862',(s,p)=>{
   const a=cards.filter(c=>spellCard(c)&&c.spellSchool==='HOLY');
   bound(2,()=>give(s,p,modifyCard(pickOne(s,a),{cost:-3})));
 });
 play('GDB_863',(s,p,q,t,combo,u,i,price)=>changeSome(s,p,spellCard,1,{setCost:price}));
 reg('TIME_047',{cost:(s,p)=>5-s.p[1-p.side].hits});
 play('TIME_057',(s,p,q)=>[p,q].forEach(pl=>changeAll(s,pl,()=>true,{resetCost:true})));
 end('TIME_100',(s,p)=>changeAll(s,p,minion,{atk:1,hp:1}));
 play('TIME_102',(s,p)=>give(s,p,modifyCard(randomMinion(s,8),{autoDiscount:true})));
 hooks.start.push((s,p)=>changeAll(s,p,c=>c.autoDiscount,{cost:-1}));
 death('TLC_244',(s,p,q)=>changeSome(s,q,minion,1,{cost:-2}));
 play('TOY_386',(s,p,q,t,combo,u)=>{
   const i=pickOne(s,indices(p,dragon));
   if(i!=null){modifyHand(s,p,i,{atk:1,hp:1});buff(s,u,1,1)}
 });
 death('TOY_390',(s,p)=>changeSome(s,p,spellCard,2,{cost:-1}));
 play('TSC_020',(s,p,q)=>{
   const a=pickOne(s,indices(p,spellCard)),b=pickOne(s,indices(q,spellCard));
   if(a==null||b==null)return;
   const x=cost(s,p,a),y=cost(s,q,b);
   modifyHand(s,p,a,{setCost:y});modifyHand(s,q,b,{setCost:x});
 });
 play('TTN_742',(s,p,q,t)=>{if(t)give(s,p,modifyCard(t.id,{temporary:true}))},'ally');
 play('VAC_442',(s,p,q,t)=>damage(s,t,1+(p.aElementRun||0)),'any');
 death('VAC_461',(s,p)=>give(s,p,pickOne(s,cards.filter(c=>c.text.includes('还剩3杯')))));
 play('WON_140',(s,p)=>changeAll(s,p,dragon,{atk:1,hp:1,cost:-1}));
 reg('WORK_040');
 hooks.draw.push((s,p,q,c,i)=>{
   if(has(p,'WORK_040')||has(q,'WORK_040'))modifyHand(s,p,i,{temporary:true});
 });
 play('WW_351',(s,p)=>drawModified(s,p,c=>hasType(c,'野兽'),{cost:-3}));
 play('WW_423',(s,p,q,t)=>{
   if(!t||!p.board.includes(t))return;
   p.board.splice(p.board.indexOf(t),1);
   if(give(s,p,modifyCard(t.id,{atk:2,hp:2,generated:t.generated}),true)&&is(t,'EDR_781'))bound(2,()=>summon(s,p,randomMinion(s,2)));
 },'ally');
 const chancePowers=Object.values(skills).map((sk,i)=>token(2060+i,sk.name,0,0,[],{text:sk.text,skillJob:sk.job,portrait:sk.job,skill:true},sk.cost));
 play('LOE_076',(s,p)=>discover(s,p,chancePowers.filter(c=>c.skillJob!==skillFor(p).job),{mode:'newPower',title:'选择新的基础英雄技能'}));
 hooks.choose.push((s,p,ch,c)=>{
   if(ch.mode!=='newPower')return false;
   p.skillJob=c.skillJob;p.used=false;p.imbued=false;delete p.powerOverride;
   log(s,'skill',p.side,label(p)+'的英雄技能变为「'+c.name+'」',{target:p.uid});
   return true;
 });
 const frostCards=(s,p)=>{
   const a=cards.filter(c=>spellCard(c)&&c.spellSchool==='FROST');
   bound(2,()=>give(s,p,modifyCard(pickOne(s,a),{temporary:true})));
 };
 const robot=token(2073,'机器人',6,7,['机械'],{},6);
 const patrol=(s,p,q)=>{const v=summon(s,p,robot);if(v)strike(s,v,pickOne(s,enemies(q)))};
 token(2071,'甜蜜雪灵',1,1,['元素'],{text:'战吼：随机获取2张临时冰霜法术牌。'},1,{play:frostCards});
 token(2072,'恋旧的侏儒',1,1,byCode('TOY_312').tribes,{rush:true,text:'突袭。在本随从在你的回合中造成了刚好消灭目标的伤害后，抽一张牌。'});
 token(2074,'工厂装配机',1,1,byCode('TOY_601').tribes,{text:'在你的回合结束时，召唤一个6/7的机器人并使其攻击一个随机敌人。'},1,{end:patrol});
 play('TOY_307',frostCards);
 reg('TOY_312');
 end('TOY_601',patrol);
 play('TIME_041',(s,p,q,t,combo,u)=>{
   if(!q.hand.length)return;
   const yes=pickOne(s,q.hand),wrong=shuffle(pool(q,c=>!q.hand.some(id=>sameCard(id,c))),s).slice(0,2);
   discover(s,p,[yes,...wrong],{mode:'buff',quiz:true,yes,target:u.uid,title:'哪张牌在对手的手中？'});
 });
 hooks.choose.push((s,p,ch,c)=>{
   if(!ch.quiz)return false;
   if(ch.yes===c.id)buff(s,entity(s,ch.target),0,4);
   return true;
 });
 for(const k of Object.keys(hibernation))reg(k);
 death('TIME_058',(s,p)=>summon(s,p,randomMinion(s,2),2));
 hooks.start.push((s,p)=>{
   for(const u of p.board)if(u.dormant){
     if(u.wakeTurns){if(!--u.wakeTurns)awaken(s,u)}
     else if(is(u,'TLC_253')){
       if(rng(s)<.5)awaken(s,u);
       else{u.atk+=2;u.maxHp+=2;u.hp+=2}
     }
   }
 });
 hooks.skill.push((s,p)=>p.board.forEach(u=>{if(u.dormant&&is(u,'EDR_469'))awaken(s,u)}));
 hooks.death.push((s,p,q)=>{
   for(const v of [...p.board,...q.board])if(v.dormant&&v.wakeDeaths&&!--v.wakeDeaths)awaken(s,v);
 });
 hooks.end.push((s,p)=>{
   for(const u of p.board)if(is(u,'EDR_979')&&u.dormant){
     armor(s,p,3);draw(s,p);
   }
 });
 hooks.play.push((s,p,q,c,played)=>{
   if(latestExpansion(c))for(const v of p.board){
     if(v!==played&&is(v,'TIME_063')&&v.dormant&&!--v.wakeTurns)awaken(s,v);
   }
 });
 const tadpole=token(2075,'鱼人',1,1,['鱼人'],{rush:true});
 play('TLC_102',(s,p)=>{
   const first=drawWhere(s,p,c=>c.text.includes('延系：'));
   if(first)drawWhere(s,p,c=>sharesKind(c,first));
 });
 play('TLC_251',(s,p)=>{p.moreKindred=true});
 play('TLC_107',(s,p,q,t,combo,u)=>{if(kindredTimes(p,card(u.id)))bonus(s,u,'rush')});
 play('TLC_243',(s,p,q,t,combo,u)=>{if(kindredTimes(p,card(u.id)))u.immune=u.tempImmune=true});
 play('TLC_429',(s,p,q,t,combo,u)=>batch(s,p,tadpole,2*kindredTimes(p,card(u.id))));
 play('DINO_435',(s,p,q,t,combo,u)=>{
   bound(kindredTimes(p,card(u.id)),()=>{
     const copy=summon(s,p,u.id);
     if(copy)Object.assign(copy,u,{uid:copy.uid});
   });
 });
 play('TLC_454',(s,p,q,t,combo,u)=>{
   const times=kindredTimes(p,card(u.id));
   bound(times||1,()=>{
     const list=crew(q);if(!list.length)return;
     const target=(times?Math.max:Math.min)(...list.map(v=>v.atk));
     destroy(s,pickOne(s,list.filter(v=>v.atk===target)));
   });
 });
 play('TLC_829',(s,p,q,t,combo,u)=>{
   if(!t)return;
   const n=kindredTimes(p,card(u.id));if(n)buff(s,u,t.atk*n,t.hp*n);
   destroy(s,t);
 },'unit');
 token(2077,'保留结果',0,0,[],{text:'接受当前时间线发生的效果。'},0);
 token(2078,'回溯',0,0,[],{text:'放弃当前结果，重新结算这张牌。'},0);
 play('TIME_002',(s,p)=>{
   const options=generatedCards(p,c=>c.jobs.includes(p.job)&&c.type==='spell');
   bound(2,()=>give(s,p,pickOne(s,options)));
 });
 play('TIME_003',(s,p)=>drawModified(s,p,minion,{atk:2,hp:2}));
 play('TIME_004',(s,p,q,t,combo,u)=>damage(s,pickOne(s,enemies(q)),7,u));
 play('TIME_038',(s,p)=>{
   const legendary=cards.filter(c=>c.hp&&c.rarity===3);
   bound(2,()=>summon(s,p,pickOne(s,legendary)));
 });
 death('TIME_035',(s,p)=>give(s,p,pickOne(s,pool(p,c=>c.text.startsWith('回溯')))));
 const handReady=(s,p,q,i)=>card(p.hand[i])?.handActive?all(s,p,q):[];
 const clown=(s,p,q,t)=>damage(s,t,4);
 token(2079,'恋旧的小丑',1,1,byCode('TOY_341').tribes,{text:'战吼：如果你在本牌在你手中时使用过法力值消耗更高的牌，造成4点伤害。'},1,{play:clown,target:handReady});
 play('TOY_341',clown,handReady);
 play('TOY_054',(s,p)=>{if(card(s.source.playedId)?.handActive)discover(s,p,p.deck,{mode:'grader'})});
 hooks.choose.push((s,p,ch,c)=>{
   if(ch.mode!=='grader')return false;
   const i=p.deck.lastIndexOf(c.id);if(i>=0)give(s,p,p.deck.splice(i,1)[0],true);
   return true;
 });
 token(2080,'骸骨',0,0,[],{payloadKind:'bones',text:'使一个随从获得被消灭随从的攻击力和生命值。'},2,
  {target:'unit',play:(s,p,q,t)=>{const n=card(s.source.id).payload||0;buff(s,t,n%512,Math.floor(n/512))}});
 play('TLC_252',(s,p,q,t)=>{
   if(!t)return;
   const payload=Math.min(t.atk,511)+512*Math.min(t.hp,511);
   destroy(s,t);give(s,p,modifyCard(2080,{payload}));
 },'ally');
 token(2081,'手提箱',0,0,[],{payloadKind:'suitcase',text:'取出装在手提箱中的牌。'},1,
  {play:(s,p)=>{for(const id of s.suitcases?.[card(s.source.id).payload]||[])give(s,p,id)}});
 play('VAC_935',(s,p)=>{
   const payload=(s.packCount||0)+1;s.packCount=payload;
   s.suitcases={...s.suitcases,[payload]:p.deck.splice(-2).reverse()};
   give(s,p,modifyCard(2081,{payload}));
 });
 const plan=(s,p,stack)=>{
   if(stack.length>=3||!p.deck.length){p.deck.push(...stack.slice().reverse());return}
   discover(s,p,p.deck,{title:'选择牌库顶第'+(stack.length+1)+'张牌',mode:'buff',stack});
 };
 play('VAC_444',(s,p)=>plan(s,p,[]));
 hooks.choose.push((s,p,ch,c)=>{
   if(!ch.stack)return false;
   const n=p.deck.lastIndexOf(c.id);if(n<0)return true;
   p.deck.splice(n,1);plan(s,p,[...ch.stack,c.id]);return true;
 });
 const nightmare=play('DREAM_05',(s,p,q,t)=>{
   buff(s,t,5,5);t.nightmare=(t.nightmare||0)|(1<<p.side);
 },'unit');
 nightmare.generatedOnly=true;nightmare.spellSchool='SHADOW';
 hooks.start.push((s,p,q)=>{for(const t of both(p,q))if(t.nightmare&(1<<p.side))destroy(s,t)});
 const dreamCards=[
   token(2082,'欢笑的姐妹',3,5,[],{elusive:true},2),
   token(2083,'伊瑟拉苏醒',0,0,[],{text:'对除伊瑟拉之外的所有角色造成5点伤害。',spellSchool:'NATURE'},2,
     {play:(s,p,q)=>{
       const amount=sd(p,5);
       for(const v of all(s,p,q))if(!['EX1_572','LEG_CS3_033','EDR_000'].includes(card(v.id)?.code))damage(s,v,amount);
     }}),
   token(2084,'翡翠幼龙',7,6,['龙'],{},4),
   token(2085,'梦境',0,0,[],{text:'将一个随从移回其拥有者的手牌。',spellSchool:'NATURE'},0,
     {target:'unit',play:(s,p,q,t)=>{
       const owner=s.p[t.side];
       owner.board.splice(owner.board.indexOf(t),1);
       if(give(s,owner,modifyCard(t.id,{generated:t.generated}),true)&&is(t,'EDR_781'))bound(2,()=>summon(s,owner,randomMinion(s,2)));
     }}),
   nightmare
 ];
 const corrupted=[
   token(2710,'已腐蚀的梦魇',0,0,[],{text:'使一个随从获得+5/+5和在本回合中的免疫。'},0,
    {target:'unit',play:(s,p,q,t)=>{buff(s,t,5,5);t.immune=t.tempImmune=true}}),
   token(2711,'已腐蚀的梦境',0,0,[],{text:'将一个随从洗入其拥有者的牌库。'},0,
    {target:'unit',play:(s,p,q,t)=>{const owner=s.p[t.side];owner.board.splice(owner.board.indexOf(t),1);owner.deck.push(t.id);shuffleDeck(s,owner,1,'board')}}),
   token(2712,'已腐蚀的欢笑姐妹',6,10,[],{elusive:true,text:'扰魔。你的英雄拥有扰魔。'},2),
   token(2713,'已腐蚀的苏醒',0,0,[],{text:'对所有敌人造成5点伤害。'},2,
    {play:(s,p,q)=>{const n=sd(p,5);enemies(q).forEach(t=>damage(s,t,n))}}),
   token(2714,'已腐蚀的幼龙',14,12,['龙'],{},4)
 ];
 play('EDR_846',(s,p)=>{for(const c of (card(s.source.id)?.handActive?corrupted:dreamCards))give(s,p,c)});
 play('EDR_001',(s,p)=>give(s,p,pickOne(s,dreamCards)));
 end('EX1_572',(s,p)=>bound(2,()=>give(s,p,pickOne(s,dreamCards))));
 play('LEG_CS3_033',(s,p)=>dreamCards.forEach(v=>give(s,p,v)));
 play('GDB_132',(s,p,q,t)=>{if(t){damage(s,t,2);if(!alive(t))discover(s,p,unitPool(p,c=>hasType(c,'恶魔')))}},'enemy');
 end('MIS_308',(s,p,q)=>{q.deck.push(bomb.id);shuffleDeck(s,q)});
 play('RLK_915',(s,p,q,t)=>damage(s,t,3),handDragon);
 play('TIME_059',(s,p)=>batch(s,p,paradox,2));
 death('TIME_434',(s,p,q)=>{const v=summon(s,p,shadow),t=pickOne(s,crew(q));if(v&&t)strike(s,v,t)});
 play('TLC_109',(s,p)=>{if(!p.deck.length)return;const x=card(p.deck.pop());discover(s,p,pool(p,c=>c.rarity===x.rarity))});
 reg('TLC_256',{spell:(s,p,q,u)=>bubble(s,u)});
 play('TLC_888',(s,p)=>give(s,p,pickOne(s,p.hand.map(card).filter(c=>hasType(c,'元素','龙')))));
 play('TOY_517',(s,p)=>drawWhere(s,p,c=>c.rush));
 death('TOY_646',(s,p,q,u)=>enemies(q).forEach(t=>damage(s,t,1,u)));
 reg('TTN_754',{target:'ally',play:copyTarget,death:(s,p,q,u)=>{if(u.eaten)summon(s,p,card(u.eaten))}});
 play('VAC_327',(s,p,q,t)=>{buff(s,t,3,3);freeze(s,t)},'unit');
 play('VAC_521',(s,p,q,t,c,u)=>{if(holds(p,v=>v.type==='spell'&&v.cost>=5))summon(s,p,card(u.id))});
 reg('VAC_946',{play:(s,p,q,t,c,u)=>{u.egg=summon(s,p,egg)?.uid},death:(s,p,q,u)=>destroy(s,entity(s,u.egg))});
 death('EDR_260',(s,p)=>{p.deck.push(dragonEgg.id,dragonEgg.id);shuffleDeck(s,p,2)});
 play('EDR_492',(s,p)=>batch(s,p,duck,3));
 play('EDR_873',(s,p)=>{
   const options=generatedCards(p,c=>c.jobs.includes('德鲁伊'));
   if(options.length)p.deck=p.deck.map(id=>card(id).jobs.includes('中立')?pickOne(s,options).id:id);
 });
 end('EDR_942',(s,p)=>bubble(s,p));
 reg('TIME_054',{eachEnd:(s,p)=>give(s,p,coin)});
 play('TIME_062',(s,p,q,t,c,u)=>{if(holds(p,dragon)){guard(s,u);bubble(s,u)}});
 reg('TLC_247',{afterAttack:(s,p,q,u,t)=>{if(t.uid>=2&&!alive(t))give(s,p,card(t.id))}});
 play('TLC_250',(s,p,q)=>{q.noHeal=true});
 death('TLC_621',(s,p)=>p.deck.splice(-3));
 death('TOY_670',(s,p)=>batch(s,p,toy,2));
 const swapStats=(attack,health)=>(s,p,q,t,c,u)=>{
  if(!t)return;
  if(attack)[u.atk,t.atk]=[t.atk,u.atk];
  if(health){const hp=t.hp;t.hp=t.maxHp=u.hp;u.hp=u.maxHp=hp}
 };
 play('TOY_895',swapStats(false,true),'unit');
 reg('VAC_947',{play:(s,p,q,t,c,u)=>both(p,q).forEach(v=>{if(v!==u)buff(s,v,-1,-1)}),death:(s,p,q)=>both(p,q).forEach(v=>buff(s,v,1,1))});
 play('WW_398',(s,p)=>{const n=p.hand.length;p.deck.push(...p.hand);p.hand=[];p.follow=[];p.tide=[];shuffleDeck(s,p,n,'hand');draw(s,p,n)});
 death('BAR_072',(s,p)=>summon(s,p,demon));
 play('BRM_034',(s,p,q,t)=>damage(s,t,5),handDragon);
 play('CFM_668',(s,p,q,t,c,u)=>batch(s,p,card(u.id),2));
 death('EDR_110',(s,p,q,u)=>damage(s,pickOne(s,crew(q)),1,u));
 reg('GDB_860',{burst:(s,p,q,u)=>buff(s,u,u.atk,0)});
 reg('LOOT_161',{target:'ally',play:copyTarget,death:(s,p,q,u)=>{if(u.eaten)batch(s,p,card(u.eaten),2)}});
 death('MIS_314',(s,p)=>bound(3,()=>summon(s,p,randomMinion(s,1))));
 death('REV_251',(s,p,q)=>destroy(s,pickOne(s,crew(q))));
 play('TIME_048',(s,p,q,t,c,u)=>buff(s,u,0,p.turns));
 play('TIME_051',(s,p,q,t,c,u)=>buff(s,u,u.atk,0));
 play('TIME_720',(s,p,q,t,c,u)=>buff(s,u,0,u.hp));
 death('TLC_468',(s,p)=>{summon(s,p,slimeA);summon(s,p,slimeB)});
 end('TOY_820',(s,p,q,u)=>destroy(s,pickOne(s,both(p,q).filter(v=>v.atk<u.atk))));
 play('TOY_894',swapStats(true,false),'unit');
 reg('WORK_042',{target:'ally',play:copyTarget,end:(s,p,q,u)=>{if(u.eaten)summon(s,p,card(u.eaten))}});
 reg('GDB_322',{burst:(s,p,q,u)=>bubble(s,u)});
 reg('GDB_330',{burst:(s,p,q,u)=>{const t=pickOne(s,crew(q));if(t)strike(s,u,t)}});
 reg('GDB_463',{burst:(s,p)=>drawWhere(s,p,c=>hasType(c,'德莱尼'))});
 reg('GDB_310',{flags:{spellPower:1},burst:(s,p)=>bound(2,()=>drawWhere(s,p,c=>c.type==='spell'))});
 play('TOY_896',swapStats(true,true),'unit');
 play('ICC_705',(s,p,q,t)=>{buff(s,t,4,4);guard(s,t)},'ally');
 play('VAC_934',(s,p,q,t,c,u)=>damage(s,u,10,u));
 death('GDB_331',(s,p)=>batch(s,p,stone,2));
 end('EDR_453',(s,p,q,u)=>{const t=pickOne(s,crew(q));if(t)strike(s,u,t,true)});
 // Choice effects use the same serializable queue as card discovery.
 const choices=['嘲讽','剧毒','+1/+1','+3攻击力','圣盾','亡语：召唤两个1/1的植物','扰魔','风怒','直到下回合潜行'];
 choices.forEach((name,i)=>token(2020+i,name,0,0,[],{text:rules[name]||name},0));
 token(2029,'植物',1,1);
 for(const [idx,code] of ['TLC_242','TLC_245','TLC_246'].entries()){
   play(code,(s,p,q,t,c,u)=>discover(s,p,[0,1,2].map(n=>2020+idx*3+n),{target:u.uid,title:'选择强化',mode:'buff'}));
 }
 reg('DINO_430',{
   play:(s,p,q,t,c,u)=>discover(s,p,generatedCards(p,v=>v.hp&&v.rarity===3&&hasType(v,'野兽')),{target:u.uid,title:'发现一只传说野兽',mode:'beast'}),
   death:(s,p,q,u)=>{if(u.beast)summon(s,p,card(u.beast))}
 });
 play('GDB_461',(s,p)=>{if(p.lastDraenei)give(s,p,card(p.lastDraenei))});
 play('GDB_720',(s,p)=>{p.draeneiAtk=(p.draeneiAtk||0)+2;p.draeneiHp=(p.draeneiHp||0)+1});
 play('GDB_861',(s,p)=>{p.draeneiRush=true;p.draeneiHp=(p.draeneiHp||0)+2});
 play('TLC_106',(s,p,q)=>shuffle(p.graves.slice(),s).slice(0,5).forEach(v=>rattle(s,p,q,{...v})));
 death('TIME_103',(s,p)=>[...new Set(p.history.map(id=>printId(originalId(id))))].forEach(id=>drawWhere(s,p,c=>sameCard(c,id))));
 death('TOY_893',(s,p,q,u)=>{const n=(u.layer||0)+1;if(card(u.id).hp>n){const v=summon(s,p,card(u.id));if(v){v.layer=n;buff(s,v,-n,-n)}}});
 end('TLC_254',(s,p)=>{
   const left=crew(p).filter(u=>card(u.id).tribes.length);
   for(const type of shuffle(tribes.filter(t=>t!=='全部'),s)){
     const options=left.filter(u=>belongs(u,type)).sort((a,b)=>card(a.id).tribes.length-card(b.id).tribes.length);
     if(!options.length)continue;
     const chosen=pickOne(s,options.filter(u=>card(u.id).tribes.length===card(options[0].id).tribes.length));
     buff(s,chosen,1,1);left.splice(left.indexOf(chosen),1);
   }
 });
 for(const code of ['VAC_441','VAC_532','VAC_463','TOY_943','TOY_878','SW_073'])reg(code);
 const soldier=token(2030,'士兵',1,1);
 const pterosaur=token(2031,'翼手龙',3,3,['野兽'],{},3);
 const beast=token(2032,'野兽',8,8,['野兽'],{},8);
 reg('GDB_321');reg('EDR_849');
 death('TLC_465',vine);
 death('TOY_814',(s,p)=>bound(5,()=>bonus(s,summon(s,p,soldier))));
 play('GDB_450',(s,p,q,t,c,u)=>{p.nextBonuses=[bonus(s,u),bonus(s,u)].filter(Boolean)});
 death('TLC_831',(s,p,q)=>{
   const v=summon(s,p,pterosaur);if(!v)return;
   for(const t of both(p,q))if(t!==v){buff(s,t,0,-1);buff(s,v,0,1)}
 });
 play('VAC_421',(s,p,q)=>{
   const foes=crew(q),v=summon(s,q,beast);if(!v)return;
   for(const t of foes)if(alive(v)&&alive(t))strike(s,v,t);
 });
 reg('TIME_064');
 play('LOOT_516',(s,p,q,t)=>{
   if(!t)return;
   const c=card(t.id),base=originalId(t.id);
   if(c.golden||t.id<0&&!isCollectionCopy(t.id)){give(s,p,c);return}
   const copy=card(isCollectionCopy(t.id)?modifyCard(c,{foil:true}):t.id%8192>=8000?t.id+extendedFoil:t.id-base+foilId(base));
   give(s,p,copy||c);
 },'ally');
 // The five breaks are separate minions. A fresh copy of a cracked shell
 // retains the stage printed on that token.
 token(2044,'凯洛斯',20,20,['野兽'],{rarity:3},10);
 for(let i=0;i<4;i++)token(2040+i,'凯洛斯的蛋',0,3,[],{rarity:3,
   text:i===3?'亡语：召唤20/20的凯洛斯。':'亡语：蛋壳继续开裂。还需破壳'+(4-i)+'次。'},3,{death:(s,p)=>summon(s,p,2041+i)});
 death('DINO_410',(s,p)=>summon(s,p,2040));
 token(2045,'厄祖玛特的触须',1,3,['野兽']);
 death('TID_711',(s,p,q)=>{
   const n=crew(p).filter(v=>(card(v.id).baseId||v.id)===2045).length;
   shuffle(crew(q),s).slice(0,n).forEach(t=>destroy(s,t));
 });
 for(const side of [0,1])token(2046+side,'菲兹尔的照片',0,0,[],{text:'取回拍照时的手牌。每局限一次。',rarity:3},2,{
   play:(s,p)=>{if(p.developed)return;p.developed=true;for(const id of s.p[side].photo||[])give(s,p,id)}
 });
 play('ETC_113',(s,p)=>{
   if(p.photo)return;
   p.photo=p.hand.slice();p.deck.push(2046+p.side);shuffleDeck(s,p);
 });
 const clues=['哪张牌在对手的起手牌中？','哪张牌现在在对手手中？','哪张牌现在在对手的牌库中？'];
 function clue(s,p,q,answers){
   const i=answers.length,src=[q.opening,q.hand,q.deck][i],yes=pickOne(s,src);
   if(!yes){log(s,'clue',p.side,'没有可供推理的线索');return}
   const distractors=shuffle([...new Set([...q.opening,...q.hand,...q.deck,...q.history])].filter(n=>!src.includes(n)),s);
   discover(s,p,[yes,...distractors.slice(0,2)],{title:clues[i],mode:'clue',answers,yes});
 }
 play('REV_022',(s,p,q)=>clue(s,p,q,[]));
 hooks.choose.push((s,p,ch,c)=>{
   if(ch.mode!=='clue')return false;
   if(c.id!==ch.yes){log(s,'clue',p.side,'推理错误，调查结束');return true}
   const a=[...ch.answers,c.id];
   if(a.length===3)for(const id of a)give(s,p,opponentCopy(id));
   else clue(s,p,s.p[1-p.side],a);
   return true;
 });
}
const titanBase=byCode('TLC_452'),titanOptions=[];
function rollTitan(s,p,all){
 if(!titanOptions.length)return;
 for(let i=0;i<p.hand.length;i++){
   const face=card(p.hand[i]);if(face?.code!=='TLC_452'||face.titanEffect&&!all)continue;
   const option=pickOne(s,titanOptions.filter(c=>c.titanEffect!==face.titanEffect));
   const patch={setAtk:face.atk,setHp:face.hp};
   if(face.costSet)patch.setCost=face.cost;else patch.cost=face.costDelta||0;
   for(const key of extraKeys)if(face[key])patch[key]=true;
   p.hand[i]=modifyCard(face.golden?foilId(option.id):option.id,patch);
 }
}
{
 const mage={jobs:['法师']};
 const secret=(id,code,name,text)=>token(id,name,0,0,[],{...mage,code,secret:true,text:'奥秘：'+text},3,{
   can:(s,p)=>canSet(p,id),play:(s,p)=>setSecret(s,p,id)
 });
 secret(2498,'EX1_287','法术反制','当你的对手施放一个法术时，反制该法术。');
 secret(2499,'EX1_289','寒冰护体','当你的英雄受到攻击时，获得8点护甲值。');
 token(2492,'亡灵',3,3,['亡灵'],{guard:true,reborn:true},3);
 token(2493,'岩石元素',2,2,['元素'],{guard:true},2);
 token(2494,'地狱火',6,6,['恶魔'],{},6);
 token(2495,'混乱触须',1,1,[],{text:'战吼：随机施放一个法力值消耗为（1）的法术。（会不断升级！）'},1,{
   play:(s,p)=>{
     p.tentacles=Math.min(10,(p.tentacles||0)+1);
     playFree(s,p,pickOne(s,cards.filter(v=>v.type==='spell'&&v.cost===p.tentacles&&!v.quest)));
   }
 });
 reg('TLC_452');
 const skill=(i,text,play,target=null)=>{
   const id=2461+titanOptions.length;
   const c={...titanBase,id,sourceId:titanBase.id,mechanics:['BATTLECRY'],text:'战吼：'+text,titanEffect:i,target};
   if(catalog[id])throw Error('欧斯克编号冲突 '+id);
   catalog[id]=c;effects[id]={play,target};titanOptions.push(c);
 };
 const remove=(s,u)=>{
   if(!alive(u)||u.uid<2)return;
   const p=s.p[u.side];p.board=p.board.filter(v=>v.uid!==u.uid);
   log(s,'banish',p.side,nameOf(u)+'被移出对战',{id:u.id,target:u.uid});
 };
 skill(1,'消灭一个敌方随从。本随从和你的英雄获得其生命值。',(s,p,q,t,c,u)=>{
   if(!t)return;const n=t.hp;destroy(s,t);buff(s,u,0,n);p.maxHp+=n;p.hp+=n;p.hpChangeTurn=s.turn;
 },'enemy');
 skill(2,'你的下一个法术法力值消耗减少（3）点且拥有法术伤害+3。',(s,p)=>{p.titanDiscount=(p.titanDiscount||0)+3;p.nextSpellPower=(p.nextSpellPower||0)+3});
 skill(3,'召唤两个3/3并具有嘲讽和复生的亡灵。',(s,p)=>{summon(s,p,2492);summon(s,p,2492)});
 skill(4,'发现一张亡语随从牌，其法力值消耗减少（3）点。',(s,p)=>discover(s,p,pool(p,c=>c.hp&&c.mechanics?.includes('DEATHRATTLE')).map(c=>modifyCard(c,{cost:-3}))));
 skill(5,'使你手牌中的所有随从牌的法力值消耗减少（2）点。',(s,p)=>p.hand.forEach((id,i)=>{if(card(id).hp)modifyHand(s,p,i,{cost:-2})}));
 skill(6,'召唤四个2/2并具有嘲讽的元素。',(s,p)=>{for(let i=0;i<4;i++)summon(s,p,2493)});
 skill(7,'抽牌直到手牌数量达到上限。',(s,p)=>draw(s,p,10-p.hand.length));
 skill(8,'为你的英雄恢复所有生命值。',(s,p)=>heal(s,p,p.maxHp));
 skill(9,'复原你的法力水晶。',(s,p)=>{p.mana=p.maxMana});
 skill(13,'造成5点伤害。',(s,p,q,t,c,u)=>damage(s,t,5,u),'any');
 skill(14,'随机施放1个法师奥秘。',(s,p)=>setSecret(s,p,pickOne(s,[2498,2499].filter(id=>canSet(p,id)))));
 skill(15,'下个回合，敌方卡牌的法力值消耗增加（1）点。',(s,p,q)=>{q.bTaxAll=(q.bTaxTurn===s.turn+1?q.bTaxAll||0:0)+1;q.bTaxTurn=s.turn+1});
 skill(16,'将所有敌方随从的攻击力和生命值变为2。',(s,p,q)=>crew(q).forEach(v=>{v.atk=v.hp=v.maxHp=2;v.tempAtk=0}));
 skill(17,'使你的其他随从获得+2/+2。',(s,p,q,t,c,u)=>crew(p).forEach(v=>{if(v!==u)buff(s,v,2,2)}));
 skill(18,'抽两张随从牌。将其攻击力，生命值和法力值消耗变为2。',(s,p)=>{for(let i=0;i<2;i++)drawModified(s,p,c=>c.hp,{setAtk:2,setHp:2,setCost:2})});
 skill(19,'选择一个非泰坦随从，召唤一个具有+2/+2的复制。',(s,p,q,t)=>{
   if(!alive(t))return;
   const v=summon(s,p,t.id);if(!v)return;
   Object.assign(v,t,{uid:v.uid,side:p.side,attacks:0,ready:!!(t.haste||t.rush),fresh:true});buff(s,v,2,2);
 },'unit');
 skill(20,'随机召唤一个法力值消耗为（6）的随从。使其获得嘲讽和吸血。',(s,p)=>{
   const v=summon(s,p,pickOne(s,cards.filter(x=>x.hp&&x.cost===6)));if(v)v.guard=v.lifesteal=true;
 });
 skill(21,'选择两个敌方随从，将其移出对战。',(s,p,q,t)=>{
   if(!t)return;remove(s,t);
   const more=crew(q).filter(v=>validTarget(p,v,false));
   selectUnit(s,p,more,{titanRemove:true,title:'选择第二个移出对战的随从'});
 },'enemy');
 skill(22,'获得+2/+1。随机对一个敌人造成4点伤害。',(s,p,q,t,c,u)=>{buff(s,u,2,1);damage(s,pickOne(s,enemies(q)),4,u)});
 skill(23,'获得+1/+2。抽一张牌。',(s,p,q,t,c,u)=>{buff(s,u,1,2);draw(s,p)});
 skill(24,'获得+3生命值和扰魔。',(s,p,q,t,c,u)=>{buff(s,u,0,3);u.elusive=true});
 skill(26,'对另一个随从造成20点伤害。',(s,p,q,t,c,u)=>damage(s,t,20,u),'unit');
 skill(27,'对所有敌人造成3点伤害，为所有友方角色恢复6点生命值。',(s,p,q,t,c,u)=>{for(const v of enemies(q))damage(s,v,3,u);for(const v of enemies(p))heal(s,v,6)});
 skill(28,'召唤两个6/6的地狱火。',(s,p)=>{summon(s,p,2494);summon(s,p,2494)});
 skill(29,'将所有其他随从送入扭曲虚空。',(s,p,q,t,c,u)=>{for(const v of [...crew(p),...crew(q)])if(v!==u)remove(s,v)});
 skill(30,'获得+5生命值。使你的英雄获得5点护甲值。',(s,p,q,t,c,u)=>{buff(s,u,0,5);armor(s,p,5)});
 skill(31,'获得+5攻击力。在本回合中，使你的英雄获得+5攻击力。',(s,p,q,t,c,u)=>{buff(s,u,5,0);tempAttack(s,p,5)});
 skill(32,'获得+2/+2。抽一张武器牌。',(s,p,q,t,c,u)=>{buff(s,u,2,2);drawWhere(s,p,x=>x.type==='weapon')});
 skill(33,'用1/1的混乱触须填满你的手牌。',(s,p)=>{while(p.hand.length<10)give(s,p,2495)});
 skill(34,'迫使每个敌方随从分别随机攻击一个敌方随从。',(s,p,q)=>{
   for(const v of shuffle(crew(q),s))if(alive(v))strike(s,v,pickOne(s,crew(q).filter(t=>t!==v)));
 });
 skill(35,'夺取一个敌方随从的控制权。',(s,p,q,t)=>{
   if(!alive(t)||!openSlots(p))return;q.board=q.board.filter(v=>v!==t);t.side=p.side;t.fresh=true;t.ready=!!(t.haste||t.rush);t.attacks=0;p.board.push(t);
 },'enemy');
 hooks.choose.push((s,p,ch)=>{if(!ch.titanRemove)return false;remove(s,entity(s,ch.uid));return true});
 hooks.cost.push((s,p,c,n)=>c.type==='spell'?n-(p.titanDiscount||0):n);
 hooks.start.push((s,p)=>rollTitan(s,p,true));
 token(2496,'魔法智慧之球',0,0,[],{...mage,type:'weapon',durability:6,text:'在你的回合结束时，施放一个有用的法师法术。失去1点耐久度。'},3);
 reg('TOY_373',{play:(s,p)=>equipWeapon(s,p,2496)});
 token(2497,'绵羊',1,1,['野兽']);
 token(2983,'镜像',0,2,[],{guard:true});
 const spell=(id,name,cost,spellSchool,text,target,play)=>token(id,name,0,0,[],{...mage,spellSchool,text},cost,{target,play});
 spell(2984,'变形术',4,'ARCANE','将一个随从变形成为一只1/1的绵羊。','unit',(s,p,q,t)=>transform(s,t,card(2497)));
 spell(2985,'奥术飞弹',1,'ARCANE','造成3点伤害，随机分配到所有敌人身上。',null,(s,p,q)=>{
   for(let i=sd(p,3);i>0;i--)damage(s,pickOne(s,enemies(q)),1);
 });
 spell(2986,'镜像',1,'ARCANE','召唤两个0/2并具有嘲讽的随从。','space',(s,p)=>{summon(s,p,2983);summon(s,p,2983)});
 spell(2987,'寒冰箭',2,'FROST','对一个角色造成3点伤害，并使其冻结。','any',(s,p,q,t)=>{damage(s,t,sd(p,3));freeze(s,t)});
 spell(2988,'烈焰风暴',7,'FIRE','对所有敌方随从造成5点伤害。',null,(s,p,q)=>{const n=sd(p,5);for(const v of crew(q))damage(s,v,n)});
 // The 10 published spells are fixed. A local estimate of usefulness
 // determines eligibility, then a seeded roll chooses one useful option.
 function wisdom(s,p,q){
   const eligible=[],foes=crew(q),targets=foes.filter(v=>validTarget(p,v,true));
   const fire=byCode('CS2_029'),bolt=card(2987),life=q.hp+q.armor;
   const add=(c,t=null)=>eligible.push([c,t]),power=c=>spellDamage(p,c);
   const face=validTarget(p,q,true);
   if(face&&life<=6+power(fire))add(fire,q);
   if(face&&life<=3+power(bolt))add(bolt,q);
   if(!eligible.length){
     if(p.hand.length<=6&&p.deck.length>=2)add(byCode('CS2_023'));
     if(openSlots(p)&&foes.some(v=>v.atk))add(2986);
     for(const id of [2498,2499])if(canSet(p,id))add(id);
     if(foes.length>=2)add(byCode('CS2_028'));
     if(foes.length>=2&&foes.some(v=>v.hp<=5+power(card(2988))))add(2988);
     if(foes.some(v=>v.hp<=1||v.shield))add(2985);
     const threats=targets.filter(v=>v.atk>=5||v.hp>=6||hasRattle(v));
     if(threats.length)add(2984,pickOne(s,threats));
     for(const [spell,n] of [[fire,6],[bolt,3]]){
       const good=targets.filter(v=>v.atk&&v.hp<=n+power(spell)&&!v.shield);
       if(good.length)add(spell,pickOne(s,good));
       else if(face&&!foes.length)add(spell,q);
     }
   }
   const [c,t]=pickOne(s,eligible)||[2985,null];
   playFree(s,p,c,true,t);
 }
 hooks.end.push((s,p,q)=>{
   const w=p.weapon;if(!sameCard(w?.id,2496))return;
   for(let i=has(p,'TIME_064')?2:1;i&&p.weapon===w&&s.phase==='battle';i--){
     wisdom(s,p,q);if(p.weapon===w)spendWeapon(s,p);
   }
 });
}
// Fixed Legacy pools for the three supplied Travel Tours. These companion
// cards exist only as generated cards, never as new independent draft picks.
const tourExtravagant=[2660,2661,2662,2663,2664,2665,2666,2667,2668,2669,2670,2671,2672,2673,2674,2675,2676,byCode('EX1_572').id,byCode('EX1_105').id];
{
 const spell=(id,name,job,cost,school,text,target,play)=>token(id,name,0,0,[],{jobs:[job],spellSchool:school,text},cost,{target,play});
 const steal=(s,p,q,t)=>{
   if(!alive(t)||!openSlots(p))return;
   q.board=q.board.filter(v=>v!==t);t.side=p.side;t.fresh=true;t.attacks=0;t.ready=!!(t.rush||t.haste);p.board.push(t);
 };
 const menu=(s,p,k,title,n,u)=>discover(s,p,[n,n+1],{mode:'buff',aBoth:true,title,tourChoice:k,tourUid:u?.uid});
 spell(2660,'暗影步','潜行者',0,'SHADOW','将一个友方随从移回你的手牌，它的法力值消耗减少（2）点。','ally',(s,p,q,t)=>{
   p.board=p.board.filter(v=>v!==t);give(s,p,modifyCard(t.id,{cost:-2}),true,t.uid);
 });
 token(2661,'寒冰屏障',0,0,[],{code:'EX1_295',secret:true,jobs:['法师'],spellSchool:'FROST',text:'奥秘：当你的英雄将要承受致命伤害时，防止这些伤害并在本回合中获得免疫。'},3,{
   can:(s,p)=>canSet(p,2661),play:(s,p)=>setSecret(s,p,2661)
 });
 token(2662,'土元素',7,9,['元素'],{jobs:['萨满祭司'],guard:true,text:'嘲讽。过载：（2）'},5,{play:(s,p)=>{p.overload+=2}});
 spell(2663,'滋养','德鲁伊',5,'NATURE','抉择：获得两个法力水晶；或者抽三张牌。',null,(s,p)=>menu(s,p,'mana','滋养 · 抉择',2680));
 spell(2664,'疾跑','潜行者',5,null,'抽四张牌。',null,(s,p)=>draw(s,p,4));
 token(2665,'凯恩·血蹄',5,5,[],{rarity:3,guard:true,text:'嘲讽。亡语：召唤一个5/5的贝恩·血蹄。'},6,{death:(s,p)=>summon(s,p,2677)});
 spell(2666,'圣疗术','圣骑士',6,'HOLY','恢复8点生命值，抽三张牌。','any',(s,p,q,t)=>{heal(s,t,8);draw(s,p,3)});
 token(2667,'希尔瓦娜斯·风行者',5,5,['亡灵'],{rarity:3,text:'亡语：随机夺取一个敌方随从的控制权。'},6,{death:(s,p,q)=>steal(s,p,q,pickOne(s,crew(q)))});
 token(2668,'知识古树',7,7,[],{jobs:['德鲁伊'],text:'抉择：抽两张牌；或者恢复7点生命值。'},7,{play:(s,p)=>menu(s,p,'knowledge','知识古树 · 抉择',2682)});
 token(2669,'大法师安东尼达斯',5,7,[],{jobs:['法师'],rarity:3,text:'每当你施放一个法术，将一张火球术置入你的手牌。'},7,{beforeSpell:(s,p)=>give(s,p,byCode('CS2_029'))});
 token(2670,'血吼',7,0,[],{jobs:['战士'],type:'weapon',durability:1,text:'攻击随从不会消耗耐久度，改为降低1点攻击力。'},7);
 hooks.weaponAttack.push((s,p,q,w,t)=>{
   if(!sameCard(w.id,2670)||t.uid<2)return;
   if(w.atk>0){w.atk--;p.atk=Math.max(0,p.atk-1)}return false;
 });
 token(2671,'娜塔莉·塞林',7,1,[],{jobs:['牧师'],rarity:3,text:'战吼：消灭一个随从并获得其生命值。'},7,{
   target:'unit',play:(s,p,q,t,c,u)=>{if(t){buff(s,u,0,t.hp);destroy(s,t)}}
 });
 token(2672,'塞纳留斯',5,8,[],{jobs:['德鲁伊'],rarity:3,text:'抉择：使你的所有其他随从获得+2/+2；或者召唤两个2/2并具有嘲讽的树人。'},8,{
   play:(s,p,q,t,c,u)=>menu(s,p,'cenarius','塞纳留斯 · 抉择',2684,u)
 });
 token(2673,'加拉克苏斯大王',0,0,[],{type:'hero',armor:5,jobs:['术士'],rarity:3,heroSkill:{name:'地狱火！',text:'召唤一个6/6的地狱火。',target:'space',cost:2},text:'战吼：装备一把3/8的血怒。'},8,{
   play:(s,p)=>equipWeapon(s,p,{name:'血怒',atk:3,durability:8}),skill:(s,p)=>summon(s,p,2494)
 });
 token(2674,'炎魔之王拉格纳罗斯',8,8,['元素'],{rarity:3,text:'无法攻击。在你的回合结束时，随机对一个敌人造成8点伤害。'},8,{
   end:(s,p,q,u)=>damage(s,pickOne(s,enemies(q)),8,u)
 });
 hooks.summon.push((s,p,q,u)=>{if(sameCard(u.id,2674))u.cantAttack=true});
 token(2675,'提里奥·弗丁',8,8,[],{jobs:['圣骑士'],rarity:3,guard:true,shield:true,text:'圣盾，嘲讽。亡语：装备一把5/3的灰烬使者。'},8,{death:(s,p)=>equipWeapon(s,p,{name:'灰烬使者',atk:5,durability:3})});
 const mind=spell(2676,'精神控制','牧师',9,'SHADOW','夺取一个敌方随从的控制权。','enemy',steal);
 effects[mind.id].can=(s,p)=>openSlots(p)>0;
 token(2677,'贝恩·血蹄',5,5,[],{rarity:3},5);
 token(2678,'树人',2,2,[],{guard:true},1);
 ['获得两个法力水晶','抽三张牌','抽两张牌','恢复7点生命值','其他友方随从获得+2/+2','召唤两个嘲讽树人'].forEach((text,i)=>token(2680+i,text,0,0,[],{text},0));
 hooks.choose.push((s,p,ch,c)=>{
   if(!ch.tourChoice)return false;
   switch(c.id){
     case 2680:p.maxMana=Math.min(p.cap,p.maxMana+2);p.mana=Math.min(p.maxMana,p.mana+2);break;
     case 2681:draw(s,p,3);break;
     case 2682:draw(s,p,2);break;
     case 2683:{
       const q=s.p[1-p.side],targets=[p,...crew(p),q,...crew(q)].filter(v=>validTarget(p,v,false));
       selectUnit(s,p,targets,{title:'选择恢复生命值的角色',ancientHeal:true});break;
     }
     case 2684:crew(p).forEach(v=>{if(v.uid!==ch.tourUid)buff(s,v,2,2)});break;
     case 2685:summon(s,p,2678);summon(s,p,2678);break;
   }
   return true;
 });
 token(2686,'我方英雄',0,0,[],{text:'恢复7点生命值。'},0);
 token(2687,'对方英雄',0,0,[],{text:'恢复7点生命值。'},0);
 hooks.choose.push((s,p,ch,c)=>{
   if(!ch.ancientHeal)return false;
   heal(s,entity(s,ch.uid),7,{side:p.side});
   return true;
 });
}
/*JOBS*/
/*QUESTS*/
// Playing a card generates one miniature regardless of battlecry repeats.
for(const [code,id] of Object.entries({
 TOY_307:2071,TOY_312:2072,TOY_340:2055,TOY_341:2079,TOY_351:2300,
 TOY_375:2162,TOY_380:2164,TOY_501:2982,TOY_513:2302,TOY_521:2249,
 TOY_601:2074,TOY_604:2252,TOY_652:2509,TOY_801:2404,TOY_811:2210,
 TOY_813:2247,TOY_828:2506,TOY_915:2301
})){
 const base=byCode(code),mini=card(id);
 if(!base?.playable||!mini)continue;
 base.miniId=id;mini.miniature=true;mini.jobs=base.jobs;mini.tribes=base.tribes;
}
// The three printed tours draw independently with replacement. The separate
// Wish chooses three local suggestions using only visible information.
const tours=[tourModest,tourExtravagant,tourHectic];
if(tourModest.length===21&&tourHectic.length===19){
 const tripNames=['简便之行','奢华之行','紧凑之行'],tourText=['影响敌方战场','消耗大量法力值','对敌方英雄造成伤害'];
 const options=tours.map((ids,i)=>token(2690+i,tripNames[i],0,0,[],{text:'随机获取2张可能会'+tourText[i]+'的卡牌。'},0));
 reg('WORK_027',{play:(s,p)=>discover(s,p,options,{mode:'buff',trip:true,title:'选择一条旅行路线'})});
 hooks.choose.push((s,p,ch,c)=>{
   if(!ch.trip)return false;
   const a=tours[c.id-2690];for(let i=0;i<2;i++)give(s,p,pickOne(s,a));
   return true;
 });
 const wish=(s,p,q)=>{
   const hp=q.hp+q.armor,foes=crew(q),allies=crew(p),usable=foes.filter(v=>validTarget(p,v,true));
   const strikes={'闪电箭':3,'灵魂之火':4,'刺骨':4,'寒冰箭':3,'心灵震爆':5,'熔岩爆裂':5,'火球术':6,'致死打击':p.hp<=12?6:4,'炎爆术':10,'奉献':2};
   const danger=foes.reduce((n,v)=>n+(v.frozen?0:v.atk),q.weapon?.atk||0);
   const soon=danger>=p.hp+p.armor||p.hp<=10;
   const ranked=tours.flatMap((a,i)=>a.map(id=>{
     const c=card(id),cost=c.cost,n=c.name,afford=cost<=p.mana;
     let score=rng(s)*1.4+(afford?5+cost*.18:cost<=p.maxMana+1?1:-2);
     if(!i){
       const area=[2631,2633,2634,2636,2637,2640,2643,2644,2645,2646,2988,byCode('CS2_028').id].includes(id);
       score+=foes.length?(area?foes.length*2:usable.length?Math.max(...usable.map(v=>v.atk+v.hp))*.25:-6):-12;
       if(soon&&foes.length>0)score+=3;
       if(id===2630)score+=q.weapon?6:-10;
       if([2632,2640].includes(id)&&!foes.some(v=>v.atk>=5))score-=15;
       if([2641,2631].includes(id)&&!allies.length)score-=6;
       if(id===2638&&!usable.some(v=>v.atk<=3))score-=8;
     }else if(i===1){
       if(id===2661)score+=soon&&canSet(p,c)?12:-6;
       else if([2663,2664,2666,2668].includes(id))score+=p.hand.length<=4&&p.deck.length>=4?6:-6;
       else if([2671,2676].includes(id))score+=foes.length?3:-10;
       else if([2662,2665,2675].includes(id))score+=soon?7:2;
       else if(id===2660)score+=allies.some(v=>battlecry(card(v.id)))?1:-10;
       else score+=cost*.35;
     }else{
       const hit=strikes[n]?strikes[n]+spellDamage(p,c):c.haste&&!hasGuard(q)?c.atk*attackCount(c):0;
       if(hit>0&&hit>=hp&&afford&&!q.immune&&!q.shield)score+=100;
       else if(hit)score+=hp<=12?hit:2;
       else score+=allies.length>=3?3:-5;
     }
     if(c.hp&&!openSlots(p))score-=12;
     return {id,i,score};
   })).sort((a,b)=>b.score-a.score);
   const chosen=[];
   for(const row of ranked){
     if(chosen.filter(v=>v.i===row.i).length>=2)continue;
     chosen.push(row);if(chosen.length===3)break;
   }
   discover(s,p,chosen.map(v=>v.id),{title:'许下愿望 · 选择一张牌'});
 };
 reg('TOY_700t9t2',{play:wish});
 if(byCode('ULD_003'))reg('ULD_003',{play:(s,p,q)=>{if(singletonLibrary(p))wish(s,p,q)}});
}
for(const c of cards)if(c.spellSchool==='FIRE'&&!c.payloadKind)c.payloadKind='spellBonus';
if(!card(2200))token(2200,'白银之手新兵',1,1);
// The immutable form ids also let a replay or a new process recover a
// traded or forged card without a mutable table of hand objects.
{
 const forms=['TOY_509','TOY_880','TOY_802','YOG_502','TTN_477','TTN_430','TTN_302'];
 for(const code of forms){
   const c=byCode(code);if(!c?.playable)continue;
   let next=2830+Math.min(forms.indexOf(code),3)*45+Math.max(forms.indexOf(code)-3,0);
   let previous=c;
   if(c.tradeable&&c.text.includes('交易后升级')){
     for(let n=1;n<=45;n++){
       const id=next++,text=c.text.replace('1',String(n+1));
       const copy=catalog[id]={...c,id,trades:n,sourceId:c.id,text};
       effects[id]=effects[c.id];previous.tradedId=id;previous=copy;
     }
   }
   if(c.forgeable&&!c.forgedId){
     const id=next++;
     catalog[id]={...c,id,sourceId:c.id,forged:true,forgeable:false,text:c.text.replace('锻造：','已锻造：')};
     c.forgedId=id;effects[id]=effects[c.id];
   }
 }
}
installCollectionPowers();
installCollectionEffects();
installStandardSpells();
/*TOKEN_FACES*/
// Complete the new catalogue after all registries have loaded. Resolve reprints
// to their original implementation, keeping the supplied cost and printed identity.
for(const c of library){
 const base=c.code.startsWith('CORE_')&&byCode(c.code.slice(5));
 if(!c.playable&&base?.playable&&base.name===c.name&&base.type===c.type){
   c.sourceId=base.id;reg(c.code,effects[base.id])
 }
 if(!c.playable)reg(c.code,{});
 if(c.forgeable){
   const next=c.links.map(byCode).find(t=>t?.forged&&t.name===c.name);
   if(next){
     c.forgedId=next.id;next.sourceId=c.id;
     if(!next.playable){reg(next.code,effects[c.id]);next.forged=true}
   }
 }
}
cards.splice(0,cards.length,...library.filter(c=>c.group==='选牌'));
// Stable cosmetic variants are separate from both draft and discovery pools.
for(const base of Object.values(catalog))if(base.playable&&(base.id<5000||extendedPrint(base.id))){
 const id=foilId(base.id);
 catalog[id]={...base,id,baseId:base.id,golden:true};
 effects[id]=effects[base.id];
}

const jobs=['法师','猎人','战士','圣骑士','潜行者','萨满祭司','德鲁伊','术士','牧师','恶魔猎手','死亡骑士'];
const poolCache=new Map();
function runes(ids){
 const values=[0,0,0];
 for(const id of ids){
   const need=card(id)?.runes;if(!need)continue;
   for(let i=0;i<3;i++)values[i]=Math.max(values[i],need[i]);
 }
 return values;
}
const validRunes=values=>values[0]+values[1]+values[2]<=3;
const fitsRunes=(base,c)=>Math.max(base[0],c.runes[0])+Math.max(base[1],c.runes[1])+Math.max(base[2],c.runes[2])<=3;
const jobMatch=(c,job)=>(!c.only||c.only.includes(job))&&(c.jobs.includes('中立')||c.jobs.includes(job));
function bundle(id,job){
 const c=card(id);
 if(!c||job&&!jobMatch(c,job))return [];
 if(c.draft!=='传说主牌')return [id];
 const rest=draftData.classTeams?.[c.code]?.[job]||draftData.teams[c.code];if(!rest)return [];
 const ids=[id,...rest.map(code=>byCode(code).id)];
 if(job&&ids.some(n=>!jobMatch(card(n),job)))return [];
 return ids;
}
function readyTeam(c,job){
 const ids=bundle(c.id,job);
 if(c.code==='EDR_888'&&!imbueJobs.includes(job))return false;
 return ids.length>=4&&ids.every(id=>card(id).playable)&&validRunes(runes(ids));
}
function draftPool(job){
 if(!poolCache.has(job)){
   const eligible=pool({job}),legend=eligible.filter(c=>c.draft==='传说主牌'&&readyTeam(c,job)),ordinary=eligible.filter(c=>c.draft==='常规选牌'&&c.rarity<3);
   poolCache.set(job,{legend,ordinary,cls:ordinary.filter(c=>c.jobs.includes(job)),neutral:ordinary.filter(c=>c.jobs.includes('中立'))});
 }
 return poolCache.get(job);
}
function offer(deckIds=[],rand=null,job='法师'){
 const {legend,ordinary,cls,neutral}=draftPool(job),a=[];
 if(!deckIds.length){
   const own=legend.filter(c=>c.jobs.includes(job));
   if(own.length&&rng(rand)<.8)a.push(pickOne(rand,own).id);
   for(const c of shuffle(legend.slice(),rand))if(a.length<3&&!a.includes(c.id))a.push(c.id);
   return shuffle(a,rand);
 }
 const required=job==='死亡骑士'?runes(deckIds):null;
 const weights=[.96,1.2,1.35,1.1,1,1,.75,.5,.36,.3,.17];
 for(let i=0;i<3;i++){
   const selectJob=i===0||i===2&&rng(rand)<.3;
   const ok=c=>!a.includes(c.id)&&(!required||fitsRunes(required,c));
   let options=(selectJob?cls:neutral).filter(ok);
   if(!options.length)options=ordinary.filter(ok);
   if(!options.length)return a;
   const weight=c=>(c.rarity===2?.78:1)*(weights[c.cost]||.14);
   let r=rng(rand)*options.reduce((n,c)=>n+weight(c),0);
   a.push((options.find(c=>(r-=weight(c))<=0)||options[0]).id);
 }
 return shuffle(a,rand);
}
// A draft values a card's actual role separately from its printed cost. A
// two-mana buff is not an opening body; a rush minion can fill both roles.
const draftStrategy=(()=>{
 const curves=[[.5,3.5,7,6,5,3,2,3],[.5,5,8,6,5,3,1,1.5],[.5,3,6.5,5.5,5,3.5,2.5,3.5],[1,4,7,6,5,3,2,2]];
 const cache=new Map(),limit=(x,n=1)=>Math.max(-n,Math.min(n,x));
 // Support for team leaders and tasks. A tribe on the card itself, summoning
 // that tribe, and *playing* it from hand are distinct quest conditions.
 const themes={
  TLC_433:['残骸'],TLC_631:['两点'],TLC_239:['铺场'],TLC_460:['发现'],TLC_426:['鱼人','召鱼'],
  TLC_817:['HOLY','SHADOW'],TLC_513:['洗入'],TLC_602:['防守'],VAC_464:['其他职业'],
  TOY_385:['龙'],EDR_844:['龙'],EDR_888:['灌注'],GDB_120:['组件'],GDB_466:['组件'],SC_400:['组件'],
  GDB_131:['德莱尼'],GDB_455:['德莱尼'],TIME_064:['战吼','亡语'],GDB_448:['战吼'],EDR_258:['圣盾'],
  GDB_304:['元素','FIRE'],TOY_511:['海盗'],TOY_355:['野兽'],EDR_480:['野兽'],VAC_426:['铺场'],
  TLC_836:['一费'],EDR_487:['黑暗之赐'],TOY_607:['大机械'],TOY_501:['战吼'],TOY_504:['大法术'],
  GDB_442:['HOLY'],GDB_127:['SHADOW']
 };
 // Effects whose tempo is poorly represented by raw stats or keyword counts.
 const adjust={
  TOY_866:-2.4,EDR_469:-.8,EDR_522:-1.6,VAC_419:-1.3,TIME_873:-1.4,TIME_707:-1.8,GDB_467:-1,
  GDB_142:-2,DINO_410:-1.3,TOY_385:-1.2,TOY_006:.55,TLC_249:.4,TIME_613:.45,GDB_435:.5,
  GDB_471:.75,TLC_245:.55,GDB_901:.45,SC_413:.8,TIME_100:.85,GDB_883:.55,TOY_377:.65,
  TIME_700:1.2,TOY_877:1.1,GDB_479:.8,VAC_509:.9,GDB_320:.55,TLC_605:.85,GDB_473:.45,
  GDB_145:.9,TOY_373:1.1,TOY_829:1,EDR_819:.8,TIME_064:1,DINO_401:.8,TOY_647:.8,EDR_258:.8
 };
 const requires={
  EDR_454:'龙',EDR_457:'龙',GDB_130:'组件',GDB_461:'德莱尼',GDB_463:'德莱尼',TLC_987:'任务',
  SC_020:'地标',SC_755:'星灵',SC_757:'星灵',TOY_881:'圣盾',TOY_505:'海盗',TOY_387:'龙',TOY_605:'嘲讽',TOY_603:'机械'
 };
 function profile(id){
   const c=card(id);if(cache.has(id))return cache.get(id);
   const t=c.text,m=c.cost,unit=c.type==='unit',weapon=c.type==='weapon',spell=c.type==='spell',code=c.code;
   const dormant=/起始休眠|无法攻击/.test(t),summon=/召唤|复活/.test(t)&&!/为.*对手召唤/.test(t);
   const body=unit&&!dormant&&c.atk>0||spell&&summon&&!/复活|如果|复制|每有|每个|友方随从|消灭/.test(t);
   const damage=/造成.*伤害|消灭|变形|移回.*手牌/.test(t)&&!/对你的英雄造成/.test(t);
   const hit=damage&&(!unit||c.mechanics?.includes('BATTLECRY'))&&c.target!=='ally';
   const sweep=hit&&/所有|每个敌|相邻/.test(t);
   const remove=hit||weapon&&c.atk>0||c.rush||c.haste;
   const draw=/抽|发现|置入你的手牌|置入手牌/.test(t);
   const defend=c.guard||c.lifesteal||/护甲|恢复.*生命/.test(t);
   const tags=new Set(c.tribes.includes('全部')?tribes:c.tribes),wants=new Set();
   const add=(k,when)=>{if(when)tags.add(k)};
   add('战吼',c.mechanics?.includes('BATTLECRY'));add('亡语',c.mechanics?.includes('DEATHRATTLE'));
   add('圣盾',c.shield);add('嘲讽',c.guard);add('组件',c.piece);add('地标',c.type==='location');add('武器',weapon);
   add('星灵',c.protoss);add('任务',c.quest);add('防守',defend);add('一费',(unit||spell)&&m===1);
   add('两点',c.atk===2||/造成2点伤害/.test(t));add('铺场',summon);add('召鱼',/召唤.*鱼人/.test(t));
   add('大机械',unit&&m>=5&&hasType(c,'机械'));add('大法术',spell&&m>=5);add('小法术',spell&&m<=2);
   add('残骸',/消耗.*残骸/.test(t));add('灌注',/灌注你的英雄技能/.test(t));add('洗入',/洗入你的牌库/.test(t));
   for(const k of ['发现','黑暗之赐','其他职业'])add(k,t.includes(k));
   if(c.spellSchool)tags.add(c.spellSchool);
   if(c.draft!=='传说主牌'){
     for(const k of tribes)if(t.includes(k)&&/如果|每当|在你|抽|你的所有|选择一|友方/.test(t))wants.add(k);
     if(/构筑星舰|你的星舰/.test(t))wants.add('组件');
     if(/你的武器|装备着武器/.test(t))wants.add('武器');
     if(/法术迸发|连击：|在你施放.*法术/.test(t))wants.add('小法术');
     if(/你的所有随从|你的其他随从/.test(t))wants.add('铺场');
   }
   if(requires[code])wants.add(requires[code]);
   let value=(adjust[code]||0)+.09*c.rarity;
   if(unit){
     value+=limit((c.atk+c.hp-2*m-1)*.19,.8)+(c.rush||c.haste?.5:0)+(c.shield?.48:0)+(c.reborn?.38:0)+
       (c.guard?.22:0)+(c.poison?.44:0)+(c.lifesteal?.24:0)+(c.windfury||c.stealth||c.elusive?.18:0);
     if(c.hp===1&&m>=3&&!c.shield&&!remove)value-=.5;
     if(tags.has('亡语')||summon)value+=.24;
   }
   if(weapon)value+=limit((c.atk*c.durability-m)*.18,.65);
   if(hit)value+=.53+(sweep?.51:0)+(/消灭/.test(t)?.23:0);
   if(draw)value+=.39;
   if(spell&&body)value+=.44;
   if(c.tradeable||c.forgeable||c.piece)value+=.16;
   if(spell&&c.target==='ally'&&!draw)value-=.22;
   if(m>10&&!/减少|降低/.test(t))value-=2.5;
   const r={c,m,tags,wants,body,remove,draw,defend,sweep,value};
   if(catalog[id]===c)cache.set(id,r);
   return r;
 }
 const count=(pool,key)=>pool.reduce((n,x)=>n+Number(x.tags.has(key)),0);
 function support(pool,x){
   let value=0;
   for(const k of x.wants){
     const n=count(pool,k);
     if(n)value+=k===requires[x.c.code]?.9:.25;
     else if(k===requires[x.c.code])value-=x.body&&k!=='任务'?.38:1.1;
   }
   for(const y of pool)for(const k of y.wants)if(x.tags.has(k)&&count(pool,k)<4)value+=.24;
   return limit(value,1.1);
 }
 function plan(pool,x){
   const code=pool[0]?.c.code;
   if(code==='TLC_830'&&hasType(x.c,'野兽')&&[1,3,5,7].includes(x.c.atk)){
     return pool.some(y=>hasType(y.c,'野兽')&&y.c.atk===x.c.atk)?.35:2;
   }
   if(code==='TLC_229'&&x.c.tribes.some(k=>!count(pool,k)))return .85;
   if(code==='TLC_100'&&!pool.some(y=>y.m===x.m))return 1.2;
   for(const k of themes[code]||[])if(x.tags.has(k)){
     const n=count(pool,k);
     if(code==='TLC_817')return n<5?1.65:.5;
     return (pool[0].c.quest?1.2:.8)*Math.min(1,5/(1+n));
   }
   return 0;
 }
 function rate(x,style,job){
   const {c,m,body,remove,draw,defend,sweep,tags}=x;
   let v=x.value;
   if(tags.has('灌注')&&job)v+=imbueJobs.includes(job)?.32:-.46;
   if(job==='潜行者'&&m<=1||job==='恶魔猎手'&&c.mechanics?.includes('OUTCAST'))v+=.17;
   if(style===1)v+=(c.haste||c.target==='foe'||m<=2&&body?.36:0)-(m>=6?.45:0);
   if(style===2)v+=(defend||sweep?.39:0)+(draw||m>=6?.19:0);
   if(style===3)v+=(draw||tags.has('小法术')||c.mechanics?.includes('COMBO')?.36:0);
   if(m<=3&&remove)v+=.14;
   return v;
 }
 // Synthetic self-play priors in hundredths of one draft score unit.
 // Used only for an opponent drafting from its own three legal offers.
 const prior=/*RIVAL_PRIOR*/{
  "AV_212":-29,"AV_226":-80,"AV_325":120,"AV_360":-62,"BAR_030":37,"BOT_404":-41,"BOT_533":-14,"BOT_700":19,
  "BRM_008":76,"BRM_034":30,"BT_018":-56,"BT_026":3,"BT_072":4,"BT_117":-5,"BT_132":-7,"BT_134":-39,
  "BT_175":-53,"BT_252":-20,"BT_601":8,"BT_934":19,"CFM_668":40,"CORE_EDR_003":-3,"CORE_EDR_004":6,"CS2_012":-3,
  "CS2_023":-44,"CS2_028":52,"CS2_029":4,"DAL_578":27,"DED_502":6,"DED_522":32,"DEEP_005":98,"DEEP_013":19,
  "DEEP_017":-16,"DEEP_019":-55,"DEEP_022":-32,"DEEP_028":21,"DINO_130":22,"DINO_131":65,"DINO_132":-22,"DINO_136":31,
  "DINO_137":25,"DINO_138":43,"DINO_400":-24,"DINO_401":77,"DINO_402":-88,"DINO_403":-42,"DINO_404":-97,"DINO_405":-102,
  "DINO_406":112,"DINO_407":26,"DINO_408":-72,"DINO_409":-6,"DINO_411":-109,"DINO_412":5,"DINO_413":27,"DINO_414":38,
  "DINO_416":47,"DINO_417":-64,"DINO_419":9,"DINO_421":55,"DINO_422":120,"DINO_424":-11,"DINO_426":4,"DINO_427":30,
  "DINO_428":7,"DINO_429":2,"DINO_430":50,"DINO_431":81,"DINO_432":-41,"DINO_433":84,"DINO_434":80,"DINO_435":6,
  "DMF_125":1,"DMF_238":120,"DMF_514":55,"DREAM_05":-120,"DRG_070":-7,"EDR_001":-2,"EDR_014":-32,"EDR_060":17,
  "EDR_102":61,"EDR_105":-6,"EDR_110":87,"EDR_226":34,"EDR_227":-96,"EDR_230":-14,"EDR_231":-39,"EDR_232":58,
  "EDR_233":50,"EDR_234":-7,"EDR_238":64,"EDR_251":-108,"EDR_252":-115,"EDR_253":38,"EDR_254":-16,"EDR_255":-20,
  "EDR_256":-44,"EDR_257":37,"EDR_258":96,"EDR_260":99,"EDR_261":1,"EDR_262":49,"EDR_263":52,"EDR_264":4,
  "EDR_270":-69,"EDR_271":8,"EDR_272":47,"EDR_273":-89,"EDR_416":81,"EDR_421":46,"EDR_430":-48,"EDR_449":85,
  "EDR_451":-29,"EDR_453":45,"EDR_454":17,"EDR_455":28,"EDR_456":61,"EDR_457":29,"EDR_459":120,"EDR_460":-31,
  "EDR_461":76,"EDR_462":37,"EDR_463":-35,"EDR_464":24,"EDR_465":120,"EDR_468":-34,"EDR_469":34,"EDR_470":-83,
  "EDR_471":27,"EDR_472":19,"EDR_476":120,"EDR_477":-5,"EDR_480":69,"EDR_481":28,"EDR_482":-103,"EDR_483":-74,
  "EDR_484":-8,"EDR_485":17,"EDR_486":-53,"EDR_488":50,"EDR_490":47,"EDR_491":-14,"EDR_492":33,"EDR_493":71,
  "EDR_494":-30,"EDR_495":14,"EDR_517":-17,"EDR_518":-28,"EDR_519":30,"EDR_520":-71,"EDR_521":21,"EDR_522":-51,
  "EDR_523":28,"EDR_524":7,"EDR_525":-70,"EDR_526":-44,"EDR_528":-1,"EDR_529":21,"EDR_530":34,"EDR_531":-11,
  "EDR_540":-25,"EDR_570":-16,"EDR_571":-4,"EDR_572":48,"EDR_598":14,"EDR_654":45,"EDR_780":33,"EDR_781":1,
  "EDR_800":64,"EDR_804":-94,"EDR_810":98,"EDR_811":-23,"EDR_812":-52,"EDR_813":68,"EDR_814":86,"EDR_815":36,
  "EDR_816":10,"EDR_817":34,"EDR_818":21,"EDR_819":12,"EDR_820":70,"EDR_840":40,"EDR_841":77,"EDR_842":-57,
  "EDR_843":-70,"EDR_844":46,"EDR_846":-15,"EDR_847":12,"EDR_848":25,"EDR_849":49,"EDR_852":49,"EDR_853":76,
  "EDR_856":80,"EDR_860":-3,"EDR_861":-42,"EDR_871":28,"EDR_872":-48,"EDR_873":-60,"EDR_874":34,"EDR_882":-120,
  "EDR_888":-13,"EDR_889":-12,"EDR_890":-12,"EDR_891":-4,"EDR_892":17,"EDR_895":-9,"EDR_940":19,"EDR_941":-51,
  "EDR_942":-63,"EDR_970":75,"EDR_971":-19,"EDR_978":8,"EDR_979":-2,"EDR_999":75,"ETC_082":57,"ETC_083":-46,
  "ETC_113":-12,"ETC_201":-31,"ETC_424":-77,"ETC_521":-32,"EX1_058":-27,"EX1_129":-14,"EX1_610":-28,"FIR_777":-12,
  "FIR_778":98,"FIR_900":9,"FIR_901":31,"FIR_902":-101,"FIR_904":29,"FIR_906":41,"FIR_907":-7,"FIR_908":64,
  "FIR_909":-30,"FIR_910":-55,"FIR_911":-21,"FIR_913":54,"FIR_914":25,"FIR_916":-7,"FIR_918":-8,"FIR_919":-16,
  "FIR_920":6,"FIR_921":-72,"FIR_922":-48,"FIR_923":-114,"FIR_924":102,"FIR_927":-16,"FIR_928":-10,"FIR_929":-45,
  "FIR_939":97,"FIR_940":-24,"FIR_941":63,"FIR_951":26,"FIR_952":30,"FIR_953":46,"FIR_954":52,"FIR_955":-46,
  "FIR_956":-3,"FIR_958":-21,"FIR_959":-21,"FIR_960":10,"FIR_961":67,"GDB_100":-31,"GDB_101":34,"GDB_102":-29,
  "GDB_103":21,"GDB_104":-7,"GDB_105":37,"GDB_106":-27,"GDB_107":-77,"GDB_108":-19,"GDB_110":48,"GDB_111":10,
  "GDB_112":83,"GDB_113":109,"GDB_116":39,"GDB_117":120,"GDB_118":-7,"GDB_119":34,"GDB_120":57,"GDB_121":16,
  "GDB_122":-33,"GDB_123":63,"GDB_124":80,"GDB_125":31,"GDB_126":14,"GDB_127":-33,"GDB_128":70,"GDB_129":-77,
  "GDB_130":-16,"GDB_131":59,"GDB_132":120,"GDB_133":-17,"GDB_134":44,"GDB_135":-47,"GDB_136":-44,"GDB_137":-21,
  "GDB_138":35,"GDB_139":120,"GDB_140":30,"GDB_141":84,"GDB_143":-41,"GDB_144":61,"GDB_145":103,"GDB_226":57,
  "GDB_227":-77,"GDB_228":-27,"GDB_229":44,"GDB_230":41,"GDB_231":-56,"GDB_232":42,"GDB_233":3,"GDB_234":108,
  "GDB_235":-7,"GDB_237":33,"GDB_301":52,"GDB_302":-36,"GDB_303":-5,"GDB_305":8,"GDB_310":-41,"GDB_311":15,
  "GDB_320":50,"GDB_321":-67,"GDB_322":51,"GDB_330":-88,"GDB_331":24,"GDB_333":-52,"GDB_340":-99,"GDB_341":-53,
  "GDB_343":-28,"GDB_435":-37,"GDB_439":38,"GDB_440":8,"GDB_441":-34,"GDB_442":-4,"GDB_443":-22,"GDB_444":-8,
  "GDB_445":120,"GDB_447":23,"GDB_450":66,"GDB_451":-97,"GDB_452":71,"GDB_454":21,"GDB_455":56,"GDB_456":-120,
  "GDB_457":-35,"GDB_460":-23,"GDB_461":-6,"GDB_462":-6,"GDB_463":7,"GDB_464":-43,"GDB_465":-55,"GDB_466":31,
  "GDB_467":-8,"GDB_468":82,"GDB_469":75,"GDB_471":35,"GDB_472":22,"GDB_473":42,"GDB_474":20,"GDB_475":-43,
  "GDB_476":-27,"GDB_478":-11,"GDB_479":120,"GDB_720":7,"GDB_721":34,"GDB_722":21,"GDB_723":11,"GDB_726":23,
  "GDB_728":-19,"GDB_840":-26,"GDB_841":-38,"GDB_842":-10,"GDB_843":-42,"GDB_844":-13,"GDB_845":-72,"GDB_846":64,
  "GDB_851":-43,"GDB_852":-62,"GDB_854":-18,"GDB_855":18,"GDB_856":61,"GDB_857":8,"GDB_860":20,"GDB_861":-60,
  "GDB_862":42,"GDB_863":-58,"GDB_864":-12,"GDB_870":27,"GDB_873":-83,"GDB_874":-21,"GDB_875":-10,"GDB_876":-5,
  "GDB_877":-16,"GDB_878":-100,"GDB_881":16,"GDB_882":98,"GDB_883":-14,"GDB_901":18,"GDB_902":59,"GIFT_10":-7,
  "GVG_015":-47,"ICC_210":9,"ICC_705":80,"ICC_854":-31,"JAM_004":58,"JAM_005":-2,"KAR_062":35,"KAR_076":79,
  "LOE_076":25,"LOOT_161":76,"LOOT_516":-49,"LOOT_537":-6,"MAW_022":31,"MIS_027":88,"MIS_100":53,"MIS_101":35,
  "MIS_102":29,"MIS_104":-95,"MIS_105":16,"MIS_300":19,"MIS_301":-42,"MIS_303":18,"MIS_305":-59,"MIS_306":68,
  "MIS_307":120,"MIS_308":-18,"MIS_314":120,"MIS_700":-13,"MIS_701":9,"MIS_703":-56,"MIS_705":-68,"MIS_706":56,
  "MIS_707":-50,"MIS_708":-11,"MIS_709":-39,"MIS_710":20,"MIS_711":12,"MIS_712":69,"MIS_714":9,"MIS_902":-95,
  "MIS_903":120,"MIS_911":25,"MIS_916":-57,"MIS_918":-22,"MIS_919":-44,"NEW1_016":-20,"OG_006":-14,"ONY_011":120,
  "ONY_021":-3,"ONY_029":-48,"REV_022":-3,"REV_507":-5,"REV_511":29,"RLK_062":35,"RLK_116":32,"RLK_506":31,
  "RLK_544":54,"RLK_546":-60,"RLK_730":-12,"RLK_741":16,"RLK_833":16,"RLK_915":33,"RLK_922":-2,"SCH_138":-21,
  "SCH_514":-13,"SC_000":-37,"SC_001":-54,"SC_002":15,"SC_003":10,"SC_008":38,"SC_009":-25,"SC_010":39,
  "SC_011":-69,"SC_012":-31,"SC_013":59,"SC_015":-88,"SC_018":-8,"SC_019":68,"SC_020":-72,"SC_021":-19,
  "SC_022":-3,"SC_023":24,"SC_400":-17,"SC_401":-7,"SC_403":-12,"SC_404":-16,"SC_405":15,"SC_406":120,
  "SC_407":-69,"SC_408":24,"SC_409":31,"SC_410":-111,"SC_411":-7,"SC_412":-6,"SC_413":44,"SC_414":74,
  "SC_500":43,"SC_750":106,"SC_751":-120,"SC_752":56,"SC_753":18,"SC_754":119,"SC_755":4,"SC_757":-16,
  "SC_759":-79,"SC_761":-120,"SC_763":83,"SC_764":-21,"SC_765":71,"SC_783":106,"SW_073":-108,"SW_090":-21,
  "SW_419":53,"SW_460":-13,"TIME_000":-56,"TIME_001":57,"TIME_002":-2,"TIME_003":26,"TIME_004":99,"TIME_006":-59,
  "TIME_008":11,"TIME_013":-41,"TIME_014":120,"TIME_015":5,"TIME_016":-57,"TIME_017":79,"TIME_018":-53,"TIME_019":-12,
  "TIME_021":-22,"TIME_022":30,"TIME_023":29,"TIME_024":29,"TIME_025":120,"TIME_026":-51,"TIME_027":12,"TIME_028":-28,
  "TIME_029":71,"TIME_030":1,"TIME_031":49,"TIME_032":74,"TIME_033":52,"TIME_034":-15,"TIME_035":27,"TIME_036":-24,
  "TIME_037":29,"TIME_039":-113,"TIME_040":-21,"TIME_041":12,"TIME_042":9,"TIME_043":46,"TIME_044":35,"TIME_045":120,
  "TIME_046":-68,"TIME_047":-18,"TIME_048":5,"TIME_049":-51,"TIME_050":35,"TIME_051":38,"TIME_052":90,"TIME_053":-104,
  "TIME_054":-38,"TIME_055":-42,"TIME_056":52,"TIME_057":-22,"TIME_058":102,"TIME_059":55,"TIME_060":89,"TIME_061":-50,
  "TIME_062":-18,"TIME_063":-22,"TIME_064":-23,"TIME_100":81,"TIME_101":-14,"TIME_102":60,"TIME_103":-18,"TIME_212":-15,
  "TIME_213":4,"TIME_214":-6,"TIME_215":94,"TIME_216":-21,"TIME_217":-45,"TIME_218":-70,"TIME_427":37,"TIME_428":-47,
  "TIME_429":-56,"TIME_431":-21,"TIME_432":-37,"TIME_433":-39,"TIME_434":49,"TIME_436":-31,"TIME_441":46,"TIME_442":36,
  "TIME_443":-26,"TIME_444":61,"TIME_447":-21,"TIME_600":-16,"TIME_601":-23,"TIME_602":-16,"TIME_603":-16,"TIME_605":88,
  "TIME_606":57,"TIME_610":120,"TIME_611":-69,"TIME_612":-44,"TIME_613":7,"TIME_614":-16,"TIME_615":-5,"TIME_616":-50,
  "TIME_617":-11,"TIME_618":57,"TIME_620":-1,"TIME_700":-100,"TIME_701":-63,"TIME_702":49,"TIME_703":50,"TIME_704":48,
  "TIME_705":17,"TIME_706":-1,"TIME_710":53,"TIME_711":-28,"TIME_712":-15,"TIME_713":96,"TIME_714":90,"TIME_715":-27,
  "TIME_716":-52,"TIME_720":-120,"TIME_730":68,"TIME_750":-18,"TIME_770":-56,"TIME_810":-47,"TIME_855":28,"TIME_856":-95,
  "TIME_857":-79,"TIME_858":25,"TIME_859":31,"TIME_860":-69,"TIME_861":49,"TIME_870":42,"TIME_871":11,"TIME_872":36,
  "TIME_876":-10,"TLC_101":77,"TLC_102":6,"TLC_107":34,"TLC_109":9,"TLC_220":35,"TLC_221":45,"TLC_222":2,
  "TLC_223":25,"TLC_224":-10,"TLC_225":-25,"TLC_226":-10,"TLC_227":56,"TLC_228":1,"TLC_229":-8,"TLC_230":46,
  "TLC_231":-21,"TLC_232":-50,"TLC_233":-27,"TLC_234":-53,"TLC_235":9,"TLC_236":-55,"TLC_237":17,"TLC_239":-120,
  "TLC_240":120,"TLC_241":23,"TLC_242":12,"TLC_243":-105,"TLC_244":-1,"TLC_245":-88,"TLC_246":24,"TLC_247":-26,
  "TLC_249":40,"TLC_250":42,"TLC_251":-63,"TLC_252":-65,"TLC_253":-28,"TLC_254":9,"TLC_255":-56,"TLC_256":69,
  "TLC_257":-7,"TLC_334":-55,"TLC_364":27,"TLC_365":26,"TLC_366":54,"TLC_401":74,"TLC_426":-118,"TLC_427":67,
  "TLC_428":-26,"TLC_429":2,"TLC_430":-5,"TLC_432":12,"TLC_433":-114,"TLC_434":-44,"TLC_435":-90,"TLC_436":71,
  "TLC_438":-28,"TLC_439":38,"TLC_440":-19,"TLC_441":-11,"TLC_442":-42,"TLC_443":72,"TLC_444":-78,"TLC_447":48,
  "TLC_449":5,"TLC_450":26,"TLC_451":-43,"TLC_452":46,"TLC_454":21,"TLC_460":-61,"TLC_461":47,"TLC_462":37,
  "TLC_463":-1,"TLC_464":-32,"TLC_465":-22,"TLC_466":-41,"TLC_467":11,"TLC_468":120,"TLC_469":8,"TLC_477":53,
  "TLC_478":-56,"TLC_479":74,"TLC_482":34,"TLC_483":-58,"TLC_513":-94,"TLC_514":120,"TLC_515":-65,"TLC_516":38,
  "TLC_517":-72,"TLC_518":-120,"TLC_519":-35,"TLC_520":-1,"TLC_521":-58,"TLC_522":86,"TLC_600":41,"TLC_601":-13,
  "TLC_602":-68,"TLC_603":6,"TLC_605":29,"TLC_606":9,"TLC_620":29,"TLC_621":75,"TLC_622":28,"TLC_623":-65,
  "TLC_624":84,"TLC_630":-3,"TLC_631":-80,"TLC_632":-11,"TLC_633":86,"TLC_811":17,"TLC_815":2,"TLC_816":29,
  "TLC_817":-84,"TLC_818":110,"TLC_819":27,"TLC_820":93,"TLC_821":7,"TLC_822":13,"TLC_823":11,"TLC_824":-41,
  "TLC_825":29,"TLC_826":-104,"TLC_827":38,"TLC_828":-102,"TLC_829":63,"TLC_830":-31,"TLC_831":-37,"TLC_833":36,
  "TLC_835":-14,"TLC_836":-16,"TLC_840":17,"TLC_888":1,"TLC_900":-22,"TLC_901":69,"TLC_902":105,"TLC_903":-3,
  "TLC_987":-12,"TOY_000":-12,"TOY_006":82,"TOY_028":-38,"TOY_046":-33,"TOY_054":31,"TOY_307":2,"TOY_312":107,
  "TOY_340":-9,"TOY_341":57,"TOY_350":-13,"TOY_351":-14,"TOY_352":-71,"TOY_353":62,"TOY_354":25,"TOY_355":-14,
  "TOY_356":24,"TOY_357":-28,"TOY_358":-26,"TOY_359":-12,"TOY_370":40,"TOY_373":118,"TOY_375":40,"TOY_376":38,
  "TOY_377":120,"TOY_378":14,"TOY_380":67,"TOY_381":-6,"TOY_382":-22,"TOY_383":21,"TOY_384":-80,"TOY_386":3,
  "TOY_387":-117,"TOY_388":13,"TOY_390":-83,"TOY_391":8,"TOY_500":31,"TOY_501":35,"TOY_503":43,"TOY_504":120,
  "TOY_505":-99,"TOY_506":120,"TOY_507":-104,"TOY_508":47,"TOY_509":42,"TOY_510":-54,"TOY_511":-8,"TOY_512":-53,
  "TOY_513":12,"TOY_514":-53,"TOY_516":-28,"TOY_517":31,"TOY_518":-8,"TOY_519":18,"TOY_520":57,"TOY_521":-24,
  "TOY_522":72,"TOY_524":63,"TOY_526":39,"TOY_527":-24,"TOY_528":-42,"TOY_530":-51,"TOY_601":24,"TOY_602":55,
  "TOY_603":-8,"TOY_604":11,"TOY_605":-120,"TOY_606":120,"TOY_607":39,"TOY_640":42,"TOY_641":8,"TOY_642":120,
  "TOY_643":-55,"TOY_644":-120,"TOY_645":-64,"TOY_646":12,"TOY_647":34,"TOY_651":28,"TOY_652":16,"TOY_670":35,
  "TOY_700t9t2":-40,"TOY_714":-23,"TOY_716":-13,"TOY_800":-39,"TOY_801":49,"TOY_802":-18,"TOY_803":-55,"TOY_804":28,
  "TOY_805":-93,"TOY_806":36,"TOY_807":53,"TOY_808":-81,"TOY_809":24,"TOY_810":39,"TOY_811":120,"TOY_813":70,
  "TOY_814":37,"TOY_820":-28,"TOY_821":58,"TOY_822":-34,"TOY_823":70,"TOY_824":-5,"TOY_825":-69,"TOY_826":-120,
  "TOY_827":12,"TOY_828":13,"TOY_829":110,"TOY_830":120,"TOY_850":-120,"TOY_851":-78,"TOY_866":8,"TOY_877":41,
  "TOY_878":38,"TOY_879":-19,"TOY_880":45,"TOY_881":12,"TOY_882":37,"TOY_883":56,"TOY_884":-52,"TOY_886":-27,
  "TOY_891":-47,"TOY_893":116,"TOY_894":112,"TOY_895":51,"TOY_896":120,"TOY_897":-30,"TOY_906":46,"TOY_907":-37,
  "TOY_908":37,"TOY_913":60,"TOY_914":33,"TOY_915":-12,"TOY_916":-25,"TOY_943":61,"TSC_020":-30,"TSC_052":36,
  "TSC_069":2,"TSC_070":-35,"TSC_085":10,"TSC_210":-57,"TSC_650":15,"TSC_654":14,"TSC_908":21,"TSC_945":54,
  "TTN_081":-7,"TTN_302":-48,"TTN_430":-35,"TTN_477":6,"TTN_503":5,"TTN_712":25,"TTN_726":-66,"TTN_907":-28,
  "TTN_922":-53,"TTN_926":40,"ULD_134":-3,"ULD_276":-9,"UNG_029":-60,"UNG_032":60,"UNG_047":11,"UNG_060":-44,
  "UNG_835":-36,"UNG_852":-16,"UNG_854":-9,"UNG_912":2,"UNG_941":-86,"VAC_301":65,"VAC_304":-79,"VAC_305":120,
  "VAC_308":-64,"VAC_323":31,"VAC_327":69,"VAC_328":71,"VAC_329":-54,"VAC_330":-72,"VAC_332":8,"VAC_333":31,
  "VAC_334":-120,"VAC_335":3,"VAC_337":-10,"VAC_338":-71,"VAC_339":77,"VAC_341":19,"VAC_402":-23,"VAC_404":46,
  "VAC_406":27,"VAC_407":-23,"VAC_408":-86,"VAC_409":-35,"VAC_410":120,"VAC_412":51,"VAC_414":16,"VAC_416":120,
  "VAC_417":57,"VAC_418":35,"VAC_419":-39,"VAC_420":1,"VAC_421":120,"VAC_423":-15,"VAC_425":-19,"VAC_426":44,
  "VAC_427":43,"VAC_428":-56,"VAC_429":-53,"VAC_430":28,"VAC_431":13,"VAC_432":-20,"VAC_435":17,"VAC_436":21,
  "VAC_438":-48,"VAC_439":14,"VAC_440":16,"VAC_441":-10,"VAC_442":2,"VAC_443":-14,"VAC_444":12,"VAC_445":11,
  "VAC_449":20,"VAC_457":20,"VAC_460":-51,"VAC_461":17,"VAC_463":-40,"VAC_464":43,"VAC_508":-120,"VAC_509":1,
  "VAC_511":-30,"VAC_512":60,"VAC_513":-21,"VAC_514":61,"VAC_517":-54,"VAC_518":-6,"VAC_520":64,"VAC_521":-6,
  "VAC_522":-67,"VAC_523":-7,"VAC_524":30,"VAC_525":49,"VAC_526":13,"VAC_527":117,"VAC_528":-106,"VAC_529":5,
  "VAC_531":18,"VAC_532":-19,"VAC_533":-75,"VAC_558":29,"VAC_700":5,"VAC_701":32,"VAC_702":65,"VAC_907":-52,
  "VAC_915":99,"VAC_916":30,"VAC_917":36,"VAC_919":45,"VAC_920":-8,"VAC_921":-14,"VAC_922":-74,"VAC_923":44,
  "VAC_925":-97,"VAC_926":44,"VAC_927":-59,"VAC_928":-27,"VAC_929":-54,"VAC_930":2,"VAC_931":-38,"VAC_932":1,
  "VAC_933":37,"VAC_934":-28,"VAC_935":34,"VAC_936":-30,"VAC_938":-47,"VAC_939":-10,"VAC_940":63,"VAC_941":-12,
  "VAC_942":-17,"VAC_943":73,"VAC_944":-32,"VAC_945":51,"VAC_946":120,"VAC_947":-22,"VAC_948":15,"VAC_949":-75,
  "VAC_950":9,"VAC_951":-38,"VAC_952":-32,"VAC_953":65,"VAC_954":38,"VAC_955":98,"VAC_956":-34,"VAC_958":-75,
  "VAC_960":18,"VAC_961":29,"WC_030":28,"WON_015":-120,"WON_140":2,"WORK_001":-66,"WORK_002":19,"WORK_003":-22,
  "WORK_004":-71,"WORK_005":-49,"WORK_006":1,"WORK_007":-99,"WORK_008":-51,"WORK_009":-45,"WORK_010":61,"WORK_011":-22,
  "WORK_014":105,"WORK_015":85,"WORK_016":-107,"WORK_017":32,"WORK_018":112,"WORK_019":1,"WORK_020":-120,"WORK_021":-102,
  "WORK_022":-49,"WORK_023":28,"WORK_024":-15,"WORK_025":-23,"WORK_026":-41,"WORK_027":-1,"WORK_028":12,"WORK_030":-6,
  "WORK_031":-26,"WORK_032":-11,"WORK_040":-120,"WORK_041":-53,"WORK_042":-2,"WORK_050":-42,"WORK_070":-120,"WW_335":29,
  "WW_351":-33,"WW_357":7,"WW_368":-92,"WW_374":-19,"WW_416":-52,"WW_427":97,"WW_806":25,"WW_811":-69,
  "YOG_502":-40,"YOG_507":-16,"YOG_513":30,"YOP_035":1
 };
 const lesson=x=>(prior[x.c.code]||0)*.01;
 function choose(deckIds,offerIds,style,rand,job,rival=false){
   const pool=deckIds.map(profile),n=pool.length,curve=curves[style]||curves[0],costs=Array(8).fill(0);
   for(const x of pool)costs[Math.min(x.m,7)]++;
   const bodies=pool.filter(x=>x.body).length,early=pool.filter(x=>x.body&&x.m<=2).length;
   const answers=pool.filter(x=>x.remove).length,draws=pool.filter(x=>x.draw).length,late=costs[6]+costs[7];
   const pace=(n+4)/30;
   let high=-Infinity,best;
   for(const id of offerIds){
     const x=profile(id),i=Math.min(x.m,7);
     let v=rate(x,style,job)+rng(rand)*.78;
     if(!n&&x.c.draft==='传说主牌'){
       const team=bundle(id).map(profile);
       // Compare the guaranteed companions as well as the lead card.
       v=v*.55+team.reduce((sum,y)=>sum+rate(y,style,job)+support(team.filter(z=>z!==y),y)*.45,0)/team.length;
       if(team.filter(y=>y.m>=6).length>2)v-=.32;
       if(rival)v+=lesson(x)*.45+team.reduce((sum,y)=>sum+lesson(y),0)/team.length;
     }else{
       if(rival)v+=lesson(x);
       v+=support(pool,x)+plan(pool,x)+limit((curve[i]*pace-costs[i])*.51,1.4);
       if(x.body)v+=limit((.63*n-bodies)*.28,.85);
       if(x.body&&i<=2)v+=limit(((style===1?9:7.5)*pace-early)*.42,1.35);
       if(x.remove&&(x.c.code!=='TLC_987'||count(pool,'任务')))v+=limit((7*pace-answers)*.24,.63);
       if(x.draw)v+=limit((5*pace-draws)*.2,.46);
       if(i>=6)v+=limit(((curve[6]+curve[7])*pace-late)*.42,1.15);
       if(i<=2&&!x.body&&!x.remove&&costs[1]+costs[2]-early>=5)v-=.65;
       v-=.26*pool.filter(y=>y.c.id===id).length;
     }
     if(v>high){high=v;best=id}
   }
   return best;
 }
 // Evaluate complete subsets (at most 16). The second player can spend the
 // coin to play two twos or to bridge into a four. Never inspect either deck.
 function mulligan(hand,job){
   const cards=hand.map(profile),coin=hand.length===4;
   let best=0,score=-Infinity;
   for(let mask=0;mask<1<<cards.length;mask++){
     const keep=cards.filter((x,i)=>mask>>i&1);
     const early=keep.some(x=>x.body&&x.m<=2),two=keep.some(x=>x.body&&x.m===2);
     const used=[0,0,0,0,0];let v=0,answers=0;
     for(const x of keep){
       if(x.c.quest){v+=10;continue}
       if(x.m>4||x.m===4&&(!coin||!two||!x.body)){v-=10;continue}
       const others=keep.filter(y=>y!==x),k=x.m;
       const combo=requires[x.c.code]&&count(others,requires[x.c.code]);
       v+=limit(rate(x,0,job),1.25)*.5+(combo?.65:0);
       if(x.body)v+=k<=2?1:k===3?(early?.58:-.45):-.31;
       else if(x.remove&&k<=3)v+=answers++? -1.15:k<=2?.24:early?-.2:-.8;
       else v+=k<=2&&x.c.target==='ally'&&others.some(y=>y.body&&y.m<k)?-.15:-1.1;
       if(used[k]++&&!(coin&&k===2&&used[k]===2))v+=used[k]>=3?-1.8:k>=3?-1.4:-1.1;
     }
     if(v>score){score=v;best=mask}
   }
   return hand.map((_,i)=>i).filter(i=>!(best>>i&1));
 }
 return {choose,mulligan};
})();
function pick(deckIds,offerIds,style=0,rand=null,job=null){
 return draftStrategy.choose(deckIds,offerIds,style,rand,job);
}
function deck(style=0,rand=null,job='法师'){
 if(typeof style==='string'){job=style;style=0}
 const a=bundle(pick([],offer([],rand,job),style,rand,job),job);
 while(a.length<30)a.push(pick(a,offer(a,rand,job),style,rand,job));return a;
}
function rivalDeck(style=0,rand=null,job='法师'){
 const take=a=>draftStrategy.choose(a,offer(a,rand,job),style,rand,job,true);
 const a=bundle(take([]),job);
 while(a.length<30)a.push(take(a));
 return a;
}
// The opening presenter receives only the cards whose effects actually
// fired. Neither hand contents nor failed deck checks are presentation data.
function startSignal(p,code){
 const id=byCode(code)?.id;
 if(!id)return;
 const ids=p.startSignals??=[];
 if(!ids.includes(id))ids.push(id);
}
function create(playerDeckIds,aiDeckIds,options={}){
 const seed=options.seed==null?(Math.random()*4294967296)>>>0:options.seed>>>0;
 const s={seed,next:2,active:0,turn:1,phase:'mulligan',winner:null,style:options.style||0,events:[],p:[],choice:null,pending:[]};
 s.first=s.active=[0,1].includes(options.first)?options.first:Math.floor(rng(s)*2);
 let cap=10;
 for(const side of [0,1]){
  const chosen=side?aiDeckIds:playerDeckIds,job=side?(options.enemyJob||'猎人'):(options.job||'法师');
  const pile=shuffle(chosen?chosen.slice():side?rivalDeck(s.style,s,job):deck(0,s,job),s);
  const opening={};
  if(typeof expSplitSoul==='function'&&pile.includes(byCode('CATA_EVENT_110')?.id)){
    opening.openingAdds=expSplitSoul(s,pile);startSignal(opening,'CATA_EVENT_110');
  }
  if(pile.some(id=>!card(id)?.playable))throw Error('牌组含有未实装卡牌');
  if(pile.includes(byCode('EDR_000').id)){cap+=5;startSignal(opening,'EDR_000')}
  const startingCards=pile.slice();
  // Reserve distinct minions before the mulligan. Souls only enter the
  // library after the replacements so neither can be offered as an opener.
  if(pile.includes(byCode('RLK_214')?.id)&&byCode('RLK_214t')?.playable){
    const names=new Set(),bound=[];
    for(let j=pile.length-1;j>=0&&bound.length<3;j--){
      const c=card(pile[j]);
      if(c.type!=='unit'||names.has(c.name))continue;
      names.add(c.name);bound.push(pile.splice(j,1)[0]);
    }
    if(bound.length)opening.boundSouls=bound;
  }
  const quest=pile.findIndex(id=>card(id).quest);
  if(quest>=0)pile.unshift(...pile.splice(quest,1));
  s.p.push({side,uid:side,job,hp:30,maxHp:30,armor:0,atk:0,weapon:null,ready:false,attacks:0,turns:0,drawn:0,corpses:0,deaths:[],hurt:0,hits:0,overload:0,mana:0,maxMana:0,
    imbues:0,launched:[],launchDiscount:0,locationCount:0,secrets:[],startingCards,...opening,
    hand:pile.splice(0,side===s.first?3:4),deck:pile,board:[],used:false,nextSkillFree:false,skillCount:0,discoveries:0,fatigue:0,played:0,dragonPlayed:false,graves:[],history:[],turnCards:[],previousCards:[],lastCard:null,drawTurn:0});
 }
 for(const p of s.p)p.cap=cap;
 return s;
}
function replace(s,p,indices){
 const kept=[];
 for(const i of new Set(indices)){
  if(!Number.isInteger(i)||i<0||i>=p.hand.length||!p.deck.length)continue;
  kept.push(p.hand[i]);p.hand[i]=p.deck.pop();
 }
 if(kept.length){p.deck.push(...kept);shuffle(p.deck,s)}
}
function opening(p){
 if(p.constructed)return rivalPlan.opening(p);
 return draftStrategy.mulligan(p.hand,p.job);
}
function start(s){
 const p=s.p[s.active],q=s.p[1-s.active];
 p.previousCards=p.turnCards||[];p.turnCards=[];
 if(p.weapon)p.atk+=p.weapon.atk;
 p.xLockedMana=p.overload;p.turns++;p.maxMana=Math.min(p.cap,p.maxMana+1);p.mana=Math.max(0,p.maxMana-p.overload);p.overload=0;p.played=0;p.used=false;p.dragonPlayed=false;
 p.hits=q.hits=p.hurt=q.hurt=p.drawTurn=q.drawTurn=0;p.immuneUntilStart=false;
 q.noHeal=false;
 for(const u of [p,...crew(p)]){delete u.xFinalAttack;u.fresh=false;u.attacks=0;u.ready=true;if(u.temporaryStealth)u.stealth=u.temporaryStealth=false}
 for(const u of locations(p))if(u.cooldown>0)u.cooldown--;
 for(const u of [...crew(p),...crew(q)])if(is(u,'TOY_000')||is(u,'TLC_605'))syncTar(s,u);
 log(s,'turn',p.side,'第 '+Math.ceil(s.turn/2)+' 轮 · '+label(p)+'回合');
 for(const onStart of hooks.start)onStart(s,p,q);
 for(const u of crew(p))if(alive(u))passive(u).start?.(s,p,q,u);
 while(p.discoverSpells>0){p.discoverSpells--;discover(s,p,pool(p,c=>c.type==='spell'))}
 settle(s);if(s.phase==='over')return;
 if(!has(p,'TIME_617')&&!p.castDisc&&!p.zGeddon&&!(s.constructed&&traditionalOrb(s,p)))draw(s,p);
 settle(s);
}
function mulligan(s,indices=[]){
 if(s.phase!=='mulligan')return false;
 s.events=[];replace(s,s.p[0],indices);replace(s,s.p[1],opening(s.p[1]));
 for(const p of s.p){
   p.opening=p.hand.slice();
   // Pre-deal effects have already changed the pile. Only counts survive
   // the mulligan, so a saved opener cannot reveal hidden cards or order.
   if(p.openingAdds){deckArrival(s,p,p.openingAdds,'shuffle','hidden');delete p.openingAdds}
   if(p.boundSouls?.length){
     p.deck.push(...Array(p.boundSouls.length).fill(byCode('RLK_214t').id));
     shuffleDeck(s,p,p.boundSouls.length);startSignal(p,'RLK_214');
   }
   const copies=p.startingCards?.filter(id=>sameCard(id,byCode('GDB_234'))).length||0;
   if(copies){
     startSignal(p,'GDB_234');
     p.deck.push(...Array(copies*7).fill(2972));shuffleDeck(s,p,copies*7);
     log(s,'shuffle',p.side,label(p)+'将'+(copies*7)+'张复制孢子洗入牌库',{id:byCode('GDB_234').id});
   }
 }
 s.phase='battle';give(s,s.p[1-s.first],2016);
 if(s.constructed&&typeof setupConstructedClasses==='function')setupConstructedClasses(s);
 start(s);return true;
}
function payment(s,p,index){
 if(typeof p==='number')p=s.p[p];
 const c=card(p.hand[index]);if(!c)return 'mana';
 if(p.payCorpses===s.turn)return 'corpses';
 if(p.payEnemyHp)return 'enemyHp';
 if(c.payHpTurn||c.payHp||c.code==='CORE_ETC_523'&&p.xHealed===s.turn)return 'hp';
 return effects[c.id]?.payment?.(s,p,s.p[1-p.side],c,index)||'mana';
}
function cost(s,p,index){
 if(typeof p==='number')p=s.p[p];
 const c=card(p.hand[index]);if(!c)return 0;
 if(p.turns>=p.moonAt||c.hp&&battlecry(c)&&has(p,'GDB_448'))return 1;
 if(!p.dragonPlayed&&hasType(c,'龙')&&has(p,'EDR_844'))return 1;
 let price=card(c.xNatural||originalId(c)).cost;
 if(['SW_062','EX1_105','RLK_590'].includes(c.code))price-=p.hand.length-1;
 if(c.code==='TOY_530')price-=p.drawn;
 if(c.code==='GDB_320')price-=crew(s.p[1-p.side]).length;
 if(effects[c.id]?.cost)price=effects[c.id].cost(s,p,index);
 if(c.modified)price=c.costSet?c.cost:price+c.costDelta;
 if(c.type==='weapon')price-=p.weaponDiscount||0;
 if(c.type==='location')price-=p.locationDiscount||0;
 if(has(s.p[1-p.side],'VAC_440')&&!isStarting(p,c))price+=2*crew(s.p[1-p.side]).filter(u=>is(u,'VAC_440')).length;
 if(!c.jobs.includes('中立')&&!c.jobs.includes(p.job))price-=p.board.filter(v=>alive(v)&&is(v,'VAC_463')).length;
 for(const fn of hooks.cost){const next=fn(s,p,c,price,index);if(Number.isFinite(next))price=next}
 if(p.payEnemyHp)price=Math.min(price,10);
 return Math.max(c.echo&&c.temporary?1:0,price);
}
const isElusive=v=>!!(v.elusive||v.uid<2&&crew(v).some(u=>!u.silenced&&sameCard(u.id,2712)));
const validTarget=(p,v,magical)=>alive(v)&&!(v.side!==p.side&&(v.stealth||v.immune||v.immuneUntilStart))&&!(magical&&isElusive(v));
function remainingTotems(p){
 const controlled=new Set(crew(p).map(u=>card(u.id).baseId||u.id));
 return [2051,2052,2053,2054].filter(id=>!controlled.has(id));
}
function skillBlocked(p){
 const skill=skillFor(p);
 if(p.used)return '本回合已用过';
 if(p.mana<skill.cost)return '法力值不足';
 if(skill.passive)return '被动技能';
 if(p.advShielded)return '随从在场时禁止使用';
 if(skill.target==='space'&&!openSlots(p))return '随从已满';
 if(skill.target==='ally'&&!crew(p).some(u=>!u.elusive))return '没有合适的友方随从';
 if(skill.powerCode==='UNG_917t1'&&!crew(p).some(u=>!u.elusive&&belongs(u,'野兽')))return '没有可选的野兽';
 if((!skill.hero&&skill.job==='萨满祭司'||skill.powerCode==='HERO_02bp')&&skill.target==='space'&&!remainingTotems(p).length)return '已有全部基础图腾';
 return '';
}
function destroyWeapon(s,p){
 const w=p.weapon;if(!w)return;
 p.weapon=null;
 s.lostCards=(s.lostCards||0)+1;
 if(s.active===p.side){p.atk=Math.max(0,p.atk-w.atk);if(p.attacks>=attackCount(p))p.ready=false}
 log(s,'weapon',p.side,label(p)+w.name+'已损毁',{target:p.uid,value:0,id:w.id});
 const death=effects[w.id]?.death;
 if(death){
   const previous=s.source,n=has(p,'TIME_064')?2:1;
   s.source={id:w.id,uid:p.uid,side:p.side};
   for(let i=0;i<n;i++)death(s,p,s.p[1-p.side],w);
   s.source=previous;
 }
}
function equipWeapon(s,p,c){
 if(typeof c==='number')c=card(c);
 if(!c||!c.durability)return null;
 if(p.weapon)destroyWeapon(s,p);
 const w=p.weapon={name:c.name,atk:c.atk,durability:c.durability};
 if(c.id)w.id=originalId(c);
 for(const key of ['lifesteal','poison','freezeHit','windfury'])if(c[key])w[key]=true;
 if(s.active===p.side){p.atk+=w.atk;p.ready=(p.attacks||0)<attackCount(p)}
 log(s,'weapon',p.side,label(p)+'装备了'+w.atk+'/'+w.durability+'的'+w.name,{target:p.uid,value:w.durability,id:w.id},true);
 return w;
}
function spendWeapon(s,p){
 const w=p.weapon;if(!w)return;
 if(--w.durability<=0){destroyWeapon(s,p);return}
 log(s,'weapon',p.side,label(p)+w.name+'剩余'+w.durability+'点耐久度',{target:p.uid,value:w.durability,id:w.id});
}
function triggerSkill(s,p,t=null){
 const skill=skillFor(p),q=s.p[1-p.side],n=p.imbues||1;
 if(skill.target==='ally'&&!t)t=pickOne(s,crew(p).filter(v=>!v.elusive));
 if(skill.target==='any'&&!t)t=pickOne(s,[p,q,...crew(p),...crew(q)].filter(v=>validTarget(p,v,true)));
 const origin=s.source;
 s.source={side:p.side,uid:p.uid};
 const times=has(p,'TOY_528')||has(p,'TIME_064')?2:1;
 for(let i=0;i<times&&alive(p)&&alive(q);i++){
   if(skill.hero){
     if(skill.hero==='custom')effects[p.powerOverride||p.heroCard].skill?.(s,p,q,t);
     else if(skill.hero==='TOY_829'){
       damage(s,t,3,p);
       if(p.foundHead)discover(s,p,pool(p,c=>c.hp&&hasType(c,'亡灵')));
     }else if(skill.hero==='SC_754'){
       for(const v of [p,t]){bubble(s,v);tempAttack(s,v,1)}
     }else{
       summon(s,p,2703);
       for(const v of crew(p))if(card(v.id).terran||v.terran)buff(s,v,2,0);
     }
   }else if(skill.imbued)switch(skill.job){
     case '德鲁伊':summon(s,p,modifyCard(2700,{setAtk:n,setHp:n}));break;
     case '法师':
       for(let j=0;j<n&&openSlots(p);j++)summon(s,p,2701);
       for(let j=0;j<n&&alive(q);j++)damage(s,pickOne(s,enemies(q)),1,p);
       break;
     case '猎人':{
       const index=pickOne(s,p.hand.map((id,j)=>hasType(card(id),'野兽')?j:-1).filter(j=>j>=0));
       if(index!=null)modifyHand(s,p,index,{cost:-n,atk:n});
       break;
     }
     case '圣骑士':{
       const id=modifyCard(2706,{payload:n});
       p.deck.push(id,id);shuffleDeck(s,p,2);
       break;
     }
     case '牧师':{
       const options=['unit','spell'].map(type=>pickOne(s,generatedCards(p,c=>c.jobs.includes('牧师')&&c.type===type&&c.cost<=p.mana+n))).filter(Boolean);
       discover(s,p,options.map(c=>modifyCard(c,{cost:-n,temporary:true})),{mode:'buff',title:'月亮的祝福 · 选择临时牌'});
       break;
     }
     case '萨满祭司':if(alive(t))transform(s,t,pickOne(s,cards.filter(c=>c.hp&&c.cost===card(t.id).cost+n)));break;
   }else switch(skill.job){
     case '猎人':damage(s,q,2,p);break;
     case '战士':armor(s,p,2);break;
     case '圣骑士':summon(s,p,2200);break;
     case '潜行者':equipWeapon(s,p,{name:'邪恶短刀',atk:1,durability:2});break;
     case '萨满祭司':summon(s,p,pickOne(s,remainingTotems(p)));break;
     case '德鲁伊':tempAttack(s,p,1);armor(s,p,1);break;
     case '术士':draw(s,p);damage(s,p,2,p);break;
     case '牧师':heal(s,t,2);break;
     case '恶魔猎手':tempAttack(s,p,1);break;
     case '死亡骑士':summon(s,p,2050);break;
     default:damage(s,t,1,p);
   }
 }
 s.source=origin;
}
function useSkill(s,p,q,t){
 const skill=skillFor(p);
 p.used=true;p.skillUsedTurn=s.turn;p.mana-=skill.cost;p.nextSkillFree=false;p.skillCount=(p.skillCount||0)+1;
 log(s,'skill',p.side,label(p)+'使用英雄技能「'+skill.name+'」'+(t?' → '+nameOf(t):''),{target:t?.uid??(skill.job==='猎人'&&!skill.imbued&&!skill.hero?q.uid:null)});
 triggerSkill(s,p,t);
 for(const v of crew(p))if(is(v,'EDR_470'))buff(s,v,0,2);
 for(const fn of hooks.skill)fn(s,p,q,t);
}
function legalTargets(s,p,q,c,index){
 let targets=null;
 switch(c.target){
  case 'enemy':targets=q.board;break;
  case 'ally':targets=p.board;break;
  case 'foe':targets=[q,...q.board];break;
  case 'friendly':targets=[p,...p.board];break;
  case 'any':targets=[q,...q.board,p,...p.board];break;
  case 'unit':targets=[...q.board,...p.board];break;
  case 'location':return locations(p);
  case 'allies':return crew(p).length?null:[];
  case 'enemies':return crew(q).length?null:[];
  case 'space':return roomForLocationEffect(p,index)?null:[];
  default:if(typeof c.target==='function')targets=c.target(s,p,q,index);
 }
 if(!targets)return null;
 return targets.filter(v=>c.code==='GDB_340'&&v.building||matchesCode(c,'REV_023')&&v.location||validTarget(p,v,c.type==='spell'));
}
const magneticTarget=(c,u)=>alive(u)&&(belongs(u,'机械')||c.code==='TTN_087'&&belongs(u,'野兽')||c.code==='DEEP_015'&&belongs(u,'亡灵'));
function positions(s,index){
 const p=s.p[s.active],c=card(p.hand[index]);
 if(!c||!c.hp&&c.type!=='location')return [];
 if(openSlots(p))return Array.from({length:p.board.length+1},(_,i)=>i);
 return c.magnetic?p.board.map((v,i)=>magneticTarget(c,v)?i:-1).filter(i=>i>=0):[];
}
// Dragging one attacker should not price every card or simulate its
// battlecry. Both the full move list and input use exactly the same rules.
function attackDefenders(q){
 if(q.advGuard)return [q];
 return hasGuard(q)?crew(q).filter(u=>u.guard&&!u.stealth):[q,...crew(q).filter(u=>!u.stealth)]
}
function addAttacks(list,u,defenders){
 if(u.frozen||is(u,'SC_023')||u.cantAttack||u.atk<=0||(!u.ready&&!(u.fresh&&(u.haste||u.rush)))||(u.attacks||0)>=attackCount(u))return;
 for(const v of defenders)if(!v.immune&&!v.immuneUntilStart&&!(v.uid<2&&(u.noFace||u.fresh&&u.rush&&!u.haste)))list.push({type:'attack',from:u.uid,target:v.uid});
}
function attackActions(s,from){
 if(s.phase!=='battle'||s.choice)return [];
 const p=s.p[s.active],u=from===p.uid?p:p.board.find(v=>v.uid===from&&alive(v));
 if(!u||expAbilities(u).length)return [];
 const list=[];
 addAttacks(list,u,attackDefenders(s.p[1-s.active]));
 return list
}
function actions(s){
 if(s.phase!=='battle')return [];
 if(s.choice)return currentChoice(s,s.choice).ids.map((id,index)=>({type:'choose',index}));
 const p=s.p[s.active],q=s.p[1-s.active],list=[];
 for(let index=0;index<p.hand.length;index++){
   const c=card(p.hand[index]);
   if(!c?.playable||locked(p,index))continue;
   if((c.mechanics?.includes('PREPARE')||p.follow?.some(x=>x.slot===index&&x.kind?.poster&&sameCard(x.id,c)))&&p.mana>0&&cost(s,p,index)>0&&!p.follow?.some(x=>x.slot===index&&x.kind.prepared&&sameCard(x.id,p.hand[index])))list.push({type:'prepare',index});
   if(c.tradeable&&p.deck.length&&p.mana>=1)list.push({type:'trade',index});
   if(c.forgeable&&p.mana>=2&&!(c.code==='TTN_724t'&&cost(s,p,index)<=0))list.push({type:'forge',index});
   if(p.xOnly?.turn===s.turn&&p.xOnly.type!==c.type)continue;
   const resource=payment(s,p,index),required=cost(s,p,index);
   if(c.quest&&(p.quest||questSlots(p)>=5))continue;
   if(resource==='hp'?required>=p.hp:resource==='enemyHp'?required>=q.hp:resource==='corpses'?required>p.corpses:resource==='armor'?required>p.armor:required>p.mana)continue;
   if((c.hp||c.type==='location')&&!openSlots(p)&&!positions(s,index).length)continue;
   if(c.type==='location'){list.push({type:'play',index,target:null});continue}
   const ef=effects[c.id];if(ef.can&&!ef.can(s,p,q,index))continue;
   const targets=legalTargets(s,p,q,c,index);
   if(targets?.length)for(const v of targets)list.push({type:'play',index,target:v.uid});
   else if(!targets||c.hp)list.push({type:'play',index,target:null});
 }
 for(const v of locations(p)){
   const c=card(v.id),ef=effects[c.id];
   if(v.cooldown||!ef.play||ef.can&&!ef.can(s,p,q,v))continue;
   const targets=legalTargets(s,p,q,c,v);
   if(!targets)list.push({type:'location',uid:v.uid,target:null});
   else for(const t of targets)list.push({type:'location',uid:v.uid,target:t.uid});
 }
 const ship=building(p);
 if(ship&&p.mana>=launchCost(p))list.push({type:'launch',uid:ship.uid,target:null});
 const defenders=attackDefenders(q);
 for(const u of [p,...crew(p)]){
   const powers=expAbilities(u);
   if(powers.length){
     const n=xPowers[card(u.id).code].length===4?2:attackCount(u);
     if(!u.frozen&&u.attacks<n&&powers.some(k=>expTargets(s,p,k,u)?.length!==0))list.push({type:'location',uid:u.uid,target:null});
     continue
   }
   addAttacks(list,u,defenders);
 }
 if(!skillBlocked(p)){
   const {target,powerCode}=skillFor(p);
   if(s.adventure&&['enemy','unit','foe','friendly'].includes(target)){
     for(const v of legalTargets(s,p,q,{target,type:'spell'})||[])list.push({type:'skill',target:v.uid});
   }else if(target!=='any'&&target!=='ally')list.push({type:'skill',target:null});
   else for(const u of target==='ally'?p.board:[q,...q.board,p,...p.board])if(validTarget(p,u,true)&&(powerCode!=='UNG_917t1'||belongs(u,'野兽')))list.push({type:'skill',target:u.uid});
 }
 if(s.constructed&&p.zBlood&&p.zBloodUsed!==s.turn&&p.corpses>=3){
   for(const u of [...p.board,...q.board])if(validTarget(p,u,true))list.push({type:'blood',target:u.uid});
 }
 list.push({type:'end'});return list;
}
function strike(s,u,t,overflow=false){
 if(!alive(u)||!alive(t))return;
 const p=s.p[u.side],q=s.p[1-u.side];
 if(is(u,'WW_419')&&rng(s)<.5){tempAttack(s,p,3);return}
 if(is(u,'WW_418')&&rng(s)<.5)t=pickOne(s,enemies(q).filter(v=>v!==t))||t;
 for(const fn of hooks.beforeAttack)fn(s,p,q,u,t);
 if(!alive(u)||!alive(t))return;
 if(belongs(u,'海盗'))for(const v of crew(p))if(v!==u&&is(v,'VAC_938'))buff(s,u,1,1);
 u.stealth=false;
 log(s,'attack',p.side,nameOf(u)+'攻击'+nameOf(t),{from:u.uid,target:t.uid,power:u.atk});
 if(is(u,'TLC_107')){damage(s,t,3,u);if(!alive(t))return}
 const counter=t.uid>=2?t.atk:0,life=t.hp;
 const counterSource=counter?sourceOf(t):null;
 const actor=u===p&&p.weapon?{uid:p.uid,side:p.side,...p.weapon}:u;
 const dealt=damage(s,t,u.atk,u===p&&p.felSiphon===s.turn?{...actor,lifesteal:true}:actor);
 if(counter&&!u.attackImmune&&!u.weapon?.xShield&&!(!u.silenced&&card(u.id)?.alwaysImmuneAttacking))damage(s,u,counter,counterSource);
 if(overflow&&dealt>life)damage(s,q,dealt-life,u);
 if(u.uid>=2)passive(u).afterAttack?.(s,p,q,u,t);
 for(const fn of hooks.attack)fn(s,p,q,u,t);
 const pos=p.board.indexOf(u);
 if(pos!==-1)for(const v of [p.board[pos-1],p.board[pos+1]])if(alive(v)&&is(v,'VAC_532'))damage(s,pickOne(s,enemies(q)),1,v);
}
// Keep the result view out of the save and the AI input. Include only
// public effects and the local player's new cards, never either hand.
const rewindViews=new WeakMap();
function visibleRewind(s,preview,face){
 const rows=[],events=preview.events;
 const add=(id,note='')=>{if(card(id))rows.push({id,note})};
 const onTarget=(e,note)=>{
   const v=entity(s,e.target)||entity(preview,e.target);
   if(v?.uid<2)rows.push({hero:v.side,note});
   else add(v?.id||events.find(x=>x.type==='summon'&&x.target===e.target)?.id,note);
 };
 const healing=events.filter(e=>e.type==='heal'&&e.target===0).reduce((sum,e)=>sum+e.value,0);
 const discovering=['CORE_EDR_004','CORE_EDR_004_2026','TIME_EVENT_999'].includes(face.code)&&preview.choice?.side===0;
 if(discovering)for(const id of preview.choice.ids)add(id);
 let sourcePlayed=false,sourceSummoned=false;
 for(const e of events){
   if(e.type==='play'&&e.side===0){
     if(!sourcePlayed&&sameCard(e.id,face)){sourcePlayed=true;continue}
     if(face.code==='TIME_033')add(e.id,'施放');
   }
   if(!e.side&&['gain','draw','burn'].includes(e.type))add(e.id,e.type==='burn'?'手牌已满，已烧毁':'');
   if(e.type==='discard')add(e.id,label(preview.p[e.side])+'弃掉');
   if(e.type==='weapon'&&e.value>0&&face.code==='TIME_034'){
     const owner=preview.p[e.side],w=owner.weapon;
     if(w?.id===e.id)add(modifyCard(e.id,{setAtk:w.atk,setHp:w.durability}),label(owner)+'装备');
   }
   if(e.type==='summon'){
     if(!sourceSummoned&&e.side===0&&sameCard(e.id,face)){sourceSummoned=true;continue}
     const v=entity(preview,e.target);
     const note=face.code==='TIME_610'&&v?Object.keys(words).filter(k=>v[k]).map(k=>words[k]).join(' · '):'';
     add(e.id,note);
   }
   if(e.type==='silence'&&face.code==='TIME_433')onTarget(e,'沉默并消灭');
   if(['TIME_001','TIME_004','TIME_441','TIME_602'].includes(face.code)){
     if(e.type==='damage')onTarget(e,'−'+e.value);
     else if(e.type==='shield'&&!e.value)onTarget(e,'失去圣盾');
   }
 }
 const message=events.find(e=>e.type==='reveal')?.text||'没有产生效果';
 return {rows,healing,discovering,message};
}
function rewindResults(s){
 const ch=s.choice;
 if(ch?.mode!=='rewind'||ch.side!==0||!ch.action)return;
 // Reconstruct the same view after resuming a save, including older saves.
 if(!rewindViews.has(ch)){
   const replay={...s,choice:null};
   rewindChoice(replay,ch.action,ch.left);
   rewindViews.set(ch,rewindViews.get(replay.choice));
 }
 return rewindViews.get(ch);
}
// A preview is isolated from the real state. Only the pre-action seed and
// user's action are needed in a save. Accepting reruns the same seeded action.
function rewindChoice(s,a,left){
 const preview=JSON.parse(JSON.stringify(s));
 run(preview,a,true);
 const seen=[],actor=s.p[s.active],face=card(a.type==='skill'?actor.powerOverride:actor.hand[a.index]);
 if(['CORE_EDR_004','CORE_EDR_004_2026','TIME_EVENT_999'].includes(face.code)&&preview.choice)seen.push(...preview.choice.ids.map(id=>card(id).name));
 for(const e of preview.events){
   if(['gain','draw'].includes(e.type)&&e.id)seen.push(card(e.id).name);
   if(e.type==='summon'&&e.id&&!sameCard(e.id,face)){
     const v=entity(preview,e.target);
     if(face.code==='TIME_610'&&v)seen.push(Object.keys(words).filter(k=>v[k]).map(k=>words[k][0]).join(''));
     else seen.push(card(e.id).name);
   }
   if(['damage','discard','silence'].includes(e.type))seen.push(e.text);
 }
 if(face.code==='TIME_034')for(const p of preview.p)if(p.weapon)seen.push(label(p)+p.weapon.name);
 const limit=face.code==='TIME_610'?4:face.code==='TIME_001'||['CORE_EDR_004','CORE_EDR_004_2026','TIME_EVENT_999'].includes(face.code)?3:2;
 const title=(seen.slice(0,limit).join('、')||'当前结果')+' · 可回溯'+left+'次';
 s.choice={side:s.active,ids:[2077,2078],title,mode:'rewind',action:{...a},left,nextSeed:preview.seed};
 if(s.active===0)rewindViews.set(s.choice,visibleRewind(s,preview,face));
}
function playFree(s,p,c,preferEnemy=false,fixedTarget=null){
 if(typeof c==='number')c=card(c);
 if(!c?.playable||s.phase!=='battle'||(s.freeDepth||0)>=8||(c.hp||c.type==='location')&&!openSlots(p)||c.quest&&(p.quest||questSlots(p)>=5))return false;
 const q=s.p[1-p.side],ef=effects[c.id];
 if(c.type!=='location'&&ef.can&&!ef.can(s,p,q,-1))return false;
 const targets=c.type==='location'?null:legalTargets(s,p,q,c,-1);
 if(targets&&!targets.length&&!c.hp)return false;
 const enemy=preferEnemy&&targets?.filter(v=>v.side!==p.side);
 const t=targets?.includes(fixedTarget)?fixedTarget:targets?.length?pickOne(s,enemy?.length?enemy:targets):null;
 const source=s.source,power=p.castingPower,active=s.active,events=s.events;
 s.freeDepth=(s.freeDepth||0)+1;s.active=p.side;
 run(s,{type:'play',index:-1,target:t?.uid??null,freeId:c.id},true);
 s.events=[...events,...s.events];s.active=active;s.source=source;
 if(power!=null)p.castingPower=power;else delete p.castingPower;
 s.freeDepth--;return true;
}
function finishTrade(s,p,id,code){
 p.deck.splice(Math.floor(rng(s)*(p.deck.length+1)),0,id);
 if(code==='DED_004'){
   const index=pickOne(s,p.hand.map((i,j)=>card(i).type==='spell'?j:null).filter(j=>j!==null));
   if(index!==null)modifyHand(s,p,index,{cost:-1});
 }
 log(s,'trade',p.side,label(p)+'交易了「'+card(id).name+'」',{id});
}
function run(s,a,noRewind=false){
 const p=s.p[s.active],q=s.p[1-s.active],t=a.target==null?null:entity(s,a.target);
 s.events=[];
 if(a.type==='choose'){
   if(s.choice.mode==='rewind'){
     const ch=s.choice;s.choice=null;
     if(a.index===1){
       s.seed=ch.nextSeed;
       if(ch.left>1){rewindChoice(s,ch.action,ch.left-1);s.choice.tried=true;return}
     }
     s.rewound=a.index===1||ch.tried;
     const twin=ch.action.type==='play'&&has(p,'END_036'),face=card(p.hand[ch.action.index]);
     run(s,ch.action,true);
     if(twin&&s.phase==='battle'){
       const prior=s.source;s.source={side:p.side,uid:p.uid,id:face.id};
       s.rewound=!s.rewound;
       effects[face.id]?.play?.(s,p,q,entity(s,ch.action.target),false,crew(p).find(v=>sameCard(v.id,face)),-1,0);
       s.source=prior;settle(s)
     }
     delete s.rewound;return;
   }
   // Highlighting a power's targets is a reversible UI step. Do not run
   // afterChoice, resolve queued effects or settle a second time on cancel.
   if(!s.sim&&s.choice.xGod){
     const aim=abilityAim(s,s.choice,a.index);
     if(aim){s.choice=aim;return}
   }
   const choice=currentChoice(s,s.choice),waiting=s.pending.splice(0);
   const owner=choice.forSide??choice.side,priorSize=s.p[owner].deck.length;
   withPlay(s,choice.playRef,()=>choose(s,choice,a.index));
   // With three or fewer cards, repeated Dredge would otherwise offer the
   // physical card just placed on top again. A draw/summon removes it.
   const next=waiting[0];
   if(isDredge(choice)&&next&&isDredge(next)&&owner===(next.forSide??next.side)&&s.p[owner].deck.length===priorSize){
     next.skipTop=(choice.skipTop||0)+1;
   }
   s.pending.push(...waiting);
   resumeChoices(s);settle(s);return;
 }
 if(a.type==='end'){
   for(const u of [...p.board,...q.board]){
     if(!alive(u))continue;
     const ef=passive(u);
     if(!ef.end&&!ef.eachEnd)continue;
     const triggers=has(s.p[u.side],'TIME_064')?2:1;
     for(let n=0;n<triggers&&alive(u);n++){
       s.source=sourceOf(u);
       if(u.side===p.side&&ef.end)ef.end(s,p,q,u);
       if(ef.eachEnd)ef.eachEnd(s,p,q,u);
       delete s.source;
       settle(s);if(s.phase==='over')return;
     }
   }
   for(const onEnd of hooks.end)onEnd(s,p,q);
   for(const u of [...p.board,...q.board]){
     u.noFace=false;if(u.expire)destroy(s,u);
   }
   settle(s);if(s.phase==='over')return;
   for(const u of [p,...p.board]){
     if(u.frozen&&!is(u,'VAC_328')&&(!u.fresh||u.haste||u.rush)&&(u.attacks||0)<attackCount(u))u.frozen=false;
     u.ready=false;
   }
   for(const u of [p,q,...p.board,...q.board]){
     u.attackImmune=false;
     if(u.tempImmune)u.immune=u.tempImmune=false;
     if(u.tempAtk){u.atk=Math.max(0,u.atk-u.tempAtk);u.tempAtk=0}
   }
   if(p.weapon)p.atk=Math.max(0,p.atk-p.weapon.atk);
   // Temporary cards survive until their owner's end step.
   for(let i=p.hand.length-1;i>=0;i--){
     const c=card(p.hand[i]);if(!c?.temporary)continue;
     if(c.echo||c.repeatable){
       const id=takeFromHand(p,i);
       log(s,'expire',p.side,label(p)+'的临时复制消失',p.side?{}:{id});
     }else discardAt(s,p,i);
   }
   p.mana=Math.min(p.maxMana,p.mana);
   p.hand=p.hand.map(id=>adjacentActive(card(id))||card(id).payHpTurn?modifyCard(id,{handActive:false,payHpTurn:false}):id);
   s.tarSplash=0;
   if(s.turn>=89){s.phase='over';s.winner=-1;s.choice=null;s.pending=[];log(s,'over',-1,'已达到回合上限，平局');return}
   if(p.extraTurn)p.extraTurn=false;else s.active=q.side;
   s.turn++;start(s);return;
 }
 if(a.type==='play'){
   if(!noRewind&&!s.sim){
     const face=card(p.hand[a.index]);
     if(face.text.includes('回溯')&&['CORE_EDR_004','CORE_EDR_004_2026','TIME_EVENT_999','TOT_332','TOT_056','TIME_038t1','TIME_038t2','TIME_000','TIME_001','TIME_002','TIME_003','TIME_004','TIME_008','TIME_014','TIME_018','TIME_033','TIME_034','TIME_038','TIME_433','TIME_441','TIME_602','TIME_610'].includes(face.code)){
       return rewindChoice(s,a,face.code==='TIME_038'?3:1);
     }
   }
   const resource=a.freeId?'mana':payment(s,p,a.index);
   s.xQuick=!a.freeId&&!!expQuick(s,p,a.index);
   const lessons=p.tide?.[a.index],followed=a.freeId?[]:p.follow?.filter(x=>x.slot===a.index&&sameCard(x.id,p.hand[a.index]))||[];
   const price=a.freeId?0:cost(s,p,a.index),id=a.freeId||takeFromHand(p,a.index),c=card(id),ef=effects[id];
   if(!a.freeId)for(const i of [a.index-1,a.index]){
     const next=card(p.hand[i]);if(!next)continue;
     if(next.code==='GDB_341')modifyHand(s,p,i,{cost:-1});
     if(adjacentActive(next))modifyHand(s,p,i,{handActive:true});
   }
   if(!a.freeId){delete p.payEnemyHp;delete p.payCorpses}
   if(resource==='armor')p.armor-=price;
   else if(resource==='corpses'){p.corpses-=price;p.usedCorpses=(p.usedCorpses||0)+price}
   else if(resource==='hp'||resource==='enemyHp'){
     const owner=resource==='hp'?p:q;
     if(s.constructed&&owner.side===s.active&&has(owner,'CATA_155'))owner.maxHp+=price;
     else owner.hp-=price;
     if(price>0)owner.hpChangeTurn=s.turn;
     log(s,'payment',owner.side,label(owner)+'消耗了'+price+'点生命值',{target:owner.uid,value:price});
   }else p.mana-=price;
   if(!a.freeId){delete p.xFrost;delete p.xOff;if(c.hp&&resource==='mana')p.xUnitMana=(p.xUnitMana||0)+price}
   const combo=p.played++>0,edge=a.index===0||a.index===p.hand.length;
   if(hasType(c,'龙'))p.dragonPlayed=true;
   let playRef;
   if(c.secret&&p.side)log(s,'secret',p.side,'敌方使用了一张奥秘牌',{secretClass:c.jobs[0]});
   else playRef=log(s,'play',p.side,label(p)+(a.freeId&&c.type==='spell'?'自动施放':'打出')+'「'+c.name+'」'+(combo&&c.text.includes('连击')?'（连击）':'')+(t?' → '+nameOf(t):''),{id,target:a.target,...(a.freeId&&c.type==='spell'?{autoCast:true}:{})});
   const watchers=crew(p),opponents=crew(q);
   // Annotate the public play only when a passive really produced an event.
   // No synthetic log entries: adjacency still determines counters and volleys.
   const publicPlay=!s.sim&&!c.secret&&s.events.at(-1);
   const notePassive=v=>{
     if(publicPlay?.type==='play'&&v?.uid>=2)(publicPlay.responders??=[]).push(v.uid)
   };
   const spell=c.type==='spell',weapon=c.type==='weapon';
   const murmur=c.hp&&battlecry(c)&&watchers.some(v=>is(v,'GDB_448'));
   const niri=price===1&&watchers.filter(v=>is(v,'TLC_836')).length;
   if(s.constructed&&((typeof constructedCounter==='function'&&constructedCounter(s,p,q,c))||traditionalCounter(s,p,q,c))){
     p.history.push(originalId(c));p.lastCard=originalId(c);settle(s);return;
   }
   const counter=spell&&q.secrets?.find(n=>['EX1_287','CORE_EX1_287','AV_226','AV_113t9'].includes(card(n).code));
   if(counter&&matchesCode(card(counter),'EX1_287')&&reveal(s,q,'EX1_287')){
     p.history.push(originalId(c));p.lastCard=originalId(c);settle(s);return;
   }
   if(counter&&reveal(s,q,card(counter).code)){
     give(s,p,modifyCard(c,{cost:card(counter).code==='AV_113t9'?2:1}));p.history.push(originalId(c));p.lastCard=originalId(c);
     settle(s);return;
   }
   for(let i=0;i<p.hand.length;i++){
     const held=card(p.hand[i]);
     if(!held.handActive&&!adjacentActive(held)&&activationBit(held)&&(held.code==='BE_012'?c.spellSchool==='SHADOW':(held.code==='TOY_054'||held.code==='TSC_643')?spell:price>cost(s,p,i)))modifyHand(s,p,i,{handActive:true});
   }
   if(weapon){p.weaponDiscount=0;equipWeapon(s,p,c)}
   const location=c.type==='location',hero=c.type==='hero';
   if(hero){
     p.heroCard=originalId(c);delete p.skillJob;delete p.powerOverride;p.imbued=false;p.foundHead=false;p.used=false;
     armor(s,p,c.armor||5);
   }
   const anchor=s.spawnBefore;
   if(a.pos!=null)s.spawnBefore=p.board[a.pos]?.uid;
   if(location){p.locationDiscount=0;placeLocation(s,p,c)}
   const neighbor=p.board[a.pos??p.board.length];
   const magnet=c.magnetic&&magneticTarget(c,neighbor)?neighbor:null;
   if(magnet){
     buff(s,magnet,c.atk,c.hp);
     magnet.magnets=[...(magnet.magnets||[]),originalId(c)];
     for(const key of Object.keys(keywords))if(c[key])magnet[key]=true;
     log(s,'buff',p.side,'「'+c.name+'」与'+nameOf(magnet)+'合体',{target:magnet.uid,id});
   }
   if(!a.freeId&&c.miniId)withPlay(s,playRef,()=>insertMini(s,p,c,a.index));
   if(!a.freeId&&c.echo)withPlay(s,playRef,()=>give(s,p,modifyCard(originalId(c),{temporary:true})));
   const u=c.hp&&!magnet?summon(s,p,c,null,true):null;
   if(u&&followed.some(x=>x.kind?.hat))u.hat=true;
   if(u&&publicPlay?.type==='play')publicPlay.boardUid=u.uid;
   if(u)u.playedTurn=s.turn;
   if(u&&niri)for(let k=0;k<niri;k++)buff(s,u,u.atk,u.maxHp);
   if(u&&c.code==='VAC_304')u.learned=lessons||[];
   s.spawnBefore=anchor;
   const draenei=u&&belongs(u,'德莱尼');
   if(draenei){
     buff(s,u,p.draeneiAtk||0,p.draeneiHp||0);
     if(p.draeneiRush)u.rush=u.ready=true;
     if(p.nextBonuses){for(const key of p.nextBonuses)bonus(s,u,key);p.nextBonuses=null}
     p.draeneiAtk=p.draeneiHp=0;p.draeneiRush=false;
   }
   if(spell)for(const v of opponents)if(is(v,'SW_073'))give(s,q,pickOne(s,pool(q,x=>x.type==='spell'&&x.cost===c.cost)));
   if(spell){
     p.castingPower=spellDamage(p,c);p.nextSpellPower=0;p.titanDiscount=0;
     if(p.tide||holds(p,x=>x.code==='VAC_304'))p.tide=p.hand.map((id,i)=>card(id).code==='VAC_304'?[...(p.tide?.[i]||[]),originalId(c)]:null);
     solarRule(p)?.beforeSpell?.(s,p,q,p,c,price);
     for(const v of watchers)if(alive(v)){
       const fx=passive(v);if(!fx.beforeSpell)continue;
       const prior=s.events.length;
       fx.beforeSpell(s,p,q,v,c,price);
       if(s.events.length>prior)notePassive(v)
     }
   }
   const echoBattlecry=p.runiBattlecry===s.turn&&(u||weapon||hero)&&battlecry(c);
   if(echoBattlecry)delete p.runiBattlecry;
   const double=echoBattlecry||(s.constructed&&((spell&&price<=2&&has(p,'VAC_507'))||(u&&battlecry(c)&&p.zHeart===s.turn)||
     (spell&&has(p,'CATA_154')&&!c.jobs.includes('中立')&&!c.jobs.includes(p.job))||
     (u&&battlecry(c)&&card(p.powerOverride)?.code==='JAIL_800hp2'&&(p.history.filter(i=>card(i).hp).length+1)%5===0)))||(u||weapon||hero)&&battlecry(c)&&(has(p,'TIME_064')||has(p,'LOE_077')||p.deepBrann||c.darkGift===8)||spell&&(niri||p.twinSpells>0||p.xDoubleSchool?.[c.spellSchool]||c.spellSchool==='ARCANE'&&crew(p).some(v=>is(v,'TIME_852t1')&&crew(p).some(w=>w!==v&&belongs(w,'龙'))));
   if(spell)for(let i=0;i<p.hand.length;i++){
     const held=card(p.hand[i]);
     if(held.payloadKind==='moon'&&!(held.payload>=3))modifyHand(s,p,i,{payload:Math.min(3,(held.payload||0)+(double?2:1))});
     if(!a.freeId&&held.payloadKind==='music'&&music(held).length<2&&sirenSchools.includes(c.spellSchool))modifyHand(s,p,i,{payload:(held.payload||0)|(1<<sirenSchools.indexOf(c.spellSchool))});
   }
   s.source=u?{...sourceOf(u),playedId:id}:{side:p.side,id,uid:p.uid};
   if(followed.length)s.source.followed=followed;
   if(spell&&p.twinSpells>0){p.twinSpells--;delete p.xTwinYogg}
   if(spell&&(p.lifeSpell||c.lifesteal||has(p,'WW_091')&&c.spellSchool==='FEL')){s.source.lifesteal=true;p.lifeSpell=false}
   const triple=(u||weapon||hero)&&battlecry(c)&&p.shudder;
   const priorTriple=s.tripling,priorUnit=s.triplingUnit;
   if(triple){p.shudder=false;s.tripling=p.side;s.triplingUnit=u?.uid??p.uid}
   let casts=spell?1:0;
   withPlay(s,playRef,()=>{
     if(!location)ef.play?.(s,p,q,t,combo,u,a.index,price);
     for(let n=triple?2:double?1:0;n>0&&(!t||alive(t));n--){
       if(!triple&&!spell&&ef.play&&battlecry(c))notePassive(watchers.find(v=>is(v,'LOE_077')));
       ef.play?.(s,p,q,t,spell&&combo,u,a.index,price);
       if(spell)casts++;
     }
     if(!a.freeId&&c.repeatable)give(s,p,modifyCard(originalId(c),{temporary:true}));
   });
   if(triple){s.tripling=priorTriple;s.triplingUnit=priorUnit}
   if(u&&!u.dormant){
     if(s.choice&&battlecry(c))s.pending.push({deferred:'afterSummon',uid:u.uid});
     else afterSummon(s,u);
   }
   if(murmur&&u)destroy(s,u);
   if(c.darkGift===9&&alive(u))withPlay(s,playRef,()=>summon(s,p,modifyCard(c,{setAtk:2,setHp:2})));
   delete s.source;
   delete p.castingPower;
   const playedId=c.xNatural||originalId(id);
   if(draenei)p.lastDraenei=playedId;
   p.history.push(playedId);p.lastCard=playedId;
   if(c.quest)p.questPlayed=true;
   p.turnCards=[...(p.turnCards||[]),playedId];
   if(u&&alive(u))for(const v of watchers)if(alive(v)&&is(v,'EDR_849'))bonus(s,u);
   if(u)for(const v of opponents)if(alive(v)&&is(v,'TOY_878')){
     transform(s,v,c);v.hp=v.maxHp=4;v.atk=3;
   }
   if(edge)for(const v of watchers)if(alive(v)&&is(v,'TOY_943'))damage(s,pickOne(s,enemies(q)),1,v);
   if(spell){
     solarRule(p)?.spell?.(s,p,q,p,c,price);
     for(const v of watchers){
       if(!alive(v)||!p.board.includes(v))continue;
       const e=passive(v);
       s.source=sourceOf(v);
       const prior=s.events.length;
       e.spell?.(s,p,q,v,c,price);
       if(e.burst&&!v.burst){v.burst=true;e.burst(s,p,q,v,c,price)}
       if(v.spellGift){v.spellGift=false;giftSpellburst(s,p)}
       if(s.events.length>prior&&s.events.slice(prior).some(ev=>['draw','gain','shuffle','summon'].includes(ev.type)))notePassive(v);
       delete s.source;
     }
   }
   for(const fn of hooks.play)fn(s,p,q,c,u,price,t,a.index,followed,casts);
 }else if(a.type==='prepare'){
   const i=a.index,pre=Math.min(cost(s,p,i),p.mana);
   p.mana-=pre;modifyHand(s,p,i,{cost:-pre-1});followCard(s,p,i,{prepared:true,lockUntil:p.turns+1});
   log(s,'prepare',p.side,label(p)+'预备了一张牌',{value:pre,...(p.side?{}:{id:p.hand[i]})});
 }else if(a.type==='trade'||a.type==='forge'){
   const prev=p.hand[a.index],c=card(prev),upgrade=a.type==='trade'?c.tradedId:c.forgedId;
   let id=prev;
   if(upgrade){
     const base=card(originalId(c));const patch={atk:c.atk-base.atk,hp:c.hp-base.hp};
     if(c.costSet)patch.setCost=c.cost;else patch.cost=c.costDelta||0;
     for(const key of extraKeys)if(c[key])patch[key]=true;
     id=modifyCard(c.golden?foilId(upgrade):upgrade,patch);
   }
   if(a.type==='forge'){
     p.mana-=2;p.xForged=true;
     if(c.code==='TTN_724'||c.code==='TTN_724t')id=modifyCard(id,{setCost:Math.max(0,c.cost-2)});
     p.hand[a.index]=id;
     for(const u of crew(p))if(is(u,'TTN_729'))give(s,p,id);
     log(s,'forge',p.side,label(p)+'锻造了「'+c.name+'」',{id});
   }else{
     p.mana--;takeFromHand(p,a.index);
     if(p.deck.length&&has(p,'SW_045')){
       discover(s,p,p.deck,{mode:'toyBox',selfTutor:'trade',tradeId:id,tradeCode:c.code});
     }else{
       draw(s,p,s.adventure&&advPower(p)==='BOM_05_EllingTrias_005p'?2:1);
       finishTrade(s,p,id,c.code);
     }
   }
 }else if(a.type==='location'){
   const u=entity(s,a.uid),ef=effects[u.id];
   if(!u.location){expMenu(s,p,u);if(s.sim)settle(s);return}
   u.cooldown=2;spendLocation(s,p,u);p.locationCount=(p.locationCount||0)+1;
   s.source=sourceOf(u);ef.play?.(s,p,q,t,false,u,-1,0);delete s.source;
   for(const v of crew(p))if(is(v,'VAC_956'))armor(s,p,3);
 }else if(a.type==='launch'){
   p.mana-=launchCost(p);launch(s,p);
 }else if(a.type==='skill'){
   if(!noRewind&&!s.sim&&card(p.powerOverride)?.code==='END_000p')return rewindChoice(s,a,1);
   useSkill(s,p,q,t);
 }else if(a.type==='blood'){
   // Sa'ana's second power does not use mana, exhaust the primary power,
   // or occupy a hand slot. Its once-per-turn marker survives a reload.
   if(!s.constructed||!p.zBlood||p.zBloodUsed===s.turn||p.corpses<3||!alive(t)||t.uid<2||!validTarget(p,t,true))return;
   p.zBloodUsed=s.turn;p.skillUsedTurn=s.turn;p.skillCount=(p.skillCount||0)+1;
   p.corpses-=3;p.usedCorpses=(p.usedCorpses||0)+3;
   const power=byCode('JAIL_446hp');
   log(s,'skill',p.side,label(p)+'使用「'+power.name+'」 → '+nameOf(t),{id:power.id,target:t.uid});
   buff(s,t,3,0);
   for(const v of crew(p))if(is(v,'EDR_470'))buff(s,v,0,2);
   p.usingBlood=true;
   try{for(const fn of hooks.skill)fn(s,p,q,t)}finally{delete p.usingBlood}
 }else if(a.type==='attack'){
   const u=entity(s,a.from);u.attacks=(u.attacks||0)+1;u.ready=u.attacks<attackCount(u);
   strike(s,u,t);
   if(u===p&&p.weapon){
     const w=p.weapon;let spend=true;
     s.source={id:w.id,uid:p.uid,side:p.side};
     for(const fn of hooks.weaponAttack)if(fn(s,p,q,w,t)===false)spend=false;
     delete s.source;
     if(spend&&p.weapon===w)spendWeapon(s,p);
   }
 }
 settle(s);
}
function act(s,a){
 if(!a||typeof a!=='object')return false;
 const legal=a.type==='attack'?attackActions(s,a.from):actions(s);
 const found=legal.find(x=>x.type===a.type&&x.uid===a.uid&&x.from===a.from&&x.index===a.index&&(x.target??null)===(a.target??null));
 if(!found)return false;
 if(a.type==='play'){
   const p=s.p[s.active],c=card(p.hand[a.index]);
   if(a.pos!=null){
     if(!Number.isInteger(a.pos)||a.pos<0||a.pos>p.board.length)return false;
     if((c.hp||c.type==='location')&&!positions(s,a.index).includes(a.pos))return false;
     found.pos=a.pos;
   }else if(c.magnetic&&!openSlots(p))found.pos=positions(s,a.index)[0];
 }
 run(s,found);
 refreshBoardChoice(s);
 const actor=s.p[s.active];
 if(actor.xAutoNext&&!s.choice&&s.phase==='battle'){
   delete actor.xAutoNext;
   const events=s.events;run(s,{type:'end'});refreshBoardChoice(s);s.events=events.concat(s.events);
   if(actor===s.p[s.active])actor.xAutoTurn=s.turn
 }
 return true;
}

// Search uses public board state, hand sizes and the acting player's hand.
// Fully detach effect counters, queued choices, remembered forms and nested
// deathrattles. A hypothetical line must never mutate any other line.
const {ai,aiAsync}=(()=>{
 const unknown=modifyCard(byCode('TIME_053'),{setCost:3,setAtk:3,setHp:3});
 // Open portals publicly guarantee demons. A generic placeholder would
 // cause settle() to discard and reroll the entire deck after every move.
 const demonBack=modifyCard(2111,{setCost:3,setAtk:3,setHp:3});
 const concealedCard=id=>id===unknown||id===demonBack;
 const hp=p=>p.hp+p.armor;
 function copy(x){
   if(!x||typeof x!=='object')return x;
   if(Array.isArray(x)){
     const a=x.slice();
     for(let i=0;i<a.length;i++)if(a[i]&&typeof a[i]==='object')a[i]=copy(a[i]);
     return a;
   }
   const o={};for(const k in x)o[k]=copy(x[k]);return o;
 }
 function mask(s,side){
   const maskList=a=>Array(a?.length||0).fill(unknown);
   const hiddenDeck=v=>Array(v.deck.length).fill(v.portal==null?unknown:demonBack);
   const hideSecrets=id=>card(id)?.secret?unknown:id;
   const p=s.p.map((v,i)=>{
     // A tutor can still see cards explicitly revealed among its options.
     // Ordinary draws are valued as resources, never as known combos.
     if(i===side){
       const deck=hiddenDeck(v);
       const ch=s.choice;
       if(ch&&(isDredge(ch)&&ch.forSide==null||ch.stack||ch.deck||
           ['toyBox','aWaves','aTriangle','aDeckSpell','aTempDeck','aProtocol','aBird','xavius','grader','bRetrieve'].includes(ch.mode))){
         let n=0;
         for(const id of s.choice.ids)if(n<deck.length)deck[n++]=id;
       }
       // Preserve the controller's visible battlecry condition, without
       // exposing card identities or draw order to the search.
       return {...v,deck,rps:[],distinctBack:singletonLibrary(v)?(v.portal==null?unknown:demonBack):null};
     }
     const deck=hiddenDeck(v);
     if(s.choice?.side===side&&s.choice.forSide===i&&(isDredge(s.choice)||s.choice.z==='southsea')){
       s.choice.ids.forEach((id,j)=>{if(j<deck.length)deck[j]=id});
     }
     return {...v,deck,bandPicked:undefined,opening:maskList(v.opening),boundSouls:v.boundSouls&&maskList(v.boundSouls),
       constructed:v.constructed?{mode:v.constructed.mode,side:{},main:[]}:undefined,
       board:v.board.map(u=>u.tCounter?{...u,tCounter:undefined}:u),hand:maskList(v.hand),
       startingCards:maskList(v.startingCards),history:v.history.map(hideSecrets),
       previousCards:v.previousCards.map(hideSecrets),turnCards:v.turnCards.map(hideSecrets),
       lastCard:hideSecrets(v.lastCard),photo:v.photo&&maskList(v.photo),bSwapHand:v.bSwapHand&&maskList(v.bSwapHand),
       follow:[],bSwapFollow:[],tide:[],secrets:[],shortSecrets:[],rps:[]};
   });
   // The real random stream, including the result of a possible rewind, is private.
   const seed=(s.turn*398117+s.next*591+819913)>>>0;
   const concealed=ch=>ch&&({...ch,yes:null,answer:null,nextSeed:seed});
   return copy({...s,p,sim:true,seed,events:[],choice:concealed(s.choice),pending:s.pending.map(concealed)});
 }
 const swings=(u,now)=>!alive(u)||u.frozen||u.cantAttack||is(u,'SC_023')||now&&
   ((!u.ready&&!(u.fresh&&(u.rush||u.haste)))||u.noFace||u.fresh&&u.rush&&!u.haste)?0:
   Math.max(0,attackCount(u)-(now?u.attacks||0:0));
 // Estimate available hero damage through guards, without confusing it with
 // a win. Only a completed simulation can terminate the search as lethal.
 function reach(p,q,now){
   if(q.immuneUntilStart||q.immune&&!q.tempImmune||q.immune&&now)return 0;
   const hits=[];
   for(const u of [p,...p.board]){
     const n=swings(u,now);
     const power=now?u.atk:u===p?(p.weapon?.atk||0):u.atk-(u.tempAtk||0);
     if(power<=0)continue;
     for(let k=0;k<n;k++)if(u!==p||!p.weapon||p.weapon.durability>k)hits.push(power);
   }
   let direct=0;
   const sk=skillFor(p),budget=now?p.mana:Math.min(p.cap,p.maxMana+1)-p.overload;
   if((!now||!p.used)&&budget>=sk.cost){
     const multi=has(p,'TOY_528')||has(p,'TIME_064')?2:1;
     if(sk.hero==='TOY_829')direct=3*multi;
     else if(!sk.hero&&!sk.imbued){
       if(sk.job==='猎人')direct=2*multi;
       if(sk.job==='法师'&&!q.elusive)direct=multi;
       if(sk.job==='死亡骑士'&&openSlots(p))hits.push(1);
       if(!p.frozen&&(!now||!p.attacks)&&(['德鲁伊','恶魔猎手'].includes(sk.job)||sk.job==='潜行者'&&!p.weapon))hits.push(1);
     }
   }
   if(q.shield||hasGuard(q)){
     hits.sort((a,b)=>b-a);
     for(const u of q.board)if(alive(u)&&u.guard&&!u.stealth&&!u.immune){
       if(u.shield)hits.pop();
       let rem=u.hp;
       while(rem>0&&hits.length){
         let i=hits.length-1;
         while(i&&hits[i]<rem)i--;
         rem-=hits.splice(i,1)[0];
       }
       if(u.reborn)hits.pop();
     }
     if(q.shield){if(direct&&(hits.length===0||direct<=hits.at(-1)))direct=0;else hits.pop()}
   }
   for(const a of hits)direct+=a;
   return direct;
 }
 function worth(u){
   if(u.location)return 1.95*u.hp+(u.cooldown?0:.45);
   if(u.building)return .42*(u.atk+u.hp);
   // Excess health still buys time, especially on a taunt. A hard cap made
   // the first attacks into a tall guard look like pure losses.
   const a=Math.max(0,Math.min(22,u.atk-(u.tempAtk||0))),base=Math.min(u.hp,6+a);
   const h=base+Math.min(32,u.hp-base)*(u.guard?.39:.17);
   if(u.dormant)return (.72*a+.52*h)/(1+.24*(u.wakeTurns||1));
   if(u.expire||is(u,'SC_023')&&u.atk===0||!u.silenced&&(card(u.id).baseId||u.id)===2050)return 0;
   const e=passive(u),rattle=hasRattle(u);
   const combat=a*(u.cantAttack?.4:is(u,'WW_382')?3.1:u.windfury?2.18:1.43)+h*.85+
     (is(u,'VAC_936')?Math.min(8,7*a)*.69:0);
   const support=(e.end||e.eachEnd?2.9:0)+(e.burst&&!u.burst?1.5:0)+(e.start?1.6:0)+
     (e.spell||e.afterAttack||e.beforeSpell?1.3:0)+(u.spellPower||0)*1.1+
     (is(u,'TIME_064')?7:0)+(is(u,'TOY_528')?2:0);
   return combat+(u.shield?1.65+a*.45:0)+(u.guard?.95:0)+(a&&u.poison?3.5:0)+
     (u.reborn?1.2+a*.86:0)+(u.lifesteal?.45+a*.27:0)+(u.stealth?.75:0)+
     (u.elusive?.36:0)+(rattle?2.45:0)+support-(u.frozen?.68*a:0);
 }
 function board(p){
   let v=p.weapon?(Math.min(p.weapon.atk,12)*(.55+.58*Math.min(4,p.weapon.durability))+.5):0;
   for(const u of p.board)v+=worth(u);
   return v+(p.board.some(u=>alive(u)&&!u.expire&&u.atk>0)?.85:0);
 }
 function quality(c){
   if(!c||concealedCard(c.id))return 0;
   const stat=c.hp?Math.min(3,c.atk+c.hp-2*c.cost)*.15:0;
   return Math.max(-1,Math.min(2.5,stat+.12*c.rarity+(c.rush||c.shield||c.haste||c.lifesteal?.42:0)+
     (c.forged?.8:0)+(c.miniId?.45:0)+(/抽|发现|消灭|造成.+伤害/.test(c.text)?.34:0)+
     Math.min(2,(card(originalId(c)).cost-c.cost)*.48)));
 }
 function resources(p,side){
   let val=0;
   if(p.side===side){
     for(const id of p.hand){
       const c=card(id);
       val+=id===2016?.8:c.temporary?.05:2.05+.16*Math.min(c.cost,2)+.52*quality(c);
     }
     if(p.hand.length<4)val+=p.hand.length*.24;
   }else val+=p.hand.length*2.15;
   val+=p.maxMana*1.52-p.overload*1.38+(p.imbues||0)*1.8+(p.heroCard?2:0)
     +(p.questPlayed?3.9:0)+(p.quest?3.7*p.quest.n/Math.max(1,p.quest.goal):0)
     +(p.sideQuest?1+p.sideQuest.n*.33:0)+(p.secrets?.length||0)*4.4
     +(p.nextSpellPower||0)*.97+(p.locationDiscount||0)*.42+(p.portal==null?0:4)
     +(p.job==='死亡骑士'?Math.min(10,p.corpses)*.19:0)
     +(p.bHusk?Math.min(20,p.corpses)*.6:0);
   if(p.deck.length<3)val-=(3-p.deck.length)*.9+p.fatigue*2;
   return val;
 }
 const result=(x,side)=>x.winner===side?5000:x.winner===1-side?-5000:-12;
 // Score progress only after resolving the exchange. Do not award free
 // tempo for feeding a growing taunt, healing the enemy or losing a body.
 function progress(x,y,a,side){
   if(a.type!=='attack'||a.target<2||a.from<2)return 0;
   const t=entity(x,a.target),u=entity(x,a.from),left=entity(y,a.target),own=entity(y,a.from);
   if(!t.guard||!alive(left)||left.side===side||u.stealth||(!u.expire&&!alive(own))||
      hp(y.p[1-side])>hp(x.p[1-side])||left.atk>t.atk||passive(t).hurt)return 0;
   const cut=t.hp-left.hp+(t.shield&&!left.shield?1:0);
   if(cut<=0)return 0;
   if(u.expire)return .7;
   const paid=Math.max(0,u.hp-own.hp)+(u.shield&&!own.shield?2:0);
   if(!paid)return .65;
   if(own.hp<=t.atk||paid>cut)return 0;
   return Math.min(2.7,.62*cut);
 }
 function value(x,side){
   if(x.phase==='over')return result(x,side);
   const p=x.p[side],q=x.p[1-side],a=hp(p),b=hp(q);
   const fast=x.style===1,slow=x.style===2;
   const face=x.scout?.face||0,wide=x.scout?.wide||0,walls=x.scout?.walls||0;
   const threat=reach(q,p,x.active!==side);
   const exposure=Math.max(0,threat-a+6);
   const risk=(threat>=a?62:0)+exposure*2.65+Math.max(0,12-a)*.62;
   // Price a credible next-turn push without treating it as guaranteed
   // damage. Public pressure matters even when the opponent can trade.
   const push=reach(p,q,false),race=Math.max(0,Math.min(7,push+5-b));
   const defense=face*(Math.min(a,22)*.35+(hasGuard(p)?2.2:0)-threat*.32);
   const adaptation=defense+wide*Math.min(4,q.board.length)*-.7+
     walls*((hasGuard(q)?-2:0)+p.board.reduce((n,u)=>n+(alive(u)&&(u.poison||u.shield)?1:0),0));
   return board(p)-board(q)*(fast?.99:slow?1.17:1.105)+.92*resources(p,side)-resources(q,side)
     +a*(slow?.58:.40)-b*(fast?.83:slow?.44:.62)+Math.max(0,15-b)*(fast?1.52:1.1)
     +race*.52+Math.min(16,push)*.26+adaptation
     +(p.shield?2.6:0)-(q.shield?2.5:0)-risk;
 }
 // Wide boards can yield 50+ legal attacks on every ply. Independently
 // verify a cheap damage line so pruning cannot discard obvious long kills.
 function* finish(x,side,pause){
   if(x.choice||reach(x.p[side],x.p[1-side],true)<hp(x.p[1-side]))return;
   const y=copy(x),p=y.p[side],q=y.p[1-side];
   let first;
   for(let i=0;i<17;i++){
     if(pause&&pause())yield;
     const root=actions(y),guarded=hasGuard(q);
     const attacks=root.filter(a=>a.type==='attack'&&(guarded||a.target===q.uid));
     const rating=a=>{
       const u=entity(y,a.from),t=entity(y,a.target);
       if(t.shield)return 50-u.atk;
       if(t===q)return u.atk;
       return u.poison||u.atk>=t.hp?30-u.atk:u.atk;
     };
     attacks.sort((a,b)=>rating(b)-rating(a));
     const a=attacks[0]||root.find(a=>a.type==='skill'&&(a.target===q.uid||a.target==null));
     if(!a)return;
     first=first||a;run(y,a);
     if(y.seed!==x.seed||y.choice)return;
     if(y.phase==='over')return y.winner===side?first:null;
   }
 }
 // Prefer a clean trade over losing the same piece to a cheaper retaliation.
 // Look at actual end-of-turn effects and the opponent's public attacks,
 // weapon, active locations and power. No hypothetical enemy hand is played.
 function* reply(x,side,pause){
   const end=copy(x);
   run(end,{type:'end'});
   if(end.phase==='over')return result(end,side);
   if(end.active===side)return value(end,side)+14;
   if(yield* finish(end,1-side,pause))return -5000;
   const before=value(end,side);
   let current=end,worst=before;
   for(let ply=0;ply<3;ply++){
     const q=current.p[1-side],p=current.p[side];
     const lethal=reach(q,p,true)>=hp(p);
     let top=null,low=value(current,side);
     const replies=[];
     for(const a of actions(current)){
       if(!['attack','skill','location','launch'].includes(a.type))continue;
       let urgency=0;
       if(a.type==='attack'){
         const u=entity(current,a.from),t=entity(current,a.target);
         if(a.target===side){
           if(!lethal)continue;
           urgency=100+(p.shield?-u.atk:u.atk);
         }else{
           const kills=!t.shield&&(u.atk>=t.hp||u.poison);
           const survives=u.shield||u.attackImmune||(!t.poison&&u.hp>t.atk);
           urgency=(kills?worth(t):t.shield?3:1)-(survives||u.uid<2?0:worth(u)*.75)
             +(t.guard&&lethal?28:0);
         }
       }else urgency=a.target===side?21:4;
       replies.push({a,urgency});
     }
     replies.sort((a,b)=>b.urgency-a.urgency);
     for(const {a} of replies.slice(0,5)){
       if(pause&&pause())yield;
       const y=copy(current);run(y,a);
       const v=value(y,side);
       if(y.phase==='over'&&v<0)return v;
       if(v<low-.05){low=v;top=y}
     }
     if(!top||top.phase==='over')break;
     current=top;worst=Math.min(worst,low);
   }
   // Score only completed, nonterminal turn boundaries, the distribution
   // used in training. Forced wins and forced losses have priority above.
   const net=globalThis.OpenStoneValue;
   const logit=net?net(end,side):0;
   const outlook=Number.isFinite(logit)?Math.max(-3,Math.min(3,logit)):0;
   return before*.32+worst*.68+4.5*outlook;
 }
 // Collapse duplicate plays only when their local effects agree.
 // Position-sensitive battlecries and magnetic plays retain their choices.
 function moves(x,list){
   const out=[],p=x.p[x.active],seen=new Set();
   for(const a of list){
     if(a.type==='end')continue;
     if(a.type==='choose'&&[2772,2586].includes(x.choice.ids[a.index]))continue; // paging is never a spell
     if(a.type==='play'){
       const id=p.hand[a.index],c=card(id);
       if(concealedCard(id))continue;
       const k=id+'|'+a.target+'|'+(a.index===0||a.index===p.hand.length-1);
       if(seen.has(k)&&!p.follow&&!p.tide&&!/相邻|正中/.test(c.text))continue;
       seen.add(k);
       if(c.magnetic||c.hp&&c.text.includes('相邻')){
         const legal=positions(x,a.index);
         for(const pos of legal)if(!c.magnetic||pos===p.board.length||magneticTarget(c,p.board[pos]))out.push({...a,pos});
         continue;
       }
     }
     out.push(a);
   }
   return out;
 }
 function signature(x){
   let key=x.p[x.active].hand.join(',')+'|'+x.choice?.ids.join(',');
   for(const p of x.p){
     key+='|'+[p.hp,p.armor,p.atk,p.mana,p.used,p.attacks,p.shield,p.weapon?.durability,p.deck.length,p.corpses,p.lastCard,p.played,
       p.heroCard,p.skillJob,p.powerOverride,p.imbues,p.secrets?.join('.'),p.quest?.n,p.nextSkillFree,p.raza,p.mFreeSpell,p.overload].join(',');
     for(const u of p.board)key+=';'+u.id+','+u.atk+','+u.hp+','+(u.attacks||0)+','+(
       !!u.ready+2*!!u.shield+4*!!u.guard+8*!!u.stealth+16*!!u.poison+32*!!u.frozen+64*!!u.silenced+128*!!u.windfury+256*!!u.cooldown);
   }
   return key;
 }
 function choosePublic(s,ch){
   const p=s.p[ch.side],q=s.p[1-ch.side];
   const byRank=fn=>{
     let best=0,v=-Infinity;
     ch.ids.forEach((id,i)=>{const n=fn(card(id));if(n>v){best=i;v=n}});
     return {type:'choose',index:best};
   };
   if(ch.mode==='bBook'){
     // The same card must win across pages. A simulated page turn can
     // auto-resolve a choice which the real game still needs to present.
     let target=0,low=Infinity;
     p.hand.forEach((id,i)=>{
       const c=card(id),price=cost(s,p,i);
       const keep=quality(c)+(price<=p.mana?.95:0)+(c.quest?3:0)
         -.62*Math.max(0,price-p.maxMana-1)-(c.temporary?2:0);
       if(keep<low){low=keep;target=i}
     });
     const index=target-(ch.offset||0),more=ch.ids.indexOf(2586);
     if(index>=0&&index<ch.ids.length&&ch.ids[index]===p.hand[target])return {type:'choose',index};
     return {type:'choose',index:Math.max(0,more)};
   }
   if(ch.rps)return {type:'choose',index:0}; // options are shuffled
   if(ch.quiz||ch.mode==='clue'){
     // Do not examine the private answer stored by the rules.
     return byRank(c=>(ch.answers?.length===0||!ch.answers?4-c.cost:c.cost)+
       (c.jobs.includes(q.job)?1:0));
   }
   if(ch.mode==='rewind'){
     const retry=/没有|失去|我方英雄受到/.test(ch.title);
     return {type:'choose',index:retry?1:0};
   }
   if(ch.mode==='bDeck')return byRank(c=>(c.cost>q.maxMana+1?5:0)-quality(c)-c.cost*.28);
   return null;
 }
 // Reserve face damage while assigning attacks to taunts in board order.
 // This is a bounded candidate generator. Only a legal, deterministic replay
 // on the masked state can override the ordinary search.
 function guardFinish(x,side){
   const q=x.p[1-side];
   if(x.choice||!hasGuard(q)||q.immune||q.immuneUntilStart)return;
   const walls=[],hits=[],need=hp(q);
   for(const t of crew(q))if(t.guard&&!t.stealth&&!t.immune&&!t.immuneUntilStart){
     if(t.shield)walls.push({target:t.uid,hp:1});
     walls.push({target:t.uid,hp:t.hp});
   }
   if(q.shield)walls.push({target:q.uid,hp:1});
   let total=0,count=0,radix=1;
   // The first taunt gives one legal action per attacker, including rush.
   for(const a of actions(x))if(a.type==='attack'&&a.target===walls[0].target){
     const u=entity(x,a.from);
     const face=u.noFace||u.fresh&&u.rush&&!u.haste?0:u.atk;
     const power=u.poison||u.weapon?.poison?Infinity:is(u,'VAC_936')?8*u.atk:u.atk;
     const n=Math.min(attackCount(u)-(u.attacks||0),u.weapon?.durability??4);
     // Mixed radix records attack counts, so permutations share one state.
     hits.push({from:u.uid,face,power,n,radix});
     total+=face*n;count+=n;radix*=n+1;
   }
   if(total<need||count<=walls.length)return;
   hits.sort((a,b)=>a.face-b.face||a.power-b.power);
   const line=[],seen=new Set();
   let replays=3;
   function verify(){
     replays--;
     const y=copy(x);
     for(const a of line){
       if(!act(y,a)||y.seed!==x.seed||y.choice||y.active!==side)return;
       if(y.phase==='over')return y.winner===side?line[0]:null;
     }
     for(let i=0;i<32;i++){
       const a=actions(y).find(a=>a.type==='attack'&&a.target===q.uid);
       if(!a)return;
       run(y,a);
       if(y.seed!==x.seed||y.choice||y.active!==side)return;
       if(y.phase==='over')return y.winner===side?line[0]:null;
     }
   }
   function assign(i,rem,spare,used){
     if(i===walls.length)return verify();
     const key=i+'|'+rem+'|'+used;
     if(seen.has(key))return;
     seen.add(key);
     const target=walls[i].target;
     for(const h of hits){
       if(!h.n||h.face>spare||target===q.uid&&!h.face)continue;
       if(seen.size>=384||!replays)return;
       h.n--;line.push({type:'attack',from:h.from,target});
       const win=rem<=h.power?assign(i+1,walls[i+1]?.hp,spare-h.face,used+h.radix):assign(i,rem-h.power,spare-h.face,used+h.radix);
       if(win)return win;
       h.n++;line.pop();
     }
   }
   return assign(0,walls[0].hp,total-need,0);
 }

 // A full sort is unnecessary: search reads exactly the six highest scores,
 // plus at most three more distinct first moves. Among the first nine
 // distinct moves there are always enough alternatives to those six.
 // Keep equal scores in encounter order, just as stable sort would.
 function retain(top,n,key,limit,distinct=false){
   const score=n[key];
   if(top.length===limit&&score<=top[limit-1][key])return;
   if(distinct){
     const old=top.findIndex(v=>v.first===n.first);
     if(old!==-1){
       if(top[old][key]>=score)return;
       top.splice(old,1);
     }
   }
   let i=top.length;
   while(i>0&&score>top[i-1][key])i--;
   top.splice(i,0,n);
   if(top.length>limit)top.pop();
 }
 function* search(s,scout,pause){
   if(s.phase!=='battle')return null;
   if(s.choice)s={...s,choice:currentChoice(s,s.choice)};
   const side=s.choice?.side??s.active;
   if(s.choice){
     const explicit=choosePublic(s,s.choice);if(explicit)return explicit;
   }
   const live=actions(s);
   if(live.length===1)return live[0];
   // A tiny constructed discovery pool can return another free copy.
   // The bot yields on repeated zero-cost cycles, without limiting human turns.
   if(s.constructed&&!s.choice){
     const recent=s.p[side].turnCards;
     if(recent.length>=12&&new Set(recent.slice(-12).map(coreId)).size<=2){
       const end=live.find(a=>a.type==='end');if(end)return end;
     }
   }
   const root=mask(s,side);
   // Optional local, bounded public tendencies. Never write to live state.
   if(scout&&side===1){
     const clamp=k=>Number.isFinite(scout[k])?Math.min(1,Math.max(0,scout[k])):0;
     root.scout={face:clamp('face'),wide:clamp('wide'),walls:clamp('walls')};
   }
   if(pause&&pause())yield;
   const kill=(yield* finish(root,side,pause))||(!root.choice&&guardFinish(root,side));
   if(kill)return kill;
   if(root.constructed){const force=rivalPlan.priority(root,side,live);if(force)return force;}
   let beam=[{x:root,first:null,adjust:0}],count=0;
   const choose=!!s.choice,pass={type:'end'},candidates=[],leaders=[],visited=new Set();
   const hold=choose?null:{x:root,first:pass,v:value(root,side),adjust:0};
   if(hold){candidates.push(hold);leaders.push(hold)}
   // A fixed work limit keeps replays deterministic. Reserve a lane for
   // high-damage lines, including multi-attack kills beyond three actions.
   const guarded=hasGuard(root.p[1-side]);
   const budget=s.active!==side?8:Math.min(guarded?630:490,170+live.length*(guarded?17:11));
   const maxDepth=s.active!==side?1:11;
   for(let depth=0;depth<maxDepth&&beam.length&&count<budget;depth++){
     const nextTop=[];
     let lane=null,clear=null;
     for(const node of beam){
       const x=node.x;
       if(x.choice&&x.choice.side!==side)continue;
       const choices=moves(x,depth===0?live:actions(x));
       for(const a of choices){
         if(count++>=budget&&depth>0)break;
         if(pause&&pause())yield;
         const first=node.first||a;
         const y=copy(x);
         run(y,a);
         let adjust=node.adjust-.008+progress(x,y,a,side);
         if(root.constructed)adjust+=rivalPlan.adjust(x,y,a,side,depth);
         if(a.type==='play'&&card(x.p[side].hand[a.index])?.hp&&
            y.p[side].board.length>x.p[side].board.length)adjust+=.57;
         if(!depth&&choose){
           const c=card(s.choice.ids[a.index]);
           if(s.choice.mode==='newPower'){
             const p=x.p[side],q=x.p[1-side];
             const future={猎人:hp(q)<=10?12:6,法师:8,术士:hp(p)>14&&p.hand.length<5?10:1,德鲁伊:5,恶魔猎手:5,潜行者:p.weapon?1:6,死亡骑士:5,圣骑士:4,萨满祭司:4,牧师:hp(p)<16?7:3,战士:hp(p)<10?9:3};
             adjust+=.25*(future[c.skillJob]||0);
           }else if(s.choice.target==null&&s.choice.mode!=='bHand'&&!s.choice.unitPage){
             adjust+=quality(c)*.54+Math.min(8,c.cost)*.10+(c.cost<=x.p[side].maxMana+1?.45:-.7);
           }
         }
         const uncertain=y.seed!==x.seed;
         if(y.phase==='over'&&y.winner===side&&!uncertain&&!node.random)return first;
         if(y.phase==='over'&&y.winner===1-side)continue;
         const key=signature(y);if(visited.has(key))continue;visited.add(key);
         const p=y.p[side],q=y.p[1-side];
         const random=node.random||uncertain;
         const burst=reach(p,q,true)-hp(q);
         let v=value(y,side);
         if(uncertain){
           // Don't treat one favourable die roll as a certain win. Price a
           // second independent outcome without touching either real deck.
           if(pause&&pause())yield;
           const alt=copy(x);alt.seed=(alt.seed^0x8f35ab17)>>>0;
           run(alt,a);
           const other=value(alt,side);
           if(y.phase==='over'&&y.winner===side&&other<5000)v=other+12;
           else if(other<v)adjust-=(v-other)*.60;
         }
         // A lethal hit may itself trigger a random draw. Keep a win
         // confirmed by both samples above ordinary board scores, while
         // a deterministic win elsewhere still takes absolute priority.
         if(random&&v===5000)v=!node.random&&uncertain?3000:110;
         v+=adjust;
         const rank=v+Math.min(10,p.mana)*.52+Math.max(-9,burst)*.42;
         const n={x:y,first,adjust,v,rank,burst,random};
         // Preserve a second line which breaks shields and opens a path
         // through taunts, even when the first exchange loses tempo.
         if(guarded){
           let barrier=0;
           for(const t of q.board)if(alive(t)&&t.guard&&!t.stealth&&!t.immune&&!t.immuneUntilStart)
             barrier+=Math.min(40,t.hp)+(t.shield?5:0)+(t.reborn?1:0);
           n.breakthrough=rank*.35-barrier*1.1;
         }
         if(!y.choice){
           retain(candidates,n,'v',6);
           retain(leaders,n,'v',9,true);
         }
         if(y.phase!=='over'){
           retain(nextTop,n,'rank',5);
           // Previously these two lanes were chosen after sorting by rank.
           // Rank must therefore break ties before encounter order.
           if(!lane||burst>lane.burst||(burst===lane.burst&&rank>lane.rank))lane=n;
           if(guarded&&(!clear||n.breakthrough>clear.breakthrough||
               (n.breakthrough===clear.breakthrough&&rank>clear.rank)))clear=n;
         }
       }
     }
     beam=nextTop;
     if(lane&&!beam.includes(lane))beam.push(lane);
     if(clear&&!beam.includes(clear))beam.unshift(clear);
   }
   if(!candidates.length)return live.find(a=>a.type==='end')||live[0];
   if(s.active!==side)return candidates[0].first;
   let best=candidates[0].first,high=-Infinity;
   const finalists=candidates.slice(0,6);
   // Leave room for alternative openings, including the best attack.
   const openings=new Set(finalists.map(n=>n.first));
   for(const n of leaders){
     if(finalists.length>=9||n.v<candidates[0].v-6)break;
     if(!openings.has(n.first)){openings.add(n.first);finalists.push(n)}
   }
   // Compare at least one defensible baseline, even when cards in hand
   // make six different optimistic sequences start with the same move.
   if(hold&&!finalists.includes(hold))finalists.push(hold);
   let fallback=-Infinity;
   for(const n of finalists){
     if(pause&&pause())yield;
     const score=n.x.phase==='over'?n.v:(yield* reply(n.x,side,pause));
     if(score<=-5000){
       // When every line faces lethal, prefer the most resilient board.
       // Never let the tiny per-action tie-break make passing automatic.
       if(high===-Infinity&&n.v>fallback){fallback=n.v;best=n.first}
       continue;
     }
     const v=n.x.phase==='over'?score:score+n.adjust;
     if(v>high){high=v;best=n.first}
   }
   return best;
 }
 // Both entry points enumerate identical nodes. Clocks only decide when
 // to yield to the UI, never how much of a line to search or how to score it.
 function ai(s,scout){return search(s,scout,null).next().value}
 async function aiAsync(s,scout,shouldCancel){
   if(shouldCancel?.())return null;
   const now=globalThis.performance?.now?()=>globalThis.performance.now():Date.now;
   let deadline=now()+8;
   const it=search(s,scout,()=>now()>=deadline);
   try{
     for(;;){
       const step=it.next();
       if(step.done)return step.value;
       // A macrotask gives WebKit a chance to present a frame and process
       // lifecycle events. A microtask alone cannot yield to rendering.
       if(typeof setTimeout==='function')await new Promise(resolve=>setTimeout(resolve,0));
       else await Promise.resolve(); // offline VM without a timer API
       if(shouldCancel?.())return null;
       deadline=now()+8;
     }
   }finally{it.return()}
 }
 return {ai,aiAsync};
})();
globalThis.Engine={restoreLocations,adventureRelics:Object.keys(relicRules),adventureSetup,constructedMatch,constructedMech,traceHand,isElusive,attackActions,boardTargets,expTargets,cancelChoice,canCancelChoice,handHighlight,assembledRule,assemblyPreview,expAbilities,rewindResults,cards,library,card,byCode,tribes,jobs,rules,styles,skill:skills.法师,skillFor,skillBlocked,offer,bundle,runes,launchCost,positions,pick,deck,rivalDeck,create,mulligan,actions,ai,aiAsync,act,entity,cost,payment,locked,hasRattle,spellDamage,boardLimit,originalId,sameCard};
})();
