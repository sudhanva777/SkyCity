import * as THREE from 'three';

export class Transit {
  constructor(scene) {
    this.scene = scene;
  }

  build(routes) {
    this.routes = routes;
    this.pods = [];
    const bodyGeo = new THREE.CylinderGeometry(1.05, 1.05, 3.2, 10);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.3 });
    const glowGeo = new THREE.CylinderGeometry(0.9, 1.3, 0.25, 10);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x8fe8d0, transparent: true, opacity: 0.7,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
    });
    const n = 12;
    this.podBodies = new THREE.InstancedMesh(bodyGeo, bodyMat, n);
    this.podGlows = new THREE.InstancedMesh(glowGeo, glowMat, n);
    const c = new THREE.Color();
    const routeAssign = [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 3, 3];
    for (let i = 0; i < n; i++) {
      const ri = routeAssign[i % routeAssign.length];
      const route = this.routes[ri];
      const lens = this._lens(route.pts);
      this.pods.push({
        route, ri,
        t: (i / n) * 0.9 + 0.05,
        speed: 11 + (i % 4) * 1.6,
        len: lens,
        tint: 0.55 + Math.random() * 0.45
      });
      c.setHSL(0.42 + i * 0.05, 0.25, 0.62 + (i % 3) * 0.12);
      this.podBodies.setColorAt(i, c);
    }
    this.scene.add(this.podBodies, this.podGlows);

    this.drones = [];
    const droneBody = new THREE.BoxGeometry(1.1, 0.5, 1.6);
    const droneMat = new THREE.MeshStandardMaterial({ color: 0xdfe8ea, roughness: 0.5, metalness: 0.3 });
    const droneGlow = new THREE.SphereGeometry(0.24, 6, 5);
    const droneGlowMat = new THREE.MeshBasicMaterial({
      color: 0xfff0c8, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
    });
    const nd = 8;
    this.droneBodies = new THREE.InstancedMesh(droneBody, droneMat, nd);
    this.droneLights = new THREE.InstancedMesh(droneGlow, droneGlowMat, nd);

    const waypoints = [
      [[-540, 80, -560], [0, 60, 62], [672, 80, -672], [0, 40, 0]],
      [[0, 60, 62], [0, 120, 1400], [0, 160, 3000], [0, 200, 4700]],
      [[2300, 120, 1800], [950, 90, 0], [0, 70, 62]],
      [[-820, 90, 170], [-950, 70, 0], [0, 60, 62]],
      [[672, 90, 830], [0, 60, 62], [880, 80, 870]],
      [[0, 70, -950], [0, 60, 62], [672, 80, -672]],
      [[0, 140, 3400], [0, 100, 1900], [0, 60, 62]],
      [[0, 200, 5400], [0, 160, 3800], [0, 90, 1800]]
    ];
    for (let i = 0; i < nd; i++) {
      const wps = waypoints[i % waypoints.length].map((w) => new THREE.Vector3(w[0], w[1], w[2]));
      this.drones.push({
        wps,
        seg: Math.floor(Math.random() * wps.length),
        t: Math.random(),
        speed: 18 + Math.random() * 8
      });
      const tint = 0.6 + Math.random() * 0.4;
      c.setRGB(tint, tint, tint * 0.9);
      this.droneBodies.setColorAt(i, c);
    }
    this.scene.add(this.droneBodies, this.droneLights);
  }

  _lens(pts) {
    const lens = [0];
    for (let i = 1; i < pts.length; i++) {
      lens.push(lens[i - 1] + pts[i].distanceTo(pts[i - 1]));
    }
    return lens;
  }

  _pointAt(pts, lens, t) {
    const total = lens[lens.length - 1];
    let d = t * total;
    if (d > total) d = total;
    let i = 0;
    while (i < lens.length - 2 && lens[i + 1] < d) i++;
    const segLen = lens[i + 1] - lens[i];
    const f = segLen > 0 ? (d - lens[i]) / segLen : 0;
    return pts[i].clone().lerp(pts[i + 1], f);
  }

  update(dt, night) {
    const m = new THREE.Matrix4();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const q2 = new THREE.Quaternion();

    for (let i = 0; i < this.pods.length; i++) {
      const p = this.pods[i];
      p.t += (dt * p.speed) / p.len[p.len.length - 1];
      if (p.t >= 1) p.t -= 1;
      const pos = this._pointAt(p.route.pts, p.len, p.t);
      const pos2 = this._pointAt(p.route.pts, p.len, (p.t + 0.01) % 1);
      const dir = pos2.clone().sub(pos);
      if (dir.lengthSq() > 0.0001) {
        q2.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(dir.x, dir.z));
      } else {
        q2.identity();
      }
      const bob = Math.sin(performance.now() / 300 + i) * 0.12;
      v.set(pos.x, 1.1 + bob, pos.z);
      s.set(1, 1, 1);
      m.compose(v, q2, s);
      this.podBodies.setMatrixAt(i, m);
      v.y = 0.28 + bob * 0.5;
      s.set(1, 0.7, 1);
      m.compose(v, q2, s);
      this.podGlows.setMatrixAt(i, m);
    }
    this.podBodies.instanceMatrix.needsUpdate = true;
    this.podGlows.instanceMatrix.needsUpdate = true;
    this.podGlows.material.opacity = 0.35 + night * 0.5;

    for (let i = 0; i < this.drones.length; i++) {
      const d = this.drones[i];
      const a = d.wps[d.seg];
      const b = d.wps[(d.seg + 1) % d.wps.length];
      const segLen = a.distanceTo(b);
      d.t += (dt * d.speed) / segLen;
      if (d.t >= 1) {
        d.t -= 1;
        d.seg = (d.seg + 1) % d.wps.length;
      }
      const pos = a.clone().lerp(b, d.t);
      const dir = b.clone().sub(a);
      q2.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(dir.x, dir.z));
      v.copy(pos);
      s.set(1, 1, 1);
      m.compose(v, q2, s);
      this.droneBodies.setMatrixAt(i, m);
      v.y += 0.35;
      m.compose(v, q, s);
      this.droneLights.setMatrixAt(i, m);
    }
    this.droneBodies.instanceMatrix.needsUpdate = true;
    this.droneLights.instanceMatrix.needsUpdate = true;
    this.droneLights.material.opacity = 0.3 + night * 0.7;
  }
}
