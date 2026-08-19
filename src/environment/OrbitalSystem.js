import * as THREE from 'three';
import { mulberry32 } from '../core/utils.js';

export class OrbitalSystem {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);

    this.rng = mulberry32(4242);

    this.habitatGeo = new THREE.SphereGeometry(55, 8, 6);
    this.habitatMat = new THREE.MeshBasicMaterial({
      color: 0xd8e8f0,
      transparent: true,
      opacity: 0.85,
      toneMapped: false
    });
    this.habitats = new THREE.InstancedMesh(this.habitatGeo, this.habitatMat, 90);
    this.habitats.frustumCulled = false;

    this.stationGeo = new THREE.SphereGeometry(140, 10, 8);
    this.stationMat = this.habitatMat.clone();
    this.stationMat.color.set(0xcfe0ff);
    this.stations = new THREE.InstancedMesh(this.stationGeo, this.stationMat, 14);
    this.stations.frustumCulled = false;

    this.trafficGeo = new THREE.SphereGeometry(14, 5, 4);
    this.trafficMat = new THREE.MeshBasicMaterial({
      color: 0xffe8c0,
      transparent: true,
      opacity: 0.9,
      toneMapped: false
    });
    this.traffic = new THREE.InstancedMesh(this.trafficGeo, this.trafficMat, 26);
    this.traffic.frustumCulled = false;

    this.group.add(this.habitats, this.stations, this.traffic);
    this.group.rotation.x = 0.42;
    this.group.rotation.z = -0.15;

    this.angle = 0;
    this.trafficAngle = 0;

    this.m = new THREE.Matrix4();
    this.q = new THREE.Quaternion();
    this.v = new THREE.Vector3();
    const c = new THREE.Color();
    for (let i = 0; i < 90; i++) {
      const s = 0.5 + this.rng() * 0.8;
      c.setRGB(s * 0.8, s * 0.9, s);
      this.habitats.setColorAt(i, c);
    }
    for (let i = 0; i < 14; i++) {
      const s = 0.6 + this.rng() * 0.4;
      c.setRGB(s * 0.85, s * 0.9, s);
      this.stations.setColorAt(i, c);
    }
    for (let i = 0; i < 26; i++) {
      const s = 0.7 + this.rng() * 0.3;
      c.setRGB(s, s * 0.9, s * 0.7);
      this.traffic.setColorAt(i, c);
    }

    this.offsetsH = [];
    this.offsetsS = [];
    for (let i = 0; i < 90; i++) {
      const a = this.rng() * Math.PI * 2;
      const r = 21000 + this.rng() * 7000;
      const tilt = (this.rng() - 0.5) * 0.5;
      this.offsetsH.push({ a, r, tilt });
    }
    for (let i = 0; i < 14; i++) {
      this.offsetsS.push({ a: this.rng() * Math.PI * 2, r: 24000 + this.rng() * 5000, tilt: (this.rng() - 0.5) * 0.4 });
    }
  }

  update(dt, cameraPos) {
    this.group.position.copy(cameraPos);
    this.angle += dt * 0.0009;
    this.trafficAngle += dt * 0.0022;

    const q = this.q;
    for (let i = 0; i < 90; i++) {
      const o = this.offsetsH[i];
      this.v.set(Math.cos(o.a + this.angle) * o.r, o.tilt * o.r, Math.sin(o.a + this.angle) * o.r);
      q.setFromEuler(new THREE.Euler(0, 0, 0));
      this.m.compose(this.v, q, new THREE.Vector3(1, 1, 1));
      this.habitats.setMatrixAt(i, this.m);
    }
    for (let i = 0; i < 14; i++) {
      const o = this.offsetsS[i];
      this.v.set(Math.cos(o.a - this.angle * 0.6) * o.r, o.tilt * o.r, Math.sin(o.a - this.angle * 0.6) * o.r);
      this.m.compose(this.v, q, new THREE.Vector3(1, 1, 1));
      this.stations.setMatrixAt(i, this.m);
    }
    for (let i = 0; i < 26; i++) {
      const a = i * 0.24 + this.trafficAngle;
      const r = 16000 + (i % 5) * 2200;
      this.v.set(Math.cos(a) * r, (i % 3 - 1) * 900, Math.sin(a) * r);
      this.m.compose(this.v, q, new THREE.Vector3(1, 1, 1));
      this.traffic.setMatrixAt(i, this.m);
    }
    this.habitats.instanceMatrix.needsUpdate = true;
    this.stations.instanceMatrix.needsUpdate = true;
    this.traffic.instanceMatrix.needsUpdate = true;
  }
}
