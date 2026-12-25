"""Run with python3 slide-aim.py ROOT. ROOT/App/index.html is the iOS bundle."""
from pathlib import Path
import sys,os
from playwright.sync_api import sync_playwright
here=Path(__file__).parent.resolve()
root=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else (here if (here/'App/index.html').exists() else here.parents[1])
setup="""kind=>{
 clearTimeout(aiTimer);RivalPlanner.stop();data.opt.fx=data.opt.music=false;options();
 const id=E.byCode('TIME_053').id,deck=Array(30).fill(id);
 const s=E.create(deck,deck,{job:'法师',enemyJob:'猎人',first:0,seed:5520});
 E.mulligan(s,[]);const [p,q]=s.p;s.turn=17;
 for(const pl of s.p){
   pl.hand=[];pl.board=[];pl.follow=[];pl.mana=pl.maxMana=10;
   pl.turns=8;pl.hp=30;pl.armor=0;pl.deck=deck.slice(0,18);
   for(const atk of (pl===p?[2,3,4,5]:[1,1,1]))pl.board.push({
     id,uid:s.next++,atk,hp:10,maxHp:10,side:pl.side,attacks:0,ready:true,fresh:false});
 }
 if(kind==='frozen')p.board[1].frozen=true;
 if(kind==='guard')q.board[0].guard=true;
 if(kind==='gone'||kind==='stale')q.board[1].hp=1;
 if(['reflow','jitter','switch','slow','withdraw'].includes(kind))q.board[0].hp=1;
 run=data.run={mode:'underground',s,stage:'match',job:p.job,deck,choices:[],results:[],opponents:[0],enemyJobs:[q.job],logs:[]};
 window.ally=p.board.map(u=>u.uid);window.foe=q.board.map(u=>u.uid);
 s.events=[];page('match');clearTimeout(aiTimer);
}"""
monitor="""()=>{
 const animate=Element.prototype.animate,measure=Element.prototype.getBoundingClientRect;
 window.trace=[];
 Element.prototype.animate=function(keys,options){
   const a=animate.call(this,keys,options);
   if(+this.dataset.uid===foe[1] && keys[0]?.easing==='cubic-bezier(.25,.1,.2,1)')window.slide=a;
   return a
 };
 window.probe=setInterval(()=>{
   if(!slideReady()||!drag?.aim||!drag.reticle?.isConnected||drag.early)return;
   const el=getUnit(foe[1]),t=drag.targets.find(t=>t.el===el);
   if(!t||drag.focus!==el)return;
   const r=measure.call(el),m=measure.call(drag.reticle),x=r.left+r.width/2,y=r.top+r.height/2;
   trace.push({t:Math.round(slide.currentTime),x,hit:Math.hypot(x-t.mid.x,y-t.mid.y),aim:Math.hypot(x-m.left-m.width/2,y-m.top-m.height/2)})
 },8);
 function slideReady(){return window.slide?.playState==='running'&&slide.currentTime>=25}
 window.teardown=()=>{clearInterval(probe);Element.prototype.animate=animate;window.slide=null};
}"""
gesture="""([type,uid])=>{
 const r=uid!=null&&getUnit(uid).getBoundingClientRect();
 if(r)window.xy=[r.x+r.width/2,r.y+r.height/2];
 const [clientX,clientY]=xy,el=type==='pointerdown'?document.elementFromPoint(...xy):main;
 el.dispatchEvent(new PointerEvent(type,{pointerType:'touch',pointerId:44,isPrimary:true,bubbles:true,clientX,clientY,button:0}))
}"""
def run(b):
 page=b.new_page(viewport={'width':852,'height':393},device_scale_factor=3,is_mobile=True,has_touch=True)
 page.set_default_timeout(10000)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto((root/'App/index.html').as_uri())
 ev=page.evaluate
 for kind in ['early','mid']:
  ev(setup,'reflow');page.wait_for_timeout(160)
  ev(monitor)
  ally,foe=ev('[ally,foe]')
  def stroke(src,dst,end=False):
   ev(gesture,['pointerdown',src]);ev(gesture,['pointermove',dst])
   if end:ev(gesture,['pointerup',None])
  stroke(ally[0],foe[0],True)
  if kind=='early':page.wait_for_timeout(60)
  else:page.wait_for_function("window.slide?.playState==='running'")
  stroke(ally[1],foe[1])
  page.wait_for_function('!busy && !!window.slide')
  page.wait_for_timeout(80)
  trace=ev('trace')
  ev('teardown()')
  assert trace and not errors,(kind,trace,errors)
  settled=ev("""()=>{const t=drag.targets.find(t=>t.el===drag.focus),r=t.el.getBoundingClientRect();
   return {uid:+t.el.dataset.uid,delta:Math.abs(r.left+r.width/2-t.mid.x),frame:!!drag.slideFrame}}""")
  med=lambda k:sorted(row[k] for row in trace)[len(trace)//2]
  print(b.browser_type.name,kind,len(trace),'median hitbox/reticle px',round(med('hit'),3),round(med('aim'),3),'max',round(max(r['aim'] for r in trace),3),'settled',settled,flush=True)
  if not os.environ.get('BASELINE'):
   assert len(trace)>=3 and med('hit')<2 and med('aim')<2 and max(r['aim'] for r in trace)<18 and settled['delta']<1 and not settled['frame'] and settled['uid']==foe[1],trace
  ev(gesture,['pointerup',None]);page.wait_for_function('!busy&&!drag')
  assert ev("E.entity(run.s,foe[1])?.hp===7&&E.entity(run.s,foe[2])?.hp===10&&!document.querySelector('.handReticle')") and not errors,errors
 page.close()
with sync_playwright() as pw:
 for engine in [pw.webkit,pw.chromium]:
  with engine.launch(**({'channel':'chrome','chromium_sandbox':True,'args':['--mute-audio']} if engine==pw.chromium else {})) as b: run(b)
