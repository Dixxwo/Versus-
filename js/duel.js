// Duel : préparation, points de vie, fin de manche, résultat
import * as PD from './predual.js';
import { S, esc, save, toast, sheet, closeSheet, confirmBox, uid, kvGet, kvSet, buzz, pct } from './core.js';
import { archetypes } from './cards.js';
import { R, render, checkBadges } from './screens.js';
import { sound } from './fx.js';
import { cols, hdr, seg, avatar, medal, toneOf, curVer, deckById, mstats, streak, deckCounts } from './ui.js';

const go = h => { location.hash = h; };
let L = null; // duel en cours
export async function loadLive() { try { L = await kvGet('live') || null; } catch (e) { L = null; } S.live = L; }
const saveLive = () => { S.live = L; return kvSet('live', L).catch(() => {}); };
export function cancelLive() { L = null; clearInterval(tick); return saveLive(); }
async function askCancel() { closeSheet(); if (await confirmBox('Annuler ce duel ? Il ne comptera ni comme victoire ni comme défaite.', 'Annuler le duel', true, 'Continuer')) { await cancelLive(); toast('Duel annulé'); go('#/ygo'); } }

/* ---------- préparation ---------- */
let P = null;
function freshP(deckId) {
  const last = [...S.data.matches].sort((a, b) => b.date - a.date)[0];
  return { format: last?.format || '1v1', bo: last?.bo || 3, deckId: deckId || last?.deckId || S.data.decks.find(d => !d.archived)?.id || '', opps: [{ name: '', deck: '' }, { name: '', deck: '' }], mate: { name: '', deck: '' }, start: 8000 };
}
R.new = {
  html: q => {
    const pr = new URLSearchParams(q || ''); if (!P || (pr.get('deck') && P._q !== q)) { P = freshP(pr.get('deck')); P._q = q; }
    const D = S.data.decks.filter(d => !d.archived); const two = P.format === '2v2';
    const names = [...new Set(S.data.matches.flatMap(m => [...m.opps.map(o => o.name), m.mate?.name]).filter(Boolean))];
    const oppField = i => `<div class="row" style="gap:8px"><label class="fld grow"><span>${two ? 'Adversaire ' + (i + 1) : 'Adversaire'}</span><input class="inp" data-o="${i}" data-f="name" list="dl-names" maxlength="24" placeholder="Prénom ou pseudo" value="${esc(P.opps[i].name)}"></label>
      <label class="fld grow"><span>Son deck</span><input class="inp" data-o="${i}" data-f="deck" list="dl-arch" maxlength="30" placeholder="ex. Snake-Eye" value="${esc(P.opps[i].deck)}"></label></div>`;
    return hdr('Nouveau duel', 'PRÉPARE LE MATCH') + cols('foot-r', `<div class="pn form" style="padding:20px">
      <div class="lab" style="margin-bottom:6px">FORMAT</div>${seg('fmt', [['1v1', '1 contre 1'], ['2v2', '2 contre 2']], P.format)}
      <div class="lab" style="margin:12px 0 6px">TYPE DE MATCH</div>${seg('bo', [['1', '1 manche'], ['3', '2 manches gagnantes']], String(P.bo))}
      <div class="sp"></div>
      <label class="fld"><span>Mon deck</span>${D.length ? `<select class="inp" id="md">${D.map(d => `<option value="${d.id}" ${d.id === P.deckId ? 'selected' : ''}>${esc(d.name)} · v${d.vers.length}</option>`).join('')}<option value="" ${!P.deckId ? 'selected' : ''}>Sans deck enregistré</option></select>` : `<div class="sb">Aucun deck : le match sera enregistré sans deck. <a href="#/decks">Créer un deck</a></div>`}</label></div>`, `<div class="pn form" style="padding:20px">
      ${two ? `<div class="row" style="gap:8px"><label class="fld grow"><span>Coéquipier</span><input class="inp" data-m="name" list="dl-names" maxlength="24" placeholder="Prénom" value="${esc(P.mate.name)}"></label><label class="fld grow"><span>Son deck</span><input class="inp" data-m="deck" list="dl-arch" maxlength="30" value="${esc(P.mate.deck)}"></label></div>` : ''}
      ${oppField(0)}${two ? oppField(1) : ''}
      <label class="fld"><span>Points de vie de départ</span><select class="inp" id="lp0">${[8000, 4000].map(v => `<option ${v === P.start ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <datalist id="dl-names">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist><datalist id="dl-arch"></datalist>
    </div>`, `<div class="sp"></div><button class="pg" data-act="start">\ue000 Lancer le duel</button>
    <button class="pg dark md" style="margin-top:10px" data-act="quick">Enregistrer un match déjà joué</button>`);
  },
  mount: () => {
    const sync = () => {
      document.querySelectorAll('[data-o]').forEach(i => { P.opps[+i.dataset.o][i.dataset.f] = i.value.trim(); });
      document.querySelectorAll('[data-m]').forEach(i => { P.mate[i.dataset.m] = i.value.trim(); });
      const md = document.getElementById('md'); if (md) P.deckId = md.value; P.start = +document.getElementById('lp0').value;
    };
    document.querySelector('.scr').addEventListener('input', sync); document.querySelector('.scr').addEventListener('change', sync);
    archetypes().then(a => { const dl = document.getElementById('dl-arch'); if (!dl) return; const used = [...new Set(S.data.matches.flatMap(m => m.opps.map(o => o.deck)).filter(Boolean))]; dl.innerHTML = [...used, ...a].map(x => `<option value="${esc(x)}">`).join(''); });
  },
  seg: { fmt: v => { P.format = v; render(); }, bo: v => { P.bo = +v; render(); } },
  act: {
    start: () => { if (!valid()) return; startLive(); go('#/duel'); },
    quick: () => { if (!valid()) return; startLive(); L.quick = true; saveLive(); endGameSheet(null); }
  }
};
function valid() {
  const n = P.format === '2v2' ? 2 : 1;
  for (let i = 0; i < n; i++) if (!P.opps[i].name) { toast(n > 1 ? `Indique l’adversaire ${i + 1}` : 'Indique le nom de ton adversaire'); return false; }
  if (P.format === '2v2' && !P.mate.name) { toast('Indique ton coéquipier'); return false; }
  return true;
}
function startLive() {
  const d = deckById(P.deckId); const two = P.format === '2v2';
  L = { id: uid(), started: Date.now(), format: P.format, bo: P.bo, start: P.start, deckId: d?.id || null, deckName: d?.name || '', deckVer: d ? d.vers.length : null,
    opps: P.opps.slice(0, two ? 2 : 1).map(o => ({ ...o })), mate: two ? { ...P.mate } : null, games: [], lp: [P.start, P.start], log: [], free: false };
  saveLive();
}

/* ---------- 7. Points de vie ---------- */
R.lp = { full: true, html: () => { if (!L || !L.free) { L = { id: uid(), free: true, start: 8000, lp: [8000, 8000], log: [], games: [], bo: 1, format: '1v1', opps: [{ name: 'Adversaire', deck: '' }], deckName: '' }; saveLive(); } return duelHtml(); }, mount: () => mountDuel() };
R.duel = { full: true, html: () => { if (!L) return `<div class="scr">${hdr('Duel')}<div class="pn empty"><b>Aucun duel en cours</b><a href="#/new">Préparer un duel</a></div></div>`; return duelHtml(); }, mount: () => L && mountDuel() };
const oppName = () => L.opps.map(o => o.name).join(' & ') || 'Adversaire';
const oppDeck = () => L.opps.map(o => o.deck).filter(Boolean).join(' & ');
function duelHtml() {
  const g = L.games.length + 1; const me = L.mate ? `${S.data.profile.pseudo || 'Toi'} & ${L.mate.name}` : (S.data.profile.pseudo || 'Toi');
  const half = (who, cls) => { const p = who ? 0 : 1; // 0 = moi, 1 = adversaire
    const v = L.lp[p]; const low = v <= L.start / 4;
    return `<section class="half ${cls}" aria-label="${p ? 'Adversaire' : 'Toi'}">
      <div class="pl">${p ? medal(oppName(), 40, 2) : avatar(null, 40)}<div><div class="nmx">${esc(p ? oppName() : me)}</div>${(p ? oppDeck() : L.deckName) ? `<div class="dkl">${esc(p ? oppDeck() : L.deckName)}</div>` : ''}</div></div>
      <div class="lplab">POINTS DE VIE</div><div class="lp num ${low ? 'low' : ''}" id="lp${p}" aria-live="polite">${v}</div>
      <div class="dbtn"><button class="pg red pq" data-d="${p}" data-s="-1">− Retirer</button><button class="pg pq" data-d="${p}" data-s="1">Ajouter +</button></div>
      <button class="pg dark sm pq mini" data-half="${p}" style="margin-top:8px">÷2 Moitié</button></section>`; };
  return `<div class="duel" id="duel">
    ${half(0, 'opp')}
    <div class="band"><button data-x="coin">PILE OU FACE</button><div class="mid">${L.free ? 'DUEL LIBRE' : `MANCHE ${g} · ${L.bo === 3 ? 'BO3' : 'BO1'}${L.games.length ? ` · ${L.games.filter(x => x.win).length}–${L.games.filter(x => !x.win).length}` : ''}`}<small><button class="turn clkb${ckOn() ? ' on' : ''}" data-x="clk" aria-label="${ckOn() ? 'Mettre le chrono en pause' : 'Lancer le chrono'}"><i class="ck-ic">${ckOn() ? '\ue00d' : '\ue00e'}</i><span class="num" id="clk">${clock()}</span></button><button class="turn" data-x="turn" aria-label="Tour et chrono">TOUR <b id="trn">${L.turn || 1}</b></button></small></div><button data-x="dice">LANCER LE DÉ</button></div>
    <div class="dtop"><button data-x="undo" aria-label="Annuler la dernière action">\ue02b Annuler</button><button data-x="tokens">Jetons${(L.tokens || []).length ? ' · ' + L.tokens.length : ''}</button><button data-x="log">Historique</button><button data-x="menu">${L.free ? 'Fin du duel' : 'Fin de manche'}</button></div>
    ${half(1, 'me')}
  </div>`;
}
function ck() { if (!L.ck) L.ck = { on: false, acc: 0, at: 0 }; return L.ck; }
function ckOn() { return ck().on; }
function ckMs() { const c = ck(); return c.acc + (c.on ? Date.now() - c.at : 0); }
function ckSet(on) { const c = ck(); if (on === c.on) return; if (on) { c.at = Date.now(); } else { c.acc += Date.now() - c.at; } c.on = on; saveLive(); paintClk(); }
function ckReset() { L.ck = { on: false, acc: 0, at: 0 }; saveLive(); paintClk(); }
function paintClk() { const b = document.querySelector('.clkb'); if (!b) return; const on = ckOn(); b.classList.toggle('on', on); b.querySelector('.ck-ic').textContent = on ? '\ue00d' : '\ue00e'; b.setAttribute('aria-label', on ? 'Mettre le chrono en pause' : 'Lancer le chrono'); document.getElementById('clk').textContent = clock(); }
function setTurn(n) { L.turn = Math.max(1, n); saveLive(); const t = document.getElementById('trn'); if (t) t.textContent = L.turn; const s = document.getElementById('trs'); if (s) s.textContent = L.turn; }
function clock() { const s = Math.max(0, Math.floor(ckMs() / 1000)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
let tick;
function tokensSheet() {
  L.tokens ||= [];
  const who = i => i ? esc(oppName()) : 'Toi';
  const row = (t, i) => `<div class="cs-row"><div class="grow"><b class="cz" style="color:var(--cream)">${esc(t.name)}</b><div class="sb">${who(t.p)}</div></div><div class="stepper"><button data-tk="${i}" data-d="-1" aria-label="Moins">−</button><b class="num">${t.v}</b><button data-tk="${i}" data-d="1" aria-label="Plus">+</button></div><button class="lnk" data-del="${i}" aria-label="Retirer ce jeton">\ue006</button></div>`;
  const el = sheet(`<div class="gt h2 center" style="margin-bottom:10px">Jetons et compteurs</div>
    <div class="two"><div><div id="tkl">${L.tokens.map(row).join('') || '<div class="empty">Aucun jeton pour ce duel</div>'}</div></div><div>
    <div class="lab" style="margin:14px 0 6px">AJOUTER</div>
    <div style="margin-bottom:8px">${['Jeton monstre', 'Compteur magique', 'Compteur', 'Compteur de Tour'].map(n => `<button class="chip" data-pre="${n}">${n}</button>`).join('')}</div>
    <div class="row" style="gap:8px"><input class="inp grow" id="tkn" maxlength="24" placeholder="Nom (ex. Jeton Mouton)"><select class="inp" id="tkp" style="width:110px"><option value="0">Toi</option><option value="1">Adversaire</option></select></div>
    <button class="pg md" style="margin-top:10px" id="tka">Ajouter</button>
    <div class="row" style="justify-content:space-between;margin-top:16px"><span class="cz">Tour actuel : <b id="trs">${L.turn || 1}</b></span><div class="stepper"><button data-turn="-1" aria-label="Tour précédent">−</button><button data-turn="1" aria-label="Tour suivant">+</button></div></div></div></div>`);
  const redraw = () => { el.querySelector('#tkl').innerHTML = L.tokens.map(row).join('') || '<div class="empty">Aucun jeton pour ce duel</div>'; saveLive(); const b = document.querySelector('[data-x=tokens]'); if (b) b.textContent = 'Jetons' + (L.tokens.length ? ' · ' + L.tokens.length : ''); };
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.pre) el.querySelector('#tkn').value = b.dataset.pre;
    if (b.id === 'tka') { const n = el.querySelector('#tkn').value.trim() || 'Jeton'; L.tokens.push({ name: n, v: 1, p: +el.querySelector('#tkp').value }); el.querySelector('#tkn').value = ''; redraw(); buzz(8); }
    if (b.dataset.tk != null) { const t = L.tokens[+b.dataset.tk]; t.v = Math.max(0, t.v + +b.dataset.d); redraw(); buzz(6); }
    if (b.dataset.del != null) { L.tokens.splice(+b.dataset.del, 1); redraw(); }
    if (b.dataset.turn) setTurn((L.turn || 1) + +b.dataset.turn);
  });
}
function turnSheet() {
  const el = sheet(`<div class="gt h2 center" style="margin-bottom:6px">Tour et chrono</div>
    <div class="trbig"><button class="ib2" data-t="-1" aria-label="Tour précédent">−</button><div class="center"><div class="lab">TOUR</div><b class="gt num" id="trs">${L.turn || 1}</b></div><button class="ib2" data-t="1" aria-label="Tour suivant">+</button></div>
    <button class="pg md dark" data-t="r">\ue01e Revenir au tour 1</button>
    <div class="lab center" style="margin:18px 0 6px">CHRONO · <span class="num" id="clk2">${clock()}</span></div>
    <div class="row" style="gap:10px"><button class="pg md grow" data-t="ck">${ckOn() ? '\ue00d Pause' : '\ue00e Lancer'}</button><button class="pg md dark grow" data-t="cr">\ue01e Mettre à 0</button></div>`);
  const t2 = setInterval(() => { const c = el.querySelector('#clk2'); if (!c || !document.body.contains(c)) return clearInterval(t2); c.textContent = clock(); }, 1000);
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-t]'); if (!b) return; const k = b.dataset.t;
    if (k === '1' || k === '-1') setTurn((L.turn || 1) + +k);
    if (k === 'r') setTurn(1);
    if (k === 'ck') { ckSet(!ckOn()); b.textContent = ckOn() ? '\ue00d Pause' : '\ue00e Lancer'; }
    if (k === 'cr') { ckReset(); el.querySelector('[data-t=ck]').textContent = '\ue00e Lancer'; }
    el.querySelector('#clk2').textContent = clock(); sound('tap');
  });
}
function setLP(p, nv, label) {
  const old = L.lp[p]; nv = Math.max(0, Math.round(nv)); if (nv === old) return;
  L.lp[p] = nv; L.log.push({ p, old, nv, t: Date.now(), label }); saveLive(); buzz(nv < old ? 25 : 10); sound(nv < old ? 'hit' : 'heal');
  const el = document.getElementById('lp' + p); if (!el) return;
  animateNum(el, old, nv); el.classList.toggle('low', nv <= L.start / 4);
  if (nv < old) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
  if (nv === 0 && !L.free) setTimeout(() => endGameSheet(p === 1), 700);
  if (nv === 0 && L.free) setTimeout(() => toast(p ? 'L’adversaire tombe à 0 !' : 'Tu tombes à 0…'), 600);
}
function animateNum(el, a, b) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = b; return; }
  const t0 = performance.now(), dur = 520;
  const f = t => { const k = Math.min(1, (t - t0) / dur); const e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(a + (b - a) * e); if (k < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
function mountDuel() {
  const root = document.getElementById('duel'); document.body.classList.add('in-duel');
  clearInterval(tick); tick = setInterval(() => { const c = document.getElementById('clk'); if (!c) return clearInterval(tick); if (ckOn()) c.textContent = clock(); }, 1000);
  try { navigator.wakeLock?.request('screen').then(w => { R.duel._wl = w; }).catch(() => {}); } catch (e) {}
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.d != null) keypad(+b.dataset.d, +b.dataset.s);
    else if (b.dataset.half != null) { const p = +b.dataset.half; setLP(p, Math.ceil(L.lp[p] / 2), '÷2'); }
    else if (b.dataset.x === 'undo') { const l = L.log.pop(); if (!l) return toast('Rien à annuler'); L.lp[l.p] = l.old; saveLive(); document.getElementById('lp' + l.p).textContent = l.old; toast('Action annulée'); }
    else if (b.dataset.x === 'coin') { if (PD.toss()) return; const r = Math.random() < .5; sound('coin'); flash(r ? 'PILE' : 'FACE'); }
    else if (b.dataset.x === 'dice') PD.die() || (sound('card'), flash('\ue019 ' + (1 + Math.floor(Math.random() * 6))));
    else if (b.dataset.x === 'log') logSheet();
    else if (b.dataset.x === 'tokens') tokensSheet();
    else if (b.dataset.x === 'turn') turnSheet();
    else if (b.dataset.x === 'clk') { ckSet(!ckOn()); sound('tap'); }
    else if (b.dataset.x === 'menu') L.free ? freeEnd() : endGameSheet(null);
  });
}
function flash(txt) {
  const d = document.createElement('div'); d.className = 'ov'; d.style.alignItems = 'center';
  d.innerHTML = `<div class="gt" style="font-size:64px;animation:pop .5s cubic-bezier(.2,.8,.2,1)">${esc(txt)}</div>`;
  d.onclick = () => d.remove(); document.body.appendChild(d); buzz(30); setTimeout(() => d.remove(), 1800);
}
function keypad(p, sign) {
  let v = '';
  const ov = document.createElement('div'); ov.className = 'ov'; ov.id = 'kpo';
  const who = p ? esc(oppName()) : 'Toi';
  ov.innerHTML = `<div class="kp" role="dialog" aria-label="Montant"><div class="center lab" style="margin-bottom:8px">${sign < 0 ? 'RETIRER À' : 'AJOUTER À'} ${who.toUpperCase()} · ${L.lp[p]} PV</div>
    <div class="disp"><small>${sign < 0 ? '−' : '+'}</small><span id="kv" class="num">0</span></div>
    <div class="quick">${[100, 500, 1000, 2000].map(n => `<button data-q="${n}">${n}</button>`).join('')}</div>
    <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-k="${n}">${n}</button>`).join('')}<button data-k="00">00</button><button data-k="0">0</button><button data-k="del" aria-label="Effacer">⌫</button></div>
    <div class="act"><button class="pg dark" data-a="no">Annuler</button><button class="pg" data-a="ok">Valider</button></div></div>`;
  document.body.appendChild(ov);
  const out = ov.querySelector('#kv'); const upd = () => { out.textContent = v ? Number(v).toLocaleString('fr-FR') : '0'; };
  ov.addEventListener('click', e => {
    if (e.target === ov) return ov.remove();
    const b = e.target.closest('button'); if (!b) return; buzz(6);
    if (b.dataset.k) { if (b.dataset.k === 'del') v = v.slice(0, -1); else if (v.length < 6) v = (v + b.dataset.k).replace(/^0+/, ''); upd(); }
    if (b.dataset.q) { v = String((+v || 0) + +b.dataset.q); upd(); }
    if (b.dataset.a === 'no') ov.remove();
    if (b.dataset.a === 'ok') { ov.remove(); const n = +v || 0; if (n) setLP(p, L.lp[p] + sign * n, (sign < 0 ? '−' : '+') + n); }
  });
}
function logSheet() {
  const rows = [...L.log].reverse().map(l => `<div class="row" style="padding:6px 0;border-bottom:1px solid rgba(212,166,81,.12)"><span class="grow">${l.p ? esc(oppName()) : 'Toi'}</span><b class="${l.nv < l.old ? 'loss' : 'win'} num">${l.label}</b><span class="num sb" style="width:90px;text-align:right">${l.old} → ${l.nv}</span></div>`).join('');
  sheet(`<div class="gt h2 center" style="margin-bottom:10px">Historique de la manche</div><div class="hist">${rows || '<div class="empty">Aucun changement</div>'}</div>`);
}
async function freeEnd() {
  const el = sheet(`<div class="gt h2 center" style="margin-bottom:14px">Duel libre</div><div class="col"><button class="pg md" data-x="reset">Remettre à ${L.start}</button><button class="pg dark md" data-x="save">Enregistrer ce duel dans mes stats</button><button class="pg red md" data-x="quit">Annuler le duel</button></div><p class="center sb" style="margin-top:8px">Annuler : rien n’est enregistré.</p>`);
  el.addEventListener('click', e => {
    const x = e.target.closest('[data-x]')?.dataset.x; if (!x) return; closeSheet();
    if (x === 'reset') { L.lp = [L.start, L.start]; L.log = []; saveLive(); render(); }
    if (x === 'quit') { askCancel(); return; }
    if (x === 'save') { P = freshP(); P.start = L.start; L = null; go('#/new'); toast('Indique ton adversaire puis « Enregistrer un match déjà joué »'); }
  });
}

/* ---------- fin de manche ---------- */
function endGameSheet(iWon) {
  const g = L.games.length + 1; let win = iWon, first = L.games.length ? !L.games[L.games.length - 1].win : true, side = L.games.length > 0;
  // la règle : le perdant de la manche précédente choisit, souvent de commencer
  const el = sheet(`<div class="gt h2 center">Fin de la manche ${g}</div><p class="center sb" style="margin:4px 0 14px">${L.quick ? 'Saisis le résultat de chaque manche.' : `Toi ${L.lp[0]} · ${esc(oppName())} ${L.lp[1]}`}</p>
    <div class="two"><div><div class="lab" style="margin-bottom:6px">QUI A GAGNÉ ?</div><div class="row" style="gap:8px"><button class="pg md ${win === true ? '' : 'dark'}" data-w="1" style="flex:1">Moi</button><button class="pg md ${win === false ? 'red' : 'dark'}" data-w="0" style="flex:1">${esc(L.opps.length > 1 ? 'Eux' : oppName())}</button></div>
    <div class="lab" style="margin:14px 0 6px">J’AI JOUÉ</div><div id="sg1">${seg('first', [['1', 'Premier'], ['0', 'Second']], first ? '1' : '0')}</div>
    <div class="row" style="justify-content:space-between;margin-top:14px"><span class="cz" style="font-size:13px">Side deck utilisé</span><button class="chk ${side ? 'on' : ''}" id="sd" aria-pressed="${side}">${side ? '\ue007' : ''}</button></div>
    </div><div><div class="sp"></div><button class="pg" id="vg" ${win == null ? 'disabled' : ''}>Valider la manche</button>
    ${L.games.length ? '<button class="lnk" id="cancelg" style="display:block;margin:8px auto 0">Annuler la dernière manche</button>' : ''}
    <button class="lnk danger" id="canceld" style="display:block;margin:10px auto 0">\ue006 Annuler le duel (ni victoire ni défaite)</button></div></div>`);
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.w) { win = b.dataset.w === '1'; el.querySelectorAll('[data-w]').forEach(x => { x.className = 'pg md ' + ((x.dataset.w === '1') === win ? (win ? '' : 'red') : 'dark'); }); el.querySelector('#vg').disabled = false; }
    if (b.closest('[data-seg=first]')) { first = b.dataset.v === '1'; el.querySelector('#sg1').innerHTML = seg('first', [['1', 'Premier'], ['0', 'Second']], first ? '1' : '0'); }
    if (b.id === 'sd') { side = !side; b.classList.toggle('on', side); b.textContent = side ? '\ue007' : ''; b.setAttribute('aria-pressed', side); }
    if (b.id === 'canceld') { askCancel(); return; }
    if (b.id === 'cancelg') { L.games.pop(); saveLive(); closeSheet(); render(); }
    if (b.id === 'vg' && win != null) {
      L.games.push({ win, first, side, lp: L.quick ? null : L.lp[0], dur: ckMs() > 0 ? ckMs() : null, turns: L.turn || null }); L.lp = [L.start, L.start]; L.log = []; L.ck = { on: false, acc: 0, at: 0 }; L.turn = 1; L.tokens = []; saveLive(); closeSheet();
      const w = L.games.filter(x => x.win).length, l = L.games.length - w, need = L.bo === 3 ? 2 : 1;
      if (w >= need || l >= need) finishMatch();
      else if (L.quick) endGameSheet(null);
      else { render(); toast(`Manche ${L.games.length + 1} : ${w} – ${l}`); }
    }
  });
}
function finishMatch() {
  const w = L.games.filter(x => x.win).length; const m = { id: L.id, date: Date.now(), format: L.format, bo: L.bo, deckId: L.deckId, deckName: L.deckName, deckVer: L.deckVer, opps: L.opps, mate: L.mate, games: L.games, result: w > L.games.length - w ? 'W' : 'L', note: '' };
  S.data.matches.push(m); save(); L = null; saveLive(); P = null; go('#/result/' + m.id); sound(m.result === 'W' ? 'win' : 'lose'); checkBadges();
}

/* ---------- 8. Résultat ---------- */
R.result = {
  full: true,
  html: id => {
    const m = S.data.matches.find(x => x.id === id); if (!m) return '<div class="scr"><div class="pn empty">Match introuvable</div></div>';
    const win = m.result === 'W'; const w = m.games.filter(g => g.win).length, l = m.games.length - w;
    const dm = S.data.matches.filter(x => x.deckId && x.deckId === m.deckId); const on = m.opps[0]?.name;
    const h2h = S.data.matches.filter(x => x.opps.some(o => o.name === on)); const hw = h2h.filter(x => x.result === 'W').length;
    const k1 = win ? [streak(S.data.matches), 'Victoires d’affilée'] : [`${w} / ${m.games.length}`, 'Manches gagnées'];
    return `${win ? '' : '<div class="defeat-bg"></div>'}<div class="scr res-scr">${win ? '<div class="rays" aria-hidden="true"></div>' : ''}
      <img class="res-card" src="img/${win ? 'vcard' : 'dcard'}.webp" alt="">
      <div class="row" style="justify-content:center;gap:12px;margin-top:18px"><span style="width:40px;height:1px;background:var(--gold)"></span><span class="cz" style="letter-spacing:4px;color:var(--cream);font-size:14px">MATCH ${win ? 'REMPORTÉ' : 'TERMINÉ'}</span><span style="width:40px;height:1px;background:var(--gold)"></span></div>
      <h1 class="gt res-t ${win ? '' : 'def'}" style="margin:6px 0 0">${win ? 'VICTOIRE' : 'DÉFAITE'}</h1>
      <div class="score num">${w} – ${l}</div>
      <div class="lab" style="font-size:12px">${esc(m.deckName || 'Toi')} contre ${esc(m.opps.map(o => o.name + (o.deck ? ' · ' + o.deck : '')).join(' & '))}</div>
      <div class="dstats">${[k1, [dm.length ? mstats(dm).rate + ' %' : '—', 'Avec ' + (m.deckName || 'ce deck')], [`${hw} – ${h2h.length - hw}`, 'Contre ' + (on || '?')]].map((x, i) => `${i ? '<div class="vsep"></div>' : ''}<div class="kpi"><b class="num">${esc(x[0])}</b><span>${esc(x[1])}</span></div>`).join('')}</div>
      <label class="fld" style="text-align:left"><span>Note (optionnel)</span><input class="inp" id="mn" maxlength="140" placeholder="Carte décisive, lieu…"></label>
      <button class="pg ${win ? '' : 'red'}" data-act="home">Continuer</button>
      <button class="lnk" style="margin-top:10px;font:700 13px Cinzel,serif;letter-spacing:3px;text-decoration:none" data-act="again">— REVANCHE —</button></div>`;
  },
  mount: id => { const i = document.getElementById('mn'); if (!i) return; i.addEventListener('change', () => { const m = S.data.matches.find(x => x.id === id); if (m) { m.note = i.value.trim(); save(); } }); },
  act: {
    home: () => { const i = document.getElementById('mn'); if (i) i.dispatchEvent(new Event('change')); go('#/ygo'); },
    again: () => { const id = location.hash.split('/')[2]; const m = S.data.matches.find(x => x.id === id); if (!m) return go('#/new'); P = { format: m.format, bo: m.bo, deckId: m.deckId || '', opps: [...m.opps.map(o => ({ ...o })), { name: '', deck: '' }].slice(0, 2), mate: m.mate ? { ...m.mate } : { name: '', deck: '' }, start: 8000 }; if (P.opps.length < 2) P.opps.push({ name: '', deck: '' }); startLive(); go('#/duel'); }
  }
};
