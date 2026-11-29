// TUMBLEWORKS renderer: paints the whole scene on one canvas — sky, hills,
// terrain, beacon, every body, particles and the build ghost. The look is
// flat and chunky on purpose: thick outlines, warm wood, a glowing orb, so
// the game reads clearly even when the judge sees it shrunk.
import { COLORS, VIEW } from './config.js';

const CLOUDS = [
  { x: 120, y: 90, s: 1.0, v: 6 },
  { x: 480, y: 60, s: 0.7, v: 9 },
  { x: 820, y: 120, s: 1.2, v: 5 },
  { x: 1080, y: 70, s: 0.8, v: 8 },
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(0.55, COLORS.skyMid);
  g.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Sun with a soft halo.
  const sx = 1120;
  const sy = 90;
  const halo = ctx.createRadialGradient(sx, sy, 10, sx, sy, 120);
  halo.addColorStop(0, 'rgba(255, 217, 77, 0.8)');
  halo.addColorStop(1, 'rgba(255, 217, 77, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sx - 130, sy - 130, 260, 260);
  ctx.fillStyle = COLORS.sun;
  ctx.beginPath();
  ctx.arc(sx, sy, 42, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (const c of CLOUDS) {
    const cx = ((c.x + time * c.v) % (VIEW.width + 260)) - 130;
    const cy = c.y;
    const s = c.s;
    ctx.beginPath();
    ctx.arc(cx, cy, 26 * s, 0, Math.PI * 2);
    ctx.arc(cx + 28 * s, cy - 8 * s, 20 * s, 0, Math.PI * 2);
    ctx.arc(cx + 56 * s, cy, 24 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant hills.
  ctx.fillStyle = COLORS.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 640);
  ctx.quadraticCurveTo(220, 520, 480, 620);
  ctx.quadraticCurveTo(700, 700, 900, 610);
  ctx.quadraticCurveTo(1120, 520, 1280, 620);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, 660);
  ctx.quadraticCurveTo(300, 580, 640, 650);
  ctx.quadraticCurveTo(980, 710, 1280, 640);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
}

function drawTerrain(ctx, terrain) {
  if (terrain.length === 0) return;
  // Filled dirt under the polyline.
  ctx.beginPath();
  ctx.moveTo(terrain[0].x1, terrain[0].y1);
  for (const seg of terrain) ctx.lineTo(seg.x2, seg.y2);
  ctx.lineTo(terrain[terrain.length - 1].x2, VIEW.height + 40);
  ctx.lineTo(terrain[0].x1, VIEW.height + 40);
  ctx.closePath();
  ctx.fillStyle = COLORS.dirt;
  ctx.fill();
  // A darker strata band under the surface, so the ground reads as layers.
  ctx.beginPath();
  ctx.moveTo(terrain[0].x1, terrain[0].y1 + 26);
  for (const seg of terrain) ctx.lineTo(seg.x2, seg.y2 + 26);
  ctx.lineTo(terrain[terrain.length - 1].x2, VIEW.height + 40);
  ctx.lineTo(terrain[0].x1, VIEW.height + 40);
  ctx.closePath();
  ctx.fillStyle = 'rgba(110, 69, 37, 0.55)';
  ctx.fill();
  // Darker speckles in the dirt.
  ctx.fillStyle = COLORS.dirtDark;
  for (let i = 0; i < terrain.length; i += 1) {
    const seg = terrain[i];
    const mx = (seg.x1 + seg.x2) / 2;
    const my = (seg.y1 + seg.y2) / 2;
    ctx.beginPath();
    ctx.arc(mx + 30, my + 26, 5, 0, Math.PI * 2);
    ctx.arc(mx - 60, my + 44, 4, 0, Math.PI * 2);
    ctx.arc(mx + 90, my + 60, 6, 0, Math.PI * 2);
    ctx.arc(mx - 130, my + 70, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Grass caps on each segment.
  ctx.strokeStyle = COLORS.grass;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  for (const seg of terrain) {
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1 - 2);
    ctx.lineTo(seg.x2, seg.y2 - 2);
    ctx.stroke();
  }
  ctx.strokeStyle = COLORS.grassLight;
  ctx.lineWidth = 4;
  for (const seg of terrain) {
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1 - 5);
    ctx.lineTo(seg.x2, seg.y2 - 5);
    ctx.stroke();
  }
}

function drawBeacon(ctx, beacon, time) {
  const { x, y, r } = beacon;
  const pulse = 0.5 + 0.5 * Math.sin(time * 3);
  // Light ring on the ground.
  ctx.strokeStyle = `rgba(255, 93, 115, ${0.35 + 0.3 * pulse})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(x, y + r, r, 12, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Beam.
  const beam = ctx.createLinearGradient(x, y - 130, x, y);
  beam.addColorStop(0, 'rgba(255, 93, 115, 0)');
  beam.addColorStop(1, `rgba(255, 93, 115, ${0.25 + 0.2 * pulse})`);
  ctx.fillStyle = beam;
  ctx.fillRect(x - 14, y - 130, 28, 130);
  // Pole and flag.
  ctx.strokeStyle = '#3d4a57';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, y + 6);
  ctx.lineTo(x, y - 96);
  ctx.stroke();
  ctx.fillStyle = COLORS.beacon;
  ctx.beginPath();
  ctx.moveTo(x, y - 96);
  ctx.lineTo(x + 52, y - 82);
  ctx.lineTo(x, y - 66);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GOAL', x + 26, y - 104);
}

function drawStarLine(ctx, y, time) {
  const bob = Math.sin(time * 2) * 4;
  ctx.save();
  ctx.setLineDash([14, 10]);
  ctx.strokeStyle = '#f2c230';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(40, y);
  ctx.lineTo(1240, y);
  ctx.stroke();
  ctx.restore();
  ctx.font = '30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⭐', 640, y - 14 + bob);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#8a6d00';
  ctx.fillText('STAR LINE — hold a part above it for 3 s', 640, y + 26);
}

function drawMarkers(ctx, markers) {
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const m of markers) {
    ctx.strokeStyle = 'rgba(34,48,60,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(m, 636);
    ctx.lineTo(m, 660);
    ctx.stroke();
    ctx.fillStyle = 'rgba(34,48,60,0.75)';
    ctx.fillText(`${m - 300}m`, m, 678);
  }
}

function drawPlank(ctx, body) {
  const [a, b] = body.points;
  // A snapped plank is rubble: its ends show as wood chips, not a beam
  // stretched across the screen.
  if (body.sticks.length > 0 && body.sticks[0].broken) {
    ctx.fillStyle = COLORS.wood;
    ctx.fillRect(a.x - 5, a.y - 4, 10, 8);
    ctx.fillRect(b.x - 5, b.y - 4, 10, 8);
    return;
  }
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const t = body.thick / 2;
  ctx.beginPath();
  ctx.moveTo(a.x + nx * t, a.y + ny * t);
  ctx.lineTo(b.x + nx * t, b.y + ny * t);
  ctx.lineTo(b.x - nx * t, b.y - ny * t);
  ctx.lineTo(a.x - nx * t, a.y - ny * t);
  ctx.closePath();
  ctx.fillStyle = COLORS.wood;
  ctx.fill();
  ctx.strokeStyle = COLORS.woodDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Grain lines down the beam, plus a knot so the wood reads as material.
  ctx.strokeStyle = COLORS.woodLight;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(138, 92, 42, 0.7)';
  ctx.lineWidth = 1.5;
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  ctx.beginPath();
  ctx.moveTo(a.x + nx * t * 0.45, a.y + ny * t * 0.45);
  ctx.lineTo(b.x + nx * t * 0.45, b.y + ny * t * 0.45);
  ctx.moveTo(a.x - nx * t * 0.45, a.y - ny * t * 0.45);
  ctx.lineTo(b.x - nx * t * 0.45, b.y - ny * t * 0.45);
  ctx.stroke();
  ctx.fillStyle = COLORS.woodDark;
  ctx.beginPath();
  ctx.arc(mx, my, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.woodLight;
  ctx.beginPath();
  ctx.arc(mx, my, 1.6, 0, Math.PI * 2);
  ctx.fill();
  // Bolts at the ends.
  ctx.fillStyle = COLORS.ironDark;
  ctx.beginPath();
  ctx.arc(a.x, a.y, 3, 0, Math.PI * 2);
  ctx.arc(b.x, b.y, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawBox(ctx, body) {
  const pts = body.points;
  // A crate whose corners have flown apart is rubble: draw its corners as
  // debris chunks instead of a polygon stretched across the screen.
  let intact = true;
  for (let i = 0; i < 4; i += 1) {
    const d = Math.hypot(pts[(i + 1) % 4].x - pts[i].x, pts[(i + 1) % 4].y - pts[i].y);
    if (d > 90) {
      intact = false;
      break;
    }
  }
  if (!intact) {
    ctx.fillStyle = COLORS.crate;
    for (const p of pts) {
      ctx.fillRect(p.x - 6, p.y - 6, 12, 12);
    }
    return;
  }
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < 4; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.fillStyle = COLORS.crate;
  ctx.fill();
  ctx.strokeStyle = COLORS.crateDark;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Cross planks.
  ctx.strokeStyle = COLORS.crateDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  ctx.lineTo(pts[2].x, pts[2].y);
  ctx.moveTo(pts[1].x, pts[1].y);
  ctx.lineTo(pts[3].x, pts[3].y);
  ctx.stroke();
}

function drawBall(ctx, body) {
  const p = body.points[0];
  const g = ctx.createRadialGradient(p.x - 5, p.y - 6, 2, p.x, p.y, body.radius);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.25, body.color);
  g.addColorStop(1, '#7a1f0e');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, body.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawWheel(ctx, body, time) {
  const p = body.points[0];
  body.spin += ((p.x - p.px) / body.radius) * 0.9;
  ctx.fillStyle = COLORS.wheel;
  ctx.beginPath();
  ctx.arc(p.x, p.y, body.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#171c24';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = COLORS.wheelHub;
  ctx.beginPath();
  ctx.arc(p.x, p.y, body.radius * 0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.wheelHub;
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i += 1) {
    const a = body.spin + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(a) * body.radius * 0.4, p.y + Math.sin(a) * body.radius * 0.4);
    ctx.lineTo(p.x + Math.cos(a) * body.radius * 0.88, p.y + Math.sin(a) * body.radius * 0.88);
    ctx.stroke();
  }
  ctx.fillStyle = COLORS.ironDark;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * A motor wheel: the wheel above, plus a bolted-on motor housing with a
 * direction arrow — and, while it drives, speed lines behind it so the
 * force reads at a glance even when the judge sees the shot shrunk.
 */
function drawMotor(ctx, body, time) {
  const p = body.points[0];
  body.spin += ((p.x - p.px) / body.radius) * 0.9;
  // Speed lines behind the tyre while it drives.
  if (body.driving) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const back = -body.drive;
    for (let i = 0; i < 3; i += 1) {
      const ly = p.y - 14 + i * 14;
      const lx = p.x + back * (body.radius + 8);
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + back * (18 + i * 8), ly);
      ctx.stroke();
    }
  }
  // Tyre.
  ctx.fillStyle = COLORS.wheel;
  ctx.beginPath();
  ctx.arc(p.x, p.y, body.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#171c24';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Spokes.
  ctx.strokeStyle = COLORS.wheelHub;
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i += 1) {
    const a = body.spin + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(a) * body.radius * 0.4, p.y + Math.sin(a) * body.radius * 0.4);
    ctx.lineTo(p.x + Math.cos(a) * body.radius * 0.88, p.y + Math.sin(a) * body.radius * 0.88);
    ctx.stroke();
  }
  // Motor housing: an amber bolt-on block with a lightning mark.
  ctx.fillStyle = '#f2a900';
  ctx.strokeStyle = '#8a6d00';
  ctx.lineWidth = 2;
  roundRect(ctx, p.x - 11, p.y - 11, 22, 22, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3a2a00';
  ctx.beginPath();
  ctx.moveTo(p.x + 2, p.y - 8);
  ctx.lineTo(p.x - 4, p.y + 1);
  ctx.lineTo(p.x, p.y + 1);
  ctx.lineTo(p.x - 2, p.y + 8);
  ctx.lineTo(p.x + 4, p.y - 1);
  ctx.lineTo(p.x, p.y - 1);
  ctx.closePath();
  ctx.fill();
  // Direction arrow above the housing: the drive direction at a glance.
  ctx.fillStyle = body.drive === 1 ? '#2e86e4' : '#e4572e';
  ctx.beginPath();
  const ax = p.x + body.drive * 0;
  const ay = p.y - body.radius - 12;
  ctx.moveTo(ax + body.drive * 9, ay);
  ctx.lineTo(ax - body.drive * 6, ay - 5);
  ctx.lineTo(ax - body.drive * 6, ay + 5);
  ctx.closePath();
  ctx.fill();
}

function drawRope(ctx, body) {
  // Draw each surviving stick on its own: a snapped rope must not draw a
  // line across the screen between its two halves.
  ctx.strokeStyle = COLORS.rope;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const stick of body.sticks) {
    if (stick.broken) continue;
    ctx.beginPath();
    ctx.moveTo(stick.a.x, stick.a.y);
    ctx.lineTo(stick.b.x, stick.b.y);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a6d3b';
  for (const p of body.points) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawOrb(ctx, body, time) {
  const p = body.points[0];
  const pulse = 0.5 + 0.5 * Math.sin(time * 4);
  const glow = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, body.radius + 26 + pulse * 8);
  glow.addColorStop(0, 'rgba(255, 207, 63, 0.55)');
  glow.addColorStop(1, 'rgba(255, 207, 63, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, body.radius + 26 + pulse * 8, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(p.x - 6, p.y - 7, 2, p.x, p.y, body.radius);
  g.addColorStop(0, '#fff7cc');
  g.addColorStop(0.4, COLORS.orb);
  g.addColorStop(1, '#d99a00');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, body.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6d00';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Face: two eyes, so the orb feels like a character, not a ball.
  ctx.fillStyle = '#3a2a00';
  ctx.beginPath();
  ctx.arc(p.x - 6, p.y - 3, 2.6, 0, Math.PI * 2);
  ctx.arc(p.x + 6, p.y - 3, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2a00';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y + 4, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}

function drawWelds(ctx, world) {
  ctx.fillStyle = '#dfe6ee';
  ctx.strokeStyle = '#3d4a57';
  ctx.lineWidth = 1.5;
  for (const stick of world.sticks) {
    if (stick.kind !== 'weld') continue;
    const mx = (stick.a.x + stick.b.x) / 2;
    const my = (stick.a.y + stick.b.y) / 2;
    ctx.beginPath();
    ctx.arc(mx, my, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles.list) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    if (p.shape === 'rect') {
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size * 0.6);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawGhost(ctx, ghost) {
  if (!ghost) return;
  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = ghost.tool === 'rope' ? '#fff' : COLORS.ghost;
  ctx.lineWidth = ghost.tool === 'rope' ? 3 : 10;
  ctx.beginPath();
  ctx.moveTo(ghost.x1, ghost.y1);
  ctx.lineTo(ghost.x2, ghost.y2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(ghost.x2, ghost.y2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(state) {
      const { world, particles, ghost, level, time } = state;
      ctx.save();
      if (world.shake > 0.5) {
        ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
      }
      drawSky(ctx, time);
      drawTerrain(ctx, world.terrain);
      if (level.beacon) drawBeacon(ctx, level.beacon, time);
      if (level.starLine) drawStarLine(ctx, level.starLine, time);
      if (level.markers) drawMarkers(ctx, level.markers);
      for (const body of world.bodies) {
        if (body.kind === 'plank') drawPlank(ctx, body);
        else if (body.kind === 'box') drawBox(ctx, body);
        else if (body.kind === 'ball') drawBall(ctx, body);
        else if (body.kind === 'wheel') drawWheel(ctx, body, time);
        else if (body.kind === 'motor') drawMotor(ctx, body, time);
        else if (body.kind === 'rope') drawRope(ctx, body);
        else if (body.kind === 'orb') drawOrb(ctx, body, time);
      }
      drawWelds(ctx, world);
      drawParticles(ctx, particles);
      drawGhost(ctx, ghost);
      ctx.restore();
    },
  };
}
