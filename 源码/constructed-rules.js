// Constructed class cards. Loaded inside the engine closure, also in the
// opponent worker. Only numbers, strings and plain records enter game state.
let setupConstructedClasses,constructedCounter;
// Keep provenance on the physical copy through draws, discounts, shuffles
// and saves. An identical card in the original deck must keep its own cost.
function opponentCopy(c,patch){
 return modifyCard(c,{...patch,opponentCopy:true});
}
// Keep choices encoded on the individual card, not in a global lookup table.
// Reading a replay or the opponent worker therefore shows the same result.
function classPayloadText(c){
 if(!c.payload)return;
 if(c.payloadKind==='zTrial'){
   const first=byCode('CAP_405t'+Math.floor(c.payload/10)),next=byCode('CAP_405t'+(c.payload%10));
   const prefix=c.code==='CAP_405tb2'?'1回合后，':c.code==='CAP_405tb3'?'4回合后，':'';
   if(first&&next)c.text=prefix+first.text+next.text
 }else if(c.payloadKind==='kazakus'){
   const parts=[Math.floor(c.payload/512)-1,c.payload%512-1];
   c.components=parts.map(i=>card(c.ingredients[i]));
   c.text=c.components.map(x=>x.text).join('');
   c.target=parts.includes(0)?'any':null;
 }else if(c.payloadKind==='zPotion'){
   const extra=['随机对一个敌人造成3点伤害。','对所有随从造成2点伤害。','使你的随从获得+2生命值。','随机复活一个友方随从。'];
   c.text=(c.payload%2?'抽一张牌。':'获得4点护甲值。')+extra[Math.floor((c.payload-1)/2)]
 }else if(c.payloadKind==='zNature'){
   const spell=card(c.payload);if(spell)c.text='战吼：施放「'+spell.name+'」。'+spell.text
 }else if(c.payloadKind==='zSear')c.text=c.text.replace('8点',c.payload+'点');
 else if(c.payloadKind==='zShadow'){
   const v=card(c.payload);if(v)c.text='抽到时施放。召唤「'+v.name+'」的一个复制。'
 }
}
{
 const C=byCode,I=k=>C(k)?.id,code=n=>card(n)?.code;
 const ids=ks=>ks.split(' ').map(I).filter(Boolean);
 const register=(keys,e)=>{for(const k of keys.split(' '))if(C(k))reg(k,{...effects[I(k)],...e})};
 const play=(k,fn,target=null,extra={})=>register(k,{play:fn,target,...extra});
 const battle=(k,fn,target=null)=>play(k,(s,p,q,t,b,u,i,n)=>{if(u)fn(s,p,q,u,t,b,i,n)},target);
 const death=(k,fn)=>register(k,{death:fn}), end=(k,fn)=>register(k,{end:fn});
 const hero=(k,skill,power,target,cost=2,act=null)=>register(k,{flags:{heroSkill:{name:C(skill)?.name||'',text:C(skill)?.text||'',cost,target}},skill:power,play:act});
 const each=(n,fn)=>{for(let i=0;i<Math.min(n,100);i++)fn(i)};
 const sample=(s,a,n)=>shuffle(a.slice(),s).slice(0,n), pick=pickOne;
 const minion=c=>!!c?.hp,spell=c=>c?.type==='spell',beast=c=>minion(c)&&hasType(c,'野兽'),mech=c=>minion(c)&&hasType(c,'机械'),dragon=c=>minion(c)&&hasType(c,'龙'),holy=c=>c?.spellSchool==='HOLY',shadow=c=>c?.spellSchool==='SHADOW';
 const legendary=c=>c?.rarity===3,dr=c=>minion(c)&&(effects[c.id]?.death||c.text.includes('亡语'));
 const both=(p,q)=>[...crew(p),...crew(q)],all=(p,q)=>[...enemies(p),...enemies(q)];
 const from=(s,f)=>(s.constructed&&pick(s,constructedPool(s.constructed).filter(f)))||pick(s,cards.filter(f)), at=(s,n,f=()=>true)=>from(s,c=>minion(c)&&c.cost===n&&f(c));
 const hit=(s,p,t,n)=>damage(s,t,sd(p,n)),mass=(s,a,n,source)=>a.forEach(t=>damage(s,t,n,source));
 const split=(s,q,n)=>each(n,()=>damage(s,pick(s,enemies(q)),1));
 const rush=u=>{if(!u)return;u.rush=true;if(u.fresh&&!u.attacks)u.ready=true};
 const giveN=(s,p,k,n=1)=>each(n,()=>give(s,p,typeof k==='string'?C(k):k));
 const many=(s,p,k,n=1,patch)=>each(Math.min(n,openSlots(p)),()=>summon(s,p,patch?modifyCard(C(k),patch):C(k)));
 const more=(p,n)=>p.mana=Math.min(p.cap,p.mana+n);
 const ramp=(p,n,full=false)=>{const a=p.maxMana;p.maxMana=Math.min(p.cap,p.maxMana+n);if(full)more(p,p.maxMana-a)};
 const spend=(p,n)=>{if(p.corpses<n)return false;p.corpses-=n;p.usedCorpses=(p.usedCorpses||0)+n;return true};
 const mix=(s,p,a,from)=>{const list=a.filter(i=>card(i)).slice(0,Math.max(0,60-p.deck.length));if(list.length){p.deck.push(...list);shuffleDeck(s,p,list.length,from)}};
 const slots=(p,pred=()=>true)=>p.hand.map((id,i)=>pred(card(id),i)?i:-1).filter(i=>i>=0);
 const hand=(s,p,pred,patch)=>slots(p,pred).forEach(i=>modifyHand(s,p,i,patch));
 const pile=(p,pred,patch)=>p.deck=p.deck.map(i=>pred(card(i))?modifyCard(i,patch):i);
 const everywhere=(s,p,a,h,pred=minion,skip=null)=>{
   hand(s,p,pred,{atk:a,hp:h});pile(p,pred,{atk:a,hp:h});
   crew(p).filter(v=>v!==skip&&pred(card(v.id))).forEach(v=>buff(s,v,a,h))
 };
 const del=(a,i)=>i>=0?a.splice(i,1)[0]:undefined;
 const randomTake=(s,p,pred=minion,inHand=false)=>{
   const list=inHand?p.hand:p.deck,j=pick(s,list.map((id,i)=>pred(card(id))?i:-1).filter(i=>i>=0));
   if(j!=null)return inHand?takeFromHand(p,j):del(list,j)
 };
 const pull=(s,p,pred=minion,inHand=false)=>openSlots(p)?summonFrom(s,p,inHand?'hand':'deck',randomTake(s,p,pred,inHand)):null;
 const getDeck=(s,p,c,patch)=>{const n=p.deck.lastIndexOf(c.id);if(n<0)return;del(p.deck,n);return take(s,p,patch?modifyCard(c,patch):c.id)};
 const steal=(s,p,v)=>{if(!alive(v)||v.uid<2||v.side===p.side||!openSlots(p))return;
   const old=s.p[v.side];if(!old.board.includes(v))return;del(old.board,old.board.indexOf(v));p.board.push(v);
   Object.assign(v,{side:p.side,attacks:0,fresh:true,ready:!!(v.rush||v.haste)});return v};
 const clone=(s,p,t,patch={})=>{
   if(!alive(t))return;
   const v=summon(s,p,t.id);if(!v)return;
   Object.assign(v,JSON.parse(JSON.stringify(t)),{uid:v.uid,side:p.side,attacks:0,fresh:true,ready:!!(t.rush||t.haste),...patch});return v
 };
 const stats=(u,a,h)=>{if(alive(u))Object.assign(u,{atk:a,hp:h,maxHp:h,tempAtk:0})};
 const extreme=(s,a,price,high=true)=>{if(!a.length)return;const n=(high?Math.max:Math.min)(...a.map(price));return pick(s,a.filter(i=>price(i)===n))};
 const same=(i,k)=>code(i)===k,edge=(p,i)=>i===0||i===p.hand.length;
 const boardCount=(p,k)=>crew(p).filter(v=>is(v,k)).length;
 const hold=(s,p,i,a)=>i>=0&&i<p.hand.length?followCard(s,p,i,a):null;
 const marked=(p,i,a)=>p.follow?.find(r=>r.slot===i&&r.kind?.[a]!==undefined&&sameCard(r.id,p.hand[i]))?.kind;
 const playedMark=(s,k)=>s.source?.followed?.find(r=>r.kind?.[k])?.kind?.[k];
 const choose=(s,p,options,kind,title,extra={})=>discover(s,p,typeof options==='string'?ids(options):options,{mode:'buff',four:true,z:kind,title,...extra});
 const aim=(s,p,targets,kind,title,extra={})=>selectUnit(s,p,targets,{title,z:kind,...extra});
 const handlers=Object.create(null);
 hooks.choose.unshift((s,p,ch,c)=>{if(!ch.z||!handlers[ch.z])return false;handlers[ch.z](s,p,s.p[1-p.side],ch,c,entity(s,ch.uid));return true});
 const fromDeck=(s,p,kind)=>discover(s,p,p.deck,{mode:'toyBox',selfTutor:kind});
 // Resume pending discoveries saved before the remaining-deck queue was introduced.
 handlers.takeDeck=(s,p,q,ch,c)=>getDeck(s,p,c,ch.patch);
 const copyOpp=(s,p,opts)=>discover(s,p,opts,{z:'stealCopy'});
 handlers.stealCopy=(s,p,q,ch,c)=>give(s,p,opponentCopy(c));
 battle('DAL_729 CORE_DAL_729',(s,p,q)=>copyOpp(s,p,q.hand));
 battle('CFM_605 CORE_CFM_605',(s,p,q)=>{if(holds(p,dragon))copyOpp(s,p,q.deck)});
 play('ETC_074',(s,p,q)=>copyOpp(s,p,q.history));
 battle('BAR_081',(s,p,q)=>discover(s,p,q.deck,{z:'southsea',forSide:q.side}));
 handlers.southsea=(s,p,q,ch,c)=>{
   give(s,p,opponentCopy(c));
   getDeck(s,q,c);
 };
 const handChoice=(s,p,action,offset=0)=>{
   if(!p.hand.length)return;
   const next=p.hand.length-offset>4, list=p.hand.slice(offset,next?offset+3:offset+4);
   if(next)list.push(2586);
   const ch={side:p.side,z:'hand',mode:'buff',four:true,title:'选择一张手牌',ids:list,action,offset,next};
   if(s.sim)handlers.hand(s,p,s.p[1-p.side],{...ch,selected:0});else if(s.choice)s.pending.push(ch);else s.choice=ch;
 };
 handlers.hand=(s,p,q,ch)=>{
   const i=ch.offset+ch.selected;if(ch.next&&ch.selected===3)return handChoice(s,p,ch.action,i);
   if(p.hand[i]==null)return;
   if(ch.action==='discard')discardAt(s,p,i);
   else if(ch.action==='coin')p.hand[i]=p.zCoin||2016
 };
 const zTurn=(p,s)=>{if(p.zTurn?.at!==s.turn)p.zTurn={at:s.turn,died:0,hit:[],spellDmg:0};return p.zTurn};
 const initial=(p,k)=>(p.constructed?.main||p.startingCards).some(i=>same(i,k));
 const setPower=(p,k)=>{if(I(k)){p.powerOverride=I(k);p.imbued=false;p.used=false}};
 const quantity=(p,k)=>p.history.filter(i=>same(i,k)).length;
 const restore=(s,p,v)=>{if(!v)return;const prev=s.source;s.source=sourceOf(v);passive(v).end?.(s,p,s.p[1-p.side],v);s.source=prev};
 const delayed=(p,key,n,values={})=>(p.zLater??=[]).push({key,at:p.turns+n,...values});
 const forever=(p,k)=>p[k]=(p[k]||0)+1;
 const schoolCards=(p,k)=>p.history.filter(i=>card(i)?.spellSchool===k&&spell(card(i)));
 const drawStep=(s,p,n=1,patch)=>{const i=p.hand.length;draw(s,p,n,patch);return p.hand.length>i?card(p.hand[i]):null};
 const bounce=(s,p,t,patch)=>{if(!alive(t)||!p.board.includes(t))return;if(p.hand.length>=10){destroy(s,t);return}
   del(p.board,p.board.indexOf(t));give(s,p,modifyCard(t.id,patch),false,t.uid);log(s,'return',p.side,'移回手牌',{target:t.uid,id:t.id})};
 const hChoice=(s,p,options,title)=>choose(s,p,options,'branch',title,{aBoth:true});
 handlers.branch=(s,p,q,ch,c)=>effects[c.id]?.play?.(s,p,q,null,false,null,-1,0);
 const lose=(s,q)=>{q.bHusk=false;q.hp=0;log(s,'damage',q.side,'英雄被消灭',{target:q.uid,value:0,lifeAfter:0})};
 const as=(s,p,c,fn)=>{const prev=s.source;s.source={side:p.side,id:c.id,uid:p.uid};try{return fn()}finally{s.source=prev}};
 const controlEnemy=(s,p,q)=>steal(s,p,pick(s,crew(q)));
 const fromAny=(s,p,f,patch)=>discover(s,p,generatedCards(p,f).map(c=>patch?modifyCard(c,patch):c.id));
 const moreCopies=(s,p,q,u,t,b,i)=>p.history.some(j=>same(j,'CATA_557'));
 const nCoin=i=>code(i)==='GAME_005'||originalId(i)===2016||/^JAIL_504t[23]?$/.test(code(i));
 // Pair a printed wild reprint with its registered core edition.
 for(const code of Object.keys(codes)){
   const c=C(code),core=C('CORE_'+code);
   if(core?.playable&&!c.playable&&core.name===c.name&&!c.jobs.includes('中立')){
     const e=effects[core.id];if(e&&Object.keys(e).length)reg(code,{...e})
   }
 }
 // Explicit side-switching and prevention windows precede the payment effects.
 constructedCounter=(s,p,q,c)=>{
   if(c.hp&&reveal(s,q,'MAW_006'))return true;
   if(spell(c)&&reveal(s,q,'DMF_236')){
     const other=from(s,x=>spell(x)&&x.cost===c.cost&&x.code!==c.code);
     if(other)playFree(s,p,other);return true
   }
   return false
 };
 // These engine operations also happen during simulation. All state added
 // here is serializable, so a replay can start on either side of a choice.
 const oldDamage=damage,oldHeal=heal,oldTake=take,oldAttack=attackDefenders,oldActions=actions,oldUse=triggerSkill;
 damage=function(s,u,n,source=null){
   if(!s.constructed||!alive(u)||n<=0||u.immune||u.immuneUntilStart)return oldDamage(s,u,n,source);
   const src=source||s.source,actor=s.p[src?.side];
   if(actor&&actor.side===s.active&&src?.id&&hasType(card(src.id),'海盗'))n+=boardCount(actor,'CAP_104');
   if(u.uid<2){
     const q=s.p[1-u.side];
     if(s.active===u.side&&(u.zTamsin||has(u,'VAC_501')))return damage(s,u.zTamsin?q:pick(s,enemies(q)),n,source);
     if(u.shield)return oldDamage(s,u,n,source);
     if(is(u.weapon,'BT_781')&&code(u.weapon.id)!=='CORE_BT_781'){spendWeapon(s,u);return 0}
     n+=boardCount(u,'SW_446')+boardCount(q,'SW_446');
     if(u.zReduce)n=1;
     if(s.active===u.side&&has(u,'CATA_155')&&n>u.armor){u.maxHp+=n-u.armor;n=u.armor;if(!n)return 0}
   }
   const hp=u.hp,value=oldDamage(s,u,n,source);
   if(u.uid<2&&u.side===s.active&&hp!==u.hp)forever(u,'zHp');
   return value
 };
 heal=function(s,u,n,source=s.source){const v=oldHeal(s,u,n,source);if(s.constructed&&v&&u?.uid<2&&u.side===s.active)forever(u,'zHp');return v};
 take=function(s,p,id){if(p.zOver&&p.hand.length>=10&&card(id))p.zOver.push(modifyCard(id,{cost:-1}));return oldTake(s,p,id)};
 attackDefenders=function(q){return q.zIgnoreGuard?[q,...crew(q).filter(u=>!u.stealth)]:oldAttack(q)};
 actions=function(s){const a=oldActions(s),p=s.p[s.active];
   if(!s.constructed||p?.zEdge!==s.turn||s.choice)return a;
   return a.filter(x=>x.type!=='play'||x.index===0||x.index===p.hand.length-1)
 };
 triggerSkill=function(s,p,t=null){
   if(!s.constructed)return oldUse(s,p,t);
   const sk=skillFor(p);
   if(!sk.hero&&!sk.imbued&&sk.job==='法师'&&p.zFire)return damage(s,t,1+p.zFire,p);
   return oldUse(s,p,t)
 };
 // Any available reprint is used as the base. Only IDs from a live card
 // registry are offered, never a token guessed from the name of a card.
 for(const k of ['EX1_295','MAW_006','LOOT_214','DMF_236'])play(k,(s,p)=>setSecret(s,p,C(k)),null,{can:(s,p)=>canSet(p,C(k))});
 const tax=(p,kind,n)=>{(p.zTaxes??=[]).push({at:p.turns+1,kind,n})};
 const late={
   naga:(s,p)=>many(s,p,'CATA_528t'),
   sigil:(s,p)=>draw(s,p,1,{cost:-1}),
   vista:(s,p,q,e)=>e.cards.forEach(i=>playFree(s,p,i,true)),
   trial:(s,p,q,e)=>resolveTrial(s,p,q,e.parts),
   ritual:(s,p,q,e)=>resolveRitual(s,p,q,e.ritual)
 };
 const splitMap={CATA_820:['CATA_820t','CATA_820t2'],CATA_489:['CATA_489t','CATA_489t2'],CATA_479:['CATA_479t','CATA_479t2']};
 function splitCard(s,p,k,i){
   const parts=splitMap[k];if(!parts||p.hand.length>=10||!parts.every(I)||marked(p,i,'zJoined'))return;
   const c=card(p.hand[i]),left=modifyCard(I(parts[0]),{setCost:c.cost,payload:c.payload,opponentCopy:c.opponentCopy}),right=modifyCard(I(parts[1]),{setCost:c.cost,payload:c.payload,opponentCopy:c.opponentCopy});
   const pair=forever(p,'zPairs');takeFromHand(p,i);
   p.hand.unshift(left);p.hand.push(right);
   for(const f of p.follow||[])f.slot++;
   if(p.tide){p.tide.unshift(null);p.tide.push(null)}
   hold(s,p,0,{zPair:pair,zRoot:k});hold(s,p,p.hand.length-1,{zPair:pair,zRoot:k});
 }
 function joinCards(s,p){
   for(let i=0;i+1<p.hand.length;i++){
     const a=marked(p,i,'zPair'),b=marked(p,i+1,'zPair');
     if(!a||a.zPair!==b?.zPair)continue;
     const {cost:n,payload,opponentCopy}=card(p.hand[i]);takeFromHand(p,i+1);takeFromHand(p,i);
     p.hand.splice(i,0,modifyCard(I(a.zRoot),{setCost:n,payload,opponentCopy}));for(const f of p.follow||[])if(f.slot>=i)f.slot++;
     if(p.tide)p.tide.splice(i,0,null);
     hold(s,p,i,{zJoined:true});
     i=Math.max(-1,i-2)
   }
 }
 setupConstructedClasses=s=>{
   for(const p of s.p){
     const starting=(p.constructed?.main||p.startingCards).map(card);
     prepareCollectionPowers(p);
     if(initial(p,'EDR_845')&&starting.filter(spell).every(c=>c.spellSchool==='NATURE')){
       if(imbueJobs.includes(p.job)){p.natureOpening=0;imbue(s,p);startSignal(p,'EDR_845')}
     }
     if(initial(p,'KAR_096')){
       const names=new Set(starting.map(c=>c.name));
       const legends=constructedPool(s.constructed).filter(c=>c.collectible&&c.hp&&c.rarity===3&&!names.has(c.name)&&
          (c.jobs.includes('中立')||c.jobs.includes(p.job)));
       const adds=[];
       for(const c of shuffle(legends,s)){
         if(names.has(c.name))continue;
         names.add(c.name);adds.push(c.id);
         if(adds.length===5)break
       }
       const before=p.deck.length;mix(s,p,adds,'hidden');p.extraLegends=p.deck.length-before;
       if(p.extraLegends)startSignal(p,'KAR_096');
     }
     if(initial(p,'JAIL_800')){
       if(starting.every(c=>!c.hp||c.code==='JAIL_800'))setPower(p,'JAIL_800hp1');
       else if(!starting.some(spell))setPower(p,'JAIL_800hp2');
       if(/^JAIL_800hp/.test(code(p.powerOverride)))startSignal(p,'JAIL_800');
     }
     if(initial(p,'SW_448')&&starting.filter(spell).every(shadow))setPower(p,'EX1_625t');
     if(initial(p,'JAIL_860')&&starting.every(c=>c.cost<=3)){p.zChef=true;startSignal(p,'JAIL_860')}
     if(initial(p,'JAIL_509')){p.zOver=[];startSignal(p,'JAIL_509')}
     for(const k of Object.keys(splitMap))for(let i=p.hand.findIndex(j=>same(j,k));i>=0&&p.hand.length<10;i=p.hand.findIndex(j=>same(j,k))){
       if(!splitMap[k].every(I))break;splitCard(s,p,k,i)
     }
     joinCards(s,p)
   }
 };


 hooks.play.push((s,p,q,c)=>{
   if(p.natureOpening!=null&&c.type==='spell'&&++p.natureOpening%3===0)imbue(s,p);
 });

 play('RLK_214t',(s,p)=>{
   if(p.boundSouls?.length)choose(s,p,p.boundSouls.slice(),'boundSoul','发现一张被吞食的随从牌');
 });
 handlers.boundSoul=(s,p,q,ch,c)=>{
   const i=p.boundSouls?.indexOf(c.id);
   if(i>=0)give(s,p,p.boundSouls.splice(i,1)[0]);
 };

 // The remaining questlines share the quest slot with the expansion quests.
 const lines={
   SW_039:[5,6,6],SW_091:[12,12,12],SW_433:[3,2,2],ULD_291:[6]
 };
 function line(s,p,k,stage=0){
   const c=C(k+(stage===0?'':stage===1?'t':k==='SW_433'?'t2':'t3'))||C(k);
   p.quest={id:c.id,name:c.name,code:k,n:0,goal:lines[k][stage],label:'0/'+lines[k][stage],detail:c.text,stage,seen:[]}
 }
 function progress(s,p,k,amount=1){
   const r=p.quest;if(!r||r.code!==k||r.n>=r.goal)return;
   if(k==='SW_433'){
     const req=[[2,3,4],[5,6],[7,8]][r.stage];
     if(!req.includes(amount)||r.seen.includes(amount))return;
     r.seen.push(amount);amount=1;r.detail=C(code(r.id)).text+' 还需 '+req.filter(i=>!r.seen.includes(i)).join('、')
   }
   r.n=Math.min(r.goal,r.n+amount);r.label=r.n+'/'+r.goal;
   log(s,'quest',p.side,r.name+' '+r.label,{id:r.id,value:r.n});
   if(r.n<r.goal)return;
   p.quest=null;
   if(k==='ULD_291')return setPower(p,'ULD_291p');
   if(r.stage===2)return giveN(s,p,({SW_039:'SW_039t3_t',SW_091:'SW_091t4',SW_433:'SW_433t3'})[k]);
   line(s,p,k,r.stage+1);
   if(k==='SW_433')fromDeck(s,p,'one');
   if(k==='SW_091'){damage(s,s.p[1-p.side],3,{side:p.side,uid:p.uid,lifesteal:true,id:r.id})}
   if(k==='SW_039')for(const i of slots(p))if(marked(p,i,'zDrew')?.zDrew===s.turn)modifyHand(s,p,i,{cost:-1})
 }
 for(const k in lines)play(k,(s,p)=>line(s,p,k),null,{flags:{quest:true}});
 battle('SW_039t3_t',(s,p)=>p.zDrawDiscount=(p.zDrawDiscount||0)+2);
 battle('SW_091t4',(s,p)=>p.zTamsin=true);
 battle('SW_433t3',(s,p)=>mix(s,p,ids('SW_433t3a')));
 play('SW_433t3a',(s,p,q)=>lose(s,q));
 hero('ULD_291p','ULD_291p',(s,p)=>p.zHeart=s.turn);
 for(const k of ['JAIL_800hp1','JAIL_800hp2'])register(k,{flags:{heroSkill:{name:C(k)?.name,text:C(k)?.text,passive:true,cost:0}}});
 hero('EX1_625t','EX1_625t',(s,p,q,t)=>damage(s,t,2,p),'any');
 const foreign=(p,c)=>!c.jobs.includes('中立')&&!c.jobs.includes(p.job);
 const enhance=p=>1+Math.min(2,Math.floor((p.zSigns||0)/2));
 const signMap={死亡骑士:'CATA_780t',术士:'CATA_725t',恶魔猎手:'CATA_525t',潜行者:'CATA_158t',萨满祭司:'CATA_565t',战士:'CATA_580t'};
 const herald=(s,p)=>{forever(p,'zSigns');const k=signMap[p.job];if(k)many(s,p,k)};
 for(const k of ['CATA_780','CATA_722','CATA_565','CATA_725'])battle(k,herald);
 battle('CATA_497',(s,p)=>{herald(s,p);p.zWing=p.zSigns+(p.zWing||0)});
 play('CATA_156',(s,p,q)=>{herald(s,p);mass(s,crew(q),sd(p,4))});
 play('CATA_561',(s,p)=>{herald(s,p);giveN(s,p,'CATA_561t',2)});
 play('CATA_492',(s,p)=>{herald(s,p);draw(s,p)});
 play('CATA_785',(s,p,q,t,b)=>{herald(s,p);if(b)hit(s,p,t,3)},(s,p,q)=>p.turnCards.length?all(p,q):null);
 death('CATA_725',(s,p)=>heal(s,p,3));
 death('CATA_150t CATA_150t1 CATA_580t',(s,p,q,u)=>damage(s,pick(s,enemies(q)),2*(u.zSign||1),u));
 end('CATA_726t CATA_726t1 CATA_725t',(s,p,q,u)=>{
   const t=p.board[p.board.indexOf(u)+1];
   if(has(p,'CATA_726')?publicLoss(s,q,randomTake(s,q)):alive(t)){if(!has(p,'CATA_726'))destroy(s,t);const n=2*(u.zSign||1);buff(s,u,n,n)}
 });
 const dragonChoices=ids('CATA_190t10 CATA_190t11 CATA_190t12 CATA_190t13');
 hero('CATA_190h','CATA_190p',(s,p)=>tempAttack(s,p,5),null,2,(s,p)=>choose(s,p,dragonChoices,'disaster','选择灾变',{left:Math.min(4,1+Math.floor((p.zSigns||0)/2))}));
 handlers.disaster=(s,p,q,ch,c)=>{
   if(c.code==='CATA_190t10')many(s,p,'CATA_190t14');
   if(c.code==='CATA_190t11')destroy(s,extreme(s,crew(q),u=>u.hp));
   if(c.code==='CATA_190t12')mass(s,crew(q),4);
   if(c.code==='CATA_190t13')mix(s,p,Array.from({length:5},()=>modifyCard(from(s,c=>dragon(c)&&legendary(c)),{setCost:1})),'hidden');
   if(ch.left>1)choose(s,p,ch.ids.filter(id=>id!==c.id),'disaster','选择灾变',{left:ch.left-1})
 };
 // Death Knight, Zerg and Demon Hunter.
 battle('JAIL_446',(s,p)=>{p.zBlood=true;delete p.zBloodUsed});
 const swarm=(s,p,t,k,n)=>each(n,()=>{const v=summon(s,p,C(k));if(v&&alive(t))strike(s,v,t)});
 play('JAIL_454',(s,p,q,t)=>swarm(s,p,t,'JAIL_454t',4),'enemy');
 for(const k of ['JAIL_442','CAP_004'])battle(k,(s,p,q,u)=>{if(openSlots(q))choose(s,p,k+'a '+k+'b','side','选择一侧放置随从',{actor:u.uid})});
 handlers.side=(s,p,q,ch,c)=>{if(c.code.endsWith('b'))steal(s,q,entity(s,ch.actor))};
 death('JAIL_442',(s,p)=>mix(s,p,Array(4).fill(I('JAIL_443t'))));
 register('JAIL_443t',{castOnDraw:(s,p)=>damage(s,p,2)});
 death('CAP_004',(s,p,q)=>draw(s,q,2));
 play('LEG_RLK_715',(s,p)=>drawWhere(s,p,c=>c.type==='weapon',()=>spend(p,1)?{cost:-1}:{}));
 play('JAM_006',(s,p,q)=>tax(q,'minion',5));
 play('LEG_RLK_125',(s,p,q,t)=>{destroy(s,t);hit(s,p,p,3)},'unit');
 play('LEG_RLK_101',(s,p)=>{draw(s,p);if(spend(p,2))draw(s,p)});
 play('NX2_036',(s,p,q,t)=>{destroy(s,t);if(!openSlots(p))settle(s);many(s,p,'RLK_057t')},'ally');
 const schools=list=>[...new Set(list.map(i=>card(i)?.spellSchool).filter(Boolean))];
 battle('VAC_437',(s,p)=>schools(p.deck).forEach(k=>drawWhere(s,p,c=>spell(c)&&c.spellSchool===k)));
 death('LEG_RLK_082',(s,p,q,v)=>{if(give(s,p,modifyCard(v.id,{payHp:true})))hold(s,p,p.hand.length-1,{zBlood:true})});
 register('LEG_RLK_082',{payment:(s,p,q,c,i)=>marked(p,i,'zBlood')?'hp':'mana'});
 battle('RLK_706',(s,p)=>forever(p,'zAsh'));
 hero('SC_004','SC_004hp',(s,p,q)=>split(s,q,3+crew(p).filter(v=>zerg(card(v.id))).length),null,2,(s,p,q)=>{many(s,p,'SC_003',2);mass(s,enemies(q),3)});
 end('SC_003',(s,p)=>giveN(s,p,'SC_003t'));
 battle('LEG_RLK_071',(s,p,q)=>{publicLoss(s,q,randomTake(s,q,minion,true),'摧毁','手牌');publicLoss(s,q,randomTake(s,q));destroy(s,pick(s,crew(q)))});
 death('WW_373',controlEnemy);
 play('CATA_528',(s,p)=>delayed(p,'naga',1));
 play('JAIL_892',(s,p,q,t,b,u,i)=>each(edge(p,i)?2:1,()=>{hit(s,p,t,2);mix(s,p,[from(s,c=>spell(c)&&c.jobs.includes('恶魔猎手'))?.id],'hidden')}),'any');
 play('CATA_526',(s,p,q)=>{const a=both(p,q);mass(s,a,sd(p,1));draw(s,p,a.filter(v=>!alive(v)).length)});
 play('JAIL_206',(s,p)=>{const i=p.hand.length;draw(s,p,3);choose(s,p,p.hand.slice(i),'bribe','选择交给对手的牌')});
 handlers.bribe=(s,p,q,ch,c)=>{const i=p.hand.lastIndexOf(c.id);if(i>=0)give(s,q,takeFromHand(p,i))};
 battle('JAIL_719',(s,p)=>{(p.zVoid??=[]).push(...p.deck.splice(0,Math.max(0,p.deck.length-1)))});
 play('SW_041',(s,p)=>delayed(p,'sigil',1));
 play('BT_753',(s,p,q)=>tax(q,'mana',2));
 play('BT_427',(s,p)=>draw(s,p,zTurn(p,s).died));
 battle('MAW_014',(s,p,q)=>q.zEdge=s.turn+1);
 play('SCH_356',(s,p,q,t,b,u,i)=>{
   for(const v of edge(p,i)?[p,q]:[p]){const a=[];while(v.hand.length)a.push(takeFromHand(v,0));mix(s,v,a,'hand');draw(s,v,4)}
 });
 hero('AV_204','AV_204p',(s,p)=>tempAttack(s,p,2),null,2,(s,p)=>many(s,p,'AV_204t2',2,{setAtk:1+(p.zHeroAttacks||0)}));
 // Druid
 const matured=(s,n)=>playedMark(s,'zSpent')>=n;
 play('CATA_136',(s,p)=>mix(s,p,Array.from({length:5},()=>modifyCard(from(s,c=>minion(c)&&c.cost>=8),c=>({atk:c.atk,hp:c.hp}))),'hidden'));
 battle('CATA_131',(s,p)=>matured(s,4)?ramp(p,1,true):more(p,1));
 battle('JAIL_507',(s,p)=>summon(s,p,at(s,p.maxMana>=10?6:2,c=>c.guard)));
 play('JAIL_866',(s,p)=>each(2,()=>drawWhere(s,p,minion,p.maxMana>=10?{atk:3,hp:3}:null)));
 end('CATA_139t CATA_139t2 CATA_139t3 CATA_139t4',(s,p,q,v)=>buff(s,v,1,1));
 battle('MEND_046',(s,p)=>{
   const list=cards.filter(c=>spell(c)&&c.spellSchool==='NATURE'&&c.cost<=12);
   const a=shuffle(list.slice(),s);
   for(const x of a)for(const y of a){
     const z=pick(s,list.filter(c=>c.cost===12-x.cost-y.cost));
     if(z){for(const c of [x,y,z])give(s,p,modifyCard(I('MEND_046t'),{payload:c.id}));return}
   }
 });
 register('MEND_046t',{flags:{payloadKind:'zNature'},play:(s,p)=>playFree(s,p,card(s.source.playedId)?.payload,true)});
 battle('CATA_140',(s,p)=>{const ok=matured(s,25);each(10-p.hand.length,()=>give(s,p,modifyCard(from(s,dragon),ok?{setCost:1}:{})))});
 play('CS2_008',(s,p,q,t)=>hit(s,p,t,1),'any');
 play('TID_001',(s,p,q,t)=>each(2,()=>hit(s,p,t,1)),'foe');
 for(const [k,a,b] of [['AT_037','a','b'],['AV_295','a','b'],['WON_014','s','s2'],['EX1_164','a','b']])play(k,(s,p)=>hChoice(s,p,k+a+' '+k+b,'抉择'));
 play('AT_037a',(s,p,q)=>aim(s,p,all(p,q).filter(t=>validTarget(p,t,true)),'roots','选择伤害目标'));
 handlers.roots=(s,p,q,ch,c,t)=>hit(s,p,t,2);
 play('AT_037b',(s,p)=>many(s,p,'AT_037t',2));
 play('BOT_054',(s,p,q)=>{ramp(p,2,true);ramp(q,2,true)});
 play('EX1_161',(s,p,q,t)=>{destroy(s,t);draw(s,q,2)},'unit');
 const extremeDraw=(s,p,high,pred=()=>true,patch)=>{const c=extreme(s,p.deck.map(card).filter(pred),x=>x.cost,high);if(c)getDeck(s,p,c,patch)};
 play('AV_295a',(s,p)=>extremeDraw(s,p,false));
 play('AV_295b',(s,p)=>extremeDraw(s,p,true));
 play('DMF_058',(s,p)=>{p.twinSpells=(p.twinSpells||0)+1;p.zEclipse=s.turn});
 play('DED_002',(s,p)=>discover(s,p,p.deck,{z:'moon'}));
 handlers.moon=(s,p,q,ch,c)=>{if(give(s,p,c))hold(s,p,p.hand.length-1,{zMoon:s.turn})};
 play('CS2_013 WON_014s AV_205a',(s,p)=>ramp(p,1));
 play('WON_014s2 AV_205pb',(s,p)=>draw(s,p));
 play('MEND_043',(s,p)=>each(p.previousCards.some(i=>minion(card(i)))?1:2,()=>{draw(s,p);armor(s,p,3)}));
 battle('CFM_852',(s,p)=>fromAny(s,p,c=>c.jobs.some(j=>['德鲁伊','潜行者','萨满祭司'].includes(j))));
 play('FP1_019',(s,p,q)=>{const a=[crew(p),crew(q)];both(p,q).forEach(t=>destroy(s,t));settle(s);many(s,p,'FP1_019t',a[0].length);many(s,q,'FP1_019t',a[1].length)});
 play('MAW_024',(s,p,q)=>{forever(p,'zDraw');forever(q,'zDraw')});
 play('BT_130',(s,p)=>ramp(p,2));
 play('EX1_164a',(s,p)=>ramp(p,2,true));
 play('EX1_164b',(s,p)=>draw(s,p,3));
 battle('VAC_519',(s,p)=>delayed(p,'vista',3,{cards:[]}));
 hero('AV_205','AV_205p',(s,p)=>hChoice(s,p,'AV_205pb AV_205a','培育'),null,2,(s,p)=>{p.cap=20;ramp(p,1);draw(s,p)});
 play('ICC_054',(s,p,q)=>many(s,p,'ICC_832t4',Math.max(1,crew(q).length-crew(p).length)),'space');


 // Priest. Record the exact collection of minions destroyed by each cast
 // separately, including the copy of the spell handed to the opponent.
 const fatigue=resolveFatigue;
 play('JAIL_940',(s,p,q)=>{const v=pick(s,p.graves);if(v)rattle(s,p,q,{...v})});
 play('CATA_302',(s,p,q,t)=>{if(t)heal(s,t,t.maxHp-t.hp);draw(s,p)},'unit');
 play('CATA_301',(s,p)=>{p.zRuby=s.turn;p.xConvertHeal=true});
 battle('JAIL_432',(s,p,q)=>{if(playedMark(s,'zCopied'))mass(s,crew(q),2)});
 play('JAIL_941',(s,p,q,t)=>{heal(s,t,4);giveN(s,p,'JAIL_941t')},'any');
 play('JAIL_941t',(s,p,q,t)=>hit(s,p,t,4),'any');
 play('CAP_802',(s,p)=>{
   many(s,p,'CAP_802t');
   const i=pick(s,slots(p,(c,i)=>p.mana>=cost(s,p,i)&&!locked(p,i)));
   if(i!=null)hold(s,p,i,{zGhost:p.turns+1})
 });
 play('CAP_801',(s,p,q,t)=>{if(alive(t)){buff(s,t,2,3);guard(s,t);t.reborn=true}},'unit');
 battle('CAP_804',(s,p,q,u,t)=>{if(alive(t)){if(t.reborn)clone(s,p,t);else t.reborn=true}},'ally');
 play('CAP_805',(s,p,q)=>{
   for(const v of [p,q]){
     const a=crew(v);if(give(s,v,C('CAP_805t')))hold(s,v,v.hand.length-1,{zRevive:a.map(t=>t.id)});
     a.forEach(t=>destroy(s,t))
   }
 });
 play('CAP_805t',(s,p)=>(playedMark(s,'zRevive')||[]).forEach(id=>summon(s,p,id)));
 play('JAIL_433',(s,p,q,t)=>destroy(s,t),'unit');
 play('CATA_308',(s,p,q)=>mass(s,both(p,q),sd(p,4)));
 battle('JAIL_430',(s,p)=>draw(s,p,10-p.hand.length));
 battle('CAP_806',(s,p,q)=>sample(s,p.zReborn||[],7).forEach(id=>strike(s,summon(s,p,id),pick(s,crew(q)))));
 death('JAIL_912',(s,p)=>{heal(s,p,6);summon(s,p,at(s,6))});
 play('BOT_435',(s,p,q)=>copyOpp(s,p,q.deck.filter(i=>minion(card(i)))));
 battle('GVG_009',(s,p,q)=>mass(s,[p,q],3));
 play('NX2_019',(s,p,q,t)=>{hit(s,p,t,2);if(t&&!alive(t))hit(s,p,q,3)},'unit');
 play('SW_441',(s,p,q)=>crew(q).forEach(v=>silence(s,v)));
 play('DS1_233',(s,p,q)=>hit(s,p,q,5));
 play('LEG_CS3_028',(s,p)=>fromDeck(s,p,'spell'));
 battle('SW_444',(s,p,q)=>{if(p.hits||q.hits)drawWhere(s,p,c=>spell(c)&&shadow(c))});
 battle('REV_246',(s,p)=>{p.zVisitorDiscount=(p.zVisitorDiscount||0)+2});
 battle('VAC_957',(s,p,q,u,t)=>{if(t)aim(s,p,both(p,q).filter(v=>v!==t),'swapStats','选择另一个随从',{actor:t.uid})},'unit');
 handlers.swapStats=(s,p,q,ch,c,t)=>{const u=entity(s,ch.actor);if(alive(u)&&alive(t)){const a=u.atk,h=u.hp;stats(u,t.atk,t.hp);stats(t,a,h)}};
 play('REV_253',(s,p,q)=>{copyOpp(s,p,q.hand);copyOpp(s,p,q.deck)});
 play('ETC_335',(s,p)=>forever(p,'zSong'));
 play('DMF_187',(s,p)=>{hand(s,p,spell,{cost:-1});discover(s,p,pool(p,spell).map(c=>modifyCard(c,{cost:-1})))});
 play('REV_290',(s,p,q,t)=>{buff(s,t,2,1);draw(s,p)},'unit');
 play('ICC_213',(s,p)=>discover(s,p,p.deaths,{z:'resurrect'}),'space');
 handlers.resurrect=(s,p,q,ch,c)=>summonFrom(s,p,'grave',c);
 play('YOP_006',(s,p,q,t)=>{for(let i=0;i<40&&alive(t);i++){const v=pick(s,both(p,q).filter(v=>v!==t));if(!v)break;strike(s,t,v)}},'enemy');
 play('ICC_235',(s,p)=>summon(s,p,modifyCard(pick(s,p.deck.filter(i=>minion(card(i)))),{setAtk:5,setHp:5})),'space');
 play('TSC_209',(s,p,q)=>{
   const a=both(p,q),matches=id=>a.some(u=>sameCard(id,u.id));
   for(const v of [p,q]){
     v.deck=v.deck.filter(id=>!matches(id));
     slots(v,c=>matches(c.id)).reverse().forEach(i=>takeFromHand(v,i))
   }
   a.forEach(u=>destroy(s,u))
 });
 battle('RLK_816',(s,p)=>giveN(s,p,'RLK_816t3'));
 play('RLK_816t3',(s,p)=>{giveN(s,p,'RLK_816t3');discover(s,p,pool(p,c=>spell(c)&&shadow(c)))});
 // Rogue
 battle('CATA_200',(s,p)=>handChoice(s,p,'coin'));
 death('JAIL_720',(s,p)=>give(s,p,p.zCoin||2016));
 play('CATA_203',(s,p,q,t)=>destroy(s,t),(s,p,q)=>both(p,q).filter(v=>legendary(card(v.id))));
 death('JAIL_503',(s,p)=>draw(s,p));
 battle('JAIL_504',(s,p)=>choose(s,p,'JAIL_504t JAIL_504t2 JAIL_504t3','coin','选择伪造幸运币'));
 handlers.coin=(s,p,q,ch,c)=>{p.zCoin=c.id;p.hand=p.hand.map(i=>nCoin(i)?c.id:i);giveN(s,p,c,3)};
 play('CFM_630',(s,p)=>more(p,1));
 play('JAIL_504t',(s,p)=>{
   more(p,1);const n=Math.min(30,forever(p,'zJade'));
   many(s,p,'JAIL_504tt'+(n<4?'01':n<7?'04':n<20?'07':'20'),1,{setCost:Math.min(10,n),setAtk:n,setHp:n})
 });
 play('JAIL_504t2',(s,p,q)=>{more(p,1);hit(s,p,pick(s,crew(q)),2)});
 play('JAIL_504t3',(s,p)=>{more(p,1);give(s,p,modifyCard(I('JAIL_504t3p'),{payload:1+Math.floor(rng(s)*8)}))});
 register('JAIL_504t3p',{flags:{payloadKind:'zPotion'},play:(s,p,q)=>{
   const n=card(s.source.id).payload||1;
   if(n&1)draw(s,p);else armor(s,p,4);
   if(n<=2)hit(s,p,pick(s,enemies(q)),3);
   else if(n<=4)mass(s,both(p,q),sd(p,2));
   else if(n<=6)crew(p).forEach(v=>buff(s,v,0,2));else summonFrom(s,p,'grave',pick(s,p.deaths))
 }});
 play('EX1_144',(s,p,q,t)=>bounce(s,p,t,{cost:-2}),'ally');
 const dredge=(s,p,action,extra={})=>{
   const owner=s.p[extra.forSide??p.side];
   choose(s,p,owner.deck.slice(0,3),'dredge',owner===p?'探底':'为对手探底',{action,...extra})
 };
 handlers.dredge=(s,p,q,ch,c)=>{
   const owner=s.p[ch.forSide??p.side],i=ch.selected;
   if(owner.deck[i]!==c.id)return;
   const fish=hasType(c,'鱼人'),pirate=hasType(c,'海盗');
   let next=del(owner.deck,i);
   switch(ch.action){
     case 'TID_700':next=modifyCard(c,{setCost:6});break;
     case 'TSC_083':if(minion(c))next=modifyCard(c,{atk:ch.atk,hp:ch.hp});break;
     case 'TSC_086':
       if(pirate){
         next=modifyCard(c,{atk:2});
         if(code(p.weapon?.id)==='TSC_086'){p.weapon.atk+=2;if(s.active===p.side)p.atk+=2}
       }
       break;
     case 'TSC_753':if(fish)next=modifyCard(c,{payHp:true});break;
     case 'TSC_911':next=modifyCard(c,{cost:-1});break;
     case 'TSC_942':if(minion(c)||c.type==='weapon')next=modifyCard(c,{atk:1,hp:1});break;
   }
   owner.deck.push(next);deckArrival(s,owner,1,'top','choice');
   switch(ch.action){
     case 'draw':draw(s,p);break;
     case 'armor':armor(s,p,c.cost);break;
     case 'NX2_018':if(hasType(c,'亡灵'))damage(s,q,5);break;
     case 'TID_003':if(fish)summon(s,p,modifyCard(c,{setAtk:2,setHp:2}));break;
     case 'TID_703':
       log(s,'reveal',p.side,'探底揭示了「'+c.name+'」',{id:c.id});
       mass(s,both(p,q),sd(p,c.cost));break;
     case 'TSC_642':if(mech(c))draw(s,p);break;
     case 'TSC_925':if(fish)many(s,p,'TSC_925t');break;
   }
 };
 battle('TID_700',(s,p,q)=>dredge(s,p,'TID_700',{forSide:q.side}));
 battle('TSC_083',(s,p,q,u)=>dredge(s,p,'TSC_083',{atk:u.atk,hp:u.hp}));
 for(const k of ['NX2_018','TID_003','TID_703','TSC_086','TSC_642','TSC_753','TSC_909','TSC_911','TSC_915','TSC_942']){
   play(k,(s,p)=>dredge(s,p,k))
 }
 play('TSC_637',(s,p,q,t)=>{hit(s,p,t,2);dredge(s,p,'move')},'any');
 play('TSC_925',(s,p)=>{many(s,p,'TSC_925t');dredge(s,p,'TSC_925')},'space');
 register('TSC_030',{afterAttack:(s,p)=>dredge(s,p,'move')});
 register('TSC_030t2',{afterAttack:(s,p)=>draw(s,p)});
 play('TSC_916',(s,p,q,t,b)=>dredge(s,p,b?'draw':'move'));
 battle('DMF_519',(s,p,q,u,t,b)=>{if(b)damage(s,t,p.turnCards.length,u)},(s,p,q)=>p.turnCards.length?both(p,q):null);
 battle('TID_078',(s,p)=>forever(p,'zFish'));
 function morphHand(s,p,pred){
   const i=pick(s,slots(p,minion)),c=from(s,pred);
   if(i!=null&&c)p.hand[i]=c.id
 }
 play('WC_017',(s,p,q)=>[p,q].forEach(v=>morphHand(s,v,c=>minion(c)&&(hasType(c,'海盗')||c.stealth))));
 death('TRL_074',(s,p)=>crew(p).forEach(rush));
 play('RLK_573',(s,p,q,t,b)=>{hit(s,p,t,1);if(b)draw(s,p)},'any');
 play('JAIL_225',(s,p,q,t)=>{hit(s,p,t,3);if(t&&!alive(t))mix(s,p,[modifyCard(t.id,{setCost:2})])},'unit');
 play('DMF_515',(s,p,q,t,b)=>{drawWhere(s,p,spell);if(b)drawWhere(s,p,minion)});
 play('WC_016',(s,p)=>each(2,()=>{const n=p.hand.length;drawWhere(s,p,minion);if(p.hand.length>n)hold(s,p,n,{zVeil:s.turn})}));
 death('RLK_217',(s,p)=>{const i=pick(s,p.deck.filter(i=>dr(card(i))&&!same(i,'RLK_217')));if(i)give(s,p,modifyCard(i,{setAtk:4,setHp:4,cost:-4}))});
 play('ULD_286',(s,p,q,t)=>{if(t)mix(s,p,Array(3).fill(modifyCard(I('ULD_286t'),{payload:originalId(t.id)})))},'unit');
 register('ULD_286t',{flags:{payloadKind:'zShadow'},castOnDraw:(s,p,q,c)=>summon(s,p,c.payload)});
 death('LOOT_412',(s,p)=>{if(openSlots(p))summonFrom(s,p,'hand',modifyCard(randomTake(s,p,minion,true),{setAtk:1,setHp:1}))});
 // Shaman
 play('JAIL_987',(s,p)=>{if(give(s,p,from(s,c=>minion(c)&&c.jobs.includes('萨满祭司'))))hold(s,p,p.hand.length-1,{lockUntil:100,zLock:true})});
 play('JAIL_801',(s,p,q,t)=>hit(s,p,t,4),'any');
 battle('JAIL_801t',(s,p,q,u,t)=>damage(s,t,4,u),'any');
 play('JAIL_803 JAIL_803t',(s,p,q,t)=>{freeze(s,t);draw(s,p,2)},'foe');
 play('JAIL_805',(s,p,q)=>mass(s,crew(q),sd(p,2)));
 battle('JAIL_805t',(s,p,q,u)=>mass(s,crew(q),2,u));
 play('CATA_567',(s,p)=>crew(p).forEach(v=>{
   const id=v.id,c=at(s,card(id).cost+1);
   if(c){transform(s,v,c);v.zReturn=id}
 }));
 battle('JAIL_457',(s,p,q,u)=>crew(p).filter(v=>v!==u).forEach(v=>buff(s,v,1,1)));
 battle('CATA_153',(s,p,q,u)=>each(2,()=>give(s,p,modifyCard(at(s,u.atk),{setCost:1}))));
 play('CATA_568',(s,p)=>draw(s,p,2));
 play('NX2_009',(s,p,q,t)=>{if(t){freeze(s,t);give(s,p,t.side===p.side?t.id:opponentCopy(t.id))}},'unit');
 for(const [k,list] of Object.entries({GIFT_06:'CORE_EX1_259 CORE_EX1_246',GIFT_07:'CORE_CS2_108 CORE_EX1_606 EX1_407',GIFT_11:'CORE_EX1_302 CORE_EX1_309 CORE_EX1_312'})){
   play(k,(s,p)=>discover(s,p,[...ids(list),...(k==='GIFT_06'?[2610]:[])].map(id=>modifyCard(id,{temporary:true}))))
 }
 play('CFM_696',(s,p,q)=>crew(q).forEach(v=>transform(s,v,at(s,Math.max(0,card(v.id).cost-1)))));
 battle('WC_005',(s,p)=>{const c=drawWhere(s,p,spell);if(c?.spellSchool==='NATURE')drawWhere(s,p,x=>hasType(x,'元素'))});
 const cry=c=>minion(c)&&battlecry(c);
 battle('WORK_013',(s,p,q,u)=>everywhere(s,p,1,1,cry,u));
 const replayCry=(s,p,q,u,id)=>{
   const c=card(id);if(!c||!cry(c)||['GIL_820','DED_509','SW_115'].includes(c.code)||!effects[id]?.play||s.zReplay)return;
   const targets=legalTargets(s,p,q,c,-1),t=targets?pick(s,targets.filter(v=>v!==u)):null;
   if(targets&&!t)return;
   s.zReplay=true;
   try{as(s,p,c,()=>effects[id].play(s,p,q,t,false,u,-1,0))}finally{delete s.zReplay}
 };
 battle('DED_509',(s,p,q,u)=>replayCry(s,p,q,u,p.history.filter(i=>cry(card(i))).pop()));
 battle('GIL_820',(s,p,q,u)=>sample(s,p.history.filter(i=>cry(card(i))),30).forEach(id=>replayCry(s,p,q,u,id)));
 battle('JAM_014',(s,p,q,u,t)=>{if(t)transform(s,t,card(u.id))},'ally');
 battle('WW_010',(s,p)=>{if(singletonList(p))equipWeapon(s,p,C('WW_010t'))});
 battle('LOOT_358',(s,p,q,u)=>crew(p).filter(v=>v!==u).forEach(v=>bounce(s,p,v,{setCost:1})));
 battle('AV_255',(s,p,q,u)=>both(p,q).filter(v=>v!==u).forEach(v=>freeze(s,v)));


 // Warlock
 const raf=rafaamCard;
 const drawRaf=(s,p)=>drawWhere(s,p,raf);
 battle('TIME_005t1',drawRaf);death('TIME_005t1',drawRaf);
 battle('TIME_005t2',(s,p,q,u)=>{
   hand(s,p,raf,{atk:2,hp:2});
   crew(p).filter(v=>v!==u&&raf(card(v.id))).forEach(v=>buff(s,v,2,2))
 });
 battle('TIME_005t8',(s,p)=>p.zRaf=(p.zRaf||0)+3);
 battle('TIME_005t3',(s,p)=>fromDeck(s,p,'rafaam'));
 battle('TIME_005t4',(s,p)=>armor(s,p,holds(p,raf)?10:5));
 battle('TIME_005t6',(s,p,q)=>mass(s,both(p,q).filter(v=>!raf(card(v.id))),6));
 battle('TIME_005t5',(s,p,q,u)=>{if(holds(p,raf))clone(s,p,u)});
 battle('TIME_005t9',(s,p,q)=>both(p,q).filter(v=>!raf(card(v.id))).forEach(v=>transform(s,v,C('TIME_005t9t'))));
 battle('TIME_005',(s,p,q)=>{if(Array.from({length:9},(_,i)=>'TIME_005t'+(i+1)).every(k=>quantity(p,k)))lose(s,q)});
 play('CAP_404',(s,p,q)=>{tax(q,'minion',2);mix(s,q,Array(2).fill(I('CAP_400t2t')))});
 register('CAP_400t2t',{castOnDraw:(s,p,q,c)=>summon(s,q,c)});
 play('JAIL_997',(s,p,q,t)=>{if(t){if(t.side===p.side&&belongs(t,'恶魔'))buff(s,t,3,3);else sleepUnit(t,2)}},'unit');
 play('JAIL_515',(s,p,q,t)=>{for(let i=0;i<20&&alive(t);i++){hit(s,p,t,2);if(alive(t))break;t=pick(s,crew(q))}},'enemy');
 play('CATA_496',(s,p,q,t)=>{const v=steal(s,p,t);if(v){v.ready=false;v.zBorrowed=q.side}},'enemy');
 const trials=ids('CAP_405t1 CAP_405t2 CAP_405t3 CAP_405t4 CAP_405t5 CAP_405t6 CAP_405t7 CAP_405t8 CAP_405t9');
 function resolveTrial(s,p,q,parts){
   for(const id of parts)switch(code(id)){
     case 'CAP_405t1':for(const v of shuffle(both(p,q),s))strike(s,v,pick(s,both(p,q).filter(u=>u!==v)));break;
     case 'CAP_405t2':controlEnemy(s,p,q);break;
     case 'CAP_405t3':give(s,p,randomTake(s,q,()=>true,true));break;
     case 'CAP_405t4':draw(s,p,3);break;
     case 'CAP_405t5':hand(s,p,minion,{atk:2,hp:2});crew(p).forEach(v=>buff(s,v,2,2));break;
     case 'CAP_405t6':each(3,()=>summon(s,p,at(s,2)));break;
     case 'CAP_405t7':hand(s,p,minion,{cost:-2});break;
     case 'CAP_405t8':heal(s,p,12);break;
     case 'CAP_405t9':many(s,p,'CORE_LOOT_368');break;
   }
 }
 battle('CAP_405',(s,p)=>discover(s,p,trials,{z:'trial',parts:[],mode:'buff',title:'选择一项庭审效果'}));
 handlers.trial=(s,p,q,ch,c)=>{
   const parts=[...ch.parts,c.id];
   if(parts.length===1)discover(s,p,trials.filter(n=>n!==c.id),{z:'trial',parts,mode:'buff',title:'选择另一项庭审效果'});
   else choose(s,p,'CAP_405tb1 CAP_405tb2 CAP_405tb3','duration','选择庭审长度',{parts})
 };
 handlers.duration=(s,p,q,ch,c)=>{
   const [a,b]=ch.parts.map(i=>trials.indexOf(i)+1);
   give(s,p,modifyCard(c,{payload:10*a+b}))
 };
 for(const [k,n] of [['CAP_405tb1',0],['CAP_405tb2',1],['CAP_405tb3',4]]){
   register(k,{flags:{payloadKind:'zTrial'},play:(s,p,q)=>{
     const payload=card(s.source.id)?.payload||0;
     const parts=payload?[trials[Math.floor(payload/10)-1],trials[payload%10-1]]:sample(s,trials,2);
     if(!n)resolveTrial(s,p,q,parts);else delayed(p,'trial',n,{parts})
   }})
 }
 battle('JAIL_513',(s,p,q,u)=>buff(s,u,0,p.hand.length));
 play('JAIL_511',(s,p,q)=>{
   const n=p.hand.length;if(!n)return;
   const u=summon(s,p,modifyCard(I('JAIL_511t'),{setAtk:n,setHp:n}));strike(s,u,pick(s,crew(q)))
 });
 battle('BE_090',(s,p)=>{if(p.xCompleted)choose(s,p,'BE_090t1 BE_090t2 BE_090t3','ritual','选择罪孽仪式')});
 handlers.ritual=(s,p,q,ch,c)=>delayed(p,'ritual',2,{ritual:c.code});
 function resolveRitual(s,p,q,k){
   if(k==='BE_090t1')each(5,()=>{if(q.deck.length)take(s,p,q.deck.pop());else fatigue(s,p)});
   if(k==='BE_090t2')each(3,()=>{const c=from(s,c=>minion(c)&&legendary(c));if(summon(s,p,c))give(s,p,modifyCard(c,{setCost:1}))});
   if(k==='BE_090t3')everywhere(s,p,6,6);
   forever(p,'xCompleted')
 }
 play('JAIL_514',(s,p)=>draw(s,p,3));
 play('CS3_002',(s,p,q,t)=>{const n=crew(p).length;destroy(s,t);if(n>=5){settle(s);many(s,p,'CS3_002t')}},'ally');
 play('ULD_717',(s,p,q)=>crew(p).forEach(t=>{destroy(s,t);destroy(s,pick(s,crew(q)))}));
 const mill=(s,p,n)=>each(n,()=>publicLoss(s,p,p.deck.pop()));
 play('BAR_913',(s,p,q)=>[p,q].forEach(v=>mill(s,v,3)));
 play('BOT_222',(s,p,q,t)=>mass(s,[t,p],sd(p,4)),'unit');
 play('BAR_910',(s,p,q,t)=>{destroy(s,t);mass(s,crew(q),sd(p,2))},'ally');
 battle('LOOT_014',(s,p)=>{draw(s,p);damage(s,p,2)});
 play('LOOT_017',(s,p,q,t)=>{destroy(s,t);heal(s,p,8)},'ally');
 play('ICC_041',(s,p,q)=>{for(let i=0;i<14;i++){const a=both(p,q);mass(s,a,sd(p,1));if(a.every(alive))break;settle(s)}});
 play('BOT_913',(s,p,q)=>[p,q].forEach(v=>morphHand(s,v,c=>minion(c)&&hasType(c,'恶魔'))));
 play('BOT_568',(s,p)=>draw(s,p,3,{temporary:true}));
 play('CS2_062',(s,p,q)=>mass(s,all(p,q),sd(p,3)));
 play('YOP_033',(s,p)=>{draw(s,p,3);hit(s,p,p,3)});
 battle('CATA_490',(s,p)=>handChoice(s,p,'discard'));
 const discardTwo=(s,p)=>each(2,()=>discardAt(s,p,pick(s,slots(p))));
 play('LOOT_417',(s,p,q)=>{both(p,q).forEach(t=>destroy(s,t));discardTwo(s,p)});
 death('ETC_071',(s,p,q)=>[p,q].forEach(v=>{draw(s,v,2);discardTwo(s,v);mill(s,v,2)}));
 death('UNG_830',(s,p)=>summon(s,p,pick(s,p.zDiscard||[])));
 const movements=ids('ETC_085t ETC_085t2 ETC_085t3 ETC_085t4 ETC_085t6 ETC_085t7 ETC_085t8');
 play('ETC_085',(s,p)=>discover(s,p,movements,{z:'symphony',title:'发现并演奏一段乐章'}));
 handlers.symphony=(s,p,q,ch,c)=>{playFree(s,p,c);mix(s,p,movements.filter(i=>i!==c.id),'choice')};
 play('ETC_085t',(s,p,q)=>mill(s,q,6));
 play('ETC_085t2',(s,p)=>extremeDraw(s,p,true,minion,{cost:-6}));
 play('ETC_085t3',(s,p,q)=>mass(s,all(p,q),sd(p,6)));
 play('ETC_085t4',(s,p)=>{
   const i=pick(s,slots(p,minion)),id=pick(s,p.deck.filter(i=>minion(card(i))));
   if(i!=null)modifyHand(s,p,i,{atk:6,hp:6});
   if(id)p.deck[p.deck.indexOf(id)]=modifyCard(id,{atk:6,hp:6});
   buff(s,pick(s,crew(p)),6,6)
 });
 play('ETC_085t6',(s,p,q)=>hit(s,p,q,6));
 play('ETC_085t7',(s,p)=>draw(s,p,6));
 play('ETC_085t8',(s,p)=>many(s,p,'ETC_t8t'),'space');
 play('BT_300',(s,p)=>draw(s,p,3));
 battle('DMF_118',(s,p)=>mill(s,p,5));
 battle('DMF_118t',(s,p,q)=>mill(s,q,5));
 end('RLK_539',(s,p,q,u)=>damage(s,q,6,u));
 play('TRL_246',(s,p,q)=>[p,q].forEach(v=>mill(s,v,Math.floor(v.deck.length/2))));
 play('LOE_007',(s,p,q)=>giveN(s,q,'LOE_007t'));
 // The portal is a permanent board object and tracks its own Legion buff.
 const portals=p=>p.board.filter(v=>is(v,'TTN_960t'));
 const portalSpawn=(s,p,v,k)=>many(s,p,k,2,v.zLegion?{hp:2*v.zLegion,guard:true}:null);
 battle('TTN_960',(s,p)=>summon(s,p,C('TTN_960t'),-1));
 xPowers.TTN_960=['t2','t3','t4'];xPowers.TTN_429=['t','t2','t3'];
 const remove=(s,v)=>{
   if(!alive(v)||v.uid<2)return;
   const a=s.p[v.side].board;if(!a.includes(v))return;del(a,a.indexOf(v));
   log(s,'remove',v.side,'移出对战',{target:v.uid,id:v.id})
 };
 hooks.choose.unshift((s,p,ch,c)=>{
   if(!ch.xGod||!/^TTN_(429|960)t/.test(c?.code))return false;
   const u=entity(s,ch.actor),q=s.p[1-p.side];if(!alive(u))return true;
   u.xSpent=[...(u.xSpent||[]),c.code];u.attacks++;u.ready=false;
   log(s,'ability',p.side,c.name,{id:c.id,from:u.uid});
   if(c.code.startsWith('TTN_960')){
     if(!portals(p).length)return true;
     if(c.code==='TTN_960t2')both(p,q).filter(v=>v!==u).forEach(v=>remove(s,v));
     if(c.code==='TTN_960t3')portalSpawn(s,p,portals(p)[0],'TTN_960t5');
     if(c.code==='TTN_960t4')portals(p).forEach(v=>forever(v,'zLegion'))
   }else{
     if(c.code==='TTN_429t')aim(s,p,both(p,q).filter(v=>!xPowers[code(v.id)]),'copyStars','选择非泰坦随从');
     if(c.code==='TTN_429t2')aim(s,p,crew(q),'erase','选择要移除的随从',{remaining:2});
     if(c.code==='TTN_429t3')summon(s,p,modifyCard(at(s,6),{guard:true,lifesteal:true}));
     fromAny(s,p,c=>minion(c)&&legendary(c))
   }
   return true
 });
 handlers.copyStars=(s,p,q,ch,c,t)=>{const v=clone(s,p,t);if(v)buff(s,v,2,2)};
 handlers.erase=(s,p,q,ch,c,t)=>{remove(s,t);if(ch.remaining>1)aim(s,p,crew(q),'erase','再移除一个随从',{remaining:1})};
 // Warrior
 battle('CAP_107',(s,p)=>giveN(s,p,'CAP_107t'));
 end('CAP_107t',(s,p,q,u)=>each(1+boardCount(p,'CAP_106'),()=>damage(s,pick(s,enemies(q)),1,u)));
 register('CATA_585',{flags:{payloadKind:'zSear'},target:(s,p,q)=>both(p,q).filter(v=>v.hp<v.maxHp),play:(s,p,q,t)=>{
   const n=sd(p,card(s.source.id)?.payload||8);
   if(!t)return;const hp=t.hp,d=damage(s,t,n);
   if(d>hp)give(s,p,modifyCard(I('CATA_585'),{payload:d-hp}))
 }});
 play('CATA_582',(s,p,q)=>{mass(s,both(p,q),sd(p,1));tempAttack(s,p,3)});
 play('CAP_105',(s,p)=>{discover(s,p,pool(p,c=>hasType(c,'海盗')));many(s,p,'CAP_107t',2)});
 play('CATA_584',(s,p,q)=>split(s,q,sd(p,p.turnCards.some(i=>card(i).spellSchool==='FIRE')?6:3)));
 play('CAP_102',(s,p)=>{draw(s,p,2);many(s,p,'CAP_107t',2)});
 battle('CAP_106',(s,p)=>many(s,p,'CAP_107t',2));
 play('CATA_581',(s,p,q)=>{const a=both(p,q);mass(s,a,sd(p,1+a.length))});
 play('SW_023',(s,p,q,t)=>crew(q).forEach(v=>strike(s,v,t)),'ally');
 battle('OG_312',(s,p)=>equipWeapon(s,p,C('OG_058')));
 play('AV_660',(s,p)=>p.zIce=3);
 play('ETC_372',(s,p)=>{
   const used=new Set();
   for(const v of crew(p)){
     const tribe=card(v.id).tribes.find(k=>!used.has(k));
     if(tribe)used.add(tribe)
   }
   draw(s,p,1+used.size)
 });
 battle('LOOT_367',(s,p,q)=>armor(s,p,2*crew(q).length));
 play('TSC_940',(s,p)=>{p.deck=p.deck.map((id,i)=>i<5?modifyCard(id,{cost:-3}):id);dredge(s,p,'move')});
 battle('TID_714',(s,p)=>dredge(s,p,'armor'));
 play('JAIL_307',(s,p,q)=>each(2,()=>{mass(s,both(p,q),sd(p,2));settle(s)}));
 play('ETC_417',(s,p)=>pile(p,minion,c=>({atk:c.cost,hp:c.cost})));
 battle('REV_934',(s,p,q,u)=>{const n=both(p,q).filter(v=>v.hp<v.maxHp).length;buff(s,u,n,n);shuffle(enemies(q),s).forEach(t=>strike(s,u,t))});
 end('VAC_340',(s,p,q,u)=>{if(publicLoss(s,q,randomTake(s,q),'吞噬'))buff(s,u,2,2)});
 battle('CATA_591',(s,p)=>p.zGeddon=true);
 handlers.geddon=(s,p,q,ch,c)=>{
   for(const id of ch.ids)if(id!==c.id){const i=p.deck.indexOf(id);if(i>=0)del(p.deck,i)}
   getDeck(s,p,c,{cost:-3})
 };
 battle('WW_372',(s,p,q)=>mix(s,q,Array(3).fill(I('WW_372t'))));
 register('WW_372t',{castOnDraw:(s,p)=>{const valid=c=>c.code!=='WW_372t';publicLoss(s,p,randomTake(s,p,valid,true),'摧毁','手牌');publicLoss(s,p,randomTake(s,p,valid));destroy(s,pick(s,crew(p)))}});
 battle('TSC_659',(s,p,q,u)=>sample(s,enemies(q),3).forEach(t=>strike(s,u,t)));
 play('AV_108',(s,p,q)=>mass(s,both(p,q),sd(p,5)));


 // Continuous effects and event listeners. Only count the action that was
 // actually taken, never the opponent worker's enumeration of legal actions.
 const zerg=c=>minion(c)&&['SC_003','SC_010','SC_015'].includes(c.code);
 const zSoldier=/^CATA_(?:780|565|725|158|580|525|155|153|154|151|150|726)t1?$/;
 const zHands=/^CATA_(?:153|565)t1?$/;
 const zGiant=/^CATA_(?:155|153|154|151|150|726)$/;
 const zLeg=/^CATA_139t[234]?$/;
 const zMorph=/^JAIL_(?:801|803|805)$/;
 function limbs(s,p,u,k,count){
   const before=s.spawnBefore;
   for(let i=0;i<count&&openSlots(p);i++){
     s.spawnBefore=i<count/2?u.uid:before;
     const t=summon(s,p,C(k+'t'+(i===0?'':count===2?1:i+1)));
     if(t)t.zParent=u.uid
   }
   s.spawnBefore=before
 }
 function setAura(p){
   const unit=p.board;
   for(let i=0;i<unit.length;i++){
     const v=unit[i];if(!alive(v))continue;
     let a=0;
     for(const j of [i-1,i+1]){
       const t=unit[j];if(alive(t)&&!t.silenced&&zHands.test(code(t.id)))a+=t.zSign||1
     }
     if(a!==(v.zAura||0)){v.atk=Math.max(0,v.atk+a-(v.zAura||0));v.zAura=a}
   }
 }
 function spiders(s,p){
   const n=s.active===p.side?boardCount(p,'JAIL_202'):0;
   if(n!==(p.zSpiders||0)){
     p.atk=Math.max(0,p.atk+n-(p.zSpiders||0));p.zSpiders=n;
     if(n&&p.attacks<attackCount(p))p.ready=true
   }
 }
 const olderBuff=buff;
 buff=function(s,v,a=0,h=0){
   olderBuff(s,v,a,h);
   if(s.constructed&&(a>0||h>0)&&alive(v)&&zLeg.test(code(v.id))&&!v.silenced){
     for(const u of crew(s.p[v.side]))if(is(u,'CATA_139'))olderBuff(s,u,Math.max(0,a),Math.max(0,h))
   }
 };
 hooks.summon.push((s,p,q,u)=>{
   if(!s.constructed)return;
   const k=code(u.id);
   if(k==='TSC_030')many(s,p,'TSC_030t2');
   if(zGiant.test(k))limbs(s,p,u,k,2);
   if(k==='CATA_139')limbs(s,p,u,k,4);
   if(zSoldier.test(k)){
     const n=u.zSign=enhance(p);
     if(n>1)buff(s,u,n-1,n-1);
     if(/^CATA_(?:780|155)t/.test(k))give(s,p,modifyCard(at(s,2*n),{payHpTurn:true}));
     if(/^CATA_(?:158|154)t/.test(k))give(s,p,modifyCard(from(s,c=>spell(c)&&foreign(p,c)),{cost:-n}));
     if(/^CATA_(?:525|151)t/.test(k))tempAttack(s,p,n)
   }
   if(zHands.test(k)||k==='CATA_153')setAura(p)
 });
 end('CATA_150',(s,p,q,u)=>crew(p).filter(v=>u!==v&&hasRattle(v)).forEach(v=>rattle(s,p,q,v)));
 hooks.rattle.push((s,p,q,u)=>{if(u.zReturn&&!u.silenced)summon(s,p,u.zReturn)});
 hooks.reborn.push((s,p,q,u,v)=>{if(s.constructed)(p.zReborn??=[]).push(v.id)});
 hooks.death.push((s,p,q,u)=>{if(s.constructed)zTurn(p,s).died++});
 hooks.draw.push((s,p,q,c,i)=>{
   if(!s.constructed)return;
   if(p.zDrawDiscount)modifyHand(s,p,i,{cost:-p.zDrawDiscount});
   if(p.quest?.code==='SW_039'){hold(s,p,i,{zDrew:s.turn});progress(s,p,'SW_039')}
 });
 hooks.gain.push((s,p,q,c,i)=>{
   if(!s.constructed)return;
   if(c.code==='BOT_434')hold(s,p,i,{zFlobb:true});
   if(c.code==='SC_003t')hold(s,p,i,{zLarva:true})
 });
 hooks.discard.push((s,p,q,c)=>{
   if(!s.constructed)return;
   if(minion(c))(p.zDiscard??=[]).push(c.id);
   if(c.code==='BT_300')draw(s,p,3)
 });
 hooks.damage.push((s,u,n,source)=>{
   if(!s.constructed)return;
   const p=s.p[u.side];
   if(u===p&&alive(p)&&reveal(s,p,'LOOT_214'))p.immune=p.tempImmune=true;
   if(u.side===s.active){
     const turn=zTurn(p,s);
     if(!turn.hit.includes(u.uid))turn.hit.push(u.uid);
     if(u===p&&alive(p))progress(s,p,'SW_091',n);
     if(turn.hit.length>=4&&openSlots(p)){
       const pred=c=>c.code==='JAIL_421',id=randomTake(s,p,pred,true)||randomTake(s,p,pred);
       if(id)summon(s,p,id)
     }
   }
 });
 hooks.attack.push((s,p,q,u,t)=>{
   if(!s.constructed)return;
   forever(p,'zAttacks');
   if(u===p)forever(p,'zHeroAttacks');
   else if(same(p.heroCard,'AV_204'))p.used=false;
   if(is(u,'CATA_469'))more(p,u.atk);
   if(is(u,'REV_316')&&alive(u)&&p.board.includes(u)){
     del(p.board,p.board.indexOf(u));
     equipWeapon(s,p,card(modifyCard(I('REV_316t'),{setAtk:u.atk,setHp:u.hp})))
   }
 });
 hooks.weaponAttack.push((s,p,q,w,t)=>{
   if(!s.constructed)return;
   switch(code(w.id)){
     case 'CATA_467':buff(s,pick(s,crew(p)),2,0);break;
     case 'TIME_020t1':if(t?.uid>=2&&!alive(t))drawWhere(s,p,c=>/^TIME_020t[2-5]$/.test(c.code));break;
     case 'JAIL_875':discover(s,p,pool(p,c=>c.jobs.includes('德鲁伊')).map(c=>modifyCard(c,{cost:-p.atk})));break;
     case 'CAP_103':crew(p).filter(v=>is(v,'CAP_107t')).forEach(v=>restore(s,p,v));break;
     case 'WW_010t':{const n=forever(w,'zFrogs');many(s,p,'WW_010hexfrog',1,{setAtk:n,setHp:n});break}
     case 'REV_316t':if(w.durability>1&&openSlots(p)){
       destroyWeapon(s,p);
       const v=summon(s,p,modifyCard(I('REV_316'),{setAtk:w.atk,setHp:w.durability-1}));
       if(v)v.ready=false;
       return false
     }break;
   }
 });
 hooks.cost.push((s,p,c,n,i)=>{
   // Old saves used zOpp for cards already in hand. Use the permanent
   // modifier only once, including for copies acquired after this battlecry.
   if(p.zVisitorDiscount&&(c.opponentCopy||marked(p,i,'zOpp')))n-=p.zVisitorDiscount;
   if(!s.constructed)return n;
   const q=s.p[1-p.side];
   for(const a of p.zTaxes||[])if(a.at===p.turns&&((a.kind==='minion'&&c.hp)||(a.kind==='spell'&&spell(c))))n+=a.n;
   switch(c.code){
     case 'WW_373':n-=p.deaths.length+q.deaths.length;break;
     case 'CATA_190h':n-=p.zWing||0;break;
     case 'SW_037':n-=p.drawTurn||0;break;
     case 'JAIL_433':if(marked(p,i,'zCopied'))n=1;break;
     case 'CATA_308':if(crew(p).some(u=>legendary(card(u.id))))n=1;break;
     case 'SCH_140':n-=p.zHp||0;break;
     case 'JAIL_503':n-=p.hand.filter(nCoin).length;break;
     case 'CATA_568':n-=p.zAttacks||0;break;
     case 'TIME_005t7':n-=p.history.filter(id=>raf(card(id))).length;break;
     case 'JAIL_514':n-=p.hand.length;break;
     case 'JAIL_307':if(p.deck.length>=25)n-=2;break;
     case 'AV_108':n-=p.armor;break;
   }
   if(c.hp){
     if(has(p,'AT_045'))n=1;
     if(same(p.powerOverride,'JAIL_800hp1')&&p.turns>=3&&!p.turnCards.some(i=>card(i).hp))n-=2;
     if(p.zFish&&dr(c))n-=p.zFish;
     if(p.zRaf&&raf(c))n-=p.zRaf
   }
   if(p.zSong&&spell(c)&&!p.turnCards.some(i=>spell(card(i))))n-=2*p.zSong;
   return n
 });
 function mutateHeld(s,p,i,kind,c){
   if(!c)return;
   let mark=marked(p,i,kind);
   if(!mark){hold(s,p,i,{[kind]:true});mark=marked(p,i,kind)}
   const m=p.follow.find(r=>r.slot===i&&r.kind===mark);
   if(m)m.id=p.hand[i]=typeof c==='number'?c:c.id
 }
 function onPaid(s,p,n){
   if(!n)return;
   if(!p.mana)for(const v of crew(p))if(is(v,'CATA_130'))buff(s,v,1,1);
   for(const i of slots(p,c=>['CATA_131','CATA_140'].includes(c.code))){
     const f=marked(p,i,'zSpent');if(f)f.zSpent+=n;else hold(s,p,i,{zSpent:n})
   }
 }
 hooks.skill.push((s,p)=>{if(s.constructed&&!p.usingBlood)onPaid(s,p,skillFor(p).cost)});
 hooks.play.push((s,p,q,c,u,n,t,i,followed=[],casts=1)=>{
   if(!s.constructed)return;
   const hasMark=k=>followed.find(x=>x.kind?.[k])?.kind[k];
   if(i>=0){
     onPaid(s,p,n);progress(s,p,'SW_433',n);
     if(battlecry(c))progress(s,p,'ULD_291');
     for(const f of p.follow||[])if(f.kind?.zLock)f.kind.lockUntil=0;
     if(hasMark('zMoon')===s.turn)drawWhere(s,p,x=>sameCard(x,c));
     if(hasMark('zGhost')>=p.turns)many(s,p,'CAP_802t');
     if(hasMark('zVeil')===s.turn&&u)u.stealth=u.temporaryStealth=true;
     if(c.opponentCopy||hasMark('zOpp')){
       for(const j of slots(p,c=>c.code==='JAIL_432'||c.code==='JAIL_433'))if(!marked(p,j,'zCopied'))hold(s,p,j,{zCopied:true});
       if(has(p,'REV_011')){
         const v=crew(q).find(v=>sameCard(v.id,c)),j=q.hand.findIndex(id=>sameCard(id,c)),d=q.deck.findIndex(id=>sameCard(id,c));
         if(j>=0)give(s,p,takeFromHand(q,j));else if(d>=0)give(s,p,del(q.deck,d));else if(v)steal(s,p,v)
       }
     }
     for(const j of slots(p,c=>c.code==='DMF_118'&&n>c.cost))p.hand[j]=I('DMF_118t')
   }
   if(raf(c)&&c.code!=='TIME_005t8')p.zRaf=0;
   if(u){
     if(p.zFish&&dr(c)){p.zFish=0;destroy(s,u)}
     for(const v of crew(p))if(v!==u&&is(v,'YOD_022'))mass(s,both(p,q),1,v);
     if(cry(c)&&has(p,'SW_115')&&!s.zReplay){
       const id=p.turnCards.find(id=>cry(card(id)));
       for(const v of crew(p))if(v!==u&&is(v,'SW_115'))replayCry(s,p,q,v,id)
     }
     for(const j of slots(p,(x,j)=>x.code==='BOT_434'||marked(p,j,'zFlobb')))mutateHeld(s,p,j,'zFlobb',modifyCard(c,{setCost:4,setAtk:3,setHp:4}))
   }
   if(spell(c)){
     for(const v of p.zLater||[])if(v.key==='vista')v.cards.push(originalId(c));
     if(is(p.weapon,'SW_012')&&shadow(c)){mass(s,enemies(q),1,{id:p.weapon.id,side:p.side,uid:p.uid});spendWeapon(s,p)}
     for(const j of slots(p,(x,j)=>x.code==='RLK_567'||marked(p,j,'zImage')))mutateHeld(s,p,j,'zImage',originalId(c));
     for(const j of slots(p,x=>zMorph.test(x.code))){
       const v=marked(p,j,'zMorph'),m=(v?.zMorph||0)+(casts||1);
       if(m>=3){const next=I(code(p.hand[j])+'t');if(next)p.hand[j]=next}
       else if(v)v.zMorph=m;else hold(s,p,j,{zMorph:m})
     }
   }
 });
 hooks.step.push(s=>{
   if(!s.constructed)return;
   for(const p of s.p){
     const q=s.p[1-p.side];
     while(p.zOver?.length&&p.hand.length<10)give(s,p,p.zOver.shift(),true);
     for(const i of slots(p,(c,i)=>splitMap[c.code]&&!marked(p,i,'zJoined')))if(p.hand.length<10&&splitMap[code(p.hand[i])])splitCard(s,p,code(p.hand[i]),i);
     joinCards(s,p);
     setAura(p);spiders(s,p);
     if(has(p,'CATA_151')){if(!p.windfury){p.windfury=p.zWind=true;if(p.attacks===1)p.ready=true}}
     else if(p.zWind){p.windfury=p.zWind=false;if(p.attacks)p.ready=false}
     q.zIgnoreGuard=has(p,'BT_187');
   }
 });
 hooks.start.push((s,p,q)=>{
   if(!s.constructed)return;
   if(p.quest?.code==='SW_039'){p.quest.n=0;p.quest.label='0/'+p.quest.goal}
   if(p.zTaxes){
     p.zTaxes=p.zTaxes.filter(a=>a.at>=p.turns);
     for(const a of p.zTaxes)if(a.at===p.turns&&a.kind==='mana')p.mana=Math.max(0,p.mana-a.n)
   }
   if(p.zChef&&p.turns===6)p.maxMana=p.mana=10;
   if(p.zVoid)each(2,()=>{if(p.zVoid.length)give(s,p,p.zVoid.pop(),true)});
   if(p.zLater?.length){
     const due=p.zLater.filter(e=>e.at<=p.turns);p.zLater=p.zLater.filter(e=>e.at>p.turns);
     for(const e of due)late[e.key]?.(s,p,q,e)
   }
   for(const i of slots(p,(c,i)=>c.code==='SC_003t'||marked(p,i,'zLarva')))mutateHeld(s,p,i,'zLarva',pick(s,library.filter(zerg)));
   each(p.hand.filter(i=>same(i,'LOE_007t')).length,()=>damage(s,p,2,{side:q.side,uid:q.uid,id:I('LOE_007t')}));
   if(p.zDraw)draw(s,p,p.zDraw);
   if(p.zGeddon){
     if(!p.deck.length)draw(s,p);
     else discover(s,p,p.deck,{z:'geddon',title:'选一张牌，摧毁其余选项'})
   }
 });
 hooks.end.push((s,p,q)=>{
   if(!s.constructed)return;
   if(p.zRuby===s.turn)delete p.xConvertHeal;
   if(p.zSong&&!p.turnCards.some(id=>spell(card(id))))p.zSong=0;
   if(p.zEclipse===s.turn&&p.twinSpells>0)p.twinSpells--;
   if(p.zIce){p.zIce--;mass(s,both(p,q),1,{side:p.side,uid:p.uid,id:I('AV_660')})}
   if(p.zAsh)each(p.zAsh,()=>damage(s,q,3,{side:p.side,uid:p.uid,id:I('RLK_706')}));
   for(const v of portals(p))portalSpawn(s,p,v,'TTN_960t6');
   for(const v of crew(q))if(v.zBorrowed===p.side){
     delete v.zBorrowed;if(!steal(s,p,v))destroy(s,v)
   }
 });

}
