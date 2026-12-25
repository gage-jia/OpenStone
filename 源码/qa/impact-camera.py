"""Measure the live, compositor-driven board impulse on the practice entry."""
from pathlib import Path
from playwright.sync_api import sync_playwright

url=(Path(__file__).resolve().parents[2]/'战斗节奏试玩.html').as_uri()
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True,chromium_sandbox=True)
    p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=2,is_mobile=True,has_touch=True,offline=True)
    issues=[]
    p.on('pageerror',lambda e:issues.append(str(e)))
    p.goto(url,wait_until='commit')
    p.wait_for_selector('.cadenceTray[aria-busy=false]')
    ev=p.evaluate
    ev("""()=>{
      const sample=()=>{
        const a=shell.getAnimations().find(a=>a.id==='board-impact');
        const d=new DOMMatrix(getComputedStyle(shell).transform);
        const pos=el=>{const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]};
        const xy=pos($('.stageBoard')),uv=pos(fx),center=pos(main);
        return {dist:Math.hypot(d.e,d.f),diff:Math.max(Math.hypot(xy[0]-uv[0],xy[1]-uv[1]),Math.hypot(center[0]-uv[0],center[1]-uv[1])),ms:a?.effect.getTiming().duration||0};
      };
      window.hits=[];
      new MutationObserver(records=>{
        for(const rec of records)for(const el of rec.addedNodes)if(el.matches?.('.contactFlash')){
          const a=sample();
          const hit={power:+el.dataset.power,ms:a.ms,peak:0,alignment:0};
          hits.push(hit);
          const tick=()=>{
            const f=sample();
            hit.peak=Math.max(hit.peak,f.dist);
            hit.alignment=Math.max(hit.alignment,f.diff);
            if(f.ms)requestAnimationFrame(tick)
          };
          tick()
        }
      }).observe(fx,{childList:true});
    }""")
    def play():
        p.locator('.cadenceTray [value=force]').tap()
        p.wait_for_function("!busy&&!main.inert&&$('.cadenceTray').getAttribute('aria-busy')==='false'")
        assert ev('!shell.getAnimations().some(a=>a.id==="board-impact")&&getComputedStyle(shell).transform==="none"')
        assert ev("run.s.p[1].hp===8&&!localStorage.length") and not issues,issues
    play()
    rows=ev('hits')
    assert [r['power'] for r in rows]==[1,4,6,9,12] and all(r['alignment']<.5 for r in rows),rows
    assert all(r['ms']==0 and r['peak']==0 for r in rows[:2]),rows
    for k in ['ms','peak']:
        assert 0<rows[2][k]<rows[3][k]<rows[4][k],rows
    for r in rows:
        print('PASS',r['power'],'attack, duration',round(r['ms']),'ms, sampled peak',round(r['peak'],2),'CSS px, layer offset',round(r['alignment'],2))
    p.emulate_media(reduced_motion='reduce')
    ev('hits.length=0')
    play()
    assert not ev('hits.some(h=>h.ms||h.peak)')
    print('PASS reduced motion, final HP, zero residual transform and zero saves')
    b.close()
