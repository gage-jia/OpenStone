"""Test the release entry points in a fresh, offline mobile browser profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
base=Path(__file__).resolve().parents[2]
shots=os.environ.get('SHOTS')
def shot(p,k):
 if shots:p.screenshot(path=str(Path(shots)/(k+'.png')),scale='css')
def center(p,selector):
 r=p.locator(selector).bounding_box()
 return r['x']+r['width']/2,r['y']+r['height']/2
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True,chromium_sandbox=True)
 issues=[]
 for width,height in [(852,393),(667,375),(1194,553)]:
  p=b.new_page(viewport={'width':width,'height':height},is_mobile=True,has_touch=True,offline=True,device_scale_factor=2)
  p.on('pageerror',lambda e:issues.append(str(e)))
  p.on('requestfailed',lambda r:issues.append(r.url[-120:]) if r.failure!='net::ERR_ABORTED' else None)
  p.set_default_timeout(8000)
  p.goto((base/'手牌黄光试玩.html').as_uri(),wait_until='commit')
  p.wait_for_selector('.riftTrial')
  ev=p.evaluate
  def statuses():
   return ev("Array.from(document.querySelectorAll('.bottomhand .handcard'),a=>a.classList.contains('conditionMet')?'amber':a.classList.contains('can')?'green':'unlit')")
  ev("data.opt.music=data.opt.fx=false;options()")
  assert statuses()==['amber','amber','green'],(statuses(),issues)
  shot(p,'glow'+str(width))
  p.locator('.riftTrial button[value=none]').tap()
  assert statuses()==['green']*3,statuses()
  p.locator('.riftTrial button[value=reset]').tap()
  assert statuses()==['green']*4
  ev("perform({type:'play',index:0})")
  p.wait_for_function('!busy')
  assert statuses()==['amber','amber','green']
  ev('run.s.p[0].mana=4;drawBattle()')
  assert statuses()==['unlit','amber','green'],statuses()
  p.locator('.riftTrial button[value=one]').tap()
  p.wait_for_timeout(200)
  first='.handcard:nth-child(1)'
  p.touchscreen.tap(*center(p,first));p.wait_for_selector('.fanOpen')
  p.wait_for_timeout(340)
  shot(p,'spread'+str(width))
  p.mouse.move(*center(p,first));p.mouse.down()
  p.wait_for_selector('.handRead.conditionMet');p.wait_for_timeout(155)
  shot(p,'read'+str(width))
  p.mouse.move(width*.5,height*.56,steps=9)
  p.wait_for_selector('.handFlight.conditionMet')
  p.mouse.up()
  p.wait_for_function("!busy&&run.s.p[0].board.length===2")
  assert ev("run.s.p[0].board.every(v=>C(v.id).code==='TIME_029')&&run.s.p[0].hp===27")
  assert statuses()==['green','green'],statuses()
  assert ev('!localStorage.length')
  print('PASS activated hand, collapsed, expanded, inspect, drag, spend last shred',width,issues[:2],flush=True)
  if width!=852:p.close();continue
  p.goto((base/'新卡动画试玩.html').as_uri(),wait_until='commit')
  def done():p.wait_for_selector('.expTrial[aria-busy=false]')
  done()
  p.locator('.expTrial [value=index]').tap()
  p.locator('.expFilters [value=全部]').tap()
  assert p.locator('.expGrid button').count()==634
  p.locator('.expPool').select_option('extra')
  assert p.locator('.expGrid button').count()==368
  p.locator('.expPool').select_option('')
  ev("""()=>{
   window.contacts=[];window.fxlog=[];
   const on=OscillatorNode.prototype.start;
   OscillatorNode.prototype.start=function(...args){fxlog.push(this.type);return on.apply(this,args)};
   data.opt.fx=true;S.setup(data.opt);
   const cast=Sorcery.cast;
   Sorcery.cast=async k=>{
     const prior=k.contact,received=new Set();
     k.contact=(list,m)=>{
       if(m)contacts.push({count:m.dirs.size,beat:m.beat,school:m.school,power:m.size,targets:[...m.dirs.keys()]});
       for(const event of list){
         if(received.has(event))throw Error('duplicate contact');
         received.add(event)
       }
       const before=fxlog.length,delay=prior?.(list,m);
       if(m){
         const nums=document.querySelectorAll('.mv-hit');
         if(!m.blocked&&!nums.length)throw Error('no damage number on contact');
         contacts.at(-1).tones=fxlog.length-before
       }
       return delay
     };
     const before=JSON.stringify(k.s);await cast(k);
     if(JSON.stringify(k.s)!==before)throw Error('spell painting changed the match')
   }
  }""")
  for code in ['CORE_CS2_029','EX1_279','VAC_323','CORE_EX1_259','CORE_CS2_028','RLK_035','CORE_CS1_112','CORE_EX1_238','VAC_509']:
   ev("()=>{contacts.length=fxlog.length=0;document.querySelector('.expLibrary').hidden=false}")
   p.locator('.expSearch').fill(code)
   p.locator('.expGrid button[data-code="'+code+'"]').tap()
   done()
   records=ev('contacts')
   assert records,(code,issues)
   assert not p.locator('.spellPlane').count()
   if code in ['CORE_EX1_259','CORE_CS2_028','CORE_CS1_112']:assert len(records)==1 and records[0]['count']>=3,records
   if code=='VAC_323':
    assert len(records)>=3 and all(r['count']==1 for r in records),records
    assert len(set(r['targets'][0] for r in records))==len(records),records
   if code=='VAC_509':
    assert len(records)==3 and ev("run.s.p[0].board.filter(u=>C(u.id).name==='水元素').length")>=1,records
   if code=='RLK_035':
    assert len(records)>1 and records[0]['count']==1,records
    assert len(set(u for r in records for u in r['targets']))<sum(r['count'] for r in records),records
   if code=='CORE_CS2_029':
    assert not p.locator('.expTrial [value=variant]').is_visible()
    basepower=records[0]['power']
   if code=='EX1_279':assert records[0]['power']>basepower
   assert any(c['tones'] for c in records),(records,ev("fxlog"))
   print('PASS',code,'pulse sizes',[c['count'] for c in records],records[0]['school'],flush=True)
  assert ev('!localStorage.length')
  p.close()
 b.close()
 assert not issues,issues[:5]
 print('PASS zero page or resource errors')
