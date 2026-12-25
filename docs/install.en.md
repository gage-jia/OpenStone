# Installation and offline play

[Home](../README.en.md) · [简体中文](install.md) · **English**

## First launch

[Download the ZIP](https://github.com/gage-jia/OpenStone/archive/refs/heads/main.zip), extract it and find the folder containing `README.md`. No terminal commands are needed for the desktop sample.

1. Open `practice.html` in a browser. If an editor opens instead, use **Open With** and choose Safari, Chrome, Edge or Firefox. The GitHub preview displays source code. Choose **EN** in the upper right to switch to English.
2. Select one card and choose lane I, II or III, or drag the card into a lane. Combat and the next draw happen automatically. Units in unopposed lanes attack the enemy tower directly.
3. Select **?** for the rules. From round ten, both towers lose two energy at the end of each round. Choose **Play again** at the end of the match.

The root `index.html` also links to Beacon Practice. Without matching resources, the two mode buttons show descriptions. The sample has separate rules and saves.

<a id="local"></a>
## Play the full single-player game on desktop

**Already have a complete local build?** Open `OpenStone.html` or `App/index.html`. Keep `App/Cards/` alongside the generated page in `App/`.

**Have the source and the matching inputs?** Use the steps below. The full game needs project-specific files that you have permission to use. Installing the official client does not produce these files.

1. Check for the complete `App/Cards/` directory including `bg/`, `Effects/` and card images, plus the 18 local inputs under `源码/`. See [INPUTS in the build script](../scripts/prepare.py) and the [development guide](development.en.md). Empty placeholder files will not work.
2. Install Python 3.9 or newer and Node.js 24. Open a terminal in the folder containing `scripts` and run the command below. On Windows, you can use `py -3` in place of `python3`.

   ```sh
   python3 scripts/prepare.py personal
   ```

3. When the terminal prints `OpenStone local edition ready`, open `OpenStone.html`. You can use this shortcut offline on future launches.

![OpenStone main menu with Battlegrounds and Arena enabled](screenshots/home.jpg)

### Underground Arena

1. Select **竞技模式** (Arena), then **开始** (Start) at the lower right. Select and confirm a hero.
2. Pick a legendary team, then choose one of three cards at a time to fill the 30-card deck. Enter a match and confirm which starting cards to replace.
3. Tap the hand to expand it and hold a card to inspect it. Drag a minion onto the board or a targeted spell onto its target. To attack, drag a ready minion onto an enemy and release. Choose **结束回合** to end your turn.
4. To resume later, open the gear menu and choose **保存并离开** (Save and exit). The computer opponent makes decisions offline and acts at a fixed pace.

### Battlegrounds

1. Choose **酒馆战棋 → 开始游戏**. Pick and confirm a hero, then resolve any extra choices.
2. Drag a shop minion down to your hero to buy it. Expand your hand and drag the minion to your board. Arrange the units and choose **开始战斗** to start combat.
3. Combat resolves automatically. The **快速战斗** option in Battlegrounds affects this mode alone.

## Troubleshooting

| Symptom | What to do |
| --- | --- |
| You see towers instead of Arena | This is the standalone sample. Open `OpenStone.html` if you have the complete local build. |
| `Personal inputs missing` | Check the listed names. The script does not download resources. Without matching inputs, open `practice.html`. |
| A local HTTP server shows only mode descriptions | Automatic redirection works for local files. Use the generated `App/index.html` directly and keep the source tree private. |
| Images are missing in the full game | Extract the whole folder and preserve the exact names and capitalization under `App/Cards/`. |

<a id="android"></a>
## Android

### Get Beacon Practice

1. Sign in and open the [workflow runs](https://github.com/gage-jia/OpenStone/actions/workflows/check.yml). Select a recent successful run on `main`.
2. Under **Artifacts**, download `OpenStone-practice`. Extract the archive and locate `OpenStone-practice.apk`. If it has expired, build locally or open `practice.html` on desktop.
3. Transfer the APK to the device and tap to install. It launches directly into Beacon Practice.

### Installation and local builds

Transfer a trusted, locally built APK to an Android 8.0+ device and open it in the file manager. If prompted, allow installation for that source only, then revoke the permission after installation. Device policies can restrict installation. See [Android installation help](https://support.google.com/android/answer/9457058?hl=en).

The [main branch workflow](https://github.com/gage-jia/OpenStone/actions/workflows/check.yml) produces a practice download retained for 14 days. Maintainers can run it again. Each run uses an ephemeral key. Avoid deleting an app with saved progress to resolve an update conflict. For persistent upgrades, build locally with a stable signing identity.

To build the practice APK on macOS or Linux, install JDK 17, Android SDK Platform 35 and Build Tools 35.0.0. Set `JAVA_HOME` and `ANDROID_HOME` to your JDK and SDK paths.

```sh
sdkmanager "platforms;android-35" "build-tools;35.0.0"
python3 scripts/build-android.py --practice
```

The output is `dist/OpenStone-practice.apk` with ID `dev.openstone.game.practice`. In a complete personal workspace, omit `--practice` to build `dist/OpenStone.apk` with ID `dev.openstone.game`. Both apps can coexist. Keep Android System WebView updated.

The first build creates signing files outside the project, under `~/Library/Application Support/OpenStone/android/` on macOS or `~/.local/share/OpenStone/android/` on Linux. To override the location, set `OPENSTONE_SIGNING_DIR`. Encrypt and protect a backup of this directory. Losing the key or password can prevent upgrades. Never commit them. See [Android app signing](https://developer.android.com/studio/publish/app-signing).

<a id="ios"></a>
## iOS app

Use iOS 16 or newer, a Mac with a compatible Xcode version and your own Apple account.

1. For the full game, run `python3 scripts/prepare.py personal` in a workspace with all required resources. For Beacon Practice, run `python3 scripts/prepare.py practice` in a separate, clean checkout. The script rejects mixed resources.
2. Open `OpenStone.xcodeproj`. Choose a simulator and run for local development.
3. For a real device, add your account in Xcode. Copy `Config/Signing.example.xcconfig` to `Config/Signing.local.xcconfig`, then enter your Team ID and unique bundle ID. Use separate bundle IDs for practice and personal editions.
4. Connect and unlock the device. Follow system prompts to trust the Mac and enable Developer Mode. Select the device and run in Xcode. Alternatively, use `./续签安装.command --check` to verify connectivity and double-click the script to build and install.

Installation depends on the signing identity, eligible devices and expiration date. A Personal Team profile normally expires in seven days. Rebuild and install again using the same identity, bundle ID and save configuration. Keep the installed application during an upgrade. See [Apple developer accounts](https://developer.apple.com/help/account/basics/about-your-developer-account/).

<a id="web"></a>
## Web app

The web export contains only Beacon Practice and runs without an Apple development signature. Run `python3 scripts/prepare.py site` and serve only `dist/practice-web/` from an authorized HTTPS site. Keep the page, manifest and service worker in the same directory. Never expose the repository root, personal game or entire dist folder.

Open the URL in Safari on iPhone, choose Share and Add to Home Screen, then enable Open as Web App if available. On Android, use the install action in a supported browser. Open once online from the new icon, allow caching to finish, then test another launch in airplane mode. Clearing site data or storage eviction may require another online launch. See [Apple's instructions](https://support.apple.com/guide/iphone/iphea86e5236/ios) and [secure contexts](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Secure_Contexts).

## Saves

Progress stays on the device. Different file paths, browsers, origins, app identifiers and private sessions may have separate storage. There is no cloud sync. Desktop progress may remain associated with the original file location. Clearing site data, resetting or uninstalling can remove saves.
