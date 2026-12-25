#!/usr/bin/env python3
"""Prepare OpenStone entry points without mixing the two editions."""
import argparse
import hashlib
from pathlib import Path
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "App"
CARDS = APP / "Cards"
SRC = ROOT / "源码"
INPUTS = (
    "catalog.json", "compat.json", "draftdata.json", "handbook.json",
    "bg/cards.json", "bg/terms.json", "art-bounds.json", "exp-all.js", "figures.ttf",
    "lobby.jpg", "table.jpg", "crew.jpg", "magic.jpg", "more.jpg",
    "tribes.jpg", "desk.jpg", "playroom.jpg", "draftroom.jpg",
)
PUBLIC = ("index.html", "app.webmanifest", "design/icon-192.png", "design/icon-512.png")
LOGO = "OpenStone.png"


def practice_entry():
    """Only the optional sample belongs in the standalone packages."""
    entry = ROOT / "practice.html"
    if entry.is_symlink() or not entry.is_file():
        raise SystemExit("Missing practice.html. Use a clean checkout.")
    page = entry.read_bytes()
    if b'<meta name="application-name" content="openstone-practice">' not in page or b'id="arenaRules"' in page:
        raise SystemExit("Expected the standalone sample in practice.html.")
    return entry


def atomic_copy(source, dest):
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=dest.parent, delete=False) as stream:
        temp = Path(stream.name)
        with source.open("rb") as original:
            shutil.copyfileobj(original, stream)
    temp.replace(dest)


def practice():
    # Xcode copies the Cards directory recursively. A clean HTML file alone
    # cannot keep a private card library out of a practice IPA.
    CARDS.mkdir(parents=True, exist_ok=True)
    unexpected = [p for p in CARDS.iterdir() if p.name not in (".keep", LOGO, ".DS_Store")]
    entry = APP / "index.html"
    if (unexpected or (ROOT / "OpenStone.local.js").exists() or any((SRC / name).exists() for name in INPUTS)
            or (entry.exists() and b'openstone-practice' not in entry.read_bytes())):
        raise SystemExit("Personal files present. Use a clean checkout for iOS practice.")
    atomic_copy(practice_entry(), entry)
    atomic_copy(ROOT / "design/icon-192.png", CARDS / LOGO)
    print("OpenStone practice ready for Xcode.")


def site():
    # Export only the four audited files and a cache version tied to their bytes.
    dest = ROOT / "dist/practice-web"
    if dest.exists() and (dest.is_symlink() or any(
        p.is_symlink() or p.relative_to(dest).as_posix() not in (*PUBLIC, "sw.js", "design")
        for p in dest.rglob("*")
    )):
        raise SystemExit("Unexpected site files. Choose a clean checkout.")
    digest = hashlib.sha256()
    for name in PUBLIC:
        source = practice_entry() if name == "index.html" else ROOT / name
        atomic_copy(source, dest / name)
        digest.update((dest / name).read_bytes())
    worker = (ROOT / "sw.js").read_text(encoding="utf-8")
    digest.update(worker.encode())
    (dest / "sw.js").write_text(worker.replace("dev-v1", digest.hexdigest()[:16]), encoding="utf-8")
    print("Practice web app ready in dist/practice-web/.")


def personal():
    missing = [name for name in INPUTS if not (SRC / name).is_file()]
    if not (CARDS / "bg").is_dir() or not (CARDS / "Effects").is_dir():
        missing.append("App/Cards/{bg,Effects}")
    if missing:
        raise SystemExit("Personal inputs missing. See docs/development.en.md.\n" + "\n".join(missing))
    if not shutil.which("node"):
        raise SystemExit("Install Node.js to build the personal edition.")
    atomic_copy(ROOT / "design/icon-192.png", CARDS / LOGO)
    subprocess.run(["node", str(SRC / "assemble.cjs")], cwd=SRC, check=True)
    launcher = """<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>OpenStone</title>
<link rel="icon" href="App/Cards/OpenStone.png">
<style>body{margin:0;display:grid;min-height:100vh;place-content:center;background:#0a2336}
a{color:#ffe0a1;font:600 22px system-ui;text-decoration:none}</style>
<a href="App/index.html">打开 OpenStone</a>
<script>location.replace(document.querySelector('a').href)</script>
</html>
"""
    (ROOT / "OpenStone.html").write_text(launcher, encoding="utf-8")
    # Keep the tracked entry identical on a clean checkout and a personal build.
    (ROOT / "OpenStone.local.js").write_text(
        "location.replace('App/index.html' + (['#arena','#tavern'].includes(location.hash) ? location.hash : ''));\n",
        encoding="utf-8",
    )
    print("OpenStone local edition ready. Open OpenStone.html.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("target", choices=("practice", "site", "personal"))
    args = parser.parse_args()
    {"practice": practice, "site": site, "personal": personal}[args.target]()
