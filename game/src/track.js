// Amberline GP — the track: a closed Catmull-Rom loop sampled into a
// centreline, with helpers to find where a car is on it, how far along it
// has travelled, and how sharp the road ahead is. One job: track geometry.

import { TRACK_POINTS, TRACK } from './config.js';

/** One point of the sampled centreline: position, heading and distance. */
function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

function buildTrack() {
  const n = TRACK_POINTS.length;
  const count = TRACK.samples;
  const pts = [];
  for (let i = 0; i < count; i += 1) {
    const u = (i / count) * n;
    const seg = Math.floor(u) % n;
    const t = u - Math.floor(u);
    const p0 = TRACK_POINTS[(seg - 1 + n) % n];
    const p1 = TRACK_POINTS[seg];
    const p2 = TRACK_POINTS[(seg + 1) % n];
    const p3 = TRACK_POINTS[(seg + 2) % n];
    const [x, y] = catmullRom(p0, p1, p2, p3, t);
    pts.push({ x, y, heading: 0, dist: 0, curve: 0 });
  }
  // Headings and cumulative distance along the loop.
  let total = 0;
  for (let i = 0; i < count; i += 1) {
    const a = pts[i];
    const b = pts[(i + 1) % count];
    a.heading = Math.atan2(b.y - a.y, b.x - a.x);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const segLen = Math.hypot(dx, dy);
    a.dist = total;
    total += segLen;
  }
  // Curvature at each sample: how much the heading turns over the next
  // stretch of road. The AI brakes for it; the renderer paints curbs on it.
  for (let i = 0; i < count; i += 1) {
    const ahead = pts[(i + 24) % count];
    let dh = ahead.heading - pts[i].heading;
    while (dh > Math.PI) dh -= 2 * Math.PI;
    while (dh < -Math.PI) dh += 2 * Math.PI;
    const run = Math.max(1, ahead.dist - pts[i].dist + (ahead.dist < pts[i].dist ? total : 0));
    pts[i].curve = Math.abs(dh) / run;
  }
  return { points: pts, length: total, count };
}

export const track = buildTrack();

/** Wrap a sample index into [0, count). */
export function wrapIndex(i) {
  const n = track.count;
  return ((i % n) + n) % n;
}

/**
 * The centreline sample nearest to (x, y), searching a window around the
 * caller's last known index so the search stays cheap and never jumps
 * across the loop to a parallel stretch of road.
 */
export function nearestIndex(x, y, hint) {
  const window = 48;
  let best = wrapIndex(hint);
  let bestD = Infinity;
  for (let k = -window; k <= window; k += 1) {
    const i = wrapIndex(hint + k);
    const p = track.points[i];
    const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return { index: best, distSq: bestD };
}

/** Signed sideways distance from the centreline at sample `index`. */
export function lateralOffset(x, y, index) {
  const p = track.points[wrapIndex(index)];
  const nx = -Math.sin(p.heading);
  const ny = Math.cos(p.heading);
  return (x - p.x) * nx + (y - p.y) * ny;
}

/** A point `ahead` samples past `index`, pushed `side` px off the line. */
export function pointAhead(index, ahead, side) {
  const p = track.points[wrapIndex(index + ahead)];
  const nx = -Math.sin(p.heading);
  const ny = Math.cos(p.heading);
  return { x: p.x + nx * side, y: p.y + ny * side, heading: p.heading };
}

/** The target speed for a corner of this curvature, from the grip limit. */
export function cornerSpeed(curve, grip) {
  if (curve < 0.0004) return Infinity;
  return Math.sqrt((1500 * grip) / curve);
}

/** Distance along the loop, in px, for a sample index. */
export function distanceAt(index) {
  return track.points[wrapIndex(index)].dist;
}
