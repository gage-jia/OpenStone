// A minion's shot list is a view of the committed log. Keep references to
// those same events so attacks, spell painters and the final pass can share it.
const Volley=(()=>{
 const isHit=e=>!e.fatigueLevel&&(e.type==='damage'||e.type==='shield'&&e.from!=null);
 const unitShot=e=>e.from>=2||C(e.id)?.type==='unit';
 function plan(k){
   const {events}=k,groups=[],held=new Set(),pending=[];
   let group=null,excavated=false,ability,trade;
   for(const [index,e] of events.entries()){
     if(e.type==='excavate'){group=null;excavated=true;continue}
     if(excavated&&e.type==='gain'){pending.push(e);excavated=false;continue}
     if(e.type==='ability'){group=null;ability=e;continue}
     if(e.type==='attack'){
       group=null;
       trade={from:e.from,target:e.target,forward:true,counter:true};
       continue
     }
     if(e.type==='heal'&&group?.last===index-1){
       group.hits.at(-1).restore=e;continue
     }
     if(!isHit(e))continue;
     // Exclude the exchange itself. A subsequent trigger can strike
     // either combatant again, and the extra shot needs its own frame.
     if(trade){
       if(trade.forward&&trade.from===e.from&&trade.target===e.target){trade.forward=false;continue}
       if(trade.counter&&trade.from===e.target&&trade.target===e.from){trade.counter=false;continue}
     }
     const borrowed=ability&&ability.from===e.from&&e.from<2&&!e.id;
     if(!unitShot(e)&&!borrowed){group=null;continue}
     const code=C(borrowed?ability.id:e.id)?.code;
     if(!group||group.uid!==e.from||group.code!==code){
       group={uid:e.from,code,hits:[],gain:code==='WW_426'?pending.shift():null};
       groups.push(group)
     }
     group.hits.push({e});group.last=index
   }
   const rows=groups.filter(row=>{
     const {code,hits}=row,miner=code==='WW_426',text=C(hits[0].e.id)?.text||E.byCode(code)?.text||'';
     const many=hits.length>1;
     const scattered=/随机分配|分配到|随机.{0,12}造成1点|飞弹/.test(text);
     const small=hits.every(({e})=>e.type==='shield'||e.value===1);
     const allies=k.c?.code==='BE_732'||code==='VAC_532';
     if(!miner&&!allies&&!(many&&(small||scattered)))return false;
     row.sweep=!miner&&!scattered&&/所有|每个|全场|全部/.test(text);
     row.miner=miner;
     for(const {e,restore} of hits){held.add(e);if(restore)held.add(restore)}
     if(row.gain)held.add(row.gain);
     return true
   });
   if(!rows.length)return null;
   // Ignore a death in the earlier spell or hero power when the lethal
   // hit belongs to a later trigger, e.g. a porcupine deathrattle.
   const killed=new Set([...held].filter(e=>e.type==='damage'&&e.lifeAfter<=0).map(e=>e.target));
   for(const e of events)if(e.type==='death'&&killed.has(e.target))held.add(e);
   return {rows,held}
 }
 function school(row){
   const name=C(row.hits[0].e.id)?.name||'';
   return row.miner||/炎|火|爆|熔/.test(name)?'FIRE':/霜|冰/.test(name)?'FROST':
     /亡|血|尸|残骸|食尸/.test(name)?'BLOOD':/机|炮|枪|矿/.test(name)?'IRON':'ARCANE'
 }
 // Measured from the eight missiles in the supplied 09:12–09:16 clip.
 // Launches are evenly spaced. A shot to the portrait flies slightly longer.
 const gap=398;
 function paint(k,b){
   const {at,volley}=k;
   const {add,call,cue,glow,line,stamp,shard,ring,opaque,colors,shot,impact,scale:s,lean}=b;
   const {sin,cos,PI,hypot}=Math;
   const clamp=t=>Math.min(1,Math.max(0,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
   const offset=(p,x,y)=>({x:p.x+s*x,y:p.y+s*y});
   const drift=(p,a,r)=>offset(p,r*cos(a),r*sin(a));
   const mix=(p,q,t)=>({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t});
   // Debris falls back under gravity while the treasure rises through the
   // purple light. A hidden opponent gains only a card back.
   function dig(p,start,span,gain){
     add(start,span,t=>{
       const a=smooth(t*4)*smooth((1-t)*3.5),heat=sin(PI*t)**2;
       const o=offset(p,0,8-11*heat);
       opaque(()=>{
         glow(o,55,'#6017a3',a*.93);
         for(let j=0;j<10;j++){
           const v=(t+j*.381)%1,pos=drift(o,2.4*j+v*1.7,25*Math.sqrt(v));
           glow(offset(pos,0,-18*v),18+10*v,'#b72cea',a*(1-v)*.66)
         }
       });
       for(let j=0;j<(lean?11:18);j++){
         const v=clamp((t-.024*(j%7))*1.76),x=(j%2?-1:1)*(6+11*(j%4))*v;
         const q=offset(o,x,26*v*v-(39+5*(j%5))*sin(PI*v));
         if(v<1)stamp(q,j+v*6,2+j%4,shard,j%2?'#ffbaf8':'#bb5cff',a*(1-v))
       }
       glow(o,32,'#bc31ff',a);glow(o,17,'#ff87f4',a*heat);
       const z=offset(o,0,-14*heat);
       stamp(z,PI/2,12*heat,shard,'#ffbfff',a,'#fff8ff');
       ring(o,26+9*t,'#e571ff',.46*a,1.4,9,5*t,5*t+4.5)
     });
     if(gain)call(start+span*.87,()=>k.showTreasure(gain,p))
   }
   function ember(p,q,t0,flight,seed){
     const dx=q.x-p.x,dy=q.y-p.y,D=Math.max(1,hypot(dx,dy));
     const ux=dx/D,uy=dy/D;
     // Straight, yellow-white core and a ragged orange tail. Each mote is
     // emitted behind the advancing head, never ahead of the contact.
     add(t0,flight+162,t=>{
       const ms=t*(flight+162),life=clamp(ms/flight);
       const u=life*(.68+.32*life),fade=1-smooth((ms-flight)/162);
       const head=mix(p,q,u),len=Math.min(D*u,97*s)*fade;
       const atTail=(r,w)=>({x:head.x-ux*r*len-uy*w*s,y:head.y-uy*r*len+ux*w*s});
       const alpha=smooth(ms/49)*fade;
       const pts=lean?11:16;
       for(let j=pts;j>=0;j--){
         const f=j/pts,w=sin(3.7*j+seed+ms*.035)*f*3;
         const pos=atTail(f,w),v=alpha*(1-f*.91);
         glow(pos,10+6*(1-f),'#fd5c09',.77*v);
         glow(pos,4.5+3*(1-f),'#ffbe30',.91*v);
         const r=(1.75*j+ms*.004)%1;
         const spark=atTail(f,w+sin(j*12.32+seed)*r*(4+13*f));
         line([spark,offset(spark,-ux*3,-uy*3)],1.3,'#ffbc40',v*(1-r))
       }
       glow(head,18,'#ff9926',alpha);glow(head,10,'#fff2a3',alpha)
     });
   }
   let next=0,order=0;
   for(const [i,row] of volley.rows.entries()){
     const key=school(row),[,mid,hot]=colors[key];
     const p=at(row.uid)||k.from||at(k.n);
     if(row.miner){
       const span=i?1080:1910;
       dig(p,next+184,span,row.gain);
       next+=span+237
     }else next+=i?145:141;
     let last=0;
     const slots=new Set();
     for(const [j,{e,restore}] of row.hits.entries()){
       const q=at(e.target);
       if(!q){volley.held.delete(e);if(restore)volley.held.delete(restore);continue}
       if(slots.has(e.target)&&row.sweep){next+=173;slots.clear()}
       slots.add(e.target);
       const first=order++,d=hypot(p.x-q.x,p.y-q.y)/s;
       const flight=row.miner?199+Math.min(115,d*.43):row.sweep?218:224+Math.min(82,d*.34);
       const start=next,hit=start+flight;
       if(!j&&row.code){
         const side=k.positions[k.n].includes(row.uid)?k.n:k.positions[1-k.n].includes(row.uid)?1-k.n:k.n;
         call(start,()=>CardStage.react(k,row.code,p,{side,power:.78}))
       }
       const strength=Math.min(.58,.185+Math.max(0,(e.value||1)-1)*.065);
       const direction=Math.atan2(q.y-p.y,q.x-p.x);
       const meta={sequence:true,dirs:new Map([[e.target,direction]]),size:strength,school:key,
         origin:p,point:q,wide:row.sweep,beat:first,blocked:e.type==='shield',stop:23};
       add(start-78,181,t=>{
         const a=sin(t*PI)**2;
         glow(p,23,mid,a*.76);glow(p,10,hot,a)
       });
       if(row.miner){
         call(start,()=>S.fx('cinder',.2,Math.max(-.8,Math.min(.8,(q.x-p.x)/s/280))));
         ember(p,q,start,flight,j*13)
       }else shot(p,q,start,flight,key,.62,row.sweep?.12:j%2?-.46:.44);
       impact(q,hit,238,.73);
       add(hit,305,t=>{
         const a=smooth(t*18)*(1-smooth((t-.2)/.8));
         glow(q,28,mid,.73*a);glow(q,14,hot,.84*a);
         for(let j=0;j<7;j++){
           const phi=j*2.4+first,rad=(12+j%4*8)*Math.sqrt(t);
           const pos=offset(drift(q,phi,rad),0,23*t*t);
           line([pos,drift(pos,phi,-(1-t)*6)],1.5,hot,a)
         }
       });
       cue(hit,[e],meta);
       if(restore){
         const dest=at(restore.target);
         if(dest)add(hit,155,t=>glow(mix(q,dest,t),14,'#7bffc7',sin(t*PI)));
         cue(hit+145,[restore],{...meta,dirs:new Map(),restore:true})
       }
       // Keep the 8-shot reference at full cadence. Beyond a normal hand,
       // avoid an unbounded animation for copied or stacked effects.
       next+=row.sweep?Math.max(64,Math.min(146,780/row.hits.length)):
         row.miner?gap:Math.max(112,Math.min(354,4100/row.hits.length));
       last=hit
     }
     next=Math.max(next,last+199)
   }
 }
 return {plan,paint,school}
})();
