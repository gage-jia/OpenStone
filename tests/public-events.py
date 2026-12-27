"""Exercise the public queue on both sides in the offline mobile build."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw,pw.chromium.launch(channel='chrome') as chrome:
    page=chrome.new_page(viewport=dict(width=852,height=393),has_touch=True,is_mobile=True,offline=True)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto((root/'App'/os.getenv('EVENT_HTML','index.html')).as_uri())
    page.wait_for_selector('main.home')
    page.evaluate("""()=>{
      data.opt.motion=true;data.opt.music=false;options();
      window.shown=[];
      new MutationObserver(list=>{
        for(const m of list)for(const el of m.addedNodes)if(el.classList?.contains('mv-public'))shown.push(el.dataset.code);
      }).observe(fx,{childList:true});
      window.make=(side=0)=>{
        page('home');busy=false;shown.length=0;
        const def={cl:'法师',main:[['TIME_053',30]],total:30,side:[]};
        const d={...def,main:[['REV_018',1],['EDR_000',1],['TIME_053',28]]};
        const s=E.constructedMatch('狂野',d,def,{first:side,seed:623});
        run={mode:'constructed',constructed:{mode:'狂野',idx:0,enemyIdx:0},job:d.cl,deck:s.p[0].constructed.main,
          enemyJobs:[d.cl],opponents:[0],stage:'match',results:[],logs:[],choices:[],s};
        return s;
      };
      window.exercise=async(k,side)=>{
        const s=make(side);
        E.mulligan(s,[]);
        for(const p of s.p){p.hand=[];p.deck=Array(24).fill(E.byCode('CS2_029').id);p.mana=p.maxMana=10}
        s.p[side].hand=[E.byCode(k).id];
        page('match');clearTimeout(aiTimer);
        const a=E.actions(s).find(a=>a.type==='play'&&a.index===0);
        await perform(a);clearTimeout(aiTimer);
        return {shown,expected:Motion.publicQueue({events:s.events}).map(e=>C(e.id).code),pending:fx.querySelectorAll('.mv-public').length}
      };
    }""")
    page.evaluate("()=>{make();page('match');clearTimeout(aiTimer)}")
    assert not page.locator(".mulligan [data-a=home]").count()
    page.evaluate("()=>Opener.confirm(run.s)")
    opening=page.evaluate('shown')
    print("opening",opening,errors,flush=True)
    assert set(opening)=={'REV_018','EDR_000'} and len(opening)==2 and not errors
    for code,side in [('ICC_407',0),('TOY_372',1),('YOG_514',0),('EDR_000',0)]:
        result=page.evaluate("([k,n])=>exercise(k,n)",[code,side])
        print(code,result,errors,flush=True)
        assert result['shown']==result['expected'] and not result['pending'] and not errors
        if code=='TOY_372':
            assert len(result['shown'])>=4
        elif code=='ICC_407':
            assert result['shown']==['CS2_029']
        elif code=='EDR_000':
            assert not result['shown']
    widths=page.evaluate("""()=>{
      const tiers=[0,1,2].map(r=>E.library.find(c=>c?.type==='unit'&&c.rarity===r&&c.code&&!CardStage.openingOnly(c)));
      const widths=[],orig=ExpMotion.layer;
      try{
        const canvas=document.createElement('canvas');canvas.width=852;canvas.height=393;
        const g=canvas.getContext('2d',{willReadFrequently:true});
        ExpMotion.layer=(k,p,ms,delay,paint)=>{
          let max=0;
          for(let j=1;j<20;j++){
            g.clearRect(0,0,852,393);
            paint(g,393,j/20,1);
            const img=g.getImageData(0,0,852,393).data;let a=852,b=0;
            for(let i=3;i<img.length;i+=4)if(img[i]>8){const x=(i>>2)%852;a=Math.min(a,x);b=Math.max(b,x)}
            max=Math.max(max,b-a);
          }
          widths.push(max);
        };
        for(const c of tiers)CardStage.arrive({s:run.s,n:0},c.id,{x:426,y:196,h:72},true,0,0);
      }finally{ExpMotion.layer=orig}
      return widths;
    }""")
    print("tier widths",widths,errors)
    assert 15<widths[0]<100<widths[1]<220<widths[2]<450 and not errors
