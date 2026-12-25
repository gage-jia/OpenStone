"""Ensure the barroom battle uses a spark on a shield and numbers for damage."""
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True,chromium_sandbox=True)
    pg=b.new_page(viewport={'width':852,'height':393},is_mobile=True,has_touch=True,offline=True)
    errors=[]
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.on('requestfailed',lambda r:errors.append(r.url) if r.failure!='net::ERR_ABORTED' else None)
    url=(Path(__file__).resolve().parents[2]/'App/index.html').as_uri()
    pg.goto(url)
    ev=pg.evaluate
    hits=ev("""()=>{
      const s=BG.start(3445);BG.select(s,s.offers[0]);
      for(const p of s.players){
        const u=BG.unit(s,'BGS_004');
        Object.assign(u,{atk:3,hp:3,shield:!p.i});
        p.board=[u];p.choices=[]
      }
      BG.combat(s);
      localStorage.setItem('openstone.battlegrounds.solo.1',JSON.stringify({game:s,fast:true}));
      return s.replay.frames.filter(f=>f.kind==='hit').flatMap(f=>f.hits.map(h=>h.n));
    }""")
    assert 0 in hits and any(hits),hits
    pg.goto(url+'#tavern')
    pg.reload()
    ev("""()=>{
      window.pulses=[];
      new MutationObserver(lines=>{
        for(const line of lines)for(const el of line.addedNodes){
          if(el.className==='bgImpact' && el.closest('.bgPiece'))pulses.push(el.textContent);
        }
      }).observe(main,{childList:true,subtree:true});
    }""")
    pg.wait_for_function("window.pulses?.length>0&&!document.querySelector('.bgFightLabel')",timeout=7500)
    labels=ev('pulses')
    assert sorted(labels)==sorted('-'+str(n) for n in hits if n),(hits,labels)
    assert not errors,errors
    print('PASS barroom replay, damage only',hits,labels)
    b.close()
