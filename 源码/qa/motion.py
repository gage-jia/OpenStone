"""Exercise the packaged game with real WebKit animations, offline.

Run python3 qa/motion.py from the source directory or pass --html.
Only the board setup is synthetic. No engine methods, timers, paint hooks,
animation completions or application source are replaced.
"""
from argparse import ArgumentParser
from pathlib import Path
import time

from playwright.sync_api import sync_playwright

args = ArgumentParser(description=__doc__)
args.add_argument("--html", type=Path, default=Path(__file__).resolve().parents[2] / "App/index.html")
args.add_argument("--extended", action="store_true", help="Include imbued powers, hero cards and more spell schools")
cfg = args.parse_args()

# use a deterministic board for direct comparisons to a separate, single
# invocation of E.act. Keep the original app's perform, timers and save code.
setup = r"""() => {
  data.opt={music:false,fx:false,motion:true,fast:true,clock:false};options();
  const id=code=>E.byCode(code).id;
  const body=id('TIME_053'), fire=id('CS2_029'), draw=id('CS2_023');
  const deck=Array(30).fill(body);
  const check=(ok,what)=>{if(!ok)throw Error(what)};
  function create(job,side,animate){
    check(!busy,'previous action still busy');
    clearTimeout(aiTimer);
    data.opt.motion=animate;options();
    const s=E.create(deck,deck,{job:side?'牧师':job,enemyJob:side?job:'牧师',first:side,seed:78021});
    E.mulligan(s,[]);
    const p=s.p[side],q=s.p[1-side];
    p.hand=[body];q.hand=[body];p.maxMana=p.mana=10;
    data.run=run={mode:'underground',job:s.p[0].job,deck:deck.slice(),choices:[],stage:'match',logs:[],
      enemyJobs:[s.p[1].job],opponents:[0],results:[],s};
    return {s,p,q};
  }
  function unit(s,p,atk,hp){
    const u={id:body,side:p.side,uid:s.next++,atk,hp,maxHp:hp,ready:true,fresh:false,attacks:0};
    p.board.push(u);return u;
  }
  function trace(a,side){
    const nodes=[],faces=[],effects=[],active=new WeakSet();
    const source=a.type==='skill'?$('.h'+side+' .skill'):a.type==='attack'?getUnit(a.from):null;
    const origin=locate(source);
    const sample=document.createElement('canvas');sample.width=80;sample.height=40;
    const g=sample.getContext('2d',{willReadFrequently:true});
    const stats={nodes,faces,effects,paint:0,flipped:false,travel:0,contact:0,overlap:false,returned:false};
    let frame;
    const observer=new MutationObserver(records=>{
      for(const record of records)for(const el of record.addedNodes){
        if(el.nodeType!==1)continue;
        const name=el.classList[0];nodes.push(name);
        if(name==='mv-card')faces.push(el.querySelector('img')?.getAttribute('src')||el.textContent);
        if(name==='mv-hit'){
          effects.push(el.textContent);
          if(a.type==='attack'&&source?.isConnected){
            const p=locate(source);
            stats.contact=Math.max(stats.contact,Math.hypot(p.x-origin.x,p.y-origin.y));
          }
        }
      }
    });
    observer.observe(fx,{childList:true});
    function observe(){
      if(source?.isConnected){
        const p=locate(source);
        const distance=Math.hypot(p.x-origin.x,p.y-origin.y);
        stats.travel=Math.max(stats.travel,distance);
        if(stats.contact&&distance<7)stats.returned=true;
        if(a.type==='skill'&&source.getBoundingClientRect().width<source.offsetWidth*.8)stats.flipped=true;
      }
      const flights=fx.querySelectorAll('.mv-card');
      if(flights.length>1&&Array.from(flights).filter(el=>el.getBoundingClientRect().width>10&&
        Number(getComputedStyle(el).opacity)>.1).length>1)stats.overlap=true;
      const canvas=fx.querySelector('canvas.spellPlane');
      if(canvas&&!active.has(canvas)){
        g.clearRect(0,0,80,40);g.drawImage(canvas,0,0,80,40);
        if(g.getImageData(0,0,80,40).data.some(x=>x!==0)){
          stats.paint++;active.add(canvas);
        }
      }
      frame=requestAnimationFrame(observe);
    }
    observe();
    return ()=>{cancelAnimationFrame(frame);observer.disconnect();return stats};
  }
  window.testMotion=async spec=>{
    const {kind,job='法师',side=0,motion=true}=spec;
    const {s,p,q}=create(job,side,motion);
    let wanted={type:'skill'};
    if(job==='法师')wanted.target=q.uid;
    if(job==='牧师'){p.hp=24;wanted.target=p.uid}
    if(kind==='advanced'){
      if(spec.hero)p.heroCard=id(spec.hero);
      else{p.imbued=true;p.imbues=2}
      const sk=E.skillFor(p);
      if(sk.target==='ally')unit(s,p,7,2);
      wanted={type:'skill'};
      if(sk.target==='any')wanted.target=q.uid;
    }
    if(kind==='draw'||kind==='private'||kind==='burn'||kind==='fatigue'||kind==='castOnDraw'){
      wanted={type:'end'};
      q.deck=[fire];if(kind==='burn')q.hand=Array(10).fill(body);
      if(kind==='fatigue')q.deck=[];
      if(kind==='castOnDraw')q.deck.push(2002);
    }else if(kind==='minion'||kind==='weapon'){
      const target=unit(s,q,2,2);
      if(kind==='minion'){
        const striker=unit(s,p,4,5);
        wanted={type:'attack',from:striker.uid,target:target.uid};
      }else{
        p.weapon={atk:3,durability:1,name:'邪恶短刀'};p.atk=3;p.ready=true;
        wanted={type:'attack',from:p.uid,target:target.uid};
      }
    }else if(kind==='spell'||kind==='summon'||kind==='equip'||kind==='secret'||kind==='counter'){
      p.hand=[id(spec.code),body];wanted={type:'play',index:0};
      if(p.hand[0]===fire||spec.code==='ETC_082')wanted.target=q.uid;
      if(spec.code==='BT_514'){unit(s,p,2,4);unit(s,q,1,4)}
      if(spec.code==='CS2_028'){unit(s,q,3,4);unit(s,q,2,1);unit(s,q,1,2).shield=true}
      if(spec.code==='CS2_023')p.deck=[fire,id('CS2_028')];
      if(spec.code==='TOY_509'){
        unit(s,q,3,1);unit(s,q,2,4);unit(s,q,3,2).shield=true;
        unit(s,p,1,1);unit(s,p,1,1);
      }
      if(kind==='counter')q.secrets=[2498];
    }
    page('match');clearTimeout(aiTimer);
    const a=E.actions(s).find(x=>Object.entries(wanted).every(([k,v])=>x[k]===v));
    check(a,'no legal '+JSON.stringify(wanted));
    if(spec.code==="TOY_509")a.pos=1;
    const expected=JSON.parse(JSON.stringify(s));
    check(E.act(expected,a),'could not compute reference outcome');
    const same=state=>JSON.stringify(state)===JSON.stringify(expected);
    const previous=new Set([0,1,...s.p.flatMap(pl=>pl.board.map(u=>u.uid))]);
    const done=trace(a,side);
    const pending=perform(a);
    // A second tap while an animation is playing must not commit the action twice.
    if(motion){
      check(busy,'action did not reserve input');
      check(same(JSON.parse(localStorage.getItem(key)).run.s),'missing or stale mid-action save');
      await perform(a);
    }
    await pending;clearTimeout(aiTimer);
    const stats=done();
    const {nodes,faces,effects}=stats;
    const events=s.events.map(e=>e.type);
    const count=k=>nodes.filter(x=>x===k).length;
    const event=k=>events.includes(k);
    const has=k=>check(count(k)>0,'missing '+k);
    check(!busy&&same(s)&&same(JSON.parse(localStorage.getItem(key)).run.s),'action/save differs from single engine step');
    check(run.logs.length===s.events.length,'duplicated history');
    check(!fx.querySelector('.spellPlane'),'leftover spell canvas');
    const chooser=s.choice?.side===0;
    if(chooser)check($('.discover'),'missing choice after power');
    else{
      check($$('.backs i').length===s.p[1].hand.length,'opposing hand mismatch');
      check($$('.battle .handcard').length===s.p[0].hand.length,'player hand mismatch');
      check(!$$('.handcard,.backs i').some(x=>x.style.visibility==='hidden'),'hidden card never restored');
    }
    if(!motion){
      check(!nodes.length,'effects created with motion disabled');
    }else{
      if(a.type==='skill'||['spell','secret','counter'].includes(kind)){
        check(stats.paint>0,'canvas created but no painted frame');
      }
      if(a.type==='skill'){
        check(stats.flipped&&(chooser||$('.h'+side+' .skill.spent'))&&p.used,'power did not flip');
        check(event('skill')&&p.skillCount===1,'skill resolution count');
        if(kind==='power'&&['圣骑士','死亡骑士','萨满祭司'].includes(job)){has('mv-rift');check(p.board.length===1,'missing summon')}
        if(kind==='power'&&job==='潜行者')check(p.weapon?.durability===2&&$('.h'+side+' .blade'),'missing weapon');
        if(job==='术士')check(nodes.indexOf('mv-back')>=0&&nodes.indexOf('mv-back')<nodes.indexOf('mv-hit'),'draw must precede damage feedback');
      }
      if(a.type==='attack'){
        check(stats.travel>16,'attacker did not move');
        check(stats.contact>16,'damage displayed before contact');
        check(stats.returned,'return cut off by board rebuild');
        has('mv-shock');
        check(q.board.length===0&&event('death')&&count('mv-hit')===2,'contact or return damage mismatch');
        has('mv-raze');
        if(kind==='weapon'){has('mv-slash');check(!p.weapon&&count('mv-raze')>=2,'weapon did not break')}
      }
      if(kind==='summon'){
        has('mv-card');has('mv-wisp');
        if(spec.code==='TOY_509'){
          // The volley renderer now paints these projectiles on the spell canvas.
          has('spellPlane');has('mv-splinter');has('mv-raze');
          check(stats.paint>0,'empty battlecry canvas');
          check(nodes.indexOf('mv-wisp')<nodes.indexOf('spellPlane')&&nodes.indexOf('spellPlane')<nodes.indexOf('mv-hit'),'battlecry before deployment');
          check(p.board.length===3&&p.board[1].id===id(spec.code)&&q.board.length===2,'wrong final positions or damage');
        }else check(p.board.length===1,'unit not on board');
        check(!$('.zone .unit:not([data-uid])'),'leftover arriving portrait');
      }
      if(kind==='equip'){has('mv-card');has('mv-wisp');check(p.weapon&&$('.h'+side+' .blade'),'weapon not equipped')}
      if(kind==='private'){
        check(count('mv-back')===1&&faces.length===0&&q.hand.at(-1)===fire,'private draw leaked card face');
        check(!s.events.some(e=>e.type==='draw'&&(e.id||e.text.includes(C(fire).name))),'private draw leaked in history');
      }
      if(kind==='secret')check(!faces.length&&event('secret')&&!s.events.some(e=>e.id===id(spec.code)),'opponent secret exposed');
      if(kind==='counter')check(event('reveal')&&!event('damage')&&faces.length===2,'countered spell resolved');
      if(kind==='burn')check(event('burn')&&q.hand.length===10&&faces.length===1&&count('mv-ring')>0,'burn feedback');
      if(kind==='fatigue')check(event('fatigue')&&q.hp===29&&effects.includes('−1')&&!faces.length,'fatigue feedback');
      if(kind==='draw')check(faces.length===1&&faces[0].includes('CS2_029')&&count('mv-back')===1,'normal draw');
      if(kind==='castOnDraw')check(s.events.some(e=>e.cast)&&q.hp===25&&faces.length===2&&q.hand.length===2,'auto-cast then draw');
      if(spec.code==='BT_514')check(effects.length===4&&q.board[0].hp===2&&p.board[0].hp===2,'two damage waves');
      if(spec.code==='TIME_027')check(q.hp===24&&count('mv-hit')===6,'six missiles');
      if(spec.code==='CS2_023')check(stats.overlap,'draws did not overlap');
      if(spec.code==='CS2_023')check(faces.length===3&&faces[1].includes('CS2_028')&&faces[2].includes('CS2_029'),'draw order');
      if(spec.code==='CS2_028')check(event('shield')&&event('death')&&event('freeze')&&count('mv-raze')>0,'blizzard resolution');
      // Transformations use a highlight, not a zero-value numeric badge.
      if(s.events.some(e=>previous.has(e.target)&&(['damage','heal','armor'].includes(e.type)||
         (e.type==='buff'&&(e.value||e.hp)))))has('mv-hit');
    }
    return {events,painted:stats.paint,faces:faces.length,backs:count('mv-back'),badges:effects};
  };
}"""

start = time.monotonic()
errors = []
with sync_playwright() as pw:
    browser = pw.webkit.launch()
    page = browser.new_page(viewport={"width": 852, "height": 393}, has_touch=True, is_mobile=True)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("requestfailed", lambda req: errors.append(req.url[:160]))
    page.on("request", lambda req: errors.append(req.url[:160]) if req.url.startswith(("http:", "https:")) else None)
    page.goto(cfg.html.resolve().as_uri())
    page.evaluate(setup)
    cases = [dict(kind="power",job=job) for job in page.evaluate("E.jobs")]
    cases += [dict(kind="spell",code=c) for c in ("CS2_029","CS2_028","CS2_023")]
    cases += [
        dict(kind="draw",side=1),dict(kind="private"),dict(kind="burn",side=1),
        dict(kind="fatigue",side=1),dict(kind="castOnDraw",side=1),
        dict(kind="secret",code="EX1_610",side=1),dict(kind="counter",code="CS2_029"),
        dict(kind="summon",code="TIME_053"),dict(kind="equip",code="EDR_253"),
        dict(kind="minion"),dict(kind="weapon"),dict(kind="power",job="猎人",motion=False),
        dict(kind="summon",code="TOY_509"),dict(kind="summon",code="TIME_053",side=1),
    ]
    if cfg.extended:
        cases += [dict(kind="advanced",job=j) for j in ["法师","猎人","牧师","萨满祭司","圣骑士","德鲁伊"]]
        cases += [dict(kind="advanced",job=j,hero=c) for j,c in
                  [("死亡骑士","TOY_829"), ("德鲁伊","SC_754"), ("战士","SC_400")]]
        cases += [dict(kind="spell",code=c) for c in ("EDR_060","ETC_082","GDB_139","BT_514","TIME_027")]
    for idx, spec in enumerate(cases):
        try:
            result = page.evaluate("(spec)=>testMotion(spec)", spec)
            assert not errors, errors
            print("PASS", idx + 1, spec, result, flush=True)
        except Exception:
            print("FAILED", spec, errors, flush=True)
            raise
    page.wait_for_function("!fx.children.length", timeout=2400)
    assert not errors, errors
    browser.close()
print(f"PASS {len(cases)} fixture actions with real perform(), commits, transitions, state checks and cleanup in {time.monotonic()-start:.1f}s")
