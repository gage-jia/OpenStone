<p align="center"><img src="design/icon-192.png" width="84" alt="OpenStone"></p>

# OpenStone · Unofficial single-player Hearthstone

[简体中文](README.md) · **English**　|　[Installation](docs/install.en.md) · [Development](docs/development.en.md) · [Changelog](CHANGELOG.md#english)

OpenStone is an independently developed, **unofficial single-player version of Hearthstone**. Draft a 30-card deck and face a local opponent in Underground Arena, or recruit and arrange minions in Battlegrounds. The game runs offline and saves progress locally.

**First visit?** [Download the ZIP](https://github.com/gage-jia/OpenStone/archive/refs/heads/main.zip), extract it and open `practice.html` to play the standalone sample. **The Arena pictured below requires additional local files.** The repository omits the full catalogs, artwork, font and effect data. Beacon Practice has its own rules.

![An OpenStone 1.8 Underground Arena test board with the hand expanded](docs/screenshots/arena.jpg)

## Play your first round

| What you have | What to open | What's available |
| --- | --- | --- |
| A fresh GitHub download | [practice.html](practice.html) | Beacon Practice in English or Chinese |
| A complete local build | `OpenStone.html` or `App/index.html` | Arena and Battlegrounds |
| Source and matching local resources | Follow the [local build steps](docs/install.en.md#local) | Both full modes with the latest code |

### From a fresh GitHub download

1. Sign in with an account that has repository access. Use the ZIP link above or **Code → Download ZIP**. Extract the archive and open the folder containing `README.md`.
2. Open `practice.html` in a browser. Alternatively, open `index.html` and select **Play Beacon Practice**. No server or developer tools are required. Select **EN** at the top right if the game opens in Chinese.
3. On a new board, select **Daybreak** at the bottom left, then choose lane **I**. The opposite slot is empty. Arrival deals 3 damage and combat deals another 4, taking the orange tower from 16 to 9.

Play one card per round. Both sides fire automatically. Protect the teal tower and bring the orange tower to zero. Select **?** for the rules.

<details>
<summary>See the opening position in Beacon Practice</summary>

![Beacon Practice on round one with the left lane open](docs/screenshots/practice-en.jpg)

</details>

### From a complete local build

Open `OpenStone.html` to reach the main menu. If you have the matching local inputs but no assembled page, [build it first](docs/install.en.md#local). The full game uses Chinese labels.

| Underground Arena | Battlegrounds |
| --- | --- |
| ![Choose a legendary team in Arena](docs/screenshots/draft.jpg) | ![The Battlegrounds shop and recruited minions](docs/screenshots/tavern.jpg) |
| Select **竞技模式 → 开始**. Pick a hero and a legendary team, then draft up to 30 cards. Drag cards onto the board and drag attackers onto targets. A run ends at 12 wins or 3 losses. | Select **酒馆战棋 → 开始游戏** and confirm a hero. Drag a shop minion onto your hero to buy it, then drag it from your hand to the board. Set the order and press **开始战斗**. |

Traditional play (传统对战) and Other Modes (其他模式) are unavailable. In build 19, Arena opponents act at a fixed pace. The Battlegrounds fast combat option remains independent.

## Devices and development

- **Android** — [Get the practice APK or build locally](docs/install.en.md#android). GitHub Actions packages only the sample.
- **iPhone** — [Install with Xcode](docs/install.en.md#ios) or [add the practice site to your Home Screen](docs/install.en.md#web).
- **Developers** — [Project layout and tests](docs/development.en.md) · [Contributing](CONTRIBUTING.md#english) · [Security](SECURITY.md#english)

## Copyright and affiliation

Copyright in Hearthstone, its original card illustrations, characters, artwork, text and related materials belongs to **Blizzard Entertainment, Inc. and the respective rights holders**. Hearthstone is a trademark or registered trademark of Blizzard Entertainment, Inc. Screenshots show local OpenStone builds. Rights in the underlying material remain with their owners.

This is a personal, noncommercial study project, independent of Blizzard Entertainment and without its sponsorship or endorsement. Authors retain rights to their original code. No open-source license has been selected. See [NOTICE](NOTICE.md#english).
