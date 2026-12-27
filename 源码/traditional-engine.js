// The deck string stores a separate set of cards per host. Never flatten a
// sideboard into the starting pile, even when a name also occurs in main.
const builtPools=new Map();
function constructedPool(mode){
 if(!builtPools.has(mode))builtPools.set(mode,library.filter(c=>c.constructedPool?.includes(mode)&&c.code!=='TOY_330'));
 return builtPools.get(mode);
}
function constructedMatch(mode,own,rival,options={}){
 const resolve=k=>{const c=byCode(k);if(!c?.playable)throw Error('缺少可用卡牌 '+k);return c.id};
 const lists=[own,rival].map(d=>{
   const side={};
   for(const [k,n,h] of d.side)(side[h]??=[]).push(...Array(n).fill(resolve(k)));
   const main=d.main.flatMap(([k,n])=>Array(n).fill(resolve(k)));
   if(main.length!==d.total)throw Error('主牌数量不符 '+d.name);
   if(main.includes(resolve('ETC_080'))&&(side.ETC_080?.length!==3||new Set(side.ETC_080).size!==3))throw Error('酋长必须带三张不同的牌');
   if(side.TOY_330||main.includes(resolve('TOY_330'))){
     const kit=(side.TOY_330||[]).map(i=>card(i).code);
     const i=main.indexOf(resolve('TOY_330')),assembled=constructedMech(kit);
     if(i===-1||!assembled)throw Error('未知的奇利亚斯模块组合 '+kit);
     main[i]=assembled.id;
   }
   return {mode,idx:d.idx,main,side};
 });
 const hasAt=(side,k)=>lists[side].main.some(i=>card(i).code===k);
 const random={seed:options.seed==null?(Math.random()*4294967296)>>>0:options.seed>>>0};
 const triggered=[[],[]],openingAdds=[0,0];
 const piles=lists.map((spec,i)=>{
   const ids=spec.main.slice();
   if(hasAt(i,'JAIL_430'))ids.push(...shuffle(lists[1-i].main.slice(),random).slice(0,20).map(id=>opponentCopy(id)));
   if(spec.side.JAIL_397?.length&&hasAt(i,'JAIL_397')){
     ids.push(...Array(10).fill(spec.side.JAIL_397[0]));triggered[i].push('JAIL_397');
   }
   if(hasAt(i,'JAIL_384')){
     const copies=ids.filter(j=>card(j).rarity===3&&card(j).code!=='JAIL_384');
     if(copies.length){ids.push(...copies);triggered[i].push('JAIL_384')}
   }
   // Keep only the count of each batch. Pre-deal copies must never reveal
   // the opponent's deck list or sideboard to the opening animation.
   openingAdds[i]=ids.length-spec.main.length;
   const split=ids.filter(j=>card(j).code==='DMF_254').length;
   if(split){triggered[i].push('DMF_254');openingAdds[i]+=4*split}
   return ids.flatMap(j=>card(j).code==='DMF_254'?[3,4,5,7].map(n=>resolve('DMF_254t'+n)):[j]);
 });
 const first=hasAt(0,'JAIL_504')!==hasAt(1,'JAIL_504')?Number(hasAt(0,'JAIL_504')):options.first;
 const s=create(...piles,{...options,first,seed:random.seed,job:own.cl,enemyJob:rival.cl});
 s.constructed=mode;
 s.p.forEach((p,i)=>{
   p.constructed=lists[i];
   if(openingAdds[i])p.openingAdds=(p.openingAdds||0)+openingAdds[i];
   for(const code of ['REV_018','CORE_REV_018','JAIL_430'])if(hasAt(i,code)){
     p.hp=p.maxHp=40;startSignal(p,code)
   }
   if(hasAt(i,'JAIL_504')&&!hasAt(1-i,'JAIL_504'))startSignal(p,'JAIL_504');
   for(const code of triggered[i])startSignal(p,code);
   if(hasAt(i,'JAIL_430')&&lists[1-i].side.ETC_080&&!p.constructed.side.ETC_080)p.constructed.side.ETC_080=lists[1-i].side.ETC_080.slice();
 });
 s.style=rivalPlan.get(s.p[1])?.style??s.style;
 return s;
}
// One immutable print per pair. The original three ids remain valid in saves.
const traditionalMechs={};
function constructedMech(kit){
 const pair=kit.filter(k=>/^TOY_330t9[2-9]$/.test(k)).sort().join('+');
 return card(traditionalMechs[pair]);
}
function traditionalCounter(s,p,q,c){
 const defender=crew(q).find(u=>is(u,'TSC_032')&&u.tCounter===c.type);
 if(!defender)return false;
 delete defender.tCounter;
 // Reveal the countering minion. A concealed opposing secret must not
 // become a public card face or history entry just because it was stopped.
 const subject=p.side&&c.secret?'一个奥秘':'「'+c.name+'」';
 log(s,'reveal',q.side,'剑圣奥卡尼反制了'+subject,{target:defender.uid,id:defender.id,countered:true});
 return true;
}
function traditionalOrb(s,p){
 if(card(p.weapon?.id)?.code!=='SCH_259'||p.deck.length<2)return false;
 const top=p.deck.at(-1);
 discover(s,p,[top,byCode('SCH_259t')],{mode:'buff',orb:true,title:'保留牌库顶的牌，或将其置于牌库底',four:true});
 return true;
}
{
 const C=byCode,id=k=>C(k)?.id,code=n=>card(n)?.code;
 const set=(k,ef)=>{if(C(k))reg(k,{...effects[id(k)],...ef})};
 const play=(k,fn,target=null)=>set(k,{play:fn,target}),death=(k,fn)=>set(k,{death:fn});
 const pick=pickOne;
 const spread=(s,q,n)=>{for(let i=0;i<n&&alive(q);i++)damage(s,pick(s,enemies(q)),1)};
 const others=(p,q)=>[...crew(p),...crew(q)];
 const matching=(s,p,fn)=>constructedPool(p.constructed?.mode||'狂野').filter(fn);
 const rand=(s,p,fn)=>pick(s,matching(s,p,fn));
 const hand=(s,p,fn)=>pick(s,p.hand.map((v,i)=>fn(card(v))?i:null).filter(i=>i!=null));
 const deckToBoard=(s,p,k)=>{
   const i=p.deck.findIndex(j=>code(j)===k);
   if(i>=0&&openSlots(p))return summonFrom(s,p,'deck',p.deck.splice(i,1)[0])
 };
 const choice=(s,p,opts,tag,title,extra={})=>discover(s,p,opts,{tPick:tag,title,...extra});
 const shuffleIn=(s,p,k)=>{p.deck.push(k);shuffleDeck(s,p)};
 const swapDeck=(s,p,q)=>{
   [p.deck,q.deck]=[q.deck,p.deck];[p.portal,q.portal]=[q.portal,p.portal];
   log(s,'deckSwap',p.side,'双方交换了牌库',{received:p.deck.length,sent:q.deck.length});
 };
 const vanish=(s,u)=>{
   const owner=s.p[u.side];owner.board=owner.board.filter(v=>v!==u);
   log(s,'remove',u.side,nameOf(u)+'移出对战',{target:u.uid,id:u.id})
 };
 for(const [k,base] of Object.entries({CFM_790:'CORE_CFM_790',SCH_713:'CORE_SCH_713',EX1_007:'CORE_EX1_007',SW_072:'CORE_SW_072',LEG_CS3_031:'CS3_031'})){
   if(C(base)?.playable&&C(k)){reg(k,effects[id(base)]);C(k).sourceId=id(base)}
 }
 // E.T.C. uses the owner's deck-specific entries. The choice object carries
 // ordinary IDs and is serializable between the UI, saves and the AI worker.
 play('ETC_080',(s,p)=>{
   const band=bandLeft(p);
   if(!band?.length)return;
   choice(s,p,band,'band','酋长的乐队 · 选择一张备选牌',{four:true});
 });
 play('TSC_032',(s,p,q,t,b,u)=>{if(u)choice(s,p,[id('TSC_032t'),id('TSC_032t2')],'counter','秘密选择反制类型',{four:true,mode:'buff',owner:u.uid})});
 play('CAP_407',(s,p)=>choice(s,p,pool(p,c=>c.hp&&c.cost>=5),'poster','发现一张随从牌并使其获得预备'));
 play('JAIL_EVENT_100',(s,p,q,t,b,u)=>{
   const options=shuffle(pool(p,c=>c.hp),s).slice(0,3);
   if(u&&options.length)choice(s,p,options,'frog','发现一张随从牌 · 辨认可疑随从',{owner:u.uid,answer:pick(s,options).id});
 });
 play('CATA_897',(s,p,q,t,b,u)=>{if(u)choice(s,p,p.hand,'stash','选择一张手牌弃掉',{mode:'buff',owner:u.uid})});
 death('CATA_897',(s,p,q,u)=>{for(const i of u.tStash||[])give(s,p,modifyCard(i,{cost:-1}))});
 play('REV_238',(s,p,q)=>{if(p.hand.length&&q.hand.length)choice(s,p,p.hand,'theotar1','选择要交换的己方手牌')});
 const amulets=[1,5,6,7,8,9,10].map(n=>'VAC_959t'+String(n).padStart(2,'0'));
 play('VAC_959',(s,p)=>choice(s,p,amulets.map(k=>id(k+'t')),'amulet','选择一款护符 · 对方得到伪劣版本'));
 const bob=['冻结商店','招募随从','刷新酒馆','寻找三连'].map((name,i)=>token(2033+i,name,0,0,[],{
    text:['冻结所有敌方随从。','获取一个敌方随从的复制。对手获取3张幸运币。','发现一张3费随从牌，复原3个法力水晶。','抽一张随从牌，获取两张它的复制。'][i]},0));
 play('BG31_BOB',(s,p)=>choice(s,p,bob,'bob','选择酒馆绝技',{four:true,mode:'buff'}));
 hooks.choose.unshift((s,p,ch,c)=>{
   if(ch.orb){
     if(c.code==='SCH_259t'&&p.deck.length){p.deck.unshift(p.deck.pop());deckArrival(s,p,1,'bottom','choice');if(p.weapon)spendWeapon(s,p)}
     draw(s,p);return true;
   }
   if(!ch.tPick)return false;
   const q=s.p[1-p.side],u=entity(s,ch.owner);
   switch(ch.tPick){
     case 'dragonqueen':
       give(s,p,c);
       for(const v of others(p,q))if(v.uid!==ch.owner)damage(s,v,c.cost);
       break;
     case 'bottle':pickIngredient(s,p,bottles.indexOf(c.id));break;
     case 'ingredient':{
       const i=recipes[ch.grade].ingredients.indexOf(c.id);
       if(ch.first==null)pickIngredient(s,p,ch.grade,i);
       // Use a small index per stat field, so price changes, copies,
       // save/load and the AI worker all preserve both choices.
       else give(s,p,modifyCard(recipes[ch.grade],{payload:(ch.first+1)*512+i+1}));
       break;
     }
     case 'band':
       if(bandLeft(p).includes(c.id)){
         p.bandPicked=[...(p.bandPicked||[]),c.id];
         give(s,p,c)
       }
       break;
     case 'counter':if(u)u.tCounter=c.code==='TSC_032t'?'unit':'spell';break;
     case 'frog':give(s,p,c);if(c.id===ch.answer&&u)buff(s,u,1,1);break;
     case 'poster':if(give(s,p,c))followCard(s,p,p.hand.length-1,{poster:true});break;
     case 'stash':{
       const i=p.hand.indexOf(c.id);
       if(i>=0){const z=discardAt(s,p,i);if(u&&z)(u.tStash??=[]).push(z.id)}
       break;
     }
     case 'theotar1':choice(s,p,q.hand,'theotar2','选择要交换的对手手牌',{offered:c.id});break;
     case 'theotar2':{
       const a=p.hand.indexOf(ch.offered),b=q.hand.indexOf(c.id);
       if(a>=0&&b>=0){const one=takeFromHand(p,a),two=takeFromHand(q,b);give(s,p,two);give(s,q,one)}
       break;
     }
     case 'amulet':give(s,p,c);give(s,q,C(c.code.slice(0,-1)));break;
     case 'bob':
       if(c.id===2033)crew(q).forEach(v=>freeze(s,v));
       if(c.id===2034)selectUnit(s,p,crew(q),{tPick:'bobCopy',title:'复制一个敌方随从'});
       if(c.id===2035){discover(s,p,pool(p,x=>x.hp&&x.cost===3));p.mana=Math.min(p.maxMana,p.mana+3)}
       if(c.id===2036){const v=drawWhere(s,p,x=>x.hp);if(v){give(s,p,v);give(s,p,v)}}
       break;
     case 'bobCopy':give(s,p,opponentCopy(c));for(let i=0;i<3;i++)give(s,q,2016);break;
     default:return false;
   }
   return true;
 });
 const legacyKits={'97,99':2037,'95,98':2038,'93,99':2039};
 let mechId=7000;
 for(let a=92;a<99;a++)for(let b=a+1;b<=99;b++){
   const mods=[a,b].map(n=>C('TOY_330t'+n)),z=C('TOY_330');
   if(!z||mods.some(x=>!x))continue;
   const key=mods.map(x=>x.code).join('+');
   const sum=k=>mods[0][k]+mods[1][k];
   const old=legacyKits[[a,b]],slot=old||8192*mechId++,modules=[a,b],ef={};
   if(modules.includes(92))ef.death=(s,p,q,u)=>shuffleIn(s,p,u.id);
   if(modules.includes(93))ef.end=(s,p)=>damage(s,p,3);
   if(modules.includes(94))ef.start=(s,p,q,u)=>buff(s,u,u.atk);
   if(modules.includes(97))ef.play=(s,p,q,t,combo,u)=>{
     if(!alive(u))return;
     const copy={...card(u.id),atk:Math.max(0,u.atk-(u.tAura?.a||0)),hp:u.maxHp};
     for(const key in keywords)copy[key]=!!u[key];
     summon(s,p,copy);
   };
   if(modules.includes(98))ef.cost=(s,p)=>sum('cost')-crew(p).length;
   const c=token(slot,z.name,sum('atk'),sum('hp'),['机械'],{},sum('cost'),ef);
   traditionalMechs[key]=c.id;
   Object.assign(c,{sourceId:z.id,faceCode:z.code,name:z.name,code:z.code,atk:sum('atk'),hp:sum('hp'),cost:sum('cost'),
      rarity:3,tribes:['机械'],type:'unit',text:mods.map(m=>m.text).join(' '),mechanics:mods.flatMap(m=>m.mechanics||[]),
      tMech:old?a:slot/8192,tModules:modules,elusive:modules.includes(96),poison:modules.includes(96),
      guard:b===99,shield:b===99,rush:b===99,lifesteal:b===99,playable:true});
   effects[c.id]=ef;
 }
 death('JAIL_460',(s,p)=>give(s,p,rand(s,p,c=>c.type==='weapon')));
 death('CATA_210',(s,p,q,u)=>{const n=u.tEgg||0;summon(s,p,modifyCard(C('CATA_210t'),{atk:n,hp:n}))});
 set('CATA_210',{start:(s,p,q,u)=>{u.tEgg=(u.tEgg||0)+1}});
 play('CATA_556',(s,p)=>give(s,p,pick(s,pool(p,c=>c.hp&&c.cost<=3&&hasType(c,'龙')))));
 play('CATA_614',(s,p)=>{const job=jobs[(p.turns+jobs.indexOf(p.job))%jobs.length];discover(s,p,matching(s,p,c=>c.type==='spell'&&c.jobs.includes(job)),{title:'发现一张'+job+'法术牌'})});
 play('CORE_NEW1_018',(s,p,q,t,b,u)=>buff(s,u,p.weapon?.atk||0,0));
 death('CORE_EX1_012',(s,p)=>draw(s,p));
 play('CATA_111',(s,p)=>{if(holds(p,c=>hasType(c,'龙')))p.mana=Math.min(p.maxMana,p.mana+2)});
 play('JAIL_998',(s,p,q,t)=>{if(t){buff(s,t,2);t.rush=true;if(t.fresh)t.ready=true}},'ally');
 play('CORE_EX1_002',(s,p,q,t)=>destroy(s,t),(s,p,q)=>crew(q).filter(v=>v.guard));
 play('KAR_061',(s,p)=>{for(const tribe of ['野兽','龙','鱼人'])drawWhere(s,p,c=>hasType(c,tribe))});
 if(C('CORE_KAR_061')&&C('KAR_061'))reg('CORE_KAR_061',effects[id('KAR_061')]);
 death('CS3_024',(s,p)=>{const n=Math.max(...p.deck.map(card).filter(c=>c.hp).map(c=>c.cost));drawWhere(s,p,c=>c.hp&&c.cost===n)});
 play('CATA_213',(s,p)=>{
   if(p.startingCards.map(card).reduce((n,v)=>n+(v.hp?v.cost:0),0)!==100)return;
   const list=p.deck.map((i,n)=>card(i).hp?n:null).filter(i=>i!=null);
   if(list.length)for(let n=0;n<100;n++){const k=pick(s,list);p.deck[k]=modifyCard(p.deck[k],{atk:1,hp:1})}
 });
 const inferno=(s,p,q)=>[...enemies(p),...enemies(q)].forEach(t=>damage(s,t,3));
 death('JAIL_398',inferno);
 hooks.discard.push((s,p,q,c)=>{if(c.code==='JAIL_398')inferno(s,p,q)});
 play('YOP_032',(s,p,q)=>{armor(s,p,4);armor(s,q,4)});
 play('BOT_447',(s,p)=>{damage(s,p,5);armor(s,p,5)});
 play('SCH_311',(s,p,q,t,b,u)=>{for(const v of crew(p))if(v!==u){v.rush=true;if(v.fresh)v.ready=true}});
 death('SW_075',(s,p)=>{if(p.deaths.filter(v=>code(v)==='SW_075').length>=10)equipWeapon(s,p,{...C('SW_075t'),atk:15,durability:3})});
 hooks.weaponAttack.push((s,p,q,w)=>{if(code(w.id)==='SW_075t'){q.mana=0;q.maxMana=0}});
 play('BT_724',(s,p,q,t)=>{if(t){damage(s,t,1);if(alive(t))t.spellPower=(t.spellPower||0)+1}},'unit');
 play('ETC_106',(s,p)=>p.tMechDiscount=(p.tMechDiscount||0)+1);
 play('ETC_418',(s,p)=>drawWhere(s,p,c=>c.type==='weapon'));
 death('GVG_076',(s,p,q)=>others(p,q).forEach(v=>damage(s,v,2)));
 play('RLK_222',(s,p,q,t)=>{give(s,p,C('RLK_222t1'));if(t&&p.maxMana>=5)damage(s,t,2)},(s,p,q)=>p.maxMana>=5?[...enemies(q),...enemies(p)]:null);
 play('RLK_222t1',(s,p)=>{give(s,p,C('RLK_222t2'));if(p.maxMana>=8)armor(s,p,5)});
 play('RLK_222t2',(s,p,q)=>spread(s,q,p.maxMana>=10?14:7));
 play('TSC_926',(s,p,q,t,b,u)=>others(p,q).filter(v=>v!==u).forEach(v=>silence(s,v)));
 play('WON_139',(s,p)=>drawWhere(s,p,c=>c.hp&&hasType(c,'机械'),{cost:-2}));
 play('SCH_428',(s,p)=>{
   p.deck.sort((a,b)=>card(a).cost-card(b).cost);
   if(p.deck.length>1)log(s,'deckOrder',p.side,'按费用重排牌库',{value:p.deck.length})
 });
 set('YOD_032',{cost:(s,p)=>4-s.p[1-p.side].hurt});
 death('TSC_935',(s,p,q)=>draw(s,q,2));
 play('KAR_114',(s,p)=>{const i=pick(s,p.deck.filter(k=>card(k).hp));if(i)summon(s,p,modifyCard(i,{setAtk:1,setHp:1}))});
 play('MAW_004',(s,p,q,t,b,u)=>{
   const i=pick(s,q.deck.map((v,j)=>card(v).hp?j:null).filter(j=>j!=null));
   if(i!=null&&u){const k=q.deck[i];q.deck[i]=u.id;vanish(s,u);summon(s,p,k)}
 });
 play('REV_946',(s,p,q)=>{for(const v of [p,q])v.deck=v.deck.filter(i=>isStarting(v,i))});
 death('REV_015',(s,p,q,u)=>{const k=pick(s,p.deck.filter(i=>card(i).hp&&code(i)!=='REV_015'));if(k)summon(s,p,modifyCard(k,{setAtk:2,setHp:2}))});
 play('TRL_564',(s,p,q)=>{for(const v of [p,q]){v.maxMana=5;v.mana=Math.min(v.mana,5)}});
 play('RLK_593',(s,p)=>{p.deck=p.deck.map(i=>card(i).hp?modifyCard(i,{atk:card(i).atk,hp:card(i).hp}):i)});
 set('JAIL_718',{spell:(s,p)=>draw(s,p)});
 play('DMF_254',(s,p,q)=>spread(s,q,30));
 play('DMF_254t7',(s,p,q,t)=>destroy(s,t),'unit');
 play('DMF_254t5',(s,p)=>summon(s,p,C('DMF_254t5t')), 'space');
 play('DMF_254t4',(s,p,q)=>others(p,q).forEach(v=>damage(s,v,sd(p,3))));
 play('DMF_254t3',(s,p,q)=>spread(s,q,sd(p,7)));
 set('KAR_711',{cost:(s,p)=>C('KAR_711').cost-p.history.filter(i=>card(i).type==='spell').length});
 set('EX1_620',{cost:(s,p)=>C('EX1_620').cost-(p.maxHp-p.hp)});
 play('BOT_907',(s,p)=>p.hand.forEach((i,j)=>{if(hasType(card(i),'机械'))modifyHand(s,p,j,{cost:-1})}));
 play('DRG_069',(s,p,q)=>q.armor=0);
 play('LOOT_541',(s,p,q)=>{swapDeck(s,p,q);give(s,q,C('LOOT_541t'))});
 play('LOOT_541t',swapDeck);
 play('EX1_561',(s,p,q,t)=>{if(t)t.hp=Math.min(15,t.maxHp)},(s,p,q)=>[p,q]);
 // Legacy highlander battlecries re-evaluate the remaining pile every time.
 const liveBattle=(k,fn)=>play(k,(s,p,q,t,b,u)=>{if(singletonLibrary(p))fn(s,p,q,u)});
 liveBattle('CFM_020',(s,p)=>p.raza=true);
 liveBattle('CFM_687',(s,p)=>p.mFreeSpell=true);
 for(const k of ['CFM_750','WON_324'])liveBattle(k,(s,p)=>{
   for(let i=0;i<p.hand.length&&openSlots(p);){
     const c=card(p.hand[i]);
     if(c.hp&&hasType(c,'恶魔'))summonFrom(s,p,'hand',takeFromHand(p,i));
     else i++;
   }
 });
 const dragon=c=>c.hp&&hasType(c,'龙');
 liveBattle('DRG_089',(s,p)=>{
   const dragons=matching(s,p,c=>dragon(c)&&c.name!==C('DRG_089').name);
   for(let i=0;i<2&&dragons.length;i++)give(s,p,modifyCard(pick(s,dragons),{setCost:0}));
 });
 liveBattle('WON_066',(s,p,q,u)=>choice(s,p,matching(s,p,dragon),'dragonqueen','发现一张龙牌',{owner:u?.uid}));
 liveBattle('ULD_139',(s,p)=>p.hand.slice().forEach(n=>give(s,p,n)));
 liveBattle('ULD_156',(s,p)=>summon(s,p,C('ULD_156t3')));
 liveBattle('ULD_238',(s,p,q)=>{
   for(let i=0;i<10;i++){
     const v=pick(s,crew(q));if(!v)break;
     damage(s,v,1);
   }
 });
 play('UNG_851',(s,p)=>{
   shuffleIn(s,p,id('UNG_851t1'));
   if(singletonLibrary(p))drawWhere(s,p,c=>c.code==='UNG_851t1');
 });
 play('UNG_851t1',(s,p)=>{
   const pack=constructedPool('狂野').filter(c=>c.code.startsWith('UNG_'));
   for(let i=0;i<5;i++)give(s,p,pick(s,pack));
 });
 // Kazakus offers one mana tier and two different ingredients in that tier.
 // Rows use common effect order, since the original token ids are irregular.
 const bottles=[11,12,13].map(n=>id('CFM_621t'+n));
 const recipes=['CFM_621t','CFM_621t14','CFM_621t15'].map((k,grade)=>{
   if(!C(k))return;
   const ingredients=[[2,3,4,5,6,8,9,10,37],[16,17,18,19,24,22,23,20,38,21],[25,26,33,27,32,30,31,28,39,29]][grade].map(n=>id('CFM_621t'+n));
   const n=grade+1,hit=[3,5,8][grade],shield=[4,7,10][grade];
   const parts=[
     (s,p,q,t)=>damage(s,t,sd(p,hit)),
     (s,p)=>armor(s,p,shield),
     (s,p,q)=>others(p,q).forEach(v=>damage(s,v,sd(p,2*n))),
     (s,p,q)=>shuffle(crew(q),s).slice(0,n).forEach(v=>freeze(s,v)),
     (s,p)=>crew(p).forEach(v=>buff(s,v,0,2*n)),
     (s,p)=>draw(s,p,n),
     (s,p)=>{for(let i=0;i<n;i++)give(s,p,rand(s,p,c=>c.hp&&hasType(c,'恶魔')))},
     (s,p)=>summon(s,p,C('CFM_621_m'+[4,2,3][grade])),
     (s,p)=>shuffle(p.deaths.slice(),s).slice(0,n).forEach(v=>summonFrom(s,p,'grave',v)),
     (s,p,q)=>(n===3?others(p,q):[pick(s,crew(q))]).forEach(v=>transform(s,v,C('CFM_621_m5')))
   ];
   set(k,{flags:{payloadKind:'kazakus',ingredients},play:(s,p,q,t)=>{
     for(const part of card(s.source.id)?.components||[])parts[ingredients.indexOf(part.id)](s,p,q,t);
   }});
   return C(k);
 });
 function pickIngredient(s,p,grade,first){
   const choices=recipes[grade].ingredients.filter((_,i)=>i!==first);
   choice(s,p,choices,'ingredient','选择第'+(first==null?'一':'二')+'种药材',{mode:'buff',grade,first});
 }
 liveBattle('CFM_621',(s,p)=>choice(s,p,bottles,'bottle','选择药水强度',{mode:'buff',four:true}));
 // The hero power changes independently on each friendly turn.
 const bullets=Array.from({length:7},(_,n)=>'WW_0700p'+(1+n));
 const reload=(s,p)=>p.powerOverride=id(pick(s,bullets.filter(k=>id(k)!==p.powerOverride)));
 play('WW_0700',(s,p,q)=>{
   reload(s,p);
   if(singletonList(p))for(const v of crew(q))vanish(s,v);
 });
 bullets.forEach((k,n)=>set(k,{flags:{heroSkill:{name:C(k)?.name,text:C(k)?.text,cost:2,target:'any'}},skill(s,p,q,t){
   damage(s,t,2);
   if(n===0)p.mana=Math.min(p.maxMana,p.mana+2);
   if(n===1)armor(s,p,4);
   if(n===2)crew(q).forEach(v=>damage(s,v,1));
   if(n===3)buff(s,pick(s,crew(p)),2,2);
   if(n===4)discover(s,p,pool(p,x=>x.type==='spell'));
   if(n===5)summon(s,p,rand(s,p,x=>x.cost===3&&x.hp));
   if(n===6)draw(s,p);
 }}));
 for(const k of amulets)for(const good of [true,false]){
   const num=Number(k.slice(-2));
   play(k+(good?'t':''),(s,p,q,t)=>{
     if(num===1&&alive(t)&&openSlots(p)){
       q.board=q.board.filter(v=>v!==t);p.board.push(t);t.side=p.side;t.ready=true;t.attacks=0;t.fresh=false;
       t.tLend={owner:q.side,reduction:good?0:t.atk-1};
       if(!good)t.atk=1;
     }
     if(num===5)for(let j=0;j<3;j++)give(s,p,rand(s,p,v=>good?v.rarity===3:v.rarity===0));
     if(num===6){const v=summon(s,p,rand(s,p,c=>c.cost===4&&c.hp));if(v){guard(s,v);if(!good)v.cantAttack=true}}
     if(num===7)damage(s,t,sd(p,6));
     if(num===8){heal(s,p,12);if(!good)damage(s,p,6)}
     if(num===9){const first=p.hand.length;draw(s,p,3);if(!good)for(let k=0;k<2&&p.hand.length>first;k++)discardAt(s,p,first+Math.floor(rng(s)*(p.hand.length-first)))}
     if(num===10)p.hand.forEach((j,n)=>{if(good||card(j).type!=='spell')modifyHand(s,p,n,{cost:-1})});
   },num===1?'enemy':num===7?good?'any':'unit':null);
 }
 for(const [k,tax] of [['FP1_030',5],['JAM_034',2]])play(k,(s,p,q)=>{q.tSpellTax=(q.tSpellTax||0)+tax});
 play('YOD_033',(s,p,q)=>{q.tCryTax=(q.tCryTax||0)+5});
 hooks.cost.push((s,p,c,n)=>{
   if(!s.constructed)return n;
   if(c.type==='spell')n+=p.tSpellTax||0;
   if(c.hp&&hasType(c,'机械'))n-=p.tMechDiscount||0;
   const both=others(p,s.p[1-p.side]);
   if(c.hp&&battlecry(c))n+=(p.tCryTax||0)+2*both.filter(v=>is(v,'FP1_017')).length;
   for(const u of crew(p))if(is(u,'NX2_033')&&Boolean(c.cost%2)!==!!u.tEven)n-=2;
   return both.some(v=>is(v,'TTN_924'))&&c.cost>=2?Math.max(2,n):n;
 });
 hooks.summon.push((s,p,q,u)=>{if(is(u,'BAR_074'))u.cantAttack=true});
 hooks.afterSummon.push((s,p,q,u)=>{
   if(!s.constructed||!alive(u))return;
   for(const v of crew(p)){
     if(v===u)continue;
     if(is(v,'TSC_928')&&belongs(u,'机械'))buff(s,v,1,1);
     if(is(v,'GVG_075')&&belongs(u,'海盗'))damage(s,pick(s,enemies(q)),2,v);
   }
 });
 hooks.play.push((s,p,q,c,u)=>{
   if(!s.constructed)return;
   if(c.hp&&hasType(c,'机械'))p.tMechDiscount=0;
   if(c.hp&&hasType(c,'海盗')){
     while(openSlots(p)&&deckToBoard(s,p,'CFM_637')){}
     while(openSlots(p)){
       const i=p.hand.findIndex(k=>code(k)==='DRG_056');if(i<0)break;
       summonFrom(s,p,'hand',takeFromHand(p,i))
     }
   }
   if(u)for(const v of crew(p))if(v!==u&&is(v,'JAIL_850')){buff(s,u,3,3);sleepUnit(u,1)}
   if(/^DMF_254t[3457]$/.test(c.code)){
     const bits=p.tPieces??=[];
     if(!bits.includes(c.code))bits.push(c.code);
     if(bits.length===4){shuffleIn(s,p,id('DMF_254'));p.tPieces=[]}
   }
 });
 hooks.gain.push((s,p,q,c,i)=>{
   if(s.constructed&&s.active!==p.side&&has(q,'JAIL_205'))followCard(s,p,i,{tRat:s.turn});
 });
 hooks.draw.push((s,p,q,c,i)=>{
   if(!s.constructed)return;
   const n=crew(q).filter(v=>is(v,'BAR_074')).length;
   if(n&&c.cost<10)modifyHand(s,p,i,{cost:Math.min(n,10-c.cost)});
 });
 hooks.start.push((s,p,q)=>{
   if(!s.constructed)return;
   if(code(p.heroCard)==='WW_0700'&&bullets.includes(code(p.powerOverride)))reload(s,p);
   for(const v of crew(p)){
     if(is(v,'NX2_033'))v.tEven=!v.tEven;
   }
 });
 hooks.end.push((s,p,q)=>{
   if(!s.constructed)return;
   delete p.tCryTax;delete p.tSpellTax;
   for(const v of crew(p)){
     if(v.tLend&&v.tLend.owner===q.side){
       if(!openSlots(q)){destroy(s,v);continue}
       p.board=p.board.filter(w=>w!==v);v.atk+=v.tLend.reduction;delete v.tLend;
       v.side=q.side;q.board.push(v);v.ready=false;
     }
   }
   if(has(p,'JAIL_205')){
     const targets=(q.follow||[]).filter(x=>x.kind?.tRat===s.turn).sort((a,b)=>b.slot-a.slot);
     for(const x of targets)if(sameCard(q.hand[x.slot],x.id))give(s,p,takeFromHand(q,x.slot));
   }
   if(q.follow)q.follow=q.follow.filter(x=>!x.kind?.tRat)
 });
 hooks.step.push(s=>{
   if(!s.constructed)return;
   for(const p of s.p){
     const board=crew(p);
     if(!board.some(u=>u.tAura||is(u,'CORE_NEW1_027')||is(u,'CS2_122')||card(u.id).tModules?.includes(95)))continue;
     for(const v of board){
       let a=0,h=0;
       for(const u of board)if(u!==v&&!u.silenced){
         if(belongs(v,'海盗')&&is(u,'CORE_NEW1_027')){a++;h++}
         if(is(u,'CS2_122')||card(u.id).tModules?.includes(95))a++;
       }
       const dh=h-(v.tAura?.h||0);
       v.atk=Math.max(0,v.atk+a-(v.tAura?.a||0));v.hp+=Math.min(0,v.maxHp+dh-v.hp)+Math.max(0,dh);v.maxHp+=dh;
       if(a||h)v.tAura={a,h};else delete v.tAura;
     }
   }
 });
}
