"""Opening sequence on offline WebKit. Run from source or pass --html FILE."""
from argparse import ArgumentParser
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = ArgumentParser(description=__doc__)
parser.add_argument('--html', type=Path, default=Path(__file__).resolve().parents[2]/'App/index.html')
cfg = parser.parse_args()

# Start with ordinary library cards and compare to a separate single engine
# step. Use the game's own input handlers, storage, timers and motion code.
setup = """({first,motion})=>{
  clearTimeout(aiTimer);
  data.opt={music:false,fx:false,motion,clock:false,fast:false};options();
  const job='法师',deck=E.library.filter(c=>c.playable&&c.jobs.includes('中立')).slice(0,30).map(c=>c.id);
  const s=E.create(deck,deck,{seed:643,first,job,enemyJob:'战士'});
  data.run=run={mode:'underground',job,deck,choices:[],stage:'match',logs:[],
    enemyJobs:['战士'],opponents:[0],results:[],s};
  save();page('match');
  return s.p[0].hand;
}"""
reference = """()=>{
 const copy=JSON.parse(JSON.stringify(run.s));
 if(!E.mulligan(copy,swap))throw Error('no reference opening');
 return JSON.parse(JSON.stringify(copy));
}"""

with sync_playwright() as pw:
    browser=pw.webkit.launch()
    page=browser.new_page(viewport={'width':852,'height':393},is_mobile=True,has_touch=True,device_scale_factor=2)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)[:512]))
    page.on('requestfailed',lambda req: errors.append(req.url[:200]) if req.failure!='net::ERR_ABORTED' else None)
    page.goto(cfg.html.resolve().as_uri())
    page.set_default_timeout(16000)
    ev=page.evaluate
    def load(first=0,motion=True):
        assert not ev('busy')
        hand=ev(setup,dict(first=first,motion=motion))
        assert len(hand)==3+first
        assert ev("$$('.opening [data-a]').map(el=>+el.dataset.id)")==hand
        assert ev("""()=>{
            const boxes=$$('.opening .pickcard').map(el=>el.getBoundingClientRect());
            return boxes.every((r,i)=>r.top>0&&r.bottom<innerHeight&&r.left>0&&r.right<innerWidth&&
              (!i||boxes[i-1].right<r.left)&&r.bottom<$('.confirm').getBoundingClientRect().top);
        }""")
    def tap(action):
        if page.locator('.dealSkip').count(): page.locator('.dealSkip').tap()
        page.locator('[data-a="'+action+'"]').tap()
        assert not errors,errors
    def finish(expected):
        page.wait_for_function("!busy && run.s.phase==='battle'")
        ev("clearTimeout(aiTimer)")
        assert ev("JSON.parse(JSON.stringify(run.s))")==expected
        assert ev("JSON.parse(localStorage.getItem(key)).run.s")==expected
        assert ev("!$('.opFlights,.opening,.opCoin,.opSpare,.mullscene')")
        assert ev("$$('.battle .handcard').map(el=>+el.dataset.id)")==expected['p'][0]['hand']
        assert ev("$$('.battle .backs i').length")==len(expected['p'][1]['hand'])
        assert ev("!$$('.handcard,.backs i').some(el=>el.style.visibility==='hidden')")
        assert not errors,errors

    # Skip the duel before choosing the first replacement.
    load()
    tap('swap:1')
    assert ev("swap.length===1&&$('.replace').getAttribute('aria-pressed')==='true'")
    tap('swap:1')
    assert ev("!swap.length&&!$('.replace')")
    tap('swap:2')
    tap('swap:0')
    expected=ev(reference)
    tap('ready')
    assert ev("busy&&run.s.phase==='battle'&&!swap.length")
    assert ev("JSON.parse(localStorage.getItem(key)).run.s")==expected
    ev('Opener.confirm(run.s)')
    page.wait_for_function("!!$('.opArriving')")
    assert ev("$$('.opening .pickcard').map(el=>+el.dataset.id)")==expected['p'][0]['opening']
    assert ev("!$('.opening .pickcard:nth-child(2)').classList.contains('opArriving')")
    finish(expected)

    # Watch a full four-card reveal, exchange everything, then the coin.
    page.set_viewport_size({'width':667,'height':375})
    load(1)
    assert ev("getComputedStyle($('.firstMedal .opCoinArt')).backgroundImage.includes('FGAME_005.webp')")
    assert ev("$('.opPrologue .versusMark').getAnimations().length>0")
    page.wait_for_function("!$('.opPrologue')&&!$$('.opening .opLeaf').some(el=>el.getAnimations().length)")
    assert ev("$$('.opening .face').every(el=>el.naturalWidth>0&&getComputedStyle(el).opacity==='1')")
    for i in range(4):
        tap('swap:'+str(i))
    expected=ev(reference)
    tap('ready')
    page.wait_for_function("!!$('.opCoin')")
    assert ev("!$('.opSpare') && run.s.p[0].hand.at(-1)===2016")
    assert ev("getComputedStyle($('.opCoin .opCoinArt')).backgroundImage.includes('FGAME_005.webp')")
    finish(expected)
    assert ev("$('.handcard:last-child .face').src.endsWith('FGAME_005.webp') && !$('.handcard:last-child .heldToken')")

    # Keep all, interrupt during the fan, and interrupt during an exchange.
    for replace in [False,True]:
        load()
        if replace:
            tap('swap:0')
        expected=ev(reference)
        tap('ready')
        assert ev("busy")
        ev("window.dispatchEvent(new Event('pagehide'))")
        finish(expected)
    # No hidden slots or pending timers on either reduced-motion path.
    page.set_viewport_size({'width':932,'height':430})
    for reduce in [False,True]:
        # Wait for the existing MediaQueryList objects to observe the change.
        ev("window.pref=matchMedia('(prefers-reduced-motion: reduce)');void 0")
        page.emulate_media(reduced_motion='reduce' if reduce else 'no-preference')
        page.wait_for_function("on=>pref.matches===on",arg=reduce)
        load(0,motion=reduce)
        assert not ev("!!$('.opPrologue, .dealSkip')")
        tap('swap:0')
        expected=ev(reference)
        tap('ready')
        assert not ev('busy')
        finish(expected)

    # Quitting after confirmation restores the already-committed cards.
    page.emulate_media(reduced_motion='no-preference')
    load()
    tap('swap:1')
    expected=ev(reference)
    tap('ready')
    page.reload()
    tap('arena')
    finish(expected)
    print('Opening OK: both sides, partial/all/keep, double-confirm, coin, interruption, reduced motion, reload')
    browser.close()
