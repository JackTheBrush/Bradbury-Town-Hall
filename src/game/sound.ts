class SoundEffects {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(freq: number, endFreq: number, duration: number, type: OscillatorType, volume = 0.08): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playJump(): void {
    this.tone(240, 480, 0.11, 'triangle', 0.07);
  }

  playDash(): void {
    this.tone(420, 190, 0.14, 'sawtooth', 0.05);
  }

  playPickup(): void {
    this.tone(523, 784, 0.12, 'sine', 0.08);
  }

  playShieldBreak(): void {
    this.tone(440, 140, 0.2, 'square', 0.07);
  }

  playHurt(): void {
    this.tone(190, 75, 0.22, 'sawtooth', 0.09);
  }

  playVictory(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, idx) => {
      setTimeout(() => this.tone(n, n * 1.02, 0.18, 'triangle', 0.08), idx * 90);
    });
  }

  playGameOver(): void {
    this.tone(260, 95, 0.35, 'sawtooth', 0.08);
  }
}

export const gameSfx = new SoundEffects();
