<p align="center"><img src="design/icon-192.png" width="84" alt="OpenStone"></p>

# OpenStone · 《炉石传说》单机版

**简体中文** · [English](README.en.md)　｜　[安装指南](docs/install.md) · [开发指南](docs/development.md) · [更新记录](CHANGELOG.md)

OpenStone 是个人独立开发的**非官方《炉石传说》（Hearthstone）单机版**。在地下竞技场里选出 30 张牌，和本地电脑对手打一轮竞技场，或在酒馆战棋里招募随从、调整阵容。游戏离线运行，进度保存在本机。

**第一次下载？** [下载项目 ZIP](https://github.com/gage-jia/OpenStone/archive/refs/heads/main.zip) 并解压，双击 `practice.html` 即可试玩独立示例。**下图是有配套资源的竞技场**。GitHub 下载包不含完整卡表、卡图、字体及效果数据，练习场使用另一套规则。

![OpenStone 1.8 地下竞技场对局，展开手牌并查看双方场面](docs/screenshots/arena.jpg)

## 先玩一局

| 你手上有的文件 | 直接打开 | 能玩到什么 |
| --- | --- | --- |
| 刚解压的 GitHub 项目 | [practice.html](practice.html) | 独立示例「灯塔练习场」，中英文可切换 |
| 已构建好的完整本机目录 | `OpenStone.html` 或 `App/index.html` | 竞技模式和酒馆战棋 |
| 项目源码和配套本机资源 | 按[本机构建步骤](docs/install.md#local)生成入口 | 用最新代码运行两个完整模式 |

### 只有 GitHub 下载包

1. 登录有仓库访问权限的 GitHub 账号，点上面的下载链接，或选 **Code → Download ZIP**。先解压，进入包含 `README.md` 的目录。
2. 双击 `practice.html`，用浏览器打开。也可以双击 `index.html`，点 **直接试玩灯塔练习场**。无需装开发工具或运行服务器。
3. 新开局点左下角的 **曙光号**，再点最左边的 **I** 航道。对面是空位，战吼打 3 点，交火再打 4 点，橙色灯塔的光能从 16 降到 9。

每轮出一张牌，双方自动交火。守住青色灯塔，把橙色灯塔的光能降到 0 就赢了。右上角 **?** 查看规则，**EN** 切换语言。

<details>
<summary>查看独立示例的开局画面</summary>

![灯塔练习场第一回合，左侧航道为空](docs/screenshots/practice.jpg)

</details>

### 已有完整本机目录

双击 `OpenStone.html` 进入主菜单。若只有配套的源文件，先看[资源要求和构建方法](docs/install.md#local)。完整模式使用中文界面。

| 地下竞技场 | 酒馆战棋 |
| --- | --- |
| ![从三张传说牌中选择一个团队](docs/screenshots/draft.jpg) | ![酒馆招募阶段，商店与己方阵容](docs/screenshots/tavern.jpg) |
| 选 **竞技模式 → 开始**，选英雄和传说团队，再选满 30 张牌。对局中拖牌上场，从随从拖向目标发动攻击。达到 12 胜或 3 负，本轮结束。 | 选 **酒馆战棋 → 开始游戏**，确认英雄。把商店随从拖到己方英雄处购买，从手牌拖到场上，排好站位后点 **开始战斗**。 |

「传统对战」与「其他模式」尚未开放。19 版固定了竞技场人机的行动节奏，移除了快速行动开关。酒馆的快速战斗仍可独立选择。

## 更多设备与开发

- **Android**　[下载练习场 APK 或自己构建](docs/install.md#android)。GitHub Actions 产物只包含独立示例。
- **iPhone**　[用 Xcode 安装](docs/install.md#ios)，或将[练习场网页添加到主屏幕](docs/install.md#web)。
- **开发者**　[项目结构与回归测试](docs/development.md) · [参与协作](CONTRIBUTING.md) · [安全反馈](SECURITY.md)

## 版权与项目关系

《炉石传说》原作、卡牌原画、角色、美术、原始文本及相关素材的版权归 **Blizzard Entertainment, Inc.（暴雪娱乐）及相应权利人** 所有。Hearthstone 是暴雪娱乐的商标或注册商标。文档截图来自 OpenStone 本机运行画面，其中展示的原作内容仍归原权利人。

本项目仅用于个人学习与非商业研究，与暴雪娱乐无隶属、赞助或认可关系。独立编写的代码归各自作者，尚未采用开源许可证。详见[版权声明](NOTICE.md)。
