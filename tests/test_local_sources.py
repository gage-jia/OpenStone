"""Source lookup must work while individual local folders are being moved."""
import importlib.util
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location(
    'local_sources', Path(__file__).resolve().parents[1] / 'scripts/local_sources.py')
sources = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sources)


class LocalSources(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        home = Path(temp.name)
        self.desktop = home / 'Desktop'
        self.project = home / 'Renamed Project'
        self.local = self.project / '本机资料'
        self.desktop_local = self.desktop / 'OpenStone' / '本机资料'
        for stub in (patch.object(Path, 'home', return_value=home),
                     patch.object(sources, 'PROJECT', self.project)):
            stub.start()
            self.addCleanup(stub.stop)

    def test_move_one_folder_at_a_time(self):
        for name in ('炉石', '标准', '炉石狂野', '炉石ALL', '炉石冒险'):
            (self.desktop / name).mkdir(parents=True)
            self.assertEqual(sources.source_dir(name), self.desktop / name)
            (self.desktop_local / name).mkdir(parents=True)
            self.assertEqual(sources.source_dir(name), self.desktop_local / name)
            (self.local / name).mkdir(parents=True)
            self.assertEqual(sources.source_dir(name), self.local / name)
            self.assertEqual(sources.source_dir(name, self.project), self.local / name)
            self.assertEqual(sources.source_dir(name, self.local), self.local / name)
            self.assertEqual(sources.source_dir(name, self.desktop), self.desktop / name)

    def test_standard_alias_and_custom_parent(self):
        (self.desktop / '炉石标准').mkdir(parents=True)
        self.assertEqual(sources.source_dir('标准'), self.desktop / '炉石标准')
        (self.local / '标准').mkdir(parents=True)
        self.assertEqual(sources.source_dir('炉石标准'), self.local / '标准')
        elsewhere = self.desktop / 'Other'
        self.assertEqual(sources.source_dir('标准', elsewhere), elsewhere / '标准')

    def test_arguments_from_older_build_commands(self):
        for name, sub in [('炉石', ''), ('炉石ALL', ''), ('炉石冒险', '数据表')]:
            moved = self.desktop_local / name / sub
            moved.mkdir(parents=True)
            self.assertEqual(sources.source_path(name, self.desktop / name / sub, sub), moved)
            self.assertEqual(sources.source_path(name, None, sub), moved)
        explicit = self.desktop / 'Other'
        explicit.mkdir()
        self.assertEqual(sources.source_path('炉石ALL', explicit), explicit)


if __name__ == '__main__':
    unittest.main()
