/* Offline 37.2.2 reference. Each reader uses the same panel stack as the game. */
const {ruleAction,ruleLinks}=(()=>{
 const {groups,entries,roles,bycode}=[/*HANDBOOK*/][0];
 const esc=t=>String(t??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 const norm=t=>String(t||'').toLowerCase().replace(/[\s·•：:_-]+/g,'');
 const all=entries.map((_,i)=>i);
 let related;
 // Defer building the reverse index and search strings until first open.
 function prepare(){
   if(related)return;
   related=entries.map(()=>[]);
   for(const c of E.library){
     const tags=bycode[c.code];if(!tags)continue;
     const key=norm(c.name)+' '+norm(c.code);
     tags.forEach((list,role)=>{for(const i of list)related[i].push({c,key,role})});
   }
   entries.forEach((e,i)=>{
     e.term=norm(e.n);e.section=norm(groups[e.g]);
     e.key=norm(e.info.match(/数据标识　([^\n]+)/)?.[1]);
     e.body=norm(e.s.map(x=>x[1]).join(' '));
     related[i].sort((a,b)=>a.role-b.role||a.c.cost-b.c.cost||a.c.id-b.c.id);
   });
 }
 function ruleLinks(c){
   const tags=bycode[c?.code];
   let ids=tags?.flat()||[];
   if(!tags){
     const label=labelType(c);
     ids=entries.flatMap((e,i)=>((e.g===0&&c.text?.includes(e.n))||c.tribes?.includes(e.n)||e.n===label)?[i]:[]);
   }
   const detail=ids.filter(i=>entries[i].g===6);
   ids=[...new Set([...detail,...ids])];
   const chip=i=>b('rules:'+i,esc(entries[i].n),'hbLink'+(entries[i].g>=7?' hbFaint':''));
   return '<div class="hbLinks">'+ids.map(chip).join('')+b('rules',icon('book',15)+'特性大全','hbAll')+'</div>';
 }
 const searchMark='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15L21 21"/></svg>';
 function rank(i,q){
   if(!q)return 0;
   const e=entries[i];
   if(e.term===q||e.key===q)return 0;
   if(e.term.startsWith(q))return 1;
   if(e.term.includes(q)||e.key.includes(q))return 2;
   for(const item of related[i])if(item.key.includes(q))return e.g===6?3:4+item.role;
   if(e.section.includes(q))return 11;
   if(e.body.includes(q))return 12;
   return 100;
 }
 function results(st){
   const q=norm(st.query);
   return all.filter(i=>st.group<0||st.group===entries[i].g).map(i=>[i,rank(i,q)])
     .filter(v=>v[1]<100).sort((a,b)=>a[1]-b[1]||a[0]-b[0]).map(v=>v[0]);
 }
 function content(e){
   let html=e.s.map(([name,text],i)=>{
     const parts=text.split(/\n+/).map(t=>{
       const m=t.match(/^([^｜]{1,8})｜(.+)$/);
       return m?'<p class="hbNote"><b>'+esc(m[1])+'</b>'+esc(m[2])+'</p>':'<p>'+esc(t)+'</p>';
     }).join('');
     return '<section class="hbSection"><h4>'+esc(name)+'</h4>'+parts+'</section>';
   }).join('');
   if(e.r.length)html+='<section class="hbSection"><h4>相关词条</h4><div class="hbLinks">'+e.r.map(i=>b('rules:'+i,esc(entries[i].n),'hbLink')).join('')+'</div></section>';
   return html+'<details class="hbInfo"><summary>统计范围 · 37.2.2</summary><p>'+esc(e.info).replace(/\n/g,'<br>')+'</p></details>';
 }
 function cardsOf(st){
   const items=related[st.idx],term=norm(st.query),order=term?items.filter(z=>z.key.includes(term)).concat(items.filter(z=>!z.key.includes(term))):items;
   let prev=-1,html='';
   for(const {c,role} of order.slice(0,st.limit)){
     if(prev!==role){html+='<div class="hbCardType">'+roles[role]+'</div>';prev=role}
     html+=b('inspect:'+c.id,'<img alt="" loading="lazy" src="Cards/A'+esc(c.code)+'.webp"><span>'+esc(c.name)+'</span><small>'+esc(c.jobs[0]||'中立')+' · '+c.cost+'费</small>'+icon('arrow',15),'hbCard');
   }
   if(items.length>st.limit)html+=b('hbMore','加载更多 · 还有 '+(items.length-st.limit)+' 张','hbMore');
   return html;
 }
 function showEntry(st,scroll=0){
   const heading=$('.hbBookTitle'),body=$('.hbBook .sheetbody');
   const e=entries[st.idx];
   if(!e){
     heading.innerHTML='';body.innerHTML='<div class="hbEmpty">'+icon('book',34)+'<b>没有找到匹配的特性</b>'+b('hbReset','查看全部词条','hbLink')+'</div>';return;
   }
   heading.innerHTML='<h3>'+esc(e.n)+'</h3>'+b('hbCards',(st.cards?icon('scroll',15)+'特性详情':icon('deck',15)+'关联卡牌 '+related[st.idx].length),'hbToggle','aria-pressed="'+st.cards+'"');
   body.innerHTML=st.cards?cardsOf(st):content(e);
   body.scrollTop=scroll;
 }
 function setList(st,restore=false){
   const list=$('.hbResults'),items=results(st),old=st.idx;
   if(!items.includes(st.idx))st.idx=items[0]??-1;
   if(!restore){st.cards=false;st.limit=40}
   $('.hbN').textContent=items.length+' 项';
   $('.hbClear').hidden=!st.query;
   list.innerHTML=items.map(i=>b('hbPick:'+i,'<span>'+esc(entries[i].n)+'</span><small>'+related[i].length+'</small>','hbRow','aria-pressed="'+(i===st.idx)+'"')).join('');
   const active=list.querySelector('[aria-pressed=true]');
   if(restore&&st.left!=null)list.scrollTop=st.left;
   else if(active&&old===st.idx&&restore)list.scrollTop=Math.max(0,active.offsetTop-list.clientHeight/2+active.offsetHeight/2);
   else list.scrollTop=0;
   st.left=list.scrollTop;
   list.onscroll=()=>{if(list.isConnected)st.left=list.scrollTop};
 }
 function search(st){
   st.idx=-1;
   setList(st);showEntry(st);
 }
 function drawReader(obj){
   prepare();clearTimeout(aiTimer);
   if(window.scrollX||window.scrollY)window.scrollTo(0,0);
   const idx=Number(obj.a.split(':')[1]);
   const st=obj.hb||(obj.hb={idx:entries[idx]?idx:0,group:-1,query:'',cards:false,limit:40});
   const from=panels.at(-2)?.a?.split(':')[0],back=({inspect:'返回卡牌',book:'返回图鉴',rules:'上一词条'})[from]||'返回';
   const backBtn=from?b('close',icon('back',19)+back,'hbBack'): '<span></span>';
   layer.innerHTML='<div class="shade"></div><div class="sheet hbSheet panel-rules" role="dialog" aria-label="特性大全">'+
     '<header>'+backBtn+'<h2>'+icon('book',20)+'特性大全</h2>'+ib('dismiss','cross','关闭')+'</header>'+
     '<div class="hbSplit"><aside class="hbSide">'+
     '<div class="hbSearch">'+searchMark+'<input type="search" placeholder="搜特性、卡名或 ID" aria-label="搜索特性、卡名或 ID" enterkeyhint="search" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off" maxlength="48">'+
     b('hbClear',icon('cross',18),'hbClear','aria-label="清空搜索" hidden')+'</div>'+
     '<div class="hbFilter"><select aria-label="特性分类">'+['全部分类',...groups].map((g,i)=>'<option value="'+(i-1)+'">'+g+'</option>').join('')+'</select><span class="hbN" aria-live="polite"></span></div>'+
     '<div class="hbResults" aria-label="词条列表"></div></aside>'+
     '<article class="hbBook"><div class="hbBookTitle"></div><div class="sheetbody"></div></article></div></div>';
   const field=$('.hbSearch input'),select=$('.hbFilter select');
   field.value=st.query;select.value=String(st.group);
   field.oninput=()=>{st.query=field.value;search(st)};
   field.onblur=()=>{if(window.scrollX||window.scrollY)window.scrollTo(0,0)};
   field.onkeydown=e=>{
     if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();e.stopPropagation();field.blur()}
   };
   select.onchange=()=>{st.group=+select.value;search(st)};
   setList(st,true);showEntry(st,obj.scroll||0);
 }
 const baseModal=modal;
 modal=function(){
   const obj=panels.at(-1);
   if(obj?.a?.split(':')[0]==='rules')return drawReader(obj);
   return baseModal();
 };
 function ruleAction(a){
   if(typeof a!=='string')return false;
   const [cmd,v]=a.split(':');
   if(cmd==='rules'){panel(a);return true}
   if(!cmd.startsWith('hb'))return false;
   const st=panels.at(-1)?.hb;if(!st)return false;
   const body=$('.hbBook .sheetbody');
   if(cmd==='hbPick'&&entries[+v]){
     const old=$('.hbRow[aria-pressed=true]');if(old)old.setAttribute('aria-pressed','false');
     st.idx=+v;st.cards=false;st.limit=40;
     $('.hbRow[data-a="hbPick:'+st.idx+'"]')?.setAttribute('aria-pressed','true');
     showEntry(st);
   }else if(cmd==='hbCards'){
     if(!st.cards)st.readAt=body.scrollTop;
     st.cards=!st.cards;showEntry(st,st.cards?0:st.readAt||0);
   }else if(cmd==='hbMore'){
     const scroll=body.scrollTop;st.limit+=40;showEntry(st,scroll);
   }else if(cmd==='hbClear'||cmd==='hbReset'){
     st.query='';$('.hbSearch input').value='';
     if(cmd==='hbReset'){st.group=-1;$('.hbFilter select').value='-1'}
     search(st);
   }else return false;
   return true;
 }
 return {ruleLinks,ruleAction};
})();
