"""Packaging contracts that never read a developer's personal library."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]


class Packaging(unittest.TestCase):
    def setUp(self):
        tree = tempfile.TemporaryDirectory()
        self.addCleanup(tree.cleanup)
        self.path = Path(tree.name)
        for name in ('index.html','practice.html','scripts/prepare.py','scripts/build-android.py',
                     'sw.js','app.webmanifest',
                     'design/icon-192.png','design/icon-512.png'):
            (self.path / name).parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / name, self.path / name)

    def prepare(self, edition, success=True):
        cmd = [sys.executable, 'scripts/prepare.py', edition]
        result = subprocess.run(cmd, cwd=self.path, capture_output=True)
        self.assertEqual(result.returncode == 0, success, result.stderr)

    def test_clean_ios_is_repeatable(self):
        self.prepare('practice')
        self.prepare('practice')
        self.assertEqual((self.path/'App/index.html').read_bytes(), (ROOT/'practice.html').read_bytes())
        self.assertTrue((self.path/'App/Cards/OpenStone.png').is_file())
        self.prepare('personal', False)

    def test_personal_data_is_not_overwritten_or_bundled(self):
        cards = self.path/'App/Cards'
        cards.mkdir(parents=True)
        saved = self.path/'App/index.html'
        saved.write_text('personal')
        self.prepare('practice', False)
        self.assertEqual(saved.read_text(), 'personal')
        saved.unlink()
        (cards/'test.webp').touch()
        self.prepare('practice', False)
        self.prepare('site')
        site = self.path/'dist/practice-web'
        self.assertEqual((site/'index.html').read_bytes(), (ROOT/'practice.html').read_bytes())
        self.assertEqual({p.relative_to(site).as_posix() for p in site.rglob('*') if p.is_file()},
                         {'index.html','sw.js','app.webmanifest','design/icon-192.png','design/icon-512.png'})
        (site/'unrelated.txt').touch()
        self.prepare('site', False)

    def test_sample_cannot_be_replaced_by_launcher_or_personal_page(self):
        sample = self.path/'practice.html'
        content = sample.read_bytes()
        for invalid in (b'<a href="App/index.html">OpenStone</a>', content + b'<script id="arenaRules">'):
            sample.write_bytes(invalid)
            self.prepare('practice', False)
            self.prepare('site', False)
            self.assertFalse((self.path/'App/index.html').exists())
            self.assertFalse((self.path/'dist/practice-web/index.html').exists())

    def test_android_example_excludes_personal_files(self):
        # Exercise the Android asset selector without an SDK, signing key or device.
        app = self.path/'App'
        (app/'Cards').mkdir(parents=True)
        (app/'Cards/test.webp').touch()
        (app/'index.html').write_text('<script id="arenaRules">')
        script = """import runpy
from pathlib import Path
apk = runpy.run_path('build-android.py')
page, images = apk['collect_assets'](True)
assert page == Path('../practice.html').read_bytes()
assert not images
"""
        icon = app/'Assets.xcassets/AppIcon.appiconset/Icon.png'
        icon.parent.mkdir(parents=True)
        icon.touch()
        subprocess.run([sys.executable, '-c', script], cwd=self.path/'scripts', check=True)

    def test_offline_update(self):
        self.prepare('site')
        site = self.path/'dist/practice-web'
        worker = (site/'sw.js').read_text()
        manifest = json.loads((site/'app.webmanifest').read_text())
        self.assertTrue((site/manifest['start_url']).is_file())
        for icon in manifest['icons']:
            self.assertTrue((site/icon['src']).is_file())
        with (self.path/'index.html').open('a') as page:
            page.write('<!-- change only the main launcher -->')
        self.prepare('site')
        self.assertEqual(worker, (site/'sw.js').read_text())
        with (self.path/'practice.html').open('a') as page:
            page.write('<!-- revision -->')
        self.prepare('site')
        self.assertNotEqual(worker, (site/'sw.js').read_text())


if __name__ == '__main__':
    unittest.main()
