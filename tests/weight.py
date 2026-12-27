"""Offline, touch-sized checks for contact feedback and the opponent clock."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw, pw.chromium.launch(channel='chrome') as browser:
    p = browser.new_page(viewport={'width':852,'height':393},has_touch=True,is_mobile=True,
                         reduced_motion='no-preference',offline=True)
    errors = []
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.add_init_script("""window.calls=[];window.OpenStoneAndroid={postMessage(x){
      calls.push([x,Math.round(performance.now()-window.started)])
    }}""")
    p.goto((Path(__file__).resolve().parents[1]/'OpenStone.html').as_uri())
    p.wait_for_selector("main.home")
    p.evaluate("""()=>{
      data.opt.motion=data.opt.haptics=true;data.opt.music=false;options();
      const ids=Array(30).fill(E.byCode('TIME_053').id);
      function init(first=0){
        const s=E.create(ids,ids,{job:'牧师',enemyJob:'猎人',first,seed:43});
        E.mulligan(s,[]);
        run={mode:'underground',s,stage:'match',job:'牧师',deck:ids,choices:[],results:[],opponents:[0],enemyJobs:['猎人'],logs:[]};
        for(const v of s.p){v.board=[];v.hand=[];v.mana=v.maxMana=10;v.follow=[]}
        s.active=first;s.events=[];s.choice=null;busy=false;calls.length=0;
        return s
      }
      window.contactTest=async(key,attack)=>{
        const s=init(),me=s.p[0],c=E.byCode(key);
        if(attack)me.board.push({side:0,id:c.id,uid:s.next++,atk:c.atk,hp:c.hp,maxHp:c.hp,ready:true,fresh:false,attacks:0});
        else me.hand=[c.id];
        page('match');clearTimeout(aiTimer);
        const a=E.actions(s).find(x=>attack?x.type==='attack'&&x.target===1:x.type==='play');
        if(!a)throw Error('no action '+key);
        window.started=performance.now();
        await perform(a);clearTimeout(aiTimer);
        return {feedback:calls.slice(),hp:s.p[1].hp,duration:Math.round(performance.now()-started),busy}
      }
      window.clockTest=async(cancel)=>{
        const s=init(1),me=s.p[1];me.hand=[ids[0]];page('match');clearTimeout(aiTimer);
        const task=E.actions(s).find(x=>x.type==='play');
        const saved=RivalPlanner.suggest;
        const seed=s.seed;
        RivalPlanner.suggest=async()=>task;
        try{
          const normal=rivalTiming.pause(s,task);
          const attack={type:'attack',from:4,target:0};
          const baseline=rivalTiming.pause(s,attack);
          s.events=[{type:'attack',side:1}];
          const follow=rivalTiming.pause(s,attack);
          s.events=[];const stable=seed===s.seed;
          const begin=performance.now();queueAI();
          await wait(384);
          const early=busy||!!me.board.length;
          if(cancel){panels.push('pause');queueAI()}
          for(let i=0;i<90&&!me.board.length;i++)await wait(24);
          const time=Math.round(performance.now()-begin);
          if(cancel)panels.pop();
          while(busy)await wait(32);
          clearTimeout(aiTimer);
          return {normal,baseline,follow,stable,early,count:me.board.length,time};
        }finally{RivalPlanner.suggest=saved}
      };
    }""")
    for k,attack,pulse in [('TIME_053',False,'hit'),('CS2_171',True,'hit'),('EX1_560',True,'heavy')]:
        result=p.evaluate('([k,a])=>contactTest(k,a)',[k,attack])
        print(k,result,flush=True)
        feedback=[name for name,ms in result['feedback'] if name!='brace']
        assert feedback==[pulse] and not result['busy']
        if attack: assert result['hp']<30
    for cancel in [False,True]:
        r=p.evaluate('x=>clockTest(x)',cancel)
        print('pause' if cancel else 'play',r,flush=True)
        assert r['stable'] and not r['early'] and r['normal']>=850
        assert r['follow']<r['baseline'] and r['count']==int(not cancel)
        if not cancel: assert r['time']>=r['normal']-30
    assert not errors,errors
    print('Feedback, contact and opponent clock passed.',flush=True)
