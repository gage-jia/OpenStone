"""Offline touch geometry, frame coalescing and provisional board insertion."""
from pathlib import Path
from playwright.sync_api import sync_playwright

entry=Path(__file__).resolve().parents[2]/'App/index.html'
setup="""n=>{
 clearTimeout(aiTimer);RivalPlanner.stop();
 const id=k=>E.byCode(k).id,deck=Array(30).fill(id('CORE_GVG_085'));
 const s=E.create(deck,deck,{job:'法师',enemyJob:'猎人',first:0,seed:5520});
 E.mulligan(s,[]);s.turn=17;
 const p=s.p[0];
 p.mana=p.maxMana=10;p.turns=8;
 p.board=Array.from({length:n},()=>({id:id('TIME_053'),uid:s.next++,atk:2,hp:4,maxHp:4,side:0,attacks:0,ready:true,fresh:false}));
 p.hand=[id('CORE_GVG_085')];s.events=[];
 run=data.run={mode:'underground',s,stage:'match',job:p.job,deck,choices:[],results:[],opponents:[0],enemyJobs:['猎人'],logs:[]};
 page('match');clearTimeout(aiTimer);
 const r=$('.handcard').getBoundingClientRect();
 return [r.left+r.width/2,r.top+r.height/2]
}"""

def exercise(browser,w,h):
    page=browser.new_page(viewport={'width':w,'height':h},offline=True,has_touch=True,is_mobile=True,device_scale_factor=2)
    page.set_default_timeout(6000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(entry.as_uri())
    ev=page.evaluate
    client=page.context.new_cdp_session(page)
    def touch(action,pt=None):
        points=[dict(id=2,x=pt[0],y=pt[1])] if pt else []
        client.send('Input.dispatchTouchEvent',dict(type='touch'+action,touchPoints=points))
    ev("""()=>{
      const box=Element.prototype.getBoundingClientRect;
      Element.prototype.getBoundingClientRect=function(){
        if(window.monitor&&this.matches('.z0,.z0 .unit,.handGap'))window.reads++;
        return box.call(this)
      };
      document.addEventListener('pointermove',e=>{
        if(drag?.flight&&!window.initial){
          const {pick,rect}=drag;
          window.lifted=rect.h/shell.clientHeight;
          window.initial=Math.hypot(rect.x-pick.x-e.clientX+drag.x,rect.y-pick.y-e.clientY+drag.y)
        }
      });
      window.row=()=>$$('.z0 .unit').map(el=>{const r=el.getBoundingClientRect();return r.x+r.width/2})
    }""")
    for n in (3,6):
        start=ev(setup,n)
        ev('window.initial=null')
        touch('Start',start);touch('Move',[start[0],start[1]-13])
        page.wait_for_function('window.initial!=null')
        first=ev('window.initial')
        assert first is not None and first<=4,(w,first,ev("({rect:drag.rect,pick:drag.pick,dest:drag.dest,offset:[drag.dx,drag.dy],travel:drag.travel,read:drag.readLift,motion:data.opt.motion,errors:window.issues})"))
        y=h*.51
        stops=ev('row()')
        touch('Move',[stops[0]-h*.1,y])
        page.wait_for_function('drag?.pos===0')
        ev('window.reads=0;window.monitor=true')
        for index in [n,1,n-1,0,2]:
            x=(stops[index-1]+stops[index])/2 if index not in (0,n) else stops[0]-h*.1 if not index else stops[-1]+h*.1
            touch('Move',[x,y])
            page.wait_for_function('i=>drag?.pos===i',arg=index)
        reads=ev('window.monitor=false;window.reads')
        assert reads==0,reads
        page.wait_for_timeout(270)
        before=ev('row()')
        touch('End')
        page.wait_for_function('!drag&&!busy')
        after=ev('row()')
        assert ev("C(run.s.p[0].board[2].id).code==='CORE_GVG_085'")
        after.pop(2)
        error=max(abs(x-y) for x,y in zip(before,after))
        assert error<1.5 and not errors,(w,n,before,after,errors)
        print('PASS',w,n,'units, first-frame grab error',round(first,2),'px, row reads',reads,'landing error',round(error,2),'px')
        start=ev(setup,n)
        touch('Start',start);touch('Move',[stops[0]-h*.1,y])
        page.wait_for_function('drag?.pos===0')
        touch('Move',[stops[-1]+h*.1,y])
        page.wait_for_function('n=>drag?.pos===n',arg=n)
        touch('Cancel');page.wait_for_timeout(336)
        assert ev("!drag&&!sel&&!$('.handGap,.handGone,.handFlight')&&run.s.p[0].hand.length===1")
        assert all(abs(x-y)<1 for x,y in zip(ev('row()'),stops)) and not errors
    # Start from the enlarged read card, then carry a smaller face to the field.
    start=ev(setup,0)
    page.touchscreen.tap(*start)
    page.wait_for_selector('.fanOpen')
    page.wait_for_timeout(340)
    start=ev("()=>{let r=$('.handcard').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}")
    touch('Start',start)
    page.wait_for_selector('.handRead')
    page.wait_for_timeout(140)
    ev('window.initial=null')
    touch('Move',[start[0],start[1]-13])
    page.wait_for_function('window.initial!=null')
    assert ev("window.lifted>.55&&drag.readLift&&!$('.handRead')")
    touch('Move',[w*.49,h*.59])
    page.wait_for_function("!!$('.handFlight.handLegal')&&drag.rect.h/shell.clientHeight<.4")
    touch('End')
    page.wait_for_function('!drag&&!busy')
    assert ev('run.s.p[0].board.length===1&&!sel') and not errors
    # A release at a different slot can arrive before the next RAF sample.
    start=ev(setup,3)
    ev("""([x,y])=>{
      const el=$('.handcard');
      const pointer=(type,clientX,clientY)=>el.dispatchEvent(new PointerEvent(type,
        {bubbles:true,clientX,clientY,pointerType:'touch',pointerId:99,isPrimary:true,button:0}));
      pointer('pointerdown',x,y);
      pointer('pointermove',innerWidth*.29,innerHeight*.57);
      pointer('pointermove',innerWidth*.50,innerHeight*.57);
      pointer('pointerup',innerWidth*.71,innerHeight*.57);
    }""",start)
    page.wait_for_function('!drag&&!busy')
    assert ev("run.s.p[0].board.length===4&&C(run.s.p[0].board[3].id).code==='CORE_GVG_085'") and not errors
    print('PASS',w,'expanded hand shrinks into carry, release position beats pending move')
    page.close()

with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True,chromium_sandbox=True)
    for dimensions in [(852,393),(667,375),(1194,553)]:
        exercise(b,*dimensions)
    b.close()
