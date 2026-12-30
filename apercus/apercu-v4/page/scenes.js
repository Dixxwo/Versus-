// Mises en scène du duel, écrites en timelines GSAP en pause : le moteur (scene.js) demande l'état à l'instant t.
// Chaque scène = { name, end (secondes), snd: [son, instant, volume, avance de l'impact dans le fichier], draw(t, horloge) }
const LIST = [['normale', 'Normale'], ['speciale', 'Spéciale'], ['fusion', 'Fusion'], ['synchro', 'Synchro'], ['xyz', 'Xyz'], ['link', 'Lien'], ['rituel', 'Rituel'], ['poser', 'Poser une carte'], ['magie', 'Magie'], ['piege', 'Piège'], ['attaque', 'Attaque'], ['destruction', 'Destruction'], ['bannir', 'Bannir'], ['pioche', 'Pioche'], ['melange', 'Mélange du Deck'], ['melangeMain', 'Mélange des mains']];
const SCENES = {};
function buildScenes(V) {
  const { PX, FK, stack, T, MID, SY, TG, C0, FACE, FLAT, FX, D, H, CS, SN, Z, ss, cl, mix, h1, put, card, rest, frame, drawPts, ringFx, beamFx, raysFx, txt, stats, still } = V;
  gsap.registerPlugin(SplitText, CustomEase); gsap.ticker.lagSmoothing(0);
  CustomEase.create('abat', 'M0,0 C0.5,-0.18 0.72,0.12 1,1'); // la carte recule un peu, puis s'abat d'un coup
  // familles de couleurs : A = énergie, B = accent, SH = onde de choc, H = cœur du rayon, me = lumière sur le plateau
  const K = {
    or: { A: [.9, .5, .12], B: [1.5, .95, .4], SH: [2.6, 1.6, .6], H: [5, 4, 2.6], ray: [1.5, .7, .16], light: [1, .62, .25], gc: [2.4, 1.3, .4] },
    blanc: { A: [.55, .6, .8], B: [1.5, 1.2, .75], SH: [2.4, 2.2, 1.9], H: [5, 4.8, 4.4], ray: [.7, .8, 1.3], light: [.8, .8, .95], gc: [1.9, 1.8, 1.7] },
    vert: { A: [.06, 1.1, .5], B: [.8, 1.5, 1.05], SH: [1.3, 2.8, 2], H: [3.6, 5, 4.4], ray: [.1, 1.3, .65], light: [.22, 1, .6], gc: [.5, 2.6, 1.5] },
    nuit: { A: [.5, .3, 1], B: [1.6, 1, .3], SH: [2.5, 1.7, .7], H: [5, 3.8, 2], ray: [.35, .2, .8], light: [.95, .6, .3], gc: [2.4, 1.5, .5] },
    bleu: { A: [.05, .42, 1.5], B: [.5, 1.2, 1.8], SH: [.9, 2, 3.2], H: [3, 4.4, 5.4], ray: [.08, .5, 1.8], light: [.15, .5, 1], gc: [.5, 1.5, 3] },
    sacre: { A: [.14, .28, 1.5], B: [1.3, .95, .45], SH: [1.1, 1.6, 3], H: [3.4, 4, 5.4], ray: [.16, .3, 1.7], light: [.28, .42, 1], gc: [.7, 1.1, 3] },
    jade: { A: [.03, .9, .72], B: [.7, 1.5, 1.1], SH: [.8, 2.6, 2.1], H: [3, 5, 4.4], ray: [.05, 1, .8], light: [.12, .9, .72], gc: [.4, 2.3, 1.8] },
    maudit: { A: [1.15, .06, .5], B: [1.6, .5, .9], SH: [2.9, .6, 1.5], H: [5.2, 3, 4], ray: [1.4, .1, .6], light: [1, .16, .5], gc: [2.8, .5, 1.4] },
    feu: { A: [1.5, .3, .04], B: [1.8, 1, .25], SH: [3.2, 1.2, .3], H: [5.2, 3.6, 1.8], ray: [1.6, .4, .06], light: [1, .4, .12], gc: [3, 1, .25] }
  };
  const mul = (v, k) => v.map(x => x * k), front = (d_, dy = .06, d = d_ * FK) => ({ x: 0, y: -D + CS * d, z: H - SN * d + dy });
  const HAND = { x: .25, y: -1.95, z: 1.1 }, S = { x: 0, y: TG[1], z: FLAT };
  const kind = $q('#kind'); let split = null, shown = '';
  function $q(s) { return document.querySelector(s); }
  // état animable d'une carte
  const mkCard = (tex, p) => ({ tex, back: null, x: 0, y: 0, z: FLAT, th: 0, yaw: 0, roll: 0, sc: 1, lit: .5, own: 0, gl: 0, dis: 0, al: 1, sh: 9, kx: 1, ky: 1, on: 1, ...p });
  // atelier : crée une scène à partir d'une fonction qui remplit la timeline
  function scene(id, name, end, col, build) {
    const c = K[col], g = { scene: 0, gap: 0, cut: 0, core: 0, zoom: 0, me: 0, foe: 0 }, tl = gsap.timeline({ paused: true, defaults: { duration: .5, ease: 'power2.inOut' } });
    const q = { id, name, end, c, g, tl, cards: [], rings: [], beams: [], hits: [], flashes: [], parts: [], under: [], over: [], skip: '', foc: TG, snd: [], title: null, label: null, stat: null, light: null };
    build(q); tl.to({}, { duration: .01 }, end);
    q.draw = (t, clk) => {
      tl.time(t, true); V.setStat(q.statPos || null); const dec = (L, k) => L.reduce((m, [a, p = 1]) => t > a ? Math.max(m, p * Math.exp(-(t - a) * k)) : m, 0), fl = dec(q.flashes, 6), hit = dec(q.hits, 5), fk = .9 + .1 * Math.sin(clk * 29), lc = q.light || c.light;
      const me = (g.me + (q.foeSide ? 0 : fl * 3 + hit * 2.6)) * fk * mix(.5, 1, FX), foe = (g.foe + (q.foeSide ? fl * 3 + hit * 2.6 : 0)) * fk * mix(.5, 1, FX);
      const drawCard_ = (k, lit) => { if (!k.on || k.al <= .001) return; card(k.tex, k.back || T.back, [k.x, k.y, k.z], k.th, k.yaw, k.roll, k.sc, { shadow: .75 * cl(1 - k.z * .8), lit: k.own ? k.lit : mix(lit, .62, cl(k.z * 2)), gl: k.gl, gc: k.gc || c.gc, dis: k.dis, al: k.al, sh: k.sh, kx: k.kx, ky: k.ky }); };
      frame({ scene: g.scene, gap: g.gap, fl, hit, cut: g.cut, core: g.core, zoom: g.zoom + hit * .04, me: mul(lc, me), foe: mul(lc, foe), foc: q.foc, noDeck: q.noDeck }, clk, lit => {
        rest(lit, q.skip); for (const r of q.rings) if (r.a > .003) ringFx({ A: c.A, B: c.B, SH: c.SH, t: clk, ...r, shock: r.s ? .95 * (1 - Math.exp(-r.s * 3.2)) : 0, sa: r.s ? Math.exp(-r.s * 3.4) * .75 * FX : 0, a: r.a });
        q.under.forEach(f => f(t, clk, lit)); q.cards.filter(k => !k.top).forEach(k => drawCard_(k, lit));
      }, lit => {
        for (const b of q.beams) if (b.a > .003) beamFx({ A: c.A, B: c.B, H: c.H, t: clk, ...b, a: b.a * mix(.4, 1, FX) });
        if (g.cut > 0) raysFx({ A: c.ray, B: mul(c.B, 1.5), H: c.A, t: clk, a: g.cut });
        if (g.core > .01) { const o = q.corePos || C0; put(...o, 330 * g.core, ...mul(c.A, 1.5), g.core * .8); put(...o, 160 * g.core, ...c.H, g.core); }
        drawPts(); q.over.forEach(f => f(t, clk, lit)); q.cards.filter(k => k.top).forEach(k => drawCard_(k, lit));
      }, () => q.parts.forEach(f => f(t, clk)));
      titles(q, t);
    };
    SCENES[id] = q;
  }
  // titre lettre par lettre (SplitText)
  let titleTl = null;
  function titles(q, t) {
    const w = q.title;
    if (w && t > w.at && t < w.at + w.d) {
      if (shown !== q.id) { split?.revert(); kind.textContent = w.s; split = SplitText.create(kind, { type: 'chars', aria: 'none' }); shown = q.id; titleTl = gsap.timeline({ paused: true }).fromTo(split.chars, { opacity: 0, yPercent: 60, scale: 1.7 }, { opacity: 1, yPercent: 0, scale: 1, duration: still ? .01 : .3, ease: 'back.out(1.8)', stagger: { amount: still ? 0 : .22, from: 'center' } }, 0); }
      titleTl.time(t - w.at, true); kind.style.opacity = 1 - ss(w.at + w.d - .22, w.at + w.d, t); kind.style.transform = `translate(-50%,0) scale(${1 + (t - w.at) * .05})`; kind.style.textShadow = `0 0 .25em ${w.c},0 0 .9em ${w.c},0 .05em .1em #000`;
    } else { kind.style.opacity = 0; if (shown && (!w || t < w.at)) { split?.revert(); split = null; shown = ''; } }
    const n = q.label; txt('#name', n ? ss(n.at, n.at + .25, t) * (1 - ss(n.at + n.d - .2, n.at + n.d, t)) : 0, n ? `translateY(${(1 - ss(n.at, n.at + .3, t)) * 40}%)` : '', n?.s);
    const s = q.stat; s ? stats(ss(s.at, s.at + .2, t), ss(s.at, s.at + .6, t), s.atk, s.def) : txt('#atk', 0);
  }
  const TC = { or: '#c98412', blanc: '#8fa6d8', vert: '#12b46a', nuit: '#c48a1e', bleu: '#1a7dff', sacre: '#2f55ff', jade: '#0cae90', maudit: '#e0156e', feu: '#ff5a12' };
  // ---- particules (toutes calculées à partir de t : on peut avancer, reculer, ralentir)
  const burst = (q, at, o, n = 700, pow = 1, seed = 0) => q.parts.push((t, c) => { const b = t - at; if (b <= 0 || b > 2.2) return; const { A, B } = q.c; for (let i = 0; i < n; i++) { const L = .6 + h1(i + seed) * 1.4, f = b / L; if (f > 1) continue; const an = h1(i + 1 + seed) * 6.283, el = h1(i + 2) * 1.5 - .35, v = pow * (1.1 + h1(i + 3) * 3.4) * (1 - Math.exp(-b * 2.6)) / 1.6, k = h1(i + 4) > .45 ? mul(B, 2.2) : mul(A, 2.4); put(o[0] + Math.cos(an) * Math.cos(el) * v, o[1] + Math.sin(an) * Math.cos(el) * v * .8, Math.max(.02, o[2] + Math.sin(el) * v - b * b * .35), (13 + 28 * h1(i + 6) ** 3) * (1 - f * .6), ...k, (1 - f) * (.7 + .5 * Math.sin(c * 20 + i))); } });
  const crown = (q, at, o, n = 420, pow = 1) => q.parts.push(t => { const d = t - at; if (d <= 0 || d > 1.5) return; const { A, B } = q.c; for (let i = 0; i < n; i++) { const L = .45 + h1(i) * .95, f = d / L; if (f > 1) continue; const an = i / n * 6.283 * 7, v = pow * (.3 + h1(i + 3) * 1.4) * (1 - Math.exp(-d * 4)); put(o[0] + Math.cos(an) * (.2 + v), o[1] + Math.sin(an) * (.25 + v * .75), Math.max(.02, h1(i + 4) * 2.4 * pow * d - 2.4 * d * d), (11 + 20 * h1(i + 9)) * (1 - f * .5), ...(h1(i + 5) > .6 ? mul(A, 2.4) : mul(B, 2.2)), 1 - f); } });
  const inhale = (q, a, b, o, n = 420, R0 = 1.2) => q.parts.push(t => { if (t < a || t > b + .05) return; const { A, B } = q.c; for (let i = 0; i < n; i++) { const s = a + h1(i) * (b - a - .5), f = (t - s) / .5; if (f < 0 || f > 1) continue; const an = h1(i + 5) * 6.28 + f * f * 4, r = (1 - f * f) * (R0 * .8 + h1(i + 8) * R0); put(o[0] + Math.cos(an) * r, o[1] + Math.sin(an) * r * .6, mix(h1(i + 4) * 1.7, o[2], f), 14 + 14 * h1(i + 6), ...(h1(i + 2) > .55 ? mul(B, 2) : mul(A, 2.2)), ss(0, .2, f) * .9); } });
  const aura = (q, at, o, n = 60, w = .55) => q.parts.push((t, c) => { if (t < at) return; for (let i = 0; i < n; i++) { const L = 1.1 + h1(i), f = (c / L + h1(i + 3)) % 1; put(o[0] + (h1(i + 5) - .5) * w, o[1] + (h1(i + 6) - .5) * w * 1.3, f * .9, 12 * (1 - f) + 4, ...mul(q.c.A, 1.5), (1 - f) * .55 * ss(at, at + .5, t)); } });
  // traînée derrière une carte : on relit la timeline un peu plus tôt
  const trail = (q, k, a, b, n = 90, size = 34) => { const P = []; q.bake = q.bake || []; q.bake.push([k, a, b, P]); q.parts.push(t => { if (t < a || t > b + .35 || !P.length) return; for (let j = 0; j < n; j++) { const u = t - j * .0042; if (u < a || u > b) continue; const f = (u - a) / (b - a) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)), m = f - i, p = P[i].map((v, z) => mix(v, P[i + 1][z], m)), g = 1 - j / n; put(p[0] + (h1(j) - .5) * .16, p[1] + (h1(j + 31) - .5) * .16, p[2] + (h1(j + 62) - .5) * .16, size * g + 5, ...(j % 3 ? mul(q.c.A, 1.7) : mul(q.c.B, 1.8)), g * g * .5); } }); };
  // ---- briques de mise en scène
  const ringOn = (q, r, at, d = .8) => { const o = { st: 0, k: 0, a: 0, s: 0, ...r }; q.rings.push(o); q.tl.to(o, { k: 1, duration: d, ease: 'power2.out' }, at).to(o, { a: r.pow || 1, duration: d * .6 }, at); return o; };
  const shock = (q, at, r = {}) => { const o = { st: 0, k: 0, a: .001, s: 0, z: .03, ...r }; q.rings.push(o); q.tl.set(o, { a: .02 }, at).fromTo(o, { s: 0 }, { s: 1.6, duration: 1.6, ease: 'none', immediateRender: false }, at).set(o, { a: 0 }, at + 1.6); };
  const slam = (q, k, at, to = S, d = .34) => { q.tl.to(k, { x: to.x, y: to.y, z: FLAT, th: 0, yaw: 0, roll: to.roll || 0, sc: 1, duration: d, ease: 'abat' }, at); const h = at + d; q.hits.push([h, q.hitPow || 1]); shock(q, h, { x: to.x, y: to.y }); crown(q, h, [to.x, to.y, 0]); q.tl.fromTo(k, { gl: 1.8 }, { gl: .22, duration: .9, ease: 'power2.out', immediateRender: false }, h); q.tl.set(k, { top: 0 }, h); return h; };
  // révélation face caméra, puis la carte s'abat sur sa case
  function reveal(q, at, k, titre, nom, atk, def, col) {
    const { tl, g } = q; q.flashes.push([at, 1]); Object.assign(k, { on: 0, top: 1, own: 1, ...front(5.4), th: FACE, yaw: -4.7, sc: .5, lit: .95 });
    const b = { a: 0, w: .2 }; q.beams.push(b); tl.to(g, { gap: 0, core: 0, zoom: .04, duration: .12 }, at).set(b, { a: .55 }, at).to(b, { w: 1, duration: .2, ease: 'power3.out' }, at).to(b, { a: 0, w: .4, duration: 1.3, ease: 'power2.out' }, at + .1);
    tl.set(k, { on: 1 }, at).to(k, { ...front(4.05), sc: 1.92, duration: .7, ease: 'power3.out' }, at).to(k, { yaw: 0, duration: .8, ease: 'power3.out' }, at).to(k, { lit: .62, duration: .7 }, at).fromTo(k, { gl: 1.8 }, { gl: .12, duration: .8, ease: 'power2.out', immediateRender: false }, at).fromTo(k, { sh: -2.6 }, { sh: 2.6, duration: .7, ease: 'none', immediateRender: false }, at + .65).set(k, { sh: 9 }, at + 1.4);
    tl.to(g, { cut: 1, duration: .35 }, at + .08).to(g, { cut: 0, zoom: 0, duration: .25 }, at + 1.5); burst(q, at, C0, 800); shock(q, at);
    q.title = { s: titre, at: at + .02, d: .85, c: TC[col] }; q.label = { s: nom, at: at + .75, d: .85 };
    const h = slam(q, k, at + 1.48); tl.to(g, { scene: 0, me: .28, duration: .9 }, h + .2); for (const r of q.rings) if (r.pow) tl.to(r, { a: 0, duration: .7 }, h + .3);
    tl.to(k, { lit: .5, duration: .6 }, h); aura(q, h, TG); q.stat = { at: h + .15, atk, def }; return h;
  }
  const material = (q, tex, col) => { const k = mkCard(tex, { x: col * PX, y: -MID / 2 }); q.cards.push(k); return k; };

  // 1. Normale : la carte part de la main, tourne et s'abat (toute case, des deux côtés)
  const normale = (id, tex, col, row, atk, def, skip) => scene(id, 'Invocation Normale', 2, 'or', q => {
    const [x, y] = Z(col, row), foe = row > 0, up = foe ? Math.PI : 0, to = { x, y, roll: up }, k = mkCard(tex, foe ? { x: .1, y: 1.0, z: .8, th: .3, roll: up, sc: 1.2, lit: .62, own: 1, top: 1 } : { ...HAND, th: FACE, sc: 1.4, lit: .62, own: 1, top: 1 }); q.cards.push(k); q.skip = skip; q.hitPow = .75; q.foc = q.statPos = [x, y, 0]; q.foeSide = foe;
    q.tl.from(k, { y: foe ? 2.9 : -2.8, duration: .32, ease: 'power3.out' }, 0).to(k, { x: x * .6, y: y - (foe ? .8 : .1), z: foe ? 1.2 : 1.7, duration: .5, ease: 'power2.out' }, .22).to(k, { yaw: Math.PI * 2, duration: .62, ease: 'power2.inOut' }, .2).set(k, { yaw: 0 }, .83);
    q.tl.to(q.g, { scene: .45, duration: .4 }, .1); const r = ringOn(q, { st: 1, r: 1.5, pow: .8, x, y }, .3, .45), h = slam(q, k, .8, to, .3); trail(q, k, .22, h); q.tl.to(q.g, { scene: 0, duration: .5 }, h + .1).to(r, { a: 0, duration: .5 }, h + .25).to(k, { lit: .47, gl: 0, duration: .4 }, h + .3);
    q.stat = { at: h + .12, atk, def }; q.snd = [['card_move', 0, .7], ['sum_normal', h, 1, .11]];
  });
  normale('normale', T.matA, 0, -1, 1800, 1000, 'a'); normale('normaleA', T.matA, -1, -1, 1800, 1000, ''); normale('normaleB', T.matB, 1, -1, 1500, 1700, ''); normale('normaleF', T.foe, 0, 1, 1200, 400, '');
  // 2. Spéciale : elle surgit d'un sceau de lumière
  scene('speciale', 'Invocation Spéciale', 2.9, 'blanc', q => {
    const k = mkCard(T.matB, { ...S, z: .1, th: FACE, dis: 1, sc: 1.1, lit: .8, own: 1, on: 0, yaw: -3.1, top: 1 }); q.cards.push(k); q.skip = 'b';
    const r = ringOn(q, { st: 1, r: 2, pow: 1.1 }, .05, .6), b = { a: 0, w: .15 }; q.beams.push(b); q.tl.to(q.g, { scene: .75, me: .7, zoom: .08, duration: .5 }, 0).to(b, { a: .42, w: .55, duration: .35 }, .5).to(b, { a: 0, w: .2, duration: .8 }, 1);
    q.tl.set(k, { on: 1 }, .55).to(k, { dis: 0, duration: .7, ease: 'power1.out' }, .55).to(k, { z: 1.35, sc: 1.55, duration: .8, ease: 'power3.out' }, .55).to(k, { yaw: 0, duration: .85, ease: 'power3.out' }, .55).fromTo(k, { sh: -2.4 }, { sh: 2.4, duration: .45, ease: 'none', immediateRender: false }, 1.15);
    q.parts.push((t, c) => { if (t < .4 || t > 1.7) return; for (let i = 0; i < 240; i++) { const f = ((t - .4) * (.7 + h1(i)) + h1(i + 2)) % 1, a = h1(i + 7) * 6.283 + f * 3, R = .55 + h1(i + 9) * .35; put(Math.cos(a) * R, TG[1] + Math.sin(a) * R * .8, f * 2.2, 13 * (1 - f) + 4, ...mul(i % 2 ? q.c.B : q.c.A, 2), (1 - f) * ss(.4, .7, t) * (1 - ss(1.4, 1.7, t))); } });
    const h = slam(q, k, 1.6, S, .32); q.tl.to(q.g, { scene: 0, me: .15, zoom: 0, duration: .6 }, h + .1).to(r, { a: 0, duration: .5 }, h + .3).to(k, { lit: .5, duration: .4 }, h); q.stat = { at: h + .12, atk: 1500, def: 1700 }; q.title = { s: 'Invocation Spéciale', at: .75, d: .95, c: TC.blanc };
    q.snd = [['card_activate', .05, .6], ['sum_special', h, 1, .33]];
  });
  // 3. Synchro : l'un devient des anneaux, l'autre les traverse
  scene('synchro', 'Invocation Synchro', 5.4, 'vert', q => {
    const a = material(q, T.matA, -1), b = material(q, T.matB, 1), k = mkCard(T.synchro), { tl, g } = q; q.cards.push(k); q.skip = 'ab'; const X = 0, Y = TG[1] + .1;
    tl.to(g, { scene: 1, me: .8, zoom: .14, duration: .6 }, .05).to([a, b], { z: 1, th: FACE * .8, sc: 1.35, gl: .7, duration: .55, ease: 'power2.out' }, .1);
    tl.to(b, { x: X, y: Y, z: 1.2, yaw: 9, sc: .5, duration: .6, ease: 'power2.in' }, .6).to(b, { dis: .95, duration: .45 }, .8).set(b, { on: 0 }, 1.25);
    const R = [0, 1, 2, 3].map(i => { const r = { st: 2, k: 1, a: 0, s: 0, x: X, y: Y, z: 1.2, r: .2 }; q.rings.push(r); tl.to(r, { a: .8, duration: .15 }, 1.15).to(r, { r: 1.25, z: .25 + i * .62, duration: .55, ease: 'back.out(1.5)' }, 1.15 + i * .06).to(r, { z: 1.1, r: 2.6, a: 0, duration: .25, ease: 'power2.in' }, 2.35); return r; });
    tl.to(a, { x: X, y: Y, z: -.1, th: FACE, sc: 1, duration: .5, ease: 'power2.inOut' }, 1.1).to(a, { z: 2.3, yaw: 12, sc: .8, duration: .85, ease: 'power2.in' }, 1.6).to(a, { dis: .98, gl: 2.4, duration: .75 }, 1.7).set(a, { on: 0 }, 2.45);
    q.parts.push((t, c) => { if (t < 1.8 || t > 2.6) return; for (let s = 0; s < 4; s++) { const an = s * 1.571 + t * 7, rr = .34 * (1 - ss(2.3, 2.55, t)), z = mix(.4, 1.6, ss(1.8, 2.4, t)); for (let j = 0; j < 26; j++) put(X + Math.cos(an - j * .06) * rr, Y + Math.sin(an - j * .06) * rr, z - j * .02, 60 * (1 - j / 26) ** 2 + 5, ...(j ? mul(q.c.B, 1.6) : [5, 5, 3.4]), .8 * (1 - j / 26) * ss(1.8, 2, t)); } });
    const bm = { a: 0, w: .08 }; q.beams.push(bm); tl.to(bm, { a: .5, w: .22, duration: .5 }, 1.9); inhale(q, .5, 2.5, C0, 360); tl.to(g, { core: 1, duration: .5 }, 2).to(g, { gap: 1, duration: .2 }, 2.32);
    const F = 2.55; tl.set(bm, { a: 0 }, F); const h = reveal(q, F, k, 'Invocation Synchro', 'Foudre d’Aurore', 2800, 2000, 'vert'); trail(q, a, 1.6, 2.45); q.snd = [['card_activate', .05, .6], ['sum_synchro', F, 1, .8], ['sum_big', h, .9, .88]];
  });
  // 4. Xyz : deux orbes plongent dans une galaxie, puis restent en orbite
  scene('xyz', 'Invocation Xyz', 5.6, 'nuit', q => {
    const a = material(q, T.matA, -1), b = material(q, T.matB, 1), k = mkCard(T.xyz), { tl, g } = q; q.cards.push(k); q.skip = 'ab';
    tl.to(g, { scene: 1, me: .55, zoom: .16, duration: .7 }, .05).to([a, b], { z: .95, sc: 1.2, th: FACE * .8, gl: .9, duration: .45, ease: 'power2.out' }, .1).to([a, b], { sc: .12, dis: .9, gl: 3, yaw: 6, duration: .45, ease: 'power2.in' }, .5).set([a, b], { on: 0 }, .95);
    const r = ringOn(q, { st: 3, r: 2.7, pow: 1.5 }, .35, 1.1); inhale(q, .8, 2.4, [0, TG[1], .1], 420, 1.6);
    const pos = (i, t) => { const f = cl((t - .9) / 1.35), an = (i ? 0 : Math.PI) + f * f * 13, R = mix(1, .03, f ** 1.5); return [Math.cos(an) * R, TG[1] + .05 + Math.sin(an) * R * .7, mix(.95, .05, f * f)]; };
    q.parts.push(t => { if (t < .75 || t > 2.3) return; for (let i = 0; i < 2; i++) for (let j = 0; j < 90; j++) { const u = t - j * .006; if (u < .75) break; const p = pos(i, u), f = 1 - j / 90; put(...p, j ? 34 * f + 4 : 110, ...(i ? [3, 1.7, .4] : [.9, .7, 3.2]), (j ? f * f * .6 : 1) * ss(.75, .95, t)); } });
    tl.to(g, { core: 1, duration: .35, ease: 'power2.in' }, 2.02).to(g, { gap: 1, duration: .2 }, 2.15); q.corePos = [0, TG[1], .15];
    const F = 2.4, h = reveal(q, F, k, 'Invocation Xyz', 'Lune Abyssale', 2500, 2100, 'nuit');
    q.parts.push((t, c) => { if (t < h) return; for (let i = 0; i < 2; i++) for (let j = 0; j < 34; j++) { const an = c * 2.6 + i * Math.PI - j * .045, f = 1 - j / 34; put(Math.cos(an) * .52, TG[1] + Math.sin(an) * .5, .32 + Math.sin(an * 2 + i) * .1, j ? 20 * f + 3 : 62, ...(i ? [3, 1.8, .5] : [1.4, 1.1, 3.4]), (j ? f * f * .7 : 1) * ss(h, h + .4, t)); } });
    q.snd = [['card_activate', .05, .6], ['sum_xyz', F, 1, 1.08], ['sum_big', h, .9, .88]];
  });
  // 5. Lien : le portail s'ouvre, ses flèches s'allument
  scene('link', 'Invocation Lien', 5.3, 'bleu', q => {
    const a = material(q, T.matA, -1), b = material(q, T.matB, 1), k = mkCard(T.link), { tl, g } = q; q.cards.push(k); q.skip = 'ab';
    tl.to(g, { scene: 1, me: .7, zoom: .12, duration: .6 }, .05).to([a, b], { z: 1.1, sc: 1.25, th: FACE * .8, gl: .8, duration: .5, ease: 'power2.out' }, .1);
    const r = { st: 4, k: 0, a: 0, s: 0, r: 2.5, z: .03, pow: 1 }; q.rings.push(r); tl.to(r, { a: 1.2, duration: .4 }, .35).to(r, { k: .12, duration: .4 }, .35).to(r, { k: 1, duration: 1.05, ease: 'steps(8)' }, 1.1);
    [a, b].forEach((m, i) => tl.to(m, { x: 0, z: 2.1, sc: .2, yaw: i ? 8 : -8, dis: .9, gl: 3, duration: .5, ease: 'power2.in' }, .7).set(m, { on: 0 }, 1.2));
    q.parts.push(t => { if (t < 1.05 || t > 2.4) return; for (let s = 0; s < 8; s++) { const at = 1.05 + s * .13, f = cl((t - at) / .24); if (t < at || t > at + .55) continue; const an = s * Math.PI / 4, R = (s % 2 ? .66 : .5) * 2.5; for (let j = 0; j < 40; j++) { const u = cl(f - j * .014), e = 1 - j / 40; put(Math.cos(an) * R * u, TG[1] + Math.sin(an) * R * u, mix(2.1, .05, u * u), (j ? 30 * e + 4 : 90), ...(j % 2 ? mul(q.c.B, 1.8) : mul(q.c.A, 2)), e * (1 - ss(at + .24, at + .55, t))); } } });
    inhale(q, 1.6, 2.45, C0, 260); tl.to(g, { core: 1, duration: .35 }, 2.08).to(g, { gap: 1, duration: .2 }, 2.22);
    const F = 2.42, h = reveal(q, F, k, 'Invocation Lien', 'Gardien des Lames', 2300, null, 'bleu'); q.snd = [['card_activate', .05, .6], ['sum_link', F, 1, .62], ['sum_big', h, .9, .88]];
  });
  // 6. Rituel : le sacrifice brûle dans un cercle de flammes bleues
  scene('rituel', 'Invocation Rituelle', 5.4, 'sacre', q => {
    const a = material(q, T.matA, -1), k = mkCard(T.rituel), { tl, g } = q; q.cards.push(k); q.skip = 'a'; const fl = { a: 0 };
    tl.to(g, { scene: 1, me: .8, zoom: .14, duration: .7 }, .05); ringOn(q, { st: 5, r: 2.4, pow: 1.1 }, .15, 1); tl.to(fl, { a: 1, duration: .5 }, .7).to(fl, { a: 0, duration: .5 }, 4.2);
    q.over.unshift(); q.parts.push((t, c) => { if (fl.a < .01) return; for (let s = 0; s < 6; s++) { const an = s * Math.PI / 3 + .35, x = Math.cos(an) * 1.37, y = TG[1] + Math.sin(an) * 1.37; for (let i = 0; i < 46; i++) { const n = s * 60 + i, L = .5 + h1(n) * .6, f = (c / L + h1(n + 3)) % 1; put(x + (h1(n + 5) - .5) * .22 * (1 - f) + Math.sin(c * 6 + n) * .03 * f, y + (h1(n + 8) - .5) * .12, .05 + f * .85 * ss(.7 + s * .08, 1.1 + s * .08, t), 60 * (1 - f) ** 1.4 + 5, ...(f < .3 ? [1.3, 2, 3.6] : [.25, .55, 2.4]), .34 * (1 - f) * fl.a * ss(.7 + s * .08, .9 + s * .08, t)); } } });
    tl.to(a, { x: 0, y: TG[1] + .1, z: 1.15, th: FACE, sc: 1.4, duration: .8, ease: 'power2.inOut' }, .3).to(a, { yaw: Math.PI * 2, duration: 1.4, ease: 'power1.inOut' }, .5).to(a, { dis: 1, gl: 1.4, duration: 1, ease: 'power1.in' }, 1.35).set(a, { on: 0 }, 2.36);
    inhale(q, 1.3, 2.5, C0, 420, 1.4); tl.to(g, { core: 1, duration: .4 }, 2.05).to(g, { gap: 1, duration: .2 }, 2.28);
    const F = 2.5, h = reveal(q, F, k, 'Invocation Rituelle', 'Roi du Sceau', 2700, 2400, 'sacre'); q.snd = [['act_spell', .05, .6], ['sum_ritual', F, 1, .65], ['sum_big', h, .9, .88]];
  });
  // 7. Poser : la carte glisse face cachée et un sceau la verrouille
  const poser = (id, tex, col, row, roll = 0, name = 'Poser une carte') => scene(id, name, 1.7, tex === T.back ? 'or' : 'jade', q => {
    const [x, y] = Z(col, row), k = mkCard(tex, { ...HAND, x: .4, th: FACE, sc: 1.35 }); q.cards.push(k); q.hitPow = .28; q.foc = [x, y, 0]; const { tl, g } = q, h = .89;
    tl.from(k, { y: -2.8, duration: .28, ease: 'power3.out' }, 0).to(k, { x, y: y - .1, z: .75, th: .35, roll, sc: 1.12, duration: .45, ease: 'power2.inOut' }, .2).to(k, { y, z: FLAT, th: 0, sc: 1, duration: .24, ease: 'power3.in' }, .65);
    q.hits.push([h, .28]); const r = { st: 6, k: 0, a: 0, s: 0, r: .95, x, y }; q.rings.push(r); tl.to(g, { scene: .35, duration: .3 }, .2).to(r, { a: .9, k: 1, duration: .28, ease: 'power3.out' }, h - .02).to(r, { r: .5, a: 0, duration: .45, ease: 'power2.in' }, h + .3).to(g, { scene: 0, duration: .5 }, h + .25);
    q.parts.push(t => { const d = t - h; if (d < 0 || d > .8) return; for (let i = 0; i < 150; i++) { const f = d / (.35 + h1(i) * .45); if (f > 1) continue; const an = h1(i + 2) * 6.283, v = .2 + (.15 + h1(i + 4) * .5) * (1 - (1 - f) ** 2); put(x + Math.cos(an) * v, y + Math.sin(an) * v * 1.1, .03 + f * .1 * h1(i + 5), 13, .9, .7, .45, (1 - f) * .5); } });
    tl.fromTo(k, { gl: 0 }, { gl: 1, duration: .16, yoyo: true, repeat: 1, immediateRender: false }, h); trail(q, k, .2, h, 40, 16); q.snd = [['card_move', 0, .7], ['card_place', h, 1, .09]];
  });
  poser('poser', T.back, 1, -2); poser('poserM', T.back, 2, -1, Math.PI / 2); poser('activer', T.magie, 1, -2, 0, 'Activer'); poser('activerR', T.rite, 1, -2, 0, 'Activer');
  // 8 et 9. Magie et Piège : la carte se révèle, son cercle s'ouvre, l'effet balaie le terrain
  const activate = (id, name, col, tex, st, sfx, isTrap, posed) => scene(id, name, 3.3, col, q => {
    const y0 = -MID / 2 - SY, x0 = isTrap ? -PX : PX, k = mkCard(tex, isTrap ? { x: x0, y: y0, yaw: Math.PI, sc: 1 } : posed ? { x: x0, y: y0 } : { ...HAND, x: .7, th: FACE, sc: 1.35 }), { tl, g } = q; k.top = 1; k.own = 1; k.lit = .5; q.cards.push(k); if (isTrap) q.skip = 's'; if (posed) q.skip = 'm'; const P = { x: 0, y: -.62, z: 1.75 };
    if (isTrap) { tl.to(k, { z: .5, duration: .22, ease: 'power2.out' }, .1).to(k, { yaw: 0, duration: .42, ease: 'back.out(1.6)' }, .16).to(k, { ...P, th: FACE, sc: 1.75, lit: .66, duration: .5, ease: 'power3.out' }, .5); q.flashes.push([.42, .22]); }
    else if (posed) tl.to(k, { z: .5, duration: .2, ease: 'power2.out' }, .08).to(k, { ...P, th: FACE, sc: 1.75, lit: .66, duration: .5, ease: 'power3.out' }, .26);
    else { tl.from(k, { y: -2.8, duration: .28, ease: 'power3.out' }, 0).to(k, { ...P, sc: 1.75, lit: .66, duration: .5, ease: 'power3.out' }, .22).to(k, { yaw: Math.PI * 2, duration: .6, ease: 'power2.inOut' }, .2).set(k, { yaw: 0 }, .81); }
    tl.to(g, { scene: .85, me: .7, zoom: .06, duration: .5 }, .25); const r = ringOn(q, { st, r: 2.3, pow: 1.15, y: TG[1] - .1 }, .55, .55), at = 1.35;
    const fl = { a: 0 }; tl.to(fl, { a: 1, duration: .3 }, .75).to(fl, { a: 0, duration: .5 }, 2.2); q.over.push((t, c) => { if (fl.a > .01) raysFx({ A: q.c.ray, B: mul(q.c.B, 1.2), H: mul(q.c.A, .6), t: c, a: fl.a * .55 }); });
    tl.fromTo(k, { sh: -2.4 }, { sh: 2.4, duration: .5, ease: 'none', immediateRender: false }, .85); q.flashes.push([at, .4]); q.hits.push([at, .45]); shock(q, at, { r: 5.2 }); burst(q, at, [0, TG[1], .6], 620, 1.25, 40); tl.fromTo(k, { gl: .9 }, { gl: .2, duration: .8, immediateRender: false }, at).to(k, { sc: 1.95, duration: .12, ease: 'power2.out' }, at).to(k, { sc: 1.75, duration: .3 }, at + .12);
    // elle se dissout et ses éclats rejoignent le Cimetière
    tl.to(k, { dis: 1, duration: .6, ease: 'power1.in' }, 2.2).to(k, { z: 2.1, duration: .6 }, 2.2); const GY = [1.977, -1.043, .12]; q.parts.push(t => { for (let i = 0; i < 260; i++) { const s = 2.25 + h1(i) * .45, f = (t - s) / .55; if (f < 0 || f > 1) continue; const x = (h1(i + 3) - .5) * .75, e = f * f; put(mix(x, GY[0], e), mix(P.y + (h1(i + 4) - .5) * .6, GY[1], e), mix(1.8 + (h1(i + 5) - .5) * .7, GY[2], e) + Math.sin(f * 3.14) * .4, 18 * (1 - f * .5), ...mul(i % 3 ? q.c.A : q.c.B, 2.1), .9 * ss(0, .1, f) * (1 - ss(.85, 1, f))); } });
    tl.to(r, { a: 0, duration: .5 }, 2.3).to(g, { scene: 0, me: 0, zoom: 0, duration: .6 }, 2.45); q.title = { s: isTrap ? 'Carte Piège' : 'Carte Magie', at: 1.36, d: .85, c: TC[col] }; q.label = { s: isTrap ? 'Tour des Maudits' : id === 'riteR' ? 'Rite des Deux Flammes' : 'Appel du Brasier', at: .8, d: 1.4 };
    q.snd = [isTrap ? ['card_flip_up', .12, .9] : ['card_move', 0, .7], [sfx, .35, 1], ['card_gy', 2.85, .7, .25]];
  });
  activate('magie', 'Activer une Magie', 'jade', T.magie, 6, 'act_spell', false);
  activate('magieR', 'Activer une Magie', 'jade', T.magie, 6, 'act_spell', false, true); activate('riteR', 'Activer une Magie', 'nuit', T.rite, 6, 'act_spell', false, true);
  activate('piege', 'Activer un Piège', 'maudit', T.piege, 7, 'act_trap', true);
  // ---- carte brisée en éclats
  function shatter(q, tex, o, at, up, nx = 5, ny = 7) {
    const P = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) P.push([i, j]);
    q.over.unshift((t, c, lit) => { const d = t - at; if (d < 0 || d > 1.25) return; const cs = Math.cos(up), sn = Math.sin(up); for (const [i, j] of P) { const n = i * 11 + j * 3, L = .75 + h1(n) * .5, f = d / L; if (f > 1) continue; const u = (i + .5) / nx * 2 - 1, v = (j + .5) / ny * 2 - 1, px = u * .305 * .69, py = v * .305, X = px * cs - py * sn, Y = px * sn + py * cs, k = 1 - Math.exp(-d * 3.2), vx = X * 2.3 + (h1(n + 1) - .5) * .9, vy = Y * 2.6 + (h1(n + 2) - .3) * .9;
      card(tex, tex, [o[0] + X + vx * k, o[1] + Y + vy * k, Math.max(.02, o[2] + (1 + h1(n + 4) * 2.6) * d - 2.9 * d * d)], (h1(n + 5) - .5) * 9 * k, (h1(n + 6) - .5) * 9 * k, up + (h1(n + 7) - .5) * 5 * k, 1, { lit: lit * 1.7 + .15, gl: (1 - f) * .5, gc: q.c.gc, al: 1 - ss(.6, 1, f), kx: 1 / nx, ky: 1 / ny, uv: [i / nx, j / ny, (i + 1) / nx, (j + 1) / ny] }); } });
  }
  const FOE = [0, MID / 2, FLAT];
  // 10. Attaque : élan, trait de feu, choc, dégâts
  const attaque = (id, tex, sx, dmg, skip) => scene(id, 'Attaque', 3.1, 'feu', q => {
    const k = mkCard(tex, { x: sx, y: TG[1] }), e = mkCard(T.foe, { x: 0, y: FOE[1], roll: Math.PI }), { tl, g } = q; q.cards.push(e, k); q.skip = skip; q.foeSide = 1; q.foc = [0, FOE[1], 0]; const h = 1.28;
    tl.to(g, { scene: .8, me: .6, duration: .45 }, .05).to(k, { z: .95, th: .55, sc: 1.35, gl: .35, y: TG[1] - .15, duration: .5, ease: 'power2.out' }, .08).to(k, { y: TG[1] - .4, z: 1.15, th: .8, duration: .35, ease: 'power2.inOut' }, .6).to(k, { x: 0, y: FOE[1] - .42, z: .45, th: .15, duration: h - .98, ease: 'power4.in' }, .98);
    inhale(q, .3, 1, [sx, TG[1] - .3, 1.1], 260, .8); trail(q, k, .98, h, 110, 60); tl.to(g, { zoom: .1, foe: .3, duration: .3 }, .95); q.flashes.push([h, .8]); q.hits.push([h, 1.25]); shock(q, h, { x: 0, y: FOE[1], r: 3.4 }); burst(q, h, [0, FOE[1], .25], 760, 1.1, 90); crown(q, h, [0, FOE[1], 0], 420, 1.25);
    const s1 = { a: 0, w: .10, o: [0, FOE[1], .35], X: [.55, -.35, 0], Y: [1.5, .95, .1] }, s2 = { ...s1, X: [-.55, -.35, 0], Y: [-1.5, .95, .1] }; q.beams.push(s1, s2); tl.set([s1, s2], { a: 1.1 }, h).to([s1, s2], { a: 0, w: .02, duration: .38, ease: 'power2.in' }, h + .02);
    tl.set(e, { on: 0 }, h + .05); shatter(q, T.foe, [0, FOE[1], .06], h + .05, Math.PI); tl.to(k, { x: sx, y: TG[1], z: .8, th: .2, duration: .5, ease: 'power2.inOut' }, h + .3).to(k, { z: FLAT, th: 0, sc: 1, gl: .15, duration: .3, ease: 'power2.in' }, h + .8).to(g, { scene: 0, me: 0, foe: 0, zoom: 0, duration: .8 }, h + .6);
    const o = { v: 0 }; tl.to(o, { v: 1, duration: .45, ease: 'power2.out' }, h + .1); q.parts.push(t => { const a = ss(h + .08, h + .16, t) * (1 - ss(h + 1.25, h + 1.55, t)); txt('#dmg', a, `scale(${1 + .8 * Math.exp(-Math.max(0, t - h - .08) * 9)})`, '−' + Math.round(dmg * o.v)); });
    q.snd = [['atk_declare', .05, .8], ['atk_launch', .85, .9], ['atk_clash', h, 1, .05], ['atk_destroy', h + .06, .9]];
  });
  attaque('attaque', T.fusion, 0, 1800, 'fab'); attaque('attaqueA', T.matA, -PX, 600, 'ae'); attaque('attaqueB', T.matA, -PX, 1100, 'ae'); attaque('attaqueF', T.fusion, 0, 1800, 'de'); attaque('attaqueC', T.matB, PX, 300, 'be'); attaque('attaqueD', T.matB, PX, 800, 'be');
  // 11. Destruction : la carte craque, éclate, et ses cendres rejoignent le Cimetière
  scene('destruction', 'Destruction', 2.6, 'feu', q => {
    const e = mkCard(T.matB, { x: 0, y: TG[1] }), { tl, g } = q; q.cards.push(e); q.skip = 'b'; const h = .62; tl.to(g, { scene: .6, me: .5, duration: .4 }, 0).to(e, { gl: 2.2, z: .3, sc: 1.08, duration: h, ease: 'power2.in' }, 0).to(e, { x: .02, duration: .04, repeat: 13, yoyo: true, ease: 'none' }, .1).set(e, { on: 0 }, h);
    q.flashes.push([h, .55]); q.hits.push([h, .8]); shock(q, h, { r: 2.4 }); burst(q, h, [0, TG[1], .3], 520, .8, 12); shatter(q, T.matB, [0, TG[1], .3], h, 0); const GY = [1.977, -1.043, .12];
    q.parts.push((t, c) => { for (let i = 0; i < 240; i++) { const s = h + .35 + h1(i) * .5, f = (t - s) / .65; if (f < 0 || f > 1) continue; const a = h1(i + 3) * 6.283, R = h1(i + 4) * .8, w = f * f; put(mix(Math.cos(a) * R, GY[0], w), mix(TG[1] + Math.sin(a) * R, GY[1], w), .1 + Math.sin(f * 3.14) * .7, 15 * (1 - f * .4), ...(i % 3 ? [2.6, .7, .12] : [.9, .4, 2.4]), .85 * ss(0, .12, f) * (1 - ss(.85, 1, f))); } if (t > 1.6) for (let i = 0; i < 40; i++) { const f = (c * .8 + h1(i)) % 1; put(GY[0] + (h1(i + 2) - .5) * .4, GY[1] + (h1(i + 3) - .5) * .35, f * .5, 16 * (1 - f) + 3, .9, .3, 2.4, (1 - f) * .7 * ss(1.6, 1.8, t) * (1 - ss(2.2, 2.6, t))); } });
    tl.to(g, { scene: 0, me: 0, duration: .7 }, 1.5); q.snd = [['card_destroy', h - .05, 1], ['card_gy', 1.75, .7, .25]];
  });
  // 12. Bannir : une faille s'ouvre et avale la carte
  scene('bannir', 'Bannir', 2.7, 'maudit', q => {
    const e = mkCard(T.matB, { x: 0, y: TG[1] }), { tl, g } = q; q.cards.push(e); q.skip = 'b'; const r = { st: 3, k: 1, a: 0, s: 0, r: .3, A: [1, .05, .5], B: [1.4, .3, 1.2] }; q.rings.push(r);
    tl.to(g, { scene: .8, me: .45, zoom: .1, duration: .5 }, 0).to(r, { a: 1.6, r: 1.9, duration: .7, ease: 'power3.out' }, .1).to(e, { z: .75, sc: 1.2, th: .4, gl: .8, duration: .55, ease: 'power2.out' }, .1).to(e, { roll: 11, duration: 1.05, ease: 'power3.in' }, .65).to(e, { sc: .04, z: .03, th: 0, duration: 1.05, ease: 'power3.in' }, .65).to(e, { dis: .8, duration: .6 }, 1.1).set(e, { on: 0 }, 1.7);
    inhale(q, .4, 1.75, [0, TG[1], .05], 420, 1.1); q.flashes.push([1.72, .45]); q.hits.push([1.72, .35]); shock(q, 1.72, { r: 2 }); tl.to(r, { r: .05, a: 0, duration: .28, ease: 'power3.in' }, 1.55).to(g, { scene: 0, me: 0, zoom: 0, duration: .6 }, 1.85); q.snd = [['card_banish', .1, 1]];
  });
  // 13. Pioche : le Deck glisse au centre du terrain, la carte se lève et se dévoile, puis le Deck retourne à sa place
  const pioche = (id, tex) => scene(id, 'Pioche', 2.7, 'or', q => {
    const home = { x: 2.19, y: -1.72, z: .245, th: 0, roll: .40, sc: 1 }, d = { ...home, gl: 0 }, mid = { x: 0, y: -.72, z: 1.0, th: FACE * .75, roll: 0, sc: 1.55 }, k = mkCard(tex, { on: 0, own: 1, lit: .8, top: 1, yaw: Math.PI, ...mid }), { tl, g } = q; q.cards.push(k); q.noDeck = 1; const n = 40;
    q.under.push((t, c, lit) => stack([d.x, d.y, d.z], d.th, d.roll, d.sc, n, mix(lit, .6, cl(d.z)), d.gl));
    tl.to(g, { scene: .6, me: .35, duration: .4 }, 0).to(d, { ...mid, duration: .55, ease: 'power3.inOut' }, .05); ringOn(q, { st: 1, r: 1.9, pow: .8, y: -.72 }, .35, .4); tl.to(d, { gl: .7, duration: .2, yoyo: true, repeat: 1 }, .55);
    const h = n * .0085 * 1.55, top = { y: mid.y - Math.sin(mid.th) * h, z: mid.z + Math.cos(mid.th) * h };
    tl.set(k, { on: 1, ...top }, .72).to(k, { y: -.30, z: 1.75, th: FACE, sc: 1.7, duration: .42, ease: 'power3.out' }, .72).to(k, { yaw: 0, duration: .5, ease: 'power2.inOut' }, .82).to(k, { y: -1.0, z: 2.2, sc: 1.9, duration: .4, ease: 'power2.out' }, 1.0).fromTo(k, { sh: -2.4 }, { sh: 2.4, duration: .45, ease: 'none', immediateRender: false }, 1.2).to(k, { x: .5, y: -2.55, z: 1.15, sc: 1.2, duration: .42, ease: 'power2.in' }, 1.75);
    tl.to(d, { ...home, duration: .55, ease: 'power3.inOut' }, 1.5).to(q.rings[0], { a: 0, duration: .4 }, 1.6).to(g, { scene: 0, me: 0, duration: .5 }, 1.9);
    q.flashes.push([.95, .22]); burst(q, .95, [0, .1, 1.6], 260, .5, 7); trail(q, k, 1.75, 2.17, 60, 20); trail(q, d, .08, .6, 60, 18); q.snd = [['card_shuffle', .02, .35], ['card_draw', .72, 1], ['card_reveal', .95, .6], ['card_to_hand', 1.95, .8]];
  });
  pioche('pioche', T.magie); pioche('piocheR', T.rite);
  // 14. Mélange du Deck : il se lève, se coupe en deux et les cartes s'entrelacent une à une, deux fois
  scene('melange', 'Mélange du Deck', 2.5, 'or', q => {
    const N = 26, d = { x: 2.19, y: -1.72, z: .245, th: 0, roll: .40, sc: 1 }, home = { ...d }, up = { x: 1.05, y: -1.15, z: 1.05, th: .55, roll: .10, sc: 1.3 }, { tl, g } = q; q.noDeck = 1; q.foc = [1.05, -1, 0];
    tl.to(g, { scene: .45, duration: .35 }, 0).to(d, { ...up, duration: .4, ease: 'power3.inOut' }, .02).to(d, { ...home, duration: .45, ease: 'power3.inOut' }, 1.92).to(g, { scene: 0, duration: .4 }, 2.0);
    const r = ringOn(q, { st: 6, r: 1.15, pow: .55, x: 1.05, y: -1.15 }, .25, .4); tl.to(r, { a: 0, duration: .35 }, 1.85);
    const T0 = [.42, 1.17], L = .72, dz = .0135;
    q.under.push((t, c, lit) => {
      const k = T0.findIndex(a => t >= a && t < a + L), u = k < 0 ? 0 : (t - T0[k]) / L, sp = ss(0, .22, u), out = [];
      for (let j = 0; j < N; j++) { const s = j < N / 2 ? -1 : 1, m = j % (N / 2), to = 2 * m + (s > 0 ? 1 : 0), p = k < 0 ? 1 : ss(0, 1, (u - .24 - to / N * .50) / .24), from = m * dz, z = mix(mix(j * dz, from, sp), to * dz, p) + Math.sin(p * Math.PI) * .10, x = s * .36 * sp * (1 - p); out.push([k < 0 ? j * dz : z, x, s * .55 * sp * (1 - p), s * -.12 * sp * (1 - p)]); }
      out.sort((a, b) => a[0] - b[0]); const cr = Math.cos(d.roll), sr = Math.sin(d.roll), ct = Math.cos(d.th), st = Math.sin(d.th);
      out.forEach(([z, x, yaw, ro], i) => card(T.back, T.back, [d.x + x * cr * d.sc, d.y + x * sr * ct * d.sc - z * st * d.sc, d.z + x * sr * st * d.sc + z * ct * d.sc], d.th, yaw, d.roll + ro, d.sc, { lit: mix(lit, .55, cl(d.z)) * (i % 2 ? 1 : .82), shadow: i ? 0 : .7 }));
    });
    q.parts.push(t => { for (const a of T0) for (let i = 0; i < 70; i++) { const f = (t - a - .2 - h1(i) * .4) / .45; if (f < 0 || f > 1) continue; const an = h1(i + 2) * 6.283; put(1.05 + Math.cos(an) * (.3 + f * .5), -1.15 + Math.sin(an) * (.35 + f * .4), 1.05 + (h1(i + 5) - .3) * .5, 12 * (1 - f) + 2, 1.8, 1.1, .4, (1 - f) * .6); } });
    q.snd = [['card_shuffle', .45, 1], ['card_shuffle', 1.2, .9], ['card_place', 2.35, .7, .09]];
  });
  // 15. Mélange des mains : les cartes se retournent, se rassemblent, tournent, puis se redéploient dans un autre ordre
  scene('melangeMain', 'Mélange des mains', 3.4, 'or', q => {
    const { tl, g } = q, n = 5, TX = [T.matA, T.magie, T.rituel, T.piege, T.matB]; q.skip = 'ab'; tl.to(g, { scene: .4, duration: .3 }, 0).to(g, { scene: 0, duration: .4 }, 2.95);
    const hand = (at, foe, ord) => { const cx = 0, cy = foe ? .62 : -1.32, z0 = 1.0, sg = foe ? -1 : 1, fan = i => ({ x: cx + (i - 2) * .47 * sg, y: cy - Math.abs(i - 2) * .025 * sg, roll: (foe ? Math.PI : 0) - (i - 2) * .05 });
      const C = TX.map((x, i) => { const k = mkCard(foe ? T.back : x, { ...fan(i), z: z0 + i * .012, th: foe ? .1 : FACE * .8, sc: 1.05, own: 1, lit: .6, top: 1, al: 0 }); k.back = T.back; q.cards.push(k); return k; });
      tl.fromTo(C, { y: foe ? 2.6 : -3 }, { y: i => fan(i).y, al: 1, duration: .32, ease: 'power3.out', stagger: .03 }, at); if (!foe) tl.to(C, { yaw: Math.PI, duration: .28, ease: 'power2.inOut', stagger: .03 }, at + .42);
      const a = at + (foe ? .4 : .78); tl.to(C, { x: cx, y: cy, roll: foe ? Math.PI : 0, z: i => z0 + i * .014, duration: .2, ease: 'power2.in' }, a);
      // trois brassages : les cartes sortent d'un côté puis de l'autre et se glissent dans le paquet
      for (let r = 0; r < 3; r++) C.forEach((k, i) => { const s = (i + r) % 2 ? 1 : -1, w = a + .2 + r * .17; tl.to(k, { x: cx + s * (.30 + .05 * i), roll: (foe ? Math.PI : 0) + s * .16, duration: .085, ease: 'power2.out' }, w).to(k, { x: cx, roll: foe ? Math.PI : 0, z: z0 + ((i * 2 + r) % n) * .014, duration: .085, ease: 'power2.in' }, w + .085); });
      const e = a + .73; C.forEach((k, i) => tl.to(k, { ...fan(ord[i]), z: z0 + ord[i] * .012, duration: .26, ease: 'back.out(1.3)' }, e + ord[i] * .025)); if (!foe) tl.to(C, { yaw: 0, duration: .28, ease: 'power2.inOut', stagger: .03 }, e + .26);
      tl.to(C, { y: foe ? 2.6 : -3, duration: .3, ease: 'power2.in' }, e + (foe ? .42 : .82)).to(C, { al: 0, duration: .01 }, e + (foe ? .72 : 1.12)); q.snd.push(['card_shuffle', a + .1, 1]); };
    hand(.05, false, [3, 0, 4, 1, 2]); hand(1.95, true, [2, 4, 0, 3, 1]);
  });
  // positions des traînées : lues une fois dans les timelines, puis réutilisées
  for (const q of Object.values(SCENES)) { for (const [k, a, b, P] of q.bake || []) for (let i = 0; i <= 40; i++) { q.tl.time(a + (b - a) * i / 40, true); P.push([k.x, k.y, k.z]); } q.tl.time(0, true); }
}
