<p align="center"><img src="design/icon-192.png" width="96" alt="OpenStone"></p>

# OpenStone

[简体中文](README.md) · **English**

An offline, single-player card project. This repository includes **Beacon Practice**, a playable original game, alongside the arena and tavern rule engines, AI, touch handling, animation code, and native iOS and Android hosts.

**Download and extract the project, then open [index.html](index.html) in your browser.** No account, network connection or development tools are needed to play. The GitHub preview displays source code.

**Download a practice build**　Repository members can open the latest successful main run in [GitHub Actions](https://github.com/gage-jia/OpenStone/actions/workflows/check.yml) and download `OpenStone-practice` from Artifacts. Extract it for an Android test APK and an offline website. Each test build uses a temporary signing identity, so it cannot update a previous build signed with a different key.

## Your first match

Defend the teal beacon. Choose a lane based on the incoming attack. Tap a card and a lane, or drag the card onto the board. Opposing units attack simultaneously. An unopposed unit hits the enemy beacon. Both beacons start losing energy each round from round ten.

| Goal | Entry point |
| --- | --- |
| Play offline on a computer | Open the root `index.html` in a modern browser. Switch languages in the game. |
| Install on Android | Build a practice APK, transfer it to your phone and open it. See [Android setup](docs/install.en.md#android). |
| Use an iPhone without development signing | Host the practice site on HTTPS under your control and add it to the Home Screen in Safari. See [Web app](docs/install.en.md#web). |
| Install an iPhone app | Sign with your Apple account in Xcode on a Mac. See [iOS setup](docs/install.en.md#ios). |
| Study the larger project | See [source layout, resource boundaries and tests](docs/development.en.md). |

## Editions

| | Beacon Practice | Personal research edition |
| --- | --- | --- |
| Entry | `index.html` | `OpenStone.html`, generated from a complete local workspace |
| Gameplay | Original lane battles, battlecries, spells and a computer opponent | Arena draft and combat, tavern recruitment and automatic battles |
| Resources | Self-contained vector art | Separate private art, catalogs and effect data |
| Fresh checkout | Playable immediately | The full content cannot be built from this repository alone |

The two games have independent rules and saves. The repository includes research code and tests. Private third-party collections, compiled game pages and device builds are excluded. Never serve the working directory as a website.

## Development

Run from a clean Git checkout with Python 3.9 or newer and Git.

```sh
python3 scripts/check.py
python3 -m unittest discover -s tests -p 'test_*.py'
python3 scripts/prepare.py site
```

[Installation](docs/install.en.md) · [Development](docs/development.en.md) · [Changes](CHANGELOG.md#english) · [Contributing](CONTRIBUTING.md#english) · [Security](SECURITY.md#english)

## Rights

OpenStone is an independent, noncommercial study project. Blizzard Entertainment does not sponsor, endorse or publish it. Blizzard artwork, card content, characters, marks and other material referenced by the personal edition belong to **Blizzard Entertainment, Inc. or their respective rights holders**. This project cannot license those materials.

The project is private and has no open-source license. Authors retain rights in their original code. Credit, educational intent and free access do not confer redistribution rights. See [rights and publication checklist](NOTICE.md#english).
