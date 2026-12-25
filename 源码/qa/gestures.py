from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 browser=pw.webkit.launch()
 page=browser.new_page(viewport={'width':852,'height':393},has_touch=True,is_mobile=True)
 errors=[]
 page.on('pageerror',lambda err:errors.append(str(err)))
 page.on('requestfailed',lambda r:errors.append(r.url))
 page.goto((Path(__file__).resolve().parent.parent.parent/'App/index.html').resolve().as_uri())
 page.add_style_tag(content=':root{--side:59px;--btm:21px} *{-webkit-user-select:none;-webkit-touch-callout:none;touch-action:manipulation}')
 def go(js):return page.evaluate(js)
 def snap(name):
  page.wait_for_timeout(210)
 def center(el):
  r=page.locator(el).bounding_box()
  return [r['x']+r['width']/2,r['y']+r['height']/2]
 def move(src,dst,take=None):
  a=center(src); dest=center(dst) if isinstance(dst,str) else dst
  page.mouse.move(*a);page.mouse.down();page.mouse.move(*dest,steps=9)
  if take:snap(take)
  page.mouse.up();page.wait_for_timeout(420)
 def check(code):
  if errors or not go(code):
   snap('err')
   raise Exception((code,errors,go('[view,panels,sel,run.s.p[0].mana,run.s.p[0].hand.map(c=>C(c).name),Object.keys(run.s.p[0].board),run.logs.slice(-5)]')))
 go("""data.opt.music=false;data.opt.motion=false;data.opt.fx=false;options();data.offered=['法师','牧师','猎人'];page('jobs');click('job:0');while(run.deck.length<30)pick(run.choices[0],true);
 const prep=()=>{run.stage='match';run.s=E.create(run.deck,null,{job:'法师',enemyJob:'牧师',first:0,seed:123});E.mulligan(run.s,[]);const [p,q]=run.s.p;p.maxMana=p.mana=10; p.hand=[E.cards.find(x=>x.type==='unit'&&!x.text&&x.cost<=5).id,E.cards.find(x=>x.tradeable).id,E.cards.find(x=>x.forgeable).id];run.logs=[];page('match');window.mine=p;window.other=q};window.prep=prep;prep()""")
 move('.handcard:first-child',[232,125],'drag')
 check('mine.board.length===1')
 move('.handcard:first-child','.h0 .pile','trade');check("run.logs.some(x=>x.type==='trade')||mine.hand.at(0)===E.cards.find(x=>x.forgeable).id")
 move('.handcard:first-child','.h0 .pile','forge');check("C(mine.hand[0]).forged")
 move('.h0 .skill','.h1 .hero','skill');check('other.hp===29')
 go('mine.board[0].ready=true;mine.board[0].fresh=false;mine.board[0].atk=2;drawBattle()')
 move('.z0 .unit','.h1 .hero','attack');check('other.hp===27')
 go("prep();click('hand:0');click('hand:0')");snap('hand');check("!sel&&!$('.preview')&&!!$('.fanOpen')&&mine.hand.length===3")
 go("""click('cancel');mine.quest={id:E.byCode('TLC_460').id,n:2,goal:7,name:'源生之石',label:'2/7',detail:'发现7张牌。'};mine.secrets=[E.byCode('AV_226').id];mine.starAura=1;other.bTimers=[{kind:'sun',remain:2}];other.secrets=[E.byCode('EX1_610').id];mine.imbues=3;mine.imbued=true;drawBattle()""");snap('state')
 go("click('status:1')");check("!layer.innerText.includes(C(other.secrets[0]).name)");go("close();click('status:0')");snap('secrets')
 go("close();run.s.choice={side:0,ids:[2064,2068,2070,2066],title:'选择基础英雄技能'};drawBattle()");snap('choice')
 go("run.s.choice={side:0,ids:[2077,2078],title:'结果一、结果二、结果三、结果四 · 可回溯2次'};drawBattle()");snap('rewind')
 go("prep();run.s.clockAt=run.s.turn;run.s.left=1;data.opt.clock=true")
 page.wait_for_timeout(850)
 check("run.s.active===0&&!$('.rope')&&!$('[data-a=log]')")
 go("panel('pause')")
 check("!layer.innerText.match(/计时|动态特效|对战记录/)")
 print('OK Trade, forge, skill, attack, free placement, hidden secrets, hero powers, 4 choices, untimed play, settings.')
 browser.close()
