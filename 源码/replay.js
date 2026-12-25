// The mat uses the recording's 1920 by 886 coordinate system. Only the
// wooden table and its sockets are baked, all game state lives above it.
(()=>{
 const shell=document.getElementById('shell');
 const stage=document.createElement('div');
 stage.className='stageBoard';stage.setAttribute('aria-hidden','true');
 stage.innerHTML='<i class="furnace"></i><i class="candle"></i><i class="brass"></i>';
 shell.prepend(stage);
})();
