// Standalone, deterministic eight-seat simulation. No UI references in saved matches.
globalThis.BG=(()=>{
'use strict';
const cards=[/*BGDATA*/][0]||require('./cards.json'), terms=[/*BGTERMS*/][0]||require('./terms.json');
const tribes=['野兽','龙','恶魔','鱼人','海盗','机械','元素','野猪人','亡灵','畸变怪'];
for(const [i,k] of ['BLUE','RED','BLACK','GREEN','BRONZE'].entries()){
 const id='WHELP_'+k;
 cards[id]={...cards.BG37_012,id,name:'蓝红黑绿铜'[i]+'色多彩幼龙',atk:1,health:1,tier:1,category:'衍生与选项',gold:null,related:[],traits:['战吼'],text:'战吼：'+['随机获取一张酒馆法术。','你的酒馆法术额外提供+1攻击力。','你的酒馆法术额外提供+1生命值。','使你的其他龙获得+1攻击力。','使你的其他龙获得+1生命值。'][i],note:'据五色说明补配，共用来源牌插画。'};
}
const all=Object.values(cards).filter(c=>!c.id.startsWith('BGDUO')&&c.mode!=='仅双打'&&cards[c.base]?.mode!=='仅双打'&&cards[c.related?.[0]]?.mode!=='仅双打');
const solo=new Set(all.map(c=>c.id)), byCat={};
for(let c of all)(byCat[c.category]??=[]).push(c);
const card=u=>cards[u?.id||u],base=u=>card(u)?.base||u?.id||u,power=p=>card(p.power),text=(s,u)=>card(u)?.text||'';
const min=u=>card(u)?.type==='随从',is=(u,r)=>!!u&&min(u)&&(u.data?.all||card(u).race.some(t=>t===r||t.startsWith('全部'))),tavern=u=>card(u)?.category==='酒馆法术'||!!u?.data?.tavern;
const rand=(s,n)=>Math.floor(((s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0)/4294967296)*n);
const pick=(s,a)=>a?.length?a[rand(s,a.length)]:null;
function sample(s,a,n){let b=[...a],r=[];while(b.length&&r.length<n)r.push(b.splice(rand(s,b.length),1)[0]);return r}
const ok=(s,c)=>!c.subsets?.length||c.subsets.some(t=>s.tribes.includes(t));
function pool(s,p,tier=p.tier,kind='随从'){return (byCat[kind]||[]).filter(c=>c.tier<=tier&&ok(s,c)&&(kind!=='随从'||s.stock?.[c.id]!==0)).map(c=>c.id)}
const keys={taunt:'嘲讽',shield:'圣盾',reborn:'复生',windfury:'风怒',venom:'烈毒',poison:'剧毒',cleave:'同时对其攻击目标相邻的随从',sturdy:'坚韧'};
function unit(s,id){
 const c=card(id);if(!c)throw new Error('没有卡牌 '+id);
 const u={uid:s.uid=(s.uid||0)+1,id:c.id,atk:c.atk||0,hp:c.health||0,maxHp:c.health||0,copies:0,golden:c.category==='金色版本',data:{}};
 let line=c.text.split(/战吼|亡语|进击|使命|发动|如果|在你|每当|每个|在本|战斗开始|当你|获得|你的/)[0];
 for(let [k,x] of Object.entries(keys))u[k]=line.includes(x);
 if(/同时对.*相邻|还会对.*相邻|同时对.*两侧/.test(c.text))u.cleave=true;
 if(c.id==='BG36_520t')u.data.left=5;
 if(/本随从始终为金色/.test(c.text)){u.golden=true;u.data.noReward=true}
 return u
}
function buff(u,a,h=a){if(!u)return;u.atk=Math.max(0,Math.min(1e8,u.atk+(a||0)));u.hp=Math.min(1e8,u.hp+(h||0));u.maxHp=Math.min(1e8,u.maxHp+(h||0))}
function temp(u,k){if(!u[k]){(u.data.temp??=[]).push(k);u[k]=true}}
function tempBuff(u,a,h=a){buff(u,a,h);u.data.tmpA=(u.data.tmpA||0)+a;u.data.tmpH=(u.data.tmpH||0)+h}
function clearTemp(u){for(let k of u.data.temp||[])u[k]=false;delete u.data.temp;buff(u,-(u.data.tmpA||0),-(u.data.tmpH||0));delete u.data.tmpA;delete u.data.tmpH}
function golden(s,p,u){
 if(!u||u.golden)return u;
 const c=card(u),g=c.gold&&card(c.gold);
 buff(u,(g?.atk??2*c.atk)-c.atk,(g?.health??2*c.health)-c.health);
 if(g)u.id=g.id;u.golden=true;return u
}
const coins=(p,n)=>p.gold=Math.max(0,p.gold+n);
function log(s,p,txt){if(p.i===0)(s.log??=[]).unshift(txt);if(s.log?.length>12)s.log.pop()}
function inc(p,k,n=1){for(let v of [p.count,p.round])v[k]=(v[k]||0)+n}
let depth=0,steps=0;
function bounded(fn){return function(...args){
 if(!depth)steps=0;if(depth>28||++steps>600)return null;
 depth++;try{return fn(...args)}finally{depth--}
}}
const R=()=>globalThis.BGRecruit,P=()=>globalThis.BGPowers,S=()=>globalThis.BGSpells;
const has=(p,name)=>P()?.has?.(p,name)??(power(p)?.name===name);
const trigger=bounded((s,p,e,x={})=>{R()?.trigger?.(s,p,e,x);P()?.trigger?.(s,p,e,x);S()?.trigger?.(s,p,e,x);return x});
function hurt(s,p,n,combat=false){
 if(!n||n<0)return 0;
 if(!combat&&trigger(s,p,'hurt',{n})?.rewind)return 0;
 const absorbed=Math.min(n,p.armor);p.armor-=absorbed;p.hp-=n-absorbed;return n
}
function spend(s,p,n){if(!n)return;coins(p,-n);inc(p,'spent',n);trigger(s,p,'spend',{n,cost:n})}
function release(s,u){if(!u)return;for(let [id,n] of Object.entries(u.data?.stock||{}))if(id in s.stock)s.stock[id]+=n;
 if(u.copies&&s.stock?.[base(u)]!=null)s.stock[base(u)]+=u.copies;u.copies=0;if(u.data)delete u.data.stock}
function remove(a,u){let i=a.indexOf(u);if(i<0)return false;a.splice(i,1);return true}
function triple(s,p){
 let n=has(p,'双倍速')?2:3,groups={};
 for(let u of [...p.board,...p.hand]){
  if(!min(u)||u.golden||!card(u).gold||lock(s,p,u))continue;
  let group=groups[u.id]??=[];group.push(u);
  if(is(u,'元素')&&u.id!=='BG26_175'&&group.length<n){
   let wild=[...p.board,...p.hand].filter(v=>v.id==='BG26_175'&&!lock(s,p,v));
   if(wild.length+group.length>=n)group.push(...wild.slice(0,n-group.length))
  }
  if(group.length<n)continue;
  if(p.hand.length>=10&&!group.some(a=>p.hand.includes(a)))continue;
  const g=group[0],c=card(g);for(const t of group){remove(p.board,t);remove(p.hand,t);if(t===g)continue;
   buff(g,t.atk-card(t).atk-(t.data.globalA||0),t.hp-card(t).health-(t.data.globalH||0));g.copies+=t.copies;
   for(let [id,n] of Object.entries(t.data.stock||{})){let m=g.data.stock??={};m[id]=(m[id]||0)+n}
   for(let k in keys)if(t[k])g[k]=true;
   if(t.id!==g.id&&t.copies){let m=g.data.stock??={};m[t.id]=(m[t.id]||0)+t.copies;g.copies-=t.copies;}
   for(const k of ['magnets','dark','temp'])if(t.data[k])g.data[k]=[...(g.data[k]||[]),...t.data[k]];
   for(const k of ['tmpA','tmpH','gemA','gemH','skeleton'])if(t.data[k])g.data[k]=(g.data[k]||0)+t.data[k];
  }
  golden(s,p,g);p.hand.push(g);inc(p,'triple');trigger(s,p,'triple',{u:g});log(s,p,'金色合成 · '+c.name);return triple(s,p)
 }
}
const give=bounded((s,p,v)=>{
 if(!v||!solo.has(card(v)?.id))return null;
 let u=typeof v==='string'?unit(s,v):v;
 if(p.hand.length>=10&&!p.warp){release(s,u);log(s,p,'手牌已满');return null}
 p.hand.push(u);trigger(s,p,'gain',{u});triple(s,p);return u
});
const summon=bounded((s,p,v,pos=p.board.length)=>{
 if(!v||!solo.has(card(v)?.id))return null;const u=typeof v==='string'?unit(s,v):v;
 if(p.board.length>=7){trigger(s,p,'overflow',{u});return null}
 p.board.splice(pos,0,u);trigger(s,p,'summon',{u});triple(s,p);return u
});
function discard(s,p,u){if(remove(p.hand,u)){inc(p,'discard');trigger(s,p,'discard',{u});release(s,u)}}
function sell(s,p,u){const pos=p.board.indexOf(u);if(pos<0)return false;
 let cost=price(s,p,'sell',u);p.board.splice(pos,1);coins(p,cost);inc(p,'sell');trigger(s,p,'sell',{u,pos,cost});release(s,u);return true}
function reward(s,p,tier=Math.min(6,p.tier+1)){const u=unit(s,'TB_BaconShop_Triples_01');u.data.tier=tier;return give(s,p,u)}
function choice(s,p,ids,title='发现',mode='give',data={}){
 ids=ids.filter(id=>id&&(!card(id)||solo.has(id)));if(!ids.length||p.choices.length>32)return;
 p.choices.push({ids,title,mode,data})
}
function offer(s,p,ids,title){choice(s,p,sample(s,ids,3),title)}
function choose(s,p,id){
 const ch=p.choices[0];if(!ch||!ch.ids.includes(id))return false;p.choices.shift();
 if(ch.mode.startsWith('r:'))R().choose(s,p,ch,id);
 else if(ch.mode.startsWith('h:'))P().choose(s,p,ch,id);
 else if(ch.mode.startsWith('s:'))S().choose(s,p,ch,id);
 else{let u=unit(s,id);if(ch.data.pool&&s.stock[id]>0){s.stock[id]--;u.copies=1}give(s,p,u);trigger(s,p,'discover',{u})}return true
}
const gem=bounded((s,p,t,n=1)=>{if(!t)return;for(let i=0;i<Math.min(n,150);i++){
 let a=1+(p.flags.gemA||0),h=1+(p.flags.gemH||0);buff(t,a,h);t.data.gemA=(t.data.gemA||0)+a;t.data.gemH=(t.data.gemH||0)+h;trigger(s,p,'gem',{t,a,h})
}});
const cry=bounded((s,p,u,t)=>{
 if(!/战吼[，：]/.test(text(s,u)))return;
 const n=(p.round.extraCry||0)+Math.max(1,...p.board.filter(v=>base(v)==='BG_LOE_077').map(v=>v.golden?3:2));
 for(let i=0;i<n;i++){inc(p,'cry');R()?.cry?.(s,p,u,t);trigger(s,p,'cry',{u,t})}
});
function target(s,p,u){
 if(min(u))return R()?.targets?.(s,p,u)??null;
 let a=P()?.spellTargets?.(s,p,u);return a===undefined?S()?.targets?.(s,p,u)??null:a
}
const cast=bounded((s,p,v,t,played=false)=>{
 if(!v||!card(v))return false;const u=typeof v==='string'?unit(s,v):v;
 if(!t){let a=target(s,p,u);if(a){if(!a.length)return false;t=pick(s,a)}}
 inc(p,'spell');if(tavern(u))inc(p,'tavern');
 if(!P()?.cast?.(s,p,u,t))S()?.cast?.(s,p,u,t);
 trigger(s,p,'spell',{u,t,played});return true
});
function price(s,p,type,u){
 const raw=type==='upgrade'?p.upgrade:type==='buy'?min(u)?3:card(u).cost:type==='play'?P()?.castCost?.(s,p,u)||u?.data.castCost||0:1;
 if(type==='buy'&&u.id==='BG28_571')return 0;
 if(type==='refresh'&&p.free>0)return 0;
 let v=R()?.price?.(s,p,type,raw,u)??raw;return Math.max(0,P()?.price?.(s,p,type,v,u)??v)
}
function lock(s,p,u){return P()?.lock?.(s,p,u)||S()?.lock?.(s,p,u)||''}
function magnetic(p,u,t){return !!t&&p.board.includes(t)&&/磁力/.test(card(u).text.split(/战吼|在你|每当/)[0])&&(is(t,'机械')||is(t,'亡灵')&&card(u).text.includes('机械或亡灵'))}
function play(s,p,u,t,pos){
 let magnet=magnetic(p,u,t),targets=target(s,p,u),cost=price(s,p,'play',u);
 if(!p.hand.includes(u)||lock(s,p,u)||cost>p.gold||(!magnet&&min(u)&&p.board.length>=7))return false;
 if(!magnet&&targets&&(targets.length||!min(u))&&!targets.includes(t))return false;
 remove(p.hand,u);spend(s,p,cost);
 if(min(u)){
  inc(p,'play');if(is(u,'元素'))inc(p,'elemental');
  if(magnet){let v=t.data.stock??={};if(u.copies)v[base(u)]=(v[base(u)]||0)+u.copies;R().magnet(s,p,u,t)}else{p.board.splice(pos??p.board.length,0,u);trigger(s,p,'summon',{u});cry(s,p,u,t)}
  trigger(s,p,'play',{u,t,magnetic:magnet});
  if(u.golden&&!u.data.noReward){if(has(p,'双倍速'))give(s,p,'BG28_810');else reward(s,p)}
 }else{
  let n=R()?.casts?.(s,p,u,t)||1;if(tavern(u)){n+=p.flags.repeatSpell||0;p.flags.repeatSpell=0}
  for(let i=0;i<Math.min(n,20);i++)cast(s,p,u,t,i===0)
 }
 return true
}
function refresh(s,p,auto=false){
 const keep=p.shop.filter(u=>auto&&(p.frozen||u.data.frozen));
 for(let u of p.shop)if(!keep.includes(u))release(s,u);
 p.shop=keep;p.frozen=false;for(let u of keep)delete u.data.frozen;
 let n=[0,3,4,4,5,5,6][Math.min(p.tier,6)]-(has(p,'冰冷静滞')?1:0)-p.shop.filter(min).length;
 const ids=pool(s,p);
 for(let i=0;i<n&&p.shop.length<7;i++){
  let total=ids.reduce((t,id)=>t+s.stock[id],0);if(total<=0)break;
  let r=rand(s,total),id=ids.find(k=>(r-=s.stock[k])<0);
  const u=unit(s,id);s.stock[id]--;u.copies=1;buff(u,p.flags.shopA||0,p.flags.shopH||0);R()?.decorate?.(s,p,u);p.shop.push(u)
 }
 if(!p.shop.some(tavern)&&p.shop.length<7){
  const id=pick(s,pool(s,p,p.tier,'酒馆法术'));if(id)p.shop.push(unit(s,id))
 }
 trigger(s,p,'refresh',{auto})
}
function warp(s,p,large){
 const category=(large?'大型':'小型')+'时空扭曲';
 let a=byCat[category].filter(c=>{
  if(!ok(s,c))return false;
  let exclude=/弹跳鱼|氏族训练官/.test(c.name)?'蓄势和声、要发财了！、克隆展览、永恒黎明、扭曲的时光流汇、重拾灵魂':/未来的斗士/.test(c.name)?'蓄势和声、要发财了！、克隆展览、重拾灵魂、理财之道、法力风暴、愿者上钩、翠绿魔珠、冰冷静滞':'';
  if(exclude&&exclude.split('、').some(k=>has(p,k)))return false;
  if(c.id.includes('HeroPowerSpell')&&(p.flags.extraPower||has(p,card(c.related[0])?.name)))return false;
  return true
 });
 const skill=pick(s,a.filter(c=>c.id.includes('HeroPowerSpell')));
 const chosen=sample(s,a.filter(min),3).concat(sample(s,a.filter(c=>!min(c)&&!c.id.includes('HeroPowerSpell')),skill?1:2));if(skill)chosen.push(skill);
 p.warp={title:category,marks:2+(p.flags.marks||0),items:chosen.map(c=>unit(s,c.id))};p.flags.marks=0
}
function action(s,p,a){
 if(s.phase!=='recruit'||p.out)return false;
 const {type,uid,pos}=a;
 const find=arr=>arr.find(v=>v.uid===uid),t=[...p.shop,...p.board,...p.hand].find(x=>x.uid===a.target);
 const exec=()=>{
  if(p.choices.length)return type==='choose'&&choose(s,p,a.id);
  if(p.warp){
   if(type==='leave'){p.warp=null;return true}
   const u=find(p.warp.items);if(type!=='warp'||!u||card(u).cost>p.warp.marks)return false;
   p.warp.marks-=card(u).cost;remove(p.warp.items,u);
   if(s.turn===1&&has(p,'永恒黎明')){u.data.spend=45;p.hand.push(u)}
   else if(card(u).text.startsWith('购买时施放'))S().cast(s,p,u);
   else p.hand.push(u);
   if(!p.warp.marks)p.warp=null;return true
  }
  if(s.turn<=p.flags.skipUntil)return false;
  if(type==='freeze'){p.frozen=!p.frozen;return true}
  if(type==='buy'){
   let u=find(p.shop);if(!u||p.hand.length>=10)return false;
   let cost=price(s,p,type,u);if(cost>p.gold)return false;
   if(u.id==='BG28_571'){if(p.hp+p.armor<=3&&!p.board.some(t=>base(t)==='BG26_174'))return false;hurt(s,p,3)}
   remove(p.shop,u);spend(s,p,cost);inc(p,'buy');give(s,p,u);trigger(s,p,'buy',{u,cost});return true
  }
  if(type==='sell')return sell(s,p,find(p.board));
  if(type==='move'){
   let u=find(p.board);if(!u||!Number.isInteger(pos))return false;remove(p.board,u);p.board.splice(pos,0,u);return true
  }
  if(type==='play'){let u=find(p.hand);return !!u&&play(s,p,u,t,pos)}
  if(type==='upgrade'||type==='refresh'){
   let cost=price(s,p,type);if(cost>p.gold)return false;
   if(type==='upgrade'){
    if(p.tier>=6)return false;spend(s,p,cost);p.tier++;p.upgrade=[0,5,7,8,11,11,0][p.tier];trigger(s,p,'upgrade',{cost})
   }else{
    if(p.free>0)p.free--;else if(!R()?.healthRefresh?.(s,p))spend(s,p,cost);
    inc(p,'refresh');refresh(s,p)
   }return true
  }
  if(type==='power'||type==='activate'){
   const skill=a.power||p.power,u=find(p.board);
   if(type==='power'&&![p.power,p.flags.extraPower].includes(skill))return false;
   const info=type==='power'?P()?.info(s,p,skill):u&&R()?.active(s,p,u);
   if(!info||info.passive||info.reason||info.cost>p.gold||info.targets&&!info.targets.includes(t))return false;
   spend(s,p,info.cost);
   if(type==='activate')R().activate(s,p,u,t);else{
    if(skill===p.power)p.used=true;else p.flags.extraUsed=true;
    P().use(s,p,t,skill)
   }return true
  }
  return false
 };
 if(!exec())return false;
 if(type==='warp'&&p.warp)return true;
 triple(s,p);R()?.sync?.(s,p);return true
}
function start(seed=Date.now()){
 const s={version:1,seed:seed>>>0,turn:1,uid:0,duo:false,players:[],stock:{},phase:'hero',log:[],dead:[],rerolled:[false,false]};
 s.tribes=sample(s,tribes,5);s.god=s.tribes.includes('畸变怪')?pick(s,byCat['畸变怪神明']).id:null;
 for(const c of byCat['随从'])if(ok(s,c))s.stock[c.id]=[0,15,15,13,11,9,7,1][c.tier]||1;
 const heroes=byCat['英雄'].filter(c=>ok(s,c)&&!(s.tribes.includes('海盗')&&['冰冷静滞','法力风暴'].includes(c.ability))).map(c=>c.id);
 s.offers=sample(s,heroes,16);s.reserve=heroes.filter(k=>!s.offers.includes(k));return s
}
function reroll(s,i){
 if(s.phase!=='hero'||(i!==0&&i!==1)||s.rerolled[i]||!s.reserve.length)return false;
 s.rerolled[i]=true;s.offers[i]=s.reserve.splice(rand(s,s.reserve.length),1)[0];return true
}
const counters=()=>({buy:0,play:0,sell:0,spell:0,refresh:0,pass:0,spent:0,cry:0,tavern:0,elemental:0,discard:0});
function select(s,id){
 if(s.phase!=='hero'||!s.offers.slice(0,2).includes(id))return false;
 for(let i=0;i<8;i++){
  let hero=i?s.offers[2*i+rand(s,2)]:id,c=card(hero);
  s.players.push({i,hero,power:c.power,hp:30,armor:c.armor,tier:1,gold:3,maxGold:3,upgrade:5,free:0,board:[],hand:[],shop:[],frozen:false,used:false,flags:{},heroData:{},count:counters(),round:counters(),choices:[],out:false,lastEnemy:null,nextEnemy:null,god:s.god?unit(s,s.god):null})
 }
 delete s.offers;delete s.reserve;
 for(const p of s.players)trigger(s,p,'init');round(s);return true
}
const alive=s=>s.players.filter(p=>!p.out);
function pair(s){
 const waiting=sample(s,alive(s),8);s.pairs=[];
 if(waiting.length%2){
  const p=pick(s,waiting.filter(p=>!s.dead.includes(p.lastEnemy)).sort((a,b)=>a.hp+a.armor-b.hp-b.armor).slice(0,3))||waiting[0];
  remove(waiting,p);s.pairs.push([p.i,s.dead.at(-1)])
 }
 while(waiting.length){
  let p=waiting.pop(),q=pick(s,waiting.filter(t=>p.lastEnemy!==t.i))||waiting[0];remove(waiting,q);
  s.pairs.push(q.i===0?[0,p.i]:[p.i,q.i])
 }
 for(const [i,j] of s.pairs){s.players[i].nextEnemy=j;s.players[j].nextEnemy=i}
}
function round(s){
 s.phase='recruit';delete s.replay;pair(s);s.log=[];
 for(const p of alive(s)){
  p.round=counters();p.used=false;p.flags.extraUsed=false;
  if(s.turn>1)p.upgrade=Math.max(0,p.upgrade-1);
  p.maxGold=Math.min(10,s.turn+2)+(p.flags.cap||0);p.gold=p.maxGold+(p.flags.nextGold||0);p.flags.nextGold=0;
  refresh(s,p,true);trigger(s,p,'start');
  if(s.turn===6||s.turn===5&&has(p,'扭曲的时光流汇'))warp(s,p,false);
  if(s.turn===9||s.turn===8&&has(p,'平行时间线')||s.turn===1&&has(p,'永恒黎明'))warp(s,p,true);
  R()?.sync?.(s,p)
 }
}
function cap(s){return alive(s).length<=4?Infinity:s.turn<=3?5:s.turn<8?10:15}
function resolve(s,p){for(let i=0;i<48&&p.choices.length;i++)choose(s,p,pick(s,p.choices[0].ids))}
function combat(s,record=true,auto=false){
 if(s.phase!=='recruit')return false;
 const list=alive(s),limit=cap(s),before=s.players.map(({hp,armor,out,rank,last})=>({hp,armor,out,rank:rank||0,last:last??null}));
 s.phase='combat';
 for(const p of list){
  resolve(s,p);p.warp=null;trigger(s,p,'end');if(p.i)resolve(s,p);R()?.sync?.(s,p);
 }
 for(let [i,j] of s.pairs){
  let a=s.players[i],b=s.players[j],left=a.out?JSON.parse(JSON.stringify(a)):a,right=b.out?JSON.parse(JSON.stringify(b)):b;
  const res=BGFight.fight(s,[left],[right],record&&i===0);
  const n=res.winner<0?0:Math.min(limit,res.damage);
  if(i===0)s.replay={before,enemy:j,frames:res.frames,damage:n,winner:res.winner,health:[a.hp+a.armor,b.hp+b.armor]};
  for(let k=0;k<2;k++){
   let p=k?b:a;if(p.out)continue;let won=k===res.winner,lost=res.winner===1-k;
   p.previous=JSON.parse(JSON.stringify((k?a:b).board));p.lastEnemy=p.nextEnemy;p.last=won?n:lost?-n:0;
   if(lost)hurt(s,p,n,true);
   for(let u of [...p.board,...p.hand,...p.shop])clearTemp(u);
   p.flags.combatSpells=[];trigger(s,p,'after',{won,lost,damage:n});if(p.i)resolve(s,p)
  }
 }
 let rank=list.length;
 for(let p of list.filter(p=>p.hp<=0).sort((a,b)=>a.hp-b.hp)){
  p.rank=rank--;p.out=true;s.dead.push(p.i);
  for(let u of [...p.board,...p.hand,...p.shop])release(s,u);p.shop=[];p.hand=[];
  for(let q of alive(s))trigger(s,q,'eliminate',{p,dead:p,enemy:p})
 }
 if(rank===1)alive(s)[0].rank=1;
 if(!rank&&!list.some(p=>p.rank===1))list[0].rank=1;
 return true
}
function advance(s){
 if(s.phase!=='combat')return false;
 if(s.players[0].rank){s.phase='result';delete s.replay}
 else{s.turn++;round(s)}return true
}
return {cards,terms,all,tribes,card,base,power,text,is,min,tavern,rand,pick,sample,pool,unit,buff,temp,tempBuff,golden,coins,log,trigger,hurt,spend,release,remove,give,summon,discard,sell,reward,choice,offer,choose,gem,cry,target,cast,price,lock,magnetic,refresh,warp,action,start,reroll,select,alive,round,cap,combat,advance,has,keys,mate:()=>null};
})();
