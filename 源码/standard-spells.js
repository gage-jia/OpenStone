// Standard spells with multi-step text. Keep the card ids, choices and
// granted deathrattles serializable between actions and local worker turns.
function installStandardSpells(){
 const C=byCode,I=k=>C(k).id;
 const patch=(k,ef,partial=false)=>{
   if(!C(k))return;
   reg(k,ef);C(k).collectionRule=partial?'partial':'special';
 };
 const cast=(k,play,target=null,partial=false)=>patch(k,{play,target},partial);
 const many=(n,f)=>{for(let i=0;i<n;i++)f()};
 const chooseFrom=(s,p,filter)=>pickOne(s,constructedPool(p.constructed?.mode||'狂野').filter(filter));
 const addRandom=(s,p,n,cost)=>many(Math.min(openSlots(p),n),()=>summon(s,p,chooseFrom(s,p,c=>c.hp&&c.cost===cost)));
 const gain=(s,p,k,n)=>{const at=p.hand.length;if(give(s,p,k))followCard(s,p,at,n)};
 const imp=(s,q)=>{q.deck.push(I('CAP_400t2t'));shuffle(q.deck,s);shuffled(s,q)};
 cast('CAP_402',(s,p,q)=>{
   imp(s,q);
   const i=pickOne(s,p.hand.map((_,i)=>i).filter(i=>!locked(p,i)&&cost(s,p,i)<=p.mana));
   if(i!=null)followCard(s,p,i,{evidence:s.turn});
 },null,true);
 hooks.play.push((s,p,q,c,u,price,t,index,followed)=>{
   if(followed?.some(x=>x.kind?.evidence===s.turn))imp(s,q);
 });
 const pair=(s,p)=>addRandom(s,p,2,1);
 cast('CATA_499',pair,'space');
 hooks.discard.push((s,p,q,c)=>{if(c.code==='CATA_499')pair(s,p)});
 cast('CATA_530',(s,p)=>{
   p.zSigns=(p.zSigns||0)+1;
   const k=({死亡骑士:'CATA_780t',术士:'CATA_725t',恶魔猎手:'CATA_525t',潜行者:'CATA_158t',萨满祭司:'CATA_565t',战士:'CATA_580t'})[p.job];
   if(k)summon(s,p,I(k));
   p.felSiphon=s.turn;
 });
 cast('CATA_621',(s,p)=>{
   const aura=chooseFrom(s,p,c=>c.payloadKind==='aura'&&c.jobs.includes('圣骑士'));
   if(aura)give(s,p,modifyCard(aura,{payload:1}));
 },null,true);
 cast('JAIL_861',(s,p)=>discover(s,p,pool(p,c=>c.text.includes('抉择：')),{bribe:true,title:'发现一张抉择牌'}),null,true);
 cast('TIME_448',(s,p)=>{
   const options=pool(p,c=>c.hp);
   discover(s,p,options,{spring:1,title:'发现第一个随从'});
   discover(s,p,options,{spring:2,title:'发现第二个随从'});
 });
 cast('CATA_138',(s,p,q,t)=>{if(t){const n=crew(p).length;buff(s,t,n,n)}},'ally');
 cast('CATA_215',(s,p,q,t)=>{
   if(!alive(t)||!q.board.includes(t))return;
   q.board.splice(q.board.indexOf(t),1);
   gain(s,q,t.id,{lockUntil:q.turns+2});
 },'enemy');
 const grant=(u,n)=>{if(u)u.bookRattles=[...(u.bookRattles||[]),n]};
 cast('TIME_EVENT_997',(s,p,q,t)=>{openLocation(s,t);grant(t,3)},'location');
 cast('JAIL_876',(s,p,q,t)=>{grant(t,4);grant(t,4)},'ally');
 cast('CATA_471',(s,p)=>crew(p).forEach(u=>grant(u,4)),'allies');
 cast('CATA_610',(s,p,q,t)=>grant(t,0),'unit');
 hooks.rattle.push((s,p,q,u)=>{
   for(const n of u.bookRattles||[]){
     if(n)addRandom(s,p,1,n);
     else if(openSlots(p)){
       const i=pickOne(s,p.hand.map((_,i)=>i).filter(i=>card(p.hand[i]).hp));
       if(i!=null)summon(s,p,takeFromHand(p,i));
     }
   }
 });
 hooks.death.push((s,p,q,u)=>{
   if(!s.constructed)return;
   p.bookFallen=[...(p.bookDeathTurn===s.turn?p.bookFallen:[]),u.id];p.bookDeathTurn=s.turn;
 });
 cast('MEND_805',(s,p)=>{if(p.bookDeathTurn===s.turn)for(const id of p.bookFallen)give(s,p,modifyCard(id,{atk:3,hp:3}))});
 cast('JAIL_706',(s,p)=>many(2,()=>{
   const c=chooseFrom(s,p,x=>x.type==='spell'&&x.cost===4);
   if(c)give(s,p,modifyCard(c,{cost:-2}));
 }));
 cast('CATA_560',(s,p)=>{
   for(const id of p.history)if(card(id)?.hp&&card(id).cost===1&&openSlots(p))summon(s,p,id);
 },'space');
 cast('CATA_533',(s,p,q,t,b,u,i)=>{
   many(i===0||i===p.hand.length?2:1,()=>{
     const row=crew(q);
     for(const v of new Set([row[0],row.at(-1)]))if(v)damage(s,v,sd(p,5));
   });
 },'enemies');
 cast('JAIL_500',(s,p)=>{
   if(p.repeatingTurn)return;
   p.repeatingTurn=true;
   try{
     for(const id of (p.turnCards||[]).slice()){
       if(s.phase!=='battle')break;
       if(card(id)?.code!=='JAIL_500')playFree(s,p,id,true);
     }
     p.xAutoNext=true;
   }finally{delete p.repeatingTurn}
 },null,true);
 cast('DINO_415',(s,p)=>discover(s,p,pool(p,c=>c.hp&&c.cost>=5&&(c.mechanics?.includes('DEATHRATTLE')||effects[c.id]?.death)),
   {umbraStory:true,title:'发现亡语随从'}),'space');
 cast('MEND_307',(s,p)=>{
   p.roaming=(p.roaming||0)+2;
   discover(s,p,companionsOfHunter,{mode:'buff',roaming:true,title:'选择一个动物伙伴'});
 },'space');
 cast('JAIL_735',(s,p)=>addRandom(s,p,(p.turnCards||[]).filter(i=>card(i).type==='spell').length>=3?2:1,8),'space');
 // Use the location action for the permanent portal's once-per-turn payment.
 cast('TLC_446t',(s,p)=>placeLocation(s,p,{...C('TLC_446t1'),type:'location',durability:1}),'space',true);
 patch('TLC_446t1',{can:(s,p)=>!!p.hand.length&&openSlots(p)>0,play:(s,p,q,t,b,u)=>{
   if(u){u.hp=1;u.cooldown=1}
   discover(s,p,p.hand,{mode:'buff',riftOffer:true,title:'选择投入裂隙的手牌'});
 }},true);
 patch('END_017t',{play:(s,p)=>draw(s,p,Math.min(p.deck.length,10-p.hand.length)),
   death:(s,p,q)=>{for(let i=q.hand.length-1;i>=0;i--)takeFromHand(q,i)}});
 hooks.choose.unshift((s,p,ch,c)=>{
   if(ch.spring){
     give(s,p,c);
     if(ch.spring===2&&!p.deck.some(id=>card(id)?.hp))p.hand.forEach((id,i)=>{if(card(id)?.hp)modifyHand(s,p,i,{cost:-2})});
   }else if(ch.bribe){
     gain(s,p,c,{twoPaths:true});give(s,s.p[1-p.side],c);
   }else if(ch.umbraStory){
     const u=summon(s,p,c);if(u)rattle(s,p,s.p[1-p.side],u);
   }else if(ch.roaming)summon(s,p,c);
   else if(ch.riftOffer){
     const i=p.hand.indexOf(c.id);
     if(i>=0){takeFromHand(p,i);many(2,()=>summon(s,p,pickOne(s,[2444,2445,2446])))}
   }else return false;
   return true;
 });
}
