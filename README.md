# Amberline GP

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/sagaevil530/best-racing-game-20261202-2000-entry/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/sagaevil530/best-racing-game-20261202-2000-entry/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

A top-down arcade racer for the make.fun **best-racing-game-20261202-2000** bounty ($100 USDC, entries close 2026-12-03T20:00:00Z).

## The game

**Amberline GP** — 3 laps, 6 cars, one hairpin that bites. A closed circuit with a long start straight, a sweeping right-hander, a fast top straight, a tight hairpin and an S-curve back to the line. Pick one of three cars that drive differently — the balanced Vesper GT, the loose top-speed Kite RS, or the grippy Bulwark — then fight through five AI rivals whose pace rubber-bands to keep the pack close for the whole race.

- **Complete race**: lap counter, position, race/best/last lap times, speed readout, minimap, chequered finish line, results table.
- **Feel**: drift with tyre smoke and skid marks, barrier scrapes with sparks, speed lines at full throttle, a 3-2-1 light start, engine and skid sounds (WebAudio synth, no audio files).
- **Controls**: ↑/W accelerate, ↓/S brake, ←→/A/D steer, R restart, P pause, M mute, T title. Mouse works on the title screen too.
- **Offline**: static files under `game/`, no build step, no network request.

## Play it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

## Layout

- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`.
- `game/index.html` — the page; `game/src/` — one file per job: `config.js` (tuning), `track.js` (circuit geometry), `cars.js` (driving model), `ai.js` (rival drivers), `race.js` (laps, positions, timing), `render.js` (all drawing), `input.js`, `audio.js`, `shots.js` (staged screenshots), `main.js` (loop + screens).
- `screenshots/` — 4 real renders of the game (`?shot=cover|start|drift|finish` stages them).
- `vendor/makefun-game.ts` — the kit's library, unchanged.

## License

MIT — see [LICENSE](LICENSE).
