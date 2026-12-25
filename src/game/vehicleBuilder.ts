import * as THREE from 'three';
import { buildDetailedCarBody, buildDetailedWheel } from './carGeometryBuilder';
import { CarEntry } from './carTypes';

export interface CarRig {
  root: THREE.Group;
  stuntGroup: THREE.Group;
  bodyGroup: THREE.Group;
  frontLeftSteer: THREE.Group;
  frontRightSteer: THREE.Group;
  wheels: THREE.Group[];
  nitroFlames: THREE.Mesh[];
  nitroCores: THREE.Mesh[];
  contactShadow: THREE.Mesh;
  nitroLight: THREE.PointLight | null;
  paintMat: THREE.MeshPhysicalMaterial;
  setNitroVisual: (stage: 0 | 1 | 2 | 3, time: number) => void;
  setBrakeVisual: (braking: boolean) => void;
  dispose: () => void;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 128, 12, 64, 128, 62);
  g.addColorStop(0, 'rgba(0,0,0,0.82)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.42)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildCarRig(car: CarEntry, includeLight = false): CarRig {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const root = new THREE.Group();
  const stuntGroup = new THREE.Group();
  stuntGroup.position.y = 0.62;
  root.add(stuntGroup);

  const detailed = buildDetailedCarBody(car);
  const bodyGroup = detailed.bodyGroup;
  bodyGroup.position.y = -0.62;
  stuntGroup.add(bodyGroup);

  const v = car.visual;
  const L = v.length;
  const W = v.width;
  const halfL = L * 0.5;
  const wr = v.bodyStyle === 'proto' ? 0.34 : 0.35;

  // Nitro flames aligned to each car's exhaust style
  const flameOuterGeo = new THREE.ConeGeometry(0.16, 1.85, 10, 1, true);
  flameOuterGeo.rotateX(Math.PI / 2);
  flameOuterGeo.translate(0, 0, 0.92);
  const flameCoreGeo = new THREE.ConeGeometry(0.08, 1.15, 8, 1, true);
  flameCoreGeo.rotateX(Math.PI / 2);
  flameCoreGeo.translate(0, 0, 0.57);
  geos.push(flameOuterGeo, flameCoreGeo);

  const exXs =
    v.exhaustStyle === 'quad'
      ? [-0.36, -0.14, 0.14, 0.36]
      : v.exhaustStyle === 'center'
        ? [-0.14, 0.14]
        : [-0.28, 0.28];
  const flameY = car.id === 'vortex-n9' ? 0.46 : 0.28;

  const nitroFlames: THREE.Mesh[] = [];
  const nitroCores: THREE.Mesh[] = [];
  for (const ex of exXs) {
    const fm = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.86,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const cm = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    mats.push(fm, cm);
    const f = new THREE.Mesh(flameOuterGeo, fm);
    f.position.set(ex, flameY, halfL + 0.1);
    f.visible = false;
    bodyGroup.add(f);
    nitroFlames.push(f);

    const c = new THREE.Mesh(flameCoreGeo, cm);
    c.position.set(ex, flameY, halfL + 0.1);
    c.visible = false;
    bodyGroup.add(c);
    nitroCores.push(c);
  }

  let nitroLight: THREE.PointLight | null = null;
  if (includeLight) {
    nitroLight = new THREE.PointLight(0x38bdf8, 0, 14, 2);
    nitroLight.position.set(0, 0.45, halfL + 0.8);
    bodyGroup.add(nitroLight);
  }

  // Wheels matched to reference wheel style
  const wheelZFront = -L * 0.3;
  const wheelZRear = L * 0.295;
  const wheelX = W * 0.47;

  const frontLeftSteer = new THREE.Group();
  frontLeftSteer.position.set(-wheelX, wr, wheelZFront);
  const fl = buildDetailedWheel(car, wr, 0.28, geos, mats);
  frontLeftSteer.add(fl);
  root.add(frontLeftSteer);

  const frontRightSteer = new THREE.Group();
  frontRightSteer.position.set(wheelX, wr, wheelZFront);
  const fr = buildDetailedWheel(car, wr, 0.28, geos, mats);
  frontRightSteer.add(fr);
  root.add(frontRightSteer);

  const rl = buildDetailedWheel(car, wr * 1.04, 0.33, geos, mats);
  rl.position.set(-wheelX, wr * 1.04, wheelZRear);
  root.add(rl);

  const rr = buildDetailedWheel(car, wr * 1.04, 0.33, geos, mats);
  rr.position.set(wheelX, wr * 1.04, wheelZRear);
  root.add(rr);

  // Contact shadow
  const shTex = createContactShadowTexture();
  texs.push(shTex);
  const shGeo = new THREE.PlaneGeometry(W * 1.4, L * 1.25);
  shGeo.rotateX(-Math.PI / 2);
  const shMat = new THREE.MeshBasicMaterial({
    map: shTex,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  geos.push(shGeo);
  mats.push(shMat);
  const contactShadow = new THREE.Mesh(shGeo, shMat);
  contactShadow.position.y = 0.04;
  root.add(contactShadow);

  const flameColors: Record<1 | 2 | 3, number> = {
    1: 0x38bdf8,
    2: 0xf59e0b,
    3: 0xc084fc,
  };

  return {
    root,
    stuntGroup,
    bodyGroup,
    frontLeftSteer,
    frontRightSteer,
    wheels: [fl, fr, rl, rr],
    nitroFlames,
    nitroCores,
    contactShadow,
    nitroLight,
    paintMat: detailed.paintMat,
    setNitroVisual(stage: 0 | 1 | 2 | 3, time: number) {
      const visible = stage > 0;
      const flicker = 0.88 + Math.sin(time * 52) * 0.16;
      const len = stage === 3 ? 1.85 : stage === 2 ? 1.4 : 1.0;
      const rad = stage === 3 ? 1.35 : stage === 2 ? 1.15 : 0.95;
      const col = stage === 0 ? 0x38bdf8 : flameColors[stage];
      for (let i = 0; i < nitroFlames.length; i++) {
        nitroFlames[i].visible = visible;
        nitroCores[i].visible = visible;
        if (visible) {
          (nitroFlames[i].material as THREE.MeshBasicMaterial).color.setHex(col);
          nitroFlames[i].scale.set(rad, rad, len * flicker);
          nitroCores[i].scale.set(rad * 0.9, rad * 0.9, len * 0.86 * flicker);
        }
      }
      if (nitroLight) {
        nitroLight.color.setHex(col);
        nitroLight.intensity = visible ? stage * 2.2 * flicker : 0;
      }
    },
    setBrakeVisual(braking: boolean) {
      detailed.brakeMat.emissiveIntensity = braking ? 4.8 : 2.2;
    },
    dispose() {
      detailed.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}

export function buildSupercar(colorHex: string, includeLight = false): CarRig {
  const fallbackCar: CarEntry = {
    id: 'fallback',
    manufacturer: 'Apex',
    name: 'GT',
    year: 2026,
    category: 'Supercar',
    classCode: 'B',
    rank: 1500,
    imageUrl: '',
    description: '',
    ratings: { topSpeed: 80, acceleration: 80, handling: 80, nitro: 80 },
    specs: {
      topSpeedKmh: 340,
      zeroToHundredSec: 2.8,
      powerKw: 500,
      torqueNm: 680,
      weightKg: 1350,
      engine: 'V8',
      layout: 'AWD',
      transmission: 'DCT',
    },
    visual: {
      bodyStyle: 'wedge',
      primaryColor: colorHex,
      secondaryColor: '#11151d',
      accentColor: colorHex,
      caliperColor: colorHex,
      length: 4.6,
      width: 2.04,
      height: 1.18,
      wingScale: 1.0,
      hasRoofScoop: false,
      hasCanards: false,
      lightStyle: 'bar',
      exhaustStyle: 'dual',
    },
  };
  return buildCarRig(fallbackCar, includeLight);
}
