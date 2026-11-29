// TUMBLEWORKS screenshot scenes behind ?shot=cover|collapse|toolbar|build.
// Each one builds a real scene with the same builder and physics the player
// uses, then steps the world forward a fixed number of steps, so the frame
// is what a short game really looks like and the same seed always gives the
// same frame. The toolbar is DOM, so it shows in the page screenshot too.
//
// Revision (v2): the scenes now star the MOTOR — a motor cart driving
// across the bridge (cover), a motor wheel rolling clear of a demolition
// (collapse), the full 10-tool toolbar with a plank ghost (toolbar), and a
// motor cart launching off the Long Haul ramp mid-flight (build).
import { STEP } from './config.js';
import { explode, makeBall, makeBox, makeMotor, makePlank, makeRope, makeWheel, pinPoint, stepWorld, weldPoints } from './physics.js';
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

/**
 * A motor cart: a crate body with two motor wheels welded to its bottom
 * corners. It drives under its own power — the machine the revision adds.
 */
function motorCart(game, x, y) {
  const cart = makeBox(game.world, x, y, 48, 0);
  const m1 = makeMotor(game.world, x - 18, y + 40, 26);
  const m2 = makeMotor(game.world, x + 18, y + 40, 26);
  weldPoints(game.world, cart.points[3], m1.points[0]);
  weldPoints(game.world, cart.points[2], m2.points[0]);
  return { cart, m1, m2 };
}

/** Give a point a velocity (px offset per step). */
function shove(point, vx, vy = 0) {
  point.px = point.x - vx;
  point.py = point.y - vy;
}

/**
 * Load the Orb onto a motor cart and weld it to the cart's top corner, the
 * way a player straps cargo down: it stays aboard while the cart drives,
 * climbs and flies, so the scene reads as a vehicle carrying its load.
 */
function loadOrbOntoCart(game, cart, x, y) {
  const orb = game.orb;
  orb.points[0].x = x;
  orb.points[0].y = y;
  orb.points[0].px = x;
  orb.points[0].py = y;
  weldPoints(game.world, orb.points[0], cart.points[0]);
  return orb;
}

/**
 * Cover: a motor cart drives the Orb across the suspension bridge, a wheel
 * and a ball rolling alongside, dust kicking up at the tyres.
 */
function stageCover(game) {
  suspensionBridge(game);
  stackCrates(game, 1010, 640, 2);
  const wheel = makeWheel(game.world, 250, 612, 26);
  shove(wheel.points[0], 3.5);
  const ball = makeBall(game.world, 640, 380, 15, '#2e86e4');
  shove(ball.points[0], 1.5, 0);
  // The motor cart rolls onto the bridge with the Orb strapped aboard.
  const { cart, m1, m2 } = motorCart(game, 520, 545);
  const orb = loadOrbOntoCart(game, cart, 520, 498);
  shove(orb.points[0], 2, 0);
  runFor(game, 1.3);
  burstDust(game.particles, 560, 620, 12);
  burstDust(game.particles, m1.points[0].x, m1.points[0].y + 22, 6);
  burstDust(game.particles, m2.points[0].x, m2.points[0].y + 22, 6);
}

/**
 * Collapse: a tall tower of crates and beams on the left plateau, bombed at
 * its base — it crumples in place, debris mid-air — while a motor wheel
 * rolls clear of the blast.
 */
function stageCollapse(game) {
  game.loadLevel(0);
  // A taller tower: five crates, two cross beams, a ball on top.
  const tower = [];
  for (let i = 0; i < 5; i += 1) {
    tower.push(makeBox(game.world, 300 + i * 6, 640 - 24 - i * 49, 48, 0));
  }
  const beam1 = makePlank(game.world, 240, 640 - 5 * 49 - 14, 380, 640 - 5 * 49 - 26);
  tower.push(beam1);
  const beam2 = makePlank(game.world, 250, 640 - 5 * 49 - 60, 370, 640 - 5 * 49 - 48);
  tower.push(beam2);
  const top = makeBall(game.world, 330, 640 - 5 * 49 - 96, 15, '#f2c230');
  tower.push(top);
  stackCrates(game, 1000, 640, 2);
  // A motor wheel near the blast, driving left, away from it — it stays on
  // the plateau and in frame while the tower comes down.
  const motor = makeMotor(game.world, 420, 612, 26);
  motor.drive = -1;
  shove(motor.points[0], -3, -1);
  const orb = game.orb;
  orb.points[0].x = 150;
  orb.points[0].y = 620;
  shove(orb.points[0], 2);
  // Blow the base out: the tower crumples straight down.
  explode(game.world, 300, 625, 130, 650);
  burstSparks(game.particles, 300, 625, 26);
  burstDust(game.particles, 300, 625, 16);
  burstSplinters(game.particles, 300, 560, 14);
  // Catch it early, while the crates are still tumbling in the air.
  runFor(game, 0.7);
  burstSplinters(game.particles, 320, 520, 12);
  burstSparks(game.particles, 300, 580, 10);
  burstDust(game.particles, 420, 620, 8);
}

/**
 * Toolbar: the Gap level with a plank ghost mid-drag, the motor cart
 * driving on the left plateau, and the full 10-tool toolbar on show.
 */
function stageToolbar(game) {
  suspensionBridge(game);
  stackCrates(game, 1010, 640, 2);
  const wheel = makeWheel(game.world, 300, 612, 26);
  shove(wheel.points[0], 2);
  // A motor cart driving on the left plateau, Orb strapped aboard. It sits
  // with its wheels resting on the ground (not sunk into it) so it rolls
  // off cleanly instead of jolting.
  const { cart } = motorCart(game, 150, 570);
  const orb = loadOrbOntoCart(game, cart, 150, 528);
  shove(orb.points[0], 2, 0);
  game.builder.tool = 'plank';
  game.builder.dragStart = { x: 300, y: 520 };
  game.builder.dragNow = { x: 560, y: 470 };
  runFor(game, 0.35);
  burstDust(game.particles, 170, 620, 6);
}

/**
 * Build: a motor cart launches off the Long Haul ramp with the Orb aboard,
 * mid-flight over the distance markers.
 */
function stageBuild(game) {
  game.loadLevel(2);
  // The motor cart starts on the ramp itself (as in v1): it is already
  // past the flat-to-ramp transition, so the box never slams the slope —
  // it drives up, crests, and launches. Caught mid-flight over the markers.
  const { cart, m1, m2 } = motorCart(game, 330, 500);
  const orb = loadOrbOntoCart(game, cart, 330, 452);
  // Shove the whole cart up the ramp; the motors keep it driving.
  for (const p of [...cart.points, ...m1.points, ...m2.points, ...orb.points]) {
    shove(p, 6, 1);
  }
  runFor(game, 1.55);
  burstDust(game.particles, 420, 560, 10);
  burstDust(game.particles, m1.points[0].x, m1.points[0].y + 22, 5);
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
    return 'Drag to lay a beam — motors drive on their own';
  }
  if (name === 'build') {
    stageBuild(game);
    return 'The motor cart flies!';
  }
  game.loadLevel(0);
  stageCover(game);
  return 'Roll the Orb to the Beacon — motors drive it home';
}
