// Simulateur Versus : plateau jouable 1 contre 1 — contre l'IA, en entraînement ou en ligne contre un ami
import { S, esc, save, toast, sheet, closeSheet, confirmBox, uid, buzz } from '../core.js';
import { R, render } from '../screens.js';
import { cols, hdr, seg, sec, avatar } from '../ui.js';
import { ensure, cname, typeLine, refreshEnglish } from '../cards.js';
import { addLog, MIN as TIP_MIN } from '../conseils.js';
import { sound } from '../fx.js';
import { matchFx } from './fx.js';
import { loadAll, Duel, getO, enName, descText, frDesc, fxHints, hasCard, freePlaces, declarable, sumOk, stat } from './engine.js';
import { decide, safe } from './ai.js';
import * as b3 from './b3d.js';
import * as PD from '../predual.js';
import { open as scene, can3d } from '../scene.js';
import { PUZZLES, ORDER, LEVELS, puzzleOpts, cardsOf, goalText, puzzleAnswer, goalMet, dailyPuzzle, dayKey } from './puzzles.js';
import { sceau, ton, court } from './sceau.js';
import { collect, capture, hurry, lpRoll, conceal, direct, afterRender, release, wait, busy, animHooks, signal } from './anim.js';
import { play as sfx, playMusic, stopMusic, preload } from '../audio.js';
import { api, whoami, pav } from '../online.js';
import { rewardInto, rewardSlot, ogi, fmt } from '../ogors.js';
const OG_LV = [200, 400, 600, 800, 1000]; // même barème que le serveur (app.ogor_reward)
import { myCos, othersCos, withDeckCos, victoryHtml, addFeats, checkQuests, titleOf, badgeOf, badgeImg } from '../cosmetics.js';

const go = h => { location.hash = h; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LV = { facile: 'Facile', novice: 'Novice', expert: 'Expert' };
const decks = () => S.data.decks.filter(d => !d.archived);
const verOf = d => d.vers[d.vers.length - 1];
const expand = o => Object.entries(o || {}).flatMap(([id, n]) => Array(n).fill(+id));
const nameOf = code => S.cards.get(+code)?.name || enName(code) || 'Carte ' + code;
const img = (code, big) => artImg(code, big); // illustration choisie dans le deck joué

/* ---------- Préparation ---------- */
const SET = { mode: '1v1', mine: null, aiDeck: 'gen', aiMine: null, ai2: 'gen', ai2Mine: null, mate: 'gen', mateMine: null, level: 'novice', first: 'rand', watch: 'me' };
R.sim = {
  nav: 'home',
  html: () => {
    const D = decks(); const qd = new URLSearchParams(location.hash.split('?')[1] || '').get('deck'); if (qd && D.some(d => d.id === qd)) SET.mine = qd;
    SET.mine ||= S.data.profile.favDeck && D.find(d => d.id === S.data.profile.favDeck) ? S.data.profile.favDeck : D[0]?.id || null;
    const cnt = d => Object.values(verOf(d).main).reduce((a, b) => a + b, 0);
    const opt = sel => D.map(d => `<option value="${d.id}" ${sel === d.id ? 'selected' : ''}>${esc(d.name)} · ${cnt(d)} cartes</option>`).join('');
    const tag = SET.mode === '2v2';
    const foe = (n, k, sg, si, sf, lab) => `<div class="lab" style="margin:14px 0 6px">${lab}</div>${seg(sg, [['gen', '\ue010 Généré'], ['same', 'Le même'], ['pick', 'Mes decks'], ['friend', '\ue017 D’un ami']], SET[k])}
    ${SET[k] === 'pick' && D.length ? `<label class="fld" style="margin-top:10px"><span>Deck de ${n}</span><select class="inp" id="${si}">${opt(SET[k === 'aiDeck' ? 'aiMine' : 'ai2Mine'] || D[0].id)}</select></label>` : SET[k] === 'friend' ? friendPick(sf, k === 'aiDeck' ? 'aiFd' : 'ai2Fd', 'Deck de ' + n) : `<p class="sb" style="margin:8px 0 0">${SET[k] === 'gen' ? 'Un deck d’un archétype au hasard est construit pour ' + n + '.' : 'Le même deck que toi.'}</p>`}`;
    return hdr('Duel contre l’IA', 'SIMULATEUR · EFFETS AUTOMATIQUES') + cols('foot-r', `
    <div class="pn sim-hero enter"><div class="sim-bot" aria-hidden="true">\ue015</div><div><div class="gt" style="font-size:19px">${tag ? 'Ton équipe contre l’ordinateur' : 'Toi contre l’ordinateur'}</div><div class="sb">${tag ? '2 contre 2 européen : 16 000 PV par équipe, un terrain par duelliste, tours 1A, 2A, 1B, 2B. Ton coéquipier est une IA.' : 'Le moteur applique toutes les règles et les effets de plus de 13 000 cartes. Joue tes vrais decks.'}</div></div></div>
    <div class="lab" style="margin:0 0 6px">MODE</div>${seg('smo', [['1v1', '1 contre 1'], ['2v2', '2 contre 2']], SET.mode)}
    <div class="lab" style="margin:12px 0 6px">QUI JOUE ?</div>${seg('svw', [['me', '\ue017 Moi contre l’IA'], ['ai', '\ue013 IA contre IA']], SET.watch)}${SET.watch === 'ai' ? `<p class="sb" style="margin:6px 0 0">Tu regardes : l’IA joue aussi avec ton deck. Pause et vitesse dans le menu du duel.</p>` : ''}
    ${D.length ? `<label class="fld" style="margin-top:12px"><span>Ton deck${tag ? ' (1A)' : ''}</span><select class="inp" id="sm">${opt(SET.mine)}</select></label>` : `<div class="pn empty">Crée d’abord un deck (ou génère-en un) pour jouer.</div>`}
    ${tag ? `<div class="lab" style="margin:14px 0 6px">DECK DE TON COÉQUIPIER IA (1B)</div>${seg('smt', [['gen', '\ue010 Généré'], ['same', 'Le même'], ['pick', 'Mes decks'], ['friend', '\ue017 D’un ami']], SET.mate)}
    ${SET.mate === 'pick' && D.length ? `<label class="fld" style="margin-top:10px"><span>Deck de 1B</span><select class="inp" id="st">${opt(SET.mateMine || D[0].id)}</select></label>` : ''}${SET.mate === 'friend' ? friendPick('sft', 'mateFd', 'Deck de 1B') : ''}` : ''}
    ${tag ? foe('2A', 'aiDeck', 'sad', 'sa', 'sfd', 'DECK DE L’ADVERSAIRE 2A') + foe('2B', 'ai2', 'sbd', 'sb2', 'sfb', 'DECK DE L’ADVERSAIRE 2B') : `<div class="lab" style="margin:14px 0 6px">DECK DE L’IA</div>${seg('sad', [['gen', '\ue010 Généré'], ['same', 'Le même'], ['pick', 'Mes decks'], ['friend', '\ue017 D’un ami']], SET.aiDeck)}
    ${SET.aiDeck === 'pick' && D.length ? `<label class="fld" style="margin-top:10px"><span>Deck de l’IA</span><select class="inp" id="sa">${opt(SET.aiMine || D[0].id)}</select></label>` : SET.aiDeck === 'friend' ? friendPick('sfd', 'aiFd', 'Deck de l’IA') : `<p class="sb" style="margin:8px 0 0">${SET.aiDeck === 'gen' ? 'Un deck d’un archétype au hasard est construit pour l’IA.' : 'Duel miroir : même deck des deux côtés.'}</p>`}`}`, `
    <div class="lab" style="margin:16px 0 6px">NIVEAU DE L’IA</div>${seg('slv', [['facile', '\ue043 Facile'], ['novice', '\ue044 Novice'], ['expert', '\ue045 Expert']], SET.level)}
    <p class="sb" style="margin:8px 0 0">${{ facile: 'Joue simplement et fait des erreurs. Idéal pour découvrir.', novice: 'Joue proprement : invoque ses meilleurs monstres, attaque quand elle gagne, utilise ses Pièges.', expert: 'Joue comme un joueur expérimenté : garde ses contres pour tes meilleurs coups, cherche le K.O., protège ses monstres. Ne voit jamais tes cartes cachées.' }[SET.level]}</p>
    <div class="lab" style="margin:16px 0 6px">${tag ? 'QUELLE ÉQUIPE COMMENCE ?' : 'QUI COMMENCE ?'}</div>${seg('sfi', [['rand', '\ue02a Au hasard'], ['me', tag ? 'La mienne' : 'Moi'], ['ai', tag ? 'L’adverse' : 'L’IA']], SET.first)}
    <div class="lab" style="margin:16px 0 6px">PLATEAU</div>${seg('spl', PLATEAUX, S.data.settings?.plateau || 'classique')}`, `
    <button class="pg big" id="sgo" style="margin-top:18px" ${D.length ? '' : 'disabled'}>\ue000 Lancer le duel</button><button class="pg md dark" id="srp" style="margin-top:10px;width:100%">\ue023 Revoir une partie</button><p class="sb center land-hint" style="margin:8px 0 0">\ue00c Le duel se joue en paysage : prépare-toi à tourner ton téléphone.</p>
    <div id="sld" class="sim-load" hidden><div class="sb center" id="sldt">Chargement du moteur…</div><div class="sim-bar"><i id="sldb"></i></div><div class="sb center" style="font-size:11px">Environ 6 Mo la première fois, ensuite instantané.</div></div>`);
  },
  mount: () => {
    const el = document.getElementById('app');
    if (FD.list && Date.now() - (FD.t || 0) > 120000) FD.list = null;
    el.querySelector('[data-seg=spl]')?.addEventListener('click', e => { const v = e.target.closest('button')?.dataset.v; if (v) { setPlateau(v); render(); } });
    ['smo', 'svw', 'smt', 'sad', 'sbd', 'slv', 'sfi'].forEach(k => el.querySelector(`[data-seg=${k}]`)?.addEventListener('click', e => { const v = e.target.closest('button')?.dataset.v; if (!v) return; if (k === 'smo') SET.mode = v; if (k === 'svw') SET.watch = v; if (k === 'smt') SET.mate = v; if (k === 'sad') SET.aiDeck = v; if (k === 'sbd') SET.ai2 = v; if (k === 'slv') SET.level = v; if (k === 'sfi') SET.first = v; render(); }));
    el.querySelector('#st')?.addEventListener('change', e => { SET.mateMine = e.target.value; });
    el.querySelector('#sm')?.addEventListener('change', e => { SET.mine = e.target.value; });
    el.querySelector('#sa')?.addEventListener('change', e => { SET.aiMine = e.target.value; });
    el.querySelector('#sb2')?.addEventListener('change', e => { SET.ai2Mine = e.target.value; });
    el.querySelector('#sfb')?.addEventListener('change', e => { SET.ai2Fd = e.target.value; });
    el.querySelector('#sgo')?.addEventListener('click', start);
    el.querySelector('#srp')?.addEventListener('click', replaysSheet);
    el.querySelector('#sfd')?.addEventListener('change', e => { SET.aiFd = e.target.value; });
    el.querySelector('#sft')?.addEventListener('change', e => { SET.mateFd = e.target.value; });
    if ((SET.aiDeck === 'friend' || (SET.mode === '2v2' && (SET.mate === 'friend' || SET.ai2 === 'friend'))) && FD.list == null && !FD.busy) loadFriendDecks().then(() => { if (location.hash.startsWith('#/sim')) render(); });
  }
};
// Decks de mes amis : seulement ceux qui sont valides (40 à 60 cartes, liste TCG respectée, cartes connues du simulateur)
const FD = { list: null, busy: false, nolog: false };
async function loadFriendDecks() {
  FD.busy = true;
  try {
    const me = await whoami(); if (!me) { FD.nolog = true; FD.list = []; return; } FD.nolog = false;
    const fr = (await api.friends(me.id)).filter(f => f.status === 'accepted'); const who = Object.fromEntries(fr.map(f => [f.who.id, f.who.pseudo]));
    const rows = await api.friendDecks(Object.keys(who));
    const { deckIssues } = await import('../ui.js'); await ensure([...new Set(rows.flatMap(r => [...Object.keys(r.main), ...Object.keys(r.extra), ...Object.keys(r.side)]).map(Number))]).catch(() => {});
    FD.list = rows.filter(r => !deckIssues({ main: r.main, extra: r.extra, side: r.side }).length).map(r => ({ key: r.owner + ':' + r.id, pseudo: who[r.owner] || '?', name: r.name, n: Object.values(r.main).reduce((a, b) => a + b, 0), deck: { main: expand(r.main), extra: expand(r.extra) } }));
  } catch (e) { FD.list = []; FD.err = true; } finally { FD.busy = false; FD.t = Date.now(); }
}
function friendPick(id, k, label) {
  if (FD.list == null) return '<p class="sb" style="margin:8px 0 0"><span class="spin"></span> Chargement des decks de tes amis…</p>';
  if (FD.nolog) return '<p class="sb" style="margin:8px 0 0">Connecte-toi pour jouer contre les decks de tes amis. <a href="#/compte?next=sim">Me connecter ›</a></p>';
  if (!FD.list.length) return `<p class="sb" style="margin:8px 0 0">${FD.err ? 'Impossible de charger les decks de tes amis (hors ligne ?).' : 'Aucun deck valide partagé par tes amis pour l’instant. Un deck apparaît ici quand ton ami ouvre Versus avec ce deck valide (40 à 60 cartes, liste TCG respectée).'}</p>`;
  if (!FD.list.some(x => x.key === SET[k])) SET[k] = FD.list[0].key;
  return `<label class="fld" style="margin-top:10px"><span>${label}</span><select class="inp" id="${id}">${FD.list.map(x => `<option value="${esc(x.key)}" ${SET[k] === x.key ? 'selected' : ''}>${esc(x.pseudo)} · ${esc(x.name)} · ${x.n} cartes</option>`).join('')}</select></label><p class="sb" style="margin:6px 0 0">\ue007 Deck valide · liste TCG respectée</p>`;
}
const friendDeck = k => FD.list?.find(x => x.key === SET[k]) || null;

let G = null; // partie en cours
let loadedOnce = false;
async function start() {
  const b = document.getElementById('sgo'); const ld = document.getElementById('sld'); b.disabled = true; ld.hidden = false;
  const txt = t => { const e = document.getElementById('sldt'); if (e) e.textContent = t; };
  try {
    const mine = decks().find(d => d.id === SET.mine) || decks()[0];
    if (!loadedOnce) { loadedOnce = true; sfx('loading'); }
    await loadAll(p => { const e = document.getElementById('sldb'); if (e) e.style.width = Math.round(p * 100) + '%'; txt('Chargement du moteur… ' + Math.round(p * 100) + ' %'); });
    if (SET.mode === '2v2') return await startTag(mine, txt);
    let ai, aiName;
    if (SET.aiDeck === 'friend') { const f = friendDeck('aiFd'); if (!f) throw new Error('Choisis le deck d’un ami'); ai = f.deck; aiName = f.name + ' (' + f.pseudo + ')'; }
    else if (SET.aiDeck === 'same') { ai = { main: expand(verOf(mine).main), extra: expand(verOf(mine).extra) }; aiName = mine.name; }
    else if (SET.aiDeck === 'pick') { const d = decks().find(x => x.id === (SET.aiMine || decks()[0].id)); ai = { main: expand(verOf(d).main), extra: expand(verOf(d).extra) }; aiName = d.name; }
    else { txt('Construction du deck de l’IA…'); const { generate } = await import('../gen.js'); const g = await generate({ size: 40, onStep: txt }); ai = { main: expand(g.main), extra: expand(g.extra) }; aiName = 'Deck ' + g.label; }
    const me = { main: expand(verOf(mine).main), extra: expand(verOf(mine).extra) };
    const miss = [...me.main, ...me.extra].filter(i => !hasCard(i));
    if (me.main.length - miss.length < 20) throw new Error('Ton deck doit contenir au moins 20 cartes reconnues par le simulateur');
    txt('Préparation des cartes…'); const all = [...new Set([...me.main, ...me.extra, ...ai.main, ...ai.extra])]; await ensure(all).catch(() => {}); await refreshEnglish(all);
    const toss = await localToss([PD.meP(mine.name, myTitle()), PD.aiP('IA ' + LV[SET.level], aiName, 1, topCard(ai))]), humanFirst = toss.first;
    const decksArr = humanFirst ? [me, ai] : [ai, me];
    const duel = new Duel({ seed: Math.floor(Math.random() * 2 ** 31), decks: decksArr });
    G = { mode: 'ai', oppName: 'IA ' + LV[SET.level], duel, me: humanFirst ? 0 : 1, ai: humanFirst ? 1 : 0, level: SET.level, deckId: mine.id, deckName: mine.name, aiName, aiCover: topCard(ai), log: [], ask: null, prev: {}, miss: miss.length, done: false, thinking: false, vs: !!toss.done, vsP: toss.done };
    if (SET.watch === 'ai') { G.watch = true; G.myName = 'IA (' + mine.name + ')'; }
    go('#/simplay'); if (miss.length) setTimeout(() => toast(miss.length + ' carte(s) inconnue(s) du simulateur retirée(s)'), 800);
  } catch (e) { toast(e.message || 'Impossible de lancer le simulateur'); b.disabled = false; ld.hidden = true; }
}

const myTitle = () => titleOf({ avatar: { cos: myCos() } });
const topCard = d => { const c = [...(d.extra || []), ...(d.main || [])].map(id => S.cards.get(+id)).filter(c => c?.atk != null).sort((a, b) => b.atk - a.atk)[0]; return c?.id || 0; };
// VS puis pile ou face contre l'IA (« Au hasard ») : le camp gagnant choisit quelle équipe commence ; en 2 contre 2, l'équipe désignée choisit ensuite son premier joueur.
// Rend { first, done, du, odu } : done = l'écran est refermé (le duel attend pour distribuer). Sans 3D : tirage simple, comme avant.
function localToss(players) {
  const fixed = SET.first === 'me' ? true : SET.first === 'ai' ? false : null; if (fixed != null || !PD.can() || SET.watch === 'ai') return Promise.resolve({ first: fixed ?? Math.random() < .5 });
  const duo = players.length > 2, face = Math.random() < .5;
  return new Promise(res => {
    const go2 = (first, k) => { const o = { first, done: p.begin(k) }; if (duo) { if (first) o.du = k === 0 ? 0 : 1; else o.odu = k - 2; } res(o); };
    const team = mine => { if (!duo) return go2(mine, mine ? 0 : 1); p.who({ mine, solo: true, left: mine ? 20 : 0 }); if (!mine) setTimeout(() => go2(false, 2 + (Math.random() < .5)), 1700); else tm = setTimeout(() => vote(Math.random() < .5 ? 0 : 1), 21000); };
    let tm = 0, voted = false; const vote = k => { if (voted) return; voted = true; clearTimeout(tm); setTimeout(() => { p.votes({ 0: k, 1: k }); setTimeout(() => go2(true, k), 900); }, 500); }; // l'IA alliée est toujours d'accord avec toi
    const p = PD.pre({ mode: 'match', duo, face, players }, { choose: m => team(m), vote, tossed: () => { if (!face) setTimeout(() => team(Math.random() < .5), 1300); }, fail: () => res({ first: Math.random() < .5 }) });
  });
}

// 2 contre 2 contre l'IA : toi (1A) + IA (1B) contre deux IA (2A, 2B)
async function startTag(mine, txt) {
  const { generate } = await import('../gen.js'); const mk = d => ({ main: expand(verOf(d).main), extra: expand(verOf(d).extra) });
  const build = async (kind, pickId, who) => {
    if (kind === 'same') return { deck: mk(mine), name: mine.name };
    if (kind === 'friend') { const f = friendDeck({ '1B': 'mateFd', '2A': 'aiFd', '2B': 'ai2Fd' }[who]); if (!f) throw new Error('Choisis le deck d’un ami'); return { deck: f.deck, name: f.name + ' (' + f.pseudo + ')' }; }
    if (kind === 'pick') { const d = decks().find(x => x.id === (pickId || decks()[0].id)); return { deck: mk(d), name: d.name }; }
    txt('Construction du deck de ' + who + '…'); const g = await generate({ size: 40, onStep: t => txt(who + ' : ' + t) }); return { deck: { main: expand(g.main), extra: expand(g.extra) }, name: 'Deck ' + g.label };
  };
  const me = mk(mine); const miss = [...me.main, ...me.extra].filter(i => !hasCard(i));
  if (me.main.length - miss.length < 20) throw new Error('Ton deck doit contenir au moins 20 cartes reconnues par le simulateur');
  const mate = await build(SET.mate, SET.mateMine, '1B'), oa = await build(SET.aiDeck, SET.aiMine, '2A'), ob = await build(SET.ai2, SET.ai2Mine, '2B');
  txt('Préparation des cartes…'); const all = [...new Set([me, mate.deck, oa.deck, ob.deck].flatMap(x => [...x.main, ...x.extra]))]; await ensure(all).catch(() => {}); await refreshEnglish(all);
  const toss = await localToss([PD.meP(mine.name, myTitle()), PD.aiP('IA alliée', mate.name, -1, topCard(mate.deck)), PD.aiP('IA 2A', oa.name, 1, topCard(oa.deck)), PD.aiP('IA 2B', ob.name, 1, topCard(ob.deck))]), humanFirst = toss.first, D0 = toss.du || 0, E0 = toss.odu || 0; // D0 : ma place dans l'équipe (1 = mon coéquipier joue avant moi)
  const ord = (a, b, k) => k ? [b, a] : [a, b], mine2 = ord(me, mate.deck, D0), opp2 = ord(oa.deck, ob.deck, E0);
  const duel = new Duel({ seed: Math.floor(Math.random() * 2 ** 31), tag: true, tv: 3, lp: 16000, decks: humanFirst ? [mine2, opp2] : [opp2, mine2] });
  const M = humanFirst ? 0 : 1, A = 1 - M; const set = x => new Set([...x.main, ...x.extra]); const n = x => x.main.filter(hasCard).length - 5;
  G = { mode: 'ai', tag: true, oppName: 'Équipe adverse', mateName: 'IA alliée', oppNames: ord('IA 2A', 'IA 2B', E0), myDu: D0, vs: !!toss.done, vsP: toss.done, duel, me: M, ai: A, level: SET.level, deckId: mine.id, deckName: mine.name, aiName: oa.name + ' / ' + ob.name, log: [], ask: null, prev: {}, miss: miss.length, done: false, thinking: false,
    tv: D0, follow: true, xk: { [M]: xkOf(mine2[0], M), [M + 2]: xkOf(mine2[1], M + 2), [A]: xkOf(opp2[0], A), [A + 2]: xkOf(opp2[1], A + 2) }, codes: { [M]: mine2.map(set), [A]: opp2.map(set) }, dk: { [M]: n(mine2[0]), [M + 2]: n(mine2[1]), [A]: n(opp2[0]), [A + 2]: n(opp2[1]) } };
  if (SET.watch === 'ai') G.watch = true;
  go('#/simplay'); if (miss.length) setTimeout(() => toast(miss.length + ' carte(s) inconnue(s) du simulateur retirée(s)'), 800);
}

/* ---------- Plateau ---------- */
// les duels se jouent en paysage : on demande au téléphone de tourner l'écran (plein écran + verrou paysage).
// Android (Chrome) l'accepte ; l'iPhone le refuse : il garde le message « Tourne ton téléphone ».
async function landLock() {
  try { if (screen.orientation?.type?.startsWith('landscape')) return; const d = document.documentElement; if (!document.fullscreenElement && d.requestFullscreen) await d.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); G && (G.locked = true); } catch (e) {}
}
// avant le duel : « Tourne ton téléphone », le duel ne démarre qu'une fois en paysage
function rotWait(then) {
  document.getElementById('rotwait')?.remove(); const g = G;
  const el = document.createElement('div'); el.id = 'rotwait'; el.className = 'rotwait'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-label', 'Tourne ton téléphone');
  el.innerHTML = `<i aria-hidden="true">\ue00c</i><b>Tourne ton téléphone</b><span>Le duel se joue en paysage.<br>Il commence dès que ton téléphone est tourné.</span><button class="pg md dark" data-x>Annuler</button>`;
  const mq = matchMedia('(orientation:landscape)'); const ok = () => { if (!mq.matches) return; mq.removeEventListener('change', ok); el.remove(); if (G === g) then(); };
  mq.addEventListener('change', ok);
  el.querySelector('[data-x]').onclick = () => { mq.removeEventListener('change', ok); el.remove(); G = null; go('#/sim'); };
  document.body.appendChild(el);
}
function landReady() {
  if (matchMedia('(orientation:landscape)').matches) return Promise.resolve(true);
  return new Promise(res => {
    document.getElementById('rotwait')?.remove();
    const el = document.createElement('div'); el.id = 'rotwait'; el.className = 'rotwait'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-label', 'Tourne ton téléphone');
    el.innerHTML = `<i aria-hidden="true">\ue00c</i><b>Tourne ton téléphone</b><span>Le duel se joue en paysage.<br>Il commence quand vous êtes tous les deux en paysage.</span><button class="pg md dark" data-x>Annuler</button>`;
    const mq = matchMedia('(orientation:landscape)'); const ok = () => { if (!mq.matches) return; mq.removeEventListener('change', ok); el.remove(); res(true); };
    mq.addEventListener('change', ok);
    el.querySelector('[data-x]').onclick = () => { mq.removeEventListener('change', ok); el.remove(); starting = null; res(false); go('#/social'); };
    document.body.appendChild(el);
  });
}
function landUnlock() { try { screen.orientation?.unlock?.(); if (document.fullscreenElement) document.exitFullscreen?.(); } catch (e) {} }
R.simplay = {
  full: true,
  html: () => G ? `<div class="sim" id="sim"></div>` : `<div class="sim"><div class="onl-load" style="margin:auto">Aucune partie en cours</div></div>`,
  leave: () => { endPick(); endMate(); mateIn?.el?.remove(); document.getElementById('emopop')?.remove(); document.querySelectorAll('.emo-b').forEach(x => x.remove()); document.body.classList.remove('in-duel'); document.getElementById('chainov')?.remove(); document.getElementById('mdask')?.remove(); document.getElementById('rotwait')?.remove(); landUnlock(); b3.close(); stopMusic(1.2, true); },
  mount: () => { if (!G) { setTimeout(() => go('#/sim'), 300); return; } document.body.classList.add('in-duel'); landLock(); preload(['cards', 'combat', 'effects', 'summons']); if (!G.started && matchMedia('(orientation:portrait)').matches) return rotWait(R.simplay.mount); if (!G.started) { G.started = true; G.startLp = Math.max(...[0, 1].map(p => G.duel.lp[p] < 999999 ? G.duel.lp[p] : 0)) || 8000; if (G.mode === 'ai' || G.mode === 'train') sfx('duel_start'); } setTimeout(() => duelMusic(), 400); const el = document.getElementById('sim') || document.getElementById('app').appendChild(Object.assign(document.createElement('div'), { className: 'sim', id: 'sim' })); el.innerHTML = ''; draw(); if (G.mode !== 'guest') pump(); }
};

const L = () => getO().OcgLocation, P = () => getO().OcgPosition, T = () => getO().OcgMessageType, RT = () => getO().OcgResponseType;
const PH = { 1: 'PIOCHE', 2: 'STANDBY', 4: 'MAIN 1', 8: 'COMBAT', 16: 'COMBAT', 32: 'COMBAT', 64: 'COMBAT', 128: 'COMBAT', 256: 'MAIN 2', 512: 'FIN' };
// Phrase du journal pour un joueur donné (« Tu … » pour lui, le nom de l'adversaire sinon)
const PHN = { 1: ['DRAW PHASE', 'Phase de pioche'], 2: ['STANDBY PHASE', 'Phase de préparation'], 4: ['MAIN PHASE 1', 'Phase principale 1'], 8: ['BATTLE PHASE', 'Phase de combat'], 256: ['MAIN PHASE 2', 'Phase principale 2'], 512: ['END PHASE', 'Phase de fin'] };
// La chaîne, comme dans Master Duel : chaque maillon est une carte reliée par une chaîne en métal,
// puis la résolution se fait du dernier maillon au premier
// musique du duel : calme, intense en combat, tendue quand mes PV sont bas
function duelMusic(phaseBig) {
  if (!G || G.done || document.body.dataset.page !== 'simplay') return; if (phaseBig) G.inBattle = /BATTLE/.test(phaseBig);
  const lp = G.duel.lp[G.me]; const danger = lp < 999999 && lp <= Math.max(2000, (G.startLp || 8000) * .25);
  playMusic(danger ? 'danger' : G.inBattle ? 'intense' : 'calm');
}
const animSpeed = () => G?.catchUp ? .3 : 1.5; // vitesse unique et constante (celle des anciennes animations « Lentes ») ; seule exception : revenir d'une longue coupure en ligne
// une étape de la chaîne (ajout d'un maillon, résolution, annulation, fin)
async function chainStep(st) {
  if (!G) return; G.chain ||= [];
  if (st.s === 'add') { const pf = G.pendFx && G.pendFx.code === st.code ? G.pendFx : null; G.pendFx = null; G.chain.push({ code: st.code, ctrl: st.ctrl, at: st.at, own: st.own, fx: pf ? pf.fx : st.fx, picked: !!pf, st: 'wait' }); renderChain(true); if (G.chain.length > 1) sfx('chain_link'); buzz(12); await wait(G.chain.length > 1 ? 700 : 350); }
  else if (st.s === 'solve') { const l = G.chain[st.n - 1]; if (!l) return; l.st = 'solving'; renderChain(); sfx('chain_resolve'); await wait(1000); }
  else if (st.s === 'neg') { const l = G.chain[st.n - 1]; if (!l) return; l.st = 'neg'; renderChain(); buzz(20); await signal('annule', [l.at], { mode: st.mode || 'effet', codes: [l.code], own: l.own }); }
  else if (st.s === 'done') { const l = G.chain[st.n - 1]; if (l && l.st !== 'neg') l.st = 'done'; renderChain(); await wait(350); }
  else if (st.s === 'fx') { const l = G.chain.find(x => x.st === 'solving') || G.chain.filter(x => x.st === 'wait').at(-1); if (!l) { G.pendFx = { code: st.code, fx: st.fx }; return; } l.fx = st.fx; l.picked = true; renderChain(); await wait(1400); }
  else if (st.s === 'end') { renderChain(); await wait(300); G.chain = []; G.chainQuiet = false; G.pendFx = null; renderChain(); }
}
// présentation d'une activation : grande carte, effet activé, numéro du maillon — le temps de comprendre
async function present(it, mini) { // mini : la carte se signale déjà sur le plateau, on ajoute seulement le texte de l'effet
  if (!G || !document.getElementById('sim')) return;
  document.getElementById('presov')?.remove();
  const mine = it.ctrl === G.me; const du = G.tag ? (it.du ?? tagWho(it.ctrl, it.code)) : 0; // 2 contre 2 : toi, ton coéquipier ou un adversaire
  const who = G.tag ? (mine && du === MYD() ? 'TU ACTIVES' : esc(tagName(it.ctrl, du).toUpperCase()) + (mine ? ' (TON COÉQUIPIER)' : '') + ' ACTIVE') : mine ? 'TU ACTIVES' : esc((G.oppName || 'L’adversaire').toUpperCase()) + ' ACTIVE';
  const tg = (it.tg || []).map(x => x.code ? (x.ctrl === G.me ? 'ton ' : 'son ') + tgName(x) : 'une ' + tgName(x));
  const el = document.createElement('div'); el.id = 'presov'; el.className = 'pres ' + (mine ? 'me' : 'op') + (mini ? ' mini' : '') + ((it.n || 1) > 1 ? ' rep' : ''); el.setAttribute('aria-live', 'assertive');
  el.innerHTML = `<div class="pres-in"><div class="pres-card"><img src="${img(it.code, true)}" data-yc="${it.code}" alt=""></div><div class="pres-t"><span class="lab">${who} · MAILLON ${it.n || 1}</span><b>${esc(nameOf(it.code))}</b>${it.fx ? `<em>\ue001 ${esc(cut(it.fx, 220))}</em>` : ''}${tg.length ? `<i>\ue009 Sur ${esc(tg.join(', '))}</i>` : ''}</div></div>`;
  document.body.appendChild(el); buzz(mine ? 8 : 18);
  await wait(mini ? 1500 : mine ? 1200 : 1900);
  el.classList.add('out'); await wait(220); el.remove();
}
// grands bandeaux « À toi de jouer », « Draw Phase »…
// la partie de terrain du joueur dont c'est le tour s'allume en jaune pendant 3 secondes
function turnLight(root, b) {
  const tb = G.tag ? root.querySelector(`.tb[data-${b.mine ? 'tb' : 'od'}="${b.du}"]`) : null; if (b3.turnGlow(!b.mine, +(tb?.dataset.side || 0))) return;
  const R = [...(tb || root).querySelectorAll('[data-zone]')].filter(z => z.classList.contains('o') !== b.mine).map(z => z.getBoundingClientRect()).filter(r => r.width); if (!R.length) return; // sans 3D : même halo, en simple
  const x = Math.min(...R.map(r => r.left)) - 6, y = Math.min(...R.map(r => r.top)) - 6, g = document.createElement('i'); g.className = 'tlight'; g.style.cssText = `left:${x}px;top:${y}px;width:${Math.max(...R.map(r => r.right)) + 6 - x}px;height:${Math.max(...R.map(r => r.bottom)) + 6 - y}px`; document.body.appendChild(g); setTimeout(() => g.remove(), 3000);
}
async function showBanner(b) {
  if (G?.done) return; // duel fini : plus de bandeau de phase par-dessus l'écran de fin
  const root = document.getElementById('sim'); if (!root) return;
  root.querySelector('.sban')?.remove();
  const el = document.createElement('div'); el.className = 'sban ' + (b.mine ? 'me' : 'op') + (b.turn ? ' turn' : ''); el.setAttribute('aria-live', 'polite');
  el.innerHTML = `<div class="sban-in"><b>${esc(b.big)}</b><small>${esc(b.small || '')}</small></div>`;
  root.appendChild(el); if (b.turn) { turnLight(root, b); sfx('transition'); buzz(15); } else if (/MAIN PHASE 2|END PHASE/.test(b.big) && G.wasBattle) { sfx('battle_end'); G.wasBattle = false; }
  if (/BATTLE/.test(b.big)) G.wasBattle = true; duelMusic(b.big);
  await wait(b.turn ? 1500 : 1150); el.classList.add('out'); await wait(200); el.remove();
}
// un tapotement efface le texte de la chaîne (la carte et son numéro restent)
document.addEventListener('pointerdown', e => { const el = document.getElementById('chainov'); if (!el || !G || e.target.closest?.('#sheet')) return; G.chainQuiet = true; el.classList.add('quiet'); }, true);
function mdChain(el, ch) {
  el.className = 'chain-ov md' + (G.chainQuiet ? ' quiet' : '');
  const cur = ch.find(l => l.st === 'solving'), pk = !cur && ch.at(-1)?.picked && ch.at(-1).st === 'wait' ? ch.at(-1) : null, fx = cur?.fx || pk?.fx;
  const st = l => l.st === 'solving' ? 'Résolution…' : l.st === 'neg' ? 'Annulé' : l.st === 'done' ? 'Résolu' : 'Activation de l’effet';
  el.innerHTML = `<div class="mdch-h">\ue035 Chaîne</div>${ch.map((l, i) => `<div class="mdch-l ${l.st}"><span class="cnum ${l.ctrl === G.me ? 'b' : 'r'}">${i + 1}</span><img src="${img(l.code)}" alt=""><span><b>${esc(nameOf(l.code))}</b><small>${st(l)}</small></span></div>`).join('')}${fx ? `<p class="mdch-fx">\ue001 ${esc(cut(fx, 170))}</p>` : ''}`;
  chainMarks();
}
function chainMarks() {
  const root = document.getElementById('sim'); if (!root) return;
  root.querySelectorAll('.cmk').forEach(x => x.remove()); root.querySelectorAll('.chn-on').forEach(x => x.classList.remove('chn-on', 'chn-b', 'chn-r'));
  if (!land1()) return; const used = new Set();
  (G.chain || []).forEach((l, i) => { if (l.st === 'done' || l.st === 'neg') return;
    const c = [...root.querySelectorAll(`.sboard [data-zone="${l.at}"] > .scd[data-code="${l.code}"]`)].find(x => !used.has(x) && x.offsetParent && x.closest('.sz')?.classList.contains('o') === (l.ctrl !== G.me)); if (!c) return;
    used.add(c); c.classList.add('chn-on', l.ctrl === G.me ? 'chn-b' : 'chn-r'); c.insertAdjacentHTML('beforeend', `<span class="cmk ${l.ctrl === G.me ? 'b' : 'r'}" aria-hidden="true">${i + 1}</span>`); });
}
function renderChain(fresh) {
  let el = document.getElementById('chainov'); const ch = G?.chain || [];
  const show = ch.length > 0;
  if (!show || !document.getElementById('sim')) { el?.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'chainov'; el.className = 'chain-ov' + (G.chainQuiet ? ' quiet' : ''); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
  if (land1()) return mdChain(el, ch);
  const cur = ch.find(l => l.st === 'solving');
  el.innerHTML = `<div class="ch-lab">CHAÎNE · ${ch.length} MAILLON${ch.length > 1 ? 'S' : ''}</div><div class="ch-row">${ch.map((l, i) => `${i ? `<i class="ch-link ${fresh && i === ch.length - 1 ? 'grow' : ''}" aria-hidden="true"></i>` : ''}<div class="ch-card ${l.ctrl === G.me ? 'me' : 'op'} ${l.st} ${fresh && i === ch.length - 1 ? 'new' : ''}"><img src="${img(l.code)}" alt="${esc(nameOf(l.code))}"><b>${i + 1}</b>${l.st === 'neg' ? '<em>\ue006</em>' : l.st === 'done' ? '<em class="ok">\ue007</em>' : ''}</div>`).join('')}</div>
    ${!cur && ch.at(-1)?.picked && ch.at(-1).st === 'wait' ? `<div class="ch-res"><span>EFFET CHOISI · MAILLON ${ch.length}</span><b>${esc(nameOf(ch.at(-1).code))}</b><small>${esc(cut(ch.at(-1).fx, 200))}</small></div>` : ''}${cur ? `<div class="ch-res"><span>RÉSOLUTION DU MAILLON ${ch.indexOf(cur) + 1}</span><b>${esc(nameOf(cur.code))}</b>${cur.fx ? `<small>${esc(cut(cur.fx, 160))}</small>` : ''}</div>` : ch.some(l => l.st === 'neg') && !ch.some(l => l.st === 'wait') ? '' : ch.at(-1)?.st === 'neg' ? '' : ''}${ch.filter(l => l.st === 'neg').length && !cur ? `<div class="ch-res neg"><span>EFFET ANNULÉ</span><b>${esc(nameOf(ch.filter(l => l.st === 'neg').at(-1).code))}</b></div>` : ''}`;
}
function lineOf(m, viewer, opp, vdu = MYD()) {
  const t = T(); const vb = (p, tu, il) => { if (G.tag) { const du = m._du ?? tagWho(p, m.code); return p === viewer && du === vdu ? 'Tu ' + tu : tagName(p, du) + ' ' + il; } return p === viewer ? 'Tu ' + tu : opp + ' ' + il; };
  if (m.type === t.NEW_TURN) return [`— Tour ${G.duel.turn} : ${G.tag ? 'à ' + (m.player === viewer && tagActive(m.player) === vdu ? 'toi' : tagName(m.player, tagActive(m.player))) : m.player === viewer ? 'à toi' : 'à ' + opp} —`, 1];
  if (m.type === t.SUMMONING) return [`${vb(m.controller, 'invoques', 'invoque')} ${nameOf(m.code)}`, 1, 'card'];
  if (m.type === t.SPSUMMONING) return [`\ue010 ${vb(m.controller, 'invoques spécialement', 'invoque spécialement')} ${nameOf(m.code)}`, 1, 'card'];
  if (m.type === t.FLIPSUMMONING) return [`${vb(m.controller, 'retournes', 'retourne')} ${nameOf(m.code)}`, 1];
  if (m.type === t.SET) return [`${vb(m.controller, 'poses', 'pose')} une carte`, 1];
  if (m.type === t.CHAINING) return [`\ue001 ${vb(m.controller, 'actives', 'active')} ${nameOf(m.code)}`, 1, 'coin'];
  if (m.type === t.ATTACK) { const a = m.card, d = m.target; return [`\ue000 ${nameOf(G.duel.side(a.controller).m[a.sequence]?.code)} attaque ${d ? (fdAt({ ...d, location: L().MZONE, position: undefined }) ? 'un monstre face verso' : nameOf(G.duel.side(d.controller).m[d.sequence]?.code)) : 'directement'}`, 1]; }
  if (m.type === t.DAMAGE) return [`\ue036 ${G.tag ? (m.player === viewer ? 'Ton équipe perd' : 'L’équipe adverse perd') : m.player === viewer ? 'Tu perds' : opp + ' perd'} ${m.amount} PV`, 1, 'hit'];
  if (m.type === t.RECOVER) return [`\ue037 ${G.tag ? (m.player === viewer ? 'Ton équipe gagne' : 'L’équipe adverse gagne') : m.player === viewer ? 'Tu gagnes' : opp + ' gagne'} ${m.amount} PV`, 0, 'heal'];
  if (m.type === t.WIN) return [m.player === viewer ? '\ue008 Victoire !' : 'Défaite', 0];
  return null;
}
// texte de l'effet activé (description = code << 20 | numéro du texte)
// texte de l'effet choisi : la ligne « ● » de la carte (en français) qui correspond au choix, sinon le petit texte du moteur
function optFx(lo) {
  const o = lo.opts[lo.i]; if (o == null) return ''; const code = Number(BigInt(o) >> 20n);
  const fr = code ? S.cards.get(+code)?.desc : ''; const bl = fr ? fr.split('●').slice(1).map(x => x.split('\n')[0].trim()).filter(Boolean) : [];
  if (bl.length === lo.opts.length) return bl[lo.i];
  return frDesc(o) || optFr(o, code) || trOpt(descText(o)) || descText(o);
}
const FXM = new Map();
// phrase française de l'effet (description = code << 20 | numéro) ; '' quand on ne peut pas l'identifier avec certitude (fx.js)
function fxText(desc, fallbackCode, loc = 0) { // loc : endroit de la carte, seulement pour un effet déclenché (question Oui/Non du moteur)
  if (desc == null) return ''; const d = BigInt(desc), own = Number(d >> 20n), code = own || fallbackCode, n = Number(d & 0xfffffn);
  if (own) loc = 0; if (!code || (!own && n && n !== 1150 && !loc)) return ''; // texte système (« Activer en Zone Pendule »…) : ce n'est pas un effet de la carte
  const i = own ? n : null, txt = S.cards.get(+code)?.desc || '', k = [code, i, loc, txt.length].join('|');
  if (!FXM.has(k)) FXM.set(k, matchFx(txt, fxHints(code, i, loc), i)); return FXM.get(k);
}
// petit nom que le moteur donne à l'effet : affiché quand la phrase française n'est pas identifiée
const fxLab = desc => desc == null ? '' : frDesc(desc) || trOpt(descText(desc)) || descText(desc);
const fxOn = (desc, code, loc) => { const fx = fxText(desc, code, loc), lab = fx ? '' : fxLab(desc); return fx ? `<span class="fxon">${esc(fx)}</span>` : `<span class="fxon lab0">${lab ? 'Effet proposé : ' + esc(lab) : 'Utiliser l’effet de cette carte'}</span>`; };
// réponses de chaîne qui sont à moi (2 contre 2 en ligne : chacun ne voit que ses propres cartes) ; i = numéro attendu par le moteur
function chainList(m) {
  const solo = G.tag && G.mode !== 'ai', own = G.tag ? G.me + 2 * MYD() : 0;
  return m.selects.map((c, i) => ({ c, i })).filter(({ c }) => { const o = solo ? ownerAt(c.controller, c.location, c.sequence) : null; return o == null || o === own; });
}
// cartes dont le moteur propose un effet EN CE MOMENT : clé → nombre d'effets. Seule source du surlignage jaune.
function fxKeys() {
  const m = G.ask, t = T(), out = {}; if (!m || (m.player != null && m.player !== G.me)) return out;
  const l = m.type === t.SELECT_CHAIN ? chainList(m).map(x => x.c) : m.type === t.SELECT_IDLECMD ? m.activates : m.type === t.SELECT_BATTLECMD ? m.chains : m.type === t.SELECT_EFFECTYN && m.location ? [m] : [];
  for (const c of l) { const k = key(c.controller, c.location, c.sequence); out[k] = (out[k] || 0) + 1; }
  return out;
}
const fxCls = k => G.fxk?.[k] ? ' fxa' + (G.askSel?.m === G.ask && G.askSel.k === k ? ' fxs' : '') : '';
const fxBdg = n => n ? `<em class="fxb" aria-hidden="true">\ue001${n > 1 ? n : ''}</em>` : '';
const fxPile = (p, loc, own = null) => Object.entries(G.fxk || {}).reduce((s, [k, n]) => s + (k.startsWith(p + ':' + loc + ':') && (own == null || ownerAt(p, loc, +k.split(':')[2]) === own) ? n : 0), 0);
// traduction des petits textes de choix les plus courants du moteur
const TRO = [[/^special summon( it| this card)?$/i, 'Invoquer Spécialement'], [/^add (it |this card )?to (the |your )?hand$/i, 'Ajouter à la main'], [/^add to hand$/i, 'Ajouter à la main'], [/^send (it |this card )?to (the )?(gy|graveyard)$/i, 'Envoyer au Cimetière'], [/^banish( it| this card)?$/i, 'Bannir'], [/^draw( 1 card)?$/i, 'Piocher'], [/^destroy( it)?$/i, 'Détruire'], [/^negate( the effect)?$/i, 'Annuler'], [/^set( it)?$/i, 'Poser'], [/^fusion summon$/i, 'Invoquer par Fusion'], [/^synchro summon$/i, 'Invoquer par Synchro'], [/^xyz summon$/i, 'Invoquer par Xyz'], [/^link summon$/i, 'Invoquer par Lien'], [/^ritual summon$/i, 'Invoquer Rituellement'], [/^return (it )?to (the )?(hand)$/i, 'Renvoyer à la main'], [/^return (it )?to (the )?deck$/i, 'Remettre dans le Deck'], [/^change (its )?battle position$/i, 'Changer de position'], [/^gain lp$/i, 'Gagner des PV'], [/^inflict damage$/i, 'Infliger des dommages'], [/^attach( as material)?$/i, 'Attacher comme Matériel'], [/^equip$/i, 'Équiper'], [/^place (it )?in (the )?(spell|pendulum).*$/i, 'Placer sur le Terrain'], [/^search$/i, 'Chercher dans le Deck']];
// choix « Activez 1 de ces effets » : la ligne ● de la carte en français qui correspond au texte du moteur
function optFr(o, code) {
  try { const d = BigInt(o); const c = Number(d >> 20n) || code; const k = Number(d & 0xfffffn); const desc = S.cards.get(+c)?.desc || '';
    const bl = desc.split('●').slice(1).map(x => x.trim().replace(/\s+/g, ' ')).filter(Boolean); if (!bl.length) return '';
    const head = /of these effects|one of the following/i.test(descText(BigInt(c) << 20n) || '') ? 1 : 0; return bl[k - head] || ''; } catch (e) { return ''; }
}
function trOpt(en) { const t = String(en || '').trim().replace(/[.!]$/, ''); for (const [re, fr] of TRO) if (re.test(t)) return fr; return ''; }
const cut = (t, n) => t && t.length > n ? t.slice(0, n - 1) + '…' : t;
// ce qui vient de se passer, montré quand on te demande si tu veux répondre
function ctxOf(m, viewer) {
  const t = T(); const opp = viewer === G.me ? G.oppName : G.myName; const mine = p => p === viewer;
  if (m.type === t.CHAINING) return { code: m.code, who: mine(m.controller) ? 'me' : 'opp', text: (mine(m.controller) ? 'Tu actives ' : opp + ' active ') + nameOf(m.code), fx: fxText(m.description, m.code) };
  if (m.type === t.SUMMONING || m.type === t.SPSUMMONING) return { code: m.code, who: mine(m.controller) ? 'me' : 'opp', text: (mine(m.controller) ? 'Tu invoques ' : opp + ' invoque ') + nameOf(m.code) };
  if (m.type === t.ATTACK) { const a = m.card, d = m.target; const ac = G.duel.side(a.controller).m[a.sequence]?.code; return { code: ac, who: mine(a.controller) ? 'me' : 'opp', text: nameOf(ac) + ' attaque ' + (d ? (fdAt({ ...d, location: L().MZONE, position: undefined }) ? 'un monstre face verso' : nameOf(G.duel.side(d.controller).m[d.sequence]?.code)) : 'directement') }; }
  if (m.type === t.NEW_PHASE) return { code: 0, who: 'phase', text: 'Début de la phase : ' + ({ 1: 'Pioche', 2: 'Standby', 4: 'Main 1', 8: 'Combat', 256: 'Main 2', 512: 'Fin' }[m.phase] || 'Combat') + (G.duel.turnPlayer === viewer ? ' (ton tour)' : ' (tour adverse)') };
  return null;
}
// carte visée, telle que le joueur p la voit : une carte posée en face n'est jamais nommée
const seenTg = (c, p) => { const s = G.duel.side(c.controller)?.[c.location === L().MZONE ? 'm' : 's']?.[c.sequence]; return s?.code ? { code: c.controller !== p && (s.position & P().FACEDOWN) ? 0 : s.code, ctrl: c.controller } : null; };
const tgName = x => x.code ? '« ' + nameOf(x.code) + ' »' : 'carte posée';
function logEv(events) {
  const t = T(); let visible = false;
  // scènes pour chaque joueur qui regarde (moi, et l'ami en ligne) : animations + bandeaux + chaîne + PV, dans l'ordre du moteur
  // qui regarde : moi, et en ligne l'ami (1 contre 1) ou chaque joueur humain de la salle (2 contre 2)
  const TH = G.tag && G.mode === 'host'; const viewers = G.mode === 'host' ? (TH ? ['me', ...G.seats.filter(x => x.kind === 'guest').map(x => x.key)] : ['me', 'r']) : ['me'];
  const VT = k => k === 'me' ? G.me : k === 'r' ? G.ai : G.seatBy[k].t, VD = k => k === 'me' ? MYD() : k === 'r' ? 0 : G.seatBy[k].du;
  if (G.tag) for (const m of events) if (m.controller != null && [t.CHAINING, t.SUMMONING, t.SPSUMMONING, t.FLIPSUMMONING].includes(m.type)) m._du = m.type === t.CHAINING ? actDu(m) : whoDid(m); // qui joue, fixé une fois pour toutes
  const sc = {}; viewers.forEach(k => { sc[k] = collect(events, VT(k)); });
  if (G.tag && G.mode !== 'guest') { const ow = tagOwners(events); viewers.forEach(k => sc[k].forEach(it => { if (ow[it.i] != null && (it.k === 'move' || it.k === 'draw' || it.k === 'shuffle' || it.k === 'act')) it.own = ow[it.i]; })); }
  const add = (i, k, it) => { it.i = i; sc[k].push(it); }; const addAll = (i, it) => viewers.forEach(k => add(i, k, typeof it === 'function' ? it(VT(k), VD(k)) : { ...it }));
  const lo = G.duel.lastOpt; if (lo) { G.duel.lastOpt = null; const fx = optFx(lo); if (fx) { const oc = Number(BigInt(lo.opts[lo.i]) >> 20n); addAll(-1, { k: 'chain', s: 'fx', fx, code: oc }); if (G.ctx && (!oc || G.ctx.code === oc)) G.ctx.fx = fx; } } // l'effet choisi parmi « activez 1 de ces effets »
  const run = [...(G.lpRun || G.duel.lp)];
  events.forEach((m, i) => {
    if (m.type === t.NEW_TURN && G.tag) addAll(i, (v, dv) => { const a = tagActive(m.player); return { k: 'ban', big: m.player === v ? (a !== dv ? 'TOUR DE ' + tagLab(m.player, a) : 'À TOI DE JOUER') : 'TOUR ADVERSE', small: 'Tour ' + G.duel.turn + ' · ' + tagLab(m.player, a) + ' · ' + tagName(m.player, a), mine: m.player === v, turn: 1, du: a }; });
    else if (m.type === t.NEW_TURN) addAll(i, v => ({ k: 'ban', big: m.player === v ? 'À TOI DE JOUER' : 'TOUR ADVERSE', small: m.player === v ? 'Tour ' + G.duel.turn : 'Tour de ' + (v === G.me ? G.oppName : G.myName || 'ton adversaire'), mine: m.player === v, turn: 1 }));
    if (m.type === t.HINT && m.hint_type === 3) { (G.hints ||= {})[m.player] = m.hint; if (m.player === G.me) G.selHint = m.hint; }
    if (m.type === t.NEW_PHASE) { const ph = PHN[m.phase]; if (ph) addAll(i, v => ({ k: 'ban', big: ph[0], small: ph[1], mine: G.duel.turnPlayer === v })); }
    if (m.type === t.CHAINING) {
      let tg = []; for (let j = i + 1; j < events.length && events[j].type !== t.CHAINING; j++) if (events[j].type === t.BECOME_TARGET) tg = events[j].cards || [];
      const fx = fxText(m.description, m.code);
      if (G.duel.phase >= 8 && G.duel.phase <= 128) addAll(i, { k: 'sfx', id: 'atk_effect' }); // effet activé pendant le combat
      addAll(i, v => ({ k: 'present', code: m.code, ctrl: m.controller, fx, n: m.chain_size, tg: tg.map(c => seenTg(c, v)).filter(Boolean), du: G.tag ? actDu(m) : 0 })); addAll(i, { k: 'chain', s: 'add', code: m.code, ctrl: m.controller, fx, at: key(m.controller, m.location, m.sequence), own: m._own });
    }
    if (m.type === t.CHAIN_SOLVING) addAll(i, { k: 'chain', s: 'solve', n: m.chain_size });
    if (m.type === t.CHAIN_NEGATED || m.type === t.CHAIN_DISABLED) addAll(i, { k: 'chain', s: 'neg', n: m.chain_size, mode: m.type === t.CHAIN_NEGATED ? 'activation' : 'effet' });
    if (m.type === t.SUMMONING || m.type === t.SPSUMMONING || m.type === t.FLIPSUMMONING) G.sumP = { at: key(m.controller, m.location, m.sequence), code: m.code }; else if ([t.SUMMONED, t.SPSUMMONED, t.FLIPSUMMONED].includes(m.type)) G.sumP = null;
    if (m.type === t.MOVE && G.sumP && m.card === G.sumP.code && m.from.location && key(m.from.controller, m.from.location, m.from.sequence) === G.sumP.at) { const s = G.sumP; G.sumP = null; addAll(i - .5, { k: 'neg', ...s, mode: 'invocation' }); } // le monstre quitte sa case avant que l'Invocation soit réussie : elle a été annulée
    if (m.type === t.CHAIN_SOLVED) addAll(i, { k: 'chain', s: 'done', n: m.chain_size });
    if (m.type === t.CHAIN_END) addAll(i, { k: 'chain', s: 'end' });
    if (m.type === t.DAMAGE || m.type === t.PAY_LPCOST) { run[m.player] = Math.max(0, run[m.player] - m.amount); addAll(i, { k: 'lp', p: m.player, to: run[m.player] }); }
    if (m.type === t.RECOVER) { run[m.player] += m.amount; addAll(i, { k: 'lp', p: m.player, to: run[m.player] }); }
    if (m.type === t.LPUPDATE) { run[m.player] = m.lp; addAll(i, { k: 'lp', p: m.player, to: m.lp }); }
  });
  G.lpRun = [...G.duel.lp];
  viewers.forEach(k => sc[k].sort((a, b) => a.i - b.i));
  if (sc.me.length) (G.anim ||= []).push(...sc.me);
  if (G.mode === 'host' && !TH && sc.r.length) (G.ranim ||= []).push(...sc.r);
  if (TH) viewers.slice(1).forEach(k => { if (sc[k].length) ((G.ranims ||= {})[k] ||= []).push(...sc[k]); });
  for (const m of events) {
    const cx = ctxOf(m, G.me); if (cx) G.ctx = cx;
    if (G.mode === 'host' && !TH) { const rc = ctxOf(m, G.ai); if (rc) G.rctx = rc; }
    if (TH) viewers.slice(1).forEach(k => { const rc = ctxOf(m, VT(k)); if (rc) (G.rctxs ||= {})[k] = rc; });
    const l = lineOf(m, G.me, G.oppName); if (l) { G.log.push(l[0]); if (l[1]) visible = true; }
    if (m.type === t.ATTACK) G.slow = true;
    if (G.tag && [t.CHAINING, t.SUMMONING, t.SPSUMMONING, t.FLIPSUMMONING].includes(m.type) && m.controller != null) G.fxBy = { t: m.controller, du: m.type === t.CHAINING ? actDu(m) : whoDid(m), at: Date.now() };
    if (m.type === t.CHAINING) { G.lastChain = m.code; G.flash = m.code; if (m.controller === G.ai) G.slow = true; }
    if (m.type === t.CHAINING && [L().MZONE, L().SZONE].includes(m.location)) G.glow = key(m.controller, m.location, m.sequence);
    if (m.type === t.CHAINING) { G.duel.chainBy = m.controller; G.duel.lastCode = m.code; } else if (m.type === t.CHAIN_END) G.duel.chainBy = null; // lu par ai.js
    if (m.type === t.CHAIN_END) G.glow = null;
    if (m.type === t.CHAIN_END || m.type === t.NEW_PHASE) G.tgt = null;
    if (m.type === t.BECOME_TARGET) { const tgs = p => (m.cards || []).map(c => seenTg(c, p)).filter(Boolean), nm = p => tgs(p).map(x => ({ name: x.code ? nameOf(x.code) : 'une carte posée', mine: x.ctrl === p }));
      if (G.ctx) G.ctx.tg = nm(G.me); if (G.mode === 'host' && G.rctx) G.rctx.tg = nm(G.ai);
      G.tgt = (m.cards || []).map(c => key(c.controller, c.location, c.sequence)); const n = nm(G.me); if (n.length) G.log.push('\ue009 Cible : ' + n.map(x => x.name).join(', ')); visible = true; G.slow = true; }
    if (m.type === t.DAMAGE) buzz(m.player === G.me ? 30 : 10);
    const shown = [t.SUMMONING, t.SPSUMMONING, t.FLIPSUMMONING, t.CHAINING].includes(m.type) && m.code;
    if (shown && m.type !== t.CHAINING && m.controller === G.ai) popIt(m.code);
    if (G.mode === 'host' && !TH) { if (shown && m.type !== t.CHAINING && m.controller === G.me) G.rpop = m.code; const r = lineOf(m, G.ai, G.myName); if (r) G.rlog.push(r[0]); if (m.type === t.CHAINING) G.rflash = m.code; }
    // 2 contre 2 : qui a activé chaque maillon ; pendant sa résolution, ses choix (cartes à chercher, cibles…) reviennent à ce duelliste
    if (G.tag && G.mode !== 'guest') {
      if (m.type === t.NEW_TURN) G.actor = {};
      if (m.type === t.CHAINING) { const lp = G.lastPick; G.lastPick = null; const du = pileDu(m) ?? (lp && lp.t === m.controller ? lp.du : whoDid(m)); /* celui qui vient de choisir d'activer, sinon d'après la carte */ (G.links ||= [])[(m.chain_size || G.links.length + 1) - 1] = { t: m.controller, du }; (G.actor ||= {})[m.controller] = du; }
      if (m.type === t.CHAIN_SOLVING) { const k = G.links?.[(m.chain_size || 1) - 1]; if (k) (G.actor ||= {})[k.t] = k.du; }
      if (m.type === t.CHAIN_END) G.links = [];
    }
    if (TH) { if (m.type === t.CHAINING) G.rflash = m.code; if (m.type === t.NEW_TURN) G.actor = {}; viewers.slice(1).forEach(k => { if (shown && m.type !== t.CHAINING && m.controller !== VT(k)) (G.rpops ||= {})[k] = m.code; const r = lineOf(m, VT(k), '', VD(k)); if (r) { const L2 = ((G.rlogs ||= {})[k] ||= []); L2.push(r[0]); if (L2.length > 40) L2.shift(); } }); }
  }
  G.log = G.log.slice(-40); if (G.rlog) G.rlog = G.rlog.slice(-40); return visible;
}

// Cimetière et bannis : quelle carte, et à qui, à l'instant exact de chaque événement (après l'étape, elle a souvent déjà changé de place)
export function pileCards(was, events) {
  const t = T(), l = L(), P_ = was.map(s => ({ [l.GRAVE]: [...s.grave], [l.REMOVED]: [...s.banished] })), at = c => P_[c.controller]?.[c.location]?.[c.sequence];
  for (const m of events) {
    if (m.type === t.CHAINING) { const c = at(m); if (c?.code === m.code) m._own = c.owner; }
    else if (m.type === t.BECOME_TARGET) (m.cards || []).forEach(x => { const c = at(x); if (c) { x._own = c.owner; x._code = c.code; x._down = !!(c.position & P().FACEDOWN); } });
    else if (m.type === t.MOVE && m.from && m.to) {
      const a = m.from.overlay_sequence == null && P_[m.from.controller]?.[m.from.location], b = m.to.overlay_sequence == null && P_[m.to.controller]?.[m.to.location]; let c = null;
      if (a) { [c] = a.splice(m.from.sequence, 1); if (c && c.code === m.card) m._own = c.owner; }
      if (b) { const w = was[m.from.controller], x = !a && ({ [l.HAND]: w?.hand, [l.MZONE]: w?.m, [l.SZONE]: w?.s })[m.from.location]?.[m.from.sequence]; b.splice(m.to.sequence, 0, { code: m.card, owner: m._own ?? (x?.code === m.card ? x.owner : undefined), position: m.to.position }); }
    }
  }
}
const pileDu = m => m._own != null && m._own % 2 === m.controller ? m._own >> 1 : null; // effet activé depuis le Cimetière ou les bannis : le duelliste à qui est la carte

async function pump() {
  if (!G || G.busy) return; G.busy = true;
  try {
    for (let guard = 0; guard < 5000 && G && !G.done; guard++) {
      const was = [0, 1].map(p => G.duel.side(p)); if (G.tag) G.handWas = was.map(x => [...x.hand]);
      let { events, ask } = G.duel.step(); pileCards(was, events); track(events);
      if (G.puzzle && G.duel.turn > 2 && !G.duel.ended) { const ok = goalMet(G.puzzle, G.duel); draw(); await G.animP; if (G) puzzleEnd(ok); return; } // ton tour est fini : objectif atteint ?
      // les matériaux quittent le terrain, puis le moteur demande la case : on attend l'invocation pour tout montrer ensemble
      const seq_ = [...(G.held || []), ...events]; G.held = null; const wait_ = [T().SELECT_PLACE, T().SELECT_POSITION].includes(ask?.type) && seq_.findLastIndex(e => e.type === T().MOVE && e.reason & 8) > seq_.findLastIndex(e => e.type === T().SPSUMMONING || e.type === T().SUMMONING);
      const visible = wait_ ? (G.held = seq_, false) : logEv(seq_); const retry = events.some(e => e.type === T().RETRY);
      if (G.duel.ended) { draw(); await G.animP; if (!G) return; finish(); break; }
      if (!ask) { draw(); break; }
      if (G.tag && G.mode === 'host') { // 2 contre 2 en ligne : la question part au bon duelliste (ou aux deux coéquipiers)
        if (G.anim?.length) { draw(); await G.animP; if (!G) return; }
        if (await tagAsk(ask, events, retry) === 'go') continue;
        draw(); pushView(); if (G.ask) { if (retry) { toast('Ce choix n’est pas possible, choisis autre chose'); sfx('ui_error'); } openAsk(G.ask); } break;
      }
      if (ask.player === G.ai && G.mode === 'host') { // c'est à l'ami de répondre : on lui envoie la question
        const acted = events.some(e => (e.type === T().CHAINING || e.type === T().SUMMONING || e.type === T().SPSUMMONING || e.type === T().ATTACK) && (e.controller ?? e.card?.controller) === G.me);
        G.rask = { seq: ++G.seq, ask, acted, retry }; draw(); break;
      }
      // 2 contre 2 contre l'IA : en chaîne, chacun ne décide que de SES cartes. L'IA coéquipière d'abord pour les siennes,
      // puis on ne te montre que les tiennes (jamais une carte de la main de ton coéquipier)
      if (G.tag && G.mode === 'ai' && !G.replay && ask.player === G.me && ask.type === T().SELECT_CHAIN && ask.selects.length && !ask._mine) {
        const mine = [], mate = []; ask.selects.forEach((c, i) => (whoDid(c) === MYD() ? mine : mate).push(i));
        if (mate.length) {
          const sub = { ...ask, selects: mate.map(i => ask.selects[i]), forced: ask.forced && !mine.length };
          G.aiDeciding = true; G.thinker = tagName(G.me, 1 - MYD()); if (G.anim?.length) { draw(); await G.animP; if (!G) return; }
          let a; try { a = retry ? safe(sub) : decide(G.level, sub, G.duel, ask.player); } catch (e) { a = safe(sub); }
          G.aiDeciding = false;
          if (a && a.index != null) { (G.actor ||= {})[G.me] = 1 - MYD(); G.lastPick = { t: G.me, du: 1 - MYD() }; G.duel.respond({ ...a, index: mate[a.index] }); continue; }
          if (!mine.length) { G.duel.respond({ type: RT().SELECT_CHAIN, index: null }); continue; }
        }
        if (mate.length) { ask = { ...ask, selects: mine.map(i => ask.selects[i]), _mine: mine }; }
      }
      const mateTurn = G.tag && ask.player === G.me && mateDecides(ask);
      const watchMe = (G.watch || G.replay) && ask.player === G.me; // IA contre IA (ou relecture) : ton côté ne t'est pas demandé
      while (G?.paused) { await wait(200); } if (!G) return;
      if (ask.player === G.ai || mateTurn || watchMe) {
        G.aiDeciding = true; G.thinker = watchMe && !mateTurn ? (G.tag ? tagName(G.me, MYD()) : G.myName) : mateTurn ? tagName(G.me, 1 - MYD()) : G.tag ? tagName(G.ai, G.duel.turnPlayer === G.ai ? tagActive(G.ai) : 1 - tagActive(G.duel.turnPlayer)) : null;
        if (G.anim?.length) { draw(); await G.animP; if (!G) return; }
        let a; if (G.replay) { a = G.replay.h[G.replay.i++]; if (!a) { G.aiDeciding = false; G.paused = true; draw(); toast('\ue023 Fin de la partie enregistrée'); return; } }
        else if (G.puzzle && ask.player === G.ai) a = puzzleAnswer(G.puzzle, ask, T(), RT(), safe);
        else try { a = retry || G.mode === 'train' ? safe(ask) : decide(G.level, ask, G.duel, ask.player); } catch (e) { a = safe(ask); }
        // l'IA « réfléchit » un court instant seulement quand elle va vraiment agir (pas quand elle passe)
        if (ask.player === G.ai && aimAsk(ask) && !retry && G.mode !== 'train') { G.aim = { from: G.duel.aim, to: ask.selects.map(c => key(c.controller, c.location, c.sequence)) }; draw(); await wait(850); if (!G) return; G.aim = null; } // l'adversaire vise : on voit l'attaquant et les cibles possibles
        if (G.mode !== 'train' && !retry && aiActs(ask, a)) { G.thinking = true; G.thinkT = ask.type; draw(); await wait((G.slow ? 900 : 550) + Math.random() * 300); if (!G) return; G.slow = false; }
        if (mateTurn && aiActs(ask, a)) { (G.actor ||= {})[G.me] = 1 - MYD(); G.lastPick = { t: G.me, du: 1 - MYD() }; } else if (ask.player === G.ai && aiActs(ask, a)) G.lastPick = null;
        if (ask._mine && a && a.index != null) a = { ...a, index: ask._mine[a.index] };
        G.thinking = false; G.thinkT = null; G.aiDeciding = false; G.duel.respond(a); continue;
      }
      if (G.anim?.length) { draw(); await G.animP; if (!G) return; }
      const auto = autoAnswer(ask, events); if (auto && !retry) { G.duel.respond(auto); continue; }
      if (retry) { toast('Ce choix n’est pas possible, choisis autre chose'); sfx('ui_error'); }
      G.ask = ask; G.sel = []; draw(); openAsk(ask); break;
    }
  } finally { if (G) G.busy = false; }
}
// résumé de fin de duel : dégâts, Invocations, effets, meilleure carte (compté côté moteur, donc jamais chez un invité en ligne)
function track(events) {
  if (!G || G.mode === 'guest' || !events?.length) return; const t = T(); const st = G.st ||= { dmg: [0, 0], sum: [0, 0], act: [0, 0], best: {}, lp: [...G.duel.lp], lp0: [...G.duel.lp], big: 0, sp: {}, spMax: 0 }; // PV de départ : la première étape n'inflige aucun dégât
  for (let e of events) {
    if (e.type === t.SUMMONING || e.type === t.SPSUMMONING || e.type === t.FLIPSUMMONING) { st.sum[e.controller & 1]++; if (e.type === t.SPSUMMONING && (e.controller & 1) === G.me) { const n = st.sp[G.duel.turn] = (st.sp[G.duel.turn] || 0) + 1; st.spMax = Math.max(st.spMax, n); } }
    else if (e.type === t.CHAINING) st.act[e.controller & 1]++;
    else if (e.type === t.ATTACK) { const c = G.duel.side(e.card.controller)?.m?.[e.card.sequence]; st.atk = c ? { code: c.code, p: e.card.controller } : null; }
    else if (e.type === t.RECOVER) st.lp[e.player] += e.amount; else if (e.type === t.LPUPDATE) st.lp[e.player] = e.lp; else if (e.type === t.PAY_LPCOST) st.lp[e.player] = Math.max(0, st.lp[e.player] - e.amount);
    else if (e.type === t.DAMAGE) { if (e.player !== G.me) st.big = Math.max(st.big, e.amount); const by = 1 - e.player, real = Math.min(e.amount, st.lp[e.player]); st.lp[e.player] -= real; if (real && st.lp[e.player] <= 0) st.fin = [e.player, real]; e = { ...e, amount: real }; st.dmg[by] += e.amount; if (st.atk && st.atk.p === by) { const k = by + ':' + st.atk.code; st.best[k] = (st.best[k] || 0) + e.amount; } }
    else if (e.type === t.NEW_PHASE) st.atk = null;
  }
}
// récapitulatif de fin : les lignes arrivent une à une, les chiffres montent (rien si les animations sont réduites)
function sumAnim(root) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.querySelectorAll('.sim-sum [data-cu]').forEach(b => { const to = +b.dataset.cu, row = +(b.closest('tr')?.style.getPropertyValue('--i') || 0); if (!to) return; b.textContent = '0';
    setTimeout(() => { const t0 = performance.now(), ms = 700; const f = now => { const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3); b.textContent = Math.round(to * e).toLocaleString('fr-FR'); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }, 350 + row * 160); });
}
function summaryHtml() {
  const st = G.st; if (!st) return ''; const me = G.me, op = 1 - me; const n = v => v >= 999999 ? '∞' : v.toLocaleString('fr-FR');
  const cu = v => v >= 999999 ? '∞' : `<b class="num" data-cu="${v}">${n(v)}</b>`; // les chiffres montent à l'affichage
  const top = p => { const e = Object.entries(st.best).filter(([k]) => +k.split(':')[0] === p).sort((a, b) => b[1] - a[1])[0]; if (!e) return '—'; const c = +e[0].split(':')[1];
    return `<span class="sum-mvp"><img src="${img(c)}" alt="" loading="lazy"><span>${esc(nameOf(c))} <small>(${n(e[1])})</small></span></span>`; };
  const who = G.watch ? ['Ton deck', 'IA adverse'] : G.tag ? ['Ton équipe', 'Adversaires'] : ['Toi', G.mode === 'ai' ? 'IA' : esc(G.oppName || 'Adversaire')];
  let ri = 0; const row = (l, a, b) => `<tr style="--i:${ri++}"><td>${l}</td><td>${a}</td><td>${b}</td></tr>`;
  return `<table class="sim-sum"><tr><th></th><th>${who[0]}</th><th>${who[1]}</th></tr>${row('Dégâts infligés', cu(st.dmg[me]), cu(st.dmg[op]))}${row('Invocations', cu(st.sum[me]), cu(st.sum[op]))}${row('Effets activés', cu(st.act[me]), cu(st.act[op]))}${row('Meilleure carte', top(me), top(op))}</table>`;
}
// l'IA fait-elle une vraie action (invoquer, activer, attaquer…) ou passe-t-elle ?
function aiActs(ask, a) {
  const t = T(), O = getO(); if (!a) return false;
  if (ask.type === t.SELECT_IDLECMD) return ![O.SelectIdleCMDAction.TO_BP, O.SelectIdleCMDAction.TO_EP].includes(a.action);
  if (ask.type === t.SELECT_BATTLECMD) return [O.SelectBattleCMDAction.SELECT_BATTLE, O.SelectBattleCMDAction.SELECT_CHAIN].includes(a.action);
  if (ask.type === t.SELECT_CHAIN) return a.index != null;
  return false;
}
const isBig = m => [T().SELECT_IDLECMD, T().SELECT_BATTLECMD, T().SELECT_CHAIN].includes(m.type);
// Réponses automatiques côté joueur pour ce qui n'a pas besoin de lui
function autoAnswer(m, events, acted) {
  const t = T(), r = RT();
  if (m.type === t.SELECT_CHAIN && !m.forced && !m.selects.length) return { type: r.SELECT_CHAIN, index: null };
  if (m.type === t.SELECT_CHAIN && !m.forced && S.data.settings?.simAsk === 'opp') {
    // AUTO (comme Master Duel) : on ne passe tout seul que les fenêtres « vides » (changement de phase sans rien d'autre).
    // Dès qu'une carte a bougé, été invoquée, activée ou a attaqué (par n'importe qui), tes effets possibles — dont les déclencheurs
    // « si cette carte est envoyée au Cimetière » — te sont proposés.
    const oppActed = acted ?? events.some(e => (e.type === t.CHAINING || e.type === t.SUMMONING || e.type === t.SPSUMMONING || e.type === t.ATTACK) && (e.controller ?? e.card?.controller) === G.ai);
    const ev = [t.CHAINING, t.CHAINED, t.SUMMONING, t.SPSUMMONING, t.FLIPSUMMONING, t.ATTACK, t.MOVE, t.SET, t.CHAIN_SOLVED, t.DAMAGE, t.BATTLE].filter(x => x != null);
    // le moteur dit aussi CE qui vient d'arriver (hint_timing) : la fenêtre des déclencheurs arrive souvent une étape après
    // l'Invocation ou l'envoi au Cimetière, sans événement à elle. Seules les fenêtres de simple changement de phase passent seules.
    const PHASE_ONLY = 0x1 | 0x2 | 0x4 | 0x8 | 0x10 | 0x20 | 0x1000000; // pioche, préparation, fin de Main, début/fin de combat, fin, Battle Phase
    const happened = ((m.hint_timing || 0) | (m.hint_timing_other || 0)) & ~PHASE_ONLY;
    if (!oppActed && !happened && !events.some(e => ev.includes(e.type))) return { type: r.SELECT_CHAIN, index: null }; }
  if ((m.type === t.SORT_CARD || m.type === t.SORT_CHAIN) && m.cards.length < 2) return { type: r.SORT_CARD, order: null };

  if (m.type === t.SELECT_COUNTER && m.cards.filter(c => c.count).length < 2) return decide('novice', m, G.duel, G.me); // un seul choix possible
  if (m.type === t.SELECT_POSITION && !(m.positions & (m.positions - 1))) return { type: r.SELECT_POSITION, position: m.positions };
  return null;
}
// ——— 2 contre 2 en ligne, côté hôte ———
// à qui revient la question : le duelliste qui joue, celui qui vient d'agir, le propriétaire de la carte, ou les deux coéquipiers pour une réponse
function tagTargets(m) {
  const d = G.duel, team = m.player, t = T(), act = tagActive(d.turnPlayer);
  const fall = G.actor?.[team] ?? (team === d.turnPlayer ? act : 1 - act);
  const duOf = c => { const o = c && c.location ? ownerAt(c.controller ?? team, c.location, c.sequence) : null; return o != null && o % 2 === team ? o >> 1 : fall; };
  if (m.type === t.SELECT_IDLECMD || m.type === t.SELECT_BATTLECMD) return [tagActive(team)];
  if (m.type === t.SELECT_CHAIN) { if (!m.selects.length) return []; const ow = m.selects.map(duOf); return m.forced ? [ow[0]] : [...new Set(ow)]; }
  if (m.type === t.SELECT_EFFECTYN && m.location) return [duOf(m)];
  return [fall];
}
async function tagAsk(m, events, retry) {
  const t = T(), r = RT(); const targets = tagTargets(m);
  if (!targets.length) { G.duel.respond(autoAnswer(m, events) || { type: r.SELECT_CHAIN, index: null }); return 'go'; }
  const P = { seq: ++G.seq, ask: m, wait: [], retry };
  for (const du of targets) {
    const st = G.seatAt[m.player][du];
    if (st.kind !== 'ai') { P.wait.push(du); continue; }
    let a; try { a = retry ? safe(m) : decide(G.level, m, G.duel, m.player); } catch (e) { a = safe(m); }
    if (m.type === t.SELECT_CHAIN && a?.index != null && tagTargets({ ...m, selects: [m.selects[a.index]], forced: true })[0] !== du) a = { type: r.SELECT_CHAIN, index: null }; // l'IA ne joue que ses propres cartes
    if (m.type === t.SELECT_CHAIN && a.index == null && targets.length > 1 && !m.forced) continue; // elle laisse passer : le coéquipier décide
    if (!retry && aiActs(m, a)) { G.thinking = true; G.thinker = st.name; draw(); pushView(); await wait(600 + Math.random() * 300); if (!G) return 'go'; G.thinking = false; }
    if (a.index != null || [t.SELECT_IDLECMD, t.SELECT_BATTLECMD].includes(m.type)) { (G.actor ||= {})[m.player] = du; G.lastPick = { t: m.player, du }; }
    G.duel.respond(a); return 'go';
  }
  if (!P.wait.length) { G.duel.respond({ type: r.SELECT_CHAIN, index: null }); return 'go'; }
  G.P = P; if (P.wait.length > 1) G.dual = (G.dual || 0) + 1; const mine = m.player === G.me && P.wait.includes(MYD());
  if (mine && P.wait.length === 1) { const auto = autoAnswer(m, events); if (auto && !retry) { G.P = null; G.duel.respond(auto); return 'go'; } }
  G.ask = mine ? m : null; G.sel = []; tagWaitText(); return 'wait';
}
function tagWaitText() {
  const P = G.P; if (!P) { G.rask = null; G.thinker = null; return; }
  const others = P.wait.filter(du => !(P.ask.player === G.me && du === MYD()));
  G.rask = others.length ? { seq: P.seq, many: others.length > 1 } : null; G.thinker = others.map(du => tagName(P.ask.player, du)).join(' et ');
}
// l'hôte vérifie chaque réponse : bon type, choix qui existent, et en chaîne une carte qui appartient vraiment au duelliste qui répond
function tagValid(m, du, team, resp) {
  const t = T(), r = RT(); if (!resp || typeof resp !== 'object') return false;
  const want = { [t.SELECT_CHAIN]: r.SELECT_CHAIN, [t.SELECT_IDLECMD]: r.SELECT_IDLECMD, [t.SELECT_BATTLECMD]: r.SELECT_BATTLECMD, [t.SELECT_EFFECTYN]: r.SELECT_EFFECTYN, [t.SELECT_YESNO]: r.SELECT_YESNO, [t.SELECT_CARD]: r.SELECT_CARD, [t.SELECT_PLACE]: r.SELECT_PLACE, [t.SELECT_DISFIELD]: r.SELECT_DISFIELD, [t.SELECT_COUNTER]: r.SELECT_COUNTER, [t.SORT_CARD]: r.SORT_CARD, [t.SORT_CHAIN]: r.SORT_CARD, [t.SELECT_OPTION]: r.SELECT_OPTION }[m.type];
  if (want != null && resp.type !== want) return false;
  const inR = (i, n) => Number.isInteger(i) && i >= 0 && i < n;
  if (m.type === t.SELECT_CHAIN) {
    if (resp.index == null) return !m.forced;
    if (!inR(resp.index, m.selects.length)) return false;
    const c = m.selects[resp.index], o = c?.location ? ownerAt(c.controller ?? team, c.location, c.sequence) : null;
    return o == null || o % 2 !== team || (o >> 1) === du;
  }
  if (m.type === t.SELECT_IDLECMD || m.type === t.SELECT_BATTLECMD) {
    if (du !== tagActive(team)) return false;
    if (resp.index == null) return true;
    const O = getO(), A = m.type === t.SELECT_IDLECMD ? O.SelectIdleCMDAction : O.SelectBattleCMDAction;
    const lists = m.type === t.SELECT_IDLECMD ? { [A.SELECT_SUMMON]: m.summons, [A.SELECT_SPECIAL_SUMMON]: m.special_summons, [A.SELECT_POS_CHANGE]: m.pos_changes, [A.SELECT_MONSTER_SET]: m.monster_sets, [A.SELECT_SPELL_SET]: m.spell_sets, [A.SELECT_ACTIVATE]: m.activates } : { [A.SELECT_BATTLE]: m.attacks, [A.SELECT_CHAIN]: m.chains };
    const l = lists[resp.action]; return !l || inR(resp.index, l.length);
  }
  if (m.type === t.SELECT_CARD && resp.indicies) { const n = m.selects.length, ix = resp.indicies; return Array.isArray(ix) && new Set(ix).size === ix.length && ix.every(i => inR(i, n)) && ix.length >= m.min && ix.length <= m.max; }
  if (m.type === t.SELECT_OPTION) return inR(resp.index, m.options.length);
  if (m.type === t.SELECT_PLACE || m.type === t.SELECT_DISFIELD) { const fp = freePlaces(m).map(x => key(x.player, x.location, x.sequence)), ps = resp.places; return Array.isArray(ps) && ps.length === m.count && new Set(ps.map(x => key(x.player, x.location, x.sequence))).size === ps.length && ps.every(x => fp.includes(key(x.player, x.location, x.sequence))); }
  return true;
}
// réponse d'un duelliste ; « Laisser passer » attend l'autre coéquipier, la première activation l'emporte
function tagAnswer(du, team, seq, resp) {
  const P = G.P; if (!P || P.seq !== seq || P.ask.player !== team || !P.wait.includes(du)) return;
  const t = T(), m = P.ask;
  // réponse refusée (carte du coéquipier, choix qui n'existe pas…) : la question est reposée au même duelliste
  if (!tagValid(m, du, team, resp)) { P.seq = ++G.seq; if (team === G.me && du === MYD()) { G.ask = m; openAsk(m); toast('Ce choix n’est pas le tien'); } draw(); pushView(true); return; }
  if (m.type === t.SELECT_CHAIN && resp.index == null && !m.forced && P.wait.length > 1) {
    P.wait = P.wait.filter(x => x !== du); if (team === G.me && du === MYD()) G.ask = null;
    G.waitTeam = tagName(team, du) + ' laisse passer'; setTimeout(() => { if (G) { G.waitTeam = null; } }, 2500);
    tagWaitText(); draw(); pushView(true); if (team === G.me && P.wait.includes(MYD()) && G.ask) openAsk(G.ask); return;
  }
  if (G.ask && team === G.me) closeSheet();
  G.P = null; G.ask = null; G.rask = null; G.thinker = null;
  if (resp.index != null || [t.SELECT_IDLECMD, t.SELECT_BATTLECMD].includes(m.type) || (m.type === t.SELECT_EFFECTYN && resp.yes)) { (G.actor ||= {})[team] = du; G.lastPick = { t: team, du }; }
  G.duel.respond(resp); pump();
}
function answer(resp) {
  if (!G || !G.ask) return; if (!resp._ok) { const mc = mateCards(G.ask, resp); if (mc.length) return askMate(resp, mc); } else { resp = { ...resp }; delete resp._ok; } endPick(); G.aim = null; const mineMap = G.ask._mine;
  if (G.tag && G.mode === 'ai') { const tt = T(); if (G.ask.type === tt.SELECT_CHAIN && resp.index != null) { const c = G.ask.selects[resp.index]; const o = c ? ownerAt(c.controller, c.location, c.sequence) : null; (G.actor ||= {})[G.me] = o != null && o % 2 === G.me ? o >> 1 : MYD(); G.lastPick = { t: G.me, du: G.actor[G.me] }; } else if ([tt.SELECT_IDLECMD, tt.SELECT_BATTLECMD].includes(G.ask.type) || (G.ask.type === tt.SELECT_EFFECTYN && resp.yes)) (G.actor ||= {})[G.me] = MYD(); }
  if (G.tag && G.ask.type === T().SELECT_CHAIN && resp.index != null) { const c = G.ask.selects[resp.index]; if (G.mode === 'ai' && c && ownerAt(c.controller, c.location, c.sequence) === G.me + 2 * (1 - MYD())) toast('\ue007 ' + tagName(G.me, 1 - MYD()) + ' est d’accord : sa carte est utilisée'); } closeSheet(); document.getElementById('mdask')?.remove(); if (G.askSel) { G.askSel = null; G.det = null; } G.ask = null; G.menu = null; buzz(6);
  if (G.mode === 'guest') { G.sent = G.askSeq; const msg = pack({ t: 'resp', seq: G.askSeq, resp, from: G.uid }); G.lastResp = { seq: G.askSeq, msg }; G.net.send('m', msg); draw(); return; }
  if (G.tag && G.mode === 'host') return tagAnswer(MYD(), G.me, G.P?.seq, resp);
  if (mineMap && resp.index != null) resp = { ...resp, index: mineMap[resp.index] }; // seules tes cartes étaient montrées : on revient à la liste du moteur
  G.duel.respond(resp); pump();
}

/* ---------- Choix directement sur le plateau (cibles, attaques, matériaux) ---------- */
// G.pick = { m, kind, keys: { place: [numéros] }, sel: [places], min, max } : seules les cartes que le moteur propose sont touchables
const dirAsk = m => m.type === T().SELECT_YESNO && Number(m.description) === 31 && G.duel?.aim; // « attaquer directement ? »
const askAim = m => !m ? null : aimAsk(m) ? { from: G.duel.aim, to: m.selects.map(cardAt) } : dirAsk(m) ? { from: G.duel.aim, to: [] } : null;
const pkCls = k => { const P = G.pick, A = G.aim || (G.mode === 'host' ? askAim(G.P?.ask || G.rask?.ask) : null); let c = ''; if (A && A.from === k) c += ' atkr'; if (P?.keys[k]) c += ' pk pk-' + P.kind + (P.sel.includes(k) ? ' pks' : ''); else if (!P && A?.to?.includes(k)) c += ' pk pk-attaque voir'; return c; };
const MATHINT = [511, 512, 513, 533]; // le moteur demande des matériaux : Fusion, Synchro, Xyz, Lien
const aimAsk = m => G.duel?.aim && m.type === T().SELECT_CARD && m.min === 1 && m.max === 1 && m.selects.every(c => c.location === L().MZONE); // choix de la cible d'une attaque
function boardPick(m) {
  const t = T(), un = m.type === t.SELECT_UNSELECT_CARD; if (!land1() || ![t.SELECT_CARD, t.SELECT_TRIBUTE, t.SELECT_UNSELECT_CARD].includes(m.type)) return false;
  const root = document.getElementById('sim'), l = L(), all = un ? [...m.select_cards, ...m.unselect_cards] : m.selects, keys = {};
  for (const [i, c] of all.entries()) { const k = key(c.controller, c.location, c.sequence); if (c.overlay_sequence != null || ![l.MZONE, l.SZONE, l.HAND].includes(c.location) || !root || ![...root.querySelectorAll(`[data-k="${k}"]`)].some(e => e.getBoundingClientRect().width)) return false; (keys[k] ||= []).push(i); }
  const aim = aimAsk(m); G.det = G.pop = null; G.menu = null;
  G.pick = { m, un, aim, kind: aim ? 'attaque' : un || m.type === t.SELECT_TRIBUTE ? 'materiel' : 'cible', keys, sel: un ? m.unselect_cards.map(c => key(c.controller, c.location, c.sequence)) : [], min: un ? 0 : m.min, max: m.max };
  if (!un && m.min > 0 && all.length === m.min && !aim) G.pick.sel = Object.keys(keys); // pas de vrai choix : déjà choisie, il reste à valider
  if (aim) G.aim = { from: G.duel.aim, to: Object.keys(keys) }; draw(); pickBar(); return true;
}
const HINTS = { 500: 'Choisis les monstres à Sacrifier', 501: 'Choisis les cartes à défausser', 502: 'Touche la carte à détruire', 503: 'Touche la carte à bannir', 504: 'Touche la carte à envoyer au Cimetière', 505: 'Touche la carte à renvoyer à la main', 507: 'Touche la carte à remettre dans le Deck', 511: 'Choisis les matériaux de Fusion', 512: 'Choisis les matériaux de Synchro', 513: 'Choisis les matériaux Xyz', 514: 'Touche une carte face recto', 515: 'Touche une carte face verso', 518: 'Touche la carte à équiper', 520: 'Touche le monstre à contrôler', 533: 'Choisis les matériaux de Lien', 551: 'Touche la cible' };
function pickText(P) {
  const h = Number(G.selHint), n = P.sel.length, o = G.duel?.sumFor;
  if (P.aim) return 'Touche le monstre à attaquer';
  if (P.un) return (o ? 'Matériaux pour ' + nameOf(o) : 'Choisis les cartes') + ' · ' + n + (n > 1 ? ' choisis' : ' choisi');
  const q = HINTS[h] || (P.m.type === T().SELECT_TRIBUTE ? 'Choisis les monstres à Sacrifier' : 'Touche ' + (P.max > 1 ? 'les cartes visées' : 'la carte visée')); return q + ' · ' + n + ' / ' + P.max;
}
function pickBar() {
  document.getElementById('pickbar')?.remove(); const P = G?.pick; if (!P) return; const el = document.createElement('div'); el.id = 'pickbar'; el.className = 'pkb pkb-' + P.kind; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Choix sur le terrain');
  const ok = P.un ? P.m.can_finish : P.sel.length >= P.min && P.sel.length > 0, back = P.un ? P.m.can_cancel || P.m.unselect_cards.length : P.m.can_cancel;
  el.innerHTML = `<b>${esc(pickText(P))}</b>${P.aim && P.direct ? '<button data-pk="direct" class="pkd">\ue000 Attaque directe</button>' : ''}${back ? '<button data-pk="back">\ue02b Retour</button>' : ''}${P.aim ? '' : `<button data-pk="ok" class="pko" ${ok ? '' : 'disabled'}>Valider</button>`}<button data-pk="list" class="pkl" aria-label="Voir les cartes en liste">\ue018</button>`; document.body.appendChild(el);
  // la barre se met là où elle ne cache aucune carte à toucher : en haut, en bas, sinon sur le côté
  const Z = [...document.querySelectorAll('#sim .pk')].map(e => e.getBoundingClientRect()), hit = () => { const b = el.getBoundingClientRect(); return Z.some(r => r.width && r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top); }; if (hit()) { el.classList.add('bas'); if (hit()) el.classList.replace('bas', 'cote'); }
  el.addEventListener('click', e => { const b = e.target.closest('[data-pk]')?.dataset.pk; const Q = G?.pick; if (!b || !Q) return; if (b === 'ok') pickOk(); else if (b === 'back') pickBack(); else if (b === 'list') { const m = Q.m; endPick(); draw(); askNow(m, true); } });
}
const endPick = () => { if (G) G.pick = null; document.getElementById('pickbar')?.remove(); };
function pickTap(k) {
  const P = G.pick, t = T(), r = RT(); if (!P.keys[k]) return false; sfx('ui_select'); buzz(6);
  if (P.un) { const i = P.keys[k][0]; return answer({ type: r.SELECT_UNSELECT_CARD, index: i }), true; }
  if (P.aim) { P.sel = [k]; draw(); lockPick(k, () => answer({ type: r.SELECT_CARD, indicies: [P.keys[k][0]] })); return true; }
  if (P.sel.includes(k)) { if (P.max === 1) return pickOk(), true; P.sel = P.sel.filter(x => x !== k); } else if (P.max === 1) P.sel = [k]; else if (P.sel.length < P.max) P.sel.push(k); else return toast('Tu as déjà choisi ' + P.max + ' cartes'), true;
  draw(); pickBar(); return true;
}
// confirmation : la carte choisie s'allume en blanc un court instant, puis la réponse part au moteur
function lockPick(k, go) { const m = G.ask; document.querySelectorAll(`#sim [data-k="${k}"]`).forEach(e => e.classList.add('pk-lock')); setTimeout(() => { if (G?.ask === m) go(); }, 420); }
function pickOk() {
  const P = G.pick, t = T(), r = RT(); if (P.un) return P.m.can_finish && answer({ type: r.SELECT_UNSELECT_CARD, index: null }); if (P.sel.length < P.min || !P.sel.length) return;
  const ix = P.sel.flatMap(k => P.keys[k].slice(0, 1)); P.sel.forEach(k => lockPick(k, () => {})); const m = G.ask; setTimeout(() => { if (G?.ask === m) answer({ type: P.m.type === t.SELECT_TRIBUTE ? r.SELECT_TRIBUTE : r.SELECT_CARD, indicies: ix }); }, 420);
}
// retour en arrière : on retire une à une les cartes déjà données au moteur, puis on annule l'Invocation
function pickBack() { const P = G.pick, r = RT(); if (P.un) { G.backing = true; return stepBack(P.m); } answer({ type: P.m.type === T().SELECT_TRIBUTE ? r.SELECT_TRIBUTE : r.SELECT_CARD, indicies: null }); }
function stepBack(m) { const r = RT(); if (m.unselect_cards.length) return answer({ type: r.SELECT_UNSELECT_CARD, index: m.select_cards.length }), true; G.backing = false; if (m.can_cancel) return answer({ type: r.SELECT_UNSELECT_CARD, index: null }), true; return false; }
// ——— 2 contre 2 : un monstre du coéquipier ne part jamais comme matériel sans son accord ———
const isMates = c => c && c.controller === G.me && [L().MZONE, L().SZONE].includes(c.location) && ownerAt(c.controller, c.location, c.sequence) === G.me + 2 * (1 - MYD());
const cardAt = c => key(c.controller, c.location, c.sequence);
function mateCards(m, resp) { // cartes du coéquipier dans ce choix ; un monstre déjà accepté pour cette Invocation n'est pas redemandé
  const t = T(); if (m.type !== t.SELECT_UNSELECT_CARD && m.type !== t.SELECT_PLACE) G.mateOk = null; if (!G.tag || !(G.duel.sumFor || MATHINT.includes(Number(G.selHint)))) return [];
  if (m.type === t.SELECT_UNSELECT_CARD) { const add = resp.index != null && m.select_cards[resp.index]; return add && isMates(add) && !G.mateOk?.has(cardAt(add)) ? [add] : []; }
  return [t.SELECT_CARD, t.SELECT_TRIBUTE, t.SELECT_SUM].includes(m.type) && resp.indicies ? resp.indicies.map(i => m.selects[i]).filter(isMates) : [];
}
// carte de demande : side 'moi' (j'attends la réponse) ou 'lui' (on me demande)
export function mateCard({ side, who, sum, cards, yes, no }) {
  document.getElementById('matereq')?.remove(); const el = document.createElement('div'); el.id = 'matereq'; el.className = 'mreq ' + side; el.setAttribute('role', 'alertdialog'); const n = cards.length > 1 ? 'tes monstres' : 'ton monstre';
  el.innerHTML = `<div class="mreq-in"><div class="mreq-h">${side === 'moi' ? '\ue011 Demande envoyée à ' + esc(who) : '\ue011 ' + esc(who) + ' a besoin de toi'}</div><div class="mreq-c">${cards.map(c => `<span><img src="${img(c.code, true)}" alt=""><small>${esc(nameOf(c.code))}</small></span>`).join('<i>+</i>')}<i class="to">\ue038</i>${sum ? `<span class="sum"><img src="${img(sum, true)}" alt=""><small>${esc(nameOf(sum))}</small></span>` : ''}</div><p>${side === 'moi' ? (cards.length > 1 ? 'Ces monstres sont' : 'Ce monstre est') + ' à ton coéquipier. Tu peux encore changer d’avis.' : 'Il veut utiliser ' + n + ' comme matériel' + (sum ? ' pour invoquer « ' + esc(nameOf(sum)) + ' »' : '') + '.'}</p><div class="mreq-b">${side === 'moi' ? '<span class="mreq-w"><i></i>En attente de sa réponse…</span><button data-n>\ue02b Modifier mon choix</button>' : '<button data-n>Refuser</button><button data-y class="y">Accepter</button>'}</div></div>`;
  document.body.appendChild(el); buzz(15); sfx('card_reveal'); el.addEventListener('click', e => { if (e.target.closest('[data-y]')) { el.remove(); yes?.(); } else if (e.target.closest('[data-n]')) { el.remove(); no?.(); } }); return el;
}
// l'IA coéquipière accepte ; en ligne, la demande part au téléphone du coéquipier et est renvoyée tant qu'il n'a pas répondu
let mateQ = null; const mateNo = () => G.me + 2 * (1 - MYD()), mateIsAi = () => G.mode === 'ai' || (G.mode === 'host' ? G.seatAt[G.me][1 - MYD()].kind === 'ai' : !!G.aiSeats?.includes(mateNo()));
function endMate() { if (!mateQ) return; clearInterval(mateQ.tm); mateQ.el.remove(); if (mateQ.net) mateQ.net.send('m', pack({ t: 'mc', to: mateQ.to, id: mateQ.id })); mateQ = null; }
function askMate(resp, cards) {
  endMate(); const m = G.ask, who = tagName(G.me, 1 - MYD()), sum = G.duel.sumFor, id = uid(), el = mateCard({ side: 'moi', who, sum, cards, no: () => { endMate(); toast('Demande annulée : choisis d’autres monstres'); if (G?.ask) openAsk(G.ask); } }); endPick();
  const q = mateQ = { id, el, to: mateNo(), done: ok => { if (mateQ !== q || G?.ask !== m) return; endMate(); if (ok) { toast('\ue007 ' + who + ' accepte'); G.mateOk ||= new Set(); cards.forEach(c => G.mateOk.add(cardAt(c))); answer({ ...resp, _ok: 1 }); } else { toast('\ue006 ' + who + ' refuse : choisis d’autres monstres'); openAsk(m); } } };
  if (mateIsAi()) setTimeout(() => q.done(true), 1500);
  else { q.net = G.net; const msg = pack({ t: 'mq', to: q.to, from: G.me + 2 * MYD(), id, sum, cards: cards.map(c => ({ code: c.code })) }), s = () => q.net.send('m', msg); s(); q.tm = setInterval(s, 2500); }
}
// reçu du coéquipier : mq = demande, mr = réponse, mc = demande annulée. Vrai si le message était pour cela
let mateIn = null;
function mateMsg(x) {
  if (x.t !== 'mq' && x.t !== 'mr' && x.t !== 'mc') return false; if (!G?.tag || G.done || x.to !== G.me + 2 * MYD()) return true;
  if (x.t === 'mr') { if (mateQ?.id === x.id) mateQ.done(!!x.ok); return true; }
  if (x.t === 'mc') { if (mateIn?.id === x.id) { mateIn.el?.remove(); mateIn = null; } return true; }
  if (x.from !== mateNo() || !Array.isArray(x.cards)) return true;
  const rep = ok => { mateIn.ok = ok; G.net.send('m', pack({ t: 'mr', to: x.from, id: x.id, ok })); };
  if (mateIn?.id === x.id) { if (mateIn.ok != null) rep(mateIn.ok); return true; } // déjà répondu : la réponse s'est perdue
  mateIn?.el?.remove(); mateIn = { id: x.id }; mateIn.el = mateCard({ side: 'lui', who: tagName(G.me, 1 - MYD()), sum: x.sum, cards: x.cards, yes: () => rep(true), no: () => rep(false) }); return true;
}

/* ---------- Dessin du plateau ---------- */
const key = (c, l, s) => c + ':' + l + ':' + s;
function actionsFor(ask) {
  const map = {}; if (!ask) return map; const t = T(), r = RT(), O = getO(); const add = (c, label, resp, sub, lab) => { const k = key(c.controller, c.location, c.sequence); (map[k] ||= []).push({ label, resp, sub, lab, fx: sub != null, code: c.code }); };
  if (ask.type === t.SELECT_IDLECMD) {
    ask.summons.forEach((c, i) => add(c, 'Invoquer', { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_SUMMON, index: i }));
    ask.special_summons.forEach((c, i) => add(c, 'Invocation Spéciale', { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_SPECIAL_SUMMON, index: i }));
    ask.monster_sets.forEach((c, i) => add(c, 'Poser', { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_MONSTER_SET, index: i }));
    ask.spell_sets.forEach((c, i) => add(c, 'Poser', { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_SPELL_SET, index: i }));
    ask.activates.forEach((c, i) => add(c, '\ue001 Activer l’effet', { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_ACTIVATE, index: i }, fxText(c.description, c.code), fxLab(c.description)));
    ask.pos_changes.forEach((c, i) => add(c, 'Changer de position', { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.SELECT_POS_CHANGE, index: i }));
  } else if (ask.type === t.SELECT_BATTLECMD) {
    ask.attacks.forEach((c, i) => add(c, c.can_direct ? '\ue000 Attaquer directement' : '\ue000 Attaquer', { type: r.SELECT_BATTLECMD, action: O.SelectBattleCMDAction.SELECT_BATTLE, index: i }));
    ask.chains.forEach((c, i) => add(c, '\ue001 Activer l’effet', { type: r.SELECT_BATTLECMD, action: O.SelectBattleCMDAction.SELECT_CHAIN, index: i }, fxText(c.description, c.code), fxLab(c.description)));
  }
  // plusieurs effets sur la même carte : on les numérote
  for (const l of Object.values(map)) { const fx = l.filter(x => x.label === '\ue001 Activer l’effet'); if (fx.length > 1) fx.forEach((x, n) => { x.label = '\ue001 Activer l’effet ' + (n + 1); }); }
  return map;
}
// la main glisse vers sa nouvelle place au lieu de sauter (on anime la propriété translate, le tourné de l'éventail reste)
function handRects(el) { return [...el.querySelectorAll('.shand .hcd, .mhand .hcd')].map(b => ({ code: b.dataset.code, r: b.getBoundingClientRect() })); }
function slideHand(el, before) {
  if (!before.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const used = new Set();
  el.querySelectorAll('.shand .hcd, .mhand .hcd').forEach(b => {
    const j = before.findIndex((o, i) => !used.has(i) && o.code === b.dataset.code); if (j < 0) return; used.add(j);
    const r = b.getBoundingClientRect(), o = before[j].r; const dx = o.left - r.left, dy = o.top - r.top;
    if (Math.abs(dx) < 1.5 && Math.abs(dy) < 1.5) return;
    b.animate([{ translate: `${dx}px ${dy}px` }, { translate: b.style.translate || '0 0' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
  });
}
// Master Duel : ATK/DEF sous la carte et niveau (étoile) sur la carte
function mdStats(c, code) { const d = S.cards.get(+code); const lk = /link/.test(d?.frameType || '') && d.level; const lv = c.level || d?.level || 0; const rk = /XYZ/i.test(d?.type || ''); return `<span class="sad num"><b>${c.attack ?? ''}</b>${lk ? `<small>/LINK-${lk}</small>` : `<small>/${c.defense ?? ''}</small>`}</span>${lk || !lv ? '' : `<span class="slv${rk ? ' rk' : ''}">${lv}</span>`}`; }
const oppMay = () => { if (!land1()) return false; const t = T(); return (G.thinking && [t.SELECT_CHAIN, t.SELECT_EFFECTYN].includes(G.thinkT)) || (G.rask && G.rask.ask?.type === t.SELECT_CHAIN && G.rask.ask.selects?.length); };
const land1 = () => G && matchMedia('(orientation:landscape)').matches; // 1v1 et 2v2 en paysage
// panneau de détail à gauche (comme Master Duel) : la carte touchée, son niveau, ATK/DEF, type et texte
// effets activables maintenant : surlignés en jaune dans le texte du détail
function detFx(code, desc) {
  let t = esc(desc); if (!G.ask) return t; const sel = G.askSel?.m === G.ask ? G.askSel : null;
  const subs = [...new Set(sel ? [sel] : (actionsFor(G.ask)[G.menu] || []))].filter(a => +a.code === +code && a.sub).map(a => esc(a.sub).trim()).filter(x => x.length > 8);
  for (const sb of subs) { const i = t.indexOf(sb); if (i >= 0) t = t.slice(0, i).trimEnd() + '<mark class="dfx">' + sb + '</mark>' + t.slice(i + sb.length).trimStart(); }
  return t;
}
// carte que l'adversaire vient de jouer : montrée à gauche quelques secondes, puis elle se retire toute seule (elle restait jusqu'au prochain toucher et cachait le terrain)
let popT = 0;
function popIt(code) {
  G.pop = code; clearTimeout(popT); const g = G;
  popT = setTimeout(() => { if (G !== g || G.pop !== code) return; G.pop = null; document.querySelectorAll('#sim .spop' + (G.det ? '' : ', #sim .sdet')).forEach(e => e.remove()); }, 5000);
}
function detPanel() {
  const code = G.pop || G.det; if (!code || G.place) return ''; // la carte que l'adversaire vient de jouer s'affiche ici (comme Master Duel)
  const c = S.cards.get(+code); const mon = c && /Monstre/.test(typeLine(c)), lk = /link/.test(c?.frameType || '') && c.level;
  return `<aside class="sdet" aria-label="Détail de ${esc(nameOf(code))}"><button class="sdet-x" data-g="detx" aria-label="Fermer le détail">\ue006</button><div class="sdet-h">${esc(nameOf(code))}</div><div class="sdet-top"><button class="sdet-img" data-read="${code}" aria-label="Lire la carte en grand"><img src="${img(code)}" alt=""></button><div class="sdet-st">${mon && lk ? `<span>LINK-${lk}</span>` : mon && c.level ? `<span><i class="st">\ue00a</i>${c.level}</span>` : ''}${mon ? `<span><i>ATK</i>${c.atk ?? '?'}</span>${lk ? '' : `<span><i>DEF</i>${c.def ?? '?'}</span>`}` : ''}</div></div>${c && typeLine(c) ? `<div class="sdet-ty">[${esc(typeLine(c))}]</div>` : ''}<div class="sdet-tx">${detFx(code, c?.desc || '')}</div></aside>`;
}
const COS = () => G._cos ||= { m: myCos(G.deckId), o: G.oppCos || {} };
// à qui sont les cosmétiques de cette carte : 'm' (moi), 'o' (adversaire en ligne) ; en 2 contre 2, seulement mes propres cartes
import { FIN, ART, artOf, artImg, lookCls } from '../booster.js';
const finOf = code => { const r = decks().find(d => d.id === G.deckId)?.finish?.[code]; const f = r && FIN(r); return f ? ' fin-' + f + lookCls(r) + (artOf(code) < 0 ? ' ext-art' : '') : ''; };
const cosSide = (c, opts) => opts.mine ? (!G.tag || c.owner === G.me + 2 * MYD() ? 'm' : '') : (G.tag ? '' : 'o');
// illustrations alternatives : les miennes, et en 1 contre 1 en ligne celles de l'adversaire (si on joue tous deux la même carte, la mienne s'affiche)
const artsOut = d => Object.fromEntries(Object.entries(d.art || {}).filter(([k, v]) => S.data.arts?.[k]?.includes(+v)).slice(0, 80));
const artsIn = a => Object.fromEntries(Object.entries(a && typeof a === 'object' ? a : {}).filter(([k, v]) => /^\d{1,10}$/.test(k) && Number.isInteger(+v) && Math.abs(+v) < 1e10).slice(0, 80));
function cosRoot(el) { ART.map = { ...(G.tag ? {} : G.oppArt || {}), ...(decks().find(d => d.id === G.deckId)?.art || {}) }; for (const [code, v] of Object.entries(ART.map)) if (v < 0) img(+code); /* illustrations étendues préparées dès le début */ const C = COS(); for (const s of ['m', 'o']) { const sl = C[s].sleeve; el.classList.toggle('sv' + s, !!sl); if (sl) el.style.setProperty('--sv-' + s, `url(img/cos/${sl}.webp)`); } }
function cardEl(c, k, acts, opts = {}) {
  if (!c) return '';
  const pos = c.position || 0; const down = pos & P().FACEDOWN; const def = pos & P().DEFENSE; const mon = opts.mon;
  const hide = down && (opts.opp || G.spect || !c.code); const code = c.code;
  const changed = G.prev[k] !== (code + ':' + pos); const cls = `scd ${G.glow === k ? 'actg' : ''} ${G.tgt?.includes(k) ? 'tgt' : ''} ${down ? 'down' : ''} ${def && mon ? 'def' : ''} ${acts ? 'can' : ''} ${changed ? 'pop' : ''} ${G.flash === code ? 'flash' : ''}${fxCls(k)}${pkCls(k)}`;
  const cs = cosSide(c, opts);
  return `<button class="${cls}${cs === 'm' && !(down && opts.opp) ? finOf(code) : ''}" data-k="${k}"${cs ? ` data-sv="${cs}"` : ''} data-code="${hide ? '' : code}" style="--d:${(code % 37) / 10}" aria-label="${hide ? 'Carte face cachée' : esc(nameOf(code))}">${hide || down && !opts.mine ? '' : `<img src="${img(code)}" alt="" loading="lazy">`}${down && opts.mine ? '<i class="peek">\ue013</i>' : ''}${mon && !down ? `<span class="sat num">${def ? `<b>${c.attack ?? ''}</b><i> / </i><b>${c.defense ?? ''}</b>` : c.attack ?? ''}</span>` : ''}${mon && !down ? mdStats(c, code) : ''}${!down && (c.status & 1) ? '<em class="nega" title="Effets annulés tant que cela dure">\ue014</em>' : ''}${(c.overlayCards || []).length ? `<span class="xyz">${c.overlayCards.length}</span>` : ''}${fxBdg(G.fxk?.[k])}</button>`;
}
// statistiques de deck : la vraie main de départ et les cartes réellement vues pendant le duel (lues dans le moteur, rien d'inventé)
function seeCards() {
  if (!G || G.replay || G.watch || G.puzzle || !G.duel?.turn) return;
  const s = G.duel.side(G.me), own = G.tag ? G.me + 2 * MYD() : null, mine = c => c && c.code && (own == null || c.owner === own);
  const hand = (s.hand || []).filter(mine).map(c => c.code); if (!G.hand0 && hand.length) G.hand0 = hand;
  const seen = G.seen ||= new Set(); hand.forEach(x => seen.add(x)); [...(s.m || []), ...(s.s || [])].filter(mine).forEach(c => seen.add(c.code));
  const old = G.hold || {}; G.hold = {}; hand.forEach(x => { G.hold[x] = old[x] ?? G.duel.turn; }); // depuis quel tour chaque carte attend en main
}
// redessin du plateau : seules les parties dont le HTML a changé sont remplacées (le reste garde ses images déjà décodées et dessinées) ;
// on compare au HTML produit la fois d'avant (gardé dans _h), pas au DOM vivant que les animations et le dessin des cartes modifient
function patchHtml(el, html) {
  const t = document.createElement('template'); t.innerHTML = html;
  const nodes = [...t.content.childNodes].filter(n => n.nodeType === 1 || n.textContent.trim());
  if (nodes.some(n => n.nodeType !== 1) || !patchKids(el, nodes, 4)) { el.replaceChildren(...nodes); mark(el); }
}
function mark(el) { for (const c of el.children) { c._h = c.outerHTML; mark(c); } }
// le dessin des cartes françaises ne change que l'image (src, data-io, data-ok) : on l'ignore ; tout autre changement fait par une animation oblige à redessiner
const norm = h => h.replace(/ data-(io|ok)="[^"]*"/g, '').replace(/<img([^>]*?) src="[^"]*"([^>]*data-yc)/g, '<img$1$2');
const fresh = (o, h) => o._h === h && norm(o.outerHTML) === norm(h);
const sameShell = (a, b) => a.tagName === b.tagName && a.attributes.length === b.attributes.length && [...b.attributes].every(x => a.getAttribute(x.name) === x.value);
function patchKids(el, nodes, depth) {
  const old = [...el.children]; if (old.length !== nodes.length || el.childNodes.length !== old.length && [...el.childNodes].some(n => n.nodeType !== 1 && n.textContent.trim())) return false;
  old.forEach((o, i) => { const n = nodes[i], h = n.outerHTML; if (fresh(o, h)) return;
    if (depth > 0 && o._h != null && sameShell(o, n) && ![...n.childNodes].some(x => x.nodeType !== 1 && x.textContent.trim()) && patchKids(o, [...n.children], depth - 1)) { o._h = h; return; }
    o.replaceWith(n); n._h = h; mark(n); });
  return true;
}
// ——— messages rapides pendant un duel en ligne (1 contre 1) : quelques phrases et émotes, sans clavier ———
const EMO = { hi: ['\ue03e', 'Salut !'], gg: ['\ue049', 'Bien joué !'], hm: ['\ue04a', 'Hmm…'], oh: ['\ue04b', 'Oh non !'], lol: ['\ue04c', 'Haha'], wait: ['\ue01d', 'Attends…'], gl: ['\ue04d', 'Bonne chance !'], wow: ['\ue02d', 'Joli coup !'] };
let emoT = 0;
function emoPop(btn) {
  const old = document.getElementById('emopop'); if (old) { old.remove(); return; }
  const r = btn.getBoundingClientRect(), off = !!S.data.settings?.emoOff;
  const el = document.createElement('div'); el.id = 'emopop'; el.className = 'emo-pop'; el.setAttribute('role', 'menu');
  el.innerHTML = `<div class="emo-g">${Object.entries(EMO).map(([k, [e, t]]) => `<button role="menuitem" data-emo="${k}"><i aria-hidden="true">${e}</i><span>${t}</span></button>`).join('')}</div><button class="emo-m" data-emoff>${off ? '\ue01a Voir les messages de l’adversaire' : '\ue04e Masquer les messages de l’adversaire'}</button>`;
  document.body.appendChild(el); el.style.right = Math.max(8, innerWidth - r.right) + 'px'; el.style.bottom = Math.max(8, innerHeight - r.top + 8) + 'px';
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-emo]'); if (e.target.closest('[data-emoff]')) { S.data.settings ||= {}; S.data.settings.emoOff = !off; save(); el.remove(); toast(off ? 'Messages de l’adversaire affichés' : 'Messages de l’adversaire masqués'); return; }
    if (!b || !G?.net) return; el.remove();
    if (Date.now() - emoT < 2500) return toast('Attends un peu avant le prochain message'); emoT = Date.now();
    G.net.send('m', pack({ t: 'emo', k: b.dataset.emo, who: G.mode === 'host' ? 'h' : 'g' })); emoShow(b.dataset.emo, 'bot', true); buzz(6);
  });
  setTimeout(() => document.addEventListener('pointerdown', function out(e) { if (!el.contains(e.target) && !e.target.closest('[data-g="emo"]')) { el.remove(); document.removeEventListener('pointerdown', out, true); } }, true), 0);
}
// bulle à côté du nom du joueur qui l'envoie (en haut = adversaire, en bas = moi)
function emoShow(k, side, mine) {
  const m = EMO[k]; if (!m || (!mine && S.data.settings?.emoOff)) return;
  const bar = document.querySelector('#sim .sbar.' + (side === 'top' ? 'top' : 'bot')); if (!bar) return; const r = bar.getBoundingClientRect();
  document.querySelectorAll('.emo-b.' + side).forEach(x => x.remove());
  const el = document.createElement('div'); el.className = 'emo-b ' + side; el.setAttribute('role', 'status'); el.innerHTML = `<i aria-hidden="true">${m[0]}</i>${m[1]}`;
  document.body.appendChild(el);
  if (side === 'top') { el.style.top = r.bottom + 6 + 'px'; el.style.right = Math.max(8, innerWidth - r.right) + 'px'; } else { el.style.bottom = innerHeight - r.top + 6 + 'px'; el.style.left = Math.max(8, r.left) + 'px'; }
  setTimeout(() => el.classList.add('out'), 2600); setTimeout(() => el.remove(), 3000);
}
function draw() {
  const el = document.getElementById('sim'); if (!el || !G) return;
  if (G.done && el.querySelector(':scope > .sim-end')) return; // écran de fin affiché : un redessin tardif l'effaçait (victoire et Ogors invisibles)
  try { seeCards(); } catch (e) {}
  G.fxk = fxKeys(); el.classList.toggle('resp', !!G.ask && (G.ask.type === T().SELECT_CHAIN || (G.ask.type === T().SELECT_EFFECTYN && !!G.chain?.length)));
  if (G.tag) return drawTag(el);
  el.classList.remove('tagm', 'noh'); cosRoot(el);
  const d = G.duel, me = G.me, ai = G.ai; const sm = d.side(me), so = d.side(ai); const acts = actionsFor(G.ask && G.ask.player === me ? G.ask : null);
  const z = (side, p, kind, seq, opts) => { const c = side[kind][seq]; const loc = kind === 'm' ? L().MZONE : L().SZONE; const k = key(p, loc, seq); return `<div class="sz ${opts.opp ? 'o' : ''} ${G.place?.includes(k) ? 'pickz' + (G.placeSel?.includes(k) ? ' got' : '') : ''}" data-zone="${k}">${cardEl(c, k, acts[k], { ...opts, mon: kind === 'm' })}</div>`; };
  const pile = (label, arr, p, loc, opts = {}) => { const top = Array.isArray(arr) ? arr.filter(Boolean).slice(-1)[0] : null; const n = typeof arr === 'number' ? arr : arr.filter(Boolean).length; const can = Object.keys(acts).some(k => k.startsWith(p + ':' + loc + ':')); const th = Math.min(9, Math.ceil(n / 5)), fn = fxPile(p, loc); return `<button class="sz pile pk${loc} ${opts.opp ? 'o' : ''} ${can ? 'can' : ''} ${fn ? 'fxa' : ''}" style="--th:${th}" data-pile="${p}:${loc}" aria-label="${label} : ${n}">${opts.back ? (n ? `<span class="scd down" data-sv="${opts.opp ? (G.tag ? '' : 'o') : (G.tag && side?.own !== G.me + 2 * MYD() ? '' : 'm')}"></span>` : '') : top ? `<span class="scd"><img src="${img(top.code)}" alt=""></span>` : ''}<b>${label}</b><em class="num">${n}</em>${fxBdg(fn)}</button>`; };
  const rowO = arr => [4, 3, 2, 1, 0].map(i => arr(i)).join(''); const rowM = arr => [0, 1, 2, 3, 4].map(i => arr(i)).join('');
  const handActs = k => acts[k];
  const myHand = sm.hand.map((c, i) => { const k = key(me, L().HAND, i); if (G.spect && !c?.code) { const n = sm.hand.length, r = (i - (n - 1) / 2) * Math.min(7, 40 / n); return `<button class="hcd hback" data-k="${k}" data-hi="${i}" style="--r:${r};--y:${Math.abs(r) * .9}" aria-label="Carte cachée" tabindex="-1"></button>`; } const a = handActs(k); const n = sm.hand.length; const r = (i - (n - 1) / 2) * Math.min(7, 40 / n); return `<button class="hcd ${a ? 'can' : ''} ${G.menu === k ? 'up' : ''}${fxCls(k)}${pkCls(k)}${finOf(c?.code)}" data-k="${k}" data-hi="${i}" data-code="${c?.code}" style="--r:${r};--y:${Math.abs(r) * .9}"><img src="${img(c?.code)}" alt="${esc(nameOf(c?.code))}">${fxBdg(G.fxk[k])}</button>`; }).join('');
  const ph = PH[d.phase] || ''; const myTurn = d.turnPlayer === me;
  const ask = G.ask; const global = [];
  if (ask?.type === T().SELECT_IDLECMD) { if (ask.to_bp) global.push(['bp', '\ue000 Combat']); if (ask.to_ep) global.push(['ep', 'Fin du tour']); }
  if (ask?.type === T().SELECT_BATTLECMD) { if (ask.to_m2) global.push(['m2', 'Main 2']); if (ask.to_ep) global.push(['ep', 'Fin du tour']); }
  const emzCell = (mySeq, oppSeq) => sm.m[mySeq] || !so.m[oppSeq] ? z(sm, me, 'm', mySeq, { mine: 1 }).replace('class="sz ', 'class="sz emzz ') : z(so, ai, 'm', oppSeq, { opp: 1 }).replace('class="sz ', 'class="sz emzz ');
  const field = so.s[5], myField = sm.s[5];
  const lastLine = G.log[G.log.length - 1] || ''; const lastMine = /^\W*Tu\s/u.test(lastLine); // ce que je fais s'affiche de mon côté, au-dessus de ma main
  // scènes à jouer : positions de départ notées AVANT de redessiner le plateau
  const an = G.anim?.length ? G.anim : null; const pre = an ? capture(an, el, me) : null; if (an) G.anim = []; const lp0 = G.lpShown || [...d.lp];
  const handBefore = handRects(el);
  patchHtml(el, `
    <div class="sbar top">${G.oppAv || `<span class="medal" style="width:34px;height:34px;font-size:15px;background:radial-gradient(circle at 35% 30%,#f6c3c8,#a3323f 50%,#4a0f16)">${G.mode === 'train' ? '\ue009' : 'IA'}</span>`}<div class="grow" style="min-width:0"><b class="ell">${esc(G.oppName)}${badgeImg(G.oppBadge)}${G.oppTitle ? ` <span class="ftitle sm">${esc(G.oppTitle)}</span>` : ''}</b><div class="mini"><span>Main ${so.hand.length}</span><span>Deck ${so.deck}</span></div></div><div class="slp o num ${G.hit === ai ? 'hit' : ''}">${d.lp[ai] >= 999999 ? '∞' : d.lp[ai]}</div></div>
    <div class="ohand">${so.hand.map((_, i) => `<i data-sv="o" style="--r:${(i - (so.hand.length - 1) / 2) * 6}"></i>`).join('')}</div>
    <div class="slog" aria-live="polite">${G.rask || G.waitHost || G.thinking ? `<span class="spin"></span> ${esc(G.thinker || G.oppName)} réfléchit…` : lastMine ? '' : esc(lastLine)}</div>
    <div class="sfield"><div class="sboard ${aura()}"><i class="sslab" aria-hidden="true">${SLAB}<i class="aura op"></i><i class="aura me"></i></i>
      <div class="srow">${pile('DECK', so.deck, ai, L().DECK, { opp: 1, back: 1 })}${rowO(i => z(so, ai, 's', i, { opp: 1 }))}${pile('EXTRA', so.extra.filter(Boolean).length, ai, L().EXTRA, { opp: 1, back: 1 })}</div>
      <div class="srow">${pile('CIM.', so.grave, ai, L().GRAVE, { opp: 1 })}${rowO(i => z(so, ai, 'm', i, { opp: 1 }))}<div class="sz o side" data-zone="${key(ai, L().SZONE, 5)}">${cardEl(field, key(ai, L().SZONE, 5), null, { opp: 1 })}<b>TERRAIN</b></div></div>
      <div class="srow emz">${pile('BANNIES', so.banished, ai, L().REMOVED, { opp: 1 })}<div class="sz none"></div>${emzCell(5, 6)}<div class="sz none"></div>${emzCell(6, 5)}<div class="sz none"></div>${pile('BANNIES', sm.banished, me, L().REMOVED)}</div>
      <div class="srow"><div class="sz side" data-zone="${key(me, L().SZONE, 5)}">${cardEl(myField, key(me, L().SZONE, 5), acts[key(me, L().SZONE, 5)], { mine: 1 })}<b>TERRAIN</b></div>${rowM(i => z(sm, me, 'm', i, { mine: 1 }))}${pile('CIM.', sm.grave, me, L().GRAVE)}</div>
      <div class="srow">${pile('EXTRA', sm.extra, me, L().EXTRA, { back: 1 })}${rowM(i => z(sm, me, 's', i, { mine: 1 }))}${pile('DECK', sm.deck, me, L().DECK, { back: 1 })}</div>
    </div>
    <div class="sphase">${['PIOCHE', 'STANDBY', 'MAIN 1', 'COMBAT', 'MAIN 2', 'FIN'].map(p => `<span class="${p === ph ? 'on' : ''}">${p}</span>`).join('')}</div></div>
    <div class="slog me" aria-live="polite">${lastMine && !(G.rask || G.waitHost || G.thinking) ? esc(lastLine) : ''}</div>
    <div class="sglob">${G.ask && ![T().SELECT_IDLECMD, T().SELECT_BATTLECMD, T().SELECT_PLACE].includes(G.ask.type) ? '<button class="pg sm" data-g="reopen">\ue001 Répondre</button>' : ''}${G.mode === 'train' ? '<button class="pg sm dark" data-g="reset">\ue012 Nouvelle main</button>' : ''}${!myTurn && !G.ask ? `<span class="sb">Tour de ${esc(G.oppName)}…</span>` : ''}</div>
    ${phaseBtn(ph, myTurn, global)}
    <div class="shand">${myHand}</div>
    ${detPanel()}${oppMay() ? '<i class="mdlt op" aria-hidden="true"></i><div class="mdopp" role="status"><i aria-hidden="true">\ue01d</i>L’adversaire peut activer une carte ou un effet.</div>' : ''}<div class="sbtns">${(G.mode === 'host' || G.mode === 'guest') && !G.spect ? '<button class="sbt" data-g="emo" aria-label="Envoyer un message rapide"><b>\ue016</b><small>Message</small></button>' : ''}<button class="sbt" data-g="askm" aria-label="Me proposer de répondre : ${(S.data.settings?.simAsk || 'all') === 'all' ? 'dès que possible' : 'quand l’adversaire agit'}"><b>${(S.data.settings?.simAsk || 'all') === 'all' ? 'ON' : 'AUTO'}</b><small>Réponses</small></button><button class="sbt" data-g="log" aria-label="Journal du duel"><b>\ue00f</b><small>Journal</small></button><button class="sbt" data-g="menu" aria-label="Menu du duel"><b>\ue018</b><small>Menu</small></button></div>
    <div class="sbar bot">${G.myAv || avatar(null, 34)}<div class="grow" style="min-width:0"><b class="ell">${esc(G.myName || S.data.profile.pseudo || 'Toi')}</b><div class="mini"><span>Tour ${d.turn}</span><span>${myTurn ? 'à toi' : esc(G.oppName)}</span></div></div><div class="slp num ${G.hit === me ? 'hit' : ''}">${d.lp[me]}</div><button class="ib sm smenu" data-g="menu" aria-label="Menu du duel">\ue018</button></div>
    <div class="rotq" role="alert"><i aria-hidden="true">\ue00c</i><b>Tourne ton téléphone</b><span>Le duel se joue en paysage</span></div>
    ${G.menu ? menuHtml() : ''}${G.pop ? `<button class="spop" data-popv="${G.pop}" aria-label="Carte jouée par l’adversaire : ${esc(nameOf(G.pop))}"><img src="${img(G.pop, true)}" data-yc="${G.pop}" alt=""><span class="ell">${esc(nameOf(G.pop))}</span></button>` : ''}`);
  afterDraw(el, { an, pre, lp0, handBefore, sides: [[sm, me], [so, ai]] });
}
// une main trop grande pour l'écran : les cartes se resserrent, puis rapetissent (à partir de 7 cartes), pour qu'on les voie toutes
function fitHands(root) {
  root.querySelectorAll('.shand, .ohand, .mhand').forEach(h => {
    const cs = [...h.children].filter(c => c.matches('.hcd, i')); const n = cs.length; if (!n || !h.clientWidth) return;
    cs.forEach(c => { c.style.width = c.style.height = c.style.marginLeft = c.style.marginRight = ''; });
    const w0 = cs[0].offsetWidth, h0 = cs[0].offsetHeight, m0 = parseFloat(getComputedStyle(cs[0]).marginLeft) || 0;
    const W = h.clientWidth - (parseFloat(getComputedStyle(h).paddingLeft) || 0) - (parseFloat(getComputedStyle(h).paddingRight) || 0) - 6;
    if (n * (w0 + 2 * m0) <= W) return;
    const k = n > 6 ? Math.max(.72, 6 / n) : 1; const w = w0 * k;
    const m = Math.min(m0 * k, (W / n - w) / 2);
    cs.forEach(c => { if (k < 1) { c.style.width = w + 'px'; c.style.height = h0 * k + 'px'; } c.style.marginLeft = c.style.marginRight = m + 'px'; });
  });
}
function afterDraw(el, { an, pre, lp0, handBefore, sides }) {
  b3.sync(el, !!G.tag);
  if (G?.chain?.length) chainMarks();
  if (G?.menu && land1()) { placeMenu(); setTimeout(placeMenu, 240); }
  if (G && land1() && !G.vs && !G.done && G.mode !== 'train' && (G.duel?.turn || 0) <= 1) { G.vs = true; G.vsP = vsIntro(); }
  if (!G?.ask) document.getElementById('mdask')?.remove();
  fitHands(el);
  const d = G.duel, me = G.me, ai = G.ai;
  // mémorise l'état pour les animations
  const snap = {}; sides.forEach(([s, p]) => { s.m.forEach((c, i) => { if (c) snap[key(p, L().MZONE, i)] = c.code + ':' + c.position; }); s.s.forEach((c, i) => { if (c) snap[key(p, L().SZONE, i)] = c.code + ':' + c.position; }); });
  G.prev = snap; G.flash = null; G.hit = null;
  if (an) {
    (G.scenesLog ||= []).push(an.map(x => x.k + (x.k === 'ban' ? ':' + x.big : '')).join(', ')); if (G.scenesLog.length > 30) G.scenesLog.shift();
    conceal(an, el, me, pre); const lpd = v => v >= 999999 ? '∞' : v;
    if (an.some(x => x.k === 'lp')) { const a = el.querySelector('.slp:not(.o)'), b = el.querySelector('.slp.o'); if (a) a.textContent = lpd(lp0[me]); if (b) b.textContent = lpd(lp0[ai]); }
    const g = G; const prev = G.animP || Promise.resolve();
    G.animP = prev.then(() => g !== G ? release(an) : direct(an, pre, document.getElementById('sim') || el, me, animSpeed(), { lp0, ready: g.vsP, ban: showBanner, chain: chainStep, present, end: () => { if (g !== G) return; g.lpShown = [...g.duel.lp]; duelMusic(); const r = document.getElementById('sim'); if (r && !busy()) { const a = r.querySelector('.slp:not(.o)'), b = r.querySelector('.slp.o'); if (a) a.textContent = lpd(g.duel.lp[me]); if (b) b.textContent = lpd(g.duel.lp[ai]); } } })).catch(e => console.warn(e));
  } else {
    afterRender(el);
    if (!busy()) { if (lp0[ai] !== d.lp[ai]) lpRoll(el.querySelector('.slp.o'), lp0[ai], d.lp[ai]); if (lp0[me] !== d.lp[me]) lpRoll(el.querySelector('.slp:not(.o)'), lp0[me], d.lp[me]); G.lpShown = [...d.lp]; }
  }
  slideHand(el, handBefore);
  if (G.mode === 'host') pushView();
}
/* ---------- 2 contre 2 (Tag Duel TCG) ---------- */
// zones réelles du moteur : le duelliste « au cadre » occupe 0-6 (Monstres) et 0-5 (Magie/Piège + Terrain), son coéquipier 7-13 et 8-13
const TMI = [[0, 1, 2, 3, 4, 5, 6], [7, 8, 9, 10, 11, 12, 13]], TSI = [[0, 1, 2, 3, 4, 5], [8, 9, 10, 11, 12, 13]];
// duelliste qui joue (ou a joué en dernier) dans chaque équipe : l'équipe 0 joue les tours 1, 3, 5…, ordre 1A, 2A, 1B, 2B
function tagActive(team) { const n = G.duel.turn; const k = team === 0 ? Math.ceil(n / 2) : Math.floor(n / 2); return k > 0 ? (k - 1) % 2 : 0; }
function tagFrames() {
  const tp = G.duel.turnPlayer, a = tagActive(tp), f = []; f[tp] = a; f[1 - tp] = 1 - a;
  // le moteur peut montrer un instant le terrain d'un coéquipier (quand il pose une carte) : il dit lui-même lequel (une carte volée ou empruntée ne trompe plus l'écran)
  const F = n => G.duel.frame?.(n); if (G.duel.turn > 0 && F(0) <= 1 && F(1) <= 1) return [F(0), F(1)];
  for (const t of [0, 1]) { const sd = G.duel.side(t); const own = [...sd.m.slice(0, 7), ...sd.s.slice(0, 5)].find(c => c && c.code); const part = [...sd.m.slice(7), ...sd.s.slice(8, 13)].find(c => c && c.code);
    if (own) f[t] = own.owner >> 1; else if (part) f[t] = 1 - (part.owner >> 1); }
  return f;
}
const MYD = () => G?.myDu || 0;
// Extra Deck de départ d'un duelliste (dos de cartes : le contenu réel arrive quand le moteur le montre)
const xkOf = (deck, owner) => deck.extra.filter(hasCard).map(() => ({ code: 0, owner, position: 8 })); // mon duelliste dans mon équipe (0 = A, 1 = B)
const tagLab = (team, du) => G.labs?.[team]?.[du] ?? (team === G.me ? '1' : '2') + (du ? 'B' : 'A');
const tagName = (team, du) => G.names?.[team]?.[du] ?? (team === G.me ? (du === MYD() ? (G.myName || S.data.profile.pseudo || 'Toi') : G.mateName) : G.oppNames[du]);
// qui a joué cette carte : d'après les decks (si un seul des deux la contient), sinon le duelliste qui joue ou celui d'en face
function tagWho(team, code) {
  const sets = G.codes?.[team]; if (code && sets) { const a = sets[0].has(code), b = sets[1].has(code); if (a !== b) return a ? 0 : 1; }
  return team === G.duel.turnPlayer ? tagActive(team) : 1 - tagActive(G.duel.turnPlayer);
}
// duelliste qui active / invoque : la carte à sa place (son propriétaire, ou à qui est la zone), sinon d'après les decks
const actDu = m => m._du != null ? m._du : pileDu(m) ?? (G.lastPick && G.lastPick.t === m.controller ? G.lastPick.du : whoDid(m)); // activation : celui qui vient de choisir, sinon d'après la carte
function whoDid(m) {
  if (m._du != null) return m._du;
  const l = L(), c = m.controller, loc = m.location, seq = m.sequence;
  // carte de la main : on regarde la main d'avant l'action, où elle est encore à sa place (deux coéquipiers peuvent avoir le même deck)
  if (loc === l.HAND) { const w = G.handWas?.[c] || [], x = w[seq]?.code === m.code ? w[seq] : w.find(y => y?.code === m.code); if (x && x.owner % 2 === c) return x.owner >> 1; }
  const s = G.duel.side(c); const arr = loc === l.HAND ? s.hand : loc === l.MZONE ? s.m : loc === l.SZONE ? s.s : loc === l.GRAVE ? s.grave : loc === l.REMOVED ? s.banished : null;
  const card = arr?.[seq]; if (card && (!m.code || !card.code || card.code === m.code)) {
    if (card.owner % 2 === c && loc !== l.MZONE && loc !== l.SZONE) return card.owner >> 1;
    if (loc === l.MZONE || loc === l.SZONE) { const f = tagFrames()[c]; return seq < (loc === l.MZONE ? 7 : 8) || (loc === l.SZONE && seq === 5) ? f : 1 - f; }
  }
  return tagWho(c, m.code);
}
function ownerAt(p, loc, seq) {
  if (!G.tag) return null; const s = G.duel.side(p), l = L();
  // sur le terrain : à qui est la zone (une carte de ton coéquipier ou de l'adversaire posée chez toi est à toi de jouer)
  if ((loc === l.MZONE && s.m[seq]) || (loc === l.SZONE && s.s[seq])) { const f = tagFrames()[p]; return p + 2 * (seq < (loc === l.MZONE ? 7 : 8) ? f : 1 - f); }
  const arr = loc === l.HAND ? s.hand : loc === l.MZONE ? s.m : loc === l.SZONE ? s.s : loc === l.GRAVE ? s.grave : loc === l.REMOVED ? s.banished : loc === l.EXTRA ? s.extra : [];
  return arr[seq]?.owner ?? null;
}
// pendant le tour de 1B, c'est l'IA coéquipière qui joue ; mais c'est toi qui décides quand une de tes cartes peut répondre
// les choix d'un effet (cible, place, carte à chercher…) reviennent au duelliste qui l'a activé, même pendant le tour de l'autre
function mateDecides(m) {
  if (m._mine) return false; // liste déjà réduite à tes cartes : toi seul réponds (et answer() retrouve le bon numéro)
  const t = T(); const mateTurn = G.duel.turnPlayer === G.me && tagActive(G.me) !== MYD();
  if (m.type === t.SELECT_IDLECMD || m.type === t.SELECT_BATTLECMD) return mateTurn;
  if (m.type === t.SELECT_CHAIN) return mateTurn && !m.selects.some(c => ownerAt(c.controller, c.location, c.sequence) === G.me + 2 * MYD());
  if (m.type === t.SELECT_EFFECTYN && m.location) { const o = ownerAt(m.controller ?? G.me, m.location, m.sequence); if (o != null && o % 2 === G.me) return (o >> 1) !== MYD(); }
  const a = G.actor?.[G.me]; return a != null ? a !== MYD() : mateTurn;
}
// terrain d'un duelliste, rangé comme en 1 contre 1 (mi / si : vraies zones du moteur)
function tside(base, team, du, f) {
  const off = f[team] === du ? 0 : 1, own = team + 2 * du;
  // une carte de l'équipe adverse prise en main (échange de cartes…) : chez le duelliste qui joue, ou celui d'en face
  const stray = team === G.duel.turnPlayer ? tagActive(team) : 1 - tagActive(G.duel.turnPlayer);
  const mine = c => c && (c.owner % 2 === team ? c.owner === own : du === stray);
  const ex = base.extra.filter(Boolean); const foc = ex.length ? ex[0].owner : team + 2 * tagActive(team);
  // l'Extra Deck du duelliste qui n'est pas en jeu n'est pas lu par le moteur : on garde le dernier connu
  G.xk ||= {}; if (ex.length) G.xk[foc] = ex; else if (team === G.duel.turnPlayer) G.xk[foc] = [];
  tagCounts();
  const myEx = ex.length && foc === own ? ex : (G.xk[own] || []);
  return { m: TMI[off].map(i => base.m[i]), s: TSI[off].map(i => i < 0 ? null : base.s[i]), mi: TMI[off], si: TSI[off],
    hand: base.hand.map((c, i) => mine(c) ? Object.assign({}, c, { _i: i }) : null).filter(Boolean),
    grave: base.grave.filter(mine), banished: base.banished.filter(mine), extra: myEx, deck: G.dk[own] ?? '?', own, team, du };
}
// animations : une carte qui part au Cimetière, bannie, au Deck ou à l'Extra Deck vole vers la pile de SON duelliste
const focusOf = team => team + 2 * (team === G.duel.turnPlayer ? tagActive(team) : 1 - tagActive(G.duel.turnPlayer)); // duelliste dont le Deck est en jeu
const seen2 = el => el && el.getBoundingClientRect().width ? el : null;
const miniOf = (root, team, o) => { const md = team === G.me ? o >> 1 : 1 - (o >> 1); return seen2(root.querySelector(`.tmini[data-g="tv${md}"]`)); };
animHooks.pile = (root, c, l, s2, own) => {
  if (!G?.tag) return null; let o = own ?? (s2 == null || s2 < 0 ? focusOf(c) : ownerAt(c, l, s2)); if (o == null) o = focusOf(c);
  if (o % 2 !== c) o = c + 2 * (1 - tagActive(G.duel.turnPlayer));
  const all = [...root.querySelectorAll(`[data-pile="${c}:${l}"][data-own="${o}"],[data-pile="${c}:${l}:x"][data-own="${o}"]`)];
  return all.find(seen2) || miniOf(root, c, o) || null;
};
// main d'un duelliste : la carte à cette place, sinon sa main entière, sinon la petite carte de son terrain
animHooks.hand = (root, c, s2, own) => {
  if (!G?.tag) return null; const e = s2 >= 0 && seen2(root.querySelector(`[data-hx="${c}:${s2}"]`)); if (e && (own == null || +e.dataset.own === own)) return e;
  const o = own ?? (s2 >= 0 ? ownerAt(c, L().HAND, s2) : null); if (o == null) return null;
  // pendant un effet, le moteur ne garde en main que les cartes du duelliste concerné : la place compte parmi les siennes
  if (s2 >= 0) { const mine = [...root.querySelectorAll(`[data-hx^="${c}:"]`)].filter(x => seen2(x) && (+x.dataset.own === o || +x.dataset.own % 2 !== c)).sort((x, y) => +x.dataset.hx.split(':')[1] - +y.dataset.hx.split(':')[1]); const u = [...new Map(mine.map(x => [x.dataset.hx, x])).values()]; if (u[s2] && +u[s2].dataset.own === o) return u[s2]; const any = u.filter(x => +x.dataset.own === o); if (any.length) return any[Math.min(s2, any.length - 1)]; }
  if (c === G.me) { const h = o >> 1 === MYD() ? root.querySelector('.shand') : root.querySelector(`[data-tb="${o >> 1}"] .mhand`); if (seen2(h)) return h; }
  return seen2(root.querySelector(`.ohand[data-hown="${o}"]`)) || miniOf(root, c, o);
};
// cartes piochées : les dernières de la main du duelliste qui a pioché
animHooks.drawn = (root, it) => {
  if (!G?.tag) return null; const n = it.codes.length;
  const els = [...root.querySelectorAll(`[data-hx^="${it.p}:"]`)].filter(e => it.own == null || +e.dataset.own === it.own).sort((a, b) => +a.dataset.hx.split(':')[1] - +b.dataset.hx.split(':')[1]);
  const uniq = []; const seenI = new Set(); for (const e of els) { const i = e.dataset.hx; if (!seenI.has(i) && seen2(e)) { seenI.add(i); uniq.push(e); } }
  if (uniq.length) return uniq.slice(-n);
  const mini = it.own != null && miniOf(root, it.p, it.own); return mini ? it.codes.map(() => mini) : []; // main pas à l'écran : la carte file vers la petite carte de son terrain
};
// à qui appartient la carte de chaque mouvement / pioche (2 contre 2) : on la retrouve à son arrivée
function tagOwners(events) {
  const t = T(), l = L(), out = {}, lastDeck = {};
  const pick = (arr, code, seq) => { const c = arr?.[seq]; if (c && (!code || c.code === code || !c.code)) return c.owner; const m = (arr || []).filter(x => x && x.code === code); return m.length && m.every(x => x.owner === m[0].owner) ? m[0].owner : null; };
  const byCode = (team, code) => { const sets = G.codes?.[team]; if (!code || !sets) return null; const a = sets[0].has(code), b = sets[1].has(code); return a !== b ? team + 2 * (a ? 0 : 1) : null; };
  events.forEach((m, i) => {
    if (m.type === t.MOVE && m.from && m.to) {
      const to = m.to, f = m.from; let o = m._own ?? null;
      if (o == null && to.location && to.location !== l.DECK && to.overlay_sequence == null) { const s = G.duel.side(to.controller); const arr = to.location === l.HAND ? s.hand : to.location === l.MZONE ? s.m : to.location === l.SZONE ? s.s : to.location === l.GRAVE ? s.grave : to.location === l.REMOVED ? s.banished : to.location === l.EXTRA ? s.extra : null; o = pick(arr, m.card, to.sequence); }
      if (o == null) o = byCode(to.location === l.DECK || to.location === l.EXTRA ? to.controller : f.controller, m.card) ?? byCode(1 - f.controller, m.card);
      if (o == null && (to.location === l.DECK || f.location === l.DECK)) o = focusOf(to.location === l.DECK ? to.controller : f.controller);
      if (o != null) { out[i] = o; if (to.location === l.DECK) lastDeck[to.controller] = o; if (f.location === l.DECK) lastDeck[f.controller] = o; }
    } else if (m.type === t.DRAW) {
      const h = G.duel.side(m.player).hand; const codes = m.drawn.map(d => d.code); let o = null;
      for (let j = h.length - 1; j >= 0 && o == null; j--) if (h[j] && codes.includes(h[j].code)) o = h[j].owner;
      out[i] = o ?? focusOf(m.player); lastDeck[m.player] = out[i];
    } else if (m.type === t.SHUFFLE_DECK) out[i] = lastDeck[m.player] ?? focusOf(m.player);
    else if (m.type === t.CHAINING && m._own != null) out[i] = m._own;
    else if (m.type === t.CHAINING && m.location === l.HAND) out[i] = m.controller + 2 * whoDid(m);
  });
  return out;
}
// nombre de cartes du Deck et de l'Extra Deck de chaque duelliste, même rangé (le moteur les donne à part : équipe 2 + 2 × équipe + duelliste)
function tagCounts() {
  if (!G?.tag || G.mode === 'guest' || typeof G.duel.count !== 'function' || G.duel.turn < 1) return;
  const l = L(); G.dk ||= {}; G.xk ||= {};
  // moteur trop ancien (encore en cache) : il ne sait pas compter par duelliste, on garde l'ancienne façon
  if (G.cntOK == null) { const tp = G.duel.turnPlayer, f = focusOf(tp); const real = G.duel.count(tp, l.DECK); G.cntOK = G.duel.count(2 + 2 * tp + (f >> 1), l.DECK) === real && (real > 0 || G.duel.count(2 + 2 * tp + (f >> 1), l.EXTRA) === G.duel.count(tp, l.EXTRA)); }
  if (!G.cntOK) { for (const t of [0, 1]) if (t === G.duel.turnPlayer) G.dk[focusOf(t)] = G.duel.count(t, l.DECK); return; }
  for (const t of [0, 1]) for (const du of [0, 1]) {
    const o = t + 2 * du, q = 2 + 2 * t + du; G.dk[o] = G.duel.count(q, l.DECK);
    const n = G.duel.count(q, l.EXTRA), cur = G.xk[o] || [];
    if (cur.length !== n) G.xk[o] = cur.slice(0, n).concat(Array.from({ length: Math.max(0, n - cur.length) }, () => ({ code: 0, owner: o, position: 8 })));
  }
}
function drawTag(el) {
  cosRoot(el);
  const d = G.duel, me = G.me, ai = G.ai, f = tagFrames(); const bm = d.side(me), bo = d.side(ai);
  const acts = actionsFor(G.ask && G.ask.player === me ? G.ask : null);
  // suivre l'action : au début de chaque tour, on montre le terrain du duelliste qui joue
  if (G.tv == null) G.tv = MYD();
  if (G.follow && G.viewTurn !== d.turn) { G.viewTurn = d.turn; const a = tagActive(d.turnPlayer); G.tv = d.turnPlayer === me ? a : 1 - a; }
  const hotKeys = new Set([...Object.keys(acts), ...Object.keys(G.fxk), ...(G.place || [])]); // seulement ce que TU peux choisir
  const z = (side, p, kind, seq, opts) => { const real = (kind === 'm' ? side.mi : side.si)[seq]; if (real < 0) return '<div class="sz none"></div>'; const c = side[kind][seq]; const loc = kind === 'm' ? L().MZONE : L().SZONE; const k = key(p, loc, real); return `<div class="sz ${opts.opp ? 'o' : ''} ${G.place?.includes(k) ? 'pickz' + (G.placeSel?.includes(k) ? ' got' : '') : ''}" data-zone="${k}">${cardEl(c, k, acts[k], { ...opts, mon: kind === 'm' })}</div>`; };
  const fz = (side, p, opts) => { const real = side.si[5]; if (real < 0) return `<div class="sz side ${opts.opp ? 'o' : ''} shared" title="Zone Terrain partagée par l’équipe"><b>TERRAIN</b></div>`; const k = key(p, L().SZONE, real); return `<div class="sz side ${opts.opp ? 'o' : ''}" data-zone="${k}">${cardEl(side.s[5], k, acts[k], opts)}<b>TERRAIN</b></div>`; };
  const pile = (label, side, p, loc, cur, opts = {}) => {
    const arr = loc === L().DECK ? side.deck : loc === L().EXTRA ? side.extra : loc === L().GRAVE ? side.grave : side.banished;
    const n = typeof arr === 'number' || arr === '?' ? arr : arr.length; const top = Array.isArray(arr) ? arr.slice(-1)[0] : null;
    const can = Object.keys(acts).some(k => k.startsWith(p + ':' + loc + ':') && ownerAt(p, loc, +k.split(':')[2]) === side.own); const th = Math.min(9, Math.ceil((+n || 0) / 5)), fn = fxPile(p, loc, side.own);
    return `<button class="sz pile pk${loc} ${opts.opp ? 'o' : ''} ${can ? 'can' : ''} ${fn ? 'fxa' : ''}" style="--th:${th}" data-pile="${p}:${loc}${cur ? '' : ':x'}" data-own="${side.own}" aria-label="${label} de ${esc(tagName(side.team, side.du))} : ${n}">${opts.back ? (n ? `<span class="scd down" data-sv="${opts.opp ? (G.tag ? '' : 'o') : (G.tag && side?.own !== G.me + 2 * MYD() ? '' : 'm')}"></span>` : '') : top ? `<span class="scd"><img src="${img(top.code)}" alt=""></span>` : ''}<b>${label}</b><em class="num">${n}</em>${fxBdg(fn)}</button>`;
  };
  const rowO = fn => [4, 3, 2, 1, 0].map(fn).join(''), rowM = fn => [0, 1, 2, 3, 4].map(fn).join('');
  const turnOn = md => d.turnPlayer === me ? tagActive(me) === md : tagActive(ai) === 1 - md;
  const waits = G.mode === 'guest' ? (G.thinkDu || []) : G.P ? G.P.wait.map(du => [G.P.ask.player, du]) : G.ask ? [[me, MYD()]] : G.aiDeciding && G.thinker ? [[G.duel.turnPlayer === me && tagActive(me) !== MYD() ? me : ai, G.duel.turnPlayer === ai ? tagActive(ai) : 1 - tagActive(d.turnPlayer)]] : [];
  if (G.mode !== 'guest' && G.ask && !waits.some(([t2, d2]) => t2 === me && d2 === MYD())) waits.push([me, MYD()]);
  const aur = (t2, d2) => { const c = []; if (t2 === d.turnPlayer && tagActive(t2) === d2) c.push('turn'); if (G.fxBy && G.fxBy.t === t2 && G.fxBy.du === d2 && Date.now() - G.fxBy.at < 3500) c.push('fx'); if (waits.some(([a, b]) => a === t2 && b === d2)) c.push('wait'); return c.join(' '); };
  const handCard = (c, small) => { const k = key(me, L().HAND, c._i); const a = acts[k]; return `<button class="hcd ${a ? 'can' : ''} ${G.menu === k ? 'up' : ''}${fxCls(k)}${pkCls(k)}${c.owner === G.me + 2 * MYD() ? finOf(c.code) : ''}" data-k="${k}" data-hi="${c._i}" data-hx="${me}:${c._i}" data-own="${c.owner}" data-code="${c.code}"${small ? '' : ` style="--r:0;--y:0"`}><img src="${img(c.code)}" alt="${esc(nameOf(c.code))}">${fxBdg(G.fxk[k])}</button>`; };
  const fan = (list) => list.map((c, i) => { const n = list.length; const r = (i - (n - 1) / 2) * Math.min(7, 40 / n); return handCard(c).replace('style="--r:0;--y:0"', `style="--r:${r};--y:${Math.abs(r) * .9}"`); }).join('');
  const board = md => {
    const sm = tside(bm, me, md, f), so = tside(bo, ai, 1 - md, f), cur = land1() || md === G.tv, od = 1 - md; // en paysage : les deux terrains en même temps
    const emzCell = (a, b) => sm.m[a] || !so.m[b] ? z(sm, me, 'm', a, { mine: 1 }).replace('class="sz ', 'class="sz emzz ') : z(so, ai, 'm', b, { opp: 1 }).replace('class="sz ', 'class="sz emzz ');
    const mate = md !== MYD() ? `<div class="mhand" aria-label="Main de ${esc(tagName(me, md))}">${sm.hand.map(c => handCard(c, 1)).join('') || '<span class="sb">Main vide</span>'}</div>` : '';
    return `<section class="tb ${cur ? 'cur' : ''} ${turnOn(md) ? 'turn' : ''}" data-tb="${md}" data-od="${od}" data-side="${md === MYD() ? 0 : 1}" style="order:${md}" aria-label="${esc(tagName(me, md))} face à ${esc(tagName(ai, od))}">
      <div class="tb-h o ${aur(ai, od)}"><b class="chip">${tagLab(ai, od)}</b><span class="ell tb-n">${esc(tagName(ai, od))}</span><i class="tb-st"></i><em>Main ${so.hand.length}</em></div>
      <div class="ohand" data-hown="${so.own}">${so.hand.map((c, i) => `<i data-oh="${ai}:${c._i}" data-hx="${ai}:${c._i}" data-own="${c.owner}" style="--r:${(i - (so.hand.length - 1) / 2) * 6}"></i>`).join('')}</div>
      <div class="sfield"><div class="sboard ${cur ? aura() : ''}"><i class="sslab" aria-hidden="true">${SLAB}<i class="aura op"></i><i class="aura me"></i></i>
        <div class="srow">${pile('DECK', so, ai, L().DECK, cur, { opp: 1, back: 1 })}${rowO(i => z(so, ai, 's', i, { opp: 1 }))}${pile('EXTRA', so, ai, L().EXTRA, cur, { opp: 1, back: 1 })}</div>
        <div class="srow">${pile('CIM.', so, ai, L().GRAVE, cur, { opp: 1 })}${rowO(i => z(so, ai, 'm', i, { opp: 1 }))}${fz(so, ai, { opp: 1 })}</div>
        <div class="srow emz">${pile('BANNIES', so, ai, L().REMOVED, cur, { opp: 1 })}<div class="sz none"></div>${emzCell(5, 6)}<div class="sz none"></div>${emzCell(6, 5)}<div class="sz none"></div>${pile('BANNIES', sm, me, L().REMOVED, cur)}</div>
        <div class="srow">${fz(sm, me, { mine: 1 })}${rowM(i => z(sm, me, 'm', i, { mine: 1 }))}${pile('CIM.', sm, me, L().GRAVE, cur)}</div>
        <div class="srow">${pile('EXTRA', sm, me, L().EXTRA, cur, { back: 1 })}${rowM(i => z(sm, me, 's', i, { mine: 1 }))}${pile('DECK', sm, me, L().DECK, cur, { back: 1 })}</div>
      </div></div>
      <div class="tb-h me ${aur(me, md)}"><b class="chip me">${tagLab(me, md)}</b><span class="ell tb-n">${esc(tagName(me, md))}</span><i class="tb-st"></i></div>${mate}</section>`;
  };
  // petite carte de l'autre terrain : les cartes posées, et ce que tu peux choisir là-bas
  const mini = md => {
    const sm = tside(bm, me, md, f), so = tside(bo, ai, 1 - md, f); let hot = false;
    const cell = (side, p, kind, i) => { const real = (kind === 'm' ? side.mi : side.si)[i]; const k = key(p, kind === 'm' ? L().MZONE : L().SZONE, real); const c = side[kind][i]; const h = hotKeys.has(k); hot ||= h; return `<i class="${c ? ((c.position & P().FACEDOWN) ? 'c dn' : 'c') : ''} ${h ? 'hot' : ''}">${c && !(c.position & P().FACEDOWN) ? `<img src="${img(c.code)}" alt="">` : ''}</i>`; };
    const rows = [[so, ai, 's', [4, 3, 2, 1, 0]], [so, ai, 'm', [4, 3, 2, 1, 0]], [sm, me, 'm', [0, 1, 2, 3, 4]], [sm, me, 's', [0, 1, 2, 3, 4]]].map(([sd, p, k, ix]) => `<span>${ix.map(i => cell(sd, p, k, i)).join('')}</span>`).join('');
    if (md !== MYD()) hot ||= sm.hand.some(c => hotKeys.has(key(me, L().HAND, c._i)));
    hot ||= [L().GRAVE, L().REMOVED, L().EXTRA].some(loc => [...hotKeys].some(k => k.startsWith(me + ':' + loc + ':') && ownerAt(me, loc, +k.split(':')[2]) === sm.own));
    return { hot, html: `<button class="tmini ${hot ? 'hot' : ''}" data-g="tv${md}" aria-label="Voir le terrain de ${esc(tagName(me, md))} face à ${esc(tagName(ai, 1 - md))}"><small class="o">${esc(tagName(ai, 1 - md))}</small>${rows}<small>${esc(tagName(me, md))}</small><em class="tgo">Toucher pour y aller ›</em></button>` };
  };
  const other = 1 - G.tv, mm = mini(other);
  const ph = PH[d.phase] || ''; const myTurn = d.turnPlayer === me; const meNow = myTurn && tagActive(me) === MYD();
  const ask = G.ask; const global = [];
  if (ask?.type === T().SELECT_IDLECMD) { if (ask.to_bp) global.push(['bp', '\ue000 Combat']); if (ask.to_ep) global.push(['ep', 'Fin du tour']); }
  if (ask?.type === T().SELECT_BATTLECMD) { if (ask.to_m2) global.push(['m2', 'Main 2']); if (ask.to_ep) global.push(['ep', 'Fin du tour']); }
  const lastLine = G.log[G.log.length - 1] || '';
  const an = G.anim?.length ? G.anim : null; const pre = an ? capture(an, el, me) : null; if (an) G.anim = []; const lp0 = G.lpShown || [...d.lp];
  const handBefore = handRects(el); const myHand = tside(bm, me, MYD(), f).hand;
  const who = myTurn ? tagName(me, tagActive(me)) : tagName(ai, tagActive(ai));
  if (G.fxBy && Date.now() - G.fxBy.at < 3500) { clearTimeout(G.fxT); G.fxT = setTimeout(() => { if (G?.tag && !busy() && document.getElementById('sim')) draw(); }, 3600 - (Date.now() - G.fxBy.at)); }
  el.classList.add('tagm'); el.classList.toggle('noh', !!G.noHands); el.classList.toggle('meR', MYD() === 1);
  el.innerHTML = `
    <div class="sbar top"><span class="medal" style="width:34px;height:34px;font-size:12px;background:radial-gradient(circle at 35% 30%,#f6c3c8,#a3323f 50%,#4a0f16)">2</span><div class="grow" style="min-width:0"><b class="ell">Équipe adverse</b><div class="mini"><span>${tagLab(ai, 0)} ${esc(tagName(ai, 0))}</span><span>${tagLab(ai, 1)} ${esc(tagName(ai, 1))}</span></div></div><div class="slp o num ${G.hit === ai ? 'hit' : ''}">${d.lp[ai]}</div></div>
    <div class="tsel"><button class="tsa" data-g="tvp" aria-label="Autre terrain">‹</button><div class="tsw" role="tablist">${[MYD(), 1 - MYD()].map(v => `<button role="tab" aria-selected="${v === G.tv}" class="${v === G.tv ? 'on' : ''}" data-g="tv${v}">${v !== MYD() ? 'Terrain de ' + tagLab(me, v) : 'Mon terrain'}${turnOn(v) ? ' <i class="dot" aria-label="on y joue"></i>' : ''}</button>`).join('')}</div><button class="tsa" data-g="tvn" aria-label="Autre terrain">›</button><button class="tfol ${G.follow ? 'on' : ''}" data-g="follow" aria-pressed="${!!G.follow}">\ue013 Suivre</button><button class="tfol thand" data-g="hands" aria-pressed="${!!G.noHands}" aria-label="${G.noHands ? 'Montrer les mains' : 'Masquer les mains'}">\ue01b ${G.noHands ? 'Montrer' : 'Masquer'} les mains</button></div>
    ${mm.hot ? `<button class="tband" data-g="tv${other}">\ue009 Choix possible sur le terrain de ${esc(tagName(me, other))} · voir ›</button>` : ''}
    <div class="slog" aria-live="polite">${G.rask || G.thinking ? `<span class="spin"></span> ${esc(G.thinker || G.oppName)} ${G.rask?.many ? 'réfléchissent' : 'réfléchit'}…` : G.waitTeam ? esc(G.waitTeam) : esc(lastLine)}</div>
    <div class="tboards">${[G.tv, other].map(board).join('')}${mm.html}</div>
    <div class="sphase">${['PIOCHE', 'STANDBY', 'MAIN 1', 'COMBAT', 'MAIN 2', 'FIN'].map(p => `<span class="${p === ph ? 'on' : ''}">${p}</span>`).join('')}</div>
    <div class="sglob">${G.ask && ![T().SELECT_IDLECMD, T().SELECT_BATTLECMD, T().SELECT_PLACE].includes(G.ask.type) ? '<button class="pg sm" data-g="reopen">\ue001 Répondre</button>' : ''}${!meNow && !G.ask ? `<span class="sb">Tour de ${esc(who)}…</span>` : ''}</div>
    ${phaseBtn(ph, meNow || myTurn, global, meNow ? 'TON TOUR' : myTurn ? 'TOUR DE ' + tagLab(me, 1 - MYD()) : 'ADVERSE')}
    ${detPanel()}<div class="sbtns"><button class="sbt" data-g="askm" aria-label="Me proposer de répondre"><b>${(S.data.settings?.simAsk || 'all') === 'all' ? 'ON' : 'AUTO'}</b><small>Réponses</small></button><button class="sbt" data-g="log" aria-label="Journal du duel"><b>\ue00f</b><small>Journal</small></button><button class="sbt" data-g="menu" aria-label="Menu du duel"><b>\ue018</b><small>Menu</small></button></div>
    <div class="tcur" aria-live="polite"><b>${esc(tagName(me, G.tv))}</b><i>contre</i><b class="o">${esc(tagName(ai, 1 - G.tv))}</b></div>
    <div class="rotq" role="alert"><i aria-hidden="true">\ue00c</i><b>Tourne ton téléphone</b><span>Le duel se joue en paysage</span></div>
    <div class="shand">${fan(myHand)}</div>
    <div class="sbar bot">${avatar(null, 34)}<div class="grow" style="min-width:0"><b class="ell">Ton équipe</b><div class="mini"><span>${tagLab(me, 0)} ${esc(tagName(me, 0))}</span><span>${tagLab(me, 1)} ${esc(tagName(me, 1))}</span><span>Tour ${d.turn}</span></div></div><div class="slp num ${G.hit === me ? 'hit' : ''}">${d.lp[me]}</div><button class="ib sm smenu" data-g="menu" aria-label="Menu du duel">\ue018</button></div>
    ${G.menu ? menuHtml() : ''}${G.pop ? `<button class="spop" data-popv="${G.pop}" aria-label="Carte jouée par l’adversaire : ${esc(nameOf(G.pop))}"><img src="${img(G.pop, true)}" data-yc="${G.pop}" alt=""><span class="ell">${esc(nameOf(G.pop))}</span></button>` : ''}`;
  // balayer le plateau pour passer d'un terrain à l'autre
  const tbs = el.querySelector('.tboards'); let sx = null, sy = 0;
  tbs.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; });
  tbs.addEventListener('pointerup', e => { if (sx == null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && !matchMedia('(orientation: landscape)').matches) { G.tv = 1 - G.tv; buzz(5); draw(); } });
  afterDraw(el, { an, pre, lp0, handBefore, sides: [[bm, me], [bo, ai]] });
}
// Bouton rond des phases : affiche la phase actuelle, s'ouvre sur la liste des phases
// épaisseur du plateau : plusieurs couches empilées en profondeur (vrai volume 3D, la tranche fait partie du plateau)
const SLAB = Array.from({ length: 12 }, (_, k) => `<i class="sx" style="--k:${k + 1}"></i>`).join('');
const PHASES = [['PIOCHE', 'Draw Phase', 'DP'], ['STANDBY', 'Standby Phase', 'SP'], ['MAIN 1', 'Main Phase 1', 'M1'], ['COMBAT', 'Battle Phase', 'BP'], ['MAIN 2', 'Main Phase 2', 'M2'], ['FIN', 'End Phase', 'EP']];
const PH_GO = { 'COMBAT': 'bp', 'MAIN 2': 'm2', 'FIN': 'ep' };
function phaseBtn(ph, myTurn, global, who) {
  const can = new Set(global.map(g => g[0])); const cur = PHASES.find(p => p[0] === ph) || PHASES[2]; const any = can.size > 0;
  const pop = G.phaseOpen ? `<div class="sph-pop" role="menu" aria-label="Phases du tour">${PHASES.map(([k, en, ab]) => { const go = PH_GO[k]; const ok = go && can.has(go); const on = k === ph;
    return `<button class="sph-it ${on ? 'on' : ''} ${ok ? 'go' : ''}" ${ok ? `data-g="${go}"` : 'disabled'} role="menuitem"><b>${ab}</b><span>${en}</span>${on ? '<i>en cours</i>' : ok ? '<i>aller ›</i>' : ''}</button>`; }).join('')}</div>` : '';
  return `<button class="sphb ${any ? 'live' : ''} ${myTurn ? '' : 'opp'}" data-g="phase" aria-label="Phase : ${cur[1]}${any ? ', toucher pour changer' : ''}" aria-expanded="${!!G.phaseOpen}"><b>${cur[2]}</b><small>${who || (G.spect ? esc(((myTurn ? G.myName : G.oppName) || '').toUpperCase().slice(0, 12)) : myTurn ? 'TON TOUR' : 'ADVERSE')}</small></button>${pop}`;
}
// qui doit décider maintenant : toi (aura bleue chez toi) ou l'adversaire (aura rouge chez lui)
function aura() { if (!G || G.done) return ''; if (G.ask && G.ask.player === G.me) return 'pri-me'; if (G.rask || G.aiDeciding || (G.mode === 'guest' && G.waitHost && G.duel.turnPlayer === G.me)) return 'pri-op'; return G.duel.turnPlayer === G.me ? 'pri-me' : 'pri-op'; }
// Master Duel : actions en boutons ronds juste au-dessus de la carte (le détail est dans le panneau de gauche)
function mdMenu(acts, code) {
  const lab = l => l.replace(/^[\ue001\ue000]\s*/, '');
  const many = acts.filter(a => a.fx).length > 1; // plusieurs effets : on montre le texte de chacun
  return `<div class="mdmenu ${many ? 'list' : ''}" role="menu" aria-label="Actions pour ${esc(nameOf(code))}">${acts.map((a, i) => many && a.fx ? `<button class="mdm-l fx" role="menuitem" data-a="${i}"><i>${sceau(a.label)}</i><span><b>${esc(lab(a.label))}</b><small>${esc(cut(a.sub || a.lab || 'Lis la carte pour le détail', 110))}</small></span></button>` : `<button class="mdm ${ton(a.label)}" role="menuitem" data-a="${i}" aria-label="${esc(lab(a.label))}"><i>${sceau(a.label)}</i><small>${esc(court(lab(a.label)))}</small></button>`).join('')}<button class="mdm x" role="menuitem" data-a="x" aria-label="Fermer"><i>${sceau('Fermer')}</i></button></div>`;
}
// Master Duel : écran « VS » au début du duel (un toucher le passe) ; la promesse se termine quand le plateau est bien visible : les cartes ne sont distribuées qu'ensuite
function vsIntro() {
  const card = c => +c || 0, op1 = du => PD.aiP(tagName(G.ai, du), '', 1);
  const v3 = PD.vs(G.tag ? [{ ...PD.meP(G.deckName, myTitle()), n: tagName(G.me, MYD()) }, PD.aiP(tagName(G.me, 1 - MYD()), '', -1), op1(0), op1(1)] : [{ ...PD.meP(G.deckName, myTitle()), n: G.myName || S.data.profile.pseudo || 'Toi' }, G.mode === 'ai' ? PD.aiP(G.oppName || 'IA', G.aiName, 1, card(G.aiCover)) : PD.himP({ pseudo: G.oppName, deck: G.aiName, avatar: G.oppAvatar }, 1, { av: G.oppAv, title: G.oppTitle })]); if (v3) return v3;
  const el = document.createElement('div'); el.className = 'mdvs'; el.setAttribute('role', 'status');
  const me = esc(G.tag ? tagName(G.me, 0) + ' & ' + tagName(G.me, 1) : G.myName || S.data.profile.pseudo || 'Toi'), op = esc(G.tag ? tagName(G.ai, 0) + ' & ' + tagName(G.ai, 1) : G.mode === 'ai' ? 'IA ' + LV[G.level] : G.oppName || 'Adversaire');
  el.innerHTML = `<div class="mdvs-s me"><div class="mdvs-av">${avatar(null, 64)}</div><b>${me}</b><small>LP ${G.duel.lp[G.me]}</small></div><div class="mdvs-x" aria-label="contre">VS</div><div class="mdvs-s op"><div class="mdvs-av">${G.oppAv || `<span class="medal" style="width:64px;height:64px;font-size:22px;background:radial-gradient(circle at 35% 30%,#f6c3c8,#a3323f 50%,#4a0f16)">IA</span>`}</div><b>${op}</b><small>LP ${G.duel.lp[G.ai]}</small></div>`;
  document.body.appendChild(el);
  return new Promise(res => {
    let gone = false; const out = () => { if (gone) return; gone = true; el.classList.add('out'); setTimeout(() => { el.remove(); setTimeout(res, 350); }, 320); };
    el.addEventListener('pointerdown', out); setTimeout(out, matchMedia('(prefers-reduced-motion:reduce)').matches ? 1200 : 1900);
  });
}
function placeMenu() {
  const root = document.getElementById('sim'); const mm = root?.querySelector('.mdmenu'); if (!mm || !G?.menu) return;
  const t = root.querySelector(`[data-k="${G.menu}"]`); if (!t) return; const r = t.getBoundingClientRect(), R = root.getBoundingClientRect(), w = mm.offsetWidth;
  mm.style.left = Math.max(w / 2 + 8, Math.min(R.width - w / 2 - 8, r.left + r.width / 2 - R.left)) + 'px'; mm.style.top = Math.max(mm.offsetHeight + 6, r.top - R.top - 6) + 'px';
}
function menuHtml() {
  const acts = actionsFor(G.ask)[G.menu] || []; const code = G.menuCode || acts[0]?.code; const c = S.cards.get(+code);
  if (land1()) return mdMenu(acts, code);
  return `<div class="smenu-pop" role="menu">${code ? `<div class="smenu-det"><button class="smenu-img" data-view="${code}" aria-label="Voir en grand"><img src="${img(code, true)}" data-yc="${code}" alt=""></button><div class="smenu-txt"><b>${esc(nameOf(code))}</b><small>${esc(c ? typeLine(c) : '')}${c?.atk != null ? ` · ATK ${c.atk}${c.def != null ? ' / DEF ' + c.def : ''}` : ''}</small><p>${esc(c?.desc || '')}</p></div></div>` : ''}<div class="smenu-acts">${acts.map((a, i) => a.sub || a.lab ? `<div class="act-fx"><p class="fxon">${esc(a.sub || a.lab)}</p><button class="pg sm" data-a="${i}">${esc(a.label)}</button></div>` : `<button class="pg sm" data-a="${i}">${esc(a.label)}</button>`).join('')}<button class="pg sm dark" data-a="x">Fermer</button></div></div>`;
}
// Interactions sur le plateau
document.addEventListener('click', async e => {
  const root = document.getElementById('sim'); if (!root || !G || !root.contains(e.target)) return;
  const pv = e.target.closest('[data-popv]'); if (pv) { viewCard(+pv.dataset.popv); return; }
  const nav = e.target.closest('[data-g]')?.dataset.g; // changer de terrain reste possible pendant un choix de zone (la zone peut être sur l'autre terrain)
  if (G.tag && /^(tv[01pn]|follow|hands)$/.test(nav || '')) { if (nav === 'follow') { G.follow = !G.follow; toast(G.follow ? '\ue013 Le terrain suit l’action' : 'Le terrain ne change plus tout seul'); if (G.follow) G.viewTurn = null; } else if (nav === 'hands') G.noHands = !G.noHands; else G.tv = nav === 'tv0' ? 0 : nav === 'tv1' ? 1 : 1 - (G.tv || 0); buzz(5); draw(); return; }
  if (G.pick) { const c = e.target.closest('[data-k]') || e.target.closest('[data-zone]')?.querySelector('.scd'); if (c && pickTap(c.dataset.k)) return; if (!e.target.closest('[data-g]')) { toast('Touche une des cartes qui brillent'); return; } }
  if (G.place) { const zc = e.target.closest('.sz.pickz'); if (zc) { const [pl, lo, se] = zc.dataset.zone.split(':').map(Number); document.querySelectorAll('.toast').forEach(x => x.remove()); const k0 = zc.dataset.zone, m = G.placeAsk;
      if (m.count > 1) { const had = G.placeSel.includes(k0); G.placeSel = had ? G.placeSel.filter(x => x !== k0) : [...G.placeSel, k0]; buzz(5); if (G.placeSel.length < m.count) { draw(); toast(placeText(m)); return; } }
      const ks = m.count > 1 ? G.placeSel : [k0]; G.place = G.placeAsk = null; G.placeSel = [];
      answer({ type: m.type === T().SELECT_DISFIELD ? RT().SELECT_DISFIELD : RT().SELECT_PLACE, places: ks.map(k => { const [player, location, sequence] = k.split(':').map(Number); return { player, location, sequence }; }) }); } else toast('Touche une des zones qui brillent'); return; }
  if (G.pop) { G.pop = null; root.querySelector('.spop')?.remove(); }
  if (G.det && !e.target.closest('.sdet, [data-k], [data-code], .mdmenu, [data-g], [data-zone], [data-pile]')) { G.det = null; draw(); } // toucher ailleurs ferme le détail
  if (G.phaseOpen && !e.target.closest('[data-g]')) { G.phaseOpen = false; draw(); }
  const g = e.target.closest('[data-g]'); const O = getO(); const r = RT();
  if (g) {
    const k = g.dataset.g;
    if (k === 'phase') { G.phaseOpen = !G.phaseOpen; buzz(5); draw(); return; }
    G.phaseOpen = false;
    if (k === 'menu') return duelMenu();
    if (k === 'detx') { G.det = null; draw(); return; }
    if (k === 'log') return showLog();
    if (k === 'emo') return emoPop(g);
    if (k === 'askm') { S.data.settings ||= {}; S.data.settings.simAsk = (S.data.settings.simAsk || 'all') === 'all' ? 'opp' : 'all'; save(); toast(S.data.settings.simAsk === 'all' ? 'ON : on te propose de répondre dès que possible' : 'AUTO : on te propose de répondre quand l’adversaire agit'); draw(); return; }
    if (k === 'reset') return resetTraining();
    if (k === 'reopen' && G.ask) return openAsk(G.ask);
    if (/^tv[01pn]$/.test(k)) { G.tv = k === 'tv0' ? 0 : k === 'tv1' ? 1 : 1 - (G.tv || 0); buzz(5); draw(); return; }
    if (k === 'follow') { G.follow = !G.follow; toast(G.follow ? '\ue013 Le terrain suit l’action' : 'Le terrain ne change plus tout seul'); if (G.follow) G.viewTurn = null; draw(); return; }
    if (k === 'hands') { G.noHands = !G.noHands; draw(); return; }
    if (!G.ask) return;
    if (k === 'bp') answer({ type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.TO_BP, index: null });
    if (k === 'ep') answer(G.ask.type === T().SELECT_IDLECMD ? { type: r.SELECT_IDLECMD, action: O.SelectIdleCMDAction.TO_EP, index: null } : { type: r.SELECT_BATTLECMD, action: O.SelectBattleCMDAction.TO_EP, index: null });
    if (k === 'm2') answer({ type: r.SELECT_BATTLECMD, action: O.SelectBattleCMDAction.TO_M2, index: null });
    return;
  }
  const a = e.target.closest('[data-a]'); if (a) { if (a.dataset.a === 'x') { G.menu = null; draw(); return; } const act = actionsFor(G.ask)[G.menu]?.[+a.dataset.a]; G.menu = null; if (act) { G.det = null; answer(act.resp); } return; }
  const rdd = e.target.closest('.sdet [data-read]'); if (rdd) return readCard(+rdd.dataset.read);
  const v = e.target.closest('[data-view]'); if (v) return viewCard(+v.dataset.view);
  const pl = e.target.closest('[data-pile]'); if (pl) { const [p, loc] = pl.dataset.pile.split(':').map(Number); return pileSheet(p, loc, pl.dataset.own != null ? +pl.dataset.own : null); }
  const c = e.target.closest('[data-k]'); if (c) {
    const k = c.dataset.k; const has = actionsFor(G.ask)[k];
    // ta carte jouable : le premier toucher ouvre ses actions sans rien cacher, le second les ferme et montre le détail
    if (land1() && c.dataset.code) G.det = has && G.menu !== k ? null : +c.dataset.code;
    if (document.getElementById('mdask')?.pick?.(k)) return;
    if (has) { G.menu = G.menu === k ? null : k; G.menuCode = +c.dataset.code || null; draw(); buzz(5); }
    else if (land1() && c.dataset.code) draw();
    else if (c.dataset.code) viewCard(+c.dataset.code);
  }
});
// lire une carte sans fermer la question en cours (s'ouvre par-dessus)
function readCard(code) {
  const c = S.cards.get(+code); document.querySelector('.reader')?.remove();
  const ov = document.createElement('div'); ov.className = 'reader'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Lire la carte');
  ov.innerHTML = `<div class="reader-c"><img src="${img(code, true)}" data-yc="${code}" alt=""><div class="gt h2" style="margin:10px 0 2px">${esc(nameOf(code))}</div><div class="sb">${esc(c ? typeLine(c) : '')}${c && c.atk != null && /Monstre/.test(typeLine(c)) ? ' · ATK ' + c.atk + (c.def != null ? ' / DEF ' + c.def : '') : ''}</div>${c?.untr ? '<div class="nofr">Pas encore sortie en France · texte original</div>' : ''}<p class="sim-desc">${esc(c?.desc || '')}</p><button class="pg md" data-close data-sfx="ui_back">Fermer</button></div>`;
  ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-close]')) { ov.classList.add('out'); setTimeout(() => ov.remove(), 180); } });
  document.body.appendChild(ov); ov.querySelector('[data-close]').focus({ preventScroll: true });
}
// d'où vient la question : le maillon en résolution, sinon la carte désignée par l'indice du moteur, sinon la dernière activation
function askSource() {
  const solving = (G.chain || []).find(l => l.st === 'solving');
  const hc = G.selHint != null ? Number(BigInt(G.selHint) >> 20n) : 0;
  const code = solving?.code || (hc && S.cards.get(hc) ? hc : 0) || 0;
  const why0 = G.selHint != null ? frDesc(G.selHint) : '';
  if (!code) return why0 && !/^\d+$/.test(why0) ? `<div class="lab center" style="margin-bottom:6px">${esc(why0)}</div>` : '';
  const fx = solving?.code === code ? solving.fx : (G.ctx?.code === code ? G.ctx.fx : '');
  const why = G.selHint != null ? frDesc(G.selHint) : '';
  return `<div class="ask-src"><button class="ask-src-img" data-read="${code}" aria-label="Lire ${esc(nameOf(code))}"><img src="${img(code)}" alt=""></button><div class="ask-src-t"><span class="lab">CHOIX DEMANDÉ PAR L'EFFET DE</span><b>${esc(nameOf(code))}</b>${fx ? `<em>\ue001 ${esc(cut(fx, 140))}</em>` : ''}${why && !/^\d+$/.test(why) ? `<small>${esc(why)}</small>` : ''}</div></div>`;
}
const readBtn = code => `<span class="readb" role="button" tabindex="0" data-read="${code}" aria-label="Lire l’effet">Lire</span>`;
function viewCard(code) {
  const c = S.cards.get(+code);
  sheet(`<div class="sim-view"><img src="${img(code, true)}" data-yc="${code}" alt=""><div class="gt h2" style="margin:10px 0 2px">${esc(nameOf(code))}</div><div class="sb">${esc(c ? typeLine(c) : '')}</div><p class="sim-desc">${esc(c?.desc || '')}</p></div>`);
}
function pileSheet(p, loc, own = null) {
  const pa = Object.entries(actionsFor(G.ask?.player === G.me ? G.ask : null)).filter(([k]) => k.startsWith(p + ':' + loc + ':') && (own == null || ownerAt(p, loc, +k.split(':')[2]) === own));
  if (pa.length) { // cartes jouables depuis cette zone (Invocation Lien/Synchro/Xyz/Fusion, effets au cimetière…)
    const title = { [L().EXTRA]: 'Extra Deck', [L().GRAVE]: 'Cimetière', [L().REMOVED]: 'Cartes bannies', [L().DECK]: 'Deck' }[loc];
    const el = sheet(`<div class="gt h2 center" style="margin-bottom:4px">${title}</div><p class="sb center" style="margin:0 0 12px">Cartes que tu peux jouer maintenant</p><div class="pick-list">${pa.map(([k, list]) => list.map((a, i) => `<div class="pile-act"><button class="pick wide" data-view="${a.code}" aria-label="Lire ${esc(nameOf(a.code))}"><img src="${img(a.code)}" alt=""><span><b class="ell">${esc(nameOf(a.code))}</b>${a.fx ? `<small class="fxon">${esc(a.sub || a.lab || 'Effet activable')}</small>` : ''}<em class="readl">Toucher pour lire l’effet</em></span></button><button class="pg sm" data-pk="${k}" data-pi="${i}">${esc(a.label.replace('Invocation Spéciale', 'Invoquer'))}</button></div>`).join('')).join('')}</div>${loc !== L().DECK ? '<button class="lnk" data-all style="display:block;margin:12px auto 0">Voir toute la zone</button>' : ''}`);
    el.addEventListener('click', ev => {
      const b = ev.target.closest('[data-pk]'); if (b) { const a = actionsFor(G.ask)[b.dataset.pk]?.[+b.dataset.pi]; if (a) answer(a.resp); return; }
      const v = ev.target.closest('[data-view]'); if (v) return readCard(+v.dataset.view);
      if (ev.target.closest('[data-all]')) pileAll(p, loc, own);
    });
    return;
  }
  pileAll(p, loc, own);
}
function pileAll(p, loc, own = null) {
  const s = G.duel.side(p); const arr = loc === L().GRAVE ? s.grave : loc === L().REMOVED ? s.banished : loc === L().EXTRA ? s.extra : [];
  const arr2 = own != null && loc === L().EXTRA && !arr.some(c => c && c.owner === own) ? (G.xk?.[own] || []) : arr;
  const vis = arr2.filter(Boolean).filter(c => c.code).filter(c => own == null || c.owner === own).filter(c => p === G.me || loc !== L().EXTRA || (c.position & P().FACEUP));
  const who = own != null ? (own === G.me ? '' : ' de ' + tagName(own % 2, own >> 1)) : p === G.me ? '' : ' de ' + G.oppName;
  const title = { [L().GRAVE]: 'Cimetière', [L().REMOVED]: 'Cartes bannies', [L().EXTRA]: 'Extra Deck', [L().DECK]: 'Deck' }[loc] + who;
  if (loc === L().DECK && own != null) s.deck = G.dk?.[own] ?? '?';
  sheet(`<div class="gt h2 center" style="margin-bottom:10px">${title}</div>${loc === L().DECK ? `<p class="center sb">${s.deck} cartes, face cachée</p>` : vis.length ? `<div class="pick-grid">${vis.map(c => `<button class="pick" data-view="${c.code}"><img src="${img(c.code)}" alt=""><span class="ell">${esc(nameOf(c.code))}</span></button>`).join('')}</div>` : '<div class="empty">Vide</div>'}`, el => el.addEventListener('click', ev => { const b = ev.target.closest('[data-view]'); if (b) viewCard(+b.dataset.view); }));
}

/* ---------- Questions du moteur ---------- */
const RACE = ['Guerrier', 'Magicien', 'Elfe', 'Démon', 'Zombie', 'Machine', 'Aqua', 'Pyro', 'Rocher', 'Bête Ailée', 'Plante', 'Insecte', 'Tonnerre', 'Dragon', 'Bête', 'Bête-Guerrier', 'Dinosaure', 'Poisson', 'Serpent de Mer', 'Reptile', 'Psychique', 'Bête Divine', 'Créateur', 'Wyrm', 'Cyberse', 'Illusion'];
const ATTR = ['Terre', 'Eau', 'Feu', 'Vent', 'Lumière', 'Ténèbres', 'Divin'];
const locFr = l => ({ 1: 'Deck', 2: 'Main', 4: 'Terrain', 8: 'Terrain', 16: 'Cimetière', 32: 'Bannie', 64: 'Extra Deck', 128: 'Matériel' }[l] || '');
// une question n'arrive qu'une fois les animations finies : on voit d'abord ce qui vient de se passer (pioche, activation…)
function openAsk(m, tries = 0) {
  if (busy() && tries < 80) { const g = G; setTimeout(() => { if (G === g && G.ask === m) openAsk(m, tries + 1); }, 80); return; }
  askNow(m);
}
function askNow(m, list) {
  if (G.backing) { if (m.type === T().SELECT_UNSELECT_CARD && stepBack(m)) return; G.backing = false; }
  if (!list && boardPick(m)) return;
  const t = T(), r = RT(); const lastHint = G.duel.lastHint;
  if (m.type === t.SELECT_IDLECMD || m.type === t.SELECT_BATTLECMD) return; // le plateau suffit
  if (land1() && dirAsk(m)) return directAsk(m);
  if (land1() && (m.type === t.SELECT_CHAIN || m.type === t.SELECT_EFFECTYN || m.type === t.SELECT_YESNO)) return mdAsk(m);
  if (m.type === t.SELECT_CHAIN) {
    const solo = G.tag && G.mode !== 'ai';
    const opts = chainList(m).map(({ c, i }) => `<div class="pick-w wide">${readBtn(c.code)}<button class="pick wide" data-i="${i}"><img src="${img(c.code)}" alt=""><span><b class="ell">${esc(nameOf(c.code))}</b><small>${fxOn(c.description, c.code)}</small></span></button></div>`).join('');
    const cx = G.ctx || { text: G.log[G.log.length - 1] || '' }; const cd = cx.code ? S.cards.get(+cx.code) : null;
    const head = cx.code ? `<div class="ctx ${cx.who === 'opp' ? 'opp' : ''}"><button class="ctx-img" data-view="${cx.code}" aria-label="Voir la carte"><img src="${img(cx.code, true)}" data-yc="${cx.code}" alt=""></button><div class="ctx-t"><span class="lab">${cx.who === 'opp' ? 'L’ADVERSAIRE AGIT' : 'TU AS JOUÉ'}</span><b>${esc(cx.who === 'opp' && cx.tg?.length ? cx.text.replace(' active ', ' tente d’activer ') : cx.text)}</b>${cx.fx ? `<em class="ctx-fx">\ue001 ${esc(cx.fx)}</em>` : ''}${cx.tg?.length ? `<em class="ctx-tg ${cx.tg.some(x => x.mine) ? 'mine' : ''}">\ue009 Sur ${cx.tg.map(x => (x.mine ? 'ton ' : 'son ') + '« ' + esc(x.name) + ' »').join(', ')}</em>` : ''}${cd?.desc ? `<p>${esc(cd.desc)}</p>` : ''}</div></div>` : `<div class="gt h2 center" style="margin:4px 0">${esc(cx.text)}</div>`;
    const oppAct = cx.who === 'opp'; const chainN = (G.chain || []).length;
    const title = oppAct ? 'Ton adversaire active un effet.<br>Souhaites-tu répondre ?' : chainN ? 'Tu peux enchaîner un effet' : 'Tu peux activer un effet maintenant';
    return askSheet(`<div class="gt h2 center ask-q">${title}</div>${chainN ? `<div class="lab center" style="margin:2px 0 8px">CHAÎNE EN COURS · ${chainN} MAILLON${chainN > 1 ? 'S' : ''} — TA RÉPONSE SERA LE MAILLON ${chainN + 1}</div>` : ''}${head}<p class="sb center" style="margin:8px 0 10px">Seules les réponses autorisées par les règles sont proposées :</p><div class="pick-list">${opts}</div>${m.forced ? '' : `<button class="pg md dark" data-pass style="margin-top:10px">${solo ? 'Laisser passer' : 'Ne pas répondre'}</button>`}`,
      el => el.addEventListener('click', e => { const rd = e.target.closest('[data-read]'); if (rd) { e.stopPropagation(); return readCard(+rd.dataset.read); } const v = e.target.closest('[data-view]'); if (v) return readCard(+v.dataset.view); const b = e.target.closest('[data-i]'); if (b) answer({ type: r.SELECT_CHAIN, index: +b.dataset.i }); if (e.target.closest('[data-pass]')) answer({ type: r.SELECT_CHAIN, index: null }); }), !m.forced);
  }
  if (m.type === t.SELECT_EFFECTYN || m.type === t.SELECT_YESNO) {
    const code = m.code || Number(BigInt(m.description || 0) >> 20n); const q = frDesc(m.description); const fxq = fxText(m.description, code, m.location);
    return askSheet(`${code ? `<div class="center"><img class="ask-img" src="${img(code)}" alt=""></div><div class="gt h2 center" style="margin:8px 0 2px">${esc(nameOf(code))}</div>${S.cards.get(+code)?.untr ? '<div class="nofr center">Pas encore sortie en France · texte original</div>' : ''}${fxq ? `<div class="ctx-fx big">\ue001 Effet proposé :<br><span class="fxon">${esc(fxq)}</span></div><details class="ask-more"><summary>Texte complet de la carte</summary><p class="ask-desc">${esc(S.cards.get(+code)?.desc || '')}</p></details>` : `<div class="ctx-fx big ask-scroll">\ue001 Effet de la carte :<br>${esc(S.cards.get(+code)?.desc || '')}</div>`}` : ''}<p class="center" style="margin:6px 0 14px">${esc(q || (m.type === t.SELECT_EFFECTYN ? 'Activer cet effet ?' : 'Confirmer ?'))}</p><div class="row" style="gap:10px"><button class="pg md grow" data-y="1">Oui</button><button class="pg md dark grow" data-y="0">Non</button></div>`,
      el => el.addEventListener('click', e => { const b = e.target.closest('[data-y]'); if (b) answer({ type: m.type === t.SELECT_EFFECTYN ? r.SELECT_EFFECTYN : r.SELECT_YESNO, yes: b.dataset.y === '1' }); }));
  }
  if (m.type === t.SELECT_OPTION) {
    const oc = Number(BigInt(m.options[0] || 0) >> 20n) || G.lastChain || 0; const desc = oc ? S.cards.get(oc)?.desc : '';
    const lab = (o, i) => frDesc(o) || optFr(o, oc) || trOpt(descText(o)) || descText(o) || 'Choix ' + (i + 1);
    return askSheet(`${oc ? `<div class="ctx"><button class="ctx-img" data-view="${oc}" aria-label="Voir la carte"><img src="${img(oc, true)}" data-yc="${oc}" alt=""></button><div class="ctx-t"><span class="lab">EFFET EN COURS</span><b>${esc(nameOf(oc))}</b>${desc ? `<p>${esc(desc)}</p>` : ''}</div></div>` : ''}<div class="gt h2 center" style="margin:10px 0 12px;font-size:17px">Quel effet appliquer ?</div><div class="col">${m.options.map((o, i) => `<button class="pg md dark" data-o="${i}">${esc(lab(o, i))}</button>`).join('')}</div>`,
      el => el.addEventListener('click', e => { const v = e.target.closest('[data-view]'); if (v) return viewCard(+v.dataset.view); const b = e.target.closest('[data-o]'); if (b) answer({ type: r.SELECT_OPTION, index: +b.dataset.o }); }));
  }
  if (m.type === t.SELECT_POSITION) {
    const P2 = P(); const ps = [[P2.FACEUP_ATTACK, 'Attaque'], [P2.FACEDOWN_ATTACK, 'Attaque face cachée'], [P2.FACEUP_DEFENSE, 'Défense'], [P2.FACEDOWN_DEFENSE, 'Défense face cachée']].filter(([v]) => m.positions & v);
    return askSheet(`<div class="center"><img class="ask-img" src="${img(m.code)}" alt=""></div><div class="gt h2 center" style="margin:8px 0 12px">Position de ${esc(nameOf(m.code))}</div><div class="col">${ps.map(([v, l]) => `<button class="pg md ${v === P2.FACEUP_ATTACK ? '' : 'dark'}" data-p="${v}">${l}</button>`).join('')}</div>`, el => el.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) answer({ type: r.SELECT_POSITION, position: +b.dataset.p }); }));
  }
  if (m.type === t.SELECT_PLACE || m.type === t.SELECT_DISFIELD) { G.det = G.pop = null; G.place = freePlaces(m).map(x => key(x.player, x.location, x.sequence)); G.placeAsk = m; G.placeSel = []; draw(); toast(placeText(m)); return; }
  if (m.type === t.SORT_CARD || m.type === t.SORT_CHAIN) return sortCards(m);
  if (m.type === t.SELECT_COUNTER) return pickCounters(m);
  if (m.type === t.SELECT_CARD || m.type === t.SELECT_TRIBUTE || m.type === t.SELECT_SUM) return pickCards(m);
  if (m.type === t.SELECT_UNSELECT_CARD) {
    m = maskAsk(m, G.me);
    const list = [...cardGroups(m.select_cards).map(g => ({ c: g.c, i: g.ids[0], n: g.ids.length, on: false })), ...cardGroups(m.unselect_cards, (c, i) => i + m.select_cards.length).map(g => ({ c: g.c, i: g.ids[0], n: g.ids.length, on: true }))];
    return askSheet(`${askSource()}<div class="gt h2 center" style="margin-bottom:4px">Choisis des cartes</div><p class="sb center" style="margin:0 0 10px">${m.min === m.max ? m.min : m.min + ' à ' + m.max} carte(s) · touche pour ajouter ou retirer</p><div class="pick-grid">${list.map(x => `<div class="pick-w"><button class="pick ${x.on ? 'on' : ''}" data-i="${x.i}">${x.n > 1 ? `<em class="pk-n">×${x.n}</em>` : ''}<img src="${img(x.c.code)}" alt=""><span class="ell">${esc(nameOf(x.c.code))}</span><small>${locFr(x.c.location)}</small></button>${readBtn(x.c.code)}</div>`).join('')}</div>${m.can_finish ? '<button class="pg md" data-fin style="margin-top:10px">Valider</button>' : ''}${m.can_cancel ? '<button class="lnk" data-cancel style="display:block;margin:10px auto 0">Annuler</button>' : ''}`,
      el => el.addEventListener('click', e => { const rd = e.target.closest('[data-read]'); if (rd) { e.stopPropagation(); return readCard(+rd.dataset.read); } const b = e.target.closest('[data-i]'); if (b) answer({ type: r.SELECT_UNSELECT_CARD, index: +b.dataset.i }); if (e.target.closest('[data-fin]') || e.target.closest('[data-cancel]')) answer({ type: r.SELECT_UNSELECT_CARD, index: null }); }));
  }
  if (m.type === t.ANNOUNCE_RACE || m.type === t.ANNOUNCE_ATTRIB) {
    const names = m.type === t.ANNOUNCE_RACE ? RACE : ATTR; const av = []; for (let b = 0; b < names.length; b++) if (Number(m.available) & (1 << b)) av.push([(1 << b) >>> 0, names[b]]); let chosen = [];
    return askSheet(`<div class="gt h2 center" style="margin-bottom:10px">Déclare ${m.count > 1 ? m.count + ' ' : 'un'} ${m.type === t.ANNOUNCE_RACE ? 'Type' : 'Attribut'}</div><div class="chips-w">${av.map(([v, n]) => `<button class="chip" data-v="${v}">${n}</button>`).join('')}</div><button class="pg md" data-ok style="margin-top:12px">Valider</button>`,
      el => el.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { const v = +b.dataset.v; chosen = chosen.includes(v) ? chosen.filter(x => x !== v) : [...chosen, v].slice(-m.count); el.querySelectorAll('[data-v]').forEach(x => x.classList.toggle('on', chosen.includes(+x.dataset.v))); } if (e.target.closest('[data-ok]') && chosen.length === m.count) answer(m.type === t.ANNOUNCE_RACE ? { type: r.ANNOUNCE_RACE, races: chosen.map(v => BigInt(v)) } : { type: r.ANNOUNCE_ATTRIB, attributes: chosen }); }));
  }
  if (m.type === t.ANNOUNCE_NUMBER) return askSheet(`<div class="gt h2 center" style="margin-bottom:10px">Déclare un nombre</div><div class="chips-w">${m.options.map((o, i) => `<button class="chip" data-n="${i}">${Number(o)}</button>`).join('')}</div>`, el => el.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) answer({ type: r.ANNOUNCE_NUMBER, value: +b.dataset.n }); }));
  if (m.type === t.ANNOUNCE_CARD) {
    return askSheet(`<div class="gt h2 center" style="margin-bottom:10px">Déclare le nom d’une carte</div><div class="pn srch"><input class="inp" id="anq" placeholder="Nom de la carte (FR ou EN)" autocomplete="off"><button class="pg sm" data-s>Chercher</button></div><div id="anr" class="pick-list" style="margin-top:8px"></div>`,
      el => { const ok = declarable(m.opcodes); const run = () => { const q = el.querySelector('#anq').value.trim().toLowerCase(); if (q.length < 2 && ok.length > 60) return; const res = ok.filter(id => (S.cards.get(id)?.name || '').toLowerCase().includes(q) || enName(id).toLowerCase().includes(q)); el.querySelector('#anr').innerHTML = res.slice(0, 60).map(id => `<button class="pick wide" data-c="${id}"><img src="${img(id)}" alt=""><span><b class="ell">${esc(nameOf(id))}</b></span></button>`).join('') || '<div class="empty">Aucune carte autorisée par cet effet ne porte ce nom.</div>'; }; if (ok.length <= 60) run();
        el.querySelector('[data-s]').onclick = run; el.querySelector('#anq').onkeydown = e => { if (e.key === 'Enter') run(); };
        el.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) answer({ type: r.ANNOUNCE_CARD, card: +b.dataset.c }); }); });
  }
  if (m.type === t.ROCK_PAPER_SCISSORS) return askSheet(`<div class="gt h2 center" style="margin-bottom:12px">Pierre, feuille, ciseaux</div><div class="row" style="gap:8px">${[[1, '\ue03f Ciseaux'], [2, '\ue040 Pierre'], [3, '\ue03e Feuille']].map(([v, l]) => `<button class="pg md grow dark" data-r="${v}">${l}</button>`).join('')}</div>`, el => el.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) answer({ type: r.ROCK_PAPER_SCISSORS, value: +b.dataset.r }); }));
  answer(safe(m)); // question inconnue : réponse par défaut
}
// le moteur propose l'attaque directe OU un monstre : le choix se fait sur le plateau (points de vie adverses, ou « Choisir un monstre »)
function directAsk(m) {
  G.aim = { from: G.duel.aim, to: [] }; draw(); document.getElementById('pickbar')?.remove(); const el = document.createElement('div'); el.id = 'pickbar'; el.className = 'pkb pkb-attaque'; const go = yes => { el.remove(); document.querySelector('#sim .slp.o')?.classList.remove('pk-lp'); answer({ type: RT().SELECT_YESNO, yes }); };
  el.innerHTML = '<b>Tu peux attaquer directement</b><button data-d class="pko">\ue000 Attaque directe</button><button data-m>Choisir un monstre</button>'; document.body.appendChild(el); el.onclick = e => { if (e.target.closest('[data-d]')) go(true); else if (e.target.closest('[data-m]')) go(false); }; const lp = document.querySelector('#sim .slp.o'); if (lp) { lp.classList.add('pk-lp'); lp.onclick = () => go(true); }
}
// Master Duel : « L'effet de X est activé. Voulez-vous chaîner… ? » en bas de l'écran, le plateau reste visible
function mdAsk(m) {
  const t = T(), r = RT(); document.getElementById('mdask')?.remove();
  const ch = m.type === t.SELECT_CHAIN, yn = m.type === t.SELECT_YESNO;
  const list = ch ? chainList(m) : [{ c: { code: m.code || Number(BigInt(m.description || 0) >> 20n), description: m.description, controller: m.controller, location: m.location || 0, sequence: m.sequence }, i: 0 }];
  if (!list.length) return;
  const cx = G.ctx || {}; const last = (G.chain || []).at(-1); const multi = list.length > 1;
  const q = ch ? (last ? `L’effet de « <em>${esc(nameOf(last.code))}</em> » est activé.<br>Voulez-vous <span class="b">chaîner</span> une autre carte ou un autre effet ?` : cx.who === 'opp' && cx.text ? `${esc(cx.text)}.<br>Voulez-vous activer une carte ou un effet ?` : 'Voulez-vous activer une carte ou un effet ?')
    : esc(frDesc(m.description) || (m.type === t.SELECT_EFFECTYN ? `Activer l’effet de « ${nameOf(list[0].c.code)} » ?` : list[0].c.code ? `« ${nameOf(list[0].c.code)} » te demande :` : 'Confirmer ?'));
  const kOf = c => c.location ? key(c.controller, c.location, c.sequence) : null;
  const where = c => { if (!c.location) return ''; const o = G.tag ? ownerAt(c.controller, c.location, c.sequence) : null; const ally = o != null && o !== G.me + 2 * MYD(); return ' · ' + (c.location === L().HAND ? (ally ? 'main' : 'dans ta main') : locFr(c.location)) + (ally ? ' de ton coéquipier' : ''); };
  let sel = multi ? -1 : 0; // plusieurs effets possibles : rien n'est choisi d'avance
  const row = (it, n) => { const c = it.c, d = S.cards.get(+c.code), same = list.filter(x => x.c.code === c.code && kOf(x.c) === kOf(c));
    const body = `<b>${esc(nameOf(c.code))}</b><i>${d ? '[' + esc(typeLine(d)) + ']' : ''}${where(c)}</i>${multi ? '' : `<u>${yn ? 'CHOIX PROPOSÉ' : 'EFFET ACTIVABLE'}</u>`}${same.length > 1 ? `<u>EFFET ${same.indexOf(it) + 1} SUR ${same.length}</u>` : ''}<p>${fxOn(c.description, c.code, ch ? 0 : c.location)}</p>${!multi && c.code && !fxText(c.description, c.code, ch ? 0 : c.location) && d?.desc ? `<p class="fxall">${esc(d.desc)}</p>` : ''}`;
    const th = `<button class="mdth" data-read="${c.code}" aria-label="Lire « ${esc(nameOf(c.code))} » en grand"><img src="${img(c.code)}" alt="">${d?.level && !/link/.test(d.frameType || '') ? `<span class="lv">\ue00a${d.level}</span>` : ''}</button>`;
    return `<div class="mdrow ${sel === n ? 'on' : ''}">${c.code ? th : ''}${multi ? `<button class="mdtx" data-s="${n}" aria-pressed="${sel === n}">${body}</button><span class="ck" aria-hidden="true">${sel === n ? '\ue007' : ''}</span>` : `<div class="mdtx">${body}</div>`}</div>`; };
  const el = document.createElement('div'); el.id = 'mdask'; el.className = 'mdask' + (multi ? ' multi' : '') + (list.some(x => x.c.location && x.c.controller === G.me) ? ' top' : ''); // en haut : mes cartes surlignées restent visibles el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Répondre');
  el.innerHTML = `<i class="mdlt me" aria-hidden="true"></i><div class="mdpan"><button class="mdfold" data-fold aria-label="Réduire ou ouvrir la fenêtre">▾</button><div class="mdq">${q}</div>${multi ? `<div class="mdn">${list.length} EFFETS POSSIBLES · TOUCHE CELUI QUE TU VEUX</div>` : ''}<div class="mdbody"></div><div class="mdbt">${ch && m.forced ? '' : `<button class="mdno" data-pass><span>${yn ? 'NON' : 'ANNULER'}</span></button>`}<button class="mdyes" data-go>${yn ? 'OUI' : 'ACTIVER L’EFFET'}</button></div></div>`;
  const body = el.querySelector('.mdbody'), go = el.querySelector('[data-go]');
  // la carte choisie est mise en avant sur le plateau et dans le détail à gauche
  const show = first => {
    const y = body.scrollTop; body.innerHTML = list.map(row).join(''); body.scrollTop = y; body.children[Math.max(sel, 0)]?.scrollIntoView({ block: 'nearest' }); go.disabled = sel < 0;
    const c = list[sel]?.c; G.askSel = { m, k: c && kOf(c), code: c?.code, sub: c && fxText(c.description, c.code, ch ? 0 : c.location) };
    if (c?.code) { G.det = +c.code; if (!first) G.pop = null; } draw();
  };
  el.pick = k => { const n = list.findIndex(x => kOf(x.c) === k); if (n < 0 || !multi) return false; if (kOf(list[sel]?.c || {}) !== k) sel = n; show(); return true; };
  el.addEventListener('click', e => {
    const rd = e.target.closest('[data-read]'); if (rd) return readCard(+rd.dataset.read);
    if (e.target.closest('[data-fold]')) { el.classList.toggle('min'); return; }
    const c = e.target.closest('[data-s]'); if (c) { sel = +c.dataset.s; show(); buzz(5); return; }
    if (e.target.closest('[data-go]')) { if (sel < 0) return; return answer(ch ? { type: r.SELECT_CHAIN, index: list[sel].i } : { type: m.type === t.SELECT_EFFECTYN ? r.SELECT_EFFECTYN : r.SELECT_YESNO, yes: true }); }
    if (e.target.closest('[data-pass]')) return answer(ch ? { type: r.SELECT_CHAIN, index: null } : { type: m.type === t.SELECT_EFFECTYN ? r.SELECT_EFFECTYN : r.SELECT_YESNO, yes: false });
  });
  document.body.appendChild(el); show(true); return el;
}
function askSheet(html, onMount) { const el = sheet(`<div class="ask">${html}</div>`, null, true); if (land1()) document.getElementById('sheet')?.classList.add('mdsel'); if (onMount) onMount(el); return el; }
// Master Duel : les exemplaires identiques (même carte, même endroit hors terrain) ne forment qu'une vignette « ×3 »
// une carte face verso de l'adversaire sur le terrain ne doit jamais être montrée dans une liste de choix (ex. cible d'attaque)
const fdAt = c => { const l = L(); if (!c || c.position != null && !(c.location === l.MZONE || c.location === l.SZONE)) return false; const x = c.location === l.MZONE ? G.duel.side(c.controller)?.m?.[c.sequence] : c.location === l.SZONE ? G.duel.side(c.controller)?.s?.[c.sequence] : null; return !!(((c.position ?? x?.position) || 0) & P().FACEDOWN); };
const hiddenFor = (c, p) => { const l = L(); return !!c && c.controller !== p && (c.location === l.MZONE || c.location === l.SZONE) && fdAt(c); };
function maskAsk(m, p) { const fix = a => Array.isArray(a) ? a.map(c => hiddenFor(c, p) ? { ...c, code: 0, hidden: true } : c) : a; return { ...m, selects: fix(m.selects), select_cards: fix(m.select_cards), unselect_cards: fix(m.unselect_cards), selects_must: fix(m.selects_must) }; }
const pickFace = c => c.hidden ? '<span class="pk-back" aria-hidden="true"></span><span class="ell">Face verso</span>' : `<img src="${img(c.code)}" alt=""><span class="ell">${esc(nameOf(c.code))}</span>`;
function cardGroups(list, idx = (c, i) => i) {
  const l = L(), G2 = [], byKey = {};
  list.forEach((c, i) => { const loose = [l.DECK, l.HAND, l.GRAVE, l.REMOVED, l.EXTRA].includes(c.location) && !c.must;
    const k = loose ? [c.code, c.controller, c.location, G.tag ? ownerAt(c.controller, c.location, c.sequence) : ''].join('|') : 'u' + i;
    if (byKey[k]) byKey[k].ids.push(idx(c, i)); else { byKey[k] = { c, ids: [idx(c, i)] }; G2.push(byKey[k]); } });
  return G2;
}
const placeText = m => { const n = freePlaces(m).length, dis = m.type === T().SELECT_DISFIELD, left = m.count - (G.placeSel?.length || 0);
  return m.count > 1 ? `Touche encore ${left} zone${left > 1 ? 's' : ''}` : n === 1 ? 'Une seule zone autorisée ici : touche-la' : dis ? 'Touche la zone à choisir' : 'Touche la zone où poser la carte'; };
// ordre choisi par le joueur : effets qui se déclenchent ensemble, ou cartes à remettre sur / sous le Deck
function sortCards(m) {
  const chain = m.type === T().SORT_CHAIN; let ord = [];
  const el = askSheet(`<div class="gt h2 center" style="margin-bottom:4px">${chain ? 'Dans quel ordre activer ces effets ?' : 'Dans quel ordre ranger ces cartes ?'}</div><p class="sb center" style="margin:0 0 10px">${chain ? 'La première touchée est le maillon 1 (elle se résout en dernier)' : 'La première touchée sera au-dessus'}</p><div class="pick-grid">${m.cards.map((c, i) => `<div class="pick-w"><button class="pick" data-i="${i}">${pickFace(c)}<em class="pk-n" hidden></em></button></div>`).join('')}</div><button class="pg md off" data-ok aria-disabled="true" style="margin-top:10px">Valider</button>`);
  el.addEventListener('click', e => { const b = e.target.closest('[data-i]');
    if (b) { const i = +b.dataset.i; ord = ord.includes(i) ? ord.filter(x => x !== i) : [...ord, i];
      if (ord.length === m.cards.length - 1) ord.push(m.cards.findIndex((_, x) => !ord.includes(x)));
      el.querySelectorAll('[data-i]').forEach(x => { const n = ord.indexOf(+x.dataset.i); x.classList.toggle('on', n >= 0); const k = x.querySelector('.pk-n'); k.hidden = n < 0; k.textContent = n + 1; });
      const ok = el.querySelector('[data-ok]'), off = ord.length < m.cards.length; ok.classList.toggle('off', off); ok.setAttribute('aria-disabled', off); }
    if (e.target.closest('[data-ok]') && ord.length === m.cards.length) answer({ type: RT().SORT_CARD, order: m.cards.map((_, i) => ord.indexOf(i)) }); });
}
// retirer des compteurs : sur quelles cartes
function pickCounters(m) {
  const n = m.cards.map(() => 0), sum = () => n.reduce((a, b) => a + b, 0);
  const el = askSheet(`<div class="gt h2 center" style="margin-bottom:4px">Retire ${m.count} compteur${m.count > 1 ? 's' : ''}</div><p class="sb center" style="margin:0 0 10px">Touche une carte pour lui en retirer un</p><div class="pick-grid">${m.cards.map((c, i) => `<div class="pick-w"><button class="pick" data-i="${i}">${pickFace(c)}<em class="pk-n">0/${c.count}</em></button></div>`).join('')}</div><button class="pg md off" data-ok aria-disabled="true" style="margin-top:10px">Valider</button>`);
  el.addEventListener('click', e => { const b = e.target.closest('[data-i]');
    if (b) { const i = +b.dataset.i; n[i] = n[i] < m.cards[i].count && sum() < m.count ? n[i] + 1 : 0; b.classList.toggle('on', n[i] > 0); b.querySelector('.pk-n').textContent = n[i] + '/' + m.cards[i].count;
      const ok = el.querySelector('[data-ok]'), off = sum() !== m.count; ok.classList.toggle('off', off); ok.setAttribute('aria-disabled', off); }
    if (e.target.closest('[data-ok]') && sum() === m.count) answer({ type: RT().SELECT_COUNTER, counters: n }); });
}
function pickCards(m) {
  m = maskAsk(m, G.me);
  const t = T(), r = RT(); const list = m.type === t.SELECT_SUM ? [...m.selects_must.map(c => ({ ...c, must: true })), ...m.selects] : m.selects;
  let chosen = m.type === t.SELECT_SUM ? m.selects_must.map((_, i) => i) : [];
  const groups = cardGroups(list), ml = m.selects_must?.length || 0, isSum = m.type === t.SELECT_SUM, good = () => isSum ? sumOk(m, chosen.filter(i => i >= ml).map(i => i - ml)) : chosen.length >= min;
  const min = m.type === t.SELECT_SUM ? 1 : m.min, max = m.type === t.SELECT_SUM ? list.length : m.max;
  if (m.type !== t.SELECT_SUM && min > 0 && list.length === min) chosen = list.map((_, i) => i); // pas de vrai choix : la carte est déjà prise, il reste à valider
  const hint = m.type === t.SELECT_TRIBUTE ? 'Choisis les monstres à Sacrifier' : m.type === t.SELECT_SUM ? `Choisis des cartes pour un total de ${m.amount}` : 'Choisis ' + (min === max ? min : min + ' à ' + max) + ' carte' + (max > 1 ? 's' : '');
  const el = askSheet(`${askSource()}<div class="gt h2 center" style="margin-bottom:4px">${hint}</div><p class="sb center" style="margin:0 0 10px" id="pkc">0 / ${max}</p><div class="pick-grid">${groups.map((g, gi) => { const c = g.c, i = g.ids[0]; return `<div class="pick-w"><button class="pick ${g.ids.some(x => chosen.includes(x)) ? 'on' : ''}" data-gp="${gi}" data-i="${i}" ${c.must ? 'disabled' : ''}>${g.ids.length > 1 ? `<em class="pk-n">×${g.ids.length}</em>` : ''}${pickFace(c)}<small>${G.tag ? (o => o != null ? esc(tagName(c.controller, o >> 1)) + ' · ' : '')(ownerAt(c.controller, c.location, c.sequence)) : c.controller === G.me ? '' : 'Adv. · '}${locFr(c.location)}</small></button>${c.hidden ? '' : readBtn(c.code)}</div>`; }).join('')}</div><button class="pg md" data-ok style="margin-top:10px">Valider</button>${m.can_cancel ? '<button class="lnk" data-cancel style="display:block;margin:10px auto 0">Annuler</button>' : ''}`);
  const upd = () => { el.querySelectorAll('[data-gp]').forEach(b => { const g = groups[+b.dataset.gp], k = g.ids.filter(x => chosen.includes(x)).length; b.classList.toggle('on', k > 0); const n = b.querySelector('.pk-n'); if (n) n.textContent = k ? k + '/' + g.ids.length : '×' + g.ids.length; }); el.querySelector('#pkc').textContent = chosen.length + ' / ' + max; const ok = el.querySelector('[data-ok]'); const off = !good(); ok.classList.toggle('off', off); ok.setAttribute('aria-disabled', off); ok.style.filter = off ? 'grayscale(.85) brightness(.55)' : 'none'; ok.textContent = isSum && off ? 'Il faut un total de ' + m.amount : chosen.length < min ? (min - chosen.length > 1 ? 'Touche encore ' + (min - chosen.length) + ' cartes' : 'Touche une carte') : 'Valider'; };
  upd();
  el.addEventListener('click', e => {
    const rd = e.target.closest('[data-read]'); if (rd) { e.stopPropagation(); return readCard(+rd.dataset.read); }
    const b = e.target.closest('[data-gp]'); if (b && !b.disabled) { const g = groups[+b.dataset.gp], free = g.ids.find(x => !chosen.includes(x)), took = g.ids.filter(x => chosen.includes(x));
      if (max === 1) chosen = took.length ? [] : [g.ids[0]];
      else if (free != null && chosen.length < max) chosen = [...chosen, free];
      else if (took.length) chosen = chosen.filter(x => x !== took[took.length - 1]);
      upd(); return; }
    if (e.target.closest('[data-ok]') && good()) answer({ type: m.type === t.SELECT_TRIBUTE ? r.SELECT_TRIBUTE : isSum ? r.SELECT_SUM : r.SELECT_CARD, indicies: isSum ? chosen.filter(i => i >= ml).map(i => i - ml) : chosen });
    if (e.target.closest('[data-cancel]')) answer({ type: m.type === t.SELECT_TRIBUTE ? r.SELECT_TRIBUTE : r.SELECT_CARD, indicies: null });
  });
}

/* ---------- Menu, fin de partie ---------- */
// Journal de partie : de quoi rejouer la partie à l'identique (graine, decks, toutes les réponses données au moteur)
export async function startReplay(rec) {
  if (!rec?.opts?.decks || !Array.isArray(rec.history)) return toast('Fichier de partie illisible');
  rec = JSON.parse(JSON.stringify(rec), (k, v) => v && typeof v === 'object' && '$big' in v ? BigInt(v.$big) : v); // nombres géants gardés en texte
  await loadAll(); const opts = { ...rec.opts, field: rec.opts.field || undefined };
  const codes = [...new Set(JSON.stringify(opts.decks).match(/\d{3,}/g).map(Number))]; await ensure(codes).catch(() => {}); await refreshEnglish(codes);
  const duel = new Duel(opts); const N = rec.names || []; const me = rec.me ?? 0, ai = 1 - me;
  if (rec.tag) {
    const set = x => new Set([...x.main, ...x.extra]); const n = x => x.main.filter(hasCard).length - 5; const D = opts.decks;
    G = { mode: 'ai', tag: true, oppName: 'Équipe adverse', myDu: rec.myDu || 0, mateName: N[me]?.[1 - (rec.myDu || 0)] || 'Coéquipier', oppNames: N[ai] || ['2A', '2B'], myName: N[me]?.[rec.myDu || 0], duel, me, ai, level: rec.level || 'novice', deckName: '', aiName: '', log: [], ask: null, prev: {}, done: false, thinking: false,
      tv: 0, follow: true, xk: { [me]: xkOf(D[me][0], me), [me + 2]: xkOf(D[me][1], me + 2), [ai]: xkOf(D[ai][0], ai), [ai + 2]: xkOf(D[ai][1], ai + 2) }, codes: { [me]: [set(D[me][0]), set(D[me][1])], [ai]: [set(D[ai][0]), set(D[ai][1])] }, dk: { [me]: n(D[me][0]), [me + 2]: n(D[me][1]), [ai]: n(D[ai][0]), [ai + 2]: n(D[ai][1]) } };
  } else G = { mode: 'ai', duel, me, ai, level: rec.level || 'novice', myName: N[0] || 'Moi', oppName: N[1] || 'Adversaire', deckName: '', aiName: '', log: [], ask: null, prev: {}, done: false, thinking: false };
  G.watch = true; G.replay = { h: rec.history, i: 0, src: rec };
  go('#/simplay');
}
// liste des parties gardées (et import d'un fichier .json)
export function replaysSheet() {
  const L = S.data.replays || []; const dt = r => new Date(r.date).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const who = r => r.tag ? (r.names?.[r.me] || []).join(' & ') + ' contre ' + (r.names?.[1 - r.me] || []).join(' & ') : (r.names || []).join(' contre ');
  const el = sheet(`<div class="gt h2 center" style="margin-bottom:10px">Revoir une partie</div>
    ${L.length ? L.map((r, i) => `<button class="pn" data-rp="${i}" style="display:block;width:100%;text-align:left;margin-bottom:8px;padding:10px 12px"><div class="gt" style="font-size:14px">${r.win == null ? '' : r.win ? '\ue008 ' : '\ue039 '}${esc(who(r))}</div><div class="sb">${dt(r)} · ${r.tag ? '2 contre 2' : '1 contre 1'} · ${r.turn} tours</div></button>`).join('') : '<p class="sb center">Tes 10 dernières parties terminées apparaîtront ici.</p>'}
    <button class="pg md dark" data-rpb style="margin-top:8px;width:100%">\ue03a Ouvrir un fichier de partie</button><input type="file" accept=".json,application/json" hidden data-rpf>`);
  el.querySelector('[data-rpb]').onclick = () => el.querySelector('[data-rpf]').click();
  el.querySelectorAll('[data-rp]').forEach(b => b.onclick = () => { closeSheet(); startReplay(L[+b.dataset.rp]); });
  el.querySelector('[data-rpf]').onchange = async e => { const f = e.target.files?.[0]; if (!f) return; try { const rec = JSON.parse(await f.text(), (k, v) => v && typeof v === 'object' && '$big' in v ? BigInt(v.$big) : v); closeSheet(); startReplay(rec); } catch (er) { toast('Fichier de partie illisible'); } };
}
function gameRecord() {
  const big = (k, v) => typeof v === 'bigint' ? { $big: v.toString() } : v;
  const d = G.duel, o = d.opts;
  return JSON.parse(JSON.stringify({ format: 'versus-partie', v: 1, date: new Date().toISOString(), app: document.querySelector('script[src*="app.js"]')?.src.split('?v=')[1] || '',
    mode: G.mode, tag: !!G.tag, me: G.me, myDu: MYD(), level: G.level, names: G.tag ? [[tagName(0, 0), tagName(0, 1)], [tagName(1, 0), tagName(1, 1)]] : [G.myName || 'Moi', G.oppName || 'IA'],
    opts: { seed: String(o.seed), tag: !!o.tag, tv: o.tv, lp: o.lp ?? null, decks: o.decks, field: o.field || null },
    history: d.history, turn: d.turn, lp: d.lp, log: G.log }, big));
}
async function exportGame() {
  try {
    const txt = JSON.stringify(gameRecord()); const name = `versus-partie-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`;
    const file = new File([txt], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'Partie Versus' }); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    toast('Partie enregistrée : envoie le fichier pour le bug');
  } catch (e) { if (e?.name !== 'AbortError') toast('Impossible d’enregistrer la partie'); }
}
function showLog() { sheet(`<div class="gt h2 center" style="margin-bottom:10px">Journal du duel</div><div class="hist">${[...G.log].reverse().map(l => `<div style="padding:6px 0;border-bottom:1px solid rgba(212,166,81,.12)">${esc(l)}</div>`).join('')}</div>`); }
const PLATEAUX = [['classique', 'Classique'], ['volcan', 'Volcan'], ['nature', 'Nature']], setPlateau = v => { (S.data.settings ||= {}).plateau = v; save(); }; // gardé sur le compte : chacun voit son plateau, même en ligne
function duelMenu() {
  const ask = S.data.settings?.simAsk || 'all';
  const title = G.replay ? 'Revoir la partie' : G.watch ? 'IA contre IA ' + LV[G.level] : G.mode === 'ai' ? 'Duel contre l’IA ' + LV[G.level] : G.mode === 'train' ? 'Entraînement' : 'Duel contre ' + G.oppName;
  const el = sheet(`<div class="gt h2 center" style="margin-bottom:12px">${esc(title)}</div>
    <div class="lab" style="margin-bottom:6px">ME PROPOSER DE RÉPONDRE</div>${seg('sak', [['all', 'Dès que possible'], ['opp', 'Quand l’adversaire agit']], ask)}
    <div class="lab" style="margin:14px 0 6px">QUALITÉ 3D</div>${seg('gfx', [['high', 'Élevée'], ['normal', 'Normale'], ['low', 'Légère']], S.data.settings?.gfx || 'normal')}
    <div class="lab" style="margin:14px 0 6px">PLATEAU</div>${seg('spl', PLATEAUX, S.data.settings?.plateau || 'classique')}
    ${G.watch ? `<button class="pg md" data-pause style="margin-top:14px">${G.paused ? '\ue00e Reprendre' : '\ue00d Mettre en pause'}</button>` : ''}${G.replay ? '<button class="pg md dark" data-restart style="margin-top:8px">\ue03b Recommencer depuis le début</button>' : ''}
    ${G.mode === 'train' ? '<button class="pg md" data-reset style="margin-top:14px">\ue012 Nouvelle main (rebattre le deck)</button>' : ''}
    <button class="pg md dark" data-log style="margin-top:14px">\ue00f Journal du duel</button>${G.duel?.opts && G.mode !== 'guest' ? '<button class="pg md dark" data-rec style="margin-top:8px">\ue03c Enregistrer la partie (pour un bug)</button>' : ''}
    <button class="lnk danger" data-ff style="display:block;margin:16px auto 0">${G.mode === 'train' ? 'Quitter l’entraînement' : G.replay ? 'Quitter la relecture' : G.watch || G.spect ? 'Arrêter de regarder' : 'Abandonner le duel'}</button>`);
  el.querySelector('[data-seg=sak]').addEventListener('click', e => { const v = e.target.closest('button')?.dataset.v; if (v) { S.data.settings ||= {}; S.data.settings.simAsk = v; save(); el.querySelectorAll('[data-seg=sak] button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); } });
  el.querySelector('[data-seg=spl]').addEventListener('click', e => { const v = e.target.closest('button')?.dataset.v; if (v) { setPlateau(v); el.querySelectorAll('[data-seg=spl] button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); b3.close(); draw(); } });
  el.querySelector('[data-seg=gfx]').addEventListener('click', e => { const v = e.target.closest('button')?.dataset.v; if (v) { S.data.settings ||= {}; S.data.settings.gfx = v; save(); el.querySelectorAll('[data-seg=gfx] button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); b3.close(); draw(); } });
  el.querySelector('[data-reset]')?.addEventListener('click', () => { closeSheet(); resetTraining(); });
  el.querySelector('[data-log]').onclick = showLog;
  el.querySelector('[data-restart]')?.addEventListener('click', () => { closeSheet(); startReplay(G.replay.src); });
  el.querySelector('[data-pause]')?.addEventListener('click', () => { G.paused = !G.paused; closeSheet(); toast(G.paused ? '\ue00d Duel en pause' : '\ue00e Le duel reprend'); if (!G.paused && !G.busy) pump(); });
  el.querySelector('[data-rec]')?.addEventListener('click', exportGame);
  el.querySelector('[data-ff]').onclick = async () => {
    closeSheet();
    if (G.mode === 'train' || G.spect) { const to = G.spect ? '#/social' : '#/ygo'; G.net?.close(); G = null; go(to); return; }
    if (!await confirmBox('Abandonner ? Ça compte comme une défaite.', 'Abandonner', true, 'Continuer')) return;
    if (G.mode === 'guest') { const g = G, m = pack({ t: 'ff', from: G.uid }); g.net.send('m', m); [1500, 3500, 7000].forEach(t => setTimeout(() => { if (G === g && !g.view?.ended) g.net.send('m', m); }, t)); return; } // renvoyé : un message perdu laissait l'hôte bloqué
    G.quitSelf = true; G.duel.winner = G.ai; G.duel.ended = true; if (G.mode === 'host') pushView(true); finish();
  };
}
// ——— revanche (1 contre 1 en ligne sur le plateau) : même adversaire, même deck, nouvelle salle prête en un geste ———
// l'hôte crée la salle (il y est déjà « prêt ») et l'envoie ; l'invité la rejoint « prêt » : le compte à rebours de la salle lance le duel
function rmLine(html) { const el = document.getElementById('rml'); if (el) { el.hidden = !html; el.innerHTML = html || ''; } }
async function rematchCreate() {
  const g = G, me = await whoami(); if (!me || !g?.net) throw new Error('Connexion perdue');
  const old = await api.room(g.roomId).catch(() => null); const lp = old?.state?.start || 8000;
  const r = await api.createRoom(me.id, '1v1', g.deckName || '', { mode: 'sim', start: lp, res: { [g.oppId]: { seat: '2A', pseudo: g.oppName } } });
  await api.setSeat(r.id, me.id, { ready: true }).catch(() => {});
  g.net.send('m', pack({ t: 'rm', room: r.id })); setTimeout(() => g.net?.send('m', pack({ t: 'rm', room: r.id })), 1500); // renvoyée une fois si elle se perd
  return r.id;
}
async function rematchJoin(roomId) {
  const g = G, me = await whoami(); if (!me) throw new Error('Connexion perdue');
  const r = await api.room(roomId); if (!r || r.status !== 'waiting') throw new Error('La revanche n’est plus disponible');
  await api.joinRoom(r, me.id, g.deckName || '', '2A'); await api.setSeat(roomId, me.id, { ready: true, deck_name: g.deckName || '' }).catch(() => {});
  g.net?.close(); G = null; go('#/room/' + roomId);
}
async function rematchStart(btn) {
  if (!G?.done || !G.net) return; btn.disabled = true;
  try {
    if (G.rmRoom && G.mode === 'guest') return await rematchJoin(G.rmRoom); // l'hôte l'a déjà proposée
    if (G.mode === 'host') { const id = await rematchCreate(); G.net?.close(); G = null; go('#/room/' + id); return; }
    G.rmAsked = true; G.net.send('m', pack({ t: 'rmq' })); rmLine(`Revanche proposée à <b>${esc(G.oppName)}</b>…`); btn.textContent = '\ue01d En attente…';
  } catch (e) { toast(e.message || 'Revanche impossible'); btn.disabled = false; }
}
function rematchMsg(x) {
  if (!G?.done) return; const btn = document.querySelector('.sim-end [data-rematch]');
  if (x.t === 'rmno') { rmLine(`${esc(G.oppName)} ne veut pas de revanche pour l’instant.`); if (btn) { btn.disabled = false; btn.textContent = '\ue01e Revanche'; } G.rmAsked = false; return; }
  if (x.t === 'rm' && G.mode === 'guest') { if (!/^[\w-]{1,64}$/.test(String(x.room))) return; G.rmRoom = x.room; if (G.rmAsked) return rematchJoin(x.room).catch(e => toast(e.message));
    rmLine(`<b>${esc(G.oppName)}</b> te propose une revanche !`); if (btn) btn.textContent = '\ue01e Accepter la revanche'; buzz(10); return; }
  if (x.t === 'rmq' && G.mode === 'host') { rmLine(`<b>${esc(G.oppName)}</b> veut une revanche !`); if (btn) btn.textContent = '\ue01e Accepter la revanche'; buzz(10); }
}
function finish() {
  if (G?.puzzle) return puzzleEnd(G.duel.winner === G.me);
  if (!G || G.done) return; G.done = true; const win = G.duel.winner === G.me;
  if (G.replay) { toast('\ue023 Fin de la partie enregistrée'); return; }
  if (G.spect) { const w = G.duel.winner, n = w === G.me ? G.myName : w === G.ai ? G.oppName : null; document.getElementById('sim')?.insertAdjacentHTML('beforeend', `<div class="sim-end"><div class="pn center" style="padding:18px 22px"><div class="gt h2">${n ? '\ue008 ' + esc(n) + ' gagne' : 'Partie terminée'}</div><button class="pg md" style="margin-top:12px" data-spq>Quitter</button></div></div>`); document.querySelector('[data-spq]')?.addEventListener('click', () => { G?.net?.close(); G = null; go('#/social'); }); return; }
  if (!G.watch && G.mode !== 'train' && G.mode !== 'guest' && G.st) { const st = G.st, lp = G.duel.lp[G.me]; addFeats([win && lp >= st.lp0[G.me] && 'nolp', win && G.duel.turn <= 2 && 't2', st.big >= 8000 && 'big', st.spMax >= 5 && 'sp5', win && lp > 0 && lp <= 1000 && 'low'].filter(Boolean)); }
  if (G.duel.opts && G.mode !== 'guest') try { const rec = gameRecord(); rec.win = win; (S.data.replays ||= []).unshift(rec); S.data.replays.length = Math.min(S.data.replays.length, 10); save(); } catch (e) {}
  const el = document.getElementById('sim');
  stopMusic(1, true);
  if (G.mode === 'train') {
    sfx(win ? 'victory' : 'draw_game'); if (!el) return;
    const ov = document.createElement('div'); ov.className = 'sim-end w';
    ov.innerHTML = `<div class="sim-end-c"><div class="lab">${G.duel.turn} tours</div><div class="gt" style="font-size:40px;margin:6px 0">${win ? 'Mannequin battu !' : 'Fin de l’entraînement'}</div><div class="sb">Les entraînements ne comptent pas dans tes stats.</div><div class="col" style="margin-top:18px"><button class="pg big" data-again>\ue012 Nouvelle main</button><button class="pg md dark" data-out>Retour</button></div></div>`;
    el.appendChild(ov); ov.querySelector('[data-again]').onclick = resetTraining; ov.querySelector('[data-out]').onclick = () => { G = null; go('#/ygo'); }; return;
  }
  const dk = decks().find(d => d.id === G.deckId); const online = G.mode === 'host' || G.mode === 'guest';
  const m = { id: online ? 'sim-' + G.roomId : uid(), date: Date.now(), format: '1v1', bo: 1, deckId: G.deckId, deckName: G.deckName, deckVer: dk ? dk.vers.length : 1, opps: [{ name: online ? G.oppName : 'IA ' + LV[G.level], deck: G.aiName }], mate: null, games: [{ win, first: G.me === 0, side: false, lp: G.duel.lp[G.me] }], result: win ? 'W' : 'L', note: online ? 'Simulateur en ligne' : 'Simulateur contre l’IA ' + LV[G.level], sim: true, online };
  // seuls les duels en ligne contre un ami comptent dans les stats (pas l'IA, pas l'entraînement)
  if (online && G.hand0) m.cards = { hand0: G.hand0, seen: [...(G.seen || [])] };
  if (online && !S.data.matches.some(x => x.id === m.id)) { S.data.matches.push(m); save(); import('../screens.js').then(x => x.checkBadges && x.checkBadges()); }
  // journal des conseils (IA comprise) : une carte est « bloquée » si elle attend en main depuis au moins un de mes tours complets
  if (!G.watch && G.hand0 && G.duel.turn > 2 && [0, 1].includes(G.duel.winner)) { S.data.simlog = addLog(S.data.simlog || [], { d: G.deckId, id: m.id, w: win ? 1 : 0, seen: [...G.seen], stuck: Object.keys(G.hold || {}).filter(c => G.duel.turn - G.hold[c] > (G.tag ? 4 : 2)).map(Number) }); save(); }
  if (!can3d('fin')) sfx(G.duel.winner == null || G.duel.winner > 1 ? 'draw_game' : win ? 'victory' : 'defeat');
  if (online && G.mode === 'host') api.updateRoom(G.roomId, { status: 'done' }).catch(() => {});
  // classement entre amis : l'hôte enregistre le résultat (le serveur lit lui-même les équipes de la salle)
  if (online && G.mode === 'host' && G.roomId) { const room = G.roomId, hw = G.duel.winner == null || G.duel.winner > 1 ? null : win, q = G.quitter, qs = G.quitSelf; Promise.resolve().then(async () => api.recordResult(room, hw, q || (qs ? (await whoami())?.id : null))).catch(() => {}); }
  if (!el) return;
  const nul = G.duel.winner == null || G.duel.winner > 1; const ov = document.createElement('div'); ov.className = 'sim-end ' + (win ? 'w' : 'l'); const sumH = summaryHtml(); if (win && myCos().victory) ov.dataset.vi = myCos().victory;
  ov.innerHTML = `<div class="sim-end-c"><div class="lab">${G.duel.turn} tours · ${esc(online ? 'contre ' + G.oppName : 'IA ' + LV[G.level])}</div><div class="gt" style="font-size:44px;margin:6px 0">${nul ? 'Égalité' : G.watch ? (win ? 'Ton deck gagne' : 'L’IA adverse gagne') : win ? 'Victoire !' : 'Défaite'}</div><div class="sb">${G.watch ? 'Duel IA contre IA, joué sans toi.' : nul ? 'Personne ne gagne cette fois.' : win ? (online ? 'Bien joué, tu as battu ' + esc(G.oppName) + '.' : 'Bien joué, tu as battu l’ordinateur.') : (online ? esc(G.oppName) + ' a gagné cette fois.' : 'L’IA a gagné cette fois.')}${online ? ' Résultat ajouté à tes stats.' : ' Les duels contre l’IA ne comptent pas dans tes stats.'}</div><div class="col" style="margin-top:18px">${online ? '<div class="rm-l" id="rml" role="status" hidden></div><button class="pg big" data-rematch>\ue01e Revanche</button><button class="pg md dark" data-salle>\ue000 Nouvelle salle</button>' : '<button class="pg big" data-again>\ue000 Rejouer</button>'}${!G.watch && (S.data.simlog || []).filter(x => x.d === G.deckId).length >= TIP_MIN ? '<button class="pg md dark" data-tips>\ue03d Conseils sur mon deck</button>' : ''}<button class="pg md dark" data-out>Retour</button></div></div>`;
  if (ov.dataset.vi) ov.querySelector('.sim-end-c')?.insertAdjacentHTML('afterbegin', victoryHtml(ov.dataset.vi)); el.appendChild(ov); if (sumH) { const c = ov.querySelector('.sim-end-c .col'); c ? c.insertAdjacentHTML('beforebegin', sumH) : ov.querySelector('.sim-end-c')?.insertAdjacentHTML('beforeend', sumH); } sumAnim(ov);
  if (!G.watch) { ov.querySelector('.sim-end-c .col')?.insertAdjacentHTML('beforebegin', rewardSlot()); const box = ov.querySelector('.ogr'), room = G.roomId, mid = m.id;
    if (!online && G.quitSelf) box.innerHTML = '<div class="ogr-l off"><span class="sb">Abandon : aucun Ogor</span></div>'; else rewardInto(box, () => online ? api.ogorsMatch(room) : api.ogorsAi(mid)); }
  ov.querySelector('[data-again]')?.addEventListener('click', () => { G = null; go('#/sim'); setTimeout(() => document.getElementById('sgo')?.click(), 400); });
  ov.querySelector('[data-rematch]')?.addEventListener('click', e => rematchStart(e.currentTarget));
  ov.querySelector('[data-tips]')?.addEventListener('click', () => { const id = G.deckId; G?.net?.close(); G = null; go('#/dstats/' + id); });
  ov.querySelector('[data-salle]')?.addEventListener('click', () => { G?.net?.close(); G = null; go('#/salle?mode=sim'); });
  ov.querySelector('[data-out]').onclick = () => { G?.net?.close(); G = null; go('#/ygo'); };
  const sc = document.createElement('div'); sc.className = 'sim-end-s'; sc.append(...ov.childNodes); ov.append(sc); // zone qui défile
  endScene(ov, win);
}
// fin de duel en 3D (scenes/fin.html) par-dessus l'écran habituel, qui garde toute la logique : les boutons de la scène appuient sur les siens,
// et les Ogors ou messages de revanche qui y arrivent sont recopiés. « Détails » referme la scène et montre l'écran habituel.
function endScene(ov, win) {
  if (!can3d('fin')) return; const g = G, st = g.st, me = g.me, op = 1 - me, draw = g.duel.winner == null || g.duel.winner > 1, tg = !!g.tag, vi = win && ov.dataset.vi;
  const best = p => { const e = Object.entries(st?.best || {}).filter(([k]) => +k.split(':')[0] === p).sort((a, b) => b[1] - a[1])[0]; return e ? [+e[0].split(':')[1], e[1]] : [0, 0]; }, [mc, md] = best(me), [oc] = best(op);
  const names = g.watch ? ['Ton deck', 'IA adverse'] : tg ? ['Ton équipe', 'Équipe adverse'] : [g.myName || S.data.profile.pseudo || 'Toi', g.oppName || 'Adversaire'];
  const lp = [me, op].map(p => Math.max(0, Math.min(999999, g.duel.lp[p]))), lp0 = lp.map((v, i) => st?.fin && st.fin[0] === (i ? op : me) && !v ? st.fin[1] : v);
  const S3 = g.mode === 'host' || g.mode === 'guest' ? (() => { let n = 0; for (const m of [...S.data.matches].sort((a, b) => b.date - a.date)) { if (m.result !== 'W') break; n++; } return n; })() : 0;
  const B = () => [...ov.querySelectorAll('.sim-end-c .col button')], btns = () => [...B().map((b, i) => ({ i, t: b.textContent.trim(), off: b.disabled })), { i: 99, t: 'Détails' }];
  const chips = () => { const o = ov.querySelector('.ogr-g')?.textContent.replace(/\s+/g, ' ').trim() || ov.querySelector('.ogr .sb')?.textContent.split(' · ')[0], r = ov.querySelector('#rml:not([hidden])')?.textContent; return [r, S3 > 1 && win && `Série : ${S3} victoires`, o].filter(Boolean); };
  const tint = vi && getComputedStyle(ov).getPropertyValue('--vc').split(',').map(v => +v / 255);
  ov.style.visibility = 'hidden'; const show = () => { mo.disconnect(); ov.style.visibility = ''; sumAnim(ov); };
  const x = scene('fin', { m: draw ? 'nul' : win ? 'win' : 'lose', t: draw ? 'Égalité' : win ? 'Victoire' : 'Défaite', s: `${g.watch ? 'IA contre IA' : 'contre ' + (tg ? 'l’équipe adverse' : g.oppName || 'l’adversaire')}, en ${g.duel.turn} tour${g.duel.turn > 1 ? 's' : ''}`,
    me: names[0], op: names[1], avm: avatar(null, 120), avo: tg ? '<span class="medal" style="background:radial-gradient(circle at 35% 30%,#f6c3c8,#a3323f 50%,#4a0f16)">2</span>' : g.oppAv || '<span class="medal" style="background:radial-gradient(circle at 35% 30%,#f6c3c8,#a3323f 50%,#4a0f16)">IA</span>',
    card: mc || decks().find(d => d.id === g.deckId)?.cover || 0, n: mc ? nameOf(mc) : '', o: oc ? nameOf(oc) : '', d: md, mcl: tg || g.watch ? 'Meilleure carte' : 'Ta meilleure carte', st: st ? [['Dégâts infligés', st.dmg], ['Invocations', st.sum], ['Effets activés', st.act]].map(([l, v]) => [l, v[me], v[op]]) : [], lp, lp0, ch: chips(), bt: btns(),
    tint: tint?.length === 3 && tint.every(v => v >= 0) ? tint : null, crest: vi ? `../img/cos/${vi}.webp` : '' },
    { fail: show, tap: i => { if (i === 99) { x.close(true); show(); } else B()[i]?.click(); } }, { cls: 'top' });
  const mo = new MutationObserver(() => { if (!ov.isConnected) return mo.disconnect(); const q = x.win()?.Q; if (q) { q.btns(btns()); q.chips(chips()); } }); mo.observe(ov, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['disabled', 'hidden'] });
}

/* ---------- Entraînement : pas d'adversaire, juste des cartes posées en face ---------- */
const TR = { mine: null, field: 'mons', lp: 'inf' };
const DUMMY = 15025844; // Elfe Mystique : deck du mannequin (il ne joue jamais)
const FIELDS = {
  none: { label: 'Terrain vide', cards: [] },
  mons: { label: '3 monstres', cards: [[69140098, 'm', 1, 'atk'], [70781052, 'm', 2, 'atk'], [15025844, 'm', 3, 'def']] },
  full: { label: 'Monstres + cartes posées', cards: [[69140098, 'm', 1, 'atk'], [89631139, 'm', 2, 'atk'], [15025844, 'm', 3, 'set'], [44095762, 's', 1, 'set'], [12607053, 's', 3, 'set']] }
};
// ---- Défis : gagne ce tour, situation imposée ----
const solved = () => S.data.puzzles ||= {};
const DY = () => S.data.daily ||= { done: {} };
// série de jours : jours consécutifs réussis jusqu'à aujourd'hui (ou hier, si celui du jour n'est pas encore fait)
export function dailyStreak() { const done = DY().done; let n = 0, d = new Date(); if (!done[dayKey(d)]) d.setDate(d.getDate() - 1); while (done[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
function dailyCard() {
  const p = dailyPuzzle(), ok = !!DY().done[dayKey()], n = Object.keys(DY().done).length, st = dailyStreak();
  return `<button class="pn dday enter" data-pz="${p.id}" data-daily="1"><span class="dday-ic" aria-hidden="true">${ok ? '\ue007' : '\ue02c'}</span><span class="grow"><span class="lab" style="color:var(--gold2)">DÉFI DU JOUR</span><span class="nm" style="display:block">${esc(p.t)} · ${LEVELS[p.lvl]}</span><span class="sb" style="display:block">${ok ? 'Réussi aujourd’hui, reviens demain' : goalText(p)} · \ue02d série de ${st} jour${st > 1 ? 's' : ''} · ${n} réussi${n > 1 ? 's' : ''}</span></span><span class="pg sm">${ok ? 'Rejouer' : 'Jouer'}</span></button><div class="dday-fr" id="dfr" aria-live="polite"></div>`;
}
// défi du jour entre amis : qui l'a réussi aujourd'hui (moi compris)
async function dailyFriends() {
  const box = document.getElementById('dfr'); if (!box) return;
  try { const me = await whoami(); if (!me) { box.innerHTML = '<p class="sb">Connecte-toi à ton compte en ligne pour voir le défi du jour de tes amis.</p>'; return; }
    if (DY().done[dayKey()]) api.dailyDone(dayKey(), dailyPuzzle().id).catch(() => {});
    const L = await api.dailyFriends(dayKey()); if (!document.body.contains(box) || L.length < 2) { if (box) box.innerHTML = L.length < 2 ? '<p class="sb">Ajoute des amis pour comparer le défi du jour.</p>' : ''; return; }
    const n = L.filter(p => p.done).length;
    box.innerHTML = `<div class="lab">TES AMIS AUJOURD’HUI · ${n} / ${L.length} RÉUSSI${n > 1 ? 'S' : ''}</div><div class="dday-l">${L.map(p => `<span class="dday-p ${p.done ? 'ok' : ''}" title="${esc(p.pseudo)}">${pav(p, 34)}<b class="ell">${p.me ? 'Toi' : esc(p.pseudo)}</b><i>${p.done ? '\ue007' : '…'}</i></span>`).join('')}</div>`;
  } catch (e) { box.innerHTML = ''; }
}
const unlocked = p => { const i = ORDER.indexOf(p); return i === 0 || !!solved()[p.id] || !!solved()[ORDER[i - 1].id]; }; // un défi déjà réussi reste ouvert, même si de nouveaux défis s’intercalent avant lui // un défi s'ouvre quand le précédent est réussi
R.defis = {
  nav: 'home',
  html: () => hdr('Défis', 'EN UN SEUL TOUR') + cols('foot-r', `
    <div class="pn sim-hero enter"><div class="sim-bot" aria-hidden="true">\ue00b</div><div><div class="gt" style="font-size:19px">${Object.keys(solved()).length} / ${PUZZLES.length} défis réussis</div><details class="info"><summary>ⓘ Comment ça marche</summary><div class="sb">Une situation imposée : trouve la bonne suite avec tes cartes, en un seul tour. Dans certains défis, l’adversaire réagit avec ses cartes posées. Chaque défi a été vérifié par le moteur de règles.</div></details></div></div>`,
    dailyCard() + LEVELS.map((L, lv) => `${sec(L, `<span class="ogl-r" style="order:3">${ogi()}+${fmt(OG_LV[lv])} par défi</span>`)}<div class="list">${PUZZLES.filter(p => p.lvl === lv).map(p => { const ok = solved()[p.id], open = unlocked(p);
      return `<button class="pn row-p${open ? '' : ' off'}" data-pz="${p.id}" ${open ? '' : 'disabled'} style="width:100%;text-align:left"><span class="medal" style="width:36px;height:36px">${ok ? '\ue007' : open ? '\ue00b' : '\ue022'}</span><div class="grow"><div class="nm">${esc(p.t)}</div><div class="sb">${open ? goalText(p) + (p.react ? ' · l’adversaire réagit' : '') : 'Réussis le défi précédent'}</div></div></button>`; }).join('')}</div>`).join('')),
  mount: () => { document.querySelectorAll('[data-pz]').forEach(b => b.onclick = () => startPuzzle(PUZZLES.find(p => p.id === b.dataset.pz), b.dataset.daily ? dayKey() : null)); dailyFriends(); }
};
async function startPuzzle(p, daily = null) {
  if (!p) return; toast('Préparation du défi…');
  await loadAll(); const codes = cardsOf(p); await ensure(codes).catch(() => {}); await refreshEnglish(codes);
  const duel = new Duel(puzzleOpts(p));
  G = { mode: 'ai', duel, me: 1, ai: 0, level: 'facile', puzzle: p, daily, myName: 'Toi', oppName: 'Défi : ' + p.t, deckName: '', aiName: '', log: [], ask: null, prev: {}, done: false, thinking: false };
  go('#/simplay'); setTimeout(() => toast(`\ue00b ${p.t} : ${goalText(p).toLowerCase()}${p.info ? ' · ' + p.info : ''}`), 1600);
}
function puzzleEnd(ok) {
  if (!G || G.done) return; G.done = true; const p = G.puzzle; if (ok) { solved()[p.id] = 1; if (G.daily && G.daily === dayKey()) { DY().done[G.daily] = 1; whoami().then(me => me && api.dailyDone(G.daily, p.id)).catch(() => {}); } save(); checkQuests(); }
  sfx(ok ? 'victory' : 'defeat'); const el = document.getElementById('sim'); if (!el) return;
  const i = ORDER.indexOf(p), next = ORDER[i + 1];
  const ov = document.createElement('div'); ov.className = 'sim-end ' + (ok ? 'w' : 'l');
  ov.innerHTML = `<div class="sim-end-c"><div class="lab">${esc(LEVELS[p.lvl])} · ${esc(p.t)}</div><div class="gt" style="font-size:40px;margin:6px 0">${ok ? 'Défi réussi !' : 'Raté'}</div><div class="sb">${ok ? 'Bien joué, tu as trouvé la solution.' : 'Ce n’était pas la bonne suite. Réessaie : l’ordre des cartes compte.'}</div>
    <div class="col" style="margin-top:14px;gap:8px">${ok && next ? '<button class="pg big" data-next>Défi suivant</button>' : ''}<button class="pg ${ok && next ? 'md dark' : 'big'}" data-retry>Réessayer</button><button class="pg md dark" data-out>Retour aux défis</button></div></div>`;
  el.appendChild(ov);
  ov.querySelector('[data-next]')?.addEventListener('click', () => startPuzzle(next));
  // Ogors : chaque défi rapporte une seule fois ; le défi du jour rapporte en plus, une fois par jour (le serveur vérifie tout)
  if (ok) { ov.querySelector('.sim-end-c .col')?.insertAdjacentHTML('beforebegin', rewardSlot()); const day = G.daily === dayKey() ? G.daily : null;
    rewardInto(ov.querySelector('.ogr'), async () => { const a = day ? await api.ogorsPuzzle(p.id, day) : null, b = await api.ogorsPuzzle(p.id), g = (a?.gained || 0) + (b.gained || 0); return { gained: g, balance: b.balance, already: !g }; }); }
  const dl = G.daily; ov.querySelector('[data-retry]').onclick = () => startPuzzle(p, dl);
  ov.querySelector('[data-out]').onclick = () => { G = null; go('#/defis'); };
}
R.train = {
  nav: 'home',
  html: () => {
    const D = decks(); const qd = new URLSearchParams(location.hash.split('?')[1] || '').get('deck'); if (qd && D.some(d => d.id === qd)) TR.mine = qd;
    TR.mine ||= S.data.profile.favDeck && D.find(d => d.id === S.data.profile.favDeck) ? S.data.profile.favDeck : D[0]?.id || null;
    return hdr('Entraînement', 'TESTE TES COMBOS') + cols('foot-r', `
    <div class="pn sim-hero enter"><div class="sim-bot" aria-hidden="true">\ue009</div><div><div class="gt" style="font-size:19px">Arène d’entraînement</div><div class="sb">Pas d’adversaire : un mannequin qui ne joue jamais. Pioche ta main, fais tes combos, attaque, puis rebats pour une nouvelle main de 5 cartes.</div></div></div>
    ${D.length ? `<label class="fld"><span>Ton deck</span><select class="inp" id="tm">${D.map(d => `<option value="${d.id}" ${TR.mine === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select></label>` : '<div class="pn empty">Crée d’abord un deck pour t’entraîner.</div>'}`, `
    <div class="lab" style="margin:14px 0 6px">TERRAIN EN FACE</div>${seg('tfl', Object.entries(FIELDS).map(([k, f]) => [k, f.label]), TR.field)}
    <p class="sb" style="margin:8px 0 0">${TR.field === 'full' ? 'Les cartes posées ne s’activent jamais : elles servent à tester tes destructions.' : TR.field === 'mons' ? 'Elfe Gémeaux (1900), Crâne Invoqué (2500) et Elfe Mystique en défense (2000).' : 'Rien en face : idéal pour tester tes enchaînements.'}</p>
    <div class="lab" style="margin:16px 0 6px">PV DU MANNEQUIN</div>${seg('tlp', [['inf', '∞ Infinis'], ['8000', '8 000'], ['16000', '16 000']], TR.lp)}`, `
    <button class="pg big" id="tgo" style="margin-top:18px" ${D.length ? '' : 'disabled'}>\ue009 Commencer</button>
    <div id="sld" class="sim-load" hidden><div class="sb center" id="sldt">Chargement du moteur…</div><div class="sim-bar"><i id="sldb"></i></div><div class="sb center" style="font-size:11px">Environ 6 Mo la première fois, ensuite instantané.</div></div>`);
  },
  mount: () => {
    const el = document.getElementById('app');
    ['tfl', 'tlp'].forEach(k => el.querySelector(`[data-seg=${k}]`)?.addEventListener('click', e => { const v = e.target.closest('button')?.dataset.v; if (!v) return; if (k === 'tfl') TR.field = v; else TR.lp = v; render(); }));
    el.querySelector('#tm')?.addEventListener('change', e => { TR.mine = e.target.value; });
    el.querySelector('#tgo')?.addEventListener('click', startTraining);
  }
};
async function startTraining() {
  const b = document.getElementById('tgo'); const ld = document.getElementById('sld'); if (b) b.disabled = true; if (ld) ld.hidden = false;
  const txt = t => { const e = document.getElementById('sldt'); if (e) e.textContent = t; };
  try {
    const mine = decks().find(d => d.id === TR.mine) || decks()[0];
    await loadAll(p => { const e = document.getElementById('sldb'); if (e) e.style.width = Math.round(p * 100) + '%'; txt('Chargement du moteur… ' + Math.round(p * 100) + ' %'); });
    const me = { main: expand(verOf(mine).main), extra: expand(verOf(mine).extra) };
    if (me.main.filter(hasCard).length < 20) throw new Error('Ton deck doit contenir au moins 20 cartes reconnues par le simulateur');
    txt('Préparation des cartes…'); const all = [...new Set([...me.main, ...me.extra, DUMMY, ...FIELDS.full.cards.map(c => c[0])])]; await ensure(all).catch(() => {}); await refreshEnglish(all);
    TR.run = { me, mine };
    newTrainingDuel(); go('#/simplay');
  } catch (e) { toast(e.message || 'Impossible de lancer l’entraînement'); if (b) b.disabled = false; if (ld) ld.hidden = true; }
}
function newTrainingDuel() {
  const { me, mine } = TR.run; const lp = TR.lp === 'inf' ? 999999 : +TR.lp;
  const field = FIELDS[TR.field].cards.map(([code, zone, seq, pos]) => ({ code, player: 1, zone, seq, pos }));
  const duel = new Duel({ seed: Math.floor(Math.random() * 2 ** 31), decks: [me, { main: Array(40).fill(DUMMY), extra: [] }], lp: [8000, lp], field });
  G?.duel?.destroy?.();
  G = { mode: 'train', oppName: 'Mannequin', duel, me: 0, ai: 1, level: 'facile', deckId: mine.id, deckName: mine.name, aiName: 'Mannequin', log: [], ask: null, prev: {}, done: false };
}
function resetTraining() { if (!TR.run) return; closeSheet(); newTrainingDuel(); sound('card_shuffle'); toast('\ue012 Deck rebattu : nouvelle main'); if (location.hash === '#/simplay') { draw(); pump(); } else go('#/simplay'); }

/* ---------- En ligne : l'hôte fait tourner le moteur, l'ami reçoit le plateau vu de son côté ---------- */
// les messages du moteur contiennent des BigInt : on les encode en texte
const pack = o => ({ d: JSON.stringify(o, (k, v) => typeof v === 'bigint' ? { $b: v.toString() } : v) });
const unpack = p => JSON.parse(p.d, (k, v) => v && typeof v === 'object' && '$b' in v ? BigInt(v.$b) : v);
// Plateau vu par le joueur p : les cartes cachées de l'autre sont masquées avant l'envoi
function viewFor(p) {
  const F = P().FACEDOWN; const d = G.duel;
  const hideCard = c => c && (c.position & F) ? { position: c.position, code: 0, overlayCards: [] } : c;
  const sides = [0, 1].map(q => { const s = d.side(q); if (q === p) return s;
    return { m: s.m.map(hideCard), s: s.s.map(hideCard), hand: s.hand.map(c => c && c.isPublic ? c : null), grave: s.grave, banished: s.banished, extra: s.extra.map(c => c && (c.position & P().FACEUP) && !(c.position & F) ? c : c ? { code: 0, position: c.position } : null), deck: s.deck }; }); // Extra Deck caché : on garde le nombre de cartes
  return { sides, lp: d.lp, turn: d.turn, phase: d.phase, turnPlayer: d.turnPlayer, ended: d.ended, winner: d.winner };
}
function viewForTag(team) {
  const F = P().FACEDOWN; const d = G.duel;
  const hide = c => c && (c.position & F) ? { position: c.position, code: 0, overlayCards: [], owner: c.owner } : c;
  const sides = [0, 1].map(q => { const s = d.side(q); if (q === team) return s; // les deux coéquipiers voient leurs deux mains
    return { m: s.m.map(hide), s: s.s.map(hide), hand: s.hand.map(c => c && c.isPublic ? c : c ? { owner: c.owner, code: 0 } : null), grave: s.grave, banished: s.banished, extra: s.extra.map(c => c && (c.position & P().FACEUP) && !(c.position & F) ? c : c ? { owner: c.owner, code: 0, position: c.position } : null), deck: s.deck }; });
  return { sides, lp: d.lp, turn: d.turn, phase: d.phase, turnPlayer: d.turnPlayer, ended: d.ended, winner: d.winner, frames: tagFrames() };
}
const askMore = m => ({ aimK: G.duel.aim, sumFor: G.duel.sumFor, hint: G.hints?.[m.player] }); // ce que l'invité doit savoir pour choisir sur le plateau
function pushTag(force) {
  const P2 = G.P; G.lastSentK ||= {}; tagCounts();
  for (const st of G.seats.filter(x => x.kind === 'guest')) {
    const k = st.key; const mine = P2 && P2.ask.player === st.t && P2.wait.includes(st.du);
    const others = P2 ? P2.wait.filter(du => !(P2.ask.player === st.t && du === st.du)).map(du => tagName(P2.ask.player, du)) : [];
    const body = { t: 'st', to: k, v: viewForTag(st.t), log: G.rlogs?.[k] || [], ask: mine ? { seq: P2.seq, ask: maskAsk(P2.ask, st.t), retry: P2.retry, acted: true, ...askMore(P2.ask) } : null, aim: askAim(P2?.ask), aiSeats: G.seats.filter(x => x.kind === 'ai').map(x => x.t + 2 * x.du), flash: G.rflash || null, pop: G.rpops?.[k] || null, tgt: G.tgt || null, ctx: G.rctxs?.[k] || null, an: G.ranims?.[k] || null, glow: G.glow || null,
      thinkDu: P2 ? P2.wait.map(du => [P2.ask.player, du]) : [], mineIdx: st.t, myDu: st.du, names: G.names, labs: G.labs, dk: G.dk, xn: Object.fromEntries(Object.entries(G.xk || {}).map(([o, l]) => [o, l.length])), think: G.thinking ? G.thinker : others.join(' et '), many: others.length > 1, waitTeam: G.waitTeam || null, tag: 1 };
    const msg = pack(body); if (!force && msg.d === G.lastSentK[k]) continue; G.lastSentK[k] = msg.d; if (G.ranims) G.ranims[k] = null; if (G.rpops) G.rpops[k] = null; body.n = G.sn = (G.sn || 0) + 1; G.net.send('m', pack(body)); // n : numéro du message, pour ne jamais rejouer deux fois le même
  }
  G.rflash = null;
}
function pushView(force) {
  if (!G || G.mode !== 'host' || !G.net) return;
  if (G.tag) return pushTag(force);
  const body = { t: 'st', spect: G.watchers?.size || 0, v: viewFor(G.ai), log: G.rlog.slice(-40), ask: G.rask ? { seq: G.rask.seq, ask: maskAsk(G.rask.ask, G.ai), acted: G.rask.acted, retry: G.rask.retry, ...askMore(G.rask.ask) } : null, aim: askAim(G.rask?.ask || G.ask), flash: G.rflash || null, pop: G.rpop || null, tgt: G.tgt || null, hit: G.rhit ?? null, ctx: G.rctx || null, an: G.ranim || null, glow: G.glow || null, myName: G.myName, mineIdx: G.ai, stats: G.duel.ended && G.st ? G.st : null };
  const msg = pack(body); if (!force && msg.d === G.lastSent) return; G.lastSent = msg.d;
  if (G.watchers?.size) { // spectateurs (G.spect n'est vrai QUE sur le téléphone du spectateur) : les deux mains et les cartes posées restent cachées, vu du côté de l'invité ; jamais de question
    const tu = l => l.replace(/(^|[^\p{L}])Tu (as|es|\p{L}+)/gu, (m, a, v) => a + G.oppName + ' ' + (v === 'as' ? 'a' : v === 'es' ? 'est' : v.replace(/is$/, 'it').replace(/s$/, ''))).replace(/(^|[^\p{L}])à toi(?![\p{L}])/gu, '$1à ' + G.oppName);
    const an = (G.ranim || []).map(it => it.k === 'draw' && it.codes ? { ...it, codes: it.codes.map(() => 0) } : it);
    G.net.send('m', pack({ t: 'sv', v: viewFor(-1), log: G.rlog.slice(-40).map(tu), flash: G.rflash || null, tgt: G.tgt || null, hit: G.rhit ?? null, an, glow: G.glow || null, aim: askAim(G.rask?.ask || G.ask), mineIdx: G.ai, bName: G.oppName, tName: G.myName, bAv: G.oppAvatar || null, tAv: G.hostAvatar || null, cos: { m: G.oppCos || {}, o: G.hostCos || {} }, art: { ...(G.oppArt || {}), ...(G.hostArt || {}) }, n: (G.svn = (G.svn || 0) + 1) }));
  }
  G.rflash = null; G.rhit = null; G.rpop = null; G.ranim = null; body.n = G.sn = (G.sn || 0) + 1; G.net.send('m', pack(body));
}
// un état renvoyé garde la même question (un choix commencé sur le plateau n'est pas perdu) ; une question disparue ferme la barre et la demande
function guestMore(x) { if (x.ask) { G.more = x.ask; if (x.ask.hint !== undefined) G.selHint = x.ask.hint; } G.aim = x.aim || null; if (!G.ask) { endPick(); endMate(); } }
// vue locale pour l'invité, avec la même forme que le vrai moteur
function viewDuel() {
  return { get aim() { return G.more?.aimK; }, get sumFor() { return G.more?.sumFor; }, get lp() { return G.view.lp; }, get turn() { return G.view.turn; }, get phase() { return G.view.phase; }, get turnPlayer() { return G.view.turnPlayer; }, get ended() { return G.view.ended; }, set ended(v) {}, get winner() { return G.view.winner; }, set winner(v) {}, side: p => G.view.sides[p], frame: p => G.view.frames?.[p], respond() {}, destroy() {} };
}
let starting = null;
// ——— regarder le duel d'un ami (1 contre 1 sur le plateau) : on écoute la vue « spectateur » envoyée par le téléphone de l'hôte, sans jamais jouer ———
R.regarder = {
  full: true,
  html: () => R.simon.html(),
  leave: () => { if (G?.spect) { G.net?.close?.(); G = null; } R.simplay.leave(); },
  mount: () => { document.body.classList.add('in-duel'); const id = location.hash.split('/')[2]; if (G?.spect && G.roomId === id) { G.mounted = false; return; } watchStart(id).catch(e => { toast(e.message || 'Impossible de regarder ce duel'); setTimeout(() => go('#/social'), 600); }); }
};
async function watchStart(id) {
  const wt = t => { const e = document.getElementById('swt'); if (e) e.textContent = t; };
  const me = await whoami(); if (!me) throw new Error('Connecte-toi pour regarder un duel');
  G?.net?.close?.(); G = null;
  wt('Chargement du moteur…'); await loadAll(p => { const e = document.getElementById('sldb'); if (e) e.style.width = Math.round(p * 100) + '%'; });
  wt('Connexion au duel…'); landLock();
  let lastN = 0, gq = Promise.resolve(), seen = false;
  const net = await api.channel('sim:' + id, { broadcast: { m: p => { const x = unpack(p); if (x.t === 'emo' && G?.spect) return emoShow(x.k, x.who === 'g' ? 'bot' : 'top'); if (x.t !== 'sv' || (x.n && x.n <= lastN && seen)) return; lastN = x.n || lastN; seen = true; gq = gq.then(() => watchNow(x)).catch(e => console.warn(e)); } } });
  const ping = () => net.send('m', pack({ t: 'watch', from: me.id })); ping();
  const tm = setInterval(() => { if (!location.hash.startsWith('#/regarder/' + id) || (G && G.done)) { clearInterval(tm); if (!location.hash.startsWith('#/regarder/')) net.close?.(); return; } ping(); }, seen ? 6000 : 2000);
  setTimeout(() => { if (!seen && location.hash.startsWith('#/regarder/' + id)) wt('Le duel n’a pas répondu : il est peut-être terminé.'); }, 12000);
  const watchNow = async x => {
    if (!G || !G.spect || G.roomId !== id) { G = { roomId: id, spect: true, mode: 'guest', net, view: x.v, log: [], ask: null, prev: {}, done: false, follow: true, deckName: '', aiName: '' }; G.duel = viewDuel(); }
    G.view = x.v; G.log = x.log || []; G.me = x.mineIdx; G.ai = 1 - G.me; G.myName = x.bName; G.oppName = x.tName;
    G.myAv = x.bAv ? pav({ pseudo: x.bName, avatar: x.bAv }, 34) : ''; G.oppAv = x.tAv ? pav({ pseudo: x.tName, avatar: x.tAv }, 34) : G.oppAv;
    G._cos = { m: x.cos?.m || {}, o: x.cos?.o || {} }; G.oppArt = artsIn(x.art);
    const turnBan = it => it.k === 'ban' && /^(À TOI DE JOUER|TOUR ADVERSE)$/.test(it.big) ? { ...it, big: 'TOUR DE ' + String(it.big === 'TOUR ADVERSE' ? x.tName : x.bName).toUpperCase(), small: 'Tour ' + x.v.turn } : it; // bandeau de tour neutre pour le spectateur
    G.flash = x.flash; G.hit = x.hit; G.tgt = x.tgt; G.glow = x.glow; G.aim = x.aim || null; if (x.an?.length) G.anim = [...(G.anim || []), ...x.an.map(turnBan)];
    G.ask = null; G.waitHost = false;
    if (!G.mounted) { G.mounted = true; R.simplay.mount(); }
    draw(); await G.animP;
    if (G?.spect && G.view.ended) finish();
  };
}
R.simon = {
  full: true,
  html: () => `<div class="sim" id="sim"><div class="sim-wait"><span class="spin" aria-hidden="true"></span><div class="gt" style="font-size:20px;margin-top:12px">Préparation du duel</div><div class="sb" id="swt">Connexion…</div><div class="sim-bar" style="width:220px;margin-top:12px"><i id="sldb"></i></div></div></div>`,
  leave: () => { document.body.classList.remove('in-duel'); if (!G) starting = null; },
  // une seule préparation à la fois pour une salle (sinon deux connexions reçoivent chaque message en double)
  mount: () => { document.body.classList.add('in-duel'); const id = location.hash.split('/')[2]; if (starting === id && !G) return; starting = id; onlineStart().catch(e => { starting = null; toast(e.message || 'Duel impossible'); setTimeout(() => go('#/social'), 600); }); }
};
const wt = t => { const e = document.getElementById('swt'); if (e) e.textContent = t; };
async function onlineStart() {
  const id = location.hash.split('/')[2]; const me = await whoami(); if (!me) { go('#/compte'); return; }
  if (G && G.roomId === id && (G.mode === 'host' || G.mode === 'guest')) { R.simplay.mount(); if (G.mode === 'guest') G.net.send('m', pack({ t: 'hello' })); return; } // déjà en cours (retour sur l'écran)
  const rm = await api.room(id); if (!rm) throw new Error('Duel introuvable');
  if (rm.format === '2v2') return onlineTag(rm, me, id);
  const mine = rm.players.find(p => p.id === me.id), opp = rm.players.find(p => p.id !== me.id); if (!mine || !opp) throw new Error('Il manque un joueur');
  const host = rm.host === me.id; const lp = rm.state?.start || 8000;
  wt('Chargement du moteur…');
  await loadAll(p => { const e = document.getElementById('sldb'); if (e) e.style.width = Math.round(p * 100) + '%'; wt('Chargement du moteur… ' + Math.round(p * 100) + ' %'); });
  const dk = decks().find(d => d.name === mine.deck) || decks()[0]; if (!dk) throw new Error('Choisis un deck dans la salle');
  const myDeck = { main: expand(verOf(dk).main), extra: expand(verOf(dk).extra), name: dk.name, cos: myCos(dk.id), art: artsOut(dk) };
  const duoP = [PD.meP(dk.name, titleOf(me)), PD.himP(opp, 1, { av: pav(opp, 120), title: titleOf(opp) })];
  if (myDeck.main.filter(hasCard).length < 20) throw new Error('Ton deck doit contenir au moins 20 cartes reconnues');
  const base = { roomId: id, oppId: opp.id, oppName: opp.pseudo, oppAv: pav(opp, 34), oppCos: othersCos(opp.avatar), oppTitle: titleOf(opp), oppBadge: badgeOf(opp), myName: me.pseudo, deckId: dk.id, deckName: dk.name, aiName: opp.deck || '', log: [], ask: null, prev: {}, done: false };
  let oppDeck = null, first = null, timer = null, gChain = Promise.resolve(), coinMsg = null, coinSeen = false, lastN = 0;
  // les deux joueurs passent en paysage avant le pile ou face : l'hôte attend son paysage pour ouvrir la partie, l'invité pour envoyer son deck
  wt('Tourne ton téléphone en paysage…'); landLock(); if (!(await landReady())) return; wt('En attente de ' + opp.pseudo + '…');
  const net = await api.channel('sim:' + id, { broadcast: { m: async p => {
    const x = unpack(p);
    if (host) {
      if (x.t === 'deck' && !oppDeck) { oppDeck = x.deck; G0.aiName = x.deck.name; G0.oppCos = withDeckCos(G0.oppCos, x.deck.cos); G0.oppArt = artsIn(x.deck.art); wt('Pile ou face…'); coin(); }
      else if (x.t === 'deck' && coinMsg && first == null) net.send('m', coinMsg); // le pile ou face s'est perdu : on le renvoie
      else if ((x.t === 'deck' || x.t === 'hello') && G?.mode === 'host') pushView(true);
      else if (x.t === 'emo') emoShow(x.k, 'top');
      else if (x.t === 'rmq' || x.t === 'rmno') rematchMsg(x);
      else if (x.t === 'watch') { const first = !(G0.watchers ||= new Set()).has(x.from); G0.watchers.add(x.from); if (G?.mode === 'host') { G.watchers = G0.watchers; pushView(true); } if (first) toast('\ue013 Un ami regarde votre duel'); }
      else if (x.t === 'first' && first == null) begin(x.me ? 'opp' : 'me');
      else if (x.t === 'resp' && G?.rask && x.seq === G.rask.seq) { G.rask = null; G.duel.respond(x.resp); pump(); }
      else if (x.t === 'ff' && G?.mode === 'host' && !G.done && (!x.from || x.from === opp.id)) { G.quitter = opp.id; G.duel.winner = G.me; G.duel.ended = true; pushView(true); finish(); }
    } else {
      if (x.t === 'coin' && !coinSeen) { coinSeen = true; G0.oppCos = withDeckCos(G0.oppCos, x.cos); G0.oppArt = artsIn(x.art); clearInterval(timer); coinShow(x.win === me.id, x.win === me.id ? choose : null, duoP); }
      else if (x.t === 'st' && !(x.n && x.n <= lastN)) lastN = x.n || lastN, gChain = gChain.then(() => guestState(x)).catch(() => {});
      else if (x.t === 'emo') emoShow(x.k, 'top');
      else if (x.t === 'rm' || x.t === 'rmno') rematchMsg(x);
    }
  } } });
  const G0 = { ...base, net, oppAvatar: opp.avatar || null, hostAvatar: me.avatar || null, hostCos: myDeck.cos || {}, hostArt: myDeck.art || {} };
  if (!host) {
    wt('En attente de ' + opp.pseudo + '…');
    const sendDeck = () => net.send('m', pack({ t: 'deck', deck: myDeck }));
    sendDeck(); timer = setInterval(sendDeck, 1500);
    var choose = f => { const msg = pack({ t: 'first', me: f === 'me' }); net.send('m', msg); clearInterval(timer); timer = setInterval(() => net.send('m', msg), 1500); }; // renvoyé jusqu'au début du duel
    let gq = Promise.resolve();
    var guestState = x => { gq = gq.then(() => guestNow(x)).catch(e => console.warn(e)); return gq; };
    var guestNow = async x => {
      clearInterval(timer); const cd = coinEnd(x.mineIdx === 0 ? 0 : 1);
      if (!G || G.mode !== 'guest') { G = { ...G0, mode: 'guest', view: x.v, askSeq: 0, sent: 0, follow: true, vs: !!cd, vsP: cd }; G.duel = viewDuel(); }
      if (x.spect > (G.spectSeen || 0)) toast('\ue013 Un ami regarde votre duel'); G.spectSeen = x.spect || G.spectSeen || 0;
      G.view = x.v; G.log = x.log; G.oppName = x.myName || G.oppName; G.me = x.mineIdx; if (x.stats) G.st = x.stats; // récapitulatif de fin envoyé par l'hôte
      G.ai = 1 - G.me; G.flash = x.flash; G.hit = x.hit; if (x.pop) popIt(x.pop); G.tgt = x.tgt; G.ctx = x.ctx; if (x.an?.length) G.anim = [...(G.anim || []), ...x.an]; G.glow = x.glow;
      if (G.lastResp && (!x.ask || x.ask.seq !== G.lastResp.seq)) G.lastResp = null; // l'hôte a bien reçu la réponse
      const fresh = x.ask && x.ask.seq !== G.askSeq;
      if (x.ask) { G.askSeq = x.ask.seq; if (G.sent === x.ask.seq) G.ask = null; else G.ask = (!fresh && G.ask) || x.ask.ask; } else G.ask = null; guestMore(x);
      G.waitHost = !G.ask;
      if (!G.mounted) { G.mounted = true; R.simplay.mount(); }
      if (G.view.ended) { draw(); await G.animP; if (G) finish(); return; }
      draw(); await G.animP; if (!G || G.mode !== 'guest') return; // la question n'arrive qu'après les animations
      if (G.view !== x.v) return; // un état plus récent est déjà arrivé
      if (fresh && G.ask) {
        if (x.ask.retry) toast('Ce choix n’est pas possible, choisis autre chose');
        const auto = autoAnswer(G.ask, [], x.ask.acted); if (auto && !x.ask.retry) { const a = G.ask; G.ask = { ...a }; answer(auto); return; }
        G.sel = []; openAsk(G.ask);
      }
    };
  } else {
    wt('En attente de ' + opp.pseudo + ' (son téléphone doit être en paysage)…');
    var coin = () => { const win = Math.random() < .5 ? me.id : opp.id; coinMsg = pack({ t: 'coin', win, cos: myDeck.cos, art: myDeck.art }); net.send('m', coinMsg); coinShow(win === me.id, win === me.id ? f => begin(f) : null, duoP); if (win !== me.id) wt(opp.pseudo + ' choisit qui commence…'); };
    var begin = async f => {
      if (first != null) return; first = f; const cd = coinEnd(f === 'me' ? 0 : 1); wt('Mélange des decks…');
      { const all = [...new Set([...myDeck.main, ...myDeck.extra, ...oppDeck.main, ...oppDeck.extra])]; await ensure(all).catch(() => {}); await refreshEnglish(all); }
      const meFirst = f === 'me'; const duel = new Duel({ seed: Math.floor(Math.random() * 2 ** 31), decks: meFirst ? [myDeck, oppDeck] : [oppDeck, myDeck], lp });
      G = { ...G0, mode: 'host', duel, vs: !!cd, vsP: cd, me: meFirst ? 0 : 1, ai: meFirst ? 1 : 0, rlog: [], seq: 0, rask: null, mounted: true };
      R.simplay.mount();
    };
  }
}
// ——— 2 contre 2 en ligne : 4 téléphones (ou des places tenues par l'IA), le téléphone de l'hôte fait tourner le moteur ———
async function onlineTag(rm, me, id) {
  const host = rm.host === me.id; const lp = rm.state?.start || 16000; const aiFill = !!rm.state?.ai;
  const seatsR = [[1, 'A'], [1, 'B'], [2, 'A'], [2, 'B']].map(([t, sl]) => { const p = rm.players.find(x => x.team === t && x.slot === sl); return { rt: t, sl, du: sl === 'A' ? 0 : 1, lab: t + sl, p, kind: p ? (p.id === me.id ? 'me' : 'guest') : 'ai', name: p ? p.pseudo : 'IA ' + t + sl, key: p ? p.id : 'ai' + t + sl }; });
  if (seatsR.some(x => x.kind === 'ai') && !aiFill) throw new Error('Il manque des joueurs');
  const mySeat = seatsR.find(x => x.kind === 'me'); if (!mySeat) throw new Error('Tu n’as pas de place dans ce duel');
  wt('Chargement du moteur…');
  await loadAll(p => { const e = document.getElementById('sldb'); if (e) e.style.width = Math.round(p * 100) + '%'; wt('Chargement du moteur… ' + Math.round(p * 100) + ' %'); });
  const dk = decks().find(d => d.name === mySeat.p.deck) || decks()[0]; if (!dk) throw new Error('Choisis un deck dans la salle');
  const myDeck = { main: expand(verOf(dk).main), extra: expand(verOf(dk).extra), name: dk.name };
  if (myDeck.main.filter(hasCard).length < 20) throw new Error('Ton deck doit contenir au moins 20 cartes reconnues');
  const base = { roomId: id, tag: true, myName: me.pseudo, deckId: dk.id, deckName: dk.name, aiName: '', log: [], ask: null, prev: {}, done: false, uid: me.id, level: 'novice', oppName: 'Équipe adverse', mateName: '', oppNames: ['', ''] };
  // ——— Pile ou face par équipe : l'équipe gagnante choisit qui commence, l'équipe désignée choisit son premier joueur (ses deux joueurs doivent valider le même, 20 s).
  // Le téléphone de l'hôte tient l'état et l'envoie à tous ; chacun affiche le même écran et renvoie ses choix jusqu'à ce que l'état les montre.
  const four = [mySeat, seatsR.find(x => x.rt === mySeat.rt && x !== mySeat), ...seatsR.filter(x => x.rt !== mySeat.rt)], mateAi = four[1].kind === 'ai', idx = lab => four.findIndex(x => x.lab === lab);
  const pInfo = (st, i) => i === 0 ? PD.meP(dk.name, titleOf(me)) : st.p ? PD.himP(st.p, i < 2 ? -1 : 1, { av: pav(st.p, 120), title: titleOf(st.p) }) : PD.aiP(st.name, '', i < 2 ? -1 : 1);
  let preUi = null, prePh = '', preAct = null, mineT = null, tagDone = null;
  const sayPre = (t, v) => { const m = { t, from: me.id, lab: mySeat.lab, v }; if (preAct) return preAct(m); clearInterval(mineT); const s = () => net.send('m', pack(m)); s(); mineT = setInterval(s, 1500); };
  const voteMap = V => { const o = {}; for (const i of [0, 1]) { const t = V?.[four[i].lab]; if (t) o[i] = idx(t); } return o; };
  const preTag = P => {
    if (G) return; const won = P.win === mySeat.rt, ours = P.first === mySeat.rt;
    if (!preUi) { wt('Pile ou face…'); preUi = PD.can() ? PD.pre({ mode: 'match', skip: true, duo: true, face: won, secs: P.left, players: four.map(pInfo) }, { choose: m => sayPre('pk', m ? mySeat.rt : 3 - mySeat.rt), vote: k => sayPre('pv', four[k].lab), fail: () => { preUi = flatPre(); prePh = ''; preTag(P); } }) : flatPre(); }
    if (P.ph !== prePh) { if (prePh || P.ph !== 'team') clearInterval(mineT); prePh = P.ph; if (P.ph === 'team') preUi.team?.(won, P.left); if (P.ph === 'player') preUi.who({ mine: ours, solo: mateAi, left: P.left, votes: voteMap(P.votes) }); if (P.ph === 'go') tagDone = preUi.begin(idx(P.who)); }
    if (P.ph === 'player' && ours) { preUi.votes(voteMap(P.votes)); }
  };
  // même déroulé sans 3D
  const flatPre = () => { const ov = document.createElement('div'); ov.className = 'coin-ov'; ov.id = 'coinov'; document.body.appendChild(ov); sound('coin'); let W = null; const show = (t, s, b) => { ov.innerHTML = `<div class="gt" style="font-size:26px">${t}</div><div class="sb" style="margin-top:8px" role="status">${s}</div>${b ? `<div class="col" style="margin-top:16px;width:min(320px,80vw)">${b}</div>` : ''}`; };
    ov.onclick = e => { const b = e.target.closest('[data-pt],[data-pj]'); if (!b) return; if (b.dataset.pt) { sayPre('pk', +b.dataset.pt); show('C’est noté', 'Un instant…'); } else sayPre('pv', four[+b.dataset.pj].lab); };
    const u = { team: (won, left) => show(won ? 'Ton équipe gagne le pile ou face !' : 'L’équipe adverse gagne le pile ou face', won ? `Choisissez qui commence (${left} s)` : 'Elle choisit qui commence…', won ? `<button class="pg big" data-pt="${mySeat.rt}">Nous commençons</button><button class="pg md dark" data-pt="${3 - mySeat.rt}">Nous jouons en second</button>` : ''),
      who: o => { W = o; u.votes(o.votes || {}); }, votes: v => { if (!W) return; const n = i => esc(four[i].name); show(W.mine ? 'Ton équipe commence' : 'L’équipe adverse commence', W.mine ? (W.solo ? 'Qui joue en premier ?' : 'Validez tous les deux le même joueur (20 s)') : 'Elle choisit son joueur…', W.mine ? [0, 1].map(i => { const by = [0, 1].filter(k => v[k] === i); return `<button class="pg md ${v[0] === i ? '' : 'dark'}" data-pj="${i}">${n(i)}${by.length ? ' · validé par ' + by.map(n).join(' et ') : ''}</button>`; }).join('') : ''); },
      begin: k => { show(esc(four[k].name) + ' commence', 'Bonne chance !'); return new Promise(r => setTimeout(() => { ov.remove(); r(); }, 1500)); } }; return u; };
  const got = { [me.id]: myDeck }; let started = false, timer = null, gq = Promise.resolve(), gPend = 0, lastN = 0;
  wt('Tourne ton téléphone en paysage…'); landLock(); if (!(await landReady())) return; // les 4 joueurs passent en paysage avant le début
  const net = await api.channel('sim:' + id, { broadcast: { m: async p => {
    const x = unpack(p); if (mateMsg(x)) return;
    if (host) {
      if ((x.t === 'pk' || x.t === 'pv') && x.from && preAct) preAct(x);
      else if (x.t === 'deck' && x.from && !got[x.from]) { got[x.from] = x.deck; if (typeof tryBegin === 'function') tryBegin(); }
      else if ((x.t === 'deck' || x.t === 'hello') && G?.mode === 'host') pushView(true);
      else if (x.t === 'resp' && G?.mode === 'host' && G.seatBy[x.from]) { const st = G.seatBy[x.from]; tagAnswer(st.du, st.t, x.seq, x.resp); }
      else if (x.t === 'ff' && G?.mode === 'host' && !G.done && G.seatBy[x.from]) { G.quitter = x.from; G.duel.winner = 1 - G.seatBy[x.from].t; G.duel.ended = true; pushView(true); finish(); }
    } else {
      if (x.t === 'pre') { clearInterval(timer); preTag(x); }
      else if (x.t === 'coin2') { clearInterval(timer); teamCoin(x.team === mySeat.rt, x.team); }
      else if (x.t === 'st' && x.to === me.id && !(x.n && x.n <= lastN)) { if (x.n) lastN = x.n; gPend++; if (gPend > 12) hurry(); gq = gq.then(() => guestTag(x)).catch(e => console.warn(e)).finally(() => { gPend--; }); }
    }
  } } });
  const G0 = { ...base, net };
  if (!host) {
    const host0 = seatsR.find(x => x.p?.id === rm.host); wt('En attente de ' + (host0?.name || 'l’hôte') + '…');
    const sendDeck = () => net.send('m', pack({ t: 'deck', deck: myDeck, from: me.id })); sendDeck(); timer = setInterval(sendDeck, 1500);
    var guestTag = async x => {
      clearInterval(timer); clearInterval(mineT); if (!G && preUi && !tagDone) tagDone = preUi.begin(idx(x.labs?.[0]?.[0]) < 0 ? 0 : idx(x.labs[0][0]));
      const had = !!G?.ask;
      if (!G || G.mode !== 'guest') { G = { ...G0, mode: 'guest', view: x.v, askSeq: 0, sent: 0, follow: true, vs: !!tagDone, vsP: tagDone }; G.duel = viewDuel(); }
      G.xk ||= {}; for (const [o, n] of Object.entries(x.xn || {})) if ((G.xk[o] || []).length !== n) G.xk[o] = (G.xk[o] || []).slice(0, n).concat(Array.from({ length: Math.max(0, n - (G.xk[o] || []).length) }, () => ({ code: 0, owner: +o, position: 8 })));
      Object.assign(G, { thinkDu: x.thinkDu || [], view: x.v, log: x.log, me: x.mineIdx, ai: 1 - x.mineIdx, myDu: x.myDu, names: x.names, labs: x.labs, dk: x.dk, flash: x.flash, tgt: x.tgt, ctx: x.ctx, glow: x.glow, thinker: x.think || null, rask: x.think ? { many: x.many } : null, waitTeam: x.waitTeam });
      if (x.pop) popIt(x.pop); if (x.an?.length) G.anim = [...(G.anim || []), ...x.an]; G.catchUp = gPend > 12; // des états attendent derrière : animations accélérées
      if (G.lastResp && (!x.ask || x.ask.seq !== G.lastResp.seq)) G.lastResp = null; // l'hôte a bien reçu la réponse
      const fresh = x.ask && x.ask.seq !== G.askSeq;
      if (x.ask) { G.askSeq = x.ask.seq; G.ask = G.sent === x.ask.seq ? null : (!fresh && G.ask) || x.ask.ask; } else G.ask = null; G.aiSeats = x.aiSeats || []; guestMore(x);
      if (had && !G.ask) closeSheet(); // ton coéquipier a répondu avant toi
      if (!G.mounted) { G.mounted = true; R.simplay.mount(); }
      if (G.view.ended) { draw(); await G.animP; if (G) finish(); return; }
      draw(); await G.animP; if (!G || G.mode !== 'guest' || G.view !== x.v) return;
      if (fresh && G.ask) { if (x.ask.retry) toast('Ce choix n’est pas possible, choisis autre chose'); const auto = autoAnswer(G.ask, [], true); if (auto && !x.ask.retry) { const a = G.ask; G.ask = { ...a }; answer(auto); return; } G.sel = []; openAsk(G.ask); }
    };
  } else {
    wt('En attente des decks…');
    // places tenues par l'IA : un deck construit au hasard
    for (const st of seatsR.filter(x => x.kind === 'ai')) { wt('Deck de ' + st.name + '…'); const { generate } = await import('../gen.js'); const g = await generate({ size: 40, onStep: () => {} }); got[st.key] = { main: expand(g.main), extra: expand(g.extra), name: 'Deck ' + g.label }; }
    var tryBegin = async () => {
      if (started || !seatsR.every(x => got[x.key])) { const miss = seatsR.filter(x => !got[x.key]).map(x => x.name); if (!started) wt('En attente du deck de ' + miss.join(', ') + '…'); return; }
      started = true; const { team, who } = await new Promise(res => {
        const hum = rt => seatsR.filter(x => x.rt === rt && x.kind !== 'ai'), seat = lab => seatsR.find(x => x.lab === lab); let until = Date.now() + 27000, over = false;
        const P = { t: 'pre', win: Math.random() < .5 ? 1 : 2, ph: 'team', first: null, who: null, votes: {} };
        const push = () => { P.left = Math.max(0, Math.min(20, Math.round((until - Date.now()) / 1000))); net.send('m', pack(P)); preTag({ ...P, votes: { ...P.votes } }); };
        const goTo = lab => { if (P.ph === 'go') return; P.who = lab; P.ph = 'go'; push(); clearInterval(iv); const again = setInterval(() => { if (over) return clearInterval(again); net.send('m', pack(P)); }, 1200); setTimeout(() => { over = true; res({ team: P.first, who: P.who }); }, 300); };
        const first = rt => { if (P.ph !== 'team') return; P.first = rt; P.ph = 'player'; P.votes = {}; until = Date.now() + 21500; push(); if (!hum(rt).length) setTimeout(() => goTo(rt + (Math.random() < .5 ? 'A' : 'B')), 1800); };
        const vote = (from, lab) => { const s = seat(from), t = seat(lab); if (P.ph !== 'player' || !s || !t || s.rt !== P.first || t.rt !== P.first) return; P.votes[from] = lab; const H = hum(P.first); for (const a of seatsR) if (a.rt === P.first && a.kind === 'ai') P.votes[a.lab] = lab; push(); if (H.every(h => P.votes[h.lab] === lab)) setTimeout(() => { if (H.every(h => P.votes[h.lab] === lab)) goTo(lab); }, 900); };
        preAct = x => { const s = seatsR.find(q => q.p?.id === x.from); if (!s) return; if (x.t === 'pk' && s.rt === P.win && (x.v === 1 || x.v === 2)) first(x.v); else if (x.t === 'pv') vote(s.lab, x.v); }; // la place vient de la salle, pas du message
        const iv = setInterval(() => { // renvoi régulier + fin du délai : à défaut d'accord, le seul joueur validé, sinon le hasard
          if (Date.now() < until) return push();
          if (P.ph === 'team') return first(P.win); const v = [...new Set(Object.values(P.votes))]; goTo(v.length === 1 ? v[0] : P.first + (Math.random() < .5 ? 'A' : 'B')); }, 1500);
        push(); if (!hum(P.win).length) setTimeout(() => first(Math.random() < .5 ? 1 : 2), 6500);
      });
      for (const st of seatsR) if (st.rt === team) st.du = st.lab === who ? 0 : 1; // le joueur désigné ouvre le duel
      wt('Mélange des decks…'); const all = [...new Set(Object.values(got).flatMap(d => [...d.main, ...d.extra]))]; await ensure(all).catch(() => {}); await refreshEnglish(all);
      const eng = rt => rt === team ? 0 : 1; const decksT = [[null, null], [null, null]], names = [['', ''], ['', '']], labs = [['', ''], ['', '']], seatAt = [[null, null], [null, null]], seatBy = {};
      for (const st of seatsR) { const t = eng(st.rt); decksT[t][st.du] = got[st.key]; names[t][st.du] = st.name; labs[t][st.du] = st.lab; const o = { key: st.key, kind: st.kind === 'me' ? 'host' : st.kind, t, du: st.du, name: st.name }; seatAt[t][st.du] = o; seatBy[st.key] = o; }
      const duel = new Duel({ seed: Math.floor(Math.random() * 2 ** 31), tag: true, tv: 3, lp, decks: decksT });
      const M = eng(mySeat.rt); const n = x => x.main.filter(hasCard).length - 5;
      G = { ...G0, mode: 'host', duel, vs: !!tagDone, vsP: tagDone, me: M, ai: 1 - M, myDu: mySeat.du, names, labs, seatAt, seatBy, seats: Object.values(seatBy), rlog: [], seq: 0, rask: null, P: null, mounted: true, tv: mySeat.du, follow: true,
        dk: { 0: n(decksT[0][0]), 2: n(decksT[0][1]), 1: n(decksT[1][0]), 3: n(decksT[1][1]) }, xk: { 0: xkOf(decksT[0][0], 0), 2: xkOf(decksT[0][1], 2), 1: xkOf(decksT[1][0], 1), 3: xkOf(decksT[1][1], 3) } };
      R.simplay.mount();
    };
    tryBegin(); timer = setInterval(() => { if (started) clearInterval(timer); else tryBegin(); }, 2000);
  }
}
// pile ou face par équipe (2 contre 2) : l'équipe gagnante commence
function teamCoin(won, team) {
  return new Promise(res => {
    document.getElementById('coinov')?.remove(); sound('coin');
    const ov = document.createElement('div'); ov.className = 'coin-ov'; ov.id = 'coinov';
    ov.innerHTML = `<div class="coin3d ${won ? 'w' : 'l'}" aria-hidden="true"><i></i></div><div class="gt" style="font-size:26px;margin-top:18px">${won ? 'Ton équipe commence !' : 'L’équipe ' + team + ' commence'}</div><div class="sb" style="margin-top:8px">Ordre des tours : ${team}A, ${3 - team}A, ${team}B, ${3 - team}B</div>`;
    document.body.appendChild(ov); setTimeout(() => { ov.remove(); res(); }, 2600);
  });
}
// en ligne, un message peut se perdre : l'hôte renvoie l'état tant qu'il attend une réponse, l'invité renvoie sa réponse tant que l'hôte repose la même question
setInterval(() => { if (!G || !G.net || G.done) return; if (G.mode === 'host' && (G.rask || G.P)) pushView(true); if (G.mode === 'guest' && G.lastResp) G.net.send('m', G.lastResp.msg); }, 2500);
// pile ou face : le gagnant choisit de jouer en premier ou en second
let PRE = null; // écran 3D du pile ou face en cours
const coinEnd = k => { document.getElementById('coinov')?.remove(); const p = PRE; PRE = null; return p ? p.begin(k) : null; };
function coinShow(won, onChoose, players) {
  document.getElementById('coinov')?.remove();
  if (players && PD.can()) { PRE = PD.pre({ mode: 'match', skip: true, face: won, players }, { choose: m => onChoose?.(m ? 'me' : 'opp'), fail: () => { PRE = null; if (!G) coinShow(won, onChoose); } }); return; }
  sound('coin');
  const ov = document.createElement('div'); ov.className = 'coin-ov'; ov.id = 'coinov';
  ov.innerHTML = `<div class="coin3d ${won ? 'w' : 'l'}" aria-hidden="true"><i></i></div><div class="gt" style="font-size:26px;margin-top:18px">${won ? 'Tu gagnes le pile ou face !' : 'Ton adversaire gagne le pile ou face'}</div>
    ${onChoose ? '<div class="col" style="margin-top:16px;width:min(300px,80vw)"><button class="pg big" data-f="me">Je commence</button><button class="pg md dark" data-f="opp">Je joue en second</button></div>' : '<div class="sb" style="margin-top:10px">Il choisit qui commence…</div>'}`;
  document.body.appendChild(ov);
  ov.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b && onChoose) { ov.querySelectorAll('button').forEach(x => x.disabled = true); onChoose(b.dataset.f); } });
}

// outils de test locaux (jamais actifs en ligne)
if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) { window.__sim = { menu: () => duelMenu(), record: () => gameRecord(), autoAnswer: (...a) => autoAnswer(...a), tagValid: (...a) => tagValid(...a), draw: () => draw(), fitHands: r => fitHands(r || document), finish: () => finish(), present: it => present(it), chainStep: st => chainStep(st), G: () => G, answer: r => answer(r), decide: (m) => decide('novice', m, G.duel, G.me), safe: m => safe(m), openAsk: m => openAsk(m), tagCheck: () => { const f = tagFrames(), bm = G.duel.side(G.me), bo = G.duel.side(G.ai); let ok = 0, bad = 0, hand = 0; for (const md of [0, 1]) for (const [b, t, du] of [[bm, G.me, md], [bo, G.ai, 1 - md]]) { const sd = tside(b, t, du, f); [...sd.m, ...sd.s].forEach(c => { if (c && c.code) { if (c.owner === sd.own) ok++; else bad++; } }); hand += sd.hand.length; } return { ok, bad, hand, all: bm.hand.length + bo.hand.length }; } }; }
