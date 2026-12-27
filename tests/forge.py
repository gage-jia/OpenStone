"""Offline mobile check: both seats forge, only the owner can see the upgraded face."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw,pw.chromium.launch(channel='chrome') as browser:
    page=browser.new_page(offline=True,is_mobile=True,has_touch=True,viewport={'width':852,'height':393})
    errors=[]
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.goto((root/'OpenStone.html').as_uri())
    page.wait_for_selector('main.home')
    for side in (0,1):
        page.evaluate('v=>window.captureHammer=v',bool(os.getenv('FORGE_SCREENSHOT')))
        page.evaluate("""n=>{
          clearTimeout(aiTimer);page('home');busy=false;
          data.opt.motion=true;data.opt.music=data.opt.fx=false;options();
          const mode='狂野',idx=30,d=CONSTRUCTED[mode].decks[idx];
          const s=E.constructedMatch(mode,d,d,{first:n,seed:39041});
          run={mode:'constructed',constructed:{mode,idx,enemyIdx:idx},job:d.cl,deck:s.p[0].constructed.main,
              enemyJobs:[d.cl],opponents:[0],stage:'match',results:[],logs:[],choices:[],s};
          E.mulligan(s,[]);s.active=n;s.turn=18;s.choice=null;s.pending=[];
          const c=E.byCode('TTN_039'),p=s.p[n];
          p.mana=p.maxMana=8;p.cap=10;p.hand=[c.id];p.board=[];
          page('match');clearTimeout(aiTimer);
          const a=E.actions(s).find(a=>a.type==='forge'&&a.index===0);
          if(!a)throw Error('no action');
          const result=window.proof={hammer:false,flash:false,exposed:false,back:false};
          const obs=new MutationObserver(list=>{
            for(const m of list)for(const el of m.addedNodes){
              if(el.classList?.contains('mv-forgeHammer'))result.hammer=true;
              if(el.classList?.contains('mv-forgeFlash')){
                result.flash=true;
                if(window.captureHammer){
                  window.stillEffects=[...document.querySelectorAll('.mv-forgeFlash,.mv-forgeHammer')].flatMap(node=>node.getAnimations());
                  for(const a of window.stillEffects){a.pause();a.currentTime+=95}
                }
              }
              if(el.classList?.contains('mv-back'))result.back=true;
              if(el.classList?.contains('mv-card')||el.textContent?.includes(c.name))result.exposed=true;
            }
          });
          obs.observe(document.querySelector('#fx'),{childList:true});
          perform(a).then(()=>{clearTimeout(aiTimer);obs.disconnect();
             Object.assign(result,{done:true,mana:p.mana,upgraded:p.hand[0]===c.forgedId,
             orphan:document.querySelectorAll('.mv-forgeFlash,.mv-forgeHammer').length})})
            .catch(e=>{result.error=e.stack})
        }""",side)
        if os.getenv('FORGE_SCREENSHOT'):
            page.wait_for_selector('.mv-forgeFlash',state='attached',timeout=5000)
            page.screenshot(path=f'forge-{side}.jpg')
            page.evaluate('stillEffects.forEach(a=>a.play())')
        page.wait_for_function('proof.done||proof.error',timeout=10000)
        state=page.evaluate('proof')
        print(side,state,errors,flush=True)
        assert not errors and state.get('done') and state['mana']==6 and state['upgraded'] and not state['orphan']
        assert state['hammer'] and state['flash']
        assert (state['back'] and not state['exposed']) if side else state['exposed']
