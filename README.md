# Shard Salvage

[![Make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/ahmed1813544/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/ahmed1813544/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

A fast, readable arcade game for the [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000) bounty.

You pilot a small salvage tug at the bottom of a neon asteroid field.
Star-shards drift down from above — catch them for points. Mines drift down
too — touching one costs a life. Waves escalate: more shards, faster mines,
shard showers and mine walls with a single safe gap.

**Risk pays.** A mine that slips past the tug by a hair pays a near-miss
bonus, and catching shards in a row without missing one builds a combo
multiplier (up to x5). One rule learned in ten seconds; depth from the
escalating patterns and the risk/reward scoring.

## How to play

- **← →** or **A / D** to steer (the mouse steers too)
- **Space** or **click** to dash — a burst of speed that also pulls nearby shards in
- **P** to pause, **M** to mute, **R** to restart after a run ends
- 3 lives. Catch shards, dodge mines, survive the waves.

## Play it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no network: every script, sound and pixel is a file in
`game/` (sounds are synthesized live with WebAudio, art is drawn on canvas).

## Layout

- `game/index.html` — the page
- `game/src/config.js` — tuning numbers and the palette
- `game/src/rng.js` — seeded random source
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized sound effects (WebAudio, no files)
- `game/src/world.js` — state, spawning, scoring, collisions
- `game/src/render.js` — all canvas drawing: field, tug, HUD, screens
- `game/src/shots.js` — deterministic screenshot states (`?shot=start|play|end`)
- `game/src/main.js` — bootstrap and the frame loop
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output dir and writes `dossier.json` (run with `MAKEFUN_OUTPUT_DIR=out node main.ts`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).
