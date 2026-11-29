// TUMBLEWORKS physics — a small Verlet engine written for this game.
// Points carry position and previous position (so velocity is implicit);
// sticks hold two points at a rest distance; bodies group them into parts
// the player recognises (plank, crate, ball, wheel, rope, orb). Collision is
// point-vs-segment (planks and crates are solid edges), circle-vs-circle
// (balls and wheels) and point-vs-terrain. Sticks snap when stretched past
// their strain, which is what makes towers collapse and bridges give way.
import { AIR_DRAG, BREAK_STRAIN, GRAVITY, MOTOR, SOLVER_ITERATIONS, WORLD } from './config.js';

let nextPointId = 1;
let nextBodyId = 1;

export function createWorld() {
  return {
    gravity: GRAVITY,
    time: 0,
    points: [],
    sticks: [],
    bodies: [],
    terrain: [],
    broken: [],
    shake: 0,
    // Drive override for every motor (-1 left, 0 none, +1 right). The
    // player's A/D keys write it; 0 means each motor uses its own drive.
    drive: 0,
  };
}

/** A point with Verlet state. `r` is its collision radius; `invMass` 0 pins it. */
export function addPoint(world, x, y, opts = {}) {
  const point = {
    id: nextPointId,
    x,
    y,
    px: x,
    py: y,
    invMass: opts.invMass ?? 1,
    r: opts.r ?? 0,
    fixed: opts.fixed ?? false,
    body: opts.body ?? null,
  };
  nextPointId += 1;
  world.points.push(point);
  return point;
}

/**
 * A stick between two points. `kind` picks its break strain and whether it
 * is solid (planks and crates), pull-only (ropes sag) or a weld pin.
 */
export function addStick(world, a, b, opts = {}) {
  const kind = opts.kind ?? 'wood';
  const stick = {
    a,
    b,
    rest: opts.rest ?? Math.hypot(b.x - a.x, b.y - a.y),
    kind,
    strength: opts.strength ?? BREAK_STRAIN[kind] ?? 0.25,
    solid: opts.solid ?? (kind === 'wood' || kind === 'crate'),
    pullOnly: kind === 'rope',
    body: opts.body ?? null,
    broken: false,
  };
  world.sticks.push(stick);
  return stick;
}

function addBody(world, kind, points, sticks, data = {}) {
  const body = { id: nextBodyId, kind, points, sticks, ...data };
  nextBodyId += 1;
  for (const point of points) point.body = body;
  for (const stick of sticks) stick.body = body;
  world.bodies.push(body);
  return body;
}

/** A beam between two points; the classic building part. */
export function makePlank(world, x1, y1, x2, y2) {
  const a = addPoint(world, x1, y1, { r: 4 });
  const b = addPoint(world, x2, y2, { r: 4 });
  const stick = addStick(world, a, b, { kind: 'wood' });
  return addBody(world, 'plank', [a, b], [stick], { thick: 12 });
}

/** A square crate: four corners, four edges and two diagonals. */
export function makeBox(world, cx, cy, size, angle = 0) {
  const h = size / 2;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const corners = [
    [-h, -h],
    [h, -h],
    [h, h],
    [-h, h],
  ].map(([dx, dy]) => addPoint(world, cx + dx * cos - dy * sin, cy + dx * sin + dy * cos, { r: 5 }));
  const sticks = [];
  for (let i = 0; i < 4; i += 1) {
    sticks.push(addStick(world, corners[i], corners[(i + 1) % 4], { kind: 'crate' }));
  }
  sticks.push(addStick(world, corners[0], corners[2], { kind: 'crate' }));
  sticks.push(addStick(world, corners[1], corners[3], { kind: 'crate' }));
  return addBody(world, 'box', corners, sticks, { size });
}

/** A bouncy ball: one heavy point with a radius. */
export function makeBall(world, x, y, radius, color = '#e4572e') {
  const point = addPoint(world, x, y, { r: radius, invMass: 0.8 });
  return addBody(world, 'ball', [point], [], { radius, color });
}

/** A wheel: a ball that rolls, drawn with a tyre and spokes. */
export function makeWheel(world, x, y, radius) {
  const point = addPoint(world, x, y, { r: radius, invMass: 0.7 });
  return addBody(world, 'wheel', [point], [], { radius, spin: 0 });
}

/**
 * A motor wheel: a wheel with a built-in drive — the model change that turns
 * this sandbox from passive gravity into actuated machines. While its tyre
 * touches a surface (terrain or a solid part) the motor steers its velocity
 * toward MOTOR.speed in its drive direction, so a cart welded to it rolls
 * under its own power. `drive` is +1 (right) or -1 (left); the player flips
 * it by clicking the motor with the Motor tool, and A/D override it while
 * held. `driving` is set each step so the renderer can show force effects.
 */
export function makeMotor(world, x, y, radius) {
  const point = addPoint(world, x, y, { r: radius, invMass: 0.7 });
  return addBody(world, 'motor', [point], [], { radius, spin: 0, drive: 1, driving: false });
}

/** A rope: a chain of light points that only pulls, never pushes. */
export function makeRope(world, x1, y1, x2, y2, links = 7) {
  const points = [];
  for (let i = 0; i <= links; i += 1) {
    const t = i / links;
    points.push(addPoint(world, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, { r: 2, invMass: 0.6 }));
  }
  const sticks = [];
  for (let i = 0; i < links; i += 1) {
    sticks.push(addStick(world, points[i], points[i + 1], { kind: 'rope' }));
  }
  return addBody(world, 'rope', points, sticks, {});
}

/** Pin a point in place (a bolt into the cliff): it never moves again. */
export function pinPoint(point) {
  point.fixed = true;
  point.invMass = 0;
  point.px = point.x;
  point.py = point.y;
  return point;
}

/** The goal orb: a glowing ball the player must deliver to the beacon. */
export function makeOrb(world, x, y, radius) {
  const point = addPoint(world, x, y, { r: radius, invMass: 0.9 });
  return addBody(world, 'orb', [point], [], { radius });
}

/** Pin two points together with an unbreakable weld. */
export function weldPoints(world, a, b) {
  const stick = addStick(world, a, b, { kind: 'weld', strength: Infinity, solid: false });
  return stick;
}

/** Remove a whole body (its points and sticks) from the world. */
export function removeBody(world, body) {
  const pointSet = new Set(body.points);
  const stickSet = new Set(body.sticks);
  world.points = world.points.filter((p) => !pointSet.has(p));
  world.sticks = world.sticks.filter((s) => !stickSet.has(s) && !pointSet.has(s.a) && !pointSet.has(s.b));
  world.bodies = world.bodies.filter((b) => b !== body);
}

/** Blast: radial impulse plus snapping every stick near the blast. */
export function explode(world, x, y, radius, power) {
  const snapped = [];
  for (const point of world.points) {
    if (point.fixed || point.invMass === 0) continue;
    const dx = point.x - x;
    const dy = point.y - y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > radius) continue;
    const fall = 1 - dist / radius;
    const push = power * fall;
    point.px -= (dx / dist) * push * 0.016;
    point.py -= (dy / dist) * push * 0.016 - push * 0.008;
  }
  for (const stick of world.sticks) {
    const mx = (stick.a.x + stick.b.x) / 2;
    const my = (stick.a.y + stick.b.y) / 2;
    if (Math.hypot(mx - x, my - y) < radius * 0.85 && stick.kind !== 'weld') {
      stick.broken = true;
      snapped.push(stick);
    }
  }
  if (snapped.length > 0) {
    world.sticks = world.sticks.filter((s) => !s.broken);
    world.broken.push(...snapped.map((s) => ({ x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2, kind: s.kind })));
  }
  world.shake = Math.max(world.shake, 10);
  return snapped.length;
}

/** Distance from a point to a segment, with the closest point on it. */
function closestOnSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return { x: ax + dx * t, y: ay + dy * t, t };
}

/** Push a point out of a solid segment it overlaps. */
function collidePointSegment(point, ax, ay, bx, by, friction) {
  const c = closestOnSegment(point.x, point.y, ax, ay, bx, by);
  const dx = point.x - c.x;
  const dy = point.y - c.y;
  const dist = Math.hypot(dx, dy);
  if (dist >= point.r || dist === 0) return;
  const nx = dx / dist;
  const ny = dy / dist;
  const push = point.r - dist;
  point.x += nx * push;
  point.y += ny * push;
  // Friction: bleed a little of the sliding motion.
  const vx = point.x - point.px;
  const vy = point.y - point.py;
  const tx = -ny;
  const ty = nx;
  const along = vx * tx + vy * ty;
  point.px = point.x - (vx - along * friction * tx) - nx * 0;
  point.py = point.y - (vy - along * friction * ty);
}

/** The terrain surface height at x (the polyline's y there), or Infinity. */
function terrainHeightAt(world, x) {
  let best = Infinity;
  for (const seg of world.terrain) {
    const minX = Math.min(seg.x1, seg.x2);
    const maxX = Math.max(seg.x1, seg.x2);
    if (x < minX || x > maxX) continue;
    const t = maxX === minX ? 0 : (x - seg.x1) / (seg.x2 - seg.x1);
    const y = seg.y1 + (seg.y2 - seg.y1) * t;
    if (y < best) best = y;
  }
  return best;
}

/** Is a motor's tyre touching something it can push against? The threshold
 * is a few pixels past the radius: a rolling wheel bounces a little off
 * the surface between steps, and it must keep driving through that. */
function motorInContact(world, point) {
  const r = point.r + 8;
  // Terrain surface under it.
  const floor = terrainHeightAt(world, point.x);
  if (Number.isFinite(floor) && point.y + r >= floor) return true;
  // A solid part it rests on (plank deck, crate top, another body).
  for (const stick of world.sticks) {
    if (!stick.solid) continue;
    if (stick.a === point || stick.b === point) continue;
    const c = closestOnSegment(point.x, point.y, stick.a.x, stick.a.y, stick.b.x, stick.b.y);
    if (Math.hypot(point.x - c.x, point.y - c.y) <= r) return true;
  }
  return false;
}

/**
 * The motor drive: every motor whose tyre touches a surface steers its
 * velocity toward the target speed in its drive direction. In Verlet terms
 * the velocity is (x - px), so nudging px steers it. Only the horizontal
 * component is driven — gravity still owns the vertical — and the push is
 * capped, so a motor never teleports a cart, it accelerates it.
 */
function applyMotors(world, dt) {
  const targetStep = MOTOR.speed * dt;
  for (const body of world.bodies) {
    if (body.kind !== 'motor') continue;
    const p = body.points[0];
    if (p.fixed || p.invMass === 0) {
      body.driving = false;
      continue;
    }
    if (!motorInContact(world, p)) {
      body.driving = false;
      continue;
    }
    const dir = world.drive !== 0 ? world.drive : body.drive;
    const vx = p.x - p.px;
    const want = dir * targetStep;
    p.px -= (want - vx) * MOTOR.accel;
    body.driving = true;
  }
}

/** Advance the world one fixed step; returns sticks that snapped this step. */
export function stepWorld(world, dt) {
  world.time += dt;
  world.broken.length = 0;
  const g = world.gravity * dt * dt;

  // Verlet integration.
  for (const point of world.points) {
    if (point.fixed || point.invMass === 0) continue;
    const vx = (point.x - point.px) * AIR_DRAG;
    const vy = (point.y - point.py) * AIR_DRAG;
    point.px = point.x;
    point.py = point.y;
    point.x += vx;
    point.y += vy + g;
  }

  // Motors drive: actuated wheels steer toward their target speed while
  // their tyre touches a surface, before the constraints transmit the push.
  applyMotors(world, dt);

  // Constraint iterations: sticks hold their rest length.
  for (let iter = 0; iter < SOLVER_ITERATIONS; iter += 1) {
    for (const stick of world.sticks) {
      const { a, b } = stick;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const diff = (dist - stick.rest) / dist;
      if (stick.pullOnly && diff < 0) continue; // ropes sag: never push apart
      const w1 = a.invMass;
      const w2 = b.invMass;
      const sum = w1 + w2;
      if (sum === 0) continue;
      const k1 = (w1 / sum) * diff;
      const k2 = (w2 / sum) * diff;
      a.x += dx * k1;
      a.y += dy * k1;
      b.x -= dx * k2;
      b.y -= dy * k2;
    }
  }

  // Snap over-strained sticks.
  const snapped = [];
  for (const stick of world.sticks) {
    if (!Number.isFinite(stick.strength)) continue;
    const dist = Math.hypot(stick.b.x - stick.a.x, stick.b.y - stick.a.y);
    const strain = Math.abs(dist - stick.rest) / stick.rest;
    if (strain > stick.strength) {
      stick.broken = true;
      snapped.push(stick);
    }
  }
  if (snapped.length > 0) {
    world.sticks = world.sticks.filter((s) => !s.broken);
    for (const s of snapped) {
      world.broken.push({ x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2, kind: s.kind });
    }
    world.shake = Math.max(world.shake, 5);
  }

  // Collisions: points against terrain, against each other, and against
  // solid sticks (plank and crate edges are floors a ball can roll on).
  for (const point of world.points) {
    if (point.fixed) continue;
    for (const seg of world.terrain) {
      collidePointSegment(point, seg.x1, seg.y1, seg.x2, seg.y2, 0.12);
    }
  }
  const pts = world.points;
  for (let i = 0; i < pts.length; i += 1) {
    const p = pts[i];
    if (p.r === 0) continue;
    for (let j = i + 1; j < pts.length; j += 1) {
      const q = pts[j];
      if (q.r === 0) continue;
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const min = p.r + q.r;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const push = (min - d) / d;
      const w1 = p.invMass;
      const w2 = q.invMass;
      const sum = w1 + w2 || 1;
      p.x -= dx * push * (w1 / sum);
      p.y -= dy * push * (w1 / sum);
      q.x += dx * push * (w2 / sum);
      q.y += dy * push * (w2 / sum);
    }
  }
  for (const point of world.points) {
    if (point.fixed) continue;
    for (const stick of world.sticks) {
      if (!stick.solid) continue;
      if (stick.a === point || stick.b === point) continue;
      collidePointSegment(point, stick.a.x, stick.a.y, stick.b.x, stick.b.y, 0.08);
    }
  }

  // Keep everything inside the world walls.
  for (const point of world.points) {
    if (point.fixed) continue;
    if (point.x < WORLD.left + point.r) point.x = WORLD.left + point.r;
    if (point.x > WORLD.right - point.r) point.x = WORLD.right - point.r;
    if (point.y < WORLD.top) point.y = WORLD.top;
    if (point.y > WORLD.bottom) {
      point.y = WORLD.bottom;
      point.py = point.y;
    }
  }

  // Safety net against tunnelling: a fast point can jump clean through a
  // terrain segment in one step. The terrain surface is a floor — nothing
  // rests below it. A hard landing shakes the screen, so impacts read true.
  for (const point of world.points) {
    if (point.fixed) continue;
    const floor = terrainHeightAt(world, point.x) - point.r;
    if (point.y > floor) {
      const vy = point.y - point.py;
      if (vy > 10) world.shake = Math.max(world.shake, Math.min(7, vy * 0.35));
      point.y = floor;
      // Kill the downward speed so it settles instead of jittering.
      if (point.py > point.y) point.py = point.y;
    }
  }

  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
  return snapped;
}

/** Centre of a body (mean of its points). */
export function bodyCentre(body) {
  let x = 0;
  let y = 0;
  for (const p of body.points) {
    x += p.x;
    y += p.y;
  }
  return { x: x / body.points.length, y: y / body.points.length };
}

/** The point of a body nearest to (x, y). */
export function nearestPoint(body, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of body.points) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { point: best, dist: bestD };
}
