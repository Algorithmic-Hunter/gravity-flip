/**
 * particles.js
 * Object-pooled particle engine for trails, flip bursts, coin sparkles, and crash explosions.
 */

const MAX_PARTICLES = 240;

export class ParticleSystem {
  constructor() {
    this.pool = new Array(MAX_PARTICLES);
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.pool[i] = {
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        alpha: 1,
        life: 0,
        maxLife: 0.4,
        color: '#00f3ff',
        shrink: true
      };
    }
    this.cursor = 0;
  }

  clear() {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.pool[i].active = false;
    }
  }

  spawn(x, y, vx, vy, size, maxLife, color, shrink = true) {
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % MAX_PARTICLES;

    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.size = size;
    p.alpha = 1;
    p.life = 0;
    p.maxLife = maxLife;
    p.color = color;
    p.shrink = shrink;
  }

  emitTrail(x, y, color, scrollSpeed) {
    const jitterY = (Math.random() - 0.5) * 10;
    this.spawn(
      x,
      y + jitterY,
      -scrollSpeed * 0.22 - Math.random() * 40,
      (Math.random() - 0.5) * 28,
      3.5 + Math.random() * 2.5,
      0.24 + Math.random() * 0.1,
      color,
      true
    );
  }

  emitFlipBurst(x, y, color, gravityDir) {
    for (let i = 0; i < 14; i++) {
      const angle = (Math.PI * 2 * i) / 14 + Math.random() * 0.25;
      const speed = 70 + Math.random() * 150;
      this.spawn(
        x,
        y,
        Math.cos(angle) * speed - 40,
        Math.sin(angle) * speed - gravityDir * 45,
        3 + Math.random() * 3,
        0.28 + Math.random() * 0.14,
        color,
        true
      );
    }
  }

  emitCoinSparkle(x, y) {
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 * i) / 12;
      const speed = 60 + Math.random() * 130;
      this.spawn(
        x,
        y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        2.8 + Math.random() * 2.2,
        0.3 + Math.random() * 0.12,
        i % 2 === 0 ? '#ffd166' : '#ffffff',
        true
      );
    }
  }

  emitExplosion(x, y, playerColor) {
    for (let i = 0; i < 38; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 90 + Math.random() * 320;
      const color = i % 3 === 0 ? '#ff2a6d' : i % 3 === 1 ? playerColor : '#ffffff';
      this.spawn(
        x,
        y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        3.5 + Math.random() * 4.5,
        0.45 + Math.random() * 0.3,
        color,
        true
      );
    }
  }

  update(dt) {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.pool[i];
      if (!p.active) continue;

      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha = 1 - p.life / p.maxLife;
    }
  }

  render(ctx) {
    ctx.save();
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.pool[i];
      if (!p.active) continue;

      const radius = p.shrink ? Math.max(0.5, p.size * p.alpha) : p.size;
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
