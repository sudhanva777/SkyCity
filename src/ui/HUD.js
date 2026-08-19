import { fmtTime } from '../core/utils.js';

export class HUD {
  constructor(sim) {
    this.sim = sim;
    this.clock = document.getElementById('clock');
    this.place = document.getElementById('place');
    this.fps = document.getElementById('fps');
    this.hint = document.getElementById('hint');
    this.tools = document.getElementById('tools');
    this.btnRain = document.getElementById('btn-rain');
    this.btnTime = document.getElementById('btn-time');
    this.btnAudio = document.getElementById('btn-audio');
    this.btnHelp = document.getElementById('btn-help');

    this.btnRain.addEventListener('click', () => {
      sim.weather.toggleRain();
      this.btnRain.textContent = sim.weather.rain ? 'RAIN ON' : 'RAIN OFF';
    });
    this.btnTime.addEventListener('click', () => {
      sim.time.speed = sim.time.speed === 1 ? 8 : sim.time.speed === 8 ? 32 : 1;
      this.btnTime.textContent = 'TIME ×' + sim.time.speed;
    });
    this.btnAudio.addEventListener('click', () => {
      sim.audio.toggle();
      this.btnAudio.textContent = sim.audio.enabled ? 'AUDIO ON' : 'AUDIO OFF';
    });
    this.btnHelp.addEventListener('click', () => sim.ui.menu.open());
  }

  bindMobile(input) {
    const bind = (id, code, press) => {
      const el = document.getElementById(id);
      if (!el) return;
      const down = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (press) {
          input.pressed.add(code);
          input.keys.add(code);
        }
      };
      const up = () => {
        input.keys.delete(code);
      };
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointerleave', up);
    };
    bind('btn-jump', 'Space', true);
    bind('btn-interact', 'KeyE', true);
    bind('btn-map', 'KeyM', true);
    document.getElementById('btn-sprint').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      input.keys.add('KeySprint');
    });
    document.getElementById('btn-sprint').addEventListener('pointerup', () => {
      input.keys.delete('KeySprint');
    });
    document.getElementById('btn-sprint').addEventListener('pointerleave', () => {
      input.keys.delete('KeySprint');
    });
  }

  update(dt) {
    const t = this.sim.time;
    this.clock.innerHTML = '<b>DAY ' + t.day + ' · ' + fmtTime(t.hours) + '</b><span>LOCAL SOLAR TIME</span>';
    this.place.textContent = this.sim.placeName;
    this.fps.textContent = Math.round(1 / Math.max(dt, 1e-4)) + ' FPS';
  }

  showHint(text) {
    if (text) {
      this.hint.textContent = text;
      this.hint.classList.add('on');
    } else {
      this.hint.classList.remove('on');
    }
  }
}
