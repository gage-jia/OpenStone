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

    def tap(a):
        page.locator(f'[data-a="{a}"]').last.tap()

    for mode in ['ctWild', 'ctStandard']:
        board = page.locator('.' + mode)
        board.wait_for()
        assert not board.locator('[data-deck],.ctPager,.ctHelp').count()
        tap('ctBook')
        assert page.locator('.cbCard').count() == 8
        back = page.locator('.cbReturn')
        assert back.locator('svg path').count() and not back.inner_text().strip()
        assert back.get_attribute('aria-label') == '返回套牌列表'
        back.tap()
        board.wait_for()
        tap('ctBook')
        tap('ctFilter')
        tap('ctCost:3')
        assert page.evaluate("$$('.cbCard').every(v=>C(+v.dataset.a.split(':')[1]).cost===3)")
        tap('ctBack')
        tap('ctJobs')
        tap('ctJob:法师')
        tap('ctNew')
        tap('ctCreate:4')
        page.locator('.cbCard').first.tap()
        assert page.evaluate('data.userDecks[0].total') == 1
        page.locator('.cbRow').first.tap()
        assert page.evaluate('data.userDecks[0].total') == 0
        tap('ctManage')
        tap('ctRename')
        page.locator('input').fill('奥秘法')
        tap('ctName')
        assert page.evaluate('data.userDecks[0].name') == '奥秘法'
        tap('ctManage')
        tap('ctDelete')
        tap('ctRemove')
        assert not page.evaluate('data.userDecks.length')
        tap('ctBack')
        tap('ctMode')

    page.evaluate("""()=>{
      data.userDecks=CONSTRUCTED.狂野.decks.map((d,i)=>({...DeckBook.decode(d.code),idx:1100+i}));
      Constructed.render()
    }""")
    shelf = page.locator('.ctShelf')
    assert shelf.locator('[data-deck]').count() == 33
    swipe(shelf, 1)
    page.wait_for_function("document.querySelector('.ctShelf').scrollTop > 20")
    assert not page.locator('.ctReady').count()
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
    click('ctBook')
    click('ctImport')
    code=page.evaluate("CONSTRUCTED.狂野.decks[30].code")
    page.locator('textarea').fill('### 我的狂野战士\n'+code)
    click('ctPaste')
    click('ctSide:ETC_080')
    assert page.locator('.cbRow').count()==3
    click('ctBack')
    click('ctManage')
    click('ctCopy')
    assert page.locator('textarea').input_value()==code
    click('ctBack')
    click('ctBack')
    click('ctBack')
    click('ctDeck:1000')
    assert page.locator('.ctReady').count()==1
    assert page.locator('.ctDeckList').count()==0
    page.evaluate('data.opt.motion=false; options()')
    click('ctStart:1000')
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
    ) == [['surrender', '认输'], ['settings', '选项']]
    click('settings')
    assert page.locator('.ctSettings').count()==1
    assert page.locator('[data-a="quit"],[data-a="book"],[data-a="toggle:learn"]').count()==0
    click('close')
    page.keyboard.press('Escape')
    saved = page.evaluate('JSON.stringify(data.constructedRun.s)')
    page.reload()
    click('constructed')
    assert not page.locator('.ctResume').count()
    click('ctDeck:1000')
    click('ctStart:1000')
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
                         "data.constructedHistory[0].winner===1 && data.constructedHistory[0].idx===1000")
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
