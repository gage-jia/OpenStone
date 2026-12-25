# 更新记录

[首页](README.md) · [English](#english)

## 1.8 · iOS 构建 16

- 项目和 App 使用 OpenStone 名称，恢复原图标和原有模式名称。主菜单开放「竞技模式 → 地下竞技场」与「酒馆战棋」。
- 根目录 `index.html` 在本机构建后进入主菜单。独立示例移至 `practice.html`，练习场 APK 和网页导出只包含该示例。
- 保留构建 15 的手牌连续操作和移动目标瞄准修正。普通攻击击杀随从后，即使没有排入下一次攻击，相邻随从也能在碎片消散前开始补位。
- 有目标的战吼可在随从落地回弹时发射。入场、光束飞行和法术动画各自的时长保持不变。

## 1.8 · 构建 14

- 统一项目名称、启动页和应用图标。兼容原设备上的竞技场与酒馆存档。
- 史诗和传说战吼在落点显示不同轮廓，排除被动加成和未满足的前置条件。保留原来的出牌节奏。
- 触屏法术减少全屏晃动，单体冲击沿来向展开，范围法术减少重复绘制。返回首页会清理选牌动画。
- 增加离线 Android 容器、独立签名配置、原创灯塔练习场和可离线启动的网页导出。资源与设备构建保留在本地。

## English

[Home](README.en.md) · [简体中文](CHANGELOG.md)

### 1.8 · iOS build 16

- Kept OpenStone as the project and app name. Restored the previous icon and mode names. The main menu offers 竞技模式 → 地下竞技场 (Arena → Underground Arena) and 酒馆战棋 (Battlegrounds).
- The root `index.html` opens the main menu after a local build. The standalone example moved to `practice.html`. The practice APK and web export contain only that example.
- Retained build 15 fixes for consecutive hand interactions and moving targets. After an ordinary lethal attack, neighboring minions can move into place while fragments disperse, even without a second attack queued.
- Targeted battlecries can launch during the landing rebound. Arrival, beam flight and spell animation durations are unchanged.

### 1.8 · Build 14

- Unified the project name, launcher and icons. Preserved compatibility with existing arena and tavern saves.
- Added distinct epic and legendary battlecry accents. Passive bonuses and unmet prerequisites stay quiet. Play timing is unchanged.
- Reduced screen shake on touch devices, aligned impacts with incoming spells and reduced redundant area rendering. Draft effects stop on return to the lobby.
- Added an offline Android host, separate signing settings, original Beacon Practice and an offline web export. Private resources and device builds stay local.
