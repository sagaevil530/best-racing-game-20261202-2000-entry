// Amberline GP — rendering: the track, the cars, the smoke and skid marks,
// and every screen (title, countdown, race HUD, results) on one canvas.
// One job: draw the current state. It never changes the state.

import { VIEW, TRACK, CARS, KMH_PER_PX } from './config.js';
import { track, wrapIndex } from './track.js';
import { CAR_LENGTH, CAR_WIDTH } from './cars.js';
import { mulberry32, range } from './random.js';

// --- static decoration, placed once from a fixed seed so it never moves ---
const decorRng = mulberry32(20261202);
const TREES = [];
for (let i = 0; i < 170; i += 1) {
  const x = range(decorRng, 80, 3120);
  const y = range(decorRng, 80, 2120);
  let clear = true;
  for (let s = 0; s < track.count; s += 6) {
    const p = track.points[s];
    if ((p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) < 190 * 190) { clear = false; break; }
  }
  if (clear) TREES.push({ x, y, r: range(decorRng, 14, 26), shade: decorRng() });
}
// Red/white curb segments where the road bends hard.
const CURBS = [];
for (let i = 0; i < track.count; i += 4) {
  if (track.points[i].curve > 0.0011) CURBS.push(i);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function strokeCentreline(ctx, width, color) {
  ctx.beginPath();
  for (let i = 0; i <= track.count; i += 1) {
    const p = track.points[i % track.count];
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** The world: grass, asphalt, edge lines, curbs, the chequered start line. */
function drawWorld(ctx, cam) {
  // Grass with mowing stripes.
  ctx.fillStyle = '#3f9e4d';
  ctx.fillRect(cam.x, cam.y, VIEW.width, VIEW.height);
  ctx.fillStyle = '#379146';
  const stripe = 260;
  const first = Math.floor(cam.x / stripe) * stripe;
  for (let x = first; x < cam.x + VIEW.width; x += stripe) {
    if ((Math.floor(x / stripe) % 2) === 0) ctx.fillRect(x, cam.y, stripe, VIEW.height);
  }
  // Asphalt, then its edge lines and centre dashes.
  strokeCentreline(ctx, TRACK.width, '#3a3d44');
  strokeCentreline(ctx, TRACK.width - 14, '#43464e');
  strokeCentreline(ctx, TRACK.width - 4, 'rgba(255,255,255,0.85)');
  ctx.setLineDash([26, 34]);
  strokeCentreline(ctx, 3, 'rgba(255,255,255,0.5)');
  ctx.setLineDash([]);
  // Curbs on the bends, alternating red and white.
  for (let k = 0; k < CURBS.length; k += 1) {
    const i = CURBS[k];
    const p = track.points[i];
    const nx = -Math.sin(p.heading);
    const ny = Math.cos(p.heading);
    ctx.fillStyle = k % 2 === 0 ? '#e23b3b' : '#f2f2f2';
    ctx.fillRect(p.x + nx * (TRACK.width / 2 - 4) - 4, p.y + ny * (TRACK.width / 2 - 4) - 4, 8, 8);
    ctx.fillRect(p.x - nx * (TRACK.width / 2 - 4) - 4, p.y - ny * (TRACK.width / 2 - 4) - 4, 8, 8);
  }
  // Chequered start/finish line across the road at sample 0: a white band,
  // then black squares in a 2-by-8 checker.
  const s = track.points[0];
  const nx = -Math.sin(s.heading);
  const ny = Math.cos(s.heading);
  const fx = Math.cos(s.heading);
  const fy = Math.sin(s.heading);
  ctx.fillStyle = '#f2f2f2';
  ctx.fillRect(s.x - fx * 7 - nx * (TRACK.width / 2), s.y - fy * 7 - ny * (TRACK.width / 2), 14, TRACK.width);
  ctx.fillStyle = '#111111';
  const cell = TRACK.width / 8;
  for (let r = 0; r < 2; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      if ((r + c) % 2 === 0) continue;
      const cx = s.x + fx * (-7 + r * 7) + nx * (-TRACK.width / 2 + c * cell);
      const cy = s.y + fy * (-7 + r * 7) + ny * (-TRACK.width / 2 + c * cell);
      ctx.fillRect(cx, cy, 7, cell);
    }
  }
  // Trees, only the ones on screen.
  for (const t of TREES) {
    if (t.x < cam.x - 40 || t.x > cam.x + VIEW.width + 40 || t.y < cam.y - 40 || t.y > cam.y + VIEW.height + 40) continue;
    ctx.fillStyle = t.shade > 0.5 ? '#2c7a35' : '#256b2e';
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3aa844';
    ctx.beginPath();
    ctx.arc(t.x - t.r * 0.25, t.y - t.r * 0.25, t.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  // Grandstand beside the start straight.
  const g = track.points[10];
  const gx = -Math.sin(g.heading);
  const gy = Math.cos(g.heading);
  ctx.fillStyle = '#8d97a8';
  ctx.fillRect(g.x + gx * 170 - 130, g.y + gy * 170 - 26, 260, 52);
  ctx.fillStyle = '#5d6675';
  for (let r = 0; r < 3; r += 1) ctx.fillRect(g.x + gx * 170 - 120, g.y + gy * 170 - 20 + r * 16, 240, 9);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('AMBERLINE', g.x + gx * 170, g.y + gy * 170 - 36);
}

function drawSkids(ctx, marks) {
  ctx.lineCap = 'round';
  for (const m of marks) {
    ctx.strokeStyle = `rgba(20,20,22,${m.life * 0.55})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(m.x1, m.y1);
    ctx.lineTo(m.x2, m.y2);
    ctx.stroke();
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    if (p.kind === 'smoke') {
      ctx.fillStyle = `rgba(235,235,235,${p.life * 0.5})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1.6 - p.life * 0.6), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = `rgba(255,200,60,${p.life})`;
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
  }
}

/** One car, drawn from above: silhouette, roof, number, lights. */
function drawCar(ctx, car, isPlayer) {
  const def = car.def;
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.heading);
  if (isPlayer) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, -CAR_LENGTH / 2 + 3, -CAR_WIDTH / 2 + 4, CAR_LENGTH, CAR_WIDTH, 9);
  ctx.fill();
  // Body: nose and tail widths come from the car's silhouette.
  const noseW = CAR_WIDTH * (def.tail ?? 0.85);
  const tailW = CAR_WIDTH * (def.nose ?? 1);
  ctx.fillStyle = def.dark;
  ctx.beginPath();
  ctx.moveTo(-CAR_LENGTH / 2, -tailW / 2);
  ctx.lineTo(CAR_LENGTH / 2 - 8, -noseW / 2);
  ctx.quadraticCurveTo(CAR_LENGTH / 2 + 2, 0, CAR_LENGTH / 2 - 8, noseW / 2);
  ctx.lineTo(-CAR_LENGTH / 2, tailW / 2);
  ctx.quadraticCurveTo(-CAR_LENGTH / 2 - 4, 0, -CAR_LENGTH / 2, -tailW / 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.moveTo(-CAR_LENGTH / 2 + 2, -tailW / 2 + 2);
  ctx.lineTo(CAR_LENGTH / 2 - 9, -noseW / 2 + 2);
  ctx.quadraticCurveTo(CAR_LENGTH / 2, 0, CAR_LENGTH / 2 - 9, noseW / 2 - 2);
  ctx.lineTo(-CAR_LENGTH / 2 + 2, tailW / 2 - 2);
  ctx.quadraticCurveTo(-CAR_LENGTH / 2 - 2, 0, -CAR_LENGTH / 2 + 2, -tailW / 2 + 2);
  ctx.closePath();
  ctx.fill();
  // Roof and windshield.
  ctx.fillStyle = def.roof;
  roundRect(ctx, -8, -CAR_WIDTH / 2 + 5, 18, CAR_WIDTH - 10, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(20,28,40,0.85)';
  roundRect(ctx, 8, -CAR_WIDTH / 2 + 6, 7, CAR_WIDTH - 12, 3);
  ctx.fill();
  // Rear wing for the long-nosed Kite.
  if (def.id === 'kite') {
    ctx.fillStyle = def.dark;
    ctx.fillRect(-CAR_LENGTH / 2 - 2, -CAR_WIDTH / 2 - 1, 5, CAR_WIDTH + 2);
  }
  // Brake lights.
  if (car.braking) {
    ctx.fillStyle = '#ff2a1e';
    ctx.fillRect(-CAR_LENGTH / 2 - 1, -CAR_WIDTH / 2 + 3, 3, 5);
    ctx.fillRect(-CAR_LENGTH / 2 - 1, CAR_WIDTH / 2 - 8, 3, 5);
  }
  ctx.restore();
}

function fmtTime(t) {
  if (!Number.isFinite(t) || t <= 0) return '--:--.--';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,14,20,0.72)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

/** The race HUD: lap, position, times, speed and minimap — all off the road. */
function drawHUD(ctx, state) {
  const player = state.player;
  const lap = Math.min(TRACK.laps, Math.max(1, Math.floor(player.unwrapped / track.count) + 1));
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  panel(ctx, 14, 12, 250, 64);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`LAP ${lap}/${TRACK.laps}`, 28, 40);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(`BEST ${fmtTime(state.bestLap)}`, 28, 62);
  panel(ctx, 284, 12, 250, 64);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(fmtTime(state.raceTime), 298, 40);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#9fe8ff';
  ctx.fillText(`LAST ${fmtTime(state.lastLap)}`, 298, 62);
  panel(ctx, VIEW.width - 190, 12, 176, 64);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`P${state.position}`, VIEW.width - 102, 44);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(`OF ${state.cars.length}`, VIEW.width - 102, 64);
  ctx.textAlign = 'left';
  // Speed, big, bottom right.
  const kmh = Math.round(Math.abs(player.speed) * KMH_PER_PX);
  panel(ctx, VIEW.width - 210, VIEW.height - 96, 196, 82);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText(String(kmh), VIEW.width - 58, VIEW.height - 36);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('km/h', VIEW.width - 24, VIEW.height - 36);
  ctx.textAlign = 'left';
  // Minimap, bottom left: the whole track at a glance.
  const mw = 220;
  const mh = 132;
  const mx = 14;
  const my = VIEW.height - mh - 14;
  panel(ctx, mx, my, mw, mh);
  const sx = mw / 3200;
  const sy = mh / 2200;
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= track.count; i += 16) {
    const p = track.points[i % track.count];
    const px = mx + p.x * sx;
    const py = my + p.y * sy;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  for (const car of state.cars) {
    ctx.fillStyle = car === player ? '#ffffff' : car.def.color;
    ctx.beginPath();
    ctx.arc(mx + car.x * sx, my + car.y * sy, car === player ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Centre flash message (GO!, FINAL LAP, position gained).
  if (state.message && state.now < state.message.until) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillText(state.message.text, VIEW.width / 2 + 3, 158);
    ctx.fillStyle = state.message.color ?? '#ffffff';
    ctx.fillText(state.message.text, VIEW.width / 2, 155);
    ctx.textAlign = 'left';
  }
  // Off-track warning.
  if (player.offTrack && state.screen === 'race') {
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = '#ffb02e';
    ctx.fillText('OFF TRACK — GRASS SLOWS YOU DOWN', VIEW.width / 2, VIEW.height - 120);
    ctx.textAlign = 'left';
  }
  // Speed lines at the screen edge when flat out.
  if (Math.abs(player.speed) > 560 && state.screen === 'race') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const y = ((state.now * 900 + i * 173) % (VIEW.height + 120)) - 60;
      ctx.beginPath();
      ctx.moveTo(6, y);
      ctx.lineTo(46, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(VIEW.width - 6, VIEW.height - y);
      ctx.lineTo(VIEW.width - 46, VIEW.height - y);
      ctx.stroke();
    }
  }
}

function drawCountdown(ctx, state) {
  const lit = 3 - Math.floor(state.countdown);
  ctx.fillStyle = 'rgba(8,10,14,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (let i = 0; i < 3; i += 1) {
    const x = VIEW.width / 2 - 110 + i * 110;
    ctx.fillStyle = '#20242c';
    ctx.beginPath();
    ctx.arc(x, 220, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < lit ? '#ff2a1e' : '#3a3f47';
    ctx.beginPath();
    ctx.arc(x, 220, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(state.countdown > 0 ? 'GET READY' : 'GO!', VIEW.width / 2, 320);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = '#cfd6de';
  ctx.fillText('Hold UP / W to launch — brake late, drift the hairpin', VIEW.width / 2, 352);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, state) {
  ctx.fillStyle = '#10151d';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // A ribbon of the track behind the title.
  ctx.strokeStyle = '#2c313a';
  ctx.lineWidth = 46;
  ctx.beginPath();
  ctx.moveTo(-40, 560);
  ctx.bezierCurveTo(300, 420, 700, 640, 1000, 500);
  ctx.bezierCurveTo(1150, 440, 1250, 520, 1340, 470);
  ctx.stroke();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 22]);
  ctx.beginPath();
  ctx.moveTo(-40, 560);
  ctx.bezierCurveTo(300, 420, 700, 640, 1000, 500);
  ctx.bezierCurveTo(1150, 440, 1250, 520, 1340, 470);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('AMBERLINE GP', VIEW.width / 2, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('3 LAPS · 6 CARS · ONE HAIRPIN THAT BITES', VIEW.width / 2, 192);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#9fb0c3';
  ctx.fillText('A top-down arcade racer. Brake early, drift the hairpin, keep the pack close.', VIEW.width / 2, 220);
  // Car cards.
  const cw = 250;
  const ch = 150;
  const gap = 30;
  const total = cw * 3 + gap * 2;
  const x0 = (VIEW.width - total) / 2;
  state.carCards = [];
  for (let i = 0; i < CARS.length; i += 1) {
    const car = CARS[i];
    const x = x0 + i * (cw + gap);
    const y = 258;
    const sel = state.selectedCar === i;
    ctx.fillStyle = sel ? 'rgba(255,210,62,0.16)' : 'rgba(255,255,255,0.06)';
    roundRect(ctx, x, y, cw, ch, 12);
    ctx.fill();
    ctx.strokeStyle = sel ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = sel ? 3 : 1.5;
    ctx.stroke();
    // Car silhouette, drawn big on the card.
    ctx.save();
    ctx.translate(x + cw / 2, y + 62);
    ctx.fillStyle = car.dark;
    roundRect(ctx, -62, -15, 124, 30, 10);
    ctx.fill();
    ctx.fillStyle = car.color;
    roundRect(ctx, -60, -13, 120, 26, 9);
    ctx.fill();
    ctx.fillStyle = car.roof;
    roundRect(ctx, -14, -9, 30, 18, 5);
    ctx.fill();
    ctx.fillStyle = 'rgba(20,28,40,0.85)';
    roundRect(ctx, 16, -8, 12, 16, 3);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(car.name, x + cw / 2, y + 108);
    ctx.font = '15px sans-serif';
    ctx.fillStyle = '#ffd23e';
    ctx.fillText(car.tag, x + cw / 2, y + 132);
    ctx.fillStyle = '#9fb0c3';
    ctx.font = '13px sans-serif';
    ctx.fillText(`Press ${i + 1}`, x + cw / 2, y + 20);
    state.carCards.push({ x, y, w: cw, h: ch, index: i });
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(state.selectedCar === null ? 'PICK YOUR CAR — 1 / 2 / 3 OR CLICK' : 'PRESS ENTER OR CLICK START TO RACE', VIEW.width / 2, 470);
  if (state.selectedCar !== null) {
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 30px sans-serif';
    roundRect(ctx, VIEW.width / 2 - 130, 500, 260, 56, 12);
    ctx.fill();
    ctx.fillStyle = '#10151d';
    ctx.fillText('▶  START RACE', VIEW.width / 2, 537);
    state.startButton = { x: VIEW.width / 2 - 130, y: 500, w: 260, h: 56 };
  }
  ctx.fillStyle = '#9fb0c3';
  ctx.font = '15px sans-serif';
  ctx.fillText('Drive: ↑ / W accelerate · ↓ / S brake · ← → / A D steer · R restart · M mute · P pause', VIEW.width / 2, 610);
  ctx.fillText('Finish 3 laps. The pack rubber-bands to stay close — every overtake counts.', VIEW.width / 2, 636);
  ctx.textAlign = 'left';
}

function drawResults(ctx, state) {
  ctx.fillStyle = 'rgba(8,10,14,0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  const win = state.position === 1;
  ctx.fillStyle = win ? '#ffd23e' : '#ffffff';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText(win ? '🏆 YOU WIN!' : `FINISHED P${state.position}`, VIEW.width / 2, 110);
  ctx.fillStyle = '#cfd6de';
  ctx.font = '20px sans-serif';
  ctx.fillText(`Amberline GP · 3 laps · best lap ${fmtTime(state.bestLap)}`, VIEW.width / 2, 148);
  const rows = state.standings;
  const rh = 44;
  const y0 = 190;
  ctx.font = 'bold 22px sans-serif';
  for (let i = 0; i < rows.length; i += 1) {
    const car = rows[i];
    const y = y0 + i * rh;
    const isPlayer = car === state.player;
    ctx.fillStyle = isPlayer ? 'rgba(255,210,62,0.18)' : 'rgba(255,255,255,0.05)';
    roundRect(ctx, VIEW.width / 2 - 330, y, 660, 36, 8);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = isPlayer ? '#ffd23e' : '#ffffff';
    ctx.fillText(`P${i + 1}`, VIEW.width / 2 - 312, y + 25);
    ctx.fillStyle = car.def.color;
    ctx.fillRect(VIEW.width / 2 - 268, y + 9, 18, 18);
    ctx.fillStyle = isPlayer ? '#ffd23e' : '#ffffff';
    ctx.fillText(car.name, VIEW.width / 2 - 240, y + 25);
    ctx.textAlign = 'right';
    ctx.fillText(car.finished ? fmtTime(car.finishTime) : 'DNF', VIEW.width / 2 + 312, y + 25);
    ctx.textAlign = 'center';
  }
  ctx.fillStyle = '#9fb0c3';
  ctx.font = '17px sans-serif';
  ctx.fillText('Press R to race again · T for the title screen', VIEW.width / 2, y0 + rows.length * rh + 40);
  ctx.textAlign = 'left';
}

/** Draw one frame of the game into `ctx`. */
export function render(ctx, state) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (state.screen === 'title') {
    drawTitle(ctx, state);
    return;
  }
  const player = state.player;
  const camX = Math.max(0, Math.min(3200 - VIEW.width, player.x - VIEW.width / 2));
  const camY = Math.max(0, Math.min(2200 - VIEW.height, player.y - VIEW.height / 2));
  ctx.save();
  ctx.translate(-camX, -camY);
  drawWorld(ctx, { x: camX, y: camY });
  drawSkids(ctx, state.skidMarks);
  // Cars, furthest first so the pack overlaps correctly.
  const sorted = [...state.cars].sort((a, b) => a.y - b.y);
  for (const car of sorted) drawCar(ctx, car, car === player);
  drawParticles(ctx, state.particles);
  ctx.restore();
  if (state.screen === 'countdown') drawCountdown(ctx, state);
  if (state.screen === 'race' || state.screen === 'results' || state.screen === 'countdown') drawHUD(ctx, state);
  if (state.screen === 'results') drawResults(ctx, state);
  if (state.paused) {
    ctx.fillStyle = 'rgba(8,10,14,0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 48px sans-serif';
    ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2);
    ctx.font = '18px sans-serif';
    ctx.fillText('Press P to resume', VIEW.width / 2, VIEW.height / 2 + 36);
    ctx.textAlign = 'left';
  }
}
