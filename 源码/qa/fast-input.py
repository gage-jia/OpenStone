"""Web touch events during an in-flight spell, minion arrival and attack."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
setup="""kind=>{
 clearTimeout(aiTimer);RivalPlanner.stop();
 const id=k=>E.byCode(k).id,deck=Array(30).fill(id('CORE_GVG_085'));
 const s=E.create(deck,deck,{job:'法师',enemyJob:'猎人',first:0,seed:5520});
 E.mulligan(s,[]);const [p,q]=s.p;
 s.turn=17;
 for(const pl of s.p){
   pl.hand=[];pl.board=[];pl.follow=[];pl.mana=pl.maxMana=10;
   pl.turns=8;pl.hp=30;pl.armor=0;
 }
 p.hand=(kind==='unit'?['CORE_GVG_085','CORE_EX1_096']:kind==='same'?['CORE_CS2_029','CORE_CS2_029']:['CORE_CS2_029','CORE_GVG_085']).map(id);
 if(kind==='attack')for(const atk of [9,4]){
   p.board.push({id:id('TIME_053'),uid:s.next++,atk,hp:6,maxHp:6,side:0,attacks:0,ready:true,fresh:false})
 }
 run=data.run={mode:'underground',s,stage:'match',job:p.job,deck,choices:[],results:[],opponents:[0],enemyJobs:[q.job],logs:[]};
 s.events=[];page('match');clearTimeout(aiTimer);
}"""
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True,chromium_sandbox=True)
 for w,h in [(852,393),(667,375),(1194,553)]:
  page=b.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,device_scale_factor=2,offline=True)
  page.set_default_timeout(5500)
  issues=[]
  page.on('pageerror',lambda err:issues.append(str(err)))
  page.on('requestfailed',lambda r:issues.append(r.url[-95:]) if r.failure!='net::ERR_ABORTED' else None)
  ev=page.evaluate
  page.goto((root/'App/index.html').as_uri())
  client=page.context.new_cdp_session(page)
  def pos(css):
   return ev("""selector=>{
    const el=$(selector),r=el.getBoundingClientRect();
    const x=r.x+r.width*.5,y=Math.min(innerHeight-9,r.y+r.height*.46);
    if(!document.elementFromPoint(x,y)?.closest(selector))throw Error('off-centre '+selector);
    return [x,y]
   }""",css)
  def touch(t,xy=None):
   pts=[{'id':2,'x':xy[0],'y':xy[1]}] if xy else []
   client.send('Input.dispatchTouchEvent',{'type':'touch'+t,'touchPoints':pts})
  def stroke(src,dest,how='End'):
   touch('Start',src)
   touch('Move',dest)
   if how:touch(how)
  def status():
   return ev("""()=>({busy,drag:drag&&[drag.type,drag.k,drag.moving,drag.early],sel,
   hand:run.s.p[0].hand.map(i=>C(i).name),mana:run.s.p[0].mana,hp:run.s.p[1].hp,board:run.s.p[0].board.map(v=>[C(v.id).code,v.attacks])})""")
  for kind in ['same','spell','unit','attack','hold','cancel']:
   ev(setup,kind);page.wait_for_timeout(230)
   targeting=kind=='attack'
   first,second=([pos('.z0 .unit:nth-child('+str(i)+')') for i in (1,2)] if targeting else [pos('.handcard:nth-child('+str(i)+')') for i in (1,2)])
   head=pos('.h1 .hero');field=[w*.61,h*.48]
   stroke(first,field if kind=='unit' else head)
   assert ev('busy'),(kind,status(),issues)
   target=head if kind in ('same','attack') else field
   stroke(second,target,('Cancel' if kind=='cancel' else None if kind=='hold' else 'End'))
   if kind=='hold':
    assert ev('!!drag?.early&&drag.moving'),(kind,status(),issues)
    page.wait_for_function('!busy')
    assert ev("!!drag?.el.isConnected&&!!$('.handFlight')"),(kind,status(),issues)
    touch('Move',[w*.34,h*.4]);touch('End')
   elif kind=='attack':
    assert ev("busy&&!drag&&!$('.handAim')&&!!$('.queuedAttack')"),(kind,status(),issues)
   elif kind!='cancel':
    assert ev("busy&&!drag&&!sel&&!!$('.queuedPlay')&&!$('.handFlight,.handAim,.fanHeld')"),(kind,status(),issues)
   page.wait_for_function('!busy&&!drag')
   page.wait_for_timeout(120)
   r=status()
   assert not issues and not ev("!!$('.handFlight,.handAim,.handGap,.handGone,.queuedPlay')"),(kind,r,issues)
   if kind=='same':assert r['hp']==18 and r['mana']==2 and not r['hand'],r
   elif kind=='attack':assert r['hp']==17 and [x[1] for x in r['board']]==[1,1],r
   elif kind=='unit':assert len(r['board'])==2 and r['mana']==6 and not r['hand'],r
   elif kind=='cancel':assert r['hp']==24 and r['mana']==6 and len(r['hand'])==1,r
   else:assert r['hp']==24 and r['mana']==4 and len(r['board'])==1 and not r['hand'],r
   print('PASS',w,kind,r,flush=True)
  page.close()
 b.close()
