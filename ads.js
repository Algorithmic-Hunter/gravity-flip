/**
 * ads.js
 * Isolated CrazyGames HTML5 SDK v3 integration module.
 */

function hasCrazyGamesSDK() {
  return Boolean(
    typeof window !== 'undefined' &&
    window.CrazyGames &&
    window.CrazyGames.SDK
  );
}

export function onGameplayStart() {
  if (!hasCrazyGamesSDK()) return;
  try {
    window.CrazyGames.SDK.game.gameplayStart();
  } catch (err) {
    console.warn('[Ads] gameplayStart error:', err);
  }
}

export function onGameplayStop() {
  if (!hasCrazyGamesSDK()) return;
  try {
    window.CrazyGames.SDK.game.gameplayStop();
  } catch (err) {
    console.warn('[Ads] gameplayStop error:', err);
  }
}

export function showMidgameAd(callbacks = {}) {
  const { onAdStarted, onAdFinished, onAdError } = callbacks;

  if (!hasCrazyGamesSDK()) {
    if (typeof onAdFinished === 'function') onAdFinished();
    return;
  }

  try {
    window.CrazyGames.SDK.ad.requestAd('midgame', {
      adStarted: () => {
        if (typeof onAdStarted === 'function') onAdStarted();
      },
      adFinished: () => {
        if (typeof onAdFinished === 'function') onAdFinished();
      },
      adError: (error) => {
        if (typeof onAdError === 'function') onAdError(error);
      }
    });
  } catch (err) {
    if (typeof onAdError === 'function') onAdError(err);
  }
}

export function showRewardedAd(onReward, callbacks = {}) {
  const { onAdStarted, onAdError } = callbacks;

  if (!hasCrazyGamesSDK()) {
    if (typeof onAdError === 'function') {
      onAdError(new Error('CrazyGames SDK not loaded in local environment.'));
    }
    return false;
  }

  try {
    window.CrazyGames.SDK.ad.requestAd('rewarded', {
      adStarted: () => {
        if (typeof onAdStarted === 'function') onAdStarted();
      },
      adFinished: () => {
        if (typeof onReward === 'function') onReward();
      },
      adError: (error) => {
        if (typeof onAdError === 'function') onAdError(error);
      }
    });
    return true;
  } catch (err) {
    if (typeof onAdError === 'function') onAdError(err);
    return false;
  }
}
