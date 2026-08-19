import * as THREE from 'three';
import { makeCanvasTexture, mulberry32 } from '../core/utils.js';

function glassTexture() {
  return makeCanvasTexture(128, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, '#6d9bc0');
    g.addColorStop(1, '#8fbfdc');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    for (let y = 6; y < s - 4; y += 16) {
      for (let x = 5; x < s - 4; x += 13) {
        ctx.fillStyle = Math.random() > 0.3 ? 'rgba(215,240,255,0.6)' : 'rgba(255,255,255,0.92)';
        ctx.fillRect(x, y, 7, 9);
      }
    }
  });
}

function ceramicTexture() {
  return makeCanvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#e8e4da';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(120,110,95,0.35)';
    ctx.lineWidth = 2;
    for (let y = 0; y < s; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y);
      ctx.stroke();
    }
    for (let y = 8; y < s; y += 22) {
      for (let x = 8; x < s; x += 18) {
        ctx.fillStyle = 'rgba(120,140,160,0.35)';
        ctx.fillRect(x, y, 9, 12);
      }
    }
  });
}

function darkMetalTexture() {
  return makeCanvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#8f959b';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(30,40,50,0.5)';
    ctx.lineWidth = 3;
    for (let y = 0; y < s; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y + 12);
      ctx.lineTo(s, y + 12);
      ctx.stroke();
    }
  });
}

export class Landmarks {
  constructor(scene, collision, reg, opts = {}) {
    this.scene = scene;
    this.collision = collision;
    this.reg = reg;
    this.opts = opts;
    this.interactables = [];
    this.updateFns = [];
    this.rng = mulberry32(2024);
    this.glassMat = new THREE.MeshStandardMaterial({
      map: glassTexture(),
      emissive: new THREE.Color(0xffffff),
      emissiveMap: null,
      emissiveIntensity: 0,
      roughness: 0.5,
      metalness: 0.3
    });
    this.glassMat.emissiveMap = this.glassMat.map;
    this.ceramicMat = new THREE.MeshStandardMaterial({
      map: ceramicTexture(),
      emissive: new THREE.Color(0xffffff),
      emissiveMap: null,
      emissiveIntensity: 0,
      roughness: 0.85,
      metalness: 0.05
    });
    this.ceramicMat.emissiveMap = this.ceramicMat.map;
    this.metalMat = new THREE.MeshStandardMaterial({
      map: darkMetalTexture(),
      roughness: 0.45,
      metalness: 0.7
    });
    this.whiteMat = new THREE.MeshStandardMaterial({ color: 0xeef2f0, roughness: 0.8, metalness: 0.1 });
    this.darkMat = new THREE.MeshStandardMaterial({ color: 0x2c343c, roughness: 0.6, metalness: 0.4 });
    this.night = 0;
    this.domeOpen = 0;
  }

  box(cx, cy, cz, sx, sy, sz, walkable = false, name = '') {
    this.collision.addBox(
      new THREE.Vector3(cx - sx / 2, cy, cz - sz / 2),
      new THREE.Vector3(cx + sx / 2, cy + sy, cz + sz / 2),
      walkable, name
    );
  }

  glow(color, intensity = 1.2) {
    return new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
    });
  }

  add(mesh, cast = true, x = 0, y = 0, z = 0) {
    if (mesh instanceof THREE.Mesh) {
      mesh.castShadow = cast;
      this.scene.add(mesh);
      return mesh;
    }
    if (mesh instanceof THREE.Object3D) {
      this.scene.add(mesh);
      return mesh;
    }
    const m = new THREE.Mesh(mesh, cast);
    m.position.set(x, y, z);
    m.castShadow = true;
    this.scene.add(m);
    return m;
  }

  register(label, action, mesh) {
    const item = { label, action, mesh };
    this.interactables.push(item);
    return item;
  }

  build() {
    this._core();
    this._plaza();
    this._observatory();
    this._museum();
    this._fusion();
    this._university();
    this._farms();
    this._transitHub();
    this._elevatedRing();
    this._lamps();
    this._interior();
  }

  _core() {
    const add = (geo, mat, x, y, z, sy = 1) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      if (sy !== 1) m.scale.y = sy;
      return this.add(m);
    };

    this.plinth = add(new THREE.CylinderGeometry(58, 64, 6, 24), this.ceramicMat, 0, 3, 0);
    this.box(0, 0, 0, 128, 6, 128, false, 'plinth');

    this.coreTower = add(new THREE.CylinderGeometry(9, 30, 340, 14), this.glassMat, 0, 176, 0);
    this.box(0, 6, 0, 64, 340, 64, false, 'core');

    this.spineMat = this.glow(0xbfe8ff, 1);
    this.spine = add(new THREE.CylinderGeometry(1.8, 1.8, 336, 6), this.spineMat, 0, 174, 0);

    this.crown = add(new THREE.SphereGeometry(16, 14, 10), this.glow(0xe8f6ff, 1), 0, 360, 0);
    this.crownRing = add(new THREE.TorusGeometry(26, 2.4, 6, 32), this.glow(0xbfe8ff, 0.9), 0, 366, 0);

    this.ringPlat = add(new THREE.TorusGeometry(120, 9, 8, 56), this.whiteMat, 0, 132, 0);
    this.ringPlat.rotation.x = Math.PI / 2;

    const satPos = [];
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + i * Math.PI / 2;
      const x = Math.cos(a) * 130;
      const z = Math.sin(a) * 130;
      satPos.push({ x, z, a });
      const tower = add(new THREE.CylinderGeometry(4.5, 10, 150, 10), this.glassMat, x, 82, z);
      add(new THREE.CylinderGeometry(1, 1, 146, 5), this.spineMat, x, 80, z);
      this.box(x, 6, z, 22, 150, 22, false, 'satellite');
      this.box(x, 6, z, 12, 14, 12, false, 'satbase');
      void tower;

      const bx = Math.cos(a) * 80;
      const bz = Math.sin(a) * 80;
      const bridge = add(new THREE.BoxGeometry(2.2, 1.4, 96), this.whiteMat, bx, 137, bz);
      bridge.rotation.y = a + Math.PI / 2;
      this.box(bx, 137, bz, 2.2, 1.4, 96, true, 'bridge');
      void bridge;
    }

    const ringBoxes = 8;
    for (let i = 0; i < ringBoxes; i++) {
      const a0 = (i / ringBoxes) * Math.PI * 2;
      const a1 = ((i + 1) / ringBoxes) * Math.PI * 2;
      const am = (a0 + a1) / 2;
      const len = 120 * (a1 - a0) + 8;
      this.box(Math.cos(am) * 120, 132, Math.sin(am) * 120, len, 4, 18, true, 'ringplat');
    }

    this.deck = add(new THREE.CylinderGeometry(26, 30, 2, 24), this.whiteMat, 0, 368, 0);
    this.box(0, 368, 0, 56, 2, 56, true, 'deck');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      add(new THREE.BoxGeometry(2, 3, 2), this.whiteMat, Math.cos(a) * 26, 370, Math.sin(a) * 26);
    }

    this.streamGroup = new THREE.Group();
    this.scene.add(this.streamGroup);
    this.streams = [];
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 300, 6), this.glow(0x9fd8ff, 0.7));
      m.position.set(70 + i * 14, 160, 0);
      this.streamGroup.add(m);
      this.streams.push(m);
    }

    const gate = add(new THREE.BoxGeometry(26, 26, 3), this.glassMat, 0, 19, 132);
    gate.material = this.glassMat.clone();
    gate.material.emissiveIntensity = 0;
    this.glassMat.emissiveIntensity = 0;
    gate.material.map = this.glassMat.map;
    gate.material.emissiveMap = this.glassMat.emissiveMap;
    this.coreGate = gate;
    void gate;

    this.register('CIVILIZATION CORE — [E] INSPECT', 'info-core', this.coreTower);
    this.register('OBSERVATION DECK — [E] ASCEND', 'deck', this.deck);
  }

  _plaza() {
    const obsGeo = new THREE.CylinderGeometry(1.6, 2.4, 16, 5);
    const obsMat = new THREE.MeshStandardMaterial({ color: 0xd8d4c8, roughness: 0.7 });
    this.monuments = new THREE.InstancedMesh(obsGeo, obsMat, 8);
    const m = new THREE.Matrix4();
    const v = new THREE.Vector3();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.35;
      v.set(Math.cos(a) * 96, 8, Math.sin(a) * 96);
      m.makeTranslation(v.x, v.y, v.z);
      this.monuments.setMatrixAt(i, m);
      this.box(v.x, 0, v.z, 3, 16, 3, false, 'monument');
    }
    this.add(this.monuments, false);
  }

  _observatory() {
    const x = 2300, z = 1800, y = 26;
    this.obsBase = this.add(new THREE.CylinderGeometry(40, 46, 10, 20), this.whiteMat, x, y + 5, z);
    this.box(x, y, z, 92, 10, 92, false, 'obs');

    this.obsRing = this.add(new THREE.CylinderGeometry(36, 36, 13, 20), this.whiteMat, x, y + 13, z);

    this.obsDome = new THREE.Mesh(new THREE.SphereGeometry(30, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), this.whiteMat);
    this.obsDome.position.set(x, y + 25, z);
    this.add(this.obsDome, true);

    this.telescope = new THREE.Group();
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.4, 30, 10), this.metalMat);
    barrel.rotation.x = Math.PI / 2;
    this.telescope.add(barrel);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 3.8, 1.6, 10), this.glow(0xa8d8ff, 1));
    lens.rotation.x = Math.PI / 2;
    lens.position.z = -14;
    this.telescope.add(lens);
    this.telescope.position.set(x, y + 20, z);
    this.telescope.rotation.z = 0.35;
    this.add(this.telescope);

    const platform = this.add(new THREE.CylinderGeometry(30, 30, 1.4, 16), this.whiteMat, x, y + 36, z);
    this.box(x, y + 36, z, 60, 1.4, 60, true, 'obsdeck');
    void platform;

    this.stairs = [];
    for (let i = 0; i < 3; i++) {
      const st = this.add(new THREE.BoxGeometry(14, 1.4, 12 - i * 3), this.whiteMat, x + 62 + i * 2, y + 1 + i * 1.4, z);
      void st;
    }

    this.register('OBSERVATORY — [E] OBSERVE', 'observe', this.obsDome);
    this.updateFns.push(() => {
      const o = this.domeOpen;
      this.obsDome.position.y = y + 25 + o * 14;
      this.obsDome.rotation.z = -o * 0.9;
      this.telescope.rotation.x = 0.35 + o * 0.5;
    });
  }

  _museum() {
    const x = 880, z = 870;
    const hall = this.add(new THREE.BoxGeometry(70, 34, 40), this.ceramicMat, x, 17, z);
    this.box(x, 0, z, 70, 34, 40, false, 'museum');
    this.add(new THREE.BoxGeometry(46, 6, 30), this.glassMat, x, 37, z);
    this.add(new THREE.BoxGeometry(70, 2, 42), this.glow(0xffe9c0, 0.7), x, 35.6, z);

    const colGeo = new THREE.CylinderGeometry(1.6, 2, 14, 8);
    const colMat = this.whiteMat;
    this.columns = new THREE.InstancedMesh(colGeo, colMat, 8);
    const m = new THREE.Matrix4();
    const v = new THREE.Vector3();
    for (let i = 0; i < 8; i++) {
      v.set(x - 33 + i * 9.5, 8, z + 22);
      m.makeTranslation(v.x, v.y, v.z);
      this.columns.setMatrixAt(i, m);
    }
    this.add(this.columns, false);

    const door = this.add(new THREE.BoxGeometry(12, 18, 1.5), this.glow(0xffe9c0, 0.8), x, 9, z + 21);
    void door;
    this.register('MEMORY MUSEUM — [E] ENTER', 'enter-museum', hall);
  }

  _fusion() {
    const x = -820, z = 170;
    this.add(new THREE.CylinderGeometry(48, 54, 5, 20), this.metalMat, x, 2.5, z);
    this.box(x, 0, z, 108, 5, 108, false, 'fusionbase');

    this.fusionSphere = this.add(new THREE.SphereGeometry(24, 20, 14), this.glassMat, x, 26, z);
    this.fusionSphere.material = this.glassMat.clone();
    this.fusionSphere.material.transparent = true;
    this.fusionSphere.material.opacity = 0.82;
    this.fusionMat = this.fusionSphere.material;
    this.box(x, 6, z, 52, 44, 52, false, 'fusion');

    this.plasma = this.add(new THREE.SphereGeometry(9, 14, 10), this.glow(0x9ff0ff, 1.3), x, 26, z);
    this.fusionRing = this.add(new THREE.TorusGeometry(36, 4, 8, 30), this.glow(0x7fd8f0, 0.8), x, 30, z);
    this.fusionRing.rotation.x = 1.15;

    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      const px = x + Math.cos(a) * 60;
      const pz = z + Math.sin(a) * 60;
      const p = this.add(new THREE.CylinderGeometry(2.4, 3.4, 42, 8), this.metalMat, px, 21, pz);
      this.add(new THREE.SphereGeometry(3.4, 8, 6), this.glow(0x9ff0ff, 1), px, 42, pz);
      this.box(px, 0, pz, 7, 42, 7, false, 'pylon');
      void p;
    }

    this.register('FUSION ENERGY COMPLEX — [E] INSPECT', 'info-fusion', this.fusionSphere);
  }

  _university() {
    const x = -180, z = -800;
    const hall = this.add(new THREE.BoxGeometry(110, 22, 32), this.ceramicMat, x, 11, z);
    this.box(x, 0, z, 110, 22, 32, false, 'uni');
    this.add(new THREE.BoxGeometry(60, 16, 22), this.ceramicMat, x - 90, 8, z + 70);
    this.box(x - 90, 0, z + 70, 60, 16, 22, false, 'uniwing');
    this.add(new THREE.BoxGeometry(60, 16, 22), this.ceramicMat, x + 90, 8, z + 70);
    this.box(x + 90, 0, z + 70, 60, 16, 22, false, 'uniwing');
    const tower = this.add(new THREE.CylinderGeometry(5, 8, 60, 10), this.glassMat, x, 42, z + 40);
    this.box(x, 22, z + 40, 16, 60, 16, false, 'unitower');
    this.add(new THREE.SphereGeometry(4, 8, 6), this.glow(0xbfe8ff, 1), x, 74, z + 40);
    void hall;
    void tower;
    this.register('UNIVERSITY OF THE SECOND SUN — [E] ENTER', 'enter-uni', hall);
  }

  _farms() {
    const spots = [
      [810, 150],
      [870, 118],
      [770, 118]
    ];
    this.farms = [];
    spots.forEach(([x, z], i) => {
      const tower = this.add(new THREE.CylinderGeometry(10.5, 12, 110, 14), this.glassMat.clone(), x, 55, z);
      tower.material.transparent = true;
      tower.material.opacity = 0.82;
      this.box(x, 0, z, 25, 110, 25, false, 'farm');
      const ring = this.add(new THREE.TorusGeometry(14, 1.2, 5, 20), this.whiteMat, x, 18 + i * 26, z);
      ring.rotation.x = Math.PI / 2;
      this.farms.push({ tower, ring });
    });
    this.register('VERTICAL AGRICULTURE COMPLEX — [E] INSPECT', 'info-farms', this.farms[1].tower);
  }

  _transitHub() {
    const x = -540, z = -560;
    this.add(new THREE.CylinderGeometry(44, 48, 26, 20), this.whiteMat, x, 13, z);
    this.box(x, 0, z, 96, 26, 96, false, 'hub');
    const ring = this.add(new THREE.TorusGeometry(40, 3, 6, 24), this.glassMat, x, 28, z);
    ring.rotation.x = Math.PI / 2;

    this.gondolaLines = [];
    const targets = [
      { x: 0, z: 62, y: 26 },
      { x: 0, z: -268, y: 44 },
      { x: 672, z: -672, y: 30 },
      { x: 2300, z: 1800, y: 60 }
    ];
    const lineGeo = new THREE.BufferGeometry();
    for (const t of targets) {
      const pts = [];
      const dx = t.x - x, dz = t.z - z;
      const len = Math.hypot(dx, dz);
      const base = t.y > 35 ? 70 : 30;
      for (let i = 0; i <= 10; i++) {
        const tt = i / 10;
        const px = x + dx * tt;
        const pz = z + dz * tt;
        const sag = Math.sin(tt * Math.PI) * len * 0.045;
        pts.push(new THREE.Vector3(px, base - sag, pz));
      }
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x7fb8c8, transparent: true, opacity: 0.5 }));
      this.add(line, false);
      this.gondolaLines.push({ pts, t });
    }

    this.gondolaCars = [];
    const carGeo = new THREE.BoxGeometry(2.6, 1.8, 3.4);
    const carMat = new THREE.MeshStandardMaterial({ color: 0xdfe8ea, roughness: 0.5, metalness: 0.3 });
    for (let i = 0; i < 6; i++) {
      const car = new THREE.Mesh(carGeo, carMat);
      car.add(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 1), this.glow(0xfff2cf, 1)));
      this.add(car, false);
      this.gondolaCars.push({ mesh: car, line: i % 4, t: (i * 0.17) % 1 });
    }

    this.register('ORBITAL ACCESS HUB — [E] INSPECT', 'info-hub', ring);
  }

  _elevatedRing() {
    this.ringMesh = this.add(new THREE.TorusGeometry(260, 15, 6, 56), this.whiteMat, 0, 42, 0);
    this.ringMesh.rotation.x = Math.PI / 2;

    const n = 10;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2;
      const a1 = ((i + 1) / n) * Math.PI * 2;
      const am = (a0 + a1) / 2;
      const len = 260 * (a1 - a0) + 10;
      this.box(Math.cos(am) * 260, 42, Math.sin(am) * 260, len, 4, 30, true, 'elevated');
    }
    this.add(new THREE.TorusGeometry(278, 1.6, 4, 56), this.whiteMat, 0, 45, 0).rotation.x = Math.PI / 2;
    this.add(new THREE.TorusGeometry(242, 1.6, 4, 56), this.whiteMat, 0, 45, 0).rotation.x = Math.PI / 2;

    const trunk = new THREE.CylinderGeometry(0.7, 0.9, 5, 6);
    const fol = new THREE.ConeGeometry(3.4, 8, 6);
    this.ringTreesT = new THREE.InstancedMesh(trunk, new THREE.MeshStandardMaterial({ color: 0x5c4a38 }), 12);
    this.ringTreesF = new THREE.InstancedMesh(fol, new THREE.MeshStandardMaterial({ color: 0x4f7f4f }), 12);
    const m = new THREE.Matrix4();
    const v = new THREE.Vector3();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.3;
      v.set(Math.cos(a) * 260, 43.2, Math.sin(a) * 260);
      m.makeTranslation(v.x, v.y, v.z);
      this.ringTreesT.setMatrixAt(i, m);
      v.y = 46.5;
      this.ringTreesF.setMatrixAt(i, m);
      this.box(v.x, 42, v.z, 1.6, 5, 1.6, false, 'ringtree');
    }
    this.add(this.ringTreesT, false);
    this.add(this.ringTreesF, false);

    this.pads = [];
    const padGeo = new THREE.CylinderGeometry(5, 6, 1, 12);
    const padGlow = new THREE.Mesh(this.padGeo, this.glow(0x9ff0d0, 1));
    padGlow.position.set(0, 1.2, -268);
    this.add(padGlow, false);
    this.pads.push({ mesh: padGlow, y: 1.2 });
    const padGlow2 = new THREE.Mesh(this.padGeo, this.glow(0x9ff0d0, 1));
    padGlow2.position.set(0, 43.2, -268);
    this.add(padGlow2, false);
    this.pads.push({ mesh: padGlow2, y: 43.2 });

    this.register('ELEVATOR — [E] RISE', 'lift-up', padGlow);
    this.register('ELEVATOR — [E] DESCEND', 'lift-down', padGlow2);
  }

  _lamps() {
    const spots = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      spots.push([Math.cos(a) * 88, Math.sin(a) * 88]);
    }
    for (let z = 1300; z <= 4100; z += 350) {
      spots.push([-8, z], [8, z]);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      spots.push([Math.cos(a) * 700, Math.sin(a) * 700]);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.2;
      spots.push([Math.cos(a) * 1200, Math.sin(a) * 1200]);
    }
    this.lampPoles = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.35, 0.5, 7, 6),
      new THREE.MeshStandardMaterial({ color: 0x9aa5a0, metalness: 0.5, roughness: 0.4 }),
      spots.length
    );
    this.lampHeads = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.7, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0xfff2cf, transparent: true, opacity: 0.9, toneMapped: false }),
      spots.length
    );
    const m = new THREE.Matrix4();
    const v = new THREE.Vector3();
    spots.forEach(([x, z], i) => {
      v.set(x, 3.5, z);
      m.makeTranslation(v.x, v.y, v.z);
      this.lampPoles.setMatrixAt(i, m);
      v.y = 7.3;
      this.lampHeads.setMatrixAt(i, m);
    });
    this.add(this.lampPoles, false);
    this.add(this.lampHeads, false);
  }

  _interior() {
    this.room = new THREE.Group();
    this.room.position.set(400, 0, -3200);
    const floor = new THREE.Mesh(new THREE.BoxGeometry(46, 1, 36), this.whiteMat);
    floor.position.y = 0.5;
    this.room.add(floor);
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x3a424c, roughness: 0.7, metalness: 0.2 });
    const back = new THREE.Mesh(new THREE.BoxGeometry(46, 22, 1.2), wallMat);
    back.position.set(0, 11, -17.4);
    this.room.add(back);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(1.2, 22, 36), wallMat);
    sideL.position.set(-22.4, 11, 0);
    this.room.add(sideL);
    const sideR = sideL.clone();
    sideR.position.x = 22.4;
    this.room.add(sideR);
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(46, 1, 36), wallMat);
    ceil.position.y = 22;
    this.room.add(ceil);

    for (let i = 0; i < 3; i++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(30, 0.3, 1.2), this.glow(0xbfe8ff, 0.8));
      strip.position.set(-10 + i * 10, 21.4, 0);
      this.room.add(strip);
    }

    const disp = new THREE.Group();
    const col = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 14, 12), new THREE.MeshStandardMaterial({
      color: 0x8fb8c8, transparent: true, opacity: 0.55, metalness: 0.3, roughness: 0.3
    }));
    disp.add(col);
    const core = new THREE.Mesh(new THREE.SphereGeometry(1.8, 10, 8), this.glow(0x9ff0ff, 1.2));
    core.position.y = 7;
    disp.add(core);
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.5, 6, 20), this.glow(0xffe9c0, 0.9));
    ring1.rotation.x = Math.PI / 2.4;
    disp.add(ring1);
    const ring2 = ring1.clone();
    ring2.rotation.z = 1.1;
    disp.add(ring2);
    disp.position.y = 3;
    this.room.add(disp);
    this.interiorSpin = [ring1, ring2];

    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(8, 14, 1), this.glow(0xffe9c0, 0.8));
    doorFrame.position.set(0, 7, 17.5);
    this.room.add(doorFrame);
    const exitGlow = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 0.3), this.glow(0x9ff0d0, 1));
    exitGlow.position.set(0, 1.2, 17.8);
    this.room.add(exitGlow);
    this.room.visible = false;
    this.scene.add(this.room);

    this.box(400 + 0, 0, -3200 + 0, 44, 22, 34, false, 'interior');
    this.exitPad = exitGlow;
  }

  setDomeOpen(f) {
    this.domeOpen = f;
  }

  update(t, night) {
    this.night = night;
    for (const fn of this.updateFns) fn();

    this.spineMat.opacity = 0.5 + night * 0.5 + Math.sin(t * 1.4) * 0.15;
    this.spine.scale.y = 1 + Math.sin(t * 1.4) * 0.01;
    this.streamGroup.rotation.y += 0.0016;
    this.crown.scale.setScalar(1 + Math.sin(t * 0.9) * 0.12);

    this.plasma.scale.setScalar(1 + Math.sin(t * 2.2) * 0.18);
    this.fusionRing.rotation.x = 1.15 + Math.sin(t * 0.6) * 0.06;

    for (const c of this.gondolaCars) {
      c.t += 0.0018;
      if (c.t > 1) c.t -= 1;
      const line = this.gondolaLines[c.line];
      const tt = c.t;
      const idx = tt * 10;
      const i0 = Math.floor(idx);
      const i1 = Math.min(i0 + 1, 10);
      const f = idx - i0;
      const p = line.pts[i0].clone().lerp(line.pts[i1], f);
      c.mesh.position.copy(p);
    }

    for (const pad of this.pads) {
      pad.mesh.position.y = pad.y + Math.sin(t * 2 + pad.y) * 0.12;
      pad.mesh.scale.setScalar(1 + Math.sin(t * 2 + pad.y) * 0.2);
    }

    for (const r of this.interiorSpin) {
      r.rotation.y += 0.02;
    }

    this.lampHeads.material.opacity = 0.25 + night * 0.8;
    this.glassMat.emissiveIntensity = night * 1.8;
    this.ceramicMat.emissiveIntensity = night * 1.1;
    if (this.coreGate) this.coreGate.material.emissiveIntensity = night * 1.4;
    if (this.fusionMat) this.fusionMat.emissiveIntensity = night * 1.6;
    for (const f of this.farms) {
      f.tower.material.emissiveIntensity = night * 1.4;
    }
  }
}
