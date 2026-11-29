// TUMBLEWORKS — configuration: world size, physics tuning, tool budgets,
// colours and level-independent constants. One place for every magic number
// so the engine, the builder and the renderer agree on them.
export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const GRAVITY = 980;
export const AIR_DRAG = 0.999;
export const SOLVER_ITERATIONS = 10;
export const WORLD = { left: 0, right: 1280, top: -400, bottom: 760 };

// How far a stick may stretch (fraction of its rest length) before it snaps.
export const BREAK_STRAIN = {
  wood: 0.22,
  rope: 0.55,
  crate: 0.18,
  weld: Infinity,
  orb: Infinity,
};

// Plank / part geometry.
export const PART = {
  plankMin: 50,
  plankMax: 280,
  plankThick: 12,
  boxSize: 48,
  ballRadius: 15,
  wheelRadius: 26,
  ropeLinks: 7,
  ropeLinkMax: 34,
  orbRadius: 18,
};

// Motor wheels: a wheel with a built-in drive. `speed` is the top speed in
// px/s the motor steers toward while its tyre touches a surface; `accel`
// is how hard it steers each step (fraction of the gap to target speed).
// Tuned so a loaded cart (box + Orb aboard) can climb the Long Haul ramp
// and launch off the crest instead of stalling and rolling back down.
export const MOTOR = { speed: 360, accel: 0.5, radius: 26 };

// Bomb.
export const BOMB = { radius: 150, power: 900, breakRadius: 130 };

// Colours: warm workshop palette — wood, rope, iron, paint.
export const COLORS = {
  skyTop: '#7ec8f7',
  skyMid: '#bfe6fb',
  skyBottom: '#ffe9b8',
  sun: '#ffd94d',
  hillFar: '#9ccb8f',
  hillNear: '#6faf6a',
  dirt: '#8a5a33',
  dirtDark: '#6e4525',
  grass: '#58b368',
  grassLight: '#7ed07f',
  wood: '#b07a3e',
  woodDark: '#8a5c2a',
  woodLight: '#d29a55',
  crate: '#c98f4a',
  crateDark: '#a06e33',
  rope: '#d8c49a',
  iron: '#5b6b7a',
  ironDark: '#3d4a57',
  ballRed: '#e4572e',
  ballBlue: '#2e86e4',
  ballGreen: '#3fae5a',
  ballYellow: '#f2c230',
  wheel: '#2f3542',
  wheelHub: '#d8dee9',
  orb: '#ffcf3f',
  orbGlow: 'rgba(255, 207, 63, 0.45)',
  beacon: '#ff5d73',
  ghost: 'rgba(255, 255, 255, 0.55)',
  text: '#22303c',
};

// Tool order in the toolbar (keys 1..9).
export const TOOLS = [
  { id: 'plank', label: 'Plank', key: '1', hint: 'Drag to lay a beam' },
  { id: 'box', label: 'Crate', key: '2', hint: 'Click to drop a crate' },
  { id: 'ball', label: 'Ball', key: '3', hint: 'Click to drop a ball' },
  { id: 'wheel', label: 'Wheel', key: '4', hint: 'Click to drop a wheel' },
  { id: 'motor', label: 'Motor', key: '0', hint: 'Click to drop a motor wheel — it drives! A/D steers, click a motor to flip it' },
  { id: 'rope', label: 'Rope', key: '5', hint: 'Drag to string a rope' },
  { id: 'weld', label: 'Weld', key: '6', hint: 'Click two parts to pin them' },
  { id: 'bomb', label: 'Bomb', key: '7', hint: 'Click to blast it apart' },
  { id: 'erase', label: 'Erase', key: '8', hint: 'Click a part to remove it' },
  { id: 'grab', label: 'Grab', key: '9', hint: 'Drag a part to move it' },
];

export const BEST_KEY = 'tumbleworks-best-v1';
export const SOUND_KEY = 'tumbleworks-sound-v1';
