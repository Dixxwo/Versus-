// Cosmétiques : catalogue, ce qui est débloqué, et l'accès « tout débloqué » donné par le compte créateur (vérifié par le serveur).
import { S, esc, save, toast } from './core.js';
import { PUZZLES } from './sim/puzzles.js';

export const KINDS = [['ring', 'Anneaux d’avatar'], ['sleeve', 'Sleeves'], ['card', 'Effets sur les cartes'], ['arrow', 'Flèches d’attaque'], ['summon', 'Effets d’invocation'], ['title', 'Titres']];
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
  // Défi du jour : variantes de couleur et titres (aucun nouveau dessin à produire)
  ['ring-emeraude', 'ring', 'Néon émeraude', 2, 'Réussir 7 défis du jour'], ['cd-saphir', 'card', 'Néon saphir', 3, 'Réussir 30 défis du jour'], ['ar-rubis', 'arrow', 'Néon rubis', 4, 'Réussir 100 défis du jour'],
  ['t-stratege', 'title', 'Stratège', 1, 'Réussir 10 défis du jour'], ['t-infatigable', 'title', 'Infatigable', 2, 'Faire une série de 7 jours de défis du jour'],
  ['t-pharaon', 'title', 'Pharaon des énigmes', 4, 'Réussir 50 défis du jour'], ['t-maitre', 'title', 'Maître des énigmes', 3, 'Finir les Défis Maître']
].map(([id, kind, name, rare, how]) => ({ id, kind, name, rare, how }));

const C = () => (S.data.cosmetics ||= { earned: [], equipped: {}, access: null, hideOthers: false, feats: {} });
// ---- Quêtes : chaque cosmétique a sa condition, vérifiée sur tes duels, tes decks, ta collection et tes défis ----
const wins = f => S.data.matches.filter(m => m.result === 'W' && f(m)).length;
const best = () => { let s = 0, b = 0; for (const m of [...S.data.matches].sort((a, b) => a.date - b.date)) { if (m.result === 'W') b = Math.max(b, ++s); else s = 0; } return b; };
const online = m => /^(on|sim)-/.test(m.id || '');
const lvl = n => { const p = PUZZLES.filter(x => n == null || x.lvl === n); return [p.filter(x => (S.data.puzzles || {})[x.id]).length, p.length]; };
const feat = k => [C().feats?.[k] ? 1 : 0, 1];
const ARCH = (deckId, a) => { const d = S.data.decks.find(x => x.id === deckId); if (!d) return false; const v = d.vers?.[d.vers.length - 1]; let n = 0; for (const [id, q] of Object.entries(v?.main || {})) if ((S.cards.get(+id)?.archetype || '') === a) n += q; return n >= 6; };
const daily = () => Object.keys(S.data.daily?.done || {}).sort();
const dailyBest = () => { let b = 0, s = 0, prev = null; for (const k of daily()) { const t = Date.parse(k + 'T12:00:00Z'); s = prev != null && t - prev < 1.5 * 864e5 ? s + 1 : 1; b = Math.max(b, s); prev = t; } return b; };
const QUEST = {
  'ring-emeraude': () => [daily().length, 7], 'cd-saphir': () => [daily().length, 30], 'ar-rubis': () => [daily().length, 100],
  't-stratege': () => [daily().length, 10], 't-infatigable': () => [dailyBest(), 7], 't-pharaon': () => [daily().length, 50], 't-maitre': () => lvl(4),
  'inv-yeux-bleus': () => [wins(m => ARCH(m.deckId, 'Blue-Eyes')), 5], 'inv-magicien': () => [wins(m => ARCH(m.deckId, 'Dark Magician')), 5],
  'inv-branded': () => [wins(m => ARCH(m.deckId, 'Branded')), 5], 'inv-salamandre': () => [wins(m => ARCH(m.deckId, 'Salamangreat')), 5],
  'ring-or': () => lvl(0), 'cd-feu': () => lvl(1), 'ar-flamme': () => lvl(2), 'sl-pharaon': () => lvl(3), 'ring-runes': () => lvl(),
  'ring-feu': () => [best(), 3], 'sl-magma': () => [best(), 5], 'ring-orage': () => [best(), 10], 'ar-eclair': () => [best(), 10],
  'ring-maree': () => [wins(online), 10], 'sl-abysses': () => [wins(online), 25], 'ar-torrent': () => [wins(online), 50],
  'ar-or': () => [wins(m => m.format === '2v2' && !!m.mate), 1],
  'ring-lianes': () => [S.data.decks.filter(d => !d.archived).length, 5], 'sl-foret': () => [Object.values(S.data.collection || {}).reduce((a, b) => a + (+b || 0), 0), 100],
  'sl-tempete': () => feat('big'), 'cd-eau': () => feat('nolp'), 'cd-foudre': () => feat('t2'), 'cd-lianes': () => feat('sp5'), 'cd-neon': () => feat('low')
};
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
export const myTitle = () => { const id = equipped('title'); return id ? CATALOG.find(x => x.id === id).name : ''; };
export const myCos = () => Object.fromEntries(KINDS.map(([k]) => [k, equipped(k)]).filter(x => x[1]));
const ID = new Set(CATALOG.map(x => x.id));
// ce qu'un autre joueur porte (reçu avec son avatar) : noms inconnus ignorés, rien si je les masque
export const othersCos = av => { if (C().hideOthers || !av?.cos) return {}; const o = {}; for (const [k] of KINDS) { const id = av.cos[k]; if (typeof id === 'string' && ID.has(id) && CATALOG.find(x => x.id === id).kind === k) o[k] = id; } return o; };
const share = () => import('./online.js').then(o => o.syncAvatar()).catch(() => {});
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
  if (x.kind === 'title') return `<span class="cos-title">${esc(x.name)}</span>`;
  if (x.kind === 'summon') return `<span class="cos-inv" data-cfx="${x.id}"><img src="/card-img/small/${SAMPLE}.jpg" alt="" loading="lazy"></span>`;
  return `<span class="cos-ar" data-cfx="${x.id}"></span>`;
}
export function pageHtml(hdr, av) {
  checkQuests();
  const head = `<div class="cos-top" id="cosadm"></div><div class="pn row-p cos-opt"><div class="grow"><div class="nm" style="font-size:14px">Voir les cosmétiques des autres joueurs</div><div class="sb">Anneaux, sleeves, effets et flèches de tes amis</div></div>${tg('oth', '', !C().hideOthers, 'Voir les cosmétiques des autres')}</div>`;
  return hdr('Mes cosmétiques', summary().toUpperCase(), 'back', '<a href="#/quetes" class="pg sm">Quêtes</a>') + `<div class="cospage">${head}${KINDS.map(([k, lab]) => `<div class="lab cos-h">${lab.toUpperCase()}</div><div class="cos-grid">${CATALOG.filter(x => x.kind === k).map(x => { const o = owned(x.id), on = C().equipped[k] === x.id && o, [p, q] = progress(x.id);
    return `<div class="pn cos-c ${o ? '' : 'lock'} ${on ? 'on' : ''}"><div class="cos-pv">${preview(x, av)}${o ? '' : '<span class="cos-lk" aria-hidden="true">🔒</span>'}</div><div class="cos-b"><span class="r r${x.rare}">${RARE[x.rare]}</span><span class="nm">${esc(x.name)}</span><span class="sb">${o ? (on ? 'Équipé' : 'Débloqué') : esc(x.how) + (q > 1 ? ` · ${p}/${q}` : '')}</span></div>${o ? `<button class="pg sm ${on ? 'dark' : ''}" data-cos="eq" data-v="${x.id}">${on ? 'Désactiver' : 'Activer'}</button>` : ''}</div>`; }).join('')}</div>`).join('')}</div>`;
}
// ---- Page des quêtes : chaque quête, sa progression et sa récompense (même en mode créateur) ----
const KIND1 = { ring: 'Anneau', sleeve: 'Sleeve', card: 'Effet de carte', arrow: 'Flèche', summon: 'Effet d’invocation', title: 'Titre' };
export function questsHtml(hdr, av) {
  checkQuests();
  const Q = CATALOG.filter(x => x.rare).map(x => { const [p, q] = progress(x.id), done = C().earned.includes(x.id) || p >= q; return { x, p, q, done }; })
    .sort((a, b) => a.done - b.done || b.p / b.q - a.p / a.q);
  const n = Q.filter(e => e.done).length;
  return hdr('Quêtes', `${n} SUR ${Q.length} RÉUSSIES`) + `<div class="cospage"><div class="cos-grid qgrid">${Q.map(({ x, p, q, done }) => `<div class="pn qc ${done ? 'done' : ''}">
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
  fillAdmin();
  const root = document.querySelector('.cospage'); if (!root) return;
  root.onclick = async e => { const b = e.target.closest('[data-cos]'); if (!b) return; const { cos } = b.dataset, v = b.dataset.v;
    if (cos === 'eq') { const it = CATALOG.find(x => x.id === v); if (!owned(v)) return toast(it.how); const eq = C().equipped; eq[it.kind] = eq[it.kind] === v ? null : v; save(); share(); return rerender(); }
    if (cos === 'oth') { C().hideOthers = !C().hideOthers; save(); return rerender(); }
    const on = !b.classList.contains('on'); b.disabled = true;
    try { const o = await api(); if (!o) return toast('Connecte-toi d’abord à ton compte en ligne');
      if (cos === 'all') await o.cosSetEnabled(on); else await o.cosGrant(v, on);
      if (cos === 'all') { await refreshAccess(); share(); }
      toast(cos === 'all' ? (on ? 'Tout est débloqué' : 'Cosmétiques à débloquer') : (on ? 'Accès donné' : 'Accès retiré')); rerender();
    } catch (err) { toast('Impossible pour le moment'); b.disabled = false; } };
}
