"""Smoke-test the bundled practice game with Python Playwright, without a server."""

import argparse
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def check(browser, path):
    errors, remote = [], []
    # Playwright Firefox does not emit mouse pointer events after a synthetic touch.
    touch = browser.browser_type.name != "firefox"
    page = browser.new_page(
        has_touch=touch, reduced_motion="reduce", viewport={"width": 393, "height": 852}
    )
    activate = page.tap if touch else page.click
    page.set_default_timeout(5000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda r: remote.append(r.url) if r.url.startswith(("http:", "https:")) else None)
    page.add_init_script(
        """window.feedback = [];
        window.OpenStoneAndroid = {postMessage: event => window.feedback.push(event)};
        Math.random = () => 0.25;"""
    )
    page.goto(path.resolve().as_uri())
    assert page.title().startswith("OpenStone")
    assert page.locator('meta[name="application-name"]').get_attribute("content") == "openstone-practice"
    assert page.locator("#hand .card").count() == 4
    assert page.locator(".lane").count() == 3
    assert page.locator("#hand .art").count() == 4

    def ready_for(turn):
        page.wait_for_function(
            """n => !!document.querySelector('dialog[open]') ||
               (+document.querySelector('.round b').textContent === n &&
                !document.querySelector('.card').disabled)""", arg=turn
        )

    def check_layout(width, height):
        page.set_viewport_size({"width": width, "height": height})
        assert page.evaluate(
            """() => [...document.querySelectorAll('#hand .card, #lanes .lane, .tools button')]
              .every(el => {
                const r = el.getBoundingClientRect();
                return r.width >= 24 && r.height >= 24 && r.x >= -1 && r.y >= -1 &&
                    r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 &&
                    el.scrollWidth <= el.clientWidth + 3 && el.scrollHeight <= el.clientHeight + 3;
              })"""
        ), (width, height)

    for size in [(1440, 900), (768, 1024), (667, 375), (852, 393), (320, 568), (393, 852)]:
        check_layout(*size)

    activate("#helpBtn")
    assert page.locator("dialog").is_visible()
    activate("#confirm")
    activate("#lang")
    assert page.locator("html").get_attribute("lang") == "en"
    activate("#lang")
    activate("#restartBtn")
    activate("#cancel")

    # Opening with Daybreak in lane I deals 3 on arrival and 4 in combat.
    activate('[data-id="dawn"]')
    assert page.locator("#game.aim").count() == 1
    activate('[data-lane="0"]')
    ready_for(2)
    assert page.locator("#foe .amount").inner_text().split("/")[0].strip() == "9"
    assert page.locator("#ally .amount").inner_text().split("/")[0].strip() == "13"
    assert page.evaluate("window.feedback") == ["grab", "heavy", "hit"]

    # Some file URL implementations disable local storage. The match must still run.
    if page.evaluate("() => { try {return !!localStorage.getItem('OpenStone.practice.v1')} catch {return false} }"):
        page.reload()
        ready_for(2)

    check_layout(852, 393)
    page.drag_and_drop('[data-id="storm"]', '[data-lane="2"]')
    ready_for(3)
    assert page.locator("#hand [data-id='storm']").count() == 0

    # Play to a natural result, without accessing or modifying the game's private state.
    for turn in range(3, 23):
        if page.locator("dialog").is_visible():
            break
        page.locator("#hand .card").first.click()
        page.locator(".lane").nth(turn % 3).click()
        ready_for(turn + 1)
    assert page.locator("dialog").is_visible()
    assert page.locator("#confirm").inner_text() == "再来一局"
    activate("#confirm")
    ready_for(1)
    assert page.locator(".round b").inner_text() == "01"
    assert not page.locator("dialog").is_visible()
    assert not remote, remote
    assert not errors, errors
    page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=["chromium", "webkit", "firefox"], default="chromium")
    parser.add_argument("--page", type=Path, default=ROOT / "practice.html")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = getattr(pw, args.browser).launch(executable_path=os.getenv("OPENSTONE_BROWSER_PATH"))
        try:
            check(browser, args.page)
        finally:
            browser.close()
    print(f"Practice match passed in {args.browser}")


if __name__ == "__main__":
    main()
