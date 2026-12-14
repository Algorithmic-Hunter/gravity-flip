/**
 * obstacles.js
 * Procedural obstacle & coin spawner with fair reaction-window spacing and progressive patterns.
 */

export class ObstacleManager {
  constructor() {
    this.obstacles = [];
    this.coins = [];
    this.nextSpawnX = 650;
    this.lastSurface = 'floor';
  }

  reset(canvasWidth) {
    this.obstacles.length = 0;
    this.coins.length = 0;
    this.nextSpawnX = Math.max(580, canvasWidth * 0.8);
    this.lastSurface = 'floor';
  }

  onResize(floorY, ceilingY) {
    const tunnelHeight = floorY - ceilingY;
    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      if (obs.surface === 'floor') {
        obs.y = floorY - obs.height;
      } else if (obs.surface === 'ceiling') {
        obs.y = ceilingY;
      }
    }
    for (let i = 0; i < this.coins.length; i++) {
      const c = this.coins[i];
      if (c.lane === 'floor') {
        c.y = floorY - 34;
      } else if (c.lane === 'ceiling') {
        c.y = ceilingY + 34;
      } else {
        c.y = ceilingY + tunnelHeight * 0.5;
      }
    }
  }

  update(dt, scrollSpeed, distanceMeters, floorY, ceilingY, canvasWidth) {
    const tunnelHeight = floorY - ceilingY;

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.x -= scrollSpeed * dt;

      if (obs.type === 'mover') {
        obs.phase += obs.freq * dt;
        const travel = Math.max(10, (tunnelHeight - obs.height - 24) * 0.5);
        const center = ceilingY + tunnelHeight * 0.5 - obs.height * 0.5;
        obs.y = center + Math.sin(obs.phase) * travel;
      }

      if (obs.x + obs.width < -80) {
        this.obstacles.splice(i, 1);
      }
    }

    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.x -= scrollSpeed * dt;
      c.bobPhase += dt * 6;

      if (c.x + c.radius < -60) {
        this.coins.splice(i, 1);
      }
    }

    this.nextSpawnX -= scrollSpeed * dt;
    if (this.nextSpawnX <= canvasWidth + 120) {
      this._spawnPattern(scrollSpeed, distanceMeters, floorY, ceilingY, canvasWidth);
    }
  }

  _spawnPattern(scrollSpeed, distanceMeters, floorY, ceilingY, canvasWidth) {
    const tunnelHeight = floorY - ceilingY;
    const difficulty = Math.min(1, distanceMeters / 900);

    const minReactionTime = Math.max(0.56, 0.82 - difficulty * 0.24);
    const baseGap = scrollSpeed * minReactionTime + Math.random() * 110;

    const spawnX = Math.max(this.nextSpawnX, canvasWidth + 120);
    const roll = Math.random();

    if (distanceMeters < 110 || roll < 0.36) {
      const onFloor = this.lastSurface === 'ceiling' ? true : (this.lastSurface === 'floor' ? false : Math.random() < 0.5);
      this.lastSurface = onFloor ? 'floor' : 'ceiling';

      const spikeCount = difficulty > 0.45 && Math.random() < 0.5 ? 3 : 2;
      const spikeW = 28;
      const spikeH = Math.min(44, tunnelHeight * 0.13);
      const totalW = spikeCount * spikeW;

      this.obstacles.push({
        type: 'spikes',
        surface: onFloor ? 'floor' : 'ceiling',
        x: spawnX,
        y: onFloor ? floorY - spikeH : ceilingY,
        width: totalW,
        height: spikeH,
        count: spikeCount
      });

      this._spawnCoinArc(
        spawnX + totalW * 0.5,
        onFloor ? ceilingY + 34 : floorY - 34,
        3,
        onFloor ? 'ceiling' : 'floor'
      );

      this.nextSpawnX = spawnX + totalW + baseGap;
    } else if (roll < 0.72) {
      const onFloor = this.lastSurface !== 'floor' ? true : Math.random() < 0.35;
      this.lastSurface = onFloor ? 'floor' : 'ceiling';

      const blockW = 42 + Math.round(Math.random() * 24);
      const blockH = Math.round(tunnelHeight * (0.28 + Math.random() * 0.1));

      this.obstacles.push({
        type: 'block',
        surface: onFloor ? 'floor' : 'ceiling',
        x: spawnX,
        y: onFloor ? floorY - blockH : ceilingY,
        width: blockW,
        height: blockH
      });

      this._spawnCoinArc(
        spawnX + blockW * 0.5,
        onFloor ? ceilingY + 36 : floorY - 36,
        3,
        onFloor ? 'ceiling' : 'floor'
      );

      this.nextSpawnX = spawnX + blockW + baseGap;
    } else if (roll < 0.9 && distanceMeters >= 140) {
      const firstFloor = Math.random() < 0.5;
      const spikeW = 28;
      const spikeH = Math.min(42, tunnelHeight * 0.125);
      const w1 = spikeW * 2;
      const stagger = scrollSpeed * Math.max(0.54, 0.72 - difficulty * 0.16);

      this.obstacles.push({
        type: 'spikes',
        surface: firstFloor ? 'floor' : 'ceiling',
        x: spawnX,
        y: firstFloor ? floorY - spikeH : ceilingY,
        width: w1,
        height: spikeH,
        count: 2
      });

      const secondX = spawnX + w1 + stagger;
      const blockW = 44;
      const blockH = Math.round(tunnelHeight * 0.27);

      this.obstacles.push({
        type: 'block',
        surface: firstFloor ? 'ceiling' : 'floor',
        x: secondX,
        y: firstFloor ? ceilingY : floorY - blockH,
        width: blockW,
        height: blockH
      });

      this.lastSurface = firstFloor ? 'ceiling' : 'floor';
      this._spawnCoinArc(spawnX + w1 + stagger * 0.5, ceilingY + tunnelHeight * 0.5, 2, 'center');

      this.nextSpawnX = secondX + blockW + baseGap;
    } else {
      const moverW = 30;
      const moverH = Math.round(tunnelHeight * 0.24);
      this.lastSurface = 'none';

      this.obstacles.push({
        type: 'mover',
        surface: 'none',
        x: spawnX,
        y: ceilingY + tunnelHeight * 0.5 - moverH * 0.5,
        width: moverW,
        height: moverH,
        phase: Math.random() * Math.PI * 2,
        freq: 2.5 + difficulty * 1.4
      });

      const coinOnFloor = Math.random() < 0.5;
      this._spawnCoinArc(
        spawnX + moverW + 70,
        coinOnFloor ? floorY - 34 : ceilingY + 34,
        2,
        coinOnFloor ? 'floor' : 'ceiling'
      );
      this.nextSpawnX = spawnX + moverW + baseGap * 1.08;
    }
  }

  _spawnCoinArc(centerX, laneY, count, lane = 'center') {
    const spacing = 34;
    const startX = centerX - ((count - 1) * spacing) * 0.5;
    for (let i = 0; i < count; i++) {
      this.coins.push({
        x: startX + i * spacing,
        y: laneY,
        lane,
        radius: 11,
        bobPhase: i * 0.7
      });
    }
  }

  checkCollisions(player, particles, audio) {
    const hb = player.getHitbox();

    let collectedThisFrame = 0;
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      const cy = c.y + Math.sin(c.bobPhase) * 4;

      const closestX = Math.max(hb.x, Math.min(c.x, hb.x + hb.width));
      const closestY = Math.max(hb.y, Math.min(cy, hb.y + hb.height));
      const dx = c.x - closestX;
      const dy = cy - closestY;
      const pickRadius = c.radius + 5;

      if (dx * dx + dy * dy <= pickRadius * pickRadius) {
        this.coins.splice(i, 1);
        collectedThisFrame++;
        if (particles) particles.emitCoinSparkle(c.x, cy);
        if (audio) audio.playCoin();
      }
    }

    let crashed = false;
    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      const insetX = obs.type === 'spikes' ? 5 : 2;
      const insetY = obs.type === 'spikes' ? 4 : 2;

      const ox = obs.x + insetX;
      const oy = obs.y + insetY;
      const ow = obs.width - insetX * 2;
      const oh = obs.height - insetY * 2;

      if (
        hb.x < ox + ow &&
        hb.x + hb.width > ox &&
        hb.y < oy + oh &&
        hb.y + hb.height > oy
      ) {
        crashed = true;
        break;
      }
    }

    return { collectedThisFrame, crashed };
  }

  render(ctx) {
    ctx.save();

    for (let i = 0; i < this.obstacles.length; i++) {
      const obs = this.obstacles[i];
      ctx.shadowColor = '#ff2a6d';
      ctx.shadowBlur = 14;

      if (obs.type === 'spikes') {
        const singleW = obs.width / obs.count;
        for (let s = 0; s < obs.count; s++) {
          const sx = obs.x + s * singleW;
          ctx.fillStyle = '#ff2a6d';
          ctx.beginPath();
          if (obs.surface === 'floor') {
            ctx.moveTo(sx, obs.y + obs.height);
            ctx.lineTo(sx + singleW * 0.5, obs.y);
            ctx.lineTo(sx + singleW, obs.y + obs.height);
          } else {
            ctx.moveTo(sx, obs.y);
            ctx.lineTo(sx + singleW * 0.5, obs.y + obs.height);
            ctx.lineTo(sx + singleW, obs.y);
          }
          ctx.closePath();
          ctx.fill();

          ctx.shadowBlur = 0;
          ctx.fillStyle = '#ff8fab';
          ctx.beginPath();
          if (obs.surface === 'floor') {
            ctx.moveTo(sx + singleW * 0.3, obs.y + obs.height);
            ctx.lineTo(sx + singleW * 0.5, obs.y + obs.height * 0.32);
            ctx.lineTo(sx + singleW * 0.7, obs.y + obs.height);
          } else {
            ctx.moveTo(sx + singleW * 0.3, obs.y);
            ctx.lineTo(sx + singleW * 0.5, obs.y + obs.height * 0.68);
            ctx.lineTo(sx + singleW * 0.7, obs.y);
          }
          ctx.closePath();
          ctx.fill();
          ctx.shadowBlur = 14;
        }
      } else {
        const grad = ctx.createLinearGradient(obs.x, obs.y, obs.x + obs.width, obs.y + obs.height);
        grad.addColorStop(0, '#ff2a6d');
        grad.addColorStop(1, '#b5179e');

        ctx.fillStyle = grad;
        ctx.fillRect(obs.x, obs.y, obs.width, obs.height);

        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#ff8fab';
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x + 1, obs.y + 1, obs.width - 2, obs.height - 2);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fillRect(obs.x + obs.width * 0.38, obs.y + 6, obs.width * 0.24, obs.height - 12);
      }
    }

    for (let i = 0; i < this.coins.length; i++) {
      const c = this.coins[i];
      const cy = c.y + Math.sin(c.bobPhase) * 4;
      const pulse = 1 + Math.sin(c.bobPhase * 1.5) * 0.1;

      ctx.shadowColor = '#ffd166';
      ctx.shadowBlur = 14;

      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(c.x, cy, c.radius * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff8d6';
      ctx.beginPath();
      ctx.arc(c.x - 2.5, cy - 2.5, c.radius * 0.38, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
