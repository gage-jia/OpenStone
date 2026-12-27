# OpenStone installation and first match

[Home](../README.en.md) · [简体中文](install.md) · **English**　|　2.2 · Build 23

[Desktop](#pack) · [First deck](#first) · [Saved games](#save) · [Local build](#local) · [iPhone](#ios) · [Android](#android)

**Check what you have first.** The [GitHub ZIP](https://github.com/gage-jia/OpenStone/archive/refs/heads/main.zip) includes the source, a launcher and screenshots. The project does not distribute Hearthstone card art, catalogs, fonts, effects data, a complete resource pack or signed apps. Without matching resources you can preview the interface and read the code. The game interface is in Simplified Chinese.

<a id="pack"></a>
## Play on a computer

### With a matching .ospack file

1. Extract the entire GitHub ZIP somewhere you can keep it. You should see `index.html`, `design/` and `docs/` together at the root.
2. Open `index.html` in a desktop browser. This build was tested offline in Chrome. On the welcome page, choose **选择资源包** and select the `OpenStone-2.2.ospack` paired with build 23, or drop the file onto the page.
3. Leave **保存到本机，下次直接启动** checked to start automatically on future visits. The pack occupies about 1.53 GB. Caching needs about another 1.53 GB. Uncheck this option for a one-time session.
4. When verification finishes, the four home menu entries appear. This route works offline without Python, Node.js or a local server.

The pack contains an executable game page. Use only trusted files you have permission to use. The launcher checks the file size, manifest and individual blocks. Two builds may use the same filename. Renaming a file cannot make a mismatched pack work.

### With a complete local build

Keep `App/index.html` alongside `App/Cards/`. Open `OpenStone.html` at the project root or `App/index.html` directly. Moving only the web page breaks its links to artwork.

<a id="first"></a>
## Import a deck for your first game

**传统对战** opens in Wild by default. Empty deck slots are expected on a fresh save. Pick **新套牌** to build from scratch, or copy both lines from one of these examples.

**Standard Burn Mage**　Use cheap plays to fight for the board. Before spending a damage spell on a minion, count how much damage you could deal to the opposing hero next turn.

```text
### 标准直伤法
AAECAf0EBLKHB7OHB4i+B+H2Bw35mwfopQeLsQfWsgfWvAeSxAesxgeqyQed2QeT2get2gf79Qe/jAgAAA==
```

**Wild Pirate Warrior**　Look for cheap Pirates. If you have Ship’s Cannon and several Pirates, try playing the Cannon first to see how the order affects your damage.

```text
### 狂野海盗战
AAEBAQcGkbwC3a0D69YHstgHp+AHq+AHDPsPgrAC6bADpLYDlaoFtNEF/KgGrcUGpuAHqOAHqeAH++AHAAA=
```

1. Open **传统对战 → 我的收藏 → 导入代码**. Paste one example and tap **导入**. You can also paste just the entire line beginning with `AAE`.
2. The editor identifies the format and class. Check for **30 / 30**, tap **完成**, then use the curved arrow at bottom right.
3. Pick the imported deck on its format’s shelf and tap **开始**. At the mulligan, select the cards to replace and confirm.

Both examples come from this version’s opponent pool. Other deck strings may reference missing cards or violate the local format rules. To copy a finished deck, tap its name in the editor and select **复制套牌**.

**Prefer to skip deck building?** Choose **竞技模式 → 开始** to draft for 100 gold, charged when you confirm your hero. Choose **酒馆战棋 → 开始游戏** to recruit a warband. For a story encounter, try **其他模式 → 佣兵之书 → 选择 → 洛卡拉 → 开始**.

<a id="save"></a>
## Resume a game

| Mode | How to resume |
| --- | --- |
| Traditional | Select the same format and unmodified deck, then tap **开始**. Avoid renaming or changing the deck first. Standard and Wild share one unfinished match slot. Starting a different match replaces it. |
| Arena | Return to **竞技模式** to resume drafting or playing. You pay once per run. |
| Battlegrounds | From the gear menu, choose **保存并返回首页**, then return through **酒馆战棋**. |
| Adventures | Choose the same adventure and hero or chapter. You can retry a failed encounter. |

**认输** immediately concedes a traditional, Arena or adventure card battle. Avoid this button if you intend to continue later.

Browser, iPhone and Android saves are separate. Keep using the same browser profile and file path. **The pack contains no personal save.** Importing it on another device will not transfer decks, gold or rank.

- **Remove cached resources.** Change the end of the address from `index.html` to `index.html#packs`, press Enter and reload. Click **移除资源缓存**. This keeps the original file and game saves. Clearing all browser data can erase saves.
- **The launcher always asks for a pack.** Check private browsing, storage permissions and free space. A verified pack works for the current session even if caching fails.
- **A deck or card seems to be missing.** Switch formats with the top-right badge. Clear any class, set or mana filters when searching the collection.
- **Verification fails.** Check that your launcher and file came from the same build and that the pack is complete. Keep the verification settings intact.

<a id="local"></a>
## Build with your own resources

This route requires complete source data. Importing a browser pack does not create the files needed by Xcode or the Android build.

1. Check `INPUTS` and `FRAMES` in the [build script](../scripts/prepare.py). You need the catalogs, decks, Battlegrounds data, fonts, backgrounds and effects under `源码/` and the image library under `App/Cards/`. The build does not fetch missing files.
2. Adventures also require `源码/adventure-data.json`, `源码/adventure-cards.json` and `App/Cards/Adventure/`. See [local data](development.en.md#data).
3. With Python 3.9 or later and Node.js 24 installed, run this from the project root.

```sh
python3 scripts/prepare.py personal
```

When `OpenStone local edition ready` appears, open `OpenStone.html`. Check the card art and each mode before installing on a phone.

<a id="ios"></a>
## Install on iPhone or iPad

I build directly for a physical device using Xcode on a Mac. No simulator is required. You need your own Apple account and signing identity. Initial setup and signing renewal may require a connection.

1. Complete the [local build](#local). Open `OpenStone.xcodeproj` in Xcode and sign in with your account.
2. Copy `Config/Signing.example.xcconfig` to `Config/Signing.local.xcconfig`. Set your `DEVELOPMENT_TEAM` and a unique `PRODUCT_BUNDLE_IDENTIFIER`. Keep this file private.
3. Connect and unlock the phone, trust the Mac when prompted and follow [Apple’s Developer Mode instructions](https://developer.apple.com/documentation/xcode/enabling-developer-mode-on-a-device).
4. Select the connected device and run the app in Xcode, or run the commands below from the project root. The first only checks connectivity. The second builds, signs and installs the app over the existing copy.

```sh
./续签安装.command --check
./续签安装.command
```

For renewal, leave the app installed and reuse the same account, team and identifier. Keep the device unlocked during installation. If installation succeeds and only automatic launch times out, open OpenStone from the Home Screen.

<a id="android"></a>
## Install on Android

After the [local build](#local), set up JDK 17, Android SDK Platform 35 and Build Tools 35.0.0 on macOS or Linux. Configure `JAVA_HOME` and `ANDROID_HOME`. Run the command below from the project root.

```sh
python3 scripts/build-android.py
```

Transfer `dist/OpenStone.apk` to your Android 8.0 or newer device and install it. Keep the signing identity and package ID `dev.openstone.game` for updates. Signing files default to `~/Library/Application Support/OpenStone/android/` on macOS and `~/.local/share/OpenStone/android/` on Linux. Use `OPENSTONE_SIGNING_DIR` to choose another directory. Back up signing files securely and keep them out of Git.

---

Personal study and research only. Redistribution is prohibited. Blizzard Entertainment owns the copyright to the original game. See the [rights notice](../NOTICE.md#english).
