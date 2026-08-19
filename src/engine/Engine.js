import * as THREE from 'three';
import { InputManager } from './InputManager.js';
import { CameraSystem } from './CameraSystem.js';

export class Engine {
  constructor(container, options = {}) {
    this.container = container;
    this.quality = options.quality || (matchMedia('(pointer: coarse)').matches ? 'low' : 'high');
    this.isMobile = this.quality === 'low';

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: this.quality === 'high',
        powerPreference: 'high-performance'
      });
    } catch (e) {
      console.error('[ENGINE] WebGL initialization failed:', e);
      throw new Error('WebGL is not available. Enable hardware acceleration or use a WebGL-capable browser.');
    }
    this.renderer = renderer;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.isMobile ? 1.5 : 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xa2d0f2, 0.00028);

    this.camera = new THREE.PerspectiveCamera(70, container.clientWidth / container.clientHeight, 0.1, 200000);
    this.camera.position.set(0, 1600, 2200);

    this.cameraSystem = new CameraSystem(this);
    this.input = new InputManager(this.renderer.domElement);

    this.elapsed = 0;
    this.onFrame = null;
    this._running = false;
    this._raf = 0;
    this._last = performance.now();
    this.stats = { frames: 0, drawCalls: 0, triangles: 0 };

    this._onResize = () => {
      const w = container.clientWidth, h = container.clientHeight;
      if (w === 0 || h === 0) return;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', this._onResize);
  }

  start() {
    if (this._running) return;
    this._running = true;
    this._last = performance.now();
    this._raf = requestAnimationFrame((t) => this._frame(t));
  }

  stop() {
    this._running = false;
    cancelAnimationFrame(this._raf);
  }

  setQuality(q) {
    this.quality = q;
    this.isMobile = q === 'low';
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.isMobile ? 1.5 : 2));
  }

  _frame(now) {
    if (!this._running) return;
    this._raf = requestAnimationFrame((t) => this._frame(t));
    const dt = Math.min((now - this._last) / 1000, 0.05);
    this._last = now;
    this.elapsed += dt;
    this.stats.frames++;
    if (this.onFrame) this.onFrame(dt, this.elapsed);
    this.renderer.render(this.scene, this.camera);
    this.stats.drawCalls = this.renderer.info.render.calls;
    this.stats.triangles = this.renderer.info.render.triangles;
    this.input.endFrame();
  }

  dispose() {
    this.stop();
    window.removeEventListener('resize', this._onResize);
    this.input.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement && this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}