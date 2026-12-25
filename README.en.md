<p align="center"><img src="design/icon-192.png" width="96" alt="OpenStone"></p>

# OpenStone

[简体中文](README.md) · **English**

OpenStone is an offline, single-player card game for desktop browsers, iPhone and Android.

| Main menu | Gameplay |
| --- | --- |
| 竞技模式 → 地下竞技场 (Arena → Underground Arena) | Draft a deck and play against the computer. |
| 酒馆战棋 (Battlegrounds) | Recruit minions, arrange your board and watch automatic battles. |

传统对战 (Traditional) and 其他模式 (Other Modes) are currently unavailable.

## Getting started

**With the full set of local resources**, run `python3 scripts/prepare.py personal` from the project root. Open your local copy of [index.html](index.html) for the main menu. Keep the generated page and resource directories together when moving the project. See [local builds and tests](docs/development.en.md).

**In a fresh GitHub checkout**, `index.html` displays the launcher and local build instructions. The full game's card art, catalogs, effect data, signing credentials and personal builds stay on the local machine. They are excluded from Git and the web export.

## Standalone example · Beacon Practice

Extract the project and open [practice.html](practice.html) in a browser to play offline. The example has English and Chinese text, independent rules and its own saves. Drag a card to a lane, or tap the card and then the lane. Units attack simultaneously. Unopposed units hit the enemy beacon. Both beacons lose energy each round starting in round ten.

Repository members can download the `OpenStone-practice` artifact from a successful main branch run in [GitHub Actions](https://github.com/gage-jia/OpenStone/actions/workflows/check.yml). It contains the practice Android test APK and offline website. Each build uses a temporary signing identity, which can prevent in-place upgrades.

| Device | Setup |
| --- | --- |
| Computer | [Open the main menu or the standalone example](docs/install.en.md) |
| Android | [Install the practice APK or build the full game locally](docs/install.en.md#android) |
| Native iPhone app | [Sign in Xcode with your own Apple account](docs/install.en.md#ios) |
| iPhone without development signing | [Host Beacon Practice and add it to the Home Screen](docs/install.en.md#web) |

## Development

Run from a clean Git checkout with Python 3.9 or newer and Git.

```sh
python3 scripts/check.py
python3 -m unittest discover -s tests -p 'test_*.py'
python3 scripts/prepare.py site
```

[Installation](docs/install.en.md) · [Development](docs/development.en.md) · [Changes](CHANGELOG.md#english) · [Contributing](CONTRIBUTING.md#english) · [Security](SECURITY.md#english)

## Rights

OpenStone is an independent, noncommercial study project. Blizzard Entertainment does not sponsor, endorse or publish it. Blizzard artwork, card content, characters, marks and other material referenced by the full game belong to **Blizzard Entertainment, Inc. or their respective rights holders**. The existing icon and other third-party materials belong to their respective owners. This project cannot license those materials.

The project is private and has no open-source license. Authors retain rights in their original code. Credit, educational intent and free access do not confer redistribution rights. See [rights and publication checklist](NOTICE.md#english).
