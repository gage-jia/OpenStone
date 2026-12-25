"""Arena touch regression. Run using local Chrome and Playwright, fully offline."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

def exercise(browser, width, height):
    p=browser.new_page(viewport={'width':width,'height':height},has_touch=True,is_mobile=True,offline=True,device_scale_factor=2)
    p.set_default_timeout(7000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('requestfailed',lambda r: errors.append(r.url) if r.failure!='net::ERR_ABORTED' else None)
    p.goto((Path(__file__).resolve().parents[2]/'App/index.html').as_uri())
    ev=p.evaluate
    ev("""()=>{
      data.opt.fx=data.opt.music=data.opt.motion=false;options();
      const deck=Array(30).fill(E.byCode('TIME_053').id);
      const id=k=>E.byCode(k).id;
      window.prep=(hand=[],mine=[],foes=[])=>{
        const s=E.create(deck,deck,{seed:701,job:'法师',enemyJob:'牧师',first:0});
        run={logs:[],stage:'match',job:'法师',results:[],deck,s};
        E.mulligan(s,[]);
        for(const [i,b] of [mine,foes].entries()){
          s.active=i;
          const pl=s.p[i];
          for(const k of b){
            pl.hand=[id(k)];pl.mana=10;
            if(!E.act(s,{type:'play',index:0,target:null}))throw Error('invalid setup '+k);
            const u=pl.board.at(-1);u.ready=true;u.fresh=false;u.cooldown=0;
            if(!u.location){u.atk=2;u.hp=u.maxHp=10}
          }
          pl.hand=[];pl.mana=pl.maxMana=10;
        }
        s.active=0;s.events=[];s.p[0].hand=hand.map(id);
        window.mine=s.p[0];window.foe=s.p[1];page('match');
      };
    }""")
    session=p.context.new_cdp_session(p)
    def finger(kind,xy=None):
        session.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[] if not xy else [dict(x=xy[0],y=xy[1],id=1)]})
    def center(css):
        r=p.locator(css).first.bounding_box()
        return (r['x']+r['width']/2,min(height-7,r['y']+r['height']/2))
    def check(js):
        assert not errors and ev('!!('+js+')'),(js,errors,ev("[sel,drag?.type,busy,mine.hand.length,mine.board.length,mine.mana,run.s.events.map(x=>x.type)]"))
    def aim(src,to):
        finger('touchStart',center(src))
        finger('touchMove',center(to))
        p.wait_for_function("drag?.moving&&!!$('.handAim.locked')")
        check("!!$('.handReticle')&&!$('.handStage,.castCue')")
    def finish(kind='touchEnd'):
        finger(kind)
        p.wait_for_function("!drag&&!busy")
        check("!$('.handGap,.handStage,.handReticle,.handInsert,.handAim,.handFocus')")
    first='.handcard:first-child'
    unit='.z0 .unit:first-child'
    enemy='.z1 .unit:last-child'
    # No-target locations activate on tap, once. Reading must not activate.
    ev("prep([],['SC_019'])")
    finger('touchStart',center(unit));p.wait_for_function("!!$('.handRead')");finish()
    check('foe.hp===30&&mine.board[0].hp===3')
    p.touchscreen.tap(*center(unit))
    check("foe.hp===29&&mine.board[0].hp===2&&mine.board[0].cooldown&&!sel&&!$('.castCue')")
    p.touchscreen.tap(*center(unit))
    check("foe.hp===29&&!sel")
    # A targeted location still needs a legal choice. No separate confirmation.
    ev("prep([],['MIS_919'],['TIME_053'])")
    p.touchscreen.tap(*center(unit))
    check("sel.type==='location'&&!$('[data-a=use]')&&!!$('.z1 .target')")
    p.touchscreen.tap(*center(enemy))
    check('!sel&&mine.hand.length===1&&mine.board[0].cooldown')
    ev("prep([],['MIS_919'],['TIME_053'])")
    aim(unit,enemy);finish()
    check('mine.hand.length===1&&mine.board[0].cooldown')
    # Aim over two enemies. One gesture plays and fires a targeted battlecry.
    ev("prep(['GDB_132'],['TIME_053'],['TIME_053','TIME_053'])")
    aim(first,enemy)
    check("mine.mana===10&&mine.hand.length===1&&!!$('.handFlight')&&!$('.handStage')")
    finish()
    check('!sel&&foe.board[0].hp===10&&foe.board[1].hp===8&&mine.board.length===2&&mine.mana===7')
    # When a battlecry has no legal targets, ordinary placement remains legal.
    ev("prep(['GDB_132'])")
    finger('touchStart',center(first));finger('touchMove',(width*.35,height*.39));finish()
    check('mine.board.length===1&&mine.mana===7')
    ev("prep(['VAC_327'],['TIME_053','TIME_053'])")
    aim(first,unit);finish('touchCancel')
    check('mine.mana===10&&mine.hand.length===1&&!sel')
    finger('touchStart',center(first));finger('touchMove',(width*.35,height*.39))
    check("drag?.moving&&drag.k===0&&!!$('.handFlight')&&!$('.handAim.locked')")
    finish()
    check('mine.mana===10&&mine.hand.length===1&&!sel')
    aim(first,unit);finish()
    check('mine.board.length===3&&mine.board.some(u=>u.frozen&&u.hp===13)')
    # A fresh pointerdown immediately after a release must not be swallowed.
    ev("prep(['CS2_029','CS2_029'],['TIME_053'],['TIME_053'])")
    aim(first,'.h1 .hero');finish()
    aim(first,enemy);finish()
    check('foe.hp===24&&foe.board[0].hp===4&&mine.hand.length===0')
    aim(unit,enemy);finish()
    check('mine.board[0].hp===8&&foe.board[0].hp===2')
    ev("data.opt.motion=true;options();prep(['GDB_132'],['TIME_053','TIME_053'],['TIME_053'])")
    p.touchscreen.tap(*center(first));p.wait_for_timeout(330)
    aim(first,enemy);finish()
    check('mine.board.length===3&&foe.board[0].hp===8&&!sel')
    # Aim the next attack during a spell draw. The animation cycle retains
    # exclusive ownership until it finishes, then exactly one attack resolves.
    ev("prep(['CS2_023'],['TIME_053'],['TIME_053'])")
    finger('touchStart',center(first));finger('touchMove',(width*.38,height*.37));finger('touchEnd')
    p.wait_for_function("busy&&Motion.presented(run.s)&&!!$('.incoming')")
    aim(unit,enemy);finger('touchEnd')
    p.wait_for_function("!drag&&!busy")
    check("mine.hand.length===2&&mine.board[0].attacks===1&&foe.board[0].hp===8&&!$('.handReticle,.handAim')")
    print('PASS',width,height,'touch locations, quick casts, aimed battlecries, cancellation, attacks, motion, attack queued during draw')
    p.close()

with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True,chromium_sandbox=True)
    exercise(b,*map(int,sys.argv[1:3])) if len(sys.argv)>2 else exercise(b,852,393)
    b.close()
