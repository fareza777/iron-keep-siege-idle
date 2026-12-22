import { SettingsState, TacticalId } from './types';

/**
 * Studio ElevenLabs Audio Engine for Iron Keep: Siege Idle
 * - High-craft ElevenLabs Foley SFX (bowstrings, ballista, boulder impacts, steel clashes, anvil, coins)
 * - Pure sunlit outdoor wind & fluttering banner ambience (strictly NO musical instruments / BGM)
 * - Dramatic ElevenLabs Narrator & Warrior Voiceovers (George & Harry)
 * - Smart limiter, pitch micro-variation, and seamless Web Audio decoding
 */
class MedievalAudioEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private voGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private loadingStarted = false;
  private windSource: AudioBufferSourceNode | null = null;
  private activeVoSource: AudioBufferSourceNode | null = null;
  private lastPlayedMs = new Map<string, number>();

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
    // Foley SFX (Non-musical)
    wind: './assets/audio/sfx_wind_ambience.mp3',
    arrow: './assets/audio/sfx_arrow_volley.mp3',
    ballista: './assets/audio/sfx_ballista.mp3',
    boulder: './assets/audio/sfx_boulder_impact.mp3',
    steel: './assets/audio/sfx_steel_clash.mp3',
    wall: './assets/audio/sfx_wall_ram.mp3',
    oil: './assets/audio/sfx_oil_sizzle.mp3',
    horn: './assets/audio/sfx_boss_horn.mp3',
    coin: './assets/audio/sfx_coin_loot.mp3',
    upgrade: './assets/audio/sfx_upgrade_forge.mp3',
    click: './assets/audio/sfx_ui_click.mp3',
    // Voiceovers (George & Harry)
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
    if (this.sfxGain) {
      this.sfxGain.gain.value = s.sfxEnabled ? s.sfxVolume : 0;
    }
    if (this.voGain) {
      this.voGain.gain.value = s.sfxEnabled ? Math.min(1.0, s.sfxVolume * 1.15) : 0;
    }
    if (this.windGain) {
      this.windGain.gain.value = s.ambienceEnabled ? s.ambienceVolume * 0.45 : 0;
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
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.connect(this.ctx.destination);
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
          // Graceful silence if offline/unavailable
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

  private playBuffer(key: string, minGapMs: number, volume = 1.0, pitchJitter = 0.06, isVO = false): void {
    if (!this.settings.sfxEnabled) return;
    this.unlock();
    if (!this.ctx || this.ctx.state === 'suspended') return;

    const now = performance.now();
    const prev = this.lastPlayedMs.get(key) || 0;
    if (now - prev < minGapMs) return;
    this.lastPlayedMs.set(key, now);

    const buf = this.buffers.get(key);
    if (!buf) return;

    const dest = isVO ? this.voGain : this.sfxGain;
    if (!dest) return;

    if (isVO) {
      this.stopVO();
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    if (!isVO && pitchJitter > 0) {
      src.playbackRate.value = 1 + (Math.random() * 2 - 1) * pitchJitter;
    }

    const g = this.ctx.createGain();
    g.gain.value = volume;
    src.connect(g);
    g.connect(dest);
    src.start(0);

    if (isVO) {
      this.activeVoSource = src;
      src.onended = () => {
        if (this.activeVoSource === src) this.activeVoSource = null;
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
    }
  }

  /** Plays the Epic ElevenLabs Cinematic Intro Narration (with HTMLAudio fallback if buffer still decoding) */
  public playCinematicIntroVO(): HTMLAudioElement | null {
    if (!this.settings.sfxEnabled) return null;
    this.unlock();
    if (this.buffers.has('vo_intro') && this.ctx && this.ctx.state === 'running') {
      this.playBuffer('vo_intro', 500, 1.0, 0, true);
      return null;
    }
    const el = new Audio(this.AUDIO_FILES.vo_intro);
    el.volume = Math.min(1, this.settings.sfxVolume * 1.1);
    el.play().catch(() => {});
    return el;
  }

  public playBossVO(kind: string): void {
    if (kind === 'boss_war_ram') this.playBuffer('vo_boss_ram', 4000, 0.98, 0, true);
    else if (kind === 'boss_siege_tower') this.playBuffer('vo_boss_tower', 4000, 0.98, 0, true);
    else if (kind === 'boss_war_catapult') this.playBuffer('vo_boss_catapult', 4000, 0.98, 0, true);
  }

  public playTacticalVO(id: TacticalId): void {
    if (id === 'arrow_storm') this.playBuffer('vo_arrow_storm', 3000, 0.95, 0, true);
    else if (id === 'trebuchet_barrage') this.playBuffer('vo_trebuchet', 3000, 0.95, 0, true);
    else if (id === 'knight_charge') this.playBuffer('vo_knight_charge', 3000, 0.95, 0, true);
    else if (id === 'war_horn_rally') this.playBuffer('vo_rally', 3000, 0.95, 0, true);
  }

  public playRallyVO(): void {
    this.playBuffer('vo_rally', 6000, 0.95, 0, true);
  }

  public playVictoryVO(): void {
    this.playBuffer('vo_victory', 5000, 1.0, 0, true);
  }

  // Hollywood Medieval Foley SFX
  public playArrow(): void {
    this.playBuffer('arrow', 110, 0.55, 0.09);
  }
  public playBallista(): void {
    this.playBuffer('ballista', 220, 0.72, 0.06);
  }
  public playBoulderImpact(): void {
    this.playBuffer('boulder', 240, 0.88, 0.08);
  }
  public playSteelClash(): void {
    this.playBuffer('steel', 160, 0.58, 0.1);
  }
  public playWallHit(): void {
    this.playBuffer('wall', 220, 0.72, 0.06);
  }
  public playOilSizzle(): void {
    this.playBuffer('oil', 450, 0.75, 0.05);
  }
  public playBossHorn(): void {
    this.playBuffer('horn', 1200, 0.82, 0.02);
  }
  public playCoin(): void {
    this.playBuffer('coin', 140, 0.65, 0.07);
  }
  public playUpgrade(): void {
    this.playBuffer('upgrade', 120, 0.78, 0.04);
  }
  public playUiClick(): void {
    this.playBuffer('click', 65, 0.62, 0.05);
  }
}

export const audio = new MedievalAudioEngine();
