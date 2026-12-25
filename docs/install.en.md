# Installation and offline play

[Home](../README.en.md) · [简体中文](install.md) · **English**

The full game requires local resources. Beacon Practice runs directly from a fresh checkout. Run the commands from the project root with Python 3.9 or newer.

## Desktop

- **Full game.** Set up the [local resources and build tools](development.en.md), run `python3 scripts/prepare.py personal`, then open the root `index.html`. Select 竞技模式 → 地下竞技场 (Arena → Underground Arena) or 酒馆战棋 (Battlegrounds). Keep `OpenStone.local.js`, `App/index.html` and the entire `App/Cards/` directory with the launcher when moving the game. In a fresh checkout the launcher only displays local build instructions.
- **Beacon Practice.** Extract the project and double-click `practice.html`. You can also copy that single file and play offline. If a previewer displays markup, use Safari, Chrome, Edge or Firefox.

<a id="android"></a>
## Android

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
