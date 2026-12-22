import { SettingsState, TacticalId } from './types';

/**
 * Studio ElevenLabs Audio Engine v2.2 for Iron Keep: Siege Idle
 * - Multi-variation round-robin Foley SFX (FFmpeg silence-trimmed & mobile-speaker mastered)
 * - Master DynamicsCompressor limiter on SFX bus (prevents clipping during heavy Boss waves)
 * - Automatic smooth SFX ducking while George / Harry Voiceover lines play
 * - Pure sunlit outdoor wind ambience (zero musical instruments / BGM)
 */
class MedievalAudioEngine {
  private ctx: AudioContext | null = null;
  private sfxBus: GainNode | null = null;
  private sfxDuckGain: GainNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private voGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private loadingStarted = false;
  private windSource: AudioBufferSourceNode | null = null;
  private activeVoSource: AudioBufferSourceNode | null = null;
  private lastPlayedMs = new Map<string, number>();
  private lastVariantIdx = new Map<string, number>();

  private settings: SettingsState = {
    theme: 'light',
    sfxEnabled: true,
    ambienceEnabled: true,
    sfxVolume: 0.8,
    ambienceVolume: 0.35,
    floatingNumbers: true,
    screenShake: true,
  };

  private readonly AUDIO_FILES: Record<string, string> = {
    // Mastered Foley SFX (multi-variation round-robin pools)
    wind: './assets/audio/sfx_wind_ambience.mp3',
    arrow_1: './assets/audio/sfx_arrow_1.mp3',
    arrow_2: './assets/audio/sfx_arrow_2.mp3',
    arrow_3: './assets/audio/sfx_arrow_3.mp3',
    ballista: './assets/audio/sfx_ballista.mp3',
    boulder_1: './assets/audio/sfx_boulder_1.mp3',
    boulder_2: './assets/audio/sfx_boulder_2.mp3',
    steel_1: './assets/audio/sfx_steel_1.mp3',
    steel_2: './assets/audio/sfx_steel_2.mp3',
    wall_1: './assets/audio/sfx_wall_1.mp3',
    wall_2: './assets/audio/sfx_wall_2.mp3',
    oil: './assets/audio/sfx_oil_sizzle.mp3',
    horn: './assets/audio/sfx_boss_horn.mp3',
    coin_1: './assets/audio/sfx_coin_1.mp3',
    coin_2: './assets/audio/sfx_coin_2.mp3',
    upgrade: './assets/audio/sfx_upgrade_forge.mp3',
    click: './assets/audio/sfx_ui_click.mp3',
    // ElevenLabs Voiceovers (George & Harry)
    vo_intro: './assets/audio/vo_intro_cinematic.mp3',
    vo_boss_ram: './assets/audio/vo_boss_ram.mp3',
    vo_boss_tower: './assets/audio/vo_boss_tower.mp3',
    vo_boss_catapult: './assets/audio/vo_boss_catapult.mp3',
    vo_arrow_storm: './assets/audio/vo_arrow_storm.mp3',
    vo_trebuchet: './assets/audio/vo_trebuchet.mp3',
    vo_knight_charge: './assets/audio/vo_knight_charge.mp3',
    vo_rally: './assets/audio/vo_rally.mp3',
    vo_victory: './assets/audio/vo_victory.mp3',
  };

  public applySettings(s: SettingsState): void {
    this.settings = { ...s };
    if (this.sfxBus) {
      this.sfxBus.gain.value = s.sfxEnabled ? s.sfxVolume : 0;
    }
    if (this.voGain) {
      this.voGain.gain.value = s.sfxEnabled ? Math.min(1.0, s.sfxVolume * 1.15) : 0;
    }
    if (this.windGain) {
      this.windGain.gain.value = s.ambienceEnabled ? s.ambienceVolume * 0.42 : 0;
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();

      // Master weapons/SFX limiter chain -> crisp warm sound even in intense boss battles
      this.limiter = this.ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -12;
      this.limiter.knee.value = 12;
      this.limiter.ratio.value = 6;
      this.limiter.attack.value = 0.003;
      this.limiter.release.value = 0.09;
      this.limiter.connect(this.ctx.destination);

      this.sfxDuckGain = this.ctx.createGain();
      this.sfxDuckGain.gain.value = 1.0;
      this.sfxDuckGain.connect(this.limiter);

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.connect(this.sfxDuckGain);

      this.voGain = this.ctx.createGain();
      this.voGain.connect(this.ctx.destination);

      this.windGain = this.ctx.createGain();
      this.windGain.connect(this.ctx.destination);

      this.applySettings(this.settings);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.loadingStarted) {
      this.loadingStarted = true;
      this.preloadBuffers();
    } else if (!this.windSource && this.buffers.has('wind')) {
      this.startWindLoop();
    }
  }

  private async preloadBuffers(): Promise<void> {
    if (!this.ctx) return;
    const entries = Object.entries(this.AUDIO_FILES);
    await Promise.all(
      entries.map(async ([key, url]) => {
        try {
          const resp = await fetch(url);
          if (!resp.ok) return;
          const arr = await resp.arrayBuffer();
          if (!this.ctx) return;
          const decoded = await this.ctx.decodeAudioData(arr);
          this.buffers.set(key, decoded);
          if (key === 'wind' && !this.windSource) {
            this.startWindLoop();
          }
        } catch {
          // Graceful ignore if unavailable
        }
      })
    );
  }

  private startWindLoop(): void {
    if (!this.ctx || !this.windGain || this.windSource) return;
    const buf = this.buffers.get('wind');
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(this.windGain);
    src.start(0);
    this.windSource = src;
  }

  private duckSfx(ducked: boolean): void {
    if (!this.ctx || !this.sfxDuckGain) return;
    const t = this.ctx.currentTime;
    this.sfxDuckGain.gain.cancelScheduledValues(t);
    this.sfxDuckGain.gain.setValueAtTime(this.sfxDuckGain.gain.value, t);
    this.sfxDuckGain.gain.linearRampToValueAtTime(ducked ? 0.58 : 1.0, t + (ducked ? 0.08 : 0.25));
  }

  private pickVariant(poolName: string, keys: string[]): string {
    const prev = this.lastVariantIdx.get(poolName) ?? -1;
    let idx = Math.floor(Math.random() * keys.length);
    if (keys.length > 1 && idx === prev) {
      idx = (idx + 1) % keys.length;
    }
    this.lastVariantIdx.set(poolName, idx);
    return keys[idx];
  }

  private playBuffer(
    key: string,
    throttleKey: string,
    minGapMs: number,
    volume = 1.0,
    pitchJitter = 0.05,
    isVO = false
  ): void {
    if (!this.settings.sfxEnabled) return;
    this.unlock();
    if (!this.ctx || this.ctx.state === 'suspended') return;

    const now = performance.now();
    const prev = this.lastPlayedMs.get(throttleKey) || 0;
    if (now - prev < minGapMs) return;
    this.lastPlayedMs.set(throttleKey, now);

    const buf = this.buffers.get(key);
    if (!buf) return;

    const dest = isVO ? this.voGain : this.sfxBus;
    if (!dest) return;

    if (isVO) {
      this.stopVO();
      this.duckSfx(true);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    if (!isVO && pitchJitter > 0) {
      src.playbackRate.value = 1 + (Math.random() * 2 - 1) * pitchJitter;
    }

    const g = this.ctx.createGain();
    g.gain.value = isVO ? volume : volume * (0.94 + Math.random() * 0.12);
    src.connect(g);
    g.connect(dest);
    src.start(0);

    if (isVO) {
      this.activeVoSource = src;
      src.onended = () => {
        if (this.activeVoSource === src) {
          this.activeVoSource = null;
          this.duckSfx(false);
        }
      };
    }
  }

  public stopVO(): void {
    if (this.activeVoSource) {
      try {
        this.activeVoSource.stop();
      } catch {
        // ignore
      }
      this.activeVoSource = null;
      this.duckSfx(false);
    }
  }

  public playCinematicIntroVO(): HTMLAudioElement | null {
    if (!this.settings.sfxEnabled) return null;
    this.unlock();
    if (this.buffers.has('vo_intro') && this.ctx && this.ctx.state === 'running') {
      this.playBuffer('vo_intro', 'vo_intro', 500, 1.0, 0, true);
      return null;
    }
    const el = new Audio(this.AUDIO_FILES.vo_intro);
    el.volume = Math.min(1, this.settings.sfxVolume * 1.1);
    el.play().catch(() => {});
    return el;
  }

  public playBossVO(kind: string): void {
    if (kind === 'boss_war_ram') this.playBuffer('vo_boss_ram', 'vo_boss', 4000, 0.98, 0, true);
    else if (kind === 'boss_siege_tower') this.playBuffer('vo_boss_tower', 'vo_boss', 4000, 0.98, 0, true);
    else if (kind === 'boss_war_catapult') this.playBuffer('vo_boss_catapult', 'vo_boss', 4000, 0.98, 0, true);
  }

  public playTacticalVO(id: TacticalId): void {
    if (id === 'arrow_storm') this.playBuffer('vo_arrow_storm', 'vo_tac', 3000, 0.96, 0, true);
    else if (id === 'trebuchet_barrage') this.playBuffer('vo_trebuchet', 'vo_tac', 3000, 0.96, 0, true);
    else if (id === 'knight_charge') this.playBuffer('vo_knight_charge', 'vo_tac', 3000, 0.96, 0, true);
    else if (id === 'war_horn_rally') this.playBuffer('vo_rally', 'vo_tac', 3000, 0.96, 0, true);
  }

  public playRallyVO(): void {
    this.playBuffer('vo_rally', 'vo_rally', 6000, 0.96, 0, true);
  }

  public playVictoryVO(): void {
    this.playBuffer('vo_victory', 'vo_victory', 5000, 1.0, 0, true);
  }

  // Round-Robin Mastered Studio Foley SFX
  public playArrow(): void {
    const k = this.pickVariant('arrow', ['arrow_1', 'arrow_2', 'arrow_3']);
    this.playBuffer(k, 'arrow', 155, 0.44, 0.05);
  }

  public playBallista(): void {
    this.playBuffer('ballista', 'ballista', 240, 0.66, 0.04);
  }

  public playBoulderImpact(): void {
    const k = this.pickVariant('boulder', ['boulder_1', 'boulder_2']);
    this.playBuffer(k, 'boulder', 240, 0.86, 0.05);
  }

  public playSteelClash(): void {
    const k = this.pickVariant('steel', ['steel_1', 'steel_2']);
    this.playBuffer(k, 'steel', 180, 0.54, 0.06);
  }

  public playWallHit(): void {
    const k = this.pickVariant('wall', ['wall_1', 'wall_2']);
    this.playBuffer(k, 'wall', 240, 0.7, 0.04);
  }

  public playOilSizzle(): void {
    this.playBuffer('oil', 'oil', 500, 0.72, 0.04);
  }

  public playBossHorn(): void {
    this.playBuffer('horn', 'horn', 1400, 0.8, 0.02);
  }

  public playCoin(): void {
    const k = this.pickVariant('coin', ['coin_1', 'coin_2']);
    this.playBuffer(k, 'coin', 150, 0.58, 0.05);
  }

  public playUpgrade(): void {
    this.playBuffer('upgrade', 'upgrade', 140, 0.74, 0.03);
  }

  public playUiClick(): void {
    this.playBuffer('click', 'click', 70, 0.52, 0.04);
  }
}

export const audio = new MedievalAudioEngine();
