// Local-only Battlegrounds screen, isolated from the arena's active run and input.
globalThis.BGView=(()=>{
'use strict';
const {card,min,base,keys}=BG,key='openstone.battlegrounds.solo.1';
let profile={score:0,played:0,wins:0,top:0,history:[],fast:false},s=null;
try{Object.assign(profile,JSON.parse(localStorage.getItem(key) ?? localStorage.getItem('shilu.battlegrounds.solo.1') ?? '{}'));s=profile.game||null}catch{}
let modal='',selected='',aim=null,drag=null,drop=null,hero='',frame=0,clock=0,skipClicks=0,flip=-1,guide={},quick='';
const player=()=>s?.players[0],combat=()=>s?.phase==='combat',playing=()=>view==='tavern';
const el=q=>main.querySelector(q),all=q=>[...main.querySelectorAll(q)];
const img=id=>'Cards/bg/'+card(id).img+'.webp';
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const btn=(action,label,cls='',attr='')=>`<button type="button" class="${cls}" data-bg="${esc(action)}" ${attr}>${label}</button>`;
const art=(v,cls='')=>card(v)?`<i class="bgArt ${cls}" style="background-image:url(${img(v)})"></i>`:'';
const coin=n=>`<i class="bgCoin">${n}</i>`;
const star=n=>`<span class="bgStar">${'★'.repeat(Math.min(3,n||1))}${n>3?'<br>'+'★'.repeat(n-3):''}</span>`;
const hp=p=>`<i class="bgN bgLife">${Math.max(0,p.hp)}</i>${p.armor?`<i class="bgN bgArmor">${p.armor}</i>`:''}`;
const portrait=(p,cls='')=>`<span class="bgPortrait ${cls}">${art(p.hero)}${hp(p)}</span>`;
const tribes=()=>s.tribes.join('　')+(s.god?'　·　'+card(s.god).name:'');
const saveBG=()=>{profile.game=s;try{localStorage.setItem(key,JSON.stringify(profile))}catch{say('存档空间不足，请暂时不要关闭游戏')}};
const unitBy=id=>{let p=player();return p&&[...p.hand,...p.board,...p.shop,...(p.warp?.items||[])].find(v=>v.uid===+id)};
const live=()=>s&&s.phase!=='result';
const sound=k=>{S.fx(k)};
const move=(el,frames,ms=330,delay=0)=>data.opt.motion!==false&&el?.animate?.(frames,{duration:ms,delay,fill:'backwards',easing:'cubic-bezier(.18,.74,.24,1)'});
const coords=e=>e.getBoundingClientRect(),center=r=>[r.left+r.width/2,r.top+r.height/2];
function from(e,r,scale=1,ms=340){
 if(!e||!r)return;let [x,y]=center(coords(e)),[a,b]=center(r);
 move(e,[{transform:`translate(${a-x}px,${b-y}px) scale(${scale}) rotate(-9deg)`,zIndex:30,filter:'brightness(1.7)'},{transform:'none',zIndex:30,filter:'none'}],ms)
}
function flare(e,color='#ffe59a',n=14){
 if(!e||!data.opt.motion)return;
 let [x,y]=center(coords(e)),r=coords(main);
 for(let i=0;i<n;i++){
  let d=document.createElement('i');d.className='bgSpark';d.style.cssText=`left:${x-r.left}px;top:${y-r.top}px;color:${color}`;main.append(d);
  let a=i*2.399,b=r.height*(.055+.018*(i%6));
  move(d,[{opacity:1,transform:'scale(1.5)'},{opacity:0,transform:`translate(${Math.sin(a)*b}px,${Math.cos(a)*b}px) scale(.1)`}],450+i*14)?.finished.then(()=>d.remove()).catch(()=>{})
 }
}

let matching=false,matchTimer=0,fan=false;
function gate(){
 const liveButtons=`<span class="bgPoints">${profile.score}</span>
 ${btn('history','','bgRecord','aria-label="完整数据"')}
 ${btn('summary','赛季战绩','bgSeason')}<span class="bgSeasonNum">${profile.top}</span>
 ${btn('tips','玩法','bgRules')}${btn('book','图鉴','bgCatalog')}
 ${btn('new','','bgStart','aria-label="开始游戏"')}
 ${btn('home','','bgExit','aria-label="返回首页"')}`;
 if(!matching)return `<div class="bgGate">${liveButtons}</div>`;
 const names=['奥术学徒','星界旅者','传说店主','黄金战队','探险队长','火焰领主','酒馆高手','海盗船长','奥术学徒','星界旅者','传说店主','黄金战队','探险队长','火焰领主','酒馆高手','海盗船长','神秘挑战者','异界来客','七位对手','星界旅者','冒险者','时间旅人'];
 return `<div class="bgGate bgDim" inert>${liveButtons}</div>
 <div class="bgMatch" aria-label="搜寻对手"><div class="bgDrum"><div>${names.map(x=>'<span>'+x+'</span>').join('')}</div></div>
 <i class="bgPointer"></i><i class="bgPointer right"></i>
 ${names.map((x,i)=>`<em style="left:${i%2?32:66}%;--dx:${(i%7-3)*1.05}cqh;animation-delay:${i*43}ms"></em>`).join('')}
 ${btn('cancelMatch','','bgExit','aria-label="取消匹配"')}</div>`
}
function heroScreen(){
 const picks=[s.reserve.at(-1)||s.offers[3],...s.offers.slice(0,2),s.reserve.at(-2)||s.offers[5]];
 return `<div class="bgHeroes"><div class="bgLadder"></div><div class="bgChooseTitle" aria-label="选择一个英雄"><span>${s.tribes.join('、')}</span></div>
 <div class="bgPair">${picks.map((k,i)=>{
 const c=card(k),lock=i===0||i===3,used=s.rerolled[i-1];
 return `<div class="bgHeroChoice ${lock?'bgSealed':hero===k?'bgChosen':''}">
 ${btn(lock?'none':'hero:'+k,`${art(c)}<i class="bgN bgArmor">${c.armor}</i><b>${esc(c.name)}</b>`,'bgHeroPick',`data-info="${c.power}" aria-label="${esc(c.name)}${lock?' 已锁定':''}"`)}
 ${lock?'':btn('roll:'+(i-1),'','bgRoll',`aria-label="${used?'已重掷':'重掷'}" ${used?'disabled':''}`)}</div>`
 }).join('')}</div>
 ${btn('confirm','','bgConfirm',`aria-label="确认选择" ${hero?'':'disabled'}`)}
 <span class="bgRollCount" aria-label="可重掷次数">${s.rerolled.filter(x=>!x).length}</span></div>`
}

function visible(q){
 const prev=combat()&&s.replay.before?.[q.i];
 return prev&&frame<s.replay.frames.length-1?{...q,...prev}:q
}

function ladder(){
 let p=player();
 return `<div class="bgLadder">${s.players.map(visible).sort((a,b)=>a.out!==b.out?a.out?1:-1:a.out?a.rank-b.rank:(b.hp+b.armor)-(a.hp+a.armor)).map((q,i)=>
 btn('rival:'+q.i,art(q.hero)+`<i style="--health:${Math.max(0,Math.min(100,100*q.hp/30))}%;--armor:${Math.min(100,100*q.armor/(q.armor+q.hp||1))}%"></i>${i<4?'<b>'+(i+1)+'</b>':''}`,'bgRank '+(q.i===0?'bgSelf ':'')+(p.nextEnemy===q.i?'bgRival ':'')+(q.out?'bgGone':''),`aria-label="${card(q.hero).name}　${q.hp+q.armor}"`)).join('')}</div>`
}
function stats(v){
 const width=n=>n>=10000?' bgMega':n>=1000?' bgHuge':n>=100?' bgWide':'';
 const c=card(v);
 return `<i class="bgN bgAttack${width(v.atk)} ${v.atk>c?.atk?'bgGain':''}">${v.atk}</i><i class="bgN bgLife${width(v.hp)} ${v.hp<v.maxHp?'bgWound':v.hp>c?.health?'bgGain':''}">${Math.max(0,v.hp)}</i>`
}
const keyNames=u=>Object.keys(keys).filter(k=>u?.[k]).map(k=>k==='cleave'?'横扫':keys[k]);
function piece(u,zone,i=0){
 const p=player(),c=card(u),spell=!min(u),own=zone==='board',inShop=zone==='shop',inHand=zone==='hand',frozen=inShop&&(p.frozen||u.data?.frozen),locked=inHand&&BG.lock(s,p,u);
 const active=own&&BGRecruit.active(s,p,u),tag=(u.windfury?'»':'')+(u.venom||u.poison?'☠':'')+(u.sturdy?'◆':'')+(u.data?.ticket?'券':'')+(active||/^(每当|在你|战斗开始|当你|在本)/.test(c.text)?'ϟ':'')+(/亡语[，：]/.test(c.text)?'☠':'');
 const fee=inShop?BG.price(s,p,'buy',u):0;
 const cl='bgPiece '+(spell?'bgSpell ':'')+(u.golden?'bgGolden ':'')+(u.shield?'bgShield ':'')+(u.taunt?'bgTaunt ':'')+(u.reborn?'bgReborn ':'')+(frozen?'bgFrozen ':'')+(locked?'bgLock ':'')+(aim?.uids.includes(u.uid)?'bgEligible ':'')+(selected===u.uid?'bgPicked ':'')+(inShop&&p.gold>=fee?'bgBuyable':'');
 const body=inHand?detail(u,'hand'):`<span class="bgBody">${art(u)}<i class="bgGlass"></i></span>
 ${!spell?stats(u):''}${inShop&&c.tier?star(c.tier):''}
 ${inShop&&(spell||fee!==3)?coin(u.id==='BG28_571'?'♥3':fee):''}${tag?'<small>'+tag+'</small>':''}`;
 return btn(zone+':'+u.uid,body+(locked?'<strong>锁</strong>':''),cl,`data-zone="${zone}" data-uid="${u.uid}" aria-label="${esc(c.name)}" style="--i:${i-(p.hand.length-1)/2}"`)
}
function powerButton(k){
 const a=BGPowers.info(s,player(),k);
 return btn('skill:'+k,art(k)+coin(a.passive?'':a.cost),'bgPower '+(quick==='skill:'+k?'bgPicked':!combat()&&!a.reason&&player().gold>=a.cost&&!a.passive?'bgHot':''),`aria-label="${esc(card(k).name)}" data-info="${k}"`)
}
function table(){
 const p=player(),re=combat(),r=s.replay,f=re&&r.frames[frame],q=re&&s.players[r.enemy],skip=s.turn<=p.flags.skipUntil;
 const row=(a,z,cl)=>`<div class="bgRow ${cl}" data-row="${z}" style="--n:${a.length}">${a.map(t=>piece(t,z)).join('')}</div>`;
 const control=(action,label,cls,cost,disabled=false)=>btn(action,coin(cost),'bgControl '+cls+(p.gold>=cost&&!disabled?' bgEnabled':''),`aria-label="${label}" ${disabled?'disabled':''}`);
 let top=re?`<div class="bgEnemy">${portrait(visible(q))}<span data-info="${q.power}" class="bgEnemySkill">${art(q.power)}${coin('')}</span></div>`:
 `<div class="bgDealer" data-zone="sell">${star(p.tier)}</div>
 ${control('upgrade','升级','bgUp',p.tier===6?'满':BG.price(s,p,'upgrade'),p.tier===6)}
 ${control('refresh','刷新','bgRefresh',BG.price(s,p,'refresh'))}
 ${control('freeze',p.frozen?'解冻':'冻结','bgIce'+(p.frozen?' bgFrozen':''),0)}`;
 const tokens=(p.god?[p.god.id]:[]).concat(p.heroData.trinkets||[],p.heroData.quest?.done?p.heroData.quest.reward:p.heroData.quest?.id||[]).filter(k=>card(k)).slice(0,4);
 return `<div class="bgTable ${re?'bgCombat':''} ${fan&&!re?'bgSpread':''}">${ladder()}
 ${quickBar()}<div class="bgTurn">${re?esc(card(q.hero).name):'调酒师鲍勃'}<small>第 ${s.turn} 回合</small></div>
 ${top}
 ${row(re?f?.boards[1]||[]:p.shop,re?'fight':'shop','bgAbove')}
 ${row(re?f?.boards[0]||[]:p.board,re?'fight':'board','bgBelow')}
 <div class="bgPlayer" data-zone="buy"><div class="bgYourHero">${portrait(visible(p))}</div><div class="bgPowers">${BGPowers.powers(p).map(powerButton).join('')}</div></div>
 <div class="bgRight">${btn(re?'skip':'end',re?'跳过战斗':skip?'继续':'开始战斗','bgEnd',re?'':'aria-label="结束招募"')}</div>
 ${re?`<div class="bgFightLabel" aria-live="polite">${f?.text||'战斗开始'}</div>`:''}
 <div class="bgWallet"><b>${p.gold}/${p.maxGold}</b></div>
 ${!re&&p.hand.length?`<div class="bgHand" style="--n:${p.hand.length}">${p.hand.map((u,i)=>piece(u,'hand',i)).join('')}</div>
 <div class="bgPurse">${Array.from({length:Math.min(13,Math.max(p.maxGold,p.gold))},(_,i)=>`<i class="${i<p.gold?'':'spent'}"></i>`).join('')}<b>${p.gold}/${p.maxGold}</b></div>`:''}
 <div class="bgTokens">${tokens.map(k=>btn('detail:'+k,art(k),'bgToken')).join('')}</div>
 </div>`
}

function label(v){
 if(!v?.data)return '';
 let d=v.data,p=player(),parts=[];
 const locked=BG.lock(s,p,v);if(locked)parts.push(locked);
 if(d.tier)parts.push('发现等级 '+d.tier);
 if(d.progress!=null||d.done)parts.push(d.done?'使命完成':'进度 '+d.progress);
 if(d.growth)parts.push('当前获得 '+(2+d.growth)+' 枚铸币');
 if(d.gemA||d.gemH)parts.push('宝石 +'+(d.gemA||0)+'/+'+(d.gemH||0));
 if(d.dark)parts.push(...d.dark.map(k=>card(k)?.name));
 return parts.join('　')
}
function desc(v){
 const c=card(v);if(!c)return '';
 return esc(v?.data?.tier&&c.id==='TB_BaconShop_Triples_01'?c.text.replace('等级0','等级'+v.data.tier):c.text)
}
function optionCard(id,a,foot='',sub=''){
 let c=card(id),v=id;
 if(!c&&unitBy(id)){v=unitBy(id);c=card(v)}
 if(c)return btn(a,detail(v,'choice')+'<small>'+esc(sub)+'</small>'+(foot?'<strong>'+foot+'</strong>':''),'bgOption bgPhysical','data-info="'+c.id+'" aria-label="'+esc(c.name)+'"')
 return btn(a,`<div class="bgOptionPic">${art(v)}${c?.tier?star(c.tier):''}${min(v)?stats(v.uid?v:{atk:c.atk,hp:c.health}):''}</div>
 <b>${esc(c?.name?.replace(/^时空扭曲/,'')||sub||id)}</b><p>${desc(v)}</p><small>${esc(sub)}</small>${foot?'<strong>'+foot+'</strong>':''}`,'bgOption '+(v.golden?'bgGolden':''),c?'data-info="'+c.id+'"':'')
}
function pickerBG(){
 const p=player(),ch=p.choices[0],w=p.warp;
 if(!ch&&!w)return '';
 let items=ch?ch.ids.map(id=>optionCard(id,'choose:'+id,'',ch.data?.labels?.[id]||'')):w.items.map(u=>optionCard(u,'warp:'+u.uid,'◈ '+card(u).cost));
 return `<div class="bgShade bgChoices ${ch?'':'bgWarp'}"><h2>${esc(ch?.title||w.title)}</h2>
 ${ch?'':`<div class="bgMarks">时光标记　◈ ${w.marks}</div>`}
 <div class="bgOptions ${items.length>5?'bgFive bgMany':items.length>=4?'bgFive':''}">${items.join('')}</div>
 ${ch?'':btn('leave','返回酒馆','bgGold')}</div>`
}
function result(){
 const p=player();return `<div class="bgResult"><div data-info="${p.hero}">${portrait(p)}</div><h1>第 ${p.rank} 名</h1><h3>${card(p.hero).name}　 · 　第 ${s.turn} 回合</h3>
 <div class="bgScoreDelta">单人积分　${profile.score}　<b>${s.delta>0?'+':''}${s.delta}</b></div>
 <div>${btn('done','返回酒馆','bgGold')}${btn('new','再来一局','bgBlue')}</div></div>`
}
function settle(){
 if(s.delta!=null)return;
 let p=player(),rank=p.rank;
 s.delta=Math.max(-profile.score,[0,100,70,45,15,-15,-40,-65,-90][rank]);
 profile.score+=s.delta;profile.played++;if(rank<=4)profile.top++;if(rank===1)profile.wins++;
 profile.history.unshift({hero:p.hero,rank,turn:s.turn,delta:s.delta});profile.history.length=Math.min(profile.history.length,30);
 sound(rank<=4?'win':'lose')
}
function guideList(){
 const {kind='随从',tier=0,tag='',query=''}=guide;
 let cards=BG.all.filter(c=>c.category===kind&&(!tier||c.tier===tier)&&(!tag||c.race.includes(tag))&&(!query||(c.name+c.text).includes(query)));
 if(live()&&['随从','酒馆法术','小型时空扭曲','大型时空扭曲'].includes(kind))cards=cards.filter(c=>!c.subsets.length||c.subsets.some(t=>s.tribes.includes(t)));
 return cards.map(c=>btn('inspect:'+c.id,art(c)+`<span>${esc(c.name)}<small>${c.tier?'★ '+c.tier+'　':''}${c.race.join(' / ')||c.type}</small></span>`,'bgEntry')).join('')||'<p>没有符合条件的卡牌</p>'
}
function book(){
 const select=(k,list)=>`<select data-guide="${k}" aria-label="${k}">${list.map(([v,n])=>`<option value="${v}" ${(guide[k]||'')==v?'selected':''}>${n}</option>`).join('')}</select>`;
 return `<h3>${live()?tribes():'酒馆战棋图鉴'}　·　长按看牌</h3><div class="bgFilters">
 ${select('kind',[...new Set(BG.all.map(c=>c.category))].map(k=>[k,k]))}
 ${select('tier',[['','全部等级'],...[1,2,3,4,5,6,7].map(i=>[i,'★ '+i])])}
 ${select('tag',[['','全部类型'],...(live()?s.tribes:BG.tribes).concat('无类型','全部类型').map(k=>[k,k])])}
 <input type="search" data-guide="query" placeholder="查找卡牌或效果" value="${esc(guide.query)}"></div><div class="bgBookList">${guideList()}</div>`
}

// Actions occupy the round label's footprint, never a shade above the board.
function quickBar(){
 if(!quick||modal||aim||s.phase!=='recruit')return '';
 const [zone,k]=quick.split(':'),v=unitBy(k),p=player();
 let foot='';
 if(!v&&zone!=='skill')return '';
 if(zone==='shop')foot=btn('buy:'+v.uid,'购买 '+(v.id==='BG28_571'?'♥3':coin(BG.price(s,p,'buy',v))),'bgGold');
 if(zone==='hand'){
  foot=btn('play:'+v.uid,min(v)?'上场':'施放','bgGold',BG.lock(s,p,v)?'disabled':'');
 }
 if(zone==='board'){
  const a=BGRecruit.active(s,p,v);
  if(a)foot+=btn('activate:'+v.uid,'发动 '+coin(a.cost),'bgBlue',a.reason?'disabled':'');
  foot+=btn('sell:'+v.uid,'出售 +'+coin(BG.price(s,p,'sell',v)),'bgGold')
 }
 if(zone==='skill'){
  const a=BGPowers.info(s,p,k);
  if(!a.passive)foot=btn('power:'+k,'使用 '+coin(a.cost),'bgBlue',a.reason?'disabled':'')
 }
 return foot?'<div class="bgQuick"><div class="bgActions">'+foot+'</div>'+btn('cancel',icon('cross'),'bgWood','aria-label="取消选择"')+'</div>':''
}

function detail(v,zone){
 const c=card(v);if(!c)return '';
 const p=player(),skill=c.type==='英雄技能',unit=v?.uid?v:{id:c.id,atk:c.atk,hp:c.health},shown=c.race.filter(t=>t!=='无类型');
 const info=zone==='skill'&&p?BGPowers.info(s,p,c.id):zone==='board'?BGRecruit.active(s,p,v):null;
 const extra=keyNames(v).filter(k=>!c.text.includes(k)).join('、');
 const words=[esc(info?.desc)||desc(v),esc(info?.reason||label(v)),extra].filter(Boolean).join('　');
 const name=c.name.replace(/^时空扭曲/,'');
 const mini=min(v),face=skill?'bgSkillCard':mini?'bgMinionCard':'bgMagicCard';
 const size=words.length>100?3.8:words.length>70?4.35:words.length>49?4.95:words.length>29?5.95:words.length>18?6.55:7.4;
 const costume=shown.includes('恶魔')?'bgPurple':shown.some(t=>['机械','畸变怪','亡灵'].includes(t))?'bgSilver':shown.some(t=>['野猪人','野兽','海盗'].includes(t))?'bgUmber':'';
 return `<span class="bgCard ${face} ${costume} ${v?.golden||c.category==='金色版本'?'bgGilded':''}">
 ${art(v)}<b style="font-size:${Math.min(7.8,79/Math.max(name.length,1))}cqw">${esc(name)}</b>
 <span class="bgRuleText" style="font-size:${size}cqw">${words}</span>
 ${skill?coin((info?.passive||!c.stat?.includes('主动')&&!c.use?.includes('主动'))?'':info?.cost??c.cost):star(c.tier||1)}
 ${skill?'':mini?stats(unit):coin(c.cost)}${skill?'':`<em>${esc(shown.join(' · ')||c.type)}</em>`}
 </span>`
}
function rival(i){
 const q=visible(s.players[i]),p=player(),prev=p.lastEnemy===i?p.previous:i===0?p.board:null;
 return `<div class="bgRivalInfo"><div>${portrait(q)}<b>${esc(card(q.hero).name)}</b>
 <span>${star(q.tier)} ${q.out?'第 '+q.rank+' 名':q.last!=null?'上轮 '+(q.last>0?'胜 +'+q.last:q.last<0?'负 '+q.last:'平局'):'第 '+s.turn+' 回合'}</span>
 <small>${i===0?'三连 '+(p.count.triple||0)+' 次':q.i===p.nextEnemy?'下一位对手':prev?'上次交锋时的战队':''}</small></div>
 ${detail(q.power,'rival')}</div>
 <div class="bgMiniRow">${(prev||[]).map(v=>piece(v,'fight')).join('')}</div>`
}

function overlay(){
 if(!modal)return '';
 let [m,k]=modal.split(':'),panel='',cls='';
 if(m==='settings'){
  panel=`<h2>设置</h2><div class="bgSettings">${Object.entries({music:'背景音乐',fx:'音效',fast:'快速战斗'}).map(([k,n])=>btn('opt:'+k,n+'<b>'+((k==='fast'?profile.fast:data.opt[k])?'开':'关')+'</b>','bgSetting')).join('')}</div><div class="bgActions">${live()?btn('retire','认输','bgWood'):''}${btn('home',live()?'保存并返回首页':'返回首页','bgGold')}</div>`
 }else if(m==='retire'){
  panel=`<h2>确定要认输吗？</h2><p>按当前剩余人数结算本局名次。</p><div class="bgActions">${btn('close','继续','bgGold')}${btn('quit','确认认输','bgWood')}</div>`
 }else if(m==='tips'){
  panel=`<h2>酒馆战棋</h2><div class="bgGuide"><p>把随从从酒馆拖向下方购买，点按手牌展开，再拖到战场上。拖到调酒师处可出售。</p><p>长按随从查看卡牌。点按升级、刷新或冻结，准备好后点「开始战斗」。</p><p>离线与七名对手角逐排名，前四名获胜。</p></div>`
 }else if(m==='summary'){
  panel=`<h2>赛季战绩</h2><div class="bgGuide"><p>等级　${profile.score}　 ·　对局　${profile.played}</p><p>前四　${profile.top}　 ·　登顶　${profile.wins}</p></div>`+btn('history','完整数据','bgGold')
 }else if(m==='history'){
  panel='<h2>最近战绩</h2><div class="bgHistory">'+(profile.history.map(row=>`<div data-info="${row.hero}">${art(row.hero)}<span>${card(row.hero).name}</span>第 ${row.turn} 回合<b>第 ${row.rank} 名</b><strong>${row.delta>0?'+':''}${row.delta}</strong></div>`).join('')||'<p>还没有完成的对局</p>')+'</div>'
 }else if(m==='book'){panel=book();cls='bgBook'}
 else if(m==='handlist')panel=`<h2>手牌</h2><div class="bgBookList">${player().hand.map(u=>btn('hand:'+u.uid,art(u)+'<span>'+esc(card(u).name)+'</span>','bgEntry')).join('')}</div>`;
 return panel?`<div class="bgShade" data-bg="close"><div class="bgDialog ${cls}" data-bg="none">${btn('close',icon('cross'),'bgClose','aria-label="关闭"')}${panel}</div></div>`:''
}
function draw(){
 if(!playing())return;clearHover();
 const phase=s?.phase||'gate',p=player();
 main.className='tavern bg-'+phase;
 if(!matching&&live())Dashboard.mount();else Dashboard.stop();
 const content=matching||!s?gate():phase==='hero'?heroScreen():phase==='result'?result():table();
 main.innerHTML=content+(matching||phase==='gate'?'':btn('settings','','bgCog','aria-label="设置"'))+
 (phase==='result'?btn('home',icon('back',26),'bgBack','aria-label="返回首页"'):'')+
 (live()?btn('book','','bgGuideBtn','aria-label="图鉴"'):'')+
 (phase==='recruit'?pickerBG():'')+
 (aim?`<div class="bgAim">${esc(aim.tip)}${btn('cancel','取消','bgWood')}</div>`:'')+overlay();
 if(flip>=0){move(all('.bgHeroChoice')[flip+1],[{transform:'perspective(500px) rotateY(85deg)',filter:'brightness(3)'},{transform:'none',filter:'none'}],480);flip=-1}

}
function reset(){stop();clearHover();fan=false;modal='';quick='';selected='';aim=null;drop=null}
function enter(){reset();frame=0;page('tavern');if(combat())startReplay()}
function home(){matching=false;clearTimeout(matchTimer);reset();clearTimeout(clock);saveBG();page('home')}
function close(){if(modal==='book')guide={};modal='';quick='';selected=aim?.a?.uid||'';draw()}
function back(){if(matching)return cancelMatch();if(drag){stop();return}if(fan&&!modal){fan=false;draw();return}if(modal)close();else if(aim||quick){reset();draw()}else if(live()){modal='settings';draw()}else home()}
function go(a){
 const p=player(),u=unitBy(a.uid),kind=a.type,cost=['refresh','upgrade','buy'].includes(kind)?BG.price(s,p,kind,u):0;
 if(cost>p.gold){say('还差 '+(cost-p.gold)+' 枚铸币');return}
 const loc=id=>el('[data-uid="'+id+'"]'),start=drop||loc(a.uid)&&coords(loc(a.uid)),old=p.board.map(t=>t.uid),tr=p.count.triple||0;
 let box=new Map(all('[data-uid]').map(e=>[+e.dataset.uid,coords(e)]));
 drop=null;
 if(!BG.action(s,p,a)){
  say(kind==='buy'&&p.hand.length>=10?'手牌已满':kind==='warp'?'时光标记不足':kind==='play'&&min(u)&&p.board.length>=7?'战队已满':s.turn<=p.flags.skipUntil?'本回合跳过招募':'当前条件不满足');
  return
 }
 reset();saveBG();draw();
 sound(({buy:'draw',sell:'pick',play:min(u)?'summon':'spell',power:'skill',activate:'skill',refresh:'draw',freeze:'shield',upgrade:'turn',warp:'pick',choose:'pick'})[kind]||'tap');
 for(let node of all('[data-uid]')){
  let id=+node.dataset.uid;
  if(id===a.uid&&start)from(node,start,1.22);
  else if(box.has(id))from(node,box.get(id),1,230);
  else if(!old.includes(id))move(node,[{opacity:0,transform:'translateY(-25%) scale(.55)',filter:'brightness(3)'},{opacity:1,transform:'scale(1)',filter:'none'}],320,(id%5)*34)
 }
 if(p.count.triple>tr){let t=p.hand.findLast(v=>v.golden);if(t){flare(loc(t.uid),'#ffc459',27);say('三连 · '+card(t).name)}}
 else if(kind==='sell')flare(el('.bgDealer'));
 else if(kind==='upgrade')flare(el('.bgUp'));
 else if(kind==='freeze'){for(let node of all('.bgAbove .bgPiece'))flare(node,'#96eaff',7)}
 else if(kind==='play'||kind==='power'||kind==='activate'){
  const color=({BG37_890:'#7fdfff',BG37_891:'#f6bb65',BG37_892:'#ff613b',BG37_893:'#c2fff9'})[u?.id]||'#94fcff';
  const target=loc(a.target)||loc(a.uid)||el('.bgPlayer');
  flare(target,color,20);
  if(kind==='play'&&!min(u)&&data.opt.motion){
   const trail=document.createElement('div'),m=coords(main),tx=coords(target);
   trail.className='bgRune';main.append(trail);
   trail.style.cssText='left:'+((start?.left??tx.left)-m.left)+'px;top:'+((start?.top??tx.top)-m.top)+'px';
   move(trail,[{transform:'rotate(8deg) scale(.7)',opacity:.3},{transform:'scale(1)',opacity:1,offset:.4},{opacity:0,transform:'translate('+(tx.left-(start?.left??tx.left))+'px,'+(tx.top-(start?.top??tx.top))+'px) rotate(-27deg) scale(.13)'}],580)?.finished.then(()=>trail.remove()).catch(()=>{})
  }
 }
}
function prepare(a,to){
 const p=player(),u=unitBy(a.uid),cast=a.type==='play',info=cast?{targets:BG.target(s,p,u),cost:BG.price(s,p,'play',u)}:a.type==='power'?BGPowers.info(s,p,a.power):BGRecruit.active(s,p,u);
 if(!info||info.reason||info.cost>p.gold){say(info?.reason||'铸币不足');return}
 if(cast&&BG.lock(s,p,u)){say(BG.lock(s,p,u));return}
 let targets=info.targets,mag=cast?p.board.filter(v=>BG.magnetic(p,u,v)):[];
 if(to&&mag.some(v=>v.uid===to)){go({...a,target:to});return}
 if(targets?.length===0&&!(cast&&min(u))){say('没有合适的目标');return}
 if(targets?.length){
  if(to&&targets.some(v=>v.uid===to)){go({...a,target:to});return}
  modal='';aim={a,uids:targets.map(v=>v.uid),tip:card(u||a.power).name+' · 选择目标'};selected=a.uid;draw();return
 }
 if(mag.length&&!to&&a.pos==null){
  modal='';aim={a,uids:mag.map(v=>v.uid),tip:'选择磁力目标或点空位上场',mag:true};selected=u.uid;draw();return
 }
 go(a)
}
function action(name){
 const [cmd,k]=name.split(':'),id=+k,p=player();
 if(cmd==='none')return;
 if(cmd==='cancelMatch')return cancelMatch();
 if(matching)return;
 if(cmd==='close'){close();return}
 if(cmd==='home'){home();return}
 if(cmd==='cancel'){reset();draw();return}
 if(aim&&['board','shop','hand'].includes(cmd)){
  if(!aim.uids.includes(id)){say('请选择发光的目标');return}
  go({...aim.a,target:id});return
 }
 // Taps choose actions or targets. The open hand also supports continuous browsing.
 if(['detail','inspect','fight','rival'].includes(cmd))return;
 if(cmd==='hand'&&!modal&&!aim&&s?.phase==='recruit'&&!fan){fan=true;quick='';selected='';el('.bgQuick')?.remove();el('.bgTable')?.classList.add('bgSpread');return}
 if(['shop','board','hand','skill'].includes(cmd)){
  if(aim||s?.phase!=='recruit')return;
  if(cmd==='skill'&&!BGPowers.info(s,p,k).passive)return prepare({type:'power',power:k});
  if(cmd==='skill'?BGPowers.info(s,p,k).passive:!unitBy(id))return;
  modal='';quick=quick===name?'':name;selected=quick&&cmd!=='skill'?id:'';
  draw();return
 }
 if(['settings','book','history','retire','handlist','tips','summary'].includes(cmd)){
  quick='';if(!aim)selected='';
  if(cmd==='book')guide={kind:'随从'};modal=name;draw();return
 }
 switch(cmd){
 case 'opt':
  if(k==='fast')profile.fast=!profile.fast;
  else{data.opt[k]=!data.opt[k];options();save()}break;
 case 'new':return joinMatch();
 case 'roll':if(!BG.reroll(s,id))return;flip=id;if(!s.offers.includes(hero))hero='';sound('spell');break;
 case 'hero':hero=k;sound('pick');break;
 case 'confirm':
  if(!BG.select(s,hero))return;beginRound(true);return;
 case 'done':s=null;reset();break;
 case 'quit':
  reset();clearTimeout(clock);if(!p.rank)p.rank=BG.alive(s).length;s.phase='result';delete s.replay;settle();break;
 case 'refresh':case 'upgrade':case 'freeze':case 'leave':go({type:cmd});return;
 case 'warp':case 'buy':case 'sell':go({type:cmd,uid:id});return;
 case 'play':case 'activate':prepare({type:cmd,uid:id});return;
 case 'choose':go({type:'choose',id:k});return;
 case 'power':prepare({type:cmd,power:k});return;
 case 'end':endRound();return;
 case 'skip':next();return;
 case 'fast':profile.fast=!profile.fast;break;
 default:return
 }
 saveBG();draw()
}
function beginRound(first=false){
 reset();S.scene('draft');sound('turn');saveBG();draw();
 transition(first?'versus':'recruit');
 for(let e of all('.bgAbove .bgPiece'))move(e,[{transform:'translateY(-65%) scale(.35)',opacity:0},{transform:'none',opacity:1}],390,(first?1400:360)+40*all('.bgAbove .bgPiece').indexOf(e))
}
function endRound(){
 if(s.phase!=='recruit')return;
 reset();frame=0;
 BGBots.finish(s);saveBG();S.scene('battle');draw();startReplay()
}
function next(){
 if(!combat())return;
 clearTimeout(clock);reset();BG.advance(s);
 if(s.phase==='result'){S.scene('draft');settle();saveBG();draw()}else beginRound()
}

function transition(mode){
 if(!data.opt.motion||el('.bgChoices'))return;
 const intro=document.createElement('div');
 intro.className='bgTransition '+mode;intro.setAttribute('aria-hidden','true');
 const versus=mode==='versus';
 intro.innerHTML=versus?`<div class="bgVisitors">${s.players.slice(1).map((p,i)=>`<span style="--j:${i}">${portrait(p)}</span>`).join('')}</div><b>VS</b><div class="bgChampion">${portrait(player())}</div>`:'<i></i><b></b>';
 main.append(intro);
 const ms=versus?1270:mode==='combat'&&profile.fast?400:940;
 intro.style.setProperty('--ms',ms+'ms');
 setTimeout(()=>{intro.remove();if(versus&&playing()&&s?.phase==='recruit'&&!modal&&!drag&&!aim&&!quick)transition('recruit')},ms)
}
function joinMatch(){
 if(matching||live())return;
 reset();matching=true;sound('start');draw();
 matchTimer=setTimeout(()=>{
  if(!matching||!playing())return;
  matching=false;s=BG.start();hero='';sound('turn');saveBG();draw()
 },data.opt.motion?2360:0)
}
function cancelMatch(){
 clearTimeout(matchTimer);matching=false;draw()
}
function startReplay(){
 clearTimeout(clock);sound('start');transition('combat');clock=setTimeout(replay,profile.fast?425:960)
}

function replay(){
 if(!playing()||!combat())return;
 if(document.hidden)return;
 if(modal||drag){clock=setTimeout(replay,170);return}
 const list=s.replay.frames;
 if(frame>=list.length-1){next();return}
 const old=new Map(all('[data-uid]').map(e=>[+e.dataset.uid,coords(e)]));
 const f=list[++frame];draw();
 const loc=id=>el('[data-uid="'+id+'"]'),speed=profile.fast?.48:1;
 let wait={attack:340,hit:345,death:210,summon:280,buff:200,open:400,end:1200}[f.kind]||240;
 if(f.kind==='attack'&&loc(f.from)&&loc(f.target)){
  let e=loc(f.from),[x,y]=center(coords(e)),[a,b]=center(coords(loc(f.target))),dx=a-x,dy=b-y;
  e.style.zIndex=70;el('.bgRow:has([data-uid="'+f.from+'"])').style.zIndex=10;
  move(e,[{transform:'none'},{transform:`translate(${-dx*.08}px,${-dy*.16}px) scale(1.18)`,offset:.36},{transform:`translate(${dx*.89}px,${dy*.83}px) scale(1.12)`,offset:.94},{transform:`translate(${dx*.84}px,${dy*.75}px)`}],wait*speed+80);
  sound('attack')
 }else if(f.kind==='hit'){
  sound(f.hits?.some(x=>!x.n)?'shield':'hit');
  for(let hit of f.hits||[]){
   let e=loc(hit.uid);if(!e)continue;
   if(hit.n){
     const badge=document.createElement('b');badge.className='bgImpact';
     badge.textContent='-'+hit.n;e.append(badge)
   }
   flare(e,hit.n?'#fff8b6':'#88deff',9);
   move(e,[{transform:'scale(.8)',filter:'brightness(3)'},{transform:'scale(1.08)'},{transform:'none',filter:'none'}],220*speed)
  }
 }else if(f.kind==='end'){
  const r=s.replay,txt=r.winner<0?'平局':(r.winner===0?'胜利　':'战败　')+'−'+r.damage;
  el('.bgFightLabel').classList.add('bgFinal');el('.bgFightLabel').textContent=txt;sound(r.winner===0?'win':'clang');
  if(r.winner>=0){const target=el(r.winner===0?'.bgEnemy':'.bgYourHero');const attacker=el(r.winner===0?'.bgYourHero':'.bgEnemy'),dy=coords(target).top-coords(attacker).top;attacker.style.zIndex=12;move(attacker,[{translate:'0 0'},{translate:'0 '+(-dy*.04)+'px',scale:1.15,offset:.23},{translate:'0 '+(dy*.83)+'px',scale:1.1,offset:.54},{translate:'0 0'}],830*speed);setTimeout(()=>{if(!target.isConnected)return;flare(target,'#ffbb45',24);const badge=document.createElement('b');badge.className='bgImpact';badge.textContent='-'+r.damage;target.append(badge);move(target,[{scale:.82,rotate:'-8deg'},{scale:1,rotate:'0deg'}],340)},430*speed)}
 }else{
  for(let e of all('[data-uid]')){let r=old.get(+e.dataset.uid);if(r)from(e,r,1,170*speed);else move(e,[{transform:'scale(0)',filter:'brightness(3)'},{transform:'none'}],wait*speed)}
  if(f.kind==='death')for(let [id,r] of old)if(!loc(id)){
   const v=list[frame-1].boards.flat().find(u=>u.uid===id);if(!v)continue;
   let e=document.createElement('div'),m=coords(main);e.className='bgFallen';e.innerHTML=art(v);main.append(e);
   e.style.cssText=`left:${r.left-m.left}px;top:${r.top-m.top}px;width:${r.width}px;height:${r.height}px`;
   move(e,[{opacity:1},{opacity:0,transform:'scale(.3) rotate(30deg)'}],wait*speed)
  }
 }
 clock=setTimeout(replay,wait*speed)
}
function updateGuide(e){
 if(!playing()||!e.target.dataset.guide)return;let k=e.target.dataset.guide;
 guide[k]=k==='tier'?+e.target.value:e.target.value;el('.bgBookList').innerHTML=guideList()
}
main.addEventListener('input',updateGuide);
main.addEventListener('change',e=>{if(e.target.tagName==='SELECT')updateGuide(e)});
main.addEventListener('click',e=>{
 if(!playing())return;e.stopPropagation();if(drag?.consumed||Date.now()<skipClicks){e.preventDefault();return}
 let a=e.target.closest('[data-bg]')?.dataset.bg;
 S.unlock();if(a){if(a!=='none')sound('tap');action(a)}
 else if(aim?.mag&&e.target.closest('.bgBelow'))go(aim.a);
 else if(aim||quick||fan)action('cancel')
});
// The reader is a non-interactive sibling, not a modal. Never replace the
// pressed node, reset a search/scroll position, or commit a card choice here.
function readCard(n){
 const [cmd,k]=(n.dataset.bg||'').split(':'),id=+k;
 if(cmd==='rival')return rival(id);
 if(cmd==='fight'){
  const u=s.replay?.frames[frame]?.boards.flat().find(v=>v.uid===id);
  return u?detail(u,cmd):''
 }
 if(['shop','board','hand'].includes(cmd))return detail(unitBy(id),cmd);
 if(cmd==='choose'||cmd==='warp'){
  const u=unitBy(id);
  return detail(u?.id===n.dataset.info?u:n.dataset.info,cmd)
 }
 return detail(n.dataset.info||k,cmd)
}
function stop(){
 if(!drag)return;
 const d=drag;drag=null;
 clearTimeout(d.timer);d.ghost?.remove();d.peek?.remove();
 if(d.consumed||d.ghost)skipClicks=Date.now()+480;
 if(main.hasPointerCapture(d.pointer))main.releasePointerCapture(d.pointer);
 for(let e of all('.bgOver,.bgGap'))e.classList.remove('bgOver','bgGap')
}

let hover;
function clearHover(){hover?.peek?.remove();hover=null}
function peek(d){
 if(!playing()||!d.n.isConnected||d.ghost||d.peek)return;
 const body=readCard(d.n);if(!body)return;
 const m=coords(main),r=coords(d.n),panel=document.createElement('div');
 const rank=d.n.classList.contains('bgRank'),skill=body.includes('bgSkillCard');
 panel.className='bgPeek'+(rank?' bgRoster':skill?' bgPeekSkill':'');
 panel.setAttribute('role','tooltip');panel.inert=true;
 panel.innerHTML=body;main.append(panel);d.peek=panel;d.consumed=true;
 const w=coords(panel).width,offset=(r.left+r.right)/2-m.left;
 const left=offset<m.width*.39||d.n.closest('.bgHeroChoice')&&offset<m.width*.5?r.right-m.left+.027*m.width:r.left-m.left-w-.02*m.width;
 if(!rank)panel.style.left=Math.max(4,Math.min(m.width-w-4,left))+'px';
 if(d.trusted)try{main.setPointerCapture(d.pointer)}catch{}
}
function browseNode(node){
 if(!node||aim||modal)return null;
 const hand=node.closest('.bgSpread .bgHand [data-uid]'),rank=node.closest('.bgRank');
 return hand||rank
}
main.addEventListener('pointermove',e=>{
 if(!playing()||e.pointerType!=='mouse'||drag||e.buttons)return;
 const n=browseNode(e.target);
 if(n===hover?.n)return;
 clearHover();
 if(n){hover={n};peek(hover)}
});
main.addEventListener('pointerleave',clearHover);
main.addEventListener('pointerdown',e=>{
 if(!playing()||!e.isPrimary||e.button!==0)return;
 stop();clearHover();skipClicks=0;
 const n=e.target.closest('[data-info],[data-bg]');
 if(!n||n.closest('.bgPeek')||aim)return;
 const cmd=(n.dataset.bg||'').split(':')[0];
 if(!n.dataset.info&&!['shop','board','hand','fight','skill','inspect','detail','rival'].includes(cmd))return;
 const z=modal||s?.phase!=='recruit'?'':cmd==='skill'?'skill':['shop','board','hand'].includes(n.dataset.zone)?n.dataset.zone:'';
 const d=drag={n,z,id:+n.dataset.uid,start:[e.clientX,e.clientY],pointer:e.pointerId,trusted:e.isTrusted};
 if(browseNode(n))peek(d);
 else d.timer=setTimeout(()=>peek(d),305)
});
function dropPosition(x,id){
 return all('.bgBelow [data-uid]').filter(t=>+t.dataset.uid!==id&&center(coords(t))[0]<x).length
}
window.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.pointer)return;
 const {n,z,start}=drag,[x,y]=[e.clientX,e.clientY];
 const r=coords(n),inside=x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;
 if(!drag.ghost&&inside&&Math.hypot(x-start[0],y-start[1])<(drag.peek?12:8))return;
 clearTimeout(drag.timer);
 const m=coords(main),ry=(y-m.top)/m.height;
 drag.consumed=true;
 if(!drag.ghost&&(z==='hand'&&fan&&ry>.62&&(ry>.76||y>=start[1]-.058*m.height)||n.classList.contains('bgRank'))){
  const next=browseNode(document.elementFromPoint(x,y));
  if(next!==n||!inside){drag.peek?.remove();drag.peek=null}
  if(next&&next.dataset.zone===n.dataset.zone){
   drag.n=next;drag.id=+next.dataset.uid;peek(drag)
  }
  return
 }
 if(!z){if(!inside)drag.peek?.remove();return}
 drag.peek?.remove();drag.peek=null;
 if(z==='skill'){
  const power=n.dataset.info,info=BGPowers.info(s,player(),power);
  if(!info.targets?.length||info.passive||info.reason)return;
  if(!drag.ghost){
   if(e.isTrusted)try{main.setPointerCapture(e.pointerId)}catch{}
   drag.ghost=document.createElement('i');drag.ghost.className='bgSkillLine';main.append(drag.ghost);
   for(const t of info.targets)el('[data-uid="'+t.uid+'"]')?.classList.add('bgOver')
  }
  const [a,b]=center(r);
  Object.assign(drag.ghost.style,{left:a-m.left+'px',top:b-m.top+'px',width:Math.hypot(x-a,y-b)+'px',transform:'rotate('+Math.atan2(y-b,x-a)+'rad)'});
  return
 }
 if(!drag.ghost){
  if(e.isTrusted)try{main.setPointerCapture(e.pointerId)}catch{}
  drag.ghost=drag.n.cloneNode(true);drag.ghost.classList.add('bgFloat');drag.ghost.removeAttribute('data-uid');main.append(drag.ghost)
 }
 drag.ghost.style.left=x-m.left+'px';drag.ghost.style.top=y-m.top+'px';
 for(let t of all('.bgOver,.bgGap'))t.classList.remove('bgOver','bgGap');
 if(z==='shop'&&ry>.5)el('.bgPlayer').classList.add('bgOver');
 else if(z==='board'&&ry<.26&&Math.abs(x-m.left-m.width/2)<m.width*.13)el('.bgDealer').classList.add('bgOver');
 else if(z!=='shop'&&ry>.21&&ry<.8){
  const row=all('.bgBelow [data-uid]').filter(t=>+t.dataset.uid!==drag.id);
  row[dropPosition(x,drag.id)]?.classList.add('bgGap')
 }
});
window.addEventListener('pointerup',e=>{
 if(!drag||drag.pointer!==e.pointerId)return;
 let {id,z,ghost,n}=drag;if(!ghost){stop();return}
 let m=coords(main),x=e.clientX,y=e.clientY,ry=(y-m.top)/m.height;
 drop=coords(ghost);stop();
 const t=document.elementFromPoint(x,y)?.closest('[data-uid]'),to=+t?.dataset.uid;
 if(x<m.left||x>m.right||ry<0||ry>1){drop=null;return}
 const pos=dropPosition(x,id);
 if(z==='skill'&&to)prepare({type:'power',power:n.dataset.info},to);
 else if(z==='shop'&&ry>.5)go({type:'buy',uid:id});
 else if(z==='board'&&ry<.26&&Math.abs(x-m.left-m.width/2)<m.width*.13)go({type:'sell',uid:id});
 else if(z==='board'&&ry>.22&&ry<.8)go({type:'move',uid:id,pos});
 else if(z==='hand'&&ry>.17&&ry<.8)prepare({type:'play',uid:id,pos},to);
 drop=null
});

window.addEventListener('pointercancel',e=>{if(e.pointerId===drag?.pointer)stop()});
main.addEventListener('lostpointercapture',e=>{if(e.target===main&&e.pointerId===drag?.pointer)stop()});
window.addEventListener('blur',()=>{stop();clearHover()});
window.addEventListener('pagehide',()=>{if(playing()){stop();saveBG()}});
document.addEventListener('visibilitychange',()=>{
 if(!playing())return;
 clearTimeout(clock);
 if(document.hidden){stop();saveBG()}
 else if(combat())clock=setTimeout(replay,170)
});
return {enter,draw,back};
})();
