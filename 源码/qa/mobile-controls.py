"""Run with Python, Playwright and local Chrome. Optional arguments specify width and height."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
app=Path(__file__).resolve().parents[2]/'App'
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True,chromium_sandbox=True)
 w,h=map(int,sys.argv[1:3]) if len(sys.argv)>2 else (1170,540)
 p=b.new_page(viewport={'width':w,'height':h},is_mobile=True,device_scale_factor=1,has_touch=True,offline=True)
 p.set_default_timeout(6500)
 errors=[]
 p.on('pageerror',lambda e: (errors.append(str(e)), print('ERROR',e)))
 p.on('requestfailed',lambda r:errors.append(r.url[-65:]) if r.failure!='net::ERR_ABORTED' else None)
 p.goto((app/'index.html').as_uri())
 e=p.evaluate
 def c(el):
  r=p.locator(el).first.bounding_box()
  return [r['x']+r['width']/2,min(h-6,r['y']+r['height']/2)]
 def check(s):
  if errors or not e('!!('+s+')'):
   raise ValueError((s,errors,e('[view,panels,sel,busy,!!drag,run.s.p[0].hand,run.logs.slice(-3)]')))
 e("""()=>{
 data.opt.music=data.opt.fx=data.opt.motion=false;options();
 window.prep=(opening=false)=>{
 const deck=E.cards.filter(x=>x.jobs.includes('法师')||x.jobs.includes('中立')).slice(0,30).map(x=>x.id);
 run={deck,stage:'match',job:'法师',logs:[],results:[],s:E.create(deck,null,{job:'法师',enemyJob:'德鲁伊',style:0,seed:64,first:0})};
 if(!opening)E.mulligan(run.s,[]);
 const [p,q]=run.s.p;window.mine=p;window.other=q;
 if(!opening){p.maxMana=p.mana=10;let pool=E.cards.filter(c=>c.type==='unit'&&!c.text&&c.cost<4);p.hand=[pool[0].id,pool.at(-1).id,pool[0].id,pool.at(-1).id];run.logs=p.hand.map(id=>({type:'play',id,side:0}));}
 page('match')
 };prep()}""")

 d=p.context.new_cdp_session(p)
 def finger(kind,xy=()):
  d.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[dict(x=xy[0],y=xy[1],id=1)] if xy else []})
  p.wait_for_timeout(40)
 e("mine.hand=['GDB_101','TLC_249','CS2_029','DEEP_017'].map(c=>E.byCode(c).id);run.logs=mine.hand.map(id=>({type:'play',id,side:0}));drawBattle()")
 p.touchscreen.tap(*c('.handcard'))
 p.wait_for_timeout(400)
 a=c('.handcard');z=c('.handcard:nth-child(2)')
 finger('touchStart',a);p.wait_for_function("!!$('.handRead')",timeout=400);check("$('.handRead')&&$('.fanOpen')&&drag.k===0")
 finger('touchMove',z);check("$('.handRead')&&drag.k===1")
 finger('touchEnd');check("!$('.handRead')&&$('.fanOpen')&&!sel")
 finger('touchStart',c('.recent'));check("$('.recordFace').dataset.card==mine.hand[3]")
 finger('touchMove',c('.recent:nth-child(2)'));check("$('.recordFace').dataset.card==mine.hand[2]")
 finger('touchMove',(w*.4,h*.23));check("!$('.recordPeek')")
 finger('touchEnd');check("$('.fanOpen')")
 finger('touchStart',a);finger('touchMove',(w*.61,h*.27));finger('touchEnd')
 p.wait_for_function('!busy');p.wait_for_timeout(330);check('mine.board.length===1&&E.sameCard(mine.board[0].id,E.byCode("GDB_101").id)')
 e('mine.board[0].guard=mine.board[0].shield=mine.board[0].lifesteal=true;drawBattle()')
 check("!$('.z0 .unit').innerText.match(/嘲讽|吸血|圣盾/)")
 finger('touchStart',c('.handcard'));p.wait_for_function("!!$('.handRead')",timeout=950);check("$('.handRead')");finger('touchCancel');check("!$('.handRead')&&!drag")
 print('PASS touch press, slide, release, history order, touch drop, cancel',w,h)
 p.goto((app.parent/'酒馆战棋.html').as_uri())
 p.wait_for_selector('.bgStart')
 check("view==='tavern'&&!$('.bgTimer')")
 print('PASS tavern launcher',errors)
 b.close()
