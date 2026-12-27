// Main and side quests share an amber crystal. The light on its rim
// follows the printed class, including a quest played by another class.
const questLights={
 死亡骑士:'#e93253',恶魔猎手:'#8cff27',德鲁伊:'#ff9933',猎人:'#7ac638',
 法师:'#65d8ff',圣骑士:'#ffe75c',牧师:'#f6f4ec',潜行者:'#e6e0ae',
 萨满祭司:'#4391ff',术士:'#bc73ed',战士:'#e46635'
};
function questPin(z,pl){
 const job=(C(z.id)||E.byCode(z.code))?.jobs?.find(k=>questLights[k])||pl.job;
 return '<span aria-hidden="true" class="questPin" style="--quest-light:'+(questLights[job]||'#ffbd56')+'">'+
   '<svg viewBox="0 0 32 40"><g fill="#fff8d6" stroke="#27160c" stroke-width="2.9">'+
   '<path d="M14 25 11 8C10 1 22 1 21 8L18 25Z"/><circle cx="16" cy="31.5" r="4.2"/></g>'+
   '<path fill="#fff" d="M13 6q4-4 6 0l-3 15z"/></svg></span>'
}
const wait=ms=>new Promise(res=>setTimeout(res,ms));
// Preview real results, leaving the two control ids and the follow-up
// discovery separate. Long-pressing a result is read-only.
function rewindSpread(s,result){
 const {rows,healing,discovering}=result;
 const source=C(s.choice.action.type==='skill'?s.p[0].powerOverride:s.p[0].hand[s.choice.action.index]);
 const heading=source.name+(discovering?' · 发现':healing?' · 恢复'+healing+'点生命':'');
 const cards=rows.map(({id,note,hero})=>{
   const caption=note?'<span class="rewindNote">'+note+'</span>':'';
   if(hero!=null){
     const pl=s.p[hero],art=pl.heroCard?artOf(C(pl.heroCard)):heroImage(pl.job);
     return '<div class="rewindResult"><div class="rewindHero">'+art+'</div><b>'+(hero?'敌方':'我方')+'英雄</b>'+caption+'</div>';
   }
   const c=C(id),base=C(c.originalId)||c;
   const weapon=c.type==='weapon',life=weapon?c.durability:c.hp;
   const changed=life&&(c.atk!==base.atk||life!==(weapon?base.durability:base.hp));
   const tokenText=!printed(c)&&!c.text&&note&&!note.startsWith('−');
   const extra=tokenText?'':c.giftText?'<span class="rewindNote">'+c.giftText+'</span>':caption;
   return b('inspect:'+id,PlayHistory.cardView(tokenText?{...c,text:note}:c)+extra,'rewindResult recordPeek'+(weapon?' rewindWeapon':''),
     'aria-label="'+c.name+' '+c.cost+'费 '+(changed?c.atk+'/'+life:'')+' '+(c.giftText||note)+'"');
 }).join('');
 const keep='<path d="M2 14l9 11L30 5 27 2 11 16 6 11z"/>';
 const turn='<path d="M1 14L14 2v7c10-1 15 4 17 16-4-7-11-9-17-7v6z"/>';
 const plate=(i,title,shape,cl,count='')=>b('discover:'+i,
   '<span><svg viewBox="0 0 32 28" aria-hidden="true" fill="currentColor">'+shape+'</svg>'+title+count+'</span>','ctPlated '+cl);
 const actions=plate(0,'保留',keep,'rewindKeep')+plate(1,'回溯',turn,'rewindRetry',
    s.choice.left>1?'<small>×'+s.choice.left+'</small>':'');
 return '<div class="choiceSpread" id="discoveryCards">'+
   '<h2 id="discoveryTitle" class="choiceScroll"><span>'+heading+'</span></h2>'+
   '<div class="rewindResults" style="--results:'+Math.max(1,rows.length)+'">'+(cards||'<strong>'+result.message+'</strong>')+'</div>'+
   '<div class="discover rewindActions">'+actions+'</div></div>';
}
// Contact has already updated visible health. Reuse the portrait when only
// the accessible label or the player's transient aim classes differ. Carry
// the start time only when comparing two versions of the same animation.
function sameActor(el,fresh,selectionChange){
 if(!fresh||el.dataset.uid!==fresh.dataset.uid)return false;
 if(selectionChange&&el.className!==fresh.className)el.className=fresh.className;
 if(el.isEqualNode(fresh))return true;
 if(drag?.early||el.classList.contains('queuedAttack')){
   for(const cls of el.classList)
     if(['target','handFocus','handCasting','queuedAttack','pressReady'].includes(cls))fresh.classList.add(cls)
 }
 if(el.className!==fresh.className)return false;
 // WebKit may serialize a cleared declaration block as an empty
 // attribute while the compositor releases a finished transform.
 if(el.getAttribute('style')===''&&!fresh.hasAttribute('style'))fresh.setAttribute('style','');
 const label=fresh.getAttribute('aria-label'),prior=el.getAttribute('aria-label');
 if(label!==prior)fresh.setAttribute('aria-label',prior);
 for(const old of el.querySelectorAll('.elusiveVeil,.gust,.smoke')){
   const next=fresh.querySelector('.'+old.classList[0]);
   if(next)next.setAttribute('style',old.getAttribute('style'))
 }
 const same=el.isEqualNode(fresh);
 if(label!==prior)(same?el:fresh).setAttribute('aria-label',label);
 return same
}
// Preserve decoded art and layers when a play removes one card, when
// draws append to the hand, or when playable highlights toggle on a turn.
// Validate every surviving face before changing any live nodes.
function keepFan(old,fresh){
 if(drag||!old.matches('.bottomhand:not(.open)')||!fresh.matches('.bottomhand:not(.open)'))return false;
 const before=old.firstElementChild,after=fresh.firstElementChild;
 if(!before?.matches('.hand')||!after?.matches('.hand'))return false;
 const cards=[...before.children],wanted=[...after.children];
 if(!cards.length||!wanted.length||before.querySelector('.incoming,.handReading'))return false;
 const gone=cards.filter(el=>el.style.visibility==='hidden'||el.classList.contains('handGone'));
 // A queued grip can hide a slot without consuming the card.
 if(gone.length>1||gone.length&&gone[0].style.visibility!=='hidden'&&cards.length!==wanted.length+1)return false;
 if(gone.length)cards.splice(cards.indexOf(gone[0]),1);
 if(!cards.length||cards.length>wanted.length)return false;
 if(cards.some((el,i)=>el.dataset.id!==wanted[i].dataset.id||
    el.childElementCount!==1||wanted[i].childElementCount!==1||
    !el.firstElementChild.isEqualNode(wanted[i].firstElementChild)))return false;
 const sync=(el,template)=>{
   for(const key of el.getAttributeNames())if(!template.hasAttribute(key))el.removeAttribute(key);
   for(const {name,value} of template.attributes)if(el.getAttribute(name)!==value)el.setAttribute(name,value);
 };
 gone[0]?.remove();
 sync(old,fresh);sync(before,after);
 cards.forEach((el,i)=>sync(el,wanted[i]));
 for(let i=cards.length;i<wanted.length;i++)before.append(wanted[i]);
 return true;
}
// Only a single new public record may push the stack down. Rebuild when
// entries have been renumbered, revealed together or are being inspected.
function advanceHistory(old,fresh){
 if(!fresh.matches('.track')||!old.matches('.track'))return false;
 const next=[...fresh.children],count=next.length;
 if(!count||count!==Math.min(old.childElementCount+1,8)||
    old.firstElementChild&&+next[0].dataset.history<=+old.firstElementChild.dataset.history||
    next.slice(1).some((entry,i)=>!entry.isEqualNode(old.children[i])))return false;
 old.prepend(next[0]);
 if(old.childElementCount>count)old.lastElementChild.remove();
 if(data.opt.motion&&!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   if(count>1)old.animate([
     {transform:'translateY(calc(0px - var(--record-size) - var(--record-gap)))'},
     {transform:'translateY(0)'}
   ],{duration:235,easing:'cubic-bezier(.25,.18,.27,1)'});
   next[0].animate([{opacity:0,transform:'scale(.78)'},{opacity:1,transform:'scale(1)'}],
     {duration:190,delay:count>1?46:0,easing:'ease-out',fill:'backwards'});
 }
 return true
}
// Keep the table mounted while the next attacker is aiming or a card
// has been picked up. HandUI relinks the grip to the newly committed slot.
function paintBattle(html,s,updating,selectionChange){
 const table=main.firstElementChild;
 if((!updating||sel)&&!selectionChange||drag&&!drag.early||!table||table.nextElementSibling||table.matchState!==s){
   main.innerHTML=html;
   main.firstElementChild.matchState=s;
   return
 }
 const tree=document.createElement('template');
 tree.innerHTML=html;
 const next=tree.content.firstElementChild;
 next.matchState=s;
 if(table.childElementCount!==next.childElementCount){
   table.replaceWith(next);return
 }
 if(table.className!==next.className)table.className=next.className;
 const parts=Array.from(next.children);
 for(const [i,fresh] of parts.entries()){
   const old=table.children[i];
   if(fresh.classList.contains('zone')&&old.className===fresh.className){
     // Discard drag placeholders and killed tokens. Inserting at the
     // head should leave every surviving sibling attached to the board.
     const row=Array.from(fresh.children);
     const live=new Map(row.map(unit=>[unit.dataset.uid,unit])),kept=new Map();
     for(const el of Array.from(old.children)){
       const replacement=live.get(el.dataset.uid);
       if(!sameActor(el,replacement,selectionChange))el.remove();
       else kept.set(el.dataset.uid,el)
     }
     for(const [j,el] of row.entries()){
       const here=old.children[j];
       if(here?.dataset.uid!==el.dataset.uid)old.insertBefore(kept.get(el.dataset.uid)||el,here||null)
     }
   }else if(fresh.classList.contains('heroRow')&&old.className===fresh.className&&
             old.childElementCount===fresh.childElementCount){
     for(const [j,part] of Array.from(fresh.children).entries()){
       const prior=old.children[j];
       if(part.matches('.hero')&&prior.matches('.hero')){
         if(!sameActor(prior,part,selectionChange))prior.replaceWith(part)
       }else if(!prior.isEqualNode(part))prior.replaceWith(part)
     }
   }else if(!old.isEqualNode(fresh)&&!keepFan(old,fresh)&&!advanceHistory(old,fresh))old.replaceWith(fresh)
 }
}
const backAngle=(i,count)=>(i-(count-1)/2)*Math.min(9,38/count);
function drawBattle(underlay=false,selectionChange=false){
 PowerRead.refresh();
 const s=run.s,p=s.p[0],q=s.p[1];
 if(s.phase==='over'&&!underlay)return ArenaFinale.restore(s);
 if(s.phase==='mulligan'){Opener.draw(s);return}
 main.classList.remove('mulligan','choosing');
 if(!underlay&&!autoYogg(s)&&s.choice?.side===0){
  // Keep the actual battlefield and its public information underneath.
  // Peeking never commits a choice.
  sel=null;drawBattle(true);
  const prompt=s.choice.title||'进行选择',cards=s.choice.ids;
  const layer=document.createElement('section');
  layer.className='choiceLayer choosing'+(prompt.length>13?' detailed':'');
  layer.setAttribute('aria-labelledby','discoveryTitle');
  const result=s.choice.mode==='rewind'&&E.rewindResults(s);
  if(ChoiceUI.mount(s,layer)){main.append(layer);return}
  if(result){
    layer.classList.remove('detailed');layer.classList.add('rewindLayer');
    layer.innerHTML=rewindSpread(s,result);
  }else{
    layer.innerHTML='<div class="choiceSpread" id="discoveryCards">'+
      '<h2 id="discoveryTitle" class="choiceScroll"><span></span></h2>'+
      '<div class="offers discover" style="--choices:'+cards.length+'">'+cards.map((id,i)=>picker(id,'discover:'+i)).join('')+'</div></div>';
    layer.querySelector('.choiceScroll span').textContent=prompt;
  }
  layer.insertAdjacentHTML('beforeend',b('choicePeek','隐藏','choicePeek','aria-controls="discoveryCards" aria-expanded="true"'));
  main.append(layer);return
 }
 const a=s.active||s.choice||autoYogg(s)?[]:E.actions(s);
 const scope=(type,k)=>a.filter(x=>matches(x,type,k));
 const targets=sel?scope(sel.type,sel.k):[];
 function highlight(uid){return targets.some(x=>x.target===uid)?' target':''}
 function unit(u){
   const c=C(u.id),places=u.location||u.building;
   const powers=E.expAbilities(u);
   const can=scope(u.location||powers.length?'location':u.building?'launch':'attack',u.uid).length;
   const isSource=sel&&['attack','launch','location'].includes(sel.type)&&sel.k===u.uid;
   return b('target:'+u.uid,Pieces.body(c,u)+(powers.length?'<span class="godPips">'+powers.map(()=>'<i></i>').join('')+'</span>':''),'unit piece r'+c.rarity+(places?' place':'')+(u.dormant||u.cooldown?' asleep':'')+(c.golden?' golden':'')+(u.frozen?' ice':'')+(u.stealth?' stealth':'')+(u.guard?' guard':'')+(u.shield?' shield':'')+(u.hp<u.maxHp?' hurt':'')+(isSource?' selected':!sel&&can?' can':'')+highlight(u.uid),'data-uid="'+u.uid+'" aria-label="'+c.name+Pieces.describe(u)+(u.location?' 耐久 '+u.hp:' 攻击力 '+showStat(u.atk)+' 生命值 '+u.hp)+'"')
 }
 function hero(pl){
  const n=pl.side,sk=E.skillFor(pl),wp=pl.weapon;
  const wep=wp?b(wp.id?'inspect:'+wp.id:'who:'+n,(wp.id?artOf(C(wp.id)):heroImage('潜行者','Power'))+Pieces.statsFor(wp,true),'blade'):'';
  let classInfo=[pl.job,pl.job==='死亡骑士'?'残骸 '+pl.corpses:'',pl.overload?'过载 '+pl.overload:'',E.spellDamage(pl)?'法伤 +'+E.spellDamage(pl):''].filter(Boolean).join(' · ');
  const pic=pl.heroCard?'<div class="arch"><div>'+artOf(C(pl.heroCard))+'</div></div>':pl.advPortrait?Adventure.portrait(pl):heroIcon(pl.job);
  const elusive=E.isElusive(pl);
  const portrait=b('target:'+n,pic+(elusive?Pieces.veil(n):'')+(pl.armor?'<i class="armor">'+pl.armor+'</i>':'')+(pl.atk?'<i class="power">'+showStat(pl.atk)+'</i>':'')+'<i class="life'+(pl.hp<pl.maxHp?' hurtLife':'')+'">'+pl.hp+'</i>','hero'+highlight(n)+(pl.frozen?' ice':'')+(pl.shield?' shield':'')+(pl.immuneUntilStart||pl.immune?' immune':'')+(sel?.type==='attack'&&sel.k===n?' selected':!sel&&scope('attack',n).length?' can':''),'data-uid="'+n+'" aria-label="'+(n?'敌方':'我方')+'英雄 '+pl.hp+' 生命值'+(elusive?' 扰魔':'')+'"');
  const power=b(n?'who:1':'skill',powerIcon(sk)+mana(sk.cost)+(sk.imbued?'<i class="blessing">'+pl.imbues+'</i>':''),'skill'+(pl.used?' spent':'')+(!n?(sel?.type==='skill'?' selected':scope('skill').length?' can':''):''),'aria-label="'+sk.name+' '+sk.cost+' 费"');
  let second='';
  if(s.constructed&&pl.zBlood){
   const skill=E.byCode('JAIL_446hp'),spent=pl.zBloodUsed===s.turn;
   const desc=skill.name+' · 3 残骸 · 使一个随从获得+3攻击力';
   const state=spent?' spent':n?'':sel?.type==='blood'?' selected':scope('blood').length?' can':'';
   second=b(n?'inspect:'+skill.id:'blood',artOf(skill)+fee(3,'corpses'),'bloodPower'+state,'title="'+desc+'" aria-label="'+desc+'"');
  }
  // Treat the hero and each status as separate hit targets. The opposing
  // side exposes only public secret classes, never the card id or its name.
  const marks=[pl.quest,pl.sideQuest].filter(Boolean).map(z=>({cmd:'status:'+n,label:z.name+' '+z.label,icon:questPin(z,pl),kind:'quest'}));
  for(const id of pl.secrets||[])marks.push(SecretUI.mark(id,n));
  if(pl.starAura||pl.ursol?.length||pl.bTimers?.length)marks.push({cmd:'status:'+n,label:'持续效果',kind:'aura'});
  const states=marks.length?'<div class="conditions">'+marks.map((mark,i)=>{
   // Centre first, then alternate left and right along the curved frame.
   const {x,y}=SecretUI.offset(i);
   return b(mark.cmd,mark.icon||'','conditionToken '+mark.kind,
    'aria-label="'+mark.label+'" style="--charm-x:'+x+'cqh;--charm-y:'+y+'cqh"');
  }).join('')+'</div>':'';
  return '<div class="heroRow h'+n+'">'+portrait+power+second+wep+states+b('who:'+n,'<b>'+(n?Season.rivalName():pl.heroCard?C(pl.heroCard).name:pl.advName||heroData[pl.job].name)+'</b><small>'+classInfo+'</small>','nameplate')+Harbor.pile(pl)+Harbor.bank(pl)+'</div>'
 }
 function hand(){
   if(sel){
    if(sel.type==='play')return '<div class="castCue">拖向目标'+b('cancel','取消','text')+'</div>';
    const k=sel.k,kind=sel.type,attacking=kind==='attack',obj=['launch','attack','location'].includes(kind)?E.entity(s,k):null;
    const cost=kind==='launch'?E.launchCost(p):kind==='skill'?E.skillFor(p).cost:0;
    const direct=targets.find(x=>x.target===null);
    const why=kind==='skill'?E.skillBlocked(p)||'没有合适的目标':obj?.cooldown?'地标冷却中':cost>p.mana?'法力值不足':'尚无可用目标';
    const prompt=s.active?'等待你的回合':!targets.length?why:kind==='blood'?'吸血鬼之吻 · 选择一个随从 +3 攻击力':attacking?'攻击目标':!direct?'选择目标':kind==='location'?'激活地标':kind==='launch'?'发射星舰':'使用技能';
    return '<div class="castCue">'+(direct?btn('use',prompt,'primary'):'<span>'+prompt+'</span>')+b('cancel','取消','text')+'</div>'
   }
   const spread=HandUI.expanded(s);
   let visible=p.hand.map((id,i)=>{const c=C(id);
    const price=E.cost(s,p,i),active=scope('play',i).length,resource=E.payment(s,p,i),lock=E.locked(p,i);
    const lit=!!active&&E.handHighlight(s,p,i);
    const label=[c.name,ActiveText.text(s,p,c,i)||c.xDonor&&c.text,lit&&'额外条件已满足',price+(paymentLabel[resource]||'费'),c.type==='unit'&&('攻击'+showStat(c.atk)+' 生命'+c.hp),
      c.tradeable&&'可交易',c.forgeable&&'可锻造',
      lock&&'被困'+lock+'回合',c.temporary&&'临时',c.giftText&&'黑暗之赐 '+c.giftText].filter(Boolean).join(' ');
    const inner='<span class="handStock">'+HandUI.cardArt(i,c,price,resource)+'</span>';
    return b('hand:'+i,inner,'handcard r'+c.rarity+(printed(c)?' cardface':' tokenhand')+(lock?' asleep':'')+(c.golden?' golden':'')+(active?' can':'')+(lit?' conditionMet':''),'data-id="'+c.id+'" style="'+HandUI.cardStyle(i,p.hand.length,spread)+'" aria-expanded="'+!!spread+'" aria-label="'+label+'"')
   }).join('');
   return '<div class="hand" aria-label="手牌 '+p.hand.length+' 张" style="--n:'+Math.max(1,p.hand.length)+'">'+visible+'</div>'
 }
 const waiting=autoYogg(s)||!!(s.choice?.side??s.active);
 const turn=waiting?'对手回合':sel?'选择行动':a.length===1?'行动完毕':'我的回合';
 const control=waiting?'<span class="end wait" role="status"><span>对手回合</span></span>':
   b('end','<span>结束回合</span>','end'+(a.length===1?' glow':''));
 const bar='<div class="middle"><em>'+turn+'</em>'+control+'</div>';
 const back='<div class="backs" style="--cards:'+Math.max(q.hand.length,1)+'">'+Array.from({length:q.hand.length},(_,i)=>'<i style="--a:'+backAngle(i,q.hand.length)+'deg">'+rose()+'</i>').join('')+'</div>';
 const track=PlayHistory.track(run.logs);
 const zone=(pl)=>'<div class="zone z'+pl.side+'">'+pl.board.map(unit).join('')+'</div>';
 paintBattle('<div class="battle '+(waiting?'theirWatch':'myWatch')+'">'+Harbor.docks()+back+ib('pause','gear','对战菜单')+track+hero(q)+zone(q)+bar+zone(p)+hero(p)+'<div class="bottomhand '+(sel?'open':'')+'">'+hand()+'</div></div>',s,underlay,selectionChange);
 Motion.rebindDraws(s);HandUI.update();queueAI()
}
function matches(x,type,k){
 return x.type===type&&(type==='skill'||(x.index??x.from??x.uid)===k)
}
const paymentLabel={armor:'护甲',hp:'生命',enemyHp:'敌方生命',corpses:'残骸'};
const fee=(value,res)=>'<span class="mana '+res+'">'+value+'</span>';
function unitState(u){
 const tags={dormant:'休眠',guard:'嘲讽',frozen:'冻结',stealth:'潜行',reborn:'复生',lifesteal:'吸血',poison:'剧毒',windfury:'风怒',shield:'圣盾',silenced:'已沉默',immune:'免疫',elusive:'扰魔',haste:'冲锋',rush:'突袭',cantAttack:'无法攻击'};
 const buffs=Object.keys(tags).filter(k=>u[k]).map(k=>tags[k]);
 if(u.wakeTurns)buffs.push(u.wakeTurns+' 回合后唤醒');
 if(u.wakeDeaths)buffs.push('还需死亡 '+u.wakeDeaths+' 个');
 if(u.spellPower)buffs.push('法术伤害 +'+u.spellPower);
 if(u.ship||u.building)buffs.push(u.building?'发射需 '+E.launchCost(run.s.p[u.side])+' 点法力':'已发射',...(u.parts||[]).map(id=>C(id)?.name||'星舰组件'));
 if(E.hasRattle(u))buffs.push('亡语');
 const hp=u.location?'耐久 '+u.hp+(u.cooldown?' · 冷却 '+u.cooldown:''):'攻击 '+showStat(u.atk)+'　生命 '+u.hp+'/'+u.maxHp;
 return '<p class="gold">'+[hp,...buffs].join('　')+'</p>'
}
function statusInfo(pl,short=false){
 const q=[pl.quest,pl.sideQuest].filter(Boolean);
 const secrets=pl.secrets||[];
 const timers=[...(pl.ursol||[]),...(pl.bTimers||[]).map(a=>({...a,id:E.byCode(({hatch:'DINO_405',dragon:'TIME_700',craft:'TOY_808',sun:'VAC_922'})[a.kind])?.id}))];
 if(pl.starAura)timers.push({id:E.byCode('GDB_140').id,remain:pl.starAura});
 const info=short?'<p>'+['牌库 '+pl.deck.length,'手牌 '+pl.hand.length,'护甲 '+pl.armor,pl.imbues?'灌注 '+pl.imbues:'',pl.corpses?'残骸 '+pl.corpses:'',pl.overload?'过载 '+pl.overload:'',pl.frozen?'冻结':'',pl.weapon?pl.weapon.name+' '+pl.weapon.atk+'/'+pl.weapon.durability:''].filter(Boolean).join('　')+'</p>':'';
 return info+q.map(a=>'<h3>'+a.name+'　'+a.label+'</h3><p>'+a.detail+'</p>'+row(a.id)).join('')+
 (secrets.length?'<h3>奥秘 · '+secrets.length+'</h3>'+(pl.side?'<p>触发前无法查看敌方奥秘。</p>':secrets.map(id=>row(id)).join('')):'')+
 timers.map(x=>'<h3>持续效果 · 剩余 '+x.remain+' 回合</h3>'+(C(x.id)?row(x.id):'')).join('')
}
function battleInput(cmd,k){
 if(view!=='match')return;
 const s=run.s;
 if(cmd==='swap'&&s.phase==='mulligan'){Opener.toggle(k);return}
 if(cmd==='ready'&&s.phase==='mulligan'){Opener.confirm(s);return}
 if(!isMatch()||autoYogg(s))return;
 if(s.choice?.side===0){
   const layer=main.querySelector('.choiceLayer');
   if(!layer)return;
   if(ChoiceUI.input(s,layer,cmd,k))return;
   if(cmd==='choicePeek'){
     const hidden=layer.classList.toggle('peeking');
     const toggle=layer.querySelector('.choicePeek');
     toggle.textContent=hidden?'显示':'隐藏';
     toggle.setAttribute('aria-expanded',String(!hidden));
     layer.querySelector('.choiceSpread').inert=hidden;
   }else if(cmd==='discover'&&!layer.classList.contains('peeking')&&s.choice.ids[k]!=null){
     layer.classList.add('decided');
     layer.querySelector('[data-a="discover:'+k+'"]')?.classList.add('chosen');
     perform({type:'choose',index:k});
   }
   return
 }
 const actions=s.active||s.choice?[]:E.actions(s);
 if(sel?.type==='play'&&cmd!=='cancel')return;
 if(cmd==='target'){
   const u=E.entity(s,k);if(!u)return;
   if(sel){const action=choice(actions,k);
    if(action){perform(action);return}
    if(k===0||k===1)return;
    if(['attack','location','launch'].includes(sel.type)&&k===sel.k){sel=null;drawBattle(false,true);return}
    if(sel.type==='attack'&&u.side===1&&s.p[1].board.some(i=>i.guard&&!i.dormant&&!i.stealth)){say('请先攻击具有嘲讽的随从');return}
   }
   // The drag recogniser starts hero attacks. A tap only resolves a
   // previously selected target and must not open the attack prompt.
   if(k===0||k===1)return;
   if(u.location||E.expAbilities(u).length){
     const direct=actions.find(a=>a.type==='location'&&a.uid===k&&a.target==null);
     if(direct){perform(direct);return}
   }
   if(actions.some(a=>a.from===k||a.uid===k)){sel={type:u.location?'location':u.building?'launch':'attack',k};drawBattle(false,true);return}
   return
 }
 if(cmd==='end'&&!s.active&&!s.choice){perform({type:'end'});return}
 if(cmd==='hand'){HandUI.tap(k);return}
 if(cmd==='blood'&&s.constructed&&s.p[0].zBlood){
   if(!actions.some(a=>a.type==='blood')){
     say(s.active?'对手回合':s.p[0].zBloodUsed===s.turn?'本回合已使用吸血鬼之吻':s.p[0].corpses<3?'吸血鬼之吻需要 3 份残骸':'没有可以选择的随从');
     return
   }
   sel=sel?.type==='blood'?null:{type:'blood'}
 }
 if(cmd==='skill'){
   const direct=actions.find(a=>a.type==='skill'&&a.target==null);
   if(direct){perform(direct);return}
   if(!actions.some(a=>a.type==='skill')){say(s.active?'对手回合':E.skillBlocked(s.p[0])||'暂时无法使用技能');return}
   sel=sel?.type==='skill'?null:{type:'skill'}
 }
 if(cmd==='cancel')sel=null;
 if(cmd==='use'&&sel){const a=choice(actions,null);if(a){perform(a);return}}
 drawBattle(false,true)
}
function choice(actions,target){
 if(!sel)return;
 const act=actions.find(a=>matches(a,sel.type,sel.k)&&a.target===target);
 if(act&&act.type==='play'&&sel.pos!=null)return {...act,pos:sel.pos};
 return act
}
function remember(s){run.logs=PlayHistory.append(run.logs,s.events);save()}
function autoYogg(s){return s?.p[s.active].xAutoTurn===s.turn&&s.active===0}
// Keep pacing independent of game RNG, search strength and the player's
// input clock. The search budget is part of the pause, never added to it.
const rivalTiming=Object.freeze({
 durationScale:.96,aimMs:513,
 pause(s,a){
   if(!a||autoYogg(s))return 370;
   const last=s.events||[],p=s.p[1];
   const first=last.some(e=>e.type==='turn'&&e.side===1);
   const again=last.some(e=>e.type==='attack'&&e.side===1);
   const crowd=p.board.length+s.p[0].board.length;
   const thinking=a.type==='choose'?1040:a.type==='attack'?(again?545:772):
     a.type==='end'?624:a.type==='play'?(a.target!=null?1070:883):718;
   const review=first?385:a.type==='play'?Math.min(235,14*crowd+9*p.hand.length):0;
   // A stable variation makes back-to-back plays distinct on replay.
   const variation=(s.turn*61+p.hand.length*103+crowd*43+(a.from??a.index??0)*29)%197;
   return thinking+review+variation
 }
});
let opponentRequest=0;
function queueAI(){
 clearTimeout(aiTimer);
 const id=++opponentRequest;
 const ready=()=>id===opponentRequest&&isMatch()&&(autoYogg(run.s)||(run.s.choice?.side??run.s.active))&&
   !busy&&!document.hidden&&!panels.length;
 if(!ready())return;
 const s=run.s;
 // Let the hand finish reflowing while the model searches. Never apply an
 // old answer to a reopened match, another turn or a different choice.
 const active=s.active,choice=s.choice,turn=s.turn,events=s.events;
 const current=()=>ready()&&run.s===s&&s.active===active&&s.turn===turn&&
                   s.choice===choice&&s.events===events;
 const since=performance.now();
 aiTimer=setTimeout(async()=>{
   if(!current())return;
   const profile=ArenaMemory.read(data);
   const move=await RivalPlanner.suggest(s,profile);
   if(!current())return;
   // Embedded WebViews can disallow blob workers. The same synchronous
   // search remains available offline without changing rules or difficulty.
   const action=move||E.ai(s,profile);
   if(!action)return;
   const left=rivalTiming.pause(s,action)-(performance.now()-since);
   if(left>0)await wait(left);
   if(current())perform(action);
 },24)
}
document.addEventListener('visibilitychange',()=>{clearTimeout(aiTimer);if(!document.hidden&&isMatch())queueAI()});
function banner(t){
 if(!data.opt.motion)return;
 Harbor.banner(t)
}
const locate=el=>{if(!el)return null;let r=el.getBoundingClientRect(),m=shell.getBoundingClientRect();return{x:r.x+r.width/2-m.x,y:r.y+r.height/2-m.y}};
const getUnit=id=>$('[data-uid="'+id+'"]');
async function perform(a){
 if(!a||busy||!isMatch())return;
 const s=run.s;
 busy=true;clearTimeout(aiTimer);endPress();
 let accepted=false;
 try{
   const ctx=Motion.capture(a,s);
   const observation=ArenaMemory.sample(data,s,a);
   const preview=(!s.active&&!s.choice&&a.type==='location'&&!E.entity(s,a.uid)?.location)||
     (a.type==='choose'&&s.choice?.side===0&&s.choice.xGod);
   accepted=E.act(s,a);
   if(!accepted){say('请重新选择目标');return}
   // Commit once, before presentation. Suspending mid-animation is safe.
   HandUI.committed(s,ctx.hands[0]());
   ArenaMemory.commit(data,observation);
   sel=null;remember(s);
   // Opening an ability or changing the aim is reversible. Never fire
   // beams or delay for a location activation until a skill actually resolves.
   if(preview&&(s.choice?.xGod||s.choice?.xAim)&&!s.events.length)return;
   await Motion.play(ctx);
 }finally{
   try{
     if(run?.s===s&&view==='match'){
       if(s.phase==='over')finish(s.winner);
       else if(!accepted||s.choice?.side===0||!main.querySelector('.battle')||!Motion.presented(s))drawBattle()
     }
   }finally{busy=false;if(!HandUI.flush())queueAI()}
 }
}
