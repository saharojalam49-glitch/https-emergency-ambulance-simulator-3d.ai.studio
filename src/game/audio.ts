export class GameAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;

  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;

  private sirenOsc: OscillatorNode | null = null;
  private sirenOsc2: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private sirenOn = false;
  private sirenTime = 0;

  private hornOsc1: OscillatorNode | null = null;
  private hornOsc2: OscillatorNode | null = null;
  private hornGain: GainNode | null = null;

  private musicInterval: number | null = null;
  private musicStep = 0;

  private sfxEnabled = true;
  private musicEnabled = true;
  private volume = 0.75;
  private unlocked = false;

  public unlock(): void {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();

      this.masterGain.gain.value = this.volume;
      this.sfxGain.gain.value = this.sfxEnabled ? 1 : 0;
      this.musicGain.gain.value = this.musicEnabled ? 0.24 : 0;

      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.setupEngine();
      this.setupSiren();
      this.setupHorn();
      this.startMusicLoop();
      this.unlocked = true;
    } catch {
      // ignore audio init errors on restricted browsers
    }
  }

  public configure(settings: { sfxEnabled: boolean; musicEnabled: boolean; volume: number }): void {
    this.sfxEnabled = settings.sfxEnabled;
    this.musicEnabled = settings.musicEnabled;
    this.volume = Math.max(0, Math.min(1, settings.volume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxEnabled ? 1 : 0, this.ctx.currentTime, 0.05);
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicEnabled ? 0.24 : 0, this.ctx.currentTime, 0.08);
    }
  }

  private setupEngine(): void {
    if (!this.ctx || !this.sfxGain) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;

    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 52;

    this.engineSubOsc = this.ctx.createOscillator();
    this.engineSubOsc.type = 'triangle';
    this.engineSubOsc.frequency.value = 26;

    this.engineOsc.connect(filter);
    this.engineSubOsc.connect(filter);
    filter.connect(this.engineGain);
    this.engineGain.connect(this.sfxGain);

    this.engineOsc.start();
    this.engineSubOsc.start();
  }

  private setupSiren(): void {
    if (!this.ctx || !this.sfxGain) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1050;
    filter.Q.value = 1.6;

    this.sirenGain = this.ctx.createGain();
    this.sirenGain.gain.value = 0;

    this.sirenOsc = this.ctx.createOscillator();
    this.sirenOsc.type = 'triangle';
    this.sirenOsc.frequency.value = 680;

    this.sirenOsc2 = this.ctx.createOscillator();
    this.sirenOsc2.type = 'sawtooth';
    this.sirenOsc2.frequency.value = 684;

    const subMix = this.ctx.createGain();
    subMix.gain.value = 0.28;

    this.sirenOsc.connect(filter);
    this.sirenOsc2.connect(subMix);
    subMix.connect(filter);
    filter.connect(this.sirenGain);
    this.sirenGain.connect(this.sfxGain);

    this.sirenOsc.start();
    this.sirenOsc2.start();
  }

  private setupHorn(): void {
    if (!this.ctx || !this.sfxGain) return;
    this.hornGain = this.ctx.createGain();
    this.hornGain.gain.value = 0;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1400;

    this.hornOsc1 = this.ctx.createOscillator();
    this.hornOsc1.type = 'sawtooth';
    this.hornOsc1.frequency.value = 392; // G4

    this.hornOsc2 = this.ctx.createOscillator();
    this.hornOsc2.type = 'sawtooth';
    this.hornOsc2.frequency.value = 494; // B4

    this.hornOsc1.connect(filter);
    this.hornOsc2.connect(filter);
    filter.connect(this.hornGain);
    this.hornGain.connect(this.sfxGain);

    this.hornOsc1.start();
    this.hornOsc2.start();
  }

  private startMusicLoop(): void {
    if (this.musicInterval !== null) return;
    // Calm, uplifting rhythmic pulse (D minor pentatonic -> heroic rescue vibe)
    const bassNotes = [73.42, 73.42, 87.31, 98.0, 73.42, 73.42, 110.0, 98.0];
    const padChords: number[][] = [
      [293.66, 349.23, 440.0],
      [293.66, 349.23, 440.0],
      [261.63, 329.63, 392.0],
      [233.08, 293.66, 349.23],
    ];

    this.musicInterval = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || !this.musicEnabled || this.ctx.state !== 'running') {
        return;
      }
      const now = this.ctx.currentTime;
      const step = this.musicStep % 8;

      // Soft bass pulse
      const bOsc = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bOsc.type = 'sine';
      bOsc.frequency.setValueAtTime(bassNotes[step], now);
      bGain.gain.setValueAtTime(0.001, now);
      bGain.gain.exponentialRampToValueAtTime(0.18, now + 0.04);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      bOsc.connect(bGain);
      bGain.connect(this.musicGain);
      bOsc.start(now);
      bOsc.stop(now + 0.46);

      // Gentle rhythmic hand-drum tick on off-beats
      if (step % 2 === 0 || step === 7) {
        const dOsc = this.ctx.createOscillator();
        const dGain = this.ctx.createGain();
        dOsc.type = 'triangle';
        const baseFreq = step === 0 ? 135 : 220;
        dOsc.frequency.setValueAtTime(baseFreq, now);
        dOsc.frequency.exponentialRampToValueAtTime(62, now + 0.09);
        dGain.gain.setValueAtTime(0.14, now);
        dGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        dOsc.connect(dGain);
        dGain.connect(this.musicGain);
        dOsc.start(now);
        dOsc.stop(now + 0.12);
      }

      // Warm chord shimmer every 4 beats
      if (step % 4 === 0) {
        const chord = padChords[Math.floor((this.musicStep / 4) % padChords.length)];
        chord.forEach((freq) => {
          if (!this.ctx || !this.musicGain) return;
          const pOsc = this.ctx.createOscillator();
          const pGain = this.ctx.createGain();
          pOsc.type = 'triangle';
          pOsc.frequency.setValueAtTime(freq, now);
          pGain.gain.setValueAtTime(0.001, now);
          pGain.gain.linearRampToValueAtTime(0.045, now + 0.28);
          pGain.gain.linearRampToValueAtTime(0.001, now + 1.85);
          pOsc.connect(pGain);
          pGain.connect(this.musicGain);
          pOsc.start(now);
          pOsc.stop(now + 1.9);
        });
      }

      this.musicStep++;
    }, 480);
  }

  public update(dt: number, speedMs: number, inAmbulance: boolean, active: boolean, sirenOn: boolean, hornOn: boolean): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Engine sound scales with speed when driving
    if (this.engineOsc && this.engineSubOsc && this.engineGain) {
      const speedNorm = Math.min(1, Math.abs(speedMs) / 28);
      const targetGain = active && inAmbulance ? 0.055 + speedNorm * 0.08 : active ? 0.015 : 0;
      const targetFreq = 46 + speedNorm * 105 + Math.sin(now * 28) * 1.4;
      this.engineGain.gain.setTargetAtTime(targetGain, now, 0.08);
      this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.06);
      this.engineSubOsc.frequency.setTargetAtTime(targetFreq * 0.5, now, 0.06);
    }

    // Siren hi-lo Indian ambulance pattern + urgent wail blend
    this.sirenOn = sirenOn && active;
    if (this.sirenOsc && this.sirenOsc2 && this.sirenGain) {
      if (this.sirenOn) {
        this.sirenTime += dt;
        const cycle = this.sirenTime % 6.0;
        let freq: number;
        if (cycle < 3.5) {
          // Classic Indian Hi-Lo siren
          freq = Math.floor(this.sirenTime * 2.5) % 2 === 0 ? 780 : 1040;
        } else {
          // Rapid wail sweep
          const w = (cycle - 3.5) / 2.5;
          freq = 640 + Math.sin(w * Math.PI * 2) * 380 + 220;
        }
        this.sirenOsc.frequency.setTargetAtTime(freq, now, 0.025);
        this.sirenOsc2.frequency.setTargetAtTime(freq * 1.006, now, 0.025);
        this.sirenGain.gain.setTargetAtTime(0.085, now, 0.06);
      } else {
        this.sirenGain.gain.setTargetAtTime(0, now, 0.06);
      }
    }

    // Horn
    if (this.hornGain) {
      this.hornGain.gain.setTargetAtTime(active && hornOn ? 0.095 : 0, now, 0.02);
    }
  }

  public playCollision(strength = 0.7): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.18);
    gain.gain.setValueAtTime(Math.min(0.28, 0.12 + strength * 0.16), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playDoorLatch(open: boolean): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(open ? 190 : 280, now);
    osc.frequency.exponentialRampToValueAtTime(open ? 340 : 120, now + 0.11);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playChime(type: 'pickup' | 'load' | 'success' | 'fail'): void {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const notes =
      type === 'pickup'
        ? [523.25, 659.25]
        : type === 'load'
        ? [587.33, 783.99]
        : type === 'success'
        ? [523.25, 659.25, 783.99, 1046.5]
        : [261.63, 220.0, 174.61];

    notes.forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type === 'fail' ? 'sawtooth' : 'triangle';
      const t = now + i * (type === 'success' ? 0.11 : 0.13);
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(type === 'fail' ? 0.08 : 0.12, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public dispose(): void {
    if (this.musicInterval !== null) {
      window.clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
    try {
      this.engineOsc?.stop();
      this.engineSubOsc?.stop();
      this.sirenOsc?.stop();
      this.sirenOsc2?.stop();
      this.hornOsc1?.stop();
      this.hornOsc2?.stop();
      void this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.unlocked = false;
  }
}
