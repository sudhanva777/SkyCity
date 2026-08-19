import * as THREE from 'three';

export class Intro {
  constructor(sim) {
    this.sim = sim;
    this.el = document.getElementById('intro');
    this.done = false;
    this.el.addEventListener('pointerdown', () => this.skip());
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' || e.code === 'Enter') this.skip();
    });
  }

  skip() {
    if (!this.done) {
      this.done = true;
      this.el.classList.add('hidden');
    }
  }

  start(onDone) {
    this.onDone = onDone;
    this.t = 0;
    this.el.classList.remove('hidden');
  }

  update(dt) {
    if (this.done) return;
    this.t += dt;
    const sim = this.sim;
    const cam = sim.camera;
    const dur = 11;
    const tt = Math.min(this.t / dur, 1);
    const ease = 1 - Math.pow(1 - tt, 3);

    const start = new THREE.Vector3(0, 1600, 2200);
    const mid = new THREE.Vector3(0, 600, 300);
    const end = new THREE.Vector3(0, 3.4, 124);

    const p1 = start.clone().lerp(mid, ease);
    const p2 = p1.clone().lerp(end, ease);
    cam.position.copy(p2);

    const lookStart = new THREE.Vector3(0, 200, 0);
    const lookEnd = new THREE.Vector3(0, 30, 0);
    const target = lookStart.clone().lerp(lookEnd, ease);
    cam.lookAt(target);

    if (this.t > dur * 0.72 && !this.done) {
      this.skip();
      if (this.onDone) this.onDone();
    }
  }
}
