// Échanges de cartes entre amis. Le serveur garde l'accord (table trades) ; chaque téléphone applique sa part une seule fois :
// - celui qui propose met sa carte de côté tout de suite (retirée de sa collection), la récupère si refus ou annulation, reçoit l'autre si accord ;
// - l'ami qui accepte donne sa carte (sa version la moins rare) et reçoit la carte proposée.
import { S, esc, save, toast, sheet, closeSheet, confirmBox } from './core.js';
import { R, render } from './screens.js';
import { hdr, sec, cols } from './ui.js';
import { ensure, cname, search } from './cards.js';
import { api, ON, whoami, pav, refreshNotif } from './online.js';
import { MAXC, FIN, RFR, addCopy, removeCopy } from './booster.js';

const T = () => (S.data.trade ||= { done: {}, ans: {} });
const pic = id => `<img class="tr-i" src="/card-img/small/${id}.jpg" alt="" loading="lazy">`;
const vlab = r => r ? ' · ' + esc(RFR[r] || r) : '';
const have = id => S.data.collection?.[id] || 0;
// version la moins rare d'une carte (celle qu'on donne quand l'ami en veut une)
function lowest(id) { const P = S.data.prints?.[id] || {}, shiny = Object.values(P).reduce((a, n) => a + n, 0); if (have(id) > shiny) return '';
  const rk = r => ['', 'r', 'sr', 'ur', 'scr', 'fx'].indexOf(FIN(r) || ''); return Object.keys(P).filter(r => P[r] > 0).sort((a, b) => rk(a) - rk(b))[0] || ''; }

// applique les échanges terminés qui ne l'ont pas encore été sur ce téléphone (à chaque ouverture de l'appli et de la page)
export async function syncTrades() {
  const me = await whoami(); if (!me) return [];
  const L = await api.trades(); const t = T(); let changed = false;
  for (const x of L) {
    if (x.to_user === me.id && t.ans[x.id] != null && x.status === 'pending') { try { await api.tradeAnswer(x.id, true, t.ans[x.id]); x.status = 'accepted'; } catch (e) {} } // réponse perdue (réseau) : renvoyée
    if (x.from_user !== me.id || x.status === 'pending' || x.from_done) continue;
    if (!t.done[x.id]) { if (x.status === 'accepted') addCopy(x.want_card, x.got_r); else addCopy(x.give_card, x.give_r); t.done[x.id] = 1; changed = true; }
    api.tradeDone(x.id).catch(() => {});
  }
  if (changed) save();
  return L;
}

// proposer : 1) une carte de ma collection, 2) la carte voulue, 3) confirmation
export function proposeSheet(friend, preset, wantPreset) {
  const mine = Object.entries(S.data.collection || {}).filter(([, n]) => n > 0).flatMap(([id, n]) => {
    const P = S.data.prints?.[id] || {}, shiny = Object.values(P).reduce((a, k) => a + k, 0);
    return [...(n > shiny ? [[+id, '']] : []), ...Object.keys(P).filter(r => P[r] > 0).map(r => [+id, r])]; });
  let give = null;
  const step1 = () => { const el = sheet(`<div class="gt h2 center">Proposer un échange</div><p class="sb center" style="margin:2px 0 10px">à ${esc(friend.pseudo)} · 1. la carte que tu donnes</p>
    <label class="search"><span class="sr">Filtrer</span><input id="trq" type="search" placeholder="Filtrer ma collection…" autocomplete="off"></label><div id="trl" class="list tr-l"></div>`);
    const list = el.querySelector('#trl'), q = el.querySelector('#trq');
    const show = () => { const s = q.value.trim().toLowerCase(); const M = mine.filter(([id]) => !s || cname(id).toLowerCase().includes(s)).sort((a, b) => cname(a[0]).localeCompare(cname(b[0]))).slice(0, 60);
      list.innerHTML = M.length ? M.map(([id, r]) => `<button class="pn row-p tr-o" data-g="${id}" data-r="${esc(r)}">${pic(id)}<span class="grow nm">${esc(cname(id))}<span class="sb">${r ? esc(RFR[r] || r) : 'Normale'}</span></span></button>`).join('') : '<p class="sb">Ta collection est vide : ouvre des boosters ou ajoute tes cartes.</p>'; };
    q.oninput = show; ensure(mine.map(x => x[0])).catch(() => {}).finally(show);
    list.onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; give = [+b.dataset.g, b.dataset.r]; wantPreset ? send(wantPreset) : step2(); }; };
  const step2 = () => { const el = sheet(`<div class="gt h2 center">Proposer un échange</div><p class="sb center" style="margin:2px 0 10px">tu donnes ${esc(cname(give[0]))}${vlab(give[1])} · 2. la carte que tu veux</p>
    <label class="search"><span class="sr">Chercher</span><input id="trw" type="search" placeholder="Nom de la carte voulue (FR ou EN)…" autocomplete="off" enterkeyhint="search"></label><div id="trr" class="list tr-l"></div>`);
    const inp = el.querySelector('#trw'), res = el.querySelector('#trr'); let tm = 0;
    inp.oninput = () => { clearTimeout(tm); tm = setTimeout(async () => { const s = inp.value.trim(); if (s.length < 2) { res.innerHTML = ''; return; } res.innerHTML = '<p class="sb">Recherche…</p>';
      try { const L = (await search(s)).slice(0, 30); res.innerHTML = L.map(c => `<button class="pn row-p tr-o" data-w="${c.id}">${pic(c.id)}<span class="grow nm">${esc(c.name)}<span class="sb">${have(c.id) ? `tu en as ${have(c.id)}` : 'tu ne l’as pas'}</span></span></button>`).join('') || '<p class="sb">Aucune carte</p>'; } catch (e) { res.innerHTML = '<p class="sb">Recherche impossible (connexion ?)</p>'; } }, 300); };
    res.onclick = e => { const b = e.target.closest('[data-w]'); if (b) send(+b.dataset.w); }; };
  const send = async want => {
      if (have(want) >= MAXC) return toast(`Tu as déjà ${MAXC} exemplaires de cette carte`);
      if (!await confirmBox(`Proposer ${cname(give[0])}${give[1] ? ' (' + (RFR[give[1]] || give[1]) + ')' : ''} contre ${cname(want)} à ${friend.pseudo} ? Ta carte est mise de côté jusqu’à sa réponse.`, 'Proposer', false, 'Annuler')) return;
      removeCopy(give[0], give[1]); save(); // mise de côté
      try { await api.tradePropose(friend.id, give[0], give[1], want); toast('\ue012 Échange proposé à ' + friend.pseudo); render(); }
      catch (er) { addCopy(give[0], give[1]); save(); toast(er.message); } };
  if (preset) { give = preset; step2(); } else step1();
}

async function answer(x, ok) {
  const t = T();
  if (!ok) { await api.tradeAnswer(x.id, false); toast('Échange refusé'); return; }
  if (!have(x.want_card)) return toast('Tu n’as plus cette carte dans ta collection');
  if (have(x.give_card) >= MAXC && !await confirmBox(`Tu as déjà ${MAXC} ${cname(x.give_card)} : tu ne gagnerais qu’une version plus rare, s’il y a lieu. Accepter quand même ?`, 'Accepter', false, 'Annuler')) return;
  const r = lowest(x.want_card); removeCopy(x.want_card, r); addCopy(x.give_card, x.give_r); t.ans[x.id] = r; save(); // appliqué ici d'abord, puis annoncé au serveur
  try { await api.tradeAnswer(x.id, true, r); toast('\ue007 Échange fait'); } catch (e) { toast('Échange fait ici, envoi au serveur dès que possible'); }
}

R.echanges = {
  nav: 'social',
  html: () => hdr('Échanges', 'ENTRE AMIS', 'back') + '<div id="trx"><div class="onl-load"><span class="spin" aria-hidden="true"></span>Connexion…</div></div>',
  mount: async () => {
    const el = document.getElementById('trx'); if (!el) return;
    try {
      const me = await whoami(); if (!me) { el.innerHTML = '<div class="pn empty">Connecte-toi à ton compte en ligne pour échanger avec tes amis. <a href="#/compte">Mon compte ›</a></div>'; return; }
      const [L, fr] = await Promise.all([syncTrades(), api.friends(me.id)]); await ensure(L.flatMap(x => [x.give_card, x.want_card])).catch(() => {});
      if (!document.body.contains(el)) return;
      const who = id => fr.find(f => f.who.id === id)?.who || { pseudo: '?' };
      const row = (x, acts) => { const other = who(x.from_user === me.id ? x.to_user : x.from_user), mineOut = x.from_user === me.id;
        return `<div class="pn tr-c"><div class="tr-h">${pav(other, 30)}<span class="nm">${mineOut ? 'À ' : 'De '}${esc(other.pseudo)}</span><span class="sb">${new Date(x.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span></div>
          <div class="tr-sw"><div class="tr-s">${pic(x.give_card)}<span class="sb">${mineOut ? 'tu donnes' : 'tu reçois'}</span><b>${esc(cname(x.give_card))}</b><span class="sb">${x.give_r ? esc(RFR[x.give_r] || x.give_r) : 'Normale'}</span></div><span class="tr-ar" aria-hidden="true">\ue012</span>
          <div class="tr-s">${pic(x.want_card)}<span class="sb">${mineOut ? 'tu reçois' : 'tu donnes'}</span><b>${esc(cname(x.want_card))}</b>${!mineOut && x.status === 'pending' ? `<span class="sb">${have(x.want_card) ? `tu en as ${have(x.want_card)}` : 'tu ne l’as pas'}</span>` : ''}</div></div>${acts}</div>`; };
      const inc = L.filter(x => x.to_user === me.id && x.status === 'pending' && T().ans[x.id] == null), out = L.filter(x => x.from_user === me.id && x.status === 'pending'), old = L.filter(x => !inc.includes(x) && !out.includes(x)).slice(0, 20);
      const ST = { accepted: '\ue007 Échange fait', refused: '\ue006 Refusé', cancelled: 'Annulé', pending: 'En attente' };
      el.innerHTML = cols('mid', `${sec('Reçus', inc.length ? `<span class="lab" style="order:3">${inc.length}</span>` : '')}${inc.length ? inc.map(x => row(x, `<div class="row tr-a"><button class="pg md dark" data-no="${x.id}">Refuser</button><button class="pg md" data-ok="${x.id}" ${have(x.want_card) ? '' : 'disabled'}>Accepter</button></div>`)).join('') : '<p class="sb">Aucune proposition reçue.</p>'}
        ${sec('Envoyés')}${out.length ? out.map(x => row(x, `<div class="row tr-a"><span class="sb grow">Ta carte est mise de côté</span><button class="lnk danger" data-cancel="${x.id}">Annuler</button></div>`)).join('') : '<p class="sb">Propose un échange depuis la page d’un ami.</p>'}`,
        `${sec('Terminés')}${old.length ? old.map(x => row(x, `<div class="sb tr-st">${ST[x.status]}</div>`)).join('') : '<p class="sb">Rien pour l’instant.</p>'}`);
      el.onclick = async e => { const b = e.target.closest('button'); if (!b) return; b.disabled = true;
        try { const id = b.dataset.ok || b.dataset.no || b.dataset.cancel, x = L.find(y => y.id === id); if (!x) return;
          if (b.dataset.ok) await answer(x, true); else if (b.dataset.no) await answer(x, false);
          else if (b.dataset.cancel) { await api.tradeCancel(id); await syncTrades(); toast('Échange annulé, ta carte est revenue'); }
          refreshNotif(); render(); } catch (er) { toast(er.message); b.disabled = false; } };
    } catch (e) { el.innerHTML = '<div class="pn empty">Impossible de charger les échanges (connexion ?)</div>'; }
  }
};
// au lancement : les échanges terminés pendant l'absence sont appliqués
setTimeout(() => syncTrades().catch(() => {}), 2500);

// ---- Liste de souhaits : je note les cartes que je cherche ; mes amis les voient et peuvent me proposer un échange ----
export async function isWished(id) { try { const me = await whoami(); if (!me) return false; return (await api.wishes()).some(w => w.user_id === me.id && w.card_id === +id); } catch (e) { return false; } }
export async function wishOf(id) { try { const me = await whoami(); if (!me) return null; return (await api.wishes()).find(w => w.user_id === me.id && w.card_id === +id) || null; } catch (e) { return null; } }
export async function toggleWish(id, on, r = '') { const me = await whoami(); if (!me) throw new Error('Connecte-toi à ton compte en ligne pour ta liste de souhaits'); if (on) await api.wishAdd(+id, r); else await api.wishDel(+id); }
R.souhaits = {
  nav: 'coll',
  html: () => hdr('Souhaits', 'CARTES RECHERCHÉES', 'back') + '<div id="wsx"><div class="onl-load"><span class="spin" aria-hidden="true"></span>Connexion…</div></div>',
  mount: async () => {
    const el = document.getElementById('wsx'); if (!el) return;
    try {
      const me = await whoami(); if (!me) { el.innerHTML = '<div class="pn empty">Connecte-toi à ton compte en ligne pour ta liste de souhaits. <a href="#/compte">Mon compte ›</a></div>'; return; }
      const [W, fr, H] = await Promise.all([api.wishes(), api.friends(me.id), api.myHits().catch(() => [])]); await ensure([...W.map(w => w.card_id), ...H.map(h => h.card_id)]).catch(() => {}); if (!document.body.contains(el)) return;
      const { wishLabel } = await import('./booster.js');
      const friends = fr.filter(f => f.status === 'accepted').map(f => f.who), who = id => friends.find(f => f.id === id);
      const mine = W.filter(w => w.user_id === me.id), theirs = W.filter(w => w.user_id !== me.id && who(w.user_id)), canGive = theirs.filter(w => have(w.card_id)), other = theirs.filter(w => !have(w.card_id));
      const hits = H.filter(h => who(h.finder));
      const row = (w, right) => `<div class="pn row-p tr-o">${pic(w.card_id)}<span class="grow nm">${esc(cname(w.card_id))}<span class="sb">${w.user_id === me.id ? esc(wishLabel(w.rarity)) : 'cherchée par ' + esc(who(w.user_id).pseudo) + (w.rarity ? ' · ' + esc(wishLabel(w.rarity)) : '')}${have(w.card_id) ? ` · tu en as ${have(w.card_id)}` : ''}</span></span>${right}</div>`;
      const hitRow = h => `<div class="pn row-p tr-o wsh-hit">${pic(h.card_id)}<span class="grow nm">${esc(cname(h.card_id))}<span class="sb">\ue010 ${esc(who(h.finder).pseudo)} l’a obtenue${h.rarity ? ' en ' + esc(RFR[h.rarity] || h.rarity) : ''}</span></span><button class="pg sm" data-ask="${h.card_id}" data-from="${h.finder}">Lui proposer un échange</button><button class="lnk" data-hd="${h.id}" aria-label="Masquer">\ue006</button></div>`;
      el.innerHTML = cols('mid', `${hits.length ? sec('Trouvées par tes amis', `<span class="lab" style="order:3">${hits.length}</span>`) + hits.map(hitRow).join('') : ''}${sec('Mes souhaits', mine.length ? `<span class="lab" style="order:3">${mine.length}</span>` : '')}${mine.length ? mine.map(w => row(w, `<button class="lnk danger" data-del="${w.card_id}" aria-label="Retirer">\ue006</button>`)).join('') : '<p class="sb">Ouvre la fiche d’une carte et touche « \ue00a Je la cherche ». Tes amis la verront ici.</p>'}`,
        `${sec('Tes amis cherchent, tu l’as', canGive.length ? `<span class="lab" style="order:3">${canGive.length}</span>` : '')}${canGive.length ? canGive.map(w => row(w, `<button class="pg sm" data-give="${w.card_id}" data-to="${w.user_id}">Proposer</button>`)).join('') : '<p class="sb">Aucune carte cherchée par tes amis dans ta collection.</p>'}
        ${other.length ? sec('Tes amis cherchent aussi') + other.slice(0, 30).map(w => row(w, '')).join('') : ''}`);
      el.onclick = async e => { const b = e.target.closest('button'); if (!b) return;
        try { if (b.dataset.del) { b.disabled = true; await api.wishDel(+b.dataset.del); toast('Retirée de tes souhaits'); render(); }
          if (b.dataset.hd) { b.disabled = true; await api.hitDel(+b.dataset.hd); render(); }
          if (b.dataset.ask) proposeSheet(who(b.dataset.from), null, +b.dataset.ask); // je donne une de mes cartes contre la sienne
          if (b.dataset.give) { const id = +b.dataset.give; proposeSheet(who(b.dataset.to), [id, lowest(id)]); } } catch (er) { toast(er.message); b.disabled = false; } };
    } catch (e) { el.innerHTML = '<div class="pn empty">Impossible de charger les souhaits (connexion ?)</div>'; }
  }
};
