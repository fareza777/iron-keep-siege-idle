import { SettingsState } from './types';

/**
 * Historical Medieval Non-Musical Web Audio Synthesizer
 * Strictly NO musical instruments or BGM — purely outdoor wind/flapping-banner ambience
 * and crisp procedural medieval combat & UI sound effects (wood, steel, bowstrings, stone impacts).
 */
class MedievalAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private windGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private windStarted = false;
  private settings: SettingsState = {
    theme: 'light',
    sfxEnabled: true,
    ambienceEnabled: true,
    sfxVolume: 0.75,
    ambienceVolume: 0.4,
    floatingNumbers: true,
    screenShake: true,
  };
  private lastShotMs = 0;

  public applySettings(s: SettingsState): void {
    this.settings = { ...s };
    if (this.sfxGain) {
      this.sfxGain.gain.value = s.sfxEnabled ? s.sfxVolume : 0;
    }
    if (this.windGain) {
      this.windGain.gain.value = s.ambienceEnabled ? s.ambienceVolume * 0.22 : 0;
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.connect(this.ctx.destination);
      this.windGain = this.ctx.createGain();
      this.windGain.connect(this.ctx.destination);
      this.buildNoiseBuffer();
      this.applySettings(this.settings);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.windStarted && this.ctx && this.noiseBuffer && this.windGain) {
      this.startOutdoorWindAmbience();
    }
  }

  private buildNoiseBuffer(): void {
    if (!this.ctx) return;
    const sr = this.ctx.sampleRate;
    const len = sr * 3;
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      // Soft pink-ish breeze spectrum
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.14) * 0.45;
    }
    this.noiseBuffer = buf;
  }

  private startOutdoorWindAmbience(): void {
    if (!this.ctx || !this.noiseBuffer || !this.windGain) return;
    this.windStarted = true;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 1.4;

    // Gentle breeze gust LFO
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.14;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    src.connect(filter);
    filter.connect(this.windGain);
    src.start();
    lfo.start();
  }

  private ready(): boolean {
    if (!this.settings.sfxEnabled || !this.ctx || !this.sfxGain) return false;
    if (this.ctx.state === 'suspended') return false;
    return true;
  }

  /** Crisp bowstring twang + arrow whoosh */
  public playArrow(): void {
    if (!this.ready() || !this.ctx || !this.sfxGain) return;
    const now = performance.now();
    if (now - this.lastShotMs < 75) return;
    this.lastShotMs = now;

    const t = this.ctx.currentTime;
    // Quick filtered noise whoosh
    if (this.noiseBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1800, t);
      bp.frequency.exponentialRampToValueAtTime(650, t + 0.09);
      bp.Q.value = 2.4;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
      n.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      n.start(t);
      n.stop(t + 0.11);
    }
    // Subtle wood-and-bowstring snap
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220 + Math.random() * 40, t);
    osc.frequency.exponentialRampToValueAtTime(95, t + 0.06);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.11, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    osc.connect(og);
    og.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.07);
  }

  /** Heavy ballista torsion bolt snap */
  public playBallista(): void {
    if (!this.ready() || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.14);
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = 900;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(flt);
    flt.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  /** Trebuchet flaming boulder impact explosion + wood splinters */
  public playBoulderImpact(): void {
    if (!this.ready() || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    // Sub thud
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.28);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.42, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.30);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.32);

    // Debris crunch burst
    if (this.noiseBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1100, t);
      lp.frequency.exponentialRampToValueAtTime(180, t + 0.28);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.32, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.30);
      n.connect(lp);
      lp.connect(ng);
      ng.connect(this.sfxGain);
      n.start(t);
      n.stop(t + 0.32);
    }
  }

  /** Metallic sword & shield steel clash */
  public playSteelClash(): void {
    if (!this.ready() || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const freqs = [1420, 2180, 3150];
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f + Math.random() * 140, t);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = f;
      bp.Q.value = 6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.06, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.09);
    }
  }

  /** Heavy battering ram / enemy blow on castle wall */
  public playWallHit(): void {
    if (!this.ready() || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(92, t);
    osc.frequency.exponentialRampToValueAtTime(36, t + 0.14);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  /** Boiling oil sizzle */
  public playOilSizzle(): void {
    if (!this.ready() || !this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2200;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    n.connect(hp);
    hp.connect(g);
    g.connect(this.sfxGain);
    n.start(t);
    n.stop(t + 0.45);
  }

  /** Deep natural siege signal horn on Boss arrival (breath-noise + low natural resonance, not music) */
  public playBossHorn(): void {
    if (!this.ready() || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(118, t);
    osc.frequency.linearRampToValueAtTime(124, t + 0.2);
    osc.frequency.linearRampToValueAtTime(114, t + 0.95);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, t);
    lp.Q.value = 3.0;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.24, t + 0.15);
    g.gain.setValueAtTime(0.22, t + 0.65);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.05);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 1.08);
  }

  /** Minted gold coin clink */
  public playCoin(): void {
    if (!this.ready() || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1750, t);
    osc.frequency.setValueAtTime(2350, t + 0.035);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  /** Tactile carved wood & forged-iron UI click */
  public playUiClick(): void {
    if (!this.ready() || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + 0.04);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  /** Heavy masonry upgrade & fortress evolution thump */
  public playUpgrade(): void {
    if (!this.ready() || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(175, t);
    osc.frequency.exponentialRampToValueAtTime(310, t + 0.09);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.14);
  }
}

export const audio = new MedievalAudioEngine();
