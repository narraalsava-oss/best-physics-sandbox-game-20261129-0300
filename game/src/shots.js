// TUMBLEWORKS screenshot scenes behind ?shot=cover|collapse|toolbar|build.
// Each one builds a real scene with the same builder and physics the player
// uses, then steps the world forward a fixed number of steps, so the frame
// is what a short game really looks like and the same seed always gives the
// same frame. The toolbar is DOM, so it shows in the page screenshot too.
import { STEP } from './config.js';
import { explode, makeBall, makeBox, makePlank, makeRope, makeWheel, pinPoint, stepWorld, weldPoints } from './physics.js';
import { burstConfetti, burstDust, burstSplinters, burstSparks, stepParticles } from './particles.js';

/** Step the world `seconds` forward, updating particles too. */
function runFor(game, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const snapped = stepWorld(game.world, STEP);
    for (const s of snapped) burstSplinters(game.particles, s.x, s.y, 6);
    stepParticles(game.particles, STEP);
  }
}

/**
 * A suspension bridge across the Gap: three planks bolted to the cliff edges
 * and hung from two ropes fixed to the cliff tops. Returns the deck joints.
 */
function suspensionBridge(game) {
  const bodies = [];
  for (let i = 0; i < 3; i += 1) {
    const t0 = i / 3;
    const t1 = (i + 1) / 3;
    bodies.push(makePlank(game.world, 430 + 420 * t0, 636, 430 + 420 * t1, 636));
  }
  for (let i = 0; i < bodies.length - 1; i += 1) {
    weldPoints(game.world, bodies[i].points[1], bodies[i + 1].points[0]);
  }
  // Bolt the deck ends to the cliffs so the bridge holds.
  pinPoint(bodies[0].points[0]);
  pinPoint(bodies[2].points[1]);
  // Ropes from the cliff tops down to the deck joints.
  const ropeL = makeRope(game.world, 440, 540, 570, 630, 5);
  const ropeR = makeRope(game.world, 840, 540, 710, 630, 5);
  pinPoint(ropeL.points[0]);
  pinPoint(ropeR.points[0]);
  weldPoints(game.world, ropeL.points[ropeL.points.length - 1], bodies[1].points[0]);
  weldPoints(game.world, ropeR.points[ropeR.points.length - 1], bodies[1].points[1]);
  return bodies;
}

/** A stack of crates standing on the ground at (x, groundY), dead level. */
function stackCrates(game, x, groundY, count) {
  const bodies = [];
  for (let i = 0; i < count; i += 1) {
    bodies.push(makeBox(game.world, x, groundY - 24 - i * 49, 48, 0));
  }
  return bodies;
}

/** Give a point a velocity (px offset per step). */
function shove(point, vx, vy = 0) {
  point.px = point.x - vx;
  point.py = point.y - vy;
}

/** Cover: a bridge across the Gap with the Orb rolling over it, a wheel and a ball in motion. */
function stageCover(game) {
  suspensionBridge(game);
  stackCrates(game, 1010, 640, 2);
  const wheel = makeWheel(game.world, 250, 612, 26);
  shove(wheel.points[0], 3.5);
  const ball = makeBall(game.world, 640, 380, 15, '#2e86e4');
  shove(ball.points[0], 1.5, 0);
  // The Orb rolls right across the deck.
  const orb = game.orb;
  orb.points[0].x = 480;
  orb.points[0].y = 614;
  shove(orb.points[0], 5);
  runFor(game, 1.9);
  burstDust(game.particles, 640, 620, 10);
}

/** Collapse: a tall tower on the left plateau, bombed at its base. */
function stageCollapse(game) {
  game.loadLevel(0);
  // A tower of crates and beams on solid ground, leaning slightly right.
  // The base is blown out from under it, so it crumples in place — the
  // debris stays on the plateau, in full view, mid-fall.
  const tower = [];
  for (let i = 0; i < 4; i += 1) {
    tower.push(makeBox(game.world, 300 + i * 8, 640 - 24 - i * 49, 48, 0));
  }
  const beam = makePlank(game.world, 240, 640 - 4 * 49 - 14, 370, 640 - 4 * 49 - 26);
  tower.push(beam);
  const top = makeBall(game.world, 330, 640 - 4 * 49 - 62, 15, '#f2c230');
  tower.push(top);
  stackCrates(game, 1000, 640, 2);
  const orb = game.orb;
  orb.points[0].x = 150;
  orb.points[0].y = 620;
  shove(orb.points[0], 2);
  // Blow the base out: the tower crumples straight down.
  explode(game.world, 300, 625, 120, 550);
  burstSparks(game.particles, 300, 625, 20);
  burstDust(game.particles, 300, 625, 12);
  runFor(game, 1.0);
}

/** Toolbar: the Gap level with a plank ghost mid-drag and the Plank tool armed. */
function stageToolbar(game) {
  suspensionBridge(game);
  stackCrates(game, 1010, 640, 2);
  const wheel = makeWheel(game.world, 300, 612, 26);
  shove(wheel.points[0], 2);
  game.builder.tool = 'plank';
  game.builder.dragStart = { x: 300, y: 520 };
  game.builder.dragNow = { x: 560, y: 470 };
  runFor(game, 0.4);
}

/** Build: a welded cart launches off the ramp with the Orb aboard, mid-flight. */
function stageBuild(game) {
  game.loadLevel(2);
  const cart = makeBox(game.world, 330, 500, 48, 0);
  const w1 = makeWheel(game.world, 312, 540, 26);
  const w2 = makeWheel(game.world, 348, 540, 26);
  weldPoints(game.world, cart.points[3], w1.points[0]);
  weldPoints(game.world, cart.points[2], w2.points[0]);
  makePlank(game.world, 300, 470, 360, 470);
  const orb = game.orb;
  orb.points[0].x = 330;
  orb.points[0].y = 452;
  orb.points[0].px = 330;
  orb.points[0].py = 452;
  // Shove the whole cart down the ramp.
  for (const p of [...cart.points, ...w1.points, ...w2.points, ...orb.points]) {
    shove(p, 7, 2);
  }
  runFor(game, 1.15);
  burstDust(game.particles, 420, 560, 8);
}

/**
 * Set the game to the named scene and return the overlay label to show.
 * Any other name is the cover.
 */
export function stageShot(name, game) {
  game.startPlay();
  if (name === 'collapse') {
    stageCollapse(game);
    return 'The tower gives way…';
  }
  if (name === 'toolbar') {
    game.loadLevel(0);
    stageToolbar(game);
    return 'Drag to lay a beam';
  }
  if (name === 'build') {
    stageBuild(game);
    return 'The cart flies!';
  }
  game.loadLevel(0);
  stageCover(game);
  return 'Roll the Orb to the Beacon';
}
