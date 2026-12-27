// Offline deck strings v1. Keep DBF ids at the boundary and stable print
// codes in saves. Neither shuffled game ids nor tokens enter the collection.
globalThis.DeckBook=(()=>{
 const get=Engine.byCode, library=Engine.library;
 const classes=['战士','萨满祭司','潜行者','圣骑士','猎人','德鲁伊','术士','法师','牧师','恶魔猎手','死亡骑士'];
 const hero=[7,1066,930,671,31,274,893,637,813,56550,78065],aliases=/*HERO_ALIASES*/{};
 const sets={TIME_020:['1','2'],TIME_609:['1','2'],TIME_875:['','1'],TIME_619:['','2'],
  TIME_852:['1','3'],TIME_211:['1','2'],TIME_209:['','2'],TIME_850:['','1'],TIME_009:['1','2'],
  TIME_890:['','2'],TIME_005:'123456789'.split('')};
 const attached=Object.fromEntries(Object.entries(sets).map(([k,a])=>[k,a.map(n=>k+'t'+n)]));
 const parent=Object.fromEntries(Object.entries(attached).flatMap(([k,a])=>a.map(child=>[child,k])));
 const boards={ETC_080:3,JAIL_397:1,JAIL_831:3,TOY_330:2};
 const db=new Map(library.filter(c=>c.dbfId).map(c=>[c.dbfId,c]));
 const pool={},index={};
 // Reprints from different sets share the same copy allowance. Compare
 // actual traits as well as the name because ids with a CORE_ prefix can
 // belong to unrelated cards. Preserve the exact selected id on export.
 const copies=new Map(),identities=new Map();
 for(const c of library){
   const label=[c.name,c.type,c.cost,c.atk,c.hp,c.jobs.join()].join('|');
   if(!copies.has(label))copies.set(label,c.code);
   identities.set(c.code,copies.get(label));
 }
 const key=c=>identities.get(c.code)||c.code;
 const compare=(a,b)=>a.cost-b.cost||a.dbfId-b.dbfId;
 for(const mode of ['标准','狂野']){
   const cards=library.filter(c=>c.collectible&&c.playable&&c.constructedPool?.includes(mode)&&!parent[c.code]);
   const map=new Map();
   for(const c of cards){
     const k=key(c),old=map.get(k);
     if(!old||c.constructedPool.includes('标准'))map.set(k,c);
   }
   index[mode]=map;pool[mode]=[...map.values()].sort(compare);
 }
 const has=(d,k)=>d.main.some(r=>r[0]===k);
 const total=d=>d.main.reduce((a,r)=>a+r[1],0);
 const limit=d=>has(d,'JAIL_430')?20:has(d,'REV_018')||has(d,'TIME_005')?40:30;
 const tourist=c=>c?.text.match(/^(\S{2,4})游客/)?.[1];
 function allowed(c,d,h){
   if(!c||!c.collectible||!c.playable||!c.constructedPool?.includes(d.mode)||parent[c.code])return false;
   if(h==='JAIL_831')return c.type==='unit'&&c.tribes.some(x=>x==='野兽'||x==='全部');
   if(h==='JAIL_397'&&(c.cost!==2||c.type!=='unit'))return false;
   if(c.jobs.includes('中立')||c.jobs.includes(d.cl))return true;
   return /^(VAC|WORK)_/.test(c.code)&&!tourist(c)&&d.main.some(([k])=>get(k)?.jobs.includes(d.cl)&&c.jobs.includes(tourist(get(k))));
 }
 const side=d=>d.side.filter(([k])=>!/^TOY_330t(?:[5-9]|1[012])$/.test(k));
 const selections=(d,h)=>side(d).filter(r=>r[2]===h);
 function check(d,partial=false,importing=false){
   if(!classes.includes(d.cl)||!pool[d.mode])return '职业或模式无效';
   const skin=d.side.filter(r=>/^TOY_330t(?:[5-9]|1[012])$/.test(r[0]));
   if(skin.length>1||skin.length&&(!has(d,'TOY_330')||skin[0][1]!==1||skin[0][2]!=='TOY_330'))return '无效的奇利亚斯外观';
   const copies=new Map(),runes=[0,0,0];
   let guests=0;
   for(const [k,n,h] of [...d.main,...side(d)]){
     const c=get(k);
     if(!c||!Number.isInteger(n)||n<1||h&&(!boards[h]||!has(d,h)||n!==1))return '套牌包含无效的备选牌';
     if(h==='TOY_330'){
       if(!/^TOY_330t9[2-9]$/.test(k))return '请选择两个不同的模块';
     }else if(!h&&parent[k]){
       if(!has(d,parent[k])||n!==1)return '奇闻附带牌需要和主牌一起加入';
     }else if(!allowed(c,d,h))return c.name+' 不适用于这副套牌';
     if(h&&boards[k])return '备选牌不能再带备选牌';
     if(!h&&tourist(c)&&++guests>1)return '只能选择一名游客';
     const id=(h||'main')+'/'+key(c),count=(copies.get(id)||0)+n;
     if(count>(h||c.rarity===3?1:2))return c.name+' 已达携带上限';
     copies.set(id,count);
     if(d.cl==='死亡骑士')c.runes?.forEach((v,i)=>runes[i]=Math.max(runes[i],v));
   }
   if(runes.reduce((a,n)=>a+n,0)>3)return '死亡骑士符文不匹配';
   if(has(d,'JAIL_430')&&has(d,'REV_018'))return '两种套牌容量不兼容';
   for(const [k] of d.main){
     if(attached[k]?.some(i=>!has(d,i)))return get(k).name+' 缺少奇闻附带牌';
     if(boards[k]){
       const n=selections(d,k).length;
       if(n>boards[k]||!partial&&n!==boards[k]&&!(importing&&k==='ETC_080'))return '请为'+get(k).name+'选齐'+boards[k]+'张牌';
     }
   }
   if(total(d)>limit(d)||!partial&&total(d)!==limit(d))return '需要 '+limit(d)+' 张主牌，已有 '+total(d)+' 张';
   return '';
 }
 function change(d,k,delta,h=''){
   if(parent[k]&&!h){if(delta>0)return "请加入奇闻主牌";k=parent[k]}
   const copy={...d,main:d.main.map(r=>r.slice()),side:d.side.map(r=>r.slice())};
   const rows=h?copy.side:copy.main;
   const i=rows.findIndex(r=>key(get(r[0]))===key(get(k))&&(r[2]||'')===h);
   if(delta<0&&i<0)return '没有这张牌';
   if(i<0)rows.push([k,1,h||null]);
   else if(!(rows[i][1]+=delta))rows.splice(i,1);
   if(!h){
     if(delta>0){
       for(const id of attached[k]||[])rows.push([id,1,null]);
       if(k==='TOY_330')copy.side.push(['TOY_330t5',1,k]);
     }else{
       copy.main=rows.filter(r=>parent[r[0]]!==k);
       copy.side=copy.side.filter(r=>r[2]!==k);
     }
   }
   const issue=check(copy,true);
   if(issue&&delta>0)return issue;
   copy.total=total(copy);
   Object.assign(d,copy);
   return '';
 }
 function encode(d){
   const issue=check(d);if(issue)throw Error(issue);
   const bytes=[],emit=n=>{if(!Number.isSafeInteger(n)||n<0)throw Error('缺少卡牌编号');
     while(n>=128){bytes.push(n%128+128);n=Math.floor(n/128)}bytes.push(n)};
   [0,1,d.mode==='标准'?2:1,1,aliases[d.heroId]===classes.indexOf(d.cl)+1?d.heroId:hero[classes.indexOf(d.cl)]].forEach(emit);
   function section(rows){
     for(let m=1;m<=3;m++){
       const group=rows.filter(r=>Math.min(3,r[1])===m).sort((a,b)=>get(a[0]).dbfId-get(b[0]).dbfId);
       emit(group.length);
       for(const [k,n,h] of group){emit(get(k).dbfId);if(m===3)emit(n);if(h)emit(get(h).dbfId)}
     }
   }
   section(d.main);emit(+!!d.side.length);if(d.side.length)section(d.side);
   return btoa(String.fromCharCode(...bytes));
 }
 function decode(raw){
   const invalid=()=>{throw Error('无法识别套牌代码，请粘贴完整代码')};
   const code=raw.match(/(?:^|\s)(AAE[A-Za-z0-9+/]{6,2048}={0,2})(?=\s|$)/)?.[1];
   if(!code)invalid();
   let bytes;try{bytes=atob(code)}catch{invalid()}
   let at=0;
   function read(){
     let n=0;
     for(let i=0;i<5&&at<bytes.length;i++){
       const v=bytes.charCodeAt(at++);n+=(v&127)*128**i;if(v<128)return n;
     }
     invalid();
   }
   if(read()!==0||read()!==1)invalid();
   const f=read();if(![1,2].includes(f)||read()!==1)throw Error('仅支持狂野和标准套牌');
   const mode=f===2?'标准':'狂野',id=read(),cl=classes[hero.indexOf(id)]||classes[aliases[id]-1];
   if(!cl)throw Error('无法识别这个英雄');
   const resolve=n=>{
     const c=db.get(n);if(!c)throw Error('本机缺少编号 '+n+' 的卡牌');
     if(parent[c.code]||/^TOY_330t/.test(c.code)||c.constructedPool?.includes(mode))return c.code;
     return index[mode].get(key(c))?.code||c.code;
   };
   function section(sideboard){
     const rows=[];
     for(let m=1;m<=3;m++){
       const count=read();if(count>40)invalid();
       for(let i=0;i<count;i++){
         const k=resolve(read()),n=m===3?read():m,h=sideboard?resolve(read()):null;
         if(/^TOY_330t(?:[5-9]|1[012])$/.test(k)&&(!sideboard||h!=='TOY_330'||n!==1))invalid();
         rows.push([k,n,h]);
       }
     }
     return rows;
   }
   const main=section(false),flag=at<bytes.length?read():0,side=flag===1?section(true):[];
   if(at!==bytes.length||flag>1)invalid();
   const name=raw.match(/^###\s*([^\r\n]{1,18})/m)?.[1].trim()||'导入的'+cl;
   const d={mode,cl,name,main,side,heroId:id};d.total=total(d);
   // Older deck strings can omit the band. Only the editor may accept
   // this draft; export and the match gate still require three members.
   const issue=check(d,false,true);if(issue)throw Error(issue);
   return d;
 }
 function convert(d,mode){
   const rows=rs=>rs.map(([k,n,h])=>[index[mode].get(key(get(k)))?.code||k,n,h]);
   return {...d,mode,main:rows(d.main),side:rows(d.side)};
 }
 return {pool,convert,compare,key,limit,check,decode,encode,change,parent,boards,selections,allowed,has};
})();
