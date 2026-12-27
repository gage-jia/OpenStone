// All currency shares the existing save with the run, never a second balance.
globalThis.Ladder=(()=>{
 const modes=['标准','狂野'],tiers=['青铜','白银','黄金','白金','钻石','传说'];
 const fee=100,prizes=[0,10,25,45,70,100,130,170,210,260,320,400,500];
 const gifts=[20,30,45,60,80,100,130,160,200,250,350];
 const day=d=>Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);
 const fresh=(bonus=2)=>({points:0,best:0,bonus,streak:0,played:0,position:0});
 const floor=p=>Math.floor(p/15);
 const title=p=>p>=150?'传说':tiers[Math.floor(p/30)]+' '+(10-Math.floor(p/3)%10);
 const gift=r=>r.played?gifts[floor(r.best)]:0;
 const multiplier=r=>Math.max(1,r.bonus-floor(r.points));
 function sync(profile,now=new Date()){
   const month=now.getFullYear()*12+now.getMonth(),today=day(now);
   const s=profile.ladder??={month,coins:100,标准:fresh(),狂野:fresh()};
   if(month>s.month){
     const closed={month:s.month,total:0};
     for(const mode of modes){
       const r=s[mode],coins=gift(r);
       closed[mode]={peak:title(r.best),coins};
       closed.total+=coins;
       // One reset even if the app was closed for several months.
       const bonus=r.position&&r.position<=100?11:Math.min(10,Math.max(2,1+floor(r.best)));
       s[mode]=fresh(r.played?bonus:r.bonus);
     }
     s.last=closed;s.coins+=closed.total;s.month=month;
   }
   for(const mode of modes){
     const r=s[mode];
     if(r.position&&today>r.day){
       r.position+=3*(today-r.day);r.day=today;
     }
   }
   return s;
 }
 // Check local dates on wake, on screen entry and on settlement. Persist only
 // transitions, so an open page doesn't rewrite a large save every minute.
 function current(now=new Date()){
   const old=data.ladder,prev=old?.month,days=modes.map(m=>old?.[m].day);
   const s=sync(data,now);
   if(prev!==s.month||modes.some((m,i)=>days[i]!==s[m].day)){
     save();
     if(prev!==undefined&&prev!==s.month&&s.last.total)say('赛季结算　+'+s.last.total+' 金币');
   }
   return s;
 }
 function settle(s,mode,winner,now=new Date()){
   const r=s[mode],win=winner===0;
   r.played++;
   if(win){s.coins+=20;r.streak++}
   if(winner===1)r.streak=0;
   if(r.position){
     if(win)r.position=Math.max(1,r.position-Math.ceil(r.position*.09));
     else if(winner===1)r.position+=Math.ceil(r.position*.04);
   }else if(win){
     const earned=multiplier(r)*(r.points<135&&r.streak>=3?2:1);
     r.points=Math.min(150,r.points+earned);
     r.best=Math.max(r.best,r.points);
     if(r.points===150){r.position=500;r.day=day(now)}
   }else if(winner===1&&r.points>=30&&r.points%15)r.points--;
   return {coins:win?20:0,rank:title(r.points)+(r.position?' #'+r.position:'')};
 }
 function admit(){
   if(current().coins>=fee)return true;
   say('金币不足，传统对战每胜一局可得 20 金币');return false;
 }
 function pay(run,wins){
   if(run.archived||run.payout!=null)return;
   run.payout=prizes[Math.min(12,wins)];
   sync(data).coins+=run.payout;
 }
 return {sync,current,settle,admit,pay,fee,prizes,gifts,gift,title,multiplier,tiers};
})();
