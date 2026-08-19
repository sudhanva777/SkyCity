import * as THREE from 'three';

export class WorldFrame {
  constructor(origin = new THREE.Vector3(0, 0, 0), scale = 1) {
    this.origin = origin;
    this.scale = scale;
  }

  toUniverse(p, out) {
    const o = out || new THREE.Vector3();
    o.set(p.x * this.scale + this.origin.x, p.y * this.scale + this.origin.y, p.z * this.scale + this.origin.z);
    return o;
  }

  toLocal(p, out) {
    const o = out || new THREE.Vector3();
    o.set((p.x - this.origin.x) / this.scale, (p.y - this.origin.y) / this.scale, (p.z - this.origin.z) / this.scale);
    return o;
  }
}

export const UNIVERSE_FRAME = new WorldFrame(new THREE.Vector3(0, 0, 0), 1);

export function worldToUniverse(frame, p, out) {
  return frame.toUniverse(p, out);
}

export function universeToWorld(frame, p, out) {
  return frame.toLocal(p, out);
}