"""Extend the local build with its owner's framed cards, keeping existing save IDs."""
import argparse, json, importlib.util
from pathlib import Path
from local_sources import source_path
spec=importlib.util.spec_from_file_location('base',Path(__file__).with_name('rebuild-catalog.py'))
base=importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--collection',type=Path,help='Directory of the 炉石ALL card collection')
p.add_argument('--cards',type=Path,required=True)
p.add_argument('--ffmpeg',default='ffmpeg')
p.add_argument('--data-only',action='store_true')
a=p.parse_args()
read=base.load
root=source_path('炉石ALL',a.collection)
rows={r['卡牌编号']:r for r in base.rows(root/'卡牌总表.csv')}
traits={r['卡牌编号']:r for r in base.rows(root/'特性/逐卡特性.csv')}
raw={r['id']:r for r in read(a.cards)}
legacy=read(base.SRC/'compat.json')
catalog=read(base.SRC/'catalog.json')
draft=read(base.SRC/'draftdata.json')
positions={};next_id=1760
for i in legacy:
 if i in catalog and not catalog[i].get('constructedOnly'):continue
 if next_id==2000:next_id=4186
 positions[i]=next_id;next_id+=1
# Multiples of 8192 never encoded a valid card in previous versions. Use these
# stable slots for the extra prints, leaving old foil and gift numbering intact.
following=max([0]+[c['number']//8192 for c in catalog.values() if c.get('extended')])+1
sources={}
for i in sorted(rows):
 row,r,mark=rows[i],raw[i],traits[i]
 assert row['中文名']==r['name'] and int(row['DBF编号'])==r['dbfId']
 if row['卡面文件']:sources[i]=root/row['卡面文件']
 if i not in catalog:
  num=positions.get(i)
  if num is None:num=following*8192;following+=1
  c=catalog[i]=base.new_card(row,r,mark,num)
  if num>=8192:c['extended']=True
  if i in positions:c['priorOnly']=True
 c=catalog[i]
 c['dbfId']=r['dbfId']
 c['links']=base.union(c.get('links',[]),base.references(row['衍生与关联']))
 c['parents']=base.union(c.get('parents',[]),base.references(row['来源牌']))
 c['traits']=base.union(c.get('traits',[]),base.split(mark['特性与引用']))
 c['constructedPool']=[m for m in base.MODES if m in row['适用范围']] if r.get('collectible') else []
 if c['constructedPool']:c['collectible']=True
 if row['符文']:draft['runes'][i]=[row['符文'].count(k) for k in ('鲜血','冰霜','邪恶')]
 if r.get('countAsCopyOfDbfId'):c['samePrint']=r['countAsCopyOfDbfId']
 if r.get('classes'):c['jobs']=base.split(row['卡面职业'])
 if r.get('spellSchool'):c['spellSchool']=r['spellSchool']
 base.sync_location(c,r,row)
 if r.get('type')=='WEAPON':c['durability']=r.get('durability') or c.get('durability') or 1
 if r.get('type')=='HERO' and 'armor' in r:c['armor']=r['armor']
 if r.get('collectible') and r.get('set')!='VANILLA':
  c['printSet']=row['系列']
# Limited-time collectible cards used in the supplied deck lists.
for i in range(104,109):
 c=catalog.get('BE_EVENT_'+str(i))
 if c and c.get('collectible'):c['constructedPool']=list(base.MODES)
draft['deckHeroes']={str(c['dbfId']):int(k[5:7]) for k,c in raw.items()
 if k.startswith('HERO_') and c['type']=='HERO' and k[5:7].isdigit() and 0<int(k[5:7])<=11}
assert following<8192
assert len(catalog)==len(set(c['number'] for c in catalog.values()))
book=read(base.SRC/'handbook.json')
index={v['n']:n for n,v in enumerate(book['entries'])}
for rec in base.rows(root/'特性/特性目录.csv'):
 word=rec['词条']
 text=(root/'特性'/rec['文件路径']).read_text().split('\n\n',1)[1].split('\n相关卡例')[0].strip()
 g=book['groups'].index(rec['类别'])
 if word not in index:index[word]=len(book['entries']);book['entries'].append({})
 book['entries'][index[word]]=dict(n=word,g=g,s=[['规则与示例',text]],r=[],info='数据标识　'+rec['英文']+'\n含引用共 '+rec['关联卡数（含引用）']+' 个编号')
for i,row in traits.items():book['bycode'][i]=[[index[w] for w in base.split(row[role])] for role in base.ROLES]
for f,v in [('catalog.json',catalog),('draftdata.json',draft),('handbook.json',book)]:base.write(f,v)
print(len(catalog),'records',following-1,'new slots',len(sources),'framed',flush=True)
if not a.data_only:base.assets(a,catalog,sources)
