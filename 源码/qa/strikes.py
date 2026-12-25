"""Offline, high-DPI mobile check of on-board states and actual strike animations."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys

with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=True, channel='chrome', chromium_sandbox=True)
    pg = browser.new_page(viewport={'width':852,'height':393}, has_touch=True,
                          is_mobile=True, device_scale_factor=3, offline=True)
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.on('requestfailed', lambda r: errors.append(r.url) if r.failure!='net::ERR_ABORTED' else None)
    pg.goto((Path(__file__).resolve().parents[2]/'App/index.html').as_uri())
    ev = pg.evaluate
    status = ev("""()=>{
      data.opt.fx=data.opt.motion=true; data.opt.music=data.opt.fast=false; options();
      const id=k=>E.byCode(k).id, deck=Array(30).fill(id('TIME_053'));
      const s=E.create(deck,deck,{job:'法师',enemyJob:'牧师',first:0,seed:78021});
      E.mulligan(s,[]);
      const [p,q]=s.p;
      for(const pl of s.p){
        pl.hand=[];pl.board=[];pl.mana=pl.maxMana=10;
      }
      p.hand=['EDR_260','CS2_029','TIME_000'].map(id);
      run=data.run={mode:'underground',job:p.job,deck,choices:[],stage:'match',
                    logs:[],enemyJobs:[q.job],opponents:[0],results:[],s};
      const add=(pl,code,atk,hp,extra={})=>{
        const u={id:id(code),uid:s.next++,side:pl.side,atk,hp,maxHp:hp,ready:!pl.side,attacks:0,fresh:false,...extra};
        pl.board.push(u);return u;
      };
      add(p,'DINO_435',1,4);
      add(p,'EDR_260',4,5,{guard:true});
      add(p,'EDR_001',6,6);
      add(p,'EDR_000',9,12);
      const egg=add(q,'TIME_045',1,4,{reborn:true,poison:true});
      const inv=add(q,'BRM_034',5,4,{immune:true});
      add(q,'BOT_700',2,3,{shield:true});
      add(q,'TIME_053',7,2);
      s.events=[];page('match');
      window.testHits={hits:[],echo:0,egg:egg.uid};
      new MutationObserver(records=>{
        for(const r of records)for(const el of r.addedNodes){
          if(el.matches?.('.contactFlash'))testHits.hits.push({
            power:+el.dataset.power,wave:!!fx.querySelector('.mv-shockwave'),
            ms:getUnit(testHits.attacker).getAnimations().filter(a=>a.effect.getKeyframes()
              .some(k=>k.transform?.includes('perspective'))).map(a=>a.effect.getTiming().duration)
          });
          if(el.matches?.('.mv-rebirthEcho'))testHits.echo++;
        }
      }).observe(fx,{childList:true});
      const choices=E.actions(s).filter(a=>a.type==='attack');
      return [!!getUnit(egg.uid).querySelector('.rebirth'),!!getUnit(inv.uid).querySelector('.immuneVeil'),
              choices.some(a=>a.target===egg.uid),!choices.some(a=>a.target===inv.uid)];
    }""")
    assert all(status),status
    pg.wait_for_timeout(450)
    if len(sys.argv)>1:
        pg.screenshot(path=sys.argv[1],quality=96,type='jpeg')
    portraits=ev("""[...document.querySelectorAll('.zone .piece .portrait .art')].map(el=>getComputedStyle(el).filter)""")
    assert len(portraits)==8 and all('blur(' not in f for f in portraits),portraits
    sample=ev("""async()=>{
      const s=run.s,[p,q]=s.p;
      for(const u of p.board.slice()){
        testHits.attacker=u.uid;
        await perform({type:'attack',from:u.uid,target:1});clearTimeout(aiTimer);
      }
      const after=q.hp;
      await perform({type:'play',index:1,target:testHits.egg});clearTimeout(aiTimer);
      const fresh=q.board.find(u=>u.id===E.byCode('TIME_045').id);
      return {...testHits,after,fresh:fresh?.hp===1&&!fresh.reborn&&fresh.uid!==testHits.egg
        &&!!getUnit(fresh.uid)&&!getUnit(fresh.uid).querySelector('.rebirth')};
    }""")
    print(sample,errors)
    hits=sample['hits']
    assert [h['power'] for h in hits]==[1,4,6,9]
    assert [h['wave'] for h in hits]==[False,False,True,True]
    assert all(len(h['ms'])==2 for h in hits)
    assert all(all(x<y for x,y in zip(a['ms'],b['ms'])) for a,b in zip(hits,hits[1:]))
    assert sample['after']==10 and sample['fresh'] and sample['echo']==1
    assert not errors,errors
    browser.close()
