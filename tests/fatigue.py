"""Offline mobile checks for fatigue holds, vitals and reduced motion."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
shots = os.getenv("FATIGUE_SHOTS")
with sync_playwright() as pw, pw.chromium.launch(channel="chrome") as browser:
    page = browser.new_page(viewport={"width":852,"height":393}, has_touch=True,
                            offline=True, is_mobile=True, reduced_motion="no-preference")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("requestfailed", lambda req: errors.append(req.url.split("/")[-1]))
    page.goto((root/"App/index.html").as_uri())
    page.wait_for_selector("main.home")
    page.evaluate("""()=>{
      data.opt.music=false;data.opt.motion=true;options();
      const def={cl:'术士',main:[['TIME_053',30]],total:30,side:[]};
      const id=key=>E.byCode(key).id;
      const seen=[];
      new MutationObserver(records=>{
        for(const record of records)for(const el of record.addedNodes){
          if(el.matches?.('.mv-fatigue'))seen.push(['warning',el.dataset.side,el.dataset.level,el.dataset.amount]);
          if(el.matches?.('.mv-hit'))seen.push(['hit',el.dataset.burst,el.textContent]);
        }
      }).observe(fx,{childList:true});
      window.testDry=async(key,side)=>{
        page('home');busy=false;seen.length=0;clearTimeout(aiTimer);
        const s=E.constructedMatch('狂野',def,def,{first:side,seed:913});
        E.mulligan(s,[]);
        run={mode:'constructed',constructed:{mode:'狂野',idx:0,enemyIdx:0},job:def.cl,deck:s.p[0].constructed.main,
          enemyJobs:[def.cl],opponents:[0],stage:'match',results:[],logs:[],choices:[],s};
        for(const p of s.p){p.hand=[];p.deck=[];p.mana=p.maxMana=10}
        const p=s.p[side],q=s.p[1-side],end=['end','immune','last','over','curse'].includes(key);
        if(!end)p.hand=[id(key)];
        if(key==='end'){q.fatigue=2;q.armor=1}
        if(key==='last')q.deck=[id('CS2_171')];
        if(key==='curse')q.deck=[id('CS2_171'),id('ONY_034t')];
        if(key==='immune')q.immune=true;
        if(key==='over')q.hp=1;
        if(key==='YOG_301')for(const v of s.p)v.deck=[id('CS2_171'),id('CS2_171')];
        s.events=[];page('match');clearTimeout(aiTimer);
        const action=end?{type:'end'}:E.actions(s).find(a=>a.type==='play'&&a.index===0);
        if(!action)throw Error('no action '+key);
        await perform(action);clearTimeout(aiTimer);
        return {seen:seen.slice(),hp:q.hp,armor:q.armor,active:s.active,status:s.phase,
          empty:document.querySelectorAll('.spentCrest').length,
          pending:fx.querySelectorAll('.mv-fatigue').length,busy}
      }
    }""")
    def play(key,side=1,photo=False):
        page.evaluate("([key,n])=>{window.pending=testDry(key,n)}",[key,side])
        if shots and photo:
            page.wait_for_selector('.mv-fatigue',state='attached',timeout=8000)
            page.wait_for_timeout(357)
            page.screenshot(path=str(Path(shots)/(key+str(side)+".png")))
        if key=='over':
            page.wait_for_selector('.endGesture[aria-label*="点击继续"]',state='attached',timeout=15000)
            page.keyboard.press("Enter")
        r=page.evaluate("()=>pending")
        print(key,side,r,errors,flush=True)
        assert not errors and not r['pending']
        return r
    for side in [1,0]:
        r=play('end',side,True)
        assert r['hp']==28 and not r['armor'] and r['empty']==2
        assert r['seen']==[['warning',str(1-side),'3','−3'],['hit',str(1-side),'−3']]
    assert not play('last')['seen']
    assert play('immune')['seen']==[['warning','0','1','抵挡']]
    assert len(play('CS2_023',0)['seen'])==4
    assert len(play('YOG_301',0)['seen'])==8
    assert len(play('curse')['seen'])==2
    page.emulate_media(reduced_motion='reduce')
    assert not play('end')['seen']
    page.emulate_media(reduced_motion='no-preference')
    assert play('over',0)['status']=='over'
    print('Fatigue motion checks passed.')
