import * as THREE from 'three';

export class CollisionWorld {
  constructor(cell = 90) {
    this.cell = cell;
    this.cells = new Map();
    this.all = [];
  }

  clear() {
    this.cells.clear();
    this.all = [];
  }

  addBox(min, max, walkable = true, name = '') {
    const box = { min, max, walkable, name };
    this.all.push(box);
    const cx0 = Math.floor(min.x / this.cell), cx1 = Math.floor(max.x / this.cell);
    const cz0 = Math.floor(min.z / this.cell), cz1 = Math.floor(max.z / this.cell);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const k = cx + ',' + cz;
        if (!this.cells.has(k)) this.cells.set(k, []);
        this.cells.get(k).push(box);
      }
    }
    return box;
  }

  query(x0, z0, x1, z1) {
    const out = new Set();
    const cx0 = Math.floor(x0 / this.cell), cx1 = Math.floor(x1 / this.cell);
    const cz0 = Math.floor(z0 / this.cell), cz1 = Math.floor(z1 / this.cell);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const arr = this.cells.get(cx + ',' + cz);
        if (arr) for (const b of arr) out.add(b);
      }
    }
    return out;
  }

  walkableHeightAt(x, z) {
    let h = -Infinity;
    const boxes = this.query(x - 0.4, z - 0.4, x + 0.4, z + 0.4);
    for (const b of boxes) {
      if (!b.walkable) continue;
      if (x >= b.min.x - 0.05 && x <= b.max.x + 0.05 && z >= b.min.z - 0.05 && z <= b.max.z + 0.05) {
        if (b.max.y > h) h = b.max.y;
      }
    }
    return h;
  }

  resolve(x, z, fromX, fromZ, r) {
    const boxes = this.query(x - r - 1, z - r - 1, x + r + 1, z + r + 1);
    let outX = x, outZ = z;
    const cxp = new THREE.Vector3();
    const cv = new THREE.Vector3();
    for (const b of boxes) {
      cxp.set(outX, 0, outZ);
      cv.set(
        THREE.MathUtils.clamp(outX, b.min.x, b.max.x),
        0,
        THREE.MathUtils.clamp(outZ, b.min.z, b.max.z)
      );
      const d = cxp.clone().sub(cv);
      const dist = d.length();
      if (dist < r) {
        if (dist > 1e-5) {
          d.multiplyScalar((r - dist) / dist);
          outX += d.x;
          outZ += d.z;
        } else {
          const left = outX - b.min.x;
          const right = b.max.x - outX;
          const back = outZ - b.min.z;
          const front = b.max.z - outZ;
          const m = Math.min(left, right, back, front);
          if (m === left) outX = b.min.x - r;
          else if (m === right) outX = b.max.x + r;
          else if (m === back) outZ = b.min.z - r;
          else outZ = b.max.z + r;
        }
      }
    }
    return { x: outX, z: outZ };
  }

  isBlocked(x, z, r) {
    const res = this.resolve(x, z, x, z, r);
    return Math.abs(res.x - x) > 0.01 || Math.abs(res.z - z) > 0.01;
  }

  solidAt(x, y, z) {
    const boxes = this.query(x - 0.2, z - 0.2, x + 0.2, z + 0.2);
    for (const b of boxes) {
      if (x >= b.min.x && x <= b.max.x && z >= b.min.z && z <= b.max.z) {
        if (y >= b.min.y - 0.05 && y <= b.max.y + 0.05) return true;
      }
    }
    return false;
  }

  sampleVolume(x, y, z, r) {
    const boxes = this.query(x - r, z - r, x + r, z + r);
    for (const b of boxes) {
      const cx = THREE.MathUtils.clamp(x, b.min.x, b.max.x);
      const cz = THREE.MathUtils.clamp(z, b.min.z, b.max.z);
      const dx = x - cx, dz = z - cz;
      if (dx * dx + dz * dz > r * r) continue;
      if (y < b.min.y - 0.2 || y > b.max.y + 0.2) continue;
      return b;
    }
    return null;
  }

  heightAt3(x, y, z) {
    const boxes = this.query(x - 0.6, z - 0.6, x + 0.6, z + 0.6);
    let best = null;
    for (const b of boxes) {
      if (!b.walkable) continue;
      if (x < b.min.x - 0.05 || x > b.max.x + 0.05) continue;
      if (z < b.min.z - 0.05 || z > b.max.z + 0.05) continue;
      if (y < b.min.y - 1.2 || y > b.max.y + 0.6) continue;
      if (!best || b.max.y > best.max.y) best = b;
    }
    return best ? best.max.y : -Infinity;
  }
}
