// Amberline GP — staged screenshots. Each shot plays the real race forward
// from a fresh grid with the autopilot driving, then freezes one frame, so
// the screenshots are renders of the game's own code, never composites.
// ?shot=start|cover|drift|finish — any other name stages the cover.

import { TRACK } from './config.js';
import { track, pointAhead } from './track.js';
import { createRace, stepRace } from './race.js';
import { driveAutopilot } from './ai.js';

const STEP = 1 / 60;

/** Run the race forward with the autopilot on the player's car. */
function simulate(race, seconds, stopWhen) {
  const maxSteps = Math.ceil(seconds / STEP);
  for (let i = 0; i < maxSteps; i += 1) {
    stepRace(race, driveAutopilot(race.player, null), null);
    if (stopWhen && stopWhen(race)) break;
    if (race.screen === 'results') break;
  }
  return race;
}

/** Put a car on the road at `index`, `side` px off the line, at `speed`. */
function placeCarAt(car, index, side, speed) {
  const p = pointAhead(index, 0, side);
  car.x = p.x;
  car.y = p.y;
  car.heading = p.heading;
  car.index = index;
  car.unwrapped = index;
  car.speed = speed;
  car.slip = 0;
  car.progress = index * (track.length / track.count);
}

function stageStart() {
  const race = createRace(0);
  // One red light lit, the grid formed, engines about to go.
  race.countdown = 2.35;
  return race;
}

function stageCover() {
  const race = createRace(0);
  race.screen = 'race';
  race.countdown = 0;
  // Lap 2, just past the chequered line and flat out down the straight:
  // the track, the pack, the lap counter, the speed readout and the
  // finish line behind the player, all in one frame.
  simulate(race, 120, (r) => r.player.unwrapped >= 2 * track.count + 40);
  return race;
}

function stageDrift() {
  const race = createRace(0);
  race.screen = 'race';
  race.countdown = 0;
  // The hairpin lives near sample 565; drop the player at its entry with
  // speed, two rivals close behind, and let the autopilot throw it in.
  // Freeze mid-drift, once the player's own skid trail is long enough.
  placeCarAt(race.player, 540, -18, 580);
  placeCarAt(race.cars[0], 512, 22, 500);
  placeCarAt(race.cars[1], 496, -28, 490);
  simulate(race, 5, (r) => r.player.drifting && r.player.skidCount > 24);
  return race;
}

function stageFinish() {
  // A whole autopilot race in the fastest car, to the results table.
  const race = createRace(1);
  race.screen = 'race';
  race.countdown = 0;
  simulate(race, 260, (r) => r.screen === 'results');
  return race;
}

/** Stage the named shot and return the frozen race state to render once. */
export function stageShot(name) {
  if (name === 'start') return stageStart();
  if (name === 'drift') return stageDrift();
  if (name === 'finish') return stageFinish();
  return stageCover();
}

export { TRACK };
