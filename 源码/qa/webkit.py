#!/usr/bin/env python3
"""Play the packaged offline game in a disposable desktop WebKit context.

    python3 work/qa/webkit.py --landscape --proof
    python3 work/qa/webkit.py --quick --exercise --seed 100041 --draft-seed 100041

Draft seeds for the current 34.0 data: 100041 exercises forging and
locations, 4176594442 exercises a launch and 2797740231 exercises trading.

The app receives touchscreen taps and pointer drags. The test reads the engine to choose a
move and verify highlights but never invokes its mutation or input handlers.
No simulator, personal browser, external request, or phone is involved.
"""
import argparse
import time
from collections import Counter
from pathlib import Path

from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeout

ROOT = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--html', type=Path, default=ROOT.parent.parent/'App/index.html')
parser.add_argument('--landscape', action='store_true', default=True,
                    help='852 × 393 landscape with 59 px side insets (default)')
parser.add_argument('--seed', type=int, default=100041)
parser.add_argument('--draft-seed', type=int, default=100041, help='Restart the test RNG on entry, independent of audio noise generation')
parser.add_argument('--quick', action='store_true', help='Disable motion using the game settings')
parser.add_argument('--exercise', action='store_true', help='Prefer uncommon supported actions when offered')
parser.add_argument('--proof', action='store_true', help='Save selected screenshots alongside this script')
args = parser.parse_args()
count = Counter()
errors = []
started = time.monotonic()
last_action = None
last_move = None
trace = []


def log(*a):
    print(f'{time.monotonic()-started:5.1f}s', *a, flush=True)


def ev(expr):
    return page.evaluate('()=>(' + expr + ')')


def wait(expr, timeout=6500):
    page.wait_for_function('()=>(' + expr + ')', timeout=timeout)


def screen(name, failure=False):
    if args.proof or failure:
        if not failure:
            if name == 'target':
                wait("!document.querySelector('#fx .flag')")
            page.wait_for_timeout(280)
        page.screenshot(path=str(ROOT/f'e2e-{args.seed}-{name}.png'))


# A card may overlap its neighbours, so a bounding-box centre is not enough.
# Reject areas that would trigger card inspection or hit an overlay instead.
# There are deliberately no forced clicks or programmatic scrollIntoView calls.
HIT_POINT = r"""action => {
    const fractions=[.50,.35,.65,.20,.80,.10,.90,.05,.95];
    const selector='button[data-a="'+action+'"]';
    for(const el of document.querySelectorAll(selector)){
        if(el.disabled||getComputedStyle(el).visibility==='hidden')continue;
        const r=el.getBoundingClientRect();
        const left=Math.max(r.left,59),right=Math.min(r.right,innerWidth-59);
        const top=Math.max(0,r.top),bottom=Math.min(r.bottom,innerHeight-21);
        if(right-left<2||bottom-top<2)continue;
        for(const fy of fractions)for(const fx of fractions){
            const x=Math.round(left+(right-left)*fx),y=Math.round(top+(bottom-top)*fy);
            const clear=[[0,0],[-3,0],[3,0],[0,-3],[0,3]].every(([dx,dy])=>{
                const hit=document.elementFromPoint(x+dx,y+dy);
                return hit?.closest('button')===el && !hit.closest('[data-peek]');
            });
            if(clear){
                const last=window.__arenaTestTap;
                // Newly rendered cards can change width during the first
                // frame, e.g. immediately after a discover choice.
                const stamp=action+' '+x+' '+y+' '+last.n;
                if(last.point!==stamp){
                    last.point=stamp;
                    return false;
                }
                return {x,y,n:last.n};
            }
        }
    }
    return false;
}"""


def tap(action, timeout=4800):
    global last_action
    last_action = action
    try:
        handle = page.wait_for_function(HIT_POINT, arg=action, timeout=timeout)
        point = handle.json_value()
        handle.dispose()
    except PlaywrightTimeout as exc:
        raise AssertionError(f'No tappable area for {action}') from exc
    page.touchscreen.tap(point['x'], point['y'])
    try:
        page.wait_for_function('n=>window.__arenaTestTap.n>n', arg=point['n'], timeout=1600)
    except PlaywrightTimeout as exc:
        raise AssertionError(f'WebKit did not dispatch a click for {action} at {point}') from exc
    actual = ev('window.__arenaTestTap.a')
    assert action == actual, ('wrong control hit', action, actual, point)
    trace.append((action, point['x'], point['y']))
    count['taps'] += 1
    assert not errors, errors


def snap():
    return ev('JSON.stringify(run)')


def matches_saved():
    assert ev('JSON.stringify(JSON.parse(localStorage.getItem(key)).run)') == snap(), 'Run not saved'


def loadgame(leave=False):
    matched = snap()
    matches_saved()
    if leave:
        tap('home')
        wait("view==='home'")
    page.reload(wait_until='load')
    wait("view==='home'&&run!==null")
    assert snap() == matched, 'persisted state differs after reload'
    tap('arena')
    wait("view==='match'")
    wait("[...document.images].every(img=>img.loading==='lazy'||img.complete)")
    page.evaluate("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")
    assert snap() == matched, 'Continue did not resume the same state'
    count['reloads'] += 1


ACTOR = '(run.s?.choice?.side??run.s?.active)'


def menu_test():
    # Enter while the opponent is queued. It must not resolve behind the sheet.
    tap('pause')
    wait("panels.at(-1)?.a==='pause'")
    before = snap()
    page.wait_for_timeout(1080)
    assert before == snap() and ev('!busy'), 'Opponent acted while paused'
    assert ev("Array.from(document.querySelectorAll('.ctGameMenu button'),b=>b.dataset.a)") == ['surrender', 'home']
    loadgame(leave=True)
    assert ev(f'{ACTOR}===1&&!busy')
    assert ev("""!$('[data-a="fast"]') && !!$('.middle .end.wait[role="status"]')""")
    assert ev("!('fast' in data.opt) && !('fast' in JSON.parse(localStorage.getItem(key)).opt)")
    log('Pause, two menu actions, save and exit, reload, fixed opponent timing OK')


def draft():
    screen('lobby')
    tap('arena')
    assert ev("Season.mode()==='underground'")
    wait("view==='jobs'&&data.offered?.length===3")
    options = ev('data.offered')
    assert len(set(options)) == 3
    j = ev("jobs.indexOf(data.offered[0])")
    tap(f'job:{j}')
    wait("view==='draft'&&run.deck.length===0&&run.choices.length===3")
    assert ev("run.mode==='underground'&&run.job===jobs[" + str(j) + "]")
    expected = []
    while len(expected) < 30:
        wait("view==='draft'&&run.choices.length===3")
        choices = ev('run.choices')
        assert len(set(choices)) == 3
        card = ev('E.pick(run.deck,run.choices,0,null,run.job)')
        if args.exercise:
            special = ev("""run.deck.length ? run.choices.find(id=>{
                const c=C(id);
                return c.tradeable||c.forgeable||c.piece||c.type==='location'
            }) : run.choices.find(id=>E.bundle(id,run.job).some(k=>C(k).forgeable))""")
            if special is not None:
                card = special
        assert card in choices
        tap(f'pick:{card}')
        if not expected:
            team = ev(f'E.bundle({card},run.job)')
            assert len(team) >= 4 and team[0] == card, team
            assert not ev('run.deck.length'), 'Team committed before confirmation'
            screen('team')
            tap(f'takeTeam:{card}')
            expected.extend(team)
            count['teamCards'] = len(team)
        else:
            expected.append(card)
        wait(f'run.deck.length==={len(expected)}')
        assert Counter(ev('run.deck')) == Counter(expected)
        count['draftChoices'] += 1
    wait("view==='port'&&run.deck.length===30")
    assert count['draftChoices'] + count['teamCards'] - 1 == 30
    matches_saved()
    screen('port')
    log('Draft and team confirmation OK', ev('run.job'), len(expected), 'cards',
        count['draftChoices'], 'picks, team size', count['teamCards'])


def mulligan():
    tap('start')
    wait("run.s.phase==='mulligan'")
    first = ev('run.s.first')
    assert ev('run.s.p[0].hand.length') == (4 if first else 3)
    loadgame()
    tap('swap:0')
    assert ev("swap.length===1&&document.querySelectorAll('.replace').length===1")
    tap('swap:0')
    assert not ev('swap.length')
    keep = '||c.forgeable||c.tradeable' if args.exercise else ''
    for i in ev('run.s.p[0].hand.flatMap((id,i)=>{const c=C(id);return c.cost<=3' + keep + '?[]:[i]})'):
        tap(f'swap:{i}')
    screen('opening')
    tap('ready')
    wait("['battle','over'].includes(run.s?.phase)")
    log('Mulligan and pre-game resume OK, first side', first)


def suggested_move():
    # All actions are chosen using only the real position. E.ai evaluates a
    # clone. Every selected move still goes through the ordinary game controls.
    if args.exercise:
        actions = ev('E.actions(run.s)')
        for kind in ['launch', 'location', 'forge', 'trade']:
            if count[kind]:
                continue
            found = next((a for a in actions if a['type'] == kind), None)
            if found:
                return found
        special = ev("""E.actions(run.s).find(a=>{
            if(a.type!=='play')return false;
            const c=C(run.s.p[0].hand[a.index]);
            return c.type==='location'||c.piece;
        })""")
        if special:
            return special
    return ev('E.ai(run.s)')


def drag_card(a):
    """Drive the normal drop zones, including two-step battlecries."""
    index = a['index']
    kind = a['type']
    target = a.get('target')
    tap(f'hand:{index}')
    page.wait_for_timeout(230)
    assert ev("!!$('.fanOpen')&&!sel&&!$('.preview')")
    source = f'.handcard[data-a="hand:{index}"]'

    def center(css):
        r = page.locator(css).bounding_box()
        return r['x']+r['width']*.5, r['y']+r['height']*.5

    def drag(dest, targets=False):
        page.mouse.move(*center(source))
        page.mouse.down()
        page.mouse.move(*dest, steps=9)
        if targets:
            highlighted = ev("$$('main button.target[data-uid]').map(b=>+b.dataset.uid)")
            legal = ev(f"E.actions(run.s).filter(a=>a.type==='play'&&a.index==={index}).map(a=>a.target)")
            assert sorted(highlighted) == sorted(set(legal)), (a, legal, highlighted)
            assert ev("!!$('.handFocus')&&!!$('.handAim')")
            count['targeted'] += 1
            count['targetsChecked'] += len(highlighted)
            if count['targeted'] == 1:
                screen('target')
        page.mouse.up()
        page.wait_for_timeout(265)
        count['drags'] += 1

    if kind in ('forge','trade'):
        drag(center('.h0 .pile'))
        return
    count['played_' + ev(f"C(run.s.p[0].hand[{index}]).type")] += 1
    slots = ev(f'E.positions(run.s,{index})')
    if slots and target is None:
        pos = a.get('pos') if a.get('pos') is not None else slots[-1]
        assert pos in slots, (a,slots)
        dest = page.evaluate("""pos=>{
            const r=$('.z0').getBoundingClientRect();
            const stops=[$('.z0').getBoundingClientRect().left,...$$('.z0 .unit').map(el=>{
                const b=el.getBoundingClientRect();return b.left+b.width/2;
            }),r.right];
            return [(stops[pos]+stops[pos+1])/2,r.top+r.height/2]
        }""", pos)
        drag(dest)
        count['positions'] += 1
    if target is not None:
        drag(center(f'.battle [data-uid="{target}"]'), True)
    else:
        if not slots:
            drag(center('.z1'))
        count['untargeted'] += 1


def choose(a):
    global last_move
    last_move = a
    kind = a['type']
    count[kind] += 1
    if kind == 'choose':
        tap('discover:' + str(a['index']))
        return
    if kind == 'end':
        tap('end')
        return
    if kind in ('trade', 'forge', 'play'):
        drag_card(a)
        return
    if kind == 'attack':
        button = 'target:' + str(a['from'])
    elif kind in ('location', 'launch'):
        button = 'target:' + str(a['uid'])
    else:
        assert kind == 'skill', a
        button = 'skill'
    keys = page.evaluate("""a=>E.actions(run.s).filter(b=>a.type===b.type&&
        a.index===b.index&&a.from===b.from&&a.uid===b.uid).map(b=>b.target??null)""", a)
    target = a.get('target')
    assert target in keys, (a, keys)
    tap(button)
    if kind in ('skill','location') and target is None:
        count['untargeted'] += 1
        return
    wait(f"sel?.type==='{kind}'")
    highlighted = ev("Array.from(document.querySelectorAll('main button.target[data-uid]'),b=>+b.dataset.uid)")
    assert sorted(highlighted) == sorted(set(x for x in keys if x is not None)), (a, keys, highlighted)
    assert ev("!!document.querySelector('main [data-a=use]:not([disabled])')") == (None in keys)
    if target is not None:
        count['targeted'] += 1
        count['targetsChecked'] += len(highlighted)
        if count['targeted'] == 1:
            screen('target')
        if kind == 'attack' and ev("run.s.p[1].board.some(u=>u.guard&&!u.stealth&&!u.dormant&&u.hp>0)"):
            assert ev("Array.from(document.querySelectorAll('main button.target')).every(e=>e.classList.contains('guard'))")
            count['taunt'] += 1
        tap(f'target:{target}')
    else:
        count['untargeted'] += 1
        tap('use')


def play_battle():
    paused = restored = False
    last_turn = 0
    for tick in range(650):
        wait("!busy&&(view==='result'||isMatch())", 24000)
        if ev("view==='result'"):
            break
        if ev(f'{ACTOR}===1'):
            if not paused and ev('run.s.active===1&&!run.s.choice'):
                menu_test()
                paused = True
            wait(f"!busy&&(view==='result'||{ACTOR}===0)", 60000)
            continue
        turn = ev('run.s.turn')
        if turn != last_turn:
            last_turn = turn
            log('turn', turn, 'health / board / hand', ev('run.s.p.map(p=>[p.hp,p.board.length,p.hand.length])'))
        if not restored and turn >= 5 and ev('!run.s.choice&&run.s.active===0'):
            tap('remain')
            wait("panels.at(-1)?.a==='remain'")
            tap('dismiss')
            loadgame()
            assert ev("!('fast' in data.opt)")
            restored = True
            log('Remaining deck and hard reload in battle OK')
        a = suggested_move()
        old = snap()
        choose(a)
        wait("!busy&&(view==='result'||!sel)", 24000)
        assert snap() != old, ('No change after', a)
        matches_saved()
        assert not errors, errors
    assert ev("view==='result'&&run.stage==='result'&&run.results.length===1&&data.stats.games===1")
    assert all([paused, restored, count['targeted'], count['untargeted'], count['play'], count['attack']]), count
    assert not errors, errors
    log('Game complete', ev('run.results'), dict(count))
    screen('result')
    tap('log')
    wait("panels.at(-1)?.a==='log'")
    assert ev("!!document.querySelector('.logline.log-over')")
    tap('dismiss')
    tap('next')
    wait("view==='match'&&run.s.phase==='mulligan'&&run.results.length===1&&run.deck.length===30")
    matches_saved()
    assert not errors, errors
    log('PASS: full match, final log and next opponent OK')


def play():
    page.goto(args.html.resolve().as_uri(), wait_until='load')
    wait("view==='home'&&!run")
    log('WebKit 852x393, seed', args.seed, 'draft seed', args.draft_seed,
        'exercise', args.exercise, 'quick', args.quick)
    tap('settings')
    tap('toggle:music')
    tap('toggle:fx')
    assert ev("""!$('[data-a="toggle:fast"]')""")
    if args.quick:
        tap('toggle:motion')
    tap('close')
    assert ev("!data.opt.music&&!data.opt.fx&&!('fast' in data.opt)")
    draft()
    mulligan()
    play_battle()


INIT = r"""(()=>{
    let s=SEED;
    const draftSeed=DRAFT_VALUE;
    Math.random=()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296);
    window.__arenaTestTap={n:0,a:''};
    document.addEventListener('click',event=>{
        const v=window.__arenaTestTap;
        v.n++;v.a=event.target.closest('button')?.dataset.a;
        if(draftSeed!==null&&v.a==='arena')s=draftSeed;
    },true);
    document.addEventListener('DOMContentLoaded',()=>{
        let st=document.createElement('style');
        st.textContent=':root{--side:59px;--btm:21px}';
        document.head.append(st);
    });
    const AC=window.AudioContext;
    if(AC)window.AudioContext=class extends AC {
        constructor(){super();this.off=this.createGain();this.off.gain.value=0;this.off.connect(super.destination);}
        get destination(){return this.off;}
    };
})()"""

with sync_playwright() as p:
    browser = p.webkit.launch(headless=True)
    page = browser.new_page(viewport={'width':852, 'height':393}, is_mobile=True, has_touch=True,
                            device_scale_factor=2, locale='zh-CN')
    # WebKit's offline switch also rejects the initial file:// navigation.
    # Explicitly block remote URLs while permitting the installed local assets.
    for scheme in ('http', 'https'):
        page.route(scheme + '://**/*', lambda route: route.abort())
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda req: errors.append('nonlocal URL ' + req.url[:80])
            if req.url.startswith(('http:', 'https:')) else None)
    draft_seed = 'null' if args.draft_seed is None else str(args.draft_seed)
    page.add_init_script(INIT.replace('SEED', str(args.seed)).replace('DRAFT_VALUE', draft_seed))
    try:
        play()
    except Exception:
        log('Errors', errors)
        log('Last requested', last_action, last_move, 'recent taps', trace[-8:])
        try:
            log('State', ev("""({view,busy,sel,panels,player:run?.s?.active,turn:run?.s?.turn,
                stage:run?.stage,swap,choice:run?.s?.choice?.side,message:$('#message')?.innerText,
                buttons:[...document.querySelectorAll('button')].map(b=>b.dataset.a).slice(-100)})"""))
            screen('failure', True)
        except Exception as err:
            log('Diagnostic capture failed', str(err)[:180])
        raise
    finally:
        browser.close()
