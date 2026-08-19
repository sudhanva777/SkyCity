import * as THREE from 'three';
import { mergeGeos } from '../core/utils.js';

export class Roads {
  constructor(scene, collision) {
    this.scene = scene;
    this.collision = collision;
    this.gridSize = 150;
    this.extent = 1500;
    this.roads = [];
    this.bridgeTop = -0.45;
  }

  _roadPath(x0, z0, x1, z1) {
    return { a: new THREE.Vector3(x0, 0, z0), b: new THREE.Vector3(x1, 0, z1) };
  }

  build() {
    const parts = [];
    const lines = [];
    const n = Math.floor((this.extent * 2) / this.gridSize);
    for (let i = 0; i <= n; i++) {
      const v = -this.extent + i * this.gridSize;
      const w = 12;
      parts.push({ geo: new THREE.BoxGeometry(w, 0.16, this.extent * 2), at: [v, 0, 0] });
      parts.push({ geo: new THREE.BoxGeometry(this.extent * 2, 0.16, w), at: [0, 0, v] });
      lines.push(this._roadPath(v, -this.extent, v, this.extent));
      lines.push(this._roadPath(-this.extent, v, this.extent, v));
    }
    parts.push({ geo: new THREE.BoxGeometry(20, 0.16, 3500), at: [0, 0, 2950] });
    lines.push(this._roadPath(0, 1200, 0, 4700));

    const roadMat = new THREE.MeshStandardMaterial({ color: 0x2a3035, roughness: 0.85, metalness: 0.12 });
    this.gridMesh = new THREE.Mesh(mergeGeos(parts), roadMat);
    this.gridMesh.receiveShadow = true;
    this.scene.add(this.gridMesh);

    this.ringRoads = [];
    for (const r of [700, 1200]) {
      const geo = new THREE.RingGeometry(r - 7, r + 7, 96);
      const mesh = new THREE.Mesh(geo, roadMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.09;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.ringRoads.push(mesh);
      const loop = [];
      for (let i = 0; i < 96; i++) {
        const a = (i / 96) * Math.PI * 2;
        loop.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
      }
      lines.push({ loop, r });
    }

    this._buildBridges();
    this._buildDashes(lines);
  }

  _buildBridges() {
    const tops = [];
    const railings = [];
    const bridgeLen = 180;
    const channelD = (x, z) => {
      const d = Math.hypot(x, z) - 1350;
      return Math.abs(d) < 90 ? d : Infinity;
    };
    for (let x = -this.extent; x <= this.extent; x += this.gridSize) {
      const zc = Math.sqrt(1350 * 1350 - x * x);
      if (x * x > 1350 * 1350) continue;
      for (const s of [1, -1]) {
        const z = zc * s;
        if (Math.abs(z) > this.extent - 2) continue;
        if (channelD(x, z) === Infinity) continue;
        tops.push({ x, z, len: bridgeLen, rot: 0 });
        railings.push({ x: x - 8, z, len: bridgeLen, rot: 0 });
        railings.push({ x: x + 8, z, len: bridgeLen, rot: 0 });
      }
    }
    for (let z = -this.extent; z <= this.extent; z += this.gridSize) {
      const xc = Math.sqrt(1350 * 1350 - z * z);
      if (z * z > 1350 * 1350) continue;
      for (const s of [1, -1]) {
        const x = xc * s;
        if (Math.abs(x) > this.extent - 2) continue;
        if (channelD(x, z) === Infinity) continue;
        tops.push({ x, z, len: bridgeLen, rot: Math.PI / 2 });
        railings.push({ x, z: z - 8, len: bridgeLen, rot: Math.PI / 2 });
        railings.push({ x, z: z + 8, len: bridgeLen, rot: Math.PI / 2 });
      }
    }
    this.bridgeCount = tops.length;
    const topGeo = new THREE.BoxGeometry(16, 1.2, bridgeLen);
    const railGeo = new THREE.BoxGeometry(0.8, 1.4, bridgeLen);
    const mat = new THREE.MeshStandardMaterial({ color: 0x9aa5a0, roughness: 0.6, metalness: 0.4 });
    this.bridges = new THREE.InstancedMesh(topGeo, mat, tops.length);
    this.bridgeRail = new THREE.InstancedMesh(railGeo, mat, railings.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    tops.forEach((t, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.rot);
      v.set(t.x, this.bridgeTop + 0.6, t.z);
      m.compose(v, q, new THREE.Vector3(1, 1, 1));
      this.bridges.setMatrixAt(i, m);
      this.collision.addBox(
        new THREE.Vector3(t.x - 9, this.bridgeTop, t.z - bridgeLen / 2),
        new THREE.Vector3(t.x + 9, this.bridgeTop + 1.6, t.z + bridgeLen / 2),
        true, 'bridge'
      );
    });
    railings.forEach((t, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.rot);
      v.set(t.x, this.bridgeTop + 1.5, t.z);
      m.compose(v, q, new THREE.Vector3(1, 1, 1));
      this.bridgeRail.setMatrixAt(i, m);
    });
    this.scene.add(this.bridges, this.bridgeRail);
    this.bridges.frustumCulled = false;
    this.bridgeRail.frustumCulled = false;
  }

  _buildDashes(lines) {
    const positions = [];
    const rng = () => 0.5;
    for (const line of lines) {
      if (line.loop) {
        for (let i = 0; i < line.loop.length; i += 2) {
          positions.push(line.loop[i].x, 0.3, line.loop[i].z);
        }
      } else {
        const dx = line.b.x - line.a.x;
        const dz = line.b.z - line.a.z;
        const len = Math.hypot(dx, dz);
        const nx = dx / len, nz = dz / len;
        const steps = Math.floor(len / 42);
        for (let i = 0; i < steps; i++) {
          const t = i / steps;
          const ox = line.a.x + nx * len * t;
          const oz = line.a.z + nz * len * t;
          const off = Math.abs(((i * 7919) % 2)) * 1.2;
          positions.push(ox + 0, 0.28, oz + 0);
          void off;
        }
      }
    }
    const geo = new THREE.BoxGeometry(2.6, 0.08, 5.2);
    this.dashes = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({
      color: 0xbfe8d8, transparent: true, opacity: 0.0, toneMapped: false
    }), positions.length / 3);
    const m = new THREE.Matrix4();
    const v = new THREE.Vector3();
    for (let i = 0; i < positions.length / 3; i++) {
      v.set(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]);
      m.makeTranslation(v.x, v.y, v.z);
      this.dashes.setMatrixAt(i, m);
    }
    this.scene.add(this.dashes);
    this.dashes.frustumCulled = false;
    void rng;
  }

  update(night) {
    this.dashes.material.opacity = 0.05 + night * 0.5;
  }

  groundAt(x, z) {
    return 0.12;
  }
}
