"""Exercise primary and reduced entrances in the personal game without changing a save."""
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as playwright, playwright.chromium.launch(channel="chrome") as browser:
    page = browser.new_page(offline=True, viewport=dict(width=852,height=393),
                            is_mobile=True, has_touch=True)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto((root/"App/index.html").as_uri())
    page.wait_for_selector("main.home")
    result = page.evaluate("""()=>{
      const c=document.createElement('canvas');
      c.width=426;c.height=198;
      const g=c.getContext('2d',{willReadFrequently:true});
      let frames=0;
      const ids=Array.from(StageOmen.family.keys());
      for(const code of ids){
        const p=CardStage.get({s:{}},code);
        if(p.score.code!==code)throw Error(code);
        function shot(t,narrow=false){
          g.setTransform(.5,0,0,.5,213,99);g.clearRect(-426,-198,852,396);
          const plan={wide:!narrow,radius:narrow?.18:1};
          StageScore.paint(g,p,p.d*t,p.hit,true,0,1,1,plan,{x:0,y:0});
          if(g.globalAlpha!==1||g.globalCompositeOperation!=='source-over'||g.getTransform().e!==213)
            throw Error('leaked canvas state '+code);
          frames++;
          const a=g.getImageData(0,0,c.width,c.height).data;
          let pixels=0,edge=0;
          for(let i=3;i<a.length;i+=4){
            if(a[i]<30)continue;
            pixels++;
            if(Math.abs(((i>>2)%c.width)-213)>87)edge++
          }
          return {pixels,edge};
        }
        for(const t of [.12,.31,.45,.54,.91]){
          const peak=shot(t),minor=shot(t,true);
          if(t===.45&&(peak.pixels<minor.pixels||!minor.pixels||!peak.edge))
            throw Error('bad aperture '+code);
          if(minor.edge)throw Error('secondary cast leaked into other lanes '+code)
        }
        const ref=shot(.4);
        window.dispatchEvent(new Event('openstonepressure'));
        const after=shot(.4);
        if(Math.abs(ref.pixels-after.pixels)>8||shot(1).pixels)throw Error('unclean replay '+code)
      }
      return {frames,cards:ids.length}
    }""")
    assert result["cards"] >= 16 and not errors, errors
    print("PASS full and secondary entrances, pressure recovery and end frames",result)
