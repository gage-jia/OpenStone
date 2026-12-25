// Offline gallery. This script replaces startup only in the no-save build.
// Reference data: card code, all recording folders, union of motion masks.
(()=>{
 const rows=[
  ["BE_013","中立",65],
  ["BE_009","中立",67],
  ["BE_017","中立",65],
  ["BE_784","中立",67],
  ["BE_036","中立",3],
  ["TTN_903","德鲁伊",73],
  ["TTN_075","法师",65],
  ["WW_001","中立",3],
  ["BE_114","萨满祭司",4],
  ["TIME_030","术士",4],
  ["TIME_000","法师",4],
  ["TTN_852","圣骑士",257],
  ["VAC_323","萨满祭司",4],
  ["VAC_517","德鲁伊",2048],
  ["CORE_EX1_145","潜行者",4],
  ["CORE_EX1_169","德鲁伊",4],
  ["CORE_CS2_072","潜行者",4],
  ["BE_223","牧师",4],
  ["BE_720","潜行者",3],
  ["VAC_335","潜行者",4],
  ["CORE_UNG_809","中立",32771],
  ["BE_220","牧师",4],
  ["CORE_REV_990","战士",2048],
  ["TTN_317","萨满祭司",4],
  ["CORE_EX1_238","萨满祭司",4],
  ["VAC_933","恶魔猎手",3],
  ["CORE_ULD_723","中立",8],
  ["WORK_030","萨满祭司",4],
  ["CORE_EX1_129","潜行者",4],
  ["BE_085","术士",4],
  ["BE_724","潜行者",4],
  ["CORE_SCH_713","中立",3],
  ["CORE_AT_064","战士",4],
  ["RLK_061","死亡骑士",8193],
  ["CORE_BT_035","恶魔猎手",4],
  ["VAC_427","死亡骑士",4],
  ["CORE_EX1_606","战士",4],
  ["TTN_951","德鲁伊",128],
  ["VAC_408","猎人",4],
  ["TIME_706","圣骑士",3],
  ["CORE_EX1_160","德鲁伊",4],
  ["CS3_022","中立",3],
  ["TTN_830","萨满祭司",4],
  ["BE_993","中立",16],
  ["TTN_923","潜行者",256],
  ["TIME_003","中立",2],
  ["CORE_GVG_061","圣骑士",44],
  ["WW_436","术士",12],
  ["WW_334","战士",4],
  ["BE_221","牧师",4],
  ["TTN_859","中立",17],
  ["CORE_BT_781","战士",32],
  ["TTN_920","潜行者",1],
  ["WORK_022","战士",4],
  ["WORK_006","潜行者",3],
  ["END_012","圣骑士",34],
  ["WORK_027","中立",3],
  ["VAC_449","萨满祭司",512],
  ["CORE_RLK_121","死亡骑士",32769],
  ["VAC_921","圣骑士",32],
  ["TTN_832","中立",1027],
  ["TIME_609","猎人",3],
  ["TTN_042","中立",128],
  ["VAC_931","恶魔猎手",4],
  ["WW_394","牧师",3],
  ["CORE_BT_801","恶魔猎手",4],
  ["CORE_CS1_112","牧师",4],
  ["WW_368","死亡骑士",4],
  ["WW_325","萨满祭司",4],
  ["WW_352","死亡骑士",4],
  ["WW_337","圣骑士",3],
  ["BE_571","死亡骑士",32772],
  ["BE_146","圣骑士",4],
  ["CORE_EDR_004_2026","中立",3],
  ["CORE_SW_072","中立",4099],
  ["CORE_EX1_259","萨满祭司",4],
  ["BE_227","牧师",32],
  ["BE_012","牧师",3],
  ["WORK_001","圣骑士",4],
  ["WW_375","战士",64],
  ["CORE_CS2_076","潜行者",4],
  ["TIME_875","潜行者",3],
  ["WORK_008","术士",4],
  ["TIME_619","死亡骑士",3],
  ["TIME_019","圣骑士",3],
  ["TIME_442","恶魔猎手",3],
  ["TIME_618","死亡骑士",3],
  ["TTN_478","法师",3],
  ["TTN_850","死亡骑士",3],
  ["VAC_524","法师",3],
  ["CORE_CS2_029","法师",4],
  ["TIME_042","猎人",3],
  ["END_036","中立",3],
  ["VAC_420","牧师",3],
  ["RLK_223","死亡骑士",19],
  ["VAC_464","潜行者",3],
  ["BE_055","战士",3],
  ["BE_725","潜行者",3],
  ["RLK_060","死亡骑士",4],
  ["BE_222","牧师",4],
  ["VAC_923","圣骑士",1537],
  ["CORE_BT_510","恶魔猎手",9],
  ["TIME_700","圣骑士",12],
  ["VAC_423","牧师",3],
  ["WW_401","恶魔猎手",3],
  ["CORE_SCH_605","中立",1025],
  ["TIME_051","中立",3],
  ["WW_024","萨满祭司",11],
  ["WW_429","法师",3],
  ["TTN_831","萨满祭司",4],
  ["TIME_720","中立",3],
  ["TIME_209","萨满祭司",19],
  ["VAC_525","战士",50],
  ["TIME_033","德鲁伊",8],
  ["BE_778","萨满祭司",4],
  ["TTN_415","战士",65],
  ["TTN_092","猎人",67],
  ["VAC_506","德鲁伊",11],
  ["TTN_857","圣骑士",3],
  ["TIME_713","潜行者",11],
  ["CORE_CS2_028","法师",4],
  ["TIME_014","萨满祭司",12],
  ["TTN_481","牧师",25],
  ["TTN_800","萨满祭司",65],
  ["CORE_RLK_086","死亡骑士",24],
  ["CORE_EX1_559","法师",1],
  ["TTN_090","中立",2048],
  ["DEEP_028","德鲁伊",4],
  ["TTN_470","战士",12],
  ["VAC_702","中立",3],
  ["TTN_858","圣骑士",65],
  ["TTN_862","恶魔猎手",65],
  ["WW_349","战士",3],
  ["TIME_850","战士",17],
  ["BE_143","圣骑士",3],
  ["TTN_752","猎人",3],
  ["TIME_009","圣骑士",3],
  ["CORE_EX1_414","战士",1025],
  ["VAC_509","法师",4],
  ["WW_824","德鲁伊",11],
  ["TTN_940","德鲁伊",9],
  ["WW_392","牧师",3],
  ["BE_183","圣骑士",4],
  ["TIME_038","中立",3],
  ["BE_852","德鲁伊",3],
  ["TTN_083","中立",3],
  ["TTN_811","战士",32768],
  ["VAC_527","战士",1],
  ["WW_427","法师",12],
  ["END_037","中立",11],
  ["TIME_890","牧师",3],
  ["SCH_427","德鲁伊、萨满祭司",4],
  ["TSC_631","萨满祭司",4],
  ["TLC_826","猎人",4],
  ["RLK_051","死亡骑士",4],
  ["AV_212","法师",4],
  ["SCH_532","圣骑士",65],
  ["TOY_811","圣骑士",1025],
  ["LOOT_516","中立",1],
  ["EDR_842","恶魔猎手",96],
  ["TOY_893","中立",24],
  ["RLK_035","死亡骑士",4],
  ["UNG_099","中立",8],
  ["GDB_331","中立",8],
  ["BT_487","恶魔猎手",1025],
  ["EX1_298","中立",8201],
  ["TTN_903t2","德鲁伊",64],
  ["BE_784t1","中立",64],
  ["BE_784t2","中立",64],
  ["TTN_075t","法师",64],
  ["BE_013t1","牧师、中立、术士、恶魔猎手、萨满祭司、德鲁伊、战士",64],
  ["TTN_415t2","战士",64],
  ["DMF_004t5","法师",64],
  ["DMF_004t2","法师",64],
  ["TIME_000tb","法师",64],
  ["WORK_027t2","中立",64],
  ["BE_009t2","中立",64],
  ["BE_009t4","中立",64],
  ["GAME_005","潜行者、萨满祭司、圣骑士、猎人、中立、法师、死亡骑士、战士、术士",4],
  ["WW_337t","圣骑士",64],
  ["TTN_858t2","圣骑士",64],
  ["BE_017t5","中立",64],
  ["BE_017t4","中立",80],
  ["TTN_075t3","法师",64],
  ["TIME_618t","死亡骑士",16],
  ["TTN_800t3","萨满祭司",64],
  ["TIME_020t4","恶魔猎手",12],
  ["TIME_020t3","恶魔猎手",12],
  ["TTN_903t3","德鲁伊",64],
  ["TTN_903t","德鲁伊",64],
  ["DMF_004t3","法师",72],
  ["TTN_092t3","猎人",64],
  ["TTN_075t2","法师",64],
  ["TIME_619t4","死亡骑士",64],
  ["TTN_862t3","恶魔猎手",72],
  ["VAC_525t1","战士",32768],
  ["VAC_420t","牧师",64],
  ["SW_108t","法师",4],
  ["TTN_450t3","死亡骑士",4],
  ["UNG_920t2","猎人",3],
  ["CS2_091","圣骑士",32],
  ["VAC_926t","恶魔猎手",8],
  ["RLK_061t","死亡骑士",8],
  ["WW_368t","死亡骑士",1032],
  ["VAC_464t","潜行者",64],
  ["TIME_042t","猎人",4],
  ["BE_720t6","潜行者",65537],
  ["UNG_809t1","中立",1],
  ["BE_142t","圣骑士",8],
  ["TTN_470t","战士",24],
  ["CS2_101t","潜行者、圣骑士、死亡骑士",8],
  ["HERO_11bpt","潜行者、死亡骑士、圣骑士",8],
  ["TTN_450t2","死亡骑士",12],
  ["VAC_917t","圣骑士",4],
  ["BE_055t","战士",32],
  ["VAC_933t","恶魔猎手",12],
  ["TSC_638","萨满祭司",65],
  ["TSC_638t","萨满祭司",65],
  ["TSC_638t3","萨满祭司",32768],
  ["TSC_638t4","萨满祭司",65],
  ["TTN_450t","死亡骑士",4],
  ["RLK_070t","死亡骑士",8],
  ["BE_013t4","牧师、中立、术士、恶魔猎手、萨满祭司、德鲁伊、战士",64],
  ["RLK_008t","死亡骑士",1032],
  ["TIME_020t3t","恶魔猎手",24],
  ["TIME_875t1","潜行者",96],
  ["BE_013t5","牧师、中立、术士、恶魔猎手、萨满祭司、德鲁伊、战士",8],
  ["TTN_862t4","恶魔猎手",8],
  ["CORE_NEW1_021","中立",16385],
  ["TTN_951t","德鲁伊",4],
  ["TTN_960t6","术士",8],
  ["VAC_525t2","战士",12],
  ["BE_802t","德鲁伊",9],
  ["VAC_323t","萨满祭司、中立",4],
  ["VAC_323t2","萨满祭司、中立",4],
  ["WORK_030t","萨满祭司",4],
  ["BE_085t","术士",8],
  ["TIME_020t1","恶魔猎手",96],
  ["TIME_209t2","萨满祭司",4],
  ["VAC_702t3","中立",4],
  ["TIME_020t4t","恶魔猎手",8],
  ["WW_024t","萨满祭司",8],
  ["VAC_449t7","萨满祭司",3],
  ["TIME_713t","潜行者",24],
  ["TTN_092t","猎人",32],
  ["TTN_042t","中立",1],
  ["WW_437t","术士",8],
  ["TIME_875t","潜行者",64],
  ["BE_222t","牧师",8],
  ["TIME_009t1","圣骑士",64],
  ["TIME_700t","圣骑士",8],
  ["VAC_509t","法师",1032],
  ["WW_001t26","萨满祭司、圣骑士、中立、法师、死亡骑士、战士、术士、潜行者",3],
  ["VAC_923t","圣骑士",2560],
  ["DEEP_028t","德鲁伊",8],
  ["TIME_009t2","圣骑士",64],
  ["TTN_903t4","德鲁伊",8],
  ["CS2_200","中立",1],
  ["TIME_619t","死亡骑士",25],
  ["TIME_209t","萨满祭司",32],
  ["TIME_850t","战士",24],
  ["TTN_083t","中立",8],
  ["TTN_940a","德鲁伊",8],
  ["TIME_890t2","牧师",2056],
  ["EX1_279","法师",4],
  ["WW_824t","德鲁伊",72]
 ];
 const stages=[
   ['enter','出场'],['cry','战吼'],['spell','法术'],['summon','召唤'],['death','亡语'],
   ['equip','装备'],['ability','技能'],['forge','锻造'],['magnet','磁力'],['change','变形'],
   ['attack','攻击'],['location','地标'],['trade','可交易'],['end','回合结束'],['start','回合开始'],
   ['react','联动'],['combo','连击']
 ];
 const picks=['BE_013','BE_009','BE_017','BE_784','BE_784t1','TTN_903','TTN_075','TTN_800','TTN_415','TTN_862','TTN_752','VAC_323','TIME_000','RLK_035','TIME_619','END_037'];
 const cards=rows.map(([code,jobs,mask])=>{
   const actions=stages.filter((_,i)=>mask&(1<<i));
   return {code,c:E.byCode(code),jobs:jobs.split('、'),keys:actions.map(x=>x[0]),tags:actions.map(x=>x[1])}
 });
 // Only this gallery adds out-of-season illustrations. Their codes never enter a match.
 for(const [code,list,mask,name,type,text,spellSchool,cost,atk,hp,labels] of ExpAll.cards){
   const jobs=list.split('、'),actions=stages.filter((_,i)=>mask&(1<<i));
   const c={code,name,type,text,spellSchool,cost,atk,hp,jobs};
   cards.push({code,c,jobs,extra:true,keys:actions.map(x=>x[0]),tags:actions.map(x=>x[1]),labels})
 }
 const get=code=>cards.find(x=>x.code===code);
 const best=picks.map(get).filter(Boolean);
 let group='精选',current=best[0],results=best,playing=false,pending=null;
 const hud=document.createElement('aside');
 hud.className='expTrial';
 hud.innerHTML=`
   <div class="expCaption"><strong></strong><small></small></div>
   <nav><button value="index">动画图鉴</button><button value="prev" aria-label="上一张">‹</button>
   <button value="replay">重播</button><button value="next" aria-label="下一张">›</button><button value="variant" aria-label="播放下一段参考动作" hidden></button></nav>`;
 const lib=document.createElement('section');
 lib.className='expLibrary';lib.hidden=true;lib.setAttribute('role','dialog');lib.setAttribute('aria-label','动画图鉴');
 lib.innerHTML=`
   <div class="expTools">
    <h2>动画图鉴</h2><span class="expCount"></span>
    <select class="expPool" aria-label="按卡牌范围筛选"><option value="">全部来源</option><option value="arena">竞技场</option><option value="extra">ALL 新增</option></select>
    <select class="expClass" aria-label="按职业筛选"><option value="">全部职业</option>
      ${['中立',...E.jobs].map(j=>'<option>'+j+'</option>').join('')}
    </select>
    <input class="expSearch" aria-label="搜索卡名或编号" type="search" autocomplete="off" placeholder="卡名或编号">
    <button value="close" aria-label="关闭图鉴">×</button>
   </div>
   <div class="expFilters">${['精选','全部','出场','战吼','法术','技能','召唤','亡语','装备','地标','其他'].map(t=>'<button value="'+t+'">'+t+'</button>').join('')}</div>
   <div class="expGrid"></div>`;
 const style=document.createElement('style');
 style.textContent=`
 .expTrial,.expLibrary{--sz:clamp(11px,2.86vh,18px);font:600 var(--sz) system-ui;color:#fff0d6;position:fixed;left:max(8px,env(safe-area-inset-left));z-index:500}
 .expTrial{bottom:max(7px,env(safe-area-inset-bottom));pointer-events:none;text-shadow:0 1px 4px #000}
 .expCaption{width:max-content;max-width:min(53vw,76vh);display:flex;align-items:baseline;gap:.62em;line-height:1.8;padding:0 .6em;background:linear-gradient(90deg,#130f12de,#110a12a0);border-radius:.35em}
 .expCaption small{font-size:.93em;color:#ffda92;white-space:nowrap}
 .expCaption strong{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
 .expTrial nav,.expTools,.expFilters{display:flex;gap:.36em;align-items:center}
 .expTrial nav{margin-top:.32em;pointer-events:auto}
 .expTrial button,.expLibrary button,.expLibrary select,.expSearch{height:3em;border-radius:.5em;padding:0 1em;background:linear-gradient(#62482f,#271913);border:1px solid #b68b4a;box-shadow:inset 0 1px 3px #ffe6a549,0 2px 6px #05010a6b;color:inherit;white-space:nowrap}
 .expTrial [value=prev],.expTrial [value=next],.expTools button{font:600 calc(1.72 * var(--sz))/1 system-ui;height:1.75em;width:1.8em;padding:0;flex:none}
 .expTrial [value=index],.expFilters button[aria-pressed=true]{color:#3c200b;background:linear-gradient(#ffedb7,#e1a554);text-shadow:0 1px #ffffb86b;border-color:#ffea9a}
 .expLibrary{display:flex;flex-direction:column;z-index:501;inset:0;padding:max(2.4vh,env(safe-area-inset-top)) max(3vw,env(safe-area-inset-right)) max(2.4vh,env(safe-area-inset-bottom)) max(3vw,env(safe-area-inset-left));background:radial-gradient(ellipse at 50% -40%,#27585a,#122332ef 72%,#0b131f);gap:1.8vh}
 .expTrial button[hidden],.expLibrary[hidden]{display:none!important}
 .expTools h2{font-size:1.58em;letter-spacing:.04em;white-space:nowrap;color:#ffdf9e}
 .expCount{font-size:.96em;color:#dfc296;margin-left:.56em;margin-right:auto;white-space:nowrap}
 .expLibrary select{width:9.7em;flex:none}.expSearch,.expLibrary select{background:#0a1927;box-shadow:inset 0 2px 6px #0008;border-color:#977e58;min-width:0}
 .expSearch{height:calc(var(--sz) * 3);font-size:max(var(--sz),16px);width:min(26vw,16em);user-select:text;-webkit-user-select:text}
 .expSearch::placeholder{font-size:var(--sz);color:#b4bac2}
 .expFilters{overflow-x:auto;flex:none;touch-action:pan-x;padding-bottom:3px;scrollbar-width:none}
 .expFilters button{height:2.68em;flex:1 0 auto;background:#1d343e;border-color:#61818b;padding:0 .76em}
 .expGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(21vw,11.1em),1fr));gap:.68em;overflow:auto;overscroll-behavior:contain;touch-action:pan-y;align-content:start;min-height:0;padding:.16em .32em .84em;scrollbar-color:#cbaa68 #152234}
 .expGrid button{height:11.2em;display:grid;position:relative;text-align:left;grid-template-rows:6.4em 2.5em 1.5em;grid-template-columns:minmax(0,1fr);padding:.1em .1em .38em;overflow:hidden;white-space:normal;border-color:#846547;background:linear-gradient(146deg,#41342a,#1c1a1d);touch-action:pan-y}
 .expGrid button[aria-current=true]{outline:2px solid #ffdc85}
 .expGrid img{width:100%;height:6.4em;display:block;object-fit:cover;object-position:center 38%;border-radius:.42em .42em .18em .18em;background:#152330}
 .expGrid span,.expGrid b{margin:0 .51em;display:block}
 .expGrid b{font-size:1.02em;line-height:1.18;overflow:hidden;max-height:2.4em}
 .expGrid span{font-size:.9em;color:#efc782;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 .expGrid p{grid-column:1/-1;text-align:center;padding-top:3em;color:#e7cc98}
 @media (hover:hover){.expLibrary button:hover,.expTrial button:hover{filter:brightness(1.2)}}
 @media (max-aspect-ratio:16/10){.expLibrary select{width:8.5em;padding-inline:.6em}.expSearch{width:min(20vw,13em)}}
 @media (orientation:portrait){.expTools{flex-wrap:wrap}.expTools h2{font-size:1.15em}.expLibrary select{font-size:.9em;width:8em}.expTools button{order:2}.expTools .expCount{margin:0}.expSearch{order:5;width:100%}.expGrid{grid-template-columns:repeat(2,1fr)}.expTrial,.expLibrary{--sz:clamp(12px,3.3vw,17px)}}
 `;
 document.head.append(style);document.body.append(hud,lib);
 document.title='OpenStone · 新卡动画试玩';
 data.opt.music=false;options();
 const list=lib.querySelector('.expGrid'),search=lib.querySelector('input'),jobs=lib.querySelector('.expClass'),pool=lib.querySelector('.expPool');
 function filter(){
   const q=search.value.trim().toLowerCase();
   results=(group==='精选'?best:cards).filter(x=>
     (!pool.value||x.extra===(pool.value==='extra')||!x.extra&&pool.value==='arena')&&
     (!jobs.value||x.jobs.includes(jobs.value))&&
     (!q||x.c.name.toLowerCase().includes(q)||x.code.toLowerCase().includes(q))&&
     (group==='精选'||group==='全部'||(group==='其他'?x.keys.some(t=>!['enter','cry','spell','summon','death','equip','ability','location'].includes(t)):x.tags.includes(group))));
   for(const b of lib.querySelectorAll('.expFilters button'))b.setAttribute('aria-pressed',String(b.value===group));
   lib.querySelector('.expCount').textContent=results.length+' / '+cards.length;
   list.replaceChildren();list.scrollTop=0;
   if(!results.length){list.innerHTML='<p>没有匹配的动画</p>';return}
   const out=document.createDocumentFragment();
   for(const x of results){
     const item=document.createElement('button');
     item.dataset.code=x.code;item.title=x.c.name+' · '+x.code;
     item.setAttribute('aria-current',String(x===current));
     item.innerHTML='<img loading="lazy" decoding="async" alt=""><b></b><span></span>';
     item.firstChild.src='Cards/A'+x.code+'.webp';
     item.querySelector('b').textContent=x.c.name;
     item.lastChild.textContent=(x.labels||x.tags).join(' · ');
     out.append(item);
   }
   list.append(out)
 }
 function resetFilter(){if(group==='精选')group='全部';filter()}
 search.addEventListener('input',resetFilter);jobs.addEventListener('change',resetFilter);pool.addEventListener('change',resetFilter);
 for(const root of [hud,lib]){
   for(const event of ['pointerdown','pointerup','pointermove','keydown'])root.addEventListener(event,e=>{
     if(e.key==='Escape')lib.hidden=true;
     e.stopPropagation()
   });
 }
 lib.addEventListener('click',e=>{
   e.stopPropagation();const b=e.target.closest('button');if(!b)return;
   if(b.value==='close'){lib.hidden=true;return}
   if(b.dataset.code){
     S.unlock();lib.hidden=true;queue(get(b.dataset.code));return
   }
   group=b.value;
   if(group==='精选'){search.value='';jobs.value='';pool.value=''}
   filter()
 });
 hud.addEventListener('click',e=>{
   e.stopPropagation();const key=e.target.closest('button')?.value;if(!key)return;
   S.unlock();
   if(key==='index'){lib.hidden=false;filter();list.querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'});return}
   if(key==='variant'){
     current.part=((current.part||0)+1)%current.segments;
     queue(current);return
   }
   const seq=results.includes(current)?results:cards,idx=seq.indexOf(current);
   queue(key==='replay'?current:seq[(idx+seq.length+(key==='prev'?-1:1))%seq.length])
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape')lib.hidden=true});
 const id=code=>E.byCode(code).id;
 const deck=Array.from({length:30},(_,i)=>id(['TIME_053','CORE_LOOT_413','WW_333','CS2_029','TTN_039'][i%5]));
 const skillBodies=['BE_013','BE_009','BE_017','BE_784','TTN_903','TTN_075','TTN_415','TTN_092','TTN_800','TTN_858','TTN_862','YOG_516'];
 function scene(x){
   const {c,code,keys}=x;
   const job=c.jobs.find(j=>E.jobs.includes(j))||'法师';
   const s=E.create(deck,deck,{job,enemyJob:'战士',seed:7761,first:0});
   E.mulligan(s,[]);s.turn=15;
   const [p,q]=s.p;
   for(const owner of s.p){
     owner.hand=[];owner.board=[];owner.corpses=12;
     owner.mana=owner.maxMana=owner.cap=Math.max(10,c.cost||0);
   }
   p.hp=24;
   p.hand=[id('TIME_053'),id('CS2_029')];if(!x.extra)p.hand.unshift(c.id);q.hand=deck.slice(0,4);
   function place(player,code){
     const card=E.byCode(code),unit={id:card.id,uid:s.next++,atk:card.atk,hp:card.hp,maxHp:card.hp,side:player.side,
       ready:!player.side,attacks:0,fresh:false,guard:!!card.guard,shield:!!card.shield,reborn:!!card.reborn};
     player.board.push(unit);
     return unit
   }
   for(const target of ['WW_333','TTN_039','VAC_532'])place(q,target);
   place(p,'VAC_956');
   if(x.sampleOnly){
     const needsBody=c.type==='unit'||c.type==='location';
     const source=needsBody?place(p,'CORE_LOOT_413'):null;
     place(p,'CORE_LOOT_413');
     run=data.run={mode:'underground',stage:'match',job,deck,s,choices:[],results:[],logs:[],opponents:[0],enemyJobs:['战士']};
     page('match');clearTimeout(aiTimer);
     const unit=source&&getUnit(source.uid);
     if(unit){
       const art='<span class="art source" style="background-image:url(Cards/A'+code+'.webp)"></span>';
       unit.classList.remove('can','guard');unit.setAttribute('aria-label',c.name);
       unit.innerHTML=Pieces.portrait(c,art)+(c.type==='unit'?Pieces.statsFor({...c,maxHp:c.hp}):'');
     }
     const key=stages.find((_,i)=>x.segmentMask&(1<<i))?.[0]||keys[0];
     return {s,source,stage:key,mode:x.extra?'ALL 特效预览':'特效预览'}
   }
   const skill=keys.includes('ability')&&skillBodies.find(k=>code.startsWith(k+'t'));
   const special=keys.every(k=>!['enter','cry','spell','equip','location','magnet','forge','trade'].includes(k));
   let source=null;
   if(skill||special&&c.type==='unit'){
     source=place(p,skill||code);p.hand.shift();
   }
   place(p,'CORE_LOOT_413');
   const actions=()=>E.actions(s);
   const byUnit=(type,v)=>actions().find(a=>a.type===type&&(type==='attack'?a.from===v.uid&&a.target>=2:a.uid===v.uid));
   const play=()=>{
     const candidates=actions().filter(a=>a.type==='play'&&a.index===0);
     const friendly=/友方|获得\+|恢复|圣盾|使一个随从获得/.test(c.text);
     return candidates.find(a=>(friendly?p:q).board.some(u=>u.uid===a.target))||candidates[0]
   };
   let a=null,follow=null,mode='实战出牌',stage=keys[0];
   if(skill){
     a=byUnit('location',source);mode='实战技能';follow=code
   }else if(code==='TIME_000tb'){
     p.hand[0]=id('TIME_000');a=play();mode='实战回溯';follow=code
   }else if(keys.includes('trade')||keys.includes('forge')){
     a=actions().find(a=>a.index===0&&keys.includes(a.type)&&['trade','forge'].includes(a.type));
   }else if(code==='TTN_811'){
     p.xOdyn=true;a=actions().find(a=>a.type==='skill');mode='实战联动'
   }else if(code==='CORE_RLK_086'){
     const equip=play();
     if(equip&&E.act(s,equip)&&p.weapon){
       p.weapon.durability=1;a=byUnit('attack',p);mode='实战亡语'
     }
   }else if(source&&keys.includes('death')&&!keys.includes('summon')){
     source.hp=1;p.hand.push(id('BE_571'));a=byUnit('attack',source);mode='实战亡语'
   }else if(!special){
     a=play();
     if(a&&c.type==='unit')a={...a,pos:keys.includes('magnet')?0:1};
     if(keys.includes('location'))follow='location';
   }
   if(!a)mode='特效预览';
   run=data.run={mode:'underground',stage:'match',job,deck,s,choices:[],results:[],logs:[],opponents:[0],enemyJobs:['战士']};
   page('match');clearTimeout(aiTimer);
   return {a,source,follow,stage,mode,s}
 }
 async function preview(x,{s,source,stage}){
   if(x.c.type==='spell'&&typeof SpellForce!=='undefined'&&SpellForce.preview){
     const rendered=await SpellForce.preview({s,code:x.code,name:x.c.name,text:x.c.text,school:x.c.spellSchool,n:0});
     if(rendered||pending||run?.s!==s)return
   }
   const unit=source&&getUnit(source.uid);
   const anchor=locate(unit)||{x:shell.clientWidth*.5,y:shell.clientHeight*.54};
   const pace=x.c.type==='spell'?Motion.pace.spell:Motion.pace.unit;
   const play={s,n:0,speed:pace},key=x.extra?x.code:x.c.id;
   const target=locate(getUnit(s.p[1].board[1]?.uid));
   const hero=locate(getUnit(0));
   const point=x.extra&&['equip','ability'].includes(stage)?hero||anchor:anchor;
   ExpMotion.event(play,key,stage,point,{side:0,ms:1050*pace});
   if(x.extra&&unit&&target&&x.keys.some(t=>t==='cry'||t==='attack')&&/伤害|攻击|消灭|敌方|冻结|随机.*目标/.test(x.c.text)){
     ExpMotion.event(play,key,x.keys.includes('attack')?'attack':'cry',target,{side:0,ms:420*pace,delay:590*pace,scale:.73})
   }
   if(unit&&data.opt.motion&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
     unit.animate([{opacity:0,scale:'.56'},{opacity:1,scale:'1.12',offset:.64},{opacity:1,scale:'1'}],
       {duration:650*pace,easing:'cubic-bezier(.20,.76,.24,1)'})
   }
 }
 function title(x,mode){
   hud.dataset.current=x.code;
   hud.querySelector('strong').textContent=x.c.name;
   hud.querySelector('small').textContent=mode;
 }
 async function show(x){
   clearTimeout(aiTimer);RivalPlanner.stop();current=x;
   // A single gallery owns these transient layers. Stop effects from the
   // previous vignette before switching to a new board with reused UIDs.
   for(const animation of fx.getAnimations({subtree:true}))animation.cancel();
   fx.replaceChildren();
   const ref=ExpMotion.selectReference(x.code,x.part||0);
   x.segments=ref.count;x.segmentMask=ref.mask;
   x.sampleOnly=!!x.extra||!!x.part&&!(x.c.type==='spell'&&ref.mask&4);
   const switcher=hud.querySelector('[value=variant]');
   switcher.hidden=ref.count<2;
   switcher.textContent='换片段 '+((x.part||0)+1)+'/'+ref.count;
   const setup=scene(x),{s,a,follow,mode}=setup;
   // A gallery-only tableau cannot be played as a real turn.
   main.inert=x.sampleOnly;
   title(x,mode);
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   if(pending||run?.s!==s)return;
   if(!a){await preview(x,setup);return}
   await perform(a);
   if(pending||run?.s!==s||s.phase==='over')return;
   if(!follow){
     // These minions do not enter play until a Rewind result is accepted.
     if(s.choice?.mode==='rewind'&&x.c.type==='unit')await perform(E.actions(s).find(a=>a.type==='choose'&&!a.index));
     return
   }
   const activate=()=>{
     if(follow==='location'){
       const site=s.p[0].board.find(u=>u.id===x.c.id);
       return E.actions(s).find(a=>a.type==='location'&&a.uid===site?.uid)
     }
     return E.actions(s).find(a=>a.type==='choose'&&
       (follow==='TIME_000tb'?a.index===1:s.choice?.ids[a.index]===x.c.id))
   };
   const next=activate();
   if(next){
     await perform(next);
     if(s.choice?.xAim&&!pending&&run?.s===s)await perform(E.actions(s).find(a=>a.type==='choose'));
   }else if(follow!=='location'){
     title(x,'特效预览');await preview(x,setup)
   }
 }
 // Never replace a live state while its animation is reporting its hits.
 // Keeping only the latest request also makes fast taps on Next predictable.
 async function queue(x){
   pending=x;
   if(playing)return;
   playing=true;hud.setAttribute('aria-busy','true');
   try{
     while(pending){
       while(busy)await wait(42);
       const next=pending;pending=null;
       await show(next);
     }
   }finally{playing=false;hud.setAttribute('aria-busy','false')}
 }
 queue(current)
})();
