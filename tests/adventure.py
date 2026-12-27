"""Offline touch smoke test for personal adventure data. No persistent profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os

def smoke(browser, root):
    page = browser.new_page(viewport={'width': 852, 'height': 393}, offline=True,
                            has_touch=True, is_mobile=True, reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda e: errors.append(e.stack[:420]))
    page.on('requestfailed', lambda r: errors.append((r.url[-90:], r.failure)))
    page.on('console', lambda m: errors.append(m.text[:230]) if m.type == 'error' else None)
    page.set_default_timeout(5500)

    def tap(code):
        page.locator('[data-a="' + code + '"]').last.tap()

    def shot(num):
        if os.environ.get("OPENSTONE_TEST_PREVIEW"):
            page.wait_for_timeout(110)
            page.screenshot(path=f'qa{num}.jpg', quality=95)

    def wait(cond):
        page.wait_for_function('()=>'+cond, timeout=15000)

    try:
        page.goto((root / 'OpenStone.html').as_uri())
        page.evaluate("data.adventureMode=18;data.adventureTrip={mid:19};data.adventureRun={adventure:{route:{mid:18}}}")
        tap('adventure')
        assert page.locator('.avMode').count() == 17
        assert not page.locator('[data-a="avMode:18"],[data-a="avMode:19"]').count()
        assert page.evaluate("data.adventureMode===16&&!data.adventureTrip&&!data.adventureRun")
        assert page.locator('.avNav').evaluate('n=>n.scrollHeight>n.clientHeight')
        tap('avSelect')
        assert page.locator('.avMerc').count() == 10
        tap('avHero:0')
        tap('avCards')
        assert page.locator('.avMiniList').count() == 2
        page.locator('.avMini').first.tap()
        wait("document.querySelector('.avZoom img')?.naturalWidth>0")
        tap('avUnzoom')
        tap('avClose')
        tap('avStart')
        wait("view==='match' && run.s.phase==='mulligan'")
        assert page.evaluate("run.adventure.boss==='布鲁坎' && run.s.p[0].advName==='洛卡拉'")
        tap('ready')
        wait("isMatch()&&!busy")
        shot(20)
        tap('end')
        wait("!busy&&run.s.turn>=3&&run.s.active===0")
        shot(21)
        print('AI',page.evaluate('[run.s.turn,run.s.p[1].hand.length,run.s.p[1].hp]'))
        page.reload()
        tap('adventure')
        assert not page.locator('.avResume').count()
        tap('avSelect')
        tap('avHero:0')
        wait("isMatch()&&run.s.turn>=3&&!busy")
        tap('pause')
        tap('surrender')
        page.locator('.endGesture[aria-label*="点击继续"]').tap()
        wait("view==='adventure'&&!busy")
        page.wait_for_timeout(520)
        assert page.evaluate('!data.adventureRun&&!data.run&&!data.constructedRun&&data.adventureTrip.index===0')
        tap('avStart')
        wait("view==='match'&&run?.s?.phase==='mulligan'")
        page.evaluate('()=>finish(0)')
        wait("document.querySelector('.avProgress').innerText.includes('2/8')")
        shot(22)
        tap('avBack')
        tap('avBack')
        tap('avMode:10')
        tap('avSelect')
        tap('avHero:0')
        tap('avJourney')
        tap('avStart')
        wait("view==='match'&&run?.s?.phase==='mulligan'")
        page.evaluate('()=>finish(0)')
        tap('avReward:0')
        shot(23)
        assert page.locator('.avBox h2').inner_text() == '被动宝藏'
        first = page.locator('.avReward b').first.inner_text()
        # Reloading before the reward portraits finish cancels real requests.
        # Require every offered portrait to load; missing images still fail.
        page.locator('.avReward img').first.wait_for()
        wait("Array.from(document.querySelectorAll('.avReward img')).every(i=>i.complete && i.naturalWidth>0)")
        page.reload()
        tap('adventure')
        assert not page.locator('.avResume').count()
        tap('avSelect')
        tap('avHero:0')
        assert page.locator('.avReward b').first.inner_text() == first
        tap('avReward:0')
        tap('avCards')
        assert first in page.locator('.avBox').inner_text()
        tap('avClose')
        tap('avStart')
        assert page.evaluate('run.s.adventure.relics.length===1 && run.s.p[0].startingCards.length>10')
        wait("view==='match'&&run?.s?.phase==='mulligan'")
        page.evaluate('()=>finish(0)')
        tap('avReward:0')
        shot(24)
        assert '鲍勃' in page.locator('.avBox h2').inner_text()
        tap('avReward:2')
        tap('avBack')
        tap('avBack')
        tap('avBack')
        tap('avMode:8')
        tap('avSelect')
        tap('avHero:0')
        tap('avStart')
        shot(25)
        for i in range(4):
            tap('avSolve:'+str(i))
        assert '2/' in page.locator('.avProgress').inner_text()
        tap('avBack')
        tap('avBack')
        tap('avMode:1')
        tap('avSelect')
        tap('avHero:0')
        tap('avCards')
        tap('avCustomList')
        shot(26)
        tap('avCustom:1')
        tap('avClose')
        tap('avDifficulty')
        tap('avStart')
        assert page.evaluate('run.s.adventure.heroic && run.s.adventure.mode===1')
        assert not errors, errors[:3]
        print('Adventure UI passed')
    except Exception as ex:
        print(str(ex)[:230],page.evaluate("[view,busy,run?.s?.phase,run?.adventure?.boss,document.querySelector('.avProgress')?.innerText]"))
        shot('err')
        print('Browser errors', errors[:4])
        raise
    finally:
        page.close()

if __name__ == '__main__':
    with sync_playwright() as play:
        browser = play.chromium.launch(channel='chrome', headless=True)
        smoke(browser, Path(__file__).resolve().parents[1])
        browser.close()
