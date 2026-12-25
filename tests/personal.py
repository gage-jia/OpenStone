"""Test both the desktop launcher and the compatibility path for older installs."""
from pathlib import Path
from playwright.sync_api import sync_playwright


def check(browser, root, android=False):
    page = browser.new_page(viewport={'width':852, 'height':393}, has_touch=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('https://**/*', lambda route: route.abort())
    page.route('http://**/*', lambda route: route.abort())
    if android:
        page.add_init_script('window.OpenStoneAndroid = {postMessage(){}};')
    page.add_init_script("""if (location.pathname.endsWith('/App/index.html') &&
                               !localStorage.getItem('openstone.arena.37.2.2')) {
      localStorage.setItem('tides.arena.37.2.2', JSON.stringify({
        stats:{games:16,w:10,l:6,best:4,runs:3},
        opt:{music:false,fx:false,motion:true}
      }));
      localStorage.setItem('shilu.battlegrounds.solo.1',JSON.stringify({played:8,score:123}));
    }""")
    page.goto((root/('OpenStone.html' if android else 'index.html')).as_uri())
    page.wait_for_selector('main.home')
    assert page.title() == 'OpenStone'
    assert page.evaluate("shell.classList.contains('nativeArena')") == android
    assert page.evaluate('data.stats.games') == 16
    page.evaluate('data.stats.games++;save()')
    page.locator('[data-a=tavern]').tap()
    page.locator('[data-bg=home]').first.tap()
    assert page.evaluate("JSON.parse(localStorage.getItem('openstone.battlegrounds.solo.1')).score") == 123
    page.reload()
    page.wait_for_selector('main.home')
    assert page.evaluate('data.stats.games') == 17
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        root = Path(__file__).resolve().parents[1]
        with pw.webkit.launch() as browser:
            check(browser, root)
        with pw.chromium.launch(channel='chrome') as browser:
            check(browser, root, android=True)
        print('Launcher and arena/tavern save compatibility passed.')
