// 战斗只操作场面副本。手牌、使命、明确标明「永久」的效果回写招募阶段。
globalThis.BGFight = (() => {
  'use strict';
  const copy = x => JSON.parse(JSON.stringify(x));
  const scale = u => u.golden ? 2 : 1;
  const plus = (o,k,n=1) => o[k]=(o[k]||0)+n;
  const keys = ['taunt','shield','windfury','reborn','sturdy','venom'];
  const wanted = ['BG33_811','BG33_812','BG33_813','BG33_814','BG33_815'];
  const prayers = ['BG37_890','BG37_891','BG37_892','BG37_893'];
  const gifts = {
    BG20_101:'BG20_GEM', BG35_432:'BG20_GEM_Taunt', BG32_336:'BG32_337',
    BG32_891:'BG28_886', BG33_809:'BG33_817', BG35_881:'BG35_911', BG35_143:'BG35_149',
    BG36_854:'BG36_624', BG36_731:'BG36_880', BG37_016:prayers, BG37_304:'BG28_814',
    BG32_820:'BG28_168', BG33_821:wanted, BG33_822:wanted, BG34_694:'BG34_888',
    BG37_514:'BG36_305', BG37_521:'BG36_305', BG37_327:'BG37_320', BG34_Giant_204:'BG28_810',
    BG37_Giant_302:'BG37_320', BG34_PreMadeChamp_031:'BGS_123', BG37_Giant_535:'BG36_303',
    BG37_Giant_830:'BG37_894', BG37_Giant_400:'BG37_311',
    BG37_Giant_816:['BG20_GEM_Taunt','BG20_GEM_DivineShield','BG20_GEM_Reborn']
  };
  const avenge = {
    BG37_054:3, BG37_323:3, BG31_835:4, BG37_510:4, BG34_Giant_305:5,
    BG34_Giant_598:4, BG34_Giant_605:3, BG34_Giant_082:4, BG34_Giant_302:3,
    BG34_PreMadeChamp_031:3, BG37_Giant_303:3, BG31_HERO_802pt1:4, BG31_HERO_802pt7:4,
    BG31_HERO_811t7:1
  };
  const missions = {
    BG30_103:1, BG35_814:1, BG37_400:1, BG36_763:30, BG37_008:5, BG37_037:8,
    BG37_042:15, BG37_180:5, BG37_863:15, BG37_886:8, BG37_324:40
  };
  function arena(s,left,right,record,tavern=false) {
    const players=[left[0],right[0]], frames=[], sides=[], originals=new Map(), marks=new WeakMap();
    const recruits = globalThis.BGRecruit, powers = globalThis.BGPowers;
    const id=u=>u ? BG.base(u) : '', card=u=>BG.card(u)||{}, is=(u,r)=>!!u && BG.is(u,r);
    const pick=arr=>arr.length ? BG.pick(s,arr) : null;
    const some=(arr,n)=>arr.length ? BG.sample(s,arr,Math.min(n,arr.length)) : [];
    const info=u=>{if(!marks.has(u)) marks.set(u,{}); return marks.get(u);};
    const root=u=>tavern ? u : originals.get(u.uid);
    const alive=b=>b.board.filter(x=>x.hp>0);
    const others=(b,u)=>alive(b).filter(x=>x!==u);
    const across=b=>sides[1-b.index];
    const has=(b,n)=>powers?.has?.(b.p,n)??BG.power(b.p)?.name===n;
    const item=(b,k)=>b.p.heroData.trinkets?.includes(k);
    const dark=(u,n)=>u.data.dark?.includes('BG36_MidGameEffect_000t'+n);
    const untyped=u=>card(u).race?.includes('无类型')&&!u.data.all;
    const charge=u=>{
      if(u.shield && dark(u,15))info(u).layers=2;
      if(hasText(u,'潜行'))u.stealth=true;
    };
    const top=(arr,key)=>pick(arr.filter(u=>u[key]===Math.max(...arr.map(x=>x[key]))));
    const adjacent=(b,u)=>{const i=b.board.indexOf(u); return i<0?[]:[b.board[i-1],b.board[i+1]].filter(v=>v?.hp>0);};
    const minions=p=>p.hand.filter(u=>card(u).type==='随从'&&!info(u).borrowed);
    // The unit comes back to the hand after combat. It cannot be pulled twice.
    function borrow(b,u,place,shield=false) {
      if(!u || info(u).borrowed)return;
      const v=clone(u);
      if(shield)v.shield=true;
      originals.set(v.uid,u);
      if(place(v) && !tavern)info(u).borrowed=true;
    }
    const hasText=(u,str)=>(card(u).text||'').includes(str);
    const innateRattle=u=>hasText(u,'亡语：')||hasText(u,'亡语，');
    const rattles=u=>u && (innateRattle(u) ||
      info(u).stored?.length || info(u).pig || info(u).ice || info(u).earth || info(u).legacy || info(u).nightmare || u.data.skeleton ||
      u.data.ship?.亡 || [...(u.data.magnets||[]),...(u.data.parts||[]),...(u.data.dark||[])].some(innateRattle));
    const globalUnit=(p,u)=>{if (u) recruits?.global?.(s,p,u);};
    const amount=(p,a,h)=>{plus(p.flags,'gemA',a);plus(p.flags,'gemH',h);};
    const spellBoost=(p,a,h)=>{plus(p.flags,'spellA',a);plus(p.flags,'spellH',h);};
    const bump=(u,key,n=1)=>{const r=root(u); if(r && r!==u) plus(r.data,key,n);return plus(u.data,key,n);};
    const unit=(k,gold=false)=>BG.unit(s,gold && card(k).gold || k);
    const clone=u=>{const v=copy(u); v.uid=unit(u.id).uid; v.copies=0; return v;};
    const setStats=(u,a,h)=>{u.atk=a; u.maxHp=u.hp=h;return u;};
    const token=(k,a,h)=>setStats(unit(k),a,h);
    const get=(p,k,n=1)=>{let u; for(let i=0;p && k && i<n && p.hand.length<10;i++)u=BG.give(s,p,Array.isArray(k)?pick(k):k); return u;};
    const pool=(p,pred,tier=6)=>BG.pool(s,p,tier).filter(k=>pred(k,card(k)));
    const random=(p,race)=>pick(pool(p,k=>is(k,race)));
    const tier=(p,n)=>pick(pool(p,(_,c)=>c.tier===n,n));
    const tavernSpell=p=>pick(BG.pool(s,p,p.tier,'酒馆法术'));
    const magnet=p=>pick(pool(p,k=>is(k,'机械') && hasText(k,'磁力')));
    function construct(p,selected) {
      const parts=selected||some(pool(p,k=>is(k,'亡灵') && !hasText(k,'战吼') && /嘲讽|复生|圣盾|风怒|烈毒|战斗开始时|进击：|亡语：/.test(card(k).text)),2);
      const u=unit('BG25_HERO_100pt');
      if(parts.length){
        u.data.parts=parts.slice();setStats(u,0,0);
        for(const part of parts){
          const v=unit(part);BG.buff(u,v.atk,v.hp);
          for(const k of [...keys,'poison','cleave'])if(v[k])u[k]=true;
        }
      }
      return u;
    }
    const deathPool=p=>pool(p,k=>hasText(k,'亡语：')||hasText(k,'亡语，'));
    function common(p) {
      const types=s.tribes.map(r=>({r,n:p.board.filter(u=>is(u,r)).length})).filter(v=>v.n);
      const t=top(types,'n');return t ? random(p,t.r) : pick(BG.pool(s,p,6));
    }
    // Match multi-tribe minions only once, rematching when that frees a type.
    function eachType(arr) {
      const assigned=new Map(),rows=some(arr,arr.length).map(u=>{
        const types=BG.tribes.filter(r=>is(u,r));
        return {u,ts:some(types,types.length)};
      });
      function place(row,seen) {
        for(const t of row.ts){
          if(seen.has(t))continue;
          seen.add(t);
          if(!assigned.has(t)||place(assigned.get(t),seen)){assigned.set(t,row);return true;}
        }
        return false;
      }
      for(const row of rows.sort((a,b)=>a.ts.length-b.ts.length))place(row,new Set());
      return [...assigned.values()].map(row=>row.u);
    }
    function side(index) {
      const p=players[index],board=tavern?p.board:copy(p.board);
      if(!tavern){
        p.heroData.lastDead=[];
        for(const u of p.board) originals.set(u.uid,u);
        for(const u of board)charge(u);
      }
      return sides[index]={index,p,board,cursor:0,aura:0,graves:[],aboms:[],awake:false,progress:0,kills:0};
    }
    side(0);
    if(!tavern) side(1);
    let events=0,depth=0;
    const snapshot=u=>({...u,data:copy(u.data)});
    function frame(kind,text,from,target,hits=[]) {
      if(!record || (frames.length>=320 && kind!=='end')) return;
      frames.push({kind,text,teams:sides.map(b=>b.p.i), boards:sides.map(b=>b.board.map(snapshot)),
        from:from?.uid??null,target:target?.uid??null,hits});
    }
    function recalc(b) {
      for(const u of [...b.board,...b.p.hand]) globalUnit(b.p,u);
    }
    function raceBuff(b,r,a,h=0) {
      const f=b.p.flags;
      if(r==='亡灵') plus(f,'undeadA',a);
      else {plus(f,'beastA',a);plus(f,'beastH',h);}
      recalc(b);
    }
    function growGod(b,a,h) {
      const god=b.p.god;
      if(!god)return;
      BG.buff(god,a,h);
      for(const x of alive(b))if(id(x)===id(god))BG.buff(x,a,h);
    }
    function retain(b,u) {
      if(tavern) return 0;
      let m=u.data.dark?.includes('BG36_MidGameEffect_000t50')?2:id(u)==='BG21_015'?scale(u):0;
      if(is(u,'龙')){
        for(const v of adjacent(b,u)) if(id(v)==='BG29_813')m=Math.max(m,scale(v));
        for(const v of alive(b)) if(id(v)==='BG34_Giant_314')m=Math.max(m,scale(v));
      }
      return m;
    }
    function buff(b,u,a=0,h=0,permanent=false) {
      if(!u || u.hp<=0 || (!a&&!h)) return;
      const r=root(u),m=r && u!==r ? Math.max(permanent?1:0,retain(b,u)) : 0;
      BG.buff(u,a,h);
      if(m) BG.buff(r,a*m,h*m);
      if(!tavern && (a>0||h>0)){
        if(is(u,'鱼人'))for(const x of minions(b.p))if(id(x)==='BG34_Giant_801')BG.buff(x,3*scale(x),2*scale(x));
        for(const v of others(b,u)){
          if(id(v)==='TB_BaconShop_HERO_29_Buddy')BG.buff(v,scale(v),scale(v));
          if(id(v)==='TB_BaconShop_HERO_39_Buddy' && h>0)BG.buff(v,0,h*scale(v));
        }
      }
      if(a>0 && !tavern){
        if(id(u)==='BG37_Giant_820') bump(u,'growth');
        for(const v of alive(b)){
          if(id(v)==='BG34_Giant_064') buff(b,u,0,3*scale(v));
          if(id(v)==='TB_BaconShop_HERO_52_Buddy') buff(b,u,0,scale(v),true);
        }
        if(id(u)==='BG35_814' && u.atk>=6) mission(b,u);
      }
    }
    function all(b,a,h,permanent=false) {for(const u of alive(b)) buff(b,u,a,h,permanent);}
    function keyword(b,u,k) {
      if(!u || !k || u.hp<=0 || u[k]) return;
      u[k]=true;
      if(k==='shield' && dark(u,15))info(u).layers=2;
      if(root(u) && retain(b,u)) root(u)[k]=true;
      if(tavern) return;
      for(const v of alive(b)) {
        const m=scale(v);
        switch(id(v)){
          case 'BG37_887':buff(b,v,3*m,4*m);break;
          case 'BG37_034':for(const x of others(b,v))gem(b,x,2*m);break;
          case 'BG37_886':mission(b,v);break;
          case 'BG37_888':all(b,6*m,6*m);break;
        }
      }
    }
    function gem(b,u,n,permanent=false,secondary=false) {
      if(!u || u.hp<=0) return;
      const p=b.p,f=p.flags;
      if(tavern) {BG.gem(s,p,u,n);return;}
      const a=((f.gemA||0)+1)*n,h=((f.gemH||0)+1)*n;
      buff(b,u,a,h,permanent);
      plus(u.data,'gemA',a);plus(u.data,'gemH',h);
      const r=root(u),m=Math.max(retain(b,u),permanent?1:0);
      if(m&&r){plus(r.data,'gemA',a*m);plus(r.data,'gemH',h*m);}
      for(const x of alive(b))if(id(x)==='BG37_Giant_811'){
        const d=x.data;
        if(d.sturdyTurn!==s.turn){d.sturdyTurn=s.turn;d.sturdy=0;}
        if(d.sturdy<3*scale(x)){d.sturdy+=Math.min(n,3*scale(x)-d.sturdy);keyword(b,u,'sturdy');}
      }
      if(id(u)==='BG37_037') mission(b,u,n);
      if(id(u)==='BG28_583'&&!secondary) for(let j=0;j<n*scale(u);j++) gem(b,pick(others(b,u)),1,false,true);
    }
    function mission(b,u,n=1) {
      const p=b.p,k=id(u),r=root(u),m=scale(u),threshold=missions[k];
      if(!threshold || u.data.done || r?.data.done) return;
      const progress=Math.min(threshold,(u.data.progress||0)+n);
      u.data.progress=progress;
      if(r) r.data.progress=progress;
      if(progress<threshold) return;
      u.data.done=true;
      if(r)r.data.done=true;
      switch(k){
        case 'BG30_103':for(let j=0;j<m;j++)BG.reward(s,p);break;
        case 'BG35_814':keyword(b,u,'shield');if(r)r.shield=true;break;
        case 'BG37_400':all(b,2*m,m,true);break;
        case 'BG36_763':get(p,'BG28_830',m);break;
        case 'BG37_008':for(let j=0;j<m;j++){const d=random(p,'恶魔');get(p,d&&card(d).gold);}break;
        case 'BG37_037':amount(p,2*m,2*m);break;
        case 'BG37_042':raceBuff(b,'亡灵',10*m);break;
        case 'BG37_180':for(let j=0;j<2*m;j++)get(p,magnet(p));break;
        case 'BG37_863':get(p,'BGS_Treasures_030',m);break;
        case 'BG37_886':get(p,'BG26_175',m);break;
        case 'BG37_324':for(let j=0;j<m;j++)get(p,tier(p,7));break;
      }
      frame('buff',card(u).name+' · 使命达成',u);
    }
    function overflow(b,u){
      for(const v of alive(b)){
        const m=scale(v);
        switch(id(v)){
          case 'BG37_039':buff(b,top(alive(b),'hp'),12*m,12*m);break;
          case 'BG30_129':all(b,3*m,2*m,true);break;
          case 'BG30_124':if(is(u,'亡灵'))buff(b,v,9*m,9*m,true);break;
        }
      }
    }
    function summon(b,u,pos=b.board.length,reason='召唤') {
      if(!u || ++events>1600) return null;
      const p=b.p;
      if(typeof u==='string') u=unit(u);
      if(tavern) return BG.summon(s,p,u,pos);
      if(b.board.length>=7){overflow(b,u);return null;}
      pos=Math.max(0,Math.min(pos,b.board.length));
      if(pos<b.cursor)b.cursor++;
      const before=alive(b);
      b.board.splice(pos,0,u);charge(u);
      if(item(b,'BG30_MagicItem_886') && plus(b,'fortify')<=5)keyword(b,u,'shield');
      if(item(b,'BG32_MagicItem_301') && is(u,'鱼人'))keyword(b,u,'shield');
      if(is(u,'野兽')){
        if(item(b,'BG35_MagicItem_701')){
          const a=1+(p.heroData.anklet||0);buff(b,u,a,a);
          plus(p.heroData,'anklet');
          for(const v of alive(b))if(is(v,'野兽'))buff(b,v,1,1);
        }
        if(item(b,'BG30_MagicItem_540'))buff(b,u,u.atk);
      }
      if(id(u)==='BG_TTN_401'){u.data.autoCounted=true;plus(p.count,'automaton');recalc(b);}
      else globalUnit(p,u);
      if(id(u)==='BG25_013') buff(b,u,b.graves.length*scale(u));
      if(b.aura && !info(u).aura) {buff(b,u,b.aura);info(u).aura=true;}
      if(has(b,'老树新芽')) {buff(b,u,1,2);keyword(b,u,'taunt');}
      for(const v of before){
        const m=scale(v);
        switch(id(v)){
          case 'BGS_071':if(is(u,'机械')){buff(b,v,2*m);keyword(b,v,'shield');}break;
          case 'BG26_802':if(is(u,'野兽'))buff(b,u,u.atk*m);break;
          case 'BG30_124':if(is(u,'亡灵'))buff(b,v,3*m,3*m,true);break;
          case 'BG34_PreMadeChamp_004':if(is(u,'野兽'))buff(b,u,(4+(v.data.growth||0))*m,(4+(v.data.growth||0))*m);break;
          case 'BG35_602':if(is(u,'野兽')){buff(b,u,(3+(v.data.growth||0))*m);bump(v,'growth');}break;
          case 'BG37_049':if(is(u,'畸变怪'))buff(b,u,(3+(p.count.discard||0))*m);break;
          case 'BG37_050':if(is(u,'畸变怪')){buff(b,v,2*m,m);growGod(b,2*m,m);}break;
          case 'BG34_322':if(plus(info(v),'summoned')<=3)buff(b,u,v.atk*(m+1),v.maxHp*(m+1));break;
          case 'BG34_Giant_595':case 'BG23_HERO_201_Buddy':buff(b,u,u.atk*m,u.hp*m);break;
          case 'BG22_HERO_305_Buddy':if(id(u)==='BG22_HERO_305t')buff(b,v,2*m,2*m,true);break;
          case 'TB_BaconShop_HERO_92_Buddy':if(card(u).tier===p.tier)all(b,m,m);break;
        }
      }
      if(b.board.length===7)for(const v of alive(b))if(id(v)==='BG37_400')mission(b,v);
      frame('summon',reason+' · '+card(u).name,null,u);
      return u;
    }
    const protoss=['BG31_HERO_802pt','BG31_HERO_802pt1','BG31_HERO_802pt4','BG31_HERO_802pt5','BG31_HERO_802pt7'];
    function hatch(b,pos) {
      const p=b.p,g=p.god;
      if(!g||b.awake||b.progress<(id(g)==='BGFYM_009'?3:4))return;
      b.awake=true; b.progress=0;
      const god=summon(b,clone(g),pos,'神明苏醒');
      if(god && item(b,'BG36_MagicItem_416'))keyword(b,god,'reborn');
      if(god && id(god)==='BGFYM_000'){
        // Distribute exactly the god's budget, including integer remainders.
        const targets=some(others(b,god),7),n=targets.length;
        targets.forEach((v,j)=>buff(b,v,Math.floor((god.atk*scale(god)+j)/n),Math.floor((god.hp*scale(god)+n-1-j)/n)));
        frame('buff','克苏恩 · 赐福',god);
      }
    }
    function special(b,k,m) {
      const p=b.p;
      if(gifts[k]) {get(p,gifts[k],m);return;}
      switch(k){
        case 'BG34_319':for(let i=0;i<m;i++)get(p,tier(p,6));break;
        case 'BG36_521':case 'BG37_Giant_230':recruits?.chest?.(s,p,m);break;
        case 'BG36_730':case 'BG37_Giant_304':plus(p.flags,'food730',3);if(m>1)plus(p.flags,'goldFood',3);break;
        case 'TB_BaconShop_HERO_18_Buddy':get(p,wanted,m);break;
      }
    }
    function cry(b,v){
      if(!v || !hasText(v,'战吼'))return;
      const p=b.p, old=p.board;
      try {
        p.board=b.board;
        const targets=BG.target(s,p,v);
        BG.cry(s,p,v,targets ? pick(targets):null);
      } finally {p.board=old;}
    }
    function rattle(b,u,pos,source=null) {
      if(!u || !rattles(u) || ++events>1600 || depth>=14) return;
      const p=b.p,foe=across(b),before=frames.length;
      let at=pos??Math.max(0,b.board.indexOf(u)+1);
      const spawn=(x,count=1)=>{let y;for(let i=0;i<count;i++){y=summon(b,x,at,'亡语');if(y)at++;}return y;};
      const near=()=>b.board.includes(u)?adjacent(b,u):[b.board[pos-1],b.board[pos]].filter(x=>x?.hp>0);
      const giveSummon=k=>{if(k){spawn(k);get(p,k);}};
      const volley=(t,n)=>{if(t)hit([[b,u,foe,t,n]],'亡语');};
      function effect(v,k=id(v),m=scale(v)) {
        if(++events>1600)return;
        switch(k) {
          case 'BG26_800':spawn('BG26_800t',2*m);break;
          case 'BG28_300':spawn('BG_ICC_026t',2*m);break;
          case 'BG29_611':spawn(unit('BG_BOT_312t',m===2));break;
          case 'BG19_010':spawn(unit('BG19_010t',m===2));break;
          case 'BG25_022':buff(b,pick(alive(b).filter(x=>is(x,'亡灵'))),m,2*m);break;
          case 'BG36_116':spawn('BGFYM_002t',m);all(b,m,0);break;
          case 'BG25_010':spawn('BG25_010t',m);break;
          case 'BG26_160':amount(p,m,0);break;
          case 'BG28_309':for(const x of some(others(b,u).filter(x=>is(x,'亡灵')&&!x.reborn),m))keyword(b,x,'reborn');break;
          case 'BG32_172':spawn(unit('BG_TTN_401',m===2));break;
          case 'BG34_856':plus(p.flags,'shop856',m);break;
          case 'BG36_113':growGod(b,2*m,m);break;
          case 'BG37_326':get(p,'BG28_897',2*m);break;
          case 'BG34_690':raceBuff(b,'亡灵',(tavern?6:3)*m);break;
          case 'BG37_051':for(let j=0;j<2*m;j++)spawn(token('BGFYM_002t',1+u.atk,1));break;
          case 'BG37_330':{const n=(2+(p.count.tavern||0))*m;spawn(token(m===1?'BG37_330t':'BG37_330_Gt',n,n));break;}
          case 'BGS_008':{const ids=deathPool(p);for(let j=0;j<2*m;j++)spawn(pick(ids));break;}
          case 'BGS_012':for(const x of b.graves.filter(x=>is(x,'机械')).slice(0,2*m))spawn(x.id);break;
          case 'BGS_121':for(let j=0;j<m;j++)get(p,random(p,'元素'));break;
          case 'BG23_318':if(source?.hp>0)kill(source,u,b);break;
          case 'BG26_148':for(let j=0;j<m;j++)get(p,magnet(p));break;
          case 'BG26_867':case 'BG34_Giant_608':for(const x of alive(b))if(is(x,'野猪人'))gem(b,x,3*m);break;
          case 'BG34_633':get(p,['WHELP_BLUE','WHELP_RED','WHELP_BLACK','WHELP_GREEN','WHELP_BRONZE'],m);break;
          case 'BGS_018':raceBuff(b,'野兽',6*m,6*m);break;
          case 'BG23_017':amount(p,m,m);break;
          case 'BG31_835':for(const x of minions(p))if(info(v).undead?.includes(x.uid))borrow(b,x,spawn);break;
          case 'BG37_014':for(const x of alive(b))if(is(x,'元素'))buff(b,x,(3+(p.count.elemental||0))*m,(2+(p.count.elemental||0))*m);break;
          case 'BG27_016':
            plus(p.flags,'shopA',12*m);plus(p.flags,'shopH',12*m);
            for(const x of p.shop)if(card(x).type==='随从')BG.buff(x,12*m,12*m);break;
          case 'BG31_999':for(const x of info(v).captured||[])spawn(clone(x));break;
          case 'BG35_604':for(let j=0;j<2;j++)spawn(unit('BG19_010',m===2));break;
          case 'BGFYM_009':if(u===v&&u.hp<=0){b.awake=false;b.progress=0;}break;
          case 'BGFYM_011':for(const x of b.aboms.slice(0,2*m)){const y=clone(x);y.hp=y.maxHp;spawn(y);}break;
          case 'BG21_HERO_030t':case 'BG34_Giant_071':case 'BG26_350':{
            const opts=minions(p).filter(x=>k!=='BG26_350'||is(x,'鱼人'));
            for(const x of opts.sort((a,b)=>b.hp-a.hp).slice(0,m)){
              borrow(b,x,spawn,k!=='BG26_350');
            }break;
          }
          case 'BG34_Giant_001':plus(p.flags,'nextGold',m);break;
          case 'BG34_Giant_017':{const x=pick(minions(p));if(x){BG.buff(x,10*m,10*m);borrow(b,x,spawn);}break;}
          case 'BG34_Giant_074t':for(const x of v.data.crew||[])giveSummon(x);break;
          case 'BG34_Giant_584':case 'TB_BaconShop_HERO_37_Buddy':for(let j=0;j<m;j++)get(p,random(p,'恶魔'));break;
          case 'BG37_Giant_825':if(v.data.captured)for(let j=0;j<m;j++)spawn(clone(v.data.captured));break;
          case 'BG37_Giant_300':for(const x of near())for(let j=0;j<m;j++)cry(b,x);break;
          case 'BG34_Giant_306':amount(p,0,3*m);break;
          case 'BG34_Giant_590':case 'BG25_HERO_100_Buddy':for(let j=0;j<m;j++){const x=construct(p);spawn(clone(x));get(p,x);}break;
          case 'BG34_PreMadeChamp_067':plus(p,'maxGold',2*m);break;
          case 'BG34_Giant_328':for(let j=0;j<4*m;j++)giveSummon(random(p,'海盗'));break;
          case 'BG34_Giant_618':for(let j=0;j<5*m;j++)if(!spawn('BG_ICC_026t'))raceBuff(b,'亡灵',1);break;
          case 'BG37_Giant_820':for(const x of others(b,u))buff(b,x,0,(3+(v.data.growth||0))*m);break;
          case 'BG37_515':
            if(p.hand.length>=2){for(let j=0;j<2;j++){const x=p.hand.pop();plus(p.count,'discard');BG.trigger(s,p,'discard',{u:x});BG.release(s,x);}spawn(unit(k,m===2));}break;
          case 'BG37_Giant_894':for(const x of eachType(alive(b)))buff(b,x,(2+(v.data.growth||0))*m,(2+(v.data.growth||0))*m,true);break;
          case 'BG37_Giant_900':spawn('BG_UNG_999t2t1',2*m);break;
          case 'BG37_Giant_528':growGod(b,(3+(p.count.discard||0))*m,(3+(p.count.discard||0))*m);break;
          case 'BG34_Giant_331':for(const x of some(near().filter(x=>id(x)!==k&&rattles(x)),m))rattle(b,x);break;
          case 'BG34_Giant_362':raceBuff(b,'野兽',4*m,4*m);break;
          case 'BG37_Giant_822':{const x=pick(others(b,u).filter(x=>is(x,'亡灵')));if(x)(info(x).nightmare??=[]).push(m);break;}
          case 'BG37_Giant_531':growGod(b,u.atk*m,0);break;
          case 'TB_BaconShop_HERO_17_Buddy':if(foe)for(const x of b.graves)if(is(x,'机械'))volley(pick(alive(foe)),4*m);break;
          case 'TB_BaconShop_HERO_41_Buddy':for(const x of alive(b).slice(-m))BG.golden(s,p,x);break;
          case 'TB_BaconShop_HERO_43_Buddy':for(let j=0;j<m;j++)giveSummon(pick(pool(p,x=>hasText(x,'战吼：'))));break;
          case 'TB_BaconShop_HERO_76_Buddy':for(const x of some(alive(b),m))for(const f of ['windfury','shield','taunt'])keyword(b,x,f);break;
          case 'BG22_HERO_001_Buddy':for(let j=0;j<m;j++)if(v.data.element)element(b,v.data.element);break;
          case 'TB_BaconShop_HERO_702_Buddy':for(let j=0;j<2*m;j++)spawn(random(p,'亡灵'));break;
          case 'BG31_HERO_811t5':if(foe)for(let j=0;j<m;j++)volley(pick(alive(foe)),u.atk);break;
          case 'BG32_HERO_002_Buddy':for(let j=0;j<m;j++)get(p,common(p));break;
          default:special(b,k,m);
        }
      }
      function run(v,level=0) {
        if(level>6 || events>1600)return;
        if(innateRattle(v))effect(v);
        for(const k of [...(v.data.magnets||[]),...(v.data.parts||[])])if(innateRattle(k))effect(v,id(k),card(k).base?2:1);
        if(v.data.skeleton)spawn('BG_ICC_026t',v.data.skeleton);
        if(info(v).pig)get(p,'BG20_GEM',2);
        if(info(v).ice)spawn('BG26_537');
        if(info(v).earth)spawn('BG22_HERO_001p_t1et',info(v).earth);
        if(info(v).legacy)for(const x of others(b,u))buff(b,x,u.atk,u.maxHp);
        for(const n of info(v).nightmare||[])spawn(unit('BG37_Giant_822',n===2));
        if(v.data.ship?.亡)buff(b,alive(b)[0],v.data.ship.亡,v.data.ship.亡);
        for(const x of info(v).stored||[])for(let j=0;j<scale(v);j++)run(x,level+1);
        for(const k of v.data.dark||[]){
          if(k==='BG36_MidGameEffect_000t52')plus(p,'free',2);
          if(k==='BG36_MidGameEffect_000t5')get(p,tavernSpell(p));
          if(k==='BG36_MidGameEffect_000t')buff(b,pick(others(b,u)),u.atk);
          if(k==='BG36_MidGameEffect_000t2')buff(b,pick(others(b,u)),0,u.maxHp);
          if(k==='BG36_MidGameEffect_000t61')spawn(token('BG29_864t',u.atk,u.maxHp));
        }
      }
      let count=1;
      for(const v of alive(b))if(id(v)==='BG27_518')count=Math.max(count,1+scale(v));
      for(const v of alive(b))if(id(v)==='BG25_354')count+=scale(v);
      if(p.heroData.quest?.done && p.heroData.quest.reward==='BG27_Reward_803')count++;
      if(!tavern && item(b,'BG30_MagicItem_700')&&!b.extraRattle){count++;b.extraRattle=true;}
      depth++;
      for(let j=0;j<count;j++){
        run(u);
        plus(p.count,'rattle');
        for(const x of [...p.board,...p.hand]){
          const n=dark(x,29)?2:dark(x,'29t')?1:0;
          if(n)BG.buff(x,n,n);
        }
        for(const x of alive(b)){
          if(!tavern && (dark(x,29)||dark(x,'29t'))){const a=dark(x,29)?2:1;BG.buff(x,a,a);}
          const m=scale(x);
          if(id(x)==='BG34_Giant_202')buff(b,x,5*m,4*m,true);
          if(id(x)==='BG34_Giant_609')all(b,4*m,3*m,true);
        }
      }
      depth--;
      if(frames.length===before)frame('buff',card(u).name+' · 亡语',u);
      return at;
    }
    function secret(b,when,u) {
      const f=b.p.flags;
      for(const key of [...(f.secrets||[])]){
        const better=key.endsWith('b'),kind=key.replace(/b$/,'').split('_').pop();
        if((when==='death')!==(kind==='10'))continue;
        if(kind!=='07'&&b.board.length>=7)continue;
        if(kind==='07'&&u.shield)continue;
        if(!['01','07','10','15'].includes(kind))continue;
        f.secrets.splice(f.secrets.indexOf(key),1);
        switch(kind){
          case '07':keyword(b,u,'shield');if(better)info(u).layers=1;break;
          case '01':{const cobra=unit('BG_EX1_170');cobra.poison=true;cobra.reborn=better;summon(b,cobra,undefined,'眼镜蛇陷阱');break;}
          case '10':{const v=better?clone(u):unit(u.id);v.hp=better?v.maxHp:1;summon(b,v,undefined,'救赎');break;}
          case '15':{const v=clone(u);if(!better)setStats(v,3,3);summon(b,v,undefined,'集群战术');break;}
        }
        frame('buff',card(key).name,u);
      }
    }
    function avengeDeath(b,v) {
      const p=b.p,k=id(v),threshold=avenge[k],m=scale(v),foe=across(b);
      if(!threshold || plus(info(v),'avenged')%threshold)return;
      switch(k) {
        case 'BG37_054':growGod(b,7*m,7*m);break;
        case 'BG37_323':spellBoost(p,2*m,m);break;
        case 'BG31_835':for(let j=0;j<m;j++){const x=get(p,random(p,'亡灵'));if(x)(info(v).undead??=[]).push(x.uid);}break;
        case 'BG37_510':for(let j=0;j<m;j++)hit([[b,v,foe,top(alive(foe),'hp'),v.atk]],'复仇');break;
        case 'BG34_Giant_305':get(p,'BG20_GEM',m);amount(p,m,m);break;
        case 'BG34_Giant_598':case 'BG31_HERO_802pt7':get(p,protoss,m);break;
        case 'BG34_Giant_605':get(p,BG.all.filter(x=>x.category==='小型时空扭曲'&&x.cost===1).map(x=>x.id),m);break;
        case 'BG34_Giant_082':plus(p,'maxGold',m);break;
        case 'BG34_Giant_302':for(let j=0;j<m;j++)get(p,random(p,'机械'));break;
        case 'BG34_PreMadeChamp_031':get(p,'BGS_123',m);break;
        case 'BG37_Giant_303':raceBuff(b,'野兽',2*m,2*m);break;
        case 'BG31_HERO_802pt1':{const n=(7+(v.data.growth||0))*m;summon(b,token('BG31_HERO_802pt1t',n,n));bump(v,'growth');break;}
        case 'BG31_HERO_811t7':buff(b,v,m,m,true);break;
      }
      frame('buff','复仇 · '+card(v).name,v);
    }
    function kill(u,source,b) {
      u.hp=Math.min(u.hp,0);info(u).killer=source;info(u).by=b;
    }
    function died(b,u,pos) {
      const p=b.p,h=p.heroData,by=info(u).by,killer=info(u).killer;
      h.lastDead.push(u.id);plus(h,'deaths');
      b.graves.push(u);
      if(by && by!==b){
        const enemy=by.p.heroData;
        plus(enemy,'kills');
        if(plus(by,'kills')===1 && enemy.raf)get(by.p,id(u));
        if(by.kills===2)for(const x of alive(by))if(['BG34_Giant_593','TB_BaconShop_HERO_45_Buddy'].includes(id(x)))get(by.p,id(u),scale(x));
        if(killer){
          if(id(killer)==='BG34_Giant_207')BG.buff(minions(by.p)[0],6*scale(killer),6*scale(killer));
          for(const v of alive(by)){
            if(id(v)==='BG20_HERO_100_Buddy')buff(by,v,0,3*scale(v),true);
            if(id(v)==='BG31_HERO_811t6')buff(by,v,3*scale(v),0,true);
          }
        }
        if(killer && has(by,'战斗的荣耀')){
          if(killer.hp>0)buff(by,killer,1,0,true);else if(root(killer))BG.buff(root(killer),1,0);
        }
      }
      if(id(u)==='BG34_Giant_201' && plus(p.count,'pigs')%3===0){const x=random(p,'野兽');if(x)get(p,card(x).gold,scale(u));}
      const abom=is(u,'畸变怪') && !['BGFYM_000','BGFYM_009','BGFYM_011'].includes(id(u));
      if(abom){b.aboms.push(u);if(!b.awake)b.progress++;}
      const r=rattles(u),witnesses=alive(b);
      for(const v of witnesses){
        const m=scale(v);
        switch(id(v)){
          case 'BG25_013':buff(b,v,m);break;
          case 'BG37_042':mission(b,v);break;
          case 'BG37_876':if(r)raceBuff(b,'亡灵',3*m);break;
          case 'BG37_Giant_823':if(r)spellBoost(p,2*m,0);break;
          case 'BG20_HERO_282_Buddy':buff(b,v,u.atk*m);break;
          case 'BG25_HERO_103_Buddy':if(plus(info(v),'fed')<=m)buff(b,v,u.atk,u.maxHp);break;
          case 'BG34_Giant_581':if(is(u,'野兽'))buff(b,v,3*m,4*m,true);break;
          case 'TB_BaconShop_HP_105t':if(r)(info(v).stored??=[]).push(u);break;
        }
      }
      if(abom)hatch(b,pos);
      if(item(b,'BG30_MagicItem_981')&&untyped(u))get(p,tavernSpell(p));
      if(item(b,'BG30_MagicItem_442')&&is(u,'野猪人')&&u.data.gemH>0)summon(b,token('BG30_MagicItem_442t',u.data.gemA||0,u.data.gemH),pos);
      if(item(b,'BG30_MagicItem_437')&&b.graves.length%5===0)keyword(b,pick(alive(b).filter(x=>is(x,'亡灵')&&!x.reborn)),'reborn');
      secret(b,'death',u);
      const at=r?rattle(b,u,pos,killer):pos;
      if(u.reborn){
        const full=info(u).full || u.data.ship?.复 || dark(u,12);
        const v=full?clone(u):u.data.parts?construct(p,u.data.parts):unit(u.id);
        v.hp=full?v.maxHp:1;v.reborn=false;
        if(full && info(u).lostShield)v.shield=true;
        if(full && info(u).lostVenom)v.venom=true;
        if(summon(b,v,at,'复生')){
          for(const x of others(b,v))if(id(x)==='TB_BaconShop_HERO_22_Buddy')buff(b,v,x.atk*scale(x));
          if(item(b,'BG36_MagicItem_217')&&plus(b,'garland')<=3)get(p,id(v));
        }
      }
      for(const v of witnesses)if(v.hp>0)avengeDeath(b,v);
      if(has(b,'巢母') && b.graves.length%4===0) {
        const n=plus(h,'whelp'),v=summon(b,token('BG22_HERO_305t',n,n),undefined,'巢母');
        if(v)b.rush=v;
      }
    }
    function vacancy(b) {
      if(b.board.length>=7 || events>1600)return;
      const p=b.p,h=p.heroData;
      if(!b.board.length&&b.flask?.length){
        const saved=b.flask;b.flask=null;
        for(const v of saved)summon(b,v,undefined,'灵魂酵罐');
      }
      if(b.gore){const u=b.gore;b.gore=null;summon(b,u,undefined,'飞速复活');}
      if(b.board.length<7 && h.ammo && !b.fired && alive(across(b)).length){
        b.fired=true;
        const v=summon(b,clone(h.ammo),undefined,'子弹上膛');
        if(v)b.rush=v;
      }
      if(b.board.length<7 && !b.tentacle && has(b,'触须')){
        b.tentacle=true; const n=2+(h.sold||0);summon(b,token('BG23_HERO_201pt',n,n),undefined,'触须');
      }
      if(b.board.length<7 && s.turn>=7 && !b.wolf && (has(b,'霜狼热血')||has(b,'雷矛之力'))){
        const v=top(alive(b),has(b,'霜狼热血')?'atk':'hp');
        if(v){b.wolf=true;summon(b,clone(v));}
      }
      for(const v of alive(b)){
        if(info(v).spawned || b.board.length>=7)continue;
        if(id(v)==='BG27_556'){
          const fish=minions(p).filter(x=>is(x,'鱼人')).sort((a,b)=>b.atk-a.atk);
          if(fish.length){info(v).spawned=true;for(const f of fish.slice(0,scale(v)))borrow(b,f,x=>summon(b,x));}
        }
        if(id(v)==='BG37_018'){
          info(v).spawned=true;
          const x=unit('BG_TTN_401',v.golden);
          for(const k of keys)if(v[k])x[k]=true;
          summon(b,x);
        }
      }
    }
    function settle(start=0) {
      // Remove the whole simultaneous death group first, retaining left/right anchors.
      if(tavern || depth>=14)return;
      depth++;
      for(let j=0;j<80 && events<1600;j++) {
        const dead=[];
        for(const b of [sides[start],sides[1-start]]) {
          const old=b.board;
          for(let i=0;i<old.length;i++)if(old[i].hp<=0){
            const u=old[i];dead.push({b,u,next:old.slice(i+1).find(x=>x.hp>0)});
          }
          b.cursor=old.slice(0,b.cursor).filter(x=>x.hp>0).length;
          b.board=alive(b);
        }
        if(!dead.length){
          for(const b of sides)vacancy(b);
          const rush=sides.find(b=>b.rush);
          if(!rush)break;
          const v=rush.rush;rush.rush=null;
          if(v.hp>0)attack(rush,v);
          continue;
        }
        frame('death',dead.length===1?card(dead[0].u).name+' · 阵亡':dead.length+' 个随从阵亡',dead[0].u);
        for(const {b,u,next} of dead)died(b,u,next && b.board.includes(next)?b.board.indexOf(next):b.board.length);
      }
      depth--;
    }
    function hit(rows,label='交锋') {
      const hits=[],effects=[];
      for(const [b,u,d,x,n] of rows){
        if(!x || x.hp<=0 || !n) continue;
        if(x.shield){
          for(const v of alive(d))if(id(v)==='BG37_176')buff(d,v,n*scale(v));
          if(info(x).layers>0)info(x).layers--;
          else {x.shield=false;info(x).lostShield=true;effects.push({d,x,shield:true});}
          hits.push({uid:x.uid,n:0});
          continue;
        }
        x.hp-=n;
        if(u?.venom||u?.poison){x.hp=Math.min(0,x.hp);if(u.venom)info(u).lostVenom=true;u.venom=false;}
        if(x.hp<=0)kill(x,u,b);
        hits.push({uid:x.uid,n});
        effects.push({b,u,d,x,n});
      }
      if(hits.length)frame('hit',label,rows[0][1],rows[0][3],hits);
      for(const {b,u,d,x,n,shield} of effects){
        if(shield){
          for(const v of alive(d)){
            const m=scale(v);
            switch(id(v)){
              case 'BG37_019':{const a=m*(1+(v.data.growth||0));all(d,a,a);break;}
              case 'BG37_178':spellBoost(d.p,2*m,0);break;
              case 'BG37_180':mission(d,v);break;
              case 'BG37_181':if(x!==v)keyword(d,v,'shield');break;
              case 'BG34_Giant_644':amount(d.p,m,0);break;
            }
          }
          continue;
        }
        if(u){
          plus(b.p.heroData,'dmg',n);
          if(['BG36_763','BG37_863','BG37_324'].includes(id(u)))mission(b,u,n);
        }
        const m=scale(x);
        switch(id(x)){
          case 'BG29_300':{const v=pick(minions(d.p));if(v)BG.buff(v,2*m,m);break;}
          case 'BG34_Giant_081':raceBuff(d,'亡灵',m);break;
          case 'BG34_Giant_679':for(let j=0;j<m;j++)for(const v of eachType(alive(d)))buff(d,v,2,1,true);break;
          case 'BG34_Giant_069':if(plus(info(x),'damaged')<=3)amount(d.p,m,0);break;
        }
      }
    }
    function strike(b,u,t,k=id(u),m=scale(u)) {
      if(++events>1600)return;
      const p=b.p,d=across(b),near=t?adjacent(d,t):[];
      switch(k){
        case 'BG33_886':gem(b,u,m);break;
        case 'BG33_924':spellBoost(p,0,m);break;
        case 'BGS_078':for(let j=0;j<m;j++){const v=others(b,u).find(rattles);if(v)rattle(b,v);}break;
        case 'BG20_104':case 'BG34_Giant_102':for(const x of others(b,u))gem(b,x,k==='BG20_104'?m:2*m,k!=='BG20_104');break;
        case 'BG25_016':if(t)t.taunt=t.reborn=t.sturdy=false;break;
        case 'BG34_604':if(t)buff(b,u,t.atk*m);break;
        case 'BG36_204':for(let j=0;j<m;j++)get(p,random(p,'野兽'));break;
        case 'BG33_883':gem(b,u,4*m,true);break;
        case 'BG33_885':amount(p,m,m);break;
        case 'BG27_017':if(t)hit([t,...some(near,m)].map(x=>[b,u,d,x,u.atk]),'进击');break;
        case 'BG34_320':
          for(let j=0;j<m;j++){const a=8+(u.data.growth||0);for(const v of eachType(alive(b)))buff(b,v,a,a,true);bump(u,'growth');}break;
        case 'BG36_333':{
          const v=summon(b,token('BG29_864t',u.atk*m,u.hp*m),b.board.indexOf(u)+1,'进击');
          if(t && v && depth<10)attack(b,v,t);break;
        }
        case 'BG34_Giant_041':for(let j=0;j<m;j++){cry(b,alive(b).reverse().find(v=>hasText(v,'战吼：')));rattle(b,alive(b).reverse().find(rattles));}break;
        case 'BG34_Giant_585':case 'TB_BaconShop_HERO_56_Buddy':for(let j=0;j<m;j++)get(p,random(p,'龙'));break;
        case 'BG37_Giant_806':spellBoost(p,m,m);break;
        case 'BG34_Giant_110':if(plus(info(u),'double')<=2)buff(b,u,u.atk*m,u.hp*m);break;
        case 'BG34_Giant_680':if(others(b,u).some(v=>v.golden))keyword(b,u,'shield');break;
        case 'BG31_HERO_802pt':if(t)hit(near.map(x=>[b,u,d,x,(2+(p.heroData.spent||0))*m]),'巨像');break;
        case 'BG31_HERO_811t4':buff(b,u,p.tier*m,0,true);break;
        default:special(b,k,m);
      }
    }
    function onAttack(b,u,t) {
      const d=across(b),p=b.p;
      plus(p.heroData,'attacks');
      for(const v of alive(b))if(id(v)==='BG31_HERO_802pt5'){
        buff(b,u,5*scale(v),0,true);
        if(v!==u)buff(b,v,5*scale(v),0,true);
      }
      if(t.taunt)for(const v of alive(d))if(id(v)==='TB_BaconShop_HERO_95_Buddy')all(d,scale(v),scale(v),true);
      if(id(t)==='BG37_008')mission(d,t);
      if(id(t)==='BG37_006')for(let j=0;j<scale(t);j++)get(d.p,tavernSpell(d.p));
      if(id(t)==='BG37_182')for(const v of some(others(d,t).filter(v=>!v.shield),scale(t)))keyword(d,v,'shield');
      secret(d,'attack',t);
      const parts=[u,...(u.data.parts||[]),...(u.data.magnets||[])].filter(v=>hasText(v,'进击：'));
      if(is(u,'龙')&&item(b,'BG32_MagicItem_363')&&plus(b,'dragonScales')<=3)keyword(b,u,'shield');
      if(is(u,'野兽')&&item(b,'BG32_MagicItem_200'))buff(b,u,3+plus(p.heroData,'beastFood'));
      if((parts.length||u.data.ship?.进)&&item(b,'BG36_MagicItem_200'))plus(p,'free');
      if(parts.length||u.data.ship?.进)for(const x of alive(b))if(id(x)==='BG33_884')for(const v of alive(b))gem(b,v,3*scale(x));
      for(const v of parts)strike(b,u,t,id(v),v===u?scale(u):card(v).base?2:1);
      if(u.data.ship?.进)for(const v of others(b,u))buff(b,v,u.data.ship.进);
      for(const k of u.data.dark||[]){
        if(k==='BG36_MidGameEffect_000t66')plus(p.flags,'food730',3);
        if(k==='BG36_MidGameEffect_000t3')get(p,common(p));
        if(k==='BG36_MidGameEffect_000t80')get(p,'BG20_GEM',2);
      }
    }
    function target(b) {
      const visible=alive(b).filter(u=>!u.stealth),taunts=visible.filter(u=>u.taunt);
      return pick(taunts.length ? taunts : visible);
    }
    function attack(b,u,forced=null) {
      const d=across(b);
      for(let i=0;i<(u.windfury?2:1) && u.hp>0 && u.atk>0 && b.board.includes(u) && ++events<1600;i++) {
        const t=forced||target(d);if(!t || t.hp<=0)break;
        u.stealth=false;
        frame('attack',card(u).name+' · 攻击',u,t);
        onAttack(b,u,t);
        if(t.hp>0 && u.hp>0){
          const n=t.sturdy?Math.ceil(u.atk/2):u.atk,spill=n-t.hp,near=adjacent(d,t);
          const immune=dark(u,60)||id(u)==='BG31_HERO_811t8'||alive(b).some(v=>id(v)==='TB_BaconShop_HERO_08_Buddy' && plus(info(v),'wards')<=scale(v));
          const rows=[[b,u,d,t,n],[d,t,b,u,immune?0:t.atk]];
          if(u.cleave)for(const v of near)rows.push([b,u,d,v,u.atk]);
          hit(rows);
          if(t.hp<=0){
            if(id(u)==='BG27_513')BG.buff(pick(minions(b.p)),t.atk*scale(u),t.maxHp*scale(u));
            if(id(u)==='BGS_126' && spill>0)hit(some(near,scale(u)).map(v=>[b,u,d,v,spill]),'溢出伤害');
            if(id(u)==='BG34_Giant_208' && !info(u).paid){info(u).paid=true;for(let j=0;j<scale(u);j++)BG.reward(s,b.p);}
          }
        }
        if(is(u,'野猪人')&&item(b,'BG30_MagicItem_546'))for(const x of alive(b))if(is(x,'野猪人'))gem(b,x,1);
        settle(b.index);
      }
    }
    function element(b,name) {
      const d=across(b),allies=alive(b);
      if(name==='大地')for(const v of some(allies,4))plus(info(v),'earth');
      if(name==='火焰' && allies.length)buff(b,allies[0],allies[0].atk);
      if(name==='流水')for(const k of ['shield','taunt'])keyword(b,allies.at(-1),k);
      if(name==='闪电'&&d)hit(some(alive(d),5).map(v=>[b,null,d,v,1]),'闪电祈咒');
    }
    function trinkets(b) {
      for(const k of b.p.heroData.trinkets||[]){
        const board=alive(b),typed=r=>board.filter(x=>is(x,r)),edges=arr=>new Set([arr[0],arr.at(-1)]);
        switch(k){
          case 'BG30_MagicItem_902':for(const x of edges(board))keyword(b,x,'shield');break;
          case 'BG30_MagicItem_411':for(const x of typed('野猪人'))info(x).pig=true;break;
          case 'BG32_MagicItem_360':for(const x of edges(typed('亡灵')))keyword(b,x,'reborn');break;
          case 'BG30_MagicItem_962':for(const x of board.sort((a,b)=>a.atk-b.atk).slice(0,2))buff(b,x,x.atk,x.hp);break;
          case 'BG30_MagicItem_952':for(const x of some(typed('元素'),3))info(x).ice=true;break;
          case 'BG36_MagicItem_213':for(const x of board)if(hasText(x,'进击：'))keyword(b,x,'shield');break;
          case 'BG30_MagicItem_403':for(const x of board)if(untyped(x))buff(b,x,x.atk*2,x.hp*2);break;
          case 'BG35_MagicItem_711':for(const x of some(typed('海盗'),4))keyword(b,x,'shield');break;
          case 'BG30_MagicItem_310':for(const x of board)if(id(x)==='BG25_354')buff(b,x,0,x.hp);break;
          case 'BG32_MagicItem_306':for(const x of board.filter(rattles))rattle(b,x);break;
          case 'BG35_MagicItem_701':for(const x of typed('野兽')){const n=1+(b.p.heroData.anklet||0);buff(b,x,n,n);}break;
          case 'BG30_MagicItem_995':for(const x of board)buff(b,x,0,Math.ceil(x.atk/2));break;
          case 'BG35_MagicItem_754':{const n=top(minions(b.p),'atk')?.atk||0;for(const x of typed('鱼人'))buff(b,x,n);break;}
          case 'BG35_MagicItem_732':b.flask=board.slice(0,3).map(clone);for(const x of board.slice(0,3))kill(x,null,b);break;
          default:continue;
        }
        frame('buff',card(k).name);
      }
    }
    function openHero(b) {
      const p=b.p,h=p.heroData,d=across(b),first=alive(b)[0],last=alive(b).at(-1);
      trinkets(b);
      if(h.rage){const k=tier(p,p.tier);if(k){summon(b,k);get(p,k);}}
      if(h.element){element(b,h.element);frame('buff',h.element+'祈咒');}
      if(has(b,'蜡油战队')){const n=1+Math.floor((h.spent||0)/10);for(const v of eachType(alive(b)))buff(b,v,n,n);frame('buff','蜡油战队');}
      if(has(b,'万物尽焚！')){for(const q of sides)all(q,2,0,true);frame('buff','万物尽焚！');}
      if(has(b,'随风而行')&&first){for(const k of ['windfury','shield','taunt'])keyword(b,first,k);frame('buff','随风而行',first);}
      if(has(b,'香氛护命匣')&&alive(b).length){const n=Math.min(...alive(b).map(x=>x.atk));info(pick(alive(b).filter(x=>x.atk===n))).legacy=true;frame('buff','香氛护命匣');}
      if(h.gore){const x=alive(b).find(x=>x.uid===h.gore);if(x){b.gore=clone(x);kill(x,null,b);frame('buff','飞速复活',x);}}
      for(const k of p.flags.combatSpells||[]){
        if(k==='BG34_889'&&first)buff(b,first,first.atk);
        if(k==='BG28_573'){const v=pick(alive(d));if(v)v.hp=1;}
        if(k==='BG31_889'&&first){const v=alive(d)[0];if(v)buff(b,first,v.atk,v.hp);}
        frame('buff',card(k).name,first);
      }
      if(h.quest?.done){
        if(h.quest.reward==='BG24_Reward_109')for(const v of new Set([first,last]))if(v)BG.golden(s,p,v);
        if(h.quest.reward==='BG24_Reward_111'&&first)summon(b,clone(top(alive(b),'hp')));
      }
      for(const v of minions(p))if(id(v)==='BG32_330'){
        const x=clone(v);if(v.golden)BG.buff(x,x.atk,x.hp);summon(b,x,undefined,'好斗的斥候');
      }
      if(has(b,'左膀右臂'))for(const v of new Set([first,last]))if(v && v.hp>0){buff(b,v,2,1);attack(b,v);}
    }
    function ring(b) {
      const p=b.p,f=p.flags;
      all(b,1+(f.spellA||0),1+(f.spellH||0));
      for(const o of [p.count,p.round]){plus(o,'tavern');plus(o,'spell');}
      for(const u of alive(b)){
        const m=scale(u);
        switch(id(u)){
          case 'BG27_005':all(b,m,0);break;
          case 'BG28_707':
            plus(f,'elementShop',3*m);
            for(const v of p.shop)if(is(v,'元素'))BG.buff(v,3*m,3*m);break;
          case 'BG32_892':for(const v of alive(b))if(is(v,'恶魔'))buff(b,v,m,m);break;
          case 'BG31_871':for(let j=0;j<m;j++){
            const v=pick(others(b,u).filter(x=>is(x,'恶魔'))),food=pick(p.shop.filter(x=>BG.min(x)));
            if(v&&food){
              buff(b,v,food.atk,food.hp);
              if(item(b,'BG36_MagicItem_801')){buff(b,v,5,5);for(const k of keys)if(food[k])keyword(b,v,k);}
              for(const x of alive(b))if(id(x)==='BG34_Giant_311')buff(b,x,food.atk*scale(x),food.hp*scale(x));
              BG.remove(p.shop,food);BG.release(s,food);
            }
          }break;
          case 'BG32_822':case 'BG34_PreMadeChamp_004':bump(u,'growth');break;
          case 'BG33_826':for(const v of alive(b))if(is(v,'海盗'))buff(b,v,3*m,2*m);break;
          case 'BG34_692':raceBuff(b,'亡灵',3*m);break;
          case 'BG36_111':all(b,3*m,3*m);growGod(b,3*m,3*m);break;
          case 'BG37_Giant_503':plus(f,'nextFood',2*m);break;
          case 'BG34_PreMadeChamp_200':{
            const d=u.data;
            if(d.copyTurn!==s.turn){d.copyTurn=s.turn;d.copy=0;}
            if(plus(d,'copy')<=3)get(p,'BG28_168',m);
            break;
          }
        }
      }
    }
    function openUnit(b,u,k=id(u),m=scale(u)) {
      const p=b.p,d=across(b),i=b.board.indexOf(u),prev=b.board[i-1],next=b.board[i+1],near=adjacent(b,u);
      const fromHand=x=>{for(const v of minions(p))buff(b,x,v.atk*m,v.hp*m);};
      const fire=n=>hit([[b,u,d,top(alive(d),'hp'),n]],card(u).name);
      switch(k){
        case 'BG26_805':b.aura+=m;all(b,m,0);break;
        case 'BG26_963':for(const v of others(b,u))if(is(v,'龙'))buff(b,v,m,m);break;
        case 'BG24_500':for(const v of some(others(b,u).filter(x=>is(x,'龙')),m)){buff(b,v,2,2);keyword(b,v,'shield');}break;
        case 'BG36_245':for(let j=0;j<2*m;j++)ring(b);break;
        case 'BG36_620':for(let j=0;j<m;j++){
          hit([b,d].flatMap(q=>others(q,u).map(v=>[b,u,q,v,3])),'砰砰箱');settle(b.index);
        }break;
        case 'BG34_142':buff(b,u,(top(minions(p),'atk')?.atk||0)*m);break;
        case 'BG22_402':for(let j=0,n=eachType(alive(b)).length*m;j<n;j++){buff(b,u,5,5);keyword(b,u,pick(keys.filter(k=>!u[k])));}break;
        case 'BG26_354':fromHand(u);break;
        case 'BG32_822':{const n=(2+(u.data.growth||0))*m;for(const v of alive(b))if(is(v,'龙'))buff(b,v,n,n);break;}
        case 'BG31_999':
          for(const x of (m===2?near:[prev]))if(x && id(x)!==k){
            (info(u).captured??=[]).push(clone(x));kill(x,u,b);
          }break;
        case 'BG34_Giant_580':fire(u.atk*m);break;
        case 'BG34_Giant_597':case 'BG31_HERO_802pt4':for(const v of near)buff(b,u,v.atk*m,v.hp*m);break;
        case 'BG34_Giant_342':for(const x of m===2?near:[next])if(x&&is(x,'亡灵')){keyword(b,x,'reborn');info(x).full=true;}break;
        case 'BG34_Giant_684':for(const v of some(eachType(others(b,u)),3))buff(b,u,v.atk*m,v.hp*m);break;
        case 'BG34_Giant_042':if(prev){Object.assign(u,copy(prev),{uid:u.uid});if(m===2)BG.golden(s,p,u);}break;
        case 'BG34_Giant_321':for(const v of near)if(is(v,'鱼人'))fromHand(v);break;
        case 'BG34_Giant_370':for(let j=0;j<m;j++)for(const v of alive(b).filter(rattles))rattle(b,v);break;
        case 'BG37_Giant_172':for(const v of near){if(v.shield)plus(info(v),'layers',1+m);else keyword(b,v,'shield');}break;
        case 'BG37_Giant_534':if(p.god)buff(b,u,p.god.atk*m,p.god.hp*m);break;
        case 'TB_BaconShop_HERO_14_Buddy':if(eachType(alive(b)).length>=4)buff(b,u,top(alive(b),'atk').atk*m,top(alive(b),'hp').hp*m);break;
        case 'BG20_HERO_201_Buddy':for(const x of m===2?near:[prev])if(x)buff(b,x,0,x.atk);break;
        case 'BG21_HERO_030_Buddy':info(u).stored=others(b,u).filter(x=>id(x)!==k && rattles(x)).slice(0,2);break;
        case 'BG31_HERO_811t2':for(let j=0;j<m;j++)summon(b,clone(u),i+1);break;
        case 'BG31_HERO_811t10':buff(b,u,u.atk*m,u.hp*m);break;
        case 'BG33_300':for(let j=0;j<m;j++)buff(b,u,alive(b)[0].atk,alive(b).at(-1).hp);break;
        case 'BG31_HERO_801pt':if(u.data.ship?.炮)fire(u.data.ship.炮*(u.data.ship.翻?2:1));break;
        case 'BG36_MidGameEffect_000t9':if(prev)buff(b,u,prev.atk);break;
        case 'BG36_MidGameEffect_000t71':buff(b,u,u.atk);break;
        case 'BG36_MidGameEffect_000t16':if(rattles(u))rattle(b,u);break;
        case 'BG36_MidGameEffect_000t89':if(p.god)buff(b,u,p.god.atk,p.god.hp);break;
        case 'BG36_MidGameEffect_000t81':buff(b,u,2*u.atk,2*u.hp);break;
        case 'BG36_MidGameEffect_000t7':buff(b,u,0,u.hp);break;
        case 'BG36_MidGameEffect_000t90':summon(b,clone(u),i+1);break;
      }
      frame('buff',card(k).name+' · 开战',u);
    }
    function ready(b) {
      if(!alive(across(b)).some(v=>!v.stealth))return null;
      const n=b.board.length;
      for(let i=0;i<n;i++){
        const j=(i+b.cursor)%n,u=b.board[j];
        if(u.hp>0 && u.atk>0){b.cursor=j+1;return u;}
      }
      return null;
    }
    function run() {
      let turn=sides[0].board.length===sides[1].board.length?BG.rand(s,2):Number(sides[0].board.length<sides[1].board.length);
      const order=[sides[turn],sides[1-turn]];
      const openers=order.map(b=>b.board.slice());
      frame('open','战斗开始');
      for(const b of order){openHero(b);settle(b.index);}
      for(let i=0;i<Math.max(...openers.map(a=>a.length));i++)for(const [j,b] of order.entries()){
        const u=openers[j][i];
        if(!u || u.hp<=0 || !b.board.includes(u))continue;
        for(const v of [u,...(u.data.parts||[]),...(u.data.dark||[])])if(hasText(v,'战斗开始')||v===u&&u.data.ship?.炮)openUnit(b,u,id(v),v===u?scale(u):1);
        settle(b.index);
      }
      for(let step=0,skips=0;step<180 && events<1600 && sides.every(b=>b.board.length);step++){
        const b=sides[turn],u=ready(b);
        if(u){skips=0;attack(b,u);}else if(++skips>=2)break;
        turn=1-turn;
      }
      for(const b of sides)for(const v of alive(b)){
        if(id(v)==='BG30_103')mission(b,v);
        if(id(v)==='BG34_Giant_039'&&root(v))root(v).data.survived=true;
      }
      // Permanent stat writes have already fired their combat hooks. Do not
      // let the next recruitment sync charge the same gain a second time.
      for(const b of sides)for(const x of b.p.board){
        globalUnit(b.p,x);
        if(x.data.wasKw){x.data.wasKw=keys.filter(k=>x[k]);x.data.wasA=x.atk;x.data.wasH=x.hp;}
      }
      const winner=sides.every(b=>alive(b).length) || sides.every(b=>!alive(b).length)?-1:alive(sides[0]).length?0:1;
      const survivors=winner<0?[]:alive(sides[winner]).map(snapshot);
      const damage=winner<0?0:survivors.reduce((n,v)=>n+(card(v).tier||1),sides[winner].p.tier);
      frame('end',winner<0?'平局':winner?'战败':'胜利');
      return {winner,damage,frames,survivors};
    }
    return {run,rattle:(u,pos)=>rattle(sides[0],u,pos),strike:u=>strike(sides[0],u)};
  }
  return {
    fight:(s,left,right,record=true)=>arena(s,left,right,record).run(),
    rattle:(s,p,u,pos)=>arena(s,[p],[],false,true).rattle(u,pos),
    strike:(s,p,u)=>arena(s,[p],[],false,true).strike(u)
  };
})();
