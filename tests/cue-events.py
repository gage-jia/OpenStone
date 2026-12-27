"""Drive the real rule engine and inspect resolved clip channels. Never synthesize an ability log."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
light=json.loads((root/'scripts/stage-cues.json').read_text())
by_clip={str(v['clip']):code+'/'+part for code,d in light.items() for part,v in d.items()}
with sync_playwright() as pw,pw.chromium.launch(channel='chrome') as browser:
    page=browser.new_page(offline=True,is_mobile=True,has_touch=True,viewport={'width':852,'height':393})
    errors=[]
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
    page.goto((root/'App/index.html').as_uri())
    page.wait_for_selector('main.home')
    page.evaluate("""clips=>{
      data.opt.music=data.opt.fx=false;data.opt.motion=true;options();
      const def={cl:'法师',main:[['TIME_053',30]],total:30,side:[]};
      const layer=ExpMotion.layer,id=code=>E.byCode(code).id;
      const ctx=document.createElement('canvas').getContext('2d');
      let seen=[],only=false;
      ExpMotion.layer=function(k,p,ms,delay,paint,src,dst,radius,veil){
        if(p?.score?.art){
          const key=clips[p.score.art.clip];
          if(!key||!Number.isFinite(ms+delay)||ms<=0)throw Error('invalid timing '+key);
          seen.push(key);
          if(only){
            if(!src||veil)throw Error('unexpected field '+key);
            paint(ctx,393,.45,.75,1)
          }
        }
        if(!only)return layer.apply(this,arguments)
      };
      window.exercise=async(name,n,live)=>{
        only=!live;seen=[];page('home');clearTimeout(aiTimer);
        const s=E.constructedMatch('狂野',def,def,{first:n,seed:132});E.mulligan(s,[]);
        run={mode:'constructed',constructed:{mode:'狂野',idx:0,enemyIdx:0},job:def.cl,deck:s.p[0].constructed.main,
             enemyJobs:[def.cl],opponents:[0],stage:'match',results:[],logs:[],choices:[],s};
        const p=s.p[n],q=s.p[1-n];
        p.hand=[];p.mana=p.maxMana=10;
        const place=(o,key,hp=12)=>{
          const u={id:id(key),uid:s.next++,hp,maxHp:hp,atk:2,side:o.side,fresh:false,attacks:0,ready:true};
          o.board.push(u);return u.uid
        };
        const play=()=>E.actions(s).find(v=>v.type==='play'&&!v.index);
        const choose=key=>E.actions(s).find(v=>v.type==='choose'&&(!key||printCode(C(s.choice.ids[v.index]))===key));
        const use=uid=>E.actions(s).find(v=>v.type==='location'&&v.uid===uid);
        const set=(...keys)=>{p.hand=keys.map(id)};
        const prepare=a=>{if(!a||!E.act(s,a))throw Error('setup '+name)};
        const target=place(q,'CS2_171');let action;
        if(name.startsWith('EDR_100t')){
          const [seed,gift]=({EDR_100t6:[0,4],EDR_100t13:[2,5],EDR_100t5:[4,9],EDR_100t7:[17,8],EDR_100t3:[21,2]})[name];
          set('EDR_102');s.seed=seed;prepare(play());
          action=E.actions(s).find(a=>a.type==='choose'&&C(s.choice.ids[a.index]).darkGift===gift);
          if(!action)throw Error('no gift '+gift)
        }else if(name.startsWith('EX1_')||['TTN_940a','WORK_027t2','ONY_018t2','TIME_619t4'].includes(name)){
          if(name==='TTN_940a')place(p,'TTN_903');
          if(name==='EX1_160b')place(p,'ICC_407');
          set(({TTN_940a:'TTN_940',WORK_027t2:'WORK_027',ONY_018t2:'CORE_ONY_018',TIME_619t4:'TIME_619'})[name]||'CORE_'+name.slice(0,-1));
          prepare(play());action=choose(name);
          if(name==='ONY_018t2'){prepare(action);action=choose()}
        }else if(name==='TTN_075t'||name==='TTN_903t3'||name==='TTN_075t2'){
          const uid=place(p,name.slice(0,7));
          prepare(use(uid));action=choose(name);
          if(name==='TTN_075t'){prepare(action);action=choose()}
        }else if(name==='VAC_449'||name==='VAC_449t7'){
          set('CORE_CS2_029','CORE_CS2_009','VAC_449');prepare(play());
          if(name==='VAC_449t7')prepare(play());
        }else if(name==='VAC_923'||name==='back'){
          const uid=place(p,'VAC_923');place(p,'ICC_407');
          action=E.actions(s).find(a=>a.type==='attack'&&a.from===uid&&a.target===target);
          if(name==='back'){prepare(action);action=use(uid)}
        }else if(name==='TTN_951'){
          set(name);action=E.actions(s).find(a=>a.type==='forge')
        }else if(name==='CORE_EX1_289'||name==='CORE_EX1_414'){
          const uid=place(p,'CORE_EX1_414');
          if(name==='CORE_EX1_289')q.secrets=[id(name)];
          action=E.actions(s).find(a=>a.type==='attack'&&a.from===uid&&a.target===q.uid)
        }else if(name==='END_024'){
          q.secrets=[id(name)];place(p,'CS2_171');action={type:'end'}
        }else if(name==='WW_422'){
          q.secrets=[id(name)];set('CORE_CS2_029');
          p.follow=[{slot:0,id:p.hand[0],kind:{freshSpell:s.turn}}]
        }else if(name==='WW_375'){
          place(q,name);Object.assign(q.board.at(-1),{dormant:true,wakeTurns:1});action={type:'end'}
        }else if(name==='WW_337'){
          p.constructed.main=[id(name),id('CS2_171')];set(name)
        }else if(name==='CORE_NEW1_021'){
          place(q,name);action={type:'end'}
        }else if(name==='TIME_009'){
          p.deck=[id('TIME_009t1'),id('TIME_009t2')];set(name);
        }else if(name==='quest'){
          p.sideQuest={id:id('VAC_464'),code:'VAC_464',name:'尤朵拉的猎宝之旅',n:2,goal:3};
          set('CORE_CS2_009')
        }else if(name==='TIME_618t'){
          q.bHusk=true;q.corpses=5;q.hp=2;set('CORE_CS2_029');
          action=E.actions(s).find(a=>a.type==='play'&&a.target===q.uid)
        }else if(name==='TTN_811'){
          p.xOdyn=true;set('CORE_EX1_606')
        }else if(name==='TIME_000tb'){
          set('TIME_000');prepare(play());action=E.actions(s).find(a=>a.type==='choose'&&a.index===1)
        }else if(name==='TTN_859'){
          const v=place(q,name,1);set('CORE_CS2_029');
          action=E.actions(s).find(a=>a.type==='play'&&a.target===v)
        }else if(name==='VAC_525t2'){
          p.hand=[2591];s.bSandwiches=[[id('ICC_407')]]
        }else if(name==='TTN_450t'){
          q.deck=[id('TIME_053'),2232,id('TTN_450t3'),id('TTN_450t2'),id(name)];action={type:'end'}
        }else set(name);
        action??=play();
        if(!action)throw Error('action '+name);
        s.events=[];page('match');clearTimeout(aiTimer);
        if(live)await perform(action);
        else{
          const k=Motion.capture(action,s);
          prepare(action);
          k.events=s.events.filter(e=>!e.autoCast&&!(e.type==='gain'&&CardStage.subtle(e.id)));k.counteredPlays=new Set;
          ExpMotion.triggers(k)
        }
        clearTimeout(aiTimer);
        if(busy)throw Error('busy '+name);
        return seen
      }
    }""",by_clip)
    for name,side in [('EX1_154a',0),('EX1_154b',1),('EX1_160a',0),('EX1_160b',1),
                      ('TTN_940a',0),('TIME_619t4',0),('ONY_018t2',0),('WORK_027t2',0),
                      ('TTN_075t2',0),('TTN_075t',1),('TTN_903t3',1),('VAC_923',0),('back',0),
                      ('VAC_464',0),('quest',0),('TIME_009',0),('CORE_NEW1_021',1),('TIME_618t',0),
                      ('TIME_000tb',1),('TTN_811',0),('VAC_525',0),('VAC_420',1),('VAC_449',1),
                      ('EDR_100t6',0),('EDR_100t13',0),('EDR_100t5',0),('EDR_100t7',0),('EDR_100t3',0),('EDR_100t6',1),
                      ('CORE_EX1_289',0),('END_024',1),('WW_422',0),('WW_375',0),('WW_337',0),('VAC_420',0)]:
        result=page.evaluate('([k,n])=>exercise(k,n,false)',[name,side])
        print(name,side,result,flush=True)
        expected={'back':'VAC_923/change','VAC_923':'VAC_923/change','VAC_464':'VAC_464t/main',
                  'quest':'VAC_464t/trigger','TIME_009':'TIME_009t1/trigger','VAC_525':'VAC_525t1/trigger','CORE_NEW1_021':'CORE_NEW1_021/trigger'}.get(name)
        if name in ['VAC_420','WW_337']:expected=name+'t/trigger'
        if (name in ['VAC_420','VAC_449'] or name.startswith('EDR_100t')) and side:
            assert not result
        else:
            assert (expected or name+'/'+next(iter(light[name]))) in result
        if name.startswith('TTN_075'): assert result.count('TTN_075/trigger')==1
        if name=='TIME_009': assert 'TIME_009t2/trigger' in result
    for name,side,wanted in [
        ('TTN_940a',0,['TTN_940a/main','TTN_903/spawn']),('TTN_951',0,['TTN_951/forge']),
        ('TTN_951',1,[]),('VAC_449',0,['VAC_449/change']),('VAC_449t7',0,['VAC_449t7/main']),
        ('TTN_859',0,['TTN_859/death']),('VAC_525t2',0,['VAC_525t2/main']),
        ('CORE_EX1_414',0,['CORE_EX1_414/attack']),
        ('TTN_450t',0,['TTN_450t/main','TTN_450t2/main','TTN_450t3/main','VAC_933t/main'])]:
        result=page.evaluate('([k,n])=>exercise(k,n,true)',[name,side])
        print('live',name,side,result,flush=True)
        assert all(x in result for x in wanted) and (wanted or not result)
    assert not errors,errors
    print('PASS resolved event clips and private hand protections')
