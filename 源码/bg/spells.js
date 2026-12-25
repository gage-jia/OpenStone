// Tavern spells, spellcraft and timewarped spells. Targets are actual live instances.
globalThis.BGSpells=(()=>{
'use strict';
const {is,min,base,pick,sample,card,give,buff,unit,choice,coins}=BG;
const extra=['taunt','shield','windfury','reborn','sturdy','venom'];
const any='EBG_Spell_014 BG28_503 BG28_897 BG37_891 BG28_518 BG36_883 BG28_520 BG30_804 BG37_892 BG32_337 BG36_624 BG28_698 BG37_893 BG28_825 BG28_845 BG35_912 BG35_149 BG37_901 BG37_890 BG31_886t BG28_838 EBG_Spell_038 BG28_507 BG34_Treasure_905 BG34_Treasure_933 BG34_Treasure_940 BG37_Giant_886 BG37_Giant_889 BG34_Treasure_955'.split(' ');
const invocations={BG37_891:[3,'taunt'],BG37_892:[4,'reborn'],BG37_893:[5,'windfury'],BG37_890:[6,'shield']};
const both=p=>p.board.concat(p.shop.filter(min));
const typed=u=>BG.tribes.some(k=>is(u,k));
const types=(s,t)=>s.tribes.filter(k=>is(t,k));
const stock=(s,p,tier)=>BG.pool(s,p,tier).filter(id=>card(id).tier===tier);
const inc=(obj,k,n=1)=>obj[k]=(obj[k]||0)+n;
function targets(s,p,u){
 let id=u.data.scroll||u.id;
 if(id==='BG31_886'&&!both(p).length)return null;
 if(['BG28_518','BG28_845','BG35_912','EBG_Spell_038','BG34_Treasure_940'].includes(id)||/^BG34_Giant_324/.test(id))return both(p).filter(typed);
 if(any.includes(id)||/^(BG20_GEM|BG34_Giant_035)/.test(id))return both(p);
 switch(id){
 case 'BG37_900':return both(p).filter(t=>is(t,'亡灵'));
 case 'BG28_814':case 'EBG_Spell_032':return p.board;
 case 'BG35_911':return p.board.filter(t=>is(t,'元素'));
 case 'BG36_880':case 'BG28_607':return p.board.filter(t=>is(t,'恶魔'));
 case 'EBG_Spell_017':return p.board.filter(t=>!t.golden&&card(t).tier<=4);
 default:return null
 }
}
function lock(s,p,u){
 if(u.data.left>0)return '宝箱还需 '+u.data.left+' 回合';
 if(u.data.unlock>s.turn)return '下回合解锁';
 if(u.id==='BG34_Treasure_610'&&!u.data.scroll)return '下回合变化';
 return ''
}
function discover(s,p,ids,mode='pool',data={},title='发现'){
 choice(s,p,sample(s,[...new Set(ids)],3),title,'s:'+mode,data)
}
function transform(s,t,id,a,h){
 if(!id||!t)return;
 BG.release(s,t);Object.assign(t,unit(s,id),{uid:t.uid});
 if(a!=null){t.atk=a;t.hp=t.maxHp=h}
}
function choose(s,p,ch,id){
 let m=ch.mode.slice(2),d=ch.data,t=both(p).concat(p.hand).find(v=>v.uid===d.uid),u;
 if(m==='power'){p.power=id;p.used=false;BGPowers.init(s,p,id);return}
 if(m==='gift'){if(t)BGPowers.dark(s,p,t,id);return}
 if(m==='transform'){if(t)transform(s,t,id,40,40);return}
 if(m==='option'){
  if(id==='BG31_886t'){choice(s,p,both(p).map(t=>String(t.uid)),'选择一个随从','s:boost',{...d,labels:Object.fromEntries(both(p).map(t=>[t.uid,card(t).name]))});return}
  if(id==='BG31_881t2')(p.flags.tomorrow??=[]).push(d);
  else for(let v of p.board)buff(v,2+d.a,2+d.h);
  return
 }
 if(m==='boost'){let v=both(p).find(t=>t.uid===+id);if(v)buff(v,12+2*d.a,12+2*d.h);return}
 if(m==='copy'){let v=d.team.find(t=>t.id===id);u=unit(s,id);for(let k of ['atk','hp','maxHp',...extra])u[k]=v[k];if(d.fixed){u.atk=u.hp=u.maxHp=20}}
 else u=unit(s,id);
 if(m!=='copy'&&s.stock[id]>0){s.stock[id]--;u.copies=1}
 if(m==='reborn')u.reborn=true;
 if(m==='gold')BG.golden(s,p,u);
 if(m==='lock')u.data.unlock=s.turn+1;
 if(m==='grave')u.data.die=s.turn;
 if(m==='dark')BGPowers.dark(s,p,u);
 give(s,p,u);BG.trigger(s,p,'discover',{u})
}
function racePool(s,p,t,tier){
 const tags=types(s,t);return (tier?stock(s,p,tier):BG.pool(s,p)).filter(id=>tags.some(r=>is(id,r)))
}
function majority(s,p){
 const counts=s.tribes.map(r=>p.board.filter(v=>is(v,r)).length);
 const tag=pick(s,s.tribes.filter((r,i)=>counts[i]===Math.max(...counts)));
 return BG.pool(s,p).filter(id=>is(id,tag))
}
function shop(s,p,ids,n){
 for(let u of p.shop)BG.release(s,u);p.shop=[];
 for(let i=0;i<n;i++){
  const id=pick(s,ids.filter(k=>s.stock[k]!==0));if(!id)break;
  const u=unit(s,id);if(min(u)){u.copies=1;s.stock[id]--;buff(u,p.flags.shopA||0,p.flags.shopH||0);BGRecruit.decorate(s,p,u)}p.shop.push(u)
 }
 BG.trigger(s,p,'refresh',{auto:false})
}
function cast(s,p,u,t){
 const f=p.flags,b=p.board,id=u.data.scroll||u.id,c=card(id),shopUnits=p.shop.filter(min);
 const bonus=(u.data.spellBoost||0)+BGRecruit.aura(p),a=BG.tavern(u)?bonus+(f.spellA||0):0,h=BG.tavern(u)?bonus+(f.spellH||0):0;
 const plus=(v,x,y=x,n=1)=>{if(v)buff(v,(x+a)*n,(y+h)*n)};
 const group=(arr,x,y=x,n=1)=>arr.forEach(v=>plus(v,x,y,n));
 const many=(n,fn)=>{for(let i=0;i<n;i++)fn(i)};
 const add=(id,n=1)=>many(n,()=>give(s,p,id));
 const random=ids=>add(pick(s,ids));
 const find=(ids,m,d,title)=>discover(s,p,ids,m,d,title);
 const pool=BG.pool(s,p),warp=(size,cost,onlyMinion=false)=>BG.all.filter(v=>v.category===size+'型时空扭曲'&&v.cost===cost&&(!onlyMinion||min(v))&&(!v.subsets.length||v.subsets.some(x=>s.tribes.includes(x)))).map(v=>v.id);
 if(id.includes('_HeroPowerSpell_')){f.extraPower=c.related[0];f.extraUsed=false;BGPowers.init(s,p,f.extraPower);return}
 if(id.startsWith('BG20_GEM')){BG.gem(s,p,t);if(a||h)buff(t,a,h);
  if(is(t,'野猪人')){let k={Taunt:'taunt',DivineShield:'shield',Reborn:'reborn'}[id.split('_')[2]];if(k)t[k]=true}return}
 if(invocations[id]){let [n,k]=invocations[id];plus(t,n);if(is(t,'元素'))BG.temp(t,k);return}
 if(/小袋钱币|大袋钱币|补贴铸币/.test(c.name)){coins(p,Number(c.text.match(/\d+/)?.[0]||1));return}
 switch(id){
 case 'TB_BaconShop_Triples_01':case 'TB_BaconShop_HP_101t2':{
  const tier=u.data.tier||Math.min(p.tier+1,6);
  const bonus=b.filter(t=>base(t)==='BG33_HERO_000_Buddy').reduce((x,t)=>x+(t.golden?2:1),0);
  find(stock(s,p,tier),inc(p.round,'reward')<=bonus?'gold':'pool',{},'三连奖励 · 等级 '+tier);break}
 case 'EBG_Spell_014':plus(t,4,0);break;
 case 'BG28_503':plus(t,0,3);t.taunt=true;break;
 case 'BG28_810':case 'BG28_571':coins(p,1);break;
 case 'BG28_897':plus(t,2);break;
 case 'BG28_966':group(shopUnits,1,2);break;
 case 'BG28_504':random(stock(s,p,1));break;
 case 'BG28_512':{let v=pick(s,shopUnits);if(v){BG.remove(p.shop,v);add(v)}break}
 case 'BG33_101':find(stock(s,p,1));break;
 case 'BG28_827':p.free+=2;break;
 case 'BG28_518':random(racePool(s,p,t).filter(x=>x!==base(t)));break;
 case 'BG34_330':find(stock(s,p,p.tier),'lock');break;
 case 'BG35_951':group(sample(s,b,4),1,2);break;
 case 'BG36_883':plus(t,2,3);(t.data.bread??=[]).push([4+a,6+h]);break;
 case 'BG28_805':inc(f,'cap');break;
 case 'BG28_800':inc(f,'nextGold',2);break;
 case 'BG28_884':inc(f,'bet');break;
 case 'BG28_520':plus(t,1,2);t.taunt=!t.taunt;break;
 case 'BG30_804':transform(s,t,pick(s,stock(s,p,Math.min(7,(card(t).tier||1)+1))),t.atk,t.hp);break;
 case 'BG37_900':inc(t.data,'skeleton');break;
 case 'BG28_814':inc(t.data,'echoA',3+a);inc(t.data,'echoH',3+h);break;
 case 'BG28_886':case 'BG34_Treasure_917':
  inc(f,'shopA',2+a);inc(f,'shopH',2+h);group(shopUnits,2);
  if(id.endsWith('917')){f.seven=true;fill(s,p)}break;
 case 'BG28_168':group(b,1);break;
 case 'BG32_337':plus(t,1,1,1+extra.filter(k=>b.some(u=>u[k])).length);break;
 case 'BG33_811':group(sample(s,b,4),0,4);break;
 case 'BG33_812':group(sample(s,b,4),4,0);break;
 case 'BG33_813':plus(b[0],6);break;
 case 'BG33_814':random(majority(s,p));break;
 case 'BG33_815':case 'BG36_303':coins(p,2);break;
 case 'BG36_624':plus(t,4,8);break;
 case 'BG28_521':find(majority(s,p));break;
 case 'BG31_881':case 'BG31_886':choice(s,p,c.related,'抉择','s:option',{a,h});break;
 case 'BG28_698':{
  BG.gem(s,p,t,3);let arr=b.includes(t)?b:p.shop,i=arr.indexOf(t);
  for(let q of [arr[i-1],arr[i+1]].filter(Boolean)){
   let x=q.data.gemA||0,y=q.data.gemH||0;buff(q,-x,-y);buff(t,x,y);
   inc(t.data,'gemA',x);inc(t.data,'gemH',y);q.data.gemA=q.data.gemH=0
  }break}
 case 'BG33_817':group(b.filter(v=>v.shield),4,2);break;
 case 'BG34_444':(f.wind??=[]).push([10+a,10+h]);break;
 case 'BG35_911':{let v=shopUnits.sort((x,y)=>y.hp-x.hp)[0];if(v)plus(t,Math.ceil(v.atk/2),Math.ceil(v.hp/2));break}
 case 'BG37_320':inc(f,'beastA',2+a);inc(f,'beastH',2+h);break;
 case 'BG28_825':plus(t,7);t.taunt=true;break;
 case 'BG28_845':group(both(p).filter(v=>types(s,t).some(r=>is(v,r))),2);break;
 case 'BG28_888':{const used=new Set();for(let r of s.tribes){let v=pick(s,b.filter(x=>is(x,r)&&!used.has(x)));if(v){plus(v,3);used.add(v)}}break}
 case 'BG34_888':find(pool.filter(x=>is(x,'亡灵')),'grave');break;
 case 'BG35_912':(f.shopRace??=[]).push({types:types(s,t),a:3+a,h:3+h});applyRaces(p);break;
 case 'BG35_149':plus(t,2);group(b.filter(v=>is(v,'鱼人')),2);break;
 case 'BG36_884':add('EBG_Spell_014',3);break;
 case 'BG37_901':many(2,()=>{let x=unit(s,pick(s,BG.pool(s,p,p.tier,'酒馆法术').filter(x=>x!==id)));BG.cast(s,p,x,BG.target(s,p,x)?.includes(t)?t:null)});break;
 case 'BG36_880':case 'BG28_607':for(let v of sample(s,shopUnits,id==='BG36_880'?2:3)){
  BG.remove(p.shop,v);BG.release(s,v);buff(t,v.atk,v.hp);
  BG.trigger(s,p,'eat',{u:t,t:v});if(id==='BG36_880')for(let key of extra)if(v[key])t[key]=true
 }break;
 case 'BG28_601':add(pick(s,pool.filter(x=>is(x,'鱼人'))),2);break;
 case 'BG31_819':add('BG31_818');add('BG31_816');break;
 case 'BG28_849':shop(s,p,BG.pool(s,p,p.tier,'酒馆法术'),p.shop.length||4);break;
 case 'BG34_889':case 'BG28_573':case 'BG31_889':(f.combatSpells??=[]).push(id);break;
 case 'BG34_990':group(b,3);group(b.filter(x=>x.golden),3);break;
 case 'EBG_Spell_037':find(BGPowers.options(s,p),'power');break;
 case 'BG28_500':p.armor=5;break;
 case 'BG28_GIL_836':find(pool.filter(x=>/战吼[，：]/.test(card(x).text)));break;
 case 'BG28_882':find(pool.filter(x=>/亡语[，：]/.test(card(x).text)));break;
 case 'BG37_894':for(let k of Object.keys(invocations))add(k);break;
 case 'EBG_Spell_032':if(BG.sell(s,p,t))buff(pick(s,b),t.atk,t.hp);break;
 case 'BG28_830':BG.golden(s,p,pick(s,shopUnits));break;
 case 'BG28_838':t.atk=t.hp=t.maxHp=20;break;
 case 'EBG_Spell_038':shop(s,p,racePool(s,p,t),[0,4,5,5,6,6,7][p.tier]);break;
 case 'BG37_311':for(let v of b.filter(x=>is(x,'龙'))){inc(v.data,'echoA',2+a);inc(v.data,'echoH',2+h)}break;
 case 'BG28_169':group(b,2,2,2);break;
 case 'EBG_Spell_017':case 'BG34_Treasure_955':BG.golden(s,p,t);break;
 case 'BG28_507':t.shield=true;break;
 case 'BG34_272':group(b,3,3,1+s.tribes.filter(k=>b.some(x=>is(x,k))).length);break;
 case 'BG31_896':find(stock(s,p,7));break;
 case 'BG34_Treasure_900':case 'BG34_Treasure_609':add(c.related[0]);(f.eachStart??=[]).push(c.related[0]);break;
 case 'BG34_Treasure_300':inc(f,'marks');break;
 case 'BG34_Treasure_607':many(3,i=>random(stock(s,p,i+1)));break;
 case 'BG37_Giant_880':coins(p,2+(u.data.growth||0));break;
 case 'BG34_Treasure_301':find(warp('大',1),'lock');break;
 case 'BG34_Treasure_606':case 'BG35_MagicItem_812t':BGPowers.prize(s,p,3);if(id.endsWith('606'))(f.prizeTurns??=[]).push(s.turn);break;
 case 'BG37_Giant_882':find(majority(s,p),'dark');break;
 case 'BG34_Treasure_905':plus(t,2);buff(t,t.atk,t.hp);break;
 case 'BG34_Treasure_933':find(stock(s,p,6),'transform',{uid:t.uid});break;
 case 'BG34_Treasure_934':p.armor+=10;break;
 case 'BG34_Treasure_937':find(BG.pool(s,p,6).filter(x=>card(x).tier>=5&&card(x).text.includes('亡语')),'reborn');break;
 case 'BG34_Treasure_940':many(3,i=>random(racePool(s,p,t,4+i)));break;
 case 'BG34_Treasure_953':many(2,i=>find(warp('小',1+i,true)));break;
 case 'BG34_Treasure_966':case 'BG34_Treasure_902':{let team=p.previous||[];find(team.map(v=>v.id),'copy',{team,fixed:id.endsWith('966')});break}
 case 'BG37_Giant_885':many(2,()=>find(stock(s,p,6),'dark'));break;
 case 'BG37_Giant_886':{let v=give(s,p,base(t));if(v)find(BGPowers.darks(s,p,v),'gift',{uid:v.uid});break}
 case 'BG37_Giant_889':for(let k of extra)t[k]=true;break;
 case 'BG34_Treasure_903':many(3,()=>find(stock(s,p,p.tier)));break;
 case 'BG34_Treasure_912':add('BG28_897',Math.max(0,10-p.hand.length));inc(f,'spellA',3);inc(f,'spellH',3);break;
 case 'BG34_Treasure_932':inc(f,'cap',4);coins(p,4);break;
 case 'BG34_Treasure_919':many(2,()=>find(stock(s,p,7)));break;
 case 'BG37_Giant_887':p.round.wisdom=true;break;
 case 'BG34_Treasure_625':find(stock(s,p,7),'gold');break;
 case 'BG34_Giant_035t':case 'BG34_Giant_035t_G':BG.temp(t,'shield');break;
 case 'BG34_Giant_324_Gt':case 'BG34_Giant_324t':for(let v of shopUnits)transform(s,v,pick(s,racePool(s,p,t,card(v).tier)));break;
 }
}
function fill(s,p){
 const ids=BG.pool(s,p);
 while(p.shop.length<7){
  const id=pick(s,ids.filter(x=>s.stock[x]>0));if(!id)break;
  let u=unit(s,id);s.stock[id]--;u.copies=1;buff(u,p.flags.shopA||0,p.flags.shopH||0);BGRecruit.decorate(s,p,u);p.shop.push(u)
 }
}
function applyRaces(p){
 const list=p.flags.shopRace||[];
 for(let v of p.shop.filter(min)){
  for(const x of list.slice(v.data.raceBoost||0))if(x.types.some(r=>is(v,r)))buff(v,x.a,x.h);
  v.data.raceBoost=list.length
 }
}
function trigger(s,p,event,x){
 const f=p.flags,u=x.u;
 if(event==='refresh'){
  if(f.seven)fill(s,p);applyRaces(p);
  for(let [a,h] of f.wind||[])buff(pick(s,p.shop.filter(min)),a,h);
  if(p.round.wisdom&&BG.rand(s,3)===0){
   const id=pick(s,p.board.filter(v=>!v.golden&&s.stock[base(v)]>0));
   if(id&&p.shop.length){let v=unit(s,base(id));v.copies=1;s.stock[v.id]--;BG.release(s,p.shop[0]);p.shop[0]=v}
   else for(let v of p.shop.filter(min))buff(v,5)
  }
 }
 if(event==='start'){
  for(let v of p.hand.slice()){
   if(v.id==='BG36_520t'&&--v.data.left<=0){
    BG.remove(p.hand,v);let id=pick(s,BG.pool(s,p).filter(id=>typed(id)&&card(id).gold));if(id)give(s,p,card(id).gold)
   }
   if(v.id==='BG37_Giant_880')inc(v.data,'growth');
   if(v.id==='BG34_Treasure_610'||v.data.scrollBase){
    const c=pick(s,BG.all.filter(k=>k.category==='小型时空扭曲'&&k.cost===2&&k.id!==v.id&&(!k.subsets.length||k.subsets.some(x=>s.tribes.includes(x)))));
    if(c){const uid=v.uid;Object.assign(v,unit(s,c.id),{uid});v.data.scrollBase=true}
   }
   if(v.data.breakfast){for(let [a,h] of v.data.breakfast)buff(v,a,h);delete v.data.breakfast}
  }
  for(let v of both(p))if(v.data.breakfast){for(let [a,h] of v.data.breakfast)buff(v,a,h);delete v.data.breakfast}
  for(let d of f.tomorrow||[])for(let v of p.board)buff(v,4+2*d.a,4+2*d.h);
  delete f.tomorrow;for(let id of f.eachStart||[])give(s,p,id);
  for(let turn of f.prizeTurns||[])if((s.turn-turn)%3===0)BGPowers.prize(s,p,3)
 }
 if(event==='discard'&&u.id==='BG36_303')inc(f,'cap',2);
 if(event==='play'&&u.data.die===s.turn&&p.board.includes(u)){
  let pos=p.board.indexOf(u);BG.remove(p.board,u);BGFight.rattle(s,p,u,pos);BG.release(s,u)
 }

 if(event==='after'){
  if(f.bet){inc(f,'nextGold',f.bet*(x.won?3:x.lost?0:1));delete f.bet}
  for(let v of both(p).concat(p.hand))if(v.data.bread){if(x.won)v.data.breakfast=v.data.bread;delete v.data.bread}
 }
}
return {cast,targets,trigger,choose,lock}
})();
