# Development and tests

[Home](../README.en.md) · [简体中文](development.md) · **English** · [Local build](install.en.md#local)

## Project map

| Files | Purpose |
| --- | --- |
| `index.html` | Offline pack launcher, screenshot gallery and local build shortcut via `OpenStone.local.js`. |
| `源码/constructed-ui.js`, `源码/constructed.css` | Standard and Wild decks, card details, sideboards and the match menu. |
| `源码/traditional-match.js`, `源码/traditional-engine.js` | Same-format opponents, saved matches, deck setup and sideboards. |
| `源码/constructed-rules.js`, `源码/constructed-more.js` | Class effects and chained actions. |
| `源码/engine.js`, `源码/compile-engine.cjs`, `源码/model/` | Match rules, local catalogs and the opponent model. |
| `源码/bg/` | Battlegrounds recruitment, powers, combat, bots and rendering. |
| `源码/assemble.cjs` | Generates `App/index.html` and a separate test page with saves disabled. |
| `OpenStone.xcodeproj`, `App/`, `android/` | Both native hosts use the same local game page. |

## Checks without game resources

Run these from the repository root. The first command checks the Git index for private inputs, broken documentation links and unexpected screenshots. The remaining commands test packaging and parse the assembled model. GitHub Actions also checks the other JavaScript sources.

```sh
python3 scripts/check.py
python3 -m unittest discover -s tests -p 'test_*.py'
node -e "new Function(require('./源码/model/embed.cjs'))"
```

The `源码/model/net.js` template requires feature and weight substitution. Review screenshots and rights before updating their paths and SHA-256 values in `.gitignore` and `scripts/check.py`. Keep game assets and build outputs local.

<a id="data"></a>
## Local data

If you have a complete matching dataset, run `python3 scripts/prepare.py personal`. See [prepare.py](../scripts/prepare.py) for the required inputs. Review `源码/exp-all.js` as executable code. Back up local data and signing files separately and preserve ignored files when cleaning a workspace.

The import scripts check each dataset separately in the project's `本机资料/` directory, then `~/Desktop/OpenStone/本机资料/`, then the older `~/Desktop/` layout. Keep `炉石/`, `标准/`, `炉石狂野/`, `炉石ALL/` and `炉石冒险/` under `本机资料/`. The older Standard name `炉石标准/` also works. An explicit parent limits the search to that directory and these layouts beneath it.

To regenerate the data, back up your current inputs and prepare the following files.

- The original base directory with `catalog.json`, `compat.json`, `draftdata.json`, `handbook.json` and `art-bounds.json`. Keep this separate from the merged 2.0 catalog.
- Matching Simplified Chinese card JSON, FFmpeg and a folder containing `标准/` and `炉石狂野/`. Each needs the gallery HTML, card CSV, traits directory and framed card images.
- The full original `App/Cards/` tree, interface files and effects. The import scripts process catalogs and decks. Supply interface images separately.

```sh
python3 scripts/rebuild-catalog.py --arena "$BASE_DATA" --cards "$ZH_CN_JSON" --desktop "$SETS"
python3 scripts/prepare-constructed.py "$SETS"
python3 scripts/collection-data.py --cards "$ZH_CN_JSON" --collection "$SETS/炉石ALL"
python3 scripts/prepare.py personal
```

Set `BASE_DATA` to the original base directory, `ZH_CN_JSON` to the card JSON file and `SETS` to the parent folder of both galleries. For example, run `SETS="$PWD/本机资料"` from the project root. The second command validates deck sizes and E.T.C. band membership.

The collection import uses the framed prints, card CSV and trait files in `炉石ALL/`. Keep the generated catalog when updating. It preserves the numeric identifiers in existing saves. Regenerate effect designs after importing new cards.

## Optional battle effects and voices

Run `python3 scripts/prepare.py personal` to embed any matching `源码/stage-data.json`, `源码/stage-design.json` and `源码/entrance-voices.json` files you already have. Back these up separately. Git excludes them.

`scripts/stage-cues.json` maps card IDs and triggers to storyboards and durations. The game draws each action at runtime. Legendary minions without a matching storyboard use actions and props selected from their illustrations in `源码/stage-poses.js`. In a complete personal build, run `node scripts/build-theatre.cjs` to create the offline `动画预览.html` viewer. Comparing a scene with a local GIF requires an optional `源码/private/references.json` mapping.

To regenerate motion profiles, supply the viewer index and tables in each mode’s `动画/` folder, plus `stage-probes.ndjson` and `field-measures.json` under `源码/private/`. These measurements are local inputs. Set `SETS` to the parent folder of `炉石/`, `标准/` and `炉石狂野/`, then run the following commands in order.

```sh
python3 scripts/prepare-motion.py --root "$SETS"
python3 scripts/design-effects.py
python3 scripts/prepare.py personal
```

For separate voice recordings you have permission to use, point `VOICES` to their folder and run `python3 scripts/import-voices.py --desktop "$SETS" --voices "$VOICES" --update`. If nothing matches, the current voice bank stays intact.

Use a complete local build with motion profiles, Python Playwright and Chrome to check cast timing, transparency, edge summons, area coverage and hand layout after buffs.

```sh
python3 tests/motion.py
python3 tests/effects.py
python3 tests/panorama.py
python3 tests/support.py
python3 源码/qa/live-stats.py
```

## Local regression tests

After building locally, use Node.js 24 for the rule checks. The browser test also requires Python Playwright and an installed copy of Google Chrome.

```sh
node 源码/qa/deckbook.cjs
node 源码/qa/collection-powers.cjs
node 源码/qa/standard-spells.cjs
node 源码/qa/rival-plan.cjs
node 源码/qa/collection-effects.cjs --all
node 源码/qa/constructed.cjs
node 源码/qa/constructed-classes.cjs
node 源码/qa/constructed-synergies.cjs
node 源码/qa/constructed-effects.cjs
node 源码/qa/constructed.cjs --ai
node 源码/bg/test-core.cjs
node 源码/bg/sim.cjs 10
python3 tests/hand.py
python3 tests/constructed.py
```

- Verify 33 opponent decks in each format and three per class. Check that both players see the correct three band members, including after copying or restoring. Keep Zilliax modules separate.
- On a landscape phone, check scrolling, switching formats, inspecting cards, cancelling drags, conceding, saving and resuming. Add migration tests before changing storage keys.
- For Battlegrounds, check purchases, positioning, combat and final placement. Verify device performance and signed installation separately.

Additional [opponent tests](../源码/qa/ai/README.md) are documented in Chinese.

## Export a personal pack

Run this only on a trusted, complete local build. The destination must be new and outside `App/`.

```sh
python3 scripts/export-pack.py ~/Desktop/OpenStone-2.2.ospack
```

The exporter packages the assembled game page and images under `App/Cards/`. It writes a matching size and manifest SHA-256 to `design/pack-pin.js`. Review the build before updating the pin. Keep the pack private. Import checks the manifest and each 8 MiB block. Every launch verifies the game page before execution. To test a clean checkout with Playwright and Chrome, run `python3 tests/portable.py ~/Desktop/OpenStone-2.2.ospack`.
