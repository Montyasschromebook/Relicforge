import { RarityTier } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private noiseBuffer: AudioBuffer | null = null;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  private getCtx(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const len = ctx.sampleRate * 0.6;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainLevel = 0.08,
    endFreq?: number,
    delay = 0,
  ) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(32, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  private filteredNoise(
    duration: number,
    startFreq: number,
    endFreq: number,
    gainLevel: number,
    filterType: BiquadFilterType = 'bandpass',
    q = 2.0,
    delay = 0,
  ) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, endFreq), now + duration);
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.03);
  }

  playRollTick(step: number) {
    const base = 220 + (step % 10) * 28;
    const jitter = 0.95 + Math.random() * 0.1;
    this.tone(base * jitter, 0.04, 'triangle', 0.032, base * 0.72);
    this.filteredNoise(0.024, 1800, 900, 0.015, 'highpass', 1.2);
  }

  /** Metallic hammer-on-anvil strike for Weapon lock */
  playAnvilStrike() {
    this.tone(180, 0.14, 'triangle', 0.12, 58);
    this.tone(1140, 0.36, 'sine', 0.065, 1080, 0.002);
    this.tone(1720, 0.28, 'sine', 0.048, 1680, 0.003);
    this.tone(2490, 0.22, 'triangle', 0.03, 2410, 0.005);
    this.filteredNoise(0.09, 3200, 620, 0.075, 'bandpass', 2.4);
  }

  /** Hot metal quench steam hiss for Material lock */
  playQuench() {
    this.filteredNoise(0.38, 4200, 880, 0.085, 'bandpass', 1.8);
    this.tone(360, 0.22, 'sine', 0.055, 620, 0.02);
    this.tone(540, 0.26, 'triangle', 0.045, 780, 0.08);
  }

  /** Dramatic rising hum building into the Aura reveal */
  playRiser() {
    this.tone(140, 0.56, 'sawtooth', 0.035, 580);
    this.tone(210, 0.56, 'triangle', 0.04, 870);
    this.filteredNoise(0.54, 480, 3400, 0.035, 'bandpass', 3.0);
  }

  playStageLock(stage: 1 | 2 | 3) {
    if (stage === 1) {
      this.playAnvilStrike();
    } else if (stage === 2) {
      this.playQuench();
    } else {
      this.playRiser();
    }
  }

  playReveal(tier: RarityTier) {
    const chordMap: Record<RarityTier, number[]> = {
      Common: [262, 330, 392],
      Uncommon: [294, 370, 440, 587],
      Rare: [330, 415, 494, 659],
      Epic: [349, 440, 523, 698, 880],
      Legendary: [392, 494, 587, 784, 988, 1175],
      Mythic: [440, 554, 659, 880, 1109, 1318],
      Secret: [262, 392, 523, 659, 784, 1046, 1318],
      Custom: [392, 494, 659, 784, 988],
    };
    const isGrand = tier === 'Legendary' || tier === 'Mythic' || tier === 'Secret' || tier === 'Custom';
    if (isGrand) {
      this.tone(92, 0.45, 'triangle', 0.14, 42);
      this.filteredNoise(0.28, 2200, 320, 0.075, 'lowpass', 1.2);
    } else {
      this.tone(130, 0.22, 'triangle', 0.08, 60);
    }
    const notes = chordMap[tier];
    notes.forEach((n, i) => {
      const wave: OscillatorType = tier === 'Secret' || tier === 'Mythic' ? 'sawtooth' : i === notes.length - 1 ? 'sine' : 'triangle';
      const vol = tier === 'Secret' || tier === 'Mythic' ? 0.036 : 0.058;
      this.tone(n, 0.46 + i * 0.07, wave, vol, undefined, i * 0.048);
    });
  }

  playStrike(isCrit: boolean, combo: number) {
    const pitchBoost = Math.min(240, combo * 8);
    if (isCrit) {
      // Heavy meaty crit whoosh + metallic ring + bass punch
      this.tone(155, 0.16, 'triangle', 0.14, 46);
      this.tone(620 + pitchBoost, 0.13, 'sawtooth', 0.08, 160);
      this.tone(1280 + pitchBoost, 0.2, 'sine', 0.055, 860, 0.015);
      this.filteredNoise(0.11, 3400, 560, 0.085, 'bandpass', 1.6);
    } else {
      const j = 0.92 + Math.random() * 0.16;
      this.tone(140 * j, 0.075, 'triangle', 0.075, 68);
      this.tone((310 + pitchBoost * 0.6) * j, 0.07, 'triangle', 0.058, 120);
      this.filteredNoise(0.055, 2200, 820, 0.042, 'bandpass', 1.8);
    }
  }

  playShockwave() {
    this.tone(120, 0.34, 'sawtooth', 0.12, 36);
    this.filteredNoise(0.28, 860, 120, 0.11, 'lowpass', 1.0);
  }

  playHeal() {
    this.tone(587, 0.16, 'sine', 0.05, 784);
    this.tone(880, 0.24, 'sine', 0.045, 1175, 0.05);
  }

  playEvo() {
    [330, 440, 554, 659, 880, 1109, 1318].forEach((n, i) => {
      this.tone(n, 0.52, i % 2 === 0 ? 'triangle' : 'sine', 0.058, undefined, i * 0.06);
    });
    this.filteredNoise(0.45, 1200, 5200, 0.05, 'bandpass', 2.2, 0.08);
  }

  playEnemyHit() {
    this.tone(125, 0.18, 'sawtooth', 0.095, 48);
    this.filteredNoise(0.1, 680, 180, 0.065, 'lowpass', 1.0);
  }

  playCoin() {
    this.tone(1046, 0.08, 'sine', 0.058, undefined, 0);
    this.tone(1397, 0.2, 'triangle', 0.062, undefined, 0.045);
  }

  playVictory() {
    this.tone(130, 0.35, 'triangle', 0.1, 98);
    [392, 523, 659, 784, 1046].forEach((n, i) => {
      this.tone(n, 0.42, 'triangle', 0.072, undefined, i * 0.085);
    });
  }

  playDefeat() {
    [294, 247, 196, 147].forEach((n, i) => {
      this.tone(n, 0.36, 'sawtooth', 0.048, n * 0.92, i * 0.13);
    });
  }

  playClick() {
    this.tone(540, 0.036, 'triangle', 0.036, 360);
  }
}

export const soundEngine = new SoundEngine();
