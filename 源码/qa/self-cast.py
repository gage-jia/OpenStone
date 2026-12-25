"""Test the real hero target, visible spell/arrow bounds and cancel paths offline."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(os.getenv('TRIAL_ROOT',Path(__file__).resolve().parents[2])).resolve()
setup="""([size,slot,code])=>{
  clearTimeout(aiTimer);RivalPlanner.stop();
  const id=k=>E.byCode(k).id,deck=Array(30).fill(id('TIME_053'));
  const s=E.create(deck,deck,{job:'牧师',enemyJob:'猎人',first:0,seed:2407});
  E.mulligan(s,[]);
  const p=s.p[0];
  p.hp=16;p.armor=2;p.hand=Array(size).fill(id('TIME_053'));p.hand[slot]=id(code);
  p.mana=p.maxMana=10;s.turn=15;p.turns=8;s.events=[];
  data.opt.motion=true;data.opt.music=data.opt.fx=false;options();
  run=data.run={mode:'underground',s,stage:'match',job:p.job,deck,choices:[],results:[],opponents:[0],enemyJobs:['猎人'],logs:[]};
  page('match');clearTimeout(aiTimer);
  window.mine=p;
  window.checkVisible=()=>{
    const hero=$('.h0 .hero'), bounds=el=>el.getBoundingClientRect();
    const icons=[hero,...hero.querySelectorAll('.life,.armor')].map(bounds);
    const covers=el=>{const r=bounds(el);return icons.some(t=>r.left<t.right&&r.right>t.left&&r.top<t.bottom&&r.bottom>t.top)};
    return {locked:!!$('.handAim.locked')&&hero.classList.contains('handFocus'),
      blockers:$$('.handStock,.handFlight,.handAim .aimHead,.handAim .aimEdge').filter(el=>getComputedStyle(el).visibility!=='hidden'&&covers(el)).map(el=>el.getAttribute('class')),
      read:!!$('.handRead'),visible:getComputedStyle($('.handAim')).visibility};
  };
}"""

def test(browser,w,h):
    p=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=2,is_mobile=True,has_touch=True,offline=True)
    p.set_default_timeout(6400)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto((root/'App/index.html').as_uri())
    ev=p.evaluate
    c=p.context.new_cdp_session(p)
    def touch(kind,pt=None):
        c.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':[{'id':1,'x':pt[0],'y':pt[1]}] if pt else []})
    def xy(css):
        return ev("""sel=>{const el=$(sel),r=el.getBoundingClientRect();
          const x=r.left+r.width*.5,y=Math.min(innerHeight-8,r.top+r.height*.5);
          if(sel.includes('handcard')&&document.elementFromPoint(x,y)?.closest('.handcard')!==el)throw Error('overlap '+sel);
          return [x,y]}""",css)
    def begin(n,k,code,expanded):
        ev(setup,[n,k,code])
        src=f'.handcard:nth-child({k+1})'
        if expanded:
            p.touchscreen.tap(*xy(src));p.wait_for_selector('.fanOpen');p.wait_for_timeout(347)
        return src
    def lift(src,expanded):
        start=xy(src)
        touch('Start',start)
        if expanded:p.wait_for_selector('.handRead');p.wait_for_timeout(130)
        touch('Move',[start[0],h*.53])
        p.wait_for_function('drag?.moving&&!!drag?.home')
    def lock(pt):
        touch('Move',pt)
        p.wait_for_function("!!$('.h0 .hero.handFocus')")
        p.wait_for_timeout(285)
        view=ev('checkVisible()')
        assert view==dict(locked=True,blockers=[],read=False,visible='visible'),(w,view)
    def end(kind='End'):
        touch(kind)
        p.wait_for_function("!busy&&!drag&&!$('.handFlight')")
        assert ev("!sel&&!$('.handAim,.handGone,.handFocus,.handReticle,.castClear,.fanHeld,.handCasting')") and not errors,(w,errors)
    for n,k,code,expanded,expected in [(10,0,'CORE_AT_055',False,21),(10,9,'YOG_508',True,22),(1,0,'CORE_AT_055',True,21)]:
        src=begin(n,k,code,expanded)
        target=xy('.h0 .hero')
        lift(src,expanded);lock(target)
        if os.environ.get('SHOTS'):p.screenshot(path=str(Path(os.environ['SHOTS'])/f'self-{w}-{n}-{k}.png'),scale='css')
        touch('Move',[w*.12,h*.39]);p.wait_for_function("!$('.handFocus,.handAim.locked,.handReticle')")
        lock(target);end('Cancel')
        assert ev('[mine.hp,mine.mana,mine.hand.length,!!$(".fanOpen")]')==[16,10,n,expanded]
        p.wait_for_timeout(330)
        lift(src,expanded);lock(target);end()
        assert ev('[mine.hp,mine.hand.length]')==[expected,n-1],(w,code,ev('[mine.hp,mine.hand.length]'))
        print('PASS',w,code,n,'expanded' if expanded else 'closed','outside, cancel, recast, HP',expected,flush=True)
    # Direct diagonal flick from the edge of a full fan must not change cards.
    src=begin(10,0,'CORE_AT_055',True)
    touch('Start',xy(src));p.wait_for_selector('.handRead')
    lock(xy('.h0 .hero'));end()
    assert ev('[mine.hp,mine.hand.length]')==[21,9]
    print('PASS',w,'diagonal flick across fan',flush=True)
    src=begin(9,4,'CORE_CS2_029',True)
    lift(src,True);lock(xy('.h0 .hero'))
    touch('Move',xy('.h1 .hero'));p.wait_for_selector('.h1 .hero.handFocus');end()
    assert ev('[mine.hp,run.s.p[1].hp]')==[16,24]
    print('PASS',w,'switch to enemy hero',flush=True)
    p.close()
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True,chromium_sandbox=True)
    for w,h in ((852,393),(667,375),(1194,553)):test(b,w,h)
    b.close()
