"""Opponent deck count. Run after assemble.cjs in offline Chrome."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os

root=Path(os.getenv('TRIAL_ROOT',Path(__file__).resolve().parents[2])).resolve()
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True,chromium_sandbox=True)
    p=b.new_page(offline=True,has_touch=True,is_mobile=True,device_scale_factor=2,viewport={'width':852,'height':393})
    p.set_default_timeout(4500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('requestfailed',lambda r:errors.append(r.url[-90:]) if r.failure!='net::ERR_ABORTED' else None)
    p.goto((root/'App/index.html').as_uri())
    ev=p.evaluate
    ev("""()=>{
      const deck=Array(30).fill(E.byCode('TIME_053').id);
      const s=E.create(deck,deck,{job:'法师',enemyJob:'牧师',first:0,seed:21});
      E.mulligan(s,[]);
      run=data.run={job:'法师',deck,s,mode:'underground',logs:[],choices:[],stage:'match',opponents:[0],results:[],enemyJobs:['牧师']};
      page('match')
    }""")
    cdp=p.context.new_cdp_session(p)
    def touch(kind,dx=0):
        r=p.locator('.h1 .pile').bounding_box()
        point={'x':r['x']+r['width']/2+dx,'y':r['y']+r['height']/2}
        cdp.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':[point] if kind in ('Start','Move') else []})
    def clear():
        assert ev("!$('.pilePeek,.holdPreview,.powerRead,.shade')&&!drag&&!panels.length"),errors
    def show():
        touch('Start')
        p.wait_for_selector('.pilePeek')
        assert ev("""$('.pilePeek').textContent==='对手牌库剩余 '+run.s.p[1].deck.length+' 张'&&
          !$('.pilePeek [data-id],.pilePeek img,.pilePeek .art,.holdPreview,.powerRead,.shade')&&
          !drag&&!panels.length"""),errors
        assert p.locator('.pilePeek').bounding_box()['x']>0
    original=ev('JSON.stringify(run.s)')
    touch('Start');p.wait_for_timeout(105);clear();touch('End')
    p.wait_for_timeout(425);clear()
    touch('Start');touch('Move',-40);p.wait_for_timeout(425);clear();touch('End')
    show();touch('Move',-45);clear();touch('End')
    show();touch('Cancel');clear()
    for op in ['drawBattle(true)','drawBattle()',"document.dispatchEvent(new Event('visibilitychange'))","window.dispatchEvent(new Event('blur'))"]:
        show();ev(op);clear();touch('End')
    touch('Start');ev('drawBattle(true)');p.wait_for_timeout(430);clear();touch('End')
    assert ev('JSON.stringify(run.s)')==original
    print('PASS tap, drag off, cancel, visibility, blur, full and partial redraw, pending redraw, no gameplay changes')
    for w,h,n in [(852,393,17),(667,375,0),(1194,553,1)]:
        p.set_viewport_size({'width':w,'height':h})
        ev("""n=>{busy=true;run.s.active=1;run.s.p[1].deck=Array(n).fill(E.byCode('CORE_CS2_029').id);
                drawBattle(true);clearTimeout(aiTimer)}""",n)
        show()
        if os.getenv('SHOTS'):
            p.wait_for_timeout(140)
            p.screenshot(path=str(Path(os.environ['SHOTS'])/f'pile-{w}.png'),scale='css')
        touch('End');clear()
        print('PASS',w,'opponent turn, count only',n)
    ev('run.s.active=0;busy=false;drawBattle()')
    p.locator('.h0 .pile').tap()
    p.wait_for_selector('.panel-remain')
    assert not errors and not p.locator('.pilePeek').count(),errors
    print('PASS own deck panel unchanged')
    b.close()
