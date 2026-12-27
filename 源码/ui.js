'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const E=Engine, C=E.card, S=Sound, main=$('main'), layer=$('#layer'), shell=$('#shell'), fx=$('#fx');
const ranks=['普通','稀有','史诗','传说'], key='openstone.arena.37.2.2';
const jobs=E.jobs;
const heroImage=(job,kind='Hero')=>'<span class="art heroart" style="background-image:url(Cards/'+kind+heroData[job].num+(['Hero','Power'].includes(kind)?'.png':'.jpg')+')"></span>';
const heroIcon=(job,kind='Hero')=>'<div class="arch"><div>'+heroImage(job,kind)+'</div></div>';
const heroColors=['#255d9a','#2a572a','#78151c','#915f19','#373633','#112564','#9c490d','#4b1c67','#80745f','#38521e','#323649'];
const labelType=c=>({unit:'随从',spell:'法术',weapon:'武器',hero:'英雄',location:'地标',power:'英雄技能'})[c.type]||'随从';
const prints=new Set(E.library.map(c=>c.code)), printCode=c=>c.extraFace||c.faceCode||c.code;
const localPrint=(c,prefix)=>'Cards/'+(c.adventureOnly?'Adventure/':'')+prefix+printCode(c)+'.webp';
const faceRepairs=/*FACE_REPAIRS*/{};
const repairedURLs=new Map();
function fullFaceURL(c){
 if(c.adventureOnly)return localPrint(c,'F');
 if(c.extraFace)return 'Cards/TokenFaces/'+c.extraFace+'.png';
 const code=printCode(c),source=faceRepairs.alpha?.[code];
 if(!source)return 'Cards/F'+(faceRepairs.aliases?.[code]||code)+'.webp';
 // One decoded print per affected card, shared across the hand, book,
 // animations and zoom. Object URLs keep the base64 out of the live DOM.
 if(!repairedURLs.has(code)){
   const bytes=Uint8Array.from(atob(source),ch=>ch.charCodeAt(0));
   repairedURLs.set(code,URL.createObjectURL(new Blob([bytes],{type:'image/webp'})));
 }
 return repairedURLs.get(code);
}
const printed=c=>!!(c.adventureOnly||c.extraFace||c.faceCode||c.legacy||prints.has(c.code));
// A matched name may be a different card type or another stage of a spell.
// Prefer the explicit identity and only reuse unambiguous illustrations.
const miniatures=new Map(E.library.filter(c=>c.miniId).map(c=>[c.miniId,c]));
const sameName=new Map();
for(const c of E.library){
 const k=c.type+'/'+c.name;
 sameName.set(k,sameName.has(k)?null:c.code);
}
function artOf(c){
 const base=E.originalId(c)%5000;
 if(c.adventureOnly)return '<span class="art source" style="background-image:url('+localPrint(c,'A')+')"></span>';
 if(c.portrait)return heroImage(c.portrait,c.skill?'Power':'Hero');
 // Supplemental prints are packaged losslessly from the supplied 512×776
 // PNG. The hand and history icon share the same decoded image.
 if(c.extraFace){
   const [size,position]=c.type==='unit'?['219% 262%','50% 17%']:
     c.type==='spell'?['245% 386%','50% 26%']:['224% 333%','50% 23%'];
   return '<span class="art source" style="background-image:url('+fullFaceURL(c)+');background-size:'+size+';background-position:'+position+'"></span>';
 }
 // The rock-paper-scissors choice is unrelated to the damage spell 石头.
 const illustration=c.artCode||c.faceCode||(printed(c)?c.code:miniatures.get(base)?.code||
   (base!==2769&&sameName.get(c.type+'/'+c.name)));
 if(illustration)return '<span class="art source" style="background-image:url(Cards/A'+illustration+'.webp)"></span>';
 if(c.name==='白银之手新兵')return heroImage('圣骑士','Power');
 if(base===2050)return heroImage('死亡骑士','Power');
 const color=['#f58515','#ceb27f','#53d4f9','#6bdc52'][base-2051];
 if(color)return '<span class="art totem" style="--tint:'+color+'">'+heroImage('萨满祭司','Power')+'</span>';
 const number=base===2704?48:base===2701?63:base===2700?62:
 /新兵|士兵|队员|守卫|防御者|狂热者/.test(c.name)?23:/树人|植物|花芽|古树/.test(c.name)?62:/黏|泥浆|软泥/.test(c.name)?12:
 /触须|触手/.test(c.name)?58:/影子|幽灵|虚空|镜像/.test(c.name)?39:/宝藏|宝箱|战利品|金币/.test(c.name)?32:
 /蛋|卵/.test(c.name)?43:/恐怖|食尸鬼|僵尸|亡灵/.test(c.name)?68:/法师|巫师/.test(c.name)?67:
 ({野兽:5,元素:12,亡灵:22,机械:16,海盗:20,龙:13,恶魔:81,鱼人:75,图腾:80,纳迦:77,野猪人:76,德莱尼:79})[c.tribes?.[0]];
 const pool=c.type==='unit'?[0,1,2,3,4,15,18,21,23,24,53,54,57,60,61,64,67,69,72,73,74,88,89,90]:[25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49];
 return art(number??(c.art||pool[base%pool.length]))
}
function face(c){
 const gem=!c.adventureOnly&&!c.extraFace&&faceRepairs.gems?.[printCode(c)];
 if(gem)return '<svg class="face" role="img" aria-label="'+c.name+'" viewBox="0 0 512 776">'+
   '<image href="'+fullFaceURL(c)+'" width="512" height="776"/>'+
   '<image href="Cards/F'+gem+'.webp" width="512" height="776" style="clip-path:polygon(59px 80px,109px 79px,136px 134px,113px 181px,63px 182px,33px 137px)"/></svg>';
 if(!c.tMech)return '<img draggable="false" class="face" alt="'+c.name+'" src="'+fullFaceURL(c)+'">';
 // The deck-builder print has empty dice. Draw the assembled modules on the
 // same surface in the opening hand, fan, zoom view and play animations.
 const lines=c.text.replace(/\s/g,'').match(/.{1,14}/gu)||[];
 const size=Math.min(24,Math.floor(124/Math.max(1,lines.length)));
 const base=C(E.originalId(c));
 const die=(x,y,n)=>'<text x="'+x+'" y="'+y+'" style="font:900 88px Georgia,serif;fill:white;stroke:#180f07;stroke-width:10;paint-order:stroke fill">'+n+'</text>';
 return '<svg class="face" role="img" aria-label="'+c.name+' '+c.text+'" viewBox="0 0 512 776" text-anchor="middle">'+
   '<image href="'+fullFaceURL(c)+'" width="512" height="776"/><rect x="83" y="479" width="346" height="141" rx="12" fill="#d5c5ae"/>'+
   lines.map((line,i)=>'<text x="256" y="'+(558+(i-(lines.length-1)/2)*(size+4))+'" style="font:600 '+size+'px PingFang SC,sans-serif;fill:#291b13">'+line+'</text>').join('')+
   die(80,160,base.cost)+die(88,670,base.atk)+die(428,670,base.hp)+'</svg>'
}
function chooseJob(){
 if(!data.offered){const options=jobs.slice();data.offered=[];while(data.offered.length<3)data.offered.push(options.splice(Math.floor(Math.random()*options.length),1)[0]);save()}
 const options=data.offered;
 return Season.jobs(options)
}
function heroPanel(j,player){
 const sk=E.skillFor(player||j),hj=sk.job,changed=sk.hero||sk.imbued,hero=player?.heroCard?C(player.heroCard):null;
 return '<div class="heroPanel"><div class="fullpaint">'+(hero?artOf(hero):heroImage(j,'Full'))+'</div><div><h2>'+(hero?.name||heroData[j].name)+'</h2><div class="powerCard"><div>'+powerIcon(sk)+'</div><b>'+sk.name+' · '+sk.cost+' 费</b></div><p>'+(changed?sk.text:heroData[hj].desc).replaceAll('\n','<br>')+'</p></div></div>'
}
function picker(id,action,replace=false){
 const c=C(id);
 if(action.startsWith('discover:')&&!printed(c))return b(action,choiceFace(c),'pickcard r'+c.rarity,'data-id="'+id+'" aria-label="'+c.name+'"');
 return printed(c)?b(action,face(c)+modifier(c,action.startsWith('discover:'))+'<span class="badge">'+rarity(c)+'　'+(c.jobs.includes('中立')?'中立':c.jobs.includes(run.job)?run.job:c.jobs[0])+'</span>','pickcard r'+c.rarity+(replace?' replace':''),'data-id="'+id+'" aria-label="'+c.name+'"'):plate(id,action)}
let data={run:null,history:[],stats:{games:0,w:0,l:0,best:0,runs:0},opt:{music:true,fx:true,motion:true}};
try{
 // Older installations retain their original keys until the next save.
 const saved=localStorage.getItem(key) ?? localStorage.getItem('tides.arena.37.2.2');
 if(saved)Object.assign(data,JSON.parse(saved));
 else{
   // Card indices belong to the original season. Preserve only independent player data.
   const previous=JSON.parse(localStorage.getItem('tides.arena.34.1')||'{}');
   for(const k of ['opt','stats'])if(previous[k])Object.assign(data[k],previous[k]);
   if(previous.arenaMemory)data.arenaMemory=previous.arenaMemory;
   if(Array.isArray(previous.history))data.history=previous.history.filter(x=>x?.job&&heroData[x.job]).map(({id,...entry})=>entry);
 }
}catch{}
// Old profiles may carry a turn clock or a disabled visual effects switch.
data.opt.motion=true;
data.opt.learn??=true;
const touchBridge=window.webkit?.messageHandlers?.arenaTouch || window.OpenStoneAndroid;
if(touchBridge){
 shell.classList.add('nativeArena');
 data.opt.haptics??=true;
}
function arenaPulse(event){
 if(!touchBridge||!data.opt.haptics||document.hidden)return;
 try{touchBridge.postMessage(event)}catch{/* Feedback is optional. */}
}
delete data.opt.clock;
delete data.opt.fast;
if(data.run?.s){delete data.run.s.clockAt;delete data.run.s.left}
let run=data.run, view='home', panels=[], tm,aiTimer,modalScroll=0,filter={type:'全部类型',rarity:'全部稀有度'},sel=null,busy=false,swap=[];
const win=()=>run.results.filter(x=>x===0).length,loss=()=>run.results.filter(x=>x===1).length;
const count=()=>run.results.length;
const isMatch=()=>view==='match'&&run&&run.s&&run.s.phase==='battle';
const say=t=>{clearTimeout(tm);$('#message').innerText=t;$('#message').className='show';tm=setTimeout(()=>$('#message').className='',1700)};
function save(){if(run?.adventure)data.adventureRun=run;else if(run?.constructed)data.constructedRun=run;else data.run=run;try{localStorage.setItem(key,JSON.stringify(data));return true}catch{say('设备无法保存，请勿关闭游戏');return false}}
function options(){S.setup(data.opt);shell.classList.toggle('still',!data.opt.motion)}
options();
const glyphs={
book:'<path d="M12 6Q8 3 2 4V19Q8 18 12 21Q16 18 22 19V4Q16 3 12 6V21"/>',
rules:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2q-2 1-2 3m0 3h.01"/>',
back:'<path d="m15 5-7 7 7 7"/>',
cross:'<path d="M6 6l12 12M6 18 18 6"/>',
home:'<path d="m2 11 10-9 10 9m-18 0v10h6v-7h4v7h6V11"/>',
arrow:'<path d="m9 5 7 7-7 7"/>',
undo:'<path d="M4 11h11a5 5 0 1 1 0 10h-4M9 5l-6 6 6 6"/>',
cups:'<path d="M6 4h12v4c0 5-2.5 8-6 8s-6-3-6-8ZM6 6H2q0 7 6 7M18 6h4q0 7-6 7m-4 3v4m-4 1h8"/>',
gear:'<path d="m10 2-.6 2.6-2 .9L5 4.2 2.5 8l2.1 1.8v4.4L2.5 16 5 20l2.5-1.4 2 .8.5 2.6h4l.6-2.6 2-.8L19 20l2.5-4-2.1-1.8V9.8L21.5 8 19 4.2l-2.5 1.3-2-.9L14 2Z"/><circle cx="12" cy="12" r="3.5"/>',
deck:'<path d="M4 8h12v14H4zM8 5h11v14M11 2h11v14"/><path d="m10 12 2 3-2 3-2-3Z"/>',
menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
check:'<path d="m3 12 6 6L21 5"/>',
search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
scroll:'<path d="M6 3h14q-3 0-3 4v11q0 3-3 3H5q-3 0-3-4h10q0 4 3 4M5 16V6q0-3 3-3m10 5h4q0-5-2-5M8 8h6m-6 4h5"/>',
sail:'<path d="M3 17q9 2 18 0l-3 4H6ZM12 3v12H4Zm3 3 5 9h-5Z"/>',
gem:'<path d="m12 2 7 10-7 10-7-10Z" fill="currentColor" stroke="none"/>',
};
function icon(k,size=22){return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+glyphs[k]+'</svg>'}
const b=(a,body,cls='',attrs='')=>'<button class="'+cls+'" data-a="'+a+'" '+attrs+'>'+body+'</button>';
const ib=(a,i,title)=>b(a,icon(i),'ic','aria-label="'+title+'"');
const btn=(a,t,cls='')=>b(a,t,'btn '+cls);
function art(n,cls=''){let idx=n%25,k=n<75?5:4,cx=idx%k,cy=Math.floor(idx/k),f=['crew','magic','more','tribes'][Math.floor(n/25)],z=1.047;
let h=100/k,y=cy*h;if(f==='magic'&&cy===3)h=18.2;if(f==='magic'&&cy===4){y=78;h=22}
return '<span class="art '+cls+'" style="background-image:var(--'+f+');background-size:'+k*100*z+'% '+(10000*z/h)+'%;background-position:'+((cx+.5-.5/z)/(k-1/z)*100)+'% '+((y+h*(.5-.5/z))/(100-h/z)*100)+'%"></span>'}
const line=t=>'<div class="line">'+t+'</div>';
const mana=n=>'<span class="mana">'+n+'</span>';
const typeOf=c=>c.type==='unit'?(c.tribes.join(' / ')||'无类型随从'):labelType(c);
const rarity=c=>'<span class="scar r'+c.rarity+'">'+icon('gem',14)+(!printed(c)?'衍生':c.rawRarity==='FREE'?'基础':ranks[c.rarity])+'</span>';
function prose(c){return c.text.replace(/(嘲讽|战吼|连击|冲锋|圣盾|亡语|回合结束)/g,'<strong>$1</strong>')||'没有特殊效果。'}
const showStat=n=>n>=1000000?'∞':n;
// A variant can have a new cost or keywords without changing either printed number.
function statTone(c,key){
 const base=c.type==='unit'&&c.originalId&&C(c.originalId);
 return !base||c[key]===base[key]?'':c[key]>base[key]?'statUp':'statDown';
}
function stats(c){
 if(c.location||c.type==='location')return '<span class="stats wear"><i></i><i>'+(c.hp||c.durability)+'</i></span>';
 if(!c.hp&&!c.durability)return '';
 return '<span class="stats"><i class="'+statTone(c,'atk')+'">'+showStat(c.atk)+'</i><i class="'+statTone(c,'hp')+'">'+(c.hp||c.durability)+'</i></span>';
}
// Printed faces are flattened images. Cover only a changed die, in the same
// plane as the artwork, so its digits never drift during a drag or a reveal.
function handFace(c,withRules=true){
 const die=key=>{
   const tone=statTone(c,key);if(!tone)return '';
   const val=String(showStat(c[key])),wide=C(c.originalId)[key]>=10;
   return '<span aria-hidden="true" class="liveStat '+key+' '+tone+(wide?' wide':'')+'">'+
     '<svg viewBox="0 0 64 64"><text x="32" y="32" dy=".27em" font-size="'+(val.length>2?33:val.length>1?42:48)+'">'+val+'</text></svg></span>';
 };
 return face(c)+(withRules?ChoiceUI.rules(c):'')+die('atk')+die('hp');
}
function runeLabel(arr){return (arr||[]).map((n,i)=>n?['血','霜','邪'][i].repeat(n):'').join('')}
function modifier(c,discover=false){
 // Keep numeric changes to baked card faces. Gift text is needed only while choosing.
 const base=C(c.originalId)||c,labels=[c.cost!==base.cost?c.cost+'费':'',c.hp&&(c.atk!==base.atk||c.hp!==base.hp)?c.atk+'/'+c.hp:'',discover&&c.giftText].filter(Boolean);
 return labels.length?'<span class="change">'+labels.join(' · ')+'</span>':''
}
function plate(id,action,cls='',attribute=''){const c=C(id);
return b(action,'<div class="photo">'+artOf(c)+mana(c.cost)+stats(c)+'</div><div class="copy"><div class="spread"><h3>'+c.name+'</h3>'+rarity(c)+'</div><p>'+prose(c)+'</p><div class="kind">'+(c.hp?'随从 · ':'')+typeOf(c)+'</div></div>'+icon('arrow',16),'plate r'+c.rarity+' '+cls,'data-id="'+id+'" '+attribute)}
const section=(t,l,r)=>'<header>'+(l||ib('home','back','回到首页'))+'<h2>'+t+'</h2>'+(r||'<span></span>')+'</header>';
const score=()=>win()+' 胜　'+loss()+' 负'+(count()-win()-loss()?'　'+(count()-win()-loss())+' 平':'');
function newRun(job){
 if(!Ladder.admit()||run&&!run.closed)return;
 const old=run,offered=data.offered,wallet=data.ladder;
 data.offered=null;
 run={mode:'underground',job,enemyJobs:[],deck:[],choices:E.offer([],null,job),results:[],s:null,logs:[],stage:'draft',opponents:[]};
 wallet.coins-=Ladder.fee;
 if(!save()){
   wallet.coins+=Ladder.fee;run=data.run=old;data.offered=offered;return;
 }
 page('draft')
}
function page(v){
 if(v!=='home')Dashboard.stop();
 EntranceVoice.stop();ExpMotion.end();
 // Draft trails live outside main. Stop them when the player leaves the run.
 if(v==='home')for(const el of shell.querySelectorAll('.arFlare'))el.remove();
 PowerRead.finish();if(v!=='match')RivalPlanner.stop();endPress();clearTimeout(aiTimer);sel=null;swap=[];view=v;panels=[];layer.innerHTML='';fx.innerHTML='';S.scene(v==='match'?'battle':v==='home'?'home':'draft');draw()}
function draw(){
 main.className=view;
 if(view==='adventure')return Adventure.render();
 if(view==='tavern')return BGView.draw();
 if(view==='constructed')return Constructed.render();
 if(view==='arena'||view==='port'||view==='result')return Season.render();
 if(view==='home')home();if(view==='jobs')chooseJob();
 if(view==='draft')draft();

 if(view==='match')drawBattle();

}
function home(){
 const tabs=['传统对战','酒馆战棋','竞技模式','其他模式'];
 main.classList.remove('sunlit');
 main.innerHTML=tabs.map((title,i)=>i===0?b('constructed','<span>'+title+'</span>','lobbyTab enabled tab1','aria-label="传统对战"'):i===1?b('tavern','<span>'+title+'</span>','lobbyTab enabled tab2','aria-label="酒馆战棋"'):i===2?b('arena' ,'<span>'+title+'</span>','lobbyTab enabled tab3','aria-label="竞技模式"'):
   b('adventure','<span>'+title+'</span>','lobbyTab tab4 enabled','aria-label="其他模式"')).join('')+
   b('settings','<span>'+icon('gear',32)+'</span>','lobbyGear','aria-label="设置"');
 Dashboard.mount();
 const wood=new Image();
 wood.className='homeWood';wood.alt='';
 wood.onload=()=>{if(wood.isConnected)main.classList.add('sunlit')};
 main.prepend(wood);wood.src='Cards/HomeGold.png';
}
function rose(){return '<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="60" cy="60" r="36"/><circle cx="60" cy="60" r="41" stroke-dasharray="1 4"/>'+Array.from({length:8},(_,i)=>'<g transform="rotate('+45*i+' 60 60)"><path fill="currentColor" d="M60 '+(i%2?22:1)+' 68 51 60 42Z"/><path d="M60 '+(i%2?22:1)+' 52 51 60 42Z"/></g>').join('')+'<circle cx="60" cy="60" r="11"/><circle cx="60" cy="60" r="4" fill="currentColor"/></svg>'}
function draft(){return Season.draft()}
function pick(id,confirmed=false){
 if(view!=='draft'||run.stage!=='draft'||!run.choices.includes(id))return;
 const first=!run.deck.length;
 if(first&&!confirmed){panel('bundle:'+id);return}
 if(first){panels=[];modal()}
 const batch=first?E.bundle(id,run.job):[id];
 if(!batch.length||batch.length+run.deck.length>30)return;
 run.deck.push(...batch);S.fx('pick');
 if(run.deck.length===30){run.choices=[];run.stage='port';save();page('port')}
 else{run.choices=E.offer(run.deck,null,run.job);save();draft()}
}
let enemy,finish;
function archive(){if(run.archived)return;Ladder.pay(run,win());run.archived=true;data.stats.runs++;data.history.unshift({job:run.job,mode:'underground',coins:run.payout,w:win(),l:loss(),n:count(),id:run.deck[0],date:new Date().toLocaleDateString('zh-CN')});data.history=data.history.slice(0,50)}
function row(id,n=0,action='inspect:'+id){const c=C(id);return b(action,mana(c.cost)+(printed(c)&&!c.extraFace?'<img loading="lazy" class="art" alt="" src="'+localPrint(c,'A')+'">':artOf(c))+'<div><b>'+c.name+'</b><small>'+(c.playable?'':'仅图鉴 · ')+typeOf(c)+'</small></div>'+rarity(c)+(n?'<b>×'+n+'</b>':icon('arrow',15)),'listrow')}
function details(c){if(printed(c))return '<div class="facedetail">'+face(c)+'<div><h2>'+c.name+'</h2><div class="detailhead">'+rarity(c)+'　'+typeOf(c)+'</div><b class="gold">'+c.jobs.join(' / ')+'　·　'+(c.draft||'衍生牌')+(runeLabel(c.runes)?' · '+runeLabel(c.runes):'')+modifier(c)+'</b><p>'+(c.playable?prose(c):'此卡暂不加入选牌池。')+'</p>'+ruleLinks(c)+'</div></div>';return '<div class="facedetail tokenpage"><div class="tokenpicture">'+artOf(c)+mana(c.cost)+stats(c)+'</div><div><h2>'+c.name+'</h2>'+rarity(c)+'　'+typeOf(c)+modifier(c)+'<p>'+prose(c)+'</p>'+ruleLinks(c)+'</div></div>'}
function panel(a){
 if(panels.length)panels.at(-1).scroll=layer.querySelector('.sheetbody')?.scrollTop||0;
 panels.push({a,scroll:0});modal()
}
function close(){
 const wasQuit=panels.pop()?.a==='quit';
 modal();
 if(wasQuit)document.querySelector('[data-a="quit"]')?.focus({preventScroll:true});
 if(!panels.length&&isMatch())queueAI()
}
function modal(){
 const obj=panels.at(-1);
 const shelf=view==='constructed'&&main.querySelector('.ctBoard');
 if(shelf)shelf.inert=!!obj;
 if(!obj){layer.innerHTML='';return}
 clearTimeout(aiTimer);
 let [a,n]=obj.a.split(':'),title='',body='',bottom='',top='';
 switch(a){
 case 'ctDeck':case 'ctRank':case 'ctRelated':return Constructed.dialog(obj);
 case 'arenaPrizes':title='竞技场奖励';body=Season.prizes();break;
 case 'bundle':return Season.bundle(+n);
 case 'book':{
  title='卡牌图鉴 · '+E.library.length+' 张';
  const {type,rarity}=filter;
  const format={'狂野套牌':'狂野','标准套牌':'标准'}[filter.live];
  const list=E.library.filter(c=>(!filter.job||filter.job==='所有职业'||c.jobs.includes(filter.job))&&(format?c.formats?.includes(format):!filter.live||filter.live==='全部卡牌'||filter.live===c.draft)&&(rarity==='全部稀有度'||(c.rawRarity==='FREE'?'基础':ranks[c.rarity])===rarity)&&(type==='全部类型'||type==='随从'&&c.hp||type==='双类型'&&c.tribes.length===2||type==='无类型'&&c.hp&&!c.tribes.length||type===labelType(c)||c.tribes.includes(type)));
  const select=(k,values)=>'<select aria-label="'+values[0]+'" data-filter="'+k+'">'+values.map(t=>'<option '+(filter[k]===t?'selected':'')+'>'+t+'</option>').join('')+'</select>';
  top='<div class="row filters">'+select('live',['全部卡牌','传说主牌','常规选牌','仅组合附带','衍生与关联','梦境牌','示例','传统对战','狂野套牌','标准套牌'])+select('job',['所有职业','中立',...jobs])+select('type',['全部类型','随从','法术','英雄','地标','武器','英雄技能',...E.tribes,'双类型','无类型'])+select('rarity',['全部稀有度',...ranks,'基础'])+'<span>'+list.length+' 张</span>'+b('rules','特性大全','text')+'</div>';
  body=list.sort((a,b)=>Number(b.playable)-Number(a.playable)||a.cost-b.cost).map(c=>row(c.id)).join('')||'<p>没有同时符合这两个条件的牌。</p>';break}
 case 'inspect':title='卡牌详情';body=details(C(+n));break;
 case 'deck':case 'remain':{
   const rem=a==='remain', ids=rem?run.s.p[0].deck:run.deck;
   layer.innerHTML='<div class="shade"></div><div class="sheet panel-'+a+' arBook">'+Season.deckPanel(ids,rem)+ib('dismiss','cross','关闭')+'</div>';
   $('.sheetbody').scrollTop=obj.scroll;return
 }
 case 'settings':case 'pause':return Constructed.settings(obj);
 case 'memory':
   title='电脑对手';
   body=b('toggle:learn','学习我的打法<span class="switch '+(data.opt.learn?'on':'')+'"></span>','setting','role="switch" aria-checked="'+data.opt.learn+'"')+
     '<p>对手会根据你的攻击选择、场上随从数和高血量嘲讽调整战术。统计只保存在本机。</p><p class="memorySummary" aria-live="polite">'+ArenaMemory.summary(data)+'</p>';
   bottom='<div class="row">'+(data.arenaMemory?btn('forget','清除打法记录','danger'):'')+btn('close','完成','primary')+'</div>';break;
 case 'forget':
   title='清除打法记录？';body='<p>对手会忘记之前观察到的打法。当前对局和战绩都会保留。</p>';
   bottom='<div class="row">'+btn('close','取消')+btn('yes:forget','确认清除','danger')+'</div>';break;
 case 'history':return Constructed.history(obj);
 case 'quit':{
   layer.innerHTML='<div class="shade arRetireShade"></div>'+
     '<section class="panel-quit arRetirePrompt" role="alertdialog" aria-modal="true" aria-labelledby="retireTitle" aria-describedby="retireMessage">'+
     '<h2 id="retireTitle">放弃？</h2><p id="retireMessage">确定要结束当前游戏，并领取相应奖励？</p>'+
     b('yes:quit','<span>确定放弃</span>','retireYes')+b('close','<span>取消</span>','retireNo')+'</section>';
   const [yes,no]=layer.querySelectorAll('button');
   // Focus Cancel first so Enter can never inadvertently end a run.
   no.focus({preventScroll:true});
   layer.lastElementChild.onpointerdown=e=>{if(!e.target.closest('button'))e.preventDefault()};
   layer.lastElementChild.onkeydown=e=>{
     if(e.key==='Tab'){e.preventDefault();(document.activeElement===yes?no:yes).focus({preventScroll:true})}
   };
   return
 }
 case 'who':{const pl=run.s.p[+n];title=pl.job+' · '+(+n?'对手':'我的英雄');body=heroPanel(pl.job,pl)+statusInfo(pl,true);break}
 case 'state':{const u=E.entity(run.s,+n);title='场上状态';body=unitState(u)+details(C(u.id));break}
 case 'status':{title='任务与持续效果';body=statusInfo(run.s.p[+n]);break}
 case 'class':title=jobs[+n];body=heroPanel(jobs[+n]);break;
 case 'heroes':title='职业和英雄技能';body=jobs.map((j,i)=>b('class:'+i,'<span class="jobmini">'+heroImage(j)+'</span><b>'+j+'</b><span>'+E.skillFor(j).name+'</span>'+icon('arrow',16),'listrow')).join('');break;

 }
 layer.innerHTML='<div class="shade"></div><div class="sheet panel-'+a+'">'+section(title,panels.length>1?ib('close','back','返回'):'<span></span>',ib('dismiss','cross','关闭'))+top+'<div class="sheetbody">'+body+'</div>'+ (bottom?'<footer>'+bottom+'</footer>':'')+'</div>';
 $('.sheetbody').scrollTop=obj.scroll
}
document.addEventListener('change',ev=>{const k=ev.target.dataset.filter;if(k){filter[k]=ev.target.value;panels.at(-1).scroll=0;modal()}});
function click(a){
 if(!a||a==='noop')return;
 const [cmd,val]=a.split(':'),v=+val;
 if(['state','status','inspect','who','class'].includes(cmd))return;
 if(cmd!=='pick'&&cmd!=='target')S.fx('tap');
 if(cmd==='tavern')return BGView.enter();
 if(cmd==='adventure')return Adventure.open();
 if(view==='adventure'&&cmd.startsWith('av'))return Adventure.action(cmd,val);
 if(cmd==='constructed')return Constructed.open();
 if(view==='constructed'&&cmd.startsWith('ct'))return Constructed.action(cmd,val);
 if(ruleAction(a))return;
 if(['arenaPrizes','memory','forget','pause','deck','settings','book','history','quit','remain','heroes'].includes(cmd)){if(cmd==='book')filter={type:'全部类型',rarity:'全部稀有度'};panel(a);return}
 switch(cmd){
 case 'close':close();break;
 case 'dismiss':panels.splice(1);close();break;
 case 'toggle':{
   if(!['fx','music','learn','haptics'].includes(val))return;
   const button=layer.querySelector('[data-a="toggle:'+val+'"]');
   if(!button)return;
   data.opt[val]=!data.opt[val];options();save();
   // Preserve keyboard focus and scroll position while the thumb moves.
   button.setAttribute('aria-checked',String(data.opt[val]));
   button.querySelector('.switch').classList.toggle('on',data.opt[val]);
   if(val==='learn')layer.querySelector('.memorySummary').textContent=ArenaMemory.summary(data);
   if(val==='haptics')arenaPulse('grab');
   break;
 }
 case 'record':{
   const obj=panels.at(-1);
   if(obj?.a==='history'&&['传统对战','狂野','标准','竞技场'].includes(val)&&obj.recordMode!==val){
     obj.recordMode=val;obj.scroll=0;Constructed.history(obj);
   }
   break;
 }
 case 'surrender':
   if(isMatch()&&panels.at(-1)?.a==='pause')return ArenaFinale.concede();
   break;
 case 'home':
   if(run?.adventure||run?.constructed||isMatch()){
     if(!save())break;
     if(run.constructed||run.adventure)run=data.run;
   }else if(run?.archived){run.closed=true;save()}
   page('home');break;
 case 'job':if(view==='jobs'&&data.offered?.includes(jobs[v]))newRun(jobs[v]);break;
 case 'pick':pick(v);break;
 case 'takeTeam':if(panels.at(-1)?.a==='bundle:'+v)pick(v,true);break;
 case 'arena':case 'new':Season.resume();break;
 case 'start':if(view==='port')Season.start();break;
 case 'next':if(view==='result')Season.start();break;
 case 'yes':if(val==='forget'){delete data.arenaMemory;save();close();say('已清除打法记录')}else if(val==='quit')Season.retire();break;
 default:battleInput(cmd,v);
 }
}
function cardPreview(c){
 return '<div class="recordPeek faceOnly">'+PlayHistory.cardView(c)+'</div>';
}
const holdTime=400;
let press=null,ignoreClick=0;
// Look-only surfaces never alter the modal stack. Keeping the source in
// place lets the same finger slide to scroll or drag after a long press.
function readAction(el){
 const [cmd,k]=(el.dataset.a||'').split(':'),i=+k;
 switch(cmd){
  case 'ctCard':case 'ctDrop':case 'inspect':case 'pick':return C(i)?()=>cardPreview(C(i)):null;
  case 'swap':case 'discover':{
   const id=cmd==='swap'?run?.s?.p[0].hand[i]:run?.s?.choice?.ids[i];
   if(cmd==='discover'&&C(id)&&!printed(C(id)))return ()=>'<div class="recordPeek faceOnly"><div class="recordFace">'+choiceFace(C(id))+'</div></div>';
   return C(id)?()=>cardPreview(C(id)):null
  }
  case 'class':return jobs[i]?()=>heroPanel(jobs[i]):null;
  case 'status':{
    if(!run?.s||el.classList.contains('quest'))return null; // PowerRead handles the exact quest under the finger.
    const pl=run.s.p[i];
    if(pl)return ()=>statusInfo(pl);
    return null
  }
  default:return null
 }
}
document.addEventListener('pointerdown',e=>{
 if(view==='tavern')return;
 S.unlock();const el=e.target.closest('button');
 if(!el||busy||!e.isPrimary||e.button!==0||Date.now()<ignoreClick)return;
 endPress();
 const get=readAction(el);
 if(!get)return;
 const watch=press={id:e.pointerId,x:e.clientX,y:e.clientY,el};
 watch.time=setTimeout(()=>{
   if(press!==watch||!el.isConnected||busy)return;
   const overlay=document.createElement('aside');
   overlay.className='holdPreview';overlay.setAttribute('role','tooltip');
   overlay.innerHTML='<div>'+get()+'</div>';
   shell.append(overlay);watch.overlay=overlay;
 },holdTime)
});
function endPress(e){
 if(!press||e?.pointerId!=null&&press.id!==e.pointerId)return;
 if(press.overlay){press.overlay.remove();ignoreClick=Date.now()+210}
 clearTimeout(press.time);press=null
}
document.addEventListener('pointermove',e=>{
 if(press&&Math.hypot(press.x-e.clientX,press.y-e.clientY)>10)endPress(e)
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,endPress);
window.addEventListener('blur',endPress);
document.addEventListener('scroll',()=>endPress(),true);
document.addEventListener('contextmenu',e=>{if(e.target.closest('.cbPrompt input,.cbPrompt textarea'))return;e.preventDefault();if(e.pointerType==='touch'||press||drag)return;if(sel&&isMatch()&&!busy&&!panels.length&&!drag?.moving)battleInput('cancel')});
document.addEventListener('click',e=>{
 S.unlock();if(Date.now()<ignoreClick)return;
 if(busy){
   // A tap changes only the fan. Keep the visible index until render,
   // even when an earlier play has already shifted the rules' hand.
   if(!panels.length&&isMatch()&&!sel&&!run.s.choice){
     const card=e.target.closest('.handcard:not(.incoming,.handGone)');
     if(card)HandUI.tap(+card.dataset.a.split(':')[1])
   }
   return
 }
 if(e.target.matches('.shade')){close();return}
 const el=e.target.closest('button');
 if(el){click(el.dataset.a);return}
 if(!panels.length&&sel&&isMatch())battleInput('cancel');
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!busy){if(view==='adventure'&&!panels.length)return Adventure.action('avBack');if(view==='tavern')return BGView.back();if(panels.length)close();else if(view==='constructed'&&Collection.active())Collection.back();else if(sel)battleInput('cancel');else if(isMatch())panel('pause');else if(run?.constructed)click('home');else page('home')}});
