import * as THREE from 'three';
import { makeCanvasTexture, mergeGeos, mulberry32 } from '../core/utils.js';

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
      tower: ['#6d9bc0', '#9ec8e4'],
      glass: ['#5a8aa8', '#8fbfdc'],
      ceramic: ['#e8e4da', '#f5f2ea'],
      garden: ['#e9e6da', '#f7f4ec'],
      research: ['#37424e', '#4a5a68'],
      industrial: ['#8b9096', '#a2a7ac'],
      campus: ['#d9c9a8', '#e8dcc0'],
      farm: ['#d3ebe4', '#e8f7f0'],
      energy: ['#949aa2', '#b0b6bc'],
      culture: ['#e6dcc4', '#f2ead8'],
      transit: ['#c2cfd6', '#dce8ee'],
      obelisk: ['#c8ccc8', '#e0e4e0']
    }[kind] || ['#888888', '#aaaaaa'];
    const g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, base[0]);
    g.addColorStop(1, base[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(20,30,40,0.18)';
    ctx.lineWidth = 1;
    for (let y = 0; y < s; y += 18) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y);
      ctx.stroke();
    }
    if (kind === 'tower' || kind === 'glass') {
      for (let y = 8; y < s - 4; y += 22) {
        for (let x = 6; x < s - 4; x += 16) {
          ctx.fillStyle = Math.random() > 0.25 ? 'rgba(215,240,255,0.55)' : 'rgba(255,255,255,0.9)';
          ctx.fillRect(x, y, 9, 12);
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
      ctx.fillStyle = 'rgba(90,140,90,0.6)';
      for (let y = 0; y < s; y += 34) {
        ctx.fillRect(0, y + 14, s, 10);
      }
      for (let y = 6; y < s; y += 20) {
        for (let x = 6; x < s; x += 18) {
          ctx.fillStyle = Math.random() > 0.4 ? 'rgba(235,240,235,0.7)' : 'rgba(255,255,255,0.95)';
          ctx.fillRect(x, y, 8, 11);
        }
      }
    } else if (kind === 'farm') {
      ctx.fillStyle = 'rgba(70,140,95,0.75)';
      for (let x = 4; x < s; x += 26) {
        ctx.fillRect(x, 0, 10, s);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (let x = 0; x < s; x += 26) {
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
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      for (let i = 0; i < 8; i++) {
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
          ctx.fillStyle = 'rgba(190,230,245,0.5)';
          ctx.fillRect(x, y, 10, 14);
        }
      }
    } else if (kind === 'campus' || kind === 'ceramic') {
      ctx.fillStyle = 'rgba(70,90,110,0.35)';
      for (let y = 8; y < s; y += 34) {
        ctx.fillRect(0, y, s, 10);
      }
      for (let y = 14; y < s - 6; y += 24) {
        for (let x = 10; x < s - 6; x += 22) {
          ctx.fillStyle = Math.random() > 0.5 ? 'rgba(150,180,210,0.4)' : 'rgba(255,255,255,0.7)';
          ctx.fillRect(x, y, 9, 11);
        }
      }
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (let y = 10; y < s; y += 26) {
        for (let x = 8; x < s; x += 20) {
          ctx.fillRect(x, y, 9, 12);
        }
      }
    }
  });
}

export const STYLES = [
  { id: 'tower', kind: 'tower', hBase: 90, hVar: 150, wMin: 16, wVar: 22 },
  { id: 'glass', kind: 'glass', hBase: 70, hVar: 120, wMin: 15, wVar: 20 },
  { id: 'ceramic', kind: 'ceramic', hBase: 34, hVar: 50, wMin: 20, wVar: 26 },
  { id: 'garden', kind: 'garden', hBase: 40, hVar: 70, wMin: 16, wVar: 18 },
  { id: 'research', kind: 'research', hBase: 55, hVar: 80, wMin: 18, wVar: 22 },
  { id: 'industrial', kind: 'industrial', hBase: 30, hVar: 45, wMin: 26, wVar: 30 },
  { id: 'campus', kind: 'campus', hBase: 26, hVar: 34, wMin: 22, wVar: 28 },
  { id: 'farm', kind: 'farm', hBase: 70, hVar: 60, wMin: 12, wVar: 10 },
  { id: 'energy', kind: 'energy', hBase: 60, hVar: 90, wMin: 9, wVar: 7 },
  { id: 'culture', kind: 'culture', hBase: 24, hVar: 40, wMin: 24, wVar: 30 },
  { id: 'transit', kind: 'transit', hBase: 38, hVar: 46, wMin: 22, wVar: 24 },
  { id: 'obelisk', kind: 'obelisk', hBase: 18, hVar: 12, wMin: 5, wVar: 5 },
  { id: 'crystal', kind: 'crystal', hBase: 45, hVar: 60, wMin: 12, wVar: 14 },
  { id: 'ring', kind: 'ring', hBase: 40, hVar: 55, wMin: 13, wVar: 12 },
  { id: 'capsule', kind: 'capsule', hBase: 48, hVar: 70, wMin: 10, wVar: 9 },
  { id: 'dome', kind: 'dome', hBase: 20, hVar: 28, wMin: 20, wVar: 22 }
];

const TEX_ORDER = ['tower', 'glass', 'ceramic', 'garden', 'research', 'industrial', 'campus', 'farm', 'energy', 'culture', 'transit', 'obelisk', 'crystal', 'ring', 'capsule', 'dome'];

export class Buildings {
  constructor(scene, collision) {
    this.scene = scene;
    this.collision = collision;
    this.styles = new Map();
    this.nightEmissive = 1.6;
  }

  build(districts, opts = {}) {
    const texCache = new Map();
    const rng = opts.rng || mulberry32(555);
    const builds = [];
    for (const style of STYLES) builds.push({ ...style, list: [] });

    const weights = opts.weights || {};
    const totalWeight = districts.reduce((a, d) => a + (weights[d.id] || 1), 0);

    for (const dist of districts) {
      const count = Math.floor((dist.r * dist.r * 0.0026) * (weights[dist.id] || 1));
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
            tint: new THREE.Color().setHSL(0.55 + rng() * 0.02, 0.12, 0.62 + rng() * 0.3)
          });
        }
      }
    }

    for (const b of builds) {
      if (!b.list.length) continue;
      let tex = texCache.get(b.kind);
      if (!tex) {
        tex = styleTexture(b.kind);
        texCache.set(b.kind, tex);
      }
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: tex,
        emissiveIntensity: 0,
        roughness: 0.8,
        metalness: 0.15
      });
      const mesh = new THREE.InstancedMesh(unitGeometry(b.kind), mat, b.list.length);
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const v = new THREE.Vector3();
      const s = new THREE.Vector3();
      b.list.forEach((bi, idx) => {
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), bi.rot);
        v.set(bi.x, 0, bi.z);
        s.set(bi.w, bi.h, bi.d);
        m.compose(v, q, s);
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
      this.styles.set(b.id, { mesh, mat, geo: unitGeometry(b.kind), emissive: this._emissiveFor(b.kind) });
    }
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
      orbital: ['transit', 'capsule', 'crystal', 'ring']
    };
    const list = weights[dist.id] || ['block'];
    const picked = list[Math.floor(rng() * list.length)];
    const found = STYLES.find((s) => s.id === picked);
    if (!found) throw new Error('_pickStyle failed: dist=' + dist.id + ' picked=' + picked);
    return found;
  }

  _reject(x, z) {
    const d = Math.hypot(x, z);
    if (d < 160) return true;
    if (d > 1650) return true;
    if (Math.abs(d - 1350) < 100) return true;
    if (Math.hypot(x + 672, z - 672) < 258) return true;
    if (Math.hypot(x - 2300, z - 1800) < 520) return true;
    for (const s of [[-290, -242, 130], [420, -330, 120], [-602, 214, 90], [672, -672, 240], [-540, -560, 140], [0, 62, 30]]) {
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

  updateNight(night) {
    for (const st of this.styles.values()) {
      st.mat.emissiveIntensity = night * st.emissive;
    }
  }

  styleOf(id) {
    return this.styles.get(id);
  }
}
