"""Offline touch tests of public and private secrets, including intervening AI animation."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
base=Path(__file__).resolve().parents[2]
shots=Path(sys.argv[1]) if len(sys.argv)>1 else None
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True,chromium_sandbox=True)
 for width,height in [(1120,517),(667,375)]:
  pg=b.new_page(viewport={'width':width,'height':height},is_mobile=True,has_touch=True,offline=True,device_scale_factor=2)
  pg.set_default_timeout(5200)
  errs=[]
  pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.on('requestfailed',lambda r:errs.append(r.url))
  pg.goto((base/'App/index.html').as_uri())
  ev=pg.evaluate
  def check(q):
    assert ev('!!('+q+')'),(q,errs)
  def snap(n):
    if shots:pg.screenshot(path=shots/(str(width)+'-'+n+'.jpg'),quality=95,scale='css')
  wait=pg.wait_for_timeout
  upper='.h1 .conditions .secret'
  lower='.h0 .conditions .secret'
  def tap(sel):
    pg.locator(sel).first.tap()
  def owned(name,face):
    # Generated secrets now use a printed face, including the rules text.
    image=pg.locator('.lowerSeal .ownedSecret img.face')
    image.wait_for(state='visible')
    assert image.get_attribute('alt')==name
    assert image.get_attribute('src')=='Cards/'+face
    assert image.evaluate('async img=>{await img.decode();return img.naturalWidth>0&&img.naturalHeight>0}')
  def hidden(school,label,name,code):
    veil=pg.locator('.upperSeal .veiledCard.'+school)
    assert veil.is_visible() and veil.get_attribute('aria-label')==label
    for selector in ('.upperSeal','.h1 .conditions'):
      element=pg.locator(selector)
      assert not element.locator('img,[src],[data-owned],[data-id],[data-card]').count()
      markup=element.evaluate('el=>el.outerHTML')
      assert name not in markup and code not in markup,markup
  ev("""()=>{
    data.opt.motion=true;data.opt.fast=data.opt.music=data.opt.fx=false;options();
    window.starting=()=>{
      const id=k=>E.byCode(k).id,deck=Array(30).fill(id('TIME_053'));
      const s=E.create(deck,deck,{job:'法师',enemyJob:'法师',first:1,seed:82});
      E.mulligan(s,[]);
      for(const p of s.p){
         p.maxMana=p.mana=8;p.board=[];p.hand=[id('EX1_610'),id('EDR_000'),id('CS2_029')];
      }
      s.p[0].secrets=[2498,id('EX1_610')];
      run=data.run={deck,stage:'match',s,logs:[],results:[],job:'法师',opponents:[0],enemyJobs:['法师']};
      page('match');clearTimeout(aiTimer);
    };starting();
  }""")
  def ready():
    pg.wait_for_function("!busy")
    ev('clearTimeout(aiTimer)')
  ev("""()=>{run.s.p[0].secrets.shift();drawBattle();perform({type:'play',index:0})}""")
  pg.wait_for_selector('.secretRail')
  wait(128)
  snap('rail')
  ready()
  check("!!$('.secretRail .hunter')&&!!$('.h1 .hunter')&&!!$('.veilHistory.hunter')")
  check("!$('.h1 .conditions').outerHTML.includes('爆炸陷阱')&&!$('.h1 .conditions').outerHTML.includes('data-owned')&&!run.logs.some(e=>e.id)")
  tap(upper)
  wait(130)
  snap('opponent')
  hidden('hunter','猎人奥秘，2费','爆炸陷阱','EX1_610')
  ev('drawBattle();clearTimeout(aiTimer)')
  check("!!$('.upperSeal')")
  tap(lower)
  wait(140)
  snap('own')
  owned('爆炸陷阱','FEX1_610.webp')
  check("!panels.length")
  tap(lower);wait(130)
  check("!$('.secretPeek')")
  ev("fx.innerHTML='';run.s.p[0].secrets=[2498,2499,2661];run.s.p[1].secrets=[2499];drawBattle();clearTimeout(aiTimer)")
  ev('busy=true')  # enemy animations reserve interactive commands but never public reads
  tap(upper);wait(130);snap('mage-other')
  ev('busy=false')
  hidden('mage','法师奥秘，3费','寒冰护体','EX1_289')
  tap(lower);wait(137);snap('mage')
  owned('法术反制','FCORE_EX1_287.webp')
  tap(lower+':nth-child(2)');wait(130);snap('mage-armor')
  owned('寒冰护体','FCORE_EX1_289.webp')
  tap(lower+':nth-child(3)');wait(130);snap('mage-block')
  owned('寒冰屏障','TokenFaces/EX1_295.png')
  ev("run.s.p[0].secrets=[];run.s.active=0;drawBattle();clearTimeout(aiTimer)")
  ev("()=>{perform({type:'play',index:0})}")
  ready()
  check("!!$('.h0 .secret.hunter')")
  pg.mouse.move(90,130)
  el=pg.locator(lower).first.bounding_box()
  pg.mouse.move(el['x']+el['width']/2,el['y']+el['height']/2)
  pg.mouse.down();wait(240)
  owned('爆炸陷阱','FEX1_610.webp')
  pg.mouse.up();wait(100)
  check("!$('.secretPeek')")
  assert not errs,errs
  print('PASS',width)
  pg.close()
 b.close()
