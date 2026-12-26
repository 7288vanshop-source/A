import { useEffect } from 'react';

type OrientationWithLock = ScreenOrientation & {
  lock?: (orientation: 'landscape' | 'portrait' | 'any' | 'natural') => Promise<void>;
};

function shouldForceLandscape(): boolean {
  if (typeof window === 'undefined') return false;
  const isCoarse =
    window.matchMedia('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0;
  const isPortrait = window.innerHeight > window.innerWidth;
  const isMobileWidth = window.innerWidth <= 900;
  return isCoarse && isPortrait && isMobileWidth;
}

function tryLockHardwareLandscape(): void {
  if (typeof screen === 'undefined') return;
  try {
    const orientation = screen.orientation as OrientationWithLock | undefined;
    if (orientation && typeof orientation.lock === 'function') {
      void orientation.lock('landscape').catch(() => {});
    }
  } catch {
    // Browser blocks programmatic lock without fullscreen or on iOS Safari; CSS rotation handles it.
  }
}

/**
 * Forces mobile phones held vertically into true horizontal landscape mode:
 * - Toggles `html.force-landscape` so the entire UI + 3D WebGL canvas rotates 90° edge-to-edge.
 * - Silently attempts native `screen.orientation.lock('landscape')` when supported on first touch.
 */
export function LandscapeLockOverlay() {
  useEffect(() => {
    const rootEl = document.documentElement;

    const sync = () => {
      const active = shouldForceLandscape();
      const changed = rootEl.classList.contains('force-landscape') !== active;
      rootEl.classList.toggle('force-landscape', active);
      if (changed) {
        window.requestAnimationFrame(() => {
          window.dispatchEvent(new Event('resize'));
        });
      }
    };

    sync();
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);

    const handleFirstTouch = () => {
      if (shouldForceLandscape()) {
        tryLockHardwareLandscape();
      }
    };
    window.addEventListener('pointerdown', handleFirstTouch, { passive: true, once: true });

    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
      window.removeEventListener('pointerdown', handleFirstTouch);
      rootEl.classList.remove('force-landscape');
    };
  }, []);

  return null;
}
