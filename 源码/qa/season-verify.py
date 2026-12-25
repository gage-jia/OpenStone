"""Exercise Arena's run boundaries and old saves in a disposable browser.

Use real controls and the game engine to enter each match. The result callback
supplies the requested outcome so rare streaks and ties are reproducible.
"""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
args = argparse.ArgumentParser(description=__doc__)
args.add_argument('--html', type=Path, default=root / 'App/index.html')
args.add_argument('--browser', choices=('webkit', 'chromium'), default='webkit')
args.add_argument('--shots', type=Path)
cfg = args.parse_args()
if cfg.shots:
    cfg.shots.mkdir(parents=True, exist_ok=True)
errors = []

with sync_playwright() as playwright:
    engine = getattr(playwright, cfg.browser)
    channel = 'chrome' if cfg.browser=='chromium' and not Path(engine.executable_path).exists() else None
    launch = {'channel': channel}
    if cfg.browser == 'chromium':
        launch['chromium_sandbox'] = True
    browser = engine.launch(**launch)
    page = browser.new_page(viewport={'width': 852, 'height': 393}, has_touch=True,
                            is_mobile=True, offline=True, reduced_motion='reduce')
    page.set_default_timeout(5500)
    page.on('pageerror', lambda e: errors.append(str(e)))
    # Rapid picks replace several <img> nodes before Chromium has finished
    # reading the old art. A cancellation is expected only for removed assets.
    def check_request(r):
        if r.resource_type == 'image' and r.failure == 'net::ERR_ABORTED':
            return
        errors.append((r.url, r.failure))
    page.on('requestfailed', check_request)
    page.goto(cfg.html.resolve().as_uri())
    ev = page.evaluate
    def screenshot(name):
        if cfg.shots:
            page.wait_for_timeout(330)
            page.screenshot(path=str(cfg.shots / (name+'.jpg')), quality=93)
    def expect(test):
        assert not errors, errors
        assert ev('() => ('+test+')'), (test, ev("[view,run?.stage,run?.results,main.innerText]"))
    def tap(action):
        button = page.locator('button[data-a="'+action+'"]')
        assert button.count()==1, (action, ev('main.innerText'))
        button.tap(timeout=2000)
        expect("!/(补选|重构|单机竞技场|普通竞技场|选择赛程)/.test(main.innerText)")
    def reload_at(stage):
        page.wait_for_function("Array.from(document.images).every(i=>i.complete)")
        page.reload()
        expect("view==='home'&&Season.mode()==='underground'")
        tap('arena')
        if stage=='jobs':
            expect("view==='arena'")
            tap('arEnter')
        expect(f"view==='{stage}'")
    def draft(resume=False):
        expect("view==='arena'")
        tap('arEnter')
        expect("view==='jobs'&&$('.joblist').children.length===3")
        if resume:
            original=ev('data.offered')
            tap('arBack')
            reload_at('jobs')
            assert ev('data.offered')==original
        tap(ev("$('.job').dataset.a"))
        tap(ev("$('.arConfirm').dataset.a"))
        expect("view==='draft'&&run.mode==='underground'&&!run.deck.length")
        leader=ev('run.choices[0]')
        tap('pick:'+str(leader))
        tap('takeTeam:'+str(leader))
        if resume:
            saved=ev('[run.deck,run.choices]')
            reload_at('draft')
            assert ev('[run.deck,run.choices]')==saved
        ev("while(view==='draft'&&run.deck.length<30)click('pick:'+run.choices[0])")
        expect("view==='port'&&run.deck.length===30&&!!$('.arShowDeck')")
        expect("JSON.stringify(run.deck)===JSON.stringify(JSON.parse(localStorage.getItem(key)).run.deck)")
        return ev('run.deck')
    def play(seq, save=False):
        original = ev('run.deck')
        count = ev('count()')
        wins = ev('win()')
        losses = ev('loss()')
        runs = ev('data.stats.runs')
        for i, outcome in enumerate(seq):
            if i==0:
                expect("view==='port'&&!Season.finished()&&run.deck.length===30")
                tap('start')
            page.wait_for_function("view==='match'&&run.s.phase==='mulligan'")
            expect("!!$('.opening .pickcard')")
            if save and i==0:
                state=ev('run.s')
                reload_at('match')
                assert state==ev('run.s')
            count+=1
            wins+=int(outcome==0)
            losses+=int(outcome==1)
            done=wins==12 or losses==3
            ev(f'finish({outcome})')
            expect(f"view==='result'&&win()==={wins}&&loss()==={losses}&&count()==={count}")
            expect(f"Season.finished()==={str(done).lower()}&&data.stats.runs==={runs+int(done)}")
            assert ev('run.deck')==original
            if save and (done or i==1):
                reload_at('result')
                screenshot('result-'+str(wins)+'-'+str(losses))
                assert ev('run.deck')==original
            expect(f"Number($('.arWins .arDigits').textContent)==={wins}&&$$('.arLoss .lost').length==={losses}")
            expect("!run.reward&&!data.vault")
            expect("!/(奖励|领取|开包)/.test(main.innerText)")
            tap('next')
            assert ev('run.deck')==original
            if done:
                assert i==len(seq)-1
                expect("view==='arena'&&run.closed&&run.archived")
                expect(f"data.history[0].w==={wins}&&data.history[0].l==={losses}&&data.history[0].n==={count}")
            else:
                page.wait_for_function("view==='match'&&run.s.phase==='mulligan'")
                expect("!run.archived")
                if save and i==1:
                    before=ev('[enemy(),run.enemyJobs[count()]]')
                    reload_at('match')
                    assert before==ev('[enemy(),run.enemyJobs[count()]]')
    expect("view==='home'&&Season.mode()==='underground'")
    ev("data.opt.music=data.opt.fx=false;options();save()")
    tap('arena')
    draft(True)
    reload_at('port')
    screenshot('port')
    page.locator('.arShowDeck').tap()
    expect("!!$('.arDrawer')&&$$('.arDeck .arCard').reduce((n,e)=>n+Number(e.dataset.qty),0)===30")
    expect("$('.arDeck').scrollHeight>$('.arDeck').clientHeight")
    ev("$('.arDeck').scrollTop=$('.arDeck').scrollHeight")
    expect("$('.arDeck').scrollTop>0")
    # The current drawer previews on press and closes the face on release.
    row=page.locator('.arDeck .arCard').last
    row.hover()
    page.mouse.down()
    expect("!!$('.arDrawer .arZoom .face')&&!!$('.arViewing')")
    page.mouse.up()
    expect("!$('.arViewing')&&!$('.arZoom .face')&&!$('.panel-inspect')")
    tap('dismiss')
    play([1,1]+[-1]*3+[0]*12,True)
    draft()
    play([0]*12)
    draft()
    play([1,0,1,-1,1])
    expect('data.stats.runs===3&&data.stats.games===34&&data.stats.w===25&&!data.vault')
    print('PASS fixed deck, scroll, 12 wins with 2 defeats and 3 draws, 12–0, third defeat, no rewards or duplicate wins.')
    draft()
    # Every released run shares this storage shape. Preserve the original
    # 30 even if a user had already marked five cards to discard.
    old = ev("run.deck")
    ev("""data.mode='normal';run.mode='underground';run.stage='rebuild';run.results=[1];
      run.rebuild={extra:run.deck.slice(0,5),cut:[5,6,7,8,9],offer:[]};save()""")
    reload_at('port')
    assert old==ev('run.deck')
    expect('!run.rebuild&&!run.rebuilt&&loss()===1')
    ev("data.mode='solo';run.mode='normal';run.results=[1,0,0,0,0];save()")
    reload_at('port')
    expect("run.mode==='underground'&&!data.mode&&win()===4&&loss()===1")
    tap('quit')
    tap('yes:quit')
    expect("view==='home'&&run.closed&&run.retired")
    tap('arena')
    expect("view==='arena'")
    draft()
    ev("""run.stage='rewards';run.archived=true;
      data.vault={cards:{123:3}};run.reward={prize:{time:1},badges:[]};save()""")
    prev=ev("JSON.stringify([data.vault,data.stats])")
    reload_at('jobs')
    assert ev("JSON.stringify([data.vault,data.stats])")==prev
    tap('arBack')
    page.locator('.arPrev').tap()
    tap('settings')
    tap('history')
    expect("!/(奖励|领取|开包)/.test(layer.innerText)&&layer.innerText.includes('累计胜场')")
    print('PASS old sideboards, inactive rewards, score history, retired runs, reload.')
    browser.close()
