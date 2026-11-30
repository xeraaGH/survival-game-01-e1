# Ember Tide — a tidal-island survival game

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/xeraaGH/survival-game-01-e1/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/xeraaGH/survival-game-01-e1/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

Entry for the [make.fun best survival game bounty](https://make.fun/bounty/best-survival-game-20261130-2200).

## The game

You are Mara, keeper of the lighthouse on a tidal island. By day you gather
driftwood, shellfish and stone on the beach; by night the tide rises and the
tide husks crawl ashore, and only firelight burns them back.

- **Gather** driftwood, shellfish, stone and embers — click a node in reach.
- **Craft** at the workbench (E): a signal fire, a storm torch, cooked clams,
  a driftwood palisade. Gathering by day answers what comes by night.
- **Survive the rhythm**: hunger always falls, the night chill drains warmth
  unless you stay in the light, and husks burn out inside firelight.
- **Weather and light**: rain squalls, a sweeping lighthouse beam, a sun/moon
  dial, and a day counter — survive 5 nights and keep the signal fire lit.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network request, no build step.

- **WASD / arrows** — walk
- **Click** — gather a node in reach, or swing the lantern at a husk
- **E** — open the workbench, **1–4** to craft
- **Q** — eat a cooked clam · **T** — light / douse the torch · **R** — restart

## Layout

- `game/` — the playable game, static files only
  - `game/src/config.js` — tuning constants and the palette
  - `game/src/world.js` — the island, the tide, the day/night clock, weather
  - `game/src/entities.js` — the keeper, the tide husks, lantern swings
  - `game/src/crafting.js` — gathering and the workbench recipes
  - `game/src/input.js` — keyboard, mouse, and the camera
  - `game/src/audio.js` — synthesised sounds, no audio files
  - `game/src/render.js` — the island, the light, and the HUD
  - `game/src/shots.js` — deterministic demo states for the screenshots
  - `game/src/main.js` — the game state and the main loop
- `screenshots/` — real renders of the game's own code
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).
