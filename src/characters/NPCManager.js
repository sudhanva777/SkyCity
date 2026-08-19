import * as THREE from 'three';
import { NPC } from './NPC.js';
import { mulberry32, makeCanvasTexture, coastX } from '../core/utils.js';

export class NPCManager {
  constructor(scene, sim, city) {
    this.scene = scene;
    this.sim = sim;
    this.city = city;
    this.npcs = [];
    this.rng = mulberry32(12345);
    this.animatedMax = sim.isMobile ? 12 : 34;
    this.frame = 0;
    this.t = 0;

    this.bodyGeo = new THREE.BoxGeometry(0.5, 1.06, 0.3);
    this.bodyMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
    this.headGeo = new THREE.BoxGeometry(0.38, 0.38, 0.38);
    this.headMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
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
    const extraPools = [spots.beach || [], spots.park || [], spots.lake || []];
    for (let i = 0; i < n; i++) {
      const r = this.rng();
      let home;
      if (r < 0.72) {
        home = homes[Math.floor(this.rng() * homes.length)] || { x: 0, z: 0, district: 'core' };
      } else {
        const pool = extraPools[Math.floor(this.rng() * extraPools.length)];
        const s = pool.length ? pool[Math.floor(this.rng() * pool.length)] : { x: 0, z: 0 };
        home = { x: s.x, z: s.z, district: 'garden' };
      }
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
    this._clusters();
  }

  _clusters() {
    const tex = makeCanvasTexture(128, (ctx, s) => {
      ctx.clearRect(0, 0, s, s);
      for (let i = 0; i < 150; i++) {
        const x = 20 + Math.random() * (s - 40);
        const y = 30 + Math.random() * (s - 55);
        const h = 8 + Math.random() * 16;
        ctx.fillStyle = Math.random() > 0.4
          ? 'rgba(180,200,210,0.55)'
          : 'rgba(90,120,130,0.55)';
        ctx.fillRect(x - 1.5, y - h, 3, h);
        ctx.fillStyle = 'rgba(240,210,180,0.5)';
        ctx.beginPath();
        ctx.arc(x, y - h - 1.5, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    const spots = [
      [0, 30], [120, 120], [-160, 90], [670, -640],
      [2380, 300], [coastX(0) - 60, 0], [0, 3400], [-540, -560]
    ];
    this.clusterMeshes = [];
    for (const [x, z] of spots) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(90, 60),
        new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          toneMapped: false
        })
      );
      m.position.set(x, 2.2, z);
      m.rotation.y = Math.random() * Math.PI;
      this.scene.add(m);
      this.clusterMeshes.push(m);
    }
  }

  noteEvent(type, pos) {
    const radius = type === 'launch' ? 950 : 500;
    for (const npc of this.npcs) {
      const d = Math.hypot(npc.pos.x - pos.x, npc.pos.z - pos.z);
      if (d < radius && Math.random() < 0.75) {
        npc.watch(6 + Math.random() * 6);
      }
    }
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
    this.frame++;
    const hours = this.sim.time.hours;
    const px = this.sim.player.pos.x, pz = this.sim.player.pos.z;

    const sorted = this.npcs.map((npc, i) => ({ npc, i, d: Math.hypot(npc.pos.x - px, npc.pos.z - pz) }));
    sorted.sort((a, b) => a.d - b.d);

    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    const q1 = new THREE.Quaternion();

    const slowFrame = this.frame % 4 === 0;
    for (const item of sorted) {
      const npc = item.npc;
      const full = item.d < 130 && npc.full;
      if (npc.char.group.visible !== full) npc.char.group.visible = full;
      if (item.d > 700) {
        if (!slowFrame) continue;
        npc.update(dt * 4, hours, this.sim.collision, full);
      } else {
        npc.update(dt, hours, this.sim.collision, full);
      }
    }
    for (const item of sorted) {
      const npc = item.npc;
      if (npc.char.group.visible) {
        v.set(0, -1000, 0);
        m.compose(v, q, new THREE.Vector3(0.001, 0.001, 0.001));
        this.crowdBodies.setMatrixAt(item.i, m);
        this.crowdHeads.setMatrixAt(item.i, m);
        continue;
      }
      if (item.d > 700 && !slowFrame) continue;
      q1.setFromAxisAngle(new THREE.Vector3(0, 1, 0), npc.heading);
      v.set(npc.pos.x, npc.pos.y + 0.53, npc.pos.z);
      s.set(1, 1, 1);
      m.compose(v, q1, s);
      this.crowdBodies.setMatrixAt(item.i, m);
      v.y = npc.pos.y + 1.36;
      m.compose(v, q1, s);
      this.crowdHeads.setMatrixAt(item.i, m);
    }

    this.crowdBodies.instanceMatrix.needsUpdate = true;
    this.crowdHeads.instanceMatrix.needsUpdate = true;

    const pp = this.sim.player.pos;
    for (const cl of this.clusterMeshes) {
      const d = Math.hypot(cl.position.x - pp.x, cl.position.z - pp.z);
      const target = d > 260 && d < 2600 ? Math.min((d - 260) / 500, 1) * 0.6 : 0;
      cl.material.opacity = THREE.MathUtils.lerp(cl.material.opacity, target, Math.min(1, dt * 2));
    }
  }
}
