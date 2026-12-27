#!/bin/zsh
# 双击导入本机单独录制的角色人声。
set -euo pipefail
umask 077
cd "${0:A:h}"
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin:/Applications/ChatGPT.app/Contents/Resources"

print -r -- 'OpenStone · 导入登场配音'
print -r -- '扫描「本机资料」中「炉石」「标准」「炉石狂野」各自的「动画」文件夹。'
print -r -- '也支持桌面上的旧目录和「炉石标准」文件夹名。'
print -r -- '请放入独立人声，保留匹配表里的 VO 文件名，或把录音按卡牌编号放进「动画/登场配音」。'
print -r -- '例如「本机资料/炉石狂野/动画/登场配音/ETC_080.wav」对应乐队经理精英牛头人酋长。'
print -r -- '推荐 WAV 或 MP3，也支持浏览器能解码的 M4A、OGG、FLAC。每段不超过 3 MiB 和 15 秒。'
print -r -- '只更新本次匹配的卡，未匹配卡牌原有的配音会保留。'
print
if [[ ! -f scripts/import-voices.py || ! -f scripts/local_sources.py || ! -f scripts/prepare.py || ! -s 源码/catalog.json ]]; then
  print -u2 -- '没有找到本机卡库和构建脚本。请在完整 OpenStone 文件夹内运行。'
  exit 1
fi
if ! command -v python3 >/dev/null; then
  print -u2 -- '请先安装 Python 3.9 或更新版本。'
  exit 1
fi
python3 -B scripts/import-voices.py --update
