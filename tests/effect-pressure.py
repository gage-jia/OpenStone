"""Offline stress for successive image-backed animation layers on a phone viewport.

Count requested atlas decodes and live backing-store dimensions. This does
not claim to measure GPU resident memory on an actual iPhone.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw,pw.chromium.launch(channel='chrome') as b:
    page=b.new_page(offline=True,is_mobile=True,has_touch=True,viewport=dict(width=852,height=393),device_scale_factor=3)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("window.OpenStoneAndroid={postMessage(){}}")
    page.goto((root/'App/index.html').as_uri())
    page.wait_for_selector('main.home')
    dev=page.context.new_cdp_session(page)
    page.evaluate("""()=>{
      data.opt.music=data.opt.fx=false;data.opt.motion=true;options();
      const images=new Set(),mats=new Set(),pending=new Set(),decodes=[];
      const decode=Image.prototype.decode;
      const create=document.createElement.bind(document);
      document.createElement=(el,...rest)=>{
        const node=create(el,...rest);
        if(el==='canvas')mats.add(new WeakRef(node));
        return node
      };
      Image.prototype.decode=function(){
        const p=decode.call(this);
        if(this.src.includes('/Effects/')){
          images.add(new WeakRef(this));decodes.push(this.src.split('/').at(-1));
          pending.add(p);p.then(()=>pending.delete(p),()=>pending.delete(p))
        }
        return p
      };
      const g=create('canvas').getContext('2d');
      const cards=['BE_784','BE_009','TTN_862','TTN_075','TTN_903','BE_017','END_037'].map(c=>E.byCode(c));
      const pos={x:150,y:75};
      window.burst=async count=>{
        const chosen=cards.slice(0,count);
        const events=chosen.map(c=>({type:'summon',id:c.id}));
        ExpMotion.prepare({events,hidden:true});
        await Promise.allSettled([...pending]);
        for(let i=0;i<4;i++){
          for(const c of chosen)ExpMotion.paint(g,ExpMotion.lookup(c.id),pos,393,.27+i*.11);
          await Promise.allSettled([...pending]);
        }
      };
      window.stat=()=>{
        const live=refs=>[...refs].map(ref=>ref.deref()).filter(Boolean);
        const pixels=live(mats).map(c=>c.width*c.height);
        return {decodes:decodes.length,blocked:decodes.filter(key=>key==='END_037.webp').length,
          maxCanvas:Math.max(0,...pixels),canvasPixels:pixels.reduce((a,b)=>a+b,0),
          atlasPixels:live(images).reduce((a,i)=>a+i.naturalWidth*i.naturalHeight,0)}
      }
    }""")
    stats=[]
    for target in [5,7,7,None]:
        if target:
            page.evaluate('burst('+str(target)+')')
        else:
            page.evaluate("window.dispatchEvent(new Event('openstonepressure'))")
        dev.send('HeapProfiler.collectGarbage')
        state=page.evaluate('stat()')
        stats.append(state)
        print(target,json.dumps(state),flush=True)
    assert not errors,errors
    assert all(s['maxCanvas']<=320*272 and s['atlasPixels']<=3*1024**2 for s in stats)
    assert not stats[-1]['blocked'] and not stats[-1]['atlasPixels']
    assert stats[-1]['decodes']<=8
