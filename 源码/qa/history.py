"""Run desktop WebKit against assembled offline bundle. Opening hands and order are fixtures."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
html=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[2]/'App/index.html'
with sync_playwright() as pw:
    browser=pw.webkit.launch()
    pg=browser.new_page(viewport={'width':852,'height':393},has_touch=True,is_mobile=True)
    errors=[]
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.on('requestfailed',lambda r:errors.append(r.url))
    pg.goto(html.as_uri())
    go=pg.evaluate
    wait=pg.wait_for_timeout
    def snap(name):
        if len(sys.argv)>2:pg.screenshot(path=str(Path(sys.argv[2])/(name+'.jpg')),quality=93)
    def verify(code):
        assert go(code) and not errors,(code,errors,go("run.logs.slice(-8)"))
    def point(css):
        r=pg.locator(css).first.bounding_box()
        return r['x']+r['width']/2,r['y']+r['height']/2
    go('''()=>{
      data.opt.music=false;data.opt.fx=false;options();
      const id=code=>E.byCode(code).id;
      window.historyFixture=()=>{
       const deck=Array(30).fill(id('CS2_029')),s=E.create(deck,deck,{job:'法师',enemyJob:'牧师',first:0,seed:123});
       E.mulligan(s,[]);
       data.run=run={mode:'underground',job:'法师',deck,choices:[],stage:'match',logs:[],results:[],s};
       page('match');
      };
      window.playCard=(code,side=0)=>{
       let s=run.s,p=s.p[side];p.maxMana=p.mana=10;p.hand=[id(code)];s.active=side;
       const a=E.actions(s).find(x=>x.type==='play');if(!E.act(s,a))throw Error('illegal play '+code);
       remember(s);s.active=0;
      };
      historyFixture();
      playCard('TLC_603');playCard('TIME_053');playCard('TLC_603',1);drawBattle()
    }''')
    verify("run.logs.filter(x=>x.type==='play').length===3&&run.logs[0].products[0]===E.byCode('CS2_029').id")
    verify("run.logs.filter(x=>x.type==='play').slice(1).every(x=>!x.products)")
    a,b,c=(point('.recent:nth-child('+str(i)+')') for i in [3,2,1])
    pg.touchscreen.tap(*a);wait(300)
    verify("!panels.length&&!$('.recordPeek')")
    pg.mouse.move(*a);pg.mouse.down();wait(425)
    snap('record')
    verify("!panels.length&&$$('.recordFace').length===2&&!!$('.recordArrow')")
    pg.mouse.move(*b);wait(430)
    snap('no-result')
    verify("$$('.recordFace').length===1&&!$('.recordArrow')")
    pg.mouse.move(*c);wait(430)
    verify("$$('.recordFace').length===1&&!$('.recordArrow')")
    pg.mouse.move(c[0]+60,c[1])
    verify("!$('.recordPeek')")
    pg.mouse.up()
    pg.mouse.move(*a);pg.mouse.down();wait(370);pg.mouse.up()
    verify("!$('.recordPeek')&&!panels.length")
    go("historyFixture();playCard('BAR_030');run=JSON.parse(JSON.stringify(run));E.act(run.s,{type:'choose',index:0});remember(run.s);drawBattle()")
    verify("run.logs[0].products[0]===run.s.p[0].hand[0]&&!run.s.choice")
    go("historyFixture();playCard('VAC_946');drawBattle()")
    verify("run.logs[0].products?.length===1")
    pg.mouse.move(*a);pg.mouse.down();wait(420);snap('token');pg.mouse.up()
    go("historyFixture();playCard('CS2_023');drawBattle()")
    verify("run.logs[0].products?.length===2")
    go("historyFixture();playCard('EX1_610');drawBattle()")
    verify("!run.logs[0].products&&$$('.track .recent').length===1")
    go("historyFixture();playCard('EX1_610',1);drawBattle()")
    verify("$$('.track .recent').length===1&&!!$('.veilHistory.hunter')&&!run.logs.some(x=>x.id)")
    pg.mouse.move(*c);pg.mouse.down();wait(120)
    verify("!!$('.recordPeek .veiledCard.hunter')&&!$('.recordPeek [data-card]')&&!$('.recordPeek img')&&!$('.recordPeek').outerHTML.includes('爆炸陷阱')")
    pg.mouse.up()
    verify("!$('.recordPeek')")
    print('PASS instant preview, release, slide, no product, opposing privacy, discover after resume, summon, draw, secret')
    browser.close()
