// Simulateur Versus : moteur de règles (EDOPro ocgcore en WebAssembly) + données des cartes
// Le moteur gère toutes les règles et les effets ; ce module charge les données et rejoue une partie à l'identique.
import { hintsOf } from './fx.js';
let O = null, lib = null, DATA = null, loading = null;
export const getO = () => O;

async function gzJson(url, onBytes) {
  const r = await fetch(url); if (!r.ok) throw new Error('Téléchargement impossible (' + r.status + ')');
  const reader = r.body.getReader(); const parts = []; let got = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; onBytes(value.length); }
  const blob = new Blob(parts); const ds = blob.stream().pipeThrough(new DecompressionStream('gzip'));
  return JSON.parse(await new Response(ds).text());
}
// Charge le moteur et les ~6 Mo de données (une seule fois, ensuite en cache)
export function loadAll(onProgress = () => {}) {
  if (DATA) return Promise.resolve(DATA);
  if (loading) return loading;
  const TOTAL = 6.6e6; let done = 0; const tick = n => { done += n; onProgress(Math.min(.99, done / TOTAL)); };
  loading = (async () => {
    if (typeof DecompressionStream === 'undefined') throw new Error('Ton navigateur est trop ancien pour le simulateur');
    const V = '?v=1';
    const [mod, cards, texts, scripts] = await Promise.all([
      import(globalThis.__SIM_DIST || '/sim/dist2/engine-t51.js'), gzJson('/sim/cards.json.gz' + V, tick), gzJson('/sim/texts.json.gz' + V, tick), gzJson('/sim/scripts.json.gz' + V, tick)]);
    O = mod; lib = await O.default({ sync: true });
    const CARDS = new Map(); for (const c of cards) CARDS.set(c[0], c);
    DATA = { CARDS, TEXTS: new Map(texts), SCRIPTS: scripts };
    onProgress(1); return DATA;
  })().catch(e => { loading = null; throw e; });
  return loading;
}
export const hasCard = id => !!DATA?.CARDS.get(+id);
export function stat(code) { const c = DATA?.CARDS.get(+code); if (!c) return { atk: 0, def: 0, level: 0, type: 0 }; return { atk: Math.max(0, c[7]), def: Math.max(0, c[8]), level: c[4] & 0xff, type: c[3] }; }
export const scriptOf = id => DATA?.SCRIPTS['c' + id + '.lua'] || '';
export const enName = id => DATA?.TEXTS.get(+id)?.[0] || '';
// Texte d'une option d'effet (description = code << 20 | index)
export function descText(desc) {
  if (desc == null) return '';
  const d = BigInt(desc); const code = Number(d >> 20n), i = Number(d & 0xfffffn);
  if (code) { const t = DATA?.TEXTS.get(code); return (t && t[i + 1]) || ''; }
  return SYS[i] || '';
}
// ce que le script du moteur déclare pour l'effet n° i d'une carte (i = null : effet sans texte)
export function fxHints(code, i, loc) {
  const lua = DATA?.SCRIPTS['c' + code + '.lua'] ?? DATA?.SCRIPTS['c' + DATA.CARDS.get(+code)?.[1] + '.lua'];
  if (loc) return hintsOf(lua, null, '', loc);
  return hintsOf(lua, i, i == null ? '' : descText(BigInt(code) << 20n | BigInt(i)));
}
// texte en français seulement quand il vient des textes système (sinon rien : les textes des cartes du moteur sont en anglais)
export function frDesc(desc) { if (desc == null) return ''; const d = BigInt(desc); return Number(d >> 20n) ? '' : SYS[Number(d & 0xfffffn)] || ''; }
const SYS = { 1150: 'Activer', 1151: 'Invoquer Normalement', 1152: 'Invoquer Spécialement', 1153: 'Poser', 1154: 'Invocation Flip', 1155: 'Changer de position', 1157: 'Attaquer', 1160: 'Activer en Zone Pendule', 1190: 'Ajouter à la main', 1191: 'Envoyer au Cimetière', 1192: 'Bannir', 1193: 'Remettre dans le Deck' };

function cardData(code) {
  const c = DATA.CARDS.get(code); if (!c) return null;
  const [id, alias, setcodes, type, lvl, attribute, race, atk, def] = c; const link = (type & 0x4000000) !== 0;
  return { code: id, alias, setcodes, type, level: lvl & 0xff, attribute, race: BigInt(race), attack: atk, defense: link ? 0 : def, lscale: (lvl >>> 24) & 0xff, rscale: (lvl >>> 16) & 0xff, link_marker: link ? def : 0 };
}
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// Une partie : opts = { seed, decks: [{main:[ids], extra:[ids]}, {…}], lp }
export class Duel {
  constructor(opts) {
    this.opts = opts; this.history = []; const lp = Array.isArray(opts.lp) ? opts.lp : [opts.lp || 8000, opts.lp || 8000]; this.lp = [lp[0] || 8000, lp[1] || 8000]; this.turn = 0; this.turnPlayer = 0; this.phase = 0; this.winner = null; this.ended = false; this.pending = null;
    const S = BigInt(opts.seed);
    this.tag = !!opts.tag;
    this.h = lib.createDuel({ flags: this.tag ? (BigInt(O.OcgDuelMode.MODE_MR5) | 0x2000000000n | (opts.tv >= 2 ? 0x4000000000n : 0n)) : O.OcgDuelMode.MODE_MR5, seed: [S, S ^ 0x9e3779b97f4a7c15n & 0xffffffffffffffffn, 7n, 11n],
      team1: { drawCountPerTurn: 1, startingDrawCount: opts.hand && !opts.handTeam ? 0 : 5, startingLP: this.lp[0] }, team2: { drawCountPerTurn: 1, startingDrawCount: opts.hand && opts.handTeam === 1 ? 0 : 5, startingLP: this.lp[1] },
      cardReader: c => cardData(c), scriptReader: s => DATA.SCRIPTS[s] ?? null, errorHandler: () => {} });
    for (const f of ['constant.lua', 'utility.lua']) lib.loadScript(this.h, f, DATA.SCRIPTS[f]);
    const r = rng(Number(BigInt.asUintN(32, S)));
    // 2 contre 2 (Tag Duel TCG) : decks = [[1A, 2A], [1B, 2B]] ; sinon decks = [moi, adversaire]
    const each = this.tag ? opts.decks.flatMap((ds, team) => ds.map((d, duelist) => [d, team, duelist])) : opts.decks.map((d, team) => [d, team, 0]);
    each.forEach(([d, team, duelist]) => {
      const main = [...d.main]; for (let i = main.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [main[i], main[j]] = [main[j], main[i]]; }
      for (const code of main) if (DATA.CARDS.has(code)) lib.duelNewCard(this.h, { team, duelist, code, controller: team, location: O.OcgLocation.DECK, sequence: 0, position: O.OcgPosition.FACEDOWN_DEFENSE });
      for (const code of d.extra) if (DATA.CARDS.has(code)) lib.duelNewCard(this.h, { team, duelist, code, controller: team, location: O.OcgLocation.EXTRA, sequence: 0, position: O.OcgPosition.FACEDOWN_DEFENSE });
    });
    // cartes déjà posées au départ (mode entraînement) : { player, zone 'm'|'s', seq, pos 'atk'|'def'|'set' }
    const PS = O.OcgPosition;
    for (const f of opts.field || []) if (f.zone === 'g' && DATA.CARDS.has(f.code)) lib.duelNewCard(this.h, { team: f.player, duelist: 0, code: f.code, controller: f.player, location: O.OcgLocation.GRAVE, sequence: 0, position: O.OcgPosition.FACEUP_ATTACK });
    for (const f of opts.field || []) if (f.zone !== 'g' && DATA.CARDS.has(f.code)) lib.duelNewCard(this.h, { team: f.player, duelist: 0, code: f.code, controller: f.player, location: f.zone === 's' ? O.OcgLocation.SZONE : O.OcgLocation.MZONE, sequence: f.seq, position: f.pos === 'def' ? PS.FACEUP_DEFENSE : f.pos === 'set' ? (f.zone === 's' ? PS.FACEDOWN : PS.FACEDOWN_DEFENSE) : PS.FACEUP_ATTACK });
    // main de départ imposée pour le joueur 0 (assistant de combos) : ces cartes vont en main, rien n'est pioché au départ
    const ht = opts.handTeam || 0; // à qui est cette main imposée (0 ou 1)
    for (const code of opts.hand || []) if (DATA.CARDS.has(code)) lib.duelNewCard(this.h, { team: ht, duelist: 0, code, controller: ht, location: O.OcgLocation.HAND, sequence: 0, position: O.OcgPosition.FACEUP_ATTACK });
    lib.startDuel(this.h);
  }
  // Fait avancer le moteur jusqu'à la prochaine question (ou la fin). Renvoie { events, ask }
  step(maxLoops = 2000) {
    const T = O.OcgMessageType, events = []; let ask = null;
    for (let n = 0; n < maxLoops && !this.ended; n++) {
      const st = lib.duelProcess(this.h);
      for (const m of lib.duelGetMessage(this.h)) {
        events.push(m);
        if (m.type === T.NEW_TURN) { this.turn++; this.turnPlayer = m.player; }
        else if (m.type === T.NEW_PHASE) this.phase = m.phase;
        else if (m.type === T.DAMAGE || m.type === T.PAY_LPCOST) this.lp[m.player] = Math.max(0, this.lp[m.player] - m.amount);
        else if (m.type === T.RECOVER) this.lp[m.player] += m.amount;
        else if (m.type === T.LPUPDATE) this.lp[m.player] = m.lp;
        else if (m.type === T.WIN) { this.winner = m.player; this.ended = true; }
        if (isAsk(m)) ask = m;
      }
      if (st === O.OcgProcessResult.END) { this.ended = true; break; }
      if (st === O.OcgProcessResult.WAITING && ask) break;
    }
    this.pending = this.ended ? null : ask; this.lastEvents = events;
    return { events, ask: this.pending };
  }
  respond(r) { if (this.pending && this.pending.type === O.OcgMessageType.SELECT_OPTION && r && r.index != null) this.lastOpt = { opts: this.pending.options, i: r.index, player: this.pending.player }; lib.duelSetResponse(this.h, r); this.history.push(r); this.pending = null; }
  destroy() { try { lib.destroyDuel(this.h); } catch (e) {} this.h = null; }
  qloc(flags, loc, p = 0) { return lib.duelQueryLocation(this.h, { flags, controller: p, location: loc }); }
  // 2 contre 2 : duelliste (0 ou 1) dont le terrain est dans les zones normales du moteur à cet instant
  frame(team) { return lib.duelQueryCount(this.h, 10 + team, O.OcgLocation.DECK); }
  count(p, loc) { return lib.duelQueryCount(this.h, p, loc); }
  // État du terrain d'un joueur
  side(p) {
    const L = O.OcgLocation, Q = O.OcgQueryFlags;
    const flags = Q.CODE | Q.POSITION | Q.ATTACK | Q.DEFENSE | Q.LEVEL | Q.RANK | Q.LINK | Q.OVERLAY_CARD | Q.COUNTERS | Q.IS_PUBLIC | Q.ALIAS | (this.tag ? Q.OWNER : 0);
    const q = loc => lib.duelQueryLocation(this.h, { flags, controller: p, location: loc });
    return { m: q(L.MZONE), s: q(L.SZONE), hand: q(L.HAND), grave: q(L.GRAVE), banished: q(L.REMOVED), extra: q(L.EXTRA), deck: this.count(p, L.DECK) };
  }
}
export function isAsk(m) {
  const T = O.OcgMessageType;
  return [T.SELECT_BATTLECMD, T.SELECT_IDLECMD, T.SELECT_EFFECTYN, T.SELECT_YESNO, T.SELECT_OPTION, T.SELECT_CARD, T.SELECT_CHAIN, T.SELECT_PLACE, T.SELECT_POSITION, T.SELECT_TRIBUTE, T.SORT_CHAIN, T.SELECT_COUNTER, T.SELECT_SUM, T.SELECT_DISFIELD, T.SORT_CARD, T.SELECT_UNSELECT_CARD, T.ROCK_PAPER_SCISSORS, T.ANNOUNCE_RACE, T.ANNOUNCE_ATTRIB, T.ANNOUNCE_CARD, T.ANNOUNCE_NUMBER].includes(m.type);
}
// Liste des zones libres d'un masque (SELECT_PLACE / DISFIELD) : bits à 0 = libres
export function freePlaces(m, preferMine = true) {
  const L = O.OcgLocation, out = [], mask = ~m.field_mask >>> 0;
  for (let b = 0; b < 32; b++) if (mask & (1 << b)) { const player = b >= 16 ? 1 - m.player : m.player; const k = b % 16; const location = k < 8 ? L.MZONE : L.SZONE; out.push({ player, location, sequence: k % 8, mine: player === m.player }); }
  return preferMine ? out.sort((a, b) => (b.mine - a.mine)) : out;
}
