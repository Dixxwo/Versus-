// Cosmétiques : catalogue, ce qui est débloqué, et l'accès « tout débloqué » donné par le compte créateur (vérifié par le serveur).
import { S, esc, save, toast } from './core.js';
import { PUZZLES } from './sim/puzzles.js';

export const KINDS = [['ring', 'Anneaux d’avatar'], ['sleeve', 'Sleeves'], ['card', 'Effets sur les cartes'], ['arrow', 'Flèches d’attaque'], ['summon', 'Effets d’invocation'], ['title', 'Titres'], ['badge', 'Badges'], ['frame', 'Cadres des menus'], ['banner', 'Bannières de profil'], ['victory', 'Écrans de victoire']];
export const RARE = { 0: 'Offert', 1: 'Commun', 2: 'Rare', 3: 'Épique', 4: 'Légendaire' };
// how : comment le débloquer (les quêtes et les défis donneront ces récompenses)
export const CATALOG = [
  ['ring-or', 'ring', 'Néon d’or', 1, 'Finir les Défis Débutant'], ['ring-feu', 'ring', 'Brasier', 1, 'Gagner 3 duels d’affilée'],
  ['ring-lianes', 'ring', 'Lianes sacrées', 1, 'Créer 5 decks'], ['ring-maree', 'ring', 'Marée', 2, 'Gagner 10 duels en ligne'],
  ['ring-orage', 'ring', 'Orage', 4, 'Gagner 10 duels d’affilée'], ['ring-runes', 'ring', 'Runes du Pharaon', 4, 'Finir tous les Défis'],
  ['sl-obsidienne', 'sleeve', 'Obsidienne et or', 0, ''], ['sl-magma', 'sleeve', 'Magma', 2, 'Gagner 5 duels d’affilée'],
  ['sl-abysses', 'sleeve', 'Abysses', 2, 'Gagner 25 duels en ligne'], ['sl-foret', 'sleeve', 'Forêt ancienne', 2, 'Avoir 100 cartes en collection'],
  ['sl-tempete', 'sleeve', 'Tempête', 3, 'Infliger 8000 dégâts d’un coup'], ['sl-pharaon', 'sleeve', 'Pharaon', 4, 'Finir les Défis Expert'],
  ['cd-feu', 'card', 'Feu', 2, 'Finir les Défis Intermédiaire'], ['cd-eau', 'card', 'Eau', 3, 'Gagner sans perdre un seul PV'],
  ['cd-foudre', 'card', 'Foudre', 3, 'Gagner au tour 2'], ['cd-lianes', 'card', 'Lianes', 3, 'Faire 5 Invocations Spéciales en un tour'],
  ['cd-neon', 'card', 'Néon rose', 3, 'Gagner avec moins de 1000 PV'],
  ['ar-flamme', 'arrow', 'Flamme', 2, 'Finir les Défis Avancé'], ['ar-torrent', 'arrow', 'Torrent', 3, 'Gagner 50 duels en ligne'],
  ['ar-eclair', 'arrow', 'Éclair', 4, 'Gagner 10 duels d’affilée'], ['ar-or', 'arrow', 'Néon d’or', 2, 'Gagner en 2 contre 2 avec un ami'],
  ['inv-yeux-bleus', 'summon', 'Éclair blanc', 3, 'Gagner 5 duels avec un deck Yeux Bleus'], ['inv-magicien', 'summon', 'Arcanes', 3, 'Gagner 5 duels avec un deck Magicien Sombre'],
  ['inv-branded', 'summon', 'Marque écarlate', 3, 'Gagner 5 duels avec un deck Branded'], ['inv-salamandre', 'summon', 'Brasier ardent', 3, 'Gagner 5 duels avec un deck Salamangrande'],
  ['inv-archdemon', 'summon', 'Écarlate démoniaque', 3, 'Gagner 5 duels avec un deck Dragon Rouge Archdémon'], ['inv-naturia', 'summon', 'Souffle de Naturia', 3, 'Gagner 5 duels avec un deck Naturia'],
  ['inv-heros', 'summon', 'Éclat héroïque', 3, 'Gagner 5 duels avec un deck Héros Élémentaire'],
  // Défi du jour : variantes de couleur et titres (aucun nouveau dessin à produire)
  ['ring-emeraude', 'ring', 'Néon émeraude', 2, 'Réussir 7 défis du jour'], ['cd-saphir', 'card', 'Néon saphir', 3, 'Réussir 30 défis du jour'], ['ar-rubis', 'arrow', 'Néon rubis', 4, 'Réussir 100 défis du jour'],
  ['t-stratege', 'title', 'Stratège', 1, 'Réussir 10 défis du jour'], ['t-infatigable', 'title', 'Infatigable', 2, 'Faire une série de 7 jours de défis du jour'],
  ['t-pharaon', 'title', 'Pharaon des énigmes', 4, 'Réussir 50 défis du jour'], ['t-maitre', 'title', 'Maître des énigmes', 3, 'Finir les Défis Maître'],
  // sobres : un détail de couleur, rien de plus
  ['bd-ankh', 'badge', 'Ânkh', 1, 'Gagner un duel en ligne'], ['bd-oeil', 'badge', 'Œil d’Horus', 2, 'Réussir 3 défis du jour'],
  ['bd-pyramide', 'badge', 'Pyramide', 2, 'Avoir 300 cartes en collection'], ['bd-soleil', 'badge', 'Soleil de Râ', 4, 'Gagner 50 duels'],
  ['fr-emeraude', 'frame', 'Émeraude', 1, 'Gagner 3 duels en ligne'], ['fr-saphir', 'frame', 'Saphir', 2, 'Réussir 15 défis du jour'],
  ['fr-rubis', 'frame', 'Rubis', 2, 'Gagner 20 duels'], ['fr-argent', 'frame', 'Argent lunaire', 3, 'Créer 10 decks'],
  ['bn-nuit', 'banner', 'Nuit étoilée', 1, 'Gagner 5 duels en ligne'], ['bn-sable', 'banner', 'Dunes', 2, 'Réussir 12 défis'],
  ['bn-oeil', 'banner', 'Regard d’Horus', 3, 'Gagner 15 duels en ligne'],
  ['vi-azur', 'victory', 'Azur', 2, 'Gagner 30 duels'], ['vi-emeraude', 'victory', 'Émeraude', 2, 'Gagner 3 duels en 2 contre 2'],
  ['vi-pourpre', 'victory', 'Pourpre royal', 4, 'Gagner 100 duels']
].map(([id, kind, name, rare, how]) => ({ id, kind, name, rare, how }));

const C = () => (S.data.cosmetics ||= { earned: [], equipped: {}, access: null, hideOthers: false, feats: {} });
// ---- Quêtes : chaque cosmétique a sa condition, vérifiée sur tes duels, tes decks, ta collection et tes défis ----
const wins = f => S.data.matches.filter(m => m.result === 'W' && f(m)).length;
const best = () => { let s = 0, b = 0; for (const m of [...S.data.matches].sort((a, b) => a.date - b.date)) { if (m.result === 'W') b = Math.max(b, ++s); else s = 0; } return b; };
const online = m => /^(on|sim)-/.test(m.id || '');
const lvl = n => { const p = PUZZLES.filter(x => n == null || x.lvl === n); return [p.filter(x => (S.data.puzzles || {})[x.id]).length, p.length]; };
const feat = k => [C().feats?.[k] ? 1 : 0, 1];
const ARCH = (deckId, a) => { const A = [].concat(a); const d = S.data.decks.find(x => x.id === deckId); if (!d) return false; const v = d.vers?.[d.vers.length - 1]; let n = 0; for (const [id, q] of Object.entries(v?.main || {})) if (A.includes(S.cards.get(+id)?.arch || '')) n += q; return n >= 6; };
const coll = () => Object.values(S.data.collection || {}).reduce((a, b) => a + (+b || 0), 0);
const daily = () => Object.keys(S.data.daily?.done || {}).sort();
const dailyBest = () => { let b = 0, s = 0, prev = null; for (const k of daily()) { const t = Date.parse(k + 'T12:00:00Z'); s = prev != null && t - prev < 1.5 * 864e5 ? s + 1 : 1; b = Math.max(b, s); prev = t; } return b; };
const ARCHS = { 'inv-yeux-bleus': 'Blue-Eyes', 'inv-magicien': 'Dark Magician', 'inv-branded': 'Branded', 'inv-salamandre': 'Salamangreat', 'inv-archdemon': ['Resonator', 'Archfiend', 'Red Dragon Archfiend'], 'inv-naturia': 'Naturia', 'inv-heros': ['Elemental HERO', 'HERO', 'Masked HERO', 'Vision HERO'] };
// thèmes d'archétype qui vont avec ce deck (même règle que les quêtes : 6 cartes de l'archétype)
export const packsFor = deckId => Object.keys(ARCHS).filter(id => ARCH(deckId, ARCHS[id]));
const QUEST = {
  'ring-emeraude': () => [daily().length, 7], 'cd-saphir': () => [daily().length, 30], 'ar-rubis': () => [daily().length, 100],
  't-stratege': () => [daily().length, 10], 't-infatigable': () => [dailyBest(), 7], 't-pharaon': () => [daily().length, 50], 't-maitre': () => lvl(4),
  'ring-or': () => lvl(0), 'cd-feu': () => lvl(1), 'ar-flamme': () => lvl(2), 'sl-pharaon': () => lvl(3), 'ring-runes': () => lvl(),
  'ring-feu': () => [best(), 3], 'sl-magma': () => [best(), 5], 'ring-orage': () => [best(), 10], 'ar-eclair': () => [best(), 10],
  'ring-maree': () => [wins(online), 10], 'sl-abysses': () => [wins(online), 25], 'ar-torrent': () => [wins(online), 50],
  'ar-or': () => [wins(m => m.format === '2v2' && !!m.mate), 1],
  'bd-ankh': () => [wins(online), 1], 'bd-oeil': () => [daily().length, 3], 'bd-pyramide': () => [coll(), 300], 'bd-soleil': () => [wins(() => 1), 50],
  'fr-emeraude': () => [wins(online), 3], 'fr-saphir': () => [daily().length, 15], 'fr-rubis': () => [wins(() => 1), 20], 'fr-argent': () => [S.data.decks.filter(d => !d.archived).length, 10],
  'bn-nuit': () => [wins(online), 5], 'bn-sable': () => [lvl()[0], 12], 'bn-oeil': () => [wins(online), 15],
  'vi-azur': () => [wins(() => 1), 30], 'vi-emeraude': () => [wins(m => m.format === '2v2'), 3], 'vi-pourpre': () => [wins(() => 1), 100],
  'ring-lianes': () => [S.data.decks.filter(d => !d.archived).length, 5], 'sl-foret': () => [coll(), 100],
  'sl-tempete': () => feat('big'), 'cd-eau': () => feat('nolp'), 'cd-foudre': () => feat('t2'), 'cd-lianes': () => feat('sp5'), 'cd-neon': () => feat('low')
};
for (const id in ARCHS) QUEST[id] = () => [wins(m => ARCH(m.deckId, ARCHS[id])), 5];
export const progress = id => { const [a, b] = QUEST[id]?.() || [0, 1]; return [Math.min(a, b), b]; };
// à appeler après un duel, un défi, un deck créé… : débloque ce qui vient d'être gagné
export function checkQuests() {
  const c = C(), got = [];
  for (const it of CATALOG) { if (!it.rare || c.earned.includes(it.id)) continue; const [a, b] = progress(it.id); if (a >= b) { c.earned.push(it.id); got.push(it.name); } }
  if (got.length) { save(); setTimeout(() => toast('✨ Cosmétique débloqué : ' + got.join(', ')), 1600); }
  return got;
}
// exploits faits pendant un duel du simulateur (pas contre soi-même en IA contre IA ni en revoyant une partie)
export function addFeats(f) { const c = C(); c.feats ||= {}; let n = 0; for (const k of f) if (!c.feats[k]) { c.feats[k] = 1; n++; } if (n) save(); checkQuests(); }
export const allOpen = () => { const a = C().access; return !!(a && a.granted && a.enabled); };
export const owned = id => { const it = CATALOG.find(x => x.id === id); return !!it && (it.rare === 0 || allOpen() || C().earned.includes(id)); };
export const equipped = kind => { const id = C().equipped[kind]; return id && owned(id) ? id : null; }; // un objet repris (accès coupé) n'est plus porté

// ce que je porte : { ring, sleeve, card, arrow } (seulement ce qui est débloqué)
// badges : médaillons d'or rendus en 3D (Blender, /home/claude/cosm/v2/emblems.py)
export const badgeImg = (id, cls = 'fbadge') => ID.has(id) && id.startsWith('bd-') ? `<img class="${cls}" src="img/cos/${id}.webp" alt="" aria-hidden="true">` : '';
// blason et étincelles de l'écran de victoire
export const victoryHtml = id => ID.has(id) && id.startsWith('vi-') ? `<span class="vi-sp" aria-hidden="true">${'<i></i>'.repeat(14)}</span><img class="vi-crest" src="img/cos/${id}.webp" alt="" aria-hidden="true">` : '';
export const badgeOf = p => othersCos(p?.avatar).badge || '';
// cadres : on teinte seulement le liseré doré des panneaux (jamais le plateau)
const FRAME = { 'fr-emeraude': 'hue-rotate(80deg) saturate(1.05) drop-shadow(0 0 2.5px rgba(90,230,140,.55))', 'fr-saphir': 'hue-rotate(175deg) saturate(.95) brightness(1.05) drop-shadow(0 0 2.5px rgba(110,170,255,.6))', 'fr-rubis': 'hue-rotate(-38deg) saturate(1.45) drop-shadow(0 0 2.5px rgba(255,80,90,.55))', 'fr-argent': 'grayscale(1) brightness(1.15) drop-shadow(0 0 2.5px rgba(220,230,255,.5))' };
export const applyCos = () => { const f = FRAME[equipped('frame')]; f ? document.body.style.setProperty('--frf', f) : document.body.style.removeProperty('--frf'); };
// titre d'un autre joueur (reçu avec son avatar, vérifié dans le catalogue)
export const titleOf = p => { const id = othersCos(p?.avatar).title; return id ? CATALOG.find(x => x.id === id).name : ''; };
export const myTitle = () => { const id = equipped('title'); return id ? CATALOG.find(x => x.id === id).name : ''; };
// cosmétiques portés : ceux du profil, remplacés par ceux du deck joué (sleeve, effet sur les cartes, flèche, invocation)
export const DECK_KINDS = ['sleeve', 'card', 'arrow', 'summon'];
const deckOf = id => id && S.data.decks.find(x => x.id === id);
export const myCos = deckId => { const o = Object.fromEntries(KINDS.map(([k]) => [k, equipped(k)]).filter(x => x[1])); const dc = deckOf(deckId)?.cos || {};
  for (const k of DECK_KINDS) { const v = dc[k]; if (v === 'none') delete o[k]; else if (v && owned(v)) o[k] = v; } return o; };
// pour l'adversaire : son deck envoie ses choix, qui remplacent ceux de son profil
export const withDeckCos = (base, cos) => { if (!cos) return base; const d = othersCos({ cos }), o = { ...base }; for (const k of DECK_KINDS) d[k] ? o[k] = d[k] : delete o[k]; return o; };
const ID = new Set(CATALOG.map(x => x.id));
// ce qu'un autre joueur porte (reçu avec son avatar) : noms inconnus ignorés, rien si je les masque
export const othersCos = av => { if (C().hideOthers || !av?.cos) return {}; const o = {}; for (const [k] of KINDS) { const id = av.cos[k]; if (typeof id === 'string' && ID.has(id) && CATALOG.find(x => x.id === id).kind === k) o[k] = id; } return o; };
const share = () => import('./online.js').then(o => o.syncAvatar()).catch(() => {});
// boutique : Communs, Rares et Épiques s'achètent aussi en Ogors (même liste que app.cosmetic_prices sur le serveur) ; Légendaires et titres restent des quêtes
const SHOP = { 1: 2000, 2: 5000, 3: 10000 };
export const price = x => x.kind !== 'title' && SHOP[x.rare] || 0;
async function restoreBought() { try { const o = await api(); if (!o) return 0; const L = await o.ogorsTx(); let n = 0; for (const t of L) if (t.kind === 'cosmetic' && !C().earned.includes(t.ref) && ID.has(t.ref)) { C().earned.push(t.ref); n++; } if (n) save(); return n; } catch (e) { return 0; } }
async function api() { const o = await import('./online.js'); return (await o.whoami()) ? o.api : null; }
export async function refreshAccess() { try { const a = await api(); if (a) { C().access = await a.cosMe(); save(); } } catch (e) {} return C().access; }

const tg = (act, v, on, lab) => `<button class="tgl ${on ? 'on' : ''}" data-cos="${act}" data-v="${esc(v)}" role="switch" aria-checked="${!!on}" aria-label="${esc(lab)}"><i></i></button>`;
export const questLine = () => { const Q = CATALOG.filter(x => x.rare), n = Q.filter(x => C().earned.includes(x.id) || progress(x.id)[0] >= progress(x.id)[1]).length; return `${n} sur ${Q.length} réussies · chaque quête débloque un cosmétique`; };
export const summary = () => { const n = CATALOG.filter(x => owned(x.id)).length, e = Object.keys(myCos()).length; return `${n} sur ${CATALOG.length} débloqués · ${e} équipé${e > 1 ? 's' : ''}`; };
// aperçu de chaque objet, dessiné en vrai (effets en direct)
const SAMPLE = 46986414; // carte d'exemple pour les effets
function preview(x, av) {
  if (x.kind === 'ring') return `<span class="avw" data-cfx="${x.id}">${av}</span>`;
  if (x.kind === 'sleeve') return `<img class="cos-sl" src="img/cos/${x.id}.webp" alt="">`;
  if (x.kind === 'card') return `<span class="cos-cd" data-cfx="${x.id}"><img src="/card-img/small/${SAMPLE}.jpg" alt="" loading="lazy"></span>`;
  if (x.kind === 'badge') return `<span class="cos-bd">${badgeImg(x.id, 'fbadge lg')}</span>`;
  if (x.kind === 'frame') return `<span class="cos-fr" style="--frf:${FRAME[x.id]}"><span class="pn"></span></span>`;
  if (x.kind === 'banner') return `<span class="cos-bn pid" data-bn="${x.id}"></span>`;
  if (x.kind === 'victory') return `<span class="cos-vi" data-vi="${x.id}">${victoryHtml(x.id)}<b>Victoire</b></span>`;
  if (x.kind === 'title') return `<span class="cos-title">${esc(x.name)}</span>`;
  if (x.kind === 'summon') return `<span class="cos-inv" data-cfx="${x.id}"><img src="/card-img/small/${SAMPLE}.jpg" alt="" loading="lazy"></span>`;
  return `<span class="cos-ar" data-cfx="${x.id}"></span>`;
}
export function pageHtml(hdr, av) {
  checkQuests();
  const head = `<div class="cos-top" id="cosadm"></div><div class="pn row-p cos-opt"><div class="grow"><div class="nm" style="font-size:14px">Voir les cosmétiques des autres joueurs</div><div class="sb">Anneaux, sleeves, effets et flèches de tes amis</div></div>${tg('oth', '', !C().hideOthers, 'Voir les cosmétiques des autres')}</div>`;
  return hdr('Mes cosmétiques', summary().toUpperCase(), 'back', '<a href="#/quetes" class="pg sm">Quêtes</a>') + `<div class="cospage">${head}${KINDS.map(([k, lab]) => `<div class="lab cos-h">${lab.toUpperCase()}</div><div class="cos-grid">${CATALOG.filter(x => x.kind === k).map(x => { const o = owned(x.id), on = C().equipped[k] === x.id && o, [p, q] = progress(x.id);
    return `<div class="pn cos-c ${o ? '' : 'lock'} ${on ? 'on' : ''}"><div class="cos-pv">${preview(x, av)}${o ? '' : '<span class="cos-lk" aria-hidden="true">🔒</span>'}</div><div class="cos-b"><span class="r r${x.rare}">${RARE[x.rare]}</span><span class="nm">${esc(x.name)}</span><span class="sb">${o ? (on ? 'Équipé' : 'Débloqué') : esc(x.how) + (q > 1 ? ` · ${p}/${q}` : '')}</span></div>${o ? `<button class="pg sm ${on ? 'dark' : ''}" data-cos="eq" data-v="${x.id}">${on ? 'Désactiver' : 'Activer'}</button>` : price(x) ? `<button class="pg sm dark cos-buy" data-cos="buy" data-v="${x.id}"><img class="ogi" src="img/ogor.webp" alt="">${price(x).toLocaleString('fr-FR')}</button>` : ''}</div>`; }).join('')}</div>`).join('')}</div>`;
}
// ---- Page des quêtes : chaque quête, sa progression et sa récompense (même en mode créateur) ----
const KIND1 = { ring: 'Anneau', sleeve: 'Sleeve', card: 'Effet de carte', arrow: 'Flèche', summon: 'Effet d’invocation', title: 'Titre' };
export function questsHtml(hdr, av) {
  checkQuests();
  const Q = CATALOG.filter(x => x.rare).map(x => { const [p, q] = progress(x.id), done = C().earned.includes(x.id) || p >= q; return { x, p, q, done }; })
    .sort((a, b) => a.done - b.done || b.p / b.q - a.p / a.q);
  const n = Q.filter(e => e.done).length;
  return hdr('Quêtes', `${n} SUR ${Q.length} RÉUSSIES`) + `<div class="cospage"><div id="wkq" class="wkq-l"><p class="sb">Chargement des quêtes de la semaine…</p></div><div class="cos-grid qgrid">${Q.map(({ x, p, q, done }) => `<div class="pn qc ${done ? 'done' : ''}">
    <div class="qc-pv">${preview(x, av)}</div>
    <div class="qc-b"><span class="r r${x.rare}">${RARE[x.rare]}</span><span class="nm">${esc(x.how)}</span><span class="sb">Récompense : ${KIND1[x.kind]} ${esc(x.name)}</span>
    <span class="qbar" role="progressbar" aria-valuemin="0" aria-valuemax="${q}" aria-valuenow="${p}"><i style="width:${Math.round(p / q * 100)}%"></i></span><span class="sb qn">${done ? '✓ Réussie' : q > 1 ? `${p} / ${q}` : 'À faire'}</span></div></div>`).join('')}</div></div>`;
}
async function fillAdmin() {
  const box = document.getElementById('cosadm'); if (!box) return; const a = await refreshAccess(); let friends = [];
  if (a?.admin) { try { friends = await (await api()).cosGrants(); } catch (e) {} }
  if (!document.body.contains(box)) return;
  box.innerHTML = a?.admin ? `<div class="pn row-p"><div class="grow"><div class="nm" style="font-size:14px">Tout débloquer (créateur)</div><div class="sb">Coupe-le pour débloquer les cosmétiques comme tout le monde</div></div>${tg('all', '', a.enabled, 'Tout débloquer')}</div>
      <div class="lab cos-h">DONNER L’ACCÈS À MES AMIS</div><div class="cos-fr">${friends.length ? friends.map(f => `<div class="pn row-p"><div class="grow nm" style="font-size:14px">${esc(f.pseudo)}</div>${tg('fr', f.id, f.granted, 'Accès pour ' + f.pseudo)}</div>`).join('') : '<p class="sb">Aucun ami pour l’instant.</p>'}</div>`
    : a?.granted ? `<div class="pn row-p"><div class="grow"><div class="nm" style="font-size:14px">Tout débloqué (accès offert)</div><div class="sb">Coupe-le pour les débloquer toi-même</div></div>${tg('all', '', a.enabled, 'Tout débloqué')}</div>` : '';
}
export function pageMount(rerender) {
  fillAdmin(); restoreBought().then(n => n && rerender());
  const root = document.querySelector('.cospage'); if (!root) return;
  root.onclick = async e => { const b = e.target.closest('[data-cos]'); if (!b) return; const { cos } = b.dataset, v = b.dataset.v;
    if (cos === 'eq') { const it = CATALOG.find(x => x.id === v); if (!owned(v)) return toast(it.how); const eq = C().equipped; eq[it.kind] = eq[it.kind] === v ? null : v; save(); share(); applyCos(); return rerender(); }
    if (cos === 'buy') { const it = CATALOG.find(x => x.id === v); if (!it || owned(v) || !price(it)) return;
      const o = await api(); if (!o) return toast('Connecte-toi à ton compte en ligne pour utiliser tes Ogors');
      const { confirmBox } = await import('./core.js'); if (!await confirmBox(`Acheter « ${it.name} » pour ${price(it).toLocaleString('fr-FR')} Ogors ?`, 'Acheter', false, 'Annuler')) return;
      b.disabled = true; try { await o.ogorsCosmetic(v); if (!C().earned.includes(v)) C().earned.push(v); save(); toast('✨ ' + it.name + ' est à toi'); import('./ogors.js').then(m => m.refreshBal()); return rerender(); } catch (er) { toast(er.message); b.disabled = false; } return; }
    if (cos === 'oth') { C().hideOthers = !C().hideOthers; save(); return rerender(); }
    const on = !b.classList.contains('on'); b.disabled = true;
    try { const o = await api(); if (!o) return toast('Connecte-toi d’abord à ton compte en ligne');
      if (cos === 'all') await o.cosSetEnabled(on); else await o.cosGrant(v, on);
      if (cos === 'all') { await refreshAccess(); share(); }
      toast(cos === 'all' ? (on ? 'Tout est débloqué' : 'Cosmétiques à débloquer') : (on ? 'Accès donné' : 'Accès retiré')); rerender();
    } catch (err) { toast('Impossible pour le moment'); b.disabled = false; } };
}

// ---- Cosmétiques d'un deck : écran ouvert depuis la fiche du deck ----
const KNAME = Object.fromEntries(KINDS);
export function deckPageHtml(hdr, d, av) {
  if (!d) return hdr('Cosmétiques du deck') + '<div class="pn empty">Deck introuvable</div>';
  const dc = d.cos || {}, packs = packsFor(d.id);
  const pack = packs.length ? `<div class="pn dcos-pack"><div class="grow"><div class="lab" style="color:var(--gold2)">PACK D’ARCHÉTYPE</div>${packs.map(id => { const x = CATALOG.find(y => y.id === id), o = owned(id), on = dc.summon === id;
      return `<div class="row-p" style="padding:6px 0"><div class="grow"><div class="nm">${esc(x.name)}</div><div class="sb">${o ? (on ? 'Appliqué à ce deck' : 'Effet d’invocation de cet archétype') : esc(x.how) + ' · ' + progress(id).join('/')}</div></div>${o ? `<button class="pg sm ${on ? 'dark' : ''}" data-dc="summon" data-v="${on ? '' : id}">${on ? 'Retirer' : 'Appliquer'}</button>` : '<span aria-hidden="true">🔒</span>'}</div>`; }).join('')}</div></div>` : '';
  const opt = (k, v, label, pv, sb) => { const on = (dc[k] || '') === v; return `<button class="pn cos-c dcos-o ${on ? 'on' : ''}" data-dc="${k}" data-v="${v}" aria-pressed="${on}"><div class="cos-pv">${pv}</div><div class="cos-b"><span class="nm">${esc(label)}</span><span class="sb">${on ? 'Choisi' : sb}</span></div></button>`; };
  const prof = k => { const id = equipped(k); return id ? CATALOG.find(x => x.id === id).name : 'aucun'; };
  return hdr('Cosmétiques du deck', esc(d.name).toUpperCase(), 'back') + `<div class="cospage dcos">${pack}<p class="sb" style="margin:0 2px 10px">Ces choix remplacent ceux de ton profil seulement quand tu joues ce deck. Tes adversaires en ligne les voient aussi.</p>${DECK_KINDS.map(k => `<div class="lab cos-h">${KNAME[k].toUpperCase()}</div><div class="cos-grid">${opt(k, '', 'Comme mon profil', equipped(k) ? preview(CATALOG.find(x => x.id === equipped(k)), av) : '<span class="dcos-p">—</span>', 'Actuel : ' + esc(prof(k)))}${opt(k, 'none', 'Aucun', '<span class="dcos-p">∅</span>', 'Rien sur ce deck')}${CATALOG.filter(x => x.kind === k && owned(x.id)).map(x => opt(k, x.id, x.name, preview(x, av), RARE[x.rare])).join('')}</div>`).join('')}</div>`;
}
export function deckPageMount(d, rerender) {
  const root = document.querySelector('.dcos'); if (!root || !d) return;
  root.onclick = e => { const b = e.target.closest('[data-dc]'); if (!b) return; const k = b.dataset.dc, v = b.dataset.v; if (!DECK_KINDS.includes(k) || (v && v !== 'none' && !owned(v))) return;
    const dc = d.cos ||= {}; v ? dc[k] = v : delete dc[k]; save(); rerender(); };
}
