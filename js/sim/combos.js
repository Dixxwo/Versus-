// Assistant de combos : le vrai moteur essaie lui-même des suites d'actions, en jouant en premier, avec une main de départ
// tirée du deck. On ne montre que ce que le moteur a réellement réussi : aucun combo n'est inventé.
// L'adversaire est un mannequin qui ne répond jamais (le combo est montré « sans interruption »).
import { loadAll, Duel, getO, stat, enName, scriptOf, freePlaces } from './engine.js';
import { safe } from './ai.js';
import { S, sheet, esc } from '../core.js';
import { ensure } from '../cards.js';

const FILL = 15025844; // monstre Normal sans effet : complète la main, ne doit jamais être utilisé
const DUMMY = { main: Array(40).fill(FILL), extra: [] };
const nm = c => S.cards.get(+c)?.name || enName(c) || 'Carte ' + c;
const LOC = () => getO().OcgLocation;
const EXTRA_T = 0x40 | 0x2000 | 0x800000 | 0x4000000; // Fusion, Synchro, Xyz, Lien

// rejoue une suite de réponses depuis le début (le moteur est déterministe) et renvoie la question suivante
function replay(base, hist) {
  const d = new Duel(base); let r = d.step();
  for (const h of hist) { if (!r.ask) { d.destroy(); return null; } d.respond(h); r = d.step(); }
  return { d, ask: r.ask, events: r.events };
}
const usedFill = evs => evs.some(e => e.type === getO().OcgMessageType.MOVE && e.card === FILL && e.from?.location === LOC().HAND);

// réponses « évidentes » (pas de choix intéressant) ; null = c'est un vrai choix à explorer
function auto(m, d) {
  const t = getO().OcgMessageType, r = getO().OcgResponseType, P = getO().OcgPosition;
  if (m.player !== 0) { if (m.type === t.SELECT_CHAIN) return { type: r.SELECT_CHAIN, index: null }; return safe(m); }
  switch (m.type) {
    case t.SELECT_CHAIN: { // on active ses effets utiles, jamais une carte qui gêne (Floraison de Cendres…) contre soi-même
      const i = m.selects.findIndex(c => !(c.location === LOC().HAND && !(stat(c.code).type & 6)) && !/CATEGORY_NEGATE|CATEGORY_DISABLE/.test(scriptOf(c.code)));
      return { type: r.SELECT_CHAIN, index: m.forced ? Math.max(0, i) : i >= 0 ? i : null }; }
    case t.SELECT_EFFECTYN: return { type: r.SELECT_EFFECTYN, yes: true };
    case t.SELECT_YESNO: return { type: r.SELECT_YESNO, yes: true };
    case t.SELECT_PLACE: { const f = freePlaces(m)[0]; return f ? { type: r.SELECT_PLACE, places: [{ player: f.player, location: f.location, sequence: f.sequence }] } : safe(m); }
    case t.SELECT_POSITION: return { type: r.SELECT_POSITION, position: m.positions & P.FACEUP_ATTACK ? P.FACEUP_ATTACK : m.positions & P.FACEUP_DEFENSE ? P.FACEUP_DEFENSE : m.positions & P.FACEDOWN_DEFENSE ? P.FACEDOWN_DEFENSE : P.FACEDOWN_ATTACK };
    case t.SELECT_CARD: { if (m.min === 1 && m.max === 1 && new Set(m.selects.map(c => c.code)).size > 1) return null;
      const ok = m.selects.map((c, i) => [c, i]).filter(([c]) => c.code !== FILL).map(x => x[1]); const pick = (ok.length >= m.min ? ok : m.selects.map((_, i) => i)).slice(0, Math.max(1, m.min));
      return { type: r.SELECT_CARD, indicies: pick }; }
    case t.SELECT_OPTION: return m.options.length > 1 ? null : { type: r.SELECT_OPTION, index: 0 };
    case t.SELECT_IDLECMD: return null;
    case t.SELECT_BATTLECMD: return null;
    default: return safe(m);
  }
}

// les choix à explorer pour une question
function choices(m, st) {
  const t = getO().OcgMessageType, r = getO().OcgResponseType, A = getO().OcgSelectIdleCMDAction ?? getO().SelectIdleCMDAction;
  if (m.type === t.SELECT_IDLECMD) {
    const out = [];
    m.activates.forEach((c, i) => out.push({ type: r.SELECT_IDLECMD, action: A.SELECT_ACTIVATE, index: i, _w: `Active ${nm(c.code)}` }));
    m.special_summons.forEach((c, i) => out.push({ type: r.SELECT_IDLECMD, action: A.SELECT_SPECIAL_SUMMON, index: i, _w: `Invoque spécialement ${nm(c.code)}` }));
    m.summons.forEach((c, i) => { if (c.code !== FILL) out.push({ type: r.SELECT_IDLECMD, action: A.SELECT_SUMMON, index: i, _w: `Invoque normalement ${nm(c.code)}` }); });
    return out;
  }
  if (m.type === t.SELECT_CARD) { const seen = new Set(); return m.selects.map((c, i) => [c, i]).filter(([c]) => c.code !== FILL && !seen.has(c.code) && seen.add(c.code)).slice(0, 5).map(([c, i]) => ({ type: r.SELECT_CARD, indicies: [i], _w: `choisis ${nm(c.code)}` })); }
  if (m.type === t.SELECT_OPTION) return m.options.map((_, i) => ({ type: r.SELECT_OPTION, index: i, _w: '' }));
  return [];
}

// ce que vaut le terrain obtenu (d'après les cartes réellement en jeu à la fin)
// start = la main de départ : une carte piochée par un effet est due au hasard du Deck, on ne la compte pas
function board(d, start) {
  const s = d.side(0), mons = s.m.filter(Boolean), sts = s.s.filter(Boolean), hand = (s.hand || []).filter(c => c && c.code !== FILL && start.includes(c.code));
  const neg = c => /CATEGORY_NEGATE|CATEGORY_DISABLE|NegateActivation|NegateEffect/.test(scriptOf(c.code)) && /EFFECT_TYPE_QUICK_O|EFFECT_TYPE_ACTIVATE|EFFECT_TYPE_QUICK_F/.test(scriptOf(c.code));
  const intr = c => !neg(c) && /EFFECT_TYPE_QUICK_O/.test(scriptOf(c.code)) && /CATEGORY_DESTROY|CATEGORY_REMOVE|CATEGORY_TOHAND|CATEGORY_TODECK|CATEGORY_CONTROL/.test(scriptOf(c.code));
  const onField = [...mons, ...sts]; const ints = [...onField, ...hand];
  const negs = ints.filter(neg), others = ints.filter(intr);
  const ex = mons.filter(c => stat(c.code).type & EXTRA_T).length;
  const score = mons.reduce((a, c) => a + .5 + (c.attack || 0) / 1200 + (stat(c.code).type & EXTRA_T ? .8 : 0), 0) + negs.length * 2.5 + others.length * 1.2 + sts.length * .4;
  return { score, mons: mons.map(c => c.code), sts: sts.map(c => c.code), hand: hand.map(c => c.code), negs: negs.map(c => c.code), others: others.map(c => c.code) };
}
const sig = d => { const s = d.side(0); const k = a => (a || []).filter(Boolean).map(c => c.code).sort().join(','); return [k(s.hand), k(s.m), k(s.s), k(s.grave), k(s.removed)].join('|'); };

// cherche la meilleure suite depuis une main ; budget = temps maximum en ms
// Parcours en profondeur : on suit la première idée sur la partie en cours, les autres idées sont rejouées plus tard depuis le début
async function bestLine(deck, hand, budget, yieldNow) {
  const main = [...deck.main]; for (const c of hand) { const i = main.indexOf(c); if (i >= 0) main.splice(i, 1); }
  const base = { seed: 12345, lp: [8000, 8000], decks: [{ main, extra: deck.extra }, DUMMY], hand: [...hand, ...Array(5 - hand.length).fill(FILL)] };
  const t0 = Date.now(), t = getO().OcgMessageType; let best = null, n = 0; const seen = new Set();
  const stack = [{ hist: [], words: [] }];
  while (stack.length && Date.now() - t0 < budget) {
    let { hist, words } = stack.pop(); let r = replay(base, hist); n++; if (!r) continue;
    if (n % 6 === 0) await yieldNow();
    try {
      let evs = r.events;
      for (let g = 0; g < 400 && r.ask && Date.now() - t0 < budget; g++) {
        if (usedFill(evs) || r.d.turn > 1) break;
        let a = auto(r.ask, r.d);
        if (!a) {
          const m = r.ask;
          if (m.type === t.SELECT_IDLECMD) {
            const key = sig(r.d); if (seen.has(key)) break; seen.add(key);
            const b = board(r.d, hand); if (!best || b.score > best.b.score) best = { b, hist, words };
            if (words.length >= 16) break;
          }
          const cs = choices(m); if (!cs.length) break;
          const wordsFor = c => m.type === t.SELECT_IDLECMD ? [...words, c._w] : words.length && c._w ? [...words.slice(0, -1), words[words.length - 1] + ` (${c._w})`] : words;
          for (const c of cs.slice(1).reverse()) { const { _w, ...x } = c; stack.push({ hist: [...hist, x], words: wordsFor(c) }); }
          const { _w, ...x } = cs[0]; words = wordsFor(cs[0]); a = x;
        }
        r.d.respond(a); hist = [...hist, a]; const s2 = r.d.step(); r = { d: r.d, ask: s2.ask, events: s2.events }; evs = s2.events;
      }
    } finally { r?.d?.destroy(); } // chaque partie rejouée libère sa mémoire, sinon le téléphone sature
  }
  return best && best.words.length ? { ...best, tried: n } : null;
}

// détail réel de la suite gardée : ce que le moteur a fait à chaque action (recherches, envois, Invocations)
function detail(deck, hand, hist) {
  const main = [...deck.main]; for (const c of hand) { const i = main.indexOf(c); if (i >= 0) main.splice(i, 1); }
  const base = { seed: 12345, lp: [8000, 8000], decks: [{ main, extra: deck.extra }, DUMMY], hand: [...hand, ...Array(5 - hand.length).fill(FILL)] };
  const d = new Duel(base), t = getO().OcgMessageType, L = LOC(); const out = []; let cur = null;
  const note = e => {
    if (!cur) return;
    if (e.type === t.MOVE && e.card && e.card !== FILL) {
      const f = e.from?.location, to = e.to?.location;
      if (f === L.DECK && to === L.HAND) cur.fx.push(`ajoute ${nm(e.card)} du Deck à ta main`);
      else if (f === L.DECK && to === L.GRAVE) cur.fx.push(`envoie ${nm(e.card)} du Deck au Cimetière`);
      else if (f === L.GRAVE && to === L.HAND) cur.fx.push(`récupère ${nm(e.card)} du Cimetière`);
      else if (to === L.REMOVED) cur.fx.push(`bannit ${nm(e.card)}`);
      else if (f === L.DECK && to === L.SZONE) cur.fx.push(`pose ${nm(e.card)} depuis le Deck`);
    }
    if (e.type === t.SPSUMMONING) { const c = e.code ?? e.card; if (c) cur.fx.push(`invoque spécialement ${nm(c)}`); }
  };
  let r = d.step(); let i = 0;
  for (const h of hist) {
    if (!r.ask) break;
    if (r.ask.type === t.SELECT_IDLECMD && r.ask.player === 0) { const lst = h.action === (getO().SelectIdleCMDAction).SELECT_ACTIVATE ? r.ask.activates : h.action === getO().SelectIdleCMDAction.SELECT_SUMMON ? r.ask.summons : r.ask.special_summons; const c = lst?.[h.index]; cur = { act: c ? (h.action === getO().SelectIdleCMDAction.SELECT_ACTIVATE ? 'Active ' : h.action === getO().SelectIdleCMDAction.SELECT_SUMMON ? 'Invoque normalement ' : 'Invoque spécialement ') + nm(c.code) : '?', fx: [] }; out.push(cur); i++; }
    if (r.ask.type === t.SELECT_CHAIN && r.ask.player === 0 && h.index != null) { const c = r.ask.selects[h.index]; if (c) { cur = { act: 'Active ' + nm(c.code), fx: [] }; out.push(cur); } }
    d.respond(h); r = d.step(); r.events.forEach(note);
  }
  d.destroy();
  out.forEach(s => { s.fx = [...new Set(s.fx)].filter(x => !s.act.toLowerCase().endsWith(x.replace('invoque spécialement ', '').toLowerCase()) || !x.startsWith('invoque')); });
  return out;
}

// analyse complète d'un deck { main: [codes], extra: [codes] } ; onProgress(texte, 0..1)
export async function findCombos(deck, onProgress = () => {}, timeMs = 45000) {
  await loadAll();
  const t0 = Date.now(); const yieldNow = () => new Promise(r => setTimeout(r, 0));
  const uniq = [...new Set(deck.main)].filter(c => c !== FILL);
  const found = [];
  // 1) une seule carte de départ
  for (let k = 0; k < uniq.length && Date.now() - t0 < timeMs * .55; k++) {
    onProgress(`Essai de ${nm(uniq[k])}…`, k / uniq.length * .55);
    const l = await bestLine(deck, [uniq[k]], Math.min(2500, timeMs * .55 / uniq.length), yieldNow); if (l && l.b.score >= 2) found.push({ hand: [uniq[k]], ...l });
  }
  // 2) deux cartes de départ : on associe les meilleures cartes trouvées entre elles et avec les autres cartes à effet
  const starters = found.sort((a, b) => b.b.score - a.b.score).slice(0, 6).map(f => f.hand[0]);
  const pairs = []; for (const a of starters) for (const b of uniq) if (a !== b && !pairs.some(p => p.includes(a) && p.includes(b))) pairs.push([a, b]);
  for (let k = 0; k < pairs.length && Date.now() - t0 < timeMs; k++) {
    onProgress(`Essai de ${nm(pairs[k][0])} + ${nm(pairs[k][1])}…`, .55 + k / pairs.length * .45);
    const single = Math.max(...found.filter(f => pairs[k].includes(f.hand[0])).map(f => f.b.score), 0);
    const l = await bestLine(deck, pairs[k], 2000, yieldNow); if (l && l.b.score > single + 1.5) found.push({ hand: pairs[k], ...l });
  }
  onProgress('Vérification des étapes…', 1);
  const list = found.sort((a, b) => b.b.score - a.b.score).slice(0, 12).map(f => ({ hand: f.hand, score: f.b.score, end: f.b, steps: detail(deck, f.hand, f.hist) }));
  return { list, searched: uniq.length, ms: Date.now() - t0 };
}

// ---- fenêtre « Combos » du deck (écran Mes decks) ----
let running = false;
export async function openCombos(v) {
  const flat = z => Object.entries(z || {}).flatMap(([id, q]) => Array(q).fill(+id));
  const deck = { main: flat(v.main), extra: flat(v.extra) };
  if (deck.main.length < 20) return sheet('<div class="gt h2 center">Combos</div><p class="sb center" style="margin-top:10px">Il faut au moins 20 cartes dans le Main Deck.</p>');
  if (running) return; running = true;
  const el = sheet(`<div class="gt h2 center">Combos du deck</div><p class="sb center" style="margin:6px 0 12px">Le simulateur essaie lui-même tes cartes, en jouant en premier. Environ une minute.</p>
    <div class="sim-bar"><i id="cbb" style="width:0%"></i></div><div class="sb center" id="cbt" style="margin-top:8px">Chargement du moteur…</div>`);
  try {
    const r = await findCombos(deck, (txt, p) => { const t = document.getElementById('cbt'), b = document.getElementById('cbb'); if (t) t.textContent = txt; if (b) b.style.width = Math.round(p * 100) + '%'; }, 60000);
    await ensure([...new Set(r.list.flatMap(c => [...c.hand, ...c.end.mons, ...c.end.sts, ...c.end.hand]))]).catch(() => {});
    if (!document.getElementById('cbt')) return; // fenêtre fermée pendant l'analyse
    const best = r.list[0]?.score;
    const tags = c => [c.hand.length === 1 ? '1 carte de départ' : '2 cartes de départ', c.steps.length <= 4 ? 'Facile' : null, c.score === best ? '\ue00a Le plus fort' : null, (c.end.negs.length + c.end.others.length) >= 2 ? `${c.end.negs.length + c.end.others.length} interruptions` : null].filter(Boolean);
    const names = a => a.map(x => esc(nm(x))).join(', ');
    sheet(`<div class="gt h2 center">Combos du deck</div>
      <p class="sb center" style="margin:6px 0 12px">${r.list.length ? `${r.list.length} suite(s) réellement jouée(s) par le moteur, en jouant en premier, sans réponse de l'adversaire.` : 'Le moteur n’a trouvé aucun enchaînement notable avec une ou deux cartes de départ.'}</p>
      ${r.list.map((c, i) => `<div class="pn" style="margin-bottom:10px;padding:12px">
        <div class="gt" style="font-size:15px">Combo ${i + 1} — ${names(c.hand)}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 8px">${tags(c).map(t => `<span class="chip on" style="font-size:11px">${esc(t)}</span>`).join('')}</div>
        <ol class="sb" style="margin:0;padding-left:20px;line-height:1.5">${c.steps.map(s => `<li><b>${esc(s.act)}</b>${s.fx.length ? ' : ' + esc(s.fx.join(', ')) : ''}</li>`).join('')}</ol>
        <div class="sb" style="margin-top:8px"><b>Résultat :</b> ${c.end.mons.length ? 'monstres ' + names(c.end.mons) : 'aucun monstre'}${c.end.sts.length ? ' · Magies/Pièges ' + names(c.end.sts) : ''}${c.end.hand.length ? ' · en main ' + names(c.end.hand) : ''}</div>
        ${c.end.negs.length || c.end.others.length ? `<div class="sb" style="margin-top:4px"><b>Peut interrompre l'adversaire :</b> ${names([...c.end.negs, ...c.end.others])} <span style="opacity:.7">(d'après le texte des cartes)</span></div>` : ''}
      </div>`).join('')}
      <p class="sb center" style="font-size:11px;opacity:.75;margin-top:6px">Chaque étape a été jouée par le vrai moteur de règles avec les cartes de ce deck. L'ordre du Deck peut changer une carte piochée par un effet.</p>`);
  } catch (e) { console.error(e); const t = document.getElementById('cbt'); if (t) t.textContent = 'L’analyse a échoué : ' + (e.message || e); }
  finally { running = false; }
}
