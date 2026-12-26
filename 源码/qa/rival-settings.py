"""Verify removed action and menu controls with old data and an independent tavern save."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
page=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parents[2]/'App/index.html'
with sync_playwright() as pw,pw.webkit.launch() as b:
 for native in [True,False]:
  for flag in [True,False]:
   p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=3,has_touch=True,is_mobile=True)
   errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
   p.set_default_timeout(2400)
   if native:p.add_init_script('window.webkit={messageHandlers:{arenaTouch:{postMessage(){}}}}')
   for scheme in ['http','https']:p.route(scheme+'://**/*',lambda r:r.abort())
   p.goto(page.as_uri())
   ev=p.evaluate
   ev("""flag=>{
     Object.assign(data.opt,{music:false,fx:false,fast:flag,learn:false,haptics:false});
     data.stats.games=93;
     localStorage.setItem('openstone.battlegrounds.solo.1',JSON.stringify({played:27,fast:!flag}));
     save();
   }""",flag)
   p.reload()
   p.locator('[data-a=settings]').tap()
   expected=['toggle:music','toggle:fx']+(['toggle:haptics'] if native else [])
   def verify(paused=False):
    assert ev("""()=>!document.querySelector('[data-a="toggle:fast"],[data-a="fast"]') && !document.body.innerText.includes('快速行动')""")
    assert ev("""()=>Array.from(document.querySelectorAll('.sheet [data-a^="toggle:"]'),x=>x.dataset.a)""")==([] if paused else expected)
    assert ev("()=>!('fast' in data.opt)&&!data.opt.music&&!data.opt.fx&&!data.opt.learn")
   verify()
   ev("click('toggle:fast')")
   verify()
   ev("window.settingsPanel=$('.panel-settings')")
   for enabled in (True,False):
    fx=p.locator('[data-a="toggle:fx"]')
    fx.tap()
    assert fx.get_attribute('aria-checked')==str(enabled).lower()
    assert ev("settingsPanel===$('.panel-settings')")
   assert p.locator('[data-a=memory],[data-a=book],[data-a=quit],[data-a="toggle:learn"]').count()==0
   p.locator('[data-a=history]').tap()
   for mode in ['标准','狂野','竞技场','传统对战']:
    tab=p.locator('[data-a="record:'+mode+'"]')
    tab.tap()
    assert tab.get_attribute('aria-pressed')=='true'
   p.locator('[data-a=close]').first.tap()
   verify()
   p.locator('[data-a=close]').tap()
   ev("""()=>{
     const id=E.byCode('TIME_053').id, deck=Array(30).fill(id);
     const s=E.create(deck,deck,{job:'牧师',enemyJob:'法师',first:1,seed:8605});
     E.mulligan(s,[]);s.turn=8;s.active=1;
     run=data.run={mode:'underground',s,stage:'match',job:s.p[0].job,deck,choices:[],results:[],opponents:[0],enemyJobs:[s.p[1].job],logs:[]};
     page('match');click('pause');
    }""")
   verify(paused=True)
   assert ev("Array.from(document.querySelectorAll('.ctGameMenu button'),b=>b.getAttribute('aria-label'))")==['认输','选项']
   before=ev("JSON.stringify(run.s)")
   p.locator('.ctGameOptions').tap()
   verify()
   p.locator('[data-a=close]').tap()
   assert before==ev("JSON.stringify(run.s)")
   p.wait_for_timeout(560)
   assert ev("()=>panels.at(-1).a==='pause'&&!busy&&run.logs.length===0")
   ev("click('fast');save()")
   verify(paused=True)
   state=ev("""()=>{
    const d=JSON.parse(localStorage.getItem(key)), bg=JSON.parse(localStorage.getItem('openstone.battlegrounds.solo.1'));
    return [d.stats.games,d.opt.music,d.opt.fx,d.opt.learn,'fast' in d.opt,bg.played,bg.fast,document.querySelector('.middle .end')?.textContent];
   }""")
   assert state==[93,False,False,False,False,27,not flag,'对手回合'],state
   assert ev("""!!$('.middle .end.wait[role="status"]') && !$('.middle .end[data-a]')""")
   assert ev("Motion.capture({type:'end'},run.s).speed") == .72
   assert not errors,errors
   print('PASS native?',native,'legacy fast?',flag,'saved',state,flush=True)
   p.close()
