// Native updates are pushed on charging/level changes. A browser without
// battery access never displays a fabricated reading.
globalThis.Dashboard=(()=>{
 let bar=null,timer=0,level=null,charging=false,queried=false;
 function stop(){
   clearTimeout(timer);
   bar?.remove();bar=null;
 }
 function battery(value,connected){
   level=Number.isFinite(value)&&value>=0&&value<=1?Math.round(value*100):null;
   charging=!!connected;
   paintBattery();
 }
 function paintBattery(){
   const el=bar?.querySelector('.homeBattery');
   if(!el)return;
   el.hidden=level==null;
   if(el.hidden){el.removeAttribute('aria-label');return}
   el.style.setProperty('--remaining',level+'%');
   el.classList.toggle('charging',charging);
   el.classList.toggle('low',level<=20);
   el.setAttribute('aria-label','电量 '+level+'%'+(charging?'，已接通电源':''));
 }
 function tick(){
   clearTimeout(timer);
   if(document.hidden||!bar?.isConnected)return;
   const now=new Date();
   bar.querySelector('.homeTime').textContent=now.toTimeString().slice(0,5);
   const balance=bar.querySelector('.homeBalance');
   if(balance)balance.textContent=Ladder.current(now).coins;
   timer=setTimeout(tick,60030-now.getSeconds()*1000-now.getMilliseconds());
 }
 document.addEventListener('visibilitychange',tick);
 window.addEventListener('pageshow',tick);
 // Snow in the supplied wood plate is part of the print. Cover each
 // fleck with a neighbouring strip from the same board at the same scale.
 function trim(){
   const patches=[[444,463,134,124,0,136],[224,298,25,24,0,-37],[322,384,26,26,0,35],
     [331,346,32,35,-11,26],[375,400,28,28,18,-20],[203,463,19,29,0,-33],
     [300,757,36,41,0,26],[715,415,34,31,-11,32],[1006,255,26,32,-8,12],
     [844,60,19,14,28,0],[1509,394,41,27,-55,0],[1553,458,32,27,-50,0],
     [1640,486,27,30,-33,0],[2388,640,45,33,0,-50],[2401,857,24,33,0,-46],
     [232,245,24,25,0,31],[2121,540,26,29,0,-36],[273,636,30,31,0,-44],[1512,397,26,20,31,0],[2398,911,33,32,0,-25],[2239,678,21,21,0,33],[1512,396,30,26,61,0],[2398,911,42,50,0,-52],[276,298,20,19,0,-33]];
   return patches.map(([x,y,w,h,dx,dy])=>{
     x-=w/2;y-=h/2;
     return '<i style="left:'+x/25.56+'%;top:'+y/11.79+'%;width:'+w/25.56+'%;height:'+h/11.79+
       '%;background-size:'+255600/w+'% '+117900/h+'%;background-position:'+(x+dx)*100/(2556-w)+'% '+(y+dy)*100/(1179-h)+'%"></i>';
   }).join('');
 }
 function mount(){
   if(bar?.isConnected)return;
   const home=view==='home';
   bar=document.createElement('div');
   bar.className=home?'homeStatus':'homeStatus matchStatus';
   bar.innerHTML=(home?trim()+'<span class="homeFriends" aria-label="好友"></span>'+
     '<span class="homeWallet"><b class="homeBalance"></b></span>':'')+
     '<time class="homeTime"></time>'+
     '<span class="homeBattery" role="img" hidden><i></i><svg viewBox="0 0 24 30"><path d="M9 1h10l-6 11h9L8 29l3-12H3Z"/></svg></span>';
   // The board reconciler owns every child of main during a match.
   (home?main:shell).append(bar);
   tick();paintBattery();
   if(!queried&&navigator.getBattery){
     queried=true;
     navigator.getBattery().then(b=>{
       const refresh=()=>battery(b.level,b.charging);
       b.addEventListener('levelchange',refresh);b.addEventListener('chargingchange',refresh);refresh();
     }).catch(()=>{});
   }
 }
 return {mount,stop,battery,tick};
})();
