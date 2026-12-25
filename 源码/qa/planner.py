"""Check the in-bundle worker, ownership of a delayed answer and fallback."""
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(channel="chrome",headless=True,chromium_sandbox=True)
    for available in [True,False]:
        pg=b.new_page(viewport={'width':852,'height':393},offline=True,has_touch=True,is_mobile=True)
        errors=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        if not available:
            pg.add_init_script('window.Worker=undefined')
        pg.goto((Path(__file__).resolve().parents[2]/'App/index.html').as_uri())
        pg.set_default_timeout(7200)
        ev=pg.evaluate
        result=ev("""async()=>{
          data.opt={motion:false,fx:false,music:false,fast:false,learn:true};options();
          const deck=Array(30).fill(E.byCode('TIME_053').id);
          const s=E.create(deck,deck,{job:'法师',enemyJob:'猎人',first:1,seed:78021});
          E.mulligan(s,[]);
          run=data.run={deck,stage:'match',job:'法师',s,results:[],logs:[],opponents:[0],enemyJobs:['猎人']};
          s.p[1].mana=s.p[1].maxMana=9;
          s.p[1].hand=['EX1_610','CS2_029','TIME_053','EDR_852'].map(k=>E.byCode(k).id);
          s.p[0].board.push({id:deck[0],uid:s.next++,atk:4,hp:9,maxHp:9,guard:true,side:0});
          for(let i=0;i<4;i++)s.p[1].board.push({id:deck[0],uid:s.next++,atk:i+2,hp:6,maxHp:6,side:1,fresh:false,ready:true,attacks:0});
          page('match');clearTimeout(aiTimer);
          const profile=ArenaMemory.read(data);
          const before=JSON.stringify(s);
          const move=await RivalPlanner.suggest(s,profile);
          const local=E.ai(s,profile);
          return [move,local,before===JSON.stringify(s)]
        }""")
        print('worker',available,result)
        assert result[2] and bool(result[0])==available
        if available:assert result[0]==result[1]
        ev('window.prior=JSON.stringify(run.s);queueAI()')
        pg.wait_for_timeout(60)
        ev("panel('pause')")
        pg.wait_for_timeout(810)
        assert ev("JSON.stringify(run.s)===prior")
        ev('close()')
        pg.wait_for_function("JSON.stringify(run.s)!==prior")
        assert not errors,errors
        print('PASS live queue, ignore suspended answer and resume')
        pg.close()
    b.close()
