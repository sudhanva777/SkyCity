import { Engine } from './engine/Engine.js';
import { WorldManager } from './core/WorldManager.js';
import { createType2World } from './world/Type2World.js';
import { HUD } from './ui/HUD.js';
import { InfoPanel } from './ui/InfoPanel.js';
import { MapView } from './ui/MapView.js';
import { Intro } from './ui/Intro.js';
import { Menu } from './ui/Menu.js';
import { AudioManager } from './audio/AudioManager.js';
import { coastX } from './core/utils.js';

export class App {
  constructor(container, onReady, onProgress) {
    this.container = container;
    this.mode = 'intro';
    this.paused = false;
    this.elapsed = 0;
    this.ready = onReady;
    this._progress = onProgress || (() => {});

    this.engine = new Engine(container, { quality: this._mobile() ? 'low' : 'high' });
    this.input = this.engine.input;

    this.audio = new AudioManager();
    this._bindAudioInit();

    this.world = createType2World(this.engine, {
      audio: this.audio,
      isMobile: this._mobile(),
      progress: this._progress
    });
    this.worldManager = new WorldManager();
    this.worldManager.register(this.world);
    this.worldManager.activate(this.world);
    this.sim = this.world.sim;
    this.sim.ui.app = this;
    this.world.intro = true;

    this.hud = new HUD(this.sim);
    this.hud.bindMobile(this.input);
    this.panel = new InfoPanel();
    this.map = new MapView(this.sim);
    this.intro = new Intro(this.sim);
    this.menu = new Menu(this.sim);
    this.world.bindUI({
      hud: this.hud,
      panel: this.panel,
      map: this.map,
      menu: this.menu,
      intro: this.intro
    });

    this.intro.start(() => {
      this.mode = 'play';
      this.world.intro = false;
      this.world.refreshPlayer();
      this.engine.cameraSystem.setMode('third');
    });

    this._bindKeys();

    this.engine.onFrame = (dt, elapsed) => this._frame(dt, elapsed);
    this.engine.start();

    this._progress(1);
    if (this.ready) this.ready();
  }

  _mobile() {
    return matchMedia('(pointer: coarse)').matches;
  }

  _bindAudioInit() {
    this._audioInit = () => {
      this.audio.init();
      window.removeEventListener('pointerdown', this._audioInit);
      window.removeEventListener('keydown', this._audioInit);
    };
    window.addEventListener('pointerdown', this._audioInit);
    window.addEventListener('keydown', this._audioInit);
  }

  _bindKeys() {
    this._onKey = (e) => {
      if (e.code !== 'Escape') return;
      if (this.world.cinematic) {
        this.world.exitCinematic();
        this.engine.cameraSystem.setMode('third');
      } else if (this.panel.el && !this.panel.el.classList.contains('hidden')) {
        this.panel.hide();
      } else {
        this.menu.toggle();
        this.world.paused = this.menu.open_;
      }
    };
    window.addEventListener('keydown', this._onKey);
  }

  _handleHotkeys() {
    const input = this.input;
    if (input.wasPressed('KeyM')) this.map.toggle();
    if (input.wasPressed('KeyR')) {
      this.sim.weather.toggleRain();
      document.getElementById('btn-rain').textContent = this.sim.weather.rain ? 'RAIN ON' : 'RAIN OFF';
    }
    if (input.wasPressed('KeyT')) {
      this.sim.time.speed = this.sim.time.speed === 1 ? 8 : this.sim.time.speed === 8 ? 32 : 1;
      document.getElementById('btn-time').textContent = 'TIME ×' + this.sim.time.speed;
    }
    if (input.wasPressed('KeyA')) {
      this.audio.toggle();
      document.getElementById('btn-audio').textContent = this.audio.enabled ? 'AUDIO ON' : 'AUDIO OFF';
    }
    if (input.wasPressed('KeyH')) this.menu.open();
  }

  _frame(dt, elapsed) {
    this.elapsed += dt;

    const sim = this.sim;
    const world = this.world;
    const night = sim.time.nightFactor();

    world.update(dt);

    if (this.mode === 'intro') {
      this.intro.update(dt);
    }

    this._handleHotkeys();
    if (this.map.visible) this.map.draw();
    this.hud.update(dt);

    const playerPos = sim.player.pos;
    const lakeD = Math.hypot(playerPos.x + 672, playerPos.z - 672) - 235;
    const canalD = Math.abs(Math.hypot(playerPos.x, playerPos.z) - 1350) - 85;
    const coastDist = Math.abs(playerPos.x - coastX(playerPos.z));
    const wind = sim.vehicle
      ? Math.min(sim.vehicle.speedKmh / 180, 1)
      : sim.player.state === 'flight'
        ? Math.min(Math.hypot(sim.player.vel.x, sim.player.vel.z) / 30, 1)
        : 0;
    const surf = Math.max(0, 1 - coastDist / 220);
    this.audio.update(dt, playerPos, Math.min(lakeD, canalD), wind, surf);
    this.audio.night = night;
  }

  dispose() {
    window.removeEventListener('keydown', this._onKey);
    window.removeEventListener('pointerdown', this._audioInit);
    window.removeEventListener('keydown', this._audioInit);
    this.engine.stop();
    this.worldManager.disposeAll();
    this.audio.dispose();
    this.engine.dispose();
  }
}