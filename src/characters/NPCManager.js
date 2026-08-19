import * as THREE from 'three';
import { NPC } from './NPC.js';
import { mulberry32 } from '../core/utils.js';

export class NPCManager {
  constructor(scene, sim, city) {
    this.scene = scene;
    this.sim = sim;
    this.city = city;
    this.npcs = [];
    this.rng = mulberry32(12345);
    this.animatedMax = sim.isMobile ? 10 : 26;

    this.bodyGeo = new THREE.BoxGeometry(0.5, 1.06, 0.3);
    this.bodyMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    this.headGeo = new THREE.BoxGeometry(0.38, 0.38, 0.38);
    this.headMat = new THREE.MeshLambertMaterial({ color: 0xffffff });

    this.t = 0;
  }

  spawn(n, spots) {
    this.count = n;
    const districts = this.cityDistricts();
    const homes = [];
    for (const d of districts) {
      const pool = spots[d.id] || [];
      for (let i = 0; i < pool.length; i++) {
        homes.push({ x: pool[i].x, z: pool[i].z, district: d.id });
      }
    }
    for (let i = 0; i < n; i++) {
      const home = homes[Math.floor(this.rng() * homes.length)] || { x: 0, z: 0, district: 'core' };
      const npc = new NPC(this.scene, {
        sim: this.sim,
        city: this.city,
        rng: this.rng,
        x: home.x + (this.rng() - 0.5) * 40,
        z: home.z + (this.rng() - 0.5) * 40,
        home: { x: home.x, z: home.z },
        work: this._workFor(home.district, spots)
      });
      npc.setDistricts(districts);
      this.npcs.push(npc);
    }

    this.crowdBodies = new THREE.InstancedMesh(this.bodyGeo, this.bodyMat, n);
    this.crowdHeads = new THREE.InstancedMesh(this.headGeo, this.headMat, n);
    this.crowdBodies.frustumCulled = false;
    this.crowdHeads.frustumCulled = false;
    const c = new THREE.Color();
    this.npcs.forEach((npc, i) => {
      c.set(npc.colors.torso);
      this.crowdBodies.setColorAt(i, c);
      c.set(npc.colors.skin);
      this.crowdHeads.setColorAt(i, c);
    });
    this.scene.add(this.crowdBodies, this.crowdHeads);
  }

  _workFor(district, spots) {
    const pool = spots[district];
    if (pool && pool.length) {
      const s = pool[Math.floor(this.rng() * pool.length)];
      return { x: s.x, z: s.z };
    }
    return { x: 0, z: 0 };
  }

  cityDistricts() {
    return this.city.districtList;
  }

  update(dt) {
    this.t += dt;
    const hours = this.sim.time.hours;
    const px = this.sim.player.pos.x, pz = this.sim.player.pos.z;

    const sorted = this.npcs.map((npc, i) => ({ npc, i, d: Math.hypot(npc.pos.x - px, npc.pos.z - pz) }));
    sorted.sort((a, b) => a.d - b.d);

    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    const q1 = new THREE.Quaternion();

    sorted.forEach((item, rank) => {
      const npc = item.npc;
      const full = rank < this.animatedMax;
      if (npc.full !== full) {
        npc.full = full;
        npc.char.group.visible = full;
      }
      if (full) {
        npc.update(dt, hours, this.sim.collision);
      } else {
        npc.update(dt, hours, this.sim.collision);
        q1.setFromAxisAngle(new THREE.Vector3(0, 1, 0), npc.heading);
        v.set(npc.pos.x, npc.pos.y + 0.53, npc.pos.z);
        s.set(1, 1, 1);
        m.compose(v, q1, s);
        this.crowdBodies.setMatrixAt(item.i, m);
        v.y = npc.pos.y + 1.36;
        m.compose(v, q1, s);
        this.crowdHeads.setMatrixAt(item.i, m);
      }
    });

    for (const item of sorted) {
      if (item.npc.full) {
        v.set(0, -1000, 0);
        m.compose(v, q, new THREE.Vector3(0.001, 0.001, 0.001));
        this.crowdBodies.setMatrixAt(item.i, m);
        this.crowdHeads.setMatrixAt(item.i, m);
      }
    }

    this.crowdBodies.instanceMatrix.needsUpdate = true;
    this.crowdHeads.instanceMatrix.needsUpdate = true;
  }
}
