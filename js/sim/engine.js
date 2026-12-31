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
      import(globalThis.__SIM_DIST || '/sim/dist2/engine-t52.js'), gzJson('/sim/cards.json.gz' + V, tick), gzJson('/sim/texts.json.gz' + V, tick), gzJson('/sim/scripts.json.gz' + V, tick)]);
    O = mod; lib = await O.default({ sync: true });
    const CARDS = new Map(); for (const c of cards) CARDS.set(c[0], c);
    DATA = { CARDS, TEXTS: new Map(texts), SCRIPTS: scripts };
    onProgress(1); return DATA;
  })().catch(e => { loading = null; throw e; });
  return loading;
}
// 2 contre 2 : les terrains du coéquipier ont des numéros à part (7 à 13). « zone Monstre principale / extra », « colonne du milieu », « pas le Terrain »
// se lisent donc avec le numéro de la zone sur son propre terrain. Les lignes qui comptent les places libérées (ft, GetLocationCount) gardent le vrai numéro.
const TAGLUA = new Map(), FREES = /\bft\w*\b|LocationCount|MZoneCount/;
function tagScript(name) {
  if (TAGLUA.has(name)) return TAGLUA.get(name);
  let t = DATA.SCRIPTS[name];
  if (name === 'utility.lua') t += '\nfunction Card.IsOwnSequence(c,...)\n\tlocal seq=c:GetSequence(true)\n\tfor _,v in ipairs({...}) do if seq==v then return true end end\n\treturn false\nend\n';
  else if (/^c\d/.test(name) && /Sequence\(/.test(t)) {
    const l = t.split('\n');
    t = l.map((x, i) => FREES.test([l[i - 1], x, l[i + 1]].join(' ')) ? x : x.replace(/:GetSequence\(\)(?=\s*(?:[<>]=?|==|~=)\s*\d)/g, ':GetSequence(true)').replace(/:IsSequence\((?=\d)/g, ':IsOwnSequence(')).join('\n');
  }
  TAGLUA.set(name, t); return t;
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
    this.tag = !!opts.tag; this.steady = this.tag && opts.tv >= 3; this.shown = this.msgFrame = 0; // terrain de l'équipe 0 montré à l'écran / au cadre du moteur
   
    this.h = lib.createDuel({ flags: this.tag ? (BigInt(O.OcgDuelMode.MODE_MR5) | 0x2000000000n | (opts.tv >= 2 ? 0x4000000000n : 0n) | (opts.tv >= 3 ? 0x8000000000n : 0n)) : O.OcgDuelMode.MODE_MR5, seed: [S, S ^ 0x9e3779b97f4a7c15n & 0xffffffffffffffffn, 7n, 11n],
      team1: { drawCountPerTurn: 1, startingDrawCount: opts.hand && !opts.handTeam ? 0 : 5, startingLP: this.lp[0] }, team2: { drawCountPerTurn: 1, startingDrawCount: opts.hand && opts.handTeam === 1 ? 0 : 5, startingLP: this.lp[1] },
      cardReader: c => cardData(c), scriptReader: s => this.steady && DATA.SCRIPTS[s] ? tagScript(s) : DATA.SCRIPTS[s] ?? null, errorHandler: () => {} });
    for (const f of ['constant.lua', 'utility.lua']) lib.loadScript(this.h, f, this.steady ? tagScript(f) : DATA.SCRIPTS[f]);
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
        // 2 contre 2 : pendant un effet, le moteur se place sur le terrain de son duelliste ; on remet les positions dans l'ordre affiché (fixe pendant tout le tour)
        if (this.steady) {
          if (m.type === T.HINT && m.hint_type === 201) { this.msgFrame = Number(m.hint); continue; }
          if (m.type === T.NEW_TURN) { const a = (Math.ceil((this.turn + 1) / 2) - 1) % 2; this.shown = m.player === 0 ? a : 1 - a; }
          if (this.msgFrame !== this.shown) { flipZones(m); m.flip = true; }
        }
        events.push(m);
        if (m.type === T.NEW_TURN) { this.turn++; this.turnPlayer = m.player; }
        else if (m.type === T.NEW_PHASE) this.phase = m.phase;
        else if (m.type === T.DAMAGE || m.type === T.PAY_LPCOST) this.lp[m.player] = Math.max(0, this.lp[m.player] - m.amount);
        else if (m.type === T.RECOVER) this.lp[m.player] += m.amount;
        else if (m.type === T.LPUPDATE) this.lp[m.player] = m.lp;
        else if (m.type === T.WIN) { this.winner = m.player; this.ended = true; }
        if (isAsk(m)) ask = this.asked = m;
        else if (m.type === T.RETRY) ask = this.asked; // réponse refusée : le moteur attend toujours la même question, on la repose (sinon la partie reste figée)
      }
      if (st === O.OcgProcessResult.END) { this.ended = true; break; }
      if (st === O.OcgProcessResult.WAITING && ask) break;
    }
    this.pending = this.ended ? null : ask; this.lastEvents = events;
    return { events, ask: this.pending };
  }
  respond(r) { { const m = this.pending, B = O.OcgMessageType; if (m?.type === B.SELECT_BATTLECMD) { const c = r?.action === O.SelectBattleCMDAction.SELECT_BATTLE ? m.attacks[r.index] : null; this.aim = c ? c.controller + ':' + c.location + ':' + c.sequence : null; } else if (m?.type === B.SELECT_IDLECMD) { this.aim = null; const c = r?.action === O.SelectIdleCMDAction.SELECT_SPECIAL_SUMMON ? m.special_summons[r.index] : null; this.sumFor = c && c.location === O.OcgLocation.EXTRA ? c.code : 0; } } // attaque ou invocation de l'Extra Deck en cours : lu par l'affichage
    if (this.pending && this.pending.type === O.OcgMessageType.SELECT_OPTION && r && r.index != null) this.lastOpt = { opts: this.pending.options, i: r.index, player: this.pending.player }; lib.duelSetResponse(this.h, this.pending?.flip && r?.places ? { ...r, places: r.places.map(z => ({ ...z, sequence: backZone(z.location, z.sequence) })) } : r); this.history.push(r); this.pending = null; }
  destroy() { try { lib.destroyDuel(this.h); } catch (e) {} this.h = null; }
  qloc(flags, loc, p = 0) { return lib.duelQueryLocation(this.h, { flags, controller: p, location: loc }); }
  // 2 contre 2 : duelliste (0 ou 1) dont le terrain est dans les zones normales du moteur à cet instant
  frame(team) { if (this.steady) return team ? 1 - this.shown : this.shown; return lib.duelQueryCount(this.h, 10 + team, O.OcgLocation.DECK); }
  count(p, loc) { return lib.duelQueryCount(this.h, p, loc); }
  // État du terrain d'un joueur
  side(p) {
    const L = O.OcgLocation, Q = O.OcgQueryFlags;
    const flags = Q.CODE | Q.POSITION | Q.ATTACK | Q.DEFENSE | Q.LEVEL | Q.RANK | Q.LINK | Q.OVERLAY_CARD | Q.COUNTERS | Q.IS_PUBLIC | Q.ALIAS | Q.STATUS | (this.tag ? Q.OWNER : 0);
    const q = loc => lib.duelQueryLocation(this.h, { flags, controller: p, location: loc });
    const turned = this.steady && this.turn > 0 && lib.duelQueryCount(this.h, 10, L.DECK) !== this.shown, z = loc => { const a = q(loc); return turned ? a.map((_, i) => a[backZone(loc, i)]) : a; };
    return { m: z(L.MZONE), s: z(L.SZONE), hand: q(L.HAND), grave: q(L.GRAVE), banished: q(L.REMOVED), extra: q(L.EXTRA), deck: this.count(p, L.DECK) };
  }
}
// 2 contre 2 : même zone, vue depuis l'autre paire de terrains (Monstres i ↔ i + 7 ; Magie/Piège i ↔ i + 8 ; Terrain 5 ↔ 13)
export function backZone(loc, i) { return loc === 4 ? (i < 7 ? i + 7 : i - 7) : loc === 8 ? (i === 5 ? 13 : i === 13 ? 5 : i < 5 ? i + 8 : i >= 8 && i < 13 ? i - 8 : i) : i; }
function flipZones(o) {
  if (!o || typeof o !== 'object') return;
  if (o.location != null && o.sequence != null) o.sequence = backZone(o.location, o.sequence);
  if (o.triggering_location != null) o.triggering_sequence = backZone(o.triggering_location, o.triggering_sequence);
  for (const v of Object.values(o)) if (v && typeof v === 'object') flipZones(v);
}
// déclarer un nom de carte : les cartes que l'effet accepte (même calcul que le moteur)
export function declarable(opcodes) {
  const op = opcodes.map(BigInt), H = 0x4000n << 48n, out = [];
  for (const [id, c] of DATA.CARDS) {
    const st = []; let alias = false, token = false; const pop = () => st.pop() ?? 0n, bool = b => st.push(b ? 1n : 0n);
    for (const o of op) {
      const k = o >= H ? Number((o - H) >> 32n) : -1; let a, b;
      if (k >= 0 && k <= 5 || k === 8 || k === 9 || k === 0x11 || k === 0x12 || k === 0x13) { b = pop(); a = pop(); }
      switch (k) {
        case 0: st.push(a + b); break; case 1: st.push(a - b); break; case 2: st.push(a * b); break; case 3: st.push(b ? a / b : 0n); break;
        case 4: bool(a && b); break; case 5: bool(a || b); break; case 6: st.push(-pop()); break; case 7: bool(!pop()); break;
        case 8: st.push(a & b); break; case 9: st.push(a | b); break; case 0x10: st.push(~pop()); break; case 0x11: st.push(a ^ b); break;
        case 0x12: st.push(a << b); break; case 0x13: st.push(a >> b); break; case 0x14: alias = true; break; case 0x15: token = true; break;
        case 0x100: bool(BigInt(id) === pop()); break;
        case 0x101: { const s = Number(pop()); bool(c[2].some(x => (x & 0xfff) === (s & 0xfff) && (x & 0xf000 & s) === (s & 0xf000))); break; }
        case 0x102: bool(BigInt(c[3]) & pop()); break; case 0x103: bool(BigInt(c[6]) & pop()); break; case 0x104: bool(BigInt(c[5]) & pop()); break;
        case 0x105: st.push(BigInt(id)); break; case 0x107: st.push(BigInt(c[3])); break; case 0x108: st.push(BigInt(c[6])); break; case 0x109: st.push(BigInt(c[5])); break;
        default: st.push(o);
      }
    }
    if (st.length === 1 && st[0] && (alias || !c[1]) && (token || (c[3] & 0x4001) !== 0x4001)) out.push(id);
  }
  return out;
}
// choisir des cartes pour un total de Niveaux : même vérification que le moteur (sel = positions dans m.selects ; les cartes imposées comptent toujours)
export function sumOk(m, sel) {
  const v = [...m.selects_must, ...sel.map(i => m.selects[i])].map(c => [c.amount & 0xffff, c.amount >>> 16]);
  if (m.select_max) { const lo = v.map(([a, b]) => b && b < a ? b : a), hi = v.map(([a, b]) => Math.max(a, b)), sum = a => a.reduce((x, y) => x + y, 0); return sum(hi) >= m.amount && sum(lo) - Math.min(...lo) < m.amount; }
  if (sel.length < m.min || sel.length > m.max) return false;
  let t = new Set([0]); for (const [a, b] of v) { const n = new Set(); for (const x of t) { n.add(x + a); if (b) n.add(x + b); } t = n; }
  return t.has(m.amount);
}
// première combinaison valable, avec le moins de cartes possible
export function sumPick(m) {
  const n = m.selects.length; let tries = 0;
  const go = (k, from, sel) => { if (++tries > 20000) return null; if (!k) return sumOk(m, sel) ? sel : null; for (let i = from; i <= n - k; i++) { const r = go(k - 1, i + 1, [...sel, i]); if (r) return r; } return null; };
  for (let k = m.select_max ? 0 : m.min; k <= (m.select_max ? n : Math.min(n, m.max)); k++) { const r = go(k, 0, []); if (r) return r; }
  return [];
}
export function isAsk(m) {
  const T = O.OcgMessageType;
  return [T.SELECT_BATTLECMD, T.SELECT_IDLECMD, T.SELECT_EFFECTYN, T.SELECT_YESNO, T.SELECT_OPTION, T.SELECT_CARD, T.SELECT_CHAIN, T.SELECT_PLACE, T.SELECT_POSITION, T.SELECT_TRIBUTE, T.SORT_CHAIN, T.SELECT_COUNTER, T.SELECT_SUM, T.SELECT_DISFIELD, T.SORT_CARD, T.SELECT_UNSELECT_CARD, T.ROCK_PAPER_SCISSORS, T.ANNOUNCE_RACE, T.ANNOUNCE_ATTRIB, T.ANNOUNCE_CARD, T.ANNOUNCE_NUMBER].includes(m.type);
}
// Liste des zones libres d'un masque (SELECT_PLACE / DISFIELD) : bits à 0 = libres
export function freePlaces(m, preferMine = true) {
  const L = O.OcgLocation, out = [], mask = ~m.field_mask >>> 0;
  for (let b = 0; b < 32; b++) if (mask & (1 << b)) { const player = b >= 16 ? 1 - m.player : m.player; const k = b % 16; const location = k < 8 ? L.MZONE : L.SZONE; out.push({ player, location, sequence: m.flip ? backZone(location, k % 8) : k % 8, mine: player === m.player }); }
  return preferMine ? out.sort((a, b) => (b.mine - a.mine)) : out;
}
