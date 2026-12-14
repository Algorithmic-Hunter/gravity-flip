/**
 * progression.js
 * Cosmetic skins catalog, purchase validation, and equip logic.
 */

export const SKINS = [
  {
    id: 'pulse',
    name: 'PULSE',
    price: 0,
    primaryColor: '#00f3ff',
    secondaryColor: '#ffffff',
    trailColor: 'rgba(0, 243, 255, 0.65)',
    glowColor: '#00f3ff'
  },
  {
    id: 'nova',
    name: 'NOVA',
    price: 80,
    primaryColor: '#ff2a85',
    secondaryColor: '#ffe0f0',
    trailColor: 'rgba(255, 42, 133, 0.65)',
    glowColor: '#ff2a85'
  },
  {
    id: 'solar',
    name: 'SOLAR',
    price: 160,
    primaryColor: '#ffd166',
    secondaryColor: '#fff8d6',
    trailColor: 'rgba(255, 209, 102, 0.7)',
    glowColor: '#ffaa00'
  }
];

export class ProgressionManager {
  constructor(storage) {
    this.storage = storage;
  }

  getAllSkins() {
    const unlocked = this.storage.getUnlockedSkins();
    const selected = this.storage.getSelectedSkin();
    const balance = this.storage.getCoins();

    return SKINS.map((skin) => ({
      ...skin,
      unlocked: unlocked.includes(skin.id),
      equipped: selected === skin.id,
      canAfford: balance >= skin.price
    }));
  }

  getActiveSkin() {
    const selectedId = this.storage.getSelectedSkin();
    return SKINS.find((s) => s.id === selectedId) || SKINS[0];
  }

  purchaseOrEquip(skinId) {
    const skin = SKINS.find((s) => s.id === skinId);
    if (!skin) {
      return { success: false, action: 'invalid' };
    }

    if (this.storage.isSkinUnlocked(skin.id)) {
      if (this.storage.getSelectedSkin() === skin.id) {
        return { success: true, action: 'already_equipped', skin };
      }
      this.storage.setSelectedSkin(skin.id);
      return { success: true, action: 'equipped', skin };
    }

    if (this.storage.getCoins() < skin.price) {
      return { success: false, action: 'insufficient_funds', skin };
    }

    const paid = this.storage.spendCoins(skin.price);
    if (!paid) {
      return { success: false, action: 'transaction_failed', skin };
    }

    this.storage.unlockSkin(skin.id);
    this.storage.setSelectedSkin(skin.id);
    return { success: true, action: 'purchased', skin };
  }
}
