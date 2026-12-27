// The book mounts only eight framed prints. Flipping a leaf or browsing a
// different format cannot modify the saved match or the arena draft.
globalThis.Collection=(()=>{
 const B=DeckBook,get=E.byCode;
 const order=['死亡骑士','恶魔猎手','德鲁伊','猎人','法师','圣骑士','牧师','潜行者','萨满祭司','术士','战士'];
 const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const btn=(action,content,cls='',title='')=>b('ct'+action,content,cls,title?'aria-label="'+esc(title)+'"':'');
 const plate=(a,t,cls='')=>btn(a,'<span>'+esc(t)+'</span>','ctPlated '+cls);
 // A drawn arrow avoids the platform emoji variant of a return character.
 const returnButton=()=>btn('Back',
   '<span><svg viewBox="0 0 90 48" aria-hidden="true" focusable="false">'+
   '<path d="M4 30 27 3l-1 12C55 9 76 18 86 42 69 25 50 25 29 31l7 14Z" fill="#422b16" stroke="#573819" stroke-linejoin="round" stroke-width="1.5"/>'+
   '<path d="M7 29 25 8l-2 10q33-9 52 10-22-13-49 0l-2-5Z" fill="#76542b" opacity=".65"/>'+
   '</svg></span>', 'ctPlated cbReturn','返回套牌列表');
 const decks=()=>data.userDecks||[];
 let state=null;
 const active=()=>!!state,reset=()=>{state=null};
 const blank=()=>({cost:-1,q:'',series:'',leaf:0});
 function open(mode,pane='',idx=null){
   state={mode,pane,job:order[0],edit:null,host:'',scroll:0,...blank()};
   if(idx!==null)return edit(decks().find(d=>d.idx===idx));
   render();
 }
 function edit(d,host=''){
   Object.assign(state,blank(),{mode:d.mode,pane:'',edit:d,job:host==='JAIL_831'?'全部':d.cl,host,scroll:0});
   render();
 }
 function persist(d,remove=false){
   const before=decks(),next=before.filter(v=>v.idx!==d.idx);
   if(!remove)next.splice(Math.max(0,before.findIndex(v=>v.idx===d.idx)),0,d);
   data.userDecks=next;
   if(!save()){data.userDecks=before;return false}
   return true;
 }
 function create(d){
   d.idx=data.nextUserDeck=Math.max(999,data.nextUserDeck||0,...decks().map(v=>v.idx))+1;
   if(persist(d))edit(d);
 }
 function update(d){if(!persist(d))return false;state.edit=d;return true}
 function back(){
   const s=state;
   if(s.pane){s.pane='';return render()}
   if(s.host)return edit(s.edit);
   if(s.edit){
     const d=s.edit;Object.assign(s,blank(),{job:d.cl,edit:null,scroll:0});return render();
   }
   Constructed.open(s.mode);
 }
 function candidates(){
   const {mode,job,edit:d,cost,q,series,host}=state;
   if(host==='TOY_330')return Array.from({length:8},(_,i)=>get('TOY_330t'+(92+i)));
   const query=q.trim().toLowerCase();
   return B.pool[mode].filter(c=>(job==='全部'||c.jobs.includes(job))&&(!d||B.allowed(c,d,host))&&
     (cost<0||Math.min(7,c.cost)===cost)&&(!series||series===c.printSet)&&
     (!query||[c.name,c.text,c.code,c.printSet,...c.tribes,...(c.traits||[])].join(' ').toLowerCase().includes(query)));
 }
 const portrait=(job,power=false)=>heroImage(job,power?'Power':'Hero');
 function banner(d,act){
   return btn(act,portrait(d.cl)+'<strong>'+esc(d.name)+'</strong>','cbBanner '+(d.mode==='狂野'?'cbVine':''),d.name);
 }
 function newDeck(){
   return '<div class="cbClasses">'+order.map((j,i)=>btn('Create:'+i,portrait(j)+'<strong>'+j+'</strong>','cbHero',j)).join('')+'</div>';
 }
 function pageOfCards(){
   const s=state,d=s.edit,all=candidates(),n=Math.max(1,Math.ceil(all.length/8));
   s.leaf=Math.max(0,Math.min(s.leaf,n-1));
   const rows=s.host?B.selections(d,s.host):d?.main||[];
   const prints=all.slice(s.leaf*8,s.leaf*8+8).map(c=>{
     const count=rows.find(r=>B.key(get(r[0]))===B.key(c))?.[1]||0;
     const max=s.host||c.rarity===3?1:2;
     return btn('Card:'+c.id,face(c)+'<span>'+(d?(count===max?'满编':count+' / '+max):max===1?'★':'×2')+'</span>',
       'cbCard'+(count>=max?' cbFull':''),c.name+'，'+c.cost+'费');
   });
   return '<div class="cbGrid">'+(prints.join('')||'<p>没有符合条件的卡牌</p>')+'</div>'+
     (s.leaf?btn('Leaf:-1','➜','cbArrow cbPrev','上一页'):'')+
     (s.leaf+1<n?btn('Leaf:1','➜','cbArrow cbNext','下一页'):'')+
     '<div class="cbPage">'+(s.leaf+1)+' / '+n+'</div>';
 }
 const orderRows=rows=>rows.slice().sort(([a],[b])=>B.compare(get(a),get(b)));
 function entry([k,n]){
   const c=get(k),name=B.parent[k]?'↳ '+c.name:c.name;
   const kit=k==='TOY_330'&&B.selections(state.edit,k).map(r=>r[0]);
   const shown=kit?.length===2?E.constructedMech(kit)||c:c;
   return btn('Drop:'+c.id,'<i>'+shown.cost+'</i><span>'+esc(name)+'</span><b>'+(n>1?n:c.rarity===3?'★':'')+'</b>',
     'cbRow',c.name+'，移除一张').replace('<button ','<button style="--art:url(Cards/A'+c.code+'.webp)" ');
 }
 function sidebar(){
   const {mode,edit:d,host,pane}=state;
   if(pane==='filter'){
     const sets=[...new Set(B.pool[mode].map(c=>c.printSet).filter(Boolean))];
     return '<header>过滤器</header><div class="cbList">'+
       (!d?['标准','狂野'].map(m=>btn('Format:'+m,(m==='标准'?'◈　':'∞　')+m+'卡牌',m===mode?'cbChosen':'')).join(''):'')+
       '<small>卡牌系列</small>'+['',...sets].map((name,i)=>btn('Series:'+i,esc(name||'全部系列'),state.series===name?'cbChosen':'')).join('')+
       '</div><footer>'+plate('Back','完成')+'</footer>';
   }
   if(!d){
     const list=decks().filter(v=>v.mode===mode);
     return '<header>我的套牌</header><div class="cbList">'+list.map(v=>banner(v,'Edit:'+v.idx)).join('')+
       plate('New','＋ 新套牌')+plate('Import','导入代码')+'</div><footer><b>'+mode+' · '+list.length+'</b>'+returnButton()+'</footer>';
   }
   if(host){
     const picks=B.selections(d,host);
     return '<header>'+esc(host==='TOY_330'?'打造模块':host==='ETC_080'?'乐队成员':'备选牌')+'</header><div class="cbList"><small>'+esc(get(host).name)+'</small>'+
       orderRows(picks).map(entry).join('')+'<p>请选 '+B.boards[host]+' 张不同的牌</p></div><footer><b>'+picks.length+' / '+B.boards[host]+'</b>'+plate('Back','完成')+'</footer>';
   }
   return banner(d,'Manage')+'<div class="cbList">'+
    orderRows(d.main).map(row=>{
     const k=row[0];let line=entry(row);
     if(B.boards[k]){
       const selected=B.selections(d,k);
       line+=btn('Side:'+k,'<b>'+(k==='ETC_080'?'乐队':k==='TOY_330'?'模块':'备选')+' '+selected.length+'/'+B.boards[k]+'</b>'+
         selected.map(r=>'<span>'+esc(get(r[0]).name)+'</span>').join(''),'cbSide');
     }
     return line;
    }).join('')+(d.total?'':'<p>点选卡牌加入套牌<br>长按可查看大图</p>')+'</div>'+
     '<footer><b>'+d.total+' / '+B.limit(d)+'</b>'+plate(B.has(d,'ETC_080')&&B.selections(d,'ETC_080').length<3?'Done':'Back','完成')+'</footer>';
 }
 function popover(){
   const s=state,d=s.edit,p=s.pane;
   if(p==='jobs'){
     const options=['全部',...order,'中立'].filter(j=>!d||j==='全部'||j===d.cl||j==='中立'||B.pool[s.mode].some(c=>c.jobs.includes(j)&&!c.jobs.includes(d.cl)&&B.allowed(c,d,s.host)));
     return '<div class="cbJobs">'+options.map(j=>btn('Job:'+j,order.includes(j)?portrait(j,true):j,j===s.job?'cbSelected':'',j)).join('')+'</div>';
   }
   if(p==='manage'){
     const bars=Array(8).fill(0);for(const [k,n] of d.main)bars[Math.min(7,get(k).cost)]+=n;
     return '<section class="cbManage"><div><div class="cbSkill">'+portrait(d.cl,true)+'<div><b>'+E.skillFor(d.cl).name+'</b><p>'+esc(heroData[d.cl].desc.split('\n')[0])+'</p></div></div>'+
       '<h3>法力值消耗曲线</h3><div class="cbCurve">'+bars.map((n,i)=>'<span><i style="height:'+n/Math.max(...bars,1)*100+'%">'+n+'</i><b>'+(i===7?'7+':i)+'</b></span>').join('')+'</div></div>'+
       '<nav>'+banner(d,'Back')+plate('Convert','转为'+(d.mode==='标准'?'狂野':'标准')+'套牌')+plate('Rename','重命名')+plate('Copy','复制套牌')+plate('Delete','删除','ctAlert')+'</nav></section>';
   }
   const input=(a,title,body,text)=>'<section class="cbPrompt"><h2>'+title+'</h2>'+body+'<div>'+plate('Back','取消')+plate(a,text)+'</div></section>';
   if(p==='import')return input('Paste','导入套牌','<textarea maxlength="12000" aria-label="套牌代码" placeholder="在这里粘贴套牌代码或完整的套牌文本"></textarea>','导入');
   if(p==='copy')return input('Write','复制套牌','<textarea readonly aria-label="套牌代码">'+esc(s.code)+'</textarea>','复制');
   if(p==='rename')return input('Name','重命名','<input maxlength="18" aria-label="套牌名" value="'+esc(d.name)+'">','确定');
   if(p==='delete')return input('Remove','删除套牌','<p>确定删除「'+esc(d.name)+'」吗？</p>','删除');
   if(p==='search')return input('Find','查找卡牌','<input type="search" aria-label="查找卡牌" maxlength="48" placeholder="牌名、描述或特性" value="'+esc(s.q)+'">','查找');
   if(p==='preview')return '<section class="cbZoom">'+face(C(s.card))+plate('Back','返回')+'</section>';
   return '';
 }
 function render(){
   const s=state;
   if(!s||view!=='constructed')return;
   const filters=s.pane==='filter',isNew=s.pane==='new',modal=popover();
   const bar=filters?Array.from({length:8},(_,i)=>btn('Cost:'+i,i===7?'7+':i,'cbGem'+(s.cost===i?' cbSelected':''),i===7?'7费以上':i+'费')).join(''):
     isNew?'<strong>'+s.mode+' · 选择职业</strong>':s.host==='TOY_330'?'<strong>选择两个不同的模块</strong>':
     plate('Jobs',s.job+'　▾')+plate('Filter',s.cost<0?'过滤器':(s.cost===7?'7+':s.cost)+' 费')+
     btn('Search',icon('search',24),'cbSearch','查找卡牌')+
     (s.q||s.series||s.cost>=0?btn('Clear',esc(s.q||s.series||'清除')+' ×','cbClear','清除筛选'):'');
   main.innerHTML='<section class="cbBook" aria-label="我的收藏"><div class="cbSpread"><div class="cbLeft"><header>'+bar+'</header><div class="cbPaper">'+(isNew?newDeck():pageOfCards())+
     '</div></div><aside class="cbRail">'+sidebar()+'</aside></div>'+
     (modal?btn('Back','','cbMask','关闭')+modal:'')+'</section>';
   const list=main.querySelector('.cbList');
   list.scrollTop=filters?s.filterScroll||0:s.scroll;
   list.onscroll=()=>{if(list.isConnected)s[filters?'filterScroll':'scroll']=list.scrollTop};
   const input=main.querySelector('input,textarea');
   if(input){
     input.focus();input.select();
     input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&input.tagName==='INPUT')action(s.pane==='rename'?'ctName':'ctFind')};
   }
 }
 function action(cmd,v){
   const s=state,d=s.edit,value=()=>main.querySelector('input,textarea').value.trim();
   const pane=p=>{s.pane=p;render()};
   switch(cmd.slice(2)){
    case 'Done':{
      const issue=B.check(d);
      if(!issue)return back();
      if(B.has(d,'ETC_080')&&B.selections(d,'ETC_080').length<3)edit(d,'ETC_080');
      return say(issue)
    }
    case 'Back':return back();
    case 'New':return pane('new');
    case 'Create':return create({mode:s.mode,cl:order[+v],name:'自定义'+order[+v],main:[],side:[],total:0});
    case 'Edit':return edit(decks().find(vv=>vv.idx===+v));
    case 'Side':return edit(d,v);
    case 'Leaf':s.leaf+=+v;break;
    case 'Jobs':return pane('jobs');
    case 'Job':s.job=v;s.leaf=0;s.pane='';break;
    case 'Search':return pane('search');
    case 'Find':s.q=value();if(s.q)s.job='全部';s.leaf=0;s.pane='';break;
    case 'Clear':Object.assign(s,blank());break;
    case 'Filter':s.filterScroll=0;return pane('filter');
    case 'Format':s.mode=v;Object.assign(s,blank());s.filterScroll=0;s.scroll=0;break;
    case 'Series':s.series=['',...new Set(B.pool[s.mode].map(c=>c.printSet).filter(Boolean))][+v];s.leaf=0;break;
    case 'Cost':s.cost=s.cost===+v?-1:+v;s.leaf=0;break;
    case 'Card':case 'Drop':{
      s.card=+v;
      if(!d||s.pane==='filter')return pane('preview');
      const k=C(s.card).code,copy={...d},plus=cmd==='ctCard',issue=B.change(copy,k,plus?1:-1,s.host);
      if(issue)return say(issue);
      if(!update(copy))return;
      if(plus&&B.boards[k])return edit(copy,k);
      break;
    }
    case 'Manage':return pane('manage');
    case 'Rename':return pane('rename');
    case 'Name':if(!value())return say('请输入套牌名');if(update({...d,name:value()}))back();return;
    case 'Delete':return pane('delete');
    case 'Remove':if(persist(d,true))open(d.mode);return;
    case 'Convert':{
      const converted=B.convert(d,d.mode==='标准'?'狂野':'标准');
      const issue=B.check(converted,true);if(issue)return say(issue);
      if(update(converted))edit(converted);return;
    }
    case 'Import':return pane('import');
    case 'Paste':try{return create(B.decode(value()))}catch(e){return say(e.message)}
    case 'Copy':try{s.code=B.encode(d)}catch(e){return say(e.message)}
      pane('copy');return copyCode();
    case 'Write':return copyCode();
    default:return;
   }
   render();
 }
 async function copyCode(){
   const area=main.querySelector('textarea');area.select();area.setSelectionRange(0,area.value.length);
   try{
     if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(area.value);
     else if(!document.execCommand('copy'))throw Error();
     say('套牌代码已复制');
   }catch{say('代码已选中，请长按复制')}
 }
 let swipe;
 main.addEventListener('pointerdown',e=>{
   swipe=active()&&e.isPrimary&&e.target.closest('.cbPaper')?{x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId}:null;
 });
 main.addEventListener('pointerup',e=>{
   if(!active()||swipe?.id!==e.pointerId)return;
   const {x,y,t}=swipe;swipe=null;
   if(Math.abs(x-e.clientX)>Math.max(32,Math.abs(y-e.clientY)*1.5)&&performance.now()-t<650&&['','filter'].includes(state.pane)){
     ignoreClick=Date.now()+200;action('ctLeaf',x>e.clientX?1:-1);
   }
 });
 return {active,reset,open,render,action,back};
})();
