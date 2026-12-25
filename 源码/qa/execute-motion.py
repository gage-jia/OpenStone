"""Exercise direct removal with a full enemy row and the local hand fanned open."""
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome', headless=True, chromium_sandbox=True)
    page = browser.new_page(offline=True, is_mobile=True, has_touch=True, device_scale_factor=3,
                            viewport={'width': 852, 'height': 393})
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.goto((root/'App/index.html').as_uri())
    for code in ('CORE_CS2_108', 'WW_380'):
        info = page.evaluate("""async key=>{
          clearTimeout(aiTimer);RivalPlanner.stop();
          data.opt.motion=true;data.opt.music=data.opt.fx=data.opt.fast=false;options();
          const id=k=>E.byCode(k).id,deck=Array(30).fill(id('TIME_053'));
          const s=E.create(deck,deck,{seed:77271,job:'战士',enemyJob:'法师',first:0});
          E.mulligan(s,[]);
          const [p,q]=s.p;
          for(const pl of s.p){pl.board=[];pl.mana=pl.maxMana=10}
          p.hand=Array(9).fill(id('TIME_053'));p.hand[2]=id(key);
          for(let j=0;j<6;j++)q.board.push({id:id('CS2_200'),uid:s.next++,side:q.side,
              atk:6,hp:2,maxHp:7,attacks:0,fresh:false,ready:false});
          const victim=q.board[1].uid;
          s.events=[];
          run=data.run={mode:'underground',s,stage:'match',job:p.job,deck,choices:[],
                        results:[],opponents:[0],enemyJobs:[q.job],logs:[]};
          page('match');clearTimeout(aiTimer);HandUI.tap(2);
          const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
          await wait(375);
          const act=E.actions(s).find(a=>a.type==='play'&&a.index===2&&a.target===victim);
          if(!act)throw Error('No legal action for '+key);
          const times={bursts:0},start=performance.now();
          const obs=new MutationObserver(records=>{
            const t=Math.round(performance.now()-start);
            for(const r of records){
              for(const el of r.addedNodes){
                if(el.matches?.('.spellPlane')){times.cast=t;times.width=el.width}
                if(el.matches?.('.mv-raze')){times.bursts++;times.breakAt=t}
              }
              for(const el of r.removedNodes)if(el.matches?.('.spellPlane'))times.end=t;
            }
          });
          obs.observe(shell,{childList:true,subtree:true});
          await perform(act);clearTimeout(aiTimer);await wait(95);obs.disconnect();
          return {...times,events:s.events.map(e=>e.type),left:q.board.length,
                  removed:!q.board.some(u=>u.uid===victim),residue:!!$('.mv-raze,.spellPlane')};
        }""",code)
        print(code, info)
        assert info['left']==5 and info['removed'] and not info['residue'], info
        assert info['bursts']==1 and info['cast'] < info['breakAt'] <= info['end'], info
        assert 'damage' not in info['events'] and 'death' in info['events'], info
    assert not errors, errors
    print('PASS direct destruction begins before spell finishes, no damage ticks or lingering layers')
    browser.close()
