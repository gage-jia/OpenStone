"""Check the native power bridge, clock and rank layout offline."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw, pw.chromium.launch(channel='chrome') as browser:
    p = browser.new_page(viewport={'width': 852, 'height': 393}, offline=True,
                         is_mobile=True, has_touch=True, reduced_motion='reduce')
    p.set_default_timeout(6000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script("Object.defineProperty(navigator,'getBattery',{value:undefined})")
    p.clock.install(time='2026-03-20T09:00:00Z')
    p.goto((Path(__file__).resolve().parents[1]/'App/index.html').as_uri())
    ev = p.evaluate
    def tap(key):
        p.locator('[data-a="'+key+'"]').last.tap()
    def check_status(percent):
        assert p.locator('.homeTime').count() == 1
        assert p.locator('.homeBattery:visible').count() == 1
        assert ev("$('.homeBattery').style.getPropertyValue('--remaining')") == percent
        assert ev("$('.homeTime').textContent===new Date().toTimeString().slice(0,5)")
        assert ev("getComputedStyle($('.homeTime')).pointerEvents==='none'")
    assert not p.locator('.homeBattery').is_visible()
    ev('data.opt.music=data.opt.fx=data.opt.motion=false;options();Dashboard.battery(.64,true)')
    check_status('64%')
    ev("data.ladder.coins=1234567;Dashboard.tick()")
    assert ev("$('.homeBalance').innerText==='1234567'&&getComputedStyle($('.homeBalance')).fontVariantNumeric.includes('lining-nums')")
    tap('constructed')
    assert not p.locator('.homeStatus').count()
    ev("""data.userDecks=['狂野','标准'].map((m,i)=>({...DeckBook.decode(CONSTRUCTED[m].decks[0].code),idx:1000+i}));
          data.ladder.狂野.points=2;data.ladder.标准.points=1;Constructed.render()""")
    for idx in (1000, 1001):
        if idx == 1001:
            ev('close()')
            tap('ctMode')
        tap('ctDeck:'+str(idx))
        assert p.locator('.rankStars .lit').count() == 1002 - idx
        for width, height in [(667,375), (1366,1024), (852,393)]:
            p.set_viewport_size({'width':width,'height':height})
            assert ev("""()=>{
                const title=$('.rankName').getBoundingClientRect(),badge=$('.rankArt').getBoundingClientRect();
                return $$('.rankStars i').every(i=>{
                    const star=i.getBoundingClientRect();
                    return star.top>title.bottom && star.bottom<badge.top;
                })
            }""")
    tap('ctStart:1001')
    p.wait_for_selector('main.mulligan')
    check_status('64%')
    assert not p.locator('.homeFriends,.homeWallet').count()
    ev('E.mulligan(run.s,[]);drawBattle();clearTimeout(aiTimer);Dashboard.battery(.18,false)')
    check_status('18%')
    assert p.locator('.homeBattery.low:not(.charging)').count() == 1
    assert ev("$('.homeBattery').getBoundingClientRect().right<$('[data-a=pause]').getBoundingClientRect().left")
    before = p.locator('.homeTime').inner_text()
    p.clock.fast_forward(60050)
    check_status('18%')
    assert before != p.locator('.homeTime').inner_text()
    ev('Dashboard.battery(-1,false)')
    assert not p.locator('.homeBattery').is_visible()
    ev('Dashboard.battery(.01,false);page("home")')
    check_status('1%')
    tap('tavern')
    assert not p.locator('.homeStatus').count()
    p.locator('[data-bg="new"]').tap()
    p.wait_for_selector('.bg-hero')
    check_status('1%')
    p.locator('[data-bg^="hero:"]').first.tap()
    p.locator('[data-bg="confirm"]').tap()
    p.wait_for_selector('.bg-recruit')
    check_status('1%')
    p.locator('[data-bg="end"]').tap()
    p.wait_for_selector('.bg-combat')
    check_status('1%')
    assert not errors, errors
    print('PASS wallet, rank layout, clock, battery, battle and tavern status')
