// IA du simulateur : Facile, Novice, Expert
// Facile : joue au hasard avec des erreurs. Novice : règles simples et solides. Expert : teste plusieurs coups sur une copie de la partie.
import { getO, freePlaces, stat } from './engine.js';

const pick = a => a[Math.floor(Math.random() * a.length)];
const R = () => getO().OcgResponseType, T = () => getO().OcgMessageType, L = () => getO().OcgLocation, P = () => getO().OcgPosition;
const atkOf = (duel, c) => { if (c.location !== 4) return stat(c.code).atk; try { const s = duel.side(c.controller); const z = c.location === L().MZONE ? s.m : null; return z?.[c.sequence]?.attack ?? 0; } catch (e) { return 0; } };
const firstN = n => Array.from({ length: n }, (_, i) => i);

// Mémoire par partie : évite de réactiver sans fin le même effet dans un tour
function mem(duel) { duel._ai ||= { turn: -1, used: {} }; if (duel._ai.turn !== duel.turn) duel._ai = { turn: duel.turn, used: {} }; return duel._ai; }

// Réponses possibles à une question (pour l'Expert et pour les autres niveaux)
export function options(m, duel) {
  const t = T(), r = R(), O = getO(); const out = [];
  if (m.type === t.SELECT_IDLECMD) {
    m.activates.forEach((c, i) => out.push({ type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_ACTIVATE, index: i, _k: 'act', _c: c }));
    m.special_summons.forEach((c, i) => out.push({ type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_SPECIAL_SUMMON, index: i, _k: 'sp', _c: c }));
    m.summons.forEach((c, i) => out.push({ type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_SUMMON, index: i, _k: 'sum', _c: c }));
    m.monster_sets.forEach((c, i) => out.push({ type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_MONSTER_SET, index: i, _k: 'mset', _c: c }));
    m.spell_sets.forEach((c, i) => out.push({ type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_SPELL_SET, index: i, _k: 'sset', _c: c }));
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
      const act = m.activates.findIndex(c => tries('a' + key(c) + ':' + c.description));
      if (act >= 0) return { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_ACTIVATE, index: act };
      if (m.special_summons.length && tries('sp' + key(m.special_summons[0]))) return { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_SPECIAL_SUMMON, index: 0 };
      if (m.summons.length) { const best = m.summons.map((c, i) => [i, stat(c.code).atk]).sort((a, b) => b[1] - a[1])[0][0]; return { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_SUMMON, index: best }; }
      if (m.spell_sets.length && tries('ss' + duel.turn + ':' + m.spell_sets.length)) return { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_SPELL_SET, index: 0 };
      if (m.to_bp && duel.turn > 1 && duel.phase < 256) return { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.TO_BP, index: null };
      return { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.TO_EP, index: null };
    }
    case t.SELECT_BATTLECMD: {
      if (m.attacks.length) {
        const opp = duel.side(1 - me).m.filter(Boolean); const oppMax = Math.max(0, ...opp.filter(c => c.position & P().ATTACK).map(c => c.attack || 0), ...opp.filter(c => c.position & P().DEFENSE).map(c => c.defense || 0));
        const mine = m.attacks.map((c, i) => [i, c, atkOf(duel, c)]).sort((a, b) => b[2] - a[2]);
        const ok = mine.find(([, c, a]) => c.can_direct || !opp.length || a > oppMax || a >= 2400);
        if (ok && (M.used['atk' + key(ok[1])] = (M.used['atk' + key(ok[1])] || 0) + 1) <= 1) return { type: r.SELECT_BATTLECMD, action: O.SelectBattleCMDAction.SELECT_BATTLE, index: ok[0] };
      }
      return { type: r.SELECT_BATTLECMD, action: m.to_m2 ? O.SelectBattleCMDAction.TO_M2 : O.SelectBattleCMDAction.TO_EP, index: null };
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
    case t.ANNOUNCE_RACE: return { type: r.ANNOUNCE_RACE, races: bits(m.available).slice(0, m.count) };
    case t.ANNOUNCE_ATTRIB: return { type: r.ANNOUNCE_ATTRIB, attributes: bits(m.available).slice(0, m.count) };
    case t.ANNOUNCE_NUMBER: return { type: r.ANNOUNCE_NUMBER, value: 0 };
    case t.ANNOUNCE_CARD: return { type: r.ANNOUNCE_CARD, card: 14558127 };
    case t.ROCK_PAPER_SCISSORS: return { type: r.ROCK_PAPER_SCISSORS, value: 1 + Math.floor(Math.random() * 3) };
  }
  return null;
}
const bits = v => { const o = []; for (let b = 0; b < 32; b++) if (Number(v) & (1 << b)) o.push(1 << b); return o; };
function sumAnswer(m) {
  const r = R(); const all = [...m.selects_must.map((c, i) => ({ i, a: c.amount, must: true })), ...m.selects.map((c, i) => ({ i: i + m.selects_must.length, a: c.amount }))];
  const need = m.amount; const picked = all.filter(x => x.must); let tot = picked.reduce((s, x) => s + (x.a & 0xffff), 0);
  for (const x of all.filter(x => !x.must).sort((a, b) => (a.a & 0xffff) - (b.a & 0xffff))) { if (tot >= need) break; picked.push(x); tot += x.a & 0xffff; }
  return { type: r.SELECT_SUM, indicies: picked.map(x => x.i) };
}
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
  if (m.type === t.SELECT_BATTLECMD) { const M = mem(duel); if (m.attacks.length && Math.random() < .8) { const i = Math.floor(Math.random() * m.attacks.length); const k = 'ea' + m.attacks[i].code + m.attacks[i].sequence; if ((M.used[k] = (M.used[k] || 0) + 1) <= 1) return { type: r.SELECT_BATTLECMD, action: O.SelectBattleCMDAction.SELECT_BATTLE, index: i }; } return { type: r.SELECT_BATTLECMD, action: m.to_m2 ? O.SelectBattleCMDAction.TO_M2 : O.SelectBattleCMDAction.TO_EP, index: null }; }
  if (m.type === t.SELECT_CHAIN && !m.forced) return { type: r.SELECT_CHAIN, index: m.selects.length && Math.random() < .25 ? 0 : null };
  if (m.type === t.SELECT_CARD) { const idx = firstN(m.selects.length).sort(() => Math.random() - .5); return { type: r.SELECT_CARD, indicies: idx.slice(0, Math.max(1, m.min)) }; }
  return novice(m, duel, me);
}

// Évaluation d'une position pour le joueur `me`
export function evaluate(duel, me) {
  if (duel.ended) return duel.winner === me ? 1e6 : -1e6;
  const s = [duel.side(0), duel.side(1)]; const v = p => {
    const mon = s[p].m.filter(Boolean); const st = s[p].s.filter(Boolean);
    return duel.lp[p] + mon.reduce((a, c) => a + 500 + ((c.position & P().FACEUP_ATTACK) ? (c.attack || 0) : (c.defense || 0) * .6), 0) + st.length * 300 + s[p].hand.length * 350 + s[p].grave.length * 20;
  };
  return v(me) - v(1 - me);
}
// Joue avec la politique Novice jusqu'à la fin du tour en cours (ou une limite)
function rollout(d, me, maxSteps = 120) {
  const start = d.turn;
  for (let i = 0; i < maxSteps && !d.ended; i++) {
    const { ask } = d.pending ? { ask: d.pending } : d.step(); if (d.ended || !ask) break;
    if (d.turn > start + (d.turnPlayer === me ? 0 : 1)) break;
    const a = novice(ask, d, ask.player); if (!a) break; d.respond(a);
  }
  return evaluate(d, me);
}
function expert(m, duel, me) {
  const t = T();
  const decisive = m.type === t.SELECT_IDLECMD || m.type === t.SELECT_BATTLECMD || (m.type === t.SELECT_CHAIN && m.selects.length);
  if (!decisive) return novice(m, duel, me);
  let opts = options(m, duel);
  const M = mem(duel); opts = opts.filter(o => o._k !== 'act' || (M.used['x' + o._c.code + ':' + o._c.description] || 0) < 2);
  if (opts.length <= 1) return opts.length ? clean(opts[0]) : novice(m, duel, me);
  const cand = opts.slice(0, 9); let best = null, bestV = -Infinity; const t0 = performance.now();
  for (const o of cand) {
    if (performance.now() - t0 > 2500) break;
    let v; try { const d = duel.fork(); d.respond(clean(o)); v = rollout(d, me); d.destroy(); } catch (e) { v = -Infinity; }
    if (o._k === 'ep' || o._k === 'pass') v -= 50; // préfère agir à égalité
    if (v > bestV) { bestV = v; best = o; }
  }
  if (best?._k === 'act') M.used['x' + best._c.code + ':' + best._c.description] = (M.used['x' + best._c.code + ':' + best._c.description] || 0) + 1;
  return best ? clean(best) : novice(m, duel, me);
}

export function decide(level, m, duel, me) {
  const a = level === 'expert' ? expert(m, duel, me) : level === 'facile' ? easy(m, duel, me) : novice(m, duel, me);
  return a || safe(m);
}
// Réponse de secours si le moteur refuse une réponse
export function safe(m) {
  const t = T(), r = R(), O = getO();
  switch (m.type) {
    case t.SELECT_IDLECMD: return { type: r.SELECT_IDLECMD, action: m.to_ep ? O.SelectIdleCMDAction.TO_EP : O.SelectIdleCMDAction.TO_BP, index: null };
    case t.SELECT_BATTLECMD: return { type: r.SELECT_BATTLECMD, action: m.to_ep ? O.SelectBattleCMDAction.TO_EP : O.SelectBattleCMDAction.TO_M2, index: null };
    case t.SELECT_CHAIN: return { type: r.SELECT_CHAIN, index: m.forced ? 0 : null };
    case t.SELECT_CARD: return { type: r.SELECT_CARD, indicies: firstN(Math.max(1, m.min)) };
    case t.SELECT_TRIBUTE: return { type: r.SELECT_TRIBUTE, indicies: firstN(m.min) };
    case t.SELECT_UNSELECT_CARD: return { type: r.SELECT_UNSELECT_CARD, index: m.can_finish ? null : 0 };
    default: return novice(m, null, 0);
  }
}
