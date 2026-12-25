from pathlib import Path
from playwright.sync_api import sync_playwright
app=Path(__file__).resolve().parents[2]/'App'
with sync_playwright() as pw:
 browser=pw.webkit.launch()
 page=browser.new_page(viewport={'width':852,'height':393},has_touch=True,is_mobile=True)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('requestfailed',lambda r:errors.append(r.url))
 page.goto((app/'index.html').as_uri());page.set_default_timeout(4800)
 page.add_style_tag(content=':root{--side:59px;--btm:21px} *{-webkit-user-select:none;-webkit-touch-callout:none;touch-action:manipulation}')
 def go(js): return page.evaluate(js)
 def snap(name):
  page.wait_for_timeout(230)
 def center(el):
  r=page.locator(el).bounding_box()
  return [r['x']+r['width']/2,r['y']+r['height']/2]
 def move(src,dst,take=None,drop=True):
  a=center(src); dest=center(dst) if isinstance(dst,str) else dst
  page.mouse.move(*a);page.mouse.down();page.mouse.move(*dest,steps=9)
  if take:snap(take)
  if drop:release()
 def release():
  page.mouse.up();page.wait_for_function("!busy");page.wait_for_timeout(330)
 def tap(el):
  page.touchscreen.tap(*center(el));page.wait_for_function("!busy&&!$('.handFlight')");page.wait_for_timeout(225)
 def check(code):
  if errors or not go(code):
   snap('err');raise Exception((code,errors,go('[view,panels,sel,run.s.p[0].mana,run.s.p[0].hand.map(c=>C(c).name),Object.keys(run.s.p[0].board),run.logs.slice(-5)]')))
 print('init',errors)
 go("""window.oldCapture=Motion.capture;Motion.capture=(a,s)=>{window.last=a;const out=oldCapture(a,s);window.before=out.from;return out};true""")
 go("""data.opt.music=false;data.opt.motion=false;data.opt.fx=false;options();data.offered=['法师','牧师','猎人'];page('jobs');click('job:0');while(run.deck.length<30)pick(run.choices[0],true);
 const prep=()=>{run.stage='match';run.s=E.create(run.deck,null,{job:'法师',enemyJob:'牧师',first:0,seed:123});E.mulligan(run.s,[]);const [p,q]=run.s.p;p.maxMana=p.mana=10; p.hand=[E.cards.find(x=>x.type==='unit'&&!x.text&&x.cost<=5).id,E.cards.find(x=>x.tradeable).id,E.cards.find(x=>x.forgeable).id];run.logs=[];page('match');window.mine=p;window.other=q};window.prep=prep;window.ids=(...args)=>args.map(code=>E.byCode(code).id);prep()""")
 first='.handcard:first-child'
 move(first,[74,80]);check("mine.board.length===0&&!$('.handGone')&&!sel")
 move(first,[465,128],'drag');check('mine.board.length===1')
 check('before&&before.w>0&&before.h>0')
 move(first,'.h0 .pile','trade');check("run.logs.some(x=>x.type==='trade')||mine.hand.at(0)===E.cards.find(x=>x.forgeable).id")
 move(first,'.h0 .pile','forge');check("C(mine.hand[0]).forged")
 move('.h0 .skill','.h1 .hero','skill');check('other.hp===29')
 go('mine.board[0].ready=true;mine.board[0].fresh=false;mine.board[0].atk=2;drawBattle()')
 move('.z0 .unit','.h1 .hero','attack');check('other.hp===27')
 go("prep();data.opt.motion=true;options();mine.hand=ids('GDB_101','TLC_249','TLC_249','TIME_100','TOY_377','EDR_852','EDR_457','TLC_987','GDB_130','TIME_750');drawBattle()")
 snap('small')
 # Tapping a spread repeatedly must keep it open. The cards must keep their identity
 # and remain tappable after the last frame, even in a ten-card hand.
 check("""(()=>{for(let i=0;i<4;i++)HandUI.tap(0);
   return !sel&&!!$('.fanOpen')&&$$('.handcard').every(c=>c.getAnimations().length<=1)})()""")
 page.wait_for_timeout(340)
 check("$$('.handcard').every(c=>getComputedStyle(c).transform==='none')")
 tap(first);check("!!$('.fanOpen')&&!sel")
 snap('fan')
 page.mouse.move(*center('.handcard:nth-child(7)'));page.mouse.down();page.wait_for_timeout(500);snap('read');check("!!$('.handRead')&&!panels.length")
 release();check("!$('.handRead')&&!sel&&!!$('.fanOpen')")
 tap(first);check("!$('.preview')&&!sel&&!!$('.fanOpen')&&mine.hand.length===10&&mine.mana===10")
 tap(first);move(first,[430,245]);check('mine.board.length===1&&before?.w>0')
 move(first,[430,255]);check('mine.board.length===2')
 move(first,[440,245],'between',False)
 page.mouse.move(650,355,steps=5);release();check('mine.board.length===2&&mine.hand.length===8&&!sel')
 move(first,[425,245],'insert');check('mine.board.length===3&&last.pos===1')
 go("mine.mana=10;mine.hand=ids('TLC_987','EDR_852','GDB_130','TIME_750');drawBattle()")
 move('.handcard:last-child','.h1 .hero','spell');check('other.hp===27&&Number.isFinite(before.angle)')
 go("mine.hand=ids('VAC_327','EDR_852','GDB_130');drawBattle()")
 move(first,'.z0 .unit:first-child','battlecry',False)
 check("!!$('.handAim.locked')&&!!$('.unit.handFocus')&&!!$('.handReticle')&&!!$('.handFlight')&&!$('.handStage')")
 check("mine.board.length===3&&mine.hand.length===3&&sel?.type==='play'")
 release();check("!sel&&mine.board.length===4&&mine.board.some(u=>u.frozen)&&before?.w>0&&!$('.handReticle')&&!$('.handInsert')")
 print('OK',errors)

 go('prep()')
 go("mine.hand=Array(10).fill(E.byCode('TLC_249').id);drawBattle()")
 for n in [1,10,4,2,7]:
    el=f'.handcard:nth-child({n})'
    tap(el);check("!!$('.fanOpen')")
    tap(el);check("!sel&&!!$('.fanOpen')&&!$('.preview')&&!$('[data-a=use]')&&mine.hand.length===10&&mine.board.length===0&&mine.mana===10")
 tap(first);page.touchscreen.tap(230,160);page.wait_for_timeout(240);check("!$('.fanOpen')&&!sel")
 go("data.opt.motion=false;mine.mana=10;options()")
 for i in range(7):
   move(first,[420,245]);check('mine.board.length==='+str(i+1))
 move(first,[420,245]);check('mine.board.length===7&&mine.hand.length===3&&!sel&&!busy')
 go("mine.board.pop();mine.mana=10;mine.hand=ids('VAC_327','EDR_852','GDB_130');drawBattle()")
 move(first,[445,150]);check("!sel&&mine.board.length===6&&mine.hand.length===3&&!$('.handGone,.handStage')")
 move(first,'.z0 .unit:first-child',drop=False)
 page.mouse.move(630,370,steps=4);release()
 check("!sel&&mine.hand.length===3&&!$('.handGone,.handStage,.handAim,.handInsert')")
 go("data.opt.motion=true;options()")
 move(first,[445,150]);check("!sel&&mine.board.length===6&&mine.hand.length===3&&!$('.handGone,.handStage')")
 go("mine.mana=10;mine.hand=ids('TIME_750','GDB_101','TOY_006');drawBattle()")
 move(first,[330,177]);check("mine.hand.length===3&&!sel&&!$('.handGone')")
 # A motion on the hand must never count as a play if it returns home.
 move(first,'.h1 .hero',drop=False)
 check("!!$('.handFlight')&&!!$('.handAim.locked')&&!!$('.hero.handFocus')&&!!$('.handReticle')&&Math.abs(drag.rect.angle)<=10")
 page.mouse.move(660,359,steps=4)
 check("!$('.handFocus')&&!$('.handReticle')&&!$('.handAim.locked')")
 release();check("mine.hand.length===3&&!sel&&!$('.handGone')&&!$('.handFlight')&&!$('.handAim')")
 # Losing focus during a lifted throw must not resolve the spell.
 move(first,'.h1 .hero',drop=False)
 go("window.dispatchEvent(new Event('blur'))")
 release();check("!drag&&!sel&&!$('.handFlight,.handReticle,.handGone,.handAim,.handGap')&&mine.hand.length===3")
 # A hold can be resumed as a drag without a second tap.
 page.mouse.move(*center(first));page.mouse.down();page.wait_for_timeout(460)
 check("!!$('.handRead')&&!sel&&!panels.length")
 page.mouse.move(*center('.h1 .hero'),steps=9);check("!$('.handRead')&&!!$('.handAim')")
 release();check("mine.hand.length===2&&!sel&&!$('.handGone')")
 print('OK 10 cards, battlecry cancel, 7 units, bad targets, hold-to-drag, return-to-hand',errors)

 assert not errors, errors
 browser.close()
