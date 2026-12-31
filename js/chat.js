// Versus — messagerie entre amis (à deux, en groupe, par équipe) et decks entre amis (voir, demander l'accès, partager, ajouter)
import * as VIT from './vitrine.js';
import { S, esc, save, toast, sheet, closeSheet, confirmBox, uid, buzz } from './core.js';
import { refreshBal, giveBtn, giveSheet } from './ogors.js';
import { R, render } from './screens.js';
import { cols, hdr, sec, avatar, medal, curVer, deckCounts } from './ui.js';
import { ensure, cname, img } from './cards.js';
import { sound } from './fx.js';
import { api, ON, whoami, pav, refreshNotif } from './online.js';

const go = h => { location.hash = h; };
const loader = '<div class="onl-load"><span class="spin" aria-hidden="true"></span>Connexion…</div>';
const box = () => document.getElementById('onl');
const needMe = async () => { const m = await whoami(); if (!m) { go('#/compte?next=' + encodeURIComponent(location.hash.slice(1))); return null; } return m; };
const run = fn => () => { fn().catch(e => toast(e.message || 'Erreur réseau')).finally(() => { if (ON.me) refreshNotif(); }); };
const hm = d => { const t = new Date(d), n = new Date(); const same = t.toDateString() === n.toDateString(); return same ? t.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : t.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); };
const count = o => Object.values(o || {}).reduce((a, b) => a + b, 0);

// nom et image d'une discussion
function chatTitle(c, me) {
  const others = (c.members || []).filter(m => m.id !== me.id);
  if (c.kind === 'dm') return { name: others[0]?.pseudo || 'Discussion', pic: pav(others[0], 46) };
  const pic = `<span class="ch-duo">${others.slice(0, 2).map(m => pav(m, 30)).join('')}</span>`;
  return { name: (c.kind === 'team' ? '\ue029 ' : '') + (c.name || others.map(m => m.pseudo).join(', ') || 'Groupe'), pic };
}
const preview = (c, me) => { if (!c.last_kind) return 'Aucun message'; const who = c.last_sender === me.id ? 'Toi : ' : ''; return who + (c.last_kind === 'deck' ? '\ue01b Deck partagé' : c.last_kind === 'deck_request' ? '\ue01c Demande d’accès à un deck' : (c.last_body || '')); };
export const chatRow = (c, me) => { const t = chatTitle(c, me); return `<a class="pn row-p chat-row ${c.unread ? 'unread' : ''}" href="#/chat/${c.id}">${t.pic}<div class="grow" style="min-width:0"><div class="row" style="gap:6px"><div class="nm ell grow">${esc(t.name)}</div><span class="sb num">${hm(c.last_at)}</span></div><div class="sb ell">${esc(preview(c, me))}</div></div>${c.unread ? `<b class="ch-unread">${c.unread > 9 ? '9+' : c.unread}</b>` : ''}</a>`; };

/* ---------- Liste des discussions ---------- */
R.chats = {
  nav: 'social',
  html: () => hdr('Messages', 'TES DISCUSSIONS', 'back', '<button class="ib" data-act="grp" aria-label="Nouveau groupe">＋</button>') + `<div id="onl">${loader}</div>`,
  mount: run(async () => {
    const me = await needMe(); if (!me) return; const el = box(); if (!el) return;
    const list = await api.chats();
    el.innerHTML = cols('one', `<button class="pg dark md port-only" data-act="grp" style="margin-bottom:12px">＋ Nouveau groupe</button>` + (list.length ? `<div class="list duo-l">${list.map(c => chatRow(c, me)).join('')}</div>` : `<div class="pn empty"><b>Aucune discussion</b>Ouvre la page d’un ami dans Social et touche « Message », ou crée un groupe.</div>`));
  }),
  act: { grp: () => groupSheet() }
};
// nouveau groupe : un nom et des amis
async function groupSheet(chatId, already = []) {
  const me = await whoami(); if (!me) return;
  const fr = (await api.friends(me.id)).filter(f => f.status === 'accepted' && !already.includes(f.who.id));
  if (!fr.length) return toast(chatId ? 'Tous tes amis sont déjà dans le groupe' : 'Ajoute d’abord des amis pour créer un groupe');
  const pick = new Set();
  const el = sheet(`<div class="gt h2 center">${chatId ? 'Ajouter au groupe' : 'Nouveau groupe'}</div>
    ${chatId ? '' : '<label class="fld" style="margin-top:12px"><span>Nom du groupe</span><input class="inp" id="gname" maxlength="40" placeholder="ex. Les Duellistes du jeudi"></label>'}
    <div class="lab" style="margin:12px 0 6px">AMIS</div><div class="list pick-fr">${fr.map(f => `<button class="pn row-p fr-pick" data-u="${f.who.id}" aria-pressed="false">${pav(f.who, 40)}<div class="grow nm ell" style="text-align:left">${esc(f.who.pseudo)}</div><span class="ck" aria-hidden="true"></span></button>`).join('')}</div>
    <button class="pg" id="gok" style="margin-top:14px" disabled>${chatId ? 'Ajouter' : 'Créer le groupe'}</button>`);
  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-u]'); if (b) { const u = b.dataset.u; pick.has(u) ? pick.delete(u) : pick.add(u); b.setAttribute('aria-pressed', pick.has(u)); b.classList.toggle('on', pick.has(u)); el.querySelector('#gok').disabled = !pick.size; buzz(5); return; }
    if (e.target.id === 'gok') {
      e.target.disabled = true;
      try {
        if (chatId) { await api.addMembers(chatId, [...pick]); await api.send(chatId, 'info', 'a ajouté ' + fr.filter(f => pick.has(f.who.id)).map(f => f.who.pseudo).join(', ')); closeSheet(); render(); }
        else { const name = (el.querySelector('#gname').value.trim() || fr.filter(f => pick.has(f.who.id)).map(f => f.who.pseudo).concat(me.pseudo).join(', ')).slice(0, 40); const id = await api.createGroup(me.id, name, [...pick]); await api.send(id, 'info', 'a créé le groupe'); closeSheet(); sound('badge'); go('#/chat/' + id); }
      } catch (er) { toast(er.message); e.target.disabled = false; }
    }
  });
}

/* ---------- Une discussion ---------- */
let CH = null; // discussion ouverte
R.chat = {
  full: true,
  html: () => `<div class="chat-scr"><div class="chat-hd"><button class="ib" data-back aria-label="Retour">‹</button><div class="grow chat-ttl" id="cht"><span class="sb">Chargement…</span></div><button class="ib" id="chm" aria-label="Options de la discussion" hidden>⋯</button></div>
    <div class="chat-list" id="chl" aria-live="polite"><div class="onl-load"><span class="spin"></span></div></div>
    <form class="chat-in" id="chf"><input class="inp" id="chx" maxlength="1000" placeholder="Écris un message…" autocomplete="off" enterkeyhint="send"><button class="pg sm" type="submit" aria-label="Envoyer">\ue034</button></form></div>`,
  leave: () => { CH = null; },
  mount: id => run(async () => {
    const me = await needMe(); if (!me) return;
    const scr = document.querySelector('.chat-scr'); scr.querySelector('[data-back]').onclick = () => history.length > 1 ? history.back() : go('#/chats');
    const info = await api.chatInfo(id); const mem = Object.fromEntries(info.chat_members.map(m => [m.user_id, m.p]));
    const [msgs, reqs] = await Promise.all([api.messages(id), api.deckReqs().catch(() => [])]);
    CH = { id, me, info, mem, msgs, reqs: Object.fromEntries(reqs.map(r => [r.id, r])) };
    const t = chatTitle({ kind: info.kind, name: info.name, members: info.chat_members.map(m => m.p) }, me);
    scr.querySelector('#cht').innerHTML = `${t.pic}<div style="min-width:0"><div class="nm ell">${esc(t.name)}</div><div class="sb ell">${info.kind === 'dm' ? 'Discussion privée' : info.chat_members.length + ' membres · ' + esc(info.chat_members.map(m => m.p.pseudo).join(', '))}</div></div>`;
    const om = scr.querySelector('#chm'); om.hidden = info.kind !== 'group'; om.onclick = () => groupMenu();
    paintMsgs(true); api.markRead(id).then(refreshNotif).catch(() => {});
    scr.querySelector('#chf').onsubmit = async e => { e.preventDefault(); const x = scr.querySelector('#chx'); const v = x.value.trim(); if (!v) return; x.value = ''; try { const m = await api.send(id, 'text', v); addMsg(m); } catch (er) { toast(er.message); x.value = v; } };
    scr.querySelector('#chl').onclick = onMsgClick;
  })()
};
function addMsg(m) { if (!CH || CH.msgs.some(x => x.id === m.id)) return; CH.msgs.push(m); paintMsgs(true); }
addEventListener('versus-msg', async e => {
  const m = e.detail; if (!m) return;
  if (CH && m.chat_id === CH.id) { if (m.kind === 'deck_request' || m.kind === 'deck') CH.reqs = Object.fromEntries((await api.deckReqs().catch(() => [])).map(r => [r.id, r])); addMsg(m); api.markRead(CH.id).then(refreshNotif).catch(() => {}); if (m.sender !== CH.me.id) buzz(8); return; }
  if (ON.me && m.sender !== ON.me.id && !location.hash.startsWith('#/chat/')) { const who = (await api.chats().catch(() => [])).find(c => c.id === m.chat_id)?.members?.find(x => x.id === m.sender)?.pseudo || 'Un ami';
    sound('badge'); toast('\ue016 ' + who + ' : ' + (m.kind === 'deck' ? 't’a envoyé un deck' : m.kind === 'deck_request' ? 'demande l’accès à un de tes decks' : (m.body || '').slice(0, 60))); }
});
function bubble(m) {
  const mine = m.sender === CH.me.id; const who = CH.mem[m.sender]; const group = CH.info.kind !== 'dm';
  if (m.kind === 'info') return `<div class="msg-info">${esc(who?.pseudo || '?')} ${esc(m.body || '')}</div>`;
  let inner;
  if (m.kind === 'deck') { const d = m.data || {}; const added = S.data.addedDecks?.[m.id];
    inner = `<div class="msg-deck">${d.cover ? `<img src="${img(d.cover)}" alt="">` : '<span class="md-ph">\ue01b</span>'}<div class="grow" style="min-width:0"><div class="nm ell">${esc(d.name || 'Deck')}</div><div class="sb">${count(d.main)} cartes${count(d.extra) ? ' · Extra ' + count(d.extra) : ''}${count(d.side) ? ' · Side ' + count(d.side) : ''}</div></div></div>
      <div class="md-a"><button class="pg sm dark" data-see="${m.id}">Voir</button>${mine ? '' : added ? `<a class="pg sm" href="#/deck/${added}">\ue007 Dans mes decks</a>` : `<button class="pg sm" data-add="${m.id}">＋ Ajouter le deck</button>`}</div>`; }
  else if (m.kind === 'deck_request') { const d = m.data || {}; const r = CH.reqs[d.req]; const st = r?.status || 'pending'; const owner = r ? r.owner === CH.me.id : !mine;
    inner = `<div class="msg-req"><b>\ue01c Demande d’accès</b><span>${mine ? 'Tu demandes' : esc(who?.pseudo || '?') + ' demande'} une copie du deck « ${esc(d.name || '?')} »</span></div>
      ${st === 'pending' ? (owner ? `<div class="md-a"><button class="pg sm" data-ok="${d.req}">Accepter</button><button class="pg sm dark" data-no="${d.req}">Refuser</button></div>` : '<div class="md-st">En attente de réponse…</div>') : `<div class="md-st ${st}">${st === 'accepted' ? '\ue007 Accès accepté' : '\ue006 Accès refusé'}</div>`}`; }
  else inner = `<p>${esc(m.body || '')}</p>`;
  return `<div class="msg ${mine ? 'me' : ''}">${!mine && group ? `<span class="msg-av">${pav(who, 28)}</span>` : ''}<div class="msg-b">${!mine && group ? `<b class="msg-n">${esc(who?.pseudo || '?')}</b>` : ''}${inner}<time>${hm(m.created_at)}</time></div></div>`;
}
function paintMsgs(bottom) {
  const l = document.getElementById('chl'); if (!l || !CH) return;
  l.innerHTML = (CH.msgs.length >= 40 && !CH.allOld ? '<button class="lnk" data-older style="display:block;margin:4px auto 10px">Messages plus anciens</button>' : '') + (CH.msgs.length ? CH.msgs.map(bubble).join('') : '<div class="pn empty" style="margin:auto 0"><b>Aucun message</b>Dis bonjour \ue03e</div>');
  if (bottom) l.scrollTop = l.scrollHeight;
}
async function onMsgClick(e) {
  const b = e.target.closest('button'); if (!b || !CH) return; const msg = id => CH.msgs.find(m => m.id === +id);
  try {
    if (b.dataset.older != null) { const old = await api.messages(CH.id, CH.msgs[0]?.created_at); if (old.length < 40) CH.allOld = true; CH.msgs = [...old, ...CH.msgs]; paintMsgs(false); return; }
    if (b.dataset.see) return deckView(msg(b.dataset.see)?.data);
    if (b.dataset.add) { const m = msg(b.dataset.add); const id = addDeckCopy(m.data, CH.mem[m.sender]?.pseudo); (S.data.addedDecks ||= {})[m.id] = id; save(); paintMsgs(false); sound('badge'); toast('\ue007 « ' + (m.data?.name || 'Deck') + ' » ajouté à tes decks'); return; }
    if (b.dataset.ok || b.dataset.no) { const ok = !!b.dataset.ok; const r = CH.reqs[+(b.dataset.ok || b.dataset.no)]; if (!r) return;
      if (ok) { const d = S.data.decks.find(x => String(x.id) === r.deck_id); if (!d) return toast('Ce deck n’existe plus sur ton téléphone');
        await api.answerDeck(r.id, true); await api.send(CH.id, 'deck', null, deckSnap(d, r.id)); }
      else { await api.answerDeck(r.id, false); await api.send(CH.id, 'info', 'a refusé l’accès au deck « ' + r.deck_name + ' »'); }
      r.status = ok ? 'accepted' : 'refused'; CH.msgs = await api.messages(CH.id); paintMsgs(true); toast(ok ? 'Deck envoyé' : 'Demande refusée'); }
  } catch (er) { toast(er.message); }
}
function groupMenu() {
  const info = CH.info; const el = sheet(`<div class="gt h2 center" style="margin-bottom:12px">${esc(info.name || 'Groupe')}</div><div class="list">${info.chat_members.map(m => `<div class="pn row-p">${pav(m.p, 36)}<div class="grow nm ell">${esc(m.p.pseudo)}</div></div>`).join('')}</div>
    <div class="col" style="margin-top:12px"><button class="pg dark md" data-x="add">Ajouter des amis</button><button class="pg dark md" data-x="ren">Renommer</button><button class="pg red md" data-x="out">Quitter le groupe</button></div>`);
  el.addEventListener('click', async e => {
    const x = e.target.closest('[data-x]')?.dataset.x; if (!x) return;
    try {
      if (x === 'add') { closeSheet(); setTimeout(() => groupSheet(CH.id, info.chat_members.map(m => m.user_id)), 300); }
      if (x === 'ren') { const n = prompt('Nom du groupe', info.name || ''); if (n?.trim()) { await api.renameChat(CH.id, n.trim().slice(0, 40)); await api.send(CH.id, 'info', 'a renommé le groupe « ' + n.trim().slice(0, 40) + ' »'); closeSheet(); render(); } }
      if (x === 'out') { closeSheet(); if (await confirmBox('Quitter ce groupe ? Tu ne verras plus ses messages.', 'Quitter', true)) { await api.send(CH.id, 'info', 'a quitté le groupe'); await api.leaveChat(CH.id, CH.me.id); go('#/chats'); } }
    } catch (er) { toast(er.message); }
  });
}

/* ---------- Decks : copie, aperçu, partage ---------- */
// une copie figée de la version actuelle (le destinataire en fait ce qu'il veut)
export function deckSnap(d, req) { const v = curVer(d); return { name: String(d.name).slice(0, 40), cover: d.cover ? +d.cover : null, main: v.main, extra: v.extra, side: v.side, ...(req ? { req } : {}) }; }
function addDeckCopy(data, from) {
  const d = { id: uid(), name: String(data?.name || 'Deck').slice(0, 30), created: Date.now(), cover: data?.cover || null, notes: from ? 'Copié depuis le deck de ' + from + '.' : '', archived: false, vers: [{ n: 1, date: Date.now(), main: { ...(data?.main || {}) }, extra: { ...(data?.extra || {}) }, side: { ...(data?.side || {}) }, changes: [] }] };
  S.data.decks.push(d); save(); return d.id;
}
async function deckView(data, title) {
  if (!data) return; const ids = [...new Set([...Object.keys(data.main || {}), ...Object.keys(data.extra || {}), ...Object.keys(data.side || {})].map(Number))]; await ensure(ids).catch(() => {});
  const zone = (lab, o) => Object.keys(o || {}).length ? `<div class="lab" style="margin:12px 0 6px">${lab} · ${count(o)}</div><div class="dv-list">${Object.entries(o).sort((a, b) => cname(a[0]).localeCompare(cname(b[0]))).map(([id, q]) => `<div class="dv-it"><img src="${img(+id)}" alt="" loading="lazy"><span class="ell">${esc(cname(id))}</span><b>×${q}</b></div>`).join('')}</div>` : '';
  sheet(`<div class="gt h2 center">${esc(title || data.name || 'Deck')}</div>${zone('MAIN DECK', data.main)}${zone('EXTRA DECK', data.extra)}${zone('SIDE DECK', data.side)}`);
}
// bouton « Partager » d'un deck : choisir des amis, le deck leur arrive dans la discussion
export async function shareDeck(deckId) {
  const d = S.data.decks.find(x => x.id === deckId); if (!d) return;
  const me = await whoami(); if (!me) { toast('Crée ton compte pour partager tes decks'); return go('#/compte?next=decks'); }
  const fr = (await api.friends(me.id).catch(() => [])).filter(f => f.status === 'accepted'); if (!fr.length) return toast('Ajoute d’abord des amis dans Social');
  const pick = new Set(); const c = deckCounts(curVer(d));
  const el = sheet(`<div class="gt h2 center">Partager « ${esc(d.name)} »</div><p class="sb center" style="margin:4px 0 12px">${c.main} cartes${c.extra ? ' · Extra ' + c.extra : ''}${c.side ? ' · Side ' + c.side : ''} · tes amis reçoivent une copie dans votre discussion</p>
    <div class="list pick-fr">${fr.map(f => `<button class="pn row-p fr-pick" data-u="${f.who.id}" aria-pressed="false">${pav(f.who, 40)}<div class="grow nm ell" style="text-align:left">${esc(f.who.pseudo)}</div><span class="ck" aria-hidden="true"></span></button>`).join('')}</div>
    <button class="pg" id="sok" style="margin-top:14px" disabled>Envoyer</button>`);
  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-u]'); if (b) { const u = b.dataset.u; pick.has(u) ? pick.delete(u) : pick.add(u); b.classList.toggle('on', pick.has(u)); b.setAttribute('aria-pressed', pick.has(u)); const ok = el.querySelector('#sok'); ok.disabled = !pick.size; ok.textContent = pick.size ? `Envoyer à ${pick.size} ami${pick.size > 1 ? 's' : ''}` : 'Envoyer'; buzz(5); return; }
    if (e.target.id === 'sok') { e.target.disabled = true; e.target.textContent = 'Envoi…';
      try { for (const u of pick) { const ch = await api.openDm(u); await api.send(ch, 'deck', null, deckSnap(d)); } closeSheet(); sound('badge'); toast(`\ue020 Deck envoyé à ${pick.size} ami${pick.size > 1 ? 's' : ''}`); }
      catch (er) { toast(er.message); e.target.disabled = false; e.target.textContent = 'Envoyer'; } }
  });
}

/* ---------- Page d'un ami : message, ses decks ---------- */
R.ami = {
  nav: 'social',
  html: () => hdr('Ami', 'VERSUS EN LIGNE') + `<div id="onl">${loader}</div>`,
  mount: id => run(async () => {
    const me = await needMe(); if (!me) return; const el = box(); if (!el) return;
    const f = (await api.friends(me.id)).find(x => x.who.id === id && x.status === 'accepted'); if (!f) { el.innerHTML = '<div class="pn empty">Cet ami n’est pas (ou plus) dans ta liste.</div>'; return; }
    const [decks, reqs] = await Promise.all([api.friendShared(id).catch(() => []), api.deckReqs().catch(() => [])]);
    const myReq = Object.fromEntries(reqs.filter(r => r.owner === id && r.requester === me.id).map(r => [r.deck_id, r]));
    await Promise.all([ensure(decks.map(d => d.cover).filter(Boolean)).catch(() => {}), refreshBal()]);
    el.innerHTML = cols('mid ami', `<div class="center">${pav(f.who, 92)}<div class="gt" style="font-size:24px;margin-top:8px">${esc(f.who.pseudo)}</div><div class="sb">Ami</div></div>${VIT.html(f.who.avatar?.show) ? sec('Sa vitrine') + VIT.html(f.who.avatar?.show) : ''}
      <button class="pg big" data-dm style="margin-top:14px">\ue016 Message</button><button class="pg md dark" data-trade style="margin-top:10px;width:100%">\ue012 Proposer un échange</button>${giveBtn()}`, `${sec('Ses decks', decks.length ? `<span class="lab" style="order:3">${decks.length}</span>` : '')}
      ${decks.length ? `<div class="list">${decks.map(d => { const r = myReq[d.id]; const st = r?.status;
        return `<div class="pn row-p fdeck">${d.cover ? `<img class="fd-img" src="${img(d.cover)}" alt="">` : '<span class="fd-img ph">\ue01b</span>'}<div class="grow" style="min-width:0"><div class="nm ell">${esc(d.name)}</div><div class="sb">${d.cards} cartes${d.hidden ? ' · \ue022 contenu masqué' : d.valid ? ' · \ue007 valide' : ''}</div>
          <div class="fd-a">${d.hidden ? '' : `<button class="pg sm dark" data-view="${esc(d.id)}">Voir</button>`}${st === 'pending' ? '<span class="md-st">Demande envoyée…</span>' : st === 'refused' ? '<span class="md-st refused">\ue006 Accès refusé</span>' : st === 'accepted' ? '<span class="md-st accepted">\ue007 Accès accepté · voir vos messages</span>' : `<button class="pg sm" data-req="${esc(d.id)}">\ue01c Demander une copie</button>`}</div></div></div>`; }).join('')}</div>`
        : '<div class="pn empty">Aucun deck partagé pour l’instant. Ses decks apparaissent quand il ouvre Versus avec la nouvelle version.</div>'}`);
    VIT.mount(el);
    el.onclick = async e => {
      const b = e.target.closest('button'); if (!b || b.closest('.vit')) return;
      try {
        if (b.dataset.ogive != null) return giveSheet(f.who);
        if (b.dataset.trade != null) return (await import('./trades.js')).proposeSheet(f.who);
        if (b.dataset.dm != null) { b.disabled = true; go('#/chat/' + await api.openDm(id)); }
        if (b.dataset.view) { const d = decks.find(x => x.id === b.dataset.view); deckView(d, d.name + ' · ' + f.who.pseudo); }
        if (b.dataset.req) { const d = decks.find(x => x.id === b.dataset.req); b.disabled = true;
          const rid = await api.requestDeck(id, d.id, d.name); const ch = await api.openDm(id); await api.send(ch, 'deck_request', null, { req: rid, deck_id: d.id, name: d.name });
          sound('badge'); toast('\ue01c Demande envoyée à ' + f.who.pseudo); render(); }
      } catch (er) { toast(er.message); b.disabled = false; }
    };
  })()
};
