// 职业牌。卡名、费用、身材、关键字从对应的本地卡面目录读取。
{
 const play=(code,fn,target=null)=>reg(code,{play:fn,target}),death=(code,fn)=>reg(code,{death:fn});
 const repeat=(n,fn)=>{for(let i=0;i<n;i++)fn(i)};
 const many=(s,p,c,n)=>repeat(n,()=>summon(s,p,c));
 const all=(p,q)=>crew(p).concat(crew(q));
 const same=(u,v)=>u===v||card(u.id).tribes.length&&card(v.id).tribes.length&&
   (belongs(u,...card(v.id).tribes)||belongs(v,...card(u.id).tribes));
 const randomUnit=(s,n,fn=()=>true)=>pickOne(s,cards.filter(c=>c.hp&&c.cost===n&&fn(c)));
 const setStats=(u,a,h)=>{if(alive(u)){u.atk=a;u.hp=u.maxHp=h;u.tempAtk=0;u.enraged=false;u.tar=0}};
 const weakest=(s,q)=>{
   const arr=enemies(q),m=Math.min(...arr.map(u=>u.hp));
   return pickOne(s,arr.filter(u=>u.hp===m));
 };
 const selected=(s,arr,n)=>shuffle(arr.slice(),s).slice(0,n);
 const spray=(s,q,n,source=null,unitOnly=false)=>repeat(n,()=>damage(s,pickOne(s,unitOnly?crew(q):enemies(q)),1,source));
 const dredge=(s,p,pred)=>{
   if(!openSlots(p))return null;
   const id=pickOne(s,p.deck.filter(id=>pred(card(id))));if(!id)return null;
   p.deck.splice(p.deck.lastIndexOf(id),1);
   return summonFrom(s,p,'deck',card(id));
 };
 const spend=(p,n)=>{if(p.corpses<n)return false;p.corpses-=n;p.usedCorpses=(p.usedCorpses||0)+n;return true};
 const dupe=(s,p,u,rush=false)=>{
   if(!u)return null;
   const x=summon(s,p,card(u.id));if(!x)return null;
   const {uid,side}=x;Object.assign(x,u,{uid,side,fresh:true,attacks:0,ready:!!(u.haste||u.rush||rush),rush:!!(u.rush||rush)});
   return x;
 };
 const gainLife=(s,p,n)=>{
   if(!alive(p))return;p.maxHp+=n;p.hp+=n;p.hpChangeTurn=s.turn;
   log(s,'buff',p.side,nameOf(p)+'获得'+n+'点生命值',{target:p.uid,value:0,hp:n});
 };
 const decreaseArmor=(s,p,n)=>{
   const pay=Math.min(n,p.armor);if(!pay)return 0;p.armor-=pay;
   log(s,'armor',p.side,nameOf(p)+'消耗'+pay+'点护甲值',{target:p.uid,value:-pay});return pay;
 };
 const delayed=(p,kind,remain=1)=>{p.bTimers=[...(p.bTimers||[]),{kind,remain,turn:p.turns}]};
 const grave=(s,p,filter)=>pickOne(s,p.deaths.map(card).filter(filter));
 const sacred=(c)=>c.type==='spell'&&c.spellSchool==='HOLY';
 const rattleUnit=(c)=>c.hp&&effects[c.id]?.death;
 const edge=(i,p)=>i===0||i===p.hand.length;
 const leech=p=>({side:p.side,lifesteal:true});
 const foreign=(p,c)=>!c.jobs.includes('中立')&&!c.jobs.includes(p.job);
 const shuffleIn=(s,p,id,n=1,from)=>{repeat(n,()=>p.deck.push(id));shuffleDeck(s,p,n,from,1)};
 const healthChanged=(s,p)=>p.hpChangeTurn===s.turn;
 const mod2=(s,u)=>{if(alive(u)){buff(s,u,2,0);u.stealth=true}};

 // 圣骑士
 const recruit=token(2200,'白银之手新兵',1,1);
 const ghoul=token(2201,'脆弱的食尸鬼',1,1,['亡灵'],{haste:true,text:card(2050).text},1,{end:(s,p,q,u)=>destroy(s,u)});
 const miner=token(2202,'白银之手新兵',1,1,[],{text:'亡语：召唤一个1/1的脆弱的食尸鬼。'},1,{death:(s,p)=>summon(s,p,ghoul)});
 const tank=token(2203,'坦克',7,7,['机械'],{shield:true},7);
 const dragon=token(2204,'时序幼龙',3,5,['龙'],{guard:true},4);
 const small=token(2205,'小型元素',1,2,['元素'],{guard:true});
 const mid=token(2206,'中型元素',2,4,['元素'],{guard:true},3);
 const big=token(2207,'大型元素',4,8,['元素'],{guard:true},5);
 const defender=token(2208,'防御者',5,5,[],{guard:true},5);
 const pirate=token(2209,'海盗',5,5,['海盗'],{},5);
 token(2210,'绒绒虎',1,1,['野兽'],{rush:true,lifesteal:true,shield:true});
 const cup=(id,n)=>token(id,'神圣佳酿',0,0,[],{spellSchool:'HOLY',text:'使一个角色获得圣盾。（还剩'+n+'杯！）'},1,
   {target:'any',play:(s,p,q,t)=>{bubble(s,t);if(n>1)give(s,p,card(id+1))}});
 const second=cup(2211,2);cup(2212,1);
 play('TOY_881',(s,p,q,t)=>buff(s,t,2,3),(s,p,q)=>all(p,q).filter(v=>v.shield));
 play('VAC_916',(s,p,q,t)=>{bubble(s,t);give(s,p,second)},'any');
 play('DEEP_017',(s,p)=>many(s,p,miner,2),'space').text='召唤两个1/1并具有“亡语：召唤一个1/1的脆弱的食尸鬼”的白银之手新兵。';
 play('EDR_252',(s,p,q,t)=>{const a=t.side===p.side?3:1;setStats(t,a,a)},'unit');
 play('FIR_961',(s,p,q,t,c,u)=>{if(holds(p,x=>x.type==='spell'&&x.cost>=5)){bubble(s,u);u.lifesteal=true}});
 play('TIME_015',(s,p)=>{heal(s,p,3);bubble(s,p)});
 play('WORK_002',(s,p)=>crew(p).filter(u=>u.atk===1).forEach(u=>buff(s,u,1,1)));
 play('DINO_405',(s,p)=>delayed(p,'hatch'));
 play('RLK_922',(s,p,q,t)=>{buff(s,t,3,3);bubble(s,t);damage(s,p,sd(p,3))},'unit');
 play('TLC_441',(s,p,q,t)=>crew(p).filter(u=>same(u,t)).forEach(u=>buff(s,u,1,2)),'ally');
 reg('TOY_811');
 death('TIME_017',(s,p)=>summon(s,p,tank));
 play('TOY_716',(s,p)=>{summon(s,p,card(2009));crew(p).forEach(u=>buff(s,u,1,2))});
 reg('TTN_907',{end:(s,p,q,u)=>{if(!u.attacks&&u.bAttacked!==s.turn)draw(s,p,2)}});
 const extremes=(s,p,fn)=>{const n=fn(...p.deck.map(id=>card(id).cost));drawWhere(s,p,c=>c.cost===n)};
 reg('VAC_917',{play:(s,p)=>extremes(s,p,Math.min),death:(s,p)=>extremes(s,p,Math.max)});
 play('WORK_003',(s,p,q,t)=>{heal(s,t,4);many(s,p,recruit,3);draw(s,p,2)},'any');
 play('SCH_138',(s,p,q,t)=>{buff(s,t,8,8);t.noFace=true},'unit');
 play('TIME_700',(s,p)=>delayed(p,'dragon',3));
 play('TIME_043',(s,p,q,t)=>{if(t){setStats(t,8,8);t.noFace=true}},'ally');
 play('VAC_915',(s,p,q,t)=>{damage(s,t,sd(p,4));buff(s,pickOne(s,crew(p)),4,4)},'any');
 play('EDR_255',(s,p,q)=>{const n=sd(p,5);repeat(2,()=>damage(s,weakest(s,q),n,leech(p)))});
 play('FIR_941',(s,p)=>{const c=drawWhere(s,p,c=>c.hp);if(c){const x=summon(s,p,c);setStats(x,8,8);bubble(s,x)}});
 play('TOY_808',(s,p)=>delayed(p,'craft',3));
 death('TOY_812',(s,p)=>['shield','rush','guard'].forEach(key=>dredge(s,p,c=>c.hp&&c[key])));
 play('TSC_076',(s,p)=>[big,mid,small].forEach(c=>summon(s,p,c)),'space');
 reg('AV_339',{afterAttack:(s,p,q,u,t)=>{if(alive(u)&&t.uid>=2)summon(s,p,defender)}});
 reg('WW_366',{cost:(s,p)=>11-p.hand.length});
 reg('VAC_558',{target:'space',cost:(s,p)=>10-(p.bTargetSpells||0),play:(s,p)=>many(s,p,pirate,3)});
 reg('MIS_709',{cost:(s,p)=>p.bHoly===s.turn?1:4,target:'unit',play:(s,p,q,t)=>damage(s,t,sd(p,4),leech(p))});
 hooks.play.push((s,p,q,c,u,price,t)=>{
   if(sacred(c))p.bHoly=s.turn;
   if(c.type==='spell'&&t)p.bTargetSpells=(p.bTargetSpells||0)+1;
   if(u)u.bPlayed=s.turn;
 });
 hooks.attack.push((s,p,q,u)=>{u.bAttacked=s.turn});
 hooks.end.push((s,p,q)=>{
   if(!p.bTimers?.length)return;
   const left=[];
   for(const a of p.bTimers){
     if(a.kind==='hatch'&&a.turn===p.turns){left.push(a);continue}
     if(a.kind==='dragon')summon(s,p,dragon);
     if(a.kind==='sun')give(s,p,sun);
     if(a.kind==='craft')summon(s,p,randomUnit(s,6));
     if(a.kind==='hatch')crew(p).forEach(u=>buff(s,u,2,2));
     if(a.remain>1)left.push({...a,remain:a.remain-1});
   }
   p.bTimers=left;
 });

 // 死亡骑士
 const dog=token(2213,'恐惧猎犬',1,1,['亡灵','野兽'],{reborn:true});
 const pet=token(2214,'亡灵野兽',2,2,['亡灵','野兽'],{guard:true},2);
 const straw=token(2215,'亡灵',1,1,['亡灵'],{rush:true,text:'突袭。在回合结束时死亡。'},1,{eachEnd:(s,p,q,u)=>destroy(s,u)});
 const nightGhoul=token(2216,'食尸鬼',1,1,['亡灵']);
 const airlock=token(2217,'亡灵守卫',5,5,['亡灵'],{guard:true},5);
 const foot=token(2218,'复活的步兵',1,3,['亡灵'],{guard:true});
 const allCold=(p,q)=>[p,q,...all(p,q)].filter(t=>t.frozen);
 play('DINO_417',(s,p)=>crew(p).forEach(u=>{buff(s,u,1,0);u.rush=true;u.expire=true;if(u.fresh&&!u.attacks)u.ready=true}),'allies');
 reg('EDR_816',{end:(s,p,q,u)=>crew(p).forEach(v=>{if(v!==u)buff(s,v,1,0)})});
 play('TIME_611',(s,p,q,t)=>{damage(s,t,sd(p,3));selected(s,crew(q),2).forEach(u=>freeze(s,u))},'any');
 play('TOY_827',(s,p,q,t,c,u)=>{if(spend(p,5))dupe(s,p,u)});
 play('VAC_427',(s,p,q,t)=>{damage(s,t,sd(p,3));if(spend(p,3))p.bCone=(p.bCone||0)+1},'any');
 hooks.end.push((s,p)=>{if(p.bCone){repeat(p.bCone,()=>give(s,p,byCode('VAC_427')));p.bCone=0}});
 play('VAC_513',(s,p,q,t)=>{freeze(s,t);draw(s,p,allCold(p,q).length)},'any');
 death('VAC_514',(s,p)=>summon(s,p,dog));
 play('TIME_614',(s,p,q,t,c,u)=>{if(t)damage(s,t,6,u)},(s,p,q)=>healthChanged(s,p)?crew(q):[]);
 death('TLC_443',(s,p)=>summon(s,p,pet));
 reg('TOY_821',{spell:(s,p,q,u,c)=>{if(c.spellSchool==='FROST')u.reborn=true}});
 death('VAC_402',(s,p,q,u)=>selected(s,enemies(q),3).forEach(t=>{if(t.frozen)damage(s,t,5,u);else freeze(s,t)}));
 play('WW_368',(s,p)=>many(s,p,straw,4),'space');

 play('RLK_062',(s,p,q,t,c,u)=>repeat(2,()=>dupe(s,p,u)));
 play('TIME_616',(s,p)=>{const dead=p.deaths.map(card).filter(c=>hasType(c,'亡灵'));const n=Math.max(...dead.map(c=>c.cost));summonFrom(s,p,'grave',pickOne(s,dead.filter(c=>c.cost===n)))},'space');
 reg('TOY_824',{end:(s,p,q,u)=>spray(s,q,u.atk,u)});
 reg('VAC_429',{cost:(s,p)=>allCold(p,s.p[1-p.side]).length?1:4});
 play('VAC_445',(s,p,q)=>{
   const pack=[];repeat(5,()=>{const u=summon(s,p,nightGhoul);if(u)pack.push(u)});
   for(const u of pack)strike(s,u,pickOne(s,enemies(q)));
 },'space');
 play('WORK_028',(s,p,q)=>{const targets=all(p,q);targets.forEach(t=>t.reborn=true);targets.forEach(t=>destroy(s,t))});
 reg('WW_357',{end:(s,p)=>{gainCorpses(s,p,5)},start:(s,p)=>{if(spend(p,5))gainLife(s,p,5)}});
 play('YOG_513',(s,p,q,t)=>{buff(s,t,2,2);if(spend(p,5))dupe(s,p,t)},(s,p)=>crew(p).filter(u=>belongs(u,'亡灵')));
 play('GDB_113',(s,p)=>{const summonAndGrow=()=>{summon(s,p,airlock);gainLife(s,p,5)};summonAndGrow();if(spend(p,5))summonAndGrow()});
 const adjacent=(p,t)=>{const n=p.board.indexOf(t);return n<0?[]:[p.board[n-1],p.board[n+1]].filter(alive)};
 reg('JAM_004',{afterAttack:(s,p,q,u,t)=>adjacent(s.p[t.side],t).forEach(v=>damage(s,v,u.atk,u))});
 death('TLC_401',(s,p,q,u)=>selected(s,enemies(q),3).forEach(t=>damage(s,t,6,u)));
 death('WORK_010',(s,p)=>summon(s,p,randomUnit(s,8)));
 play('GDB_477',(s,p,q)=>{
   for(const side of [p,q]){
     const keep=shuffle(side.deck.map((id,i)=>({id,i})),s).sort((a,b)=>card(b.id).cost-card(a.id).cost).slice(0,8);
     side.deck=keep.sort((a,b)=>a.i-b.i).map(e=>e.id);
   }
 });
 play('RLK_506',(s,p)=>{const count=Math.min(p.corpses,6,openSlots(p));spend(p,count);many(s,p,foot,count)});
 play('RLK_741',(s,p,q,t,c,u)=>{gainCorpses(s,p,crew(q).length);all(p,q).forEach(v=>{if(v!==u)destroy(s,v)})});
 play('TLC_810',(s,p)=>{const a=dredge(s,p,rattleUnit),b=dredge(s,p,rattleUnit);if(a&&b)strike(s,a,b)});
 death('GDB_468',(s,p,q,u)=>summonFrom(s,p,'grave',grave(s,p,c=>!sameCard(c,u.id)&&rattleUnit(c))));
 reg('VAC_436');
 hooks.play.push((s,p,q,c,u)=>{if(u&&rattleUnit(c)&&has(p,'VAC_436'))u.reborn=true});
 reg('DINO_416');
 hooks.death.push((s,p)=>{for(const v of crew(p))if(is(v,'DINO_416')&&!v.reborn&&spend(p,3))v.reborn=true});
 reg('TIME_617');

 // 战士
 const croc=token(2220,'鳄鱼',2,3,['野兽'],{},2);
 const meal=token(2221,'主菜',0,4,[],{text:'亡语：从对手的牌库中召唤一个随从。'},2,{death:(s,p,q)=>dredge(s,q,c=>c.hp)});
 const warden=token(2222,'城防守卫',0,6,[],{guard:true,text:'嘲讽。受到伤害时获得+1攻击力。'},3,{hurt:(s,p,q,u)=>buff(s,u,1,0)});
 const tiger=token(2223,'老虎',5,5,['野兽'],{stealth:true},5);
 const cheese=token(2224,'芝士元素',6,9,['元素'],{},6);
 const wind=(s,p,q,n)=>all(p,q).forEach(u=>damage(s,u,n));
 const invader=(s,p,q,u)=>all(p,q).forEach(v=>{if(v!==u)damage(s,v,2,u)});
 play('EDR_531',(s,p,q,t)=>{destroy(s,t);armor(s,p,8)},'ally');
 play('BT_117',(s,p,q)=>{
   const targets=all(p,q),n=sd(p,1);
   if(!targets.length)return;
   for(let i=0;i<Math.max(...targets.map(u=>u.maxHp))+2;i++){
     wind(s,p,q,n);
     if(targets.some(t=>!alive(t))||targets.every(t=>t.immune))break;
   }
 });
 play('GDB_227',(s,p)=>{
   const spells=pool(p,c=>c.type==='spell'&&c.code!=='GDB_227');
   discover(s,p,spells);
   if(p.armor>=2){decreaseArmor(s,p,2);discover(s,p,spells)}
 });
 play('TIME_750',(s,p,q,t)=>{damage(s,t,sd(p,3));if(holds(p,c=>c.hp&&c.cost>=5))drawWhere(s,p,c=>c.hp)},'any');
 play('TIME_873',(s,p,q)=>{armor(s,p,10);many(s,q,croc,2)});
 reg('TLC_623',{end:(s,p,q,u)=>buff(s,pickOne(s,crew(p).filter(v=>v!==u&&v.hp<v.maxHp)),2,2)});
 play('TOY_605',(s,p)=>repeat(2,()=>drawWhere(s,p,c=>c.hp&&c.guard)));
 reg('TOY_907',{cost:(s,p)=>p.armor?2:0,play:(s,p)=>armor(s,p,6)});
 play('TLC_606',(s,p,q,t,c,u)=>{if(t){damage(s,t,2,u);if(!alive(t))armor(s,p,5)}},'enemy');
 play('TLC_620',(s,p,q,t)=>{armor(s,p,3);damage(s,t,sd(p,p.armor))},'enemy');
 reg('VAC_533',{can:(s,p,q)=>openSlots(q)>0,play:(s,p,q)=>summon(s,q,meal)});
 reg('EDR_459',{play:(s,p,q,t,c,u)=>crew(p).forEach(v=>{if(u!==v)damage(s,v,3,u)}),death:(s,p,q,u)=>crew(q).forEach(v=>damage(s,v,3,u))});
 play('EDR_468',(s,p,q,t,c,u)=>{if(t){damage(s,t,1,u);buff(s,t,4,0)}},'unit');
 reg('GDB_228',{cost:(s,p)=>4-crew(p).filter(u=>belongs(u,'德莱尼')).length,play:(s,p)=>draw(s,p,2)});
 reg('TLC_601',{can:(s,p)=>p.armor>0,play:(s,p,q)=>{const n=sd(p,1);repeat(decreaseArmor(s,p,5),()=>{wind(s,p,q,n);settle(s)})}});
 play('TLC_622',(s,p)=>many(s,p,warden,2),'space');
 play('VAC_341',(s,p,q,t)=>destroy(s,t),(s,p,q)=>crew(q).filter(u=>u.atk<=3));
 reg('WORK_023',{hurt:(s,p)=>armor(s,p,3)});
 reg('GDB_226',{play:(s,p,q,t,c,u)=>invader(s,p,q,u),death:invader,burst:invader});
 reg('TIME_715',{cost:(s,p)=>5-crew(s.p[1-p.side]).length,play:(s,p)=>draw(s,p,2)});
 play('TIME_871',(s,p,q,t,c,u)=>{const n=2*all(p,q).filter(v=>v.hp<v.maxHp).length;buff(s,u,n,n)});
 play('TIME_714',(s,p,q)=>crew(q).forEach(v=>{if(v.bPlayed===s.turn-1)destroy(s,v)}));
 play('TIME_870',(s,p,q)=>{dredge(s,p,c=>c.hp);summon(s,q,tiger)});
 play('TLC_624',(s,p)=>crew(p).filter(u=>u.hp<u.maxHp).forEach(u=>dupe(s,p,u,true)));
 play('TOY_602',(s,p)=>{
   const arr=p.hand.map((id,i)=>card(id).hp?cost(s,p,i):-1),price=Math.max(...arr);
   if(price<0)return;
   const i=pickOne(s,arr.map((val,i)=>val===price?i:-1).filter(i=>i>=0));
   const n=sd(p,5);damage(s,summonFrom(s,p,'hand',card(takeFromHand(p,i))),n);
 },'space');
 death('TOY_606',(s,p,q,u)=>spray(s,q,8,u,true));
 play('DINO_433',(s,p)=>[6,4,2].forEach(n=>summon(s,p,randomUnit(s,n,c=>c.guard))),'space');
 death('EDR_465',(s,p,q,u)=>repeat(p.deaths.filter(id=>sameCard(id,u.id)).length,()=>summon(s,p,pickOne(s,cards.filter(c=>c.hp&&hasType(c,'龙'))))));
 play('TIME_872',(s,p,q)=>repeat(openSlots(q),()=>summon(s,q,randomUnit(s,1))));
 reg('VAC_339',{end:(s,p,q,u)=>setStats(summon(s,p,cheese),u.atk,u.hp)});
 reg('EDR_471',{hurt:(s,p,q,u)=>{armor(s,p,1);buff(s,u,1,0)}});
 play('GDB_233',(s,p,q)=>{
   const batch=[];
   repeat(openSlots(p),()=>batch.push(summon(s,p,randomUnit(s,2))));
   batch.forEach(u=>strike(s,u,pickOne(s,enemies(q))));
 },'space');
 death('MIS_711',(s,p,q)=>shuffleIn(s,q,2002,3));

 // 恶魔猎手
 const slice=token(2230,'二次斩击',0,0,[],{text:'在本回合中，使你的英雄获得+2攻击力。'},1,{play:(s,p)=>tempAttack(s,p,2)});
 const airborne=token(2231,'空降海盗',1,1,['海盗'],{haste:true});
 const parachute=token(2232,'降落伞',0,0,[],{text:'抽到时施放。召唤一个1/1并具有冲锋的海盗。'},1,{castOnDraw:(s,p)=>summon(s,p,airborne),play:(s,p)=>summon(s,p,airborne)});
 const grub=token(2233,'异种虫幼体',2,1,['野兽'],{rush:true});
 const sting=token(2234,'格里什毒刺虫',0,0,[],{text:'造成2点伤害并召唤一只2/1并具有突袭的异种虫幼体。'},1,
   {target:'any',play:(s,p,q,t)=>{damage(s,t,sd(p,2));summon(s,p,grub)}});
 const imp=token(2235,'怒火狱犬',3,2,['恶魔'],{},2);
 const naga=token(2236,'督军',5,9,['纳迦'],{guard:true},6);
 const raptor=token(2237,'迅猛龙',2,1,['野兽'],{rush:true});
 const demon=c=>c.hp&&hasType(c,'恶魔');
 const queue=(p,kind)=>{p.bSigils=[...(p.bSigils||[]),kind]};
 hooks.start.push((s,p,q)=>{
   if(!p.bSigils?.length)return;
   for(const kind of p.bSigils){
     if(kind==='rift'){const n=sd(p,2);all(p,q).forEach(t=>damage(s,t,n))}
     if(kind==='fire')spray(s,q,sd(p,6)); // 法伤只增加总量，不增加单次伤害。
     if(kind==='pirate')many(s,p,airborne,2);
   }
   p.bSigils=[];
 });
 play('BT_175',(s,p)=>{tempAttack(s,p,2);give(s,p,slice)});
 play('VAC_933',(s,p)=>shuffleIn(s,p,parachute.id,6));
 play('BT_514',(s,p,q)=>{const n=sd(p,1);wind(s,p,q,n);settle(s);wind(s,p,q,n)});
 play('FIR_902',(s,p)=>queue(p,'fire'));
 reg('FIR_904',{spell:(s,p,q,u,c)=>{if(c.spellSchool==='FEL'){destroy(s,u);enemies(q).forEach(t=>damage(s,t,2,u))}}});
 play('TLC_901',(s,p,q,t)=>{const n=sd(p,3);all(p,q).filter(v=>same(v,t)).forEach(v=>damage(s,v,n))},'unit');
 play('TLC_902',(s,p)=>repeat(2,()=>give(s,p,sting)));
 play('TOY_643',(s,p,q,t,c,u,i)=>{
   const out=edge(i,p),options=pool(p,demon);
   repeat(2,()=>{if(out)discover(s,p,options);else give(s,p,pickOne(s,options))});
 });
 play('VAC_925',(s,p)=>queue(p,'pirate'));
 reg('VAC_927');
 play('WORK_014',(s,p,q,t)=>{damage(s,t,sd(p,4),leech(p));const x=pickOne(s,cards.filter(c=>demon(c)&&c.cost>=5));if(x){p.deck.push(x.id);deckArrival(s,p,1,'top','hidden')}},'unit');
 play('GDB_902',(s,p,q,t)=>{const n=sd(p,3);all(p,q).forEach(v=>{if(t!==v)damage(s,v,n)})},'unit');
 reg('TLC_840',{afterAttack:(s,p,q,u)=>{if(alive(u))damage(s,q,2,u)}});
 play('VAC_928',(s,p,q,t,c,u,i)=>{const out=edge(i,p);draw(s,p,3);if(!out)draw(s,q,3)});
 play('VAC_931',(s,p,q,t)=>{const n=Math.min(4,t.atk);tempAttack(s,t,-n);tempAttack(s,p,n)},'unit');
 play('DEEP_013',(s,p,q)=>{const n=sd(p,2);all(p,q).forEach(t=>damage(s,t,n));queue(p,'rift')});
 reg('MIS_911');
 reg('SC_009');
 play('TIME_443',(s,p,q)=>{
   const arr=[summon(s,p,imp),summon(s,p,imp)];
   if(!p.deck.some(id=>card(id).hp))arr.forEach(u=>strike(s,u,weakest(s,q)));
 },'space');
 play('TLC_633',(s,p,q,t,c,u)=>{if(t)damage(s,t,6,u)},(s,p,q)=>crew(q).filter(v=>card(v.id).tribes.length>0));
 play('TOY_640',(s,p,q,t,c,u,i)=>{ // 法伤只影响首段，溢出值不再加成。
   const src=edge(i,p)?leech(p):null,near=adjacent(s.p[t.side],t),hp=t.hp,n=damage(s,t,sd(p,5),src);
   if(n>hp)near.forEach(v=>damage(s,v,n-hp,src));
 },'unit');
 const lowHit=(s,p,q,u)=>damage(s,weakest(s,q),3,u);
 reg('TOY_642',{play:(s,p,q,t,c,u)=>lowHit(s,p,q,u),death:lowHit});
 const revivePair=(s,p,pred)=>{const c=grave(s,p,v=>rattleUnit(v)&&pred(v));if(c)many(s,p,c,2)};
 death('EDR_891',(s,p)=>revivePair(s,p,v=>v.cost<=4));
 play('TIME_021',(s,p,q,t,c,u,i)=>{if(edge(i,p))p.immuneUntilStart=true});
 reg('TLC_630',{hurt:(s,p)=>give(s,p,sting)});
 play('VAC_926',(s,p)=>repeat(2,()=>{const v=dredge(s,p,c=>c.hp);if(v)v.bDive=v.ready=v.rush=true}),'space');
 hooks.end.push((s,p)=>{
   const divers=crew(p).filter(u=>u.bDive);
   if(divers.length){
     p.board=p.board.filter(u=>!divers.includes(u));
     p.deck.push(...divers.map(u=>u.id));shuffleDeck(s,p,divers.length,'board',1);
   }
 });
 death('EDR_892',(s,p,q,u)=>revivePair(s,p,v=>!sameCard(v,u.id)&&v.cost>=5));
 reg('VAC_930',{afterAttack:(s,p)=>tempAttack(s,p,5)});
 death('BT_761',(s,p)=>summon(s,p,naga));
 reg('CS3_020');
 const bMixHand=(s,p)=>{
   const order=shuffle(p.hand.map((_,i)=>i),s);p.hand=order.map(i=>p.hand[i]);
   if(p.follow)p.follow=p.follow.map(x=>({...x,slot:order.indexOf(x.slot)}));
   if(p.tide)p.tide=order.map(i=>p.tide[i]);
 };
 reg('GDB_116',{play:(s,p,q,t,c,u,i)=>{if(edge(i,p))bMixHand(s,p)},burst:bMixHand});
 play('DINO_136',(s,p,q,t,c,u,i)=>{
   const out=edge(i,p);
   repeat(3,()=>{const v=summon(s,p,raptor);if(v&&out)v.attackImmune=true});
 },'space');
 hooks.attack.push((s,p,q,u,t)=>{
   for(const v of crew(p)){
     if(u===p){
       if(is(v,'MIS_911'))summon(s,p,v.id);
       if(is(v,'CS3_020')&&alive(t)&&alive(v)&&t.side===q.side)strike(s,v,t);
     }else{
       if(is(v,'SC_009'))damage(s,pickOne(s,enemies(q)),bZerg(card(u.id))?2:1,v);
       if(is(v,'VAC_927')&&belongs(u,'海盗'))tempAttack(s,p,1);
     }
   }
 });

 // 潜行者
 const dancer=token(2240,'舞者',1,1,[],{rush:true});
 const spider=token(2241,'蜘蛛',4,4,['野兽'],{stealth:true},4);
 const ninja=token(2242,'忍者',3,3,[],{stealth:true,text:'潜行。抽到时召唤。'},3,{castOnDraw:(s,p)=>summon(s,p,ninja)});
 const bear=token(2243,'玩具熊',3,3,['野兽'],{},3);
 const raffle=token(2244,'奖券',0,0,[],{text:'抽到时施放。召唤一个3/3的玩具熊。'},1,{castOnDraw:(s,p)=>summon(s,p,bear),play:(s,p)=>summon(s,p,bear)});
 const bounce=(s,p,t)=>{
   p.board.splice(p.board.indexOf(t),1);
   if(give(s,p,t.id,true,t.uid)&&is(t,'EDR_781'))repeat(2,()=>summon(s,p,randomUnit(s,2)));
 };
 const coin=card(2016);
 const knives=(s,p,q)=>{const n=sd(p,1);crew(q).forEach(v=>damage(s,v,n));draw(s,p)};
 const copyDraw=(s,p,q,n)=>{const i=p.hand.length;draw(s,p,n);for(const id of p.hand.slice(i))give(s,q,p===q?id:opponentCopy(id))};
 play('EDR_522',(s,p,q)=>copyDraw(s,q,p,2));
 play('ETC_076',(s,p,q,t)=>{bounce(s,p,t);setStats(summon(s,p,dancer),t.atk,t.hp)},'ally');
 play('TIME_039',(s,p,q)=>discover(s,p,q.hand,{z:'stealCopy'}));
 play('TOY_510',(s,p)=>{const c=drawWhere(s,p,c=>c.hp);if(hasType(c,'海盗'))give(s,p,coin)});
 play('TTN_922',(s,p)=>{if(p.hand.length){const n=Math.min(2,p.hand.length);repeat(n,()=>p.deck.push(takeFromHand(p,0)));shuffleDeck(s,p,n,'hand',1)}draw(s,p,3)});
 play('VAC_335',(s,p)=>{const a=generatedCards(p,c=>foreign(p,c)&&c.type==='spell'&&c.cost===1);repeat(2,()=>give(s,p,pickOne(s,a)))});
 play('CS3_005',(s,p,q,t,c)=>{if(q.lastCard)repeat(bCombos(p,c),()=>give(s,p,opponentCopy(q.lastCard)))});
 play('EDR_523',(s,p,q,t)=>{bounce(s,p,t);summon(s,p,spider)},'ally');
 play('EX1_129',knives);
 reg('GDB_870',{play:(s,p,q,t,c,u)=>{repeat(bCombos(p,c),()=>mod2(s,u))},burst:(s,p,q,u)=>mod2(s,u)});
 play('TLC_518',(s,p)=>shuffleIn(s,p,ninja.id,3));
 reg('TOY_505');
 hooks.afterSummon.push((s,p,q,u)=>{if(belongs(u,'海盗'))for(const v of crew(p))if(is(v,'TOY_505'))draw(s,p)});
 play('UNG_060',(s,p)=>copyDraw(s,p,p,1));
 play('VAC_460',(s,p,q,t,c)=>{damage(s,t,sd(p,2));if(c)give(s,p,coin)},'any');
 play('WW_416',(s,p)=>{for(const r of ['EPIC','RARE','COMMON'])give(s,p,pickOne(s,generatedCards(p,c=>foreign(p,c)&&c.rawRarity===r)))});
 play('AT_033',(s,p,q)=>{const arr=generatedCards(p,c=>c.jobs.includes(q.job));repeat(3,()=>give(s,p,pickOne(s,arr)))});
 death('DMF_514',(s,p)=>shuffleIn(s,p,raffle.id,3));
 play('EDR_521',(s,p,q)=>{
   const prices=q.hand.map((id,i)=>cost(s,q,i)),m=Math.min(...prices);
   give(s,p,opponentCopy(pickOne(s,q.hand.filter((id,i)=>prices[i]===m))));
 });
 for(const id of ['TOY_516','TIME_710'])play(id,(s,p,q,t,c,u)=>{repeat(bCombos(p,c),()=>dupe(s,p,u))});
 reg('TSC_085');
 hooks.attack.push((s,p,q,u)=>{if(u===p)for(const v of crew(p))if(is(v,'TSC_085'))drawWhere(s,p,c=>c.hp&&hasType(c,'海盗'))});
 play('BRM_008',(s,p,q,t,c,u)=>crew(q).filter(v=>v.hp===v.maxHp).forEach(v=>damage(s,v,2,u)));
 play('EDR_524',(s,p,q)=>{
   const id=pickOne(s,q.hand.filter(id=>p.hand.some(other=>sameCard(other,id))));
   if(id){takeFromHand(q,q.hand.indexOf(id));shuffleIn(s,q,id,1,'hand')}
 });
 reg('FIR_919',{cost:(s,p)=>4-p.played,death:(s,p)=>{p.bPhoenix=(p.bPhoenix||0)+1}});
 hooks.end.push((s,p,q)=>{for(const v of [p,q])if(v.bPhoenix){repeat(v.bPhoenix,()=>give(s,v,byCode('FIR_919')));v.bPhoenix=0}});
 play('MIS_903',(s,p,q,t,c)=>{draw(s,p,3);if(c)destroy(s,pickOne(s,crew(q)))});
 reg('TLC_522',{play:(s,p,q,t,c)=>{knives(s,p,q);repeat(bCombos(p,c),()=>{settle(s);knives(s,p,q)})},death:knives});
 play('TIME_712',(s,p,q,t,c)=>{destroy(s,t);if(c)summon(s,p,randomUnit(s,8))},'unit');
 reg('TOY_519',{target:'space',cost:(s,p)=>8-p.drawTurn,play:(s,p)=>repeat(2,()=>summon(s,p,randomUnit(s,4)))});
 reg('VAC_700',{cost:(s,p)=>8-p.history.filter(id=>foreign(p,card(id))).length,play:(s,p,q)=>selected(s,crew(q),2).forEach(v=>destroy(s,v))});

 // 持续法术、附加亡语和带后续结算的发现。
 play('TOY_826',(s,p,q)=>all(p,q).forEach(v=>{v.bThread=(v.bThread||0)+1}));
 play('TLC_477',(s,p,q,t)=>{buff(s,t,4,4);t.bPlesio=(t.bPlesio||0)+1},'ally');
 hooks.rattle.push((s,p,q,u)=>{
   if(u.bThread)repeat(u.bThread,()=>all(p,q).forEach(v=>damage(s,v,1,u)));
   if(u.bPlesio)repeat(u.bPlesio,()=>summon(s,p,randomUnit(s,4)));
 });
 play('GDB_478',(s,p)=>discover(s,p,pool(p,c=>rattleUnit(c)&&c.cost===3),{mode:'bReborn'}),'space');
 play('TLC_434',(s,p)=>{
   const options=pool(p,c=>c.hp&&hasType(c,'亡灵'));
   if(spend(p,5))selected(s,options,3).forEach(c=>give(s,p,c));
   else discover(s,p,options);
 });
 reg('RLK_744',{cost:(s,p)=>9-(p.usedCorpses||0)});
 play('TLC_439',(s,p,q)=>{
   const n=sd(p,2);crew(q).forEach(v=>damage(s,v,n));
   q.bTaxUnits=(q.bTaxTurn===s.turn+1?q.bTaxUnits||0:0)+2;
   q.bTaxTurn=s.turn+1;
 });
 play('TIME_716',(s,p,q)=>{
   q.bTaxAll=(q.bTaxTurn===s.turn+1?q.bTaxAll||0:0)+1;
   q.bTaxTurn=s.turn+1;
 });
 hooks.cost.push((s,p,c,price)=>p.bTaxTurn===s.turn?price+(p.bTaxAll||0)+(c.hp?p.bTaxUnits||0:0):price);
 hooks.end.push((s,p)=>{p.bTaxUnits=p.bTaxAll=0});
 play('RLK_730',(s,p,q)=>crew(q).forEach(v=>{v.bBoil=(v.bBoil||0)+1}));
 hooks.end.push((s,p,q)=>crew(q).forEach(v=>{if(v.bBoil)repeat(v.bBoil,()=>damage(s,v,2,leech(p)))}));
 const sun=token(2245,'防晒霜',0,0,[],{text:'使一个随从获得+1/+2。'},1,{target:'unit',play:(s,p,q,t)=>buff(s,t,1,2)});
 const fish=token(2246,'鱼人',2,1,['鱼人']);
 play('VAC_922',(s,p)=>delayed(p,'sun',3));
 play('TOY_882',(s,p)=>{drawWhere(s,p,c=>c.hp&&c.shield);drawWhere(s,p,c=>['VAC_922','TOY_808','TIME_700','GDB_140'].includes(c.code))});
 play('TIME_019',(s,p,q,t,c,u)=>{if(p.bTimers?.some(a=>a.kind!=='hatch')||p.ursol?.length||p.starAura>0)enemies(q).forEach(v=>damage(s,v,3,u))});
 play('DINO_424',(s,p)=>discover(s,p,pool(p,c=>c.hp&&c.rarity===3),{mode:'bLegend'}),'space');
 play('TLC_444',(s,p,q,t)=>repeat(3,()=>bonus(s,t)),'unit');
 death('TLC_240',(s,p)=>repeat(3,()=>bonus(s,summon(s,p,fish))));
 token(2247,'玩具队长塔林姆',1,1,[],{guard:true,text:'嘲讽。战吼：将一个随从的攻击力和生命值变为与本随从相同。'},1,
   {target:'unit',play:(s,p,q,t,c,u)=>setStats(t,u.atk,u.hp)});
 play('TOY_813',(s,p,q,t,c,u)=>setStats(t,u.atk,u.hp),'unit');
 play('EDR_455',(s,p)=>discover(s,p,p.deaths.map(card).filter(c=>hasType(c,'龙')),{mode:'bReturn'}),'space');
 reg('DINO_401',{afterAttack:(s,p,q,u,t)=>{if(t.uid>=2&&t.side===q.side&&alive(u))crew(q).forEach(v=>{if(t!==v)damage(s,v,u.atk,u)})}});
 play('GDB_229',(s,p,q,t,c,u)=>{u.bCharge=(u.bCharge||0)+1});
 play('GDB_232',(s,p,q,t,c,u)=>{u.bTransfer=(u.bTransfer||0)+1});
 hooks.play.push((s,p,q,c,u)=>{
   if(!u||!hasType(c,'德莱尼'))return;
   const times=p.bCharge||0;
   if(p.bTransfer)tempAttack(s,p,p.bTransfer*u.atk);
   p.bCharge=u.bCharge||0;p.bTransfer=u.bTransfer||0;
   repeat(times,()=>strike(s,u,pickOne(s,enemies(q))));
 });
 play('TLC_514',(s,p)=>discover(s,p,pool(p,c=>c.hp&&c.rarity===3),{mode:'bVendor'}));
 play('TOY_514',(s,p)=>discover(s,p,generatedCards(p,c=>c.type==='spell'&&foreign(p,c)),{mode:'bTea'}));
 hooks.choose.push((s,p,ch,c)=>{
   switch(ch.mode){
     case 'bReborn':{const v=summon(s,p,c);if(v)v.reborn=true;break}
     case 'bLegend':summon(s,p,modifyCard(c,{setAtk:10,setHp:10}));break;
     case 'bReturn':summonFrom(s,p,'grave',c);break;
     case 'bTea':give(s,p,c);give(s,p,c);break;
     case 'bVendor':{give(s,p,c);const rest=ch.ids.filter(id=>id!==c.id);p.deck.push(...rest);shuffleDeck(s,p,rest.length,'choice',1);break}
     default:return false;
   }
   return true;
 });
 reg('EDR_540');
 hooks.play.push((s,p,q,c,u)=>{
   if(!u||!p.history.slice(0,-1).some(prev=>sameCard(prev,c)))return;
   for(const v of crew(p))if(v!==u&&is(v,'EDR_540'))draw(s,p);
 });
 reg('EDR_781');

 // 与英雄攻击或装备交互。换武器时只替换原武器贡献的攻击力。
 const modifyWeapon=(s,p,atk,durability)=>{
   if(!p.weapon)return;
   if(s.active===p.side)p.atk=Math.max(0,p.atk+atk-p.weapon.atk);
   p.weapon={...p.weapon,atk,durability};
   log(s,'weapon',p.side,label(p)+p.weapon.name+'变为'+atk+'/'+durability,{target:p.uid,value:durability});
 };
 play('VAC_701',(s,p)=>modifyWeapon(s,p,3,3));
 reg('WORK_005',{can:(s,p)=>!!p.weapon,play:(s,p)=>modifyWeapon(s,p,p.weapon.atk+2,p.weapon.durability+2)});
 play('WORK_022',(s,p)=>{tempAttack(s,p,3);p.bArcTurn=s.turn});
 hooks.attack.push((s,p,q,u,t)=>{
   if(u===p&&p.bArcTurn===s.turn&&t.uid>=2)adjacent(q,t).forEach(v=>damage(s,v,u.atk,u));
 });
 reg('GDB_230',{flags:{alwaysImmuneAttacking:true},eachEnd:(s,p,q,u)=>setStats(u,u.hp,u.atk)});
 reg('GDB_235',{afterAttack:(s,p,q,u,t)=>{
   if(!alive(u))return;
   for(const v of crew(p))if(v.attacks&&!is(v,'GDB_235')){v.attacks--;v.ready=true}
 }});

 // 对手牌和牌库的选择不算“发现”，也不改变未选择牌的费用和先后顺序。
 const bChoice=(s,p,ids,mode,title)=>{
   if(!ids.length)return;
   const ch={side:p.side,ids,mode,title};
   if(s.sim)choose(s,ch,0);
   else if(s.choice)s.pending.push(ch);else s.choice=ch;
 };
 play('REV_507',(s,p)=>{tempAttack(s,p,3);bChoice(s,p,selected(s,p.hand,3),'bHand','选择一张手牌洗入牌库')});
 play('TLC_521',(s,p,q)=>bChoice(s,p,selected(s,q.deck,3),'bDeck','将一张牌置于敌方牌库顶'));
 hooks.choose.push((s,p,ch,c)=>{
   if(ch.mode==='bHand'){
     const i=p.hand.indexOf(c.id);if(i>=0)shuffleIn(s,p,takeFromHand(p,i),1,'hand');return true;
   }
   if(ch.mode==='bDeck'){
     const q=s.p[1-p.side],i=q.deck.lastIndexOf(c.id);
     if(i>=0){q.deck.push(q.deck.splice(i,1)[0]);deckArrival(s,q,1,'top',p.side?'hidden':'effect')}
     return true;
   }
   return false;
 });
 play('DEEP_022',(s,p)=>{
   for(const tribe of ['海盗','元素']){
     const c=pickOne(s,generatedCards(p,x=>x.hp&&foreign(p,x)&&hasType(x,tribe)));
     if(c)give(s,p,foilId(c.id));
   }
 });

 // 圣契、下一次减费和微缩。使用记录区分当前回合和整局的效果。
 const libram=c=>c.name.endsWith('圣契')&&c.type==='spell';
 const draeneiGuard=token(2248,'德莱尼',3,3,['德莱尼'],{shield:true},3);
 const cheaper=(s,p,n=1)=>{p.bLibram=(p.bLibram||0)+n};
 const tutor=(s,p)=>drawWhere(s,p,libram);
 reg('GDB_728',{play:tutor,burst:tutor});
 reg('GDB_721',{play:(s,p)=>cheaper(s,p),death:(s,p)=>cheaper(s,p)});
 play('BT_026',(s,p)=>cheaper(s,p,2));
 play('GDB_138',(s,p,q,t,c,u,i,price)=>{
   buff(s,t,3,3);
   if(!price)p.bRecast=(p.bRecast||0)+1;
 },'unit');
 play('GDB_139',(s,p,q,t,c,u,i,price)=>repeat(3,()=>{
   const x=summon(s,p,draeneiGuard);if(x&&!price)x.ready=x.rush=true;
 }),'space');
 const nextCard=(s,p,q,t,c,u)=>{u.bNext=(u.bNext||0)+2};
 token(2249,'沙箱恶霸',1,1,['海盗'],{text:'战吼：在本回合中，你的下一张牌法力值消耗减少（2）点。'},1,{play:nextCard});
 play('TOY_521',nextCard);
 play('WW_335',(s,p)=>{p.bHolyOff=(p.bHolyOff||0)+2});
 play('GDB_875',(s,p)=>{p.bComboOff=(p.bComboOff||0)+1});
 play('VAC_332',(s,p,q,t,c,u)=>{u.bForeign=(u.bForeign||0)+2});
 const comboCard=c=>c.mechanics?.includes('COMBO');
 const bCombos=(p,c)=>c?(p.bComet?2:1):0;
 hooks.cost.push((s,p,c,price)=>{
   if(libram(c))price-=p.bLibram||0;
   if(sacred(c))price-=p.bHolyOff||0;
   if(comboCard(c))price-=p.bComboOff||0;
   if(foreign(p,c))price-=p.bForeign||0;
   return price-(p.bNext||0);
 });
 hooks.play.push((s,p,q,c,u)=>{
   if(sacred(c))p.bHolyOff=0;
   if(comboCard(c)){p.bComboOff=0;if(c.hp)p.bComet=false}
   if(foreign(p,c))p.bForeign=0;
   if(u?.bForeign)p.bForeign=(p.bForeign||0)+u.bForeign;
   p.bNext=u?.bNext||0;
 });
 hooks.end.push((s,p)=>{
   p.bNext=0;
   if(p.bRecast){repeat(p.bRecast,()=>give(s,p,byCode('GDB_138')));p.bRecast=0}
 });
 play('EDR_457',(s,p)=>{
   if(!holds(p,c=>hasType(c,'龙')))return;
   equipWeapon(s,p,{name:'剑',atk:2,durability:2});
 });
 // 装备牌在引擎中统一替换、摧毁和扣耐久，避免武器触发施法效果。
 const holy=token(2250,'神圣元素',6,6,['元素'],{guard:true},6);
 const pirateShot=token(2251,'海盗',1,1,['海盗']);
 const wrenchDeath=(s,p,q)=>{
   const v=pickOne(s,crew(p).filter(v=>belongs(v,'机械')&&hasRattle(v)));
   if(v)rattle(s,p,q,v);
 };
 token(2252,'砰砰扳手',1,0,[],{type:'weapon',durability:1,text:'亡语：随机触发一个友方机械的亡语。'},1,{death:wrenchDeath});
 reg('TOY_604',{death:wrenchDeath});
 play('DMF_238',(s,p)=>summon(s,p,holy));
 reg('GDB_726',{play:(s,p)=>cheaper(s,p),death:(s,p)=>cheaper(s,p)});
 death('VAC_330',(s,p)=>give(s,p,coin));
 reg('DINO_408',{play:(s,p)=>{if(p.hand.length)shuffleIn(s,p,takeFromHand(p,0),1,'hand')},death:(s,p)=>draw(s,p,2)});
 play('EDR_812',(s,p)=>{
   const rune=card(p.lastCard)?.runeCost,w=p.weapon;
   if(w&&rune)modifyWeapon(s,p,w.atk+(rune.unholy?1:0),w.durability+(rune.blood?1:0));
 });
 const weaponHit={
   BT_018:(s,p)=>{give(s,p,pickOne(s,pool(p,c=>hasType(c,'鱼人'))))},
   VAC_921:(s,p)=>{give(s,p,sun)},
   EDR_253:(s,p)=>draw(s,p),
   TLC_478:(s,p,q)=>all(p,q).forEach(v=>damage(s,v,1)),
   WORK_016:(s,p)=>{damage(s,p,3)},
   EDR_842:(s,p,q,w,t)=>{if(t.side===q.side)damage(s,pickOne(s,enemies(q).filter(v=>v!==t)),p.atk)},
   TLC_833:(s,p)=>{summon(s,p,grub)},
   VAC_932:(s,p)=>!crew(p).some(v=>v.atk>=5),
   MIS_101:(s,p,q,w)=>{if(spend(p,3))w.durability++},
   TOY_522:(s,p,q)=>{const x=summon(s,p,pirateShot);if(x)strike(s,x,pickOne(s,enemies(q)))}
 };
 for(const code of Object.keys(weaponHit))reg(code);
 hooks.weaponAttack.push((s,p,q,w,t)=>weaponHit[card(w.id)?.code]?.(s,p,q,w,t));

 // 手牌与牌库的变化只写入对应的单张牌。
 const bSlots=(p,pred)=>p.hand.map((id,i)=>pred(card(id))?i:-1).filter(i=>i>=0);
 const bHand=(s,p,pred,patch)=>bSlots(p,pred).forEach(i=>modifyHand(s,p,i,patch));
 const bUnit=c=>c.hp>0;
 const bUnitBuff=(s,p,patch)=>{
   const i=pickOne(s,bSlots(p,bUnit));if(i!=null)modifyHand(s,p,i,patch);
 };
 const bUndead=c=>c.hp&&hasType(c,'亡灵');
 const bFel=c=>c.type==='spell'&&c.spellSchool==='FEL';
 const bZerg=c=>c.zerg||['SC_000','SC_011','SC_015','SC_019','SC_020','SC_021','SC_001','SC_002','SC_003','SC_008','SC_009','SC_010','SC_012','SC_018','SC_022','SC_023'].includes(c.code);
 const bRush=u=>{if(alive(u)){u.rush=true;if(!u.attacks)u.ready=true}};
 const bSelect=(id,title)=>token(id,title,0,0,[],{text:title},0);
 const shieldSide=bSelect(2500,'+3攻击力和圣盾'),healSide=bSelect(2501,'+3生命值和吸血');
 function bDecision(s,p,ids,mode,title,extra={}){
   if(!ids.length)return;
   const ch={side:p.side,ids,mode,title,...extra};
   if(['bBite','bSeeds','bThorn','bHolyChoice'].includes(mode)&&(p.aChooseBoth>0||p.aFortress===s.turn)){
     if(p.aFortress===s.turn)delete p.aFortress;else p.aChooseBoth--;
     ids.forEach((id,i)=>choose(s,{...ch},i));return;
   }
   if(s.sim)choose(s,ch,0);
   else if(s.choice)s.pending.push(ch);else s.choice=ch;
 }

 // 圣骑士
 play('DED_502',(s,p,q,t)=>{
   const atk=Math.max(0,t.atk-1),hp=Math.max(0,t.hp-1);
   setStats(t,1,1);bUnitBuff(s,p,{atk,hp});
 },'unit');
 play('DINO_404',(s,p,q,t,c,u)=>{if(kindredTimes(p,u.id))crew(p).filter(x=>x!==u).forEach(bRush)});
 play('EDR_257',(s,p,q,t,c,u)=>bDecision(s,p,[shieldSide.id,healSide.id],'bHolyChoice','选择一项强化',{target:u.uid}));
 play('GDB_137',(s,p,q,t,c,u,i,price)=>repeat(2,()=>drawModified(s,p,bUnit,price?null:{atk:2,hp:1})));
 reg('GDB_144');
 play('TIME_018',(s,p)=>{
   const list=pool(p,c=>sacred(c)&&c.code!=='TIME_018');
   if(list.length)repeat(2,()=>{const v=pickOne(s,list);give(s,p,v);heal(s,p,v.cost)});
 });
 play('TIME_706',(s,p)=>{if(!p.bSwapHand){p.bSwapHand=p.hand.slice();p.bSwapFollow=p.follow}p.follow=[];p.hand=(p.opening||[]).slice()});
 hooks.end.push((s,p)=>{if(p.bSwapHand){p.hand=p.bSwapHand.slice();p.follow=p.bSwapFollow||[];delete p.bSwapHand;delete p.bSwapFollow}});
 play('TLC_428',(s,p,q,t,c,u)=>{u.bFins=(u.bFins||0)+1;if(kindredTimes(p,u.id))u.bFinGuard=true});
 hooks.cost.push((s,p,c,price)=>c.hp&&hasType(c,'鱼人')?price-(p.bFins||0):price);
 hooks.play.push((s,p,q,c,u)=>{
   if(!u||!hasType(c,'鱼人'))return;
   if(p.bFinGuard)bubble(s,u);p.bFins=u.bFins||0;p.bFinGuard=!!u.bFinGuard;
 });
 reg('TOY_810');
 reg('GDB_231');
 hooks.weaponAttack.push((s,p,q,w)=>{
   if(is(w,'TOY_810'))bHand(s,p,bUnit,{atk:1,hp:1});
   if(is(w,'GDB_231'))bHand(s,p,c=>c.hp&&hasType(c,'德莱尼'),{atk:2});
 });
 const bPair=p=>pool(p,c=>c.hp&&c.cost<=5);
 play('WORK_001',(s,p)=>discover(s,p,bPair(p),{mode:'bPair',title:'发现第一张随从牌'}));
 hooks.choose.push((s,p,ch,c)=>{
   if(ch.mode==='bHolyChoice'){
     const t=entity(s,ch.target);if(!alive(t))return true;
     if(c.id===shieldSide.id){buff(s,t,3,0);bubble(s,t)}else{buff(s,t,0,3);t.lifesteal=true}
     return true;
   }
   if(ch.mode==='bPair'){
     if(!ch.first)discover(s,p,bPair(p),{mode:'bPair',first:c.id,title:'发现第二张随从牌'});
     else{
       const a=card(ch.first);
       give(s,p,modifyCard(a,{atk:c.atk,hp:c.hp}));give(s,p,modifyCard(c,{atk:a.atk,hp:a.hp}));
     }
     return true;
   }
   return false;
 });

 // 死亡骑士
 reg('EDR_815');
 hooks.afterSummon.push((s,p,q,u)=>{
   for(const v of crew(q))if(is(v,'EDR_815')&&alive(u)&&spend(q,2))damage(s,u,3,v);
 });
 const bBones=[10,20,30].map((n,i)=>bSelect(2502+i,'消耗'+n+'份残骸'));
 play('FIR_951',(s,p,q,t,c,u)=>bDecision(s,p,bBones.filter((v,i)=>p.corpses>=(i+1)*10).map(c=>c.id),'bBones','选择消耗的残骸数量',{target:u.uid}));
 reg('GDB_469');
 hooks.reborn.push((s,p,q,u,v)=>{
   for(const watcher of crew(p))if(watcher!==v&&is(watcher,'GDB_469')&&alive(v))dupe(s,p,v);
 });
 play('MIS_100',(s,p,q,t)=>{buff(s,t,-5,-5);bUnitBuff(s,p,{atk:5,hp:5})},'unit');
 hooks.death.push((s,p,q,u)=>{if(belongs(u,'亡灵'))p.bUndeadTurn=s.turn});
 play('RLK_116',(s,p)=>{if(p.bUndeadTurn>=s.turn-1)discover(s,p,pool(p,c=>c.runeCost?.unholy>0))});
 death('SC_002',(s,p)=>{
   p.bZergBoost=(p.bZergBoost||0)+1;
   for(const v of crew(p))if(bZerg(card(v.id)))buff(s,v,1,0);
 });
 hooks.summon.push((s,p,q,u)=>{if(p.bZergBoost&&bZerg(card(u.id)))buff(s,u,p.bZergBoost,0)});
 play('SC_018',(s,p,q,t,c,u)=>{
   const i=pickOne(s,bSlots(q,bUnit));if(i==null||!openSlots(q))return;
   const victim=summonFrom(s,q,'hand',takeFromHand(q,i));
   const team=crew(p).filter(v=>v!==u&&bZerg(card(v.id)));
   team.forEach(v=>v.reborn=true);
   for(const v of team)if(alive(v)&&alive(victim))strike(s,v,victim);
 });
 const ghostTime=token(2505,'影子',3,2,[],{},2);
 play('TIME_610',(s,p)=>repeat(4,()=>{const u=summon(s,p,ghostTime);if(u){bonus(s,u);bonus(s,u)}}),'space');
 death('TIME_613',(s,p)=>{
   const c=pickOne(s,cards.filter(c=>c.hp&&c.rarity===3));
   if(c)give(s,p,modifyCard(c,{cost:-1}));
 });
 play('TLC_432',(s,p,q,t,c,u)=>drawModified(s,p,v=>rattleUnit(v)&&v.cost<=3,kindredTimes(p,u.id)?{setCost:0}:null));
 play('TLC_440',(s,p,q,t)=>{const n=kindredTimes(p,byCode('TLC_440'));damage(s,t,sd(p,4));draw(s,p,1+n)},'any');
 play('TOY_823',(s,p,q,t,c,u)=>{
   const hasRune=k=>p.deck.some(id=>card(id).runeCost?.[k]>0);
   if(hasRune('blood'))u.lifesteal=true;
   if(hasRune('frost'))u.reborn=true;
   if(hasRune('unholy'))bRush(u);
 });
 const bUndeadBuff=(s,p)=>bHand(s,p,bUndead,{atk:2,hp:2});
 token(2506,'业余傀儡师',1,1,['亡灵'],{guard:true,text:'嘲讽。亡语：使你手牌中的亡灵牌获得+2/+2。'},1,{death:bUndeadBuff});
 reg('TOY_828',{death:bUndeadBuff});
 play('WORK_070',(s,p)=>discover(s,p,p.deck,{mode:'bRetrieve',title:'从牌库发现一张牌'}));
 hooks.choose.push((s,p,ch,c)=>{
   if(ch.mode==='bBones'){
     const u=entity(s,ch.target),n=(c.id-2501)*10;
     if(alive(u)&&spend(p,n))buff(s,u,n,n);
     return true;
   }
   if(ch.mode==='bRetrieve'){
     const i=p.deck.lastIndexOf(c.id);
     if(i>=0){p.deck.splice(i,1);give(s,p,c,true);if(spend(p,5))give(s,p,c)}
     return true;
   }
   return false;
 });

 // 战士
 reg('DINO_400');reg('TOY_651');reg('VAC_527');
 hooks.armor.push((s,p,q)=>{
   for(const u of crew(p)){
     if(!alive(u))continue;
     if(is(u,'TOY_651')&&u.bArmorTurn!==s.turn){u.bArmorTurn=s.turn;summon(s,p,u.id)}
     if(is(u,'DINO_400')){
       buff(s,u,2,2);strike(s,u,pickOne(s,crew(q)));
     }
   }
 });
 const bPack=(s,p,filter)=>{
   const set=generatedCards(p,c=>!c.generatedOnly&&filter(c));
   if(set.length)repeat(5,()=>give(s,p,modifyCard(pickOne(s,set),{temporary:true})));
 };
 play('MIS_705',(s,p)=>bPack(s,p,c=>c.guard&&c.hp));
 const bMech=c=>c.hp&&hasType(c,'机械');
 play('MIS_902',(s,p)=>{p.bMechOff=(p.bMechOff||0)+decreaseArmor(s,p,5)});
 hooks.cost.push((s,p,c,n)=>bMech(c)?n-(p.bMechOff||0):n);
 hooks.play.push((s,p,q,c)=>{if(bMech(c))p.bMechOff=0});
 play('TIME_034',(s,p,q)=>{
   const set=cards.filter(c=>c.type==='weapon'&&!c.generatedOnly);
   equipWeapon(s,p,modifyCard(pickOne(s,set),{atk:1,hp:1}));
   equipWeapon(s,q,pickOne(s,set));
 });
 reg('TLC_600',{target:'any',cost:(s,p)=>8-(kindred(p,byCode('TLC_600'))?2:0),
   play:(s,p,q,t,c,u)=>{kindredTimes(p,u.id);damage(s,t,5,u);armor(s,p,5)}});
 const bCannon=(s,p,q,t)=>{
   const copy=dupe(s,p,t);if(!copy)return;
   strike(s,copy,pickOne(s,enemies(q)));destroy(s,copy);
 };
 play('TOY_603',bCannon,(s,p)=>openSlots(p)?crew(p).filter(u=>belongs(u,'机械')):[]);
 play('TOY_607',(s,p,q)=>{
   const set=[];
   for(const id of p.deaths)if(bMech(card(id))&&card(id).cost>=5&&!set.some(old=>sameCard(old,id)))set.push(id);
   for(const u of selected(s,set,2).map(id=>summonFrom(s,p,'grave',id)))if(alive(u))strike(s,u,pickOne(s,enemies(q)));
 });
 const bDrink=n=>(s,p)=>{bUnitBuff(s,p,{atk:2,hp:1});if(n>1)give(s,p,2510-n)};
 for(const n of [2,1])token(2509-n,'腱力金杯',0,0,[],{text:'使你手牌中的一张随从牌获得+2/+1。（还剩'+n+'杯！）'},1,{play:bDrink(n)});
 play('VAC_338',bDrink(3));
 play('VAC_526',(s,p,q,t)=>{
   const hp=t.hp,over=damage(s,t,sd(p,7))-hp;
   if(over>0)bUnitBuff(s,p,{atk:over,hp:over});
 },'unit');
 play('VAC_528',(s,p)=>{
   const used=[];
   repeat(3,()=>{
     const c=drawWhere(s,p,c=>c.hp&&c.tribes.length&&!used.some(old=>sharesKind(old,c)));
     if(c)used.push(c);
   });
 });
 play('WORK_021',(s,p)=>bUnitBuff(s,p,{atk:4,hp:4,cost:bSlots(p,bUnit).length===1?-2:0}));

 // 恶魔猎手
 const bDrawSlots=(s,p,n)=>{
   const slots=[];
   repeat(n,()=>{const i=p.hand.length;draw(s,p);if(p.hand.length>i)slots.push(i)});
   return slots;
 };
 play('BT_601',(s,p,q,t,c,u,i)=>{
   const free=edge(i,p),list=bDrawSlots(s,p,3);
   if(free)list.forEach(j=>modifyHand(s,p,j,{cost:-3}));
 });
 hibernation.BT_934=hibernation.TOY_647=2;
 reg('BT_934');reg('TOY_647');
 hooks.awaken.push((s,p,q,u)=>{if(is(u,'BT_934'))spray(s,q,10,u)});
 hooks.end.push((s,p,q)=>{
   for(const u of p.board)if(present(u)&&u.dormant&&is(u,'TOY_647')){
     repeat(has(p,'TIME_064')?2:1,()=>enemies(q).forEach(v=>damage(s,v,3,u)));
   }
 });
 play('DINO_137',(s,p,q,t,c,u,i)=>[i-1,i].forEach(j=>modifyHand(s,p,j,{cost:-1})));
 play('DINO_138',(s,p,q,t,c,u)=>repeat(kindredTimes(p,u.id),()=>{
   const list=crew(q);
   for(const v of new Set([list[0],list.at(-1)]))if(v)damage(s,v,6,u);
 }));
 play('EDR_493',(s,p)=>{
   const set=cards.filter(c=>!c.generatedOnly&&demon(c));
   if(set.length)for(const i of bSlots(p,bUnit)){
     const c=card(p.hand[i]),v=pickOne(s,set);
     p.hand[i]=modifyCard(v,{setCost:c.cost,setAtk:c.atk,setHp:c.hp});
   }
 });
 death('EDR_890',(s,p)=>modifyHand(s,p,p.hand.length-1,{cost:-2}));
 play('FIR_952',(s,p)=>discover(s,p,pool(p,bFel),{mode:'bFel',title:'发现一张邪能法术牌'}));
 play('SC_015',(s,p)=>repeat(2,()=>drawModified(s,p,bZerg,{cost:-1})));
 reg('SC_022',{afterAttack:(s,p,q,u,t)=>{
   if(t.uid<2)return;
   const near=adjacent(q,t);if(near.length<2)near.push(q);
   near.forEach(v=>damage(s,v,u.atk,u));
 }});
 reg('TIME_022',{cost:s=>8-(s.p.some(owner=>owner.board.some(v=>v.dormant&&present(v)))?4:0)});
 play('TIME_441',(s,p,q)=>{
   const n=sd(p,4);selected(s,enemies(q),2).forEach(v=>damage(s,v,n));
 });
 reg('TIME_442',{target:'enemy',play:(s,p,q,t,c,u)=>{if(t){sleepUnit(t,10000);u.bPrison=t.uid}},
   death:(s,p,q,u)=>{const t=entity(s,u.bPrison);if(t?.dormant)awaken(s,t)}});
 play('TLC_903',(s,p,q,t,c,u)=>repeat(kindredTimes(p,u.id),()=>tempAttack(s,p,5)));
 death('TOY_641',(s,p)=>drawModified(s,p,demon,{cost:-2}));
 play('TOY_644',(s,p,q,t)=>sleepUnit(t,2),'unit');
 const bWindow=(s,p,q,t,c,u)=>{
   discover(s,p,pool(p,x=>demon(x)&&x.code!=='TOY_652'),{mode:'bWindow',title:'发现一张恶魔牌',
     pay:card(s.source.playedId||u.id).cost,a:u.atk,h:u.maxHp});
 };
 token(2509,'橱窗看客',1,1,['恶魔'],{text:byCode('TOY_652').text.replace('微缩','')},1,{play:bWindow});
 play('TOY_652',bWindow);
 death('WORK_015',(s,p)=>bUnitBuff(s,p,{cost:-6}));
 hooks.choose.push((s,p,ch,c)=>{
   if(ch.mode==='bFel'){give(s,p,c);bHand(s,p,bFel,{cost:-1});return true}
   if(ch.mode==='bWindow'){give(s,p,modifyCard(c,{setCost:ch.pay,setAtk:ch.a,setHp:ch.h}));return true}
   return false;
 });

 // 潜行者
 const bVenom=bSelect(2510,'本回合获得剧毒'),bSpikes=bSelect(2511,'亡语：对所有敌人造成2点伤害');
 reg('EDR_525',{play:(s,p)=>bDecision(s,p,[bVenom.id,bSpikes.id],'bThorn','选择武器效果'),
   death:(s,p,q,w)=>{if(w.bSpikes)enemies(q).forEach(v=>damage(s,v,2))}});
 hooks.end.push((s,p)=>{if(p.weapon?.bVenom){delete p.weapon.bVenom;delete p.weapon.poison}});
 play('EDR_527',(s,p,q)=>selected(s,q.deck,10-p.hand.length).forEach(id=>give(s,p,opponentCopy(id,{cost:-3}))));
 play('GDB_467',(s,p)=>{
   p.deck=p.deck.concat(p.hand).map(id=>modifyCard(id,{cost:-3}));shuffleDeck(s,p,p.hand.length,'hand',Number(!!p.hand.length));p.hand=[];p.follow=[];
 });
 play('GDB_881',(s,p,q,t)=>{damage(s,t,sd(p,3));bHand(s,p,comboCard,{cost:-1})},'unit');
 play('MIS_708',(s,p)=>bPack(s,p,c=>foreign(p,c)));
 play('TIME_001',(s,p,q)=>{
   const n=sd(p,2);repeat(3,()=>damage(s,pickOne(s,enemies(q)),n));
 });
 const bCopy=bSelect(2512,'获取一张复制'),bTax=bSelect(2513,'使其法力值消耗增加（2）点');
 play('TIME_036',(s,p,q)=>{
   const id=q.hand.at(-1);
   if(id)bDecision(s,p,[bCopy.id,bTax.id],'bInfo','检视「'+card(id).name+'」',{seen:id});
 });
 play('TIME_770',(s,p)=>{
   const slots=bDrawSlots(s,p,2);
   bDecision(s,p,slots.map(i=>p.hand[i]),'bFast','选择一张牌减费（2）点',{slots});
 });
 hooks.choose.push((s,p,ch,c)=>{
   if(ch.mode==='bThorn'){
     if(is(p.weapon,'EDR_525')){
       if(c.id===bVenom.id)p.weapon.poison=p.weapon.bVenom=true;
       else p.weapon.bSpikes=true;
     }
     return true;
   }
   if(ch.mode==='bInfo'){
     const q=s.p[1-p.side];
     if(c.id===bCopy.id)give(s,p,opponentCopy(ch.seen));else modifyHand(s,q,q.hand.length-1,{cost:2});
     return true;
   }
   if(ch.mode==='bFast'){
     const i=ch.slots.find(i=>p.hand[i]===c.id);if(i!=null)modifyHand(s,p,i,{cost:-2});
     return true;
   }
   return false;
 });
 play('TLC_516',(s,p,q,t,combo)=>{
   const c=pickOne(s,generatedCards(p,v=>v.type==='weapon'&&foreign(p,v)&&!v.generatedOnly));
   if(c)give(s,p,combo?modifyCard(c,{atk:2*bCombos(p,combo)}):c);
 });
 const bRaptor=token(2514,'喷毒龙',1,1,['野兽'],{stealth:true,poison:true});
 play('TLC_519',(s,p)=>many(s,p,bRaptor,1+kindredTimes(p,byCode('TLC_519'))),'space');
 reg('TOY_511');
 hooks.afterSummon.push((s,p,q,u)=>{
   if(s.bGoldBusy||!belongs(u,'海盗')||!alive(u))return;
   for(const w of crew(p))if(w!==u&&is(w,'TOY_511')){
     s.bGoldBusy=true;bCannon(s,p,q,u);delete s.bGoldBusy;
   }
 });
 reg('TOY_515');reg('WW_415');
 hooks.play.push((s,p,q,c,u,price)=>{
   if(u&&price===1)for(const v of crew(p)){
     if(v!==u&&is(v,'TOY_515'))give(s,p,modifyCard(c.xNatural||originalId(c),{setCost:0}));
   }
   if(sameCard(c,2016))for(const v of crew(p))if(is(v,'WW_415')){
     const gift=pickOne(s,generatedCards(p,x=>x.hp&&x.rarity===3&&foreign(p,x)&&!x.generatedOnly));
     if(gift)give(s,p,modifyCard(gift,{setCost:1}));
   }
 });
 play('WORK_004',(s,p)=>{
   const added=[];
   for(const job of jobs)if(job!==p.job){
     const c=pickOne(s,generatedCards(p,x=>x.jobs.includes(job)&&!x.jobs.includes(p.job)&&!x.generatedOnly));
     if(c)added.push(modifyCard(c,{setCost:1}));
   }
   p.deck.push(...added);shuffleDeck(s,p,added.length,'hidden',1);drawWhere(s,p,c=>added.includes(c.id));
 });

 // 亡语、击杀记录和每局持续生效的攻击力。
 reg('TOY_906',{hurt:(s,p)=>{
   const list=[2055,2071,2072,2074,2079,2162,2164,2210,2247,2249,2252,2300,2301,2302,2506,2509].filter(id=>card(id));
   repeat(2,()=>give(s,p,pickOne(s,list)));
 }});
 reg('EDR_819',{play:(s,p,q,t,c,u)=>{
   for(const x of all(p,q))if(x!==u&&alive(u)&&alive(x))strike(s,u,x);
 },death:(s,p,q,u)=>{for(const id of u.bKills||[])summon(s,p,id)}});
 hooks.attack.push((s,p,q,u,t)=>{
   if(is(u,'EDR_819')&&t.uid>=2&&!present(t))u.bKills=[...(u.bKills||[]),t.id];
 });
 const bApplyPirate=(s,p,q,u)=>{
   const n=(p.bPirateBoost||0)-(u.bPirateBoost||0);
   if(n>0&&alive(u)){buff(s,u,n,0);u.bPirateBoost=p.bPirateBoost}
 };
 death('VAC_426',(s,p,q)=>{
   p.bPirateBoost=(p.bPirateBoost||0)+1;
   crew(p).forEach(u=>bApplyPirate(s,p,q,u));
 });
 hooks.summon.push(bApplyPirate);
 hooks.awaken.push(bApplyPirate);
 play('MIS_102',(s,p)=>{
   const options=p.history.filter(id=>effects[id]?.death&&card(id).mechanics?.includes('DEATHRATTLE'));
   discover(s,p,options,{mode:'bRattle',title:'发现一张使用过的亡语牌'});
 });
 hooks.choose.push((s,p,ch,c)=>{
   if(ch.mode!=='bRattle')return false;
   give(s,p,c);
   const u={id:c.id,uid:s.next++,side:p.side,atk:c.atk,hp:c.hp,maxHp:c.hp,dead:true};
   if(c.type==='weapon')u.durability=c.durability;
   rattle(s,p,s.p[1-p.side],u);
   return true;
 });

 // 角色灌注、可交易牌与锻造。
 play('EDR_264',(s,p)=>{guard(s,summon(s,p,randomUnit(s,2)));imbue(s,p)});
 reg('EDR_451',{play:(s,p)=>imbue(s,p),death:(s,p)=>imbue(s,p)});
 play('TOY_880',(s,p,q,t,c,u)=>repeat(1+(card(s.source.playedId)?.trades||0),()=>dupe(s,p,u)));
 reg('VAC_337');
 hooks.draw.push((s,p,q,c)=>{if(c.code==='VAC_337')give(s,p,c)});
 play('YOG_502',(s,p,q)=>{
   if(card(s.source.id)?.forged)armor(s,p,3);
   const n=sd(p,p.armor);all(p,q).forEach(v=>damage(s,v,n));
 });
 const bBombBot=token(2520,'砰砰机器人',1,1,['机械'],{text:'亡语：随机对一个敌人造成1-4点伤害。'},1,
   {death:(s,p,q,u)=>damage(s,pickOne(s,enemies(q)),1+Math.floor(rng(s)*4),u)});
 death('TOY_908',(s,p)=>many(s,p,bBombBot,2));
 play('CORE_EDR_003',(s,p)=>drawWhere(s,p,c=>c.code==='RLK_506'||!['CORE_EDR_003','RLK_744','TLC_433'].includes(c.code)&&/消耗[^。；]*残骸/.test(c.text)));

 // 星港产出的五种组件。发射效果和战吼分别登记。
 const bComponent=(id,name,text,launch)=>token(id,name,2,1,['机械'],{text:'星舰组件。发射时，'+text,piece:true,terran:true},1,{launch});
 const bMarines=(s,p)=>many(s,p,2703,2);
 const bDock=[
   bComponent(2521,'维京战机','获得5点护甲值。',(s,p)=>armor(s,p,5)),
   bComponent(2522,'解放者','对所有敌方随从造成2点伤害。',(s,p,q,u)=>crew(q).forEach(v=>damage(s,v,2,u))),
   bComponent(2523,'铁鸦','获得2项随机额外效果。',(s,p,q,u)=>repeat(2,()=>bonus(s,u))),
   bComponent(2524,'女妖','随机对一个敌人造成3点伤害。',(s,p,q,u)=>damage(s,pickOne(s,enemies(q)),3,u)),
   bComponent(2525,'医疗运输机','召唤两个2/2并具有嘲讽的陆战队员。',bMarines)
 ];
 const bBuild=(s,p)=>summon(s,p,pickOne(s,bDock));
 const bLaunchDiscount=(s,p)=>{p.launchDiscount=(p.launchDiscount||0)+2};
 const bCapacitor=(s,p,q,u)=>{const n=crew(p).filter(v=>v!==u).length;buff(s,u,n,n)};
 const bYamato=(s,p,q)=>destroy(s,pickOne(s,crew(q)));
 play('SC_401',bLaunchDiscount);
 play('SC_403',bBuild,'space');
 play('SC_404',(s,p)=>{bMarines(s,p);bLaunchDiscount(s,p)});
 reg('SC_405',{flags:{piece:true},play:(s,p,q,t,c,u)=>bCapacitor(s,p,q,u),launch:bCapacitor});
 reg('SC_406',{flags:{piece:true},play:bYamato,launch:bYamato});
 play('SC_408',(s,p,q)=>{
   if(!building(p)||!q.hand.length)return;
   const prices=q.hand.map((_,i)=>cost(s,q,i)),min=Math.min(...prices);
   const i=pickOne(s,prices.map((v,i)=>v===min?i:-1).filter(i=>i>=0)),id=takeFromHand(q,i);
   publicLoss(s,q,id,'摧毁','手牌');
 });
 play('SC_410',(s,p)=>{repeat(2,()=>drawWhere(s,p,v=>v.terran));bBuild(s,p)});
 play('SC_411',(s,p,q,t)=>{damage(s,t,sd(p,2));armor(s,p,2);bLaunchDiscount(s,p)},'any');
 play('SC_414',(s,p,q,t,c,u)=>{
   damage(s,t,5,u);repeat(p.launched?.length||0,()=>damage(s,pickOne(s,enemies(q)),5,u));
 },'any');
 reg('GDB_105',{flags:{piece:true}});
 reg('GDB_110',{flags:{piece:true},afterAttack:(s,p,q,u)=>crew(p).filter(v=>v!==u).forEach(v=>buff(s,v,1,0))});
 reg('GDB_106',{flags:{piece:true},burst:(s,p,q)=>{const t=pickOne(s,crew(p).filter(hasRattle));if(t)rattle(s,p,q,t)}});
 reg('GDB_112',{flags:{piece:true},death:(s,p,q,u)=>summon(s,p,randomUnit(s,Math.min(u.atk,10)))});
 play('GDB_476',(s,p,q,t)=>{
   const x=building(p)?pickOne(s,adjacent(s.p[t.side],t)):null;
   destroy(s,t);destroy(s,x);
 },'unit');
 play('GDB_474',(s,p)=>{const ship=building(p),slots=bDrawSlots(s,p,2);if(ship)for(const i of slots)modifyHand(s,p,i,{cost:-2})});
 const bForeignParts=p=>generatedCards(p,c=>c.piece&&foreign(p,c));
 play('GDB_876',(s,p)=>give(s,p,pickOne(s,bForeignParts(p))));
 play('GDB_102',(s,p)=>discover(s,p,bForeignParts(p).map(c=>modifyCard(c,{cost:-1}))));
 reg('GDB_465',{cost:(s,p)=>building(p)?1:3,target:(s,p,q)=>[p,q,...all(p,q)].filter(v=>v.hp===v.maxHp),
   play:(s,p,q,t)=>damage(s,t,sd(p,5))});
 reg('GDB_466',{flags:{piece:true},launch:(s,p,q,u)=>dupe(s,p,u)});

 // 地标只在启用时生效。地标形态保留各自的耐久与冷却。
 const bDragonEgg=token(2526,'恐怖的龙蛋',0,2,[],{text:'亡语：召唤孵化的龙。'},1,{death:(s,p,q,u)=>{
   if(u.bDragon)summon(s,p,u.bDragon);
 }});
 play('EDR_454',(s,p,q,t)=>{const x=summon(s,p,bDragonEgg);if(x)x.bDragon=t.id},
   (s,p,q,u)=>roomForLocationEffect(p,u)?crew(p).filter(v=>belongs(v,'龙')):[]);
 play('DEEP_019',(s,p,q,t)=>{
   const v=summon(s,p,t.id,1);if(!v)return;
   const {uid,side}=v;
   Object.assign(v,t,{uid,side,fresh:true,ready:false,attacks:0,dormant:true,wakeTurns:1});
 },(s,p,q,u)=>roomForLocationEffect(p,u)?all(p,q).filter(v=>v.hp<v.maxHp):[]);
 const bGnome=(s,p,q,t,c,u)=>{
   buff(s,t,2,1);
   // Removing a charge with another card does not advance this effect.
   const form=card(u.id),stage=form.faceCode||form.code;
   if(stage!=='TIME_044')t.bSpread=[...(t.bSpread||[]),{gnome:true}];
   if(stage==='TIME_044t2')bubble(s,t);
   else if(u.hp)u.id=stage==='TIME_044'?2527:2528;
 };
 for(const k of ['TIME_044','TIME_044t1','TIME_044t2'])play(k,bGnome,'unit');
 token(2527,'现在的诺莫瑞根',0,0,[],{type:'location',durability:3,text:'使一个随从获得+2/+1和“亡语：对敌方英雄造成2点伤害。”推进到未来！'},2,{target:'unit',play:bGnome});
 token(2528,'未来的诺莫瑞根',0,0,[],{type:'location',durability:3,text:'使一个随从获得+2/+1，圣盾和“亡语：对敌方英雄造成2点伤害。”'},2,{target:'unit',play:bGnome});
 const bCastle=token(2529,'圣沙泽尔',0,0,[],{type:'location',durability:8,text:'使一个友方随从获得等同于本随从攻击力的攻击力和突袭，变回随从。'},5,
   {target:'ally',play:(s,p,q,t,c,u)=>{
     buff(s,t,u.bSandAtk??3,0);bRush(t);
     if(u.hp>0){
       u.id=byCode('VAC_923').id;delete u.location;delete u.cooldown;
       u.atk=u.bSandAtk??3;u.rush=true;u.fresh=true;u.ready=true;u.attacks=0;
     }
   }});
 reg('VAC_923t',effects[bCastle.id]);
 reg('VAC_923',{afterAttack:(s,p,q,u)=>{
   if(!alive(u))return;
   u.location=true;u.id=bCastle.id;u.bSandAtk=u.atk;u.atk=0;u.ready=false;u.cooldown=0;
 }});
 reg('SC_000',{play:(s,p)=>give(s,p,byCode('SC_010')),death:(s,p)=>{
   p.bZergRush=s.turn;
   for(const v of crew(p))if(bZerg(card(v.id))&&!v.rush){v.bPoolRush=true;bRush(v)}
 }});
 hooks.summon.push((s,p,q,u)=>{if(p.bZergRush===s.turn&&bZerg(card(u.id))&&!u.rush){u.bPoolRush=true;bRush(u)}});
 hooks.end.push((s,p,q)=>{for(const v of all(p,q))if(v.bPoolRush){delete v.bPoolRush;v.rush=false}});
 play('VAC_425',(s,p)=>spray(s,s.p[1-p.side],3));
 hooks.death.push((s,p)=>locations(p).forEach(v=>{if(is(v,'VAC_425'))openLocation(s,v)}));
 play('VAC_929',(s,p)=>many(s,p,airborne,2),'space');
 hooks.attack.push((s,p,q,u)=>{if(u===p)locations(p).forEach(v=>{if(is(v,'VAC_929'))openLocation(s,v)})});
 play('TOY_512',(s,p)=>{p.bCrystal=s.turn});
 hooks.summon.push((s,p,q,u)=>{if(p.bCrystal===s.turn){delete p.bCrystal;setStats(u,4,4)}});

 // 单张已取牌的位置标记，避免把原本持有的同名牌当成地图或小屋所选。
 const bMark=(s,p,i,info)=>followCard(s,p,i,{bMap:true,...info});
 play('VAC_334',(s,p,q,t,c,u)=>{
   const i=p.hand.length;draw(s,p);if(p.hand.length>i&&u.hp>0)bMark(s,p,i,{loc:u.uid});
 });
 const bMap=(code,fn,deck=false)=>play(code,(s,p)=>discover(s,p,deck?p.deck:pool(p,fn),
    {mode:'bMap',deck,title:'发现一张牌，本回合打出后可再选一张'}));
 bMap('TLC_442',v=>v.hp&&hasType(v,'鱼人'));
 bMap('TLC_435',v=>v.runeCost?.frost>0);
 bMap('TLC_900',bFel);
 bMap('TLC_515',null,true);
 hooks.choose.push((s,p,ch,c)=>{
   if(ch.mode!=='bMap'&&ch.mode!=='bMap2')return false;
   if(ch.deck){const i=p.deck.lastIndexOf(c.id);if(i<0)return true;p.deck.splice(i,1)}
   const at=p.hand.length;
   if(give(s,p,c,ch.deck)&&p.hand.length>at&&ch.mode==='bMap')bMark(s,p,at,{others:ch.ids.filter(id=>id!==c.id),deck:ch.deck});
   return true;
 });
 hooks.play.push((s,p,q,c,u,price,t,index,followed)=>{
   for(const {kind:mark} of followed||[]){
     if(!mark?.bMap)continue;
     if(mark.loc!=null)openLocation(s,entity(s,mark.loc));
     else bDecision(s,p,mark.others.filter(id=>!mark.deck||p.deck.includes(id)),'bMap2','从余下的牌中选一张',{deck:mark.deck});
   }
 });
 hooks.end.push((s,p)=>{if(p.follow)p.follow=p.follow.filter(x=>!x.kind?.bMap)});
 play('GDB_462',(s,p)=>{
   const n=card(s.source.id)?.handActive?2:1;
   repeat(n,()=>discover(s,p,pool(p,c=>c.hp&&hasType(c,'德莱尼'))));
 });
 play('GDB_475',(s,p,q,t)=>{guard(s,t);t.lifesteal=true;if(card(s.source.id)?.handActive)t.reborn=true},'unit');
 const bOriginal=(p,c)=>isStarting(p,c);
 play('EDR_251',(s,p)=>{for(const own of [true,false])drawWhere(s,p,c=>c.type==='spell'&&bOriginal(p,c)===own)});
 play('EDR_256',(s,p,q,t,c,u)=>{if(drawWhere(s,p,v=>!bOriginal(p,v)))buff(s,u,2,2)});

 // 传播既有亡语，保存附加效果而非场上对象引用。
 play('ETC_424',(s,p,q,t)=>{
   if(!hasRattle(t))return;
   const extra=[...(t.bSpread||[])];
   if(passive(t).death)extra.push({id:t.id,parts:t.ship?t.parts.slice():null,dragon:t.bDragon,prison:t.bPrison,kills:t.bKills});
   for(const id of t.magnets||[])if(effects[id]?.death)extra.push({id});
   for(const v of adjacent(s.p[t.side],t)){
     v.bSpread=[...(v.bSpread||[]),...extra];
     for(const k of ['bThread','bPlesio','drawDeath','vines','aSpirit'])if(t[k])v[k]=(v[k]||0)+t[k];
     if(t.plants)v.plants=true;
   }
 },'unit');
 hooks.rattle.push((s,p,q,u)=>{
   for(const x of u.bSpread||[]){
     if(x.gnome){damage(s,q,2,u);continue}
     if(x.spell){playFree(s,p,x.spell);continue}
     const v={...u,id:x.id,bDragon:x.dragon,bPrison:x.prison,bKills:x.kills,bSpread:null};
     if(x.parts){v.ship=true;v.parts=x.parts}else{delete v.ship;delete v.parts}
     passive(v).death?.(s,p,q,v);
   }
 });

 // 乘务员沿连续相邻位置从手牌召唤。空位不足时保留其余手牌。
 const bCrewPlay=(s,p,q,t,c,u,i)=>{
   if(i<0||u.bCrewCalled)return;u.bCrewCalled=true;
   for(const direction of [-1,1]){
     let index=i+(direction===-1?-1:0);
     while(openSlots(p)&&card(p.hand[index])?.bCrew){
       summonFrom(s,p,'hand',takeFromHand(p,index));
       if(direction===-1){i--;index--}
     }
   }
 };
 const bCrewKeys=['shield','guard','rush','windfury','elusive','poison','lifesteal','reborn'];
 const bCrewCards=['引擎','战术','火力','舰桥','通信','科研','医疗','运营'].map((name,i)=>
   token(2530+i,name+'组乘务员',4,4,['德莱尼'],{bCrew:true,[bCrewKeys[i]]:true,text:words[bCrewKeys[i]]+'。战吼：召唤所有接邻的乘务员。'},4,{play:bCrewPlay}));
 const bMate=(s,p)=>give(s,p,pickOne(s,bCrewCards));
 reg('GDB_117',{play:(s,p)=>{p.deck.push(...bCrewCards.map(c=>c.id));shuffleDeck(s,p,bCrewCards.length,'effect',1)},
    death:(s,p)=>repeat(2,()=>drawWhere(s,p,c=>c.bCrew))});
 play('GDB_119',(s,p)=>{
   bMate(s,p);give(s,p,pickOne(s,cards.filter(c=>!c.generatedOnly&&demon(c)&&c.cost<=3)));bMate(s,p);
 });
 reg('GDB_471',{end:bMate});
 play('GDB_473',(s,p,q,t)=>{damage(s,t,sd(p,2));bMate(s,p)},'any');

 // 黑暗之赐的选择与后续判定。
 const bDark=p=>holds(p,c=>c.hp&&c.darkGift);
 const bDarkDragon=token(2538,'幼龙',4,4,['龙'],{guard:true},4);
 play('EDR_811',(s,p)=>discover(s,p,pool(p,bUndead),{mode:'bDarkUndead'}));
 play('FIR_900',(s,p)=>darkDiscover(s,p,pool(p,bUnit),{mode:'bCremate'}));
 play('FIR_901',(s,p)=>{if(bDark(p))many(s,p,bDarkDragon,2)});
 play('EDR_456',(s,p)=>{if(holds(p,c=>c.hp&&hasType(c,'龙')))darkDiscover(s,p,pool(p,c=>c.hp&&hasType(c,'龙')))});
 play('FIR_939',(s,p,q,t)=>{
   damage(s,t,sd(p,2));darkDiscover(s,p,generatedCards(p,c=>c.hp&&!c.generatedOnly&&c.jobs.includes('战士')));
 },'any');
 play('FIR_956',(s,p)=>{if(bDark(p)){armor(s,p,6);tempAttack(s,p,3)}});
 play('EDR_882',(s,p)=>darkDiscover(s,p,pool(p,c=>demon(c)&&c.cost>=5),{mode:'bDarkDemon'}));
 play('EDR_528',(s,p,q,t,c)=>discover(s,p,q.deck.filter(id=>card(id).hp),{mode:'bDarkCopy',combo:c}));
 play('FIR_920',(s,p)=>darkDiscover(s,p,pool(p,c=>c.hp&&(comboCard(c)||c.stealth||c.mechanics?.includes('BATTLECRY')))));
 play('FIR_922',(s,p)=>{if(p.weapon&&bDark(p))modifyWeapon(s,p,p.weapon.atk+3,p.weapon.durability)});
 hooks.choose.push((s,p,ch,c)=>{
   if(ch.mode==='bDarkUndead'){give(s,p,spend(p,2)?darkGift(s,c):c);return true}
   if(ch.mode==='bDarkCopy'){give(s,p,opponentCopy(ch.combo?darkGift(s,c):c));return true}
   if(ch.mode==='bCremate'){give(s,p,modifyCard(c,{cost:-2}));return true}
   if(ch.mode==='bDarkDemon'){
     const rest=ch.ids.filter(id=>id!==c.id);
     if(rest.length){p.deck.push(...rest);shuffleDeck(s,p,rest.length,'choice',1)}
     give(s,p,c);return true;
   }
   return false;
 });

 // 赠礼与连击、洗牌和免费重放。
 const bBackstab=token(2539,'背刺',0,0,[],{text:'对一个未受伤的随从造成2点伤害。'},0,
   {target:(s,p,q)=>all(p,q).filter(v=>v.hp===v.maxHp),play:(s,p,q,t)=>damage(s,t,sd(p,2))});
 const bPoison=token(2540,'致命药膏',0,0,[],{text:'使你的武器获得+2攻击力。'},1,
   {can:(s,p)=>!!p.weapon,play:(s,p)=>{if(p.weapon)modifyWeapon(s,p,p.weapon.atk+2,p.weapon.durability)}});
 play('GIFT_09',(s,p)=>discover(s,p,[bBackstab,bPoison,byCode('EX1_129')].map(c=>modifyCard(c,{temporary:true}))));
 play('GDB_472',(s,p,q,t,c)=>{repeat(bCombos(p,c),()=>give(s,p,bBackstab))});
 play('TTN_726',(s,p,q,t)=>{s.tarSplash=(s.tarSplash||0)+1;damage(s,t,sd(p,1))},'any');
 hooks.shuffled.push((s,p)=>{p.bShuffleCount=(p.bShuffleCount||0)+1});
 play('TLC_517',(s,p,q,t)=>damage(s,t,sd(p,1+(p.bShuffleCount||0))),'unit');
 reg('TLC_520',{cost:(s,p)=>6-(p.bShuffleCount||0)});
 play('VAC_333',(s,p)=>{
   const id=p.history.slice().reverse().find(id=>card(id).code!=='VAC_333'&&foreign(p,card(id)));
   if(id)playFree(s,p,id);
 });
 const bChest=token(2541,'永恒宝箱',0,8,[],{text:'亡语：用幸运币填满对手的手牌。'},1,
   {death:(s,p,q)=>repeat(10-q.hand.length,()=>give(s,q,2016))});
 play('TIME_713',(s,p,q)=>summon(s,q,bChest));
 reg('TLC_430',{end:(s,p,q,u)=>{const id=pickOne(s,(p.turnCards||[]).filter(id=>sacred(card(id))));if(id)playFree(s,p,id,false,u)}});
 play('TLC_438',(s,p,q,t,c,u)=>{
   const id=pickOne(s,p.deck.filter(id=>card(id).type==='spell'&&card(id).cost<=2));
   if(id!=null){p.deck.splice(p.deck.lastIndexOf(id),1);playFree(s,p,id,false,u)}
 });

 play('GDB_873',(s,p)=>{p.bComet=true;discover(s,p,pool(p,c=>c.hp&&comboCard(c)))});
 // 由当前存活的光环来源重算。离场、沉默和发射都会重新校正。
 reg('SC_412');
 play('SC_011',(s,p)=>{p.bCreep=[...(p.bCreep||[]),p.turns+3]});
 const bCombatAura=p=>{
   const active=crew(p),flames=active.filter(u=>is(u,'SC_412')),evolved=!!p.launched?.length;
   const creep=p.bCreep?.filter(n=>p.turns<n).length||0;
   for(const v of active){
     const others=flames.length-(is(v,'SC_412')?1:0),swarm=creep&&bZerg(card(v.id))?creep:0;
     const add=others*(evolved?2:1)+swarm;
     const next=Math.max(0,v.atk-(v.bFire||0)+add);
     if(v.atk!==next)v.atk=next;
     if(add)v.bFire=add;else if(v.bFire)delete v.bFire;
     if(others&&evolved||swarm){
       if(!v.rush){v.bFireRush=true;bRush(v)}
     }else if(v.bFireRush){
       delete v.bFireRush;v.rush=false;if(v.fresh&&!v.haste)v.ready=false;
     }
   }
 };
 hooks.step.push(s=>s.p.forEach(bCombatAura));
 hooks.summon.push((s,p)=>bCombatAura(p));
 hooks.death.push((s,p)=>bCombatAura(p));
 hooks.end.push((s,p)=>{if(p.bCreep)p.bCreep=p.bCreep.filter(n=>p.turns+1<n)});

 // 一回合的临时异虫变形只影响仍在手中的幼虫。
 const bLarva=token(2542,'幼虫',1,1,[],{bLarva:true,zerg:true,text:'在手牌中，每个回合变为随机异虫随从。'});
 reg('SC_003',{end:(s,p)=>give(s,p,bLarva)});
 const bZergForms=['SC_002','SC_003','SC_008','SC_009','SC_010','SC_012','SC_018','SC_022','SC_023'].map((code,i)=>{
   const c=byCode(code);
   return token(2543+i,c.name,c.atk,c.hp,c.tribes,{...c,id:2543+i,bLarva:true,zerg:true,playable:true},c.cost,effects[c.id]||{});
 });
 hooks.start.push((s,p)=>{
   for(let i=0;i<p.hand.length;i++)if(card(p.hand[i]).bLarva){
     const options=bZergForms.filter(c=>byCode(c.code).playable);
     const form=pickOne(s,options);
     if(form)p.hand[i]=form.id;
   }
 });

 // 死亡骑士支付、亡灵与残骸。
 reg('TLC_436',{payment:()=> 'corpses'});
 reg('TIME_612',{payment:()=> 'hp',play:(s,p)=>discover(s,p,pool(p,c=>c.type==='spell'&&c.code!=='TIME_612'))});
 play('GDB_470',(s,p)=>{p.payCorpses=s.turn});
 play('TIME_615',(s,p)=>{
   const list=cards.filter(c=>!c.generatedOnly&&bUndead(c));
   repeat(10-p.hand.length,()=>give(s,p,modifyCard(pickOne(s,list),{payHpTurn:true})));
 });
 const bLeech=token(2552,'饱胀水蛭',0,2,['野兽'],{text:'在你的回合结束时，你的英雄从生命值最低的敌人处偷取1点生命值。'},1,
   {end:(s,p,q)=>{
     const t=weakest(s,q);if(!t)return;
     const n=Math.min(t.hp,1+crew(p).filter(v=>is(v,'EDR_810')).length);
     t.hp-=n;t.maxHp-=n;if(t.uid<2)t.hpChangeTurn=s.turn;
     gainLife(s,p,n);
   }});
 play('EDR_810',(s,p)=>many(s,p,bLeech,2));
 play('EDR_814',(s,p,q,t)=>{damage(s,t,sd(p,2));summon(s,p,bLeech)},'any');
 play('EDR_817',(s,p)=>{draw(s,p,2);many(s,p,bLeech,2)});
 const bBeetle=token(2553,'尼珊德拉甲虫',1,1,['亡灵','野兽'],{text:'在你的回合开始时，与其他友方甲虫融合并重组为尼珊德拉。'},1);
 death('EDR_818',(s,p)=>many(s,p,bBeetle,openSlots(p)));
 hooks.start.push((s,p)=>{
   const bugs=crew(p).filter(v=>!v.silenced&&sameCard(v.id,bBeetle));
   if(bugs.length){
     const first=bugs[0],n=bugs.length;
     p.board=p.board.filter(v=>v===first||!bugs.includes(v));
     transform(s,first,byCode('EDR_818'));setStats(first,n,n);
   }
 });
 const bStitch=(s,p,uid,cost,assembled=0)=>discover(s,p,pool(p,c=>c.hp&&c.cost===cost),
   {mode:'bStitch',cost,uid,assembled,title:'发现一张'+cost+'费随从牌'});
 reg('TOY_830',{play:(s,p,q,t,c,u)=>bStitch(s,p,u.uid,5),death:(s,p,q,u)=>{if(u.bStitched)summon(s,p,u.bStitched)}});
 hooks.choose.push((s,p,ch,c)=>{
   if(ch.mode!=='bStitch')return false;
   const v=entity(s,ch.uid);if(!alive(v))return true;
   buff(s,v,c.atk,c.hp);if(ch.cost===5)v.bStitched=c.id;
   if(ch.cost>1)bStitch(s,p,ch.uid,ch.cost-2);
   return true;
 });

 // 星球相邻时碰撞，未碰撞的星球不能直接打出。
 const bPlanetName=['创生之星','终结之星'];
 const bPlanets=bPlanetName.map((name,i)=>token(2554+i,name,0,0,[],{text:'一旦与'+bPlanetName[1-i]+'相邻，对所有敌人造成5点伤害。'},0,{can:()=>false}));
 play('GDB_118',(s,p)=>{
   if(give(s,p,bPlanets[0])){moveHandOrigin(p,p.hand.length-1,0);p.hand.unshift(p.hand.pop());if(p.follow)p.follow=p.follow.map(x=>({...x,slot:x.slot+1}))}
   give(s,p,bPlanets[1]);
 });
 hooks.step.push(s=>{
   for(const p of s.p)for(let i=0;i<p.hand.length-1;i++){
     const a=p.hand[i],b=p.hand[i+1];
     if(!(sameCard(a,2554)&&sameCard(b,2555)||sameCard(a,2555)&&sameCard(b,2554)))continue;
     takeFromHand(p,i);takeFromHand(p,i);i=Math.max(-1,i-2);
     for(const v of enemies(s.p[1-p.side]))damage(s,v,5,{side:p.side,id:2554,uid:p.uid});
   }
 });
 const bSeeds=[
   token(2556,'鸦魔之种',3,3,['亡灵','野兽'],{elusive:true,text:'扰魔。休眠1回合。'},1),
   token(2557,'犬魔之种',4,4,['亡灵','野兽'],{text:'休眠2回合。唤醒时，使你的英雄在当回合获得+3攻击力。'},2),
   token(2558,'蛇魔之种',5,5,['亡灵','野兽'],{guard:true,lifesteal:true,text:'嘲讽，吸血。休眠3回合。'},3)
 ];
 const bSeed=(s,p)=>{const c=pickOne(s,bSeeds);summon(s,p,c,c.cost)};
 hooks.awaken.push((s,p,q,u)=>{if(!u.silenced&&sameCard(u.id,2557))tempAttack(s,p,3)});
 play('EDR_840',(s,p)=>{draw(s,p);bSeed(s,p)});
 reg('EDR_841',{play:bSeed,death:bSeed});
 const bSeedSide=bSelect(2559,'召唤两个休眠的魔种'),bSeedBlast=bSelect(2560,'对所有随从造成2点伤害');
 play('EDR_820',(s,p)=>bDecision(s,p,openSlots(p)?[bSeedSide.id,bSeedBlast.id]:[bSeedBlast.id],'bSeeds','选择一项效果',{n:sd(p,2)}));
 hooks.choose.push((s,p,ch,c)=>{
   if(ch.mode!=='bSeeds')return false;
   if(c.id===bSeedSide.id)repeat(2,()=>bSeed(s,p));
   else all(p,s.p[1-p.side]).forEach(v=>damage(s,v,ch.n,{side:p.side,id:byCode('EDR_820').id,uid:p.uid}));
   return true;
 });

 // 改变技能与两次临时替换。
 token(2568,'鱼人',1,1,['鱼人'],{heroSkill:{name:'鱼人动员',cost:2,text:'召唤一个1/1的鱼人。',target:'space'}},1,
   {skill:(s,p)=>summon(s,p,2568)});
 play('OG_006',(s,p)=>{p.powerOverride=2568;p.used=false;delete p.bSulf});
 token(2569,'萨弗拉斯',0,0,[],{heroSkill:{name:'死吧，虫子！',cost:2,text:'随机对一个敌人造成8点伤害。',target:null}},2,
   {skill:(s,p,q)=>damage(s,pickOne(s,enemies(q)),8,{uid:p.uid,side:p.side,id:2569})});
 play('TLC_632',(s,p)=>{
   p.bBeforeSulf=p.powerOverride===2569?p.bBeforeSulf:p.powerOverride;
   p.powerOverride=2569;p.bSulf=2;p.used=false;
 });
 hooks.skill.push((s,p)=>{
   if(p.powerOverride===2569&&p.bSulf&&!--p.bSulf){p.powerOverride=p.bBeforeSulf;delete p.bBeforeSulf}
 });
 play('WW_374',(s,p)=>{
   const n=Math.min(8,p.corpses);spend(p,n);
   summon(s,p,randomUnit(s,n)||(n===0?card(2701):null));
 },'space');

 // 两名圣堂武士合为一个新随从；不计入死亡事件。
 const bArchon=token(2570,'执政官',8,8,[],{protoss:true,text:'在你的回合结束时，对敌方英雄造成8点伤害，对所有敌方随从造成2点伤害。'},8,
   {end:(s,p,q,u)=>{damage(s,q,8,u);crew(q).forEach(v=>damage(s,v,2,u))}});
 play('SC_752',(s,p,q,t)=>destroy(s,t),'enemy');
 play('SC_765',(s,p,q,t,c,u)=>enemies(q).forEach(v=>damage(s,v,2,u)));
 const bTemplar=u=>alive(u)&&(is(u,'SC_752')||is(u,'SC_765'));
 hooks.play.push((s,p,q,c,u)=>{
   if(!bTemplar(u))return;
   const partner=crew(p).find(v=>v!==u&&bTemplar(v));if(!partner)return;
   p.board=p.board.filter(v=>v!==partner&&v!==u);summon(s,p,bArchon);
 });

 // 法术石用衍生编号保存各自进度，支持中途存档。
 const bStones=(code,start,threshold,name,description,effect)=>{
   const base=play(code,(s,p)=>effect(s,p,1));
   const steps=[base];
   for(let i=1;i<=2*threshold;i++){
     const level=1+Math.floor(i/threshold),text=description(level)+(level<3?'（还需'+(threshold-i%threshold)+(threshold===5?'份残骸':'次英雄攻击')+'升级。）':'');
     steps.push(token(start+i-1,['小型','','大型'][level-1]+name,0,0,[],{code,jobs:base.jobs,text,handUpgrade:true},base.cost,
       {play:(s,p)=>effect(s,p,level)}));
   }
   return (s,p,n)=>{
     for(let i=0;i<p.hand.length;i++){
       const id=p.hand[i],c=card(id);if(c.code!==code)continue;
       const j=steps.findIndex(x=>sameCard(x,id));if(j<0)continue;
       const next=steps[Math.min(steps.length-1,j+n)];
       p.hand[i]=changeSpellFace(c,next.id);
     }
   };
 };
 const bSpinel=bStones('TOY_825',2571,5,'法术尖晶石',n=>'使你手牌中的亡灵牌获得+'+n+'/+'+n+'。',(s,p,n)=>bHand(s,p,bUndead,{atk:n,hp:n}));
 const bOpal=bStones('TOY_645',2581,2,'法术欧珀石',n=>'抽'+n+'张牌。',(s,p,n)=>draw(s,p,n));
 hooks.corpses.push(bSpinel);
 hooks.attack.push((s,p,q,u)=>{if(u===p)bOpal(s,p,1)});

 // 每个标本罐在独立的手牌状态中记录原随从。
 const bJar=token(2585,'标本罐',0,1,[],{payloadKind:'jar',text:'亡语：召唤装在罐内的随从。'},1,
   {play:(s,p,q,t,c,u)=>{u.bSpecimen=card(s.source.playedId)?.payload},
    death:(s,p,q,u)=>{if(u.bSpecimen)summon(s,p,u.bSpecimen)}});
 play('TLC_841',(s,p)=>{
   for(const i of bSlots(p,bUnit)){
     if(sameCard(p.hand[i],bJar))continue;
     p.hand[i]=modifyCard(bJar,{payload:originalId(p.hand[i])});
   }
 });

 // 附加亡语保留具体法术。书虫按手牌顺序翻页，可选到最后一张。
 play('TOY_822',(s,p,q,t)=>discover(s,p,pool(p,c=>c.type==='spell'&&c.cost<=4&&c.code!=='TOY_822'),
    {mode:'bSilk',target:t.uid,title:'发现死亡时施放的法术'}),'ally');
 const bMore=bSelect(2586,'查看其余手牌');
 const bBookPage=(s,p,offset=0)=>{
   if(offset>=p.hand.length)offset=0;
   const hasMore=p.hand.length>3;
   const ids=p.hand.slice(offset,offset+(hasMore?2:3));
   if(!ids.length)return;
   if(hasMore)ids.push(bMore.id);
   bDecision(s,p,ids,'bBook','选择一张手牌洗入牌库',{offset});
 };
 play('REV_511',(s,p)=>bBookPage(s,p));
 hooks.choose.push((s,p,ch,c)=>{
   if(ch.mode==='bBook'){
     if(c.id===bMore.id)bBookPage(s,p,ch.offset+2);
     else{
       const i=p.hand.indexOf(c.id,ch.offset);
       if(i>=0)shuffleIn(s,p,takeFromHand(p,i),1,'hand');
     }
     return true;
   }
   if(ch.mode==='bSilk'){
     const v=entity(s,ch.target);if(alive(v))v.bSpread=[...(v.bSpread||[]),{spell:c.id}];
     return true;
   }
   return false;
 });
 play('TIME_618',(s,p)=>{p.bHusk=true});
 const bHolyTotal=p=>p.history.filter(id=>sacred(card(id))).length;
 const bBigBot=token(2587,'灯火机器人',8,8,['机械'],{text:byCode('MIS_918').text.replace('扩大','')},8,{cost:(s,p)=>8-bHolyTotal(p)});
 reg('MIS_918',{cost:(s,p)=>5-bHolyTotal(p),play:(s,p)=>give(s,p,bBigBot)});
 const bPast=fn=>pastCards(fn);
 play('MIS_700',(s,p)=>discover(s,p,bPast(c=>c.jobs.includes('圣骑士')&&c.type==='weapon').map(c=>modifyCard(c,{atk:1,hp:1}))));
 death('TIME_444',(s,p)=>give(s,p,pickOne(s,bPast(demon))));
 play('TIME_711',(s,p,q,t,combo)=>{
   const set=bPast(c=>c.hp&&c.cost===1);
   repeat(2,()=>{const v=summon(s,p,pickOne(s,set));if(combo)buff(s,v,1,0)});
 },'space');
 reg('MIS_710');reg('TOY_028');
 const bSyncHero=(s,p)=>{
   const list=crew(p);
   const add=s.active===p.side?2*list.filter(v=>is(v,'TOY_028')).length:0;
   if((p.bTeam||0)!==add){
     p.atk=Math.max(0,p.atk+add-(p.bTeam||0));p.bTeam=add;
     if(add&&!p.attacks)p.ready=true;
   }
   for(const u of list)if(is(u,'MIS_710')){
     u.atk=Math.max(0,u.atk+p.atk-(u.bMirror||0));u.bMirror=p.atk;
   }
 };
 hooks.summon.push((s,p,q,u)=>{if(is(u,'TOY_028'))u.temporaryStealth=true;bSyncHero(s,p)});
 hooks.step.push(s=>s.p.forEach(p=>bSyncHero(s,p)));
 hooks.death.push((s,p)=>bSyncHero(s,p));
 hooks.start.push(s=>s.p.forEach(p=>bSyncHero(s,p)));

 // 焚火牌在持有者的每个回合末改变一次，三回合后离手。
 const bFireBuff=n=>(s,p,q,t)=>buff(s,t,n,n);
 play('FIR_914',bFireBuff(1),'ally');
 for(const n of [2,3])token(2586+n,'焚火之力',0,0,[],{code:'FIR_914',spellSchool:'FIRE',bLevel:n,
   text:'使一个友方随从获得+'+n+'/+'+n+'。'+(n===3?'本回合结束时弃掉！':'2回合后弃掉！')},1,{target:'ally',play:bFireBuff(n)});
 play('FIR_928',(s,p)=>{
   for(const i of bSlots(p,bUnit)){modifyHand(s,p,i,{atk:3,hp:3});followCard(s,p,i,{bBurn:p.turns+2})}
 });
 hooks.end.push((s,p)=>{
   for(let i=p.hand.length-1;i>=0;i--){
     const c=card(p.hand[i]);
     if(!c)continue;
     if(p.follow?.some(x=>x.kind?.bBurn<=p.turns&&x.slot===i&&sameCard(x.id,c))){
       takeFromHand(p,i);log(s,'burn',p.side,label(p)+'失去「'+c.name+'」',{id:c.id});continue;
     }
     if(c.code!=='FIR_914')continue;
     if(c.bLevel===3)discardAt(s,p,i);
     else p.hand[i]=changeSpellFace(c,c.bLevel===2?2589:2588);
   }
 });

 const bBread=token(2590,'面包片',0,0,[],{text:'获取另一片面包，将两片之间的随从装入三明治。'},0,{can:()=>false});
 const bSandwich=token(2591,'随从三明治',0,0,[],{payloadKind:'sandwich',text:'召唤夹在两片面包之间的随从。'},2,
   {target:'space',play:(s,p)=>{
      const serial=card(s.source.id)?.payload||0;
      for(const id of s.bSandwiches?.[serial]||[])summon(s,p,id);
   }});
 const bSlice=(s,p)=>{
   const i=p.hand.findIndex(id=>sameCard(id,bBread));
   if(!give(s,p,bBread)||i<0)return;
   const food=[];
   takeFromHand(p,p.hand.length-1);
   for(let j=p.hand.length-1;j>i;j--)if(card(p.hand[j]).hp)food.unshift(takeFromHand(p,j));
   takeFromHand(p,i);
   const serial=(s.bSandwiches?.length||0);
   s.bSandwiches=[...(s.bSandwiches||[]),food];
   give(s,p,modifyCard(bSandwich,{payload:serial}));
 };
 reg('VAC_525',{play:bSlice,death:bSlice});

 // 需要指定目标的抉择。先选法术分支，再点选场上的角色。
 const bAnt=token(2592,'蚂蚁残躯',1,1,['亡灵','野兽']);
 const bDecideAnt=bSelect(2593,'召唤两只1/1的蚂蚁'),bDecideBite=bSelect(2594,'消耗2份残骸，对一个随从造成4点伤害');
 const bDecideWave=bSelect(2595,'对所有随从造成1点伤害'),bDecideBuff=bSelect(2596,'使一个受伤的随从获得+2/+2');
 const bDecideTargets=(p,q,bite)=>all(p,q).filter(v=>validTarget(p,v,true)&&(bite||v.hp<v.maxHp));
 const bChooseAim=(s,p,bite,n)=>{
   selectUnit(s,p,bDecideTargets(p,s.p[1-p.side],bite),{mode:'bAim',bite,n,
     title:bite?'选择一个随从造成伤害':'选择一个受伤的随从'})
 };
 reg('EDR_813',{can:(s,p,q)=>!!openSlots(p)||p.corpses>=2&&!!bDecideTargets(p,q,true).length,play:(s,p,q)=>{
   const options=[];
   if(openSlots(p))options.push(bDecideAnt.id);
   if(p.corpses>=2&&bDecideTargets(p,q,true).length)options.push(bDecideBite.id);
   bDecision(s,p,options,'bBite','选择一项效果',{n:sd(p,4)});
 }});
 play('EDR_570',(s,p,q)=>{
   const options=[bDecideWave.id];if(bDecideTargets(p,q,false).length)options.push(bDecideBuff.id);
   bDecision(s,p,options,'bBite','选择一项效果',{n:sd(p,1)});
 });
 hooks.choose.push((s,p,ch,c)=>{
   const q=s.p[1-p.side];
   if(ch.mode==='bBite'){
     if(c.id===bDecideAnt.id)many(s,p,bAnt,2);
     else if(c.id===bDecideWave.id)all(p,q).forEach(t=>damage(s,t,ch.n,{side:p.side,uid:p.uid,id:byCode('EDR_570').id}));
     else bChooseAim(s,p,c.id===bDecideBite.id,ch.n);
     return true;
   }
   if(ch.mode==='bAim'){
     const t=entity(s,ch.uid);
     if(!ch.bite)buff(s,t,2,2);
     else if(alive(t)&&spend(p,2))damage(s,t,ch.n,{side:p.side,uid:p.uid,id:byCode('EDR_813').id});
     return true;
   }
   return false;
 });
 const bBaneling=token(2597,'爆虫',1,1,[],{zerg:true,text:'亡语：对所有敌方随从造成等同于本随从攻击力的伤害。'},1,
   {death:(s,p,q,u)=>crew(q).forEach(v=>damage(s,v,u.atk,u))});
 play('SC_001',(s,p)=>repeat(crew(p).some(v=>bZerg(card(v.id)))?2:1,()=>give(s,p,bBaneling)));

 // 初版奖励仅由希希集触发，不进入常规选择。
 const bOriginalDh=[
   token(2598,'奥达奇战刃',2,0,[],{type:'weapon',durability:3,lifesteal:true},3),
   token(2599,'战斗邪犬',2,2,['恶魔'],{text:'在你的英雄攻击后，获得+1攻击力。'},1),
   token(2600,'刃缚精锐',7,4,[],{text:'战吼：如果在本回合中你的英雄进行过攻击，则造成4点伤害。'},5,
     {target:(s,p,q)=>p.attacks?[p,q,...all(p,q)]:[],play:(s,p,q,t,c,u)=>{if(t&&p.attacks)damage(s,t,4,u)}})
 ];
 hooks.attack.push((s,p,q,u)=>{if(u===p)for(const v of crew(p))if(!v.silenced&&sameCard(v.id,2599))buff(s,v,1,0)});
 const bClassic=(s,p)=>give(s,p,pickOne(s,bOriginalDh));
 reg('TOY_913',{play:(s,p,q,t,c,u,i)=>repeat(edge(i,p)?2:1,()=>bClassic(s,p)),death:bClassic});

 // 保留手牌身份，改变外观和效果时仍区分另一张同名牌。
 reg('DINO_407');reg('TIME_876');
 const bAdaptOne=(s,p,slot,code,form)=>{
   if(form==null||!card(form)?.hp)return;
   const id=modifyCard(form,code==='DINO_407'?{setCost:3,setAtk:3,setHp:4,generated:true}:{generated:true});
   p.hand[slot]=id;
   if(p.follow)p.follow=p.follow.map(x=>x.slot===slot?{...x,id}:x);
   if(!p.follow?.some(x=>x.slot===slot&&x.kind?.bShape))followCard(s,p,slot,{bShape:code});
 };
 const bShapes=(s,p,q,turn=false)=>{
   for(let i=0;i<p.hand.length;i++){
     const mark=p.follow?.find(x=>x.slot===i&&x.kind?.bShape);
     const code=mark?.kind.bShape||card(p.hand[i])?.code;
     if(code==='DINO_407'&&q.bLastUnit&&(!mark||!sameCard(q.bLastUnit,p.hand[i])))bAdaptOne(s,p,i,code,q.bLastUnit);
     if(code==='TIME_876'&&turn)bAdaptOne(s,p,i,code,pickOne(s,q.hand.filter(id=>card(id).hp)));
   }
 };
 hooks.start.push((s,p,q)=>bShapes(s,p,q,true));
 hooks.play.push((s,p,q,c,u)=>{if(c.hp&&u){p.bLastUnit=c.xNatural||originalId(c);bShapes(s,q,p)}});
 hooks.draw.push((s,p,q,c,i)=>{if(c.code==='DINO_407'&&q.bLastUnit)bAdaptOne(s,p,i,c.code,q.bLastUnit)});

 // 紧凑之行只提供额外手牌，不把衍生牌加入竞技场选牌列表。
 const bTourSpell=(id,name,job,n,school,text,target,play,mechanics=[])=>token(id,name,0,0,[],
   {jobs:[job],spellSchool:school,text,mechanics},n,{target,play});
 bTourSpell(2601,'闪电箭','萨满祭司',1,'NATURE','造成3点伤害。过载（1）。','any',
   (s,p,q,t)=>{damage(s,t,sd(p,3));p.overload++},['OVERLOAD']);
 bTourSpell(2602,'灵魂之火','术士',1,'FIRE','造成4点伤害，随机弃一张牌。','any',
   (s,p,q,t)=>{damage(s,t,sd(p,4));if(p.hand.length)discardAt(s,p,Math.floor(rng(s)*p.hand.length))});
 bTourSpell(2603,'刺骨','潜行者',2,null,'造成2点伤害。连击改为造成4点伤害。','any',
   (s,p,q,t,combo)=>damage(s,t,sd(p,combo?4:2)),['COMBO']);
 bTourSpell(2604,'心灵震爆','牧师',2,'SHADOW','对敌方英雄造成5点伤害。',null,
   (s,p,q)=>damage(s,q,sd(p,5)));
 bTourSpell(2605,'石化武器','萨满祭司',2,'NATURE','使一个友方角色在本回合获得+3攻击力。','friendly',
   (s,p,q,t)=>tempAttack(s,t,3));
 bTourSpell(2606,'风怒','萨满祭司',2,'NATURE','使一个随从获得风怒。','unit',
   (s,p,q,t)=>bonus(s,t,'windfury'));
 bTourSpell(2607,'熔岩爆裂','萨满祭司',3,'FIRE','造成5点伤害。过载（2）。','any',
   (s,p,q,t)=>{damage(s,t,sd(p,5));p.overload+=2},['OVERLOAD']);
 bTourSpell(2608,'野蛮咆哮','德鲁伊',3,null,'你的所有角色在本回合获得+2攻击力。',null,
   (s,p)=>[p,...crew(p)].forEach(v=>tempAttack(s,v,2)));
 bTourSpell(2609,'致死打击','战士',4,null,'造成4点伤害。若你的生命值不超过12点，改为造成6点伤害。','any',
   (s,p,q,t)=>damage(s,t,sd(p,p.hp<=12?6:4)));
 bTourSpell(2610,'嗜血','萨满祭司',5,null,'你的所有随从在本回合获得+3攻击力。',null,
   (s,p)=>crew(p).forEach(v=>tempAttack(s,v,3)));
 token(2611,'毁灭之锤',2,0,[],{jobs:['萨满祭司'],type:'weapon',durability:8,windfury:true,text:'风怒。过载（2）。'},5,
   {play:(s,p)=>{p.overload+=2}});
 const bTourWhelp=token(2618,'雏龙',1,1,['龙']);
 token(2612,'火车王里诺艾',6,2,[],{haste:true,rarity:3,text:'冲锋。战吼：为对手召唤两条1/1的雏龙。',mechanics:['BATTLECRY','CHARGE']},5,
   {play:(s,p,q)=>many(s,q,bTourWhelp,2)});
 bTourSpell(2613,'复仇之怒','圣骑士',6,'HOLY','将8点伤害随机分配到所有敌人身上。',null,
   (s,p,q)=>spray(s,q,sd(p,8)));
 token(2614,'风领主奥拉基尔',3,6,['元素'],{jobs:['萨满祭司'],haste:true,shield:true,guard:true,windfury:true,rarity:3},8);
 const bEnrage=v=>{
   if(!alive(v)||v.silenced||!sameCard(v.id,2615))return;
   if(v.hp<v.maxHp&&!v.bFury){v.bFury=true;v.atk+=6}
   else if(v.hp>=v.maxHp&&v.bFury){delete v.bFury;v.atk=Math.max(0,v.atk-6)}
 };
 token(2615,'格罗玛什·地狱咆哮',4,9,[],{jobs:['战士'],haste:true,rarity:3,text:'冲锋。受伤时拥有+6攻击力。'},8,
   {hurt:(s,p,q,u)=>bEnrage(u)});
 hooks.step.push(s=>{for(const p of s.p)for(const v of p.board)if(v.id%5000===2615)bEnrage(v)});
 token(2616,'暴龙王克鲁什',8,8,['野兽'],{jobs:['猎人'],haste:true,rarity:3},9);
 bTourSpell(2617,'炎爆术','法师',10,'FIRE','造成10点伤害。','any',(s,p,q,t)=>damage(s,t,sd(p,10)));
 tourHectic=[2601,2602,2603,2987,2604,2605,2606,2607,2608,byCode('CS2_029').id,2609,2610,2611,2612,2613,2614,2615,2616,2617];
}
