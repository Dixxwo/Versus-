// réponses « comme un humain » (variées) pour les tests en ligne
import { getO } from '/js/sim/engine.js'; import { decide } from '/js/sim/ai.js';
let r = 12345; const rnd = () => { r ^= r << 13; r >>>= 0; r ^= r >>> 17; r ^= r << 5; r >>>= 0; return r / 4294967296; }; const ri = n => Math.floor(rnd() * n);
const sh = n => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function human(m, d, me) {
  const O = getO(), t = O.OcgMessageType, rr = O.OcgResponseType, I = O.SelectIdleCMDAction;
  switch (m.type) {
    case t.SELECT_IDLECMD: { const o = []; m.activates.forEach((_, i) => o.push(['a', i])); m.special_summons.forEach((_, i) => o.push(['s', i])); m.summons.forEach((_, i) => o.push(['n', i]));
      if (o.length && rnd() < .85) { const [k, i] = o[ri(o.length)]; return { type: rr.SELECT_IDLECMD, action: k === 'a' ? I.SELECT_ACTIVATE : k === 's' ? I.SELECT_SPECIAL_SUMMON : I.SELECT_SUMMON, index: i }; }
      return m.to_bp && rnd() < .5 ? { type: rr.SELECT_IDLECMD, action: I.TO_BP, index: null } : { type: rr.SELECT_IDLECMD, action: I.TO_EP, index: null }; }
    case t.SELECT_CHAIN: if (m.selects.length && (m.forced || rnd() < .6)) return { type: rr.SELECT_CHAIN, index: ri(m.selects.length) }; return { type: rr.SELECT_CHAIN, index: null };
    case t.SELECT_EFFECTYN: return { type: rr.SELECT_EFFECTYN, yes: rnd() < .8 };
    case t.SELECT_YESNO: return { type: rr.SELECT_YESNO, yes: rnd() < .6 };
    case t.SELECT_OPTION: return { type: rr.SELECT_OPTION, index: ri(m.options.length) };
    case t.SELECT_CARD: { const max = Math.min(m.max, m.selects.length), min = Math.min(m.min, max); const k = min + ri(max - min + 1); return { type: rr.SELECT_CARD, indicies: sh(m.selects.length).slice(0, Math.max(1, k)) }; }
    case t.SELECT_UNSELECT_CARD: if (m.can_finish && rnd() < .35) return { type: rr.SELECT_UNSELECT_CARD, index: null }; if (m.select_cards.length) return { type: rr.SELECT_UNSELECT_CARD, index: ri(m.select_cards.length) }; return { type: rr.SELECT_UNSELECT_CARD, index: null };
  }
  return decide('novice', m, d, me);
}
