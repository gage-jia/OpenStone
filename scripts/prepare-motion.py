#!/usr/bin/env python3
"""Compile the user's offline animation indexes and stage measurements. No bundle reads."""
from pathlib import Path
from collections import Counter,defaultdict
import re,json,csv,argparse,math,os,tempfile
from local_sources import MODES,source_dir

ROOT=Path(__file__).resolve().parents[1]
CHANNELS={'登场':'enter','打出':'play','子效果':'extra','附加打出':'extra','死亡':'death',
          '触发':'trigger','生成':'spawn','展示选项':'choice','展示宝藏':'choice','洗入牌库':'shuffle'}
COLORS=[
 ('frost',r'frost|iceblast|icicle|frozen|blizzard|snow|冰|霜|雪|寒冷'),
 ('fel',r'fel|demonhunter|邪能|恶魔猎手'),('blood',r'blood|siphon|vampir|鲜血|吸血|汲血'),
 ('fire',r'fire|magma|flame|lava|ember|dragonbreath|ragnaros|熔|炎|火|焰|燃烧|灼热'),
 ('storm',r'storm|lightning|thunder|电|雷|风暴'),('water',r'water|tide|wave|splash|liquid|海|水|潮|浪'),
 ('soul',r'necrotic|deathknight|plague|undead|grave|亡灵|尸|瘟疫|死灵|死亡骑士'),
 ('leaf',r'nature|leaf|plant|treant|poison|earth|vine|venom|自然|毒|树|花|丛林|种子'),
 ('holy',r'holy|lightbeam|bless|paladin|divine|sun|光明|圣|神恩|太阳'),
 ('void',r'shadow|night|dark|cthun|yogg|corrupt|void|smoke|stealth|sneaky|eldritch|暗影|暗黑|虚空|深渊|克苏恩|尤格|恩佐斯'),
 ('arc',r'arcane|portal|cosmic|astral|magic|奥术|传送|星界|魔网|奥秘'),
 ('bronze',r'gear|mech|bronz|coin|gold|treasur|time|金|齿轮|时间|机械|时光'),
 ('steel',r'physical|blade|sword|slice|cleave|weapon|strike|gun|bomb|armor|steel|刀|剑|斧|盔|铁|护甲|弩|枪')]
CLASSES={'WARLOCK':'fel','PRIEST':'holy','ROGUE':'void','MAGE':'arc','HUNTER':'leaf','PALADIN':'holy',
 'SHAMAN':'storm','DEMONHUNTER':'fel','DRUID':'leaf','WARRIOR':'steel','DEATHKNIGHT':'soul'}
def load_index(folder):
    lines=next(folder.glob('*.app/Contents/Resources/index.html')).read_text().splitlines()
    # Only parse data literals. The supplied viewer is never evaluated.
    def extract(prefix):
        line=next(line for line in lines if prefix in line and len(line)>20000)
        return json.JSONDecoder().raw_decode(line,line.index(prefix)+len(prefix))[0]
    assets=extract('const {rows,assets,files,texts}=')['assets']
    return {r[0]:str(i) for i,r in enumerate(assets) if r},extract('TM=')['scenes'],set(map(str,extract('const FX=')['inactive']))
def rows(f):
    with f.open(encoding='utf-8-sig',newline='') as stream:return list(csv.DictReader(stream))
def ms(t):
    return round(1000*t,4)
def palette(a,c):
    for hint in [a['本机资源名'],c.get('spellSchool',''),a['中文名']]:
        for family,pattern in COLORS:
            if re.search(pattern,hint,re.I):return family
    return CLASSES.get(c['cardClass'],'sun')
def shape(n):
    for family,pattern in [('wave',r'(_AE_|Blizzard|Nova|Shockwave|Area|DeckAE)'),('ray',r'Missile|Beam|Bolt|Projectile|Laser'),
            ('petal',r'Heal|Buff|Holy|Restore'),('ring',r'Rune|Portal|Summon|Spawn|Teleport'),('slash',r'Cleave|Strike|Slice|Weapon')]:
        if re.search(pattern,n,re.I):return family
    return 'spark'
def destination(n):
    for key,part in [('deck','(?:SpawnTo|Shuffle|Both|To|Buff)Deck|DeckAE|DeckShuffle'),('hand','SpawnToHand|Cards?InHand|DrawAndHold|DrawCard'),('hero','SourceHero|ManaGain'),('spawn','OverrideSpawn|CustomSpawn')]:
        if re.search(part,n,re.I):return key
    return ''
def build(a,c,resource,t,sample,disabled):
    label=a['事件']; channel=CHANNELS.get(label)
    if a['中文名']=='地狱烈焰' or 'Hellfire' in resource or a['卡牌编号'].removeprefix('CORE_')=='CS2_062':return '主动停用 · 地狱烈焰'
    if disabled:return '原预览器标记为停用'
    if not channel:return '不属于对局触发事件'
    if not sample or 'error' in sample or '多帧有变化' not in a['采样结果']:return '缺少可验证的动作采样'
    count,area=sample['count'],sample['colors']
    if count<4 or area<66 or sample['n']+sample['m']==0:return '采样过弱或无有效图层'
    if sample['missed']>0 or '部分组件' in a['采样结果']:return '图层缺失'
    if not .3<sample['d']<14.99:return '时长异常或到达预览上限'
    if re.search('Overlay_?Full|FullScreen|CameraOnly|Placeholder|Debug|_Dummy|HeroSkin',resource,re.I):return '不适合作为局部特效'
    if channel in ('extra','play') and re.search(r'Choice_Reveal|Discover_CustomReveal|OverrideDeath|Deathrattle|QuestComplete|QuestProgress|_Secret_|_OnDeath',resource,re.I):
        if 'Death' in resource:channel='death'
        elif 'Reveal' in resource:channel='choice'
        else:return '需要独立事件'
    if channel=='trigger' and re.search('Deathrattle|_OnDeath|OverrideDeath',resource,re.I):channel='death'
    tl=t.get('timeline') or {}
    if tl.get('guid') and tl['guid']!=a['资源GUID']:return '时间轴编号不匹配'
    duration=ms(sample['d'])
    stages=t.get('stages',[])
    shots=[v for v in stages if v[2]==2 and v[4]>.01]
    hit=next((v[3] for v in stages if v[2]==3 and v[3]>.05),None)
    if shots and not hit:hit=shots[0][3]+shots[0][4]
    landing=tl.get('landing')
    if landing:hit=sum(landing[:2])
    if not hit and t.get('visibility'):hit=next((x[0] for x in t['visibility'] if x[1] and x[0]>.1),None)
    shake=[v for v in t.get('shake',[]) if .12<=v[0]<=sample['d']]
    # A soft wind-up can start at t=0. Choose the strongest later impulse.
    if not hit and shake:hit=max(shake,key=lambda v:sum(abs(x) for x in v[2:]))[0]
    kind=shape(resource)
    if shots:kind='ray'
    starts=Counter()
    for v in tl.get('controls',[]):
        if not v[4] and v[2]>0:starts[ms(v[1])]+=1
    if not starts:
        for v in t.get('p',[]):starts[ms(v[2])]+=1
    # Keep deliberate bursts, including those in the decaying tail.
    bursts=[[key,num] for key,num in sorted(starts.items()) if 0<=key<duration-30][:24]
    score=(min(15,count)+min(13,math.sqrt(area)/5)+min(6,sample['n']*.28)+
            (7 if landing else 0)+(4 if shots else 0)-(6 if 'zDeprecated' in resource else 0))
    if channel=='extra' and not re.search('FX|Summon|Spawn|Impact|Missile|Buff|Heal|Beam',resource,re.I):return '附属资源用途无法确认'
    out={'d':duration,'tone':palette(a,c),'kind':kind,'s':int(a['资源GUID'][:6],16),'q':round(score,2)}
    if hit and .08<=hit and ms(hit)<=duration+.1:out['hit']=min(duration,ms(hit))
    if landing:out['land']=list(map(ms,landing[:2]))
    if shots:out['flight']=[ms(shots[0][3]),ms(shots[0][4])]
    if bursts:out['bursts']=bursts
    if t.get('spread'):
        spread=t['spread']
        lo,hi=spread['target']
        span=1140 if 'Frost_AE_Blizzard' in resource else 1020
        if not (spread.get('seq') and spread.get('missile')):
            span=ms(spread['impact'][1]-spread['impact'][0])
        out['spread']=[min(24,math.floor((lo+hi)/2+.5)),span,spread['mode']==8]
    if t.get('actor') and t['actor'][3]>0:out['actor']=ms(t['actor'][3])
    if t.get('visibility') and not t['visibility'][0][1]:
        first=next((v[0] for v in t['visibility'] if v[1]),0)
        if first:out['visible']=ms(first)
    if destination(resource):out['dest']=destination(resource)
    return channel,out
def compile_data(args):
    catalog=json.loads((ROOT/'源码/catalog.json').read_text())
    measurements={}
    for line in args.samples.read_text().splitlines():
        if not line:continue
        cid,ref,name,record=json.loads(line)
        if 'd' in record:measurements[name]=record
    assignments={};profiles=[];reference={};audit=[];stats={}
    for mode,folder in MODES.items():
        root=source_dir(folder,args.root)/'动画'
        ix,tm,inactive=load_index(root)
        cards=rows(root/'卡牌动画总表.csv')
        candidates=defaultdict(lambda:defaultdict(list))
        for a in rows(root/'本机对局特效明细.csv'):
            code=a['卡牌编号'];name=a['本机资源名'];id=ix.get(name)
            if code not in catalog:continue
            obj=build(a,catalog[code],name,tm.get(id,{}),measurements.get(name),id in inactive or id is None)
            if isinstance(obj,str):
                candidates[code]['failed'].append((a['事件']+' '+obj))
                continue
            event,prof=obj
            key=json.dumps(prof,sort_keys=True)
            if key not in reference:
                reference[key]=len(profiles);profiles.append(prof)
            candidates[code][event].append((reference[key],a['事件'],name))
        index={};nums=Counter()
        for row in cards:
            code=row['卡牌编号'];card=catalog[code];options=candidates[code]
            main=card['type'] in ('MINION','WEAPON','HERO','LOCATION')
            qualify=lambda r:profiles[r[0]]['q']
            best={k:max(v,key=qualify) for k,v in options.items() if k!='failed'}
            priorities={'enter':14 if main else -2,'play':6 if main else 14,'extra':-4}
            selected=max((r for k,r in best.items() if k in priorities),key=lambda r:qualify(r)+priorities[CHANNELS[r[1]]],default=None)
            if selected:best['main']=selected
            if best:index[code]={k:r[0] for k,r in best.items()}
            label=selected[1] if selected else ('通用登场' if card['type']=='MINION' else '基础反馈')
            if code.removeprefix('CORE_')=='CS2_062':label='只显示伤害反馈'
            nums[label]+=1
            p=profiles[selected[0]] if selected else {}
            labels={'death':'死亡','choice':'展示选项','trigger':'触发','spawn':'生成','shuffle':'洗入牌库'}
            items='、'.join(labels.get(k,e[1]) for k,e in best.items() if k not in ('enter','play','extra','main'))
            audit.append([mode,code,row['中文名'],row['类型'],label,p.get('d',1650 if card['type']=='MINION' else ''),p.get('hit',''),selected[2] if selected else '',items,' / '.join(dict.fromkeys(options['failed']))])
        stats[mode]=dict(nums)
        assignments[mode]=index
        print(mode,len(cards),dict(nums),'绑定事件',len(index))
    if not audit:raise ValueError('没有可导入的动画条目')
    assert all(v['d']>0 for v in profiles)
    if not profiles:raise ValueError('没有可用的实测数据，请核对版本')
    dest=ROOT/'源码/stage-data.json'
    data={'scenes':profiles,'cards':assignments}
    with tempfile.NamedTemporaryFile('w',dir=dest.parent,prefix='openstone.local.',delete=False,encoding='utf-8') as f:
        json.dump(data,f,separators=(',',':'),ensure_ascii=False)
    os.replace(f.name,dest)
    if args.report:
        with args.report.open('w',encoding='utf-8-sig',newline='') as f:
            w=csv.writer(f);w.writerow(['模式','卡号','名称','类型','主动作','预览总时长（毫秒）','索引落点（毫秒）','采用的动作资源名','独立触发','筛除说明']);w.writerows(audit)
    print('独立动态配置',len(profiles),'文件',dest.stat().st_size)
if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--root',type=Path,help='Parent of local sets, defaults to 本机资料 or Desktop')
    ap.add_argument('--samples',type=Path,default=ROOT/'源码/private/stage-probes.ndjson',help='Local stage probe log (probed.ndjson)')
    ap.add_argument('--report',type=Path)
    compile_data(ap.parse_args())
