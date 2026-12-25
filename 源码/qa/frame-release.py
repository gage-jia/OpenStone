"""Measure WebKit callback spacing without screen recording or a frame overlay.

python3 qa/frame-release.py [path-to-project] [repetitions]
Times are page callbacks on this machine. They are not device presentation times.
"""
from pathlib import Path
import sys, json, statistics
from playwright.sync_api import sync_playwright

root = Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parents[2]
repetitions = int(sys.argv[2]) if len(sys.argv)>2 else 3
setup = """()=>{
 clearTimeout(aiTimer);RivalPlanner.stop();
 Object.assign(data.opt,{music:false,fx:false,motion:true,fast:false});options();
 const id=k=>E.byCode(k).id,deck=Array(30).fill(id('CORE_GVG_085'));
 const s=E.create(deck,deck,{job:'法师',enemyJob:'猎人',first:0,seed:5520});
 E.mulligan(s,[]);const [p,q]=s.p;s.turn=17;
 for(const pl of s.p){
   pl.hand=[];pl.follow=[];pl.mana=pl.maxMana=10;pl.turns=8;pl.hp=30;pl.armor=0;
   pl.board=Array.from({length:5},()=>({id:id('TIME_053'),uid:s.next++,atk:4,hp:4,maxHp:4,side:pl.side,attacks:0,ready:true,fresh:false}));
 }
 p.hand=['CORE_GVG_085','CORE_CS2_029','CORE_EX1_096','CORE_GVG_085','CORE_CS2_029','CORE_EX1_096','CORE_GVG_085','CORE_CS2_029'].map(id);
 run=data.run={mode:'underground',s,stage:'match',job:p.job,deck,choices:[],results:[],opponents:[0],enemyJobs:[q.job],logs:[]};
 s.events=[];page('match');clearTimeout(aiTimer);
 window.cardsBefore=Array.from(document.querySelectorAll('.bottomhand .handcard'));
}"""
instrument = """()=>{
 window.timestamps=[];window.released=0;
 window.centre=css=>{const r=$(css).getBoundingClientRect();return [r.left+r.width*.46,Math.min(innerHeight-12,r.top+r.height*.38)]};
 const measure=()=>{if(released)timestamps.push(performance.now()-released);requestAnimationFrame(measure)};
 requestAnimationFrame(measure);
 window.sendPointer=([type,coords])=>{
   if(type==='down')window.startEl=document.elementFromPoint(...coords);
   if(type==='up'){timestamps=[];released=performance.now()}
   startEl.dispatchEvent(new PointerEvent('pointer'+type,{pointerType:'touch',pointerId:99,isPrimary:true,
      bubbles:true,clientX:coords[0],clientY:coords[1],button:0}))
 };
}"""
report = """()=>{
 const [p,q]=run.s.p,faces=[...document.querySelectorAll('.bottomhand .handcard')];
 released=0;
 return {samples:timestamps,hp:q.hp,boards:[p.board.length,q.board.length],hand:p.hand.length,
   active:!!(drag||busy),retained:cardsBefore.filter(el=>el.isConnected).length,
   valid:faces.length===p.hand.length&&faces.every((el,i)=>+el.dataset.id===p.hand[i]&&el.dataset.a==='hand:'+i)&&
      !$('.handGone,.handFlight,.handAim,.handFocus,.handCasting,.handGap,.queuedAttack')}
}"""
cases = {
 'unit':('.handcard:nth-child(4)',30,[6,5],7),
 'attack':('.z0 .unit:nth-child(3)',26,[5,5],8),
 'spell':('.handcard:nth-child(5)',24,[5,5],7),
 'death':('.z0 .unit:nth-child(2)',30,[4,4],8),
}
values = {k:[] for k in cases}
with sync_playwright() as w:
    b=w.webkit.launch()
    for run in range(repetitions):
        page=b.new_page(viewport={'width':852,'height':393},device_scale_factor=3,is_mobile=True,has_touch=True)
        page.set_default_timeout(8500)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.add_init_script('window.webkit={messageHandlers:{arenaTouch:{postMessage:()=>{}}}}')
        for scheme in ['http','https']:page.route(scheme+'://**/*',lambda r:r.abort())
        page.goto((root/'App/index.html').as_uri())
        page.add_style_tag(content=':root{--side:59px;--btm:21px} *{-webkit-user-select:none;-webkit-touch-callout:none;touch-action:manipulation}')
        ev=page.evaluate;wait=page.wait_for_timeout
        ev(instrument)
        def finger(event,xy):
            ev('a=>sendPointer(a)',[event,xy])
        for kind,(selector,hp,boards,hand) in cases.items():
            ev(setup);wait(330)
            x,y=ev('s=>centre(s)',selector)
            finger('down',[x,y]);finger('move',[x,y-12])
            if kind!='death':
                for i in range(32):
                    finger('move',[852*(.333+.33*abs(i%20-10)/10),393*(.52 if kind=='unit' else .37)])
                    wait(13)
            dest=[852*.48,393*.51] if kind=='unit' else ev('s=>centre(s)','.z1 .unit:nth-child(3)' if kind=='death' else '.h1 .hero')
            finger('move',dest);wait(100);finger('up',dest)
            wait(215)
            page.wait_for_function('!busy&&!drag');wait(185)
            info=ev(report)
            samples=info.pop('samples')
            assert not errors and not info['active'] and info['valid'],(info,errors)
            assert (info['hp'],info['boards'],info['hand'])==(hp,boards,hand),info
            gaps=[round(t-s,1) for s,t in zip(samples,samples[1:])]
            values[kind].append(gaps[0])
            print(json.dumps(dict(action=kind,run=run+1,toFirst=samples[0],gap=gaps[0],
                                  maxGap=max(gaps),frames=len(gaps),over27=sum(x>27 for x in gaps),**info)),flush=True)
            wait(45)
        page.close()
    b.close()
print(json.dumps({kind:statistics.median(ts) for kind,ts in values.items()}))
