"""Offline touch regression. Always use a temporary browser profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright


def check(browser):
    page = browser.new_page(viewport={'width':852, 'height':393},has_touch=True,
                            offline=True,is_mobile=True,reduced_motion='reduce')
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror',lambda e:errors.append(e.message))
    page.goto((Path(__file__).resolve().parents[1]/'App/index.html').as_uri())
    def tap(name):
        page.locator('[data-a="'+name+'"]').last.tap()
    ev = page.evaluate
    ev('Dashboard.battery(.64,true)')
    assert page.locator('.homeBattery.charging').is_visible()
    assert page.locator('.homeBalance').inner_text() == '100'
    tap('arena')
    assert not page.locator('.arSwap,.arHelp').count()
    tap('arenaPrizes')
    assert page.locator('.arPrizesGrid span').count() == 13
    tap('dismiss')
    tap('arEnter')
    page.locator('[data-a^="arFocus:"]').first.tap()
    assert ev('data.ladder.coins') == 100
    page.locator('.arConfirm').tap()
    assert ev("view==='draft'&&data.ladder.coins===0")
    page.reload()
    tap('arena')
    assert ev("view==='draft'&&data.ladder.coins===0")
    ev("""run.results=[0,0,0,0,0,1,1];run.stage='match';run.deck=Array(30).fill(5);
          run.s=E.create(run.deck,null,{job:run.job,enemyJob:'法师'});finish(1);archive();save()""")
    assert ev('data.ladder.coins===100&&run.archived&&data.history[0].coins===100')
    tap('home')
    page.reload()
    assert page.locator('.homeBalance').inner_text() == '100'
    ev("data.ladder.coins=0;save()")
    tap('arena')
    tap('arEnter')
    assert ev("view==='arena'&&data.ladder.coins===0")
    tap('home')
    tap('constructed')
    ev("""data.userDecks=['狂野','标准'].map((m,i)=>({...DeckBook.decode(CONSTRUCTED[m].decks[0].code),idx:1000+i}));Constructed.render()""")
    tap('ctDeck:1000')
    tap('ctChest:1000')
    assert page.locator('.rankPayout').text_content() == '下月初0 金币'
    tap('close')
    tap('ctRank:1000')
    assert '青铜' in page.locator('.rankGuide').inner_text()
    tap('close')
    assert page.locator('.ctReady.wild').count() == 1
    tap('ctStart:1000')
    page.wait_for_function("view==='match'")
    ev("finish(0)")
    assert ev('data.ladder.狂野.points===2 && data.ladder.标准.points===0 && data.ladder.coins===20')
    assert not ev("document.querySelector('#message.show')?.textContent?.includes('胜利')||false")
    tap('ctDeck:1000')
    tap('ctChest:1000')
    assert page.locator('.rankPayout').text_content() == '下月初20 金币'
    tap('close')
    ev("close()")
    tap('ctMode')
    tap('ctDeck:1001')
    assert page.locator('.ctReady.standard').count() == 1
    tap('ctStart:1001')
    page.wait_for_function("view==='match'")
    ev("finish(0);data.ladder.month--;save()")
    page.reload()
    assert ev("data.ladder.coins===80 && data.ladder.狂野.points===0 && data.ladder.标准.points===0")
    page.reload()
    assert ev('data.ladder.coins===80')
    tap('tavern')
    assert page.locator('.bg-gate').count() and not page.locator('.bgCog').count()
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        with pw.chromium.launch(channel='chrome',headless=True) as browser:
            check(browser)
    print('PASS wallet, interrupted draft, arena, traditional, monthly settlement')
