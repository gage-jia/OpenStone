"""Check the portable file format without bundling a game or real media."""
from hashlib import sha256
from pathlib import Path
import json
import runpy
import struct
import tempfile
import unittest
from unittest.mock import patch

tools = runpy.run_path(str(Path(__file__).resolve().parents[1]/'scripts'/'export-pack.py'))


class PortableTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        root = Path(temp.name)
        self.app = root/'App'
        self.cards = self.app/'Cards'
        self.cards.mkdir(parents=True)
        (self.cards/'OpenStone.png').write_bytes(b'icon')
        (self.cards/'test.webp').write_bytes(b'example')
        (self.cards/'progress.json').write_text('{}')
        (self.app/'index.html').write_text('<html></html>')
        self.pack, self.pin = root/'game.ospack', root/'pin.js'

    def build(self):
        page = b'<style>body{background:url(Cards/OpenStone.png)}</style>'
        with patch.dict(tools['export'].__globals__, portable_page=lambda _: page, BLOCK=16):
            return tools['export'](self.app, self.pack, self.pin)

    def test_manifest_bounds_and_pin(self):
        size, count, digest = self.build()
        data = self.pack.read_bytes()
        self.assertEqual((size,count), (len(data),2))
        self.assertEqual(data[:8], b'OSPACK01')
        self.assertEqual(data[-8:], data[:8])
        length = struct.unpack('<I', data[-12:-8])[0]
        raw, body = data[-12-length:-12], data[:-12-length]
        self.assertEqual(sha256(raw).hexdigest(), digest)
        self.assertIn(digest,self.pin.read_text())
        m = json.loads(raw)
        self.assertEqual(m['pageHash'], sha256(body[8:8+m['page']]).hexdigest())
        self.assertEqual(m['blocks'], [sha256(body[i:i+16]).hexdigest() for i in range(0,len(body),16)])
        offset, length = m['images']['Cards/test.webp']
        self.assertEqual(body[offset:offset+length], b'example')
        self.assertNotIn('Cards/progress.json',m['images'])
        with self.assertRaises(ValueError):
            self.build()
        self.assertEqual(self.pack.read_bytes(),data)

    def test_refuses_links_and_unbuilt_page(self):
        with self.assertRaises(ValueError):
            tools['export'](self.app, self.pack, self.pin)
        (self.cards/'link.png').symlink_to(self.cards/'OpenStone.png')
        with self.assertRaises(ValueError):
            self.build()
        self.assertFalse(self.pack.exists())
        self.assertFalse(self.pin.exists())
