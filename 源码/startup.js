// All mode modules must be ready before restoring an offline match.
function recoverMatch(){
  if(!touchBridge||location.hash)return false;
  try{
    const slot=lastScreen();
    if(slot==='tavern'){BGView.enter();return true}
    if(!['run','constructedRun','adventureRun'].includes(slot))return false;
    const saved=data[slot],s=saved?.s;
    if(saved?.stage!=='match'||!['mulligan','battle','over'].includes(s?.phase)||
       !Array.isArray(s.p)||s.p.length!==2||!s.p.every(p=>p&&[p.hand,p.board,p.deck].every(Array.isArray)))return false;
    // Actions are saved before motion. Paint the saved board and let the
    // normal turn/choice/settlement handlers continue, never replay the action.
    run=saved;page('match');return true;
  }catch(error){
    console.warn('Interrupted match could not be reopened',error);
    run=data.run;busy=false;return false;
  }
}
if(location.hash==='#adventure'){
  Adventure.open();
} else if (location.hash === '#arena') {
  Season.resume();
  if(isMatch())panel('pause');
} else if (location.hash === '#tavern') {
  BGView.enter();
} else if(!recoverMatch()) {
  page('home');
}
