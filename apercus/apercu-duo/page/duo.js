// Interface de l'aperçu 2 contre 2 : joueurs, étiquettes de terrain, main, zoom de caméra.
const Duo = (() => {
  let E, view = 'all', auto = false, sel = -1; const $ = s => document.querySelector(s), HAND = ['foe', 'rituel', 'magie', 'piege', 'matB'];
  const ACT = [['duoMoi', 'J’invoque', 0], ['duoPote', 'Mon coéquipier attaque', 1], ['duoCroise', 'J’attaque le terrain voisin', 'all'], ['duoAdv', 'L’adversaire A invoque', 1], ['fusion', 'Ma Fusion', 'all']];
  const I = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = { all: I('<rect x="3" y="5" width="8" height="6" rx="1"/><rect x="13" y="5" width="8" height="6" rx="1"/><rect x="3" y="13" width="8" height="6" rx="1"/><rect x="13" y="13" width="8" height="6" rx="1"/>'), cam: I('<path d="M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3"/><circle cx="12" cy="12" r="3.200"/>'), end: I('<path d="M6 6l12 12M18 6L6 18"/>'), nxt: I('<path d="M8 5l10 7-10 7z"/>') };
  const raw = p => { const k = { ...E.VW }; Object.assign(E.VW, { x: .5, y: .5, z: 1 }); const q = E.proj(p, 0); Object.assign(E.VW, k); return q; };
  function look(v, d = .55) {
    view = v; const t = v === 'all' ? { x: .5, y: .5, z: 1 } : (() => { const q = raw([(v ? 1 : -1) * E.OFF, -.10, 0]); const m = .5 / 1.5; return { x: Math.min(1 - m, Math.max(m, q[0])), y: q[1], z: 1.5 }; })();
    document.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(v))); gsap.to(E.VW, { ...t, duration: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : d, ease: 'power3.inOut', overwrite: true, onUpdate: labels, onComplete: labels }); E.kick();
  }
  const pc = p => { const q = E.proj(p, 0); return [q[0] * 100, (1 - q[1]) * 100]; };
  function labels() {
    const z = E.VW.z, out = E.GALLERY.map(f => { const c = E.CARDS[f.t]; if (!c?.atk || Math.abs(f.row) !== 1) return ''; const p = E.Z(f.col, f.row), [x, y] = pc([p[0] + (f.ct ? E.OFF : -E.OFF), p[1], p[2]]); return `<span class="st" data-k="${f.k}" style="left:${x}cqw;top:${f.row > 0 ? y - 9.3 * z : y + 6.3 * z}cqh;font-size:${3 * z}cqh">${c.atk}${z > 1.25 ? `<s>/${c.def}</s>` : ''}</span>`; });
    const T = [['Adversaire B', -1, 2.02, 0], ['Adversaire A', 1, 2.02, 0], ['Toi', -1, -2.10, 1, .55], ['Coéquipier', 1, -2.10, 1, -.2]].map(([n, s, y, us, dx = 0], i) => { const [x, t] = pc([s * E.OFF + dx, y, .2]); return `<span class="tg${us ? ' nous' : ''}${i === 2 ? ' on' : ''}" style="left:${x}cqw;top:${t}cqh">${n}</span>`; });
    $('#sts').innerHTML = E.playing() ? T.join('') : out.join('') + T.join(''); E.kick();
  }
  const detail = k => { const c = E.CARDS[k], d = $('#det'); d.style.setProperty('--c', c.col); d.firstElementChild.innerHTML = `<img src="${c.url}" alt=""><div><h3>${c.name}</h3><p class="ty">${c.type}${c.lv ? ` &nbsp; ATK ${c.atk} / DEF ${c.def}` : ''}</p><p>${c.fx}</p></div>`; d.hidden = false; gsap.fromTo(d, { opacity: 0, y: -16 }, { opacity: 1, y: 0, duration: .2 }); };
  const drop = () => { sel = -1; $('#det').hidden = true; [...$('#hand').children].forEach((e, i) => gsap.to(e, { y: Math.abs(i - 2) * 3, scale: 1, duration: .15 })); };
  let turn = 0;
  async function run(id) { drop(); const a = ACT.find(x => x[0] === id); turn = ACT.indexOf(a) + 1; const me = ++run.n, back = view; if (auto && a[2] !== 'all') look(a[2], .45); setTimeout(labels, 30); if (id === 'fusion') gsap.to('#hand', { yPercent: 110, duration: .3, ease: 'power2.in' }); await E.play3D(id); gsap.to('#hand', { yPercent: 0, duration: .3, ease: 'power2.out' }); if (me !== run.n) return; if (auto && a[2] !== 'all') look(back === a[2] ? 'all' : back); labels(); }
  run.n = 0;
  function init(e) {
    E = e; const b = E.CARDS.back.url, mini = n => `<span class="mn">${`<i style="background-image:url(${b})"></i>`.repeat(n)}</span>`;
    $('#ui').innerHTML = `<div id="sts"></div><div class="lp op"><img src="${E.A.av2}" alt="Adversaire B"><div style="text-align:center"><small>Équipe adverse</small><b>16000</b></div><img src="${E.A.av4}" alt="Adversaire A"></div>
      <div class="lp me on"><img src="${E.A.av1}" alt=""><div><small>Dixxwo, ton équipe</small><b>16000</b></div></div><div class="lp co"><img src="${E.A.av3}" alt=""><div><small>Coéquipier</small>${mini(4)}</div></div>
      <div class="vw"><button class="rd" data-v="all" aria-label="Voir les 4 terrains">${IC.all}</button><button class="rd" id="au" aria-pressed="false" aria-label="Caméra automatique">${IC.cam}<small>OFF</small></button></div><div class="vw r"><button class="rd hot" id="nx" aria-label="Lancer l’exemple suivant">${IC.nxt}</button><button class="rd" data-a="big" id="cl" aria-label="Grand écran">${IC.end}</button></div>
      <div id="hand">${HAND.map((k, i) => `<button class="hc" data-h="${i}" style="background-image:url(${E.CARDS[k].url})!important" aria-label="${E.CARDS[k].name}"></button>`).join('')}</div><div class="pan" id="det" hidden><div></div></div>`;
    [...$('#hand').children].forEach((x, i) => gsap.set(x, { rotation: (i - 2) * 2, y: Math.abs(i - 2) * 3 }));
    $('.chips').innerHTML = ACT.map(([k, l]) => `<button data-d="${k}">${l}</button>`).join('');
    document.addEventListener('click', ev => {
      const t = ev.target.closest('[data-v],[data-d],[data-h],#au,#nx'); if (!t) { if (!ev.target.closest('#stage') || ev.target.closest('button,.pan')) return; if (E.playing()) return E.skip3D(); if (sel >= 0 || !$('#det').hidden) return drop(); const r = $('.in').getBoundingClientRect(), rot = E.stage.classList.contains('big') && innerHeight > innerWidth, x = rot ? (ev.clientY - r.top) / r.height : (ev.clientX - r.left) / r.width; return look(view === 'all' ? (x < .5 ? 0 : 1) : 'all'); }
      if (t.dataset.v) return look(t.dataset.v === 'all' ? 'all' : +t.dataset.v); if (t.dataset.d) return run(t.dataset.d); if (t.id === 'nx') return run(ACT[turn % ACT.length][0]);
      if (t.id === 'au') { auto = !auto; t.querySelector('small').textContent = auto ? 'AUTO' : 'OFF'; t.setAttribute('aria-pressed', auto); return; }
      const i = +t.dataset.h, was = sel === i; drop(); if (!was) { sel = i; gsap.to(t, { y: -t.offsetHeight * .4, scale: 1.1, duration: .18 }); detail(HAND[i]); }
    });
    look('all', 0); labels();
  }
  return { init, look, run };
})();
