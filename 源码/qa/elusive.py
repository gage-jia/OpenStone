"""Offline arena checks for Elusive. Set SHOTS to a directory for 3x screenshots."""
import os
from pathlib import Path

from playwright.sync_api import sync_playwright


entry = Path(__file__).resolve().parents[2] / 'App' / 'index.html'
shots = Path(os.environ['SHOTS']) if os.getenv('SHOTS') else None
setup = """() => {
  clearTimeout(aiTimer); RivalPlanner.stop();
  data.opt.music = data.opt.fx = false; data.opt.motion = true; options();
  const id = code => E.byCode(code).id, deck = Array(30).fill(id('TIME_053'));
  const s = E.create(deck, deck, {job:'法师', enemyJob:'猎人', first:0, seed:9042});
  E.mulligan(s, []); s.turn = 17;
  const [p,q] = s.p;
  for (const pl of s.p) Object.assign(pl, {
    board:[], hand:[], follow:[], mana:10, maxMana:10, turns:8, hp:30, armor:0
  });
  function unit(pl,cardID) {
    const c = C(cardID);
    const u = {id:cardID, uid:s.next++, side:pl.side, atk:c.atk, hp:c.hp, maxHp:c.hp,
      ready:true, attacks:0, fresh:false};
    for (const key of ['elusive','shield','guard','lifesteal']) u[key] = !!c[key];
    pl.board.push(u);
    return u.uid;
  }
  const own = unit(p,id('TIME_053')), dragon = unit(p,id('DEEP_006'));
  const plain = unit(q,id('TIME_053')), sister = unit(q,2712), rival = unit(q,id('TIME_059'));
  p.hand = ['CORE_CS2_029','RLK_048','CORE_SW_066','CORE_SW_066','RLK_048','CS2_028'].map(id);
  run = data.run = {mode:'underground', s, stage:'match', job:p.job, deck,
    choices:[], results:[], opponents:[0], enemyJobs:[q.job], logs:[]};
  s.events = []; page('match'); clearTimeout(aiTimer);
  window.veilTest = {
    own, dragon, plain, sister, rival,
    action(code,target=null) {
      const index = p.hand.indexOf(id(code));
      return E.actions(s).find(a=>a.type==='play' && a.index===index && a.target===target);
    },
    async play(code,target) {
      const a = this.action(code,target);
      if (!a) throw Error('Missing legal play '+code+' at '+target);
      await perform(a);
      // Isolate targeting from the cost of previous fixture actions.
      p.mana = p.maxMana; drawBattle(); clearTimeout(aiTimer);
    },
    magic(uid) {
      return [!!this.action('CORE_CS2_029',uid),
        E.actions(s).some(a=>a.type==='skill' && a.target===uid)];
    }
  };
  return {own, dragon, plain, sister, rival};
}"""


def check(browser, reduced):
    page = browser.new_page(viewport={'width': 852, 'height': 393}, device_scale_factor=3,
                            has_touch=True, is_mobile=True, offline=True,
                            reduced_motion='reduce' if reduced else 'no-preference')
    page.set_default_timeout(7000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(entry.as_uri())
    ev = page.evaluate
    client = page.context.new_cdp_session(page)
    ids = ev(setup)
    mode = 'reduced' if reduced else 'normal'

    def shot(name):
        if shots:
            shots.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(shots / f'elusive-{mode}-{name}.png'), scale='device')

    def board(*expected):
        page.wait_for_function("!busy && !drag && !$('.handFlight,.handAim')")
        page.wait_for_timeout(360)
        actual = ev("""() => $$('.battle [data-uid]').flatMap(el=>{
          const veils=el.querySelectorAll('.elusiveVeil'), r=el.getBoundingClientRect();
          for(const ratio of [.3,.5,.7]){
            const hit=document.elementFromPoint(r.left+r.width*ratio,r.top+r.height*.48);
            if(hit?.closest('[data-uid]')!==el)throw Error('obstructed hit '+el.dataset.uid);
          }
          if(!veils.length)return [];
          const v=veils[0], style=getComputedStyle(v), b=v.getBoundingClientRect();
          if(veils.length!==1||style.pointerEvents!=='none'||style.visibility==='hidden'||
             b.width<=0||b.height<=0)throw Error('invalid veil '+el.dataset.uid);
          if(matchMedia('(prefers-reduced-motion: reduce)').matches &&
             v.getAnimations({subtree:true}).some(a=>a.playState==='running'))
            throw Error('veil animation while motion is reduced');
          return [+el.dataset.uid];
        })""")
        assert sorted(actual) == sorted(expected), (mode, actual, expected)
        assert not errors, errors

    def magic(uid, allowed):
        assert ev("uid=>veilTest.magic(uid)", uid) == [allowed, allowed], (mode, uid, allowed)

    def touch(action, selector=None):
        points = []
        if selector:
            x, y = ev("""selector=>{
              const el=$(selector), r=el.getBoundingClientRect();
              const x=r.left+r.width*.44, y=Math.min(innerHeight-12,r.top+r.height*.38);
              if(!el.contains(document.elementFromPoint(x,y)))throw Error('blocked '+selector);
              return [x,y];
            }""", selector)
            points.append({'id': 1, 'x': x, 'y': y})
        client.send('Input.dispatchTouchEvent', {'type': 'touch'+action, 'touchPoints': points})

    def target(uid):
        return f'.battle [data-uid="{uid}"]'

    own, dragon = ids['own'], ids['dragon']
    plain, sister, rival = ids['plain'], ids['sister'], ids['rival']
    board(dragon, sister, rival, 1)
    assert page.locator(target(dragon)+'.shield.guard .elusiveVeil').count() == 1
    for uid in [dragon, sister, rival, 1]:
        magic(uid, False)
    for uid in [own, plain, 0]:
        magic(uid, True)
    assert ev("!!veilTest.action('CS2_028') && !!veilTest.action('CORE_SW_066',veilTest.rival)")
    shot('stacked')

    # A spell can cross an illegal target, acquire a legal one and cancel.
    touch('Start', '.handcard:first-child')
    touch('Move', target(rival))
    page.wait_for_function("drag?.moving && !!$('.handAim')")
    assert ev("!drag.ok && !$('.handFocus,.handAim.locked')")
    touch('Move', target(plain))
    page.wait_for_selector(target(plain)+'.handFocus')
    touch('Cancel')
    board(dragon, sister, rival, 1)
    assert ev("run.s.p[0].hand.length===6 && run.s.p[0].mana===10")

    # Elusive must never intercept or prohibit a physical attack.
    touch('Start', target(own))
    touch('Move', target(rival))
    page.wait_for_selector(target(rival)+'.handFocus')
    assert ev("drag.ok && !!$('.handAim.locked')")
    shot('physical-attack')
    touch('Cancel')
    board(dragon, sister, rival, 1)

    ev("veilTest.play('RLK_048')")
    board(own, dragon, sister, rival, 1)
    magic(own, False)
    shot('granted')
    ev("veilTest.play('CORE_SW_066',veilTest.own)")
    board(dragon, sister, rival, 1)
    magic(own, True)
    ev("veilTest.play('CORE_SW_066',veilTest.sister)")
    board(dragon, rival)
    magic(sister, True)
    magic(1, True)
    shot('silenced')
    # An already silenced unit may gain the keyword again.
    ev("veilTest.play('RLK_048')")
    board(rival, *ev("run.s.p[0].board.map(u=>u.uid)"))
    magic(own, False)
    shot('restored')
    page.close()
    print('PASS', mode, 'both sides, shield, hero aura, grant, silence, regrant, touch targeting')


with sync_playwright() as pw:
    with pw.chromium.launch(channel='chrome', chromium_sandbox=True, args=['--mute-audio']) as chrome:
        check(chrome, False)
        check(chrome, True)
