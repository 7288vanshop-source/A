import * as THREE from 'three';
import { buildDetailedCarBody, buildDetailedWheel } from './carGeometryBuilder';
import { CarEntry } from './carTypes';

export interface ShowroomCarBuild {
  group: THREE.Group;
  dispose: () => void;
}

function createShadowTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 256, 20, 128, 256, 120);
  g.addColorStop(0, 'rgba(0,0,0,0.9)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.45)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildShowroomCar(car: CarEntry): ShowroomCarBuild {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const root = new THREE.Group();
  const detailed = buildDetailedCarBody(car);
  root.add(detailed.bodyGroup);

  const v = car.visual;
  const L = v.length;
  const W = v.width;
  const wr = v.bodyStyle === 'proto' ? 0.34 : 0.355;

  // Wheels matched to reference wheel style
  const wheelZFront = -L * 0.3;
  const wheelZRear = L * 0.295;
  const wheelX = W * 0.47;

  const fl = buildDetailedWheel(car, wr, 0.29, geos, mats);
  fl.position.set(-wheelX, wr, wheelZFront);
  fl.rotation.y = -0.16;
  root.add(fl);

  const fr = buildDetailedWheel(car, wr, 0.29, geos, mats);
  fr.position.set(wheelX, wr, wheelZFront);
  fr.rotation.y = -0.16;
  root.add(fr);

  const rl = buildDetailedWheel(car, wr * 1.04, 0.34, geos, mats);
  rl.position.set(-wheelX, wr * 1.04, wheelZRear);
  root.add(rl);

  const rr = buildDetailedWheel(car, wr * 1.04, 0.34, geos, mats);
  rr.position.set(wheelX, wr * 1.04, wheelZRear);
  root.add(rr);

  // Ground contact shadow matching the exact lofted body footprint
  const shTex = createShadowTex();
  texs.push(shTex);
  const shGeo = new THREE.PlaneGeometry(W * 1.58, L * 1.32);
  shGeo.rotateX(-Math.PI / 2);
  const shMat = new THREE.MeshBasicMaterial({
    map: shTex,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
  });
  geos.push(shGeo);
  mats.push(shMat);
  const shadow = new THREE.Mesh(shGeo, shMat);
  shadow.position.y = 0.02;
  root.add(shadow);

  return {
    group: root,
    dispose: () => {
      detailed.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
