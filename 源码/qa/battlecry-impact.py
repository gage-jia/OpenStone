"""Play actual battlecries and spells. Check the visual layer and the rules separately."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root = Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parents[2]
test = """async spec=>{
 const [code,state]=spec.split('/');
 clearTimeout(aiTimer);RivalPlanner.stop();
 Object.assign(data.opt,{music:false,fx:false,motion:true,fast:false,clock:false});options();
 const card=E.byCode(code),id=E.byCode('TIME_053').id,deck=Array(30).fill(id);
 const s=E.create(deck,deck,{job:'法师',enemyJob:'牧师',first:0,seed:1402});E.mulligan(s,[]);
 const [p,q]=s.p;
 const enemy={id,atk:8,hp:12,maxHp:12,uid:s.next++,side:q.side,ready:true,fresh:false,attacks:0};
 if(state==='healed')p.xCure=s.turn;
 q.board=[enemy];p.hand=[card.id];q.hand=[id];p.mana=p.maxMana=10;
 run=data.run={mode:'underground',s,stage:'match',job:p.job,deck,choices:[],results:[],opponents:[0],enemyJobs:[q.job],logs:[]};
 s.events=[];page('match');clearTimeout(aiTimer);
 const log={epic:0,legendary:0,spell:0,shake:0};
 const cry=ExpMotion.cry;
 ExpMotion.cry=function(k,dst,targets){
   if(targets.size&&k.cryCue){
     const a=k.cryCue.body,t=a.effect.getComputedTiming();
     log.rebound=Math.round(t.endTime-a.currentTime);
     log.progress=t.progress;
     a.finished.then(()=>log.landed=true,()=>log.landed=false)
   }
   return cry(k,dst,targets)
 };
 const ctx=CanvasRenderingContext2D.prototype,stroke=ctx.stroke,animate=Element.prototype.animate;
 ctx.stroke=function(...args){
   if(this.canvas.classList.contains('captureLayer')){
     if(this.strokeStyle==='#a454ff')log.epic++;
     if(this.strokeStyle==='#ff9225')log.legendary++;
   }
   if(this.canvas.classList.contains('spellPlane'))log.spell++;
   return stroke.apply(this,args)
 };
 Element.prototype.animate=function(keys,...args){
   if((this===fx||this.matches('.battle'))&&keys.some?.(key=>key.translate))log.shake++;
   return animate.call(this,keys,...args)
 };
 try{
   const action={type:'play',index:0,pos:0};
   if(card.target)action.target=enemy.uid;
   await perform(action);
   return {...log,busy,hp:q.board[0]?.hp,count:p.board.length,choice:!!s.choice}
 }finally{
   ctx.stroke=stroke;Element.prototype.animate=animate;ExpMotion.cry=cry
 }
}"""
with sync_playwright() as pw:
    for browser in (pw.webkit.launch(),pw.chromium.launch(channel='chrome')):
        page=browser.new_page(viewport={'width':852,'height':393},device_scale_factor=2,
                              is_mobile=True,has_touch=True)
        page.add_init_script('window.webkit={messageHandlers:{arenaTouch:{postMessage(){}}}}')
        errors=[]
        for proto in ['http','https']:page.route(proto+'://**/*',lambda r:r.abort())
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto((root/'App/index.html').as_uri())
        for code,expected,hp in [('BE_994','epic',6),('TOY_813','legendary',7),
                                 ('LOE_077','passive',12),
                                 ('CORE_BAR_313','passive',12),
                                 ('CORE_BAR_313/healed','epic',12),
                                 ('CORE_CS2_029','spell',6),('VAC_323','spell',11)]:
            r=page.evaluate(test,code)
            print(browser.browser_type.name,code,r,errors,flush=True)
            assert not errors and not r['busy'] and not r['shake']
            assert r.get('hp')==hp
            if code in ('BE_994','TOY_813'):
                assert r['landed'] and 0.55 < r['progress'] < 1 and 30 < r['rebound'] < 235, r
            else:
                assert 'rebound' not in r, r
            if expected == 'passive':
                assert r['epic']==r['legendary']==0, 'A passive bonus is not a battlecry'
            else:
                assert r[expected]>0
            assert r['count']==int(expected!='spell')
            page.wait_for_function("!fx.querySelector('.captureLayer,.spellPlane')",timeout=3000)
        browser.close()
