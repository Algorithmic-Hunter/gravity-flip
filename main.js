/**
 * main.js
 * Application entry point wiring UI overlays, progression shop, input, audio, and game loop.
 */

import { StorageManager } from './storage.js';
import { ProgressionManager } from './progression.js';
import { AudioController } from './audio.js';
import { InputHandler } from './input.js';
import { GravityFlipGame, GAME_STATE } from './game.js';
import { showRewardedAd } from './ads.js';

document.addEventListener('DOMContentLoaded', () => {
  const storage = new StorageManager();
  const progression = new ProgressionManager(storage);
  const audio = new AudioController(storage);

  const canvas = document.getElementById('game-canvas');
  const hud = document.getElementById('hud');
  const hudDistance = document.getElementById('hud-distance');
  const hudBest = document.getElementById('hud-best');
  const hudCoins = document.getElementById('hud-coins');
  const tutorialHint = document.getElementById('tutorial-hint');

  const screenMenu = document.getElementById('screen-menu');
  const menuCoins = document.getElementById('menu-coins');
  const menuBest = document.getElementById('menu-best');
  const btnPlay = document.getElementById('btn-play');
  const btnSkinLab = document.getElementById('btn-skin-lab');

  const screenGameOver = document.getElementById('screen-gameover');
  const newBestBadge = document.getElementById('new-best-badge');
  const goDistance = document.getElementById('go-distance');
  const goBest = document.getElementById('go-best');
  const goCoins = document.getElementById('go-coins');
  const btnRetry = document.getElementById('btn-retry');
  const btnRewardDouble = document.getElementById('btn-reward-double');
  const btnHome = document.getElementById('btn-home');
  const rewardStatus = document.getElementById('reward-status');

  const screenSkins = document.getElementById('screen-skins');
  const skinlabCoins = document.getElementById('skinlab-coins');
  const skinGrid = document.getElementById('skin-grid');
  const btnSkinsBack = document.getElementById('btn-skins-back');

  const soundButtons = [
    document.getElementById('btn-sound-hud'),
    document.getElementById('btn-sound-menu')
  ];

  let lastRunCoinsEarned = 0;
  let rewardClaimedForRun = false;

  function blurActiveElement() {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
  }

  function syncSoundButtons() {
    const muted = audio.isMuted();
    soundButtons.forEach((btn) => {
      if (!btn) return;
      btn.classList.toggle('muted', muted);
      const onIcon = btn.querySelector('.icon-sound-on');
      const offIcon = btn.querySelector('.icon-sound-off');
      if (onIcon) onIcon.classList.toggle('hidden', muted);
      if (offIcon) offIcon.classList.toggle('hidden', !muted);
    });
  }

  function syncPersistentStats() {
    const coins = storage.getCoins();
    const best = storage.getBestDistance();
    menuCoins.textContent = String(coins);
    menuBest.textContent = `${best}m`;
    hudBest.textContent = `${best}m`;
    hudCoins.textContent = String(coins);
    skinlabCoins.textContent = String(coins);
  }

  function showOnlyScreen(target) {
    screenMenu.classList.toggle('hidden', target !== 'menu');
    screenGameOver.classList.toggle('hidden', target !== 'gameover');
    screenSkins.classList.toggle('hidden', target !== 'skins');
    hud.classList.toggle('hidden', target !== 'playing');
  }

  function renderSkinLab() {
    skinlabCoins.textContent = String(storage.getCoins());
    const skins = progression.getAllSkins();
    skinGrid.innerHTML = '';

    skins.forEach((skin) => {
      const card = document.createElement('div');
      card.className = `skin-card${skin.equipped ? ' equipped' : ''}`;
      card.setAttribute('role', 'listitem');

      const preview = document.createElement('div');
      preview.className = 'skin-preview';
      preview.style.background = `radial-gradient(circle, ${skin.trailColor} 0%, rgba(5,8,20,0.4) 75%)`;

      const core = document.createElement('div');
      core.className = 'skin-preview-core';
      core.style.background = skin.primaryColor;
      core.style.boxShadow = `0 0 16px ${skin.glowColor}`;
      preview.appendChild(core);

      const nameEl = document.createElement('div');
      nameEl.className = 'skin-name';
      nameEl.textContent = skin.name;

      const btn = document.createElement('button');
      btn.type = 'button';

      if (skin.equipped) {
        btn.className = 'skin-btn equipped-state';
        btn.textContent = 'EQUIPPED';
        btn.disabled = true;
      } else if (skin.unlocked) {
        btn.className = 'skin-btn equip-state';
        btn.textContent = 'EQUIP';
      } else if (skin.canAfford) {
        btn.className = 'skin-btn buy-state';
        btn.innerHTML = `<span class="coin-icon"></span> ${skin.price}`;
      } else {
        btn.className = 'skin-btn locked-insufficient';
        btn.innerHTML = `<span class="coin-icon"></span> ${skin.price}`;
        btn.disabled = true;
      }

      btn.addEventListener('click', () => {
        blurActiveElement();
        const result = progression.purchaseOrEquip(skin.id);
        if (result.success) {
          audio.playUnlock();
          syncPersistentStats();
          renderSkinLab();
        }
      });

      card.appendChild(preview);
      card.appendChild(nameEl);
      card.appendChild(btn);
      skinGrid.appendChild(card);
    });
  }

  const game = new GravityFlipGame({
    canvas,
    storage,
    progression,
    audio,
    uiCallbacks: {
      onRunStart: () => {
        showOnlyScreen('playing');
        hudDistance.textContent = '0m';
        hudBest.textContent = `${storage.getBestDistance()}m`;
        hudCoins.textContent = String(storage.getCoins());
        tutorialHint.classList.remove('hidden');
      },
      onFirstFlip: () => {
        tutorialHint.classList.add('hidden');
      },
      onHudUpdate: ({ distance, best, totalCoins }) => {
        hudDistance.textContent = `${distance}m`;
        hudBest.textContent = `${best}m`;
        hudCoins.textContent = String(totalCoins);
      },
      onGameOver: ({ distance, best, runCoins, totalCoins, isNewBest }) => {
        tutorialHint.classList.add('hidden');
        lastRunCoinsEarned = runCoins;
        rewardClaimedForRun = false;

        goDistance.textContent = `${distance}m`;
        goBest.textContent = `${best}m`;
        goCoins.textContent = `+${runCoins}`;
        newBestBadge.classList.toggle('hidden', !isNewBest);

        const sdkAvailable = Boolean(window.CrazyGames && window.CrazyGames.SDK);
        if (runCoins > 0 && sdkAvailable) {
          btnRewardDouble.classList.remove('hidden');
          btnRewardDouble.disabled = false;
        } else {
          btnRewardDouble.classList.add('hidden');
        }
        rewardStatus.classList.add('hidden');
        rewardStatus.textContent = '';

        menuCoins.textContent = String(totalCoins);
        menuBest.textContent = `${best}m`;
        showOnlyScreen('gameover');
      }
    }
  });

  const input = new InputHandler(canvas, () => {
    if (game.state === GAME_STATE.PLAYING) {
      game.handleFlipInput();
    }
  });

  btnPlay.addEventListener('click', () => {
    blurActiveElement();
    game.startNewRun();
  });

  btnRetry.addEventListener('click', () => {
    blurActiveElement();
    game.startNewRun();
  });

  btnHome.addEventListener('click', () => {
    blurActiveElement();
    syncPersistentStats();
    game.returnToMenu();
    showOnlyScreen('menu');
  });

  btnSkinLab.addEventListener('click', () => {
    blurActiveElement();
    audio.unlock();
    renderSkinLab();
    showOnlyScreen('skins');
  });

  btnSkinsBack.addEventListener('click', () => {
    blurActiveElement();
    syncPersistentStats();
    showOnlyScreen('menu');
  });

  btnRewardDouble.addEventListener('click', () => {
    blurActiveElement();
    if (rewardClaimedForRun || lastRunCoinsEarned <= 0) return;
    btnRewardDouble.disabled = true;

    showRewardedAd(
      () => {
        rewardClaimedForRun = true;
        storage.addCoins(lastRunCoinsEarned);
        const doubledTotal = lastRunCoinsEarned * 2;
        goCoins.textContent = `+${doubledTotal}`;
        syncPersistentStats();
        audio.playUnlock();
        btnRewardDouble.classList.add('hidden');
        rewardStatus.textContent = `2X BONUS APPLIED (+${lastRunCoinsEarned} COINS)!`;
        rewardStatus.classList.remove('hidden');
      },
      {
        onAdError: () => {
          btnRewardDouble.disabled = false;
          rewardStatus.textContent = 'Ad unavailable right now.';
          rewardStatus.classList.remove('hidden');
        }
      }
    );
  });

  soundButtons.forEach((btn) => {
    if (!btn) return;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      blurActiveElement();
      audio.toggleMute();
      syncSoundButtons();
    });
  });

  window.addEventListener('resize', () => {
    game.resize();
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      game.resetFrameClock();
    }
  });

  canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

  syncSoundButtons();
  syncPersistentStats();
  showOnlyScreen('menu');
  game.startLoop();

  window.__gravityFlipCleanup = () => input.destroy();
});
