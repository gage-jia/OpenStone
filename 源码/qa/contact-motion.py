"""Preserve the held card and touch coordinates across committed actions."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,os
root=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parents[2]
setup="""()=>{
 clearTimeout(aiTimer);RivalPlanner.stop();data.opt.fx=data.opt.music=false;options();
 const id=k=>E.byCode(k).id,deck=Array(30).fill(id('TIME_053'));
 const s=E.create(deck,deck,{job:'法师',enemyJob:'猎人',first:0,seed:5520});
 E.mulligan(s,[]);const [p,q]=s.p;
 s.turn=17;
 for(const pl of s.p){
   pl.hand=[];pl.board=[];pl.follow=[];pl.mana=pl.maxMana=10;
   pl.turns=8;pl.hp=30;pl.armor=0;pl.deck=[...deck].slice(0,18);
 }
 function unit(pl,atk){pl.board.push({id:id('TIME_053'),uid:s.next++,atk,hp:10,maxHp:10,side:pl.side,attacks:0,ready:true,fresh:false})}
 for(const atk of [2,3,4,5])unit(p,atk);
 for(const atk of [1,1,1])unit(q,atk);
 run=data.run={mode:'underground',s,stage:'match',job:p.job,deck,choices:[],results:[],opponents:[0],enemyJobs:[q.job],logs:[]};
 window.P=p;window.Q=q;s.events=[];page('match');clearTimeout(aiTimer);
}"""
def go(b,webkit):
    p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=3,is_mobile=True,has_touch=True,offline=not webkit)
    p.add_init_script('window.pulses=[];window.webkit={messageHandlers:{arenaTouch:{postMessage:k=>pulses.push(k)}}}')
    p.set_default_timeout(9500)
    issues=[]
    p.on('pageerror',lambda err:issues.append(str(err)))
    p.goto((root/'App/index.html').as_uri())
    p.add_style_tag(content=':root{--side:59px;--btm:21px}*{-webkit-user-select:none;-webkit-touch-callout:none;touch-action:manipulation}')
    ev=p.evaluate;wait=p.wait_for_timeout
    if not webkit:c=p.context.new_cdp_session(p)
    def coords(sel):
        return ev("""sel=>{const r=$(sel).getBoundingClientRect();return [r.x+r.width*.51,r.y+r.height*.45]}""",sel)
    def finger(t,pt=None):
        if webkit:
            ev("""([t,pt])=>{
             if(t==='Start')window.src=document.elementFromPoint(...pt);
             if(pt)window.xy=pt;
             (drag?.moving?main:src).dispatchEvent(new PointerEvent(({Start:'pointerdown',Move:'pointermove',End:'pointerup',Cancel:'pointercancel'})[t],
              {pointerType:'touch',pointerId:44,isPrimary:true,bubbles:true,clientX:xy[0],clientY:xy[1],button:0}))}""",[t,pt])
        else:
            c.send('Input.dispatchTouchEvent',{'type':'touch'+t,'touchPoints':[{'x':pt[0],'y':pt[1],'id':7}] if pt else []})
    hero='.h1 .hero'
    def attack(i,dest=hero,how='End'):
        finger('Start',coords(f'.z0 .unit:nth-child({i+1})'))
        finger('Move',coords(dest))
        if how:finger(how)
    def fresh():
        ev(setup)
        ev("""()=>{
          P.hand=['CORE_GVG_085','CORE_CS2_029'].map(code=>E.byCode(code).id);
          P.board[0].atk=10;
          drawBattle();
        }""")
        wait(220)
    for n in [1,2]:
        fresh()
        x,y=coords('.handcard:nth-child(%d)'%n)
        finger('Start',[x,y])
        finger('Move',[x,y-27])
        finger('Move',[415,203] if n==1 else coords(hero))
        wait(136)
        ev("""()=>{window.skin=$('.handFlight');window.picture=skin.querySelector('img.face');window.held=skin.getBoundingClientRect()}""")
        finger('End')
        data=ev("""()=>({flight:skin.isConnected&&skin.classList.contains('mv-card'),
          sameFace:picture&&picture.isConnected, hand:P.hand.length,active:busy})""")
        print(b.browser_type.name,'printed face',n,data,flush=True)
        assert data==dict(flight=True,sameFace=True,hand=1,active=True),data
        p.wait_for_function("!busy&&!drag")
        assert ev("!skin.isConnected&&!$('.handFlight,.handGone,.mv-card,.handReticle')"),n
        assert not issues,issues
    fresh()
    ev("""()=>{
        const box=()=>getUnit(P.board[1].uid).getBoundingClientRect();
        window.cur={pos:box(),events:0,shellMoved:false,slotMoved:false,latched:false};
        const measure=()=>{
          const board=$('.stageBoard').getAnimations().find(a=>a.id==='board-impact');
          if(board){
            cur.events++;
            cur.shellMoved ||= getComputedStyle(shell).transform!=='none';
            cur.slotMoved ||= Math.hypot(cur.pos.x-box().x,cur.pos.y-box().y)>0.75;
            if(drag?.moving&&board.playState==='running')cur.latched=true;
          }
          if(!cur.stop)requestAnimationFrame(measure)
        };
        requestAnimationFrame(measure)
    }""")
    attack(0)
    p.wait_for_function("cur.events>0")
    attack(1,hero,None);wait(86)
    report=ev("cur.stop=true;({events:cur.events,shellMoved:cur.shellMoved,slotMoved:cur.slotMoved,latched:cur.latched})")
    print(b.browser_type.name,'heavy impact',report,flush=True)
    assert report['events']>1 and report['latched'] and not report['shellMoved'] and not report['slotMoved']
    finger('End');p.wait_for_function('!busy&&!drag')
    assert ev("Q.hp===17&&!$('.handFocus,.handAim,.queuedAttack,.pressReady,.handCasting')") and not issues,issues
    # Aimed spells held across a prior attack must preserve the focus indicator.
    fresh();attack(1);wait(74)
    finger('Start',coords('.handcard:nth-child(2)'));finger('Move',coords(hero))
    ev("""()=>{
      window.arrow=$('.handAim');window.lock=$('.handReticle');window.table=$('.battle');
      window.skin=$('.handFlight');window.source=drag.el
    }""")
    p.wait_for_function('!busy')
    assert ev("arrow.isConnected&&lock.isConnected&&table.isConnected&&skin.isConnected&&drag.el.isConnected&&drag.focus===getUnit(1)")
    finger('End');p.wait_for_function('!busy&&!drag')
    assert ev("Q.hp===21&&!$('.handAim,.handReticle,.handFlight,.target,.pressReady,.handFocus,.handCasting')"),issues
    print(b.browser_type.name,'cross-action grip and focus PASS',flush=True)
    assert not issues,issues
    p.close()
with sync_playwright() as pw:
    with pw.chromium.launch(channel='chrome',chromium_sandbox=True,args=['--mute-audio']) as b:go(b,False)
    if not os.getenv('CHROME_ONLY'):
        with pw.webkit.launch() as b:go(b,True)
