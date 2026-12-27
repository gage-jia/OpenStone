"""An older deck string without ETC choices remains editable, never playable."""
import base64
from pathlib import Path
from playwright.sync_api import sync_playwright


def without_band(code):
    raw = iter(base64.b64decode(code))

    def take():
        part = bytearray()
        while True:
            part.append(next(raw))
            if part[-1] < 128:
                return part

    def value(part):
        return sum((n & 127) << (i * 7) for i, n in enumerate(part))

    out = bytearray()
    for _ in range(5):
        out += take()
    for size in (1, 2, 3):
        count = take()
        out += count
        for _ in range(value(count)):
            out += take()
            if size == 3:
                out += take()
    out += take()
    assert value(take()) == 6
    out.append(3)
    for _ in range(3):
        take()
        take()
    return base64.b64encode(out + bytes(raw)).decode()


with sync_playwright() as pw:
    with pw.chromium.launch(channel='chrome', headless=True) as browser:
        page = browser.new_page(viewport={'width': 1340, 'height': 765}, offline=True, reduced_motion='reduce')
        page.set_default_timeout(4500)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))

        def click(action):
            page.locator('[data-a="' + action + '"]').last.click()

        page.goto((Path(__file__).resolve().parents[1] / 'OpenStone.html').as_uri())
        page.wait_for_selector('main.home')
        click('constructed')
        click('ctBook')
        click('ctImport')
        code = page.evaluate("CONSTRUCTED.狂野.decks[30].code")
        page.locator('textarea').fill(without_band(code))
        click('ctPaste')
        click('ctDone')
        assert page.locator('.cbRow').count() == 0, errors
        for key in ['CFM_790', 'LOOT_516', 'TID_714']:
            page.evaluate("k=>Collection.action('ctCard',E.byCode(k).id)", key)
        assert page.locator('.cbRow').count() == 3, errors
        click('ctBack')
        click('ctManage')
        click('ctCopy')
        assert page.locator('textarea').input_value() == code
        assert not errors, errors
        print('Imported unfinished band, redirected to editor, restored all three members.')
