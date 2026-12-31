// Tournois entre amis : tableau à élimination pour 4 ou 8 joueurs, avec les duels en ligne sur le plateau.
// Le serveur garde tout (tables tournaments / tournament_players / tournament_matches, accessibles seulement par les fonctions tournament_*) :
// inscription des amis de l'organisateur, tirage au sort, et chaque résultat de duel (duel_results) fait avancer le gagnant tout seul.
import { esc, toast, sheet, closeSheet, confirmBox } from './core.js';
import { R, render } from './screens.js';
import { hdr, sec, seg } from './ui.js';
import { api, whoami, pav } from './online.js';

const loader = '<div class="onl-load"><span class="spin" aria-hidden="true"></span>Connexion…</div>';
const go = h => { location.hash = h; };
const RNAME = (r, n) => r === n ? 'Finale' : r === n - 1 ? 'Demi-finales' : r === n - 2 ? 'Quarts de finale' : 'Tour ' + r;
const ST = { open: 'Inscriptions ouvertes', running: 'En cours', done: 'Terminé' };
let timer = null;
const stop = () => { clearInterval(timer); timer = null; };

R.tournois = {
  nav: 'social',
  html: () => hdr('Tournois', 'ENTRE AMIS', 'back') + `<div id="tnx">${loader}</div>`,
  leave: stop,
  mount: async () => {
    const el = document.getElementById('tnx'); if (!el) return;
    try {
      const me = await whoami(); if (!me) { el.innerHTML = '<div class="pn empty">Connecte-toi à ton compte en ligne pour jouer des tournois avec tes amis. <a href="#/compte">Mon compte ›</a></div>'; return; }
      const L = await api.tournaments(); if (!document.body.contains(el)) return;
      const row = t => `<a class="pn row-p tn-r" href="#/tournoi/${esc(t.id)}"><span class="tn-ic" aria-hidden="true">${t.status === 'done' ? '\ue008' : '\ue000'}</span><div class="grow" style="min-width:0"><div class="nm ell">${esc(t.name)}</div>
        <div class="sb ell">${t.status === 'done' && t.winner ? 'Vainqueur : ' + esc(t.winner) : ST[t.status]} · ${t.n}/${t.size} joueurs · par ${esc(t.host_pseudo)}</div></div>${t.todo ? '<b class="tr-n">À toi</b>' : ''}${!t.mine && t.status === 'open' ? '<span class="pg sm">Rejoindre</span>' : '<span class="chev2">›</span>'}</a>`;
      const mine = L.filter(t => t.mine), open = L.filter(t => !t.mine);
      el.innerHTML = `<div class="tn">${'<button class="pg big" id="tnew">＋ Créer un tournoi</button>'}
        ${open.length ? sec('Tes amis t’invitent') + `<div class="list">${open.map(row).join('')}</div>` : ''}
        ${sec('Mes tournois')}${mine.length ? `<div class="list">${mine.map(row).join('')}</div>` : '<div class="pn empty">Aucun tournoi pour l’instant. Crée-en un : tes amis le verront ici et pourront s’inscrire.</div>'}</div>`;
      el.querySelector('#tnew').onclick = () => createSheet();
    } catch (e) { el.innerHTML = `<div class="pn empty">${esc(e.message || 'Tournois indisponibles (connexion ?)')}</div>`; }
  }
};

function createSheet() {
  const el = sheet(`<div class="gt h2 center" style="margin-bottom:12px">Nouveau tournoi</div>
    <label class="fld"><span>Nom du tournoi</span><input class="inp" id="tnm" maxlength="40" placeholder="Coupe des Pharaons"></label>
    <div class="lab" style="margin:12px 0 6px">NOMBRE DE JOUEURS</div>${seg('tsz', [['4', '4 joueurs'], ['8', '8 joueurs']], '4')}
    <p class="sb" style="margin:10px 0 0">Duels en 1 contre 1 sur le plateau, élimination directe. Tes amis s’inscrivent depuis Social › Tournois ; tu lances quand c’est complet.</p>
    <button class="pg" id="tgo" style="margin-top:14px">Créer</button>`);
  let size = 4;
  el.addEventListener('click', async e => {
    const s = e.target.closest('[data-seg=tsz] [data-v]'); if (s) { size = +s.dataset.v; s.parentElement.querySelectorAll('[data-v]').forEach(b => b.classList.toggle('on', b === s)); return; }
    if (e.target.closest('#tgo')) { const b = e.target.closest('#tgo'); b.disabled = true;
      try { const id = await api.tCreate(el.querySelector('#tnm').value.trim() || 'Tournoi', size); closeSheet(); go('#/tournoi/' + id); } catch (er) { toast(er.message); b.disabled = false; } }
  });
}

R.tournoi = {
  nav: 'social',
  html: () => hdr('Tournoi', 'ENTRE AMIS', 'back') + `<div id="tnx">${loader}</div>`,
  leave: stop,
  mount: async id => {
    const el = document.getElementById('tnx'); if (!el) return; stop();
    const me = await whoami(); if (!me) { el.innerHTML = '<div class="pn empty">Connecte-toi à ton compte en ligne. <a href="#/compte">Mon compte ›</a></div>'; return; }
    let last = '';
    const load = async () => {
      if (!document.body.contains(el)) return stop();
      let t; try { t = await api.tournament(id); } catch (e) { if (!last) el.innerHTML = `<div class="pn empty">${esc(e.message || 'Tournoi indisponible')}</div>`; return; }
      if (!t) { el.innerHTML = '<div class="pn empty">Ce tournoi n’existe plus.</div>'; return stop(); }
      const key = JSON.stringify(t); if (key === last) return; last = key; draw(t, me, el);
    };
    await load(); timer = setInterval(load, 8000); // le tableau se met à jour pendant que les matchs se jouent
    el.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return; const t = JSON.parse(last || 'null'); if (!t) return;
      try {
        if (b.id === 'tjoin') { b.disabled = true; await api.tJoin(id); last = ''; await load(); toast('Inscrit !'); }
        if (b.id === 'tleave') { if (!await confirmBox(t.host === me.id ? 'Supprimer ce tournoi pour tout le monde ?' : 'Quitter ce tournoi ?', t.host === me.id ? 'Supprimer' : 'Quitter', true)) return; await api.tLeave(id); go('#/tournois'); }
        if (b.id === 'tstart') { b.disabled = true; await api.tStart(id); last = ''; await load(); toast('\ue008 Le tournoi commence !'); }
        if (b.id === 'tshare') { const txt = `Inscris-toi à mon tournoi Versus « ${t.name} » : Social › Tournois`; if (navigator.share) navigator.share({ text: txt, url: location.origin + '/#/tournoi/' + id }).catch(() => {}); else { await navigator.clipboard?.writeText(txt); toast('Invitation copiée'); } }
        if (b.dataset.play) { b.disabled = true; await playMatch(t, +b.dataset.play, me); b.disabled = false; }
      } catch (er) { toast(er.message || 'Action impossible'); b.disabled = false; }
    };
  }
};

function draw(t, me, el) {
  const P = Object.fromEntries(t.players.map(p => [p.id, p])); const nR = Math.log2(t.size);
  const who = (id, m) => { const p = P[id]; const won = m.winner && m.winner === id, lost = m.winner && id && m.winner !== id;
    return `<div class="tm-p ${won ? 'won' : ''} ${lost ? 'lost' : ''} ${id === me.id ? 'me' : ''}">${p ? pav(p, 24) : '<span class="tm-q" aria-hidden="true">?</span>'}<span class="ell">${p ? esc(p.pseudo) : 'À déterminer'}</span>${won ? '<i aria-label="gagnant">\ue007</i>' : ''}</div>`; };
  const card = m => { const mine = m.status === 'ready' && [m.p1, m.p2].includes(me.id);
    return `<div class="pn tm ${m.status} ${mine ? 'mine' : ''}">${who(m.p1, m)}${who(m.p2, m)}${mine ? `<button class="pg sm" data-play="${m.id}">\ue000 Jouer mon match</button>` : m.status === 'ready' ? '<span class="sb tm-s">À jouer</span>' : ''}</div>`; };
  const champ = t.winner && P[t.winner];
  const head = `<div class="pn tn-h"><div class="grow" style="min-width:0"><div class="gt tn-n ell">${esc(t.name)}</div><div class="sb">${ST[t.status]} · ${t.players.length}/${t.size} joueurs · organisé par ${esc(P[t.host]?.pseudo || '?')}</div></div>${t.status === 'open' ? '<button class="pg sm dark" id="tshare">Inviter</button>' : ''}</div>`;
  if (t.status === 'open') {
    const inn = t.players.some(p => p.id === me.id), host = t.host === me.id, full = t.players.length >= t.size;
    el.innerHTML = `<div class="tn">${head}${sec('Inscrits', `<span class="lab" style="order:3">${t.players.length}/${t.size}</span>`)}
      <div class="tn-pl">${t.players.map(p => `<div class="tn-pp">${pav(p, 44)}<span class="ell">${esc(p.pseudo)}</span></div>`).join('')}${Array.from({ length: t.size - t.players.length }, () => '<div class="tn-pp off"><span class="tn-e" aria-hidden="true">+</span><span>Place libre</span></div>').join('')}</div>
      ${!inn ? `<button class="pg big" id="tjoin" ${full ? 'disabled' : ''}>${full ? 'Complet' : 'M’inscrire'}</button>` : host ? `<button class="pg big" id="tstart" ${full ? '' : 'disabled'}>${full ? '\ue008 Lancer le tournoi' : `En attente de ${t.size - t.players.length} joueur${t.size - t.players.length > 1 ? 's' : ''}`}</button>` : '<p class="sb center">Tu es inscrit. Le tournoi commence quand l’organisateur le lance.</p>'}
      ${inn ? `<button class="lnk danger" id="tleave" style="display:block;margin:12px auto 0">${host ? 'Supprimer le tournoi' : 'Quitter le tournoi'}</button>` : ''}</div>`;
    return;
  }
  const rounds = Array.from({ length: nR }, (_, i) => i + 1);
  el.innerHTML = `<div class="tn">${head}${champ ? `<div class="pn tn-w"><span class="tn-cup" aria-hidden="true">\ue008</span>${pav(champ, 56)}<div><div class="lab">VAINQUEUR</div><div class="gt tn-wn">${esc(champ.pseudo)}</div></div></div>` : ''}
    <div class="tb" style="--n:${nR}">${rounds.map(r => `<div class="tb-c"><div class="lab tb-l">${RNAME(r, nR)}</div><div class="tb-m">${t.matches.filter(m => m.round === r).map(card).join('')}</div></div>`).join('')}</div>
    <p class="sb center" style="margin-top:10px">Chaque match se joue en 1 contre 1 sur le plateau. Le gagnant avance tout seul dans le tableau.</p></div>`;
}

// jouer mon match : une seule salle par match (le serveur garde la première), l'adversaire reçoit l'invitation habituelle
async function playMatch(t, mid, me) {
  const m = t.matches.find(x => x.id === mid); if (!m) return; const opp = m.p1 === me.id ? m.p2 : m.p1; const oppP = t.players.find(p => p.id === opp);
  if (m.room) { const r = await api.room(m.room).catch(() => null); if (r && r.status !== 'done') { if (!r.players.some(p => p.id === me.id)) await api.joinRoom(r, me.id, '', '2A'); return go('#/room/' + r.id); } }
  const r = await api.createRoom(me.id, '1v1', '', { mode: 'sim', start: 8000, tmatch: String(mid), tname: String(t.name).slice(0, 40), res: { [opp]: { seat: '2A', pseudo: oppP?.pseudo || '' } } });
  const use = await api.tClaim(mid, r.id);
  if (use !== r.id) { await api.closeRoom(r.id).catch(() => {}); const r2 = await api.room(use); if (!r2.players.some(p => p.id === me.id)) await api.joinRoom(r2, me.id, '', '2A'); return go('#/room/' + use); }
  await api.invite(opp, 'room', r.id, '2A').catch(() => {});
  go('#/room/' + r.id);
}
