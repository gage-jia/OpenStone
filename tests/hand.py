"""Exercise real overlapping card faces with a deterministic touch event clock."""
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw, pw.chromium.launch(channel='chrome') as browser:
    page = browser.new_page(viewport={'width': 852, 'height': 393}, offline=True,
                            has_touch=True, is_mobile=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto((root/'OpenStone.html').as_uri())
    page.wait_for_selector('main.home')
    page.evaluate("""()=>{
      data.opt.music=data.opt.fx=data.opt.motion=false;options();
      const deck=Array(30).fill(E.byCode('TIME_053').id);
      const s=E.create(deck,deck,{job:'牧师',enemyJob:'猎人',first:0,seed:49});
      E.mulligan(s,[]);
      run={mode:'underground',s,stage:'match',job:'牧师',deck,choices:[],results:[],opponents:[0],enemyJobs:['猎人'],logs:[]};
      window.resetFan=k=>{
        const p=s.p[0];p.mana=p.maxMana=10;p.board=[];p.hand=deck.slice(0,10);
        p.hand[k]=E.byCode('GDB_101').id;
        page('match');clearTimeout(aiTimer);HandUI.tap(0)
      };
      window.pointAt=(kind,k,time,up=false)=>{
        const el=$$('.handcard')[k],r=el.getBoundingClientRect();
        const x=r.x+r.width*.5,y=up?innerHeight*.42:innerHeight-22;
        const e=new PointerEvent('pointer'+kind,{bubbles:true,button:0,buttons:1,
             pointerId:77,pointerType:'touch',clientX:x,clientY:y,isPrimary:true});
        Object.defineProperty(e,'timeStamp',{value:time});
        document.elementFromPoint(x,y).dispatchEvent(e)
      }
    }""")
    for expected, actions in [
        (7, "pointAt('move',6,45);pointAt('move',5,122);pointAt('move',4,195)"),
        (5, "pointAt('move',5,36);pointAt('move',4,195)"),
        (4, "pointAt('move',4,71)"),
    ]:
        page.evaluate('k=>resetFan(k)', expected)
        page.wait_for_selector('.fanOpen')
        page.evaluate("pointAt('down',7,0);" + actions + ";pointAt('move',4,227,true)")
        assert page.evaluate('[drag?.k,drag?.moving,sel?.k]') == [expected, True, expected]
        page.evaluate("pointAt('cancel',4,235,true)")
        page.wait_for_function("!drag && !$('.handGone')")
    page.evaluate('resetFan(7)')
    page.wait_for_selector('.fanOpen')
    page.evaluate("""pointAt('down',7,0);pointAt('move',5,20);pointAt('up',4,56,true)""")
    page.wait_for_function('!busy&&!drag')
    assert page.evaluate("E.sameCard(run.s.p[0].board[0]?.id,E.byCode('GDB_101').id)")
    page.evaluate('resetFan(7)')
    page.wait_for_selector('.fanOpen')
    page.evaluate("""pointAt('down',7,0);pointAt('move',7,42,true);
      run.s.p[0].hand[7]=run.s.p[0].hand[6];pointAt('up',7,76,true)""")
    assert page.evaluate('[!!drag, run.s.p[0].board.length,run.s.p[0].hand.length]') == [False, 0, 10]
    assert not errors, errors
    print('PASS fan sweep, dwell, release without final move and stale card cancellation')
