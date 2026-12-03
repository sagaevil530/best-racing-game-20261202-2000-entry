// Amberline GP — tuning constants: world size, track shape, cars, physics.
// One job: every number the rest of the game reads lives here, so a balance
// change is a one-line edit and no other file holds a magic number.

export const WORLD = { width: 3200, height: 2200 };

export const VIEW = { width: 1280, height: 720 };

// The track's racing line, as control points of a closed Catmull-Rom loop.
// Shape, clockwise from the start straight: a long bottom straight, a
// sweeping right-hander, a fast top straight, a tight hairpin on the left,
// then an S-curve back to the start. Start/finish sits on the bottom straight.
export const TRACK_POINTS = [
  [350, 1850],
  [1100, 1880],
  [1900, 1840],
  [2550, 1720],
  [2850, 1380],
  [2800, 950],
  [2550, 600],
  [2000, 470],
  [1400, 500],
  [850, 430],
  [480, 650],
  [380, 1050],
  [550, 1450],
  [420, 1680],
];

export const TRACK = {
  width: 132,
  samples: 720,
  laps: 3,
  // Half-width of asphalt plus a little; beyond this the car is on the grass.
  grassAt: 66,
  // Beyond this the car is scraping the barrier.
  wallAt: 96,
};

// Displayed speed is the world speed times this, so the readout feels like
// a real grand-tourer (top speed ~ 330 km/h) instead of pixels per second.
export const KMH_PER_PX = 0.5;

export const PHYSICS = {
  // How hard the car pulls, brakes and reverses, in px/s^2.
  accel: 430,
  brake: 950,
  reverseAccel: 300,
  reverseMax: 190,
  // Sideways velocity the tyres scrub off each second on asphalt.
  lateralGrip: 7.5,
  // Same, while drifting: the rear steps out instead of gripping.
  driftGrip: 2.2,
  // Steering is strongest at low speed and lightens as speed rises.
  steerAtRest: 2.6,
  steerAtTop: 1.35,
  // Lateral acceleration a corner can hold before the car must slow down.
  cornerGrip: 1500,
  // Drag on the grass and the extra drag of a drifting car.
  grassDrag: 1.9,
  driftDrag: 0.35,
};

// The three cars the player can pick. Same track, three different drives:
// the Kite is fastest but slides, the Bulwark grips and launches, the
// Vesper sits between them.
export const CARS = [
  {
    id: 'vesper',
    name: 'VESPER GT',
    tag: 'Balanced · the all-rounder',
    color: '#ff5a3c',
    dark: '#a92c17',
    roof: '#ffd23e',
    topSpeed: 640,
    accel: 1.0,
    grip: 1.0,
    // Silhouette: a low wedge coupe.
    nose: 1.0,
    tail: 0.82,
  },
  {
    id: 'kite',
    name: 'KITE RS',
    tag: 'Top speed · loose rear end',
    color: '#2ec5ff',
    dark: '#0f6ea8',
    roof: '#ffffff',
    topSpeed: 705,
    accel: 0.94,
    grip: 0.82,
    // Silhouette: a long-nosed dart.
    nose: 1.18,
    tail: 0.72,
  },
  {
    id: 'bulwark',
    name: 'BULWARK',
    tag: 'Grip · launches off the line',
    color: '#7ee081',
    dark: '#2f7d33',
    roof: '#17301a',
    topSpeed: 590,
    accel: 1.18,
    grip: 1.22,
    // Silhouette: a chunky short-tail hatch.
    nose: 0.86,
    tail: 0.95,
  },
];

// Rivals: five AI drivers, each with a car colour, a racing-line offset and
// a small skill spread so the field stays close for a whole race.
export const RIVALS = [
  { name: 'MARA', color: '#ff9f1c', dark: '#9a5b00', roof: '#3a2a00', skill: 0.99, offset: -34, topSpeed: 640, accel: 1.0, grip: 1.0 },
  { name: 'JUNO', color: '#c77dff', dark: '#6d28a8', roof: '#2a0a44', skill: 0.97, offset: 30, topSpeed: 632, accel: 1.0, grip: 1.0 },
  { name: 'PIKE', color: '#f4f4f4', dark: '#8a8f98', roof: '#22262b', skill: 0.95, offset: -12, topSpeed: 625, accel: 1.0, grip: 1.0 },
  { name: 'ORIN', color: '#ff4d8d', dark: '#a11e55', roof: '#3d0a20', skill: 0.93, offset: 18, topSpeed: 618, accel: 1.0, grip: 1.0 },
  { name: 'SOLA', color: '#ffe14d', dark: '#a8870a', roof: '#4a3a00', skill: 0.91, offset: -44, topSpeed: 610, accel: 1.0, grip: 1.0 },
];

export const RACE = {
  countdownSeconds: 3,
  // Rubber-banding: an AI car this far behind the player gains speed, one
  // this far ahead loses it, so the pack never strings out.
  rubberBandMetres: 900,
  rubberBandMax: 0.07,
};
