"""An evicted native WebView reopens its own last saved board, once."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw, pw.chromium.launch(channel="chrome") as b:
    p=b.new_page(viewport={"width":852,"height":393},is_mobile=True,has_touch=True,offline=True)
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.add_init_script("window.OpenStoneAndroid={postMessage(){}}")
    p.goto((Path(__file__).resolve().parents[1]/"App/index.html").as_uri())
    p.wait_for_selector("main.home")
    p.evaluate("""()=>{
      data.opt.music=false;options();
      const def={cl:'法师',main:[['TIME_053',30]],side:[],total:30};
      const s=E.constructedMatch('狂野',def,def,{first:0,seed:89});
      run={mode:'constructed',constructed:{mode:'狂野',idx:0,enemyIdx:0},job:def.cl,deck:s.p[0].constructed.main,
          enemyJobs:[def.cl],opponents:[0],stage:'match',results:[],logs:[],choices:[],s};
      save();page('match')
    }""")
    p.reload()
    assert p.evaluate("[view,run?.s?.phase]")==['match','mulligan'],errors
    p.evaluate("()=>{E.mulligan(run.s,[]);run.s.p[0].hp=19;remember(run.s);drawBattle()}")
    state="[view,run?.s?.phase,run?.s?.turn,run?.s?.p[0].hp,run?.s?.p[0].hand,run?.s?.p[0].deck,run?.s?.seed,run?.logs?.length]"
    before=p.evaluate(state)
    assert before[:2]==['match','battle']
    for i in range(2):
        p.reload()
        assert p.evaluate(state)==before, errors
    p.evaluate("""()=>{
      window.dispatchEvent(new CustomEvent('openstonePower',{detail:true}));
      window.dispatchEvent(new Event('openstonepressure'));
    }""")
    assert p.evaluate("shell.classList.contains('eco')")
    p.evaluate("page('home')")
    p.reload()
    assert p.evaluate("view==='home'&&data.constructedRun.s.p[0].hp===19")
    p.evaluate("BGView.enter()")
    p.reload()
    assert p.evaluate("view==='tavern'")
    p.evaluate("localStorage.setItem(screenKey,'__proto__')")
    p.reload()
    assert p.evaluate("view==='home' && !lastScreen()")
    assert not errors,errors
    print("OK: native reload at mulligan, saved action twice, low power, pressure, deliberate exit, tavern, invalid slot")
