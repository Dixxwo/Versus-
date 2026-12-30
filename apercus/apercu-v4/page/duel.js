// Duel de démonstration : interface façon table de duel (fiche, menu d'actions, phases, chaîne) et scénario court.
const Duel = (() => {
  let E, on = false, busy = true, run = 0, S, sel = null, resp = 'ON'; const $ = s => document.querySelector(s), ui = () => $('#ui');
  const I = (d, f) => `<svg viewBox="0 0 24 24" fill="${f ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    inv: I('<path d="M12 14V3M7.5 7.5 12 3l4.5 4.5"/><path d="M5 17l7-3 7 3-7 4z"/>'), set: I('<rect x="7" y="3" width="10" height="14" rx="1.5"/><path d="M12 6.5l2.5 3.5-2.5 3.5L9.500 10z"/><path d="M4 21h16"/>'), fx: I('<path d="M12 2l2.200 6.300L20.500 6l-3.200 5.500L22 15l-6.500.800L14 22l-3.500-5L5 19.500l1.300-5.800L2 10l6.300-1z"/>'),
    atk: I('<path d="M4 4l11 11M20 4L9 15M13 17l4-4M7 13l4 4M16 16l4 4M8 16l-4 4"/>'), inf: I('<circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.500v.1"/>'), log: I('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v3H9zM8.500 11h7M8.500 15h5"/>'), rep: I('<path d="M12 3a6 6 0 016 6c0 5 2 6 2 7H4c0-1 2-2 2-7a6 6 0 016-6zM10 20h4"/>'), gear: I('<path d="M5 7h14M5 12h14M5 17h14"/>'),
    draw: I('<rect x="4" y="7" width="10" height="13" rx="1.500"/><path d="M17 14V4M13.500 7L17 3.500 20.500 7"/>'), std: I('<path d="M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9"/>'), m1: I('<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M10.500 9.500L12.500 8v8"/>'), m2: I('<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M10 9.500a2 2 0 114 0c0 2-4 3.500-4 6h4"/>'), end: I('<path d="M6 21V4h11l-2.500 4 2.500 4H6"/>'), down: I('<path d="M6 9l6 6 6-6"/>') };
  const PH = [['draw', 'Pioche'], ['std', 'Attente'], ['main1', 'Main 1'], ['battle', 'Combat'], ['main2', 'Main 2'], ['end', 'Fin']], PN = { draw: 'Pioche', std: 'Attente', main1: 'Main 1', battle: 'Combat', main2: 'Main 2', end: 'Fin' }, PI = { draw: 'draw', std: 'std', main1: 'm1', battle: 'atk', main2: 'm2', end: 'end' };
  const wait = s => new Promise(r => gsap.delayedCall(s, r)), alive = r => { if (r !== run) throw 'quit'; };
  const done = tl => new Promise(r => tl.eventCallback('onComplete', r));
  function init(e) {
    E = e; ui().innerHTML = `<div id="tint"></div><div id="sts"></div><div id="ohand"></div><button id="ph" aria-label="Choisir la phase"></button>
      <div class="lp op"><img src="${E.A.av2}" alt=""><div><small>Adversaire</small><b>8000</b></div></div><div class="lp me"><img src="${E.A.av1}" alt=""><div><small>Dixxwo</small><b>8000</b></div></div>
      <button class="rd gear" data-u="gm" aria-label="Menu">${IC.gear}</button><div class="side"><button class="rd" data-u="rep" aria-label="Réponses aux effets adverses">${IC.rep}<small>ON</small></button><button class="rd" data-u="log" aria-label="Journal du duel">${IC.log}</button></div>
      <div id="hint"></div><div id="hand"></div><div id="menu" hidden></div><div id="chain"></div><div id="cap"></div><div id="rib"><b></b></div>
      <div class="pan" id="det" hidden><div></div></div><div class="pan" id="phs" hidden><div></div></div><div class="pan" id="ask" hidden><div></div></div><div class="pan" id="log" hidden><div></div></div><div class="pan" id="gm" hidden><div></div></div>`;
    ui().addEventListener('click', tap); E.stage.addEventListener('click', e2 => { if (on && busy && !e2.target.closest('button,.pan')) E.skip3D(); });
  }
  const show = (id, html) => { const p = $(id); if (html != null) p.firstElementChild.innerHTML = html; if (p.hidden) { p.hidden = false; gsap.fromTo(p, { opacity: 0, y: id === '#det' ? -20 : 24 }, { opacity: 1, y: 0, duration: .2, ease: 'power2.out', clearProps: 'transform' }); } }, hide = (...ids) => ids.forEach(i => { $(i).hidden = true; });
  const card = k => E.CARDS[k], my = k => S.field.find(f => f.k === k), foe = () => my('e'), log = s => { S.log.unshift(s); };
  // ---- affichage
  function sync() {
    E.setField(S.field); const L = E.stage.querySelector('.in');
    $('#sts').innerHTML = S.field.map(f => { const c = f.t === 'back' ? null : card(f.t), p = E.proj(E.Z(f.col, f.row)), x = p[0] * 100, y = (1 - p[1]) * 100, m = f.row === 1 || f.row === -1, can = !busy && acts(f).some(a => a[0] !== 'inf');
      return `<button class="hit${can && (S.phase === 'battle' || f.k === 'm') ? ' can' : ''}" data-f="${f.k}" style="left:${x}cqw;top:${y}cqh" aria-label="${c ? c.name : 'Carte face cachée'}"></button>` + (c && m ? `<span class="st${f.up_ ? ' up' : ''}" style="left:${x}cqw;top:${f.row > 0 ? y - 12.6 : y + 9.2}cqh">${c.atk + (f.up_ || 0)}<s>/${c.def}</s></span>` : ''); }).join('');
    $('#ph').innerHTML = `<i>Tour ${S.turn}</i>${PN[S.phase]}`; $('#ohand').innerHTML = `<span class="hc" style="background-image:url(${E.CARDS.back.url})!important"></span>`.repeat(S.oh);
    const H = $('#hand'), n = S.hand.length; H.innerHTML = S.hand.map((k, i) => { const a = busy ? [] : handActs(k); return `<button class="hc${a.some(z => z[0] === 'act') ? ' can fx' : a.length ? ' can' : ''}" data-h="${i}" style="background-image:url(${card(k).url})!important" aria-label="${card(k).name}"></button>`; }).join('');
    [...H.children].forEach((e, i) => gsap.set(e, { rotation: (i - (n - 1) / 2) * 2.2, y: Math.abs(i - (n - 1) / 2) * 3 })); E.kick();
  }
  const hint = s => { const h = $('#hint'); h.textContent = s || ''; h.style.display = s ? '' : 'none'; };
  async function ribbon(s, col = '#ffb12a', snd = 'ui_open') { const r = $('#rib'); r.style.setProperty('--l', col); r.firstChild.textContent = s; E.sfx(snd, .6); await done(gsap.timeline().set(r, { opacity: 1, scaleY: 0 }).to(r, { scaleY: 1, duration: .16, ease: 'power3.out' }).fromTo(r.firstChild, { xPercent: 45, opacity: 0 }, { xPercent: 0, opacity: 1, duration: .3, ease: 'power4.out' }, .06).to(r.firstChild, { xPercent: -45, opacity: 0, duration: .24, ease: 'power3.in' }, .85).to(r, { scaleY: 0, duration: .14 }, 1.02).set(r, { opacity: 0 })); }
  function lp(who, to) { const b = $(`.lp.${who} b`), o = { v: S.lp[who] }; S.lp[who] = to; E.sfx('lp_down', .8); gsap.timeline().to(o, { v: to, duration: .8, ease: 'power2.out', onUpdate: () => { b.textContent = Math.round(o.v); } }).fromTo(b, { color: '#ff5a4a', scale: 1.25 }, { color: '#fff3cf', scale: 1, duration: .8 }, 0); }
  const tint = (c, a) => { $('#tint').style.background = c; gsap.to('#tint', { opacity: a, duration: .25 }); };
  const detail = k => { const c = card(k); if (!c) return; $('#det').style.setProperty('--c', c.col); show('#det', `<img src="${c.url}" alt=""><div><h3>${c.name}</h3><p class="ty">${c.type}${c.lv ? ` &nbsp; Niveau ${c.lv} &nbsp; ATK ${c.atk} / DEF ${c.def}` : ''}</p><p>${c.fx}</p></div>`); };
  // ---- actions possibles
  const main = () => S.phase === 'main1' || S.phase === 'main2', isM = k => /^mat/.test(k);
  function handActs(k) {
    if (!main()) return []; if (isM(k)) return S.summoned ? [] : [['inv', 'Invoquer'], ...(my('q') ? [] : [['set', 'Poser']])];
    if (my('m')) return []; if (k === 'rite') return my('a') && my('b') ? [['act', 'Activer']] : []; return k === 'magie' ? [['act', 'Activer'], ['set', 'Poser']] : [];
  }
  function acts(f) { const a = []; if (S.phase === 'battle' && f.row === -1 && f.t !== 'back' && !f.hit && foe()) a.push(['atk', 'Attaquer']); if (main() && f.k === 'm' && f.t === 'back') a.push(['act', 'Activer']); if (f.t !== 'back' || f.row < 0) a.push(['inf', 'Détails']); return a; }
  function menu(list, x, y) { const m = $('#menu'), L = { inv: 'inv', set: 'set', act: 'fx', atk: 'atk', inf: 'inf' }; m.innerHTML = list.map(([a, l]) => `<span><button class="rd${a === 'act' || a === 'atk' ? ' hot' : ''}" data-m="${a}" aria-label="${l}">${IC[L[a]]}</button>${l}</span>`).join(''); m.hidden = false; m.style.left = Math.min(78, Math.max(22, x)) + 'cqw'; m.style.top = y + 'cqh'; gsap.fromTo(m, { opacity: 0, scaleY: .3 }, { opacity: 1, scaleY: 1, duration: .16, ease: 'power2.out' }); gsap.fromTo(m.children, { scale: .5 }, { scale: 1, duration: .25, ease: 'back.out(2)', stagger: .05 }); }
  const drop = () => { sel = null; hide('#menu', '#det', '#phs', '#log', '#gm'); [...$('#hand').children].forEach((e, i, a) => gsap.to(e, { y: Math.abs(i - (a.length - 1) / 2) * 3, scale: 1, duration: .15 })); };
  // ---- gestes
  function tap(ev) {
    const b = ev.target.closest('button'); if (!b) { if (!busy && !ev.target.closest('.pan')) drop(); return; } ev.stopPropagation(); const d = b.dataset;
    if (d.u === 'rep') { resp = resp === 'ON' ? 'OFF' : 'ON'; b.querySelector('small').textContent = resp; E.sfx(resp === 'ON' ? 'ui_toggle_on' : 'ui_toggle_off', .6); return; }
    if (d.u === 'log') { const o = $('#log').hidden; if (!busy) drop(); o ? show('#log', '<h3>Journal</h3>' + (S.log.map(l => `<p>${l}</p>`).join('') || '<p>Rien pour l’instant.</p>')) : hide('#log'); return; }
    if (d.u === 'gm') return show('#gm', '<h3>Menu</h3><button class="bt" data-g="res">Recommencer</button><button class="bt" data-g="quit">Quitter la démo</button><button class="bt p" data-g="back">Reprendre</button>');
    if (d.g === 'res') return start(); if (d.g === 'quit') return quit(); if (d.g === 'back') return hide('#gm');
    if (d.a2) { ask_?.(d.a2 === 'y'); return; } if (b.id === 'lowb') { $('#ask').classList.toggle('low'); return; }
    if (busy) return; E.sfx('ui_click', .5);
    if (d.h != null) { const i = +d.h, k = S.hand[i], was = sel?.h === i; drop(); if (was) return; sel = { h: i, k }; gsap.to(b, { y: -b.offsetHeight * .42, scale: 1.12, duration: .18, ease: 'power2.out' }); detail(k); const a = handActs(k), r = 50 + (i - (S.hand.length - 1) / 2) * 7; if (a.length) menu(a, r, 47); hint(a.length ? '' : k === 'rite' ? 'Il te faut Loup de Braise et Âme des Flammes sur ton Terrain.' : isM(k) && main() ? 'Tu as déjà invoqué ou posé un monstre ce tour.' : ''); return; }
    if (d.f) { const f = my(d.f), was = sel?.f === f; drop(); if (was || !f) return; sel = { f }; const a = acts(f); if (!a.length) return; if (a.length === 1 && a[0][0] === 'inf') return detail(f.real || f.t); const p = E.proj(E.Z(f.col, f.row)); return menu(a, p[0] * 100, (1 - p[1]) * 100 - 42); }
    if (b.id === 'ph') { drop(); const ok = { main1: ['battle', 'end'], battle: ['main2', 'end'], main2: ['end'] }[S.phase] || []; return show('#phs', `<h3>Passer à quelle phase ?</h3><div class="phr">${PH.map(([k, l]) => `<button data-p="${k}" class="${k === S.phase ? 'now' : ok.includes(k) ? 'ok' : ''}" ${ok.includes(k) ? '' : 'disabled'}>${IC[PI[k]]}${l}</button>`).join('<u></u>')}</div><button class="bt" data-p="">Annuler</button>`); }
    if (d.p != null) { hide('#phs'); if (d.p) go(() => phase(d.p)); return; }
    if (d.m) { const s = sel; if (d.m === 'inf') { hide('#menu'); return detail(s.f.real || s.f.t); } drop(); go(() => doAct(d.m, s)); }
  }
  async function go(fn) { const r = run; busy = true; hint(''); sync(); try { await fn(r); alive(r); } catch (e) { if (e !== 'quit') throw e; return; } busy = false; guide(); sync(); }
  function guide() { hint(S.phase === 'battle' ? (S.field.some(f => acts(f).some(a => a[0] === 'atk')) ? 'Touche ton monstre pour attaquer.' : 'Touche le médaillon à droite pour changer de phase.') : S.hand.some(k => handActs(k).length) ? 'Touche une carte de ta main.' : 'Touche le médaillon à droite pour changer de phase.'); }
  let ask_ = null;
  const ask = (k, title, txt, yes) => new Promise(res => { show('#ask', `<button id="lowb" aria-label="Réduire">${IC.down}</button><h3>${title}</h3><div class="b"><img src="${card(k).url}" alt=""><div><p style="margin:0">${txt}</p><div class="r"><button class="bt" data-a2="n">Ne pas répondre</button><button class="bt p" data-a2="y">${yes}</button></div></div></div>`); $('#ask').classList.remove('low'); ask_ = v => { ask_ = null; hide('#ask'); E.sfx(v ? 'ui_confirm' : 'ui_back', .6); res(v); }; });
  const rmHand = k => S.hand.splice(S.hand.indexOf(k), 1), del = k => { S.field = S.field.filter(f => f.k !== k); };
  async function scene(id, r) { alive(r); sync(); await E.play3D(id); alive(r); }
  // ---- la chaîne
  const KC = { me: '#2f7dff', op: '#ff3a3a' };
  function layout(big) { const n = S.chain.length, tl = gsap.timeline(), sp = big ? 24 : 13; S.chain.forEach((l, i) => { const x = 50 + (i - (n - 1) / 2) * sp; tl.to(l.el, { left: x + 'cqw', top: big ? '44cqh' : '13cqh', scale: big ? .62 : .3, duration: .38, ease: 'power3.inOut' }, 0); if (l.cx) tl.to(l.cx, { left: x - sp / 2 + 'cqw', top: big ? '44cqh' : '13cqh', height: big ? '8cqh' : '4.6cqh', opacity: l.off ? .25 : 1, duration: .38 }, 0); }); return tl; }
  async function link(k, who, r) {
    alive(r); const n = S.chain.length + 1, el = document.createElement('div'); el.className = 'lk'; el.style.setProperty('--k', KC[who]); el.innerHTML = `<img class="rg" src="${E.A.bague}" alt=""><img class="im" src="${card(k).url}" alt=""><b class="nb">${n}</b><b class="xx">Annulé</b>`;
    const cx = n > 1 ? Object.assign(new Image(), { src: E.A.chaine, className: 'cx', alt: '' }) : null; if (cx) $('#chain').append(cx); $('#chain').append(el); const rg = el.children[0], im = el.children[1], nb = el.children[2];
    const cap = $('#cap'); cap.innerHTML = `Maillon ${n} : <b style="color:${who === 'me' ? '#9cc8ff' : '#ffa59c'}">${card(k).name}</b>`; log(`Maillon ${n} : ${card(k).name}${who === 'op' ? ' (adversaire)' : ''}`); tint(`radial-gradient(90% 70% at 50% ${who === 'me' ? 100 : 0}%,${KC[who]}77,transparent)`, 1);
    E.sfx('card_activate', .8); E.sfx('chain_link', 1, .28); gsap.set(cap, { opacity: 0 });
    await done(gsap.timeline().fromTo(im, { scale: .2, opacity: 0, rotationY: -160 }, { scale: 1, opacity: 1, rotationY: 0, duration: .42, ease: 'back.out(1.4)' }).fromTo(rg, { scale: 2.2, opacity: 0, rotation: -140 }, { scale: 1, opacity: 1, rotation: 0, duration: .42, ease: 'power3.in' }, .02).fromTo(nb, { scale: 4, opacity: 0 }, { scale: 1, opacity: 1, duration: .24, ease: 'power4.in' }, .26).to(el, { x: 5, duration: .035, yoyo: true, repeat: 5 }, .5).to(cap, { opacity: 1, duration: .2 }, .45).to(rg, { rotation: 40, duration: .85, ease: 'none' }, .45).to({}, { duration: .05 }, 1.3));
    alive(r); S.chain.push({ k, who, el, cx }); gsap.to(cap, { opacity: 0, duration: .2 }); tint('', 0); await done(layout(false)); alive(r);
  }
  // du dernier maillon au premier : il avance, l'anneau se brise, puis l'effet se joue
  async function resolve(effect, r) {
    alive(r); await ribbon('Résolution de la chaîne', '#ffd98a', 'chain_resolve'); alive(r); if (S.chain.length > 1) await done(layout(true));
    for (let i = S.chain.length - 1; i >= 0; i--) {
      alive(r); const l = S.chain[i], [rg, im, nb, xx] = l.el.children; E.sfx(l.off ? 'negate' : 'chain_resolve', .9, .1);
      const sh = Array.from({ length: 8 }, (_, j) => { const c = rg.cloneNode(); const a = j * 45, b = a + 45, p = d => `${50 + 75 * Math.cos(d * Math.PI / 180)}% ${50 + 75 * Math.sin(d * Math.PI / 180)}%`; c.style.clipPath = `polygon(50% 50%,${p(a)},${p(b)})`; c.style.opacity = 0; l.el.append(c); return c; });
      const tl = gsap.timeline().to(l.el, { left: '50cqw', top: '44cqh', scale: 1, zIndex: 5, duration: .3, ease: 'power3.out' }); S.chain.slice(0, i).forEach(o => tl.to(o.el, { opacity: .35, duration: .2 }, 0)); if (l.off) tl.to(im, { filter: 'grayscale(1) brightness(.5)', duration: .2 }, .25).fromTo(xx, { scale: 2.4, opacity: 0 }, { scale: 1, opacity: 1, duration: .2, ease: 'power3.in' }, .3);
      tl.to(nb, { scale: 1.35, duration: .14 }, .42).set(rg, { opacity: 0 }, .56).set(sh, { opacity: 1 }, .56).to(sh, { x: j => Math.cos((j * 45 + 22) * Math.PI / 180) * 160, y: j => Math.sin((j * 45 + 22) * Math.PI / 180) * 130, rotation: () => gsap.utils.random(-120, 120), opacity: 0, duration: .55, ease: 'power2.out' }, .56).to(nb, { scale: 2.4, opacity: 0, duration: .3, ease: 'power2.out' }, .56);
      if (l.cx) tl.to(l.cx, { opacity: 0, duration: .2 }, .5); tl.to(l.el, { opacity: 0, scale: l.off ? .8 : 1.15, duration: .25 }, l.off ? 1.15 : .8); await done(tl); alive(r); l.el.remove(); l.cx?.remove(); S.chain.pop();
      if (S.chain.length) gsap.set(S.chain.map(o => [o.el, o.cx]).flat().filter(Boolean), { visibility: 'hidden' }); if (!l.off) await effect(l, i); alive(r); if (S.chain.length) gsap.set(S.chain.map(o => [o.el, o.cx]).flat().filter(Boolean), { visibility: 'visible', opacity: 1 });
    }
  }
  // ---- actions
  async function doAct(a, s) {
    const r = run;
    if (a === 'inv') { const k = s.k, A = k === 'matA'; rmHand(k); S.summoned = 1; log(`Tu invoques ${card(k).name}.`); await scene(A ? 'normaleA' : 'normaleB', r); S.field.push({ k: A ? 'a' : 'b', t: k, col: A ? -1 : 1, row: -1 }); return; }
    if (a === 'set') { const M = isM(s.k); rmHand(s.k); if (M) S.summoned = 1; log('Tu poses une carte.'); await scene(M ? 'poserM' : 'poser', r); S.field.push(M ? { k: 'q', t: 'back', real: s.k, col: 2, row: -1, up: Math.PI / 2 } : { k: 'm', t: 'back', real: s.k, col: 1, row: -2 }); return; }
    if (a === 'act') {
      const k = s.k || s.f.real; if (s.k) { rmHand(k); await scene(k === 'rite' ? 'activerR' : 'activer', r); S.field.push({ k: 'm', t: k, col: 1, row: -2 }); } else { s.f.t = k; E.sfx('card_flip_up'); } sync(); S.chain = []; await link(k, 'me', r);
      if (k === 'magie' && my('F')) { my('F').t = 'voile'; sync(); await link('voile', 'op', r);
        if (my('s') && resp === 'ON') { my('s').glow = [2.4, 1.6, .5]; sync(); const y = await ask('piege', 'Répondre à la chaîne ?', '« Voile du Néant » va annuler ta Carte Magie. Veux-tu activer « Tour des Maudits » ?', 'Activer l’effet'); alive(r); delete my('s').glow; if (y) { my('s').t = 'piege'; sync(); await link('piege', 'me', r); } } }
      const buff = () => { S.field.forEach(f => { if (f.row === -1 && f.t !== 'back') f.up_ = (f.up_ || 0) + 500; }); };
      await resolve(async (l, i) => {
        if (l.k === 'piege') { await scene('piege', r); del('s'); S.chain[i - 1].off = 1; del('F'); log('Tour des Maudits annule Voile du Néant.'); sync(); }
        else if (l.k === 'voile') { S.chain[i - 1].off = 1; del('F'); log('Voile du Néant annule Appel du Brasier.'); sync(); }
        else if (l.k === 'magie') { await scene('magieR', r); del('m'); buff(); log('Tes monstres gagnent 500 ATK.'); sync(); E.sfx('lp_up', .7); }
        else { await scene('riteR', r); del('m'); await scene('fusion', r); del('a'); del('b'); S.field.push({ k: 'd', t: 'fusion', col: 0, row: -1 }); log('Dragon d’Obsidienne est invoqué par Fusion !'); }
      }, r); if (my('m') && my('m').t !== 'back') del('m'); return;
    }
    if (a === 'atk') { const f = s.f, d = card(f.t).atk + (f.up_ || 0) - card('foe').atk; f.hit = 1; log(`${card(f.t).name} attaque Aile du Néant : ${d} dommages.`); await scene(f.k === 'd' ? 'attaqueF' : f.k === 'a' ? (f.up_ ? 'attaqueB' : 'attaqueA') : f.up_ ? 'attaqueD' : 'attaqueC', r); del('e'); sync(); lp('op', S.lp.op - d); await wait(.9); if (f.k === 'd') await fin(r); }
  }
  async function phase(p) {
    const r = run; S.phase = p; sync(); await ribbon({ battle: 'Phase de Combat', main2: 'Main Phase 2', end: 'Fin du Tour' }[p], p === 'battle' ? '#ff5a3a' : '#ffb12a', p === 'battle' ? 'atk_declare' : 'ui_open'); alive(r); if (p !== 'end') return;
    if (S.turn > 1) return fin(r); S.field.forEach(f => { delete f.up_; delete f.hit; }); await ribbon('Tour de l’adversaire', '#ff3a3a'); alive(r); if (!foe()) { S.oh--; sync(); await scene('normaleF', r); S.field.push({ k: 'e', t: 'foe', col: 0, row: 1, up: Math.PI }); log('L’adversaire invoque Aile du Néant.'); sync(); await wait(.5); } else await wait(.6);
    S.turn = 2; await draw('piocheR', 'rite', r);
  }
  // brassage d'une main : dos visible, on rassemble, on mêle, on redéploie (ton ordre à toi ne change pas)
  async function mix_(id) {
    const C = [...$(id).children]; if (C.length < 2 || matchMedia('(prefers-reduced-motion:reduce)').matches) return; const b = C.map(c => c.style.backgroundImage), mid = (C[0].offsetLeft + C.at(-1).offsetLeft) / 2, dos = `url(${E.CARDS.back.url})`, set = (c, u) => c.style.setProperty('background-image', u, 'important'), x = i => mid - C[i].offsetLeft, rot = C.map(c => gsap.getProperty(c, 'rotation')); E.sfx('card_shuffle', .9, .15);
    const tl = gsap.timeline().to(C, { scaleX: 0, duration: .09, ease: 'power1.in' }).add(() => C.forEach(c => set(c, dos))).to(C, { scaleX: 1, duration: .09, ease: 'power1.out' }).to(C, { x, rotation: 0, duration: .13, ease: 'power2.in' });
    for (let r = 0; r < 3; r++) tl.to(C, { x: i => x(i) + ((i + r) % 2 ? 1 : -1) * C[0].offsetWidth * .55, duration: .07, ease: 'power2.out' }).add(() => C.forEach((c, i) => { c.style.zIndex = (i * 2 + r) % C.length; })).to(C, { x, duration: .07, ease: 'power2.in' });
    tl.add(() => C.forEach(c => { c.style.zIndex = ''; })).to(C, { x: 0, rotation: i => rot[i], duration: .18, ease: 'back.out(1.4)' }).to(C, { scaleX: 0, duration: .08 }).add(() => C.forEach((c, i) => set(c, b[i]))).to(C, { scaleX: 1, duration: .1 }); await done(tl);
  }
  async function draw(id, k, r) { S.phase = 'draw'; S.summoned = 0; sync(); await ribbon('À toi de jouer !', '#4a9bff'); alive(r); await ribbon('Phase de Pioche', '#ffd98a'); await scene(id, r); S.hand.push(k); log(`Tu pioches ${card(k).name}.`); S.phase = 'main1'; sync(); const e = $('#hand').lastChild; await done(gsap.timeline().from(e, { y: 60, opacity: 0, duration: .25, ease: 'back.out(1.6)' })); await mix_('#hand'); alive(r); await ribbon('Main Phase 1', '#ffb12a'); }
  async function fin(r) { alive(r); await wait(.4); alive(r); show('#gm', '<h3>Fin de la démonstration</h3><button class="bt p" data-g="res">Rejouer</button><button class="bt" data-g="quit">Quitter</button>'); }
  function start() {
    run++; on = true; busy = true; ask_ = null; E.idle(); gsap.killTweensOf('#rib,#rib b,#cap,#tint'); gsap.set('#rib,#cap,#tint', { opacity: 0 }); $('#chain').innerHTML = ''; hide('#gm', '#ask', '#menu', '#det', '#phs', '#log'); E.stage.classList.remove('cmp'); E.stage.classList.add('big', 'duel'); document.body.style.overflow = 'hidden';
    S = { turn: 1, phase: 'draw', hand: ['matA', 'matB'], oh: 4, lp: { me: 8000, op: 8000 }, log: [], chain: [], summoned: 0, field: [{ k: 's', t: 'back', real: 'piege', col: -1, row: -2 }, { k: 'e', t: 'foe', col: 0, row: 1, up: Math.PI }, { k: 'F', t: 'back', col: 0, row: 2, up: Math.PI }] };
    $('.lp.me b').textContent = $('.lp.op b').textContent = 8000; go(async r => { try { await E.audio(); } catch {} alive(r); await draw('pioche', 'magie', r); });
  }
  function quit() { run++; on = false; busy = true; ask_ = null; E.stage.classList.remove('big', 'duel'); document.body.style.overflow = ''; E.setField(E.GALLERY); E.setStat(null); E.idle(); $('#chain').innerHTML = ''; }
  return { init, start, quit, get on() { return on; }, get state() { return { S, busy }; }, tapSel: s => $(s)?.click() };
})();
