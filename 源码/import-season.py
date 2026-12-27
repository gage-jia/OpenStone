"""Compile the provided local Chinese arena card index without downloads."""
from pathlib import Path
import csv,json,sys,re,collections,hashlib
src=Path(__file__).resolve().parent
sys.path.insert(0,str(src.parent/'scripts'))
from local_sources import source_path
if len(sys.argv)!=2:raise SystemExit('用法 python3 源码/import-season.py <炉石目录>')
root=source_path('炉石',sys.argv[1])
def read(p):return list(csv.DictReader((root/p).open(encoding='utf-8-sig')))
def write(file,table):(src/file).write_text(json.dumps(table,ensure_ascii=False,separators=(',',':')))
rows=read('卡牌总表.csv')
ref=json.loads((src/'compat.json').read_text())
index={c['卡牌编号']:c for c in rows}
assert len(rows)==len(index)==1759 and all((root/c['卡面文件']).is_file() for c in rows)
# The CSV health column is zero for every weapon. These are the printed shield values.
weapons=[c['卡牌编号'] for c in rows if c['类型']=='武器']
dur=dict(zip(weapons,map(int,'3232222222'+'4226231233'+'3233323222'+'2232323314'+'4222333223'+'8444436')))
assert len(dur)==57
jobs='战士 萨满祭司 潜行者 圣骑士 猎人 德鲁伊 术士 法师 牧师 恶魔猎手 死亡骑士'.split()
classes=dict(zip(jobs+['中立'],'WARRIOR SHAMAN ROGUE PALADIN HUNTER DRUID WARLOCK MAGE PRIEST DEMONHUNTER DEATHKNIGHT NEUTRAL'.split()))
schools=dict(zip('自然 暗影 奥术 火焰 冰霜 神圣 邪能'.split(),'NATURE SHADOW ARCANE FIRE FROST HOLY FEL'.split()))
race=dict(zip('野兽 恶魔 龙 元素 机械 鱼人 纳迦 海盗 野猪人 图腾 亡灵 德莱尼 全部'.split(),'BEAST DEMON DRAGON ELEMENTAL MECHANICAL MURLOC NAGA PIRATE QUILBOAR TOTEM UNDEAD DRAENEI ALL'.split()))
sets=dict(zip('穿越时间流 核心系列 泰坦诸神 黑暗帝国的统治 活动系列 决战荒芜之地 胜地历险记'.split(),'TIME_TRAVEL CORE TITANS BLACK_EMPIRE EVENT BADLANDS ISLAND_VACATION'.split()))
mechanics=dict(zip('嘲讽 圣盾 冲锋 突袭 潜行 风怒 扰魔 吸血 剧毒 复生 战吼 亡语 可交易 磁力 奥秘 流放 连击 抉择 法术迸发 过载 预备 古神 泰坦 腐蚀 快枪 回溯 荣誉消灭 超级风怒'.split(),'TAUNT DIVINE_SHIELD CHARGE RUSH STEALTH WINDFURY ELUSIVE LIFESTEAL POISONOUS REBORN BATTLECRY DEATHRATTLE TRADEABLE MAGNETIC SECRET OUTCAST COMBO CHOOSE_ONE SPELLBURST OVERLOAD PREPARE OLD_GOD TITAN CORRUPT QUICKDRAW REWIND HONORABLE_KILL MEGA_WINDFURY'.split()))
ct={};runes={};heads=[];extras=[]
for n,(code,c) in enumerate(index.items(),1):
 group=c['收录类别']; text=c['效果说明']; tribe=c['随从类型或派系']
 j=c['卡面职业'].split('、') if c['卡面职业'] else ['中立']
 rr={'普通':'COMMON','免费':'FREE','稀有':'RARE','史诗':'EPIC','传说':'LEGENDARY'}.get(c['稀有度'],'COMMON')
 if group=='选牌' and rr=='LEGENDARY':heads.append(code)
 if group=='起始牌组补充':extras.append(code)
 if c['符文']:runes[code]=[c['符文'].count(k) for k in ['鲜血','冰霜','邪恶']]
 obj=dict(id=code,number=n,name=c['中文名'],dbfId=int(c['DBF编号'] or 0),cardClass=classes.get(j[0],'NEUTRAL'),jobs=j,desc=text,type={'法术':'SPELL','英雄':'HERO','随从':'MINION','武器':'WEAPON','地标':'LOCATION','英雄技能':'POWER'}[c['类型']],rarity=rr,group=group,cost=int(c['费用'] or 0),attack=int(c['攻击'] or 0),health=int(c['生命或耐久'] or 0),set=sets.get(c['系列'],c['系列']),traits=list(filter(None,c['特性与引用'].split('、'))),links=re.findall('〔(.*?)〕',c['衍生与关联']),parents=re.findall('〔(.*?)〕',c['来源牌']),collectible=group in ('选牌','起始牌组补充'))
 if code in dur:obj['durability']=dur[code]
 if obj['type']=='LOCATION':
  if obj['health']<=0:raise ValueError('Missing location durability: '+code)
  obj['durability']=obj['health']
 if tribe in schools:obj['spellSchool']=schools[tribe]
 races=[race[r] for r in tribe.split(' / ') if r in race]
 if races:obj['races']=races;obj['race']=races[0]
 allow=c['限制或说明']
 if allow.startswith('仅限'):obj['only']=re.split('和|、',allow[2:])
 if allow=='限武器职业':obj['only']='战士 萨满祭司 潜行者 圣骑士 猎人 恶魔猎手 死亡骑士'.split()
 old=ref.get(code) or ref.get(code.removeprefix('CORE_')) or {}
 # A quoted keyword or a keyword granted to another minion isn't innate.
 prefix=re.split('战吼|亡语|在本|在你|当|如果|使|获得|召唤|抽一|选择|直到|发现|为你|对一|每|随机|从|赋予|摧毁|消灭|对战开始|你的|本回合|可以|：|拥有',text)[0]
 tags=set(old.get('mechanics',[]))
 for m,v in mechanics.items():
  if m in prefix or m in ['战吼','亡语','连击','流放','抉择','法术迸发','快枪','荣誉消灭','过载','回溯'] and re.search(m+'[，。：（、]',text):tags.add(v)
 if '锻造：' in text and '已锻造' not in text:tags.add('FORGE')
 if '已锻造' in text:obj['forged']=True
 if '无限' in text and '锻造' in text:tags.add('FORGE')
 obj['mechanics']=sorted(tags)
 if not obj['collectible']:obj['generatedOnly']=True
 ct[code]=obj
# Prefer explicit attached Fabled cards. Complete groups using the closest legal
# partners. Stable, visible before accepting, with no random sampling at runtime.
def eligible(c,job):return ('中立' in c['jobs'] or job in c['jobs']) and (not c.get('only') or job in c['only'])
used=collections.Counter();teams={};classTeams={}
for code in sorted(heads,key=lambda k:ct[k]['jobs']==['中立']):
 h=ct[code]
 for j in jobs:
  if not eligible(h,j):continue
  chosen=[];requirements=runes.get(code,[0,0,0])
  def compatible(k):return sum(max(i,l)for i,l in zip(requirements,runes.get(k,[0,0,0])))<=3
  def score(k):
   c=ct[k]
   direct=k in h['links'] and '附带牌' in index[k]['限制或说明']
   synergy=sum(2 for r in c['traits'] if r in h['traits'] and r not in ('战吼','传说','随从类型','触发效果','法术派系','召唤'))
   synergy+=sum(4 for r in list(race)+list(schools)+['发掘','拼装','克苏恩','元素','疫病','法术伤害','锻造','过载','机械','奥秘','亡语','古神','仪式'] if r in h['desc'] and (r in c['desc'] or r in c['traits']))
   if k in ['BE_014','BE_204','BE_012'] and code=='BE_013':synergy+=80
   if '发掘' in h['desc'] and '发掘' in c['desc']:synergy+=20
   stable=int(hashlib.sha256((code+k).encode()).hexdigest()[:5],16)/1048576
   return 500*direct+synergy+3*(j in c['jobs'])+5*(k in extras)+10*(k in extras and not used[k])-used[k]*1.65-abs(c['cost']-3)*.23+stable
  pool=[k for k,c in ct.items() if k!=code and eligible(c,j) and ((c['collectible']and k not in heads)or (k in h['links'] and '附带牌' in index[k]['限制或说明']))]
  for k in sorted(pool,key=score,reverse=True):
   if not compatible(k):continue
   chosen.append(k);used[k]+=1
   requirements=list(map(max,requirements,runes.get(k,[0,0,0])))
   if len(chosen)==3:break
  assert len(chosen)==3,(code,j)
  teams.setdefault(code,chosen);classTeams.setdefault(code,{})[j]=chosen
write('catalog.json',ct);write('draftdata.json',dict(heads=heads,extras=extras,teams=teams,classTeams=classTeams,runes=runes))
# Build the in-game handbook and the reverse index used for browsing related cards.
groups=[];entries=[];bycode={}
for term in read('特性/特性目录.csv'):
 category=term['类别'];name=term['词条']
 if category not in groups:groups.append(category)
 body=(root/'特性'/term['文件路径']).read_text().split('\n\n',1)[1].split('\n相关卡例')[0].strip()
 entries.append(dict(n=name,g=groups.index(category),s=[['规则与示例',body]],r=[],info='数据标识　'+term['英文']+'\n本地卡表中含引用共 '+term['关联卡数（含引用）']+' 张。'))
for code,c in ct.items():
 bycode[code]=[[i for i,e in enumerate(entries) if e['n'] in c['traits']]]
write('handbook.json',dict(groups=groups,entries=entries,bycode=bycode,roles=['涉及此特性的卡牌与关联牌']))
print(len(ct),len(heads),len(classTeams),len(entries),'Unpaired extras:',set(extras)-set(used))
