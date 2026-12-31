// Versus — routeur
import { S, load } from './core.js';
import { R, setRender, openUp } from './screens.js';
import { loadLive } from './duel.js';
import './online.js';
import './chat.js';
import './trades.js';
import './tournoi.js';
import './sim/ui.js';
import { nav } from './ui.js';
import { start as cosfx } from './cosfx.js';
import { applyCos } from './cosmetics.js';
cosfx(); applyCos();
import('./cosmetics.js').then(m => { m.checkQuests(); addEventListener('hashchange', () => m.checkQuests()); });
import { hydrate } from './frcard.js';
import { particles, sound } from './fx.js';
import * as T from './trans.js';
import { can3d } from './scene.js';
import { play as sfx, pageMusic } from './audio.js';

const app = document.getElementById('app');
let cur = null; let prevName = '';
function parse() {
  const h = location.hash.replace(/^#\/?/, '');
  const [path, q] = h.split('?'); const [name, arg] = path.split('/');
  return { name: name || 'splash', arg: arg ? decodeURIComponent(arg) : q, q };
}
// passage d'une page à l'autre : voile de fumée dorée très court (rien si les animations sont réduites)
function veil() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let v = document.getElementById('veil'); if (!v) { v = document.createElement('div'); v.id = 'veil'; v.setAttribute('aria-hidden', 'true'); document.body.appendChild(v); }
  v.getAnimations().forEach(a => a.cancel());
  v.animate([{ opacity: 0, transform: 'scale(1.06)' }, { opacity: .5, transform: 'scale(1.03)', offset: .3 }, { opacity: 0, transform: 'scale(1)' }], { duration: 460, easing: 'cubic-bezier(.2,.8,.2,1)' });
}
function render(keepScroll) {
  const { name, arg } = parse();
  const r = R[name] || R.splash;
  if (cur && cur !== r && cur.leave) cur.leave();
  const changed = cur !== r; cur = r; if (changed && ['simplay', 'simon', 'room', 'salle', 'sim', 'train', 'defis'].includes(name)) sfx('transition');
  if (changed) pageMusic(R[name] ? name : 'splash');
  const y = window.scrollY;
  document.body.classList.remove('in-duel'); document.body.dataset.page = r === R.splash ? 'splash' : name; document.body.classList.toggle('with-nav', !!r.nav && !r.full);
  const body = r.html(arg);
  const keep = {}; if (!changed) app.querySelectorAll('[data-keep]').forEach(el => { keep[el.id] = el.scrollTop; });
  const mainY = changed ? 0 : app.querySelector('main.scr')?.scrollTop || 0; // en paysage, c'est la page (main) qui défile, pas la fenêtre
  // même écran redessiné (un bouton touché) : seul ce qui change bouge, rien ne rejoue l'entrée de l'écran
  const segX = {}; if (!changed) app.querySelectorAll('.seg[data-seg] > .hl').forEach(h => { segX[h.parentElement.dataset.seg] = h.getBoundingClientRect().left; });
  app.classList.toggle('rr', !changed);
  const old = changed && !r.full ? T.grab(app, prevName, name) : null;
  app.innerHTML = r.full ? body : `<main class="scr enter-no ${r.nav ? 'has-nav' : ''}">${body}</main>${r.nav ? nav(r.nav) : ''}`;
  if (!changed) {
    app.querySelectorAll('.enter').forEach(el => el.classList.remove('enter'));
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) app.querySelectorAll('.seg[data-seg] > .hl').forEach(h => { const x0 = segX[h.parentElement.dataset.seg]; if (x0 == null) return; const dx = x0 - h.getBoundingClientRect().left; if (Math.abs(dx) > 1) h.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
  }
  document.getElementById('frame').hidden = !!r.full && name !== 'result';
  if (changed) { window.scrollTo(0, 0); const ORD = ['ygo', 'decks', 'deck', 'palmares', 'social', 'collection', 'stats']; const i1 = ORD.indexOf(prevName), i2 = ORD.indexOf(name); const dir = i1 >= 0 && i2 >= 0 && i1 !== i2 ? (i2 > i1 ? 'pg-r' : 'pg-l') : 'pg-in'; const el = app.firstElementChild; T.floor(name); if (T.play(app, old)) { /* arrivée animée par trans.js */ } else if (el && !r.full) { el.classList.add(dir); if (prevName) veil(); el.addEventListener('animationend', () => el.classList.remove(dir), { once: true }); } else el?.classList.add('enter'); } else window.scrollTo(0, y);
  if (!changed) { for (const [id, t] of Object.entries(keep)) { const el = document.getElementById(id); if (el) el.scrollTop = t; } if (window.scrollY !== y) window.scrollTo(0, y); const m = app.querySelector('main.scr'); if (m && mainY) m.scrollTop = mainY; }
  prevName = name;
  r.mount && r.mount(arg);
  const t = app.querySelector('h1,.hdr .gt'); document.title = 'Versus' + (t ? ' · ' + t.textContent.replace(/[\ue000-\ue0ff]\s*/g, '').trim() : '');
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
// lancé téléphone droit puis tourné : l'écran 3D de la page s'ouvre à ce moment-là
matchMedia('(orientation:landscape)').addEventListener('change', e => { if (e.matches && cur && !document.body.classList.contains('in-duel') && !document.getElementById('sheet') && !document.querySelector('.scn')) render(true); });
new MutationObserver(() => hydrate()).observe(document.body, { childList: true, subtree: true });
setTimeout(() => import('./cards.js').then(c => c.refreshEnglish()), 6000);
addEventListener('cards-loaded', () => { if (!document.getElementById('sheet') && !document.querySelector('.scn.top,.scn.page,#bstage:not([hidden])')) render(true); }); // jamais pendant l'ouverture d'un booster ou dans l'atelier de deck

// Écran de chargement : barre qui avance avec les vraies étapes, 1,8 s minimum
const boot = document.getElementById('boot'), bar = document.getElementById('bootbar');
let prog = 0; const step = p => { prog = Math.max(prog, p); if (bar) bar.style.width = prog + '%'; boot?.setAttribute('aria-valuenow', Math.round(prog)); };
const pre = src => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = src; });
(async () => {
  const t0 = performance.now(); step(8);
  const imgs = ['img/splash.webp', 'img/smoke-v2.webp', 'img/hub_card.webp', 'img/field.webp'];
  const tasks = [load().then(() => { import('./booster.js').then(m => m.capCollection()); step(prog + 22); sfx('logo', { late: true }); }), loadLive().then(() => step(prog + 10)), document.fonts?.ready?.then(() => step(prog + 15)), ...imgs.map(s => pre(s).then(() => step(prog + 10)))];
  await Promise.all(tasks.filter(Boolean));
  const left = (!location.hash.replace(/^#\/?/, '') && can3d('ouverture') ? 500 : 1800) - (performance.now() - t0); if (left > 0) { step(90); await new Promise(r => setTimeout(r, left)); }
  step(100);
  if (!location.hash && S.data.onboarded) history.replaceState(null, '', '#/');
  render();
  particles();
  await handoff();
})();

// Fin du chargement : le logo recule, puis glisse se poser à la place du logo de l'écran d'ouverture
async function handoff() {
  if (boot && !openUp) sfx('logo_whoosh', { late: true }); // le navigateur ne joue un son qu'après un premier toucher : souvent muet au tout premier lancement
  if (!boot) { document.body.classList.remove('booting'); return; }
  if (openUp && await openUp) { document.body.classList.remove('booting'); boot.classList.add('out'); setTimeout(() => boot.remove(), 600); return; } // l'ouverture 3D prend la suite
  const from = boot.querySelector('.lg img'); const to = document.querySelector('.splash .logo');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fade = () => { document.body.classList.remove('booting'); boot.classList.add('out'); setTimeout(() => boot.remove(), 600); };
  if (!from || !to || reduce) return fade();
  try { await to.decode(); } catch (e) {}
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  // copie du logo, posée au même endroit, hors du chargement (aucune perspective, aucun parent qui bouge)
  from.style.animation = 'none'; boot.querySelector('.halo').style.animation = 'none'; boot.querySelector('.fl').style.display = 'none';
  const a = from.getBoundingClientRect(); const b = to.getBoundingClientRect();
  if (!a.width || !b.width) return fade();
  const ghost = document.createElement('img'); ghost.src = from.src; ghost.alt = '';
  ghost.style.cssText = 'position:fixed;z-index:1000;left:' + a.left + 'px;top:' + a.top + 'px;width:' + a.width + 'px;height:' + a.height + 'px;margin:0;pointer-events:none;transform-origin:50% 50%;will-change:transform;filter:drop-shadow(0 0 16px rgba(240,207,127,.55));transition:transform .4s cubic-bezier(.4,0,.2,1),filter .4s';
  document.body.appendChild(ghost); from.style.visibility = 'hidden'; to.style.visibility = 'hidden';
  boot.querySelectorAll('.bar,.lb,.halo').forEach(e => { e.style.transition = 'opacity .3s'; e.style.opacity = '0'; });
  await new Promise(r => requestAnimationFrame(r));
  // 1. il recule
  ghost.style.transform = 'scale(.84)'; ghost.style.filter = 'brightness(.8) drop-shadow(0 0 8px rgba(240,207,127,.35))';
  await new Promise(r => setTimeout(r, 420));
  // 2. il glisse et se pose sur le logo de l'écran d'ouverture, pendant que le fond du chargement s'efface
  const s = b.width / a.width, dx = (b.left + b.width / 2) - (a.left + a.width / 2), dy = (b.top + b.height / 2) - (a.top + a.height / 2);
  ghost.style.transition = 'transform .75s cubic-bezier(.6,0,.2,1),filter .75s';
  ghost.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')'; ghost.style.filter = 'drop-shadow(0 0 22px rgba(240,207,127,.7))';
  boot.style.transition = 'opacity .7s ease-out .1s'; boot.style.opacity = '0';
  await new Promise(r => setTimeout(r, 800));
  document.body.classList.remove('booting'); to.style.visibility = '';
  requestAnimationFrame(() => { ghost.remove(); boot.remove(); });
}

// Pas de zoom : pincement et double appui bloqués
['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
// le double-tap zoom est bloqué par touch-action: manipulation (app.css) : ne pas annuler les touches rapides

if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
// journal des plantages : envoie ce que index.html a gardé (quelques secondes après le lancement, puis à chaque nouvelle erreur)
let flushing = false;
window.__vxFlush = () => { if (flushing) return; flushing = true; setTimeout(async () => { try { const q = JSON.parse(localStorage.getItem('vxErr') || '[]'); if (q.length) { const v = document.querySelector('script[src*="app.js?v="]')?.getAttribute('src').split('v=')[1]; q.forEach(r => { if (!r.version || r.version === '?') r.version = v || '?'; }); const o = await import('./online.js'); await o.api.logErrors(q); localStorage.removeItem('vxErr'); } } catch (e) {} flushing = false; }, 4000); };
window.__vxFlush();

