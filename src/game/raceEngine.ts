import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RaceAudio, resolveEngineProfile } from './audio';
import { CARS, getCarById } from './cars';
import { CarEntry } from './carTypes';
import { MultiplayerClient } from './multiplayerClient';
import { MultiplayerRoom, RemoteRacerTelemetry } from './multiplayerTypes';
import { ParticlePool } from './particles';
import { calculateRaceReward } from './playerProfile';
import { buildTrackScene, BuiltTrackResult } from './trackBuilder';
import { getOriginalTrackById, ORIGINAL_TRACKS } from './tracks';
import {
  AppScreen,
  CameraMode,
  GameSettings,
  HudNotification,
  HudSnapshot,
  MinimapBlip,
  RaceBonusItem,
  RacePhase,
  RaceResultsData,
  TrackSpec,
} from './types';
import { buildCarRig, CarRig } from './vehicleBuilder';

const BEST_TIMES_STORAGE_KEY = 'track_race_best_times_v1';
const GHOST_STORAGE_KEY = 'track_race_ghost_v1';

interface GhostSample {
  t: number;
  s: number;
  l: number;
  y: number;
}

interface StoredGhost {
  timeSec: number;
  samples: GhostSample[];
}

function loadGhost(trackId: string): StoredGhost | null {
  try {
    const raw = localStorage.getItem(GHOST_STORAGE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, StoredGhost>;
    const g = map[trackId];
    return g && Array.isArray(g.samples) && g.samples.length > 2 ? g : null;
  } catch {
    return null;
  }
}

function saveGhost(trackId: string, timeSec: number, samples: GhostSample[]): boolean {
  if (samples.length < 4) return false;
  try {
    const raw = localStorage.getItem(GHOST_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, StoredGhost>) : {};
    const prev = map[trackId];
    if (prev && prev.timeSec <= timeSec) return false;
    map[trackId] = { timeSec, samples: samples.slice(0, 1200) };
    localStorage.setItem(GHOST_STORAGE_KEY, JSON.stringify(map));
    return true;
  } catch {
    return false;
  }
}

const RIVAL_SKILLS = [0.97, 0.93, 0.89, 0.85, 0.82];

function pickRandomRivals(playerCarId: string, count: number): CarEntry[] {
  const pool = CARS.filter((c) => c.id !== playerCarId);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}

export interface RaceEngineMultiplayerConfig {
  room: MultiplayerRoom;
  selfId: string;
  client: MultiplayerClient;
}

export interface RaceEngineOptions {
  playerCar?: CarEntry;
  playerName?: string;
  settings?: GameSettings;
  autoStartLaps?: number;
  multiplayer?: RaceEngineMultiplayerConfig;
}

export interface RaceEngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onResults: (results: RaceResultsData) => void;
  onScreenChange: (screen: AppScreen) => void;
  onTrackLoaded: (track: TrackSpec, summary: BuiltTrackResult['summary'], bestTimeSec: number | null) => void;
}

interface RacerState {
  id: number;
  remoteId?: string;
  isRemote?: boolean;
  name: string;
  color: string;
  isPlayer: boolean;
  skill: number;
  rig: CarRig;
  s: number;
  totalS: number;
  lateral: number;
  lateralVel: number;
  yOffset: number;
  vy: number;
  speed: number;
  steerAngle: number;
  driftDir: number;
  driftAngle: number;
  isDrifting: boolean;
  driftMetersAccum: number;
  totalDriftMeters: number;
  isAirborne: boolean;
  airStartTotalS: number;
  totalAirMeters: number;
  barrelRollActive: boolean;
  barrelRollDir: number;
  barrelRollAngle: number;
  barrelRollCount: number;
  flatSpinActive: boolean;
  flatSpinAngle: number;
  nitro: number;
  nitroStage: 0 | 1 | 2 | 3;
  nitroTimer: number;
  perfectWindowTimer: number;
  perfectUsedInBurst: boolean;
  wreckTimer: number;
  finished: boolean;
  finishTimeSec: number;
  topSpeedKmh: number;
  knockdowns: number;
  wheelSpin: number;
  bodyPitch: number;
  bodyRoll: number;
  suspensionHeave: number;
  brakeHeat: number;
  wrongWay: boolean;
  aiTargetLat: number;
  aiLatTimer: number;
  worldPos: THREE.Vector3;
  worldTan: THREE.Vector3;
  worldRight: THREE.Vector3;
  worldUp: THREE.Vector3;
  lastRampId: number;
  rampCooldown: number;
  crashAnimTimer: number;
  crashAnimDir: number;
  crashFlashTimer: number;
}

function loadBestTimes(): Record<string, number> {
  try {
    const raw = localStorage.getItem(BEST_TIMES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function saveBestTime(trackId: string, timeSec: number): { best: number; isNew: boolean } {
  const map = loadBestTimes();
  const prev = map[trackId];
  const isNew = typeof prev !== 'number' || timeSec < prev;
  if (isNew) {
    map[trackId] = timeSec;
    try {
      localStorage.setItem(BEST_TIMES_STORAGE_KEY, JSON.stringify(map));
    } catch {
      // ignore storage quota errors
    }
    return { best: timeSec, isNew: true };
  }
  return { best: prev, isNew: false };
}

export function getSavedBestTimes(): Record<string, number> {
  return loadBestTimes();
}

export class RaceEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: RaceEngineCallbacks;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly dirLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly envTarget: THREE.WebGLRenderTarget;
  private readonly particles: ParticlePool;
  private readonly audio: RaceAudio;
  private readonly isSoftwareGl: boolean;
  private readonly maxAniso: number;
  private readonly resizeObserver: ResizeObserver;

  private trackSpec: TrackSpec = ORIGINAL_TRACKS[0];
  private trackResult: BuiltTrackResult | null = null;
  private racers: RacerState[] = [];
  private playerCar: CarEntry = CARS[0];
  private playerColor = CARS[0].visual.primaryColor;
  private playerDisplayName = 'RACER';
  private playerCarName = 'RACER';
  private speedMult = 1;
  private baseTopSpeedKmh = 282;
  private accelMult = 1;
  private handlingMult = 1;
  private nitroMult = 1;

  private screen: AppScreen = 'SELECT';
  private phase: RacePhase = 'IDLE';
  private cameraMode: CameraMode = 'chase';
  private headlightsOn = false;
  private totalLaps = 2;
  private countdownTimer = 0;
  private lastCountdownInt = 0;
  private raceTimeSec = 0;
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private crashFlash = 0;
  private lastPlayerPos = 6;
  private pairCrashCooldowns = new Map<string, number>();
  private elapsed = 0;
  private previewOrbitAngle = 0.55;
  private hudEmitAccum = 0;
  private smokeAccum = 0;
  private skidAccum = 0;
  private nitroEmitAccum = 0;
  private playerScraping = false;
  private lastGearAudio = 1;
  private playerWreckCount = 0;
  private isWetTrack = false;
  private slipstreamActive = false;
  private wetSprayAccum = 0;
  private scrapeEmitAccum = 0;
  private gapToLeaderSec: number | null = null;

  // Dynamic falling rain streaks (only active on wet-asphalt tracks)
  private readonly rainCount = 160;
  private rainActiveCount = 160;
  private readonly rainMesh: THREE.InstancedMesh;
  private readonly rainOffsets: Float32Array;
  private readonly rainDummy = new THREE.Object3D();

  // Best-lap hologram ghost car
  private ghostRig: CarRig | null = null;
  private ghostMat: THREE.MeshBasicMaterial | null = null;
  private ghostPlayback: StoredGhost | null = null;
  private ghostRecording: GhostSample[] = [];
  private ghostRecordAccum = 0;

  // Real-time multiplayer state
  private mpClient: MultiplayerClient | null = null;
  private mpRoom: MultiplayerRoom | null = null;
  private mpSelfId: string | null = null;
  private mpUnsub: (() => void) | null = null;
  private remoteTelemetry = new Map<string, RemoteRacerTelemetry>();
  private mpSendAccum = 0;

  // Photo mode free-orbit camera state
  private photoModeActive = false;
  private photoYaw = 0.65;
  private photoPitch = 0.24;
  private photoDist = 7.4;
  private photoHeight = 1.1;
  private photoRoll = 0;

  // Persistent asphalt tire skid mark pool (lightweight for zero lag)
  private readonly skidCount = 220;
  private readonly skidMesh: THREE.InstancedMesh;
  private skidCursor = 0;
  private readonly skidDummy = new THREE.Object3D();
  private readonly skidZero = new THREE.Matrix4().makeScale(0, 0, 0);

  private notifications: Array<HudNotification & { ttl: number }> = [];
  private nextNotifId = 1;

  // Input state
  private keys = new Set<string>();
  private touch = {
    left: false,
    right: false,
    gas: false,
    brake: false,
    drift: false,
    nitro: false,
  };
  private nitroTapQueued = false;
  private prevGamepadNitro = false;

  // Camera smoothing state
  private camPos = new THREE.Vector3(0, 10, 20);
  private camLook = new THREE.Vector3();
  private camFov = 62;
  private camInit = false;

  // Reusable math objects (zero GC per frame)
  private readonly _tmpPos = new THREE.Vector3();
  private readonly _tmpTan = new THREE.Vector3();
  private readonly _tmpNegTan = new THREE.Vector3();
  private readonly _tmpRight = new THREE.Vector3();
  private readonly _tmpUp = new THREE.Vector3();
  private readonly _tmpTarget = new THREE.Vector3();
  private readonly _tmpCamPos = new THREE.Vector3();
  private readonly _tmpLook = new THREE.Vector3();
  private readonly _tmpBasis = new THREE.Matrix4();
  private readonly _tmpQuat = new THREE.Quaternion();
  private readonly _tmpSmokePos = new THREE.Vector3();
  private readonly _tmpSparkPos = new THREE.Vector3();

  // Loop management
  private disposed = false;
  private rafId = 0;
  private pollTimer = 0;
  private lastFrameMs = performance.now();

  constructor(
    container: HTMLElement,
    initialTrackId: string,
    callbacks: RaceEngineCallbacks,
    options?: RaceEngineOptions
  ) {
    this.container = container;
    this.callbacks = callbacks;
    if (options?.playerName?.trim()) {
      this.playerDisplayName = options.playerName.trim().slice(0, 18);
    }
    if (options?.playerCar) {
      this.assignPlayerCarData(options.playerCar);
    }
    if (options?.multiplayer) {
      this.mpClient = options.multiplayer.client;
      this.mpRoom = options.multiplayer.room;
      this.mpSelfId = options.multiplayer.selfId;
      this.mpUnsub = this.mpClient.subscribe({
        onRoomUpdate: (nextRoom) => {
          this.mpRoom = nextRoom;
          for (const p of nextRoom.players) {
            if (p.finished && p.finishTimeSec !== null) {
              const r = this.racers.find((rc) => rc.remoteId === p.id);
              if (r && !r.finished) {
                r.finished = true;
                r.finishTimeSec = p.finishTimeSec;
              }
            }
          }
        },
        onRaceState: (telemetry) => {
          if (telemetry.id !== this.mpSelfId) {
            this.remoteTelemetry.set(telemetry.id, telemetry);
          }
        },
      });
    }

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    const gl = renderer.getContext();
    let rendererStr = '';
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      rendererStr = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
    }
    this.isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);

    renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !this.isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = renderer;
    this.maxAniso = this.isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, w / h, 0.25, 2200);

    // Mandatory PBR Studio Reflections via RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    this.envTarget = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Three-point outdoor racing lights
    this.hemiLight = new THREE.HemisphereLight(0xbfdfff, 0x1e293b, 0.85);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xffffff, 2.2);
    this.dirLight.position.set(120, 220, 80);
    if (!this.isSoftwareGl) {
      this.dirLight.castShadow = true;
      this.dirLight.shadow.mapSize.set(2048, 2048);
      this.dirLight.shadow.camera.near = 20;
      this.dirLight.shadow.camera.far = 520;
      const d = 140;
      this.dirLight.shadow.camera.left = -d;
      this.dirLight.shadow.camera.right = d;
      this.dirLight.shadow.camera.top = d;
      this.dirLight.shadow.camera.bottom = -d;
      this.dirLight.shadow.bias = -0.0005;
    }
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    this.particles = new ParticlePool();
    this.scene.add(this.particles.mesh);
    this.scene.add(this.particles.ringGroup);

    // Pooled persistent asphalt tire skid marks
    const skidGeo = new THREE.PlaneGeometry(0.32, 1.35);
    skidGeo.rotateX(-Math.PI / 2);
    const skidMat = new THREE.MeshBasicMaterial({
      color: 0x06080b,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.skidMesh = new THREE.InstancedMesh(skidGeo, skidMat, this.skidCount);
    this.skidMesh.frustumCulled = false;
    for (let i = 0; i < this.skidCount; i++) {
      this.skidMesh.setMatrixAt(i, this.skidZero);
    }
    this.skidMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.skidMesh);

    // Lightweight instanced rain streak needles around camera for wet tracks
    const rainGeo = new THREE.BoxGeometry(0.032, 1.85, 0.032);
    const rainMat = new THREE.MeshBasicMaterial({
      color: 0xcbe7ff,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    this.rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, this.rainCount);
    this.rainMesh.frustumCulled = false;
    this.rainMesh.visible = false;
    this.rainOffsets = new Float32Array(this.rainCount * 3);
    for (let i = 0; i < this.rainCount; i++) {
      this.rainOffsets[i * 3] = (Math.random() - 0.5) * 44;
      this.rainOffsets[i * 3 + 1] = Math.random() * 26;
      this.rainOffsets[i * 3 + 2] = (Math.random() - 0.5) * 48;
      this.rainMesh.setMatrixAt(i, this.skidZero);
    }
    this.rainMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.rainMesh);

    this.audio = new RaceAudio();
    this.audio.setEngineProfile(resolveEngineProfile(this.playerCar.id, this.playerCar.specs.engine));

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    window.addEventListener('keydown', this.handleKeyDown, { capture: true, passive: false });
    window.addEventListener('keyup', this.handleKeyUp, { capture: true });
    window.addEventListener('pointerdown', this.handleGestureUnlock, { capture: true, passive: true });
    window.addEventListener('touchstart', this.handleGestureUnlock, { capture: true, passive: true });
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    if (options?.settings) {
      this.applySettings(options.settings);
    }

    this.selectTrack(initialTrackId);
    if (typeof options?.autoStartLaps === 'number') {
      this.startRace(options.autoStartLaps);
    }
    this.lastFrameMs = performance.now();
    this.scheduleNextTick();
  }

  private assignPlayerCarData(car: CarEntry): void {
    this.playerCar = car;
    this.playerColor = car.visual.primaryColor;
    this.playerCarName = `${this.playerDisplayName} · ${car.name}`;
    this.baseTopSpeedKmh = Math.max(200, car.specs.topSpeedKmh);
    const isGod = Boolean(car.visual.isGodCar || car.category === 'GOD');
    // True 1:1 physical speed — every car runs at its exact topSpeedKmh / 3.6 m/s!
    this.speedMult = this.baseTopSpeedKmh / 3.6 / 82;
    this.accelMult = isGod
      ? 6.2
      : THREE.MathUtils.clamp(0.95 + ((car.ratings.acceleration - 60) / 40) * 0.65, 0.95, 1.85);
    this.handlingMult = isGod
      ? 1.55
      : THREE.MathUtils.clamp(0.92 + ((car.ratings.handling - 76) / 24) * 0.25, 0.9, 1.25);
    this.nitroMult = isGod
      ? 1.75
      : THREE.MathUtils.clamp(0.9 + ((car.ratings.nitro - 60) / 40) * 0.35, 0.88, 1.32);
    if (this.audio) {
      this.audio.setEngineProfile(resolveEngineProfile(car.id, car.specs.engine));
    }
  }

  private isPlayerGodCar(): boolean {
    return Boolean(this.playerCar.visual.isGodCar || this.playerCar.category === 'GOD');
  }

  public setPlayerName(name: string): void {
    const clean = name.trim().slice(0, 18) || 'RACER';
    this.playerDisplayName = clean;
    this.playerCarName = `${clean} · ${this.playerCar.name}`;
    const player = this.racers.find((r) => r.isPlayer);
    if (player) player.name = this.playerCarName;
  }

  public setPlayerCar(car: CarEntry): void {
    this.assignPlayerCarData(car);
    const player = this.racers.find((r) => r.isPlayer);
    if (player) {
      player.color = this.playerColor;
      player.name = this.playerCarName;
      player.rig.paintMat.color.set(this.playerColor);
    }
  }

  public applySettings(settings: GameSettings): void {
    const baseDpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    const qualityCap =
      settings.graphicsQuality === 'low'
        ? 0.85
        : settings.graphicsQuality === 'medium'
          ? 1.05
          : settings.graphicsQuality === 'high'
            ? 1.35
            : 1.5;
    this.renderer.setPixelRatio(Math.min(qualityCap, Math.max(0.65, baseDpr * settings.resolutionScale)));
    const enableShadows = !this.isSoftwareGl && settings.graphicsQuality !== 'low';
    this.renderer.shadowMap.enabled = enableShadows;
    this.dirLight.castShadow = enableShadows;
    this.rainActiveCount =
      this.isSoftwareGl || settings.graphicsQuality === 'low'
        ? 72
        : settings.graphicsQuality === 'medium'
          ? 110
          : this.rainCount;
    this.rainMesh.count = this.rainActiveCount;
    this.audio.setVolume(settings.masterVolume, settings.sfxVolume);
    this.handleResize();
  }

  private handleResize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private handleGestureUnlock = (): void => {
    this.audio.unlock();
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.touch.left = false;
    this.touch.right = false;
    this.touch.gas = false;
    this.touch.brake = false;
    this.touch.drift = false;
    this.touch.nitro = false;
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.handleBlur();
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
      return;
    }

    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space' ||
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'KeyL'
    ) {
      e.preventDefault();
    }

    this.audio.unlock();

    if (code === 'KeyM' && !e.repeat) {
      this.toggleMute();
      return;
    }
    if (code === 'KeyL' && !e.repeat && (this.screen === 'RACING' || this.screen === 'PAUSED' || this.screen === 'SELECT')) {
      this.toggleHeadlights();
      return;
    }
    if (code === 'KeyV' && !e.repeat && (this.screen === 'RACING' || this.screen === 'PAUSED')) {
      this.cycleCamera();
      return;
    }
    if (code === 'KeyF' && !e.repeat && this.screen === 'RACING') {
      this.togglePhotoMode();
      return;
    }
    if ((code === 'Escape' || code === 'KeyP') && !e.repeat) {
      if (this.photoModeActive) {
        this.togglePhotoMode();
        return;
      }
      if (this.screen === 'RACING' || this.screen === 'PAUSED') {
        this.togglePause();
      }
      return;
    }
    if (code === 'Enter' && !e.repeat && this.screen === 'SELECT') {
      this.startRace(this.totalLaps);
      return;
    }

    if ((code === 'Space' || code === 'KeyN' || code === 'KeyX') && !e.repeat) {
      this.nitroTapQueued = true;
    }

    this.keys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!this.isSoftwareGl || typeof gl.fenceSync !== 'function') {
      this.rafId = requestAnimationFrame(cb);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) {
      this.rafId = requestAnimationFrame(cb);
      return;
    }
    gl.flush();
    const start = performance.now();
    const poll = () => {
      if (this.disposed) {
        gl.deleteSync(sync);
        return;
      }
      const status = gl.clientWaitSync(sync, 0, 0);
      if (
        status === gl.ALREADY_SIGNALED ||
        status === gl.CONDITION_SATISFIED ||
        performance.now() - start > 80
      ) {
        gl.deleteSync(sync);
        this.rafId = requestAnimationFrame(cb);
      } else {
        this.pollTimer = window.setTimeout(poll, 5);
      }
    };
    this.pollTimer = window.setTimeout(poll, 5);
  }

  private scheduleNextTick(): void {
    if (this.disposed) return;
    this.afterDraw(this.tick);
  }

  private clearRacers(): void {
    for (const r of this.racers) {
      this.scene.remove(r.rig.root);
      r.rig.dispose();
    }
    this.racers = [];
  }

  private clearSkidMarks(): void {
    for (let i = 0; i < this.skidCount; i++) {
      this.skidMesh.setMatrixAt(i, this.skidZero);
    }
    this.skidMesh.instanceMatrix.needsUpdate = true;
    this.skidCursor = 0;
  }

  private stampSkidMark(pos: THREE.Vector3, tan: THREE.Vector3, up: THREE.Vector3): void {
    const idx = this.skidCursor;
    this.skidCursor = (this.skidCursor + 1) % this.skidCount;
    this.skidDummy.position.copy(pos).addScaledVector(up, 0.03);
    this._tmpTarget.copy(this.skidDummy.position).add(tan);
    this.skidDummy.up.copy(up);
    this.skidDummy.lookAt(this._tmpTarget);
    this.skidDummy.scale.set(1, 1, 1);
    this.skidDummy.updateMatrix();
    this.skidMesh.setMatrixAt(idx, this.skidDummy.matrix);
    this.skidMesh.instanceMatrix.needsUpdate = true;
  }

  private isInTunnel(normT: number): boolean {
    if (!this.trackSpec.showTunnels) return false;
    const t = ((normT % 1) + 1) % 1;
    for (const span of this.trackSpec.tunnels) {
      if (span.start <= span.end) {
        if (t >= span.start && t <= span.end) return true;
      } else if (t >= span.start || t <= span.end) {
        return true;
      }
    }
    return false;
  }

  private buildRacers(): void {
    this.clearRacers();
    this.clearSkidMarks();
    const tr = this.trackResult;
    if (!tr) return;

    const specs: Array<{
      id: number;
      remoteId?: string;
      isRemote?: boolean;
      name: string;
      color: string;
      isPlayer: boolean;
      skill: number;
      car: CarEntry;
    }> = this.mpRoom
      ? this.mpRoom.players.map((p, i) => {
          const isSelf = p.id === this.mpSelfId;
          const base = getCarById(p.carId);
          const carWithColor: CarEntry = isSelf
            ? this.playerCar
            : {
                ...base,
                visual: { ...base.visual, primaryColor: p.primaryColor },
              };
          return {
            id: isSelf ? 0 : i + 1,
            remoteId: p.id,
            isRemote: !isSelf,
            name: isSelf ? this.playerCarName : p.name,
            color: isSelf ? this.playerColor : p.primaryColor,
            isPlayer: isSelf,
            skill: 1.0,
            car: carWithColor,
          };
        })
      : [
          ...pickRandomRivals(this.playerCar.id, RIVAL_SKILLS.length).map((rv, i) => ({
            id: i + 1,
            name: rv.name,
            color: rv.visual.primaryColor,
            isPlayer: false,
            skill: RIVAL_SKILLS[i] ?? 0.85,
            car: rv,
          })),
          {
            id: 0,
            name: this.playerCarName,
            color: this.playerColor,
            isPlayer: true,
            skill: 1.0,
            car: this.playerCar,
          },
        ];

    const startGridBack = 8;
    const laneOffset = Math.min(3.4, tr.roadWidth * 0.22);

    specs.forEach((sp, idx) => {
      const row = Math.floor(idx / 2);
      const col = idx % 2 === 0 ? -1 : 1;
      const startS = tr.wrapS(tr.totalLength - startGridBack - row * 7.2);
      const rig = buildCarRig(sp.car, sp.isPlayer);
      this.scene.add(rig.root);

      const racer: RacerState = {
        id: sp.id,
        remoteId: sp.remoteId,
        isRemote: sp.isRemote,
        name: sp.name,
        color: sp.color,
        isPlayer: sp.isPlayer,
        skill: sp.skill,
        rig,
        s: startS,
        totalS: -startGridBack - row * 7.2,
        lateral: col * laneOffset,
        lateralVel: 0,
        yOffset: 0,
        vy: 0,
        speed: 0,
        steerAngle: 0,
        driftDir: 0,
        driftAngle: 0,
        isDrifting: false,
        driftMetersAccum: 0,
        totalDriftMeters: 0,
        isAirborne: false,
        airStartTotalS: 0,
        totalAirMeters: 0,
        barrelRollActive: false,
        barrelRollDir: 1,
        barrelRollAngle: 0,
        barrelRollCount: 0,
        flatSpinActive: false,
        flatSpinAngle: 0,
        nitro: 35,
        nitroStage: 0,
        nitroTimer: 0,
        perfectWindowTimer: 0,
        perfectUsedInBurst: false,
        wreckTimer: 0,
        finished: false,
        finishTimeSec: 0,
        topSpeedKmh: 0,
        knockdowns: 0,
        wheelSpin: 0,
        bodyPitch: 0,
        bodyRoll: 0,
        suspensionHeave: 0,
        brakeHeat: 0,
        wrongWay: false,
        aiTargetLat: col * laneOffset,
        aiLatTimer: 0.8 + idx * 0.35,
        worldPos: new THREE.Vector3(),
        worldTan: new THREE.Vector3(0, 0, -1),
        worldRight: new THREE.Vector3(1, 0, 0),
        worldUp: new THREE.Vector3(0, 1, 0),
        lastRampId: -1,
        rampCooldown: 0,
        crashAnimTimer: 0,
        crashAnimDir: 1,
        crashFlashTimer: 0,
      };
      this.syncRacerTransform(racer);
      if (racer.isPlayer) {
        racer.rig.setHeadlights(this.headlightsOn);
      }
      this.racers.push(racer);
    });
  }

  public selectTrack(trackId: string): void {
    const spec = getOriginalTrackById(trackId) ?? ORIGINAL_TRACKS[0];
    this.trackSpec = spec;

    if (this.trackResult) {
      this.scene.remove(this.trackResult.group);
      this.trackResult.dispose();
      this.trackResult = null;
    }

    const built = buildTrackScene(spec, this.maxAniso);
    this.trackResult = built;
    this.scene.add(built.group);

    // Apply palette lighting & fog
    this.scene.fog = new THREE.FogExp2(spec.palette.fog, spec.fogDensity);
    this.hemiLight.color.set(spec.palette.hemiSky);
    this.hemiLight.groundColor.set(spec.palette.hemiGround);
    this.hemiLight.intensity =
      spec.timeOfDay === 'night' ? 0.68 : spec.timeOfDay === 'dusk' || spec.timeOfDay === 'sunset' ? 0.85 : 0.95;

    this.dirLight.color.set(spec.palette.sun);
    this.dirLight.intensity = spec.lightIntensity;

    this.isWetTrack = spec.roadSurface === 'wet-asphalt';
    this.rainMesh.visible = this.isWetTrack;
    this.particles.clear();
    this.notifications = [];
    this.buildRacers();
    this.rebuildGhostForTrack(spec.id);
    this.camInit = false;
    this.previewOrbitAngle = 0.52;

    const bestMap = loadBestTimes();
    const bestTimeSec = typeof bestMap[spec.id] === 'number' ? bestMap[spec.id] : null;
    this.callbacks.onTrackLoaded(spec, built.summary, bestTimeSec);
    this.emitHud();
  }

  public setPlayerColor(hex: string): void {
    this.playerColor = hex;
    const player = this.racers.find((r) => r.isPlayer);
    if (player) {
      player.color = hex;
      player.rig.paintMat.color.set(hex);
    }
  }

  public setTotalLaps(laps: number): void {
    this.totalLaps = Math.max(1, Math.min(5, Math.round(laps)));
  }

  public startRace(laps?: number): void {
    if (typeof laps === 'number') this.totalLaps = Math.max(1, Math.min(5, Math.round(laps)));
    if (!this.trackResult) return;

    this.audio.unlock();
    this.trackResult.resetInteractables();
    this.particles.clear();
    this.notifications = [];
    this.buildRacers();

    this.screen = 'RACING';
    this.phase = 'COUNTDOWN';
    this.photoModeActive = false;
    this.countdownTimer = 3.2;
    this.lastCountdownInt = 4;
    this.raceTimeSec = 0;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.crashFlash = 0;
    this.lastPlayerPos = 6;
    this.playerWreckCount = 0;
    this.slipstreamActive = false;
    this.gapToLeaderSec = null;
    this.ghostRecording = [];
    this.ghostRecordAccum = 0;
    this.rebuildGhostForTrack(this.trackSpec.id);
    this.pairCrashCooldowns.clear();
    this.camInit = false;
    this.nitroTapQueued = false;

    this.callbacks.onScreenChange('RACING');
    this.emitHud();
  }

  private rebuildGhostForTrack(trackId: string): void {
    if (this.ghostRig) {
      this.scene.remove(this.ghostRig.root);
      this.ghostRig.dispose();
      this.ghostRig = null;
    }
    if (this.ghostMat) {
      this.ghostMat.dispose();
      this.ghostMat = null;
    }
    this.ghostPlayback = loadGhost(trackId);
    if (!this.ghostPlayback) return;
    const rig = buildCarRig(this.playerCar, false);
    const ghostMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.ghostMat = ghostMat;
    rig.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (obj === rig.contactShadow) {
          obj.visible = false;
        } else {
          obj.material = ghostMat;
          obj.castShadow = false;
          obj.receiveShadow = false;
        }
      }
    });
    rig.root.visible = false;
    this.scene.add(rig.root);
    this.ghostRig = rig;
  }

  public togglePhotoMode(): void {
    if (this.screen !== 'RACING') return;
    this.photoModeActive = !this.photoModeActive;
    if (this.photoModeActive) {
      this.audio.update(false, 0, 1, 0, false);
      this.photoYaw = 0.65;
      this.photoPitch = 0.22;
      this.photoDist = 7.4;
      this.photoHeight = 1.1;
      this.photoRoll = 0;
    } else {
      this.lastFrameMs = performance.now();
    }
    this.emitHud();
  }

  public setPhotoCamera(params: {
    yaw?: number;
    pitch?: number;
    dist?: number;
    height?: number;
    roll?: number;
  }): void {
    if (typeof params.yaw === 'number') this.photoYaw = params.yaw;
    if (typeof params.pitch === 'number') this.photoPitch = THREE.MathUtils.clamp(params.pitch, -0.1, 1.05);
    if (typeof params.dist === 'number') this.photoDist = THREE.MathUtils.clamp(params.dist, 3.6, 16);
    if (typeof params.height === 'number') this.photoHeight = THREE.MathUtils.clamp(params.height, 0.2, 4.0);
    if (typeof params.roll === 'number') this.photoRoll = THREE.MathUtils.clamp(params.roll, -0.45, 0.45);
  }

  private updateRain(dt: number, playerSpeed: number): void {
    if (!this.isWetTrack) {
      this.rainMesh.visible = false;
      return;
    }
    this.rainMesh.visible = true;
    const fallSpeed = 30 + Math.min(28, playerSpeed * 0.25);
    const tiltX = Math.min(0.45, playerSpeed / 160);
    for (let i = 0; i < this.rainActiveCount; i++) {
      const idx = i * 3;
      this.rainOffsets[idx + 1] -= fallSpeed * dt;
      if (this.rainOffsets[idx + 1] < -4) {
        this.rainOffsets[idx + 1] = 22 + Math.random() * 6;
        this.rainOffsets[idx] = (Math.random() - 0.5) * 44;
        this.rainOffsets[idx + 2] = (Math.random() - 0.5) * 48;
      }
      this.rainDummy.position.set(
        this.camera.position.x + this.rainOffsets[idx],
        this.camera.position.y + this.rainOffsets[idx + 1] - 4,
        this.camera.position.z + this.rainOffsets[idx + 2]
      );
      this.rainDummy.rotation.set(tiltX, 0, 0.06);
      this.rainDummy.scale.set(1, 0.8 + Math.min(1.6, playerSpeed / 90), 1);
      this.rainDummy.updateMatrix();
      this.rainMesh.setMatrixAt(i, this.rainDummy.matrix);
    }
    this.rainMesh.instanceMatrix.needsUpdate = true;
  }

  private updateGhostPlayback(): void {
    const tr = this.trackResult;
    if (!this.ghostRig || !this.ghostPlayback || !tr) return;
    if (this.phase !== 'RACING') {
      this.ghostRig.root.visible = false;
      return;
    }
    const samples = this.ghostPlayback.samples;
    const t = this.raceTimeSec;
    if (t > this.ghostPlayback.timeSec) {
      this.ghostRig.root.visible = false;
      return;
    }
    let idx = 0;
    while (idx < samples.length - 2 && samples[idx + 1].t < t) {
      idx++;
    }
    const a = samples[idx];
    const b = samples[Math.min(samples.length - 1, idx + 1)];
    const span = Math.max(0.001, b.t - a.t);
    const alpha = THREE.MathUtils.clamp((t - a.t) / span, 0, 1);
    const s = a.s + this.signedSplineDelta(a.s, b.s, tr.totalLength) * alpha;
    const lat = THREE.MathUtils.lerp(a.l, b.l, alpha);
    const yOff = THREE.MathUtils.lerp(a.y, b.y, alpha);

    tr.sampleFrame(s, this._tmpPos, this._tmpTan, this._tmpRight, this._tmpUp);
    this.ghostRig.root.visible = true;
    this.ghostRig.root.position
      .copy(this._tmpPos)
      .addScaledVector(this._tmpRight, lat)
      .addScaledVector(this._tmpUp, yOff);
    this._tmpNegTan.copy(this._tmpTan).negate();
    this._tmpBasis.makeBasis(this._tmpRight, this._tmpUp, this._tmpNegTan);
    this._tmpQuat.setFromRotationMatrix(this._tmpBasis);
    this.ghostRig.root.quaternion.copy(this._tmpQuat);
  }

  public restartRace(): void {
    this.startRace(this.totalLaps);
  }

  public returnToSelect(): void {
    this.screen = 'SELECT';
    this.phase = 'IDLE';
    this.audio.update(false, 0, 1, 0, false);
    this.trackResult?.resetInteractables();
    this.particles.clear();
    this.notifications = [];
    this.buildRacers();
    this.camInit = false;
    this.callbacks.onScreenChange('SELECT');
    this.emitHud();
  }

  public togglePause(): void {
    if (this.screen === 'RACING') {
      this.screen = 'PAUSED';
      this.audio.update(false, 0, 1, 0, false);
      this.callbacks.onScreenChange('PAUSED');
    } else if (this.screen === 'PAUSED') {
      this.screen = 'RACING';
      this.lastFrameMs = performance.now();
      this.callbacks.onScreenChange('RACING');
    }
    this.emitHud();
  }

  public cycleCamera(): void {
    this.cameraMode = this.cameraMode === 'chase' ? 'far' : this.cameraMode === 'far' ? 'hood' : 'chase';
    this.pushNotification('CAMERA', this.cameraMode.toUpperCase(), 'cyan');
    this.emitHud();
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.setMuted(!this.audio.isMuted());
    this.emitHud();
  }

  public toggleHeadlights(): void {
    this.headlightsOn = !this.headlightsOn;
    const player = this.racers.find((r) => r.isPlayer);
    if (player) {
      player.rig.setHeadlights(this.headlightsOn);
    }
    this.pushNotification('LIGHTS', this.headlightsOn ? 'HIGH BEAM ON' : 'OFF', this.headlightsOn ? 'amber' : 'cyan');
    this.emitHud();
  }

  public setTouchControl(control: 'left' | 'right' | 'gas' | 'brake' | 'drift' | 'nitro', active: boolean): void {
    this.audio.unlock();
    if (control === 'nitro' && active && !this.touch.nitro) {
      this.nitroTapQueued = true;
    }
    this.touch[control] = active;
  }

  private pushNotification(title: string, value: string, tone: HudNotification['tone']): void {
    this.notifications.unshift({
      id: this.nextNotifId++,
      title,
      value,
      tone,
      ttl: 2.0,
    });
    if (this.notifications.length > 4) {
      this.notifications.length = 4;
    }
  }

  private pollGamepad(): { steer: number; gas: boolean; brake: boolean; drift: boolean } {
    const pads = navigator.getGamepads?.();
    if (!pads) return { steer: 0, gas: false, brake: false, drift: false };
    const pad = Array.from(pads).find((p) => p && p.connected);
    if (!pad) return { steer: 0, gas: false, brake: false, drift: false };

    const ax = pad.axes[0] ?? 0;
    const steer = Math.abs(ax) > 0.14 ? ax : 0;
    const gas = Boolean(pad.buttons[7]?.pressed || pad.buttons[0]?.pressed);
    const brake = Boolean(pad.buttons[6]?.pressed || pad.buttons[1]?.pressed);
    const drift = Boolean(pad.buttons[4]?.pressed || pad.buttons[2]?.pressed);
    const nitroPressed = Boolean(pad.buttons[3]?.pressed || pad.buttons[5]?.pressed);
    if (nitroPressed && !this.prevGamepadNitro) this.nitroTapQueued = true;
    this.prevGamepadNitro = nitroPressed;
    return { steer, gas, brake, drift };
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastFrameMs) / 1000);
    this.lastFrameMs = now;
    const dt = Math.min(rawDt, 0.04);
    this.elapsed += dt;

    if (this.trackResult) {
      if (this.screen === 'RACING' && !this.photoModeActive) {
        if (this.hitstopTimer > 0) {
          this.hitstopTimer -= dt;
        } else {
          this.stepRace(dt);
        }
      } else if (this.screen === 'SELECT') {
        this.previewOrbitAngle += dt * 0.2;
        this.trackResult.updateInteractables(dt, this.elapsed);
      }

      this.updateCamera(dt);
      const pSpeed = this.racers.find((r) => r.isPlayer)?.speed ?? 0;
      if (!this.photoModeActive) {
        this.updateRain(dt, pSpeed);
      }
      this.trackResult.skyMesh.position.set(this.camera.position.x, 0, this.camera.position.z);

      // Keep shadow light focused near camera / player for crisp shadows everywhere
      const focus = this.racers.find((r) => r.isPlayer)?.worldPos ?? this.trackResult.center;
      this.dirLight.position.set(focus.x + 85, focus.y + 150, focus.z + 60);
      this.dirLight.target.position.copy(focus);
      this.dirLight.target.updateMatrixWorld();
    }

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextTick();
  };

  private stepRace(dt: number): void {
    const tr = this.trackResult!;
    tr.updateInteractables(dt, this.elapsed);
    this.particles.update(dt);

    // Update notification TTLs
    for (let i = this.notifications.length - 1; i >= 0; i--) {
      this.notifications[i].ttl -= dt;
      if (this.notifications[i].ttl <= 0) this.notifications.splice(i, 1);
    }

    if (this.phase === 'COUNTDOWN') {
      this.countdownTimer -= dt;
      const curInt = Math.ceil(this.countdownTimer);
      if (curInt < this.lastCountdownInt && curInt >= 1 && curInt <= 3) {
        this.lastCountdownInt = curInt;
        this.audio.playTone(440, 420, 0.14, 'triangle', 0.12);
      }
      if (this.countdownTimer <= 0) {
        this.phase = 'RACING';
        this.audio.playGoHorn();
        this.pushNotification('GO!', 'FULL THROTTLE', 'emerald');
      }
      this.audio.update(true, 0.08, 1, 0, false);
      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.04) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }
      return;
    }

    if (this.phase === 'RACING') {
      this.raceTimeSec += dt;
    }

    const gp = this.pollGamepad();
    const kbSteer =
      (this.keys.has('ArrowRight') || this.keys.has('KeyD') || this.touch.right ? 1 : 0) -
      (this.keys.has('ArrowLeft') || this.keys.has('KeyA') || this.touch.left ? 1 : 0);
    const steerInput = Math.abs(kbSteer) > 0 ? kbSteer : gp.steer;
    const gasInput = this.keys.has('ArrowUp') || this.keys.has('KeyW') || this.touch.gas || gp.gas;
    const brakeInput = this.keys.has('ArrowDown') || this.keys.has('KeyS') || this.touch.brake || gp.brake;
    const driftHeld = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('KeyC') || this.touch.drift || gp.drift;
    const nitroTap = this.nitroTapQueued;
    this.nitroTapQueued = false;

    const player = this.racers.find((r) => r.isPlayer)!;
    const roadHalfLimit = tr.roadWidth * 0.5 - 1.35;
    const raceLength = tr.totalLength * this.totalLaps;

    // Decay screen crash flash & collision pair cooldowns
    this.crashFlash = Math.max(0, this.crashFlash - dt * 2.6);
    for (const [key, ttl] of this.pairCrashCooldowns) {
      if (ttl <= dt) this.pairCrashCooldowns.delete(key);
      else this.pairCrashCooldowns.set(key, ttl - dt);
    }

    // Determine player live race position for dynamic speed scaling:
    //  - 1st place: ALL other cars get an exact 1.43x speed boost until position changes
    //  - 6th place: ALL other cars slow down (0.72x) until position changes
    const sortedStandings = this.getStandings();
    const playerPos = sortedStandings.findIndex((x) => x.isPlayer) + 1;
    const playerIsGod = this.isPlayerGodCar();
    const aiPosSpeedMult = playerIsGod ? 0.52 : playerPos === 1 ? 1.43 : playerPos === 6 ? 0.72 : 1.0;

    if (this.phase === 'RACING' && playerPos !== this.lastPlayerPos) {
      if (playerPos === 1) {
        this.pushNotification('1ST PLACE', playerIsGod ? 'DOMINATING' : 'RIVALS BOOST 1.43X', 'amber');
      } else if (playerPos === 6) {
        this.pushNotification('6TH PLACE', 'PACK SLOWED', 'cyan');
      }
      this.lastPlayerPos = playerPos;
    }

    // Step every racer
    for (const r of this.racers) {
      if (r.isRemote && r.remoteId) {
        const net = this.remoteTelemetry.get(r.remoteId);
        if (net) {
          const lerpAlpha = Math.min(1, dt * 12);
          const dsWrapped = this.signedSplineDelta(r.s, net.s, tr.totalLength);
          r.s = tr.wrapS(r.s + dsWrapped * lerpAlpha);
          r.totalS = THREE.MathUtils.lerp(r.totalS, net.totalS, lerpAlpha);
          r.lateral = THREE.MathUtils.lerp(r.lateral, net.lateral, lerpAlpha);
          r.yOffset = THREE.MathUtils.lerp(r.yOffset, net.yOffset, lerpAlpha);
          r.speed = THREE.MathUtils.lerp(r.speed, net.speed, lerpAlpha);
          r.driftAngle = THREE.MathUtils.lerp(r.driftAngle, net.driftAngle, lerpAlpha);
          r.steerAngle = THREE.MathUtils.lerp(r.steerAngle, net.steerAngle, lerpAlpha);
          r.nitroStage = net.nitroStage;
          r.wheelSpin += Math.max(0, r.speed) * dt * 2.2;
          r.rig.setNitroVisual(net.nitroStage, this.elapsed);
          r.rig.setBrakeVisual(net.braking, net.braking ? 0.85 : 0);
          r.rig.setHeadlights(true);
          if (net.wrecking) {
            r.rig.stuntGroup.rotation.y += dt * 10;
            r.rig.stuntGroup.rotation.z += dt * 6;
          } else {
            r.rig.stuntGroup.rotation.set(0, 0, 0);
          }
        }
        this.syncRacerTransform(r);
        continue;
      }

      if (r.rampCooldown > 0) r.rampCooldown -= dt;

      if (r.crashAnimTimer > 0) {
        r.crashAnimTimer = Math.max(0, r.crashAnimTimer - dt);
      }
      if (r.crashFlashTimer > 0) {
        r.crashFlashTimer = Math.max(0, r.crashFlashTimer - dt);
        const pulse = Math.sin(r.crashFlashTimer * 40) > 0;
        r.rig.paintMat.emissive.setHex(pulse ? 0xff4500 : 0x000000);
        r.rig.paintMat.emissiveIntensity = pulse ? 0.65 : 0;
      } else if (r.rig.paintMat.emissiveIntensity !== 0) {
        r.rig.paintMat.emissive.setHex(0x000000);
        r.rig.paintMat.emissiveIntensity = 0;
      }

      if (r.wreckTimer > 0) {
        r.wreckTimer -= dt;
        r.speed = Math.max(0, r.speed - 45 * dt);
        r.nitroStage = 0;
        r.rig.setNitroVisual(0, this.elapsed);
        r.rig.stuntGroup.rotation.y += dt * 13 * r.crashAnimDir;
        r.rig.stuntGroup.rotation.z += dt * 7 * r.crashAnimDir;
        r.s = tr.wrapS(r.s + r.speed * dt);
        r.totalS += r.speed * dt;
        // Keep wrecked car slightly inside the rail so it stays clearly visible during the spin
        const wreckMaxLat = Math.max(0.5, roadHalfLimit - 0.3);
        r.lateral = THREE.MathUtils.clamp(r.lateral, -wreckMaxLat, wreckMaxLat);
        if (r.yOffset > 0 || r.vy > 0) {
          r.vy -= 30 * dt;
          r.yOffset = Math.max(0, r.yOffset + r.vy * dt);
          if (r.yOffset === 0 && r.vy < -2) {
            r.vy = -r.vy * 0.35;
          }
        }
        this.syncRacerTransform(r);
        if (r.wreckTimer <= 0) {
          r.rig.stuntGroup.rotation.set(0, 0, 0);
          r.yOffset = 0;
          r.vy = 0;
          r.bodyPitch = 0;
          r.bodyRoll = 0;
          r.suspensionHeave = 0;
          r.steerAngle = 0;
          r.driftAngle = 0;
          r.lateralVel = 0;
          r.isDrifting = false;
          r.driftDir = 0;
          r.driftMetersAccum = 0;
          if (r.isPlayer) {
            r.lateral = 0;
            r.speed = 0;
            r.crashFlashTimer = 0.55;
            this.pushNotification('CAR RESTARTED', 'BACK ON TRACK', 'cyan');
          } else {
            r.lateral *= 0.35;
            r.speed = 32;
          }
          this.syncRacerTransform(r);
        }
        continue;
      }

      if (r.isPlayer && !r.finished && this.phase === 'RACING') {
        this.stepPlayerInput(r, steerInput, gasInput, brakeInput, driftHeld, nitroTap, dt);
      } else {
        this.stepAiInput(r, player, aiPosSpeedMult, dt);
      }

      // Curvature drift/cornering feel — exact actual speed (m/s)
      const frame = tr.sampleFrame(r.s);
      const baseMaxSpeed = r.isPlayer
        ? this.baseTopSpeedKmh / 3.6
        : playerIsGod
          ? 74 * r.skill * aiPosSpeedMult
          : Math.min(this.baseTopSpeedKmh / 3.6, 86 * r.skill * Math.min(1.85, this.speedMult)) * aiPosSpeedMult;
      const maxBoostSpeed = baseMaxSpeed * 1.25;
      const stageFrac = r.nitroStage === 3 ? 0.25 : r.nitroStage === 2 ? 0.16 : r.nitroStage === 1 ? 0.08 : 0;
      const nitroBonus =
        r.nitroStage === 3
          ? maxBoostSpeed - baseMaxSpeed
          : Math.min(maxBoostSpeed - baseMaxSpeed, baseMaxSpeed * stageFrac);
      const maxSpeed = Math.min(maxBoostSpeed, baseMaxSpeed + nitroBonus);

      if (r.speed > maxSpeed) {
        r.speed = Math.max(maxSpeed, r.speed - Math.max(28, baseMaxSpeed * 0.35) * dt);
      }
      if (r.speed > maxBoostSpeed) {
        r.speed = maxBoostSpeed;
      }

      // Actual true physical speed in km/h (no artificial multiplier)
      const kmh = Math.round(Math.max(0, r.speed) * 3.6);
      if (kmh > r.topSpeedKmh) r.topSpeedKmh = kmh;

      // Lateral movement & drift handling
      const steerStrength = (r.isDrifting ? 15.5 : 19.5) * (r.isPlayer ? this.handlingMult : 1);
      const turnRate = r.steerAngle * steerStrength * Math.min(1, r.speed / 28);
      const curvePull = frame.curvature * r.speed * (r.isDrifting ? 1.55 : 1.05);
      const targetLatVel = turnRate - curvePull * 0.42;
      r.lateralVel = THREE.MathUtils.lerp(r.lateralVel, targetLatVel, Math.min(1, dt * (r.isDrifting ? 5.2 : 8.5)));
      r.lateral += r.lateralVel * dt;

      // Guardrail clamp, deflection & high-speed (>75%) player wall-crash restart
      if (Math.abs(r.lateral) > roadHalfLimit) {
        const hitSign = Math.sign(r.lateral);
        r.lateral = hitSign * roadHalfLimit;
        const speedRatio = baseMaxSpeed > 0 ? r.speed / baseMaxSpeed : 0;

        if (
          r.isPlayer &&
          !r.finished &&
          this.phase === 'RACING' &&
          speedRatio > 0.75 &&
          Math.abs(r.lateralVel) > 2.0
        ) {
          r.wreckTimer = 1.65;
          if (r.isPlayer) this.playerWreckCount++;
          r.vy = 8.5;
          r.crashAnimTimer = 1.65;
          r.crashAnimDir = -hitSign;
          r.crashFlashTimer = 1.1;
          r.nitroStage = 0;
          r.perfectWindowTimer = 0;
          r.isDrifting = false;
          r.driftDir = 0;
          r.driftMetersAccum = 0;
          r.lateralVel = -hitSign * 4.5;
          r.steerAngle = 0;
          r.driftAngle = 0;
          r.speed *= 0.55;
          r.rig.setNitroVisual(0, this.elapsed);

          this._tmpSparkPos
            .copy(r.worldPos)
            .addScaledVector(r.worldRight, hitSign * 1.1)
            .addScaledVector(r.worldUp, 0.65);
          this.particles.emitCrashBurst(this._tmpSparkPos, 1.2, r.color, '#fbbf24');

          this.hitstopTimer = 0.06;
          this.shakeIntensity = 1.05;
          this.crashFlash = 0.85;
          this.audio.playCrash(1.15);
          this.pushNotification('WRECKED!', 'RESTARTING CAR...', 'red');
          this.syncRacerTransform(r);
          continue;
        }

        if (Math.abs(r.lateralVel) > 4.5) {
          r.speed *= 0.94;
          r.lateralVel = -hitSign * Math.abs(r.lateralVel) * 0.35;
          this._tmpSparkPos.copy(r.worldPos).addScaledVector(r.worldRight, hitSign * 1.1).addScaledVector(r.worldUp, 0.5);
          const awayRight = this._tmpSmokePos.copy(r.worldRight).multiplyScalar(-hitSign);
          this.particles.emitWallScrapeShower(this._tmpSparkPos, awayRight, r.worldTan, 1.25);
          if (r.isPlayer) {
            this.shakeIntensity = Math.max(this.shakeIntensity, 0.45);
            this.audio.playCrash(0.45);
            this.playerScraping = true;
          }
        } else {
          if (r.isPlayer && r.speed > 18) {
            this.playerScraping = true;
            this.scrapeEmitAccum += dt;
            if (this.scrapeEmitAccum >= 0.04) {
              this.scrapeEmitAccum = 0;
              this._tmpSparkPos.copy(r.worldPos).addScaledVector(r.worldRight, hitSign * 1.05).addScaledVector(r.worldUp, 0.35);
              const awayRight = this._tmpSmokePos.copy(r.worldRight).multiplyScalar(-hitSign);
              this.particles.emitWallScrapeShower(this._tmpSparkPos, awayRight, r.worldTan, 0.75);
            }
          }
          r.lateralVel = 0;
        }
      }

      // Forward advance along spline with safe sub-stepping (prevents tunneling at 570–4999 km/h!)
      const ds = r.speed * dt;
      const absDs = Math.abs(ds);
      const subSteps = Math.max(1, Math.min(28, Math.ceil(absDs / 6.0)));
      const subDs = ds / subSteps;
      for (let st = 0; st < subSteps; st++) {
        r.s = tr.wrapS(r.s + subDs);
        r.totalS += subDs;

        // Ramps launch check per sub-step
        if (!r.isAirborne && r.rampCooldown <= 0) {
          for (let i = 0; i < tr.ramps.length; i++) {
            const rm = tr.ramps[i];
            const dsRamp = this.signedSplineDelta(r.s, rm.s, tr.totalLength);
            if (Math.abs(dsRamp) < rm.length * 0.48 && Math.abs(r.lateral - rm.lateral) < rm.halfWidth) {
              r.isAirborne = true;
              r.airStartTotalS = r.totalS;
              r.vy = rm.launchVy * (0.68 + 0.45 * Math.min(1.6, r.speed / 85));
              r.rampCooldown = 0.9;
              r.lastRampId = rm.id;
              if (rm.kind === 'barrel_left' || rm.kind === 'barrel_right') {
                r.barrelRollActive = true;
                r.barrelRollDir = rm.kind === 'barrel_left' ? 1 : -1;
                r.barrelRollAngle = 0;
                if (r.isPlayer) {
                  this.pushNotification('BARREL ROLL', 'AIRBORNE!', 'amber');
                  this.audio.playTone(340, 720, 0.24, 'triangle', 0.13);
                }
              } else if (r.isDrifting) {
                r.flatSpinActive = true;
                r.flatSpinAngle = 0;
                if (r.isPlayer) {
                  this.pushNotification('FLAT SPIN', '360°!', 'violet');
                  this.audio.playTone(300, 620, 0.22, 'triangle', 0.12);
                }
              } else if (r.isPlayer) {
                this.audio.playTone(260, 520, 0.18, 'triangle', 0.11);
              }
              break;
            }
          }
        }

        // Nitro bottle pickup check per sub-step
        if (r.yOffset <= 2.6) {
          for (let i = 0; i < tr.bottles.length; i++) {
            const bt = tr.bottles[i];
            if (bt.collected) continue;
            const dsB = this.signedSplineDelta(r.s, bt.s, tr.totalLength);
            if (Math.abs(dsB) < 3.4 && Math.abs(r.lateral - bt.lateral) < 2.4) {
              bt.collected = true;
              bt.respawnTimer = 6.5;
              bt.mesh.visible = false;
              r.nitro = Math.min(100, r.nitro + bt.nitroAmount);
              if (r.isPlayer) {
                this.pushNotification(
                  bt.kind === 'large' ? 'NITRO CELL+' : 'NITRO CELL',
                  `+${bt.nitroAmount}%`,
                  bt.kind === 'large' ? 'amber' : 'cyan'
                );
                this.audio.playPickup(bt.kind === 'large');
              }
            }
          }
        }

        // Lap / race completion check per sub-step
        if (!r.finished && r.totalS >= raceLength) {
          if (!r.isPlayer && playerIsGod) {
            r.totalS = raceLength - 18;
            r.speed = Math.min(r.speed, 28);
            break;
          }
          r.finished = true;
          r.finishTimeSec = this.raceTimeSec;
          if (r.isPlayer) {
            this.finishPlayerRace();
          }
          break;
        }
      }

      // Cap visual wheel spin increment gently so motion reads smoothly at hyper-speed
      r.wheelSpin += Math.min(ds, 18) * 2.2;
      r.wrongWay = r.speed < -2;

      // Drift distance & nitro recharge
      if (r.isDrifting && !r.isAirborne && r.speed > 18) {
        r.driftMetersAccum += ds;
        r.totalDriftMeters += ds;
        r.nitro = Math.min(100, r.nitro + dt * 16.5 * (r.isPlayer ? this.nitroMult : 1));
        if (r.isPlayer) {
          this.smokeAccum += dt;
          if (this.smokeAccum >= 0.022) {
            this.smokeAccum = 0;
            for (const side of [-0.95, 0.95]) {
              this._tmpSmokePos
                .copy(r.worldPos)
                .addScaledVector(r.worldRight, side)
                .addScaledVector(r.worldTan, -1.6)
                .addScaledVector(r.worldUp, 0.2);
              this.particles.emitSmoke(this._tmpSmokePos);
            }
          }
          this.skidAccum += dt;
          if (this.skidAccum >= 0.018) {
            this.skidAccum = 0;
            for (const side of [-0.88, 0.88]) {
              this._tmpSmokePos
                .copy(r.worldPos)
                .addScaledVector(r.worldRight, side)
                .addScaledVector(r.worldTan, -1.35);
              this.stampSkidMark(this._tmpSmokePos, r.worldTan, r.worldUp);
            }
          }
        }
      } else if (!r.isDrifting && r.driftMetersAccum > 12) {
        if (r.isPlayer) {
          const bonus = Math.min(25, Math.round(r.driftMetersAccum * 0.32));
          r.nitro = Math.min(100, r.nitro + bonus);
          this.pushNotification('DRIFT', `${r.driftMetersAccum.toFixed(0)} m`, 'amber');
        }
        r.driftMetersAccum = 0;
      }

      // Nitro exhaust particles
      const activeNitroStage = r.nitroStage;
      if (activeNitroStage !== 0 && r.isPlayer) {
        this.nitroEmitAccum += dt;
        if (this.nitroEmitAccum >= 0.025) {
          this.nitroEmitAccum = 0;
          this._tmpSmokePos
            .copy(r.worldPos)
            .addScaledVector(r.worldTan, -2.6)
            .addScaledVector(r.worldUp, 0.35);
          this.particles.emitNitro(this._tmpSmokePos, activeNitroStage);
        }
      }

      // Airborne physics & stunt rotation (wheels now flip with stuntGroup!)
      if (r.isAirborne) {
        r.vy -= 38 * dt;
        r.yOffset += r.vy * dt;
        if (r.barrelRollActive) {
          r.barrelRollAngle += r.barrelRollDir * dt * Math.PI * 3.1;
          r.rig.stuntGroup.rotation.z = r.barrelRollAngle;
        } else if (r.flatSpinActive) {
          r.flatSpinAngle += dt * Math.PI * 3.2;
          r.rig.stuntGroup.rotation.y = r.flatSpinAngle;
        }
        if (r.yOffset <= 0) {
          r.yOffset = 0;
          r.vy = 0;
          r.isAirborne = false;
          const airDist = Math.max(0, r.totalS - r.airStartTotalS);
          r.totalAirMeters += airDist;
          if (r.barrelRollActive) {
            const rolls = Math.max(1, Math.round(Math.abs(r.barrelRollAngle) / (Math.PI * 2)));
            r.barrelRollCount += rolls;
            r.nitro = Math.min(100, r.nitro + 22 * rolls);
            if (r.isPlayer) this.pushNotification('ROLL BONUS', `+${22 * rolls}% NITRO`, 'amber');
          } else if (r.flatSpinActive) {
            r.nitro = Math.min(100, r.nitro + 18);
            if (r.isPlayer) this.pushNotification('SPIN BONUS', '+18% NITRO', 'violet');
          } else if (airDist > 12 && r.isPlayer) {
            const nb = Math.min(20, Math.round(airDist * 0.4));
            r.nitro = Math.min(100, r.nitro + nb);
            this.pushNotification('AIR TIME', `${Math.round(airDist)} m`, 'cyan');
          }
          r.barrelRollActive = false;
          r.flatSpinActive = false;
          r.rig.stuntGroup.rotation.set(0, 0, 0);
          r.suspensionHeave = -0.24;
          if (r.isPlayer) {
            this.shakeIntensity = Math.max(this.shakeIntensity, 0.35);
            this.audio.playCrash(0.32);
          }
        }
      }

      // Suspension / deeper realistic weight transfer
      r.suspensionHeave = THREE.MathUtils.lerp(r.suspensionHeave, 0, Math.min(1, dt * 10));
      const isBrakingNow = r.isPlayer && brakeInput && r.speed > 4;
      const targetRoll = -r.steerAngle * 0.1 + (r.isDrifting ? r.driftDir * 0.08 : 0);
      const targetPitch = r.nitroStage > 0 ? -0.062 : isBrakingNow ? 0.058 : 0;
      r.bodyRoll = THREE.MathUtils.lerp(r.bodyRoll, targetRoll, Math.min(1, dt * 9));
      r.bodyPitch = THREE.MathUtils.lerp(r.bodyPitch, targetPitch, Math.min(1, dt * 8));

      // Brake disc heat glows cherry-orange to blazing red-hot under heavy braking
      if (isBrakingNow && r.speed > 20) {
        r.brakeHeat = Math.min(1, r.brakeHeat + dt * (0.85 + r.speed / 120));
        if (r.isPlayer && !r.isAirborne && r.speed > 32) {
          this.skidAccum += dt;
          if (this.skidAccum >= 0.028) {
            this.skidAccum = 0;
            for (const side of [-0.88, 0.88]) {
              this._tmpSmokePos
                .copy(r.worldPos)
                .addScaledVector(r.worldRight, side)
                .addScaledVector(r.worldTan, -1.35);
              this.stampSkidMark(this._tmpSmokePos, r.worldTan, r.worldUp);
            }
          }
        }
      } else {
        r.brakeHeat = Math.max(0, r.brakeHeat - dt * 0.38);
      }

      // Wet asphalt mist spray kicked up from rear tires
      if (this.isWetTrack && r.isPlayer && !r.isAirborne && r.speed > 24) {
        this.wetSprayAccum += dt;
        if (this.wetSprayAccum >= 0.036) {
          this.wetSprayAccum = 0;
          for (const side of [-0.9, 0.9]) {
            this._tmpSmokePos
              .copy(r.worldPos)
              .addScaledVector(r.worldRight, side)
              .addScaledVector(r.worldTan, -1.75)
              .addScaledVector(r.worldUp, 0.16);
            this.particles.emitWaterSpray(this._tmpSmokePos, r.worldTan);
          }
        }
      }

      r.rig.setNitroVisual(r.nitroStage, this.elapsed);
      r.rig.setBrakeVisual(r.isPlayer ? brakeInput : false, r.brakeHeat);
      r.rig.setReverseVisual(r.isPlayer ? r.speed < -0.5 : false);
      r.rig.setDriftSignal(r.isDrifting ? r.driftDir : 0, this.elapsed);
      this.syncRacerTransform(r);
    }

    // Slipstream drafting check for player tucked behind a rival
    let inSlipstream = false;
    if (this.phase === 'RACING' && player.wreckTimer <= 0 && !player.isAirborne && player.speed > 28) {
      for (let i = 0; i < this.racers.length; i++) {
        const other = this.racers[i];
        if (other.isPlayer || other.wreckTimer > 0) continue;
        const dsAhead = this.signedSplineDelta(player.s, other.s, tr.totalLength);
        if (dsAhead > 6 && dsAhead < 34 && Math.abs(player.lateral - other.lateral) < 2.8) {
          inSlipstream = true;
          break;
        }
      }
    }
    this.slipstreamActive = inSlipstream;
    if (inSlipstream) {
      const playerHardCap = (this.baseTopSpeedKmh / 3.6) * 1.25;
      player.speed = Math.min(playerHardCap, player.speed + 9.5 * dt);
      player.nitro = Math.min(100, player.nitro + 9.0 * dt);
    }

    // Ghost lap sample recording & hologram playback
    if (this.phase === 'RACING' && !player.finished) {
      this.ghostRecordAccum += dt;
      if (this.ghostRecordAccum >= 0.14) {
        this.ghostRecordAccum = 0;
        this.ghostRecording.push({
          t: Number(this.raceTimeSec.toFixed(2)),
          s: Number(player.s.toFixed(1)),
          l: Number(player.lateral.toFixed(2)),
          y: Number(player.yOffset.toFixed(2)),
        });
      }
    }
    this.updateGhostPlayback();

    // Live gap to leader (or gap ahead of 2nd when leading)
    const leader = sortedStandings[0];
    if (leader.isPlayer) {
      const second = sortedStandings[1];
      this.gapToLeaderSec = second
        ? Math.max(0, (player.totalS - second.totalS) / Math.max(25, player.speed))
        : null;
    } else {
      this.gapToLeaderSec = -Math.max(0, (leader.totalS - player.totalS) / Math.max(25, player.speed));
    }

    // Car-to-car collisions & Knockdowns
    this.resolveCollisions(tr.totalLength);

    // Rich hyper-real procedural audio scaled safely to each car's actual top speed
    const playerMaxMs = Math.max(60, this.baseTopSpeedKmh / 3.6);
    const speedRatio = Math.min(1.38, Math.max(0, player.speed / playerMaxMs));
    const gear = Math.min(6, Math.max(1, Math.floor((player.speed / Math.max(62, playerMaxMs * 1.02)) * 6) + 1));
    const inTunnel = this.isInTunnel(player.s / tr.totalLength);
    const slideIntensity = player.isAirborne
      ? 0
      : player.isDrifting
        ? Math.min(1, 0.52 + Math.abs(player.driftAngle) * 1.45 + speedRatio * 0.2)
        : brakeInput && player.speed > 26
          ? Math.min(0.82, speedRatio * 0.72)
          : Math.abs(player.steerAngle) > 0.58 && speedRatio > 0.65
            ? 0.28
            : 0;

    // Emit fiery exhaust pop spark burst synchronized with high-RPM upshift backfire!
    if (gear > this.lastGearAudio && speedRatio > 0.28 && player.wreckTimer <= 0) {
      for (const side of [-0.36, 0.36]) {
        this._tmpSparkPos
          .copy(player.worldPos)
          .addScaledVector(player.worldRight, side)
          .addScaledVector(player.worldTan, -2.35)
          .addScaledVector(player.worldUp, 0.34);
        this.particles.emitShiftPop(this._tmpSparkPos, player.worldTan);
      }
    }
    this.lastGearAudio = gear;

    this.audio.update({
      active: this.phase === 'RACING' && player.wreckTimer <= 0,
      speedRatio,
      gear,
      nitroStage: player.nitroStage,
      slideIntensity,
      inTunnel,
      braking: brakeInput,
      scraping: this.playerScraping,
      throttleLift: !gasInput || brakeInput,
    });
    this.playerScraping = false;

    // Stream local player telemetry in multiplayer (~20Hz)
    if (this.mpClient && this.mpRoom && this.phase === 'RACING' && !player.finished) {
      this.mpSendAccum += dt;
      if (this.mpSendAccum >= 0.05) {
        this.mpSendAccum = 0;
        const lap = Math.min(this.totalLaps, Math.max(1, Math.floor(Math.max(0, player.totalS) / tr.totalLength) + 1));
        this.mpClient.sendRaceState({
          s: player.s,
          totalS: player.totalS,
          lap,
          lateral: player.lateral,
          yOffset: player.yOffset,
          speed: player.speed,
          driftAngle: player.driftAngle,
          steerAngle: player.steerAngle,
          nitroStage: player.nitroStage,
          braking: brakeInput,
          wrecking: player.wreckTimer > 0,
        });
      }
    }

    // Throttled HUD updates (~24Hz)
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.04) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private stepPlayerInput(
    r: RacerState,
    steerInput: number,
    gasInput: boolean,
    brakeInput: boolean,
    driftHeld: boolean,
    nitroTap: boolean,
    dt: number
  ): void {
    // Handle nitro activation / Perfect Nitro tap
    if (nitroTap) {
      if (r.nitroStage === 0 && r.nitro >= 14) {
        if (r.nitro >= 92) {
          r.nitroStage = 3; // Shockwave
          r.nitroTimer = 0;
          r.perfectWindowTimer = 0;
          r.perfectUsedInBurst = true;
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.55);
          this.pushNotification('SHOCKWAVE', 'RED OVERDRIVE', 'red');
          this.audio.playTone(140, 520, 0.28, 'sawtooth', 0.14);
        } else {
          r.nitroStage = 1;
          r.nitroTimer = 0;
          r.perfectWindowTimer = 1.25;
          r.perfectUsedInBurst = false;
          this.audio.playTone(110, 380, 0.22, 'sawtooth', 0.12);
        }
      } else if (r.nitroStage === 1 && !r.perfectUsedInBurst) {
        const prog = 1 - r.perfectWindowTimer / 1.25;
        if (prog >= 0.32 && prog <= 0.96) {
          r.nitroStage = 2; // Perfect Nitro!
          r.perfectUsedInBurst = true;
          r.perfectWindowTimer = 0;
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.4);
          this.pushNotification('PERFECT NITRO', 'STAGE 2 BOOST', 'red');
          this.audio.playTone(260, 620, 0.24, 'sawtooth', 0.13);
        } else {
          r.nitroStage = 0;
          r.perfectWindowTimer = 0;
        }
      } else if (r.nitroStage > 0) {
        r.nitroStage = 0;
        r.perfectWindowTimer = 0;
      }
    }

    if (r.nitroStage > 0) {
      r.nitroTimer += dt;
      if (r.nitroStage === 1 && !r.perfectUsedInBurst) {
        r.perfectWindowTimer = Math.max(0, r.perfectWindowTimer - dt);
      }
      const drain = r.nitroStage === 3 ? 28 : r.nitroStage === 2 ? 20 : 16;
      r.nitro = Math.max(0, r.nitro - drain * dt);
      if (r.nitro <= 0.5) {
        r.nitro = 0;
        r.nitroStage = 0;
        r.perfectWindowTimer = 0;
      }
    } else {
      // Gentle passive nitro trickle
      r.nitro = Math.min(100, r.nitro + dt * 1.4);
    }

    // Full manual throttle & braking (no auto-accelerate) scaled cleanly to real speed
    const baseMs = this.baseTopSpeedKmh / 3.6;
    const isGod = Boolean(this.playerCar.visual.isGodCar || this.playerCar.category === 'GOD');
    const brakeRate = isGod ? Math.max(240, baseMs * 0.65) : Math.max(58, baseMs * 0.55);
    const accel =
      (r.nitroStage === 3 ? 62 : r.nitroStage === 2 ? 48 : r.nitroStage === 1 ? 38 : 28) * this.accelMult;
    if (brakeInput) {
      if (r.speed > 0.6) {
        r.speed = Math.max(0, r.speed - brakeRate * dt);
      } else {
        r.speed = Math.max(-14, r.speed - 18 * dt);
      }
    } else if (gasInput || r.nitroStage > 0) {
      r.speed = Math.min(baseMs * 1.25, r.speed + accel * dt);
    } else {
      // Smooth aerodynamic & rolling resistance coast down
      const drag = r.speed > 0 ? 11 + r.speed * 0.2 : -18;
      if (r.speed > 0) r.speed = Math.max(0, r.speed - drag * dt);
      else if (r.speed < 0) r.speed = Math.min(0, r.speed + 18 * dt);
    }

    // Drift engagement
    if (driftHeld && Math.abs(steerInput) > 0.15 && r.speed > 20 && !r.isAirborne) {
      if (!r.isDrifting) {
        r.isDrifting = true;
        r.driftDir = Math.sign(steerInput);
      }
    } else if (!driftHeld || r.speed < 16) {
      r.isDrifting = false;
      r.driftDir = 0;
    }

    const targetSteer = r.isDrifting ? r.driftDir * 0.55 + steerInput * 0.55 : steerInput * 0.72;
    r.steerAngle = THREE.MathUtils.lerp(r.steerAngle, targetSteer, Math.min(1, dt * 10));
    const targetDriftAngle = r.isDrifting ? r.driftDir * 0.34 : 0;
    r.driftAngle = THREE.MathUtils.lerp(r.driftAngle, targetDriftAngle, Math.min(1, dt * 8));
  }

  private stepAiInput(
    r: RacerState,
    player: RacerState,
    posSpeedMult: number,
    dt: number
  ): void {
    const tr = this.trackResult!;
    const hw = tr.roadWidth * 0.5 - 2.6;

    // Gentle local rubber banding combined with strict 1st-place (1.43x) / 6th-place (0.72x) multiplier
    const gap = player.totalS - r.totalS;
    const rubber = posSpeedMult === 1 ? THREE.MathUtils.clamp(gap / 140, -0.14, 0.18) : 0;
    const targetSpeed =
      (70 * r.skill * this.speedMult * posSpeedMult + rubber * 22) *
      (r.nitroStage > 0 ? 1.24 : 1.0);

    if (r.speed < targetSpeed) {
      const accelBoost = posSpeedMult > 1 ? 1.43 : posSpeedMult < 1 ? 0.65 : 1.0;
      r.speed += (21 + r.skill * 6) * this.accelMult * accelBoost * dt;
    } else {
      r.speed -= 16 * dt;
    }

    // AI nitro management
    if (r.nitroStage > 0) {
      r.nitro = Math.max(0, r.nitro - 19 * dt);
      if (r.nitro <= 2) r.nitroStage = 0;
    } else {
      r.nitro = Math.min(100, r.nitro + dt * 3.5);
      if (r.nitro > 68 && Math.random() < dt * 0.35 && !r.finished) {
        r.nitroStage = r.nitro > 90 ? 2 : 1;
      }
    }

    // AI lane selection
    r.aiLatTimer -= dt;
    if (r.aiLatTimer <= 0) {
      r.aiLatTimer = 1.6 + Math.random() * 2.2;
      r.aiTargetLat = (Math.random() * 2 - 1) * hw;
    }

    const latErr = r.aiTargetLat - r.lateral;
    r.steerAngle = THREE.MathUtils.clamp(latErr * 0.14, -0.65, 0.65);

    const frame = tr.sampleFrame(r.s);
    r.isDrifting = Math.abs(frame.curvature) > 0.11 && r.speed > 38;
    r.driftDir = r.isDrifting ? Math.sign(frame.curvature) : 0;
    r.driftAngle = THREE.MathUtils.lerp(r.driftAngle, r.isDrifting ? r.driftDir * 0.28 : 0, Math.min(1, dt * 6));
  }

  private resolveCollisions(totalLength: number): void {
    const player = this.racers.find((r) => r.isPlayer);
    for (let i = 0; i < this.racers.length; i++) {
      const a = this.racers[i];
      if (a.wreckTimer > 0) continue;
      for (let j = i + 1; j < this.racers.length; j++) {
        const b = this.racers[j];
        if (b.wreckTimer > 0) continue;
        if (Math.abs(a.yOffset - b.yOffset) > 1.8) continue;

        const ds = this.signedSplineDelta(a.s, b.s, totalLength);
        const dl = a.lateral - b.lateral;
        if (Math.abs(ds) < 4.5 && Math.abs(dl) < 2.28) {
          const pushSign = dl >= 0 ? 1 : -1;
          const overlap = (2.28 - Math.abs(dl)) * 0.56;
          a.lateral += pushSign * overlap;
          b.lateral -= pushSign * overlap;

          // Physical lateral rebound bounce
          a.lateralVel = pushSign * Math.max(Math.abs(a.lateralVel) * 0.5, 6.5);
          b.lateralVel = -pushSign * Math.max(Math.abs(b.lateralVel) * 0.5, 6.5);

          const pairKey = a.id < b.id ? `${a.id}_${b.id}` : `${b.id}_${a.id}`;
          const cooled = !this.pairCrashCooldowns.has(pairKey);
          if (!cooled) continue;
          this.pairCrashCooldowns.set(pairKey, 0.36);

          const relSpeed = Math.abs(a.speed - b.speed) + Math.abs(a.lateralVel - b.lateralVel) * 0.4;
          const severity = THREE.MathUtils.clamp(0.45 + relSpeed / 26, 0.45, 1.25);

          // Dramatic impact burst: sparks, debris, smoke plume, expanding 3D shockwave ring
          this._tmpSparkPos.addVectors(a.worldPos, b.worldPos).multiplyScalar(0.5);
          this._tmpSparkPos.y += 0.68;
          this.particles.emitCrashBurst(this._tmpSparkPos, severity, a.color, b.color);

          // Impact recoil wobble & chassis flash animation on both colliding cars
          a.crashAnimTimer = 0.48;
          a.crashAnimDir = pushSign;
          a.crashFlashTimer = 0.28;
          b.crashAnimTimer = 0.48;
          b.crashAnimDir = -pushSign;
          b.crashFlashTimer = 0.28;

          const playerInvolved = a.isPlayer || b.isPlayer;
          if (playerInvolved) {
            const p = a.isPlayer ? a : b;
            const opp = a.isPlayer ? b : a;
            const isKnockdown = p.nitroStage > 0 || p.speed - opp.speed > 10;
            if (isKnockdown && opp.wreckTimer <= 0) {
              opp.wreckTimer = 1.9;
              opp.vy = 10.5;
              opp.crashAnimDir = pushSign * (a.isPlayer ? -1 : 1);
              p.knockdowns++;
              p.nitro = Math.min(100, p.nitro + 35);
              this.hitstopTimer = 0.055;
              this.shakeIntensity = 1.0;
              this.crashFlash = 0.72;
              this.audio.playCrash(1.15);
              this.pushNotification('KNOCKDOWN!', `${opp.name.toUpperCase()} +35%`, 'red');
            } else {
              p.speed *= 0.94;
              this.shakeIntensity = Math.max(this.shakeIntensity, 0.55 * severity);
              this.crashFlash = Math.max(this.crashFlash, 0.36 * severity);
              this.audio.playCrash(Math.max(0.65, severity * 0.9));
              this.pushNotification('IMPACT!', 'CRASH', 'amber');
            }
          } else {
            // AI-vs-AI collision: play distance-attenuated crash sound & brief recoil
            a.speed *= 0.92;
            b.speed *= 0.92;
            if (player) {
              const dist = player.worldPos.distanceTo(this._tmpSparkPos);
              if (dist < 65) {
                const volScale = Math.max(0.22, 1 - dist / 65);
                this.audio.playCrash(severity * volScale * 0.7);
              }
            }
          }
        }
      }
    }
  }

  private signedSplineDelta(sFrom: number, sTo: number, len: number): number {
    let d = sTo - sFrom;
    if (d > len * 0.5) d -= len;
    if (d < -len * 0.5) d += len;
    return d;
  }

  private syncRacerTransform(r: RacerState): void {
    const tr = this.trackResult;
    if (!tr) return;

    tr.sampleFrame(r.s, this._tmpPos, this._tmpTan, this._tmpRight, this._tmpUp);
    r.worldPos
      .copy(this._tmpPos)
      .addScaledVector(this._tmpRight, r.lateral)
      .addScaledVector(this._tmpUp, r.yOffset);
    r.worldTan.copy(this._tmpTan);
    r.worldRight.copy(this._tmpRight);
    r.worldUp.copy(this._tmpUp);

    r.rig.root.position.copy(r.worldPos);
    this._tmpNegTan.copy(this._tmpTan).negate();
    this._tmpBasis.makeBasis(this._tmpRight, this._tmpUp, this._tmpNegTan);
    this._tmpQuat.setFromRotationMatrix(this._tmpBasis);
    r.rig.root.quaternion.copy(this._tmpQuat);
    // Apply drift slip yaw (right turn steerAngle > 0 rotates counter-clockwise around Y with -)
    r.rig.root.rotateY(-r.driftAngle);

    // Body suspension, lean, and collision impact wobble
    const crashWobble =
      r.crashAnimTimer > 0
        ? Math.sin(r.crashAnimTimer * 36) * (r.crashAnimTimer / 0.48) * 0.16 * r.crashAnimDir
        : 0;
    const crashYaw =
      r.crashAnimTimer > 0
        ? Math.sin(r.crashAnimTimer * 28) * (r.crashAnimTimer / 0.48) * 0.2 * r.crashAnimDir
        : 0;
    r.rig.bodyGroup.position.y = -0.62 + r.suspensionHeave + Math.abs(crashWobble) * 0.35;
    r.rig.bodyGroup.rotation.x = r.bodyPitch + Math.abs(crashWobble) * 0.25;
    r.rig.bodyGroup.rotation.y = crashYaw;
    r.rig.bodyGroup.rotation.z = r.bodyRoll + crashWobble;

    // Wheel steer & spin
    r.rig.frontLeftSteer.rotation.y = -r.steerAngle * 0.55;
    r.rig.frontRightSteer.rotation.y = -r.steerAngle * 0.55;
    r.rig.steeringWheel.rotation.z = -r.steerAngle * 0.9;
    for (let i = 0; i < r.rig.wheels.length; i++) {
      r.rig.wheels[i].rotation.x = -r.wheelSpin;
    }

    // Contact shadow stays flat on track surface beneath car
    r.rig.contactShadow.position.y = Math.max(0.04, 0.04 - r.yOffset);
    const shScale = Math.max(0.45, 1 - r.yOffset * 0.08);
    r.rig.contactShadow.scale.set(shScale, 1, shScale);
    (r.rig.contactShadow.material as THREE.MeshBasicMaterial).opacity = Math.max(0.15, 0.62 - r.yOffset * 0.06);
  }

  private getStandings(): RacerState[] {
    return [...this.racers].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTimeSec - b.finishTimeSec;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.totalS - a.totalS;
    });
  }

  private finishPlayerRace(): void {
    const tr = this.trackResult!;
    this.phase = 'FINISHED';
    this.screen = 'RESULTS';
    this.audio.update(false, 0, 1, 0, false);
    this.audio.playVictory();

    const player = this.racers.find((r) => r.isPlayer)!;
    const playerIsGod = this.isPlayerGodCar();

    // Estimate finish times for AI racers still running
    const raceLen = tr.totalLength * this.totalLaps;
    const sorted = this.getStandings();
    if (playerIsGod) {
      const pIdx = sorted.findIndex((r) => r.isPlayer);
      if (pIdx > 0) {
        const [p] = sorted.splice(pIdx, 1);
        sorted.unshift(p);
      }
    }
    const standings = sorted.map((r, i) => {
      let timeSec = r.finishTimeSec;
      if (!r.finished) {
        const rem = Math.max(0, raceLen - r.totalS);
        timeSec = this.raceTimeSec + rem / Math.max(40, r.speed);
      }
      if (playerIsGod && !r.isPlayer && timeSec <= player.finishTimeSec) {
        timeSec = player.finishTimeSec + 0.8 + i * 0.45;
      }
      return {
        name: r.name,
        color: r.color,
        position: i + 1,
        timeSec,
        isPlayer: r.isPlayer,
      };
    });

    const playerStanding = standings.find((s) => s.isPlayer)!;
    if (this.mpClient && this.mpRoom) {
      this.mpClient.finishRace(playerStanding.timeSec);
    }
    const { best, isNew } = saveBestTime(this.trackSpec.id, playerStanding.timeSec);
    const ghostSaved = isNew ? saveGhost(this.trackSpec.id, playerStanding.timeSec, this.ghostRecording) : false;

    const bonuses: RaceBonusItem[] = [];
    if (this.playerWreckCount === 0) bonuses.push({ label: 'CLEAN RACE', reward: 450 });
    if (player.totalDriftMeters >= 250) bonuses.push({ label: 'DRIFT MASTER', reward: 350 });
    if (player.totalAirMeters >= 80) bonuses.push({ label: 'AIR ACE', reward: 300 });
    if (player.barrelRollCount >= 2) bonuses.push({ label: 'ROLL KING', reward: 400 });
    if (player.knockdowns >= 2) bonuses.push({ label: 'KO PRO', reward: 350 });
    if (isNew) bonuses.push({ label: 'NEW RECORD', reward: 500 });
    const bonusTotal = bonuses.reduce((sum, b) => sum + b.reward, 0);

    const rewardMoney =
      calculateRaceReward(
        playerStanding.position,
        Math.round(player.totalDriftMeters),
        Math.round(player.totalAirMeters),
        player.knockdowns,
        isNew,
        this.trackSpec.firstPlacePrize
      ) + bonusTotal;

    this.callbacks.onScreenChange('RESULTS');
    this.callbacks.onResults({
      trackId: this.trackSpec.id,
      trackName: this.trackSpec.name,
      position: playerStanding.position,
      totalRacers: this.racers.length,
      raceTimeSec: playerStanding.timeSec,
      bestTimeSec: best,
      isNewBest: isNew,
      topSpeedKmh: player.topSpeedKmh,
      driftMeters: Math.round(player.totalDriftMeters),
      airMeters: Math.round(player.totalAirMeters),
      barrelRolls: player.barrelRollCount,
      knockdowns: player.knockdowns,
      rewardMoney,
      bonuses,
      ghostSaved,
      standings,
    });
    this.emitHud();
  }

  private updateCamera(dt: number): void {
    const player = this.racers.find((r) => r.isPlayer);
    if (!player) return;

    if (this.photoModeActive) {
      const horiz = Math.cos(this.photoPitch) * this.photoDist;
      const vert = Math.sin(this.photoPitch) * this.photoDist + this.photoHeight;
      this.camera.position.set(
        player.worldPos.x + Math.sin(this.photoYaw) * horiz,
        player.worldPos.y + vert,
        player.worldPos.z + Math.cos(this.photoYaw) * horiz
      );
      this._tmpLook.copy(player.worldPos).addScaledVector(player.worldUp, 0.72);
      this.camera.lookAt(this._tmpLook);
      this.camera.rotateZ(this.photoRoll);
      if (Math.abs(this.camera.fov - 52) > 0.05) {
        this.camera.fov = 52;
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    if (this.screen === 'SELECT') {
      const dist = 20;
      const height = 8.5;
      const focus = this._tmpTarget.copy(player.worldPos).addScaledVector(player.worldTan, 8);
      this._tmpCamPos.set(
        focus.x + Math.cos(this.previewOrbitAngle) * dist,
        focus.y + height,
        focus.z + Math.sin(this.previewOrbitAngle) * dist
      );
      if (!this.camInit) {
        this.camPos.copy(this._tmpCamPos);
        this.camLook.copy(focus);
        this.camInit = true;
      } else {
        this.camPos.lerp(this._tmpCamPos, Math.min(1, dt * 6));
        this.camLook.lerp(focus, Math.min(1, dt * 6));
      }
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, 54, Math.min(1, dt * 4));
      this.camera.updateProjectionMatrix();
      return;
    }

    const playerMaxMs = Math.max(60, this.baseTopSpeedKmh / 3.6);
    const speedRatio = Math.min(1.42, player.speed / playerMaxMs);
    const nitroExtra = player.nitroStage === 3 ? 16 : player.nitroStage === 2 ? 12 : player.nitroStage === 1 ? 8 : 0;

    if (this.cameraMode === 'hood') {
      this._tmpCamPos
        .copy(player.worldPos)
        .addScaledVector(player.worldUp, 1.48)
        .addScaledVector(player.worldTan, 0.45);
      this._tmpLook
        .copy(player.worldPos)
        .addScaledVector(player.worldUp, 1.15)
        .addScaledVector(player.worldTan, 30);
      this.camPos.copy(this._tmpCamPos);
      this.camLook.copy(this._tmpLook);
    } else {
      const dist = this.cameraMode === 'far' ? 11.4 : 8.2;
      const height = this.cameraMode === 'far' ? 4.4 : 3.25;
      const latLag = player.driftAngle * -2.2 + player.steerAngle * -0.9;
      this._tmpCamPos
        .copy(player.worldPos)
        .addScaledVector(player.worldTan, -(dist + (player.nitroStage > 0 ? 1.1 : 0)))
        .addScaledVector(player.worldRight, latLag)
        .addScaledVector(player.worldUp, height);
      this._tmpLook
        .copy(player.worldPos)
        .addScaledVector(player.worldTan, 16)
        .addScaledVector(player.worldUp, 1.1);

      if (!this.camInit) {
        this.camPos.copy(this._tmpCamPos);
        this.camLook.copy(this._tmpLook);
        this.camInit = true;
      } else {
        const damp = 1 - Math.exp(-11 * dt);
        this.camPos.lerp(this._tmpCamPos, damp);
        this.camLook.lerp(this._tmpLook, 1 - Math.exp(-14 * dt));
      }
    }

    // Impact / nitro / high-speed aerodynamic micro-shake & tunnel rumble
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 2.2);
    const highSpeedShake = Math.max(0, speedRatio - 0.65) * 0.055;
    const inTunnelCam = this.trackResult ? this.isInTunnel(player.s / this.trackResult.totalLength) : false;
    const tunnelRumble = inTunnelCam && speedRatio > 0.35 ? 0.025 : 0;
    const shakeMag =
      this.shakeIntensity +
      highSpeedShake +
      tunnelRumble +
      (player.nitroStage === 3 ? 0.11 : player.nitroStage > 0 ? 0.05 : 0);
    const sx = (Math.random() - 0.5) * shakeMag * 0.68;
    const sy = (Math.random() - 0.5) * shakeMag * 0.48;

    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
    this.camera.lookAt(this.camLook);

    const targetFov = Math.min(92, 60 + speedRatio * 18 + nitroExtra);
    this.camFov = THREE.MathUtils.lerp(this.camFov, targetFov, Math.min(1, dt * 6));
    if (Math.abs(this.camera.fov - this.camFov) > 0.05) {
      this.camera.fov = this.camFov;
      this.camera.updateProjectionMatrix();
    }
  }

  private emitHud(): void {
    const tr = this.trackResult;
    const player = this.racers.find((r) => r.isPlayer);
    if (!tr || !player) return;

    const sorted = this.getStandings();
    const posIdx = sorted.findIndex((r) => r.isPlayer);
    const lap = Math.min(this.totalLaps, Math.max(1, Math.floor(Math.max(0, player.totalS) / tr.totalLength) + 1));
    const blips: MinimapBlip[] = this.racers.map((r) => {
      const mp = tr.worldToMinimap(r.worldPos);
      return {
        x: mp.x,
        y: mp.y,
        isPlayer: r.isPlayer,
        color: r.color,
      };
    });

    const isTouchDevice =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches);

    const perfectActive = player.nitroStage === 1 && !player.perfectUsedInBurst && player.perfectWindowTimer > 0;
    const perfectProgress = perfectActive ? Math.min(1, Math.max(0, 1 - player.perfectWindowTimer / 1.25)) : 0;

    this.callbacks.onHudUpdate({
      phase: this.phase,
      countdownValue: Math.max(0, Math.ceil(this.countdownTimer)),
      speedKmh: Math.max(0, Math.round(Math.max(0, player.speed) * 3.6)),
      gear: Math.min(6, Math.max(1, Math.floor((Math.max(0, player.speed) / Math.max(60, (this.baseTopSpeedKmh / 3.6) * 1.02)) * 6) + 1)),
      nitro: Math.round(player.nitro),
      nitroActive: player.nitroStage > 0,
      nitroStage: player.nitroStage,
      perfectWindowActive: perfectActive,
      perfectWindowProgress: perfectProgress,
      position: posIdx >= 0 ? posIdx + 1 : this.racers.length,
      totalRacers: this.racers.length,
      lap,
      totalLaps: this.totalLaps,
      raceTimeSec: this.raceTimeSec,
      isDrifting: player.isDrifting && !player.isAirborne,
      driftMeters: Math.round(player.driftMetersAccum),
      isAirborne: player.isAirborne,
      airMeters: player.isAirborne ? Math.max(0, Math.round(player.totalS - player.airStartTotalS)) : 0,
      knockdowns: player.knockdowns,
      wrongWay: player.wrongWay,
      notifications: this.notifications.map(({ id, title, value, tone }) => ({ id, title, value, tone })),
      blips,
      cameraMode: this.cameraMode,
      muted: this.audio.isMuted(),
      isTouchDevice,
      headlightsOn: this.headlightsOn,
      crashFlash: this.crashFlash,
      isWetTrack: this.isWetTrack,
      slipstreamActive: this.slipstreamActive,
      gapToLeaderSec: this.gapToLeaderSec,
      hasGhost: Boolean(this.ghostPlayback),
      photoMode: this.photoModeActive,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.clearTimeout(this.pollTimer);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.handleKeyDown, { capture: true });
    window.removeEventListener('keyup', this.handleKeyUp, { capture: true });
    window.removeEventListener('pointerdown', this.handleGestureUnlock, { capture: true });
    window.removeEventListener('touchstart', this.handleGestureUnlock, { capture: true });
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);

    if (this.mpUnsub) {
      this.mpUnsub();
      this.mpUnsub = null;
    }
    this.remoteTelemetry.clear();

    this.clearRacers();
    if (this.ghostRig) {
      this.scene.remove(this.ghostRig.root);
      this.ghostRig.dispose();
      this.ghostRig = null;
    }
    if (this.ghostMat) {
      this.ghostMat.dispose();
      this.ghostMat = null;
    }
    if (this.trackResult) {
      this.trackResult.dispose();
      this.trackResult = null;
    }
    this.particles.dispose();
    this.skidMesh.geometry.dispose();
    (this.skidMesh.material as THREE.Material).dispose();
    this.rainMesh.geometry.dispose();
    (this.rainMesh.material as THREE.Material).dispose();
    this.audio.dispose();
    this.envTarget.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
