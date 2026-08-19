import * as THREE from 'three';

export const CAMERA_MODES = ['intro', 'third', 'first', 'vehicle', 'aircraft', 'spaceship', 'cinematic'];

export class CameraSystem {
  constructor(engine) {
    this.engine = engine;
    this.camera = engine.camera;
    this.mode = 'intro';
  }

  setMode(mode) {
    if (CAMERA_MODES.indexOf(mode) === -1) {
      console.error('[CAMERA] unknown mode: ' + mode);
      return;
    }
    this.mode = mode;
  }

  isCinematic() {
    return this.mode === 'intro' || this.mode === 'cinematic';
  }

  snapshot() {
    return {
      mode: this.mode,
      position: this.camera.position.clone(),
      quaternion: this.camera.quaternion.clone(),
      fov: this.camera.fov
    };
  }

  restore(snap) {
    this.camera.position.copy(snap.position);
    this.camera.quaternion.copy(snap.quaternion);
    this.camera.fov = snap.fov;
    this.camera.updateProjectionMatrix();
    this.mode = snap.mode;
  }

  reset() {
    this.camera.position.set(0, 1600, 2200);
    this.camera.quaternion.identity();
    this.camera.fov = 70;
    this.camera.updateProjectionMatrix();
    this.mode = 'intro';
  }
}