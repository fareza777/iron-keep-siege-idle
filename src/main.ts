import './styles.css';
import { preloadAllAssets } from './engine/assetLoader';
import { GameController } from './game/gameController';
import { nativeBridge } from './native/bridge';
import { GameUI } from './ui/appUi';

async function runDualSplash(assetPromise: Promise<unknown>): Promise<void> {
  const overlay = document.getElementById('splash-overlay')!;
  const stageGame = document.getElementById('splash-game')!;
  const stageF7 = document.getElementById('splash-f7')!;
  const video = document.getElementById('f7-splash-video') as HTMLVideoElement;

  // Stage 1: Game Title Splash ("Iron Keep: Siege Idle") — waits for assets + min display time (or tap to skip once ready)
  let assetsReady = false;
  assetPromise.then(() => {
    assetsReady = true;
  });

  await new Promise<void>((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      stageGame.removeEventListener('pointerdown', onTap);
      resolve();
    };
    const onTap = () => {
      if (assetsReady) finish();
    };
    stageGame.addEventListener('pointerdown', onTap);

    const minTimer = setTimeout(() => {
      if (assetsReady) {
        finish();
      } else {
        assetPromise.then(() => finish());
      }
    }, 1700);

    // Safety cap
    setTimeout(() => {
      clearTimeout(minTimer);
      finish();
    }, 4500);
  });

  // Transition to Stage 2: Official F7 Developer Brand Splash (silent portrait mp4 on #07060C)
  stageGame.classList.remove('active');
  stageF7.classList.add('active');

  await new Promise<void>((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      video.pause();
      stageF7.removeEventListener('pointerdown', finish);
      resolve();
    };
    stageF7.addEventListener('pointerdown', finish);
    video.addEventListener('ended', finish, { once: true });
    video.addEventListener('error', finish, { once: true });

    video.currentTime = 0;
    video.play().catch(() => {
      // Autoplay fallback: hold poster briefly then continue smoothly
      setTimeout(finish, 1800);
    });

    // Official F7 Brand README safety timeout (4.6s)
    setTimeout(finish, 4600);
  });

  overlay.style.opacity = '0';
  overlay.style.transition = 'opacity 0.3s ease';
  setTimeout(() => overlay.remove(), 320);
}

async function bootstrap(): Promise<void> {
  const fill = document.getElementById('splash-load-fill')!;
  const label = document.getElementById('splash-load-label')!;

  const assetPromise = preloadAllAssets((pct) => {
    fill.style.width = `${Math.max(12, pct)}%`;
    label.textContent = pct >= 100 ? 'Garrison Ready — 100%' : `Mustering Garrison... ${pct}%`;
  });

  // Run sequential Dual Splash in parallel with asset preloading
  const [assets] = await Promise.all([assetPromise, runDualSplash(assetPromise)]);

  const canvas = document.getElementById('battle-canvas') as HTMLCanvasElement;
  let ui: GameUI | null = null;

  const ctrl = new GameController(canvas, assets, {
    onStateChange: () => ui?.refreshAll(false),
    onToast: (msg, tone) => ui?.showToast(msg, tone),
    onBossVictoryPrompt: (w, g, ir) => ui?.openBossVictoryModal(w, g, ir),
    onOfflineReport: (rep) => ui?.openOfflineModal(rep),
  });

  ui = new GameUI(ctrl);

  await nativeBridge.init(ctrl.state.removeAds);
  await nativeBridge.setBannerVisible(!ctrl.state.removeAds);

  window.addEventListener('resize', () => ctrl.engine.resize());
  ctrl.engine.resize();
  ctrl.start();

  // Show 3-step interactive onboarding on first play
  if (!ctrl.state.onboardingDone) {
    setTimeout(() => ui?.openOnboardingModal(0), 250);
  } else if (ctrl.canClaimDailyReward()) {
    setTimeout(() => ui?.openDailyModal(), 650);
  }
}

bootstrap();
