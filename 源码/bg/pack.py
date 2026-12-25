"""Create the embedded rule index and transcode supplied art for offline use."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import hashlib,subprocess,sys,re,json,shutil
if len(sys.argv) not in (2,3):
    raise SystemExit("Usage: python3 pack.py /path/to/your/local/input [ffmpeg]")
source=Path(sys.argv[1]).expanduser().resolve(strict=True)
out=Path(__file__).resolve().parent
root=out.parents[1]/'App/Cards/bg'
root.mkdir(exist_ok=True)
shutil.copyfile(source/'UI/官方画面参考/m24315645_1.jpg',root/'season.jpg')
db=json.loads((source/'资料索引/酒馆战棋图鉴.json').read_text())
tags=json.loads((source/'资料索引/特性释义.json').read_text())
files={}
def num(s,rx,default=0):
 m=re.search(rx,s)
 return int(m[1]) if m else default
for k,c in db.items():
 art=source/c['pic']
 key=hashlib.sha256(art.read_bytes()).hexdigest()[:20]
 files[key]=art
 for key2 in ['pic','face','art','sourceFace','sourceArt','sourceLarge']:
  c.pop(key2,None)
 c['img']=key
 c['cost']=num(c['stat'],r'(\d+) (?:时光标记|铸币)',3 if c['type']=='随从' else 0)
 if c['type']=='英雄':
  c['armor']=num(c['stat'],r'(?:单人|卡表) (\d+) 甲')
  c['armor2']=num(c['stat'],r'双打 (\d+) 甲',c['armor'])
for name,value in [('cards',db),('terms',{k:{i:x for i,x in v.items() if i in ['desc','trigger','result']} for k,v in tags.items()})]:
 (out/(name+'.json')).write_text(json.dumps(value,ensure_ascii=False,separators=(',',':')))
print(len(db),len(files),len(tags),flush=True)
def convert(pair):
 key,path=pair
 dest=root/(key+'.webp')
 if dest.exists() and dest.stat().st_size>0:return
 subprocess.run([sys.argv[2] if len(sys.argv)>2 else 'ffmpeg','-v','error','-nostdin','-i',str(path),'-c:v','libwebp','-quality','85','-y',str(dest)],check=True)
with ThreadPoolExecutor(max_workers=6) as pool:list(pool.map(convert,files.items()))
print('OK',sum(x.stat().st_size for x in root.glob('*.webp')))
