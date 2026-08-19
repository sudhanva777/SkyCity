import * as THREE from 'three';
import { mulberry32, makeRadialTexture } from '../core/utils.js';

export class Events {
  constructor(scene, sim) {
    this.scene = scene;
    this.sim = sim;
    this.rng = mulberry32(31415);
    this.t = 0;
    this.nextSwarm = 40;
    this.nextShooting = 15;
    this.nextFlare = 70;

    const n = 90;
    const geo = new THREE.BufferGeometry();
    this.swarmPos = new Float32Array(n * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(this.swarmPos, 3));
    this.swarm = new THREE.Points(geo, new THREE.PointsMaterial({
      color: 0xfff0c8,
      size: 2.2,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
      toneMapped: false
    }));
    this.swarm.frustumCulled = false;
    this.swarm.visible = false;
    this.scene.add(this.swarm);

    const tex = makeRadialTexture(64, 'rgba(255,255,255,0.9)', 'rgba(255,255,255,0)');
    this.flare = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, color: 0xd8ecff, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
    }));
    this.flare.scale.setScalar(600);
    this.flare.visible = false;
    this.scene.add(this.flare);

    this.districts = [
      [0, 62], [672, -672], [950, 0], [-672, 672],
      [2300, 1800], [2380, 300], [0, 1300], [-950, 0]
    ];
  }

  update(dt, cameraPos) {
    this.t += dt;
    const t = this.t;

    if (this.swarmActive) {
      this.swarmTimer -= dt;
      const fade = THREE.MathUtils.clamp(this.swarmTimer / 4, 0, 1);
      this.swarm.material.opacity = fade * 0.75;
      const p = this.swarmPos;
      for (let i = 0; i < p.length; i += 3) {
        p[i] += Math.sin(t * 0.6 + i) * dt * 2.2;
        p[i + 1] += Math.cos(t * 0.5 + i * 0.7) * dt * 1.6;
        p[i + 2] += Math.sin(t * 0.4 + i * 1.3) * dt * 2;
      }
      this.swarm.geometry.attributes.position.needsUpdate = true;
      if (this.swarmTimer <= 0) {
        this.swarmActive = false;
        this.swarm.visible = false;
      }
    } else {
      this.nextSwarm -= dt;
      if (this.nextSwarm <= 0) {
        this.nextSwarm = 55 + this.rng() * 80;
        this._startSwarm();
      }
    }

    if (this.flareActive) {
      this.flareTimer -= dt;
      this.flare.position.x += this.flareVel.x * dt;
      this.flare.position.y += this.flareVel.y * dt;
      this.flare.position.z += this.flareVel.z * dt;
      const fade = THREE.MathUtils.clamp(this.flareTimer / 3, 0, 1);
      this.flare.material.opacity = fade * 0.9;
      if (this.flareTimer <= 0) {
        this.flareActive = false;
        this.flare.visible = false;
      }
    } else {
      this.nextFlare -= dt;
      if (this.nextFlare <= 0) {
        this.nextFlare = 90 + this.rng() * 140;
        this._startFlare();
      }
    }
  }

  _startSwarm() {
    const d = this.districts[Math.floor(this.rng() * this.districts.length)];
    const p = this.swarmPos;
    for (let i = 0; i < p.length; i += 3) {
      p[i] = d[0] + (this.rng() - 0.5) * 260;
      p[i + 1] = 55 + this.rng() * 70;
      p[i + 2] = d[1] + (this.rng() - 0.5) * 260;
    }
    this.swarm.geometry.attributes.position.needsUpdate = true;
    this.swarm.visible = true;
    this.swarmTimer = 26 + this.rng() * 16;
    this.swarmActive = true;
    this.sim.npcs && this.sim.npcs.noteEvent && this.sim.npcs.noteEvent('swarm', { x: d[0], z: d[1] });
  }

  _startFlare() {
    const from = new THREE.Vector3((this.rng() - 0.5) * 14000, 6000 + this.rng() * 4000, (this.rng() - 0.5) * 14000);
    const to = new THREE.Vector3((this.rng() - 0.5) * 14000, 3000 + this.rng() * 3000, (this.rng() - 0.5) * 14000);
    this.flareVel = to.sub(from).multiplyScalar(0.02);
    this.flare.position.copy(from);
    this.flare.visible = true;
    this.flareTimer = 12;
    this.flareActive = true;
  }
}
