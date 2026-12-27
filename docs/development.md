# 开发与测试

[首页](../README.md) · **简体中文** · [English](development.en.md) · [本机构建](install.md#local)

## 项目结构

| 文件 | 用途 |
| --- | --- |
| `index.html` | 加载离线资源包、预览截图。本机构建后通过 `OpenStone.local.js` 进入游戏。 |
| `源码/constructed-ui.js`、`源码/constructed.css` | 标准与狂野的套牌列表、卡面、备选牌和对局菜单。 |
| `源码/traditional-match.js`、`源码/traditional-engine.js` | 选择同模式对手、记录进度、组装套牌和处理专属备选。 |
| `源码/constructed-rules.js`、`源码/constructed-more.js` | 职业牌效果与连锁结算。 |
| `源码/engine.js`、`源码/compile-engine.cjs`、`源码/model/` | 对局规则、本机卡表和人机模型。 |
| `源码/bg/` | 酒馆战棋的招募、技能、自动战斗、对手与界面。 |
| `源码/assemble.cjs` | 生成 `App/index.html` 和隔离存档的内部测试页。 |
| `OpenStone.xcodeproj`、`App/`、`android/` | iOS 与 Android 容器，加载同一份本机游戏页面。 |

## 无需游戏资源的检查

在 Git 工作区根目录运行以下命令。第一项读取暂存区，检查私人文件、文档链接和截图校验值。后两项检查打包逻辑及模型脚本。GitHub Actions 还会检查其余 JavaScript 文件的语法。

```sh
python3 scripts/check.py
python3 -m unittest discover -s tests -p 'test_*.py'
node -e "new Function(require('./源码/model/embed.cjs'))"
```

`源码/model/net.js` 是模板，需先填入特征与权重。替换文档截图时，先查看实际画面，确认来源与使用权限，再同步 `.gitignore` 和 `scripts/check.py` 中对应的文件名与 SHA-256。其他游戏图像和构建产物留在本机。

<a id="data"></a>
## 本机数据

已有配套资源和生成好的卡表时，可以直接运行 `python3 scripts/prepare.py personal`。所需输入见 [prepare.py](../scripts/prepare.py)。`源码/exp-all.js` 是可执行代码，构建前请核对来源。完整资源和签名单独备份，清理工作区时请保留忽略文件。

导入脚本按资料类型分别查找目录，依次检查项目内的 `本机资料/`、`~/Desktop/OpenStone/本机资料/` 和旧版 `~/Desktop/`。可将 `炉石/`、`标准/`、`炉石狂野/`、`炉石ALL/`、`炉石冒险/` 放在 `本机资料/` 下。标准目录也支持旧名 `炉石标准/`。若手动指定父目录，脚本只在该目录及其下的上述布局中查找。

如需从原始数据重建，先备份本机生成文件并准备以下内容。

- 原始基础卡库目录，包含 `catalog.json`、`compat.json`、`draftdata.json`、`handbook.json` 和 `art-bounds.json`。不要用已合并的 2.0 卡库覆盖这份输入。
- 同版本的简中卡牌数据、FFmpeg，以及包含 `标准/` 和 `炉石狂野/` 的目录。两个目录下都应有卡牌图鉴 HTML、卡牌总表 CSV、特性目录和带框卡面。
- 完整的原有 `App/Cards/`、界面与特效素材。下列命令只合并卡库和套牌，界面图片需另外准备。

```sh
python3 scripts/rebuild-catalog.py --arena "$BASE_DATA" --cards "$ZH_CN_JSON" --desktop "$SETS"
python3 scripts/prepare-constructed.py "$SETS"
python3 scripts/collection-data.py --cards "$ZH_CN_JSON" --collection "$SETS/炉石ALL"
python3 scripts/prepare.py personal
```

其中 `BASE_DATA` 指向原始卡库目录，`ZH_CN_JSON` 指向中文卡牌 JSON 文件，`SETS` 指向两个图鉴目录的父目录，例如在项目根目录运行 `SETS="$PWD/本机资料"`。第二条命令会校验主牌数量和酋长乐队的归属。

全卡库导入读取 `炉石ALL/` 的卡牌总表、特性目录与带框卡面。升级时保留已生成的卡库，避免改变旧存档中的编号。导入新牌后请重跑下节的特效设计脚本。

## 可选的对战动画与配音

已有同版本的 `源码/stage-data.json`、`源码/stage-design.json` 或 `源码/entrance-voices.json` 时，运行 `python3 scripts/prepare.py personal` 即可把现有配置打入本机版。请单独备份这三份文件，Git 不会保存它们。

`scripts/stage-cues.json` 按卡牌编号和触发时机记录分镜与时长。对局直接绘制动作。没有对应分镜的传说随从使用 `源码/stage-poses.js` 中按原画选定的动作和道具。完整本机版可运行 `node scripts/build-theatre.cjs` 生成离线的 `动画预览.html`。只有配置了 `源码/private/references.json` 的本机才能在预览中对照原 GIF。

要重建动画配置，先准备三个模式目录各自的 `动画/` 索引与表格，以及 `源码/private/` 下的 `stage-probes.ndjson` 和 `field-measures.json` 两份实测数据。仓库不含这些输入。将 `SETS` 指向包含 `炉石/`、`标准/` 和 `炉石狂野/` 的目录，依次运行以下命令。

```sh
python3 scripts/prepare-motion.py --root "$SETS"
python3 scripts/design-effects.py
python3 scripts/prepare.py personal
```

导入有权使用的独立录音时，运行 `python3 scripts/import-voices.py --desktop "$SETS" --voices "$VOICES" --update`。将 `VOICES` 指向录音目录。找不到匹配录音时会保留原配置。

用下列测试检查出牌时序、透明背景、边路登场和范围法术的覆盖，以及手牌获得增益后的排列。需要完整本机版、动画配置、Python Playwright 和 Chrome。

```sh
python3 tests/motion.py
python3 tests/effects.py
python3 tests/panorama.py
python3 tests/support.py
python3 源码/qa/live-stats.py
```

## 本机回归

构建后，使用 Node.js 24 运行以下检查。最后一条浏览器测试需要 Python Playwright 和本机安装的 Google Chrome。

```sh
node 源码/qa/deckbook.cjs
node 源码/qa/collection-powers.cjs
node 源码/qa/standard-spells.cjs
node 源码/qa/rival-plan.cjs
node 源码/qa/collection-effects.cjs --all
node 源码/qa/constructed.cjs
node 源码/qa/constructed-classes.cjs
node 源码/qa/constructed-synergies.cjs
node 源码/qa/constructed-effects.cjs
node 源码/qa/constructed.cjs --ai
node 源码/bg/test-core.cjs
node 源码/bg/sim.cjs 10
python3 tests/hand.py
python3 tests/constructed.py
```

- 标准、狂野人机各 33 套，每职业各 3 套。确认双方的乐队三选一、复制和存档恢复使用正确备选，不混入奇利亚斯模块。
- 手机横屏检查上下滑动、模式切换、长按读牌、拖动取消、认输和保存后续局。更改存储键前补充迁移测试。
- 酒馆战棋检查购买、站位、自动战斗和排名。真实设备帧率与签名安装需另行验证。

更多测试见[人机复测](../源码/qa/ai/README.md)。

## 导出个人资源包

仅在已完成构建并确认来源可信的本机版中执行。输出位置要在 `App/` 之外，且文件不能已存在。

```sh
python3 scripts/export-pack.py ~/Desktop/OpenStone-2.2.ospack
```

脚本将构建好的游戏页面和 `App/Cards/` 下的图片封装成一个文件，并将大小及清单的 SHA-256 写入 `design/pack-pin.js`。每次更新校验值前请先审核构建内容，资源包只保留在本机。首次导入会核对清单和每个 8 MiB 数据块，每次启动都会在运行前校验游戏页面。使用 Playwright 和 Chrome 时，可在干净的源码目录执行 `python3 tests/portable.py ~/Desktop/OpenStone-2.2.ospack` 验证完整流程。
