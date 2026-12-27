"""Exercise real WW_0700 plays on both sides. No screenshots or saves outside a fresh browser profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw, pw.chromium.launch(channel='chrome') as browser:
    page=browser.new_page(offline=True,is_mobile=True,has_touch=True,viewport={'width':852,'height':393})
    errors=[]
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto((root/'App/index.html').as_uri())
    page.wait_for_selector('main.home')
    page.evaluate("""()=>{
      data.opt.music=data.opt.fx=false;data.opt.motion=true;options();
      const id=k=>E.byCode(k).id, playId=id('WW_0700');
      const original=ExpMotion.layer,animate=Element.prototype.animate;
      let trace;
      ExpMotion.layer=function(k,c,ms,delay,paint,...args){
        if(c?.code==='WW_0700'&&k.c?.id===playId){
          trace.ms=ms;
          const record=trace;
          return original(k,c,ms,delay,(...a)=>{paint(...a);record.frames++},...args)
        }
        return original(k,c,ms,delay,paint,...args)
      };
      Element.prototype.animate=function(frames,options){
        if(this.matches('.unit[data-uid]')&&frames[0]?.clipPath?.startsWith('inset('))
          trace.contacts.push([+this.dataset.uid,options.delay,this.isConnected]);
        return animate.apply(this,arguments)
      };
      window.westTest=async(n,count,mode)=>{
        clearTimeout(aiTimer);page('home');
        trace={contacts:[],frames:0,ms:0};
        const main=[['WW_0700',1],['CS2_029',1]];
        const used=new Set();
        for(const v of E.library){
          if(v.type==='unit'&&v.playable&&v.collectible&&v.jobs.includes('中立')&&
            v.constructedPool?.includes('狂野')&&!v.text&&!used.has(v.name)){
            main.push([v.code,1]);used.add(v.name)
          }
          if(main.length===30)break
        }
        const dup=mode==='duplicate'||mode==='reprint';
        if(dup)main[29]=[mode==='reprint'?'CORE_CS2_029':'CS2_029',1];
        const def={cl:'法师',main,total:30,side:[]};
        const s=E.constructedMatch('狂野',def,def,{first:n,seed:1427});
        E.mulligan(s,[]);
        run={mode:'constructed',constructed:{mode:'狂野',idx:0,enemyIdx:0},job:def.cl,deck:s.p[0].constructed.main,
          enemyJobs:[def.cl],opponents:[0],stage:'match',results:[],logs:[],choices:[],s};
        const p=s.p[n],q=s.p[1-n];
        p.hand=[playId];p.maxMana=p.mana=10;
        // Draw pile deliberately gives the opposite answer to the submitted list.
        p.deck=Array(dup?1:3).fill(id('CS2_171'));
        function put(owner,key,dormant=false){
          const c=E.byCode(key),uid=s.next++;
          owner.board.push({side:owner.side,uid,id:c.id,hp:c.hp,maxHp:c.hp,atk:c.atk,dormant,fresh:true,attacks:0});
          return uid
        }
        const ally=put(p,'ICC_407'),foes=[];
        for(let i=0;i<count;i++)foes.push(put(q,['EX1_096','EX1_110','CS2_171'][i%3]));
        const sleeper=mode==='mixed'?put(q,'CS2_171',true):null;
        s.events=[];page('match');clearTimeout(aiTimer);
        const ready=E.handHighlight(s,p,0),action=E.actions(s).find(a=>a.type==='play'&&a.index===0);
        if(!action||ready===dup)throw Error('unexpected deck verdict');
        await perform(action);clearTimeout(aiTimer);
        const ids=Array.from(document.querySelectorAll('main .unit[data-uid]'),el=>+el.dataset.uid);
        return {...trace,busy,ally,sleeper,foes,ids,ready,
          hero:C(p.heroCard).code,power:C(p.powerOverride).code,
          removed:s.events.filter(e=>e.type==='remove').map(e=>e.target),
          deaths:s.events.filter(e=>e.type==='death').length+q.deaths.length,
          board:q.board.map(v=>v.uid)}
      }
    }""")
    for side,count,mode in [(0,7,'full'),(1,4,'mixed'),(0,1,'single'),(0,3,'duplicate'),
                            (1,2,'reprint'),(0,0,'empty'),(0,2,'reduced')]:
        page.emulate_media(reduced_motion='reduce' if mode=='reduced' else 'no-preference')
        result=page.evaluate('a=>westTest(...a)',[side,count,mode])
        print(side,mode,result,flush=True)
        assert not errors, errors
        assert not result['busy'] and result['hero']=='WW_0700' and result['power'].startswith('WW_0700p')
        targets=result['foes'] if result['ready'] else []
        keep=[v for v in result['foes']+[result['sleeper']] if v and v not in targets]
        assert result['removed']==targets and result['board']==keep and not result['deaths']
        assert sorted(result['ids'])==sorted([result['ally'],*keep])
        if mode=='reduced':
            assert not result['frames'] and not result['contacts'] and not result['ms']
            continue
        assert result['frames']>1 and 0<result['ms']<3000
        assert (result['ms']<850)==(not targets)
        contacts=result['contacts']
        assert [i for i,d,live in contacts if live]==(targets[::-1] if side else targets)
        assert all(b[1]>a[1] for a,b in zip(contacts,contacts[1:]))
    print('PASS Reno hero, sweep order, opening deck, reprints, empty board, dormancy and reduced motion')
