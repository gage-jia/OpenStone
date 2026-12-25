"""Play the packaged workshop on a touch viewport, including all four slots."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[2]
with sync_playwright() as pw:
 browser=pw.chromium.launch(channel='chrome',headless=True,chromium_sandbox=True)
 for w,h in [(852,393),(667,375),(1194,553)]:
  page=browser.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,device_scale_factor=2,offline=True)
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('requestfailed',lambda r:errors.append(r.url[-103:]) if r.failure!='net::ERR_ABORTED' else None)
  page.set_default_timeout(6000)
  def tap(q):page.locator(q).tap()
  ev=page.evaluate
  def snap(k):
   if os.environ.get('SHOTS'):page.screenshot(path=str(Path(os.environ['SHOTS'])/(k+str(w)+'.png')),scale='css')
  page.goto((base/'拼装与技能试玩.html').as_uri(),wait_until='commit')
  page.wait_for_selector('.workCentre')
  assert ev("$('.workOK').disabled && $$('.graftSlot').length===4")
  page.wait_for_timeout(360)
  snap('before')
  assert ev("$('.choicePeek').getBoundingClientRect().left>=0")
  choice=ev("JSON.stringify(run.s)")
  for i in range(4):
   tap('[data-a="graft:'+str(i)+'"]')
   assert ev("JSON.stringify(run.s)")==choice
   assert ev("!$('.workOK').disabled && $('.workCentre').innerText.replace(/\\s/g,'').includes(E.assemblyPreview(run.s).options["+str(i)+"].text.replace(/\\s/g,''))"),ev("$('.workCentre').innerText")
   assert not page.locator('.workSockets + .assemblyText,.workCentre .assemblyText').count()
   if i==0:
    page.wait_for_timeout(440)
    snap('selected')
    tap('.choicePeek');tap('.choicePeek')
    assert ev("!$('.workOK').disabled")
  tap('[data-a="graft:3"]');assert ev("$('.workOK').disabled")
  tap('[data-a="graft:1"]')
  idx=ev('run.s.choice.ids[1]')
  tap('.workOK')
  page.wait_for_function('!busy')
  assert ev('run.s.p[0].hand.at(-1)')==idx
  assert ev("$('.handcard:last-child .assemblyText').textContent===C(run.s.p[0].hand.at(-1)).text")
  tap('.handcard:last-child');page.wait_for_timeout(320)
  box=page.locator('.handcard:last-child').bounding_box()
  page.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2)
  page.mouse.down();page.wait_for_timeout(470)
  snap('read')
  assert page.locator('.handRead .assemblyText').count()==1
  page.mouse.up();page.touchscreen.tap(w*.53,h*.49);page.wait_for_timeout(220)
  for i in [1,3,4,2]:
   tap('.labTray button[value="'+str(i)+'"]')
   page.wait_for_function('!busy')
   if i==1:assert ev('run.s.p[0].board.length')==3
   if i==2:
    page.wait_for_selector('.marinMenu')
    page.wait_for_timeout(710);snap('marin')
  assert not errors,errors
  print('PASS',w,'4 previews, hide, deselect, confirm, inspect, practice modes',errors)
  page.close()
 browser.close()
