// Exercise the presentation against genuine legal plays and saved copies.
const check=require('node:assert/strict');
const {fresh,c,act,E}=require('./exp-units.cjs');
const source=require('node:fs').readFileSync(__dirname+'/../active-text.js','utf8');
const {panel,text,face}=require('node:vm').runInNewContext(source+'\nActiveText',{E});
const play=(s,k,target)=>{
 const p=s.p[0],index=p.hand.length;
 E.give(s,p,c(k));
 act(s,E.actions(s).find(a=>a.type==='play'&&a.index===index&&(!target||a.target===target.uid)))
};
const cast=(s,i,target)=>act(s,E.actions(s).find(a=>a.type==='play'&&a.index===i&&a.target===target.uid));
const powers=E.library.filter(v=>E.expAbilities({id:v.id}).length>0);
check.equal(powers.length,12);
let n=0;
for(const game of powers){
 const s=fresh(),[p,q]=s.p;
 const ids=E.expAbilities({id:game.id});
 const held=panel(s,p,game);
 check.equal((held.match(/data-ability=/g)||[]).length,ids.length);
 check.equal((held.match(/未用/g)||[]).length,ids.length);
 const u=E.summon(s,q,game);u.xSpent=[ids[0]];
 const snapshot=JSON.stringify(s),html=panel(s,q,game,u);
 check.equal(JSON.stringify(s),snapshot);
 check.equal((html.match(/已用/g)||[]).length,1);
 for(const key of ids){
   check(html.includes(E.byCode(key).name),key);n++
 }
 check.equal(panel(s,p,game),held);
 u.silenced=true;
 check.equal((panel(s,q,game,u).match(/沉默/g)||[]).length,ids.length-1)
}
check.equal(n,40);
{
 const s=fresh(),[p,q]=s.p;
 check.equal(panel(s,p,c('TIME_053')),'');
 const u=E.summon(s,p,c('TTN_075'));
 act(s,E.actions(s).find(a=>a.type==='location'&&a.uid===u.uid));
 act(s,{type:'choose',index:s.choice.ids.indexOf(c('TTN_075t2').id)});
 check(panel(s,p,c('TTN_075'),u).includes('造成10点伤害'));
 check(panel(s,p,c('TTN_075'),u).includes('随机施放2个法师奥秘'));
 const menu={...s,choice:{xGod:true,actor:u.uid,side:p.side,ids:[c('TTN_075t').id]}};
 check(text(menu,p,c('TTN_075t')).includes('10点'));
 p.xEye=['BE_013t1','BE_013t2','BE_013t3','BE_013t4'];
 check(panel(s,p,c('BE_013')).includes('造成24点伤害'));
 check(panel(s,p,c('BE_013')).includes('8个2/2'));
 const eye=E.summon(s,p,c('BE_013'));
 menu.choice.ids=[c('BE_013t3').id];menu.choice.actor=eye.uid;
 check(text(menu,p,c('BE_013t3')).includes('20点'));
 delete menu.choice.actor;
 check.equal(text(menu,p,c('BE_013t3')),'');
 const god=E.summon(s,q,c('BE_017'));
 check(panel(s,q,c('BE_017'),god).includes('无目标'))
}
{
 const s=fresh(),[p,q]=s.p,god=c('BE_784');
 check(text(s,p,god).includes('还剩30点'));
 play(s,'TIME_053');
 check(text(s,p,god).includes('已消耗'+c('TIME_053').cost+'点'));
 check(text(s,q,god).includes('还剩30点'));
 p.xUnitMana=21;play(s,'BE_784');
 check(text(s,p,god).includes('已完成'));
 check(!face(s,p,god).includes('还剩30点'));
 p.xDeadTurn=s.turn;p.xDead=2;
 check(text(s,p,c('BE_565')).includes('还剩3个'));s.turn++;
 check(text(s,p,c('BE_565')).includes('还剩5个'));
 check(text(s,p,c('BE_254'),-1,{xThaw:9}).includes('还剩9点'));
 check(text(s,p,c('BE_254'),-1,{xThaw:0}).includes('已解冻'))
}
{
 const s=fresh(),[p,q]=s.p;
 function target(hp){const u=E.summon(s,q,c('TIME_053'));u.hp=u.maxHp=hp;return u}
 play(s,'WW_393',target(3));play(s,'WW_393',target(8));
 check.equal(p.hand.length,2);
 const copy=JSON.parse(JSON.stringify(s)),pl=copy.p[0];
 for(const [i,n] of [7,2].entries()){
  const item=E.card(pl.hand[i]);
  check.equal(item.payload,n);
  check(face(copy,pl,item,i).includes(n+'点伤害'));
  check(!face(copy,pl,item,i).includes('余下'));
  pl.tempPower=2;
  check(text(copy,pl,item,i).includes(n+2+'点伤害'));
  check(text(copy,pl,item).includes(n+'点伤害'));delete pl.tempPower
 }
 const recipient=target(15);cast(s,0,recipient);check.equal(recipient.hp,8);
 cast(s,0,recipient);check.equal(recipient.hp,6);
 const full=k=>E.card(E.modifyCard(c(k),{payload:4}));
 check(text(s,p,full('WW_395t')).includes('恢复4点'));
 check(text(s,p,full('WW_052t2')).includes('召唤4个'));
 check(text(s,p,c('TTN_071')).includes('+2'))
}
{
 for(let i=30;i<=38;i++)for(let j=30;j<=38;j++)if(i!==j){
   const potion=E.card(E.modifyCard(2739,{payload:i*100+j}));
   check.equal(potion.faceCode,'VAC_523t');
   const rendered=face(null,null,potion).replace(/<[^>]*>/g,'');
   check.equal(rendered,E.card(2700+i).text+E.card(2700+j).text)
 }
 const variant=(k,payload)=>E.card(E.modifyCard(k,{payload}));
 check(text(null,null,variant(2716,7)).includes('（7）'));
 check(text(null,null,variant(2717,c('CORE_CS2_029').id)).includes('火球术'));
 check(text(null,null,variant(c('VAC_922'),1)).includes('持续4回合'));
 check(text(null,null,variant(c('WW_393t'),8)).includes('8点伤害'))
}
console.log('OK 12 Titans and Old Gods, 40 abilities, progress, independent bottles, 72 potion pairs, spell power and saved copies')
