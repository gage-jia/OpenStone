# Development and testing

[Home](../README.en.md) · [简体中文](development.md) · **English** · [Installation](install.en.md)

## Source map

| Path | Responsibility |
| --- | --- |
| `index.html` | Full game launcher. Opens the main menu after a local build and links to Beacon Practice and displays build instructions in a fresh checkout. |
| `practice.html` | Standalone Beacon Practice, three lanes, eight original cards, bilingual UI, saves and input |
| `app.webmanifest`, `sw.js` | Home Screen entry point and offline cache for practice |
| `App/OpenStone.swift`, `OpenStone.xcodeproj/` | Native iOS host, local navigation, haptics and mirrored saves |
| `android/app/src/main/` | Android WebView, local resource mapping and haptics |
| `源码/engine.js`, `源码/compile-engine.cjs` | Personal arena rules and assembly |
| `源码/model/`, `源码/rival-worker.js` | Offline evaluation and background decisions |
| `源码/bg/` | Battlegrounds recruitment, combat, bots and presentation |
| `源码/touch.js`, `源码/motion.js` | Pointer tracking, release targeting and animation timing |
| `源码/exp-motion.js`, `源码/spell-force.js` | Battlecry accents, spell paths and impacts |
| `scripts/`, `tests/`, `源码/qa/` | Packaging, index checks, practice and personal regressions |

The iOS host and full Android game use the generated `App/index.html`. The Android practice APK packages `practice.html` directly. Edit the full game’s sources before assembling it with Node.js. The next build overwrites `App/index.html`.

## Clean checkout

```sh
python3 scripts/check.py
python3 -m unittest discover -s tests -p 'test_*.py'
node --check sw.js
python3 scripts/prepare.py practice
python3 scripts/prepare.py site
```

The `practice` target prepares `practice.html` as `App/index.html` for iOS. The `site` target exports the same example as `dist/practice-web/index.html` with only the manifest, icons and service worker. GitHub Actions packages the practice APK and this web export. Keep the repository root and full game off web servers.

The index check validates file types, relative documentation links and icon sizes, and looks for some sensitive values. It cannot certify rights. The exporter derives a cache version from the site contents. The first launch requires a connection. Close old pages and reopen to pick up an update.

Use a separate Python environment for the optional browser tests.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium webkit firefox
python3 tests/practice.py --browser chromium
python3 tests/practice.py --browser webkit
python3 tests/practice.py --browser firefox
python3 tests/offline.py
```

## Personal workspace

Use only compatible local inputs you have permission to use and whose origins you can verify. There is no resource downloader. See `INPUTS` in `scripts/prepare.py`. The local image, effect and tavern trees under `App/Cards/` are also required. Catalogs, reference material, the numeral font, backgrounds and effect data stay local. Treat `源码/exp-all.js` as executable source. Review it before building.

Keep a separate private backup. Checking out Git history cannot restore these inputs. Avoid commands that delete ignored files in a personal workspace.

The personal build uses Node.js 24 and Python 3.9 or newer. Desktop interaction tests also require WebKit and an installed Google Chrome.

```sh
python3 scripts/prepare.py personal
node 源码/qa/brain.cjs
node 源码/qa/exp-highlight.cjs
node 源码/qa/exp-assembly.cjs
python3 tests/personal.py
python3 源码/qa/lobby.py
python3 源码/qa/attack-release.py
python3 源码/qa/attack-aim.py
python3 源码/qa/input-chain.py
python3 源码/qa/hand-continuity.py
python3 源码/qa/hand-off.py
python3 源码/qa/rival-settings.py
python3 源码/qa/slide-aim.py
python3 源码/qa/death-reflow.py
python3 源码/qa/battlegrounds.py
python3 源码/qa/battlecry-impact.py
python3 源码/qa/frame-release.py
```

## Build 19 checks

- The Arena timing values live in `rivalTiming` in `源码/battle.js`. Decision-making overlaps a 360 ms interval. Opponent animations use a 0.72 duration scale with a 350 ms aiming cue. Verify pause, save and resume with both legacy speed settings. The Battlegrounds preference stays separate.
- Test picking up a card during inspection, canceling a drag while folding the hand, playing one of several identical cards, and switching the active player. Check the displayed stats when an attack triggers a buff.
- The six images under `docs/screenshots/` are documentation captures. They are excluded from practice packages. When replacing a screenshot, review its contents and rights, then update its exact SHA-256 entry in `scripts/check.py`. Keep the general media exclusion in place.

## Animation checks

1. Evaluate conditional battlecries before removing the card from hand. Passive references and effect summons must not produce rarity accents.
2. Check that targeted battlecries can launch during the landing rebound. Preserve the full arrival and flight durations and confirm that each hit resolves once. Keep spell impacts close to the target so numbers remain legible.
3. Compare an ordinary lethal attack with and without another attack queued. Watch neighboring minions slide while fragments are still visible. Aim at a moving target and check the reticle, release position and actual recipient of damage.
4. Open the hand during a play or draw. Play cards already in hand and cancel the next drag. Verify mana, hand order, unit counts, input availability and disposal of temporary layers. Browser callback spacing measures scheduling in that test. Measure device presentation separately.

Cover save migrations with tests. Legacy storage keys preserve existing progress. Device signing details belong in the ignored local configuration.
