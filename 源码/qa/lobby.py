"""Tap through the local landscape lobby in isolated, network-blocked WebKit contexts."""
import argparse
import re
from pathlib import Path

from playwright.sync_api import sync_playwright


HTML = Path(__file__).resolve().parents[2] / 'App/index.html'
TABS = ['传统对战', '酒馆战棋', '竞技模式', '其他模式']
# width, height, horizontal and bottom safe-area insets in CSS pixels
SCREENS = [(568, 320, 0, 0), (667, 375, 0, 0), (812, 375, 44, 21),
           (852, 393, 59, 21), (932, 430, 59, 21), (1024, 768, 0, 20)]

# Desktop WebKit returns zero for env(safe-area-inset-*). Substitute just
# those values in the live CSSOM, preserving the app's max()/padding rules.
INSETS = r"""([side, bottom]) => {
    const values = {left:side, right:side, bottom};
    const hits = new Set();
    function visit(rules) {
        for (const rule of rules) {
            if (rule.cssRules) visit(rule.cssRules);
            if (!rule.style) continue;
            for (const key of ['--side','--btm','padding','inset','left','right','bottom']) {
                const value = rule.style.getPropertyValue(key);
                const updated = value.replace(/env\(safe-area-inset-(left|right|bottom)\)/g, (_, edge) => {
                    hits.add(edge);
                    return values[edge] + 'px';
                });
                if (value !== updated) rule.style.setProperty(key, updated);
            }
        }
    }
    for (const sheet of document.styleSheets) visit(sheet.cssRules);
    return hits.size;
}"""


def exercise(browser, url, width, height, side, bottom):
    errors = []
    ctx = browser.new_context(viewport=dict(width=width, height=height),
                              has_touch=True, is_mobile=True, service_workers='block')
    # WebKit's offline=True also prevents file:// navigations. Block remote
    # traffic explicitly while letting the bundled artwork load from disk.
    def reject(route):
        errors.append('External request ' + route.request.url[:160])
        route.abort()
    ctx.route(re.compile(r'^(?!file:|data:|blob:)'), reject)
    page = ctx.new_page()
    page.set_default_timeout(4000)
    page.on('pageerror', lambda e: errors.append(str(e)[:300]))
    page.on('console', lambda m: errors.append(m.text[:300]) if m.type == 'error' else None)
    page.on('requestfailed', lambda r: errors.append((r.url[:160], r.failure)))
    page.on('websocket', lambda ws: errors.append('WebSocket ' + ws.url[:160]))
    ev = page.evaluate

    def check():
        assert not errors, (width, errors)
        stale = ev("""() => [...document.querySelectorAll('button, [role=button]')]
            .some(b => /^(help|guide|modes|rebuild|saMode)(:|$)/.test(b.dataset.a || '') ||
                    /玩法|单机竞技场|普通竞技场|选择赛程|战败重构/.test(b.ariaLabel || '')) ||
            /玩法|单机竞技场|普通竞技场|选择赛程|重构|补选/.test(document.body.innerText)""")
        assert not stale, (width, ev('document.body.innerText'))

    def home():
        check()
        assert ev("view==='home' && !panels.length && !!document.querySelector('main.home')")
        assert ev('main.innerText').split() == TABS
        assert ev('document.querySelectorAll("button, a, [role=button]").length') == 5, ev("""[...document.querySelectorAll("button,a,[role=button]")].map(el=>el.parentElement.className)""")
        # Reduced motion uses a 1 ms transition. Let WebKit commit the next paint.
        page.wait_for_function("main.classList.contains('sunlit')&&main.querySelector('.homeWood')?.naturalWidth>0")
        assert ev('[innerWidth, innerHeight, document.documentElement.scrollWidth, '
                  'document.documentElement.scrollHeight]') == [width, height, width, height]

    def load(reload=False):
        if reload:
            page.reload()
        else:
            page.goto(url)
        if side or bottom:
            assert ev(INSETS, [side, bottom]) == 3
        home()

    def tap(action):
        page.locator('button[data-a="' + action + '"]').tap()
        check()

    def resume(stage, snapshot, reload=False):
        before = ev(snapshot)
        if stage == 'jobs':
            tap('arBack')
            page.locator('.arPrev').tap()
        elif stage != 'match':
            tap('home')
        if reload or stage == 'match':
            load(reload=True)
        else:
            home()
        tap('arena')
        if stage == 'jobs':
            tap('arEnter')
        assert ev('view') == stage
        assert ev(snapshot) == before, (width, stage, 'resume changed saved state')

    load()
    controls = ev("""() => [...main.querySelectorAll('button')].map(b => {
        const r = b.getBoundingClientRect(), m = main.getBoundingClientRect();
        const x = r.x + r.width/2, y = r.y + r.height/2;
        return {label:b.textContent || b.getAttribute('aria-label'), disabled:b.disabled,
            x, y, cx:(x-m.x)/m.width, cy:(y-m.y)/m.height, left:r.left, top:r.top,
            right:r.right, bottom:r.bottom, height:r.height, width:r.width,
            hit:document.elementFromPoint(x,y)?.closest('button') === b};
    })""")
    assert [b['label'] for b in controls] == TABS + ['设置']
    assert [b['disabled'] for b in controls] == [False, False, False, True, False]
    for b in controls:
        assert b['hit'] and b['left'] >= side and b['right'] <= width - side + .1, (width, b)
        assert 0 <= b['top'] < b['bottom'] <= height - bottom, (height, b)
    for i, cy in enumerate((.31, .447, .587, .73)):
        b = controls[i]
        assert abs(b['cx'] - .5) < .02 and abs(b['cy'] - cy) < .02, b
        assert i == 0 or controls[i-1]['bottom'] <= b['top'], controls
        if b['disabled']:
            page.touchscreen.tap(b['x'], b['y'])
            home()
    gear = controls[-1]
    assert gear['cx'] > .8 and gear['cy'] < .1 and min(gear['width'], gear['height']) >= 44, gear
    tap('settings')
    assert page.locator('.panel-settings').is_visible()
    toggle = page.locator('[data-a="toggle:fx"]')
    assert toggle.get_attribute('aria-checked') == 'true'
    tap('toggle:fx')
    assert toggle.get_attribute('aria-checked') == 'false'
    tap('close')
    home()
    load(reload=True)
    tap('settings')
    assert toggle.get_attribute('aria-checked') == 'false'
    tap('dismiss')
    home()

    tap('arena')
    assert ev("view==='arena'")
    tap('arEnter')
    assert ev("view==='jobs' && new Set(data.offered).size===3 && $$('.job').length===3")
    resume('jobs', 'data.offered')
    tap(ev("$('.job').dataset.a"))
    tap(ev("$('.arConfirm').dataset.a"))
    assert ev("view==='draft' && run.mode==='underground' && !run.deck.length")
    leader = str(ev('run.choices[0]'))
    tap('pick:' + leader)
    tap('takeTeam:' + leader)
    assert ev("run.deck.length>0 && run.choices.length===3")
    resume('draft', '[run.job,run.deck,run.choices]', reload=True)
    if width == 852:
        for _ in range(30 - ev('run.deck.length')):
            tap('pick:' + str(ev('run.choices[0]')))
        assert ev("view==='port' && run.deck.length===30 && !!$('.arShowDeck')")
        resume('port', '[run.deck,run.opponents,run.enemyJobs]')
        tap('start')
        # Matchmaking may show the local search reel first.
        page.wait_for_function("view==='match'", timeout=8000)
        assert ev("view==='match' && run.s.phase==='mulligan'")
        resume('match', 'run.s', reload=True)
        load(reload=True)
    page.wait_for_function('Array.from(document.images).every(i=>i.complete && i.naturalWidth)')
    check()
    ctx.close()
    print(f'{width}x{height} safe={side}/{bottom} OK', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--html', type=Path, default=HTML)
    args = parser.parse_args()
    with sync_playwright() as p:
        browser = p.webkit.launch()
        for screen in SCREENS:
            exercise(browser, args.html.resolve(strict=True).as_uri(), *screen)
        browser.close()
