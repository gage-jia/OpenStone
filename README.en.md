<p align="center"><img src="design/icon-192.png" width="80" alt="OpenStone"></p>

# OpenStone · Offline single-player Hearthstone

[简体中文](README.md) · **English**　|　[Installation and first match](docs/install.en.md) · [Rights and restrictions](NOTICE.md#english)　|　2.2 · Build 23

My favorite part of Hearthstone is swapping two or three cards in a deck, playing a few games, and seeing whether the new opening hand can survive an aggressive start. I built OpenStone with the help of AI to try those ideas offline and study how a computer decides when to trade and when to attack the opposing hero.

Build a deck from the full local collection, climb the Standard and Wild ladders, draft an Arena run, chase triples in Battlegrounds, or take on a solo adventure. **All opponents run on your device.** Once the game resources are in place, you can play without a connection. Decks, results, ranks and gold stay on your device, separate from Battle.net. The interface is in Simplified Chinese.

> **For personal study and research only. Redistribution and commercial use are prohibited.** Blizzard Entertainment, Inc. owns the copyright to the original Hearthstone game. OpenStone is unofficial and has no affiliation with or endorsement from Blizzard.

## Getting into the game

The [GitHub ZIP](https://github.com/gage-jia/OpenStone/archive/refs/heads/main.zip) includes source code, documentation, a launcher and screenshots. The repository provides no game pack or phone installer. The launcher never downloads assets.

| What you have | How to start |
| --- | --- |
| GitHub ZIP only | Extract the entire folder and open `index.html` to browse screenshots. Playing requires matching resources you have permission to use. |
| ZIP and a matching `OpenStone-2.2.ospack` | Open `index.html`, click **选择资源包** or drop in the file. Play starts after verification. Leave **保存到本机** checked to launch directly next time in the same browser. |
| Complete local build | Keep `App/Cards/` in place. Open `OpenStone.html`, the entry point I use on my computer. |
| Complete project for an iPhone | Follow the [device installation guide](docs/install.en.md#ios) with a Mac, Xcode and your own signing identity. The browser pack cannot be installed directly on a phone. |

To play without building a deck, choose **酒馆战棋 → 开始游戏**. For a constructed match, [import Standard Burn Mage or Wild Pirate Warrior](docs/install.en.md#first). A new save starts with empty deck slots and the collection already unlocked.

## Traditional matches · Standard and Wild

This mode follows Hearthstone’s [Standard and Wild format split](https://hearthstone.blizzard.com/en-us/news/19995505/a-new-way-to-play), from deck selection and the opening mulligan to turn-based play and Hero Powers. Open **传统对战** and use the top-right badge to switch formats. Each format has its own deck shelf and rank.

| | Standard | Wild |
| --- | --- | --- |
| Deck building | Cards marked Standard in this build | Cards across sets and years |
| Directly selectable cards | 1,328 | 6,136 |
| Example opponents | Burn Mage, Dragon Hunter, Armor Warrior | Pirate Warrior, Quest Warlock, Highlander Battlecry Shaman |

Counts reflect the deduplicated collection in the build 23 pack. The pools overlap. They follow the installed version and do not rotate automatically with the live service.

| Standard · Gold frame | Wild · Vine frame |
| :---: | :---: |
| ![Standard deck shelf](docs/screenshots/standard.jpg) | ![Wild deck shelf](docs/screenshots/wild.jpg) |

These earlier screenshots illustrate the two deck shelves. In the current version you build your own decks. The computer has 33 lists in each format, three for each of 11 classes.

### My Collection

The collection follows the original card album, deck editor and [deck import system](https://hearthstone.blizzard.com/en-us/news/20720853/new-features-coming-to-hearthstone-5-16-2017). Every deck-buildable card included in the local collection is available without packs or crafting. Adventure-only cards and tokens generated during play stay out of the binder.

1. Open **传统对战 → 我的收藏 → 新套牌** and pick a class. Filter by class, cost or set, or use the magnifying glass to search names, text and mechanics.
2. Tap a card on the left to add a copy or its name on the right to remove one. Most decks have 30 cards, up to two copies per card and one per Legendary. The counter adjusts when a card changes the deck size.
3. Tap the deck name for the mana curve, rename, copy, format conversion and deletion. Tap **完成**, then the curved arrow at the bottom right to return to the shelf.
4. Select a deck and tap **开始**. If the editor reopens, check deck size and card restrictions.

### Ranks, seasons and gold

The ladders use Hearthstone’s [stars, floors and win streaks](https://hearthstone.blizzard.com/en-us/news/23319441/welcome-to-the-year-of-the-phoenix). Climb through **Bronze, Silver, Gold, Platinum, Diamond and Legend**. Each league before Legend runs from rank 10 to 1, with three stars per rank and floors at 10 and 5. Starting with the third consecutive win, streaks double your stars until Diamond 5.

- **Check progress.** Select a deck and tap the badge or chest for stars, bonus multiplier, season peak and projected payout.
- **Reach Legend.** The simulated local ranking starts at 500. Wins move you up, losses move you down and each day adds three places to your rank number. You keep Legend for the season.
- **Start a new season.** On the first of the month, each format you played pays gold based on its own peak. Both reset to Bronze 10. If you were away, settlement runs when you return.
- **Fund an Arena run.** A fresh save has 100 gold. Each Standard or Wild win pays 20, so five wins in any combination cover one entry. Gold payouts and Legend positions are local rules.

## Arena · Draft a deck and play for twelve wins

Choose **竞技模式 → 开始**. This mode draws on the [Underground Arena’s Legendary groups and longer runs](https://hearthstone.blizzard.com/en-us/news/24205006). You draft a fresh deck for each run.

Confirming your hero costs **100 gold**. Resuming the run is free. Inspect the cards that come with each of three Legendaries, then take one group together. After that, choose one card from each set of three until you have **30 cards**. Open **查看套牌** to check your mana curve before the next pick.

| Draft · Legendary groups | Match · Your drafted deck |
| :---: | :---: |
| ![The first Arena pick](docs/screenshots/draft.jpg) | ![Hand and board during an Arena match](docs/screenshots/arena.jpg) |

Tap **开始对战**. Play with the same deck until **12 wins or 3 losses**. Draws count toward neither total. Tap **查看胜场奖励** in the lobby to check rewards.

| Wins | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Gold | 0 | 10 | 25 | 45 | 70 | **100** | 130 | 170 | 210 | 260 | 320 | 400 | **500** |

Five wins cover the entry fee. Twelve wins fund five more runs. With the collection already unlocked, all payouts are in gold.

## Battlegrounds · Recruit, position and fight

The [eight-player Battlegrounds format](https://hearthstone.blizzard.com/en-us/news/23156373/introducing-hearthstone-battlegrounds) alternates recruitment and automatic combat. You face seven local opponents with five randomly selected minion types in the pool. A top-four finish counts as a win.

1. Choose **酒馆战棋 → 开始游戏**. Pick one of the two middle heroes. Each of those slots can be rerolled once.
2. Drag a shop minion down toward your hero to buy it. Expand your hand and drag it onto the board. Drag a minion to the bartender to sell it.
3. Spend turn gold on recruits, refreshes or Tavern upgrades. Freeze the shop to keep a recruit for later. Collect three matching regular minions to make a golden one.
4. Drag your warband into position and tap **开始战斗**. Combat resolves automatically. Return to the Tavern between fights until you win or are eliminated.

![The Tavern, shop, gold and warband during recruitment](docs/screenshots/tavern.jpg)

Battlegrounds keeps a separate rating and records your last 30 finishes. Spending gold in the Tavern leaves your Arena balance untouched.

## Adventures · Solo challenges in Other Modes

Choose **其他模式**, pick an adventure and select a hero or chapter. Open **查看套牌** or **查看玩法** to review the encounter, then tap **开始**. Build 23 covers 17 adventures and 681 encounter entries, including 123 puzzles and 13 events.

| Original adventures | How they play here |
| --- | --- |
| Curse of Naxxramas, Blackrock Mountain, The League of Explorers, One Night in Karazhan, Knights of the Frozen Throne | Work through bosses by wing. Some encounters allow a custom deck or Heroic difficulty. |
| [Dungeon Run](https://hearthstone.blizzard.com/en-us/news/21160659/non-printable), Monster Hunt, Rumble Run, The Dalaran Heist, Tombs of Terror | Begin with a starter deck and earn card bundles, treasures or teammates along the route. |
| [The Puzzle Lab](https://hearthstone.blizzard.com/en-us/news/22013468/hearthside-chat-the-puzzle-lab-with-giovanni-scarpati-and-max-ma) | Order the steps in Lethal, Mirror, Board Clear and Survival challenges. This edition checks against the recorded solution. |
| Galakrond’s Awakening, Demon Hunter Prologue, Trial by Felfire, Book of Heroes, [Book of Mercenaries](https://hearthstone.blizzard.com/en-gb/news/23765275/22-6-patch-notes), Death Knight Prologue | Follow a chapter or a hero through successive encounters. For example, Rokara starts against Bru’kan in Book of Mercenaries. |

Retry a loss or return to the same adventure and hero to resume. Some story sequences, boss powers and special victory conditions are simplified.

## Offline AI · How the computer adapts

I wanted to see whether a computer facing the same board would play differently against someone who pushes face damage and someone who often goes wide.

In constructed matches, Arena and adventure card battles, the computer searches possible play sequences locally. A small built-in model helps evaluate the resulting positions. Constructed opponents also have plans for specific decks. Pirate Warrior favors cheap opening minions, while Quest Warlock prioritizes playing its quest on turn one when available.

**Local adaptation is enabled by default for new saves.** It tracks how often you attack the enemy hero when a trade is available, end your turn with four or more minions or use high-health Taunts. Frequent face damage makes the computer value defense and health more highly. Older observations gradually lose influence as your play changes.

Only aggregate statistics are kept for adaptation. Model weights stay fixed. Battlegrounds uses separate recruitment and warband strategies.

---

Blizzard Entertainment and the respective rights holders own the original game, card illustrations, characters and text. Do not repost, mirror, repackage or distribute the project, resources or installers. See the [rights notice](NOTICE.md#english).
