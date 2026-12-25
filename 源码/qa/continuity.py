"""Board identity on overlapping attacks. Run python3 continuity.py [project_directory].
BASELINE=1 reports visual regressions without asserting on identity. Both builds must resolve the same actions.
"""
from pathlib import Path
import os
import sys
from playwright.sync_api import sync_playwright

here = Path.cwd()
builds = sys.argv[1:] or [Path(__file__).resolve().parents[2]]
setup = """mode=>{
    clearTimeout(aiTimer);RivalPlanner.stop();
    Object.assign(data.opt,{music:false,fx:false,motion:true,fast:false});options();
    const id=E.byCode('TIME_053').id,deck=Array(30).fill(id);
    const s=E.create(deck,deck,{job:'法师',enemyJob:'猎人',first:0,seed:5520});
    E.mulligan(s,[]);const [p,q]=s.p;s.turn=17;
    for(const pl of [p,q]){
        Object.assign(pl,{hand:[],board:[],follow:[],mana:10,maxMana:10,turns:8,hp:30,armor:0,deck:deck.slice(0,18)});
        for(const atk of (pl===p?[2,3,4,5]:[1,1,1]))
            pl.board.push({id,uid:s.next++,atk,hp:10,maxHp:10,side:pl.side,attacks:0,ready:true,fresh:false});
    }
    p.board[2].elusive=true;p.board[3].windfury=true;q.board[2].stealth=true;
    if(mode==='deploy')p.hand=[E.byCode('DEEP_006').id];
    run=data.run={mode:'underground',s,stage:'match',job:p.job,deck,choices:[],results:[],opponents:[0],enemyJobs:[q.job],logs:[]};
    s.events=[];page('match');clearTimeout(aiTimer);
    const own=p.board.map(u=>u.uid),foe=q.board.map(u=>u.uid);
    const all=[...own,...foe];
    const refs=new Map(all.map(uid=>[uid,getUnit(uid)]));
    const icons=[[own[2],'.elusiveVeil'],[own[3],'.gust'],[foe[2],'.smoke']]
        .map(([uid,css])=>({uid,css,el:refs.get(uid).querySelector(css)}));
    if(icons.some(x=>!x.el))throw Error('missing initial status');
    window.probe={p,q,own,foe,all,refs,icons,battle:$('.battle')};
}"""

def run_browser(browser, root):
    wk = browser.browser_type.name == 'webkit'
    p = browser.new_page(viewport={'width':852,'height':393},device_scale_factor=3,
                         is_mobile=True,has_touch=True,offline=not wk)
    p.set_default_timeout(9000)
    p.add_init_script("window.webkit={messageHandlers:{arenaTouch:{postMessage:()=>{}}}}")
    if wk:
        for pattern in ('http://**/*','https://**/*'):
            p.route(pattern,lambda r:r.abort())
    errors = []
    p.on('pageerror',lambda err:errors.append(str(err)))
    p.goto((root/'App/index.html').as_uri())
    p.add_style_tag(content=':root{--side:59px;--btm:21px}*{-webkit-user-select:none;-webkit-touch-callout:none;touch-action:manipulation}')
    ev = p.evaluate
    if not wk:
        cdp=p.context.new_cdp_session(p)
    def finger(kind,uid=None):
        pt=None if uid is None else ev("""id=>{const r=getUnit(id).getBoundingClientRect();
            return [r.x+r.width/2,r.y+r.height*.46]}""",uid)
        if wk:
            ev("""([kind,pt])=>{
                if(pt)probe.xy=pt;
                const [x,y]=probe.xy;
                const sink=kind==='Start'?document.elementFromPoint(x,y):main;
                sink.dispatchEvent(new PointerEvent(({Start:'pointerdown',Move:'pointermove',End:'pointerup'})[kind],
                    {pointerType:'touch',isPrimary:true,pointerId:45,bubbles:true,clientX:x,clientY:y,button:0}));
            }""",[kind,pt])
        else:
            cdp.send('Input.dispatchTouchEvent',dict(type='touch'+kind,
                touchPoints=[dict(x=pt[0],y=pt[1],id=7)] if pt else []))
    failures=[]
    def report(mode, result):
        failed=[name for name,value in result.items() if not value]
        print(root.name,browser.browser_type.name,mode,'lost='+','.join(failed) if failed else 'PASS',result,flush=True)
        if failed: failures.append((mode,failed))
        assert not errors,errors
    for mode in ('idle','held'):
        ev(setup,mode);p.wait_for_timeout(165)
        own,foe=ev('[probe.own,probe.foe]')
        finger('Start',own[0]);finger('Move',1);finger('End')
        assert ev('busy&&probe.q.hp===28')
        if mode=='held':
            p.wait_for_timeout(60)
            finger('Start',own[1]);finger('Move',foe[1])
            assert ev("""()=>{
                probe.arrow=$('.handAim');
                return busy&&drag?.moving&&drag.k===probe.own[1]&&drag.focus===probe.refs.get(probe.foe[1])
                    &&!!probe.arrow&&!!$('.handReticle');
            }"""),'did not acquire second target during first strike'
        p.wait_for_function('!busy')
        p.wait_for_timeout(40)
        result=ev("""held=>{
            const {all,refs,own,foe,icons,battle,arrow}=probe;
            const kept=id=>refs.get(id)===getUnit(id)&&refs.get(id).isConnected;
            const other=all.filter(id=>id!==own[0]&&id!==own[1]&&id!==foe[1]);
            const result={board:battle===$('.battle'),unrelated:other.every(kept),
                source:kept(own[1]),target:kept(foe[1])};
            for(const {uid,css,el} of icons) result[css]=kept(uid)&&getUnit(uid).querySelector(css)===el;
            if(held)Object.assign(result,{
                active:!!drag?.moving&&drag.k===own[1]&&drag.el===getUnit(own[1])&&sel?.k===own[1],
                arrow:arrow===$('.handAim')&&arrow.isConnected&&drag?.arrow===arrow,
                focus:!!drag?.focus&&drag.focus===getUnit(foe[1])&&drag.focus.classList.contains('handFocus')
                    &&drag.reticle?.isConnected===true
            });
            return result
        }""",mode=='held')
        if mode=='held':
            finger('End');p.wait_for_function('!busy&&!drag')
        state=ev("""()=>[probe.p.board.map(u=>u.attacks),probe.q.hp,probe.q.board.map(u=>u.hp),
                    !drag&&!sel&&!$('.handAim,.handFocus,.handReticle,.handCasting,.queuedAttack')]""")
        expected=1 if mode=='held' else 0
        assert state==[[1,expected,0,0],28,[10,10-3*expected,10],True],(state,errors)
        report(mode,result)
    ev(setup,'deploy')
    # Inspect the real summoning token before the authoritative board replaces it.
    ev("""()=>{
        const a=E.actions(run.s).find(a=>a.type==='play'&&a.index===0);
        if(!a) throw Error('missing summon action');
        probe.mist=[];
        probe.watch=new MutationObserver(records=>{
            for(const r of records)for(const el of r.addedNodes){
                if(el.nodeType!==1)continue;
                for(const v of el.querySelectorAll('.elusiveVeil')){
                    if(!v.closest('.z0')||v.closest('[data-uid]')?.dataset.uid===String(probe.own[2]))continue;
                    probe.mist.push(v.getAttribute('style')||'');
                }
            }
        });
        probe.watch.observe(main,{childList:true,subtree:true});
        void perform({...a,pos:4});
    }""")
    p.wait_for_function('!busy');p.wait_for_timeout(40)
    mist=ev("""()=>{probe.watch.disconnect();return probe.mist}""")
    assert ev("probe.p.board.length===5&&probe.p.board[4].elusive"),errors
    assert mist, 'no live Elusive portrait observed'
    report('deploy',dict(validMist=not any('NaN' in phase for phase in mist)))
    p.close()
    return failures

with sync_playwright() as pw:
    failed=[]
    for engine in ('chromium','webkit'):
        if os.getenv('CHROME_ONLY') and engine=='webkit':continue
        kwargs=dict(channel='chrome',chromium_sandbox=True,args=['--mute-audio']) if engine=='chromium' else {}
        with getattr(pw,engine).launch(**kwargs) as browser:
            for b in builds:
                root=(here/b).resolve()
                issues=run_browser(browser,root)
                if issues and not os.getenv('BASELINE'):failed.append((engine,issues))
    assert not failed,failed
