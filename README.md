<p align="center"><img src="design/icon-192.png" width="96" alt="OpenStone"></p>

# OpenStone

**简体中文** · [English](README.en.md)

离线单人卡牌项目。仓库附带一款能直接玩的原创小游戏「灯塔练习场」，也包含竞技场和酒馆的规则代码、对手决策、触控与动画模块，以及 iOS 和 Android 客户端。

**下载并解压后，双击根目录的 [index.html](index.html) 即可开始。** 不用注册、联网或安装开发工具。请从下载的文件打开，GitHub 文件预览只显示源码。

**直接下载练习版**　有仓库访问权限的用户可从 [GitHub Actions](https://github.com/gage-jia/OpenStone/actions/workflows/check.yml) 打开最近成功的主分支运行，在 Artifacts 区下载 `OpenStone-practice`。解压后包含 Android 测试 APK 和可离线使用的网页。测试包使用临时签名，不适合跨构建覆盖升级。

## 第一局

你守护青色灯塔。看清哪条航道的敌人要进攻，从手里挑一张牌，点选后点航道，或直接拖进去。两边同时交火。对面空着时，就能打到灯塔。第 10 回合起，双方灯塔都会持续损失光能。

| 想做什么 | 入口 |
| --- | --- |
| 电脑离线玩 | 用现代浏览器打开根目录的 `index.html`，游戏内可切换中英文 |
| Android 安装 | 构建练习版 APK，传到手机后打开安装。见 [Android 步骤](docs/install.md#android) |
| iPhone 免签体验 | 将练习场部署到自己控制的 HTTPS 站点，通过 Safari 添加到主屏幕。见 [网页应用](docs/install.md#web) |
| iPhone 独立 App | 在 Mac 上用 Xcode 和自己的 Apple 账号签名。见 [iOS 步骤](docs/install.md#ios) |
| 研究原项目 | 见 [源码结构、资源边界与测试](docs/development.md) |

## 两个入口有什么区别

| | 灯塔练习场 | 个人研究版 |
| --- | --- | --- |
| 本地入口 | `index.html` | 在资源齐全的目录生成 `OpenStone.html` |
| 内容 | 原创航道对战、战吼、法术、电脑对手 | 竞技场选牌与对战、酒馆招募与自动战斗 |
| 素材 | 单页内置原创矢量图 | 另需本机资源、卡表和效果数据 |
| 全新检出 | 直接运行 | 无法仅凭此仓库构建完整内容 |

两者使用不同的玩法和存档。仓库保留了个人研究版的实现代码和测试，未附带其第三方内容库、生成页面或安装包。不要用部署工具直接发布工作目录。

## 开发

从干净的 Git 检出目录运行。下面的检查只需要 Python 3.9 及以上版本和 Git。

```sh
python3 scripts/check.py
python3 -m unittest discover -s tests -p 'test_*.py'
python3 scripts/prepare.py site
```

[安装与离线使用](docs/install.md) · [开发与测试](docs/development.md) · [更新记录](CHANGELOG.md) · [参与协作](CONTRIBUTING.md) · [安全反馈](SECURITY.md)

## 权利声明

OpenStone 是个人非商业学习和研究项目，与 Blizzard Entertainment 没有隶属、赞助或认可关系。个人研究版所涉及的暴雪美术、卡牌内容、角色、商标等权利属于 **Blizzard Entertainment, Inc. 或相应权利人**。本项目不拥有这些素材，也无权授予他人使用许可。

项目仍在私有研究阶段，尚未选择开源许可证。原创代码的权利由相应作者保留。学习用途、免费和署名本身不能取得复制或传播许可。详见 [权利归属与发布前检查](NOTICE.md)。
