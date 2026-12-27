"""Fit the whole board, including very asymmetric summons, with no game or network writes."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
catalog=json.loads((root/'源码/catalog.json').read_text())
design=json.loads((root/'源码/stage-design.json').read_text())
deck=[(k,c['type']=='MINION') for k,c in catalog.items() if k in design
      and (c['type']=='MINION' and c.get('rarity')=='LEGENDARY' or c['type']=='SPELL' and design[k].get('area'))]
with sync_playwright() as api,api.chromium.launch(channel='chrome') as browser:
    page=browser.new_page(offline=True,has_touch=True,is_mobile=True,viewport={'width':852,'height':393})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((root/'OpenStone.html').as_uri())
    page.wait_for_selector('main.home')
    result=page.evaluate("""deck=>{
      const cvs=document.createElement('canvas'),W=cvs.width=216,H=cvs.height=100;
      const g=cvs.getContext('2d',{willReadFrequently:true});
      const stats={units:0,areas:0,frames:0,dark:0,narrow:[],missing:[],left:[],right:[],width:[]};
      for(const [i,[code,unit]] of deck.entries()){
        const p=CardStage.get({s:{}},code),d=StageFields.get(code);
        if(!p){stats.missing.push(code);continue}
        if(unit)stats.units++;else stats.areas++;
        const hit=CardStage.contact(p,unit);
        let best=0,edges=[0,0],height=0;
        for(const [j,ms] of [hit*.73,hit,Math.min(p.d-1,hit+153),p.d*.46,p.d*.57,p.d*.69].entries()){
          const side=(i+j)%2;
          const x=unit?[-211,211,0][j%3]:0,y=(unit?46:-46)*(side?-1:1);
          const ratio=[1,667*393/(375*852),1194*393/(553*852)][j%3];
          const scale=j===2?.65:1;
          const frame={x,y,scale,ratio,dose:1};
          g.resetTransform();g.clearRect(0,0,W,H);g.save();
          g.scale(W/852,H/393);g.translate(426+x,196.5+y);g.scale(scale/ratio,scale);
          CardStage.paint(g,p,code,ms,hit,unit,side,j===1?.28:1,1,false,ratio,null,frame);
          g.restore();
          let lo=W,hi=-1,top=H,bottom=-1;
          const pixels=g.getImageData(0,0,W,H).data;
          for(let q=0;q<pixels.length;q+=4){
            if(pixels[q+3]<30)continue;
            const col=(q>>2)%W,row=Math.floor((q>>2)/W);top=Math.min(top,row);bottom=Math.max(bottom,row);
            lo=Math.min(lo,col);hi=Math.max(hi,col);
            if(col<.2*W)edges[0]++;
            if(col>.8*W)edges[1]++;
            if(Math.max(pixels[q],pixels[q+1],pixels[q+2])<(p.score?4:30))stats.dark++
          }
          height=Math.max(height,(bottom-top+1)/H);best=Math.max(best,(hi-lo+1)/W);
          stats.frames++
        }
        // A cinematic prop may be narrow and tall. Require an actual subject
        // across at least a third of one axis. Light fields still span both edges.
        if(p.score?Math.max(best,height)<.33:best<.82||Math.min(...edges)<60)stats.narrow.push([code,best,edges]);
        stats.width.push(best);stats.left.push(edges[0]);stats.right.push(edges[1])
      }
      for(const name of ['width','left','right'])stats[name]=Math.min(...stats[name]);
      return stats
    }""",deck)
    print(result,flush=True)
    assert result['units'] and result['areas'] and not result['narrow'] and not result['missing']
    assert not result['dark'] and not errors,errors
    # Ordinary dust stays local. Hellfire uses only authored fire fronts,
    # including old prints, without the excluded source particle sheet.
    assert page.evaluate("""()=>{
      data.opt.motion=true;options();
      const s={},pt={x:255,y:171},k={s,n:0,width:852,height:393};
      const old=ExpMotion.layer,frames=[];
      ExpMotion.layer=(k,p,ms,delay,draw,src,dst)=>frames.push(!!src);
      try{
        const c=E.byCode('LOE_077');
        CardStage.arrive(k,E.byCode('TIME_053').id,pt,true,0,0);
        CardStage.arrive(k,c.id,pt,true,0,0);
        CardStage.react(k,c.id,pt);
        CardStage.react({...k,hidden:true},c.id,pt);
        CardStage.react({...k,preview:true},c.id,pt);
        for(const code of ['CS2_062','CORE_CS2_062','VAN_CS2_062']){
          if(!StageFields.get(code))continue;
          const p=CardStage.get(k,code);
          if(!p?.authored||StagePanorama.role(code,p,false)!=='field')return false;
        }
        CardStage.event(k,'CS2_062','main',pt);
        // The reply echoes the entrance locally. A second full-screen pass masks the next move.
        return JSON.stringify(frames)==='[true,false,true,false]'
      }finally{ExpMotion.layer=old}
    }""")
    assert not errors,errors
