"""Both directions of visible card losses, end-turn hit targets and private state."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw,pw.chromium.launch(channel="chrome") as browser:
    page=browser.new_page(viewport=dict(width=852,height=393),has_touch=True,is_mobile=True,offline=True)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("requestfailed",lambda r:errors.append(r.url))
    page.goto((root/"App"/"index.html").as_uri())
    page.wait_for_selector("main.home")
    page.evaluate("""()=>{
      data.opt.music=false;data.opt.motion=false;options();
      window.hitTest=(side,key,full=false)=>{
        page('home');busy=false;clearTimeout(aiTimer);
        const def={cl:'术士',main:[['TIME_053',30]],total:30,side:[]};
        const s=E.constructedMatch('狂野',def,def,{first:side,seed:4});
        E.mulligan(s,[]);
        run={mode:'constructed',constructed:{mode:'狂野',idx:0,enemyIdx:0},job:def.cl,deck:s.p[0].constructed.main,
          enemyJobs:[def.cl],opponents:[0],stage:'match',results:[],logs:[],choices:[],s};
        const id=k=>E.byCode(k).id;
        for(const p of s.p){
          p.hand=[id('EDR_000')];p.deck=Array(24).fill(id('TIME_053'));p.mana=p.maxMana=10;
          if(full)for(let i=0;i<7;i++)p.board.push({uid:s.next++,id:id('CS2_171'),side:p.side,atk:1,hp:1,maxHp:1,ready:true,attacks:0});
        }
        if(key){
         s.p[side].hand=[id(key)];
         E.act(s,E.actions(s).find(a=>a.type==='play'&&a.index===0));remember(s);
         if(key==='VAC_340'){E.act(s,{type:'end'});remember(s)}
        }
        run.logs=JSON.parse(JSON.stringify(run.logs));
        page('match');clearTimeout(aiTimer);
        return run.logs;
      };
      window.icons=()=>Array.from(document.querySelectorAll('.battle .track .recent'),el=>el.getAttribute('aria-label'));
      window.revealCodes=()=>Array.from(document.querySelectorAll('.recordPeek [data-card]'),el=>C(+el.dataset.card).code)
    }""")
    def shot(tag):
        if os.getenv("HISTORY_SHOTS"):
            page.screenshot(path=str(Path(os.getenv("HISTORY_SHOTS"))/(tag+".png")))
    for side in [0,1]:
        for key in ["CORE_ICC_407","ICC_407","LEG_RLK_071","VAC_340"]:
            logs=page.evaluate("([side,key])=>hitTest(side,key)",[side,key])
            icons=page.evaluate("icons()")
            print(key,side,icons,errors,flush=True)
            assert len(icons)==(3 if key=="LEG_RLK_071" else 2)
            assert "流沙巨口" in icons[0]
            for index in [0,len(icons)-1]:
                el=page.locator(".battle .track .recent").nth(index)
                el.hover()
                page.mouse.down()
                codes=page.evaluate("revealCodes()")
                assert codes[0]==key and "TIME_053" in codes,codes
                if key=="LEG_RLK_071" and index:
                    assert "EDR_000" in codes
                if index and side==0:shot(key)
                page.mouse.up()
                assert not page.locator(".recordPeek").count()
    old=page.evaluate("""()=>{
     const logs=PlayHistory.append([],[
      {type:'draw',side:1}, {type:'gain',side:1}, {type:'secret',side:1,secretClass:'法师'},
      {type:'discard',side:0,id:E.byCode('CS2_029').id},
      {type:'burn',side:0,id:E.byCode('TIME_053').id}
     ]);
     run.logs=logs;drawBattle();clearTimeout(aiTimer);return icons()
    }""")
    assert len(old)==3 and '弃掉' in old[1] and '爆牌' in old[0] and '奥秘' in old[2]
    page.locator('.battle .track .recent').first.hover()
    assert page.evaluate("revealCodes()")==['TIME_053']
    page.mouse.move(10,10)
    for w,h in [(852,393),(667,375),(740,320),(1024,768)]:
        page.set_viewport_size({"width":w,"height":h})
        page.evaluate("()=>hitTest(0,null,true)")
        shot("end"+str(w))
        bounds=page.locator('.middle button.end').bounding_box()
        print(w,h,bounds,errors,flush=True)
        assert bounds['height']>=44 and bounds['width']>=76
        assert page.evaluate("""()=>{
          const end=document.querySelector('.middle button.end'),r=end.getBoundingClientRect();
          const hit=(x,y)=>document.elementFromPoint(r.x+x*r.width,r.y+y*r.height)?.closest('button');
          if(![[.5,.5],[.16,.5],[.85,.5],[.5,.16],[.5,.85]].every(([x,y])=>hit(x,y)===end))return false;
          return [...document.querySelectorAll('.zone .unit')].every(el=>{
            const a=el.getBoundingClientRect();
            return document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)?.closest('.unit')===el
          })
        }""")
        page.touchscreen.tap(bounds["x"]+bounds["width"]*.84,bounds["y"]+bounds["height"]*.5)
        page.wait_for_selector('.middle .end.wait',timeout=4500)
        page.evaluate("clearTimeout(aiTimer)")
        assert not page.locator('.middle [data-a=end]').count()
        assert page.evaluate("getComputedStyle(document.querySelector('.middle .end.wait')).pointerEvents")== 'none'
    assert not errors,errors
    print("History previews, private state, crowded board and touch target checks passed.")
