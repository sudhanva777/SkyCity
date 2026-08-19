import * as THREE from 'three';
import { mulberry32 } from '../core/utils.js';

export class Nature {
  constructor(scene, collision) {
    this.scene = scene;
    this.collision = collision;
  }

  build() {
    const rng = mulberry32(1001);
    this.treePos = [];
    const tryPlace = (minR, maxR, cx, cz, count) => {
      for (let i = 0; i < count; i++) {
        const ang = rng() * Math.PI * 2;
        const r = minR + rng() * (maxR - minR);
        const x = cx + Math.cos(ang) * r;
        const z = cz + Math.sin(ang) * r;
        if (Math.hypot(x, z) < 130) continue;
        if (Math.abs(Math.hypot(x, z) - 1350) < 100) continue;
        if (Math.hypot(x + 672, z - 672) < 250) continue;
        if (this.collision.isBlocked(x, z, 4)) continue;
        if (this._nearRoad(x, z, 10)) continue;
        this.treePos.push({ x, z, s: 0.7 + rng() * 1.6, rot: rng() * Math.PI * 2, tint: 0.75 + rng() * 0.5 });
      }
    };

    tryPlace(0, 60, 0, 0, 20);
    tryPlace(60, 320, 0, 0, 40);
    tryPlace(0, 500, 672, -672, 260);
    tryPlace(0, 560, -672, 672, 200);
    tryPlace(0, 700, 2300, 1800, 130);
    tryPlace(300, 900, 0, 0, 260);
    tryPlace(0, 640, 950, 0, 90);
    tryPlace(0, 640, 0, 950, 90);
    tryPlace(0, 640, -950, 0, 90);
    tryPlace(0, 640, 0, -950, 90);
    tryPlace(0, 640, 672, 672, 90);
    tryPlace(0, 640, -672, -672, 90);

    const trunkGeo = new THREE.CylinderGeometry(0.34, 0.55, 3.4, 5);
    const foliageGeo = new THREE.ConeGeometry(2.1, 5.4, 6);
    this.trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: 0x6b5644, roughness: 1 }), this.treePos.length);
    this.foliage = new THREE.InstancedMesh(foliageGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), this.treePos.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    const col = new THREE.Color();
    this.treePos.forEach((t, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.rot);
      v.set(t.x, 0, t.z);
      s.setScalar(t.s);
      m.compose(v, q, s);
      this.trunks.setMatrixAt(i, m);
      v.set(t.x, 2.2 * t.s, t.z);
      m.compose(v, q, s);
      this.foliage.setMatrixAt(i, m);
      const cg = t.tint;
      col.setRGB(cg * 0.16 + 0.35, cg * 0.3 + 0.25, cg * 0.18 + 0.18);
      this.foliage.setColorAt(i, col);
      const cb = 0.4 + t.tint * 0.3;
      col.setRGB(cb, cb * 0.8, cb * 0.6);
      this.trunks.setColorAt(i, col);
      this.collision.addBox(
        new THREE.Vector3(t.x - 0.55, 0, t.z - 0.55),
        new THREE.Vector3(t.x + 0.55, 3.4 * t.s, t.z + 0.55),
        false, 'tree'
      );
    });
    this.trunks.castShadow = true;
    this.foliage.castShadow = true;
    this.scene.add(this.trunks, this.foliage);

    const bushGeo = new THREE.IcosahedronGeometry(1, 0);
    this.bushes = new THREE.InstancedMesh(bushGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), 380);
    for (let i = 0; i < 380; i++) {
      const x = (rng() - 0.5) * 3400;
      const z = (rng() - 0.5) * 3400;
      if (Math.hypot(x, z) < 140) continue;
      if (Math.abs(Math.hypot(x, z) - 1350) < 100) continue;
      if (Math.hypot(x + 672, z - 672) < 240) continue;
      if (this.collision.isBlocked(x, z, 2.5)) continue;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng() * 6.28);
      v.set(x, 0.6, z);
      s.set(0.5 + rng() * 1.4, 0.4 + rng() * 0.8, 0.5 + rng() * 1.4);
      m.compose(v, q, s);
      this.bushes.setMatrixAt(i, m);
      const g = 0.2 + rng() * 0.25;
      col.setRGB(g * 0.7, g * 1.3, g * 0.75);
      this.bushes.setColorAt(i, col);
    }
    this.scene.add(this.bushes);

    const flGeo = new THREE.BoxGeometry(0.45, 0.7, 0.45);
    this.flowers = new THREE.InstancedMesh(flGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), 700);
    const pal = [0xe86a7f, 0xf2c14e, 0x8fd0c2, 0xc08fe8, 0xf2f2f2];
    for (let i = 0; i < 700; i++) {
      const x = (rng() - 0.5) * 2600;
      const z = (rng() - 0.5) * 2600;
      if (Math.hypot(x, z) < 140) continue;
      if (this.collision.isBlocked(x, z, 1.4)) continue;
      v.set(x, 0.35, z);
      s.setScalar(0.7 + rng() * 1.3);
      m.compose(v, new THREE.Quaternion(), s);
      this.flowers.setMatrixAt(i, m);
      this.flowers.setColorAt(i, new THREE.Color(pal[Math.floor(rng() * pal.length)]));
    }
    this.scene.add(this.flowers);

    const leafGeo = new THREE.BufferGeometry();
    this.leafPos = new Float32Array(150 * 3);
    for (let i = 0; i < 150; i++) {
      this.leafPos[i * 3] = 672 + (rng() - 0.5) * 700;
      this.leafPos[i * 3 + 1] = 6 + rng() * 8;
      this.leafPos[i * 3 + 2] = -672 + (rng() - 0.5) * 700;
    }
    leafGeo.setAttribute('position', new THREE.BufferAttribute(this.leafPos, 3));
    this.leaves = new THREE.Points(leafGeo, new THREE.PointsMaterial({
      color: 0x9fd98a, size: 0.35, transparent: true, opacity: 0.5, depthWrite: false
    }));
    this.scene.add(this.leaves);
    this.leafT = 0;
  }

  _nearRoad(x, z, d) {
    const g = 150;
    const rx = Math.round(x / g) * g;
    const rz = Math.round(z / g) * g;
    if (Math.abs(x - rx) < d) return true;
    if (Math.abs(z - rz) < d) return true;
    for (const r of [700, 1200]) {
      if (Math.abs(Math.hypot(x, z) - r) < d) return true;
    }
    if (Math.abs(x) < d && z > 1200 && z < 4700) return true;
    return false;
  }

  update(dt) {
    this.leafT += dt;
    const p = this.leafPos;
    for (let i = 0; i < 150; i++) {
      p[i * 3] += Math.sin(this.leafT * 0.8 + i) * dt * 0.9;
      p[i * 3 + 1] -= dt * 0.55;
      p[i * 3 + 2] += Math.cos(this.leafT * 0.6 + i * 1.3) * dt * 0.7;
      if (p[i * 3 + 1] < 0.2) {
        p[i * 3] = 672 + (Math.random() - 0.5) * 700;
        p[i * 3 + 1] = 6 + Math.random() * 8;
        p[i * 3 + 2] = -672 + (Math.random() - 0.5) * 700;
      }
    }
    this.leaves.geometry.attributes.position.needsUpdate = true;
  }
}
