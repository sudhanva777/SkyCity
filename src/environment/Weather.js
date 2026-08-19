import * as THREE from 'three';
import { makeRadialTexture, mulberry32 } from '../core/utils.js';

export class Weather {
  constructor(scene) {
    this.scene = scene;
    this.rain = false;
    this.cloudOpacity = 0.35;
    this.rng = mulberry32(88);
  }

  build() {
    const tex = makeRadialTexture(128, 'rgba(255,255,255,0.9)', 'rgba(255,255,255,0)');
    const n = 46;
    this.clouds = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(240, 110),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false }),
      n
    );
    this.clouds.frustumCulled = false;
    const m = new THREE.Matrix4();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    const q = new THREE.Quaternion();
    this.cloudData = [];
    for (let i = 0; i < n; i++) {
      const x = (this.rng() - 0.5) * 8000;
      const z = (this.rng() - 0.5) * 8000;
      const y = 420 + this.rng() * 520;
      const scale = 1 + this.rng() * 2.4;
      this.cloudData.push({ x, z, y, scale, speed: 2 + this.rng() * 3 });
      q.setFromEuler(new THREE.Euler(Math.PI / 2, this.rng() * 6.28, 0));
      v.set(x, y, z);
      s.set(scale, scale * 0.9, 1);
      m.compose(v, q, s);
      this.clouds.setMatrixAt(i, m);
    }
    this.scene.add(this.clouds);

    const n2 = 700;
    const geo = new THREE.BufferGeometry();
    this.rainPos = new Float32Array(n2 * 3);
    for (let i = 0; i < n2; i++) {
      this.rainPos[i * 3] = (Math.random() - 0.5) * 100;
      this.rainPos[i * 3 + 1] = Math.random() * 60;
      this.rainPos[i * 3 + 2] = (Math.random() - 0.5) * 100;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(this.rainPos, 3));
    this.rainPts = new THREE.Points(geo, new THREE.PointsMaterial({
      color: 0x9fb8c8, size: 0.3, transparent: true, opacity: 0, depthWrite: false
    }));
    this.rainPts.frustumCulled = false;
    this.scene.add(this.rainPts);
  }

  toggleRain() {
    this.rain = !this.rain;
    return this.rain;
  }

  update(dt, cameraPos, night) {
    const t = performance.now() / 1000;
    for (let i = 0; i < this.cloudData.length; i++) {
      const c = this.cloudData[i];
      c.x += c.speed * dt;
      if (c.x > 4200) c.x = -4200;
      const m = new THREE.Matrix4();
      this.clouds.setMatrixAt(i, m.makeTranslation(c.x, c.y + Math.sin(t * 0.1 + i) * 8, c.z));
    }
    this.clouds.instanceMatrix.needsUpdate = true;
    this.clouds.material.opacity = this.rain ? 0.7 : 0.3;
    this.clouds.material.opacity = this.clouds.material.opacity * (1 - night * 0.5);

    this.rainPts.position.copy(cameraPos);
    this.rainPts.material.opacity = this.rain ? 0.5 : 0;
    if (this.rain) {
      const p = this.rainPos;
      for (let i = 0; i < p.length; i += 3) {
        p[i + 1] -= dt * 34;
        p[i] -= dt * 3;
        if (p[i + 1] < 0) {
          p[i + 1] += 60;
          p[i] = (Math.random() - 0.5) * 100;
          p[i + 2] = (Math.random() - 0.5) * 100;
        }
      }
      this.rainPts.geometry.attributes.position.needsUpdate = true;
    }
  }
}
