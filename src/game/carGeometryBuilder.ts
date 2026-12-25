import * as THREE from 'three';
import { CarEntry } from './carTypes';

export interface DetailedCarBody {
  bodyGroup: THREE.Group;
  paintMat: THREE.MeshPhysicalMaterial;
  headMat: THREE.MeshStandardMaterial;
  brakeMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

interface BodyStation {
  z: number; // fraction of halfL (-1 front .. +1 rear)
  wBot: number; // half-width fraction of halfW at bottom skirt
  wMid: number; // half-width fraction of halfW at beltline/fender arch
  wTop: number; // half-width fraction of halfW at shoulder/hood edge
  yBot: number; // ground clearance y
  yMid: number; // fender/wheel-arch height y
  yTop: number; // hood/beltline/deck height y
  crown: number; // gentle center dome added at top
  pinch?: number; // slight waist tuck between fenders
}

interface WheelStyle {
  spokes: number;
  rimColor: number;
  spokeColor: number;
  lipColor: number;
  centerLockColor?: number;
  deepDish?: boolean;
}

function getWheelStyle(car: CarEntry): WheelStyle {
  switch (car.id) {
    case 'huracan-lb-grey':
      return { spokes: 10, rimColor: 0x1e1b18, spokeColor: 0xc26d35, lipColor: 0x9a4f24, deepDish: true };
    case 'tempesta-v12':
      return { spokes: 12, rimColor: 0x1f1410, spokeColor: 0xd97745, lipColor: 0xfb923c };
    case 'hemi-cuda-red':
      return { spokes: 5, rimColor: 0x334155, spokeColor: 0xe2e8f0, lipColor: 0xf8fafc, deepDish: true };
    case 'mclaren-f1-teal':
      return { spokes: 5, rimColor: 0x64748b, spokeColor: 0xe5e7eb, lipColor: 0xf1f5f9 };
    case 'bmw-m4-f82':
      return { spokes: 10, rimColor: 0x111827, spokeColor: 0x1f2937, lipColor: 0x64748b };
    case 'aether-xr':
      return { spokes: 10, rimColor: 0x0f172a, spokeColor: 0x1e293b, lipColor: 0x475569, centerLockColor: 0xef4444 };
    case 'obsidian-k9':
      return { spokes: 8, rimColor: 0x111827, spokeColor: 0x94a3b8, lipColor: 0xef4444 };
    case 'zephyr-pulse-x':
      return { spokes: 8, rimColor: 0x09090b, spokeColor: 0x27272a, lipColor: 0xe11d48, centerLockColor: 0xef4444 };
    case 'nova-lmp-omega':
      return { spokes: 6, rimColor: 0x0f172a, spokeColor: 0x1e293b, lipColor: 0xef4444, centerLockColor: 0xef4444 };
    case 'meridian-gvr':
      return { spokes: 8, rimColor: 0x0f172a, spokeColor: 0x1e293b, lipColor: 0x65a30d };
    case 'solaris-f9':
      return { spokes: 10, rimColor: 0x0c0a09, spokeColor: 0x1c1917, lipColor: 0x57534e };
    case 'stratos-e3':
      return { spokes: 10, rimColor: 0x18181b, spokeColor: 0xd1d5db, lipColor: 0xe5e7eb, centerLockColor: 0x18181b };
    case 'azure-chiron':
      return { spokes: 10, rimColor: 0x0f172a, spokeColor: 0x94a3b8, lipColor: 0x3b82f6 };
    default:
      return { spokes: 6, rimColor: 0x1f2937, spokeColor: 0xdbeafe, lipColor: 0x94a3b8 };
  }
}

function getBodyStations(car: CarEntry): BodyStation[] {
  const H = car.visual.height;
  const s = car.visual.bodyStyle;

  if (car.id === 'hemi-cuda-red') {
    // Classic flat-nose American muscle coupe
    return [
      { z: -1.0, wBot: 0.9, wMid: 0.94, wTop: 0.9, yBot: 0.25, yMid: 0.56, yTop: 0.72, crown: 0.03 },
      { z: -0.78, wBot: 0.96, wMid: 1.0, wTop: 0.94, yBot: 0.24, yMid: 0.62, yTop: 0.78, crown: 0.04 },
      { z: -0.38, wBot: 0.95, wMid: 0.97, wTop: 0.92, yBot: 0.23, yMid: 0.66, yTop: 0.84, crown: 0.04 },
      { z: 0.05, wBot: 0.95, wMid: 0.98, wTop: 0.92, yBot: 0.23, yMid: 0.68, yTop: 0.86, crown: 0.03 },
      { z: 0.56, wBot: 0.97, wMid: 1.01, wTop: 0.93, yBot: 0.24, yMid: 0.68, yTop: 0.85, crown: 0.03 },
      { z: 0.96, wBot: 0.91, wMid: 0.95, wTop: 0.88, yBot: 0.26, yMid: 0.62, yTop: 0.79, crown: 0.02 },
      { z: 1.0, wBot: 0.88, wMid: 0.92, wTop: 0.85, yBot: 0.28, yMid: 0.6, yTop: 0.76, crown: 0.01 },
    ];
  }

  if (car.id === 'tempesta-v12') {
    // Long stately Rolls-Royce luxury fastback
    return [
      { z: -1.0, wBot: 0.88, wMid: 0.92, wTop: 0.86, yBot: 0.22, yMid: 0.56, yTop: 0.76, crown: 0.04 },
      { z: -0.76, wBot: 0.96, wMid: 1.0, wTop: 0.92, yBot: 0.2, yMid: 0.62, yTop: 0.82, crown: 0.05 },
      { z: -0.24, wBot: 0.95, wMid: 0.98, wTop: 0.91, yBot: 0.2, yMid: 0.64, yTop: 0.86, crown: 0.05 },
      { z: 0.28, wBot: 0.96, wMid: 0.99, wTop: 0.92, yBot: 0.2, yMid: 0.66, yTop: 0.88, crown: 0.05 },
      { z: 0.76, wBot: 0.95, wMid: 0.99, wTop: 0.89, yBot: 0.22, yMid: 0.64, yTop: 0.82, crown: 0.04 },
      { z: 1.0, wBot: 0.86, wMid: 0.9, wTop: 0.82, yBot: 0.26, yMid: 0.58, yTop: 0.72, crown: 0.02 },
    ];
  }

  if (s === 'wedge' || s === 'hyper' || s === 'proto') {
    // Sculpted low-slung mid-engine wedge / teardrop hypercar with pinched waist & wide rear hips
    return [
      { z: -1.0, wBot: 0.74, wMid: 0.82, wTop: 0.68, yBot: 0.16, yMid: 0.36, yTop: 0.44, crown: 0.02 },
      { z: -0.82, wBot: 0.88, wMid: 0.96, wTop: 0.82, yBot: 0.16, yMid: 0.48, yTop: 0.58, crown: 0.03 },
      { z: -0.58, wBot: 0.93, wMid: 1.02, wTop: 0.88, yBot: 0.16, yMid: 0.54, yTop: 0.66, crown: 0.03 },
      { z: -0.22, wBot: 0.86, wMid: 0.92, wTop: 0.84, yBot: 0.16, yMid: 0.52, yTop: 0.68, crown: 0.02 },
      { z: 0.18, wBot: 0.9, wMid: 0.96, wTop: 0.87, yBot: 0.17, yMid: 0.56, yTop: 0.74, crown: 0.03 },
      { z: 0.58, wBot: 0.98, wMid: 1.05, wTop: 0.93, yBot: 0.18, yMid: 0.6, yTop: 0.78, crown: 0.04 },
      { z: 0.88, wBot: 0.94, wMid: 0.99, wTop: 0.86, yBot: 0.21, yMid: 0.56, yTop: Math.min(0.76, H * 0.68), crown: 0.02 },
      { z: 1.0, wBot: 0.86, wMid: 0.9, wTop: 0.78, yBot: 0.25, yMid: 0.52, yTop: Math.min(0.7, H * 0.62), crown: 0.01 },
    ];
  }

  // GT3 / Street sport coupe sculpted stations
  return [
    { z: -1.0, wBot: 0.8, wMid: 0.86, wTop: 0.74, yBot: 0.19, yMid: 0.42, yTop: 0.52, crown: 0.03 },
    { z: -0.8, wBot: 0.91, wMid: 0.98, wTop: 0.86, yBot: 0.18, yMid: 0.54, yTop: 0.66, crown: 0.04 },
    { z: -0.5, wBot: 0.95, wMid: 1.02, wTop: 0.9, yBot: 0.18, yMid: 0.58, yTop: 0.72, crown: 0.04 },
    { z: -0.1, wBot: 0.89, wMid: 0.95, wTop: 0.88, yBot: 0.18, yMid: 0.58, yTop: 0.75, crown: 0.03 },
    { z: 0.32, wBot: 0.94, wMid: 1.0, wTop: 0.91, yBot: 0.19, yMid: 0.62, yTop: 0.79, crown: 0.03 },
    { z: 0.66, wBot: 0.98, wMid: 1.04, wTop: 0.92, yBot: 0.2, yMid: 0.64, yTop: 0.81, crown: 0.03 },
    { z: 0.92, wBot: 0.92, wMid: 0.96, wTop: 0.86, yBot: 0.23, yMid: 0.58, yTop: 0.76, crown: 0.02 },
    { z: 1.0, wBot: 0.86, wMid: 0.9, wTop: 0.8, yBot: 0.26, yMid: 0.54, yTop: 0.72, crown: 0.01 },
  ];
}

function buildLoftedMesh(
  stations: BodyStation[],
  halfL: number,
  halfW: number
): THREE.BufferGeometry {
  // 12-point symmetric smooth cross-section around perimeter (CCW viewed from +Z)
  const ringPts = 12;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < stations.length; i++) {
    const st = stations[i];
    const z = st.z * halfL;
    const vCoord = (st.z + 1) * 0.5;
    const wb = st.wBot * halfW;
    const wm = st.wMid * halfW;
    const wt = st.wTop * halfW;
    const ym = st.yMid;
    const yt = st.yTop;
    const yb = st.yBot;

    // Real wheel-well tuck around front (-0.60) and rear (+0.59) axles so tires sit inside sculpted arches
    const dFront = Math.abs(st.z - -0.6);
    const dRear = Math.abs(st.z - 0.59);
    const archFactor = Math.max(
      0,
      1 - Math.min(dFront, dRear) / 0.24
    );
    const lowerTuck = 1 - archFactor * 0.26;
    const archLift = archFactor * 0.08;

    const ring: Array<[number, number, number]> = [
      [0, yb, 0.5], // 0 bottom center
      [wb * 0.7 * lowerTuck, yb + 0.02 + archLift * 0.6, 0.62], // 1 lower right
      [wm * lowerTuck, yb + (ym - yb) * 0.54 + archLift, 0.74], // 2 mid-lower right
      [wm * (1.01 + archFactor * 0.04), ym + archLift * 0.5, 0.84], // 3 fender arch lip right
      [wt * 1.02, ym + (yt - ym) * 0.65, 0.93], // 4 upper shoulder right
      [wt * 0.68, yt + st.crown * 0.6, 0.97], // 5 hood/deck right
      [0, yt + st.crown, 1.0], // 6 top center
      [-wt * 0.68, yt + st.crown * 0.6, 0.97], // 7 hood/deck left
      [-wt * 1.02, ym + (yt - ym) * 0.65, 0.93], // 8 upper shoulder left
      [-wm * (1.01 + archFactor * 0.04), ym + archLift * 0.5, 0.84], // 9 fender arch lip left
      [-wm * lowerTuck, yb + (ym - yb) * 0.54 + archLift, 0.74], // 10 mid-lower left
      [-wb * 0.7 * lowerTuck, yb + 0.02 + archLift * 0.6, 0.62], // 11 lower left
    ];

    for (let j = 0; j < ringPts; j++) {
      positions.push(ring[j][0], ring[j][1], z);
      uvs.push(vCoord, ring[j][2]);
    }
  }

  for (let i = 0; i < stations.length - 1; i++) {
    for (let j = 0; j < ringPts; j++) {
      const nextJ = (j + 1) % ringPts;
      const a = i * ringPts + j;
      const b = i * ringPts + nextJ;
      const c = (i + 1) * ringPts + j;
      const d = (i + 1) * ringPts + nextJ;
      // Verified outward winding: (b-a) x (c-a) = +X on right side, +Y on top
      indices.push(a, b, c, b, d, c);
    }
  }

  // Front cap (i = 0, facing -Z)
  const frontCenterIdx = positions.length / 3;
  const s0 = stations[0];
  positions.push(0, (s0.yBot + s0.yTop) * 0.5, s0.z * halfL - 0.02);
  uvs.push(0, 0.5);
  for (let j = 0; j < ringPts; j++) {
    const nextJ = (j + 1) % ringPts;
    indices.push(nextJ, j, frontCenterIdx);
  }

  // Rear cap (i = last, facing +Z)
  const rearCenterIdx = positions.length / 3;
  const sL = stations[stations.length - 1];
  const baseRear = (stations.length - 1) * ringPts;
  positions.push(0, (sL.yBot + sL.yTop) * 0.5, sL.z * halfL + 0.02);
  uvs.push(1, 0.5);
  for (let j = 0; j < ringPts; j++) {
    const nextJ = (j + 1) % ringPts;
    indices.push(baseRear + j, baseRear + nextJ, rearCenterIdx);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildCanopyMesh(
  car: CarEntry,
  halfL: number,
  halfW: number
): THREE.BufferGeometry {
  const H = car.visual.height;
  const s = car.visual.bodyStyle;
  const isMuscle = car.id === 'hemi-cuda-red';
  const isLuxury = car.id === 'tempesta-v12';

  const zFront = s === 'proto' || s === 'hyper' ? -0.5 : isMuscle ? -0.28 : isLuxury ? -0.34 : -0.4;
  const zPeak = s === 'proto' ? -0.05 : isLuxury ? 0.14 : isMuscle ? 0.1 : 0.02;
  const zRear = s === 'proto' || s === 'hyper' ? 0.52 : isLuxury ? 0.68 : isMuscle ? 0.48 : 0.54;
  const yBase = isMuscle ? 0.8 : isLuxury ? 0.82 : 0.68;

  const st: BodyStation[] = [
    { z: zFront, wBot: 0.78, wMid: 0.74, wTop: 0.6, yBot: yBase - 0.04, yMid: yBase + 0.02, yTop: yBase + 0.05, crown: 0.02 },
    { z: (zFront + zPeak) * 0.5, wBot: 0.78, wMid: 0.72, wTop: 0.58, yBot: yBase - 0.02, yMid: (yBase + H) * 0.5, yTop: H * 0.94, crown: 0.03 },
    { z: zPeak, wBot: 0.76, wMid: 0.7, wTop: 0.56, yBot: yBase - 0.01, yMid: (yBase + H) * 0.53, yTop: H * 1.0, crown: 0.04 },
    { z: (zPeak + zRear) * 0.5, wBot: 0.74, wMid: 0.66, wTop: 0.52, yBot: yBase, yMid: (yBase + H) * 0.5, yTop: H * 0.94, crown: 0.03 },
    { z: zRear, wBot: 0.66, wMid: 0.58, wTop: 0.44, yBot: yBase, yMid: yBase + 0.06, yTop: yBase + 0.1, crown: 0.01 },
  ];
  return buildLoftedMesh(st, halfL, halfW);
}

function createCarbonTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f131a';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      const alt = ((x + y) / 8) % 2 === 0;
      ctx.fillStyle = alt ? '#1c2330' : '#0a0e14';
      ctx.fillRect(x, y, 4, 4);
      ctx.fillStyle = alt ? '#0a0e14' : '#252d3c';
      ctx.fillRect(x + 4, y + 4, 4, 4);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 4);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createR8GradientTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#1d4ed8');
  grad.addColorStop(0.45, '#2563eb');
  grad.addColorStop(0.68, '#0ea5e9');
  grad.addColorStop(0.84, '#14b8a6');
  grad.addColorStop(1.0, '#2dd4bf');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createRoundelTexture(num: string, bg: string, fg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.beginPath();
  ctx.arc(64, 64, 54, 0, Math.PI * 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = fg;
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.font = 'bold 58px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(num, 64, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildDetailedWheel(
  car: CarEntry,
  radius: number,
  width: number,
  geos: THREE.BufferGeometry[],
  mats: THREE.Material[]
): THREE.Group {
  const ws = getWheelStyle(car);
  const g = new THREE.Group();

  // Tire
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 24);
  tireGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x12151b, roughness: 0.88, metalness: 0.06 });
  geos.push(tireGeo);
  mats.push(tireMat);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  g.add(tire);

  // Recessed barrel rim
  const rimGeo = new THREE.CylinderGeometry(radius * 0.72, radius * 0.72, width * 0.94, 20);
  rimGeo.rotateZ(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({ color: ws.rimColor, roughness: 0.25, metalness: 0.9 });
  geos.push(rimGeo);
  mats.push(rimMat);
  g.add(new THREE.Mesh(rimGeo, rimMat));

  // Outer lip ring (deep dish chrome/copper/accent)
  const lipGeo = new THREE.TorusGeometry(radius * 0.71, ws.deepDish ? 0.026 : 0.017, 8, 28);
  lipGeo.rotateY(Math.PI / 2);
  const lipMat = new THREE.MeshStandardMaterial({ color: ws.lipColor, roughness: 0.2, metalness: 0.92 });
  geos.push(lipGeo);
  mats.push(lipMat);
  for (const sx of [-1, 1]) {
    const lip = new THREE.Mesh(lipGeo, lipMat);
    lip.position.x = sx * (width * 0.5 + 0.004);
    g.add(lip);
  }

  // Multi-spoke face (each radial arm runs from center hub right out to rim lip)
  const spokeThick = ws.spokes >= 10 ? 0.052 : 0.088;
  const spokeGeo = new THREE.BoxGeometry(0.032, radius * 0.64, radius * spokeThick);
  spokeGeo.translate(0, radius * 0.36, 0);
  const spokeMat = new THREE.MeshStandardMaterial({ color: ws.spokeColor, roughness: 0.2, metalness: 0.92 });
  geos.push(spokeGeo);
  mats.push(spokeMat);
  for (const sx of [-1, 1]) {
    const faceX = sx * (width * 0.5 - (ws.deepDish ? 0.032 : 0.008));
    for (let i = 0; i < ws.spokes; i++) {
      const sp = new THREE.Mesh(spokeGeo, spokeMat);
      sp.position.x = faceX;
      sp.rotation.x = (i / ws.spokes) * Math.PI * 2;
      g.add(sp);
    }
  }

  // Brake disc & caliper
  const discGeo = new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width * 0.38, 18);
  discGeo.rotateZ(Math.PI / 2);
  const discMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.36, metalness: 0.88 });
  geos.push(discGeo);
  mats.push(discMat);
  g.add(new THREE.Mesh(discGeo, discMat));

  const calGeo = new THREE.BoxGeometry(width * 0.66, radius * 0.3, radius * 0.32);
  const calMat = new THREE.MeshStandardMaterial({ color: car.visual.caliperColor, roughness: 0.28, metalness: 0.45 });
  geos.push(calGeo);
  mats.push(calMat);
  const cal = new THREE.Mesh(calGeo, calMat);
  cal.position.set(0, radius * 0.14, radius * 0.32);
  g.add(cal);

  // Center lock nut
  const hubGeo = new THREE.CylinderGeometry(radius * 0.14, radius * 0.14, width + 0.03, 12);
  hubGeo.rotateZ(Math.PI / 2);
  const hubMat = new THREE.MeshStandardMaterial({
    color: ws.centerLockColor ?? ws.lipColor,
    roughness: 0.22,
    metalness: 0.88,
  });
  geos.push(hubGeo);
  mats.push(hubMat);
  g.add(new THREE.Mesh(hubGeo, hubMat));

  return g;
}

export function buildDetailedCarBody(car: CarEntry): DetailedCarBody {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  const bodyGroup = new THREE.Group();
  const v = car.visual;
  const L = v.length;
  const W = v.width;
  const H = v.height;
  const halfL = L * 0.5;
  const halfW = W * 0.5;
  const finish = v.paintFinish ?? (car.id === 'huracan-lb-grey' ? 'matte' : 'gloss');
  const isMatte = finish === 'matte';
  const isChrome = finish === 'chrome';
  const isR8Gradient = car.id === 'apex-gt3-corsa' && !v.useCustomPaint;

  const carbonTex = trackTex(createCarbonTexture());
  const r8Tex = isR8Gradient ? trackTex(createR8GradientTexture()) : null;

  const paintMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: isR8Gradient ? 0xffffff : new THREE.Color(v.primaryColor),
      map: r8Tex ?? undefined,
      metalness: isChrome ? 0.98 : isMatte ? 0.25 : 0.8,
      roughness: isChrome ? 0.06 : isMatte ? 0.56 : 0.14,
      clearcoat: isMatte ? 0.14 : 1.0,
      clearcoatRoughness: isChrome ? 0.02 : isMatte ? 0.48 : 0.05,
      envMapIntensity: isChrome ? 2.2 : isMatte ? 0.8 : 1.55,
    })
  );
  const carbonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: carbonTex,
      roughness: 0.36,
      metalness: 0.48,
    })
  );
  const secondaryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(v.secondaryColor),
      roughness: 0.38,
      metalness: 0.54,
    })
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(v.accentColor),
      emissive: new THREE.Color(v.accentColor),
      emissiveIntensity: car.id === 'tempesta-v12' ? 1.15 : 0.35,
      roughness: 0.24,
      metalness: 0.55,
    })
  );
  const lowerMat = v.lowerAccentColor
    ? trackMat(
        new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(v.lowerAccentColor),
          metalness: 0.78,
          roughness: 0.18,
          clearcoat: 1.0,
        })
      )
    : carbonMat;
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.96, roughness: 0.1 })
  );
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x050c17,
      metalness: 0.22,
      roughness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 2.0,
    })
  );
  const headMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: car.id === 'obsidian-k9' ? 0xfef08a : 0xe0f2fe,
      emissiveIntensity: 3.1,
      roughness: 0.08,
    })
  );
  const brakeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff1e33,
      emissive: 0xff1122,
      emissiveIntensity: 2.2,
      roughness: 0.12,
    })
  );
  const darkRecessMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x05070b, roughness: 0.9, metalness: 0.1 })
  );
  const pipeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb0bac8, metalness: 0.95, roughness: 0.18 })
  );

  // 1. Smooth sculpted lofted chassis body
  const chassisGeo = trackGeo(buildLoftedMesh(getBodyStations(car), halfL, halfW));
  const chassis = new THREE.Mesh(chassisGeo, paintMat);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  bodyGroup.add(chassis);

  // 2. Sculpted wrap-around greenhouse canopy
  const canopyGeo = trackGeo(buildCanopyMesh(car, halfL, halfW));
  const canopy = new THREE.Mesh(canopyGeo, glassMat);
  canopy.castShadow = true;
  bodyGroup.add(canopy);

  // Roof cap painted or carbon matching reference photo
  const roofMat = v.twoToneHood || car.id === 'aether-xr' || car.id === 'zephyr-pulse-x' || car.id === 'nova-lmp-omega' ? carbonMat : paintMat;
  const roofGeo = trackGeo(new THREE.BoxGeometry(W * 0.52, 0.045, L * (car.id === 'tempesta-v12' ? 0.3 : 0.2)));
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.set(0, H * 0.99, car.id === 'tempesta-v12' ? 0.26 : 0.06);
  bodyGroup.add(roof);

  // Dark inner wheel well backing plates tucked behind the tires
  const archGeo = trackGeo(new THREE.CylinderGeometry(0.37, 0.37, 0.22, 16));
  archGeo.rotateZ(Math.PI / 2);
  for (const sx of [-1, 1]) {
    for (const sz of [-L * 0.3, L * 0.295]) {
      const liner = new THREE.Mesh(archGeo, darkRecessMat);
      liner.position.set(sx * (halfW * 0.66), 0.36, sz);
      bodyGroup.add(liner);
    }
  }

  // Side skirts & lower two-tone wrap
  const skirtGeo = trackGeo(new THREE.BoxGeometry(0.16, v.lowerAccentColor ? 0.24 : 0.09, L * 0.58));
  for (const sx of [-1, 1]) {
    const sk = new THREE.Mesh(skirtGeo, lowerMat);
    sk.position.set(sx * (halfW - 0.06), v.lowerAccentColor ? 0.28 : 0.19, 0);
    bodyGroup.add(sk);
  }

  // Widebody riveted overfenders (Huracán LB)
  if (car.id === 'huracan-lb-grey') {
    const wbGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.36, L * 0.28));
    for (const sx of [-1, 1]) {
      for (const sz of [-L * 0.3, L * 0.295]) {
        const wb = new THREE.Mesh(wbGeo, paintMat);
        wb.position.set(sx * (halfW - 0.04), 0.42, sz);
        wb.castShadow = true;
        bodyGroup.add(wb);
      }
    }
  }

  // Exposed carbon hood center / stripe matching reference photos
  if (v.twoToneHood) {
    const hoodGeo = trackGeo(new THREE.BoxGeometry(W * 0.46, 0.035, L * 0.34));
    const hood = new THREE.Mesh(hoodGeo, carbonMat);
    hood.position.set(0, car.id === 'azure-chiron' ? 0.62 : 0.59, -L * 0.28);
    hood.rotation.x = 0.16;
    bodyGroup.add(hood);
  }

  // Signature Side Air Scoops / Sideblades
  if (car.id === 'apex-gt3-corsa' || car.id === 'solaris-f9' || car.id === 'mclaren-f1-teal' || car.id === 'aether-xr') {
    const bladeGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.32, L * 0.24));
    for (const sx of [-1, 1]) {
      const bl = new THREE.Mesh(bladeGeo, carbonMat);
      bl.position.set(sx * (halfW - 0.09), 0.49, L * 0.08);
      bl.rotation.y = sx * 0.08;
      bodyGroup.add(bl);
    }
  }

  // Bugatti Chiron Iconic Silver C-Line side arc
  if (car.id === 'azure-chiron') {
    const cLineGeo = trackGeo(new THREE.TorusGeometry(0.46, 0.032, 8, 24, Math.PI * 1.1));
    cLineGeo.rotateY(Math.PI / 2);
    for (const sx of [-1, 1]) {
      const cl = new THREE.Mesh(cLineGeo, chromeMat);
      cl.position.set(sx * (halfW - 0.06), 0.56, 0.04);
      cl.rotation.x = Math.PI * 0.55;
      bodyGroup.add(cl);
    }
  }

  // Dodge Viper ACR #10 white door roundel decals
  if (car.id === 'meridian-gvr') {
    const badgeTex = trackTex(createRoundelTexture('10', '#0f172a', '#f8fafc'));
    const badgeMat = trackMat(
      new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true, depthWrite: false })
    );
    const badgeGeo = trackGeo(new THREE.PlaneGeometry(0.52, 0.52));
    for (const sx of [-1, 1]) {
      const b = new THREE.Mesh(badgeGeo, badgeMat);
      b.position.set(sx * (halfW * 0.99 + 0.015), 0.5, -0.05);
      b.rotation.y = sx * Math.PI * 0.5;
      bodyGroup.add(b);
    }
  }

  // Plymouth Hemi 'Cuda Shaker Hood Scoop + Full Chrome Bumper + Muscle Grille
  if (car.id === 'hemi-cuda-red') {
    const shakerGeo = trackGeo(new THREE.BoxGeometry(0.58, 0.14, 0.62));
    const shaker = new THREE.Mesh(shakerGeo, chromeMat);
    shaker.position.set(0, 0.87, -L * 0.2);
    bodyGroup.add(shaker);

    const inletGeo = trackGeo(new THREE.BoxGeometry(0.5, 0.08, 0.08));
    const inlet = new THREE.Mesh(inletGeo, darkRecessMat);
    inlet.position.set(0, 0.88, -L * 0.2 - 0.3);
    bodyGroup.add(inlet);

    const bumperGeo = trackGeo(new THREE.BoxGeometry(W * 0.96, 0.14, 0.14));
    const bumperF = new THREE.Mesh(bumperGeo, chromeMat);
    bumperF.position.set(0, 0.34, -halfL - 0.05);
    bodyGroup.add(bumperF);
    const bumperR = new THREE.Mesh(bumperGeo, chromeMat);
    bumperR.position.set(0, 0.36, halfL + 0.04);
    bodyGroup.add(bumperR);

    const grilleGeo = trackGeo(new THREE.BoxGeometry(W * 0.72, 0.22, 0.08));
    const grille = new THREE.Mesh(grilleGeo, darkRecessMat);
    grille.position.set(0, 0.5, -halfL - 0.02);
    bodyGroup.add(grille);
  }

  // Rolls-Royce Spectre Lumina Vertical Chrome Pantheon Grille + Glowing Orange Trim + Spirit Ornament
  if (car.id === 'tempesta-v12') {
    const gFrameGeo = trackGeo(new THREE.BoxGeometry(W * 0.42, 0.42, 0.1));
    const gFrame = new THREE.Mesh(gFrameGeo, chromeMat);
    gFrame.position.set(0, 0.46, -halfL - 0.03);
    bodyGroup.add(gFrame);

    const slatGeo = trackGeo(new THREE.BoxGeometry(0.022, 0.36, 0.12));
    for (let i = -4; i <= 4; i++) {
      const sl = new THREE.Mesh(slatGeo, secondaryMat);
      sl.position.set(i * 0.08, 0.46, -halfL - 0.045);
      bodyGroup.add(sl);
    }

    const ornamentGeo = trackGeo(new THREE.ConeGeometry(0.045, 0.16, 8));
    const orn = new THREE.Mesh(ornamentGeo, chromeMat);
    orn.position.set(0, 0.76, -halfL + 0.08);
    orn.rotation.x = 0.25;
    bodyGroup.add(orn);

    // Glowing copper-orange fender & bumper blades matching photo
    const glowBarGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.045, L * 0.7));
    for (const sx of [-1, 1]) {
      const gb = new THREE.Mesh(glowBarGeo, accentMat);
      gb.position.set(sx * (halfW - 0.04), 0.25, 0);
      bodyGroup.add(gb);
    }
    const frontGlowGeo = trackGeo(new THREE.BoxGeometry(W * 0.88, 0.035, 0.05));
    const fg = new THREE.Mesh(frontGlowGeo, accentMat);
    fg.position.set(0, 0.25, -halfL - 0.04);
    bodyGroup.add(fg);
  }

  // BMW M4 F82 Double Kidney Grille + Aggressive Front Bumper Intakes
  if (car.id === 'bmw-m4-f82') {
    const kGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.2, 0.09));
    const kRimGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.24, 0.07));
    for (const sx of [-1, 1]) {
      const kr = new THREE.Mesh(kRimGeo, secondaryMat);
      kr.position.set(sx * 0.22, 0.44, -halfL - 0.02);
      bodyGroup.add(kr);
      const k = new THREE.Mesh(kGeo, darkRecessMat);
      k.position.set(sx * 0.22, 0.44, -halfL - 0.035);
      bodyGroup.add(k);

      const intakeGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.16, 0.08));
      const intake = new THREE.Mesh(intakeGeo, darkRecessMat);
      intake.position.set(sx * 0.62, 0.3, -halfL + 0.06);
      bodyGroup.add(intake);
    }
  }

  // Front Aero Splitter & Dive-Plane Canards
  if (car.id !== 'hemi-cuda-red' && car.id !== 'tempesta-v12') {
    const splitGeo = trackGeo(new THREE.BoxGeometry(W * 0.96, 0.055, 0.46));
    const splitter = new THREE.Mesh(splitGeo, carbonMat);
    splitter.position.set(0, 0.16, -halfL + 0.08);
    bodyGroup.add(splitter);

    const lipGeo = trackGeo(new THREE.BoxGeometry(W * 0.98, 0.024, 0.1));
    const lip = new THREE.Mesh(lipGeo, accentMat);
    lip.position.set(0, 0.17, -halfL - 0.12);
    bodyGroup.add(lip);
  }

  if (v.hasCanards) {
    const canGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.03, 0.28));
    for (const sx of [-1, 1]) {
      const c1 = new THREE.Mesh(canGeo, carbonMat);
      c1.position.set(sx * (halfW - 0.02), 0.32, -halfL + 0.36);
      c1.rotation.z = sx * 0.28;
      bodyGroup.add(c1);
    }
  }

  // Rear diffuser
  const diffGeo = trackGeo(new THREE.BoxGeometry(W * 0.88, 0.24, 0.36));
  const diffuser = new THREE.Mesh(diffGeo, carbonMat);
  diffuser.position.set(0, 0.25, halfL - 0.04);
  bodyGroup.add(diffuser);

  // Koenigsegg One:1 Crimson Rear Fascia Grille
  if (car.id === 'nova-lmp-omega') {
    const meshGeo = trackGeo(new THREE.BoxGeometry(W * 0.72, 0.22, 0.06));
    const mesh = new THREE.Mesh(meshGeo, accentMat);
    mesh.position.set(0, 0.44, halfL + 0.04);
    bodyGroup.add(mesh);
  }

  // Central Roof Scoop & Le Mans Dorsal Sharkfin
  if (v.hasRoofScoop) {
    const scoopGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.13, 0.5));
    const scoop = new THREE.Mesh(scoopGeo, car.id === 'mclaren-f1-teal' ? paintMat : carbonMat);
    scoop.position.set(0, H * 1.07, car.id === 'mclaren-f1-teal' ? 0.08 : 0.24);
    bodyGroup.add(scoop);

    if (car.id === 'zephyr-pulse-x' || car.id === 'nova-lmp-omega') {
      const finGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.34, L * 0.3));
      const fin = new THREE.Mesh(finGeo, car.id === 'zephyr-pulse-x' ? carbonMat : accentMat);
      fin.position.set(0, H * 0.9, halfL - 0.78);
      bodyGroup.add(fin);
    }
  }

  // Rear Wing / Swan-Neck Aero / Lip Spoiler
  if (v.wingScale > 0.12) {
    const ws = v.wingScale;
    const isSwanNeck = car.id === 'nova-lmp-omega' || car.id === 'stratos-e3' || car.id === 'zephyr-pulse-x';
    const wingY = isSwanNeck ? 0.86 + Math.min(0.32, ws * 0.18) : 0.68 + Math.min(0.42, ws * 0.26);
    const wingZ = halfL - 0.14;
    const strutGeo = trackGeo(new THREE.BoxGeometry(0.055, isSwanNeck ? 0.44 : 0.36 * Math.min(1.25, ws), 0.22));
    const bladeGeo = trackGeo(
      new THREE.BoxGeometry(W * Math.min(1.08, 0.7 + ws * 0.24), 0.055, 0.26 + ws * 0.09)
    );
    const epGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.22 + ws * 0.08, 0.44));

    for (const sx of [-1, 1]) {
      const st = new THREE.Mesh(strutGeo, carbonMat);
      st.position.set(sx * W * 0.26, wingY - 0.18, wingZ - (isSwanNeck ? 0.12 : 0.04));
      st.rotation.x = isSwanNeck ? -0.18 : 0.16;
      bodyGroup.add(st);

      const ep = new THREE.Mesh(epGeo, ws > 1 ? accentMat : paintMat);
      ep.position.set(sx * W * Math.min(0.54, 0.35 + ws * 0.12), wingY, wingZ);
      bodyGroup.add(ep);
    }

    const blade = new THREE.Mesh(bladeGeo, ws >= 0.9 ? carbonMat : paintMat);
    blade.position.set(0, wingY + 0.02, wingZ);
    blade.rotation.x = 0.08;
    blade.castShadow = true;
    bodyGroup.add(blade);
  }

  // Headlights & Taillights matched accurately to each reference photo
  if (car.id === 'bmw-m4-f82') {
    // Signature quad angel-eye glowing halo rings
    const ringGeo = trackGeo(new THREE.TorusGeometry(0.068, 0.015, 8, 18));
    for (const sx of [-1, 1]) {
      for (const ox of [-0.08, 0.08]) {
        const ring = new THREE.Mesh(ringGeo, headMat);
        ring.position.set(sx * 0.62 + ox, 0.5, -halfL + 0.06);
        bodyGroup.add(ring);
      }
      const tlGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.08, 0.08));
      const tl = new THREE.Mesh(tlGeo, brakeMat);
      tl.position.set(sx * 0.62, 0.58, halfL + 0.03);
      bodyGroup.add(tl);
    }
  } else if (car.id === 'hemi-cuda-red' || car.id === 'stratos-e3') {
    // Iconic round headlights
    const cylGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16));
    cylGeo.rotateX(Math.PI / 2);
    for (const sx of [-1, 1]) {
      const hl = new THREE.Mesh(cylGeo, headMat);
      hl.position.set(sx * (W * 0.34), car.id === 'hemi-cuda-red' ? 0.52 : 0.55, -halfL + 0.12);
      bodyGroup.add(hl);
    }
    const tailGeo = trackGeo(new THREE.BoxGeometry(W * 0.86, 0.075, 0.08));
    const tailBar = new THREE.Mesh(tailGeo, brakeMat);
    tailBar.position.set(0, 0.58, halfL + 0.04);
    bodyGroup.add(tailBar);
  } else if ((v.lightStyle ?? 'bar') === 'y-shape') {
    const armGeo = trackGeo(new THREE.BoxGeometry(0.34, 0.045, 0.1));
    for (const sx of [-1, 1]) {
      const top = new THREE.Mesh(armGeo, headMat);
      top.position.set(sx * W * 0.32, 0.46, -halfL + 0.16);
      top.rotation.z = sx * 0.4;
      bodyGroup.add(top);
      const bot = new THREE.Mesh(armGeo, headMat);
      bot.position.set(sx * W * 0.32, 0.39, -halfL + 0.16);
      bot.rotation.z = -sx * 0.4;
      bodyGroup.add(bot);

      const rt = new THREE.Mesh(armGeo, brakeMat);
      rt.position.set(sx * W * 0.32, 0.56, halfL + 0.04);
      rt.rotation.z = sx * 0.36;
      bodyGroup.add(rt);
      const rb = new THREE.Mesh(armGeo, brakeMat);
      rb.position.set(sx * W * 0.32, 0.49, halfL + 0.04);
      rb.rotation.z = -sx * 0.36;
      bodyGroup.add(rb);
    }
  } else if (v.lightStyle === 'boomerang') {
    const bmGeo = trackGeo(new THREE.BoxGeometry(0.34, 0.055, 0.12));
    const tailGeo = trackGeo(new THREE.BoxGeometry(W * 0.3, 0.055, 0.08));
    for (const sx of [-1, 1]) {
      const h1 = new THREE.Mesh(bmGeo, headMat);
      h1.position.set(sx * W * 0.32, 0.44, -halfL + 0.2);
      h1.rotation.y = -sx * 0.38;
      h1.rotation.z = sx * 0.25;
      bodyGroup.add(h1);
      const t1 = new THREE.Mesh(tailGeo, brakeMat);
      t1.position.set(sx * W * 0.31, 0.52, halfL + 0.04);
      bodyGroup.add(t1);
    }
  } else if (v.lightStyle === 'twin') {
    const hlGeo = trackGeo(new THREE.BoxGeometry(W * 0.2, 0.075, 0.14));
    const tailGeo = trackGeo(new THREE.BoxGeometry(W * 0.25, 0.08, 0.08));
    for (const sx of [-1, 1]) {
      const hl = new THREE.Mesh(hlGeo, headMat);
      hl.position.set(sx * W * 0.31, 0.47, -halfL + 0.16);
      hl.rotation.y = -sx * 0.24;
      bodyGroup.add(hl);
      const tl = new THREE.Mesh(tailGeo, brakeMat);
      tl.position.set(sx * W * 0.32, 0.55, halfL + 0.04);
      bodyGroup.add(tl);
    }
  } else {
    const hlGeo = trackGeo(new THREE.BoxGeometry(W * 0.24, 0.05, 0.14));
    const tailGeo = trackGeo(new THREE.BoxGeometry(W * 0.88, car.id === 'azure-chiron' ? 0.04 : 0.07, 0.08));
    for (const sx of [-1, 1]) {
      const hl = new THREE.Mesh(hlGeo, headMat);
      hl.position.set(sx * W * 0.31, 0.48, -halfL + 0.16);
      hl.rotation.y = -sx * 0.22;
      bodyGroup.add(hl);
    }
    const tailBar = new THREE.Mesh(tailGeo, brakeMat);
    tailBar.position.set(0, 0.55, halfL + 0.04);
    bodyGroup.add(tailBar);
  }

  // Side Mirrors
  const mirGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.075, 0.13));
  for (const sx of [-1, 1]) {
    const mir = new THREE.Mesh(mirGeo, car.id === 'mclaren-f1-teal' ? paintMat : carbonMat);
    mir.position.set(sx * (halfW - 0.01), car.id === 'mclaren-f1-teal' ? 0.78 : 0.7, -0.4);
    bodyGroup.add(mir);
  }

  // Exhaust tips
  const pipeGeo = trackGeo(new THREE.CylinderGeometry(0.058, 0.058, 0.18, 12));
  pipeGeo.rotateX(Math.PI / 2);
  const exXs =
    v.exhaustStyle === 'quad'
      ? [-0.36, -0.14, 0.14, 0.36]
      : v.exhaustStyle === 'center'
        ? [-0.14, 0.14]
        : [-0.28, 0.28];
  for (const ex of exXs) {
    const pipe = new THREE.Mesh(pipeGeo, pipeMat);
    pipe.position.set(ex, car.id === 'vortex-n9' ? 0.46 : 0.28, halfL + 0.06);
    bodyGroup.add(pipe);
  }

  return {
    bodyGroup,
    paintMat,
    headMat,
    brakeMat,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
