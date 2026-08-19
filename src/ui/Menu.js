export class Menu {
  constructor(sim) {
    this.sim = sim;
    this.el = document.getElementById('menu');
    this.open_ = false;
    this.sens = document.getElementById('sens');
    this.camdist = document.getElementById('camdist');
    this.invertY = document.getElementById('invertY');

    this.sens.addEventListener('input', () => {
      this.sim.settings.sensitivity = parseFloat(this.sens.value);
    });
    this.camdist.addEventListener('input', () => {
      this.sim.settings.cameraDistance = parseFloat(this.camdist.value);
    });
    this.invertY.addEventListener('change', () => {
      this.sim.settings.invertY = this.invertY.checked;
    });

    const ctrl = document.getElementById('menu-controls');
    const rows = [
      ['W A S D', 'Move'],
      ['MOUSE / DRAG', 'Camera'],
      ['SHIFT', 'Run / vehicle boost'],
      ['SPACE', 'Jump / fly boost'],
      ['X', 'Toggle flight'],
      ['Q / E', 'Fly up / down'],
      ['F', 'Interact'],
      ['G', 'Enter / exit vehicle'],
      ['M', 'City map'],
      ['R', 'Rain'],
      ['T', 'Time speed'],
      ['A', 'Audio'],
      ['ESC', 'Menu']
    ];
    ctrl.innerHTML = rows.map(([k, v]) => '<div><b>' + k + '</b>' + v + '</div>').join('');
    document.getElementById('menu-resume').addEventListener('click', () => this.close());
  }

  open() {
    this.open_ = true;
    this.el.classList.remove('hidden');
    if (this.sim.world) this.sim.world.pause();
  }

  close() {
    this.open_ = false;
    this.el.classList.add('hidden');
    if (this.sim.world) this.sim.world.resume();
  }

  toggle() {
    this.open_ ? this.close() : this.open();
  }
}
