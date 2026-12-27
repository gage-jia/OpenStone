"""Swap privately with the bottom, without draw hooks or fatigue."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw, pw.chromium.launch(channel="chrome") as b:
    p=b.new_page(viewport={"width":852,"height":393},is_mobile=True,has_touch=True,offline=True)
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.goto((Path(__file__).resolve().parents[1]/"App/index.html").as_uri())
    p.wait_for_selector("main.home")
    p.evaluate("""()=>{
      data.opt.music=false;options();
      const id=k=>E.byCode(k).id, seen=[];
      new MutationObserver(records=>{
        for(const r of records)for(const el of r.addedNodes){
          if(el.dataset?.exchange)seen.push([el.dataset.exchange,el.classList.contains('mv-back')]);
        }
      }).observe(fx,{childList:true});
      window.swapTest=async(side,count)=>{
        seen.length=0;
        const def={cl:'法师',main:[['TIME_053',30]],side:[],total:30};
        const s=E.constructedMatch('狂野',def,def,{first:side,seed:89});
        E.mulligan(s,[]);
        run={mode:'constructed',constructed:{mode:'狂野',idx:0,enemyIdx:0},job:def.cl,deck:s.p[0].constructed.main,
          enemyJobs:[def.cl],opponents:[0],stage:'match',results:[],logs:[],choices:[],s};
        const player=s.p[side],a=['CS2_029','CS2_171','ICC_407','CS2_029'].map(id);
        const h=[2232,id('TIME_053'),id('EX1_560'),id('TSC_908'),id('YOG_514')].slice(0,count);
        player.hand=[id('TSC_908'),...a];player.deck=h.slice();player.mana=player.maxMana=10;
        page('match');clearTimeout(aiTimer);
        await perform(E.actions(s).find(x=>x.type==='play'&&!x.index));clearTimeout(aiTimer);
        const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),e=s.events.find(t=>t.type==='handExchange');
        return {seen,hidden:side&&[...e.incoming,...e.outgoing].some(Boolean),
          state:same(player.hand,h.splice(0,a.length).reverse())&&same(player.deck,[...a.reverse(),...h]),
          drawn:s.events.some(e=>['fatigue','draw','gain','deckCast'].includes(e.type)),busy,
          stale:!!document.querySelector('[data-exchange],.handcard.incoming,.handcard[style*="visibility: hidden"]')}
      }
    }""")
    for side,n in [(0,5),(1,2),(0,0)]:
        p.evaluate("a=>{window.fin=swapTest(...a)}",[side,n])
        if os.getenv("FINLEY_SHOTS") and n==5:
            for wave in ['out','in']:
                p.wait_for_selector('[data-exchange='+wave+']')
                p.wait_for_timeout(290 if wave=='out' else 452)
                p.screenshot(path='swap-'+wave+'.png')
        r=p.evaluate("window.fin")
        print(side,n,r)
        assert not errors,errors
        assert r["state"] and not any(r[x] for x in ("busy","stale","drawn","hidden"))
        assert r["seen"]==[[w,bool(side)] for w in ['out']*4+['in']*min(n,4)]
    print('PASS both sides, short/empty deck, no draw, fatigue or reveal')
