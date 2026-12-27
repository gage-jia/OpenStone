"""Compile local deck strings, sideboard hosts and card links for offline play."""
from pathlib import Path
import json,sys
from local_sources import source_dir
root=Path(__file__).resolve().parents[1]
source=Path(sys.argv[1]).expanduser() if len(sys.argv)>1 else None
data={}
for mode in ['狂野','标准']:
    html=(source_dir('炉石'+mode,source)/'卡牌图鉴.html').read_text()
    d=json.loads(html.split('const data=',1)[1].split(';\nconst {cards:',1)[0])
    entries={}
    for code,x in d['cards'].items():
        entries[code]={k:x[k] for k in ['n','type','cost','rare','rules','tags','rels','froms','kind','cl','display','note'] if k in x}
        entries[code]['path']='Cards/F'+code+'.webp' if x['path'] else ''
    decks=[{k:x[k] for k in ['idx','name','cl','code','main','side','band','covers','total','arch']} for x in d['decks']]
    assert len(decks)==33
    for k,x in enumerate(decks):
        assert k==x['idx'] and sum(n for i,n,_ in x['main'])==x['total']
        assert all(i in entries and entries[i]['path'] for i,n,h in x['main']+x['side'])
        assert x['band']==[i for i,n,h in x['side'] if h=='ETC_080']
        assert len(x['band'])==(3 if any(i=='ETC_080' for i,n,h in x['main']) else 0)
    data[mode]={'cards':entries,'decks':decks}
(root/'源码/constructed.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<','\\u003C'))
