export class InfoPanel {
  constructor() {
    this.el = document.getElementById('panel');
    this.closeBtn = null;
  }

  show(title, rows, note, barLabel, barVal) {
    this.el.innerHTML = '';
    this.el.classList.remove('hidden');
    const h = document.createElement('h3');
    h.textContent = title;
    this.el.appendChild(h);
    for (const [k, v] of rows) {
      const row = document.createElement('div');
      row.className = 'row';
      const s1 = document.createElement('span');
      s1.textContent = k;
      const s2 = document.createElement('span');
      s2.textContent = v;
      row.appendChild(s1);
      row.appendChild(s2);
      this.el.appendChild(row);
    }
    if (barLabel && barVal !== undefined) {
      const bl = document.createElement('div');
      bl.className = 'row';
      bl.innerHTML = '<span>' + barLabel + '</span><span></span>';
      this.el.appendChild(bl);
      const bar = document.createElement('div');
      bar.className = 'bar';
      const i = document.createElement('i');
      i.style.width = Math.round(barVal * 100) + '%';
      bar.appendChild(i);
      this.el.appendChild(bar);
    }
    if (note) {
      const n = document.createElement('div');
      n.className = 'note';
      n.textContent = note;
      this.el.appendChild(n);
    }
    const c = document.createElement('button');
    c.className = 'close';
    c.textContent = '×';
    c.addEventListener('click', () => this.hide());
    this.el.appendChild(c);
  }

  hide() {
    this.el.classList.add('hidden');
  }
}
