// Base de cartes : YGOPRODeck via le Worker Versus (cache) + cache local IndexedDB
import { S, cardsPut } from './core.js';

const EXTRA = /^(fusion|synchro|xyz|link)/;
export const isExtra = c => EXTRA.test(c?.frameType || '');
export const kind = c => { const t = c?.type || ''; return /Spell/.test(t) ? 'spell' : /Trap/.test(t) ? 'trap' : 'monster'; };
export const KIND_FR = { monster: 'Monstre', spell: 'Magie', trap: 'Piège' };
export const BAN = { Banned: 0, Forbidden: 0, Limited: 1, 'Semi-Limited': 2 };
export const BAN_FR = { 0: 'INTERDITE', 1: 'LIMITÉE', 2: 'SEMI-LIMITÉE' };
export const maxCopies = c => (c && c.ban != null) ? c.ban : 3;
// Illustration seule (sans le texte anglais des cartes officielles)
export const img = id => `/card-img/art/${id}.jpg`;
export const cname = id => S.cards.get(Number(id))?.name || `Carte ${id}`;

function slim(c) {
  const b = c.banlist_info?.ban_tcg;
  return {
    id: c.id, name: c.name, en: c.name_en || c.name, type: c.type, frameType: c.frameType,
    race: c.race, attr: c.attribute, level: c.level ?? c.linkval, atk: c.atk, def: c.def,
    desc: c.desc, arch: c.archetype || '', ban: b in BAN ? BAN[b] : null,
    price: c.card_prices?.[0]?.cardmarket_price || null
  };
}

async function api(path) {
  const r = await fetch(path, { headers: { accept: 'application/json' } });
  if (r.status === 400 || r.status === 404) return [];
  if (!r.ok) throw new Error('réseau');
  const j = await r.json();
  return j.data || [];
}

export async function search(q, filter = {}) {
  const p = new URLSearchParams({ q });
  if (filter.kind) p.set('kind', filter.kind);
  const list = (await api('/api/search?' + p)).map(slim);
  await cardsPut(list); list.forEach(c => S.cards.set(c.id, c));
  return list;
}
export async function ensure(ids) {
  const miss = [...new Set(ids.map(Number))].filter(i => !S.cards.has(i));
  for (let i = 0; i < miss.length; i += 40) {
    try {
      const list = (await api('/api/cards?ids=' + miss.slice(i, i + 40).join(','))).map(slim);
      await cardsPut(list); list.forEach(c => S.cards.set(c.id, c));
    } catch (e) { break; }
  }
}
let archP;
export function archetypes() {
  archP ||= fetch('/api/archetypes').then(r => r.ok ? r.json() : []).then(a => a.map(x => x.archetype_name).filter(Boolean)).catch(() => []);
  return archP;
}
