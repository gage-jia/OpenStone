"""Test the personal motion data, real card play, timing, cleanup, and transparent rendering."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
lib=json.loads((root/'源码/stage-data.json').read_text())
with sync_playwright() as pw, pw.chromium.launch(channel='chrome') as browser:
    page=browser.new_page(viewport=dict(width=852,height=393),offline=True,has_touch=True,
                          is_mobile=True,reduced_motion='no-preference',device_scale_factor=1)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((root/'OpenStone.html').as_uri())
    page.wait_for_selector('main.home')
    page.evaluate("""()=>{
      data.opt.motion=true;data.opt.music=false;options();
      window.record={};
      const cast=Sorcery.cast;
      Sorcery.cast=k=>{
        const contact=k.contact;
        k.contact=(list,meta)=>{
          if(list.some(e=>e.type==='damage'))record.damage.push(document.timeline.currentTime-(record.origin??record.started));
          contact?.(list,meta)
        };
        return cast(k)
      };
      const layerFn=ExpMotion.layer;
      ExpMotion.layer=(k,p,ms,delay,draw,...rest)=>{
        record.layers.push(ms);
        if(!record.origin)record.origin=document.timeline.currentTime;
        return layerFn(k,p,ms,delay,(g,h,t,d)=>{
          if(ms===record.layers[0])record.until=t*ms;
          draw(g,h,t,d)
        },...rest)
      };
      window.exercise=(mode,code,side=0)=>{
        page('home');busy=false;record={layers:[],damage:[]};
        const tap=code==='HERO_07bp',job=tap?'术士':'法师';
        const deck=Array(30).fill(E.byCode('TIME_053').id);
        if(mode==='竞技场'){
          const s=E.create(deck,deck,{first:side,job,enemyJob:'术士',seed:19});
          run={mode:'underground',job,enemyJobs:['术士'],deck,choices:[],results:[],s,logs:[],stage:'match',opponents:[0]};
        }else{
          const idx=30,d=CONSTRUCTED[mode].decks[idx];
          const s=E.constructedMatch(mode,d,d,{first:side,seed:39041});
          run={mode:'constructed',constructed:{mode,idx,enemyIdx:idx},job:d.cl,deck:s.p[0].constructed.main,
            enemyJobs:[d.cl],opponents:[0],stage:'match',results:[],logs:[],choices:[],s}
        }
        const s=run.s;E.mulligan(s,[]);s.active=side;s.choice=null;s.pending=[];
        for(const p of s.p){p.board=[];p.hand=[];p.hp=30;p.armor=0;p.follow=[];p.mana=p.maxMana=10}
        if(!tap)s.p[side].hand=[E.byCode(code).id];
        page('match');clearTimeout(aiTimer);
        const actions=E.actions(s).filter(a=>tap?a.type==='skill':a.type==='play'&&a.index===0);
        const action=actions.find(a=>a.target===1-side)||actions[0];
        if(!action)throw Error('unplayable '+code);
        record.started=document.timeline.currentTime;
        perform(action).then(()=>{record.finished=document.timeline.currentTime-record.started;clearTimeout(aiTimer)})
          .catch(e=>{record.failure=e.stack});
      }
    }""")
    def play(mode,card,side=0):
        page.evaluate('args=>exercise(...args)',[mode,card,side])
        page.wait_for_function('record.finished || record.failure',timeout=10500)
        state=page.evaluate('()=>({...record,hp:run.s.p.map(p=>p.hp),choice:run.s.choice?.ids.map(i=>C(i).code)})')
        print(mode,card,state,flush=True)
        assert not errors and not state.get('failure'),(errors,state)
        return state

    tap=play('竞技场','HERO_07bp')
    assert not tap['layers'] and tap['hp']==[28,30]
    assert page.evaluate("run.s.p[0].hand.length===1 && run.s.p[0].used")
    generic=play('标准','TIME_053')
    assert generic['layers'][0]==688  # common contact and short dust tail
    shot=play('竞技场','CORE_CS2_029')
    assert shot['layers'][0]==lib['scenes'][lib['cards']['竞技场']['CORE_CS2_029']['main']]['d']
    assert shot['hp']==[30,24] and abs(shot['damage'][0]-400)<85
    fire=play('狂野','CS2_062')
    assert fire['layers'] and fire['hp']==[27,27]
    assert abs(fire['damage'][0]-440)<95
    opponent=play('竞技场','CORE_CS2_029',1)
    assert opponent['layers'][0]==shot['layers'][0] and abs(opponent['damage'][0]-400)<85
    band=play('狂野','ETC_080')
    assert band['layers'][0]==7500 and 1500<=band['finished']<3800
    assert band['choice']==['CFM_790','LOOT_516','TID_714']
    page.locator('[data-a="discover:1"]').click()
    page.wait_for_function('!busy&&!run.s.choice')
    assert page.evaluate("C(run.s.p[0].hand.at(-1)).code==='LOOT_516'")
    page.wait_for_function("!document.querySelector('.captureLayer')",timeout=8500)
    last=page.evaluate('record.until')
    print('ETC final frame',last,flush=True)
    assert 7300<last<7500
    # Sample every distinct event profile, including ones reserved for triggered actions.
    print(page.evaluate("""lib=>{
      const cvs=document.createElement('canvas');cvs.width=cvs.height=96;
      const g=cvs.getContext('2d',{willReadFrequently:true});g.translate(48,48);g.scale(.36,.36);
      let frames=0,dark=0,blank=0,checked=0;const ids=new Map();
      for(const [mode,map] of Object.entries(lib.cards)){
        for(const [code,events] of Object.entries(map)){
          const k={s:{constructed:mode}};
          for(const [channel,index] of Object.entries(events)){
            const p=CardStage.get(k,code,channel);
            if(!p||p.s!==lib.scenes[index].s||p.d!==lib.scenes[index].d)throw Error([mode,code,channel].join());
            checked++;ids.set(index,code)
          }
        }
      }
      for(const [i,p] of lib.scenes.entries()){
        const hit=CardStage.contact(p,true);
        let visible=false;
        for(const ms of [hit*.51,hit,hit+(p.d-hit)*.13,p.d*.75,p.d*.95]){
          g.clearRect(-150,-150,300,300);
          CardStage.paint(g,p,ids.get(i)||'',ms,hit,true,0,1);
          const a=g.getImageData(0,0,96,96).data;
          for(let n=0;n<a.length;n+=4)if(a[n+3]>16){
            visible=true;
            if(Math.max(a[n],a[n+1],a[n+2])<30)dark++
          }
          frames++
        }
        if(!visible)blank++
      }
      if(dark||blank)throw Error(JSON.stringify({dark,blank}));
      return {checked,frames,dark,blank}
    }""",lib))
    assert not errors,errors
    page.close()
