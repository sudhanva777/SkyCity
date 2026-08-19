import * as THREE from 'three';
import { makeCanvasTexture, mergeGeos, mulberry32, coastX } from '../core/utils.js';

function unitGeometry(kind) {
  const box = (w, h, d, at = [0, 0, 0]) => ({
    geo: new THREE.BoxGeometry(w, h, d),
    at,
    rot: [0, 0, 0],
    scale: 1
  });
  const cyl = (rt, rb, h, seg = 10, at = [0, 0, 0], rot = [0, 0, 0]) => ({
    geo: new THREE.CylinderGeometry(rt, rb, h, seg),
    at,
    rot,
    scale: 1
  });
  const sph = (r, at = [0, 0, 0], seg = 10) => ({
    geo: new THREE.SphereGeometry(r, seg, 8),
    at,
    rot: [0, 0, 0],
    scale: 1
  });
  const torus = (r, tube, at = [0, 0, 0], rot = [0, 0, 0]) => ({
    geo: new THREE.TorusGeometry(r, tube, 6, 18),
    at,
    rot,
    scale: 1
  });
  switch (kind) {
    case 'tower': {
      const g = new THREE.BoxGeometry(1, 1, 1);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i);
        if (y > 0.35) {
          p.setX(i, p.getX(i) * (1 - (y - 0.35) * 0.32));
          p.setZ(i, p.getZ(i) * (1 - (y - 0.35) * 0.32));
        }
      }
      g.computeVertexNormals();
      return g;
    }
    case 'cylinder':
      return new THREE.CylinderGeometry(0.5, 0.6, 1, 10);
    case 'dome':
      return mergeGeos([
        cyl(0.5, 0.58, 0.62, 12, [0, 0, 0]),
        sph(0.62, [0, 0.62, 0], 12)
      ]);
    case 'crystal':
      return mergeGeos([
        { geo: new THREE.ConeGeometry(0.6, 1.3, 6), at: [0, 0.1, 0], rot: [0, 0, 0], scale: 1 },
        box(0.5, 0.2, 0.5, [0, -0.45, 0])
      ]);
    case 'ring':
      return mergeGeos([
        box(0.6, 1, 0.6),
        torus(0.5, 0.09, [0, 0.52, 0])
      ]);
    case 'capsule':
      return mergeGeos([
        cyl(0.5, 0.5, 0.55, 10, [0, 0, 0]),
        sph(0.5, [0, 0.52, 0], 10)
      ]);
    case 'farm':
      return new THREE.CylinderGeometry(0.5, 0.58, 1, 12);
    case 'hall':
      return mergeGeos([
        box(1, 0.5, 0.62, [0, 0, 0]),
        {
          geo: new THREE.CylinderGeometry(0.5, 0.5, 0.62, 4, 1, false, 0, Math.PI),
          at: [0, 0.5, 0],
          rot: [Math.PI / 2, 0, 0],
          scale: 1
        }
      ]);
    case 'cross':
      return mergeGeos([
        box(0.42, 1, 0.42),
        box(0.95, 0.14, 0.95, [0, 0.66, 0])
      ]);
    case 'obelisk': {
      const g = new THREE.BoxGeometry(1, 1, 1);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i);
        if (y > 0) {
          p.setX(i, p.getX(i) * (1 - y * 0.75));
          p.setZ(i, p.getZ(i) * (1 - y * 0.75));
        }
      }
      g.computeVertexNormals();
      return g;
    }
    case 'campus':
      return mergeGeos([
        box(0.55, 1, 0.55),
        box(1.15, 0.16, 1.15, [0, 0.55, 0]),
        box(0.85, 0.22, 0.85, [0, 0.9, 0])
      ]);
    case 'block':
    default:
      return new THREE.BoxGeometry(1, 1, 1);
  }
}

function styleTexture(kind) {
  return makeCanvasTexture(256, (ctx, s) => {
    const base = {
      tower: ['#4d6a80', '#7fa8c4'],
      glass: ['#405f74', '#6f96b0'],
      ceramic: ['#a8a296', '#cfc8b8'],
      garden: ['#a8a294', '#d0c8b6'],
      research: ['#26303a', '#3a4a56'],
      industrial: ['#5c6166', '#777c82'],
      campus: ['#9d8a68', '#bfa888'],
      farm: ['#8fbfa8', '#b8d8c4'],
      energy: ['#666d74', '#878e96'],
      culture: ['#a89a7e', '#cfbf9c'],
      transit: ['#8fa0a8', '#b4c6ce'],
      obelisk: ['#8a908a', '#b4bcb4']
    }[kind] || ['#5c5c5c', '#808080'];
    const g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, base[0]);
    g.addColorStop(1, base[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(4,8,14,0.42)';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(20,30,40,0.18)';
    ctx.lineWidth = 1;
    for (let y = 0; y < s; y += 18) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y);
      ctx.stroke();
    }
    const win = (x, y, w, h) => {
      const v = Math.random();
      ctx.fillStyle = v > 0.72 ? 'rgba(255,244,214,0.95)' : v > 0.28 ? 'rgba(205,232,250,0.6)' : 'rgba(10,16,22,0.85)';
      ctx.fillRect(x, y, w, h);
    };
    if (kind === 'tower' || kind === 'glass') {
      for (let y = 8; y < s - 4; y += 22) {
        for (let x = 6; x < s - 4; x += 16) {
          win(x, y, 9, 12);
        }
      }
    } else if (kind === 'research') {
      ctx.strokeStyle = 'rgba(140,220,240,0.5)';
      ctx.lineWidth = 2;
      for (let y = 10; y < s; y += 30) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(s, y);
        ctx.stroke();
      }
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = 'rgba(150,230,250,0.85)';
        ctx.fillRect(Math.random() * s, Math.random() * s, 4, 4);
      }
    } else if (kind === 'garden') {
      ctx.fillStyle = 'rgba(70,110,70,0.5)';
      for (let y = 0; y < s; y += 34) {
        ctx.fillRect(0, y + 14, s, 10);
      }
      for (let y = 6; y < s; y += 20) {
        for (let x = 6; x < s; x += 18) {
          win(x, y, 8, 11);
        }
      }
    } else if (kind === 'farm') {
      ctx.fillStyle = 'rgba(50,110,75,0.7)';
      for (let x = 4; x < s; x += 26) {
        ctx.fillRect(x, 0, 10, s);
      }
      for (let x = 0; x < s; x += 26) {
        ctx.fillStyle = 'rgba(220,255,230,0.8)';
        ctx.fillRect(x, 0, 2, s);
      }
      ctx.fillStyle = 'rgba(20,50,40,0.25)';
      for (let y = 0; y < s; y += 26) {
        ctx.fillRect(0, y, s, 2);
      }
    } else if (kind === 'industrial') {
      ctx.strokeStyle = 'rgba(40,50,60,0.4)';
      ctx.lineWidth = 6;
      for (let y = 0; y < s; y += 48) {
        ctx.beginPath();
        ctx.moveTo(0, y + 20);
        ctx.lineTo(s, y + 20);
        ctx.stroke();
      }
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = 'rgba(255,220,150,0.75)';
        ctx.fillRect(10 + Math.random() * (s - 20), 10 + Math.random() * (s - 20), 5, 5);
      }
    } else if (kind === 'energy') {
      ctx.fillStyle = 'rgba(190,240,255,0.75)';
      ctx.fillRect(s / 2 - 5, 0, 10, s);
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillRect(10 + Math.random() * (s - 20), 10 + Math.random() * (s - 20), 6, 6);
      }
    } else if (kind === 'culture') {
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = 'rgba(120,110,90,0.35)';
        ctx.beginPath();
        ctx.arc(30 + i * 40, s - 10, 14, Math.PI, 0);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,240,200,0.8)';
      ctx.fillRect(s / 2 - 8, 0, 16, 14);
    } else if (kind === 'transit') {
      for (let y = 8; y < s - 4; y += 26) {
        for (let x = 6; x < s - 4; x += 18) {
          win(x, y, 10, 14);
        }
      }
    } else if (kind === 'campus' || kind === 'ceramic') {
      ctx.fillStyle = 'rgba(70,90,110,0.35)';
      for (let y = 8; y < s; y += 34) {
        ctx.fillRect(0, y, s, 10);
      }
      for (let y = 14; y < s - 6; y += 24) {
        for (let x = 10; x < s - 6; x += 22) {
          win(x, y, 9, 11);
        }
      }
    } else {
      for (let y = 10; y < s; y += 26) {
        for (let x = 8; x < s; x += 20) {
          win(x, y, 9, 12);
        }
      }
    }
  });
}

export const STYLES = [
  { id: 'tower', kind: 'tower', hBase: 120, hVar: 200, wMin: 16, wVar: 22 },
  { id: 'glass', kind: 'glass', hBase: 95, hVar: 170, wMin: 15, wVar: 20 },
  { id: 'ceramic', kind: 'ceramic', hBase: 40, hVar: 60, wMin: 20, wVar: 26 },
  { id: 'garden', kind: 'garden', hBase: 46, hVar: 80, wMin: 16, wVar: 18 },
  { id: 'research', kind: 'research', hBase: 70, hVar: 100, wMin: 18, wVar: 22 },
  { id: 'industrial', kind: 'industrial', hBase: 34, hVar: 52, wMin: 26, wVar: 30 },
  { id: 'campus', kind: 'campus', hBase: 30, hVar: 40, wMin: 22, wVar: 28 },
  { id: 'farm', kind: 'farm', hBase: 80, hVar: 70, wMin: 12, wVar: 10 },
  { id: 'energy', kind: 'energy', hBase: 70, hVar: 110, wMin: 9, wVar: 7 },
  { id: 'culture', kind: 'culture', hBase: 28, hVar: 46, wMin: 24, wVar: 30 },
  { id: 'transit', kind: 'transit', hBase: 44, hVar: 54, wMin: 22, wVar: 24 },
  { id: 'obelisk', kind: 'obelisk', hBase: 22, hVar: 14, wMin: 5, wVar: 5 },
  { id: 'crystal', kind: 'crystal', hBase: 55, hVar: 75, wMin: 12, wVar: 14 },
  { id: 'ring', kind: 'ring', hBase: 50, hVar: 65, wMin: 13, wVar: 12 },
  { id: 'capsule', kind: 'capsule', hBase: 58, hVar: 85, wMin: 10, wVar: 9 },
  { id: 'dome', kind: 'dome', hBase: 24, hVar: 32, wMin: 20, wVar: 22 }
];

const TEX_ORDER = ['tower', 'glass', 'ceramic', 'garden', 'research', 'industrial', 'campus', 'farm', 'energy', 'culture', 'transit', 'obelisk', 'crystal', 'ring', 'capsule', 'dome'];

const MEGA_TOWERS = [
  { x: 330, z: 260, h: 860, w: 46, kind: 'tower', beacon: 0xbfe8ff },
  { x: -520, z: -280, h: 640, w: 38, kind: 'glass', beacon: 0x9ff0d0 },
  { x: 1020, z: -560, h: 520, w: 34, kind: 'research', beacon: 0xbfe8ff },
  { x: 640, z: 900, h: 580, w: 36, kind: 'glass', beacon: 0xffe9c0 },
  { x: -900, z: 500, h: 480, w: 32, kind: 'tower', beacon: 0xbfe8ff },
  { x: 2360, z: 620, h: 620, w: 40, kind: 'glass', beacon: 0x9ff0d0 }
];

export class Buildings {
  constructor(scene, collision) {
    this.scene = scene;
    this.collision = collision;
    this.styles = new Map();
    this.nightEmissive = 1.6;
  }

  build(districts, opts = {}) {
    const rng = opts.rng || mulberry32(555);
    const builds = [];
    for (const style of STYLES) builds.push({ ...style, list: [] });

    const weights = opts.weights || {};
    const totalWeight = districts.reduce((a, d) => a + (weights[d.id] || 1), 0);

    for (const dist of districts) {
      const count = Math.floor((dist.r * dist.r * 0.0033) * (weights[dist.id] || 1));
      for (let i = 0; i < count; i++) {
        const ang = rng() * Math.PI * 2;
        const rad = 60 + rng() * (dist.r - 60);
        const x = dist.cx + Math.cos(ang) * rad;
        const z = dist.cz + Math.sin(ang) * rad;
        if (!this._reject(x, z)) {
          const style = this._pickStyle(dist, rng);
          const w = style.wMin + rng() * style.wVar;
          const d = w * (0.75 + rng() * 0.5);
          const h = (style.hBase + rng() * style.hVar) * (0.8 + rng() * 0.4);
          const b = builds.find((b) => b.id === style.id);
          b.list.push({
            x, z,
            rot: rng() * Math.PI * 2,
            w, d, h,
            tint: new THREE.Color().setHSL(0.55 + rng() * 0.02, 0.12, 0.55 + rng() * 0.38)
          });
        }
      }
    }

    const variants = 2;
    for (const b of builds) {
      if (!b.list.length) continue;
      const per = Math.ceil(b.list.length / variants);
      for (let v = 0; v < variants; v++) {
        const slice = b.list.slice(v * per, (v + 1) * per);
        if (!slice.length) continue;
        const tex = styleTexture(b.kind);
        const mat = new THREE.MeshStandardMaterial({
          map: tex,
          emissive: new THREE.Color(0xffffff),
          emissiveMap: tex,
          emissiveIntensity: 0,
          roughness: 0.8,
          metalness: 0.15
        });
        mat.onBeforeCompile = (shader) => {
          if (!shader.fragmentShader.includes('USE_INSTANCING_COLOR')) return;
          shader.fragmentShader = shader.fragmentShader.replace(
            'vec3 totalEmissiveRadiance = getTotalEmissiveRadiance();',
            'vec3 totalEmissiveRadiance = getTotalEmissiveRadiance() * vColor;'
          );
        };
        const mesh = new THREE.InstancedMesh(unitGeometry(b.kind), mat, slice.length);
        const m = new THREE.Matrix4();
        const q = new THREE.Quaternion();
        const tv = new THREE.Vector3();
        const s = new THREE.Vector3();
        slice.forEach((bi, idx) => {
          q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), bi.rot);
          tv.set(bi.x, 0, bi.z);
          s.set(bi.w, bi.h, bi.d);
          m.compose(tv, q, s);
          mesh.setMatrixAt(idx, m);
          mesh.setColorAt(idx, bi.tint);
          this.collision.addBox(
            new THREE.Vector3(bi.x - bi.w / 2, 0, bi.z - bi.d / 2),
            new THREE.Vector3(bi.x + bi.w / 2, bi.h, bi.z + bi.d / 2),
            false, 'building'
          );
        });
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.scene.add(mesh);
        this.styles.set(b.id + ':' + v, { mesh, mat, emissive: this._emissiveFor(b.kind), phase: mulberry32(b.list.length + v)() * 6.28 });
      }
    }

    this._megatowers();
    this._distantSkyline();
  }

  _megatowers() {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    const axis = new THREE.Vector3(0, 1, 0);
    this.megas = [];
    const texCache = new Map();
    MEGA_TOWERS.forEach((t, i) => {
      const g = new THREE.Group();
      let tex = texCache.get(t.kind);
      if (!tex) {
        tex = styleTexture(t.kind);
        texCache.set(t.kind, tex);
      }
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: tex,
        emissiveIntensity: 0,
        roughness: 0.7,
        metalness: 0.2
      });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(t.w / 2, t.w * 0.62, t.h, 14), mat);
      body.position.y = t.h / 2;
      g.add(body);
      const tier = new THREE.Mesh(new THREE.CylinderGeometry(t.w * 0.62, t.w * 0.66, t.h * 0.06, 12), mat);
      tier.position.y = t.h * 0.72;
      g.add(tier);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(2.6, 8, 6), new THREE.MeshBasicMaterial({
        color: t.beacon, transparent: true, opacity: 0.95, toneMapped: false
      }));
      beacon.position.y = t.h + 4;
      g.add(beacon);
      const deck = new THREE.Mesh(new THREE.TorusGeometry(t.w * 0.42, 1.4, 6, 20), new THREE.MeshBasicMaterial({
        color: t.beacon, transparent: true, opacity: 0.7, toneMapped: false
      }));
      deck.position.y = t.h * 0.62;
      deck.rotation.x = Math.PI / 2;
      g.add(deck);
      q.setFromAxisAngle(axis, i * 0.8);
      g.position.set(t.x, 0, t.z);
      g.quaternion.copy(q);
      this.scene.add(g);
      this.collision.addBox(
        new THREE.Vector3(t.x - t.w * 0.7, 0, t.z - t.w * 0.7),
        new THREE.Vector3(t.x + t.w * 0.7, t.h, t.z + t.w * 0.7),
        false, 'megatower'
      );
      this.megas.push({ group: g, beacon: beacon.material, deck: deck.material, phase: i * 1.3 });
    });
  }

  _distantSkyline() {
    const rng = mulberry32(4444);
    const geos = [
      unitGeometry('tower'),
      unitGeometry('block'),
      unitGeometry('obelisk')
    ];
    this.distant = [];
    geos.forEach((geo, gi) => {
      const n = gi === 2 ? 90 : 130;
      const mat = new THREE.MeshLambertMaterial({ color: 0x141b26 });
      const mesh = new THREE.InstancedMesh(geo, mat, n);
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const v = new THREE.Vector3();
      const s = new THREE.Vector3();
      let placed = 0;
      let guard = 0;
      while (placed < n && guard++ < n * 30) {
        const ang = rng() * Math.PI * 2;
        const r = 3100 + rng() * 1900;
        const x = Math.cos(ang) * r;
        const z = Math.sin(ang) * r;
        if (x > coastX(z) - 30) continue;
        if (this.collision.isBlocked(x, z, 20)) continue;
        const h = gi === 0 ? 140 + rng() * 320 : gi === 1 ? 60 + rng() * 140 : 160 + rng() * 260;
        const w = gi === 0 ? 26 + rng() * 24 : gi === 1 ? 40 + rng() * 40 : 10 + rng() * 8;
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng() * 6.28);
        v.set(x, 0, z);
        s.set(w, h, w * (0.7 + rng() * 0.6));
        m.compose(v, q, s);
        mesh.setMatrixAt(placed, m);
        this.collision.addBox(
          new THREE.Vector3(x - w, 0, z - w),
          new THREE.Vector3(x + w, h, z + w),
          false, 'distant'
        );
        placed++;
      }
      this.scene.add(mesh);
      this.distant.push(mesh);
    });
  }

  _emissiveFor(kind) {
    const map = {
      energy: 2.2,
      research: 1.9,
      farm: 1.2,
      tower: 1.7,
      glass: 1.7,
      transit: 1.8,
      culture: 1.9
    };
    return map[kind] || 1.4;
  }

  _pickStyle(dist, rng) {
    const weights = {
      core: ['obelisk', 'ceramic', 'ceramic'],
      university: ['campus', 'ceramic', 'tower'],
      garden: ['garden', 'ceramic', 'capsule'],
      science: ['research', 'crystal', 'ring', 'farm'],
      cultural: ['culture', 'dome', 'obelisk', 'ceramic'],
      industrial: ['industrial', 'industrial', 'crystal'],
      ecological: ['garden', 'dome', 'ceramic'],
      energy: ['energy', 'ring', 'industrial'],
      orbital: ['transit', 'capsule', 'crystal', 'ring'],
      beachfront: ['glass', 'tower', 'garden', 'ceramic', 'dome'],
      coastal: ['garden', 'dome', 'glass', 'transit'],
      harbor: ['industrial', 'industrial', 'transit', 'crystal', 'ceramic']
    };
    const list = weights[dist.id] || ['ceramic'];
    const picked = list[Math.floor(rng() * list.length)];
    const found = STYLES.find((s) => s.id === picked);
    if (!found) {
      console.error('[BUILDINGS] Unknown style "' + picked + '" for district "' + dist.id + '" — falling back to "tower"');
      return STYLES.find((s) => s.id === 'tower') || STYLES[0];
    }
    return found;
  }

  _reject(x, z) {
    const d = Math.hypot(x, z);
    if (d < 160) return true;
    if (d > 3100) return true;
    if (Math.abs(d - 1350) < 100) return true;
    if (x > coastX(z) - 30) return true;
    const cx = coastX(z);
    if (x > cx - 140 && x < cx - 90) return true;
    if (Math.hypot(x + 672, z - 672) < 258) return true;
    if (Math.hypot(x - 2300, z - 1800) < 520) return true;
    if (Math.hypot(x - (coastX(420) - 155), z - 420) < 60) return true;
    for (const s of [[-290, -242, 130], [420, -330, 120], [-602, 214, 90], [672, -672, 240], [-540, -560, 140], [0, 62, 30], [2300, 1800, 100]]) {
      if (Math.hypot(x - s[0], z - s[1]) < s[2]) return true;
    }
    const g = 150;
    const rx = Math.round(x / g) * g;
    const rz = Math.round(z / g) * g;
    if (Math.abs(x - rx) < 17 && Math.abs(x) < 1500) return true;
    if (Math.abs(z - rz) < 17 && Math.abs(z) < 1500) return true;
    for (const r of [700, 1200]) {
      if (Math.abs(d - r) < 18) return true;
    }
    if (Math.abs(x) < 17 && z > 1100 && z < 4700) return true;
    if (this.collision.isBlocked(x, z, 13)) return true;
    return false;
  }

  updateNight(night, t = 0) {
    for (const st of this.styles.values()) {
      const pulse = 1 + Math.sin(t * 0.7 + st.phase) * 0.05;
      st.mat.emissiveIntensity = night * st.emissive * pulse;
    }
    if (this.megas) {
      for (const mg of this.megas) {
        mg.beacon.opacity = 0.55 + Math.sin(t * 2.2 + mg.phase) * 0.4;
        mg.deck.opacity = 0.45 + night * 0.35 + Math.sin(t * 1.6 + mg.phase) * 0.15;
      }
    }
  }

  styleOf(id) {
    return this.styles.get(id);
  }
}
