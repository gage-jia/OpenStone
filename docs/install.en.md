# Installation and offline play

[Home](../README.en.md) · [简体中文](install.md) · **English** · [Development](development.en.md)

## Choose an entry point

| Files available | How to open them |
| --- | --- |
| GitHub ZIP + `.ospack` | [Load the pack](#pack) in a desktop browser. |
| Complete local build | Open `OpenStone.html` or `App/index.html`. Keep the entire `App/Cards/` tree in place. |
| [GitHub ZIP](https://github.com/gage-jia/OpenStone/archive/refs/heads/main.zip) alone | Extract the ZIP. Open the root `index.html` to browse the Standard, Wild, Battlegrounds and Arena screenshots. |
| Source plus matching local resources | Follow the [local build steps](#local). |

<a id="pack"></a>
## Load a local resource pack

Extract the full GitHub ZIP and open the root `index.html` in a desktop browser. Select `OpenStone-2.2.ospack` or drag it onto the launcher. The launcher checks the file locally and starts the game automatically. No server, Python or Node.js is needed.

- **Trust and version**　The pack includes an executable game page and images. Get the launcher and the matching pack from trusted sources. The public ZIP does not contain the pack. If verification fails, check the download and version.
- **Offline use**　Caching needs about 1.53 GB of additional space. Keep the original file. If storage is unavailable, choose the pack again next time. Use the same browser profile and file location to keep your saves.
- **Manage storage**　Open `index.html#packs` by adding `#packs` to the file URL and reloading. Removing the cached pack keeps the original file and game progress. Clearing all browser data may delete saves.
- **Mobile**　This launcher is for desktop browsers. For a native app, follow the [iOS](#ios) or [Android](#android) instructions below.

<a id="local"></a>
## Build locally

1. Use matching resources you have the right to use. Check the input list in [the build script](../scripts/prepare.py) for catalogs, `constructed.json`, the handbook, fonts, backgrounds and effects under `源码/`. The build does not download these files.
2. Keep the full card library, portraits, hero power icons, `bg/`, `Effects/` and interface files under `App/Cards/`. The deck picker and menus require `Standard.png`, `Wild.png`, `DeckFrame.png`, `Options.png` `GameMenu.png`, `HomeGold.png`, `Ladder/Standard.jpg` and `Ladder/Wild.png`. Adventures also use `App/Cards/Adventure/`, `源码/adventure-data.json`, `源码/adventure-cards.json` and matching local indexes. See [local data](development.en.md#data) to regenerate deck data.
3. Use Python 3.9 or newer and Node.js 24. In the project root, run the following command.

```sh
python3 scripts/prepare.py personal
```

After `OpenStone local edition ready`, open `OpenStone.html`. Back up the complete resource directory separately. Git only restores source and documentation.

## First game

- **Traditional matches**　Tap the top-right badge to switch Wild and Standard. Open 我的收藏 and choose 新套牌 to select a class or 导入代码 to paste a deck string. Filter by cost, class or set and swipe to change pages. Tap the deck title to manage it. Return to the shelf, select a deck and tap 开始. Incomplete decks reopen in the editor.

- **Battlegrounds**　Choose 酒馆战棋 → 开始游戏 and confirm a hero. Drag a shop recruit to your hero to buy it. Play it from hand, adjust its position and tap 开始战斗 for automatic combat.
- **Arena**　Choose 竞技模式 → 开始, select a hero and a Legendary package, then take one card from each set of three. With 30 cards, tap 开始对战. The run ends at 12 wins or 3 losses. Draws count toward neither total.

The gear opens a menu with 认输 (concede immediately) and 选项 (settings). Games save automatically. To resume, return to the same deck, adventure route or Arena run. Use the same browser and file path. Clearing site data can erase decks and progress.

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

- **The launcher stays open**　Extract the entire ZIP and choose a matching pack. For a complete build, open `App/index.html` directly.
- **Missing inputs or blank images**　Check paths, extensions and capitalization. Older installations require the 2.1 collection, deck data and interface files.
- **Progress is missing**　Check the browser, folder and device. Browsers and native apps have separate storage. Clearing site data can erase progress.
