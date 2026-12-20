// Base de cartes : YGOPRODeck via le Worker Versus (cache) + cache local IndexedDB
import { S, cardsPut } from './core.js';

const EXTRA = /^(fusion|synchro|xyz|link)/;
export const isExtra = c => EXTRA.test(c?.frameType || '');
export const kind = c => { const t = c?.type || ''; return /Spell/.test(t) ? 'spell' : /Trap/.test(t) ? 'trap' : 'monster'; };
// Traductions françaises (l'API garde les types en anglais)
const T_FR = [['Normal Monster','Monstre Normal'],['Effect Monster','Monstre à Effet'],['Flip Effect Monster','Monstre Effet Flip'],['Tuner Monster','Monstre Syntoniseur'],['Spirit Monster','Monstre Spirit'],['Toon Monster','Monstre Toon'],['Union Effect Monster','Monstre Union'],['Gemini Monster','Monstre Gémeau'],['Ritual Effect Monster','Monstre Rituel à Effet'],['Ritual Monster','Monstre Rituel'],['Fusion Monster','Monstre Fusion'],['Synchro Tuner Monster','Monstre Synchro Syntoniseur'],['Synchro Monster','Monstre Synchro'],['Synchro Pendulum Effect Monster','Monstre Synchro Pendule'],['XYZ Pendulum Effect Monster','Monstre Xyz Pendule'],['XYZ Monster','Monstre Xyz'],['Link Monster','Monstre Lien'],['Pendulum Normal Monster','Monstre Pendule Normal'],['Pendulum Effect Monster','Monstre Pendule à Effet'],['Pendulum Effect Fusion Monster','Monstre Fusion Pendule'],['Pendulum Tuner Effect Monster','Monstre Pendule Syntoniseur'],['Pendulum Flip Effect Monster','Monstre Pendule Flip'],['Pendulum Effect Ritual Monster','Monstre Rituel Pendule'],['Normal Tuner Monster','Monstre Normal Syntoniseur'],['Spell Card','Carte Magie'],['Trap Card','Carte Piège'],['Skill Card','Carte Compétence'],['Token','Jeton']];
const TYPE_FR = Object.fromEntries(T_FR);
const ATTR_FR = { LIGHT: 'Lumière', DARK: 'Ténèbres', WATER: 'Eau', FIRE: 'Feu', EARTH: 'Terre', WIND: 'Vent', DIVINE: 'Divin' };
const RACE_FR = { 'Spellcaster': 'Magicien', 'Warrior': 'Guerrier', 'Beast-Warrior': 'Bête-Guerrier', 'Beast': 'Bête', 'Winged Beast': 'Bête Ailée', 'Fiend': 'Démon', 'Fairy': 'Elfe', 'Insect': 'Insecte', 'Dinosaur': 'Dinosaure', 'Fish': 'Poisson', 'Sea Serpent': 'Serpent de Mer', 'Thunder': 'Tonnerre', 'Rock': 'Rocher', 'Plant': 'Plante', 'Psychic': 'Psychique', 'Divine-Beast': 'Bête Divine', 'Creator-God': 'Dieu Créateur', 'Continuous': 'Continue', 'Quick-Play': 'Jeu-Rapide', 'Field': 'Terrain', 'Equip': 'Équipement', 'Ritual': 'Rituel', 'Counter': 'Contre-Piège', 'Normal': 'Normale' };
export const typeFr = c => TYPE_FR[c?.type] || (c?.type || '').replace('Monster', 'Monstre').replace('Effect', 'à Effet');
export const attrFr = c => ATTR_FR[c?.attr] || c?.attr || '';
export const raceFr = c => RACE_FR[c?.race] || c?.race || '';
// Ligne de type complète en français, ex. « Dragon / Monstre Normal » ou « Carte Magie Jeu-Rapide »
export const typeLine = c => { if (!c?.type) return ''; const k = kind(c); return k === 'monster' ? `${raceFr(c)} / ${typeFr(c)}` : `${typeFr(c)}${c.race && c.race !== 'Normal' ? ' ' + raceFr(c) : ''}`; };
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
    id: c.id, name: c.name, en: c.name_en || c.name, untr: !!c.untr, type: c.type, frameType: c.frameType,
    race: c.race, attr: c.attribute, level: c.level ?? c.linkval, atk: c.atk, def: c.def,
    desc: c.desc, arch: c.archetype || '', ban: b in BAN ? BAN[b] : null,
    price: c.card_prices?.[0]?.cardmarket_price || null
  };
}

// Une carte déjà connue en français ne doit jamais repasser en anglais (réponse incomplète du serveur)
const isFr = c => c && !c.untr && /[éèàùâêîôûç]|\b(le|la|les|du|des|de|aux|vous|votre|cette)\b/i.test(c.desc || '');
async function store(list) {
  const out = list.map(c => { const o = S.cards.get(c.id); return isFr(o) && !isFr(c) ? { ...c, name: o.name, desc: o.desc, untr: false, fr5: o.fr5 } : c; });
  await cardsPut(out); out.forEach(c => S.cards.set(c.id, c)); return out;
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
  return store((await api('/api/search?' + p)).map(slim));
}
// Cartes d'un archétype, ou d'un type + attribut (pour le générateur de deck)
export async function archetype(name) { return store((await api('/api/arch?name=' + encodeURIComponent(name))).map(slim)); }
export async function racePool(race, attr) { const l = (await api('/api/pool?race=' + encodeURIComponent(race) + (attr ? '&attr=' + encodeURIComponent(attr) : ''))).map(slim); return store(l); }
export async function ensure(ids) {
  const miss = [...new Set(ids.map(Number))].filter(i => !S.cards.has(i));
  for (let i = 0; i < miss.length; i += 40) {
    try {
      await store((await api('/api/cards?ids=' + miss.slice(i, i + 40).join(',') + '&v=5')).map(slim));
    } catch (e) { break; }
  }
}
let archP;
export function archetypes() {
  archP ||= fetch('/api/archetypes').then(r => r.ok ? r.json() : []).then(a => a.map(x => x.archetype_name).filter(Boolean)).catch(() => []);
  return archP;
}

// Cartes gardées en mémoire sous leur nom anglais : on redemande leur version française (au démarrage)
export async function refreshEnglish(extra = []) {
  try {
    const used = new Set(S.data.decks.flatMap(d => d.vers.flatMap(v => ['main', 'extra', 'side'].flatMap(z => Object.keys(v[z] || {}).map(Number)))));
    for (const id of Object.keys(S.data.collection || {})) used.add(+id);
    extra.forEach(id => used.add(+id));
    // cartes encore en anglais : on redemande le français (YGOPRODeck, sinon Yugipedia) ; une carte jamais sortie en France sera retentée plus tard
    const ids = [...used].filter(id => { const c = S.cards.get(id); return c && c.fr5 !== 1 && (c.untr || c.name === c.en || !/[éèàùâêîôûç]|\b(le|la|les|du|des|de|aux)\b/i.test(c.desc || '')); });
    for (let i = 0; i < ids.length; i += 40) {
      await store((await api('/api/cards?ids=' + ids.slice(i, i + 40).join(',') + '&v=5')).map(slim).map(c => Object.assign(c, { fr5: c.untr ? 0 : 1 })));
    }
    if (ids.length) dispatchEvent(new Event('cards-loaded'));
  } catch (e) {}
}
