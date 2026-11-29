// TUMBLEWORKS levels: three contraptions to build, each with its own goal.
// A level is terrain (static segments), a start for the golden orb, a goal,
// and a parts budget — the budget is what turns free play into a puzzle.
import { PART } from './config.js';

function ground(x1, y1, x2, y2) {
  return { x1, y1, x2, y2 };
}

export const LEVELS = [
  {
    id: 'gap',
    name: '1 · The Gap',
    goal: 'beacon',
    title: 'Bridge the Gap',
    hint: 'Lay planks across the canyon and roll the Orb into the Beacon. Ropes help — a bridge that sags still holds.',
    terrain: [
      ground(-40, 640, 430, 640),
      ground(430, 640, 470, 700),
      ground(470, 700, 810, 700),
      ground(810, 700, 850, 640),
      ground(850, 640, 1320, 640),
    ],
    orbStart: { x: 180, y: 600 },
    beacon: { x: 1150, y: 596, r: 46 },
    budget: { plank: 10, box: 3, ball: 2, wheel: 1, motor: 1, rope: 2, bomb: 2 },
    par: 6,
  },
  {
    id: 'tower',
    name: '2 · High Rise',
    goal: 'height',
    title: 'Touch the Star Line',
    hint: 'Stack crates and beams into a tower that reaches the star line and stands there for 3 seconds. Weld joints to keep it stiff — but welds cost nothing and breaks cost everything.',
    terrain: [ground(-40, 640, 1320, 640)],
    orbStart: { x: 640, y: 600 },
    starLine: 220,
    budget: { plank: 14, box: 6, ball: 1, wheel: 0, motor: 0, rope: 2, bomb: 2 },
    par: 10,
  },
  {
    id: 'haul',
    name: '3 · Long Haul',
    goal: 'distance',
    title: 'Fling It Far',
    hint: 'Build a cart or a launcher on the ramp and send the Orb as far right as you can. Motor wheels drive — weld them to a cart and hold A / D to steer. A good launch beats a big pile.',
    terrain: [
      ground(-40, 640, 240, 640),
      ground(240, 640, 420, 560),
      ground(420, 560, 1320, 640),
    ],
    orbStart: { x: 300, y: 520 },
    markers: [300, 500, 700, 900, 1100],
    budget: { plank: 8, box: 2, ball: 1, wheel: 2, motor: 2, rope: 1, bomb: 2 },
    par: 5,
  },
  {
    id: 'motor',
    name: '4 · Motor Valley',
    goal: 'beacon',
    title: 'Drive It Home',
    hint: 'Build a motor cart, load the Orb aboard, and drive it up the hill, over the gap and into the Beacon. Motors drive on their own — hold A / D to steer, click a motor with the Motor tool to flip it.',
    terrain: [
      ground(-40, 640, 320, 640),
      ground(320, 640, 520, 560),
      ground(520, 560, 560, 560),
      ground(760, 640, 1320, 640),
    ],
    orbStart: { x: 150, y: 600 },
    beacon: { x: 1150, y: 596, r: 46 },
    budget: { plank: 8, box: 2, ball: 1, wheel: 1, motor: 2, rope: 1, bomb: 2 },
    par: 6,
  },
];

/** Stars for a finished level: 1 for finishing, +1 under par, +1 with no breaks. */
export function starsFor(level, usedParts, brokeAny) {
  let stars = 1;
  if (usedParts <= level.par) stars += 1;
  if (!brokeAny) stars += 1;
  return stars;
}

/** Best distance the orb has reached in the Long Haul level. */
export function distanceOf(orb) {
  return Math.max(0, Math.round(orb.points[0].x - 300));
}
