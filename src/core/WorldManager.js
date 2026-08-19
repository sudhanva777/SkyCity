export class WorldManager {
  constructor() {
    this.worlds = new Map();
    this.activeWorld = null;
  }

  register(world) {
    if (!world || !world.metadata || !world.metadata.id) {
      throw new Error('[WORLDMANAGER] world must expose metadata.id');
    }
    this.worlds.set(world.metadata.id, world);
    return world;
  }

  unregister(id) {
    const w = this.worlds.get(id);
    if (w) {
      w.dispose();
      this.worlds.delete(id);
    }
    return w;
  }

  get(id) {
    return this.worlds.get(id);
  }

  get active() {
    return this.activeWorld;
  }

  async activate(idOrWorld) {
    const w = typeof idOrWorld === 'string' ? this.worlds.get(idOrWorld) : idOrWorld;
    if (!w) throw new Error('[WORLDMANAGER] world not registered: ' + (typeof idOrWorld === 'string' ? idOrWorld : w && w.metadata && w.metadata.id));
    if (this.activeWorld && this.activeWorld !== w) this.activeWorld.deactivate();
    if (!w.loaded) await w.load();
    if (!w.initialized) w.initialize();
    w.activate();
    this.activeWorld = w;
    return w;
  }

  deactivate(idOrWorld) {
    const w = typeof idOrWorld === 'string' ? this.worlds.get(idOrWorld) : idOrWorld;
    if (!w) return;
    w.deactivate();
    if (this.activeWorld === w) this.activeWorld = null;
  }

  dispose(idOrWorld) {
    const w = typeof idOrWorld === 'string' ? this.worlds.get(idOrWorld) : idOrWorld;
    if (!w) return;
    if (this.activeWorld === w) this.activeWorld = null;
    w.dispose();
    this.worlds.delete(w.metadata.id);
  }

  disposeAll() {
    for (const w of this.worlds.values()) w.dispose();
    this.worlds.clear();
    this.activeWorld = null;
  }
}