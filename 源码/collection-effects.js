// Expand the supplied card catalogue once at boot. No card text parsing runs
// in the search loop, and no closures are stored in matches, choices or saves.
// Hand-written effects take precedence. For unrecognised clauses, do not
// invent a target or silently turn a conditional effect into a free one.
function installCollectionEffects(){
 const eligible=c=>(c.constructedOnly||c.priorOnly)&&!c.playable&&c.type!=='hero'&&c.type!=='power';
 const imported=c=>c.adventureOnly||c.extended||c.priorOnly||['BT_011','BT_024'].includes(c.code);
 const missing=library.filter(eligible).concat(Object.values(codes).filter(c=>c.adventureOnly&&eligible(c)));
 const canonical=k=>k.replace(/^(?:CORE_|LEG_|VAN_)/,'').replace(/_20\d\d$/,'');
 const mark=(c,ef,rule)=>{reg(c.code,ef);c.collectionRule=rule};
 const shared=new Map(),nameKey=c=>c.type+'|'+c.name+'|'+c.text;
 const names=new Map();
 for(const c of library){
   if(c.playable&&c.text)shared.set(nameKey(c),c);
   if(!names.has(c.name)||!c.collectible)names.set(c.name,c);
 }
 function reuse(c,base){
   if(!base?.playable||base.type!==c.type||base.name!==c.name||!effects[base.id])return false;
   // Both card identity and the specific printed art survive a reprint.
   c.sourceId=base.sourceId||base.id;
   mark(c,effects[base.id],'shared');
   return true;
 }
 for(const c of missing)if(c.text){
   const k=canonical(c.code);
   for(const source of [byCode(k),byCode('CORE_'+k),byCode('LEG_'+k),shared.get(nameKey(c))])
     if(reuse(c,source))break;
 }
 const num=x=>Number(x)||({一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9,十:10})[x]||0;
 const units=(p,q)=>[...crew(p),...crew(q)];
 const foes=q=>[q,...crew(q)];
 const amount=(p,c,n)=>c.type==='spell'?sd(p,n):n;
 const repeat=(n,f)=>{for(let i=0;i<n;i++)f(i)};
 const links=c=>(c.links||[]).map(byCode).filter(Boolean);
 const chooseRandom=(s,list,n)=>shuffle(list.slice(),s).slice(0,n);
 const heroClasses=['法师','德鲁伊','萨满祭司','猎人','牧师','潜行者','战士','术士','圣骑士','恶魔猎手','死亡骑士'];
 const schools={火焰:'FIRE',冰霜:'FROST',暗影:'SHADOW',奥术:'ARCANE',邪能:'FEL',自然:'NATURE',神圣:'HOLY'};
 const keyword=new Map(Object.entries(words).map(([k,w])=>[w,k]));
 const vanilla=/^(?:(?:可交易|预备|磁力|法术伤害\+\d+|潜行|复生|剧毒|风怒|嘲讽|冲锋|突袭|圣盾|吸血|扰魔|回响|微型|微缩|星舰组件)[，。、 ]*)+/;
 const allPool=(p,filter)=>constructedPool(p.constructed?.mode||'狂野').filter(c=>c.collectible&&!c.generatedOnly&&filter(c));
 const standardTarget={'一个随从':'unit','一个友方随从':'ally','一个敌方随从':'enemy','一个角色':'any','一个敌方角色':'foe','一个友方角色':'friendly','一个敌人':'foe'};
 const fixed=(fn,target=null)=>({fn,target});
 const onTarget=(target,fn)=>fixed((s,p,q,t,u)=>{if(alive(t))fn(s,p,q,t,u)},target);
 const board=(scope,p,q,u)=>({
   '所有敌人':()=>foes(q),'所有敌方角色':()=>foes(q),'所有敌方随从':()=>crew(q),
   '敌方英雄':()=>[q],'你的英雄':()=>[p],'你的所有随从':()=>crew(p),'所有友方随从':()=>crew(p),
   '你的所有其他随从':()=>crew(p).filter(v=>v!==u),'所有其他友方随从':()=>crew(p).filter(v=>v!==u),
   '你的其他随从':()=>crew(p).filter(v=>v!==u),'所有友方角色':()=>foes(p),'你的所有角色':()=>foes(p),
   '所有其他随从':()=>units(p,q).filter(v=>v!==u),'所有随从':()=>units(p,q),
   '所有角色':()=>[p,q,...units(p,q)],'所有其他角色':()=>[p,q,...units(p,q)].filter(v=>v!==u),
   '双方英雄':()=>[p,q],'本随从':()=>u?[u]:[]
 })[scope]?.();
 const groups=new Set(['所有敌人','所有敌方角色','所有敌方随从','敌方英雄','你的英雄','你的所有随从',
   '所有友方随从','你的所有其他随从','所有其他友方随从','你的其他随从','所有友方角色','你的所有角色',
   '所有其他随从','所有随从','所有角色','所有其他角色','双方英雄','本随从']);
 function applyTo(scope,fn,spell=false){
   scope=scope.replace(/^每个英雄$/,'双方英雄').replace(/^自身$/,'本随从').replace(/^你所有的/,'你的所有');
   const target=standardTarget[scope];
   if(target)return onTarget(target,fn);
   if(groups.has(scope))return fixed((s,p,q,t,u)=>{
     for(const v of board(scope,p,q,u))if(alive(v))fn(s,p,q,v,u);
   },spell&&scope==='所有敌方随从'?'enemies':null);
   const random=scope.match(/^随机(?:(?:一个|一名)|([两二三四五六七八九十\d])个)(敌方随从|其他友方随从|随从|敌人|友方随从|敌方角色|友方角色)$/);
   if(random)return fixed((s,p,q,t,u)=>{
     const list=board('所有'+random[2],p,q,u);
     for(const v of chooseRandom(s,list,num(random[1])||1))fn(s,p,q,v,u);
   });
   const shape=scope.match(/^(?:一[个条只名头]|所有|你(?:的所有|的|所有的)?)(友方|敌方)?(非)?(?:具有)?(其他|受伤的?|未受伤的?|传说|嘲讽|圣盾|亡语|野兽|鱼人|元素|图腾|海盗|机械|龙|恶魔|亡灵|纳迦|野猪人|德莱尼)(?:的)?(?:随从)?$/);
   if(!shape)return;
   const kind=shape[3],filter=qualifier(kind);
   const candidates=(p,q,u)=>{
     const base=scope.startsWith('你')||shape[1]==='友方'?crew(p):shape[1]==='敌方'?crew(q):units(p,q);
     return base.filter(v=>{
       const ok=kind==='其他'?v!==u:kind==='嘲讽'?v.guard:kind==='圣盾'?v.shield:kind==='亡语'?hasRattle(v):
         kind.startsWith('受伤')?v.hp<v.maxHp:kind.startsWith('未受伤')?v.hp===v.maxHp:filter(card(v.id));
       return shape[2]?!ok:ok;
     });
   };
   return scope.startsWith('一')?onTarget((s,p,q)=>candidates(p,q),fn):
     fixed((s,p,q,t,u)=>candidates(p,q,u).forEach(v=>fn(s,p,q,v,u)));
 }
 function qualifier(label){
   const tribe=tribes.find(k=>label.includes(k));
   const job=heroClasses.find(k=>label.includes(k));
   const school=Object.keys(schools).find(k=>label.includes(k));
   const type=label.includes('随从')?'unit':label.includes('法术')?'spell':label.includes('武器')?'weapon':label.includes('地标')?'location':null;
   const n=label.match(/法力值消耗(大于或等于|小于或等于|为)[（(]?(\d+)/);
   const test=c=>!!c&&(!type||c.type===type)&&(!tribe||hasType(c,tribe))&&(!job||c.jobs.includes(job))&&
     (!school||c.spellSchool===schools[school])&&(!n||(n[1]==='为'?c.cost===+n[2]:n[1]==='大于或等于'?c.cost>=+n[2]:c.cost<=+n[2]))&&
     (!label.includes('传说')||c.rarity===3)&&(!label.includes('战吼')||battlecry(c))&&
     (!label.includes('亡语')||c.mechanics?.includes('DEATHRATTLE'))&&(!label.includes('奥秘')||c.secret)&&
     (!label.includes('嘲讽')||c.guard)&&(!label.includes('突袭')||c.rush)&&(!label.includes('圣盾')||c.shield);
   return test;
 }
 function change(s,v,word){
   const k=keyword.get(word);if(!k)return;
   if(k==='shield')bubble(s,v);
   else if(k==='guard')guard(s,v);
   else{
     v[k]=true;
     if((k==='haste'||k==='rush')&&v.fresh&&!v.attacks)v.ready=true;
   }
 }
 function body(c,description,kind='unit'){
   const direct=links(c).filter(t=>t.type===kind&&t.id!==c.id);
   if(!direct.length)for(const k of c.parents||[]){
     const owner=byCode(k);
     if(owner)direct.push(...links(owner).filter(t=>t.type===kind&&t.id!==c.id&&!t.collectible));
   }
   const stats=description.match(/(\d+)\/(\d+)/);
   const valid=t=>!stats||t.atk===+stats[1]&&(t.hp||t.durability)===+stats[2];
   const named=direct.find(t=>valid(t)&&description.includes(t.name));
   if(named)return named;
   const matches=direct.filter(valid);
   if(matches.length===1)return matches[0];
   const name=description.split('的').at(-1),other=names.get(name);
   if(other&&other.type===kind&&valid(other))return other;
   if(matches.length&&matches.every(t=>t.name===matches[0].name))return matches[0];
 }
 function insert(s,p,id,n,from){
   const count=Math.min(60-p.deck.length,n);if(count<=0)return;
   repeat(count,()=>p.deck.push(id));shuffleDeck(s,p,count,from);
 }
 function tokenRule(c,text){
   let m;
   if(text.startsWith('为你的对手召唤')){
     const plan=tokenRule(c,text.slice(5));
     if(plan)return fixed((s,p,q)=>plan.fn(s,q,p));
   }
   if(text==='召唤另一个'+c.name)return fixed((s,p)=>summon(s,p,c));
   if(text==='召唤一个本随从的复制'||text==='召唤本随从的两个复制')return fixed((s,p,q,t,u)=>{
     if(alive(u))repeat(text.includes('两个')?2:1,()=>summon(s,p,{...card(u.id),atk:u.atk,hp:u.maxHp}));
   });
   if((m=text.match(/^从你的(手牌|牌库)中(?:随机)?召唤([一两二三四五六七八九十\d]+)[个只条名头](.+)$/))){
     const filter=qualifier(m[3]);
     if(!/^(随从|野兽|恶魔|机械|鱼人|亡灵|图腾|龙|元素|海盗|嘲讽随从)$/.test(m[3]))return;
     return fixed((s,p)=>repeat(Math.min(openSlots(p),num(m[2])),()=>{
       const hand=m[1]==='手牌',pile=hand?p.hand:p.deck;
       const i=pickOne(s,pile.map((id,i)=>card(id).hp&&filter(card(id))?i:-1).filter(i=>i>=0));
       if(i!=null)summonFrom(s,p,hand?'hand':'deck',hand?takeFromHand(p,i):pile.splice(i,1)[0]);
     }));
   }
   if((m=text.match(/^将“(.+)”洗入你的牌库$/))){
     const prime=links(c).find(t=>t.name===m[1]);if(prime)return fixed((s,p)=>insert(s,p,prime.id,1));
   }
   if((m=text.match(/^召唤(?:一[个只条]|([二三两四五六七八九十\d]+)[个只条])(?:在)?(?:本局对战中)?死亡的友方(随从|野兽|恶魔|鱼人|机械|亡灵)$/))){
     const filter=qualifier(m[2]);
     return fixed((s,p)=>chooseRandom(s,p.deaths.filter(id=>filter(card(id))),num(m[1])||1).forEach(id=>summonFrom(s,p,'grave',id)));
   }
   if((m=text.match(/^召唤(?:([一二两三四五六七八九十\d]+)[个只条名枚头棵匹])?(.+)$/))){
     const n=num(m[1])||1,desc=m[2];
     if(/随机|如果|战吼|每有|每当|并对|并使|等同|复制|从你的|死亡|牌库|手牌|本随从/.test(desc))return;
     if(desc==='青玉魔像')return fixed((s,p)=>jade(s,p));
     const unit=body(c,desc);
     if(unit)return fixed((s,p)=>repeat(Math.min(n,openSlots(p)),()=>summon(s,p,unit)),c.type==='spell'?'space':null);
   }
   if((m=text.match(/^随机召唤([一二两三四五六七八九十\d]+)(?:个|只)(.+)$/))){
     const n=num(m[1]),filter=qualifier(m[2]);
     if(m[2]==='基础图腾')return fixed((s,p)=>summon(s,p,pickOne(s,[2051,2052,2053,2054])));
     return fixed((s,p)=>{const list=allPool(p,x=>x.hp&&filter(x));repeat(Math.min(n,openSlots(p)),()=>summon(s,p,pickOne(s,list)))});
   }
   if(text.startsWith('装备一把')){
     const weapon=body(c,text,'weapon');
     if(weapon)return fixed((s,p)=>equipWeapon(s,p,weapon));
   }
   if((m=text.match(/^将(?:一张|一只|一个|([两三四五六七八九十\d])张)?(.+?)(?:牌)?(?:置入|加入)你的手牌$/))){
     const n=num(m[1])||1,k=m[2];
     const token=links(c).find(t=>t.name===k||t.name+'牌'===k||k.endsWith('“'+t.name+'”')||k.endsWith('的'+t.name))||names.get(k);
     if(token)return fixed((s,p)=>repeat(n,()=>give(s,p,token)));
     if(k==='本随从的复制'||k==='本随从')return fixed((s,p)=>give(s,p,c));
   }
   if((m=text.match(/^将([一两三四五六七八九十\d]+)张(.+?)(?:牌)?洗入(你的|对手的?|你对手的)牌库$/))){
     const child=links(c).find(t=>t.name===m[2]);
     if(child)return fixed((s,p,q)=>insert(s,m[3]==='你的'?p:q,child.id,num(m[1])));
   }
   if(/^将本随从洗入你的牌库$/.test(text))return fixed((s,p)=>insert(s,p,c.id,1));
 }
 function jade(s,p){
   const n=p.commonJade=Math.min((p.commonJade||0)+1,30);
   const tiers=['01','04','07','20'],print=byCode('CFM_712_t'+tiers[n<4?0:n<7?1:n<20?2:3]);
   if(print)summon(s,p,modifyCard(print,{setCost:Math.min(n,10),setAtk:n,setHp:n}));
 }
 function cardsRule(c,text){
   let m;
   if((m=text.match(/^(?:从你的牌库中)?((?:你的)?对手|双方玩家|每个玩家|双方)?抽([一二两三四五六七八九十\d]+)张(.*?)(?:牌)?$/))){
     const n=num(m[2]),what=m[3],who=m[1];
     if(/[，。；。]|如果|将其|然后|每有|复制|在本/.test(what))return;
     const filter=qualifier(what);
     const run=(s,p)=>{if(!what)draw(s,p,n);else repeat(n,()=>drawWhere(s,p,filter))};
     return fixed((s,p,q)=>{if(!who||!who.endsWith('对手'))run(s,p);if(who)run(s,q)});
   }
   if((m=text.match(/^发现(?:一张|一个|一只)([^，。；]+?)(?:牌)?$/))){
     const what=m[1];
     if(/复制|本局|对手|该|来自|你的|未使用|不同|过去|死[亡去]|以外|随机|或/.test(what))return;
     const filter=qualifier(what);
     // "Another class" must bypass the own-class Discover filter, while
     // keeping neutral and dual-class cards playable by this hero out.
     if(/另一职业|其他职业/.test(what))return fixed((s,p)=>discover(s,p,generatedCards(p,v=>
       !v.jobs.includes(p.job)&&!v.jobs.includes('中立')&&filter(v))));
     return fixed((s,p)=>discover(s,p,pool(p,v=>v.collectible&&filter(v))));
   }
   if((m=text.match(/^(?:从你的牌库中发现|发现你牌库中的?)(?:一张|一个)([^，。；]+?)(?:牌)?$/))){
     const filter=qualifier(m[1]);
     return fixed((s,p)=>discover(s,p,p.deck.filter(i=>filter(card(i))),{commonDeck:true}));
   }
   if((m=text.match(/^(?:随机将|随机获取|获取)([一二两三四五六七八九十\d]+)(?:张|个|只)(?:随机)?([^，。；]+?)(?:牌)?(?:置入你的手牌)?$/))){
     const desc=m[2],n=num(m[1]);
     const token=links(c).find(t=>t.name===desc)||names.get(desc);
     if(token)return fixed((s,p)=>repeat(n,()=>give(s,p,token)));
     if(/复制|本局|对手|等[同于]|来自|不同|其余|死亡|以外|或|你的|选择|一半/.test(desc))return;
     if(!/随从|法术|武器|职业|奥秘|传说|地标|战吼|亡语/.test(desc)&&!tribes.some(t=>desc.includes(t))&&!heroClasses.includes(desc))return;
     const filter=qualifier(desc);
     return fixed((s,p)=>{
       const list=generatedCards(p,v=>filter(v)&&(!/另一职业|其他职业/.test(desc)||!v.jobs.includes(p.job)&&!v.jobs.includes('中立'))&&
         (!desc.includes('你职业')||v.jobs.includes(p.job)));
       repeat(n,()=>give(s,p,pickOne(s,list)));
     });
   }
   if((m=text.match(/^随机弃掉?([一二两三四五六七八九十\d]+)张牌$/)))return fixed((s,p)=>repeat(num(m[1]),()=>{
     if(p.hand.length)discardAt(s,p,Math.floor(rng(s)*p.hand.length));
   }));
   if((m=text.match(/^(?:随机)?复制(?:你的?)?对手的?(手牌|牌库)中的([一二两三四五六七八九十\d]+)张牌，并?将其置入你的手牌$/)))
     return fixed((s,p,q)=>{for(const i of chooseRandom(s,m[1]==='手牌'?q.hand:q.deck,num(m[2])))give(s,p,opponentCopy(i))});
   if((m=text.match(/^(随机)?使你手牌中(?:的)?(所有|最左边的|[一二两三四五六七八九十\d]+张)?([^，。]+?)牌获得\+(\d+)\/\+(\d+)$/))){
     const filter=qualifier(m[3]);
     return fixed((s,p)=>{
       const slots=p.hand.map((id,i)=>filter(card(id))?i:-1).filter(i=>i>=0);
       const batch=m[1]?chooseRandom(s,slots,num(m[2]?.slice(0,-1))||1):m[2]==='最左边的'?slots.slice(0,1):slots;
       for(const i of batch)modifyHand(s,p,i,{atk:+m[4],hp:+m[5]});
     });
   }
 }
 function simple(c,text){
   let m;
   const spell=c.type==='spell';
   if(!text)return;
   if(text==='获得等同于本随从攻击力的护甲值')return fixed((s,p,q,t,u)=>{if(u)armor(s,p,u.atk)});
   if((m=text.match(/^你受到(\d+)点伤害$/)))return fixed((s,p)=>damage(s,p,+m[1]));
   if(text==='随机攻击一个敌人')return fixed((s,p,q,t,u)=>{if(alive(u))strike(s,u,pickOne(s,foes(q)))});
   if(text==='将本随从移回你的手牌')return fixed((s,p,q,t,u)=>{
     if(alive(u)&&p.board.includes(u)){p.board=p.board.filter(x=>x!==u);give(s,p,u.id,false,u.uid)}
   });
   if((m=text.match(/^过载：?[（(]?(\d+)[）)]?$/)))return fixed((s,p)=>p.overload+=+m[1]);
   if((m=text.match(/^造成(\d+)点伤害，?随机分配到所有(敌人|敌方随从|角色|随从|其他角色|其他随从)身上$/)))
     return fixed((s,p,q,u,self)=>repeat(amount(p,c,+m[1]),()=>damage(s,pickOne(s,board('所有'+m[2],p,q,self)),1)));
   if((m=text.match(/^对一个随从(?:及|和)其?相邻的随从造成(\d+)点伤害$/)))return onTarget('unit',(s,p,q,v)=>{
     const list=crew(s.p[v.side]),i=list.indexOf(v);
     for(const other of list.slice(Math.max(0,i-1),i+2))damage(s,other,amount(p,c,+m[1]));
   });
   if((m=text.match(/^对(所有随从|一个随从)造成等同于(其|你的英雄)攻击力的伤害$/)))
     return applyTo(m[1],(s,p,q,v)=>damage(s,v,amount(p,c,m[2]==='其'?v.atk:p.atk)));
   if((m=text.match(/^(随机)?(?:对(.+?))?造成(\d+)点伤害(?:，?并(?:使其|将其)?冻结)?$/))){
     const scope=(m[1]||'')+(m[2]||'一个角色');
     return applyTo(scope,(s,p,q,v)=>{damage(s,v,amount(p,c,+m[3]));if(text.endsWith('冻结'))freeze(s,v)},spell);
   }
   if((m=text.match(/^(?:为(.+?))?恢复(\d+点|所有)生命值(?:并使其获得嘲讽)?$/)))
     return applyTo(m[1]||'一个角色',(s,p,q,v)=>{
       heal(s,v,m[2]==='所有'?v.maxHp:parseInt(m[2],10));if(text.endsWith('嘲讽'))guard(s,v);
     });
   if((m=text.match(/^(?:使你的英雄)?获得(\d+)点护甲值$/)))return fixed((s,p)=>armor(s,p,+m[1]));
   if((m=text.match(/^获得([一二两三四五六七八九十\d]+)(?:个|颗)(空的?)?法力水晶$/)))return fixed((s,p)=>{
     const n=Math.min(num(m[1]),p.cap-p.maxMana);p.maxMana+=n;if(!m[2])p.mana+=n;
   });
   if(text==='失去一个法力水晶')return fixed((s,p)=>{p.maxMana=Math.max(0,p.maxMana-1);p.mana=Math.min(p.maxMana,p.mana)});
   if(text==='使每个玩家获得一个法力水晶')return fixed((s,p,q)=>{
     for(const v of [p,q])if(v.maxMana<v.cap){v.maxMana++;v.mana++}
   });
   if(text==='复原你的英雄技能')return fixed((s,p)=>p.used=false);
   if(text==='你的下一个英雄技能的法力值消耗为（0）点')return fixed((s,p)=>p.nextSkillFree=true);
   if((m=text.match(/^复原([一两二三四五六七八九十\d]+)个法力水晶$/)))return fixed((s,p)=>p.mana=Math.min(p.maxMana,p.mana+num(m[1])));
   if(text==='在本回合中，使一个随从获得免疫')return onTarget('unit',(s,p,q,v)=>v.tempImmune=v.immune=true);
   if(text==='使你牌库中的所有野兽牌获得+1/+1')return fixed((s,p)=>p.deck=p.deck.map(i=>hasType(card(i),'野兽')?modifyCard(i,{atk:1,hp:1}):i));
   if(text==='变形成为一只友方野兽的复制')return onTarget((s,p)=>crew(p).filter(v=>belongs(v,'野兽')),(s,p,q,v,u)=>transform(s,u,card(v.id)));
   if(text==='弃掉你的手牌')return fixed((s,p)=>{for(let i=p.hand.length-1;i>=0;i--)discardAt(s,p,i)});
   if(text==='抽取你牌库剩下的牌')return fixed((s,p)=>draw(s,p,p.deck.length));
   if(text==='在本回合中，你的英雄无法受到伤害')return fixed((s,p)=>p.tempImmune=p.immune=true);
   if((m=text.match(/^使你的武器获得\+(\d+)(?:攻击力|\/\+(\d+))$/)))return fixed((s,p)=>{
     if(!p.weapon)return;p.weapon.atk+=+m[1];p.weapon.durability+=+(m[2]||0);
     if(s.active===p.side)p.atk+=+m[1];
   });
   if((m=text.match(/^在本回合中，?获得([一二两三四五六七八九十\d]+)(?:个|颗|点)法力水晶?$/)))return fixed((s,p)=>p.mana+=num(m[1]));
   if(text==='消灭对手的武器'||text==='摧毁对手的武器')return fixed((s,p,q)=>{if(q.weapon)destroyWeapon(s,q)});
   if(text==='消灭所有随从')return fixed((s,p,q)=>units(p,q).forEach(v=>destroy(s,v)));
   if((m=text.match(/^消灭一个攻击力(小于或等于|大于或等于|为)(\d+)的随从$/)))return onTarget((s,p,q)=>units(p,q).filter(v=>
      m[1]==='为'?v.atk===+m[2]:m[1]==='小于或等于'?v.atk<=+m[2]:v.atk>=+m[2]),(s,p,q,v)=>destroy(s,v));
   if(text==='消灭一个受伤的敌方随从')return onTarget((s,p,q)=>crew(q).filter(v=>v.hp<v.maxHp),(s,p,q,v)=>destroy(s,v));
   if((m=text.match(/^(随机)?(消灭|冻结|沉默)(.+)$/)))return applyTo((m[1]||'')+m[3],(s,p,q,v)=>({消灭:destroy,冻结:freeze,沉默:silence})[m[2]](s,v));
   if((m=text.match(/^使(.+?)变形成为?(.+)$/))){
     const next=body(c,m[2]);if(next)return applyTo(m[1],(s,p,q,v)=>transform(s,v,next));
   }
   if((m=text.match(/^[将使](.+?)的(生命值|攻击力|属性值|攻击力和生命值)(?:翻倍|变为(\d+))$/)))return applyTo(m[1],(s,p,q,v)=>{
     if(m[2]!=='生命值')buff(s,v,m[3]?+m[3]-v.atk:v.atk);
     if(m[2]!=='攻击力'){if(m[3])v.hp=v.maxHp=+m[3];else buff(s,v,0,v.hp)}
   });
   if((m=text.match(/^[使将](.+?)的攻击力和生命值互换$/)))return applyTo(m[1],(s,p,q,v)=>{const n=v.atk;v.atk=v.hp;v.maxHp=v.hp=n});
   if((m=text.match(/^使(.+?)的攻击力等同于其生命值$/)))return applyTo(m[1],(s,p,q,v)=>buff(s,v,v.hp-v.atk));
   if((m=text.match(/^(?:将|使)(一个(?:敌方|友方)?随从)(?:移回|返回|回到)(?:你的|其拥有者的|其所有者的|你?对手的)手牌$/)))return applyTo(m[1],(s,p,q,v)=>{
     const owner=s.p[v.side];owner.board=owner.board.filter(x=>x!==v);give(s,owner,v.id);
   });
   if(text==='夺取一个敌方随从的控制权')return onTarget('enemy',(s,p,q,v)=>{
     if(!openSlots(p))return;
     q.board=q.board.filter(x=>x!==v);v.side=p.side;v.fresh=true;v.ready=!!(v.haste||v.rush);p.board.push(v);
   });
   text=text.replace(/^随机使一个友方随从/,'使随机一个友方随从').replace(/^随机使([两三四五六七\d])个友方随从/,'使随机$1个友方随从');
   if((m=text.match(/^(?:在本回合中，?)?(?:使(.+?)(?:在本回合中)?|本随从)?获得(.+)$/))&&!m[1]?.includes('手牌中')){
     const timed=text.includes('本回合'),desc=m[2];
     const stat=desc.match(/^([+-]\d+)(?:\/([+-]?\d+)|攻击力|生命值)/);
     const atk=stat&&!stat[0].endsWith('生命值')?+stat[1]:0;
     const hp=stat?(stat[0].endsWith('生命值')?+stat[1]:+(stat[2]||0)):0;
     const extra=desc.slice(stat?.[0].length||0).split(/(?:，|、|并|和|以及|及|获得|具有|与)/).filter(Boolean);
     if(extra.some(w=>!keyword.has(w))||!stat&&!extra.length)return;
     return applyTo(m[1]||'本随从',(s,p,q,v)=>{
       if(timed)tempAttack(s,v,atk);else buff(s,v,atk,hp);
       for(const w of extra)change(s,v,w);
     });
   }
   if((m=text.match(/^使(一个随从|一个友方随从|本随从)获得免疫，?直到回合结束$/)))return applyTo(m[1],(s,p,q,v)=>v.tempImmune=v.immune=true);
   if((m=text.match(/^触发一个友方随从的亡语(两次)?$/)))return onTarget((s,p)=>crew(p).filter(hasRattle),(s,p,q,v)=>repeat(m[1]?2:1,()=>rattle(s,p,q,v,true)));
   if(text==='随机召唤一个基础图腾')return fixed((s,p)=>summon(s,p,pickOne(s,[2051,2052,2053,2054])));
   if(text==='随机使一个友方随从获得圣盾')return applyTo('随机一个友方随从',(s,p,q,v)=>bubble(s,v));
   return tokenRule(c,text)||cardsRule(c,text);
 }
 function clause(c,text){
   let gate;
   text=text.replace(/^便/,'').replace(/^随机使另一个友方随从/,'使随机一个其他友方随从');
   const test=text.match(/^如果(.+?)，(?:则|便)?(.+)$/);
   if(test){
     const condition=test[1],tribe=tribes.find(k=>condition.endsWith(k+'牌')||condition.endsWith(k));
     const count=condition.match(/^你(?:拥有|控制)至少([两一二三四五六七\d])个(其他)?随从$/);
     if(count)gate=(s,p,q,t,u)=>crew(p).filter(v=>!count[2]||v!==u).length>=num(count[1]);
     else if(tribe&&condition.includes('手牌中有'))gate=(s,p)=>holds(p,v=>hasType(v,tribe));
     else if(tribe&&condition.startsWith('你控制'))gate=(s,p,q,t,u)=>crew(p).some(v=>v!==u&&belongs(v,tribe));
     else if(/^你(?:的)?手牌中有(?:冰霜|火焰|邪能|暗影|奥术|神圣|自然)法术牌$/.test(condition)){
       const filter=qualifier(condition);gate=(s,p)=>holds(p,filter);
     }
     else if(/你在上个回合使用过元素牌/.test(condition))gate=(s,p)=>p.previousCards.some(i=>hasType(card(i),'元素'));
     else if(/你控制(?:着)?(?:一个|任何)奥秘/.test(condition))gate=(s,p)=>p.secrets.length>0;
     else if(/你有(?:十|10)个法力水晶/.test(condition))gate=(s,p)=>p.maxMana>=10;
     else if(condition==='你装备着武器'||condition==='你装备了武器')gate=(s,p)=>!!p.weapon;
     else if(condition==='你的手牌中没有其他牌'||condition==='你没有其他手牌')gate=(s,p)=>p.hand.length===0;
     else if(condition==='你的英雄在本回合中攻击过')gate=(s,p)=>p.attacks>0;
     else if(condition==='你没有其他随从')gate=(s,p)=>crew(p).length<2;
     else if(/^你的套牌[里中]没有相同的牌$/.test(condition))gate=(s,p)=>singletonList(p);
     else if(/^你的牌库[里中]没有相同的牌$/.test(condition))gate=(s,p)=>singletonLibrary(p);
     else return;
     text=test[2];
   }
   const direct=simple(c,text);
   const pieces=direct?[direct]:text.split(/，(?:然后|并且|并)?(?=抽|获得|召唤|为你的英雄|对你的英雄|对敌方英雄|随机弃|在本回合中|发现|过载)/).map(t=>simple(c,t));
   if(pieces.some(v=>!v))return;
   const target=pieces.find(v=>v.target)?.target;
   if(pieces.some(v=>v.target&&v.target!==target&&v.target!=='space'))return;
   return fixed((s,p,q,t,u)=>{if(!gate||gate(s,p,q,t,u))for(const op of pieces)op.fn(s,p,q,t,u)},target);
 }
 const triggers=[
   [/^战吼和亡语：|^战吼，亡语：/,'both'],[/^战吼，激励：/,'playInspire'],[/^战吼：/,'play'],[/^亡语：/,'death'],[/^连击：/,'combo'],
   [/^当你使用或弃掉这张牌时，/,'playDiscard'],
   [/^荣誉消灭：/,'honor'],[/^暴怒：/,'rage'],[/^流放：/,'outcast'],[/^唤醒时，/,'wake'],
   [/^(?:当|在)你的下个回合开始时，/,'delayed'],
   [/^在你的回合结束时，/,'end'],[/^在你的回合开始时，/,'start'],[/^激励：/,'inspire'],
   [/^在本随从攻击后，/,'afterAttack'],[/^抽到时施放[，：。]?/,'castOnDraw'],[/^法术迸发：/,'burst'],
   [/^(?:每当你施放一个法术时?|在你施放一个法术后)，/,'spell'],
   [/^(?:每当本随从受到伤害时?|在本随从受到伤害后)，/,'hurt'],
   [/^(?:每当你抽一张牌时?|在你抽一张牌后)，/,'commonDraw'],
   [/^(?:每当你使用一张具有战吼的牌时?|在你使用一张具有战吼的牌后)，/,'cryPlayed'],
   [/^(?:每当你的对手施放一个法术时?|在你的对手施放一个法术后)，/,'hostileSpell'],
   [/^(?:每当你弃掉一张牌时?|在你弃掉一张牌后)，/,'discarded'],
   [/^(?:每当一个友方随从死亡时?|在一个友方随从死亡后)，/,'allyDied'],
   [/^(?:每当你召唤一个随从时?|在你召唤一个随从后)，/,'summoned'],
   [/^(?:每当你使用一张牌时?|在你使用一张牌后)，/,'playedCard'],
   [/^在你的英雄攻击后，/,'commonHeroAttack']
 ];
 const strip=text=>text.replace(/（\+\d+攻击力\/\+\d+生命值）/g,'').replace(/（新兵的属性随对局变化。）/g,'').replace(vanilla,'').trim();
 function compile(c){
   let text=strip(c.text||'');
   if(!text||c.secret||c.quest||text.startsWith('抉择：'))return;
   const asleep=text.match(/^休眠(\d+)回合。?/);
   if(asleep&&c.hp){
     hibernation[c.code]=+asleep[1];
     text=strip(text.slice(asleep[0].length));
     if(!text)return mark(c,{},'text');
   }
   if(text==='冻结任何受到本随从伤害的角色。')return mark(c,{flags:{freezeHit:true}},'text');
   const ef={},steps={},over=text.match(/过载：?[（(](\d+)[）)]/);
   let active=c.type==='spell'||c.type==='location'?'play':null,partial=false;
   const parts=text.replace(/，?(过载：?[（(]\d+[）)])/g,'。$1').split('。').filter(Boolean);
   for(let part of parts){
     part=strip(part);if(!part)continue;
     for(const [exp,key] of triggers)if(exp.test(part)){active=key;part=part.replace(exp,'');break}
     if(over&&part.startsWith('过载'))active='play';
     if(!part&&active==='castOnDraw')continue;
     if(!active){partial=true;continue}
     const op=clause(c,part);
     if(!op){partial=true;continue}
     if(op.target&&op.target!=='space'&&op.target!=='enemies'){
       if(!['play','combo'].includes(active)||ef.target&&ef.target!==op.target){partial=true;continue}
       ef.target=op.target;
     }else if(op.target&&c.type==='spell'&&!ef.target&&parts.length===1)ef.target=op.target;
     (steps[active]??=[]).push(op.fn);
   }
   if(!Object.keys(steps).length)return;
   ef.target??=null;
   for(const [trigger,extra] of [['playInspire','inspire'],['playDiscard','commonDiscard']]){
     if(!steps[trigger])continue;
     steps.play=[...(steps.play||[]),...steps[trigger]];steps[extra]=steps[trigger];delete steps[trigger];
   }
   if(steps.rage)ef.hurt=(s,p,q,u)=>{
     if(!alive(u)||u.commonEnraged)return;
     u.commonEnraged=true;for(const f of steps.rage)f(s,p,q,null,u);
   };
   if(c.type==='spell'&&steps.end){
     const turns=+(text.match(/持续(\d+)回合/)?.[1]||1);
     steps.delayedEnd=steps.end;delete steps.end;
     (steps.play??=[]).push((s,p)=>(p.commonEnd??=[]).push({id:c.id,turns}));
   }
   if(steps.play||steps.combo||steps.both||steps.outcast||steps.delayed)ef.play=(s,p,q,t,combo,u,index)=>{
     for(const f of steps.play||[])f(s,p,q,t,u);
     for(const f of steps.both||[])f(s,p,q,t,u);
     if(combo)for(const f of steps.combo||[])f(s,p,q,t,u);
     if(steps.outcast&&(index===0||index===p.hand.length))for(const f of steps.outcast)f(s,p,q,t,u);
     if(steps.delayed)(p.commonLater??=[]).push(c.id);
   };
   if(steps.both)steps.death=[...steps.both,...(steps.death||[])];
   for(const key of Object.keys(steps))if(!['play','both','combo','rage','outcast'].includes(key))
     ef[key]=(s,p,q,u)=>{for(const f of steps[key])f(s,p,q,null,u)};
   mark(c,ef,partial?'partial':'text');
 }
 hooks.discard.push((s,p,q,c)=>effects[c.id]?.commonDiscard?.(s,p,q,c));
 // Resolve choose-one through printed choice faces. A second selection for a
 // targeted option uses the regular board targeting path. Only IDs are saved.
 const forks=new Map();
 function registerFork(c){
   const base=canonical(c.code);
   const pickCodes={
     WON_302:['OG_202a','OG_202b'],REV_311:['REV_311t','REV_311t2'],YOD_001:['YOD_001b','YOD_001c'],
     YOD_001ts:['YOD_001b','YOD_001c'],TRL_343:['TRL_343at1','TRL_343bt1','TRL_343ct1','TRL_343dt1']
   };
   const options=pickCodes[base]?.map(byCode)||links(c).filter(v=>/[ab]$/.test(v.code)&&canonical(v.code).startsWith(base)&&!v.collectible);
   if(![2,4].includes(options.length)||options.some(v=>!v))return;
   const map=new Map();
   for(const option of options){
     let result;
     if(base==='REV_311'){
       const summonBody=option.code.endsWith('2');
       result=fixed((s,p)=>discover(s,p,p.deck.filter(i=>card(i).type===(summonBody?'unit':'spell')),{commonBlossom:summonBody?'summon':'cast'}));
     }else if(base==='ICC_047'){
       result=fixed((s,p,q,t,u)=>{if(u)(u.magnets??=[]).push(option.id)});
     }else if(option.hp){
       const form=links(c).find(t=>t.name===c.name&&t.atk===option.atk&&t.hp===option.hp&&t.text===option.text)||
         links(c).find(t=>t.name===c.name&&t.code.endsWith(option.code.endsWith('a')?'t1':'t2'));
       if(form)result=fixed((s,p,q,t,u)=>transform(s,u,form));
     }else{
       let desc=option.text.replace(/。$/,'');
       if(desc.startsWith('+'))desc=(c.hp?'获得':'使一个随从获得')+desc;
       if(option.code==='CFM_602b')result=fixed((s,p)=>insert(s,p,c.id,3));
       else result=clause(c,desc);
     }
     if(!result)return;
     map.set(option.id,result);
   }
   forks.set(c.id,map);
   mark(c,{play(s,p,q,t,combo,u){
     if(base==='YOD_001')give(s,p,byCode('YOD_001ts'));
     const valid=options.filter(v=>{
       const targets=legalTargets(s,p,q,{...c,target:map.get(v.id).target},-1);
       return !targets||targets.length;
     });
     discover(s,p,valid,{mode:'buff',four:true,aBoth:true,commonFork:c.id,commonSelf:u?.uid,title:'抉择'});
   }},'choice');
 }
 hooks.choose.push((s,p,ch,v)=>{
   if(ch.commonBlossom){
     const i=p.deck.indexOf(v.id);if(i<0)return true;
     p.deck.splice(i,1);if(ch.commonBlossom==='summon')summon(s,p,v);else playFree(s,p,v,true);
     return true;
   }
   if(!ch.commonFork)return false;
   const q=s.p[1-p.side],c=card(ch.commonFork),u=entity(s,ch.commonSelf);
   const option=ch.commonBranch||v.id,op=forks.get(c.id)?.get(option);
   if(!op)return true;
   const targets=legalTargets(s,p,q,{...c,target:op.target},-1);
   if(targets&&!ch.commonBranch){
     selectUnit(s,p,targets,{commonFork:c.id,commonBranch:option,commonSelf:ch.commonSelf,title:'选择目标'});
   }else{
     const old=s.source;s.source={id:c.id,side:p.side,uid:u?.uid??p.uid};
     try{op.fn(s,p,q,ch.commonBranch?entity(s,ch.uid):null,u)}finally{s.source=old}
   }
   return true;
 });
 // Extra clauses with linked targets or dependencies that cannot be split.
 const detach=(s,v)=>{
   const owner=s.p[v.side];owner.board=owner.board.filter(u=>u!==v);
   log(s,'remove',v.side,nameOf(v)+'离场',{id:v.id,target:v.uid});
 };
 const fresh=(s,p,q)=>[p,q,...units(p,q)].filter(u=>u.hp===u.maxHp);
 function fromHand(s,p){
   if(!openSlots(p))return;
   const i=pickOne(s,p.hand.map((id,i)=>card(id).hp?i:-1).filter(i=>i>=0));
   if(i!=null)summonFrom(s,p,'hand',takeFromHand(p,i));
 }
 function morphAll(s,p,list,test){
   const options=allPool(p,c=>c.hp&&test(c));
   for(const v of list)transform(s,v,pickOne(s,options));
 }
 function rollSpells(s,p,n,filter=()=>true,preferEnemy=false){
   // A random spell may itself request another random cast. Nesting is
   // bounded independently of the outer turn and survives no save.
   if(s.commonRoll)return;
   const options=allPool(p,c=>c.type==='spell'&&filter(c)&&!c.quest&&!['ULD_216','REV_365','TOY_372'].includes(c.code)&&effects[c.id]?.play);
   s.commonRoll=true;
   try{
     for(let i=0;i<n&&alive(p)&&alive(s.p[1-p.side])&&s.phase==='battle';i++){
       // A targeted spell with no legal target did not cast. Retry from the
       // remaining pool, without losing that slot or looping on an empty pool.
       const pool=options.slice();
       while(pool.length){
         const j=Math.floor(rng(s)*pool.length);
         if(playFree(s,p,pool.splice(j,1)[0],preferEnemy))break;
         if((s.freeDepth||0)>=8)break;
       }
     }
   }
   finally{delete s.commonRoll}
 }
 const special={
   AT_035:{play:(s,p,q)=>insert(s,q,byCode('AT_035t').id,3)},
   AT_035t:{castOnDraw:(s,p,q)=>summon(s,q,byCode('FP1_007t'))},
   AV_277:{play:(s,p)=>insert(s,p,byCode('AV_316t4').id,4)},
   BAR_721:{play:(s,p)=>insert(s,p,byCode('BAR_721t').id,1)},
   BAR_721t:{castOnDraw(s,p,q){const u=summon(s,p,byCode('BAR_721t2'));if(u)strike(s,u,q)}},
   BOT_042:{play(s,p,q){for(const hero of [p,q]){equipWeapon(s,hero,byCode('BOT_042t'));armor(s,hero,6)}}},
   BOT_511:{play:(s,p,q)=>insert(s,q,byCode('BOT_511t').id,1)},
   BT_135:{play:(s,p)=>repeat(Math.min(openSlots(p),p.hand.filter(i=>card(i).type==='spell').length),()=>summon(s,p,byCode('BT_135t')))},
   BT_163:{target:'space',play:(s,p,q)=>repeat(4,()=>{
     const u=summon(s,p,byCode('BT_163t'));if(u)strike(s,u,pickOne(s,foes(q)));
   })},
   CFM_616:{play:(s,p)=>p.maxMana=Math.min(p.cap,p.maxMana+crew(p).length)},
   EX1_537:{target:'unit',play(s,p,q,t){
     if(!alive(t))return;
     const list=crew(s.p[t.side]),i=list.indexOf(t);
     damage(s,t,sd(p,5));for(const v of [list[i-1],list[i+1]])if(alive(v))damage(s,v,sd(p,2));
   }},
   EX1_538:{target:'space',play:(s,p,q)=>repeat(crew(q).length,()=>summon(s,p,byCode('EX1_538t')))},
   GIL_553:{target:'space',play:(s,p)=>repeat(Math.min(p.hand.length,openSlots(p)),()=>summon(s,p,byCode('GIL_553t')))},
   KAR_026:{target:'space',play:(s,p,q)=>repeat(crew(q).length,()=>summon(s,p,byCode('KAR_026t')))},
   LOOT_026:{play:(s,p)=>insert(s,p,byCode('LOOT_026e').id,3)},
   LOOT_026e:{castOnDraw:(s,p)=>summon(s,p,byCode('LOOT_026t'))},
   LOOT_106:{play:(s,p)=>insert(s,p,byCode('LOOT_106t').id,5)},
   LOOT_106t:{castOnDraw:(s,p)=>rollSpells(s,p,1)},
   BOT_099:{target:'space',play(s,p){summon(s,p,pickOne(s,p.hand.filter(i=>card(i).hp)))}},
   BOT_245:{play:(s,p)=>morphAll(s,p,crew(p),v=>v.rarity===3)},
   BOT_521:{play:(s,p)=>crew(p).filter(v=>belongs(v,'恶魔')).forEach(v=>setCopy(s,p,v))},
   BOT_567:{target:'space',play(s,p){
     for(const i of chooseRandom(s,p.deck.filter(i=>card(i).hp),openSlots(p)))summon(s,p,modifyCard(i,{setAtk:1,setHp:1}));
   }},
   BT_488:{target:(s,p)=>crew(p).filter(v=>belongs(v,'恶魔')),play(s,p,q,t){if(alive(t))setCopy(s,p,t)}},
   CFM_752:{play:(s,p)=>drawWhere(s,p,c=>c.hp&&c.guard,{atk:2,hp:2})},
   CS2_038:{target:'unit',play(s,p,q,t){if(alive(t))t.commonRecur=(t.commonRecur||0)+1}},
   DAL_589:{play:(s,p)=>p.hand.slice().filter(i=>hasType(card(i),'野兽')).forEach(id=>give(s,p,id))},
   DAL_602:{play(s,p){
     const n=p.hand.length;
     for(let i=n-1;i>=0;i--)p.deck.push(takeFromHand(p,i));
     shuffleDeck(s,p,n,'hand');draw(s,p,n);
   }},
   GIL_663:{play:(s,p)=>repeat(2,()=>give(s,p,byCode('GIL_663t')))},
   GVG_005:{play:(s,p)=>crew(p).forEach(v=>give(s,p,v.id))},
   GVG_029:{play(s,p,q){fromHand(s,p);fromHand(s,q)}},
   GVG_031:{target:'enemy',play(s,p,q,t){if(alive(t)){detach(s,t);insert(s,q,t.id,1,'board')}}},
   GVG_073:{target:'unit',play(s,p,q,t){damage(s,t,sd(p,3));damage(s,q,sd(p,3))}},
   ICC_056:{target:'unit',play(s,p,q,t){buff(s,t,3,3);freeze(s,t)}},
   ICC_086:{play(s,p){
     for(const i of p.deck.slice().reverse())if(card(i).secret&&setSecret(s,p,i))p.deck.splice(p.deck.lastIndexOf(i),1);
   }},
   ICC_091:{play(s,p){
     const ids=p.hand.slice(0,Math.max(0,60-p.deck.length));p.deck.push(...ids);
     shuffleDeck(s,p,ids.length,'hand');
   }},
   ICC_206:{target:'ally',can:(s,p,q)=>!!openSlots(q),play(s,p,q,t){
     if(alive(t)&&openSlots(q)){p.board=p.board.filter(v=>v!==t);t.side=q.side;t.fresh=true;t.ready=false;q.board.push(t)}
   }},
   ICC_823:{play(s,p){
     const ids=p.hand.filter(id=>card(id).hp),min=Math.min(...ids.map(i=>card(i).cost));
     give(s,p,pickOne(s,ids.filter(i=>card(i).cost===min)));
   }},
   LOE_026:{play(s,p,q){
     const ids=[...p.deaths,...q.deaths].filter(i=>hasType(card(i),'鱼人'));
     for(const i of chooseRandom(s,ids,openSlots(p)))summonFrom(s,p,'grave',i);
   }},
   LOE_104:{target:'enemy',play(s,p,q,t){if(alive(t)){detach(s,t);insert(s,p,t.id,1,'board')}}},
   LOOT_008:{play(s,p,q){
     const list=units(p,q),before=q.deck.length;
     for(const u of list){detach(s,u);if(q.deck.length<60)q.deck.push(u.id)}
     shuffleDeck(s,q,q.deck.length-before,'board',list.length);
   }},
   LOOT_370:{target:'space',play(s,p){
     const id=pickOne(s,p.deck.filter(i=>card(i).hp));
     if(id!=null)summonFrom(s,p,'deck',p.deck.splice(p.deck.indexOf(id),1)[0]);
   }},
   LOOT_522:{target:'enemies',play(s,p,q){const list=crew(q);destroy(s,list[0]);destroy(s,list.at(-1))}},
   MAW_013:{target:'unit',play:(s,p,q,t)=>{if(alive(t))detach(s,t)}},
   MAW_026:{target:'unit',play:(s,p,q,t)=>sleepUnit(t,3)},
   MAW_027:{play:(s,p,q)=>fromHand(s,q)},
   NEW1_004:{play(s,p,q){
     for(const v of units(p,q).sort((a,b)=>a.uid-b.uid)){detach(s,v);give(s,s.p[v.side],v.id)}
   }},
   OG_081:{target:(s,p,q)=>units(p,q).filter(v=>v.frozen),play:(s,p,q,t)=>destroy(s,t)},
   OG_100:{play:(s,p,q)=>units(p,q).filter(v=>v.atk<=2).forEach(v=>destroy(s,v))},
   OG_176:{target:fresh,play:(s,p,q,t)=>damage(s,t,sd(p,5))},
   REV_365:{play:(s,p)=>rollSpells(s,p,8,c=>c.jobs.includes('德鲁伊'))},
   RLK_122:{play(s,p){
     const undead=allPool(p,c=>c.hp&&hasType(c,'亡灵'));repeat(openSlots(p),()=>summon(s,p,pickOne(s,undead)));
   }},
   RLK_536:{target:(s,p)=>crew(p).filter(hasRattle),play(s,p,q,t){if(alive(t)){rattle(s,p,q,t,true);destroy(s,t)}}},
   SW_040:{play:(s,p,q)=>repeat(2,()=>{
     const list=foes(q).filter(alive),min=Math.min(...list.map(v=>v.hp));
     damage(s,pickOne(s,list.filter(v=>v.hp===min)),sd(p,2));
   })},
   SW_049:{play:(s,p)=>discover(s,p,pool(p,c=>c.secret||c.type==='weapon'||c.hp&&c.shield))},
   SW_412:{target:fresh,play:(s,p,q,t)=>damage(s,t,sd(p,3))},
   SW_437:{play:(s,p)=>crew(p).forEach(v=>v.drawDeath=(v.drawDeath||0)+1)},
   TID_920:{target:'enemy',play(s,p,q,t){if(alive(t)){detach(s,t);p.deck.unshift(t.id);deckArrival(s,p,1,'bottom','board')}}},
   TOY_529:{play(s,p){if(p.deck.length)log(s,'deckClear',p.side,'摧毁牌库',{value:p.deck.length});p.deck=[];p.commonWheel=Math.min(p.commonWheel??Infinity,p.turns+5)}},
   TRL_258:{play(s,p,q){
     for(const u of shuffle(units(p,q),s))if(alive(u))strike(s,u,pickOne(s,units(p,q).filter(v=>v!==u)));
   }},
   TRL_302:{play:(s,p)=>p.immuneUntilStart=true},
   TSC_608:{play:(s,p)=>repeat(2,()=>{
     const min=Math.min(...p.deck.filter(i=>card(i).hp).map(i=>card(i).cost));drawWhere(s,p,c=>c.hp&&c.cost===min);
   })},
   TSC_923:{play:(s,p)=>crew(p).forEach(v=>v.spellPower=(v.spellPower||0)+1)},
   ULD_172:{play:(s,p,q)=>morphAll(s,p,units(p,q),v=>hasType(v,'鱼人'))},
   TOY_372:{play:(s,p)=>rollSpells(s,p,5,p.deck.some(i=>card(i).hp)?()=>true:c=>c.cost>=5)},
   OG_134:{play:(s,p)=>rollSpells(s,p,Math.min(30,p.history.filter(i=>card(i).type==='spell').length))},
   OG_087:{play:(s,p)=>rollSpells(s,p,1,c=>c.cost>=5)},
   WON_036:{play:(s,p)=>rollSpells(s,p,1,c=>c.cost>=5)},
   BT_028t:{play:(s,p)=>rollSpells(s,p,5,c=>c.jobs.includes('法师'),true)},
   SCH_537:{end:(s,p)=>rollSpells(s,p,1,c=>c.cost<=3)},
   ULD_216:{play:(s,p)=>rollSpells(s,p,10)},
   CS2_031:{target:'any',play:(s,p,q,t)=>{if(t?.frozen)damage(s,t,sd(p,4));else freeze(s,t)}},
   CS2_073:{target:'unit',play:(s,p,q,t,combo)=>buff(s,t,combo?4:2)},
   CS2_233:{can:(s,p)=>!!p.weapon,play(s,p,q){const n=p.weapon?.atk||0;if(p.weapon)destroyWeapon(s,p);for(const v of crew(q))damage(s,v,sd(p,n))}},
   CS3_027:{target:'unit',play(s,p,q,t){silence(s,t);buff(s,t,0,3)}},
   EX1_124:{target:'any',play:(s,p,q,t,combo)=>damage(s,t,sd(p,combo?4:2))},
   EX1_245:{target:'unit',play(s,p,q,t){silence(s,t);damage(s,t,sd(p,1))}},
   EX1_275:{target:'unit',play(s,p,q,t){
     if(!alive(t))return;const group=crew(s.p[t.side]),i=group.indexOf(t);
     for(const u of group.slice(Math.max(0,i-1),i+2)){freeze(s,u);damage(s,u,sd(p,1))}
   }},
   EX1_303:{target:'ally',play(s,p,q,t){if(alive(t)){const n=sd(p,t.atk);destroy(s,t);for(const v of crew(q))damage(s,v,n)}}},
   EX1_316:{target:'ally',play(s,p,q,t){if(alive(t)){buff(s,t,4,4);t.expire=true}}},
   EX1_345:{target:'space',play(s,p,q){summon(s,p,pickOne(s,q.deck.filter(i=>card(i).hp))||byCode('EX1_345t'))}},
   EX1_392:{play:(s,p)=>draw(s,p,foes(p).filter(v=>v.hp<v.maxHp).length)},
   EX1_410:{target:'unit',play:(s,p,q,t)=>damage(s,t,sd(p,p.armor))},
   AT_004:{target:'unit',play:(s,p,q,t)=>damage(s,t,2+2*sd(p,0))},
   AT_072:{play(s,p){
     for(let n=0;n<3;n++){
       const slot=p.hand.length;draw(s,p);
       if(openSlots(p)&&card(p.hand[slot])?.hp)summonFrom(s,p,'hand',takeFromHand(p,slot));
     }
   }},
   CFM_608:{target:'unit',play(s,p,q,t){destroy(s,t);p.maxMana=Math.max(0,p.maxMana-1);p.mana=Math.min(p.mana,p.maxMana)}},
   CFM_623:{play:(s,p,q)=>repeat(3,()=>damage(s,pickOne(s,foes(q)),sd(p,3)))},
   ICC_054:{target:'space',play(s,p){do{if(!summon(s,p,byCode('ICC_832t4')))break}while(crew(p).length<crew(s.p[1-p.side]).length&&openSlots(p))}},
   ICC_469:{target:'ally',play(s,p,q,t){destroy(s,t);destroy(s,pickOne(s,crew(q)))}},
   AV_222:{play(s,p,q,t,b,u){
     for(let n=0;n<14;n++){
       const targets=units(p,q).filter(v=>v!==u);for(const v of targets)damage(s,v,1);
       if(!targets.some(v=>!alive(v)))break;
     }
   }},
   ETC_069:{play(s,p,q){const n=resolveFatigue(s,p);for(const v of foes(q))damage(s,v,sd(p,n))}}
 };
 for(const c of missing)if(!c.playable&&imported(c)){
   const ef=special[canonical(c.code)];
   if(ef)mark(c,ef,'special');
   else if(c.type==='spell'&&/^发现一张临时的/.test(c.text)){
     const list=c.text.slice(7).replace(/。$/,'').split(/[，或]/).map(name=>
       links(c).find(v=>v.name===name&&v.type==='spell')||library.find(v=>v.collectible&&v.type==='spell'&&v.name===name));
     if(list.length===3&&list.every(Boolean))mark(c,{play:(s,p)=>discover(s,p,list.map(v=>modifyCard(v,{temporary:true})),{four:true})},'special');
   }
   else if(/^(?:双生法术。|秘密亡语：)?抉择：/.test(strip(c.text)))registerFork(c);
 }
 // The defender's hand and secrets stay behind the existing simulation
 // mask. Check only the handful of installed secrets, in their play order.
 const traps=new Map();
 function trap(codes,event,run){
   for(const k of codes.split(' '))traps.set(k,{event,run});
 }
 const summonAt=(s,p,n)=>summon(s,p,pickOne(s,allPool(p,c=>c.hp&&c.cost===n)));
 const setCopy=(s,p,u,patch={})=>summon(s,p,{...card(u.id),atk:u.atk,hp:u.maxHp,...patch});
 trap('BT_709','spell',(s,p)=>draw(s,p,2));
 trap('KAR_004','spell',(s,p)=>summon(s,p,byCode('KAR_004a')));
 trap('BT_003','spell',(s,p)=>summonAt(s,p,4));
 trap('REV_827','spell',(s,p)=>summon(s,p,byCode('REV_827t')));
 trap('UNG_024','spell',(s,p,q,c)=>give(s,p,opponentCopy(c,{setCost:0})));
 trap('BT_707','unit',(s,p)=>summon(s,p,byCode('BT_707t')));
 trap('EX1_294','unit',(s,p,q,u)=>setCopy(s,p,u));
 trap('ICC_082','unit',(s,p,q,u)=>repeat(2,()=>give(s,p,opponentCopy(u.id))));
 trap('EX1_609 WON_018','unit',(s,p,q,u)=>damage(s,u,6));
 trap('CFM_620','unit',(s,p,q,u)=>transform(s,u,byCode('CS2_tk1')));
 trap('CFM_026','unit',(s,p)=>{
   const i=pickOne(s,p.hand.map((id,i)=>card(id).hp?i:-1).filter(i=>i>=0));
   if(i!=null)modifyHand(s,p,i,{atk:2,hp:2});
 });
 trap('EX1_379','unit',(s,p,q,u)=>u.maxHp=u.hp=1);
 trap('LOE_027','unit',(s,p,q,u)=>destroy(s,u));
 trap('BAR_550','third',(s,p)=>summon(s,p,byCode('BAR_550t')));
 trap('GIL_903','third',(s,p)=>draw(s,p,2));
 trap('MAW_010 MAW_010t','third',(s,p,q,u,k)=>damage(s,q,k==='MAW_010'?6:9));
 trap('REV_825','empty',(s,p)=>draw(s,p,2));
 trap('EX1_132','hurt',(s,p,q,n)=>damage(s,q,n));
 trap('CS3_016','large',(s,p,q,u)=>destroy(s,u));
 trap('FP1_018','death',(s,p,q,u)=>repeat(2,()=>give(s,p,u.id)));
 trap('FP1_020','death',(s,p)=>buff(s,pickOne(s,crew(p)),3,2));
 trap('CFM_800','death',(s,p,q,u)=>give(s,p,u.id));
 trap('EX1_136','death',(s,p,q,u)=>{const v=summon(s,p,u.id);if(v)v.hp=1});
 trap('AT_002','death',(s,p,q,u)=>summonAt(s,p,card(u.id).cost));
 trap('LOOT_204','death',(s,p,q,u)=>give(s,p,modifyCard(u.id,{cost:-2})));
 trap('TSC_929 TSC_929t','death',(s,p,q,u,k)=>repeat(k==='TSC_929'?1:2,()=>summon(s,p,u.id,1)));
 trap('AT_060','defended',(s,p)=>summon(s,p,byCode('CS2_125')));
 trap('ULD_239','minionFace',(s,p,q)=>crew(q).forEach(u=>damage(s,u,3)));
 trap('DMF_513','minionFace',(s,p,q,u)=>setCopy(s,p,u,{stealth:true}));
 trap('REV_516','minionFace',(s,p,q,u)=>{const clone=setCopy(s,p,u);if(clone)strike(s,clone,q)});
 trap('EX1_594','vaporize',(s,p,q,u)=>destroy(s,u));
 trap('JAIL_315','attacker',(s,p,q,u)=>transform(s,u,byCode('CS2_tk1')));
 trap('WC_033','attacker',(s,p,q,u)=>u.atk=u.hp=u.maxHp=1);
 trap('AV_113t1','face',(s,p,q)=>foes(q).forEach(v=>damage(s,v,3)));
 trap('BOT_908','defend',(s,p,q,u)=>bubble(s,u));
 trap('BT_042','defend',(s,p,q,u)=>transform(s,u,pickOne(s,allPool(p,c=>c.hp&&c.cost===card(u.id).cost+3))));
 trap('BT_203 AV_113t7','defend',(s,p,q,u,k)=>repeat(k==='BT_203'?1:2,()=>setCopy(s,p,u,{atk:3,hp:3})));
 trap('TRL_400','defend',(s,p,q,u)=>setCopy(s,p,u));
 trap('EX1_554 AV_113t3','defend',(s,p,q,u,k)=>repeat(3,()=>summon(s,p,k==='EX1_554'?byCode('EX1_554t'):modifyCard(byCode('EX1_554t'),{setAtk:2,setHp:2}))));
 trap('ICC_200','defend',(s,p)=>summon(s,p,byCode('EX1_170')));
 trap('SCH_706','end',(s,p,q)=>q.turnCards.forEach(id=>give(s,p,opponentCopy(id))));
 trap('DMF_107','safe',(s,p)=>draw(s,p,3));
 trap('JAM_003','spent',(s,p)=>summonAt(s,p,3));
 trap('LOE_021','skill',(s,p,q)=>damage(s,pickOne(s,foes(q)),5));
 trap('YOP_017','secondDraw',(s,p,q,i)=>{if(q.hand[i]!=null)q.hand[i]=byCode('EX1_014t').id});
 const needsRoom=new Set('KAR_004 BT_003 REV_827 BT_707 EX1_294 BAR_550 EX1_136 AT_002 TSC_929 TSC_929t AT_060 DMF_513 REV_516 BT_203 AV_113t7 TRL_400 EX1_554 AV_113t3 ICC_200 JAM_003'.split(' '));
 function check(s,p,event,u){
   if(!s.constructed||s.active===p.side||!p.secrets.length)return;
   const q=s.p[1-p.side];
   for(const id of p.secrets){
     const key=card(id).code,k=canonical(key),entry=traps.get(k);
     if(!entry||entry.event!==event||needsRoom.has(k)&&!openSlots(p))continue;
     if(k==='LOE_027'&&crew(q).length<4||k==='FP1_020'&&!crew(p).length||
        k==='BOT_908'&&u.shield||k==='SCH_706'&&!q.turnCards.length)continue;
     if(['unit','vaporize','attacker','defend','large'].includes(event)&&!alive(u))continue;
     reveal(s,p,key,()=>{
       const old=s.source;s.source={id,side:p.side,uid:p.uid};
       try{entry.run(s,p,q,u,k)}finally{s.source=old}
     });
   }
 }
 for(const c of missing)if(!c.playable&&imported(c)&&c.secret&&traps.has(canonical(c.code)))
   mark(c,{can:(s,p)=>canSet(p,c),play:(s,p)=>setSecret(s,p,c)},'secret');
 hooks.play.push((s,p,q,c,u)=>{
   if(!q.secrets.length)return;
   if(u)check(s,q,'unit',u);
   if(c.type==='spell')check(s,q,'spell',c);
   if(p.turnCards.length===3)check(s,q,'third');
   if(!p.mana)check(s,q,'empty');
 });
 hooks.end.push((s,p,q)=>{
   if(!q.secrets.length)return;
   check(s,q,'end');
   if(!p.mana)check(s,q,'spent');
   if(!q.hurt)check(s,q,'safe');
 });
 hooks.draw.push((s,p,q,c,i)=>{if(p.drawTurn===2)check(s,q,'secondDraw',i)});
 hooks.skill.push((s,p,q)=>check(s,q,'skill'));
 hooks.death.push((s,p,q,u)=>check(s,p,'death',u));
 hooks.beforeAttack.push((s,p,q,u,t)=>{
   if(!q.secrets.length)return;
   if(u!==p)check(s,q,'attacker',u);
   if(t===q){
     check(s,q,'face',u);
     if(u!==p)check(s,q,'vaporize',u);
   }else check(s,q,'defend',t);
 });
 hooks.attack.push((s,p,q,u,t)=>{
   if(!q.secrets.length||t!==q)return;
   check(s,q,'defended',u);
   if(u!==p)check(s,q,'minionFace',u);
 });
 hooks.damage.push((s,u,n,source)=>{
   if(u.uid<2)check(s,u,'hurt',n);
   if(n>=3&&source?.uid>=2&&source.side===s.active&&s.p[1-s.active].secrets.length)
     check(s,s.p[1-s.active],'large',entity(s,source.uid));
 });
 // Continuous bonuses track their previous contribution on the recipient.
 // Remove that delta when a source is silenced, moved or dies. Repeated state
 // settlement must never increase the bonus, even with two adjacent leaders.
 for(const c of missing)if(!c.playable&&imported(c)&&c.hp){
   const m=strip(c.text).match(/^(你的其他|所有其他|相邻的)(随从|鱼人|恶魔|野兽|海盗|图腾|龙|机械|元素|亡灵)拥有\+(\d+)(?:攻击力|\/\+(\d+))。?$/);
   if(!m||['CS2_122','CORE_NEW1_027'].includes(canonical(c.code)))continue;
   const range=m[1],tribe=m[2],atk=+m[3],hp=+(m[4]||0);
   mark(c,{commonAura:{range,tribe,atk,hp}},'text');
 }
 hooks.step.push(s=>{
   if(!s.constructed)return;
   for(const p of s.p){
     if(!p.board.some(v=>v.commonAura||passive(v).commonAura))continue;
     for(const v of p.board)if(alive(v)){
       let atk=0,hp=0;
       for(const team of s.p)for(const u of team.board){
         if(v===u||!alive(u))continue;
         const aura=passive(u).commonAura;
         if(!aura||p!==team&&aura.range!=='所有其他'||aura.tribe!=='随从'&&!belongs(v,aura.tribe))continue;
         if(aura.range==='相邻的'&&Math.abs(team.board.indexOf(u)-team.board.indexOf(v))!==1)continue;
         atk+=aura.atk;hp+=aura.hp;
       }
       const healthDelta=hp-(v.commonAura?.hp||0);
       v.atk=Math.max(0,v.atk+atk-(v.commonAura?.atk||0));
       v.maxHp+=healthDelta;v.hp=Math.min(v.maxHp,v.hp+Math.max(0,healthDelta));
       if(atk||hp)v.commonAura={atk,hp};else delete v.commonAura;
     }
   }
 });
 for(const c of missing)if(!c.playable&&imported(c))compile(c);
 for(const c of missing)if(!c.playable&&imported(c)){
   const base=byCode(canonical(c.code));
   if(base!==c&&base?.text===c.text&&reuse(c,base)){
     if(base.collectionRule==='partial')c.collectionRule='partial';
     continue;
   }
   if(strip(c.text)&&!/^法术伤害\+\d+。?$/.test(strip(c.text)))c.collectionRule='unknown';
 }
 if(typeof installAdventureRules==='function')installAdventureRules(clause);
 // Deferred draws and hero-skill triggers resolve through the normal engine
 // hooks. Avoid stale slots and keep the active side in the saved choice.
 hooks.choose.push((s,p,ch,c)=>{
   if(!ch.commonDeck)return false;
   const i=p.deck.indexOf(c.id);
   if(i>=0)take(s,p,p.deck.splice(i,1)[0]);
   return true;
 });
 const dispatch=(s,p,q,key,except)=>{
   if(!s.constructed)return;
   for(const u of p.board){
     if(u===except||!alive(u)||u.commonBusy||!card(u.id)?.collectionRule)continue;
     const fn=passive(u)[key];if(!fn)continue;
     const old=s.source;
     u.commonBusy=true;s.source=sourceOf(u);
     try{fn(s,p,q,u)}finally{delete u.commonBusy;s.source=old}
   }
 };
 hooks.play.push((s,p,q,c,u)=>{
   dispatch(s,p,q,'playedCard',u);
   if(battlecry(c))dispatch(s,p,q,'cryPlayed',u);
   if(c.type==='spell')dispatch(s,q,p,'hostileSpell');
 });
 hooks.awaken.push((s,p,q,u)=>passive(u).wake?.(s,p,q,u));
 hooks.discard.push((s,p,q)=>dispatch(s,p,q,'discarded'));
 hooks.death.push((s,p,q)=>dispatch(s,p,q,'allyDied'));
 hooks.afterSummon.push((s,p,q,u)=>dispatch(s,p,q,'summoned',u));
 hooks.damage.push((s,t,n,source)=>{
   if(!s.constructed||t.uid<2||t.hp!==0||source?.side!==s.active||!source.id)return;
   const honor=effects[source.id]?.honor;
   if(honor&&!source.silenced)honor(s,s.p[source.side],s.p[1-source.side],entity(s,source.uid));
 });
 const due=(s,p,q,id,key)=>{
   const old=s.source;s.source={id,side:p.side,uid:p.uid};
   try{effects[id]?.[key]?.(s,p,q,null)}finally{s.source=old}
 };
 hooks.start.push((s,p,q)=>{
   if(p.commonWheel<=p.turns){delete p.commonWheel;q.hp=0}
   if(!p.commonLater?.length)return;
   const list=p.commonLater;delete p.commonLater;
   for(const id of list)due(s,p,q,id,'delayed');
 });
 hooks.rattle.push((s,p,q,u)=>{
   if(!u.silenced&&u.commonRecur)repeat(Math.min(u.commonRecur,openSlots(p)),()=>summon(s,p,u.id));
 });
 hooks.end.push((s,p,q)=>{
   if(!p.commonEnd?.length)return;
   const list=p.commonEnd;p.commonEnd=[];
   for(const entry of list){
     due(s,p,q,entry.id,'delayedEnd');
     if(--entry.turns>0)p.commonEnd.push(entry);
   }
 });
 hooks.skill.push((s,p,q)=>dispatch(s,p,q,'inspire'));
 hooks.draw.push((s,p,q)=>dispatch(s,p,q,'commonDraw'));
 hooks.attack.push((s,p,q,u)=>{if(u===p)dispatch(s,p,q,'commonHeroAttack')});
 hooks.weaponAttack.push((s,p,q,w)=>effects[w.id]?.commonHeroAttack?.(s,p,q,w));
}
