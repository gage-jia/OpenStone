"""Offline mobile test of the packaged gallery and real hand/history card faces."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[2]
shots=os.environ.get('SHOTS')
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True,chromium_sandbox=True)
    p=browser.new_page(viewport={'width':852,'height':393},device_scale_factor=2,is_mobile=True,has_touch=True,offline=True)
    p.set_default_timeout(11000)
    issues=[]
    p.on('pageerror',lambda e:issues.append(str(e)))
    p.on('requestfailed',lambda r:issues.append(r.url[-90:]) if r.failure!='net::ERR_ABORTED' else None)
    p.goto((root/'手牌黄光试玩.html').as_uri(),wait_until='commit')
    p.wait_for_selector('.riftTrial')
    ev=p.evaluate
    def snap(name):
        if shots:
            p.wait_for_timeout(420)
            p.screenshot(path=str(Path(shots)/(name+'.png')))
    def deal(cards):
        ev("""list=>{
          document.querySelector('.riftTrial [value=one]').click();
          document.querySelector('.riftTrial').hidden=true;
          data.opt.fx=false;options();
          const pl=run.s.p[0];
          pl.hand=list.map(k=>typeof k==='string'?E.byCode(k).id:k);
          pl.mana=pl.maxMana=10;drawBattle()
        }""",cards)
    def play():
        ev("perform(E.actions(run.s).find(a=>a.type==='play'&&a.index===0))")
        p.wait_for_function("!busy")
    def read(selector):
        return p.locator(selector+' img.face').evaluate_all("async list=>{await Promise.all(list.map(i=>i.decode()));return list.map(i=>i.src.split('/').at(-1))}")
    def hand():return read('.bottomhand .handcard')
    def check(item,ids):
        p.wait_for_timeout(180)
        target=p.locator(item).first
        rect=target.bounding_box()
        p.mouse.move(rect['x']+rect['width']*.5,rect['y']+rect['height']*.5)
        p.mouse.down()
        p.wait_for_selector('.battle .track .recent.reading')
        assert read('.battle .recordPeek')==ids,read('.battle .recordPeek')
        p.mouse.up()
    deal(['VAC_323'])
    stages=['VAC_323','VAC_323t','VAC_323t2']
    for i,k in enumerate(stages):
        assert hand()==['F'+k+'.webp'],hand()
        play()
        check('.track .recent',['F'+name+'.webp' for name in stages[i:i+2]])
    assert hand()==[]
    print('PASS all three Magma faces in hand and history, including generated cards',flush=True)
    fronts=['WORK_017','WORK_030','WORK_050']
    deal(fronts)
    for suffix in ['t','']:
        assert ev("E.act(run.s,{type:'end'})&&E.act(run.s,{type:'end'})")
        ev('drawBattle()')
        assert hand()[:3]==['F'+k+suffix+'.webp' for k in fronts],hand()
    print('PASS Gilneas, Blackrock and Dalaran and return to front side',flush=True)
    deal(['VAC_702'])
    play()
    p.wait_for_selector('.choiceLayer')
    expected=['FVAC_702t'+n+'.webp' for n in ['','2','3','4']]
    assert read('.choiceLayer')==[expected[1],expected[0],*expected[2:]],read('.choiceLayer')
    snap('marin-four')
    p.locator('.choiceLayer [data-a="discover:2"]').tap()
    p.wait_for_function('!busy&&!run.s.choice')
    assert hand()==[expected[2]],hand()
    check('.track .recent',['FVAC_702.webp',expected[2]])
    print('PASS Marin, 4 real prints, chosen Wand in hand and in his history entry',flush=True)
    deal(['VAC_323',2137,2136,2417,2764,2765,2766,2767])
    ev('HandUI.tap(0)')
    p.wait_for_selector('.fanOpen')
    snap('spell-cards')
    assert hand()==['FVAC_323.webp','FVAC_323t.webp','FVAC_323t2.webp','FWORK_017t.webp']+expected
    count=ev("""async ()=>{
      let count=0;
      const decode=async src=>{const img=new Image();img.src=src;await img.decode()};
      for(let i=2000;i<3000;i++){
        const c=C(i);
        if(!c||!(c.extraFace||c.faceCode||c.artCode))continue;
        if(printed(c))await decode(fullFaceURL(c));
        const holder=document.createElement('div');holder.innerHTML=artOf(c);
        const url=holder.firstElementChild.style.backgroundImage;
        if(!url.startsWith('url('))throw Error('Unmatched face '+i);
        await decode(url.slice(5,-2));
        count++
      }
      return count
    }""")
    assert count>=215,count
    print('PASS browser decoded generated face and thumbnail mappings',count,flush=True)
    p.goto((root/'新卡动画试玩.html').as_uri(),wait_until='commit')
    def ready():p.wait_for_selector('.expTrial[aria-busy=false]')
    ready()
    p.locator('.expTrial [value=index]').tap()
    p.locator('.expFilters [value=全部]').tap()
    for code in ['VAC_323t','VAC_323t2','WORK_030t','VAC_702t3']:
        ev("document.querySelector('.expLibrary').hidden=false")
        p.locator('.expSearch').fill(code)
        p.locator('.expGrid button[data-code="'+code+'"]').tap()
        ready()
        assert ev("run.logs.some(e=>e.type==='play'&&C(e.id).code==='"+code+"')"),code
        if code=='VAC_323t':assert 'FVAC_323t2.webp' in hand(),hand()
        if code=='VAC_323t2':assert all('VAC_323' not in f for f in hand()),hand()
        if code=='VAC_702t3':assert ev('run.s.p[0].hand.slice(-3).every(n=>C(n).cost===1)')
    print('PASS direct gallery cards use live actions for both later servings, Blackrock and Wand',flush=True)
    assert not issues,issues
    browser.close()
