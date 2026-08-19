export class World {
  constructor(metadata = {}) {
    this.metadata = Object.assign({}, metadata);
    this.loaded = false;
    this.initialized = false;
    this.active = false;
    this.paused = false;
  }

  load() {
    this.loaded = true;
    return Promise.resolve(this);
  }

  initialize() {
    this.initialized = true;
  }

  activate() {
    this.active = true;
  }

  deactivate() {
    this.active = false;
  }

  update(dt) {
    void dt;
  }

  pause() {
    this.paused = true;
  }

  resume() {
    this.paused = false;
  }

  unload() {
    this.loaded = false;
  }

  dispose() {
    this.unload();
    this.deactivate();
    this.initialized = false;
  }
}