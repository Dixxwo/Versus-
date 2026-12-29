// Composants partagés et calculs
import { S, esc, pct } from './core.js';
import { cname, isExtra, kind, ensure, typeLine } from './cards.js';
import { frCardReady } from './frcard.js';
import { myCos, othersCos } from './cosmetics.js';
// Charge en tâche de fond les cartes affichées mais pas encore connues (nom français)
const want = new Set(); let wantT;
function need(id) { id = Number(id); if (!id || S.cards.has(id) || want.has(id)) return; want.add(id); clearTimeout(wantT); wantT = setTimeout(() => { const ids = [...want]; ensure(ids).then(() => { if (ids.some(i => S.cards.has(i))) dispatchEvent(new Event('cards-loaded')); }); }, 50); }

export const PORTRAITS = [
  ['rival', 'Le Rival', 'img/avatar.webp'], ['ombre', "L'Ombre", 'img/avatar_f.webp'], ['maitre', 'Le Maître', 'img/av_maitre.webp'],
  ['prodige', 'La Prodige', 'img/av_prodige.webp'], ['chevalier', 'Le Chevalier', 'img/av_chevalier.webp'], ['mystique', 'La Mystique', 'img/av_mystique.webp'],
  ['pharaon', 'Le Pharaon', 'img/av_pharaon.webp']
];
export const RINGS = ['#f0cf7f', '#d8dde6', '#e06a76', '#9a7ae0', '#5fb4e0', '#7fd08a'];
const G = i => `<defs><linearGradient id="g${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1c4"/><stop offset=".5" stop-color="#e0b45a"/><stop offset="1" stop-color="#8a5a1c"/></linearGradient></defs>`;
export const EMBLEMS = {
  eclair: ['Éclair', '<path d="M19 8 L29 26 H24 L32 42 L18 23 H23 Z" fill="url(#g{i})"/>', '#2a1850,#120a1c'],
  flamme: ['Flamme', '<path d="M25 6 C31 15 36 20 34 30 C33 38 28 42 25 42 C20 42 15 38 15 31 C15 24 20 21 21 15 C24 19 24 23 27 25 C28 19 27 12 25 6 Z" fill="url(#g{i})"/>', '#4a0f16,#1a0508'],
  couronne: ['Couronne', '<path d="M10 34 L12 16 L19 25 L25 12 L31 25 L38 16 L40 34 Z M11 37 H39 V40 H11 Z" fill="url(#g{i})"/>', '#0f2a3a,#06121a'],
  epees: ['Épées', '<path d="M12 10 L15 10 L33 32 L35 30 L38 33 L35 36 L37 39 L34 40 L32 37 L29 40 L26 37 L28 35 Z M38 10 L35 10 L17 32 L15 30 L12 33 L15 36 L13 39 L16 40 L18 37 L21 40 L24 37 L22 35 Z" fill="url(#g{i})"/>', '#1d3a1a,#0a1608'],
  lune: ['Lune', '<path d="M30 8 A17 17 0 1 0 40 32 A13 13 0 1 1 30 8 Z" fill="url(#g{i})"/>', '#3a2c1c,#120d08'],
  soleil: ['Soleil', '<circle cx="25" cy="25" r="8" fill="url(#g{i})"/><g stroke="url(#g{i})" stroke-width="2.6" stroke-linecap="round"><path d="M25 7v6M25 37v6M7 25h6M37 25h6M12 12l4 4M34 34l4 4M38 12l-4 4M16 34l-4 4"/></g>', '#2a1850,#120a1c'],
  etoile: ['Étoile', '<path d="M25 7 L30 20 L44 20 L33 29 L37 43 L25 34 L13 43 L17 29 L6 20 L20 20 Z" fill="url(#g{i})"/>', '#0f2a3a,#06121a'],
  bouclier: ['Bouclier', '<path d="M25 7 L40 12 V24 C40 34 33 40 25 44 C17 40 10 34 10 24 V12 Z" fill="url(#g{i})"/><path d="M25 13 L34 16 V24 C34 30 30 34 25 37 Z" fill="#1d1206" opacity=".45"/>', '#4a0f16,#1a0508']
};
let gi = 0;
export function emblemSvg(key, size = 34) {
  const e = EMBLEMS[key] || EMBLEMS.eclair; const i = 'e' + (gi++);
  return `<svg viewBox="0 0 50 50" width="${size}" height="${size}" aria-hidden="true">${G(i)}${e[1].replaceAll('{i}', i)}</svg>`;
}
export function avatar(av, size = 44) {
  const ring = (av ? othersCos(av) : myCos()).ring, h = avatar0(av, size);
  return ring ? `<span class="avw" data-cfx="${ring}">${h}</span>` : h;
}
export function avatar0(av, size) {
  av = av || S.data.profile.avatar;
  const ring = RINGS[av.ring || 0];
  const st = `width:${size}px;height:${size}px;background:linear-gradient(145deg,#fff,${ring} 45%,#3a2a12)`;
  if (av.kind === 'photo' && av.data) return `<span class="av" style="${st}"><img src="${av.data}" alt=""></span>`;
  if (av.kind === 'emblem') { const e = EMBLEMS[av.id] || EMBLEMS.eclair; return `<span class="av" style="${st}"><span class="em" style="background:radial-gradient(circle at 40% 30%,${e[2]})">${emblemSvg(av.id, size * .62)}</span></span>`; }
  const p = PORTRAITS.find(x => x[0] === av.id) || PORTRAITS[0];
  return `<span class="av" style="${st}"><img src="${p[2]}" alt=""></span>`;
}
export const medal = (name, size = 36, tone = 0) => {
  const g = ['#fff1c9,#c99540 50%,#6b4510', '#f6c3c8,#a3323f 50%,#4a0f16', '#ddd0ff,#6b4bb8 50%,#2a1850', '#cfeaff,#3b7fae 50%,#0f2a3a'][tone % 4];
  return `<span class="medal" aria-hidden="true" style="width:${size}px;height:${size}px;font-size:${Math.round(size * .42)}px;background:radial-gradient(circle at 35% 30%,${g})">${esc((name || '?').trim()[0]?.toUpperCase() || '?')}</span>`;
};
export const toneOf = s => [...(s || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % 4;

export function hdr(title, sub = '', left = 'back', right = '') {
  const l = left === 'back' ? `<button class="ib back" data-act="back" aria-label="Retour"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>` : left || '<span class="ib ghost"></span>';
  return `<div class="hdr">${l}<div class="t"><div class="gt">${esc(title)}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div>${right || '<span class="ib ghost"></span>'}</div>`;
}
// Panneaux d'un écran : l'un sous l'autre en portrait, côte à côte en paysage (disposition dans paysage.css, chaque panneau défile seul)
export const cols = (k, ...p) => `<div class="cols ${k}">${p.map((x, i) => x ? `<div class="pan p${'abcd'[i]}" id="pan-${'abcd'[i]}" data-keep>${x}</div>` : '').join('')}</div>`;
export const sec = (t, extra = '') => `<div class="sec"><span class="gt">${esc(t)}</span>${extra}</div>`;
const IC = {
  home: '<path d="M4 10.5L12 4l8 6.5V20H4z"/>', decks: '<rect x="5" y="3" width="11" height="15" rx="1.5"/><path d="M9 21h9.5a1.5 1.5 0 0 0 1.5-1.5V7"/>',
  coll: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M9 5v14"/>', stats: '<path d="M5 20V11M12 20V4M19 20v-6"/>', social: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.6 2.7-6 6-6s6 2.4 6 6"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.2c3 .2 5.5 2.4 5.5 5.8"/>', palm: '<path d="M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 13v4M8 20h8M9.5 17h5"/>'
};
// pastille rouge des notifications (demandes d'ami, invitations d'équipe et de duel) sur l'onglet Social
let NB = 0;
const nbHtml = () => NB ? `<b class="nbadge" aria-label="${NB} notification${NB > 1 ? 's' : ''}">${NB > 9 ? '9+' : NB}</b>` : '';
export function setNB(n) {
  const was = NB; NB = Math.max(0, n | 0);
  document.querySelectorAll('#nav a[href="#/social"]').forEach(a => { a.querySelector('.nbadge')?.remove(); if (NB) { a.insertAdjacentHTML('beforeend', nbHtml()); if (NB > was) a.querySelector('.nbadge').classList.add('new'); } });
  try { NB ? navigator.setAppBadge?.(NB) : navigator.clearAppBadge?.(); } catch (e) {}
}
export function nav(active) {
  const it = (k, href, label, l, w) => `<a href="${href}" class="${active === k ? 'on' : ''}" style="left:${l}%;width:${w}%" ${active === k ? 'aria-current="page"' : ''}>${href === '#/social' ? nbHtml() : ''}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${IC[k]}</svg>${label}</a>`;
  return `<nav id="nav" aria-label="Navigation"><div class="ng">${it('home', '#/ygo', 'ACCUEIL', 5.4, 19.7)}${it('decks', '#/decks', 'DECKS', 25.1, 18.5)}${it('palm', '#/palmares', 'PALMARÈS', 0, 0)}</div><a class="med" href="#/new" aria-label="Lancer un duel"><i><svg viewBox="0 0 24 24" fill="none" stroke="#2a1a06" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 3.5 L15 15 M13 17 L17 13 M15.5 15.5 L19.5 19.5"/><circle cx="20.4" cy="20.4" r="1.3"/><path d="M20.5 3.5 L9 15 M7 13 L11 17 M8.5 15.5 L4.5 19.5"/><circle cx="3.6" cy="20.4" r="1.3"/></svg></i></a><div class="ng">${it('social', '#/social', 'SOCIAL', 0, 0)}${it('coll', '#/collection', 'COLLECTION', 56.9, 17.7)}${it('stats', '#/stats', 'STATS', 74.6, 20)}</div></nav>`;
}
// redessiner un bloc déjà affiché (un bouton touché) : rien ne rejoue l'entrée, le curseur des sélecteurs glisse
// s’utilise ainsi : repaint(el).innerHTML = `…`
export function repaint(el) {
  if (!el) return el; const again = el.dataset.painted === '1'; const segX = {};
  if (again) el.querySelectorAll('.seg[data-seg] > .hl').forEach(h => { segX[h.parentElement.dataset.seg] = h.getBoundingClientRect().left; });
  el.dataset.painted = '1';
  const top = {}; if (again) el.querySelectorAll('[data-keep]').forEach(x => { top[x.id] = x.scrollTop; });
  if (again) queueMicrotask(() => {
    el.querySelectorAll('.enter').forEach(x => x.classList.remove('enter'));
    el.querySelectorAll('[data-keep]').forEach(x => { if (top[x.id]) x.scrollTop = top[x.id]; });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.querySelectorAll('.seg[data-seg] > .hl').forEach(h => { const x0 = segX[h.parentElement.dataset.seg]; if (x0 == null) return; const dx = x0 - h.getBoundingClientRect().left; if (Math.abs(dx) > 1) h.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
  });
  return el;
}
export function seg(name, opts, val, cls = '') {
  const i = Math.max(0, opts.findIndex(o => o[0] === val)); const w = 100 / opts.length;
  return `<div class="seg ${cls}" role="radiogroup" data-seg="${name}"><span class="hl" style="left:calc(${i * w}% + 3px);width:calc(${w}% - 6px)"></span>${opts.map(o => `<button type="button" role="radio" aria-checked="${o[0] === val}" class="${o[0] === val ? 'on' : ''}" data-v="${esc(o[0])}">${esc(o[1])}</button>`).join('')}</div>`;
}

/* ---------- decks ---------- */
export const curVer = d => d.vers[d.vers.length - 1];
export const zoneCount = z => Object.values(z || {}).reduce((a, b) => a + b, 0);
export function deckCounts(v) {
  const r = { main: zoneCount(v.main), extra: zoneCount(v.extra), side: zoneCount(v.side), monster: 0, spell: 0, trap: 0 };
  for (const [id, q] of Object.entries(v.main)) { const c = S.cards.get(+id); r[kind(c)] += q; }
  return r;
}
export function allIds(v) { return [...Object.keys(v.main), ...Object.keys(v.extra), ...Object.keys(v.side)]; }
export function needs(v) { const n = {}; for (const z of ['main', 'extra', 'side']) for (const [id, q] of Object.entries(v[z])) n[id] = (n[id] || 0) + q; return n; }
export function missing(d) { const n = needs(curVer(d)); let m = 0; for (const [id, q] of Object.entries(n)) m += Math.max(0, q - (S.data.collection[id] || 0)); return m; }
export function deckIssues(v) {
  const c = deckCounts(v); const out = [];
  if (c.main < 40) out.push(`Main : ${c.main}/40 minimum`); if (c.main > 60) out.push(`Main : ${c.main}/60 maximum`);
  if (c.extra > 15) out.push(`Extra : ${c.extra}/15`); if (c.side > 15) out.push(`Side : ${c.side}/15`);
  const n = needs(v);
  return [...banIssues(v), ...out];
}
// Cartes interdites, limitées ou semi-limitées en trop : le deck n'est pas jouable en tournoi
export function banIssues(v) {
  const out = []; const n = needs(v);
  for (const [id, q] of Object.entries(n)) {
    const card = S.cards.get(+id); const mx = card?.ban ?? 3;
    if (q > 3) out.push(`« ${cname(id)} » : ${q} exemplaires (3 max)`);
    else if (q > mx) out.push(mx === 0 ? `« ${cname(id)} » est une carte bannie` : `« ${cname(id)} » est ${mx === 1 ? 'limitée' : 'semi-limitée'} (${q} au lieu de ${mx} max)`);
  }
  return out;
}
export function diff(a, b) {
  const ch = [];
  for (const z of ['main', 'extra', 'side']) {
    const ids = new Set([...Object.keys(a?.[z] || {}), ...Object.keys(b[z])]);
    for (const id of ids) { const d = (b[z][id] || 0) - (a?.[z]?.[id] || 0); if (d) ch.push({ id: +id, d, z }); }
  }
  return ch;
}
export const changesTxt = ch => ch.length ? ch.map(c => `${c.d > 0 ? '+' : '−'}${Math.abs(c.d)} ${cname(c.id)}${c.z !== 'main' ? ` (${c.z === 'extra' ? 'Extra' : 'Side'})` : ''}`).join(' · ') : 'Aucun changement';
// Couverture : choisie, sinon le premier monstre du deck (Main puis Extra)
export const coverOf = d => { const v = curVer(d); if (d.cover) return d.cover;
  const ids = [...Object.keys(v.main), ...Object.keys(v.extra)];
  const mon = ids.find(id => kind(S.cards.get(Number(id))) === 'monster' && S.cards.has(Number(id)));
  return +(mon || ids[0]) || null; };
// Carte officielle en français (voir frcard.js) : l'image est générée puis posée dans la page
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
export function vcard(id, extraCls = '') {
  const sz = /grid-vc|res-vc|hand-vc/.test(extraCls) ? 's' : 'b'; // petites tuiles : image française en petit (mémoire iPhone)
  const u = frCardReady(id, sz); const n = S.cards.get(Number(id))?.name || '';
  return `<span class="ycw ${extraCls}"><img class="ycard ${u ? 'in' : ''}" ${u ? 'data-ok="1"' : ''} data-yc="${id}" data-ys="${sz}" src="${u || BLANK}" alt="${esc(n)}"></span>`;
}
// Carte de deck (page Mes decks) : illustration du monstre principal + nom du deck, sans cadre
export function deckCardHtml(name, artId, extraCls = '', fs = 0) {
  return `<div class="dk ${extraCls}"><img src="/card-img/art/${artId}.jpg" alt="" onerror="this.src='img/hero.webp'"><i class="vc-sh"></i><i class="vc-em"></i><b${fs ? ` style="font-size:${fs}px"` : ''}>${esc(name)}</b></div>`;
}

/* ---------- stats ---------- */
export function mstats(list) {
  const w = list.filter(m => m.result === 'W').length;
  return { n: list.length, w, l: list.length - w, rate: pct(w, list.length) };
}
export function streak(list) {
  let s = 0; const sorted = [...list].sort((a, b) => b.date - a.date);
  for (const m of sorted) { if (m.result === 'W') s++; else break; }
  return s;
}
export function bestStreak(list) {
  let s = 0, b = 0; for (const m of [...list].sort((a, b) => a.date - b.date)) { if (m.result === 'W') { s++; b = Math.max(b, s); } else s = 0; } return b;
}
export const deckById = id => S.data.decks.find(d => d.id === id);
export function heat(p) { // rouge -> or
  if (p == null) return 'background:rgba(255,255,255,.05);color:#6d5e46';
  if (p < 45) return 'background:#7a1f2c;color:#ffd9dd'; if (p < 55) return 'background:#8a5a1c;color:#ffe9c4';
  if (p < 65) return 'background:#a8761f;color:#fff3cf'; return 'background:#c99540;color:#2a1a06';
}

export const ICON = {'back': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>', 'opts': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/></svg>', 'gear': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/></svg>', 'plus': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'};

// Mini carte pour les grilles : illustration + nom français
export const mcard = id => vcard(id, 'grid-vc');
