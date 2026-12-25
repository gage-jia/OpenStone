// Observe only public boards and accepted player decisions. Store discounted
// totals, never card identities, draw order, or a log of the player's moves.
const ArenaMemory=(()=>{
 'use strict';
 const present=u=>u.hp>0&&!u.dead&&!u.dormant&&!u.location&&!u.building;
 const visible=u=>present(u)&&!u.stealth&&!u.immune&&!u.immuneUntilStart;
 function sample(data,s,a){
   if(!data.opt.learn||s.sim||s.phase!=='battle'||s.active!==0||s.choice)return;
   const [p,q]=s.p;
   if(a.type==='end'&&p.turns>=3){
     const army=p.board.filter(present);
     return {wide:army.length>=4,walls:army.some(u=>visible(u)&&u.guard&&u.hp>=6)};
   }
   if(a.type!=='attack'||q.immune||q.immuneUntilStart)return;
   const u=a.from===0?p:p.board.find(t=>t.uid===a.from);
   if(!u||u.noFace||u.fresh&&u.rush&&!u.haste)return;
   const targets=q.board.filter(visible);
   // Ignore forced trades, attacks into an empty board, and lethal hits.
   if(!targets.length||targets.some(t=>t.guard)||(!q.shield&&u.atk>=q.hp+q.armor))return;
   return {face:a.target===1};
 }
 function commit(data,obs){
   if(!obs||!data.opt.learn)return;
   const m=data.arenaMemory??={};
   for(const k of Object.keys(obs)){
     const prior=m[k]||[0,0];
     m[k]=[prior[0]*.96+Number(obs[k]),prior[1]*.96+1];
   }
 }
 function read(data){
   if(!data.opt.learn||!data.arenaMemory)return;
   const m=data.arenaMemory;
   // Start from a neutral prior. A single encounter has no effect. A newer
   // play style gradually replaces an old one (~17 observations half-life).
   const signal=(k,base)=>{
     const [n,total]=m[k]||[0,0];
     if(total<2.8)return 0;
     return Math.min(1,Math.max(0,(n-base*total)/((1-base)*(total+5))));
   };
   return {face:signal('face',.32),wide:signal('wide',.22),walls:signal('walls',.12)};
 }
 function summary(data){
   if(!data.opt.learn)return '已暂停记录和使用，仍保留之前的统计。';
   const m=read(data);
   const traits=Object.entries({face:'优先攻击英雄',wide:'铺开场面',walls:'使用高血量嘲讽'}).filter(([k])=>m?.[k]>.19).map(([,v])=>v);
   return traits.length?'近期较常'+traits.join('、')+'。':'还没有明显的打法倾向。';
 }
 return {sample,commit,read,summary};
})();
