/**
 * storage.js
 * Persistent localStorage wrapper with safe fallbacks and schema validation.
 */

const STORAGE_KEY = 'gravity_flip_save_v1';

const DEFAULT_DATA = {
  coins: 0,
  bestDistance: 0,
  unlockedSkins: ['pulse'],
  selectedSkin: 'pulse',
  muted: false
};

export class StorageManager {
  constructor() {
    this.data = this._load();
  }

  _load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { ...DEFAULT_DATA, unlockedSkins: [...DEFAULT_DATA.unlockedSkins] };
      }
      const parsed = JSON.parse(raw);

      const coins = Number.isFinite(parsed.coins) && parsed.coins >= 0
        ? Math.floor(parsed.coins)
        : 0;

      const bestDistance = Number.isFinite(parsed.bestDistance) && parsed.bestDistance >= 0
        ? Math.floor(parsed.bestDistance)
        : 0;

      const unlockedSkins = Array.isArray(parsed.unlockedSkins) && parsed.unlockedSkins.length > 0
        ? Array.from(new Set(['pulse', ...parsed.unlockedSkins]))
        : ['pulse'];

      const selectedSkin = typeof parsed.selectedSkin === 'string' && unlockedSkins.includes(parsed.selectedSkin)
        ? parsed.selectedSkin
        : 'pulse';

      const muted = Boolean(parsed.muted);

      return {
        coins,
        bestDistance,
        unlockedSkins,
        selectedSkin,
        muted
      };
    } catch (_err) {
      return { ...DEFAULT_DATA, unlockedSkins: [...DEFAULT_DATA.unlockedSkins] };
    }
  }

  _save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch (_err) {
      // Ignore quota or private browsing errors while keeping in-memory state intact
    }
  }

  getCoins() {
    return this.data.coins;
  }

  addCoins(amount) {
    const valid = Math.max(0, Math.floor(Number(amount) || 0));
    if (valid <= 0) return this.data.coins;
    this.data.coins += valid;
    this._save();
    return this.data.coins;
  }

  spendCoins(amount) {
    const valid = Math.max(0, Math.floor(Number(amount) || 0));
    if (valid <= 0 || this.data.coins < valid) {
      return false;
    }
    this.data.coins -= valid;
    this._save();
    return true;
  }

  getBestDistance() {
    return this.data.bestDistance;
  }

  updateBestDistance(distance) {
    const valid = Math.max(0, Math.floor(Number(distance) || 0));
    if (valid > this.data.bestDistance) {
      this.data.bestDistance = valid;
      this._save();
      return true;
    }
    return false;
  }

  getUnlockedSkins() {
    return [...this.data.unlockedSkins];
  }

  isSkinUnlocked(skinId) {
    return this.data.unlockedSkins.includes(skinId);
  }

  unlockSkin(skinId) {
    if (!this.data.unlockedSkins.includes(skinId)) {
      this.data.unlockedSkins.push(skinId);
      this._save();
    }
  }

  getSelectedSkin() {
    return this.data.selectedSkin;
  }

  setSelectedSkin(skinId) {
    if (this.data.unlockedSkins.includes(skinId)) {
      this.data.selectedSkin = skinId;
      this._save();
      return true;
    }
    return false;
  }

  isMuted() {
    return this.data.muted;
  }

  setMuted(muted) {
    this.data.muted = Boolean(muted);
    this._save();
  }
}
