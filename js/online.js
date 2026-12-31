// Versus en ligne : comptes, amis, salles de duel et PV en direct (Supabase)
import { crest, banner, SYMBOLS, SHAPES, COLORS, DEF } from './crest.js';
import { S, esc, save, toast, sheet, closeSheet, confirmBox, uid, buzz } from './core.js';
import { R, render } from './screens.js';
import { cols, hdr, sec, avatar, medal, seg, toneOf, repaint, setNB } from './ui.js';
export const pav = (p, size) => p && p.avatar && p.avatar.kind && p.avatar.kind !== 'photo' ? avatar(p.avatar, size) : medal(p?.pseudo || '?', size, toneOf(p?.pseudo || ''));
import { myCos, titleOf, badgeOf, badgeImg } from './cosmetics.js';
import { refreshBal, giveBtn, giveSheet } from './ogors.js';
const tl = p => { const n = titleOf(p); return badgeImg(badgeOf(p)) + (n ? ` <span class="ftitle">${esc(n)}</span>` : ''); };
const pubAv = () => { const a = S.data.profile.avatar || {}, fd = (S.data.decks || []).find(d => d.id === S.data.profile.favDeck) || (S.data.decks || []).find(d => !d.archived); return { fav: +fd?.cover || 0, w: (S.data.matches || []).filter(m => m.result === 'W').length, // carte fétiche et victoires : écran VS
     ...(a.kind === 'photo' ? { kind: 'portrait', id: 'rival', ring: a.ring || 0 } : a), cos: myCos(), show: (S.data.profile.show || []).slice(0, 3).map(x => x && S.data.collection?.[x.id] ? { id: +x.id, r: String(x.r || '').slice(0, 40) } : null) }; }; // show = vitrine du profil
import { sound } from './fx.js';

const URL_SB = 'https://pmnqqkbhlufwjnzimrfm.supabase.co';
const KEY = 'sb_publishable_XbA2UvmSofTMCCP0V140NA_9vREjc2O';
const go = h => { location.hash = h; };

// ——— accès au serveur (remplaçable dans les tests) ———
let client = null, loading = null;
// boosters : listes des éditions et de leurs cartes, lues dans la base de cartes existante
export const boosterApi = { async sets() { const c = await sb(); const { data, error } = await c.rpc('booster_sets'); if (error) fail(error); return data || []; }, async cards(set) { const c = await sb(); const { data, error } = await c.from('card_sets').select('card_id,rarity').eq('set_name', set); if (error) fail(error); return data || []; },
  async alts(ids) { const c = await sb(); const { data, error } = await c.from('card_images').select('card_id,image_id').in('card_id', [...new Set(ids)]); if (error) fail(error); return data || []; },
  async albums(ids) { const c = await sb(); const { data, error } = await c.rpc('album_progress', { p_ids: ids }); if (error) fail(error); return data || []; },
  async where(ids) { const c = await sb(); const { data, error } = await c.from('card_sets').select('card_id,set_name,rarity').in('card_id', ids.slice(0, 200)); if (error) fail(error); return data || []; } };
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
  async loadAudio(id) { const c = await sb(); const { data } = await c.from('user_settings').select('audio').eq('id', id).maybeSingle(); return data?.audio || null; },
  async saveAudio(id, audio) { const c = await sb(); await c.from('user_settings').upsert({ id, audio, updated_at: new Date().toISOString() }); },
  // ——— messagerie ———
  async chats() { const c = await sb(); const { data, error } = await c.rpc('my_chats'); if (error) fail(error); return data || []; },
  async openDm(other) { const c = await sb(); const { data, error } = await c.rpc('open_dm', { other }); if (error) fail(error); return data; },
  async teamChat(t) { const c = await sb(); const { data, error } = await c.rpc('team_chat', { t }); if (error) fail(error); return data; },
  async markRead(chat) { const c = await sb(); await c.rpc('mark_read', { c: chat }); },
  async recordResult(room, hostWon, quitter = null) { const c = await sb(); const { error } = await c.rpc('record_duel', { p_room: room, p_host_won: hostWon, p_quitter: quitter }); if (error) fail(error); },
  // Ogors : le serveur décide de chaque gain et de chaque dépense
  async logErrors(rows) { const c = await sb(); const { error } = await c.from('app_errors').insert(rows); if (error) fail(error); },
  // notifications de ce téléphone (abonnement Web Push)
  async pushGet(ep) { const c = await sb(); const { data, error } = await c.from('push_subs').select('trades,daily').eq('endpoint', ep).maybeSingle(); if (error) fail(error); return data; },
  async pushSave(s) { const c = await sb(); const { error } = await c.from('push_subs').upsert(s, { onConflict: 'endpoint' }); if (error) fail(error); },
  async pushDel(ep) { const c = await sb(); const { error } = await c.from('push_subs').delete().eq('endpoint', ep); if (error) fail(error); },
  // trouvailles : un ami a obtenu en booster une carte que je cherche
  async wishHits(nonce, cards) { const c = await sb(); const { data, error } = await c.rpc('wish_hits_report', { p_nonce: nonce, p_cards: cards }); if (error) fail(error); return data; },
  async myHits() { const c = await sb(); const { data, error } = await c.from('wish_hits').select('id,finder,card_id,rarity,created_at').order('created_at', { ascending: false }).limit(50); if (error) fail(error); return data || []; },
  async hitDel(id) { const c = await sb(); const { error } = await c.from('wish_hits').delete().eq('id', id); if (error) fail(error); },
  // liste de souhaits (la mienne et celles de mes amis, d'après la RLS)
  async wishes() { const c = await sb(); const { data, error } = await c.from('wishes').select('user_id,card_id,rarity,created_at').order('created_at', { ascending: false }).limit(1000); if (error) fail(error); return data || []; },
  async wishAdd(card, r = '') { const c = await sb(); const { error } = await c.from('wishes').upsert({ card_id: card, rarity: r }, { onConflict: 'user_id,card_id' }); if (error) fail(error); },
  async wishDel(card) { const c = await sb(); const me = (await c.auth.getUser()).data.user?.id; const { error } = await c.from('wishes').delete().eq('card_id', card).eq('user_id', me); if (error) fail(error); },
  // échanges de cartes entre amis
  async trades() { const c = await sb(); const { data, error } = await c.from('trades').select('*').order('created_at', { ascending: false }).limit(80); if (error) fail(error); return data || []; },
  async tradePropose(to, give, giveR, want) { const c = await sb(); const { data, error } = await c.rpc('trade_propose', { p_to: to, p_give: give, p_give_r: giveR, p_want: want }); if (error) fail(error); return data; },
  async tradeAnswer(id, ok, r = '') { const c = await sb(); const { data, error } = await c.rpc('trade_answer', { p_id: id, p_ok: ok, p_got_r: r }); if (error) fail(error); return data; },
  async tradeCancel(id) { const c = await sb(); const { data, error } = await c.rpc('trade_cancel', { p_id: id }); if (error) fail(error); return data; },
  async tradeDone(id) { const c = await sb(); const { error } = await c.rpc('trade_done', { p_id: id }); if (error) fail(error); },
  async ogors() { const c = await sb(); const { data, error } = await c.rpc('ogors_me'); if (error) fail(error); return +data; },
  async ogorsTx() { const c = await sb(); const { data, error } = await c.from('ogor_tx').select('kind,label,amount,balance_after,created_at').order('id', { ascending: false }).limit(60); if (error) fail(error); return data || []; },
  async ogorsMatch(room) { const c = await sb(); const { data, error } = await c.rpc('ogors_claim_match', { p_room: room }); if (error) fail(error); return data; },
  async ogorsAi(match) { const c = await sb(); const { data, error } = await c.rpc('ogors_claim_ai', { p_match: match }); if (error) fail(error); return data; },
  async ogorsPuzzle(id, daily = null) { const c = await sb(); const { data, error } = await c.rpc('ogors_claim_puzzle', { p_id: id, p_daily: daily }); if (error) fail(error); return data; },
  async ogorsGrant(user, amount, nonce) { const c = await sb(); const { data, error } = await c.rpc('ogors_grant', { p_user: user, p_amount: amount, p_nonce: nonce }); if (error) fail(error); return data; },
  async ogorsCosmetic(id) { const c = await sb(); const { data, error } = await c.rpc('ogors_buy_cosmetic', { p_id: id }); if (error) fail(error); return data; },
  async quests() { const c = await sb(); const { data, error } = await c.rpc('ogors_quests'); if (error) fail(error); return data; },
  async questClaim(k) { const c = await sb(); const { data, error } = await c.rpc('ogors_claim_quest', { p_key: k }); if (error) fail(error); return data; },
  async ogorsAlbum(set, ids) { const c = await sb(); const { data, error } = await c.rpc('ogors_claim_album', { p_set: set, p_ids: ids }); if (error) fail(error); return data; },
  async ogorsDupes(nonce, n) { const c = await sb(); const { data, error } = await c.rpc('ogors_claim_dupes', { p_nonce: nonce, p_count: n }); if (error) fail(error); return data; },
  async ogorsBuy(nonce, set) { const c = await sb(); const { data, error } = await c.rpc('ogors_buy_booster', { p_nonce: nonce, p_set: set }); if (error) fail(error); return data; },
  async dailyDone(day, puzzle) { const c = await sb(); const { error } = await c.from('daily_results').upsert({ day, puzzle }, { onConflict: 'user_id,day', ignoreDuplicates: true }); if (error) fail(error); },
  async dailyFriends(day) { const c = await sb(); const { data, error } = await c.rpc('friends_daily', { p_day: day }); if (error) fail(error); return data || []; },
  async cosMe() { const c = await sb(); const { data, error } = await c.rpc('cosmetics_me'); if (error) fail(error); return data; },
  async cosSetEnabled(on) { const c = await sb(); const { error } = await c.rpc('cosmetics_set_enabled', { p_on: on }); if (error) fail(error); },
  async cosGrants() { const c = await sb(); const { data, error } = await c.rpc('cosmetics_grants'); if (error) fail(error); return data || []; },
  async cosGrant(friend, on) { const c = await sb(); const { error } = await c.rpc('cosmetics_grant', { p_friend: friend, p_on: on }); if (error) fail(error); },
  async ranking(fmt) { const c = await sb(); const { data, error } = await c.rpc('friends_ranking', { p_format: fmt }); if (error) fail(error); return data || []; },
  async chatInfo(id) { const c = await sb(); const { data, error } = await c.from('chats').select('id,kind,name,team_id,created_by,chat_members(user_id,last_read,p:profiles(' + PROF + '))').eq('id', id).single(); if (error) fail(error); return data; },
  async messages(chat, before) { const c = await sb(); let q = c.from('messages').select('id,sender,kind,body,data,created_at').eq('chat_id', chat).order('created_at', { ascending: false }).limit(40); if (before) q = q.lt('created_at', before); const { data, error } = await q; if (error) fail(error); return (data || []).reverse(); },
  async send(chat, kind, body, data) { const c = await sb(); const { data: m, error } = await c.from('messages').insert({ chat_id: chat, kind, body: body || null, data: data || null }).select('id,sender,kind,body,data,created_at').single(); if (error) fail(error); return m; },
  async createGroup(me, name, ids) { const c = await sb(); const { data, error } = await c.from('chats').insert({ kind: 'group', name, created_by: me }).select('id').single(); if (error) fail(error);
    const { error: e2 } = await c.from('chat_members').insert([me, ...ids].map(user_id => ({ chat_id: data.id, user_id }))); if (e2) fail(e2); return data.id; },
  async addMembers(chat, ids) { const c = await sb(); const { error } = await c.from('chat_members').insert(ids.map(user_id => ({ chat_id: chat, user_id }))); if (error) fail(error); },
  async renameChat(chat, name) { const c = await sb(); const { error } = await c.from('chats').update({ name }).eq('id', chat); if (error) fail(error); },
  async leaveChat(chat, me) { const c = await sb(); await c.from('chat_members').delete().eq('chat_id', chat).eq('user_id', me); },
  // ——— demandes d'accès aux decks ———
  async deckReqs() { const c = await sb(); const { data, error } = await c.from('deck_requests').select('id,owner,deck_id,deck_name,requester,status,created_at'); if (error) fail(error); return data || []; },
  async requestDeck(owner, deckId, deckName) { const c = await sb(); await c.from('deck_requests').delete().eq('owner', owner).eq('deck_id', deckId).eq('requester', ON.me.id).eq('status', 'pending');
    const { data, error } = await c.from('deck_requests').insert({ owner, deck_id: deckId, deck_name: deckName.slice(0, 40) }).select('id').single(); if (error) fail({ message: error.code === '23505' ? 'Tu as déjà demandé ce deck' : '' }); return data.id; },
  async answerDeck(id, ok) { const c = await sb(); const { error } = await c.from('deck_requests').update({ status: ok ? 'accepted' : 'refused', answered_at: new Date().toISOString() }).eq('id', id); if (error) fail(error); },
  async friendShared(owner) { const c = await sb(); const { data, error } = await c.from('shared_decks').select('id,name,cover,cards,hidden,valid,main,extra,side,updated_at').eq('owner', owner).order('updated_at', { ascending: false }); if (error) fail(error); return data || []; },
  // decks partagés avec les amis (seulement les decks valides)
  async myShared(me) { const c = await sb(); const { data, error } = await c.from('shared_decks').select('id,updated_at').eq('owner', me); if (error) fail(error); return data || []; },
  async putDecks(rows) { if (!rows.length) return; const c = await sb(); const { error } = await c.from('shared_decks').upsert(rows, { onConflict: 'owner,id' }); if (error) fail(error); },
  async dropDecks(me, ids) { if (!ids.length) return; const c = await sb(); await c.from('shared_decks').delete().eq('owner', me).in('id', ids); },
  async friendDecks(ids) { if (!ids.length) return []; const c = await sb(); const { data, error } = await c.from('shared_decks').select('owner,id,name,cover,main,extra,side,updated_at').eq('hidden', false).eq('valid', true).in('owner', ids).order('updated_at', { ascending: false }).limit(200); if (error) fail(error); return data || []; },
  async pseudoFree(p) { const c = await sb(); const { data, error } = await c.rpc('pseudo_free', { p }); if (error) fail(error); return !!data; },
  async search(q, me) { const c = await sb(); const { data, error } = await c.from('profiles').select(PROF).ilike('pseudo', '%' + q.replace(/[%_\\]/g, m => '\\' + m) + '%').neq('id', me).limit(12); if (error) fail(error); return data; },
  async friends(me) {
    const c = await sb(); const { data, error } = await c.from('friendships').select('id,status,requester,addressee,a:profiles!friendships_requester_fkey(' + PROF + '),b:profiles!friendships_addressee_fkey(' + PROF + ')'); if (error) fail(error);
    return data.map(f => ({ id: f.id, status: f.status, mine: f.requester === me, who: f.requester === me ? f.b : f.a }));
  },
  async ask(me, other) { const c = await sb(); const { error } = await c.from('friendships').insert({ requester: me, addressee: other }); if (error) fail({ message: error.code === '23505' ? 'Demande déjà envoyée ou déjà amis' : '' }); },
  async accept(id) { const c = await sb(); const { error } = await c.from('friendships').update({ status: 'accepted' }).eq('id', id); if (error) fail(error); },
  async unfriend(id) { const c = await sb(); const { error } = await c.from('friendships').delete().eq('id', id); if (error) fail(error); },
  async createRoom(me, format, deck, state = {}) {
    const c = await sb(); const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (let i = 0; i < 5; i++) {
      const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => A[b % A.length]).join('');
      const { data, error } = await c.from('rooms').insert({ code, host: me, format, state }).select('id,code').single();
      if (error?.code === '23505') continue; if (error) fail(error);
      const { error: e2 } = await c.from('room_players').insert({ room_id: data.id, user_id: me, team: 1, slot: 'A', deck_name: deck || '' }); if (e2) fail(e2);
      return data;
    }
    fail(null);
  },
  async findRoom(code) { const c = await sb(); const { data, error } = await c.from('rooms').select('id,code,format,status,host,state').eq('code', code.toUpperCase().replace(/[^A-Z0-9]/g, '')).maybeSingle(); if (error) fail(error); return data; },
  async joinRoom(room, me, deck, seat) {
    const c = await sb();
    const { data: taken } = await c.from('room_players').select('team,slot').eq('room_id', room.id);
    const free = (room.format === '2v2' ? ['2A', '2B', '1B', '1A'] : ['2A', '1A']).filter(k => !(taken || []).some(t => t.team + t.slot === k));
    const res = room.state?.res?.[me]?.seat; const pick = [seat, res].find(k => k && free.includes(k)) || free[0];
    if (!pick) { if ((taken || []).length && (await c.from('room_players').select('user_id').eq('room_id', room.id).eq('user_id', me)).data?.length) return; fail({ message: 'La salle est pleine : il n’y a plus de place pour jouer' }); }
    const { error } = await c.from('room_players').insert({ room_id: room.id, user_id: me, team: +pick[0], slot: pick[1], deck_name: deck || '' });
    if (error && error.code !== '23505') fail({ message: /pleine/.test(error.message) ? error.message : /row-level/i.test(error.message) ? 'Cette salle n’accepte plus de joueurs' : '' });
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
  async myTeams(me) {
    const c = await sb(); const { data: mm } = await c.from('team_members').select('team_id').eq('user_id', me); const ids = (mm || []).map(x => x.team_id); if (!ids.length) return [];
    return real.teamsById(ids);
  },
  async teamsById(ids) {
    const c = await sb(); const { data, error } = await c.from('teams').select('id,name,owner,tag,crest,team_members(user_id,status,p:profiles(' + PROF + '))').in('id', ids); if (error) fail(error);
    return (data || []).map(t => ({ id: t.id, name: t.name, owner: t.owner, tag: t.tag || '', crest: t.crest || null, members: (t.team_members || []).map(m => ({ id: m.user_id, status: m.status, pseudo: m.p?.pseudo || '?', avatar: m.p?.avatar || {} })) }));
  },
  async friendTeams(ids) { if (!ids.length) return []; const c = await sb(); const { data } = await c.from('team_members').select('team_id').in('user_id', ids).eq('status', 'accepted'); const t = [...new Set((data || []).map(x => x.team_id))]; return t.length ? real.teamsById(t) : []; },
  async createTeam(me, name, x = {}) { const c = await sb(); const { data, error } = await c.from('teams').insert({ name, owner: me, tag: x.tag || null, crest: x.crest || null }).select('id').single(); if (error) fail(error); const { error: e2 } = await c.from('team_members').insert({ team_id: data.id, user_id: me, status: 'accepted' }); if (e2) fail(e2); return data.id; },
  async teamInvite(teamId, to) { const c = await sb(); const { error } = await c.from('team_members').insert({ team_id: teamId, user_id: to }); if (error) fail({ message: /maximum/.test(error.message) ? 'Une équipe compte 2 joueurs maximum' : error.code === '23505' ? 'Déjà invité' : '' }); await c.from('invites').insert({ to_user: to, kind: 'team', team_id: teamId }); },
  async pendingTeams(me) { const c = await sb(); const { data, error } = await c.from('team_members').select('team_id').eq('user_id', me).neq('status', 'accepted'); if (error) fail(error); return (data || []).map(x => x.team_id); },
  async teamAccept(teamId, me) { const c = await sb(); const { error } = await c.from('team_members').update({ status: 'accepted' }).eq('team_id', teamId).eq('user_id', me); if (error) fail(error); },
  async teamLeave(teamId, who) { const c = await sb(); await c.from('team_members').delete().eq('team_id', teamId).eq('user_id', who); },
  async teamStyle(teamId, x) { const c = await sb(); const { error } = await c.from('teams').update({ name: x.name, tag: x.tag || null, crest: x.crest }).eq('id', teamId); if (error) fail(error); },
  async teamDelete(teamId) { const c = await sb(); await c.from('teams').delete().eq('id', teamId); },
  async invites(me) { const c = await sb(); const { data } = await c.from('invites').select('id,kind,room_id,team_id,seat,created_at,f:profiles!invites_from_user_fkey(' + PROF + '),t:teams(name),r:rooms(id,code,format,status,state)').eq('to_user', me).order('created_at', { ascending: false }).limit(20); return (data || []).filter(i => i.kind === 'team' ? i.t : i.r && i.r.status === 'waiting'); },
  async invite(to, kind, roomId, seat) { const c = await sb(); const { error } = await c.from('invites').insert({ to_user: to, kind, room_id: roomId || null, seat: seat || null }); if (error) fail(error); },
  async delInvite(id) { const c = await sb(); await c.from('invites').delete().eq('id', id); },
  async tournaments() { const c = await sb(); const { data, error } = await c.rpc('tournaments_list'); if (error) fail(error); return data || []; },
  async tournament(id) { const c = await sb(); const { data, error } = await c.rpc('tournament_get', { p_id: id }); if (error) fail(error); return data; },
  async tCreate(name, size) { const c = await sb(); const { data, error } = await c.rpc('tournament_create', { p_name: name, p_size: size }); if (error) fail(error); return data; },
  async tJoin(id) { const c = await sb(); const { error } = await c.rpc('tournament_join', { p_id: id }); if (error) fail(error); },
  async tLeave(id) { const c = await sb(); const { error } = await c.rpc('tournament_leave', { p_id: id }); if (error) fail(error); },
  async tStart(id) { const c = await sb(); const { error } = await c.rpc('tournament_start', { p_id: id }); if (error) fail(error); },
  async tClaim(match, room) { const c = await sb(); const { data, error } = await c.rpc('tournament_claim', { p_match: match, p_room: room }); if (error) fail(error); return data; },
  async liveDuels() { const c = await sb(); const { data, error } = await c.rpc('live_duels'); if (error) fail(error); return data || []; },
  async friendRooms(ids) { if (!ids.length) return []; const c = await sb(); const { data } = await c.from('rooms').select('id,code,format,host,created_at').eq('status', 'waiting').in('host', ids).gt('created_at', new Date(Date.now() - 6 * 3600e3).toISOString()); return data || []; },
  async channel(name, handlers) {
    const c = await sb(); const ch = c.channel(name, { config: { broadcast: { self: false } } });
    Object.entries(handlers.broadcast || {}).forEach(([ev, fn]) => ch.on('broadcast', { event: ev }, ({ payload }) => fn(payload)));
    (handlers.db || []).forEach(([table, filter, fn]) => ch.on('postgres_changes', filter ? { event: '*', schema: 'public', table, filter } : { event: '*', schema: 'public', table }, fn));
    ch.subscribe(); return { send: (event, payload) => ch.send({ type: 'broadcast', event, payload }), close: () => c.removeChannel(ch) };
  }
};
export const api = window.__VERSUS_API || real;

// ——— état du compte ———
export const ON = { me: null, checked: false };
export async function whoami(force) { if (ON.checked && !force) return ON.me; try { ON.me = await api.session(); ON.checked = true; } catch (e) { ON.me = ON.me || null; /* erreur réseau : on revérifiera la prochaine fois */ } if (ON.me) setTimeout(() => { watchInvites(); syncAudio(ON.me); }, 0); return ON.me; }
// réglages audio : suivent le compte en ligne (le plus récent gagne)
addEventListener('audio-prefs', async e => { try { const me = ON.me || await whoami(); if (me && api.saveAudio) await api.saveAudio(me.id, e.detail); } catch (err) {} });
async function syncAudio(me) { try { if (!me || !api.loadAudio) return; const r = await api.loadAudio(me.id); const { mergeRemote, prefs } = await import('./audio.js'); if (r) mergeRemote(r); if (!r || (prefs().t || 0) > (r.t || 0)) await api.saveAudio(me.id, prefs()); } catch (err) {} }
const needMe = async () => { const m = await whoami(); if (!m) { go('#/compte?next=' + encodeURIComponent(location.hash.slice(1))); return null; } return m; };
const mountAsync = (fn) => () => { fn().catch(e => toast(e.message || 'Erreur réseau')).finally(() => { if (ON.me) refreshNotif(); }); }; // chaque écran en ligne remet la pastille à jour (après accepter, refuser…)
const box = () => document.getElementById('onl');
const loader = '<div class="onl-load"><span class="spin" aria-hidden="true"></span>Connexion…</div>';
const decks = () => S.data.decks.filter(d => !d.archived);
const myDeckName = () => decks().find(d => d.id === S.data.profile.favDeck)?.name || decks()[0]?.name || '';

// ——— Social : l'accueil de tout le mode en ligne ———
R.social = {
  nav: 'social',
  html: () => `<div class="row pgh" style="margin-bottom:12px"><div class="grow"><div class="lab">VERSUS EN LIGNE</div><h1 class="gt h1" style="margin:4px 0 0">Social</h1></div></div><div id="onl">${loader}</div>`,
  mount: mountAsync(async () => {
    const el = box(); const me = await whoami(true); if (!el) return;
    el.onclick = e => { if (e.target.closest('[data-rank]')) return rankSheet(me); onInvClick(e, me); };
    if (!me) { repaint(el).innerHTML = `<div class="pn soc-hero enter">${avatar(null, 76)}<div class="gt" style="font-size:20px;margin-top:10px">Joue avec tes amis</div><p class="sb" style="margin:6px 0 14px">Crée ton compte gratuit en 10 secondes : pseudo et mot de passe, sans e-mail. Ajoute tes potes et lance des duels en direct, PV partagés sur tous les téléphones.</p><a class="pg big" href="#/compte?next=social">Créer mon compte</a><a class="lnk" href="#/compte?next=social" style="display:block;margin-top:12px">J’ai déjà un compte</a></div>`; return; }
    const fr = await api.friends(me.id).catch(() => []); const acc = fr.filter(f => f.status === 'accepted'), inc = fr.filter(f => f.status === 'pending' && !f.mine);
    const [rooms, invs, teams, chats, trs, lives, tns] = await Promise.all([api.friendRooms(acc.map(f => f.who.id)).catch(() => []), api.invites(me.id).catch(() => []), api.myTeams(me.id).catch(() => []), api.chats().catch(() => []), api.trades().catch(() => []), api.liveDuels().catch(() => []), api.tournaments().catch(() => [])]);
    ON.trades = trs.filter(x => x.to_user === me.id && x.status === 'pending').length;
    const { chatRow } = await import('./chat.js');
    repaint(el).innerHTML = cols('foot soc', `${invs.length ? sec('Invitations', `<span class="lab" style="order:3">${invs.length}</span>`) + `<div class="list">${invs.map(invRow).join('')}</div>` : ''}<a class="pn row-p soc-me enter" href="#/compte">${avatar(null, 52)}<div class="grow"><div class="nm" style="font-size:17px">${esc(me.pseudo)}</div><div class="sb"><span class="live-dot" aria-hidden="true" style="background:#7fc982;box-shadow:0 0 8px #7fc982"></span>connecté</div></div><span class="chev2">›</span></a>
      <a class="pg big enter" href="#/salle" style="margin-top:14px">\ue000 Salle de duel</a><div class="list soc-l enter"><button class="pn row-p" data-rank><span aria-hidden="true">\ue008</span><span class="grow nm">Classement entre amis</span><span class="chev2">›</span></button><a class="pn row-p" href="#/tournois"><span aria-hidden="true">\ue000</span><span class="grow nm">Tournois entre amis</span>${tns.filter(t => t.todo || (!t.mine && t.status === 'open')).length ? `<b class="tr-n">${tns.filter(t => t.todo || (!t.mine && t.status === 'open')).length}</b>` : ''}<span class="chev2">›</span></a><a class="pn row-p" href="#/echanges"><span aria-hidden="true">\ue012</span><span class="grow nm">Échanges de cartes</span>${ON.trades ? `<b class="tr-n">${ON.trades}</b>` : ''}<span class="chev2">›</span></a></div>`, `${sec('Messages', `<a class="x" href="#/chats">${chats.length ? 'TOUT VOIR' : 'OUVRIR'}</a>`)}
      ${chats.length ? `<div class="list">${chats.slice(0, 3).map(c => chatRow(c, me)).join('')}</div>` : `<a class="pn hempty" href="#/chats" style="text-decoration:none;color:inherit"><span class="medal" style="width:44px;height:44px;font-size:20px">\ue016</span><div><b>Aucune discussion</b><span class="sb" style="display:block">Touche un ami pour lui écrire, ou crée un groupe.</span></div></a>`}
      ${lives.length ? sec('Duels en cours', '<span class="lab live-l"><span class="live-dot" aria-hidden="true"></span>EN DIRECT</span>') + `<div class="list">${lives.map(r => { const P = r.players || []; return `<a class="pn row-p" href="#/regarder/${r.id}"><span class="duo">${P.slice(0, 2).map(p => pav(p, 34)).join('')}</span><div class="grow" style="min-width:0"><div class="nm ell">${P.map(p => esc(p.pseudo)).join(' contre ')}</div><div class="sb">Sur le plateau · ${Math.max(1, Math.round((Date.now() - new Date(r.created_at)) / 60000))} min</div></div><span class="pg sm">\ue013 Regarder</span></a>`; }).join('')}</div>` : ''}
      ${rooms.length ? sec('Tes amis t’attendent') + `<div class="list">${rooms.map(r => { const f = acc.find(x => x.who.id === r.host); return `<a class="pn row-p" href="#/room/${r.id}">${pav(f?.who, 44)}<div class="grow"><div class="nm">${esc(f?.who.pseudo || '?')}</div><div class="sb">${r.format === '2v2' ? '2 contre 2' : '1 contre 1'} · code ${esc(r.code)}</div></div><span class="pg sm">Rejoindre</span></a>`; }).join('')}</div>` : ''}
      ${sec('Mes équipes', '<a class="x" href="#/equipes">GÉRER</a>')}
      ${teams.length ? `<div class="list">${teams.map(t => `<a class="pn row-p" href="#/equipes">${crest(t.crest, 38)}<div class="grow" style="min-width:0"><div class="nm ell">${esc(t.name)}</div><div class="sb ell">${esc(t.members.map(m => m.pseudo + (m.status === 'pending' ? ' (invité)' : '')).join(' & '))}</div></div><span class="chev2">›</span></a>`).join('')}</div>` : `<a class="pn hempty" href="#/equipes" style="text-decoration:none;color:inherit"><span class="medal" style="width:44px;height:44px;font-size:20px">\ue031</span><div><b class="cz">Crée ton équipe</b><div class="sb">Un nom et un coéquipier pour les 2 contre 2.</div></div></a>`}`, `${sec('Mes amis', '<a class="x" href="#/amis">GÉRER</a>')}
      ${inc.length ? `<a class="pn row-p soc-req" href="#/amis"><span class="nb-ic">\ue028</span><div class="grow"><div class="nm">${inc.length} demande${inc.length > 1 ? 's' : ''} d’ami</div><div class="sb">${esc(inc.map(f => f.who.pseudo).join(', '))}</div></div><span class="pg sm">Voir</span></a>` : ''}
      ${acc.length ? `<div class="soc-fr">${acc.map(f => `<a class="soc-f" href="#/ami/${f.who.id}">${pav(f.who, 54)}<span class="ell">${esc(f.who.pseudo)}</span></a>`).join('')}<a class="soc-f add" href="#/amis"><span class="soc-plus">+</span><span>Ajouter</span></a></div>` : `<a class="pn hempty" href="#/amis" style="text-decoration:none;color:inherit"><span class="medal" style="width:44px;height:44px;font-size:20px">+</span><div><b class="cz">Ajoute tes premiers amis</b><div class="sb">Cherche leur pseudo Versus.</div></div></a>`}`);
  })
};

// ——— Invitations (duel ou équipe) ———
const invText = i => i.kind === 'team' ? `t’invite dans l’équipe « ${esc(i.t?.name || '?')} »` : `t’invite à un duel · ${roomLabel(i.r || {})}`;
// classement : toi et tes amis, 1 contre 1 et 2 contre 2 séparés (seuls les duels en ligne terminés comptent)
async function rankSheet(me, fmt = '1v1') {
  const el = sheet(`<div class="gt h2 center" style="margin-bottom:10px">Classement entre amis</div>${seg('rkf', [['1v1', '1 contre 1'], ['2v2', '2 contre 2']], fmt)}<div id="rkl" style="margin-top:12px">${loader}</div>`);
  el.querySelector('[data-seg=rkf]').onclick = e => { const v = e.target.closest('button')?.dataset.v; if (v && v !== fmt) rankSheet(me, v); };
  let L = []; try { L = await api.ranking(fmt); } catch (e) { const b = document.getElementById('rkl'); if (b) b.innerHTML = '<p class="sb center">Classement indisponible pour le moment.</p>'; return; }
  const b = document.getElementById('rkl'); if (!b) return;
  b.innerHTML = L.length ? `<div class="list">${L.map((r, i) => { const n = r.wins + r.losses; return `<div class="pn row-p${r.user_id === me?.id ? ' on' : ''}"><div class="gt" style="width:28px;text-align:center">${i < 3 && n ? ['\ue046', '\ue047', '\ue048'][i] : i + 1}</div>${pav({ pseudo: r.pseudo, avatar: r.avatar }, 40)}<div class="grow" style="min-width:0"><div class="nm ell">${esc(r.pseudo)}</div><div class="sb">${n ? `${r.wins} victoire${r.wins > 1 ? 's' : ''} · ${r.losses} défaite${r.losses > 1 ? 's' : ''} · ${Math.round(r.wins / n * 100)} %` : 'Aucun duel'}</div></div></div>`; }).join('')}</div>`
    : '<p class="sb center">Ajoute des amis pour voir le classement.</p>';
}
const invRow = i => `<div class="pn row-p inv">${pav(i.f, 44)}<div class="grow" style="min-width:0"><div class="nm ell">${esc(i.f?.pseudo || '?')}</div><div class="sb">${invText(i)}</div></div><button class="pg sm" data-invok="${i.id}">${i.kind === 'team' ? 'Accepter' : 'Rejoindre'}</button><button class="ib2 sm" data-invno="${i.id}" aria-label="Refuser">\ue006</button></div>`;
let INV = [];
async function onInvClick(e, me) {
  const b = e.target.closest('[data-invok],[data-invno]'); if (!b || !me) return;
  const id = +(b.dataset.invok || b.dataset.invno); const i = INV.find(x => x.id === id) || (await api.invites(me.id)).find(x => x.id === id); if (!i) return;
  b.disabled = true; document.getElementById('invban')?.remove();
  try {
    if (b.dataset.invno) { await api.delInvite(id); if (i.kind === 'team') await api.teamLeave(i.team_id, me.id); toast('Invitation refusée'); render(); return; }
    await api.delInvite(id);
    if (i.kind === 'team') { await api.teamAccept(i.team_id, me.id); sound('badge'); toast('Tu as rejoint l’équipe ' + (i.t?.name || '')); render(); return; }
    const r = await api.findRoom(i.r.code); if (!r || r.status !== 'waiting') { toast('Ce duel a déjà commencé ou est fermé'); render(); return; }
    await api.joinRoom(r, me.id, myDeckName(), i.seat); go('#/room/' + r.id);
  } catch (er) { toast(er.message); b.disabled = false; }
}
// bandeau qui apparaît sur n'importe quel écran quand un ami t'invite
function invBanner(i, me) {
  document.getElementById('invban')?.remove(); if (/^#\/(room|live|simon|simplay)/.test(location.hash)) return;
  const d = document.createElement('div'); d.id = 'invban'; d.className = 'inv-ban'; d.setAttribute('role', 'alert'); d.innerHTML = invRow(i);
  d.addEventListener('click', e => { if (e.target.closest('[data-invno]') && false) return; onInvClick(e, me); });
  document.body.appendChild(d); sound('coin'); buzz(20); setTimeout(() => d.remove(), 20000);
}
let invCh = null;
let invBusy = false;
export async function watchInvites() {
  const me = ON.me; if (!me || invCh || invBusy) return; invBusy = true;
  const pull = async ev => { INV = await api.invites(me.id).catch(() => INV); const fresh = INV.find(x => x.id === ev?.new?.id); if (fresh) invBanner(fresh, me); refreshNotif(); };
  // demande d'ami reçue : petit message, la pastille se met à jour
  const fr = async ev => { if (ev?.eventType === 'INSERT' && ev.new?.status === 'pending') { const l = await api.friends(me.id).catch(() => []); const f = l.find(x => x.id === ev.new.id); if (f) { sound('badge'); toast('\ue017 ' + f.who.pseudo + ' t’a demandé en ami'); } } refreshNotif(); };
  invCh = await api.channel('inv:' + me.id, { db: [['invites', 'to_user=eq.' + me.id, pull], ['friendships', 'addressee=eq.' + me.id, fr], ['team_members', 'user_id=eq.' + me.id, () => refreshNotif()], ['messages', null, ev => { if (ev?.eventType === 'INSERT') dispatchEvent(new CustomEvent('versus-msg', { detail: ev.new })); refreshNotif(); }], ['chat_members', 'user_id=eq.' + me.id, () => refreshNotif()]] }).catch(() => null);
  INV = await api.invites(me.id).catch(() => []); invBusy = false; refreshNotif(); setTimeout(syncDecks, 1500);
}
// mes decks sont visibles par mes amis (nom, illustration, nombre de cartes ; contenu seulement s'il n'est pas masqué)
let syncT = 0;
export async function syncDecks() {
  const me = ON.me; if (!me) return; const t = ++syncT;
  try {
    const { curVer, deckIssues, allIds } = await import('./ui.js'); const { ensure } = await import('./cards.js');
    const live = S.data.decks.filter(d => !d.archived);
    await ensure([...new Set(live.flatMap(d => allIds(curVer(d))))]).catch(() => {}); if (t !== syncT) return;
    // un deck masqué : tes amis voient son nom, son illustration et son nombre de cartes, jamais son contenu (il n'est pas envoyé)
    const rows = live.map(d => { const v = curVer(d); const h = !!d.hidden; const n = Object.values(v.main).reduce((a, b) => a + b, 0);
      return { owner: me.id, id: String(d.id).slice(0, 40), name: String(d.name || 'Deck').slice(0, 40), cover: d.cover ? +d.cover : null, hidden: h, valid: !deckIssues(v).length, cards: n, main: h ? {} : v.main, extra: h ? {} : v.extra, side: h ? {} : v.side, updated_at: new Date(v.date || Date.now()).toISOString() }; });
    const have = await api.myShared(me.id); const keep = new Set(rows.map(r => r.id));
    await api.putDecks(rows); await api.dropDecks(me.id, have.map(h => h.id).filter(id => !keep.has(id)));
  } catch (e) {}
}
// nombre de choses qui attendent une réponse : demandes d'ami + invitations (duel, équipe) + équipes en attente sans invitation
let nfT = 0;
export async function refreshNotif() {
  const me = ON.me; if (!me) return setNB(0); const t = ++nfT;
  try {
    const [fr, inv, tm, ch, trs] = await Promise.all([api.friends(me.id), api.invites(me.id), api.pendingTeams(me.id), api.chats().catch(() => []), api.trades().catch(() => [])]); if (t !== nfT) return;
    ON.trades = trs.filter(x => x.to_user === me.id && x.status === 'pending').length;
    const tinv = new Set(inv.filter(i => i.kind === 'team').map(i => i.team_id)); ON.unread = ch.reduce((a, c) => a + (c.unread || 0), 0);
    setNB(fr.filter(f => f.status === 'pending' && !f.mine).length + inv.length + tm.filter(id => !tinv.has(id)).length + ON.unread + (ON.trades || 0));
    dispatchEvent(new CustomEvent('versus-notif', { detail: { chats: ch } }));
  } catch (e) {}
}
setInterval(() => { if (ON.me && document.visibilityState === 'visible') refreshNotif(); }, 60000);
document.addEventListener('visibilitychange', () => { if (!ON.me) return; if (document.visibilityState === 'visible') refreshNotif(); else syncDecks(); });
setTimeout(() => whoami(), 2500);

// ——— Équipes ———
const TCOL = ['Rouge rubis', 'Orange braise', 'Or', 'Vert jade', 'Turquoise', 'Bleu roi', 'Violet', 'Magenta', 'Acier', 'Obsidienne'];
const initials = n => { const w = n.trim().split(/\s+/).filter(Boolean); return (w.length > 1 ? w.map(x => x[0]).join('') : (w[0] || '').slice(0, 3)).slice(0, 4).toUpperCase(); };
function forge(st, edit) {
  const c = st.crest;
  return `<div class="forge enter" id="forge">${cols('foot', `
    <div class="forge-prev">${banner(c, st.name, st.tag)}</div>
    <div class="fstep"><div class="fh"><span class="fn">1</span><b>Nom de l’équipe</b><span class="fc" id="fcnt">${st.name.length}/24</span></div>
      <input class="inp big" id="tn" maxlength="24" placeholder="Ex. Les Dragons d’Or" value="${esc(st.name)}" autocomplete="off" enterkeyhint="done">
      <div class="row tagrow"><label for="tt" class="sb">Abréviation</label><input class="inp tag" id="tt" maxlength="4" placeholder="DDO" value="${esc(st.tag)}" autocomplete="off" autocapitalize="characters"><span class="sb">2 à 4 lettres, affichée sur ta bannière</span></div></div>`, `<div class="fstep"><div class="fh"><span class="fn">2</span><b>Emblème</b><span class="fc">${SYMBOLS.find(x => x[0] === c.s)[1]}</span></div>
      <div class="fgrid">${SYMBOLS.map(([k, t]) => `<button class="fopt ${c.s === k ? 'on' : ''}" data-fs="${k}" aria-label="${t}" aria-pressed="${c.s === k}">${crest({ ...c, s: k }, 52)}</button>`).join('')}</div></div>
    <div class="fstep"><div class="fh"><span class="fn">3</span><b>Forme du blason</b></div>
      <div class="fshapes">${SHAPES.map(([k, t]) => `<button class="fopt ${c.f === k ? 'on' : ''}" data-ff="${k}" aria-pressed="${c.f === k}">${crest({ ...c, f: k }, 40)}<span>${t}</span></button>`).join('')}</div></div>
    <div class="fstep"><div class="fh"><span class="fn">4</span><b>Couleur</b><span class="fc">${TCOL[COLORS.indexOf(c.c)] || ''}</span></div>
      <div class="fcols">${COLORS.map((k, i) => `<button class="fcol ${c.c === k ? 'on' : ''}" data-fc="${k}" style="--k:${k}" aria-label="${TCOL[i]}" aria-pressed="${c.c === k}"></button>`).join('')}</div></div>`, `<button class="pg" id="tmk" data-sfx="ui_confirm">${edit ? 'Enregistrer le blason' : 'Créer l’équipe'}</button>
    ${st.cancel ? '<button class="lnk" id="tcancel" style="display:block;margin:12px auto 0" data-back>Annuler</button>' : ''}`)}</div>`;
}
R.equipes = {
  nav: 'social',
  html: () => hdr('Mes équipes', 'DUO POUR LES 2 CONTRE 2') + `<div id="onl">${loader}</div>`,
  mount: mountAsync(async () => {
    const me = await needMe(); if (!me) return; const el = box(); if (!el) return;
    const [teams, friends] = await Promise.all([api.myTeams(me.id), friendsOf(me)]);
    const mine = teams.filter(t => t.members.some(m => m.id === me.id && m.status === 'accepted'));
    let st = null, editId = null;
    const list = () => cols('one teams-l', `${mine.length ? `<button class="pg dark md newteam" id="tnew">＋ Créer une autre équipe</button>` : ''}
      ${mine.map(t => { const owner = t.owner === me.id; const mates = t.members.filter(m => m.id !== me.id); const full = t.members.length >= 2;
        return `<div class="pn team-c enter" data-team="${t.id}">${banner(t.crest, t.name, t.tag)}
        <div class="row" style="gap:10px;margin-top:12px"><span class="duo">${t.members.map(m => pav(m, 40)).join('')}</span><div class="grow sb ell">${esc(t.members.map(m => m.pseudo + (m.status === 'pending' ? ' · invité' : '')).join(' & '))}</div>${owner ? `<button class="chip" data-tedit="${t.id}">Modifier</button>` : ''}</div>
        ${mates.some(m => m.status === 'accepted') ? `<button class="pg dark sm" data-tchat="${t.id}" style="margin-top:10px">\ue016 Discussion de l’équipe</button>` : ''}
        ${!full && owner ? `<div class="lab" style="margin:12px 0 6px">INVITER UN COÉQUIPIER</div>${friends.length ? `<div class="chips-w">${friends.map(f => `<button class="chip" data-tinv="${t.id}" data-u="${f.id}">${esc(f.pseudo)}</button>`).join('')}</div>` : '<p class="sb">Ajoute d’abord des amis dans Social.</p>'}` : ''}
        ${owner && mates.length ? `<div class="row" style="gap:8px;margin-top:10px">${mates.map(m => `<button class="lnk" data-tkick="${t.id}" data-u="${m.id}">Retirer ${esc(m.pseudo)}</button>`).join('')}</div>` : ''}
        <button class="lnk danger" style="display:block;margin:10px 0 0" ${owner ? `data-tdel="${t.id}">Supprimer l’équipe` : `data-tquit="${t.id}">Quitter l’équipe`}</button></div>`; }).join('')}`);
    const draw = () => { repaint(el).innerHTML = st ? forge(st, editId) : list(); };
    const open = t => { editId = t?.id || null; st = { name: t?.name || '', tag: t?.tag || '', tagAuto: !t?.tag, crest: { ...DEF, ...(t?.crest || {}) }, cancel: !!mine.length }; draw(); el.querySelector('#tn')?.focus({ preventScroll: true }); };
    const prev = () => { const p = el.querySelector('.forge-prev'); if (p) p.innerHTML = banner(st.crest, st.name, st.tag); };
    if (!mine.length) open(); else draw();
    el.oninput = e => { if (!st) return;
      if (e.target.id === 'tn') { st.name = e.target.value; el.querySelector('#fcnt').textContent = st.name.length + '/24'; if (st.tagAuto) { st.tag = initials(st.name); el.querySelector('#tt').value = st.tag; } }
      if (e.target.id === 'tt') { st.tag = e.target.value.toUpperCase().replace(/[^A-Z0-9À-Ý]/g, ''); e.target.value = st.tag; st.tagAuto = !st.tag; }
      prev(); };
    el.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      try {
        if (st && (b.dataset.fs || b.dataset.ff || b.dataset.fc)) { if (b.dataset.fs) st.crest.s = b.dataset.fs; if (b.dataset.ff) st.crest.f = b.dataset.ff; if (b.dataset.fc) st.crest.c = b.dataset.fc; const y = scrollY; draw(); scrollTo(0, y); el.querySelector('.forge-prev .crest')?.animate([{ transform: 'scale(.82) rotate(-6deg)' }, { transform: 'scale(1.06)' }, { transform: 'none' }], { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 380, easing: 'cubic-bezier(.2,.8,.3,1.2)' }); return; }
        if (b.dataset.tchat) { b.disabled = true; return go('#/chat/' + await api.teamChat(b.dataset.tchat)); }
        if (b.id === 'tnew') return open();
        if (b.dataset.tedit) return open(mine.find(t => t.id === b.dataset.tedit));
        if (b.id === 'tcancel') { st = null; return draw(); }
        if (b.id === 'tmk') { const n = st.name.trim(); if (n.length < 2) { el.querySelector('#tn').focus(); return toast('Donne un nom à ton équipe (2 lettres minimum)'); }
          const x = { name: n, tag: st.tag.length >= 2 ? st.tag : '', crest: st.crest }; b.disabled = true;
          if (editId) { await api.teamStyle(editId, x); toast('Blason enregistré'); } else { await api.createTeam(me.id, n, x); sound('badge'); toast('Équipe créée'); } render(); return; }
        if (b.dataset.tinv) { b.disabled = true; await api.teamInvite(b.dataset.tinv, b.dataset.u); toast('Invitation envoyée'); render(); }
        if (b.dataset.tkick) { await api.teamLeave(b.dataset.tkick, b.dataset.u); render(); }
        if (b.dataset.tquit) { if (!await confirmBox('Quitter cette équipe ?', 'Quitter', true)) return; await api.teamLeave(b.dataset.tquit, me.id); render(); }
        if (b.dataset.tdel) { if (!await confirmBox('Supprimer cette équipe ?', 'Supprimer', true)) return; await api.teamDelete(b.dataset.tdel); render(); }
      } catch (er) { toast(er.message); b.disabled = false; }
    };
  })
};

// ——— Compte ———
R.compte = {
  nav: 'home',
  html: () => hdr('Mon compte', 'VERSUS EN LIGNE') + `<div id="onl">${loader}</div>`,
  mount: mountAsync(async () => {
    const me = await whoami(true); const el = box(); if (!el) return;
    if (me) {
      repaint(el).innerHTML = cols('mid', `<div class="center enter">${pav(me, 96)}<div class="gt" style="font-size:26px;margin-top:10px">${esc(me.pseudo)}</div><div class="sb">Connecté · tes amis te trouvent avec ce pseudo</div></div>`, `
        <div class="list" style="margin-top:16px"><a class="pn row-p" href="#/amis">${medal('A', 36, 1)}<div class="grow"><div class="nm">Mes amis</div><div class="sb">Ajouter, accepter, voir</div></div><span class="chev2">›</span></a>
        <a class="pn row-p" href="#/salle">${medal('S', 36, 2)}<div class="grow"><div class="nm">Salle de duel</div><div class="sb">Duel en direct avec PV partagés</div></div><span class="chev2">›</span></a></div>
        <button class="lnk" style="display:block;margin:22px auto 0" data-act="out">Se déconnecter</button>`);
      if (S.data.profile.pseudo !== me.pseudo) { S.data.profile.pseudo = me.pseudo; save(); }
      return;
    }
    let mode = 'new'; const qs = new URLSearchParams(location.hash.split('?')[1] || ''); const first = qs.get('first') === '1';
    const later = () => { S.data.accSkip = true; save(); go('#/' + (qs.get('next') || 'ygo')); };
    const draw = () => {
      repaint(el).innerHTML = cols('mid', first ? `<div class="acc-hi enter"><div class="lab">BIENVENUE DANS L’ARÈNE</div><div class="gt" style="font-size:24px;margin:4px 0 10px">Crée ton compte de duelliste</div>
        <div class="acc-perks"><span><b>\ue017</b>Ajoute tes amis</span><span><b>\ue000</b>Duels en direct</span><span><b>\ue029</b>Équipes 2 contre 2</span></div><p class="sb" style="margin:10px 0 0">Gratuit, 10 secondes, sans e-mail. Tu restes connecté sur ce téléphone.</p></div>`
        : `<div class="center enter" style="margin-bottom:14px">${avatar(null, 84)}<p class="sb" style="margin:10px 0 0">Crée ton compte pour ajouter tes amis et jouer en direct. Tes decks et tes stats restent sur ton téléphone.</p></div>`, `
        ${seg('cm', [['new', 'Créer un compte'], ['in', 'J’ai déjà un compte']], mode)}
        <form id="cf" style="margin-top:14px" autocomplete="on"><label class="fld"><span>Pseudo</span><input class="inp" id="cp" name="username" autocomplete="username" maxlength="20" value="${esc(mode === 'new' ? (S.data.profile.pseudo || '') : '')}" placeholder="ex. Dixxwo"><small class="acc-hint" id="cph" aria-live="polite"></small></label>
        <label class="fld"><span>Mot de passe</span><input class="inp" id="cw" name="password" type="password" autocomplete="${mode === 'new' ? 'new-password' : 'current-password'}" maxlength="72" placeholder="6 caractères minimum"><small class="acc-pw" id="cwh" aria-hidden="true"><i></i><i></i><i></i></small></label>
        <button class="pg" type="submit" id="cgo">${mode === 'new' ? 'Créer mon compte' : 'Me connecter'}</button>
        <p class="sb center" style="margin-top:10px">${mode === 'new' ? 'Pas d’e-mail demandé. Note bien ton mot de passe : sans e-mail, il ne peut pas être récupéré.' : ''}</p></form>${first ? '<button class="lnk" id="clater" style="display:block;margin:14px auto 0">Plus tard</button>' : ''}`);
      el.querySelector('#clater')?.addEventListener('click', later);
      // pseudo libre ou déjà pris, et force du mot de passe, en direct
      const cp = el.querySelector('#cp'), cph = el.querySelector('#cph'), cw = el.querySelector('#cw'), cwh = el.querySelector('#cwh'); let pt;
      const hint = (t, ok) => { cph.textContent = t; cph.className = 'acc-hint ' + (ok === true ? 'ok' : ok === false ? 'no' : ''); };
      cp.addEventListener('input', () => { clearTimeout(pt); const v = cp.value.trim(); if (mode !== 'new') return hint(''); if (!v) return hint(''); if (v.length < 3) return hint('3 caractères minimum', false);
        hint('Vérification…'); pt = setTimeout(async () => { const free = await api.pseudoFree(v).catch(() => null); if (cp.value.trim() !== v) return; hint(free == null ? '' : free ? '\ue007 Pseudo libre' : '\ue006 Déjà pris, essaie un autre', free); }, 450); });
      cw.addEventListener('input', () => { const n = cw.value.length; const lv = n >= 10 ? 3 : n >= 6 ? 2 : n ? 1 : 0; cwh.dataset.lv = lv; });
      if (mode === 'new' && cp.value.trim()) cp.dispatchEvent(new Event('input'));
      el.querySelector('[data-seg=cm]').addEventListener('click', e => { const v = e.target.closest('button')?.dataset.v; if (v && v !== mode) { mode = v; draw(); } });
      el.querySelector('#cf').addEventListener('submit', async e => {
        e.preventDefault(); const b = el.querySelector('#cgo'); const p = el.querySelector('#cp').value.trim(), w = el.querySelector('#cw').value;
        if (p.length < 3) return toast('Pseudo : 3 caractères minimum'); if (w.length < 6) return toast('Mot de passe : 6 caractères minimum');
        b.disabled = true; b.textContent = 'Un instant…';
        try { ON.me = mode === 'new' ? await api.signup(p, w, pubAv()) : await api.signin(p, w); ON.checked = true; watchInvites(); sound('badge'); toast(mode === 'new' ? 'Compte créé, bienvenue ' + p : 'Connecté'); const nx = new URLSearchParams(location.hash.split('?')[1] || '').get('next'); go('#/' + (nx || 'compte')); if (!nx) render(); }
        catch (er) { toast(er.message); b.disabled = false; b.textContent = mode === 'new' ? 'Créer mon compte' : 'Me connecter'; }
      });
    };
    draw();
  }),
  act: { out: async () => { if (!await confirmBox('Te déconnecter de Versus en ligne ? Tes decks et stats restent sur ce téléphone.', 'Se déconnecter', true)) return; await api.signout(); invCh?.close(); invCh = null; ON.me = null; setNB(0); render(); } }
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
    repaint(el).innerHTML = cols('even', `<div class="pn srch enter"><input class="inp" id="fq" maxlength="20" placeholder="Chercher un pseudo…" autocomplete="off" enterkeyhint="search"><button class="pg sm" id="fgo">Chercher</button></div><div id="fres"></div>
      ${rooms.length ? sec('Salles de tes amis') + `<div class="list">${rooms.map(r => { const f = acc.find(x => x.who.id === r.host); return `<a class="pn row-p" href="#/room/${r.id}" data-join="${esc(r.code)}">${av(f?.who)}<div class="grow"><div class="nm">${esc(f?.who.pseudo || '?')}</div><div class="sb">attend en ${r.format === '2v2' ? '2 contre 2' : '1 contre 1'} · code ${esc(r.code)}</div></div><span class="pg sm">Rejoindre</span></a>`; }).join('')}</div>` : ''}
      ${inc.length ? sec('Demandes reçues', `<span class="lab" style="order:3">${inc.length}</span>`) + `<div class="list">${inc.map(f => `<div class="pn row-p">${av(f.who)}<div class="grow"><div class="nm ell">${esc(f.who.pseudo)}</div><div class="sb">veut t’ajouter</div></div><button class="pg sm" data-acc="${f.id}">Accepter</button><button class="ib2 sm" data-del="${f.id}" aria-label="Refuser">\ue006</button></div>`).join('')}</div>` : ''}`, `${sec('Amis', acc.length ? `<span class="lab" style="order:3">${acc.length}</span>` : '')}
      ${acc.length ? `<div class="list">${acc.map(f => `<div class="pn row-p">${av(f.who)}<a class="grow" href="#/ami/${f.who.id}" style="text-decoration:none;color:inherit;min-width:0"><div class="nm ell">${esc(f.who.pseudo)}${tl(f.who)}</div><div class="sb">voir ses decks · écrire ›</div></a><button class="ib2 sm" data-del="${f.id}" data-n="${esc(f.who.pseudo)}" aria-label="Retirer ${esc(f.who.pseudo)}">\ue006</button></div>`).join('')}</div>` : `<div class="pn hempty"><span class="medal" style="width:44px;height:44px;font-size:20px">\ue010</span><div><b class="cz">Pas encore d’amis</b><div class="sb">Cherche le pseudo de tes potes juste au-dessus.</div></div></div>`}
      ${out.length ? sec('Demandes envoyées') + `<div class="list">${out.map(f => `<div class="pn row-p">${av(f.who)}<div class="grow"><div class="nm ell">${esc(f.who.pseudo)}</div><div class="sb">en attente</div></div><button class="lnk" data-del="${f.id}">Annuler</button></div>`).join('')}</div>` : ''}`);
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
const MODE_FR = { lp: 'Points de vie', sim: 'Simulateur' };
const roomLabel = r => `${r.state?.tmatch ? '\ue008 Match de tournoi' + (r.state.tname ? ' « ' + esc(r.state.tname) + ' »' : '') + ' · ' : ''}${r.format === '2v2' ? '2 contre 2' : '1 contre 1'} · ${MODE_FR[r.state?.mode || 'lp']} · ${(r.state?.start || (r.format === '2v2' ? 16000 : 8000)).toLocaleString('fr-FR')} PV`;
R.salle = {
  nav: 'home',
  html: () => hdr('Salle de duel', 'EN DIRECT AVEC TES AMIS') + `<div id="onl">${loader}</div>`,
  mount: mountAsync(async () => {
    const me = await needMe(); if (!me) return; const el = box(); if (!el) return;
    const q = new URLSearchParams(location.hash.split('?')[1] || '');
    let mode = q.get('mode') === 'sim' ? 'sim' : 'lp', fmt = '1v1', lp = 8000;
    const fr = await api.friends(me.id).catch(() => []); const acc = fr.filter(f => f.status === 'accepted');
    const rooms = await api.friendRooms(acc.map(f => f.who.id)).catch(() => []);
    const draw = () => { repaint(el).innerHTML = cols('even', `<div class="pn salle-c enter"><div class="lab">CRÉER UNE SALLE</div>
      ${seg('sm', [['lp', '\ue021 Points de vie'], ['sim', '\ue01b Simulateur']], mode)}
      <p class="sb" style="margin:6px 0 10px">${mode === 'sim' ? 'Vous jouez sur le plateau de l’appli : effets automatiques, chacun sur son téléphone. \ue00c Le duel se joue en paysage.' : 'Vous jouez avec vos vraies cartes, l’appli tient les PV en direct.'}</p>
      ${seg('sf', [['1v1', '1 contre 1'], ['2v2', '2 contre 2']], fmt)}${mode === 'sim' && fmt === '2v2' ? '<p class="sb" style="margin:6px 0 0">2 contre 2 européen sur 4 téléphones. Les places vides peuvent être jouées par l’IA.</p>' : ''}
      <div class="lab" style="margin:12px 0 6px">POINTS DE VIE ${fmt === '2v2' && mode === 'lp' ? 'PAR ÉQUIPE' : 'PAR JOUEUR'}</div>${seg('slp', [['8000', '8 000'], ['16000', '16 000']], String(lp))}
      <button class="pg big" id="mk" style="margin-top:14px">\ue000 Créer la salle</button></div>`, `
      <div class="pn salle-c enter" style="margin-top:12px"><div class="lab">REJOINDRE AVEC UN CODE</div><div class="row" style="gap:8px;margin-top:8px"><input class="inp grow code-in" id="jc" maxlength="6" placeholder="CODE" autocapitalize="characters" autocomplete="off" spellcheck="false"><button class="pg md" id="jg">Rejoindre</button></div></div>
      ${rooms.length ? sec('Salles de tes amis') + `<div class="list">${rooms.map(r => { const f = acc.find(x => x.who.id === r.host); return `<button class="pn row-p" data-code="${esc(r.code)}" style="width:100%">${pav(f?.who, 44)}<div class="grow" style="text-align:left"><div class="nm">${esc(f?.who.pseudo || '?')}</div><div class="sb">${r.format === '2v2' ? '2 contre 2' : '1 contre 1'} · code ${esc(r.code)}</div></div><span class="pg sm">Rejoindre</span></button>`; }).join('')}</div>` : ''}`); };
    draw();
    const join = async code => { const r = await api.findRoom(code); if (!r || r.status !== 'waiting') return toast('Aucune salle ouverte avec ce code'); await api.joinRoom(r, me.id, myDeckName()); go('#/room/' + r.id); };
    el.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      const sg = b.closest('[data-seg]')?.dataset.seg; const v = b.dataset.v;
      if (sg === 'sm' && v) { mode = v; draw(); return; }
      if (sg === 'sf' && v) { fmt = v; lp = fmt === '2v2' ? 16000 : 8000; draw(); return; }
      if (sg === 'slp' && v) { lp = +v; draw(); return; }
      try {
        if (b.id === 'mk') { b.disabled = true; const r = await api.createRoom(me.id, fmt, myDeckName(), { mode, start: lp }); go('#/room/' + r.id); }
        if (b.id === 'jg') { const c = el.querySelector('#jc').value.trim(); if (c.length < 6) return toast('Le code fait 6 caractères'); b.disabled = true; await join(c); b.disabled = false; }
        if (b.dataset.code) await join(b.dataset.code);
      } catch (er) { toast(er.message); b.disabled = false; }
    });
  })
};

// ——— Animation d'avant-match : « pseudo VS pseudo » ———
// petit chargement avec le logo (~1 s) avant l'animation VS
function preLoad() {
  return new Promise(ok => {
    const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ov = document.createElement('div'); ov.className = 'pre-ov'; ov.setAttribute('role', 'progressbar'); ov.setAttribute('aria-label', 'Préparation du duel');
    ov.innerHTML = '<div class="pre-lg"><span class="pre-halo"></span><img src="img/logo-v2.webp" alt="Versus"></div><div class="pre-bar"><i></i></div><div class="pre-lb">PRÉPARATION DU DUEL</div>';
    document.body.appendChild(ov);
    setTimeout(() => { ov.classList.add('out'); ok(); setTimeout(() => ov.remove(), 400); }, rm ? 500 : 1050);
  });
}
let PD0 = null; import('./predual.js').then(m => { PD0 = m; }).catch(() => {});
export async function showVS(top, bottom, label) {
  const PD = await import('./predual.js'), meId = ON.me?.id, inf = s => p => p.id && p.id === meId ? PD.meP(p.deck, titleOf(p)) : p.id ? PD.himP(p, s, { av: pav(p, 120), title: titleOf(p) }) : PD.aiP(p.pseudo, '', s);
  const v3 = PD.vs([...[...bottom].sort((a, b) => (b.id === meId) - (a.id === meId)).map(inf(-1)), ...top.map(inf(1))], label); if (v3) { await v3; return; }
  await preLoad();
  return new Promise(ok => {
    document.getElementById('vsov')?.remove();
    const side = (ps, cls) => `<div class="vs-side ${cls}">${ps.map(p => `<div class="vs-p"><span class="vs-av">${pav(p, ps.length > 1 ? 76 : 104)}</span><b class="vs-n">${esc(p.pseudo)}${badgeImg(badgeOf(p))}</b>${titleOf(p) ? `<span class="ftitle">${esc(titleOf(p))}</span>` : ''}${p.deck ? `<small class="vs-d ell">${esc(p.deck)}</small>` : ''}</div>`).join('')}</div>`;
    const sparks = Array.from({ length: 22 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i % 7) * .35}s;--s:${2 + (i % 3)}px;--t:${3.2 + (i % 5) * .5}s"></i>`).join('');
    const ov = document.createElement('div'); ov.className = 'vs-ov'; ov.id = 'vsov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Début du duel');
    ov.innerHTML = `<div class="vs-bg"></div><div class="vs-smoke"></div><div class="vs-sparks" aria-hidden="true">${sparks}</div><div class="vs-frame" aria-hidden="true"></div>
      ${side(top, 'top')}
      <div class="vs-mid"><span class="vs-blade" aria-hidden="true"></span><span class="vs-ring" aria-hidden="true"></span><span class="vs-gem"><b>VS</b></span><small class="vs-lab">${esc(label || '')}</small></div>
      ${side(bottom, 'bot')}<div class="vs-flash"></div>`;
    document.body.appendChild(ov); import('./audio.js').then(a => a.play('duel_start')); setTimeout(() => buzz(30), 700);
    const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => ov.classList.add('out'), rm ? 1200 : 2500);
    setTimeout(() => { ov.remove(); ok(); }, rm ? 1450 : 3000);
  });
}

// ——— Inviter dans une salle / une équipe ———
async function friendsOf(me) { const fr = await api.friends(me.id).catch(() => []); return fr.filter(f => f.status === 'accepted').map(f => f.who); }
async function inviteSheet(me, rm, freeSeats) {
  const friends = await friendsOf(me); const inRoom = id => rm.players.some(p => p.id === id);
  const two = rm.format === '2v2';
  const [mine, others] = two ? await Promise.all([api.myTeams(me.id).catch(() => []), api.friendTeams(friends.map(f => f.id)).catch(() => [])]) : [[], []];
  const myT = mine.filter(t => t.members.filter(m => m.status === 'accepted').length === 2);
  const oppT = others.filter(t => !t.members.some(m => m.id === me.id) && t.members.filter(m => m.status === 'accepted').length === 2);
  const el = sheet(`<div class="gt h2 center" style="margin-bottom:12px">Inviter</div>
    ${two ? `${myT.length ? `<div class="lab" style="margin-bottom:6px">PLACER MON ÉQUIPE</div><div class="list">${myT.map(t => `<button class="pn row-p inv-t" data-myteam="${t.id}"><span class="duo">${t.members.map(m => pav(m, 34)).join('')}</span><div class="grow" style="text-align:left"><div class="nm ell">${esc(t.name)}</div><div class="sb ell">${esc(t.members.map(m => m.pseudo).join(' & '))} · équipe 1</div></div></button>`).join('')}</div>` : '<p class="sb" style="margin:0 0 8px">Crée une équipe dans Social pour placer ton duo d’un coup.</p>'}
    ${oppT.length ? `<div class="lab" style="margin:12px 0 6px">INVITER UNE ÉQUIPE ADVERSE</div><div class="list">${oppT.map(t => `<button class="pn row-p inv-t" data-oppteam="${t.id}"><span class="duo">${t.members.map(m => pav(m, 34)).join('')}</span><div class="grow" style="text-align:left"><div class="nm ell">${esc(t.name)}</div><div class="sb ell">${esc(t.members.map(m => m.pseudo).join(' & '))} · équipe 2</div></div></button>`).join('')}</div>` : ''}` : ''}
    <div class="lab" style="margin:12px 0 6px">INVITER UN AMI</div>
    ${friends.length ? `<div class="list">${friends.map(f => `<div class="pn row-p">${pav(f, 40)}<div class="grow"><div class="nm ell">${esc(f.pseudo)}</div></div>${inRoom(f.id) ? '<span class="sb">dans la salle</span>' : `<button class="pg sm" data-friend="${f.id}">Inviter</button>`}</div>`).join('')}</div>` : '<div class="pn empty">Ajoute des amis dans Social pour les inviter.</div>'}`);
  const reserve = async list => { // list = [[user, seat]]
    const r2 = await api.room(rm.id); const res = { ...(r2?.state?.res || {}) };
    for (const [u, seat] of list) res[u.id] = { seat, pseudo: u.pseudo };
    await api.updateRoom(rm.id, { state: { ...(r2?.state || {}), res } });
    for (const [u, seat] of list) if (u.id !== me.id && !inRoom(u.id)) await api.invite(u.id, 'room', rm.id, seat);
    roomCh?.send('ping', {});
  };
  el.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; b.disabled = true;
    try {
      if (b.dataset.friend) { const f = friends.find(x => x.id === b.dataset.friend); if (!freeSeats().length) return toast('La salle est pleine : plus de place pour un joueur'); await reserve([[f, freeSeats()[0]]]); toast('Invitation envoyée à ' + f.pseudo); b.outerHTML = '<span class="sb">invité \ue007</span>'; }
      if (b.dataset.myteam) { const t = myT.find(x => x.id === b.dataset.myteam); const mate = t.members.find(m => m.id !== me.id);
        const mineSeat = rm.players.find(p => p.id === me.id); if (!(mineSeat.team === 1 && mineSeat.slot === 'A')) { if (rm.players.some(p => p.team === 1 && p.slot === 'A' && p.id !== me.id)) throw new Error('La place 1A est prise'); await api.setSeat(rm.id, me.id, { team: 1, slot: 'A' }); }
        await reserve([[mate, '1B']]); closeSheet(); toast(`Équipe ${t.name} placée · invitation envoyée à ${mate.pseudo}`); }
      if (b.dataset.oppteam) { const t = oppT.find(x => x.id === b.dataset.oppteam); const ms = t.members.filter(m => m.status === 'accepted'); await reserve([[ms[0], '2A'], [ms[1], '2B']]); closeSheet(); toast(`Équipe ${t.name} invitée`); }
    } catch (er) { toast(er.message); b.disabled = false; }
  });
}
// fiche d'un joueur de la salle : ajout en ami
async function playerSheet(me, p) {
  const [fr] = await Promise.all([api.friends(me.id).catch(() => []), refreshBal()]); const f = fr.find(x => x.who.id === p.id);
  const el = sheet(`<div class="center">${pav(p, 84)}</div><div class="gt h2 center" style="margin:10px 0 2px">${esc(p.pseudo)}${badgeImg(badgeOf(p))}</div>${titleOf(p) ? `<div class="center" style="margin-bottom:6px"><span class="ftitle">${esc(titleOf(p))}</span></div>` : ''}<div class="sb center" style="margin-bottom:14px">${p.deck ? 'Deck : ' + esc(p.deck) : 'Pas encore de deck choisi'}</div>
    ${f ? `<div class="pn center sb">${f.status === 'accepted' ? '\ue007 Vous êtes amis' : f.mine ? 'Demande d’ami envoyée' : esc(p.pseudo) + ' t’a demandé en ami'}</div>${f.status === 'pending' && !f.mine ? `<button class="pg" data-acc="${f.id}" style="margin-top:10px">Accepter</button>` : ''}` : `<button class="pg" data-ask>+ Ajouter en ami</button>`}${giveBtn() ? `<div style="margin-top:10px">${giveBtn()}</div>` : ''}`);
  el.addEventListener('click', async e => {
    if (e.target.closest('[data-ogive]')) return giveSheet(p);
    try {
      if (e.target.closest('[data-ask]')) { await api.ask(me.id, p.id); sound('badge'); toast('Demande d’ami envoyée à ' + p.pseudo); closeSheet(); }
      const a = e.target.closest('[data-acc]'); if (a) { await api.accept(+a.dataset.acc); sound('badge'); toast('Vous êtes amis'); closeSheet(); }
    } catch (er) { toast(er.message); }
  });
}

// ——— Salle d'attente ———
let roomCh = null;
const closeCh = () => { if (roomCh) { roomCh.close(); roomCh = null; } };
const seats = f => f === '2v2' ? [[1, 'A'], [1, 'B'], [2, 'A'], [2, 'B']] : [[1, 'A'], [2, 'A']];
const CNT = { on: false, t: null, launched: false };
function countOverlay(show, n) {
  let ov = document.getElementById('cntov');
  if (!show) { ov?.remove(); return; }
  if (!ov) { ov = document.createElement('div'); ov.id = 'cntov'; ov.className = 'cnt-ov'; ov.setAttribute('aria-live', 'assertive'); document.body.appendChild(ov); }
  ov.innerHTML = `<div class="lab">TOUT LE MONDE EST PRÊT</div><div class="cnt-n" key="${n}">${n}</div><div class="sb">Le duel commence…</div>`; sound('tap'); buzz(12);
}
R.room = {
  nav: 'home',
  html: () => hdr('Salle d’attente', 'DUEL EN DIRECT') + `<div id="onl">${loader}</div>`,
  leave: () => { if (!/^#\/(live|simon)\//.test(location.hash)) closeCh(); clearInterval(CNT.t); CNT.on = false; countOverlay(false); },
  mount: mountAsync(async () => {
    const me = await needMe(); if (!me) return; const id = location.hash.split('/')[2];
    let rm = await api.room(id); const el = box(); if (!el) return; CNT.launched = false;
    if (!rm) { el.innerHTML = '<div class="pn empty">Cette salle n’existe plus.</div><a class="pg md" href="#/salle" style="margin-top:12px">Retour</a>'; return; }
    if (!rm.players.some(p => p.id === me.id)) { try { await api.joinRoom(rm, me.id, myDeckName()); rm = await api.room(id); } catch (er) { el.innerHTML = `<div class="pn empty">${esc(er.message)}</div>`; return; } }
    const dest = () => (rm.state?.mode === 'sim' ? '#/simon/' : '#/live/') + id;
    if (rm.status === 'playing') { go(dest()); return; }
    api.invites(me.id).then(l => l.filter(i => i.room_id === id).forEach(i => api.delInvite(i.id))).catch(() => {});
    const host = rm.host === me.id;
    const S2 = () => seats(rm.format);
    const aiOK = () => rm.state?.mode === 'sim' && rm.format === '2v2' && !!rm.state?.ai;
    const full = () => S2().every(([t, s]) => rm.players.some(p => p.team === t && p.slot === s)) || (aiOK() && rm.players.length >= 1);
    const allReady = () => full() && rm.players.every(p => p.ready);
    const freeSeats = () => S2().map(([t, s]) => t + s).filter(k => !rm.players.some(p => p.team + p.slot === k) && !Object.values(rm.state?.res || {}).some(r => r.seat === k && !rm.players.some(p => p.pseudo === r.pseudo)));
    const launch = async () => { // tout le monde voit le VS puis part au duel
      if (CNT.launched) return; CNT.launched = true; clearInterval(CNT.t); CNT.on = false; countOverlay(false);
      const withAi = t => S2().filter(x => x[0] === t).map(([tt, sl]) => rm.players.find(p => p.team === tt && p.slot === sl) || (aiOK() ? { pseudo: 'IA ' + tt + sl, avatar: {} } : null)).filter(Boolean);
      const t1 = withAi(1), t2 = withAi(2);
      const mineT = rm.players.find(p => p.id === me.id)?.team || 1;
      await showVS(mineT === 1 ? t2 : t1, mineT === 1 ? t1 : t2, roomLabel(rm)); go(dest());
    };
    const startCount = () => {
      if (CNT.on || CNT.launched) return; CNT.on = true; let n = 3; countOverlay(true, n);
      if (host) roomCh?.send('count', {});
      CNT.t = setInterval(async () => {
        n--; if (n > 0) return countOverlay(true, n);
        clearInterval(CNT.t);
        if (host) {
          const r2 = await api.room(id).catch(() => null); if (r2) rm = r2;
          if (!allReady()) { CNT.on = false; countOverlay(false); roomCh?.send('cancel', {}); return draw(); }
          const lp = rm.state?.start || (rm.format === '2v2' ? 16000 : 8000);
          await api.updateRoom(id, { status: 'playing', state: { ...(rm.state || {}), lp: [lp, lp], start: lp, t: Date.now(), log: [] } }).catch(er => toast(er.message));
          roomCh?.send('start', {}); launch();
        }
      }, 1000);
    };
    const cancelCount = () => { if (!CNT.on) return; clearInterval(CNT.t); CNT.on = false; countOverlay(false); };
    const draw = () => {
      if (!document.getElementById('onl')) return;
      const mine = rm.players.find(p => p.id === me.id); const res = rm.state?.res || {};
      const resAt = k => Object.values(res).find(r => r.seat === k && !rm.players.some(p => p.pseudo === r.pseudo));
      const nReady = rm.players.filter(p => p.ready).length, nSeats = aiOK() ? rm.players.length : S2().length;
      const seat = (t, s) => { const p = rm.players.find(x => x.team === t && x.slot === s); const rz = !p && resAt(t + s);
        return `<button class="seat ${p ? 'on' : ''} ${rz ? 'rz' : ''} ${p && p.id === me.id ? 'me' : ''} ${p?.ready ? 'rd' : ''}" data-seat="${t}${s}" ${p && p.id !== me.id ? `data-who="${p.id}"` : ''}>
        ${p ? pav(p, 52) : `<span class="seat-e">${rz ? '\ue028' : aiOK() ? '\ue015' : '+'}</span>`}<b class="ell">${p ? esc(p.pseudo) : rz ? esc(rz.pseudo) : aiOK() ? 'IA ' + t + s : 'Place libre'}</b><span class="sb ell">${p ? (p.deck ? esc(p.deck) : 'deck non choisi') : rz ? 'invité · en route' : rm.format === '2v2' ? 'Joueur ' + s : 'en attente'}</span>${p ? `<i class="seat-st">${p.ready ? '\ue007 PRÊT' : p.id === rm.host ? 'HÔTE' : 'PAS PRÊT'}</i>` : ''}${host && p && p.id !== me.id ? `<span class="seat-x" data-kick="${p.id}" role="button" aria-label="Retirer ${esc(p.pseudo)}">\ue006</span>` : ''}</button>`; };
      repaint(el).innerHTML = cols('room', `<div class="pn code-c enter"><div class="lab">CODE DE LA SALLE</div><div class="code-big num">${esc(rm.code)}</div><div class="row" style="gap:8px;justify-content:center"><button class="pg sm" id="inv">＋ Inviter</button><button class="pg sm dark" id="share">Partager</button></div><div class="sb" style="margin-top:6px">${esc(roomLabel(rm))}</div></div>`, `<div class="teams ${rm.format}"><div class="tm"><div class="lab">ÉQUIPE 1</div>${S2().filter(x => x[0] === 1).map(x => seat(...x)).join('')}</div><div class="vs gt">VS</div><div class="tm"><div class="lab">ÉQUIPE 2</div>${S2().filter(x => x[0] === 2).map(x => seat(...x)).join('')}</div></div>
        <p class="sb center" style="margin:6px 0 10px">Touche une place libre pour t’y mettre, ou un joueur pour l’ajouter en ami.</p>${rm.format === '2v2' && full() ? `<div class="order"><span class="lab">ORDRE DES TOURS</span><span>${[[1, 'A'], [2, 'A'], [1, 'B'], [2, 'B']].map(([t, s]) => esc((rm.players.find(p => p.team === t && p.slot === s)?.pseudo || (aiOK() ? 'IA ' + t + s : '')) || '?')).join(' <i>›</i> ')}</span><span class="sb">L’équipe qui commence se décide à pile ou face.</span></div>` : ''}`, `
        ${rm.state?.mode === 'sim' && rm.format === '1v1' ? '<p class="sb center" style="margin:0 0 10px">\ue00c Le duel se joue en paysage : il démarre quand vous avez tous les deux tourné votre téléphone.</p>' : ''}
        ${host && rm.state?.mode === 'sim' && rm.format === '2v2' ? `<div class="lab" style="margin:4px 0 6px">PLACES VIDES</div>${seg('rai', [['0', 'Attendre des joueurs'], ['1', '\ue015 Jouées par l’IA']], aiOK() ? '1' : '0')}<div style="height:10px"></div>` : ''}
        ${host ? `<div class="lab" style="margin:4px 0 6px">POINTS DE VIE ${rm.format === '2v2' ? 'PAR ÉQUIPE' : 'PAR JOUEUR'}</div>${seg('rlp', [['8000', '8 000'], ['16000', '16 000']], String(rm.state?.start || (rm.format === '2v2' ? 16000 : 8000)))}` : ''}
        <label class="fld" style="margin-top:10px"><span>Ton deck pour ce duel</span><select class="inp" id="dk"><option value="">— Aucun —</option>${decks().map(d => `<option ${mine?.deck === d.name ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select></label>`, `<button class="pg big ${mine?.ready ? 'dark' : ''}" id="rdy">${mine?.ready ? 'Je ne suis plus prêt' : '\ue007 Je suis prêt'}</button>
        <div class="rdy-st sb center"><b class="num">${nReady}/${nSeats}</b> prêts${full() ? (allReady() ? ' · lancement…' : ' · le duel démarre quand tout le monde est prêt') : ' · en attente de joueurs'}</div>
        <button class="lnk" style="display:block;margin:14px auto 0" id="quit">${host ? 'Fermer la salle' : 'Quitter la salle'}</button>`);
      if (allReady()) { if (host) startCount(); } else cancelCount();
    };
    const refresh = async () => { const r2 = await api.room(id).catch(() => null); if (!r2) { if (location.hash.endsWith(id)) { toast('La salle a été fermée'); go('#/salle'); } return; } if (!r2.players.some(p => p.id === me.id)) { toast('Tu as été retiré de la salle'); go('#/salle'); return; } rm = r2; if (rm.status === 'playing') { launch(); return; } draw(); };
    closeCh(); roomCh = await api.channel('room:' + id, { db: [['room_players', 'room_id=eq.' + id, refresh], ['rooms', 'id=eq.' + id, refresh]], broadcast: { ping: refresh, lp: () => {}, count: () => startCount(), cancel: cancelCount, start: async () => { const r2 = await api.room(id).catch(() => null); if (r2) rm = r2; launch(); } } });
    draw();
    el.addEventListener('change', async e => { if (e.target.id === 'dk') { await api.setSeat(id, me.id, { deck_name: e.target.value, ready: false }).catch(er => toast(er.message)); roomCh?.send('ping', {}); refresh(); } });
    el.addEventListener('click', async e => {
      const k = e.target.closest('[data-kick]'); if (k) { e.stopPropagation(); await api.kick(id, k.dataset.kick); roomCh?.send('ping', {}); refresh(); return; }
      const b = e.target.closest('button'); if (!b) return;
      try {
        const sg = b.closest('[data-seg=rlp]'); if (sg && b.dataset.v) { await api.updateRoom(id, { state: { ...(rm.state || {}), start: +b.dataset.v } }); roomCh?.send('ping', {}); refresh(); return; }
        const sa = b.closest('[data-seg=rai]'); if (sa && b.dataset.v) { await api.updateRoom(id, { state: { ...(rm.state || {}), ai: b.dataset.v === '1' } }); roomCh?.send('ping', {}); refresh(); return; }
        if (b.dataset.who) { const p = rm.players.find(x => x.id === b.dataset.who); if (p) playerSheet(me, p); return; }
        if (b.dataset.seat) { const t = +b.dataset.seat[0], s = b.dataset.seat[1]; if (rm.players.some(p => p.team === t && p.slot === s)) return; await api.setSeat(id, me.id, { team: t, slot: s, ready: false }); buzz(8); roomCh?.send('ping', {}); refresh(); }
        if (b.id === 'rdy') { const mine = rm.players.find(p => p.id === me.id); if (!mine.ready && !mine.deck) return toast('Choisis d’abord ton deck'); await api.setSeat(id, me.id, { ready: !mine.ready }); roomCh?.send('ping', {}); refresh(); }
        if (b.id === 'inv') inviteSheet(me, rm, freeSeats);
        if (b.id === 'share') { const t = `Rejoins mon duel Versus ! Code : ${rm.code}`; if (navigator.share) navigator.share({ text: t, url: location.origin + '/#/room/' + id }).catch(() => {}); else { await navigator.clipboard?.writeText(t); toast('Invitation copiée'); } }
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
    <div class="dtop"><button data-x="undo">\ue02b Annuler</button><button data-x="log">Historique</button><button data-x="end">Fin du duel</button></div>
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
    <button class="lnk danger" data-w="0" style="display:block;margin:14px auto 0">\ue006 Annuler le duel (ni victoire ni défaite)</button>`);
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
  if (x === 'coin') { if (PD0?.toss()) return; const r = Math.random() < .5 ? 'PILE' : 'FACE'; sound('coin'); toast('\ue02a ' + r); }
  if (x === 'dice') { if (PD0?.die()) return; sound('card'); toast('\ue019 ' + (1 + Math.floor(Math.random() * 6))); }
});

// garder l'avatar en ligne à jour
export async function syncAvatar() { try { const me = await whoami(); if (me) await api.saveAvatar(me.id, pubAv()); } catch (e) {} }
