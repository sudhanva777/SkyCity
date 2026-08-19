const PRESS_CODES = new Set([
  'Space', 'KeyE', 'KeyM', 'Escape', 'KeyR', 'KeyT', 'KeyA', 'KeyH', 'KeyF', 'KeyV',
  'KeyX', 'KeyQ', 'KeyG', 'KeyB', 'KeyC', 'ControlLeft', 'ControlRight'
]);

export class InputManager {
  constructor(dom) {
    this.dom = dom;
    this.keys = new Set();
    this.pressed = new Set();
    this.released = new Set();
    this.dragX = 0;
    this.dragY = 0;
    this.wheel = 0;
    this.isMobile = matchMedia('(pointer: coarse)').matches;
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;
    this.joy = { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 };
    this.look = { x: 0, y: 0 };
    this.invertY = false;

    this._onKeyDown = (e) => {
      if (PRESS_CODES.has(e.code)) e.preventDefault();
      if (!this.keys.has(e.code)) this.pressed.add(e.code);
      this.keys.add(e.code);
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
      this.released.add(e.code);
    };
    this._onPointerDown = (e) => {
      const el = e.target;
      if (el && el.closest && (el.closest('button') || el.closest('#panel') || el.closest('#menu'))) return;
      if (e.pointerType === 'touch' && e.clientX < window.innerWidth * 0.42) {
        this.joy.active = true;
        this.joy.id = e.pointerId;
        this.joy.ox = e.clientX;
        this.joy.oy = e.clientY;
        this.joy.x = 0;
        this.joy.y = 0;
        return;
      }
      this.dragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    };
    this._onPointerMove = (e) => {
      if (this.joy.active && e.pointerId === this.joy.id) {
        let dx = e.clientX - this.joy.ox;
        let dy = e.clientY - this.joy.oy;
        const len = Math.hypot(dx, dy);
        const max = 46;
        if (len > max) {
          dx = dx / len * max;
          dy = dy / len * max;
        }
        this.joy.x = dx / max;
        this.joy.y = dy / max;
        return;
      }
      if (!this.dragging) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.dragX += dx;
      this.dragY += dy;
    };
    this._onPointerUp = (e) => {
      if (this.joy.active && e.pointerId === this.joy.id) {
        this.joy.active = false;
        this.joy.x = 0;
        this.joy.y = 0;
        return;
      }
      this.dragging = false;
    };
    this._onWheel = (e) => {
      e.preventDefault();
      this.wheel += e.deltaY;
    };
    this._onBlur = () => {
      this.keys.clear();
      this.dragging = false;
      this.joy.active = false;
    };
    this._onContext = (e) => e.preventDefault();

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    dom.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
    dom.addEventListener('wheel', this._onWheel, { passive: false });
    window.addEventListener('blur', this._onBlur);
    dom.addEventListener('contextmenu', this._onContext);
  }

  isDown(code) {
    return this.keys.has(code);
  }

  wasPressed(code) {
    return this.pressed.has(code);
  }

  wasReleased(code) {
    return this.released.has(code);
  }

  lookDelta() {
    const d = { x: this.dragX, y: this.dragY };
    this.dragX = 0;
    this.dragY = 0;
    return d;
  }

  moveVec() {
    let x = 0, z = 0;
    if (this.isDown('KeyW') || this.isDown('ArrowUp')) z -= 1;
    if (this.isDown('KeyS') || this.isDown('ArrowDown')) z += 1;
    if (this.isDown('KeyA') || this.isDown('ArrowLeft')) x -= 1;
    if (this.isDown('KeyD') || this.isDown('ArrowRight')) x += 1;
    x += this.joy.x;
    z += this.joy.y;
    const len = Math.hypot(x, z);
    if (len > 1) {
      x /= len;
      z /= len;
    }
    return { x, z };
  }

  sprint() {
    return this.isDown('ShiftLeft') || this.isDown('ShiftRight') || this.keys.has('KeySprint');
  }

  endFrame() {
    this.dragX = 0;
    this.dragY = 0;
    this.pressed.clear();
    this.released.clear();
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.dom.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    this.dom.removeEventListener('wheel', this._onWheel);
    window.removeEventListener('blur', this._onBlur);
    this.dom.removeEventListener('contextmenu', this._onContext);
  }
}