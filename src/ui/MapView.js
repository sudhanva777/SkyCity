import { DISTRICTS } from '../world/City.js';

export class MapView {
  constructor(sim) {
    this.sim = sim;
    this.el = document.getElementById('minimap-wrap');
    this.canvas = document.getElementById('minimap');
    this.ctx = this.canvas.getContext('2d');
    this.scale = 150 / 3000;
    this.visible = false;
  }

  toggle() {
    this.visible = !this.visible;
    this.el.classList.toggle('hidden', !this.visible);
    if (this.visible) this.draw();
  }

  _tx(x) {
    return this.canvas.width / 2 + x * this.scale;
  }

  _tz(z) {
    return this.canvas.height / 2 + z * this.scale;
  }

  draw() {
    const ctx = this.ctx;
    const W = this.canvas.width, H = this.canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(10,20,26,0.85)';
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(120,180,165,0.25)';
    ctx.lineWidth = 1;
    for (let x = -1500; x <= 1500; x += 300) {
      ctx.beginPath();
      ctx.moveTo(this._tx(x), this._tz(-1500));
      ctx.lineTo(this._tx(x), this._tz(1500));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(this._tx(-1500), this._tz(x));
      ctx.lineTo(this._tx(1500), this._tz(x));
      ctx.stroke();
    }

    for (const d of DISTRICTS) {
      ctx.fillStyle = 'rgba(110,190,170,0.12)';
      ctx.beginPath();
      ctx.arc(this._tx(d.cx), this._tz(d.cz), d.r * this.scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(140,210,190,0.35)';
      ctx.stroke();
      ctx.fillStyle = 'rgba(180,230,215,0.8)';
      ctx.font = '9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(d.name.split(' ')[0].toUpperCase(), this._tx(d.cx), this._tz(d.cz));
    }

    ctx.strokeStyle = 'rgba(110,200,255,0.6)';
    ctx.beginPath();
    ctx.arc(this._tx(0), this._tz(0), 380 * this.scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(160,220,255,0.5)';
    ctx.fillRect(this._tx(0) - 2, this._tz(0) - 2, 4, 4);

    ctx.fillStyle = 'rgba(255,200,120,0.7)';
    ctx.font = '8px sans-serif';
    ctx.textAlign = 'center';
    const pts = [
      [0, 3400, 'SPACEPORT'],
      [0, 5400, 'ELEVATOR'],
      [2300, 1800, 'OBSERVATORY']
    ];
    for (const [x, z, name] of pts) {
      ctx.fillRect(this._tx(x) - 2, this._tz(z) - 2, 4, 4);
      ctx.fillText(name, this._tx(x), this._tz(z) - 6);
    }

    const p = this.sim.player.pos;
    ctx.save();
    ctx.translate(this._tx(p.x), this._tz(p.z));
    ctx.rotate(this.sim.player.yaw + Math.PI);
    ctx.fillStyle = '#9ff0d0';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(4, 5);
    ctx.lineTo(-4, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
