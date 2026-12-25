# 开发与测试

[首页](../README.md) · **简体中文** · [English](development.en.md) · [安装](install.md)

## 从哪里开始

| 路径 | 职责 |
| --- | --- |
| `index.html` | 完整游戏入口。本机完成构建后进入主菜单，干净检出时提供灯塔练习场入口和构建说明 |
| `practice.html` | 可独立玩的灯塔练习场，包含三条航道、8 张原创卡、中英界面、存档和输入处理 |
| `app.webmanifest`、`sw.js` | 练习场的主屏幕入口和离线缓存 |
| `App/OpenStone.swift`、`OpenStone.xcodeproj/` | iOS 容器，加载本地页面，处理触感和存档镜像 |
| `android/app/src/main/` | Android WebView、本地资源映射和触感桥接 |
| `源码/engine.js`、`源码/compile-engine.cjs` | 个人研究版的竞技场规则和组装入口 |
| `源码/model/`、`源码/rival-worker.js` | 本地决策评估和后台计算 |
| `源码/bg/` | 酒馆战棋的招募、战斗、对手和视图 |
| `源码/touch.js`、`源码/motion.js` | 指针跟踪、松手判定和动画编排 |
| `源码/exp-motion.js`、`源码/spell-force.js` | 战吼落地、法术轨迹和命中效果 |
| `scripts/`、`tests/`、`源码/qa/` | 构建、提交检查、练习场与个人版回归 |

iOS 容器和 Android 完整版使用生成的 `App/index.html`。Android 练习版直接打包 `practice.html`。完整游戏由 Node.js 组装，请直接修改源码。手动修改生成页会在下次构建时丢失。

## 干净检出

```sh
python3 scripts/check.py
python3 -m unittest discover -s tests -p 'test_*.py'
node --check sw.js
python3 scripts/prepare.py practice
python3 scripts/prepare.py site
```

`practice` 将独立示例 `practice.html` 准备为 iOS 的 `App/index.html`。`site` 将同一示例导出到 `dist/practice-web/index.html`，只附带清单、图标和离线缓存脚本。GitHub Actions 只打包练习场 APK 和该网页。不要部署仓库根目录或完整游戏。

暂存区检查会验证文件类型、文档相对链接、图标尺寸和部分敏感信息。它不能判断素材是否合法。网页内容变化后会更新缓存版本。首次安装要联网，升级时关闭旧页面再打开。

使用独立的 Python 环境执行浏览器验证。浏览器依赖只用于开发。

```sh
python3 -m pip install playwright
python3 -m playwright install chromium webkit firefox
python3 tests/practice.py --browser chromium
python3 tests/practice.py --browser webkit
python3 tests/practice.py --browser firefox
python3 tests/offline.py
```

## 个人研究工作区

仅适用于自己有权使用、能确认来源且与本版本匹配的本地输入。没有自动获取资源的步骤。完整清单位于 `scripts/prepare.py` 的 `INPUTS`，还包括 `App/Cards/` 下的图像、效果和酒馆目录。手册、卡表、数字字体、背景与动画数据都留在本机。`源码/exp-all.js` 会执行，务必按源码审查，不能当作普通图片导入。

保留这些输入的独立私有备份。Git 检出无法恢复这些输入。不要在个人目录执行清理全部忽略文件的命令。

使用 Node.js 24 和 Python 3.9 以上版本。在桌面验证触控和渲染还需要 WebKit 与本机 Google Chrome。

```sh
python3 scripts/prepare.py personal
node 源码/qa/brain.cjs
node 源码/qa/exp-highlight.cjs
node 源码/qa/exp-assembly.cjs
python3 tests/personal.py
python3 源码/qa/lobby.py
python3 源码/qa/attack-release.py
python3 源码/qa/attack-aim.py
python3 源码/qa/input-chain.py
python3 源码/qa/hand-continuity.py
python3 源码/qa/hand-off.py
python3 源码/qa/rival-settings.py
python3 源码/qa/slide-aim.py
python3 源码/qa/death-reflow.py
python3 源码/qa/battlegrounds.py
python3 源码/qa/battlecry-impact.py
python3 源码/qa/frame-release.py
```

## 构建 19 回归重点

- 竞技场节奏由 `源码/battle.js` 的 `rivalTiming` 控制。对手在 360 毫秒行动间隔内同步计算，动画时长系数为 0.72，攻击瞄准提示为 350 毫秒。用开过和关闭过旧加速功能的存档验证暂停、保存与恢复。酒馆的独立偏好应保持原样。
- 测试从长按读牌转到拖动、取消时收起手牌、多张同名卡中出一张、回合切换，以及攻击触发增益时的数字更新。
- `docs/screenshots/` 下的六张截图仅用于文档，不进入练习场安装包和网页导出。更换截图时核对画面内容与使用权限，再更新 `scripts/check.py` 中该文件对应的 SHA-256 值。保留其他媒体文件的排除规则。

## 动效调试

1. 先在手牌移除前判断本次战吼是否满足条件。只描述其他战吼的被动牌和效果召唤不应触发稀有度轮廓。
2. 检查有目标的战吼能否在入场回弹时发射。保留本体入场和光束飞行时长，核对伤害只结算一次。触屏法术的冲击应集中在目标附近，避免遮挡数字。
3. 用同一局面对比单次击杀和提前拖下一次攻击。观察碎片尚在时相邻随从能否补位，再瞄准横移中的目标，确认准星、扣血对象和实际松手位置一致。
4. 在出牌、抽牌期间展开手牌，连续拖出已有的牌，再取消下一张。核对费用、手牌顺序、随从数量、操作解锁和临时图层回收。回调间隔仅表示测试浏览器调度情况，设备帧率需在真机单独测量。

修改旧版存储键前请增加迁移测试。旧键用于兼容历史存档，真实设备标识和签名只在被 Git 忽略的本机配置中。
