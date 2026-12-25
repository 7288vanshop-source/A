const BG_MUSIC_URL = '/assets/aistudio/studiokolomna-no-copyright-music-632665_3e566446.mp3';

const CAR_SELECT_SOUND_URLS = [
  '/assets/aistudio/2_2000df37.mp3',
  '/assets/aistudio/3_9a2ca7d8.mp3',
] as const;

const RACE_END_MUSIC_URL =
  '/assets/aistudio/freesound_community-dubstep-75bpm-67136_deeb4088.mp3';

const LOBBY_PULSE_URL = '/assets/aistudio/7U_77916719.mp3';
const LOBBY_PULSE_INTERVAL_MS = 10_000;

let bgAudio: HTMLAudioElement | null = null;
let bgDesiredVolume = 0.48;
let bgSuppressed = false;
let bgUnlockBound = false;
let bgStarted = false;

let carSelectAudios: HTMLAudioElement[] | null = null;
let carSelectToggle = 0;

let raceEndAudio: HTMLAudioElement | null = null;
let raceEndActive = false;

let lobbyPulseAudio: HTMLAudioElement | null = null;
let lobbyPulseTimer: number | null = null;
let lobbyPulseEnabled = false;
let lobbyPulseVolume = 0.45;
let lobbyPulsePlayedOnce = false;

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function ensureBgAudio(): HTMLAudioElement {
  if (!bgAudio) {
    bgAudio = new Audio(BG_MUSIC_URL);
    bgAudio.loop = true;
    bgAudio.preload = 'auto';
    bgAudio.volume = bgDesiredVolume;
  }
  return bgAudio;
}

function tryPlayBg(): void {
  if (typeof window === 'undefined' || bgSuppressed) return;
  const audio = ensureBgAudio();
  audio.volume = bgDesiredVolume;
  if (bgDesiredVolume <= 0.001) return;
  if (!audio.paused) return;

  const p = audio.play();
  if (p && typeof p.then === 'function') {
    p.then(() => {
      bgStarted = true;
      unbindUnlockListeners();
    }).catch(() => {
      // Browser blocked autoplay until user interacts; unlock listener will retry.
    });
  }
}

function playLobbyPulseClip(): void {
  if (typeof window === 'undefined' || !lobbyPulseEnabled) return;
  if (lobbyPulseVolume <= 0.001) return;

  if (!lobbyPulseAudio) {
    lobbyPulseAudio = new Audio(LOBBY_PULSE_URL);
    lobbyPulseAudio.preload = 'auto';
  }
  lobbyPulseAudio.volume = lobbyPulseVolume;
  lobbyPulseAudio.currentTime = 0;
  const p = lobbyPulseAudio.play();
  if (p && typeof p.then === 'function') {
    p.then(() => {
      lobbyPulsePlayedOnce = true;
    }).catch(() => {
      // Ignore autoplay rejections until first user interaction.
    });
  }
}

function handleFirstGesture(): void {
  if (!bgStarted && !bgSuppressed) {
    tryPlayBg();
  }
  if (lobbyPulseEnabled && !lobbyPulsePlayedOnce) {
    playLobbyPulseClip();
  }
}

function bindUnlockListeners(): void {
  if (bgUnlockBound || typeof window === 'undefined') return;
  bgUnlockBound = true;
  window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
  window.addEventListener('keydown', handleFirstGesture, { passive: true });
}

function unbindUnlockListeners(): void {
  if (!bgUnlockBound || typeof window === 'undefined') return;
  bgUnlockBound = false;
  window.removeEventListener('pointerdown', handleFirstGesture);
  window.removeEventListener('keydown', handleFirstGesture);
}

/**
 * Starts the looping background soundtrack and syncs volume with user settings.
 * Safe to call repeatedly as volume or page state changes.
 */
export function startBackgroundMusic(
  masterPct: number,
  musicPct: number,
  duckMultiplier = 1
): void {
  if (typeof window === 'undefined') return;
  bgDesiredVolume = clamp01((masterPct / 100) * (musicPct / 100) * duckMultiplier);
  const audio = ensureBgAudio();
  audio.volume = bgDesiredVolume;

  if (bgSuppressed) {
    audio.pause();
    return;
  }

  if (bgDesiredVolume <= 0.001) {
    audio.pause();
    return;
  }

  bindUnlockListeners();
  tryPlayBg();
}

export function stopBackgroundMusic(): void {
  unbindUnlockListeners();
  if (bgAudio) {
    bgAudio.pause();
  }
}

/**
 * Plays the race-end music track and temporarily pauses the background loop.
 */
export function playRaceEndMusic(masterPct: number, musicPct: number): void {
  if (typeof window === 'undefined') return;
  const vol = clamp01((masterPct / 100) * (musicPct / 100));
  bgSuppressed = true;
  if (bgAudio) {
    bgAudio.pause();
  }

  if (!raceEndAudio) {
    raceEndAudio = new Audio(RACE_END_MUSIC_URL);
    raceEndAudio.loop = true;
    raceEndAudio.preload = 'auto';
  }
  raceEndAudio.volume = vol;

  if (vol <= 0.001) {
    raceEndAudio.pause();
    return;
  }

  if (!raceEndActive || raceEndAudio.paused) {
    raceEndAudio.currentTime = 0;
    raceEndActive = true;
    const p = raceEndAudio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        // Ignore playback rejection
      });
    }
  }
}

export function updateRaceEndVolume(masterPct: number, musicPct: number): void {
  if (!raceEndAudio) return;
  const vol = clamp01((masterPct / 100) * (musicPct / 100));
  raceEndAudio.volume = vol;
  if (vol <= 0.001) {
    raceEndAudio.pause();
  } else if (raceEndActive && raceEndAudio.paused) {
    void raceEndAudio.play().catch(() => {});
  }
}

export function stopRaceEndMusic(): void {
  raceEndActive = false;
  if (raceEndAudio) {
    raceEndAudio.pause();
    raceEndAudio.currentTime = 0;
  }
  if (bgSuppressed) {
    bgSuppressed = false;
    tryPlayBg();
  }
}

/**
 * Enables or disables the 10-second lobby rev sound (Home, Car Select, Map Select).
 * Does not reset the 10-second timer when moving between those three screens.
 */
export function setLobbyPulseEnabled(
  enabled: boolean,
  masterPct: number,
  sfxPct: number
): void {
  if (typeof window === 'undefined') return;
  lobbyPulseVolume = clamp01((masterPct / 100) * (sfxPct / 100) * 0.68);
  if (lobbyPulseAudio) {
    lobbyPulseAudio.volume = lobbyPulseVolume;
  }

  if (enabled === lobbyPulseEnabled) return;
  lobbyPulseEnabled = enabled;

  if (enabled) {
    bindUnlockListeners();
    playLobbyPulseClip();
    if (lobbyPulseTimer === null) {
      lobbyPulseTimer = window.setInterval(() => {
        playLobbyPulseClip();
      }, LOBBY_PULSE_INTERVAL_MS);
    }
  } else {
    stopLobbyPulse();
  }
}

export function stopLobbyPulse(): void {
  lobbyPulseEnabled = false;
  if (lobbyPulseTimer !== null && typeof window !== 'undefined') {
    window.clearInterval(lobbyPulseTimer);
    lobbyPulseTimer = null;
  }
  if (lobbyPulseAudio) {
    lobbyPulseAudio.pause();
    lobbyPulseAudio.currentTime = 0;
  }
}

function ensureCarSelectAudios(): HTMLAudioElement[] {
  if (!carSelectAudios) {
    carSelectAudios = CAR_SELECT_SOUND_URLS.map((url) => {
      const a = new Audio(url);
      a.preload = 'auto';
      return a;
    });
  }
  return carSelectAudios;
}

/**
 * Plays car selection audio clips (2 & 3) alternating on each selection
 * so both clips play cleanly without overlapping.
 */
export function playCarSelectSound(masterPct: number, sfxPct: number): void {
  if (typeof window === 'undefined') return;
  const vol = clamp01((masterPct / 100) * (sfxPct / 100));
  if (vol <= 0.001) return;

  const clips = ensureCarSelectAudios();
  for (const clip of clips) {
    clip.pause();
    clip.currentTime = 0;
  }

  const chosen = clips[carSelectToggle % clips.length];
  carSelectToggle = (carSelectToggle + 1) % clips.length;
  chosen.volume = vol;
  chosen.currentTime = 0;

  const p = chosen.play();
  if (p && typeof p.catch === 'function') {
    p.catch(() => {
      // Ignore autoplay rejections if triggered without gesture
    });
  }
}

export function stopCarSelectSounds(): void {
  if (!carSelectAudios) return;
  for (const clip of carSelectAudios) {
    clip.pause();
    clip.currentTime = 0;
  }
}
