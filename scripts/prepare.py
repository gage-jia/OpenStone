#!/usr/bin/env python3
"""Build OpenStone entry points from local game data and artwork."""
import argparse
from pathlib import Path
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "App"
CARDS = APP / "Cards"
SRC = ROOT / "源码"
INPUTS = (
    "catalog.json", "compat.json", "constructed.json", "draftdata.json", "handbook.json",
    "bg/cards.json", "bg/terms.json", "art-bounds.json", "exp-all.js", "figures.ttf",
    "lobby.jpg", "table.jpg", "crew.jpg", "magic.jpg", "more.jpg",
    "tribes.jpg", "desk.jpg", "playroom.jpg", "draftroom.jpg",
)
LOGO = "OpenStone.png"
FRAMES = ("Wild.png", "Standard.png", "Options.png", "DeckFrame.png", "GameMenu.png", "HomeGold.png", "Ladder/Wild.png", "Ladder/Standard.jpg")


def check_assets(missing=()):
    """Check UI and image inputs before replacing an existing build or signing an APK."""
    missing = list(missing)
    for name in FRAMES:
        if not (CARDS / name).is_file():
            missing.append(f"App/Cards/{name}")
    for pattern in ("F*.webp", "bg/*.webp", "Effects/*.webp"):
        if not any(p.is_file() for p in CARDS.glob(pattern)):
            missing.append(f"App/Cards/{pattern}")
    if missing:
        raise SystemExit("缺少本机构建资源 / Missing local assets. "
                         "See docs/development.md or docs/development.en.md.\n" + "\n".join(missing))


def atomic_copy(source, dest):
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=dest.parent, delete=False) as stream:
        temp = Path(stream.name)
        with source.open("rb") as original:
            shutil.copyfileobj(original, stream)
    temp.replace(dest)


def personal():
    check_assets(f"源码/{name}" for name in INPUTS if not (SRC / name).is_file())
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
        "location.replace('App/index.html' + (['#arena','#tavern','#adventure'].includes(location.hash) ? location.hash : ''));\n",
        encoding="utf-8",
    )
    print("OpenStone local edition ready. Open OpenStone.html.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("target", choices=("personal",))
    parser.parse_args()
    personal()
