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
    this.state = 'ground';
    this.flySpeed = 0;
    this.flyYawRate = 0;
    this.fov = 70;
    this.fovTarget = 70;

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
    this.state = 'ground';
    this.char.group.position.copy(this.pos);
    this.char.group.rotation.z = 0;
  }

  toggleFlight() {
    if (this.state === 'flight') {
      this.landingTarget = this._groundBelow();
      this.state = 'landing';
      this.flyPhase = 0;
    } else if (this.state === 'ground' || this.state === 'swim') {
      this.state = 'takeoff';
      this.flyPhase = 0;
      this.vel.y = 1.2;
      this.sim.audio.flightToggle();
    }
  }

  _groundBelow() {
    const g = this.sim.getGround(this.pos.x, this.pos.z);
    const w = this.sim.waterLevelAt ? this.sim.waterLevelAt(this.pos.x, this.pos.z) : -Infinity;
    const target = Math.max(g, w);
    return target > this.pos.y - 3 ? target : target;
  }

  update(dt, input, camera, sim) {
    const look = input.lookDelta();
    const sens = (sim.settings.sensitivity || 1) * 0.0022;
    const invY = sim.settings.invertY ? -1 : 1;
    this.yaw -= look.x * sens;
    this.pitch += look.y * sens * invY;
    const pMin = this.state === 'flight' ? -1.35 : -1.05;
    const pMax = this.state === 'flight' ? 1.35 : 1.15;
    this.pitch = THREE.MathUtils.clamp(this.pitch, pMin, pMax);

    if (input.wasPressed('KeyX')) this.toggleFlight();

    const flying = this.state === 'flight' || this.state === 'takeoff' || this.state === 'landing';
    if (flying) this._updateFlight(dt, input, sim);
    else if (this.state === 'swim') this._updateSwim(dt, input, sim);
    else this._updateGround(dt, input, sim);

    this.flyYawRate = THREE.MathUtils.damp(this.flyYawRate, 0, 6, dt);
    this._updateAnim(dt, flying);

    this._updateCamera(dt, input, camera, sim);
  }

  _updateGround(dt, input, sim) {
    const move = input.moveVec();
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
      if (!this.onGround && this.vel.y < -14) sim.audio.land();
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

    const water = sim.waterLevelAt ? sim.waterLevelAt(this.pos.x, this.pos.z) : -Infinity;
    if (water !== -Infinity && this.pos.y < water - 0.6) {
      this.state = 'swim';
      this.pos.y = water - 0.4;
      this.vel.y = 0;
    }

    const hSpeed = Math.hypot(this.vel.x, this.vel.z);
    const walking = hSpeed > 0.8;
    if (walking) {
      const target = Math.atan2(this.vel.x, this.vel.z);
      let d = target - this.char.group.rotation.y;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      this.char.group.rotation.y += d * Math.min(1, 12 * dt);
      this.flyYawRate = d / Math.max(dt, 1e-4);
    }

    this.char.group.position.copy(this.pos);

    this.stepTimer -= dt;
    if (walking && this.stepTimer <= 0 && this.onGround) {
      this.stepTimer = hSpeed > 6 ? 0.34 : 0.5;
      sim.audio.footstep(hSpeed > 6 ? 1 : 0);
    }

    this.fovTarget = input.sprint() && walking ? 76 : 70;
  }

  _updateSwim(dt, input, sim) {
    const move = input.moveVec();
    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(-Math.cos(this.yaw), 0, Math.sin(this.yaw));
    this.forward.copy(fwd);
    this.right.copy(right);

    const wish = new THREE.Vector3()
      .addScaledVector(right, move.x)
      .addScaledVector(fwd, -move.z);
    wish.y = 0;
    if (wish.lengthSq() > 0.001) wish.normalize();
    const swimSpeed = 4.2;
    this.vel.x += (wish.x * swimSpeed - this.vel.x) * Math.min(1, 6 * dt);
    this.vel.z += (wish.z * swimSpeed - this.vel.z) * Math.min(1, 6 * dt);
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;

    const water = sim.waterLevelAt(this.pos.x, this.pos.z);
    let targetY = water + 0.25;
    if (input.isDown('KeyQ')) targetY = water - 1.6;
    if (input.isDown('KeyE')) targetY = water + 0.25;
    this.vel.y += (targetY - this.pos.y) * 3 * dt;
    this.pos.y += this.vel.y * dt;
    this.pos.y = THREE.MathUtils.clamp(this.pos.y, water - 2.5, water + 0.5);

    if (input.isDown('Space')) this.pos.y = Math.min(this.pos.y + 6 * dt, water - 0.2);

    const groundH = sim.getGround(this.pos.x, this.pos.z);
    if (this.pos.y < groundH) this.pos.y = groundH;

    const g = sim.getGround(this.pos.x, this.pos.z);
    if (this.pos.y <= g + 0.3) {
      this.state = 'ground';
      this.pos.y = g;
      this.vel.set(0, 0, 0);
    }

    this.char.group.position.copy(this.pos);
    this.char.group.rotation.y = this.yaw + Math.PI;
    this.fovTarget = 70;
    this.onGround = false;
  }

  _updateFlight(dt, input, sim) {
    this.flyPhase += dt;
    if (this.state === 'takeoff') {
      this.vel.set(0, 0, 0);
      this.pos.y += dt * 2.2;
      if (this.flyPhase > 0.55) this.state = 'flight';
    } else if (this.state === 'landing') {
      const target = this.landingTarget;
      const g = sim.getGround(this.pos.x, this.pos.z);
      const w = sim.waterLevelAt ? sim.waterLevelAt(this.pos.x, this.pos.z) : -Infinity;
      const base = Math.max(g, w === -Infinity ? -Infinity : w);
      if (base !== -Infinity && target !== undefined) {
        const aim = Math.max(base, target);
        const hSpeed = Math.hypot(this.vel.x, this.vel.z);
        const move = input.moveVec();
        this._flightMove(dt, input, sim, 0.35);
        if (this.pos.y > aim + 0.5) this.pos.y = Math.max(this.pos.y - dt * (8 + this.flySpeed * 0.5), aim + 0.5);
        if (hSpeed < 1.2) {
          if (this.pos.y <= aim + 0.35) {
            this.pos.y = aim;
            this.vel.set(0, 0, 0);
            if (w !== -Infinity && aim === w) this.state = 'swim';
            else this.state = 'ground';
            this.onGround = true;
            sim.audio.land();
          }
        }
      } else {
        this.state = 'flight';
      }
      this.char.group.position.copy(this.pos);
      return;
    } else {
      this._flightMove(dt, input, sim, 1);
    }
    this.char.group.position.copy(this.pos);
  }

  _flightMove(dt, input, sim, throttle) {
    const cp = Math.cos(this.pitch);
    const dir = new THREE.Vector3(
      Math.sin(this.yaw) * cp,
      Math.sin(this.pitch),
      Math.cos(this.yaw) * cp
    );
    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(-Math.cos(this.yaw), 0, Math.sin(this.yaw));
    this.forward.copy(fwd);
    this.right.copy(right);

    const move = input.moveVec();
    let wish = new THREE.Vector3()
      .addScaledVector(dir, -move.z)
      .addScaledVector(right, move.x);
    if (wish.lengthSq() > 0.001) wish.normalize();

    let targetSpeed = 15 + this.flySpeed * 0.05;
    if (input.sprint()) targetSpeed = 42;
    if (this.pitch < -0.12) targetSpeed *= 1 + Math.abs(this.pitch) * 0.9;
    if (this.pitch > 0.12) targetSpeed *= Math.max(0.45, 1 - this.pitch * 0.6);

    const accel = 6;
    this.vel.x += (wish.x * targetSpeed - this.vel.x) * Math.min(1, accel * dt) * throttle;
    this.vel.z += (wish.z * targetSpeed - this.vel.z) * Math.min(1, accel * dt) * throttle;
    this.vel.y += (wish.y * targetSpeed - this.vel.y) * Math.min(1, accel * dt) * throttle;

    if (input.isDown('KeyQ')) this.vel.y = THREE.MathUtils.lerp(this.vel.y, 14, Math.min(1, 4 * dt));
    if (input.isDown('KeyE')) this.vel.y = THREE.MathUtils.lerp(this.vel.y, -14, Math.min(1, 4 * dt));
    if (input.isDown('Space')) this.vel.y = THREE.MathUtils.lerp(this.vel.y, 20, Math.min(1, 5 * dt));

    const old = this.pos.clone();
    this.pos.addScaledVector(this.vel, dt);

    const hit = sim.collision.sampleVolume(this.pos.x, this.pos.y, this.pos.z, this.radius);
    if (hit) {
      const best = { d: -1, axis: 0, n: 0 };
      const tests = [
        { axis: 'x', n: Math.sign(this.pos.x - old.x) || 1 },
        { axis: 'z', n: Math.sign(this.pos.z - old.z) || 1 },
        { axis: 'y', n: Math.sign(this.pos.y - old.y) || -1 }
      ];
      for (const t of tests) {
        const p = this.pos.clone();
        if (t.axis === 'x') p.x += t.n * (this.radius + 0.2);
        if (t.axis === 'z') p.z += t.n * (this.radius + 0.2);
        if (t.axis === 'y') p.y += t.n * (this.radius + 0.2);
        if (!sim.collision.sampleVolume(p.x, p.y, p.z, this.radius)) {
          if (t.axis === 'x') this.vel.x *= -0.35;
          if (t.axis === 'z') this.vel.z *= -0.35;
          if (t.axis === 'y') this.vel.y = 0;
          break;
        }
      }
    }

    const maxAlt = 6500;
    if (this.pos.y > maxAlt) this.pos.y = maxAlt;
    if (this.pos.y < -60) this.pos.y = -60;

    const hSpeed = Math.hypot(this.vel.x, this.vel.z);
    this.flySpeed = this.vel.length();
    const speedFactor = Math.min(this.flySpeed / 42, 1);
    this.fovTarget = 70 + speedFactor * 18;
  }

  _updateAnim(dt, flying) {
    const hSpeed = Math.hypot(this.vel.x, this.vel.z);
    if (this.state === 'swim') {
      this.char.animate(dt, 2.4, performance.now() / 1000, true, false, true);
    } else if (flying) {
      this.char.animate(dt, this.flySpeed, performance.now() / 1000, false, true);
      const bank = THREE.MathUtils.clamp(-this.flyYawRate * 1.4, -0.7, 0.7);
      const tilt = this.state === 'flight' ? Math.max(this.pitch - 0.18, -0.9) : 0;
      this.char.group.rotation.x = THREE.MathUtils.damp(this.char.group.rotation.x, tilt * 0.45, 5, dt);
      this.char.group.rotation.z = THREE.MathUtils.damp(this.char.group.rotation.z, bank, 5, dt);
    } else {
      const walking = this.onGround && hSpeed > 0.8;
      this.char.animate(dt, hSpeed, performance.now() / 1000, walking);
      this.char.group.rotation.x = THREE.MathUtils.damp(this.char.group.rotation.x, 0, 8, dt);
      this.char.group.rotation.z = THREE.MathUtils.damp(this.char.group.rotation.z, 0, 8, dt);
    }
  }

  _updateCamera(dt, input, camera, sim) {
    this.camDistTarget = sim.settings.cameraDistance || 6;
    if (this.state === 'flight') this.camDistTarget = Math.max(this.camDistTarget, 7);
    this.camDist = THREE.MathUtils.lerp(this.camDist, this.camDistTarget, Math.min(1, 5 * dt));
    if (input.wheel !== 0) {
      this.camDistTarget = THREE.MathUtils.clamp(this.camDistTarget + Math.sign(input.wheel) * 0.5, 3, 12);
      input.wheel = 0;
    }

    this.fov = THREE.MathUtils.lerp(this.fov, this.fovTarget, Math.min(1, 3 * dt));
    if (Math.abs(camera.fov - this.fov) > 0.01) {
      camera.fov = this.fov;
      camera.updateProjectionMatrix();
    }

    const eyeH = this.state === 'swim' ? 0.9 : this.eye;
    const eyePos = new THREE.Vector3(this.pos.x, this.pos.y + eyeH, this.pos.z);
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
