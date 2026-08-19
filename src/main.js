import { App } from './App.js';

function setProgress(p) {
  const fill = document.getElementById('loading-fill');
  fill.style.width = Math.round(p * 100) + '%';
}

function hideLoading() {
  const el = document.getElementById('loading');
  el.style.opacity = '0';
  setTimeout(() => el.remove(), 1200);
}

setProgress(0.1);
const container = document.getElementById('game');

requestAnimationFrame(() => {
  setProgress(0.35);
  const app = new App(container, () => {
    setProgress(1);
    setTimeout(hideLoading, 400);
  });
  window.app = app;
});
