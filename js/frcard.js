// Carte officielle en français : on part de la vraie image de la carte (cadre, attribut,
// niveau, illustration) et on remplace le nom, le type et l'effet anglais par le texte français.
import { S } from './core.js';
import { ensure, kind, typeLine } from './cards.js';

const done = new Map();   // "id|taille" -> URL de l'image française
const busy = new Map();   // "id|taille" -> Promise
const made = new Map();   // "id|taille" -> texte utilisé pour fabriquer l'image
// taille 's' (petites tuiles : collection, recherche, main) ou 'b' (fiche en grand) : sur iPhone, des centaines de cartes
// en grand faisaient tomber la mémoire et recharger l'appli en boucle sur Collection
const W_OF = { s: 260, b: 860 };
// Le français d'une carte est arrivé après coup : on refait son image et on remplace celles déjà affichées
addEventListener('cards-loaded', () => {
  for (const [key, d] of made) { const id = +key.split('|')[0]; const c = S.cards.get(id); if (c && c.desc !== d) { done.delete(key); made.delete(key);
    document.querySelectorAll('img[data-yc="' + id + '"]').forEach(el => el.removeAttribute('data-ok')); } }
  hydrate();
});
const WHITE_NAME = /xyz|link|spell|trap/;
const ST_FR = { 'Continuous': 'CONTINUE', 'Quick-Play': 'JEU-RAPIDE', 'Field': 'TERRAIN', 'Equip': 'ÉQUIPEMENT', 'Ritual': 'RITUELLE', 'Counter': 'CONTRE' };

// Géométrie d'une carte (fractions de la largeur / hauteur)
const G = {
  name: [0.060, 0.050, 0.835, 0.110],          // x1, y1, x2, y2 (jusqu'au rond d'attribut, pour cacher tout le nom anglais)
  st: [0.42, 0.122, 0.93, 0.168],              // ligne « [CARTE MAGIE] » des Magies / Pièges
  text: [0.068, 0.749, 0.932, 0.906],          // boîte d'effet (au-dessus de la ligne ATK/DEF)
  textST: [0.068, 0.749, 0.932, 0.940]         // Magies / Pièges : pas de ligne ATK/DEF
};

function loadImg(src) {
  return new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
}
// Couleur médiane d'une zone (le fond, sans le texte)
function median(ctx, x, y, w, h) {
  const d = ctx.getImageData(x | 0, y | 0, Math.max(1, w | 0), Math.max(1, h | 0)).data; const r = [], g = [], b = [];
  for (let i = 0; i < d.length; i += 16) { r.push(d[i]); g.push(d[i + 1]); b.push(d[i + 2]); }
  const m = a => a.sort((p, q) => p - q)[a.length >> 1];
  return [m(r), m(g), m(b)];
}
// Bouche le texte anglais avec la couleur du fond (dégradé haut → bas, légèrement fondu sur les bords)
function patch(ctx, W, H, [x1, y1, x2, y2]) {
  const x = x1 * W, y = y1 * H, w = (x2 - x1) * W, h = (y2 - y1) * H;
  const top = median(ctx, x, y, w, h * 0.35), bot = median(ctx, x, y + h * 0.65, w, h * 0.35);
  const gr = ctx.createLinearGradient(0, y, 0, y + h);
  gr.addColorStop(0, `rgb(${top})`); gr.addColorStop(1, `rgb(${bot})`);
  ctx.save(); ctx.shadowColor = `rgb(${top})`; ctx.shadowBlur = h * 0.08; ctx.fillStyle = gr; ctx.fillRect(x, y, w, h); ctx.restore();
  return { x, y, w, h };
}
// Texte sur une ligne, compressé en largeur s'il est trop long (comme sur les vraies cartes)
function fitLine(ctx, txt, x, y, maxW, font, align = 'left') {
  ctx.font = font; let w = ctx.measureText(txt).width;
  // au-delà d'une compression de 30 %, on réduit la taille plutôt que d'écraser les lettres
  const m = font.match(/([\d.]+)px/); if (m && maxW / w < 0.7) { const sz = +m[1] * (maxW / w) / 0.7; ctx.font = font.replace(m[0], sz + 'px'); w = ctx.measureText(txt).width; }
  const k = Math.min(1, maxW / w);
  ctx.save(); ctx.translate(align === 'right' ? x + maxW : x, y); ctx.scale(k, 1); ctx.textAlign = align; ctx.fillText(txt, 0, 0); ctx.restore();
}
function wrap(ctx, txt, maxW) {
  const out = [];
  for (const para of txt.split(/\n+/)) {
    let line = '';
    for (const word of para.split(/\s+/)) { const t = line ? line + ' ' + word : word; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = word; } else line = t; }
    if (line) out.push(line);
  }
  return out;
}
// Effet : la plus grande taille de police qui tient dans la boîte, lignes justifiées
function drawDesc(ctx, txt, x, y, w, h, italic, H) {
  let size = H * 0.022, lines, lh;
  for (; size > H * 0.0105; size *= 0.94) {
    ctx.font = `${italic ? 'italic ' : ''}${size}px Georgia, "Times New Roman", serif`; lh = size * 1.13;
    lines = wrap(ctx, txt, w); if (lines.length * lh <= h) break;
  }
  ctx.textBaseline = 'top';
  lines.forEach((ln, i) => {
    const words = ln.split(' '); const last = i === lines.length - 1 || words.length < 2;
    if (last) { ctx.fillText(ln, x, y + i * lh); return; }
    const sp = (w - ctx.measureText(words.join('')).width) / (words.length - 1);
    if (sp > size * 1.4) { ctx.fillText(ln, x, y + i * lh); return; }
    let cx = x; words.forEach(wd => { ctx.fillText(wd, cx, y + i * lh); cx += ctx.measureText(wd).width + sp; });
  });
}

async function build(id, sz, ext, nf = '') {
  await ensure([id]); const c = S.cards.get(Number(id)); made.set(id + '|' + sz, c?.desc);
  const src = `/card-img/${sz === 's' ? 'small' : 'big'}/${id}.jpg`;
  const im = await loadImg(src);
  if (!c || !c.name) return src;
  try { await document.fonts.load('700 20px Cinzel'); } catch (e) {}
  const scale = W_OF[sz] / im.naturalWidth;
  const W = Math.round(im.naturalWidth * scale), H = Math.round(im.naturalHeight * scale);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d', { willReadFrequently: true }); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, 0, 0, W, H);
  const k = kind(c); const fr = (c.frameType || '').replace('_pendulum', '');
  // Nom
  const n = patch(ctx, W, H, G.name);
  ctx.fillStyle = WHITE_NAME.test(fr) || k !== 'monster' ? '#f4f0e6' : '#141414'; ctx.textBaseline = 'middle';
  if (ctx.fillStyle === '#f4f0e6') { ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = H * 0.003; }
  if (nf) { // lettres en feuille métallique : argent (Rare, Secret…) ou or (Ultra, Ultimate…)
    const g = ctx.createLinearGradient(n.x, n.y, n.x + n.w * .6, n.y + n.h);
    (nf === 'g' ? ['#ffe9a0', '#b8780f', '#ffd36a', '#7a4a06', '#f2c14e'] : ['#ffffff', '#9aa4b0', '#f4f8ff', '#6f7a88', '#e9eef6']).forEach((c, i, A) => g.addColorStop(i / (A.length - 1), c));
    ctx.fillStyle = g; ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = H * 0.004; ctx.shadowOffsetY = H * 0.0015; }
  fitLine(ctx, c.name, n.x + W * 0.012, n.y + n.h * 0.54, n.w - W * 0.03, `700 ${H * 0.048}px Cinzel, Georgia, serif`);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  // Magie / Piège : « [CARTE MAGIE …] »
  if (k !== 'monster') {
    const s = patch(ctx, W, H, G.st);
    const lab = `[${k === 'spell' ? 'CARTE MAGIE' : 'CARTE PIÈGE'}${ST_FR[c.race] ? ' ' + ST_FR[c.race] : ''}]`;
    ctx.fillStyle = '#141414'; ctx.textBaseline = 'middle';
    fitLine(ctx, lab, s.x, s.y + s.h * 0.55, s.w - W * 0.01, `700 ${H * 0.03}px Cinzel, Georgia, serif`, 'right');
  }
  // Type et effet
  const t0 = patch(ctx, W, H, k === 'monster' ? G.text : G.textST);
  const px = W * 0.018, py = H * 0.006; // marge intérieure : le texte ne touche plus le cadre
  const t = { x: t0.x + px, y: t0.y + py, w: t0.w - 2 * px, h: t0.h - 2 * py };
  ctx.fillStyle = '#141414'; let ty = t.y;
  if (k === 'monster') {
    ctx.textBaseline = 'top';
    fitLine(ctx, `[${typeLine(c).toUpperCase()}]`, t.x, ty, t.w, `700 ${H * 0.022}px Cinzel, Georgia, serif`);
    ty += H * 0.027;
  }
  drawDesc(ctx, c.desc || '', t.x, ty, t.w, t.y + t.h - ty, fr === 'normal', H);
  if (ext) await extend(ctx, W, H, id, c, k);
  const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', sz === 's' ? 0.82 : 0.9));
  cv.width = cv.height = 0; // libère la mémoire du dessin tout de suite (iPhone)
  return blob ? URL.createObjectURL(blob) : src;
}
// au plus 2 cartes fabriquées en même temps
let running = 0; const waiting = [];
const slot = () => running < 2 ? (running++, Promise.resolve()) : new Promise(r => waiting.push(r));
const free = () => { const n = waiting.shift(); if (n) n(); else running--; };
export function frCard(id, sz = 'b', nf = '') {
  id = Number(id); const key = id + '|' + sz + nf; // id négatif = illustration étendue de la carte -id ; nf = nom en or (g) ou argent (s)
  if (done.has(key)) return Promise.resolve(done.get(key));
  if (!busy.has(key)) busy.set(key, slot().then(() => build(Math.abs(id), sz, id < 0, nf)).finally(free).then(u => { done.set(key, u); busy.delete(key); return u; }).catch(() => { busy.delete(key); return 'img/hero.webp'; }));
  return busy.get(key);
}
export const frCardReady = (id, sz = 'b', nf = '') => done.get(Number(id) + '|' + sz + nf);
// image d'une illustration (plateau, boosters) : un id négatif = illustration étendue, fabriquée ici puis gardée
export function artSrc(a, big) { a = Number(a); if (a >= 0) return `/card-img/${big ? 'big' : 'small'}/${a}.jpg`;
  const u = frCardReady(a, big ? 'b' : 's'); if (u) return u; frCard(a, big ? 'b' : 's'); return `/card-img/${big ? 'big' : 'small'}/${-a}.jpg`; }

// ---- Illustration étendue maison : l'illustration couvre la carte jusqu'à la zone de texte (bords gauche / droit rognés,
// jamais étirée) ; nom, attribut, étoiles et texte restent lisibles par-dessus ----
const E = { tb: 0.734, plate: [0.059, 0.038, 0.944, 0.113], attr: [0.884, 0.0776, 0.047], stars: [0.22, 0.119, 0.926, 0.166], box: [0.044, 0.736, 0.956, 0.953] };
async function extend(ctx, W, H, id, c, k) {
  const R = ([x1, y1, x2, y2]) => [Math.round(x1 * W), Math.round(y1 * H), Math.round((x2 - x1) * W), Math.round((y2 - y1) * H)];
  const cut = r => { const [x, y, w, h] = R(r), cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(ctx.canvas, x, y, w, h, 0, 0, w, h); return cv; };
  const box = cut(E.box), [ax, ay, ar] = [E.attr[0] * W, E.attr[1] * H, E.attr[2] * W];
  const attr = document.createElement('canvas'); attr.width = attr.height = Math.ceil(ar * 2); attr.getContext('2d').drawImage(ctx.canvas, ax - ar, ay - ar, ar * 2, ar * 2, 0, 0, ar * 2, ar * 2);
  let stars = null;
  if (k === 'monster') { stars = cut(E.stars); const sc = stars.getContext('2d'), d = sc.getImageData(0, 0, stars.width, stars.height), p = d.data;
    const med = [0, 1, 2].map(o => { const v = []; for (let i = o; i < p.length; i += 16) v.push(p[i]); v.sort((a, b) => a - b); return v[v.length >> 1]; });
    for (let i = 0; i < p.length; i += 4) { const dd = Math.hypot(p[i] - med[0], p[i + 1] - med[1], p[i + 2] - med[2]); p[i + 3] = Math.max(0, Math.min(255, (dd - 55) * 6)); } // on ne garde que les étoiles
    sc.putImageData(d, 0, 0); }
  const art = await loadImg(`/card-img/art/${id}.jpg`), TB = E.tb * H;
  ctx.fillStyle = '#0e0c12'; ctx.fillRect(0, 0, W, H);
  const s = TB / art.naturalHeight, dw = art.naturalWidth * s; ctx.drawImage(art, (W - dw) / 2, 0, dw, TB);
  let g = ctx.createLinearGradient(0, TB - H * 0.14, 0, TB); g.addColorStop(0, 'rgba(14,12,18,0)'); g.addColorStop(1, 'rgba(14,12,18,1)'); ctx.fillStyle = g; ctx.fillRect(0, TB - H * 0.14, W, H * 0.14 + 1);
  g = ctx.createLinearGradient(0, 0, 0, H * 0.17); g.addColorStop(0, 'rgba(0,0,0,.59)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * 0.17);
  const [px, py, pw, ph] = R(E.plate); ctx.fillStyle = 'rgba(10,10,14,.47)'; ctx.fillRect(px, py, pw, ph);
  const [nx, ny, nw, nh] = R(G.name); ctx.fillStyle = '#f5f0e4'; ctx.textBaseline = 'middle'; ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = H * 0.006;
  fitLine(ctx, c.name, nx + W * 0.012, ny + nh * 0.54, nw - W * 0.03, `700 ${H * 0.048}px Cinzel, Georgia, serif`); ctx.shadowBlur = 0;
  ctx.save(); ctx.beginPath(); ctx.arc(ax, ay, ar * 0.95, 0, 7); ctx.clip(); ctx.drawImage(attr, ax - ar, ay - ar); ctx.restore();
  if (stars) { const [sx, sy] = R(E.stars); ctx.drawImage(stars, sx, sy); }
  else { const [sx, sy, sw, sh] = R(G.st), lab = `[${k === 'spell' ? 'CARTE MAGIE' : 'CARTE PIÈGE'}${ST_FR[c.race] ? ' ' + ST_FR[c.race] : ''}]`;
    ctx.font = `700 ${H * 0.03}px Cinzel, Georgia, serif`; const lw = Math.min(sw, ctx.measureText(lab).width + W * 0.04);
    ctx.fillStyle = 'rgba(235,235,225,.82)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(sx + sw - lw, sy, lw, sh, H * 0.01) : ctx.rect(sx + sw - lw, sy, lw, sh); ctx.fill();
    ctx.fillStyle = '#141414'; fitLine(ctx, lab, sx, sy + sh * 0.55, sw - W * 0.02, `700 ${H * 0.03}px Cinzel, Georgia, serif`, 'right'); }
  const [bx, by] = R(E.box); ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = H * 0.012; ctx.fillStyle = '#000'; ctx.fillRect(bx, by, box.width, box.height); ctx.shadowBlur = 0; ctx.drawImage(box, bx, by);
  ctx.lineWidth = Math.max(2, W * 0.0045); ctx.strokeStyle = '#cda55a'; ctx.strokeRect(ctx.lineWidth / 2 + 1, ctx.lineWidth / 2 + 1, W - ctx.lineWidth - 2, H - ctx.lineWidth - 2);
  box.width = attr.width = 0; if (stars) stars.width = 0;
}

// Remplit toutes les <img data-yc="id"> présentes dans la page
// seulement les cartes visibles (ou presque) : une collection de centaines de cartes ne se fabrique pas d'un coup
const fill = el => { if (el.dataset.ok) return; el.dataset.ok = '1'; frCard(el.dataset.yc, el.dataset.ys || 'b', el.dataset.yn || '').then(u => { el.src = u; el.classList.add('in'); }); };
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); fill(e.target); } }), { rootMargin: '400px' }) : null;
const watched = new Set();
export function hydrate(root = document) {
  for (const el of watched) if (!el.isConnected || el.dataset.ok) { io.unobserve(el); watched.delete(el); } // écrans quittés : on lâche leurs cartes
  root.querySelectorAll('img[data-yc]:not([data-ok]):not([data-io])').forEach(el => { if (io) { el.dataset.io = '1'; watched.add(el); io.observe(el); } else fill(el); });
}
