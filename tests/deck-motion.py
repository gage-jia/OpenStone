"""Offline smoke tests of deck flights, triggered casts and special summons."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
shots = os.getenv("DECK_SHOTS")
with sync_playwright() as pw, pw.chromium.launch(channel="chrome") as browser:
    page = browser.new_page(viewport={"width":852,"height":393}, has_touch=True,
                            offline=True, is_mobile=True, reduced_motion="no-preference")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("requestfailed", lambda req: errors.append(req.url.split("/")[-1]))
    page.goto((root/"App/index.html").as_uri())
    page.wait_for_selector("main.home")
    page.evaluate("""()=>{
      data.opt.music=false;data.opt.motion=true;options();
      const def={cl:'术士',main:[['TIME_053',30]],total:30,side:[]};
      const id=key=>typeof key==='number'?key:E.byCode(key).id;
      const seen=[];
      new MutationObserver(records=>{
        for(const record of records)for(const el of record.addedNodes){
          if(el.matches?.('.mv-deposit,.mv-deck-cast,.mv-recruit,.mv-deck-change,.mv-joust')){
            seen.push([el.matches('.mv-deposit')?'in':el.matches('.mv-joust')?'joust':el.matches('.mv-deck-change')?'special':el.matches('.mv-recruit')?'recruit':'cast',
              el.dataset.code||'',el.dataset.side||'',el.dataset.zone||'',el.querySelector('img')?.alt||''])
          }
        }
      }).observe(fx,{childList:true});
      window.testAction=async(key,side=0)=>{
        page('home');busy=false;seen.length=0;clearTimeout(aiTimer);
        const s=E.constructedMatch('狂野',def,def,{first:side,seed:913});
        E.mulligan(s,[]);
        run={mode:'constructed',constructed:{mode:'狂野',idx:0,enemyIdx:0},job:def.cl,deck:s.p[0].constructed.main,
          enemyJobs:[def.cl],opponents:[0],stage:'match',results:[],logs:[],choices:[],s};
        for(const p of s.p){p.hand=[];p.deck=Array(18).fill(id('CS2_171'));p.mana=p.maxMana=10}
        const p=s.p[side],q=s.p[1-side],end=['chain','full','burn','wake','long','moon','secret'].includes(key);
        const place=(owner,key)=>{
          const c=C(key),u={side:owner.side,id:key,uid:s.next++,atk:c.atk,hp:c.hp,maxHp:c.hp,ready:false,fresh:true,attacks:0};
          owner.board.push(u);return u
        };
        if(!end)p.hand=[id(key)];
        if(key==='TIME_028')p.deck.push(2306);
        if(key==='WW_398')p.hand.push(id('CS2_029'),id('ICC_407'));
        if(key==='CORE_CFM_790')q.hand=[id('ICC_407')];
        if(key==='TOY_886')p.deaths=[id('CFM_637')];
        if(key==='EX1_144'||key==='EX1_332')place(p,id('ICC_407'));
        if(['AT_058','REV_931'].includes(key))p.deck=Array(5).fill(id('TIME_053'));
        if(key==='JAM_005')place(p,id('TRL_541'));
        if(key==='CS1_113')place(q,id('ICC_407'));
        if(key==='wake'){const u=place(q,id('VAC_511'));u.dormant=true;u.wakeTurns=1}
        if(key==='long'){q.hp=q.maxHp=160;q.deck.push(...Array(15).fill(2306))}
        if(key==='moon'){q.moonSpells=3;q.deck.push(...Array(3).fill(id('CS2_029')))}
        if(key==='secret'){q.moonSpells=1;q.deck.push(id('EX1_287'))}
        if(key==='chain')q.deck.push(2306,2232);
        if(key==='full'){q.deck.push(2232);for(let i=0;i<7;i++)place(q,id('CS2_171'))}
        if(key==='burn'){q.deck.push(2306);q.hand=Array(10).fill(id('CS2_171'))}
        s.events=[];page('match');clearTimeout(aiTimer);
        const action=end?{type:'end'}:E.actions(s).find(a=>a.type==='play'&&a.index===0);
        if(!action)throw Error('no action '+key);
        await perform(action);clearTimeout(aiTimer);
        return {seen:seen.slice(),events:s.events.map(e=>[e.type,e.origin,e.returnedUid]),
          hp:q.hp,board:q.board.length,pending:fx.querySelectorAll('.mv-deposit,.mv-deck-cast,.mv-recruit,.mv-deck-change,.mv-joust').length,busy}
      }
    }""")
    def run(code, side=0, capture=''):
        page.evaluate("([key,n])=>{window.pending=testAction(key,n)}",[code,side])
        if shots and capture:
            page.wait_for_selector(capture,state="attached",timeout=12000)
            page.wait_for_timeout(376 if code!='VAC_933' else 468)
            page.screenshot(path=str(Path(shots)/(code+".png")))
        result=page.evaluate("()=>pending")
        print(code,side,result["seen"],result["events"],errors,flush=True)
        assert not errors and not result["pending"] and not result["busy"]
        return result
    for code,side,token,count,target in [
            ('VAC_933',0,'VAC_933t',6,0),('TIME_025',1,'TIME_025t',2,1),
            ('TIME_026',0,'TIME_025t',2,0),('BOT_511',0,'BOT_511t',1,1)]:
        r=run(code,side,'.mv-deposit')
        assert [entry[:4] for entry in r['seen']]==[['in',token,str(target),'shuffle']]*count
    r=run('chain',1,'.mv-deck-cast')
    assert [entry[1] for entry in r['seen']]==['VAC_933t','TIME_025t']
    assert r['hp']==27 and r['board']==1
    assert run('full',0)['board']==7
    assert not run('burn',1)['seen']
    assert run('TIME_028',0)['seen'][0][:2]==['cast','TIME_025t']
    r=run('WW_398',1)
    assert len(r['seen'])==2 and all(not item[1] and not item[4] for item in r['seen'])
    for code,source,count in [('LOOT_093','deck',3),('CORE_CFM_790','hand',1),('TOY_886','grave',1)]:
        r=run(code)
        assert sum(e[1]==source for e in r['events'])==count
        if source!='grave':
            assert sum(e[3]==source for e in r['seen'])==count
    assert any(e[2] is not None for e in run('EX1_144')['events'])
    for code in ['EX1_332','CS1_113','wake']:
        run(code)
    for k,mode in [('LOOT_541','deckSwap'),('SCH_428','deckOrder'),('TOY_529','deckClear')]:
        result=run(k)
        assert result['seen'] and all(t[3]==mode and not t[4] for t in result['seen'])
    assert any(e[0]=='liveRattle' for e in run('JAM_005')['events'])
    assert len(run('DRG_320')['seen'])==6
    r=run('AT_058',0,'.mv-joust')
    assert [v[:3] for v in r['seen']]==[['joust','TIME_053','0'],['joust','CS2_171','1']]
    assert len(run('REV_931',1)['seen'])==6
    assert any(e[0]=='deckPortal' for e in run('GDB_145')['events'])
    r=run('long',1)
    assert len(r['seen'])==4 and r['hp']==115
    r=run('moon',1)
    assert len(r['seen'])==3 and all(t[1]=='CS2_029' for t in r['seen'])
    assert not run('secret',0)['seen']
    page.emulate_media(reduced_motion="reduce")
    assert not run('VAC_933')['seen']
    assert not errors
    print('Deck motion checks passed.')
