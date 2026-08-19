import * as THREE from 'three';

const TEXTURE_PROPS = [
  'map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap',
  'aoMap', 'alphaMap', 'envMap', 'bumpMap', 'displacementMap', 'specularMap', 'lightMap'
];

export class AssetManager {
  constructor(scene) {
    this.scene = scene || null;
    this.cache = new Map();
    this.disposables = new Set();
    this.hooks = [];
    this.disposed = false;
  }

  get(key, factory) {
    if (!this.cache.has(key)) {
      this.cache.set(key, factory());
    }
    return this.cache.get(key);
  }

  has(key) {
    return this.cache.has(key);
  }

  track(obj) {
    if (obj && obj.dispose) this.disposables.add(obj);
    return obj;
  }

  onDispose(fn) {
    this.hooks.push(fn);
  }

  _disposeTexture(tex) {
    if (!tex) return;
    try { tex.dispose(); } catch (e) { console.error(e); }
  }

  _disposeMaterial(mat) {
    if (!mat) return;
    try {
      for (const p of TEXTURE_PROPS) this._disposeTexture(mat[p]);
      if (mat.uniforms) {
        for (const u of Object.values(mat.uniforms)) {
          const v = u && u.value;
          if (v && v.isTexture) this._disposeTexture(v);
        }
      }
      mat.dispose();
    } catch (e) { console.error(e); }
  }

  disposeScene() {
    if (!this.scene) return;
    const seen = new Set();
    this.scene.traverse((o) => {
      if (o.geometry && !seen.has(o.geometry)) {
        seen.add(o.geometry);
        try { o.geometry.dispose(); } catch (e) { console.error(e); }
      }
      const m = o.material;
      if (m) {
        const list = Array.isArray(m) ? m : [m];
        for (const mm of list) {
          if (seen.has(mm)) continue;
          seen.add(mm);
          this._disposeMaterial(mm);
        }
      }
    });
  }

  disposeAll() {
    if (this.disposed) return;
    this.disposed = true;
    for (const fn of this.hooks) {
      try { fn(); } catch (e) { console.error(e); }
    }
    this.hooks = [];
    for (const d of this.disposables) {
      if (!d || !d.dispose) continue;
      try { d.dispose(); } catch (e) { console.error(e); }
    }
    this.disposables.clear();
    for (const v of this.cache.values()) {
      if (v && v.dispose) {
        try { v.dispose(); } catch (e) { console.error(e); }
      }
    }
    this.cache.clear();
    this.disposeScene();
  }
}