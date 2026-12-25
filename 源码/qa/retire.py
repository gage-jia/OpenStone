"""Offline touch and keyboard checks for both Arena retirement entry points."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

shots = Path(sys.argv[1]) if len(sys.argv) > 1 else None
if shots:
    shots.mkdir(exist_ok=True, parents=True)
url = (Path(__file__).resolve().parents[2] / 'App/index.html').as_uri()


def check(browser, width, height):
    p = browser.new_page(viewport={'width':width, 'height':height},
                         has_touch=True, is_mobile=True, offline=True, device_scale_factor=2)
    errors = []
    p.on('pageerror', lambda error:errors.append(str(error)))
    p.set_default_timeout(4500)
    p.goto(url)
    ev = p.evaluate
    ev("""()=>{
      data.opt.music=false; options();
      window.testRun=(stage='port',results=[])=>{
        const deck=Array(30).fill(E.byCode('TIME_053').id);
        run=data.run={mode:'underground',stage,job:'死亡骑士',deck,s:null,choices:[],
          results,logs:[],opponents:[0],enemyJobs:['猎人']};
        save();page(stage)
      };
      testRun()
    }""")
    before = ev('JSON.stringify(run)')
    trigger = p.locator('[data-a=quit]')
    trigger.tap()
    prompt = p.get_by_role('alertdialog',name='放弃？')
    prompt.wait_for()
    p.wait_for_timeout(180)
    if shots:
        p.screenshot(path=shots / f'retire-{width}.jpg',quality=95,scale='css')
    for name in ('取消', '确定放弃'):
        box = prompt.get_by_role('button',name=name).bounding_box()
        assert box['height'] >= 43.9 and box['width'] >= 44, box
        assert 0 <= box['x'] <= width-box['width'] and 0 <= box['y'] <= height-box['height']
    prompt.get_by_role('button',name='取消').tap()
    assert ev("document.activeElement.dataset.a==='quit'")
    trigger.tap()
    p.touchscreen.tap(width*.12, height*.35)
    assert ev('!panels.length && view==="port"')
    trigger.tap()
    prompt.tap()
    assert ev("document.activeElement.dataset.a==='close'")
    p.keyboard.press('Tab')
    assert ev("document.activeElement.dataset.a==='yes:quit'")
    p.keyboard.press('Shift+Tab')
    p.keyboard.press('Enter')
    assert ev('!panels.length && view==="port"')
    assert ev('JSON.stringify(run)') == before
    trigger.tap()
    prompt.get_by_role('button',name='确定放弃').tap()
    assert ev('view==="home" && run.closed && run.retired && !data.history.length')
    ev("testRun('result',[0,1])")
    p.locator('.arPrev').tap()
    p.locator('[data-a=settings]').tap()
    trigger.tap()
    p.keyboard.press('Escape')
    assert ev('panels.length===1 && panels[0].a==="settings" && !run.closed')
    trigger.tap()
    p.keyboard.press('Tab')
    p.keyboard.press('Enter')
    assert ev('view==="home" && run.closed && run.retired')
    p.reload()
    assert ev('run.retired && data.history.length===1 && data.history[0].w===1 && data.history[0].l===1')
    assert not errors, errors
    print(width, height, 'passed')
    p.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=True,channel='chrome',chromium_sandbox=True)
    for size in ((852,393), (667,375), (1170,540)):
        check(browser, *size)
    browser.close()
