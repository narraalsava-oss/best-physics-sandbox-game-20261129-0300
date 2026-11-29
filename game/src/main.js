// TUMBLEWORKS boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps while the game is running, and the renderer
// paints what is there. The game moves between title, play, paused and
// level-complete screens. Build mode freezes physics so parts can be placed
// precisely; Space (or the Run button) starts the simulation.
//
// ?shot=cover|collapse|toolbar|build (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot. ?level=0|1|2 opens that level.
import { BEST_KEY, SOUND_KEY, STEP, TOOLS, VIEW } from './config.js';
import { createRandom } from './random.js';
import { LEVELS, distanceOf, starsFor } from './levels.js';
import { bodyCentre, createWorld, explode, makeOrb, removeBody, stepWorld } from './physics.js';
import { bodyAt, builderDown, builderGhost, builderMove, builderUp, budgetLeft, createBuilder, setBudget } from './builder.js';
import { burstConfetti, burstDust, burstSparks, burstSplinters, createParticles, stepParticles } from './particles.js';
import { createAudio, sfx } from './audio.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const levelParam = Number.parseInt(params.get('level') ?? '', 10);
const startLevel = Number.isInteger(levelParam) && levelParam >= 0 && levelParam < LEVELS.length ? levelParam : 0;

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const objectiveEl = document.getElementById('objective');
const toolbarEl = document.getElementById('toolbar');
const levelTabsEl = document.getElementById('level-tabs');
const titleOverlay = document.getElementById('overlay-title');
const winOverlay = document.getElementById('overlay-win');
const pausedOverlay = document.getElementById('overlay-paused');
const runBtn = document.getElementById('btn-run');
const resetBtn = document.getElementById('btn-reset');
const clearBtn = document.getElementById('btn-clear');
const soundBtn = document.getElementById('btn-sound');

const random = createRandom(seed);
const audio = createAudio();
try {
  audio.muted = window.localStorage.getItem(SOUND_KEY) === 'off';
} catch {
  audio.muted = false;
}

const game = {
  world: createWorld(),
  builder: null,
  particles: createParticles(),
  renderer: createRenderer(canvas),
  levelIndex: startLevel,
  level: LEVELS[startLevel],
  orb: null,
  screen: 'title',
  running: false,
  time: 0,
  usedParts: 0,
  brokeAny: false,
  holdTimer: 0,
  won: false,
  best: {},
  mouse: { down: false },
};
game.builder = createBuilder(game.world);

try {
  game.best = JSON.parse(window.localStorage.getItem(BEST_KEY) ?? '{}') || {};
} catch {
  game.best = {};
}

function saveBest() {
  try {
    window.localStorage.setItem(BEST_KEY, JSON.stringify(game.best));
  } catch {
    // Storage can be off: the best then lasts this visit only.
  }
}

function announce(message) {
  statusEl.textContent = message;
}

/** Load a level fresh: terrain, orb, budget, and a clean parts list. */
function loadLevel(index) {
  game.levelIndex = index;
  game.level = LEVELS[index];
  game.world = createWorld();
  game.world.terrain = game.level.terrain.map((s) => ({ ...s }));
  game.builder = createBuilder(game.world);
  game.builder.tool = 'plank';
  setBudget(game.builder, game.level.budget);
  game.particles = createParticles();
  game.orb = makeOrb(game.world, game.level.orbStart.x, game.level.orbStart.y, 18);
  game.running = false;
  game.won = false;
  game.usedParts = 0;
  game.brokeAny = false;
  game.holdTimer = 0;
  game.time = 0;
  objectiveEl.textContent = `${game.level.name} — ${game.level.title}: ${game.level.hint}`;
  runBtn.textContent = '▶ Run';
  buildLevelTabs();
  buildToolbar();
  announce(`${game.level.name}. ${game.level.hint}`);
}
game.loadLevel = loadLevel;

function buildLevelTabs() {
  levelTabsEl.innerHTML = '';
  LEVELS.forEach((level, i) => {
    const btn = document.createElement('button');
    btn.className = 'level-tab' + (i === game.levelIndex ? ' active' : '');
    const stars = game.best[level.id]?.stars ?? 0;
    btn.textContent = `${level.name}${stars > 0 ? ' ' + '★'.repeat(stars) : ''}`;
    btn.addEventListener('click', () => {
      sfx.click(audio);
      loadLevel(i);
      game.screen = 'play';
      showOverlays();
    });
    levelTabsEl.appendChild(btn);
  });
}

function buildToolbar() {
  toolbarEl.innerHTML = '';
  for (const tool of TOOLS) {
    const left = tool.id === 'bomb' || tool.id === 'erase' || tool.id === 'weld' || tool.id === 'grab' ? Infinity : budgetLeft(game.builder, tool.id);
    const btn = document.createElement('button');
    btn.className = 'tool' + (game.builder.tool === tool.id ? ' active' : '');
    btn.dataset.tool = tool.id;
    btn.title = `${tool.label} [${tool.key}] — ${tool.hint}`;
    const count = Number.isFinite(left) ? ` <span class="count">×${left}</span>` : '';
    btn.innerHTML = `<span class="tool-name">${tool.label}</span>${count}<span class="tool-key">${tool.key}</span>`;
    btn.addEventListener('click', () => {
      game.builder.tool = tool.id;
      game.builder.weldFirst = null;
      sfx.click(audio);
      buildToolbar();
      announce(`${tool.label}. ${tool.hint}`);
    });
    toolbarEl.appendChild(btn);
  }
}

function showOverlays() {
  titleOverlay.classList.toggle('hidden', game.screen !== 'title');
  winOverlay.classList.toggle('hidden', game.screen !== 'win');
  pausedOverlay.classList.toggle('hidden', game.screen !== 'paused');
}

function startPlay() {
  game.screen = 'play';
  showOverlays();
}
game.startPlay = startPlay;

function setRunning(on) {
  if (game.won && on) return;
  game.running = on;
  runBtn.textContent = on ? '⏸ Pause' : '▶ Run';
  announce(on ? 'Simulation running.' : 'Build mode. Physics paused.');
}

function resetLevel() {
  loadLevel(game.levelIndex);
  game.screen = 'play';
  showOverlays();
  announce('Level reset.');
}

function clearBuilt() {
  const kept = [];
  for (const body of [...game.world.bodies]) {
    if (body.kind === 'orb') continue;
    removeBody(game.world, body);
    kept.push(body);
  }
  setBudget(game.builder, game.level.budget);
  buildToolbar();
  announce('Cleared your build. Budget restored.');
}

function winLevel() {
  if (game.won) return;
  game.won = true;
  game.running = false;
  const stars = starsFor(game.level, game.usedParts, game.brokeAny);
  const prev = game.best[game.level.id]?.stars ?? 0;
  game.best[game.level.id] = { stars: Math.max(prev, stars), parts: game.usedParts };
  if (game.level.goal === 'distance') {
    game.best[game.level.id].distance = Math.max(game.best[game.level.id].distance ?? 0, distanceOf(game.orb));
  }
  saveBest();
  const centre = bodyCentre(game.orb);
  burstConfetti(game.particles, centre.x, centre.y - 40, 80);
  sfx.win(audio);
  document.getElementById('win-title').textContent = `${game.level.title} — done!`;
  document.getElementById('win-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  document.getElementById('win-detail').textContent =
    game.level.goal === 'distance'
      ? `The Orb flew ${distanceOf(game.orb)} m — best ${game.best[game.level.id].distance} m.`
      : `Finished with ${game.usedParts} parts${game.brokeAny ? ', and something broke along the way' : ', nothing broke'}.`;
  game.screen = 'win';
  showOverlays();
  buildLevelTabs();
  announce(`Level complete. ${stars} stars.`);
}

function checkWin() {
  const level = game.level;
  if (level.goal === 'beacon') {
    const c = bodyCentre(game.orb);
    if (Math.hypot(c.x - level.beacon.x, c.y - level.beacon.y) < level.beacon.r) winLevel();
  } else if (level.goal === 'height') {
    let above = false;
    for (const body of game.world.bodies) {
      if (body.kind === 'orb') continue;
      for (const p of body.points) {
        if (p.y < level.starLine) {
          above = true;
          break;
        }
      }
      if (above) break;
    }
    if (above) {
      game.holdTimer += STEP;
      if (game.holdTimer >= 3) winLevel();
    } else {
      game.holdTimer = 0;
    }
  } else if (level.goal === 'distance') {
    if (distanceOf(game.orb) >= 900) winLevel();
  }
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
  };
}

function handlePlaced(result) {
  if (result.type === 'placed') {
    game.usedParts += 1;
    sfx.place(audio);
    buildToolbar();
  } else if (result.type === 'denied') {
    sfx.denied(audio);
    announce('Out of that part — reset or clear to get the budget back.');
  } else if (result.type === 'tooshort') {
    announce('Drag a little further — that part would be too small.');
  } else if (result.type === 'flipped') {
    sfx.click(audio);
    announce(`Motor flipped — it now drives ${result.body.drive === 1 ? 'right' : 'left'}.`);
  } else if (result.type === 'erased') {
    sfx.snap(audio);
    burstDust(game.particles, result.body ? bodyCentre(result.body).x : 0, result.body ? bodyCentre(result.body).y : 0, 6);
  } else if (result.type === 'welded') {
    sfx.place(audio);
    announce('Pinned together.');
  } else if (result.type === 'weld-arm') {
    announce('Pinned the first part — now click a second part.');
  }
}

canvas.addEventListener('pointerdown', (event) => {
  if (game.screen !== 'play') return;
  event.preventDefault();
  const p = canvasPoint(event);
  game.mouse.down = true;
  if (game.builder.tool === 'bomb') {
    if (!spendBomb()) return;
    const snapped = explode(game.world, p.x, p.y, 150, 900);
    game.brokeAny = game.brokeAny || snapped > 0;
    burstSparks(game.particles, p.x, p.y, 24);
    burstDust(game.particles, p.x, p.y, 10);
    sfx.boom(audio);
    return;
  }
  const result = builderDown(game.builder, p.x, p.y);
  handlePlaced(result);
});

function spendBomb() {
  if (budgetLeft(game.builder, 'bomb') <= 0) {
    sfx.denied(audio);
    announce('No bombs left.');
    return false;
  }
  game.builder.spent.bomb = (game.builder.spent.bomb ?? 0) + 1;
  buildToolbar();
  return true;
}

canvas.addEventListener('pointermove', (event) => {
  if (game.screen !== 'play') return;
  const p = canvasPoint(event);
  builderMove(game.builder, p.x, p.y);
});

canvas.addEventListener('pointerup', (event) => {
  if (game.screen !== 'play') return;
  const p = canvasPoint(event);
  game.mouse.down = false;
  const result = builderUp(game.builder, p.x, p.y);
  handlePlaced(result);
});

canvas.addEventListener('pointerleave', () => {
  game.mouse.down = false;
  if (game.builder.grabPoint) {
    game.builder.grabPoint = null;
  }
});

window.addEventListener('keydown', (event) => {
  if (event.target && (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA')) return;
  // Motor steering: hold A / Left to drive left, D / Right to drive right.
  // It overrides every motor's own direction while held.
  if (event.key === 'a' || event.key === 'A' || event.key === 'ArrowLeft') {
    game.world.drive = -1;
    return;
  }
  if (event.key === 'd' || event.key === 'D' || event.key === 'ArrowRight') {
    game.world.drive = 1;
    return;
  }
  const tool = TOOLS.find((t) => t.key === event.key);
  if (tool && game.screen === 'play') {
    game.builder.tool = tool.id;
    game.builder.weldFirst = null;
    buildToolbar();
    announce(`${tool.label}. ${tool.hint}`);
    return;
  }
  if (event.code === 'Space') {
    event.preventDefault();
    if (game.screen === 'title') {
      startPlay();
    } else if (game.screen === 'play') {
      setRunning(!game.running);
    } else if (game.screen === 'paused') {
      game.screen = 'play';
      showOverlays();
    }
  } else if (event.key === 'Escape') {
    if (game.screen === 'play') {
      game.screen = 'paused';
      showOverlays();
      announce('Paused.');
    } else if (game.screen === 'paused') {
      game.screen = 'play';
      showOverlays();
    }
  } else if (event.key === 'r' || event.key === 'R') {
    if (game.screen === 'play') resetLevel();
  } else if (event.key === 'm' || event.key === 'M') {
    toggleSound();
  }
});

window.addEventListener('keyup', (event) => {
  if (event.key === 'a' || event.key === 'A' || event.key === 'ArrowLeft' || event.key === 'd' || event.key === 'D' || event.key === 'ArrowRight') {
    game.world.drive = 0;
  }
});

function toggleSound() {
  audio.muted = !audio.muted;
  try {
    window.localStorage.setItem(SOUND_KEY, audio.muted ? 'off' : 'on');
  } catch {
    // ignore
  }
  soundBtn.textContent = audio.muted ? '🔇 Sound' : '🔊 Sound';
}

runBtn.addEventListener('click', () => {
  if (game.screen === 'title') startPlay();
  setRunning(!game.running);
  sfx.click(audio);
});
resetBtn.addEventListener('click', () => {
  sfx.click(audio);
  resetLevel();
});
clearBtn.addEventListener('click', () => {
  sfx.click(audio);
  clearBuilt();
});
soundBtn.addEventListener('click', () => {
  toggleSound();
  sfx.click(audio);
});
document.getElementById('btn-start').addEventListener('click', () => {
  sfx.click(audio);
  startPlay();
});
document.getElementById('btn-next').addEventListener('click', () => {
  sfx.click(audio);
  const next = (game.levelIndex + 1) % LEVELS.length;
  loadLevel(next);
  game.screen = 'play';
  showOverlays();
});
document.getElementById('btn-replay').addEventListener('click', () => {
  sfx.click(audio);
  resetLevel();
});
document.getElementById('btn-resume').addEventListener('click', () => {
  game.screen = 'play';
  showOverlays();
});
document.getElementById('btn-restart-paused').addEventListener('click', () => {
  sfx.click(audio);
  resetLevel();
});

soundBtn.textContent = audio.muted ? '🔇 Sound' : '🔊 Sound';

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - game.last) / 1000, MAX_FRAME);
  game.last = now;
  if (game.screen === 'play' && game.running) {
    game.accumulator += dt;
    while (game.accumulator >= STEP) {
      const snapped = stepWorld(game.world, STEP);
      for (const s of snapped) {
        game.brokeAny = true;
        burstSplinters(game.particles, s.x, s.y, 8);
        sfx.snap(audio);
      }
      stepParticles(game.particles, STEP);
      game.time += STEP;
      game.accumulator -= STEP;
      checkWin();
      if (game.won) break;
    }
    // Motor force effects: a driving motor kicks up dust at its tyre.
    for (const body of game.world.bodies) {
      if (body.kind === 'motor' && body.driving) {
        const p = body.points[0];
        burstDust(game.particles, p.x - body.drive * 12, p.y + body.radius - 4, 1);
      }
    }
  } else {
    stepParticles(game.particles, dt);
    game.time += dt;
  }
  game.renderer.draw({
    world: game.world,
    particles: game.particles,
    ghost: builderGhost(game.builder),
    level: game.level,
    time: game.time,
  });
}

function runShot(name) {
  const label = stageShot(name, game);
  document.getElementById('shot-label').textContent = label;
  game.screen = 'play';
  showOverlays();
  let painted = 0;
  function paint() {
    game.renderer.draw({
      world: game.world,
      particles: game.particles,
      ghost: builderGhost(game.builder),
      level: game.level,
      time: game.time,
    });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

loadLevel(startLevel);
showOverlays();

// Debug hook for automated play tests: motor/orb positions and run state.
window.__tumbleworksDebug = () => ({
  bodies: game.world.bodies.length,
  motors: game.world.bodies.filter((b) => b.kind === 'motor').map((b) => ({
    x: Math.round(b.points[0].x),
    y: Math.round(b.points[0].y),
    drive: b.drive,
    driving: b.driving,
  })),
  orb: game.orb ? { x: Math.round(game.orb.points[0].x), y: Math.round(game.orb.points[0].y) } : null,
  running: game.running,
  screen: game.screen,
  level: game.level.id,
});

if (shot) {
  runShot(shot);
} else {
  game.last = performance.now();
  game.accumulator = 0;
  requestAnimationFrame(frame);
}
