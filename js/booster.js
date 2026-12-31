// Boosters : une édition réelle (table card_sets), 9 cartes tirées selon la rareté, révélées une à une ; finitions brillantes.
import { S, esc, save, toast, buzz } from './core.js';
import { ensure, cname } from './cards.js';
import { needs, curVer } from './ui.js';
import { artSrc, frCard } from './frcard.js';
import { PRICE, chip, ogi, fmt, buy, dupes, DUPE, refreshBal, whoami, setBal } from './ogors.js';

// finition visuelle d'une rareté (même classe partout : booster, fiche, duel)
export const FIN = r => { r = r || ''; return /Starlight|Ultimate|Ghost|Collector|Quarter|Prismatic|Platinum/.test(r) ? 'fx' : /Secret/.test(r) ? 'scr' : /Ultra/.test(r) ? 'ur' : /Super/.test(r) ? 'sr' : r === 'Rare' ? 'r' : ''; };
// Aspect de chaque rareté, comme sur les vraies cartes : quelle zone brille (illustration, nom, cadre, toute la carte) et avec quel motif
export const LOOK = r => { r = r || ''; return /Starlight/.test(r) ? 'star' : /Collector/.test(r) ? 'coll' : /Quarter Century/.test(r) ? 'qc' : /Prismatic/.test(r) ? 'prism' : /Ghost/.test(r) ? 'ghost'
  : /Ultimate/.test(r) ? 'ult' : /Platinum Secret/.test(r) ? 'pscr' : /Platinum/.test(r) ? 'plat' : /Gold Secret/.test(r) ? 'gscr' : /Gold/.test(r) ? 'gold' : /Mosaic/.test(r) ? 'mosaic'
  : /Starfoil|Shatterfoil|Parallel/.test(r) ? 'par' : /Secret/.test(r) ? 'scr' : /Ultra/.test(r) ? 'ur' : /Super/.test(r) ? 'sr' : r === 'Rare' ? 'r' : ''; };
// lettres du nom : argent (s) ou or (g)
export const NAMEF = r => ({ r: 's', scr: 's', qc: 's', prism: 's', ghost: 's', plat: 's', pscr: 's', star: 's', coll: 's', mosaic: 's', ur: 'g', ult: 'g', gold: 'g', gscr: 'g' })[LOOK(r)] || '';
export const lookCls = r => { const l = LOOK(r); return l ? ' rl rl-' + l : ''; };
export const RFR = { Common: 'Commune', 'Short Print': 'Commune', 'Super Short Print': 'Commune', Rare: 'Rare', 'Super Rare': 'Super Rare', 'Ultra Rare': 'Ultra Rare', 'Secret Rare': 'Secret Rare', 'Ultimate Rare': 'Ultimate Rare', 'Starlight Rare': 'Starlight Rare', 'Quarter Century Secret Rare': 'Secret Rare 25e anniversaire', "Collector's Rare": 'Collector’s Rare', 'Ghost Rare': 'Ghost Rare', 'Platinum Secret Rare': 'Secret Rare Platine', 'Prismatic Secret Rare': 'Secret Rare Prismatique' };
const rfr = r => RFR[r] || r;
const pick = a => a[Math.floor(Math.random() * a.length)];
// 7 communes, 1 rare, 1 carte brillante (Super 50 %, Ultra 25 %, Secret 10 %, très rare 15 %), selon ce que l'édition contient
// garantie : la brillante est très rare au plus tard au PITY-ième booster d'une même édition (compteur S.data.pity)
export const PITY = 20;
export const isTop = r => FIN(r) === 'fx' || (FIN(r) === 'scr' && r !== 'Secret Rare');
export const pityLeft = set => PITY - ((S.data.pity || {})[set] || 0);
export function makePack(rows, forceTop) {
  // édition « tout brillant » (aucune commune) : les 8 premières cartes viennent des raretés de base (pas Secret ni plus rares), la 9e suit le tirage brillant
  if (!rows.some(x => /Common|Short Print/.test(x.rarity))) { rows = rows.filter(x => / Rare$|^Rare$/.test(x.rarity)); const base = rows.filter(x => !/Secret/.test(x.rarity) && FIN(x.rarity) !== 'fx'); if (base.length) rows = [...base.map(x => ({ ...x, rarity: 'Common', real: x.rarity })), ...rows]; }
  const by = f => rows.filter(x => f(x.rarity)), com = by(r => /Common|Short Print/.test(r)), rare = by(r => r === 'Rare');
  let tiers = [[.5, by(r => r === 'Super Rare')], [.25, by(r => r === 'Ultra Rare')], [.1, by(r => r === 'Secret Rare')], [.15, by(isTop)]].filter(t => t[1].length);
  if (forceTop && tiers.length) tiers = [tiers[tiers.length - 1]]; // garantie : la plus haute rareté de l'édition
  const foil = () => { if (!tiers.length) return pick(rare.length ? rare : com); let x = Math.random() * tiers.reduce((a, t) => a + t[0], 0); for (const [w, l] of tiers) { if ((x -= w) <= 0) return pick(l); } return pick(tiers[0][1]); };
  const out = []; for (let i = 0; i < 7; i++) out.push(pick(com.length ? com : rows));
  out.push(pick(rare.length ? rare : com.length ? com : rows)); out.push(foil());
  const res = out.map(x => ({ id: +x.card_id, r: x.real || x.rarity })); res.forced = !!forceTop; return res;
}
// ajoute à la collection (quantité) et retient la version (édition et rareté) de chaque exemplaire
// 3 exemplaires au plus par carte (comme dans un deck) ; au-delà, la carte n'est pas ajoutée, sauf si elle est plus rare qu'une version déjà gardée (elle la remplace)
export const MAXC = 3;
export const ALT_RATE = .12;
// illustrations utilisées par le deck joué (carte -> illustration), lues par le plateau
export const ART = { map: {} };
export const artOf = code => ART.map[code] || code;
// image d'une carte sur le plateau : illustration choisie dans le deck (id négatif = illustration étendue maison)
export const artImg = (code, big) => artSrc(artOf(code), big);
export const EXT_RATE = .01; // illustration étendue : 1 % par carte (sans illustration alternative, hors Pendule)
// une fois : ramène les collections déjà gonflées à 3 exemplaires (on garde les versions les plus rares)
export function capCollection() { const C = S.data.collection || {}; let n = 0; for (const id of Object.keys(C)) if (C[id] > MAXC || S.data.prints?.[id]) { if (C[id] > MAXC) { C[id] = MAXC; n++; } keepBest(id); } if (n) save(); return n; }
const RANK = r => ['', 'r', 'sr', 'ur', 'scr', 'fx'].indexOf(FIN(r) || '');
function keepBest(id) { const e = S.data.prints?.[id]; if (!e) return; let left = Math.min(MAXC, S.data.collection[id] || 0); const out = {};
  for (const r of Object.keys(e).sort((a, b) => RANK(b) - RANK(a))) { const k = Math.min(e[r], left); if (k > 0) out[r] = k; left -= k; } S.data.prints[id] = out; }
// une carte de plus / de moins (échanges) : même plafond de 3 et mêmes versions que les boosters
export function addCopy(id, r = '') { const had = S.data.collection[id] || 0; S.data.collection[id] = Math.min(MAXC, had + 1); if (r) { const e = ((S.data.prints ||= {})[id] ||= {}); e[r] = (e[r] || 0) + 1; } keepBest(id); }
export function removeCopy(id, r = '') { const n = (S.data.collection[id] || 0) - 1; if (n > 0) S.data.collection[id] = n; else delete S.data.collection[id];
  const e = S.data.prints?.[id]; if (e && r && e[r]) { if (--e[r] <= 0) delete e[r]; } if (e && n <= 0) delete S.data.prints[id]; }
export function addToCollection(pack, set) {
  const P = S.data.prints ||= {};
  for (const c of pack) { if (c.art) { const A = (S.data.arts ||= {})[c.id] ||= []; c.newArt = !A.includes(c.art); if (c.newArt) A.push(c.art); }
    const had = S.data.collection[c.id] || 0; if (!had) { const F = S.data.fresh ||= []; F.push(c.id); if (F.length > 3) F.shift(); } const before = P[c.id]?.[c.r] || 0; S.data.collection[c.id] = Math.min(MAXC, had + 1); const e = (P[c.id] ||= {}); e[c.r] = before + 1; keepBest(c.id); c.over = had >= MAXC && (P[c.id][c.r] || 0) <= before && !c.newArt; } // over : rien gagné (ni exemplaire ni meilleure version)
  (S.data.boosters ||= []).unshift({ set, date: Date.now(), cards: pack.length }); S.data.boosters.length = Math.min(S.data.boosters.length, 50); save();
}
const SETS = { list: null };
const cardImg = id => artSrc(id, true);
async function api() { return (await import('./online.js')).boosterApi; }
export async function setsList() { if (!SETS.list) SETS.list = await (await api()).sets(); return SETS.list; }

export function pageHtml(hdr) {
  return hdr('Boosters', 'TOUTES LES ÉDITIONS') + `<div class="bst"><div class="bst-stage" id="bstage" aria-live="polite" hidden></div>
    <div class="bst-top"><label class="search"><span class="sr">Filtrer les éditions</span><input id="bset" type="search" placeholder="Filtrer : nom ou code (ex. LOB, Phantom)" autocomplete="off"></label><button class="pg sm dark" id="brnd">Au hasard</button>${chip()}</div>
    <p class="sb" id="binfo">Chargement des éditions…</p><div id="blist"></div></div>`;
}
const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export async function pageMount() {
  loadWC();
  const inp = document.getElementById('bset'), info = document.getElementById('binfo'), stage = document.getElementById('bstage'), box = document.getElementById('blist'); if (!inp) return;
  let list = []; try { list = await setsList(); } catch (e) { info.textContent = 'Impossible de charger les éditions (connexion ?)'; return; }
  // toutes les éditions, de la plus ancienne à la plus récente, rangées par année
  const show = () => { const q = norm(inp.value.trim()); const L = q ? list.filter(s => norm(s.set_name).includes(q) || norm(s.prefix).includes(q)) : list;
    info.textContent = `${L.length} édition${L.length > 1 ? 's' : ''}${q ? ' trouvée' + (L.length > 1 ? 's' : '') : ' · de la plus ancienne à la plus récente · 1 booster = ' + fmt(PRICE) + ' Ogors · 9 cartes : 7 communes, 1 rare, 1 brillante'}`;
    const by = {}; L.forEach(s => (by[(s.released || '').slice(0, 4) || '?'] ||= []).push(s));
    box.innerHTML = Object.entries(by).map(([y, l]) => `<div class="lab bst-y">${y === '?' ? 'DATE INCONNUE' : y}</div><div class="bst-grid">${l.map(s => `<button class="pn bset" data-set="${esc(s.set_name)}"><img src="/card-img/small/${s.cover}.jpg" alt="" loading="lazy"><span class="grow"><span class="nm">${esc(s.set_name)}</span><span class="sb">${esc(s.prefix)} · ${s.n} cartes</span></span><span class="bst-pr">${ogi()}${fmt(PRICE)}</span></button>`).join('')}</div>`).join('') || '<p class="sb">Aucune édition ne correspond.</p>'; };
  inp.oninput = show; show(); refreshBal();
  const want = new URLSearchParams(location.hash.split('?')[1] || '').get('set'); if (want && list.some(x => x.set_name === want)) setTimeout(() => open(want), 50);
  const open = async name => {
    const s = list.find(x => x.set_name === name); if (!s) return;
    stage.hidden = false; stage.scrollIntoView({ block: 'start', behavior: 'smooth' });
    stage.innerHTML = `<div class="bpack" role="button" tabindex="0" aria-label="Ouvrir le booster ${esc(s.set_name)}"><i class="bp-foil"></i><span class="bp-top"></span><img class="bp-art" src="/card-img/big/${s.cover}.jpg" alt=""><span class="bp-lab">${esc(s.prefix)}</span><span class="bp-nm">${esc(s.set_name)}</span><span class="bp-hint">Ouvrir pour ${fmt(PRICE)} ${ogi()}</span></div><p class="sb center bp-pity">${pityLeft(s.set_name) <= 1 ? '\ue009 Ce booster contient une carte de la plus haute rareté de l’édition' : `\ue009 Plus haute rareté garantie dans ${pityLeft(s.set_name)} boosters de cette édition`}</p>`;
    let rows; try { rows = await (await api()).cards(s.set_name); } catch (e) { return toast('Impossible de charger les cartes'); }
    const pack = makePack(rows, pityLeft(s.set_name) <= 1); ensure(pack.map(c => c.id)).catch(() => {});
    // illustration alternative officielle : version rare (12 % pour une carte qui en a une) ; cherchée en parallèle, jamais bloquante
    const altP = api().then(o => o.alts(pack.map(c => c.id))).catch(() => []);
    const withAlts = async () => { const alts = await Promise.race([altP, new Promise(f => setTimeout(() => f([]), 1500))]); for (const c of pack) { const A = alts.filter(a => a.card_id === c.id && a.image_id !== c.id).map(a => a.image_id); if (A.length && Math.random() < ALT_RATE) c.art = pick(A); else if (Math.random() < EXT_RATE && !/pendulum/.test(S.cards.get(c.id)?.frameType || '')) c.art = -c.id; if (c.art < 0) frCard(c.art, 'b'); } };
    const el = stage.querySelector('.bpack');
    // paiement d'abord : un seul numéro d'achat pour ce booster, réutilisé si on réessaie (jamais deux déductions)
    const nonce = crypto.randomUUID(), hint = el.querySelector('.bp-hint');
    const go = async () => { if (el.dataset.busy) return; el.dataset.busy = 1; el.onclick = null; hint.textContent = 'Paiement…';
      try { if (!(await whoami())) throw new Error('Connecte-toi à ton compte en ligne pour utiliser tes Ogors'); await buy(nonce, s.set_name); await withAlts(); tagPack(pack); addToCollection(pack, s.set_name); reportHits(nonce, pack); const P = (S.data.pity ||= {}); P[s.set_name] = pack.forced || pack.some(c => isTop(c.r)) ? 0 : (P[s.set_name] || 0) + 1; save(); const nd = pack.filter(c => c.over).length; if (nd) pack.dupes = dupes(nonce, nd).catch(() => null); } // payé : les cartes sont à toi tout de suite
      catch (e) { toast(e.message); hint.innerHTML = `Ouvrir pour ${fmt(PRICE)} ${ogi()}`; delete el.dataset.busy; el.onclick = go; return; }
      const C3 = await import('./scene.js'); if (C3.can3d('booster')) return show3d(C3, s, pack, stage, open);
      el.classList.add('torn'); setTimeout(() => reveal(stage, pack, s.set_name), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650); };
    el.onclick = go; el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') go(); };
  };
  box.onclick = e => { const b = e.target.closest('[data-set]'); if (b) open(b.dataset.set); };
  document.getElementById('brnd').onclick = () => open(pick(list).set_name);
  stage.addEventListener('click', e => { if (e.target.id === 'bagain') { const n = stage.dataset.set; if (n) open(n); } });
}
// ---- Repères dans les boosters : cartes de mes decks (nouvelle rareté), de mes souhaits, et cherchées par mes amis ----
const WC = { mine: [], fr: [], at: 0 };
export const wishOk = (w, r) => { w = w || ''; if (!w) return true; if (w[0] === '>') return RK(r) >= ({ sr: 2, ur: 3, scr: 4, fx: 5 }[w.slice(1)] || 9); return w === r; };
export const wishLabel = w => !w ? 'n’importe quelle version' : w[0] === '>' ? ({ sr: 'Super Rare ou plus', ur: 'Ultra Rare ou plus', scr: 'Secret Rare ou plus', fx: 'très rare (Ultimate, Starlight…)' }[w.slice(1)] || w) : rfr(w);
async function loadWC() {
  if (Date.now() - WC.at < 60000) return; WC.at = Date.now();
  try { const me = await whoami(); if (!me) return; const A = (await import('./online.js')).api; const [W, F] = await Promise.all([A.wishes(), A.friends(me.id)]);
    const ps = Object.fromEntries(F.filter(f => f.status === 'accepted').map(f => [f.who.id, f.who]));
    WC.mine = W.filter(w => w.user_id === me.id); WC.fr = W.filter(w => ps[w.user_id]).map(w => ({ ...w, who: ps[w.user_id] })); } catch (e) { WC.at = 0; }
}
function tagPack(pack) { // avant d'ajouter les cartes : on compare à ce que j'avais
  const D = (S.data.decks || []).filter(d => !d.archived && d.vers?.length);
  for (const c of pack) {
    const v = D.filter(d => { const z = d.vers[d.vers.length - 1]; return z.main?.[c.id] || z.extra?.[c.id] || z.side?.[c.id]; });
    const had = (S.data.collection?.[c.id] || 0) > 0, up = RK(c.r) > bestRank(c.id) && RK(c.r) > 0;
    c.tags = { deck: v.length && (!had || up) ? { name: v[0].name, more: v.length - 1, nouv: !had } : null,
      wish: WC.mine.some(w => w.card_id === c.id && wishOk(w.rarity, c.r)), fr: WC.fr.filter(w => w.card_id === c.id && wishOk(w.rarity, c.r)).map(w => w.who) };
  }
}
function reportHits(nonce, pack) { const L = pack.filter(c => c.tags?.fr.length).map(c => ({ c: c.id, r: c.r || '' })); if (L.length) import('./online.js').then(O => O.api.wishHits(nonce, L)).catch(() => {}); }
const tagHtml = t => !t ? '' : [t.deck && `<span class="btag deck">\ue00a ${t.deck.nouv ? 'Pour ton deck' : 'Nouvelle rareté'} · ${esc(t.deck.name)}${t.deck.more ? ' +' + t.deck.more : ''}</span>`,
  t.wish && '<span class="btag wish">\ue021 Dans tes souhaits</span>', t.fr.length && `<span class="btag fr">\ue011 ${esc(t.fr[0].pseudo)}${t.fr.length > 1 ? ' +' + (t.fr.length - 1) : ''} la cherche</span>`].filter(Boolean).join('');
const offerHtml = c => (c.tags?.fr || []).map(f => `<button class="pg sm dark bz-give" data-to="${esc(f.id)}">\ue011 Proposer à ${esc(f.pseudo)}</button>`).join('');
async function offer(c, to) { const f = (c.tags?.fr || []).find(x => x.id === to); if (!f) return; const T = await import('./trades.js'); T.proposeSheet(f, [c.id, c.r || '']); }
// carte en grand (avec sa finition) : toucher une carte déjà retournée
function zoom(c) {
  const ov = document.createElement('div'); ov.className = 'bzoom'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', cname(c.id));
  ov.innerHTML = `<div class="bz-card fin-${FIN(c.r) || 'n'}${lookCls(c.r)}${c.art < 0 ? ' ext-art' : ''}"><img src="${cardImg(c.art || c.id)}" alt=""></div><div class="bz-t"><b>${esc(cname(c.id))}</b><span>${esc(rfr(c.r))}${c.art ? (c.art < 0 ? ' · illustration étendue' : ' · illustration alternative') : ''}</span>${c.tags ? `<span class="bz-tags">${tagHtml(c.tags)}</span>` : ''}</div>${offerHtml(c) ? `<div class="row bz-offer">${offerHtml(c)}</div>` : ''}<button class="pg md dark bz-x">Fermer</button>`;
  document.body.appendChild(ov); const close = () => ov.remove(); ov.onclick = e => { const g = e.target.closest('.bz-give'); if (g) { close(); offer(c, g.dataset.to); return; } if (e.target === ov || e.target.closest('.bz-x')) close(); };
}
// ouverture en 3D (scenes/booster.html) : le sachet se déchire, les cartes sortent, on les retourne ; ensuite, le résumé habituel
function show3d(C3, s, pack, stage, again) {
  const FN = { '': 0, r: 1, sr: 2, ur: 3, scr: 4, fx: 5 }, cards = pack.map(c => { const t = c.tags || {}; return { im: c.art || c.id, nf: NAMEF(c.r) || '', name: cname(c.id), fin: c.art || isTop(c.r) ? 5 : FN[FIN(c.r)] ?? 0, l: rfr(c.r) + (c.art ? (c.art < 0 ? ' · illustration étendue' : ' · illustration alternative') : ''),
    mk: [t.deck && '\ue00a', t.wish && '\ue021', t.fr?.length && '\ue011'].filter(Boolean).join(''), mark: [t.deck && `${t.deck.nouv ? 'Pour ton deck' : 'Nouvelle rareté'} · ${t.deck.name}`, t.wish && 'Dans tes souhaits', t.fr?.length && `${t.fr[0].pseudo} la cherche`].filter(Boolean).join(' · ') }; });
  let x; const end = () => { x.close(); reveal(stage, pack, s.set_name, true); };
  x = C3.open('booster', { cards, set: s.set_name, cover: s.cover }, { fail: () => reveal(stage, pack, s.set_name), fini: end, again: () => { end(); again(s.set_name); } }, { cls: 'top' });
}
function reveal(stage, pack, set, quiet) { // quiet : cartes déjà retournées en 3D, on montre seulement le résumé
  stage.innerHTML = `<div class="brow">${pack.map((c, i) => `<button class="bcard${c.art || FIN(c.r) === 'fx' || (FIN(c.r) === 'scr' && c.r !== 'Secret Rare') ? ' tease' : ''}" data-i="${i}" style="--i:${i}" aria-label="Retourner la carte ${i + 1}"><span class="bc-in"><span class="bc-back"></span><span class="bc-face fin-${FIN(c.r) || 'n'}${lookCls(c.r)}${c.art ? (c.art < 0 ? ' alt-art ext-art' : ' alt-art') : ''}"><img src="${cardImg(c.art || c.id)}" alt="" decoding="async"></span></span></button>`).join('')}</div>
    <div class="bres" hidden><p class="sb center" id="bsum"></p><div class="row" style="gap:8px;justify-content:center"><button class="pg md" id="badd" disabled>Ajouté à ta collection \ue007</button><button class="pg md dark" id="bagain">Ouvrir un autre</button></div></div>`;
  stage.dataset.set = set;
  let n = 0; const flip = b => { if (b.classList.contains('up')) return zoom(pack[+b.dataset.i]); b.classList.add('up'); const c = pack[+b.dataset.i]; if (c.tags && tagHtml(c.tags)) b.insertAdjacentHTML('beforeend', `<span class="bmark" aria-hidden="true">${[c.tags.deck && '\ue00a', c.tags.wish && '\ue021', c.tags.fr.length && '\ue011'].filter(Boolean).join('')}</span>`); // petit repère sur la carte ; le détail est dans le résumé et en grand
    b.setAttribute('aria-label', `${cname(c.id)} · ${rfr(c.r)}`); if (FIN(c.r) && FIN(c.r) !== 'r') b.classList.add('shine');
    // mise en scène selon la rareté : rayons dorés (Super/Ultra), éclat argent (Secret), arc-en-ciel + éclair d'écran (très rare ou illustration alternative)
    const tier = c.art || FIN(c.r) === 'fx' || (FIN(c.r) === 'scr' && c.r !== 'Secret Rare') ? 'fx' : FIN(c.r) === 'scr' ? 'scr' : /^(ur|sr)$/.test(FIN(c.r)) ? 'ur' : '';
    if (tier && !quiet) { b.classList.add('gl-' + tier); b.classList.remove('tease'); if (tier === 'fx' && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const f = document.createElement('div'); f.className = 'bflash'; document.body.appendChild(f); setTimeout(() => f.remove(), 900); } buzz(tier === 'fx' ? [40, 50, 90] : tier === 'scr' ? [25, 40, 25] : 18); }
    if (!quiet) import('./audio.js').then(a => a.play(tier === 'fx' ? 'sum_fusion' : tier === 'scr' ? 'sum_link' : tier ? 'ui_notify' : FIN(c.r) ? 'card_flip_up' : 'card_move')).catch(() => {});
    if (++n === pack.length) { const best = pack.filter(c => FIN(c.r) && FIN(c.r) !== 'r'); const over = pack.filter(c => c.over).length, arts = pack.filter(c => c.art); stage.querySelector('#bsum').textContent = (best.length ? 'Brillantes : ' + best.map(c => `${cname(c.id)} (${rfr(c.r)})`).join(', ') : 'Pas de carte brillante cette fois.') + (arts.length ? ` · Illustration ${arts.some(c => c.art < 0) ? 'spéciale' : 'alternative'} : ${[...new Set(arts.map(c => cname(c.id)))].join(', ')}` : '') + (over ? ` · ${over} double${over > 1 ? 's' : ''} (déjà ${MAXC} exemplaires) → +${fmt(over * DUPE)} Ogors` : ''); if (over && pack.dupes) pack.dupes.then(r => { if (!r) stage.querySelector('#bsum').textContent += ' (Ogors indisponibles pour le moment)'; }); const tg = pack.filter((c, i) => c.tags && (c.tags.deck || c.tags.wish || c.tags.fr.length) && pack.findIndex(x => x.id === c.id && x.r === c.r) === i); // une ligne par carte
      if (tg.length) { const bs = stage.querySelector('#bsum'); bs.insertAdjacentHTML('afterend', `<div class="btg-l">${tg.map((c, i) => `<div class="pn row-p btg"><span class="grow"><b>${esc(cname(c.id))}</b> <span class="sb">${esc(rfr(c.r) || 'Commune')}</span><span class="btags in">${tagHtml(c.tags)}</span></span>${c.tags.fr.length ? `<button class="pg sm dark" data-offer="${pack.indexOf(c)}">\ue011 Proposer</button>` : ''}</div>`).join('')}</div>`);
        stage.querySelectorAll('[data-offer]').forEach(o => o.onclick = () => { const c = pack[+o.dataset.offer]; offer(c, c.tags.fr[0].id); }); }
      stage.querySelector('.bres').hidden = false; } };
  stage.querySelectorAll('.bcard').forEach(b => b.onclick = () => flip(b));
  stage.querySelector('.brow').insertAdjacentHTML('afterend', '<p class="sb center bflipall"><button class="lnk" id="ball">Tout retourner</button></p>');
  stage.querySelector('#ball').onclick = () => stage.querySelectorAll('.bcard:not(.up)').forEach((b, i) => setTimeout(() => flip(b), i * 160));
  stage.querySelector('.bres').insertAdjacentHTML('beforeend', '<p class="sb center" style="margin-top:6px">Touche une carte retournée pour la voir en grand.</p>');
  if (quiet) { stage.classList.add('quiet'); stage.querySelectorAll('.bcard').forEach(flip); stage.querySelector('.bflipall').remove(); } else stage.classList.remove('quiet');
}

// ---- Versions rares à trouver pour un deck : pour chaque carte, les éditions qui l'ont en plus rare que ta meilleure version ----
export const RK = r => ['', 'r', 'sr', 'ur', 'scr', 'fx'].indexOf(FIN(r) || '');
const bestRank = id => { const P = S.data.prints?.[id]; return P ? Math.max(0, ...Object.keys(P).filter(r => P[r] > 0).map(RK)) : 0; };
export function missingHtml(hdr, d) {
  if (!d) return hdr('Versions rares à trouver') + '<div class="pn empty">Deck introuvable</div>';
  return hdr('Versions rares à trouver', esc(d.name).toUpperCase(), 'back') + `<div class="dmiss"><p class="sb" id="dminfo">Recherche des éditions…</p><div id="dml" class="list"></div></div>`;
}
export async function missingMount(d) {
  const box = document.getElementById('dml'), info = document.getElementById('dminfo'); if (!box || !d) return;
  const ids = Object.keys(needs(curVer(d))).map(Number); if (!ids.length) { info.textContent = 'Ce deck est vide.'; return; }
  let rows = [], sets = []; try { await ensure(ids).catch(() => {}); [rows, sets] = await Promise.all([(await api()).where(ids), setsList()]); } catch (e) { info.textContent = 'Impossible de chercher les éditions (connexion ?)'; return; }
  if (!document.body.contains(box)) return;
  const ok = new Set(sets.map(s => s.set_name)), year = Object.fromEntries(sets.map(s => [s.set_name, (s.released || '').slice(0, 4)]));
  const L = ids.map(id => { const best = bestRank(id), by = {}; rows.filter(r => r.card_id === id && ok.has(r.set_name) && RK(r.rarity) > best).forEach(r => { (by[r.set_name] ||= new Set()).add(r.rarity); });
    return [id, best, Object.entries(by).map(([s, rs]) => [s, [...rs]]).sort((a, b) => Math.max(...b[1].map(RK)) - Math.max(...a[1].map(RK)) || (year[a[0]] || '9').localeCompare(year[b[0]] || '9'))]; }).filter(x => x[2].length)
    .sort((a, b) => cname(a[0]).localeCompare(cname(b[0])));
  const done = ids.length - L.length;
  info.textContent = L.length ? `${L.length} carte${L.length > 1 ? 's' : ''} existe${L.length > 1 ? 'nt' : ''} en plus rare que ta meilleure version${done ? ` · ${done} déjà au top` : ''} · touche une édition pour ouvrir son booster` : 'Tu as déjà la version la plus rare disponible de chaque carte \ue007';
  const lab = k => ['Normale', 'Rare', 'Super Rare', 'Ultra Rare', 'Secret Rare', 'Très rare'][k];
  box.innerHTML = L.map(([id, best, E]) => `<div class="pn dm-c"><img class="dm-i" src="/card-img/small/${id}.jpg" alt="" loading="lazy"><div class="grow" style="min-width:0"><div class="nm">${esc(cname(id))} <span class="sb">· ta meilleure : ${lab(best)}</span></div>
      <div class="dm-e">${E.slice(0, 8).map(([s, rs]) => `<a class="chip dm-s up" href="#/booster?set=${encodeURIComponent(s)}">${esc(s)}${year[s] ? ` <span class="sb">${year[s]}</span>` : ''}<small>${esc(rs.map(rfr).join(', '))}</small></a>`).join('')}${E.length > 8 ? `<span class="sb">+ ${E.length - 8} autres</span>` : ''}</div></div><button class="lnk dm-w" data-wn="${id}" data-wr=">${({ 0: 'sr', 1: 'sr', 2: 'ur', 3: 'scr', 4: 'fx' })[best] || 'fx'}" aria-label="Prévenir-moi">\ue01a Prévenir-moi</button></div>`).join('');
  // « Prévenir-moi » : souhait d'une version plus rare que la mienne (repérée dans les boosters, et mes amis sont prévenus de me la proposer)
  box.onclick = async e => { const w = e.target.closest('[data-wn]'); if (!w) return; w.disabled = true;
    try { const T = await import('./trades.js'); await T.toggleWish(+w.dataset.wn, true, w.dataset.wr); w.textContent = '\ue007 Dans tes souhaits'; toast(`Tu seras prévenu : ${cname(+w.dataset.wn)} (${wishLabel(w.dataset.wr)})`); } catch (er) { toast(er.message); w.disabled = false; } };
}
// toutes les éditions (proposées en booster) où trouver une carte, des raretés les plus fortes aux plus faibles
export async function findVersions(id, box) {
  box.innerHTML = '<p class="sb">Recherche des éditions…</p>';
  try { const [rows, sets] = await Promise.all([(await api()).where([id]), setsList()]); const ok = new Set(sets.map(s => s.set_name)), year = Object.fromEntries(sets.map(s => [s.set_name, (s.released || '').slice(0, 4)]));
    const by = {}; rows.filter(r => r.card_id === id && ok.has(r.set_name)).forEach(r => { (by[r.set_name] ||= new Set()).add(r.rarity); });
    const best = (S.data.prints?.[id] && Math.max(...Object.keys(S.data.prints[id]).map(RK))) || 0;
    const E = Object.entries(by).map(([s, rs]) => [s, [...rs]]).sort((a, b) => Math.max(...b[1].map(RK)) - Math.max(...a[1].map(RK)) || (year[a[0]] || '9').localeCompare(year[b[0]] || '9'));
    box.innerHTML = E.length ? `<div class="dm-e">${E.map(([s, rs]) => { const up = Math.max(...rs.map(RK)) > best; return `<a class="chip dm-s ${up ? 'up' : ''}" href="#/booster?set=${encodeURIComponent(s)}">${esc(s)}${year[s] ? ` <span class="sb">${year[s]}</span>` : ''}<small>${esc(rs.map(rfr).join(', '))}${up ? ' · plus rare que les tiennes' : ''}</small></a>`; }).join('')}</div>` : '<p class="sb">Cette carte n’est dans aucun booster proposé.</p>';
  } catch (e) { box.innerHTML = '<p class="sb">Impossible de chercher les éditions (connexion ?)</p>'; }
}

// ---- Albums par édition : progression (cartes différentes possédées / cartes de l'édition) et récompense à 100 % ----
const owned = () => Object.keys(S.data.collection || {}).filter(id => S.data.collection[id] > 0).map(Number);
const AL = { lim: 60 };
// anneau de progression doré, ou sceau d'or quand l'édition est complète
const ring = (p, ok) => ok ? '<img class="alb-seal" src="/img/ui/sceau.webp" alt="Complet" width="64" height="64">' : `<span class="alb-ring" style="--p:${p}" role="img" aria-label="${p} %"><b>${p}<small>%</small></b></span>`;
const ghosts = n => Array.from({ length: n }, () => '<span class="pn alb-c ghost" aria-hidden="true"><span class="alb-fan"><i></i><i></i><i></i></span><span class="grow"><i class="gl"></i><i class="gl s"></i></span><span class="alb-ring"></span></span>').join('');
export function albumsHtml(hdr) { return hdr('Albums', 'PAR ÉDITION', 'back') + `<div class="alb"><p class="sb" id="alinfo">Calcul de ta progression…</p><div id="all" class="alb-g" aria-busy="true">${ghosts(6)}</div></div>`; }
export async function albumsMount() {
  const box = document.getElementById('all'), info = document.getElementById('alinfo'); if (!box) return;
  const ids = owned(); if (!ids.length) { info.textContent = 'Ta collection est vide : ouvre des boosters pour commencer tes albums.'; return; }
  let L = [], sets = []; try { [L, sets] = await Promise.all([(await api()).albums(ids), setsList()]); } catch (e) { info.textContent = 'Impossible de calculer (connexion ?)'; return; }
  if (!document.body.contains(box)) return;
  const meta = Object.fromEntries(sets.map(s => [s.set_name, s])), done = (S.data.albums ||= {});
  L.sort((x, y) => y.owned - x.owned || y.owned / y.total - x.owned / x.total); // le plus de cartes possédées d'abord
  const full = L.filter(a => a.owned >= a.total).length;
  info.textContent = `${L.length} édition${L.length > 1 ? 's' : ''} commencée${L.length > 1 ? 's' : ''}${full ? ` · ${full} complète${full > 1 ? 's' : ''}` : ''} · une édition terminée rapporte jusqu’à ${fmt(5000)} Ogors`;
  box.removeAttribute('aria-busy');
  box.innerHTML = L.map((a, i) => { const p = Math.floor(a.owned / a.total * 100), m = meta[a.set_name] || {}, ok = a.owned >= a.total;
    const fan = [...new Set(a.picks || [])].slice(0, 3); while (fan.length < 3 && m.cover && !fan.includes(m.cover)) fan.push(m.cover); // 3 de mes cartes de l'édition
    return `<a class="pn alb-c ${ok ? 'full' : ''}" href="#/album/${encodeURIComponent(a.set_name)}" style="--i:${Math.min(i, 12)}"><span class="alb-fan">${fan.map(id => `<img src="/card-img/small/${id}.jpg" alt="" loading="lazy">`).join('')}</span>
      <span class="grow" style="min-width:0"><span class="nm alb-n">${esc(a.set_name)}</span><span class="sb">${m.released ? m.released.slice(0, 4) + ' · ' : ''}<b class="num">${a.owned}</b> / ${a.total} cartes${ok && done[a.set_name] ? ' · récompense reçue' : ''}</span></span>${ring(p, ok)}</a>`; }).join('');
}
export function albumHtml(hdr, set) { return hdr(set, 'ALBUM', 'back') + `<div class="alb"><div class="pn row-p alb-h" id="alh"><span class="alb-ring"></span><span class="grow"><i class="gl"></i><i class="gl s"></i></span></div><div id="alc" class="cgrid alb-cards" aria-busy="true">${'<span class="cg slot ghost"></span>'.repeat(12)}</div></div>`; }
export async function albumMount(set) {
  const head = document.getElementById('alh'), grid = document.getElementById('alc'); if (!head) return;
  let rows = []; try { rows = await (await api()).cards(set); } catch (e) { head.innerHTML = '<p class="sb">Impossible de charger l’édition (connexion ?)</p>'; return; }
  if (!document.body.contains(head)) return;
  const ids = [...new Set(rows.map(r => +r.card_id))], have = new Set(owned()), n = ids.filter(id => have.has(id)).length, ok = n >= ids.length && ids.length > 0;
  await ensure(ids.slice(0, 400)).catch(() => {});
  const best = id => { const rs = rows.filter(r => +r.card_id === id).map(r => r.rarity); return rs.sort((a, b) => RK(b) - RK(a))[0] || ''; };
  ids.sort((a, b) => (have.has(b) - have.has(a)) || cname(a).localeCompare(cname(b)));
  const draw = () => { const p = Math.floor(n / Math.max(1, ids.length) * 100); grid.removeAttribute('aria-busy');
    head.innerHTML = `${ring(p, ok)}<div class="grow"><div class="nm"><b class="num">${n}</b> / ${ids.length} cartes</div><span class="sb">${ok ? 'Édition complète' : `Encore ${ids.length - n} à trouver`}</span></div><a class="pg sm dark" href="#/classeur/${encodeURIComponent(set)}">\ue026 Classeur</a>${ok ? (S.data.albums?.[set] ? '<span class="sb">\ue007 Récompense reçue</span>' : '<button class="pg sm" id="alclaim">\ue008 Récupérer</button>') : `<a class="pg sm dark" href="#/booster?set=${encodeURIComponent(set)}">Booster</a>`}`;
    grid.innerHTML = ids.slice(0, AL.lim).map(id => have.has(id) ? `<span class="cg" title="${esc(cname(id))}"><span class="ycw grid-vc"><img class="ycard in" src="/card-img/small/${id}.jpg" alt="${esc(cname(id))}" loading="lazy"></span></span>`
      : `<span class="cg slot" title="${esc(cname(id))} : à trouver"><img class="slot-a" src="/card-img/small/${id}.jpg" alt="" loading="lazy"><span class="slot-t"><b>${esc(cname(id))}</b><i>${esc(rfr(best(id)))}</i></span></span>`).join('') + (ids.length > AL.lim ? `<button class="pg md dark cmore" id="almore">Afficher ${Math.min(60, ids.length - AL.lim)} de plus</button>` : '');
    const more = document.getElementById('almore'); if (more) more.onclick = () => { AL.lim += 60; draw(); };
    const c = document.getElementById('alclaim'); if (c) c.onclick = async () => { c.disabled = true;
      try { if (!(await whoami())) throw new Error('Connecte-toi à ton compte en ligne pour recevoir tes Ogors'); const r = await (await import('./online.js')).api.ogorsAlbum(set, [...have]); setBal(r.balance);
        (S.data.albums ||= {})[set] = Date.now(); save(); toast(r.gained ? `\ue008 Album complet : +${fmt(r.gained)} Ogors` : 'Récompense déjà reçue'); draw(); } catch (er) { toast(er.message); c.disabled = false; } }; };
  AL.lim = 60; draw();
}
