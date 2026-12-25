from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
app=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parent.parent.parent/'App/index.html'
with sync_playwright() as pw:
 t=pw.webkit.launch().new_page(viewport={'width':852,'height':393},is_mobile=True,has_touch=True)
 err=[]
 t.on('pageerror',lambda e:err.append(str(e)))
 t.on('requestfailed',lambda r:err.append(r.url))
 t.goto(app.resolve().as_uri())
 urls=sorted('Cards/'+f.name for f in app.with_name('Cards').glob('*.*'))
 print('Files found',len(urls))
 t.set_default_timeout(120000)
 print(t.evaluate("""async urls=>{
 const required=E.library.flatMap(c=>['Cards/A'+c.code+'.webp','Cards/F'+c.code+'.webp']).concat(Object.values(heroData).flatMap(h=>['Hero','Power','Cast','Full'].map(k=>'Cards/'+k+h.num+(['Hero','Power'].includes(k)?'.png':'.jpg'))));
 let count=0,failures=[],images=[];
 if(required.length!==urls.length||required.some(x=>!urls.includes(x)))throw Error('File manifest mismatch');
 for(let c of E.library) {if(!details(c).includes('Cards/F'+c.code+'.webp')||!artOf(c).includes('Cards/A'+c.code+'.webp'))throw Error(c.name)}
 for(let i=2000;i<3000;i++)if(C(i)){let el=details(C(i));if(el.includes('undefined')||el.includes('NaN'))failures.push([i,C(i).name,el.substring(0,120)])}
 for(let i=0;i<urls.length;i+=16){
  await Promise.all(urls.slice(i,i+16).map(async file=>{const img=new Image();img.src=file;try{await img.decode();if(img.naturalWidth<60)images.push(file);else count++}catch{images.push(file)}}))
 }
 return {count,images,failures}
}""",urls))
 print('Errors',err[:5])
