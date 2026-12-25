"""Exercise shop, board, persistence and results with file-only mobile WebKit."""
from pathlib import Path
import re
from playwright.sync_api import sync_playwright
url=(Path(__file__).resolve().parents[2]/'App/index.html').as_uri()
def run(b,w,h):
    errors=[]
    p=b.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
    p.on('pageerror',lambda e:errors.append(str(e)[:300]))
    p.route(re.compile(r'^(?!file:|data:|blob:)'),lambda r:(errors.append(r.request.url[:130]),r.abort()))
    p.set_default_timeout(5500)
    ev=p.evaluate
    wait=p.wait_for_timeout
    def tap(css): p.locator(css).first.tap()
    def hit(k):tap('button[data-bg="'+k+'"]')
    def state():return ev("JSON.parse(localStorage.getItem('openstone.battlegrounds.solo.1')).game")
    def me():return state()['players'][0]
    def pos(css):
        r=p.locator(css).first.bounding_box()
        return (r['x']+r['width']/2,r['y']+r['height']/2)
    def drag(css,to):
        start=pos(css);end=pos(to) if isinstance(to,str) else to
        p.mouse.move(*start);p.mouse.down();p.mouse.move(*end,steps=12);p.mouse.up();wait(545)
    def freeze():
        ev("data.opt.clock=false;data.opt.music=false;options();save()")
    def install(js):
        ev("""()=>{let s=BG.start(3445);BG.select(s,s.offers[0]);let p=s.players[0];"""+js+""";localStorage.setItem('openstone.battlegrounds.solo.1',JSON.stringify({game:s}))}""")
        p.reload();freeze();tap('[data-a=tavern]')
    p.goto(url);freeze()
    tap('[data-a=arena]');assert ev('view')=='arena';tap('[data-a=home]')
    original=ev('JSON.stringify(data.offered)')
    tap('[data-a=tavern]');hit('new')
    p.wait_for_selector('.bgRoll');prev=state()['offers'][:2];hit('roll:1');wait(570)
    assert prev[0]==state()['offers'][0] and prev[1]!=state()['offers'][1]
    hit('settings');hit('home');assert ev('view')=='home'
    install("p.board=[];p.hand=[];p.choices=[];p.gold=7;p.shop=['BG25_001','BGS_119','BG28_897','BG25_001'].map(x=>BG.unit(s,x));")
    drag('.bgAbove .bgPiece','.bgYourHero')
    assert len(me()['hand'])==1 and not me()['board'] and me()['gold']==4,me()['gold']
    drag('.bgHand .bgPiece','.bgBelow')
    assert len(me()['board'])==1
    tap('.bgAbove .bgPiece');tap('.bgActions button');wait(430)
    drag('.bgHand .bgPiece','.bgBelow')
    assert len(me()['board'])==2
    first=me()['board'][0]['id']
    drag('.bgBelow .bgPiece',(w*.65,h*.615))
    assert me()['board'][1]['id']==first
    tap('.bgAbove .bgSpell');tap('.bgActions button');wait(400)
    before=me()['board'][0]['atk']
    drag('.bgHand .bgPiece','.bgBelow .bgPiece')
    assert me()['board'][0]['atk']==before+2
    drag('.bgBelow .bgPiece','.bgDealer')
    assert len(me()['board'])==1 and me()['gold']==1
    hit('freeze');assert me()['frozen']
    hit('book');assert p.locator('select').first.input_value()=='随从'
    p.locator('input').fill('爆裂飓风');assert p.locator('.bgEntry').count()==1
    p.mouse.move(*pos('.bgEntry'));p.mouse.down();p.wait_for_selector('.bgPeek');p.mouse.up();wait(560);assert not p.locator('.bgPeek').count();hit('close')
    hit('end');assert state()['phase']=='combat'
    hit('skip');assert state()['turn']==2 and me()['shop'][0]['id']=='BG25_001'
    wait(450);hit('upgrade');assert me()['tier']==2
    hit('settings');hit('home');before=state()
    p.reload();tap('[data-a=tavern]');assert state()==before
    hit('settings');hit('home')
    install('while(s.turn<6){BGBots.finish(s,true,true);BG.advance(s)}')
    assert len(me()['warp']['items'])==5
    fee=me()['gold']
    tap('.bgOption');assert me()['gold']==fee
    if me()['warp']:hit('leave')
    hit('settings');hit('home')
    install('p.hp=1;p.armor=0;p.board=[];p.choices=[];s.players[p.nextEnemy].board=[BG.unit(s,"BGS_004")]')
    hit('end');hit('skip');assert state()['phase']=='result'
    hit('done');hit('history');assert p.locator('.bgHistory>div').count()==1
    hit('close');hit('home');assert ev('JSON.stringify(data.offered)')==original
    assert not errors,errors
    print(w,h,'OK solo drag/tap, spells, movement, sell, freeze, upgrade, catalogue, save, warp, defeat, history, arena',flush=True)
    p.close()
with sync_playwright() as pw:
    b=pw.webkit.launch()
    for wh in [(852,393),(667,375),(932,430)]:run(b,*wh)
    b.close()
