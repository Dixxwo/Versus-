// Animations du plateau : le moteur décide, les animations racontent.
// 1) collect() traduit les messages du moteur en événements simples (sans jamais révéler une carte cachée au joueur qui regarde)
// 2) capture() note où se trouvaient les cartes AVANT que le plateau soit redessiné
// 3) play() fait voler des copies des cartes dans un calque au-dessus du plateau, puis rend la main au duel
import { S } from '../core.js';
import { artImg } from '../booster.js';
import { summonFx } from '../cosfx.js';
import { play as sfx } from '../audio.js';
import * as b3 from './b3d.js';

const LOC = { DECK: 1, HAND: 2, MZONE: 4, SZONE: 8, GRAVE: 16, REMOVED: 32, EXTRA: 64 };
const FACEDOWN = 10, DEFENSE = 12;
const R = { BATTLE_: 0x20, DESTROY: 0x1, RELEASE: 0x2, MATERIAL: 0x8, SUMMON: 0x10, BATTLE: 0x20, SPSUMMON: 0x800, FUSION: 0x40000, SYNCHRO: 0x80000, RITUAL: 0x100000, XYZ: 0x200000, LINK: 0x10000000 };
const T = { MOVE: 50, POS_CHANGE: 53, SET: 54, SUMMONING: 60, SPSUMMONING: 62, FLIPSUMMONING: 64, CHAINING: 70, DRAW: 90, ATTACK: 110, CONFIRM_CARDS: 31, SHUFFLE_DECK: 32, SHUFFLE_HAND: 33, SHUFFLE_EXTRA: 39, BECOME_TARGET: 83 };
const key = (c, l, s) => c + ':' + l + ':' + s;
const rm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const isField = l => l === LOC.MZONE || l === LOC.SZONE;
const frame = code => String(S.cards.get(+code)?.frameType || '');

// la carte est-elle visible pour ce joueur à son arrivée ?
function seen(m, v) {
  const to = m.to, from = m.from;
  const wasPublic = from.location === LOC.GRAVE || (from.location === LOC.REMOVED && !(from.position & FACEDOWN)) || (isField(from.location) && !(from.position & FACEDOWN));
  if (to.location === LOC.GRAVE) return true;
  if (to.location === LOC.REMOVED || isField(to.location)) return !(to.position & FACEDOWN) || to.controller === v;
  if (to.location === LOC.EXTRA && !(to.position & FACEDOWN)) return true;
  return wasPublic || to.controller === v; // main, Deck, Extra Deck face cachée
}

// la carte était-elle visible pour ce joueur à son départ ?
function seenFrom(m, v) { const f = m.from; if (f.location === LOC.HAND || f.location === LOC.DECK) return f.controller === v; if (isField(f.location) || f.location === LOC.REMOVED || f.location === LOC.EXTRA) return !(f.position & FACEDOWN) || f.controller === v; return true; }
// carte visible qui revient du Cimetière ou des bannis dans une main
const back = it => it.k === 'move' && !!it.code && it.to[1] === LOC.HAND && (it.from[1] === LOC.GRAVE || it.from[1] === LOC.REMOVED);
// messages du moteur -> événements d'animation pour le joueur v
export function collect(events, v) {
  const out = [];
  // d'abord : où va chaque monstre invoqué depuis l'Extra Deck ou par Rituel (pour faire converger ses matériaux)
  const summonAt = [];
  events.forEach((m, i) => { if (m.type === T.MOVE && m.to && m.to.location === LOC.MZONE && m.to.overlay_sequence == null && (m.from.location === LOC.EXTRA || /ritual/.test(frame(m.card)))) summonAt.push([i, key(m.to.controller, LOC.MZONE, m.to.sequence)]); });
  const out0 = out; const push = out0.push.bind(out0); let cur_i = 0; out.push = (...a) => push(...a.map(x => (x.i = cur_i, x)));
  events.forEach((m, i) => {
    cur_i = i;
    if (m.type === T.DRAW) out.push({ k: 'draw', p: m.player, codes: m.player === v ? m.drawn.map(d => d.code) : m.drawn.map(() => 0) });
    else if (m.type === T.MOVE && m.from && m.to) {
      const f = m.from, t = m.to; if (!f.location && !t.location) return;
      const ov = t.overlay_sequence != null; const fromOv = f.overlay_sequence != null;
      const code = seen(m, v) ? m.card : 0;
      const it = { k: 'move', code, from: [f.controller, f.location, fromOv ? -1 : f.sequence], to: [t.controller, t.location, t.sequence], down: !!(t.position & FACEDOWN), def: t.location === LOC.MZONE && !!(t.position & DEFENSE), fdown: isField(f.location) && !!(f.position & FACEDOWN), fdef: f.location === LOC.MZONE && !!(f.position & DEFENSE) }; if (fromOv) it.host = key(f.controller, LOC.MZONE, f.sequence);
      if (it.fdown && !seenFrom(m, v)) it.fcode = 0; else it.fcode = m.card;
      if (m.reason & R.DESTROY) it.destroy = 1; if (m.reason & R.BATTLE_) it.battle = 1;
      if (ov) it.to = [t.controller, LOC.MZONE, t.sequence], it.overlay = 1;
      if (m.reason & R.MATERIAL || (m.reason & R.RELEASE && (m.reason & R.SUMMON || m.reason & R.SPSUMMON))) {
        const s = summonAt.find(([j]) => j > i); if (s) it.conv = s[1]; else if (m.reason & R.RELEASE) it.tribute = 1;
      }
      if (t.location === LOC.MZONE && !ov) {
        const fr = frame(m.card);
        it.sum = f.location === LOC.EXTRA ? (/fusion/.test(fr) ? 'fusion' : /synchro/.test(fr) ? 'synchro' : /xyz/.test(fr) ? 'xyz' : /link/.test(fr) ? 'link' : 'special')
          : /ritual/.test(fr) && f.location === LOC.HAND && (m.reason & R.SPSUMMON) ? 'ritual'
          : (m.reason & R.SPSUMMON) || f.location !== LOC.HAND ? 'special' : it.down ? 'set' : 'normal';
      } else if (t.location === LOC.SZONE && f.location === LOC.HAND) it.sum = it.down ? 'set' : 'spell';
      out.push(it);
    }
    else if (m.type === T.POS_CHANGE && isField(m.location)) {
      const k = key(m.controller, m.location, m.sequence);
      if ((m.prev_position & FACEDOWN) && !(m.position & FACEDOWN)) out.push({ k: 'flip', at: k });
      else if (!(m.prev_position & FACEDOWN) && (m.position & FACEDOWN)) out.push({ k: 'pos', at: k, def: m.location === LOC.MZONE && !!(m.position & DEFENSE), down: 1 });
      else if (m.location === LOC.MZONE && !!(m.prev_position & DEFENSE) !== !!(m.position & DEFENSE)) out.push({ k: 'pos', at: k, def: !!(m.position & DEFENSE) });
    }
    else if (m.type === T.FLIPSUMMONING && isField(m.location)) out.push({ k: 'flip', at: key(m.controller, m.location, m.sequence) });
    else if (m.type === T.CHAINING) out.push({ k: 'act', at: key(m.controller, m.location, m.sequence), loc: m.location, hand: m.location === LOC.HAND, code: m.code, p: m.controller, n: m.chain_size || 1 });
    else if (m.type === T.BECOME_TARGET) out.push({ k: 'tgt', keys: (m.cards || []).map(c => key(c.controller, c.location, c.sequence)), codes: (m.cards || []).map(c => c._down && c.controller !== v ? 0 : c._code || 0), owns: (m.cards || []).map(c => c._own) });
    else if (m.type === T.ATTACK) { const a = m.card, d = m.target; out.push({ k: 'atk', from: key(a.controller, LOC.MZONE, a.sequence), to: d ? key(d.controller, LOC.MZONE, d.sequence) : null, side: a.controller }); }
    else if (m.type === T.CONFIRM_CARDS && m.cards?.length) { // carte cherchée : on la montre d'abord, puis elle vient se ranger dans la main (et la main est mélangée)
      let i = out.length; while (i && out[i - 1].k === 'move' && out[i - 1].to[1] === LOC.HAND && m.cards.some(c => c.code === out[i - 1].code)) i--;
      if (i < out.length && out.slice(i).every(back)) return; // elle sort du Cimetière ou des bannis : sa propre scène la montre déjà
      out.splice(i, 0, { k: 'reveal', codes: m.cards.map(c => c.code).slice(0, 5) }); }
    else if (m.type === T.SHUFFLE_HAND) { if (!out.some(x => x.k === 'hshuf' && x.p === m.player)) out.push({ k: 'hshuf', p: m.player }); }
    else if (m.type === T.SHUFFLE_DECK) out.push({ k: 'shuffle', pile: m.player + ':' + LOC.DECK });
    else if (m.type === 93) out.push({ k: 'sfx', id: 'card_equip' });
    else if (m.type === 112) out.push({ k: 'sfx', id: 'atk_negate' });
    else if (m.type === T.SHUFFLE_EXTRA) out.push({ k: 'shuffle', pile: m.player + ':' + LOC.EXTRA });
  });
  return [...out]; // tableau neuf : le marquage automatique des index ne doit pas toucher aux scènes ajoutées ensuite
}

// cartes qui viennent d'être piochées, dans ma main ou celle de mon coéquipier (2 contre 2) : les dernières qui portent ces codes
function drawnEls(root, codes) {
  const all = [...root.querySelectorAll('[data-hi]')]; if (!all.length || codes.some(c => !c)) return [...root.querySelectorAll('.shand .hcd')].slice(-codes.length);
  const used = new Set(); const out = codes.map(c => { for (let i = all.length - 1; i >= 0; i--) if (!used.has(i) && +all[i].dataset.code === c) { used.add(i); return all[i]; } return null; }).filter(Boolean);
  return out.length ? out : [...root.querySelectorAll('.shand .hcd')].slice(-codes.length);
}
// dos de cartes piochées par un adversaire (2 contre 2 : dans la main du duelliste qui a pioché)
function oppDrawn(root, it) { const e = animHooks.drawn && animHooks.drawn(root, it); return e || [...root.querySelectorAll('.ohand i')].slice(-it.codes.length); }
const myDrawn = (root, it) => (animHooks.drawn && animHooks.drawn(root, it)) || drawnEls(root, it.codes);
// élément qui représente un emplacement à l'écran
export const animHooks = {};
function spot(root, me, c, l, s, own) {
  if (isField(l)) return zoneOf(root, key(c, l, s));
  if (l !== LOC.HAND && animHooks.pile) { const e = animHooks.pile(root, c, l, s, own); if (e) return e; }
  if (l === LOC.HAND && animHooks.hand) { const e = animHooks.hand(root, c, s, own); if (e) return e; }
  if (l === LOC.HAND) return c === me ? (s >= 0 && (root.querySelector(`[data-hi="${s}"]`) || root.querySelectorAll('.shand .hcd')[s])) || root.querySelector('.shand') : (s >= 0 && root.querySelectorAll('.ohand i')[s]) || root.querySelector('.ohand');
  return root.querySelector(`[data-pile="${c}:${l}"]`);
}
// contrôle automatique (tests) : d'où part et où arrive chaque animation
const desc = el => el && { mini: el.classList?.contains('tmini') || undefined, pile: el.closest('[data-pile]')?.dataset.pile, own: el.closest('[data-own]')?.dataset.own, zone: el.closest('[data-zone]')?.dataset.zone, oh: el.dataset?.oh, hi: el.dataset?.hi, tb: el.closest('[data-tb]')?.dataset.tb };
function trace(it, a, el) { if (!globalThis.__animTrace) return; const sel = globalThis.__animFrom?.get(it); globalThis.__animTrace.push({ k: it.k, p: it.p, own: it.own, from: it.from, to: it.to, src: sel, dst: desc(el), dbg: !el && it.k === 'draw' ? [...document.querySelectorAll(`[data-hx^="${it.p}:"]`)].map(e => e.dataset.hx + '/' + e.dataset.own + '/' + Math.round(e.getBoundingClientRect().width)).join(' ') + ' tv=' + document.querySelector('[data-tb].cur')?.dataset.tb : undefined }); }
// place exacte d'une carte en main (taille réelle et inclinaison de l'éventail), pour que la carte volante s'y pose pile
function geo(el) {
  const b = box(el); if (!b || !el.classList?.contains('hcd')) return b;
  try { const m = new DOMMatrix(getComputedStyle(el).transform); const k = Math.hypot(m.a, m.b) || 1; return { x: b.x, y: b.y, w: el.offsetWidth * k, h: el.offsetHeight * k, rot: Math.atan2(m.b, m.a) * 180 / Math.PI }; } catch (e) { return b; }
}
// taille de la vraie carte posée dans une case (pas celle de la case, plus large) : la doublure et la carte volante gardent la forme d'une carte
function cardBox(z) {
  const c = z?.querySelector('.scd'); if (!c || !c.offsetWidth) return box(z);
  const r = c.getBoundingClientRect(); let k = 1; try { const m = new DOMMatrix(getComputedStyle(c).transform); k = Math.hypot(m.a, m.b) || 1; } catch {}
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: c.offsetWidth * k, h: c.offsetHeight * k };
}
const box = el => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height } : null; };

// positions de départ, lues sur le plateau AVANT qu'il soit redessiné
// ma main avant l'arrivée d'une carte : le moteur la mélange aussitôt, mais à l'écran la carte arrive d'abord au bout de la main, puis on mélange
const HANDS = ['.shand', '.mhand'], WAS = new WeakMap(), SEAT = new WeakMap(), toMyHand = (it, me) => it?.k === 'move' && it.to[1] === LOC.HAND && it.to[0] === me;
function seatHand(list, root, me) {
  const rel = list.filter(it => WAS.has(it)); if (!rel.length) return; const was = WAS.get(rel[0]), moves = rel.filter(it => toMyHand(it, me));
  HANDS.forEach((q, h) => {
    const els = [...root.querySelectorAll(q + ' .hcd')].filter(e => e.offsetWidth), rest = [...els], order = []; if (!els.length) return;
    was[h].forEach(c => { const i = rest.findIndex(e => e.dataset.code === c); if (i >= 0) order.push(rest.splice(i, 1)[0]); });
    const free = [...rest]; moves.forEach(it => { const i = free.findIndex(e => +e.dataset.code === it.code); if (i >= 0) SEAT.set(it, free.splice(i, 1)[0]); });
    if (!rest.length || !rel.some(it => it.k === 'hshuf')) return;
    const xs = els.map(e => e.getBoundingClientRect().left); [...order, ...rest].forEach((e, j) => { const dx = xs[j] - xs[els.indexOf(e)]; e.style.translate = Math.abs(dx) > .5 ? dx + 'px 0' : '0.01px 0'; });
  });
}
export function capture(list, root, me) {
  if (list.some(it => toMyHand(it, me))) { const was = HANDS.map(q => [...root.querySelectorAll(q + ' .hcd')].map(e => e.dataset.code)); list.forEach(it => { if (toMyHand(it, me) || it.k === 'hshuf' && it.p === me) WAS.set(it, was); }); }
  return list.map(it => {
    if (globalThis.__animTrace) { (globalThis.__animFrom ||= new WeakMap()).set(it, desc(it.k === 'move' ? (it.from[2] < 0 ? null : spot(root, me, ...it.from, it.own)) : it.k === 'draw' ? spot(root, me, it.p, LOC.DECK, -1, it.own) : null)); }
    if (it.k === 'move') { const z = it.from[2] < 0 ? root.querySelector(`[data-zone="${key(it.from[0], LOC.MZONE, 0)}"]`) : spot(root, me, ...it.from, it.own); return isField(it.from[1]) ? cardBox(z) : box(z); }
    if (it.k === 'draw') return box(spot(root, me, it.p, LOC.DECK, -1, it.own));
    if (it.k === 'act' && !it.hand) return { flip: !!root.querySelector(`[data-zone="${it.at}"] .scd`)?.classList.contains('down') }; // carte posée qui se révèle
    if (it.k === 'act' && it.hand) return box(spot(root, me, it.p, LOC.HAND, +String(it.at).split(':')[2], it.own));
    return null;
  });
}

// le chiffre des piles suit l'animation, pas le moteur (déjà en avance) : cartes pas encore parties (src) ou pas encore arrivées (dst)
const DUE = new Map(); const isPile = l => l === LOC.DECK || l === LOC.EXTRA || l === LOC.GRAVE || l === LOC.REMOVED;
function pileCounts(root, me) {
  const diff = new Map(); const add = (c, l, own, n) => { const e = n && isPile(l) && spot(root, me, c, l, -1, own)?.querySelector(':scope > .num'); if (e) diff.set(e, (diff.get(e) || 0) + n); };
  DUE.forEach((w, it) => { if (it.k === 'draw') add(it.p, LOC.DECK, it.own, w.src); else { add(it.from[0], it.from[1], it.own, w.src); add(it.to[0], it.to[1], it.own, -w.dst); } });
  root.querySelectorAll('[data-pile] > .num').forEach(e => { const n = +(e.dataset.n ??= e.textContent); if (!isNaN(n)) e.textContent = Math.max(0, n + (diff.get(e) || 0)); });
}
const moved = (it, side, root, me) => { const w = DUE.get(it); if (w && w[side] > 0) { w[side]--; pileCounts(root, me); } };
export const release = list => list.forEach(it => DUE.delete(it));

// pendant les bandeaux de tour/phase : on cache les cartes qui vont arriver, pour ne pas les montrer avant leur animation
const STAND = new WeakMap();
export function conceal(list, root, me, pre) {
  if (pre) list.forEach(it => { if (it.k === 'draw') DUE.set(it, { src: it.codes.length, dst: 0 }); else if (it.k === 'move') DUE.set(it, { src: 1, dst: it.overlay ? 0 : 1 }); });
  pileCounts(root, me); seatHand(list, root, me);
  list.forEach((it, i) => {
    if (it.k === 'draw') (it.p === me ? myDrawn(root, it) : oppDrawn(root, it)).filter(e => !e.classList.contains('tmini')).forEach(e => { e.style.visibility = 'hidden'; });
    else if (it.k === 'move') {
      const [c, l, s] = it.to;
      if (!it.conv && !it.overlay) { const e = isField(l) ? root.querySelector(`[data-zone="${key(c, l, s)}"] .scd`) : l === LOC.HAND ? SEAT.get(it) || spot(root, me, c, l, s, it.own) : null; if (e && !e.matches('.shand, .ohand, .mhand, .tmini')) e.style.visibility = 'hidden'; }
      if (l === LOC.GRAVE || l === LOC.REMOVED) { const t = spot(root, me, c, l, s, it.own)?.querySelector(':scope > .scd'); if (t) t.style.visibility = 'hidden'; }
      // la carte reste visible à son point de départ (terrain ou main) jusqu'à son animation : pas de « doublure »
      const a = pre && pre[i]; const fl = it.from[1];
      if (a && (isField(fl) || fl === LOC.HAND) && !STAND.has(it)) {
        // toujours une vraie forme de carte : une carte en défense mesurée couchée est redressée puis tournée, sinon on retrouve sa largeur
        let w = a.w, h = a.h, rot = it.fdef; if (h / w < 1.3) { if (w / h > 1.2 && fl === LOC.MZONE) { [w, h] = [h, w]; rot = true; } else w = h / 1.45; }
        const g = ghost(it.fcode ?? it.code, w, h, it.fdown || !(it.fcode ?? it.code), getLayer(1)); g.classList.add('stand');
        g.style.transform = `translate(${a.x - w / 2}px,${a.y - h / 2}px)${rot ? ' rotate(90deg)' + (w === a.w ? ' scale(.86)' : '') : ''}`; STAND.set(it, g);
      }
    }
  });
}
const unstand = it => { const g = STAND.get(it); if (g) { g.remove(); STAND.delete(it); } };
let layer = null, under = null; const running = []; const pending = new Set(); let hurried = false;
// low : les cartes qui attendent leur tour restent sous le panneau de chaîne, comme de vraies cartes posées
function getLayer(low) { if (low) { if (!under?.isConnected) { under = document.createElement('div'); under.className = 'flyl low'; under.setAttribute('aria-hidden', 'true'); document.body.appendChild(under); } return under; } if (!layer || !layer.isConnected) { layer = document.createElement('div'); layer.className = 'flyl'; layer.setAttribute('aria-hidden', 'true'); document.body.appendChild(layer); } return layer; }
const img = (code, big) => artImg(code, big);
function ghost(code, w, h, back, lay = getLayer()) {
  const g = document.createElement('div'); g.className = 'fly'; g.style.width = w + 'px'; g.style.height = h + 'px';
  g.innerHTML = `<i class="ff">${code ? `<img src="${img(code)}" alt="" decoding="sync">` : ''}</i><i class="fb"></i>`;
  if (back || !code) g.classList.add('back'); lay.appendChild(g); return g;
}
const track = a => { running.push(a); if (hurried) a.playbackRate = 4; a.finished.catch(() => {}).then(() => { const i = running.indexOf(a); if (i >= 0) running.splice(i, 1); }); return a; };
const anim = (el, kf, o) => track(el.animate(kf, { fill: 'both', ...o }));
const hide = (el, ms) => { if (!el) return; el.style.visibility = 'hidden'; setTimeout(() => { el.style.visibility = ''; }, ms); };
const SUMC = { normal: '#f0cf7f', set: '#c9a35a', special: '#fff1c4', ritual: '#5aa9ff', fusion: '#b66bff', synchro: '#ffffff', xyz: '#8f8f9a', link: '#3d7bff', spell: '#3fd2a0' };
const colOf = it => { const c = b3.tintOf(it.code); return c ? `rgb(${c.map(v => Math.round(255 * v ** .45))})` : SUMC[it.sum] || '#f0cf7f'; }; // couleur de la carte quand elle est visible pour moi

function burst(at, color, big) {
  if (!at) return; const b = document.createElement('i'); b.className = 'burst' + (big ? ' big' : ''); b.style.left = at.x + 'px'; b.style.top = at.y + 'px'; b.style.setProperty('--c', color);
  getLayer().appendChild(b); const a = anim(b, [{ transform: 'translate(-50%,-50%) scale(.3)', opacity: .95 }, { transform: `translate(-50%,-50%) scale(${big ? 2.6 : 1.8})`, opacity: 0 }], { duration: (big ? 700 : 520) * FK, easing: 'cubic-bezier(.2,.7,.3,1)' }); a.finished.then(() => b.remove(), () => b.remove());
}

// onde de choc posée à plat sur le plateau quand une carte arrive (plus forte pour une Invocation)
function ring(at, color, big) {
  if (!at) return; const r = document.createElement('i'); r.className = 'ring3d' + (big ? ' big' : ''); r.style.left = at.x + 'px'; r.style.top = at.y + 'px'; r.style.width = r.style.height = Math.max(at.w, at.h) + 'px'; r.style.setProperty('--c', color);
  getLayer().appendChild(r); const a = anim(r, [{ transform: 'translate(-50%,-50%) scaleY(.42) scale(.35)', opacity: .9 }, { transform: `translate(-50%,-50%) scaleY(.42) scale(${big ? 2.4 : 1.6})`, opacity: 0 }], { duration: (big ? 760 : 480) * FK, easing: 'cubic-bezier(.15,.7,.3,1)' }); a.finished.then(() => r.remove(), () => r.remove());
}
// carte détruite : elle se brise en éclats qui tombent
function shatter(at, code) {
  const P = [[0,0,50,0,38,35,0,28],[50,0,100,0,100,30,62,40,38,35],[0,28,38,35,30,68,0,62],[38,35,62,40,70,70,30,68],[62,40,100,30,100,66,70,70],[0,62,30,68,42,100,0,100],[30,68,70,70,58,100,42,100],[70,70,100,66,100,100,58,100]];
  P.forEach((pt, i) => { const e = document.createElement('i'); e.className = 'shard'; e.style.width = at.w + 'px'; e.style.height = at.h + 'px'; e.style.left = (at.x - at.w / 2) + 'px'; e.style.top = (at.y - at.h / 2) + 'px';
    e.style.backgroundImage = `url(${img(code)})`; const poly = []; for (let k = 0; k < pt.length; k += 2) poly.push(pt[k] + '% ' + pt[k + 1] + '%'); e.style.clipPath = `polygon(${poly.join(',')})`;
    getLayer().appendChild(e); let cx = 0, cy = 0; for (let k = 0; k < pt.length; k += 2) { cx += pt[k]; cy += pt[k + 1]; } cx = cx / (pt.length / 2) - 50; cy = cy / (pt.length / 2) - 50;
    const dx = cx * (1.4 + Math.random()), dy = cy * 1.2 + 40 + Math.random() * 30, rz = (Math.random() - .5) * 90, rx = (Math.random() - .5) * 140;
    const an = anim(e, [{ transform: 'translate(0,0) rotate(0) rotateX(0)', opacity: 1 }, { transform: `translate(${dx * .5}px,${dy * .2 - 14}px) rotate(${rz * .5}deg) rotateX(${rx * .5}deg)`, opacity: 1, offset: .35 }, { transform: `translate(${dx}px,${dy}px) rotate(${rz}deg) rotateX(${rx}deg)`, opacity: 0 }], { duration: (720 + i * 25) * FK, easing: 'cubic-bezier(.3,.6,.5,1)' });
    an.finished.then(() => e.remove(), () => e.remove()); });
}

// quel son pour ce déplacement de carte (et à quel moment de son vol se trouve l'impact)
const IMPACT = { sum_normal: .11, sum_special: .33, sum_big: .88, sum_fusion: .98, sum_synchro: .8, sum_xyz: 1.08, sum_link: .62, sum_ritual: .65, monster_appear: .35, card_place: .09, card_gy: .25 };
function moveSfx(it) {
  const tl = it.to[1], fl = it.from[1];
  if (it.conv || it.overlay) return 'card_move';
  const c = S.cards.get(+it.code); const big = c && ((c.level || 0) >= 7 || (c.atk || 0) >= 2500);
  if (it.sum) {
    if (it.sum === 'set') return 'card_place'; if (it.sum === 'spell') return 'card_activate';
    if (['ritual', 'fusion', 'synchro', 'xyz', 'link'].includes(it.sum)) return 'sum_' + it.sum;
    if (it.sum === 'normal') return big ? 'sum_big' : 'sum_normal';
    return big ? 'sum_big' : (fl === LOC.GRAVE || fl === LOC.REMOVED) ? 'monster_appear' : 'sum_special';
  }
  if (tl === LOC.GRAVE) return it.destroy ? (it.battle ? 'atk_destroy' : (c && (c.atk || 0) >= 3000 ? 'destroy_epic' : 'card_destroy')) : 'card_gy';
  if (tl === LOC.REMOVED) return 'card_banish';
  if (tl === LOC.HAND) return isField(fl) ? 'card_remove' : 'card_to_hand';
  if (tl === LOC.DECK || tl === LOC.EXTRA) return isField(fl) ? 'card_remove' : 'card_to_deck';
  return 'card_move';
}
// sons quand les animations sont réduites (réglage du téléphone) : les sons restent
function soundOnly(it) {
  if (it.k === 'draw') sfx('card_draw'); else if (it.k === 'move') { const e = moveSfx(it); if (e) sfx(e); }
  else if (it.k === 'act') { const fr = frame(it.code); sfx(/spell/.test(fr) ? 'act_spell' : /trap/.test(fr) ? 'act_trap' : 'act_effect'); }
  else if (it.k === 'atk') sfx(it.to ? 'atk_clash' : 'atk_direct'); else if (it.k === 'reveal') sfx('card_reveal'); else if (it.k === 'shuffle') sfx('card_shuffle');
  else if (it.k === 'flip') sfx('card_flip_up'); else if (it.k === 'pos') sfx(it.down ? 'card_flip_down' : 'card_move');
}
// un vol de carte : départ a, arrivée b, avec un arc vers le haut (la carte se soulève)
let FK = 1; // durée des vols et des petits mouvements : suit la vitesse du duel
// petite pulsation d'une pile ou d'une main : on voit d'où part et où arrive la carte
function pulse(el, k = 1.08, ms = 280) { if (!el || el.classList.contains('tmini') && k > 1.1) return; const t0 = getComputedStyle(el).transform, base = t0 && t0 !== 'none' ? ' ' + t0 : ''; anim(el, [{ transform: base || 'none' }, { transform: `translateY(-3px) scale(${k})${base}`, offset: .4 }, { transform: base || 'none' }], { duration: ms * FK, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'none' }); }
function fly(a, b, o) {
  if (!a || !b) return 0;
  if (b.w && b.h / b.w < 1.3) { const cw = Math.min(b.w, b.h / 1.45 * 1.25); b = { ...b, w: cw, h: cw * 1.45 }; } // toujours la forme d'une carte, jamais écrasée
  const g = ghost(o.code, b.w, b.h, o.back);
  const s0 = Math.max(.5, Math.min(1.6, a.w / b.w)), lift = o.lift ?? 1.25, dur = (o.dur || 620) * FK, rot = o.rot || 0;
  const flipFrom = o.flip ? 'rotateY(180deg)' : '', flipTo = o.flip ? 'rotateY(0deg)' : '';
  const x0 = a.x - b.w / 2, y0 = a.y - b.h / 2, x1 = b.x - b.w / 2, y1 = b.y - b.h / 2;
  const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 26 * lift;
  const kf = [];
  if (o.destroy) kf.push({ transform: `translate(${x0}px,${y0}px) scale(${s0})`, offset: 0 }, { transform: `translate(${x0 - 3}px,${y0}px) scale(${s0}) rotate(-3deg)`, offset: .08 }, { transform: `translate(${x0 + 3}px,${y0}px) scale(${s0}) rotate(3deg)`, offset: .16 }, { transform: `translate(${x0}px,${y0}px) scale(${s0})`, offset: .24 });
  else kf.push({ transform: `translate(${x0}px,${y0}px) scale(${s0}) rotate(${o.fromRot || 0}deg) ${flipFrom}`, offset: 0 });
  // vraie courbe : la carte passe par le sommet sans faire d'angle (mêmes départ, sommet, arrivée et durée)
  const s1 = o.shrink ?? 1, r0 = o.destroy ? 0 : o.fromRot || 0, t0 = o.destroy ? .24 : 0, top = o.destroy ? .6 : o.flip ? .55 : .5, arc = (p, m, q, u) => p + (q - p) * u + (4 * m - 2 * p - 2 * q) * u * (1 - u), N = 12;
  for (let i = 1; i < N; i++) { const u = i / N, f = u < .5 ? t0 + (top - t0) * u * 2 : top + (1 - top) * (u * 2 - 1); kf.push({ transform: `translate(${arc(x0, mx, x1, u)}px,${arc(y0, my, y1, u)}px) scale(${arc(s0, lift, s1, u)}) rotate(${r0 + (rot - r0) * u}deg)${o.flip ? ` rotateY(${180 * (1 - Math.min(1, Math.max(0, (u - .2) / .3)))}deg)` : ''}`, offset: f }); }
  kf.push({ transform: `translate(${x1}px,${y1}px) scale(${s1}) rotate(${rot}deg) ${flipTo}`, opacity: o.fade ? 0 : 1, offset: 1 });
  const an = anim(g, kf, { duration: dur, delay: o.delay || 0, easing: 'cubic-bezier(.33,.7,.24,1)' });
  // ombre sur le plateau : elle suit la carte au sol, s'élargit et pâlit quand la carte monte (impression de hauteur réelle)
  if (!o.noShadow) { const sh = document.createElement('i'); sh.className = 'fshadow'; sh.style.width = b.w + 'px'; sh.style.height = b.h + 'px'; getLayer().insertBefore(sh, g);
    const gx = (x0 + x1) / 2, gy = (y0 + y1) / 2 + 18 * lift;
    const sa = anim(sh, [{ transform: `translate(${x0}px,${y0 + 4}px) scale(${s0})`, opacity: 0 }, { transform: `translate(${gx}px,${gy}px) scale(${lift * 1.05})`, opacity: .55, offset: o.destroy ? .6 : .5 }, { transform: `translate(${x1}px,${y1 + 3}px) scale(${s1})`, opacity: o.fade ? 0 : .35, offset: .95 }, { transform: `translate(${x1}px,${y1 + 3}px) scale(${s1})`, opacity: 0 }], { duration: dur, delay: o.delay || 0, easing: 'cubic-bezier(.33,.7,.24,1)' });
    sa.finished.then(() => sh.remove(), () => sh.remove()); }
  if (o.destroy && o.code) setTimeout(() => shatter({ x: a.x, y: a.y, w: b.w * s0, h: b.h * s0 }, o.code), (o.delay || 0) + dur * .24);
  if (o.destroy) { const fl = document.createElement('i'); fl.className = 'flash-red'; g.appendChild(fl); }
  if (o.banish) g.classList.add('banish');
  an.finished.then(() => g.remove(), () => g.remove());
  return (o.delay || 0) + dur;
}

// Master Duel (paysage 1v1) : flèche d'attaque et gros chiffre de dégâts
const mdLand = root => !root.classList.contains('tagm') && matchMedia('(orientation:landscape)').matches;
function atkArrow(r1, r2, mine) {
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'mdarrow'); svg.setAttribute('aria-hidden', 'true');
  const x1 = r1.left + r1.width / 2, y1 = r1.top + r1.height / 2, x2 = r2.left + r2.width / 2, y2 = r2.top + r2.height / 2, a = Math.atan2(y2 - y1, x2 - x1);
  const ex = x2 - Math.cos(a) * 16, ey = y2 - Math.sin(a) * 16, col = mine ? '#7fb8ff' : '#ff7a8a', P = d => `${x2 - Math.cos(a + d) * 24},${y2 - Math.sin(a + d) * 24}`;
  svg.innerHTML = `<defs><linearGradient id="mdag" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${col}" stop-opacity=".15"/><stop offset=".6" stop-color="${col}"/><stop offset="1" stop-color="#fff3c4"/></linearGradient></defs><path d="M${x1},${y1} L${ex},${ey}" stroke="url(#mdag)" stroke-width="7" stroke-linecap="round" fill="none" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" style="filter:drop-shadow(0 0 6px ${col})"/><polygon points="${x2},${y2} ${P(.45)} ${P(-.45)}" fill="#fff3c4" opacity="0" style="filter:drop-shadow(0 0 6px ${col})"/>`;
  document.body.appendChild(svg); const p = svg.querySelector('path'), h = svg.querySelector('polygon');
  if (rm()) { p.setAttribute('stroke-dashoffset', '0'); h.setAttribute('opacity', '1'); }
  else { p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 260, easing: 'ease-out', fill: 'forwards' }); h.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, delay: 200, fill: 'forwards' }); }
  setTimeout(() => { const f = svg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }); f.finished.then(() => svg.remove(), () => svg.remove()); }, 950);
}
function dmgPop(n, from, to, mine) {
  const el = document.createElement('div'); el.className = 'mddmg ' + (mine ? 'me' : 'op'); el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<b>-${n}</b><span>LP ${from} → <em>${to}</em></span>`; document.body.appendChild(el);
  if (!rm()) el.animate([{ transform: 'translate(-50%,-50%) scale(1.6)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .22 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: .8 }, { transform: 'translate(-50%,-62%) scale(.96)', opacity: 0 }], { duration: 1400, easing: 'ease-out', fill: 'forwards' });
  setTimeout(() => el.remove(), 1450);
}
// zone visible à l'écran (en 2 contre 2, l'autre terrain existe aussi dans la page, caché)
const seenZ = (root, k) => [...root.querySelectorAll(`[data-zone="${k}"]`)].find(e => e.offsetWidth) || null;
const hiddenZ = (root, k) => root.querySelector(`.tb:not(.cur) [data-zone="${k}"]`);
// même place sur l'autre terrain : les zones 0-6 du moteur répondent aux zones 7-13
const mirrorKey = k => { const [c, l, q] = k.split(':').map(Number); return [c, l, q < 7 ? q + 7 : q - 7].join(':'); };
function swapBoards(root, toEl) {
  const cur = root.querySelector('.tb.cur'), oth = toEl?.closest('.tb'); if (!cur || !oth || cur === oth) return () => {};
  cur.classList.remove('cur'); oth.classList.add('cur', 'xview'); root.classList.add('xswap'); const lab = document.createElement('div'); lab.className = 'xlab'; lab.textContent = '\ue000 Attaque sur l’autre terrain'; const tc = root.querySelector('.tcur')?.getBoundingClientRect(); if (tc?.width) lab.style.top = (tc.top + tc.height / 2) + 'px'; document.body.appendChild(lab);
  return () => { oth.classList.remove('cur', 'xview'); cur.classList.add('cur'); root.classList.remove('xswap'); lab.remove(); };
}
function attack(root, it, me) {
  const land = matchMedia('(orientation:landscape)').matches, tag = root.classList.contains('tagm');
  let cell = seenZ(root, it.from) || root.querySelector(`[data-zone="${it.from}"]`); if (!cell) return 0;
  const lpSel = it.side === me ? '.slp.o' : '.slp:not(.o)';
  let back = () => {}, ghost = null, extra = 0;
  if (tag && it.from && !cell.offsetWidth) {
    // l'attaquant est sur l'autre terrain
    if (it.to && hiddenZ(root, it.to)) { back = swapBoards(root, cell); cell = seenZ(root, it.from) || cell; extra = 500; }
    else { const m = seenZ(root, mirrorKey(it.from)); if (m) { ghost = cell.cloneNode(true); ghost._r = m.getBoundingClientRect(); } }
  } else if (tag && it.to && !seenZ(root, it.to) && hiddenZ(root, it.to)) {
    // l'attaquant est ici, la cible sur l'autre terrain : on suit l'attaque là-bas, avec une copie du monstre
    ghost = cell.cloneNode(true); ghost._r = cell.getBoundingClientRect(); back = swapBoards(root, hiddenZ(root, it.to)); extra = 500;
  }
  if (ghost) { const r = ghost._r; Object.assign(ghost.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', margin: 0, zIndex: 60, pointerEvents: 'none' }); ghost.classList.add('xghost'); ghost.removeAttribute('data-zone'); document.body.appendChild(ghost); }
  const mover = ghost || cell;
  let tgt = it.to ? seenZ(root, it.to) : null; if (!tgt) tgt = root.querySelector(lpSel); if (!tgt) { back(); ghost?.remove(); return 0; }
  const r1 = mover.getBoundingClientRect(), r2 = tgt.getBoundingClientRect();
  const dx = (r2.left + r2.width / 2) - (r1.left + r1.width / 2), dy = (r2.top + r2.height / 2) - (r1.top + r1.height / 2);
  if (land && !hurried) atkArrow(r1, r2, it.side === me);
  mover.style.zIndex = ghost ? 60 : 30; sfx('atk_declare'); const ac_ = S.cards.get(+(mover.querySelector('.scd')?.dataset.code || 0)); setTimeout(() => { sfx('atk_launch'); if ((ac_?.atk || 0) >= 2500) sfx('atk_energy'); }, hurried ? 70 : 270);
  const a = anim(mover, [{ transform: 'none' }, { transform: `translate(0,${dy > 0 ? -10 : 10}px) scale(1.2)`, offset: .3 }, { transform: `translate(${dx * .85}px,${dy * .85}px) scale(1.12)`, offset: .58, easing: 'cubic-bezier(.5,0,.75,0)' }, { transform: `translate(${dx * .72}px,${dy * .72}px) scale(1.08)`, offset: .66 }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'none' });
  a.finished.then(() => { mover.style.zIndex = ''; }, () => { mover.style.zIndex = ''; });
  setTimeout(() => { burst(box(tgt), '#ffb86b', true); tgt.classList.add('hitme'); sfx(it.to ? 'atk_clash' : 'atk_direct'); setTimeout(() => tgt.classList.remove('hitme'), 450); const sc = tgt.querySelector('.scd'); if (sc) anim(sc, [{ transform: 'translateX(0)' }, { transform: 'translateX(-4px) rotate(-2deg)' }, { transform: 'translateX(4px) rotate(2deg)' }, { transform: 'translateX(0)' }], { duration: 260, fill: 'none' }); }, hurried ? 130 : 520);
  if (ghost || extra) setTimeout(() => { back(); if (ghost) { const f = ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }); f.finished.then(() => ghost.remove(), () => ghost.remove()); } }, hurried ? 400 : 900 + extra);
  return 900 + extra;
}

// joue la liste ; la promesse se résout quand tout est fini (ou au plus tard après 5 s)
export function play(list, pre, root, me, speed = 1) {
  if (!list.length) return Promise.resolve();
  const reduce = rm(); let t = 0, end = 0; const sp = reduce ? 0 : speed * (hurried ? .25 : 1); FK = speed;
  // plusieurs cartes à la fois : elles partent l'une après l'autre, un peu plus serrées quand il y en a beaucoup
  const nMoves = list.filter(x => x.k === 'move' && !x.conv).length; const GAP = nMoves <= 2 ? 460 : nMoves <= 5 ? 340 : nMoves <= 9 ? 240 : 170;
  const at = (ms, fn) => { const d = t; setTimeout(() => { if (root.isConnected) fn(); }, d * sp); return d; };
  const conv = new Set(list.filter(x => x.conv).map(x => x.conv));
  const massDestroy = list.filter(x => x.k === 'move' && x.destroy).length >= 3; if (massDestroy && !reduce) sfx('mass_destroy');
  let matEnd = 0;
  list.forEach((it, i) => {
    const a = pre[i];
    if (reduce) { soundOnly(it); if (it.k === 'atk') { const el = root.querySelector(it.to ? `[data-zone="${it.to}"]` : (it.side === me ? '.slp.o' : '.slp:not(.o)')); el?.classList.add('hitme'); setTimeout(() => el?.classList.remove('hitme'), 400); } return; }
    if (it.k === 'draw') {
      const els = it.p === me ? myDrawn(root, it) : oppDrawn(root, it); trace(it, a, els[0]);
      const deckEl = spot(root, me, it.p, LOC.DECK, -1, it.own); const DD = 860, DG = els.length > 3 ? 220 : 320;
      els.forEach((el, j) => { const b = geo(el); const d = t + j * DG; const mini = el.classList.contains('tmini'); if (!mini) hide(el, (d + DD) * sp + 20); setTimeout(() => { moved(it, 'src', root, me); sfx('card_draw'); pulse(deckEl?.querySelector('.scd') || deckEl, 1.06, 240); fly(a, b, { code: it.codes[j], back: !it.codes[j], flip: !!it.codes[j], dur: DD, lift: 1.3, rot: b.rot || 0 }); }, d * sp); setTimeout(() => pulse(el, mini ? 1.1 : 1.05, 260), (d + DD) * sp); });
      t += DG * els.length + 360; end = Math.max(end, t + DD - DG + 120);
    } else if (it.k === 'move') {
      const [tc, tl, ts] = it.to; let dest = isField(tl) ? root.querySelector(`[data-zone="${key(tc, tl, ts)}"]`) : (tl === LOC.HAND && SEAT.get(it)?.isConnected ? SEAT.get(it) : spot(root, me, tc, tl, ts, it.own));
      if (it.conv) dest = root.querySelector(`[data-zone="${it.conv}"]`);
      const b = tl === LOC.HAND ? geo(dest) : box(dest); trace(it, a, dest); if (!a || !b) return;
      const real = dest.classList.contains('tmini') ? null : isField(tl) && !it.conv && !it.overlay ? dest.querySelector('.scd') : tl === LOC.HAND ? dest : null;
      if (real && isField(tl) && real.offsetWidth) { b.w = real.offsetWidth; b.h = real.offsetHeight; } // la carte volante prend la taille de la vraie carte (pas celle de la case, plus large)
      const toGy = tl === LOC.GRAVE, toBan = tl === LOC.REMOVED;
      // vers une pile (cimetière, bannis, Deck…) : la carte garde sa forme de carte, sinon elle est écrasée dans le rond et paraît coupée
      if (!isField(tl) && tl !== LOC.HAND && b.w && b.h / b.w < 1.3) { const cw = Math.min(b.w * .78, b.h / 1.45 * 1.25); b.h = cw * 1.45; b.w = cw; }
      const isSum = !!it.sum && !it.conv;
      const start = isSum && conv.has(key(tc, tl, ts)) ? Math.max(t, matEnd) : t;
      const dur = it.conv ? 600 : toGy || toBan ? 860 : isSum ? 640 : 720;
      const o = { code: it.code, back: !it.code || (it.down && isField(tl)), dur, rot: it.destroy ? 14 : toGy ? 150 : toBan ? -150 : (b.rot || 0), destroy: !!it.destroy, banish: toBan, fade: !!it.conv || toBan, shrink: it.conv ? .35 : (toGy || toBan) && !it.destroy ? .08 : 1, lift: isSum ? 1.45 : 1.2, delay: 0 };
      if (real) hide(real, (start + dur + (it.destroy ? 260 : 0)) * sp + 30);
      const pileTop = (toGy || toBan) ? dest.querySelector(':scope > .scd') : null; if (pileTop) hide(pileTop, (start + dur) * sp + 30);
      if (tl === LOC.MZONE && it.def && !it.conv && !it.overlay) { o.rot = 90; o.shrink = .86; }
      if (tl === LOC.HAND && it.code && it.from[1] === LOC.DECK) { o.back = false; o.flip = true; } // carte cherchée : elle se retourne en volant, comme à la pioche
      if (it.fdef) o.fromRot = 90;
      const ev = massDestroy && it.destroy ? null : moveSfx(it); if (ev) { const imp = IMPACT[ev]; const when = imp != null ? Math.max(0, start + dur - imp * 1000) : start; setTimeout(() => sfx(ev), when * sp); }
      const fl0 = it.from[1]; const srcPile = !isField(fl0) && fl0 !== LOC.HAND ? spot(root, me, ...it.from, it.own) : null;
      setTimeout(() => { moved(it, 'src', root, me); unstand(it); pulse(srcPile?.querySelector(':scope > .scd') || srcPile, 1.05, 220); fly(a, b, o); }, start * sp);
      if (isPile(tl)) setTimeout(() => moved(it, 'dst', root, me), (start + dur) * sp);
      if (!isField(tl) && !it.conv) setTimeout(() => pulse(dest, dest.classList.contains('tmini') ? 1.1 : 1.07, 280), (start + dur) * sp);
      if (isField(tl) && !it.conv && !it.overlay) setTimeout(() => ring(b, colOf(it), ['ritual', 'fusion', 'synchro', 'xyz', 'link', 'special'].includes(it.sum)), (start + dur - 40) * sp);
      // pilier de lumière : invocations de l'Extra Deck, Rituel, et gros monstres (niveau 7+ ou 2500 ATK+) ; joué en même temps, sans allonger la scène
      if (isSum && isField(tl) && !rm() && !hurried) { const cd = S.cards.get(+it.code), big = ['ritual', 'fusion', 'synchro', 'xyz', 'link'].includes(it.sum) || (cd && ((cd.level || 0) >= 7 || (cd.atk || 0) >= 2500)); if (big) setTimeout(() => summonFx(it.sum, box(real || dest), SUMC[it.sum]), (start + dur - 60) * sp); }
      if (isSum) setTimeout(() => { burst(b, colOf(it), ['ritual', 'fusion', 'synchro', 'xyz', 'link'].includes(it.sum)); if (real) { const base = tl === LOC.MZONE && it.def ? 'rotate(90deg) scale(.86)' : ''; anim(real, [{ transform: `${base} translateZ(30px) scale(1.18)` }, { transform: `${base} translateZ(0) scale(.96)`, offset: .7 }, { transform: base || 'none' }], { duration: 380 * FK, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'none' }); } }, (start + dur) * sp);
      if (it.conv) matEnd = Math.max(matEnd, start + dur);
      t = start + (it.conv ? 120 : GAP); end = Math.max(end, start + dur + (isSum ? 420 : 140));
    } else if (it.k === 'pos' || it.k === 'flip') {
      at(0, () => { const c = root.querySelector(`[data-zone="${it.at}"] .scd`); sfx(it.k === 'flip' ? 'card_flip_up' : it.down ? 'card_flip_down' : 'card_move'); if (!c) return;
        if (it.k === 'flip') { const t0 = getComputedStyle(c).transform, bs = t0 && t0 !== 'none' ? ' ' + t0 : ''; anim(c, [{ transform: 'rotateY(180deg) translateZ(20px)' + bs }, { transform: 'rotateY(90deg) translateZ(30px) scale(1.15)' + bs }, { transform: bs || 'none' }], { duration: 520 * FK, easing: 'cubic-bezier(.3,.6,.25,1)', fill: 'none' }); }
        else anim(c, [{ transform: `rotate(${it.def ? 0 : 90}deg) translateZ(14px)` }, { transform: `rotate(${it.def ? 90 : 0}deg) scale(${it.def ? .86 : 1})` }], { duration: 420 * FK, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'none' }); });
      t += 260; end = Math.max(end, t + 300);
    } else if (it.k === 'act') {
      { const fr = frame(it.code); sfx(/spell/.test(fr) ? 'act_spell' : /trap/.test(fr) ? 'act_trap' : 'act_effect'); }
      if (it.hand) { at(0, () => { const b = box(root.querySelector('.sboard')); if (!a || !b) return; const w = b.w * .3; const g = { x: b.x, y: b.y, w, h: w / .69 }; fly(a, g, { code: it.code, dur: 700, lift: 1.2, fade: false }); setTimeout(() => burst(g, '#ffffff', true), 650 * sp); }); t += 900; }
      else at(0, () => { const c = root.querySelector(`[data-zone="${it.at}"] .scd`); if (!c) return; c.classList.add('lifting'); const t0 = getComputedStyle(c).transform, bs = t0 && t0 !== 'none' ? ' ' + t0 : ''; anim(c, [{ transform: 'translateZ(0)' + bs }, { transform: 'translateY(-12px) translateZ(34px) scale(1.16)' + bs, offset: .35 }, { transform: 'translateY(-14px) translateZ(36px) scale(1.16)' + bs, offset: .7 }, { transform: bs || 'none' }], { duration: 1000 * FK, easing: 'ease-in-out', fill: 'none' }).finished.then(() => c.classList.remove('lifting'), () => c.classList.remove('lifting')); }), t += 700;
      end = Math.max(end, t + 300);
    } else if (it.k === 'atk') { const d = at(0, () => attack(root, it, me)); t = d + 950; end = Math.max(end, t); }
    else if (it.k === 'reveal') {
      sfx('card_reveal');
      at(0, () => { const ov = document.createElement('div'); ov.className = 'reveal'; ov.innerHTML = it.codes.filter(Boolean).map(c => `<i class="fly rv"><i class="ff"><img src="${img(c, true)}" data-yc="${c}" alt=""></i><i class="fb"></i></i>`).join(''); getLayer().appendChild(ov);
        ov.querySelectorAll('.rv').forEach((c, j) => anim(c, [{ transform: 'rotateY(180deg) scale(.6)', opacity: 0 }, { transform: 'rotateY(0) scale(1)', opacity: 1, offset: .35 }, { transform: 'rotateY(0) scale(1)', opacity: 1, offset: .85 }, { transform: 'scale(.9)', opacity: 0 }], { duration: 1500 * FK, delay: j * 90 }));
        setTimeout(() => ov.remove(), 1700 * sp + 200); });
      t += 1500; end = Math.max(end, t);
    } else if (it.k === 'shuffle') {
      at(0, () => { const [pc, pl] = it.pile.split(':').map(Number); const p = spot(root, me, pc, pl, -1, it.own)?.querySelector('.scd'); sfx('card_shuffle'); if (!p) return; anim(p, [{ transform: 'none' }, { transform: 'translateX(-6px) rotate(-6deg)' }, { transform: 'translateX(6px) rotate(6deg)' }, { transform: 'translateX(-4px) rotate(-3deg)' }, { transform: 'none' }], { duration: 480 * FK, easing: 'ease-in-out', fill: 'none' }); });
      t += 300; end = Math.max(end, t + 200);
    }
  });
  if (reduce) return new Promise(r => setTimeout(r, 120));
  return timer(Math.min(end + 120, 9000) * (hurried ? .25 : 1) * speed); // petite respiration avant la scène suivante
}
// attente qui raccourcit quand on touche l'écran
function timer(ms) {
  return new Promise(res => { const p = { endAt: performance.now() + ms, timer: 0 }; p.fin = () => { if (pending.delete(p)) { if (!pending.size && !cur) hurried = false; res(); } }; p.timer = setTimeout(p.fin, ms); pending.add(p); });
}
let SPEED = 1;
export const wait = ms => timer(ms * SPEED * (hurried ? .25 : 1));
// toucher l'écran pendant une animation : tout s'accélère jusqu'à la fin de la scène
export function hurry() {
  if (!pending.size && !cur) return; hurried = true; b3.skip(); running.forEach(a => { try { a.playbackRate = 4; } catch (e) {} });
  pending.forEach(p => { clearTimeout(p.timer); p.timer = setTimeout(p.fin, Math.max(0, p.endAt - performance.now()) / 4); });
}
export const busy = () => pending.size > 0 || !!cur;

// ---------- grandes scènes en 3D (b3d.js) : une à la fois, le reste garde les animations de cartes ----------
const can3 = speed => b3.ready() && !rm() && !hurried && speed >= .5;
// case du plateau. Zone Monstre Extra : une seule case pour les deux camps, qui reprend le nom de l'autre camp dès que la carte est partie
const zoneOf = (root, k) => { const e = root.querySelector(`[data-zone="${k}"]`); if (e) return e; const [c, l, s] = k.split(':').map(Number); return l === LOC.MZONE && s % 7 > 4 ? root.querySelector(`[data-zone="${key(1 - c, l, s % 7 === 5 ? s + 1 : s - 1)}"]`) : null; };
const rollOf = (foe, def) => (foe ? Math.PI : 0) + (def ? Math.PI / 2 : 0);
// cartes qui n'ont pas encore bougé : leur doublure est cachée pendant la scène, le plateau 3D les dessine
const standing = root => [...pendingStand].filter(it => isField(it.from[1])).map(it => ({ zone: zoneOf(root, key(...it.from)), code: it.fdown ? 0 : it.fcode ?? it.code, roll: rollOf(it.from[0] !== meNow, it.fdef) }));
let pendingStand = new Set(), meNow = 0;
const SUM3 = { normal: 'normale', set: 'poser', special: 'speciale', fusion: 'fusion', synchro: 'synchro', xyz: 'xyz', link: 'link', ritual: 'rituel' };
function scene3(it, list, me) {
  if (it.k === 'move' && it.sum && !it.conv && !it.overlay && isField(it.to[1])) return it.sum === 'spell' ? null : it.to[1] === LOC.SZONE && it.sum !== 'set' ? null : SUM3[it.sum];
  const alone = f => list.filter(f).length === 1;
  if (it.k === 'draw' && it.p === me && it.codes.length === 1 && it.codes[0] && alone(x => x.k === 'draw')) return 'pioche';
  if (it.k === 'shuffle' && it.pile.endsWith(':' + LOC.DECK) && !list.some(x => x.k === 'draw' && x.codes.length > 1)) return 'melange';
  return null;
}
async function segment(list, pre, root, me, speed) {
  if (!can3(speed) || list.filter(x => x.k === 'draw' && x.codes.length > 1).length) return play(list, pre, root, me, speed);
  meNow = me; let buf = [], bp = []; const flush = async keep => { const a = [], b = []; buf.forEach((x, i) => { if (!keep || !keep.includes(x)) { a.push(x); b.push(bp[i]); } }); a.forEach(x => pendingStand.delete(x)); buf = []; bp = []; await play(a, b, root, me, speed); };
  pendingStand = new Set(list.filter(x => STAND.has(x))); const used = new Set();
  for (let i = 0; i < list.length; i++) {
    const it = list[i]; if (used.has(it)) continue; const how = can3(speed) ? leaves(it) : '';
    if (how) { // toutes les cartes qui partent ensemble pour la même raison jouent dans la même scène
      const g = []; for (let j = i; j < list.length && g.length < 24; j++) if (!used.has(list[j]) && leaves(list[j]) === how) g.push(list[j]); else if (!used.has(list[j])) break; g.forEach(x => used.add(x)); await flush(); if (!root.isConnected) return;
      const ps = g.map(x => pre[list.indexOf(x)]); let ok = false; try { ok = can3(speed) && await runGone(how, g, ps, root, me); } catch (e) { console.warn('scène 3D', e); } if (!ok) await play(g, ps, root, me, speed); continue;
    }
    const kind = can3(speed) ? scene3(it, list, me) : null; if (!kind) { buf.push(it); bp.push(pre[i]); continue; }
    const k = it.k === 'move' ? key(...it.to) : ''; const mats = it.k === 'move' && it.sum ? [...buf.filter(x => x.conv === k), ...list.slice(i + 1).filter(x => x.conv === k || (x.overlay && key(...x.to) === k))] : []; mats.forEach(x => used.add(x)); // Xyz : les matériaux s'attachent juste après
    await flush(mats); if (!root.isConnected) return; if (!can3(speed)) { await play([...mats, it], [...mats, it].map(x => pre[list.indexOf(x)]), root, me, speed); continue; }
    try { await run3(kind, it, mats, pre[i], root, me, speed); } catch (e) { console.warn('scène 3D', e); await play([it], [pre[i]], root, me, speed); }
  }
  await flush();
}
// pourquoi cette carte s'en va, d'après la raison donnée par le moteur : détruite, bannie, ou simplement envoyée au Cimetière
function leaves(it) {
  if (it.k !== 'move' || it.conv || it.overlay || it.sum) return ''; if (back(it)) return 'rappel'; const l = it.to[1];
  if (it.destroy && isField(it.from[1]) && (l === LOC.GRAVE || l === LOC.REMOVED || l === LOC.EXTRA)) return 'destruction';
  return l === LOC.GRAVE ? 'aspire' : l === LOC.REMOVED ? 'bannir' : '';
}
// ampleur d'une destruction : 1 carte, plusieurs, massive (tout un camp ou un terrain d'au moins 3 cartes, ou 5 cartes et plus), totale (les deux camps vidés)
export function destroyLevel(g, left) {
  const n = g.length; if (n < 2) return 1; const by = {}; g.forEach(it => { by[it.from[0]] = (by[it.from[0]] || 0) + 1; });
  const empty = p => by[p] && !left(p); if (n >= 6 && by[0] && by[1] && left(0) + left(1) < 2) return 4;
  return n >= 5 || [0, 1].some(p => by[p] >= 3 && empty(p)) ? 3 : 2;
}
async function runGone(how, g, ps, root, me) {
  await b3.warm(g.map(x => x.code || x.fcode)); if (!root.isConnected) return false; // images prêtes avant d'enlever la doublure : la carte ne disparaît jamais un instant
  g.forEach(x => { pendingStand.delete(x); unstand(x); moved(x, 'src', root, me); }); const chain = new Set([...root.querySelectorAll('.chn-on')]), handEl = x => SEAT.get(x)?.isConnected ? SEAT.get(x) : spot(root, me, ...x.to, x.own);
  const L = g.map((x, i) => { const [c, l] = x.from, hand = l === LOC.HAND; return { el: x.host ? zoneOf(root, x.host) : isField(l) ? zoneOf(root, key(...x.from)) : hand ? null : spot(root, me, ...x.from, x.own), x: hand ? ps[i]?.x : null, code: x.code || x.fcode, foe: c !== me, def: x.fdef, down: x.fdown || l === LOC.DECK || (hand && c !== me), to: spot(root, me, ...x.to, x.own), hx: how === 'rappel' ? box(handEl(x))?.x : null }; });
  const left = p => [...root.querySelectorAll(`[data-zone^="${p}:"] > .scd`)].filter(e => !chain.has(e)).length;
  const ok = await b3.playList(how === 'bannir' ? 'aspire' : how, L, { ban: how === 'bannir' || how === 'rappel' && g[0].from[1] === LOC.REMOVED, level: how === 'destruction' ? destroyLevel(g, left) : 0, wait: standing(root) }); if (!ok) return false;
  if (how === 'rappel') { g.forEach(x => { const e = handEl(x); if (e) { e.style.visibility = ''; pulse(e, 1.06, 260); } }); return true; }
  g.forEach(x => { moved(x, 'dst', root, me); const p = spot(root, me, ...x.to, x.own), t = p?.querySelector(':scope > .scd'); if (t) t.style.visibility = ''; }); [...new Set(L.map(c => c.to))].forEach(p => pulse(p, 1.07, 280)); return true;
}
// signal sur des cartes (activation, cible, annulation) : keys = places du moteur, codes = cartes si elles ont déjà quitté leur place
export async function signal(kind, keys, o = {}) {
  const root = document.getElementById('sim'); if (!root) return false; const me = cur?.me ?? o.me ?? 0;
  const at = (k, own = o.own) => { const [c, l, s] = String(k).split(':').map(Number); return { c, l, s, el: isField(l) ? zoneOf(root, k) : l === LOC.HAND ? null : spot(root, me, c, l, s, own) }; };
  const L = keys.map((k, i) => { const p = at(k, o.owns?.[i] ?? o.own), e = isField(p.l) && p.el?.dataset.zone === k ? p.el?.querySelector(':scope > .scd') : null, h = p.l === LOC.HAND ? box(spot(root, me, p.c, p.l, p.s, o.own)) : null; return { el: p.el, x: h?.x, code: +(e?.dataset.code || 0) || (e ? 0 : o.codes?.[i]) || 0, foe: p.c !== me, def: !!e?.classList.contains('def'), down: p.l === LOC.HAND && p.c !== me, loc: p.l }; });
  if (can3(SPEED) && cur) {
    pendingStand = new Set(cur.list.filter(x => STAND.has(x))); const skip = new Set(keys);
    try { if (await b3.playList(kind, L, { ...o, from: L[0].loc === LOC.HAND ? 'hand' : isField(L[0].loc) ? '' : 'gy', src: o.src ? at(o.src.at, o.src.own).el : null, wait: standing(root).filter(w => !skip.has(w.zone?.dataset.zone)) })) return true; } catch (e) { console.warn('scène 3D', e); }
  }
  // sans 3D : même code couleur, en simple
  const cls = 'sg-' + (kind === 'eveil' ? (o.tone === 'piege' ? 'resp' : 'act') : kind === 'cible' ? 'tgt' : 'neg'), els = L.map(c => c.loc != null && c.el?.querySelector?.(':scope > .scd') || c.el).filter(Boolean); els.forEach(e => e.classList.add('sig', cls)); if (kind === 'annule') sfx('negate'); await wait(kind === 'cible' ? 1100 : 1500); els.forEach(e => e.classList.remove('sig', cls)); return true;
}
async function run3(kind, it, mats, a, root, me, speed) {
  [it, ...mats].forEach(x => pendingStand.delete(x)); const wait3 = standing(root); const tag = root.classList.contains('tagm');
  if (kind === 'pioche') { const el = myDrawn(root, it)[0], tb = tag ? root.querySelector(`.tb[data-side="${it.own == null || it.own >> 1 === +(root.querySelector('.tb[data-side="0"]')?.dataset.tb || 0) ? 0 : 1}"]`) : root; if (el) el.style.visibility = 'hidden'; const d = spot(root, me, it.p, LOC.DECK, -1, it.own), n = +(d?.querySelector('.num')?.dataset.n ?? d?.querySelector('.num')?.textContent) || 1; await b3.play(kind, { code: it.codes[0], big: 1, zone: d, deckN: n, wait: wait3, tb, main: box(el) }); moved(it, 'src', root, me); if (el) { el.style.visibility = ''; pulse(el, 1.06, 260); } return; }
  if (kind === 'melange') { const d = spot(root, me, +it.pile.split(':')[0], LOC.DECK, -1, it.own); await b3.play(kind, { zone: d, foe: +it.pile.split(':')[0] !== me, wait: wait3 }); return; }
  const foe = it.to[0] !== me, zone = zoneOf(root, key(...it.to)); [it, ...mats].forEach(x => { unstand(x); moved(x, 'src', root, me); });
  const big = /fusion|synchro|xyz|link|rituel/.test(kind);
  await b3.play(kind, { zone, main: it.from[1] === LOC.HAND ? a : null, code: it.down ? 0 : it.code, tint: it.code, big: big || kind !== 'poser', foe, def: it.def, mats: mats.map(m => ({ code: m.fcode ?? m.code, zone: isField(m.from[1]) && m.from[2] >= 0 ? zoneOf(root, key(...m.from)) : null, roll: rollOf(m.from[0] !== me, m.fdef) })), wait: wait3 });
  mats.forEach(m => moved(m, 'dst', root, me)); const r = zone?.querySelector('.scd'); if (r) r.style.visibility = '';
}
const DONE3 = new WeakSet(); // activations déjà montrées en 3D (la présentation vient avant l'événement du moteur)
async function b3Act(list, pre, i, me, speed) {
  let it = list[i], j = i; if (it.k === 'present') { j = list.findIndex((x, n) => n > i && x.k === 'act' && +x.code === +it.code); if (j < 0) return false; it = list[j]; }
  if (DONE3.has(it)) return true; if (it.hand || !can3(speed)) return false; const fr = frame(it.code), [c, l] = it.at.split(':').map(Number); if (l !== LOC.SZONE || !/spell|trap/.test(fr)) return false;
  const root = document.getElementById('sim'), zone = root && zoneOf(root, it.at); if (!zone?.querySelector('.scd')) return false; DONE3.add(it); pendingStand = new Set(list.filter(x => STAND.has(x))); meNow = me;
  return b3.play('activer', { zone, code: it.code, big: 1, foe: c !== me, trap: /trap/.test(fr), flip: !!pre[j]?.flip, wait: standing(root) });
}
async function b3Atk(it, me, speed) {
  const root = document.getElementById('sim'); if (!root || !can3(speed)) return false; const zone = zoneOf(root, it.from), to = it.to && zoneOf(root, it.to), c = zone?.querySelector('.scd'); if (!c || (it.to && !to?.querySelector('.scd'))) return false;
  const done = await b3.play('attaque', { zone, to: to || null, direct: !to, code: +c.dataset.code || 0, big: 1, foe: it.side !== me, def: c.classList.contains('def') });
  if (done && !to) { const lp = root.querySelector(it.side === me ? '.slp.o' : '.slp:not(.o)'); lp?.classList.add('hitme'); setTimeout(() => lp?.classList.remove('hitme'), 450); } return done;
}

// main mélangée (après une recherche) : les cartes se rassemblent, se croisent en deux paquets et se redéploient à leur nouvelle place, sans jamais se déformer
async function handShuffle(root, it, me, speed) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || hurried || document.hidden) return settle(root);
  const mine = it.p === me, on = q => [...root.querySelectorAll(q)].filter(e => e.offsetWidth && e.style.visibility !== 'hidden');
  const own = !mine && cur?.list.findLast(x => x.k === 'move' && x.to[1] === LOC.HAND && x.to[0] === it.p && x.own != null)?.own;
  const hands = mine ? ['.shand', '.mhand'].map(q => on(q + ' .hcd')).filter(l => l.some(e => e.style.translate)) : [];
  if (!hands.length) hands.push(on(mine ? '.shand .hcd' : own != null && own !== false && root.querySelector(`.ohand[data-hown="${own}"]`) ? `.ohand[data-hown="${own}"] i` : '.ohand i'));
  const ms = 500 * speed; let any = false;
  for (const L of hands) {
    if (L.length < 2 || L.length > 14) continue; any = true;
    const n = L.length, w = L[0].offsetWidth, from = L.map(e => parseFloat(e.style.translate) || 0), X = L.map((e, i) => { const r = e.getBoundingClientRect(); return r.left + r.width / 2 - from[i]; }), c = X.reduce((a, b) => a + b, 0) / n;
    const now = [...L.keys()].sort((a, b) => X[a] + from[a] - X[b] - from[b]); // ordre visible avant le mélange
    now.forEach((i, k) => { const e = L[i], x = c - X[i], s = k % 2 ? 1 : -1, d = (k - (n - 1) / 2) * 2; e.style.translate = '';
      e.animate([{ translate: `${from[i]}px 0`, rotate: '0deg', easing: 'cubic-bezier(.5,0,.3,1)' }, { translate: `${x + d}px 0`, rotate: `${d * .5}deg`, offset: .3, easing: 'cubic-bezier(.4,0,.4,1)' }, { translate: `${x + s * w * .5}px ${s * -4}px`, rotate: `${s * 5}deg`, offset: .48, easing: 'cubic-bezier(.4,0,.4,1)' }, { translate: `${x + d}px 0`, rotate: '0deg', offset: .66, easing: 'cubic-bezier(.2,.8,.2,1)' }, { translate: '0 0', rotate: '0deg' }], { duration: ms, fill: 'backwards' }); });
  }
  if (any) { sfx('card_shuffle'); await wait(ms); }
}
// range la main sans animation (mode rapide, animations réduites)
const settle = root => root.querySelectorAll('.shand .hcd, .mhand .hcd').forEach(e => { e.style.translate = ''; });

// ---------- le metteur en scène : joue toutes les scènes dans l'ordre exact du moteur ----------
let cur = null, lastAct = null; // lastAct : place (et duelliste) de la dernière carte activée (départ du trait vers ses cibles)
const GROUP = new Set(['move', 'draw', 'pos', 'flip', 'shuffle']);
export async function direct(list, pre, root, me, speed, hooks) {
  SPEED = speed; hurried = false; cur = { list, idx: 0, root, me, lp: hooks.lp0 ? [...hooks.lp0] : null };
  const mine = cur;
  try {
    await hooks.ready; // écran « VS » : on attend, cartes déjà cachées
    let i = 0;
    while (i < list.length) {
      if (!root.isConnected || cur !== mine) break;
      const it = list[i];
      if (GROUP.has(it.k)) { let j = i; while (j < list.length && GROUP.has(list[j].k)) j++; mine.idx = j; await segment(list.slice(i, j), pre.slice(i, j), root, me, speed); i = j; continue; }
      mine.idx = i + 1;
      if (it.k === 'ban') await hooks.ban(it);
      else if (it.k === 'chain') await hooks.chain(it);
      else if (it.k === 'present') { if (!it.shown && !await b3Act(list, pre, i, me, speed)) await hooks.present(it); }
      else if (it.k === 'tgt') await signal('cible', it.keys, { src: lastAct, codes: it.codes, owns: it.owns });
      else if (it.k === 'neg') await signal('annule', [it.at], { mode: it.mode, codes: [it.code] });
      else if (it.k === 'hshuf') { if (toMyHand(list[i - 1], me)) await wait(30 * speed); await handShuffle(root, it, me, speed); }
      else if (it.k === 'sfx') { sfx(it.id); await wait(250); }
      else if (it.k === 'lp') {
        const el = root.querySelector(it.p === me ? '.slp:not(.o)' : '.slp.o'); const from = mine.lp ? mine.lp[it.p] : it.to;
        if (el && from !== it.to) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); lpRoll(el, from, it.to); const dlt = it.to - from; if (dlt < 0 && mdLand(root)) dmgPop(-dlt, from, it.to, it.p === me); if (dlt < 0) { sfx(-dlt >= 2000 ? 'dmg_big' : 'dmg_small'); sfx('lp_down', { delay: .15 }); } else sfx('lp_up'); await wait(720); }
        if (mine.lp) mine.lp[it.p] = it.to;
      } else if (it.k === 'act') { // la carte qui agit se signale sur sa place, pendant qu'un petit texte dit quel effet est activé
        lastAct = { at: it.at, own: it.own }; const p = list.slice(i + 1).find(x => x.k === 'present' && +x.code === +it.code && !x.shown), txt = p && can3(speed) ? hooks.present(p, true) : null; if (txt) p.shown = 1;
        if (!await b3Act(list, pre, i, me, speed)) await signal('eveil', [it.at], { tone: it.n > 1 ? 'piege' : 'magie', codes: [it.code], own: it.own }); await txt;
      }
      else if (it.k === 'atk' && await b3Atk(it, me, speed)) { /* attaque jouée en 3D */ }
      else await play([it], [pre[i]], root, me, speed);
      i++;
    }
  } finally { settle(root); list.forEach(unstand); release(list); pileCounts(root, me); if (cur === mine) { cur = null; hurried = false; } hooks.end?.(); }
}
// le plateau a été redessiné pendant une scène : on recache ce qui n'est pas encore arrivé
export function afterRender(root) {
  if (!cur) return; cur.root = root; conceal(cur.list.slice(cur.idx), root, cur.me, null);
  if (cur.lp) { const mineEl = root.querySelector('.slp:not(.o)'), oppEl = root.querySelector('.slp.o'); if (mineEl) mineEl.textContent = cur.lp[cur.me] >= 999999 ? '∞' : cur.lp[cur.me]; if (oppEl) oppEl.textContent = cur.lp[1 - cur.me] >= 999999 ? '∞' : cur.lp[1 - cur.me]; }
}
// points de vie qui défilent
export function lpRoll(el, from, to) {
  if (!el || from === to || rm() || from >= 999999 || to >= 999999) return;
  const t0 = performance.now(), dur = 700 * SPEED; el.classList.add('rolling');
  const step = now => { const k = Math.min(1, (now - t0) / dur); const e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); else { el.textContent = to; el.classList.remove('rolling'); } };
  requestAnimationFrame(step);
}
