"""Check in-place live lettering across a real hand and a history preview, offline."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw, pw.chromium.launch(channel="chrome") as browser:
    p=browser.new_page(viewport={"width":852,"height":393},is_mobile=True,has_touch=True,offline=True)
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.on("requestfailed",lambda r: errors.append(r.url))
    p.goto((root/"OpenStone.html").as_uri())
    p.wait_for_selector("main.home")
    p.evaluate("""()=>{
      data.opt.motion=false;data.opt.music=false;options();
      const deck=Array(30).fill(E.byCode('TIME_053').id);
      const s=E.create(deck,deck,{job:'牧师',enemyJob:'猎人',first:0,seed:49});
      E.mulligan(s,[]);
      run={mode:'underground',s,stage:'match',job:'牧师',deck,choices:[],results:[],opponents:[0],enemyJobs:['猎人'],logs:[]};
      const p=s.p[0];p.board=[];p.mana=p.maxMana=10;p.tentacles=p.xTentacle=4;
      p.hand=['GDB_142','CORE_SCH_713','YOG_514','EX1_620','CS2_029'].map(k=>E.byCode(k).id);
      s.lostCards=57;
      page('match');clearTimeout(aiTimer);
      const altered={...E.byCode('CORE_SCH_713'),xDonor:E.byCode('TIME_053').id,xHalf:'top',text:'在你施放一个法术后，下个回合你的对手法术的法力值消耗增加（1）点。'};
      const card=document.querySelectorAll('.handStock')[1];card.innerHTML=handFace(altered);
      fx.innerHTML='<div class="handRead"><div class="readCard recordPeek">'+PlayHistory.cardView(altered)+'</div></div>'
    }""")
    p.wait_for_timeout(600)
    if os.getenv("INK_SHOTS"):p.screenshot(path='match-ink.png')
    assert p.locator(".handStock .inkCost").count()>=1
    assert p.locator(".handStock .inkCost").first.text_content()
    assert p.locator(".handRead .liveRules").count()==1
    assert '对手法术' in p.locator(".handRead .liveRules").text_content()
    assert p.locator(".handStock .liveRules").count()>=2
    # The image must be clipped in print coordinates even when there is
    # letterboxing above the card in the preview.
    assert p.evaluate("""()=>{
      const gallery=document.querySelector('.handRead .recordFace');
      const c=E.byCode('GDB_142');
      gallery.style.cssText='width:155px;height:327px';
      gallery.innerHTML=handFace({...c,originalId:c.id,atk:7,hp:12})+CardInk.cost(c,5);
      const mask=getComputedStyle(gallery.querySelector('.basePrint')).clipPath;
      return ['67px','394px','118px'].every(px=>mask.includes(px))&&
        gallery.querySelector('.inkCost').textContent==='5'
    }""")
    assert not errors,errors
    print('PASS in-place cost, spliced text, tentacle and history faces offline')
