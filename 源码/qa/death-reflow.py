"""Run python3 death-reflow.py ROOT against ROOT/App/index.html in WebKit."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

root = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parents[2]

# The two surviving defenders have identical art. Select and verify by UID.
setup = """trade => {
  clearTimeout(aiTimer); RivalPlanner.stop();
  data.opt.fx = data.opt.music = false; options();
  const id = E.byCode('TIME_053').id, deck = Array(30).fill(id);
  const s = E.create(deck, deck, {job:'法师', enemyJob:'猎人', first:0, seed:5520});
  E.mulligan(s, []); s.turn = 17;
  const [p,q] = s.p;
  for (const pl of s.p) {
    pl.hand = []; pl.board = []; pl.follow = []; pl.turns = 8;
    pl.mana = pl.maxMana = 10; pl.hp = 30; pl.armor = 0; pl.deck = deck.slice(0,18);
    for (const atk of pl===p ? [2,3,4,5] : [1,1,1]) pl.board.push({
      id, uid:s.next++, atk, hp:10, maxHp:10, side:pl.side, attacks:0, ready:true, fresh:false
    });
  }
  q.board[0].hp = 1;
  if (trade) p.board[0].hp = 1;
  run = data.run = {mode:'underground', s, stage:'match', job:p.job, deck,
    choices:[], results:[], opponents:[0], enemyJobs:[q.job], logs:[]};
  s.events = []; page('match'); clearTimeout(aiTimer);
  const [a,b] = s.p.map(pl=>pl.board.map(u=>u.uid));
  const animate = Element.prototype.animate;
  let start;
  const ms = () => Math.round(performance.now() - start);
  const t = window.trace = {fractures:[], slides:[], hits:[]};
  function record(list, anim, id) {
    const rec = {id, start:ms()};
    list.push(rec);
    anim.finished.then(()=>rec.end=ms(), ()=>rec.cancelled=true);
  }
  Element.prototype.animate = function(keys, options) {
    const anim = animate.call(this, keys, options);
    if (start == null) return anim;
    if (this.classList.contains('mv-raze')) record(t.fractures, anim, 'fragment');
    if (this.classList.contains('mv-hit') && b.includes(+this.dataset.burst))
      record(t.hits, anim, b.indexOf(+this.dataset.burst));
    if (keys[0]?.easing==='cubic-bezier(.25,.1,.2,1)') {
      if (+this.dataset.uid===b[1]) record(t.slides, anim, 'opponent');
      if (+this.dataset.uid===a[1]) record(t.slides, anim, 'player');
    }
    return anim;
  };
  window.attackAt = i => {
    for (const type of ['pointerdown','pointermove','pointerup']) {
      const down = type==='pointerdown';
      const r = getUnit(down ? a[i] : b[i]).getBoundingClientRect();
      const clientX = r.x + r.width/2, clientY = r.y + r.height/2;
      const el = down ? document.elementFromPoint(clientX,clientY) : main;
      if (type==='pointerup') {
        if (!i) start = performance.now();
        else t.queued = ms();
      }
      el.dispatchEvent(new PointerEvent(type,{pointerType:'touch',pointerId:44,
        isPrimary:true,bubbles:true,clientX,clientY,button:0}));
    }
  };
  window.result = () => ({
    friend:a.map(uid=>E.entity(s,uid)?.hp ?? null),
    enemy:b.map(uid=>E.entity(s,uid)?.hp ?? null),
    attacks:a.map(uid=>E.entity(s,uid)?.attacks ?? null),
    residue:!!document.querySelector('.mv-raze,.queuedAttack,.handReticle,.handAim,.handFocus')
  });
}"""


def check(browser, kind):
    trade, queued = kind == 'trade', kind == 'queued'
    page = browser.new_page(viewport={'width':852,'height':393}, device_scale_factor=3,
                            is_mobile=True, has_touch=True)
    page.set_default_timeout(10000)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.goto((root / 'App/index.html').as_uri())
    page.evaluate(setup, trade)
    page.wait_for_timeout(160)
    page.evaluate('attackAt(0)')
    if queued:
        page.wait_for_timeout(135)
        page.evaluate('attackAt(1)')
    # Shards and lethal numbers should keep their full lifetime even when
    # input resumes early. Wait for the FX, not just for the action queue.
    page.wait_for_function("""!busy && !drag && !document.querySelector('.mv-raze,.mv-hit')""")
    t, state = page.evaluate('[trace,result()]')
    page.close()
    print('webkit', kind, t, state, flush=True)
    assert not errors, errors
    assert state == {
        'friend':[None if trade else 9, 9 if queued else 10, 10, 10],
        'enemy':[None, 7 if queued else 10, 10],
        'attacks':[None if trade else 1, int(queued), 0, 0],
        'residue':False
    }, state
    assert [hit['id'] for hit in t['hits']] == ([0,1] if queued else [0]), t
    assert len(t['fractures']) == (2 if trade else 1), t
    assert sorted(s['id'] for s in t['slides']) == (['opponent','player'] if trade else ['opponent']), t
    hit, debris = t['hits'][0], t['fractures'][0]
    assert 0 < hit['start'] < debris['start'] < debris['end'] < hit['end'], t
    assert all(f['end']-f['start'] >= 640 for f in t['fractures']), t
    assert hit['end']-hit['start'] >= 1120, t
    slide = next(s for s in t['slides'] if s['id']=='opponent')
    lag = slide['start']-debris['start']
    assert all(s['end']-s['start'] >= 310 for s in t['slides']), t
    if trade:
        assert abs(t['fractures'][1]['start']-debris['start']) < 65, t
        assert abs(t['slides'][1]['start']-t['slides'][0]['start']) < 65, t
    elif queued:
        assert t['queued'] < debris['start'] and 0 <= lag < 135, t
        assert slide['end'] < t['hits'][1]['start'] < slide['end']+600, t
    else:
        assert 150 <= lag <= 345 and slide['start'] < debris['end'], t


with sync_playwright() as pw, pw.webkit.launch() as browser:
    for case in ('queued','trade','single'):
        check(browser, case)
