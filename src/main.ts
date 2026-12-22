import './styles.css';
import { preloadAllAssets } from './engine/assetLoader';
import { audio } from './game/audio';
import { GameController } from './game/gameController';
import { nativeBridge } from './native/bridge';
import { GameUI } from './ui/appUi';

const CINEMATIC_CAPTIONS: Array<{ atMs: number; text: string }> = [
  { atMs: 0, text: 'The frontier valley stands unguarded...' },
  { atMs: 2800, text: 'Beyond the sunlit hills, iron warbands march.' },
  { atMs: 6000, text: 'Raise the walls. Muster the archers.' },
  { atMs: 8600, text: 'Forge the Iron Keep — and hold the line!' },
];

export function playCinematicIntro(): Promise<void> {
  return new Promise<void>((resolve) => {
    const overlay = document.getElementById('cinematic-intro')!;
    const subEl = document.getElementById('cinema-subtitle')!;
    const enterBtn = document.getElementById('btn-cinema-enter')!;

    overlay.style.opacity = '1';
    overlay.classList.remove('hidden');
    subEl.textContent = CINEMATIC_CAPTIONS[0].text;

    audio.unlock();
    const fallbackAudio = audio.playCinematicIntroVO();
    setTimeout(() => audio.playBossHorn(), 900);

    const timers: number[] = [];
    for (const c of CINEMATIC_CAPTIONS) {
      if (c.atMs === 0) continue;
      timers.push(
        window.setTimeout(() => {
          subEl.style.opacity = '0';
          window.setTimeout(() => {
            subEl.textContent = c.text;
            subEl.style.opacity = '1';
          }, 180);
        }, c.atMs)
      );
    }

    let finished = false;
    const closeIntro = () => {
      if (finished) return;
      finished = true;
      for (const t of timers) clearTimeout(t);
      audio.stopVO();
      if (fallbackAudio) {
        fallbackAudio.pause();
        fallbackAudio.currentTime = 0;
      }
      enterBtn.removeEventListener('click', closeIntro);
      overlay.removeEventListener('pointerdown', onAnyTap);
      overlay.style.opacity = '0';
      window.setTimeout(() => {
        overlay.classList.add('hidden');
        resolve();
      }, 420);
    };

    const onAnyTap = () => {
      // Unlock audio if user tapped mid-cinematic on mobile browser
      audio.unlock();
    };

    enterBtn.addEventListener('click', closeIntro);
    overlay.addEventListener('pointerdown', onAnyTap, { passive: true });
    // Auto-finish smoothly right after ElevenLabs narration concludes (~12.2s)
    timers.push(window.setTimeout(closeIntro, 12400));
  });
}

async function runDualSplash(assetPromise: Promise<unknown>): Promise<void> {
  const overlay = document.getElementById('splash-overlay')!;
  const stageGame = document.getElementById('splash-game')!;
  const stageF7 = document.getElementById('splash-f7')!;
  const video = document.getElementById('f7-splash-video') as HTMLVideoElement;

  let assetsReady = false;
  assetPromise.then(() => {
    assetsReady = true;
  });

  // Stage 1: Game Title Splash ("Iron Keep: Siege Idle") — smooth 2.0s hold + tap-to-continue once ready
  await new Promise<void>((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      stageGame.removeEventListener('pointerdown', onTap);
      resolve();
    };
    const onTap = () => {
      audio.unlock();
      if (assetsReady) finish();
    };
    stageGame.addEventListener('pointerdown', onTap);

    const minTimer = window.setTimeout(() => {
      if (assetsReady) finish();
      else assetPromise.then(() => finish());
    }, 2000);

    window.setTimeout(() => {
      clearTimeout(minTimer);
      finish();
    }, 4500);
  });

  // Seamless crossfade to Stage 2: Official F7 Developer Portrait Video (#07060C, edge-to-edge cover)
  stageGame.classList.remove('active');
  stageF7.classList.add('active');

  await new Promise<void>((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      video.pause();
      stageF7.removeEventListener('pointerdown', onSkip);
      resolve();
    };
    const onSkip = () => {
      audio.unlock();
      finish();
    };
    stageF7.addEventListener('pointerdown', onSkip);
    video.addEventListener('ended', finish, { once: true });
    video.addEventListener('error', finish, { once: true });

    video.currentTime = 0;
    video.play().catch(() => {
      window.setTimeout(finish, 1800);
    });

    // Official F7 Brand README safety cap
    window.setTimeout(finish, 4400);
  });

  overlay.style.opacity = '0';
  window.setTimeout(() => overlay.remove(), 460);
}

async function bootstrap(): Promise<void> {
  const fill = document.getElementById('splash-load-fill')!;
  const label = document.getElementById('splash-load-label')!;

  const assetPromise = preloadAllAssets((pct) => {
    fill.style.width = `${Math.max(12, pct)}%`;
    label.textContent = pct >= 100 ? 'Ready' : `Loading ${pct}%`;
  });

  // Start decoding ElevenLabs SFX/VO early if unlocked
  const [assets] = await Promise.all([assetPromise, runDualSplash(assetPromise)]);

  const canvas = document.getElementById('battle-canvas') as HTMLCanvasElement;
  let ui: GameUI | null = null;

  const ctrl = new GameController(canvas, assets, {
    onStateChange: () => ui?.refreshAll(false),
    onToast: (msg, tone) => ui?.showToast(msg, tone),
    onBossVictoryPrompt: (w, g, ir) => {
      audio.playVictoryVO();
      ui?.openBossVictoryModal(w, g, ir);
    },
    onOfflineReport: (rep) => ui?.openOfflineModal(rep),
  });

  ui = new GameUI(ctrl, playCinematicIntro);

  await nativeBridge.init(ctrl.state.removeAds);
  await nativeBridge.setBannerVisible(!ctrl.state.removeAds);

  window.addEventListener('resize', () => ctrl.engine.resize());
  ctrl.engine.resize();
  ctrl.start();

  // First run: play Epic Cinematic Intro with ElevenLabs VO instead of wall-of-text onboarding!
  if (!ctrl.state.onboardingDone) {
    await playCinematicIntro();
    ctrl.state.onboardingDone = true;
    if (ctrl.canClaimDailyReward()) {
      window.setTimeout(() => ui?.openDailyModal(), 350);
    }
  } else if (ctrl.canClaimDailyReward()) {
    window.setTimeout(() => ui?.openDailyModal(), 650);
  }
}

bootstrap();
