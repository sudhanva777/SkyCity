import * as THREE from 'three';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2(x, y) {
  let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
}

export function smooth(t) {
  return t * t * (3 - 2 * t);
}

export function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function damp(a, b, t, dt) {
  return lerp(a, b, 1 - Math.exp(-t * dt));
}

export function vnoise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = smooth(xf), v = smooth(yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}

export function fbm2(x, y, oct) {
  let v = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) {
    v += amp * vnoise2(x * f, y * f);
    amp *= 0.5;
    f *= 2.03;
  }
  return v;
}

export function makeCanvasTexture(size, draw) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function makeRadialTexture(size, inner, outer) {
  return makeCanvasTexture(size, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, inner);
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });
}

export function mergeGeos(parts) {
  const pos = [], nrm = [], uv = [];
  const m = new THREE.Matrix4();
  const v = new THREE.Vector3();
  const nm = new THREE.Vector3();
  let uvOff = 0;
  for (const p of parts) {
    const g = p.geo;
    const at = p.at || [0, 0, 0];
    const rot = p.rot || [0, 0, 0];
    const scale = p.scale || 1;
    m.makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2]));
    m.setPosition(at[0], at[1], at[2]);
    m.scale(new THREE.Vector3(scale, scale, scale));
    const gp = g.attributes.position, gn = g.attributes.normal, gu = g.attributes.uv;
    for (let i = 0; i < g.attributes.position.count; i++) {
      v.fromBufferAttribute(gp, i).applyMatrix4(m);
      pos.push(v.x, v.y, v.z);
      nm.fromBufferAttribute(gn, i).applyMatrix4(m).normalize();
      nrm.push(nm.x, nm.y, nm.z);
      if (gu) {
        uv.push(gu.getX(i) * scale, gu.getY(i) * scale);
      } else {
        uv.push(0, 0);
      }
    }
    uvOff += gu ? gu.count : 0;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

export function boxGeo(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d);
  return g;
}

export function cylinderGeo(rT, rB, h, seg) {
  return new THREE.CylinderGeometry(rT, rB, h, seg || 10);
}

export function capsuleGeo(r, len, seg) {
  const g = new THREE.CylinderGeometry(r, r, len, seg || 10);
  return g;
}

export function fmtTime(hours) {
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours % 1) * 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

export function coastX(z) {
  return 2750 + Math.sin(z * 0.0009) * 180 + Math.sin(z * 0.0023) * 90;
}
