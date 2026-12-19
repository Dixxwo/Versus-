// Versus en ligne : comptes, amis, salles de duel et PV en direct (Supabase)
import { S, esc, save, toast, sheet, closeSheet, confirmBox, uid, buzz } from './core.js';
import { R, render } from './screens.js';
import { hdr, sec, avatar, medal, seg, toneOf } from './ui.js';
const pav = (p, size) => p && p.avatar && p.avatar.kind && p.avatar.kind !== 'photo' ? avatar(p.avatar, size) : medal(p?.pseudo || '?', size, toneOf(p?.pseudo || ''));
const pubAv = () => { const a = S.data.profile.avatar || {}; return a.kind === 'photo' ? { kind: 'portrait', id: 'rival', ring: a.ring || 0 } : a; };
import { sound } from './fx.js';

const URL_SB = 'https://pmnqqkbhlufwjnzimrfm.supabase.co';
const KEY = 'sb_publishable_XbA2UvmSofTMCCP0V140NA_9vREjc2O';
const go = h => { location.hash = h; };

// ——— accès au serveur (remplaçable dans les tests) ———
let client = null, loading = null;
function sb() {
  if (client) return Promise.resolve(client);
  if (!loading) loading = new Promise((ok, ko) => {
    const s = document.createElement('script'); s.src = '/js/vendor/supabase.js?v=1';
    s.onload = () => { client = window.supabase.createClient(URL_SB, KEY, { auth: { persistSession: true, storageKey: 'versus-auth', autoRefreshToken: true } }); ok(client); };
    s.onerror = () => { loading = null; ko(new Error('hors ligne')); };
    document.head.appendChild(s);
  });
  return loading;
}
async function loginEmail(pseudo) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pseudo.trim().toLowerCase()));
  return 'p' + [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 40) + '@users.versus.app';
}
const fail = (e, def = 'Connexion impossible, réessaie') => { throw new Error(e?.message && /[a-zéè]/.test(e.message) && !/fetch|network/i.test(e.message) ? e.message : def); };
const PROF = 'id,pseudo,avatar';
const real = {
  async session() { const c = await sb(); const { data } = await c.auth.getSession(); const u = data.session?.user; if (!u) return null; const { data: p } = await c.from('profiles').select(PROF).eq('id', u.id).maybeSingle(); return p ? { id: u.id, pseudo: p.pseudo, avatar: p.avatar } : null; },
  async signup(pseudo, password, av) {
    const r = await fetch(URL_SB + '/functions/v1/signup', { method: 'POST', headers: { 'content-type': 'application/json', apikey: KEY }, body: JSON.stringify({ pseudo, password, avatar: av }) }).catch(() => null);
    if (!r) fail(null); const j = await r.json().catch(() => ({})); if (!r.ok) fail({ message: j.error }, 'Création impossible');
    return real.signin(pseudo, password);
  },
  async signin(pseudo, password) { const c = await sb(); const { error } = await c.auth.signInWithPassword({ email: await loginEmail(pseudo), password }); if (error) fail({ message: /invalid/i.test(error.message) ? 'Pseudo ou mot de passe incorrect' : '' }); return real.session(); },
  async signout() { const c = await sb(); await c.auth.signOut(); },
  async saveAvatar(id, av) { const c = await sb(); await c.from('profiles').update({ avatar: av }).eq('id', id); },
  async search(q, me) { const c = await sb(); const { data, error } = await c.from('profiles').select(PROF).ilike('pseudo', '%' + q.replace(/[%_\\]/g, m => '\\' + m) + '%').neq('id', me).limit(12); if (error) fail(error); return data; },
  async friends(me) {
    const c = await sb(); const { data, error } = await c.from('friendships').select('id,status,requester,addressee,a:profiles!friendships_requester_fkey(' + PROF + '),b:profiles!friendships_addressee_fkey(' + PROF + ')'); if (error) fail(error);
    return data.map(f => ({ id: f.id, status: f.status, mine: f.requester === me, who: f.requester === me ? f.b : f.a }));
  },
  async ask(me, other) { const c = await sb(); const { error } = await c.from('friendships').insert({ requester: me, addressee: other }); if (error) fail({ message: error.code === '23505' ? 'Demande déjà envoyée ou déjà amis' : '' }); },
  async accept(id) { const c = await sb(); const { error } = await c.from('friendships').update({ status: 'accepted' }).eq('id', id); if (error) fail(error); },
  async unfriend(id) { const c = await sb(); const { error } = await c.from('friendships').delete().eq('id', id); if (error) fail(error); },
  async createRoom(me, format, deck) {
    const c = await sb(); const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (let i = 0; i < 5; i++) {
      const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => A[b % A.length]).join('');
      const { data, error } = await c.from('rooms').insert({ code, host: me, format }).select('id,code').single();
      if (error?.code === '23505') continue; if (error) fail(error);
      const { error: e2 } = await c.from('room_players').insert({ room_id: data.id, user_id: me, team: 1, slot: 'A', deck_name: deck || '' }); if (e2) fail(e2);
      return data;
    }
    fail(null);
  },
  async findRoom(code) { const c = await sb(); const { data, error } = await c.from('rooms').select('id,code,format,status,host').eq('code', code.toUpperCase().replace(/[^A-Z0-9]/g, '')).maybeSingle(); if (error) fail(error); return data; },
  async joinRoom(room, me, deck) {
    const c = await sb();
    const { error } = await c.from('room_players').insert({ room_id: room.id, user_id: me, team: 2, slot: 'A', deck_name: deck || '' });
    if (error && error.code !== '23505') fail({ message: /row-level/i.test(error.message) ? 'Cette salle n’accepte plus de joueurs' : '' });
  },
  async room(id) {
    const c = await sb(); const [{ data: r, error }, { data: ps }] = await Promise.all([c.from('rooms').select('id,code,format,status,host,state').eq('id', id).maybeSingle(), c.from('room_players').select('user_id,team,slot,deck_name,ready,p:profiles(' + PROF + ')').eq('room_id', id).order('joined_at')]);
    if (error) fail(error); if (!r) return null;
    return { ...r, players: (ps || []).map(x => ({ id: x.user_id, team: x.team, slot: x.slot, deck: x.deck_name, ready: x.ready, pseudo: x.p?.pseudo || '?', avatar: x.p?.avatar || {} })) };
  },
  async setSeat(roomId, me, patch) { const c = await sb(); const { error } = await c.from('room_players').update(patch).eq('room_id', roomId).eq('user_id', me); if (error) fail(error); },
  async leave(roomId, me) { const c = await sb(); await c.from('room_players').delete().eq('room_id', roomId).eq('user_id', me); },
  async kick(roomId, who) { const c = await sb(); await c.from('room_players').delete().eq('room_id', roomId).eq('user_id', who); },
  async closeRoom(roomId) { const c = await sb(); await c.from('rooms').delete().eq('id', roomId); },
  async updateRoom(roomId, patch) { const c = await sb(); const { error } = await c.from('rooms').update(patch).eq('id', roomId); if (error) fail(error); },
  async friendRooms(ids) { if (!ids.length) return []; const c = await sb(); const { data } = await c.from('rooms').select('id,code,format,host,created_at').eq('status', 'waiting').in('host', ids).gt('created_at', new Date(Date.now() - 6 * 3600e3).toISOString()); return data || []; },
  async channel(name, handlers) {
    const c = await sb(); const ch = c.channel(name, { config: { broadcast: { self: false } } });
    Object.entries(handlers.broadcast || {}).forEach(([ev, fn]) => ch.on('broadcast', { event: ev }, ({ payload }) => fn(payload)));
    (handlers.db || []).forEach(([table, filter, fn]) => ch.on('postgres_changes', { event: '*', schema: 'public', table, filter }, fn));
    ch.subscribe(); return { send: (event, payload) => ch.send({ type: 'broadcast', event, payload }), close: () => c.removeChannel(ch) };
  }
};
const api = window.__VERSUS_API || real;

// ——— état du compte ———
export const ON = { me: null, checked: false };
async function whoami(force) { if (ON.checked && !force) return ON.me; try { ON.me = await api.session(); } catch (e) { ON.me = ON.me || null; } ON.checked = true; return ON.me; }
const needMe = async () => { const m = await whoami(); if (!m) { go('#/compte?next=' + encodeURIComponent(location.hash.slice(1))); return null; } return m; };
const mountAsync = (fn) => () => { fn().catch(e => toast(e.message || 'Erreur réseau')); };
const box = () => document.getElementById('onl');
const loader = '<div class="onl-load"><span class="spin" aria-hidden="true"></span>Connexion…</div>';
const decks = () => S.data.decks.filter(d => !d.archived);
const myDeckName = () => decks().find(d => d.id === S.data.profile.favDeck)?.name || decks()[0]?.name || '';

// ——— Social : l'accueil de tout le mode en ligne ———
R.social = {
  nav: 'social',
  html: () => `<div class="row" style="margin-bottom:12px"><div class="grow"><div class="lab">VERSUS EN LIGNE</div><h1 class="gt h1" style="margin:4px 0 0">Social</h1></div></div><div id="onl">${loader}</div>`,
  mount: mountAsync(async () => {
    const el = box(); const me = await whoami(true); if (!el) return;
    if (!me) { el.innerHTML = `<div class="pn soc-hero enter">${avatar(null, 76)}<div class="gt" style="font-size:20px;margin-top:10px">Joue avec tes amis</div><p class="sb" style="margin:6px 0 14px">Crée ton compte gratuit en 10 secondes : pseudo et mot de passe, sans e-mail. Ajoute tes potes et lance des duels en direct, PV partagés sur tous les téléphones.</p><a class="pg big" href="#/compte?next=social">Créer mon compte</a><a class="lnk" href="#/compte?next=social" style="display:block;margin-top:12px">J’ai déjà un compte</a></div>`; return; }
    const fr = await api.friends(me.id).catch(() => []); const acc = fr.filter(f => f.status === 'accepted'), inc = fr.filter(f => f.status === 'pending' && !f.mine);
    const rooms = await api.friendRooms(acc.map(f => f.who.id)).catch(() => []);
    el.innerHTML = `<a class="pn row-p soc-me enter" href="#/compte">${avatar(null, 52)}<div class="grow"><div class="nm" style="font-size:17px">${esc(me.pseudo)}</div><div class="sb"><span class="live-dot" aria-hidden="true" style="background:#7fc982;box-shadow:0 0 8px #7fc982"></span>connecté</div></div><span class="chev2">›</span></a>
      <a class="pg big enter" href="#/salle" style="margin-top:14px">⚔ Salle de duel</a>
      ${rooms.length ? sec('Tes amis t’attendent') + `<div class="list">${rooms.map(r => { const f = acc.find(x => x.who.id === r.host); return `<a class="pn row-p" href="#/room/${r.id}">${pav(f?.who, 44)}<div class="grow"><div class="nm">${esc(f?.who.pseudo || '?')}</div><div class="sb">${r.format === '2v2' ? '2 contre 2' : '1 contre 1'} · code ${esc(r.code)}</div></div><span class="pg sm">Rejoindre</span></a>`; }).join('')}</div>` : ''}
      ${sec('Mes amis', '<a class="x" href="#/amis">GÉRER</a>')}
      ${inc.length ? `<a class="pn row-p soc-req" href="#/amis"><span class="nb-ic">✉</span><div class="grow"><div class="nm">${inc.length} demande${inc.length > 1 ? 's' : ''} d’ami</div><div class="sb">${esc(inc.map(f => f.who.pseudo).join(', '))}</div></div><span class="pg sm">Voir</span></a>` : ''}
      ${acc.length ? `<div class="soc-fr">${acc.map(f => `<a class="soc-f" href="#/amis">${pav(f.who, 54)}<span class="ell">${esc(f.who.pseudo)}</span></a>`).join('')}<a class="soc-f add" href="#/amis"><span class="soc-plus">+</span><span>Ajouter</span></a></div>` : `<a class="pn hempty" href="#/amis" style="text-decoration:none;color:inherit"><span class="medal" style="width:44px;height:44px;font-size:20px">+</span><div><b class="cz">Ajoute tes premiers amis</b><div class="sb">Cherche leur pseudo Versus.</div></div></a>`}`;
  })
};

// ——— Compte ———
R.compte = {
  nav: 'home',
  html: () => hdr('Mon compte', 'VERSUS EN LIGNE') + `<div id="onl">${loader}</div>`,
  mount: mountAsync(async () => {
    const me = await whoami(true); const el = box(); if (!el) return;
    if (me) {
      el.innerHTML = `<div class="center enter">${pav(me, 96)}<div class="gt" style="font-size:26px;margin-top:10px">${esc(me.pseudo)}</div><div class="sb">Connecté · tes amis te trouvent avec ce pseudo</div></div>
        <div class="list" style="margin-top:16px"><a class="pn row-p" href="#/amis">${medal('A', 36, 1)}<div class="grow"><div class="nm">Mes amis</div><div class="sb">Ajouter, accepter, voir</div></div><span class="chev2">›</span></a>
        <a class="pn row-p" href="#/salle">${medal('S', 36, 2)}<div class="grow"><div class="nm">Salle de duel</div><div class="sb">Duel en direct avec PV partagés</div></div><span class="chev2">›</span></a></div>
        <button class="lnk" style="display:block;margin:22px auto 0" data-act="out">Se déconnecter</button>`;
      if (S.data.profile.pseudo !== me.pseudo) { S.data.profile.pseudo = me.pseudo; save(); }
      return;
    }
    let mode = 'new';
    const draw = () => {
      el.innerHTML = `<div class="center enter" style="margin-bottom:14px">${avatar(null, 84)}<p class="sb" style="margin:10px 0 0">Crée ton compte pour ajouter tes amis et jouer en direct. Tes decks et tes stats restent sur ton téléphone.</p></div>
        ${seg('cm', [['new', 'Créer un compte'], ['in', 'J’ai déjà un compte']], mode)}
        <form id="cf" style="margin-top:14px" autocomplete="on"><label class="fld"><span>Pseudo</span><input class="inp" id="cp" name="username" autocomplete="username" maxlength="20" value="${esc(mode === 'new' ? (S.data.profile.pseudo || '') : '')}" placeholder="ex. Dixxwo"></label>
        <label class="fld"><span>Mot de passe</span><input class="inp" id="cw" name="password" type="password" autocomplete="${mode === 'new' ? 'new-password' : 'current-password'}" maxlength="72" placeholder="6 caractères minimum"></label>
        <button class="pg" type="submit" id="cgo">${mode === 'new' ? 'Créer mon compte' : 'Me connecter'}</button>
        <p class="sb center" style="margin-top:10px">${mode === 'new' ? 'Pas d’e-mail demandé. Note bien ton mot de passe : sans e-mail, il ne peut pas être récupéré.' : ''}</p></form>`;
      el.querySelector('[data-seg=cm]').addEventListener('click', e => { const v = e.target.closest('button')?.dataset.v; if (v && v !== mode) { mode = v; draw(); } });
      el.querySelector('#cf').addEventListener('submit', async e => {
        e.preventDefault(); const b = el.querySelector('#cgo'); const p = el.querySelector('#cp').value.trim(), w = el.querySelector('#cw').value;
        if (p.length < 3) return toast('Pseudo : 3 caractères minimum'); if (w.length < 6) return toast('Mot de passe : 6 caractères minimum');
        b.disabled = true; b.textContent = 'Un instant…';
        try { ON.me = mode === 'new' ? await api.signup(p, w, pubAv()) : await api.signin(p, w); ON.checked = true; sound('badge'); toast(mode === 'new' ? 'Compte créé, bienvenue ' + p : 'Connecté'); const nx = new URLSearchParams(location.hash.split('?')[1] || '').get('next'); go('#/' + (nx || 'compte')); if (!nx) render(); }
        catch (er) { toast(er.message); b.disabled = false; b.textContent = mode === 'new' ? 'Créer mon compte' : 'Me connecter'; }
      });
    };
    draw();
  }),
  act: { out: async () => { if (!await confirmBox('Te déconnecter de Versus en ligne ? Tes decks et stats restent sur ce téléphone.', 'Se déconnecter', true)) return; await api.signout(); ON.me = null; render(); } }
};

// ——— Amis ———
let friendsCache = [];
R.amis = {
  nav: 'home',
  html: () => hdr('Mes amis', 'VERSUS EN LIGNE') + `<div id="onl">${loader}</div>`,
  mount: mountAsync(async () => {
    const me = await needMe(); if (!me) return; const el = box(); if (!el) return;
    const fr = friendsCache = await api.friends(me.id);
    const acc = fr.filter(f => f.status === 'accepted'), inc = fr.filter(f => f.status === 'pending' && !f.mine), out = fr.filter(f => f.status === 'pending' && f.mine);
    const av = w => pav(w, 44);
    const rooms = await api.friendRooms(acc.map(f => f.who.id)).catch(() => []);
    el.innerHTML = `<div class="pn srch enter"><input class="inp" id="fq" maxlength="20" placeholder="Chercher un pseudo…" autocomplete="off" enterkeyhint="search"><button class="pg sm" id="fgo">Chercher</button></div><div id="fres"></div>
      ${rooms.length ? sec('Salles de tes amis') + `<div class="list">${rooms.map(r => { const f = acc.find(x => x.who.id === r.host); return `<a class="pn row-p" href="#/room/${r.id}" data-join="${esc(r.code)}">${av(f?.who)}<div class="grow"><div class="nm">${esc(f?.who.pseudo || '?')}</div><div class="sb">attend en ${r.format === '2v2' ? '2 contre 2' : '1 contre 1'} · code ${esc(r.code)}</div></div><span class="pg sm">Rejoindre</span></a>`; }).join('')}</div>` : ''}
      ${inc.length ? sec('Demandes reçues', `<span class="lab" style="order:3">${inc.length}</span>`) + `<div class="list">${inc.map(f => `<div class="pn row-p">${av(f.who)}<div class="grow"><div class="nm ell">${esc(f.who.pseudo)}</div><div class="sb">veut t’ajouter</div></div><button class="pg sm" data-acc="${f.id}">Accepter</button><button class="ib2 sm" data-del="${f.id}" aria-label="Refuser">✕</button></div>`).join('')}</div>` : ''}
      ${sec('Amis', acc.length ? `<span class="lab" style="order:3">${acc.length}</span>` : '')}
      ${acc.length ? `<div class="list">${acc.map(f => `<div class="pn row-p">${av(f.who)}<div class="grow"><div class="nm ell">${esc(f.who.pseudo)}</div><div class="sb">ami</div></div><button class="ib2 sm" data-del="${f.id}" data-n="${esc(f.who.pseudo)}" aria-label="Retirer ${esc(f.who.pseudo)}">✕</button></div>`).join('')}</div>` : `<div class="pn hempty"><span class="medal" style="width:44px;height:44px;font-size:20px">✦</span><div><b class="cz">Pas encore d’amis</b><div class="sb">Cherche le pseudo de tes potes juste au-dessus.</div></div></div>`}
      ${out.length ? sec('Demandes envoyées') + `<div class="list">${out.map(f => `<div class="pn row-p">${av(f.who)}<div class="grow"><div class="nm ell">${esc(f.who.pseudo)}</div><div class="sb">en attente</div></div><button class="lnk" data-del="${f.id}">Annuler</button></div>`).join('')}</div>` : ''}`;
    const doSearch = async () => {
      const q = el.querySelector('#fq').value.trim(); const res = el.querySelector('#fres'); if (q.length < 2) { res.innerHTML = ''; return; }
      res.innerHTML = loader; const list = await api.search(q, me.id);
      res.innerHTML = list.length ? `<div class="list" style="margin-top:8px">${list.map(p => { const f = fr.find(x => x.who.id === p.id); return `<div class="pn row-p">${av(p)}<div class="grow"><div class="nm ell">${esc(p.pseudo)}</div></div>${f ? `<span class="sb">${f.status === 'accepted' ? 'déjà ami' : 'demande en cours'}</span>` : `<button class="pg sm" data-ask="${p.id}">Ajouter</button>`}</div>`; }).join('')}</div>` : '<div class="pn empty" style="margin-top:8px">Aucun joueur avec ce pseudo</div>';
    };
    el.querySelector('#fgo').addEventListener('click', doSearch);
    el.querySelector('#fq').addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(); });
    el.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      try {
        if (b.dataset.ask) { b.disabled = true; await api.ask(me.id, b.dataset.ask); toast('Demande envoyée'); b.outerHTML = '<span class="sb">demande envoyée</span>'; }
        if (b.dataset.acc) { await api.accept(+b.dataset.acc); sound('badge'); toast('Vous êtes amis'); render(); }
        if (b.dataset.del) { if (b.dataset.n && !await confirmBox(`Retirer ${b.dataset.n} de tes amis ?`, 'Retirer', true)) return; await api.unfriend(+b.dataset.del); render(); }
      } catch (er) { toast(er.message); b.disabled = false; }
    });
  })
};

// ——— Salle de duel : créer / rejoindre ———
R.salle = {
  nav: 'home',
  html: () => hdr('Salle de duel', 'EN DIRECT AVEC TES AMIS') + `<div id="onl">${loader}</div>`,
  mount: mountAsync(async () => {
    const me = await needMe(); if (!me) return; const el = box(); if (!el) return;
    let fmt = '1v1';
    const fr = await api.friends(me.id).catch(() => []); const acc = fr.filter(f => f.status === 'accepted');
    const rooms = await api.friendRooms(acc.map(f => f.who.id)).catch(() => []);
    const draw = () => { el.innerHTML = `<div class="pn salle-c enter"><div class="lab">CRÉER UNE SALLE</div>${seg('sf', [['1v1', '1 contre 1'], ['2v2', '2 contre 2']], fmt)}<p class="sb" style="margin:8px 0 12px">${fmt === '2v2' ? '4 joueurs · 16 000 PV par équipe, règles Tag Duel officielles' : '2 joueurs · 8 000 PV chacun'}</p><button class="pg big" id="mk">⚔ Créer la salle</button></div>
      <div class="pn salle-c enter" style="margin-top:12px"><div class="lab">REJOINDRE AVEC UN CODE</div><div class="row" style="gap:8px;margin-top:8px"><input class="inp grow code-in" id="jc" maxlength="6" placeholder="CODE" autocapitalize="characters" autocomplete="off" spellcheck="false"><button class="pg md" id="jg">Rejoindre</button></div></div>
      ${rooms.length ? sec('Salles de tes amis') + `<div class="list">${rooms.map(r => { const f = acc.find(x => x.who.id === r.host); return `<button class="pn row-p" data-code="${esc(r.code)}" style="width:100%">${pav(f?.who, 44)}<div class="grow" style="text-align:left"><div class="nm">${esc(f?.who.pseudo || '?')}</div><div class="sb">${r.format === '2v2' ? '2 contre 2' : '1 contre 1'} · code ${esc(r.code)}</div></div><span class="pg sm">Rejoindre</span></button>`; }).join('')}</div>` : ''}`; };
    draw();
    const join = async code => { const r = await api.findRoom(code); if (!r || r.status === 'done') return toast('Aucune salle avec ce code'); await api.joinRoom(r, me.id, myDeckName()); go('#/room/' + r.id); };
    el.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      const sv = b.closest('[data-seg=sf]') && b.dataset.v; if (sv) { fmt = sv; draw(); return; }
      try {
        if (b.id === 'mk') { b.disabled = true; const r = await api.createRoom(me.id, fmt, myDeckName()); go('#/room/' + r.id); }
        if (b.id === 'jg') { const c = el.querySelector('#jc').value.trim(); if (c.length < 6) return toast('Le code fait 6 caractères'); b.disabled = true; await join(c); b.disabled = false; }
        if (b.dataset.code) await join(b.dataset.code);
      } catch (er) { toast(er.message); b.disabled = false; }
    });
  })
};

// ——— Salle d'attente ———
let roomCh = null;
const closeCh = () => { if (roomCh) { roomCh.close(); roomCh = null; } };
const seats = f => f === '2v2' ? [[1, 'A'], [1, 'B'], [2, 'A'], [2, 'B']] : [[1, 'A'], [2, 'A']];
R.room = {
  nav: 'home',
  html: () => hdr('Salle d’attente', 'DUEL EN DIRECT') + `<div id="onl">${loader}</div>`,
  leave: () => { if (!location.hash.startsWith('#/live/')) closeCh(); },
  mount: mountAsync(async () => {
    const me = await needMe(); if (!me) return; const id = location.hash.split('/')[2];
    let rm = await api.room(id); const el = box(); if (!el) return;
    if (!rm) { el.innerHTML = '<div class="pn empty">Cette salle n’existe plus.</div><a class="pg md" href="#/salle" style="margin-top:12px">Retour</a>'; return; }
    if (!rm.players.some(p => p.id === me.id)) { try { await api.joinRoom(rm, me.id, myDeckName()); rm = await api.room(id); } catch (er) { el.innerHTML = `<div class="pn empty">${esc(er.message)}</div>`; return; } }
    if (rm.status === 'playing') { go('#/live/' + id); return; }
    const host = rm.host === me.id;
    const draw = () => {
      if (!document.getElementById('onl')) return;
      const mine = rm.players.find(p => p.id === me.id); const S2 = seats(rm.format);
      const full = S2.every(([t, s]) => rm.players.some(p => p.team === t && p.slot === s)); const allReady = full && rm.players.every(p => p.ready || p.id === rm.host);
      const seat = (t, s) => { const p = rm.players.find(x => x.team === t && x.slot === s); return `<button class="seat ${p ? 'on' : ''} ${p && p.id === me.id ? 'me' : ''} ${p?.ready || (p && p.id === rm.host) ? 'rd' : ''}" data-seat="${t}${s}" ${p && p.id !== me.id ? 'disabled' : ''}>
        ${p ? pav(p, 52) : '<span class="seat-e">+</span>'}<b class="ell">${p ? esc(p.pseudo) : 'Place libre'}</b><span class="sb ell">${p ? (p.deck ? esc(p.deck) : 'deck non choisi') : rm.format === '2v2' ? 'Joueur ' + s : 'en attente'}</span>${p ? `<i class="seat-st">${p.id === rm.host ? 'HÔTE' : p.ready ? '✓ PRÊT' : 'PAS PRÊT'}</i>` : ''}${host && p && p.id !== me.id ? `<span class="seat-x" data-kick="${p.id}" role="button" aria-label="Retirer ${esc(p.pseudo)}">✕</span>` : ''}</button>`; };
      el.innerHTML = `<div class="pn code-c enter"><div class="lab">CODE DE LA SALLE</div><div class="code-big num">${esc(rm.code)}</div><div class="row" style="gap:8px;justify-content:center"><button class="pg sm" id="share">Partager</button><button class="pg sm dark" id="copy">Copier</button></div><div class="sb" style="margin-top:6px">${rm.format === '2v2' ? '2 contre 2 · 16 000 PV par équipe' : '1 contre 1 · 8 000 PV'}</div></div>
        <div class="teams ${rm.format}"><div class="tm"><div class="lab">ÉQUIPE 1</div>${S2.filter(x => x[0] === 1).map(x => seat(...x)).join('')}</div><div class="vs gt">VS</div><div class="tm"><div class="lab">ÉQUIPE 2</div>${S2.filter(x => x[0] === 2).map(x => seat(...x)).join('')}</div></div>
        <p class="sb center" style="margin:6px 0 10px">Touche une place libre pour changer de place.</p>${rm.format === '2v2' && full ? `<div class="order"><span class="lab">ORDRE DES TOURS</span><span>${[[1, 'A'], [2, 'A'], [1, 'B'], [2, 'B']].map(([t, s]) => esc(rm.players.find(p => p.team === t && p.slot === s)?.pseudo || '?')).join(' <i>›</i> ')}</span><span class="sb">Les 3 premiers ne peuvent pas attaquer à leur premier tour.</span></div>` : ''}
        <label class="fld"><span>Ton deck pour ce duel</span><select class="inp" id="dk"><option value="">— Aucun —</option>${decks().map(d => `<option ${mine?.deck === d.name ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select></label>
        ${host ? `<button class="pg big" id="start" ${allReady ? '' : 'disabled'}>${full ? (allReady ? '⚔ Lancer le duel' : 'Joueurs pas prêts') : 'Places libres'}</button>` : `<button class="pg big ${mine?.ready ? 'dark' : ''}" id="rdy">${mine?.ready ? 'Je ne suis plus prêt' : '✓ Je suis prêt'}</button>`}
        <button class="lnk" style="display:block;margin:14px auto 0" id="quit">${host ? 'Fermer la salle' : 'Quitter la salle'}</button>`;
    };
    const refresh = async () => { const r2 = await api.room(id).catch(() => null); if (!r2) { if (location.hash.endsWith(id)) { toast('La salle a été fermée'); go('#/salle'); } return; } if (!r2.players.some(p => p.id === me.id)) { toast('Tu as été retiré de la salle'); go('#/salle'); return; } rm = r2; if (rm.status === 'playing') { go('#/live/' + id); return; } draw(); };
    closeCh(); roomCh = await api.channel('room:' + id, { db: [['room_players', 'room_id=eq.' + id, refresh], ['rooms', 'id=eq.' + id, refresh]], broadcast: { ping: refresh, lp: () => {}, start: () => go('#/live/' + id) } });
    draw();
    el.addEventListener('change', async e => { if (e.target.id === 'dk') { await api.setSeat(id, me.id, { deck_name: e.target.value }).catch(er => toast(er.message)); roomCh?.send('ping', {}); refresh(); } });
    el.addEventListener('click', async e => {
      const k = e.target.closest('[data-kick]'); if (k) { e.stopPropagation(); await api.kick(id, k.dataset.kick); roomCh?.send('ping', {}); refresh(); return; }
      const b = e.target.closest('button'); if (!b) return;
      try {
        if (b.dataset.seat) { const t = +b.dataset.seat[0], s = b.dataset.seat[1]; if (rm.players.some(p => p.team === t && p.slot === s)) return; await api.setSeat(id, me.id, { team: t, slot: s }); buzz(8); roomCh?.send('ping', {}); refresh(); }
        if (b.id === 'rdy') { const mine = rm.players.find(p => p.id === me.id); await api.setSeat(id, me.id, { ready: !mine.ready }); sound('tap'); roomCh?.send('ping', {}); refresh(); }
        if (b.id === 'copy') { await navigator.clipboard?.writeText(rm.code); toast('Code copié'); }
        if (b.id === 'share') { const t = `Rejoins mon duel Versus ! Code : ${rm.code}`; if (navigator.share) navigator.share({ text: t, url: location.origin + '/#/room/' + id }).catch(() => {}); else { await navigator.clipboard?.writeText(t); toast('Invitation copiée'); } }
        if (b.id === 'start') {
          const lp = rm.format === '2v2' ? 16000 : 8000;
          await api.updateRoom(id, { status: 'playing', state: { lp: [lp, lp], start: lp, t: Date.now(), log: [] } }); roomCh?.send('start', {}); sound('coin'); go('#/live/' + id);
        }
        if (b.id === 'quit') { if (!await confirmBox(host ? 'Fermer la salle pour tout le monde ?' : 'Quitter la salle ?', host ? 'Fermer' : 'Quitter', true)) return; if (host) await api.closeRoom(id); else await api.leave(id, me.id); roomCh?.send('ping', {}); closeCh(); go('#/salle'); }
      } catch (er) { toast(er.message); }
    });
  })
};

// ——— Duel en direct ———
let LV = null; // { id, rm, me, myTeam, lp:[t1,t2], start, log }
R.live = {
  full: true,
  html: () => `<div class="duel live" id="duel"><div class="onl-load" style="margin:auto">${'<span class="spin"></span>'}Connexion au duel…</div></div>`,
  leave: () => { closeCh(); LV = null; },
  mount: mountAsync(async () => {
    const me = await needMe(); if (!me) return; const id = location.hash.split('/')[2];
    const rm = await api.room(id); if (!rm) { toast('Duel introuvable'); go('#/salle'); return; }
    const mine = rm.players.find(p => p.id === me.id); if (!mine) { toast('Tu ne fais pas partie de ce duel'); go('#/salle'); return; }
    const st = rm.state || {}; LV = { id, rm, me, myTeam: mine.team, lp: st.lp || [8000, 8000], start: st.start || 8000, log: st.log || [], end: st.end || null };
    document.body.classList.add('in-duel');
    closeCh(); roomCh = await api.channel('room:' + id, {
      broadcast: { lp: p => { if (!LV) return; LV.lp = p.lp; LV.log = p.log || LV.log; paint(); if (p.by !== me.id) sound(p.d < 0 ? 'hit' : 'heal'); }, end: p => { if (LV) finish(p.win, true); }, ping: () => {}, start: () => {} },
      db: [['rooms', 'id=eq.' + id, async () => { const r = await api.room(id).catch(() => null); if (!r || !LV) return; if (r.state?.end && !LV.end) finish(r.state.end.win, true); else if (r.state?.lp && Date.now() - (LV.lastLocal || 0) > 1500) { LV.lp = r.state.lp; paint(); } }]]
    });
    draw();
  }),
};
const teamOf = t => LV.rm.players.filter(p => p.team === t).sort((a, b) => a.slot < b.slot ? -1 : 1);
const tIdx = t => t - 1;
function draw() {
  const d = document.getElementById('duel'); if (!d || !LV) return;
  const opp = LV.myTeam === 1 ? 2 : 1;
  const half = (t, cls) => { const ps = teamOf(t); const v = LV.lp[tIdx(t)];
    return `<section class="half ${cls} flat" aria-label="Équipe ${t}"><div class="pl">${ps.map(p => pav(p, 40)).join('')}<div><div class="nmx">${ps.map(p => esc(p.pseudo)).join(' &amp; ')}</div>${ps.some(p => p.deck) ? `<div class="dkl">${ps.map(p => esc(p.deck || '?')).join(' · ')}</div>` : ''}</div></div>
      <div class="lplab">POINTS DE VIE${LV.rm.format === '2v2' ? ' DE L’ÉQUIPE' : ''}</div><div class="lp num ${v <= LV.start / 4 ? 'low' : ''}" id="llp${t}" aria-live="polite">${v}</div>
      <div class="dbtn"><button class="pg red pq" data-t="${t}" data-s="-1">− Retirer</button><button class="pg pq" data-t="${t}" data-s="1">Ajouter +</button></div></section>`; };
  d.innerHTML = `${half(opp, 'opp')}
    <div class="band"><button data-x="coin">PILE OU FACE</button><div class="mid"><span class="live-dot" aria-hidden="true"></span>EN DIRECT · ${LV.rm.format === '2v2' ? '2 CONTRE 2' : '1 CONTRE 1'}<small>salle ${esc(LV.rm.code)}</small></div><button data-x="dice">LANCER LE DÉ</button></div>
    <div class="dtop"><button data-x="undo">↶ Annuler</button><button data-x="log">Historique</button><button data-x="end">Fin du duel</button></div>
    ${half(LV.myTeam, 'me')}`;
}
function paint() { if (!LV) return; [1, 2].forEach(t => { const e = document.getElementById('llp' + t); if (e && +e.textContent !== LV.lp[tIdx(t)]) { const nv = LV.lp[tIdx(t)]; if (nv < +e.textContent) { e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); } e.textContent = nv; e.classList.toggle('low', nv <= LV.start / 4); } }); }
function pushLP(t, delta) {
  const i = tIdx(t); const old = LV.lp[i]; const nv = Math.max(0, old + delta); if (nv === old) return;
  LV.lp = LV.lp.map((x, k) => k === i ? nv : x); LV.log = [...LV.log, { t, old, nv, by: LV.me.pseudo }].slice(-60); LV.lastLocal = Date.now();
  paint(); sound(delta < 0 ? 'hit' : 'heal'); buzz(delta < 0 ? 20 : 8);
  roomCh?.send('lp', { lp: LV.lp, log: LV.log, by: LV.me.id, d: delta });
  api.updateRoom(LV.id, { state: { lp: LV.lp, start: LV.start, log: LV.log, t: Date.now() } }).catch(() => {});
  if (nv === 0) setTimeout(() => endSheet(t === 1 ? 2 : 1), 500);
}
function keypadLive(t, sign) {
  let v = ''; const ov = document.createElement('div'); ov.className = 'ov'; ov.id = 'kpo';
  const who = teamOf(t).map(p => p.pseudo).join(' & ');
  ov.innerHTML = `<div class="kp" role="dialog" aria-label="Montant"><div class="center lab" style="margin-bottom:8px">${sign < 0 ? 'RETIRER À' : 'AJOUTER À'} ${esc(who.toUpperCase())} · ${LV.lp[tIdx(t)]} PV</div>
    <div class="disp"><small>${sign < 0 ? '−' : '+'}</small><span id="kv" class="num">0</span></div>
    <div class="quick">${[100, 500, 1000, 2000].map(n => `<button data-q="${n}">${n}</button>`).join('')}</div>
    <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-k="${n}">${n}</button>`).join('')}<button data-k="00">00</button><button data-k="0">0</button><button data-k="del" aria-label="Effacer">⌫</button></div>
    <div class="act"><button class="pg dark" data-a="no">Annuler</button><button class="pg" data-a="ok">Valider</button></div></div>`;
  document.body.appendChild(ov); const out = ov.querySelector('#kv'); const upd = () => { out.textContent = v ? Number(v).toLocaleString('fr-FR') : '0'; };
  ov.addEventListener('click', e => { if (e.target === ov) return ov.remove(); const b = e.target.closest('button'); if (!b) return; buzz(6);
    if (b.dataset.k) { if (b.dataset.k === 'del') v = v.slice(0, -1); else if (v.length < 6) v = (v + b.dataset.k).replace(/^0+/, ''); upd(); }
    if (b.dataset.q) { v = String((+v || 0) + +b.dataset.q); upd(); }
    if (b.dataset.a === 'no') ov.remove(); if (b.dataset.a === 'ok') { ov.remove(); const n = +v || 0; if (n) pushLP(t, sign * n); } });
}
function endSheet(pre) {
  const el = sheet(`<div class="gt h2 center">Fin du duel</div><p class="sb center" style="margin:4px 0 14px">Qui a gagné ? Le résultat est enregistré chez tous les joueurs.</p>
    <div class="col">${[1, 2].map(t => `<button class="pg md ${pre === t ? '' : 'dark'}" data-w="${t}">${esc(teamOf(t).map(p => p.pseudo).join(' & '))}</button>`).join('')}</div>
    <button class="lnk danger" data-w="0" style="display:block;margin:14px auto 0">✕ Annuler le duel (ni victoire ni défaite)</button>`);
  el.addEventListener('click', async e => { const b = e.target.closest('[data-w]'); if (!b) return; closeSheet(); const w = +b.dataset.w;
    if (!w && !await confirmBox('Annuler ce duel pour tout le monde ? Il ne comptera nulle part.', 'Annuler le duel', true, 'Continuer')) return;
    roomCh?.send('end', { win: w }); api.updateRoom(LV.id, { status: 'done', state: { lp: LV.lp, start: LV.start, log: LV.log, end: { win: w } } }).catch(() => {}); finish(w, false); });
}
function finish(win, remote) {
  if (!LV || LV.end) return; LV.end = { win };
  if (win) {
    const opp = LV.myTeam === 1 ? 2 : 1; const meP = LV.rm.players.find(p => p.id === LV.me.id); const mate = LV.rm.format === '2v2' ? teamOf(LV.myTeam).find(p => p.id !== LV.me.id) : null;
    const dk = decks().find(d => d.name === meP.deck);
    const m = { id: 'on-' + LV.id, date: Date.now(), format: LV.rm.format, bo: 1, deckId: dk?.id || '', deckName: meP.deck || '', deckVer: dk ? dk.vers.length : 1, opps: teamOf(opp).map(p => ({ name: p.pseudo, deck: p.deck || '' })), mate: mate ? { name: mate.pseudo, deck: mate.deck || '' } : null, games: [{ win: win === LV.myTeam, first: true, side: false, lp: LV.lp[tIdx(LV.myTeam)] }], result: win === LV.myTeam ? 'W' : 'L', note: 'Duel en ligne', online: true };
    if (!S.data.matches.some(x => x.id === m.id)) { S.data.matches.push(m); save(); }
    sound(m.result === 'W' ? 'win' : 'lose'); import('./screens.js').then(x => x.checkBadges && x.checkBadges());
    setTimeout(() => { closeCh(); go('#/result/' + m.id); }, remote ? 400 : 200);
  } else { toast('Duel annulé'); setTimeout(() => { closeCh(); go('#/salle'); }, 300); }
}
document.addEventListener('click', e => {
  if (!LV || !document.querySelector('.duel.live')) return;
  const b = e.target.closest('button'); if (!b || !b.closest('.duel.live')) return;
  if (b.dataset.t) { keypadLive(+b.dataset.t, +b.dataset.s); return; }
  const x = b.dataset.x;
  if (x === 'end') endSheet(LV.lp[0] === 0 ? 2 : LV.lp[1] === 0 ? 1 : 0);
  if (x === 'undo') { const l = LV.log[LV.log.length - 1]; if (!l) return toast('Rien à annuler'); LV.log = LV.log.slice(0, -1); LV.lp = LV.lp.map((v, k) => k === tIdx(l.t) ? l.old : v); paint(); roomCh?.send('lp', { lp: LV.lp, log: LV.log, by: LV.me.id, d: 1 }); api.updateRoom(LV.id, { state: { lp: LV.lp, start: LV.start, log: LV.log, t: Date.now() } }).catch(() => {}); toast('Action annulée'); }
  if (x === 'log') sheet(`<div class="gt h2 center" style="margin-bottom:10px">Historique</div><div class="hist">${[...LV.log].reverse().map(l => `<div class="row" style="padding:6px 0;border-bottom:1px solid rgba(212,166,81,.12)"><span class="grow ell">${esc(teamOf(l.t).map(p => p.pseudo).join(' & '))}<span class="sb"> · par ${esc(l.by || '?')}</span></span><b class="${l.nv < l.old ? 'loss' : 'win'} num">${l.nv < l.old ? '−' : '+'}${Math.abs(l.nv - l.old)}</b></div>`).join('') || '<div class="empty">Aucun changement</div>'}</div>`);
  if (x === 'coin') { const r = Math.random() < .5 ? 'PILE' : 'FACE'; sound('coin'); toast('🪙 ' + r); }
  if (x === 'dice') { sound('card'); toast('🎲 ' + (1 + Math.floor(Math.random() * 6))); }
});

// garder l'avatar en ligne à jour
export async function syncAvatar() { try { const me = await whoami(); if (me) await api.saveAvatar(me.id, pubAv()); } catch (e) {} }
