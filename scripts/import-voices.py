#!/usr/bin/env python3
"""Match local, isolated entrance voice recordings to OpenStone card IDs.

Run before scripts/prepare.py personal. Use the exact indexed VO name, or put
one recording per card under 动画/登场配音/<ID>.wav (or --voices DIRECTORY).
Only reads the supplied index and audio files. No game packages or video tracks.
"""
import argparse
import base64
import csv
import hashlib
import json
import re
import shutil
import subprocess
import sys
import tempfile
from collections import defaultdict
from pathlib import Path
from local_sources import MODES, source_dir

SOURCE = Path(__file__).resolve().parents[1] / '源码'
AUDIO = {'.wav', '.mp3', '.m4a', '.ogg', '.flac'}
PLAY = re.compile(r'_(?:enter)?play\d*(?:_|$)', re.I)
INDEX = 'const {rows,assets,files,texts}='


def index_voices(desktop, catalog):
    """The supplied index uses column 12 for plays. Column 13 is other speech."""
    candidates, membership = {}, defaultdict(list)
    for mode, folder in MODES.items():
        directory = source_dir(folder, desktop) / '动画'
        for page in sorted(directory.glob('*.app/Contents/Resources/index.html')):
            with page.open(encoding='utf-8') as f:
                line = next((s.strip() for s in f if s.lstrip().startswith(INDEX)), '')
            if not line:
                continue
            data, _ = json.JSONDecoder().raw_decode(line[len(INDEX):].lstrip())
            ids = {p.stem.rsplit('〔', 1)[-1].rstrip('〕') for p in directory.rglob('*.lsfx?')}
            for row in data['rows']:
                code = row[1]
                if code not in ids or code not in catalog:
                    continue
                if mode not in membership[code]:
                    membership[code].append(mode)
                for slot in row[12]:
                    name, _, seconds = data['assets'][slot]
                    if name.upper().startswith('VO_') and PLAY.search(name):
                        candidates.setdefault(code, {})[name] = seconds
    return candidates, membership


def is_audio(path):
    if not 32 < path.stat().st_size <= 3 * 1024 * 1024:
        return False
    with path.open('rb') as stream:
        head = stream.read(16)
    return {
        '.wav': head.startswith(b'RIFF') and head[8:12] == b'WAVE',
        '.mp3': head.startswith(b'ID3') or (head[0] == 255 and head[1] & 224 == 224),
        '.m4a': head[4:8] == b'ftyp',
        '.ogg': head.startswith(b'OggS'),
        '.flac': head.startswith(b'fLaC'),
    }[path.suffix.lower()]


def recordings(desktop, folders, candidates, catalog):
    """Exact VO names may be shared. A manual card override stays with that ID."""
    known = {name.casefold(): name for names in candidates.values() for name in names}
    codes = {k.casefold(): k for k in catalog}
    direct, named = {}, {}
    roots = [(p, True) for p in folders] + [(source_dir(d, desktop) / '动画', False) for d in MODES.values()]
    for root, explicit in roots:
        for f in sorted(root.rglob('*')):
            if f.suffix.lower() not in AUDIO or f.is_symlink() or not f.is_file():
                continue
            rel = f.relative_to(root)
            if any(p.startswith('.') or p.endswith('.app') for p in rel.parts):
                continue
            name = known.get(f.stem.casefold())
            if name:
                key, table = name, named
            elif explicit or '登场配音' in rel.parts[:-1]:
                code = f.stem.rsplit('〔', 1)[-1].rstrip('〕')
                key, table = codes.get(code.casefold()), direct
                if not key:
                    continue
            else:
                continue
            if not is_audio(f):
                print(f'无法识别或音频过大，已跳过 {f.name}')
            elif key not in table:
                table[key] = f
            elif table[key] != f and table[key].read_bytes() != f.read_bytes():
                print(f'同名录音内容不同，沿用首先找到的文件 {table[key].name}')
    return direct, named


def pack(candidates, direct, named):
    clips, indices, cards = [], {}, {}
    for code in sorted(set(candidates) | set(direct)):
        options = [direct[code]] if code in direct else [
            named[k] for k in candidates.get(code, {}) if k in named]
        for file in options:
            data = file.read_bytes()
            digest = hashlib.sha256(data).digest()
            if digest not in indices:
                indices[digest] = len(clips)
                clips.append(base64.b64encode(data).decode('ascii'))
            index = indices[digest]
            if index not in cards.setdefault(code, []):
                cards[code].append(index)
    return {'cards': cards, 'audio': clips}


def report(path, catalog, candidates, membership, direct, named):
    path.parent.mkdir(exist_ok=True, parents=True)
    with path.open('w', encoding='utf-8-sig', newline='') as f:
        writer = csv.writer(f)
        writer.writerow(['适用模式', '卡牌编号', '中文名', '登场配音候选文件名（以 WAV 为例）',
                         '参考时长（秒）', '候选序号', '候选总数', '匹配结果', '单段自备配音路径（相对动画目录）'])
        for code in sorted(set(candidates) | set(direct)):
            names = candidates.get(code, {})
            for i, (name, seconds) in enumerate((names or {'': ''}).items(), 1):
                status = '已匹配自备录音' if code in direct else '已匹配' if name in named else '仅有索引，缺录音'
                writer.writerow(['、'.join(membership[code]), code, catalog[code]['name'],
                                 name + '.wav' if name else '', seconds, i, len(names), status,
                                 '登场配音/' + code + '.wav'])


def update_local(bank, output):
    """Keep unmodified cards. Roll back the local build if assembly fails."""
    root = SOURCE.parent
    if not shutil.which('node'):
        raise SystemExit('没有找到 Node.js，请先安装 Node.js 24 再导入配音。原配置未更改。')
    if output.exists():
        previous = json.loads(output.read_text(encoding='utf-8'))
        slots = {value: i for i, value in enumerate(bank['audio'])}
        for code, clips in previous.get('cards', {}).items():
            if code in bank['cards']:
                continue
            for i in clips:
                value = previous['audio'][i]
                if value not in slots:
                    slots[value] = len(bank['audio'])
                    bank['audio'].append(value)
                bank['cards'].setdefault(code, []).append(slots[value])
    targets = [output] + [root / f for f in (
        'App/index.html', 'App/Cards/OpenStone.png', 'OpenStone.html',
        'OpenStone.local.js', '手感试玩.html',
    )]
    with tempfile.TemporaryDirectory(dir=root, prefix='openstone.local.') as directory:
        backup = Path(directory)
        for target in targets:
            if target.is_symlink() or not target.resolve().is_relative_to(root):
                raise SystemExit(f'文件指向其他位置，已停止更新 {target.name}')
            if target.exists():
                shutil.copy2(target, backup / target.name)
        staged = backup / 'new.json'
        staged.write_text(json.dumps(bank, separators=(',', ':')), encoding='utf-8')
        try:
            staged.replace(output)
            print('正在更新本机游戏，请稍候…', flush=True)
            subprocess.run([sys.executable, '-B', 'scripts/prepare.py', 'personal'], cwd=root, check=True)
        except (OSError, subprocess.CalledProcessError, KeyboardInterrupt):
            for target in targets:
                saved = backup / target.name
                if saved.is_file():
                    saved.replace(target)
                else:
                    target.unlink(missing_ok=True)
            raise SystemExit('本次更新未完成，已恢复原有配音及游戏入口。')
    print(f"更新成功。当前共有 {len(bank['cards'])} 张牌配有语音。请重新打开 OpenStone.html。")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--desktop', type=Path, help='Parent of local sets, defaults to 本机资料 or Desktop')
    parser.add_argument('--voices', type=Path, action='append', default=[],
                        help='Additional directory of isolated voice recordings (repeatable)')
    parser.add_argument('--report', type=Path, help='Optional CSV of expected recordings')
    parser.add_argument('--output', type=Path, default=SOURCE / 'entrance-voices.json')
    parser.add_argument('--update', action='store_true',
                        help='Keep unmatched cards and rebuild the local game after a successful import')
    args = parser.parse_args()
    if args.update and args.output != SOURCE / 'entrance-voices.json':
        parser.error('更新本机游戏时请使用默认配音配置路径。')
    for directory in args.voices:
        if not directory.is_dir():
            parser.error(f'配音目录不存在 {directory}')
    catalog = json.loads((SOURCE / 'catalog.json').read_text(encoding='utf-8'))
    catalog = {k: v for k, v in catalog.items() if v['type'] in ('MINION', 'HERO', 'WEAPON')}
    candidates, membership = index_voices(args.desktop, catalog)
    direct, named = recordings(args.desktop, args.voices, candidates, catalog)
    bank = pack(candidates, direct, named)
    print(f"登场候选 {len(candidates)} 张，匹配 {len(bank['cards'])} 张，独立录音 {len(bank['audio'])} 段。")
    if args.report:
        report(args.report, catalog, candidates, membership, direct, named)
    if not bank['audio']:
        print('没有匹配到独立配音，本次未更新游戏，原有配置不变。')
        return
    if args.update:
        update_local(bank, args.output)
        return
    args.output.parent.mkdir(exist_ok=True, parents=True)
    with tempfile.NamedTemporaryFile('w', dir=args.output.parent, prefix='openstone.local.', encoding='utf-8', delete=False) as f:
        json.dump(bank, f, separators=(',', ':'))
    Path(f.name).replace(args.output)


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, KeyError, IndexError, TypeError) as exc:
        raise SystemExit(f'无法完成配音导入，请检查卡库、录音及已有配音配置。详情 {exc}')
