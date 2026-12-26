// Quest conditions use the supplied 34.0 task sheets. No function, live card
// reference or mutable collection is kept on a saved player's quest.
{
 const repeat=(n,f)=>{for(let i=0;i<n;i++)f(i)};
 const summonMany=(s,p,c,n)=>repeat(Math.min(n,openSlots(p)),()=>summon(s,p,c));
 const onBoard=(p,q)=>[...crew(p),...crew(q)];
 const toss=(s,p,items)=>{
   const added=items.slice(0,Math.max(0,60-p.deck.length));
   if(!added.length)return;
   p.deck.push(...added);shuffle(p.deck,s);shuffled(s,p,added.length);
 };
 const cloneBody=(s,p,u,small=false)=>{
   if(!u)return;
   const v=summon(s,p,u.id);if(!v)return;
   Object.assign(v,u,{uid:v.uid,side:p.side,fresh:true,attacks:0,ready:!!(u.haste||u.rush)});
   if(small){v.atk=v.hp=v.maxHp=1;v.tempAtk=0}
   return v;
 };
 const qToken=(id,name,cost,atk,hp,types,flags,text,ef={})=>token(id,name,atk,hp,types,{rarity:3,...flags,text},cost,ef);
 const choiceIsDiscovery=ch=>!['buff','clue','rewind','bBook','bHand','bDeck'].includes(ch.mode);
 const taskValues={
   TLC_446:[6,byCode('TLC_446t')?.id,'使用6张临时牌。','获得邪能地窟裂隙。'],
   END_017:[2,byCode('END_017t')?.id,'填满手牌，然后清空。','获得提克和托克。'],
   TLC_433:[15,2311,'消耗15份残骸。','泰拉克斯死亡时开启恐怖之墓，地标耗尽时再次召唤它。'],
   TLC_631:[12,2313,'在你的回合对敌人造成刚好2点伤害，总计12次。','打出格里什巨虫后，每次对敌人造成刚好2点伤害时额外造成2点。'],
   TLC_239:[3,2315,'填满你的面板，总计3回合。','永茂之花会在你的英雄攻击后使你的随从获得+2/+2。'],
   TLC_830:[4,2316,'使用攻击力为1，3，5，7的野兽牌各一张。','绍克可依次发现8、6、4攻的野兽各一张，并设为2费。'],
   TLC_460:[7,2317,'发现7张牌。','源生之石会使用你发现时没有选中的其他选项。'],
   TLC_426:[5,null,'召唤5个鱼人。','此后召唤的鱼人获得+1/+1。可重复完成，增益叠加。'],
   TLC_817:[8,null,'分别施放4个神圣法术与4个暗影法术。','两条进度分别奖励生命之息和死亡之触，同时在手中时合体。'],
   TLC_513:[5,2314,'将卡牌洗入你的牌库，总计5次。','暮影大师召唤两个忍者，替换你的英雄技能。'],
   TLC_229:[6,2321,'使用6个不同类型的随从牌。','阿沙隆可以进化两次，此后使用的随从也获得这些进化。'],
   TLC_602:[10,2322,'存活10个回合。','城市之眼随机给你两张旧任务奖励，将其余七张洗入牌库。'],
   VAC_464:[3,null,'使用3张其他职业的牌。','发现两件神奇的战利品。']
 };
 const display=r=>{
   const v=taskValues[r.code];
   let state='',label=r.n+'/'+r.goal;
   if(r.code==='TLC_817'){
     label='圣'+r.holy+' 暗'+r.shadow;
     state='神圣 '+r.holy+'/'+(r.goal/2)+'，暗影 '+r.shadow+'/'+(r.goal/2)+'。';
   }
   if(r.code==='TLC_830')state='尚缺攻击力 '+[1,3,5,7].filter(a=>!r.attacks.includes(a)).join('、')+'。';
   if(r.code==='TLC_229'&&r.n)state='已记录 '+r.matched.join('、')+'。';
   if(r.code==='TLC_426')state='已完成 '+r.rounds+' 轮。';
   const desc=r.code==='TLC_817'?v[2].replaceAll('4',String(r.goal/2)):r.code==='TLC_460'?v[2].replace('7',String(r.goal)):v[2];
   return {...r,label,detail:desc+state+v[3]};
 };
 const startQuest=(s,p,code)=>{
   const key=code==='VAC_464'?'sideQuest':'quest';
   if(p[key]||questSlots(p)>=5)return;
   const face=byCode(code),name=key==='quest'?face.name:'尤朵拉的猎宝之旅';
   const r={id:face.id,name,code,n:0,goal:taskValues[code][0]};
   if(s.constructed&&code==='TLC_817')r.goal=12;
   if(s.constructed&&code==='TLC_460')r.goal=8;
   if(code==='TLC_433')r.base=p.usedCorpses||0;
   if(code==='TLC_817')r.holy=r.shadow=0;
   if(code==='TLC_830')r.attacks=[];
   if(code==='TLC_426')r.rounds=0;
   if(code==='TLC_229'){r.groups=[];r.matched=[]}
   p[key]=display(r);log(s,'quest',p.side,label(p)+'开启「'+name+'」',{id:face.id,value:0});
 };
 const advance=(s,p,code,amount=1,extra={})=>{
   const key=code==='VAC_464'?'sideQuest':'quest',prev=p[key];
   if(prev?.code!==code||amount<=0)return;
   const r=display({...prev,...extra,n:Math.min(prev.goal,prev.n+amount)});
   if(r.n<r.goal){p[key]=r;log(s,'quest',p.side,r.name+' '+r.label,{id:r.id,value:r.n});return}
   p[key]=null;
   log(s,'quest',p.side,label(p)+'完成「'+r.name+'」',{id:r.id,value:r.n});
   if(code==='TLC_426'){
     p.fins=(p.fins||0)+1;
     p.quest=display({...r,n:0,rounds:r.rounds+1});
   }else if(code==='VAC_464'){
     repeat(2,()=>discover(s,p,treasures,{title:'发现一件神奇的战利品',mode:'questLoot'}));
   }else if(taskValues[code][1])give(s,p,taskValues[code][1]);
 };
 for(const code of Object.keys(taskValues)){
   const flags=code==='VAC_464'?{}:{quest:true};
   if(code==='TLC_460')flags.text='任务：发现7张牌。奖励：源生之石。';
   if(code==='TLC_426')flags.text='可重复任务：召唤5个鱼人。奖励：你召唤的鱼人获得+1/+1。';
   if(code==='TLC_817')flags.text='任务：施放4个神圣法术。奖励：生命之息。任务：施放4个暗影法术。奖励：死亡之触。';
   if(byCode(code))reg(code,{flags,play:(s,p)=>startQuest(s,p,code)});
 }
 const merge=(s,p,x,y,product)=>{
   const i=p.hand.findIndex(id=>sameCard(id,x));if(i<0)return;
   const j=p.hand.findIndex(id=>sameCard(id,y));if(j<0)return;
   takeFromHand(p,Math.max(i,j));p.hand[Math.min(i,j)]=product;
   log(s,'gain',p.side,label(p)+'合成「'+card(product).name+'」',{id:product});
 };
 const checkFull=(s,p)=>{
   if(p.quest?.code==='TLC_239'&&s.active===p.side&&p.quest.lastTurn!==s.turn&&!openSlots(p))
     advance(s,p,'TLC_239',1,{lastTurn:s.turn});
 };
 hooks.step.push(s=>{
   for(const p of s.p){
     if(p.quest?.code==='TLC_433')advance(s,p,'TLC_433',(p.usedCorpses||0)-p.quest.base-p.quest.n);
     checkFull(s,p);
     merge(s,p,2318,2319,2320);
     merge(s,p,2369,2370,2371);
   }
 });
 hooks.play.push((s,p,q,c)=>{if(c.temporary)advance(s,p,'TLC_446')});
 const handStep=(s,p)=>{
   if(p.quest?.code!=='END_017')return;
   if(p.hand.length===(p.quest.n?0:10))advance(s,p,'END_017');
 };
 hooks.step.push(s=>{for(const p of s.p)handStep(s,p)});
 hooks.gain.push(handStep);
 hooks.shuffled.push((s,p)=>{if(s.source?.side==null||s.source.side===p.side)advance(s,p,'TLC_513')});
 hooks.end.push((s,p)=>{if(alive(p))advance(s,p,'TLC_602')});
 hooks.start.push((s,p)=>checkFull(s,p));
 hooks.summon.push((s,p,q,u)=>{
   if(p.crystalCore){u.atk=u.hp=u.maxHp=5;u.tempAtk=0}
   if(belongs(u,'鱼人')){
     if(p.fins)buff(s,u,p.fins,p.fins);
     advance(s,p,'TLC_426');
   }
   checkFull(s,p);
 });
 hooks.damage.push((s,v,n,cause)=>{
   if(n!==2||cause?.questBonus||cause?.side==null||cause.side===v.side)return;
   const p=s.p[cause.side];
   if(s.active===p.side)advance(s,p,'TLC_631');
   if(p.colossus&&alive(v))damage(s,v,2*p.colossus,{...cause,questBonus:true});
 });
 // Match dual-tribe and all-tribe minions against still available distinct
 // tribes. A later single-tribe card can free an earlier flexible match.
 const matchTypes=groups=>{
   const matches=new Map(),all=tribes.filter(k=>k!=='全部');
   const add=(i,seen)=>{
     const tags=groups[i].includes('全部')?all:groups[i];
     for(const tag of tags)if(!seen.has(tag)){
       seen.add(tag);
       if(!matches.has(tag)||add(matches.get(tag),seen)){matches.set(tag,i);return true}
     }
     return false;
   };
   groups.forEach((_,i)=>add(i,new Set()));return [...matches.keys()];
 };
 const adopt=(s,u,id)=>{
   if(!alive(u))return;
   switch(id){
     case 2020:guard(s,u);break;
     case 2021:bonus(s,u,'poison');break;
     case 2022:buff(s,u,1,1);break;
     case 2023:buff(s,u,3,0);break;
     case 2024:bubble(s,u);break;
     case 2025:u.plants=true;break;
     case 2026:bonus(s,u,'elusive');break;
     case 2027:bonus(s,u,'windfury');break;
     case 2028:u.stealth=u.temporaryStealth=true;break;
   }
 };
 hooks.play.push((s,p,q,c,u,price,t,index,followed,casts=1)=>{
   if(p.sideQuest&&c.code!=='VAC_464'&&!c.jobs.includes('中立')&&!c.jobs.includes(p.job))advance(s,p,'VAC_464');
   if(u&&p.adaptChoices&&u.uid!==p.adaptSource)for(const id of p.adaptChoices)adopt(s,u,id);
   const r=p.quest;if(!r)return;
   if(r.code==='TLC_830'&&u&&index!==-1&&hasType(c,'野兽')&&[1,3,5,7].includes(c.atk)&&!r.attacks.includes(c.atk))
     advance(s,p,r.code,1,{attacks:[...r.attacks,c.atk]});
   if(r.code==='TLC_229'&&u&&index!==-1&&c.tribes.length){
     const groups=[...r.groups,c.tribes.slice()],matched=matchTypes(groups);
     if(matched.length>r.n)advance(s,p,r.code,1,{groups,matched});
   }
   if(r.code==='TLC_817'&&c.type==='spell'){
     const key=c.spellSchool==='HOLY'?'holy':c.spellSchool==='SHADOW'?'shadow':null;
     if(key&&r[key]<r.goal/2){
       const count=Math.min(r.goal/2,r[key]+casts);advance(s,p,r.code,count-r[key],{[key]:count});
       if(count===r.goal/2)give(s,p,key==='holy'?2318:2319);
     }
   }
 });
 hooks.afterChoice.push((s,p,ch,c)=>{
   if(!choiceIsDiscovery(ch))return;
   advance(s,p,'TLC_460');
   if(!sameCard(p.weapon?.id,2317))return;
   spendWeapon(s,p);
   for(const id of ch.ids)if(id!==c.id&&alive(p)&&alive(s.p[1-p.side]))playFree(s,p,id);
 });
 qToken(2311,'泰拉克斯，魔骸暴龙',5,8,8,['亡灵','野兽'],{},'亡语：开启恐怖之墓。',{death:(s,p)=>placeLocation(s,p,2312)});
 qToken(2312,'恐怖之墓',5,0,0,[],{type:'location',durability:2},'造成4点伤害。亡语：再次召唤泰拉克斯。',{target:'any',play:(s,p,q,t)=>damage(s,t,4),death:(s,p)=>summon(s,p,2311)});
 qToken(2313,'格里什巨虫',5,8,8,['野兽'],{},'战吼：本局对战中，每次对敌人造成刚好2点伤害时，再造成2点。',{play:(s,p)=>{p.colossus=(p.colossus||0)+1}});
 qToken(2314,'暮影大师',3,0,0,[],{type:'hero',armor:8,heroSkill:{name:'隐甲之道',cost:1,text:'抽两张你套牌之外的牌。'}},'战吼：召唤两个有潜行的3/3忍者。你的忍者会在死亡时洗回牌库。',{
   play:(s,p)=>{p.ninjaLoop=true;summonMany(s,p,2242,2)},
   skill:(s,p)=>repeat(2,()=>drawWhere(s,p,c=>!isStarting(p,c)))
 });
 hooks.death.push((s,p,q,u)=>{if(p.ninjaLoop&&sameCard(u.id,2242))toss(s,p,[u.id])});
 qToken(2315,'永茂之花',3,2,0,[],{type:'weapon',durability:5},'在你的英雄攻击后，使你的随从获得+2/+2。');
 hooks.weaponAttack.push((s,p,q,w)=>{if(sameCard(w.id,2315))crew(p).forEach(u=>buff(s,u,2,2))});
 qToken(2316,'绍克，丛林暴君',5,9,9,['野兽'],{rush:true},'突袭。战吼：依次发现攻击力为8、6、4的野兽各一张，费用变为2点。',{
   play:(s,p)=>{
     for(const atk of [8,6,4]){
       const valid=c=>!c.generatedOnly&&hasType(c,'野兽')&&c.atk===atk;
       const options=(s.constructed?constructedPool(s.constructed):cards).filter(valid);
       // Some rotations have no eight-attack beast among the draft offers.
       discover(s,p,options.length?options:library.filter(c=>c.collectible&&valid(c)),{mode:'questBeast',title:'发现攻击力为'+atk+'的野兽'});
     }
   }
 });
 qToken(2317,'源生之石',3,0,0,[],{type:'weapon',durability:8},'发现一张牌后，使用其余选项并失去1点耐久度。');
 const lifeCopy=(s,p,q,t,combo,u)=>cloneBody(s,p,u);
 const darkHit=(s,p,q,u)=>damage(s,pickOne(s,enemies(q)),5,u);
 qToken(2318,'索利托斯，生命之息',5,4,4,['元素'],{guard:true},'嘲讽。战吼：召唤本随从的复制。',{play:lifeCopy});
 qToken(2319,'索利托斯，死亡之触',5,4,4,['元素'],{reborn:true},'复生。亡语：随机对一个敌人造成5点伤害。',{death:darkHit});
 qToken(2320,'索利托斯，循环新生',5,8,8,['元素'],{guard:true,reborn:true},'嘲讽。复生。战吼：召唤本随从的复制。亡语：随机对一个敌人造成5点伤害。',{play:lifeCopy,death:darkHit});
 const adapt=(s,p,u,n,keep=false)=>repeat(n,()=>discover(s,p,[2020,2021,2022,2023,2024,2025,2026,2027,2028],{title:'选择进化效果',mode:'buff',target:u.uid,keep}));
 qToken(2321,'阿沙隆，山巅守卫',5,8,8,['元素','野兽'],{rush:true},'突袭。战吼：进化两次。此后使用的随从获得相同进化。',{
   play:(s,p,q,t,combo,u)=>{p.adaptSource=u.uid;adapt(s,p,u,2,true)}
 });
 hooks.choose.push((s,p,ch,c)=>{
   if(ch.mode==='questBeast'){give(s,p,modifyCard(c,{setCost:2}));return true}
   if(ch.mode==='buff'&&ch.keep){p.adaptChoices=[...(p.adaptChoices||[]),c.id];adopt(s,entity(s,ch.target),c.id);return true}
 });
 // The older rewards are generated-only. They do not enter draft offers.
 const oldRewards=[2323,2324,2325,2326,2327,2328,2329,2330,2333];
 qToken(2322,'拉特维厄斯，城市之眼',5,8,8,[],{},'战吼：随机获得两张勇闯安戈洛任务奖励，将其余奖励洗入牌库。',{
   play:(s,p)=>{const list=shuffle(oldRewards.slice(),s);give(s,p,list.pop());give(s,p,list.pop());toss(s,p,list)}
 });
 qToken(2323,'时空扭曲',5,0,0,[],{spellSchool:'ARCANE'},'每局限一次，获得一个额外回合。',{play:(s,p)=>{if(!p.warped)p.extraTurn=p.warped=true}});
 qToken(2324,'水晶核心',5,0,0,[],{},'本局对战中，你的随从变为5/5。',{play:(s,p)=>{
   p.crystalCore=true;
   for(const u of crew(p)){u.atk=u.hp=u.maxHp=5;u.tempAtk=0}
   for(const zone of [p.hand,p.deck])zone.forEach((id,i)=>{if(card(id).hp)zone[i]=modifyCard(id,{setAtk:5,setHp:5})});
 }});
 qToken(2325,'践踏者',5,8,8,['野兽'],{},'战吼：将你牌库中的随从牌降至0费。',{play:(s,p)=>p.deck.forEach((id,i)=>{if(card(id).hp)p.deck[i]=modifyCard(id,{setCost:0})})});
 qToken(2326,'虚空传送门',5,0,0,[],{},'每个己方回合结束时，从永久传送门召唤两个3/2小鬼。',{target:'space',play:(s,p)=>summon(s,p,2331,-1)});
 qToken(2331,'虚空传送门',11,0,1,[],{},'回合结束时召唤两个3/2小鬼。');
 qToken(2332,'虚空小鬼',2,3,2,['恶魔'],{},'');
 hooks.end.push((s,p)=>{for(const u of p.board)if(sameCard(u.id,2331)&&u.dormant)summonMany(s,p,2332,2)});
 qToken(2327,'卡纳莎女王',5,8,8,['野兽'],{rush:true},'突袭。战吼：将20张迅猛龙洗入你的牌库。',{play:(s,p)=>toss(s,p,new Array(20).fill(2118))});
 qToken(2328,'老鲨嘴',5,8,8,['鱼人'],{},'战吼：用随机鱼人填满手牌。',{play:(s,p)=>{
   const list=cards.filter(c=>c.hp&&hasType(c,'鱼人')&&!c.generatedOnly);
   repeat(10-p.hand.length,()=>give(s,p,pickOne(s,list)));
 }});
 qToken(2329,'嘉沃顿',5,8,8,['野兽'],{},'战吼：连续进化五次。',{play:(s,p,q,t,combo,u)=>adapt(s,p,u,5)});
 qToken(2330,'希望守护者',5,8,8,[],{guard:true},'嘲讽。战吼：将你的英雄生命值变成40。',{play:(s,p)=>{p.hp=p.maxHp=40}});
 qToken(2333,'萨弗拉斯',3,4,0,[],{type:'weapon',durability:2,heroSkill:{name:'死吧，虫子！',text:'随机对一个敌人造成8点伤害。',cost:2}},'战吼：你的英雄技能改为随机对一个敌人造成8点伤害。',{
   play:(s,p)=>{p.powerOverride=2333;p.used=false},skill:(s,p,q)=>damage(s,pickOne(s,enemies(q)),8,p)
 });
 // Eudora's side quest and a dedicated pool of discoverable rewards.
 const treasures=[];
 const loot=(n,name,cost,text,fn,target=null,more={})=>{
   const {atk=0,hp=0,types=[],flags={},...ef}=more;
   const c=qToken(2340+n,name,cost,atk,hp,types,flags,text,{play:fn,target,...ef});
   treasures.push(c);
 };
 const weapon=(atk,durability,extra={})=>({atk,flags:{type:'weapon',durability,...extra}});
 const silenceKill=(s,u)=>{silence(s,u);destroy(s,u)};
 loot(2,'死灵毒药',2,'消灭一个随从。',(s,p,q,t)=>destroy(s,t),'unit');
 loot(3,'变异注射',2,'使一个随从获得+4/+4和嘲讽。',(s,p,q,t)=>{buff(s,t,4,4);guard(s,t)},'unit');
 loot(4,'驱魔者',1,'沉默此武器攻击的随从。',null,null,weapon(3,3));
 loot(5,'极寒之击',5,'对敌方英雄造成8点伤害并冻结。',(s,p,q)=>{damage(s,q,sd(p,8));freeze(s,q)});
 qToken(2372,'血猎犬',1,1,1,['野兽'],{rush:true},'突袭');
 loot(6,'布巴',5,'战吼：召唤六只1/1的突袭血猎犬，令它们攻击一个敌方随从。',(s,p,q,t)=>{
   const pack=Array.from({length:6},()=>summon(s,p,2372)).filter(Boolean);
   for(const u of pack)if(alive(t))strike(s,u,t);
 },'enemy',{atk:8,hp:8,types:['野兽']});
 loot(7,'神圣典籍',8,'沉默并消灭一个随从，然后召唤它的10/10复制。',(s,p,q,t)=>{silenceKill(s,t);summon(s,p,modifyCard(t.id,{setAtk:10,setHp:10}))},'unit');
 loot(8,'硬壳横行蟹',3,'战吼：消灭一个随从，获得其攻击力与生命值。',(s,p,q,t,c,u)=>{if(t){buff(s,u,t.atk,t.hp);destroy(s,t)}},'unit',{atk:3,hp:3,types:['野兽']});
 loot(9,'浮光掠影',3,'抽两张牌，获得4点护甲值。',(s,p)=>{draw(s,p,2);armor(s,p,4)});
 loot(10,'望远镜',1,'复制对手一张随机手牌，使其费用减少3点。',(s,p,q)=>{const id=pickOne(s,q.hand);if(id!=null)give(s,p,opponentCopy(id,{cost:-3}))});
 loot(11,'发条助手',3,'本局对战你每施放一个法术，获得+1/+1。',null,null,{atk:1,hp:1,types:['机械'],spell:(s,p,q,u)=>buff(s,u,1,1)});
 hooks.summon.push((s,p,q,u)=>{
   if(sameCard(u.id,2351)){
     const n=p.history.filter(id=>card(id).type==='spell').length;
     buff(s,u,n,n);
   }
 });
 loot(12,'谜之匣',3,'将所有随从随机变形成费用增加3点的随从。',(s,p,q)=>{
   for(const v of onBoard(p,q))transform(s,v,pickOne(s,cards.filter(x=>x.hp&&x.cost===card(v.id).cost+3)));
 });
 loot(14,'超级能量枪',3,'剧毒。英雄攻击时免疫。',null,null,weapon(1,4,{poison:true}));
 loot(15,'侏儒军刀',5,'赋予一个随从突袭、风怒、圣盾、吸血、剧毒、嘲讽和潜行。',(s,p,q,t)=>{
   for(const key of ['rush','windfury','shield','lifesteal','poison','guard','stealth'])bonus(s,t,key);
 },'unit');
 loot(16,'裂解魔杖',5,'沉默并消灭所有敌方随从。',(s,p,q)=>crew(q).forEach(v=>silenceKill(s,v)));
 qToken(2373,'蛇',1,1,1,['野兽'],{rush:true,reborn:true,poison:true},'突袭，剧毒，复生。');
 loot(17,'异鳞之杖',5,'召唤三条有突袭、剧毒与复生的1/1蛇。',(s,p)=>summonMany(s,p,2373,3),'space');
 loot(18,'坎努匹克陶罐',3,'你的随从获得亡语，随机召唤一个传说随从。',(s,p)=>crew(p).forEach(v=>{v.jarCount=(v.jarCount||0)+1}));
 hooks.rattle.push((s,p,q,u)=>{if(u.jarCount)repeat(u.jarCount,()=>summon(s,p,pickOne(s,cards.filter(c=>c.rarity===3&&c.hp&&!c.generatedOnly))))});
 loot(19,'远古映像',4,'用一个随从的1/1复制填满你的面板。',(s,p,q,t)=>repeat(openSlots(p),()=>cloneBody(s,p,t,true)),'unit');
 loot(20,'香蕉分裂',5,'使一个友方随从获得+2/+2，并召唤它的两个复制。',(s,p,q,t)=>{buff(s,t,2,2);repeat(2,()=>cloneBody(s,p,t))},'ally');
 qToken(2374,'砰砰机器人',1,1,1,['机械'],{},'亡语：随机对一个敌人造成1至4点伤害。',{death:(s,p,q,u)=>damage(s,pickOne(s,enemies(q)),1+Math.floor(rng(s)*4),u)});
 loot(21,'砰砰箱',4,'召唤七个砰砰机器人。',(s,p)=>summonMany(s,p,2374,7),'space');
 loot(22,'蜡油暴怒者',3,'亡语：再次召唤本随从。',null,null,{atk:5,hp:1,types:['元素'],death:(s,p)=>summon(s,p,2362)});
 loot(23,'火焰余烬',10,'向随机敌人射出三个各造成8点伤害的火球。',(s,p,q)=>{const d=sd(p,8);repeat(3,()=>damage(s,pickOne(s,enemies(q)),d))});
 loot(24,'亡者之书',14,'每有一个随从死亡便少1费。对所有敌人造成7点伤害。',(s,p,q)=>{const d=sd(p,7);enemies(q).forEach(v=>damage(s,v,d))},null,{cost:(s,p)=>14-p.deaths.length-s.p[1-p.side].deaths.length});
 // 号角只召唤，不触发战吼。随从被回手后再打出时可正常触发。
 const noisy={guard:true,shield:true};
 token(2376,'吵吵机器人',1,2,['机械'],noisy,2);
 token(2377,'闹闹机器人',3,4,['机械'],noisy,5);
 token(2378,'吵吵模组',2,4,['机械'],{...noisy,jobs:['圣骑士'],set:'BOOMSDAY',magnetic:true,text:'磁力，圣盾，嘲讽。'},4);
 token(2379,'吵吵演艺团',3,6,['机械'],{...noisy,jobs:['圣骑士'],set:'BATTLE_OF_THE_BANDS',text:'嘲讽，圣盾。亡语：召唤三个1/2并具有嘲讽和圣盾的机械。'},9,
   {death:(s,p)=>summonMany(s,p,2376,3)});
 token(2380,'吵吵歌迷',1,2,['机械'],{text:'战吼：本随从存活时，所选随从无法攻击。'},1,{
   target:'unit',play:(s,p,q,t,c,u)=>{
     if(!t)return;
     s.qFans=true;t.qFans=[...(t.qFans||[]),u.uid];t.cantAttack=true;
   }
 });
 const refreshFans=(s,p,q)=>{
   if(!s.qFans)return;
   for(const v of onBoard(p,q))if(v.qFans?.length){
     v.qFans=v.qFans.filter(uid=>{const fan=entity(s,uid);return alive(fan)&&!fan.silenced&&sameCard(fan.id,2380)});
     if(!v.qFans.length)v.cantAttack=sameCard(v.id,2460);
   }
 };
 hooks.death.push(refreshFans);
 hooks.step.push(s=>refreshFans(s,s.p[0],s.p[1]));
 loot(25,'吵吵号角',8,'用吵闹的随从填满你的面板。',(s,p)=>repeat(openSlots(p),()=>summon(s,p,pickOne(s,[2376,2377,2378,2379,2380]))),'space');
 // 吵吵模组和吵吵演艺团均来自 34.0 已经轮换的圣骑士系列。
 reg('TIME_016',{play:(s,p)=>{
   const old=[...cards,card(2378),card(2379)].filter(c=>!c.generatedOnly&&c.jobs.includes('圣骑士')&&hasType(c,'机械')&&isPast(c));
   discover(s,p,old,{mode:'earlierMech',title:'发现一张来自过去的圣骑士机械牌'});
 }});
 hooks.choose.push((s,p,ch,c)=>{
   if(ch.mode!=='earlierMech')return;
   give(s,p,modifyCard(c,{atk:5,hp:5}));return true;
 });
 loot(26,'残暴的奴隶主',3,'在你的回合结束时召唤本随从的复制。',null,null,{atk:3,hp:3,end:(s,p,q,u)=>cloneBody(s,p,u)});
 qToken(2375,'美女野兽',5,8,8,[],{},'');
 loot(27,'野兽美女',3,'突袭。攻击随从并存活后变为8/8。',null,null,{atk:2,hp:6,flags:{rush:true},afterAttack:(s,p,q,u,t)=>{if(t.uid>=2&&alive(u))transform(s,u,card(2375))}});
 loot(28,'吸血鬼之牙',3,'消灭一个随从并为你的英雄恢复等同于其生命值的数值。',(s,p,q,t)=>{const hp=t.hp;destroy(s,t);heal(s,p,hp)},'unit');
 loot(29,'奎尔德拉的剑刃',1,'与剑柄合成奎尔德拉。',null,null,weapon(2,2));
 loot(30,'奎尔德拉的剑柄',1,'使一个随从获得+3/+3。',(s,p,q,t)=>buff(s,t,3,3),'unit');
 qToken(2371,'奎尔德拉',6,4,0,[],{type:'weapon',durability:4},'在你的英雄攻击后，对所有敌人造成4点伤害。');
 hooks.beforeAttack.push((s,p,q,u,t)=>{
   if(u!==p)return;
   if(sameCard(p.weapon?.id,2344)&&t.uid>=2)silence(s,t);
   if(sameCard(p.weapon?.id,2354))p.attackImmune=true;
 });
 hooks.weaponAttack.push((s,p,q,w)=>{
   if(sameCard(w.id,2354))p.attackImmune=false;
   if(sameCard(w.id,2371))enemies(q).forEach(v=>damage(s,v,4,w));
 });
}
