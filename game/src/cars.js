// Amberline GP — the cars: their state, the arcade driving model, and
// car-to-car bumps. One job: how a car moves, drifts, slows on the grass
// and scrapes the barrier. The race logic (laps, positions) lives in main.js.

import { PHYSICS, TRACK } from './config.js';
import { nearestIndex, lateralOffset, track, wrapIndex } from './track.js';

export const CAR_LENGTH = 46;
export const CAR_WIDTH = 24;

/** A fresh car on the grid: `def` is its CARS/RIVALS entry, `slot` its grid row. */
export function makeCar(def, slot, startIndex, startSide) {
  // Grid slots stack two abreast behind the line, rearmost first. The car
  // is placed from the centreline point that far behind the line, so on a
  // bend the slot follows the road instead of sliding off it.
  const back = Math.floor(slot / 2) * 62 + 20;
  const backSamples = Math.round(back / (track.length / track.count));
  const gridIndex = startIndex - backSamples;
  const p = track.points[wrapIndex(gridIndex)];
  const nx = -Math.sin(p.heading);
  const ny = Math.cos(p.heading);
  const side = (slot % 2 === 0 ? -1 : 1) * startSide;
  return {
    def,
    name: def.name,
    x: p.x + nx * side,
    y: p.y + ny * side,
    heading: p.heading,
    // Velocity is stored as forward speed plus a sideways slip speed, so a
    // drift is a real slide the tyres have to scrub off.
    speed: 0,
    slip: 0,
    steer: 0,
    throttle: 0,
    braking: false,
    drifting: false,
    offTrack: false,
    scraping: false,
    index: wrapIndex(gridIndex),
    unwrapped: gridIndex,
    lineOffset: def.offset ?? 0,
    progress: 0,
    lap: 0,
    finished: false,
    finishTime: 0,
    lapTimes: [],
    lapStart: 0,
    smoke: 0,
    spin: 0,
    skidCount: 0,
  };
}

/** Wrap an angle difference into [-PI, PI]. */
export function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

/**
 * One physics step. `drive` is { steer: -1..1, throttle: 0..1, brake: bool }.
 * Returns nothing; the car is mutated in place.
 */
export function stepCar(car, drive, dt) {
  const def = car.def;
  const topSpeed = def.topSpeed ?? 620;
  const grip = def.grip ?? 1;

  // --- longitudinal: engine, brake, reverse, drag ---
  if (drive.brake) {
    car.speed -= PHYSICS.brake * dt;
    if (car.speed < 0) car.speed = Math.max(car.speed, -PHYSICS.reverseMax);
  } else if (drive.throttle > 0) {
    const pull = PHYSICS.accel * def.accel * drive.throttle * Math.max(0, 1 - car.speed / (topSpeed * 1.04));
    car.speed += pull * dt;
  } else {
    car.speed -= car.speed * 0.35 * dt;
  }
  if (!drive.brake && car.speed < 0) car.speed = Math.min(0, car.speed + PHYSICS.brake * dt);

  // --- steering: lightens with speed, and a hard steer at speed drifts ---
  const speedAbs = Math.abs(car.speed);
  const steerRange = PHYSICS.steerAtRest + (PHYSICS.steerAtTop - PHYSICS.steerAtRest) * Math.min(1, speedAbs / topSpeed);
  const wantDrift = Math.abs(drive.steer) > 0.72 && speedAbs > 330 && car.speed > 0;
  car.drifting = wantDrift;
  const turn = drive.steer * steerRange * (car.speed >= 0 ? 1 : -1);
  car.heading += turn * dt * Math.min(1, 0.35 + speedAbs / 300);
  car.steer = drive.steer;

  // --- slip: steering shoves the rear sideways; grip scrubs it off ---
  car.slip += -turn * speedAbs * 0.55 * dt;
  const gripNow = (wantDrift ? PHYSICS.driftGrip : PHYSICS.lateralGrip) * grip;
  car.slip -= car.slip * Math.min(1, gripNow * dt);
  if (wantDrift) car.speed -= car.speed * PHYSICS.driftDrag * dt;

  // --- integrate ---
  const fx = Math.cos(car.heading);
  const fy = Math.sin(car.heading);
  const sx = -fy;
  const sy = fx;
  car.x += (fx * car.speed + sx * car.slip) * dt;
  car.y += (fy * car.speed + sy * car.slip) * dt;

  // --- track: where the car is, and what the surface does to it ---
  const near = nearestIndex(car.x, car.y, car.index);
  car.index = near.index;
  const side = lateralOffset(car.x, car.y, car.index);
  car.offTrack = Math.abs(side) > TRACK.grassAt;
  if (car.offTrack) {
    car.speed -= car.speed * PHYSICS.grassDrag * dt;
    car.slip -= car.slip * 1.5 * dt;
  }
  // Barrier: push the car back onto the asphalt and kill the outward speed.
  car.scraping = Math.abs(side) > TRACK.wallAt;
  if (car.scraping) {
    const p = track.points[car.index];
    const nx = -Math.sin(p.heading);
    const ny = Math.cos(p.heading);
    const over = Math.abs(side) - TRACK.wallAt;
    const sign = side > 0 ? 1 : -1;
    car.x -= nx * sign * over;
    car.y -= ny * sign * over;
    const outward = (fx * car.speed + sx * car.slip) * nx * sign + (fy * car.speed + sy * car.slip) * ny * sign;
    if (outward > 0) {
      const kill = outward * 0.9;
      car.speed -= fx * nx * sign * kill + fy * ny * sign * kill;
      car.slip -= sx * nx * sign * kill + sy * ny * sign * kill;
    }
    car.speed *= 1 - 0.4 * dt;
  }

  // --- progress along the loop, unwrapped so laps count ---
  const prev = car.unwrapped;
  let step = car.index - (((prev % track.count) + track.count) % track.count);
  if (step > track.count / 2) step -= track.count;
  if (step < -track.count / 2) step += track.count;
  car.unwrapped = prev + step;
  car.progress = car.unwrapped * (track.length / track.count);
}

/** Soft circle bumps between cars: push apart and trade a little speed. */
export function collideCars(cars) {
  for (let i = 0; i < cars.length; i += 1) {
    for (let j = i + 1; j < cars.length; j += 1) {
      const a = cars[i];
      const b = cars[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = 44;
      if (dist === 0 || dist >= min) continue;
      const push = (min - dist) / 2;
      const nx = dx / dist;
      const ny = dy / dist;
      a.x -= nx * push;
      a.y -= ny * push;
      b.x += nx * push;
      b.y += ny * push;
      const along = (b.speed - a.speed) * 0.12;
      a.speed += along;
      b.speed -= along;
      a.slip += 12;
      b.slip -= 12;
    }
  }
}
