import * as THREE from 'three';
import { makeCharacter } from './CharacterFactory.js';

export class Player {
  constructor(scene, sim) {
    this.sim = sim;
    this.pos = new THREE.Vector3(0, 0, 130);
    this.vel = new THREE.Vector3();
    this.yaw = Math.PI;
    this.pitch = -0.06;
    this.onGround = true;
    this.radius = 0.42;
    this.eye = 1.6;
    this.sprint = false;
    this.camDist = 6;
    this.camDistTarget = 6;
    this.animPhase = 0;
    this.stepTimer = 0;
    this.camMode = 'third';

    this.char = makeCharacter({
      skin: 0xf0c49c,
      torso: 0x4fbfa8,
      pants: 0x31424a,
      hair: 0x2e2a26,
      trim: 0xe8f4ee
    });
    this.char.group.scale.setScalar(1.02);
    scene.add(this.char.group);

    this.forward = new THREE.Vector3(0, 0, -1);
    this.right = new THREE.Vector3(1, 0, 0);
  }

  spawn(x, z) {
    this.pos.set(x, 0, z);
    this.vel.set(0, 0, 0);
    this.char.group.position.copy(this.pos);
  }

  update(dt, input, camera, sim) {
    const move = input.moveVec();
    const look = input.lookDelta();
    const sens = (sim.settings.sensitivity || 1) * 0.0022;
    const invY = sim.settings.invertY ? -1 : 1;
    this.yaw -= look.x * sens;
    this.pitch += look.y * sens * invY;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -1.05, 1.15);

    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(-Math.cos(this.yaw), 0, Math.sin(this.yaw));
    this.forward.copy(fwd);
    this.right.copy(right);

    const wish = new THREE.Vector3()
      .addScaledVector(right, move.x)
      .addScaledVector(fwd, -move.z);
    wish.y = 0;
    if (wish.lengthSq() > 0.001) wish.normalize();

    const accel = this.onGround ? 30 : 8;
    const targetSpeed = input.sprint() ? 8.4 : move.z !== 0 || move.x !== 0 ? (move.z !== 0 && Math.abs(move.x) < 0.1 ? 5.6 : 4.6) : 0;
    if (targetSpeed > 0.6) {
      this.vel.x += (wish.x * targetSpeed - this.vel.x) * Math.min(1, accel * dt);
      this.vel.z += (wish.z * targetSpeed - this.vel.z) * Math.min(1, accel * dt);
    } else {
      const dec = this.onGround ? 14 : 4;
      this.vel.x *= Math.max(0, 1 - dec * dt);
      this.vel.z *= Math.max(0, 1 - dec * dt);
    }

    const oldX = this.pos.x, oldZ = this.pos.z;
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    const resolved = sim.collision.resolve(this.pos.x, this.pos.z, oldX, oldZ, this.radius);
    this.pos.x = resolved.x;
    this.pos.z = resolved.z;

    const groundH = sim.getGround(this.pos.x, this.pos.z);
    this.vel.y -= 32 * dt;
    this.pos.y += this.vel.y * dt;
    if (this.pos.y <= groundH && this.vel.y <= 0) {
      this.pos.y = groundH;
      this.vel.y = 0;
      this.onGround = true;
    } else {
      this.onGround = false;
    }
    if (!this.onGround) {
      const res2 = sim.collision.resolve(this.pos.x, this.pos.z, oldX, oldZ, this.radius);
      this.pos.x = res2.x;
      this.pos.z = res2.z;
    }

    if (input.wasPressed('Space')) {
      if (this.onGround) {
        this.vel.y = 12.2;
        this.onGround = false;
      }
    }

    const hSpeed = Math.hypot(this.vel.x, this.vel.z);
    const walking = hSpeed > 0.8;
    if (walking) {
      const target = Math.atan2(this.vel.x, this.vel.z);
      let d = target - this.char.group.rotation.y;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      this.char.group.rotation.y += d * Math.min(1, 12 * dt);
    }

    this.char.group.position.copy(this.pos);
    this.char.animate(dt, hSpeed, performance.now() / 1000, walking);

    this.stepTimer -= dt;
    if (walking && this.stepTimer <= 0 && this.onGround) {
      this.stepTimer = hSpeed > 6 ? 0.34 : 0.5;
      sim.audio.footstep(hSpeed > 6 ? 1 : 0);
    }

    this.camDistTarget = sim.settings.cameraDistance || 6;
    this.camDist = THREE.MathUtils.lerp(this.camDist, this.camDistTarget, Math.min(1, 5 * dt));
    if (input.wheel !== 0) {
      this.camDistTarget = THREE.MathUtils.clamp(this.camDistTarget + Math.sign(input.wheel) * 0.5, 3, 10);
      input.wheel = 0;
    }

    const eyePos = new THREE.Vector3(this.pos.x, this.pos.y + this.eye, this.pos.z);
    const cp = new THREE.Vector3(
      eyePos.x + Math.sin(this.yaw) * Math.cos(this.pitch) * this.camDist,
      eyePos.y + Math.sin(this.pitch) * this.camDist,
      eyePos.z + Math.cos(this.yaw) * Math.cos(this.pitch) * this.camDist
    );

    const step = 1.2;
    const dir = new THREE.Vector3().subVectors(cp, eyePos);
    const len = dir.length();
    dir.normalize();
    let camPos = eyePos.clone();
    let free = len;
    for (let d = step; d <= len; d += step) {
      const p = eyePos.clone().addScaledVector(dir, d);
      if (sim.collision.solidAt(p.x, p.y, p.z)) {
        free = d - step;
        break;
      }
    }
    camPos.addScaledVector(dir, free);
    camera.position.copy(camPos);
    camera.lookAt(eyePos.x, this.pos.y + 1.4, eyePos.z);
  }
}
