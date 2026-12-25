// Exercise feature state through the same legal actions and save format as a game.
const assert=require('node:assert/strict'),{fresh,c,act,E}=require('./exp-units.cjs');
const {equal:eq}=assert,hand=(p,i=0)=>E.card(p.hand[i]);
const play=(s,k)=>{
 const p=s.p[s.active],i=p.hand.length;
 E.give(s,p,c(k));act(s,E.actions(s).find(a=>a.type==='play'&&a.index===i))
};
const loc=(s,u)=>E.actions(s).find(a=>a.type==='location'&&a.uid===u.uid);
const flip=s=>{act(s,{type:'end'});act(s,{type:'end'})};
const choose=(s,k)=>act(s,{type:'choose',index:typeof k==='number'?k:s.choice.ids.findIndex(i=>E.card(i).code===k)});
const power=(s,u,k)=>{act(s,loc(s,u));choose(s,k)};
const copy=s=>JSON.parse(JSON.stringify(s));
let n=0;
function test(name,run){try{run();console.log('OK',name);n++}catch(err){console.error('FAIL',name,err.stack);process.exitCode=1}}
test('古神每回合两项，选择凭存档恢复，耗尽后可攻击',()=>{
 let s=fresh();const [p,q]=s.p;q.armor=0;
 play(s,'BE_013');const u=p.board[0];power(s,u,'BE_013t1');eq(q.hp,54);
 power(s,u,'BE_013t4');eq(p.board.filter(v=>v.guard&&v.atk===2&&v.hp===2).length,2);
 assert(!loc(s,u));assert(!E.actions(s).some(a=>a.from===u.uid));
 flip(s);power(s,u,'BE_013t2');eq(p.board[1].atk,4);eq(p.board[2].hp,4);
 E.summon(s,q,c('CORE_CS2_042'));flip(s);act(s,loc(s,u));s=copy(s);
 choose(s,'BE_013t3');eq(E.boardTargets(s).length,1);choose(s,0);eq(E.expAbilities(s.p[0].board[0]).length,0);
 assert(E.actions(s).some(a=>a.from===u.uid));eq(s.p[0].xEye.length,4)
});
test('复制古神不会共用之后的技能消耗',()=>{
 const s=fresh(),[p]=s.p;play(s,'BE_013');const u=p.board[0];
 power(s,u,'BE_013t1');play(s,'TTN_940');choose(s,'TTN_940a');
 const other=p.board.find(v=>v!==u&&v.id===u.id);assert(other);
 power(s,u,'BE_013t2');eq(other.xSpent.length,1);
 assert(E.expAbilities(other).includes('BE_013t2'));assert(!E.expAbilities(u).includes('BE_013t2'))
});
test('双技能法术不能重选同一项',()=>{
 const s=fresh();play(s,'BE_778');choose(s,'BE_013t4');
 assert(!s.choice.ids.includes(c('BE_013t4').id));choose(s,'BE_013t2');eq(s.p[0].board[0].atk,4)
});
test('泰坦冻结、使用次数、计费和效果翻倍',()=>{
 const s=fresh(),[p,q]=s.p;q.armor=0;play(s,'TTN_075');const u=p.board[0];u.frozen=true;assert(!loc(s,u));u.frozen=false;
 power(s,u,'TTN_075t2');assert(!loc(s,u));q.hand=[c('CORE_CS2_029').id];
 act(s,{type:'end'});eq(E.cost(s,q,0),5);act(s,{type:'end'});power(s,u,'TTN_075t');choose(s,0);eq(q.hp,50);
 flip(s);power(s,u,'TTN_075t3');assert(p.secrets.length>=1);assert(!loc(s,u));
 flip(s);assert(E.actions(s).some(a=>a.from===u.uid));
});
test('古神代打额外回合每局一次',()=>{
 const s=fresh(),[p]=s.p;play(s,'BE_009');eq(s.active,0);eq(s.turn,2);eq(p.xAutoTurn,s.turn);
 flip(s);p.mana=20;const turn=s.turn;play(s,'BE_009');eq(s.turn,turn);assert(p.xAutoTurn!==turn)
});
test('亚煞极检查实际消耗，免疫下回合失效',()=>{
 const s=fresh(),[p]=s.p;p.xUnitMana=30-c('BE_784').cost;play(s,'BE_784');eq(p.board[0].immune,true);flip(s);assert(!p.board[0].immune)
});
test('发掘按职业轮换，快枪和亡语分别计数',()=>{
 for(const job of E.jobs){
   const s=fresh(job),[p]=s.p;
   const top=E.library.find(x=>x.cost===4&&/^(WW_001t|DEEP_999t)/.test(x.code)&&x.jobs.includes(job));
   for(let i=0;i<5;i++){p.mana=20;play(s,'WW_334');eq(hand(p,i).cost,1+i%(top?4:3));if(i===3&&top)eq(hand(p,i).code,top.code)}
 }
 const s=fresh(),[p]=s.p;play(s,'WW_417');eq(p.xDigs,2);
 E.damage(s,p.board[0],99,s.p[1]);E.settle(s);eq(p.xDigs,3)
});
test('疫病连续抽取，三种效果及无限重洗',()=>{
 const s=fresh(),[p,q]=s.p;p.armor=0;q.hp=50;p.xEndless=true;
 p.deck=['CORE_CS2_029','TTN_450t','TTN_450t2','TTN_450t3'].map(k=>c(k).id);
 E.draw(s,p);eq(p.hp,54);eq(q.hp,52);eq(q.board.length,1);eq(q.board[0].atk,2);eq(p.deck.length,3);eq(p.hand.length,1);eq(E.cost(s,p,0),5);
 act(s,{type:'play',index:0,target:1});assert(!p.xFrost);eq(p.mana,15);
});
test('仪式只计算己方回合，重载后只结算一次',()=>{
 let s=fresh();play(s,'BE_085');flip(s);eq(s.p[0].board.length,0);s=copy(s);flip(s);eq(s.p[0].board.length,2);
 assert(s.p[0].board.every(v=>v.guard&&v.atk===2&&v.hp===4));flip(s);eq(s.p[0].board.length,2)
});
test('预备一次性支付、本回合锁定、额外减费',()=>{
 const s=fresh(),[p]=s.p;p.mana=1;E.give(s,p,c('CATA_EVENT_401'));act(s,{type:'prepare',index:0});eq(p.mana,0);p.mana=10;
 assert(!E.actions(s).some(a=>a.index===0));flip(s);eq(E.cost(s,p,0),1);assert(!E.actions(s).some(a=>a.type==='prepare'&&a.index===0));
 act(s,{type:'play',index:0});eq(E.spellDamage(p),1)
});
test('拼装本体、说明与减费跨存档保留',()=>{
 let s=fresh();play(s,'BE_114');const {body:base,options}=E.assemblyPreview(s);
 const rule=options[0];s=copy(s);choose(s,0);const p=s.p[0];
 eq(hand(p).code,base.code);eq(hand(p).cost,Math.max(0,base.cost-2));eq(E.assembledRule(p,0).text,rule.text);
 act(s,E.actions(s).find(a=>a.type==='play'));eq(p.board[0].xDonor,rule.xDonor)
});
test('旧存档中拼装随从可交易，重抽后复制仍保留效果与属性',()=>{
 let s=fresh('法师',70);
 s.choice={mode:'buff',xAssembly:'BE_740',ids:[c('VAC_337').id],side:0};
 choose(s,'VAC_337');
 assert.equal(s.choice.body,c('VAC_337').id);
 s.choice.ids=[c('WW_827').id];choose(s,'WW_827');
 const p=s.p[0],base=c('VAC_337');
 p.deck=[c('BE_550').id];act(s,{type:'trade',index:0});s=copy(s);
 const owner=s.p[0];E.draw(s,owner);eq(owner.hand.length,3);
 for(const i of [1,2]){
   const held=hand(owner,i);
   eq(held.atk,base.atk+2);eq(held.hp,base.hp+3);eq(E.assembledRule(owner,i).code,'WW_827');
   const free=E.modifyCard(held,{setCost:0,shield:true,atk:1});
   assert(Number.isSafeInteger(free));eq(E.card(free).xDonor,c('WW_827').id);
   assert(E.card(free).shield);eq(E.card(free).cost,0);eq(E.card(free).atk,held.atk+1)
 }
 act(s,{type:'play',index:1});act(s,{type:'end'});
 eq(hand(owner,2).code,'WW_816t')
});
test('拉夏拼装被动技能，禁止主动释放',()=>{
 const s=fresh(),[p]=s.p;play(s,'BE_004');const rule=E.card(s.choice.ids[0]);choose(s,0);
 eq(p.xPassive,rule.id);assert(E.skillFor(p).text.includes(rule.text));assert(!E.actions(s).some(a=>a.type==='skill'));act(s,{type:'end'})
});
test('四位古神和八位泰坦的全部技能可在实战选择',()=>{
 let abilities=0;
 for(const k of ['BE_013','BE_009','BE_017','BE_784',...E.library.filter(x=>x.mechanics?.includes('TITAN')).map(x=>x.code)]){
   const options=E.expAbilities({id:c(k).id});assert(options.length>=3,k);
   for(const option of options){
     const s=fresh(),[p,q]=s.p;
     E.summon(s,p,c(k));E.summon(s,p,c('WW_417'));E.summon(s,q,c('CORE_CS2_042'));E.summon(s,q,c('CORE_GVG_085'));
     const u=p.board[0];power(s,u,option);
     for(let i=0;i<14&&s.choice;i++)choose(s,0);
     assert(!s.choice&&u.xSpent?.includes(option),option);assert(!E.expAbilities(u).includes(option));abilities++
   }
 }
 eq(abilities,40)
});
console.log('Feature checks',n);
