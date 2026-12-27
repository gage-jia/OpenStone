"""Offline coverage and frame tests for spells, legendary, epic and battlecry minions, including products."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parents[1]
catalog=json.loads((root/'源码/catalog.json').read_text())
targets=[[code,c['type']=='MINION'] for code,c in catalog.items()
    if c['type']=='SPELL' or c['type']=='MINION' and (
        c['rarity'] in ('LEGENDARY','EPIC') or 'BATTLECRY' in c['mechanics'] or
        '战吼' in c['traits'] or '战吼：' in c['desc'])]
with sync_playwright() as pw,pw.chromium.launch(channel='chrome') as browser:
    page=browser.new_page(viewport=dict(width=852,height=393),is_mobile=True,offline=True,has_touch=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((root/'OpenStone.html').as_uri())
    page.wait_for_selector('main.home')
    results=page.evaluate("""targets=>{
      const stats={units:0,spells:0,adds:[0,0],skipped:[],frames:0,dark:0,empty:[],routes:new Set(),narrow:[]};
      const canvas=document.createElement('canvas');canvas.width=172;canvas.height=94;
      const g=canvas.getContext('2d',{willReadFrequently:true});g.translate(86,54);g.scale(.22,.22);
      for(const [code,unit] of targets){
        const c=E.byCode(code);
        if(!c||!c.playable)throw Error('Unresolved engine ID '+code);
        const p=CardStage.get({s:{}},c);
        if(!p){stats.skipped.push(code);continue}
        if(!Number.isFinite(p.d)||p.d<300||!StageFields.get(code))throw Error('Bad profile '+code);
        if(p.authored)stats.adds[+unit]++;
        for(const mode of ['竞技场','标准','狂野']){
          const k={s:{constructed:mode}};
          if(!CardStage.get(k,c)||unit&&!CardStage.get(k,c,'enter'))throw Error(mode+' '+code);
        }
        if(unit)stats.units++;else stats.spells++;
        stats.routes.add(StageFields.get(code).route);
        const hit=CardStage.contact(p,unit);
        if(!(hit>0&&hit<=p.d))throw Error('Bad contact '+code);
        let pixels=0,reach=0,vertical=0;
        for(const [j,t] of [hit*.51,hit*.88,hit,hit+(p.d-hit)*.08,p.d*.58,p.d*.91].entries()){
          g.clearRect(-500,-500,1000,1000);
          CardStage.paint(g,p,code,t,hit,unit,j%2,j%2?.4:1);
          const a=g.getImageData(0,0,172,94).data;
          for(let n=0;n<a.length;n+=4){
            if(a[n+3]<17)continue;
            pixels++;reach=Math.max(reach,Math.abs((n/4)%172-86));
            vertical=Math.max(vertical,Math.abs(Math.floor(n/4/172)-54));
            // Preserve legitimate ink outlines. A black matte has a solid interior.
            if(p.score){
              if(a[n+3]>230 && Math.max(a[n],a[n+1],a[n+2])<4){
                let square=true;
                for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){
                  const q=n+4*(172*y+x);
                  square=square && a[q+3]>230 && Math.max(a[q],a[q+1],a[q+2])<4
                }
                if(square) stats.dark++
              }
            }else if(Math.max(a[n],a[n+1],a[n+2])<30)stats.dark++
          }
          stats.frames++
        }
        if(!pixels)stats.empty.push(code);
        const local=StageFields.get(code).local;
        // Common minions land with a small stamp, never a field-sized spell.
        const tier=unit&&p.score?c.rarity:null;
        const lower=tier==null?13:[3,6,10,13][tier];
        // A vertical projectile or an upright prop can travel much farther along Y.
        const extent=p.score?Math.max(reach,vertical):reach;
        if(local?extent<3||extent>23:extent<lower)stats.narrow.push(code)
      }
      return {...stats,routes:stats.routes.size}
    }""",targets)
    print(results,flush=True)
    assert not results['skipped']
    assert not results['empty'] and not results['dark'] and not results['narrow'],results
    assert results['units']+results['spells']==len(targets)
    assert not errors,errors
