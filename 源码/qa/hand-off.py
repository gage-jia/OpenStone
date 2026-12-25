"""Check mid-action poses and targets in the local iPhone layout, including duplicate cards."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parents[2]
setup = """([side,code,index,spread])=>{
 clearTimeout(aiTimer);RivalPlanner.stop();
 Object.assign(data.opt,{music:false,fx:false,motion:true,fast:false,clock:false});options();
 const id=k=>E.byCode(k).id, deck=Array(30).fill(id('TIME_053'));
 const s=E.create(deck,deck,{job:'德鲁伊',enemyJob:'法师',first:side,seed:5520});
 E.mulligan(s,[]);s.turn=17;
 const p=s.p[side];
 for(const pl of s.p)Object.assign(pl,{hand:[],board:[],follow:[],mana:6,maxMana:8,turns:8,hp:30,armor:0,deck:deck.slice(0,18)});
 p.hand=Array(6).fill(id('CORE_CS2_029'));
 if(code)p.hand[index]=id(code);
 run=data.run={mode:'underground',s,stage:'match',job:s.p[0].job,deck,choices:[],results:[],opponents:[0],enemyJobs:['法师'],logs:[]};
 s.events=[];page('match');clearTimeout(aiTimer);
 if(spread)HandUI.tap(0);
 const css=side?'.backs i':'.bottomhand .handcard';
 const centers=()=>Array.from(document.querySelectorAll(css)).filter(el=>getComputedStyle(el).visibility==='visible' && el.getClientRects().length)
   .map(el=>locate(side?el:el.querySelector('.handStock')).x);
 window.probe={s,centers,side,index};
}"""
run_case = """async kind=>{
 const {centers,side,index,s}=probe;
 const action=kind==='turn'?{type:'end'}:{type:'play',index,target:kind==='hit'?1-side:null};
 const start=centers();start.splice(index,1);
 let glow;
 const paint=ExpMotion.paint;
 ExpMotion.paint=(g,p,pt,...rest)=>{
   if(p.code==='CORE_EX1_169'||p.code==='GAME_005')glow=[pt.x,pt.y].map(Math.round);
   return paint(g,p,pt,...rest)
 };
 const button=$('.middle .end');
 const target=locate($('.fanOpen')?$('.h0 .fraction'):$('.h0 .manaCount'));
 const begin=performance.now(),pending=perform(action);
 let first,mid,edge,elapsed;
 while(busy&&performance.now()-begin<6200){
   await new Promise(requestAnimationFrame);
   elapsed=Math.round(performance.now()-begin);
   if(kind==='turn'){
     const now=$('.middle .end');
     if(!edge&&now!==button)edge=now.getAnimations().some(a=>a.effect.getKeyframes().some(f=>f.transform?.includes('rotateX')));
     continue
   }
   const pos=centers();
   if(!first&&pos.some((x,i)=>Math.abs(x-start[i])>1))first=elapsed;
   if(!mid&&elapsed>=560)mid=pos;
 }
 if(busy)throw Error('Stuck action');
 await pending;
 ExpMotion.paint=paint;
 const hp=s.p[1-side].hp;
 return {first,mid,glow,edge,target:[target.x,target.y].map(Math.round),hp,mana:s.p[side].mana,
   clean:!$('.playedSlot,.incoming,.handGone,.handFlight,.spellPlane'),count:s.p[side].hand.length}
}"""
with sync_playwright() as pw, pw.webkit.launch() as browser:
    page=browser.new_page(viewport={'width':852,'height':393}, device_scale_factor=3, has_touch=True,is_mobile=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script('window.webkit={messageHandlers:{arenaTouch:{postMessage(){}}}}')
    for scheme in ('http','https'):
        page.route(scheme+'://**/*',lambda r:r.abort())
    page.goto((root/'App/index.html').as_uri())
    page.evaluate("queueAI=()=>{}")
    for side,code,index,spread,kind in [
        (0,None,2,False,'hit'),(0,None,5,True,'hit'),(1,None,0,False,'hit'),(1,None,3,False,'hit'),
        (0,'CORE_EX1_169',3,True,'mana'),(0,'GAME_005',4,False,'mana'),(0,None,0,False,'turn')
    ]:
        page.evaluate(setup,[side,code,index,spread])
        page.wait_for_timeout(370)
        result=page.evaluate(run_case,kind)
        page.wait_for_timeout(380)
        print(side,code,index,spread,kind,result,flush=True)
        assert result['clean'] and not errors,(errors,result)
        if kind=='turn':
            assert result.get('edge'), result
            continue
        assert result['count']==5 and result.get('first',9999)<450
        final=page.evaluate('probe.centers()')
        assert len(result['mid'])==len(final)==5 and all(abs(a-b)<1.5 for a,b in zip(result['mid'],final)),(result,final)
        if kind=='mana':
            assert result['glow']==result['target'] and result['mana']==7,result
        else:
            assert result['hp']==24 and result['mana']==2,result

    # Stop at the first frame of each slide so the check is independent
    # of frame rate. The eighth entry must retire without reusing its index.
    page.evaluate(setup,[0,None,2,False])
    page.evaluate("""()=>{
      for(let i=0;i<12;i++){
        const tray=$('.track'),entry=tray.firstElementChild;
        const y=entry?.getBoundingClientRect().top;
        run.logs.push({side:i%2,type:'play',id:E.byCode(i%2?'CORE_CS2_029':'CORE_EX1_169').id});
        drawBattle(true);
        if(tray!==$('.track')||tray.childElementCount!==Math.min(i+1,8)||
           [...tray.children].some((el,j)=>+el.dataset.history!==i-j))
          throw Error('stale or replaced history');
        if(!entry)continue;
        const slide=tray.getAnimations()[0];
        slide.pause();slide.currentTime=0;
        const origin=entry.getBoundingClientRect().top;
        slide.finish();
        if(entry!==tray.children[1]||Math.abs(y-origin)>1||entry.getBoundingClientRect().top-y<15)
          throw Error('discontinuous history slide');
      }
    }""")
    assert not errors,errors
