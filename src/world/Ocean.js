import * as THREE from 'three';
import { mulberry32, mergeGeos, coastX } from '../core/utils.js';

const VERT = `
uniform float uTime;
varying vec3 vWPos;
varying vec3 vNorm;
void main() {
  vec3 p = position;
  float h = sin(p.x * 0.9 + uTime * 1.5) * 0.85
          + sin(p.z * 0.7 - uTime * 1.1) * 0.55
          + sin((p.x + p.z) * 0.35 + uTime * 0.7) * 0.35;
  float e = 1.0;
  float hx = sin((p.x + e) * 0.9 + uTime * 1.5) + sin(p.z * 0.7 - uTime * 1.1) + sin((p.x + e + p.z) * 0.35 + uTime * 0.7);
  float hz = sin(p.x * 0.9 + uTime * 1.5) + sin((p.z + e) * 0.7 - uTime * 1.1) + sin((p.x + p.z + e) * 0.35 + uTime * 0.7);
  p.y += h;
  vNorm = normalize(vec3(hx - h, e, hz - h));
  vWPos = (modelMatrix * vec4(p, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const FRAG = `
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uMoonDir;
uniform vec3 uSkyCol;
uniform vec3 uDeepCol;
uniform vec3 uFogCol;
uniform float uFogDensity;
uniform float uNight;
uniform float uTime;
uniform float uCoast0;
uniform float uCoastA1;
uniform float uCoastF1;
uniform float uCoastA2;
uniform float uCoastF2;
varying vec3 vWPos;
varying vec3 vNorm;

float coastF(float z) {
  return uCoast0 + sin(z * uCoastF1) * uCoastA1 + sin(z * uCoastF2) * uCoastA2;
}

void main() {
  float coast = coastF(vWPos.z);
  float d = vWPos.x - coast;
  if (d < -3.0) discard;
  vec3 n = normalize(vNorm);
  vec3 v = normalize(cameraPosition - vWPos);
  float ndv = max(dot(n, v), 0.0);
  float fres = pow(1.0 - ndv, 2.4);
  vec3 col = mix(uDeepCol, uSkyCol, fres * 0.7);

  float foam = clamp(1.0 - d / 18.0, 0.0, 1.0);
  foam *= 0.45 + 0.55 * sin(vWPos.z * 0.8 + uTime * 1.7 + vWPos.x * 0.6);
  foam *= smoothstep(-3.0, 7.0, d);
  col += vec3(0.55, 0.62, 0.63) * foam * (0.35 + uNight * 0.65);

  float glint = sin(vWPos.x * 0.9 + uTime * 2.0) * sin(vWPos.z * 0.7 - uTime * 1.3);
  col += vec3(0.72, 0.5, 0.34) * glint * 0.04 * uNight;

  vec3 rm = reflect(-uMoonDir, n);
  float mspec = pow(max(dot(rm, v), 0.0), 240.0);
  col += vec3(0.75, 0.82, 0.95) * mspec * 1.4 * uNight;
  col += vec3(0.4, 0.46, 0.55) * pow(max(dot(rm, v), 0.0), 32.0) * 0.14 * uNight;

  vec3 r = reflect(-uSunDir, n);
  float spec = pow(max(dot(r, v), 0.0), 110.0);
  col += uSunCol * spec * 1.5 * (1.0 - uNight * 0.85);

  col = mix(col, uDeepCol * 0.5 + uSkyCol * 0.06, uNight * 0.45);

  float dist = length(cameraPosition - vWPos);
  float fogF = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
  col = mix(col, uFogCol, fogF);
  gl_FragColor = vec4(col, 0.985);
}
`;

function palmFrondFan() {
  const parts = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.24;
    parts.push({
      geo: new THREE.BoxGeometry(3.6, 0.07, 0.9),
      at: [Math.cos(a) * 1.4, 6.4, Math.sin(a) * 1.4],
      rot: [0.62 + (i % 2) * 0.1, a, 0],
      scale: 1
    });
  }
  return mergeGeos(parts);
}

export class Ocean {
  constructor(scene, collision, reg) {
    this.scene = scene;
    this.collision = collision;
    this.reg = reg;
    this.rng = mulberry32(90210);
    this.uniforms = {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uSunCol: { value: new THREE.Color(0xfff0d0) },
      uMoonDir: { value: new THREE.Vector3(0.5, 0.3, 0.8) },
      uSkyCol: { value: new THREE.Color(0x0a141e) },
      uDeepCol: { value: new THREE.Color(0x04121a) },
      uFogCol: { value: new THREE.Color(0x0a141e) },
      uFogDensity: { value: 0.00028 },
      uNight: { value: 1 },
      uCoast0: { value: 2750 },
      uCoastA1: { value: 180 },
      uCoastF1: { value: 0.0009 },
      uCoastA2: { value: 90 },
      uCoastF2: { value: 0.0023 }
    };
    this.night = 1;
    this.t = 0;
  }

  build() {
    this.mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: true,
      side: THREE.DoubleSide
    });
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(20000, 16000, 64, 48), this.mat);
    this.water.rotation.x = -Math.PI / 2;
    this.water.position.set(5600, 0.05, 0);
    this.scene.add(this.water);

    this._beach();
    this._promenade();
    this._palms();
    this._vessel();
    this._platforms();
    this._tower();
  }

  _ribbon(zMin, zMax, xOffIn, xOffOut, colors) {
    const geo = new THREE.BufferGeometry();
    const pos = [];
    const col = [];
    const idx = [];
    const steps = Math.ceil((zMax - zMin) / 24);
    for (let i = 0; i <= steps; i++) {
      const z = zMin + ((zMax - zMin) * i) / steps;
      const c = coastX(z);
      const xi = c + xOffIn;
      const xo = c + xOffOut;
      const y = 0.025 + Math.sin(z * 0.05) * 0.02;
      pos.push(xi, y, z);
      pos.push(xo, y, z);
      col.push(colors[0][0], colors[0][1], colors[0][2]);
      col.push(colors[1][0], colors[1][1], colors[1][2]);
      if (i > 0) {
        const b = i * 2;
        idx.push(b - 2, b - 1, b, b - 1, b + 1, b);
      }
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
    m.receiveShadow = true;
    this.scene.add(m);
    return m;
  }

  _beach() {
    this.wetSand = this._ribbon(-4800, 4800, -2, -34, [[0.30, 0.27, 0.24], [0.44, 0.38, 0.31]]);
    this.drySand = this._ribbon(-4800, 4800, -34, -120, [[0.44, 0.38, 0.31], [0.55, 0.47, 0.38]]);
  }

  _promenade() {
    const geo = new THREE.BufferGeometry();
    const pos = [];
    const idx = [];
    const steps = Math.ceil(9600 / 20);
    for (let i = 0; i <= steps; i++) {
      const z = -4800 + (9600 * i) / steps;
      const c = coastX(z);
      pos.push(c - 122, 0.3, z);
      pos.push(c - 108, 0.3, z);
      if (i > 0) {
        const b = i * 2;
        idx.push(b - 2, b - 1, b, b - 1, b + 1, b);
      }
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const prom = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x9aa5a0, roughness: 0.6, metalness: 0.25 }));
    prom.receiveShadow = true;
    this.scene.add(prom);
    this.collision.addBox(
      new THREE.Vector3(coastX(0) - 124, 0, -4800),
      new THREE.Vector3(coastX(0) - 106, 0.5, 4800),
      true, 'promenade'
    );

    const railGeo = new THREE.BoxGeometry(0.5, 1.3, 14);
    const railMat = new THREE.MeshStandardMaterial({ color: 0x8a9598, roughness: 0.5, metalness: 0.5 });
    const nRails = Math.floor(9600 / 26);
    this.rails = new THREE.InstancedMesh(railGeo, railMat, nRails);
    const m = new THREE.Matrix4();
    const v = new THREE.Vector3();
    for (let i = 0; i < nRails; i++) {
      const z = -4800 + (9600 * i) / nRails;
      v.set(coastX(z) - 121, 1.05, z);
      m.makeTranslation(v.x, v.y, v.z);
      this.rails.setMatrixAt(i, m);
    }
    this.scene.add(this.rails);

    const lampSpots = [];
    for (let z = -4600; z <= 4600; z += 72) lampSpots.push(z);
    this.promoPoles = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.28, 0.4, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0x9aa5a0, metalness: 0.6, roughness: 0.4 }),
      lampSpots.length
    );
    this.promoHeads = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.62, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0xfff2cf, transparent: true, opacity: 0.9, toneMapped: false }),
      lampSpots.length
    );
    lampSpots.forEach((z, i) => {
      const x = coastX(z) - 128;
      v.set(x, 4, z);
      m.makeTranslation(v.x, v.y, v.z);
      this.promoPoles.setMatrixAt(i, m);
      v.y = 8.1;
      m.makeTranslation(v.x, v.y, v.z);
      this.promoHeads.setMatrixAt(i, m);
      this.collision.addBox(
        new THREE.Vector3(x - 0.5, 0, z - 0.5),
        new THREE.Vector3(x + 0.5, 8.4, z + 0.5),
        false, 'beachlamp'
      );
    });
    this.scene.add(this.promoPoles, this.promoHeads);
  }

  _palms() {
    const n = 90;
    this.palmTrunks = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.2, 0.38, 6.4, 6),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }),
      n
    );
    this.palmFronds = new THREE.InstancedMesh(
      palmFrondFan(),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }),
      n
    );
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    const col = new THREE.Color();
    const axis = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < n; i++) {
      const z = -4700 + this.rng() * 9400;
      const c = coastX(z);
      const x = c - 40 - this.rng() * 85;
      const rot = this.rng() * Math.PI * 2;
      q.setFromAxisAngle(axis, rot);
      v.set(x, 0.02, z);
      s.setScalar(0.9 + this.rng() * 0.7);
      m.compose(v, q, s);
      this.palmTrunks.setMatrixAt(i, m);
      this.palmFronds.setMatrixAt(i, m);
      const g = 0.5 + this.rng() * 0.3;
      col.setRGB(0.45 * g, 0.52 * g, 0.45 * g);
      this.palmFronds.setColorAt(i, col);
      col.setRGB(0.45 * g, 0.38 * g, 0.3 * g);
      this.palmTrunks.setColorAt(i, col);
    }
    this.palmTrunks.castShadow = true;
    this.palmFronds.castShadow = true;
    this.scene.add(this.palmTrunks, this.palmFronds);
  }

  _vessel() {
    this.ship = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x24333c, roughness: 0.7, metalness: 0.2 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x3a4a55, roughness: 0.6, metalness: 0.3 });
    const glow = (c, o = 0.9) => new THREE.MeshBasicMaterial({
      color: c, transparent: true, opacity: o, toneMapped: false
    });

    const hull = new THREE.Mesh(new THREE.BoxGeometry(20, 6, 92), hullMat);
    hull.position.y = 3;
    this.ship.add(hull);
    const bow = new THREE.Mesh(new THREE.BoxGeometry(16, 4, 14), hullMat);
    bow.position.set(0, 5, 46);
    this.ship.add(bow);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(17, 1.6, 70), deckMat);
    deck.position.set(0, 7.4, -6);
    this.ship.add(deck);

    for (let i = 0; i < 6; i++) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(14, 6, 11), new THREE.MeshStandardMaterial({
        color: i % 2 ? 0x8a6a4a : 0x6a8a9a, roughness: 0.8
      }));
      box.position.set(0, 11 + (i % 2) * 6, -26 + i * 11);
      this.ship.add(box);
    }

    const superSt = new THREE.Mesh(new THREE.BoxGeometry(12, 10, 18), deckMat);
    superSt.position.set(0, 15, 26);
    this.ship.add(superSt);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(8, 2, 10), glow(0xffe9c0, 0.8));
    bridge.position.set(0, 20.5, 30);
    this.ship.add(bridge);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 14, 5), hullMat);
    mast.position.set(0, 23, 20);
    this.ship.add(mast);

    this.navLights = [];
    const red = new THREE.Mesh(new THREE.SphereGeometry(0.6, 5, 4), glow(0xff5040, 0.95));
    red.position.set(-9, 9, -44);
    this.ship.add(red);
    const green = new THREE.Mesh(new THREE.SphereGeometry(0.6, 5, 4), glow(0x40ff80, 0.95));
    green.position.set(9, 9, -44);
    this.ship.add(green);
    this.navLights.push(red.material, green.material);

    this.ship.position.set(coastX(1200) + 780, 0, 1200);
    this.scene.add(this.ship);
    this.shipDir = 1;
  }

  _platforms() {
    this.platforms = [];
    const spots = [[-1900, 500], [-650, 550], [1550, 460]];
    const padMat = new THREE.MeshStandardMaterial({ color: 0x8a9698, roughness: 0.5, metalness: 0.5 });
    const glow = (c, o = 0.9) => new THREE.MeshBasicMaterial({
      color: c, transparent: true, opacity: o, toneMapped: false
    });
    spots.forEach(([z, r], i) => {
      const g = new THREE.Group();
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.06, 1.6, 20), padMat);
      pad.position.y = 0.8;
      g.add(pad);
      const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.82, r * 0.9, 24), glow(0x9ff0d0, 0.55));
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 1.7;
      g.add(ring);
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 3, 26, 8), padMat);
      tower.position.y = 14;
      g.add(tower);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.8, 6, 5), glow(0xbfe8ff, 0.95));
      beacon.position.y = 28;
      g.add(beacon);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(6, 8, 6), new THREE.MeshStandardMaterial({
        color: 0xdfe8ea, roughness: 0.5
      }));
      dome.position.set(-r * 0.35, 5.4, 0);
      g.add(dome);
      g.position.set(coastX(z) + r + 90, 0, z);
      this.scene.add(g);
      this.platforms.push({ group: g, phase: i * 1.7, beacon });
      this.collision.addBox(
        new THREE.Vector3(g.position.x - r * 1.1, 0, z - r * 1.1),
        new THREE.Vector3(g.position.x + r * 1.1, 30, z + r * 1.1),
        false, 'platform'
      );
    });
  }

  _tower() {
    const z = 420;
    const x = coastX(z) - 155;
    const g = new THREE.Group();
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x6d9bc0, roughness: 0.4, metalness: 0.3,
      emissive: 0xffffff, emissiveIntensity: 0
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(24, 27, 3, 16), new THREE.MeshStandardMaterial({
      color: 0xdfe8ea, roughness: 0.6
    }));
    base.position.y = 1.5;
    g.add(base);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 6.5, 104, 12), glassMat);
    shaft.position.y = 55;
    g.add(shaft);
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(13, 14, 1.4, 16), new THREE.MeshStandardMaterial({
      color: 0xdfe8ea, roughness: 0.6
    }));
    deck.position.y = 107;
    g.add(deck);
    const glow = (c, o = 0.9) => new THREE.MeshBasicMaterial({
      color: c, transparent: true, opacity: o, toneMapped: false
    });
    const crown = new THREE.Mesh(new THREE.TorusGeometry(9, 1.2, 6, 24), glow(0xbfe8ff, 0.9));
    crown.position.y = 111;
    crown.rotation.x = Math.PI / 2;
    g.add(crown);
    this.beachBeacon = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 6), glow(0x9ff0d0, 0.95));
    this.beachBeacon.position.y = 115;
    g.add(this.beachBeacon);
    g.position.set(x, 0, z);
    this.scene.add(g);
    this.towerMesh = g;
    this.collision.addBox(
      new THREE.Vector3(x - 8, 0, z - 8),
      new THREE.Vector3(x + 8, 108, z + 8),
      false, 'beachtower'
    );
    if (this.reg) this.reg.push({
      mesh: shaft,
      label: 'OCEAN OBSERVATION TOWER — [E] INSPECT',
      action: 'info-beachobs'
    });
  }

  waterLevelAt(x, z) {
    if (x > coastX(z)) return 0.05;
    return -Infinity;
  }

  update(dt, sunDir, sunCol, moonDir, skyCol, fogCol, fogDensity, night) {
    this.t += dt;
    this.night = night;
    const u = this.uniforms;
    u.uTime.value += dt;
    u.uSunDir.value.copy(sunDir);
    u.uSunCol.value.copy(sunCol);
    if (moonDir) u.uMoonDir.value.copy(moonDir);
    u.uSkyCol.value.copy(skyCol);
    u.uFogCol.value.copy(fogCol);
    u.uFogDensity.value = fogDensity;
    u.uNight.value = night;

    this.shipDir = this.t % 1000 < 500 ? 1 : -1;
    this.ship.position.z += this.shipDir * 5.5 * dt;
    if (this.ship.position.z > 4000) this.shipDir = -1;
    if (this.ship.position.z < -4000) this.shipDir = 1;
    this.ship.position.y = Math.sin(this.t * 0.9) * 0.3;
    this.ship.rotation.y = this.shipDir > 0 ? Math.PI : 0;
    this.ship.rotation.z = Math.sin(this.t * 1.3) * 0.01;
    for (const m of this.navLights) {
      m.opacity = 0.4 + Math.sin(this.t * 3.2) * 0.35;
    }

    for (const p of this.platforms) {
      p.group.position.y = Math.sin(this.t * 0.8 + p.phase) * 0.22;
      p.beacon.material.opacity = 0.55 + Math.sin(this.t * 2.6 + p.phase) * 0.4;
    }

    this.beachBeacon.material.opacity = 0.5 + Math.sin(this.t * 3) * 0.4;
    this.promoHeads.material.opacity = 0.2 + night * 0.75;
  }

  setNight(n) {
    this.night = n;
  }
}
