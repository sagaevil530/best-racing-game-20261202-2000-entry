// Amberline GP — the rival drivers and the screenshot autopilot.
// One job: decide throttle, brake and steering for a car that is not the
// player's, by aiming at the racing line and braking for the corner ahead.
// The same brain drives the player in screenshot mode.

import { RACE } from './config.js';
import { pointAhead, cornerSpeed, track } from './track.js';
import { angleDiff } from './cars.js';

/**
 * Drive `car` toward its racing line. `playerProgress` is the player's
 * distance along the loop, used for rubber-banding so the field stays
 * close: an AI car behind the player runs a touch faster, one ahead a
 * touch slower. Returns { steer, throttle, brake }.
 */
export function driveAI(car, playerProgress) {
  const def = car.def;
  const topSpeed = def.topSpeed ?? 620;
  const speed = Math.abs(car.speed);

  // Aim at a point ahead on the car's own line (its offset from centre).
  const lookSamples = Math.max(6, Math.round((speed * 0.5) / (track.length / track.count)));
  const target = pointAhead(car.index, lookSamples, car.lineOffset ?? 0);
  const wantHeading = Math.atan2(target.y - car.y, target.x - car.x);
  const turn = angleDiff(wantHeading, car.heading);
  const steer = Math.max(-1, Math.min(1, turn * 2.2));

  // Slow for the sharpest corner in the next stretch of road.
  let sharpest = 0;
  for (let k = 4; k <= lookSamples + 18; k += 6) {
    const idx = (car.index + k) % track.count;
    sharpest = Math.max(sharpest, track.points[idx].curve);
  }
  let targetSpeed = Math.min(topSpeed, cornerSpeed(sharpest, def.grip ?? 1));

  // Rubber-band against the player so the race never strings out.
  if (playerProgress !== null) {
    const gap = playerProgress - car.progress;
    const band = Math.max(-1, Math.min(1, gap / RACE.rubberBandMetres)) * RACE.rubberBandMax;
    targetSpeed *= 1 + band;
  }

  // Ease off instead of slamming the brakes when only a little over.
  const brake = speed > targetSpeed * 1.06;
  const throttle = brake ? 0 : speed < targetSpeed ? 1 : 0.55;
  return { steer, throttle, brake };
}

/**
 * The autopilot used for staged screenshots: the same AI brain, driving
 * the player's car from the racing line so the frame is a real race.
 */
export function driveAutopilot(car, playerProgress) {
  return driveAI(car, playerProgress);
}
