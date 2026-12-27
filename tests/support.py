"""Exercise support casts, timing, both seats, and real deck/hand transitions offline."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
catalog=json.loads((root/'源码/catalog.json').read_text())
book=json.loads((root/'源码/stage-design.json').read_text())
local=[code for code,s in book.items() if s.get('local')]
assert all(catalog[c]['type']=='SPELL' and not book[c].get('area') for c in local)
assert set('BT_753 BT_427 CORE_CS2_023 RLK_048 SCH_427 EX1_164 VAC_907 CORE_EX1_606 TIME_031 BOT_568 DMF_058'.split()) <= set(local)
assert not set('CORE_CS2_029 CORE_CS2_028 CORE_EX1_129 CORE_EX1_259 RLK_035 CORE_CS1_112 CORE_CS2_032'.split()).intersection(local)
for code,expected in {'BT_514':'area','CS2_062':'area','BAR_546':'power','BT_429':'power',
                      'MIS_707':'draw','YOP_033':'draw','WORK_022':'buff','RLK_910':'buff'}.items():
    if code not in catalog:continue
    assert (book[code].get('area') if expected=='area' else book[code].get('local')==expected),code
with sync_playwright() as pw,pw.chromium.launch(channel='chrome') as browser:
    page=browser.new_page(offline=True,viewport=dict(width=852,height=393),has_touch=True,is_mobile=True)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.goto((root/'OpenStone.html').as_uri())
    page.wait_for_selector('main.home')
    stats=page.evaluate("""codes=>{
      data.opt.motion=true;data.opt.music=data.opt.fx=false;options();
      const canvas=document.createElement('canvas'),w=canvas.width=240,h=canvas.height=132;
      const g=canvas.getContext('2d',{willReadFrequently:true});
      g.translate(w/2,h/2);g.scale(.5,.5);
      let width=0,frames=0;
      for(const code of codes){
        const p=CardStage.get({s:{}},code),hit=CardStage.contact(p);
        const noisy={...p,kind:'wave',spread:[0,1200]};
        if(StageFields.veil(code,p,0,false,false,hit))throw Error('veil '+code);
        if(StagePanorama.role(code,noisy,false,true,{area:true})!=='local')throw Error('route '+code);
        let visible=false;
        for(const [j,time] of [hit*.63,hit,hit+.25*Math.min(p.d-hit,710),p.d*.48,p.d*.72].entries()){
          g.clearRect(-240,-132,480,264);
          CardStage.paint(g,noisy,code,time,hit,false,j%2,j===1?1:.33,1,j===2,1,{cards:3});
          const rgba=g.getImageData(0,0,w,h).data;
          let left=w,right=-1;
          for(let i=3;i<rgba.length;i+=4)if(rgba[i]>=18){
            const x=((i-3)/4)%w,y=Math.floor((i-3)/(4*w));
            if(Math.abs(x-w/2)>53||Math.abs(y-h/2)>53)throw Error('clip '+code);
            if(Math.max(rgba[i-3],rgba[i-2],rgba[i-1])<(p.score?4:30))throw Error('black '+code);
            visible=true;left=Math.min(left,x);right=Math.max(right,x)
          }
          width=Math.max(width,2*(right-left+1));frames++
        }
        if(!visible)throw Error('empty '+code)
      }
      const layer=ExpMotion.layer,start=CardStage.start;
      window.trace={};
      ExpMotion.layer=(k,p,ms,delay,draw,src,dst,r,veil,priority)=>{
        // Fatigue is a separately scheduled, bounded trail. It has its own priority.
        if(!src||veil||priority&&p.type!=='fatigue')trace.wide++;
        return layer(k,p,ms,delay,draw,src,dst,r,veil,priority)
      };
      CardStage.start=(k,id,pt,p,opts)=>{
        if(opts?.batch?.local)trace.hits.push([opts.batch.local,opts.batch.cards,Math.round(pt.x),Math.round(pt.y)]);
        return start(k,id,pt,p,opts)
      };
      window.example=([code,n,died,fatigue])=>{
        clearTimeout(aiTimer);page('home');busy=false;
        trace={hits:[],wide:0};
        const mode='狂野',idx=30,d=CONSTRUCTED[mode].decks[idx];
        const s=E.constructedMatch(mode,d,d,{first:n,seed:39041});
        run={mode:'constructed',constructed:{mode,idx,enemyIdx:idx},job:d.cl,deck:s.p[0].constructed.main,
          enemyJobs:[d.cl],opponents:[0],stage:'match',results:[],logs:[],choices:[],s};
        E.mulligan(s,[]);s.active=n;s.turn=18;s.choice=null;s.pending=[];
        const base=E.byCode('TIME_053').id;
        for(const p of s.p){
          p.board=[];p.hand=[];p.follow=[];p.hp=30;p.armor=0;p.mana=p.maxMana=8;p.cap=10;
          p.deck=fatigue?[]:Array(10).fill(base)
        }
        const p=s.p[n];p.zTurn={at:s.turn,died,hit:[],spellDmg:0};p.hand=[E.byCode(code).id];
        if(code==='RLK_048')for(let i=0;i<3;i++)
          p.board.push({id:base,uid:s.next++,atk:4,hp:5,maxHp:5,side:n,attacks:0,fresh:false});
        page('match');clearTimeout(aiTimer);
        const action=E.actions(s).find(a=>a.type==='play'&&a.index===0);
        if(!action)throw Error('Cannot play '+code);
        perform(action).then(()=>{clearTimeout(aiTimer);trace.done=true}).catch(e=>trace.error=e.stack)
      };
      return {count:codes.length,frames,width}
    }""",local)
    print(stats,flush=True)

    def cast(code,n=0,died=0,fatigue=False):
        page.evaluate('args=>example(args)',[code,n,died,fatigue])
        page.wait_for_function('trace.done||trace.error',timeout=14500)
        state=page.evaluate('()=>({...trace,hp:run.s.p.map(p=>p.hp),draw:run.s.events.filter(e=>e.type==="draw").length})')
        print(code,n,state,flush=True)
        assert not state.get('error') and not state['wide'] and not errors,(state,errors)
        return state

    for n in (0,1):
        check=cast('BT_753',n)['hits'][0]
        assert check[0]=='drain' and (check[2]<270 if not n else check[2]>570)
    assert cast('BT_427')['hits'][0][0:2]==['feast',0]
    for card,tag in [('BT_427','feast'),('CORE_CS2_023','wisdom'),('CORE_EX1_606','armor')]:
        state=cast(card,died=2)
        assert state['hits'][0][0]==tag
        assert state['draw']==(1 if tag=='armor' else 2)
        assert sum(h[0]=='lift' for h in state['hits'])==state['draw']
    tired=cast('CORE_CS2_023',fatigue=True)
    assert tired['hp'][0]<30 and tired['hits'][0][:2]==['wisdom',0]
    assert len({h[2] for h in cast('RLK_048')['hits'] if h[0]=='buff'})==3
    assert len({h[2] for h in cast('BOT_054')['hits'] if h[0]=='mana'})==2
    assert cast('EX1_164')['hits'][0][0]=='split'
    page.locator('[data-a="discover:0"]').click()
    page.wait_for_function('!busy && !run.s.choice')
    result=page.evaluate('trace')
    print('choice',result,flush=True)
    assert any(h[0]=='mana' and h[2]>570 for h in result['hits'])
    assert not result['wide'] and not errors,errors
    page.wait_for_function("!document.querySelector('.captureLayer,.stageVeil,.spellPlane')",timeout=6000)
