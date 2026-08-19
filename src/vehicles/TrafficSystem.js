import * as THREE from 'three';
import { mergeGeos, mulberry32, coastX } from '../core/utils.js';

function cr(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  const x = 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
  const y = 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
  const z = 0.5 * ((2 * p1.z) + (-p0.z + p2.z) * t + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 + (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3);
  return new THREE.Vector3(x, y, z);
}

function sampleClosed(pts, t) {
  const n = pts.length;
  const i = Math.floor(t * n) % n;
  const f = (t * n) % 1;
  const p0 = pts[(i - 1 + n) % n], p1 = pts[i % n], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
  return cr(p0, p1, p2, p3, f);
}

function sampleOpen(pts, t) {
  const seg = Math.min(Math.floor(t * (pts.length - 1)), pts.length - 2);
  const f = (t * (pts.length - 1)) % 1;
  return cr(pts[seg], pts[seg + 1], pts[Math.min(seg + 2, pts.length - 1)], pts[Math.min(seg + 3, pts.length - 1)], f);
}

function ring(r, n, y) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  return pts;
}

function line(x0, z0, x1, z1, y, n = 14) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    pts.push(new THREE.Vector3(x0 + (x1 - x0) * t, y + Math.sin(t * Math.PI) * 4, z0 + (z1 - z0) * t));
  }
  return pts;
}

function carGeometry() {
  return mergeGeos([
    { geo: new THREE.BoxGeometry(1.7, 0.5, 3.1), at: [0, 0.35, 0], rot: [0, 0, 0], scale: 1 },
    { geo: new THREE.BoxGeometry(1.45, 0.52, 1.55), at: [0, 0.82, -0.15], rot: [0, 0, 0], scale: 1 },
    { geo: new THREE.CylinderGeometry(0.16, 0.16, 0.5, 6), at: [-0.62, -0.12, 0.8], rot: [0, 0, 0], scale: 1 }
  ]);
}

function cargoGeometry() {
  return mergeGeos([
    { geo: new THREE.BoxGeometry(2.7, 1.15, 4.4), at: [0, 0.6, 0], rot: [0, 0, 0], scale: 1 },
    { geo: new THREE.BoxGeometry(2.9, 0.4, 4.6), at: [0, 0.22, 0], rot: [0, 0, 0], scale: 1 },
    { geo: new THREE.BoxGeometry(0.5, 0.8, 0.8), at: [0, 1.45, -0.6], rot: [0, 0, 0], scale: 1 }
  ]);
}

function busGeometry() {
  return mergeGeos([
    { geo: new THREE.CylinderGeometry(1.05, 1.15, 6.4, 10), at: [0, 0.75, 0], rot: [Math.PI / 2, 0, 0], scale: 1 },
    { geo: new THREE.BoxGeometry(1.3, 0.5, 5.6), at: [0, 1.35, 0], rot: [0, 0, 0], scale: 1 }
  ]);
}

function aircraftGeometry() {
  return mergeGeos([
    { geo: new THREE.CylinderGeometry(0.55, 0.75, 7.2, 10), at: [0, 0.3, 0], rot: [Math.PI / 2, 0, 0], scale: 1 },
    { geo: new THREE.BoxGeometry(7.4, 0.14, 1.6), at: [0, 0.55, 0.4], rot: [0, 0, 0], scale: 1 },
    { geo: new THREE.BoxGeometry(2.2, 0.1, 1.1), at: [0, 0.95, -2.6], rot: [0, 0, 0], scale: 1 },
    { geo: new THREE.BoxGeometry(0.7, 1.1, 0.9), at: [0, 0.6, -3.5], rot: [0, 0, 0], scale: 1 },
    { geo: new THREE.BoxGeometry(1.6, 0.3, 0.6), at: [0, 0.42, 3.6], rot: [0, 0, 0], scale: 1 }
  ]);
}

function shuttleGeometry() {
  return mergeGeos([
    { geo: new THREE.CylinderGeometry(1.6, 2.6, 8, 10), at: [0, 0, 0], rot: [Math.PI / 2, 0, 0], scale: 1 },
    { geo: new THREE.ConeGeometry(1.6, 3.4, 10), at: [0, 0, 5.6], rot: [Math.PI / 2, 0, 0], scale: 1 },
    { geo: new THREE.BoxGeometry(4.6, 0.2, 2.6), at: [0, -0.6, 0], rot: [0, 0, 0], scale: 1 }
  ]);
}

const CORRIDORS = [
  { name: 'ringLow', y: 40, closed: true, pts: ring(880, 26, 40) },
  { name: 'ringMid', y: 58, closed: true, pts: ring(1750, 30, 58) },
  { name: 'coreLoop', y: 72, closed: true, pts: ring(440, 20, 72) },
  { name: 'ringHigh', y: 195, closed: true, pts: ring(4300, 38, 195) },
  { name: 'beach', y: 45, closed: false, pts: (() => {
    const pts = [];
    for (let z = -4600; z <= 4600; z += 360) {
      pts.push(new THREE.Vector3(coastX(z) - 260, 45, z));
    }
    return pts;
  })() },
  { name: 'radialBeach', y: 85, closed: false, pts: line(0, 0, coastX(200) - 300, 200, 85) },
  { name: 'radialPort', y: 115, closed: false, pts: line(0, 130, 0, 3200, 115) },
  { name: 'radialObs', y: 100, closed: false, pts: line(0, 0, 2200, 1600, 100, 18) },
  { name: 'radialUni', y: 95, closed: false, pts: line(0, 0, 0, -900, 95) },
  { name: 'eastWest', y: 235, closed: false, pts: line(-3300, 500, coastX(500) + 500, 500, 235, 24) },
  { name: 'northSouth', y: 215, closed: false, pts: line(0, -3400, 0, 5200, 215, 30) },
  { name: 'airway1', y: 540, closed: false, pts: line(-4000, 2600, 4200, -2600, 540, 18) },
  { name: 'airway2', y: 800, closed: false, pts: line(-2600, -2600, 3400, 3400, 800, 16) },
  { name: 'orbitDescent', y: 1400, closed: false, pts: (() => {
    const pts = [];
    const n = 18;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      pts.push(new THREE.Vector3(
        -3600 + 3600 * t,
        1700 - t * t * 1400,
        -3600 + (6900) * t
      ));
    }
    return pts;
  })() }
];

const ROLES = [
  { id: 'car', geo: 'car', speed: 16, scale: 1, light: 0xffe8b8, glow: 0xfff0d0 },
  { id: 'car2', geo: 'car', speed: 20, scale: 1, light: 0xffe8b8, glow: 0xfff0d0 },
  { id: 'car3', geo: 'car', speed: 24, scale: 1, light: 0xfff0e0, glow: 0xd8ecff },
  { id: 'taxi', geo: 'taxi', speed: 26, scale: 1, light: 0xffd070, glow: 0xfff0c0 },
  { id: 'cargo', geo: 'cargo', speed: 12, scale: 1.15, light: 0x80e0c0, glow: 0x9fe8ff },
  { id: 'bus', geo: 'bus', speed: 18, scale: 1, light: 0xd8f0ff, glow: 0xcfe8ff },
  { id: 'emergency', geo: 'emergency', speed: 42, scale: 1, light: 0xff5040, glow: 0xffe0e0 },
  { id: 'aircraft', geo: 'aircraft', speed: 65, scale: 1, light: 0xfff0e0, glow: 0xbfe0ff },
  { id: 'aircraft2', geo: 'aircraft', speed: 48, scale: 1.4, light: 0xfff0e0, glow: 0xbfe0ff },
  { id: 'shuttle', geo: 'shuttle', speed: 85, scale: 1.6, light: 0xffe8c0, glow: 0x9fd8ff }
];

export class TrafficSystem {
  constructor(scene, sim) {
    this.scene = scene;
    this.sim = sim;
    this.rng = mulberry32(5150);
    this.vehicles = [];
    this.t = 0;
  }

  build() {
    const geos = {
      car: carGeometry(),
      taxi: carGeometry(),
      cargo: cargoGeometry(),
      bus: busGeometry(),
      aircraft: aircraftGeometry(),
      shuttle: shuttleGeometry()
    };
    const bodyMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
    const glowGeo = new THREE.SphereGeometry(0.32, 6, 5);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.9, vertexColors: true,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
    });
    const navGeo = new THREE.SphereGeometry(0.14, 4, 3);
    const navMatA = new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0, vertexColors: true, toneMapped: false
    });
    const navMatB = navMatA.clone();

    const n = this.sim.isMobile ? 70 : 150;
    this.body = new THREE.InstancedMesh(geos.car, bodyMat, n);
    this.glow = new THREE.InstancedMesh(glowGeo, glowMat, n);
    this.navA = new THREE.InstancedMesh(navGeo, navMatA, n);
    this.navB = new THREE.InstancedMesh(navGeo, navMatB, n);
    this.body.frustumCulled = false;
    this.glow.frustumCulled = false;
    this.navA.frustumCulled = false;
    this.navB.frustumCulled = false;

    const c = new THREE.Color();
    const palettes = [
      [0xd8e8ec, 0x9fb8c0, 0x7fd0b8, 0xb8a8d8, 0xd8b880, 0x88b0d8, 0xe8d8a8],
      [0xcfe0e8, 0x8fb0c0, 0x6fc0a8, 0xa898c8, 0xc8a870, 0x78a0c8, 0xd8c898]
    ];

    let idx = 0;
    const add = (roleIdx, corridor, t0, phase, offset) => {
      const role = ROLES[roleIdx % ROLES.length];
      this.vehicles.push({
        i: idx,
        geo: role.geo,
        role: role.id,
        corr: corridor,
        t: t0,
        phase,
        offset,
        speed: role.speed,
        scale: role.scale,
        dir: corridor.closed ? 1 : (Math.random() < 0.5 ? 1 : -1),
        yaw: 0
      });
      const pal = palettes[idx % 2];
      c.setHex(pal[Math.floor(this.rng() * pal.length)]);
      if (role.geo === 'taxi') c.setHex(0xffd680);
      if (role.id === 'emergency') c.setHex(0xf0f4f6);
      if (role.geo === 'cargo') c.setHex(0x9aa8b0);
      if (role.geo === 'bus') c.setHex(0xbfe8e0);
      if (role.geo === 'aircraft') c.setHex(0xe8f0f4);
      if (role.geo === 'shuttle') c.setHex(0xd0dce8);
      this.body.setColorAt(idx, c);
      c.setHex(role.glow);
      this.glow.setColorAt(idx, c);
      c.setHex(role.light);
      this.navA.setColorAt(idx, c);
      this.navB.setColorAt(idx, c);
      idx++;
    };

    const carCounts = [22, 24, 8, 10, 6, 4, 6, 4, 2, 6, 10, 0, 0, 0];
    CORRIDORS.forEach((corr, ci) => {
      const count = carCounts[ci];
      for (let k = 0; k < count; k++) {
        const role = this.rng();
        const ri = role < 0.55 ? 0 : role < 0.75 ? 1 : role < 0.88 ? 2 : role < 0.95 ? 3 : 5;
        add(ri, corr, this.rng(), this.rng() * 2, (this.rng() - 0.5) * 4);
      }
    });
    add(4, CORRIDORS[0], this.rng(), this.rng() * 2, (this.rng() - 0.5) * 4);
    add(4, CORRIDORS[1], this.rng(), this.rng() * 2, (this.rng() - 0.5) * 4);
    add(4, CORRIDORS[3], this.rng(), this.rng() * 2, (this.rng() - 0.5) * 4);
    add(4, CORRIDORS[9], this.rng(), this.rng() * 2, (this.rng() - 0.5) * 4);
    add(6, CORRIDORS[1], this.rng(), this.rng() * 2, (this.rng() - 0.5) * 4);
    add(6, CORRIDORS[9], this.rng(), this.rng() * 2, (this.rng() - 0.5) * 4);

    const nAircraft = this.sim.isMobile ? 2 : 4;
    for (let k = 0; k < nAircraft; k++) add(7, CORRIDORS[11], this.rng(), k * 0.7, 0);
    for (let k = 0; k < 2; k++) add(8, CORRIDORS[12], this.rng(), k * 0.9, 0);
    for (let k = 0; k < 2; k++) add(9, CORRIDORS[13], 0.15 + k * 0.5, k * 0.5, 0);

    while (idx < n) {
      add(0, CORRIDORS[Math.floor(this.rng() * 4)], this.rng(), this.rng() * 2, (this.rng() - 0.5) * 4);
    }

    this.scene.add(this.body, this.glow, this.navA, this.navB);
  }

  update(dt, night) {
    this.t += dt;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    const yAxis = new THREE.Vector3(0, 1, 0);
    const blink = (this.t * 1.4) % 2 < 1;

    for (const veh of this.vehicles) {
      const corr = veh.corr;
      veh.t += (dt * veh.speed * veh.dir) / (corr.closed ? 900 : 1500);
      if (corr.closed) {
        if (veh.t >= 1) veh.t -= 1;
        if (veh.t < 0) veh.t += 1;
      } else {
        if (veh.t >= 1) {
          if (corr.name === 'beach' || corr.name === 'orbitDescent') { veh.t = 1 - 1e-4; veh.dir = -1; }
          else { veh.t -= 1; }
        }
        if (veh.t <= 0 && corr.name === 'beach') { veh.t = 1e-4; veh.dir = 1; }
      }
      const pos = corr.closed ? sampleClosed(corr.pts, veh.t) : sampleOpen(corr.pts, Math.max(0, Math.min(1, veh.t)));
      const pos2 = corr.closed ? sampleClosed(corr.pts, (veh.t + 0.004) % 1) : sampleOpen(corr.pts, Math.max(0, Math.min(1, veh.t + 0.004 * veh.dir)));

      if (veh.offset) {
        const dx = pos2.x - pos.x, dz = pos2.z - pos.z;
        const dl = Math.hypot(dx, dz) || 1;
        pos.x += (-dz / dl) * veh.offset;
        pos.z += (dx / dl) * veh.offset;
      }
      const bob = veh.geo === 'shuttle' ? Math.sin(this.t * 0.4 + veh.phase) * 3 : Math.sin(this.t * 1.3 + veh.phase) * 0.35;
      v.set(pos.x, pos.y + bob + 1.2, pos.z);
      const dx = pos2.x - pos.x, dz = pos2.z - pos.z;
      const yaw = Math.atan2(dx, dz);
      q.setFromAxisAngle(yAxis, yaw);
      s.setScalar(veh.scale);
      m.compose(v, q, s);
      this.body.setMatrixAt(veh.i, m);

      const gs = veh.geo === 'aircraft' || veh.geo === 'shuttle' ? 3 : 1.1;
      v.y -= 0.7;
      s.setScalar(gs);
      m.compose(v, q, s);
      this.glow.setMatrixAt(veh.i, m);

      const activeA = (veh.phase % 2) < 1 === blink;
      v.y += 1.1;
      s.setScalar(1);
      m.compose(v, q, s);
      if (activeA) this.navA.setMatrixAt(veh.i, m);
      else {
        s.setScalar(0.0001);
        m.compose(v, q, s);
        this.navA.setMatrixAt(veh.i, m);
      }
      if (!activeA) {
        s.setScalar(1);
        m.compose(v, q, s);
        this.navB.setMatrixAt(veh.i, m);
      } else {
        s.setScalar(0.0001);
        m.compose(v, q, s);
        this.navB.setMatrixAt(veh.i, m);
      }
    }
    this.body.instanceMatrix.needsUpdate = true;
    this.glow.instanceMatrix.needsUpdate = true;
    this.navA.instanceMatrix.needsUpdate = true;
    this.navB.instanceMatrix.needsUpdate = true;

    const light = 0.15 + night * 0.75;
    this.navA.material.opacity = blink ? light : 0;
    this.navB.material.opacity = blink ? 0 : light;
    this.glow.material.opacity = 0.25 + night * 0.6;
  }
}
