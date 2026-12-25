const CRASH_SOUND_URLS = [
  '/assets/aistudio/ElevenLabs_Interior_car_crash_sounds__glass_shattering_and_metal_bending_e5ea306e.mp3',
  '/assets/aistudio/u_mgq59j5ayf-sound-effect-car-crash-394903_d028500d.mp3',
] as const;

export class RaceAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private oscMain: OscillatorNode | null = null;
  private oscSub: OscillatorNode | null = null;
  private oscHarm: OscillatorNode | null = null;
  private turboOsc: OscillatorNode | null = null;
  private turboGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private nitroGain: GainNode | null = null;
  private nitroFilter: BiquadFilterNode | null = null;
  private screechGain: GainNode | null = null;
  private screechFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private crashBuffers: AudioBuffer[] = [];
  private crashLoading = false;
  private muted = false;
  private initialized = false;
  private volumeScale = 0.65;
  private lastGear = 1;
  private lastCrashAt = 0;

  private makeDistortionCurve(amount: number): Float32Array<ArrayBuffer> {
    const samples = 256;
    const buffer = new ArrayBuffer(samples * 4);
    const curve = new Float32Array(buffer);
    const deg = Math.PI / 180;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx?.state === 'suspended') void this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      this.ctx = ctx;

      // Dynamics compressor keeps engine + nitro + big crashes punchy without harsh clipping
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.knee.value = 18;
      comp.ratio.value = 4.5;
      comp.attack.value = 0.004;
      comp.release.value = 0.14;
      comp.connect(ctx.destination);
      this.compressor = comp;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : this.volumeScale;
      master.connect(comp);
      this.masterGain = master;

      // Stereo-friendly noise buffer for nitro jet, tire screech, and crash debris
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;

      // Rich multi-oscillator engine synth with subtle exhaust grit
      const eGain = ctx.createGain();
      eGain.gain.value = 0;
      const eFilter = ctx.createBiquadFilter();
      eFilter.type = 'lowpass';
      eFilter.frequency.value = 480;
      eFilter.Q.value = 2.6;

      const shaper = ctx.createWaveShaper();
      shaper.curve = this.makeDistortionCurve(14);
      shaper.oversample = '2x';

      const oMain = ctx.createOscillator();
      oMain.type = 'sawtooth';
      oMain.frequency.value = 64;

      const oSub = ctx.createOscillator();
      oSub.type = 'triangle';
      oSub.frequency.value = 32;

      const oHarm = ctx.createOscillator();
      oHarm.type = 'square';
      oHarm.frequency.value = 128;

      const subGain = ctx.createGain();
      subGain.gain.value = 0.6;
      const harmGain = ctx.createGain();
      harmGain.gain.value = 0.22;

      oMain.connect(shaper);
      oSub.connect(subGain);
      subGain.connect(shaper);
      oHarm.connect(harmGain);
      harmGain.connect(shaper);

      shaper.connect(eFilter);
      eFilter.connect(eGain);
      eGain.connect(master);

      oMain.start();
      oSub.start();
      oHarm.start();

      this.oscMain = oMain;
      this.oscSub = oSub;
      this.oscHarm = oHarm;
      this.engineGain = eGain;
      this.engineFilter = eFilter;

      // High-RPM turbo spool whistle
      const tOsc = ctx.createOscillator();
      tOsc.type = 'sine';
      tOsc.frequency.value = 1100;
      const tGain = ctx.createGain();
      tGain.gain.value = 0;
      tOsc.connect(tGain);
      tGain.connect(master);
      tOsc.start();
      this.turboOsc = tOsc;
      this.turboGain = tGain;

      // Dual-filtered nitro jet roar
      const nSrc = ctx.createBufferSource();
      nSrc.buffer = buf;
      nSrc.loop = true;
      const nFilt = ctx.createBiquadFilter();
      nFilt.type = 'bandpass';
      nFilt.frequency.value = 720;
      nFilt.Q.value = 1.4;
      const nGain = ctx.createGain();
      nGain.gain.value = 0;
      nSrc.connect(nFilt);
      nFilt.connect(nGain);
      nGain.connect(master);
      nSrc.start();
      this.nitroGain = nGain;
      this.nitroFilter = nFilt;

      // Dynamic tire screech
      const sSrc = ctx.createBufferSource();
      sSrc.buffer = buf;
      sSrc.loop = true;
      const sFilt = ctx.createBiquadFilter();
      sFilt.type = 'bandpass';
      sFilt.frequency.value = 1750;
      sFilt.Q.value = 6.5;
      const sGain = ctx.createGain();
      sGain.gain.value = 0;
      sSrc.connect(sFilt);
      sFilt.connect(sGain);
      sGain.connect(master);
      sSrc.start();
      this.screechGain = sGain;
      this.screechFilter = sFilt;

      this.initialized = true;
      void this.loadCrashBuffers();
    } catch {
      // ignore audio initialization failures
    }
  }

  private async loadCrashBuffers(): Promise<void> {
    if (this.crashLoading || !this.ctx || this.crashBuffers.length > 0) return;
    this.crashLoading = true;
    const ctx = this.ctx;
    try {
      const results = await Promise.all(
        CRASH_SOUND_URLS.map(async (url) => {
          try {
            const res = await fetch(url);
            if (!res.ok) return null;
            const arr = await res.arrayBuffer();
            return await ctx.decodeAudioData(arr);
          } catch {
            return null;
          }
        })
      );
      this.crashBuffers = results.filter((b): b is AudioBuffer => b !== null);
    } finally {
      this.crashLoading = false;
    }
  }

  public setVolume(masterPct: number, sfxPct: number): void {
    const m = Math.max(0, Math.min(1, masterPct / 100));
    const s = Math.max(0, Math.min(1, sfxPct / 100));
    this.volumeScale = m * s * 0.9;
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volumeScale, this.ctx.currentTime, 0.04);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volumeScale, this.ctx.currentTime, 0.04);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playGearShiftPop(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(340, now);
    filt.Q.value = 1.6;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.095, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    src.connect(filt);
    filt.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.095);
  }

  public update(
    active: boolean,
    speedRatio: number,
    gear: number,
    nitroStage: 0 | 1 | 2 | 3,
    drifting: boolean
  ): void {
    if (
      !this.initialized ||
      !this.ctx ||
      !this.engineGain ||
      !this.oscMain ||
      !this.oscSub ||
      !this.oscHarm ||
      !this.engineFilter
    ) {
      return;
    }
    const now = this.ctx.currentTime;
    if (!active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      this.turboGain?.gain.setTargetAtTime(0, now, 0.08);
      this.nitroGain?.gain.setTargetAtTime(0, now, 0.08);
      this.screechGain?.gain.setTargetAtTime(0, now, 0.06);
      return;
    }

    if (gear > this.lastGear && speedRatio > 0.16) {
      this.playGearShiftPop();
    }
    this.lastGear = gear;

    const rpm = Math.min(1, Math.max(0.18, (speedRatio * 6 - (gear - 1)) * 0.74 + 0.24));
    const baseFreq = 52 + rpm * 128 + speedRatio * 56 + (nitroStage > 0 ? 34 : 0);

    this.oscMain.frequency.setTargetAtTime(baseFreq, now, 0.032);
    this.oscSub.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.032);
    this.oscHarm.frequency.setTargetAtTime(baseFreq * 1.498, now, 0.032); // rich power-fifth bark

    this.engineFilter.frequency.setTargetAtTime(
      340 + rpm * 1150 + (nitroStage > 0 ? 680 : 0),
      now,
      0.045
    );

    this.engineGain.gain.setTargetAtTime(0.065 + speedRatio * 0.065, now, 0.055);

    if (this.turboOsc && this.turboGain) {
      const turboActive = Math.max(0, rpm - 0.52) + (nitroStage > 0 ? 0.5 : 0);
      this.turboOsc.frequency.setTargetAtTime(
        1050 + rpm * 1650 + nitroStage * 420,
        now,
        0.06
      );
      this.turboGain.gain.setTargetAtTime(Math.min(0.045, turboActive * 0.025), now, 0.06);
    }

    if (this.nitroGain && this.nitroFilter) {
      this.nitroFilter.frequency.setTargetAtTime(
        nitroStage === 3 ? 1350 : nitroStage === 2 ? 980 : 720,
        now,
        0.05
      );
      this.nitroGain.gain.setTargetAtTime(
        nitroStage === 3 ? 0.24 : nitroStage === 2 ? 0.18 : nitroStage === 1 ? 0.13 : 0,
        now,
        0.05
      );
    }

    if (this.screechGain && this.screechFilter) {
      const screechFreq = 1520 + Math.sin(now * 24) * 140 + speedRatio * 220;
      this.screechFilter.frequency.setTargetAtTime(screechFreq, now, 0.04);
      this.screechGain.gain.setTargetAtTime(drifting && speedRatio > 0.18 ? 0.068 : 0, now, 0.045);
    }
  }

  public playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    vol = 0.11
  ): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playPickup(isLarge = false): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const base = isLarge ? 587 : 494;
    this.playTone(base, base * 1.25, 0.1, 'triangle', 0.11);
    window.setTimeout(() => {
      this.playTone(base * 1.5, base * 2, 0.16, 'sine', 0.1);
    }, 55);
  }

  public playGoHorn(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    this.playTone(523.25, 523.25, 0.24, 'sawtooth', 0.08);
    this.playTone(659.25, 659.25, 0.24, 'triangle', 0.1);
    this.playTone(1046.5, 1080, 0.34, 'sine', 0.11);
  }

  public playVictory(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      window.setTimeout(() => {
        this.playTone(f, f * 1.01, idx === 3 ? 0.55 : 0.2, 'triangle', 0.12);
      }, idx * 110);
    });
  }

  /**
   * Plays one of the two uploaded crash sound effects at random through the race mixer.
   * Falls back to the layered procedural crash synth while buffers finish loading.
   */
  public playCrash(intensity = 0.75): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastCrashAt < 95) return;
    this.lastCrashAt = nowMs;

    const k = Math.max(0.25, Math.min(1.25, intensity));
    const now = this.ctx.currentTime;

    if (this.crashBuffers.length > 0) {
      const idx = Math.floor(Math.random() * this.crashBuffers.length);
      const buffer = this.crashBuffers[idx];
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = 0.94 + Math.random() * 0.12;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(Math.min(1.15, 0.9 * k), now);
      src.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);
      return;
    }

    if (!this.noiseBuffer) return;

    // 1. Sub-bass body impact thump
    const thudOsc = this.ctx.createOscillator();
    const thudGain = this.ctx.createGain();
    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(115 + k * 40, now);
    thudOsc.frequency.exponentialRampToValueAtTime(28, now + 0.26);
    thudGain.gain.setValueAtTime(0.32 * k, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    thudOsc.connect(thudGain);
    thudGain.connect(this.masterGain);
    thudOsc.start(now);
    thudOsc.stop(now + 0.32);

    // 2. Heavy metal crunch / scrape burst
    const crunchSrc = this.ctx.createBufferSource();
    crunchSrc.buffer = this.noiseBuffer;
    const crunchFilt = this.ctx.createBiquadFilter();
    crunchFilt.type = 'bandpass';
    crunchFilt.frequency.setValueAtTime(1250 * k + 350, now);
    crunchFilt.frequency.exponentialRampToValueAtTime(180, now + 0.34);
    crunchFilt.Q.value = 0.8;
    const crunchGain = this.ctx.createGain();
    crunchGain.gain.setValueAtTime(Math.min(0.34, 0.26 * k), now);
    crunchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    crunchSrc.connect(crunchFilt);
    crunchFilt.connect(crunchGain);
    crunchGain.connect(this.masterGain);
    crunchSrc.start(now);
    crunchSrc.stop(now + 0.38);

    // 3. Metallic clang / chassis ring partials
    const freqs = [245 * (0.92 + Math.random() * 0.16), 418 * (0.9 + Math.random() * 0.2)];
    for (const f of freqs) {
      const mOsc = this.ctx.createOscillator();
      mOsc.type = 'square';
      mOsc.frequency.setValueAtTime(f, now);
      mOsc.frequency.exponentialRampToValueAtTime(f * 0.42, now + 0.2);
      const mFilt = this.ctx.createBiquadFilter();
      mFilt.type = 'bandpass';
      mFilt.frequency.value = f * 1.4;
      mFilt.Q.value = 4.5;
      const mGain = this.ctx.createGain();
      mGain.gain.setValueAtTime(0.09 * k, now);
      mGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      mOsc.connect(mFilt);
      mFilt.connect(mGain);
      mGain.connect(this.masterGain);
      mOsc.start(now);
      mOsc.stop(now + 0.24);
    }

    // 4. Trailing debris / glass sparkle scatter
    const scatterSrc = this.ctx.createBufferSource();
    scatterSrc.buffer = this.noiseBuffer;
    const scatterFilt = this.ctx.createBiquadFilter();
    scatterFilt.type = 'highpass';
    scatterFilt.frequency.value = 2800;
    const scatterGain = this.ctx.createGain();
    scatterGain.gain.setValueAtTime(0.11 * k, now + 0.04);
    scatterGain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    scatterSrc.connect(scatterFilt);
    scatterFilt.connect(scatterGain);
    scatterGain.connect(this.masterGain);
    scatterSrc.start(now + 0.03);
    scatterSrc.stop(now + 0.46);
  }

  public dispose(): void {
    try {
      this.oscMain?.stop();
      this.oscSub?.stop();
      this.oscHarm?.stop();
      this.turboOsc?.stop();
      this.compressor?.disconnect();
      void this.ctx?.close();
    } catch {
      // ignore
    }
    this.initialized = false;
  }
}
