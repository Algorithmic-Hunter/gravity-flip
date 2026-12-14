/**
 * game.js
 * Core game loop, delta-time physics, procedural neon tunnel renderer, and state machine.
 */

import { Player } from './player.js';
import { ObstacleManager } from './obstacles.js';
import { ParticleSystem } from './particles.js';
import { onGameplayStart, onGameplayStop, showMidgameAd } from './ads.js';

export const GAME_STATE = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  GAMEOVER: 'GAMEOVER'
};

export class GravityFlipGame {
  constructor({ canvas, storage, progression, audio, uiCallbacks }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.storage = storage;
    this.progression = progression;
    this.audio = audio;
    this.ui = uiCallbacks;

    this.state = GAME_STATE.MENU;
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.ceilingY = 90;
    this.floorY = 450;

    this.player = new Player();
    this.obstacles = new ObstacleManager();
    this.particles = new ParticleSystem();

    this.baseSpeed = 410;
    this.maxSpeed = 920;
    this.scrollSpeed = this.baseSpeed;
    this.distanceMeters = 0;
    this.runCoins = 0;
    this.isNewBest = false;
    this.deathsSinceAd = 0;

    this.time = 0;
    this.gridOffset = 0;
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.stars = this._createStars(55);

    this.rafId = null;
    this.lastTimestamp = 0;

    this.resize();
    this.player.reset(this.floorY, this.ceilingY, this.width);
  }

  _createStars(count) {
    const arr = new Array(count);
    for (let i = 0; i < count; i++) {
      arr[i] = {
        rx: Math.random(),
        ry: Math.random(),
        size: 0.8 + Math.random() * 1.8,
        speed: 0.08 + Math.random() * 0.25,
        alpha: 0.25 + Math.random() * 0.65
      };
    }
    return arr;
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, rect.width);
    this.height = Math.max(420, rect.height);

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const corridorHeight = Math.max(250, Math.min(420, this.height * 0.56));
    const centerY = this.height * 0.52;
    this.ceilingY = Math.round(centerY - corridorHeight * 0.5);
    this.floorY = Math.round(centerY + corridorHeight * 0.5);

    this.player.onResize(this.floorY, this.ceilingY, this.width);
    this.obstacles.onResize(this.floorY, this.ceilingY);
  }

  startLoop() {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      const dt = Math.min(0.05, Math.max(0, rawDt));
      this.lastTimestamp = now;

      this.update(dt);
      this.render();

      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  resetFrameClock() {
    this.lastTimestamp = performance.now();
  }

  startNewRun() {
    this.audio.unlock();
    this.audio.startAmbient();

    this.state = GAME_STATE.PLAYING;
    this.scrollSpeed = this.baseSpeed;
    this.distanceMeters = 0;
    this.runCoins = 0;
    this.isNewBest = false;
    this.shakeTime = 0;

    this.particles.clear();
    this.player.reset(this.floorY, this.ceilingY, this.width);
    this.obstacles.reset(this.width);

    onGameplayStart();
    if (this.ui.onRunStart) {
      this.ui.onRunStart();
    }
  }

  returnToMenu() {
    this.state = GAME_STATE.MENU;
    this.audio.stopAmbient();
    this.particles.clear();
    this.obstacles.reset(this.width);
    this.player.reset(this.floorY, this.ceilingY, this.width);
  }

  handleFlipInput() {
    if (this.state !== GAME_STATE.PLAYING) return;
    const activeSkin = this.progression.getActiveSkin();
    this.player.flip(this.particles, activeSkin, this.audio);

    if (this.ui.onFirstFlip) {
      this.ui.onFirstFlip();
    }
  }

  update(dt) {
    this.time += dt;

    const visualSpeed = this.state === GAME_STATE.PLAYING ? this.scrollSpeed : 180;
    this.gridOffset = (this.gridOffset + visualSpeed * dt) % 48;

    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      s.rx -= (s.speed * visualSpeed * dt) / Math.max(800, this.width);
      if (s.rx < 0) s.rx += 1;
    }

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }

    if (this.state === GAME_STATE.MENU) {
      this.player.y = this.floorY - this.player.size;
      const skin = this.progression.getActiveSkin();
      this.player.trailTimer += dt;
      if (this.player.trailTimer >= 0.04) {
        this.player.trailTimer = 0;
        this.particles.emitTrail(this.player.x + 4, this.player.y + this.player.size * 0.5, skin.trailColor, 180);
      }
      this.particles.update(dt);
      return;
    }

    if (this.state !== GAME_STATE.PLAYING) {
      this.particles.update(dt);
      return;
    }

    this.scrollSpeed = Math.min(this.maxSpeed, this.baseSpeed + this.distanceMeters * 0.42);
    this.distanceMeters += (this.scrollSpeed * dt) / 28;

    const activeSkin = this.progression.getActiveSkin();
    this.player.update(dt, this.floorY, this.ceilingY, this.scrollSpeed, this.particles, activeSkin);
    this.obstacles.update(dt, this.scrollSpeed, this.distanceMeters, this.floorY, this.ceilingY, this.width);
    this.particles.update(dt);

    const { collectedThisFrame, crashed } = this.obstacles.checkCollisions(
      this.player,
      this.particles,
      this.audio
    );

    if (collectedThisFrame > 0) {
      this.runCoins += collectedThisFrame;
      this.storage.addCoins(collectedThisFrame);
    }

    if (this.ui.onHudUpdate) {
      this.ui.onHudUpdate({
        distance: Math.floor(this.distanceMeters),
        best: Math.max(this.storage.getBestDistance(), Math.floor(this.distanceMeters)),
        totalCoins: this.storage.getCoins()
      });
    }

    if (crashed) {
      this._triggerGameOver();
    }
  }

  _triggerGameOver() {
    this.state = GAME_STATE.GAMEOVER;
    this.audio.stopAmbient();
    this.audio.playCrash();

    const activeSkin = this.progression.getActiveSkin();
    this.particles.emitExplosion(
      this.player.x + this.player.size * 0.5,
      this.player.y + this.player.size * 0.5,
      activeSkin.primaryColor
    );

    this.shakeTime = 0.28;
    this.shakeIntensity = 11;

    const finalDist = Math.floor(this.distanceMeters);
    this.isNewBest = this.storage.updateBestDistance(finalDist);

    onGameplayStop();

    this.deathsSinceAd += 1;
    if (this.deathsSinceAd >= 3) {
      this.deathsSinceAd = 0;
      showMidgameAd({
        onAdStarted: () => this.audio.setMuted(true),
        onAdFinished: () => this.audio.setMuted(this.storage.isMuted()),
        onAdError: () => this.audio.setMuted(this.storage.isMuted())
      });
    }

    if (this.ui.onGameOver) {
      this.ui.onGameOver({
        distance: finalDist,
        best: this.storage.getBestDistance(),
        runCoins: this.runCoins,
        totalCoins: this.storage.getCoins(),
        isNewBest: this.isNewBest
      });
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.save();

    if (this.shakeTime > 0) {
      const mag = (this.shakeTime / 0.28) * this.shakeIntensity;
      const sx = (Math.random() - 0.5) * mag * 2;
      const sy = (Math.random() - 0.5) * mag * 2;
      ctx.translate(sx, sy);
    }

    const bgGrad = ctx.createLinearGradient(0, 0, 0, this.height);
    bgGrad.addColorStop(0, '#04060e');
    bgGrad.addColorStop(0.5, '#091128');
    bgGrad.addColorStop(1, '#04060e');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      ctx.fillStyle = `rgba(180, 220, 255, ${s.alpha})`;
      ctx.beginPath();
      ctx.arc(s.rx * this.width, s.ry * this.height, s.size, 0, Math.PI * 2);
      ctx.fill();
    }

    const tunnelGrad = ctx.createLinearGradient(0, this.ceilingY, 0, this.floorY);
    tunnelGrad.addColorStop(0, 'rgba(157, 78, 221, 0.22)');
    tunnelGrad.addColorStop(0.5, 'rgba(8, 16, 38, 0.86)');
    tunnelGrad.addColorStop(1, 'rgba(0, 243, 255, 0.18)');
    ctx.fillStyle = tunnelGrad;
    ctx.fillRect(0, this.ceilingY, this.width, this.floorY - this.ceilingY);

    ctx.strokeStyle = 'rgba(0, 243, 255, 0.08)';
    ctx.lineWidth = 1;
    const cell = 48;
    for (let x = -this.gridOffset; x < this.width; x += cell) {
      ctx.beginPath();
      ctx.moveTo(x, this.ceilingY);
      ctx.lineTo(x, this.floorY);
      ctx.stroke();
    }
    for (let y = this.ceilingY + cell; y < this.floorY; y += cell) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }

    this._renderBoundaryRails(ctx);
    this.obstacles.render(ctx);
    this.particles.render(ctx);

    if (this.state !== GAME_STATE.GAMEOVER) {
      const activeSkin = this.progression.getActiveSkin();
      this.player.render(ctx, activeSkin, this.time);
    }

    ctx.restore();
  }

  _renderBoundaryRails(ctx) {
    ctx.save();

    ctx.shadowColor = '#9d4edd';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#c77dff';
    ctx.fillRect(0, this.ceilingY - 4, this.width, 4);

    ctx.shadowColor = '#00f3ff';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#00f3ff';
    ctx.fillRect(0, this.floorY, this.width, 4);

    ctx.restore();
  }
}
