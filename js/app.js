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
  await handoff();
})();

// Fin du chargement : le logo recule, puis glisse à sa place sur l'écran d'ouverture
async function handoff() {
  if (!boot) return;
  const from = boot.querySelector('.lg img'); const to = document.querySelector('.splash .logo');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!from || !to || reduce || !from.animate) { boot.classList.add('out'); setTimeout(() => boot.remove(), 600); return; }
  await new Promise(r => setTimeout(r, 250));
  const cur = getComputedStyle(from).transform; from.style.animation = 'none'; from.style.transform = cur === 'none' ? '' : cur;
  boot.querySelector('.halo').style.animation = 'none'; boot.querySelector('.fl').style.display = 'none';
  to.style.visibility = 'hidden';
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  const s = b.width / a.width, dx = (b.left + b.width / 2) - (a.left + a.width / 2), dy = (b.top + b.height / 2) - (a.top + a.height / 2);
  boot.querySelectorAll('.bar,.lb').forEach(e => e.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(10px)' }], { duration: 300, fill: 'forwards', easing: 'ease-in' }));
  // 1. léger recul
  await from.animate([{ transform: cur === 'none' ? 'none' : cur }, { transform: 'scale(.86)', filter: 'brightness(.85) drop-shadow(0 0 10px rgba(240,207,127,.4))' }], { duration: 380, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished;
  // 2. vol jusqu'à sa place, pendant que le fond s'efface et révèle l'écran d'ouverture
  const veil = document.createElement('i'); veil.style.cssText = 'position:absolute;inset:0;z-index:-1;background:' + getComputedStyle(boot).backgroundImage;
  boot.prepend(veil); boot.style.background = 'transparent';
  veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650, easing: 'ease-out', fill: 'forwards', delay: 120 });
  const fly = from.animate([{ transform: 'scale(.86)' }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s * 1.04 + ')', offset: .85 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')', filter: 'drop-shadow(0 0 22px rgba(240,207,127,.7))' }], { duration: 700, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards' });
  await fly.finished;
  to.style.visibility = '';
  boot.remove();
}

// Pas de zoom : pincement et double appui bloqués
['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
let lastTap = 0; document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastTap < 300 && !e.target.closest('input,textarea,select')) e.preventDefault(); lastTap = n; }, { passive: false });

if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
