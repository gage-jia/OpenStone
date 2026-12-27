// Both planners use the same offline rules and model. Only perform() may
// commit a suggested move after confirming the board is still current.
const RivalPlanner=(()=>{
 let worker=null,blocked=false,seq=0,task=null,url=null;
 function disconnect(){
   if(url)URL.revokeObjectURL(url);
   url=null;worker?.terminate();worker=null
 }
 function settle(move){
   if(!task)return;
   const {done,timer}=task;task=null;
   clearTimeout(timer);done(move)
 }
 function fail(){
   blocked=true;
   disconnect();settle(null)
 }
 function connect(){
   if(worker||blocked)return;
   try{
     const src=document.getElementById('arenaRules').textContent;
     const handler='\nself.onmessage=({data:{seq,state,profile}})=>{try{self.postMessage({seq,action:Engine.ai(state,profile)})}catch{self.postMessage({seq,action:null})}};';
     url=URL.createObjectURL(new Blob([src,handler],{type:'text/javascript'}));
     worker=new Worker(url);
     worker.onerror=e=>{e.preventDefault();fail()};
     worker.onmessageerror=fail;
     worker.onmessage=({data})=>{
       if(url){URL.revokeObjectURL(url);url=null}
       if(task&&task.seq===data.seq)settle(data.action)
     }
   }catch{fail()}
 }
 // Native WebKit can reclaim the entire board under memory pressure.
 // Reuse the loaded rules there and yield between short batches. Desktop
 // workers remain isolated and retain their original timeout.
 const shared=!!window.webkit?.messageHandlers?.arenaTouch&&typeof E.aiAsync==='function';
 function suggest(state,profile){
   if(shared){
     const id=++seq;
     return E.aiAsync(state,profile,()=>id!==seq||document.hidden)
   }
   // A changed position or a newly resumed turn supersedes any pending job.
   if(task){disconnect();settle(null)}
   connect();
   if(!worker)return Promise.resolve(null);
   return new Promise(done=>{
     task={seq:++seq,done,timer:setTimeout(fail,4200)};
     try{worker.postMessage({seq,state,profile})}catch{fail()}
   })
 }
 function stop(){seq++;disconnect();settle(null)}
 window.addEventListener('pagehide',stop);
 window.addEventListener('openstonepressure',()=>{if(!shared)stop()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 return {suggest,stop}
})();
