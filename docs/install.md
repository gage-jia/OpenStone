# OpenStone 安装与第一局

[返回首页](../README.md) · **简体中文** · [English](install.en.md)　｜　2.2 · 构建 23

[电脑启动](#pack) · [导入第一副套牌](#first) · [继续游戏](#save) · [本机构建](#local) · [iPhone](#ios) · [Android](#android)

**先看手里有哪些文件。** [GitHub 下载包](https://github.com/gage-jia/OpenStone/archive/refs/heads/main.zip)提供源码、启动页和几张实机截图。项目不公开分发《炉石传说》的卡图、卡库、字体、效果数据、完整游戏资源包或已签名的应用。没有配套文件时，可以预览界面和阅读源码，暂时无法开局。

<a id="pack"></a>
## 在电脑上打开游戏

### 我有配套的 .ospack 文件

1. 将 GitHub ZIP **完整解压**到一个准备长期保留的文件夹。根目录应当能同时看到 `index.html`、`design/` 和 `docs/`。
2. 用电脑浏览器打开根目录的 `index.html`。本版已在 Chrome 离线环境验证。看到「欢迎来到酒馆」后，点 **选择资源包**，选择与构建 23 配套的 `OpenStone-2.2.ospack`。也可以把文件拖进页面。
3. 想下次直接进入游戏，就保留 **保存到本机，下次直接启动** 的勾选。文件约 1.53 GB，缓存另需约 1.53 GB。只体验一次可以取消勾选。
4. 等进度条走完。看到 **传统对战、酒馆战棋、竞技模式、其他模式** 四个入口，就能离线玩了。这个流程无需安装 Python、Node.js 或启动服务器。

资源包内含可执行的游戏页面，请只使用自己有权使用、来源可信的文件。启动页会校验文件大小、清单和各个数据块。文件名相同也可能来自不同构建，改名无法解决版本不匹配。

### 我有完整本机目录

确认 `App/index.html` 和 `App/Cards/` 在同一目录下。双击根目录的 `OpenStone.html`，也可直接打开 `App/index.html`。保留整套目录，单独复制网页会导致卡面和界面缺图。

<a id="first"></a>
## 用一副现成的牌开第一局

第一次进入 **传统对战** 默认显示狂野。玩家套牌栏为空是正常的。可以点 **新套牌** 自己选职业，也可以从下方挑一副，复制框内的两行文本。

**标准 · 直伤法**　前期用低费牌争取场面，后面留意手牌里能直接打到对方英雄的伤害。准备交解牌时，先算一遍下回合还差多少伤害。

```text
### 标准直伤法
AAECAf0EBLKHB7OHB4i+B+H2Bw35mwfopQeLsQfWsgfWvAeSxAesxgeqyQed2QeT2get2gf79Qe/jAgAAA==
```

**狂野 · 海盗战**　起手找低费海盗。手里有船载火炮和多个海盗时，试试先下火炮再铺随从，观察出牌顺序对伤害的影响。

```text
### 狂野海盗战
AAEBAQcGkbwC3a0D69YHstgHp+AHq+AHDPsPgrAC6bADpLYDlaoFtNEF/KgGrcUGpuAHqOAHqeAH++AHAAA=
```

1. 打开 **传统对战 → 我的收藏 → 导入代码**，粘贴上述一组文本，点 **导入**。只粘贴以 `AAE` 开头的整行也可以。
2. 编辑器会按代码识别职业和赛制。确认右下角显示 **30 / 30**，点 **完成**，再点右下角弯箭头。
3. 在对应赛制的套牌栏中点选刚导入的套牌，点 **开始**。进入起手换牌画面后，点选要换掉的牌，再确认留牌。

这两副牌来自本版的电脑套牌库。其他版本的套牌代码如果含有本版尚未收录的牌，或不符合本版组牌规则，导入时会给出提示。要复制自己组好的牌，进入编辑器，点 **套牌名 → 复制套牌**。

**不想先组牌也能玩。** 想自己挑牌，进 **竞技模式 → 开始**，选定英雄时扣 100 金币。想直接选英雄招募随从，进 **酒馆战棋 → 开始游戏**。想先打一场剧情战，进 **其他模式 → 佣兵之书 → 选择 → 洛卡拉 → 开始**。

<a id="save"></a>
## 下次从哪里继续

| 模式 | 回到上次进度 |
| --- | --- |
| 传统对战 | 选回原赛制、原套牌，点 **开始**。要续局请先别改名或换牌。两种赛制共用一个未完成对局位置，开新局会替换它。 |
| 竞技场 | 再进 **竞技模式**，回到上次选牌或对战的位置。继续同一轮不重复收费。 |
| 酒馆战棋 | 局内点 **齿轮 → 保存并返回首页**，再从 **酒馆战棋** 进入。 |
| 冒险模式 | 回到上次选的冒险和英雄或章节。挑战失败可以重试。 |

传统对战、竞技场和冒险对局中的 **认输** 会立即结束本局。想保留对局进度时请勿点认输。

浏览器版、iPhone 版和 Android 版各自保存进度。请尽量沿用同一浏览器、用户配置和文件路径。**资源包不含个人存档**，重新导入不会把另一台设备上的套牌、金币或段位带过来。

- **要清理资源缓存**　在浏览器地址栏把文件名末尾的 `index.html` 改为 `index.html#packs`，回车后刷新，点 **移除资源缓存**。这会保留原文件、套牌和战绩。清空浏览器全部站点数据可能丢失存档。
- **每次打开都要选包**　检查是否开启了无痕浏览、禁用了网站存储或磁盘空间不足。即使保存失败，本次通过校验后仍可游玩。
- **导入后找不到套牌或卡牌**　先点右上角徽章，检查另一个赛制。查看收藏时可以清除费用、职业和系列筛选。
- **资源包校验失败**　重新核对启动器和资源包是否为同一构建，并检查文件是否完整。请勿关闭校验或替换校验值来强行加载。

<a id="local"></a>
## 用自己的本机资源构建

这一步供已有完整源数据、准备本地编译或安装到手机的读者使用。浏览器导入的 `.ospack` 不会生成 Xcode 或 Android 工程所需的源文件。

1. 根据[构建脚本](../scripts/prepare.py)的 `INPUTS` 和 `FRAMES` 核对 `源码/` 下的卡表、套牌、战棋数据、字体、背景和效果文件，以及 `App/Cards/` 下的图片。脚本不会下载缺少的资源。
2. 要运行冒险，还需 `源码/adventure-data.json`、`源码/adventure-cards.json` 和 `App/Cards/Adventure/`。原始数据整理方式见[本地数据说明](development.md#data)。
3. 准备 Python 3.9 或更高版本和 Node.js 24，在项目根目录执行下面的命令。

```sh
python3 scripts/prepare.py personal
```

看到 `OpenStone local edition ready` 后，双击 `OpenStone.html`。先确认卡面、对局和各模式都能打开，再继续安装到手机。

<a id="ios"></a>
## 在 iPhone 或 iPad 上安装

我使用 Mac 和 Xcode 直接编译到真机，**无需安装模拟器**。需要完整本机工程、自己的 Apple 账号和开发签名。首次配置账号或更新签名可能需要联网。

1. 在 Mac 上完成[本机构建](#local)，用 Xcode 打开 `OpenStone.xcodeproj` 并登录自己的 Apple 账号。
2. 复制 `Config/Signing.example.xcconfig` 为 `Config/Signing.local.xcconfig`，按模板填写自己团队的 `DEVELOPMENT_TEAM` 和唯一的 `PRODUCT_BUNDLE_IDENTIFIER`。保留该本机配置，不要上传。
3. 用数据线连接并解锁手机，按系统提示信任这台 Mac，按 [Apple 的开发者模式说明](https://developer.apple.com/documentation/xcode/enabling-developer-mode-on-a-device)完成设置。
4. 在 Xcode 里选中连接的手机运行，或从项目根目录执行下面两条命令。第一条只检查设备，第二条构建、签名并覆盖安装。

```sh
./续签安装.command --check
./续签安装.command
```

签名到期后，保留手机上的应用，用相同账号、团队和应用标识再次安装。安装期间保持手机解锁。如果脚本已提示安装完成，只有自动启动超时，可以从主屏幕打开 OpenStone。

<a id="android"></a>
## 在 Android 上安装

完成[本机构建](#local)后，在 macOS 或 Linux 准备 JDK 17、Android SDK Platform 35 和 Build Tools 35.0.0，配置 `JAVA_HOME` 和 `ANDROID_HOME`。在项目根目录执行以下命令。

```sh
python3 scripts/build-android.py
```

把 `dist/OpenStone.apk` 传到自己的 Android 8.0 或更高版本设备安装。应用标识为 `dev.openstone.game`。更新时保留原有签名和应用标识。签名目录默认在 macOS 的 `~/Library/Application Support/OpenStone/android/` 或 Linux 的 `~/.local/share/OpenStone/android/`，可用 `OPENSTONE_SIGNING_DIR` 指定其他目录。请妥善备份签名文件，不要提交到 Git。

---

仅供个人学习与研究，禁止传播。游戏原作版权归暴雪娱乐所有。详见[权利声明](../NOTICE.md)。
