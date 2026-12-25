"""Touch targeting across board reflows and serial attacks, in a fresh profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, sys

root=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parents[2]
setup="""kind=>{
 clearTimeout(aiTimer);RivalPlanner.stop();data.opt.fx=data.opt.music=false;options();
 const id=E.byCode('TIME_053').id,deck=Array(30).fill(id);
 const s=E.create(deck,deck,{job:'法师',enemyJob:'猎人',first:0,seed:5520});
 E.mulligan(s,[]);const [p,q]=s.p;s.turn=17;
 for(const pl of s.p){
   pl.hand=[];pl.board=[];pl.follow=[];pl.mana=pl.maxMana=10;
   pl.turns=8;pl.hp=30;pl.armor=0;pl.deck=deck.slice(0,18);
   for(const atk of (pl===p?[2,3,4,5]:[1,1,1]))pl.board.push({
     id,uid:s.next++,atk,hp:10,maxHp:10,side:pl.side,attacks:0,ready:true,fresh:false});
 }
 if(kind==='frozen')p.board[1].frozen=true;
 if(kind==='guard')q.board[0].guard=true;
 if(kind==='gone'||kind==='stale')q.board[1].hp=1;
 if(['reflow','jitter','switch','slow','withdraw'].includes(kind))q.board[0].hp=1;
 run=data.run={mode:'underground',s,stage:'match',job:p.job,deck,choices:[],results:[],opponents:[0],enemyJobs:[q.job],logs:[]};
 window.ally=p.board.map(u=>u.uid);window.foe=q.board.map(u=>u.uid);
 s.events=[];page('match');clearTimeout(aiTimer);
}"""
def exercise(b,webkit):
    p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=3,is_mobile=True,has_touch=True,offline=not webkit)
    p.add_init_script('window.pulses=[];window.webkit={messageHandlers:{arenaTouch:{postMessage:k=>pulses.push(k)}}}')
    p.set_default_timeout(9000)
    issues=[]
    p.on('pageerror',lambda err:issues.append(str(err)))
    p.goto((root/'App/index.html').as_uri())
    p.add_style_tag(content=':root{--side:59px;--btm:21px}*{-webkit-user-select:none;-webkit-touch-callout:none;touch-action:manipulation}')
    ev=p.evaluate;wait=p.wait_for_timeout
    if not webkit:c=p.context.new_cdp_session(p)
    def coords(ref,offset=0):
        return ev("""([uid,k])=>{const r=getUnit(uid).getBoundingClientRect();
           return [r.x+r.width*(.5+k),r.y+r.height*.47]}""",[ref,offset])
    def finger(t,pt=None):
        if webkit:
            # Dispatch to the persistent board once dragging, as pointer capture
            # would do for real input after the original source is replaced.
            ev("""([t,pt])=>{
             if(t==='Start')window.src=document.elementFromPoint(...pt);
             if(pt)window.xy=pt;
             const el=drag?.moving?main:src;
             el.dispatchEvent(new PointerEvent(({Start:'pointerdown',Move:'pointermove',End:'pointerup',Cancel:'pointercancel'})[t],
              {pointerType:'touch',pointerId:44,isPrimary:true,bubbles:true,clientX:xy[0],clientY:xy[1],button:0}))}""",[t,pt])
        else:
            c.send('Input.dispatchTouchEvent',{'type':'touch'+t,'touchPoints':[{'x':pt[0],'y':pt[1],'id':7}] if pt else []})
    def stroke(i,to,end=True):
        finger('Start',coords(ally[i]));finger('Move',to)
        if end:finger('End')
    def state():
        return ev("""()=>({attacks:ally.map(id=>E.entity(run.s,id)?.attacks),
           targets:foe.map(id=>E.entity(run.s,id)?.hp??null),hero:run.s.p[1].hp,
           sel:!!sel,drag:!!drag,busy,fx:$$('.handAim,.handFocus,.handReticle,.queuedAttack,.attackMark,.handCasting').length})""")
    failures=[]
    for name in ('gone','stale','reflow','jitter','switch','slow','withdraw','outside','cancel','guard','frozen'):
        if os.getenv('EDGE') and name not in os.environ['EDGE'].split(','):continue
        ev(setup,name);wait(195)
        ally,foe=ev('[ally,foe]')
        first,mid,last=[coords(uid) for uid in foe]
        expected=[0,0,0,0]; hp=[10,10,10];hero=30
        if name in ('gone','stale'):
            shift=int(name=='stale')
            if shift:
                stroke(0,coords(1));wait(53);hero=28;expected[0]=1
            stroke(shift,mid);wait(56);stroke(shift+1,mid)
            expected[shift]=1;hp[1]=None
        elif name in ('reflow','jitter','switch','slow','withdraw'):
            # The middle unit moves left when #1 dies. Its former right
            # edge is now inside #3. A stationary finger must keep #2.
            chosen=coords(foe[1],.27)
            stroke(0,first);wait(60)
            stroke(1,chosen,False)
            assert ev('!!drag?.moving && +drag.focus?.dataset.uid===foe[1]'),(name,state())
            p.wait_for_function('!busy');wait(70)
            assert coords(foe[1])[0]<mid[0]-12 and abs(coords(foe[2])[0]-chosen[0])<30,(name,chosen,coords(foe[1]),coords(foe[2]))
            if name=='jitter':finger('Move',[chosen[0]+2,chosen[1]])
            if name=='switch':finger('Move',coords(foe[2]))
            if name=='slow':
                # The threshold must be relative to the original lock.
                # A series of small moves should eventually change target.
                end=coords(foe[2])
                for i in range(1,9):
                    finger('Move',[a+(b-a)*i/8 for a,b in zip(chosen,end)])
            if name=='withdraw':finger('Move',[45,189])
            finger('End')
            expected[0]=1;hp[0]=None
            if name!='withdraw':expected[1]=1;hp[1 if name in ('reflow','jitter') else 2]=7
        elif name in ('outside','cancel'):
            stroke(1,mid,False)
            assert ev('+drag.focus?.dataset.uid===foe[1]'),(name,state())
            if name=='outside':
                finger('Move',[42,191]);finger('End')
            else:finger('Cancel')
        else:
            stroke(1,mid)
        p.wait_for_function('!busy&&!drag');wait(150)
        result=state()
        ok=result==dict(attacks=expected,targets=hp,hero=hero,sel=False,drag=False,busy=False,fx=0)
        print('PASS' if ok else 'FAIL',b.browser_type.name,name,result,flush=True)
        if not ok:failures.append((name,result))
        assert not issues,issues
    p.close()
    return failures
with sync_playwright() as pw:
    with pw.chromium.launch(channel='chrome',chromium_sandbox=True,args=['--mute-audio']) as b:failures=exercise(b,False)
    if not os.getenv('CHROME_ONLY'):
        with pw.webkit.launch() as b:failures+=exercise(b,True)
    if not os.getenv('BASELINE'):assert not failures,failures
