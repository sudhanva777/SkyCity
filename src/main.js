import { App } from './App.js';

window.addEventListener('error', (event) => {
  console.error('[GLOBAL ERROR]', event.error || event.message);
  showFatal(event.error ? event.error.message : event.message);
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('[UNHANDLED PROMISE]', event.reason);
  showFatal(event.reason ? event.reason.message : String(event.reason));
});

function setProgress(p, label) {
  const fill = document.getElementById('loading-fill');
  fill.style.width = Math.round(p * 100) + '%';
  if (label) document.getElementById('loading-sub').textContent = label;
}

function showFatal(msg) {
  const el = document.getElementById('loading');
  if (!el) return;
  el.style.opacity = '1';
  const sub = document.getElementById('loading-sub');
  sub.textContent = 'STARTUP FAILED';
  const bar = document.getElementById('loading-bar');
  bar.style.display = 'none';
  const err = document.createElement('div');
  err.style.cssText = 'margin-top:18px;font-size:11px;letter-spacing:.08em;opacity:.8;color:#ff9c8a;word-break:break-all;line-height:1.7;';
  err.textContent = msg;
  document.getElementById('loading-inner').appendChild(err);
}

function hideLoading() {
  const el = document.getElementById('loading');
  if (!el) return;
  el.style.opacity = '0';
  setTimeout(() => el.remove(), 1200);
}

setProgress(0.05, 'INITIALIZING CIVILIZATION...');
const container = document.getElementById('game');

requestAnimationFrame(() => {
  let app;
  try {
    app = new App(container, () => {
      setProgress(1);
      setTimeout(hideLoading, 400);
    }, (p, label) => setProgress(p, label));
  } catch (e) {
    console.error('[BOOT] Application initialization failed:', e);
    showFatal(e.message);
    return;
  }
  window.app = app;
});
