// TUMBLEWORKS builder: the player's hands. Each tool turns a mouse drag or
// click into a part in the world, spends from the level budget, and reports
// what it did so the game can play a sound and update the toolbar.
import { PART } from './config.js';
import { makeBall, makeBox, makeMotor, makePlank, makeRope, makeWheel, nearestPoint, removeBody, weldPoints } from './physics.js';

export function createBuilder(world) {
  return {
    world,
    tool: 'plank',
    dragStart: null,
    dragNow: null,
    weldFirst: null,
    grabPoint: null,
    budget: {},
    spent: {},
  };
}

export function setBudget(builder, budget) {
  builder.budget = { ...budget };
  builder.spent = { plank: 0, box: 0, ball: 0, wheel: 0, motor: 0, rope: 0, bomb: 0 };
}

export function budgetLeft(builder, kind) {
  return (builder.budget[kind] ?? 0) - (builder.spent[kind] ?? 0);
}

function spend(builder, kind) {
  if (budgetLeft(builder, kind) <= 0) return false;
  builder.spent[kind] = (builder.spent[kind] ?? 0) + 1;
  return true;
}

/** The body whose centre is nearest (x, y), within `maxDist`. */
export function bodyAt(world, x, y, maxDist = 60) {
  let best = null;
  let bestD = maxDist;
  for (const body of world.bodies) {
    for (const p of body.points) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) {
        bestD = d;
        best = body;
      }
    }
  }
  return best;
}

function clampPlank(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < PART.plankMin) return null;
  const cl = Math.min(len, PART.plankMax);
  return { x1, y1, x2: x1 + (dx / len) * cl, y2: y1 + (dy / len) * cl };
}

/** Mouse down: start a drag, or fire a click tool at once. */
export function builderDown(builder, x, y) {
  const { tool } = builder;
  if (tool === 'plank' || tool === 'rope') {
    builder.dragStart = { x, y };
    builder.dragNow = { x, y };
    return { type: 'drag' };
  }
  if (tool === 'box') {
    if (!spend(builder, 'box')) return { type: 'denied' };
    const body = makeBox(builder.world, x, y, PART.boxSize, 0);
    return { type: 'placed', body };
  }
  if (tool === 'ball') {
    if (!spend(builder, 'ball')) return { type: 'denied' };
    const body = makeBall(builder.world, x, y, PART.ballRadius, '#e4572e');
    return { type: 'placed', body };
  }
  if (tool === 'wheel') {
    if (!spend(builder, 'wheel')) return { type: 'denied' };
    const body = makeWheel(builder.world, x, y, PART.wheelRadius);
    return { type: 'placed', body };
  }
  if (tool === 'motor') {
    // Clicking a motor that is already there flips its drive direction
    // instead of spending a new one — the player tunes the machine.
    const hit = bodyAt(builder.world, x, y, 60);
    if (hit && hit.kind === 'motor') {
      hit.drive = hit.drive === 1 ? -1 : 1;
      return { type: 'flipped', body: hit };
    }
    if (!spend(builder, 'motor')) return { type: 'denied' };
    const body = makeMotor(builder.world, x, y, PART.wheelRadius);
    return { type: 'placed', body };
  }
  if (tool === 'erase') {
    const body = bodyAt(builder.world, x, y, 70);
    if (!body || body.kind === 'orb') return { type: 'none' };
    removeBody(builder.world, body);
    return { type: 'erased', body };
  }
  if (tool === 'weld') {
    const body = bodyAt(builder.world, x, y, 70);
    if (!body) return { type: 'none' };
    if (!builder.weldFirst) {
      builder.weldFirst = body;
      return { type: 'weld-arm', body };
    }
    const first = builder.weldFirst;
    builder.weldFirst = null;
    if (first === body) return { type: 'none' };
    const a = nearestPoint(first, x, y).point;
    const b = nearestPoint(body, x, y).point;
    weldPoints(builder.world, a, b);
    return { type: 'welded', a: first, b: body };
  }
  if (tool === 'grab') {
    let best = null;
    let bestD = 40;
    for (const body of builder.world.bodies) {
      for (const p of body.points) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
    }
    if (best) {
      builder.grabPoint = best;
      return { type: 'grabbed' };
    }
    return { type: 'none' };
  }
  return { type: 'none' };
}

/** Mouse move while dragging: update the ghost preview. */
export function builderMove(builder, x, y) {
  builder.dragNow = { x, y };
  if (builder.grabPoint) {
    const p = builder.grabPoint;
    p.x = x;
    p.y = y;
    p.px = x;
    p.py = y;
  }
}

/** Mouse up: finish a drag tool (plank, rope) or release a grab. */
export function builderUp(builder, x, y) {
  const { tool } = builder;
  if (builder.grabPoint) {
    builder.grabPoint = null;
    return { type: 'released' };
  }
  if ((tool === 'plank' || tool === 'rope') && builder.dragStart) {
    const start = builder.dragStart;
    builder.dragStart = null;
    builder.dragNow = null;
    if (tool === 'plank') {
      const seg = clampPlank(start.x, start.y, x, y);
      if (!seg) return { type: 'tooshort' };
      if (!spend(builder, 'plank')) return { type: 'denied' };
      const body = makePlank(builder.world, seg.x1, seg.y1, seg.x2, seg.y2);
      return { type: 'placed', body };
    }
    const len = Math.hypot(x - start.x, y - start.y);
    if (len < 60) return { type: 'tooshort' };
    if (!spend(builder, 'rope')) return { type: 'denied' };
    const links = Math.max(3, Math.min(12, Math.round(len / PART.ropeLinkMax)));
    const body = makeRope(builder.world, start.x, start.y, x, y, links);
    return { type: 'placed', body };
  }
  return { type: 'none' };
}

/** The ghost preview for the current drag (plank or rope). */
export function builderGhost(builder) {
  if (!builder.dragStart || !builder.dragNow) return null;
  return { tool: builder.tool, x1: builder.dragStart.x, y1: builder.dragStart.y, x2: builder.dragNow.x, y2: builder.dragNow.y };
}
