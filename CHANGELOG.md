# 更新记录

[首页](README.md) · [English](#english)

## 2.1 · 构建 21

- 传统对战开放「我的收藏」。可筛选、搜索、组牌、改名、删除、导入或复制套牌代码。酋长的乐队、奇利亚斯模块和奇闻附带牌分别保存。
- 玩家使用自建套牌。标准与狂野各保留 33 套人机牌组，加入按牌组选择起手和优先打任务的策略。点选套牌后，从英雄面板开始匹配。
- 扩展法术、橙卡、紫卡和战吼随从特效。非伤害法术以作用位置为主，缩小术士英雄技能动画。更新部分衍生选项和英雄技能图标，长按任务可查看进度。
- 修复神秘访客对后续复制牌的减费与展开手牌时的拖动误选。更新主界面、战绩和选项，减少空闲动画。对局菜单保留「认输」和「选项」。
- 卡库覆盖与规则覆盖分开。复杂连锁仍在补充，收藏中的「部分效果」表示只实现部分条款，「仅基础效果」表示特殊文本尚未实现。

## 2.0 · 构建 20

- 传统对战新增标准和狂野，各 33 套预组。右上角徽章切换模式，套牌区支持纵向滑动，点卡名可查看卡面与衍生牌。
- 狂野每套酋长的三张乐队备选与奇利亚斯模块分开显示和结算。电脑从同模式中另选套牌，使用本地模型决策。
- 更新设置和对局菜单。认输、保存并退出均立即执行，传统对战可从选牌页续局。
- 源码包首页展示标准、狂野和酒馆战棋实机截图。自动检查覆盖源码、文档配图和打包逻辑，游戏构建留在本机。

## 1.8 · iOS 构建 17–19

- **19**　竞技场人机改为固定的中间速度，取消快速行动开关和对手回合加速按钮。保留攻击瞄准提示和酒馆独立速度选项。调轻文字描边和状态高光，改善回合按钮、设置和暂停面板的可读性。部分随从的增益数字与浮字同时更新。
- **18**　手牌在施法时提前补位，长按读牌转拖动、取消时切换手牌展开状态均从当前画面继续移动。提前准备已确定抽到的己方卡面，修正法力特效落点和回合按钮翻转。
- **17**　调整伤害法术、群伤与多段命中的时序。发现选中的牌从原位飞入手牌，抽牌与战场补位可以重叠。
- 补充中英文试玩步骤、模式截图和《炉石传说》版权归属说明。本机运行需要另备资源。

## 1.8 · iOS 构建 16

- 项目和 App 使用 OpenStone 名称，恢复原图标和原有模式名称。主菜单开放「竞技模式 → 地下竞技场」与「酒馆战棋」。
- 根目录 `index.html` 在本机构建后进入主菜单。
- 保留构建 15 的手牌连续操作和移动目标瞄准修正。普通攻击击杀随从后，即使没有排入下一次攻击，相邻随从也能在碎片消散前开始补位。
- 有目标的战吼可在随从落地回弹时发射。入场、光束飞行和法术动画各自的时长保持不变。

## 1.8 · 构建 14

- 统一项目名称、启动页和应用图标。兼容原设备上的竞技场与酒馆存档。
- 史诗和传说战吼在落点显示不同轮廓，排除被动加成和未满足的前置条件。保留原来的出牌节奏。
- 触屏法术减少全屏晃动，单体冲击沿来向展开，范围法术减少重复绘制。返回首页会清理选牌动画。
- 增加离线 Android 容器和独立签名配置。资源与设备构建保留在本地。

## English

[Home](README.en.md) · [简体中文](CHANGELOG.md)

### 2.1 · Build 21

- Build, filter, search, rename, remove and share decks in My Collection. E.T.C., Zilliax and Fabled companions have separate deck-building rules.
- Match your own deck against one of 33 opponents per format, with deck-specific mulligans, quest openings and play priorities.
- Added spell, Legendary, Epic and Battlecry effects. Adjusted non-damage spells and Life Tap. Added quest progress on hold and updated choice art and Hero Powers.
- Fixed Mysterious Visitor discounts for later copies and improved drag selection. Updated the lobby, records and menus and reduced idle animation.
- Complex interactions remain incomplete. 部分效果 marks partially implemented text and 仅基础效果 marks cards with base behavior only.

### 2.0 · Build 20

- Added Standard and Wild with 33 decks each. Switch formats with the top-right badge, scroll the shelf and inspect related cards.
- Each E.T.C. band has three members. The game lists and resolves Zilliax modules separately. Local AI chooses another deck in the same format.
- Updated settings and match menus. Concede or save and exit with one tap. Resume from the deck picker.
- Added screenshots for Standard, Wild and Battlegrounds. CI checks source files, documentation images and packaging logic. Game builds stay local.

### 1.8 · iOS builds 17–19

- **19** — Arena opponents use a fixed intermediate pace. Removed both Arena speed controls and retained attack cues and the independent Battlegrounds option. Softened type outlines and highlights, updated turn labels and menus, and synchronized stat changes with buff feedback in supported cases.
- **18** — Hands close gaps during a cast. Dragging from inspection and returning cards to a moving hand preserve their current positions. The game prepares confirmed draws early and adjusts resource targets and the turn indicator.
- **17** — Updated direct, area and repeated hits. Discover carries the selected card into the hand. Draws can overlap board movement.
- Added bilingual first-game instructions, mode screenshots and Hearthstone attribution. Local builds require separate inputs.

### 1.8 · iOS build 16

- Kept OpenStone as the project and app name. Restored the previous icon and mode names. The main menu offers 竞技模式 → 地下竞技场 (Arena → Underground Arena) and 酒馆战棋 (Battlegrounds).
- The root `index.html` opens the main menu after a local build.
- Retained build 15 fixes for consecutive hand interactions and moving targets. After an ordinary lethal attack, neighboring minions can move into place while fragments disperse, even without a second attack queued.
- Targeted battlecries can launch during the landing rebound. Arrival, beam flight and spell animation durations are unchanged.

### 1.8 · Build 14

- Unified the project name, launcher and icons. Preserved compatibility with existing arena and tavern saves.
- Added distinct epic and legendary battlecry accents. Passive bonuses and unmet prerequisites stay quiet. Play timing is unchanged.
- Reduced screen shake on touch devices, aligned impacts with incoming spells and reduced redundant area rendering. Draft effects stop on return to the lobby.
- Added an offline Android host and separate signing settings. Private resources and device builds stay local.
