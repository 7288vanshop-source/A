import * as THREE from 'three';
import { TrackFrame } from './trackBuilder';
import { RoadSurface, TimeOfDay, TrackBiome, TrackPalette, TrackSpec } from './types';

function makeAniso(
  tex: THREE.CanvasTexture,
  maxAniso: number,
  isColor: boolean
): THREE.CanvasTexture {
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.max(1, Math.min(8, maxAniso));
  tex.needsUpdate = true;
  return tex;
}

export function createRichSkyDomeTexture(
  palette: TrackPalette,
  timeOfDay: TimeOfDay,
  biome: TrackBiome
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, palette.skyTop);
  g.addColorStop(0.46, palette.skyBottom);
  g.addColorStop(0.68, palette.fog);
  g.addColorStop(1, palette.terrain);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);

  // Atmospheric horizon scatter band
  const band = ctx.createLinearGradient(0, 210, 0, 345);
  band.addColorStop(0, 'rgba(255,255,255,0)');
  band.addColorStop(0.5, `${palette.sun}55`);
  band.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, 210, 1024, 135);

  if (timeOfDay === 'night' || timeOfDay === 'dusk') {
    // Rich starfield
    for (let i = 0; i < 420; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 240;
      const sz = Math.random() > 0.9 ? 2.4 : 1.3;
      ctx.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.72})`;
      ctx.fillRect(x, y, sz, sz);
    }
    // Subtle aurora / neon haze ribbon on futuristic or industrial dusk/night
    if (biome === 'futuristic' || biome === 'industrial' || biome === 'marina') {
      for (let k = 0; k < 4; k++) {
        const yBase = 95 + k * 28;
        const ag = ctx.createLinearGradient(0, yBase - 25, 0, yBase + 25);
        const col = k % 2 === 0 ? palette.accent : palette.secondaryAccent;
        ag.addColorStop(0, 'rgba(0,0,0,0)');
        ag.addColorStop(0.5, `${col}30`);
        ag.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ag;
        ctx.fillRect(0, yBase - 25, 1024, 50);
      }
    }
  }

  // Layered volumetric clouds with lit tops and shadowed bases
  const cloudCount = biome === 'volcanic' ? 38 : 48;
  for (let i = 0; i < cloudCount; i++) {
    const cx = Math.random() * 1024;
    const cy = 92 + Math.random() * 185;
    const rw = 55 + Math.random() * 140;
    const rh = 16 + Math.random() * 28;
    const opacity =
      timeOfDay === 'night' ? 0.14 : timeOfDay === 'sunset' || timeOfDay === 'dusk' ? 0.34 : 0.38;

    const cg = ctx.createRadialGradient(cx, cy - rh * 0.25, 6, cx, cy, rw);
    if (biome === 'volcanic') {
      cg.addColorStop(0, `rgba(251,146,60,${opacity * 0.8})`);
      cg.addColorStop(0.5, `rgba(68,64,60,${opacity})`);
      cg.addColorStop(1, 'rgba(28,25,23,0)');
    } else if (timeOfDay === 'sunset' || timeOfDay === 'dusk') {
      cg.addColorStop(0, `rgba(254,243,199,${opacity})`);
      cg.addColorStop(0.55, `rgba(251,146,60,${opacity * 0.55})`);
      cg.addColorStop(1, 'rgba(251,146,60,0)');
    } else {
      cg.addColorStop(0, `rgba(255,255,255,${opacity})`);
      cg.addColorStop(0.65, `rgba(226,232,240,${opacity * 0.45})`);
      cg.addColorStop(1, 'rgba(255,255,255,0)');
    }
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createBiomeTerrainTexture(
  biome: TrackBiome,
  baseHex: string,
  maxAniso: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  if (biome === 'desert' || biome === 'savanna') {
    // Sedimentary wind ripples & dry brush patches
    for (let y = 0; y < 512; y += 16) {
      ctx.fillStyle =
        y % 32 === 0 ? 'rgba(254,240,138,0.065)' : 'rgba(124,45,18,0.09)';
      ctx.fillRect(0, y, 512, 8);
    }
    for (let i = 0; i < 4200; i++) {
      ctx.fillStyle =
        Math.random() > 0.5 ? 'rgba(253,230,138,0.08)' : 'rgba(92,42,16,0.1)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 4, 3);
    }
  } else if (biome === 'volcanic') {
    // Dark basalt plates with glowing magma hairline cracks
    for (let i = 0; i < 24; i++) {
      ctx.strokeStyle =
        i % 3 === 0 ? 'rgba(249,115,22,0.42)' : 'rgba(234,88,12,0.22)';
      ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
      ctx.beginPath();
      let x = Math.random() * 512;
      let y = Math.random() * 512;
      ctx.moveTo(x, y);
      for (let s = 0; s < 7; s++) {
        x += (Math.random() - 0.5) * 90;
        y += (Math.random() - 0.5) * 90;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else if (biome === 'alpine') {
    // Crisp snowdrifts & granite speckles
    for (let i = 0; i < 3600; i++) {
      ctx.fillStyle =
        Math.random() > 0.4 ? 'rgba(255,255,255,0.12)' : 'rgba(71,85,105,0.1)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 5, 5);
    }
  } else if (biome === 'coastal' || biome === 'bay') {
    // Lush sunlit meadow patches
    for (let i = 0; i < 40; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 20 + Math.random() * 60;
      const rg = ctx.createRadialGradient(x, y, 2, x, y, r);
      rg.addColorStop(
        0,
        i % 2 === 0 ? 'rgba(34,197,94,0.16)' : 'rgba(20,83,45,0.18)'
      );
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  } else {
    // Architectural stone / dockyard / futuristic tile grid
    ctx.strokeStyle =
      biome === 'futuristic' ? 'rgba(56,189,248,0.18)' : 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
  }

  const tex = makeAniso(new THREE.CanvasTexture(c), maxAniso, true);
  tex.repeat.set(34, 34);
  return tex;
}

export function createAnimatedWaterTexture(
  biome: TrackBiome,
  baseHex: string,
  maxAniso: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const isLava = biome === 'volcanic';

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  if (isLava) {
    // Molten glowing rivers with cooled dark slag islands
    for (let i = 0; i < 60; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 18 + Math.random() * 55;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      if (i % 2 === 0) {
        g.addColorStop(0, 'rgba(254,240,138,0.65)');
        g.addColorStop(0.45, 'rgba(249,115,22,0.5)');
        g.addColorStop(1, 'rgba(154,52,18,0)');
      } else {
        g.addColorStop(0, 'rgba(28,25,23,0.75)');
        g.addColorStop(1, 'rgba(28,25,23,0)');
      }
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  } else {
    // Shimmering wave crests & sunlight glints
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const w = 28 + Math.random() * 68;
      ctx.fillStyle =
        i % 4 === 0 ? 'rgba(224,242,254,0.22)' : 'rgba(255,255,255,0.1)';
      ctx.fillRect(x, y, w, 3);
    }
  }

  const tex = makeAniso(new THREE.CanvasTexture(c), maxAniso, true);
  tex.repeat.set(20, 20);
  return tex;
}

export function createDetailedRoadTexture(
  palette: TrackPalette,
  surface: RoadSurface,
  maxAniso: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = palette.road;
  ctx.fillRect(0, 0, 512, 512);

  // Rich aggregate speckle + weathered asphalt grain
  for (let i = 0; i < 9500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const bright = Math.random() > 0.46;
    if (surface === 'frost-asphalt') {
      ctx.fillStyle = bright ? 'rgba(224,242,254,0.11)' : 'rgba(15,23,42,0.11)';
    } else if (surface === 'dirt-packed') {
      ctx.fillStyle = bright ? 'rgba(254,215,170,0.13)' : 'rgba(69,36,12,0.14)';
    } else if (surface === 'basalt') {
      ctx.fillStyle = bright ? 'rgba(251,146,60,0.065)' : 'rgba(0,0,0,0.2)';
    } else {
      ctx.fillStyle = bright ? 'rgba(255,255,255,0.075)' : 'rgba(0,0,0,0.12)';
    }
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle composite cyber-grid / expansion seams
  if (surface === 'composite') {
    ctx.strokeStyle = 'rgba(56,189,248,0.28)';
    ctx.lineWidth = 2;
    for (let y = 0; y < 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(192,132,252,0.2)';
    ctx.strokeRect(20, 0, 472, 512);
  }

  // Tire wear rubber tracks
  for (const cx of [126, 386]) {
    const g = ctx.createLinearGradient(cx - 56, 0, cx + 56, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, 'rgba(0,0,0,0.24)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - 56, 0, 112, 512);
  }

  // Crisp edge lines & painted rumble strips
  ctx.fillStyle = surface === 'dirt-packed' ? 'rgba(254,243,199,0.68)' : 'rgba(248,250,252,0.92)';
  ctx.fillRect(24, 0, 10, 512);
  ctx.fillRect(478, 0, 10, 512);

  // Double glowing/accent center divider
  ctx.fillStyle = surface === 'dirt-packed' ? '#fde68a' : palette.accent;
  ctx.fillRect(246, 0, 6, 512);
  ctx.fillRect(260, 0, 6, 512);

  // Crisp dashed racing lane markers
  ctx.fillStyle = surface === 'dirt-packed' ? 'rgba(254,243,199,0.45)' : 'rgba(255,255,255,0.72)';
  for (let y = 16; y < 512; y += 84) {
    ctx.fillRect(138, y, 6, 44);
    ctx.fillRect(368, y, 6, 44);
  }

  return makeAniso(new THREE.CanvasTexture(c), maxAniso, true);
}

export interface UpgradedSceneryHandle {
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

/**
 * High-craft scenic upgrade pack applied to ALL tracks EXCEPT track 1 (neo-tokyo-expressway).
 * Adds 360° horizon mountains/skylines, spectator grandstands, trackside lighting masts,
 * sun halo corona, multi-part biome landmarks, rotating animations, and ambient particles.
 */
export function buildEnhancedTrackScenery(
  track: TrackSpec,
  frames: TrackFrame[],
  center: THREE.Vector3,
  spanW: number,
  group: THREE.Group,
  maxAniso: number
): UpgradedSceneryHandle {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const tMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const tTex = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  const b = track.biome;
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const animHooks: Array<(dt: number, elapsed: number) => void> = [];

  const makeInstanced = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    count: number,
    place: (i: number) => boolean
  ) => {
    const im = new THREE.InstancedMesh(tGeo(geo), tMat(mat), count);
    let placed = 0;
    for (let i = 0; i < count; i++) {
      if (!place(i)) continue;
      dummy.updateMatrix();
      im.setMatrixAt(placed, dummy.matrix);
      im.setColorAt(placed, col);
      placed++;
    }
    im.count = placed;
    im.computeBoundingSphere();
    group.add(im);
    return im;
  };

  // --- 1. Dramatic Sun / Moon Halo Corona ---
  const celestDist = 680;
  const celestHeight =
    track.timeOfDay === 'day'
      ? 320
      : track.timeOfDay === 'morning'
        ? 210
        : track.timeOfDay === 'night'
          ? 260
          : 120;
  const sunPos = new THREE.Vector3(
    center.x - celestDist * 0.6,
    celestHeight,
    center.z - celestDist * 0.72
  );
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 256;
  haloCanvas.height = 256;
  const hctx = haloCanvas.getContext('2d')!;
  const hg = hctx.createRadialGradient(128, 128, 10, 128, 128, 126);
  hg.addColorStop(0, `${track.palette.sun}cc`);
  hg.addColorStop(0.35, `${track.palette.accent}44`);
  hg.addColorStop(1, 'rgba(0,0,0,0)');
  hctx.fillStyle = hg;
  hctx.fillRect(0, 0, 256, 256);
  const haloTex = tTex(new THREE.CanvasTexture(haloCanvas));
  haloTex.colorSpace = THREE.SRGBColorSpace;
  const halo = new THREE.Mesh(
    tGeo(new THREE.PlaneGeometry(340, 340)),
    tMat(
      new THREE.MeshBasicMaterial({
        map: haloTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        side: THREE.DoubleSide,
      })
    )
  );
  halo.position.copy(sunPos);
  halo.lookAt(center);
  group.add(halo);

  // --- 2. 360° Encircling Distant Horizon Ring (Mountains / Mesas / Skyline) ---
  const ringCount = 34;
  const ringRadius = 620;
  const horizonGeo =
    b === 'desert' || b === 'savanna'
      ? new THREE.CylinderGeometry(0.65, 1.0, 1, 7)
      : b === 'marina' || b === 'futuristic' || b === 'industrial'
        ? new THREE.BoxGeometry(1, 1, 1)
        : new THREE.ConeGeometry(1, 1, 6);
  const horizonMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.85,
    metalness: b === 'futuristic' || b === 'marina' ? 0.35 : 0.05,
  });
  makeInstanced(horizonGeo, horizonMat, ringCount, (i) => {
    const ang = (i / ringCount) * Math.PI * 2;
    const dist = ringRadius + (i % 3) * 55;
    const h =
      b === 'alpine'
        ? 145 + (i % 5) * 48
        : b === 'volcanic'
          ? 120 + (i % 4) * 50
          : b === 'futuristic'
            ? 150 + (i % 6) * 45
            : b === 'desert'
              ? 88 + (i % 4) * 32
              : 76 + (i % 4) * 28;
    const w = b === 'marina' || b === 'futuristic' || b === 'industrial' ? 42 + (i % 3) * 18 : 95 + (i % 4) * 32;
    dummy.position.set(
      center.x + Math.cos(ang) * dist,
      track.terrainHeight + h * 0.44,
      center.z + Math.sin(ang) * dist
    );
    dummy.rotation.set(0, ang + (i % 3) * 0.25, 0);
    dummy.scale.set(w, h, w);
    if (b === 'alpine') col.setHex(i % 2 === 0 ? 0xcbd5e1 : 0x94a3b8);
    else if (b === 'desert') col.setHex(i % 2 === 0 ? 0xb4532a : 0x9a3412);
    else if (b === 'volcanic') col.setHex(i % 2 === 0 ? 0x292524 : 0x1c1917);
    else if (b === 'coastal' || b === 'bay') col.setHex(i % 2 === 0 ? 0x2e6f56 : 0x3b7a6c);
    else if (b === 'savanna') col.setHex(i % 2 === 0 ? 0x854d0e : 0xa16207);
    else col.setHex(i % 2 === 0 ? 0x1e293b : 0x334155);
    return true;
  });

  // --- 3. Twin Multi-Tiered Spectator Grandstands at Start/Finish ---
  const sf = frames[0];
  const sfBasis = new THREE.Matrix4().makeBasis(sf.right, sf.up, sf.tan.clone().negate());
  const standMat = tMat(
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55, metalness: 0.45 })
  );
  const roofMat = tMat(
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.35, metalness: 0.3 })
  );
  const accentStripMat = tMat(
    new THREE.MeshBasicMaterial({ color: track.palette.accent })
  );
  const seatMat = tMat(
    new THREE.MeshStandardMaterial({ color: track.palette.secondaryAccent, roughness: 0.65 })
  );

  for (const side of [-1, 1]) {
    const stand = new THREE.Group();
    stand.position
      .copy(sf.pos)
      .addScaledVector(sf.right, side * (spanW + 9.5))
      .addScaledVector(sf.up, -0.5);
    stand.quaternion.setFromRotationMatrix(sfBasis);

    const base = new THREE.Mesh(tGeo(new THREE.BoxGeometry(10, 4.5, 42)), standMat);
    base.position.y = 2.25;
    stand.add(base);

    for (let t = 0; t < 3; t++) {
      const tier = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.6, 1.4, 38)), seatMat);
      tier.position.set(side * (t * 2.2 - 1.5), 5.1 + t * 1.4, 0);
      stand.add(tier);
    }

    const canopy = new THREE.Mesh(tGeo(new THREE.BoxGeometry(13.5, 0.7, 44)), roofMat);
    canopy.position.set(-side * 0.5, 11.4, 0);
    canopy.rotation.z = side * 0.14;
    stand.add(canopy);

    const fascia = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.45, 0.9, 44)), accentStripMat);
    fascia.position.set(-side * 7.1, 11.1, 0);
    stand.add(fascia);

    for (const pz of [-18, 0, 18]) {
      const post = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.35, 0.45, 11, 8)), standMat);
      post.position.set(side * 4.5, 5.5, pz);
      stand.add(post);
    }
    group.add(stand);
  }

  // --- 4. Trackside Curved Lighting Masts & Glowing Lamps Around Full Loop ---
  const lampCount = Math.floor(frames.length / 10);
  const poleMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.4, metalness: 0.75 });
  const lampGlowMat = new THREE.MeshBasicMaterial({
    color: track.timeOfDay === 'day' ? '#ffffff' : track.palette.accent,
  });

  makeInstanced(new THREE.CylinderGeometry(0.18, 0.28, 10.5, 6), poleMat, lampCount * 2, (idx) => {
    const i = Math.floor(idx / 2) * 10;
    const f = frames[i % frames.length];
    if (f.isTunnel) return false;
    const side = idx % 2 === 0 ? -1 : 1;
    dummy.position
      .copy(f.pos)
      .addScaledVector(f.right, side * (spanW + 0.9))
      .addScaledVector(f.up, 5.1);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    col.setHex(0x64748b);
    return true;
  });

  makeInstanced(new THREE.BoxGeometry(2.8, 0.36, 0.9), lampGlowMat, lampCount * 2, (idx) => {
    const i = Math.floor(idx / 2) * 10;
    const f = frames[i % frames.length];
    if (f.isTunnel) return false;
    const side = idx % 2 === 0 ? -1 : 1;
    dummy.position
      .copy(f.pos)
      .addScaledVector(f.right, side * (spanW - 0.35))
      .addScaledVector(f.up, 10.35);
    const rot = new THREE.Matrix4().makeBasis(f.right, f.up, f.tan.clone().negate());
    dummy.rotation.setFromRotationMatrix(rot);
    dummy.scale.set(1, 1, 1);
    col.set(track.timeOfDay === 'day' ? '#fef3c7' : track.palette.accent);
    return true;
  });

  // --- 5. Signature Multi-Part Biome Landmarks & Living World ---
  if (b === 'coastal') {
    // Tall red-and-white Lighthouse with sweeping rotating light beam!
    const lhPos = new THREE.Vector3(center.x + 180, track.terrainHeight, center.z - 220);
    const lhGroup = new THREE.Group();
    lhGroup.position.copy(lhPos);
    const lhMatW = tMat(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 }));
    const lhMatR = tMat(new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.42 }));
    for (let s = 0; s < 5; s++) {
      const seg = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(3.8 - s * 0.4, 4.2 - s * 0.4, 9.5, 14)),
        s % 2 === 0 ? lhMatW : lhMatR
      );
      seg.position.y = 4.75 + s * 9.5;
      lhGroup.add(seg);
    }
    const lantern = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(2.5, 2.5, 5, 12)),
      tMat(new THREE.MeshBasicMaterial({ color: '#fef08a' }))
    );
    lantern.position.y = 50;
    lhGroup.add(lantern);
    const beamPivot = new THREE.Group();
    beamPivot.position.y = 50;
    const beamGeo = tGeo(new THREE.ConeGeometry(16, 130, 12, 1, true));
    beamGeo.rotateZ(Math.PI / 2);
    beamGeo.translate(65, 0, 0);
    const beamMat = tMat(
      new THREE.MeshBasicMaterial({
        color: '#fef08a',
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    beamPivot.add(new THREE.Mesh(beamGeo, beamMat));
    lhGroup.add(beamPivot);
    group.add(lhGroup);
    animHooks.push((_dt, elapsed) => {
      beamPivot.rotation.y = elapsed * 0.75;
    });

    // Mediterranean terracotta villas
    makeInstanced(
      new THREE.BoxGeometry(10, 9, 12),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72 }),
      38,
      (i) => {
        const f = frames[(i * 13 + 7) % frames.length];
        if (f.isBridge) return false;
        const side = i % 2 === 0 ? 1 : -1;
        dummy.position
          .copy(f.pos)
          .addScaledVector(f.right, side * (spanW + 24 + (i % 4) * 10));
        dummy.position.y = track.terrainHeight + 4.5;
        dummy.rotation.set(0, (i * 0.8) % Math.PI, 0);
        dummy.scale.set(1, 0.85 + (i % 3) * 0.25, 1);
        col.setHex(i % 3 === 0 ? 0xfef3c7 : i % 3 === 1 ? 0xfde68a : 0xf8fafc);
        return true;
      }
    );
    makeInstanced(
      new THREE.ConeGeometry(8.5, 4.2, 4),
      new THREE.MeshStandardMaterial({ color: '#c2410c', roughness: 0.78 }),
      38,
      (i) => {
        const f = frames[(i * 13 + 7) % frames.length];
        if (f.isBridge) return false;
        const side = i % 2 === 0 ? 1 : -1;
        const sy = 0.85 + (i % 3) * 0.25;
        dummy.position
          .copy(f.pos)
          .addScaledVector(f.right, side * (spanW + 24 + (i % 4) * 10));
        dummy.position.y = track.terrainHeight + 9 * sy + 2.0;
        dummy.rotation.set(0, (i * 0.8) % Math.PI + Math.PI * 0.25, 0);
        dummy.scale.set(1, 1, 1);
        col.setHex(i % 2 === 0 ? 0xc2410c : 0x9a3412);
        return true;
      }
    );

    // Floating white sailboats on turquoise sea
    const boats: THREE.Group[] = [];
    const hullMat = tMat(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25 }));
    const sailMat = tMat(new THREE.MeshStandardMaterial({ color: '#fffbeb', side: THREE.DoubleSide, roughness: 0.45 }));
    for (let i = 0; i < 12; i++) {
      const bt = new THREE.Group();
      const hull = new THREE.Mesh(tGeo(new THREE.BoxGeometry(4.2, 1.8, 12)), hullMat);
      bt.add(hull);
      const sail = new THREE.Mesh(tGeo(new THREE.ConeGeometry(3.8, 14, 3)), sailMat);
      sail.position.set(0, 8, -0.5);
      sail.scale.set(0.2, 1, 1.2);
      bt.add(sail);
      const ang = (i / 12) * Math.PI * 2;
      const rad = 285 + (i % 3) * 65;
      bt.position.set(center.x + Math.cos(ang) * rad, track.waterLevel + 0.9, center.z + Math.sin(ang) * rad);
      bt.rotation.y = ang;
      group.add(bt);
      boats.push(bt);
    }
    animHooks.push((_dt, elapsed) => {
      boats.forEach((bt, i) => {
        bt.position.y = track.waterLevel + 0.9 + Math.sin(elapsed * 1.4 + i) * 0.35;
        bt.rotation.z = Math.sin(elapsed * 1.1 + i) * 0.06;
      });
    });
  } else if (b === 'desert') {
    // Giant natural Red Rock Canyon sandstone arches spanning beside/over road!
    const archMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#b4532a', roughness: 0.92, metalness: 0.04 })
    );
    for (const frac of [0.16, 0.48, 0.82]) {
      const f = frames[Math.floor(frac * frames.length)];
      const arch = new THREE.Mesh(
        tGeo(new THREE.TorusGeometry(spanW + 18, 6.2, 7, 16, Math.PI)),
        archMat
      );
      arch.position.copy(f.pos).addScaledVector(f.up, -1);
      arch.quaternion.setFromRotationMatrix(
        new THREE.Matrix4().makeBasis(f.right, f.up, f.tan.clone().negate())
      );
      group.add(arch);
    }
    // Stratified flat-top mesas
    makeInstanced(
      new THREE.CylinderGeometry(10, 14, 24, 7),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.94 }),
      36,
      (i) => {
        const f = frames[(i * 14 + 5) % frames.length];
        const side = i % 2 === 0 ? 1 : -1;
        const h = 1 + (i % 4) * 0.55;
        dummy.position
          .copy(f.pos)
          .addScaledVector(f.right, side * (spanW + 42 + (i % 4) * 24));
        dummy.position.y = track.terrainHeight + 12 * h;
        dummy.rotation.set(0, i * 0.7, 0);
        dummy.scale.set(1.2 + (i % 3) * 0.5, h, 1 + (i % 2) * 0.45);
        col.setHex(i % 3 === 0 ? 0xc2410c : i % 3 === 1 ? 0x9a3412 : 0xd97706);
        return true;
      }
    );
    // Saguaro cacti
    makeInstanced(
      new THREE.CylinderGeometry(0.45, 0.55, 7, 6),
      new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.88 }),
      60,
      (i) => {
        const f = frames[(i * 8 + 2) % frames.length];
        const side = i % 2 === 0 ? 1 : -1;
        dummy.position
          .copy(f.pos)
          .addScaledVector(f.right, side * (spanW + 10 + (i % 4) * 8));
        dummy.position.y = track.terrainHeight + 3.5;
        dummy.rotation.set(0, i * 1.2, 0);
        dummy.scale.set(1, 0.8 + (i % 3) * 0.35, 1);
        col.setHex(i % 2 === 0 ? 0x166534 : 0x15803d);
        return true;
      }
    );
  } else if (b === 'alpine') {
    // Iconic monumental Matterhorn Pyramid Peak overlooking the entire pass!
    const peakGroup = new THREE.Group();
    peakGroup.position.set(center.x + 120, track.terrainHeight - 10, center.z - 420);
    const rockPeak = new THREE.Mesh(
      tGeo(new THREE.ConeGeometry(135, 290, 5)),
      tMat(new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.92 }))
    );
    rockPeak.position.y = 145;
    rockPeak.rotation.y = 0.4;
    peakGroup.add(rockPeak);
    const snowCap = new THREE.Mesh(
      tGeo(new THREE.ConeGeometry(78, 168, 5)),
      tMat(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.65 }))
    );
    snowCap.position.y = 208;
    snowCap.rotation.y = 0.4;
    peakGroup.add(snowCap);
    group.add(peakGroup);

    // Multi-tiered snow-dusted pine forest
    for (let tier = 0; tier < 3; tier++) {
      makeInstanced(
        new THREE.ConeGeometry(4.4 - tier * 1.1, 6.2, 7),
        new THREE.MeshStandardMaterial({ color: tier === 2 ? '#e2e8f0' : '#ffffff', roughness: 0.8 }),
        68,
        (i) => {
          const f = frames[(i * 7 + 4) % frames.length];
          if (f.isBridge) return false;
          const side = i % 2 === 0 ? 1 : -1;
          const s = 0.85 + (i % 3) * 0.3;
          dummy.position
            .copy(f.pos)
            .addScaledVector(f.right, side * (spanW + 10 + (i % 4) * 9));
          dummy.position.y = track.terrainHeight + (4.5 + tier * 3.8) * s;
          dummy.rotation.set(0, i * 1.1, 0);
          dummy.scale.set(s, s, s);
          col.setHex(tier === 2 ? 0xe2e8f0 : i % 2 === 0 ? 0x14532d : 0x166534);
          return true;
        }
      );
    }

    // Swiss timber chalets with glowing amber windows
    makeInstanced(
      new THREE.BoxGeometry(9, 6.5, 11),
      new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.82 }),
      20,
      (i) => {
        const f = frames[(i * 24 + 9) % frames.length];
        if (f.isBridge || f.isTunnel) return false;
        const side = i % 2 === 0 ? -1 : 1;
        dummy.position
          .copy(f.pos)
          .addScaledVector(f.right, side * (spanW + 20));
        dummy.position.y = track.terrainHeight + 3.25;
        dummy.rotation.set(0, i * 0.6, 0);
        dummy.scale.set(1, 1, 1);
        col.setHex(0x92400e);
        return true;
      }
    );
  } else if (b === 'marina') {
    // Rotating illuminated Harbor Ferris Wheel landmark!
    const fwGroup = new THREE.Group();
    fwGroup.position.set(center.x + 250, track.terrainHeight + 52, center.z - 80);
    const wheelRing = new THREE.Group();
    wheelRing.add(
      new THREE.Mesh(
        tGeo(new THREE.TorusGeometry(42, 1.4, 8, 32)),
        tMat(new THREE.MeshBasicMaterial({ color: '#fbbf24' }))
      )
    );
    const podMat = tMat(new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const pod = new THREE.Mesh(tGeo(new THREE.BoxGeometry(3.2, 3.2, 3.2)), podMat);
      pod.position.set(Math.cos(ang) * 42, Math.sin(ang) * 42, 0);
      wheelRing.add(pod);
      const spoke = new THREE.Mesh(
        tGeo(new THREE.BoxGeometry(0.45, 84, 0.45)),
        tMat(new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.7 }))
      );
      spoke.rotation.z = ang;
      wheelRing.add(spoke);
    }
    fwGroup.add(wheelRing);
    for (const lx of [-18, 18]) {
      const leg = new THREE.Mesh(
        tGeo(new THREE.CylinderGeometry(1.4, 2.2, 62, 8)),
        tMat(new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.6 }))
      );
      leg.position.set(lx, -26, 0);
      leg.rotation.z = lx > 0 ? 0.28 : -0.28;
      fwGroup.add(leg);
    }
    group.add(fwGroup);
    animHooks.push((_dt, elapsed) => {
      wheelRing.rotation.z = elapsed * 0.22;
    });

    // Luxury multi-deck yachts floating in twilight marina
    const yachts: THREE.Group[] = [];
    const hullM = tMat(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.2, metalness: 0.3 }));
    const deckGlow = tMat(new THREE.MeshBasicMaterial({ color: '#fde68a' }));
    for (let i = 0; i < 14; i++) {
      const yg = new THREE.Group();
      yg.add(new THREE.Mesh(tGeo(new THREE.BoxGeometry(7, 2.6, 22)), hullM));
      const d2 = new THREE.Mesh(tGeo(new THREE.BoxGeometry(5.2, 2.2, 13)), hullM);
      d2.position.y = 2.4;
      yg.add(d2);
      const strip = new THREE.Mesh(tGeo(new THREE.BoxGeometry(5.4, 0.45, 11)), deckGlow);
      strip.position.y = 2.3;
      yg.add(strip);
      const ang = (i / 14) * Math.PI * 2;
      const r = 215 + (i % 3) * 58;
      yg.position.set(center.x + Math.cos(ang) * r, track.waterLevel + 1.2, center.z + Math.sin(ang) * r);
      yg.rotation.y = ang + Math.PI * 0.5;
      group.add(yg);
      yachts.push(yg);
    }
    animHooks.push((_dt, elapsed) => {
      yachts.forEach((y, i) => {
        y.position.y = track.waterLevel + 1.2 + Math.sin(elapsed * 1.2 + i) * 0.25;
      });
    });
  } else if (b === 'volcanic') {
    // Towering erupting volcano cone with glowing molten caldera
    const volGroup = new THREE.Group();
    volGroup.position.set(center.x - 160, track.terrainHeight - 5, center.z - 400);
    const cone = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(38, 165, 220, 12)),
      tMat(new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.96 }))
    );
    cone.position.y = 110;
    volGroup.add(cone);
    const caldera = new THREE.Mesh(
      tGeo(new THREE.CircleGeometry(37, 16)),
      tMat(new THREE.MeshBasicMaterial({ color: '#fb923c' }))
    );
    caldera.rotation.x = -Math.PI / 2;
    caldera.position.y = 218;
    volGroup.add(caldera);
    const glowCone = new THREE.Mesh(
      tGeo(new THREE.ConeGeometry(85, 140, 12, 1, true)),
      tMat(
        new THREE.MeshBasicMaterial({
          color: '#f97316',
          transparent: true,
          opacity: 0.18,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      )
    );
    glowCone.position.y = 285;
    volGroup.add(glowCone);
    group.add(volGroup);
    animHooks.push((_dt, elapsed) => {
      (glowCone.material as THREE.MeshBasicMaterial).opacity =
        0.15 + Math.sin(elapsed * 2.5) * 0.06;
    });

    // Jagged obsidian basalt spires with glowing magma veins
    makeInstanced(
      new THREE.ConeGeometry(5.5, 34, 5),
      new THREE.MeshStandardMaterial({ color: '#292524', roughness: 0.85, metalness: 0.25 }),
      48,
      (i) => {
        const f = frames[(i * 10 + 3) % frames.length];
        const side = i % 2 === 0 ? 1 : -1;
        dummy.position
          .copy(f.pos)
          .addScaledVector(f.right, side * (spanW + 16 + (i % 4) * 12));
        dummy.position.y = track.terrainHeight + 13;
        dummy.rotation.set((i % 3) * 0.12 - 0.1, i * 1.1, (i % 2 === 0 ? 1 : -1) * 0.14);
        dummy.scale.set(0.8 + (i % 3) * 0.45, 0.7 + (i % 4) * 0.45, 0.8 + (i % 3) * 0.45);
        col.setHex(i % 4 === 0 ? 0x44403c : 0x1c1917);
        return true;
      }
    );
  } else if (b === 'bay') {
    // Tall Golden-Hour Suspension Bridge Towers & Cable-Stay Fans along bay spans
    const towerMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.72, roughness: 0.3 })
    );
    const cableMat = tMat(
      new THREE.MeshBasicMaterial({ color: '#fde68a' })
    );
    for (const frac of [0.22, 0.32, 0.7, 0.78]) {
      const f = frames[Math.floor(frac * frames.length)];
      const tg = new THREE.Group();
      tg.position.copy(f.pos);
      tg.quaternion.setFromRotationMatrix(
        new THREE.Matrix4().makeBasis(f.right, f.up, f.tan.clone().negate())
      );
      for (const sx of [-1, 1]) {
        const leg = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.2, 54, 2.2)), towerMat);
        leg.position.set(sx * (spanW + 1), 24, 0);
        tg.add(leg);
        // Diagonal stay cables
        for (let c = 1; c <= 4; c++) {
          const cab = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.18, 28 + c * 6, 0.18)), cableMat);
          cab.position.set(sx * (spanW + 0.5), 18 + c * 3, c * 8);
          cab.rotation.x = 0.55;
          tg.add(cab);
          const cab2 = cab.clone();
          cab2.position.z = -c * 8;
          cab2.rotation.x = -0.55;
          tg.add(cab2);
        }
      }
      const beam = new THREE.Mesh(tGeo(new THREE.BoxGeometry(spanW * 2 + 4, 2.4, 2.4)), towerMat);
      beam.position.set(0, 44, 0);
      tg.add(beam);
      group.add(tg);
    }
  } else if (b === 'industrial') {
    // Giant towering Shipping Gantry Cranes over container yards
    const craneMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.55, roughness: 0.42 })
    );
    const steelMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.72, roughness: 0.35 })
    );
    for (let k = 0; k < 8; k++) {
      const f = frames[(k * 62 + 18) % frames.length];
      const side = k % 2 === 0 ? 1 : -1;
      const cg = new THREE.Group();
      cg.position
        .copy(f.pos)
        .addScaledVector(f.right, side * (spanW + 30));
      cg.position.y = track.terrainHeight;
      cg.quaternion.setFromRotationMatrix(
        new THREE.Matrix4().makeBasis(f.right, new THREE.Vector3(0, 1, 0), f.tan.clone().negate())
      );
      for (const lz of [-8, 8]) {
        const leg = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.5, 42, 2.5)), craneMat);
        leg.position.set(0, 21, lz);
        cg.add(leg);
      }
      const boom = new THREE.Mesh(tGeo(new THREE.BoxGeometry(58, 3.2, 4.2)), craneMat);
      boom.position.set(-side * 12, 42, 0);
      cg.add(boom);
      const beacon = new THREE.Mesh(
        tGeo(new THREE.SphereGeometry(1.1, 8, 8)),
        tMat(new THREE.MeshBasicMaterial({ color: '#ef4444' }))
      );
      beacon.position.set(-side * 40, 44.5, 0);
      cg.add(beacon);
      group.add(cg);
    }
    // Refinery cylindrical storage tanks
    makeInstanced(new THREE.CylinderGeometry(8, 8, 16, 16), steelMat, 18, (i) => {
      const f = frames[(i * 27 + 11) % frames.length];
      const side = i % 2 === 0 ? -1 : 1;
      dummy.position
        .copy(f.pos)
        .addScaledVector(f.right, side * (spanW + 36 + (i % 2) * 14));
      dummy.position.y = track.terrainHeight + 8;
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 0.8 + (i % 3) * 0.25, 1);
      col.setHex(i % 2 === 0 ? 0x64748b : 0x475569);
      return true;
    });
  } else if (b === 'savanna') {
    // Wooden safari watchtowers & sculptural kopje rock stacks
    const woodMat = tMat(new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 }));
    for (let k = 0; k < 6; k++) {
      const f = frames[(k * 80 + 25) % frames.length];
      const side = k % 2 === 0 ? 1 : -1;
      const wg = new THREE.Group();
      wg.position
        .copy(f.pos)
        .addScaledVector(f.right, side * (spanW + 18));
      wg.position.y = track.terrainHeight;
      for (const lx of [-2.2, 2.2]) {
        for (const lz of [-2.2, 2.2]) {
          const p = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.6, 16, 0.6)), woodMat);
          p.position.set(lx, 8, lz);
          wg.add(p);
        }
      }
      const deck = new THREE.Mesh(tGeo(new THREE.BoxGeometry(6.5, 0.8, 6.5)), woodMat);
      deck.position.y = 15.5;
      wg.add(deck);
      const roof = new THREE.Mesh(
        tGeo(new THREE.ConeGeometry(5.5, 3.2, 4)),
        tMat(new THREE.MeshStandardMaterial({ color: '#ca8a04', roughness: 0.95 }))
      );
      roof.position.y = 19;
      roof.rotation.y = Math.PI * 0.25;
      wg.add(roof);
      group.add(wg);
    }
    // Red-ochre kopje boulders
    makeInstanced(
      new THREE.DodecahedronGeometry(8, 0),
      new THREE.MeshStandardMaterial({ color: '#a16207', roughness: 0.94 }),
      28,
      (i) => {
        const f = frames[(i * 18 + 6) % frames.length];
        const side = i % 2 === 0 ? -1 : 1;
        dummy.position
          .copy(f.pos)
          .addScaledVector(f.right, side * (spanW + 28 + (i % 4) * 14));
        dummy.position.y = track.terrainHeight + 4;
        dummy.rotation.set(i * 0.3, i * 0.9, i * 0.2);
        dummy.scale.set(1.2 + (i % 3) * 0.4, 0.7 + (i % 3) * 0.3, 1 + (i % 2) * 0.5);
        col.setHex(i % 2 === 0 ? 0x92400e : 0xa16207);
        return true;
      }
    );
  } else if (b === 'futuristic') {
    // Rotating holographic energy ring arches framing the elevated skyway!
    const ringMatA = tMat(new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
    const ringMatB = tMat(new THREE.MeshBasicMaterial({ color: '#c084fc' }));
    const holoRings: THREE.Mesh[] = [];
    for (let k = 0; k < 6; k++) {
      const f = frames[(k * 86 + 32) % frames.length];
      if (f.isTunnel) continue;
      const r = new THREE.Mesh(
        tGeo(new THREE.TorusGeometry(spanW + 10, 0.65, 8, 36)),
        k % 2 === 0 ? ringMatA : ringMatB
      );
      r.position.copy(f.pos).addScaledVector(f.up, 8);
      r.quaternion.setFromRotationMatrix(
        new THREE.Matrix4().makeBasis(f.right, f.up, f.tan.clone().negate())
      );
      group.add(r);
      holoRings.push(r);
    }
    animHooks.push((dt) => {
      holoRings.forEach((r, i) => {
        r.rotateZ(dt * (i % 2 === 0 ? 0.55 : -0.55));
      });
    });

    // Flying aerial light-traffic streaks soaring across the skyline
    const traffic: THREE.Mesh[] = [];
    const streakGeo = tGeo(new THREE.BoxGeometry(0.9, 0.5, 16));
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(
        streakGeo,
        tMat(
          new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? '#38bdf8' : '#e879f9',
          })
        )
      );
      group.add(m);
      traffic.push(m);
    }
    animHooks.push((_dt, elapsed) => {
      traffic.forEach((m, i) => {
        const ang = elapsed * (0.14 + (i % 4) * 0.04) * (i % 2 === 0 ? 1 : -1) + i * 0.45;
        const rad = 180 + (i % 5) * 65;
        const y = 78 + (i % 4) * 28;
        m.position.set(center.x + Math.cos(ang) * rad, y, center.z + Math.sin(ang) * rad);
        m.rotation.y = -ang;
      });
    });
  } else if (b === 'urban') {
    // Overhead illuminated expressway neon gantry arches along Neo Tokyo
    const gantryPostMat = tMat(
      new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.82, roughness: 0.28 })
    );
    const gantryGlowCyan = tMat(new THREE.MeshBasicMaterial({ color: '#22d3ee' }));
    const gantryGlowPink = tMat(new THREE.MeshBasicMaterial({ color: '#f43f5e' }));
    for (let k = 0; k < 8; k++) {
      const f = frames[(k * 64 + 24) % frames.length];
      if (f.isTunnel) continue;
      const gg = new THREE.Group();
      gg.position.copy(f.pos);
      gg.quaternion.setFromRotationMatrix(
        new THREE.Matrix4().makeBasis(f.right, f.up, f.tan.clone().negate())
      );
      for (const sx of [-1, 1]) {
        const pillar = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.95, 13.5, 0.95)), gantryPostMat);
        pillar.position.set(sx * (spanW + 1.2), 6.5, 0);
        gg.add(pillar);
      }
      const beam = new THREE.Mesh(tGeo(new THREE.BoxGeometry(spanW * 2 + 3.2, 1.35, 1.1)), gantryPostMat);
      beam.position.set(0, 12.8, 0);
      gg.add(beam);
      const neonStrip = new THREE.Mesh(
        tGeo(new THREE.BoxGeometry(spanW * 2 + 1.2, 0.38, 1.22)),
        k % 2 === 0 ? gantryGlowCyan : gantryGlowPink
      );
      neonStrip.position.set(0, 12.25, 0);
      gg.add(neonStrip);
      group.add(gg);
    }

    // Distant soaring glass skyscrapers with glowing cyan/magenta crown rings
    makeInstanced(
      new THREE.BoxGeometry(22, 1, 22),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.22, metalness: 0.78 }),
      36,
      (i) => {
        const f = frames[(i * 14 + 7) % frames.length];
        const side = i % 2 === 0 ? 1 : -1;
        const h = 85 + (i % 5) * 34;
        dummy.position
          .copy(f.pos)
          .addScaledVector(f.right, side * (spanW + 46 + (i % 4) * 20));
        dummy.position.y = track.terrainHeight + h * 0.5;
        dummy.rotation.set(0, (i % 4) * 0.12, 0);
        dummy.scale.set(0.85 + (i % 3) * 0.35, h, 0.85 + (i % 2) * 0.3);
        col.setHex(i % 3 === 0 ? 0x0f172a : i % 3 === 1 ? 0x1e293b : 0x172554);
        return true;
      }
    );
    makeInstanced(
      new THREE.BoxGeometry(23, 2.2, 23),
      new THREE.MeshBasicMaterial({ color: '#ffffff' }),
      36,
      (i) => {
        const f = frames[(i * 14 + 7) % frames.length];
        const side = i % 2 === 0 ? 1 : -1;
        const h = 85 + (i % 5) * 34;
        dummy.position
          .copy(f.pos)
          .addScaledVector(f.right, side * (spanW + 46 + (i % 4) * 20));
        dummy.position.y = track.terrainHeight + h - 4;
        dummy.rotation.set(0, (i % 4) * 0.12, 0);
        dummy.scale.set(0.86 + (i % 3) * 0.35, 1, 0.86 + (i % 2) * 0.3);
        col.setHex(i % 2 === 0 ? 0x22d3ee : 0xf43f5e);
        return true;
      }
    );
  }

  // --- 6. Ambient Biome Floating Particles (Snow / Embers / Golden Dust) ---
  const ambientCount = b === 'alpine' ? 220 : b === 'volcanic' ? 180 : 120;
  const ambientPos = new Float32Array(ambientCount * 3);
  for (let i = 0; i < ambientCount; i++) {
    ambientPos[i * 3] = center.x + (Math.random() - 0.5) * 520;
    ambientPos[i * 3 + 1] = Math.random() * 90;
    ambientPos[i * 3 + 2] = center.z + (Math.random() - 0.5) * 520;
  }
  const pGeo = tGeo(new THREE.BufferGeometry());
  pGeo.setAttribute('position', new THREE.BufferAttribute(ambientPos, 3));
  const pColor =
    b === 'alpine'
      ? '#f8fafc'
      : b === 'volcanic'
        ? '#fb923c'
        : b === 'futuristic'
          ? '#38bdf8'
          : b === 'desert' || b === 'savanna'
            ? '#fde68a'
            : '#e0f2fe';
  const pMat = tMat(
    new THREE.PointsMaterial({
      color: pColor,
      size: b === 'alpine' ? 1.8 : b === 'volcanic' ? 2.4 : 1.5,
      transparent: true,
      opacity: b === 'alpine' || b === 'volcanic' ? 0.85 : 0.45,
      depthWrite: false,
    })
  );
  const points = new THREE.Points(pGeo, pMat);
  group.add(points);

  animHooks.push((dt) => {
    const pos = pGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < ambientCount; i++) {
      let y = pos.getY(i);
      if (b === 'volcanic') {
        y += dt * (12 + (i % 6) * 2.5);
        if (y > 95) y = 2;
      } else if (b === 'alpine') {
        y -= dt * (9 + (i % 5) * 2);
        if (y < 0) y = 90;
      } else {
        y += Math.sin(performance.now() * 0.001 + i) * dt * 1.4;
      }
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
  });

  // Unused maxAniso safeguard
  void maxAniso;

  return {
    update: (dt: number, elapsed: number) => {
      for (let i = 0; i < animHooks.length; i++) {
        animHooks[i](dt, elapsed);
      }
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
