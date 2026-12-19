// Versus — routeur
import { S, load } from './core.js';
import { R, setRender } from './screens.js';
import { loadLive } from './duel.js';
import { nav } from './ui.js';
import { hydrate } from './frcard.js';

const app = document.getElementById('app');
let cur = null;
function parse() {
  const h = location.hash.replace(/^#\/?/, '');
  const [path, q] = h.split('?'); const [name, arg] = path.split('/');
  return { name: name || 'splash', arg: arg ? decodeURIComponent(arg) : q, q };
}
function render(keepScroll) {
  const { name, arg } = parse();
  const r = R[name] || R.splash;
  if (cur && cur !== r && cur.leave) cur.leave();
  const changed = cur !== r; cur = r;
  const y = window.scrollY;
  document.body.classList.remove('in-duel'); document.body.classList.toggle('with-nav', !!r.nav && !r.full);
  const body = r.html(arg);
  app.innerHTML = r.full ? body : `<main class="scr enter-no ${r.nav ? 'has-nav' : ''}">${body}</main>${r.nav ? nav(r.nav) : ''}`;
  document.getElementById('frame').hidden = !!r.full && name !== 'result';
  if (changed) { window.scrollTo(0, 0); app.firstElementChild?.classList.add('enter'); } else window.scrollTo(0, y);
  r.mount && r.mount(arg);
  const t = app.querySelector('h1,.hdr .gt'); document.title = 'Versus' + (t ? ' · ' + t.textContent.trim() : '');
}
setRender(render);

// actions déléguées
app.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); const r = cur; if (!b || !r) return;
  const a = b.dataset.act;
  if (a === 'back') { e.preventDefault(); history.length > 1 ? history.back() : (location.hash = '#/ygo'); return; }
  const fn = r.act?.[a]; if (fn) { e.preventDefault(); fn(e, b); }
});
app.addEventListener('click', e => {
  const b = e.target.closest('.seg button'); if (!b) return;
  const name = b.parentElement.dataset.seg; const fn = cur?.seg?.[name]; if (fn) fn(b.dataset.v);
});
const setNW = () => document.documentElement.style.setProperty('--nw', Math.min(innerWidth, 480) + 'px');
addEventListener('resize', setNW); setNW();
addEventListener('hashchange', () => render());
new MutationObserver(() => hydrate()).observe(document.body, { childList: true, subtree: true });
addEventListener('cards-loaded', () => { if (!document.getElementById('sheet')) render(true); });

// Écran de chargement : barre qui avance avec les vraies étapes, 1,8 s minimum
const boot = document.getElementById('boot'), bar = document.getElementById('bootbar');
let prog = 0; const step = p => { prog = Math.max(prog, p); if (bar) bar.style.width = prog + '%'; boot?.setAttribute('aria-valuenow', Math.round(prog)); };
const pre = src => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = src; });
(async () => {
  const t0 = performance.now(); step(8);
  const imgs = ['img/splash.webp', 'img/smoke.webp', 'img/hub_card.webp', 'img/field.webp'];
  const tasks = [load().then(() => step(prog + 22)), loadLive().then(() => step(prog + 10)), document.fonts?.ready?.then(() => step(prog + 15)), ...imgs.map(s => pre(s).then(() => step(prog + 10)))];
  await Promise.all(tasks.filter(Boolean));
  const left = 1800 - (performance.now() - t0); if (left > 0) { step(90); await new Promise(r => setTimeout(r, left)); }
  step(100);
  if (!location.hash && S.data.onboarded) location.replace('#/');
  render();
  await new Promise(r => setTimeout(r, 300)); boot?.classList.add('out'); setTimeout(() => boot?.remove(), 600);
})();

// Pas de zoom : pincement et double appui bloqués
['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
let lastTap = 0; document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastTap < 300 && !e.target.closest('input,textarea,select')) e.preventDefault(); lastTap = n; }, { passive: false });

if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
