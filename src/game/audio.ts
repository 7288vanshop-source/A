const CRASH_SOUND_URLS = [
  '/assets/aistudio/ElevenLabs_Interior_car_crash_sounds__glass_shattering_and_metal_bending_e5ea306e.mp3',
  '/assets/aistudio/u_mgq59j5ayf-sound-effect-car-crash-394903_d028500d.mp3',
] as const;

export type EngineProfileId = 'v12' | 'v10' | 'v8' | 'w16' | 'flat6' | 'i6' | 'i4';

interface EngineProfileConfig {
  mainWave: OscillatorType;
  subWave: OscillatorType;
  harmWave: OscillatorType;
  harm2Wave: OscillatorType;
  baseHz: number;
  rpmSpanHz: number;
  speedSpanHz: number;
  harmRatio: number;
  harm2Ratio: number;
  subGain: number;
  harmGain: number;
  harm2Gain: number;
  drive: number;
  filterBase: number;
  filterSpan: number;
  filterQ: number;
  hasTurbo: boolean;
  turboGain: number;
  turboPitchBase: number;
  burbleDepth: number;
  burbleHz: number;
  backfireGain: number;
}

const ENGINE_PROFILES: Record<EngineProfileId, EngineProfileConfig> = {
  // Screaming high-rev V12 (Lamborghini Revuelto / Sián / Veneno / McLaren F1)
  v12: {
    mainWave: 'sawtooth',
    subWave: 'triangle',
    harmWave: 'sawtooth',
    harm2Wave: 'square',
    baseHz: 78,
    rpmSpanHz: 215,
    speedSpanHz: 95,
    harmRatio: 1.5,
    harm2Ratio: 3.0,
    subGain: 0.42,
    harmGain: 0.34,
    harm2Gain: 0.16,
    drive: 24,
    filterBase: 620,
    filterSpan: 2450,
    filterQ: 3.4,
    hasTurbo: false,
    turboGain: 0.014,
    turboPitchBase: 1450,
    burbleDepth: 0.08,
    burbleHz: 28,
    backfireGain: 0.22,
  },
  // Exotic howling V10 (R8 V10 / Viper ACR / Huracán LB)
  v10: {
    mainWave: 'sawtooth',
    subWave: 'triangle',
    harmWave: 'square',
    harm2Wave: 'sawtooth',
    baseHz: 68,
    rpmSpanHz: 185,
    speedSpanHz: 82,
    harmRatio: 1.25,
    harm2Ratio: 2.5,
    subGain: 0.5,
    harmGain: 0.28,
    harm2Gain: 0.18,
    drive: 22,
    filterBase: 540,
    filterSpan: 2150,
    filterQ: 3.1,
    hasTurbo: true,
    turboGain: 0.026,
    turboPitchBase: 1220,
    burbleDepth: 0.11,
    burbleHz: 23,
    backfireGain: 0.24,
  },
  // Brutal throaty V8 rumble (Hemi 'Cuda / McLaren V8 / Koenigsegg V8 / Pagani)
  v8: {
    mainWave: 'sawtooth',
    subWave: 'triangle',
    harmWave: 'sawtooth',
    harm2Wave: 'square',
    baseHz: 42,
    rpmSpanHz: 112,
    speedSpanHz: 58,
    harmRatio: 0.75,
    harm2Ratio: 1.333,
    subGain: 0.82,
    harmGain: 0.3,
    harm2Gain: 0.18,
    drive: 30,
    filterBase: 320,
    filterSpan: 1380,
    filterQ: 2.9,
    hasTurbo: true,
    turboGain: 0.042,
    turboPitchBase: 1100,
    burbleDepth: 0.22,
    burbleHz: 16,
    backfireGain: 0.28,
  },
  // Monstrous Quad-Turbo W16 jet (Bugatti Chiron)
  w16: {
    mainWave: 'sawtooth',
    subWave: 'sine',
    harmWave: 'sawtooth',
    harm2Wave: 'triangle',
    baseHz: 56,
    rpmSpanHz: 148,
    speedSpanHz: 74,
    harmRatio: 2.0,
    harm2Ratio: 1.498,
    subGain: 0.88,
    harmGain: 0.28,
    harm2Gain: 0.22,
    drive: 26,
    filterBase: 440,
    filterSpan: 1850,
    filterQ: 2.5,
    hasTurbo: true,
    turboGain: 0.068,
    turboPitchBase: 1580,
    burbleDepth: 0.12,
    burbleHz: 20,
    backfireGain: 0.26,
  },
  // Raspy metallic Flat-6 boxer bark (Porsche 911 GT3 RS)
  flat6: {
    mainWave: 'sawtooth',
    subWave: 'triangle',
    harmWave: 'square',
    harm2Wave: 'sawtooth',
    baseHz: 62,
    rpmSpanHz: 168,
    speedSpanHz: 76,
    harmRatio: 1.498,
    harm2Ratio: 2.99,
    subGain: 0.46,
    harmGain: 0.28,
    harm2Gain: 0.14,
    drive: 21,
    filterBase: 520,
    filterSpan: 2050,
    filterQ: 3.6,
    hasTurbo: false,
    turboGain: 0.018,
    turboPitchBase: 1380,
    burbleDepth: 0.13,
    burbleHz: 24,
    backfireGain: 0.23,
  },
  // Twin-turbo straight-6 wail + aggressive flutter (BMW M4 F82 / Valen Drift GT)
  i6: {
    mainWave: 'sawtooth',
    subWave: 'triangle',
    harmWave: 'sawtooth',
    harm2Wave: 'square',
    baseHz: 54,
    rpmSpanHz: 145,
    speedSpanHz: 68,
    harmRatio: 2.0,
    harm2Ratio: 1.5,
    subGain: 0.54,
    harmGain: 0.24,
    harm2Gain: 0.12,
    drive: 20,
    filterBase: 410,
    filterSpan: 1700,
    filterQ: 2.8,
    hasTurbo: true,
    turboGain: 0.06,
    turboPitchBase: 1260,
    burbleDepth: 0.14,
    burbleHz: 19,
    backfireGain: 0.25,
  },
  // Punchy turbo-4 street coupe + crisp BOV flutter (Dodge Dart GT)
  i4: {
    mainWave: 'sawtooth',
    subWave: 'triangle',
    harmWave: 'square',
    harm2Wave: 'triangle',
    baseHz: 48,
    rpmSpanHz: 128,
    speedSpanHz: 60,
    harmRatio: 1.5,
    harm2Ratio: 2.0,
    subGain: 0.58,
    harmGain: 0.2,
    harm2Gain: 0.14,
    drive: 18,
    filterBase: 360,
    filterSpan: 1480,
    filterQ: 2.6,
    hasTurbo: true,
    turboGain: 0.056,
    turboPitchBase: 1180,
    burbleDepth: 0.15,
    burbleHz: 17,
    backfireGain: 0.2,
  },
};

export function resolveEngineProfile(carId: string, engineSpec = ''): EngineProfileId {
  switch (carId) {
    case 'aether-xr':
    case 'obsidian-k9':
    case 'zephyr-pulse-x':
    case 'mclaren-f1-teal':
    case 'tempesta-v12':
    case 'vortex-n9':
      return 'v12';
    case 'apex-gt3-corsa':
    case 'meridian-gvr':
    case 'huracan-lb-grey':
      return 'v10';
    case 'azure-chiron':
    case 'god-eclipse-x':
      return 'w16';
    case 'stratos-e3':
      return 'flat6';
    case 'bmw-m4-f82':
    case 'valen-rs-club':
      return 'i6';
    case 'hemi-cuda-red':
    case 'solaris-f9':
    case 'nova-lmp-omega':
      return 'v8';
    case 'kuro-s140':
      return 'i4';
    default: {
      const s = engineSpec.toUpperCase();
      if (s.includes('W16')) return 'w16';
      if (s.includes('V12')) return 'v12';
      if (s.includes('V10')) return 'v10';
      if (s.includes('FLAT-6')) return 'flat6';
      if (s.includes('I6') || s.includes('V6')) return 'i6';
      if (s.includes('I4')) return 'i4';
      return 'v8';
    }
  }
}

export interface RaceAudioFrame {
  active: boolean;
  speedRatio: number;
  gear: number;
  nitroStage: 0 | 1 | 2 | 3;
  slideIntensity: number; // 0..1 continuous drift / brake lockup slip
  inTunnel: boolean;
  braking: boolean;
  scraping?: boolean;
  throttleLift?: boolean;
}

export class RaceAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private wetBus: GainNode | null = null;
  private echoDelayL: DelayNode | null = null;
  private echoDelayR: DelayNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;

  // Multi-harmonic engine bank
  private oscMain: OscillatorNode | null = null;
  private oscSub: OscillatorNode | null = null;
  private oscHarm: OscillatorNode | null = null;
  private oscHarm2: OscillatorNode | null = null;
  private subGain: GainNode | null = null;
  private harmGain: GainNode | null = null;
  private harm2Gain: GainNode | null = null;
  private shaper: WaveShaperNode | null = null;
  private burbleOsc: OscillatorNode | null = null;
  private burbleGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;

  // Turbo spool whistle
  private turboOsc: OscillatorNode | null = null;
  private turboGain: GainNode | null = null;

  // New Red-Plasma Rocket Thruster Nitro
  private nitroGain: GainNode | null = null;
  private nitroFilter: BiquadFilterNode | null = null;
  private nitroSubOsc: OscillatorNode | null = null;
  private nitroSubGain: GainNode | null = null;
  private nitroWhineOsc: OscillatorNode | null = null;
  private nitroWhineGain: GainNode | null = null;

  // Dual detuned tire screech layers
  private screechGainA: GainNode | null = null;
  private screechFilterA: BiquadFilterNode | null = null;
  private screechGainB: GainNode | null = null;
  private screechFilterB: BiquadFilterNode | null = null;

  // High-speed aerodynamic wind rush
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;

  // Continuous wall scrape hiss
  private scrapeGain: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private crashBuffers: AudioBuffer[] = [];
  private crashLoading = false;
  private muted = false;
  private initialized = false;
  private volumeScale = 0.72;
  private lastGear = 1;
  private lastSpeedRatio = 0;
  private lastCrashAt = 0;
  private lastBackfireAt = 0;
  private lastFlutterAt = 0;
  private tunnelWet = 0.08;
  private profileId: EngineProfileId = 'v10';
  private profile: EngineProfileConfig = ENGINE_PROFILES.v10;
  private lastRpm = 0.2;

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

  /**
   * Builds a lush stereo concrete tunnel impulse response with early metallic slapbacks
   * so engines, backfires, turbo flutter, tire screech, and wind roar inside tunnels.
   */
  private createTunnelImpulse(ctx: AudioContext): AudioBuffer {
    const duration = 1.65;
    const length = Math.floor(ctx.sampleRate * duration);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const channel = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const t = i / ctx.sampleRate;
        const env = Math.pow(1 - i / length, 2.35);
        // Subtle metallic concrete comb slapbacks
        const slap =
          (Math.abs(t - 0.028 - ch * 0.006) < 0.004 ? 0.85 : 0) +
          (Math.abs(t - 0.068 + ch * 0.008) < 0.005 ? 0.62 : 0) +
          (Math.abs(t - 0.118 - ch * 0.01) < 0.006 ? 0.44 : 0);
        channel[i] = ((Math.random() * 2 - 1) * env * 0.55 + slap * (Math.random() * 2 - 1) * 0.35);
      }
    }
    return impulse;
  }

  public setEngineProfile(profileId: EngineProfileId): void {
    this.profileId = profileId;
    this.profile = ENGINE_PROFILES[profileId];
    if (!this.initialized || !this.oscMain || !this.oscSub || !this.oscHarm || !this.oscHarm2) {
      return;
    }
    this.oscMain.type = this.profile.mainWave;
    this.oscSub.type = this.profile.subWave;
    this.oscHarm.type = this.profile.harmWave;
    this.oscHarm2.type = this.profile.harm2Wave;
    if (this.subGain) this.subGain.gain.value = this.profile.subGain;
    if (this.harmGain) this.harmGain.gain.value = this.profile.harmGain;
    if (this.harm2Gain) this.harm2Gain.gain.value = this.profile.harm2Gain;
    if (this.shaper) this.shaper.curve = this.makeDistortionCurve(this.profile.drive);
    if (this.engineFilter) this.engineFilter.Q.value = this.profile.filterQ;
    if (this.burbleOsc) this.burbleOsc.frequency.value = this.profile.burbleHz;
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

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -11;
      comp.knee.value = 16;
      comp.ratio.value = 5.0;
      comp.attack.value = 0.003;
      comp.release.value = 0.12;
      comp.connect(ctx.destination);
      this.compressor = comp;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : this.volumeScale;
      master.connect(comp);
      this.masterGain = master;

      // Split into dry bus + ultra-lightweight feedback delay tunnel echo (zero CPU lag)
      const dry = ctx.createGain();
      dry.gain.value = 1.0;
      dry.connect(master);
      this.dryBus = dry;

      const wet = ctx.createGain();
      wet.gain.value = 0.08;
      const delayL = ctx.createDelay(0.5);
      delayL.delayTime.value = 0.095;
      const delayR = ctx.createDelay(0.5);
      delayR.delayTime.value = 0.145;
      const fbL = ctx.createGain();
      fbL.gain.value = 0.38;
      const fbR = ctx.createGain();
      fbR.gain.value = 0.36;
      const wetFilter = ctx.createBiquadFilter();
      wetFilter.type = 'lowpass';
      wetFilter.frequency.value = 2200;

      wet.connect(delayL);
      wet.connect(delayR);
      delayL.connect(fbL);
      fbL.connect(delayR);
      delayR.connect(fbR);
      fbR.connect(delayL);
      delayL.connect(wetFilter);
      delayR.connect(wetFilter);
      wetFilter.connect(master);

      this.wetBus = wet;
      this.echoDelayL = delayL;
      this.echoDelayR = delayR;

      const sendToWorld = (node: AudioNode) => {
        node.connect(dry);
        node.connect(wet);
      };

      // Shared white noise buffer for wind, nitro jet, tire screech, backfires & scrapes
      const len = ctx.sampleRate * 2.5;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;

      // Rich 4-oscillator engine synth + LFO exhaust burble + waveshaper grit
      const eGain = ctx.createGain();
      eGain.gain.value = 0;
      const eFilter = ctx.createBiquadFilter();
      eFilter.type = 'lowpass';
      eFilter.frequency.value = this.profile.filterBase;
      eFilter.Q.value = this.profile.filterQ;

      const shaper = ctx.createWaveShaper();
      shaper.curve = this.makeDistortionCurve(this.profile.drive);

      const oMain = ctx.createOscillator();
      oMain.type = this.profile.mainWave;
      oMain.frequency.value = this.profile.baseHz;

      const oSub = ctx.createOscillator();
      oSub.type = this.profile.subWave;
      oSub.frequency.value = this.profile.baseHz * 0.5;

      const oHarm = ctx.createOscillator();
      oHarm.type = this.profile.harmWave;
      oHarm.frequency.value = this.profile.baseHz * this.profile.harmRatio;

      const oHarm2 = ctx.createOscillator();
      oHarm2.type = this.profile.harm2Wave;
      oHarm2.frequency.value = this.profile.baseHz * this.profile.harm2Ratio;

      const sGain = ctx.createGain();
      sGain.gain.value = this.profile.subGain;
      const hGain = ctx.createGain();
      hGain.gain.value = this.profile.harmGain;
      const h2Gain = ctx.createGain();
      h2Gain.gain.value = this.profile.harm2Gain;

      // LFO cam/exhaust chop (gives V8s wicked rumble & idle chop)
      const burble = ctx.createOscillator();
      burble.type = 'sine';
      burble.frequency.value = this.profile.burbleHz;
      const burbleG = ctx.createGain();
      burbleG.gain.value = 0;
      burble.connect(burbleG);
      burbleG.connect(eGain.gain);
      burble.start();

      oMain.connect(shaper);
      oSub.connect(sGain);
      sGain.connect(shaper);
      oHarm.connect(hGain);
      hGain.connect(shaper);
      oHarm2.connect(h2Gain);
      h2Gain.connect(shaper);

      shaper.connect(eFilter);
      eFilter.connect(eGain);
      sendToWorld(eGain);

      oMain.start();
      oSub.start();
      oHarm.start();
      oHarm2.start();

      this.oscMain = oMain;
      this.oscSub = oSub;
      this.oscHarm = oHarm;
      this.oscHarm2 = oHarm2;
      this.subGain = sGain;
      this.harmGain = hGain;
      this.harm2Gain = h2Gain;
      this.shaper = shaper;
      this.burbleOsc = burble;
      this.burbleGain = burbleG;
      this.engineGain = eGain;
      this.engineFilter = eFilter;

      // High-RPM turbo spool whistle
      const tOsc = ctx.createOscillator();
      tOsc.type = 'sine';
      tOsc.frequency.value = this.profile.turboPitchBase;
      const tGain = ctx.createGain();
      tGain.gain.value = 0;
      tOsc.connect(tGain);
      sendToWorld(tGain);
      tOsc.start();
      this.turboOsc = tOsc;
      this.turboGain = tGain;

      // New aggressive deep roaring Red-Plasma rocket thruster nitro
      const nSrc = ctx.createBufferSource();
      nSrc.buffer = buf;
      nSrc.loop = true;
      const nFilt = ctx.createBiquadFilter();
      nFilt.type = 'lowpass';
      nFilt.frequency.value = 520;
      nFilt.Q.value = 2.4;
      const nGain = ctx.createGain();
      nGain.gain.value = 0;
      nSrc.connect(nFilt);
      nFilt.connect(nGain);
      sendToWorld(nGain);
      nSrc.start();
      this.nitroGain = nGain;
      this.nitroFilter = nFilt;

      const nSub = ctx.createOscillator();
      nSub.type = 'sawtooth';
      nSub.frequency.value = 58;
      const nSubFilt = ctx.createBiquadFilter();
      nSubFilt.type = 'lowpass';
      nSubFilt.frequency.value = 180;
      const nSubGain = ctx.createGain();
      nSubGain.gain.value = 0;
      nSub.connect(nSubFilt);
      nSubFilt.connect(nSubGain);
      sendToWorld(nSubGain);
      nSub.start();
      this.nitroSubOsc = nSub;
      this.nitroSubGain = nSubGain;

      const nWhine = ctx.createOscillator();
      nWhine.type = 'triangle';
      nWhine.frequency.value = 290;
      const nWhineGain = ctx.createGain();
      nWhineGain.gain.value = 0;
      nWhine.connect(nWhineGain);
      sendToWorld(nWhineGain);
      nWhine.start();
      this.nitroWhineOsc = nWhine;
      this.nitroWhineGain = nWhineGain;

      // Dual detuned resonant tire screech (realistic howling rubber slip)
      const sSrcA = ctx.createBufferSource();
      sSrcA.buffer = buf;
      sSrcA.loop = true;
      const sFiltA = ctx.createBiquadFilter();
      sFiltA.type = 'bandpass';
      sFiltA.frequency.value = 1650;
      sFiltA.Q.value = 7.5;
      const sGainA = ctx.createGain();
      sGainA.gain.value = 0;
      sSrcA.connect(sFiltA);
      sFiltA.connect(sGainA);
      sendToWorld(sGainA);
      sSrcA.start();
      this.screechGainA = sGainA;
      this.screechFilterA = sFiltA;

      const sSrcB = ctx.createBufferSource();
      sSrcB.buffer = buf;
      sSrcB.loop = true;
      const sFiltB = ctx.createBiquadFilter();
      sFiltB.type = 'bandpass';
      sFiltB.frequency.value = 2380;
      sFiltB.Q.value = 9.0;
      const sGainB = ctx.createGain();
      sGainB.gain.value = 0;
      sSrcB.connect(sFiltB);
      sFiltB.connect(sGainB);
      sendToWorld(sGainB);
      sSrcB.start();
      this.screechGainB = sGainB;
      this.screechFilterB = sFiltB;

      // High-speed aerodynamic wind rush
      const wSrc = ctx.createBufferSource();
      wSrc.buffer = buf;
      wSrc.loop = true;
      const wFilt = ctx.createBiquadFilter();
      wFilt.type = 'bandpass';
      wFilt.frequency.value = 520;
      wFilt.Q.value = 0.65;
      const wGain = ctx.createGain();
      wGain.gain.value = 0;
      wSrc.connect(wFilt);
      wFilt.connect(wGain);
      sendToWorld(wGain);
      wSrc.start();
      this.windGain = wGain;
      this.windFilter = wFilt;

      // Metallic guardrail scrape sizzle
      const scSrc = ctx.createBufferSource();
      scSrc.buffer = buf;
      scSrc.loop = true;
      const scFilt = ctx.createBiquadFilter();
      scFilt.type = 'bandpass';
      scFilt.frequency.value = 3400;
      scFilt.Q.value = 2.8;
      const scGain = ctx.createGain();
      scGain.gain.value = 0;
      scSrc.connect(scFilt);
      scFilt.connect(scGain);
      sendToWorld(scGain);
      scSrc.start();
      this.scrapeGain = scGain;

      this.initialized = true;
      this.setEngineProfile(this.profileId);
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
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
    this.volumeScale = m * s;
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volumeScale, this.ctx.currentTime, 0.03);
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

  /**
   * Loud gunshot-like exhaust backfire / crackle-pop burst (echoes insanely in tunnels!).
   */
  public playBackfire(strength = 1): void {
    if (!this.ctx || !this.dryBus || !this.wetBus || !this.noiseBuffer || this.muted) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
    const now = this.ctx.currentTime;
    const vol = Math.min(0.45, this.profile.backfireGain * strength);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(520 + Math.random() * 480, now);
    filt.frequency.exponentialRampToValueAtTime(110, now + 0.14);
    filt.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    src.connect(filt);
    filt.connect(gain);
    gain.connect(this.dryBus);
    gain.connect(this.wetBus);
    src.start(now);
    src.stop(now + 0.16);

    // Punchy low tailpipe thump
    const thump = this.ctx.createOscillator();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(135 + Math.random() * 55, now);
    thump.frequency.exponentialRampToValueAtTime(36, now + 0.09);
    const tGain = this.ctx.createGain();
    tGain.gain.setValueAtTime(vol * 0.65, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    thump.connect(tGain);
    tGain.connect(this.dryBus);
    tGain.connect(this.wetBus);
    thump.start(now);
    thump.stop(now + 0.11);
  }

  /**
   * Iconic turbo wastegate flutter / blow-off valve ("STU-TU-TU-TU!") on shifts & throttle lift.
   */
  public playTurboFlutter(intensity = 1): void {
    if (!this.ctx || !this.dryBus || !this.wetBus || !this.noiseBuffer || this.muted) return;
    if (!this.profile.hasTurbo) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
    const nowMs = performance.now();
    if (nowMs - this.lastFlutterAt < 380) return;
    this.lastFlutterAt = nowMs;

    const now = this.ctx.currentTime;
    const pulses = 4 + Math.floor(Math.random() * 2);
    for (let i = 0; i < pulses; i++) {
      const t = now + i * 0.068;
      const decay = Math.pow(0.68, i);
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      const pitch = this.profile.turboPitchBase * (1.35 + (pulses - i) * 0.08);
      filt.frequency.setValueAtTime(pitch, t);
      filt.frequency.exponentialRampToValueAtTime(pitch * 0.66, t + 0.058);
      filt.Q.value = 5.5;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11 * intensity * decay, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.062);

      src.connect(filt);
      filt.connect(g);
      g.connect(this.dryBus);
      g.connect(this.wetBus);
      src.start(t);
      src.stop(t + 0.068);
    }
  }

  public update(frame: RaceAudioFrame): void;
  public update(
    active: boolean,
    speedRatio: number,
    gear: number,
    nitroStage: 0 | 1 | 2 | 3,
    drifting: boolean
  ): void;
  public update(
    arg1: RaceAudioFrame | boolean,
    speedRatioArg = 0,
    gearArg = 1,
    nitroStageArg: 0 | 1 | 2 | 3 = 0,
    driftingArg = false
  ): void {
    const frame: RaceAudioFrame =
      typeof arg1 === 'boolean'
        ? {
            active: arg1,
            speedRatio: speedRatioArg,
            gear: gearArg,
            nitroStage: nitroStageArg,
            slideIntensity: driftingArg ? 0.85 : 0,
            inTunnel: false,
            braking: false,
            scraping: false,
            throttleLift: false,
          }
        : arg1;

    if (
      !this.initialized ||
      !this.ctx ||
      !this.engineGain ||
      !this.oscMain ||
      !this.oscSub ||
      !this.oscHarm ||
      !this.oscHarm2 ||
      !this.engineFilter
    ) {
      return;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    const now = this.ctx.currentTime;
    if (!frame.active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      this.burbleGain?.gain.setTargetAtTime(0, now, 0.06);
      this.turboGain?.gain.setTargetAtTime(0, now, 0.08);
      this.nitroGain?.gain.setTargetAtTime(0, now, 0.08);
      this.nitroSubGain?.gain.setTargetAtTime(0, now, 0.08);
      this.nitroWhineGain?.gain.setTargetAtTime(0, now, 0.08);
      this.screechGainA?.gain.setTargetAtTime(0, now, 0.06);
      this.screechGainB?.gain.setTargetAtTime(0, now, 0.06);
      this.windGain?.gain.setTargetAtTime(0, now, 0.08);
      this.scrapeGain?.gain.setTargetAtTime(0, now, 0.05);
      return;
    }

    const speedRatio = Math.max(0, Math.min(1.45, frame.speedRatio));
    const p = this.profile;
    const gear = frame.gear;

    // Crossfade tunnel convolution reverb dynamically
    const targetWet = frame.inTunnel ? 0.88 : 0.08;
    this.tunnelWet += (targetWet - this.tunnelWet) * 0.14;
    if (this.wetBus) {
      this.wetBus.gain.setTargetAtTime(this.tunnelWet, now, 0.05);
    }

    // Upshift exhaust bang + turbo flutter!
    if (gear > this.lastGear && speedRatio > 0.16) {
      this.playBackfire(0.85 + speedRatio * 0.45);
      if (p.hasTurbo && speedRatio > 0.34) {
        this.playTurboFlutter(0.85 + speedRatio * 0.35);
      }
    }
    // Downshift crackle pops while braking
    if (gear < this.lastGear && speedRatio > 0.24) {
      this.playBackfire(0.95);
    }
    // Random overrun crackles while decelerating at speed
    const decelerating = frame.braking || frame.throttleLift || speedRatio < this.lastSpeedRatio - 0.008;
    const nowMs = performance.now();
    if (decelerating && speedRatio > 0.45 && nowMs - this.lastBackfireAt > 190 + Math.random() * 240) {
      this.lastBackfireAt = nowMs;
      this.playBackfire(0.55 + Math.random() * 0.45);
      if (p.hasTurbo && this.lastRpm > 0.58) {
        this.playTurboFlutter(0.75);
      }
    }

    this.lastGear = gear;
    this.lastSpeedRatio = speedRatio;

    const rpm = Math.min(1, Math.max(0.16, (speedRatio * 6 - (gear - 1)) * 0.78 + 0.2));
    this.lastRpm = rpm;

    const nitroPitch = frame.nitroStage === 3 ? 52 : frame.nitroStage === 2 ? 34 : frame.nitroStage === 1 ? 20 : 0;
    const baseFreq = p.baseHz + rpm * p.rpmSpanHz + speedRatio * p.speedSpanHz + nitroPitch;

    this.oscMain.frequency.setTargetAtTime(baseFreq, now, 0.028);
    this.oscSub.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.028);
    this.oscHarm.frequency.setTargetAtTime(baseFreq * p.harmRatio, now, 0.028);
    this.oscHarm2.frequency.setTargetAtTime(baseFreq * p.harm2Ratio, now, 0.028);

    const tunnelOpen = frame.inTunnel ? 420 : 0;
    this.engineFilter.frequency.setTargetAtTime(
      p.filterBase + rpm * p.filterSpan + nitroPitch * 14 + tunnelOpen,
      now,
      0.04
    );

    const engineVol = (0.18 + speedRatio * 0.18 + rpm * 0.06) * (frame.inTunnel ? 1.2 : 1.0);
    this.engineGain.gain.setTargetAtTime(engineVol, now, 0.042);

    // Exhaust burble / V8 chop modulation stronger at low-mid RPM
    if (this.burbleGain) {
      const burbleAmt = engineVol * p.burbleDepth * (1.15 - rpm * 0.55);
      this.burbleGain.gain.setTargetAtTime(burbleAmt, now, 0.06);
    }

    // Turbo spool whine
    if (this.turboOsc && this.turboGain) {
      const boostFactor = Math.max(0, rpm - 0.36) + (frame.nitroStage > 0 ? 0.65 : 0);
      this.turboOsc.frequency.setTargetAtTime(
        p.turboPitchBase + rpm * 2100 + frame.nitroStage * 480,
        now,
        0.055
      );
      this.turboGain.gain.setTargetAtTime(
        Math.min(0.085, boostFactor * p.turboGain * (frame.inTunnel ? 1.25 : 1)),
        now,
        0.055
      );
    }

    // Aggressive Red-Plasma rocket thruster roar + deep sub rumble + rising turbine
    if (this.nitroGain && this.nitroFilter) {
      const stage = frame.nitroStage;
      const rumble = Math.sin(now * 62) * 35;
      this.nitroFilter.frequency.setTargetAtTime(
        stage === 3 ? 980 + rumble : stage === 2 ? 720 + rumble : 480 + rumble,
        now,
        0.04
      );
      this.nitroGain.gain.setTargetAtTime(
        stage === 3 ? 0.34 : stage === 2 ? 0.25 : stage === 1 ? 0.18 : 0,
        now,
        0.04
      );
      if (this.nitroSubOsc && this.nitroSubGain) {
        this.nitroSubOsc.frequency.setTargetAtTime(
          stage === 3 ? 84 : stage === 2 ? 68 : 54,
          now,
          0.045
        );
        this.nitroSubGain.gain.setTargetAtTime(
          stage === 3 ? 0.24 : stage === 2 ? 0.18 : stage === 1 ? 0.12 : 0,
          now,
          0.045
        );
      }
      if (this.nitroWhineOsc && this.nitroWhineGain) {
        this.nitroWhineOsc.frequency.setTargetAtTime(
          stage === 3 ? 520 : stage === 2 ? 390 : 280,
          now,
          0.05
        );
        this.nitroWhineGain.gain.setTargetAtTime(
          stage === 3 ? 0.075 : stage === 2 ? 0.05 : stage === 1 ? 0.032 : 0,
          now,
          0.05
        );
      }
    }

    // Dynamic dual-layer tire screech matched continuously to slide intensity
    const slip = Math.max(0, Math.min(1, frame.slideIntensity));
    if (this.screechGainA && this.screechFilterA && this.screechGainB && this.screechFilterB) {
      const activeSlip = speedRatio > 0.14 ? slip : 0;
      const wobble = Math.sin(now * 29) * 145;
      this.screechFilterA.frequency.setTargetAtTime(1480 + wobble + speedRatio * 290, now, 0.035);
      this.screechFilterB.frequency.setTargetAtTime(2260 - wobble * 0.8 + speedRatio * 340, now, 0.035);
      this.screechGainA.gain.setTargetAtTime(activeSlip * 0.095, now, 0.04);
      this.screechGainB.gain.setTargetAtTime(activeSlip * slip * 0.055, now, 0.04);
    }

    // High-speed aerodynamic wind rush
    if (this.windGain && this.windFilter) {
      const windFactor = Math.max(0, (speedRatio - 0.3) / 0.9);
      const windCurve = windFactor * windFactor;
      this.windFilter.frequency.setTargetAtTime(360 + windFactor * 1650, now, 0.07);
      this.windGain.gain.setTargetAtTime(Math.min(0.22, windCurve * 0.2), now, 0.07);
    }

    // Guardrail scrape sparks hiss
    if (this.scrapeGain) {
      this.scrapeGain.gain.setTargetAtTime(frame.scraping && speedRatio > 0.15 ? 0.12 : 0, now, 0.03);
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
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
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
   * Plays one of the two uploaded crash sound effects at random through the echo-capable mixer.
   * Falls back to the layered procedural crash synth while buffers finish loading.
   */
  public playCrash(intensity = 0.75): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
    const nowMs = performance.now();
    if (nowMs - this.lastCrashAt < 95) return;
    this.lastCrashAt = nowMs;

    const k = Math.max(0.25, Math.min(1.25, intensity));
    const now = this.ctx.currentTime;
    const outDry = this.dryBus ?? this.masterGain;
    const outWet = this.wetBus ?? null;

    if (this.crashBuffers.length > 0) {
      const idx = Math.floor(Math.random() * this.crashBuffers.length);
      const buffer = this.crashBuffers[idx];
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = 0.94 + Math.random() * 0.12;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(Math.min(1.15, 0.9 * k), now);
      src.connect(gain);
      gain.connect(outDry);
      if (outWet) gain.connect(outWet);
      src.start(now);
      return;
    }

    if (!this.noiseBuffer) return;

    const thudOsc = this.ctx.createOscillator();
    const thudGain = this.ctx.createGain();
    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(115 + k * 40, now);
    thudOsc.frequency.exponentialRampToValueAtTime(28, now + 0.26);
    thudGain.gain.setValueAtTime(0.32 * k, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    thudOsc.connect(thudGain);
    thudGain.connect(outDry);
    if (outWet) thudGain.connect(outWet);
    thudOsc.start(now);
    thudOsc.stop(now + 0.32);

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
    crunchGain.connect(outDry);
    if (outWet) crunchGain.connect(outWet);
    crunchSrc.start(now);
    crunchSrc.stop(now + 0.38);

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
      mGain.connect(outDry);
      if (outWet) mGain.connect(outWet);
      mOsc.start(now);
      mOsc.stop(now + 0.24);
    }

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
    scatterGain.connect(outDry);
    if (outWet) scatterGain.connect(outWet);
    scatterSrc.start(now + 0.03);
    scatterSrc.stop(now + 0.46);
  }

  public dispose(): void {
    try {
      this.oscMain?.stop();
      this.oscSub?.stop();
      this.oscHarm?.stop();
      this.oscHarm2?.stop();
      this.burbleOsc?.stop();
      this.turboOsc?.stop();
      this.nitroSubOsc?.stop();
      this.nitroWhineOsc?.stop();
      this.echoDelayL?.disconnect();
      this.echoDelayR?.disconnect();
      this.compressor?.disconnect();
      void this.ctx?.close();
    } catch {
      // ignore
    }
    this.initialized = false;
  }
}
