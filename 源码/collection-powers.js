// All state lives on the two players or on the cards. This registry also runs
// in the opponent worker, where DOM lookups and per-page maps are unavailable.
function installCollectionPowers(){
 const C=byCode,id=k=>C(k)?.id,code=i=>card(i)?.code;
 const many=(s,p,k,n=1)=>{for(let i=0;i<n&&openSlots(p);i++)summon(s,p,typeof k==='string'?id(k):k)};
 const shuffleIn=(s,p,k,n=1)=>{p.deck.push(...Array(n).fill(id(k)));shuffleDeck(s,p,n)};
 const sample=(s,a,n)=>shuffle(a.slice(),s).slice(0,n);
 const patch=(k,changes)=>{
   const c=C(k);
   if(!c)return;
   const old=effects[c.id]||{};
   reg(k,{...old,...changes,flags:{...old.flags,...changes.flags}});
 };
 const replace=(p,k)=>{p.powerOverride=id(k);p.used=false;delete p.cpLoan};
 const rotate=(s,p,keys)=>{p.powerOverride=id(pickOne(s,keys.filter(k=>k!==code(p.powerOverride))))};
 const active=(p,k)=>p.powerOverride?code(p.powerOverride)===k:!p.skillJob&&!p.imbued&&card(p.heroCard)?.heroSkill?.powerCode===k;
 function power(k,skill,target=null,passive=false){
   const c=C(k);if(!c)return;
   const heroSkill={powerCode:k,name:c.name,text:c.text,cost:c.cost,target,passive};
   patch(k,{flags:{heroSkill},skill});
 }
 function hero(k,key,play){
   const skillCard=C(key),ability=effects[skillCard.id];
   patch(k,{play,skill:ability.skill,flags:{heroSkill:skillCard.heroSkill}});
 }
 const cached=new Map();
 function poolFor(s,group,filter){
   const key=(s.constructed||'竞技场')+group;
   if(!cached.has(key)){
     const pool=s.constructed?constructedPool(s.constructed):cards;
     cached.set(key,pool.filter(c=>c.playable&&!c.generatedOnly&&filter(c)));
   }
   return cached.get(key);
 }
 const jobCards=(s,job,type)=>poolFor(s,job+type,c=>c.type===type&&c.jobs.includes(job));
 const dmg=n=>(s,p,q,t)=>damage(s,t,n,p);
 const all=(p,q)=>[...crew(p),...crew(q)];
 const spell=c=>c.type==='spell'&&!c.quest;
 const choose=(s,p,options,tag,title,extra={})=>discover(s,p,options,{cpChoice:tag,title,mode:'buff',...extra});
 const companions=(s,p)=>many(s,p,pickOne(s,[2979,2980,2981]));
 const evolve=(s,t,n)=>{
   if(!t||!alive(t))return;
   const fee=card(t.id).cost+n;
   transform(s,t,pickOne(s,poolFor(s,'evolve'+fee,c=>c.hp&&c.cost===fee)));
 };

 // A reload is a new power, even when the hero portrait remains unchanged.
 const boom=['BOT_238p1','BOT_238p2','BOT_238p3','BOT_238p4','BOT_238p6'];
 power(boom[0],dmg(3),'any');
 power(boom[1],(s,p)=>armor(s,p,7));
 power(boom[2],(s,p,q)=>enemies(q).forEach(t=>damage(s,t,1,p)));
 power(boom[3],(s,p)=>discover(s,p,poolFor(s,'mech',c=>c.hp&&hasType(c,'机械'))));
 power(boom[4],(s,p)=>many(s,p,2715,3),'space');
 power('BOT_238p',null,null,true);
 hero('BOT_238','BOT_238p',(s,p)=>{
   p.cpRush=true;rotate(s,p,boom);
   crew(p).filter(t=>belongs(t,'机械')).forEach(t=>{t.rush=true;if(!t.attacks)t.ready=true});
 });

 const elements=['AV_258pt','AV_258p2','AV_258pt3','AV_258pt4'];
 const summons=['AV_258t','AV_258t2','AV_258t3','AV_258t4'];
 const invoke=[
   (s,p)=>many(s,p,'AV_258t6',2),
   (s,p)=>[p,...crew(p)].forEach(t=>heal(s,t,6)),
   (s,p,q)=>damage(s,q,6,p),
   (s,p,q)=>crew(q).forEach(t=>damage(s,t,2,p))
 ];
 elements.forEach((k,i)=>power(k,invoke[i],i===0?'space':null));
 power('AV_258p',null,null,true);
 hero('AV_258','AV_258p',(s,p)=>{
   rotate(s,p,elements);
   choose(s,p,summons.map(id),'element','选择第一种元素之力',{four:true});
 });
 power('AV_207p',(s,p,q,t)=>heal(s,t,5),'any');
 power('AV_207p2',dmg(5),'any');
 hero('AV_207','AV_207p',(s,p,q)=>{
   // Snapshot deaths before playing any effects so newly killed minions
   // cannot prolong their own replay.
   for(const n of p.deaths.slice()){
     if(!effects[n]?.death)continue;
     const c=card(n);
     rattle(s,p,q,{id:n,uid:s.next++,side:p.side,atk:c.atk,hp:0,maxHp:c.hp,dead:true},true);
   }
 });

 power('AV_316hp',(s,p)=>{shuffleIn(s,p,'AV_316t4');draw(s,p)});
 patch('AV_316t4',{castOnDraw:(s,p)=>many(s,p,'AV_316t')});
 hero('AV_316','AV_316hp',(s,p,q)=>{
   all(p,q).forEach(t=>damage(s,t,3));
   shuffleIn(s,p,'AV_316t4',3);draw(s,p,3);
 });
 power('AV_206p',(s,p)=>{
   const i=pickOne(s,p.hand.map((v,i)=>card(v).hp?i:null).filter(i=>i!=null));
   if(i!=null)modifyHand(s,p,i,{atk:4,hp:4});
 });
 hero('AV_206','AV_206p',(s,p,q)=>{
   enemies(q).forEach(t=>damage(s,t,2));equipWeapon(s,p,C('AV_146'));
 });
 power('AV_202p',(s,p,q,t)=>{
   if(damage(s,t,2,p)===2&&t?.uid>=2&&t.hp===0)armor(s,p,4);
 },'any');
 hero('AV_202','AV_202p',(s,p)=>equipWeapon(s,p,C('AV_202t2')));
 power('AV_203p',(s,p)=>{p.cpScabbs=s.turn});
 hero('AV_203','AV_203p',(s,p,q)=>{
   for(const u of all(p,q)){
     const owner=s.p[u.side];
     owner.board.splice(owner.board.indexOf(u),1);give(s,owner,u.id,true,u.uid);
   }
   many(s,p,'AV_203t',2);
 });
 hooks.cost.push((s,p,c,n)=>p.cpScabbs===s.turn?n-2:n);
 hooks.weaponAttack.push((s,p,q,w,t)=>{
   if(is(w,'AV_146'))return false;
   if(t.uid<2)return;
   if(is(w,'AV_202t2')&&alive(t))strike(s,t,q);
   if(is(w,'ICC_834w')){
     const i=q.board.indexOf(t);
     if(i>=0)for(const v of [q.board[i-1],q.board[i+1]])if(alive(v))damage(s,v,p.atk,p);
   }
 });

 const traps=['AV_113t1','AV_113t2','AV_113t3','AV_113t7','AV_113t8','AV_113t9'].map(C);
 for(const k of ['AV_113t2','AV_113t8','AV_113t9'])patch(k,{can:(s,p)=>canSet(p,C(k)),play:(s,p)=>setSecret(s,p,C(k))});
 const improved=(s,p,n)=>choose(s,p,traps.filter(c=>canSet(p,c)),'trap','发现并施放强化的奥秘',{remaining:n});
 power('AV_113p',companions,'space');
 hero('AV_113','AV_113p',(s,p)=>improved(s,p,2));
 hooks.beforeAttack.push((s,p,q,u,t)=>{
   if(!q.secrets?.length)return;
   if(u.uid>=2&&alive(u)&&reveal(s,q,'AV_113t2')){
     p.board.splice(p.board.indexOf(u),1);u.dead=true;
     give(s,p,modifyCard(u.id,{cost:4}));return;
   }
 });

 // Death Knights and their powers.
 power('ICC_481p',(s,p,q,t)=>evolve(s,t,1),'ally');
 hero('ICC_481','ICC_481p',(s,p)=>crew(p).forEach(t=>evolve(s,t,2)));
 power('ICC_830p',dmg(2),'any');
 hero('ICC_830','ICC_830p',(s,p,q)=>all(p,q).filter(t=>t.atk>=5).forEach(t=>destroy(s,t)));
 power('ICC_831p',(s,p,q,t)=>damage(s,t,3,{side:p.side,uid:p.uid,lifesteal:true}),'any');
 hero('ICC_831','ICC_831p',(s,p)=>{
   for(const n of sample(s,p.deaths.filter(n=>hasType(card(n),'恶魔')),openSlots(p)))summonFrom(s,p,'grave',n);
 });
 power('ICC_832p',(s,p)=>choose(s,p,['ICC_832pa','ICC_832pb'].map(id),'plague','抉择'));
 hero('ICC_832','ICC_832p',(s,p)=>choose(s,p,['ICC_832a','ICC_832b'].map(id),'plague','抉择'));
 power('ICC_833h',(s,p,q,t)=>{
   const dealt=damage(s,t,1,p);
   if(dealt&&t.uid>=2&&!alive(t))many(s,p,'ICC_833t');
 },'any');
 patch('ICC_833t',{flags:{freezeHit:true}});
 hero('ICC_833','ICC_833h',(s,p)=>{
   p.cpFrost=true;many(s,p,'ICC_833t');
   crew(p).filter(t=>belongs(t,'元素')).forEach(t=>t.lifesteal=true);
 });
 power('ICC_834h',(s,p,q)=>all(p,q).forEach(t=>damage(s,t,1,p)));
 hero('ICC_834','ICC_834h',(s,p)=>equipWeapon(s,p,C('ICC_834w')));
 const riders=['ICC_829t2','ICC_829t3','ICC_829t4','ICC_829t5'];
 power('ICC_829p',(s,p,q)=>{
   const missing=()=>riders.filter(k=>!crew(p).some(u=>is(u,k)));
   const k=pickOne(s,missing());
   if(k)many(s,p,k);
   if(!missing().length)q.hp=0;
 },'space');
 hero('ICC_829','ICC_829p',(s,p)=>equipWeapon(s,p,C('ICC_829t')));
 power('ICC_828p',(s,p)=>{
   const options=assemblyBodies.filter(c=>c.cost<=5&&hasType(c,'野兽')&&!c.payloadKind&&c.text&&!zombieExtras.includes(c));
   choose(s,p,options,'zombie','选择僵尸兽的基础形态');
 });
 hero('ICC_828','ICC_828p',(s,p,q)=>crew(q).forEach(t=>damage(s,t,2)));
 function reflection(s,p){
   if(give(s,p,modifyCard(id('ICC_827t'),{temporary:true})))followCard(s,p,p.hand.length-1,{cpMirror:true});
 }
 power('ICC_827p',null,null,true);
 hero('ICC_827','ICC_827p',(s,p)=>{p.stealth=p.temporaryStealth=true;reflection(s,p)});
 power('GIL_504h',null,null,true);
 hero('GIL_504','GIL_504h',(s,p,q)=>all(p,q).forEach(t=>damage(s,t,3)));
 power('YOD_009h',null,null,true);
 hero('YOD_009','YOD_009h',(s,p,q)=>{
   // Disappear is not death: no corpses, reborns, deathrattles or graveyard.
   for(const owner of [p,q])owner.board=owner.board.filter(u=>u.location||u.building);
 });
 power('TRL_065h',dmg(2),'any');
 hero('TRL_065','TRL_065h',(s,p)=>{
   if(p.cpReplaying)return;
   p.cpReplaying=true;
   try{
     for(const n of shuffle(p.history.filter(n=>card(n)?.type==='spell'),s))playFree(s,p,n);
   }finally{delete p.cpReplaying}
 });
 power('WON_092p',(s,p)=>{bubble(s,p);tempAttack(s,p,2);p.windfury=true;p.cpWind=true;p.ready=p.attacks<2});
 hero('WON_092h','WON_092p',(s,p)=>{
   for(const flag of ['haste','shield','guard','windfury'])drawWhere(s,p,c=>c.hp&&c[flag]);
 });

 // Galakrond's five forms use one invocation counter but distinct powers.
 const dragons={DRG_600:'DRG_238p3',DRG_610:'DRG_238p2',DRG_620:'DRG_238p4',DRG_650:'DRG_238p',DRG_660:'DRG_238p5'};
 power('DRG_238p',(s,p)=>tempAttack(s,p,3));
 power('DRG_238p2',(s,p)=>give(s,p,pickOne(s,[2773,2774,2775,2776,2777,2778,2779])));
 power('DRG_238p3',(s,p)=>many(s,p,'DRG_238t12t2',2),'space');
 power('DRG_238p4',(s,p)=>many(s,p,'DRG_238t14t3'),'space');
 power('DRG_238p5',(s,p)=>give(s,p,pickOne(s,jobCards(s,'牧师','unit'))));
 for(const [root,key] of Object.entries(dragons))for(const level of [1,2,3]){
   hero(root+(level===1?'':'t'+level),key,(s,p,q)=>{
     const n=2**(level-1);
     p.cpDragon=root;
     if(root==='DRG_610')draw(s,p,n,{setCost:0});
     if(root==='DRG_620')many(s,p,'DRG_620t'+(level+3),2);
     if(root==='DRG_650')for(let i=0;i<n;i++)drawWhere(s,p,c=>c.hp,{atk:4,hp:4});
     if(root==='DRG_660')sample(s,crew(q),n).forEach(t=>destroy(s,t));
     if(root==='DRG_600'){
       const demons=poolFor(s,'demons',c=>c.hp&&hasType(c,'恶魔'));
       for(let i=0;i<n;i++)summon(s,p,pickOne(s,demons));
     }
     if(level===3)equipWeapon(s,p,C('DRG_238ht'));
   });
 }
 function invokeDragon(s,p,q,n){
   const root=p.cpDragon||(p.startingCards||[]).map(code).find(k=>dragons[k]);
   if(!root)return;
   p.cpDragon=root;
   for(let i=0;i<n;i++){
     effects[id(dragons[root])].skill(s,p,q);
     p.cpInvoked=(p.cpInvoked||0)+1;
     const level=p.cpInvoked===2?2:p.cpInvoked===4?3:0;
     if(!level)continue;
     const from=root+(level===3?'t2':'');
     for(const pile of [p.deck,p.hand])for(let j=0;j<pile.length;j++)if(code(pile[j])===from){
       const old=card(pile[j]),next=id(root+'t'+level);
       pile[j]=modifyCard(next,{cost:old.costDelta,setCost:old.costSet?old.cost:undefined,opponentCopy:old.opponentCopy});
     }
   }
 }

 const invokers={
   DRG_021:{},DRG_050:{},DRG_218:{},DRG_242:{},DRG_303:{},
   DRG_030:{target:'unit',before:(s,p,q,t)=>buff(s,t,1,0)},
   DRG_202:{after:(s,p,q,t,u)=>buff(s,u,crew(p).filter(v=>v!==u).length,0)},
   DRG_246:{target:'unit',before:(s,p,q,t)=>destroy(s,t)},
   DRG_247:{target:(s,p,q)=>[p,q,...all(p,q)].filter(t=>t.hp===t.maxHp),before:(s,p,q,t)=>damage(s,t,sd(p,3))},
   DRG_248:{target:'foe',before:(s,p,q,t)=>freeze(s,t)},
   DRG_249:{after:(s,p,q)=>all(p,q).forEach(t=>damage(s,t,sd(p,1)))},
   DRG_250:{after:(s,p)=>crew(p).forEach(u=>buff(s,u,1,0))}
 };
 for(const [k,rule] of Object.entries(invokers))patch(k,{target:rule.target,play(s,p,q,t,combo,u){
   rule.before?.(s,p,q,t,u);
   invokeDragon(s,p,q,k==='DRG_218'?2:1);
   rule.after?.(s,p,q,t,u);
 }});
 patch('DRG_099',{play(s,p,q,t,combo,u){
   if(/^DRG_6[01256]0/.test(code(p.heroCard)))choose(s,p,[1,2,3,4].map(n=>id('DRG_099t'+n)),'disaster','释放一场灾难',{four:true,actor:u?.uid});
   else drawWhere(s,p,c=>/^DRG_6[01256]0/.test(c.code)&&c.type==='hero');
 }});

 // Temporary transformations remember the exact prior power (including a
 // rotating bullet), not merely the hero's original class.
 const classes=['战士','萨满祭司','潜行者','圣骑士','猎人','德鲁伊','术士','法师','牧师','恶魔猎手','死亡骑士'];
 const basic=classes.map((_,i)=>'HERO_'+String(i+1).padStart(2,'0')+'bp');
 const upgrade=p=>{const k=basic[classes.indexOf(p.skillJob||p.job)];if(k&&!p.powerOverride&&!p.imbued&&(!p.heroCard||p.skillJob))replace(p,k+'2')};
 const gift=(p,k,cost)=>{
   const prev=p.cpLoan?.previous||(!p.cpLoan&&p.powerOverride)||null;
   replace(p,k);p.cpLoan={previous:prev,key:k,remaining:2,cost};
 };
 for(const level of [1,2]){
   const improved=level===2,base=i=>basic[i]+(improved?'2':'');
   power(base(0),(s,p)=>armor(s,p,level*2));
   power(base(1),(s,p)=>{
     if(improved)choose(s,p,[2051,2052,2053,2054],'totem','选择要召唤的图腾',{four:true});
     else many(s,p,pickOne(s,remainingTotems(p)));
   },'space');
   power(base(2),(s,p)=>equipWeapon(s,p,{name:improved?'浸毒匕首':'邪恶短刀',atk:level,durability:2}));
   power(base(3),(s,p)=>many(s,p,2200,level),'space');
   power(base(4),(s,p,q)=>damage(s,q,level+1,p));
   power(base(5),(s,p)=>{tempAttack(s,p,level);armor(s,p,level)});
   power(base(6),(s,p)=>{draw(s,p);if(!improved)damage(s,p,2,p)});
   power(base(7),dmg(level),'any');
   power(base(8),(s,p,q,t)=>heal(s,t,2*level),'any');
   power(base(9),(s,p)=>tempAttack(s,p,level));
   power(base(10),(s,p)=>many(s,p,improved?'HERO_11bp2t':2050),'space');
 }
 patch('HERO_11bp2t',{end:(s,p,q,u)=>destroy(s,u)});
 for(const k of ['AT_132','CORE_AT_132','CATA_615t'])patch(k,{play:(s,p)=>{
   upgrade(p);
   if(k==='CATA_615t')p.cpCheapBase=true;
 }});
 // Called by the normal opening sequence, before either side draws.
 prepareCollectionPowers=p=>{
   const opening=(p.constructed?.main||p.startingCards).map(card);
   const source=k=>opening.find(c=>matchesCode(c,k))?.code;
   if(source('SW_448')&&opening.every(c=>c.type!=='spell'||c.spellSchool==='SHADOW')){
     replace(p,'EX1_625t');startSignal(p,source('SW_448'))
   }
   if(source('GIL_826')&&opening.every(c=>c.cost%2===1)){
     const prior=p.powerOverride;upgrade(p);
     if(p.powerOverride!==prior)startSignal(p,source('GIL_826'))
   }
   if(source('GIL_692')&&opening.every(c=>c.cost%2===0)){
     p.cpCheapBase=true;startSignal(p,source('GIL_692'))
   }
 };
 patch('OG_118',{play(s,p){
   const job=pickOne(s,classes.filter(j=>j!=='术士'));
   p.skillJob=job;p.imbued=false;p.used=false;delete p.powerOverride;delete p.cpLoan;
   const pool=poolFor(s,'renounce'+job,c=>c.collectible&&c.jobs.includes(job));
   if(!pool.length)return;
   for(const zone of [p.hand,p.deck])zone.forEach((n,i)=>{
     if(card(n).jobs.includes('术士'))zone[i]=modifyCard(pickOne(s,pool),{cost:-1,generated:true});
   });
 }});
 patch('BAR_323',{play:(s,p)=>choose(s,p,basic.filter((k,i)=>classes[i]!==p.job).map(id),'study','发现一个英雄技能')});
 patch('ULD_500',{play:(s,p)=>{
   if(singletonLibrary(p))choose(s,p,basic.map(k=>id(k+'2')),'upgrade','发现一个升级过的英雄技能');
 }});
 power('EX1_625t2',dmg(3),'any');
 for(const k of ['EX1_625','CORE_EX1_625','VAN_EX1_625'])patch(k,{play:(s,p)=>
   replace(p,k==='VAN_EX1_625'&&active(p,'EX1_625t')?'EX1_625t2':'EX1_625t')});
 for(const k of ['BT_429p','BT_429p2','TOY_400t6p','TOY_400t6p2'])power(k,dmg(5),'any');
 for(const k of ['BT_429','CORE_BT_429','TOY_400t6'])patch(k,{play:(s,p)=>gift(p,k==='TOY_400t6'?'TOY_400t6p':'BT_429p')});
 power('UNG_917t1',(s,p,q,t)=>{if(belongs(t,'野兽'))buff(s,t,3,3)},'ally');
 patch('UNG_917',{play:(s,p)=>replace(p,'UNG_917t1')});
 power('TTN_717t',(s,p,q)=>{
   const top=card(q.deck.at(-1));if(!top)return;
   choose(s,p,['TTN_717t2','TTN_717t3'].map(id),'fate','对方牌库顶 · '+top.name,{top:top.id});
 });
 patch('TTN_717',{play:(s,p)=>replace(p,'TTN_717t')});
 power('BRM_027p',(s,p,q)=>damage(s,pickOne(s,enemies(q)),8,p));
 hero('BRM_027h','BRM_027p');
 patch('BRM_027',{death:(s,p)=>{
   p.heroCard=id('BRM_027h');p.hp=p.maxHp=8;p.armor=0;
   delete p.powerOverride;delete p.skillJob;delete p.cpLoan;p.imbued=false;p.used=false;
 }});
 power('TLC_513hp',effects[2314].skill);
 hero('TLC_513t','TLC_513hp',effects[2314].play);
 power('TOY_829hp',(s,p,q,t)=>{damage(s,t,3,p);discover(s,p,poolFor(s,'undead',c=>c.hp&&hasType(c,'亡灵')))},'any');
 hero('TOY_829t2','TOY_829hp',effects[id('TOY_829')].play);

 // A temporary power must come back with its original level of Imbue.
 function imbueTime(s,p,n){
   if(!['潜行者','死亡骑士'].includes(p.job)){
     for(let i=0;i<n;i++)imbue(s,p);
     return;
   }
   const key=p.job==='潜行者'?'END_000p':'END_003p';
   if(!active(p,key))replace(p,key);
   p.cpImbue=(p.cpImbue||0)+n;
   log(s,'imbue',p.side,label(p)+'灌注了「'+C(key).name+'」',{target:p.uid,value:p.cpImbue});
 }
 power('END_000p',(s,p)=>{
   const cards=poolFor(s,'bronze',c=>c.hp&&c.collectible&&!c.jobs.includes('中立')&&!c.jobs.includes('潜行者'));
   give(s,p,modifyCard(pickOne(s,cards),{cost:-(p.cpImbue||1)}));
 });
 power('END_003p',null,null,true);
 patch('END_000',{target:'any',play(s,p,q,t){damage(s,t,sd(p,2));imbueTime(s,p,1)}});
 patch('END_001',{play:(s,p)=>imbueTime(s,p,1)});
 patch('END_003',{play(s,p){drawWhere(s,p,c=>hasType(c,'亡灵'));imbueTime(s,p,2)}});
 // Quests retain the identifier of their own printed card, including when
 // cloned to the opponent worker or reloaded while a choice is open.
 const quests={
   ULD_131:[4,'ULD_131p'],ULD_140:[20,'ULD_140p'],ULD_155:[20,'ULD_155p'],ULD_326:[4,'ULD_326p'],
   ULD_431:[5,'ULD_431p'],ULD_433:[10,'ULD_433p'],ULD_711:[5,'ULD_711p3'],ULD_724:[15,'ULD_724p'],
   UNG_028:[8,2323],UNG_067:[4,2324],UNG_116:[4,2325],UNG_829:[6,2326],UNG_920:[7,2327],
   UNG_934:[7,2333],UNG_940:[6,2330],UNG_942:[8,2328],UNG_954:[5,2329]
 };
 for(const [k,[goal]] of Object.entries(quests))patch(k,{play:(s,p)=>{
   if(p.quest||questSlots(p)>=5)return;
   p.quest={id:id(k),code:k,name:C(k).name,n:0,goal,label:'0/'+goal,detail:C(k).text,counts:{}};
   log(s,'quest',p.side,label(p)+'开启「'+C(k).name+'」',{id:id(k),value:0});
 }});
 function advance(s,p,k,n=1){
   const r=p?.quest;
   if(!r||r.code!==k||!quests[k]||n<=0)return;
   r.n=Math.min(r.goal,r.n+n);r.label=r.n+'/'+r.goal;
   log(s,'quest',p.side,r.name+' '+r.label,{id:r.id,value:r.n});
   if(r.n<r.goal)return;
   p.quest=null;
   const award=quests[k][1];
   if(typeof award==='string')replace(p,award);else give(s,p,award);
 }
 collectionHealQuest=(s,p,n)=>advance(s,p,'ULD_724',n);
 power('ULD_131p',null,null,true);
 power('ULD_140p',(s,p)=>draw(s,p,1,{setCost:0}));
 power('ULD_155p',(s,p)=>crew(p).forEach(t=>buff(s,t,2,0)));
 power('ULD_326p',(s,p)=>{const w=equipWeapon(s,p,C('ULD_326t'));if(w)w.xShield=true});
 power('ULD_431p',(s,p,q,t)=>{if(t)many(s,p,modifyCard(t.id,{setAtk:2,setHp:2}))},'ally');
 power('ULD_433p',(s,p)=>give(s,p,modifyCard(pickOne(s,jobCards(s,'法师','spell')),{cost:-2})));
 power('ULD_711p3',(s,p)=>many(s,p,'ULD_711t'),'space');
 power('ULD_724p',(s,p,q,t)=>{heal(s,t,3,p);if(t?.uid>=2)buff(s,t,3,3)},'any');
 power('UNG_934t2',effects[2333].skill);
 patch('UNG_934t1',{play:(s,p)=>replace(p,'UNG_934t2')});
 power('AT_050t',dmg(2),'any');
 patch('AT_050',{death:(s,p)=>replace(p,'AT_050t')});
 for(const k of ['GIL_692','GIL_826','SW_448'])if(!C(k)?.playable)patch(k,{});
 hooks.draw.push((s,p)=>advance(s,p,'ULD_140'));
 hooks.discard.push((s,p)=>advance(s,p,'UNG_829'));
 hooks.gain.push((s,p,q,c)=>{
   if(p.quest?.code==='ULD_326'&&!c.jobs.includes('中立')&&!c.jobs.includes(p.job))advance(s,p,'ULD_326');
 });
 hooks.attack.push((s,p,q,u)=>{
   if(u!==p)return;
   if(active(p,'ULD_711p3'))p.used=false;
   advance(s,p,'ULD_711');
 });
 hooks.summon.push((s,p,q,u)=>{
   switch(p.quest?.code){
     case 'ULD_155':advance(s,p,'ULD_155');break;
     case 'UNG_116':if(u.atk>=5)advance(s,p,'UNG_116');break;
     case 'UNG_940':if(hasRattle(u))advance(s,p,'UNG_940');break;
     case 'UNG_942':if(belongs(u,'鱼人'))advance(s,p,'UNG_942');break;
   }
 });
 hooks.end.push((s,p)=>{if(p.mana>0)advance(s,p,'ULD_131')});
 hooks.play.push((s,p,q,c,u,price,t,i,marks,casts)=>{
   const r=p.quest;if(!r||r.code===c.code)return;
   switch(r.code){
     case 'ULD_431':if(c.hp&&c.reborn&&i!==-1)advance(s,p,r.code);break;
     case 'ULD_433':if(c.type==='spell')advance(s,p,r.code,casts||1);break;
     case 'UNG_028':if(c.type==='spell'&&!isStarting(p,c))advance(s,p,r.code,casts||1);break;
     case 'UNG_067':if(c.hp&&i!==-1){
       r.counts[c.name]=(r.counts[c.name]||0)+1;
       advance(s,p,r.code,r.counts[c.name]-r.n);
     }break;
     case 'UNG_920':if(c.hp&&price===1&&i!==-1)advance(s,p,r.code);break;
     case 'UNG_934':if(c.hp&&c.guard&&i!==-1)advance(s,p,r.code);break;
     case 'UNG_954':if(c.type==='spell'&&t?.uid>=2&&t.side===p.side)advance(s,p,r.code,casts||1);break;
   }
 });

 hooks.choose.unshift((s,p,ch,c)=>{
   const q=s.p[1-p.side];
   switch(ch.cpChoice){
     case 'disaster':
       if(c.code==='DRG_099t1'){damage(s,q,5);heal(s,p,5,p)}
       if(c.code==='DRG_099t2')many(s,p,'DRG_099t2t');
       if(c.code==='DRG_099t3')crew(p).filter(u=>u.uid!==ch.actor).forEach(u=>buff(s,u,2,2));
       if(c.code==='DRG_099t4')all(p,q).filter(u=>u.uid!==ch.actor).forEach(u=>damage(s,u,5));
       break;
     case 'element':{
       const i=summons.indexOf(c.code);
       if(i>=0)invoke[i](s,p,q);
       if(!ch.second)choose(s,p,summons.filter(k=>k!==c.code).map(id),'element','选择第二种元素之力',{second:true});
       break;
     }
     case 'trap':setSecret(s,p,c);if(ch.remaining>1)improved(s,p,ch.remaining-1);break;
     case 'plague':
       if(c.code==='ICC_832a')many(s,p,'ICC_832t4',2);
       if(c.code==='ICC_832b')many(s,p,'ICC_832t3',2);
       if(c.code==='ICC_832pa')armor(s,p,3);
       if(c.code==='ICC_832pb')tempAttack(s,p,3);
       break;
     case 'zombie':{
       const parts=shuffle(zombieExtras.filter(extra=>extra.id!==c.id),s);
       const cards=parts.map(extra=>makeAssembly(c,extra,'zombie',{}));
       discover(s,p,cards,{castPick:'zombieBody',first:c.id,zombieParts:parts.map(x=>x.id),cpRexxar:true,four:true,title:'拼合僵尸兽'});
       break;
     }
     case 'study':gift(p,c.code,0);break;
     case 'upgrade':replace(p,c.code);break;
     case 'totem':many(s,p,c.id);break;
     case 'fate':if(c.code==='TTN_717t3'&&q.deck.at(-1)===ch.top){q.deck.unshift(q.deck.pop());deckArrival(s,q,1,'bottom',p.side?'hidden':'effect')}break;
     default:return false;
   }
   return true;
 });
 hooks.skill.push((s,p)=>{
   const temp=p.cpLoan;
   if(!temp||p.usingBlood||temp.key!==code(p.powerOverride))return;
   if(!--temp.remaining){
     p.powerOverride=temp.previous;delete p.cpLoan;
   }else if(['BT_429p','TOY_400t6p'].includes(temp.key)){
     temp.key+='2';p.powerOverride=id(temp.key);
   }
 });
 hooks.start.push((s,p,q)=>{
   const current=code(p.powerOverride);
   if(boom.includes(current))rotate(s,p,boom);
   if(elements.includes(current))rotate(s,p,elements);
   if(active(p,'AV_207p'))p.powerOverride=id('AV_207p2');
   else if(active(p,'AV_207p2'))p.powerOverride=id('AV_207p');
   if(active(p,'YOD_009h')){
     const possible=sample(s,poolFor(s,'reno',spell),8);
     for(const card of possible)if(playFree(s,p,card))break;
   }
   if(active(p,'ICC_827p'))reflection(s,p);
   if(p.secrets?.includes(id('AV_113t8'))&&crew(p).length>=2){
     p.secrets=p.secrets.filter(n=>n!==id('AV_113t8'));
     p.revealed=[...(p.revealed||[]),id('AV_113t8')];
     log(s,'reveal',p.side,'强化打开兽笼',{id:id('AV_113t8')});
     companions(s,p);companions(s,p);
   }
 });
 hooks.end.push((s,p)=>{
   if(p.cpWind){delete p.cpWind;p.windfury=false}
   delete p.cpScabbs;
 });
 hooks.summon.push((s,p,q,u)=>{
   if(p.cpRush&&belongs(u,'机械'))u.rush=u.ready=true;
   if(p.cpFrost&&belongs(u,'元素'))u.lifesteal=true;
 });
 hooks.play.push((s,p,q,c,u)=>{
   if(p.cpScabbs===s.turn)delete p.cpScabbs;
   if(c.type==='hero')delete p.cpLoan;
   if(active(p,'END_003p')&&p.cpUndead!==s.turn&&c.hp&&hasType(c,'亡灵')){
     p.cpUndead=s.turn;
     if(u)buff(s,u,p.cpImbue||1,0);
   }
   if(active(p,'ICC_830p'))p.used=false;
   if(c.hp&&active(p,'GIL_504h'))give(s,p,pickOne(s,jobCards(s,'萨满祭司','spell')));
   if(active(p,'ICC_827p')&&c.type!=='hero'){
     for(const flag of p.follow||[])if(flag.kind.cpMirror&&sameCard(flag.id,p.hand[flag.slot])){
       flag.id=p.hand[flag.slot]=modifyCard(c,{temporary:true});
     }
   }
 });
}
let prepareCollectionPowers,collectionHealQuest;
