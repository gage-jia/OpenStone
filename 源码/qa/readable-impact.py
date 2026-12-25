"""Check the landing effect and the lifetime of lethal damage feedback."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root = Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parents[2]
test = """async ()=>{
 clearTimeout(aiTimer); RivalPlanner.stop();
 Object.assign(data.opt,{music:false,fx:false,motion:true,fast:false,clock:false});options();
 const id=E.byCode('TIME_053').id, deck=Array(30).fill(id);
 const s=E.create(deck,deck,{job:'猎人',enemyJob:'牧师',first:0,seed:1412});E.mulligan(s,[]);
 const [p,q]=s.p;
 function piece(pl,atk,hp){
   const unit={id,atk,hp,maxHp:hp,uid:s.next++,side:pl.side,ready:true,fresh:false,attacks:0};
   pl.board=[unit];return unit.uid
 }
 const from=piece(p,5,2),target=piece(q,2,5);
 p.hand=[id];q.hand=[id];p.mana=p.maxMana=10;
 run=data.run={mode:'underground',s,stage:'match',job:p.job,deck,choices:[],results:[],opponents:[0],enemyJobs:[q.job],logs:[]};
 s.events=[];page('match');clearTimeout(aiTimer);
 // Paint only the entrance layer over the portrait at the landing beat.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=216;
 const g=canvas.getContext('2d'),bear=ExpMotion.lookup(E.byCode('EDR_227').id,1);
 ExpMotion.paint(g,bear,{x:108,y:108},393,.60,1,.99,'enter',0,1);
 const pixels=g.getImageData(0,0,216,216).data;
 let alpha=0,n=0,total=0;
 for(let y=0;y<216;y++)for(let x=0;x<216;x++){
   const a=pixels[(y*216+x)*4+3]/255;total+=a;
   if(((x-108)/24)**2+((y-108)/32)**2<1){alpha+=a;n++}
 }
 const sample={opacity:alpha/n,painted:total,seen:0,overlap:0,visible:0};
 let hitTime;
 const watch=()=>{
   const now=performance.now(),stars=[...fx.querySelectorAll('.mv-hit')];
   if(stars.length===2){
     hitTime??=now;
     sample.seen++;
     if(stars.every(x=>Number(getComputedStyle(x).opacity)>.8)){
       if(fx.querySelector('.mv-raze'))sample.overlap++;
       sample.visible=now-hitTime
     }
   }
   if(!sample.done)requestAnimationFrame(watch)
 };
 requestAnimationFrame(watch);
 await perform({type:'attack',from,target});
 sample.done=true;sample.removed=!p.board.length&&!q.board.length;sample.busy=busy;
 return sample;
}"""
with sync_playwright() as pw:
    for b in (pw.webkit.launch(),pw.chromium.launch(channel='chrome')):
        p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=2,is_mobile=True,has_touch=True)
        p.add_init_script('window.webkit={messageHandlers:{arenaTouch:{postMessage(){}}}}')
        for proto in ['http','https']:p.route(proto+'://**/*',lambda r:r.abort())
        errors=[]
        p.on('pageerror',lambda err:errors.append(str(err)))
        p.goto((root/'App/index.html').as_uri())
        result=p.evaluate(test)
        print(b.browser_type.name,result,errors,flush=True)
        assert result['opacity']<.45 and result['painted']>100
        assert result['removed'] and not result['busy']
        assert result['overlap'] and result['visible']>730
        p.wait_for_function("!fx.querySelector('.mv-hit,.mv-raze,.contactFlash')",timeout=2500)
        assert not errors,errors
        b.close()
