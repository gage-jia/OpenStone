# 安装与离线使用

[首页](../README.md) · **简体中文** · [English](install.en.md) · [开发指南](development.md)

## 选择入口

| 手头的文件 | 打开方式 |
| --- | --- |
| GitHub 下载包和 `.ospack` 文件 | 在电脑上[一键加载资源包](#pack)。 |
| 已构建的本机目录 | 双击 `OpenStone.html` 或直接打开 `App/index.html`。保留完整的 `App/Cards/` 目录。 |
| 仅有 [GitHub 源码包](https://github.com/gage-jia/OpenStone/archive/refs/heads/main.zip) | 解压后用浏览器打开根目录 `index.html`，切换查看标准、狂野、酒馆战棋和竞技场的实机截图。 |
| 源码和匹配的本机资源 | 按[本机版步骤](#local)构建，完成后即可离线运行。 |

<a id="pack"></a>
## 一键加载资源包

把 GitHub 下载的 ZIP 完整解压，用电脑浏览器打开根目录的 `index.html`。选择 `OpenStone-2.2.ospack`，也可以把它拖到启动页。校验完成就会进入游戏。全程在本机运行，无需搭建服务器，也不用安装 Python 或 Node.js。

- **版本与来源**　资源包内含可执行的游戏页面和图片，请使用可信来源的启动器和配套包。GitHub 压缩包不含资源包。校验失败时，请检查版本和文件是否下载完整。
- **下次直接玩**　保存缓存需要额外约 1.53 GB 空间。浏览器空间不足或不允许缓存时，下次重新选择即可。请保留原文件，并使用相同的浏览器、用户配置和文件路径读取存档。
- **管理缓存**　在地址栏的 `index.html` 后加上 `#packs` 并刷新。移除资源缓存会保留原文件、套牌和战绩。清除浏览器的全部站点数据可能丢失存档。
- **手机安装**　这里的启动页供电脑浏览器使用。原生应用请看 [iPhone 与 iPad](#ios) 或 [Android](#android)。

<a id="local"></a>
## 构建本机版

1. 在项目目录准备好你有权使用的配套文件。对照 [构建脚本](../scripts/prepare.py) 检查 `源码/` 下的卡表、`constructed.json`、图鉴、字体、背景和效果数据。资源不会自动下载。
2. 保留 `App/Cards/` 下的完整卡面、头像、技能图标、`bg/`、`Effects/` 和界面文件。传统对战需要 `Standard.png`、`Wild.png`、`DeckFrame.png`、`Options.png` 和 `GameMenu.png`、`HomeGold.png`、`Ladder/Standard.jpg` 和 `Ladder/Wild.png`。冒险另需 `App/Cards/Adventure/`、`源码/adventure-data.json`、`源码/adventure-cards.json` 与匹配的本机索引。若需要重新生成套牌数据，参阅[本地数据说明](development.md#data)。
3. 准备 Python 3.9 或更高版本及 Node.js 24，在包含 `scripts` 的目录运行以下命令。

```sh
python3 scripts/prepare.py personal
```

出现 `OpenStone local edition ready` 后，双击 `OpenStone.html`。保留一份完整资源备份，Git 只能恢复源码和文档。

## 开始游戏

- **传统对战**　默认狂野，点右上角徽章切换标准。进入「我的收藏」，点「新套牌」选职业，或点「导入代码」粘贴完整套牌文本。按费用、职业或系列筛选，左右滑动翻页。点右上方的套牌名管理套牌。完成后返回对战页，点套牌和「开始」。未组满的套牌会重新打开编辑器。

- **酒馆战棋**　选择「开始游戏」并确认英雄。将商店随从拖到己方英雄处购买，从手牌拖到战场，再排好站位。点「开始战斗」进入自动战斗。
- **竞技场**　选择「竞技模式 → 开始」，支付 100 金币选定英雄和传说团队，再从每组三张牌中选一张。组满 30 张牌后点「开始对战」。取得 12 胜或累计 3 负时本轮结束，平局不计胜负。

对局中点齿轮可选「认输」或「选项」。认输立即生效。游戏自动保存，在传统对战选择原套牌并点「开始」，在冒险选择原路线，或返回竞技模式可恢复进度。桌面版请使用同一浏览器和文件路径，清除站点数据可能丢失套牌和进度。

<a id="android"></a>
## Android

先完成本机版构建。在 macOS 或 Linux 准备 JDK 17、Android SDK Platform 35 和 Build Tools 35.0.0，配置 `JAVA_HOME` 与 `ANDROID_HOME`，再运行以下命令。

```sh
python3 scripts/build-android.py
```

默认输出 `dist/OpenStone.apk`，应用标识为 `dev.openstone.game`，最低 Android 8.0。把构建好的 APK 传到自己的设备安装。升级时保留相同签名和应用标识。

签名目录可通过 `OPENSTONE_SIGNING_DIR` 指定。默认在 macOS 的 `~/Library/Application Support/OpenStone/android/` 或 Linux 的 `~/.local/share/OpenStone/android/`。妥善保管签名与密码，勿提交至 Git。

<a id="ios"></a>
## iPhone 与 iPad

在 Mac 上构建本机版，打开 `OpenStone.xcodeproj`，选择模拟器或连接的设备运行。真机需要先在 Xcode 配置自己的账号，将 `Config/Signing.example.xcconfig` 复制为 `Config/Signing.local.xcconfig`，填写 Team ID 与唯一应用标识。使用原有安装的账号与标识可保留更新路径。

连接并解锁设备后可以运行 `./续签安装.command --check` 检查连接，再用 Xcode 或双击脚本安装。

## 常见问题

- **停留在启动页**　完整解压 ZIP 并选择配套资源包。已经构建本机版可以直接打开 `App/index.html`。
- **提示缺少输入或图片空白**　逐项检查报错中的名称、扩展名、大小写和相对路径。旧版文件夹需要补齐 2.1 的收藏、套牌数据和界面文件。
- **找不到进度**　先检查是否更换了浏览器、文件夹位置或设备。浏览器与独立 App 分别存储进度。
