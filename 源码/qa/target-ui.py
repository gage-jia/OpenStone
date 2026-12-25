"""Real tap regression for the mobile choice menu and battlefield targeting.
Run from the workspace root with python3 qa/target-ui.py.
Set WIDTHS=667,852,1194 to cover all offline mobile viewports.
"""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
out=Path(os.environ['SHOTS']) if os.environ.get('SHOTS') else None
entry=root/'手感试玩.html'
setup="""kind=>{
 clearTimeout(aiTimer);RivalPlanner.stop();
 const id=k=>E.byCode(k).id,deck=Array(30).fill(id('CORE_GVG_085'));
 const s=E.create(deck,deck,{job:'牧师',enemyJob:'战士',first:0,seed:75366});
 E.mulligan(s,[]);const [p,q]=s.p;
 s.turn=19;
 for(const pl of s.p){
   pl.hand=[];pl.board=[];pl.follow=[];pl.mana=pl.maxMana=10;
   pl.turns=10;pl.hp=30;pl.armor=0;
 }
 function play(k,pl=p,target=null){
   s.active=pl.side;pl.mana=20;pl.hand.push(id(k));
   const a=E.actions(s).find(a=>a.type==='play'&&a.index===pl.hand.length-1&&a.target===target);
   if(!a||!E.act(s,a))throw Error('fixture play '+k+' '+JSON.stringify(a));
   return pl.board.at(-1)?.uid
 }
 let from,to,other;
 if(kind==='nzoth'){
   play('RLK_503');other=play('CORE_EX1_096');to=play('CORE_EX1_096');from=play('BE_017');
 }else if(kind==='titan'){
   from=play('TTN_075');to=1;other=0;
 }else if(kind==='deacon'){
   p.hp=23;to=play('CORE_EX1_414',q);p.hand=[id('BE_012')];
   play('CORE_EX1_302',p,to);
   if(!C(p.hand[0]).handActive)throw Error('Dark Deacon was not activated');
 }else if(kind==='marin')p.hand=[id('VAC_702')];
 s.active=0;s.events=[];p.mana=q.mana=10;
 q.hand=deck.slice(0,4);
 run=data.run={mode:'underground',stage:'match',job:p.job,deck,s,choices:[],logs:[],results:[],opponents:[0],enemyJobs:[q.job]};
 data.opt.music=data.opt.fx=false;options();page('match');
 return {from,to,other}
}"""
menu='.choiceLayer.abilityMenu'
aim='.choiceLayer.boardAim'
def run(p,w):
    ev=p.evaluate
    p.goto(entry.as_uri(),wait_until='commit')
    p.wait_for_selector('.z0 .place')
    def screenshot(name):
        if not out:return
        p.wait_for_timeout(560)
        p.screenshot(path=str(out/(name+'-'+str(w)+'.png')))
    def ready(selector=None):
        p.wait_for_function('!busy')
        if selector:p.wait_for_selector(selector)
    def tap(selector,after=None):
        p.locator(selector).tap()
        ready(after)
    def blank(after=None):
        x,y=ev("""()=>{
          const r=document.querySelector('.battle').getBoundingClientRect();
          const area=document.querySelector('.choiceLayer'),hasBlank=!!area.querySelector('.choiceBackground');
          for(const [a,b] of [[.08,.93],[.93,.94],[.8,.08],[.09,.23],[.5,.47],[.78,.72]]){
             const x=r.left+r.width*a,y=r.top+r.height*b,el=document.elementFromPoint(x,y);
             if(!el||el.closest('button:not(.choiceBackground),.boardHint,.discover,.choicePeek'))continue;
             if(hasBlank&&!el.closest('.choiceBackground'))continue;
             if(area.classList.contains('boardAim')&&!el.closest('.battle'))continue;
             return [x,y]
          }
          throw Error('No visible blank space in '+area.className)
        }""")
        p.touchscreen.tap(x,y)
        ready(after)
    def unit(uid):return '.battle [data-uid="'+str(uid)+'"]'
    def state():
        return ev("""()=>{const {events,choice,...s}=run.s;return JSON.stringify(s)}""")
    def menu_power(key):
        i=ev("key=>run.s.choice.ids.findIndex(n=>C(n).code===key)",key)
        assert i>=0,key
        tap(menu+' .discover [data-a="discover:'+str(i)+'"]',aim)
        assert ev("C(run.s.choice.xAim).code")==key
        assert p.locator(aim+' .discover').count()==0
        expected=ev('E.boardTargets(run.s)')
        actual=ev("Array.from(document.querySelectorAll('.battle [data-uid].target'),n=>+n.dataset.uid)")
        assert sorted(expected)==sorted(actual),(key,actual,expected)
        return expected
    def on_board(key,kind,n):
        u=ev(setup,kind)
        before=state()
        tap(unit(u['from']),menu)
        assert p.locator(menu+' .discover button').count()==n
        screenshot(kind+'-menu')
        blank()
        assert ev('!run.s.choice') and state()==before,'blank did not cancel '+kind
        tap(unit(u['from']),menu)
        targets=menu_power(key)
        assert u['to'] in targets and u['from'] not in targets and len(targets)==2,targets
        screenshot(kind+'-aim')
        blank(menu)
        assert before==state(),'aim cancel changed '+kind
        menu_power(key)
        tap(aim+' .boardBack',menu)
        assert before==state()
        menu_power(key)
        tap(unit(u['to'])+'.target')
        assert ev('!run.s.choice')
        actor=ev('uid=>E.entity(run.s,uid)',u['from'])
        assert actor['xSpent']==[key] and actor['attacks']==1,actor
        log=ev("run.logs.filter(e=>e.type==='ability')")
        assert len(log)==1,log
        return u
    u=on_board('BE_017t4','nzoth',4)
    assert ev('run.s.p[0].hand.length')==2
    assert ev('run.s.p[0].board.length')==4
    print('PASS',w,'N’Zoth cancel, back, select one of two same-name minions, two draws and one charge',flush=True)
    u=on_board('TTN_075t','titan',3)
    assert ev('run.s.p.map(o=>o.hp)')==[30,25]
    u=ev(setup,'titan')
    tap(unit(u['from']),menu)
    menu_power('TTN_075t')
    tap(unit(u['other'])+'.target')
    assert ev('run.s.p.map(o=>o.hp)')==[25,30]
    print('PASS',w,'Norgannon cancel, back, directly tap heroes UID 0 and 1, five damage and one charge',flush=True)
    u=ev(setup,'titan')
    ev("uid=>{E.entity(run.s,uid).xSpent=['TTN_075t2'];drawBattle()}",u['from'])
    tap(unit(u['from']),menu)
    assert '10点' in p.locator(menu+' .discover .liveRules').all_text_contents()[0]
    screenshot('titan-upgraded')
    menu_power('TTN_075t')
    tap(unit(u['to'])+'.target')
    assert ev('run.s.p[1].hp')==20
    print('PASS',w,'Norgannon doubled menu text matches damage',flush=True)
    u=ev(setup,'deacon')
    ev("perform(E.actions(run.s).find(a=>a.type==='play'&&a.index===0))")
    ready(menu);paid=state()
    assert ev('!E.canCancelChoice(run.s)')
    blank(menu)
    assert paid==state()
    assert menu_power('BE_013t3')==[u['to']]
    screenshot('deacon-sole-target')
    blank(menu);assert paid==state()
    menu_power('BE_013t3')
    tap(unit(u['to'])+'.target')
    assert ev('!run.s.choice&&!run.s.pending.length')
    assert ev('run.s.p[0].mana===7&&run.s.p[0].hp===28&&run.s.p[0].board.length===1')
    assert ev('uid=>E.entity(run.s,uid).hp',u['to'])==3
    print('PASS',w,'Deacon activated with a real Shadow spell, sole target waits for tap, no double charge',flush=True)
    ev(setup,'marin')
    ev("perform(E.actions(run.s).find(a=>a.type==='play'&&a.index===0))")
    ready('.choiceLayer.marinMenu')
    expected=['FVAC_702t'+n+'.webp' for n in ('2','','3','4')]
    assert ev("Array.from(document.querySelectorAll('.marinMenu .discover img.face'),x=>x.src.split('/').pop())")==expected
    screenshot('marin')
    tap('.marinMenu [data-a="discover:2"]')
    assert ev('!run.s.choice&&C(run.s.p[0].hand.at(-1)).code==="VAC_702t3"')
    assert ev("document.querySelector('.handcard img.face').src.endsWith('/FVAC_702t3.webp')")
    print('PASS',w,'Marin 4 real portraits, select Wand and see same card in hand',flush=True)
    ev(setup,'marin')
    ev("perform(E.actions(run.s).find(a=>a.type==='play'&&a.index===0))")
    ready('.choiceLayer.marinMenu')
    tap('.marinMenu .discover button:nth-child(2)')
    assert ev('!run.s.choice&&C(run.s.p[0].hand.at(-1)).code==="VAC_702t"')
    assert ev("document.querySelector('.handcard img.face').src.endsWith('/FVAC_702t.webp')")
    print('PASS',w,'Marin second visible slot gives the Crown with the matching face',flush=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True,chromium_sandbox=True)
    issues=[]
    for w in map(int,os.getenv('WIDTHS','667,852,1194').split(',')):
        p=browser.new_page(viewport={'width':w,'height':{852:393,667:375,1194:553}[w]},is_mobile=True,has_touch=True,device_scale_factor=2,offline=True)
        p.on('pageerror',lambda e:issues.append(str(e)))
        p.on('requestfailed',lambda r:issues.append(r.url[-100:]) if r.failure!='net::ERR_ABORTED' else None)
        p.set_default_timeout(6000)
        try:run(p,w)
        except Exception:
            print('STATE',p.evaluate("""() => ({busy,layer:main.querySelector('.choiceLayer')?.className,choice:run?.s?.choice,p:run.s.p.map(x=>[x.hp,x.mana,x.board.map(u=>[u.uid,C(u.id).name,u.hp,u.attacks])])})"""),issues,flush=True)
            if out:p.screenshot(path=str(out/('failed-'+str(w)+'.png')))
            raise
        finally:p.close()
    browser.close()
    assert not issues,issues
