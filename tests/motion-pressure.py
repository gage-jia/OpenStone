"""Repeat real matches' actions on one mobile board. Uses synthetic board refill only."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw,pw.chromium.launch(channel='chrome') as b:
    page=b.new_page(offline=True,is_mobile=True,has_touch=True,viewport=dict(width=852,height=393),device_scale_factor=3)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("window.OpenStoneAndroid={postMessage(){}}")
    page.goto((root/'App/index.html').as_uri())
    page.wait_for_selector('main.home')
    dev=page.context.new_cdp_session(page)
    page.evaluate("""()=>{
      data.opt.music=data.opt.fx=false;data.opt.motion=true;options();
      const marks=[],mats=[],images=[];
      const decode=Image.prototype.decode,create=document.createElement.bind(document);
      document.createElement=(el,...rest)=>{
        const node=create(el,...rest);
        if(el==='canvas')mats.push(new WeakRef(node));
        return node
      };
      Image.prototype.decode=function(){
        images.push(new WeakRef(this));
        return decode.call(this);
      };
      const mode='狂野',idx=30,d=CONSTRUCTED[mode].decks[idx];
      const s=E.constructedMatch(mode,d,d,{first:0,seed:39041});
      run={mode:'constructed',constructed:{mode,idx,enemyIdx:idx},job:d.cl,deck:s.p[0].constructed.main,
        enemyJobs:[d.cl],opponents:[0],stage:'match',results:[],logs:[],choices:[],s};
      E.mulligan(s,[]);page('match');clearTimeout(aiTimer);
      const cards=E.library.filter(c=>c.playable&&c.type==='unit'&&c.cost<=5);
      window.action=async ([code,i])=>{
        clearTimeout(aiTimer);s.active=0;s.choice=null;s.pending=[];
        for(const p of s.p){p.board=[];p.hand=[];p.hp=30;p.armor=0;p.follow=[];p.mana=p.maxMana=10}
        const p=s.p[0];p.hand=[E.byCode(code).id,...cards.slice(i*8,i*8+7).map(c=>c.id)];
        drawBattle();clearTimeout(aiTimer);
        const all=E.actions(s).filter(a=>a.type==='play'&&a.index===0);
        const a=all.find(a=>a.target===1)||all[0];
        if(!a)throw Error('no action '+code);
        marks.push(new WeakRef(document.querySelector('.battle')));
        await perform(a);clearTimeout(aiTimer);
      };
      window.stat=()=>{
        const live=refs=>refs.map(ref=>ref.deref()).filter(Boolean);
        const pix=live(mats).map(c=>c.width*c.height);
        return {fx:fx.childElementCount,animations:document.getAnimations().length,boards:live(marks).length,
          canvasPixels:pix.reduce((a,b)=>a+b,0), imagePixels:live(images).reduce((a,i)=>a+i.naturalWidth*i.naturalHeight,0)}
      }
    }""")
    cards='CORE_CS2_029 TTN_075 TTN_862 BE_784 TTN_903'.split()
    states=[]
    for cycle in range(4):
        for i,c in enumerate(cards):
            page.evaluate('arg=>action(arg)',[c,len(cards)*cycle+i])
        page.wait_for_timeout(900)
        dev.send('HeapProfiler.collectGarbage')
        state=page.evaluate('stat()')
        state.update(dev.send('Memory.getDOMCounters'))
        state['JS']=dev.send('Runtime.getHeapUsage')['usedSize']
        print(cycle,json.dumps(state),flush=True)
        states.append(state)
    page.wait_for_timeout(4800)
    dev.send('HeapProfiler.collectGarbage')
    idle=page.evaluate('stat()')
    print('idle',idle,dev.send('Memory.getDOMCounters'),errors,flush=True)
    assert not errors,errors
    assert not idle['imagePixels'] and not idle['fx'],idle
    assert all(s['boards']<=2 and s['imagePixels']<=3*1024**2 for s in states),states
    assert states[-1]['jsEventListeners']<=states[0]['jsEventListeners']+2,states
    assert states[-1]['nodes']<=states[0]['nodes']+60,states
