// Only offer passive relics that can be resolved by the current engine.
// Names are looked up at acquisition, so the same rule applies to each printing.
const relicRules={
 '夺旗':{summon:(s,p,u)=>buff(s,u,1,1)},
 '火箭背包':{summon:(s,p,u)=>{u.rush=true;if(u.fresh)u.ready=true}},
 '晶化宝石':{open:(s,p)=>{p.maxMana=Math.min(p.cap,p.maxMana+1)}},
 '小型背包':{open:(s,p)=>draw(s,p,2)},
 '活力药水':{open:(s,p)=>{p.hp=p.maxHp*=2}},
 '法师长袍':{open:(s,p)=>{p.advSpell=(p.advSpell||0)+3}},
 '回收':{death:(s,p)=>armor(s,p,2)},
 '急救包':{end:(s,p)=>{for(const u of [p,...crew(p)])heal(s,u,2,p)}},
 '紧急征召':{cost:(n,c)=>c.hp?n-1:n},
 '召唤权杖':{cost:(n,c)=>c.hp?Math.min(5,n):n},
 '格罗玛什的臂甲':{cost:(n,c)=>c.type==='weapon'?1:n},
 '翠绿护目镜':{cost:(n,c,i)=>i===0?n-2:n},
 '卡德加的占卜宝珠':{cost:(n,c)=>c.type==='spell'?n-1:n},
 '守卫雕文':{tax:(n,c)=>c.hp?n+1:n}
};
function eachRelic(s,p,hook,arg){
 if(p?.side!==0||!s.adventure?.relics?.length)return;
 for(const name of s.adventure.relics)relicRules[name]?.[hook]?.(s,p,arg)
}
hooks.summon.push((s,p,q,u)=>eachRelic(s,p,'summon',u));
hooks.death.push((s,p,q,u)=>eachRelic(s,p,'death',u));
hooks.start.push((s,p)=>{if(p.turns===1)eachRelic(s,p,'open')});
hooks.end.push((s,p)=>eachRelic(s,p,'end'));
hooks.cost.push((s,p,c,price,index)=>{
 if(!s.adventure?.relics?.length)return;
 for(const name of s.adventure.relics){
   const fn=relicRules[name]?.[p.side?'tax':'cost'];
   if(fn)price=fn(price,c,index);
 }
 return price;
});
