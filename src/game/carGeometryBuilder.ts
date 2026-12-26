import * as THREE from 'three';
import { createCarbonBumpTexture, createCarbonWeaveTexture } from './carTextures';
import { CarEntry } from './carTypes';

export type CarArchetype =
  | 'wedge'
  | 'aero'
  | 'hyper'
  | 'gt'
  | 'muscle'
  | 'formula'
  | 'jdm'
  | 'ev';

export type WheelStyleKind = '5spoke' | 'mesh' | 'turbine' | 'deepdish' | 'aerodisc';
export type SpoilerStyleKind = 'none' | 'lip' | 'gt' | 'swan' | 'formula';

interface CarDesignProfile {
  archetype: CarArchetype;
  wheelStyle: WheelStyleKind;
  wheelColor: string;
  spoiler: SpoilerStyleKind;
  cabinLength: number;
  cabinOffset: number;
  wheelbase: number;
  wheelRadius: number;
  defaultFinish: 'gloss' | 'metallic' | 'pearl' | 'matte' | 'chrome';
  widebody?: boolean;
  trackKit?: boolean;
  quadRingTaillights?: boolean;
}

export interface DetailedCarBody {
  bodyGroup: THREE.Group;
  paintMat: THREE.MeshPhysicalMaterial;
  headMat: THREE.MeshStandardMaterial;
  brakeMat: THREE.MeshStandardMaterial;
  activeWing: THREE.Group | null;
  steeringWheel: THREE.Group;
  dispose: () => void;
}

function getDesignProfile(car: CarEntry): CarDesignProfile {
  const L = car.visual.length;
  switch (car.id) {
    case 'kuro-s140':
      return {
        archetype: 'gt',
        wheelStyle: '5spoke',
        wheelColor: '#cbd5e1',
        spoiler: 'lip',
        cabinLength: 2.02,
        cabinOffset: -0.14,
        wheelbase: L * 0.59,
        wheelRadius: 0.35,
        defaultFinish: 'metallic',
      };
    case 'valen-rs-club':
      return {
        archetype: 'jdm',
        wheelStyle: '5spoke',
        wheelColor: '#cbd5e1',
        spoiler: 'gt',
        cabinLength: 1.88,
        cabinOffset: -0.2,
        wheelbase: L * 0.59,
        wheelRadius: 0.34,
        defaultFinish: 'metallic',
        quadRingTaillights: true,
      };
    case 'apex-gt3-corsa':
      return {
        archetype: 'aero',
        wheelStyle: 'turbine',
        wheelColor: '#cbd5e1',
        spoiler: 'gt',
        cabinLength: 1.95,
        cabinOffset: 0.08,
        wheelbase: L * 0.59,
        wheelRadius: 0.35,
        defaultFinish: 'metallic',
      };
    case 'meridian-gvr':
      return {
        archetype: 'gt',
        wheelStyle: 'mesh',
        wheelColor: '#334155',
        spoiler: 'swan',
        cabinLength: 1.78,
        cabinOffset: -0.34,
        wheelbase: L * 0.58,
        wheelRadius: 0.35,
        defaultFinish: 'metallic',
        trackKit: true,
      };
    case 'stratos-e3':
      return {
        archetype: 'gt',
        wheelStyle: 'mesh',
        wheelColor: '#cbd5e1',
        spoiler: 'swan',
        cabinLength: 1.92,
        cabinOffset: -0.1,
        wheelbase: L * 0.56,
        wheelRadius: 0.36,
        defaultFinish: 'metallic',
        trackKit: true,
      };
    case 'solaris-f9':
      return {
        archetype: 'aero',
        wheelStyle: 'turbine',
        wheelColor: '#cbd5e1',
        spoiler: 'swan',
        cabinLength: 1.88,
        cabinOffset: 0.18,
        wheelbase: L * 0.585,
        wheelRadius: 0.35,
        defaultFinish: 'metallic',
      };
    case 'tempesta-v12':
      return {
        archetype: 'gt',
        wheelStyle: 'turbine',
        wheelColor: '#d97745',
        spoiler: 'none',
        cabinLength: 2.15,
        cabinOffset: -0.05,
        wheelbase: L * 0.6,
        wheelRadius: 0.37,
        defaultFinish: 'pearl',
      };
    case 'vortex-n9':
      return {
        archetype: 'hyper',
        wheelStyle: 'turbine',
        wheelColor: '#cbd5e1',
        spoiler: 'lip',
        cabinLength: 1.88,
        cabinOffset: 0.14,
        wheelbase: L * 0.58,
        wheelRadius: 0.36,
        defaultFinish: 'metallic',
        quadRingTaillights: true,
        trackKit: true,
      };
    case 'aether-xr':
      return {
        archetype: 'wedge',
        wheelStyle: 'turbine',
        wheelColor: '#cbd5e1',
        spoiler: 'gt',
        cabinLength: 1.92,
        cabinOffset: 0.22,
        wheelbase: L * 0.57,
        wheelRadius: 0.36,
        defaultFinish: 'metallic',
        trackKit: true,
      };
    case 'obsidian-k9':
      return {
        archetype: 'wedge',
        wheelStyle: 'mesh',
        wheelColor: '#cbd5e1',
        spoiler: 'swan',
        cabinLength: 1.9,
        cabinOffset: 0.2,
        wheelbase: L * 0.57,
        wheelRadius: 0.36,
        defaultFinish: 'pearl',
        trackKit: true,
      };
    case 'azure-chiron':
      return {
        archetype: 'hyper',
        wheelStyle: 'turbine',
        wheelColor: '#cbd5e1',
        spoiler: 'lip',
        cabinLength: 1.98,
        cabinOffset: 0.04,
        wheelbase: L * 0.585,
        wheelRadius: 0.37,
        defaultFinish: 'metallic',
      };
    case 'zephyr-pulse-x':
      return {
        archetype: 'hyper',
        wheelStyle: 'aerodisc',
        wheelColor: '#475569',
        spoiler: 'formula',
        cabinLength: 1.84,
        cabinOffset: 0.2,
        wheelbase: L * 0.58,
        wheelRadius: 0.36,
        defaultFinish: 'metallic',
        trackKit: true,
      };
    case 'nova-lmp-omega':
      return {
        archetype: 'hyper',
        wheelStyle: 'aerodisc',
        wheelColor: '#cbd5e1',
        spoiler: 'formula',
        cabinLength: 1.84,
        cabinOffset: 0.16,
        wheelbase: L * 0.58,
        wheelRadius: 0.36,
        defaultFinish: 'pearl',
        trackKit: true,
      };
    case 'mclaren-f1-teal':
      return {
        archetype: 'hyper',
        wheelStyle: '5spoke',
        wheelColor: '#cbd5e1',
        spoiler: 'none',
        cabinLength: 1.86,
        cabinOffset: 0.12,
        wheelbase: L * 0.59,
        wheelRadius: 0.35,
        defaultFinish: 'metallic',
      };
    case 'huracan-lb-grey':
      return {
        archetype: 'wedge',
        wheelStyle: 'mesh',
        wheelColor: '#c26d35',
        spoiler: 'swan',
        cabinLength: 1.88,
        cabinOffset: 0.18,
        wheelbase: L * 0.575,
        wheelRadius: 0.35,
        defaultFinish: 'matte',
        widebody: true,
        trackKit: true,
      };
    case 'bmw-m4-f82':
      return {
        archetype: 'gt',
        wheelStyle: 'mesh',
        wheelColor: '#334155',
        spoiler: 'lip',
        cabinLength: 2.02,
        cabinOffset: -0.16,
        wheelbase: L * 0.595,
        wheelRadius: 0.36,
        defaultFinish: 'metallic',
      };
    case 'hemi-cuda-red':
      return {
        archetype: 'muscle',
        wheelStyle: 'deepdish',
        wheelColor: '#cbd5e1',
        spoiler: 'none',
        cabinLength: 2.02,
        cabinOffset: -0.32,
        wheelbase: L * 0.585,
        wheelRadius: 0.37,
        defaultFinish: 'gloss',
      };
    case 'god-eclipse-x':
      return {
        archetype: 'hyper',
        wheelStyle: 'aerodisc',
        wheelColor: '#ff1e1e',
        spoiler: 'formula',
        cabinLength: 1.86,
        cabinOffset: 0.16,
        wheelbase: L * 0.59,
        wheelRadius: 0.37,
        defaultFinish: 'chrome',
        widebody: true,
        trackKit: true,
      };
    default: {
      const s = car.visual.bodyStyle;
      const arch: CarArchetype =
        s === 'wedge' ? 'wedge' : s === 'hyper' || s === 'proto' ? 'hyper' : 'gt';
      return {
        archetype: arch,
        wheelStyle: arch === 'hyper' ? 'aerodisc' : arch === 'wedge' ? 'turbine' : '5spoke',
        wheelColor: '#cbd5e1',
        spoiler: car.visual.wingScale > 1.3 ? 'formula' : car.visual.wingScale > 0.8 ? 'swan' : car.visual.wingScale > 0.35 ? 'gt' : 'lip',
        cabinLength: L * 0.41,
        cabinOffset: arch === 'gt' ? -0.15 : 0.16,
        wheelbase: L * 0.585,
        wheelRadius: 0.355,
        defaultFinish: 'metallic',
      };
    }
  }
}

function getFinishProps(finish: 'gloss' | 'metallic' | 'pearl' | 'matte' | 'chrome'): {
  metalness: number;
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
} {
  switch (finish) {
    case 'gloss':
      return { metalness: 0.28, roughness: 0.14, clearcoat: 1.0, clearcoatRoughness: 0.03 };
    case 'metallic':
      return { metalness: 0.82, roughness: 0.16, clearcoat: 1.0, clearcoatRoughness: 0.04 };
    case 'pearl':
      return { metalness: 0.62, roughness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.025 };
    case 'matte':
      return { metalness: 0.2, roughness: 0.64, clearcoat: 0.05, clearcoatRoughness: 0.45 };
    case 'chrome':
      return { metalness: 1.0, roughness: 0.05, clearcoat: 1.0, clearcoatRoughness: 0.02 };
  }
}

function createLoftedSupercarBody(
  archetype: CarArchetype,
  length: number,
  height: number,
  totalWidth: number
): THREE.BufferGeometry {
  const halfL = length * 0.5;
  const halfW = totalWidth * 0.5;

  interface Station {
    z: number;
    wTop: number;
    wBot: number;
    yBot: number;
    yDeck: number;
    crown: number;
    scoop?: number;
  }

  let stations: Station[];
  if (archetype === 'muscle') {
    stations = [
      { z: -1.00, wTop: 0.72, wBot: 0.78, yBot: 0.20, yDeck: 0.54, crown: 0.05 },
      { z: -0.92, wTop: 0.88, wBot: 0.90, yBot: 0.18, yDeck: 0.66, crown: 0.07 },
      { z: -0.66, wTop: 0.98, wBot: 1.00, yBot: 0.18, yDeck: 0.74, crown: 0.09 },
      { z: -0.35, wTop: 0.96, wBot: 0.98, yBot: 0.18, yDeck: 0.76, crown: 0.08 },
      { z: 0.05,  wTop: 0.94, wBot: 0.95, yBot: 0.18, yDeck: 0.76, crown: 0.06 },
      { z: 0.52,  wTop: 1.00, wBot: 1.02, yBot: 0.18, yDeck: 0.82, crown: 0.07 },
      { z: 0.88,  wTop: 0.92, wBot: 0.96, yBot: 0.20, yDeck: 0.78, crown: 0.05 },
      { z: 1.00,  wTop: 0.80, wBot: 0.86, yBot: 0.26, yDeck: 0.72, crown: 0.04 },
    ];
  } else if (archetype === 'wedge' || archetype === 'hyper') {
    stations = [
      { z: -1.00, wTop: 0.56, wBot: 0.66, yBot: 0.15, yDeck: 0.30, crown: 0.03 },
      { z: -0.90, wTop: 0.80, wBot: 0.86, yBot: 0.15, yDeck: 0.44, crown: 0.07 },
      { z: -0.62, wTop: 0.98, wBot: 0.98, yBot: 0.15, yDeck: 0.66, crown: 0.11 },
      { z: -0.30, wTop: 0.88, wBot: 0.92, yBot: 0.15, yDeck: 0.62, crown: 0.08, scoop: 0.07 },
      { z: 0.04,  wTop: 0.82, wBot: 0.88, yBot: 0.15, yDeck: 0.64, crown: 0.06, scoop: 0.11 },
      { z: 0.36,  wTop: 0.96, wBot: 0.98, yBot: 0.15, yDeck: 0.74, crown: 0.10 },
      { z: 0.64,  wTop: 1.02, wBot: 1.04, yBot: 0.16, yDeck: 0.80, crown: 0.11 },
      { z: 0.90,  wTop: 0.92, wBot: 0.96, yBot: 0.20, yDeck: 0.72, crown: 0.06 },
      { z: 1.00,  wTop: 0.78, wBot: 0.84, yBot: 0.28, yDeck: 0.66, crown: 0.04 },
    ];
  } else {
    stations = [
      { z: -1.00, wTop: 0.60, wBot: 0.70, yBot: 0.16, yDeck: 0.38, crown: 0.04 },
      { z: -0.88, wTop: 0.84, wBot: 0.88, yBot: 0.16, yDeck: 0.56, crown: 0.08 },
      { z: -0.60, wTop: 0.98, wBot: 1.00, yBot: 0.16, yDeck: 0.70, crown: 0.10 },
      { z: -0.26, wTop: 0.90, wBot: 0.93, yBot: 0.16, yDeck: 0.68, crown: 0.07, scoop: 0.05 },
      { z: 0.10,  wTop: 0.88, wBot: 0.92, yBot: 0.16, yDeck: 0.70, crown: 0.06, scoop: 0.07 },
      { z: 0.56,  wTop: 1.00, wBot: 1.02, yBot: 0.17, yDeck: 0.78, crown: 0.09 },
      { z: 0.88,  wTop: 0.92, wBot: 0.96, yBot: 0.20, yDeck: 0.74, crown: 0.06 },
      { z: 1.00,  wTop: 0.78, wBot: 0.84, yBot: 0.26, yDeck: 0.66, crown: 0.04 },
    ];
  }

  const ringPts = 12;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < stations.length; i++) {
    const st = stations[i];
    const z = st.z * halfL;
    const wt = halfW * st.wTop;
    const wb = halfW * st.wBot;
    const sc = halfW * (st.scoop ?? 0);
    const yMid = (st.yBot + st.yDeck) * 0.52;
    const hDeck = Math.min(height * 0.78, st.yDeck);

    const ring: Array<[number, number]> = [
      [0, st.yBot],
      [wb * 0.68, st.yBot],
      [wb * 0.98, st.yBot + 0.08],
      [wb * 1.02 - sc * 0.8, yMid],
      [wt * 0.98 - sc * 0.5, hDeck - 0.03],
      [wt * 0.56, hDeck + st.crown],
      [0, hDeck + st.crown * 1.18],
      [-wt * 0.56, hDeck + st.crown],
      [-wt * 0.98 + sc * 0.5, hDeck - 0.03],
      [-wb * 1.02 + sc * 0.8, yMid],
      [-wb * 0.98, st.yBot + 0.08],
      [-wb * 0.68, st.yBot],
    ];

    const v = i / (stations.length - 1);
    for (let j = 0; j < ringPts; j++) {
      positions.push(ring[j][0], ring[j][1], z);
      uvs.push(j / ringPts, v);
    }
  }

  // Outward-facing winding: on +X side, (a+j -> a+jNext) = +Y and (a+j -> b+j) = +Z, (+Y)x(+Z) = +X
  for (let i = 0; i < stations.length - 1; i++) {
    const a = i * ringPts;
    const b = (i + 1) * ringPts;
    for (let j = 0; j < ringPts; j++) {
      const jNext = (j + 1) % ringPts;
      indices.push(a + j, a + jNext, b + j);
      indices.push(a + jNext, b + jNext, b + j);
    }
  }

  // Front cap (-Z outward)
  const frontCenterIdx = positions.length / 3;
  positions.push(0, 0.32, -halfL);
  uvs.push(0.5, 0.5);
  for (let j = 0; j < ringPts; j++) {
    indices.push(frontCenterIdx, (j + 1) % ringPts, j);
  }

  // Rear cap (+Z outward)
  const rearCenterIdx = positions.length / 3;
  const rearStart = (stations.length - 1) * ringPts;
  positions.push(0, 0.45, halfL);
  uvs.push(0.5, 0.5);
  for (let j = 0; j < ringPts; j++) {
    indices.push(rearCenterIdx, rearStart + j, rearStart + ((j + 1) % ringPts));
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createTeardropCanopy(width: number, height: number, length: number): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.5, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52);
  geo.scale(width, height * 2.0, length);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = z / Math.max(0.01, length * 0.5);
    const taper = t < 0 ? 1 - Math.abs(t) * 0.18 : 1 - t * 0.34;
    const fastbackDrop = t > 0 ? y * (1 - t * 0.42) : y;
    pos.setX(i, x * taper);
    pos.setY(i, fastbackDrop);
  }
  geo.computeVertexNormals();
  return geo;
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
  const profile = getDesignProfile(car);
  const style = car.visual.wheelStyle ?? profile.wheelStyle;
  const rimColor = car.visual.isGodCar ? '#1c1917' : profile.wheelColor;
  const caliperColor = car.visual.caliperColor;
  const wg = new THREE.Group();

  const regG = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const regM = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  // Tire tread + rounded torus sidewalls
  const tireGeo = regG(new THREE.CylinderGeometry(radius, radius, width, 28));
  tireGeo.rotateZ(Math.PI / 2);
  const tireMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0x13161b,
      roughness: 0.86,
      metalness: 0.04,
    })
  );
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  wg.add(tire);

  const sideGeo = regG(new THREE.TorusGeometry(radius * 0.82, radius * 0.165, 10, 28));
  sideGeo.rotateY(Math.PI / 2);
  const sideL = new THREE.Mesh(sideGeo, tireMat);
  sideL.position.x = -width * 0.4;
  const sideR = new THREE.Mesh(sideGeo, tireMat);
  sideR.position.x = width * 0.4;
  wg.add(sideL, sideR);

  // Drilled metallic brake rotor (heats up and glows orange-red under heavy braking)
  const rotorGeo = regG(new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, width * 0.22, 20));
  rotorGeo.rotateZ(Math.PI / 2);
  const rotorMat = regM(
    new THREE.MeshStandardMaterial({
      color: 0x7b838f,
      roughness: 0.28,
      metalness: 0.92,
      emissive: 0xff3a00,
      emissiveIntensity: 0,
    })
  );
  const rotorMesh = new THREE.Mesh(rotorGeo, rotorMat);
  rotorMesh.userData.isBrakeRotor = true;
  wg.add(rotorMesh);

  // Clearcoat Brembo brake caliper
  const calGeo = regG(new THREE.BoxGeometry(width * 0.34, radius * 0.36, radius * 0.24));
  const calMat = regM(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(caliperColor),
      roughness: 0.2,
      metalness: 0.45,
      clearcoat: 1,
    })
  );
  const cal = new THREE.Mesh(calGeo, calMat);
  cal.position.set(0, radius * 0.25, -radius * 0.36);
  wg.add(cal);

  // Rim barrel, outer & inner lip rings, hub, center-lock nut
  const rimMat = regM(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(rimColor),
      roughness: 0.16,
      metalness: 0.96,
      clearcoat: 0.6,
    })
  );
  const barrelGeo = regG(
    new THREE.CylinderGeometry(radius * 0.72, radius * 0.72, width * 0.88, 24, 1, true)
  );
  barrelGeo.rotateZ(Math.PI / 2);
  wg.add(new THREE.Mesh(barrelGeo, rimMat));

  const lipGeo = regG(new THREE.TorusGeometry(radius * 0.7, radius * 0.045, 10, 28));
  lipGeo.rotateY(Math.PI / 2);
  const lipOut = new THREE.Mesh(lipGeo, rimMat);
  lipOut.position.x = width * 0.44;
  const lipIn = new THREE.Mesh(lipGeo, rimMat);
  lipIn.position.x = -width * 0.44;
  wg.add(lipOut, lipIn);

  const hubGeo = regG(new THREE.CylinderGeometry(radius * 0.18, radius * 0.22, width * 0.96, 14));
  hubGeo.rotateZ(Math.PI / 2);
  wg.add(new THREE.Mesh(hubGeo, rimMat));

  const nutGeo = regG(new THREE.CylinderGeometry(radius * 0.1, radius * 0.1, width * 1.0, 10));
  nutGeo.rotateZ(Math.PI / 2);
  wg.add(new THREE.Mesh(nutGeo, calMat));

  // Spoke face matching exact wheel style
  const spokeOffset = style === 'deepdish' ? width * 0.22 : width * 0.36;
  const spokeCount =
    style === '5spoke'
      ? 5
      : style === 'mesh'
        ? 10
        : style === 'turbine'
          ? 10
          : style === 'deepdish'
            ? 6
            : 1;

  if (style === 'aerodisc') {
    const discGeo = regG(new THREE.CylinderGeometry(radius * 0.69, radius * 0.69, 0.035, 24));
    discGeo.rotateZ(Math.PI / 2);
    const d1 = new THREE.Mesh(discGeo, rimMat);
    d1.position.x = width * 0.41;
    const d2 = d1.clone();
    d2.position.x = -width * 0.41;
    wg.add(d1, d2);
  } else {
    const spokeThick = style === 'mesh' ? 0.038 : style === 'turbine' ? 0.044 : 0.068;
    const spokeGeo = regG(new THREE.BoxGeometry(0.055, radius * 0.6, spokeThick));
    for (let s = 0; s < spokeCount; s++) {
      const a = (s / spokeCount) * Math.PI * 2;
      const sp = new THREE.Mesh(spokeGeo, rimMat);
      sp.position.set(spokeOffset, Math.cos(a) * radius * 0.37, Math.sin(a) * radius * 0.37);
      sp.rotation.x = a + (style === 'turbine' ? 0.38 : 0);
      wg.add(sp);
      const sp2 = sp.clone();
      sp2.position.x = -spokeOffset;
      wg.add(sp2);
    }
  }

  if (car.visual.isGodCar) {
    const plasmaRingGeo = regG(new THREE.TorusGeometry(radius * 0.66, 0.022, 8, 28));
    plasmaRingGeo.rotateY(Math.PI / 2);
    const plasmaRingMat = regM(
      new THREE.MeshBasicMaterial({ color: 0xff1e1e })
    );
    const prOut = new THREE.Mesh(plasmaRingGeo, plasmaRingMat);
    prOut.position.x = width * 0.44;
    const prIn = new THREE.Mesh(plasmaRingGeo, plasmaRingMat);
    prIn.position.x = -width * 0.44;
    wg.add(prOut, prIn);
  }

  return wg;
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
  const profile = getDesignProfile(car);
  const L = v.length;
  const H = v.height;
  const wideBoost = profile.widebody ? 0.08 : profile.trackKit ? 0.03 : 0;
  const totalWidth = v.width + wideBoost * 2;
  const halfL = L * 0.5;
  const halfW = totalWidth * 0.5;

  const chosenFinish = v.paintFinish ?? profile.defaultFinish;
  const finishProps = getFinishProps(chosenFinish);
  const isR8Gradient = car.id === 'apex-gt3-corsa' && !v.useCustomPaint;

  const carbonMap = trackTex(createCarbonWeaveTexture());
  const carbonBumpMap = trackTex(createCarbonBumpTexture());
  const r8Tex = isR8Gradient ? trackTex(createR8GradientTexture()) : null;

  const paintMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: isR8Gradient ? 0xffffff : new THREE.Color(v.primaryColor),
      map: r8Tex ?? undefined,
      metalness: finishProps.metalness,
      roughness: finishProps.roughness,
      clearcoat: finishProps.clearcoat,
      clearcoatRoughness: finishProps.clearcoatRoughness,
      envMapIntensity: chosenFinish === 'chrome' ? 2.1 : 1.55,
    })
  );

  const carbonMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: carbonMap,
      bumpMap: carbonBumpMap,
      bumpScale: 0.018,
      roughness: 0.24,
      metalness: 0.56,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
    })
  );

  const secondaryMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(v.secondaryColor),
      roughness: 0.34,
      metalness: 0.45,
      clearcoat: 0.65,
    })
  );

  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(v.accentColor),
      emissive: new THREE.Color(v.accentColor),
      emissiveIntensity: car.id === 'tempesta-v12' ? 1.15 : 0.25,
      roughness: 0.24,
      metalness: 0.55,
    })
  );

  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x060b14,
      metalness: 0.15,
      roughness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      transparent: true,
      opacity: 0.82,
      envMapIntensity: 1.9,
    })
  );

  const darkTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0c0f14,
      roughness: 0.74,
      metalness: 0.2,
    })
  );

  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.08,
      metalness: 0.98,
    })
  );

  const headHex = v.headlightColor ?? (car.id === 'obsidian-k9' ? '#fef08a' : '#e6f4ff');
  const headMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(headHex),
      emissive: new THREE.Color(headHex),
      emissiveIntensity: v.isGodCar ? 4.2 : 2.6,
      roughness: 0.08,
    })
  );

  const brakeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7f1116,
      emissive: 0xff141e,
      emissiveIntensity: 0.42,
      roughness: 0.18,
    })
  );

  // 1. Exact Multi-Station Lofted Supercar Body Shell
  const bodyGeo = trackGeo(createLoftedSupercarBody(profile.archetype, L, H, totalWidth));
  const bodyMesh = new THREE.Mesh(bodyGeo, paintMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyGroup.add(bodyMesh);

  // 2. Sculpted Teardrop Tinted Glass Canopy
  const canopyGeo = trackGeo(
    createTeardropCanopy(totalWidth * 0.72, H * 0.46, profile.cabinLength * 1.18)
  );
  const canopy = new THREE.Mesh(canopyGeo, glassMat);
  canopy.position.set(0, H * 0.56, profile.cabinOffset);
  canopy.castShadow = true;
  bodyGroup.add(canopy);

  // 3. Carbon / Painted Roof Cap
  const useCarbonRoof =
    profile.archetype === 'wedge' || profile.archetype === 'hyper' || Boolean(v.twoToneHood);
  const roofCap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(totalWidth * 0.46, 0.045, profile.cabinLength * 0.46)),
    useCarbonRoof ? carbonMat : paintMat
  );
  roofCap.position.set(0, H * 0.98, profile.cabinOffset + 0.08);
  bodyGroup.add(roofCap);

  // 4. Side Air Intakes & Stalk Wing Mirrors
  const intakeMat = profile.archetype === 'muscle' ? darkTrimMat : carbonMat;
  for (const side of [-1, 1]) {
    const vent = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.09, H * 0.28, 0.72)),
      intakeMat
    );
    vent.position.set(side * (halfW * 0.89), H * 0.4, 0.28);
    vent.rotation.y = side * 0.14;
    bodyGroup.add(vent);

    const stalk = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.24, 0.032, 0.065)),
      carbonMat
    );
    stalk.position.set(
      side * (halfW * 0.82),
      H * 0.62,
      profile.cabinOffset - profile.cabinLength * 0.3
    );
    stalk.rotation.z = side * 0.18;

    const cap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 12, 10)), paintMat);
    cap.scale.set(1.25, 0.58, 1.0);
    cap.position.set(
      side * (halfW * 0.94),
      H * 0.65,
      profile.cabinOffset - profile.cabinLength * 0.3
    );
    bodyGroup.add(stalk, cap);
  }

  // 5. Exposed Rear Glass Louver Engine Bay with Twin Amber Manifold Banks
  if (profile.archetype !== 'muscle' && profile.archetype !== 'gt') {
    const engineBay = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(totalWidth * 0.46, 0.06, 0.95)),
      darkTrimMat
    );
    engineBay.position.set(0, H * 0.68, profile.cabinOffset + profile.cabinLength * 0.62);
    engineBay.rotation.x = 0.18;
    bodyGroup.add(engineBay);

    const manifoldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd97706,
        metalness: 0.9,
        roughness: 0.25,
      })
    );
    for (const side of [-0.14, 0.14]) {
      const bank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.08, 0.72)), manifoldMat);
      bank.position.set(side, H * 0.72, profile.cabinOffset + profile.cabinLength * 0.62);
      bank.rotation.x = 0.18;
      bodyGroup.add(bank);
    }
  }

  // 6. Muscle Car Supercharger Hood Scoop
  if (profile.archetype === 'muscle') {
    const scoop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.12, 1.15)), carbonMat);
    scoop.position.set(0, 0.76, -halfL * 0.42);
    bodyGroup.add(scoop);
  }

  // 7. Carbon Front Splitter, Recessed Grille, Side Skirts & 5-Strake Rear Diffuser
  const frontSplitter = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(totalWidth * 0.96, 0.045, 0.46)),
    carbonMat
  );
  frontSplitter.position.set(0, 0.15, -halfL + 0.12);
  bodyGroup.add(frontSplitter);

  const grille = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(totalWidth * 0.62, 0.17, 0.12)),
    darkTrimMat
  );
  grille.position.set(0, 0.26, -halfL + 0.14);
  bodyGroup.add(grille);

  const skirtGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.065, profile.wheelbase * 0.86));
  for (const side of [-1, 1]) {
    const sk = new THREE.Mesh(skirtGeo, carbonMat);
    sk.position.set(side * (halfW * 0.94), 0.16, 0);
    bodyGroup.add(sk);
  }

  // Signature aero lip & front canards for track/widebody cars
  if (profile.trackKit || profile.widebody || v.hasCanards) {
    const ext = profile.widebody ? 0.18 : 0.12;
    const lip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(totalWidth + 0.06, 0.04, 0.3 + ext)),
      carbonMat
    );
    lip.position.set(0, 0.14, -halfL - ext * 0.3);
    bodyGroup.add(lip);

    for (const side of [-1, 1]) {
      const can = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.03, 0.24)), carbonMat);
      can.position.set(side * (halfW * 0.96), 0.3, -halfL + 0.38);
      can.rotation.z = side * 0.32;
      bodyGroup.add(can);
    }
  }

  // 5-Strake Rear Carbon Diffuser
  const diffBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(totalWidth * 0.82, 0.18, 0.24)),
    darkTrimMat
  );
  diffBase.position.set(0, 0.23, halfL - 0.1);
  bodyGroup.add(diffBase);
  const finGeo = trackGeo(new THREE.BoxGeometry(0.035, 0.18, 0.36));
  for (let i = -2; i <= 2; i++) {
    const fin = new THREE.Mesh(finGeo, carbonMat);
    fin.position.set(i * (totalWidth * 0.14), 0.23, halfL - 0.04);
    bodyGroup.add(fin);
  }

  // Signature Model Details (preserved cleanly over the upgraded shell)
  if (car.id === 'azure-chiron') {
    const cLineGeo = trackGeo(new THREE.TorusGeometry(0.45, 0.032, 8, 24, Math.PI * 1.1));
    cLineGeo.rotateY(Math.PI / 2);
    for (const sx of [-1, 1]) {
      const cl = new THREE.Mesh(cLineGeo, chromeMat);
      cl.position.set(sx * (halfW - 0.04), 0.56, 0.04);
      cl.rotation.x = Math.PI * 0.55;
      bodyGroup.add(cl);
    }
  }
  if (car.id === 'meridian-gvr') {
    const badgeTex = trackTex(createRoundelTexture('10', '#0f172a', '#f8fafc'));
    const badgeMat = trackMat(
      new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true, depthWrite: false })
    );
    const badgeGeo = trackGeo(new THREE.PlaneGeometry(0.5, 0.5));
    for (const sx of [-1, 1]) {
      const b = new THREE.Mesh(badgeGeo, badgeMat);
      b.position.set(sx * (halfW * 0.99 + 0.015), 0.5, -0.05);
      b.rotation.y = sx * Math.PI * 0.5;
      bodyGroup.add(b);
    }
  }
  if (car.id === 'hemi-cuda-red') {
    const bumperGeo = trackGeo(new THREE.BoxGeometry(totalWidth * 0.92, 0.12, 0.12));
    const bumperF = new THREE.Mesh(bumperGeo, chromeMat);
    bumperF.position.set(0, 0.32, -halfL - 0.04);
    const bumperR = new THREE.Mesh(bumperGeo, chromeMat);
    bumperR.position.set(0, 0.34, halfL + 0.03);
    bodyGroup.add(bumperF, bumperR);
  }
  if (car.id === 'tempesta-v12') {
    const gFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(totalWidth * 0.4, 0.38, 0.1)),
      chromeMat
    );
    gFrame.position.set(0, 0.44, -halfL + 0.02);
    bodyGroup.add(gFrame);
    const slatGeo = trackGeo(new THREE.BoxGeometry(0.022, 0.32, 0.12));
    for (let i = -4; i <= 4; i++) {
      const sl = new THREE.Mesh(slatGeo, secondaryMat);
      sl.position.set(i * 0.075, 0.44, -halfL);
      bodyGroup.add(sl);
    }
    const frontGlow = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(totalWidth * 0.84, 0.032, 0.05)),
      accentMat
    );
    frontGlow.position.set(0, 0.23, -halfL - 0.02);
    bodyGroup.add(frontGlow);
  }
  if (car.id === 'bmw-m4-f82') {
    const kGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.18, 0.09));
    const kRimGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.22, 0.07));
    for (const sx of [-1, 1]) {
      const kr = new THREE.Mesh(kRimGeo, secondaryMat);
      kr.position.set(sx * 0.2, 0.42, -halfL + 0.02);
      const k = new THREE.Mesh(kGeo, darkTrimMat);
      k.position.set(sx * 0.2, 0.42, -halfL + 0.005);
      bodyGroup.add(kr, k);
    }
  }
  if (v.hasRoofScoop) {
    const scoop = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.22, 0.12, 0.46)),
      car.id === 'mclaren-f1-teal' ? paintMat : carbonMat
    );
    scoop.position.set(0, H * 1.05, profile.cabinOffset + 0.12);
    bodyGroup.add(scoop);
  }
  if (car.id === 'zephyr-pulse-x' || car.id === 'nova-lmp-omega') {
    const fin = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.042, 0.3, L * 0.26)),
      car.id === 'zephyr-pulse-x' ? carbonMat : accentMat
    );
    fin.position.set(0, H * 0.88, halfL - 0.78);
    bodyGroup.add(fin);
  }

  // 8. Archetype Headlights (Y-shaped forked DRLs for Wedge, full bar for EV, swept blades otherwise)
  const hlY = profile.archetype === 'wedge' || profile.archetype === 'hyper' ? 0.42 : 0.48;
  const hlZ = -halfL + 0.34;
  if (profile.archetype === 'ev') {
    const bar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(totalWidth * 0.82, 0.04, 0.1)),
      headMat
    );
    bar.position.set(0, hlY + 0.02, hlZ - 0.06);
    bodyGroup.add(bar);
  } else if (profile.archetype === 'wedge' || v.lightStyle === 'y-shape') {
    for (const side of [-1, 1]) {
      const main = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.042, 0.14)), headMat);
      main.position.set(side * (halfW * 0.66), hlY, hlZ);
      main.rotation.y = side * -0.35;
      const fork = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.036, 0.1)), headMat);
      fork.position.set(side * (halfW * 0.72), hlY + 0.055, hlZ + 0.08);
      fork.rotation.z = side * 0.52;
      bodyGroup.add(main, fork);
    }
  } else if (car.id === 'bmw-m4-f82') {
    const ringGeo = trackGeo(new THREE.TorusGeometry(0.062, 0.014, 8, 18));
    for (const side of [-1, 1]) {
      for (const ox of [-0.078, 0.078]) {
        const ring = new THREE.Mesh(ringGeo, headMat);
        ring.position.set(side * (halfW * 0.62) + ox, hlY, hlZ - 0.12);
        bodyGroup.add(ring);
      }
    }
  } else {
    for (const side of [-1, 1]) {
      const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.06, 0.18)), headMat);
      blade.position.set(side * (halfW * 0.66), hlY, hlZ);
      blade.rotation.y = side * -0.22;
      bodyGroup.add(blade);
    }
  }

  // 9. Signature Taillights (Quad Circular Torus Rings OR Full-Width Bar + Outer Pods)
  if (profile.quadRingTaillights) {
    const ringGeo = trackGeo(new THREE.TorusGeometry(0.082, 0.024, 10, 20));
    for (const side of [-1, 1]) {
      for (const k of [0, 1]) {
        const ring = new THREE.Mesh(ringGeo, brakeMat);
        ring.position.set(side * (totalWidth * 0.24 + k * 0.2), 0.56, halfL - 0.02);
        bodyGroup.add(ring);
      }
    }
  } else {
    const tailBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(totalWidth * 0.84, 0.055, 0.09)),
      brakeMat
    );
    tailBar.position.set(0, 0.57, halfL - 0.02);
    bodyGroup.add(tailBar);
    const podGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.095, 0.11));
    for (const side of [-1, 1]) {
      const pod = new THREE.Mesh(podGeo, brakeMat);
      pod.position.set(side * (totalWidth * 0.33), 0.57, halfL - 0.01);
      bodyGroup.add(pod);
    }
  }

  // 10. Quad Chrome Exhaust Tips + F1 Center Rain Brake Light
  const exhaustXs = [-0.36, -0.22, 0.22, 0.36];
  const tipGeo = trackGeo(new THREE.CylinderGeometry(0.062, 0.068, 0.2, 14));
  tipGeo.rotateX(Math.PI / 2);
  for (const ex of exhaustXs) {
    const tip = new THREE.Mesh(tipGeo, chromeMat);
    tip.position.set(ex, 0.28, halfL - 0.02);
    bodyGroup.add(tip);
  }
  const rainLight = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.11, 0.085, 0.06)),
    brakeMat
  );
  rainLight.position.set(0, 0.24, halfL + 0.03);
  bodyGroup.add(rainLight);

  // 10.2 Sculpted Wheel-Arch Flares, Front Tow-Hook & Side Door Aero Crease Blades
  const flareGeo = trackGeo(new THREE.TorusGeometry(profile.wheelRadius * 1.14, 0.042, 8, 22, Math.PI));
  flareGeo.rotateY(Math.PI / 2);
  const wheelZFront = -L * 0.3;
  const wheelZRear = L * 0.295;
  for (const side of [-1, 1]) {
    const fFlare = new THREE.Mesh(flareGeo, profile.widebody ? carbonMat : paintMat);
    fFlare.position.set(side * (halfW * 0.96), profile.wheelRadius + 0.01, wheelZFront);
    const rFlare = new THREE.Mesh(flareGeo, profile.widebody ? carbonMat : paintMat);
    rFlare.position.set(side * (halfW * 0.97), profile.wheelRadius * 1.03 + 0.01, wheelZRear);
    bodyGroup.add(fFlare, rFlare);

    const doorBlade = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.04, 0.055, L * 0.32)),
      carbonMat
    );
    doorBlade.position.set(side * (halfW * 0.95), 0.34, 0.04);
    doorBlade.rotation.z = side * -0.18;
    bodyGroup.add(doorBlade);
  }
  const towHook = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.048, 0.012, 6, 14)),
    accentMat
  );
  towHook.rotation.x = Math.PI / 2;
  towHook.position.set(halfW * 0.42, 0.19, -halfL - 0.01);
  bodyGroup.add(towHook);

  // 10.5 Optional Neon Underglow Strip & GOD Eclipse X Singularity Details
  if (v.underglowColor) {
    const ugMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(v.underglowColor),
        transparent: true,
        opacity: v.isGodCar ? 0.85 : 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    const ugPlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(totalWidth * 1.18, L * 1.06)),
      ugMat
    );
    ugPlane.rotation.x = -Math.PI / 2;
    ugPlane.position.y = 0.07;
    bodyGroup.add(ugPlane);

    const railGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.032, L * 0.66));
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(railGeo, ugMat);
      rail.position.set(side * (halfW * 0.94), 0.15, 0);
      bodyGroup.add(rail);
    }
  }

  if (v.isGodCar) {
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        metalness: 0.98,
        roughness: 0.12,
        emissive: 0x991b1b,
        emissiveIntensity: 0.25,
      })
    );
    const plasmaMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0xff1e1e })
    );

    // Twin sculpted hood plasma spine rails
    for (const sx of [-0.26, 0.26]) {
      const spine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.035, 0.032, L * 0.42)), plasmaMat);
      spine.position.set(sx, H * 0.56, -halfL * 0.45);
      spine.rotation.x = 0.14;
      bodyGroup.add(spine);
    }
    // Gold & crimson splitter fangs
    for (const side of [-1, 1]) {
      const fang = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.12, 0.65)), goldMat);
      fang.position.set(side * (halfW * 0.88), 0.24, -halfL + 0.15);
      fang.rotation.y = side * -0.18;
      bodyGroup.add(fang);

      // Floating rear halo aero fins
      const haloFin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.36, 1.05)), goldMat);
      haloFin.position.set(side * (halfW * 0.98), H * 0.72, halfL * 0.55);
      haloFin.rotation.z = side * -0.26;
      bodyGroup.add(haloFin);

      const haloGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.052, 0.045, 0.98)), plasmaMat);
      haloGlow.position.set(side * (halfW * 1.02), H * 0.86, halfL * 0.55);
      haloGlow.rotation.z = side * -0.26;
      bodyGroup.add(haloGlow);
    }
    // Glowing crimson cockpit canopy rim arch
    const visorArch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(totalWidth * 0.36, 0.024, 8, 28, Math.PI)), plasmaMat);
    visorArch.position.set(0, H * 0.66, profile.cabinOffset - profile.cabinLength * 0.32);
    visorArch.rotation.x = 0.55;
    bodyGroup.add(visorArch);

    // Center sharkfin plasma blade
    const godFin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.38, L * 0.32)), carbonMat);
    godFin.position.set(0, H * 0.94, halfL - 0.82);
    const godFinEdge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.04, L * 0.33)), plasmaMat);
    godFinEdge.position.set(0, H * 1.13, halfL - 0.82);
    bodyGroup.add(godFin, godFinEdge);

    // Twin glowing crimson turbine exhaust rings
    const turbGeo = trackGeo(new THREE.TorusGeometry(0.16, 0.032, 10, 24));
    for (const tx of [-0.34, 0.34]) {
      const turb = new THREE.Mesh(turbGeo, plasmaMat);
      turb.position.set(tx, 0.32, halfL + 0.04);
      bodyGroup.add(turb);
    }
  }

  // 11. Rear Wing (lip / gt / swan / formula dual-plane DRS — supports custom paid selection)
  const effectiveSpoiler = v.spoilerStyle ?? profile.spoiler;
  let activeWing: THREE.Group | null = null;
  if (effectiveSpoiler !== 'none') {
    activeWing = new THREE.Group();
    const spZ = halfL - 0.22;
    const spY = H * 0.82;
    activeWing.position.set(0, spY, spZ);

    if (effectiveSpoiler === 'lip') {
      const lip = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(totalWidth * 0.82, 0.06, 0.24)),
        carbonMat
      );
      lip.rotation.x = -0.3;
      activeWing.add(lip);
    } else if (effectiveSpoiler === 'gt' || effectiveSpoiler === 'swan') {
      const blade = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(totalWidth * 1.06, 0.048, 0.38)),
        carbonMat
      );
      blade.position.y = effectiveSpoiler === 'swan' ? 0.16 : 0.06;
      blade.rotation.x = 0.09;
      blade.castShadow = true;
      activeWing.add(blade);
      for (const side of [-1, 1]) {
        const strut = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.045, 0.34, 0.16)),
          darkTrimMat
        );
        strut.position.set(side * (totalWidth * 0.28), blade.position.y - 0.16, -0.04);
        const ep = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.036, 0.26, 0.44)),
          paintMat
        );
        ep.position.set(side * (totalWidth * 0.53), blade.position.y, 0);
        activeWing.add(strut, ep);
      }
    } else if (effectiveSpoiler === 'formula') {
      const mainP = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(totalWidth, 0.05, 0.4)),
        carbonMat
      );
      mainP.position.y = 0.1;
      const flap = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(totalWidth, 0.038, 0.2)),
        paintMat
      );
      flap.position.set(0, 0.24, 0.09);
      flap.rotation.x = 0.32;
      activeWing.add(mainP, flap);
      for (const side of [-1, 1]) {
        const ep = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.045, 0.58, 0.48)),
          paintMat
        );
        ep.position.set(side * (totalWidth * 0.5), 0, 0.04);
        activeWing.add(ep);
      }
    }
    bodyGroup.add(activeWing);
  }

  // 12. Interior Cockpit: Dash, Rotating Steering Wheel with Amber Top Mark & Digital Cluster
  const dash = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(totalWidth * 0.72, 0.18, 0.36)),
    darkTrimMat
  );
  dash.position.set(0, H * 0.56, profile.cabinOffset - profile.cabinLength * 0.34);
  bodyGroup.add(dash);

  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(-0.24, H * 0.62, profile.cabinOffset - profile.cabinLength * 0.2);
  const swRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.14, 0.022, 8, 20)), darkTrimMat);
  const swCenter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.05, 0.04)), carbonMat);
  const swTopMark = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.024, 0.048, 0.048)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xf59e0b }))
  );
  swTopMark.position.y = 0.14;
  steeringWheel.add(swRim, swCenter, swTopMark);
  bodyGroup.add(steeringWheel);

  const clusterBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.05, 0.02)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }))
  );
  clusterBar.position.set(-0.24, H * 0.65, profile.cabinOffset - profile.cabinLength * 0.31);
  bodyGroup.add(clusterBar);

  // Twin racing bucket seat headrests + subtle roll-cage hoop visible through tinted canopy
  const headrestGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.22, 0.11));
  for (const sx of [-0.26, 0.26]) {
    const hr = new THREE.Mesh(headrestGeo, darkTrimMat);
    hr.position.set(sx, H * 0.68, profile.cabinOffset + profile.cabinLength * 0.1);
    hr.rotation.x = -0.18;
    const accentBand = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.18, 0.032, 0.12)),
      accentMat
    );
    accentBand.position.set(sx, H * 0.72, profile.cabinOffset + profile.cabinLength * 0.1);
    bodyGroup.add(hr, accentBand);
  }
  const cageHoop = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(totalWidth * 0.29, 0.02, 6, 18, Math.PI)),
    secondaryMat
  );
  cageHoop.position.set(0, H * 0.62, profile.cabinOffset + profile.cabinLength * 0.24);
  bodyGroup.add(cageHoop);

  return {
    bodyGroup,
    paintMat,
    headMat,
    brakeMat,
    activeWing,
    steeringWheel,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
