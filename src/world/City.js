import * as THREE from 'three';
import { Terrain } from './Terrain.js';
import { Roads } from './Roads.js';
import { Water } from './Water.js';
import { Nature } from './Nature.js';
import { Buildings } from './Buildings.js';
import { Landmarks } from './Landmarks.js';
import { Ocean } from './Ocean.js';
import { mulberry32, coastX } from '../core/utils.js';

export const DISTRICTS = [
  { id: 'core', name: 'Civilization Core', cx: 0, cz: 0, r: 320 },
  { id: 'university', name: 'University District', cx: 0, cz: -950, r: 480 },
  { id: 'garden', name: 'Residential Garden District', cx: 672, cz: -672, r: 500 },
  { id: 'science', name: 'Science District', cx: 950, cz: 0, r: 480 },
  { id: 'cultural', name: 'Cultural District', cx: 672, cz: 672, r: 500 },
  { id: 'industrial', name: 'Industrial Automation', cx: 0, cz: 950, r: 480 },
  { id: 'ecological', name: 'Ecological District', cx: -672, cz: 672, r: 500 },
  { id: 'energy', name: 'Energy District', cx: -950, cz: 0, r: 480 },
  { id: 'orbital', name: 'Orbital Access District', cx: -672, cz: -672, r: 500 },
  { id: 'beachfront', name: 'Beachfront District', cx: 2380, cz: 300, r: 820 },
  { id: 'coastal', name: 'Coastal Gardens', cx: 2350, cz: -1150, r: 700 },
  { id: 'harbor', name: 'Harbor District', cx: 1600, cz: 1700, r: 620 }
];

export class City {
  constructor(scene, collision, reg, opts = {}) {
    this.scene = scene;
    this.collision = collision;
    this.reg = reg;
    this.opts = opts;
    this.terrain = new Terrain(scene);
    this.roads = new Roads(scene, collision);
    this.water = new Water(scene);
    this.nature = new Nature(scene, collision);
    this.buildings = new Buildings(scene, collision);
    this.landmarks = new Landmarks(scene, collision, reg, opts);
    this.ocean = new Ocean(scene, collision, reg);
    this.districtList = DISTRICTS;
  }

  build() {
    this.terrain.build();
    this.roads.build();
    this.buildings.build(DISTRICTS, {});
    this.landmarks.build();
    this.nature.build();
    this.ocean.build();
    this.spots = this._makeSpots();
    this.routes = this._makeRoutes();
    this.interactables = this.landmarks.interactables;
  }

  _makeSpots() {
    const spots = {};
    const rng = mulberry32(77);
    for (const d of DISTRICTS) {
      const list = [];
      const n = d.id === 'beachfront' || d.id === 'coastal' ? 14 : 8;
      for (let i = 0; i < n; i++) {
        const ang = rng() * Math.PI * 2;
        const r = rng() * d.r * 0.8;
        const x = d.cx + Math.cos(ang) * r;
        const z = d.cz + Math.sin(ang) * r;
        if (Math.abs(Math.hypot(x, z) - 1350) < 100) continue;
        if (d.id === 'beachfront' || d.id === 'coastal') {
          const c = coastX(z);
          if (x > c - 14) continue;
        }
        list.push({ x, z, type: i % 3 === 0 ? 'work' : i % 3 === 1 ? 'study' : 'social' });
      }
      spots[d.id] = list;
    }
    spots.core = [
      { x: 0, z: 62, type: 'social' },
      { x: 0, z: 0, type: 'social' },
      { x: 60, z: -60, type: 'social' },
      { x: -70, z: 40, type: 'social' },
      { x: 90, z: 90, type: 'social' },
      { x: 0, z: 130, type: 'social' }
    ];
    spots.beach = [];
    for (let i = 0; i < 30; i++) {
      const z = -4600 + rng() * 8800;
      const c = coastX(z);
      const x = c - 55 - rng() * 60;
      spots.beach.push({ x, z, type: 'social' });
    }
    spots.park = [];
    for (let i = 0; i < 14; i++) {
      const ang = rng() * Math.PI * 2;
      const r = rng() * 380;
      spots.park.push({ x: 672 + Math.cos(ang) * r, z: -672 + Math.sin(ang) * r, type: 'social' });
    }
    spots.lake = [];
    for (let i = 0; i < 10; i++) {
      const ang = rng() * Math.PI * 2;
      spots.lake.push({ x: -672 + Math.cos(ang) * 320, z: 672 + Math.sin(ang) * 320, type: 'social' });
    }
    return spots;
  }

  _makeRoutes() {
    const routes = [];
    const ring = (r, n) => {
      const pts = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
      }
      return pts;
    };
    routes.push({ pts: ring(700, 80), name: 'ring700' });
    routes.push({ pts: ring(1200, 96), name: 'ring1200' });
    routes.push({ pts: ring(260, 60), name: 'coreloop' });
    const avenue = [];
    for (let i = 0; i <= 60; i++) {
      avenue.push(new THREE.Vector3(0, 0, 1200 + (i / 60) * 3500));
    }
    routes.push({ pts: avenue, name: 'avenue' });
    const parkLoop = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const a = t * Math.PI * 2;
      parkLoop.push(new THREE.Vector3(672 + Math.cos(a) * 300, 0, -672 + Math.sin(a) * 300));
    }
    routes.push({ pts: parkLoop, name: 'park' });
    return routes;
  }

  placeNameAt(x, z) {
    const d = Math.hypot(x, z);
    const c = coastX(z);
    if (x > c - 10) return 'EUTOPIA COASTAL WATERS';
    if (x > c - 170) return 'BEACHFRONT COAST';
    if (d < 380) return 'CIVILIZATION CORE';
    if (z > 3000) return 'SPACEPORT DISTRICT';
    if (z > 4600) return 'ORBITAL ELEVATOR';
    if (Math.hypot(x - 2300, z - 1800) < 500) return 'CENTRAL OBSERVATORY';
    let best = null;
    let bd = Infinity;
    for (const dist of DISTRICTS) {
      const dd = Math.hypot(x - dist.cx, z - dist.cz);
      if (dd < bd) {
        bd = dd;
        best = dist;
      }
    }
    if (best && bd < best.r * 1.5) return best.name.toUpperCase();
    if (d > 1800) return 'EUTOPIA OUTSKIRTS';
    return 'PLAZA DISTRICT';
  }

  groundAt(x, z) {
    return this.terrain.heightAt(x, z);
  }

  waterLevelAt(x, z) {
    return this.ocean.waterLevelAt(x, z);
  }

  update(dt, sim) {
    this.water.update(dt, sim.sky.sunDir, sim.sky.uniforms.uSunCol.value, sim.sky.fogColor, sim.sky.fogColor, 0.00028, sim.time.nightFactor());
    this.nature.update(dt);
    this.roads.update(sim.time.nightFactor());
    this.landmarks.update(performance.now() / 1000, sim.time.nightFactor());
    this.ocean.update(dt, sim.sky.sunDir, sim.sky.uniforms.uSunCol.value, sim.sky.moonDir, sim.sky.fogColor, sim.sky.fogColor, 0.00028, sim.time.nightFactor());
  }

  interactableList() {
    return this.interactables;
  }
}
