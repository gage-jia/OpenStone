"""Check arena counter values, hit boxes and gate transitions in packaged WebKit."""
from pathlib import Path
from playwright.sync_api import sync_playwright

here = Path(__file__).resolve().parent
app = here.parents[1]/'App/index.html'
with sync_playwright() as pw:
    browser = pw.webkit.launch()
    for width, height in [(667,375), (852,393), (956,440)]:
        page = browser.new_page(viewport=dict(width=width,height=height),is_mobile=True,has_touch=True)
        errors = []
        page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.on('requestfailed',lambda req:errors.append(req.url))
        page.goto(app.as_uri())
        if width>700:
            page.add_style_tag(content=':root{--side:59px;--btm:21px}')
        ev = page.evaluate
        ev((here/'layout-fixture.js').read_text())
        n = ev("""()=>{
          const sites=E.library.filter(c=>c.type==='location');
          for(const c of sites){
            const unit=document.createElement('div');
            unit.innerHTML=Pieces.body(c,c);
            if(+unit.querySelector('.wearGem').textContent!==c.durability)throw Error(c.name);
          }
          return sites.length
        }""")
        assert n==24,n
        for size in [4,7]:
            ev('stage('+str(size==7).lower()+')')
            page.wait_for_timeout(220)
            assert page.locator('.unit.piece').count()==2*size
            assert page.locator('.z1 .place .portcullis').count()==1
            assert page.locator('.z0 .place .portcullis').count()==0
            assert page.locator('.z1 .unit.guard .buckler').count()==1
            assert page.locator('.z0 .piece.shield').count()>=1
            assert ev("""()=>run.s.p.every(pl=>{
              let last=-1;
              return pl.board.every(u=>{
                const el=getUnit(u.uid), r=el.getBoundingClientRect();
                if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))return false;
                const left=r.x; if(left<last)return false;last=r.right;
                const health=el.querySelector('.ruby,.wearGem');
                return health&&Number(health.textContent)===u.hp&&(u.location?!el.querySelector('.edge'):
                  +el.querySelector('.edge').textContent===u.atk);
              })
            })""")
        ev("""()=>{
          const u=run.s.p[0].board[1];
          data.opt.motion=true;options();
          window.changeGate=cooldown=>{
            const prev=getUnit(u.uid);
            u.cooldown=cooldown;
            drawBattle();
            const next=getUnit(u.uid);
            Pieces.settle(next,prev,1);
          };
          changeGate(1);
        }""")
        assert page.locator('.z0 .portcullis b').inner_text()=='1'
        page.wait_for_timeout(430)
        ev('changeGate(0)')
        page.wait_for_selector('.z0 .portcullis',state='detached',timeout=1800)
        assert not errors,errors
        print('PASS',width,height,'4 and 7 per side, 24 location cards, live counters and cooldown, hit targets')
        page.close()
    browser.close()
