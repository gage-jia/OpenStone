async()=>{
  const ids=key=>typeof key==='number'?key:E.byCode(key).id;
  const deck=Array(30).fill(ids('TIME_053')),seen=new Set(),icons=new Map();
  let count=0;
  const check=(ok,name)=>{count++;if(!ok)throw Error(name)};
  const cur=(n,k='')=>document.querySelector('.h'+n+' .skill '+k);
  const img=n=>cur(n,'.art').style.backgroundImage, bless=n=>cur(n,'.blessing')?.textContent;
  function fresh(job,side){
    data.opt.motion=false;data.opt.fx=false;data.opt.music=false;options();
    const s=E.create(deck,deck,{job,enemyJob:job,first:side,seed:77559});
    E.mulligan(s,[]);
    for(const p of s.p){p.hand=[];p.board=[];p.mana=p.maxMana=10}
    run={mode:'underground',job,stage:'match',s,deck:[...deck],choices:[],logs:[],results:[],opponents:[0],enemyJobs:[job]};
    page('match');clearTimeout(aiTimer);
    return [s,s.p[side]]
  }
  function checkImage(n,p){
    const sk=E.skillFor(p),sheet=document.createElement('div');
    sheet.innerHTML=heroPanel(p.job,p);
    const image=img(n);
    check(image===sheet.querySelector('.powerCard .art').style.backgroundImage,sk.name+' panel divergence');
    check(cur(n).getAttribute('aria-label')===sk.name+' '+sk.cost+' 费',sk.name+' wrong aria');
    check(cur(n,'.mana').textContent===String(sk.cost),sk.name+' incorrect cost');
    if(icons.has(sk.name))check(icons.get(sk.name).img===image,sk.name+' wrong changed icon');
    icons.set(sk.name,{img:image,html:cur(n).outerHTML});seen.add(image.slice(5,-2));
    return image;
  }
  function play(s,p,code){
    p.hand=[ids(code)];p.mana=10;
    let a=E.actions(s).find(t=>t.type==='play');
    check(a&&E.act(s,a),'play '+code);
    drawBattle(true);clearTimeout(aiTimer);
    return checkImage(p.side,p);
  }
  for(let n of [0,1]){
    for(let job of ['法师','猎人','德鲁伊','圣骑士','萨满祭司','牧师']){
      const [s,p]=fresh(job,n),initial=checkImage(n,p);
      p.used=true;
      const first=play(s,p,'EDR_518');
      check(first!==initial&&bless(n)==='1'&&!p.used,job+' missing replacement');
      check(play(s,p,'EDR_518')===first&&bless(n)==='2',job+' blessing increase');
      p.nextSkillFree=true;drawBattle(true);
      check(checkImage(n,p)===first&&cur(n,'.mana').textContent==='0',job+' free');
      const changed=play(s,p,'OG_006');check(changed!==first&&!bless(n),job+' stale badge');
    }
    for(const [job,code] of [['死亡骑士','TOY_829'],['圣骑士','SC_400'],['德鲁伊','SC_754'],['猎人','GDB_846'],['术士',2673],['战士',2333],['潜行者',2314]]){
      const [s,p]=fresh(job,n),initial=checkImage(n,p);
      const changed=play(s,p,code);
      check(changed!==initial&&!!E.skillFor(p).hero,job+' hero '+code);
    }
    for(let job of E.jobs){
      const [s,p]=fresh(job,n);
      const initial=checkImage(n,p);
      if(job!=='术士')check(play(s,p,'VAC_941')!==initial,'warlock replacement');
    }
    const [s,p]=fresh('法师',n);
    const first=play(s,p,'EDR_518');
    const temp=play(s,p,'TLC_632');check(!bless(n)&&temp!==first,'Ragnaros activation');
    for(let i=0;i<2;i++){
      p.used=false;
      const a=E.actions(s).find(a=>a.type==='skill');
      data.opt.motion=n===1&&i===1;data.opt.fast=false;options();drawBattle(true);clearTimeout(aiTimer);
      const k=Motion.capture(a,s);
      check(E.act(s,a),'skill use');
      if(data.opt.motion){
        const playing=Motion.play(k);await wait(45);clearTimeout(aiTimer);
        check(document.querySelector('.mv-powerRead .readMedal .art')?.style.backgroundImage===temp,'wrong expiry reveal');
        await playing;
      }else drawBattle(true);
      check(checkImage(n,p)===(i?first:temp),'wrong restored icon');
      check(Boolean(bless(n))===Boolean(i),'wrong restored blessing');
    }
  }
  await Promise.all([...seen].map(async src=>{const image=new Image();image.src=src;await image.decode();check(image.naturalWidth>=100,src)}));
  const layer=document.createElement('div');layer.id='preview';
  layer.style='position:fixed;inset:0;display:grid;gap:12px;grid-template-columns:repeat(6,1fr);font-size:14px;z-index:9999;background:#16121b;';
  layer.innerHTML=[...icons].map(([name,p])=>'<div style="display:flex;align-items:center;justify-content:center;gap:4px;flex-direction:column"><div style="width:85px;height:85px;border:5px solid #ca8e46;border-radius:50%;position:relative">'+p.html.match(/<span class="art.*?<\/span>/)[0]+'</div><strong style="color:white">'+name+'</strong></div>').join('');
  document.body.append(layer);
  return {count,names:[...icons.keys()],unique:seen.size}
}
