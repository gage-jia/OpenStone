"""Check local packaging with temporary fixtures, without signing keys or a private library."""
from pathlib import Path
import runpy
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
FRAMES = ("Wild.png", "Standard.png", "Options.png", "DeckFrame.png", "GameMenu.png", "HomeGold.png", "Ladder/Wild.png", "Ladder/Standard.jpg")
PAGE = '<script id="arenaRules"></script><script>globalThis.CONSTRUCTED={};</script>'


class Packaging(unittest.TestCase):
    def setUp(self):
        tree = tempfile.TemporaryDirectory()
        self.addCleanup(tree.cleanup)
        self.path = Path(tree.name)
        self.app = self.path / "App"
        self.cards = self.app / "Cards"
        self.page = self.app / "index.html"
        for name in ("scripts/prepare.py", "scripts/build-android.py", "design/icon-192.png",
                     "App/Assets.xcassets/AppIcon.appiconset/Icon.png"):
            (self.path / name).parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / name, self.path / name)

    def invoke(self, *args, success=True):
        result = subprocess.run([sys.executable, "-B", *args], cwd=self.path, capture_output=True, text=True)
        self.assertEqual(result.returncode == 0, success, result.stderr)
        self.assertNotIn("Traceback", result.stderr)
        return result.stderr

    def make_cards(self):
        for name in (*FRAMES, "bg/card.webp", "Effects/spell.webp", "F001.webp"):
            image = self.cards / name
            image.parent.mkdir(parents=True, exist_ok=True)
            image.write_bytes(b"test image")

    def test_clean_checkout_reports_required_assets(self):
        message = self.invoke("scripts/prepare.py", "personal", success=False)
        for name in ("源码/constructed.json", "源码/catalog.json", *FRAMES):
            self.assertIn(name, message)
        self.assertFalse(self.page.exists())
        self.assertFalse((self.path / "OpenStone.html").exists())
        self.assertFalse((self.path / "OpenStone.local.js").exists())

    def test_incomplete_inputs_preserve_existing_build(self):
        self.make_cards()
        self.page.write_text("previous build")
        (self.cards / "GameMenu.png").unlink()
        message = self.invoke("scripts/prepare.py", "personal", success=False)
        self.assertIn("App/Cards/GameMenu.png", message)
        self.assertNotIn("App/Cards/DeckFrame.png", message)
        self.assertEqual(self.page.read_text(), "previous build")
        self.assertFalse((self.cards / "OpenStone.png").exists())

    @unittest.skipUnless(shutil.which("node"), "Node.js required for the assembler fixture")
    def test_local_build_outputs(self):
        self.make_cards()
        src = self.path / "源码"
        for name in runpy.run_path(str(self.path / "scripts/prepare.py"))["INPUTS"]:
            (src / name).parent.mkdir(parents=True, exist_ok=True)
            (src / name).touch()
        (src / "assemble.cjs").write_text("require('fs').writeFileSync('../App/index.html', '" + PAGE + "');")
        for _ in range(2):
            self.invoke("scripts/prepare.py", "personal")
            self.assertEqual(self.page.read_text(), PAGE)
            for name in ("OpenStone.html", "OpenStone.local.js"):
                self.assertIn("App/index.html", (self.path / name).read_text())
            self.assertEqual((self.cards / "OpenStone.png").read_bytes(),
                             (self.path / "design/icon-192.png").read_bytes())

    def test_android_requires_a_built_game(self):
        for content in (None, "<title>OpenStone</title>", '<script id="arenaRules"></script>'):
            if content:
                self.page.write_text(content)
            message = self.invoke("scripts/build-android.py", success=False)
            self.assertIn("scripts/prepare.py personal", message)
        self.page.write_text(PAGE)
        self.assertIn("App/Cards/Wild.png", self.invoke("scripts/build-android.py", success=False))
        self.assertFalse((self.path / "dist/OpenStone.apk").exists())

    def test_android_selects_only_images_and_excludes_symlinks(self):
        self.make_cards()
        self.page.write_text(PAGE)
        (self.cards / "notes.txt").write_text("ignore this")
        script = """import runpy, sys
from pathlib import Path
sys.path.insert(0, 'scripts')
page, images = runpy.run_path('scripts/build-android.py')['collect_assets']()
assert page == Path('App/index.html').read_bytes()
assert {name for _, name in images} == {'assets/Cards/' + part for part in sys.argv[1:]}
"""
        args = ("-c", script, *FRAMES, "bg/card.webp", "Effects/spell.webp", "F001.webp")
        self.invoke(*args)
        (self.cards / "outside.png").symlink_to(self.path / "design/icon-192.png")
        self.assertIn("Unsupported card path", self.invoke(*args, success=False))


if __name__ == "__main__":
    unittest.main()
