"""Run against the compiled offline practice and production entries."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
root=Path(__file__).resolve().parents[2]
dest=Path(sys.argv[1]) if len(sys.argv)>1 else None
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',chromium_sandbox=True,headless=True)
 page=b.new_page(viewport={'width':852,'height':393},has_touch=True,is_mobile=True,offline=True,device_scale_factor=2)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('requestfailed',lambda r:errors.append(r.url[-65:]) if r.failure!='net::ERR_ABORTED' else None)
 page.set_default_timeout(5000)
 page.goto((root/'技能与手牌试玩.html').as_uri(),wait_until='commit')
 page.wait_for_selector('.powerTrial')
 ev=page.evaluate
 def check(js): assert ev('!!('+js+')'),(js,errors,ev('[view,busy,sel,run.s?.p[0].weapon,run.s?.p[0].hand]'))
 def shot(name):
  if dest:page.screenshot(path=str(dest/(name+'.png')),scale='css')
 def tap(sel):
  page.locator(sel).first.tap()
  page.wait_for_function('!busy')
  page.wait_for_timeout(165)
 def middle(selector):
  r=page.locator(selector).bounding_box()
  return dict(x=r['x']+r['width']/2,y=r['y']+r['height']/2)
 dev=page.context.new_cdp_session(page)
 def touch(t,p=None):dev.send('Input.dispatchTouchEvent',{'type':'touch'+t,'touchPoints':[p] if p else []})
 def hold(side,shotname,redraw=False):
  cur='.h'+str(side)+' .skill'
  loc=middle(cur)
  pre=ev('JSON.stringify(run.s)')
  touch('Start',loc)
  page.wait_for_selector('.powerRead.'+('foe' if side else 'own'))
  page.wait_for_timeout(180)
  if redraw:ev('drawBattle(true);clearTimeout(aiTimer)')
  check(f"""$('.prTitle').textContent===E.skillFor(run.s.p[{side}]).name&&
   $('.prIcon .art').style.backgroundImage===$('{cur} .art').style.backgroundImage&&
   $('.prCost').textContent===String(E.skillFor(run.s.p[{side}]).cost)&&!$('.holdPreview')""")
  shot(shotname)
  touch('End');page.wait_for_timeout(80)
  check("!$('.powerRead')&&!panels.length&&!sel&&!drag")
  assert ev('JSON.stringify(run.s)')==pre
 check("run.s.p[0].weapon?.id===E.byCode('TOY_810').id")
 hold(0,'mine')
 hold(1,'theirs',True)
 tap('[value=attack]')
 check("run.s.p[1].hp===28&&C(run.s.p[0].hand[0]).atk===8&&C(run.s.p[0].hand[0]).hp===3&&$$('.hand .liveStat').length===8")
 shot('buff')
 tap('[value=bless]')
 check("run.s.p[0].imbues===1")
 tap('[value=bless]')
 check("run.s.p[0].imbues===2")
 hold(0,'twice')
 tap('[value=reset]')
 tap('.h0 .skill')
 check("run.s.p[0].used&&run.s.p[0].mana===8")
 hold(0,'spent')
 tap('[value=next]')
 check("run.s.p[0].job==='法师'")
 touch('Start',middle('.h0 .skill'));touch('Move',middle('.h1 .hero'));touch('End')
 page.wait_for_function("run.s.p[1].hp===29&&!busy")
 check("!$('.powerRead')&&localStorage.length===0")
 ev("run.s.p[1].nextSkillFree=true;run.s.p[0].mana=0;busy=true;drawBattle(true)")
 hold(1,'free')
 hold(0,'zero')
 ev("busy=false")
 print('PASS both previews, actual weapon buffs, two Imbues, normal tap and targeted drag, busy/used/free states',errors)
 # Check all powers and cost auras in both positions at short landscape heights.
 for w,h in [(667,375),(852,393),(1194,553)]:
  page.set_viewport_size(dict(width=w,height=h))
  n=ev("""()=>{
    let n=0; const t=document.createElement('aside');shell.append(t);
    for(let side of [0,1]){
     const base={...run.s.p[side],job:'潜行者'};
     const scenarios=[...E.jobs.map(job=>({job})),...['法师','德鲁伊','圣骑士','萨满祭司','牧师','猎人'].map(job=>({job,imbues:12,imbued:true})),
       ...[2314,2673,...['TOY_829','SC_400','SC_754'].map(k=>E.byCode(k).id)].map(heroCard=>({heroCard,foundHead:true})),
       ...[2568,2569,E.byCode('GDB_846').id].map(powerOverride=>({powerOverride}))];
     const kind=new Set();
     for(let item of scenarios){
       const p={...base,...item},sk=E.skillFor(p);
       kind.add(sk.name);PowerRead.fill(t,p);
       const rules=t.querySelector('.prRules');
       if(!sk.name||rules.scrollHeight>rules.clientHeight+1||rules.scrollWidth>rules.clientWidth+1||
          rules.querySelector('span').textContent.replaceAll('\\n','')!==sk.text)throw Error([sk.name, rules.innerText, rules.clientWidth,rules.scrollWidth,rules.scrollHeight,rules.clientHeight,rules.style.fontSize].join(' '));
       n++;
     }
     if(kind.size!==25)throw Error('unverified powers '+kind.size);
    }
    t.remove();return n
  }""")
  print(w,h,n,'skills checked')
 page.goto((root/'App/index.html').as_uri())
 ev("""()=>{const deck=Array(30).fill(E.byCode('TIME_053').id);
   run={job:'法师',stage:'match',deck,logs:[],choices:[],results:[],s:E.create(deck,deck,{job:'法师',first:0,enemyJob:'猎人',seed:844})};
   E.mulligan(run.s,[]);page('match');save()}""")
 original=ev("$('.h1 .nameplate b').textContent")
 page.reload()
 ev("Season.resume()")
 assert original==ev("$('.h1 .nameplate b').textContent")
 check("""(()=>{const names=new Set();for(let i=0;i<14;i++){names.add(Season.rivalName());run.results.push(0)}
 const last=data.lastRival;run={...run,results:[],rivalNames:[]};return names.size===14&&last!==Season.rivalName()})()""")
 print('PASS name migration, persistence, variety within run and across runs',errors)
 assert not errors
 b.close()
