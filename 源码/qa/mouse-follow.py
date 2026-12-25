"""Check the initial grab, cursor tracking and release in a fresh offline profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright

entry = Path(__file__).resolve().parents[2] / '开始游戏.html'
setup = """() => {
  clearTimeout(aiTimer); RivalPlanner.stop();
  data.opt.fx = data.opt.music = false; options();
  const id = k => E.byCode(k).id, deck = Array(30).fill(id('CORE_GVG_085'));
  const s = E.create(deck, deck, {job:'法师', enemyJob:'猎人', first:0, seed:5520});
  E.mulligan(s, []); s.turn = 17;
  const [p,q] = s.p;
  for (const pl of s.p) {
    pl.mana = pl.maxMana = 10; pl.turns = 8; pl.hp = 30; pl.armor = 0;
    pl.board = Array.from({length:5}, () => ({id:id('TIME_053'), uid:s.next++,
      atk:2, hp:4, maxHp:4, side:pl.side, attacks:0, ready:true, fresh:false}));
  }
  p.hand = Array(8).fill(id('CORE_GVG_085')); p.hand[4] = id('CORE_CS2_029');
  run = data.run = {mode:'underground', s, stage:'match', job:p.job, deck,
    choices:[], results:[], opponents:[0], enemyJobs:[q.job], logs:[]};
  s.events = []; page('match'); clearTimeout(aiTimer);

  // Inspect the drawing before another animation frame can hide a stale move.
  window.samples = [];
  window.addEventListener('pointermove', e => {
    if (!drag?.moving) return;
    const d = drag, x = e.clientX, y = e.clientY;
    if (d.arrow) {
      const tip = $('.aimTip'), pt = tip.getPointAtLength(0).matrixTransform(tip.getScreenCTM());
      samples.push(Math.hypot(pt.x-x, pt.y-y));
    } else {
      samples.push(Math.hypot(d.rect.x+d.shell.left-x, d.rect.y+d.shell.top-y));
    }
  });
}"""


def exercise(browser):
    # WebKit's offline emulation also blocks file:// navigation.
    page = browser.new_page(viewport={'width':1440, 'height':900}, device_scale_factor=2)
    page.route('http://**/*', lambda route: route.abort())
    page.route('https://**/*', lambda route: route.abort())
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(entry.as_uri())
    page.wait_for_url('**/index.html#arena')
    ev, mouse = page.evaluate, page.mouse
    ev(setup)
    page.wait_for_timeout(450)

    def pos(selector):
        return ev("""q => {const r=$(q).getBoundingClientRect();
          return [r.left+r.width*.47, Math.min(innerHeight-15, r.top+r.height*.4)]}""", selector)

    def wait_for_fan():
        page.wait_for_function("""$$('.handcard').every(el =>
          el.getAnimations().every(a => !a.pending && a.playState !== 'running'))""")

    unit = '.handcard:nth-child(4)'
    mouse.click(*pos(unit))
    page.wait_for_selector('.fanOpen')
    wait_for_fan()
    x, y = pos(unit)
    mouse.move(x, y)
    page.wait_for_selector('.handRead')
    ev("""() => {
      window.peek = $('.handRead');
      const r = $('.handReading .handStock').getBoundingClientRect();
      window.grab = [r.left + r.width/2, r.top + r.height/2];
    }""")
    mouse.down()
    page.wait_for_timeout(160)
    assert ev("peek === $('.handRead') && drag.k === 3")
    mouse.move(x, y-8)
    # The cursor hits the exposed strip. The artwork centre should travel
    # by the same eight pixels as the cursor on the first pointer move.
    assert ev("""drag.moving && !$('.handRead') &&
        Math.hypot(drag.pick.x + drag.shell.left - grab[0],
                   drag.pick.y + drag.shell.top - grab[1]) < 3 &&
        samples[0] < 100"""), ev("[samples,grab,drag.pick]")
    mouse.move(600, 450)
    mouse.move(920, 450)
    assert ev("samples.length >= 3 && samples.slice(-2).every(n => n < 1)"), ev("samples")
    mouse.move(12, 18)
    mouse.up()
    page.wait_for_function("!drag && !$('.handFlight')")
    assert ev("run.s.p[0].hand.length === 8 && !sel")
    mouse.click(12, 18)
    page.wait_for_function("!$('.fanOpen')")
    wait_for_fan()

    for src, hp in [('.handcard:nth-child(5)', 24), ('.z0 .unit:nth-child(3)', 22)]:
        ev('samples.length = 0')
        mouse.move(*pos(src))
        mouse.down()
        for i in [1, 4, 2]:
            x, y = pos(f'.z1 .unit:nth-child({i})')
            mouse.move(x+16, y)
            assert ev(f"!!$('.z1 .unit:nth-child({i}).handFocus') && !!$('.handAim.locked')")
        x, y = pos('.h1 .hero')
        mouse.move(x-21, y+10)
        assert ev("samples.length >= 4 && samples.every(n => n < 1)"), ev("samples")
        mouse.up()
        page.wait_for_function("!busy && !drag")
        assert ev("run.s.p[1].hp") == hp
        assert ev("!$('.handFlight,.handAim,.handFocus,.handReticle,.handGone')")
    assert not errors, errors
    print('PASS', browser.browser_type.name, 'grab, cancel, spell, attack')
    page.close()


with sync_playwright() as pw:
    with pw.chromium.launch(channel='chrome', chromium_sandbox=True, args=['--mute-audio']) as chrome:
        exercise(chrome)
    with pw.webkit.launch() as webkit:
        exercise(webkit)
