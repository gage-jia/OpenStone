/* The offline deck shelf is a view, not a run. Inspecting a deck, scrolling
   the list and switching formats leave both saved matches untouched. */
globalThis.Constructed=(()=>{
 const columns=3;
 const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 let mode='狂野',row=0;
 const colors={'死亡骑士':'#4bb4ff','恶魔猎手':'#86d13d','德鲁伊':'#eb882c','猎人':'#a3ce55','法师':'#7adde9','圣骑士':'#ffb3e7','牧师':'#e4deff','潜行者':'#f7e352','萨满祭司':'#3099ff','术士':'#be82ed','战士':'#ff8260'};
 // Vertical focus for each of the eleven square class portraits.
 const eyes={'死亡骑士':21,'恶魔猎手':35,'德鲁伊':28,'猎人':28,'法师':30,'圣骑士':23,'牧师':23,'潜行者':40,'萨满祭司':25,'术士':24,'战士':24};
 const label=s=>'aria-label="'+esc(s)+'"';
 const closeButton=()=>b('close',icon('cross',25),'ctClose',label('关闭'));
 const plate=(a,t,cls='')=>b(a,'<span>'+esc(t)+'</span>','ctPlated '+cls);
 function open(format='狂野',idx=0){
   mode=format==='标准'?'标准':'狂野';
   Collection.reset();row=Math.max(0,Math.floor(decks().findIndex(d=>d.idx===idx)/columns));
   page('constructed');
 }
 function slot(d,issue){
   return b('ctDeck:'+d.idx,'<span class="ctRails"><span class="ctPortrait">'+heroImage(d.cl)+
     '<span class="ctShade"></span></span></span><span class="ctEmblem">'+heroImage(d.cl,'Power')+
     '</span><strong>'+esc(d.name)+'</strong>'+(issue?'<em>'+d.total+'/'+DeckBook.limit(d)+'</em>':''),
     'ctSlot',label(d.name+'，'+d.cl+'，'+d.total+'张')+' style="--classColor:'+colors[d.cl]+';--eye:'+eyes[d.cl]+'%" data-deck="'+d.idx+'"');
 }
 function decks(){return (data.userDecks||[]).filter(d=>d.mode===mode)}
 function deck(idx){return decks().find(d=>d.idx===+idx)}
 function render(){
   if(Collection.active())return Collection.render();
   const next=mode==='标准'?'狂野':'标准';
   const list=decks(),rows=[];
   for(let i=0;i<Math.max(9,list.length+1);i+=columns){
     const group=list.slice(i,i+columns);
     const add=i+group.length===list.length?b('ctNew','<span>＋</span> 新套牌','ctSlot ctBlank'):'';
     rows.push('<div class="ctDeckRow">'+group.map(d=>{
       const issue=DeckBook.check(d);
       return slot(d,issue);
     }).join('')+add+'</div>');
   }
   main.innerHTML='<section class="ctBoard '+(mode==='狂野'?'ctWild':'ctStandard')+'" aria-label="'+mode+'对战">'+
     '<h1 class="ctVisuallyHidden">'+mode+'对战</h1><span class="ctTopTrim"></span><span class="ctClockTrim"></span>'+
     b('settings','<span>'+icon('gear',32)+'</span>','lobbyGear ctGear',label('设置'))+
     b('ctMode','<span>切换为'+next+'</span>','ctMode',label('切换为'+next+'对战'))+
     '<div class="ctShelf" role="region" tabindex="0" aria-label="'+mode+'套牌">'+rows.join('')+'</div>'+
     b('home','','ctBack',label('返回主界面'))+b('ctBook','','ctBook',label('我的收藏'))+
     '</section>';
   const shelf=main.querySelector('.ctShelf');
   const rowHeight=()=>shelf.firstElementChild.getBoundingClientRect().height||1;
   shelf.scrollTop=row*rowHeight();
   shelf.onscroll=()=>{if(shelf.isConnected)row=shelf.scrollTop/rowHeight()};
 }
 function action(cmd,val){
   if(Collection.active())return Collection.action(cmd,val);
   const top=panels.at(-1);
   if(!top){
     if(cmd==='ctMode'){mode=mode==='狂野'?'标准':'狂野';row=0;return render()}
     if(cmd==='ctBook'||cmd==='ctNew')return Collection.open(mode,cmd==='ctNew'?'new':'');
     if(cmd==='ctDeck'&&deck(val)){
       if(DeckBook.check(deck(val)))return Collection.open(mode,'',+val);
       return panel('ctDeck:'+val);
     }
   }
   if(top?.a!=='ctDeck:'+val)return;
   if(cmd==='ctRank'||cmd==='ctChest')return panel(cmd+':'+val);
   if(cmd!=='ctStart')return;
   const format=mode;
   panels=[];modal();
   Season.start(()=>globalThis.startConstructed(format,+val));
 }
 function guide(r,s){
   const peak=Ladder.title(r.best),prior=s.last?.[mode];
   const rewards=Ladder.tiers.map((t,i)=>'<li><b>'+t+'</b><span>'+(i===5?350:Ladder.gifts[i*2]+' / '+Ladder.gifts[i*2+1])+'</span></li>').join('');
   return '<section class="rankGuide" role="dialog" aria-label="段位与奖励">'+closeButton()+
     '<h2>'+mode+'赛季 · '+(s.month%12+1)+' 月</h2><div class="sheetbody">'+
     '<p>本月最高 <b>'+peak+'</b>　预计奖励 <b>'+Ladder.gift(r)+' 金币</b></p>'+
     (prior?'<p>上次结算　'+prior.peak+'　+'+prior.coins+' 金币</p>':'')+
     '<h3>晋级规则</h3><p>标准、狂野独立计算。每段从 10 级升到 1 级，每 3 星晋一级。青铜不掉星，白银起败一局掉一星，各段 10 级与 5 级不会降级。平局保留连胜。</p>'+
     '<p>胜利获得 20 金币和 1 星，乘以当前加成。每到新的保底级，加成减一倍，最低为 ×1。三连胜起得星翻倍，钻石 5 起取消连胜加成。</p>'+
     '<p>钻石 1 晋级后进入本机传说榜，初始第 500 名。赢一局前进约 9%，输一局后退约 4%，每过一天后退 3 名。赛季内不会跌出传说。</p>'+
     '<h3>月初奖励 · 金币</h3><p>每月 1 日，两种模式各按上月最高段位自动结算，重回青铜 10。未参赛的模式无奖励。下表每段分别列出 10–6 级 / 5–1 级的奖励。</p>'+
     '<ul>'+rewards+'</ul><p>上月参赛后，新赛季首胜起有 ×2 至 ×10 加成。传说前 100 名额外提升至 ×11。</p></div></section>';
 }
 function dialog(obj){
   const [kind,idx]=obj.a.split(':'),d=deck(idx);
   if(!d)return close();
   const s=Ladder.current(),r=s[mode],legend=r.position>0,stars=r.points%3;
   if(kind==='ctChest'){
     layer.innerHTML='<div class="shade ctDim"></div><section class="rankPayout" role="dialog" aria-modal="true" aria-label="下月初奖励">'+
       closeButton()+'<span>下月初</span><b>'+Ladder.gift(r)+' 金币</b></section>';
     return
   }
   const rank=Ladder.title(r.points),tier=Math.floor(r.points/30),bonus=Ladder.multiplier(r);
   const wins=(data.constructedHistory||[]).filter(e=>e.mode===mode&&e.idx===d.idx&&e.winner===0).length;
   const starsBar=legend?'传说':[0,1,2].map(i=>'<i class="'+(stars>i?'lit':'')+'">★</i>').join('');
   const board='<section class="ctReady '+(mode==='狂野'?'wild':'standard')+'" role="dialog" aria-modal="true" aria-label="准备对战">'+
     b('ctRank:'+idx,'<span class="rankPanel"><span class="rankName">'+(legend?'本机排名':Ladder.tiers[tier])+'</span>'+
       '<span class="rankStars">'+starsBar+'</span><span class="rankArt tier'+tier+'"></span>'+
       '<span class="rankNumber'+(legend?' legend':'')+'">'+(legend?'#'+r.position:10-Math.floor(r.points/3)%10)+'</span>'+
       '<span class="rankBonus">'+(legend?'传说':'×'+bonus)+'</span></span>','rankButton',label(rank+(legend?' 第 '+r.position+' 名':' · '+stars+' 星 · '+bonus+' 倍加成')+' · 段位与奖励'))+
     b('ctChest:'+idx,'','rankChest',label('下月初奖励'))+
     '<div class="ctReadyWindow">'+heroImage(d.cl)+'</div><span class="rankClass">'+heroImage(d.cl,'Power')+'</span>'+
     '<h2>'+esc(d.name)+'</h2><p>近期获胜　'+wins+' 场</p>'+
     b('ctStart:'+idx,'<span class="ctVisuallyHidden">开始</span>','ctGo',label('开始'))+'</section>';
   layer.innerHTML='<div class="shade ctDim"></div>'+(kind==='ctRank'?guide(r,s):board);
 }

 // A saved deck can be renamed or deleted. Prefer the name and job recorded
 // with the game and resolve the opponent from the fixed offline pool.
 function history(obj){
   const arena=data.history||[],traditional=data.constructedHistory||[];
   obj.recordMode??=view==='arena'||view==='port'||view==='result'||isMatch()&&!run.constructed||!traditional.length&&arena.length?'竞技场':'传统对战';
   const mode=obj.recordMode,isArena=mode==='竞技场';
   const list=isArena?arena:traditional.filter(r=>mode==='传统对战'||r.mode===mode);
   const winCount=list.filter(r=>r.winner===0).length,lossCount=list.filter(r=>r.winner===1).length;
   const stat=(n,s)=>'<div><b>'+esc(n)+'</b><span>'+s+'</span></div>';
   const summary=isArena?stat(data.stats.runs||0,'累计轮次')+stat(data.stats.w||0,'累计胜场')+stat(data.stats.best||0,'单轮最高'):
     stat(list.length,'近期对战')+stat(winCount,'胜利')+stat(lossCount,'败北')+stat(list.length?Math.round(winCount/list.length*100)+'%':'—','胜率');
   const tabs=['传统对战','标准','狂野','竞技场'].map(t=>b('record:'+t,t,'ctLogTab',
     'aria-pressed="'+(mode===t)+'"')).join('');
   const emblem=job=>heroData[job]?heroImage(job):'<span class="art ctUnknown">'+icon('cups',20)+'</span>';
   const who=(job,name)=>'<span class="ctLogName">'+emblem(job)+'<span>'+esc(name||job||'未命名')+'</span></span>';
   const rows=list.map(entry=>{
     if(isArena){
       const job=entry.job||(entry.id!=null?C(entry.id)?.jobs?.[0]:'');
       return '<div class="ctLogEntry">'+who(job,job)+'<small>'+esc(entry.date)+(entry.coins!=null?'　+'+entry.coins+' 金币':'')+'</small><strong>'+esc(entry.w)+' 胜 · '+esc(entry.l??0)+' 负</strong></div>';
     }
     const decks=globalThis.CONSTRUCTED[entry.mode]?.decks;
     const mine=decks?.[entry.idx],other=decks?.[entry.enemyIdx];
     const verdict=entry.winner===0?'胜利':entry.winner===1?'败北':'平局';
     const at=entry.at?new Date(entry.at).toLocaleDateString('zh-CN'):'';
     return '<div class="ctLogEntry"><div class="ctLogFight">'+who(entry.job||mine?.cl,entry.name||mine?.name)+
       '<i>对阵</i>'+who(other?.cl,other?.name)+'</div><small>'+esc(entry.mode)+' · '+esc(at)+(entry.coins?'　+'+entry.coins+' 金币':'')+'</small>'+
       '<strong class="ctResult'+(entry.winner===0?'Win':entry.winner===1?'Loss':'Draw')+'">'+verdict+'</strong></div>';
   }).join('');
   const empty='<p class="ctLogEmpty">'+(isArena?'完成一轮竞技场后，战绩会显示在这里。':'暂无'+mode+'战绩')+'</p>';
   layer.innerHTML='<div class="shade ctDim"></div><section class="sheet ctSettings ctLog panel-history" role="dialog" aria-modal="true" aria-label="对战战绩">'+
     '<div class="ctSettingsSurface"><h2 class="ctTopLabel">对战战绩</h2>'+
     '<div class="ctLogModes" role="group" aria-label="对战模式">'+tabs+'</div>'+
     '<div class="ctLogStats">'+summary+'</div><div class="sheetbody" tabindex="0">'+(rows||empty)+'</div></div>'+
     b('dismiss',icon('cross',22),'ctClose',label('关闭'))+plate('close',panels.length>1?'返回':'完成','ctDone')+'</section>';
   layer.querySelector('.sheetbody').scrollTop=obj.scroll;
 }
 function settings(obj){
   if(obj.a==='pause'){
     layer.innerHTML='<div class="shade ctPauseShade"></div>'+
       '<section class="ctGameMenu panel-pause" role="dialog" aria-modal="true" aria-label="游戏菜单">'+
       '<h2 class="ctVisuallyHidden">游戏菜单</h2>'+
       b('surrender','<span class="ctVisuallyHidden">认输</span>','ctConcede',label('认输'))+
       b('settings','<span class="ctVisuallyHidden">选项</span>','ctGameOptions',label('选项'))+'</section>';
     return;
   }
   const toggle=(k,t)=>b('toggle:'+k,'<span class="switch '+(data.opt[k]?'on':'')+'"></span>'+t,
     'setting ctCheck','role="switch" aria-checked="'+!!data.opt[k]+'"');
   const controls=toggle('music','背景音乐')+toggle('fx','游戏音效')+(touchBridge?toggle('haptics','触感反馈'):'');
   layer.innerHTML='<div class="shade ctDim"></div><section class="sheet ctSettings panel-settings" role="dialog" aria-modal="true" aria-label="选项">'+
     '<div class="ctSettingsSurface"><h2 class="ctTopLabel">选项</h2><div class="sheetbody">'+
     '<h3 class="ctItemTitle">'+(touchBridge?'声音与触感':'声音')+'</h3><div class="ctSound">'+controls+'</div>'+
     plate('history','对战战绩','ctScores')+'</div><span class="ctVersion">OpenStone 2.2（构建 23）</span></div>'+
     b('dismiss',icon('cross',22),'ctClose',label('关闭'))+plate('close','完成','ctDone')+'</section>';
   layer.querySelector('.sheetbody').scrollTop=obj.scroll;
 }
 return {open,render,action,dialog,settings,history};
})();
