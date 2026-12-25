# 更新记录

[首页](README.md) · [English](#english)

## 1.8 · iOS 构建 17–19

- **19**　竞技场人机改为固定的中间速度，取消快速行动开关和对手回合加速按钮。保留攻击瞄准提示和酒馆独立速度选项。调轻文字描边和状态高光，改善回合按钮、设置和暂停面板的可读性。部分随从的增益数字与浮字同时更新。
- **18**　手牌在施法时提前补位，长按读牌转拖动、取消时切换手牌展开状态均从当前画面继续移动。提前准备已确定抽到的己方卡面，修正法力特效落点和回合按钮翻转。
- **17**　调整伤害法术、群伤与多段命中的时序。发现选中的牌从原位飞入手牌，抽牌与战场补位可以重叠。
- 补充中英文试玩步骤、模式截图和《炉石传说》版权归属说明。GitHub 下载包可直接打开灯塔练习场，完整模式仍需另备本机资源。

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

### 1.8 · iOS builds 17–19

- **19** — Arena opponents use a fixed intermediate pace. Removed both Arena speed controls and retained attack cues and the independent Battlegrounds option. Softened type outlines and highlights, updated turn labels and menus, and synchronized stat changes with buff feedback in supported cases.
- **18** — Hands close gaps during a cast. Dragging from inspection and returning cards to a moving hand preserve their current positions. The game prepares confirmed draws early and adjusts resource targets and the turn indicator.
- **17** — Updated direct, area and repeated hits. Discover carries the selected card into the hand. Draws can overlap board movement.
- Added bilingual first-game instructions, mode screenshots and Hearthstone attribution. Beacon Practice runs from the repository. Full modes still require separate local inputs.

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
