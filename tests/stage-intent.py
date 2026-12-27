"""Exercise skill rendering and check the surface bounds of low-impact equipment."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw,pw.chromium.launch(channel='chrome') as browser:
    page=browser.new_page(offline=True,is_mobile=True,has_touch=True,viewport={'width':852,'height':393})
    page.goto((root/'OpenStone.html').as_uri())
    page.wait_for_selector('main.home')
    stats=page.evaluate("""async()=>{
      data.opt.motion=true;data.opt.music=data.opt.fx=false;options();
      const ids=Array(30).fill(E.byCode('TIME_053').id);
      const s=E.create(ids,ids,{job:'牧师',enemyJob:'猎人',first:0,seed:13});
      E.mulligan(s,[]);run={mode:'underground',s,stage:'match',job:'牧师',deck:ids,choices:[],results:[],opponents:[0],enemyJobs:['猎人'],logs:[]};
      page('match');clearTimeout(aiTimer);
      const at=id=>id==null?undefined:{x:id?431:416,y:id?43:347,w:68,h:73};
      const k={a:{type:'skill'},n:0,s,events:[],at,from:{x:523,y:341},width:852,height:393,speed:1};
      let touched=0,frames=0,maximum=0;const old=ExpMotion.layer,raf=window.requestAnimationFrame;
      const g=document.createElement('canvas').getContext('2d');
      ExpMotion.layer=(k,p,ms,delay,paint,src,dst,radius,veil)=>{
        if(!src||radius>105||veil||ms>760)throw Error('wide '+[ms,radius,veil]);
        maximum=Math.max(maximum,radius);touched++;paint(g,393,.43,.75,1)
      };
      let now=performance.now();
      window.requestAnimationFrame=fn=>{queueMicrotask(()=>{frames++;fn(now+=36)});return 0};
      const skills=[...E.jobs.map(j=>E.skillFor(j)),...E.library.filter(c=>c.type==='power').map(c=>({hero:'custom',powerCode:c.code,job:c.jobs[0],name:c.name,text:c.text}))];
      try{
        for(const skill of skills){
          const events=[{type:'skill',side:0,target:1}];
          if(/造成/.test(skill.text))events.push({type:'damage',target:1,value:1,side:1});
          else if(/召唤/.test(skill.text))events.push({type:'summon',target:4,side:0});
          else if(/抽/.test(skill.text))events.push({type:'draw',side:0});
          else if(/护甲/.test(skill.text))events.push({type:'armor',target:0,side:0});
          else if(/恢复/.test(skill.text))events.push({type:'heal',target:0,side:0});
          await Sorcery.power({...k,events,to:at(1),skill})
        }
        for(const c of E.library.filter(c=>StageIntent.quiet(c)))CardStage.event({...k,a:{type:'play'}},c,'main',at(0))
      }finally{window.requestAnimationFrame=raf;ExpMotion.layer=old}
      return {powers:skills.length,touched,frames,maximum}
    }""")
    print(stats)
    assert stats['touched']>=330 and stats['frames']>0
