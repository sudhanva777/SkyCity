import * as THREE from 'three';
import { makeCharacter } from './CharacterFactory.js';

const ROLES = [
  { id: 'worker', torso: 0xdfe8e2, pants: 0x5a6b74 },
  { id: 'scientist', torso: 0xd8e8f4, pants: 0x4a5a66 },
  { id: 'student', torso: 0x7fc4b0, pants: 0x39494f },
  { id: 'engineer', torso: 0xd8c8a8, pants: 0x5a5244 },
  { id: 'artist', torso: 0xb98ac4, pants: 0x4a3a55 },
  { id: 'elder', torso: 0xc8d2c8, pants: 0x66705f },
  { id: 'child', torso: 0xf2a08a, pants: 0x39495a },
  { id: 'medic', torso: 0xe8f0f4, pants: 0x5a8a8a }
];

const SKINS = [0xf2c9a0, 0xe8b48c, 0xc98a5f, 0x8a5a3a, 0xf0d8b8, 0xd8a878];
const HAIRS = [0x3a2e28, 0x6a4a32, 0x2e2620, 0x8a7a6a, 0x4a3a3a, 0xd8c8a0];

export class NPC {
  constructor(scene, opts) {
    this.sim = opts.sim;
    this.city = opts.city;
    this.rng = opts.rng;

    const role = ROLES[Math.floor(this.rng() * ROLES.length)];
    this.role = role.id;
    this.speed = 0.9 + this.rng() * 1.0;
    this.colors = {
      torso: role.torso,
      pants: role.pants,
      skin: SKINS[Math.floor(this.rng() * SKINS.length)],
      hair: HAIRS[Math.floor(this.rng() * HAIRS.length)]
    };

    this.char = makeCharacter(this.colors);
    this.char.group.scale.setScalar(0.92 + this.rng() * 0.16);
    scene.add(this.char.group);

    this.pos = new THREE.Vector3(opts.x, 0, opts.z);
    this.heading = this.rng() * Math.PI * 2;
    this.goal = null;
    this.goalType = 'idle';
    this.state = 'idle';
    this.stateTimer = 1 + this.rng() * 3;
    this.turnDir = this.rng() > 0.5 ? 1 : -1;
    this.home = opts.home || { x: opts.x, z: opts.z };
    this.work = opts.work || this.home;
    this.elapsed = 0;
    this.visible = true;
    this.full = true;
    this._blockedTimer = 0;
  }

  schedule(hours) {
    const r = this.role;
    const picks = [];
    if (hours >= 6 && hours < 9) {
      picks.push(this.work, 'park', 'plaza');
    } else if (hours >= 9 && hours < 13) {
      picks.push(this.work, this.work, 'study');
    } else if (hours >= 13 && hours < 14.5) {
      picks.push('park', 'plaza', this.work);
    } else if (hours >= 14.5 && hours < 18) {
      picks.push(this.work, 'study', this.work);
    } else if (hours >= 18 && hours < 22) {
      picks.push('plaza', 'park', 'lake', 'social');
    } else {
      picks.push(this.home, this.home, this.home);
    }
    if (r === 'child') {
      picks.length = 0;
      if (hours >= 7 && hours < 18) picks.push('park', 'park', 'plaza');
      else picks.push(this.home);
    } else if (r === 'elder') {
      picks.length = 0;
      if (hours >= 7 && hours < 20) picks.push('park', 'plaza', 'lake');
      else picks.push(this.home);
    } else if (r === 'artist' || r === 'scientist') {
      if (hours >= 9 && hours < 18) picks.length = 0, picks.push('study', 'work');
    }
    const pick = picks[Math.floor(this.rng() * picks.length)];
    this._setGoal(pick);
  }

  _setGoal(key) {
    if (key && key.x !== undefined && key.z !== undefined) {
      if (this._pathClear(this.pos.x, this.pos.z, key.x, key.z)) {
        this.goal = new THREE.Vector2(key.x, key.z);
        this.goalType = 'point';
      }
      return;
    }
    const pool = this.city.spots[key] || this.city.spots[this._nearestDistrict()];
    if (!pool || pool.length === 0) return;
    const spot = pool[Math.floor(this.rng() * pool.length)];
    if (this._pathClear(this.pos.x, this.pos.z, spot.x, spot.z)) {
      this.goal = new THREE.Vector2(spot.x, spot.z);
      this.goalType = key;
    }
  }

  _pathClear(x0, z0, x1, z1) {
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      const x = x0 + (x1 - x0) * t;
      const z = z0 + (z1 - z0) * t;
      const cd = Math.abs(Math.hypot(x, z) - 1350);
      if (cd < 80) return false;
      if (Math.hypot(x + 672, z - 672) < 235) return false;
      if (this._waterDanger(x, z) > 0.3) return false;
    }
    return true;
  }

  _nearestDistrict() {
    let best = 'core', bd = Infinity;
    for (const d of this.cityDistricts) {
      const dd = Math.hypot(this.pos.x - d.cx, this.pos.z - d.cz);
      if (dd < bd) {
        bd = dd;
        best = d.id;
      }
    }
    return best;
  }

  setDistricts(list) {
    this.cityDistricts = list;
  }

  watch(duration) {
    this.watchTimer = duration;
  }

  _waterDanger(x, z) {
    if (!this.sim.waterLevelAt) return 0;
    const w = this.sim.waterLevelAt(x, z);
    if (w === -Infinity) return 0;
    const g = this.sim.getGround(x, z);
    return w > g + 0.2 ? w - g : 0;
  }

  update(dt, hours, collision, full) {
    this.elapsed += dt;
    this.stateTimer -= dt;

    if (this.watchTimer > 0) {
      this.watchTimer -= dt;
      this.state = 'watch';
      if (full) {
        this.char.group.rotation.x = THREE.MathUtils.damp(this.char.group.rotation.x, 0.3, 3, dt);
      }
      this.char.animate(dt, 0, this.elapsed, false);
      const ground = this.sim.getGround(this.pos.x, this.pos.z);
      this.pos.y = ground;
      this.char.group.position.copy(this.pos);
      this.char.group.rotation.y = this.heading;
      return;
    }
    this.char.group.rotation.x = 0;

    if (this.hiddenUntil > 0) {
      this.hiddenUntil -= dt;
      if (this.hiddenUntil <= 0) {
        this.pos.set(this.home.x, 0, this.home.z);
        this.hiddenUntil = 0;
      }
      if (full) this.char.group.visible = false;
      return;
    }

    if (this.stateTimer <= 0) {
      this.schedule(hours);
      this.stateTimer = 40 + this.rng() * 30;
    }

    const dist = this.goal ? Math.hypot(this.goal.x - this.pos.x, this.goal.y - this.pos.z) : 0;

    if (this.goal && dist > 2.2) {
      const dx = this.goal.x - this.pos.x;
      const dz = this.goal.y - this.pos.z;
      const d = Math.hypot(dx, dz);
      const dirX = dx / d, dirZ = dz / d;

      if (this._waterDanger(this.pos.x, this.pos.z) > 0.3) {
        this.heading += Math.PI;
        this.pos.x += Math.sin(this.heading) * this.speed * dt;
        this.pos.z += Math.cos(this.heading) * this.speed * dt;
        this.goal = null;
        this.state = 'idle';
      } else {
        const aheadX = this.pos.x + dirX * 1.4;
        const aheadZ = this.pos.z + dirZ * 1.4;
        if (collision.isBlocked(aheadX, aheadZ, 0.3)) {
          if (this._blockedTimer <= 0) {
            this.heading += this.turnDir * (0.9 + this.rng() * 0.8);
            this.turnDir *= -1;
            this._blockedTimer = 0.7;
          }
          this._blockedTimer -= dt;
          const hx = Math.sin(this.heading) * 1.4;
          const hz = Math.cos(this.heading) * 1.4;
          this.pos.x += hx * this.speed * 0.5 * dt;
          this.pos.z += hz * this.speed * 0.5 * dt;
        } else {
          this.pos.x += dirX * this.speed * dt;
          this.pos.z += dirZ * this.speed * dt;
          this.heading = Math.atan2(dirX, dirZ);
          this._blockedTimer = 0;
        }
      }
      this.state = 'walk';
    } else {
      if (this.goal && dist <= 2.2 && (this.goalType === 'work' || this.goalType === 'study')) {
        if (Math.random() < 0.35) {
          this.hiddenUntil = 25 + this.rng() * 60;
          if (full) this.char.group.visible = false;
        }
      }
      this.goal = null;
      this.state = 'idle';
      if (Math.random() < 0.004) this.heading += (this.rng() - 0.5) * 0.8;
    }

    const ground = this.sim.getGround(this.pos.x, this.pos.z);
    this.pos.y = ground;
    this.char.group.position.copy(this.pos);
    this.char.group.rotation.y = this.heading;
    this.char.animate(dt, this.state === 'walk' ? this.speed : 0, this.elapsed, this.state === 'walk');
  }
}
