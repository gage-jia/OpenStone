from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
root=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parents[2]
setup=(root/'源码/qa/drag-motion.py').read_text().split('"""')[3]
with sync_playwright() as w:
 for target in ['webkit','chrome']:
  browser=w.webkit.launch() if target=='webkit' else w.chromium.launch(channel='chrome')
  p=browser.new_page(viewport={'width':852,'height':393},device_scale_factor=3,is_mobile=True,has_touch=True)
  p.set_default_timeout(4800)
  p.add_init_script('window.webkit={messageHandlers:{arenaTouch:{postMessage:n=>0}}}')
  for s in ('https','http'):p.route(s+'://**/*',lambda r:r.abort())
  problems=[]; p.on('pageerror',lambda e:problems.append(str(e)))
  p.goto((root/'App/index.html').as_uri());ev=p.evaluate;wait=p.wait_for_timeout
  ev("""()=>{
   const grab=HandUI.origin;
   HandUI.origin=()=>{const r=grab();window.fly=r?.yaw;return r};
   const anim=Element.prototype.animate;
   Element.prototype.animate=function(f,o){
    if(!window.pose0&&this.matches('.mv-card.carriedCard'))window.pose0=f[0].transform;
    return anim.call(this,f,o)
   }
   data.opt.music=data.opt.fx=false;options()
  }""")
  for state in ['cancel','release','reduced']:
   p.emulate_media(reduced_motion='reduce' if state=='reduced' else 'no-preference')
   ev(setup,0);wait(100)
   ev("""()=>{
    const el=$('.handcard'),r=el.getBoundingClientRect();
    window.finger=(type,x,y)=>(type==='down'?el:main).dispatchEvent(new PointerEvent('pointer'+type,
    {bubbles:true,clientX:x,clientY:y,pointerType:'touch',pointerId:43,isPrimary:true,button:0}));
    finger('down',r.left+r.width*.5,Math.min(r.top+r.height*.5,innerHeight-10))
   }""")
   trace=[]
   for x in [501,459,422,377,344,328,363,395,431,453,486,509]:
    yaw,err=ev("""x=>{finger('move',x,218);return [drag.rect.yaw,drag.rect.x+drag.shell.left-x]}""",x)
    trace.append(yaw);assert abs(err)<.02 or state=='reduced',err
    wait(14)
   print(target,state,round(min(trace),1),round(max(trace),1))
   if state!='reduced':assert -20<=min(trace)<-4 and 4<max(trace)<=20,trace
   else:assert not any(trace),trace
   if state!='release':
    wait(455);assert ev('drag.rect.yaw===0&&drag.rect.angle===0&&!drag.frame'),ev('[drag.frame,drag.rect]')
    ev("finger('cancel',509,218)");wait(390)
   else:
    ev("finger('up',509,218)");p.wait_for_function('!!window.pose0')
    assert ev("Math.abs(fly)>2&&pose0.includes('rotateY('+fly+'deg)')"),ev('[fly,pose0]')
    print(target,'handoff',ev('fly'))
    p.wait_for_function('!busy&&!drag')
   assert ev("!$('.handFlight,.handGone,.handGap')") and not problems,problems
  browser.close()
