import * as THREE from 'three';

export interface CarTexturePack {
  carbonMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  neonGlowMap: THREE.CanvasTexture;
  headlightBeamMap: THREE.CanvasTexture;
  showroomEnvMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
  wrap: THREE.Wrapping = THREE.RepeatWrapping
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates the exact car-only procedural texture pack:
 * - Twill carbon fiber weave
 * - Soft radial contact shadow
 * - Neon underglow radial gradient
 * - Headlight beam cone
 * - Studio softbox reflection equirectangular environment map
 */
export function createCarTextures(renderer?: THREE.WebGLRenderer): CarTexturePack {
  const maxAniso = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
  const all: THREE.Texture[] = [];
  const reg = <T extends THREE.Texture>(t: T): T => {
    all.push(t);
    return t;
  };

  // High-contrast 2x2 Diagonal Twill Carbon Fiber Weave
  const [cfc, cfctx] = makeCanvas(128, 128);
  cfctx.fillStyle = '#0d1016';
  cfctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      const diag = ((x / 8) + (y / 8)) % 4;
      const isWarp = diag < 2;
      const grad = isWarp
        ? cfctx.createLinearGradient(x, y, x + 8, y)
        : cfctx.createLinearGradient(x, y, x, y + 8);
      if (isWarp) {
        grad.addColorStop(0, '#181c26');
        grad.addColorStop(0.5, '#3b4559');
        grad.addColorStop(1, '#141821');
      } else {
        grad.addColorStop(0, '#0f1218');
        grad.addColorStop(0.5, '#252c38');
        grad.addColorStop(1, '#0b0e14');
      }
      cfctx.fillStyle = grad;
      cfctx.fillRect(x, y, 7, 7);
    }
  }
  const carbonMap = reg(configureTexture(cfc, maxAniso, true, 5, 5));

  // Soft Contact Shadow
  const [sc, sctx] = makeCanvas(256, 256);
  const sg = sctx.createRadialGradient(128, 128, 22, 128, 128, 122);
  sg.addColorStop(0, 'rgba(0,0,0,0.94)');
  sg.addColorStop(0.55, 'rgba(0,0,0,0.62)');
  sg.addColorStop(0.84, 'rgba(0,0,0,0.2)');
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 256, 256);
  const contactShadowMap = reg(configureTexture(sc, maxAniso, true, 1, 1, THREE.ClampToEdgeWrapping));

  // Neon Underglow
  const [nc, nctx] = makeCanvas(256, 256);
  const ng = nctx.createRadialGradient(128, 128, 22, 128, 128, 126);
  ng.addColorStop(0, 'rgba(255,255,255,0.96)');
  ng.addColorStop(0.5, 'rgba(255,255,255,0.58)');
  ng.addColorStop(0.8, 'rgba(255,255,255,0.18)');
  ng.addColorStop(1, 'rgba(255,255,255,0)');
  nctx.fillStyle = ng;
  nctx.fillRect(0, 0, 256, 256);
  const neonGlowMap = reg(configureTexture(nc, 2, true, 1, 1, THREE.ClampToEdgeWrapping));

  // Headlight Beam Cone
  const [hbc, hbctx] = makeCanvas(128, 256);
  const hbg = hbctx.createLinearGradient(0, 0, 0, 256);
  hbg.addColorStop(0, 'rgba(255, 250, 232, 0.72)');
  hbg.addColorStop(0.45, 'rgba(220, 238, 255, 0.28)');
  hbg.addColorStop(1, 'rgba(200, 225, 255, 0)');
  hbctx.fillStyle = hbg;
  hbctx.beginPath();
  hbctx.moveTo(46, 0);
  hbctx.lineTo(82, 0);
  hbctx.lineTo(128, 256);
  hbctx.lineTo(0, 256);
  hbctx.closePath();
  hbctx.fill();
  const headlightBeamMap = reg(configureTexture(hbc, 2, true, 1, 1, THREE.ClampToEdgeWrapping));

  // Upgraded Studio Softbox Reflection Environment Map (crisp multi-band clearcoat highlights)
  const [ec, ectx] = makeCanvas(1024, 512);
  const eg = ectx.createLinearGradient(0, 0, 0, 512);
  eg.addColorStop(0.0, '#0f172a');
  eg.addColorStop(0.28, '#253b63');
  eg.addColorStop(0.48, '#7ea0c8');
  eg.addColorStop(0.51, '#111827');
  eg.addColorStop(1.0, '#06080d');
  ectx.fillStyle = eg;
  ectx.fillRect(0, 0, 1024, 512);
  ectx.fillStyle = '#ffffff';
  ectx.fillRect(60, 42, 390, 28);
  ectx.fillRect(560, 52, 390, 24);
  ectx.fillStyle = '#fff1d6';
  ectx.fillRect(110, 146, 330, 32);
  ectx.fillStyle = '#bae6fd';
  ectx.fillRect(590, 146, 340, 28);
  ectx.fillStyle = '#ffffff';
  ectx.fillRect(0, 226, 1024, 16);
  ectx.fillStyle = 'rgba(255,255,255,0.42)';
  ectx.fillRect(0, 254, 1024, 5);
  const showroomEnvMap = reg(new THREE.CanvasTexture(ec));
  showroomEnvMap.colorSpace = THREE.SRGBColorSpace;
  showroomEnvMap.mapping = THREE.EquirectangularReflectionMapping;
  showroomEnvMap.needsUpdate = true;

  return {
    carbonMap,
    contactShadowMap,
    neonGlowMap,
    headlightBeamMap,
    showroomEnvMap,
    dispose: () => all.forEach((t) => t.dispose()),
  };
}

/**
 * Lightweight standalone twill carbon texture builder for callers without a renderer reference.
 */
export function createCarbonWeaveTexture(): THREE.CanvasTexture {
  const [cfc, cfctx] = makeCanvas(128, 128);
  cfctx.fillStyle = '#0d1016';
  cfctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      const diag = ((x / 8) + (y / 8)) % 4;
      const isWarp = diag < 2;
      const grad = isWarp
        ? cfctx.createLinearGradient(x, y, x + 8, y)
        : cfctx.createLinearGradient(x, y, x, y + 8);
      if (isWarp) {
        grad.addColorStop(0, '#181c26');
        grad.addColorStop(0.5, '#3e495e');
        grad.addColorStop(1, '#141821');
      } else {
        grad.addColorStop(0, '#0f1218');
        grad.addColorStop(0.5, '#272f3d');
        grad.addColorStop(1, '#0b0e14');
      }
      cfctx.fillStyle = grad;
      cfctx.fillRect(x, y, 7, 7);
    }
  }
  return configureTexture(cfc, 4, true, 5, 5);
}

/**
 * Linear grayscale bump texture matching the 2x2 diagonal carbon twill weave.
 */
export function createCarbonBumpTexture(): THREE.CanvasTexture {
  const [bc, bctx] = makeCanvas(128, 128);
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      const diag = ((x / 8) + (y / 8)) % 4;
      bctx.fillStyle = diag < 2 ? '#e0e0e0' : '#787878';
      bctx.fillRect(x, y, 7, 7);
    }
  }
  return configureTexture(bc, 4, false, 5, 5);
}
