"""Test mobile scrolling, E.T.C., the match menu and both offline launchers."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from personal import check

root = Path(__file__).resolve().parents[1]


def mobile_shelf(browser):
    page = browser.new_page(viewport={'width': 852, 'height': 393}, offline=True,
                            has_touch=True, is_mobile=True, reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    session = page.context.new_cdp_session(page)
    page.goto((root / 'OpenStone.html').as_uri())
    page.locator('[data-a="constructed"]').tap()

    def swipe(shelf, direction):
        # Send a real finger gesture over a deck, not a synthetic scrollTop.
        box = shelf.bounding_box()
        start, stop = (.72, .18) if direction > 0 else (.18, .72)
        for step in range(13):
            y = start + (stop - start) * step / 12
            session.send('Input.dispatchTouchEvent', {
                'type': 'touchMove' if step else 'touchStart',
                'touchPoints': [{'x': box['x'] + box['width'] / 2,
                                 'y': box['y'] + box['height'] * y}],
            })
            page.wait_for_timeout(17)
        # Pause before lifting to limit momentum on the reverse swipe.
        page.wait_for_timeout(130)
        session.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})

    for mode in ['ctWild', 'ctStandard']:
        board = page.locator('.' + mode)
        board.wait_for()
        shelf = board.locator('.ctShelf')
        assert shelf.locator('.ctSlot').count() == 33
        assert board.locator('.ctClass,.ctCover,.ctPager,[data-a^="ctPage:"],[data-a="ctHelp"]').count() == 0
        assert shelf.evaluate('el => el.scrollHeight > el.clientHeight * 2')
        # The collection and help regions should do nothing when tapped.
        box = board.bounding_box()
        for x, y in [(.50, .948), (.867, .92)]:
            page.touchscreen.tap(box['x'] + box['width'] * x, box['y'] + box['height'] * y)
            assert page.evaluate("view==='constructed' && !panels.length")
        swipe(shelf, 1)
        page.wait_for_function("document.querySelector('.ctShelf').scrollTop > 20")
        after = shelf.evaluate('el => el.scrollTop')
        assert page.evaluate("view==='constructed' && !panels.length")
        swipe(shelf, -1)
        page.wait_for_function("n => document.querySelector('.ctShelf').scrollTop < n - 10", arg=after)
        assert page.evaluate("view==='constructed' && !panels.length")
        page.locator('[data-a="ctMode"]').tap()
    page.wait_for_selector('.ctWild')
    assert not errors, errors
    page.close()


def band(browser):
    page = browser.new_page(viewport={'width': 1340, 'height': 765}, offline=True, reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))

    def click(action):
        page.locator('[data-a="' + action + '"]').last.click()

    page.goto((root / 'OpenStone.html').as_uri())
    page.wait_for_selector('main.home')
    click('constructed')
    page.wait_for_selector('.ctWild')
    click('ctMode')
    page.wait_for_selector('.ctStandard')
    click('ctMode')
    page.locator('[data-a="ctDeck:30"]').scroll_into_view_if_needed()
    assert page.locator('.ctShelf').evaluate('el => el.scrollTop > 0')
    click('ctDeck:30')
    assert page.locator('[data-host="ETC_080"] button').count() == 3
    page.evaluate('data.opt.motion=false; options()')
    click('ctStart:30')
    page.wait_for_function("view==='match' && run.s.phase==='mulligan'")
    click('ready')
    page.wait_for_function("run.s.phase==='battle' && run.s.active===0 && !busy")
    page.evaluate("""() => {
      const s=run.s,p=s.p[0];
      p.hand=[E.byCode('ETC_080').id];p.mana=p.maxMana=10;p.follow=[];
      drawBattle();
      return perform(E.actions(s).find(a=>a.type==='play'&&a.index===0));
    }""")
    page.wait_for_selector('[data-a="discover:1"]')
    assert page.evaluate('run.s.choice.ids.map(i=>E.card(i).code)') == ['CFM_790','LOOT_516','TID_714']
    click('discover:1')
    page.wait_for_function('!busy && !run.s.choice')
    assert page.evaluate('E.card(run.s.p[0].hand.at(-1)).code') == 'LOOT_516'
    click('pause')
    menu = page.get_by_role('dialog', name='游戏菜单')
    assert menu.locator('button').evaluate_all(
        "buttons => buttons.map(b => [b.dataset.a, b.getAttribute('aria-label')])"
    ) == [['surrender', '认输'], ['home', '保存并退出']]
    click('home')
    page.wait_for_selector('main.home')
    saved = page.evaluate('JSON.stringify(data.constructedRun.s)')
    page.reload()
    click('constructed')
    click('ctResume')
    page.wait_for_function("view==='match' && !busy")
    assert page.evaluate('JSON.stringify(run.s)') == saved
    click('pause')
    click('surrender')
    assert page.evaluate("run.s.phase==='over' && run.s.winner===1 && !panels.length")
    assert page.locator('[data-a="yes:surrender"]').count() == 0
    page.wait_for_selector('.endCrest')
    page.keyboard.press('Enter')
    page.wait_for_function("view==='constructed' && !busy")
    assert page.evaluate("data.constructedRun==null && data.constructedHistory.length===1 && "
                         "data.constructedHistory[0].winner===1 && data.constructedHistory[0].idx===30")
    assert not errors, errors
    page.close()

if __name__ == '__main__':
    with sync_playwright() as pw:
        with pw.chromium.launch(channel='chrome', headless=True) as browser:
            check(browser,root)
            check(browser,root,android=True)
            mobile_shelf(browser)
            band(browser)
    print('PASS offline launchers, mobile scrolling, formats, band, save, resume and concede')
