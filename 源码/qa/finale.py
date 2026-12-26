"""Offline Chrome touch check. Uses actual lethal plays/concessions and result persistence."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
screens=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else None
if screens:screens.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(headless=True,channel='chrome',chromium_sandbox=True)
    pg=b.new_page(viewport={'width':852,'height':393},is_mobile=True,has_touch=True,device_scale_factor=2,offline=True)
    errors=[]
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.on('requestfailed',lambda r:errors.append(r.url) if r.failure!='net::ERR_ABORTED' else None)
    pg.set_default_timeout(10500)
    pg.goto((Path(__file__).resolve().parents[2]/'App/index.html').as_uri())
    def shot(name):
        if screens:pg.screenshot(path=screens/(name+'.jpg'),quality=95)
    ev=pg.evaluate
    ev("""()=>{
      data.opt.motion=true;data.opt.fast=false;data.opt.music=false;options();
      const id=code=>E.byCode(code).id,deck=Array(30).fill(id('TIME_053'));
      window.fresh=(side=0)=>{
        const s=E.create(deck,deck,{job:side?'法师':'死亡骑士',enemyJob:'猎人',first:side,seed:78021});
        E.mulligan(s,[]);s.turn=12;
        run=data.run={mode:'underground',stage:'match',job:s.p[0].job,deck:deck.slice(),s,choices:[],logs:[],results:[],opponents:[0],enemyJobs:['猎人']};
        for(const p of s.p){
          p.maxMana=p.mana=9;p.hand=[id('CS2_029'),id('EDR_000'),id('EDR_852'),id('TIME_000')];
          for(const k of ['TIME_045','EDR_001','EX1_572']){
            const c=E.byCode(k);
            p.board.push({id:c.id,uid:s.next++,side:p.side,atk:c.atk,hp:c.hp,maxHp:c.hp,ready:side===p.side,attacks:0,fresh:false,reborn:k==='TIME_045'})
          }
        }
        page('match');clearTimeout(aiTimer)
      };
      window.lethal=side=>{fresh(side);run.s.p[1-side].hp=3;drawBattle();clearTimeout(aiTimer);
        window.testAction=perform({type:'attack',from:run.s.p[side].board[1].uid,target:1-side})};
      window.background=on=>{
        if(on)Object.defineProperty(document,'hidden',{configurable:true,value:true});
        else delete document.hidden;
        document.dispatchEvent(new Event('visibilitychange'));
      };
    }""")
    def expect(winner,games):
        pg.wait_for_function("view==='result'&&!busy")
        actual=ev("""()=>{let d=JSON.parse(localStorage.getItem(key));return [d.stats.games,d.run.results,d.run.stage,!!d.run.s,$$('.endAction,.endFront,.heroShard,.endGesture,.endCrest').length,main.getAnimations().length]}""")
        assert actual[:5]==[games,[winner],'result',False,0],(actual,errors)
        assert not ev("main.inert")
        assert not errors,errors
        print('PASS result',actual)
    def pending(winner,games):
        pg.wait_for_selector('.endCrest')
        assert ev("""()=>{let d=JSON.parse(localStorage.getItem(key));return [
            view,busy,main.inert,run.s.phase,run.s.winner,d.run.stage,d.stats.games,d.run.results.length,
            $('.endGesture').getAttribute('aria-label'),document.elementFromPoint(425,170)===$('.endGesture')
        ]}""")==['match',True,True,'over',winner,'match',games,0,['胜利','败北'][winner]+'，点击继续',True],errors
    for side in [1,0]:
        ev('lethal('+str(side)+')')
        pg.wait_for_selector('.blastCrater')
        pg.wait_for_timeout(285);shot('blast'+str(side))
        if side==1:
            pg.wait_for_timeout(560);shot('pieces')
            pg.mouse.move(322,180)
            pg.mouse.down()
        pg.wait_for_selector('.endCrest')
        if side==1:
            pg.mouse.up()  # The press started before the crest, so it cannot dismiss it.
        pg.wait_for_timeout(1020);shot('crest'+str(side))
        assert ev("""()=>{let e=$('.endCrest');return [e.getAttribute('aria-label'),e.innerText,$$('.endAction .heroShard').length]}""")==[['胜利','败北'][side],'',0]
        pg.wait_for_timeout(1850)
        pending(side,1-side)
        if side:
            pg.touchscreen.tap(695,310)
            pg.touchscreen.tap(695,310)
        else:
            pg.mouse.click(420,96)
        expect(side,2-side)
    ev("fresh();window.conceded=ArenaFinale.concede(1);void 0")
    pg.wait_for_selector('.endQuote');pg.wait_for_timeout(302);shot('quote')
    pg.wait_for_selector('.blastCrater')
    pg.wait_for_timeout(522);pg.touchscreen.tap(440,188)
    pg.wait_for_selector('.winCrest');pg.wait_for_timeout(640)
    pg.touchscreen.tap(422,179);expect(0,3)
    ev('fresh(1)');pg.wait_for_timeout(345)
    pg.locator('[data-a=pause]').tap()
    pg.locator('[data-a=surrender]').tap()
    assert not pg.locator('[data-a="yes:surrender"]').count()
    pg.wait_for_selector('.endQuote')
    pg.wait_for_selector('.blastCrater')
    pg.wait_for_timeout(445);pg.touchscreen.tap(390,173)
    pg.wait_for_selector('.lossCrest')
    pg.keyboard.press('Enter')
    expect(1,4)
    ev('background(true);lethal(1)')
    pg.wait_for_timeout(360)
    ev('background(false)')
    pending(1,4)
    pg.touchscreen.tap(423,91)
    expect(1,5)
    pg.emulate_media(reduced_motion='reduce')
    ev("lethal(0)")
    pg.wait_for_selector('.winCrest')
    assert not ev("!!$('.heroShard,.blastCrater')")
    pg.wait_for_timeout(1850)
    pending(0,5)
    pg.mouse.move(390,173)
    pg.mouse.down()
    ev('background(true);background(false)')
    pg.mouse.up()
    pg.wait_for_timeout(420)
    pending(0,5)
    pg.reload()
    ev('Season.resume()')
    pending(0,5)
    pg.keyboard.press('Space')
    expect(0,6)
    pg.reload()
    ev('Season.resume()')
    assert ev("view==='result'&&data.stats.games===6&&run.results.length===1")
    print('PASS hold, touch, mouse, keyboard, visibility, reload, reduced motion, skip, both winners, both concessions',errors)
    b.close()
