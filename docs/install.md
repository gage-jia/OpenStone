# 安装与离线使用

[首页](../README.md) · **简体中文** · [English](install.en.md)

完整游戏依赖本机资源。下载仓库即可运行独立示例「灯塔练习场」。以下命令均在项目根目录执行，构建脚本需要 Python 3.9 或更高版本。

## 电脑

- **完整游戏**　准备好[本机资源与构建环境](development.md)，运行 `python3 scripts/prepare.py personal`，双击根目录的 `index.html` 进入主菜单。可选「竞技模式 → 地下竞技场」和「酒馆战棋」。移动目录时保留 `OpenStone.local.js`、`App/index.html` 与整个 `App/Cards/`。全新检出时，根目录的入口只显示本机构建说明。
- **灯塔练习场**　解压后双击 `practice.html`。这个文件也可以单独复制并离线打开。若预览器显示源码，请用 Safari、Chrome、Edge 或 Firefox 打开。

<a id="android"></a>
## Android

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
