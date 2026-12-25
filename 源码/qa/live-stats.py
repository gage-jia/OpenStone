"""Exercise the production weapon, hand, inspection, drag and summon paths offline."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

app=Path(__file__).resolve().parents[2]/'App'/'index.html'
with sync_playwright() as pw:
 browser=pw.chromium.launch(channel='chrome',headless=True,chromium_sandbox=True)
 page=browser.new_page(viewport={'width':852,'height':393},has_touch=True,is_mobile=True,device_scale_factor=2)
 errors=[]
 page.on('pageerror',lambda err: errors.append(str(err)))
 page.on('requestfailed',lambda req: errors.append(req.url))
 page.goto(app.as_uri())
 page.set_default_timeout(5500)
 js=page.evaluate
 def shot(name):
  if os.getenv('SHOTS'):
   page.screenshot(path=f"{name}.png",scale='css')
 def center(el):
  box=page.locator(el).bounding_box()
  return (box['x']+box['width']/2,box['y']+box['height']/2)
 def numbers(selector):
  return page.locator(selector+' :is(.liveStat,.stats i)').all_text_contents()
 js("""()=>{
   data.opt.music=data.opt.fx=false;data.opt.motion=true;options();
   const id=code=>E.byCode(code).id,deck=Array(30).fill(id('TIME_053'));
   const s=E.create(deck,deck,{seed:701,job:'圣骑士',enemyJob:'猎人',first:0});
   E.mulligan(s,[]);s.turn=14;window.mine=s.p[0];mine.mana=mine.maxMana=10;
   mine.hand=[id('TOY_810'),id('TIME_053'),id('EDR_000')+5000,2017,id('CS2_029')];
   run=data.run={mode:'underground',stage:'match',job:mine.job,deck,s,choices:[],results:[],logs:[],opponents:[0],enemyJobs:['猎人']};
   page('match')
 }""")
 assert not page.locator('.liveStat').count()
 js("perform({type:'play',index:0})")
 assert not page.locator('.liveStat').count()
 js("perform({type:'attack',from:0,target:1})")
 page.wait_for_function('!busy')
 page.wait_for_timeout(350)
 shot('small')
 assert js('mine.hand.map(id=>[C(id).atk,C(id).hp]).slice(0,3)')==[[8,3],[5,13],[5,6]]
 cards=[f'.handcard:nth-child({i})' for i in range(1,5)]
 wanted=[['8','3'],['5','13'],['5','6'],[]]
 assert [numbers(card) for card in cards]==wanted
 assert page.locator('.handcard .statUp').count()==6
 assert page.locator('.handcard.golden .liveStat').count()==2
 first=cards[0]
 page.touchscreen.tap(*center(first))
 page.wait_for_timeout(365)
 shot('spread')
 assert js("!!$('.fanOpen')")
 for i in [1,2,0]:
  page.mouse.move(*center(cards[i]));page.mouse.down()
  page.wait_for_timeout(460)
  shot('read'+str(i))
  assert numbers('.readCard')==wanted[i],(i,numbers('.readCard'),errors)
  if i:page.mouse.up()
 page.mouse.move(430,232,steps=10)
 page.wait_for_timeout(105)
 shot('drag')
 assert numbers('.handFlight')==wanted[0]
 page.mouse.up()
 page.wait_for_selector('.mv-card .liveStat',state='attached')
 assert numbers('.mv-card')==wanted[0]
 page.wait_for_function('!busy')
 page.wait_for_timeout(380)
 shot('played')
 assert js("mine.board[0].atk===8&&mine.board[0].hp===3")
 assert numbers('.z0 .unit')==wanted[0]
 js("mine.hand=Array(10).fill(mine.hand[0]);drawBattle();HandUI.tap(0)")
 page.wait_for_timeout(400)
 shot('full')
 assert js("""$$('.handcard .liveStat').length===20&&$$('.handcard .liveStat').every(el=>{
    const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    return r.top+r.height/2<innerHeight&&hit.closest('.handcard')===el.closest('.handcard')
 })""")
 # A second weapon only gives Draenei attack, and repeated triggers must stack.
 js("""()=>{
   const id=code=>E.byCode(code).id;
   data.opt.motion=false;options();mine.mana=10;mine.attacks=0;mine.ready=true;
   mine.hand=[id('GDB_231'),id('GDB_441'),id('TIME_053')];
   page('match');
 }""")
 js("perform({type:'play',index:0})")
 for amount in ('4','6'):
  js("mine.attacks=0;mine.ready=true;perform({type:'attack',from:0,target:1})")
  assert numbers('.handcard')==[amount],(amount,js("mine.hand.map(id=>C(id).name)"),numbers('.handcard'))
 # Both original numbers had two digits. A shrunken copy must cover them and show the new cost.
 js("""()=>{
   const q=run.s.p[1],uid=run.s.next++,id=E.byCode('TLC_248').id;
   q.board=[{id,uid,atk:14,hp:28,maxHp:28,side:1,attacks:0,fresh:false,ready:false}];
   mine.hand=[E.byCode('MIS_919').id];mine.mana=10;page('match');
   return perform({type:'play',index:0,pos:0})
 }""")
 js("perform(E.actions(run.s).find(a=>a.type==='location'))")
 page.wait_for_timeout(120)
 shot('reduced')
 assert numbers('.handcard')==['1','1'],(numbers('.handcard'),js("mine.hand.map(id=>C(id).name)"))
 assert page.locator('.handcard .statDown').count()==2
 assert page.locator('.handcard .mana').text_content()=='1'
 page.mouse.move(*center(first));page.mouse.down()
 page.wait_for_timeout(490)
 shot('reducedRead')
 assert numbers('.readCard')==['1','1']
 page.mouse.up()
 assert not errors,errors
 print('OK 画师的美德、金色、衍生、预览、拖动、落地、10 张满手、仅加攻、连击叠加、木偶剧场')
 browser.close()
