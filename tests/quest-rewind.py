"""Check quest pins, tooltip and rewind interactions offline at phone size."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw, pw.chromium.launch(channel='chrome', headless=True) as browser:
    p = browser.new_page(viewport={'width':852, 'height':393}, is_mobile=True, has_touch=True, offline=True)
    p.set_default_timeout(3500)
    errors = []
    p.on('pageerror', lambda err: errors.append(str(err)))
    p.on('requestfailed', lambda req: errors.append(req.url))
    p.goto((root / 'OpenStone.html').as_uri())
    p.wait_for_selector("main.home")
    p.evaluate("""()=>{
      data.opt.motion=false;data.opt.music=false;options();
      const deck=Array(30).fill(E.byCode('TIME_053').id);
      const s=E.create(deck,deck,{job:'牧师',enemyJob:'猎人',first:0,seed:49});
      E.mulligan(s,[]);
      run={mode:'underground',s,stage:'match',job:'牧师',deck,choices:[],results:[],opponents:[0],enemyJobs:['猎人'],logs:[]};
      const p=s.p[0];p.board=[];p.mana=p.maxMana=10;
      p.hand=['TLC_817','VAC_464','TIME_038'].map(k=>E.byCode(k).id);
      const play=()=>E.act(s,E.actions(s).find(a=>a.type==='play'&&a.index===0));
      play();play();
      page('match');clearTimeout(aiTimer)
    }""")
    assert p.locator('.questPin').count() == 2, errors
    if os.getenv('QUEST_SHOTS'):
        p.screenshot(path='quest.png')
    for i, title in enumerate(['任务', '支线任务']):
        box=p.locator('.conditionToken.quest').nth(i).bounding_box()
        p.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2)
        p.mouse.down()
        p.wait_for_selector('.questRead')
        assert title in p.locator('.questRead').text_content()
        p.mouse.up()
    p.evaluate("""()=>{
      const s=run.s;s.p[0].mana=10;
      E.act(s,E.actions(s).find(a=>a.type==='play'&&a.index===0));
      drawBattle()
    }""")
    p.wait_for_selector('.rewindActions')
    if os.getenv('QUEST_SHOTS'):
        p.screenshot(path='rewind.png')
    assert p.locator('.rewindResult').count()==2, errors
    assert '×3' in p.locator('.rewindRetry').text_content()
    p.locator('.choicePeek').tap()
    assert p.locator('.choiceLayer.peeking').count()==1
    p.locator('.choicePeek').tap()
    assert p.locator('.choiceLayer.peeking').count()==0
    p.locator('.rewindRetry').tap()
    p.wait_for_function("run.s.choice?.left===2")
    p.locator('.rewindKeep').tap()
    p.wait_for_function("!run.s.choice")
    assert not errors, errors
    print('PASS quest and side quest long-press, Rewind preview, peek, reroll and keep')
