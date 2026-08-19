import * as THREE from 'three';
import { mulberry32 } from '../core/utils.js';

export class EnergySystem {
  constructor(scene, collision, reg) {
    this.scene = scene;
    this.collision = collision;
    this.reg = reg;
    this.updateFns = [];
  }

  build() {
    const rng = mulberry32(303);
    this.conduitMat = new THREE.MeshBasicMaterial({
      color: 0x7fd8e8,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false
    });
    this.nodeMat = new THREE.MeshBasicMaterial({
      color: 0x9ff0ff,
      transparent: true,
      opacity: 0.9,
      toneMapped: false
    });

    this.conduits = [];
    const addConduit = (x0, z0, x1, z1, y = 0.5) => {
      const dx = x1 - x0, dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, len, 6), this.conduitMat);
      m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
      m.rotation.z = Math.PI / 2;
      m.rotation.y = -Math.atan2(dz, dx);
      this.scene.add(m);
      this.conduits.push(m);
    };

    addConduit(-820, 170, 0, 62, 0.5);
    addConduit(-820, 170, -950, -60, 0.5);
    addConduit(-820, 170, -950, 300, 0.5);
    addConduit(0, 62, 950, 140, 0.5);
    addConduit(0, 62, 672, 830, 0.5);
    addConduit(-672, 830, 672, 830, 0.5);
    addConduit(0, 3400, 0, 5400, 0.5);
    addConduit(-820, 170, 0, 1300, 0.5);
    addConduit(0, 1300, 0, 3400, 0.5);

    const pylons = [];
    for (let a = 0; a < Math.PI * 2; a += 0.5) {
      pylons.push([Math.cos(a) * 700, Math.sin(a) * 700]);
      pylons.push([Math.cos(a) * 1200, Math.sin(a) * 1200]);
    }
    for (let z = 1400; z <= 5200; z += 320) pylons.push([0, z]);
    for (let i = 0; i < 10; i++) pylons.push([(rng() - 0.5) * 2400, (rng() - 0.5) * 2400]);

    this.pylonMeshes = [];
    for (const [x, z] of pylons) {
      if (Math.abs(Math.hypot(x, z) - 1350) < 95) continue;
      const p = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.1, 16, 6), new THREE.MeshStandardMaterial({ color: 0x9aa5a0, metalness: 0.6, roughness: 0.4 }));
      pole.position.y = 8;
      p.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(8, 0.6, 0.6), new THREE.MeshStandardMaterial({ color: 0x9aa5a0, metalness: 0.6, roughness: 0.4 }));
      arm.position.y = 15;
      p.add(arm);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.8, 6, 5), this.nodeMat);
      tip.position.y = 15.4;
      p.add(tip);
      p.position.set(x, 0, z);
      this.scene.add(p);
      this.pylonMeshes.push({ tip, p });
      this.collision.addBox(
        new THREE.Vector3(x - 0.8, 0, z - 0.8),
        new THREE.Vector3(x + 0.8, 16, z + 0.8),
        false, 'pylon'
      );
    }

    this.flow = [];
    const flowGeo = new THREE.SphereGeometry(1.1, 6, 5);
    for (let i = 0; i < 7; i++) {
      const f = new THREE.Mesh(flowGeo, this.nodeMat);
      this.scene.add(f);
      this.flow.push({ mesh: f, path: i % 3, t: rng() });
    }
    this.paths = [
      [[-820, 170, 0], [0, 62, 0]],
      [[0, 62, 0], [950, 140, 0]],
      [[0, 62, 0], [672, 830, 0]]
    ];

    const infoMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2, 8, 6),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.scene.add(infoMesh);
  }

  update(dt, t) {
    const pulse = 0.35 + Math.sin(t * 1.8) * 0.15 + this.night * 0.3;
    this.conduitMat.opacity = 0.35 + Math.sin(t * 1.2) * 0.12 + this.night * 0.15;
    this.nodeMat.opacity = 0.55 + this.night * 0.35 + Math.sin(t * 2.4) * 0.2;

    for (const p of this.pylonMeshes) {
      p.tip.material = this.nodeMat;
      p.tip.scale.setScalar(0.7 + Math.sin(t * 2 + p.p.position.x) * 0.25);
    }
    for (const f of this.flow) {
      f.t += dt / 26;
      if (f.t > 1) f.t -= 1;
      const path = this.paths[f.path];
      const ax = path[0][0], az = path[0][1];
      const bx = path[1][0], bz = path[1][1];
      f.mesh.position.set(
        ax + (bx - ax) * f.t,
        2 + Math.sin(f.t * Math.PI) * 2,
        az + (bz - az) * f.t
      );
      f.mesh.scale.setScalar(1 + Math.sin(t * 3 + f.path) * 0.4);
    }
  }
}
