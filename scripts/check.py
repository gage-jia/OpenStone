#!/usr/bin/env python3
"""Validate the Git index. This deliberately ignores untracked personal resources."""
from pathlib import Path, PurePosixPath
import io
import hashlib
import ast
import json
import plistlib
import re
import subprocess
import sys
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
ICON = 'App/Assets.xcassets/AppIcon.appiconset/Icon.png'
MEDIA = {ICON, 'design/icon-192.png', 'design/icon-512.png'}
# Only these reviewed documentation captures may pass the media check.
SCREENSHOTS = {
    'docs/screenshots/standard.jpg': '8b99ba19f6b898d53b602a3435e1f7fc7b4433b46d3b79203dc2d54980b7a51d',
    'docs/screenshots/wild.jpg': '0e019dbf30446c65c26c7d67ff243b97bdd4e0ae5151e6d04e803edd0e0f6eab',
    'docs/screenshots/band.jpg': '5592dd55612d628e9f1007476d128319c92f21d714126215ac3c7e2dd5aaaef0',
    'docs/screenshots/tavern.jpg': 'dd9212c3e9e584796c9b425e49e3a3c5785137879b942e7ae75035b35f798d81',
    'docs/screenshots/draft.jpg': 'f221155e79bead3d052beda2b2a1a77c33b411db74f0e5d4b1b7b69fd734c0cb',
    'docs/screenshots/arena.jpg': '4b6ffc90a236569527ce8ca3d11aa1c61ae0e8c5df349831ff61beb1b8f80e27',
}
BLOCK = {'.ospack','.apk','.aab','.ipa','.zip','.tar','.gz','.7z','.key','.pem','.p8','.p12',
         '.cer','.mobileprovision','.jks','.keystore','.mp4','.mov','.wav','.mp3','.ogg',
         '.m4a','.flac','.ndjson',
         '.gif','.jpg','.jpeg','.avif','.webp','.png','.woff','.woff2','.ttf','.sqlite'}
SECRET = re.compile(rb'-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----|gh[pousr]_[a-zA-Z0-9]{30,}|github_pat_[a-zA-Z0-9_]{30,}')
LINK = re.compile(r'!?\[[^\]]*\]\(([^)]+)\)')


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)


def audit():
    rows = git('ls-files', '--stage', '-z').decode().rstrip('\0').split('\0')
    index = {}
    for row in rows:
        head, name = row.split('\t', 1)
        mode, oid, stage = head.split()
        if mode not in ('100644', '100755') or stage != '0':
            raise ValueError(f'{name} is unmerged, a symlink or a submodule')
        index[name] = oid
    # One git process keeps this check fast even when there are many modules.
    query = ''.join(oid + '\n' for oid in index.values()).encode()
    stream = io.BytesIO(subprocess.check_output(['git','cat-file','--batch'], input=query, cwd=ROOT))
    problems = []
    for name, oid in index.items():
        path = PurePosixPath(name)
        suffix = path.suffix.lower()
        found, kind, size = stream.readline().decode().split()
        if found != oid or kind != 'blob':
            raise ValueError(f'Unexpected indexed object at {name}')
        data = stream.read(int(size))
        if stream.read(1) != b'\n':
            raise ValueError('Truncated Git batch')
        if (name.startswith('App/Cards/') and name != 'App/Cards/.keep' or
                name in ('App/index.html', 'OpenStone.html', '源码/exp-all.js') or
                name.startswith('源码/') and suffix == '.json' and path.parent != PurePosixPath('源码/model') or
                name.startswith(('dist/', 'build/')) or 'private' in path.parts or '.local.' in name or
                path.name.startswith('.env') or 'xcuserdata' in path.parts or
                (suffix in BLOCK and name not in MEDIA and name not in SCREENSHOTS)):
            problems.append(f'Private file or binary: {name}')
        if name in SCREENSHOTS:
            if hashlib.sha256(data).hexdigest() != SCREENSHOTS[name]:
                problems.append(f'Unreviewed documentation image: {name}')
            continue
        if name in MEDIA:
            size = {ICON: 1024, 'design/icon-192.png': 192, 'design/icon-512.png': 512}[name]
            if data[:8] != b'\x89PNG\r\n\x1a\n' or data[16:24] != size.to_bytes(4, 'big') * 2:
                problems.append(f'Invalid brand image: {name}')
            continue
        if len(data) > 420000 or SECRET.search(data) or re.search(rb'/(?:Users|home)/[^/\s]+/', data):
            problems.append(f'Review large file, absolute path or credential: {name}')
        text = data.decode('utf-8')
        if 'base64,' in text and re.search(r'base64,[A-Za-z0-9+/=]{1024}', text):
            problems.append(f'Embedded binary: {name}')
        if suffix in ('.webmanifest', '.json'):
            json.loads(text)
        elif suffix == '.py':
            ast.parse(text, filename=name, feature_version=(3,9))
        elif suffix == '.plist':
            plistlib.loads(data)
        elif suffix in ('.xml', '.xcscheme', '.svg'):
            ET.fromstring(data)
        elif suffix == '.md':
            for href in LINK.findall(text):
                if href.startswith(('https://', '#', 'mailto:')):
                    continue
                ref = (ROOT / path.parent / href.split('#')[0]).resolve().relative_to(ROOT).as_posix()
                if ref not in index and not any(p.startswith(ref.rstrip('/') + '/') for p in index):
                    problems.append(f'Broken documentation link in {name}: {href}')
    for needed in ('README.md','README.en.md','index.html','OpenStone.xcodeproj/project.pbxproj',
                   'android/app/src/main/AndroidManifest.xml',*MEDIA, *SCREENSHOTS):
        if needed not in index:
            problems.append(f'Missing: {needed}')
    if problems:
        sys.exit('\n'.join(problems))
    print(f'Checked {len(index)} staged files, local links, image dimensions and private inputs.')


if __name__ == '__main__':
    audit()
