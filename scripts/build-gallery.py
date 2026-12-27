#!/usr/bin/env python3
"""Build an offline Chinese art browser from the local OpenStone installation.
Place this script in OpenStone/scripts and run python3 scripts/build-gallery.py.
To stage before moving the local archives, use --root /path/to/OpenStone
--sources ~/Desktop --out /path/to/卡牌原画.html. All URLs stay relative to
the final installation. No network access or third-party packages are needed.
"""
from pathlib import Path, PurePosixPath
from collections import Counter
import argparse, csv, json, re, struct

# Only these specific reprints have been checked visually alongside the source.
# Require explicit version links as well. A matching card name alone is not enough.
REPRINTS = set("""
CORE_UNG_912 CORE_EX1_129 CORE_EX1_058 CORE_ICC_210 WON_095 CORE_RLK_116
CORE_EX1_610 CORE_KAR_062 CORE_WW_374 WON_071 CORE_CS2_023 CORE_EDR_004_2026
CORE_CS2_029 CORE_RLK_062 WON_073 CORE_TSC_650 WON_329 CORE_CS2_028
CORE_TSC_076 CORE_BT_072 CORE_RLK_506 LEG_RLK_744 CORE_REV_507 CORE_GIFT_10
CORE_GIFT_09 CORE_LOE_076 CORE_AV_226 CORE_BOT_533 CORE_BT_117 CORE_REV_511
CORE_CS3_005 CORE_BT_514 CORE_UNG_941 CORE_BT_018 CORE_REV_022 CORE_CS2_012
CORE_BT_134 CORE_LOOT_516 CORE_MAW_022 CORE_REV_936 CORE_ICC_854 CORE_REV_251
CORE_DMF_238 CORE_KAR_076 CORE_ICC_705 CORE_RLK_741 CORE_VAN_EX1_572 CS3_033
CORE_EX1_105 VAN_EX1_058 VAN_EX1_610 VAN_NEW1_016 VAN_EX1_129 VAN_CS2_023
VAN_CS2_012 VAN_CS2_029 VAN_CS2_028 VAN_EX1_572 VAN_EX1_105
""".split())

def read_rows(path):
    with path.open(encoding='utf-8-sig', newline='') as file:
        rows = list(csv.DictReader(file))
    result = {r['卡牌编号']:r for r in rows}
    if len(result)!=len(rows) or any(not r['中文名'] for r in rows):
        raise ValueError(f'编号重复或缺少名称：{path}')
    return result

def size(path):
    with path.open('rb') as file:
        b=file.read(30)
    if b[:4]!=b'RIFF' or b[8:12]!=b'WEBP' or int.from_bytes(b[4:8],'little')+8!=path.stat().st_size:
        raise ValueError(f'WebP 文件异常：{path}')
    if b[12:16]==b'VP8 ':
        return struct.unpack_from('<HH',b,26)
    if b[12:16]==b'VP8X':
        return tuple(1+int.from_bytes(b[i:i+3],'little') for i in (24,27))
    if b[12:16]==b'VP8L':
        wh=int.from_bytes(b[21:25],'little')
        return (wh&16383)+1,((wh>>14)&16383)+1
    raise ValueError(path)

def generate(root, sources):
    folder=root/'App/Cards'
    all_rows=read_rows(sources/'炉石ALL/卡牌总表.csv')
    adventure=read_rows(sources/'炉石冒险/卡牌/卡牌总表.csv')
    tavern=json.loads((root/'源码/bg/cards.json').read_text(encoding='utf-8'))
    if not all_rows.keys() <= json.loads((root/'源码/catalog.json').read_text(encoding='utf-8')).keys():
        raise ValueError('总表与安装目录的卡牌版本不匹配')
    if not all(re.fullmatch('[a-zA-Z0-9_-]+',i) for i in (*all_rows,*adventure)):
        raise ValueError('卡牌编号含有非法路径字符')
    dimensions={i:size(folder/f'A{i}.webp') for i in all_rows}
    originals={i for i,s in dimensions.items() if s==(512,512)}
    # These bounds apply only to thumbnail framing. The viewer always uses
    # the full, unscaled source and the original files are never modified.
    bounds=json.loads((root/'源码/art-bounds.json').read_text(encoding='utf-8'))
    bounds.update({'EDR_517':[64,6,448,505],'EX1_572':[0,20,460,510]})
    modes=[[],[],[]]
    def append(row, mode):
        i=row['卡牌编号']
        archive='炉石冒险/卡牌' if mode else '炉石ALL'
        face=row['卡面文件']
        if face:
            rel=PurePosixPath(archive,face)
            if rel.is_absolute() or '..' in rel.parts or not (sources/rel).is_file():
                raise ValueError(f'无效的卡面路径：{rel}')
            face=str(rel)
        elif i!='JAIL_EVENT_100t':
            raise ValueError('找不到卡面：'+i)
        source=i
        if mode:
            art=f'Adventure/A{i}'
            w,h=size(folder/(art+'.webp'))
            kind='替代图'
        else:
            if i in REPRINTS and i not in originals:
                links=set(re.findall('〔([^〕]+)〕',row['版本关联'])) & originals
                if len(links)==1:
                    target=links.pop()
                    if all(row[k]==all_rows[target][k] for k in ('中文名','类型')):
                        source=target
            w,h=dimensions[source]
            kind='原画' if source in originals else '卡面插图'
            art='A'+source
            if i=='JAIL_EVENT_100t':
                kind,art='无独立图',''
            elif row['卡面核对']=='同卡原版参考':
                source=row['卡面来源编号']
                art='A'+source
                w,h=dimensions[source]
        group=row['收录类别']
        if mode:
            group=row['冒险分组']
        elif group in ('国服卡库','活动卡','往期核心','经典模式'):
            group='可收藏'
        modes[mode].append([i,row['中文名'],row['稀有度'] or '未标注',row['卡面职业'],row['类型'],
            group,kind,art,w,h,row['英文名'],row['画师'],row['系列'],row['费用'],face,
            source if source!=i else '',row['适用范围'],row['DBF编号'],bounds.get(source) if kind=='原画' else None])
    for r in all_rows.values():
        append(r,0)
    for i,r in tavern.items():
        if not re.fullmatch('[a-f0-9]+',r['img']) or not r['name']:
            raise ValueError(i)
        art='bg/'+r['img']
        w,h=size(folder/(art+'.webp'))
        modes[1].append([i,r['name'],'未标注','',r['type'],r['area'],'原画',art,w,h,'',
            r.get('author') or '',r['category'],str(r.get('tier') or ''),'','',r['mode'],str(r['dbf'])])
    for i,r in adventure.items():
        if i not in all_rows:
            append(r,2)
    for mode,rows in enumerate(modes):
        print(('传统对战','酒馆战棋','冒险专属')[mode],len(rows),dict(Counter(c[6] for c in rows)))
    return modes

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1])
    parser.add_argument('--sources',type=Path,help='Directory containing 炉石ALL and 炉石冒险')
    parser.add_argument('--out',type=Path)
    args=parser.parse_args()
    data=generate(args.root,args.sources or args.root/'本机资料')
    payload=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    target=args.out or args.root/'卡牌原画.html'
    target.write_text(HTML.replace('<!--DATA-->',payload),encoding='utf-8')
    print(f'{target} ({target.stat().st_size:,} bytes)')

HTML=r'''<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#14171e">
<title>卡牌原画 · OpenStone</title>
<style>
:root{--bg:#11141b;--panel:#1b1f28;--border:#303641;--muted:#a5aab6;--light:#f4efe5;--gold:#eed1a0;--serif:"Songti SC","STSong","Noto Serif CJK SC",serif;font:15px/1.48 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;color:var(--light);background:var(--bg);font-variant-numeric:tabular-nums}
*{box-sizing:border-box}
[hidden]{display:none!important}
html{scroll-padding:16px}
body,h1,h2,p,figure,dl,dd{margin:0}
body{min-height:100vh;background:linear-gradient(140deg,#25232a33,transparent 48%)}
button,select,input,a{font:inherit;color:inherit;outline-offset:4px;-webkit-tap-highlight-color:transparent}
button,select,a{cursor:pointer}
button,a{display:inline-flex;align-items:center;justify-content:center;gap:7px;border:0;padding:0;background:none;text-decoration:none;white-space:nowrap}
:focus-visible{outline:2px solid var(--gold)}
button:disabled{opacity:.36;cursor:default}
button:hover:enabled,a:hover{color:var(--gold)}
svg{height:18px;width:18px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;flex:none}
.wrap{width:min(100%,1650px);margin:auto;padding-inline:max(env(safe-area-inset-left),clamp(20px,4.2vw,68px)) max(env(safe-area-inset-right),clamp(20px,4.2vw,68px))}
header{background:#151820;border-bottom:1px solid var(--border)}
.head,.brand,.actions,.line,.filters,.rarities,.pages,.label,.detailnav,.modes{display:flex;align-items:center}
.head{min-height:86px;gap:clamp(20px,4.2vw,84px)}
.brand{gap:11px;flex:none}
.brand svg{width:43px;height:49px;color:var(--gold);stroke-width:1.2}
.brand small{display:block;font-size:10px;line-height:1.2;letter-spacing:.25em;font-weight:600;color:var(--gold)}
h1{font:700 23px/1.2 var(--serif);letter-spacing:.12em;margin:4px 0 0}
.modes{align-self:stretch;gap:clamp(16px,2.5vw,48px)}
.modes button{color:#acafba;height:100%;position:relative;font-weight:500}
.modes button[aria-pressed=true]{color:var(--gold)}
.modes button[aria-pressed=true]:after{content:"";position:absolute;height:2px;left:0;right:0;bottom:-1px;background:#e6bd82}
.modes small{font-size:12px;font-weight:400;opacity:.76}
.actions{margin-left:auto;gap:20px;font-size:14px;color:var(--muted)}
.soft,.box,.icon,.search,.select{border:1px solid var(--border);border-radius:8px}
.soft{color:var(--gold);background:#332d26;border-color:#5c4a36;padding:9px 15px;font-weight:500}
.soft:hover:enabled{background:#493a2b;border-color:#a3845a}
.filters{display:grid;grid-template-columns:minmax(235px,1.6fr) repeat(4,minmax(105px,.62fr)) auto;gap:12px;margin-top:28px}
.search,.select{height:44px;background:#191d26;position:relative;display:flex;align-items:center;min-width:0}
.search{gap:10px;padding:0 13px}
.search svg,.select svg{color:#a9b1c0}
.search:focus-within,.select:focus-within,.select:hover,.box:hover{border-color:#866f50}
.search input{width:100%;height:100%;min-width:0;background:none;border:none;outline:none;font-size:15px}
.search input::placeholder{color:#888e9d}
.select svg{position:absolute;right:12px;pointer-events:none;width:15px}
select{width:100%;appearance:none;border:none;outline:none;background:transparent;padding:0 32px 0 14px;height:100%;font-size:14px;text-overflow:ellipsis}
select option{background:#1b202a;color:#f5f1e9}
.select:has(option:checked:not([value=""])),.select.active{color:var(--gold);border-color:#635039}
#reset{height:42px;font-size:14px;padding:0 4px;color:#c1c5ce}
.line{justify-content:space-between;gap:14px;margin:21px 0 19px;color:var(--muted);font-size:14px}
.rarities{gap:4px;flex-wrap:wrap}
.rarities button{height:33px;padding:0 11px;border-radius:6px;color:#b9bdc7}
.rarities button[aria-pressed=true]{background:#3c342c;color:#f6d7a5}
.rarities button:hover:enabled{color:var(--light);background:#282e38}
.rarity{display:inline-flex;align-items:center;gap:5px;font-size:13px;font-weight:500;color:var(--r,#a2aab7)}
.rarity svg,.rarities svg{color:var(--r,#a2aab7);width:14px;height:17px;stroke:none}
.legend{--r:#ffb153}.epic{--r:#ce97f5}.rare{--r:#84bcff}.common{--r:#d6dce3}.free{--r:#8edcc3}
.pages{gap:9px;white-space:nowrap;justify-content:center;font-size:13px;color:var(--muted)}
.pages strong{font-size:14px;color:var(--light);font-weight:500}
.pages .count{border-right:1px solid var(--border);padding-right:18px;margin-right:8px}
.pages input{width:3.5em;height:28px;text-align:center;border:1px solid #39404b;border-radius:5px;background:#1d212a;color:var(--light);appearance:textfield;-moz-appearance:textfield}
.pages input::-webkit-inner-spin-button,.pages input::-webkit-outer-spin-button{appearance:none}
.pages button{width:29px;height:30px}
.pages svg{width:16px}
#grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:23px 18px}
.card{display:flex;position:relative;flex-direction:column;align-items:stretch;gap:0;justify-content:flex-start;min-width:0;text-align:left;white-space:normal;border-radius:11px;background:var(--panel);box-shadow:0 4px 10px #0002,inset 0 0 0 1px #ffffff10;transition:transform .18s ease,box-shadow .18s ease}
.card:focus-visible{outline-offset:3px}
@media(hover:hover){
 .card:hover{transform:translateY(-3px);box-shadow:0 6px 22px #070910a8,inset 0 0 0 1px #a89065}
}
.plate{display:grid;position:relative;place-items:center;overflow:hidden;aspect-ratio:1.23;background:radial-gradient(#343540,#0d1016 88%);border-radius:11px 11px 0 0}
.plate img{display:block;max-width:100%;max-height:100%;width:auto;height:auto;position:absolute;inset:0;margin:auto}
.plate.full img{object-fit:cover;width:100%;height:100%;transform:scale(1.055)}
.mark{position:absolute;bottom:7px;left:8px;padding:2px 6px;border-radius:4px;font-size:11px;background:#090d14d9;color:#d0d5e1;line-height:1.5}
.details{padding:13px 14px 14px;display:grid;gap:7px}
.card strong{font:600 17px/1.35 var(--serif);letter-spacing:.035em;overflow-wrap:anywhere}
.label{justify-content:space-between;gap:8px;color:var(--muted);font-size:12px;line-height:18px}
.label .role{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.label .rarity{flex:none}
#bottom{margin:34px auto 27px}
.note{font-size:13px;color:var(--muted);margin-bottom:17px}
.empty{padding:70px 0;text-align:center;color:var(--muted)}
.empty button{display:flex;margin:22px auto}
footer{border-top:1px solid var(--border);padding:24px 10px 34px;color:#898f9e;text-align:center;font-size:12px}
body:has(dialog[open]){overflow:hidden}
dialog{border:1px solid #444751;color:inherit;background:var(--panel);border-radius:15px;max-width:calc(100vw - 30px);max-height:92vh;max-height:92dvh;padding:0;box-shadow:0 32px 100px #0008}
dialog::backdrop{background:#05080fcc;backdrop-filter:blur(7px)}
.dialog{display:grid;grid-template-columns:minmax(0,1fr) 322px;width:min(906px,91vw)}
.stage{background:#0c0f15;display:grid;place-items:center;position:relative;min-height:425px;height:min(75dvh,584px)}
.stage img{position:absolute;inset:0;margin:auto;max-width:100%;max-height:100%;object-fit:contain}
aside{min-width:0;padding:26px;display:flex;flex-direction:column}
.icon{height:33px;width:33px;color:#d3d3d5}
.close{position:absolute;right:15px;top:15px;z-index:4;background:#161a22dd;color:white}
h2{font:700 26px/1.36 var(--serif);margin:13px 0 5px;overflow-wrap:anywhere}
#en{color:#a0a7b5;font-size:14px}
dl{margin:22px 0 18px;display:grid;grid-template-columns:max-content minmax(0,1fr);gap:10px 15px;font-size:14px;border-top:1px solid var(--border);padding-top:18px}
dt{color:var(--muted)}
dd{overflow-wrap:anywhere}
#origin{font-size:13px;color:#b8becc;margin-bottom:18px;line-height:1.8}
.tools{display:flex;flex-wrap:wrap;gap:9px;margin-top:auto}
.box{height:38px;color:var(--gold);font-size:13px;padding:0 12px;background:#232833}
.detailnav{margin-top:21px;justify-content:space-between;gap:8px;border-top:1px solid var(--border);padding-top:18px;font-size:13px;color:#afb4c2}
.detailnav button{height:34px;color:var(--light);gap:2px}
#about{width:496px;padding:26px 31px 32px}
#about h2{margin:0 0 17px}
#about p{margin-top:13px;line-height:1.85;font-size:14px;color:#b7becc}
#about strong{color:var(--gold)}
@media(min-width:1480px){#grid{grid-template-columns:repeat(6,minmax(0,1fr));gap:25px 20px}}
@media(max-width:1140px){
 .head{gap:26px}.modes{gap:22px}.actions{gap:15px}.modes small{display:none}
 .filters{gap:8px;grid-template-columns:minmax(202px,1.6fr) repeat(4,minmax(100px,.62fr)) auto}
 .rarities button{padding:0 7px}.pages .count{padding-right:9px;margin-right:0}
 #grid{grid-template-columns:repeat(4,minmax(0,1fr))}
}
@media(max-width:935px){
 .wrap{padding-inline:max(18px,env(safe-area-inset-left)) max(18px,env(safe-area-inset-right))}
 .head{gap:20px}.actions{gap:10px}.modes{gap:16px}.actions .hint{display:none}
 .filters{grid-template-columns:repeat(4,minmax(0,1fr)) auto;margin-top:19px}
 .search{grid-column:1/5;grid-row:1}#reset{grid-column:5;grid-row:1}
 .filters .select:last-of-type{grid-column:4/6}
 .rarities{gap:3px}.rarities button{padding:0 6px;font-size:13px;gap:4px}
 .line{margin:15px 0;flex-wrap:wrap;gap:10px}.pages{gap:6px}
 #grid{gap:16px 12px}.details{padding:10px}.card strong{font-size:16px}
 .dialog{grid-template-columns:minmax(0,1fr) 280px}aside{padding:22px}
}
@media(max-width:730px){
 .head{display:grid;grid-template-columns:1fr auto;grid-template-rows:65px 44px;gap:0}
 .brand{gap:7px}.brand svg{width:34px;height:40px}.brand small{font-size:9px}h1{font-size:19px}
 .modes{grid-column:1/3;grid-row:2;justify-content:space-between;gap:10px}
 .modes small{display:block;font-size:11px}.modes button{font-size:14px;gap:4px}
 .actions{grid-column:2;grid-row:1;font-size:13px;gap:14px}.actions .soft{padding:7px 10px}
 #grid{grid-template-columns:repeat(3,minmax(0,1fr))}
 .line .pages{justify-content:flex-start}.line .pages,.rarities{width:100%}
 .rarities{flex-wrap:nowrap;overflow:auto;padding-block:3px;scrollbar-width:none}
 .rarities button{flex-shrink:0}.pages .count{margin-right:auto;border:none}
 .dialog{display:flex;flex-direction:column;width:min(520px,91vw)}
 .stage{min-height:0;height:min(81vw,42dvh);width:100%}
 aside{padding:20px}h2{font-size:22px;margin:8px 0 3px}dl{margin:12px 0;padding-top:12px;gap:6px 15px}
 .detailnav{margin-top:13px;padding-top:9px}.close{right:10px;top:10px}
 .filters .select{height:38px}select{font-size:13px;padding-left:9px;padding-right:21px}
 .select svg{right:6px;width:13px}
}
@media(max-width:545px){
 .wrap{padding-inline:max(13px,env(safe-area-inset-left)) max(13px,env(safe-area-inset-right))}
 .search{height:42px}.search input{font-size:16px}
 .filters{grid-template-columns:repeat(3,minmax(0,1fr)) 54px;gap:8px}
 .search{grid-column:1/4}#reset{grid-column:4;padding:0;font-size:13px;gap:4px}
 .filters .select:nth-of-type(3){grid-column:3/5}
 .filters .select:last-of-type{grid-column:3/5;grid-row:3}
 .filters .select:nth-of-type(4){grid-column:1/3;grid-row:3}
 .filters .select:nth-of-type(2){grid-column:1/3;grid-row:2}
 #grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 10px}
 .card strong{font-size:15px}.label{font-size:11px;gap:5px}.rarity{font-size:12px;gap:3px}
 .label svg{width:12px}.details{padding:9px 10px 11px;gap:5px}.line{margin:12px 0}
 .label .role{letter-spacing:-.03em}.modes small{font-size:10px}
}
@media(max-width:465px){
 .rarities{gap:1px;justify-content:space-between}
 .rarities button{padding:0 4px;font-size:12px;gap:3px}
 .rarities svg{width:11px;height:15px}
}
@media(max-width:374px){.rarities svg{display:none}}
@media(max-height:540px) and (min-width:731px){
 .stage{min-height:0;position:sticky;top:0;height:92dvh}
 .close{position:sticky;float:right;margin-bottom:-33px;margin-right:12px}
 .dialog{clear:both}
}
@media(max-width:360px){.modes small{display:none}.brand svg{width:29px}.details{padding-inline:7px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important;scroll-behavior:auto!important}}
</style>
</head>
<body>
<svg width="0" height="0" style="display:none" aria-hidden="true"><defs>
 <symbol id="down" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></symbol>
 <symbol id="prev" viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></symbol>
 <symbol id="next" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></symbol>
 <symbol id="x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></symbol>
 <symbol id="gem" viewBox="0 0 16 20">
  <path fill="currentColor" d="m8 0 7 8-1 6-6 6-6-6-1-6Z"/>
  <path fill="#fff" opacity=".5" d="M8 0 1 8l5-1 2-7Zm0 0 3 7 4 1Z"/>
  <path fill="#000" opacity=".34" d="M1 8l1 6 6 6-2-7Zm14 0-1 6-6 6 3-7Z"/>
  <path fill="#fff" opacity=".28" d="m6 7 2-5 3 5-2 4Z"/>
 </symbol>
</defs></svg>
<header><div class="head wrap">
 <div class="brand">
   <svg viewBox="0 0 46 52" aria-hidden="true">
    <path d="M23 1 43 11v27L23 51 3 38V11Z" opacity=".72"/>
    <path fill="#262d37" d="m23 6 15 8v21L23 45 8 35V14Z"/>
    <path fill="#f2d6a8" stroke="none" d="m23 8 4 13 10 5-10 4-4 13-4-13-10-4 10-5Z"/>
    <path fill="#936a39" stroke="none" d="M23 8v18l4-5Zm0 35V26l-4 4Zm-14-17h14l-4-5Zm28 0H23l4 4Z"/>
    <path fill="#151820" d="m23 20 4 6-4 6-4-6Z"/>
   </svg>
   <div><small>OPENSTONE</small><h1>卡牌原画</h1></div>
 </div>
 <nav class="modes" aria-label="卡牌模式"></nav>
 <div class="actions">
  <button id="info" aria-label="图源说明"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/></svg><span class="hint">图源说明</span></button>
  <button class="soft" id="random"><svg viewBox="0 0 24 24"><path d="M3 6h2q2 0 4 3m6 8 2 1h4m-3-3 3 3-3 3M3 18h2c5 0 7-12 12-12h4m-3-3 3 3-3 3"/></svg>随机一张</button>
 </div>
</div></header>
<main class="wrap">
 <section aria-label="查找卡牌">
  <div class="filters">
   <label class="search"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="7.3"/><path d="m16 16 5 5"/></svg><input type="search" id="search" aria-label="搜索卡牌" placeholder="搜索卡名、编号或画师" autocomplete="off" spellcheck="false"></label>
   <label class="select"><select id="role" aria-label="职业"></select><svg><use href="#down"/></svg></label>
   <label class="select"><select id="group" aria-label="收录类别"></select><svg><use href="#down"/></svg></label>
   <label class="select"><select id="art" aria-label="图片类型"></select><svg><use href="#down"/></svg></label>
   <label class="select"><select id="sort" aria-label="排序"><option value="">推荐排序</option><option value="name">卡名排序</option><option value="rare">稀有度排序</option><option value="cost">费用从低到高</option><option value="id">编号排序</option></select><svg><use href="#down"/></svg></label>
   <button id="reset"><svg viewBox="0 0 24 24"><path d="M3 4v6h6M4 9a8.5 8.5 0 1 1 1 8"/></svg>重置</button>
  </div>
  <div class="line">
   <div class="rarities" aria-label="稀有度"></div>
   <div id="top" class="pages" aria-live="polite"></div>
  </div>
  <p class="note" hidden></p>
 </section>
 <section id="grid" aria-label="卡牌图片"></section>
 <div class="empty" hidden>当前条件下没有找到卡牌<button id="clear" class="soft">清除筛选</button></div>
 <nav id="bottom" class="pages" aria-label="翻页"></nav>
</main>
<footer>OpenStone　·　本机图鉴　　卡牌与美术版权归原权利人所有</footer>
<dialog id="preview" aria-labelledby="name">
 <button class="icon close" aria-label="关闭"><svg><use href="#x"/></svg></button>
 <div class="dialog">
  <figure class="stage"></figure>
  <aside>
   <div id="rarity"></div>
   <h2 id="name"></h2><p id="en"></p>
   <dl></dl><p id="origin"></p>
   <div class="tools"><button id="switch" class="box">查看卡面</button><a id="open" target="_blank" rel="noopener" class="box">打开图片<svg viewBox="0 0 24 24"><path d="M10 5H5v14h14v-5M14 4h6v6m0-6L10 14"/></svg></a></div>
   <div class="detailnav">
    <button id="back"><svg><use href="#prev"/></svg>上一张</button><span id="index"></span>
    <button id="forth">下一张<svg><use href="#next"/></svg></button>
   </div>
  </aside>
 </div>
</dialog>
<dialog id="about" aria-labelledby="about-title">
 <button class="icon close" aria-label="关闭"><svg><use href="#x"/></svg></button>
 <h2 id="about-title">图源说明</h2>
 <p id="summary"></p>
 <p><strong>卡面插图</strong>取自带框卡面，部分保留卡框边缘。点击图片可查看原始比例，再切换到完整卡面。同名重印保留独立编号，画面相同的版本会注明共用图源。</p>
 <p><strong>酒馆战棋</strong>按酒馆等级区分，金色版本和部分选项会共用插图。<strong>冒险专属</strong>仅收录传统卡库以外的编号，显示本机分类替代图。</p>
 <p>稀有度沿用本地总表中的标记，缺少记录的显示“未标注”。图鉴可离线使用，移动时请保留同级的 App 和本机资料文件夹。</p>
</dialog>
<script type="application/json" id="library"><!--DATA--></script>
<script>
'use strict';
const $=key=>document.querySelector(key);
const library=JSON.parse($('#library').textContent);
$('#library').remove();
const names=['传统对战','酒馆战棋','冒险专属'];
const order=['传说','史诗','稀有','普通','免费','未标注'];
const color=['legend','epic','rare','common','free','none'];
const select=['role','group','art','sort'];
const featured='EDR_000 CS2_029 TSC_654 DED_522 TIME_030 TLC_239 TIME_706 EDR_517 GDB_464 TSC_908 TLC_817 TIME_063 VAC_933 BT_175 GDB_127 MIS_708 TIME_861 TLC_426 SC_755 WORK_027 VAC_449 EX1_572 TLC_235 BOT_700'.split(' ');
const number=i=>i.toLocaleString('zh-CN');
const normalize=s=>s.normalize('NFKC').toLowerCase().trim();
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const gem=r=>!r||r==='未标注'?'':icon('gem');
const rarity=r=>'<span class="rarity '+color[order.indexOf(r)]+'">'+gem(r)+r+'</span>';
const preview=$('#preview'),grid=$('#grid'),search=$('#search');
const collator=new Intl.Collator('zh-Hans-CN',{numeric:true});
const batch=36;
let mode=0,chosen='',matches=[],current=0,index=0,viewFace=false;
function unpack(a){
 const [id,name,rarity,role,type,group,kind,src,width,height,en,artist,exp,cost,face,reuse,pool,dbf,bounds]=a;
 const card={id,name,rarity,role,type,group,kind,width,height,en,artist,exp,cost,face,reuse,pool,dbf,bounds};
 card.src=src?'App/Cards/'+src+'.webp':'';
 card.frame=face?'本机资料/'+face.split('/').map(encodeURIComponent).join('/'):'';
 card.terms=normalize([name,en,id,dbf,artist,exp].join(' '));
 const pos=featured.indexOf(id);
 card.rank=pos>=0?pos:kind==='原画'?100:kind==='卡面插图'?200:300;
 return card;
}
const records=library.map(mode=>mode.map(unpack));
const counts=records[0].reduce((t,c)=>(t[c.kind]=(t[c.kind]||0)+1,t),{});
$('#summary').textContent='传统对战按“炉石ALL”总表的 '+number(records[0].length)+' 个编号收录。其中 '+number(counts['原画'])+' 个可查看无框原画，'+number(counts['卡面插图'])+' 个提供卡面插图。另有 '+(counts['无独立图']||0)+' 个伪装编号无独立图片。';
const rarityButtons=['',...order];
$('.modes').innerHTML=names.map((name,i)=>'<button data-mode="'+i+'">'+name+' <small>'+number(records[i].length)+'</small></button>').join('');
$('.rarities').innerHTML=rarityButtons.map((r,i)=>'<button class="'+(color[i-1]||'')+'" data-rarity="'+r+'">'+gem(r)+(r||'全部')+'</button>').join('');
function choices(key,label,values){
 const field=$('#'+key);
 field.replaceChildren(new Option(label,''));
 for(const value of values)if(value)field.append(new Option(value,value));
 field.disabled=field.options.length===1;
}
function reset(){
 chosen='';search.value='';
 for(const id of select)$('#'+id).value='';
 refresh();
}
function changeMode(i){
 mode=i;
 const rows=records[i],unique=k=>[...new Set(rows.map(r=>r[k]))];
 for(const b of $('.modes').children)b.setAttribute('aria-pressed',i===Number(b.dataset.mode));
 const roles=mode===1?unique('type'):new Set(rows.flatMap(r=>r.role.split('、')));
 choices('role',mode===1?'全部类型':'全部职业',roles);
 $('#role').setAttribute('aria-label',mode===1?'类型':'职业');
 choices('group',mode===2?'全部冒险':'全部类别',unique('group'));
 choices('art','全部图源',unique('kind'));
 $('#sort').querySelector('[value="cost"]').textContent=mode===1?'酒馆等级排序':'费用从低到高';
 $('.rarities').hidden=mode===1;
 $('.note').hidden=mode===0;
 $('.note').textContent=mode===2?'冒险专属卡牌仅有本地分类替代图，暂无独立原画。':'酒馆战棋资料未标注稀有度，星级表示酒馆等级。';
 reset();
}
function refresh(){
 const q=normalize(search.value).split(/\s+/).filter(Boolean);
 const [role,group,art,sort]=select.map(key=>$('#'+key).value);
 for(const b of $('.rarities').children)b.setAttribute('aria-pressed',b.dataset.rarity===chosen);
 matches=records[mode].filter(c=>(!chosen||chosen===c.rarity)&&(!art||art===c.kind)&&
    (!role||(mode===1?c.type===role:c.role.split('、').includes(role)))&&
    (!group||group===c.group)&&q.every(word=>c.terms.includes(word)));
 const exact=normalize(search.value);
 const priority=c=>c.id.toLowerCase()===exact||c.dbf===exact?0:normalize(c.name)===exact||normalize(c.en)===exact?1:2;
 matches.sort((a,b)=>{
   if(sort==='name')return collator.compare(a.name,b.name);
   if(sort==='id')return collator.compare(a.id,b.id);
   if(sort==='rare')return order.indexOf(a.rarity)-order.indexOf(b.rarity);
   if(sort==='cost')return (a.cost===''?Infinity:+a.cost)-(b.cost===''?Infinity:+b.cost);
   return (exact?priority(a)-priority(b):0)||a.rank-b.rank;
 });
 $('#reset').disabled=!q.length&&!role&&!group&&!art&&!sort&&!chosen;
 $('#random').disabled=!matches.length;
 $('.empty').hidden=matches.length>0;
 showPage(0);
}
function unavailable(parent,label='图片未找到'){
 const s=document.createElement('span');
 s.className='note';s.textContent=label;parent.replaceChildren(s);
}
function imageFor(parent,path,name,thumb=false){
 if(!path){unavailable(parent,'暂无独立图片');return}
 const img=new Image();
 if(thumb){img.loading='lazy';img.decoding='async'}
 img.alt=name;
 img.onerror=()=>{if(img.parentNode===parent)unavailable(parent)};
 parent.replaceChildren(img);
 img.src=path;
}
function cardButton(c,n){
 const b=document.createElement('button');
 b.className='card';b.dataset.index=n;
 b.innerHTML='<span class="plate"></span><span class="details"><strong></strong><span class="label"><span class="role"></span></span></span>';
 const plate=b.firstElementChild;
 if(c.kind==='原画'&&c.width>=400)plate.classList.add('full');
 imageFor(plate,c.src,'',true);
 if(c.bounds){
   const [x,,end]=c.bounds;
   const scale=c.width/(end-x)*1.035, offset=50*(1-(x+end)/c.width);
   plate.firstElementChild.style.transform='scale('+scale+') translateX('+offset+'%)';
 }
 if(c.kind==='卡面插图'||c.kind==='替代图'){
   const mark=document.createElement('span');mark.className='mark';mark.textContent=c.kind;plate.append(mark);
 }
 b.querySelector('strong').textContent=c.name;
 b.querySelector('.role').textContent=mode===1?(c.cost?c.cost+' 星 · ':'')+c.type:c.role+' · '+c.type;
 b.querySelector('.label').insertAdjacentHTML('beforeend',rarity(c.rarity));
 return b;
}
function nav(el){
 const total=Math.max(1,Math.ceil(matches.length/batch));
 el.innerHTML='<span class="count"><strong>'+number(matches.length)+'</strong> 张卡牌</span>'+
  '<button aria-label="上一页" data-page="-1">'+icon('prev')+'</button>'+
  '<input type="number" inputmode="numeric" aria-label="前往页码" min="1" max="'+total+'" value="'+(current+1)+'"> / '+total+
  '<button aria-label="下一页" data-page="1">'+icon('next')+'</button>';
 el.querySelector('[data-page="-1"]').disabled=current===0;
 el.lastElementChild.disabled=current>=total-1;
 const input=el.querySelector('input');
 input.disabled=total===1;
 input.onfocus=()=>input.select();
 input.onkeydown=e=>{if(e.key==='Enter')input.blur()};
 input.onchange=()=>go((parseInt(input.value,10)||1)-1);
 el.onclick=e=>{
  const button=e.target.closest('[data-page]');
  if(button&&!button.disabled)go(current+Number(button.dataset.page));
 };
}
function go(n){
 showPage(n);window.scrollTo(0,0);
}
function showPage(n){
 current=Math.max(0,Math.min(n,Math.ceil(matches.length/batch)-1));
 const offset=current*batch;
 grid.replaceChildren(...matches.slice(offset,offset+batch).map((c,i)=>cardButton(c,offset+i)));
 nav($('#top'));nav($('#bottom'));$('#bottom').hidden=matches.length<=batch;
}
function drawImage(){
 const c=matches[index],path=viewFace?c.frame:c.src;
 imageFor($('.stage'),path,c.name);
 $('#switch').hidden=!c.frame;
 $('#switch').textContent=viewFace?'返回插图':'查看卡面';
 $('#open').hidden=!path;
 $('#open').href=path;
 $('#origin').textContent=(viewFace?'完整卡面':c.kind+(c.src?' · '+c.width+' × '+c.height:''))+(c.reuse?' · 与 '+c.reuse+' 共用插图':'');
}
function inspect(n){
 if(!matches[n])return;
 index=n;viewFace=false;
 const c=matches[n];
 $('#name').textContent=c.name;
 $('#rarity').innerHTML=rarity(c.rarity);
 $('#en').textContent=c.en===c.name?'':c.en;
 const dl=$('dl');dl.replaceChildren();
 for(const [k,v] of [['职业',c.role],['类型',c.type],[mode===1?'酒馆等级':'费用',mode===1&&c.cost?c.cost+' 星':c.cost],['系列',c.exp],['收录',mode===2?c.group:c.pool],['画师',c.artist],['编号',c.id]]){
  if(!v)continue;
  const dt=document.createElement('dt'),dd=document.createElement('dd');
  dt.textContent=k;dd.textContent=v;dl.append(dt,dd);
 }
 $('#index').textContent=number(index+1)+' / '+number(matches.length);
 $('#back').disabled=!index;$('#forth').disabled=index===matches.length-1;
 drawImage();
 if(!preview.open)preview.showModal();
 preview.scrollTop=0;
}
$('#switch').onclick=()=>{viewFace=!viewFace;drawImage()};
$('#back').onclick=()=>inspect(index-1);
$('#forth').onclick=()=>inspect(index+1);
grid.onclick=e=>{const b=e.target.closest('.card');if(b)inspect(+b.dataset.index)};
$('.modes').onclick=e=>{const b=e.target.closest('button');if(b&&mode!==+b.dataset.mode)changeMode(+b.dataset.mode)};
$('.rarities').onclick=e=>{const b=e.target.closest('button');if(b){chosen=b.dataset.rarity;refresh()}};
$('#random').onclick=()=>inspect(Math.floor(Math.random()*matches.length));
$('#reset').onclick=$('#clear').onclick=reset;
$('#info').onclick=()=>$('#about').showModal();
for(const d of document.querySelectorAll('dialog')){
 d.querySelector('.close').onclick=()=>d.close();
 d.onclick=e=>{
  if(e.target!==d)return;
  const box=d.getBoundingClientRect();
  if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)d.close();
 };
}
document.addEventListener('keydown',e=>{
 if(preview.open){
   if(e.key==='ArrowLeft')inspect(index-1);
   if(e.key==='ArrowRight')inspect(index+1);
 }else if(e.key==='/'&&!$('#about').open&&!e.target.closest('input,select')){
   e.preventDefault();search.focus();
 }
});
for(const id of select)$('#'+id).onchange=refresh;
search.oninput=e=>{if(!e.isComposing)refresh()};
search.oncompositionend=refresh;
changeMode(0);
</script>
</body>
</html>
'''

if __name__=='__main__':
    main()
