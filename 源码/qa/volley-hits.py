"""Check actual contact frames and live DOM against the authoritative rules log."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os,subprocess,sys
src=Path(__file__).resolve().parents[1]
fixtures=json.loads(subprocess.check_output(['node','qa/exp-volleys.cjs','--json',*sys.argv[1:]],cwd=src))
with sync_playwright() as w:
 b=w.chromium.launch(channel='chrome',headless=True,chromium_sandbox=True)
 p=b.new_page(viewport={'width':852,'height':393},device_scale_factor=2,offline=True,is_mobile=True,has_touch=True)
 issues=[]
 p.on('pageerror',lambda e:issues.append(str(e)))
 p.on('requestfailed',lambda r:issues.append(r.url[-72:]) if r.failure!='net::ERR_ABORTED' else None)
 p.goto((src.parent/'手感试玩.html').as_uri())
 p.wait_for_selector('.z0 .place')
 ev=p.evaluate
 ev("""()=>{
   window.track=null;
   for(const name of ['cast','power','volley']){
     const orig=Sorcery[name];
     Sorcery[name]=async k=>{
       const contact=k.contact,retire=k.retire;
       const before=JSON.stringify(k.s);
       k.retire=uid=>{
         const el=k.at(uid)?.el;
         if(el?.style.visibility!=='hidden')track.died.push([uid,performance.now()-track.start]);
         retire(uid)
       };
       k.contact=(list,m)=>{
         const t=performance.now()-track.start;
         const result=contact(list,m);
         for(const e of list){
           if(!['shield','damage','heal'].includes(e.type))continue;
           if(name==='volley'&&e.type!=='heal')track.shots.push(k.events.indexOf(e));
           const el=k.at(e.target)?.el;
           const life=el?.querySelector('.life,.gem.ruby');
           const armor=+(el?.querySelector('.armor')?.textContent||0);
           const dead=el?.style.visibility==='hidden';
           const index=k.events.indexOf(e);
           track.hits.push([index,e.type,e.target,Math.round(t),life?+life.textContent:null,armor,!!dead,el?.classList.contains('shield')]);
         }
         return result
       };
       try{await orig(k)}
       finally{ k.contact=contact;k.retire=retire }
       if(before!==JSON.stringify(k.s))throw Error('mutated committed state')
     }
   }
 }""")
 for name,f in fixtures.items():
  ev("""({s,a})=>{
   clearTimeout(aiTimer);RivalPlanner.stop();fx.replaceChildren();
   const [p,q]=s.p;
   run=data.run={mode:'underground',stage:'match',job:p.job,deck:p.deck,s,choices:[],results:[],logs:[],opponents:[0],enemyJobs:[q.job]};
   data.opt.music=false;data.opt.fx=data.opt.motion=true;data.opt.fast=false;options();
   page('match');clearTimeout(aiTimer);
   window.track={hits:[],shots:[],died:[],start:performance.now()};
   window.played=perform(a)
  }""",f)
  if name=="lethal":
   p.locator('.endGesture[aria-label$="点击继续"]').tap(timeout=22000)
  results=ev("""async ()=>{
   await played;clearTimeout(aiTimer);
   track.ms=Math.round(performance.now()-track.start);
   return track
  }""")
  assert not issues,(name,issues)
  hits=results['hits'];expected=[(i,e) for i,e in enumerate(f['events']) if e['type'] in ('shield','damage','heal')]
  assert results['shots']==f['volleyIndices'],(name,results['shots'],f['volleyIndices'])
  if f['a']['type']=='attack':expected=[x for x in expected if x[0] in f['volleyIndices']]
  assert [h[0] for h in hits]==[i for i,e in expected],(name,hits,expected)
  for h,(i,e) in zip(hits,expected):
   assert not h[6],(name,'hidden at contact',h)
   if e['type']=='shield':assert not h[7],(name,'shield',h)
   else:assert h[4]==max(0,e['lifeAfter']) and h[5]==e['armorAfter'],(name,h,e)
  contacts=[h[3] for h in hits if h[1]!='heal']
  gaps=[v-u for u,v in zip(contacts,contacts[1:])]
  assert all(v>0 for v in gaps),(name,gaps)
  if name in ['last','repeat','armor','shield','mixed','switch','enemy']:
   assert all(v>=235 for v in gaps),(name,gaps)
  if name=='last':assert [h[4] for h in hits]==[2,1,0]
  for uid,t in results['died']:
   assert t>max(h[3] for h in hits if h[2]==uid),(name,'early death',uid,t)
  assert not ev("!!document.querySelector('.spellPlane,.digReward')"),name
  print('PASS',name,len(hits),'contacts, gaps',gaps,'ms, removals',len(results['died']),'duration',results['ms'],flush=True)
 b.close()
