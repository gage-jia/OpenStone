"""Real attack release checks with optional timing baseline."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,os
root=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parents[2]
setup="""kind=>{
 clearTimeout(aiTimer);RivalPlanner.stop();data.opt.fx=data.opt.music=false;options();
 const id=k=>E.byCode(k).id,deck=Array(30).fill(id('TIME_053'));
 const s=E.create(deck,deck,{job:kind==='tapdraw'?'术士':'法师',enemyJob:'猎人',first:0,seed:5520});
 E.mulligan(s,[]);const [p,q]=s.p;
 s.turn=17;
 for(const pl of s.p){
   pl.hand=[];pl.board=[];pl.follow=[];pl.mana=pl.maxMana=10;
   pl.turns=8;pl.hp=30;pl.armor=0;pl.deck=[...deck].slice(0,18);
 }
 function unit(pl,atk){pl.board.push({id:id('TIME_053'),uid:s.next++,atk,hp:10,maxHp:10,side:pl.side,attacks:0,ready:true,fresh:false})}
 for(const atk of [2,3,4,5])unit(p,atk);
 for(const atk of [1,1,1])unit(q,atk);
 if(kind==='draw')p.hand=[id('CS2_023')];
 if(kind==='turn')s.active=1;
 if(kind==='death')q.board[0].hp=1;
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
             src.dispatchEvent(new PointerEvent(({Start:'pointerdown',Move:'pointermove',End:'pointerup',Cancel:'pointercancel'})[t],
              {pointerType:'touch',pointerId:44,isPrimary:true,bubbles:true,clientX:xy[0],clientY:xy[1],button:0}))}""",[t,pt])
        else:
            c.send('Input.dispatchTouchEvent',{'type':'touch'+t,'touchPoints':[{'x':pt[0],'y':pt[1],'id':7}] if pt else []})
    hero='.h1 .hero'
    def attack(i,dest=hero,how='End'):
        finger('Start',coords(f'.z0 .unit:nth-child({i+1})'))
        finger('Move',coords(dest))
        if how:finger(how)
    ev("""()=>{
        window.downAt=0;window.deltas=[];
        document.addEventListener('pointerup',e=>{
          if(!drag?.moving||drag.type!=='attack')return;
          const u=E.entity(run.s,drag.k),n=u.attacks,t=performance.now();
          const tick=()=>{
            if(n!==u.attacks){deltas.push(Math.round(performance.now()-t));return}
            if(performance.now()-t<5000)requestAnimationFrame(tick)
          };queueMicrotask(tick)
        },true)
    }""")
    for kind in ('idle','turn','draw','tapdraw','chain','death','cancel','burst'):
        ev(setup,kind);wait(220);ev('deltas=[];pulses=[]')
        if kind in ('turn','draw','tapdraw'):
            ev("void perform({type:'end'})" if kind=='turn' else "void perform({type:'skill',target:null})" if kind=='tapdraw' else "void perform({type:'play',index:0})")
            p.wait_for_function("busy&&Motion.presented(run.s)&&!!$('.incoming')")
        if kind in ('chain','burst','death'):
            attack(0,'.z1 .unit:first-child' if kind=='death' else hero)
            wait(90)
            attack(1)
            if kind=='burst':
                wait(75);attack(2);wait(75);attack(3)
        elif kind=='cancel':attack(0,hero,'Cancel')
        else:attack(0)
        pending=ev("({held:!!drag,arrow:!!$('.handAim'),turn:run.s.turn,selected:!!sel})")
        p.wait_for_function("!busy&&!drag")
        wait(70)
        if kind in ('turn','draw','tapdraw'):
            if not os.getenv('BASELINE'):
                assert ev("$$('.handcard.incoming').length===P.hand.length&&$$('.handcard').every(el=>el.style.visibility==='hidden')"),kind
            p.wait_for_function("!$('.mv-card,.mv-back,.incoming')")
            assert ev("$$('.handcard').every(el=>el.style.visibility!=='hidden')"),kind
            if kind=='tapdraw':assert ev('P.hp===28')
        result=ev("({ms:deltas,hp:Q.hp,attacks:P.board.map(u=>u.attacks),hand:P.hand.length,overlays:$$('.incoming,.handFocus,.handAim,.handReticle,.queuedAttack,.attackMark').length})")
        print(b.browser_type.name,kind,pending,result,flush=True)
        assert not issues,issues
        if not os.getenv('BASELINE'):
            assert result['hp']==dict(idle=28,turn=28,draw=28,tapdraw=28,chain=25,death=27,cancel=30,burst=16)[kind],result
            assert not result['overlays'] and not pending['held'] and not pending['arrow']
            if kind in ('turn','draw','tapdraw'):
                assert result['ms'][0]<(370 if kind=='tapdraw' else 240) and result['hand']==(2 if kind=='draw' else 1),result
            assert ev("!sel")
        wait(205)
    p.close()
with sync_playwright() as pw:
    with pw.chromium.launch(channel='chrome',chromium_sandbox=True,args=['--mute-audio']) as b:go(b,False)
    if not os.getenv('CHROME_ONLY'):
        with pw.webkit.launch() as b:go(b,True)
