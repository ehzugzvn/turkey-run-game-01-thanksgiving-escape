# Great Thanksgiving Escape — a turkey escape game

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/ehzugzvn/turkey-run-game-01-thanksgiving-escape/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/ehzugzvn/turkey-run-game-01-thanksgiving-escape/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

Entry for [make.fun bounty turkey-run-game-01](https://make.fun/bounty/turkey-run-game-01):
make the best turkey escape game.

## The game

Thanksgiving dinner is on the table — and YOU are the main course. Sneak the
turkey from the coop, across a top-down farmyard, to the FOREST GATE without
the farmer catching you.

- **Stealth, not speed:** the farmer patrols fixed routes with a vision cone.
  Inside a cone the SPOTTED meter fills (faster the closer you are); break
  line of sight behind a hay bale and it drains. A full meter means caught.
- **The farmer thinks:** when he loses you he searches your last seen spot,
  then scratches his head, looks the wrong way, and goes back to patrol.
- **Dash between cover:** Shift or click for a short sprint (with cooldown).
- **Hazards:** the OVEN glows hot in front of the kitchen — crossing its ring
  costs a life. The CARVING KNIFE sweeps back and forth along the kitchen
  table. Corn is worth 50 points a cob.
- **Three stages:** the yard gets harder as you cross it — more farmers join
  the patrol, cones get longer, the knife sweeps faster.
- **Complete game:** title screen, HUD (score, distance-to-gate progress bar,
  lives, spotted meter, dash status), CAUGHT and ESCAPED end screens, restart
  from either. Synthesized Web Audio sounds (gobble, alarm, fanfare, a little
  harvest tune) — M mutes. No network, no files: all art is drawn in canvas
  code, all sound is synthesized.

## Controls

- **WASD / Arrow keys** — sneak around
- **Shift / Click** — dash (toward the click, or in your move direction)
- **Enter / Space / Click** — start, restart
- **M** — mute

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Deterministic screenshots: `?shot=title|play|caught|escaped&seed=1`.

## Tech

Vanilla JavaScript + Canvas 2D, no libraries, no network requests. Fixed
60 Hz timestep, seeded deterministic world layout (the same seed deals the
same yard), AABB / circle collision, one clear job per file:

- `game/src/config.js` — all tuning constants and the autumn palette
- `game/src/random.js` — seeded deterministic RNG
- `game/src/input.js` — keyboard + mouse, just-pressed edges
- `game/src/turkey.js` — player movement, dash, cover checks
- `game/src/farmer.js` — patrols, vision cones, chase / search / confused
- `game/src/hazards.js` — the yard, oven, carving knife, corn, gate
- `game/src/audio.js` — Web Audio synth sounds + mute
- `game/src/render.js` — all drawing: yard, turkey, farmer, HUD, screens
- `game/src/shots.js` — deterministic `?shot=` states
- `game/src/game.js` — state machine, fixed-timestep loop, collisions
- `game/src/main.js` — bootstrap
