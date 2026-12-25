# 开发与测试

[首页](../README.md) · **简体中文** · [English](development.en.md) · [安装](install.md)

## 从哪里开始

| 路径 | 职责 |
| --- | --- |
| `index.html` | 可独立玩的灯塔练习场，包含三条航道、8 张原创卡、中英界面、存档和输入处理 |
| `app.webmanifest`、`sw.js` | 练习场的主屏幕入口和离线缓存 |
| `App/OpenStone.swift`、`OpenStone.xcodeproj/` | iOS 容器，加载本地页面，处理触感和存档镜像 |
| `android/app/src/main/` | Android WebView、本地资源映射和触感桥接 |
| `源码/engine.js`、`源码/compile-engine.cjs` | 个人研究版的竞技场规则和组装入口 |
| `源码/model/`、`源码/rival-worker.js` | 本地决策评估和后台计算 |
| `源码/bg/` | 酒馆招募、战斗、对手和视图 |
| `源码/touch.js`、`源码/motion.js` | 指针跟踪、松手判定和动画编排 |
| `源码/exp-motion.js`、`源码/spell-force.js` | 战吼落地、法术轨迹和命中效果 |
| `scripts/`、`tests/`、`源码/qa/` | 构建、提交检查、练习场与个人版回归 |

两个网页入口共用移动容器，各自维护玩法和数据。个人版通过 Node.js 组装，修改 `App/index.html` 会在下次构建时丢失。

## 干净检出

```sh
python3 scripts/check.py
python3 -m unittest discover -s tests -p 'test_*.py'
node --check sw.js
python3 scripts/prepare.py practice
python3 scripts/prepare.py site
```

暂存区检查会验证文件类型、文档相对链接、图标尺寸和部分敏感信息。它不能判断素材是否合法。网页导出只复制清单中的五个文件，内容变化后更新缓存版本。首次安装要联网，升级时关闭旧页面再打开。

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

保留这些输入的独立私有备份。Git 只保存代码，检出代码无法恢复它们。不要在个人目录执行清理全部忽略文件的命令。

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
python3 源码/qa/battlegrounds.py
python3 源码/qa/battlecry-impact.py
python3 源码/qa/frame-release.py
```

## 动效调试

1. 先在手牌移除前判断本次战吼是否满足条件。只描述其他战吼的被动牌和效果召唤不应触发稀有度轮廓。
2. 将轮廓汇聚和消散绑定到原有落地时刻，保持结算速度。触屏法术把冲击集中在目标附近，数字出现时避免遮挡。
3. 同时核验目标生命、随从数量、操作解锁和临时图层回收。回调间隔仅表示测试浏览器调度情况，设备帧率需在真机单独测量。

修改旧版存储键前请增加迁移测试。旧键用于兼容历史存档，真实设备标识和签名只在被 Git 忽略的本机配置中。
