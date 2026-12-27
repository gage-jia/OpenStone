"""Cover browser Worker and single-engine WKView with the same game."""
from pathlib import Path

from playwright.sync_api import sync_playwright

with sync_playwright() as pw, pw.chromium.launch(channel="chrome") as browser:
    results = []
    for ios in (False, True):
        p = browser.new_page(viewport={"width":852, "height":393}, is_mobile=True, has_touch=True, offline=True)
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        if ios:
            p.add_init_script("window.webkit={messageHandlers:{arenaTouch:{postMessage(){}}}}")
        p.goto((Path(__file__).resolve().parents[1]/"App/index.html").as_uri())
        p.wait_for_selector("main.home")
        assert p.evaluate("!document.getElementById('arenaRules')") == ios
        report = p.evaluate("""async()=>{
          const NativeWorker=window.Worker;
          let launched=0;
          window.Worker=class extends NativeWorker{
            constructor(...args){super(...args);launched++}
          };
          const set=CONSTRUCTED.狂野.decks;
          const s=E.constructedMatch('狂野',set[0],set[1],{first:1,seed:42});
          E.mulligan(s,[]);
          s.p[1].mana=s.p[1].maxMana=10;
          const scout=ArenaMemory.read(data),reference=E.ai(s,scout),before=JSON.stringify(s);
          const moves=[];
          for(let n=0;n<5;n++)moves.push(await RivalPlanner.suggest(s,scout));
          RivalPlanner.stop();
          return {launched,moves,reference,unchanged:before===JSON.stringify(s)}
        }""")
        assert not errors, errors
        assert report["launched"] == int(not ios), report
        assert report["unchanged"] and report["reference"]
        assert report["moves"] == [report["reference"]]*5
        results.append(report["reference"])
        p.close()
    assert results[0] == results[1]
    print("Same AI actions, unchanged state, zero iOS workers, one browser worker")
