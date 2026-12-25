"""Use a temporary loopback server to verify a real offline navigation."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import threading
from playwright.sync_api import sync_playwright

folder = Path(__file__).resolve().parents[1] / 'dist/practice-web'
if not (folder/'sw.js').is_file():
    raise SystemExit('Run python3 scripts/prepare.py site first.')
handler = partial(SimpleHTTPRequestHandler, directory=str(folder))
with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    browser = pw.chromium.launch(channel=os.getenv('OPENSTONE_CHROME_CHANNEL') or None)
    try:
        ctx = browser.new_context()
        page = ctx.new_page()
        url = f'http://127.0.0.1:{server.server_port}/'
        page.goto(url)
        page.wait_for_function('!!navigator.serviceWorker.controller', timeout=10000)
        assert page.locator('.lane').count() == 3
        page.close()
        ctx.set_offline(True)
        for path in ('index.html',''):
            page = ctx.new_page()
            response = page.goto(url + path)
            assert response.ok and response.from_service_worker
            assert page.locator('.lane').count() == 3
            page.close()
        print('Offline startup passed for the launch URL and directory URL.')
    finally:
        browser.close()
        server.shutdown()
