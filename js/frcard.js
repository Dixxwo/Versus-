// Carte officielle en français : on part de la vraie image de la carte (cadre, attribut,
// niveau, illustration) et on remplace le nom, le type et l'effet anglais par le texte français.
import { S } from './core.js';
import { ensure, kind, typeLine } from './cards.js';

const done = new Map();   // id -> URL de l'image française
const busy = new Map();   // id -> Promise
const made = new Map();   // id -> texte utilisé pour fabriquer l'image
// Le français d'une carte est arrivé après coup : on refait son image et on remplace celles déjà affichées
addEventListener('cards-loaded', () => {
  for (const [id, d] of made) { const c = S.cards.get(id); if (c && c.desc !== d) { done.delete(id); made.delete(id);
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

async function build(id) {
  await ensure([id]); const c = S.cards.get(Number(id)); made.set(Number(id), c?.desc);
  const im = await loadImg(`/card-img/big/${id}.jpg`);
  if (!c || !c.name) return `/card-img/big/${id}.jpg`;
  try { await document.fonts.load('700 20px Cinzel'); } catch (e) {}
  const scale = Math.max(1, 860 / im.naturalWidth);
  const W = Math.round(im.naturalWidth * scale), H = Math.round(im.naturalHeight * scale);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d', { willReadFrequently: true }); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, 0, 0, W, H);
  const k = kind(c); const fr = (c.frameType || '').replace('_pendulum', '');
  // Nom
  const n = patch(ctx, W, H, G.name);
  ctx.fillStyle = WHITE_NAME.test(fr) || k !== 'monster' ? '#f4f0e6' : '#141414'; ctx.textBaseline = 'middle';
  if (ctx.fillStyle === '#f4f0e6') { ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = H * 0.003; }
  fitLine(ctx, c.name, n.x + W * 0.012, n.y + n.h * 0.54, n.w - W * 0.03, `700 ${H * 0.048}px Cinzel, Georgia, serif`);
  ctx.shadowBlur = 0;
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
  const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.9));
  return blob ? URL.createObjectURL(blob) : `/card-img/big/${id}.jpg`;
}

export function frCard(id) {
  id = Number(id);
  if (done.has(id)) return Promise.resolve(done.get(id));
  if (!busy.has(id)) busy.set(id, build(id).then(u => { done.set(id, u); busy.delete(id); return u; }).catch(() => { busy.delete(id); return 'img/hero.webp'; }));
  return busy.get(id);
}
export const frCardReady = id => done.get(Number(id));

// Remplit toutes les <img data-yc="id"> présentes dans la page
export function hydrate(root = document) {
  root.querySelectorAll('img[data-yc]:not([data-ok])').forEach(el => {
    el.dataset.ok = '1'; const id = el.dataset.yc;
    frCard(id).then(u => { el.src = u; el.classList.add('in'); });
  });
}
