(()=>{
data.opt.motion=false;data.opt.clock=false;data.opt.music=false;data.opt.fx=false;options();
const id=code=>E.byCode(code).id,deck=Array(30).fill(id('TIME_053'));
const s=E.create(deck,deck,{job:'法师',enemyJob:'牧师',first:0,seed:78021});
E.mulligan(s,[]);const [p,q]=s.p;
p.hand=['GDB_101','TLC_249','CS2_029','TIME_100','TOY_377','EDR_852'].map(id);q.hand=deck.slice(0,6);p.maxMana=8;p.mana=5;q.maxMana=7;q.mana=0;s.turn=15;
p.hp=26;q.hp=19;
data.run=run={mode:'underground',job:p.job,deck:deck.slice(),choices:[],stage:'match',logs:[],enemyJobs:[q.job],opponents:[0],results:[],s};
function add(pl,code,atk,hp,x={}){let c=E.byCode(code);pl.board.push({id:c.id,side:pl.side,uid:s.next++,atk,hp,maxHp:hp,ready:!!pl.side,fresh:!pl.side,attacks:0,...x})}
function stage(full=false) {
 p.board=[];q.board=[];
 add(q,'BOT_700',2,3,{guard:true});
 add(q,'EDR_000',4,12);
 add(q,'VAC_522',0,2,{location:true,cooldown:1});
 add(q,'DINO_430',3,2,{maxHp:6});
 add(p,'BRM_034',5,4,{ready:true,fresh:false});
 add(p,'TOY_850',0,3,{location:true,cooldown:0});
 add(p,'BAR_072',1,1,{deathrattle:true});
 add(p,'EDR_001',4,5,{shield:true});
 if(full){
 add(p,'EDR_105',3,7,{guard:true,shield:true});
 add(q,'EDR_260',3,6,{poison:true});
 add(q,'EDR_001',5,5,{frozen:true});
 add(q,'CFM_668',20,11,{stealth:true});
 add(p,'EDR_000',14,22,{reborn:true});
 add(p,'DINO_435',4,6,{lifesteal:true,ready:true,fresh:false});
 }
 page('match');
}
window.stage=stage;stage()
})()
