# Installation and offline play

[Home](../README.en.md) · [简体中文](install.md) · **English** · [Development](development.en.md)

## Choose an entry point

| Files available | How to open them |
| --- | --- |
| Complete local build | Open `OpenStone.html` or `App/index.html`. Keep the entire `App/Cards/` tree in place. |
| [GitHub ZIP](https://github.com/gage-jia/OpenStone/archive/refs/heads/main.zip) alone | Extract the ZIP. Open the root `index.html` to browse the Standard, Wild, Battlegrounds and Arena screenshots. |
| Source plus matching local resources | Follow the steps below to build the offline game. |

<a id="local"></a>
## Build locally

1. Use matching resources you have the right to use. Check the input list in [the build script](../scripts/prepare.py) for catalogs, `constructed.json`, the handbook, fonts, backgrounds and effects under `源码/`. The build does not download these files.
2. Keep the full card library, portraits, hero power icons, `bg/`, `Effects/` and interface files under `App/Cards/`. The deck picker and menus require `Standard.png`, `Wild.png`, `DeckFrame.png`, `Options.png` and `GameMenu.png`. See [local data](development.en.md#data) to regenerate deck data.
3. Use Python 3.9 or newer and Node.js 24. In the project root, run the following command.

```sh
python3 scripts/prepare.py personal
```

After `OpenStone local edition ready`, open `OpenStone.html`. Back up the complete resource directory separately. Git only restores source and documentation.

## First game

- **Traditional matches**　Select 传统对战. Wild opens first. Tap the top-right badge to switch between Standard and Wild. Scroll vertically, choose a deck and tap 开始对战. Mark starting cards to replace and confirm. Drag cards into play and drag attackers onto their targets.
- **Battlegrounds**　Choose 酒馆战棋 → 开始游戏 and confirm a hero. Drag a shop recruit to your hero to buy it. Play it from hand, adjust its position and tap 开始战斗 for automatic combat.
- **Arena**　Choose 竞技模式 → 开始, select a hero and a Legendary package, then take one card from each set of three. With 30 cards, tap 开始对战. The run ends at 12 wins or 3 losses. Draws count toward neither total.

In a traditional match, the gear opens a menu. 保存并退出 saves and returns to the main menu. Select 继续对战 in the deck picker to resume. 认输 concedes immediately. Neither action asks for confirmation. Use the same browser and folder to retain progress.

<a id="android"></a>
## Android

Build locally first. On macOS or Linux, install JDK 17, Android SDK Platform 35 and Build Tools 35.0.0. Configure `JAVA_HOME` and `ANDROID_HOME`.

```sh
python3 scripts/build-android.py
```

Transfer `dist/OpenStone.apk` to your device and install it. The package ID is `dev.openstone.game` and the minimum version is Android 8.0. Keep the signing identity and package ID for updates.

Set `OPENSTONE_SIGNING_DIR` to customize the signing directory. The defaults are `~/Library/Application Support/OpenStone/android/` on macOS and `~/.local/share/OpenStone/android/` on Linux. Back up the credentials securely and keep them out of Git.

<a id="ios"></a>
## iPhone and iPad

Build locally on macOS, open `OpenStone.xcodeproj` and select a simulator or connected device. For hardware, set up your account in Xcode and copy `Config/Signing.example.xcconfig` to `Config/Signing.local.xcconfig`. Fill in your Team ID and a unique bundle identifier. Keep the same account and identifier for updates.

Connect and unlock the device. Run `./续签安装.command --check` to check the connection, then install with Xcode or the script.

## Troubleshooting

- **Only screenshots appear**　Check the local build and open `App/index.html` directly. Keep the development workspace off public servers.
- **Missing inputs or blank images**　Check paths, extensions and capitalization. Older installations require the 2.0 deck data and interface files.
- **Progress is missing**　Check the browser, folder and device. Browsers and native apps have separate storage. Clearing site data can erase progress.
