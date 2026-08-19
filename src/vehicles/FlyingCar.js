import * as THREE from 'three';
import { mergeGeos } from '../core/utils.js';

function bodyGeometry() {
  return mergeGeos([
    { geo: new THREE.BoxGeometry(2.1, 0.55, 4.1), at: [0, 0.42, 0], rot: [0, 0, 0], scale: 1 },
    { geo: new THREE.BoxGeometry(1.8, 0.55, 2.1), at: [0, 0.95, -0.2], rot: [0, 0, 0], scale: 1 },
    { geo: new THREE.BoxGeometry(0.35, 0.22, 1.9), at: [-0.62, 0.12, 1.4], rot: [0, 0, 0], scale: 1 },
    { geo: new THREE.BoxGeometry(0.35, 0.22, 1.9), at: [0.62, 0.12, 1.4], rot: [0, 0, 0], scale: 1 }
  ]);
}

export class FlyingCar {
  constructor(scene, sim, x, z, name) {
    this.scene = scene;
    this.sim = sim;
    this.name = name || 'AIR TAXI';
    this.home = new THREE.Vector3(x, 0, z);
    this.pos = this.home.clone();
    this.yaw = Math.PI;
    this.vel = 0;
    this.alt = 8;
    this.setAlt = 8;
    this.bank = 0;
    this.energy = 100;
    this.occupied = false;
    this.t = Math.random() * 10;
    this.yawRate = 0;

    this.group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xdfe8ec, roughness: 0.35, metalness: 0.45
    });
    this.body = new THREE.Mesh(bodyGeometry(), bodyMat);
    this.group.add(this.body);

    const glow = (color, o = 0.9) => new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: o,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
    });
    this.canopy = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.4, 1.9), glow(0x9fd8ff, 0.85));
    this.canopy.position.set(0, 0.95, -0.2);
    this.group.add(this.canopy);

    this.thrusters = [];
    for (const [tx, tz] of [[-0.8, 1.7], [0.8, 1.7], [-0.8, -1.7], [0.8, -1.7]]) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.7, 8), bodyMat);
      t.position.set(tx, 0.05, tz);
      this.group.add(t);
      const g = new THREE.Mesh(new THREE.SphereGeometry(0.26, 6, 5), glow(0x9fe8ff, 0.95));
      g.position.set(tx, 0.32, tz);
      this.group.add(g);
      this.thrusters.push(g);
    }

    this.navA = new THREE.Mesh(new THREE.SphereGeometry(0.16, 5, 4), glow(0xff5040, 0.95));
    this.navA.position.set(-1.05, 0.7, -2.05);
    this.group.add(this.navA);
    this.navB = new THREE.Mesh(new THREE.SphereGeometry(0.16, 5, 4), glow(0x40ff80, 0.95));
    this.navB.position.set(1.05, 0.7, -2.05);
    this.group.add(this.navB);

    this.underGlow = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), glow(0x6fd0ff, 0.5));
    this.underGlow.position.set(0, 0.1, 0);
    this.underGlow.scale.set(3.2, 0.6, 5.2);
    this.group.add(this.underGlow);

    this.group.position.copy(this.pos);
    this.scene.add(this.group);
  }

  distanceToPlayer(p) {
    return Math.hypot(this.pos.x - p.pos.x, this.pos.z - p.pos.z);
  }

  enter() {
    this.occupied = true;
    this.setAlt = Math.max(this.setAlt, 8);
  }

  exit() {
    this.occupied = false;
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const m = o.material;
      if (m) {
        const list = Array.isArray(m) ? m : [m];
        for (const mm of list) mm.dispose();
      }
    });
    this.group = null;
    this.body = null;
    this.thrusters = [];
  }

  get speedKmh() {
    return Math.abs(this.vel) * 3.6;
  }

  update(dt, input, camera) {
    this.t += dt;
    const look = input.lookDelta();
    const sens = (this.sim.settings.sensitivity || 1) * 0.0018;
    this.yaw -= look.x * sens;
    this.pitch = (this.pitch || 0) + look.y * sens * (this.sim.settings.invertY ? -1 : 1);
    this.pitch = THREE.MathUtils.clamp(this.pitch, -0.5, 0.55);

    const steering = (input.isDown('KeyA') ? 1 : 0) - (input.isDown('KeyD') ? 1 : 0);
    this.yawRate = THREE.MathUtils.damp(this.yawRate, steering * 1.8, 4, dt);
    this.yaw += this.yawRate * dt;

    const throttle = input.isDown('KeyW') || input.isDown('ArrowUp');
    const brake = input.isDown('KeyS') || input.isDown('ArrowDown');
    const boost = input.sprint();
    const maxSpeed = boost && this.energy > 2 ? 72 : 36;
    if (throttle) {
      this.vel = THREE.MathUtils.damp(this.vel, maxSpeed, 0.9, dt);
      if (boost && this.energy > 2) this.energy -= 1.6 * dt;
    } else if (brake) {
      if (this.vel > 0.5) this.vel = THREE.MathUtils.damp(this.vel, 0, 2.2, dt);
      else this.vel = THREE.MathUtils.damp(this.vel, -12, 1.2, dt);
    } else {
      this.vel = THREE.MathUtils.damp(this.vel, 0, 1.1, dt);
    }
    if (!boost) this.energy = Math.min(100, this.energy + 2.2 * dt);

    if (input.isDown('Space')) this.setAlt += 14 * dt;
    if (input.isDown('ControlLeft') || input.isDown('ControlRight')) this.setAlt -= 12 * dt;
    this.setAlt = THREE.MathUtils.clamp(this.setAlt, 4, 900);

    const ground = Math.max(this.sim.getGround(this.pos.x, this.pos.z), 0);
    const targetAlt = Math.max(this.setAlt, ground + 5);
    this.alt = THREE.MathUtils.damp(this.alt, targetAlt, 1.6, dt);
    this.pos.y = this.alt;

    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const newX = this.pos.x + fwd.x * this.vel * dt;
    const newZ = this.pos.z + fwd.z * this.vel * dt;
    const hit = this.sim.collision.sampleVolume(newX, this.pos.y + 1.2, newZ, 2.2);
    if (hit) {
      this.vel = 0;
    } else {
      this.pos.x = newX;
      this.pos.z = newZ;
    }

    this.bank = THREE.MathUtils.damp(this.bank, -this.yawRate * this.vel * 0.012, 3, dt);
    this.group.position.set(this.pos.x, this.pos.y + Math.sin(this.t * 1.6) * 0.05, this.pos.z);
    this.group.rotation.set(this.bank * 0.4, this.yaw + Math.PI, this.bank);

    this.canopy.material.opacity = 0.55 + Math.sin(this.t * 3) * 0.2;
    this.navA.material.opacity = this.t % 1 < 0.5 ? 0.95 : 0.1;
    this.navB.material.opacity = this.t % 1 < 0.5 ? 0.1 : 0.95;
    for (const t of this.thrusters) {
      t.material.opacity = 0.6 + Math.random() * 0.35;
      t.scale.setScalar(0.8 + Math.random() * 0.5);
    }
    this.underGlow.material.opacity = 0.25 + this.sim.time.nightFactor() * 0.4 + this.vel * 0.004;

    this._camera(dt, camera);
  }

  _camera(dt, camera) {
    const cp = Math.cos(this.pitch);
    const back = new THREE.Vector3(
      -Math.sin(this.yaw) * cp,
      Math.sin(this.pitch),
      -Math.cos(this.yaw) * cp
    );
    const speedFactor = Math.min(this.vel / 72, 1);
    const dist = 9 + speedFactor * 2;
    let camPos = this.pos.clone().addScaledVector(back, dist);
    camPos.y += 3.4;
    const ground = Math.max(this.sim.getGround(camPos.x, camPos.z), 0);
    if (camPos.y < ground + 1.5) camPos.y = ground + 1.5;
    camera.position.copy(camPos);
    camera.lookAt(this.pos.x, this.pos.y + 1.2, this.pos.z);
    const fov = 70 + speedFactor * 16;
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, fov, Math.min(1, 3 * dt));
      camera.updateProjectionMatrix();
    }
  }
}
