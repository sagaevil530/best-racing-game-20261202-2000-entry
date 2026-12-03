// Amberline GP — the race: grid, countdown, laps, positions, timing and
// the smoke and skid marks a race leaves behind. One job: the rules of a
// race. The live loop in main.js and the screenshot staging in shots.js
// both step the same race, so a staged frame is a real race.

import { CARS, RIVALS, TRACK, RACE } from './config.js';
import { track } from './track.js';
import { makeCar, stepCar, collideCars } from './cars.js';
import { driveAI } from './ai.js';

const STEP = 1 / 60;

/** A fresh race: the player starts at the back of a six-car grid. */
export function createRace(selectedCar) {
  const startIndex = 0;
  const cars = [];
  for (let i = 0; i < RIVALS.length; i += 1) {
    cars.push(makeCar(RIVALS[i], i, startIndex, 30));
  }
  const player = makeCar(CARS[selectedCar], RIVALS.length, startIndex, 30);
  cars.push(player);
  return {
    screen: 'countdown',
    countdown: RACE.countdownSeconds,
    raceTime: 0,
    now: 0,
    cars,
    player,
    position: cars.length,
    standings: [...cars],
    particles: [],
    skidMarks: [],
    message: null,
    bestLap: 0,
    lastLap: 0,
    paused: false,
    resultsAt: 0,
    over: false,
  };
}

function flash(state, text, color, seconds) {
  state.message = { text, color: color ?? '#ffffff', until: state.now + seconds };
}

/** Rank cars: finishers by time, then the rest by distance travelled. */
export function raceStandings(cars) {
  return [...cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
}

function noteLap(state, car) {
  const lap = Math.floor(car.unwrapped / track.count);
  if (lap <= car.lap) return;
  const time = state.raceTime - car.lapStart;
  car.lapTimes.push(time);
  car.lapStart = state.raceTime;
  car.lap = lap;
  if (car === state.player) {
    state.lastLap = time;
    if (state.bestLap === 0 || time < state.bestLap) state.bestLap = time;
    if (lap < TRACK.laps) flash(state, lap === TRACK.laps - 1 ? 'FINAL LAP!' : `LAP ${lap + 1}`, '#ffd23e', 1.6);
  }
  if (lap >= TRACK.laps && !car.finished) {
    car.finished = true;
    car.finishTime = state.raceTime;
    if (car === state.player) {
      state.resultsAt = state.raceTime + 6;
      flash(state, 'FINISH!', '#ffd23e', 2);
    }
  }
}

function spawnSmoke(state, car) {
  const fx = Math.cos(car.heading);
  const fy = Math.sin(car.heading);
  const bx = car.x - fx * 20;
  const by = car.y - fy * 20;
  for (const side of [-1, 1]) {
    state.particles.push({
      kind: 'smoke',
      x: bx - fy * side * 10 + (Math.random() - 0.5) * 8,
      y: by + fx * side * 10 + (Math.random() - 0.5) * 8,
      size: 12 + Math.random() * 9,
      life: 1,
    });
  }
  const rearX = car.x - fx * 20;
  const rearY = car.y - fy * 20;
  const prev = car.lastSkid;
  if (prev) {
    for (const side of [-1, 1]) {
      state.skidMarks.push({
        x1: prev.x - fy * side * 9,
        y1: prev.y + fx * side * 9,
        x2: rearX - fy * side * 9,
        y2: rearY + fx * side * 9,
        life: 1,
      });
    }
    car.skidCount += 2;
  }
  car.lastSkid = { x: rearX, y: rearY };
  if (state.skidMarks.length > 900) state.skidMarks.splice(0, state.skidMarks.length - 900);
}

function spawnSparks(state, car) {
  state.particles.push({
    kind: 'spark',
    x: car.x + (Math.random() - 0.5) * 30,
    y: car.y + (Math.random() - 0.5) * 30,
    size: 3,
    life: 1,
  });
}

/**
 * One fixed step of the race. `playerDrive` is { steer, throttle, brake };
 * it is ignored until the lights go out. `audio` may be null (screenshots).
 */
export function stepRace(state, playerDrive, audio) {
  if (state.paused) return;
  state.now += STEP;
  if (state.screen === 'countdown') {
    state.countdown -= STEP;
    if (state.countdown <= 0) {
      state.screen = 'race';
      state.countdown = 0;
      flash(state, 'GO!', '#7ee081', 1.2);
    }
    return;
  }
  if (state.screen !== 'race') return;
  state.raceTime += STEP;
  const racing = state.countdown === 0;
  for (const car of state.cars) {
    if (car.finished) {
      // A finished car coasts on, driven by its AI, out of the way.
      stepCar(car, driveAI(car, null), STEP);
      continue;
    }
    const drive = car === state.player
      ? (racing ? playerDrive : { steer: 0, throttle: 0, brake: true })
      : driveAI(car, state.player.progress);
    stepCar(car, drive, STEP);
    if (car.drifting) spawnSmoke(state, car);
    else car.lastSkid = null;
    if (car.scraping && Math.random() < 0.5) spawnSparks(state, car);
    noteLap(state, car);
  }
  collideCars(state.cars);
  state.standings = raceStandings(state.cars);
  const before = state.position;
  state.position = state.standings.indexOf(state.player) + 1;
  if (state.position < before && state.raceTime > 2) {
    flash(state, `P${state.position}!`, '#7ee081', 1.0);
  }
  // Particles age; skid marks fade slowly.
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.life -= STEP * (p.kind === 'smoke' ? 0.9 : 3);
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (const m of state.skidMarks) m.life -= STEP * 0.02;
  if (state.player.finished && (state.raceTime >= state.resultsAt || state.cars.every((c) => c.finished))) {
    state.screen = 'results';
    state.over = true;
    if (audio) audio.fanfare();
  }
  if (audio) audio.engine(Math.abs(state.player.speed) / state.player.def.topSpeed, state.player.drifting, state.player.offTrack);
}
