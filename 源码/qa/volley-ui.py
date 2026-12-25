"""Replay each preset in the offline build and drag the miner by touch."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

root=Path(os.environ.get('TRIAL_ROOT',Path(__file__).resolve().parents[2])).resolve()
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True,chromium_sandbox=True)
    for w in map(int,os.getenv('WIDTHS','852,667,1194').split(',')):
        h={852:393,667:375,1194:553}[w]
        page=browser.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,offline=True,device_scale_factor=2)
        page.set_default_timeout(15000)
        issues=[]
        page.on('pageerror',lambda e:issues.append(str(e)))
        page.on('requestfailed',lambda r:issues.append(r.url[-100:]) if r.failure!='net::ERR_ABORTED' else None)
        page.add_init_script("""window.contactTimes=[];
          new MutationObserver(records=>{
            for(const rec of records)for(const el of rec.addedNodes)if(el.matches?.('.mv-hit[data-burst]'))
              contactTimes.push([+el.dataset.burst,Math.round(performance.now())])
          }).observe(document,{childList:true,subtree:true})""")
        page.goto((root/'连续命中试玩.html').as_uri(),wait_until='commit')
        page.wait_for_selector('.volleyTray')
        ev=page.evaluate
        page.wait_for_selector('.digReward',state='attached')
        assert ev("C(+$('.digReward').dataset.id).code==='WW_001t14' && !!$('.spellPlane')&&!contactTimes.length")
        if os.getenv('SHOTS'):
            page.wait_for_timeout(440)
            page.screenshot(path=str(Path(os.environ['SHOTS'])/f'volley-{w}.png'),scale='css')
        def result():
            page.wait_for_function("!busy&&!drag&&$('.volleyTray').getAttribute('aria-busy')==='false'")
            assert not issues,issues
            return ev("""()=>{const {p,events}=run.s;return {
                hits:events.filter(e=>e.type==='damage'||e.type==='shield').map(e=>e.type==='shield'?'shield':e.target),
                hp:p[1].board.map(u=>u.hp),hero:p[1].hp,armor:p[1].armor,
                hand:p[0].hand.map(i=>C(i).code),mana:p[0].mana}}""")
        def choose(index):
            page.locator('.volleyTray [value="'+str(index)+'"]').tap()
            assert ev("$('.volleyTray [aria-pressed=true]').value")==str(index)
            return result()
        first=result()
        assert first['hits']==[3,2,1,1,4,5,2,3] and first['hp']==[3,3,1,6],first
        assert first['hero']==25 and first['armor']==0 and first['hand'][-1]=='WW_001t14',first
        contacts=ev('contactTimes')
        assert [target for target,_ in contacts]==first['hits'],contacts
        gaps=[n[1]-m[1] for m,n in zip(contacts,contacts[1:])]
        assert min(gaps)>150 and not ev("!!$('.digReward,.spellPlane')"),gaps
        print('PASS',w,'excavation and eight distinct hits, gaps (ms)',gaps,flush=True)
        assert choose(1)['hits']==['shield',2,2,1]
        assert choose(2)['hits']==[2,3,4,5,3,4,5,4,5,5]
        assert choose(3)['hits']==[2,3,3,4,4,4]
        ready=choose(4)
        assert ready['hand'][0]=='WW_426' and ready['mana']==10 and not ready['hits']
        cdp=page.context.new_cdp_session(page)
        x,y=ev("""()=>{const r=$('.handcard').getBoundingClientRect();
          return [r.x+r.width*.5,Math.min(innerHeight-9,r.y+r.height*.46)]}""")
        def touch(kind,xy=None):
            points=[] if xy is None else [{'id':1,'x':xy[0],'y':xy[1]}]
            cdp.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':points})
        touch('Start',(x,y))
        touch('Move',(w*.52,h*.58))
        touch('End')
        assert result()['hits']==first['hits']
        assert choose(0)==first and not ev('localStorage.length')
        print('PASS',w,'miner, armor, shield, repeated waves, six shots, manual drag and replay',flush=True)
        page.close()
    browser.close()
