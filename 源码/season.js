// Arena controls over local trims extracted from the supplied prototypes.
const Season=(()=>{
 const mode=()=>'underground',name=()=>'地下竞技场';
 const finished=()=>!!run&&(run.archived||run.retired||win()>=12||loss()>=3);
 // A name belongs to one match, independently of the bot strategy and the
 // seeded card RNG. Older in-progress games get their name on first view.
 const nicknames=[
   '森林之狼','石牙野猪','淡水鳄','精灵弓箭手','冰风雪人','小精灵','暴风城勇士','闪金镇步兵',
   '银色侍从','鱼人招潮者','铁喙猫头鹰','碧蓝幼龙','鱼人宝宝','狗头人地卜师','暗鳞先知','奥术傀儡',
   '藏宝海湾保镖','霜狼督军','吵吵机器人','麦田傀儡','丛林猎豹','白银之手新兵','野蛮咆哮','战利品贮藏者',
   '火羽精灵','麻风侏儒','虚空行者','暗影狂徒','鱼人领军','血沼迅猛龙','石拳食人魔','狂奔科多兽',
   '年轻的酒仙','熊猫人武僧','酸性沼泽软泥怪','长鬃草原狮','荆棘谷猛虎','食腐土狼','蓝腮战士','南海船工',
   '火舌图腾','亮石技师','白银之手骑士','暴怒的狼人','鬼灵爬行者','梦境之龙','狼骑兵','飞刀杂耍者',
   '火球术','机械雪人','愤怒的小鸡','机械跃迁者','山岭巨人','大螺丝','狂野炎术师','无面操纵者',
   '恐狼前锋','阿古斯防御者','鱼人猎潮者','海巨人','暮光幼龙','小野猪','冰霜新星','真银圣剑'
 ];
 function rivalName(){
   if(run?.adventure)return run.adventure.boss;
   if(run?.constructed)return '电脑 · '+run.enemyJobs[0];
   const i=count();
   if(!Array.isArray(run.rivalNames))run.rivalNames=[];
   if(!nicknames.includes(run.rivalNames[i])){
     const seen=new Set([...run.rivalNames,data.lastRival]);
     const names=nicknames.filter(n=>!seen.has(n));
     const pool=names.length?names:nicknames.filter(n=>n!==data.lastRival);
     data.lastRival=run.rivalNames[i]=pool[Math.floor(Math.random()*pool.length)];
     save()
   }
   return run.rivalNames[i]
 }
 function opponent(){
  const i=count();
  run.opponents??=[];run.enemyJobs??=[];
  if(!E.styles[run.opponents[i]]||!jobs.includes(run.enemyJobs[i])){
   if(!E.styles[run.opponents[i]])run.opponents[i]=Math.floor(Math.random()*E.styles.length);
   if(!jobs.includes(run.enemyJobs[i]))run.enemyJobs[i]=jobs[Math.floor(Math.random()*jobs.length)];
   save();
  }
  return run.opponents[i]
 }
 function upgrade(){
  let changed=false;
  if('mode' in data){delete data.mode;changed=true}
  if(run&&!run.closed){
   // Do not replay the results of an already archived run. Old inventory stays
   // in the save, but no longer has any buttons, payouts or claim operations.
   if(run.stage==='rewards'||run.archived&&run.claimed){
    run.closed=true;changed=true;
   }else if(!run.archived){
    if(run.mode!==mode()){run.mode=mode();changed=true}
    if(run.stage==='rebuild'){run.stage='port';changed=true}
    if(run.rebuild||run.rebuilt){delete run.rebuild;delete run.rebuilt;changed=true}
   }
  }
  if(changed)save()
 }
 function resume(){
  if(run&&!run.closed){page(run.stage);return}
  page('arena')
 }
 function start(){
  if(!run||run.stage!==view||run.deck.length!==30||run.closed)return;
  const style=opponent();
  run.stage='match';run.s=E.create(run.deck,null,{style,job:run.job,enemyJob:run.enemyJobs[count()]});
  run.logs=[];save();page('match')
 }
 function complete(w){
  if(run?.adventure)return Adventure.finish(w);
  if(run?.constructed)return globalThis.finishConstructed(w);
  if(run?.stage!=='match'||!run.s)return;
  const heard=ArenaFinale.sounded(run.s);
  run.results.push(w);run.stage='result';run.lastStyle=run.s.style;run.round=Math.max(1,Math.ceil(run.s.turn/2));run.s=null;
  const t=data.stats;
  t.games++;if(w===0)t.w++;if(w===1)t.l++;t.best=Math.max(t.best,win());
  if(finished())archive();
  save();page('result');if(!heard)S.fx(w===0?'win':w===1?'lose':'turn')
 }
 function retire(){
  if(!run||run.closed||run.archived)return;
  if(count())archive();
  run.s=null;run.closed=true;run.retired=true;
  save();page('home')
 }
 function groups(ids){
  const counts=new Map();
  for(const id of ids)counts.set(id,(counts.get(id)||0)+1);
  // Keep variants separate. Sort a copy by cost and name. Never expose draw order.
  return Array.from(counts).sort(([a],[b])=>C(a).cost-C(b).cost||C(a).name.localeCompare(C(b).name,'zh-Hans')||a-b);
 }
 const crystal=n=>`<span class="arMana"><b>${n}</b></span>`;
 function rows(ids){
  return groups(ids).map(([id,n])=>{
   const c=C(id);
   const label=c.cost+'费 '+c.name+'，'+n+'张';
   return b('inspect:'+id,`<span class="arCrop">${artOf(c)}</span>${crystal(c.cost)}<span class="arCardName">${c.name}</span>${n>1?'<strong class="arCopies">'+n+'</strong>':c.rarity===3?'<strong class="arUnique">★</strong>':''}`,
    'arCard'+(c.golden?' arGolden':'')+(c.rarity===3?' arLegend':''),`data-qty="${n}" data-card="${id}" aria-label="${label}"`);
  }).join('')
 }
 function histogram(ids){
  let a=Array(8).fill(0);
  for(const id of ids)a[Math.max(0,Math.min(C(id).cost,7))]++;
  return a.map((n,i)=>`<div class="arBar" aria-label="${i===7?'7费及以上':i+'费'} ${n}张"><i style="--fill:${100*n/Math.max(1,...a)}%;--i:${i}"></i>${n?'<em>'+n+'</em>':''}<b>${i===7?'7+':i}</b></div>`).join('')
 }
 function deckPanel(ids,remaining){
  if(!remaining&&['port','draft','result'].includes(view))return drawer(ids);
  const list=rows(ids);
  const countByType=['unit','spell','weapon','location','hero'].map(k=>[k,ids.filter(id=>C(id).type===k).length]).filter(([,n])=>n);
  const legend=countByType.map(([k,n])=>`<span>${labelType({type:k})} <b>${n}</b></span>`).join('');
  const runes=run.job==='死亡骑士'&&!remaining?runeLabel(E.runes(ids)):'';
  return `<div class="arSummary">${heroIcon(run.job)}<div><h3>${remaining?'剩余牌库':'我的套牌'} <b>${ids.length}</b> 张</h3><div>${legend} ${runes}</div></div><div class="arMiniCurve">${histogram(ids)}</div></div>
    <div class="sheetbody arLibrary">${list||'<p class="arEmpty">'+(remaining?'牌库已空':'暂未选择卡牌')+'</p>'}</div>`
 }
 // Coordinates use the landscape prototype. All interactive elements stay in
 // DOM space, including the carousel, the side drawer and the drafting reel.
 const pos=(x,y,w,h)=>'left:'+x/19.2+'%;top:'+y/8.86+'%;width:'+w/19.2+'%;height:'+h/8.86+'%';
 const button=(action,cls,title,x,y,w,h,content='')=>b(action,content,cls,'style="'+pos(x,y,w,h)+'" aria-label="'+title+'"');
 const shade='<div class="shade"></div>';
 const reduced=()=>!data.opt.motion||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const stamp=n=>'<b class="arDigits">'+n+'</b>';
 function overlay(key,html){
  endPress();
  panels.push({a:key,scroll:0});layer.innerHTML=shade+html
 }
 function arch(j){
  return '<span class="arGate"><span class="arWindow">'+heroImage(j)+'</span></span>'
 }
 function banner(j){
  const sk=E.skillFor(j);
  return '<div class="arBust" aria-label="'+j+'">'+arch(j)+'<b>'+j+'</b><div class="arPower">'+heroImage(j,'Power')+'<i>'+sk.cost+'</i></div></div>'
 }
 function prizes(){
   return '<p>选定英雄后支付 100 金币。达成 12 胜、累计 3 负或放弃本轮时，按胜场一次结算。平局不计胜负。</p>'+
     '<div class="arPrizesGrid">'+Ladder.prizes.map((v,i)=>'<span>'+i+' 胜 <b>'+v+' 金币</b></span>').join('')+'</div>'+
     '<p>金币不足时，标准或狂野对战每胜一局可得 20 金币。</p>';
 }
 function lobby(){
  main.className='arena arLobby';
  main.innerHTML=[
   '<span class="arWallet" style="'+pos(1433,24,280,95)+'">余额　'+Ladder.current().coins+' 金币</span>',
   '<h2>最高战绩</h2><span class="arMark">地下竞技场</span>',
   button('history','arChest','竞技场战绩',277,385,156,108,stamp(data.stats.best)),
   '<div class="arBest"><small>单轮最高胜场</small>'+stamp(data.stats.best)+'</div>',
   '<div class="arTicket">入场 '+Ladder.fee+' 金币</div>',
   button('history','arStats','查看战绩',1450,468,186,76,'查看战绩'),
   '<div class="arRules"><strong>'+b('arenaPrizes','查看胜场奖励 〉','arPrizes')+'</strong><p>选定英雄时扣费，12 胜或 3 负结算。<br>五胜回本，十二胜得 500 金币。</p></div>',
   button('home','arPrev','返回首页',176,755,201,122),
   button('arEnter','arGo','开始',1412,569,279,265)
  ].join('')
 }
 function render(){
  if(view==='arena'){lobby();return}
  const result=view==='result',done=finished(),w=win(),l=loss();
  if(!done)opponent();
  const message=result?['胜利','败北'][run.results.at(-1)]||'平局':'做好准备';
  main.className=view+' arReady';
  main.innerHTML=[
   '<div class="arLast">'+(done?'本轮结束':message)+'</div>',
   '<div class="arWins">'+stamp(w)+'</div>',
   '<div class="arRank">'+(done?'本轮战绩':'当前战绩')+'<b>'+score()+'</b></div>',
   button('history','arChest','竞技场战绩',850,206,234,171,stamp(w)),
   '<div class="arLoss" aria-label="'+l+' 负">'+[0,1,2].map(i=>'<i class="'+(i<l?'lost':'')+'"></i>').join('')+'</div>',
   '<div class="arPrize">'+(done?'获得 '+(run.payout??0):'当前奖励 '+Ladder.prizes[w])+' 金币</div>',
   banner(run.job),
   button(done?'history':'quit','arRetire',done?'战绩':'放弃',437,773,184,80,done?'战绩':'放弃'),
   button('deck','arGraph','查看套牌',819,550,231,173,histogram(run.deck)),
   button('deck','arShowDeck','查看套牌',854,773,190,80,'查看套牌'),
   button('home','arPrev','返回首页',176,730,211,136),
   button(result?'next':'start','arGo'+(done?' arDone':''),done?'再来一轮':'开始对战',1439,587,254,252,done?'<span>再来<br>一轮</span>':'')
  ].join('')
 }
 function jobList(options){
  main.className='jobs arFelt';
  main.innerHTML='<h3 class="arCaption">选择英雄：</h3><div class="joblist">'+options.map((j,k)=>{
   const i=jobs.indexOf(j);
   return b('arFocus:'+i,arch(j)+'<span class="arCloth" style="--color:'+heroColors[i]+'"><b>'+j+'</b></span><span class="hname">'+heroData[j].name+'</span>','job','aria-label="'+j+' '+heroData[j].name+'" style="--ord:'+k+'"')
  }).join('')+'</div>'+button('arBack','arArrow','返回竞技模式',175,737,199,128)
 }
 function focus(job,index){
  if(view!=='jobs'||!data.offered?.includes(job)||panels.length)return;
  overlay('arFocus:'+index,'<div class="arHeroFocus">'+arch(job)+'<div>'+heroData[job].name+' · '+job+'</div></div>'+button('job:'+index,'arConfirm','选择'+job,832,699,263,144));
 }
 function draft(){
  const n=run.deck.length,runes=run.job==='死亡骑士'?runeLabel(E.runes(run.deck)):'';
  main.className='draft arFelt';
  main.innerHTML='<h3 class="arCaption">为你的套牌选择'+(n?'一张牌':'一个传说团队')+'：</h3>'+
   '<div class="offers">'+run.choices.map(id=>picker(id,'pick:'+id)).join('')+'</div>'+
   button('home','arArrow','保存并返回首页',175,737,199,128)+
   '<div class="arCounter">'+stamp(n+'/30')+'<small>卡牌</small></div>'+
   button('deck','arCheck','查看套牌',865,736,448,120)+
   (runes?'<span class="arRunes">'+runes+'</span>':'')
 }
 // Keep duplicate members in the offered order so every companion is visible.
 function bundle(id){
  const cards=E.bundle(id,run.job).slice(1);
  const list=cards.map(n=>rows([n])).join('');
  layer.innerHTML=shade+'<section class="arTeam panel-bundle" aria-label="传说团队">'+
   b('inspect:'+id,face(C(id)),'arLeader','aria-label="'+C(id).name+'"')+
   '<div class="arKit'+(cards.length>4?' arKitFull':'')+'"><div class="sheetbody arIncludes" style="--count:'+cards.length+'">'+list+'</div></div>'+
   button('takeTeam:'+id,'arConfirm','选择团队，共'+(cards.length+1)+'张',856,610,188,104)+
   '<div class="arZoom"></div></section>'
 }
 function drawer(ids){
  return '<div class="arDrawer" aria-label="你的套牌，共'+ids.length+'张">'+banner(run.job)+
   '<div class="arGraph" aria-label="法力曲线">'+histogram(ids)+'</div>'+
   '<div class="sheetbody arDeck">'+(rows(ids)||'<p>暂未选择卡牌</p>')+'</div><div class="arZoom"></div></div>'
 }
 // The deck scrolls natively. A quick press on a row previews its printed face.
 // Sliding off clears the preview without committing picks or changing the save.
 let peek=null;
 function hidePeek(){
  if(!peek)return;
  peek.el.classList.remove('arViewing');peek.display.replaceChildren();peek=null
 }
 function showPeek(el,ptr){
  if(el===peek?.el)return;
  hidePeek();
  if(!el)return;
  const display=el.closest('.arDrawer,.arTeam').querySelector('.arZoom');
  display.innerHTML=face(C(+el.dataset.card));el.classList.add('arViewing');peek={el,display,ptr}
 }
 const peekTarget=el=>el?.closest('.arTeam .arCard,.arDrawer .arCard');
 shell.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  const el=peekTarget(e.target);if(!el)return;
  e.stopPropagation();S.unlock();endPress();showPeek(el,e.pointerId)
 });
 document.addEventListener('pointermove',e=>{
  if(!e.isPrimary)return;
  if(peek&&peek.ptr===e.pointerId)showPeek(peekTarget(document.elementFromPoint(e.clientX,e.clientY)),e.pointerId)
 });
 ['pointerup','pointercancel','lostpointercapture'].forEach(t=>document.addEventListener(t,e=>{if(peek?.ptr===e.pointerId)hidePeek()}));
 window.addEventListener('blur',hidePeek);
 function draftFlash(index){
  if(index<0||reduced()||view!=='draft')return;
  const fire=document.createElement('aside');
  fire.className='arFlare';fire.inert=true;fire.setAttribute('aria-hidden','true');
  fire.innerHTML=run.choices.map((id,i)=>'<div class="'+(index===i?'arPicked':'arDust')+'">'+face(C(id))+
   '<span></span>'+Array.from({length:17},(_,k)=>'<i style="--x:'+((k*37)%97)+'%;--y:'+((k*71)%96)+'%;--d:'+(k*61%183)+'ms"></i>').join('')+'</div>').join('')+
   '<div class="arTrail" style="--from:'+(30+index*19.6)+'%">'+rows([run.choices[index]])+'</div>';
  shell.append(fire);
  setTimeout(()=>fire.remove(),720);
 }
 // The reel is cosmetic. A pending search leaves the saved stage untouched,
 // and closing it cancels the transition without spending a match.
 function match(onFound){
  const custom=typeof onFound==='function';
  if(custom){if(panels.length||view!=='constructed')return}
  else {
  if(panels.length||!run||run.stage!==view||run.deck.length!==30||run.closed)return;
  if(finished()){run.closed=true;save();page('arena');return}
  }
  const from=run;
  const labels=['低语的上古之神','通灵学园学生','魔幻唤魔师','暴怒猎人','旗鼓相当的对手','圣光流浪者','庆典煞星','锻炉守卫','一只鱼人','精灵法师'];
  const sparks=Array.from({length:28},(_,i)=>'<i style="--side:'+(i%2===0?'33':'67')+'%;--travel:'+((i*37%23)-11)+'cqh;--delay:-'+(i*43)+'ms"></i>').join('');
  const items=Array(4).fill(labels).flat().map(s=>'<span>'+s+'</span>').join('');
  overlay('arSearch','<section class="arReel" role="status" aria-label="搜寻对手">'+
   '<div class="arDrum"><div>'+items+'</div><i></i></div><i class="arPin"></i><i class="arPin right"></i><div class="arSparks">'+sparks+'</div>'+
   '<div class="arWait">等待时间<b>约4秒</b>排队时间<b>0秒</b></div>'+
   '<div class="arTip">' + (custom?'正在寻找同一模式的对手…':'在地下竞技场里，取得12胜或累计3负即结束本轮。') + '</div>'+
   b('close','','arCancel','aria-label="取消匹配"')+'</section>');
  const el=$('.arReel'),valid=()=>el.isConnected&&run===from&&(custom?view==='constructed':run.stage===view)&&panels.at(-1)?.a==='arSearch';
  if(!reduced()){
   for(let i=1;i<=3;i++)setTimeout(()=>{
     if(valid())el.querySelector('.arWait b:last-child').textContent=i+'秒'
   },i*1000);
   setTimeout(()=>{if(valid()){S.fx('pick');el.classList.add('arFound')}},3070)
  }
  setTimeout(()=>{if(valid()){if(custom){close();onFound()}else start()}},reduced()?80:4030)
 }
 shell.addEventListener('click',e=>{
  if(!['arena','port','jobs','draft','result'].includes(view)||Date.now()<ignoreClick||busy)return;
  const el=e.target.closest('button');if(!el)return;
  const [a,n]=el.dataset.a?.split(':')||[];
  if(a==='arEnter'||a==='arBack'||a==='arFocus'){
   e.stopPropagation();S.unlock();S.fx('tap');
   if(a==='arEnter'&&!Ladder.admit())return;
   if(a==='arFocus')focus(jobs[+n],+n);else page(a==='arEnter'?'jobs':'arena')
  }else if((a==='pick'&&run?.deck.length||a==='takeTeam')&&view==='draft'){
   draftFlash(run.choices.indexOf(+n))
  }
 });
 upgrade();enemy=opponent;finish=complete;
 return {mode,name,prizes,rivalName,finished,resume,retire,render,start:match,deckPanel,jobs:jobList,bundle,draft};
})();
