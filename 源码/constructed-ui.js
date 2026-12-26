/* The offline deck shelf is a view, not a run. Inspecting a deck, scrolling
   the list and switching formats leave both saved matches untouched. */
globalThis.Constructed=(()=>{
 const columns=3;
 const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 const catalog=()=>globalThis.CONSTRUCTED[mode];
 const band='ETC_080';
 let mode='狂野',row=0;
 const pending=()=>{
   const r=data.constructedRun;
   return r?.constructed&&r.s?r.constructed:null;
 };
 const colors={'死亡骑士':'#4bb4ff','恶魔猎手':'#86d13d','德鲁伊':'#eb882c','猎人':'#a3ce55','法师':'#7adde9','圣骑士':'#ffb3e7','牧师':'#e4deff','潜行者':'#f7e352','萨满祭司':'#3099ff','术士':'#be82ed','战士':'#ff8260'};
 // Vertical focus for each of the eleven square class portraits.
 const eyes={'死亡骑士':21,'恶魔猎手':35,'德鲁伊':28,'猎人':28,'法师':30,'圣骑士':23,'牧师':23,'潜行者':40,'萨满祭司':25,'术士':24,'战士':24};
 const label=s=>'aria-label="'+esc(s)+'"';
 const closeButton=()=>b('close',icon('cross',25),'ctClose',label('关闭'));
 const plate=(a,t,cls='')=>b(a,'<span>'+esc(t)+'</span>','ctPlated '+cls);
 const savedName=r=>globalThis.CONSTRUCTED[r.mode]?.decks[r.idx]?.name||'上次对战';
 function open(format='狂野',idx=0){
   mode=format==='标准'?'标准':'狂野';
   row=Math.floor(idx/columns);
   page('constructed');
 }
 function slot(d){
   return b('ctDeck:'+d.idx,'<span class="ctRails"><span class="ctPortrait">'+heroImage(d.cl)+
     '<span class="ctShade"></span></span></span><span class="ctEmblem">'+heroImage(d.cl,'Power')+
     '</span><strong>'+esc(d.name)+'</strong>',
     'ctSlot',label(d.name+'，'+d.cl+'，'+d.total+'张')+' style="--classColor:'+colors[d.cl]+';--eye:'+eyes[d.cl]+'%" data-deck="'+d.idx+'"');
 }
 function render(){
   const next=mode==='标准'?'狂野':'标准',r=pending();
   const resume=data.constructedRun?.s?.phase==='over'?'查看战果':'继续对战';
   const decks=catalog().decks,rows=[];
   for(let i=0;i<decks.length;i+=columns){
     const group=decks.slice(i,i+columns);
     rows.push('<div class="ctDeckRow" role="group" '+label(group[0].cl)+'>'+group.map(slot).join('')+'</div>');
   }
   // The lower collection plate and question mark are part of the supplied
   // wood background. They have no click targets or help popovers.
   main.innerHTML='<section class="ctBoard '+(mode==='狂野'?'ctWild':'ctStandard')+'" aria-label="'+mode+'对战">'+
     '<h1 class="ctVisuallyHidden">'+mode+'对战</h1><span class="ctTopTrim"></span><span class="ctClockTrim"></span>'+
     b('settings','<span>'+icon('gear',32)+'</span>','lobbyGear ctGear',label('设置'))+
     b('ctMode','<span>切换为'+next+'</span>','ctMode',label('切换为'+next+'对战'))+
     '<div class="ctShelf" role="region" tabindex="0" aria-label="'+mode+'套牌">'+rows.join('')+'</div>'+
     b('home','','ctBack',label('返回主界面'))+
     (r?b('ctResume','<b>'+resume+'</b> '+r.mode+' · '+esc(savedName(r)),'ctResume',label(resume+' '+r.mode+' '+savedName(r))):'')+
     '</section>';
   const shelf=main.querySelector('.ctShelf');
   const rowHeight=()=>shelf.firstElementChild.getBoundingClientRect().height;
   shelf.scrollTop=row*rowHeight();
   shelf.onscroll=()=>{if(shelf.isConnected)row=shelf.scrollTop/rowHeight()};
 }
 function action(cmd,val){
   if(cmd==='ctResume'&&pending()&&!panels.length)return globalThis.startConstructed();
   const top=panels.at(-1);
   if(!top){
     switch(cmd){
       case 'ctMode':{
         const shelf=main.querySelector('.ctShelf');
         row=shelf.scrollTop/shelf.firstElementChild.getBoundingClientRect().height;
         mode=mode==='狂野'?'标准':'狂野';render();return;
       }
       case 'ctDeck':if(catalog().decks[+val])panel('ctDeck:'+val);return;
     }
   }
   if(cmd==='ctPeek'&&(top?.a.startsWith('ctDeck:')||top?.a.startsWith('ctRelated:')))return preview(top,val);
   if(cmd==='ctRelated'&&top?.a.startsWith('ctDeck:')&&top.selected===val)return panel('ctRelated:'+val);
   if(cmd==='ctStart'&&top?.a==='ctDeck:'+val){
     if(pending())return panel('ctReplace:'+val);
     return globalThis.startConstructed(mode,+val);
   }
   if(cmd==='ctConfirm'&&top?.a==='ctReplace:'+val)return globalThis.startConstructed(mode,+val);
 }
 // Resolve the modules only on the actual deck. The related printings
 // and the original card book still show their own unmodified faces.
 function deckMech(d,id){
   if(!d||id!=='TOY_330')return;
   return E.constructedMech(d.side.filter(row=>row[2]===id).map(row=>row[0]));
 }
 function cardRow(item,origin,variant='',d){
   const [id,n]=item,c=catalog().cards[id];
   const cost=deckMech(d,id)?.cost??c.cost;
   return b('ctPeek:'+id,'<i>'+esc(cost)+'</i><span>'+esc(c.n)+(variant?'<small>'+esc(variant)+'</small>':'')+'</span>'+
     (n>1?'<strong>×'+n+'</strong>':c.rare==='传说'?'<strong class="ctStar">★</strong>':''),
     'ctLine',label(c.n+variant+'，'+cost+'费，'+origin)+' data-card="'+id+'"');
 }
 function sideSections(d){
   const cards=catalog().cards;
   // A single deck can contain several unrelated sideboards. Always group
   // by the host ID. A card in the main deck may also be in the band.
   return [...new Set(d.side.map(x=>x[2]))].map(h=>{
     const entries=d.side.filter(x=>x[2]===h);
     const name=h===band?'酋长乐队 · 战吼三选一':cards[h].n;
     return '<section class="ctGroup" data-host="'+h+'"><h4>'+esc(name)+'</h4>'+
       entries.map(item=>cardRow(item,name)).join('')+'</section>';
   }).join('');
 }
 function preview(obj,id){
   const c=catalog().cards[id];if(!c)return;
   obj.selected=id;
   const box=layer.querySelector('.ctRead');
   const mech=obj.a.startsWith('ctDeck:')&&deckMech(catalog().decks[+obj.a.split(':')[1]],id);
   box.innerHTML=mech?face(mech):c.path?'<img alt="'+esc(c.n)+'" aria-description="'+esc(c.rules)+'" draggable="false" src="'+esc(c.path)+'">':
     '<div class="ctPrintNote"><strong>'+esc(c.n)+'</strong><p>'+esc(c.note||c.display||c.rules)+'</p></div>';
   if(obj.a.startsWith('ctDeck:')&&c.rels?.length){
     box.insertAdjacentHTML('beforeend',b('ctRelated:'+id,'衍生与关联 · '+c.rels.length+icon('arrow',16),'ctMore'));
   }
   for(const item of layer.querySelectorAll('.ctLine'))item.setAttribute('aria-pressed',String(item.dataset.card===id));
 }
 function deckPanel(d){
   const heading='<div class="ctHeading"><h2 id="ctDeckName">'+esc(d.name)+'</h2>'+
     '<p>'+mode+'对战　·　'+d.cl+'　·　主牌 '+d.total+' 张</p></div>';
   const details=d.side.length?sideSections(d):'<section class="ctGroup"><h4>套牌特色</h4>'+
     d.covers.map(id=>cardRow([id,1],'套牌特色')).join('')+'</section>';
   return '<section class="ctDialog panel-ctDeck" role="dialog" aria-modal="true" aria-labelledby="ctDeckName">'+
     '<div class="ctRead"></div><div class="ctDeckInfo">'+heading+'<div class="ctGroups">'+details+'</div>'+
     plate('ctStart:'+d.idx,'开始对战','ctStart')+'</div>'+
     '<div class="ctDeckList"><h3>主牌清单</h3><div class="sheetbody">'+d.main.map(r=>cardRow(r,'主牌','',d)).join('')+'</div></div>'+
     closeButton()+'</section>';
 }
 function dialog(obj){
   const [kind,idx]=obj.a.split(':'),d=catalog().decks[+idx];
   let html;
   if(kind==='ctDeck')html=deckPanel(d);
   else if(kind==='ctRelated'){
     const cards=catalog().cards,parent=cards[idx];
     const linked=parent.rels.map(id=>{
       const same=parent.rels.filter(j=>cards[id].n===cards[j].n);
       const suffix=same.length>1?' · '+(same.indexOf(id)+1)+'/'+same.length:'';
       return cardRow([id,1],'衍生与关联',suffix);
     });
     html='<section class="ctDialog ctRelated" role="dialog" aria-modal="true" aria-label="衍生与关联">'+
       '<div class="ctRead"></div><div class="ctDeckList"><h3>'+esc(parent.n)+' · 衍生与关联</h3>'+
       '<div class="sheetbody">'+linked.join('')+'</div>'+
       plate('close','返回套牌')+'</div>'+closeButton()+'</section>';
   }
   else{
     const head='开始新的传统对战？';
     const body='<p>开始「'+esc(d.name)+'」将替换「'+esc(savedName(pending()))+'」的'+
       (data.constructedRun?.s?.phase==='over'?'待确认战果':'对战进度')+'。竞技场进度会保留。</p>';
     const actions=plate('close','取消')+plate('ctConfirm:'+idx,'开始新局');
     html='<section class="ctDialog ctSmall" role="dialog" aria-modal="true" aria-label="'+head+'"><h2>'+head+'</h2>'+
       '<div class="sheetbody">'+body+'</div><div class="ctActions">'+actions+'</div></section>';
   }
   layer.innerHTML='<div class="shade ctDim"></div>'+html;
   layer.querySelector('.sheetbody').scrollTop=obj.scroll;
   if(kind==='ctRelated')preview(obj,obj.selected||catalog().cards[idx].rels[0]);
   if(kind==='ctDeck'){
     preview(obj,obj.selected||(d.band?.length?band:d.covers?.[0])||d.main[0][0]);
     const group=layer.querySelector('.ctGroups');
     group.scrollTop=obj.sideScroll||0;
     group.onscroll=()=>{obj.sideScroll=group.scrollTop};
   }
 }
 function history(){
   const list=data.constructedHistory||[];
   if(!list.length)return '';
   const rows=list.map(entry=>{
     const decks=globalThis.CONSTRUCTED[entry.mode]?.decks;
     const mine=decks?.[entry.idx],other=decks?.[entry.enemyIdx];
     if(!mine||!other)return '';
     const verdict=entry.winner===0?'胜利':entry.winner===1?'败北':'平局';
     return '<div class="listrow">'+heroImage(mine.cl)+'<div>'+esc(mine.name)+' 对阵 '+esc(other.name)+
       '<small>'+entry.mode+' · '+new Date(entry.at).toLocaleDateString('zh-CN')+'</small></div><b>'+verdict+'</b></div>';
   }).join('');
   return '<details class="ctHistory" open><summary>传统对战 · 最近 '+list.length+' 局</summary>'+rows+'</details>';
 }
 function settings(obj){
   if(obj.a==='pause'){
     layer.innerHTML='<div class="shade ctPauseShade"></div>'+
       '<section class="ctGameMenu panel-pause" role="dialog" aria-modal="true" aria-label="游戏菜单">'+
       '<h2 class="ctVisuallyHidden">游戏菜单</h2>'+
       b('surrender','<span class="ctVisuallyHidden">认输</span>','ctConcede',label('认输'))+
       b('home','<span>保存并退出</span>','ctSaveExit',label('保存并退出'))+'</section>';
     return;
   }
   const heading=t=>'<h3 class="ctItemTitle">'+t+'</h3>';
   const toggle=(k,t)=>b('toggle:'+k,'<span class="switch '+(data.opt[k]?'on':'')+'"></span>'+t,
     'setting ctCheck','role="switch" aria-checked="'+!!data.opt[k]+'"');
   const title='选项';
   const controls=heading(touchBridge?'声音与触感':'声音')+toggle('music','背景音乐')+toggle('fx','游戏音效')+
     (touchBridge?toggle('haptics','触感反馈'):'')+heading('电脑对手')+
     plate('memory','对手学习打法 · '+(data.opt.learn?'已开启':'已关闭'));
   const extra=heading('游戏资料')+plate('history','对战战绩')+plate('book','卡牌图鉴')+
     (run&&!run.constructed&&!run.closed&&!run.archived?heading('竞技模式')+plate('quit','放弃本轮竞技场','ctAlert'):'');
   layer.innerHTML='<div class="shade ctDim"></div><section class="sheet ctSettings panel-'+obj.a+
     '" role="dialog" aria-modal="true" aria-label="'+title+'"><div class="ctSettingsSurface">'+
     '<h2 class="ctTopLabel">'+title+'</h2><div class="sheetbody"><div>'+controls+'</div><div>'+extra+'</div></div>'+
     '<span class="ctVersion">OpenStone 2.0（构建 20）</span></div>'+
     b('dismiss',icon('cross',22),'ctClose',label('关闭'))+plate('close','完成','ctDone')+'</section>';
   layer.querySelector('.sheetbody').scrollTop=obj.scroll;
 }
 return {open,render,action,dialog,settings,history};
})();
