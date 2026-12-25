"""Run hand-continuity.py [project] to verify pickup, return and re-grip on three viewport sizes."""
import ast
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
root=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parents[2]
# Reuse the board fixture without starting self-cast.py's browser suite.
fixture=ast.parse(Path(__file__).with_name('self-cast.py').read_text())
setup=next(ast.literal_eval(node.value) for node in fixture.body
           if isinstance(node,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='setup' for t in node.targets))
binding="""()=>{
 window.tapOutside=()=>main.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,isPrimary:true,pointerId:111,button:0,pointerType:'touch'}));
 window.grab=k=>{
   const el=$$('.handcard')[k],r=el.getBoundingClientRect();
   const x=r.left+r.width*.5,y=Math.min(innerHeight-9,r.top+r.height*.42);
   if(document.elementFromPoint(x,y)?.closest('.handcard')!==el)throw Error('hit testing the returned card');
   window.send=(type,mx=0,my=0)=>el.dispatchEvent(new PointerEvent('pointer'+type,{bubbles:true,pointerType:'touch',pointerId:55,isPrimary:true,button:0,clientX:x+mx,clientY:y+my}));
   send('down');
   if(drag?.k!==k)throw Error('wrong card');
 };
 window.sample=el=>{const r=el.getBoundingClientRect();return [r.x+r.width*.5,r.y+r.height*.5,r.height]};
 window.shift=(a,b)=>[Math.hypot(a[0]-b[0],a[1]-b[1]),Math.abs(a[2]-b[2])].map(x=>Math.round(x*100)/100);
 window.lift=()=>{
   const a=sample($('.handRead .readCard'));
   send('move',0,-8);
   return shift(a,sample($('.handFlight')))
 };
 window.react=async ([op,delay,twice])=>{
   const back=drag.el,flight=drag.flight;
   send('cancel');
   const action=flight.getAnimations()[0];
   const pos=()=>sample(flight);
   let last=pos(),ready=false,other=0;
   const start=performance.now();
   while(flight.isConnected) {
     if(performance.now()-start>1500)throw Error('stuck return');
     if(!ready&&action.currentTime>=delay){
       ready=true;
       if(op)tapOutside();else HandUI.tap(2);
       other=performance.now();
     }
     if(twice&&other&&performance.now()-other>50){
       other=0;
       if(!op)tapOutside();else HandUI.tap(2);
     }
     last=pos();await new Promise(requestAnimationFrame)
   }
   if(!ready||!!$('.fanOpen')!==(twice?op:!op))throw Error('fan did not toggle');
   return shift(last,sample(back.querySelector('.handStock')));
 };
 window.clearCheck=()=>!drag&&!sel&&!$('.handFlight,.handGone,.handAim,.handGap,.handRead,.fanHeld');
}"""
def test(browser,w,h):
 p=browser.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,device_scale_factor=3)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 for scheme in ('https','http'):p.route(scheme+'://**/*',lambda r:r.abort())
 p.add_init_script('window.webkit={messageHandlers:{arenaTouch:{postMessage(){}}}}')
 p.goto((root/'App/index.html').resolve().as_uri());p.set_default_timeout(4500)
 ev=p.evaluate;wait=p.wait_for_timeout
 ev(binding)
 def start(n,k,op):
   ev(setup,[n,k,'CORE_GVG_085'])
   if op:ev('HandUI.tap(1)')
   wait(350 if op else 65)
   ev('grab',k)
 for n,k,op,delay in ([(1,0,False,140),(10,0,True,140),(10,9,True,140),(10,4,True,22)] if w==852 else [(10,4,True,140)]):
   start(n,k,op);p.wait_for_function("!!$('.handRead')");wait(delay)
   gap=ev("lift()")
   ev("send('cancel')");wait(345)
   print('read',w,n,k,op,delay,gap,flush=True)
   assert max(gap)<2 and ev('clearCheck()'),(gap,errors)
 for op,delay,twice in [(True,80,False),(False,143,False),(True,90,True)]:
   start(7,1,op)
   ev("send('move',-80,-145)");wait(160)
   gap=ev("react",[op,delay,twice]);wait(135)
   print('return',w,op,delay,twice,gap,flush=True)
   assert max(gap)<6 and ev('clearCheck()'),(gap,errors)
   assert ev("()=>{grab(1);send('move',0,-146);return drag.moving&&drag.k===1&&drag.ok}")
   ev("send('cancel')");wait(350)
   assert ev("clearCheck()&&mine.hand.length===7&&mine.mana===10")
 p.emulate_media(reduced_motion='reduce')
 start(7,1,True)
 ev("send('move',0,-146);send('cancel');tapOutside();HandUI.tap(2)")
 assert ev('clearCheck()') and not errors,errors
 p.close()
with sync_playwright() as pw,pw.webkit.launch() as browser:
 for wh in ((852,393),(667,375),(1194,553)):test(browser,*wh)
