#!/usr/bin/env python3
"""Build action-specific art direction and offline reference envelopes for the personal client."""
from pathlib import Path
from collections import Counter
import csv,json,math,re,zlib,os,tempfile

ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT/'源码'
read=lambda path:json.loads((SRC/path).read_text('utf-8'))
records=read('private/field-measures.json')
catalog=read('catalog.json')
library=read('stage-data.json')
classes=dict(MAGE='arc',DRUID='leaf',SHAMAN='storm',WARLOCK='fel',HUNTER='leaf',
    DEMONHUNTER='fel',PALADIN='holy',WARRIOR='steel',PRIEST='holy',ROGUE='void',DEATHKNIGHT='soul')
schools={'FROST':'frost','FIRE':'fire','HOLY':'holy','SHADOW':'void','NATURE':'leaf','FEL':'fel','ARCANE':'arc'}
tones=[
 ('frost','冰|雪|霜|严寒|寒冷|冻'),('storm','雷|闪电|静电|风暴|电击|电流|电能'),
 ('water','海|潮|涌|水|浪|河|雨|泉|鱼人|波涛|洪流|鲨'),('fire','烈焰|火|焚|烧|炎|岩浆|熔|灼|爆破|爆炸|引燃|烬'),
 ('blood','献祭|鲜血|血|吸取|邪爆|撕裂|杀戮|怒火'),('fel','邪能|邪焰|恶魔|腐蚀|混乱|眼棱|酸喉|剧毒|毒药'),
 ('soul','亡灵|复生|幽灵|残骸|尸|灵魂|墓|疫病|死者|亡者|骷髅|亡魂|通灵|招魂'),
 ('leaf','自然|树|花|藤|荆|叶|种子|生长|蘑菇|草|林|果|野性|丛|虎|熊|孢子'),
 ('void','暗|恐惧|噩梦|虚空|诅咒|暮光|克苏恩|恩佐斯|尤格|触须|深渊|邪恶|深暗'),
 ('holy','圣|光明|神恩|黎明|救赎|祝福|太阳|治愈|治疗|神圣|光耀'),
 ('bronze','金|宝藏|硬币|钱|时光|时间|时空|齿轮|发条|钟|机械|机甲|机器|蒸汽|工程|炮台'),
 ('arc','奥术|魔法|咒术|魔网|传送|奥能|星|法力|符文|月|棱镜'),
 ('steel','匕首|武器|刀|刃|枪|剑|箭|弓|刺杀|斩|盾|铠|铁|甲|锤|斧|护甲')]
# Pick the subject from the name and school first. Description selects the route.
def tone(c,main):
    name=c['name']
    for t,pat in tones:
        if re.search(pat,name):return t
    if c.get('spellSchool') in schools:return schools[c['spellSchool']]
    if main and main['tone']!='sun':return main['tone']
    races=set(c.get('races',[]))
    for race,t in [('PIRATE','bronze'),('UNDEAD','soul'),('BEAST','leaf'),('DRAGON','fire'),('DEMON','fel'),('MECHANICAL','bronze'),('MURLOC','water')]:
        if race in races:return t
    return classes.get(c['cardClass'],'sun')
actions=[
 ('ward','奥秘|设置一个.*陷阱'),('vow','任务线|任务：|支线任务|任务奖励|光环：|对战开始时'),
 ('split','抉择|二选一|选取两项'),('swap','变形|变成|将.*变为|转化为|交换|进化|退化'),
 ('return','移回|返回.*手牌|回到.*手牌|移到.*手牌|回手'),
 ('freeze','冻结|冰冻'),('break','消灭|摧毁|移除|扔进|永久移除'),('mute','沉默|移除.*效果'),
 ('strike','造成|发射|攻击两次|攻击一个|进行攻击|随机攻击|施放.*次'),
 ('heal','恢复|治疗|回满'),('armor','护甲|圣盾|免疫'),('equip','装备|武器'),
 ('revive','复活|重新召唤'),('portal','召唤|孵化|置入战场|召回|招募'),
 ('discover','发现|挑选|选择一张|追踪|探底|搜寻|拼装|发掘'),('deck','洗入|洗进|置于.*牌库|置于.*底|放回.*牌库'),
 ('draw','抽|手牌|置入.*手|获取.*牌|随机.*牌|获得.*张'),('mana','法力|费用|消耗|水晶'),
 ('buff','获得|具有|赋予|使.+[+＋]|攻击力|生命值|翻倍|增益|强化|提升'),('mirror','复制|施放|重复|再次|复原')]
names={'ward':'秘印揭示','vow':'誓约展开','split':'双轨分岔','swap':'变形涡旋','return':'回收光带','freeze':'冰晶封锁',
       'break':'裂隙湮灭','mute':'消音波','strike':'定向冲击','heal':'回春星流','armor':'护盾合拢','equip':'武器锻造',
       'revive':'魂火升起','portal':'召唤门','discover':'三束星图','deck':'洗入牌库','draw':'牌库飞光','gain':'凝聚入手','mana':'水晶充能',
       'buff':'祝福升华','mirror':'镜像回声','crest':'登场','surge':'能量绽放','barrage':'连发冲击','sweep':'全场扫掠'}
styles={'fire':'熔火','water':'潮汐','leaf':'繁花','arc':'奥术','bronze':'鎏金','steel':'精钢','sun':'琥珀','holy':'圣光',
'void':'暗影','blood':'猩红','fel':'邪能','soul':'幽魂','storm':'雷霆','frost':'冰霜'}
unique={
 'EX1_559':('arc','special','星轨奥术阵与火球风暴'),'EX1_414':('blood','axes','双斧交叉劈斩'),
 'LOE_077':('bronze','special','全场双重战吼回声'),'AT_063':('fel','venom','酸液双涡'),
 'WON_024':('fel','venom','酸液双涡'),'AT_063t':('fire','scales','熔金鳞片喷射'),
 'WW_372':('fire','fuse','环形导火索爆破'),'BE_017':('void','iris','金色竖瞳与紫雾'),
 'BE_784':('fel','eyes','多重凝视'),'BE_036':('frost','temple','星门光柱'),
 'TTN_903':('leaf','helix','生命双螺旋'),'ETC_080':('sun','special','舞台追光与音浪'),
 'BE_009':('void','special','触须与浪涌'),'EX1_298':('fire','special','熔岩爆发'),
 'GIL_820':('leaf','special','翠影与獠牙'),'VAC_702':('bronze','special','剪彩与礼花'),
 'BE_013':('void','special','紫雾与金瞳'),'CS2_028':('frost','blizzard','整排冰柱'),
 'EX1_259':('storm','thunder','多路落雷'),'RLK_035':('blood','detonate','血色冲击波'),
 'EX1_129':('steel','fan','刀刃扇射'),'CS1_112':('holy','nova','圣光新星'),
 'CS2_062':('fire','hellfire','狱火双向喷涌'),'CS2_029':('fire','meteor','火球爆燃'),'EX1_169':('leaf','mana','自然法力涌流'),
 'GAME_005':('bronze','mana','金币回旋'),'EX1_145':('void','mana','潜行减费'),
 'EX1_160':('leaf','split','自然双轨'),'CS2_032':('fire','inferno','烈焰扫场')}
# A "wave" in the recording describes motion, not the affected characters.
# The cast's public log refines this hint after choices, draws and summons.
def utility(base,c,desc,action):
    if base=='BT_753':return 'drain'
    if base=='BT_427':return 'feast'
    if base=='CS2_023':return 'wisdom'
    if base=='DMF_058':return 'eclipse'
    if base=='EX1_145':return 'discount'
    if base in ('ULD_726','EX1_544','WW_425','SC_410','BE_801'):return 'draw'
    if base=='BE_009t1':return 'mirror'
    if base=='WW_823':return 'heal'
    if base=='VAC_907':return 'split'
    if base=='ETC_417':return 'deck'
    if base=='VAC_509':return None
    if base=='GAME_005' or '幸运币' in c['name'] and '造成' not in desc:return 'coin'
    if action=='vow' or desc.startswith(('在你的回合结束时','在你的下回合开始时')):return 'vow'
    if 'SECRET' in c.get('mechanics',[]):return 'ward' if '造成' not in desc else None
    # Text on a granted deathrattle or a future hero power is not an
    # immediate hit. Likewise, spending health to draw is a draw animation.
    direct=re.sub('“[^”]*”|造成的伤害|对你的英雄造成[^。；，]*伤害|可能会[^。；，]*伤害','',desc)
    if '造成' not in direct:
        if '英雄技能' in desc and re.search('变为|替换为|造成的伤害增加',desc):return 'power'
        if '抽到时施放' not in desc and '造成' in desc:
            if '移回' in desc:return 'return'
            if '消灭' in desc:return 'break'
            if '冻结' in desc:return 'freeze'
            if '抽' in desc:return 'draw'
            if '恢复' in desc:return 'heal'
            if '获取' in desc:return 'gain'
            if '获得' in desc:return 'buff'
    if re.search('标记.*每当.*造成',desc):return 'weaken'
    if '造成' in desc and base not in ('TOY_826','BE_017t6','VAC_944','SCH_514','LEG_RLK_125','DEEP_032'):return None
    if base in ('TTN_450t','TTN_450t2','TTN_450t3','RLK_035'):return None
    if base in ('TOY_826','BE_017t6','VAC_944','TTN_954','TIME_026','RLK_707'):return 'buff'
    if base=='SCH_514':return 'return'
    if action=='split':return 'split'
    if re.search('手牌中.{0,14}(?:获得|属性值|具有|[+＋])',desc):return 'hand'
    if re.search('(?:抽取?|抽到)一?张?[^。]*牌',desc) and action not in ('portal','heal','armor','break','discover','revive','freeze'):return 'draw'
    if re.search('(?:获得|复原|增加|补充|刷新|摧毁|恢复|消灭|提高).{0,9}法力(?:值上限|水晶)',desc):
        return 'grow' if '空的法力' in desc or '上限' in desc else 'mana'
    if action=='swap' and '变形' in desc:return 'hand' if '手牌' in desc else 'swap'
    if action in ('mana','gain','surge','strike','swap'):
        if re.search('(?:法力值消耗|费用).{0,8}(减少|降低|增加|变为|少|多)',desc) and not re.search('获取|置入|获得.{0,4}张|随机将',desc):return 'discount'
        if '施放' in desc or '复制' in desc:return 'mirror'
        if '获取' in desc or '置入你的手牌' in desc:return 'gain'
        if re.search('获得|具有|攻击力|生命值|属性值|[+＋]',desc):return 'buff'
    if action in ('strike','barrage','sweep','mana','surge'):return 'charm'
    return action

localNames={'drain':'双晶封锁','feast':'游魂归页','wisdom':'奥术翻书','eclipse':'日蚀合相','discount':'减费刻印',
 'power':'技能换印','weaken':'束缚刻印','coin':'金币翻转','hand':'手牌淬光','grow':'新芽凝晶','charm':'符印点亮'}
def featured(c):
    return c['type']=='MINION' and (c['rarity'] in ('LEGENDARY','EPIC') or
        'BATTLECRY' in c['mechanics'] or '战吼' in c['traits'] or '战吼：' in c['desc'])

# New entrances inherit the printed race, school and class. Give an otherwise
# neutral minion a palette that reflects what its battlecry actually does.
def arrival_tone(c,t):
    if t!='sun':return t
    for hue,pattern in [('frost','冻结'),('holy','恢复|圣盾|治疗'),('soul','复活|亡语|亡灵'),
      ('bronze','费用|法力值消耗|硬币|宝藏'),('arc','法术|复制|抽|发现|置入|沉默|变形'),
      ('steel','攻击力|护甲|突袭|武器|嘲讽'),('fire','造成|消灭'),('leaf','召唤|获得[+＋]')]:
        if re.search(pattern,c['desc']):return hue
    return t

def design(code,c):
    base=code.removeprefix('CORE_')
    if base=='VAN_CS2_062':base='CS2_062'
    clean_fire=base=='CS2_062'
    spell=c['type']=='SPELL';unit=c['type']=='MINION'
    legend=unit and c['rarity']=='LEGENDARY'
    main=next((library['scenes'][m[code]['main']] for m in library['cards'].values() if 'main' in m.get(code,{})),None)
    raw=records.get(code,{})
    refs=[q for q in [raw]+raw.get('variants',[]) if q and q['mask']&(1|8 if unit else 4 if spell else 65535)]
    ref=max(refs,key=lambda x:x['confidence']+.27*x['light'],default={})
    # Hellfire uses only generated paths and gradients. Never revive the
    # rejected recording or its lighting data during a later local rebuild.
    if clean_fire:main=ref=None
    t=tone(c,main)
    featured_unit=featured(c)
    if featured_unit and not main and not ref:t=arrival_tone(c,t)
    desc=c.get('desc','') or ''
    action=next((m for m,pat in actions if re.search(pat,desc)),'surge') if spell else 'crest'
    if spell and (('光环' in c['name'] and '造成' not in desc) or re.search('^光环|在接下来的.*回合内',desc)):action='vow'
    if spell and action=='draw' and '抽' not in desc:action='gain'
    if base in ('EX1_169','GAME_005'):action='mana'
    if base=='EX1_145':action='gain'
    if 'SECRET' in c.get('mechanics',[]):action='ward'
    if action=='strike' and re.search('分配|若干次|发射.*枚|随机.*次',desc):action='barrage'
    area=spell and bool(re.search(r'所有(?:其他|敌方|友方|相邻|的|敌人|角色|随从)|全场|每个(?:敌方|友方|随从|敌人|角色)|两侧|全体|所有人',desc))
    if action in ('draw','gain','deck','mana','discover','vow','ward'):area=False
    barrage=action=='barrage' and re.search('随机分配|锻造：',desc)
    if barrage:area=False
    # The effect can fill both rows without changing its established hit time.
    wide_beat=area
    if spell and not barrage and re.search('所有(?:未受伤|受伤|攻击力|生命值|法力值消耗).{0,13}(?:随从|敌人|角色)|(?:对|为)(?:你的)?所有(?:友方|敌方|角色|敌人|随从)',desc):area=True
    if area and action=='strike':action='sweep'
    motif=t
    label=styles[t]+names[action]
    if base in unique:t,motif,label=unique[base]
    if motif in ('nova','detonate','inferno','thunder','blizzard','fan'):area=wide_beat=True
    local=utility(base,c,desc,action) if spell else None
    if local:
        # Retain the recorded contact time even when replacing a wide effect.
        area=False
        if local=='drain':t='fel'
        if local=='feast':t='soul'
        if local=='eclipse':t='void'
        if base=='VAC_917t':t='holy'
        if base=='RLK_048':t='soul'
        if base=='TTN_830':t='storm'
        label=styles[t]+(localNames.get(local) or names[local])
    seed=zlib.crc32(code.encode())&0x7fffffff
    cost=min(10,c.get('cost',0)or 0)
    w=1 if legend else .72 if area else .44+cost*.024 if unit else .35+cost*.027
    if c.get('rarity')=='EPIC':w+=.08
    # Nominal footprint in a 393px-high view. Integrate sampled framing
    # conservatively when a clip is vertical, heavily cropped, or shared.
    radius=(292 if area else 178 if legend else 120 if unit else 102)+math.floor(cost*2.4)
    if spell and not area and action in ('draw','gain','deck','mana','equip','ward','return','vow'):radius=98
    data={'tone':t,'route':action,'motif':motif,'seed':seed}
    if local:data['local']=local
    if legend:data['legend']=True
    elif featured_unit:data['featured']=True
    if area:data['area']=True
    if ref:
        conf=ref['confidence'];blend=min(.8,conf**2)
        reach=min(1.36,max(.97,ref['radius']*393*1.25/radius))
        radius*=1+blend*(reach-1)
        w=min(1.12,w+blend*(ref['light']-.4)*.36)
        data['ref']=[round(conf,3),round(ref['dark'],3),ref['env'],ref['radii']]
    if local:radius=86 if local in ('discover','split','portal','deck','draw') else 76
    data.update(radius=round(radius),weight=round(w,3))
    if not main and (spell or featured_unit or unit and ref):
        # Timing from the recording is trusted when the interval is clear.
        d=2600+seed%690 if legend else 1650 if unit else 1770+seed%376 if wide_beat else 1180+seed%382
        hit=1020 if legend else 665 if unit else 440 if wide_beat else 334 if action in ('draw','gain','deck','mana','vow','ward') else 392
        if ref and ref['confidence']>=.56:
            d=round(min(6,max(.85,ref['end']-ref['start']))*1000)
            hit=round(min(d*.85,max(190,(ref['peak']-ref['start'])*1000)))
        kind='ring' if unit else 'wave' if area else 'ray' if action in ('strike','barrage','freeze','break') else 'petal' if action in ('heal','buff','armor') else 'spark'
        data['extra']={'d':d,'hit':hit,'s':seed,'tone':t,'kind':kind,'authored':True}
    if unit and not featured_unit and not main and not ref:return None,'基础落地','保留通用落地'
    src='动作时间轴' if main else '录屏节奏再设计' if ref else '原创补充' if data.get('extra') else '事件反馈'
    return data,src,label

out={};summary=[];count=Counter()
for code,c in catalog.items():
    designRow,origin,label=design(code,c)
    if designRow:out[code]=designRow
    radius=(designRow or {}).get('radius','')
    if code in ('HERO_07bp','HERO_07bp2'):
        # The skill button and portrait use Sorcery's local transfer, not
        # the larger clip that may still be present in the raw source index.
        origin,label,radius='技能局部效果','暗影分流',33
    count[c['type'],origin]+=1
    r=records.get(code,{})
    summary.append([code,c['name'],c['type'],c.get('rarity',''),origin,label,
        'M%03d'%r['ref'] if r else '',r.get('peak',''),radius])
assert all(code in out for code,c in catalog.items() if c['type']=='SPELL' or featured(c))
assert all(not item.get('area') or not item.get('local') for item in out.values())
assert all(item.get('extra') and item['area'] for item in out.values() if item['motif']=='hellfire')
with tempfile.NamedTemporaryFile('w',dir=SRC,prefix='openstone.local.',delete=False) as f:
    json.dump(out,f,separators=(',',':'))
os.replace(f.name,SRC/'stage-design.json')
with (ROOT/'实战特效对照.csv').open('w',encoding='utf-8-sig',newline='')as f:
    w=csv.writer(f);w.writerow(['卡号','卡名','类型','稀有度','设计依据','效果主题','原片参考','参考峰值秒','落点核心半径（屏高 393，不含全屏效果）']);w.writerows(summary)
print(len(out),count)
