// Écrans 3D de l'appli (scenes/*.html) : chacun vit dans une iframe du même site. Fermer l'iframe rend toute sa mémoire (iPhone).
// Sans WebGL 2, en qualité « Légère », en portrait ou avec les animations réduites : les écrans d'avant prennent le relais.
import { S } from './core.js';
import { play as sfx, enabled } from './audio.js';
import { frCard } from './frcard.js';
import { artOf } from './booster.js';
import { GRADE } from './grade.js';

const V = document.querySelector('script[src*="app.js?v="]')?.getAttribute('src').split('v=')[1] || '';
const quality = () => S.data.settings?.gfx || 'normal';
let gl2 = null; const ko = new Set(); // écrans qui ont échoué : plus proposés jusqu'au prochain lancement
export const can3d = name => { gl2 ??= !!document.createElement('canvas').getContext('webgl2'); return gl2 && !ko.has(name) && quality() !== 'low' && !matchMedia('(prefers-reduced-motion:reduce)').matches && matchMedia('(orientation:landscape)').matches; };
export const retry3d = name => ko.delete(name); // un écran raté (réseau lent) a droit à un deuxième essai
window.__vx = { GRADE, sfx, enabled, quality, S, raw: (id, nf) => frCard(id, 'b', nf || ''), card: (id, r) => frCard(artOf(id), 'b', r || ''), small: (id, r) => frCard(artOf(id), 's', r || ''),
  fit: (im, w, doc = document) => { const c = doc.createElement('canvas'); c.width = w; c.height = Math.round(w / .69); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); return c; } };
// ouvre un écran : data = données, on = { ready, fail, … } appelés par l'écran. Renvoie { el, win(), close() }
export function open(name, data = {}, on = {}, { host = document.body, cls = '', before = null } = {}) {
  const el = document.createElement('iframe'); el.className = 'scn ' + cls; el.title = ''; el.src = `scenes/${name}.html?v=${V}`; el.__data = data; let dead = false, up = false;
  const close = soft => { if (dead) return; dead = true; clearTimeout(t); removeEventListener('hashchange', nav); if (!soft) return el.remove(); el.classList.remove('on'); el.style.pointerEvents = 'none'; setTimeout(() => el.remove(), 480); };
  const nav = () => { if (/top/.test(cls) && name !== 'ouverture' && !(name === 'vs' && /^#\/(sim|salle|live)/.test(location.hash))) { close(); on.gone?.(); } }; addEventListener('hashchange', nav); // changer de page ferme l'écran
  const fail = m => { if (dead) return; if (up && !/webgl|context/i.test(m || '')) { window.__vxLog?.('error', `écran 3D ${name} : ${m}`); return; } ko.add(name); window.__vxLog?.('error', `écran 3D ${name} : ${m}`); close(); on.fail?.(m); };
  const t = setTimeout(() => fail('trop long à charger'), 12000);
  el.__on = { ...on, fail, ready: (...a) => { up = true; clearTimeout(t); el.classList.add('on'); on.ready?.(...a); } };
  before ? before.before(el) : host.appendChild(el); return { el, win: () => el.contentWindow, close };
}
