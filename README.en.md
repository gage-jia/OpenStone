<p align="center"><img src="design/icon-192.png" width="80" alt="OpenStone"></p>

# OpenStone · Offline single-player Hearthstone

[简体中文](README.md) · **English**　|　[Installation and usage](docs/install.en.md) · [Rights and restrictions](NOTICE.md#english)　|　2.2 · Build 23

OpenStone is an unofficial, offline single-player implementation of core mechanics from Blizzard Entertainment’s Hearthstone. The project uses AI-assisted development to study how card effects trigger and resolve, how deck construction rules vary by format, and how computer opponents evaluate positions and select actions.

The current build supports **Traditional matches, Arena, Battlegrounds and Adventures**, together with a card collection, custom decks, seasonal ranks and a gold economy. All modes run offline once the required resources are installed. The game resolves matches and computes opponent actions locally. Decks, results, ranks and gold remain on the device, separate from Battle.net accounts. The interface is in Simplified Chinese.

> **For personal study and research only. Redistribution and commercial use are prohibited.** Blizzard Entertainment, Inc. owns the copyright to the original Hearthstone game. OpenStone is unofficial and has no affiliation with or endorsement from Blizzard.

## Running OpenStone

The [GitHub ZIP](https://github.com/gage-jia/OpenStone/archive/refs/heads/main.zip) contains the source code, documentation, launcher and screenshots. **Playing requires a matching set of authorized resources.** The repository contains no game resource pack or mobile installer. The launcher does not download assets.

| Environment | Launch procedure |
| --- | --- |
| GitHub ZIP only | Extract the archive and open `index.html` at the project root to preview screenshots. |
| ZIP and a matching `OpenStone-2.2.ospack` | Open `index.html`, click **选择资源包** or drop in the file. Play starts after verification. Leave **保存到本机** checked to launch directly next time in the same browser. |
| Complete local build | Keep `App/Cards/` and the directory structure intact. Open `OpenStone.html` at the project root. |
| Complete iOS project | Follow the [device installation guide](docs/install.en.md#ios). A Mac, Xcode and a valid signing identity are required. A browser pack cannot be installed as an iOS app. |

New saves start with the local collection unlocked and empty deck slots. Traditional matches support custom decks and [sample deck imports](docs/install.en.md#first). Battlegrounds requires no deck and is available under **酒馆战棋 → 开始游戏**.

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

The screenshots show the deck selection interface in an earlier build. The current build leaves player slots empty and reserves 33 predefined decks per format for computer opponents, three for each of 11 classes.

### My Collection

The collection follows the original card album, deck editor and [deck import system](https://hearthstone.blizzard.com/en-us/news/20720853/new-features-coming-to-hearthstone-5-16-2017). Every deck-buildable card included in the local collection is available without packs or crafting. Adventure-only cards and tokens generated during play stay out of the binder.

1. Open **传统对战 → 我的收藏 → 新套牌** and pick a class. Filter by class, cost or set, or use the magnifying glass to search names, text and mechanics.
2. Tap a card on the left to add a copy or its name on the right to remove one. Most decks have 30 cards, up to two copies per card and one per Legendary. The counter adjusts when a card changes the deck size.
3. Tap the deck name for the mana curve, rename, copy, format conversion and deletion. Tap **完成**, then the curved arrow at the bottom right to return to the shelf.
4. Select a deck and tap **开始**. If the editor reopens, check deck size and card restrictions.

### Ranks, seasons and gold

The ladders follow Hearthstone’s [stars, floors and win streaks](https://hearthstone.blizzard.com/en-us/news/23319441/welcome-to-the-year-of-the-phoenix). The tiers are **Bronze, Silver, Gold, Platinum, Diamond and Legend**. Each tier below Legend runs from rank 10 to 1, with three stars per rank and floors at 10 and 5. A streak doubles stars from the third consecutive win until Diamond 5.

- **Rank details.** The badge and chest in the deck selection panel show stars, the bonus multiplier, season peak and projected payout.
- **Legend.** The simulated local ranking starts at 500. Wins improve the position, losses lower it and each day adds three to the rank number. Legend status lasts through the end of the season.
- **Season reset.** On the first of each month, each active format awards gold based on its season peak. Both ladders reset to Bronze 10. Pending rewards are calculated on the next launch.
- **Gold.** A new save starts with 100 gold. Each Standard or Wild win awards 20 gold. Five wins across either format cover one Arena entry. Gold payouts and Legend positions follow local rules.

## Arena · Draft and rewards

Arena follows the [Underground Arena’s Legendary groups and longer runs](https://hearthstone.blizzard.com/en-us/news/24205006). Each run begins with a new draft under **竞技模式 → 开始**.

Confirming a hero costs **100 gold**. Resuming a run is free. The opening pick offers three Legendary groups, each containing a Legendary and its companion cards. Subsequent picks offer one card from a selection of three until the deck reaches **30 cards**. The **查看套牌** panel displays the deck and mana curve.

| Draft · Legendary groups | Match · Drafted deck |
| :---: | :---: |
| ![The first Arena pick](docs/screenshots/draft.jpg) | ![Hand and board during an Arena match](docs/screenshots/arena.jpg) |

Select **开始对战** to begin. A run ends at **12 wins or 3 losses**. Draws count toward neither total. The lobby lists payouts under **查看胜场奖励**.

| Wins | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Gold | 0 | 10 | 25 | 45 | 70 | **100** | 130 | 170 | 210 | 260 | 320 | 400 | **500** |

The unlocked collection removes the need for card packs as rewards. A five-win run recovers the entry fee. A twelve-win run awards 500 gold.

## Battlegrounds · Recruitment and automatic combat

The [eight-player Battlegrounds format](https://hearthstone.blizzard.com/en-us/news/23156373/introducing-hearthstone-battlegrounds) alternates recruitment and automatic combat. Each match includes seven local computer opponents and five randomly selected minion types. A top-four finish counts as a win.

1. Choose **酒馆战棋 → 开始游戏**. Pick one of the two middle heroes. Each of those slots can be rerolled once.
2. Drag a shop minion toward the friendly hero to buy it. Expand the hand and drag the minion onto the board. Drag a minion to the bartender to sell it.
3. Spend turn gold on recruits, refreshes or Tavern upgrades. Freeze the shop to keep a recruit for later. Collect three matching regular minions to make a golden one.
4. Arrange the warband and tap **开始战斗**. Combat resolves automatically. Recruitment and combat alternate until victory or elimination.

![The Tavern, shop, gold and warband during recruitment](docs/screenshots/tavern.jpg)

Battlegrounds maintains an independent rating and records the last 30 finishes. Tavern gold is separate from the balance used for Arena entry.

## Adventures · Solo challenges in Other Modes

Choose **其他模式**, pick an adventure and select a hero or chapter. Open **查看套牌** or **查看玩法** to review the encounter, then tap **开始**. Build 23 covers 17 adventures and 681 encounter entries, including 123 puzzles and 13 events.

| Original adventures | Local implementation |
| --- | --- |
| Curse of Naxxramas, Blackrock Mountain, The League of Explorers, One Night in Karazhan, Knights of the Frozen Throne | Work through bosses by wing. Some encounters allow a custom deck or Heroic difficulty. |
| [Dungeon Run](https://hearthstone.blizzard.com/en-us/news/21160659/non-printable), Monster Hunt, Rumble Run, The Dalaran Heist, Tombs of Terror | Begin with a starter deck and earn card bundles, treasures or teammates along the route. |
| [The Puzzle Lab](https://hearthstone.blizzard.com/en-us/news/22013468/hearthside-chat-the-puzzle-lab-with-giovanni-scarpati-and-max-ma) | Order the steps in Lethal, Mirror, Board Clear and Survival challenges. This edition checks against the recorded solution. |
| Galakrond’s Awakening, Demon Hunter Prologue, Trial by Felfire, Book of Heroes, [Book of Mercenaries](https://hearthstone.blizzard.com/en-gb/news/23765275/22-6-patch-notes), Death Knight Prologue | Follow a chapter or a hero through successive encounters. For example, Rokara starts against Bru’kan in Book of Mercenaries. |

Retry a loss or return to the same adventure and hero to resume. Some story sequences, boss powers and special victory conditions are simplified.

## Offline AI · Decision-making and adaptation

Traditional matches, Arena and adventure card battles use local search to compare sequences of legal actions. A small built-in model assists with board evaluation. Battlegrounds uses separate recruitment and warband strategies.

- **Deck strategy.** Constructed opponents apply deck-specific mulligan and play priorities. Pirate Warrior favors inexpensive opening minions. Quest Warlock prioritizes its quest on turn one when available.
- **Behavior tracking.** New saves enable local adaptation by default. Statistics cover attacks on the opposing hero when a trade is available, turns ending with at least four friendly minions, and the use of high-health Taunt minions.
- **Evaluation.** Frequent direct attacks increase the weight assigned to health and defense. Recent observations carry more weight as earlier ones lose influence.

Only aggregate behavioral statistics are stored for adaptation. Model weights remain fixed.

---

Blizzard Entertainment and the respective rights holders own the original game, card illustrations, characters and text. Do not repost, mirror, repackage or distribute the project, resources or installers. See the [rights notice](NOTICE.md#english).
