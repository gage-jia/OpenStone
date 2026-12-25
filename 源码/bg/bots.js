// Each seat plans from its own cards, public tribes/health and its last result.
// Evaluation never draws from the pool, spends resources or advances the RNG.
globalThis.BGBots=(()=>{
'use strict';
const {card,base,is,min}=BG;
function best(list,score){
 let result=null,top=-Infinity;
 for(let x of list){let n=score(x);if(n>top){top=n;result=x}}
 return result
}
const sum=(list,score)=>list.reduce((a,v)=>a+score(v),0);
const cry=u=>/战吼[，：]/.test(card(u).text);
const death=u=>/亡语[：，]/.test(card(u).text);
const scaling=u=>/回合结束时|每当|在你施放|永久|使命|会触发两次/.test(card(u).text);
const stats=u=>{
 let c=card(u);if(!c)return 0;
 let a=u.atk??c.atk??0,h=u.hp??c.health??0;
 return Math.sqrt((a+1)*(h+1))*(1+.46*!!u.shield+.24*!!u.windfury+.65*!!u.cleave+.2*!!u.sturdy)+
 (u.reborn?2+.4*a:0)+(u.venom||u.poison?10:0)+(death(u)?1.6:0)
};
function plan(s,p){
 const b=p.board,n=b.length,owned=b.concat(p.hand).filter(x=>min(x)&&!BG.lock(s,p,x));
 const need=BG.has(p,'双倍速')?2:3,ids=new Set(b.map(base));
 const copies=owned.filter(x=>!x.golden&&card(x).gold);
 const matches=u=>copies.filter(x=>x!==u&&x.id===(u.id||u)).length;
 const triple=u=>{
  if(u.golden||!card(u)?.gold)return false;
  const id=u.id||u;
  if(matches(u)>=need-1)return true;
  if(!is(u,'元素'))return false;
  const wild=matches('BG26_175');
  return id==='BG26_175'?copies.some(x=>x.id!==id&&is(x,'元素')&&matches(x)+1+wild>=need-1)
    :matches(u)+wild>=need-1
 };
 const risk=p.hp+p.armor<=Math.min(15,BG.cap(s))||p.last<=-10;
 const counts=Object.fromEntries(s.tribes.map(k=>[k,b.filter(x=>is(x,k)).length]));
 const kinds=s.tribes.filter(k=>counts[k]).length;
 const tribe=k=>counts[k]||0;
 const shop=p.shop.filter(min);
 const protectedHp=ids.has('BG26_174')||ids.has('BG34_Giant_300')||ids.has('BG34_Giant_596');
 const keywords=['taunt','shield','windfury','reborn','sturdy','venom'].filter(k=>b.some(x=>x[k])).length;
 // Estimate the coming rounds of growth. Count actual recipients instead of
 // awarding every card that mentions a popular tribe the same bonus.
 function engine(u){
  const c=card(u),id=base(u);
  let extra=0;
  switch(id){
   case 'BG37_031':case 'BG37_015':case 'BG37_001':extra=5;break;
   case 'BG32_332':case 'BG28_595':case 'BG32_821':extra=10;break;
   case 'BG34_500':extra=12+(p.flags.shopH||0);break;
   case 'BG37_318':case 'BG22_402':extra=6*kinds;break;
   case 'BG34_PreMadeChamp_022':extra=8*n;break;
   case 'BG34_Giant_205':extra=6*kinds;break;
   case 'BG34_Giant_609':extra=5*b.filter(death).length;break;
   case 'BG34_Giant_318':case 'BG22_403':extra=6*b.filter(cry).length;break;
   case 'BG34_Giant_360':case 'BG34_Giant_319':extra=14;break;
   case 'BG34_Giant_206':extra=2+p.count.cry;break;
   case 'BG34_Giant_209':extra=7*tribe('机械');break;
   case 'BG37_883':extra=10*(1+tribe('元素'));break;
   case 'BG24_003':case 'BG32_822':extra=6*tribe('龙');break;
   case 'BG26_810':case 'BG37_033':case 'BG33_826':extra=5*tribe('海盗');break;
   case 'BG36_704':case 'BG33_893':extra=6*tribe('鱼人');break;
   case 'BG37_876':case 'BG34_692':extra=4*tribe('亡灵');break;
   case 'BG31_871':case 'BG32_892':extra=4*tribe('恶魔');break;
   case 'BG35_431':case 'BG37_888':case 'BG36_640':extra=3*n;break;
   case 'BG26_ICC_901':extra=8*b.filter(x=>/回合结束时/.test(card(x).text)).length;break;
   case 'BG26_963':extra=2*tribe('龙');break;
   case 'BG27_005':case 'BG26_805':extra=n*.7;break;
   case 'BG_TTN_401':extra=matches(u)*4;break
  }
  if(/回合结束时/.test(c.text)&&ids.has('BG26_ICC_901'))extra+=5;
  if(/当你出售本随从/.test(c.text)&&b.includes(u))extra-=2;
  return extra*(u.golden?1.6:1)
 }
 const values=new Map();
 function value(u){
  if(!u)return 0;
  if(values.has(u))return values.get(u);
  const c=card(u);
  if(!c||!min(u))return 0;
  let fit=0;
  for(let k of s.tribes)if(tribe(k)&&(is(u,k)||c.text.includes(k)))fit=Math.max(fit,tribe(k));
  const v=stats(u)+(c.tier||0)*.85+fit+(scaling(u)?1.6:0)+(u.golden?2:0)+engine(u)+
    (u.data?.echoA||0)*(risk?1:2);
  values.set(u,v);return v
 }
 const weak=best(b,x=>-value(x));
 const magnetic=u=>b.some(v=>BG.magnetic(p,u,v));
 function safePlay(u){
  // Do not destroy the only valuable Undead or pay potentially lethal HP.
  if(base(u)==='BG26_525'&&!protectedHp&&p.hp+p.armor<=p.tier)return false;
  if(['BG28_303','BG32_340'].includes(base(u))){
   const targets=b.filter(v=>is(v,'亡灵'));
   if(targets.length&&targets.every(v=>value(v)>value(u)))return false
  }
  return true
 }
 function gain(u){
  let bonus=0;
  if(cry(u)){
   switch(base(u)){
    case 'BG31_148':bonus=(1+keywords)*n*1.8;break;
    case 'BG34_865':case 'BG35_152':case 'BG31_300':bonus=risk?5:12;break;
    case 'BG25_034':case 'BG27_016':bonus=16;break;
    case 'BG37_325':case 'BG32_820':case 'BG36_854':bonus=6;break;
    default:bonus=2
   }
   if(ids.has('BGS_041'))bonus+=tribe('龙')*3;
   if(ids.has('BG_LOE_077')||u.golden)bonus*=1.7
  }
  return value(u)+bonus+(u.golden&&!u.data?.noReward?5:0)-(n>=7&&!magnetic(u)?value(weak):0)
 }
 // Scores compare permanent board gains, trigger value and buying a new body.
 // A negative value means that even a free cast should wait for a better state.
 function spell(u){
  const c=card(u),id=u.data?.scroll||c.id;
  if(c.type==='英雄技能')return 10;
  if(c.category?.endsWith('时空扭曲'))return 14+c.cost*5;
  if(!BG.tavern(u))return 6;
  let payoff=0;
  const boost=((p.flags.spellA||0)+(p.flags.spellH||0))*.5;
  const proc=(ids.has('BG27_005')?n*.55:0)+(ids.has('BG33_826')?tribe('海盗')*2.5:0)+
   (ids.has('BG34_692')?tribe('亡灵')*1.5:0)+(ids.has('BG37_033')&&c.cost<=2?tribe('海盗')*4:0)+
   (ids.has('BG33_893')&&c.tier<=3?tribe('鱼人')*3:0);
  switch(id){
   case 'BG28_571':return protectedHp||p.hand.includes(u)?8:-1;
   case 'BG28_500':return p.armor>=5?-1:(5-p.armor)*(risk?3:1);
   case 'BG28_810':case 'BG33_815':case 'BG36_303':
    return proc||p.hand.includes(u)||p.shop.includes(u)&&BG.price(s,p,'buy',u)<c.cost?6+proc:0;
   case 'BG28_800':return risk?2:7;
   case 'BG28_884':return risk||p.last<0?1:5;
   case 'BG28_805':return risk||s.turn>9?1:9;
   case 'BG28_827':return 5;
   case 'BG28_512':return shop.length?(n<7?11:3): -1;
   case 'BG28_504':case 'BG33_101':return n<7?8:1;
   case 'BG28_521':case 'BG28_518':case 'BG33_814':case 'BG34_330':return n<7?9:4;
   case 'BG28_886':return risk?3:13;
   case 'BG34_444':return risk?4:19;
   case 'BG28_966':return shop.length&&p.gold>=4?3:0;
   case 'BG35_912':return n&&shop.length?6:-1;
   case 'BG28_830':return p.gold>=8&&shop.some(t=>!t.golden)?7:0;
   case 'BG28_849':return n>=6?6:0;
   case 'BG37_894':return 20;
   case 'BG37_311':return tribe('龙')*6;
   case 'BG37_320':return tribe('野兽')*4;
   case 'BG28_573':return risk?10:4;
   case 'EBG_Spell_037':return 0;
   case 'EBG_Spell_032':return n===7?2:-1;
   case 'BG28_838':return b.some(t=>t.atk+t.hp<32)?17:-1;
   case 'BG28_507':return Math.max(0,...b.filter(v=>!v.shield).map(v=>v.atk*.75));
   case 'BG35_911':if(!tribe('元素')||!shop.length)return -1;return Math.max(...shop.map(stats))*.6;
   case 'BG28_607':case 'BG36_880':
    if(!tribe('恶魔')||!shop.length)return -1;
    return sum(shop,stats)*Math.min(1,(id==='BG28_607'?3:2)/shop.length);
   case 'BG30_804':return n&&value(weak)<10?2:0;
   case 'BG35_951':payoff=Math.min(4,n)*(1.5+boost);break;
   case 'BG33_811':case 'BG33_812':payoff=Math.min(4,n)*(2+boost);break;
   case 'BG33_817':payoff=b.filter(t=>t.shield).length*(3+boost);break;
   case 'BG28_168':payoff=n*(1+boost);break;
   case 'BG28_169':payoff=n*(4+2*boost);break;
   case 'BG34_990':payoff=(n+b.filter(t=>t.golden).length)*(3+boost);break;
   case 'BG34_272':payoff=n*(3+boost)*(1+kinds);break;
   case 'BG31_881':payoff=n*(risk?2:3);break;
   case 'BG31_886':if(!c.related?.length)return 0;payoff=Math.max(12,2*n);break;
   case 'BG28_888':payoff=kinds*(3+boost);break;
   case 'BG28_845':payoff=Math.max(0,...Object.values(counts))*(2+boost);break;
   case 'BG35_149':payoff=(tribe('鱼人')+1)*(2+boost);break;
   case 'BG28_814':payoff=risk?4:12;break;
   case 'BG28_825':case 'BG37_890':case 'BG36_624':case 'BG36_883':payoff=7+boost;break;
   case 'BG28_503':case 'BG28_897':case 'EBG_Spell_014':case 'BG28_520':payoff=2+boost;break;
   default:payoff=5+boost
  }
  if(!n)return -1;
  return payoff+proc
 }
 function score(u){
  if(!card(u))return 0;
  if(!min(u))return spell(u);
  if(triple(u))return 60+value(u);
  if(!safePlay(u))return -1;
  if(magnetic(u))return value(u)+8;
  return gain(u)+(matches(u)?3:0)+(n<7?6:0)
 }
 function aim(list,name,source){
  if(!list?.length)return null;
  const id=source&&base(source);
  if(/夜鬼淘金|禁锢|亲见圣光|子弹上膛/.test(name))return best(list,score);
  if(/搅动汤锅|奥术变易/.test(name))return best(list.filter(t=>p.shop.includes(t)),t=>-score(t));
  if(id==='BG28_838')return best(list.filter(t=>b.includes(t)&&t.atk+t.hp<32),t=>-(t.hp+t.atk)+(t.shield?10:0));
  const negative=/变废为宝|强买强换|咒罚符文|移除|出售|消灭|替换|变形|摧毁|弃掉|吞噬|回到|复制为/.test(name);
  const board=list.filter(t=>b.includes(t));
  return best(board.length?board:list,x=>{
   if(negative)return -value(x);
   if(/圣盾|圣光恩泽/.test(name))return x.shield?-1:x.atk*(x.cleave?2:1)+value(x)*.2;
   if(/复生/.test(name))return x.reborn?-1:(death(x)?12:0)+value(x)*.4;
   if(id==='BG28_845')return sum(b,y=>s.tribes.some(k=>is(y,k)&&is(x,k))?1:0);
   if(/要发财了|变为金色/.test(name))return engine(x)*2+(card(x).tier||0)*2+stats(x)*.15;
   let v=Math.sqrt(value(x))+(x.shield?4:0)+(x.cleave?5:0)+(x.windfury?2:0);
   if(/嘲讽/.test(name))v+=x.taunt?-5:(x.hp||0)*.3-(x.cleave?10:0);
   if(source&&!min(source)&&card(source)){
    if(['BG36_640','BG37_173','BG36_762'].includes(base(x)))v+=12;
    if(ids.has('BG36_704')&&is(x,'鱼人'))v+=10;
    if(/^BG37_89[0123]$/.test(id)&&is(x,'元素'))v+=6;
    if(id==='EBG_Spell_014'&&['BG35_814','BG37_314'].includes(base(x))&&x.atk<6)v+=8
   }
   return v
  })
 }
 return {score,weak,aim,value,matches,triple,risk,protectedHp,gain,magnetic,safePlay}
}
// Place early attackers and death triggers first. Keep a taunt on an edge
// against cleave, with the least valuable neighbour in the second hit zone.
function position(p,act){
 const b=p.board;
 if(b.length<2||b.some(u=>/相邻|最左/.test(card(u).text)&&!u.cleave))return;
 const first=u=>u.atk*(u.cleave?2.5:1)*(u.windfury?1.5:1)*(u.shield?1.3:1)+
   (/进击/.test(card(u).text)?12:0)+(death(u)?4:0)+(u.venom?6:0)-
   (/复仇|每当一个友方.*死亡/.test(card(u).text)?15:0);
 const order=b.slice().sort((x,y)=>first(y)-first(x));
 const taunt=best(order.filter(x=>x.taunt),stats);
 if(taunt&&order.length>=3){
  const i=order.indexOf(taunt);
  order.splice(i,1);
  if(!i)order.unshift(taunt);else order.push(taunt);
  const guard=best(order.filter(x=>x!==taunt&&x!==order[0]&&!x.cleave),x=>
    (death(x)||x.reborn||x.shield?4:0)-Math.sqrt(stats(x))-(scaling(x)?2:0));
  if(guard){order.splice(order.indexOf(guard),1);order.splice(i?order.length-1:1,0,guard)}
 }
 for(let i=0;i<order.length;i++)if(b[i]!==order[i])act('move',order[i],null,{pos:i})
}
function recruit(s,p){
 if(p.out||s.phase!=='recruit')return;
 let moves=0,attempted=new Set(),rolled=0,levelled=false;
 const act=(type,u,t,extra={})=>{let ok=BG.action(s,p,{type,uid:u?.uid,target:t?.uid,...extra});if(ok)moves++;return ok};
 const price=u=>BG.price(s,p,'buy',u);
 for(let step=0;step<65;step++){
  const b=p.board,{score,weak,aim,value,triple,risk,protectedHp,gain,magnetic,safePlay}=plan(s,p);
  let ch=p.choices[0];
  if(ch){
   let id=best(ch.ids,score);
   if(ch.mode==='s:option'){
    if(ch.ids.includes('BG31_886t')&&ch.ids.includes('BG31_886t2'))id=b.length>=7?'BG31_886t2':'BG31_886t';
    if(ch.ids.includes('BG31_881t')&&ch.ids.includes('BG31_881t2'))id=risk?'BG31_881t':'BG31_881t2'
   }
   if(ch.mode==='s:boost'){
    const t=aim(b.filter(x=>ch.ids.includes(String(x.uid))),'强化');
    if(t)id=String(t.uid)
   }
   if(!act('choose',null,null,{id}))break;continue
  }
  if(p.warp){
   let u=best(p.warp.items.filter(v=>card(v).cost<=p.warp.marks),v=>score(v)+card(v).cost*4);
   if(!act(u?'warp':'leave',u))break;continue
  }
  if(p.flags.skipUntil>=s.turn)break;
  const up=BG.price(s,p,'upgrade');
  const threshold=[0,2,5,7,9,11,99][p.tier];
  const tripleBuy=p.shop.some(x=>min(x)&&triple(x)&&price(x)<=p.gold);
  if(!levelled&&up<=p.gold&&p.tier<6&&(up===0||
    s.turn>=threshold&&(!risk||p.gold>=up+3)&&!tripleBuy&&b.length>=Math.min(5,p.tier))){
   if(act('upgrade')){levelled=true;continue}
  }
  let done=false;
  for(let u of p.hand.slice().sort((x,y)=>Number(min(y))-Number(min(x))||score(y)-score(x))){
   if(BG.lock(s,p,u)||attempted.has(u.uid)||BG.price(s,p,'play',u)>p.gold)continue;
   if(min(u)?!safePlay(u):score(u)<0)continue;
   let mag=min(u)?b.filter(v=>BG.magnetic(p,u,v)):[];
   if(min(u)&&b.length===7&&!mag.length){
    if(gain(u)>0||p.hand.length>=10||p.hand.length>=9&&value(u)>=value(weak)*.75){
     if(act('sell',weak)){done=true;break}
    }continue
   }
   let targets=mag.length?mag:BG.target(s,p,u);
   if(!min(u)&&targets?.length===0)continue;
   let t=aim(targets,card(u).text,u);
   if(!min(u)&&t&&p.shop.includes(t)&&!/偷取|酒馆|选择/.test(card(u).text))continue;
   if(act('play',u,t)){done=true;break}
   attempted.add(u.uid)
  }
  if(done)continue;
  // Keep enough gold for a triple or the next body. A discounted shop unit
  // or a spell that recruits one can fill a slot with less than three gold.
  const options=[];
  if(p.hand.length<10)for(const u of p.shop){
   const cost=price(u);if(cost>p.gold)continue;
   const body=min(u),combo=body&&triple(u);
   if(body&&b.length>=7&&!combo&&!magnetic(u)&&gain(u)<=1)continue;
   if(!body&&BG.target(s,p,u)?.length===0)continue;
   const raw=score(u);if(raw<=0)continue;
   let priority=raw/(1+.28*cost);
   if(body&&b.length<7&&p.gold-cost>=3)priority+=2;
   if(!body&&b.length<4&&p.gold-cost<3&&!['BG28_512','BG28_504','BG28_518','BG33_101'].includes(u.id))priority*=.5;
   options.push({u,priority,cost,body,combo})
  }
  const want=best(options,x=>x.priority);
  const reserve=want&&(want.combo||want.body&&b.length<7||want.priority>=8)?want.cost:0;
  for(let k of BGPowers.powers(p)){
   let info=BGPowers.info(s,p,k);if(info.passive||info.reason||info.cost>p.gold||attempted.has(k))continue;
   const name=card(k).name;
   if(info.cost+reserve>p.gold&&!/禁锢|亲见圣光|添砖加瓦|完美犯罪/.test(name))continue;
   if(name==='夜鬼淘金'&&!protectedHp&&(risk||p.hp+p.armor<=10))continue;
   if(/要发财了|招财小猪|克隆展览/.test(name)&&!risk&&s.turn<6)continue;
   if(/强买强换|变废为宝|吞噬|咒罚符文/.test(name)&&(b.length<6||value(weak)>12))continue;
   if(/奥术变易|搅动汤锅/.test(name)&&want)continue;
   let t=aim(info.targets,name+' '+info.desc,k);
   if(info.targets&&!t)continue;
   if(t&&p.shop.includes(t)&&/复生庇佑|圣光恩泽|打磨利刃|灵魂互换/.test(name))continue;
   if(name!=='灵魂互换'||p.round.soul!=null)attempted.add(k);
   if(act('power',null,t,{power:k})){done=true;break}
  }
  if(done)continue;
  for(let u of b){
   let info=BGRecruit.active(s,p,u);if(!info||info.reason||info.cost+reserve>p.gold||attempted.has('a'+u.uid))continue;
   attempted.add('a'+u.uid);
   if(act('activate',u,aim(info.targets,card(u).text,u))){done=true;break}
  }
  if(done)continue;
  if(want&&(want.priority>=1||p.gold<=1)&&act('buy',want.u))continue;
  // Do not break the pair (or the elemental wildcard) to pay for a triple.
  const missing=best(p.shop.filter(x=>min(x)&&triple(x)),score);
  if(missing&&b.length>=4&&p.hand.length<10){
   const sell=best(b.filter(x=>x.id!==missing.id&&x.id!=='BG26_175'&&
    !(missing.id==='BG26_175'&&is(x,'元素'))&&p.gold+BG.price(s,p,'sell',x)>=price(missing)),x=>-value(x));
   if(sell&&value(sell)<value(missing)+10&&act('sell',sell))continue;
   break
  }
  if(!levelled&&!risk&&p.tier<6&&up<=p.gold&&act('upgrade')){levelled=true;continue}
  const roll=BG.price(s,p,'refresh');
  const blood=!p.free&&!roll&&b.some(x=>base(x)==='BG26_524')&&!protectedHp;
  if(rolled++<12&&roll<=p.gold&&!(blood&&(risk||p.hp+p.armor<=8))&&act('refresh'))continue;
  break
 }
 const {score,triple}=plan(s,p);
 if(!p.frozen&&!p.choices.length&&p.shop.some(u=>min(u)?triple(u)||score(u)>24:score(u)>17))act('freeze');
 position(p,act);
 return moves
}
function finish(s,record=true,auto=false){
 if(s.phase!=='recruit')return false;
 for(const p of BG.sample(s,BG.alive(s),8))if(p.i||auto)recruit(s,p);
 return BG.combat(s,record)
}
return {recruit,finish,plan}
})();
