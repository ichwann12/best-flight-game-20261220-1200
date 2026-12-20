# Aurora Mail Run

[![make.fun competition](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/ichwann12/best-flight-game-20261220-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/ichwann12/best-flight-game-20261220-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

A night-mail flight game for the browser. Pilot an orange biplane up a snow
fjord under aurora ribbons, thread twelve glowing mail rings between the pine
ridges, pass the lamplit village of Fjordhamn and the Aurora Light lighthouse,
then land the mail sack at Northlight Strip before fuel, hull or the clock
run out.

## Play

Serve the `game/` folder with any static HTTP server and open `index.html`:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

No build step, no network requests, no libraries: plain canvas 2.5D with
generated WebAudio engine, wind, chimes and a music-box theme.

## Controls

- Arrow keys / WASD — pitch and bank
- Shift / Ctrl — throttle up / down
- Mouse — steer toward the pointer
- P pause · R restart · M mute · H help

Stall below 52 knots, fuel burn at full throttle, combo scoring for centred
rings, soft-crash respawns, and a greased-landing bonus turn the sortie into
decisions. The lit panel carries airspeed, artificial horizon, altimeter,
compass and climb gauges plus a mail chart of the whole fjord.

## Layout

- `game/index.html` — the page
- `game/src/world.js` — seeded fjord terrain, course, forest, village
- `game/src/flight.js` — flight physics, stall, rings, landing
- `game/src/render.js` — chase camera, aurora sky, terrain mesh, rings, runway
- `game/src/biplane.js` — the aircraft
- `game/src/hud.js` — instruments, minimap, menus
- `game/src/audio.js` — generated sound
- `game/src/shots.js` — deterministic screenshot poses (`?shot=1..4`)
- `main.ts` — hands `game/` and `screenshots/` in with a dossier

SPDX-License-Identifier: MIT
