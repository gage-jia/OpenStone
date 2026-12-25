from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parent
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,channel='chrome',chromium_sandbox=True)
 errors=[]
 page=b.new_page(viewport={'width':1008,'height':560},has_touch=True,is_mobile=True,device_scale_factor=2,offline=True)
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('requestfailed',lambda r:errors.append(str(r.url)[-70:]) if r.failure!='net::ERR_ABORTED' else None)
 page.goto((base.parents[1]/'App/index.html').as_uri())
 result=page.evaluate((base/'power-icons.js').read_text())
 assert result['unique']==len(result['names'])==25,result
 print('PASS', result['count'], 'power checks on both sides')
 assert not errors
 b.close()
