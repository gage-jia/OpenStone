"""Offline smoke test for a clean checkout and an independently supplied local pack."""
from pathlib import Path
import sys
import tempfile
from playwright.sync_api import sync_playwright

def test(ctx,root,pack):
    page=ctx.new_page()
    page.set_default_timeout(6000)
    errors=[]
    page.on('pageerror',lambda err: errors.append(str(err)[:180]))
    urls=[]
    ctx.on('request',lambda req: urls.append(req.url[:130]) if req.url.startswith(('http:', 'https:')) or '/Cards/' in req.url else None)
    url=(root/'index.html').as_uri()
    page.goto(url)
    page.wait_for_function("!document.querySelector('#packPick').disabled")
    field=page.locator('#packFile')
    field.set_input_files({'name':'wrong.ospack','mimeType':'application/octet-stream','buffer':b'bad'})
    page.wait_for_function("document.getElementById('packStatus').innerText.includes('大小')")
    assert page.locator('main.home').count()==0
    print('Bad file refused')
    field.set_input_files(str(pack))
    for _ in range(240):
        if page.locator('main.home.sunlit').count():break
        if errors or (page.locator('#packPick').count() and page.locator('#packPick').is_enabled()):break
        page.wait_for_timeout(500)
    if not page.locator('main.home.sunlit').count():
        raise AssertionError((errors,page.locator('body').inner_text()[:350]))
    print('Verified and started',page.title())
    def tap(name):
        page.locator('[data-a="'+name+'"]').last.click()
    tap('constructed')
    tap('ctBook')
    page.wait_for_function("Array.from(document.querySelectorAll('.cbCard img')).some(x=>x.complete&&x.naturalWidth>0)")
    assert page.evaluate("document.querySelector('.cbCard img').src.startsWith('blob:')")
    assert page.locator('.cbReturn svg').count() == 1
    print('Collection artwork loaded')
    page.evaluate("data.stats.games=43;save();page('home')")
    tap('adventure')
    page.locator('.avSelect').wait_for()
    assert page.locator('.avMode').count() == 17
    page.evaluate("page('home')")
    tap('arena')
    page.locator('.arWallet').wait_for()
    tap('home')
    tap('tavern')
    page.locator('[data-bg=home]').first.click()
    print('Four modes reachable')
    page.close()
    page=ctx.new_page()
    page.on('pageerror',lambda e:errors.append(str(e)[:180]))
    page.goto(url)
    for _ in range(100):
        if page.locator('main.home.sunlit').count():break
        if page.locator('#packPick:enabled').count():break
        page.wait_for_timeout(500)
    if not page.locator('main.home.sunlit').count():
        raise AssertionError(('Could not restore',errors,page.locator('body').inner_text()[:240]))
    assert page.evaluate('data.stats.games===43')
    print('Cache restored and save kept')
    page.close()
    page=ctx.new_page()
    page.goto(url+'#packs')
    # Alter a byte in a browser-only copy, keeping the footer and file size.
    # Replacing the cached installation with this file must fail safely.
    page.locator('#packPlay').wait_for()
    page.evaluate("""document.querySelector('#packFile').addEventListener('change',e=>{
      const f=e.target.files[0], dt=new DataTransfer();
      dt.items.add(new File([new Uint8Array([0]), f.slice(1)],f.name));
      e.target.files=dt.files;
    }, {capture:true, once:true})""")
    page.locator('#packFile').set_input_files(str(pack))
    page.wait_for_function("document.getElementById('packStatus').innerText.includes('校验失败')")
    page.reload()
    page.locator('#packPlay').wait_for()
    print('Corrupt replacement refused, existing cache preserved')
    page.locator('#packForget').click()
    page.locator('#packForget').wait_for(state='hidden')
    assert page.evaluate("JSON.parse(localStorage.getItem('openstone.arena.37.2.2')).stats.games===43")
    assert not errors,errors
    assert not urls,urls[:3]
    print('Only pack cache cleared. No network requests or loose art required.')
    ctx.close()

if __name__=='__main__':
    with sync_playwright() as pw, tempfile.TemporaryDirectory() as profile:
        ctx=pw.chromium.launch_persistent_context(profile, channel='chrome',headless=True,
            viewport={'width':1160,'height':720}, offline=True)
        test(ctx,Path(__file__).resolve().parents[1],Path(sys.argv[1]).resolve())
