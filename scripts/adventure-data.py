# coding: utf-8
"""Pack the player's local adventure directory into the offline game."""
import sys,json,re
from collections import defaultdict,Counter
from pathlib import Path
from local_sources import source_path
root=Path(__file__).resolve().parents[1];src=root/'源码'
base=source_path('炉石冒险',sys.argv[1] if len(sys.argv)>1 else None,'数据表')
read=lambda f:json.loads(f.read_text(encoding='utf-8'))
modes=read(base/'冒险数据.json')['modes'][:17]
more=read(base/'选牌与机制.json');meta=read(src/'adventure-map.local.json')
cards={**read(src/'compat.json'),**read(src/'catalog.json'),**read(src/'adventure-cards.json')}
jobs='DEATHKNIGHT DEMONHUNTER DRUID HUNTER MAGE PALADIN PRIEST ROGUE SHAMAN WARLOCK WARRIOR'.split()
cn='死亡骑士 恶魔猎手 德鲁伊 猎人 法师 圣骑士 牧师 潜行者 萨满祭司 术士 战士'.split()
cls=dict(zip(jobs,cn))
def job(id):
 c=cards.get(id,{})
 return cls.get(c.get('cardClass'),next((j for j in c.get('jobs',[])if j in cn),''))
def strip(s):return re.sub('<[^>]*>|\\[x\\]|[\\n\\r]','',s or '').strip()
def tidy(n):return re.sub('^\\d+ · ','',n)
def convert(z):
 q=[]
 for c in z['cards']:
  assert c['id'] in cards,(z['code'],c['id'])
  q.extend([c['id']]*(c['count'] or 1))
 a={'t':z['title'].split(' · ')[0],'k':z['kind'],'ids':q}
 if z['kind'] in ('候选池','分战次'):a['sizes']=list(map(int,re.findall(r'\d+',z['size'])))
 if z['kind']=='剧情发牌':
  a['times']=[int(v[0]) if (v:=re.findall(r'\d+',c['note']))else 0 for c in z['cards']]
 if z['kind'] in ('未列全','数量下限','数量待补'):a['note']=z['sizeText']
 return a
intro=['踏入漂浮的死亡堡垒，挑战五个区域的守卫。','穿过熔岩与黑翼之巢，向黑石山顶进发。','循着远古遗迹，闯过机关和埋伏。','夜宴将至，先找回失踪的主人。','从冰冠堡垒的序章出发，迎战冰封王座上的强敌。','选一个职业，从十张牌出发。每场胜利都能补充下一战的牌库。','四名猎人各有绝技。穿过女巫森林，迎接最后的挑战。','斩杀、镜像、清场与生存，按正确的顺序完成每一道题。','选择神龛，在八轮交锋中组建你的队伍。','选一名怪盗，搭配起始牌和技能，穿过达拉然的五个区域。','跟随四位探险者穿越沙海，迎战隐匿于古墓的灾祸领主。','从两个阵营的视角，体验不同的交锋与抉择。','跟随伊利丹跨越四场战斗，掌握手中的战刃。','陪伴阿兰娜踏上旅途，或带着自己的牌组迎战外域首领。','选一位英雄，翻开旅途中最重要的篇章。','从贫瘠之地到奥特兰克山谷，十名佣兵的旅程在此交汇。','四场战斗，见证阿尔萨斯走向冰封王座。']
result=[]
for i,m in enumerate(modes,1):
 a={'id':i,'name':m['name'],'about':intro[i-1],'guide':m['player']+m['play'],'fights':[],'starts':[]}
 result.append(a);extras=more.get(m['name'],{});groups={}
 for row in extras.get('宝藏与机制',[]):
  kind=row['类别']
  if kind in ('主动宝藏','被动宝藏','队友','专属宝藏') and row['ID'] in cards:
   a.setdefault('items',[]).append(dict(id=row['ID'],kind=kind,hero=row['适用角色或范围']))
 for row in extras.get('增补牌池',[]):
  if row['ID'] not in cards:continue
  h=row['角色或职业'];key=row['主题（意译）']
  groups.setdefault(h,{}).setdefault(key,[]).append(row['ID'])
 if groups:a['buckets']=groups
 for x in m['entries']:
  if 'puzzle' in x:
   p=x['puzzle'];steps=[v.strip() for v in re.split('→|⇒',p['steps']) if v.strip()]
   a['fights'].append(dict(id=x['code'],name=p['name'],group=p['category'],chapter=p['chapter'],story=p['board'],hand=p['hand'],play=p['play'],steps=steps))
   continue
  if 'wiki' not in x:
   h=x['hero'] or x['name']
   if x['type']=='隐藏替换':a.setdefault('hidden',[]).append(convert(x['decks'][0]));continue
   choices=[row['ID'] for row in extras.get('英雄技能',[])if row['英雄']==h and row['ID'] in cards]
   titles=[row['ID'] for row in extras.get('宝藏与机制',[])if row['类别']=='神龛' and row['名称']==x['name'].split(' · ')[-1]]
   a['starts'].append(dict(id=x['code'],hero=h,name=x['name'].split(' · ')[-1] if x['decks'] else '随机开局',job=next((j for j in cn if j in h),'法师'),play=x['play'],powers=choices,shrine=next(iter(titles),''),cards=convert(x['decks'][0])['ids'] if x['decks'] else []))
   starter=a['starts'][-1];prefix={7:'GILA_',9:'TRLA_',10:'DALA_',11:'ULDA_'}.get(i)
   if prefix:
    starter['portrait']=next((code for code,c in cards.items() if code.startswith(prefix) and c['type']=='HERO' and c['name']==h.split(' · ')[0] and starter['job'] in c['jobs']),'')
   continue
  z=x['wiki'];e=meta[z];bid=x['bossId'];b=cards[bid];key=x['chapter']
  hc=next(iter(e['heroes']),'');hp=cards.get(hc,{})
  for t in [*e['heroes'],*e['weapons'],*e['shrines'],*e['skills'],*e['powers']]:
   if t not in cards:print('missing metadata',t)
  me=[];opp=[];grant=[];variants=[]
  for dd in x['decks']:
   if dd['kind']=='条件触发':continue
   ds=convert(dd)
   if dd['kind']=='剧情发牌':
    grant.append({**ds,'side':int(dd['owner']=='首领')});continue
   if '职业挑战' in dd['title']:
    ds['job']=dd['title'].replace('职业挑战','');variants.append(ds);continue
   (opp if dd['owner']=='首领' else me).append(ds)
  job1=job(hc)
  if i==16:job1=['战士','牧师','德鲁伊','恶魔猎手','术士','圣骑士','潜行者','猎人','萨满祭司','法师'][len(a['fights'])//8]
  job2=job(bid) or (Counter(job(c) for c in opp[0]['ids'] if job(c)).most_common(1) or [('战士',0)])[0][0] if opp else job(bid) or '战士'
  row=dict(id=x['code'],name=tidy(x['name']),group=key,story=strip(b.get('desc','')),play=x['play'],note=x['note'],draw=x['draw'],boss=bid,hero=x['hero'],job=job1 or '法师',enemy=job2,hp=[hp.get('health',30),b.get('health',30)],armor=[hp.get('armor',0),b.get('armor',0)],own=me,opp=opp,variants=variants,grant=grant,positions=x.get('positions',[]),**e)
  if x['type'] in ['剧情谜题','剧情事件','友方事件'] and not (me and opp):row['event']=x['type']
  if i==7 and key=='终局' or i==11 and key=='第5章':row['last']=True
  if not row['story']:row['story']=(x['bossPowers'] or [x['play']])[0]
  a['fights'].append(row)
print([(m['id'],len(m['fights']),len(m['starts']))for m in result])
print('pairs',[(s['hero'],s['name'])for m in result for s in m['starts'] if not s['powers'] or s['hero']not in m['buckets']][:6])
print('missing',[(r['name'],r['group'])for m in result if m['id']!=8 for r in m['fights'] if not r['opp'] and not r.get('event')])
(src/'adventure-data.json').write_text(json.dumps({'modes':result},ensure_ascii=False,separators=(',',':')))
