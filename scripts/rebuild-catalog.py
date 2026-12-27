#!/usr/bin/env python3
"""Merge the owner's offline Chinese card sets into a personal OpenStone build.

No network access. Supply the original arena source directory, its sibling App/Cards
already installed, a local zhCN cards.json file and the parent of the two card sets.
Rebuilding preserves all classic ids in the existing arena and compatibility tables.
"""
import argparse, collections, csv, json, os, re, shutil, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from local_sources import source_dir

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT/'源码'
ART = ROOT/'App/Cards'
ROLES = ('自身特性','效果与条件','专项机制','引用与关联')
MODES = ('标准','狂野')
EXTRA_TAGS={'预备':'PREPARE','回溯':'REWIND','古神':'OLD_GOD','奇闻':'FABLED',
            '裂变':'SHATTER','微缩':'MINIATURIZE','扩大':'GIGANTIFY','支线任务':'SIDE_QUEST',
            '星舰组件':'STARSHIP_PIECE','法术迸发':'SPELLBURST','泰坦':'TITAN',
            '快枪':'QUICKDRAW','锻造':'FORGE','任务线':'QUESTLINE'}
def load(p):
    return json.loads(p.read_text(encoding='utf-8'))
def write(name, obj):
    p=SRC/name
    with tempfile.NamedTemporaryFile(dir=SRC,delete=False,mode='w',encoding='utf-8') as file:
        json.dump(obj,file,separators=(',',':'),ensure_ascii=False)
    os.replace(file.name,p)
def rows(p):
    with p.open(encoding='utf-8-sig',newline='') as f:
        return list(csv.DictReader(f))
def split(s):
    return [item for item in s.split('、') if item]
def union(*parts):
    return list(dict.fromkeys(item for part in parts for item in part))
def references(s):
    return re.findall('〔([A-Za-z0-9_]+)〕',s)
def sync_location(card,record,row):
    # In the supplied JSON, LOCATION uses health for its printed charges.
    # Refresh existing arena entries too, including old durability=1 imports.
    if record['type']!='LOCATION':return
    charges=int(record.get('health') or row.get('生命或耐久') or record.get('durability')
                or card.get('health') or card.get('durability') or 0)
    if charges<=0:raise ValueError('Missing location durability: '+record['id'])
    card['health']=card['durability']=charges
def new_card(row,record,labels,number):
    i=record['id']
    kind='POWER' if record['type']=='HERO_POWER' else record['type']
    generated=not record.get('collectible',False)
    text=row['效果说明']
    if '{' in text or i=='JAIL_EVENT_100t':text=labels['效果或说明']
    c=dict(id=i,number=number,name=record['name'],dbfId=record['dbfId'],
           cardClass=record.get('cardClass','NEUTRAL'),jobs=split(row['卡面职业']) or ['中立'],
           desc=text,type=kind,rarity=record.get('rarity','COMMON'),
           cost=record.get('cost',0),attack=record.get('attack',0),health=record.get('health',0),
           set=record['set'],traits=[],links=[],parents=[],collectible=not generated,
           group='衍生与关联' if row['收录类别']=='衍生与关联' else '传统对战',constructedOnly=True)
    for field in ('races','race','spellSchool','armor','overload','hideCost','elite','referencedTags'):
        if field in record:c[field]=record[field]
    if generated:c['generatedOnly']=True
    sync_location(c,record,row)
    if kind=='WEAPON':
        c['durability']=record.get('durability') or record.get('health') or 0
        c['health']=0
    if i=='JAIL_EVENT_100t':c['placeholderFor']='JAIL_EVENT_100'
    if text.startswith('已锻造'):c['forged']=True
    tags=set(record.get('mechanics',[]))
    tags.update(EXTRA_TAGS[tag] for tag in split(labels['自身特性']) if tag in EXTRA_TAGS)
    c['mechanics']=sorted(tags)
    return c
def integrate(args):
    original=args.arena
    catalog=load(original/'catalog.json')
    compat=load(original/'compat.json')
    draft=load(original/'draftdata.json')
    book=load(original/'handbook.json')
    if any(v.get('constructedOnly') for v in catalog.values()):
        raise ValueError('Specify the original, unmodified arena data directory using --arena.')
    bounds=load(original/'art-bounds.json')
    raw={r['id']:r for r in load(args.cards)}
    positions={}
    n=1760
    for key in compat:
        if key in catalog:continue
        if n==2000:n=4186
        positions[key]=n;n+=1
    assert n<=5000
    sources={}; bycode={}; byword={e['n']:e for e in book['entries']}
    labels={}; total=collections.Counter(); count0=len(catalog)
    direct=set(); mode_ids={}; explicit={}
    for mode in MODES:
        root=source_dir('炉石'+mode,args.desktop)
        index=rows(root/'卡牌总表.csv')
        mode_ids[mode]={r['卡牌编号'] for r in index}
        assert len(index)==len(mode_ids[mode])
        termroot=root/'特性'
        for term in rows(termroot/'特性目录.csv'):
            name=term['词条'];g=book['groups'].index(term['类别'])
            body=(termroot/term['文件路径']).read_text().split('\n\n',1)[1].split('\n相关卡例')[0].strip()
            if name not in byword:
                e=dict(n=name,g=g,s=[['规则与示例',body]],r=[],info='数据标识　'+term['英文'])
                book['entries'].append(e);byword[name]=e
            e=byword[name]
            if name=='任务' and mode=='狂野':
                e['s'].append(['狂野任务示例',body.split('\n\n')[1]])
            else:e['s']=[['规则与示例',body]]
        mapping={r['卡牌编号']:r for r in rows(termroot/'逐卡特性.csv')}
        assert set(mapping)==mode_ids[mode]
        for row in index:
            code=row['卡牌编号']
            assert raw[code]['name']==row['中文名']
            mark=mapping[code]
            records=bycode.setdefault(code,[])
            records.append((mode,row,mark))
            tags=labels.setdefault(code,{})
            for r,role in enumerate(ROLES):
                for t in split(mark[role]):
                    assert t in byword,t
                    tags[t]=min(r,tags.get(t,len(ROLES)))
            if row['收录类别']!='衍生与关联':direct.add(code)
            if row['卡面文件']:sources[code]=root/row['卡面文件']
    # 3001..4185 use the zero-gift range only; an actual Dark Gift always has a nonzero slot.
    nextid=3001
    for i in sorted(bycode):
        record=raw[i]
        current=bycode[i]
        if i not in catalog:
            mode,row,mark=next((x for x in current if x[1]['收录类别']!='衍生与关联'),current[0])
            num=positions.get(i,nextid)
            if i not in positions:nextid+=1
            if nextid>4186:raise ValueError('Constructed card id capacity exceeded.')
            catalog[i]=new_card(row,record,mark,num)
        c=catalog[i]
        sync_location(c,record,current[0][1])
        c['formats']=[t[0] for t in current]
        c['constructedPool']=[m for m,r,t in current if r['收录类别']!='衍生与关联' and record.get('collectible')]
        if c.get('constructedOnly') and i in direct:c['group']='传统对战'
        if not record.get('collectible'):c['collectible']=False
        for _,row,mark in current:
            c['traits']=union(c.get('traits',[]),split(row['特性与引用']))
            c['links']=union(c.get('links',[]),references(row['衍生与关联']))
            c['parents']=union(c.get('parents',[]),references(row['来源牌']))
            if row['符文']:
                draft['runes'][i]=[row['符文'].count(k) for k in ('鲜血','冰霜','邪恶')]
    ids=[c['number'] for c in catalog.values()]
    assert len(ids)==len(set(ids))
    assert not {c['number'] for c in catalog.values()}&{v for i,v in positions.items() if i not in catalog}
    assert sum(c['group']=='选牌' for c in catalog.values())==1041
    assert set(sources)==set(bycode)-{'JAIL_EVENT_100t'}
    idx={e['n']:n for n,e in enumerate(book['entries'])}
    book['roles']=list(ROLES)
    for i,c in catalog.items():
        work=[[] for _ in ROLES]
        for tag in sorted(set(c['traits'])&set(idx),key=idx.get):
            role=labels.get(i,{}).get(tag,3)
            work[role].append(idx[tag]);total[tag]+=1
        book['bycode'][i]=work
        assert all(j in catalog or j in compat for j in c['parents']+c['links']),i
    for e in book['entries']:
        word=e['n'];key=e['info'].split('\n')[0]
        counts='　'.join(m+' '+str(sum(word in labels[i] for i in mode_ids[m]))+' 张' for m in MODES)
        e['info']=key+'\n全部卡牌含引用共 '+str(total[word])+' 张。\n'+counts+'（两种模式可能收录同一张牌）'
    print('Arena',count0,'Newly visible',len(catalog)-count0,'Legacy ids reused',len(set(positions)&set(bycode)),
          'Latest id',nextid-1,'Handbook',len(idx),flush=True)
    for file,obj in [('catalog.json',catalog),('compat.json',compat),('draftdata.json',draft),('handbook.json',book),('art-bounds.json',bounds)]:
        write(file,obj)
    return catalog, sources

def assets(args, catalog,sources):
    """Pack the owner's framed prints for WebKit plus small board icons for the original renderer."""
    ART.mkdir(exist_ok=True,parents=True)
    def emit(code):
        source=sources[code]
        face=ART/('F'+code+'.webp'); thumb=ART/('A'+code+'.webp')
        if face.exists() and thumb.exists():return 0
        if not source.is_file():raise FileNotFoundError(source)
        # Thumbnail windows follow the existing card display apertures, at icon resolution only.
        crop={
           'MINION':'crop=202:262:155:89,scale=164:212',
           'HERO':'crop=206:240:153:108,scale=170:198',
           'POWER':'crop=172:172:170:150,scale=160:160',
           'SPELL':'crop=226:164:143:156,scale=192:140',
           'WEAPON':'crop=214:178:149:147,scale=180:150',
           'LOCATION':'crop=202:214:155:116,scale=178:188',
        }[catalog[code]['type']]
        with tempfile.TemporaryDirectory(dir=ART) as folder:
            f=Path(folder)/'f.webp';t=Path(folder)/'a.webp'
            cmd=[args.ffmpeg,'-hide_banner','-loglevel','error','-nostdin','-threads','1','-filter_threads','1','-i',str(source),
                 '-c:v','libwebp','-quality','93',str(f),'-vf',crop,'-c:v','libwebp','-quality','89',str(t)]
            subprocess.run(cmd,check=True)
            for src,dst in [(f,face),(t,thumb)]:
                assert src.read_bytes()[8:12]==b'WEBP' and src.stat().st_size>500
                os.replace(src,dst)
        return 1
    with ThreadPoolExecutor(max_workers=4) as executor:count=sum(executor.map(emit,sorted(sources)))
    # The Frog disguise is an internal placeholder, never an independent collectible print.
    for p in 'FA':
        src=ART/(p+'JAIL_EVENT_100.webp');dest=ART/(p+'JAIL_EVENT_100t.webp')
        if not dest.exists():shutil.copyfile(src,dest)
    missing=[code for code in catalog if any(not (ART/(p+code+'.webp')).is_file() for p in 'FA')]
    if missing:raise ValueError('Missing clips: '+str(missing[:10]))
    print('Additional printed faces and game icons',count,'Catalog',len(catalog),flush=True)

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--arena',type=Path,required=True,help='Original personal-edition source directory')
    p.add_argument('--desktop',type=Path,help='Parent of local sets, defaults to 本机资料 or Desktop')
    p.add_argument('--cards',type=Path,required=True,help='Local zhCN cards.json, same patch as card sets')
    p.add_argument('--ffmpeg',default='ffmpeg')
    p.add_argument('--data-only',action='store_true')
    args=p.parse_args()
    catalog,files=integrate(args)
    if not args.data_only:assets(args,catalog,files)
