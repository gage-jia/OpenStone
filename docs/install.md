# 安装与离线使用

[首页](../README.md) · **简体中文** · [English](install.en.md)

## 第一次打开

从 [GitHub 下载 ZIP](https://github.com/gage-jia/OpenStone/archive/refs/heads/main.zip)，解压后找到与 `README.md` 同级的文件。电脑试玩独立示例无需运行命令。

1. 双击 `practice.html`。如果系统用编辑器打开，右键选「打开方式」，再选 Safari、Chrome、Edge 或 Firefox。GitHub 文件预览只会显示源码。
2. 点一张手牌，再点 I、II 或 III 航道，也可以直接拖过去。交火后自动补牌，下一回合再选一张。没有对手的航道可以直接打灯塔。
3. 右上角 **?** 查看说明。从第 10 回合起，双方灯塔每轮末各损失 2 点光能。游戏结束后点「再来一局」。

根目录的 `index.html` 也提供试玩按钮。没有配套资源时，点「竞技模式」或「酒馆战棋」会切换模式说明。灯塔练习场有独立的规则和存档，无法加载竞技场进度。

<a id="local"></a>
## 在电脑上玩完整单机版

**已有构建好的文件夹**，直接双击 `OpenStone.html`。如果没有这个快捷入口，打开 `App/index.html`。保持 `App/Cards/` 与页面的相对位置不变。

**只有源码和配套资源**，按下面三步构建。需要 GitHub 项目以外、与该版本匹配且你有权使用的本地文件。单独安装官方客户端不会生成这些文件。

1. 在项目根目录确认存在 `App/Cards/` 下的 `bg/`、`Effects/`、卡图等完整内容，以及 `源码/` 下的 18 个本机输入。可逐项对照[构建脚本里的 INPUTS](../scripts/prepare.py)和[开发指南](development.md)。不要用空文件填补缺项。
2. 准备 Python 3.9 或以上版本和 Node.js 24。在包含 `scripts` 的目录打开终端，执行以下命令。Windows 上可将 `python3` 换成 `py -3`。

   ```sh
   python3 scripts/prepare.py personal
   ```

3. 出现 `OpenStone local edition ready` 后，双击 `OpenStone.html`。日后可直接从同一入口离线启动。

![OpenStone 单机版主菜单，酒馆战棋和竞技模式入口](screenshots/home.jpg)

### 地下竞技场

1. 点「竞技模式」，再点右下角「开始」。选定英雄并确认。
2. 选择一组传说团队，再从每轮提供的三张牌中选一张，直到套牌有 30 张。进入对局，选择需要换掉的起手牌后确认。
3. 点手牌展开，长按看牌。把随从拖到场上，把指向性法术拖到目标身上。攻击时，从能行动的随从拖到敌方目标后松开。准备好后点「结束回合」。
4. 想稍后继续，可点右上角齿轮，选择「保存并离开」。竞技场对手在本机决策，当前使用固定节奏。

### 酒馆战棋

1. 点「酒馆战棋 → 开始游戏」，选择英雄并确认。如果出现额外选择，先完成选择。
2. 把商店随从向下拖到己方英雄处购买，再展开手牌，把随从拖到战场。调整顺序后点「开始战斗」。
3. 战斗自动进行，之后返回招募阶段。酒馆设置里的「快速战斗」只影响这个模式。

## 常见问题

| 现象 | 处理方法 |
| --- | --- |
| 看到灯塔，没有竞技场 | 当前打开的是独立示例。已经有完整构建时，改开 `OpenStone.html`。 |
| 提示 `Personal inputs missing` | 对照命令列出的文件补齐已有资源。脚本不会自动下载。没有配套资源时可直接玩 `practice.html`。 |
| 经本地 HTTP 服务打开根目录仍是模式介绍 | 自动跳转只在本地文件入口生效。已生成完整页面时直接打开 `App/index.html`，不要对外共享项目根目录。 |
| 打开主菜单后提示找不到图片 | 确认已完整解压并保留 `App/Cards/` 的子目录和文件名大小写。 |

<a id="android"></a>
## Android

### 下载灯塔练习场

1. 登录 GitHub，打开[自动构建记录](https://github.com/gage-jia/OpenStone/actions/workflows/check.yml)，选择主分支 `main` 最近一次成功的运行。
2. 在 **Artifacts** 下下载 `OpenStone-practice`，解压后找到 `OpenStone-practice.apk`。若产物已过期，可自行构建或在电脑上直接玩 `practice.html`。
3. 把 APK 传到手机并点按安装。首次打开会直接进入灯塔练习场。

### 安装与本地构建

已有自己构建且来源可信的 APK 时，传到 Android 8.0 或更新的手机，在文件管理器里打开。若系统提示，可只对该来源临时允许安装，完成后关闭权限。系统策略可能限制侧载。参阅 [Android 安装说明](https://support.google.com/android/answer/9457058?hl=zh-Hans)。

可从 [自动构建](https://github.com/gage-jia/OpenStone/actions/workflows/check.yml) 的主分支运行下载练习版，产物默认保留 14 天。仓库维护者可以手动重新运行。每次运行使用新的临时签名，跨构建更新可能失败。不要为覆盖安装而贸然删除有进度的应用。长期使用请在本地构建并保留同一签名。

在 macOS 或 Linux 上自行构建练习版，准备 JDK 17、Android SDK Platform 35 和 Build Tools 35.0.0。将 `JAVA_HOME`、`ANDROID_HOME` 指向本机的 JDK 和 SDK。

```sh
sdkmanager "platforms;android-35" "build-tools;35.0.0"
python3 scripts/build-android.py --practice
```

产物为 `dist/OpenStone-practice.apk`。应用标识为 `dev.openstone.game.practice`。在已准备好个人研究版页面和本机资源的目录中，省略 `--practice` 只构建个人版 `dist/OpenStone.apk`，其标识为 `dev.openstone.game`。这两个应用可以共存。系统 WebView 请保持更新。

第一次构建会在项目之外生成本地签名。macOS 默认目录是 `~/Library/Application Support/OpenStone/android/`，Linux 是 `~/.local/share/OpenStone/android/`。需要自定义时设置 `OPENSTONE_SIGNING_DIR`。妥善加密备份整个目录并限制访问，密钥和密码同时丢失将影响后续升级。不要把它们提交到 Git。详见 [Android 应用签名](https://developer.android.com/studio/publish/app-signing)。

<a id="ios"></a>
## iOS 独立 App

需要 iOS 16 或更新版本、装有兼容 Xcode 的 Mac 和自己的 Apple 账号。

1. 完整版在资源齐全的本机目录运行 `python3 scripts/prepare.py personal`。只体验灯塔练习场时，在另一个干净的检出目录运行 `python3 scripts/prepare.py practice`，该命令会拒绝混入个人资源。
2. 打开 `OpenStone.xcodeproj`。仅使用模拟器时选择设备后运行即可。
3. 真机先在 Xcode 添加账号。复制 `Config/Signing.example.xcconfig` 为 `Config/Signing.local.xcconfig`，填写 Team ID 和唯一的应用标识。练习版和个人版应使用不同标识。
4. 连接并解锁设备，按系统要求建立信任、开启开发者模式，在 Xcode 选择设备后运行。也可用 `./续签安装.command --check` 检查连接，再双击脚本构建和安装。

安装包与签名、设备、有效期有关。个人团队签名的描述文件通常为 7 天，过期后需重新构建并安装。升级时保留原账号、标识、存档配置和已安装的应用。不要先卸载。详见 [Apple 开发者账号说明](https://developer.apple.com/help/account/basics/about-your-developer-account/)。

<a id="web"></a>
## 网页应用

网页导出仅包含灯塔练习场，无需 Apple 开发签名。执行 `python3 scripts/prepare.py site`，仅将 `dist/practice-web/` 放到你获准使用、能提供 HTTPS 的站点。使用同一目录提供 HTML、清单和脚本。不要发布仓库根目录、个人版或整个 dist 目录。

在 iPhone 的 Safari 打开网址，点分享，选择「添加到主屏幕」。如有「作为网页 App 打开」，请启用。Android 可在支持的浏览器菜单里安装。第一次在主屏幕图标里联网打开，等待缓存完成，再开飞行模式重启验证。清除网站数据或系统回收空间后可能需要重新联网。参阅 [Apple 操作说明](https://support.apple.com/guide/iphone/iphea86e5236/ios) 和 [浏览器安全上下文](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Secure_Contexts)。

## 存档

存档留在设备本地。不同浏览器、文件路径、网址、应用标识或访客模式可能使用不同的存储空间，没有云同步。桌面文件换位置后，旧进度可能仍在原路径对应的浏览器存储里。清理网站数据、重装系统或卸载应用前，请先评估存档损失。
