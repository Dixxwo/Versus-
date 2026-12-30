// Passages d'un écran à l'autre. Les onglets sont les étages d'un même mur : on monte ou on descend, les blocs partent et arrivent en cascade.
// Tout est fait en transform/opacity par le navigateur (WAAPI) : ça reste fluide et ça se laisse interrompre.
// Rien de tout ça si les animations sont réduites, en portrait ou en qualité « Légère » : le passage court d'avant s'applique.
import { S } from './core.js';
import { play as sfx } from './audio.js';
const FLOOR = { ygo: 0, decks: 1, palmares: 2, social: 3, collection: 4, stats: 5 }, WY = [0, 420, 580, 740, 900, 1060];
const ok = () => S.data.settings?.gfx !== 'low' && matchMedia('(orientation:landscape)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches;
const mk = (id, html = '') => { let e = document.getElementById(id); if (!e) { e = document.createElement('div'); e.id = id; e.setAttribute('aria-hidden', 'true'); e.innerHTML = html; document.body.appendChild(e); } return e; };
const OUT = 'cubic-bezier(.16,1,.3,1)', INOUT = 'cubic-bezier(.65,0,.35,1)';

// ---- mur : une image haute, un étage par onglet
let wall = null, beams = null, y = 0, f = 0;
const H = () => innerHeight / 390;
export function floor(name) { // appelé à chaque changement d'écran
  const i = FLOOR[name]; if (!wall) { wall = document.getElementById('mur'); beams = document.getElementById('poutres'); if (!wall) return; }
  document.body.classList.toggle('mur', i != null && ok()); if (i == null) return;
  const y1 = -WY[i] * H(), f1 = -i * 1.2 * innerHeight, go = ok() && moving;
  const cur = new DOMMatrix(getComputedStyle(wall).transform).m42, cb = new DOMMatrix(getComputedStyle(beams).transform).m42;
  wall.getAnimations().forEach(a => a.cancel()); beams.getAnimations().forEach(a => a.cancel());
  wall.style.transform = `translate3d(0,${y1}px,0)`; beams.style.transform = `translate3d(0,${f1}px,0)`;
  if (go) { const o = { duration: 620 + Math.abs(y1 - cur) / 4.2, easing: INOUT }; wall.animate([{ transform: `translate3d(0,${cur}px,0)` }, { transform: `translate3d(0,${y1}px,0)` }], o); beams.animate([{ transform: `translate3d(0,${cb}px,0)` }, { transform: `translate3d(0,${f1}px,0)` }], o); }
}
addEventListener('resize', () => { const n = document.body.dataset.page; if (FLOOR[n] != null) { moving = false; floor(n); } });
let moving = false;

// ---- blocs qui bougent séparément : l'en-tête, puis ce que contiennent les panneaux
function blocks(main) {
  const out = []; for (const e of main.children) { const pans = e.classList.contains('cols') ? [...e.children].filter(p => p.classList.contains('pan')) : null; if (!pans) { out.push(e); continue; }
    for (const p of pans) { let k = 0; for (const c of p.children) { const r = c.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0 && k++ < 8) out.push(c); } } }
  return out.filter(e => !/^(SCRIPT|STYLE)$/.test(e.tagName));
}
// à appeler juste avant de remplacer le contenu : met l'ancien écran de côté
export function grab(app, from, to) {
  document.getElementById('oldpg')?.remove(); const a = FLOOR[from], b = FLOOR[to], portal = to === 'new' && tap?.med; moving = a != null && b != null;
  if (!ok() || (!moving && !portal && !(from === 'decks' && to === 'deck'))) return null;
  const m = app.querySelector('main.scr'); if (!m) return null;
  const nav0 = document.querySelector('#nav a.on')?.getBoundingClientRect(), r = m.getBoundingClientRect(), sc = [m, ...m.querySelectorAll('.pan')].filter(e => e.scrollTop).map(e => [e, e.scrollTop]);
  const box = document.createElement('div'); box.id = 'oldpg'; box.setAttribute('aria-hidden', 'true'); box.inert = true; m.style.cssText += `;position:absolute;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0`; box.appendChild(m); document.body.appendChild(box); for (const [e, t] of sc) e.scrollTop = t;
  m.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); // jamais deux éléments avec le même identifiant
  return { box, m, dir: Math.sign(b - a) || 1, tab: moving, portal, nav0, morph: from === 'decks' && to === 'deck' };
}
// à appeler une fois le nouvel écran en place ; rend vrai si l'arrivée est animée ici
export function play(app, g) {
  if (!g) return false; const m = app.querySelector('main.scr'); if (!m) { g.box.remove(); return false; }
  m.querySelectorAll('.enter').forEach(e => e.classList.remove('enter')); const D = g.dir; const bye = t => setTimeout(() => g.box.remove(), t);
  if (g.portal) { portal(m, g); bye(660); return true; }
  if (g.morph) { g.m.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.97)' }], { duration: 260, easing: 'ease-out', fill: 'forwards' }); bye(280);
    blocks(m).forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 60 + Math.min(i * 28, 220), easing: OUT, fill: 'backwards' })); return true; }
  sfx('ui_tab');
  const o = blocks(g.m); if (D < 0) o.reverse(); const so = Math.min(10, 60 / o.length);
  o.forEach((e, i) => { e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, delay: i * so, fill: 'both' }); e.animate([{ transform: 'none' }, { transform: `perspective(900px) translateY(${-D * 96}px) rotateX(${D * 16}deg)` }], { duration: 240, delay: i * so, easing: 'cubic-bezier(.4,0,1,1)', fill: 'both' }); }); bye(340);
  const n = blocks(m); if (D < 0) n.reverse(); const sn = Math.min(34, 240 / n.length);
  n.forEach((e, i) => e.animate([{ opacity: 0, transform: `perspective(900px) translateY(${D * (118 + (i % 4) * 16)}px) rotateX(${-D * 20}deg)` }, { opacity: 1, transform: 'perspective(900px) translateY(0) rotateX(0deg)' }], { duration: 520, delay: 160 + i * sn, easing: OUT, fill: 'backwards' }));
  const s = mk('seam'); s.getAnimations().forEach(a => a.cancel()); const A = D > 0 ? innerHeight + 4 : -6, B = D > 0 ? -6 : innerHeight + 4; s.animate([{ transform: `translateY(${A}px)`, opacity: 0 }, { opacity: .9, offset: .2 }, { opacity: .9, offset: .8 }, { transform: `translateY(${B}px)`, opacity: 0 }], { duration: 460, delay: 40, easing: 'ease-in-out' });
  marker(g.nav0, D); return true;
}
// repère doré du menu : l'avant part vite, l'arrière suit
function marker(a, D) {
  const el = document.querySelector('#nav a.on'), b = el?.getBoundingClientRect(); if (!a || !b?.height || Math.abs(a.top - b.top) < 2) return;
  const e = mk('mkr'); e.getAnimations().forEach(x => x.cancel()); e.style.cssText = `left:${b.left}px;top:0;height:100px;width:${b.width}px;opacity:1`; document.body.classList.add('mkon'); const P = (t, h) => `translateY(${t}px) scaleY(${h / 100})`, T = Math.min(a.top, b.top), Z = Math.max(a.bottom, b.bottom);
  const an = e.animate([{ transform: P(a.top, a.height), easing: 'cubic-bezier(.3,0,.2,1)' }, { transform: P(T, Z - T), offset: .42, easing: 'cubic-bezier(.2,.8,.2,1)' }, { transform: P(b.top + D * 3, b.height), offset: .82, easing: 'ease-out' }, { transform: P(b.top, b.height) }], { duration: 520 });
  an.onfinish = an.oncancel = () => { e.style.opacity = 0; document.body.classList.remove('mkon'); };
}
// ---- portail du duel : un disque d'or s'ouvre depuis le bouton touché
function portal(m, g) {
  const { x, y } = tap, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 16, rm = m.getBoundingClientRect(), c = (r, ox, oy) => `circle(${r}px at ${x - ox}px ${y - oy}px)`, o = { duration: 620, easing: 'cubic-bezier(.45,0,.55,1)' };
  const d = mk('portail'); d.animate([{ clipPath: c(26, 0, 0), opacity: 1 }, { clipPath: c(R, 0, 0), opacity: 1, offset: .85 }, { clipPath: c(R, 0, 0), opacity: 0 }], { ...o, duration: 900 });
  m.animate([{ clipPath: c(26, rm.left, rm.top) }, { clipPath: c(R, rm.left, rm.top) }], o);
  mk('anneau').animate([{ transform: `translate(${x}px,${y}px) scale(.5)`, opacity: 1 }, { opacity: 1, offset: .8 }, { transform: `translate(${x}px,${y}px) scale(${R / 50})`, opacity: 0 }], o);
  blocks(m).forEach((e, i) => e.animate([{ opacity: 0, transform: 'perspective(900px) translateY(60px) rotateX(-26deg)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 280 + Math.min(i * 45, 260), easing: OUT, fill: 'backwards' }));
  g.m.animate([{ transform: 'none' }, { transform: 'scale(1.1)' }], { ...o, fill: 'forwards' });
}
// ---- une carte touchée grandit depuis sa case jusqu'à sa fiche
let tap = null; const idOf = im => (im?.dataset.yc || im?.getAttribute('src')?.match(/(\d{3,})\.jpg/)?.[1] || '');
addEventListener('click', e => { const b = e.target.closest?.('button,a,[data-act]'); if (!b || b.closest('#sheet')) return; const im = [...b.querySelectorAll('img')].pop(), r = im?.getBoundingClientRect(); tap = { med: b.classList.contains('med'), x: e.clientX, y: e.clientY, t: performance.now(), id: b.dataset.v || idOf(im), src: im?.currentSrc, r: r && r.width ? r : null, im }; if (tap.med) { const q = b.getBoundingClientRect(); tap.x = q.left + q.width / 2; tap.y = q.top + q.height / 2; } }, true);
// bouton « épées » : le choix du duel s'ouvre dans un disque d'or qui part du bouton
addEventListener('sheet-open', () => queueMicrotask(() => {
  if (!ok() || !tap?.med || performance.now() - tap.t > 900) return; const ov = document.getElementById('sheet'), { x, y } = tap; tap = null; if (!ov) return; const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 16, o = { duration: 560, easing: 'cubic-bezier(.45,0,.55,1)' }, sh = ov.firstElementChild;
  ov.style.animation = sh.style.animation = 'none'; ov.animate([{ clipPath: `circle(26px at ${x}px ${y}px)` }, { clipPath: `circle(${R}px at ${x}px ${y}px)` }], o); mk('anneau').animate([{ transform: `translate(${x}px,${y}px) scale(.5)`, opacity: 1 }, { opacity: 1, offset: .75 }, { transform: `translate(${x}px,${y}px) scale(${R / 50})`, opacity: 0 }], o);
  sh.querySelectorAll('button,a,h2,.gt').forEach((e, i) => e.animate([{ opacity: 0, transform: 'perspective(900px) translateY(50px) rotateX(-26deg)' }, { opacity: 1, transform: 'none' }], { duration: 440, delay: 200 + Math.min(i * 45, 260), easing: OUT, fill: 'backwards' }));
}));
addEventListener('sheet-open', () => queueMicrotask(() => {
  if (!ok() || !tap?.r || tap.med || !tap.src || performance.now() - tap.t > 900 || document.body.classList.contains('in-duel')) return; const sh = document.querySelector('#sheet .sheet'), to = sh && [...sh.querySelectorAll('img')].find(i => i.dataset.yc === tap.id || idOf(i) === tap.id); if (!to) return;
  const { r, src, im } = tap; tap = null; let n = 0; const go = () => { const q = to.getBoundingClientRect(); if (!q.width && n++ < 8) return requestAnimationFrame(go); if (!q.width) return; // la fiche peut encore glisser : on vise sa position finale
    const s = sh.getAnimations?.().length ? new DOMMatrix(getComputedStyle(sh).transform) : { m42: 0 }, y1 = q.top - s.m42; const g = document.createElement('img'); g.src = src; g.alt = ''; g.className = 'grandit'; g.style.cssText = `left:${q.left}px;top:${y1}px;width:${q.width}px;height:${q.height}px`; document.body.appendChild(g); to.style.opacity = 0; if (im?.isConnected) im.style.opacity = 0;
    const a = g.animate([{ transform: `translate(${r.left - q.left}px,${r.top - y1}px) scale(${r.width / q.width},${r.height / q.height})` }, { transform: 'none' }], { duration: 400, easing: 'cubic-bezier(.3,.9,.25,1)' }); const end = () => { to.style.opacity = ''; if (im) im.style.opacity = ''; g.remove(); }; a.onfinish = end; a.oncancel = end; setTimeout(end, 700); }; go();
}));
