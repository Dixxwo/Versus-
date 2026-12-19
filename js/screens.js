// Écrans Versus
import { S, esc, save, toast, sheet, closeSheet, confirmBox, uid, pct, fmtDate, resetAll } from './core.js';
import { search, ensure, img, cname, typeLine, attrFr, isExtra, kind, KIND_FR, BAN_FR, maxCopies } from './cards.js';
import { ICON, hdr, sec, nav, seg, avatar, medal, toneOf, PORTRAITS, EMBLEMS, emblemSvg, RINGS, curVer, deckCounts, allIds, needs, missing, deckIssues, diff, changesTxt, coverOf, vcard, mcard, deckCardHtml, mstats, streak, bestStreak, deckById, heat, zoneCount } from './ui.js';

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
    <img class="logo" src="img/logo.webp" alt="">
    <h1 class="gt tt">VERSUS</h1><div class="tag">LE DUEL DES DESTINS</div>
    <button class="pg go" data-act="enter">Touche pour entrer</button>
    <div class="ver">VERSION 1.0 · PRÊT HORS LIGNE</div></div>`,
  act: { enter: () => go(!S.data.onboarded ? '#/welcome' : '#/hub') }
};

/* ---------- 2. Bienvenue ---------- */
const ONB = [
  ['Note chaque duel', 'Victoire ou défaite, avec qui, contre quel deck : trois touches et c’est enregistré. Tes stats se construisent toutes seules.', 'img/onb.webp'],
  ['Construis tes decks', 'Cherche n’importe quelle carte en français ou en anglais. Versus vérifie la banlist et garde chaque version.', 'img/fan.webp'],
  ['Gère tes points de vie', 'Un pavé pour taper le montant exact, pile ou face, dé, historique : tout le duel au même endroit.', 'img/arena_card.webp']
];
let onbI = 0;
R.welcome = {
  html: () => { const s = ONB[onbI]; return `<div class="row" style="justify-content:space-between;padding:6px 8px"><span class="lab">◆ ÉTAPE ${onbI + 1} SUR 3</span><button class="lnk" style="text-decoration:none;font:700 11px Cinzel,serif;letter-spacing:2px" data-act="skip">PASSER</button></div>
    <div class="onbw enter"><img class="onb-art" src="${s[2]}" alt="" style="max-height:38dvh;object-fit:contain">${onbI === 0 ? '<span class="pill">🏆 Victoire 2–1</span>' : ''}</div>
    <div class="pn text enter" style="margin-top:18px;text-align:center;padding:26px 22px">
      <h2 class="gt h1" style="font-size:28px;margin:0 0 12px">${s[0]}</h2><p style="margin:0;color:#e6dcc6">${s[1]}</p>
      <div class="dots">${ONB.map((_, i) => `<i class="${i === onbI ? 'on' : ''}"></i>`).join('')}</div>
      <button class="pg" style="max-width:240px;margin:0 auto;height:48px" data-act="next">${onbI < 2 ? 'Suivant ›' : 'Commencer'}</button></div>`; },
  act: { next: () => { if (onbI < 2) { onbI++; render(); } else go('#/account'); }, skip: () => go('#/account') }
};

/* ---------- 3. Compte ---------- */
R.account = {
  html: () => `<div class="center" style="padding-top:14px"><img src="img/logo.webp" alt="" style="width:92px;animation:glow 3s infinite"><h1 class="gt h1" style="margin:8px 0 6px">Rejoins l’arène</h1>
    <p class="mut" style="margin:0 0 18px">Crée ton profil de duelliste</p></div>
    <div class="pn form" style="padding:20px">
      <label class="fld"><span>Ton pseudo</span><input class="inp" id="ps" maxlength="20" placeholder="Ton nom de duelliste" value="${esc(S.data.profile.pseudo)}" autocomplete="nickname"></label>
      <p class="sb" style="margin:0">Les comptes en ligne (amis, équipes, salles de duel) arrivent très bientôt. En attendant, tout est enregistré sur ce téléphone.</p>
    </div>
    <div class="sp"></div>
    <button class="pg" data-act="ok">Continuer sans compte</button>
    <p class="center sb" style="margin-top:14px">Accès complet · tes données restent sur ce téléphone</p>`,
  act: {
    ok: () => {
      const p = document.getElementById('ps').value.trim();
      if (p.length && (p.length < 3)) return toast('3 caractères minimum');
      S.data.profile.pseudo = p; S.data.onboarded = true; save(); go('#/hub');
    }
  }
};

/* ---------- 4. Hub ---------- */
R.hub = {
  html: () => { const st = mstats(S.data.matches); return `<div class="hubpage"><div class="row" style="margin-bottom:6px"><a href="#/profile">${avatar(null, 46)}</a><div class="grow"><div class="lab" style="color:var(--gold2)">BON RETOUR, DUELLISTE</div><div class="nm ell" style="font-size:17px">${esc(pseudo())}</div><div class="sb">${st.n} duel${st.n > 1 ? 's' : ''} · ${st.rate} % de victoires</div></div><a href="#/settings" class="ib gear" aria-label="Réglages">${ICON.gear}</a></div>
    <div class="hubmid"><h1 class="gt h1 center" style="margin:0 0 6px;font-size:30px">Choisis ton arène</h1><p class="center mut" style="margin:0">Sélectionne un jeu pour commencer</p>
    <div class="arenas" id="arenas" role="listbox" aria-label="Arènes">
      ${[['cod', 'Call of Duty', 'MODE COMPÉTITION', '', 0], ['ygo', 'Yu-Gi-Oh!', 'CARTES PHYSIQUES', S.data.decks.length + ' DECK' + (S.data.decks.length > 1 ? 'S' : ''), 1], ['cr', 'Clash Royale', 'COMBATS EN ARÈNE', '', 0]].map(([k, t, l1, l2, open]) => `<button class="arena ${open ? '' : 'locked'}" role="option" data-act="${open ? 'ygo' : 'locked'}" data-k="${k}" aria-label="${t}${open ? '' : ', bientôt'}" style="background-image:url(img/arena_${k}.webp)">
        ${open ? '' : '<span class="lock" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span>'}
        <span class="in"><span class="gt" style="font-size:clamp(17px,5.6vw,24px);display:block;white-space:nowrap">${t}</span><span class="lab" style="display:block;margin-top:4px;font-size:9px;white-space:nowrap">${l1}</span><span class="lab" style="display:block;font-size:9px;color:var(--gold2)">${open ? l2 : 'BIENTÔT'}</span></span><span class="go">${open ? 'ENTRER' : 'BIENTÔT'}</span></button>`).join('')}
    </div>
    <div class="adots" aria-hidden="true"><i></i><i class="on"></i><i></i></div></div></div>`; },
  mount: () => {
    const box = document.getElementById('arenas'); if (!box) return; const items = [...box.children]; const dots = [...document.querySelectorAll('.adots i')];
    const upd = () => { const c = box.scrollLeft + box.clientWidth / 2; let best = 0, bd = 1e9;
      items.forEach((el, i) => { const m = el.offsetLeft + el.offsetWidth / 2; const d = (m - c) / el.offsetWidth; const a = Math.min(1, Math.abs(d));
        el.style.transform = `scale(${1 - a * .16}) rotateY(${-d * 18}deg)`; el.style.opacity = 1 - a * .45; el.style.zIndex = 10 - Math.round(a * 5); if (Math.abs(d) < bd) { bd = Math.abs(d); best = i; } });
      dots.forEach((d, i) => d.classList.toggle('on', i === best)); };
    const mid = items[1]; box.scrollLeft = mid.offsetLeft + mid.offsetWidth / 2 - box.clientWidth / 2; upd();
    let raf; box.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(upd); }, { passive: true });
  },
  act: { ygo: () => go(introOn() ? '#/enter' : '#/ygo'), locked: (e, b) => { const box = document.getElementById('arenas'); const m = b.offsetLeft + b.offsetWidth / 2 - box.clientWidth / 2; if (Math.abs(box.scrollLeft - m) > 20) box.scrollTo({ left: m, behavior: 'smooth' }); else toast('Cette arène arrive bientôt'); } }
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
    <p class="sb" style="margin-top:14px">${P().introDone ? 'Tu peux masquer cet écran dans ton profil.' : 'Cet écran ne s’affichera plus ensuite. Tu pourras tout changer dans ton profil.'}</p></div>`; },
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

/* ---------- 6. Accueil Yu-Gi-Oh! ---------- */
R.ygo = {
  nav: 'home',
  html: () => {
    const M = [...S.data.matches].sort((a, b) => b.date - a.date); const st = mstats(M); const last = M.slice(0, 10).reverse(); const fav = favDeck();
    const lw = last.filter(m => m.result === 'W').length;
    const fs = fav ? mstats(S.data.matches.filter(m => m.deckId === fav.id)) : null;
    return `<div class="row" style="margin-bottom:12px"><a href="#/profile">${avatar(null, 44)}</a><div class="grow"><div class="nm ell">${esc(pseudo())}</div><div class="lab">YU-GI-OH! · CARTES PHYSIQUES</div></div><a href="#/hub" class="ib" style="width:36px;color:var(--gold);display:flex;align-items:center;justify-content:center" aria-label="Changer d’arène"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg></a></div>
    <img src="img/field.webp" alt="" style="width:100%;border-radius:8px;display:block;margin-bottom:12px;mask:linear-gradient(#000 75%,transparent);-webkit-mask:linear-gradient(#000 75%,transparent)">
    <div class="pn stats enter" style="padding:18px 20px">
      ${st.n ? `<div class="row" style="align-items:stretch"><div style="flex:1"><div class="gt num" style="font-size:46px">${st.rate}%</div><div class="lab" style="margin-top:6px">TAUX DE VICTOIRE · ${st.n} MATCH${st.n > 1 ? 'S' : ''}</div><div class="sb">Série en cours : <b class="win">${streak(M)}</b></div></div>
        <div style="width:1px;background:linear-gradient(180deg,transparent,#b88a3a,transparent)"></div>
        <div style="flex:1"><div class="lab" style="text-align:right">${last.length} DERNIERS <b class="win">${lw}V</b> · <b class="loss">${last.length - lw}D</b></div><div class="bars" style="margin-top:8px">${last.map(m => `<i class="${m.result === 'W' ? '' : 'l'}" style="height:${m.result === 'W' ? 100 : 45}%"></i>`).join('')}</div></div></div>`
        : `<div class="empty"><b>Aucun duel pour l’instant</b>Lance ton premier duel avec le médaillon en bas.</div>`}
      ${fav ? `<a href="#/deck/${fav.id}" class="pn row-p" style="margin-top:14px"><img src="${img(favCardId(fav))}" alt="" style="width:42px;height:58px;object-fit:cover;border-radius:3px"><div class="grow"><div class="lab">DECK FAVORI</div><div class="nm ell">${esc(fav.name)}</div><div class="sb">${fs.n ? `${fs.rate} % · ${fs.n} duel${fs.n > 1 ? 's' : ''} · ` : ''}v${fav.vers.length}</div></div><span class="pg sm">Modifier</span></a>`
        : `<a href="#/decks" class="pg dark md" style="margin-top:12px">Créer mon premier deck</a>`}
    </div>
    <div class="row" style="gap:8px;margin-top:12px"><a class="pg md" href="#/new" style="flex:1">⚔ Nouveau duel</a><a class="pg dark md" href="#/lp" style="flex:1">Points de vie</a></div>
    ${sec('Derniers duels', M.length ? '<a class="x" href="#/history">TOUT VOIR</a>' : '')}
    ${M.length ? `<div class="pn list">${M.slice(0, 4).map(matchRow).join('')}</div>` : `<div class="pn empty">Tes 4 derniers duels apparaîtront ici.</div>`}`;
  }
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
    return hdr('Historique', `${S.data.matches.length} MATCHS`) + `<div style="margin-bottom:12px">${['all:Tous', 'W:Victoires', 'L:Défaites', '1v1:1v1', '2v2:2v2'].map(x => { const [k, l] = x.split(':'); return `<button class="chip ${histF === k ? 'on' : ''}" data-act="f" data-v="${k}">${l}</button>`; }).join('')}</div>
    ${M.length ? `<div class="pn list">${M.map(matchRow).join('')}</div>` : '<div class="pn empty">Aucun match</div>'}`;
  },
  act: { f: (e, b) => { histF = b.dataset.v; render(); } }
};
R.match = {
  nav: 'home',
  html: id => {
    const m = S.data.matches.find(x => x.id === id); if (!m) return hdr('Match') + '<div class="pn empty">Match introuvable</div>';
    return hdr(m.result === 'W' ? 'Victoire' : 'Défaite', `${fmtDate(m.date)} · ${m.format} · ${m.bo === 3 ? '2 manches gagnantes' : '1 manche'}`) + `
    <div class="pn"><div class="lab">MON DECK</div><div class="nm">${esc(m.deckName || '—')}${m.deckVer ? ` <span class="sb">v${m.deckVer}</span>` : ''}</div>
    ${m.mate ? `<div class="lab" style="margin-top:10px">COÉQUIPIER</div><div>${esc(m.mate.name)} · <span class="mut">${esc(m.mate.deck || '')}</span></div>` : ''}
    <div class="lab" style="margin-top:10px">ADVERSAIRE${m.opps.length > 1 ? 'S' : ''}</div>${m.opps.map(o => `<div>${esc(o.name)} · <span class="mut">${esc(o.deck || 'deck inconnu')}</span></div>`).join('')}</div>
    ${sec('Manches')}<div class="pn list">${m.games.map((g, i) => `<div class="row" style="padding:6px 0"><b class="cz">Manche ${i + 1}</b><span class="grow sb">${g.first ? 'Premier' : 'Second'}${g.side ? ' · side utilisé' : ''}${g.lp != null ? ` · ${g.lp} PV restants` : ''}</span><b class="${g.win ? 'win' : 'loss'} cz" style="font-size:12px">${g.win ? 'GAGNÉE' : 'PERDUE'}</b></div>`).join('')}</div>
    ${m.note ? `${sec('Note')}<div class="pn desc">${esc(m.note)}</div>` : ''}
    <div class="sp"></div><button class="pg red md" data-act="del" data-v="${m.id}">Supprimer ce match</button>`;
  },
  act: { del: async (e, b) => { if (await confirmBox('Supprimer ce match ?', 'Supprimer', true)) { S.data.matches = S.data.matches.filter(m => m.id !== b.dataset.v); save(); toast('Match supprimé'); go('#/history'); } } }
};

/* ---------- 9. Mes decks ---------- */
R.decks = {
  nav: 'decks',
  html: () => {
    const D = S.data.decks.filter(d => !d.archived); const fav = favDeck();
    const others = D.filter(d => d !== fav);
    const row = d => { const st = mstats(S.data.matches.filter(m => m.deckId === d.id)); const c = deckCounts(curVer(d)); const mi = missing(d); const empty = !c.main;
      return `<a href="#/deck/${d.id}" class="pn row-p" style="min-height:72px"><img src="${deckArt(d)}" alt="" style="width:40px;height:56px;object-fit:cover;border-radius:3px"><div class="grow"><div class="nm ell">${esc(d.name)} <span class="sb" style="font-family:Inter">v${d.vers.length}</span></div><div class="sb num">${st.n ? st.rate + ' % · ' : ''}${c.main}/40 cartes</div></div><span class="cz" style="font-size:11px;letter-spacing:1px;color:${mi || empty ? 'var(--ruby)' : 'var(--gold)'}">${empty ? '● VIDE' : mi ? '● MANQUE ' + mi : '✓ COMPLET'}</span></a>`; };
    return `<div class="row" style="margin-bottom:14px"><div class="grow"><div class="lab">COLLECTION · ${D.length} DECK${D.length > 1 ? 'S' : ''}</div><h1 class="gt h1" style="margin:4px 0 0">Mes decks</h1></div><button class="ib plus" data-act="new" aria-label="Créer un deck">${ICON.plus}</button></div>
    ${fav ? heroDeck(fav) : `<div class="pn hero empty" style="padding:30px 20px"><b>Aucun deck</b>Crée ton premier deck et ajoute tes cartes.<div class="sp"></div><button class="pg md" data-act="new">Créer un deck</button></div>`}
    ${others.length ? sec('Autres decks') + `<div class="list">${others.map(row).join('')}</div>` : ''}
    ${S.data.decks.some(d => d.archived) ? sec('Archivés') + `<div class="list">${S.data.decks.filter(d => d.archived).map(row).join('')}</div>` : ''}`;
  },
  act: { new: newDeck }
};
function heroDeck(d) {
  const st = mstats(S.data.matches.filter(m => m.deckId === d.id)); const c = deckCounts(curVer(d)); const mi = missing(d); const empty = !c.main;
  return `<div class="pn hero enter" style="display:flex;gap:16px;padding:20px 18px;min-height:240px">${deckCardHtml(d.name, coverOf(d) || sampleOf(d), 'hero-vc')}
    <div class="grow" style="display:flex;flex-direction:column"><div class="nm" style="font-size:21px">${esc(d.name)} <span style="color:var(--gold)">★</span></div><div style="margin-top:6px"><span class="badge ${mi || empty ? 'r' : ''}">${empty ? 'DECK VIDE' : mi ? 'MANQUE ' + mi : '✓ COMPLET'}</span></div>
    <div class="row" style="align-items:baseline;gap:6px;margin-top:12px"><span class="gt num" style="font-size:36px">${st.n ? st.rate + '%' : '—'}</span><span class="cz" style="font-size:12px;color:var(--gold2)">victoires</span></div>
    <div class="sb num">${st.w} V – ${st.l} D · ${c.main} CARTES · v${d.vers.length}</div>
    <div class="hbtn"><a href="#/deck/${d.id}" class="pg sm dark">Modifier</a><a href="#/new?deck=${d.id}" class="pg sm">⚔ Duel</a></div></div></div>`;
}
function newDeck() {
  const el = sheet(`<div class="gt h2 center" style="margin-bottom:14px">Nouveau deck</div><label class="fld"><span>Nom du deck</span><input class="inp" id="dn" maxlength="30" placeholder="ex. Branded"></label>
    <label class="fld"><span>Importer (optionnel)</span><textarea class="inp" id="di" placeholder="Colle une liste .ydk ou « 3 Ash Blossom »…"></textarea></label>
    <button class="pg" data-x="ok">Créer</button>`);
  el.querySelector('[data-x=ok]').onclick = async () => {
    const name = el.querySelector('#dn').value.trim() || 'Nouveau deck';
    const d = { id: uid(), name, created: Date.now(), cover: null, notes: '', archived: false, vers: [{ n: 1, date: Date.now(), main: {}, extra: {}, side: {}, changes: [] }] };
    const txt = el.querySelector('#di').value.trim();
    if (txt) { try { await importInto(d, txt); } catch (e) { toast('Import partiel : ' + e.message); } }
    S.data.decks.push(d); save(); closeSheet(); go('#/deck/' + d.id);
  };
}
async function importInto(d, txt) {
  const v = curVer(d);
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

/* ---------- 10. Constructeur ---------- */
const B = { zone: 'main', q: '', res: [], kind: '', loading: false, dirty: null };
R.deck = {
  nav: 'decks',
  html: id => {
    const d = deckById(id); if (!d) return hdr('Deck') + '<div class="pn empty">Deck introuvable</div>';
    if (!B.dirty || B.dirty.id !== id) B.dirty = { id, v: structuredClone(curVer(d)) };
    const v = B.dirty.v; const c = deckCounts(v); const z = v[B.zone];
    const ids = Object.keys(z).sort((a, b) => { const A = S.cards.get(+a), Bc = S.cards.get(+b); return (kind(A) > kind(Bc) ? 1 : kind(A) < kind(Bc) ? -1 : 0) || cname(a).localeCompare(cname(b)); });
    const ch = diff(curVer(d), v); const iss = deckIssues(v); const tot = c.monster + c.spell + c.trap || 1;
    return hdr(d.name, `VERSION ${d.vers.length} · CONSTRUCTEUR`, 'back', `<button class="ib opts" data-act="menu" aria-label="Options du deck">${ICON.opts}</button>`) + `
    <label class="search"><span class="sr">Chercher une carte</span><input id="cs" type="search" enterkeyhint="search" placeholder="Chercher une carte (FR ou EN)…" value="${esc(B.q)}" autocomplete="off"></label>
    <div style="margin:8px 0 10px">${['', 'monster', 'spell', 'trap'].map(k => `<button class="chip ${B.kind === k ? 'on' : ''}" data-act="kind" data-v="${k}">${k ? KIND_FR[k] : 'Tout'}</button>`).join('')}</div>
    <div id="results">${resultsHtml(v)}</div>
    <div class="tabsB" role="tablist">${[['main', 'MAIN', c.main + '/60'], ['extra', 'EXTRA', c.extra + '/15'], ['side', 'SIDE', c.side + '/15']].map(t => `<button role="tab" aria-selected="${B.zone === t[0]}" class="${B.zone === t[0] ? 'on' : ''}" data-act="zone" data-v="${t[0]}">${t[1]}<small class="num">${t[2]}</small></button>`).join('')}</div>
    ${B.zone === 'main' ? `<div style="margin:12px 0 4px"><div class="ctypes"><span style="flex:${c.monster || .01};background:#e0a24a"></span><span style="flex:${c.spell || .01};background:#4a9ad6"></span><span style="flex:${c.trap || .01};background:#9a5ad6"></span></div><div class="row" style="justify-content:space-between;font:700 10px Cinzel,serif;letter-spacing:1px"><span style="color:#e0a24a">MONSTRES (${c.monster})</span><span style="color:#4a9ad6">MAGIES (${c.spell})</span><span style="color:#9a5ad6">PIÈGES (${c.trap})</span></div></div>` : '<div class="sp"></div>'}
    ${ids.length ? `<div class="cgrid">${ids.map(i => { const cd = S.cards.get(+i); return `<button class="cg" data-act="card" data-v="${i}" aria-label="${esc(cname(i))}, ${z[i]} exemplaire${z[i] > 1 ? 's' : ''}">${mcard(i)}<span class="q">x${z[i]}</span>${cd?.ban != null ? `<span class="ban">${BAN_FR[cd.ban]}</span>` : ''}</button>`; }).join('')}</div>`
      : `<div class="pn empty"><b>Zone vide</b>Cherche une carte au-dessus pour l’ajouter au ${B.zone === 'main' ? 'Main Deck' : B.zone === 'extra' ? 'Extra Deck' : 'Side Deck'}.</div>`}
    <div class="pn bottom" style="margin-top:16px;text-align:center;padding:18px 18px 16px">
      <div class="cz" style="font-size:11px;letter-spacing:1.5px;color:var(--gold2)">CHANGEMENTS DEPUIS LA V${d.vers.length}</div>
      <div style="font-size:13px;margin:6px 0 12px;font-weight:600">${esc(changesTxt(ch))}</div>
      <button class="pg" data-act="savever" ${ch.length ? '' : 'disabled'}>Enregistrer la version ${d.vers.length + 1}</button>
      <div class="sb" style="margin-top:8px;color:${iss.length ? 'var(--ruby)' : 'var(--ok)'}">${iss.length ? '● ' + esc(iss.slice(0, 2).join(' · ')) : '● DECK VALIDE · PRÊT POUR LE DUEL'}</div></div>`;
  },
  mount: id => {
    const d = deckById(id); if (!d) return;
    ensure(allIds(curVer(d))).then(n => { if (allIds(curVer(d)).some(i => !S.cards.has(+i))) return; });
    const inp = document.getElementById('cs'); let t;
    inp.addEventListener('input', () => { clearTimeout(t); B.q = inp.value; t = setTimeout(runSearch, 380); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { clearTimeout(t); runSearch(); inp.blur(); } });
  },
  act: {
    zone: (e, b) => { B.zone = b.dataset.v; render(); },
    kind: (e, b) => { B.kind = b.dataset.v; runSearch(); },
    add: (e, b) => addCard(+b.dataset.v, 1),
    card: (e, b) => cardSheet(+b.dataset.v),
    savever: saveVersion, menu: deckMenu
  }
};
function resultsHtml(v) {
  if (B.loading) return '<div class="pn empty" style="margin-bottom:10px">Recherche…</div>';
  if (!B.q.trim()) return '';
  if (B.err) return `<div class="pn empty" style="margin-bottom:10px"><b>Recherche impossible</b>${esc(B.err)}</div>`;
  let r = B.res; if (B.kind) r = r.filter(c => kind(c) === B.kind);
  if (!r.length) return '<div class="pn empty" style="margin-bottom:10px">Aucune carte trouvée</div>';
  const n = needs(v);
  return `<div class="pn" style="padding:6px 8px;margin-bottom:12px;max-height:340px;overflow:auto">${r.slice(0, 40).map(c => `<div class="res" data-act="card" data-v="${c.id}">${vcard(c.id, 'res-vc')}<div class="grow" data-act="card" data-v="${c.id}" role="button" tabindex="0"><div class="n ell">${esc(c.name)}</div><div class="s ell">${esc(typeLine(c))}${c.ban != null ? ` · <b class="loss">${BAN_FR[c.ban]}</b>` : ''}</div></div><span class="sb num" style="margin-right:4px">${n[c.id] || 0}/${maxCopies(c)}</span><button class="pg sm" style="width:44px;padding:0" data-act="add" data-v="${c.id}" aria-label="Ajouter ${esc(c.name)}">+</button></div>`).join('')}</div>`;
}
async function runSearch() {
  const q = B.q.trim(); const box = document.getElementById('results');
  if (q.length < 2) { B.res = []; box && (box.innerHTML = ''); return; }
  B.loading = true; B.err = ''; box && (box.innerHTML = resultsHtml(B.dirty.v));
  try { B.res = await search(q); } catch (e) { B.res = []; B.err = navigator.onLine ? 'Le serveur de cartes ne répond pas. Réessaie dans un instant.' : 'Pas de connexion : la recherche a besoin d’internet.'; }
  B.loading = false; const b2 = document.getElementById('results'); if (b2) b2.innerHTML = resultsHtml(B.dirty.v);
  document.querySelectorAll('.chip[data-act=kind]').forEach(x => x.classList.toggle('on', x.dataset.v === B.kind));
}
function addCard(id, delta, zoneOverride) {
  const v = B.dirty.v; const c = S.cards.get(id);
  let z = zoneOverride || B.zone; if (z === 'main' && isExtra(c)) z = 'extra'; if (z === 'extra' && c && !isExtra(c)) z = 'main';
  const tot = needs(v)[id] || 0;
  if (delta > 0 && tot >= maxCopies(c)) return toast(c?.ban === 0 ? 'Carte interdite en TCG' : `Maximum ${maxCopies(c)} exemplaire${maxCopies(c) > 1 ? 's' : ''}`);
  const cnt = (v[z][id] || 0) + delta;
  if (delta > 0 && z === 'main' && zoneCount(v.main) >= 60) return toast('Main Deck plein (60)');
  if (delta > 0 && z !== 'main' && zoneCount(v[z]) >= 15) return toast(`${z === 'extra' ? 'Extra' : 'Side'} Deck plein (15)`);
  if (cnt <= 0) delete v[z][id]; else v[z][id] = cnt;
  if (z !== B.zone && delta > 0) toast(`Ajoutée à l’${z === 'extra' ? 'Extra' : 'Side'} Deck`);
  render();
}
function cardSheet(id) {
  const c = S.cards.get(id); const v = B.dirty?.v; const own = S.data.collection[id] || 0;
  const zones = v ? ['main', 'extra', 'side'].filter(z => z !== 'extra' || isExtra(c)).filter(z => !(z === 'main' && isExtra(c))) : [];
  const el = sheet(`<div class="card-det">${vcard(id, 'det-vc')}</div>
    <div class="gt h2 center">${esc(c?.name || cname(id))}</div>
    <div class="center sb" style="margin:6px 0">${esc(typeLine(c))}${c?.attr ? ' · ' + esc(attrFr(c)) : ''}${c?.level ? ' · Niv. ' + c.level : ''}${c?.atk != null ? ` · ATK ${c.atk}${c.def != null ? ' / DEF ' + c.def : ''}` : ''}${c?.ban != null ? ` · <b class="loss">${BAN_FR[c.ban]}</b>` : ''}${c?.price ? ` · ~${c.price} €` : ''}</div>
    ${v ? zones.map(z => `<div class="row" style="justify-content:space-between;padding:8px 2px"><b class="cz">${z === 'main' ? 'Main' : z === 'extra' ? 'Extra' : 'Side'}</b><div class="stepper"><button data-z="${z}" data-d="-1" aria-label="Retirer">−</button><b class="num" id="q-${z}">${v[z][id] || 0}</b><button data-z="${z}" data-d="1" aria-label="Ajouter">+</button></div></div>`).join('') : ''}
    <div class="row" style="justify-content:space-between;padding:8px 2px;border-top:1px solid rgba(212,166,81,.2)"><b class="cz">Je possède</b><div class="stepper"><button data-own="-1" aria-label="Un de moins">−</button><b class="num" id="own">${own}</b><button data-own="1" aria-label="Un de plus">+</button></div></div>
    ${v ? `<button class="pg dark md" style="margin-top:10px" data-cover>Choisir comme couverture</button>` : ''}
    <details open style="margin-top:12px"><summary class="lab" style="cursor:pointer">EFFET DE LA CARTE</summary><p class="desc">${esc(c?.desc || '')}</p></details>`);
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.z) { addCard(id, +b.dataset.d, b.dataset.z); const q = el.querySelector('#q-' + b.dataset.z); if (q) q.textContent = B.dirty.v[b.dataset.z][id] || 0; }
    if (b.dataset.own) { const n = Math.max(0, (S.data.collection[id] || 0) + +b.dataset.own); if (n) S.data.collection[id] = n; else delete S.data.collection[id]; save(); el.querySelector('#own').textContent = n; }
    if (b.hasAttribute('data-cover')) { const d = deckById(B.dirty.id); d.cover = id; save(); toast('Couverture changée'); closeSheet(); render(); }
  });
}
function saveVersion() {
  const d = deckById(B.dirty.id); const prev = curVer(d); const v = structuredClone(B.dirty.v);
  v.changes = diff(prev, v); v.n = d.vers.length + 1; v.date = Date.now();
  // une version vide créée à la main (v1 sans cartes) est remplacée plutôt que doublée
  if (d.vers.length === 1 && !zoneCount(prev.main) && !zoneCount(prev.extra) && !zoneCount(prev.side)) { v.n = 1; d.vers = [v]; }
  else d.vers.push(v);
  save(); B.dirty = null; toast(`Version ${v.n} enregistrée`); render();
}
function deckMenu() {
  const d = deckById(B.dirty.id);
  const el = sheet(`<div class="gt h2 center" style="margin-bottom:14px">${esc(d.name)}</div><div class="col">
    <button class="pg dark md" data-x="ren">Renommer</button><button class="pg dark md" data-x="hist">Historique des versions</button>
    <button class="pg dark md" data-x="dup">Dupliquer</button><button class="pg dark md" data-x="exp">Exporter (.ydk / texte)</button>
    <button class="pg dark md" data-x="notes">Notes et combos</button><button class="pg dark md" data-x="arc">${d.archived ? 'Désarchiver' : 'Archiver'}</button>
    <button class="pg red md" data-x="del">Supprimer</button></div>`);
  el.addEventListener('click', async e => {
    const x = e.target.closest('[data-x]')?.dataset.x; if (!x) return;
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

/* ---------- 11. Collection ---------- */
const C = { tab: 'shop', q: '', res: [] };
R.collection = {
  nav: 'coll',
  html: () => {
    const col = S.data.collection; const tot = Object.values(col).reduce((a, b) => a + b, 0); const diffN = Object.keys(col).length;
    const D = S.data.decks.filter(d => !d.archived); const complete = D.filter(d => deckCounts(curVer(d)).main && !missing(d)).length;
    // liste d'achats : max nécessaire par carte sur tous les decks (alerte si plusieurs decks montés en même temps)
    const need = {}, users = {};
    D.forEach(d => { for (const [id, q] of Object.entries(needs(curVer(d)))) { need[id] = Math.max(need[id] || 0, q); (users[id] ||= []).push([d.name, q]); } });
    const shop = Object.entries(need).map(([id, q]) => [id, q - (col[id] || 0)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
    const shared = Object.entries(users).filter(([id, u]) => u.length > 1 && u.reduce((a, b) => a + b[1], 0) > (col[id] || 0) && (col[id] || 0) >= need[id]);
    const fan = Object.keys(col).slice(0, 3);
    return `<h1 class="gt h1 center" style="margin:6px 0 14px">Ma collection</h1>
    <div class="row" style="gap:14px;align-items:center"><div style="position:relative;width:46%;height:150px;flex:none">${(fan.length ? fan : [null, null, null]).map((id, i) => `<img src="${img(id || [46986414, 89631139, 38033121][i])}" alt="" onerror="this.src='img/hero.webp'" style="position:absolute;left:${4 + i * 20}%;top:${i === 1 ? 0 : 10}px;width:48%;aspect-ratio:59/86;object-fit:cover;border-radius:6px;transform:rotate(${(i - 1) * 9}deg);box-shadow:0 0 0 2px #b88a3a,0 10px 20px rgba(0,0,0,.7)">`).join('')}</div>
      <div class="grow">${[[tot, 'CARTES POSSÉDÉES'], [diffN, 'CARTES DIFFÉRENTES'], [`${complete} / ${D.length}`, 'DECKS COMPLETS']].map(([n, l], i) => `<div style="padding:6px 0;${i < 2 ? 'border-bottom:1px solid rgba(212,166,81,.2)' : ''}"><div class="gt num" style="font-size:24px">${n}</div><div class="lab">${l}</div></div>`).join('')}</div></div>
    <div class="sp"></div>${seg('ctab', [['cards', 'Mes cartes'], ['shop', 'Liste d’achats']], C.tab)}
    ${C.tab === 'shop' ? `
      ${sec('Cartes manquantes', `<span class="lab" style="order:3">${shop.reduce((a, b) => a + b[1], 0)} À ACHETER</span>`)}
      ${shop.length ? `<div class="list">${shop.map(([id, q]) => { const done = S.data.wishlistDone[id]; return `<div class="pn row-p" style="opacity:${done ? .55 : 1}"><img src="${img(id)}" alt="" onerror="this.src='img/hero.webp'" style="width:34px;height:48px;object-fit:cover;border-radius:3px"><div class="grow"><div class="nm ell" style="font-size:14px">${esc(cname(id))}</div><div class="sb ell">Pour : ${esc(users[id].map(u => u[0]).join(', '))}</div></div><span class="cz" style="font-size:11px;letter-spacing:1px;color:var(--ruby)">x${q} À ACHETER</span><button class="chk ${done ? 'on' : ''}" data-act="tick" data-v="${id}" aria-label="Marquer comme acheté" aria-pressed="${!!done}">${done ? '✓' : ''}</button></div>`; }).join('')}</div>
        <div class="sp"></div><button class="pg dark" data-act="export">⎙ Exporter la liste</button>`
        : `<div class="pn empty"><b>Rien à acheter</b>${D.length ? 'Tous tes decks sont complets avec ta collection.' : 'Crée un deck : les cartes que tu n’as pas apparaîtront ici.'}</div>`}
      ${shared.length ? sec('Cartes partagées') + `<div class="pn sb">${shared.map(([id, u]) => `<div style="padding:4px 0">⚠ <b>${esc(cname(id))}</b> sert dans ${u.length} decks (${u.reduce((a, b) => a + b[1], 0)} au total) : tu ne peux pas les monter en même temps.</div>`).join('')}</div>` : ''}`
    : `<div class="sp"></div><label class="search"><span class="sr">Ajouter une carte</span><input id="ccs" type="search" enterkeyhint="search" placeholder="Ajouter une carte à ma collection…" value="${esc(C.q)}"></label><div id="cres"></div>
      ${sec('Mes cartes', `<span class="lab" style="order:3">${diffN}</span>`)}
      ${diffN ? `<div class="cgrid">${Object.entries(col).sort((a, b) => cname(a[0]).localeCompare(cname(b[0]))).map(([id, q]) => `<button class="cg" data-act="ccard" data-v="${id}" aria-label="${esc(cname(id))}, ${q}">${mcard(id)}<span class="q">x${q}</span></button>`).join('')}</div>` : '<div class="pn empty"><b>Collection vide</b>Cherche une carte et indique combien tu en as.</div>'}`}`;
  },
  mount: () => {
    ensure([...Object.keys(S.data.collection), ...S.data.decks.flatMap(d => allIds(curVer(d)))]).then(() => {});
    const inp = document.getElementById('ccs'); if (!inp) return; let t;
    const run = async () => { C.q = inp.value; const box = document.getElementById('cres'); if (C.q.trim().length < 2) { box.innerHTML = ''; return; } box.innerHTML = '<div class="pn empty">Recherche…</div>'; try { C.res = await search(C.q); } catch (e) { box.innerHTML = '<div class="pn empty">Recherche impossible pour le moment</div>'; return; } box.innerHTML = C.res.length ? `<div class="pn" style="padding:6px 8px;margin-top:10px;max-height:320px;overflow:auto">${C.res.slice(0, 30).map(c => `<div class="res" data-act="card" data-v="${c.id}">${vcard(c.id, 'res-vc')}<div class="grow"><div class="n ell">${esc(c.name)}</div><div class="s ell">${esc(typeLine(c))}</div></div><button class="pg sm" data-act="ccard" data-v="${c.id}">${S.data.collection[c.id] ? 'x' + S.data.collection[c.id] : '+'}</button></div>`).join('')}</div>` : '<div class="pn empty">Aucune carte</div>'; };
    inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 380); });
  },
  act: {
    tick: (e, b) => { const id = b.dataset.v; if (S.data.wishlistDone[id]) delete S.data.wishlistDone[id]; else S.data.wishlistDone[id] = 1; save(); render(); },
    ccard: (e, b) => { B.dirty = null; cardSheet(+b.dataset.v); document.getElementById('sheet').addEventListener('click', () => {}, { once: true }); },
    export: () => {
      const D = S.data.decks.filter(d => !d.archived); const need = {}; D.forEach(d => { for (const [id, q] of Object.entries(needs(curVer(d)))) need[id] = Math.max(need[id] || 0, q); });
      const lines = Object.entries(need).map(([id, q]) => [id, q - (S.data.collection[id] || 0)]).filter(x => x[1] > 0).map(([id, q]) => `${q}x ${cname(id)}`);
      shareText('liste-achats-versus.txt', 'Liste d’achats Versus\n\n' + lines.join('\n'));
    }
  },
  seg: { ctab: v => { C.tab = v; render(); } }
};

/* ---------- 12. Stats ---------- */
let statP = 'all';
R.stats = {
  nav: 'stats',
  html: () => {
    const now = Date.now(); const lim = { month: 30, year: 365, all: 1e6 }[statP] * 864e5;
    const M = S.data.matches.filter(m => now - m.date <= lim).sort((a, b) => a.date - b.date);
    const st = mstats(M);
    if (!M.length) return `<div class="row"><h1 class="gt h1 grow" style="margin:6px 0 14px">Stats</h1></div>${seg('per', [['month', 'Mois'], ['year', 'Année'], ['all', 'Tout']], statP)}<div class="sp"></div><div class="pn empty"><b>Pas encore de stats</b>Tes graphiques apparaîtront après ton premier duel.</div>`;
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
    return `<div class="row"><h1 class="gt h1 grow" style="margin:6px 0 14px">Stats</h1></div>${seg('per', [['month', 'Mois'], ['year', 'Année'], ['all', 'Tout']], statP)}
    <div class="kpis" style="margin-top:12px"><div class="kpi"><b class="num">${st.rate}%</b><span>Matchs</span></div><div class="vsep"></div><div class="kpi"><b class="num">${pct(gw, games.length)}%</b><span>Manches</span></div><div class="vsep"></div><div class="kpi"><b class="num">${streak(S.data.matches)}</b><span>Série</span></div><div class="vsep"></div><div class="kpi"><b class="num">${bestStreak(S.data.matches)}</b><span>Record</span></div></div>
    <div class="pn chart" style="margin-top:12px"><div class="gt h3">Victoires dans le temps</div>
      <svg viewBox="0 0 ${W} ${H + 16}" width="100%" role="img" aria-label="Taux de victoire par mois">
        <defs><linearGradient id="ar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0cf7f" stop-opacity=".35"/><stop offset="1" stop-color="#f0cf7f" stop-opacity="0"/></linearGradient></defs>
        ${[25, 50, 75].map(p => `<line x1="10" x2="${W - 10}" y1="${ys(p)}" y2="${ys(p)}" stroke="rgba(212,166,81,.15)"/><text x="2" y="${ys(p) - 3}" fill="#a99773" font-size="8">${p}%</text>`).join('')}
        ${pts.length > 1 ? `<path d="${line} L${xs(pts.length - 1)},${H - 10} L${xs(0)},${H - 10} Z" fill="url(#ar)"/><path d="${line}" fill="none" stroke="#f0cf7f" stroke-width="2.2"/>` : ''}
        ${pts.map((p, i) => `<circle cx="${xs(i)}" cy="${ys(p)}" r="${i === pts.length - 1 ? 5 : 3.5}" fill="#fff3cf" stroke="#c99540" stroke-width="2"/>${i === pts.length - 1 ? `<text x="${xs(i)}" y="${ys(p) - 10}" text-anchor="middle" fill="#fff3cf" font-size="11" font-weight="700">${p} %</text>` : ''}<text x="${xs(i)}" y="${H + 12}" text-anchor="middle" fill="#a99773" font-size="8">${MO[keys[i] % 100]}</text>`).join('')}
      </svg></div>
    ${myD.length && oppD.length ? `<div class="pn chart" style="margin-top:12px"><div class="gt h3" style="margin-bottom:8px">Matchups de mes decks</div><table class="mut-t"><tr><th></th>${oppD.map(o => `<th>${esc(o.toUpperCase().slice(0, 10))}</th>`).join('')}</tr>${myD.map(md => `<tr><td class="rl">${esc(md.toUpperCase().slice(0, 10))}</td>${oppD.map(od => { const r = cell(md, od); return `<td style="${heat(r)}">${r == null ? '·' : r + '%'}</td>`; }).join('')}</tr>`).join('')}</table></div>` : ''}
    <div class="row" style="gap:10px;margin-top:12px;align-items:stretch">${[['En commençant', r1, g1.length], ['En jouant second', r2, g2.length]].map(([l, r, n]) => `<div class="pn small grow" style="padding:14px"><div class="cz" style="font-size:10px;letter-spacing:1px;color:var(--gold2);text-transform:uppercase">${l}</div><div class="gt num" style="font-size:28px">${n ? r + ' %' : '—'}</div><div style="height:4px;border-radius:2px;background:#2a1d0e;margin:6px 0"><div style="height:100%;width:${r}%;border-radius:2px;background:linear-gradient(90deg,#c99540,#fbe7b1)"></div></div><div class="sb">${n} manche${n > 1 ? 's' : ''}</div></div>`).join('')}</div>
    ${opps.length ? `<div class="pn" style="margin-top:12px"><div class="gt h3" style="margin-bottom:6px">Adversaires</div>${opps.slice(0, 6).map(([n, s], i) => `<div class="row" style="padding:7px 0;${i ? 'border-top:1px solid rgba(212,166,81,.15)' : ''}">${medal(n, 30, toneOf(n))}<span class="grow cz" style="color:var(--cream)">${i + 1}. ${esc(n)}</span><b class="num">${s.w} – ${s.l}</b></div>`).join('')}${nemesis ? `<div class="sb" style="margin-top:8px">Bête noire : <b class="loss">${esc(nemesis[0])}</b> (${nemesis[1].w} – ${nemesis[1].l})</div>` : ''}</div>` : ''}
    ${mates.length ? `<div class="pn" style="margin-top:12px"><div class="gt h3" style="margin-bottom:6px">Coéquipiers en 2v2</div>${mates.slice(0, 4).map(([n, s]) => `<div class="row" style="padding:6px 0">${medal(n, 28, toneOf(n))}<span class="grow">${esc(n)}</span><span class="sb">${s.n} match${s.n > 1 ? 's' : ''}</span><b class="num win" style="margin-left:8px">${s.rate}%</b></div>`).join('')}</div>` : ''}`;
  },
  seg: { per: v => { statP = v; render(); } }
};

/* ---------- 13. Profil ---------- */
R.profile = {
  nav: 'home',
  mount: () => { const id = Number(favCardId(favDeck())); if (id && !S.cards.has(id)) ensure([id]).then(() => S.cards.has(id) && location.hash === '#/profile' && render()); },
  html: () => { const st = mstats(S.data.matches); const fav = favDeck(); return hdr('Mon profil', 'SUR CE TÉLÉPHONE', 'back', `<a href="#/settings" class="ib gear" aria-label="Réglages">${ICON.gear}</a>`) + `
    <div class="center enter"><a href="#/avatar" style="display:inline-block">${avatar(null, 112)}</a><div class="gt" style="font-size:28px;margin-top:12px">${esc(pseudo())}</div>
    <div class="sb">membre depuis ${new Date(S.data.created).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</div>
    <button class="lnk" data-act="ps">Modifier le pseudo</button> · <a class="lnk" href="#/avatar">Changer d’avatar</a></div>
    <div class="kpis" style="margin-top:12px"><div class="kpi"><b class="num">${st.n}</b><span>Duels</span></div><div class="vsep"></div><div class="kpi"><b class="num">${st.rate} %</b><span>Victoires</span></div><div class="vsep"></div><div class="kpi"><b class="num">${streak(S.data.matches)}</b><span>Série</span></div><div class="vsep"></div><div class="kpi"><b class="num">${S.data.decks.length}</b><span>Decks</span></div></div>
    ${sec('Deck et carte fétiches')}<div class="pn row-p"><img src="${favCardId(fav) ? img(favCardId(fav)) : 'img/fire.webp'}" alt="" style="width:40px;height:56px;object-fit:cover;border-radius:3px"><div class="grow"><div class="nm">${fav ? esc(fav.name) : 'Aucun deck'}</div><div class="sb ell">${esc(S.cards.get(Number(favCardId(fav)))?.name || '')}</div></div><button class="pg sm dark" data-act="fcard">Carte</button></div>
    ${S.data.decks.filter(d => !d.archived).length > 1 ? `<div style="margin:8px 0 4px">${S.data.decks.filter(d => !d.archived).map(d => `<button class="chip ${fav && fav.id === d.id ? 'on' : ''}" data-act="fdeck" data-v="${d.id}">${esc(d.name)}</button>`).join('')}</div>` : ''}
    <button class="pn row-p" data-act="intro" style="margin-top:8px;width:100%;text-align:left"><div class="grow"><div class="nm" style="font-size:14px">Écran « C’est l’heure du duel »</div><div class="sb">Afficher à chaque entrée dans Yu-Gi-Oh!</div></div><span class="chk ${P().showIntro ? 'on' : ''}">${P().showIntro ? '✓' : ''}</span></button>

    ${sec('Social')}<div class="list">${[['Mes amis', 'Ajoute tes amis par pseudo', 'K'], ['Mon équipe', 'Duo ou club, invitations', 'E'], ['Salle de duel', 'Défie une autre équipe', 'S']].map(([t, s, l], i) => `<button class="pn row-p" data-act="soon">${medal(l, 32, i + 1)}<div class="grow"><div class="nm" style="font-size:14px">${t}</div><div class="sb">${s}</div></div><span class="badge">BIENTÔT</span></button>`).join('')}</div>`; },
  act: {
    ps: () => { const el = sheet(`<div class="gt h2 center" style="margin-bottom:12px">Ton pseudo</div><input class="inp" id="np" maxlength="20" value="${esc(S.data.profile.pseudo)}"><div class="sp"></div><button class="pg" id="ok">Enregistrer</button>`); el.querySelector('#ok').onclick = () => { const v = el.querySelector('#np').value.trim(); if (v.length < 3) return toast('3 caractères minimum'); S.data.profile.pseudo = v; save(); closeSheet(); render(); }; },
    soon: () => toast('Les comptes en ligne arrivent dans la prochaine version'),
    fcard: () => pickFavCard(),
    fdeck: (e, b) => { P().favDeck = b.dataset.v; save(); render(); },
    intro: () => { P().showIntro = !P().showIntro; save(); render(); }
  }
};

/* ---------- 17. Avatar ---------- */
let avDraft = null;
R.avatar = {
  html: () => { avDraft ||= structuredClone(S.data.profile.avatar); const a = avDraft;
    return hdr('Ton avatar', 'CHOISIS TON VISAGE DE DUELLISTE') + `<div class="center">${avatar(a, 104)}<div class="nm" style="font-size:16px;margin-top:8px">${esc(pseudo())}</div></div>
    ${sec('Portraits de duellistes')}<div class="avgrid">${PORTRAITS.map(p => `<button class="avb ${a.kind === 'portrait' && a.id === p[0] ? 'on' : ''}" data-act="pick" data-k="portrait" data-v="${p[0]}"><span class="c"><img src="${p[2]}" alt=""></span>${p[1]}</button>`).join('')}
      <label class="avb ${a.kind === 'photo' ? 'on' : ''}" style="cursor:pointer"><span class="c" style="border:1.5px dashed #b88a3a;color:var(--gold)">${a.kind === 'photo' && a.data ? `<img src="${a.data}" alt="">` : '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>'}</span>Ma photo<input type="file" accept="image/*" id="ph" class="sr"></label></div>
    ${sec('Emblèmes')}<div class="avgrid">${Object.entries(EMBLEMS).map(([k, e]) => `<button class="avb ${a.kind === 'emblem' && a.id === k ? 'on' : ''}" data-act="pick" data-k="emblem" data-v="${k}"><span class="c" style="background:radial-gradient(circle at 40% 30%,${e[2]})">${emblemSvg(k, 36)}</span>${e[0]}</button>`).join('')}</div>
    ${sec('Contour')}<div class="rings">${RINGS.map((c, i) => `<button class="${(a.ring || 0) === i ? 'on' : ''}" style="background:radial-gradient(circle at 35% 30%,#fff,${c} 45%,#2a1d0e)" data-act="ring" data-v="${i}" aria-label="Contour ${i + 1}"></button>`).join('')}</div>
    <div class="sp"></div><button class="pg" data-act="ok">Valider mon avatar</button>`; },
  mount: () => {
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
    ok: () => { S.data.profile.avatar = avDraft; avDraft = null; save(); toast('Avatar enregistré'); history.back(); }
  },
  leave: () => { avDraft = null; }
};

/* ---------- Réglages ---------- */
R.settings = {
  html: () => hdr('Réglages') + `<div class="pn form" style="padding:20px"><div class="gt h3">Sauvegarde</div><p class="sb">Tes données sont sur ce téléphone. Exporte une sauvegarde de temps en temps (fichier à garder dans tes fichiers ou ton cloud).</p>
      <div class="col"><button class="pg md" data-act="exp">Exporter une sauvegarde</button><label class="pg dark md" style="cursor:pointer">Importer une sauvegarde<input type="file" accept=".json,application/json" id="imp" class="sr"></label></div></div>
    <div class="sp"></div><div class="pn"><div class="gt h3">À propos</div><p class="sb">Versus 1.0 · données de cartes : YGOPRODeck (noms français non officiels). Appli non affiliée à Konami.</p>
      <p class="sb">${S.data.decks.length} decks · ${S.data.matches.length} matchs · ${Object.keys(S.data.collection).length} cartes en collection</p></div>
    <div class="sp"></div><button class="pg red md" data-act="reset">Tout effacer</button>`,
  mount: () => document.getElementById('imp').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const d = JSON.parse(await f.text()); if (!d || !Array.isArray(d.decks) || !Array.isArray(d.matches)) throw 0;
      if (!(await confirmBox('Remplacer toutes les données de ce téléphone par cette sauvegarde ?', 'Remplacer', true))) return;
      S.data = Object.assign(S.data, d); save(); toast('Sauvegarde importée'); render(); } catch (err) { toast('Fichier de sauvegarde invalide'); }
  }),
  act: {
    exp: () => shareText(`versus-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(S.data)),
    reset: async () => { if (await confirmBox('Effacer tous tes decks, matchs et ta collection ? C’est définitif.', 'Tout effacer', true)) { await resetAll(); toast('Données effacées'); go('#/'); } }
  }
};

export let render = () => {};
export function setRender(fn) { render = fn; }
