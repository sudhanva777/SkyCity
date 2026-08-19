import * as THREE from 'three';
import { mergeGeos, mulberry32, coastX } from '../core/utils.js';

function robotGeometry() {
  return mergeGeos([
    { geo: new THREE.BoxGeometry(0.62, 0.68, 0.5), at: [0, 0.34, 0], rot: [0, 0, 0], scale: 1 },
    { geo: new THREE.BoxGeometry(0.38, 0.36, 0.38), at: [0, 0.88, 0], rot: [0, 0, 0], scale: 1 },
    { geo: new THREE.CylinderGeometry(0.03, 0.03, 0.3, 4), at: [0, 1.2, 0], rot: [0, 0, 0], scale: 1 },
    { geo: new THREE.BoxGeometry(0.74, 0.16, 0.6), at: [0, 0.08, 0], rot: [0, 0, 0], scale: 1 }
  ]);
}

export class RobotSystem {
  constructor(scene, sim, collision) {
    this.scene = scene;
    this.sim = sim;
    this.collision = collision;
    this.rng = mulberry32(7777);
    this.robots = [];
    this.t = 0;
  }

  build() {
    const n = this.sim.isMobile ? 14 : 40;
    this.body = new THREE.InstancedMesh(robotGeometry(), new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), n);
    this.glows = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.09, 5, 4),
      new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.95, vertexColors: true,
        blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
      }),
      n
    );
    this.body.frustumCulled = false;
    this.glows.frustumCulled = false;

    const c = new THREE.Color();
    const lampSpots = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      lampSpots.push([Math.cos(a) * 88, Math.sin(a) * 88]);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      lampSpots.push([Math.cos(a) * 700, Math.sin(a) * 700]);
    }

    const plazaRoutes = [
      [[-40, 40], [40, 40], [40, -40], [-40, -40]],
      [[110, 80], [140, 60], [130, 20], [90, 40]],
      [[-120, -110], [-90, -140], [-60, -110], [-90, -80]],
      [[60, 160], [90, 150], [95, 110], [60, 110]]
    ];
    const deliveryWays = [
      [[30, 80], [150, 200], [300, 100], [600, -200], [300, -100], [100, -150]],
      [[-30, 60], [-180, -160], [-380, -40], [-180, 160]],
      [[40, 120], [450, 350], [800, 800], [450, 350], [120, 300]],
      [[-60, 90], [-350, 400], [-350, 800], [-700, 700], [-900, 400]]
    ];

    let idx = 0;
    for (let i = 0; i < n; i++) {
      const type = i % 4;
      let x, z, route, kind;
      if (type === 0) {
        const ls = lampSpots[Math.floor(this.rng() * lampSpots.length)];
        x = ls[0], z = ls[1];
        kind = 'maintenance';
      } else if (type === 1) {
        const r = plazaRoutes[i % plazaRoutes.length];
        x = r[0][0], z = r[0][1];
        kind = 'cleaner';
        route = r;
      } else {
        const w = deliveryWays[i % deliveryWays.length];
        x = w[0][0], z = w[0][1];
        kind = 'delivery';
        route = w;
      }
      if (x > coastX(z) - 20) { x = coastX(z) - 60; }
      if (this.collision.isBlocked(x, z, 1.2)) { x += 8; z += 8; }
      c.setHex(kind === 'maintenance' ? 0xffb040 : kind === 'cleaner' ? 0x40e0a0 : 0xa8c8e0);
      this.body.setColorAt(idx, c);
      c.setHex(kind === 'maintenance' ? 0xffd080 : kind === 'cleaner' ? 0x9ff0d0 : 0xbfe0ff);
      this.glows.setColorAt(idx, c);
      this.robots.push({
        i: idx,
        kind,
        x, z,
        heading: this.rng() * 6.28,
        route,
        wp: 0,
        t: this.rng() * 10,
        speed: kind === 'delivery' ? 2.2 : 1.3,
        bob: 0
      });
      idx++;
    }

    const nd = this.sim.isMobile ? 8 : 18;
    this.drones = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.5, 0.22, 0.7),
      new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }),
      nd
    );
    this.droneLights = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.14, 5, 4),
      new THREE.MeshBasicMaterial({
        color: 0xfff0c0, transparent: true, opacity: 0.9,
        blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
      }),
      nd
    );
    this.drones.frustumCulled = false;
    this.droneLights.frustumCulled = false;
    const dCenters = [[0, 60], [672, -672], [950, 0], [2300, 1800], [2380, 300]];
    for (let i = 0; i < nd; i++) {
      const dc = dCenters[i % dCenters.length];
      c.setHex(i % 2 ? 0x8a9aa8 : 0xa8b8c0);
      this.drones.setColorAt(i, c);
      this.robots.push({
        i,
        kind: 'drone',
        x: dc[0] + (this.rng() - 0.5) * 120,
        z: dc[1] + (this.rng() - 0.5) * 120,
        baseY: 30 + this.rng() * 30,
        heading: this.rng() * 6.28,
        t: this.rng() * 10,
        speed: 2 + this.rng() * 2
      });
    }
    this.droneCount = nd;

    this.scene.add(this.body, this.glows, this.drones, this.droneLights);
  }

  update(dt) {
    this.t += dt;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    const yAxis = new THREE.Vector3(0, 1, 0);

    for (const r of this.robots) {
      r.t += dt;
      if (r.kind === 'drone') {
        const dir = Math.sin(r.t * 0.4 + r.heading);
        r.x += dir * r.speed * dt * 0.5;
        r.z += Math.cos(r.t * 0.3 + r.heading) * r.speed * dt * 0.5;
        const y = r.baseY + Math.sin(r.t * 0.7) * 1.5;
        q.setFromAxisAngle(yAxis, r.t * 1.5 + r.heading);
        v.set(r.x, y, r.z);
        s.setScalar(1);
        m.compose(v, q, s);
        this.drones.setMatrixAt(r.i, m);
        s.setScalar(0.5);
        m.compose(v, q, s);
        this.droneLights.setMatrixAt(r.i, m);
        continue;
      }

      if (r.kind === 'maintenance') {
        r.x = r.x + Math.sin(r.t * 0.5) * 0.02;
        r.heading = Math.PI;
        r.bob = Math.sin(r.t * 2.2) * 0.02;
      } else if (r.kind === 'cleaner') {
        const pts = r.route;
        const target = pts[r.wp];
        const dx = target[0] - r.x, dz = target[1] - r.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.5) r.wp = (r.wp + 1) % pts.length;
        else {
          r.x += (dx / d) * r.speed * dt;
          r.z += (dz / d) * r.speed * dt;
          r.heading = Math.atan2(dx, dz);
        }
        r.bob = Math.sin(r.t * 6) * 0.015;
      } else {
        const pts = r.route;
        const target = pts[r.wp];
        const dx = target[0] - r.x, dz = target[1] - r.z;
        const d = Math.hypot(dx, dz);
        if (d < 1.2) r.wp = (r.wp + 1) % pts.length;
        else {
          r.x += (dx / d) * r.speed * dt;
          r.z += (dz / d) * r.speed * dt;
          r.heading = Math.atan2(dx, dz);
        }
        r.bob = Math.sin(r.t * 5) * 0.02;
      }
      if (this.collision.isBlocked(r.x, r.z, 0.6)) {
        r.heading += 2.4;
      }
      const ground = this.sim.getGround(r.x, r.z);
      q.setFromAxisAngle(yAxis, r.heading);
      v.set(r.x, ground + 0.34 + r.bob, r.z);
      s.setScalar(1);
      m.compose(v, q, s);
      this.body.setMatrixAt(r.i, m);
      v.y += 0.6;
      s.setScalar(1.4);
      m.compose(v, q, s);
      this.glows.setMatrixAt(r.i, m);
    }
    this.body.instanceMatrix.needsUpdate = true;
    this.glows.instanceMatrix.needsUpdate = true;
    this.drones.instanceMatrix.needsUpdate = true;
    this.droneLights.instanceMatrix.needsUpdate = true;
    this.glows.material.opacity = 0.4 + Math.sin(this.t * 4) * 0.2;
  }
}
