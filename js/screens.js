// Écrans Versus
import { S, esc, save, toast, sheet, closeSheet, confirmBox, uid, pct, fmtDate, resetAll, buzz } from './core.js';
import { sound } from './fx.js';
import { prefs, setPref, resetPrefs, play, playMusic } from './audio.js';
import { CATS } from './audio-map.js';
import { search, ensure, img, cname, typeLine, attrFr, isExtra, kind, KIND_FR, BAN_FR, maxCopies } from './cards.js';
import { avatar0 } from './ui.js';
import * as COS from './cosmetics.js';
import * as BOO from './booster.js';
import * as OGR from './ogors.js';
import * as VIT from './vitrine.js';
import { tips, MIN as TIP_MIN } from './conseils.js';
import { open as scene, can3d, retry3d } from './scene.js';
import { ICON, cols, hdr, sec, nav, seg, avatar, medal, toneOf, PORTRAITS, EMBLEMS, emblemSvg, RINGS, curVer, deckCounts, allIds, needs, missing, deckIssues, diff, changesTxt, coverOf, vcard, mcard, deckCardHtml, mstats, streak, bestStreak, deckById, heat, zoneCount, banIssues, repaint } from './ui.js';

export const R = {}; // route -> {html, mount}
const go = h => { location.hash = h; };
const pseudo = () => S.data.profile.pseudo || 'Duelliste';
const cardImg = (id, big) => id ? img(id, big) : 'img/hero.webp';
// Monstres d'exemple quand un deck ou la collection est vide
const SAMPLE = [46986414, 89631139, 74677422, 38033121, 70781052, 68468459];
const ARCH = [[/brand|albaz|déchu|dechu/i, 68468459], [/magicien|magician/i, 46986414], [/blue|bleu/i, 89631139], [/red.?eyes|rouges/i, 74677422]];
const sampleOf = d => { const a = ARCH.find(([r]) => r.test(d.name || '')); if (a) return a[1]; let h = 0; for (const ch of String(d.id || d.name || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return SAMPLE[h % SAMPLE.length]; };
const deckArt = d => img(coverOf(d) || sampleOf(d));

/* ---------- 1. Ouverture ---------- */
R.splash = {
  full: true,
  html: () => `<div class="splash" data-act="enter">
    <div class="art" aria-hidden="true"></div><div class="bolt" aria-hidden="true"></div>
    <svg class="sky" viewBox="0 0 390 320" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path class="b b0" d="M60 -5 L65.7 9.0 L65.6 23.2 L67.9 40.6 L80.4 55.0 L80.7 75.1 L93.8 90.3 L104.4 102.2 L105.7 117.7 L119.0 134.6 L121.0 154.9 L124.4 174.1 M80.4472285777612 55.0406080961903 L72.2 67.9 L82.6 79.1 L76.9 93.3 L91.1 98.9 M104.36574542790588 102.20335801682387 L115.8 112.3 L128.5 120.8 L119.4 133.0 L129.8 144.2"/><path class="b b1" d="M320 -5 L311.7 9.7 L301.6 21.9 L303.4 35.8 L297.0 47.0 L297.5 68.8 L295.7 90.8 L301.7 107.6 L299.0 126.4 L305.9 144.5 L298.1 165.5 L290.0 178.2 M297.04890411758424 47.01609673893249 L284.4 52.6 L274.0 61.7 L279.5 74.4 L269.8 84.2 M301.6981310984913 107.61012815787524 L291.1 116.5 L279.4 123.8 L270.1 134.1 L280.5 143.3"/><path class="b b2" d="M200 -5 L200.8 10.0 L207.1 21.7 L210.4 31.7 L217.3 45.9 L209.7 60.7 L212.0 73.4 L213.5 90.1 L217.1 100.5 L219.9 111.6 L218.9 126.0 L220.8 135.3 M217.32074385676665 45.93306398808883 L223.9 54.7 L217.2 63.3 L209.3 70.8 L199.7 76.0"/><path class="b b3" d="M30 40 L37.8 50.9 L45.7 67.6 L49.9 81.7 L55.9 96.6 L62.2 105.8 L66.5 116.0 L72.8 129.5 L76.9 139.5 L87.3 148.0 L93.8 165.4 L99.4 178.6 M55.91415708969651 96.60693951522786 L53.5 108.0 L52.9 119.6 L52.5 131.2 L64.1 131.3"/><path class="b b4" d="M360 30 L359.3 43.5 L347.2 49.5 L344.1 59.8 L332.6 70.4 L328.6 84.6 L328.2 101.1 L319.4 115.6 L316.8 129.1 L313.4 138.3 L314.1 150.1 L310.6 164.9 M332.6146940415962 70.35420822128063 L335.5 80.9 L340.7 90.5 L330.9 95.2 L335.1 105.2 M319.3564998529519 115.56161258100559 L322.4 126.0 L311.6 128.1 L316.1 138.1 L305.3 139.5"/></svg>
    <img class="logo" src="img/logo-v2.webp" alt="">
    <h1 class="gt tt">VERSUS</h1><div class="tag">LE DUEL DES DESTINS</div>
    <button class="pg go" data-act="enter">Touche pour entrer</button>
    <div class="ver">VERSION 1.0 · PRÊT HORS LIGNE</div></div>`,
  act: { enter: () => go(!S.data.onboarded ? '#/welcome' : '#/hub') },
  // ouverture en 3D : longue la première fois (éclair, le V se forge), courte ensuite ; « Touche pour entrer » plonge vers l'accueil
  mount: () => { if (open3 || !can3d('ouverture')) return; let first = false; try { first = !localStorage.getItem('vxOuv'); localStorage.setItem('vxOuv', '1'); } catch (e) {}
    openUp = new Promise(ok => { open3 = scene('ouverture', { long: first }, { ready: () => ok(true), fail: () => { open3 = null; ok(false); }, enter: () => S.data.onboarded ? R.hub.act.ygo() : go('#/welcome'), fini: () => { open3?.close(true); open3 = null; } }, { cls: 'top ouv' }); }); },
  leave: () => { const x = open3; setTimeout(() => { x?.close(true); if (open3 === x) open3 = null; }, 900); }
};
let open3 = null; export let openUp = null; // promesse : l'ouverture 3D est affichée (ou non)

/* ---------- 2. Bienvenue ---------- */
const ONB = [
  ['Note chaque duel', 'Victoire ou défaite, avec qui, contre quel deck : trois touches et c’est enregistré. Tes stats se construisent toutes seules.', 'img/onb.webp'],
  ['Construis tes decks', 'Cherche n’importe quelle carte en français ou en anglais. Versus vérifie la banlist et garde chaque version.', 'img/fan.webp'],
  ['Gère tes points de vie', 'Un pavé pour taper le montant exact, pile ou face, dé, historique : tout le duel au même endroit.', 'img/arena_card.webp']
];
let onbI = 0;
R.welcome = {
  html: () => { const s = ONB[onbI]; return `<div class="row" style="justify-content:space-between;padding:6px 8px"><span class="lab">◆ ÉTAPE ${onbI + 1} SUR 3</span><button class="lnk" style="text-decoration:none;font:700 11px Cinzel,serif;letter-spacing:2px" data-act="skip">PASSER</button></div>
    <div class="onbw enter"><img class="onb-art" src="${s[2]}" alt="" style="max-height:38dvh;object-fit:contain">${onbI === 0 ? '<span class="pill">\ue008 Victoire 2–1</span>' : ''}</div>
    <div class="pn text enter" style="margin-top:18px;text-align:center;padding:26px 22px">
      <h2 class="gt h1" style="font-size:28px;margin:0 0 12px">${s[0]}</h2><p style="margin:0;color:#e6dcc6">${s[1]}</p>
      <div class="dots">${ONB.map((_, i) => `<i class="${i === onbI ? 'on' : ''}"></i>`).join('')}</div>
      <button class="pg" style="max-width:240px;margin:0 auto;height:48px" data-act="next">${onbI < 2 ? 'Suivant ›' : 'Commencer'}</button></div>`; },
  act: { next: () => { if (onbI < 2) { onbI++; render(); } else firstAccount(); }, skip: () => firstAccount() }
};
// fin de la présentation : on propose tout de suite le compte en ligne (« Plus tard » reste possible)
function firstAccount() { S.data.onboarded = true; save(); go('#/compte?first=1&next=hub'); 
};

/* ---------- 3. Compte ---------- */
R.account = {
  html: () => cols('mid', `<div class="center" style="padding-top:14px"><img src="img/logo-v2.webp" alt="" style="width:92px;animation:glow 3s infinite"><h1 class="gt h1" style="margin:8px 0 6px">Rejoins l’arène</h1>
    <p class="mut" style="margin:0 0 18px">Crée ton profil de duelliste</p></div>`, `<div class="pn form" style="padding:20px">
      <label class="fld"><span>Ton pseudo</span><input class="inp" id="ps" maxlength="20" placeholder="Ton nom de duelliste" value="${esc(S.data.profile.pseudo)}" autocomplete="nickname"></label>
      <p class="sb" style="margin:0">Les comptes en ligne (amis, équipes, salles de duel) arrivent très bientôt. En attendant, tout est enregistré sur ce téléphone.</p>
    </div>
    <div class="sp"></div>
    <button class="pg" data-act="ok">Continuer sans compte</button>
    <p class="center sb" style="margin-top:14px">Accès complet · tes données restent sur ce téléphone</p>`),
  act: {
    ok: () => {
      const p = document.getElementById('ps').value.trim();
      if (p.length && (p.length < 3)) return toast('3 caractères minimum');
      S.data.profile.pseudo = p; S.data.onboarded = true; save(); go('#/hub');
    }
  }
};

/* ---------- décor des accueils : sanctuaire gravé ---------- */
// signes inventés pour Versus, tracés dans une case de 20 × 20
const GLYPH = ['M10 2v16M4 8h12M10 2a3 3 0 1 0 .1 0', 'M2 10q8-8 16 0q-8 8-16 0M10 7.5a2.5 2.5 0 1 0 .1 0M10 15v4', 'M10 2l8 15H2zM10 8v5', 'M2 6q4-4 8 0t8 0M2 12q4-4 8 0t8 0M2 18q4-4 8 0t8 0', 'M10 6a4 4 0 1 0 .1 0M10 0v3M10 17v3M0 10h3M17 10h3', 'M4 18V6l6-4l6 4v12M10 8v10', 'M3 4h14M5 4v14M15 4v14M5 11h10', 'M10 2q8 5 0 9q-8 4 0 8M3 11h14'];
const around = (n, f) => Array.from({ length: n }, (_, i) => f(i, i * 360 / n)).join('');
const sanctum = () => `<div class="sanct" aria-hidden="true"><i class="s-room"></i><i class="s-rays"></i><div class="s-seal"><i class="s-disc o"></i><i class="s-disc i"></i><i class="s-lit"></i></div>${[1, 2, 3, 4, 5, 6].map(i => `<i class="s-card c${i}"></i>`).join('')}<i class="s-vig"></i><i class="s-mist"></i></div>`;
const orn = '<i class="orn" aria-hidden="true"></i>';

/* ---------- 4. Hub ---------- */
R.hub = {
  html: () => { const st = mstats(S.data.matches); return `${sanctum()}<div class="hubpage"><div class="row hub-top"><a href="#/profile">${avatar(null, 46)}</a><div class="grow"><div class="lab" style="color:var(--gold2)">BON RETOUR, DUELLISTE</div><div class="nm ell" style="font-size:17px">${esc(pseudo())}</div><div class="sb">${st.n} duel${st.n > 1 ? 's' : ''} · ${st.rate} % de victoires</div></div><a href="#/settings" class="ib gear" aria-label="Réglages">${ICON.gear}</a></div>
    <div class="hubmid hub1"><div class="hub-t"><div class="lab">TON ARÈNE T’ATTEND</div><h1 class="gt">Prêt pour le duel ?</h1>${orn}<span class="cta"><button class="pg big" data-act="ygo">Entrer</button></span></div></div></div>`; },
  act: { ygo: async () => { const nx = introOn() ? 'enter' : 'ygo'; if (!S.data.accSkip) { const { whoami } = await import('./online.js'); const me = await whoami().catch(() => null); if (!me) return go('#/compte?first=1&next=' + nx); } go('#/' + nx); } }
};

/* ---------- 5. Entrée ---------- */
R.enter = {
  mount: () => { const id = Number(favCardId(favDeck())); if (id && !S.cards.has(id)) ensure([id]).then(() => S.cards.has(id) && location.hash === '#/enter' && render()); },
  html: () => { const fav = favDeck(); const D = S.data.decks.filter(d => !d.archived); const cid = favCardId(fav);
    return `<div class="tr-scr"><div class="cz" style="font-size:16px;letter-spacing:4px;color:var(--cream)">C’EST L’HEURE DU</div><div class="gt" style="font-size:72px;letter-spacing:4px">DUEL</div>
    <button class="tr-pick" data-act="card" aria-label="Choisir ma carte fétiche">${cid ? vcard(cid, 'tr-vc') : '<img class="tr-card" src="img/fire.webp" alt="">'}<span class="chip on tr-edit">Changer la carte</span></button>
    ${D.length ? `<div class="lab" style="margin-top:26px">TON DECK FÉTICHE</div><div style="margin-top:8px">${D.map(d => `<button class="chip ${fav && fav.id === d.id ? 'on' : ''}" data-act="deck" data-v="${d.id}">${esc(d.name)}</button>`).join('')}</div>`
      : '<p class="mut" style="margin-top:26px;font-size:13px">Crée un deck pour choisir ton deck fétiche.</p>'}
    <button class="pg enter-b" style="max-width:240px;margin:22px auto 0" data-act="go">Entrer</button>
    <p class="sb" style="margin-top:14px">${P().introDone ? 'Tu peux masquer cet écran dans les réglages.' : 'Cet écran ne s’affichera plus ensuite. Tu pourras le changer dans les réglages.'}</p></div>`; },
  act: {
    deck: (e, b) => { P().favDeck = b.dataset.v; save(); render(); },
    card: () => pickFavCard(),
    go: () => { P().introDone = true; save(); go('#/ygo'); }
  }
};

// Choix de la carte fétiche : cartes du deck fétiche + recherche
function pickFavCard() {
  const fav = favDeck(); const own = fav ? allIds(curVer(fav)) : [];
  const row = c => `<div class="res" data-act="card" data-v="${c.id}">${vcard(c.id, 'res-vc')}<div class="grow"><div class="n ell">${esc(c.name)}</div><div class="s ell">${esc(typeLine(c))}</div></div><button class="pg sm" data-fc="${c.id}">Choisir</button></div>`;
  const el = sheet(`<div class="gt h2 center" style="margin-bottom:12px">Ta carte fétiche</div><input class="inp" id="fcq" placeholder="Chercher une carte (ex. Albaz)"><div id="fcr" style="max-height:52dvh;overflow:auto;margin-top:10px">${own.length ? `<div class="lab" style="margin:4px 0 6px">DANS ${esc(fav.name.toUpperCase())}</div>` + own.map(id => row(S.cards.get(Number(id)) || { id, name: cname(id) })).join('') : '<p class="sb center">Tape au moins 2 lettres.</p>'}</div>
    ${P().favCard ? '<button class="lnk" id="fcx" style="display:block;margin:12px auto 0">Revenir à la couverture du deck</button>' : ''}`);
  el.addEventListener('click', e => { const b = e.target.closest('[data-fc]'); if (b) { P().favCard = +b.dataset.fc; save(); closeSheet(); toast('Carte fétiche choisie'); render(); } if (e.target.id === 'fcx') { P().favCard = null; save(); closeSheet(); render(); } });
  const inp = el.querySelector('#fcq'); let t;
  inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(async () => { const q = inp.value.trim(); const box = el.querySelector('#fcr'); if (q.length < 2) return; box.innerHTML = '<p class="sb center">Recherche…</p>'; try { const res = await search(q); box.innerHTML = res.length ? res.slice(0, 30).map(row).join('') : '<p class="sb center">Aucune carte</p>'; } catch (err) { box.innerHTML = '<p class="sb center">Recherche impossible pour le moment</p>'; } }, 380); });
}
const P = () => S.data.profile;
const favCardId = d => P().favCard || (d ? coverOf(d) || sampleOf(d) : null);
const introOn = () => !P().introDone || P().showIntro;
function favDeck() {
  const chosen = P().favDeck && deckById(P().favDeck); if (chosen && !chosen.archived) return chosen;
  const cnt = {}; S.data.matches.forEach(m => { if (m.deckId) cnt[m.deckId] = (cnt[m.deckId] || 0) + 1; });
  const best = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
  return (best && deckById(best[0])) || S.data.decks.find(d => !d.archived) || null;
}

// Accueil « du jour » : défi du jour pas encore fait, Ogors, échanges reçus, garantie de booster la plus proche
const parisDay = () => new Date().toLocaleDateString('fr-CA', { timeZone: 'Europe/Paris' });
function dayPills(trades = 0, quests = 0) {
  const P = [], done = S.data.daily?.done?.[parisDay()];
  if (!done) P.push('<a class="hpill" href="#/defis">\ue00b Défi du jour</a>');
  if (OGR.OG.bal != null) P.push(`<a class="hpill" href="#/ogors">${OGR.ogi()}<b class="num" data-ogbal>${OGR.OG.bal < 0 ? '∞' : OGR.fmt(OGR.OG.bal)}</b></a>`);
  if (quests) P.push(`<a class="hpill" href="#/quetes">\ue00f ${quests} quête${quests > 1 ? 's' : ''} à récupérer</a>`);
  if (trades) P.push(`<a class="hpill red" href="#/echanges">\ue012 ${trades} échange${trades > 1 ? 's' : ''}</a>`);
  const pit = Object.entries(S.data.pity || {}).filter(([, n]) => n > 0).map(([set]) => [set, BOO.pityLeft(set)]).sort((a, b) => a[1] - b[1])[0];
  if (pit && pit[1] <= 5) P.push(`<a class="hpill" href="#/booster?set=${encodeURIComponent(pit[0])}">\ue01f Garantie dans ${pit[1]}</a>`);
  return P.join('');
}
/* ---------- 6. Accueil Yu-Gi-Oh! ---------- */
let homeShot = false;
const homeWall = c => { const e = document.getElementById('et0'); if (!e || !c) return !!e?.firstChild; e.replaceChildren(c); return true; };
let home3 = null; // sanctuaire vivant derrière l'accueil (scenes/accueil.html)
const GLOW = { fusion: [1.9, 1, 2.4], synchro: [1.7, 1.9, 2.1], xyz: [2.4, 1.5, .5], link: [.6, 1.4, 2.6], ritual: [.8, 1.2, 2.6], spell: [.6, 2, 1.6], trap: [2.2, .7, 1.5] };
R.ygo = {
  nav: 'home',
  leave: () => { // une photo de la salle prend la place de l'écran 3D sur le mur : ni trou ni ancien décor en partant et en revenant
    if (home3) { const b = document.body.classList; homeShot = homeWall(home3.win()?.Q?.snap?.(document)); b.add('home3o'); setTimeout(() => b.remove('home3o'), 700); }
    home3?.close(); home3 = null; document.body.classList.remove('home3d'); },
  html: () => {
    const M = [...S.data.matches].sort((a, b) => b.date - a.date); const st = mstats(M);
    const hour = new Date().getHours(); const hello = hour < 6 ? 'Bonne nuit' : hour < 18 ? 'Bonjour' : 'Bonsoir';
    return `${sanctum()}<div class="ygp">
    <div class="row hhero-top"><a href="#/profile">${avatar(null, 46)}</a><div class="grow"><div class="lab" style="color:var(--gold2)">${hello},</div><div class="nm ell" style="font-size:18px">${esc(pseudo())}</div></div><div class="hday" id="hday">${dayPills()}</div><a href="#/hub" class="ib" aria-label="Changer d’arène"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg></a></div>
    <div class="ygm"><div class="hhero-t"><h1><span class="lab">ARÈNE</span><span class="gt">Yu-Gi-Oh!</span></h1>${orn}<div class="hhero-sub">${st.n ? `${st.rate} % de victoires · série de ${streak(M)}` : 'Prêt pour ton premier duel ?'}</div></div>
    <div class="homeb enter">
      <span class="cta"><button class="pg big" data-act="duel"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3.5 3.5 L15 15 M13 17 L17 13 M15.5 15.5 L19.5 19.5 M20.5 3.5 L9 15 M7 13 L11 17 M8.5 15.5 L4.5 19.5"/></svg>Nouveau duel</button></span><div class="row" style="gap:10px"><a class="pg dark big2 defis-btn" href="#/defis">\ue00b Défis</a></div>
      <div class="row" style="gap:10px"><a class="pg dark big2" href="#/lp">Points de vie</a><button class="pg dark big2" data-act="newdeck">Créer un deck</button></div>
    </div>
    ${S.live && (S.live.free || S.live.games) ? `<div class="pn row-p resume enter"><a class="res-go" href="#/${S.live.free ? 'lp' : 'duel'}" aria-label="Reprendre le duel"></a><span class="medal" style="width:38px;height:38px">\ue000</span><div class="grow"><div class="lab" style="color:var(--gold2)">DUEL EN COURS</div><div class="nm ell" style="font-size:14px">${S.live.free ? 'Duel libre' : 'contre ' + esc(S.live.opps.map(o => o.name).join(' & '))}</div><div class="sb num">${S.live.lp[0]} – ${S.live.lp[1]} PV</div></div><span class="pg sm" aria-hidden="true">Reprendre</span><button class="res-x" data-act="cancellive" aria-label="Annuler le duel en cours">\ue006</button></div>` : ''}
    </div></div>`;
  },
  mount: async () => {
    if (!home3 && can3d('accueil')) { const d = S.data.decks.find(x => x.id === S.data.profile.favDeck) || S.data.decks.find(x => !x.archived), code = favCardId(d) || 89631139, M = [...S.data.matches].sort((a, b) => b.date - a.date);
      document.body.classList.add('home3d'); const off = () => { home3 = null; document.body.classList.remove('home3d'); };
      home3 = scene('accueil', { deck: d?.name, code, serie: streak(M), vite: homeShot, glow: GLOW[Object.keys(GLOW).find(k => (S.cards.get(+code)?.frameType || '').includes(k))], fin: 3 }, { fail: off, deck: () => d && go('#/deck/' + d.id) }, { cls: homeShot ? 'pose' : '', before: document.getElementById('app') }); }
    // solde et échanges reçus arrivent du serveur : on complète les pastilles
    try { const [O, G] = await Promise.all([import('./online.js'), OGR.refreshBal()]); const me = await OGR.whoami(); if (!me) return;
      if (O.ON.trades == null) O.ON.trades = (await O.api.trades()).filter(x => x.to_user === me.id && x.status === 'pending').length;
      const q = await O.api.quests().then(OGR.questReady, () => 0);
      const el = document.getElementById('hday'); if (el) el.innerHTML = dayPills(O.ON.trades, q); } catch (e) {} },
  act: { newdeck: () => newDeck(), duel: () => { const q = home3?.win()?.Q; if (!q) return duelChoice(); document.body.classList.add('hgo'); q.duel(() => { document.body.classList.remove('hgo'); if (location.hash.startsWith('#/ygo')) duelChoice(); }); }, cancellive: async () => { if (await confirmBox('Annuler ce duel ? Il ne comptera ni comme victoire ni comme défaite.', 'Annuler le duel', true, 'Continuer')) { const { cancelLive } = await import('./duel.js'); await cancelLive(); toast('Duel annulé'); render(); } } }
};
function matchRow(m) {
  const opp = m.opps?.map(o => o.name).join(' & ') || 'Adversaire'; const od = m.opps?.map(o => o.deck).filter(Boolean).join(' & ');
  const w = m.games.filter(g => g.win).length, sc = w + '–' + (m.games.length - w); const win = m.result === 'W';
  return `<a href="#/match/${m.id}" class="mrow"><div class="grow"><div class="ell">contre <b>${esc(opp)}</b></div><div class="sb ell">${od ? esc(od) + ' · ' : ''}${fmtDate(m.date)} · ${m.format}</div></div><div class="mres"><span class="cz ${win ? 'win' : 'loss'}">${win ? 'VICTOIRE' : 'DÉFAITE'}</span><b class="num">${sc}</b></div></a>`;
}

/* ---------- Historique ---------- */
let histF = 'all';
R.history = {
  nav: 'home',
  html: () => {
    let M = [...S.data.matches].sort((a, b) => b.date - a.date);
    if (histF !== 'all') M = M.filter(m => histF === 'W' || histF === 'L' ? m.result === histF : m.format === histF);
    return hdr('Historique', `${S.data.matches.length} MATCHS`) + `<div class="filt" style="margin-bottom:12px">${['all:Tous', 'W:Victoires', 'L:Défaites', '1v1:1v1', '2v2:2v2'].map(x => { const [k, l] = x.split(':'); return `<button class="chip ${histF === k ? 'on' : ''}" data-act="f" data-v="${k}">${l}</button>`; }).join('')}</div>
    ${cols('one', M.length ? `<div class="pn list duo-l">${M.map(matchRow).join('')}</div>` : '<div class="pn empty">Aucun match</div>')}`;
  },
  act: { f: (e, b) => { histF = b.dataset.v; render(); } }
};
R.match = {
  nav: 'home',
  html: id => {
    const m = S.data.matches.find(x => x.id === id); if (!m) return hdr('Match') + '<div class="pn empty">Match introuvable</div>';
    return hdr(m.result === 'W' ? 'Victoire' : 'Défaite', `${fmtDate(m.date)} · ${m.format} · ${m.bo === 3 ? '2 manches gagnantes' : '1 manche'}`) + cols('even', `<div class="pn"><div class="lab">MON DECK</div><div class="nm">${esc(m.deckName || '—')}${m.deckVer ? ` <span class="sb">v${m.deckVer}</span>` : ''}</div>
    ${m.mate ? `<div class="lab" style="margin-top:10px">COÉQUIPIER</div><div>${esc(m.mate.name)} · <span class="mut">${esc(m.mate.deck || '')}</span></div>` : ''}
    <div class="lab" style="margin-top:10px">ADVERSAIRE${m.opps.length > 1 ? 'S' : ''}</div>${m.opps.map(o => `<div>${esc(o.name)} · <span class="mut">${esc(o.deck || 'deck inconnu')}</span></div>`).join('')}</div>`, `${sec('Manches')}<div class="pn list">${m.games.map((g, i) => `<div class="row" style="padding:6px 0"><b class="cz">Manche ${i + 1}</b><span class="grow sb">${g.first ? 'Premier' : 'Second'}${g.side ? ' · side utilisé' : ''}${g.lp != null ? ` · ${g.lp} PV restants` : ''}</span><b class="${g.win ? 'win' : 'loss'} cz" style="font-size:12px">${g.win ? 'GAGNÉE' : 'PERDUE'}</b></div>`).join('')}</div>
    ${m.note ? `${sec('Note')}<div class="pn desc">${esc(m.note)}</div>` : ''}
    <div class="sp"></div><button class="pg red md" data-act="del" data-v="${m.id}">Supprimer ce match</button>`);
  },
  act: { del: async (e, b) => { if (await confirmBox('Supprimer ce match ?', 'Supprimer', true)) { S.data.matches = S.data.matches.filter(m => m.id !== b.dataset.v); save(); toast('Match supprimé'); go('#/history'); } } }
};

/* ---------- 9. Mes decks ---------- */
// toujours les boîtes en 3D (scenes/boites.html) ; la liste ne sert que de secours, quand la 3D est impossible sur l'appareil
let box3 = null, boxRetry = false, boxAt = 0; const boxes = () => can3d('boites');
function boxData(d) {
  const v = curVer(d), c = deckCounts(v), st = mstats(S.data.matches.filter(m => m.deckId === d.id)), x = dstate(d), cov = +(coverOf(d) || sampleOf(d)), main = Object.keys(v.main).map(Number), by = k => main.filter(i => i !== cov && kind(S.cards.get(i)) === k), ex = Object.keys(v.extra).map(Number).filter(i => i !== cov), M = [...ex.slice(0, 1), ...by('monster')];
  const four = [M[0], M[1], by('spell')[0] ?? M[2], by('trap')[0] ?? M[3]].filter(Boolean), k = [...four.slice(0, 2), cov, ...four.slice(2)];
  return { id: d.id, n: d.name, c: cov, k, t: d.box || 'obs', main: c.main, v: d.vers.length, w: st.w, l: st.l, fav: favDeck() === d ? 1 : 0, mt: [c.monster, c.spell, c.trap], st: x.ok ? ['Complet', 'ok'] : [[x.ban && 'Carte interdite', x.add && `Il manque ${x.add} carte${x.add > 1 ? 's' : ''}`, x.buy && `${x.buy} à acheter`].filter(Boolean).join(', '), 'bad'] };
}
function deckMore(id) { const d = deckById(id); if (!d) return; const el = sheet(`<div class="gt h2 center" style="margin-bottom:10px">${esc(d.name)}</div><div class="dmore-m list"><button class="lnk" data-x="share">\ue020 Partager</button><a class="dc-more" href="#/dmiss/${id}">\ue010 Versions rares à trouver ›</a><a class="dc-more" href="#/dcos/${id}">\ue024 Cosmétiques du deck ›</a><a class="dc-more" href="#/dstats/${id}">\ue025 Statistiques et conseils ›</a></div>`); el.addEventListener('click', e => { if (e.target.closest('[data-x]')) { closeSheet(); import('./chat.js').then(c => c.shareDeck(id)); } else if (e.target.closest('a')) closeSheet(); }); }
R.decks = {
  nav: 'decks',
  leave: () => { box3?.close(); box3 = null; document.body.classList.remove('page3d'); },
  mount: () => {
    if (!boxes()) { R.decks.leave(); return; } if (box3) return; const L = S.data.decks.filter(d => !d.archived), fav = favDeck(), D = fav ? [fav, ...L.filter(d => d !== fav)] : L; document.body.classList.add('page3d');
    ensure(D.flatMap(d => allIds(curVer(d)))).catch(() => {}).then(() => { if (box3 || !document.body.classList.contains('page3d') || !location.hash.startsWith('#/decks')) return;
      box3 = scene('boites', { decks: D.map(boxData), at: Math.max(0, Math.min(boxAt, D.length)) }, { fail: () => { box3 = null; document.body.classList.remove('page3d'); if (!boxRetry) { boxRetry = true; retry3d('boites'); } render(); }, at: i => { boxAt = i; }, duel: id => duelChoice(id), edit: id => go('#/deck/' + id), plus: deckMore, neuf: () => newDeck(), fav: id => { P().favDeck = id; save(); }, teinte: (id, t) => { const d = deckById(id); if (d) { d.box = t; save(); } } }, { before: document.getElementById('app') }); });
  },
  html: () => {
    if (boxes()) return `<div class="row pgh p3h"><div class="grow"><h1 class="gt h1">Mes decks</h1></div>${S.data.decks.some(d => d.archived) ? '<button class="pg sm dark" data-act="arch">Archivés</button>' : ''}<button class="ib plus" data-act="new" aria-label="Créer un deck">${ICON.plus}</button></div>`;
    const D = S.data.decks.filter(d => !d.archived); const fav = favDeck();
    const others = D.filter(d => d !== fav); const arch = S.data.decks.filter(d => d.archived);
    return `<div class="row pgh" style="margin-bottom:14px"><div class="grow"><div class="lab">COLLECTION · ${D.length} DECK${D.length > 1 ? 'S' : ''}</div><h1 class="gt h1" style="margin:4px 0 0">Mes decks</h1></div><button class="ib plus" data-act="new" aria-label="Créer un deck">${ICON.plus}</button></div>
    ${cols('decks', `${fav ? `<div class="list">${deckCard(fav, true)}</div>` : `<div class="pn hero empty" style="padding:30px 20px"><b>Aucun deck</b>Crée ton premier deck et ajoute tes cartes.<div class="sp"></div><button class="pg md" data-act="new">Créer un deck</button></div>`}`, `${others.length ? sec('Autres decks') + `<div class="list">${others.map(d => deckCard(d)).join('')}</div>` : ''}
    ${arch.length ? sec('Archivés') + `<div class="list">${arch.map(d => deckCard(d)).join('')}</div>` : ''}`)}`;
  },
  act: {
    new: newDeck,
    arch: () => { const el = sheet(`<div class="gt h2 center" style="margin-bottom:10px">Decks archivés</div><div class="dmore-m list">${S.data.decks.filter(d => d.archived).map(d => `<a class="dc-more" href="#/deck/${d.id}">${esc(d.name)} ›</a>`).join('')}</div>`); el.addEventListener('click', e => { if (e.target.closest('a')) closeSheet(); }); },
    fav: (e, b) => { const id = b.dataset.v; if (P().favDeck === id && favDeck()?.id === id) return toast('C’est déjà ton deck favori'); P().favDeck = id; save(); sound('badge'); toast('\ue00a Nouveau deck favori'); render(); scrollTo({ top: 0, behavior: 'smooth' }); },
    duel: (e, b) => duelChoice(b.dataset.v),
    share: (e, b) => import('./chat.js').then(c => c.shareDeck(b.dataset.v)),
    tg: (e, b) => {
      const card = b.closest('.dcard'); const id = card.dataset.id; const open = !card.classList.contains('open');
      card.classList.toggle('open', open); b.closest('.dcard').querySelectorAll('[data-act="tg"]').forEach(x => x.setAttribute('aria-expanded', open));
      const st = S.data.settings || (S.data.settings = {}); st.openDecks = { ...openDecks(), [id]: open }; save();
      if (open) card.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  }
};
// « À acheter » n'apparaît que si la collection est utilisée (au moins une carte possédée)
const usesColl = () => Object.values(S.data.collection || {}).some(n => n > 0);
// Taille de texte pour que le nom tienne en largeur (Cinzel ≈ 0,78 em par lettre majuscule)
function fitName(name, max, width) { const w = Math.max(...String(name).split(/\s+/).map(x => x.length), 1); return Math.max(10, Math.min(max, Math.floor(width / (w * .78)))); }
function dstate(d) { const v = curVer(d); const main = deckCounts(v).main; const add = Math.max(0, 40 - main), buy = usesColl() ? missing(d) : 0, ban = banIssues(v).length; return { main, add, buy, ban, ok: !add && !buy && !ban }; }
function dBadges(d) { const x = dstate(d); if (x.ok) return '<span class="badge">\ue007 COMPLET</span>'; return (x.ban ? '<span class="badge r">\ue014 INTERDIT</span>' : '') + (x.add ? `<span class="badge o">+${x.add} À AJOUTER</span>` : '') + (x.buy ? `<span class="badge r">${x.buy} À ACHETER</span>` : ''); }
function dMini(d) { const x = dstate(d); if (x.ok) return '<span class="dm ok">\ue007</span>'; const t = [x.ban && 'carte interdite', x.add && `${x.add} à ajouter`, x.buy && `${x.buy} à acheter`].filter(Boolean).join(' · '); // le détail est dans le deck déroulé
  return `<span class="dm ${x.ban || x.buy ? 'r' : 'o'}" title="${t}" aria-label="${t}">${x.ban ? '\ue014' : x.add + x.buy}</span>`; }
function openDecks() { const o = S.data.settings?.openDecks; if (o) return o; const f = favDeck(); return f ? { [f.id]: true } : {}; }
function deckCard(d, isFav) {
  const M = S.data.matches.filter(m => m.deckId === d.id).sort((a, b) => a.date - b.date); const st = mstats(M); const c = deckCounts(curVer(d)); const mi = missing(d); const empty = !c.main;
  const open = !!openDecks()[d.id]; const last = M.slice(-8);
  const stat = empty ? 'DECK VIDE' : mi ? 'MANQUE ' + mi : '\ue007 COMPLET'; const bad = mi || empty;
  const chev = `<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`;
  return `<div class="dcard${open ? ' open' : ''}" data-id="${d.id}">
    <button class="pn dc-row" data-act="tg" aria-expanded="${open}"><span class="dthumb"><img src="${deckArt(d)}" alt=""></span><span class="grow" style="min-width:0;text-align:left"><span class="nm ell" style="display:block">${esc(d.name)}${isFav ? ' <span style="color:var(--gold)">\ue00a</span>' : ''}</span><span class="sb num" style="display:block">${st.n ? `<b class="win">${st.w} V</b> – <b class="loss">${st.l} D</b> · ${st.rate} %` : 'Aucun duel'} · ${c.main}/40</span></span><span class="dc-st">${dMini(d)}</span>${chev}</button>
    <div class="pn dc-big">
      <button class="dc-x" data-act="tg" aria-label="Réduire" aria-expanded="${open}">${chev}</button>
      <div class="dc-top"><div class="dframe">${deckCardHtml(d.name, coverOf(d) || sampleOf(d), 'hero-vc')}</div>
      <div class="grow" style="display:flex;flex-direction:column;min-width:0"><div class="nm dc-title" style="font-size:${fitName(d.name, 20, 112)}px">${esc(d.name)}</div><div class="dbadges">${dBadges(d)}</div>
      <div class="sb num" style="margin-top:10px">${c.main} / 40 cartes · v${d.vers.length}</div>
      <div class="hbtn"><a href="#/deck/${d.id}" class="pg sm dark">Modifier</a><button class="pg sm" data-act="duel" data-v="${d.id}">\ue000 Duel</button></div>
      <details class="dmore"><summary>⋯ Plus d’options</summary><div class="dmore-m"><button class="favb${isFav ? ' on' : ''}" data-act="fav" data-v="${d.id}" aria-pressed="${!!isFav}">${isFav ? '\ue00a Deck favori' : '\ue042 Mettre en favori'}</button><button class="lnk" data-act="share" data-v="${d.id}">\ue020 Partager</button><a class="dc-more" href="#/dmiss/${d.id}">\ue010 Versions rares à trouver ›</a><a class="dc-more" href="#/dcos/${d.id}">\ue024 Cosmétiques du deck ›</a><a class="dc-more" href="#/dstats/${d.id}">\ue025 Statistiques et conseils ›</a></div></details></div></div>
      <div class="dc-stats"><div><b class="gt num">${st.n ? st.rate + '%' : '—'}</b><span>taux</span></div><i></i><div><b class="num win">${st.w}</b><span>vict.</span></div><i></i><div><b class="num loss">${st.l}</b><span>déf.</span></div><i></i><div><b class="num">${st.n}</b><span>match${st.n > 1 ? 's' : ''}</span></div>
      ${last.length ? `<i></i><div class="bars" style="height:28px">${last.map(m => `<i class="${m.result === 'W' ? '' : 'l'}" style="height:${m.result === 'W' ? 100 : 45}%"></i>`).join('')}</div>` : ''}</div>
    </div></div>`;
}
document.addEventListener('click', e => { const m = e.target.closest('#nav a.med'); if (m) { e.preventDefault(); duelChoice(); } });
// Choix du type de duel (accueil, bouton du milieu, « Duel » d'un deck)
export function duelChoice(deckId) {
  const q = deckId ? '?deck=' + deckId : '';
  const opt = (href, ic, t, d) => `<a class="pn row-p dch" href="${href}"><span class="dch-ic" aria-hidden="true">${ic}</span><div class="grow" style="min-width:0"><div class="nm">${t}</div><div class="sb">${d}</div></div><span class="chev2">›</span></a>`;
  const el = sheet(`<div class="gt h2 center" style="margin-bottom:4px">Nouveau duel</div><p class="sb center" style="margin:0 0 14px">${deckId ? 'Avec ' + esc(deckById(deckId)?.name || 'ce deck') : 'Comment veux-tu jouer ?'}</p>
    <div class="list">${opt('#/new' + q, '\ue021', 'Points de vie', 'Duel avec tes vraies cartes : l’appli tient les PV')}
    ${opt('#/salle?mode=sim', '\ue02e', 'Simulateur en ligne', 'Contre un ami connecté, chacun sur son téléphone')}
    ${opt('#/sim' + q, '\ue015', 'Contre l’IA', 'Facile, Novice ou Expert · ne compte pas dans les stats')}
    ${opt('#/train' + q, '\ue009', 'Entraînement', 'Teste tes combos, sans adversaire · hors stats')}</div>`);
  el.addEventListener('click', e => { if (e.target.closest('a')) closeSheet(); });
}
function newDeck(start = 'new') {
  let tab = start, gm = 'rand', seed = null, size = 40, busy = false;
  const el = sheet('<div id="nd"></div>');
  const box = el.querySelector('#nd');
  const draw = () => {
    repaint(box).innerHTML = `<div class="gt h2 center" style="margin-bottom:12px">Nouveau deck</div>${seg('ndt', [['new', 'Créer ou importer'], ['gen', '\ue010 Générer']], tab)}
    ${tab === 'new' ? `<div style="margin-top:14px"><label class="fld"><span>Nom du deck</span><input class="inp" id="dn" maxlength="30" placeholder="ex. Branded"></label>
      <label class="fld"><span>Importer (optionnel)</span><textarea class="inp" id="di" placeholder="Colle un lien YGOPRODeck, un lien ydke://, une liste .ydk ou « 3 Ash Blossom »…"></textarea></label>
      <p class="sb imp-help">Sur YGOPRODeck, ouvre un deck et copie l’adresse de la page : elle ressemble à <b>ygoprodeck.com/deck/nom-du-deck-123456</b>. Les cartes du Main, de l’Extra et du Side sont ajoutées.</p>
      <button class="pg" data-x="ok">Créer</button></div>`
    : `<div class="two" style="margin-top:14px"><div>${seg('ndg', [['rand', '\ue019 Au hasard'], ['mon', 'Autour d’un monstre']], gm)}
      ${gm === 'mon' ? `<div class="gen-pick">${seed ? `<div class="pn row-p gen-seed">${vcard(seed.id, 'res-vc')}<div class="grow" style="min-width:0"><div class="nm ell">${esc(seed.name)}</div><div class="sb ell">${seed.arch ? 'Archétype ' + esc(seed.arch) : esc(seed.race || '')}</div></div><button class="ib2 sm" data-x="unseed" aria-label="Changer de monstre">\ue006</button></div>`
        : `<div class="pn srch" style="margin-top:12px"><input class="inp" id="gq" placeholder="ex. Dragon Blanc aux Yeux Bleus" autocomplete="off" enterkeyhint="search"><button class="pg sm" data-x="gs">Chercher</button></div><div id="gres"></div>`}</div>`
        : `<p class="sb center" style="margin:12px 0 0">Un archétype est tiré au hasard, puis un deck complet est construit avec ses cartes.</p>`}</div><div>
      <div class="gen-size"><div class="row"><span class="lab grow">CARTES MAXIMUM DANS LE DECK</span><b class="gt num" id="gsz">${size}</b></div><input type="range" id="gsr" min="40" max="60" step="1" value="${size}" aria-label="Nombre de cartes maximum"><div class="row sb"><span>40</span><span class="grow"></span><span>60</span></div></div>
      <p class="sb center" style="margin:0 0 10px">+ jusqu’à 15 cartes d’Extra Deck. Les cartes interdites et limitées sont respectées.</p>
      <button class="pg big" data-x="gen" ${gm === 'mon' && !seed ? 'disabled' : ''}>\ue010 Générer le deck</button><div id="gst" class="sb center" style="margin-top:8px" aria-live="polite"></div></div></div>`}`;
    box.querySelector('[data-seg=ndt]').onclick = e => { const v = e.target.closest('button')?.dataset.v; if (v && v !== tab && !busy) { tab = v; draw(); } };
    box.querySelector('[data-seg=ndg]')?.addEventListener('click', e => { const v = e.target.closest('button')?.dataset.v; if (v && v !== gm && !busy) { gm = v; draw(); } });
    const r = box.querySelector('#gsr'); if (r) r.oninput = () => { size = +r.value; box.querySelector('#gsz').textContent = size; };
    const q = box.querySelector('#gq'); if (q) q.onkeydown = e => { if (e.key === 'Enter') doSearch(); };
  };
  const doSearch = async () => {
    const q = box.querySelector('#gq').value.trim(); const res = box.querySelector('#gres'); if (q.length < 2) return;
    res.innerHTML = '<div class="onl-load"><span class="spin"></span>Recherche…</div>';
    try { const l = (await search(q)).filter(c => kind(c) === 'monster').slice(0, 12);
      res.innerHTML = l.length ? `<div class="list" style="margin-top:8px">${l.map(c => `<button class="pn row-p" data-seed="${c.id}" style="width:100%">${vcard(c.id, 'res-vc')}<div class="grow" style="min-width:0;text-align:left"><div class="nm ell">${esc(c.name)}</div><div class="sb ell">${c.arch ? 'Archétype ' + esc(c.arch) : esc(c.race || '')}</div></div></button>`).join('')}</div>` : '<div class="pn empty" style="margin-top:8px">Aucun monstre trouvé</div>';
    } catch (e) { res.innerHTML = '<div class="pn empty" style="margin-top:8px">Recherche impossible (hors ligne ?)</div>'; }
  };
  box.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || busy) return;
    if (b.dataset.seed) { seed = S.cards.get(+b.dataset.seed); draw(); return; }
    const x = b.dataset.x;
    if (x === 'gs') doSearch();
    if (x === 'unseed') { seed = null; draw(); }
    if (x === 'ok') {
      const name = box.querySelector('#dn').value.trim() || 'Nouveau deck';
      const d = { id: uid(), name, created: Date.now(), cover: null, notes: '', archived: false, vers: [{ n: 1, date: Date.now(), main: {}, extra: {}, side: {}, changes: [] }] };
      const txt = box.querySelector('#di').value.trim();
      if (txt) {
        b.disabled = true; b.textContent = 'Import des cartes…';
        try { await importInto(d, txt); } catch (er) { toast('Import impossible : ' + er.message); b.disabled = false; b.textContent = 'Créer'; return; }
        const c = deckCounts(d.vers[0]); if (!c.main && !c.extra) { toast('Aucune carte reconnue dans ce texte'); b.disabled = false; b.textContent = 'Créer'; return; }
        const slug = txt.match(/ygoprodeck\.com\/deck\/([a-z0-9-]+?)-\d+/i);
        if (!box.querySelector('#dn').value.trim() && slug) d.name = slug[1].replace(/-/g, ' ').replace(/\b\w/g, m => m.toUpperCase()).slice(0, 30);
        toast(`Importé : ${c.main} Main · ${c.extra} Extra · ${c.side} Side`);
      }
      S.data.decks.push(d); save(); closeSheet(); go('#/deck/' + d.id); checkBadges();
      if (txt) { await ensure(allIds(d.vers[0])).catch(() => {}); if (banIssues(d.vers[0]).length) setTimeout(() => { B.dirty = null; banSheet(d.vers[0], () => { save(); B.dirty = null; render(); }, 'Ce deck importé contient des cartes qui ne respectent pas la liste TCG en vigueur. Réduis-les ou enlève-les pour pouvoir le jouer.'); }, 380); }
    }
    if (x === 'gen') {
      busy = true; b.disabled = true; const st = box.querySelector('#gst');
      try {
        const { generate } = await import('./gen.js');
        const g = await generate({ seed: gm === 'mon' ? seed : null, size, onStep: t => { st.textContent = t; } });
        const base = gm === 'mon' && seed ? seed.name : g.label; const name = ('Deck ' + base).length <= 30 ? 'Deck ' + base : base.slice(0, 30);
        const d = { id: uid(), name, created: Date.now(), cover: gm === 'mon' && seed ? seed.id : null, notes: `Généré automatiquement (${gm === 'mon' ? 'autour de ' + (seed?.name || '') : 'au hasard'}, archétype ${g.label}).`, archived: false, vers: [{ n: 1, date: Date.now(), main: g.main, extra: g.extra, side: g.side, changes: [] }] };
        S.data.decks.push(d); save(); closeSheet(); sound('badge'); toast(`Deck généré : ${g.count} + ${g.extraCount} Extra + ${g.sideCount} Side`); go('#/deck/' + d.id); checkBadges();
      } catch (er) { st.textContent = er.message || 'Génération impossible (hors ligne ?)'; busy = false; b.disabled = false; }
    }
  });
  draw();
}
async function importInto(d, txt) {
  const v = curVer(d);
  const yd = txt.match(/ydke:\/\/([A-Za-z0-9+/=]*)!([A-Za-z0-9+/=]*)!([A-Za-z0-9+/=]*)!?/);
  if (yd) { // lien ydke (export YGOPRODeck, EDOPro…) : identifiants sur 4 octets
    const ids = [];
    ['main', 'extra', 'side'].forEach((z, i) => { const b = atob(yd[i + 1] || ''); for (let k = 0; k + 3 < b.length; k += 4) { const id = (b.charCodeAt(k) | b.charCodeAt(k + 1) << 8 | b.charCodeAt(k + 2) << 16 | b.charCodeAt(k + 3) << 24) >>> 0; v[z][id] = (v[z][id] || 0) + 1; ids.push(id); } });
    await ensure(ids); return;
  }
  const yu = txt.match(/(?:https?:\/\/)?(?:www\.|m\.)?ygoprodeck\.com\/deck\/[^\s"'<>]+/i);
  if (yu) {
    const url = (/^https?:/i.test(yu[0]) ? '' : 'https://') + yu[0].replace(/^(https?:\/\/)?(m\.)?/i, (m, a) => a || '');
    const r = await fetch('/api/deck?url=' + encodeURIComponent(url)); const j = r.ok ? await r.json() : {};
    if (!j.main?.length) throw new Error('lien non reconnu, colle plutôt le lien ydke ou la liste .ydk');
    ['main', 'extra', 'side'].forEach(z => (j[z] || []).forEach(id => { v[z][id] = (v[z][id] || 0) + 1; }));
    await ensure([...j.main, ...(j.extra || []), ...(j.side || [])]); return;
  }
  if (/#main|!side/.test(txt)) {
    let z = 'main'; const ids = [];
    for (const l of txt.split(/\r?\n/)) { const t = l.trim(); if (t === '#main') z = 'main'; else if (t === '#extra') z = 'extra'; else if (t === '!side') z = 'side'; else if (/^\d+$/.test(t)) { v[z][+t] = (v[z][+t] || 0) + 1; ids.push(t); } }
    await ensure(ids);
  } else {
    for (const l of txt.split(/\r?\n/)) {
      const m = l.trim().match(/^(\d)\s*x?\s+(.+)$/i); if (!m) continue;
      const res = await search(m[2]); const c = res.find(x => x.en.toLowerCase() === m[2].toLowerCase() || x.name.toLowerCase() === m[2].toLowerCase()) || res[0];
      if (c) { const z = isExtra(c) ? 'extra' : 'main'; v[z][c.id] = (v[z][c.id] || 0) + +m[1]; }
    }
  }
}

/* ---------- Générer dans un deck existant ---------- */
function genSheet(d) {
  if (!d) return; const v = B.dirty.v;
  const mine = Object.keys(v.main).map(i => S.cards.get(+i)).filter(Boolean);
  const cnt = {}; mine.forEach(c => { if (c.arch) cnt[c.arch] = (cnt[c.arch] || 0) + (v.main[c.id] || 0); });
  const arch = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
  const auto = mine.filter(c => kind(c) === 'monster' && (!arch || c.arch === arch)).sort((a, b) => (v.main[b.id] || 0) - (v.main[a.id] || 0))[0] || (d.cover && S.cards.get(+d.cover)) || null;
  const have = Object.values(v.main).reduce((a, b) => a + b, 0);
  let mode = have ? 'fill' : 'new', src = auto ? 'deck' : 'rand', seed = auto, size = Math.max(40, Math.min(60, have)), busy = false;
  const el = sheet('<div id="gn"></div>'); const box = el.querySelector('#gn');
  const draw = () => {
    repaint(box).innerHTML = `<div class="gt h2 center" style="margin-bottom:4px">Générer le deck</div><p class="sb center" style="margin:0 0 12px">${esc(d.name)} · ${have} carte${have > 1 ? 's' : ''} actuellement</p><div class="two"><div>
      ${have ? seg('gmo', [['fill', 'Compléter mes cartes'], ['new', 'Tout refaire']], mode) : ''}
      <p class="sb center" style="margin:8px 0 12px">${mode === 'fill' ? 'Tes cartes restent, l’appli ajoute ce qui manque jusqu’au maximum choisi.' : 'Le Main et l’Extra Deck sont reconstruits en entier (le Side ne bouge pas).'}</p>
      <div class="lab" style="margin-bottom:6px">BASÉ SUR</div>${seg('gsrc', [...(auto ? [['deck', 'Ce deck']] : []), ['mon', 'Un monstre'], ['rand', '\ue019 Hasard']], src)}
      ${src === 'deck' && auto ? `<div class="pn row-p gen-seed">${vcard(auto.id, 'res-vc')}<div class="grow" style="min-width:0"><div class="nm ell">${esc(auto.name)}</div><div class="sb ell">${arch ? 'Archétype ' + esc(arch) + ', d’après tes cartes' : 'd’après tes cartes'}</div></div></div>` : ''}
      ${src === 'mon' ? (seed && seed !== auto ? `<div class="pn row-p gen-seed">${vcard(seed.id, 'res-vc')}<div class="grow" style="min-width:0"><div class="nm ell">${esc(seed.name)}</div><div class="sb ell">${seed.arch ? 'Archétype ' + esc(seed.arch) : esc(seed.race || '')}</div></div><button class="ib2 sm" data-x="unseed" aria-label="Changer de monstre">\ue006</button></div>` : `<div class="pn srch" style="margin-top:12px"><input class="inp" id="gq" placeholder="ex. Dragon Blanc aux Yeux Bleus" autocomplete="off" enterkeyhint="search"><button class="pg sm" data-x="gs">Chercher</button></div><div id="gres"></div>`) : ''}
      </div><div><div class="gen-size"><div class="row"><span class="lab grow">CARTES MAXIMUM DANS LE DECK</span><b class="gt num" id="gsz">${size}</b></div><input type="range" id="gsr" min="40" max="60" step="1" value="${size}" aria-label="Nombre de cartes maximum"><div class="row sb"><span>40</span><span class="grow"></span><span>60</span></div></div>
      <button class="pg big" data-x="go" ${src === 'mon' && (!seed || seed === auto) ? 'disabled' : ''}>\ue010 Générer</button><div id="gst" class="sb center" style="margin-top:8px" aria-live="polite">Rien n’est enregistré tant que tu n’as pas validé la nouvelle version.</div></div></div>`;
    box.querySelector('[data-seg=gmo]')?.addEventListener('click', e => { const x = e.target.closest('button')?.dataset.v; if (x && !busy) { mode = x; draw(); } });
    box.querySelector('[data-seg=gsrc]').addEventListener('click', e => { const x = e.target.closest('button')?.dataset.v; if (x && !busy) { src = x; seed = x === 'deck' ? auto : x === 'mon' ? null : null; draw(); } });
    const r = box.querySelector('#gsr'); r.oninput = () => { size = +r.value; box.querySelector('#gsz').textContent = size; };
    const q = box.querySelector('#gq'); if (q) q.onkeydown = e => { if (e.key === 'Enter') doSearch(); };
  };
  const doSearch = async () => {
    const q = box.querySelector('#gq').value.trim(); const res = box.querySelector('#gres'); if (q.length < 2) return;
    res.innerHTML = '<div class="onl-load"><span class="spin"></span>Recherche…</div>';
    try { const l = (await search(q)).filter(c => kind(c) === 'monster').slice(0, 12);
      res.innerHTML = l.length ? `<div class="list" style="margin-top:8px">${l.map(c => `<button class="pn row-p" data-seed="${c.id}" style="width:100%">${vcard(c.id, 'res-vc')}<div class="grow" style="min-width:0;text-align:left"><div class="nm ell">${esc(c.name)}</div><div class="sb ell">${c.arch ? 'Archétype ' + esc(c.arch) : esc(c.race || '')}</div></div></button>`).join('')}</div>` : '<div class="pn empty" style="margin-top:8px">Aucun monstre trouvé</div>';
    } catch (e) { res.innerHTML = '<div class="pn empty" style="margin-top:8px">Recherche impossible (hors ligne ?)</div>'; }
  };
  box.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || busy) return;
    if (b.dataset.seed) { seed = S.cards.get(+b.dataset.seed); draw(); return; }
    if (b.dataset.x === 'gs') doSearch();
    if (b.dataset.x === 'unseed') { seed = null; draw(); }
    if (b.dataset.x === 'go') {
      busy = true; b.disabled = true; const st = box.querySelector('#gst');
      try {
        const { generate } = await import('./gen.js');
        const g = await generate({ seed: src === 'rand' ? null : seed, size, base: mode === 'fill' ? { main: v.main, extra: v.extra, side: v.side } : null, onStep: t => { st.textContent = t; } });
        B.dirty.v.main = g.main; B.dirty.v.extra = g.extra; B.dirty.v.side = g.side; B.zone = 'main';
        closeSheet(); sound('badge'); toast(`${g.count} + ${g.extraCount} Extra + ${g.sideCount} Side · enregistre la version pour garder`); render();
        setTimeout(() => document.querySelector('[data-act=savever]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 400);
      } catch (er) { st.textContent = er.message || 'Génération impossible (hors ligne ?)'; busy = false; b.disabled = false; }
    }
  });
  draw();
}

/* ---------- 10. Constructeur ---------- */
const B = { zone: 'main', q: '', res: [], kind: '', loading: false, dirty: null };
R.dcos = {
  nav: 'decks',
  html: id => COS.deckPageHtml(hdr, deckById(id), avatar0(null, 64)),
  mount: id => COS.deckPageMount(deckById(id), render)
};
R.deck = {
  nav: 'decks',
  html: id => {
    const d = deckById(id); if (!d) return hdr('Deck') + '<div class="pn empty">Deck introuvable</div>';
    if (!B.dirty || B.dirty.id !== id) B.dirty = { id, v: structuredClone(curVer(d)) };
    if (can3d('deck')) return `<div class="sr"><h1>${esc(d.name)}</h1></div>`; // l'atelier (scenes/deck.html) couvre l'écran
    const v = B.dirty.v; const c = deckCounts(v); const z = v[B.zone];
    const ids = Object.keys(z).sort((a, b) => { const A = S.cards.get(+a), Bc = S.cards.get(+b); return (kind(A) > kind(Bc) ? 1 : kind(A) < kind(Bc) ? -1 : 0) || cname(a).localeCompare(cname(b)); });
    const ch = diff(curVer(d), v); const iss = deckIssues(v); const tot = c.monster + c.spell + c.trap || 1;
    return hdr(d.name, `VERSION ${d.vers.length} · CONSTRUCTEUR`, 'back', `<button class="ib opts" data-act="menu" aria-label="Options du deck">${ICON.opts}</button>`) + cols('build', `<div class="row dtools"><button class="pg dark sm" data-act="hand">Tester</button><button class="pg dark sm" data-act="menu">⋯ Outils</button></div>
    <label class="search"><span class="sr">Chercher une carte</span><input id="cs" type="search" enterkeyhint="search" placeholder="Chercher une carte (FR ou EN)…" value="${esc(B.q)}" autocomplete="off"></label>
    <div style="margin:8px 0 10px">${['', 'monster', 'spell', 'trap'].map(k => `<button class="chip ${B.kind === k ? 'on' : ''}" data-act="kind" data-v="${k}">${k ? KIND_FR[k] : 'Tout'}</button>`).join('')}</div>
    ${banIssues(v).length ? `<button class="banbar" role="alert" data-act="bans"><b>\ue014 Deck interdit</b><span>${esc(banIssues(v).join(' · '))}</span><em>Toucher pour corriger ›</em></button>` : ''}
    <div id="results">${resultsHtml(v)}</div>`, `<div class="tabsB" role="tablist">${[['main', 'MAIN', c.main + '/60'], ['extra', 'EXTRA', c.extra + '/15'], ['side', 'SIDE', c.side + '/15']].map(t => `<button role="tab" aria-selected="${B.zone === t[0]}" class="${B.zone === t[0] ? 'on' : ''}" data-act="zone" data-v="${t[0]}">${t[1]}<small class="num">${t[2]}</small></button>`).join('')}</div>
    ${B.zone === 'main' ? `<div style="margin:12px 0 4px"><div class="ctypes"><span style="flex:${c.monster || .01};background:#e0a24a"></span><span style="flex:${c.spell || .01};background:#4a9ad6"></span><span style="flex:${c.trap || .01};background:#9a5ad6"></span></div><div class="row" style="justify-content:space-between;font:700 10px Cinzel,serif;letter-spacing:1px"><span style="color:#e0a24a">MONSTRES (${c.monster})</span><span style="color:#4a9ad6">MAGIES (${c.spell})</span><span style="color:#9a5ad6">PIÈGES (${c.trap})</span></div></div>` : '<div class="sp"></div>'}
    ${ids.length ? `<div class="cgrid">${ids.map(i => { const cd = S.cards.get(+i); return `<button class="cg" data-act="card" data-v="${i}" aria-label="${esc(cname(i))}, ${z[i]} exemplaire${z[i] > 1 ? 's' : ''}">${mcard(i)}<span class="q">x${z[i]}</span>${cd?.ban != null ? `<span class="ban">${BAN_FR[cd.ban]}</span>` : ''}</button>`; }).join('')}</div>`
      : `<div class="pn empty"><b>Zone vide</b>Cherche une carte au-dessus pour l’ajouter au ${B.zone === 'main' ? 'Main Deck' : B.zone === 'extra' ? 'Extra Deck' : 'Side Deck'}.</div>`}`, `<div class="pn bottom" style="margin-top:16px;text-align:center;padding:18px 18px 16px">
      <div class="cz" style="font-size:11px;letter-spacing:1.5px;color:var(--gold2)">CHANGEMENTS DEPUIS LA V${d.vers.length}</div>
      <div style="font-size:13px;margin:6px 0 12px;font-weight:600">${esc(changesTxt(ch))}</div>
      <button class="pg" data-act="savever" ${ch.length ? '' : 'disabled'}>${ch.length ? 'Enregistrer la version ' + (d.vers.length + 1) : '\ue007 Version ' + d.vers.length + ' enregistrée'}</button>
      <div class="sb" style="margin-top:8px;color:${iss.length ? 'var(--ruby)' : 'var(--ok)'}">${iss.length ? '● ' + esc(iss.slice(0, 2).join(' · ')) : '● DECK VALIDE · PRÊT POUR LE DUEL'}</div></div>`);
  },
  leave: () => { deck3?.x.close(true); deck3 = null; },
  mount: id => {
    const d = deckById(id); if (!d) return; if (can3d('deck')) return openDeck(d); R.deck.leave();
    ensure(allIds(curVer(d))).then(n => { if (allIds(curVer(d)).some(i => !S.cards.has(+i))) return; });
    const inp = document.getElementById('cs'); let t;
    inp.addEventListener('input', () => { clearTimeout(t); B.q = inp.value; t = setTimeout(runSearch, 380); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { clearTimeout(t); runSearch(); inp.blur(); } });
  },
  act: {
    zone: (e, b) => { B.zone = b.dataset.v; render(); },
    kind: (e, b) => { B.kind = b.dataset.v; runSearch(); },
    add: (e, b) => { document.activeElement?.blur?.(); qtySheet(+b.dataset.v); },
    card: (e, b) => cardSheet(+b.dataset.v),
    savever: saveVersion, menu: deckMenu, bans: () => banSheet(B.dirty.v, () => render()),
    hand: () => handSheet(B.dirty.v), anal: () => analysisSheet(B.dirty.v), combo: () => import('./sim/combos.js').then(m => m.openCombos(B.dirty.v)), gen: () => genSheet(deckById(B.dirty.id))
  }
};
// ---- atelier de deck (scenes/deck.html) : la scène montre et anime, cette page garde les données (B.dirty) et tous les outils
let deck3 = null; const TY3 = { normal: 'norm', effect: 'effet', ritual: 'effet', fusion: 'fusion', synchro: 'synchro', xyz: 'xyz', link: 'lien', spell: 'magie', trap: 'piege' };
const bestR = id => Math.max(0, ...prints(id).filter(r => S.data.prints[id][r] > 0).map(BOO.RK));
const card3 = id => { const c = S.cards.get(+id), t = c ? kind(c) === 'monster' ? TY3[(c.frameType || 'effect').replace('_pendulum', '')] || 'effet' : kind(c) === 'spell' ? 'magie' : 'piege' : 'effet';
  return { i: +id, n: c?.name || cname(id), en: c?.en || '', t, line: c ? typeLine(c) : '', at: c?.attr ? attrFr(c) : '', lv: c?.level || 0, atk: c?.atk ?? null, def: t === 'lien' ? null : c?.def ?? null, desc: c?.desc || '', r: bestR(+id), own: S.data.collection[id] || 0, lim: maxCopies(c), ex: isExtra(c), wish: !!deck3?.wish.has(+id) }; };
function openDeck(d) {
  const V = () => structuredClone(B.dirty.v); if (deck3?.id === d.id) { const q = deck3.x.win()?.Q; if (q) { q.name(d.name); B.sealed ? q.saved(V()) : q.load(V()); B.sealed = false; } return; }
  deck3?.x.close(); const me = deck3 = { id: d.id, wish: new Set(), x: null }, Q = () => deck3 === me && me.x.win()?.Q, css = getComputedStyle(document.body), art = id => d.art?.[id] || id;
  const wishes = import('./online.js').then(async O => { const u = await O.whoami(); if (u) for (const w of await O.api.wishes()) if (w.user_id === u.id) me.wish.add(w.card_id); }).catch(() => {});
  const F = () => import('./frcard.js'), nf = id => { const r = d.finish?.[id]; return r ? BOO.NAMEF(r) || '' : ''; };
  // cartes proposées sans recherche : celles des thèmes du deck, puis de la collection, puis les autres déjà connues
  const pool = async t => { if (t === 'wish') await wishes; const ids = t === 'wish' ? [...me.wish] : t === 'own' ? Object.keys(S.data.collection).filter(i => S.data.collection[i] > 0).map(Number) : null; if (ids) { await ensure(ids).catch(() => {}); return ids; }
    const A = {}; for (const i of allIds(B.dirty.v)) { const a = S.cards.get(+i)?.arch; if (a) A[a] = (A[a] || 0) + 1; } const sc = c => (A[c.arch] || 0) * 10 + (S.data.collection[c.id] ? 5 : 0);
    return [...S.cards.values()].filter(c => c.name && c.type && !/Token|Skill/.test(c.type)).sort((a, b) => sc(b) - sc(a) || a.name.localeCompare(b.name)).slice(0, 240).map(c => c.id); };
  const go3 = () => { me.x = scene('deck', { name: d.name, v: V(), saved: structuredClone(curVer(d)), sl: parseFloat(css.getPropertyValue('--sl')) || 0, sr: parseFloat(css.getPropertyValue('--sr')) || 0 }, {
    fail: () => { deck3 = null; if (location.hash === '#/deck/' + d.id) render(); }, card: card3, pool, search: async q => { try { return (await search(q)).filter(c => c.type && !/Token|Skill/.test(c.type)).map(c => c.id); } catch (e) { throw new Error(navigator.onLine ? 'Le serveur de cartes ne répond pas. Réessaie dans un instant.' : 'Pas de connexion : la recherche a besoin d’internet.'); } },
    small: id => F().then(f => f.frCard(art(id), 's', nf(id))), big: id => F().then(f => f.frCard(art(id), 'b', nf(id))),
    change: v => { if (deck3 === me && B.dirty?.id === d.id) for (const z of ['main', 'extra', 'side']) B.dirty.v[z] = { ...v[z] }; }, issues: v => { const L = deckIssues(v); return [L[0] ? L[0] + (L.length > 1 ? ` (+${L.length - 1})` : '') : '', banIssues(v).length]; },
    back: () => history.length > 1 ? history.back() : go('#/decks'), menu: deckMenu, bans: () => banSheet(B.dirty.v, () => Q()?.load(V())), save: saveVersion, more: id => { cardSheet(id); addEventListener('sheet-close', () => { Q()?.refresh(id); }, { once: true }); },
    wish: async (id, on) => { await (await import('./trades.js')).toggleWish(id, on); on ? me.wish.add(id) : me.wish.delete(id); }, where: (id, el) => BOO.findVersions(id, el), nav: h => { if (/^#\//.test(h)) go(h); } }, { cls: 'page' }); };
  ensure(allIds(B.dirty.v)).catch(() => {}).then(() => { if (deck3 === me) go3(); });
}
function resultsHtml(v) {
  if (B.loading) return '<div class="pn empty" style="margin-bottom:10px">Recherche…</div>';
  if (!B.q.trim()) return '';
  if (B.err) return `<div class="pn empty" style="margin-bottom:10px"><b>Recherche impossible</b>${esc(B.err)}</div>`;
  let r = B.res; if (B.kind) r = r.filter(c => kind(c) === B.kind);
  if (!r.length) return '<div class="pn empty" style="margin-bottom:10px">Aucune carte trouvée</div>';
  const n = needs(v);
  return `<div class="pn res-box"><div class="res-scroll" id="rscroll" data-keep>${r.slice(0, 40).map(c => `<div class="res" data-act="card" data-v="${c.id}">${vcard(c.id, 'res-vc')}<div class="grow" data-act="card" data-v="${c.id}" role="button" tabindex="0"><div class="n ell">${esc(c.name)}</div><div class="s ell">${c.untr ? '<b class="untr">EN</b> ' : ''}${esc(typeLine(c))}${c.ban != null ? ` · <b class="loss">${BAN_FR[c.ban]}</b>` : ''}</div></div><span class="sb num" style="margin-right:4px">${n[c.id] || 0}/${maxCopies(c)}</span><button class="pg sm" style="width:44px;padding:0" data-act="add" data-v="${c.id}" aria-label="Ajouter ${esc(c.name)}">+</button></div>`).join('')}</div></div>`;
}
async function runSearch() {
  const q = B.q.trim(); const box = document.getElementById('results');
  if (q.length < 2) { B.res = []; box && (box.innerHTML = ''); return; }
  B.loading = true; B.err = ''; box && (box.innerHTML = resultsHtml(B.dirty.v));
  try { B.res = await search(q); } catch (e) { B.res = []; B.err = navigator.onLine ? 'Le serveur de cartes ne répond pas. Réessaie dans un instant.' : 'Pas de connexion : la recherche a besoin d’internet.'; }
  B.loading = false; const b2 = document.getElementById('results'); if (b2) b2.innerHTML = resultsHtml(B.dirty.v);
  document.querySelectorAll('.chip[data-act=kind]').forEach(x => x.classList.toggle('on', x.dataset.v === B.kind));
}
// Fenêtre des cartes qui bloquent le deck (interdites, limitées en trop, plus de 3 exemplaires) : réduire ou enlever
function banSheet(v, done, intro) {
  const ZL = { main: 'Main', extra: 'Extra', side: 'Side' };
  const rows = () => Object.entries(needs(v)).map(([id, q]) => ({ id: +id, q, max: Math.min(3, maxCopies(S.cards.get(+id))) })).filter(x => x.q > x.max);
  const fix = (id, keep) => { let over = (needs(v)[id] || 0) - keep; for (const z of ['side', 'main', 'extra']) while (over > 0 && v[z][id]) { if (!--v[z][id]) delete v[z][id]; over--; } };
  const el = sheet('<div id="bsh"></div>'); const box = el.querySelector('#bsh');
  const draw = () => {
    const r = rows();
    if (!r.length) { closeSheet(); sound('badge'); toast('\ue007 Deck conforme à la liste TCG'); done?.(); return; }
    repaint(box).innerHTML = `<div class="gt h2 center">Cartes qui bloquent le deck</div><p class="sb center" style="margin:4px 0 12px">${esc(intro || 'Liste TCG en vigueur : réduis ou enlève ces cartes pour pouvoir jouer ce deck.')}</p>
    <div class="ban-list">${r.map(x => { const c = S.cards.get(x.id);
      const st = x.q > 3 ? `${x.q} exemplaires · 3 maximum` : c?.ban === 0 ? `Interdite · ${x.q} dans le deck` : `${c?.ban === 1 ? 'Limitée' : 'Semi-limitée'} · ${x.q} au lieu de ${x.max}`;
      const zs = ['main', 'extra', 'side'].filter(z => v[z][x.id]).map(z => `<button class="ban-z" data-z="${z}" data-id="${x.id}" aria-label="Retirer 1 exemplaire du ${ZL[z]} Deck">${ZL[z]} ×${v[z][x.id]}<b aria-hidden="true">−</b></button>`).join('');
      return `<div class="ban-row"><div class="ban-img">${vcard(x.id, 'res-vc')}</div><div class="grow" style="min-width:0"><div class="nm ell">${esc(c?.name || cname(x.id))}</div><div class="ban-st ${c?.ban === 0 ? 'x' : ''}">${st}</div><div class="ban-zs">${zs}</div>
        <div class="ban-a">${x.max ? `<button class="pg sm" data-keep="${x.id}">Garder ${x.max}</button>` : ''}<button class="pg sm dark" data-rm="${x.id}">Enlever</button></div></div></div>`; }).join('')}</div>
    <button class="pg" data-all style="margin-top:14px">Tout corriger (${r.length} carte${r.length > 1 ? 's' : ''})</button><p class="sb center" style="margin:6px 0 0">Les exemplaires du Side partent en premier.</p><button class="lnk" data-later style="display:block;margin:10px auto 0">Plus tard</button>`;
  };
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; buzz(6);
    if (b.dataset.later != null) { closeSheet(); return; }
    if (b.dataset.z) { const id = +b.dataset.id; if (v[b.dataset.z][id] && !--v[b.dataset.z][id]) delete v[b.dataset.z][id]; }
    else if (b.dataset.keep) fix(+b.dataset.keep, rows().find(x => x.id === +b.dataset.keep)?.max ?? 3);
    else if (b.dataset.rm) fix(+b.dataset.rm, 0);
    else if (b.dataset.all != null) rows().forEach(x => fix(x.id, x.max));
    else return;
    done?.(); draw();
  });
  draw();
}
// Choix du nombre d'exemplaires avant l'ajout (1 à 3)
function qtySheet(id) {
  const c = S.cards.get(id); const v = B.dirty.v; const have = needs(v)[id] || 0; const room = 3 - have;
  if (room <= 0) return toast('Tu as déjà 3 exemplaires de cette carte');
  let q = 1; const lim = maxCopies(c);
  const zone = isExtra(c) ? 'Extra Deck' : B.zone === 'side' ? 'Side Deck' : 'Main Deck';
  const el = sheet(`<div class="qty"><div class="qty-c">${vcard(id, 'det-vc')}</div>
    <div class="gt h2 center" style="margin-top:10px">${esc(c?.name || cname(id))}</div>
    <div class="center sb" style="margin:4px 0 14px">${have ? `Déjà ${have} dans le deck · ` : ''}vers le ${zone}${c?.ban != null ? ` · <b class="loss">${BAN_FR[c.ban]}</b>` : ''}</div>
    <div class="qty-pick" role="radiogroup" aria-label="Nombre d'exemplaires">${[1, 2, 3].map(k => `<button role="radio" data-q="${k}" ${k > room ? 'disabled' : ''}>×${k}</button>`).join('')}</div>
    <div class="qty-warn" id="qw" hidden></div>
    <button class="pg" id="qok" style="margin-top:14px"></button></div>`);
  const paint = () => {
    el.querySelectorAll('[data-q]').forEach(b => { const on = +b.dataset.q === q; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    el.querySelector('#qok').textContent = `Ajouter ${q} exemplaire${q > 1 ? 's' : ''}`;
    const w = el.querySelector('#qw'); const over = have + q > lim;
    w.hidden = !over; if (over) w.textContent = c?.ban === 0 ? '\ue014 Carte interdite : ton deck ne pourra pas être joué en tournoi.' : `\ue014 Carte ${BAN_FR[c.ban].toLowerCase()} (${lim} max) : avec ${have + q} exemplaires, ton deck sera interdit.`;
  };
  el.addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b && !b.disabled) { q = +b.dataset.q; paint(); } });
  el.querySelector('#qok').onclick = () => { closeSheet(); addCard(id, q); };
  paint();
}
function addCard(id, delta, zoneOverride) {
  const v = B.dirty.v; const c = S.cards.get(id);
  let z = zoneOverride || B.zone; if (z === 'main' && isExtra(c)) z = 'extra'; if (z === 'extra' && c && !isExtra(c)) z = 'main';
  const tot = needs(v)[id] || 0;
  if (delta > 0 && tot + delta > 3) return toast('3 exemplaires maximum');
  const cnt = (v[z][id] || 0) + delta;
  if (delta > 0 && z === 'main' && zoneCount(v.main) >= 60) return toast('Main Deck plein (60)');
  if (delta > 0 && z !== 'main' && zoneCount(v[z]) >= 15) return toast(`${z === 'extra' ? 'Extra' : 'Side'} Deck plein (15)`);
  if (cnt <= 0) delete v[z][id]; else v[z][id] = cnt;
  if (delta > 0 && tot + delta > maxCopies(c)) { render(); setTimeout(() => banSheet(v, () => render()), 320); return; }
  else if (z !== B.zone && delta > 0) toast(`Ajoutée à l’${z === 'extra' ? 'Extra' : 'Side'} Deck`);
  render();
}
// carte agrandie : elle s'incline sous le doigt et un reflet de lumière glisse dessus, comme une vraie carte brillante
function tilt(card, holo) {
  if (!card || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  card.classList.add('tilt'); const sh = document.createElement('i'); sh.className = 'tilt-sh'; card.appendChild(sh);
  const move = e => { const r = card.getBoundingClientRect(); const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    card.style.setProperty('--rx', ((.5 - y) * 22).toFixed(2) + 'deg'); card.style.setProperty('--ry', ((x - .5) * 26).toFixed(2) + 'deg'); card.style.setProperty('--gx', (x * 100).toFixed(1) + '%'); card.style.setProperty('--gy', (y * 100).toFixed(1) + '%'); card.classList.add('on'); };
  const out = () => { card.classList.remove('on'); card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); };
  card.addEventListener('pointermove', move); card.addEventListener('pointerdown', move); card.addEventListener('pointerleave', out); card.addEventListener('pointerup', out); card.addEventListener('pointercancel', out);
  card.style.touchAction = 'none'; // le doigt fait tourner la carte au lieu de faire défiler la fenêtre
  if (holo) { card.classList.add('holo'); const h = document.createElement('i'); h.className = 'tilt-holo'; card.appendChild(h); }
  // inclinaison du téléphone : le reflet suit le mouvement (iPhone : autorisation demandée au premier toucher de la carte)
  if (!('DeviceOrientationEvent' in window)) return;
  let base = null;
  const gyro = e => { if (!card.isConnected) { removeEventListener('deviceorientation', gyro); return; } if (e.beta == null) return;
    if (!base) base = [e.beta, e.gamma]; const y = Math.max(-1, Math.min(1, (e.beta - base[0]) / 25)), x = Math.max(-1, Math.min(1, (e.gamma - base[1]) / 25));
    card.style.setProperty('--rx', (-y * 11).toFixed(2) + 'deg'); card.style.setProperty('--ry', (x * 13).toFixed(2) + 'deg'); card.style.setProperty('--gx', (50 + x * 50).toFixed(1) + '%'); card.style.setProperty('--gy', (50 + y * 50).toFixed(1) + '%'); card.classList.add('on'); };
  const start = () => addEventListener('deviceorientation', gyro);
  const ask = DeviceOrientationEvent.requestPermission;
  if (typeof ask !== 'function') return start();
  if (localStorage.getItem('vxGyro') === 'ok') return ask.call(DeviceOrientationEvent).then(r => r === 'granted' && start()).catch(() => {});
  card.addEventListener('pointerdown', () => ask.call(DeviceOrientationEvent).then(r => { if (r === 'granted') { localStorage.setItem('vxGyro', 'ok'); start(); } }).catch(() => {}), { once: true });
}
// versions brillantes possédées d'une carte (ouvertes en booster)
const prints = id => Object.keys(S.data.prints?.[id] || {}).filter(r => BOO.FIN(r));
function cardSheet(id, pick) { // pick = la version touchée dans Collection ({ r, art }) : la fiche montre celle-là
  const pa = +pick?.art || 0;
  const c = S.cards.get(id); const v = B.dirty?.v; const own = S.data.collection[id] || 0;
  const zones = v ? ['main', 'extra', 'side'].filter(z => z !== 'extra' || isExtra(c)).filter(z => !(z === 'main' && isExtra(c))) : [];
  const el = sheet(`<div class="card-det">${pa < 0 ? vcard(pa, 'det-vc') : pa ? `<span class="ycw det-vc"><img class="ycard in" src="/card-img/big/${pa}.jpg" alt=""></span>` : vcard(id, 'det-vc')}</div>
    <div class="gt h2 center">${esc(c?.name || cname(id))}</div>
    <div class="center sb" style="margin:6px 0">${esc(typeLine(c))}${c?.attr ? ' · ' + esc(attrFr(c)) : ''}${c?.level ? ' · Niv. ' + c.level : ''}${c?.atk != null ? ` · ATK ${c.atk}${c.def != null ? ' / DEF ' + c.def : ''}` : ''}${c?.ban != null ? ` · <b class="loss">${BAN_FR[c.ban]}</b>` : ''}${c?.price ? ` · ~${c.price} €` : ''}</div>
    ${v ? zones.map(z => `<div class="row" style="justify-content:space-between;padding:8px 2px"><b class="cz">${z === 'main' ? 'Main' : z === 'extra' ? 'Extra' : 'Side'}</b><div class="stepper"><button data-z="${z}" data-d="-1" aria-label="Retirer">−</button><b class="num" id="q-${z}">${v[z][id] || 0}</b><button data-z="${z}" data-d="1" aria-label="Ajouter">+</button></div></div>`).join('') : ''}
    <div class="row" style="justify-content:space-between;padding:8px 2px;border-top:1px solid rgba(212,166,81,.2)"><b class="cz">Je possède</b><div class="stepper"><button data-own="-1" aria-label="Un de moins">−</button><b class="num" id="own">${own}</b><button data-own="1" aria-label="Un de plus">+</button></div></div>
    ${v && prints(id).length ? `<div style="padding:8px 2px;border-top:1px solid rgba(212,166,81,.2)"><b class="cz">Version dans ce deck</b><div style="margin-top:6px">${[['', 'Normale'], ...prints(id).map(r => [r, BOO.RFR[r] || r])].map(([r, l]) => `<button class="chip ${(deckById(B.dirty.id)?.finish?.[id] || '') === r ? 'on' : ''}" data-fin="${esc(r)}">${esc(l)}</button>`).join('')}</div></div>` : ''}
    ${v && S.data.arts?.[id]?.length ? `<div style="padding:8px 2px;border-top:1px solid rgba(212,166,81,.2)"><b class="cz">Illustration dans ce deck</b><div class="art-ch">${[id, ...S.data.arts[id]].map(a => `<button class="art-o ${(deckById(B.dirty.id)?.art?.[id] || id) == a ? 'on' : ''}" data-art="${a}" aria-label="${a == id ? 'Illustration d’origine' : a < 0 ? 'Illustration étendue' : 'Illustration alternative'}">${a < 0 ? `<img data-yc="${a}" data-ys="s" src="/card-img/small/${id}.jpg" alt="">` : `<img src="/card-img/small/${a}.jpg" alt="" loading="lazy">`}</button>`).join('')}</div></div>` : ''}
    <div style="padding:8px 2px;border-top:1px solid rgba(212,166,81,.2)"><button class="lnk" data-wish style="margin-right:14px">\ue00a Je la cherche</button><button class="lnk" data-where>\ue02f Où trouver cette carte (éditions et raretés) ›</button><div id="cwhere"></div></div>
    ${v ? `<button class="pg dark md" style="margin-top:10px" data-cover>Choisir comme couverture</button>` : ''}
    <details open style="margin-top:12px"><summary class="lab" style="cursor:pointer">EFFET DE LA CARTE</summary><p class="desc">${esc(c?.desc || '')}</p></details>`);
  { const P = S.data.prints?.[id] || {}, f = d => (deckById(B.dirty?.id)?.finish?.[id]) || Object.keys(P).find(r => P[r] > 0 && ['ur', 'scr', 'fx'].includes(BOO.FIN(r))); const RKS = r => ['', 'r', 'sr', 'ur', 'scr', 'fx'].indexOf(BOO.FIN(r) || '');
    const r = pick ? (pick.r === 'alt' ? '' : pick.r) : v ? f() : Object.keys(P).filter(r => P[r] > 0 && BOO.FIN(r)).sort((a, b) => RKS(b) - RKS(a))[0]; const cd = el.querySelector('.card-det > *');
    // la fiche montre la version la plus rare (ou celle du deck), avec l'aspect de sa rareté : zone qui brille, nom en or / argent
    if (r && cd) { cd.className += BOO.lookCls(r); const nf = BOO.NAMEF(r), im = cd.querySelector('img[data-yc]'); if (nf && im && +im.dataset.yc > 0) import('./frcard.js').then(F => F.frCard(id, 'b', nf)).then(u => { im.src = u; }); }
    tilt(cd, false); }
  import('./trades.js').then(T => T.isWished(id)).then(on => { const w = el.querySelector('[data-wish]'); if (on && w) { w.classList.add('on'); w.textContent = '\ue00a Dans mes souhaits'; } }).catch(() => {});
  el.addEventListener('click', e => {
    if (e.target.closest('#cwhere a')) return closeSheet(); // le lien ouvre le booster : la fiche se ferme
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.z) { addCard(id, +b.dataset.d, b.dataset.z); const q = el.querySelector('#q-' + b.dataset.z); if (q) q.textContent = B.dirty.v[b.dataset.z][id] || 0; }
    if (b.hasAttribute('data-wish')) { wishPick(el, id, b); return; }
    if (b.dataset.wr != null) { const w = el.querySelector('[data-wish]'), r = b.dataset.wr; b.disabled = true;
      import('./trades.js').then(T => T.toggleWish(id, r !== '-', r === '-' ? '' : r)).then(() => { const on = r !== '-'; w.classList.toggle('on', on); w.textContent = on ? '\ue00a Dans mes souhaits' : '\ue00a Je la cherche'; el.querySelector('#wch')?.remove();
        toast(on ? `Ajoutée à tes souhaits (${BOO.wishLabel(r)}) : tes amis la voient` : 'Retirée de tes souhaits'); }).catch(er => { toast(er.message); b.disabled = false; }); return; }
    if (b.hasAttribute('data-where')) { b.remove(); return BOO.findVersions(id, el.querySelector('#cwhere')); }
    if (b.dataset.art) { const d = deckById(B.dirty.id); if (!d) return; d.art ||= {}; if (+b.dataset.art === id) delete d.art[id]; else d.art[id] = +b.dataset.art; save(); el.querySelectorAll('[data-art]').forEach(x => x.classList.toggle('on', x === b)); toast('Illustration choisie pour ce deck'); return; }
    if (b.dataset.fin != null) { const d = deckById(B.dirty.id); if (!d) return; d.finish ||= {}; if (b.dataset.fin) d.finish[id] = b.dataset.fin; else delete d.finish[id]; save(); el.querySelectorAll('[data-fin]').forEach(x => x.classList.toggle('on', x === b)); toast(b.dataset.fin ? 'Cette carte sera brillante dans ce deck' : 'Version normale'); return; }
    if (b.dataset.own) { const n = Math.min(BOO.MAXC, Math.max(0, (S.data.collection[id] || 0) + +b.dataset.own)); if (+b.dataset.own > 0 && n === (S.data.collection[id] || 0)) toast(`${BOO.MAXC} exemplaires au maximum par carte`); if (n) S.data.collection[id] = n; else delete S.data.collection[id]; save(); el.querySelector('#own').textContent = n; }
    if (b.hasAttribute('data-cover')) { const d = deckById(B.dirty.id); d.cover = id; save(); toast('Couverture changée'); closeSheet(); render(); }
  });
}
function saveVersion() {
  const d = deckById(B.dirty.id); const prev = curVer(d);
  const emptyPrev = !zoneCount(prev.main) && !zoneCount(prev.extra) && !zoneCount(prev.side);
  const commit = replace => {
    const v = structuredClone(B.dirty.v); v.date = Date.now();
    if (emptyPrev && d.vers.length === 1) { v.n = 1; v.changes = []; d.vers = [v]; } // une v1 vide est simplement remplie
    else if (replace) { const before = d.vers[d.vers.length - 2]; v.n = prev.n; v.changes = before ? diff(before, v) : []; d.vers[d.vers.length - 1] = v; }
    else { v.changes = diff(prev, v); v.n = d.vers.length + 1; d.vers.push(v); }
    save(); B.dirty = null; B.sealed = true; sound('badge'); toast(replace ? `Version ${v.n} mise à jour` : `Version ${v.n} enregistrée`); render(); B.sealed = false;
    import('./online.js').then(o => o.syncDecks()).catch(() => {}); // tes amis voient la nouvelle version
  };
  if (emptyPrev && d.vers.length === 1) return commit(false);
  const n = d.vers.length;
  const el = sheet(`<div class="gt h2 center" style="margin-bottom:6px">Enregistrer</div>
    <p class="sb center" style="margin:0 0 14px">${esc(changesTxt(diff(prev, B.dirty.v)))}</p>
    <div class="col"><button class="pg" data-x="new">Nouvelle version ${n + 1}</button>
    <p class="sb center" style="margin:-4px 0 8px">La version ${n} reste dans l’historique.</p>
    <button class="pg dark" data-x="rep">Remplacer la version ${n}</button>
    <p class="sb center" style="margin:-4px 0 0">L’ancienne liste est écrasée, pas de version en plus.</p></div>`);
  el.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (!b) return; closeSheet(); commit(b.dataset.x === 'rep'); });
}
function deckMenu() {
  const d = deckById(B.dirty.id);
  const el = sheet(`<div class="gt h2 center" style="margin-bottom:14px">${esc(d.name)}</div><div class="col">
    <button class="pg md" data-x="anal">Analyse du deck</button><button class="pg dark md" data-x="combo">Combos</button><button class="pg dark md" data-x="gen">Générer des cartes</button><div class="sp"></div><button class="pg dark md" data-x="ren">Renommer</button><button class="pg dark md" data-x="hist">Historique des versions</button>
    <button class="pg dark md" data-x="dup">Dupliquer</button><button class="pg dark md" data-x="exp">Exporter (.ydk / texte)</button>
    <button class="pg dark md" data-x="notes">Notes et combos</button><button class="pg dark md" data-x="arc">${d.archived ? 'Désarchiver' : 'Archiver'}</button>
    <button class="pg red md" data-x="del">Supprimer</button></div>`);
  el.addEventListener('click', async e => {
    const x = e.target.closest('[data-x]')?.dataset.x; if (!x) return;
    if (['anal', 'combo', 'gen'].includes(x)) { closeSheet(); R.deck.act[x](e, e.target.closest('[data-x]')); return; }
    if (x === 'ren') { const n = prompt('Nouveau nom', d.name); if (n?.trim()) { d.name = n.trim().slice(0, 30); save(); closeSheet(); render(); } }
    if (x === 'dup') { const c = structuredClone(d); c.id = uid(); c.name += ' (copie)'; c.vers = [Object.assign(structuredClone(curVer(d)), { n: 1, changes: [] })]; S.data.decks.push(c); save(); closeSheet(); go('#/deck/' + c.id); }
    if (x === 'arc') { d.archived = !d.archived; save(); closeSheet(); go('#/decks'); }
    if (x === 'del') { closeSheet(); if (await confirmBox(`Supprimer « ${d.name} » ? Les matchs joués avec restent dans l’historique.`, 'Supprimer', true)) { S.data.decks = S.data.decks.filter(y => y !== d); save(); go('#/decks'); } }
    if (x === 'exp') { const v = curVer(d); const ydk = '#created by Versus\n#main\n' + rep(v.main) + '#extra\n' + rep(v.extra) + '!side\n' + rep(v.side); shareText(d.name + '.ydk', ydk); }
    if (x === 'hist') { sheet(`<div class="gt h2 center" style="margin-bottom:12px">Versions</div>${[...d.vers].reverse().map(v => `<div class="pn row-p" style="display:block;margin-bottom:8px"><div class="row"><b class="cz">v${v.n}</b><span class="sb">${fmtDate(v.date)} · ${zoneCount(v.main)} cartes</span></div><div class="sb" style="margin-top:4px">${esc(v.n === 1 ? 'Première version' : changesTxt(v.changes || []))}</div></div>`).join('')}`); }
    if (x === 'notes') { const el2 = sheet(`<div class="gt h2 center" style="margin-bottom:12px">Notes</div><textarea class="inp" id="nt" style="min-height:180px" placeholder="Plan de jeu, combos, matchups…">${esc(d.notes || '')}</textarea><div class="sp"></div><button class="pg" id="ns">Enregistrer</button>`); el2.querySelector('#ns').onclick = () => { d.notes = el2.querySelector('#nt').value; save(); closeSheet(); toast('Notes enregistrées'); }; }
  });
}
const rep = z => Object.entries(z).map(([id, q]) => (id + '\n').repeat(q)).join('');
async function shareText(name, txt) {
  const file = new File([txt], name, { type: 'text/plain' });
  try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}


function collValue() { let v = 0; for (const [id, q] of Object.entries(S.data.collection)) { const p = parseFloat(S.cards.get(+id)?.price); if (p) v += p * q; } return v.toLocaleString('fr-FR', { maximumFractionDigits: v < 100 ? 2 : 0 }); }
/* ---------- Outils du deck : main de départ, probabilités, analyse ---------- */
const comb = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };
const pAtLeast1 = (N, K, n) => N ? 1 - comb(N - K, n) / comb(N, n) : 0;
function handSheet(v) {
  const pool = Object.entries(v.main).flatMap(([id, q]) => Array(q).fill(+id));
  if (pool.length < 5) return toast('Il faut au moins 5 cartes dans le Main Deck');
  let deck = [], hand = [], n = 5;
  const deal = () => { deck = [...pool]; for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; } hand = deck.splice(0, n); };
  deal();
  const el = sheet(`<div class="gt h2 center">Main de départ</div><p class="center sb" style="margin:4px 0 12px">Tirage au hasard dans ton Main Deck (${pool.length} cartes)</p>
    <div class="seg" data-seg="hn" style="margin-bottom:12px"></div><div class="hand" id="hand"></div>
    <div class="row" style="gap:10px;margin-top:14px"><button class="pg md" id="hn1" style="flex:1">Nouvelle main</button><button class="pg dark md" id="hd1" style="flex:1">Piocher +1</button></div>
    <p class="center sb" id="hrest" style="margin-top:8px"></p>`);
  const draw = () => {
    el.querySelector('[data-seg=hn]').outerHTML = seg('hn', [['5', 'Je commence (5)'], ['6', 'Second (6)']], String(n));
    el.querySelector('#hand').innerHTML = hand.map((id, i) => `<button class="hc" data-hc="${id}" style="animation-delay:${i * 60}ms">${vcard(id, 'hand-vc')}</button>`).join('');
    el.querySelector('#hrest').textContent = deck.length + ' cartes restantes dans le deck';
  };
  draw(); sound('card');
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.closest('[data-seg=hn]')) { n = +b.dataset.v; deal(); draw(); sound('card'); }
    if (b.id === 'hn1') { deal(); draw(); sound('card'); }
    if (b.id === 'hd1') { if (!deck.length) return toast('Plus de carte à piocher'); hand.push(deck.shift()); draw(); sound('card'); }
    if (b.dataset.hc) cardSheet(+b.dataset.hc);
  });
}
function analysisSheet(v) {
  const N = zoneCount(v.main); if (!N) return toast('Ton Main Deck est vide');
  const c = deckCounts(v); const lv = {}, at = {}, ex = {};
  for (const [id, q] of Object.entries(v.main)) { const k = S.cards.get(+id); if (!k) continue; if (kind(k) === 'monster') { const L = k.level || 0; lv[L] = (lv[L] || 0) + q; if (k.attr) at[k.attr] = (at[k.attr] || 0) + q; } }
  for (const [id, q] of Object.entries(v.extra)) { const k = S.cards.get(+id); const t = (k?.frameType || '').replace('_pendulum', ''); const T = { fusion: 'Fusion', synchro: 'Synchro', xyz: 'Xyz', link: 'Lien' }[t] || 'Autre'; ex[T] = (ex[T] || 0) + q; }
  const bars = (obj, lab, max) => { const m = Math.max(1, ...Object.values(obj)); return Object.entries(obj).sort((a, b) => (+a[0] || a[0]) > (+b[0] || b[0]) ? 1 : -1).map(([k, q]) => `<div class="abar"><span>${lab(k)}</span><i style="width:${q / m * 100}%"></i><b class="num">${q}</b></div>`).join('') || '<div class="sb">—</div>'; };
  const ATTR = { LIGHT: 'Lumière', DARK: 'Ténèbres', EARTH: 'Terre', WATER: 'Eau', FIRE: 'Feu', WIND: 'Vent', DIVINE: 'Divin' };
  const probs = Object.entries(v.main).sort((a, b) => b[1] - a[1] || cname(a[0]).localeCompare(cname(b[0]))).map(([id, q]) => `<div class="prow"><span class="ell grow">${esc(cname(id))} <span class="sb">×${q}</span></span><b class="num">${Math.round(pAtLeast1(N, q, 5) * 100)} %</b><b class="num dim">${Math.round(pAtLeast1(N, q, 6) * 100)} %</b></div>`).join('');
  sheet(`<div class="gt h2 center" style="margin-bottom:12px">Analyse du deck</div>
    <div class="kpis"><div class="kpi"><b class="num">${N}</b><span>Main</span></div><div class="vsep"></div><div class="kpi"><b class="num" style="color:#e0a24a">${c.monster}</b><span>Monstres</span></div><div class="vsep"></div><div class="kpi"><b class="num" style="color:#4a9ad6">${c.spell}</b><span>Magies</span></div><div class="vsep"></div><div class="kpi"><b class="num" style="color:#9a5ad6">${c.trap}</b><span>Pièges</span></div></div>
    <div class="two"><div>${sec('Niveaux des monstres')}<div class="pn">${bars(lv, k => k === '0' ? 'Lien/—' : 'Niv. ' + k)}</div>
    ${sec('Attributs')}<div class="pn">${bars(at, k => ATTR[k] || k)}</div>
    ${Object.keys(ex).length ? sec('Extra Deck') + `<div class="pn">${bars(ex, k => k)}</div>` : ''}
    </div><div>${sec('Probabilités en main')}<div class="pn"><div class="prow lab"><span class="grow">AU MOINS 1 EXEMPLAIRE</span><b>EN 1ER</b><b>EN 2ND</b></div>${probs}</div>
    <p class="sb center">Calcul sur ${N} cartes, main de 5 (en 1er) ou 6 (en 2nd).</p></div></div>`);
}

/* ---------- 11. Collection ---------- */
const C = { tab: 'shop', q: '', res: [], show: 'all', sort: 'name', lim: 60, kind: '', mine: false, arch: '', set: '', sets: null }; // lim : tuiles affichées (par 60, sinon l'iPhone manque de mémoire)
// collection : une tuile par version (normale, rare, ultra…), les versions d'une même carte côte à côte
const RRANK = { '': 0, r: 1, sr: 2, ur: 3, scr: 4, fx: 5, alt: 6 };
const RK2 = t => t.r === 'alt' ? 6 : RRANK[BOO.FIN(t.r)];
function collGrid() {
  const col = S.data.collection, P = S.data.prints || {}, T = [];
  for (const [id, q] of Object.entries(col)) {
    const pr = Object.entries(P[id] || {}).filter(([r]) => BOO.FIN(r)), shiny = pr.reduce((a, [, n]) => a + n, 0), normal = Math.max(0, q - shiny);
    if (normal) T.push({ id, r: '', n: normal }); pr.forEach(([r, n]) => T.push({ id, r, n: Math.min(n, q) }));
    (S.data.arts?.[id] || []).forEach(a => T.push({ id, r: 'alt', art: a, n: 1 })); // illustrations alternatives : une tuile chacune
  }
  const mine = C.mine && new Set(S.data.decks.filter(d => !d.archived).flatMap(d => allIds(curVer(d)).map(String)));
  const kOk = id => { const c = S.cards.get(+id); return !C.kind || (C.kind === 'extra' ? isExtra(c) : C.kind === 'monster' ? kind(c) === 'monster' && !isExtra(c) : kind(c) === C.kind); };
  const L = T.filter(t => (C.show !== 'rare' || t.r) && kOk(t.id) && (!mine || mine.has(String(t.id))) && (!C.arch || S.cards.get(+t.id)?.arch === C.arch) && (!C.set || C.sets?.[C.set]?.has(+t.id)));
  L.sort((a, b) => C.sort === 'rarity' ? (RK2(b) - RK2(a)) || cname(a.id).localeCompare(cname(b.id)) : cname(a.id).localeCompare(cname(b.id)) || (RK2(a) - RK2(b)));
  if (!L.length) return C.kind || C.mine || C.arch || C.set ? '<div class="pn empty"><b>Aucune carte avec ces filtres</b><button class="lnk" data-act="cfclr">Retirer les filtres</button></div>' : '<div class="pn empty"><b>Aucune carte rare</b>Ouvre des boosters pour trouver des cartes brillantes.</div>';
  const more = L.length - C.lim;
  return `<div class="cgrid">${L.slice(0, C.lim).map(t => { const f = BOO.FIN(t.r); return `<button class="cg${f ? ' fin-' + f : ''}${t.art ? '' : BOO.lookCls(t.r)}" data-act="ccard" data-v="${t.id}" data-r="${esc(t.r)}" data-a="${t.art || ''}" aria-label="${esc(cname(t.id))}, ${t.r ? esc(t.r === 'alt' ? (t.art < 0 ? 'illustration étendue' : 'illustration alternative') : BOO.RFR[t.r] || t.r) + ', ' : ''}${t.n}">${t.art ? (t.art < 0 ? vcard(t.art, 'grid-vc') : `<span class="ycw grid-vc"><img class="ycard in" src="/card-img/small/${t.art}.jpg" alt="" loading="lazy"></span>`) : mcard(t.id, BOO.NAMEF(t.r))}${t.art ? '' : `<span class="q">x${t.n}</span>`}${t.art ? `<span class="cg-gem" title="${t.art < 0 ? 'Illustration étendue' : 'Illustration alternative'}"><img src="/img/ui/joyau-${t.art < 0 ? 'or' : 'violet'}.webp" alt="${t.art < 0 ? 'Illustration étendue' : 'Illustration alternative'}" width="40" height="40"></span>` : t.r ? `<span class="cg-r r-${f}">${esc(BOO.RFR[t.r] || t.r)}</span>` : ''}</button>`; }).join('')}</div>${more > 0 ? `<button class="pg md dark cmore" data-act="cmore">Afficher ${Math.min(60, more)} de plus (${more} restantes)</button>` : ''}`;
}
// filtre Archétype / Édition : liste de mes cartes groupées, la plus fournie d'abord (éditions : table card_sets, une fois par visite)
async function collPick(what) {
  if (C[what]) { C[what] = ''; C.lim = 60; return render(); }
  const ids = Object.keys(S.data.collection).map(Number); let G = {};
  if (what === 'arch') { for (const id of ids) { const a = S.cards.get(id)?.arch; if (a) (G[a] ||= new Set()).add(id); } }
  else { const el0 = sheet('<div class="gt h2 center">Édition</div><p class="sb center">Recherche des éditions…</p>');
    try { if (!C.sets) { const ON = (await import('./online.js')).api, M = {}; for (let i = 0; i < ids.length; i += 200) for (const r of await ON.where(ids.slice(i, i + 200))) (M[r.set_name] ||= new Set()).add(+r.card_id); C.sets = M; } }
    catch (e) { el0.querySelector('.sb').textContent = 'Impossible de charger les éditions (connexion ?)'; return; }
    closeSheet(); G = C.sets; }
  const L = Object.entries(G).map(([k, v]) => [k, v.size]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const el = sheet(`<div class="gt h2 center">${what === 'arch' ? 'Archétype' : 'Édition'}</div><label class="search" style="margin:8px 0"><span class="sr">Filtrer</span><input id="cpq" type="search" placeholder="Filtrer…"></label>
    <div class="list cpick">${L.length ? L.map(([k, n]) => `<button class="pn row-p" data-pk="${esc(k)}"><span class="grow nm ell">${esc(k)}</span><b class="num sb">${n}</b><span class="chev2">›</span></button>`).join('') : '<p class="sb center">Aucune carte trouvée</p>'}</div>`);
  el.querySelector('#cpq')?.addEventListener('input', e => { const q = e.target.value.toLowerCase(); el.querySelectorAll('[data-pk]').forEach(b => { b.hidden = q && !b.dataset.pk.toLowerCase().includes(q); }); });
  el.addEventListener('click', e => { const b = e.target.closest('[data-pk]'); if (!b) return; C[what] = b.dataset.pk; C.lim = 60; closeSheet(); render(); });
}
// classeur en 3D (scenes/classeur.html) ou liste avec recherche et filtres : le choix est gardé
let bind3 = null; const binder = () => can3d('classeur') && S.data.settings?.collView !== 'list' && Object.keys(S.data.collection || {}).length > 0;
const FINN = { '': 0, r: 1, sr: 2, ur: 3, scr: 4, fx: 5 };
function bindCard(id, own, r) { const c = S.cards.get(+id) || {}, rar = r ?? Object.keys(S.data.prints?.[id] || {}).sort((a, b) => BOO.RK(b) - BOO.RK(a))[0] ?? ''; return { id: +id, n: c.name || cname(id), own, r: FINN[BOO.FIN(rar)] ?? 0, rk: rar, rf: rar ? BOO.RFR[rar] || rar : '', nf: BOO.NAMEF(rar) || '', l: typeLine(c) + (c.atk != null ? ` · ATK ${c.atk}${c.def != null && !/link/.test(c.frameType || '') ? ' / DEF ' + c.def : ''}` : '') }; }
async function openBinder(set) {
  const col = S.data.collection, ids = Object.keys(col).map(Number); document.body.classList.add('page3d'); const here = location.hash;
  const eds = (async () => { const O = await import('./online.js'); const names = set ? [set] : (await O.boosterApi.albums(ids)).sort((x, y) => y.owned - x.owned).slice(0, 2).map(a => a.set_name);
    return Promise.all(names.map(async n => { const rows = await O.boosterApi.cards(n), L = [...new Set(rows.map(r => +r.card_id))]; await ensure(L.slice(0, 400)).catch(() => {}); const best = Object.fromEntries(rows.map(r => [r.card_id, r.rarity])); return { name: n, cards: L.map(id => bindCard(id, col[id] || 0, col[id] ? undefined : best[id])).sort((a, b) => (b.own > 0) - (a.own > 0) || a.n.localeCompare(b.n)) }; })); })().catch(() => []);
  const [E3] = await Promise.all([Promise.race([eds, new Promise(r => setTimeout(() => r([]), set ? 9000 : 3000))]), ensure(ids).catch(() => {})]);
  if (bind3 || location.hash !== here) return; const O_ = { monster: 0, extra: 1, spell: 2, trap: 3 }, ord = id => { const c = S.cards.get(id); return isExtra(c) ? 1 : O_[kind(c)] ?? 4; };
  const all = { name: 'Toutes mes cartes', all: 1, cards: ids.sort((a, b) => ord(a) - ord(b) || cname(a).localeCompare(cname(b))).map(id => bindCard(id, col[id])) }; const sections = set ? E3 : [all, ...E3];
  if (!sections.length) { document.body.classList.remove('page3d'); toast('Impossible de charger l’édition (connexion ?)'); return history.back(); }
  const news = set ? [] : (S.data.fresh || []).filter(id => col[id]); if (!set && S.data.fresh?.length) { S.data.fresh = []; save(); }
  bind3 = scene('classeur', { sections, news }, { fail: () => { bind3 = null; document.body.classList.remove('page3d'); render(); }, go: h => go(h), list: () => { if (set) return go('#/album/' + encodeURIComponent(set)); (S.data.settings ||= {}).collView = 'list'; save(); render(); }, card: (id, r) => { B.dirty = null; cardSheet(id, { r: r || '' }); } }, { before: document.getElementById('app') });
}
const closeBinder = () => { bind3?.close(); bind3 = null; document.body.classList.remove('page3d'); };
R.classeur = { nav: 'coll', html: () => '', leave: closeBinder, mount: a => { can3d('classeur') ? openBinder(a) : history.back(); } };
R.collection = {
  nav: 'coll',
  leave: closeBinder,
  html: () => {
    if (binder()) return '';
    const col = S.data.collection; const tot = Object.values(col).reduce((a, b) => a + b, 0); const diffN = Object.keys(col).length;
    const D = S.data.decks.filter(d => !d.archived); const complete = D.filter(d => dstate(d).ok).length;
    const fan = Object.keys(col).slice(0, 3);
    return cols('coll', `<h1 class="gt h1 center" style="margin:6px 0 10px">Ma collection</h1>${can3d('classeur') && diffN ? '<button class="pg md dark" data-act="vue" style="margin:0 0 10px">\ue026 Ouvrir mon classeur 3D</button>' : ''}<a href="#/booster" class="pn row-p bst-lnk"><span class="bst-ic" aria-hidden="true"></span><span class="grow"><span class="nm" style="display:block">Ouvrir un booster</span><span class="sb" style="display:block">Éditions réelles · cartes brillantes</span></span><span class="pg sm">Ouvrir</span></a>
    <div class="row coll-lk"><a class="pn row-p" href="#/albums"><span aria-hidden="true">\ue027</span><span class="grow nm">Albums</span><span class="chev2">›</span></a><a class="pn row-p" href="#/souhaits"><span aria-hidden="true">\ue00a</span><span class="grow nm">Souhaits</span><span class="chev2">›</span></a></div>
    <div class="row" style="gap:14px;align-items:center"><div style="position:relative;width:46%;height:150px;flex:none">${(fan.length ? fan : [null, null, null]).map((id, i) => `<img src="${img(id || [46986414, 89631139, 38033121][i])}" alt="" onerror="this.src='img/hero.webp'" style="position:absolute;left:${4 + i * 20}%;top:${i === 1 ? 0 : 10}px;width:48%;aspect-ratio:59/86;object-fit:cover;border-radius:6px;transform:rotate(${(i - 1) * 9}deg);box-shadow:0 0 0 2px #b88a3a,0 10px 20px rgba(0,0,0,.7)">`).join('')}</div>
      <div class="grow cstat">${[[tot, 'cartes'], [`${collValue()} €`, 'valeur'], [`${complete}/${D.length}`, 'decks complets']].map(([n, l]) => `<div><div class="gt num">${n}</div><div class="lab">${l}</div></div>`).join('')}</div></div>
    <div class="sp"></div><label class="search"><span class="sr">Ajouter une carte</span><input id="ccs" type="search" enterkeyhint="search" placeholder="Ajouter une carte à ma collection…" value="${esc(C.q)}"></label><div id="cres"></div>`, `${sec('Mes cartes', `<span class="lab" style="order:3">${diffN}</span>`)}
      ${diffN ? `<div class="cfilt">${[['all', 'Toutes'], ['rare', 'Rares seulement']].map(([k, l]) => `<button class="chip ${C.show === k ? 'on' : ''}" data-act="cshow" data-v="${k}">${l}</button>`).join('')}<span class="cfilt-s"></span>${[['name', 'Nom'], ['rarity', 'Rareté']].map(([k, l]) => `<button class="chip ${C.sort === k ? 'on' : ''}" data-act="csort" data-v="${k}">${l}</button>`).join('')}</div>
      <details class="cfd" ${C.kind || C.mine || C.arch || C.set || C.fo ? 'open' : ''}><summary class="chip">Filtres${[C.kind, C.mine, C.arch, C.set].filter(Boolean).length ? ' · ' + [C.kind, C.mine, C.arch, C.set].filter(Boolean).length : ''} ▾</summary><div class="cfilt cfilt2">${[['', 'Tout'], ['monster', 'Monstres'], ['spell', 'Magies'], ['trap', 'Pièges'], ['extra', 'Extra']].map(([k, l]) => `<button class="chip ${C.kind === k ? 'on' : ''}" data-act="ckind" data-v="${k}">${l}</button>`).join('')}<span class="cfilt-s"></span><button class="chip ${C.mine ? 'on' : ''}" data-act="cmine" aria-pressed="${C.mine}">Mes decks</button><button class="chip ${C.arch ? 'on' : ''}" data-act="cpick" data-v="arch">${C.arch ? esc(C.arch) + ' \ue006' : 'Archétype ▾'}</button><button class="chip ${C.set ? 'on' : ''}" data-act="cpick" data-v="set">${C.set ? esc(C.set.length > 22 ? C.set.slice(0, 21) + '…' : C.set) + ' \ue006' : 'Édition ▾'}</button></div></details>${collGrid()}` : '<div class="pn empty"><b>Collection vide</b>Cherche une carte et indique combien tu en as.</div>'}`);
  },
  mount: () => {
    if (binder()) { if (!bind3) openBinder(); return; } closeBinder();
    ensure([...Object.keys(S.data.collection), ...S.data.decks.flatMap(d => allIds(curVer(d)))]).then(() => {});
    document.querySelector('#app .cfd')?.addEventListener('toggle', e => { C.fo = e.target.open; });
    const inp = document.getElementById('ccs'); if (!inp) return; let t;
    const run = async () => { C.q = inp.value; const box = document.getElementById('cres'); if (C.q.trim().length < 2) { box.innerHTML = ''; return; } box.innerHTML = '<div class="pn empty">Recherche…</div>'; try { C.res = await search(C.q); } catch (e) { box.innerHTML = '<div class="pn empty">Recherche impossible pour le moment</div>'; return; } box.innerHTML = C.res.length ? `<div class="pn res-box" style="margin-top:10px"><div class="res-scroll">${C.res.slice(0, 30).map(c => `<div class="res" data-act="card" data-v="${c.id}">${vcard(c.id, 'res-vc')}<div class="grow"><div class="n ell">${esc(c.name)}</div><div class="s ell">${esc(typeLine(c))}</div></div><button class="pg sm" data-act="ccard" data-v="${c.id}">${S.data.collection[c.id] ? 'x' + S.data.collection[c.id] : '+'}</button></div>`).join('')}</div></div>` : '<div class="pn empty">Aucune carte</div>'; };
    inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 380); });
  },
  act: {
    vue: () => { (S.data.settings ||= {}).collView = 'binder'; save(); render(); },
    tick: (e, b) => { const id = b.dataset.v; if (S.data.wishlistDone[id]) delete S.data.wishlistDone[id]; else S.data.wishlistDone[id] = 1; save(); render(); },
    cshow: (e, b) => { C.show = b.dataset.v; C.lim = 60; render(); },
    ckind: (e, b) => { C.kind = b.dataset.v; C.lim = 60; render(); },
    cmine: () => { C.mine = !C.mine; C.lim = 60; render(); },
    cfclr: () => { Object.assign(C, { kind: '', mine: false, arch: '', set: '', lim: 60 }); render(); },
    cpick: (e, b) => collPick(b.dataset.v),
    csort: (e, b) => { C.sort = b.dataset.v; C.lim = 60; render(); },
    cmore: () => { C.lim += 60; render(); },
    ccard: (e, b) => { B.dirty = null; cardSheet(+b.dataset.v, { r: b.dataset.r || '', art: b.dataset.a }); document.getElementById('sheet').addEventListener('click', () => {}, { once: true }); },
    export: () => {
      const D = S.data.decks.filter(d => !d.archived); const need = {}; D.forEach(d => { for (const [id, q] of Object.entries(needs(curVer(d)))) need[id] = Math.max(need[id] || 0, q); });
      const lines = Object.entries(need).map(([id, q]) => [id, q - (S.data.collection[id] || 0)]).filter(x => x[1] > 0).map(([id, q]) => `${q}x ${cname(id)}`);
      shareText('liste-achats-versus.txt', 'Liste d’achats Versus\n\n' + lines.join('\n'));
    }
  },
  seg: { ctab: v => { C.tab = v; render(); } }
};


/* ---------- Succès ---------- */
export const BADGES = [
  ['first', 'Premier duel', 'Joue ton premier match', D => D.matches.length >= 1],
  ['win1', 'Première victoire', 'Gagne un match', D => D.matches.some(m => m.result === 'W')],
  ['win10', 'Duelliste confirmé', '10 victoires', D => D.matches.filter(m => m.result === 'W').length >= 10],
  ['win50', 'Maître du jeu', '50 victoires', D => D.matches.filter(m => m.result === 'W').length >= 50],
  ['streak3', 'En feu', '3 victoires d’affilée', D => bestStreak(D.matches) >= 3],
  ['streak5', 'Invincible', '5 victoires d’affilée', D => bestStreak(D.matches) >= 5],
  ['sweep', 'Sans appel', 'Gagner un BO3 2–0', D => D.matches.some(m => m.bo === 3 && m.result === 'W' && m.games.length === 2)],
  ['comeback', 'Retour gagnant', 'Gagner un BO3 après avoir perdu la 1re manche', D => D.matches.some(m => m.result === 'W' && m.games[0] && !m.games[0].win)],
  ['tag', 'Esprit d’équipe', 'Jouer un match en 2v2', D => D.matches.some(m => m.format === '2v2')],
  ['decks3', 'Architecte', 'Créer 3 decks', D => D.decks.length >= 3],
  ['coll100', 'Collectionneur', '100 cartes en collection', D => Object.values(D.collection).reduce((a, b) => a + b, 0) >= 100],
  ['rivals5', 'Globe-trotter', 'Affronter 5 adversaires différents', D => new Set(D.matches.flatMap(m => m.opps.map(o => o.name))).size >= 5]
];
export function checkBadges() {
  import('./cosmetics.js').then(m => m.checkQuests()).catch(() => {});
  S.data.badges ||= {}; const got = [];
  for (const [k, t, , f] of BADGES) if (!S.data.badges[k] && f(S.data)) { S.data.badges[k] = Date.now(); got.push(t); }
  if (got.length) save();
}
/* ---------- Bilan du mois ---------- */
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
function monthHtml() {
  const now = new Date(); const y = now.getFullYear(), mo = now.getMonth();
  const inM = (m, Y, Mo) => { const d = new Date(m.date); return d.getFullYear() === Y && d.getMonth() === Mo; };
  const M = S.data.matches.filter(m => inM(m, y, mo)); const pm = mo ? [y, mo - 1] : [y - 1, 11]; const P = S.data.matches.filter(m => inM(m, ...pm));
  if (!M.length) return sec('Bilan de ' + MOIS[mo]) + '<div class="pn empty">Pas encore de match ce mois-ci.</div>';
  const st = mstats(M), ps = mstats(P); const diffR = P.length ? st.rate - ps.rate : null;
  const byDeck = {}; M.forEach(m => { const k = m.deckName || '—'; (byDeck[k] ||= []).push(m); });
  const best = Object.entries(byDeck).map(([k, l]) => [k, mstats(l)]).sort((a, b) => b[1].w - a[1].w || b[1].rate - a[1].rate)[0];
  const opp = {}; M.forEach(m => m.opps.forEach(o => { (opp[o.name] ||= { w: 0, l: 0 }); m.result === 'W' ? opp[o.name].w++ : opp[o.name].l++; }));
  const nem = Object.entries(opp).filter(o => o[1].l > o[1].w).sort((a, b) => (b[1].l - b[1].w) - (a[1].l - a[1].w))[0];
  const od = {}; M.forEach(m => m.opps.forEach(o => { if (o.deck) od[o.deck] = (od[o.deck] || 0) + 1; })); const topOd = Object.entries(od).sort((a, b) => b[1] - a[1])[0];
  return sec('Bilan de ' + MOIS[mo]) + `<div class="pn month">
    <div class="row" style="align-items:baseline;gap:10px"><span class="gt num" style="font-size:40px">${st.rate}%</span><span class="sb">de victoires · ${st.w} V – ${st.l} D</span></div>
    ${diffR != null ? `<div class="sb" style="margin:2px 0 10px">${diffR >= 0 ? '▲' : '▼'} <b class="${diffR >= 0 ? 'win' : 'loss'}">${Math.abs(diffR)} pts</b> par rapport à ${MOIS[pm[1]]}</div>` : '<div class="sp"></div>'}
    <div class="mgrid"><div><span>Meilleur deck</span><b>${esc(best[0])}</b><i>${best[1].w} victoire${best[1].w > 1 ? 's' : ''}</i></div>
    <div><span>Bête noire</span><b>${nem ? esc(nem[0]) : 'Aucune'}</b><i>${nem ? nem[1].w + ' – ' + nem[1].l : 'bravo'}</i></div>
    <div><span>Deck le plus affronté</span><b>${topOd ? esc(topOd[0]) : '—'}</b><i>${topOd ? topOd[1] + ' fois' : ''}</i></div>
    <div><span>Matchs joués</span><b class="num">${st.n}</b><i>${P.length ? P.length + ' le mois dernier' : ''}</i></div></div></div>`;
}

/* ---------- 12. Stats ---------- */
let statP = 'all';
R.stats = {
  nav: 'stats',
  html: () => {
    const now = Date.now(); const lim = { month: 30, year: 365, all: 1e6 }[statP] * 864e5;
    const M = S.data.matches.filter(m => now - m.date <= lim).sort((a, b) => a.date - b.date);
    const st = mstats(M);
    if (!M.length) return cols('stats', `<div class="row"><h1 class="gt h1 grow" style="margin:6px 0 14px">Stats</h1></div>${seg('per', [['month', 'Mois'], ['year', 'Année'], ['all', 'Tout']], statP)}<div class="sp"></div><div class="pn empty"><b>Pas encore de stats</b>Tes graphiques apparaîtront après ton premier duel.</div>`);
    // courbe : taux cumulé par mois
    const by = {}; M.forEach(m => { const d = new Date(m.date); const k = d.getFullYear() * 100 + d.getMonth(); (by[k] ||= []).push(m); });
    const keys = Object.keys(by).sort().slice(-6); const pts = keys.map(k => mstats(by[k]).rate);
    const W = 300, H = 120, xs = i => keys.length < 2 ? W / 2 : 14 + i * (W - 28) / (keys.length - 1), ys = p => H - 10 - p * (H - 26) / 100;
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${xs(i)},${ys(p)}`).join(' ');
    const MO = ['JANV', 'FÉVR', 'MARS', 'AVR', 'MAI', 'JUIN', 'JUIL', 'AOÛT', 'SEPT', 'OCT', 'NOV', 'DÉC'];
    // matchups
    const myD = [...new Set(M.map(m => m.deckName).filter(Boolean))].slice(0, 5);
    const oppD = Object.entries(M.reduce((a, m) => { m.opps.forEach(o => { if (o.deck) a[o.deck] = (a[o.deck] || 0) + 1; }); return a; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]);
    const cell = (md, od) => { const l = M.filter(m => m.deckName === md && m.opps.some(o => o.deck === od)); return l.length ? mstats(l).rate : null; };
    const games = M.flatMap(m => m.games); const g1 = games.filter(g => g.first), g2 = games.filter(g => !g.first);
    const r1 = pct(g1.filter(g => g.win).length, g1.length), r2 = pct(g2.filter(g => g.win).length, g2.length);
    const opps = Object.entries(M.reduce((a, m) => { m.opps.forEach(o => { const k = o.name || '?'; (a[k] ||= { w: 0, l: 0 }); m.result === 'W' ? a[k].w++ : a[k].l++; }); return a; }, {})).sort((a, b) => (b[1].w + b[1].l) - (a[1].w + a[1].l));
    const nemesis = [...opps].filter(o => o[1].l > o[1].w).sort((a, b) => (b[1].l - b[1].w) - (a[1].l - a[1].w))[0];
    const two = M.filter(m => m.format === '2v2'); const mates = Object.entries(two.reduce((a, m) => { const k = m.mate?.name; if (k) { (a[k] ||= []).push(m); } return a; }, {})).map(([k, l]) => [k, mstats(l)]).sort((a, b) => b[1].rate - a[1].rate);
    const gw = games.filter(g => g.win).length;
    return cols('stats', `<div class="row"><h1 class="gt h1 grow" style="margin:6px 0 14px">Stats</h1></div>${seg('per', [['month', 'Mois'], ['year', 'Année'], ['all', 'Tout']], statP)}
    <div class="kpis" style="margin-top:12px"><div class="kpi"><b class="num">${st.rate}%</b><span>Matchs</span></div><div class="vsep"></div><div class="kpi"><b class="num">${pct(gw, games.length)}%</b><span>Manches</span></div><div class="vsep"></div><div class="kpi"><b class="num">${streak(S.data.matches)}</b><span>Série</span></div><div class="vsep"></div><div class="kpi"><b class="num">${bestStreak(S.data.matches)}</b><span>Record</span></div></div>
    <div class="pn chart" style="margin-top:12px"><div class="gt h3">Victoires dans le temps</div>
      <svg viewBox="0 0 ${W} ${H + 16}" width="100%" role="img" aria-label="Taux de victoire par mois">
        <defs><linearGradient id="ar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0cf7f" stop-opacity=".35"/><stop offset="1" stop-color="#f0cf7f" stop-opacity="0"/></linearGradient></defs>
        ${[25, 50, 75].map(p => `<line x1="10" x2="${W - 10}" y1="${ys(p)}" y2="${ys(p)}" stroke="rgba(212,166,81,.15)"/><text x="2" y="${ys(p) - 3}" fill="#a99773" font-size="8">${p}%</text>`).join('')}
        ${pts.length > 1 ? `<path d="${line} L${xs(pts.length - 1)},${H - 10} L${xs(0)},${H - 10} Z" fill="url(#ar)"/><path d="${line}" fill="none" stroke="#f0cf7f" stroke-width="2.2"/>` : ''}
        ${pts.map((p, i) => `<circle cx="${xs(i)}" cy="${ys(p)}" r="${i === pts.length - 1 ? 5 : 3.5}" fill="#fff3cf" stroke="#c99540" stroke-width="2"/>${i === pts.length - 1 ? `<text x="${xs(i)}" y="${ys(p) - 10}" text-anchor="middle" fill="#fff3cf" font-size="11" font-weight="700">${p} %</text>` : ''}<text x="${xs(i)}" y="${H + 12}" text-anchor="middle" fill="#a99773" font-size="8">${MO[keys[i] % 100]}</text>`).join('')}
      </svg></div>`, `${myD.length && oppD.length ? `<div class="pn chart" style="margin-top:12px"><div class="gt h3" style="margin-bottom:8px">Matchups de mes decks</div><table class="mut-t"><tr><th></th>${oppD.map(o => `<th>${esc(o.toUpperCase().slice(0, 10))}</th>`).join('')}</tr>${myD.map(md => `<tr><td class="rl">${esc(md.toUpperCase().slice(0, 10))}</td>${oppD.map(od => { const r = cell(md, od); return `<td style="${heat(r)}">${r == null ? '·' : r + '%'}</td>`; }).join('')}</tr>`).join('')}</table></div>` : ''}
    <div class="row" style="gap:10px;margin-top:12px;align-items:stretch">${[['En commençant', r1, g1.length], ['En jouant second', r2, g2.length]].map(([l, r, n]) => `<div class="pn small grow" style="padding:14px"><div class="cz" style="font-size:10px;letter-spacing:1px;color:var(--gold2);text-transform:uppercase">${l}</div><div class="gt num" style="font-size:28px">${n ? r + ' %' : '—'}</div><div style="height:4px;border-radius:2px;background:#2a1d0e;margin:6px 0"><div style="height:100%;width:${r}%;border-radius:2px;background:linear-gradient(90deg,#c99540,#fbe7b1)"></div></div><div class="sb">${n} manche${n > 1 ? 's' : ''}</div></div>`).join('')}</div>
    ${opps.length ? `<div class="pn" style="margin-top:12px"><div class="gt h3" style="margin-bottom:6px">Adversaires</div>${opps.slice(0, 6).map(([n, s], i) => `<div class="row" style="padding:7px 0;${i ? 'border-top:1px solid rgba(212,166,81,.15)' : ''}">${medal(n, 30, toneOf(n))}<span class="grow cz" style="color:var(--cream)">${i + 1}. ${esc(n)}</span><b class="num">${s.w} – ${s.l}</b></div>`).join('')}${nemesis ? `<div class="sb" style="margin-top:8px">Bête noire : <b class="loss">${esc(nemesis[0])}</b> (${nemesis[1].w} – ${nemesis[1].l})</div>` : ''}</div>` : ''}
    ${mates.length ? `<div class="pn" style="margin-top:12px"><div class="gt h3" style="margin-bottom:6px">Coéquipiers en 2v2</div>${mates.slice(0, 4).map(([n, s]) => `<div class="row" style="padding:6px 0">${medal(n, 28, toneOf(n))}<span class="grow">${esc(n)}</span><span class="sb">${s.n} match${s.n > 1 ? 's' : ''}</span><b class="num win" style="margin-left:8px">${s.rate}%</b></div>`).join('')}</div>` : ''}${monthHtml()}`);
  },
  seg: { per: v => { statP = v; render(); } }
};

/* ---------- 13. Profil ---------- */
// ——— Palmarès ———
let palTab = '1v1';
const nk = x => (x || '').trim().toLowerCase();
const rec = () => ({ w: 0, l: 0, n: 0, ms: [] });
const add = (r, m) => { r.n++; m.result === 'W' ? r.w++ : r.l++; r.ms.push(m); return r; };
const rate = r => r.n ? Math.round(r.w / r.n * 100) : 0;
function wl(r, big) { return `<span class="wl${big ? ' big' : ''}"><b class="win">${r.w}</b><i>–</i><b class="loss">${r.l}</b></span>`; }
function rbar(r) { return `<span class="rbar" aria-hidden="true"><i style="width:${rate(r)}%"></i></span>`; }
function ring(pc, size = 112) { const R = 46, C = 2 * Math.PI * R; return `<svg class="ring" viewBox="0 0 110 110" width="${size}" height="${size}" aria-hidden="true"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1c4"/><stop offset=".5" stop-color="#e3b45a"/><stop offset="1" stop-color="#a8761f"/></linearGradient></defs><circle cx="55" cy="55" r="${R}" fill="none" stroke="rgba(212,166,81,.16)" stroke-width="9"/><circle class="rg-arc" cx="55" cy="55" r="${R}" fill="none" stroke="url(#rg)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pc / 100)}" style="--c:${C}" transform="rotate(-90 55 55)"/></svg>`; }
function group(list, keyFn, nameFn) { const g = new Map(); for (const m of list) for (const k of keyFn(m)) { if (!k) continue; const key = nk(k); if (!g.has(key)) g.set(key, Object.assign(rec(), { name: nameFn ? nameFn(m, k) : k, key })); add(g.get(key), m); } return [...g.values()].sort((a, b) => b.n - a.n || b.w - a.w); }
function palData() {
  const ms = [...S.data.matches].sort((a, b) => b.date - a.date);
  const one = ms.filter(m => m.format !== '2v2'), two = ms.filter(m => m.format === '2v2');
  return { ms, one, two, opps: group(one, m => m.opps.slice(0, 1).map(o => o.name)), teams: group(two, m => [m.mate?.name]) };
}
function recList(title, items, empty) { return sec(title) + (items.length ? `<div class="pn plist">${items.map(r => `<div class="prow2"><span class="grow ell">${esc(r.name)}</span>${wl(r)}<span class="pct num">${rate(r)}%</span></div>`).join('')}</div>` : `<div class="pn empty">${empty}</div>`); }
const deckLabel = m => m.deckName || deckById(m.deckId)?.name || 'Deck inconnu';
R.palmares = {
  nav: 'palm',
  html: () => {
    const D = palData(); const all = Object.assign(rec(), {}); D.ms.forEach(m => add(all, m));
    const cur = palTab === '2v2' ? D.two : D.one; const sub = Object.assign(rec(), {}); cur.forEach(m => add(sub, m));
    const last = D.ms.slice(0, 12).reverse();
    const hero = `<div class="pn phero enter"><div class="ring-w">${ring(rate(all))}<div class="ring-t"><b class="gt num">${all.n ? rate(all) + '%' : '—'}</b><span>victoires</span></div></div>
      <div class="grow" style="min-width:0"><div class="lab">BILAN TOTAL</div><div class="ph-wl">${wl(all, true)}</div><div class="sb num">${all.n} duel${all.n > 1 ? 's' : ''} · meilleure série ${bestStreak(D.ms)}</div>
      ${last.length ? `<div class="bars" style="height:26px;margin-top:8px">${last.map(m => `<i class="${m.result === 'W' ? '' : 'l'}" style="height:${m.result === 'W' ? 100 : 45}%"></i>`).join('')}</div>` : ''}</div></div>`;
    const tabs = `<div style="margin:14px 0 4px">${seg('pt', [['1v1', `1 contre 1 · ${D.one.length}`], ['2v2', `2 contre 2 · ${D.two.length}`]], palTab)}</div>`;
    const kp = `<div class="kpis enter" style="margin-top:10px"><div class="kpi"><b class="num win">${sub.w}</b><span>Victoires</span></div><div class="vsep"></div><div class="kpi"><b class="num loss">${sub.l}</b><span>Défaites</span></div><div class="vsep"></div><div class="kpi"><b class="num">${sub.n ? rate(sub) + ' %' : '—'}</b><span>Taux</span></div><div class="vsep"></div><div class="kpi"><b class="num">${bestStreak(cur)}</b><span>Série max</span></div></div>`;
    let body = '';
    if (palTab === '1v1') {
      const prey = [...D.opps].filter(r => r.w).sort((a, b) => b.w - a.w || rate(b) - rate(a))[0];
      const nem = [...D.opps].filter(r => r.l).sort((a, b) => b.l - a.l || rate(a) - rate(b))[0];
      body = (prey || nem ? `<div class="hl2 enter">${prey ? `<button class="pn hlc" data-act="opp" data-v="${esc(prey.key)}"><span class="lab" style="color:#9fe0a0">PROIE FAVORITE</span>${medal(prey.name, 40, 1)}<b class="nm ell">${esc(prey.name)}</b>${wl(prey)}</button>` : ''}${nem ? `<button class="pn hlc nem" data-act="opp" data-v="${esc(nem.key)}"><span class="lab" style="color:var(--ruby)">BÊTE NOIRE</span>${medal(nem.name, 40, 2)}<b class="nm ell">${esc(nem.name)}</b>${wl(nem)}</button>` : ''}</div>` : '')
        + sec('Adversaires', D.opps.length ? `<span class="lab" style="order:3">${D.opps.length}</span>` : '')
        + (D.opps.length ? `<div class="list">${D.opps.map((r, i) => `<button class="pn prow" data-act="opp" data-v="${esc(r.key)}"><span class="rk num">${i + 1}</span>${medal(r.name, 40, i % 3)}<span class="grow" style="min-width:0;text-align:left"><span class="nm ell" style="display:block">${esc(r.name)}</span><span class="sb" style="display:block">${r.n} duel${r.n > 1 ? 's' : ''} · dernier ${fmtDate(r.ms[0].date)}</span>${rbar(r)}</span><span class="pr-r">${wl(r)}<span class="pct num">${rate(r)}%</span></span></button>`).join('')}</div>` : `<div class="pn hempty"><span class="medal" style="width:44px;height:44px;font-size:20px">\ue000</span><div><b class="cz">Aucun duel en 1 contre 1</b><div class="sb">Tes adversaires apparaîtront ici avec ton bilan contre chacun.</div></div></div>`);
    } else {
      body = sec('Mes équipes', D.teams.length ? `<span class="lab" style="order:3">${D.teams.length}</span>` : '')
        + (D.teams.length ? `<div class="list">${D.teams.map((r, i) => { const top = group(r.ms, m => [deckLabel(m)])[0]; return `<button class="pn tcard" data-act="team" data-v="${esc(r.key)}"><span class="duo">${avatar(null, 46)}${medal(r.name, 46, (i + 1) % 3)}</span><span class="grow" style="min-width:0;text-align:left"><span class="nm ell" style="display:block">${esc(pseudo())} &amp; ${esc(r.name)}</span><span class="sb ell" style="display:block">${r.n} duel${r.n > 1 ? 's' : ''}${top ? ' · souvent avec ' + esc(top.name) : ''}</span>${rbar(r)}</span><span class="pr-r">${wl(r)}<span class="pct num">${rate(r)}%</span></span></button>`; }).join('')}</div>` : `<div class="pn hempty"><span class="medal" style="width:44px;height:44px;font-size:20px">\ue000</span><div><b class="cz">Aucun duel en 2 contre 2</b><div class="sb">Joue un 2 contre 2 : ton équipe apparaîtra ici avec son bilan.</div></div></div>`)
        + (D.two.length ? recList('Équipes adverses', group(D.two, m => [m.opps.map(o => o.name).filter(Boolean).join(' & ')]), '') : '');
    }
    return hdr('Palmarès', 'TOUS TES DUELS') + cols('even', hero + tabs + kp, body);
  },
  act: {
    opp: (e, b) => oppSheet(b.dataset.v), team: (e, b) => teamSheet(b.dataset.v)
  },
  mount: () => { document.querySelector('[data-seg=pt]')?.addEventListener('click', e => { const v = e.target.closest('button')?.dataset.v; if (v && v !== palTab) { palTab = v; render(); } }); }
};
function detailHead(title, r, art) { return `<div class="dh">${art}<div class="gt h2" style="margin:8px 0 2px">${title}</div><div class="ph-wl" style="justify-content:center">${wl(r, true)}</div><div class="sb num">${r.n} duel${r.n > 1 ? 's' : ''} · ${rate(r)} % de victoires</div></div>`; }
function oppSheet(key) {
  const D = palData(); const r = D.opps.find(x => x.key === key); if (!r) return;
  sheet(detailHead(esc(r.name), r, medal(r.name, 64, 2))
    + '<div class="two"><div>' + recList('Ses decks', group(r.ms, m => [m.opps[0]?.deck || 'Deck non noté']), '')
    + recList('Tes decks contre lui', group(r.ms, m => [deckLabel(m)]), '')
    + '</div><div>' + sec('Derniers duels') + `<div class="pn list">${r.ms.slice(0, 6).map(matchRow).join('')}</div></div></div>`);
}
function teamSheet(key) {
  const D = palData(); const r = D.teams.find(x => x.key === key); if (!r) return;
  sheet(detailHead(`${esc(pseudo())} &amp; ${esc(r.name)}`, r, `<span class="duo big">${avatar(null, 64)}${medal(r.name, 64, 1)}</span>`)
    + '<div class="two"><div>' + recList('Avec quels decks', group(r.ms, m => [`${deckLabel(m)} + ${m.mate?.deck || '?'}`]), '')
    + recList('Contre qui', group(r.ms, m => [m.opps.map(o => o.name).filter(Boolean).join(' & ')]), '')
    + '</div><div>' + sec('Derniers duels') + `<div class="pn list">${r.ms.slice(0, 6).map(matchRow).join('')}</div></div></div>`);
}

/* ---------- Statistiques d'un deck : tes vraies parties (les duels contre l'IA ne comptent pas) ---------- */
R.dstats = {
  nav: 'decks',
  mount: id => { const M = S.data.matches.filter(m => m.deckId === id && m.cards); const ids = [...new Set(M.flatMap(m => [...m.cards.seen, ...m.cards.hand0]).concat((S.data.simlog || []).filter(x => x.d === id).flatMap(x => x.seen)))].filter(x => !S.cards.has(+x)); if (ids.length) ensure(ids.map(Number)).then(() => location.hash === '#/dstats/' + id && render()).catch(() => {}); },
  html: id => {
    const d = deckById(id); if (!d) return hdr('Statistiques') + '<div class="pn empty">Deck introuvable</div>';
    const M = S.data.matches.filter(m => m.deckId === id).sort((a, b) => a.date - b.date), st = mstats(M);
    const G = M.flatMap(m => m.games || []), g1 = G.filter(g => g.first), g2 = G.filter(g => !g.first), gr = l => l.length ? pct(l.filter(g => g.win).length, l.length) + ' %' : '—';
    const kpi = (v, l, c = '') => `<div class="kpi"><b class="num ${c}">${v}</b><span>${l}</span></div>`;
    // decks adverses : du plus difficile au plus facile
    const opp = {}; M.forEach(m => (m.opps || []).forEach(o => { const k = (o.deck || '').trim(); if (!k) return; (opp[k] ||= []).push(m); }));
    const hard = Object.entries(opp).map(([k, l]) => [k, mstats(l)]).sort((a, b) => a[1].rate - b[1].rate || b[1].n - a[1].n).slice(0, 6);
    // cartes : seulement les duels du simulateur en ligne, où le moteur connaît ta main et tes cartes jouées
    const C = M.filter(m => m.cards), W = C.filter(m => m.result === 'W'), L = C.filter(m => m.result !== 'W');
    const freq = list => { const f = {}; list.forEach(m => new Set(m.cards.seen).forEach(x => f[x] = (f[x] || 0) + 1)); return Object.entries(f).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([x, n]) => [x, pct(n, list.length)]); };
    const row = ([x, p]) => `<div class="ds-c"><img src="${img(+x)}" alt="" loading="lazy"><span class="grow ell">${esc(cname(x))}</span><b class="num">${p} %</b></div>`;
    const h0 = C.map(m => m.cards.hand0), n0 = h0.length, avg = k => n0 ? (h0.reduce((a, h) => a + h.filter(x => kind(S.cards.get(+x)) === k).length, 0) / n0).toFixed(1).replace('.', ',') : '—';
    const of = {}; h0.forEach(h => new Set(h).forEach(x => of[x] = (of[x] || 0) + 1)); const topOpen = Object.entries(of).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([x, n]) => [x, pct(n, n0)]);
    const noCards = `<p class="sb">Joue ce deck dans le <b>simulateur en ligne</b> contre un ami : le moteur enregistre ta vraie main de départ et les cartes que tu as vues. Les duels avec tes vraies cartes ne donnent que le résultat.</p>`;
    // conseils : journal des duels du simulateur (IA comprise) ; les duels en ligne d'avant le journal comptent aussi, sans les cartes bloquées
    const log = (S.data.simlog || []).filter(x => x.d === id), has = new Set(log.map(x => x.id)), T = tips([...C.filter(m => !has.has(m.id)).map(m => ({ w: m.result === 'W' ? 1 : 0, seen: m.cards.seen.map(Number), stuck: [] })), ...log], curVer(d), c => maxCopies(S.cards.get(c)));
    const tip = (x, l1, l2) => `<div class="ds-c tip"><img src="${img(x.c)}" alt="" loading="lazy"><span class="grow"><b class="ell">${esc(cname(x.c))}</b><small>${l1}</small>${l2 ? `<i>${l2}</i>` : ''}</span></div>`;
    const tipH = sec('Conseils de Versus') + (T.n < TIP_MIN ? `<p class="sb">Encore <b>${TIP_MIN - T.n} duel${TIP_MIN - T.n > 1 ? 's' : ''}</b> avec ce deck pour débloquer tes conseils. Les duels contre l’IA comptent ici, pas dans tes statistiques.</p>`
      : `${T.good.length ? `<div class="lab" style="margin:0 0 6px">ELLES T’AIDENT À GAGNER</div><div class="ds-l">${T.good.map(x => tip(x, `${x.w} victoire${x.w > 1 ? 's' : ''} sur ${x.n} duels quand tu l’as eue`, x.more ? 'Essaie d’en ajouter une.' : '')).join('')}</div>` : ''}${T.bad.length ? `<div class="lab" style="margin:12px 0 6px">ELLES RESTENT BLOQUÉES EN MAIN</div><div class="ds-l">${T.bad.map(x => tip(x, `Pas jouée ${x.k} fois sur ${x.n}`, x.less ? 'Essaie d’en enlever une.' : 'Elle est peut-être difficile à jouer dans ce deck.')).join('')}</div>` : ''}${T.good.length || T.bad.length ? '' : '<p class="sb">Rien ne ressort encore : ton deck est régulier. Continue à jouer.</p>'}
      <p class="sb" style="margin:8px 0 0">Tendance sur ${T.n} duels (${Math.round(T.avg * 100)} % de victoires, IA comprise). Plus tu joues, plus c’est fiable.</p>`);
    return hdr(d.name, 'STATISTIQUES') + cols('even', `<div class="pn ds-k"><div class="kpis">${kpi(st.n, 'Parties')}<div class="vsep"></div>${kpi(st.w, 'Victoires', 'win')}<div class="vsep"></div>${kpi(st.l, 'Défaites', 'loss')}<div class="vsep"></div>${kpi(st.n ? st.rate + ' %' : '—', 'Taux')}</div>
      <div class="ds-two"><div><span class="lab">EN PREMIER</span><b class="num">${gr(g1)}</b><small>${g1.length} manche${g1.length > 1 ? 's' : ''}</small></div><div><span class="lab">EN SECOND</span><b class="num">${gr(g2)}</b><small>${g2.length} manche${g2.length > 1 ? 's' : ''}</small></div></div></div>
      ${sec('Decks adverses les plus difficiles')}${hard.length ? `<div class="list">${hard.map(([k, s]) => `<div class="pn row-p"><div class="grow"><div class="nm" style="font-size:14px">${esc(k)}</div><div class="sb num">${s.w} V – ${s.l} D · ${s.n} partie${s.n > 1 ? 's' : ''}</div></div><b class="num ${s.rate < 50 ? 'loss' : 'win'}">${s.rate} %</b></div>`).join('')}</div>` : '<p class="sb">Note le deck de ton adversaire à la fin d’un duel pour voir tes adversaires les plus difficiles.</p>'}`,
      `${tipH}${sec('Cartes dans tes victoires')}${W.length ? `<div class="ds-l">${freq(W).map(row).join('')}</div>` : C.length ? '<p class="sb">Pas encore de victoire enregistrée par le simulateur.</p>' : noCards}
      ${sec('Cartes dans tes défaites')}${L.length ? `<div class="ds-l">${freq(L).map(row).join('')}</div>` : C.length ? '<p class="sb">Pas encore de défaite enregistrée par le simulateur.</p>' : ''}
      ${sec('Main de départ')}${n0 ? `<div class="pn ds-k"><div class="kpis">${kpi(avg('monster'), 'Monstres')}<div class="vsep"></div>${kpi(avg('spell'), 'Magies')}<div class="vsep"></div>${kpi(avg('trap'), 'Pièges')}</div><p class="sb center" style="margin:6px 0 0">Moyenne sur ${n0} main${n0 > 1 ? 's' : ''} de départ</p></div><div class="ds-l" style="margin-top:8px">${topOpen.map(row).join('')}</div>` : C.length ? '' : '<p class="sb">Disponible après un duel dans le simulateur en ligne.</p>'}`);
  }
};

R.dmiss = { nav: 'decks', html: id => BOO.missingHtml(hdr, deckById(id)), mount: id => BOO.missingMount(deckById(id)) };
R.albums = { nav: 'coll', html: () => BOO.albumsHtml(hdr), mount: () => BOO.albumsMount() };
R.album = { nav: 'coll', html: set => BOO.albumHtml(hdr, set || ''), mount: set => BOO.albumMount(set || '') };
R.ogors = { nav: 'coll', html: () => OGR.page.html(hdr), mount: () => OGR.page.mount() };
R.booster = {
  nav: 'coll',
  html: () => BOO.pageHtml(hdr),
  mount: () => BOO.pageMount()
};

R.cosmetiques = {
  nav: 'home',
  html: () => COS.pageHtml(hdr, avatar0(null, 64)),
  mount: () => COS.pageMount(render)
};

R.quetes = {
  nav: 'home',
  html: () => COS.questsHtml(hdr, avatar0(null, 52)),
  mount: () => OGR.weekMount()
};

R.profile = {
  nav: 'home',
  html: () => { const st = mstats(S.data.matches);
    return hdr('Mon profil', 'SUR CE TÉLÉPHONE', 'back', `<a href="#/settings" class="ib gear" aria-label="Réglages">${ICON.gear}</a>`) + cols('prof', `<div class="pn pid enter"${COS.equipped('banner') ? ` data-bn="${COS.equipped('banner')}"` : ''}>
      <a href="#/avatar" class="pid-av" aria-label="Changer d’avatar">${avatar(null, 88)}</a>
      <div class="gt pid-nm ell">${esc(pseudo())}${COS.badgeImg(COS.equipped('badge'))}</div>${COS.myTitle() ? `<div class="pid-ti">${esc(COS.myTitle())}</div>` : ''}<div class="sb">Duelliste depuis ${new Date(S.data.created).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</div>
      <div class="row pid-act"><button class="chip" data-act="ps">Modifier le pseudo</button><a class="chip" href="#/avatar">Changer d’avatar</a></div>
      <div class="kpis pid-k"><div class="kpi"><b class="num">${st.n}</b><span>Duels</span></div><div class="vsep"></div><div class="kpi"><b class="num">${st.rate} %</b><span>Victoires</span></div><div class="vsep"></div><div class="kpi"><b class="num">${streak(S.data.matches)}</b><span>Série</span></div><div class="vsep"></div><div class="kpi"><b class="num">${S.data.decks.length}</b><span>Decks</span></div></div></div>${sec('Ma vitrine', '<span class="lab" style="order:3">VUE PAR TES AMIS</span>')}${VIT.html(null, true)}`,
    `<a href="#/cosmetiques" class="pn pcos enter"><span class="pcos-gl" aria-hidden="true"></span><span class="pcos-sl" aria-hidden="true"></span><span class="grow"><span class="lab" style="color:var(--gold2)">COLLECTION</span><span class="gt pcos-t">Mes cosmétiques</span><span class="sb">${COS.summary()}</span></span><span class="pg sm">Ouvrir</span></a>
    <a href="#/ogors" class="pn row-p pq enter"><span class="pal-ic" aria-hidden="true">${OGR.ogi()}</span><span class="grow"><span class="nm" style="display:block">Mes Ogors</span><span class="sb" style="display:block"><b class="num" data-ogbal>${OGR.show(OGR.OG.bal)}</b> Ogors · 1 booster = ${OGR.fmt(OGR.PRICE)} · historique</span></span><span class="chev2">›</span></a>
    <a href="#/quetes" class="pn row-p pq enter"><span class="pal-ic" aria-hidden="true">\ue00f</span><span class="grow"><span class="nm" style="display:block">Quêtes</span><span class="sb" style="display:block">${COS.questLine()}</span></span><span class="chev2">›</span></a>
    ${sec('Social')}<div class="list duo-l">${[['#/compte', 'Mon compte en ligne', 'Pseudo et mot de passe, sans e-mail', 'C'], ['#/amis', 'Mes amis', 'Ajoute tes amis par pseudo', 'A'], ['#/salle', 'Salle de duel', 'Duel en direct, 1 contre 1 ou 2 contre 2', 'S']].map(([h, t, s, l], i) => `<a class="pn row-p" href="${h}">${medal(l, 32, i + 1)}<div class="grow"><div class="nm" style="font-size:14px">${t}</div><div class="sb">${s}</div></div><span class="chev2">›</span></a>`).join('')}<a class="pn row-p" href="#/equipes">${medal('E', 32, 0)}<div class="grow"><div class="nm" style="font-size:14px">Mes équipes</div><div class="sb">Ton duo pour les 2 contre 2, invitations</div></div><span class="chev2">›</span></a></div>`); },
  act: {
    ps: () => { const el = sheet(`<div class="gt h2 center" style="margin-bottom:12px">Ton pseudo</div><input class="inp" id="np" maxlength="20" value="${esc(S.data.profile.pseudo)}"><div class="sp"></div><button class="pg" id="ok">Enregistrer</button>`); el.querySelector('#ok').onclick = () => { const v = el.querySelector('#np').value.trim(); if (v.length < 3) return toast('3 caractères minimum'); S.data.profile.pseudo = v; save(); closeSheet(); render(); }; },
    soon: () => toast('Les comptes en ligne arrivent dans la prochaine version'),
  }
};

/* ---------- 17. Avatar ---------- */
let avDraft = null;
R.avatar = {
  html: () => { avDraft ||= structuredClone(S.data.profile.avatar); const a = avDraft;
    return hdr('Ton avatar', 'CHOISIS TON VISAGE DE DUELLISTE') + cols('foot', `<div class="center">${avatar(a, 104)}<div class="nm" style="font-size:16px;margin-top:8px">${esc(pseudo())}</div></div>`, `${sec('Portraits de duellistes')}<div class="avgrid">${PORTRAITS.map(p => `<button class="avb ${a.kind === 'portrait' && a.id === p[0] ? 'on' : ''}" data-act="pick" data-k="portrait" data-v="${p[0]}"><span class="c"><img src="${p[2]}" alt=""></span>${p[1]}</button>`).join('')}
      <label class="avb ${a.kind === 'photo' ? 'on' : ''}" style="cursor:pointer"><span class="c" style="border:1.5px dashed #b88a3a;color:var(--gold)">${a.kind === 'photo' && a.data ? `<img src="${a.data}" alt="">` : '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>'}</span>Ma photo<input type="file" accept="image/*" id="ph" class="sr"></label></div>
    ${sec('Emblèmes')}<div class="avgrid">${Object.entries(EMBLEMS).map(([k, e]) => `<button class="avb ${a.kind === 'emblem' && a.id === k ? 'on' : ''}" data-act="pick" data-k="emblem" data-v="${k}"><span class="c" style="background:radial-gradient(circle at 40% 30%,${e[2]})">${emblemSvg(k, 36)}</span>${e[0]}</button>`).join('')}</div>`, `${sec('Contour')}<div class="rings">${RINGS.map((c, i) => `<button class="${(a.ring || 0) === i ? 'on' : ''}" style="background:radial-gradient(circle at 35% 30%,#fff,${c} 45%,#2a1d0e)" data-act="ring" data-v="${i}" aria-label="Contour ${i + 1}"></button>`).join('')}</div>
    <div class="sp"></div><button class="pg" data-act="ok">Valider mon avatar</button>`); },
  mount: () => {
    OGR.refreshBal(); VIT.mount();
    document.getElementById('ph').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      const bmp = await createImageBitmap(f); const s = Math.min(bmp.width, bmp.height); const cv = document.createElement('canvas'); cv.width = cv.height = 240;
      cv.getContext('2d').drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, 240, 240);
      avDraft = { kind: 'photo', data: cv.toDataURL('image/webp', .85), ring: avDraft.ring }; render();
    });
  },
  act: {
    pick: (e, b) => { avDraft = { kind: b.dataset.k, id: b.dataset.v, ring: avDraft.ring }; render(); },
    ring: (e, b) => { avDraft.ring = +b.dataset.v; render(); },
    ok: () => { S.data.profile.avatar = avDraft; avDraft = null; save(); toast('Avatar enregistré'); import('./online.js').then(o => o.syncAvatar()); history.back(); }
  },
  leave: () => { avDraft = null; }
};

/* ---------- Réglages ---------- */
// Réglages : masquer le contenu de certains decks (tes amis voient le nom, l'illustration et le nombre de cartes, pas les cartes)
let hideT = 0;
const HOPEN = { v: false }; // la section reste ouverte quand on touche un interrupteur (la page est redessinée)
function hideBox() {
  const D = S.data.decks.filter(d => !d.archived); const n = D.filter(d => d.hidden).length;
  const tg = (v, on, lab) => `<button class="tgl ${on ? 'on' : ''}" data-act="hide" data-v="${esc(v)}" role="switch" aria-checked="${!!on}" aria-label="${esc(lab)}"><i></i></button>`;
  return `<details class="pn form fold" ${HOPEN.v ? 'open' : ''}><summary><span class="gt h3">Masquer mes decks</span><span class="sb">${n ? n + ' masqué' + (n > 1 ? 's' : '') : 'aucun masqué'}</span></summary><div class="row" style="gap:12px"><div class="grow"><p class="sb" style="margin:4px 0 0">Tes amis voient toujours le nom de chaque deck, mais pas les cartes d’un deck masqué. Ils peuvent te demander l’accès : tu acceptes ou tu refuses. Un deck masqué n’est jamais joué par l’IA chez tes amis.</p></div></div>
    ${D.length ? `<div class="row hide-all"><span class="grow sb" id="hidn">${n ? n + ' masqué' + (n > 1 ? 's' : '') : 'aucun masqué'}</span><span class="sb">Tout masquer</span>${tg('*', D.every(d => d.hidden), 'Masquer tous mes decks')}</div>
    <div class="hide-list">${D.map(d => `<div class="row hide-it"><span class="grow nm ell">${esc(d.name)}</span>${tg(d.id, d.hidden, 'Masquer le deck ' + d.name)}</div>`).join('')}</div>` : '<p class="sb">Tu n’as pas encore de deck.</p>'}</details>`;
}
// « Je la cherche » : choisir la rareté voulue (n'importe laquelle, un minimum, ou une rareté précise de cette carte)
async function wishPick(el, id, btn) {
  let box = el.querySelector('#wch'); if (box) { box.remove(); return; }
  btn.insertAdjacentHTML('afterend', '<div id="wch" class="wch"><p class="sb">Quelle version cherches-tu ?</p><div class="wch-o"></div></div>'); box = el.querySelector('#wch');
  const T = await import('./trades.js'), cur = await T.wishOf(id);
  let exact = []; try { exact = [...new Set((await (await import('./online.js')).boosterApi.where([id])).map(r => r.rarity))].filter(r => r && r !== 'Common').sort((a, b) => ['', 'r', 'sr', 'ur', 'scr', 'fx'].indexOf(BOO.FIN(b)) - ['', 'r', 'sr', 'ur', 'scr', 'fx'].indexOf(BOO.FIN(a))); } catch (e) {}
  const opt = (v, l) => `<button class="chip ${cur && cur.rarity === v ? 'on' : ''}" data-wr="${esc(v)}">${esc(l)}</button>`;
  box.querySelector('.wch-o').innerHTML = [['', 'N’importe laquelle'], ['>sr', 'Super Rare ou plus'], ['>ur', 'Ultra Rare ou plus'], ['>scr', 'Secret Rare ou plus'], ['>fx', 'Très rare'], ...exact.map(r => [r, BOO.RFR[r] || r])].map(([v, l]) => opt(v, l)).join('')
    + (cur ? '<button class="lnk danger" data-wr="-">Retirer de mes souhaits</button>' : '');
}
// Réglages > Notifications : échanges reçus et défi du jour, par téléphone
async function notifMount() {
  const el = document.getElementById('notif'); if (!el) return; const P = await import('./push.js'), st = P.pushState();
  const say = h => { el.innerHTML = '<div class="gt h3">\ue01a Notifications</div>' + h; };
  if (st === 'install') return say('<p class="sb">Sur iPhone, ajoute d’abord Versus à l’écran d’accueil (Partager › « Sur l’écran d’accueil »), puis ouvre l’appli depuis son icône pour activer les notifications.</p>');
  if (st === 'none') return say('<p class="sb">Ce navigateur ne permet pas les notifications.</p>');
  if (st === 'denied') return say('<p class="sb">Les notifications sont bloquées pour Versus : autorise-les dans les réglages du téléphone.</p>');
  const info = await P.pushInfo();
  const tg = (k, l, on) => `<button class="chip ${on ? 'on' : ''}" data-nt="${k}" aria-pressed="${on}">${l}</button>`;
  if (!info) say('<p class="sb">Reçois une notification quand un ami te propose un échange, et chaque jour pour le nouveau défi.</p><button class="pg md" id="nton">Activer les notifications</button>');
  else say(`<p class="sb">Activées sur ce téléphone.</p><div style="margin:6px 0 10px">${tg('trades', '\ue012 Échanges et cartes trouvées', info.trades)}${tg('daily', '\ue00b Défi du jour', info.daily)}</div><button class="lnk danger" id="ntoff">Couper sur ce téléphone</button>`);
  el.onclick = async e => { const b = e.target.closest('button'); if (!b) return; b.disabled = true;
    try { if (b.id === 'nton') { await P.pushOn(); toast('Notifications activées'); }
      else if (b.id === 'ntoff') await P.pushOff();
      else if (b.dataset.nt) { const cur = await P.pushInfo() || { trades: true, daily: true }; cur[b.dataset.nt] = !cur[b.dataset.nt]; await P.pushSet(cur); }
      notifMount(); } catch (er) { toast(er.message); b.disabled = false; } };
}
R.settings = {
  html: () => hdr('Réglages') + cols('even', `<a class="pn form arow" href="#/audio" style="padding:16px 20px;margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;text-decoration:none;color:inherit"><div><div class="gt h3">\ue030 Paramètres audio</div><div class="sb">${prefs().on.master ? 'Son activé' : 'Son coupé'} · musique, bruitages, volumes</div></div><span class="gt" aria-hidden="true">›</span></a><button class="pn row-p" data-act="intro" style="width:100%;text-align:left;margin-bottom:14px"><div class="grow"><div class="nm" style="font-size:14px">Écran « C’est l’heure du duel »</div><div class="sb">Afficher à chaque entrée dans Yu-Gi-Oh!</div></div><span class="chk ${P().showIntro ? 'on' : ''}">${P().showIntro ? '\ue007' : ''}</span></button><details class="pn form fold" style="padding:16px 20px"><summary><span class="gt h3">Sauvegarde</span><span class="sb">Exporter · importer</span></summary><p class="sb">Tes données sont sur ce téléphone. Exporte une sauvegarde de temps en temps (fichier à garder dans tes fichiers ou ton cloud).</p>
      <div class="col"><button class="pg md" data-act="exp">Exporter une sauvegarde</button><label class="pg dark md" style="cursor:pointer">Importer une sauvegarde<input type="file" accept=".json,application/json" id="imp" class="sr"></label></div></details>`, `${hideBox()}
    <div class="sp"></div><div class="pn form" style="padding:16px 20px"><div class="gt h3">\ue010 Qualité des images 3D</div><p class="sb" style="margin:2px 0 10px">Élevée : plus net. Normale : conseillée. Légère : écrans d’avant, pour économiser la batterie ou si ça saccade.</p>${seg('gfx', [['high', 'Élevée'], ['normal', 'Normale'], ['low', 'Légère']], S.data.settings?.gfx || 'normal')}</div><div class="sp"></div><div class="pn form" style="padding:16px 20px"><div class="gt h3">Plateau de duel</div><p class="sb" style="margin:2px 0 10px">Tu peux aussi le changer pendant un duel, dans le menu. En ligne, chacun voit le sien.</p>${seg('spl', [['classique', 'Classique'], ['volcan', 'Volcan'], ['nature', 'Nature']], S.data.settings?.plateau || 'classique')}</div><div class="sp"></div><div class="pn" id="notif"><div class="gt h3">\ue01a Notifications</div><p class="sb">Chargement…</p></div><div class="sp"></div><div class="pn"><div class="gt h3">À propos</div><p class="sb">Versus 1.0 · données de cartes : YGOPRODeck (noms français non officiels). Appli non affiliée à Konami. Braises des décors : Khronos Group, PotOfCoals (CC BY 4.0). Dragon du plateau : Stanford 3D Scanning Repository. Emblèmes des blasons d’après game-icons.net (Lorc, Delapouite et contributeurs, licence CC BY 3.0).</p>
      <p class="sb">${S.data.decks.length} decks · ${S.data.matches.length} matchs · ${Object.keys(S.data.collection).length} cartes en collection</p></div>
    <div class="sp"></div><button class="pg red md" data-act="reset">Tout effacer</button>`),
  mount: () => { notifMount(); const hd = document.querySelector('#app .hide-all, #app .hide-list')?.closest('details'); if (hd) hd.addEventListener('toggle', () => { HOPEN.v = hd.open; }); document.getElementById('imp').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const d = JSON.parse(await f.text()); if (!d || !Array.isArray(d.decks) || !Array.isArray(d.matches)) throw 0;
      if (!(await confirmBox('Remplacer toutes les données de ce téléphone par cette sauvegarde ?', 'Remplacer', true))) return;
      S.data = Object.assign(S.data, d); save(); toast('Sauvegarde importée'); render(); } catch (err) { toast('Fichier de sauvegarde invalide'); }
  }); },
  seg: { gfx: v => { S.data.settings ||= {}; S.data.settings.gfx = v; save(); render(); }, spl: v => { (S.data.settings ||= {}).plateau = v; save(); render(); } },
  act: {
    intro: () => { P().showIntro = !P().showIntro; save(); render(); },
    hide: (e, b) => { const all = b.dataset.v === '*'; const D = S.data.decks.filter(d => !d.archived); if (all) { const on = !D.every(d => d.hidden); D.forEach(d => { d.hidden = on; }); } else { const d = S.data.decks.find(x => x.id === b.dataset.v); if (d) d.hidden = !d.hidden; }
      save(); document.querySelectorAll('[data-act=hide]').forEach(t => { const d = S.data.decks.find(x => x.id === t.dataset.v); const on = t.dataset.v === '*' ? D.length && D.every(x => x.hidden) : !!d?.hidden; t.classList.toggle('on', !!on); t.setAttribute('aria-checked', !!on); });
      const n = D.filter(d => d.hidden).length; const s2 = document.getElementById('hidn'); if (s2) s2.textContent = n ? n + ' masqué' + (n > 1 ? 's' : '') : 'aucun masqué';
      clearTimeout(hideT); hideT = setTimeout(() => import('./online.js').then(o => o.syncDecks()).catch(() => {}), 900); },
    exp: () => shareText(`versus-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(S.data)),
    reset: async () => { if (await confirmBox('Effacer tous tes decks, matchs et ta collection ? C’est définitif.', 'Tout effacer', true)) { await resetAll(); toast('Données effacées'); go('#/'); } }
  }
};

/* ---------- Paramètres audio ---------- */
let demo = false;
const AUD_SAMPLE = { ui: 'ui_click_main', cards: 'card_draw', combat: 'atk_clash', effects: 'act_spell', summons: 'sum_synchro', transitions: 'duel_start', endings: 'victory' };
const VOLS = [['master', 'Volume général'], ['ui', 'Volume de l’interface'], ['sfx', 'Volume des effets de jeu'], ['music', 'Volume de la musique']];
R.audio = {
  html: () => { const a = prefs(); const tg = (k, on) => `<button class="tgl ${on ? 'on' : ''}" data-tg="${k}" role="switch" aria-checked="${on}" aria-label="${esc(k === 'master' ? 'Audio général' : k === 'musicOld' ? 'Ancienne bande-son' : CATS[k].label)}"><i></i></button>`;
    return hdr('Paramètres audio', 'TON EXPÉRIENCE SONORE') + cols('even', `<div class="pn form aud-main ${a.on.master ? '' : 'off'}"><div class="row" style="justify-content:space-between;gap:12px"><div><div class="gt h3">Audio général</div><div class="sb">Active ou coupe tous les sons de Versus</div></div>${tg('master', a.on.master)}</div></div>
    <div class="lab" style="margin:18px 4px 8px">CATÉGORIES</div>
    <div class="pn form aud-list ${a.on.master ? '' : 'dim'}">${Object.entries(CATS).map(([k, c]) => `<div class="aud-row"><div class="grow" style="min-width:0"><b>${esc(c.label)}</b><small>${esc(c.sub)}</small></div>${k === 'music' ? `<button class="aud-try" data-mus aria-label="Écouter la musique de duel">${demo ? '■' : '\ue00e'}</button>` : `<button class="aud-try" data-try="${k}" data-sfx="none" aria-label="Écouter un exemple : ${esc(c.label)}">\ue00e</button>`}${tg(k, a.on[k])}</div>${k === 'music' ? `<div class="aud-row"><div class="grow" style="min-width:0"><b>Ancienne bande-son</b><small>Remet la musique de duel et tous les sons d’avant</small></div>${tg('musicOld', a.on.musicOld)}</div>` : ''}`).join('')}</div>`, `<div class="lab" style="margin:18px 4px 8px">VOLUMES</div>
    <div class="pn form aud-list ${a.on.master ? '' : 'dim'}">${VOLS.map(([k, l]) => `<label class="aud-vol"><span><b>${l}</b><em class="num" id="vv-${k}">${Math.round(a.vol[k] * 100)} %</em></span><input type="range" min="0" max="100" step="1" value="${Math.round(a.vol[k] * 100)}" data-vol="${k}" aria-label="${l}"></label>`).join('')}</div>
    <p class="sb center" style="margin:14px 8px 0">Tes réglages sont enregistrés automatiquement${S.data.profile?.pseudo ? ' et suivent ton compte en ligne' : ''}.</p>
    <button class="pg dark md" data-reset-audio style="margin-top:14px">Réinitialiser les paramètres audio</button>`); },
  leave: () => { demo = false; }, // l'écran suivant remet sa propre musique
  mount: () => {
    const el = document.getElementById('app');
    el.querySelectorAll('[data-tg]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.tg; const v = !prefs().on[k]; setPref('on', k, v); b.classList.toggle('on', v); b.setAttribute('aria-checked', v);
      if (k === 'master') { el.querySelector('.aud-main').classList.toggle('off', !v); el.querySelectorAll('.aud-list').forEach(x => x.classList.toggle('dim', !v)); } }));
    el.querySelectorAll('[data-try]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.try; if (!prefs().on[k] || !prefs().on.master) return toast('Cette catégorie est désactivée'); play(AUD_SAMPLE[k]); }));
    el.querySelector('[data-mus]')?.addEventListener('click', e => { const b = e.currentTarget; if (demo) { playMusic('menu'); demo = false; b.textContent = '\ue00e'; } else { if (!prefs().on.music || !prefs().on.master) return toast('La musique est désactivée'); playMusic('calm'); demo = true; b.textContent = '■'; } });
    el.querySelectorAll('[data-vol]').forEach(r => { r.addEventListener('input', () => { setPref('vol', r.dataset.vol, r.value / 100); document.getElementById('vv-' + r.dataset.vol).textContent = r.value + ' %'; });
      r.addEventListener('change', () => { const k = r.dataset.vol; if (k === 'ui') play('ui_click_main'); else if (k === 'sfx' || k === 'master') play('card_draw'); }); });
    el.querySelector('[data-reset-audio]').addEventListener('click', async () => { if (await confirmBox('Remettre tous les réglages audio par défaut ?', 'Réinitialiser')) { resetPrefs(); render(); toast('Réglages audio réinitialisés'); } });
  }
};
export let render = () => {};
export function setRender(fn) { render = fn; }
