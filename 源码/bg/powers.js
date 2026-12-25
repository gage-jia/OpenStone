/* 英雄技能、英雄专属选项及衍生效果。将待选项和计数器保存在对局里，便于中途存档。 */
globalThis.BGPowers = (() => {
  'use strict';
  const COIN='BG28_810', GEM='BG20_GEM', BANANA='BG28_897', SHIP='BG31_HERO_801pt', LARVA='BG31_HERO_811t';
  const card=x=>x&&BG.card(x), name=x=>card(x)?.name, tier=x=>card(x)?.tier||1;
  const minion=u=>card(u)?.type==='随从', tavern=u=>BG.tavern(u);
  const matches=(u,t)=>BG.is(u,t), trait=(u,k)=>!!(card(u)?.traits?.includes(k)||card(u)?.text?.includes(k+'：'));
  const cry=u=>/战吼[，：。]/.test(card(u)?.text), magnetic=u=>matches(u,'机械')&&/磁力/.test(card(u)?.text?.split(/战吼|在你|每当/)[0]);
  const section=str=>BG.all.filter(c=>c.section===str).map(c=>c.id);
  const eligible=(s,c)=>c.mode!==(s.duo?'仅单人':'仅双打');
  const powers=p=>[p.power,p.flags.extraPower].filter(Boolean);
  const has=(p,key)=>powers(p).some(id=>name(id)===key);
  const add=(obj,k,n=1)=>obj[k]=(obj[k]||0)+n;
  const remove=(a,u)=>{const i=a.indexOf(u);if(i>=0)a.splice(i,1);return i};
  const pool=(s,p,n=p.tier)=>BG.pool(s,p,n);
  const spells=(s,p,n=p.tier)=>BG.pool(s,p,n,'酒馆法术');
  const level=(s,p,n,spell=false)=>(spell?spells:pool)(s,p,n).filter(id=>tier(id)===n);
  const typed=(s,p,t)=>pool(s,p).filter(id=>matches(id,t));
  const copy=(s,u)=>{
    const v=Object.assign({},JSON.parse(JSON.stringify(u)),{uid:BG.unit(s,u.id).uid,copies:0});
    delete v.data.stock;
    return v;
  };
  const give=(s,p,id,n=1)=>{for(let i=0;id&&i<n&&p.hand.length<10;i++)BG.give(s,p,id)};
  const random=(s,p,list,n=1)=>{for(let i=0;list.length&&i<n&&p.hand.length<10;i++)BG.give(s,p,BG.pick(s,list))};
  const randomCast=(s,p,n=1)=>{for(let i=0;i<n;i++){const id=BG.pick(s,spells(s,p)); if(id)BG.cast(s,p,id)}};
  const unique=list=>Array.from(new Set(list.filter(Boolean)));
  const pick=(s,p,list,title,mode='give',data={},n=3)=>{
    const ids=BG.sample(s,unique(list),n);
    if(ids.length)BG.choice(s,p,ids,title,mode,data);
  };
  const bump=(a,n,m=n)=>{for(const u of a)if(u)BG.buff(u,n,m)};
  const any=(s,a,n=1)=>BG.sample(s,a,n);
  const strongest=(s,a)=>a.length?BG.pick(s,a.filter(u=>tier(u)===Math.max(...a.map(tier)))):null;
  const bought=p=>p.heroData.bought||0;
  const row=p=>p.shop.filter(minion);
  const both=p=>p.board.concat(row(p));
  const unlocked=(s,p,u)=>!lock(s,p,u);
  const previous=(s,p)=>p.heroData.previous||s.players[p.lastEnemy]?.board||[];
  const upcoming=(s,p)=>s.players[p.nextEnemy]?.board||[];
  const buddies=s=>BG.all.filter(c=>c.category==='伙伴'&&eligible(s,c)).map(c=>c.id);
  const secrets=p=>section('英雄奥秘与优化奥秘').filter(id=>/^TB_Bacon_Secrets_\d+b?$/.test(id)&&id.endsWith('b')===!!buddy(p,'TB_BaconShop_HERO_21')&&!(p.flags.secrets||[]).some(v=>v.replace(/b$/,'')===id.replace(/b$/,'')));
  function twins(s,p){
    const all=p.hand.concat(p.board).filter(u=>minion(u)&&!u.golden&&unlocked(s,p,u));
    return unique(all.filter((u,i)=>all.some((v,j)=>i!==j&&v.id===u.id)).map(u=>u.id));
  }
  // 作品的两块组件在战斗中分别触发。避开要求单独入场、出售或发动的部件。
  const parts=(s,p)=>typed(s,p,'亡灵').filter(id=>/嘲讽|复生|圣盾|风怒|烈毒|战斗开始时|进击：|亡语：/.test(card(id).text)&&!cry(id));
  const requires={修补匠:'机械',敲打机械:'机械','海盗聚会！':'海盗',我当船长啦:'海盗',红龙女王:'龙',梦境之门:'龙',
    愿者上钩:'鱼人',雪崩:'元素',咒罚符文:'亡灵',构造亡灵:'亡灵',孵化:'畸变怪',血怒:'恶魔',血脉连接:'野猪人'};
  function options(s,p){
    return BG.all.filter(c=>c.category==='英雄技能'&&eligible(s,c)&&!has(p,c.name)
      && !/开局|双面之王|风暴之力|双重麻烦|永恒黎明|双倍速|远行计划|挂机成瘾/.test(c.use+' '+c.stat+' '+c.name)
      && (!c.subsets?.length||c.subsets.some(t=>s.tribes.includes(t)))
      && (!requires[c.name]||s.tribes.includes(requires[c.name]))
      && !(s.tribes.includes('海盗')&&['冰冷静滞','法力风暴'].includes(c.name))
      && !(s.turn>=5&&['神奇宝藏','扭曲的时光流汇'].includes(c.name))
      && !(s.turn>=8&&['藏品增生','平行时间线'].includes(c.name))).map(c=>c.id);
  }
  function change(p,before,after){
    if(p.power===before){p.power=after;p.used=false}
    else if(p.flags.extraPower===before){p.flags.extraPower=after;p.flags.extraUsed=false}
  }
  function lock(s,p,u){
    const d=u.data||{}, h=p.heroData;
    if(d.unlock>s.turn)return '还需等待'+(d.unlock-s.turn)+'回合';
    if(d.tierLock>p.tier)return '酒馆等级达到'+d.tierLock+'时解锁';
    if(d.spend>(h.spent||0))return '还需花费'+(d.spend-(h.spent||0))+'枚铸币';
    if(d.buyLock>p.count.buy)return '还需购买'+(d.buyLock-p.count.buy)+'张牌';
    return '';
  }
  function price(s,p,type,cost,u){
    const h=p.heroData, r=p.round;
    if(type==='buy'&&u){
      if(minion(u)){
        if(!r.minions&&has(p,'幽灵视觉'))return 0;
        if(h.freeCries&&cry(u)&&(r.trinketCry||0)<2)return 0;
        if(h.freePirate&&matches(u,'海盗')&&!r.trinketPirate)return 0;
        if(h.cheap||has(p,'法力风暴')||has(p,'冰冷静滞')||h.magnetCost&&magnetic(u))cost=Math.min(2,cost);
      }
      if(tavern(u)){
        if(has(p,'神圣遗物学会研究')&&h.boughtSpells%3===2)return 0;
        cost-=(r.sale||0)+(h.sale||0);
      }
      if(u.id.startsWith(SHIP)&&!minion(u))cost=ship(p)?.data.ship?.免>(r.upgrades||0)?0:1;
    }
    if(type==='refresh'&&cost>0&&has(p,'法力风暴'))cost=2;
    if(type==='upgrade'&&has(p,'法力风暴'))cost++;
    return Math.max(0,cost);
  }

  function progress(s,p,id){
    const h=p.heroData,n=name(id),desc=BG.text(s,id);
    const count=k=>h[k]||0;
    const rem=left=>desc.replace(/还剩[0-9]+/,'还剩'+Math.max(0,left));
    const stat=k=>desc.replace('+1/+1','+'+k+'/+'+k);
    switch(n){
      case '买吧，虫子！':return rem(12-p.count.buy);
      case '蜡油战队':return stat(1+Math.floor(count('spent')/10));
      case '古神恩典':return desc.replace('重复0次','重复'+(s.turn-1)+'次');
      case '血怒':return rem(150-count('dmg'));
      case '战斗印记':return count('criers')>=4?'已获得布莱恩·铜须。':desc+' 还需购买'+(4-count('criers'))+'个战吼随从。';
      case '愿者上钩':return rem(5-count('sold')%5);
      case '恶魔猎手训练':return rem(14-count('attacks'));
      case '翠绿魔珠':return desc+' 还需购买'+(3-bought(p)%3)+'个随从。';
      case '点亮酒馆':return stat(1+Math.floor(s.turn/3)).replace('还剩3','还剩'+(3-s.turn%3));
      case '热闹非凡':return desc+' 已收集'+count('tickets')%3+'张。';
      case '三个愿望':return rem(3-count('wishes'));
      case '奖品满墙':case '感受毁灭':return rem(4-s.turn%4);
      case '自然的平衡':return rem(20-count('levels'));
      case '为了部落！':return stat(1+Math.floor(bought(p)/3)).replace('还剩3','还剩'+(3-bought(p)%3));
      case '战刃飞旋':return rem(3-(p.round.minions||0));
      case '杜加尔的狮鹫':return h.flight?name('BG20_HERO_283p_t'+h.flight.n)+' · 还剩'+(h.flight.end-s.turn)+'回合':desc;
      case '敲打机械':return desc+' 还需'+(9-count('deaths')%9)+'个。';
      case '触须':return desc.replace('2/2',(2+count('sold'))+'/'+(2+count('sold')));
      case '构造亡灵':return rem(3-count('crafts'));
      case '蓄势和声':return rem(3-s.turn%3);
      case '挑选勇士':return rem(60-count('spent'));
      case '神圣遗物学会研究':return rem(2-count('boughtSpells')%3);
      case '神奇宝藏':case '扭曲的时光流汇':return rem(5-s.turn);
      case '藏品增生':case '平行时间线':return rem(8-s.turn);
      case '虚空能量':return rem(7-s.turn);
      case '折跃门':return rem(14-p.count.buy);
      case '英勇鼓舞':return rem(15-count('attacks')%15);
      case '永恒黎明':return rem(45-count('spent'));
      default:return desc;
    }
  }
  function info(s,p,power=p.power){
    const c=card(power)||{}, h=p.heroData, r=p.round, n=c.name, b=p.board, shop=row(p);
    let cost=Number(c.cost??(c.stat||'').match(/(\d+) 铸币/)?.[1]??0), targets=null, reason='', desc='';
    const passive=!/主动/.test((c.stat||'')+(c.use||''))&&!['小调颂歌','进化腔'].includes(n);
    const need=(ok,msg)=>{if(!ok&&!reason)reason=msg};
    const later=k=>need(s.turn>=k,'第'+k+'回合解锁');
    const rank=k=>need(p.tier>=k,'酒馆等级'+k+'解锁');
    const hand=()=>need(p.hand.length<10,'手牌已满');
    const shopMinion=()=>need(shop.length,'酒馆里没有随从');
    const once=()=>need(!h[n],'本局已使用');
    switch(n){
      case '打磨利刃':{const a=2+Math.floor(p.count.buy/4);desc='使一个随从获得+'+a+'/+'+a+'，再购买'+(4-p.count.buy%4)+'张牌后提升。';targets=both(p);break}
      case '迦拉克隆的贪婪':targets=shop.filter(u=>tier(u)<7);break;
      case '鼠王的故事':desc='发现一张'+(h.rat||s.tribes[0])+'牌。每回合切换类型。';hand();break;
      case '圣光恩泽':targets=both(p).filter(u=>!u.shield);break;
      case '修补匠':rank(4);hand();break;
      case '海盗聚会！':cost-=h.pirates||0;hand();break;
      case '神奇魔术':need(secrets(p).length,'所有奥秘均已就位');break;
      case '复生庇佑':targets=both(p).filter(u=>!u.reborn);break;
      case '奇诡尖啸':later(3);targets=b.filter(cry);break;
      case '夜鬼淘金':case '禁锢':targets=p.shop;hand();break;
      case '添砖加瓦':shopMinion();hand();break;
      case '要发财了！':once();targets=b.filter(u=>!u.golden);break;
      case '探险者领队':cost+=(h.expense||0)-(h.explorerDiscount||0);hand();break;
      case '鲍勃的豪夺':need(previous(s,p).length,'上一个对手没有随从');break;
      case '红龙女王':rank(4);hand();break;
      case '奥术变易':targets=b.concat(p.shop).filter(u=>card(u)?.tier>0&&(minion(u)||tavern(u)));break;
      case '埋藏的宝藏':desc='再挖'+(4-(h.digs||0))+'次获得一个金色随从。';if(h.digs===3)hand();break;
      case '变废为宝':targets=b;hand();break;
      case '招财小猪':once();desc='获得'+(s.turn+1)+'枚铸币，每局对战限一次。';break;
      case '强买强换':targets=b.filter(u=>!u.golden);shopMinion();break;
      case '友好投注':need(s.players.some(q=>!q.out&&q!==p&&q.nextEnemy!=null&&q.nextEnemy!==p.i&&s.players[q.nextEnemy]),'没有可竞猜的对阵');break;
      case '三个愿望':need((h.wishes||0)<3,'愿望已用尽');need(twins(s,p).length,'需要两个相同的随从');hand();break;
      case '亲见圣光':case '子弹上膛':targets=shop;if(n==='亲见圣光')hand();break;
      case '血脉连接':case '九蛙赐福':hand();break;
      case '灵魂互换':targets=both(p).filter(u=>u.uid!==r.soul);need(both(p).length>=2,'至少需要两个随从');if(r.soul!=null)desc='选择第二个随从，双方临时获得对方的攻击力。';break;
      case '吞噬':targets=b;need(b.length>=2,'至少需要两个友方随从');break;
      case '定罪':need(b.length,'没有友方随从');desc='随机使'+(1+(h.line||0))+'个友方随从获得+'+(1+(h.off||0))+'/+'+(1+(h.def||0))+'。每场战斗后选择一项提升。';break;
      case '杜加尔的狮鹫':need(!h.flight,'飞行中，还剩'+((h.flight?.end||0)-s.turn)+'回合');break;
      case '间谍探查':need(upcoming(s,p).length,'下一位对手没有随从');hand();break;
      case '搅动汤锅':targets=both(p);desc='将一个随从投入锅中，再投入'+(3-(h.pot?.length||0))+'个可从它们的类型中发现一个随从。';break;
      case '特邀侦探':need(s.players[p.nextEnemy]?.heroData.lastWar?.length,'没有上一场战斗记录');break;
      case '完美犯罪':cost-=s.turn-(h.heist||1);need(p.shop.length,'酒馆为空');hand();break;
      case '重拾灵魂':later(3);need(h.lastDead?.length,'上一场战斗没有阵亡随从');hand();break;
      case '咒罚符文':rank(2);targets=b.filter(u=>matches(u,'亡灵'));hand();break;
      case '构造亡灵':need(parts(s,p).length,'暂无合适的亡灵部件');need((h.crafts||0)<3,'作品次数已用尽');hand();break;

      case '飞速复活':targets=b;break;
      case '签约新人':rank(2);hand();break;
      case '大调颂歌':case '小调颂歌':targets=both(p);break;
      case '好运当投':need(!(h.roll>s.turn),'还需等待'+(h.roll-s.turn)+'回合');break;

      case '星系投影':need(h.lastSpell,'还没有施放过酒馆法术');cost-=s.turn-(h.projection||1);hand();break;
      case '克隆展览':once();targets=b;need(b.length<7,'战队已满');break;
      case '奥术知识':later(3);break;
      case '进化腔':case '孵化池':cost=6-(s.turn-(h.hatch||1));break;
      case '孵化':targets=p.hand.filter(u=>unlocked(s,p,u));break;
      case '黑暗仪式':hand();break;
      case '战术利刃':desc='发现一个等级'+Math.min(7,1+(r.minions||0))+'的随从，本回合购买随从后提升。';hand();break;
      case '悬案疑云':desc=questDescription(p);break;
    }
    if(targets!==null)need(targets.length,'没有合适的目标');
    if(passive)reason='被动技能';
    else need(!(power===p.power?p.used:p.flags.extraUsed),'本回合已使用');
    return {cost:Math.max(0,cost),targets,passive,reason,desc:desc||progress(s,p,power)};
  }

  // 实例牌离开酒馆时移交对象本身，原始版复制和变形则另建实例。
  function steal(s,p,u){
    if(!u||remove(p.shop,u)<0)return;
    if(p.hand.length<10)BG.give(s,p,u);else BG.release(s,u);
  }
  function newStock(s,p,id){
    const u=BG.unit(s,id);
    if(minion(u)){
      BG.buff(u,p.flags.shopA||0,p.flags.shopH||0);
      globalThis.BGRecruit?.decorate?.(s,p,u);
    }
    return u;
  }
  function replace(s,p,u,id){
    const a=p.shop.includes(u)?p.shop:p.board, pos=a.indexOf(u);
    if(!id||pos<0)return;
    BG.release(s,u);
    a[pos]=a===p.shop?newStock(s,p,id):BG.unit(s,id);
    if(a===p.shop&&u.data.frozen)a[pos].data.frozen=true;
  }
  function rerollAs(s,p,ids){
    BG.refresh(s,p);
    for(const u of [...p.shop])if(minion(u)){remove(p.shop,u);BG.release(s,u)}
    p.shop.unshift(...ids.map(id=>newStock(s,p,id)));
  }
  function allowAgain(p,power){
    if(p.power===power)p.used=false;
    else p.flags.extraUsed=false;
  }
  function use(s,p,t,power=p.power){
    const n=name(power), h=p.heroData;
    const single=!(n==='灵魂互换'&&p.round.soul==null);
    if(h.goldenNext&&t&&minion(t)){BG.golden(s,p,t);h.goldenNext--}
    activate(s,p,t,power);
    if(!single)return true;
    const extra=buddy(p,'BG21_HERO_020')+(h.chef?1:0);
    const limit=['奥术变易','大调颂歌','小调颂歌','血脉连接'].includes(n)?2:1;
    if(add(p.round,'uses'+power)<limit+extra)allowAgain(p,power);
    if(h.box&&!['灵魂互换','吞噬','孵化池','进化腔','好运当投'].includes(n)){
      const targets=info(s,p,power).targets;
      if(!targets||targets.includes(t))activate(s,p,t,power,true);
    }
    BG.trigger(s,p,'power',{power,t});
    return true;
  }
  function activate(s,p,t,power,echo=false){
    const n=name(power), h=p.heroData, r=p.round, b=p.board, f=p.flags, shop=row(p);

    switch(n){
      case '打磨利刃':bump([t],2+Math.floor(p.count.buy/4));break;
      case '迦拉克隆的贪婪':pick(s,p,level(s,p,tier(t)+1),'替换'+name(t),'h:replace',{uid:t.uid});break;
      case '鼠王的故事':BG.offer(s,p,typed(s,p,h.rat||s.tribes[0]));break;
      case '圣光恩泽':t.shield=true;break;
      case '修补匠':BG.offer(s,p,pool(s,p).filter(magnetic));break;
      case '海盗聚会！':h.pirates=0;random(s,p,typed(s,p,'海盗'));break;
      case '神奇魔术':pick(s,p,secrets(p),'选择一个奥秘','h:secret',{again:buddy(p,'TB_BaconShop_HERO_21')>1});break;
      case '复生庇佑':BG.temp(t,'reborn');break;
      case '奇诡尖啸':BG.cry(s,p,t);break;
      case '夜鬼淘金':steal(s,p,t);BG.hurt(s,p,2);break;
      case '时空酒馆':{
        BG.refresh(s,p);
        const higher=level(s,p,Math.min(7,p.tier+1));
        for(const u of any(s,row(p),2))replace(s,p,u,BG.pick(s,higher));
        break;
      }
      case '添砖加瓦':{
        const u=BG.pick(s,shop);if(u){BG.buff(u,0,u.hp);steal(s,p,u)}
        break;
      }
      case '要发财了！':h[n]=true;BG.golden(s,p,t);break;
      case '探险者领队':if(!echo)add(h,'expense');BG.offer(s,p,level(s,p,p.tier));break;
      case '归我了':h.raf=true;break;
      case '鲍勃的豪夺':rerollAs(s,p,previous(s,p).map(u=>BG.base(u)));break;
      case '红龙女王':BG.offer(s,p,typed(s,p,'龙'));break;
      case '奥术变易':{
        const k=Math.min(tavern(t)?6:7,tier(t)+buddy(p,'TB_BaconShop_HERO_58'));
        const ids=level(s,p,k,tavern(t)).filter(id=>id!==t.id);
        replace(s,p,t,BG.pick(s,ids));break;
      }
      case '禁锢':t.data.unlock=s.turn+2;steal(s,p,t);break;
      case '埋藏的宝藏':
        if(add(h,'digs')===4){
          h.digs=0;
          const u=BG.unit(s,BG.pick(s,pool(s,p)));
          BG.golden(s,p,u);BG.give(s,p,u);
        }
        break;
      case '变废为宝':BG.coins(p,tier(t)*buddy(p,'TB_BaconShop_HERO_67'));remove(b,t);BG.release(s,t);BG.offer(s,p,level(s,p,Math.max(1,tier(t)-1)));break;
      case '招财小猪':h[n]=true;BG.coins(p,s.turn+1);break;
      case '强买强换':{
        const v=BG.pick(s,shop),pos=remove(b,t);
        if(v&&pos>=0){p.shop.splice(p.shop.indexOf(v),1,t);BG.summon(s,p,v,pos)}
        break;
      }
      case '友好投注':{
        const a=BG.pick(s,s.players.filter(q=>q!==p&&!q.out&&q.nextEnemy!=null&&q.nextEnemy!==p.i&&s.players[q.nextEnemy]));
        if(a)BG.choice(s,p,[a.hero,s.players[a.nextEnemy].hero],'猜测胜者','h:bet',{a:a.i,b:a.nextEnemy});
        break;
      }
      case '三个愿望':add(h,'wishes');give(s,p,BG.pick(s,twins(s,p)));break;
      case '宣泄怒火':h.rage=true;break;
      case '亲见圣光':t.atk=t.hp=t.maxHp=2;steal(s,p,t);break;
      case '血脉连接':give(s,p,GEM,2);break;
      case '灵魂互换':{
        const a=both(p).find(u=>u.uid===r.soul);
        if(!a){r.soul=t.uid;allowAgain(p,power);BG.log(s,p,'再选择一个随从');break}
        const attack=a.atk;
        BG.tempBuff(a,t.atk,0);BG.tempBuff(t,attack,0);delete r.soul;break;
      }
      case '吞噬':{
        const a=t.atk,hp=t.hp;
        const count=BG.base(t)==='BG20_HERO_301_Buddy'?(t.golden?3:2):1;
        BG.sell(s,p,t);bump(any(s,b,count),a,hp);break;
      }
      case '定罪':bump(any(s,b,1+(h.line||0)),1+(h.off||0),1+(h.def||0));break;
      case '杜加尔的狮鹫':BG.choice(s,p,[1,2,3].map(i=>'BG20_HERO_283p_t'+i),'选择新航线','h:flight');break;
      case '间谍探查':BG.offer(s,p,unique(upcoming(s,p).map(u=>BG.base(u))));break;
      case '搅动汤锅':{
        (h.pot??=[]).push(t.id);
        remove(b,t);remove(p.shop,t);BG.release(s,t);
        if(h.pot.length>=3){
          const tribes=s.tribes.filter(type=>h.pot.some(id=>matches(id,type)));
          const ids=pool(s,p).filter(id=>tribes.some(type=>matches(id,type)));
          if(ids.length)BG.offer(s,p,ids);else give(s,p,'BG28_521t');
          h.pot=[];
        }break;
      }
      case '子弹上膛':remove(p.shop,t);h.ammo=t;give(s,p,BG.base(t),buddy(p,'BG22_HERO_000'));break;
      case '拥抱元素':BG.choice(s,p,[1,2,3,4].map(i=>'BG22_HERO_001p_t'+i),'唤起元素','h:element');break;
      case '特邀侦探':{
        const ids=s.players[p.nextEnemy].heroData.lastWar, right=BG.pick(s,ids);
        const other=BG.pick(s,pool(s,p).filter(id=>!ids.includes(id)));
        pick(s,p,[right,other],'哪一张来自下一个对手？','h:guess',{right});break;
      }
      case '完美犯罪':h.heist=s.turn;for(const u of [...p.shop])steal(s,p,u);break;
      case '重拾灵魂':BG.offer(s,p,unique(h.lastDead.map(id=>BG.base(id))));break;
      case '咒罚符文':{
        const pos=remove(b,t);
        if(pos>=0){globalThis.BGFight?.rattle?.(s,p,t,pos);BG.release(s,t);random(s,p,typed(s,p,'亡灵'))}
        break;
      }
      case '构造亡灵':add(h,'crafts');pick(s,p,parts(s,p),'选择第一个亡灵部件','h:parts');break;
      case '飞速复活':h.gore=t.uid;break;
      case '签约新人':BG.offer(s,p,buddies(s));break;
      case '大调颂歌':BG.buff(t,p.tier,0);break;
      case '小调颂歌':BG.buff(t,0,p.tier);break;
      case '好运当投':{
        const d=1+BG.rand(s,6);BG.coins(p,d);h.roll=s.turn+d+1;BG.log(s,p,'掷出'+d+'点');break;
      }
      case '九蛙赐福':random(s,p,spells(s,p));break;
      case '古树的智慧':add(f,'cap');break;
      case '星系投影':give(s,p,h.lastSpell);h.projection=s.turn;break;
      case '克隆展览':h[n]=true;BG.summon(s,p,copy(s,t));break;
      case '奥术知识':add(f,'spellDiscount');break;
      case '孵化池':case '进化腔':
        h.hatch=s.turn;
        change(p,power,n==='孵化池'?'BG31_HERO_811p2':'BG31_HERO_811p3');
        if(p.power!==power&&f.extraPower!==power){if(name(p.power)==='进化腔')p.used=true;if(name(f.extraPower)==='进化腔')f.extraUsed=true}
        break;
      case '法力时刻':
        BG.refresh(s,p);
        for(const u of [...p.shop])replace(s,p,u,BG.pick(s,spells(s,p)));
        break;
      case '孵化':BG.discard(s,p,t);random(s,p,typed(s,p,'畸变怪'));break;
      case '黑暗仪式':{
        linked(s,p,pool(s,p));break;
      }
      case '战术利刃':BG.offer(s,p,level(s,p,Math.min(7,1+(r.minions||0))));break;
    }
  }

  function init(s,p,power){
    const n=name(power), h=p.heroData;
    switch(n){
      case '远行计划':
        p.flags.skipUntil=1;
        for(const k of [6,4,2])pick(s,p,level(s,p,k),'远行计划 · 等级'+k,'h:lock',{tierLock:k});
        break;
      case '永恒黎明':p.flags.skipUntil=1;break;
      case '挂机成瘾':p.flags.skipUntil=2;break;
      case '馆长奇珍':{
        const u=BG.unit(s,'TB_BaconShop_HP_033t');u.venom=true;u.data.all=true;BG.summon(s,p,u);break;
      }
      case '缝合完毕':p.hp+=30;break;
      case '冒险出发！':pick(s,p,options(s,p),'选择英雄技能','h:power',{power});break;
      case '恩佐斯的化身':BG.summon(s,p,'TB_BaconShop_HP_105t');break;
      case '点亮酒馆':add(p.flags,'spellA');add(p.flags,'spellH');break;
      case '为了部落！':boostShop(p,1);break;
      case '驾驶伐木机':BG.summon(s,p,'BG21_HERO_030t');break;
      case '悬案疑云':startQuest(s,p);break;
      case '挑选勇士':pick(s,p,level(s,p,7),'挑选勇士 · 花掉60枚铸币后解锁','h:lock',{spend:60});break;
      case '升空':BG.summon(s,p,SHIP);break;
      case '折跃门':pick(s,p,section('星灵与拦截机').filter(id=>name(id)!=='拦截机'),'折跃门 · 购买14张牌后解锁','h:lock',{buyLock:14},2);break;
      case '孵化池':BG.summon(s,p,LARVA);break;
      case '虚空能量':darkChoice(s,p,level(s,p,5),7);break;
      case '鼠王的故事':h.rat=BG.pick(s,s.tribes);break;
    }
  }
  function begin(s,p,power){
    const n=name(power), h=p.heroData, f=p.flags, turn=s.turn;
    switch(n){
      case '鼠王的故事':h.rat=BG.pick(s,s.tribes.filter(t=>t!==h.rat))||h.rat;break;
      case '挂机成瘾':if(turn===3)for(const k of [3,4])BG.offer(s,p,level(s,p,k));break;
      case '谜之匣':if(turn>=3)randomCast(s,p);break;
      case '香蕉明猩':for(const q of s.players)if(!q.out)give(s,q,BANANA,q===p?2:1);break;
      case '虚空传送门':random(s,p,typed(s,p,'恶魔'),2);break;
      case '洞察未来':p.free++;break;
      case '点亮酒馆':if(turn%3===0){add(f,'spellA');add(f,'spellH')}break;
      case '奖品满墙':if(turn%4===0)prize(s,p,Math.min(4,turn/4));break;
      case '风暴之力':pick(s,p,options(s,p).filter(id=>/主动/.test(card(id).stat)&&!['孵化池','构造亡灵'].includes(name(id))),'选择本回合的技能','h:storm',{power},2);break;
      case '大调颂歌':if(turn%2===0)change(p,power,'BG26_HERO_102p2');break;
      case '小调颂歌':if(turn%2===1)change(p,power,BG.all.find(c=>c.category==='英雄技能'&&c.name==='大调颂歌').id);break;
      case '神奇宝藏':if(turn===5)trinket(s,p,'小型饰品');break;
      case '藏品增生':if(turn===8)trinket(s,p,'大型饰品');break;
      case '双面之王':if(turn===4)pick(s,p,options(s,p),'替换双面之王 · 第一个技能','h:king',{power});break;
      case '感受毁灭':if(turn%4===0)darkChoice(s,p,pool(s,p));break;
      case '杜加尔的狮鹫':
        if(h.flight&&turn>=h.flight.end){
          for(let i=0;i<=buddy(p,'BG20_HERO_283');i++){
          if(h.flight.n===1)random(s,p,spells(s,p).filter(id=>card(id).cost===1));
          if(h.flight.n===2)BG.coins(p,2);
          if(h.flight.n===3)BG.offer(s,p,level(s,p,p.tier));
          }
          delete h.flight;
        }break;
      case '克尔苏加德的猫':
        for(const q of s.players)if(q!==p&&q.out&&!h.fallen?.includes(q.i)){
          (h.fallen??=[]).push(q.i);
          chooseCopy(s,p,q.board,'从'+name(q.hero)+'的战队中选择');
        }break;
      case '孵化池':case '进化腔':case '雷兽窟':
        for(const u of p.board.filter(u=>BG.base(u).startsWith(LARVA))){
          const max={'孵化池':3,'进化腔':6,'雷兽窟':9}[n];
          pick(s,p,Array.from({length:max},(_,i)=>LARVA+(i+2)),'选择变异形态','h:mutate',{uid:u.uid});
        }break;
    }
  }
  function chooseCopy(s,p,board,title){
    const units=any(s,board,3).map(u=>copy(s,u));
    if(units.length)BG.choice(s,p,units.map(u=>u.id),title,'h:copy',{units});
  }
  function boostShop(p,n){
    add(p.flags,'shopA',n);add(p.flags,'shopH',n);bump(row(p),n);
  }
  function shopTrigger(s,p){
    const h=p.heroData;
    for(const power of powers(p))switch(name(power)){
      case '梦境之门':{
        const id=BG.pick(s,typed(s,p,'龙'));
        if(id&&p.shop.length<8)p.shop.push(newStock(s,p,id));break;
      }
      case '好事成霜':{
        const u=strongest(s,row(p));
        if(!u)break;
        u.data.frozen=true;
        const v=copy(s,u);
        bump([u,v],p.tier*buddy(p,'BG22_HERO_004'));
        if(p.shop.length<8)p.shop.splice(p.shop.indexOf(u),0,v);
        else {const i=p.shop.findIndex(t=>t!==u&&minion(t));if(i>=0){BG.release(s,p.shop[i]);p.shop[i]=v}}
        break;
      }
      case '热闹非凡':for(const u of p.shop)if(BG.rand(s,3)===0)u.data.ticket=true;break;
      case '强化':
        for(let i=0;i<2;i++){
          const u=BG.pick(s,row(p));if(!u)break;
          const k=BG.pick(s,['taunt','shield','windfury','reborn'].filter(k=>!u[k]));
          if(k)u[k]=true;
        }break;
      case '升空':{
        const suffix=p.tier>1?String(p.tier):'';
        const list=section('战列巡航舰与升级').filter(id=>!minion(id)&&(id.match(/\d+$/)?.[0]||'')===suffix);
        const id=BG.pick(s,list);
        if(id&&p.shop.length<8)p.shop.push(BG.unit(s,id));break;
      }
    }
    if(h.hire&&p.shop.length<8){
      const u=newStock(s,p,BG.pick(s,pool(s,p)));
      BG.buff(u,2,2);p.shop.unshift(u);
    }
  }
  function purchase(s,p,u){
    const h=p.heroData,r=p.round, m=minion(u), spell=tavern(u);
    if(m){
      if(h.freePirate&&matches(u,'海盗'))add(r,'trinketPirate');
      if(h.freeCries&&cry(u))add(r,'trinketCry');
      add(h,'bought');add(r,'minions');
      (r.boughtIds??=[]).push(BG.base(u));
    }
    if(spell)add(h,'boughtSpells');
    if(u.id.startsWith(SHIP)&&!m)add(r,'upgrades');
    for(const power of powers(p))switch(name(power)){
      case '买吧，虫子！':if(p.count.buy>=12)change(p,power,'TB_BaconShop_HP_087t');break;
      case '海盗聚会！':if(m&&matches(u,'海盗'))add(h,'pirates');break;
      case '战斗印记':if(m&&cry(u)&&add(h,'criers')===4)give(s,p,'BG_LOE_077');break;
      case '翠绿魔珠':if(m&&bought(p)%3===0)give(s,p,COIN);break;
      case '热闹非凡':if(u.data.ticket&&add(h,'tickets')%3===0)BG.offer(s,p,level(s,p,p.tier));break;
      case '自然的平衡':if(add(h,'levels',tier(u))>=20){h.levels-=20;BG.reward(s,p)}break;
      case '为了部落！':if(m&&bought(p)%3===0)boostShop(p,1);break;
      case '战刃飞旋':if(m&&r.minions===3)give(s,p,BG.pick(s,r.boughtIds));break;
      case '我当船长啦':if(m&&matches(u,'海盗'))BG.coins(p,1);break;
    }
    delete u.data.ticket;
  }
  function finish(s,p){
    const h=p.heroData, b=p.board;
    h.lastWar=b.map(u=>BG.base(u));
    for(const power of powers(p))switch(name(power)){
      case '冰冷静滞':p.frozen=true;break;
      case '古神恩典':for(let i=0;i<s.turn&&b.length;i++)BG.buff(BG.pick(s,b),1,1);break;
      case '萨弗拉斯':if(b.length)bump([b[0],b[b.length-1]],8);break;
      case '蓄势和声':if(s.turn%3===0&&p.hand.length)give(s,p,BG.base(p.hand[0]));break;
    }
    for(const u of [...b]){
      if(BG.base(u)===LARVA+'3')BG.buff(u,0,p.tier*(u.golden?2:1));
      if(u.data.ship?.磁)random(s,p,pool(s,p).filter(magnetic),u.data.ship.磁);
      if(u.data.gruul)bump([u],4*u.data.gruul);
    }
    if(h.repeatCoin){give(s,p,'BGS_Treasures_014',h.repeatCoin);h.repeatCoin=0}
  }
  function after(s,p,x){
    const h=p.heroData;
    h.won=!!x.won;
    h.previous=(s.players[p.lastEnemy??p.nextEnemy]?.board||[]).map(u=>({id:u.id}));
    for(const power of powers(p))switch(name(power)){
      case '血怒':if(h.dmg>=150)change(p,power,'TB_BaconShop_HP_036t');break;
      case '恶魔猎手训练':if(h.attacks>=14)change(p,power,'TB_BaconShop_HP_065t2');break;
      case '定罪':BG.choice(s,p,['BG21_HERO_000_Buddyt','BG21_HERO_000_Buddyt2','BG21_HERO_000p_t1'],'强化定罪','h:stance');break;
      case '敲打机械':{
        const n=Math.floor((h.deaths||0)/9);
        random(s,p,typed(s,p,'机械'),n-(h.mechGifts||0));h.mechGifts=n;break;
      }
      case '英勇鼓舞':{
        const n=Math.floor((h.attacks||0)/15);
        for(let i=h.courage||0;i<n;i++)BG.reward(s,p);
        h.courage=n;break;
      }
    }
    for(const u of p.board.concat(p.hand,p.shop))if(u.data.gild){
      const [id,atk,hp]=u.data.gild;
      u.id=id;u.golden=false;BG.buff(u,-atk,-hp);delete u.data.gild;
    }
    if(h.ammo)BG.release(s,h.ammo);
    for(const k of ['raf','rage','ammo','element','gore','flop'])delete h[k];
    if(h.storm){change(p,h.storm.temp,h.storm.power);delete h.storm}
  }
  function trigger(s,p,event,x={}){
    const h=p.heroData, r=p.round, u=x.u;
    switch(event){
      case 'init':for(const power of powers(p))init(s,p,power);break;
      case 'start':
        if(h.bet!=null){if(s.players[h.bet]?.heroData.won)give(s,p,COIN,3);delete h.bet}
        if(h.free)p.free+=h.free;
        for(const power of powers(p))begin(s,p,power);
        break;
      case 'spend':add(h,'spent',x.cost??x.n??0);break;
      case 'buy':purchase(s,p,u);break;
      case 'sell':
        if(!minion(u))break;
        add(h,'sold');
        if(has(p,'理财之道'))add(p.flags,'nextGold');
        if(has(p,'愿者上钩')&&h.sold%5===0)random(s,p,typed(s,p,'鱼人'));
        if(u.data.hats&&p.board.length){
          const v=BG.pick(s,p.board);bump([v],u.data.hats);add(v.data,'hats',u.data.hats);
        }break;
      case 'upgrade':if(has(p,'永远绽放'))BG.coins(p,2);break;
      case 'refresh':shopTrigger(s,p);break;
      case 'play':
        if(u.golden)add(h,'goldPlayed');
        if(has(p,'帽子戏法')){add(u.data,'hats');BG.buff(u,1,1)}
        if(has(p,'雪崩')&&matches(u,'元素')&&add(h,'snow')%3===0)p.upgrade=Math.max(0,p.upgrade-3);
        break;
      case 'spell':if(tavern(u))h.lastSpell=u.id;break;
      case 'end':finish(s,p);break;
      case 'after':after(s,p,x);break;
    }
    if(event==='play'||event==='spell'){
      for(const v of p.board)if(BG.base(v)===LARVA+'9')bump(p.board,v.golden?2:1);
      if(u.data.pair){
        const other=p.hand.find(v=>v.data.pair===u.data.pair);
        if(other)BG.discard(s,p,other);delete u.data.pair;
      }
    }
    darkTrigger(s,p,event,x);
    rewards(s,p,event,x);
  }

  const ship=p=>p.board.find(u=>BG.base(u)===SHIP);
  const buddy=(p,id)=>p.board.reduce((n,u)=>n+(BG.base(u)===id+'_Buddy'?(u.golden?2:1):0),0);
  function choose(s,p,ch,id){
    const h=p.heroData, d=ch.data||{}, u=p.board.find(v=>v.uid===d.uid);
    switch(ch.mode){
      case 'h:replace':replace(s,p,u||p.shop.find(v=>v.uid===d.uid),id);break;
      case 'h:secret':(p.flags.secrets??=[]).push(id);if(d.again)pick(s,p,secrets(p),'选择另一个奥秘','h:secret');break;
      case 'h:power':change(p,d.power,id);init(s,p,id);break;
      case 'h:king':
        change(p,d.power,id);init(s,p,id);
        pick(s,p,options(s,p),'第二个英雄技能','h:extra');break;
      case 'h:extra':p.flags.extraPower=id;p.flags.extraUsed=false;init(s,p,id);break;
      case 'h:storm':h.storm={power:d.power,temp:id};change(p,d.power,id);break;
      case 'h:bet':h.bet=s.players[d.a].hero===id?d.a:d.b;break;
      case 'h:copy':give(s,p,d.units.find(v=>v.id===id));break;
      case 'h:flight':{
        const n=Number(id.slice(-1));h.flight={n,end:s.turn+n};break;
      }
      case 'h:element':
        h.element=name(id).slice(0,2);
        for(const v of p.board)if(BG.base(v)==='BG22_HERO_001_Buddy')v.data.element=h.element;
        break;
      case 'h:guess':
        if(id===d.right){give(s,p,COIN);give(s,p,id,buddy(p,'BG23_HERO_303'));BG.log(s,p,'猜对了！')}
        else BG.log(s,p,'正确答案是'+name(d.right));break;
      case 'h:stance':add(h,{'进攻姿态':'off','防御姿态':'def','结阵姿态':'line'}[name(id)]);break;
      case 'h:lock':{
        const v=BG.unit(s,id);Object.assign(v.data,d);BG.give(s,p,v);break;
      }
      case 'h:mutate':
        if(u){
          const after=BG.unit(s,id),natural=[];
          for(const k of ['taunt','windfury','cleave','venom','stealth']){
            const keep=!!u[k]&&!u.data.natural?.includes(k);
            if((k==='stealth'&&name(id)==='潜伏者')||after[k])natural.push(k);
            u[k]=keep||natural.includes(k);
          }
          u.data.natural=natural;
          u.id=u.golden?card(id).gold||id:id;
        }break;
      case 'h:parts':{
        if(!d.first){
          const ids=parts(s,p).filter(v=>v!==id);
          pick(s,p,ids.length?ids:[id],'选择第二个亡灵部件','h:parts',{first:id});break;
        }
        const v=BG.unit(s,'BG25_HERO_100pt');
        v.data.parts=[d.first,id];
        v.atk=0;v.hp=v.maxHp=0;
        for(const part of v.data.parts){
          const w=BG.unit(s,part);
          BG.buff(v,w.atk,w.hp);
          for(const k of ['taunt','shield','windfury','reborn','venom','poison','cleave','sturdy'])if(w[k])v[k]=true;
        }
        BG.give(s,p,v);break;
      }
      case 'h:dark':{
        const v=BG.unit(s,id);if(d.unlock)v.data.unlock=d.unlock;
        if(d.gold){BG.golden(s,p,v);v.data.noReward=true}
        dark(s,p,v,d.gifts[id]);BG.give(s,p,v);break;
      }
      case 'h:quest':h.quest=d.quests[id];break;
      case 'h:forge':{
        const v=BG.unit(s,id);
        if(d.stats)v.atk=v.hp=v.maxHp=d.stats;
        if(d.factory)h.effects[d.factory].id=id;
        BG.give(s,p,v);BG.trigger(s,p,'discover',{u:v});break;
      }
      case 'h:trinket':{
        const cost=card(id).cost||0;
        if(cost>p.gold)return false;
        BG.spend(s,p,cost);

        (h.trinkets??=[]).push(id);effect(s,p,id,'acquire',{});break;
      }
      default:return false;
    }
    return true;
  }

  function prize(s,p,n=1){
    const k=Math.max(1,Math.min(4,n));
    pick(s,p,section('暗月奖品等级'+k),'暗月奖品 · 等级'+k);
  }
  function wheel(s,p){
    const id=BG.pick(s,section('尤格-萨隆的命运之轮'));
    BG.log(s,p,'命运之轮 · '+name(id));
    switch(name(id)){
      case '神秘魔盒':p.heroData.box=true;break;
      case '命运之手':for(let i=0;i<2;i++)random(s,p,section('暗月奖品等级'+(1+BG.rand(s,4))));break;
      case '血肉诅咒':{
        const [a,b]=any(s,p.board,2);if(b)BG.buff(a,b.atk,b.hp);break;
      }
      case '吞噬之饥':{
        for(const v of row(p)){const u=BG.pick(s,p.board);if(u)BG.buff(u,v.atk,v.hp)}
        BG.refresh(s,p);break;
      }
      case '燃烧权杖':{
        const a=both(p);
        for(let i=0;i<80;i++){const v=a[BG.rand(s,a.length+2)];if(!v)break;BG.buff(v,10,10)}
        break;
      }
      case '夺心护目镜':randomCast(s,p,4);break;
    }
    return id;
  }
  function target(s,p,u){
    if(u.id.startsWith(SHIP))return ship(p)?null:[];
    switch(u.id){
      case 'BG24_Reward_719t':case 'BG26_813t':return p.board.filter(v=>!v.golden&&card(v).gold);
      case 'BG24_Reward_718t':return p.board.concat(p.shop).filter(v=>!v.golden);
      case 'BG27_Reward_504t':case 'BG30_MagicItem_416t':return both(p).filter(v=>tier(v)<7);
      case 'BG32_MagicItem_892t':return both(p).filter(v=>matches(v,'鱼人'));
      case 'BG35_MagicItem_306t':case 'BG35_MagicItem_733t':return p.board.filter(v=>matches(v,'亡灵'));
      case 'BG35_MagicItem_817t':return both(p).filter(v=>tier(v)<=3);
      case 'BG35_MagicItem_872t':return both(p).filter(v=>matches(v,'野兽'));
      case 'BG36_MagicItem_208t':return p.board.filter(v=>trait(v,'亡语'));
      case 'BG35_MagicItem_755t':return null;
    }
    if(!u.id.startsWith('BGS_Treasures_'))return undefined;
    switch(name(u)){
      case '格鲁尔的威力':case '护馆保镖':case '爱宠福利':case '圣光在售':return p.board;
      case '回头客':case '提高身价':return p.board.filter(v=>!v.golden);
      case '笼中之鼠':return both(p);
      default:return null;
    }
  }
  function cast(s,p,u,t){
    const id=u.id, h=p.heroData, r=p.round;
    if(id.startsWith(SHIP)){
      const v=ship(p);if(!v)return true;
      const a=v.data.ship??={}, n=Number(card(u).text.match(/\d+/)?.[0]||1);
      switch(name(u)){
        case '高速旋翼':BG.buff(v,n,0);break;
        case '智能伺服器':BG.buff(v,0,n);break;
        case '大和炮':add(a,'炮',n);break;
        case '强化弹道':add(a,'进',n);break;
        case '卡度休斯反应堆':add(a,'亡',n);break;
        case '高级建造':add(a,'免');break;
        case '加固地堡':add(a,'磁');break;
        case '飞弹舱':a.翻=true;break;
        case '超级电容器':a.复=true;v.reborn=true;break;
      }
      return true;
    }
    switch(id){
      case 'BG24_Reward_719t':{
        const before=[t.id,t.atk,t.maxHp];BG.golden(s,p,t);
        t.data.gild=[before[0],t.atk-before[1],t.maxHp-before[2]];return true;
      }
      case 'BG24_Reward_718t':remove(p.board,t);remove(p.shop,t);BG.give(s,p,t);return true;
      case 'BG27_Reward_504t':replace(s,p,t,BG.pick(s,level(s,p,tier(t)+1)));return true;
      case 'BG26_813t':BG.golden(s,p,t);return true;
      case 'BG30_MagicItem_416t':pick(s,p,level(s,p,tier(t)+1),'选择变形后的随从','h:replace',{uid:t.uid});return true;
      case 'BG32_MagicItem_892t':{
        const key=BG.pick(s,['taunt','shield','windfury','reborn'].filter(k=>!t[k]));
        if(key)BG.temp(t,key);return true;
      }
      case 'BG35_MagicItem_306t':case 'BG35_MagicItem_733t':{
        const pos=remove(p.board,t);
        if(pos>=0){globalThis.BGFight?.rattle?.(s,p,t,pos);BG.release(s,t);random(s,p,typed(s,p,'亡灵'),id.endsWith('733t')?2:1)}
        return true;
      }
      case 'BG35_MagicItem_755t':{
        BG.refresh(s,p);
        const ids=pool(s,p).filter(cry);
        if(ids.length)for(const v of [...p.shop]){
          const i=p.shop.indexOf(v);replace(s,p,v,BG.pick(s,ids));p.shop[i].data.discount=2;
        }
        return true;
      }
      case 'BG35_MagicItem_817t':give(s,p,BG.base(t));return true;
      case 'BG35_MagicItem_872t':BG.tempBuff(t,2,2);BG.temp(t,'reborn');return true;
      case 'BG36_MagicItem_208t':globalThis.BGFight?.rattle?.(s,p,t,p.board.indexOf(t));return true;
    }
    if(!id.startsWith('BGS_Treasures_')){
      if(id==='BG35_MagicItem_812t'){prize(s,p,3);return true}
      return false;
    }
    switch(name(u)){
      case '抽卡赠礼':BG.offer(s,p,level(s,p,1));break;
      case '珍藏好酒':boostShop(p,1);break;
      case '摇起来吧':add(h,'free');break;
      case '物色新人':h.hire=true;break;
      case '一串香蕉':give(s,p,BANANA,2);break;
      case '摊开的秘典':random(s,p,spells(s,p).filter(v=>card(v).cost>=2));break;
      case '化作结晶':add(p.flags,'spellA');add(p.flags,'spellH');break;
      case '酒馆异变':
        for(const v of [...p.shop])replace(s,p,v,BG.pick(s,level(s,p,Math.min(tavern(v)?6:7,tier(v)+1),tavern(v))));
        break;
      case '格鲁尔的威力':add(t.data,'gruul');break;
      case '时光飞贼':BG.offer(s,p,previous(s,p).map(v=>BG.base(v)));break;
      case '免费酬宾':BG.offer(s,p,level(s,p,p.tier));break;
      case '无穷铸币':BG.coins(p,1);add(h,'repeatCoin');break;
      case '笼中之鼠':BG.buff(t,t.atk+4,0);break;
      case '护馆保镖':t.taunt=true;BG.buff(t,0,t.hp);break;
      case '布莱恩的好戏':add(r,'extraCry');break;
      case '魔皇草花枝':BG.offer(s,p,level(s,p,p.tier,true));break;
      case '重新训练':pick(s,p,options(s,p),'发现新的英雄技能','h:power',{power:p.power});break;
      case '圣光在售':BG.buff(t,10,0);t.shield=true;break;
      case '香蕉满手':give(s,p,BANANA,10);break;
      case '顶级优选':BG.offer(s,p,level(s,p,Math.min(7,p.tier+1)));break;
      case '回头客':remove(p.board,t);BG.buff(t,6,6);BG.give(s,p,t);break;
      case '金光闪闪':BG.golden(s,p,BG.pick(s,row(p)));break;
      case '夺心护目镜':for(const v of [...p.shop])steal(s,p,v);BG.refresh(s,p);break;
      case '底价销售':add(r,'sale');break;
      case '提高身价':remove(p.board,t);BG.golden(s,p,t);BG.give(s,p,t);break;
      case '亲友折扣':h.cheap=true;break;
      case '酒水免单':p.free+=5;add(h,'free',5);break;
      case '再来一轮':BG.coins(p,12);break;
      case '爱宠福利':t.shield=t.windfury=true;BG.buff(t,15,15);break;
      case '超级赢家':for(const k of [1,2,3])prize(s,p,k);break;
      case '精美金杯':random(s,p,spells(s,p),10);break;
    }
    return true;
  }

  function darks(s,p,u){
    return section('黑暗之赐候选效果').filter(id=>{
      if(u.data?.dark?.includes(id))return false;
      switch(name(id)){
        case '神明崇拜':return !!p.god;
        case '吼声回荡':return cry(u);
        case '死亡之口':return trait(u,'亡语');
        case '托雷斯的祝福':return !!u.shield;
        case '磁性极化':return matches(u,'机械')&&s.tribes.includes('机械');
        case '镀金随从':return !u.golden&&!!card(u).gold;
        case '恶魔学识':return s.tribes.includes('恶魔');
        case '时光倒转':return /在你的回合结束时/.test(card(u).text);
        case '沉没的传承':case '高超效率':case '稳健成长':case '泰坦之力':return false;
        case '死亡之拥':return true;
        default:return !id.match(/\dt$/);
      }
    });
  }
  function darkChoice(s,p,list,unlock,gold=false){
    const ids=any(s,unique(list),3),gifts={},labels={};
    for(const id of ids){
      const u=BG.unit(s,id),gift=BG.pick(s,darks(s,p,u).filter(id=>!gold||name(id)!=='镀金随从'));gifts[id]=gift;
      labels[id]=name(gift)+' · '+card(gift).text;
    }
    if(ids.length)BG.choice(s,p,ids,'选择一张具有黑暗之赐的随从牌','h:dark',{gifts,labels,unlock,gold});
  }
  function dark(s,p,u,id){
    if(!u)return;
    id=id||BG.pick(s,darks(s,p,u));if(!id)return;
    (u.data.dark??=[]).push(id);
    const k=name(id);u.data.darkTurn=s.turn;
    switch(k){
      case '双重幻象':{
        const v=BG.unit(s,u.id);
        if(u.data.unlock)v.data.unlock=u.data.unlock;BG.give(s,p,v);break;
      }
      case '回荡恐怖':u.reborn=true;break;
      case '坚韧刚毅':BG.buff(u,5,5);break;
      case '敌意难息':BG.buff(u,15,0);break;
      case '暴烈毒性':u.venom=true;break;
      case '正在孵化':BG.buff(u,6,6);break;
      case '融合怪':u.data.all=true;break;
      case '进攻献祭':BG.buff(u,10,0);break;
      case '防御献祭':BG.buff(u,0,10);break;
      case '隐秘鬼祟':u.stealth=true;break;
      case '顽强抗性':BG.buff(u,0,15);break;
      case '鹰身人之爪':u.shield=u.windfury=true;break;
      case '镀金随从':BG.golden(s,p,u);u.data.noReward=true;break;
      case '厌弃渎神':BG.buff(u,p.count.discard*3,p.count.discard*2);break;
      case '死亡之拥':bump([u],(p.count.rattle||0)*(id.endsWith('29t')?1:2));break;
      case '战争之痕':bump([u],p.count.cry*(id.endsWith('28t')?2:3));break;
      case '法术虹吸':bump([u],p.count.tavern*(id.endsWith('30t')?2:3));break;
    }
    return id;
  }
  function darkTrigger(s,p,e,x){
    if(!['start','end','play','spell','discard','cry'].includes(e))return;
    for(const u of [...p.board,...p.hand])for(const id of u.data.dark||[]){
      const k=name(id), active=p.board.includes(u), age=s.turn-(u.data.darkTurn||1);
      if(e==='discard'&&k==='厌弃渎神')BG.buff(u,3,2);
      if(e==='cry'&&k==='战争之痕')bump([u],id.endsWith('28t')?2:3);
      if(e==='spell'&&k==='法术虹吸'&&tavern(x.u))bump([u],id.endsWith('30t')?2:3);
      if(e==='start'&&k==='正在孵化'&&age===2)BG.buff(u,u.atk,u.hp);
      if(!active)continue;
      if(e==='start'&&k==='时光倒转')globalThis.BGRecruit?.endEffect?.(s,p,u);
      if(e==='play'||e==='spell'){
        if(k==='敏捷灵动')bump([u],id.endsWith('64t')?4:2);
        if(k==='坚实之盾')BG.buff(u,0,2);
        if(k==='锋锐之剑')BG.buff(u,3,0);
      }
      if(e==='end'){
        if(k==='不断复制'&&age%2===1)give(s,p,BG.base(u));
        if(k==='同类亲和'&&age%2===1)random(s,p,pool(s,p).filter(t=>s.tribes.some(a=>matches(t,a)&&matches(u,a))));
        if(k==='吼声回荡')BG.cry(s,p,u);
        if(k==='磁性极化'){
          const v=BG.pick(s,pool(s,p).filter(magnetic));if(v)globalThis.BGRecruit?.magnet?.(s,p,BG.unit(s,v),u);
        }
      }
    }
  }

  function linked(s,p,ids){
    if(!ids.length)return;
    const pair=add(p.heroData,'pairs')+'@'+p.i;
    for(let i=0;i<2;i++){
      const u=BG.unit(s,BG.pick(s,ids));u.data.pair=pair;BG.give(s,p,u);
    }
  }
  function craft(s,p,id){
    const u=BG.unit(s,id);u.data.crafted=true;BG.give(s,p,u);
  }
  function again(s,p,u,t){
    if(p.heroData.recasting)return;
    const targets=BG.target(s,p,u);
    if(targets&&!targets.includes(t))return;
    p.heroData.recasting=true;
    try{BG.cast(s,p,u,t)}finally{delete p.heroData.recasting}
  }
  function repeatEnd(s,p){
    for(const v of [...p.board])if(p.board.includes(v))globalThis.BGRecruit?.endEffect?.(s,p,v);
  }

  const goals={'非凡组合':14,'邀请宾客':6,'采集指纹':12,'集合列队':8,'推演凶案':12,'追查钱财':25,'案情破局':12,'围捕嫌犯':10,'反抗威权':28,'注满坩埚':6};
  const prizes=['失窃的黄金','邪恶双子','纷乱坟墓','金锤','绑票麻袋','鬼魅面具','吉尔尼斯军号','魅影匪徒的吊坠','时间线加速','时空干扰','能量循环','神秘真凶','魔鳍宝物','尖啸零食','煮熟的书','神秘罪碑','美味尤物','受害者的怨灵','秘密宝库','浸血魔典','突破幻象','双头大奖','黄金狗头人的礼物','熔铸室','公开试演','野性巫术','铭文珍藏','恒久之咒','锻金工具','隐秘之财','奇巧珍宝','堂皇宝库'];
  function startQuest(s,p){
    const ids=any(s,section('任务').filter(id=>goals[name(id)]),2),q=any(s,section('任务奖励').filter(id=>prizes.includes(name(id))),2),labels={},quests={};
    ids.forEach((id,i)=>{
      const goal=goals[name(id)], reward=q[i];
      const types=any(s,s.tribes,2);
      const requested=name(reward)==='鬼魅面具'?'在你的回合结束时':name(reward)==='吉尔尼斯军号'?'战吼：':name(reward)==='纷乱坟墓'?'亡语：':null;
      const gift=requested?BG.pick(s,pool(s,p,6).filter(t=>card(t).text.includes(requested))):name(reward)==='神秘真凶'?BG.pick(s,level(s,p,7)):null;
      const text=name(id)==='非凡组合'?'购买14张'+types.join('牌或')+'牌。':card(id).text.replace('0',String(goal));
      const rewardText=card(reward).text.replace('0',name(gift)||'指定随从');
      labels[id]=text+' 奖励 '+name(reward)+' · '+rewardText;
      quests[id]={id,reward,goal,progress:0,types,gift,text,rewardText};
    });
    BG.choice(s,p,ids,'选择悬案与奖励','h:quest',{quests,labels});
  }
  function questDescription(p){
    const q=p.heroData.quest;
    if(!q)return '';
    return (q.done?'已完成':(q.text||name(q.id))+' '+q.progress+'/'+q.goal)+' · '+name(q.reward)+' '+(q.rewardText||card(q.reward).text);
  }
  function rewards(s,p,e,x){
    const h=p.heroData,q=h.quest;
    if(q&&!q.done){
      switch(name(q.id)){
        case '非凡组合':if(e==='buy'&&q.types.some(t=>matches(x.u,t)))q.progress++;break;
        case '邀请宾客':q.progress=bought(p);break;
        case '采集指纹':if(e==='gain')q.progress++;break;
        case '集合列队':if(e==='summon')q.progress++;break;
        case '推演凶案':q.progress=h.deaths||0;break;
        case '追查钱财':q.progress=h.spent||0;break;
        case '案情破局':q.progress=h.attacks||0;break;
        case '围捕嫌犯':q.progress=h.kills||0;break;
        case '反抗威权':q.progress=p.board.reduce((n,v)=>n+v.atk,0);break;
        case '注满坩埚':q.progress=p.count.spell;break;
      }
      if(q.progress>=q.goal){
        q.done=true;BG.log(s,p,'完成任务 · '+name(q.reward));effect(s,p,q.reward,'acquire',{});
      }
    }else if(q?.done)effect(s,p,q.reward,e,x);
    for(const id of [...(h.trinkets||[])])effect(s,p,id,e,x);
  }
  const trinketSpells=['古神信物','典狱长标签','鲜活气泡','蛇首之杖','漂浮蜡烛套装','切米尔拼贴画'];
  const portraits={
    '低音提琴鱼人肖像':'BG26_350','瑞文戴尔肖像':'BG25_354',
    '巨怪肖像':'BG31_360','操纵者肖像':'BG_EX1_564','摩戈尔肖像':'BG27_513',
    '诗心龙肖像':'BG34_Giant_314','B-Box拳手肖像':'BG26_149','黑客鱼人肖像':'BG31_148',
    '好斗的斥候肖像':'BG32_330','诈骗犯肖像':'BG31_826','私掠者肖像':'BG33_825',
  };
  const eachStart={'商贩元素肖像':'BGS_115','砰砰的怪物肖像':'BG31_176','餐具肖像':'BG34_272'};
  const trinkets=[
    // 纯战斗效果由 BGFight 读取 heroData.trinkets 结算。
    '神圣重槌','猪猪储蓄罐','达拉然之眼','天灾之杖','怨毒熏香','参训证书','瓶装冰灵',
    '光羽标签','铁炉堡锻砧','防护戒指','罐装宝石','先锋标签','猛猿标签','青铜龙时钟',
    '戏剧鱼人标签','鲜血魔像标签','灵魂酵罐','獠牙脚链','牧人号角','强固之盾','葬礼花环',
    '精灵龙鳞','全能辅食','邪恶试验','死亡护命匣',
    '辐光护手','鲍勃摇头玩偶','战鼓','神秘宝珠','战队口哨',
    ...trinketSpells,...Object.keys(portraits),...Object.keys(eachStart),
    '幸运猫咪','异变神龛','鬃尖笔墨套装','野猪之神标签','点金补给','诺米标签','舒适的棺椁',
    '伦德尔标签','普崔塞德标签','神秘墓碑','复用电池','积雷标签','袋中旋风','被诅咒的水晶',
    '爱心吊坠','投球手肖像','滑翔龙翼','鱼人语实用手册','黄金吊坠','魔化血刀','防护龟壳',
    '上锁宝箱肖像','黄金残片','泣血之心','蓝鳃脚蹼','副厨师长标签','多彩之泪','吞魔之爪',
    '黄金重槌','巨龙头骨','腐蚀的节杖','摧心怪标签','大教堂模型','尤格糕点','血缚耳环',
    '镜匣','不祥之石','腐蚀的铸币肖像','螺号肖像','口袋工厂','映像吊坠','沉没的船锚','战吼图腾',
    '鲍勃的小费罐','达拉然奶酪轮','艺匠之瓮','鲨鱼火炮','阿格姆标签','旅店老板的炉火',
    '乌祖尔标签','奔波尔霸标签','魔钢战刃','引路蜡烛','迷你船模','电极吸附器','腐蚀秘典','血怒盾牌',
    '暴乱之刃','回收标签','手风琴机器人肖像','馆长标签','鬼魅标签','魔鳍标签','小瞎眼标签',
    '狼头链锤','古神面具','邪恶请柬','虚空坠饰','邪恶魔典','蜂巢之戒','加重护手','爆燃余烬',
    '旅途兑换券','未知宝珠',
    '鱼的肖像','藏宝海湾美酒','旅店老板的酒杯','艾泽拉斯星球仪','磨损的藏宝图','摇滚音乐盒','探险者的望远镜','满当当的钱包','老旧的烛台','水车','冰寒之花','闪光水晶','复苏之光','捣蛋鬼标签','地精钱包','麦迪文之书','魔术师的高帽','废铁回收机标签','珠宝盒','转录打字机','神圣魔杖','戏法手套','调酒机器人的油壶','提克特斯标签','秘密图纸','结实的撬棍','曲奇的搅汤棒','罪碑标签','熔岩提灯','古神秘典','帕格的鱼竿','森林之心','蜡油长枪','沙斯亚尔神坛','玛卓克萨斯匕首'];
  function trinketOptions(s,p,kind,free=false){
    const missing=BG.tribes.filter(t=>!s.tribes.includes(t));
    return BG.all.filter(c=>c.category===kind&&trinkets.includes(c.name)&&(free||c.cost<=p.gold)&&eligible(s,c)
      && (!c.subsets?.length||c.subsets.some(t=>s.tribes.includes(t)))&&!(c.name==='复苏之光'&&p.flags.extraPower)
      && !p.heroData.trinkets?.includes(c.id)
      && !missing.some(t=>c.text.includes(t))
      && !(['手风琴机器人肖像','复用电池'].includes(c.name)&&missing.includes('机械'))
      && !(['好斗的斥候肖像','黑客鱼人肖像','螺号肖像','摩戈尔肖像'].includes(c.name)&&missing.includes('鱼人'))
      && !(['投球手肖像','商贩元素肖像','巨怪肖像'].includes(c.name)&&missing.includes('元素'))
      && !(['私掠者肖像','沉没的船锚'].includes(c.name)&&missing.includes('海盗'))
      && (!['古神面具','腐蚀的节杖','摧心怪标签','沙斯亚尔神坛','邪恶试验'].includes(c.name)||p.god)
      && (!['普崔塞德标签','典狱长标签'].includes(c.name)||s.tribes.includes('亡灵'))
      && (c.name!=='鲍勃摇头玩偶'||p.tier>=3)
      && (c.name!=='辐光护手'||!['梦境之门','升空','好事成霜'].some(k=>has(p,k)))
      && (!['副厨师长标签'].includes(c.name)||powers(p).some(id=>!info(s,p,id).passive))
      && (!['玛卓克萨斯匕首','映像吊坠'].includes(c.name)||p.board.length)
    ).map(c=>c.id);
  }
  function trinket(s,p,kind){
    if(p.heroData.nextSmall){kind='小型饰品';delete p.heroData.nextSmall}
    const ids=any(s,trinketOptions(s,p,kind),4);
    const labels=Object.fromEntries(ids.map(id=>[id,(card(id).cost||0)+' 枚铸币']));
    if(ids.length)BG.choice(s,p,ids,'选择并购买一项'+kind,'h:trinket',{labels});
  }
  function majority(s,p,n){
    const counts=s.tribes.map(type=>p.board.filter(v=>matches(v,type)).length);
    const most=BG.pick(s,s.tribes.filter((t,i)=>counts[i]===Math.max(...counts)));
    return (n?level(s,p,n):pool(s,p)).filter(v=>matches(v,most));
  }
  function eat(s,p,v,t){
    if(v&&t&&remove(p.shop,t)>=0){
      BG.buff(v,t.atk,t.hp);BG.release(s,t);BG.trigger(s,p,'eat',{u:v,t});
    }
  }
  function satellite(s,p,v){
    const u=BG.unit(s,'BG31_171t');u.atk=v.atk;u.hp=u.maxHp=v.hp;BG.give(s,p,u);
  }
  function randomTrinket(s,p,old){
    const kind=card(old).category, h=p.heroData;
    const id=BG.pick(s,trinketOptions(s,p,kind,true).filter(k=>name(k)!=='未知宝珠'));
    const i=h.trinkets.indexOf(old);
    if(id&&i>=0){h.trinkets[i]=id;effect(s,p,id,'acquire',{})}
  }
  function effect(s,p,id,e,x){
    const h=p.heroData, f=p.flags, r=p.round, u=x.u, k=name(id), size=card(id).category==='大型饰品'?2:1;
    const a=(h.effects??={})[id]??={turn:s.turn};
    const age=s.turn-a.turn, now=e==='acquire', start=e==='start', buy=e==='buy'&&minion(u);
    const castSpell=e==='spell', tavernSpell=castSpell&&tavern(u), b=p.board;
    const statSpell=(n=1,m=n)=>{add(f,'spellA',n);add(f,'spellH',m)};
    const ends=arr=>arr.length?[arr[0],arr[arr.length-1]]:[];
    const tribe=t=>b.filter(v=>matches(v,t));
    if((start||now)&&trinketSpells.includes(k))craft(s,p,id+'t');
    if(now&&portraits[k])give(s,p,portraits[k]);
    if((start||now)&&eachStart[k])give(s,p,eachStart[k]);
    switch(k){
      case '金锤':case '绑票麻袋':
        if(start||now)craft(s,p,id+'t');break;
      case '吉尔尼斯军号':
        if(start||now)add(r,'extraCry');
        if(now)give(s,p,h.quest.gift);break;
      case '鬼魅面具':
        if(now)give(s,p,h.quest.gift);
        if(e==='end')repeatEnd(s,p);break;
      case '魅影匪徒的吊坠':
        if(e==='after')chooseCopy(s,p,(s.players[p.lastEnemy]?.board||[]).filter(v=>!v.golden),'选择上一个对手的随从');break;
      case '时间线加速':if(start)give(s,p,'BG27_Reward_504t',2);break;
      case '时空干扰':if(e==='spell'&&tavern(u))again(s,p,u,x.t);break;
      case '能量循环':if(e==='after')random(s,p,spells(s,p),Math.floor((h.lastDead?.length||0)/3));break;
      case '纷乱坟墓':case '神秘真凶':if(now)give(s,p,h.quest.gift);break;
      case '魔鳍宝物':if(start)pick(s,p,spells(s,p),'教会鱼人一个酒馆法术','r:teach');break;
      case '尖啸零食':if(e==='end')for(const v of any(s,p.board.filter(cry),2))BG.cry(s,p,v);break;
      case '煮熟的书':if(buy)bump([u],1+add(a,'n'));break;
      case '神秘罪碑':if(e==='discover')give(s,p,u.id);break;
      case '美味尤物':if(start)wheel(s,p);break;
      case '受害者的怨灵':if(e==='after'&&h.lastDead?.length)give(s,p,BG.base(h.lastDead.at(-1)));break;
      case '秘密宝库':if(start)BG.coins(p,add(a,'n'));break;
      case '浸血魔典':if(now)h.cheap=true;break;
      case '突破幻象':if(now)add(h,'sale');break;
      case '双头大奖':if(e==='buy'&&r.buy===1)give(s,p,u.id);break;
      case '黄金狗头人的礼物':if(e==='refresh'&&add(a,'n')%5===0)BG.golden(s,p,strongest(s,row(p)));break;
      case '熔铸室':if(start)BG.golden(s,p,BG.pick(s,p.board.filter(v=>tier(v)===Math.min(age,7)&&!v.golden)));break;
      case '公开试演':if(start)BG.offer(s,p,buddies(s));break;
      case '野性巫术':if(start)randomCast(s,p,5);break;
      case '铭文珍藏':if(start)random(s,p,spells(s,p),3);break;
      case '恒久之咒':if(now){add(f,'spellA',2);add(f,'spellH')}break;
      case '锻金工具':if(start)BG.golden(s,p,strongest(s,row(p)));break;
      case '隐秘之财':if(now){give(s,p,'BG33_Reward_012t');add(f,'cap',5)}break;
      case '奇巧珍宝':case '堂皇宝库':if(start&&age===1){BG.coins(p,4);trinket(s,p,k==='奇巧珍宝'?'小型饰品':'大型饰品')}break;
      case '死亡护命匣':if(now)BG.offer(s,p,pool(s,p).filter(v=>/亡语[：，]/.test(card(v).text)));break;
      case '辐光护手':
        if(now)boostShop(p,3);
        if(now||e==='refresh'){
          const ids=pool(s,p);
          while(p.shop.length<7&&ids.length)p.shop.push(newStock(s,p,BG.pick(s,ids)));
        }break;
      case '鲍勃摇头玩偶':
        if(now)BG.coins(p,3);
        if(e==='refresh')for(const v of [...p.shop])if(tier(v)<3&&(minion(v)||tavern(v))){
          const high=(tavern(v)?spells(s,p):pool(s,p)).filter(t=>tier(t)>=3);
          replace(s,p,v,BG.pick(s,high));
        }break;
      case '战鼓':
        if(now||start){add(r,'extraCry',2);r.drum=true}
        if(e==='cry'&&r.drum){r.extraCry=Math.max(0,r.extraCry-2);delete r.drum}
        break;
      case '神秘宝珠':if(now){BG.coins(p,10);h.nextSmall=true}break;
      case '战队口哨':
        if(now){p.free++;a.waiting=true}
        if(e==='refresh'&&!x.auto&&a.waiting){
          delete a.waiting;
          const old=row(p);for(const v of b){
            const w=old.shift();
            if(w)replace(s,p,w,BG.base(v));else if(p.shop.length<8)p.shop.push(newStock(s,p,BG.base(v)));
          }
        }break;
      case '幸运猫咪':case '积雷标签':case '泣血之心':
        if(e==='after'){
          const [limit,type]={'幸运猫咪':[6,'野兽'],'积雷标签':[5,'机械'],'泣血之心':[8,'亡灵']}[k];
          const count=add(a,'n',h.lastDead?.length||0);
          random(s,p,typed(s,p,type),Math.floor(count/limit));a.n%=limit;
        }break;
      case '异变神龛':
        if(now)for(const v of [...b])replace(s,p,v,BG.pick(s,level(s,p,4)));break;
      case '鬃尖笔墨套装':if(e==='after')add(f,'gemH',Math.floor((h.lastDead?.length||0)/3));break;
      case '野猪之神标签':
        if(now){add(f,'gemA',size+1);add(f,'gemH',2*size-1);give(s,p,GEM,2*size+1)}break;
      case '点金补给':if(e==='end'&&(age+1)%3===0)give(s,p,'BG26_813t');break;
      case '诺米标签':{
        if(e==='play'&&matches(u,'元素'))add(a,'n');
        if(e==='refresh'||e==='play'||e==='start'){
          const diffA=size===1?3:5,diffH=size===1?2:5;
          for(const v of row(p).filter(v=>matches(v,'元素'))){
            const n=(a.n||0)-(v.data[id]||0);
            if(n>0){BG.buff(v,diffA*n,diffH*n);v.data[id]=a.n}
          }
        }break;
      }
      case '舒适的棺椁':if(tavernSpell)add(f,'undeadA',size);break;
      case '伦德尔标签':if(now||e==='end')steal(s,p,strongest(s,p.shop));break;
      case '普崔塞德标签':if(now||start&&age%2===0)pick(s,p,parts(s,p),'选择第一个亡灵部件','h:parts');break;
      case '神秘墓碑':if(e==='end')add(f,'undeadA',2);break;
      case '复用电池':if(buy&&add(r,id)<=2)satellite(s,p,u);break;
      case '袋中旋风':if(now||start)for(let i=0;i<(size===1?1:now?4:2);i++)BG.cast(s,p,'BG34_444');break;
      case '被诅咒的水晶':if(e==='refresh'){add(r,'shopBoost',2);bump(row(p),2)}break;
      case '爱心吊坠':if(castSpell&&b.includes(x.t)){
        const choices=BG.target(s,p,u)?.filter(v=>b.includes(v)&&v!==x.t);
        if(choices?.length)again(s,p,u,BG.pick(s,choices));
      }break;
      case '投球手肖像':
        if(size===1){if(start||now)random(s,p,['BG31_816','BG31_818'])}
        else if(now||e==='play'&&matches(u,'元素')&&add(a,'n')%11===0)give(s,p,'BG31_819');
        break;
      case '滑翔龙翼':if(e==='play'||castSpell)bump(any(s,tribe('龙')),4);break;
      case '鱼人语实用手册':if(e==='play')bump([p.hand.find(minion)],5*size);break;
      case '黄金吊坠':if(now||start)BG.golden(s,p,BG.pick(s,b.filter(v=>!v.golden&&tier(v)<=4&&card(v).gold)));break;
      case '魔化血刀':if(tavernSpell)boostShop(p,1);break;
      case '防护龟壳':if(e==='play'&&r.play===1)u.shield=true;break;
      case '上锁宝箱肖像':if(now||start)globalThis.BGRecruit?.chest?.(s,p,2);break;
      case '黄金残片':if(!a.done&&p.gold>=15){
        const v=BG.pick(s,level(s,p,5).filter(t=>card(t).gold));
        if(v){a.done=true;give(s,p,card(v).gold)}
      }break;
      case '蓝鳃脚蹼':if(tavernSpell)bump([b[0],p.hand.find(minion)],3);break;
      case '副厨师长标签':if(now)h.chef=true;else if(e==='power')BG.coins(p,1);break;
      case '多彩之泪':
        if(now||size===1&&start||size===2&&e==='play'&&cry(u)&&add(a,'n')%7===0)
          random(s,p,['WHELP_BLUE','WHELP_RED','WHELP_BLACK','WHELP_GREEN','WHELP_BRONZE'],size);
        break;
      case '吞魔之爪':if(e==='eat'&&matches(u,'恶魔')){
        for(const key of Object.keys(BG.keys))if(x.t[key])u[key]=true;
        BG.buff(u,5,5);
      }break;
      case '黄金重槌':if(e==='end')bump(b,(size===1?1:4)*(1+(h.goldPlayed||0)));break;
      case '巨龙头骨':if(e==='cry')bump(ends(b),5);break;
      case '腐蚀的节杖':if(tavernSpell)bump([p.god],size===1?4:10);break;
      case '摧心怪标签':if(now||start)linked(s,p,spells(s,p));break;
      case '大教堂模型':if(castSpell&&r.spell===1)again(s,p,u,x.t);break;
      case '尤格糕点':if(now||start)wheel(s,p);break;
      case '血缚耳环':if(castSpell&&add(a,'n')%(3+size)===0)for(const v of [...b])BG.gem(s,p,v,size);break;
      case '镜匣':if(now||start&&age%2===0)give(s,p,'BG35_MagicItem_817t');break;
      case '不祥之石':if(now)darkChoice(s,p,majority(s,p,4));break;
      case '腐蚀的铸币肖像':if(now)give(s,p,'BG36_303',2);break;
      case '螺号肖像':if(now||start&&age%2===0)give(s,p,'BG28_601');break;
      case '口袋工厂':
        if(now)pick(s,p,level(s,p,size===1?4:6).filter(v=>s.tribes.some(t=>matches(v,t))),'选择要复制的随从','h:forge',{factory:id});
        if(start)give(s,p,a.id);break;
      case '映像吊坠':if((now||start)&&b.length)give(s,p,BG.base(BG.pick(s,b)));break;
      case '沉没的船锚':case '私掠者肖像':if(now||start)random(s,p,['BG33_811','BG33_812','BG33_813','BG33_814','BG33_815'],2);break;
      case '战吼图腾':if(now)h.freeCries=true;break;
      case '鲍勃的小费罐':if(now){BG.coins(p,4);add(f,'cap',4)}break;
      case '达拉然奶酪轮':if(now||e==='refresh'&&!x.auto&&add(a,'n')%4===0)boostShop(p,2);break;
      case '艺匠之瓮':if(now)add(f,'undeadA',20);break;
      case '鲨鱼火炮':
        if(e==='spend'){
          add(a,'n',x.n??x.cost);while(a.n>=7){a.n-=7;bump(tribe('海盗'),add(a,'power'))}
        }break;
      case '阿格姆标签':
        if(e==='end'){
          const rest=[...b].sort((v,w)=>Number(s.tribes.every(t=>matches(v,t)))-Number(s.tribes.every(t=>matches(w,t))));
          for(const type of s.tribes){
            const v=rest.find(t=>matches(t,type));if(v){remove(rest,v);BG.gem(s,p,v,7)}
          }
        }break;
      case '旅店老板的炉火':if(now)for(let i=0;i<2;i++)pick(s,p,level(s,p,6),'选择一张30/30随从牌','h:forge',{stats:30});break;
      case '乌祖尔标签':if(e==='play'&&matches(u,'恶魔'))eat(s,p,BG.pick(s,tribe('恶魔').filter(v=>v!==u)),BG.pick(s,row(p)));break;
      case '奔波尔霸标签':if(e==='end')bump(b.slice(0,2),1+p.count.cry,2+2*p.count.cry);break;
      case '魔钢战刃':if(castSpell&&p.shop.includes(x.t)&&minion(x.t))eat(s,p,BG.pick(s,b),x.t);break;
      case '引路蜡烛':
        if(e==='refresh'&&!x.auto&&add(r,id)<=2)for(const v of [...p.shop])replace(s,p,v,BG.pick(s,level(s,p,6,tavern(v))));
        break;
      case '迷你船模':if(tavernSpell)bump(tribe('海盗'),4);break;
      case '电极吸附器':
        if(now)h.magnetCost=true;
        if(e==='refresh'&&p.shop.length<8){
          const v=BG.pick(s,pool(s,p).filter(magnetic));if(v)p.shop.push(newStock(s,p,v));
        }break;
      case '腐蚀秘典':
        if(now)give(s,p,'BG35_MagicItem_812t');
        if(e==='gain'&&u.id==='TB_BaconShop_Triples_01')u.id='BG35_MagicItem_812t';
        break;
      case '血怒盾牌':if(tavernSpell)add(f,'nextFood');break;
      case '暴乱之刃':if(e==='end')for(const v of [...b])if(trait(v,'进击'))globalThis.BGFight?.strike?.(s,p,v);break;
      case '回收标签':if(e==='play'&&matches(u,'元素'))p.free++;break;
      case '手风琴机器人肖像':if(e==='end')for(const v of ends(tribe('机械')))globalThis.BGRecruit?.magnet?.(s,p,BG.unit(s,'BG26_147'),v);break;
      case '馆长标签':if(now){
        const v=BG.unit(s,'TB_BaconShop_HP_033t');v.atk=v.hp=v.maxHp=10;v.venom=true;
        give(s,p,card('TB_BaconShop_HERO_33_Buddy').gold);BG.give(s,p,v);
      }break;
      case '鬼魅标签':if(e==='end')repeatEnd(s,p);break;
      case '魔鳍标签':if(e==='buy'&&tavern(u)&&add(r,id)<=2){
        const v=BG.unit(s,'BG33_890t');v.data.taught=u.id;BG.give(s,p,v);
      }break;
      case '小瞎眼标签':if(e==='end')for(const v of ends(b))if(cry(v))BG.cry(s,p,v);break;
      case '狼头链锤':if(e==='end')for(const v of b.filter(v=>trait(v,'亡语')).slice(0,2))globalThis.BGFight?.rattle?.(s,p,v,b.indexOf(v));break;
      case '古神面具':if(now&&p.god)BG.golden(s,p,p.god);break;
      case '邪恶请柬':if(now)darkChoice(s,p,majority(s,p).filter(v=>card(v).gold),0,true);break;
      case '虚空坠饰':if(now||e==='hurt'&&!x.rewind&&add(a,'n')%3===0)boostShop(p,2);break;
      case '邪恶魔典':if(e==='after')statSpell(Math.floor((h.lastDead?.length||0)/4));break;
      case '蜂巢之戒':
        if(now)statSpell();
        if(castSpell&&minion(x.t)){add(a,'n');statSpell()}
        if(e==='after'&&a.n){statSpell(-a.n);a.n=0}break;
      case '加重护手':if(e==='end')bump(b,7*Math.pow(2,age));break;
      case '爆燃余烬':
        if(e==='refresh'){
          const max=Math.max(...row(p).map(v=>v.hp)),v=BG.pick(s,row(p).filter(v=>v.hp===max));
          if(v)BG.buff(v,v.atk,v.hp);
        }break;
      case '旅途兑换券':
        if(start&&age===2){remove(h.trinkets,id);trinket(s,p,'大型饰品')}break;
      case '未知宝珠':
        if(now){if(size===2)BG.coins(p,4);randomTrinket(s,p,id)}break;
      case '黑客鱼人肖像':if(e==='end')for(const v of b.filter(v=>BG.base(v)==='BG31_148'))BG.cry(s,p,v);break;
      case '好斗的斥候肖像':if(tavernSpell)bump(b.concat(p.hand).filter(v=>BG.base(v)==='BG32_330'),3);break;
      case '诈骗犯肖像':if(now)h.freePirate=true;break;
      case '鱼的肖像':if(now)give(s,p,'TB_BaconShop_HP_105t');break;
      case '藏宝海湾美酒':if(e==='spend')bump(any(s,p.board.filter(v=>matches(v,'海盗')),2),size===1?3:8);break;
      case '旅店老板的酒杯':if(e==='refresh'&&p.shop.length<8){
        const v=BG.pick(s,level(s,p,Math.min(p.tier+1,7)));if(v)p.shop.push(newStock(s,p,v))
      }break;
      case '艾泽拉斯星球仪':if(start&&age%2===0){BG.coins(p,2);BG.offer(s,p,level(s,p,6))}break;
      case '磨损的藏宝图':if(start&&age===2)BG.coins(p,10);break;
      case '摇滚音乐盒':if(start||now)random(s,p,pool(s,p).filter(cry));break;
      case '探险者的望远镜':if(now)random(s,p,level(s,p,4),3);break;
      case '满当当的钱包':if(e==='upgrade'&&p.tier===6)BG.coins(p,14);break;
      case '老旧的烛台':if(now)BG.offer(s,p,section(size===1?'小型时空扭曲':'大型时空扭曲').filter(v=>minion(v)&&card(v).cost===2));break;
      case '水车':if(e==='play'&&matches(u,'元素')&&add(r,id)<=2)random(s,p,spells(s,p));break;
      case '冰寒之花':if(e==='refresh'&&!x.auto)p.upgrade=Math.max(0,p.upgrade-1);break;
      case '闪光水晶':if(start)BG.coins(p,s.tribes.filter(t=>p.board.some(v=>matches(v,t))).length);break;
      case '复苏之光':if(now){BG.coins(p,3);pick(s,p,options(s,p),'发现第二技能','h:extra')}break;
      case '捣蛋鬼标签':if(now||start)BG.coins(p,p.board.filter(v=>v.golden).length);break;
      case '地精钱包':if(e==='end')add(f,'cap');break;
      case '麦迪文之书':if(now||start)for(let i=0;i<size;i++)BG.offer(s,p,spells(s,p));break;
      case '魔术师的高帽':if(now)for(const t of [1,2,3])random(s,p,level(s,p,t),2);break;
      case '废铁回收机标签':if(now||start)random(s,p,pool(s,p).filter(magnetic));break;
      case '珠宝盒':if(now||start)random(s,p,[GEM+'_Taunt',GEM+'_DivineShield',GEM+'_Reborn']);break;
      case '转录打字机':if(buy&&add(a,'n')<=size*2)give(s,p,u.id);break;
      case '神圣魔杖':if(e==='spell'&&x.t&&minion(x.t)&&add(a,'n')%2===0)BG.coins(p,1);break;
      case '戏法手套':if(e==='buy'&&(a.spell?tavern(u):minion(u))){a.spell=!a.spell;BG.coins(p,1)}break;
      case '调酒机器人的油壶':if(now||start)p.upgrade=Math.max(0,p.upgrade-3);break;
      case '提克特斯标签':if(now||start&&age%3===0)prize(s,p,3);break;
      case '秘密图纸':if(buy&&matches(u,'机械'))random(s,p,spells(s,p).filter(v=>card(v).cost>=2));break;
      case '结实的撬棍':if(e==='gain'&&matches(u,'海盗'))bump([p.board[0]],20);break;
      case '曲奇的搅汤棒':if(e==='play'&&matches(u,'鱼人')&&add(a,'n')%5===0)random(s,p,spells(s,p),2);break;
      case '罪碑标签':if(e==='discover'&&add(r,id)<=2)give(s,p,u.id);break;
      case '熔岩提灯':if(e==='sell'&&add(a,'n')%6===0)random(s,p,typed(s,p,'元素'));break;
      case '古神秘典':if(e==='discard'&&add(a,'n')%3===0){add(f,'spellA');add(f,'spellH')}break;
      case '帕格的鱼竿':if(now||start)random(s,p,level(s,p,7));break;
      case '森林之心':if(now||e==='spell'&&tavern(u)&&add(a,'n')%5===0){add(f,'spellA');add(f,'spellH')}break;
      case '蜡油长枪':if(now)darkChoice(s,p,level(s,p,7));break;
      case '沙斯亚尔神坛':if(e==='discard'&&!minion(u))random(s,p,typed(s,p,'畸变怪'));break;
      case '玛卓克萨斯匕首':if(now||start&&age%2===0)darkChoice(s,p,p.board.map(v=>BG.base(v)));break;
    }
  }

  return {has,powers,options,trinketOptions,price,lock,info,use,init,trigger,choose,cast,spellTargets:target,target,dark,darks,prize,wheel};
})();
