<p align="center"><img src="design/icon-192.png" width="96" alt="OpenStone"></p>

# OpenStone

**简体中文** · [English](README.en.md)

OpenStone 是一款离线单人卡牌游戏，支持电脑、iPhone 和 Android。

| 主菜单 | 可玩内容 |
| --- | --- |
| 竞技模式 → 地下竞技场 | 选牌组建套牌，与电脑对战 |
| 酒馆战棋 | 招募随从、调整站位，观看自动战斗 |

「传统对战」和「其他模式」暂未开放。

## 从哪里开始

**本机已有完整资源**时，在项目根目录执行 `python3 scripts/prepare.py personal`，再双击本地的 [index.html](index.html) 进入主菜单。移动项目时请保留生成的页面和资源目录。详见[本机构建与测试](docs/development.md)。

**刚从 GitHub 下载**时，`index.html` 只显示入口和本机构建说明。完整游戏所用的卡图、卡表、效果数据、签名及个人安装包留在本机，不随仓库或网站发布。

## 独立示例 · 灯塔练习场

解压仓库后，用浏览器直接打开 [practice.html](practice.html) 即可离线玩。练习场支持中英文，规则和存档独立。把牌拖进航道，或依次点选牌和航道。双方同时交火。如果同一航道没有敌人，你的随从就会直接攻击对方灯塔。第 10 回合起，双方灯塔每回合损失光能。

有仓库访问权限的用户可在 [GitHub Actions](https://github.com/gage-jia/OpenStone/actions/workflows/check.yml) 的主分支成功运行记录中下载 `OpenStone-practice`。压缩包包含练习场的 Android 测试 APK 和离线网页。每次构建使用临时签名，跨构建覆盖安装可能失败。

| 设备 | 使用方式 |
| --- | --- |
| 电脑 | [本地打开主菜单或练习场](docs/install.md) |
| Android | [安装练习场 APK 或在本机构建完整版](docs/install.md#android) |
| iPhone 独立 App | [用 Xcode 和自己的 Apple 账号签名](docs/install.md#ios) |
| iPhone 免签体验 | [单独部署练习场网页并添加到主屏幕](docs/install.md#web) |

## 开发

从干净的 Git 检出目录运行。下面的检查只需要 Python 3.9 及以上版本和 Git。

```sh
python3 scripts/check.py
python3 -m unittest discover -s tests -p 'test_*.py'
python3 scripts/prepare.py site
```

[安装与离线使用](docs/install.md) · [开发与测试](docs/development.md) · [更新记录](CHANGELOG.md) · [参与协作](CONTRIBUTING.md) · [安全反馈](SECURITY.md)

## 权利声明

OpenStone 是个人非商业学习和研究项目，与 Blizzard Entertainment 没有隶属、赞助或认可关系。完整游戏所涉及的暴雪美术、卡牌内容、角色、商标等权利属于 **Blizzard Entertainment, Inc. 或相应权利人**。沿用的图标及其他第三方素材归相应权利人所有。本项目无权授予他人使用许可。

项目仍在私有研究阶段，尚未选择开源许可证。原创代码的权利由相应作者保留。学习用途、免费和署名本身不能取得复制或传播许可。详见 [权利归属与发布前检查](NOTICE.md)。
