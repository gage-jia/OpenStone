// Personal offline adventure library. Routes contain stable card codes, never DOM state.
globalThis.Adventure=(()=>{
 'use strict';
 const {modes=[]}=/*ADVENTURE_DATA*/{};
 const catalog=new Map(modes.map(md=>[md.id,md]));
 const order=[...catalog.keys()].sort((a,b)=>b-a);
 const cl=['战士','牧师','德鲁伊','恶魔猎手','术士','圣骑士','潜行者','猎人','萨满祭司','法师'];
 const classic=['法师','猎人','战士','圣骑士','牧师','潜行者','萨满祭司','德鲁伊','术士','恶魔猎手','德鲁伊'];
 const badges=[11,1,3,8,11,3,5,8,2,7,4,7,10,10,8,1,11];
 const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const btn=(a,label,css,inside='')=>b('av'+a,inside,css,'aria-label="'+esc(label)+'"');
 const plate=(a,label,css='')=>btn(a,label,'avPlate '+css,esc(label));
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 function shuffled(seq){const a=seq.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 const uniq=a=>[...new Set(a)],card=k=>E.byCode(k),getMode=id=>catalog.get(id),portraitNum=j=>heroData[j]?.num||'08';
 const byJob=(j,type='Hero')=>'Cards/'+type+portraitNum(j)+'.png';
 const image=(src,css='')=>'<img draggable="false" alt="" class="'+css+'" src="'+esc(src)+'">';
 const cn='晨拥',longName=x=>x===cn?'瓦尔登':x;

 const difficulty=n=>[1,2,3,4,10,11,12].includes(n);
 let screen='index',mid=16,m,route=null,overlay='',pos=0,pickStart=0,zone=1,power=0,
   roster=[],inspectCode='',prev='',scrolled=0,playPuzzle=null,keepsake=0;
 const completed=()=>data.adventureFlags??={};
 const fight=r=>getMode(r.mid).fights[r.track[r.index]];
 const keys=a=>a.map(k=>{const c=card(k);if(!c?.playable)throw Error('无法载入 '+k);return c.id});
 const starters=()=>m.starts.filter(x=>x.hero===roster[pos].name);
 const deckChoices=()=>[...(data.userDecks||[]).filter(d=>!DeckBook.check(d)),...CONSTRUCTED.狂野.decks];
 function open(){
   if(!modes.length)return say('请先配置本机冒险资料');
   m=getMode(data.adventureMode)||getMode(16)||modes[0];mid=m.id;
   // A retired route must not hide a valid trip or reopen a missing mode.
   if(data.adventureRun&&!getMode(data.adventureRun.adventure?.route?.mid))data.adventureRun=null;
   if(data.adventureTrip&&!getMode(data.adventureTrip.mid))data.adventureTrip=null;
   data.adventureMode=mid;
   screen='index';overlay='';route=null;scrolled=0;page('adventure');
 }
 function groups(a){
   if(a.starts.length)return uniq(a.starts.map(x=>x.hero)).map(name=>({name,job:a.starts.find(x=>x.hero===name).job,portrait:a.starts.find(x=>x.hero===name).portrait})).concat(a.fights.some(x=>x.last)?[{name:'终局挑战',last:true,job:a.id===7?'萨满祭司':'法师'}]:[]);
   return uniq(a.fights.map(x=>x.group)).map((name,i)=>{
     const first=a.fights.find(x=>x.group===name);
     const job=a.id===16?cl[i]:a.id===15?classic[i]:a.id===8?['潜行者','法师','战士','牧师'][i]:first.own?.length?first.job:jobs[(a.id*3+i)%jobs.length];
     return {name,job}
   })
 }
 function choose(){
   roster=groups(m);pos=0;screen='heroes';overlay='';
   if(roster.length===1)return select(0);
   render()
 }
 function select(i){
   if(!roster[i])return;
   const saved=data.adventureRun?.adventure?.route||data.adventureTrip;
   if(saved?.mid===mid&&saved.pos===i)return resume();
   pos=i;pickStart=power=keepsake=0;zone=1;
   if(m.starts.length&&!roster[i].last){screen='config';return render()}
   const f=m.fights;const track=f.map((x,j)=>roster[i].last?x.last?j:-1:x.group===roster[i].name?j:-1).filter(j=>j>=0);
   ready(track)
 }
 function ready(track,more={}){
   if(!track.length)return say('此路线暂时没有遭遇');
   const key=mid+'-'+pos;
   route={mid,pos,key,track,index:0,heroic:false,self:0,variant:0,ally:0,job:roster[pos].job,extra:[],...more};
   if(!route.start){const last=data.adventureProgress?.[key];if(last&&track.includes(last))route.index=track.indexOf(last)}
   screen='ready';overlay='';render()
 }
 const artifacts=hero=>(m.items||[]).filter(x=>x.kind==='专属宝藏'&&x.hero===hero&&card(x.id)?.playable);
 function journey(){
   const a=starters()[pickStart],f=m.fights,track=[];
   const total=mid===10&&zone===5?12:8;
   for(let n=1;n<=total;n++){
     let all=f.map((x,j)=>j).filter(j=>!f[j].event&&!f[j].last);
     const eligible=all.filter(j=>{
       const x=f[j];if(track.includes(j))return false;
       if(mid===9)return x.enemy!==a.job;
       if(x.positions.length)return x.positions.includes('第'+zone+'章·第'+n+'战');
       return x.group.replace(/第|战| · 终局/g,'').split('、').some(k=>{const [lo,hi=lo]=k.split('–').map(Number);return n>=lo&&n<=hi})
     });
     if(!eligible.length)return say('缺少第'+n+'战的对手');
     track.push(pick(eligible));
   }
   const pool=Object.values(m.buckets[a.hero]||{}).flat().filter(k=>card(k)?.playable);
   const deck=a.cards.length?a.cards.slice():shuffled(uniq(pool)).slice(0,10);
   const treasure=artifacts(a.hero)[keepsake];
   if(treasure)deck.push(treasure.id);
   ready(track,{start:a.id,relics:[],heroName:a.hero,zone,job:a.job,portrait:a.portrait,skill:a.powers[power],shrine:a.shrine,base:deck,key:mid+'-'+a.id+'-'+zone});
 }
 const selfBuilt=(r,f)=>!f.own?.length||r.heroic&&r.mid===12;
 const currentDeck=r=>deckChoices()[r.self]||deckChoices()[0];
 function lists(r){
   const f=fight(r),a=getMode(r.mid),n=r.index+1;
   const valid=arr=>arr.filter(d=>r.heroic?!/^(普通(?!与)|剧情(?!与))/.test(d.t):!/^英雄(?!与)/.test(d.t));
   const own=valid(f.own),boss=valid(f.opp);
   const slot=r.mid===9?n<=2?0:n<=5?1:2:0;
   const op=boss[slot]||boss[0]||f.opp[0];
   const variant=f.variants[r.variant-1];
   const main=variant||own[r.ally]||own[0]||f.own[0];
   const built=!r.start&&!variant&&selfBuilt(r,f);
   const ownDeck=built?currentDeck(r):null;
   const ids=r.start?[...r.base,...r.extra]:built?ownDeck.main.flatMap(([k,n])=>Array(n).fill(k)):main.ids.slice();
   let enemies=op?.ids.slice()||[];
   if(op?.k==='候选池'||op?.k==='分战次'){
     const sizes=op.sizes||[],length=sizes[Math.min(sizes.length-1,slot===1?n-3:n-1)]||Math.min(30,enemies.length);
     if(!r.pool||r.pool.index!==r.index||r.pool.heroic!==r.heroic){
       let bag=shuffled(enemies);while(bag.length<length&&enemies.length)bag.push(...shuffled(enemies));
       r.pool={index:r.index,heroic:r.heroic,deck:bag.slice(0,length)};
     }
     enemies=r.pool.deck.slice()
   }
   if(f.name==='面具收集者')enemies=ids.slice();
   if(f.name.includes('拉法姆 · 换牌'))enemies=currentDeck(r).main.flatMap(([k,n])=>Array(n).fill(k));
   const fallback=!enemies.length&&f.name==='玛雅船长';
   if(fallback)enemies=CONSTRUCTED.狂野.decks.find(d=>d.cl==='潜行者').main.flatMap(([k,n])=>Array(n).fill(k));
   const heroJob=r.start?r.job:built?ownDeck.cl:variant?.job||f.job;
   return {ids,enemies,own,boss,ownDeck,main,heroJob,op,slot,fallback};
 }
 // The one source of truth for previews, a new battle and a restored journey.
 function build(r){
   const f=fight(r),v=lists(r),a=getMode(r.mid);
   const s=E.create(keys(v.ids),keys(v.enemies),{first:0,style:1,job:v.heroJob,enemyJob:f.enemy});
   s.constructed='狂野';
   for(const p of s.p){
     const d=p.side?null:v.ownDeck,side={};
     if(d)for(const [k,n,h] of d.side||[])if(card(k))(side[h]??=[]).push(...Array(n).fill(card(k).id));
     p.constructed={mode:'狂野',side,main:p.startingCards.slice()};
     if(d&&d.total===40)p.maxHp=p.hp=40
   }
   const custom=!!v.ownDeck||!!r.variant;
   const level=r.heroic?1:r.start&&r.index>=5&&r.mid<=7?1:0;
   const tier=r.start?Math.min(r.index+1,8):0;
   const plague=!!(r.mid===11&&f.hp[1]===300);
   const savedHP=plague&&data.plagueHealth?.[f.id+(r.heroic?'-H':'')];
   let bossPower=f.skills[level]||f.skills[0];
   const hp=[r.start?10+r.index*5:custom?s.p[0].hp:f.hp[0]||30,f.hp[1]||30];
   if(r.start&&!/灾祸领主/.test(f.name))hp[1]=Math.max(10,5+tier*5+(r.heroic?10:0));
   if(r.heroic&&!r.start&&!plague)hp[1]+=10;
   if(savedHP>0)hp[1]=savedHP;
   const phases=[];
   if(r.mid!==9)for(const [i,d] of v.boss.slice(1).entries()){
     const j=i+1,threshold=plague?Math.max(0,300-100*j):0;
     const skill=f.skills[j]||bossPower;
     if(plague&&hp[1]<=threshold){
       const q=s.p[1],deck=shuffled(keys(d.ids));
       q.startingCards=deck.slice();q.hand=deck.splice(0,4);q.deck=deck;bossPower=skill;continue
     }
     phases.push({hp:threshold,deck:keys(d.ids),power:skill})
   }
   if(r.mid===7&&f.last||r.mid===11&&f.last)for(const d of v.own.filter(d=>d!==v.main)){
     phases.push({side:0,hp:0,deck:keys(d.ids),power:f.powers[1]||f.powers[0]});
   }
   const spec={mode:r.mid,relics:r.relics||[],code:f.id,bossId:f.boss,powers:f.powers,skills:f.skills,heroic:r.heroic,playerPower:r.skill||(!custom&&f.powers[0])||'',bossPower,
     hp,armor:f.armor.map(x=>x||0),phases,noDeck:!v.enemies.length,playerId:custom?'':r.portrait||f.heroes[0]||'',playerWeapon:custom?'':f.weapons[0]||'',
     playerBoard:r.shrine?[r.shrine]:[],bossBoard:f.shrines[v.slot]?[f.shrines[v.slot]]:[],gifts:[{},{}],draws:[{},{}]};
   for(const d of f.grant)if(!/第二阶段/.test(d.t))d.ids.forEach((k,i)=>{if(d.times[i])(spec.gifts[d.side][d.times[i]]??=[]).push(card(k).id)});
   s.adventure=spec;E.adventureSetup(s,spec);if(plague)s.p[1].maxHp=300;
   const student=r.heroName?.split(' · ')[0]||(!custom&&f.hero?.split(/ → | \/ /)[0])||heroData[v.heroJob].name;
   const heroIndex=r.mid===16?r.pos:-1;
   for(const p of s.p){
     p.advName=p.side?f.name:student;
     p.advPortrait={heroIndex:p.side?heroSlot(f.name):heroIndex,code:p.side?f.boss:spec.playerId};
   }
   return {mode:'adventure',adventure:{route:JSON.parse(JSON.stringify(r)),boss:f.name},job:v.heroJob,deck:s.p[0].startingCards.slice(),
     stage:'match',results:[],opponents:[s.style],enemyJobs:[f.enemy],logs:[],choices:[],s};
 }
 function enter(next){
   run=next;save();page('match');
   if(run.s.phase==='battle')queueAI()
 }
 function start(){
   const f=fight(route);
   if(f.steps||f.event){data.adventureRun=null;save()}
   if(f.steps)return puzzle();
   if(f.event){overlay='event';return render()}
   let next;
   try{next=build(route)}catch(e){console.error(e);return say('对局未能载入 · '+e.message)}
   data.adventureTrip=null;overlay='';enter(next)
 }
 function restore(r){
   route=JSON.parse(JSON.stringify(r));mid=r.mid;m=getMode(mid);roster=groups(m);pos=r.pos;
   if(r.start){
     zone=r.zone;pickStart=Math.max(0,starters().findIndex(s=>s.id===r.start));
     power=Math.max(0,starters()[pickStart].powers.indexOf(r.skill));
     keepsake=Math.max(0,artifacts(r.heroName).findIndex(x=>r.base.includes(x.id)));
   }
   screen=r.reward?'loot':'ready';overlay='';playPuzzle=null
 }
 function resume(){
   const next=data.adventureRun;
   if(next?.s){restore(next.adventure.route);enter(next)}
   else if(data.adventureTrip){restore(data.adventureTrip);render()}
 }
 function finish(w){
   if(!run?.adventure)return;
   restore(run.adventure.route);
   const f=fight(route);
   if(mid===11&&f.hp[1]===300){
     const hp=data.plagueHealth??={},key=f.id+(route.heroic?'-H':'');
     if(w===0)delete hp[key];
     else hp[key]=Math.max(1,Math.min(hp[key]||300,run.s.p[1].hp));
   }
   data.adventureRun=null;run=data.run;
   if(w===0)advance();else{data.adventureTrip=route;save()}
   page('adventure');if(w!==0)say(w===1?'挑战失败，可重新挑战':'平局 · 重新挑战')
 }
 function advance(){
   const f=fight(route);completed()[f.id+(route.heroic?'-H':'')]=true;
   const progress=data.adventureProgress??={};const end=route.index+1>=route.track.length;
   if(end){
     if(route.start)completed()['tour-'+route.mid+'-'+route.pos]=true;
     delete progress[route.key];data.adventureTrip=null;screen='heroes';overlay='';say('此章节已完成');save();return}
   route.index++;route.variant=0;route.ally=0;route.pool=null;
   progress[route.key]=route.track[route.index];screen='ready';overlay='';
   if(route.start){
     const pool=m.buckets[route.heroName]||{};
     route.reward=shuffled(Object.entries(pool)).slice(0,3).map(([name,ids])=>({name,ids:shuffled(ids.filter(k=>card(k)?.playable)).slice(0,3)})).filter(v=>v.ids.length);
     // Store every roll before showing the choices. Closing the game cannot reroll them.
     route.pendingRewards=[];
     const wins=route.index;
     const kind=mid===9?([2,4].includes(wins)?'队友':''):[1,5].includes(wins)?'被动宝藏':[3,7,9,11].includes(wins)?'主动宝藏':'';
     if(kind){
       const items=m.items.filter(x=>x.kind===kind&&card(x.id)?.playable&&['通用',route.heroName].includes(x.hero))
         .filter(x=>kind!=='被动宝藏'||E.adventureRelics.includes(card(x.id).name)&&!route.relics.includes(card(x.id).name));
       const bonus=shuffled(items).slice(0,3).map(x=>({name:card(x.id).name,ids:[x.id],kind}));
       if(bonus.length)route.pendingRewards.push(bonus);
     }
     if((mid===10||mid===11)&&[2,5,9].includes(wins)){
       const events=m.fights.filter(x=>x.event);
       const host=events[wins===5&&events.length>1?1:0];
       if(host){
         const own=route.base.concat(route.extra);
         const shop=[{name:'招募',ids:[pick(Object.values(pool).flat().filter(k=>card(k)?.playable&&card(k).hp))],kind:host.name,stop:host.id},
            {name:'复制',ids:[pick(own)],kind:host.name,stop:host.id},{name:'移除',ids:[pick(own)],kind:host.name,stop:host.id,remove:true}].filter(d=>d.ids[0]);
         route.pendingRewards.push(shop);
       }
     }
     nextReward(false);
   }
   data.adventureTrip=route;save()
 }
 function nextReward(takeNext){
   if(takeNext||!route.reward?.length)route.reward=route.pendingRewards?.shift();
   if(route.reward?.length)screen='loot';
   else{delete route.reward;delete route.pendingRewards;screen='ready'}
 }
 function takeReward(i){
   if(screen!=='loot'||!route?.reward)return;
   const v=route.reward[i];
   if(!v&&i!==-1)return;
   if(route.reward[0].stop)completed()[route.reward[0].stop]=true;
   if(v?.remove){
     const k=v.ids[0],a=route.extra.includes(k)?route.extra:route.base;
     if(a.includes(k))a.splice(a.indexOf(k),1);
   }else if(v?.kind==='被动宝藏')route.relics.push(v.name);
   else if(v)route.extra.push(...v.ids);
   nextReward(true);data.adventureTrip=route;save();
 }
 function puzzle(){
   const f=fight(route),steps=f.steps.slice();
   const ids=shuffled(steps.map((_,i)=>i));
   if(ids.length>1&&ids.every((v,i)=>v===i))ids.push(ids.shift());
   playPuzzle={steps,ids,next:0,help:false};screen='puzzle';overlay='';render()
 }
 function solve(i){
   const p=playPuzzle;if(!p||p.steps[i]!==p.steps[p.next])return say('再想想这一步的时机');
   const right=p.ids.findIndex(j=>j===p.next),actual=p.ids.indexOf(i);
   if(right>=0&&actual>=0)p.ids[actual]=p.ids[right];
   p.ids.splice(right,1);p.next++;
   if(p.next===p.steps.length){playPuzzle=null;advance();say('解答正确')}render()
 }
 const rosterNames=['洛卡拉','泽瑞拉','古夫','库尔特鲁斯','塔姆辛','凯瑞尔','斯卡布斯','塔维什','布鲁坎','瓦尔登'];

 // A portrait window uses the supplied contact sheet without changing the source.
 const alias=['洛卡拉','泽瑞拉','古夫·符文图腾','库尔特鲁斯·陨烬','塔姆辛·罗姆','凯瑞尔·罗姆','斯卡布斯·刀油','塔维什·雷矛','布鲁坎','瓦尔登·晨拥'];
 function heroSlot(name){return Math.max(rosterNames.indexOf(name),alias.indexOf(name))}
 const localPortraits=new Map();
 function portraitCard(code,name){
   const c=card(code);
   if(!c||!c.adventureOnly)return c;
   const key=name||c.name;
   if(!localPortraits.has(key)){
     const matched=E.library.find(v=>['hero','unit'].includes(v.type)&&v.name===key);
     localPortraits.set(key,matched||null);
   }
   return localPortraits.get(key)||c;
 }
 function sprite(i,cls=''){
   const x=491+(i%5)*332,y=223+Math.floor(i/5)*401;
   return '<span class="avSprite '+cls+'" style="background-size:1111.3% 522%;background-position:'+x/23.26+'% '+y/9.53+'%"></span>'
 }
 function portraitArt(p){
   const {heroIndex:i,code}=p.advPortrait,c=portraitCard(code,p.advName);
   return i>=0?sprite(i,'art heroart'):c?artOf(c):heroImage(p.job)
 }
 function portrait(p){
   return '<div class="arch"><div>'+portraitArt(p)+'</div></div>'
 }
 const backButton=()=>btn('Back','返回','avBack');
 function frame(cls,inner){
   return '<section class="avFrame '+cls+'" aria-label="'+esc(m.name)+'">'+inner+backButton()+'<i class="avTopCover"></i><i class="avClockCover"></i></section>'
 }
 function index(){
   let links='';
   for(const n of order){
     const md=getMode(n),yes=mid===n;
     const done=md.fights.filter(f=>completed()[f.id]||completed()[f.id+'-H']).length;
     const picture=n===17?' avIce':n===16?' avFire':n===15?' avSky':'';
     const content=picture?'':image('Cards/Power'+String(badges[n-1]).padStart(2,'0')+'.png')+'<span>'+esc(md.name)+'</span><i>◆</i>';
     links+=btn('Mode:'+n,md.name,'avMode'+picture+(yes?' active':''),content);
     if(yes)links+=btn('Select','进入'+md.name,'avSub','<em>'+done+'/'+md.fights.length+'</em><span>'+esc(md.name)+'</span>');
   }
   const cast=uniq([...groups(m).map(g=>g.job),...m.fights.map(f=>f.enemy),...jobs].filter(Boolean)).slice(0,5);
   cast.push(cast.shift());
   const cover=mid===16?'':'<div class="avPoster avColor'+mid%5+'">'+cast.map(cl=>'<span>'+image(byJob(cl))+'</span>').join('')+
     '<h2>'+esc(m.name)+'</h2></div><h1 class="avTitle avTitleLeft">'+esc(m.name)+'</h1>';
   return frame('avIndex',cover+(mid===16?'':'<p class="avIntro">'+esc(m.about)+'</p>')+'<div class="avNav">'+links+'</div>'+
     btn('Select','选择','avSelect')+btn('Info','玩法说明','avInfo'))
 }
 function heroes(){
   const done=(i)=>{
     const t=roster[i];
     if(m.starts.length&&!t.last)return completed()['tour-'+mid+'-'+i]?1:0;
     return m.fights.filter(x=>(t.last?x.last:x.group===t.name)&&(completed()[x.id]||completed()[x.id+'-H'])).length;
   };
   if(mid===16){
     return frame('avHeroes',roster.map((r,i)=>btn('Hero:'+i,longName(r.name),'avMerc avM'+i,done(i)?'<i>'+done(i)+'/8</i>':'')).join(''))
   }
   const heading=mid===8?'选择谜题':m.starts.length||mid===15?'选择英雄':'选择章节';
   return frame('avHeroes','<h1 class="avTitle">'+heading+'</h1><div class="avRoster">'+roster.map((r,i)=>{
     const name=mid===9?r.job:r.name.replace(' · 含分支','').replace(/ · (法师|猎人|盗贼|潜行者|牧师|战士|圣骑士|德鲁伊|术士|萨满祭司).*$/,'');
     const portrait=portraitCard(r.portrait,name.split(' · ')[0]);
     return btn('Hero:'+i,name,'avRole',image(portrait?localPrint(portrait,'A'):byJob(r.job))+'<strong>'+esc(name)+'</strong>'+image(byJob(r.job,'Power'),'avRoleIcon')+(done(i)?'<i>✓ '+done(i)+'</i>':''))
   }).join('')+'</div>')
 }
 const box=(title,inside,foot='')=>'<section class="avBox" role="dialog" aria-label="'+esc(title)+'"><h2>'+esc(title)+'</h2><div class="avScroll">'+inside+'</div><footer>'+foot+'</footer></section>';
 const option=(a,t,selected=false)=>btn(a,t,'avOption'+(selected?' chosen':''),esc(t));
 function config(){
   const all=starters(),a=all[pickStart],max=mid===10?5:mid===11?4:0;
   const zones=mid===10?['银行','紫罗兰监狱','达拉然街道','下水道','肯瑞托城堡']:['鱼人之灾','疯狂之灾','死亡之灾','愤怒之灾'];
   let html=(max?'<h3>选择区域</h3><div class="avOptions">'+zones.map((z,i)=>option('Zone:'+(i+1),z,zone===i+1)).join('')+'</div>':'')+
    '<h3>'+(mid===9?'选择神龛':'起始牌组')+'</h3><div class="avOptions">'+all.map((s,i)=>option('Deck:'+i,s.name,i===pickStart)).join('')+'</div><p>'+esc(a.play)+'</p>';
   html+='<h3>英雄技能</h3><div class="avOptions">'+a.powers.map((k,i)=>option('Power:'+i,card(k)?.name||'职业技能',i===power)).join('')+'</div><p>'+esc(card(a.powers[power])?.text)+'</p>';
   const ts=artifacts(a.hero);
   if(ts.length)html+='<h3>专属宝藏</h3><div class="avOptions">'+ts.map(({id},i)=>option('Item:'+i,card(id).name,i===keepsake)).join('')+'</div><p>'+esc(card(ts[keepsake].id).text)+'</p>';
   return frame('avHeroes','<div class="avOpaque"></div>'+box(a.hero,html,plate('Back','返回')+plate('Journey','选择')))
 }
 function readyPage(){
   const f=fight(route),n=route.index,first=!n&&mid===16&&pos===0,real=!f.steps&&!f.event;
   const stand=heroSlot(f.name),art=portraitCard(f.boss,f.name),spr=stand>=0?sprite(stand):image(art?localPrint(art,'A'):byJob(f.enemy||route.job));
   const text=f.steps?f.play:f.story||f.play,summary=text.length>51?text.slice(0,50)+'…':text;
   const portrait=first?'':'<div class="avBoss">'+spr+'<strong class="'+(f.name.length>9?'avLong':'')+'">'+esc(f.name)+'</strong></div>';
   const labels=first?'':'<div class="avBio">'+esc(summary)+'</div>';
   const progress=btn('List','选择关卡','avProgress'+(first?' avFirst':''),'挑战 '+(n+1)+'/'+route.track.length);
   const options=difficulty(mid)?plate('Difficulty',route.heroic?'英雄难度':'普通难度','avDiff'):'';
   const decks=real?btn('Cards','查看套牌','avView'):btn('Info','查看玩法','avView avNewCaption','查看玩法');
   const title=mid===16?'':'<h1 class="avTitle">'+esc(m.name)+'</h1>';
   const badge=completed()[f.id+(route.heroic?'-H':'')]?'<span class="avWon">已通关</span>':'';
   return frame('avReady',title+progress+portrait+labels+badge+options+btn('Cards','牌库','avPile')+decks+btn('Start','开始','avStart')+
     (first?'':btn('Info','关卡提示','avHint','?'))+btn('Info',f.name+' · 玩法提示','avBossHit'))
 }
 function rewards(){
   const kind=route.reward[0]?.kind;
   return frame('avHeroes','<div class="avOpaque"></div>'+box(kind||'选择增补牌', '<div class="avRewards">'+route.reward.map((r,i)=>btn('Reward:'+i,r.name,'avReward','<b>'+esc(r.name)+'</b>'+r.ids.map(k=>'<span>'+image(localPrint(card(k),'A'))+esc(card(k).name)+'</span>').join('')+(kind?'<small>'+esc(card(r.ids[0]).text)+'</small>':''))).join('')+'</div>',plate('Back','稍后继续')+(kind?plate('Reward:-1','跳过'):'')))
 }
 function puzzlePage(){
   const p=playPuzzle,f=fight(route);
   return frame('avHeroes','<div class="avOpaque"></div>'+box(f.name+' · '+f.group,
    '<p>'+esc(f.story)+'　'+esc(f.hand)+'</p><h3>依次选择操作　'+p.next+'/'+p.steps.length+'</h3>'+
    (p.help?'<p>'+esc(f.play)+'</p>':'')+p.ids.map(i=>option('Solve:'+i,p.steps[i])).join(''),plate('Back','返回')+plate('Tip','提示')))
 }
 function ruleNote(c,full=false){
   if(!c.adventureOnly)return '';
   const kind=c.adventureRule||c.collectionRule;
   const note={
    practice:['演练',c.type==='spell'?'演练时改为获得一张同费法术。没有候选时改为补一张低费随从。':'演练时改为随机获得一张职业牌。'],
    inactive:['待接入','当前仅保留技能说明。'],
    unknown:['基础','保留基础属性和已识别关键词，特殊文字尚未完整执行。'],
    partial:['部分','仅部分效果可触发，后续步骤或条件可能有差异。']
   }[kind];
   if(!note)return '';
   return full?'<small>'+note[1]+'</small>':'<em>'+note[0]+'</em>'
 }
 function miniList(ids){
   const counts=new Map();
   for(const k of ids)counts.set(k,(counts.get(k)||0)+1);
   return '<div class="avMiniList">'+[...counts].sort(([a],[b])=>card(a).cost-card(b).cost).map(([k,n])=>btn('Zoom:'+k,card(k).name,'avMini',face(card(k))+ruleNote(card(k))+'<span>×'+n+'</span>')).join('')+'</div>'
 }
 function modalContent(){
   const f=route&&fight(route),close=plate('Close','返回');
   if(overlay==='event'){
     return box(f.name,'<p>'+esc(f.play)+'</p><p>'+esc(f.note||f.draw)+'</p>',close+plate('Advance','读完本节'))
   }
   if(overlay==='info')return box(f?.name||m.name,'<p>'+esc(m.guide)+'</p>'+(f?'<h3>本关提示</h3><p>'+esc(f.play)+'</p><p>'+esc(f.note)+'</p><p>'+esc(f.draw)+'</p>':'')+
     '<p class="avNotice">本机演练使用已收录牌表。缺牌按现有记录出战，部分剧情、特殊胜利条件与技能按通用规则处理。谜题按参考步骤排序。</p>',close);
   if(overlay==='list')return box('选择关卡','<div class="avOptions">'+route.track.map((k,i)=>{
     const ff=m.fights[k];return route.start&&i!==route.index?'<span class="avLocked">'+(i+1)+' · '+esc(ff.name)+'</span>':option('Stage:'+i,(completed()[ff.id]?'✓ ':'')+(i+1)+' · '+ff.name,i===route.index)
   }).join('')+'</div>',close);
   if(overlay==='zoom')return '<button data-a="avUnzoom" class="avZoom" aria-label="关闭卡牌预览">'+face(card(inspectCode))+ruleNote(card(inspectCode),true)+'</button>';
   if(overlay==='custom')return box('选择出战套牌','<div class="avOptions">'+deckChoices().map((d,i)=>option('Custom:'+i,d.cl+' · '+d.name,i===route.self)).join('')+'</div>',close);
   const v=lists(route);
   let vars='';
   if(f.variants.length&&!route.heroic)vars='<div class="avOptions">'+option('Variant:0','自选套牌',!route.variant)+f.variants.map((d,i)=>option('Variant:'+(i+1),d.t,route.variant===i+1)).join('')+'</div>';
   if(v.own.length>1)vars+='<div class="avOptions">'+v.own.map((d,i)=>option('Ally:'+i,d.t,i===route.ally)).join('')+'</div>';
   if(v.ownDeck||f.name.includes('拉法姆 · 换牌'))vars+=plate('CustomList','换套牌 · '+esc(currentDeck(route).name),'avChange');
   const deck=(t,ids,note)=>'<h3>'+esc(t)+'　'+ids.length+' 张</h3>'+(note?'<p>'+esc(note)+'</p>':'')+miniList(ids);
   const enemyInfo=v.fallback?'首领牌表未公开，使用本机潜行者套牌演练。':v.op?.k==='候选池'?'已从候选池抽取本关的牌。':!v.enemies.length?'本关由首领技能驱动，没有常规牌库。':v.op?.note;
   const relics=route.relics?.length?'<h3>被动宝藏</h3><p>'+route.relics.map(esc).join('　·　')+'</p>':'';
   const hp=mid===11&&f.hp[1]===300?'<p>灾祸领主剩余生命　'+(data.plagueHealth?.[f.id+(route.heroic?'-H':'')]||300)+' / 300</p>':'';
   return box('查看套牌',vars+relics+hp+deck('我方 · '+v.heroJob,v.ids,v.main?.note)+deck('对手 · '+f.name,v.enemies,enemyInfo)+
     (v.boss.length>1&&mid!==9?v.boss.slice(1).map(d=>deck(d.t,d.ids,d.note)).join(''):''),close+plate('Info','本关提示'))
 }
 function render(){
   if(view!=='adventure')return;
   if(overlay){
     let layerEl=main.querySelector('.avShade');
     if(!layerEl){
       const frame=main.querySelector('.avFrame');
       if(frame)frame.inert=true;
       layerEl=document.createElement('div');layerEl.className='avShade';main.append(layerEl)
     }
     layerEl.innerHTML=modalContent();if(scrolled&&overlay==='cards'){layerEl.querySelector('.avScroll').scrollTop=scrolled;scrolled=0}
     return
   }
   main.innerHTML=screen==='index'?index():screen==='heroes'?heroes():screen==='config'?config():screen==='loot'?rewards():screen==='puzzle'?puzzlePage():readyPage();
   const nav=main.querySelector('.avNav');
   if(nav){const t=nav.querySelector('.active');nav.scrollTop=Math.max(0,t.offsetTop-nav.clientHeight*.285)}
 }
 function back(){
   if(overlay==='zoom'){overlay='cards';return render()}
   if(overlay==='custom'){overlay='cards';return render()}
   if(overlay){
     overlay='';main.querySelector('.avShade')?.remove();
     const frame=main.querySelector('.avFrame');if(frame)frame.inert=false;
     return
   }
   if(screen==='index')return page('home');
   if(screen==='puzzle'){screen='ready';return render()}
   if(screen==='loot'){screen='index';route=null;return render()}
   if(screen==='ready'&&route?.start)screen='config';
   else if(screen==='heroes'||roster.length===1)screen='index';
   else screen='heroes';
   route=null;render()
 }
 function action(cmd,val){
   document.getElementById('message')?.classList.remove('show');
   const i=+val;
   switch(cmd){
   case 'avBack':case 'avClose':case 'avUnzoom':return back();
   case 'avMode':if(!getMode(i))return;if(mid===i)return choose();mid=i;m=getMode(mid);data.adventureMode=mid;save();break;
   case 'avSelect':return choose();
   case 'avHero':return select(i);
   case 'avDeck':pickStart=i;break;
   case 'avZone':zone=i;break;
   case 'avPower':power=i;break;
   case 'avItem':keepsake=i;break;
   case 'avJourney':return journey();
   case 'avDifficulty':route.heroic=!route.heroic;route.variant=route.ally=0;break;
   case 'avStage':route.index=i;route.ally=route.variant=0;overlay='';break;
   case 'avCards':overlay=fight(route).steps||fight(route).event?'info':'cards';break;
   case 'avInfo':overlay='info';break;
   case 'avList':overlay='list';break;
   case 'avVariant':route.variant=i;break;
   case 'avAlly':route.ally=i;break;
   case 'avZoom':scrolled=main.querySelector('.avScroll').scrollTop;inspectCode=val;overlay='zoom';break;
   case 'avCustomList':overlay='custom';break;
   case 'avCustom':route.self=i;overlay='cards';break;
   case 'avStart':return start();
   case 'avTip':playPuzzle.help=!playPuzzle.help;break;
   case 'avSolve':return solve(i);
   case 'avAdvance':advance();break;
   case 'avReward':takeReward(i);break;
   default:return
   }
   render()
 }
 return {open,action,render,finish,portrait,portraitArt}
})();
