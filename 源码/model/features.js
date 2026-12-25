// At the start of a turn, estimate how well the player who just ended
// their turn will fare. Neither player's private card identities are inputs.
function positionFeatures(state,side){
 const out=[];
 function collect(p,acting) {
   let atk=0,life=0,units=0,guard=0,blocked=0,shields=0,rattle=0,heal=0,strongest=0,immediate=0,wake=0,loc=0,other=0;
   for(const u of p.board){
     if(u.hp<=0)continue;
     const a=Math.min(20,Math.max(0,(u.atk||0)-(u.tempAtk||0))),h=Math.min(18,u.hp);
     if(u.location){loc+=Math.min(4,h)+(u.cooldown?0:.6);continue}
     if(u.building){wake+=.43*(a+h);continue}
     if(u.dormant){wake+=(a+h)/(1+(u.wakeTurns||1));continue}
     units++;
     const power=u.cantAttack?0:a*(u.windfury?1.8:1);
     atk+=power;life+=Math.min(h,5+a);
     strongest=Math.max(strongest,power);
     if(!u.frozen&&!u.noFace)immediate+=power;
     if(u.guard&&!u.stealth){guard++;blocked+=h+(u.shield?3:0)+(u.reborn?1:0)}
     if(u.shield)shields+=1+.13*a;
     if(u.reborn)rattle+=.9+.2*a;
     if(u.lifesteal)heal+=power;
     if(u.poison||u.elusive||u.stealth)other+=u.poison?1.6:.55;
     if(Engine.hasRattle(u))rattle++;
   }
   const health=Math.max(0,Math.min(60,p.hp+p.armor+(p.shield?3:0)));
   const weapon=p.weapon?Math.min(p.weapon.atk||0,12):0;
   const skill=Engine.skillFor(p);
   let burst=0;
   if((!acting||p.mana>=skill.cost)&&!skill.hero&&!skill.imbued){
     if(skill.job==='猎人')burst=2;
     if(skill.job==='法师')burst=1;
     if(skill.job==='死亡骑士'&&p.board.length<7)immediate+=1;
     if(!p.frozen&&(['德鲁伊','恶魔猎手'].includes(skill.job)||!weapon&&skill.job==='潜行者'))immediate+=1;
   }
   if(!p.frozen)immediate+=weapon;
   const resources=Math.min(p.imbues||0,8)+(p.heroCard?1.6:0)+(p.quest?2*p.quest.n/Math.max(1,p.quest.goal):0);
   out.push(health,Math.max(0,14-health),p.hand.length,p.maxMana,Math.min(4,p.deck.length),
     atk,life,units,strongest,guard,blocked,shields,rattle,heal,other,wake,loc,
     weapon,Math.min(4,p.weapon?.durability||0),resources,burst,immediate);
   return {health,immediate,blocked,guard,burst};
 }
 const a=collect(state.p[side],false),b=collect(state.p[1-side],true);
 for(const [hero,foe] of [[a,b],[b,a]]){
   const dmg=Math.max(0,foe.immediate-hero.blocked)+foe.burst,margin=hero.health-dmg;
   out.push(Math.max(0,8-margin),+(margin<=0&&!hero.guard),Math.max(0,dmg));
 }
 return out;
}
if(typeof module!=='undefined'&&module.exports)module.exports=positionFeatures;
