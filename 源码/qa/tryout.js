// Fixed practice position. Only the separate tryout entry loads this script.
// Reuse legal plays to initialise each piece and all live game controls afterwards.
(()=>{
 const id=code=>E.byCode(code).id;
 const cards=['GDB_132','TIME_000','EDR_852','CS2_029'];
 const field=['DMF_125','EDR_000','GDB_322','EDR_259','SC_019'];
 const targets=['TIME_045','BRM_034','BOT_700','EX1_572'];
 const deck=[...field,...cards,...Array(21).fill('TIME_053')].map(id);
 const other=[...targets,...Array(26).fill('EDR_260')].map(id);
 const s=E.create(deck,other,{seed:78021,job:'法师',enemyJob:'牧师',first:0});
 E.mulligan(s,[]);
 const [p,q]=s.p;
 for(const pl of s.p){
   s.active=pl.side;
   for(const code of pl.side?targets:field){
     pl.hand=[id(code)];pl.mana=pl.maxMana=15;
     if(!E.act(s,{type:'play',index:0}))throw Error('无法设置练习随从 '+code);
     Object.assign(pl.board.at(-1),{fresh:false,ready:!pl.side,attacks:0,cooldown:0});
   }
   pl.mana=pl.maxMana=15;pl.played=0;pl.turnCards=[];pl.history=[];pl.lastCard=null;
 }
 q.board[1].immune=true;
 q.board[2].shield=true;
 p.hand=cards.map(id);p.deck=deck.slice(9);
 q.hand=other.slice(4,7);q.deck=other.slice(7);
 s.turn=29;s.active=0;s.events=[];p.turns=15;q.turns=14;
 run=data.run={mode:'underground',stage:'match',job:p.job,deck,s,choices:[],logs:[],results:[],opponents:[0],enemyJobs:[q.job]};
 data.opt.music=false;
 options();page('match');
 const reset=document.createElement('button');
 reset.textContent='重新试玩';
 reset.style.cssText='position:fixed;top:max(8px,env(safe-area-inset-top));left:max(10px,env(safe-area-inset-left));z-index:2000;color:#ffe9b7;font-size:clamp(12px,2.7vh,19px);border-radius:.55em;background:#251815e8;border:1px solid #bb9562;padding:.56em .8em;box-shadow:0 2px 8px #20101966';
 reset.onclick=()=>location.reload();
 document.body.appendChild(reset);
})();
