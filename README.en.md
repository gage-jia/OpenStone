# OpenStone · Hearthstone Simulator

[简体中文](README.md) · **English**　|　[Installation and usage](docs/install.en.md) · [Rights and restrictions](NOTICE.md#english)　|　2.2 · Build 23

OpenStone is an unofficial simulator based on the core mechanics of Blizzard Entertainment’s Hearthstone. The project examines how card effects trigger and resolve and how deckbuilding rules differ across formats. Its aim is to help players develop and test deck ideas.

The current version supports **the full range of Hearthstone modes** and custom decks. Once the required resources are in place, all modes run offline. The game handles opponent decisions and match results on the device. Decks and match records are stored locally and do not sync with Battle.net accounts.

> **For personal study and research only. Redistribution and commercial use are prohibited.** Blizzard Entertainment, Inc. owns the copyright to the original Hearthstone game.

## Running OpenStone

The [GitHub ZIP](https://github.com/gage-jia/OpenStone/archive/refs/heads/main.zip) contains the source code, documentation, launcher and screenshots. **Playing requires a matching set of authorized resources.** The repository does not include a game resource pack or a mobile installer. The launcher does not download assets automatically.

| Environment | Launch procedure |
| --- | --- |
| GitHub ZIP only | Extract the archive and open `index.html` at the project root to preview screenshots. |
| Desktop browser with a matching resource pack | Open `index.html`. Click **选择资源包** (Select resource pack) or drag `OpenStone-2.2.ospack` onto the page. The game starts automatically after verification. Check **保存到本机** (Save locally) to launch directly from the same page in the same browser next time. |
| Complete local build | Keep `App/Cards/` and the rest of the directory structure intact. Double-click `OpenStone.html` in the root directory. |
| iPhone or iPad | Use Xcode on a Mac to sign the complete local project and [install it on your device](docs/install.en.md#ios). A browser resource pack cannot be installed directly on a mobile device. |

New saves start with the local collection unlocked and empty deck slots. Traditional matches support custom decks and [sample deck imports](docs/install.en.md#first). Battlegrounds requires no deck and is available under **酒馆战棋 → 开始游戏**.

## Traditional matches · Standard and Wild

This mode follows Hearthstone’s [Standard and Wild format split](https://hearthstone.blizzard.com/en-us/news/19995505/a-new-way-to-play), from deck selection and the opening mulligan to turn-based play and Hero Powers. Open **传统对战** and use the top-right badge to switch formats. Each format has its own deck list.

| Feature | Standard | Wild |
| --- | --- | --- |
| Deck building | Cards marked Standard in this build | All deckbuilding cards from past and current sets included in this build |
| Cards available for deckbuilding | 1,328 | 6,136 |
| Sample AI decks | Burn Mage, Dragon Hunter, Armor Warrior | Pirate Warrior, Quest Warlock, Highlander Battlecry Shaman |

Each card is counted once per format in the Build 23 collection. The two pools overlap, so their totals cannot be added together.

| Standard · Straight gold frame | Wild · Vine frame |
| :---: | :---: |
| ![Standard deck shelf](docs/screenshots/standard.jpg) | ![Wild deck shelf](docs/screenshots/wild.jpg) |

The screenshots show the deck selection interface in an earlier build. The current build leaves player slots empty and reserves 33 predefined decks per format for computer opponents, three for each of 11 classes.

### My Collection and deckbuilding

The collection follows Hearthstone’s collection manager, deck editor and [deck code import feature](https://hearthstone.blizzard.com/en-us/news/20720853/new-features-coming-to-hearthstone-5-16-2017). All cards eligible for deckbuilding in this version are available immediately, with no packs to open or cards to craft. Adventure-only cards and tokens generated during play are excluded.

1. **Create a deck**　Open **传统对战 → 我的收藏 → 新套牌** (Traditional → My Collection → New Deck) and choose a class. Filter by class, mana cost or set, or search by name, card text or keyword.
2. **Edit the deck**　Tap a card on the left to add a copy or its name on the right to remove one. A regular deck contains 30 cards, usually with up to two copies of each card and one copy of each Legendary. If a card changes the deck size, follow the limit shown in the editor.
3. **Manage decks**　Tap the deck name at the top right to view the mana curve, rename the deck, copy its code, change its format or delete it.
4. **Start a match**　Tap **完成** (Done), then the back button at the bottom right to return to your decks. Select a deck and tap **开始** (Start). If the editor reopens, check the card count and deckbuilding restrictions.

## Arena · Drafting and win rewards

Arena follows the [Underground Arena’s Legendary groups and longer runs](https://hearthstone.blizzard.com/en-us/news/24205006). Open **竞技模式 → 开始** to draft a fresh deck for each run. Decks saved in My Collection are not used.

Selecting a hero costs **100 gold**. Resuming a run is free. The opening pick offers three Legendary groups, each containing a Legendary and its companion cards. Subsequent picks offer one card from a selection of three until the deck reaches **30 cards**. The **查看套牌** panel displays the deck and mana curve.

| Draft · Legendary groups | Match · Drafted deck |
| :---: | :---: |
| ![The first Arena pick](docs/screenshots/draft.jpg) | ![Hand and board during an Arena match](docs/screenshots/arena.jpg) |

Select **开始对战** to play. You keep the same deck throughout the run. A run ends at **12 wins or 3 losses**. Draws count toward neither total. The lobby lists payouts under **查看胜场奖励**.

| Wins | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Gold | 0 | 10 | 25 | 45 | 70 | **100** | 130 | 170 | 210 | 260 | 320 | 400 | **500** |

Arena awards gold only. A five-win run recovers the entry fee. A twelve-win run awards 500 gold.

## Battlegrounds · Recruitment and automatic combat

The [eight-player Battlegrounds format](https://hearthstone.blizzard.com/en-us/news/23156373/introducing-hearthstone-battlegrounds) alternates recruitment and automatic combat. Each match pits one player against seven local AI opponents, with five minion types chosen at random. A top-four finish counts as a win.

1. **Choose a hero**　Open **酒馆战棋 → 开始游戏** (Battlegrounds → Start Game) and choose one of the two heroes in the center. You can reroll each slot once.
2. **Recruit minions**　Drag a minion from the Tavern to your hero to buy it. Tap your hand to expand it, then drag the minion onto the board. Drag a minion from the board to the bartender to sell it.
3. **Manage the Tavern**　Spend Gold to buy minions, refresh the shop or upgrade the Tavern. Freeze the shop to keep its minions for the next turn. Three copies of the same regular minion combine into a Golden minion.
4. **Position your warband and fight**　Drag minions to change their positions, then tap **开始战斗** (Start Combat). Combat resolves automatically. Return to the Tavern after each fight until you are eliminated or finish first.

![The Tavern, shop, gold and warband during recruitment](docs/screenshots/tavern.jpg)

Battlegrounds maintains an independent rating and records the last 30 finishes. Tavern gold is separate from the balance used for Arena entry.

## Adventures · Solo challenges in Other Modes

Choose **其他模式**, pick an adventure and select a hero, chapter or route. Open **查看套牌** or **查看玩法** to review the encounter, then tap **开始**. Build 23 covers 17 adventures and 681 encounter entries, including 123 puzzles and 13 events.

| Original adventures | Local implementation |
| --- | --- |
| Curse of Naxxramas, Blackrock Mountain, The League of Explorers, One Night in Karazhan, Knights of the Frozen Throne | Work through bosses by wing. Some encounters allow a custom deck or Heroic difficulty. |
| [Dungeon Run](https://hearthstone.blizzard.com/en-us/news/21160659/non-printable), Monster Hunt, Rumble Run, The Dalaran Heist, Tombs of Terror | Begin with a starter deck. Depending on the route, victories let you add cards, choose treasures or recruit allies. Your choices carry over to later encounters. |
| [The Puzzle Lab](https://hearthstone.blizzard.com/en-us/news/22013468/hearthside-chat-the-puzzle-lab-with-giovanni-scarpati-and-max-ma) | Order the steps in Lethal, Mirror, Board Clear and Survival challenges. This edition checks against the recorded solution. |
| Galakrond’s Awakening, Demon Hunter Prologue, Trial by Felfire, Book of Heroes, [Book of Mercenaries](https://hearthstone.blizzard.com/en-gb/news/23765275/22-6-patch-notes), Death Knight Prologue | Follow a chapter or a hero through successive encounters. For example, Rokara starts against Bru’kan in Book of Mercenaries. |

Retry a loss or return to the same adventure and hero to resume. Some story sequences, boss powers and special victory conditions are simplified.

## Offline AI opponents · Decision-making and adaptation

Traditional matches, Arena and adventure card battles use local search to compare sequences of legal actions. A small built-in model assists with board evaluation. Battlegrounds uses separate recruitment and warband strategies.

- **Deck strategy**　Constructed opponents apply deck-specific mulligan and play priorities. Pirate Warrior favors inexpensive opening minions. Quest Warlock prioritizes its quest on turn one when available.
- **Behavior tracking**　New saves enable local adaptation by default. Statistics cover attacks on the opposing hero when a trade is available, turns ending with at least four friendly minions, and the use of high-health Taunt minions.
- **Decision adjustments**　Frequent direct attacks increase the weight assigned to health and defense. Recent observations carry more weight as earlier ones lose influence.

The game stores only aggregate behavioral statistics on the device. Adaptation changes how the AI weighs its options while keeping the built-in model’s parameters fixed.

---

Blizzard Entertainment and the respective rights holders own the original game, card illustrations, characters and text. Do not repost, mirror, repackage or distribute the project, resources or installers. See the [rights notice](NOTICE.md#english).
