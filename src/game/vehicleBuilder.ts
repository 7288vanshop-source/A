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
  brakeGlowLight: THREE.PointLight | null;
  paintMat: THREE.MeshPhysicalMaterial;
  shockwaveRing: THREE.Mesh;
  activeWing: THREE.Group | null;
  steeringWheel: THREE.Group;
  setNitroVisual: (stage: 0 | 1 | 2 | 3, time: number) => void;
  setBrakeVisual: (braking: boolean, heat?: number) => void;
  setHeadlights: (on: boolean) => void;
  setReverseVisual: (reversing: boolean) => void;
  setDriftSignal: (dir: number, time: number) => void;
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

  const exXs = [-0.36, 0.36];
  const flameY = 0.28;

  const nitroFlames: THREE.Mesh[] = [];
  const nitroCores: THREE.Mesh[] = [];
  for (const ex of exXs) {
    const fm = new THREE.MeshBasicMaterial({
      color: 0xff1e1e,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const cm = new THREE.MeshBasicMaterial({
      color: 0xffb4a2,
      transparent: true,
      opacity: 0.96,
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

  const swRingGeo = new THREE.TorusGeometry(0.95, 0.085, 10, 32);
  const swRingMat = new THREE.MeshBasicMaterial({
    color: 0xff1e1e,
    transparent: true,
    opacity: 0.84,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  geos.push(swRingGeo);
  mats.push(swRingMat);
  const shockwaveRing = new THREE.Mesh(swRingGeo, swRingMat);
  shockwaveRing.position.set(0, 0.45, halfL + 0.6);
  shockwaveRing.visible = false;
  bodyGroup.add(shockwaveRing);

  // Working white reverse lamps & amber drift indicator blinkers
  const revGeo = new THREE.BoxGeometry(0.18, 0.055, 0.05);
  const revMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0xffffff,
    emissiveIntensity: 0,
    roughness: 0.15,
  });
  const blinkGeo = new THREE.BoxGeometry(0.22, 0.045, 0.06);
  const blinkLeftMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    emissive: 0xf59e0b,
    emissiveIntensity: 0,
    roughness: 0.2,
  });
  const blinkRightMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    emissive: 0xf59e0b,
    emissiveIntensity: 0,
    roughness: 0.2,
  });
  geos.push(revGeo, blinkGeo);
  mats.push(revMat, blinkLeftMat, blinkRightMat);
  for (const sx of [-1, 1]) {
    const rev = new THREE.Mesh(revGeo, revMat);
    rev.position.set(sx * (W * 0.24), 0.44, halfL + 0.02);
    bodyGroup.add(rev);

    const blk = new THREE.Mesh(blinkGeo, sx < 0 ? blinkLeftMat : blinkRightMat);
    blk.position.set(sx * (W * 0.36), 0.46, halfL + 0.02);
    bodyGroup.add(blk);
  }

  // Twin toggleable front headlight beam cones projecting ahead onto the road (-Z forward)
  const headHex = v.headlightColor ?? (v.isGodCar ? '#ff1e1e' : '#e6f4ff');
  const beamGeo = new THREE.ConeGeometry(1.7, 14.5, 12, 1, true);
  beamGeo.rotateX(-Math.PI / 2);
  beamGeo.translate(0, 0, -7.25);
  const beamMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(headHex),
    transparent: true,
    opacity: 0.2,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  geos.push(beamGeo);
  mats.push(beamMat);
  const headlightBeams: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(side * (W * 0.32), 0.44, -halfL + 0.2);
    beam.rotation.x = 0.07;
    beam.visible = false;
    bodyGroup.add(beam);
    headlightBeams.push(beam);
  }

  let nitroLight: THREE.PointLight | null = null;
  let brakeGlowLight: THREE.PointLight | null = null;
  let headlightPoint: THREE.PointLight | null = null;
  if (includeLight) {
    nitroLight = new THREE.PointLight(0xff1e1e, 0, 16, 2);
    nitroLight.position.set(0, 0.45, halfL + 0.9);
    bodyGroup.add(nitroLight);

    brakeGlowLight = new THREE.PointLight(0xff141e, 0, 12, 1.8);
    brakeGlowLight.position.set(0, 0.55, halfL + 0.65);
    bodyGroup.add(brakeGlowLight);

    headlightPoint = new THREE.PointLight(new THREE.Color(headHex), 0, 22, 1.5);
    headlightPoint.position.set(0, 0.65, -halfL - 3.6);
    bodyGroup.add(headlightPoint);
  }

  // Wheels matched to reference wheel style — mounted inside stuntGroup so tires flip with the car!
  const wheelZFront = -L * 0.3;
  const wheelZRear = L * 0.295;
  const wheelX = W * 0.47;
  const pivotY = 0.62;

  const frontLeftSteer = new THREE.Group();
  frontLeftSteer.position.set(-wheelX, wr - pivotY, wheelZFront);
  const fl = buildDetailedWheel(car, wr, 0.28, geos, mats);
  frontLeftSteer.add(fl);
  stuntGroup.add(frontLeftSteer);

  const frontRightSteer = new THREE.Group();
  frontRightSteer.position.set(wheelX, wr - pivotY, wheelZFront);
  const fr = buildDetailedWheel(car, wr, 0.28, geos, mats);
  frontRightSteer.add(fr);
  stuntGroup.add(frontRightSteer);

  const rl = buildDetailedWheel(car, wr * 1.04, 0.33, geos, mats);
  rl.position.set(-wheelX, wr * 1.04 - pivotY, wheelZRear);
  stuntGroup.add(rl);

  const rr = buildDetailedWheel(car, wr * 1.04, 0.33, geos, mats);
  rr.position.set(wheelX, wr * 1.04 - pivotY, wheelZRear);
  stuntGroup.add(rr);

  const rotorMats: THREE.MeshStandardMaterial[] = [];
  for (const w of [fl, fr, rl, rr]) {
    w.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.userData.isBrakeRotor) {
        rotorMats.push(obj.material as THREE.MeshStandardMaterial);
      }
    });
  }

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
    1: 0xef4444,
    2: 0xdc2626,
    3: 0xff1e1e,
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
    brakeGlowLight,
    paintMat: detailed.paintMat,
    shockwaveRing,
    activeWing: detailed.activeWing,
    steeringWheel: detailed.steeringWheel,
    setNitroVisual(stage: 0 | 1 | 2 | 3, time: number) {
      const visible = stage > 0;
      const isShockwave = stage === 3;
      const flicker = 0.88 + Math.sin(time * 58) * 0.18;
      const len = stage === 3 ? 2.1 : stage === 2 ? 1.55 : 1.15;
      const rad = stage === 3 ? 1.45 : stage === 2 ? 1.2 : 0.98;
      const col = stage === 0 ? 0xff1e1e : flameColors[stage];
      for (let i = 0; i < nitroFlames.length; i++) {
        nitroFlames[i].visible = visible;
        nitroCores[i].visible = visible;
        if (visible) {
          (nitroFlames[i].material as THREE.MeshBasicMaterial).color.setHex(col);
          nitroFlames[i].scale.set(rad, rad, len * flicker);
          nitroCores[i].scale.set(rad * 0.86, rad * 0.86, len * 0.84 * flicker);
        }
      }
      shockwaveRing.visible = isShockwave;
      if (isShockwave) {
        const pulse = (time * 5.6) % 1;
        const sc = 0.85 + pulse * 2.55;
        shockwaveRing.scale.set(sc, sc, 1);
        const rm = shockwaveRing.material as THREE.MeshBasicMaterial;
        rm.opacity = (1 - pulse) * 0.78;
        rm.color.setHex(pulse < 0.5 ? 0xff1e1e : 0x991b1b);
      }
      if (nitroLight) {
        nitroLight.color.setHex(col);
        nitroLight.intensity = visible ? stage * 2.6 * flicker : 0;
      }
    },
    setBrakeVisual(braking: boolean, heat = 0) {
      detailed.brakeMat.emissiveIntensity = braking ? 6.2 : 0.42;
      if (brakeGlowLight) {
        brakeGlowLight.intensity = braking ? 5.6 : 0;
      }
      if (detailed.activeWing) {
        const targetPitch = braking ? -0.34 : 0;
        detailed.activeWing.rotation.x += (targetPitch - detailed.activeWing.rotation.x) * 0.2;
      }
      const clampedHeat = Math.max(0, Math.min(1, heat));
      for (let i = 0; i < rotorMats.length; i++) {
        rotorMats[i].emissiveIntensity = clampedHeat * 3.4;
      }
    },
    setHeadlights(on: boolean) {
      detailed.headMat.emissiveIntensity = on ? 6.0 : v.isGodCar ? 2.4 : 0.9;
      for (let i = 0; i < headlightBeams.length; i++) {
        headlightBeams[i].visible = on;
      }
      if (headlightPoint) {
        headlightPoint.intensity = on ? 4.8 : 0;
      }
    },
    setReverseVisual(reversing: boolean) {
      revMat.emissiveIntensity = reversing ? 4.8 : 0;
    },
    setDriftSignal(dir: number, time: number) {
      const pulse = Math.sin(time * 16) > 0 ? 4.2 : 0.2;
      blinkLeftMat.emissiveIntensity = dir < 0 ? pulse : 0;
      blinkRightMat.emissiveIntensity = dir > 0 ? pulse : 0;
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
    price: 0,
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
