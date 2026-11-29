// TUMBLEWORKS particles: dust puffs, wood splinters, sparks and confetti.
// Purely visual — they never touch the physics, so they can be lavish.
export function createParticles() {
  return { list: [] };
}

function add(list, x, y, vx, vy, life, size, color, gravity, shape) {
  list.push({ x, y, vx, vy, life, maxLife: life, size, color, gravity, shape });
}

export function burstDust(particles, x, y, count = 8) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const sp = 20 + Math.random() * 70;
    add(particles.list, x, y, Math.cos(a) * sp, Math.sin(a) * sp - 30, 0.5 + Math.random() * 0.5, 3 + Math.random() * 5, '#cbb59a', 60, 'circle');
  }
}

export function burstSplinters(particles, x, y, count = 10) {
  const colors = ['#b07a3e', '#8a5c2a', '#d29a55'];
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const sp = 80 + Math.random() * 220;
    add(particles.list, x, y, Math.cos(a) * sp, Math.sin(a) * sp - 60, 0.6 + Math.random() * 0.6, 2 + Math.random() * 4, colors[i % colors.length], 500, 'rect');
  }
}

export function burstSparks(particles, x, y, count = 16) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const sp = 150 + Math.random() * 350;
    add(particles.list, x, y, Math.cos(a) * sp, Math.sin(a) * sp, 0.25 + Math.random() * 0.35, 2 + Math.random() * 3, i % 2 ? '#ffcf3f' : '#ff7a3f', 300, 'circle');
  }
}

export function burstConfetti(particles, x, y, count = 60) {
  const colors = ['#ff5d73', '#2e86e4', '#3fae5a', '#f2c230', '#9b5de5'];
  for (let i = 0; i < count; i += 1) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
    const sp = 200 + Math.random() * 380;
    add(particles.list, x, y, Math.cos(a) * sp, Math.sin(a) * sp, 1.2 + Math.random() * 1.2, 4 + Math.random() * 5, colors[i % colors.length], 420, 'rect');
  }
}

export function stepParticles(particles, dt) {
  for (const p of particles.list) {
    p.life -= dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.99;
  }
  particles.list = particles.list.filter((p) => p.life > 0);
}
