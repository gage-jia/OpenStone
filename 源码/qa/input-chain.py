"""WebKit touch input across actions. Run python3 源码/qa/input-chain.py [project].
Set BASELINE=1 to report failed checks without stopping on an older build.
"""
from pathlib import Path
import os
import sys

from playwright.sync_api import sync_playwright

root = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parents[2]
failures = []
setup = """kind=>{
 clearTimeout(aiTimer);RivalPlanner.stop();
 Object.assign(data.opt,{music:false,fx:false,motion:true,fast:false});options();
 const id=k=>E.byCode(k).id,deck=Array(30).fill(id('TIME_053'));
 const s=E.create(deck,deck,{job:'法师',enemyJob:'猎人',first:0,seed:5520});
 E.mulligan(s,[]);const [p,q]=s.p;s.turn=17;
 for(const pl of s.p){
   Object.assign(pl,{hand:[],board:[],follow:[],mana:10,maxMana:10,turns:8,hp:30,armor:0,deck:deck.slice(0,18)});
 }
 const unit='CORE_GVG_085',other='CORE_EX1_096',fire='CORE_CS2_029';
 const pair=kind==='draw'?['CS2_023',unit]:kind==='unit'?[unit,other]:[fire,fire];
 p.hand=[...pair,kind==='draw'?other:unit].map(id);
 if(kind==='draw')p.deck.push(id('CS2_029'),id('CS2_028'));
 if(kind==='attack'){
   for(const pl of s.p)for(const hp of [1,6,6]){
     pl.board.push({id:id('TIME_053'),uid:s.next++,atk:3,hp,maxHp:hp,side:pl.side,attacks:0,ready:true,fresh:false});
   }
 }
 run=data.run={mode:'underground',s,stage:'match',job:p.job,deck,choices:[],results:[],opponents:[0],enemyJobs:[q.job],logs:[]};
 s.events=[];page('match');clearTimeout(aiTimer);
}"""
gestures = """()=>{
 const centre=el=>{
   const r=el.getBoundingClientRect();
   return [r.x+r.width*.5,Math.min(innerHeight-9,r.y+r.height*.46)]
 };
 const field=[innerWidth*.61,innerHeight*.48];
 const hand=i=>'.bottomhand .handcard:nth-child('+i+')';
 const hit=pt=>document.elementFromPoint(...pt);
 const send=(el,id,type,pt)=>el.dispatchEvent(new PointerEvent('pointer'+type,{
   pointerType:'touch',pointerId:id,isPrimary:true,bubbles:true,button:0,clientX:pt[0],clientY:pt[1]
 }));
 const clean=()=>!drag&&!$('.handFlight,.handAim,.fanHeld');
 const stroke=(from,to,id,cancel=false)=>{
   const start=centre($(from)),el=hit(start);
   const end=typeof to==='string'?centre($(to)):to;
   send(el,id,'down',start);send(el,id,'move',end);
   const moving=!!(drag?.id===id&&drag.moving&&drag.can);
   const time=performance.now();
   send(el,id,cancel?'cancel':'up',end);
   return {moving,time,clean:clean()}
 };
 const blank=()=>{
   for(const x of [.26,.72,.18,.81])for(const y of [.39,.28,.56]){
     const pt=[innerWidth*x,innerHeight*y],el=hit(pt);
     if(el?.closest('.battle')&&!el.closest('button,.preview,.prompt,.handcard'))return pt
   }
   throw Error('no blank board position')
 };
 window.chain={
   centre,blank,clean,
   first(kind){
     const result=kind==='attack'?stroke('.z0 .unit:first-child','.z1 .unit:first-child',51):
       stroke(hand(1),kind==='unit'?field:'.h1 .hero',51);
     this.start=result.time;
     return result.moving&&busy
   },
   second:kind=>stroke(hand(2),kind==='spell'?'.h1 .hero':field,52),
   cancel:()=>stroke('.bottomhand .handcard:last-child',field,53,true),
   async duringDraw(){
     const {moving,time}=stroke(hand(1),field,54);
     while(run.s.p[0].mana===7&&performance.now()-time<5000)await new Promise(requestAnimationFrame);
     return {moving,ms:Math.round(performance.now()-time),paid:run.s.p[0].mana===5}
   },
   final(){
     const [p,q]=run.s.p,faces=$$('.bottomhand .handcard');
     return {mana:p.mana,hp:q.hp,hand:p.hand.map(i=>C(i).code),board:p.board.map(u=>C(u.id).code),
       clean:clean()&&!sel&&!$('.handGone,.handGap,.handFocus,.handReticle,.incoming'),
       valid:faces.length===p.hand.length&&faces.every((el,i)=>{
         const img=el.querySelector('img.face');
         return +el.dataset.id===p.hand[i]&&el.dataset.a==='hand:'+i&&getComputedStyle(el).visibility==='visible'&&
           img?.complete&&img.naturalWidth>0&&img.getAttribute('src')===fullFaceURL(C(p.hand[i]))
       })&&$('.h0 .manaCount')?.textContent===p.mana+'/'+p.maxMana}
   }
 };
}"""


def check(name, valid, details):
    print('PASS' if valid else 'FAIL', name, details, flush=True)
    if not valid:
        failures.append(name)


with sync_playwright() as pw:
    browser = pw.webkit.launch()
    page = browser.new_page(viewport={'width': 852, 'height': 393}, device_scale_factor=3,
                            is_mobile=True, has_touch=True)
    page.set_default_timeout(8500)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.add_init_script('window.webkit={messageHandlers:{arenaTouch:{postMessage:()=>{}}}}')
    for scheme in ('https', 'http'):
        page.route(scheme + '://**/*', lambda route: route.abort())
    page.goto((root / 'App/index.html').as_uri())
    page.add_style_tag(content=':root{--side:59px;--btm:21px}*{-webkit-user-select:none;-webkit-touch-callout:none;touch-action:manipulation}')
    ev, wait = page.evaluate, page.wait_for_timeout
    ev(gestures)

    def start(kind):
        ev(setup, kind)
        wait(335)

    def finish():
        page.wait_for_function("!busy&&!drag&&!$('.incoming,.mv-card,.mv-back,.handFlight')")
        wait(90)
        return ev('chain.final()')

    # Independent trials avoid carrying the fan animation over to the next tap.
    for kind in ('spell', 'unit', 'attack'):
        for delay in (150, 450, 750):
            start(kind)
            active = ev('k=>chain.first(k)', kind)
            wait(max(0, delay - ev('performance.now()-chain.start')))
            pos = ev("""()=>chain.centre($('.bottomhand .handcard:last-child'))""")
            at = ev("Math.round(performance.now()-chain.start)")
            page.touchscreen.tap(*pos)
            opened = ev("busy&&!!$('.bottomhand.fanOpen')")
            page.touchscreen.tap(*ev('chain.blank()'))
            closed = opened and ev("busy&&!$('.bottomhand.fanOpen')")
            state = finish()
            outcome = (state['hp'] == 24 if kind == 'spell' else
                       len(state['board']) == 1 if kind == 'unit' else
                       ev("run.s.p.every(pl=>pl.board.length===2)"))
            check(f'tap {kind} {delay}', active and opened and closed and outcome and state['valid'] and state['clean'],
                  dict(at=at, opened=opened, closed=closed, outcome=outcome, valid=state['valid'], clean=state['clean']))

    for kind in ('spell', 'unit'):
        start(kind)
        active = ev('k=>chain.first(k)', kind)
        wait(75)
        second = ev('k=>chain.second(k)', kind)
        wait(75)
        third = ev('chain.cancel()')
        state = finish()
        expected = (2, 18, []) if kind == 'spell' else (6, 30, ['CORE_GVG_085', 'CORE_EX1_096'])
        check(f'chain {kind}', active and second['moving'] and second['clean'] and third['moving']
              and state['valid'] and state['clean'] and state['hand'] == ['CORE_GVG_085']
              and (state['mana'], state['hp'], state['board']) == expected,
              dict(released=second['clean'], third=third['moving'], final=state))

    # A draw may reuse settled faces, including duplicates. Changes to the
    # face or a queued gesture must fall back without altering the live fan.
    start('draw')
    reuse = ev("""()=>{
      const fan=$('.bottomhand');
      const test=(change,keep)=>{
        const a=fan.cloneNode(true),b=fan.cloneNode(true);
        const hand=a.querySelector('.hand'),next=b.querySelector('.hand');
        const first=hand.firstElementChild;
        change(hand,next);
        const expected=(keep?b:a).cloneNode(true);
        return keepFan(a,b)===keep&&a.isEqualNode(expected)&&first===hand.firstElementChild
      };
      return {
        append:test((a,b)=>b.append(b.firstElementChild.cloneNode(true),b.firstElementChild.cloneNode(true)),true),
        highlight:test((a,b)=>b.firstElementChild.classList.toggle('can'),true),
        queued:test(a=>a.lastElementChild.classList.add('handGone'),false),
        incoming:test(a=>a.lastElementChild.classList.add('incoming'),false),
        face:test((a,b)=>b.lastElementChild.firstElementChild.setAttribute('title','new'),false)
      }
    }""")
    check('preserve settled cards', all(reuse.values()), reuse)

    # Sample the same animation immediately before and after a late fan
    # expansion. Retarget the remaining flight without snapping to the slot.
    ev("void perform({type:'play',index:0})")
    page.wait_for_function("busy&&Motion.presented(run.s)&&$$('.handcard.incoming').length===2")
    jump = ev("""async()=>{
      const card=$$('.mv-card').find(el=>el.getAnimations().some(a=>a.effect.getTiming().duration>600));
      const flight=card.getAnimations()[0];
      const timing=flight.effect.getTiming(),deadline=performance.now()+5000;
      while(flight.playState!=='finished'&&flight.currentTime<timing.delay+.95*timing.duration){
        if(!card.isConnected||performance.now()>deadline)throw Error('Draw flight interrupted');
        await new Promise(requestAnimationFrame);
      }
      const center=()=>{const r=card.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]};
      if(!card.isConnected)throw Error('Missed draw flight');
      const [x,y]=center();
      HandUI.tap(0);
      const [u,v]=center();
      return {expanded:!!$('.fanOpen'),pixels:Math.hypot(x-u,y-v)}
    }""")
    state = finish()
    check('open hand during landing', jump['expanded'] and jump['pixels'] < 7
          and len(state['hand']) == 4 and state['valid'] and state['clean'], dict(jump=jump, final=state))

    start('draw')
    ev("void perform({type:'play',index:0})")
    page.wait_for_function("busy&&Motion.presented(run.s)&&$$('.handcard.incoming').length===2")
    result = ev('chain.duringDraw()')
    state = finish()
    check('play during double draw', result['moving'] and result['paid'] and result['ms'] <= 350
          and state['mana'] == 5 and state['board'] == ['CORE_GVG_085']
          and state['hand'] == ['CORE_EX1_096', 'CS2_028', 'CS2_029'] and state['clean'] and state['valid'],
          dict(release=result, final=state))
    browser.close()
    assert not errors, errors
    if not os.getenv('BASELINE'):
        assert not failures, failures
