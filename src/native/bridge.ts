import { Capacitor, registerPlugin } from '@capacitor/core';

interface F7NativePlugin {
  initAds(opts: { removeAds: boolean }): Promise<{ ready: boolean }>;
  setBannerVisible(opts: { visible: boolean }): Promise<{ visible: boolean }>;
  showInterstitial(): Promise<{ shown: boolean }>;
  showRewarded(opts: { placement: string }): Promise<{ rewarded: boolean }>;
  purchaseRemoveAds(): Promise<{ purchased: boolean; price?: string }>;
  restorePurchases(): Promise<{ removeAds: boolean }>;
  shareGame(opts: { title: string; text: string; url: string }): Promise<void>;
  openStoreRating(): Promise<void>;
  getSafeAreaInsets(): Promise<{ top: number; bottom: number }>;
}

const F7Native = registerPlugin<F7NativePlugin>('F7Native');

export const PLAY_STORE_PACKAGE = 'com.f7developer.ironkeepsiege';
export const PLAY_STORE_URL = `https://play.google.com/store/apps/details?id=${PLAY_STORE_PACKAGE}`;

class NativeBridge {
  public readonly isNative = Capacitor.isNativePlatform();
  private removeAds = false;
  private lastInterstitialAt = 0;

  public async init(removeAds: boolean): Promise<void> {
    this.removeAds = removeAds;
    if (this.isNative) {
      try {
        await F7Native.initAds({ removeAds });
        const insets = await F7Native.getSafeAreaInsets();
        document.documentElement.style.setProperty('--safe-top', `${Math.max(0, insets.top)}px`);
        document.documentElement.style.setProperty('--safe-bottom', `${Math.max(0, insets.bottom)}px`);
      } catch {
        // Fallback CSS env(safe-area-inset-*) remains active
      }
    }
  }

  public async setRemoveAds(purchased: boolean): Promise<void> {
    this.removeAds = purchased;
    if (this.isNative) {
      try {
        await F7Native.setBannerVisible({ visible: !purchased });
      } catch {
        // ignore
      }
    }
  }

  public async setBannerVisible(visible: boolean): Promise<void> {
    if (this.removeAds) visible = false;
    if (this.isNative) {
      try {
        await F7Native.setBannerVisible({ visible });
      } catch {
        // ignore
      }
    }
  }

  /** Policy-compliant: only called at natural breaks (Boss defeat / Province expansion) with 120s cooldown */
  public async tryShowNaturalInterstitial(): Promise<boolean> {
    if (this.removeAds) return false;
    const now = Date.now();
    if (now - this.lastInterstitialAt < 120_000) return false;
    this.lastInterstitialAt = now;

    if (this.isNative) {
      try {
        const res = await F7Native.showInterstitial();
        return !!res.shown;
      } catch {
        return false;
      }
    }
    return false;
  }

  public async showRewardedAd(placement: string): Promise<boolean> {
    if (this.isNative) {
      try {
        const res = await F7Native.showRewarded({ placement });
        return !!res.rewarded;
      } catch {
        return false;
      }
    }
    // Web / HTML5 preview graceful simulated rewarded ad completion
    await new Promise((r) => setTimeout(r, 900));
    return true;
  }

  public async purchaseRemoveAds(): Promise<boolean> {
    if (this.isNative) {
      try {
        const res = await F7Native.purchaseRemoveAds();
        if (res.purchased) {
          await this.setRemoveAds(true);
        }
        return !!res.purchased;
      } catch {
        return false;
      }
    }
    // Web preview simulation for testing Remove Ads flow
    await new Promise((r) => setTimeout(r, 600));
    await this.setRemoveAds(true);
    return true;
  }

  public async restorePurchases(): Promise<boolean> {
    if (this.isNative) {
      try {
        const res = await F7Native.restorePurchases();
        if (res.removeAds) {
          await this.setRemoveAds(true);
        }
        return !!res.removeAds;
      } catch {
        return false;
      }
    }
    return this.removeAds;
  }

  public async shareGame(wave: number, provinceName: string): Promise<void> {
    const text = `I am defending ${provinceName} at Wave ${wave} in Iron Keep: Siege Idle! Can your fortress withstand the Siege Bosses?`;
    if (this.isNative) {
      try {
        await F7Native.shareGame({ title: 'Iron Keep: Siege Idle', text, url: PLAY_STORE_URL });
        return;
      } catch {
        // fallback below
      }
    }
    if (navigator.share) {
      await navigator.share({ title: 'Iron Keep: Siege Idle', text, url: PLAY_STORE_URL }).catch(() => {});
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(`${text} ${PLAY_STORE_URL}`).catch(() => {});
    }
  }

  public async rateGame(): Promise<void> {
    if (this.isNative) {
      try {
        await F7Native.openStoreRating();
        return;
      } catch {
        // fallback
      }
    }
    window.open(PLAY_STORE_URL, '_blank', 'noopener');
  }
}

export const nativeBridge = new NativeBridge();
