// Générateur de deck : aléatoire (un archétype au hasard) ou autour d'un monstre choisi
import { S } from './core.js';
import { archetype, racePool, archetypes, ensure, isExtra, kind, maxCopies } from './cards.js';

// Cartes génériques jouées dans presque tous les decks (complètent si l'archétype est trop petit)
const STAPLES = [[14558127, 3], [10045474, 3], [24224830, 2], [97268402, 2], [25311006, 2], [65681983, 1], [24299458, 1], [14532163, 1], [14087893, 1], [5318639, 1], [15693423, 1], [54693926, 1], [83764718, 1], [12580477, 1], [18144506, 1], [84211599, 1], [41420027, 1]];
const playable = c => c && c.type && !/Token|Skill/i.test(c.type) && !/token|skill/i.test(c.frameType || '') && maxCopies(c) > 0;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

async function poolFor(seed) {
  if (seed.arch) { const l = await archetype(seed.arch).catch(() => []); if (l.filter(c => !isExtra(c) && kind(c) === 'monster').length >= 3) return { pool: l, label: seed.arch }; }
  const l = await racePool(seed.race, seed.attr).catch(() => []);
  return { pool: l, label: seed.race };
}

export async function generate({ seed = null, size = 40, base = null, onStep = () => {} }) {
  size = Math.max(20, Math.min(60, size | 0));
  let pool = [], label = '';
  if (seed) { onStep('Recherche des cartes liées…'); ({ pool, label } = await poolFor(seed)); }
  else {
    onStep('Choix d’un archétype au hasard…');
    const names = shuffle(await archetypes().catch(() => []));
    for (const n of names.slice(0, 8)) { const l = await archetype(n).catch(() => []); if (l.filter(c => playable(c) && !isExtra(c) && kind(c) === 'monster').length >= 6) { pool = l; label = n; break; } }
    if (!pool.length) throw new Error('Impossible de trouver un archétype, réessaie');
  }
  onStep('Construction du deck…');
  { const seen = new Set(); pool = pool.filter(c => playable(c) && !seen.has(c.name) && seen.add(c.name)); }
  const main = { ...(base?.main || {}) }, extra = { ...(base?.extra || {}) }; let count = Object.values(main).reduce((a, b) => a + b, 0);
  if (base) await ensure(Object.keys(main));
  const put = (c, k) => { const have = main[c.id] || 0; const n = Math.min(k, maxCopies(c) - have, size - count); if (n > 0) { main[c.id] = have + n; count += n; } return n; };
  const mons = pool.filter(c => !isExtra(c) && kind(c) === 'monster'), sp = pool.filter(c => kind(c) === 'spell'), tr = pool.filter(c => kind(c) === 'trap'), ex = pool.filter(isExtra);
  // monstres : ceux à effet et de niveau 4 ou moins d'abord (plus faciles à invoquer), le monstre choisi en tête
  const rank = c => (seed && c.id === seed.id ? -10 : 0) + (/Toon/.test(c.type) ? 3 : 0) + (/Normal/.test(c.type) ? 2 : 0) + ((c.level || 0) > 4 ? 1 : 0) + (/Ritual/.test(c.type) ? 1 : 0);
  mons.sort((a, b) => rank(a) - rank(b));
  if (seed && playable(seed) && !isExtra(seed)) put(seed, 3);
  const budget = { m: Math.round(size * .5), s: Math.round(size * .3) };
  const fill = (list, cap, k) => { let used = 0; for (const c of list) { if (count >= size || used >= cap) break; used += put(c, Math.min(k, cap - used)); } return used; };
  const mUsed = fill(mons, budget.m - (main[seed?.id] || 0), 3) + (main[seed?.id] || 0);
  const sUsed = fill(sp, budget.s, 3);
  fill(tr, size - budget.m - budget.s + Math.max(0, budget.s - sUsed) + Math.max(0, budget.m - mUsed), 2);
  // encore de la place : les cartes génériques (contres, pioche), puis plus de copies de l'archétype
  if (count < size) {
    onStep('Ajout des cartes génériques…'); await ensure(STAPLES.map(x => x[0]));
    const monCap = Math.round(size * .62); let mc = Object.entries(main).filter(([id]) => kind(S.cards.get(+id)) === 'monster').reduce((a, [, n]) => a + n, 0);
    for (const c of [...sp, ...tr]) { if (count >= size) break; put(c, 3); }
    for (const [id, k] of STAPLES) { if (count >= size) break; const c = S.cards.get(id); if (playable(c)) put(c, k); }
    for (const c of mons) { if (count >= size || mc >= monCap) break; mc += put(c, 3); }
    for (const [id] of STAPLES) { if (count >= size) break; const c = S.cards.get(id); if (playable(c)) put(c, 3); }
    for (const c of mons) { if (count >= size) break; put(c, 3); }
  }
  // Extra Deck : jusqu'à 15 cartes de l'archétype, le monstre choisi en premier s'il en fait partie
  let ec = Object.values(extra).reduce((a, b) => a + b, 0); const exs = seed && isExtra(seed) ? [seed, ...ex.filter(c => c.id !== seed.id)] : ex;
  for (const c of exs) { if (ec >= 15) break; const have = extra[c.id] || 0; const n = Math.min((c === seed ? 2 : 1) - have, maxCopies(c) - have, 15 - ec); if (n > 0) { extra[c.id] = have + n; ec += n; } }
  return { main, extra, label, count: Object.values(main).reduce((a, b) => a + b, 0), extraCount: ec };
}
