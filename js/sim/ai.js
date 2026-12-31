// IA du simulateur : Facile, Novice, Expert
// Facile : joue au hasard avec des erreurs. Novice : règles simples et solides. Expert : teste plusieurs coups sur une copie de la partie.
import { getO, freePlaces, declarable, sumPick, stat } from './engine.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
const R = () => getO().OcgResponseType, T = () => getO().OcgMessageType, L = () => getO().OcgLocation, P = () => getO().OcgPosition;
const atkOf = (duel, c) => { if (c.location !== 4) return c.code ? stat(c.code).atk : 1500; try { const z = duel.side(c.controller).m[c.sequence]; if (!z) return 0; if (z.position & P().FACEDOWN) return 1500; return z.attack ?? 0; } catch (e) { return 0; } };
// Ce que l'IA a le droit de voir des monstres adverses : face cachée = inconnu (1500 supposé)
const seenMon = (duel, p) => duel.side(p).m.filter(Boolean).map(c => (c.position & P().FACEDOWN) ? { ...c, attack: 1500, defense: 1500, hidden: true } : c);
const firstN = n => Array.from({ length: n }, (_, i) => i);

// Mémoire par partie : évite de réactiver sans fin le même effet dans un tour
function mem(duel) { if (!duel) return { turn: -1, used: {}, summoned: false }; /* safe() sans partie */ duel._ai ||= { turn: -1, used: {} }; if (duel._ai.turn !== duel.turn) duel._ai = { turn: duel.turn, used: {}, summoned: false }; return duel._ai; }

// Réponses possibles à une question (pour l'Expert et pour les autres niveaux)
export function options(m, duel) {
  const t = T(), r = R(), O = getO(); const out = [];
  if (m.type === t.SELECT_IDLECMD) {
    m.activates.forEach((c, i) => keepField(duel, m.player, c) || out.push({ type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_ACTIVATE, index: i, _k: 'act', _c: c }));
    m.special_summons.forEach((c, i) => out.push({ type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_SPECIAL_SUMMON, index: i, _k: 'sp', _c: c }));
    m.summons.forEach((c, i) => out.push({ type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_SUMMON, index: i, _k: 'sum', _c: c }));
    m.monster_sets.forEach((c, i) => out.push({ type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_MONSTER_SET, index: i, _k: 'mset', _c: c }));
    m.spell_sets.forEach((c, i) => keepField(duel, m.player, c) || out.push({ type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_SPELL_SET, index: i, _k: 'sset', _c: c }));
    m.pos_changes.forEach((c, i) => out.push({ type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_POS_CHANGE, index: i, _k: 'pos', _c: c }));
    if (m.to_bp) out.push({ type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.TO_BP, index: null, _k: 'bp' });
    if (m.to_ep) out.push({ type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.TO_EP, index: null, _k: 'ep' });
  } else if (m.type === t.SELECT_BATTLECMD) {
    m.attacks.forEach((c, i) => out.push({ type: r.SELECT_BATTLECMD, action: O.SelectBattleCMDAction.SELECT_BATTLE, index: i, _k: 'atk', _c: c }));
    m.chains.forEach((c, i) => out.push({ type: r.SELECT_BATTLECMD, action: O.SelectBattleCMDAction.SELECT_CHAIN, index: i, _k: 'act', _c: c }));
    if (m.to_m2) out.push({ type: r.SELECT_BATTLECMD, action: O.SelectBattleCMDAction.TO_M2, index: null, _k: 'm2' });
    if (m.to_ep) out.push({ type: r.SELECT_BATTLECMD, action: O.SelectBattleCMDAction.TO_EP, index: null, _k: 'ep' });
  } else if (m.type === t.SELECT_CHAIN) {
    m.selects.forEach((c, i) => out.push({ type: r.SELECT_CHAIN, index: i, _k: 'act', _c: c }));
    if (!m.forced) out.push({ type: r.SELECT_CHAIN, index: null, _k: 'pass' });
  }
  return out;
}
const clean = o => { const x = { ...o }; delete x._k; delete x._c; return x; };

// Novice : bon sens
function novice(m, duel, me) {
  const t = T(), r = R(), O = getO(); const M = mem(duel);
  const key = c => c.code + ':' + c.location + ':' + c.sequence;
  switch (m.type) {
    case t.SELECT_IDLECMD: {
      const tries = k => (M.used[k] = (M.used[k] || 0) + 1) <= 2;
      const act = m.activates.findIndex(c => !keepField(duel, me, c) && tries('a' + key(c) + ':' + c.description));
      if (act >= 0) return { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_ACTIVATE, index: act };
      if (m.special_summons.length && tries('sp' + key(m.special_summons[0]))) return { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_SPECIAL_SUMMON, index: 0 };
      if (m.summons.length) { const best = m.summons.map((c, i) => [i, stat(c.code).atk]).sort((a, b) => b[1] - a[1])[0][0]; return { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_SUMMON, index: best }; }
      const set = m.spell_sets.findIndex(c => !keepField(duel, me, c)); if (set >= 0 && tries('ss' + duel.turn + ':' + m.spell_sets.length)) return { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_SPELL_SET, index: set };
      if (m.to_bp && duel.turn > 1 && duel.phase < 256) return { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.TO_BP, index: null };
      return { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.TO_EP, index: null };
    }
    case t.SELECT_BATTLECMD: {
      if (m.attacks.length) {
        const opp = seenMon(duel, 1 - me); const oppMax = Math.max(0, ...opp.filter(c => c.position & P().ATTACK).map(c => c.attack || 0), ...opp.filter(c => c.position & P().DEFENSE).map(c => c.defense || 0));
        const mine = m.attacks.map((c, i) => [i, c, atkOf(duel, c)]).sort((a, b) => b[2] - a[2]);
        const ok = mine.find(([, c, a]) => c.can_direct || !opp.length || a > oppMax || a >= 2400);
        if (ok && (M.used['atk' + key(ok[1])] = (M.used['atk' + key(ok[1])] || 0) + 1) <= 1) return { type: r.SELECT_BATTLECMD, action: O.SelectBattleCMDAction.SELECT_BATTLE, index: ok[0] };
      }
      return endBattle(m, r, O);
    }
    case t.SELECT_CHAIN: if (m.forced) return { type: r.SELECT_CHAIN, index: 0 }; return { type: r.SELECT_CHAIN, index: m.selects.length && Math.random() < .85 ? 0 : null };
    case t.SELECT_EFFECTYN: return { type: r.SELECT_EFFECTYN, yes: true };
    case t.SELECT_YESNO: return { type: r.SELECT_YESNO, yes: true };
    case t.SELECT_OPTION: return { type: r.SELECT_OPTION, index: 0 };
    case t.SELECT_CARD: { // cartes adverses : les plus fortes ; les miennes : les plus faibles (coûts)
      const idx = m.selects.map((c, i) => [i, c]).sort((a, b) => score(duel, me, b[1]) - score(duel, me, a[1])).map(x => x[0]);
      return { type: r.SELECT_CARD, indicies: idx.slice(0, Math.max(1, m.min)) };
    }
    case t.SELECT_TRIBUTE: { const idx = m.selects.map((c, i) => [i, atkOf(duel, c)]).sort((a, b) => a[1] - b[1]).map(x => x[0]); return { type: r.SELECT_TRIBUTE, indicies: idx.slice(0, m.min) }; }
    case t.SELECT_UNSELECT_CARD: if (m.can_finish && m.unselect_cards.length >= m.min) return { type: r.SELECT_UNSELECT_CARD, index: null }; return { type: r.SELECT_UNSELECT_CARD, index: m.select_cards.length ? 0 : null };
    case t.SELECT_SUM: return sumAnswer(m);
    case t.SELECT_POSITION: return { type: r.SELECT_POSITION, position: (m.positions & P().FACEUP_ATTACK) ? P().FACEUP_ATTACK : (m.positions & P().FACEDOWN_DEFENSE) ? P().FACEDOWN_DEFENSE : (m.positions & -m.positions) };
    case t.SELECT_PLACE: return { type: r.SELECT_PLACE, places: freePlaces(m).slice(0, m.count).map(({ player, location, sequence }) => ({ player, location, sequence })) };
    case t.SELECT_DISFIELD: return { type: r.SELECT_DISFIELD, places: freePlaces(m, false).filter(x => !x.mine).concat(freePlaces(m)).slice(0, m.count).map(({ player, location, sequence }) => ({ player, location, sequence })) };
    case t.SELECT_COUNTER: { const out = m.cards.map(() => 0); let left = m.count; m.cards.forEach((c, i) => { const n = Math.min(left, c.count); out[i] = n; left -= n; }); return { type: r.SELECT_COUNTER, counters: out }; }
    case t.SORT_CARD: case t.SORT_CHAIN: return { type: r.SORT_CARD, order: null };
    case t.ANNOUNCE_RACE: return { type: r.ANNOUNCE_RACE, races: bits(m.available).slice(0, m.count).map(v => BigInt(v)) }; // le moteur attend des BigInt
    case t.ANNOUNCE_ATTRIB: return { type: r.ANNOUNCE_ATTRIB, attributes: bits(m.available).slice(0, m.count) };
    case t.ANNOUNCE_NUMBER: return { type: r.ANNOUNCE_NUMBER, value: 0 };
    case t.ANNOUNCE_CARD: { // la carte qui vient d'être activée en face, sinon une carte visible en face, sinon la première acceptée
      const ok = new Set(declarable(m.opcodes)), opp = duel ? duel.side(1 - me) : null; const seen = opp ? [duel.chainBy === 1 - me ? duel.lastCode : 0, ...[...opp.m, ...opp.s, ...opp.grave].map(c => c?.code)] : [];
      return { type: r.ANNOUNCE_CARD, card: seen.find(c => ok.has(c)) ?? (ok.has(14558127) ? 14558127 : [...ok][0]) }; }
    case t.ROCK_PAPER_SCISSORS: return { type: r.ROCK_PAPER_SCISSORS, value: 1 + Math.floor(Math.random() * 3) };
  }
  return null;
}
const bits = v => { const o = []; for (let b = 0; b < 32; b++) if (Number(v) & (1 << b)) o.push((1 << b) >>> 0); return o; };
const sumAnswer = m => ({ type: R().SELECT_SUM, indicies: sumPick(m) });
function score(duel, me, c) { const v = atkOf(duel, c) || 1000; return c.controller === me ? -v : v; }

// Facile : souvent au hasard, avec des oublis
function easy(m, duel, me) {
  const t = T(), r = R(), O = getO();
  if (m.type === t.SELECT_IDLECMD) {
    const M = mem(duel); const opts = options(m, duel).filter(o => o._k !== 'pos' && o._k !== 'mset');
    const acts = opts.filter(o => o._k !== 'bp' && o._k !== 'ep' && ((M.used[o._k + (o._c?.code || '')] = (M.used[o._k + (o._c?.code || '')] || 0) + 1) <= 1));
    if (acts.length && Math.random() < .7) return clean(pick(acts));
    return { type: r.SELECT_IDLECMD, action: m.to_bp && duel.turn > 1 && Math.random() < .8 ? O.SelectIdleCMDAction.TO_BP : O.SelectIdleCMDAction.TO_EP, index: null };
  }
  if (m.type === t.SELECT_BATTLECMD) { const M = mem(duel); if (m.attacks.length && Math.random() < .8) { const i = Math.floor(Math.random() * m.attacks.length); const k = 'ea' + m.attacks[i].code + m.attacks[i].sequence; if ((M.used[k] = (M.used[k] || 0) + 1) <= 1) return { type: r.SELECT_BATTLECMD, action: O.SelectBattleCMDAction.SELECT_BATTLE, index: i }; } return endBattle(m, r, O); }
  if (m.type === t.SELECT_CHAIN && !m.forced) return { type: r.SELECT_CHAIN, index: m.selects.length && Math.random() < .25 ? 0 : null };
  if (m.type === t.SELECT_CARD) { const idx = firstN(m.selects.length).sort(() => Math.random() - .5); return { type: r.SELECT_CARD, indicies: idx.slice(0, Math.max(1, m.min)) }; }
  return novice(m, duel, me);
}

// Expert loyal : mêmes informations qu'un joueur humain (rien de caché n'est lu), mais un meilleur jeu
function oppActed(duel, me) { const t = T(); return (duel.lastEvents || []).some(e => [t.CHAINING, t.SUMMONING, t.SPSUMMONING, t.FLIPSUMMONING, t.ATTACK].includes(e.type) && (e.controller ?? e.card?.controller) === 1 - me); }
function expert(m, duel, me) {
  const t = T(), r = R(), O = getO(); const M = mem(duel);
  if (m.type === t.SELECT_CHAIN) {
    if (m.forced) return { type: r.SELECT_CHAIN, index: 0 };
    // garde ses contres pour répondre à l'adversaire, ne les gaspille pas
    if (!m.selects.length) return { type: r.SELECT_CHAIN, index: null };
    return { type: r.SELECT_CHAIN, index: oppActed(duel, me) || duel.turnPlayer === me ? 0 : null };
  }
  if (m.type === t.SELECT_IDLECMD) {
    const tries = k => (M.used[k] = (M.used[k] || 0) + 1) <= 2; const k = c => c.code + ':' + c.location + ':' + c.sequence;
    const sp = m.special_summons.findIndex(c => tries('sp' + k(c)));
    if (sp >= 0) return { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_SPECIAL_SUMMON, index: sp };
    const act = m.activates.findIndex(c => keepField(duel, me, c) ? false : c.location !== L().HAND || stat(c.code).type & 2 ? tries('a' + k(c) + ':' + c.description) : false);
    if (act >= 0) return { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_ACTIVATE, index: act };
    if (m.summons.length && !M.summoned) { M.summoned = true; const best = m.summons.map((c, i) => [i, stat(c.code).atk]).sort((a, b) => b[1] - a[1])[0][0]; return { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_SUMMON, index: best }; }
    // monstres trop faibles face aux attaquants adverses visibles : passer en défense
    const oppMax = Math.max(0, ...seenMon(duel, 1 - me).filter(c => !c.hidden && (c.position & P().ATTACK)).map(c => c.attack || 0));
    const weak = m.pos_changes.findIndex(c => { const z = duel.side(me).m[c.sequence]; return z && (z.position & P().FACEUP_ATTACK) && (z.attack || 0) < oppMax && tries('pos' + k(c)); });
    if (weak >= 0 && duel.phase >= 256) return { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_POS_CHANGE, index: weak };
    const free = m.spell_sets.findIndex(c => !keepField(duel, me, c)); if (free >= 0 && tries('ss' + m.spell_sets.length)) { const i = m.spell_sets.findIndex(c => stat(c.code).type & 4); return { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_SPELL_SET, index: i >= 0 ? i : free }; }
    if (m.to_bp && duel.turn > 1 && duel.phase < 256) return { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.TO_BP, index: null };
    return { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.TO_EP, index: null };
  }
  if (m.type === t.SELECT_BATTLECMD && m.attacks.length) {
    const opp = seenMon(duel, 1 - me); const lp = duel.lp[1 - me];
    const mine = m.attacks.map((c, i) => [i, c, atkOf(duel, c)]).sort((a, b) => b[2] - a[2]);
    const lethal = !opp.length && mine.reduce((s, x) => s + x[2], 0) >= lp; // K.O. possible : on attaque avec tout
    const weakest = opp.length ? Math.min(...opp.map(c => (c.position & P().ATTACK) ? c.attack : c.defense)) : 0;
    const ok = mine.find(([, c, a]) => lethal || c.can_direct || !opp.length || a > weakest);
    if (ok && (M.used['atk' + ok[1].code + ok[1].sequence] = (M.used['atk' + ok[1].code + ok[1].sequence] || 0) + 1) <= 1) return { type: r.SELECT_BATTLECMD, action: O.SelectBattleCMDAction.SELECT_BATTLE, index: ok[0] };
    return endBattle(m, r, O);
  }
  if (m.type === t.SELECT_CARD && m.selects.some(c => c.controller !== me) && m.selects.some(c => c.controller === me)) {
    // vise d'abord les cartes adverses visibles les plus fortes
    const idx = m.selects.map((c, i) => [i, c]).sort((a, b) => score(duel, me, b[1]) - score(duel, me, a[1])).map(x => x[0]);
    return { type: r.SELECT_CARD, indicies: idx.slice(0, Math.max(1, m.min)) };
  }
  return novice(m, duel, me);
}

// Fin de la Battle Phase ; si aucune sortie n'est permise (monstre obligé d'attaquer), on attaque avec le premier
function endBattle(m, r, O) {
  const A = O.SelectBattleCMDAction;
  if (m.to_m2) return { type: r.SELECT_BATTLECMD, action: A.TO_M2, index: null };
  if (m.to_ep) return { type: r.SELECT_BATTLECMD, action: A.TO_EP, index: null };
  if (m.attacks.length) return { type: r.SELECT_BATTLECMD, action: A.SELECT_BATTLE, index: 0 };
  return { type: r.SELECT_BATTLECMD, action: A.SELECT_CHAIN, index: 0 };
}
// 2 contre 2 : une seule Magie de Terrain par équipe, l'IA ne remplace donc pas celle de son coéquipier (ni la sienne)
const keepField = (duel, me, c) => duel.steady && !!(stat(c.code).type & 0x80000) && c.location === L().HAND && [5, 13].some(i => duel.side(me).s[i]);
export function decide(level, m, duel, me) {
  // jamais un contre (main ou carte posée) sur l'effet que mon camp vient d'activer : l'IA alliée n'annule plus la carte de son coéquipier
  if (m.type === T().SELECT_CHAIN && !m.forced && duel.chainBy === me && m.selects.every(c => c.location === 2 || c.location === 8)) return { type: R().SELECT_CHAIN, index: null };
  const a = level === 'expert' ? expert(m, duel, me) : level === 'facile' ? easy(m, duel, me) : novice(m, duel, me);
  return a || safe(m);
}
// Réponse de secours si le moteur refuse une réponse
export function safe(m) {
  const t = T(), r = R(), O = getO();
  switch (m.type) {
    case t.SELECT_IDLECMD: return { type: r.SELECT_IDLECMD, action: m.to_ep ? O.SelectIdleCMDAction.TO_EP : O.SelectIdleCMDAction.TO_BP, index: null };
    case t.SELECT_BATTLECMD: return endBattle(m, r, O);
    case t.SELECT_CHAIN: return { type: r.SELECT_CHAIN, index: m.forced ? 0 : null };
    case t.SELECT_CARD: return { type: r.SELECT_CARD, indicies: firstN(Math.max(1, m.min)) };
    case t.SELECT_TRIBUTE: return { type: r.SELECT_TRIBUTE, indicies: firstN(m.min) };
    case t.SELECT_UNSELECT_CARD: return { type: r.SELECT_UNSELECT_CARD, index: m.can_finish ? null : 0 };
    default: return novice(m, null, 0);
  }
}
