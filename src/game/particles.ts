import * as THREE from 'three';

interface Particle {
  active: boolean;
  age: number;
  life: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  scale: number;
  growth: number;
  gravity: number;
  spin: number;
}

interface ShockRing {
  mesh: THREE.Mesh;
  active: boolean;
  age: number;
  life: number;
  maxScale: number;
}

export class ParticlePool {
  public readonly mesh: THREE.InstancedMesh;
  public readonly ringGroup: THREE.Group;
  private readonly count = 420;
  private readonly list: Particle[] = [];
  private readonly rings: ShockRing[] = [];
  private cursor = 0;
  private readonly dummy = new THREE.Object3D();
  private readonly zero = new THREE.Matrix4().makeScale(0, 0, 0);
  private readonly tmpCol = new THREE.Color();

  constructor() {
    const geo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, this.count);
    this.mesh.frustumCulled = false;
    for (let i = 0; i < this.count; i++) {
      this.list.push({
        active: false,
        age: 0,
        life: 0.4,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        scale: 1,
        growth: 1,
        gravity: 0,
        spin: 3,
      });
      this.mesh.setMatrixAt(i, this.zero);
      this.mesh.setColorAt(i, this.tmpCol.setHex(0xffffff));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;

    // Pooled 3D crash shockwave rings
    this.ringGroup = new THREE.Group();
    const ringGeo = new THREE.RingGeometry(0.55, 0.9, 24);
    for (let i = 0; i < 6; i++) {
      const rm = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const rMesh = new THREE.Mesh(ringGeo, rm);
      rMesh.visible = false;
      this.ringGroup.add(rMesh);
      this.rings.push({
        mesh: rMesh,
        active: false,
        age: 0,
        life: 0.38,
        maxScale: 4.5,
      });
    }
  }

  private spawn(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    hex: number,
    life: number,
    scale: number,
    growth: number,
    gravity = 0,
    spin = 3
  ): void {
    const idx = this.cursor;
    this.cursor = (this.cursor + 1) % this.count;
    const p = this.list[idx];
    p.active = true;
    p.age = 0;
    p.life = life;
    p.pos.copy(pos);
    p.vel.copy(vel);
    p.scale = scale;
    p.growth = growth;
    p.gravity = gravity;
    p.spin = spin;
    this.mesh.setColorAt(idx, this.tmpCol.setHex(hex));
  }

  public emitSmoke(pos: THREE.Vector3): void {
    this.spawn(
      pos,
      new THREE.Vector3(
        (Math.random() - 0.5) * 2.2,
        1.3 + Math.random() * 1.2,
        (Math.random() - 0.5) * 2.2
      ),
      0xe2e8f0,
      0.46,
      1.0,
      2.6,
      0.4,
      2
    );
  }

  public emitSparks(pos: THREE.Vector3, n = 8, hex = 0xfbbf24): void {
    for (let i = 0; i < n; i++) {
      this.spawn(
        pos,
        new THREE.Vector3(
          (Math.random() - 0.5) * 16,
          3.2 + Math.random() * 9,
          (Math.random() - 0.5) * 16
        ),
        hex,
        0.34,
        0.55,
        -1.2,
        -26,
        9
      );
    }
  }

  /**
   * Dramatic multi-layer car collision burst:
   * hot sparks, glowing embers, tumbling paint/metal debris, smoke plume, and expanding shockwave ring.
   */
  public emitCrashBurst(
    pos: THREE.Vector3,
    intensity = 1,
    colorA = '#ef4444',
    colorB = '#38bdf8'
  ): void {
    const k = Math.max(0.45, Math.min(1.5, intensity));
    const colAHex = new THREE.Color(colorA).getHex();
    const colBHex = new THREE.Color(colorB).getHex();

    // Hot white-gold sparks
    const sparkCount = Math.round(18 * k);
    for (let i = 0; i < sparkCount; i++) {
      const hex = i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xfef08a : 0xf97316;
      this.spawn(
        pos,
        new THREE.Vector3(
          (Math.random() - 0.5) * 24 * k,
          3.5 + Math.random() * 14 * k,
          (Math.random() - 0.5) * 24 * k
        ),
        hex,
        0.38 + Math.random() * 0.2,
        0.52 * k,
        -1.1,
        -28,
        14
      );
    }

    // Tumbling body/metal debris chunks tinted from both cars
    const debrisCount = Math.round(10 * k);
    for (let i = 0; i < debrisCount; i++) {
      const hex = i % 3 === 0 ? colAHex : i % 3 === 1 ? colBHex : 0x334155;
      this.spawn(
        pos,
        new THREE.Vector3(
          (Math.random() - 0.5) * 18 * k,
          5 + Math.random() * 12 * k,
          (Math.random() - 0.5) * 18 * k
        ),
        hex,
        0.72 + Math.random() * 0.35,
        0.82 * k,
        -0.45,
        -26,
        18
      );
    }

    // Impact smoke & ember puff
    const puffCount = Math.round(6 * k);
    for (let i = 0; i < puffCount; i++) {
      this.spawn(
        pos,
        new THREE.Vector3(
          (Math.random() - 0.5) * 5 * k,
          2 + Math.random() * 3.5,
          (Math.random() - 0.5) * 5 * k
        ),
        i % 2 === 0 ? 0xe2e8f0 : 0xfb923c,
        0.55 + Math.random() * 0.2,
        1.1 * k,
        2.5,
        1.4,
        1.5
      );
    }

    // Trigger expanding shockwave ring
    const ring = this.rings.find((r) => !r.active) ?? this.rings[0];
    ring.active = true;
    ring.age = 0;
    ring.life = 0.34;
    ring.maxScale = 3.2 + k * 2.8;
    ring.mesh.position.copy(pos);
    ring.mesh.scale.setScalar(0.35);
    ring.mesh.rotation.set(
      (Math.random() - 0.5) * 0.6,
      Math.random() * Math.PI,
      (Math.random() - 0.5) * 0.6
    );
    ring.mesh.visible = true;
    const mat = ring.mesh.material as THREE.MeshBasicMaterial;
    mat.color.setHex(k >= 0.9 ? 0xf97316 : 0xfbbf24);
    mat.opacity = 0.92;
  }

  public emitNitro(pos: THREE.Vector3, stage: 1 | 2 | 3): void {
    const hex = stage === 3 ? 0xff1e1e : stage === 2 ? 0xdc2626 : 0xef4444;
    this.spawn(
      pos,
      new THREE.Vector3(
        (Math.random() - 0.5) * 1.6,
        (Math.random() - 0.5) * 1.2,
        (Math.random() - 0.5) * 1.6
      ),
      hex,
      0.22,
      stage === 3 ? 1.15 : 0.82,
      -2.4,
      0,
      4
    );
  }

  public emitWaterSpray(pos: THREE.Vector3, tan: THREE.Vector3): void {
    this.spawn(
      pos,
      new THREE.Vector3(
        -tan.x * 5.5 + (Math.random() - 0.5) * 2.8,
        1.4 + Math.random() * 1.9,
        -tan.z * 5.5 + (Math.random() - 0.5) * 2.8
      ),
      0xcbe7f7,
      0.34,
      0.78,
      2.2,
      -4.5,
      2.5
    );
  }

  public emitWallScrapeShower(
    pos: THREE.Vector3,
    awayRight: THREE.Vector3,
    tan: THREE.Vector3,
    intensity = 1
  ): void {
    const count = Math.round(5 + intensity * 4);
    for (let i = 0; i < count; i++) {
      const hex = i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xfef08a : 0xf97316;
      const spreadOut = 4 + Math.random() * 9 * intensity;
      const back = -12 - Math.random() * 12;
      this.spawn(
        pos,
        new THREE.Vector3(
          awayRight.x * spreadOut + tan.x * back,
          2.2 + Math.random() * 7.5,
          awayRight.z * spreadOut + tan.z * back
        ),
        hex,
        0.28 + Math.random() * 0.16,
        0.48,
        -1.35,
        -24,
        14
      );
    }
  }

  public emitShiftPop(pos: THREE.Vector3, tan: THREE.Vector3): void {
    for (let i = 0; i < 4; i++) {
      this.spawn(
        pos,
        new THREE.Vector3(
          -tan.x * (7 + Math.random() * 5) + (Math.random() - 0.5) * 1.8,
          (Math.random() - 0.3) * 1.4,
          -tan.z * (7 + Math.random() * 5) + (Math.random() - 0.5) * 1.8
        ),
        i % 2 === 0 ? 0xf97316 : 0x38bdf8,
        0.18,
        0.72,
        -2.2,
        0,
        8
      );
    }
  }

  public update(dt: number): void {
    let dirtyColor = false;
    for (let i = 0; i < this.count; i++) {
      const p = this.list[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        this.mesh.setMatrixAt(i, this.zero);
        continue;
      }
      p.vel.y += p.gravity * dt;
      p.pos.addScaledVector(p.vel, dt);
      const t = p.age / p.life;
      const s = Math.max(0.05, p.scale * (1 + p.growth * t));
      this.dummy.position.copy(p.pos);
      this.dummy.rotation.set(p.age * p.spin, p.age * (p.spin * 0.7), p.age * (p.spin * 0.4));
      this.dummy.scale.set(s, s, s);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      dirtyColor = true;
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (dirtyColor && this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;

    // Animate shockwave rings
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      if (!r.active) continue;
      r.age += dt;
      if (r.age >= r.life) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const t = r.age / r.life;
      const easeOut = 1 - Math.pow(1 - t, 3);
      r.mesh.scale.setScalar(0.35 + easeOut * r.maxScale);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.9;
    }
  }

  public clear(): void {
    for (let i = 0; i < this.count; i++) {
      this.list[i].active = false;
      this.mesh.setMatrixAt(i, this.zero);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    for (const r of this.rings) {
      r.active = false;
      r.mesh.visible = false;
    }
  }

  public dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    if (this.rings[0]) {
      this.rings[0].mesh.geometry.dispose();
    }
    for (const r of this.rings) {
      (r.mesh.material as THREE.Material).dispose();
    }
  }
}
