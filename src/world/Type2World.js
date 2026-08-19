import * as THREE from 'three';
import { World } from '../core/World.js';
import { TimeSystem } from '../core/TimeSystem.js';
import { CollisionWorld } from '../core/Collision.js';
import { WorldFrame } from '../core/worldframe.js';
import { AssetManager } from '../engine/AssetManager.js';
import { buildZones } from './zones.js';
import { Sky } from '../environment/Sky.js';
import { DysonSwarm } from '../environment/DysonSwarm.js';
import { OrbitalSystem } from '../environment/OrbitalSystem.js';
import { Weather } from '../environment/Weather.js';
import { City } from './City.js';
import { EnergySystem } from '../civilization/EnergySystem.js';
import { SpaceElevator } from '../civilization/SpaceElevator.js';
import { Spaceport } from '../civilization/Spaceport.js';
import { Player } from '../characters/Player.js';
import { NPCManager } from '../characters/NPCManager.js';
import { RobotSystem } from '../characters/RobotSystem.js';
import { Transit } from '../vehicles/Transit.js';
import { TrafficSystem } from '../vehicles/TrafficSystem.js';
import { FlyingCar } from '../vehicles/FlyingCar.js';
import { Events } from './Events.js';
import { coastX } from '../core/utils.js';

export const TYPE2_WORLD_META = {
  id: 'type2',
  name: 'Type II Civilization',
  type: 'civilization',
  scale: 'city',
  environment: 'night',
  entryPoint: 'city-center',
  origin: { x: 0, y: 0, z: 0 },
  frame: 'local'
};

const INFO = {
  'info-core': {
    title: 'CIVILIZATION CORE',
    rows: [
      ['Primary Function', 'PLANETARY MANAGEMENT & AI'],
      ['Status', 'ONLINE'],
      ['Computational Layer', 'COLLECTIVE INTELLIGENCE'],
      ['Memory Archives', 'MILLENNIA OF RECORDS'],
      ['Atmospheric Control', 'ACTIVE'],
      ['Wireless Energy Grid', 'DISTRIBUTED']
    ],
    note: 'The heart of Eutopia — a planetary-scale administrative organism. The tower above you manages weather, energy, transport and memory for an entire civilization.',
    barLabel: 'System Stability',
    barVal: 1
  },
  'info-fusion': {
    title: 'FUSION ENERGY COMPLEX',
    rows: [
      ['Primary Function', 'STELLAR-SCALE ENERGY DISTRIBUTION'],
      ['Status', 'ONLINE'],
      ['Output', '██████████ 100%'],
      ['Network', 'PLANETARY ENERGY GRID'],
      ['Reactor Type', 'CONFINED PLASMA FUSION'],
      ['Maintenance', 'AUTONOMOUS']
    ],
    note: 'This facility channels the star\'s energy across the planet through a wireless grid. Energy is abundant — scarcity ended here generations ago.',
    barLabel: 'Grid Load',
    barVal: 0.72
  },
  'info-farms': {
    title: 'VERTICAL AGRICULTURE COMPLEX',
    rows: [
      ['Primary Function', 'CONTROLLED-ENVIRONMENT FOOD PRODUCTION'],
      ['Status', 'HARVESTING'],
      ['Yield', '█ 100% NUTRITIONAL'],
      ['Method', 'AEROPONIC + HYDROPONIC'],
      ['Water Use', 'CLOSED LOOP · ZERO WASTE'],
      ['Pollinators', 'ROBOTIC + BIOLOGICAL']
    ],
    note: 'Every tower grows food in stacked gardens. The city feeds itself inside its own perimeter — and exports abundance to orbit.',
    barLabel: 'Season Cycle',
    barVal: 0.55
  },
  'info-hub': {
    title: 'ORBITAL ACCESS HUB',
    rows: [
      ['Primary Function', 'INTERCITY + ORBITAL TRANSIT'],
      ['Status', 'ACTIVE'],
      ['Gondola Network', '4 LINES · AUTONOMOUS'],
      ['Ground Transit', 'MAGNETIC POD NETWORK'],
      ['Orbital Access', 'VIA SPACEPORT & ELEVATOR'],
      ['Delay', '0s — SCHEDULED BY AI']
    ],
    note: 'Transportation here is a utility, like water. Pods and gondolas are shared, silent and always available.',
    barLabel: 'Network Flow',
    barVal: 0.83
  },
  'info-elevator': {
    title: 'ORBITAL ELEVATOR',
    rows: [
      ['Primary Function', 'PLANET–ORBIT TRANSIT'],
      ['Status', 'ASCENDING'],
      ['Length', '19 KM TO ORBITAL ANCHOR'],
      ['Cars', '6 ACTIVE'],
      ['Cargo', 'ADVANCED MATERIALS · 0 EMISSIONS'],
      ['Propulsion', 'COUNTERWEIGHT + FIELD ASSIST']
    ],
    note: 'Every hour, cars rise to the orbital ring where habitats, shipyards and collectors wait. The elevator is the civilization\'s first step off this world.',
    barLabel: 'Tether Tension',
    barVal: 0.9
  },
  'info-spaceport': {
    title: 'SPACEPORT — KEPLER TERMINAL',
    rows: [
      ['Primary Function', 'ORBITAL + INTERPLANETARY TRANSIT'],
      ['Status', 'LAUNCH WINDOW OPEN'],
      ['Docking', 'AUTOMATED'],
      ['Passenger Vessels', 'ION + FUSION DRIVE'],
      ['Orbital Traffic', 'CONTINUOUS'],
      ['Destination', 'ORBITAL HABITATS · MINING · SWARM']
    ],
    note: 'Ships rise from these pads several times a day. Beyond the anchor ring: habitat rings, shipyards — and the swarm that feeds the star\'s light to the planet.',
    barLabel: 'Launch Queue',
    barVal: 0.4
  },
  'enter-museum': {
    title: 'MEMORY MUSEUM',
    rows: [
      ['Exhibit', 'FROM FIRST FIRE TO SECOND SUN'],
      ['Archive Size', 'QUINTILLIONS OF RECORDS'],
      ['Current Wing', 'THE ENERGY AGE'],
      ['Curators', 'AI + HUMAN ENSEMBLE'],
      ['Entry', 'FREE — POST-SCARCITY SOCIETY']
    ],
    note: 'Inside: the story of a species that outgrew its planet. From gathering embers to harvesting the light of its star.',
    barLabel: 'Exhibit',
    barVal: 0.65
  },
  'enter-uni': {
    title: 'UNIVERSITY OF THE SECOND SUN',
    rows: [
      ['Campus', '50 KM OF LABS AND GARDENS'],
      ['Disciplines', 'STELLAR ENGINEERING · BIO-ARCHITECTURE'],
      ['Students', 'ALL AGES · LIFELONG'],
      ['Research Output', '3 MAJOR BREAKTHROUGHS / DECADE'],
      ['Philosophy', 'KNOWLEDGE IS THE FIRST RESOURCE']
    ],
    note: 'Learning never ends here. Citizens move between work and study their entire lives — civilization optimizes itself through education.',
    barLabel: 'Knowledge Index',
    barVal: 0.97
  },
  'info-beachobs': {
    title: 'BEACH OBSERVATION TOWER',
    rows: [
      ['Location', 'EASTERN PROMENADE · PACIFIC RIM'],
      ['Height', '95 M'],
      ['View', 'CITY SKYLINE WEST · OPEN OCEAN EAST'],
      ['Access', 'FIELD LIFT · FREE'],
      ['Services', 'BISTRO · TIDE CLOCK · NIGHT GLASSES']
    ],
    note: 'The eastern edge of Eutopia. By day the sun strikes the sea; by night the city glows behind you while swell lamps blink along the offshore cargo lane.',
    barLabel: 'Tide',
    barVal: 0.6
  }
};

export function createType2World(engine, options = {}) {
  const world = new Type2World(engine, options);
  world.load();
  world.initialize();
  return world;
}

export async function loadType2World(engine, options = {}) {
  const world = new Type2World(engine, options);
  await world.load();
  world.initialize();
  return world;
}

export class Type2World extends World {
  constructor(engine, options = {}) {
    super(TYPE2_WORLD_META);
    this.engine = engine;
    this.options = options;
    this.frame = new WorldFrame(
      new THREE.Vector3(TYPE2_WORLD_META.origin.x, TYPE2_WORLD_META.origin.y, TYPE2_WORLD_META.origin.z),
      1
    );
    this.assets = new AssetManager(engine.scene);
    this.intro = false;

    this.time = new TimeSystem(12, 21.5);
    this.collision = new CollisionWorld(90);
    this.settings = { sensitivity: 1, cameraDistance: 6, invertY: false };
    this.mode = 'play';
    this.observeZoom = 3;
    this.elapsed = 0;
    this.placeName = 'CIVILIZATION CORE';

    this.sim = {
      renderer: engine.renderer,
      scene: engine.scene,
      camera: engine.camera,
      input: engine.input,
      time: this.time,
      collision: this.collision,
      settings: this.settings,
      audio: options.audio || null,
      isMobile: options.isMobile !== undefined ? options.isMobile : matchMedia('(pointer: coarse)').matches,
      weather: null,
      sky: null,
      player: null,
      vehicle: null,
      npcs: null,
      ui: {},
      placeName: this.placeName,
      nightFactor: () => this.time.nightFactor(),
      getGround: null,
      waterLevelAt: null
    };
    this.sim.ui.app = this;
    this.sim.world = this;

    this.reg = [];
    this.interactables = [];
    this.activeInteractables = this.interactables;
    this.hintItem = null;
    this.liftData = null;
    this._obsYaw = 0;
    this._obsPitch = 0.1;

    this.raycaster = new THREE.Raycaster();
    this._v2 = new THREE.Vector2(0, 0);
  }

  _progress(p, label) {
    if (this.options.progress) this.options.progress(p, label);
  }

  get zones() {
    return this._zones || { zones: [], zoneAt: () => ({ id: 'outskirts', name: 'Outskirts', type: 'wild', x: 0, z: 0, r: 0 }) };
  }

  zoneAt(x, z) {
    return this.zones.zoneAt(x, z);
  }

  toUniverse(p, out) {
    return this.frame.toUniverse(p, out);
  }

  toLocal(p, out) {
    return this.frame.toLocal(p, out);
  }

  load() {
    return new Promise((resolve) => {
      if (this.loaded) {
        resolve(this);
        return;
      }
      const scene = this.engine.scene;

      this.sky = new Sky(scene, this.engine.camera);
      this.sim.sky = this.sky;

      const hemi = new THREE.HemisphereLight(0x8fb0d0, 0x3a4438, 0.75);
      scene.add(hemi);
      this.hemi = hemi;

      const sun = new THREE.DirectionalLight(0xfff7e8, 2.2);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.near = 200;
      sun.shadow.camera.far = 4000;
      const sc = sun.shadow.camera;
      sc.left = -150;
      sc.right = 150;
      sc.top = 150;
      sc.bottom = -150;
      sun.shadow.bias = -0.0004;
      scene.add(sun);
      scene.add(sun.target);
      this.sun = sun;

      this._progress(0.18, 'RENDERER READY — BUILDING WORLD');

      this.city = new City(scene, this.collision, this.reg, {});
      this.city.build();
      this.landmarks = this.city.landmarks;

      this._progress(0.34, 'CITY DISTRICTS ONLINE');

      this.energy = new EnergySystem(scene, this.collision, this.reg);
      this.energy.build();

      this.elevator = new SpaceElevator(scene, this.collision, this.reg);
      this.elevator.build();

      this.spaceport = new Spaceport(scene, this.collision, this.reg, {
        onLaunch: () => {
          if (this.sim.audio) this.sim.audio.launch();
          if (this.npcs) this.npcs.noteEvent('launch', { x: 0, z: 3400 });
        }
      });
      this.spaceport.build();
      this.reg.push({ mesh: this.spaceport.tower, label: 'SPACEPORT — [E] INSPECT', action: 'info-spaceport' });

      this.transit = new Transit(scene);
      this.transit.build(this.city.routes);

      this._progress(0.48, 'TRANSIT GRID ACTIVE');

      this.weather = new Weather(scene);
      this.weather.build();
      this.sim.weather = this.weather;

      this.swarm = new DysonSwarm(scene, {});
      this.orbital = new OrbitalSystem(scene);

      this._progress(0.62, 'PLAYER AVATAR ONLINE');

      this.player = new Player(scene, this.sim);
      this.player.spawn(0, 130);
      this.sim.player = this.player;

      this.sim.getGround = (x, z) => {
        const w = this.collision.walkableHeightAt(x, z);
        const t = this.city.groundAt(x, z);
        return w === -Infinity ? t : Math.max(w, t);
      };
      this.sim.waterLevelAt = (x, z) => this.city.waterLevelAt(x, z);

      this.npcs = new NPCManager(this.engine.scene, this.sim, this.city);
      this.npcs.spawn(this.sim.isMobile ? 140 : 420, this.city.spots);
      this.sim.npcs = this.npcs;

      this._progress(0.78, 'POPULATING CITIZENS');

      this.traffic = new TrafficSystem(scene, this.sim);
      this.traffic.build();

      this.cars = [
        new FlyingCar(scene, this.sim, 0, 80, 'CORE AIR TAXI'),
        new FlyingCar(scene, this.sim, coastX(-1200) - 15, -1200, 'BEACH AIR TAXI')
      ];

      this.robots = new RobotSystem(scene, this.sim, this.collision);
      this.robots.build();

      this.events = new Events(scene, this.sim);

      this._progress(0.9, 'AUTOMATION SYSTEMS DEPLOYED');

      this.vehicles = this.cars;
      this._zones = buildZones(this.city.districtList);

      this.loaded = true;
      resolve(this);
    });
  }

  initialize() {
    if (!this.loaded) {
      console.warn('[TYPE2] initialize() before load() — call load() first.');
      return;
    }
    if (this.initialized) return;
    this.interactables = [...this.city.interactableList(), ...this.reg];
    this.activeInteractables = this.interactables;
    this._progress(0.97, 'INTERFACE READY');
    this.initialized = true;
  }

  bindUI(ui) {
    this.sim.ui.hud = ui.hud || this.sim.ui.hud;
    this.sim.ui.panel = ui.panel || this.sim.ui.panel;
    this.sim.ui.map = ui.map || this.sim.ui.map;
    this.sim.ui.menu = ui.menu || this.sim.ui.menu;
    this.sim.ui.intro = ui.intro || this.sim.ui.intro;
  }

  activate() {
    this.active = true;
    this.intro = false;
    this.mode = 'play';
    this.paused = false;
  }

  deactivate() {
    this.active = false;
  }

  pause() {
    this.paused = true;
  }

  resume() {
    this.paused = false;
  }

  unload() {
    this.active = false;
    this.loaded = false;
    this.mode = 'play';
  }

  dispose() {
    this.unload();
    this.assets.disposeAll();
    this.collision.clear();
    for (const car of this.cars || []) {
      if (car && car.dispose) car.dispose();
    }
    this.interactables = [];
    this.activeInteractables = [];
    this.hintItem = null;
    this.cars = [];
    this.vehicles = [];
    this.reg = [];
    this.initialized = false;
  }

  refreshPlayer() {
    this.player.update(0, this.engine.input, this.engine.camera, this.sim);
  }

  get cinematic() {
    return this.mode === 'observe' || this.mode === 'deck' || this.mode === 'lift';
  }

  update(dt) {
    if (!this.loaded) return;
    this.elapsed += dt;

    const sim = this.sim;
    const scene = this.engine.scene;
    const camera = this.engine.camera;
    const input = this.engine.input;

    sim.time.advance(this.paused ? 0 : dt);
    const night = sim.time.nightFactor();
    const camPos = camera.position;

    this.sky.update(this.paused ? 0 : dt, sim.time.hours, camPos, night);
    this.weather.update(dt, camPos, night);

    const amb = this.sky.ambient;
    this.hemi.color.copy(amb.sky);
    this.hemi.groundColor.copy(amb.ground);
    this.hemi.intensity = amb.intensity;

    this.sun.position.copy(camPos).addScaledVector(this.sky.sunDir, 1600);
    this.sun.target.position.copy(camPos);
    const sunI = (1 - night) * 2.4 + 0.05;
    this.sun.intensity = sunI;
    this.sun.color.copy(this.sky.uniforms.uSunCol.value);
    this.sun.castShadow = !night;

    const fogDensity = this.weather.rain ? 0.00045 : 0.00028;
    scene.fog.color.copy(this.sky.fogColor);
    scene.fog.density = fogDensity;

    this.city.update(dt, sim);
    this.city.buildings.updateNight(night);
    this.energy.night = night;
    this.energy.update(dt, this.elapsed);
    this.elevator.setNight(night);
    this.elevator.update(dt);
    this.spaceport.update(dt);
    this.swarm.update(dt, this.sky.sunDir, camPos, night);
    this.orbital.update(dt, camPos);
    this.transit.update(dt, night);
    this.npcs.update(dt);
    this.traffic.update(dt, night);
    this.robots.update(dt);
    this.events.update(dt, camPos);

    sim.placeName = this.city.placeNameAt(sim.player.pos.x, sim.player.pos.z);

    const camSys = this.engine.cameraSystem;
    switch (this.mode) {
      case 'play':
        if (!this.paused && !this.intro && !(this.sim.ui.menu && this.sim.ui.menu.open_)) {
          if (sim.vehicle) {
            camSys.setMode('vehicle');
            this._updateVehicle(dt);
          } else {
            camSys.setMode(sim.player.state === 'flight' ? 'aircraft' : 'third');
            this.player.update(dt, input, camera, sim);
          }
        }
        break;
      case 'observe':
        camSys.setMode('cinematic');
        this._updateObserve(dt);
        break;
      case 'deck':
        camSys.setMode('cinematic');
        this._updateDeck(dt);
        break;
      case 'lift':
        camSys.setMode('cinematic');
        this._updateLift(dt);
        break;
      case 'interior':
        camSys.setMode('third');
        this.player.update(dt, input, camera, sim);
        break;
    }

    this._updateInteractions();
    this._handleWorldHotkeys();
  }

  _handleWorldHotkeys() {
    const input = this.engine.input;
    if (input.wasPressed('KeyG') && this.mode === 'play' && !this.paused && !this.intro) this._toggleVehicle();
  }

  _updateVehicle(dt) {
    this.sim.vehicle.update(dt, this.engine.input, this.engine.camera);
  }

  _toggleVehicle() {
    const sim = this.sim;
    if (sim.vehicle) {
      const car = sim.vehicle;
      car.exit();
      sim.vehicle = null;
      this.player.char.group.visible = true;
      const back = new THREE.Vector3(
        -Math.sin(car.yaw) * 4,
        0,
        -Math.cos(car.yaw) * 4
      );
      this.player.pos.x = car.pos.x + back.x;
      this.player.pos.z = car.pos.z + back.z;
      this.player.pos.y = Math.max(this.sim.getGround(this.player.pos.x, this.player.pos.z), 0) + 0.4;
      this.player.vel.set(0, 0, 0);
      this.player.yaw = car.yaw + Math.PI;
      this.player.char.group.position.copy(this.player.pos);
      if (sim.audio) sim.audio.interact();
      return;
    }
    let nearest = null;
    let bestD = 8;
    for (const car of this.cars) {
      if (car.occupied) continue;
      const d = car.distanceToPlayer(this.player);
      if (d < bestD) {
        bestD = d;
        nearest = car;
      }
    }
    if (!nearest) return;
    nearest.enter();
    sim.vehicle = nearest;
    this.player.char.group.visible = false;
    this.player.pos.copy(nearest.pos);
    this.player.pos.y = nearest.pos.y - 2;
    if (this.sim.ui.hud) this.sim.ui.hud.showHint(null);
    if (sim.audio) sim.audio.interact();
  }

  exitCinematic() {
    if (this.mode === 'observe') {
      this.landmarks.setDomeOpen(0);
    }
    this.mode = 'play';
    this.paused = false;
    this.refreshPlayer();
  }

  onInteract(action) {
    const panel = this.sim.ui.panel;
    if (panel && panel.el && !panel.el.classList.contains('hidden')) return;
    if (this.sim.audio) this.sim.audio.interact();
    if (action === 'observe') {
      this.mode = 'observe';
      this.observeZoom = 3;
      this.landmarks.setDomeOpen(1);
      if (this.sim.audio) this.sim.audio.chime();
      return;
    }
    if (action === 'deck') {
      this.mode = 'deck';
      if (this.sim.audio) this.sim.audio.chime();
      return;
    }
    if (action === 'lift-up') {
      this._lift(true);
      return;
    }
    if (action === 'lift-down') {
      this._lift(false);
      return;
    }
    if (action.startsWith('enter-')) {
      this._enterInterior(action);
      return;
    }
    if (action === 'exit-interior') {
      this._exitInterior();
      return;
    }
    const info = INFO[action];
    if (info && panel) {
      panel.show(info.title, info.rows, info.note, info.barLabel, info.barVal);
    }
  }

  _enterInterior(action) {
    this.mode = 'interior';
    this.landmarks.room.visible = true;
    this.player.spawn(400, -3212);
    this.player.char.group.rotation.y = 0;
    this.player.yaw = Math.PI;
    const info = INFO[action];
    const panel = this.sim.ui.panel;
    if (info && panel) {
      panel.show(info.title, info.rows, info.note, info.barLabel, info.barVal);
    }
    this.activeInteractables = [{
      mesh: this.landmarks.exitPad,
      label: 'EXIT — [E]',
      action: 'exit-interior'
    }];
  }

  _exitInterior() {
    this.mode = 'play';
    this.landmarks.room.visible = false;
    if (this.sim.ui.panel) this.sim.ui.panel.hide();
    this.player.spawn(0, 130);
    this.activeInteractables = this.interactables;
  }

  _lift(up) {
    this.mode = 'lift';
    this.liftData = {
      up,
      t: 0,
      from: this.player.pos.clone(),
      to: up ? new THREE.Vector3(0, 43.2, -268) : new THREE.Vector3(0, 0, 130)
    };
    if (this.sim.audio) this.sim.audio.chime();
  }

  _updateLift(dt) {
    const L = this.liftData;
    L.t += dt / 3.2;
    const t = Math.min(L.t, 1);
    const e = t * t * (3 - 2 * t);
    this.player.pos.lerpVectors(L.from, L.to, e);
    this.player.pos.y = L.to.y * e + (L.from.y * (1 - e));
    this.player.char.group.position.copy(this.player.pos);
    const camPos = this.player.pos.clone();
    camPos.x += 4;
    camPos.y += 3;
    camPos.z += 5;
    this.engine.camera.position.copy(camPos);
    this.engine.camera.lookAt(this.player.pos.x, this.player.pos.y + 1.5, this.player.pos.z);
    if (L.t >= 1) {
      this.player.pos.copy(L.to);
      this.mode = 'play';
    }
  }

  _updateObserve(dt) {
    const input = this.engine.input;
    const camera = this.engine.camera;
    const dome = new THREE.Vector3(2300, 26 + 36, 1800);
    if (input.wheel !== 0) {
      this.observeZoom = THREE.MathUtils.clamp(this.observeZoom + Math.sign(input.wheel) * 0.25, 1.5, 9);
      input.wheel = 0;
    }
    const look = input.lookDelta();
    this._obsYaw = (this._obsYaw || 0) - look.x * 0.0018;
    this._obsPitch = THREE.MathUtils.clamp((this._obsPitch || 0.1) + look.y * 0.0018, -0.7, 1.1);
    const dir = new THREE.Vector3(
      Math.cos(this._obsYaw) * Math.cos(this._obsPitch),
      Math.sin(this._obsPitch),
      Math.sin(this._obsYaw) * Math.cos(this._obsPitch)
    );
    const camPos = dome.clone().addScaledVector(dir, 6 + this.observeZoom * 250);
    camera.position.copy(camPos);
    camera.lookAt(dome.x + dir.x * 5000, dome.y + dir.y * 5000, dome.z + dir.z * 5000);
    if (input.wasPressed('KeyE')) this.exitCinematic();
  }

  _updateDeck(dt) {
    const t = this.elapsed;
    const base = new THREE.Vector3(0, 372, 0);
    const off = new THREE.Vector3(
      Math.sin(t * 0.04) * 8,
      2 + Math.sin(t * 0.1) * 1.5,
      -6
    );
    this.engine.camera.position.copy(base).add(off);
    this.engine.camera.lookAt(0, 300, -9000);
    if (this.engine.input.wasPressed('KeyE')) this.exitCinematic();
  }

  _updateInteractions() {
    const input = this.engine.input;
    const camera = this.engine.camera;
    const hud = this.sim.ui.hud;
    if (this.paused || this.mode !== 'play' || this.sim.vehicle || this.intro) {
      if (hud) hud.showHint(null);
      return;
    }
    this.raycaster.setFromCamera(this._v2, camera);
    const meshes = this.activeInteractables.map((i) => i.mesh);
    const hits = this.raycaster.intersectObjects(meshes, true);
    let best = null;
    for (const h of hits) {
      if (h.distance > 9) continue;
      const item = this.activeInteractables.find((i) => i.mesh === h.object || h.object.parent && i.mesh === h.object.parent);
      if (item) {
        best = item;
        break;
      }
    }
    if (best) {
      this.hintItem = best;
      if (hud) hud.showHint('[F] ' + best.label.split(' — ').pop());
    } else {
      this.hintItem = null;
      if (hud) hud.showHint(null);
    }
    if (input.wasPressed('KeyF') && this.hintItem) {
      this.onInteract(this.hintItem.action);
    }
  }
}