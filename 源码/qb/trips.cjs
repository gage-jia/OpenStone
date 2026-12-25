const {E,ours,t,state,assert}=require('./run.cjs');
const id=c=>typeof c==='number'?c:t(c);
let checks=0;
function test(name,f){
 const {s,p,q}=state();
 const put=(c,...arr)=>{p.hand=[id(c),...arr.map(id)];p.mana=10};
 const use=(c,target=null,other=[],i=0)=>{
   p.hand=other.map(id);p.hand.splice(i,0,id(c));p.mana=10;
   const legal=E.actions(s).filter(a=>a.type==='play'&&a.index===i);
   const action=legal.find(a=>(a.target??null)===(target?.uid??target))||legal[0];
   assert(action&&E.act(s,action),c+' illegal '+JSON.stringify(legal));
   assert((action.target??null)===(target?.uid??target),c+' wrong target');
 };
 const end=()=>assert(E.act(s,{type:'end'}));
 const choose=(n=0)=>assert(E.act(s,{type:'choose',index:n}));
 const die=u=>{E.destroy(s,u);E.settle(s)};
 const add=(x,c)=>E.summon(s,x,id(c));
 const my=c=>add(p,c),enemy=c=>add(q,c);
 const hit=(u,v)=>{u.ready=true;u.fresh=false;assert(E.act(s,{type:'attack',from:u.uid,target:v.uid}))};
 try{f({s,p,q,put,use,end,choose,die,my,enemy,hit})}catch(e){console.error('TEST',name);throw e}
 checks++;
}
assert.deepEqual(E.tourHectic.map(id=>E.card(id).name),'闪电箭 灵魂之火 刺骨 寒冰箭 心灵震爆 石化武器 风怒 熔岩爆裂 野蛮咆哮 火球术 致死打击 嗜血 毁灭之锤 火车王里诺艾 复仇之怒 风领主奥拉基尔 格罗玛什·地狱咆哮 暴龙王克鲁什 炎爆术'.split(' '));
assert(!E.cards.some(c=>c.id>=2601&&c.id<=2618));
test('路线取牌',({s,p,use,choose})=>{use('WORK_027');choose(s.choice.ids.indexOf(2692));assert.equal(p.hand.length,2);assert(p.hand.every(id=>E.tourHectic.includes(E.originalId(id))))});
test('法术与过载',({s,p,q,use,my})=>{my(2053);use(2601,q);assert.equal(q.hp,26);use(2607,q);assert.equal(q.hp,20);assert.equal(p.overload,3);use(2613);assert.equal(q.hp,11);use(2617,q);assert.equal(q.hp,0)});
test('弃牌',({s,p,q,use})=>{use(2602,q,[2200]);assert(!p.hand.length);assert.equal(q.hp,26)});
test('连击与血量',({p,q,use})=>{use(2603,q);assert.equal(q.hp,28);use(2603,q);assert.equal(q.hp,24);use(2609,q);assert.equal(q.hp,20);p.hp=12;use(2609,q);assert.equal(q.hp,14);use(2604);assert.equal(q.hp,9)});
test('回合加攻',({p,q,use,end,my})=>{const v=my(2200);use(2605,p);use(2608);use(2610);assert.equal(p.atk,5);assert.equal(v.atk,6);end();assert.equal(p.atk,0);assert.equal(v.atk,1)});
test('风怒',({s,p,q,my,use,hit})=>{const u=my(2200);hit(u,q);use(2606,u);assert(u.windfury&&u.ready);hit(u,q);assert.equal(q.hp,28)});
test('双次攻击',({s,p,q,use})=>{use(2611);assert(p.weapon.windfury&&p.overload===2);for(let n=0;n<2;n++)assert(E.act(s,{type:'attack',from:0,target:1}));assert.equal(p.weapon.durability,6);assert.equal(q.hp,26);assert(!E.actions(s).some(a=>a.type==='attack'))});
test('对手雏龙',({s,p,q,use})=>{use(2612);assert.equal(q.board.length,2);assert(q.board.every(u=>u.atk===1&&u.hp===1));assert(p.board[0].haste)});
test('受伤和恢复',({s,p,q,my,use})=>{const x=my(2615);E.damage(s,x,1);assert.equal(x.atk,10);E.damage(s,x,1);assert.equal(x.atk,10);E.heal(s,x,2);E.settle(s);assert.equal(x.atk,4)});
test('冲锋',({s,p,q,use})=>{use(2614);use(2616);const x=p.board[0],y=p.board[1];assert(x.haste&&x.shield&&x.guard&&x.windfury);assert(y.haste&&y.ready);assert(E.actions(s).some(a=>a.type==='attack'&&a.from===y.uid&&a.target===q.uid))});
console.log('passed',checks,'route tests');
