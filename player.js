/**
 * player.js
 * Player runner physics, gravity flipping, squash/stretch animation, and neon rendering.
 */

export class Player {
  constructor() {
    this.size = 30;
    this.x = 140;
    this.y = 0;
    this.vy = 0;
    this.gravityDir = 1;
    this.gravityAccel = 3400;
    this.maxFallSpeed = 1450;
    this.grounded = true;

    this.scaleX = 1;
    this.scaleY = 1;
    this.rotation = 0;
    this.trailTimer = 0;
  }

  reset(floorY, ceilingY, canvasWidth) {
    this.size = Math.max(26, Math.min(34, Math.round((floorY - ceilingY) * 0.085)));
    this.x = Math.max(82, Math.min(180, canvasWidth * 0.22));
    this.gravityDir = 1;
    this.y = floorY - this.size;
    this.vy = 0;
    this.grounded = true;
    this.scaleX = 1;
    this.scaleY = 1;
    this.rotation = 0;
    this.trailTimer = 0;
  }

  onResize(floorY, ceilingY, canvasWidth) {
    const prevRatio = this.grounded
      ? (this.gravityDir === 1 ? 1 : 0)
      : Math.max(0, Math.min(1, (this.y - ceilingY) / Math.max(1, floorY - ceilingY - this.size)));

    this.size = Math.max(26, Math.min(34, Math.round((floorY - ceilingY) * 0.085)));
    this.x = Math.max(82, Math.min(180, canvasWidth * 0.22));

    if (this.grounded) {
      this.y = this.gravityDir === 1 ? floorY - this.size : ceilingY;
    } else {
      this.y = ceilingY + prevRatio * (floorY - ceilingY - this.size);
    }
  }

  flip(particles, skin, audio) {
    this.gravityDir *= -1;
    this.grounded = false;
    this.vy = this.gravityDir * 440;
    this.scaleX = 0.72;
    this.scaleY = 1.32;

    if (particles && skin) {
      particles.emitFlipBurst(
        this.x + this.size * 0.5,
        this.y + this.size * 0.5,
        skin.primaryColor,
        this.gravityDir
      );
    }
    if (audio) {
      audio.playFlip(this.gravityDir);
    }
  }

  update(dt, floorY, ceilingY, scrollSpeed, particles, skin) {
    this.vy += this.gravityDir * this.gravityAccel * dt;
    if (this.vy > this.maxFallSpeed) this.vy = this.maxFallSpeed;
    if (this.vy < -this.maxFallSpeed) this.vy = -this.maxFallSpeed;

    this.y += this.vy * dt;

    if (this.gravityDir === 1 && this.y + this.size >= floorY) {
      if (!this.grounded) {
        this.scaleX = 1.28;
        this.scaleY = 0.74;
      }
      this.y = floorY - this.size;
      this.vy = 0;
      this.grounded = true;
    }

    if (this.gravityDir === -1 && this.y <= ceilingY) {
      if (!this.grounded) {
        this.scaleX = 1.28;
        this.scaleY = 0.74;
      }
      this.y = ceilingY;
      this.vy = 0;
      this.grounded = true;
    }

    this.scaleX += (1 - this.scaleX) * Math.min(1, dt * 16);
    this.scaleY += (1 - this.scaleY) * Math.min(1, dt * 16);

    const targetRot = this.grounded ? 0 : this.gravityDir * -0.22;
    this.rotation += (targetRot - this.rotation) * Math.min(1, dt * 18);

    this.trailTimer += dt;
    if (this.trailTimer >= 0.022 && particles && skin) {
      this.trailTimer = 0;
      particles.emitTrail(
        this.x + 4,
        this.y + this.size * 0.5,
        skin.trailColor,
        scrollSpeed
      );
    }
  }

  getHitbox() {
    const pad = this.size * 0.16;
    return {
      x: this.x + pad,
      y: this.y + pad,
      width: this.size - pad * 2,
      height: this.size - pad * 2
    };
  }

  render(ctx, skin, time) {
    const cx = this.x + this.size * 0.5;
    const cy = this.y + this.size * 0.5;
    const runBob = this.grounded ? Math.sin(time * 22) * 1.6 : 0;

    ctx.save();
    ctx.translate(cx, cy + runBob);
    ctx.rotate(this.rotation);
    ctx.scale(this.scaleX, this.scaleY * this.gravityDir);

    const half = this.size * 0.5;

    ctx.shadowColor = skin.glowColor;
    ctx.shadowBlur = 18;

    ctx.fillStyle = skin.primaryColor;
    this._roundRect(ctx, -half, -half, this.size, this.size, 7);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = skin.secondaryColor;
    this._roundRect(ctx, -half * 0.52, -half * 0.52, this.size * 0.52, this.size * 0.52, 4);
    ctx.fill();

    ctx.fillStyle = '#050814';
    ctx.fillRect(half * 0.15, -half * 0.35, half * 0.58, half * 0.34);

    ctx.restore();
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
