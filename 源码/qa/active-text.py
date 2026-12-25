"""Offline long-press tests against the built arena. Run after node assemble.cjs."""
from argparse import ArgumentParser
from pathlib import Path
from subprocess import check_output
import json
from playwright.sync_api import sync_playwright

src = Path(__file__).resolve().parent.parent
parser = ArgumentParser(description=__doc__)
parser.add_argument('--html', type=Path, default=src.parent/'App/index.html')
parser.add_argument('--screens', type=Path)
args = parser.parse_args()
if args.screens:
    args.screens.mkdir(parents=True, exist_ok=True)
state = json.loads(check_output(['node','-e',"""
const {fresh,E,c,act}=require('./qa/exp-units.cjs');
const s=fresh('牧师'),[p,q]=s.p;
const body=E.summon(s,q,c('TIME_053'));body.hp=body.maxHp=3;
E.give(s,p,c('WW_393'));
act(s,E.actions(s).find(a=>a.type==='play'&&a.target===body.uid));
E.give(s,p,c('BE_017'));E.give(s,p,c('BE_784'));
E.give(s,p,E.modifyCard(2739,{payload:3031}));
p.xUnitMana=13;q.xUnitMana=28;
const titan=E.summon(s,p,c('TTN_075'));
act(s,E.actions(s).find(a=>a.type==='location'&&a.uid===titan.uid));
act(s,{type:'choose',index:s.choice.ids.indexOf(c('TTN_075t2').id)});
E.summon(s,q,c('BE_784'));s.events=[];
console.log(JSON.stringify(s))
"""],cwd=src))
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True,chromium_sandbox=True)
    page=browser.new_page(viewport=dict(width=852,height=393),device_scale_factor=2,is_mobile=True,has_touch=True,offline=True)
    page.set_default_timeout(4000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)[:160]))
    page.on('requestfailed',lambda req:errors.append(req.url[-80:]) if req.failure!='net::ERR_ABORTED' else None)
    page.goto(args.html.resolve().as_uri())
    ev=page.evaluate
    ev("""s=>{
      data.opt.music=false;data.opt.fx=false;options();
      data.run=run={mode:'underground',job:s.p[0].job,stage:'match',logs:[],s,choices:[],
                   deck:s.p[0].deck,enemyJobs:[s.p[1].job],opponents:[0],results:[]};
      page('match');
    }""",state)
    touch=page.context.new_cdp_session(page)
    def press(selector):
        x,y=ev("""selector=>{const r=$(selector).getBoundingClientRect();
            return [r.left+r.width*.49,r.top+r.height*.36]}""",selector)
        touch.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=x,y=y)]))
        page.wait_for_selector('.handRead')
        page.wait_for_timeout(140)
    def release():
        touch.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
        page.wait_for_selector('.handRead',state='detached')
        assert ev('!run.s.choice')
    for w,h in [(852,393),(667,375),(1194,553)]:
        page.set_viewport_size(dict(width=w,height=h))
        for name,selector,n,required in [
            ('Norgannon','.z0 .unit',3,['已用','造成10点伤害']),
            ('Enemy','.z1 .unit',4,['已消耗28点','还剩2点']),
            ('Bottle','[data-a="hand:0"] .handStock',0,['7点伤害']),
            ('Nzoth','[data-a="hand:1"] .handStock',4,['恩佐斯的大军','亡语']),
            ('Yshaarj','[data-a="hand:2"] .handStock',4,['已消耗13点','还剩17点']),
            ('Potion','[data-a="hand:3"] .handStock',0,['造成3点伤害。','获得4点护甲值。'])]:
            press(selector)
            assert ev("$$('.handRead [data-ability]').length")==n
            content=ev("$('.handRead').textContent")
            assert all(x in content for x in required),(name,content)
            if name=='Potion':
                assert ev("$('.readCard .face').src.endsWith('FVAC_523t.webp')")
            assert ev("""$$('.powerGrid,.powerTile,.readCard,.readCard .liveRules').every(el=>{
             const b=el.getBoundingClientRect();
             return b.left>=-1&&b.top>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1&&
             el.scrollWidth<=el.clientWidth+2&&el.scrollHeight<=el.clientHeight+2})"""),(name,w)
            if args.screens and w==852:
                page.screenshot(path=args.screens/(name+'.png'),scale='css')
            release()
        print('OK',w,h,'touch, both sides, used and unused abilities, live mana and bottle damage')
    assert not errors,errors
    browser.close()
