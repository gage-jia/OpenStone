"""Locate each local OpenStone input independently, including during a move."""
from pathlib import Path

PROJECT = Path(__file__).resolve().parents[1]
MODES = {'竞技场': '炉石', '标准': '标准', '狂野': '炉石狂野'}


def source_dir(name, parent=None):
    """An explicit parent limits lookup to that directory and its known layouts."""
    if parent is None:
        desktop = Path.home() / 'Desktop'
        roots = (PROJECT / '本机资料', desktop / 'OpenStone' / '本机资料', desktop)
    else:
        root = Path(parent).expanduser()
        roots = (root, root / '本机资料', root / 'OpenStone' / '本机资料')
    names = ('标准', '炉石标准') if name in ('标准', '炉石标准') else (name,)
    for root in roots:
        for folder in names:
            candidate = root / folder
            if candidate.is_dir():
                return candidate
    # Optional voice indexes can be absent. Required inputs fail at read time.
    return roots[0] / names[0]


def source_path(name, supplied=None, subfolder=''):
    """Honor custom paths and translate older commands naming a moved input."""
    if supplied is None:
        return source_dir(name) / subfolder
    path = Path(supplied).expanduser()
    if path.exists():
        return path
    leaf = path.parent if subfolder else path
    if leaf.name == name and (not subfolder or path.name == subfolder):
        return source_dir(name, leaf.parent) / subfolder
    return path
