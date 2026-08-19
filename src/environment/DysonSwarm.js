import * as THREE from 'three';
import { mulberry32 } from '../core/utils.js';

const UP = new THREE.Vector3(0, 1, 0);

export class DysonSwarm {
  constructor(scene, opts = {}) {
    this.scene = scene;
    this.count = opts.count || 2600;
    this.group = new THREE.Group();
    scene.add(this.group);

    this.geo = new THREE.PlaneGeometry(10, 6);
    this.matA = new THREE.MeshBasicMaterial({
      color: 0xfff3d0,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false
    });
    this.matB = this.matA.clone();
    this.matB.color.set(0xf0ead0);

    this.meshA = new THREE.InstancedMesh(this.geo, this.matA, this.count / 2);
    this.meshB = new THREE.InstancedMesh(this.geo, this.matB, this.count / 2);
    this.meshA.frustumCulled = false;
    this.meshB.frustumCulled = false;
    this.group.add(this.meshA, this.meshB);

    this.rng = mulberry32(777001);
    this.baseA = [];
    this.baseB = [];
    const fill = (arr, mesh) => {
      const c = new THREE.Color();
      for (let i = 0; i < this.count / 2; i++) {
        const theta = Math.acos(1 - this.rng() * 0.97);
        const az = this.rng() * Math.PI * 2;
        const dist = 26000 + this.rng() * 13000;
        const dir = new THREE.Vector3(
          Math.sin(theta) * Math.cos(az),
          Math.cos(theta),
          Math.sin(theta) * Math.sin(az)
        ).normalize();
        arr.push({
          dir,
          dist,
          size: 1 + this.rng() * 3.4,
          rot: this.rng() * Math.PI,
          spin: (this.rng() - 0.5) * 0.12
        });
        const shade = 0.55 + this.rng() * 0.45;
        c.setRGB(shade, shade * 0.97, shade * 0.86);
        mesh.setColorAt(i, c);
      }
    };
    fill(this.baseA, this.meshA);
    fill(this.baseB, this.meshB);

    this.angleA = 0;
    this.angleB = 2.1;
    this.axis = new THREE.Vector3();
    this.alignQ = new THREE.Quaternion();
    this.rotQ = new THREE.Quaternion();
    this.totalQ = new THREE.Quaternion();
    this.m = new THREE.Matrix4();
    this.v = new THREE.Vector3();
    this.s = new THREE.Vector3();
    this.qYaw = new THREE.Quaternion();
    this.qYawAxis = new THREE.Vector3(0, 1, 0);
    this.night = 0;
  }

  update(dt, sunDir, cameraPos, night) {
    this.night = night;
    this.group.position.copy(cameraPos);
    this.angleA += dt * 0.0045;
    this.angleB -= dt * 0.0031;

    this.matA.opacity = 0.08 + night * 0.42;
    this.matB.opacity = 0.06 + night * 0.34;

    this.axis.copy(sunDir);
    this.alignQ.setFromUnitVectors(UP, this.axis);

    this._fill(this.meshA, this.baseA, this.angleA);
    this._fill(this.meshB, this.baseB, this.angleB);
  }

  _fill(mesh, arr, angle) {
    this.rotQ.setFromAxisAngle(this.axis, angle);
    this.totalQ.copy(this.rotQ).multiply(this.alignQ);
    const m = this.m;
    for (let i = 0; i < arr.length; i++) {
      const e = arr[i];
      this.v.copy(e.dir).applyQuaternion(this.totalQ).multiplyScalar(e.dist);
      this.qYaw.setFromAxisAngle(this.qYawAxis, e.rot + angle * e.spin).multiply(this.totalQ);
      this.s.setScalar(e.size);
      m.compose(this.v, this.qYaw, this.s);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
}