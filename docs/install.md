# OpenStone 安装与使用

[返回首页](../README.md) · **简体中文** · [English](install.en.md)　｜　2.2 · 构建 23

[桌面端启动](#pack) · [套牌导入与对战](#first) · [存档管理](#save) · [本机构建](#local) · [iPhone](#ios) · [Android](#android)

[GitHub 下载包](https://github.com/gage-jia/OpenStone/archive/refs/heads/main.zip)包含源码、启动页和实机截图。项目不公开分发《炉石传说》的卡图、卡库、字体、效果数据、完整游戏资源包或已签名的应用。**未配置配套资源时，仅可预览界面和查阅源码。**

<a id="pack"></a>
## 桌面端启动

### 通过浏览器加载资源包

1. 完整解压 GitHub ZIP，确认根目录包含 `index.html`、`design/` 和 `docs/`。建议保留固定的解压路径，以便后续读取本地存档。
2. 在浏览器中打开根目录的 `index.html`。进入「欢迎来到酒馆」页面后，点击 **选择资源包**，选择与构建 23 配套的 `OpenStone-2.2.ospack`，也可将文件直接拖入页面。
3. 资源包大小约为 1.53 GB。勾选 **保存到本机，下次直接启动** 后，浏览器缓存还需要约 1.53 GB 空间。单次运行可取消勾选。
4. 校验完成后自动进入主界面，显示 **传统对战、酒馆战棋、竞技模式、其他模式** 四个入口。此方式已在 Chrome 离线环境下验证，无需安装 Python、Node.js 或启动本地服务器。

资源包包含可执行页面，请仅加载来源可信且有权使用的文件。启动页会校验文件大小、清单和各个数据块。不同构建的资源包可能同名，修改文件名无法解决版本不匹配的问题。

### 通过完整本机目录启动

确认 `App/index.html` 和 `App/Cards/` 均存在。双击根目录的 `OpenStone.html`，或直接打开 `App/index.html`。运行时须保留原目录结构，单独复制页面会导致卡面和界面素材缺失。

<a id="first"></a>
## 套牌导入与对战

首次进入 **传统对战** 时，默认赛制为狂野，套牌栏为空。可通过 **新套牌** 选择职业并自行构筑，也可复制以下任一示例导入套牌。两套示例均来自构建 23 的 AI 套牌库。

**标准 · 直伤法**　以低费卡牌控制前期场面，主要通过直接伤害法术完成斩杀。

```text
### 标准直伤法
AAECAf0EBLKHB7OHB4i+B+H2Bw35mwfopQeLsQfWsgfWvAeSxAesxgeqyQed2QeT2get2gf79Qe/jAgAAA==
```

**狂野 · 海盗战**　以低费海盗为核心，利用船载火炮与后续海盗召唤的联动造成额外伤害。

```text
### 狂野海盗战
AAEBAQcGkbwC3a0D69YHstgHp+AHq+AHDPsPgrAC6bADpLYDlaoFtNEF/KgGrcUGpuAHqOAHqeAH++AHAAA=
```

1. 进入 **传统对战 → 我的收藏 → 导入代码**，粘贴示例中的两行文本或以 `AAE` 开头的完整代码行，点击 **导入**。
2. 编辑器自动识别职业和赛制。确认右下角显示 **30 / 30**，点击 **完成**，再点击右下角返回按钮。
3. 在对应赛制的套牌栏中选中已导入的套牌，点击 **开始**。进入起手换牌界面后，选择需要替换的卡牌并确认。

若套牌包含本版尚未收录的卡牌或不符合构筑规则，编辑器将在导入时提示。导出套牌代码时，在编辑器中点击 **套牌名 → 复制套牌**。

### 无需预先构筑套牌的模式

| 模式 | 操作路径 |
| --- | --- |
| 竞技场 | **竞技模式 → 开始**，选定英雄后扣除 100 金币，进入选牌阶段。 |
| 酒馆战棋 | **酒馆战棋 → 开始游戏**，选择英雄后进入招募阶段。 |
| 冒险模式示例 | **其他模式 → 佣兵之书 → 选择 → 洛卡拉 → 开始**。 |

<a id="save"></a>
## 存档与进度恢复

| 模式 | 恢复方式 |
| --- | --- |
| 传统对战 | 选择原赛制和原套牌，点击 **开始**。恢复前请保留套牌名称和卡牌构成。两种赛制共用一个未完成对局存档，开始新对局将覆盖该存档。 |
| 竞技场 | 重新进入 **竞技模式**，恢复上次选牌或对战进度。继续同一轮不重复收费。 |
| 酒馆战棋 | 对局中点击 **齿轮 → 保存并返回首页**，再从 **酒馆战棋** 进入。 |
| 冒险模式 | 重新选择上次的冒险和英雄或章节。挑战失败后可重试。 |

传统对战、竞技场和冒险对局中的 **认输** 操作会立即结束当前对局，无法继续该局。

浏览器版、iPhone 版和 Android 版各自保存进度。浏览器版建议使用相同的浏览器、用户配置和文件路径。**资源包不含个人存档**，重新导入资源包不会迁移套牌、金币或段位。

### 常见问题

- **清理资源缓存**　在浏览器地址栏将文件名末尾的 `index.html` 改为 `index.html#packs`，按回车后刷新页面，点击 **移除资源缓存**。此操作保留原文件、套牌和战绩。清空浏览器全部站点数据可能导致存档丢失。
- **每次启动均提示选择资源包**　检查浏览器是否使用无痕模式、是否允许网站存储，以及可用磁盘空间是否充足。缓存写入失败不影响本次校验通过后的运行。
- **未显示已导入的套牌或卡牌**　点击右上角徽章检查另一赛制，并清除收藏页的费用、职业和系列筛选条件。
- **资源包校验失败**　核对启动页与资源包的构建版本，检查文件是否完整。请勿关闭校验或替换校验值。

<a id="local"></a>
## 本地构建

本地编译和移动端安装需要完整源数据。浏览器导入的 `.ospack` 不会生成 Xcode 或 Android 工程所需的源文件。

1. 根据[构建脚本](../scripts/prepare.py)的 `INPUTS` 和 `FRAMES` 核对 `源码/` 下的卡表、套牌、战棋数据、字体、背景和效果文件，以及 `App/Cards/` 下的图片。脚本不会下载缺少的资源。
2. 运行冒险模式还需要 `源码/adventure-data.json`、`源码/adventure-cards.json` 和 `App/Cards/Adventure/`。原始数据整理方式见[本地数据说明](development.md#data)。
3. 准备 Python 3.9 或更高版本和 Node.js 24，在项目根目录执行下面的命令。

```sh
python3 scripts/prepare.py personal
```

脚本输出 `OpenStone local edition ready` 后，双击 `OpenStone.html`。移动端安装前，请确认卡面正常显示且各模式均可进入对局。

<a id="ios"></a>
## 在 iPhone 或 iPad 上安装

iOS 版通过 Mac 和 Xcode 编译并安装至真机，**无需安装模拟器**。安装前需准备完整本机工程、个人 Apple 账号和开发签名。首次配置账号或更新签名可能需要联网。

1. 在 Mac 上完成[本机构建](#local)，用 Xcode 打开 `OpenStone.xcodeproj` 并登录自己的 Apple 账号。
2. 复制 `Config/Signing.example.xcconfig` 为 `Config/Signing.local.xcconfig`，按模板填写自己团队的 `DEVELOPMENT_TEAM` 和唯一的 `PRODUCT_BUNDLE_IDENTIFIER`。保留该本机配置，不要上传。
3. 用数据线连接并解锁手机，按系统提示信任这台 Mac，按 [Apple 的开发者模式说明](https://developer.apple.com/documentation/xcode/enabling-developer-mode-on-a-device)完成设置。
4. 在 Xcode 中选择已连接的设备并运行，或从项目根目录执行下面两条命令。第一条只检查设备，第二条构建、签名并覆盖安装。

```sh
./续签安装.command --check
./续签安装.command
```

签名到期后，保留手机上的应用，用相同账号、团队和应用标识再次安装。安装期间保持设备解锁。若脚本提示安装成功但自动启动超时，可从主屏幕手动打开 OpenStone。

<a id="android"></a>
## 在 Android 上安装

完成[本机构建](#local)后，在 macOS 或 Linux 准备 JDK 17、Android SDK Platform 35 和 Build Tools 35.0.0，配置 `JAVA_HOME` 和 `ANDROID_HOME`。在项目根目录执行以下命令。

```sh
python3 scripts/build-android.py
```

将 `dist/OpenStone.apk` 传输至 Android 8.0 或更高版本的个人设备并安装。应用标识为 `dev.openstone.game`。更新时保留原有签名和应用标识。签名目录默认在 macOS 的 `~/Library/Application Support/OpenStone/android/` 或 Linux 的 `~/.local/share/OpenStone/android/`，可用 `OPENSTONE_SIGNING_DIR` 指定其他目录。请妥善备份签名文件，不要提交到 Git。

---

仅供个人学习与研究，禁止传播。游戏原作版权归暴雪娱乐所有。详见[权利声明](../NOTICE.md)。
