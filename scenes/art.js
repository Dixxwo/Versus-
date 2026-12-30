// Dessins de l'aperçu : cartes d'exemple inventées, dos, sachet
const ART = (() => {
const h1 = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
function drawCard(o) {
  const c = document.createElement('canvas'); c.width = 552; c.height = 800; const x = c.getContext('2d'); let g;
  g = x.createLinearGradient(0, 0, 552, 800); o.frame.forEach((k, i) => g.addColorStop(i / (o.frame.length - 1), k)); x.fillStyle = g; x.fillRect(0, 0, 552, 800);
  for (let i = 0; i < 240; i++) { x.strokeStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},.035)`; x.beginPath(); const y = h1(i) * 900 - 50; x.moveTo(0, y); x.bezierCurveTo(180, y + 60 * (h1(i + 1) - .5), 360, y - 60 * (h1(i + 2) - .5), 552, y + 20); x.stroke(); }
  const gold = (a, b) => { const q = x.createLinearGradient(0, a, 0, b); q.addColorStop(0, '#fff0b8'); q.addColorStop(.45, '#d9a441'); q.addColorStop(.55, '#8a5a18'); q.addColorStop(1, '#f3cf7c'); return q; };
  x.lineWidth = 12; x.strokeStyle = gold(0, 800); x.strokeRect(8, 8, 536, 784); x.lineWidth = 2; x.strokeStyle = '#0008'; x.strokeRect(18, 18, 516, 764);
  x.fillStyle = '#0a0709e0'; x.fillRect(34, 34, 484, 62); x.strokeStyle = gold(34, 96); x.lineWidth = 3; x.strokeRect(34, 34, 484, 62);
  x.font = '32px VCinzel'; x.textBaseline = 'middle'; x.fillStyle = '#f4ead2'; x.fillText(o.name, 50, 67, 452);
  for (let i = 0; i < o.lv; i++) { const cx = 498 - i * 37, cy = 122; g = x.createRadialGradient(cx - 4, cy - 4, 1, cx, cy, 15); g.addColorStop(0, '#ff9a5a'); g.addColorStop(1, '#8e1010'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, 15, 0, 7); x.fill(); x.fillStyle = '#ffe27a'; x.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 4.4 : 11, a = -Math.PI / 2 + k * Math.PI / 5; x.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); } x.fill(); }
  // illustration
  x.save(); x.beginPath(); x.rect(46, 150, 460, 400); x.clip(); g = x.createRadialGradient(276, 350, 20, 276, 350, 330); o.sky.forEach((k, i) => g.addColorStop(i / (o.sky.length - 1), k)); x.fillStyle = g; x.fillRect(46, 150, 460, 400);
  x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 60; i++) { const a = h1(i + 5) * 6.283, w = .006 + h1(i + 6) * .035; g = x.createRadialGradient(276, 350, 40, 276, 350, 340); g.addColorStop(0, o.ray + '50'); g.addColorStop(1, o.ray + '00'); x.fillStyle = g; x.beginPath(); x.moveTo(276, 350); x.arc(276, 350, 360, a, a + w); x.fill(); }
  for (let i = 0; i < 70; i++) { const px = 46 + h1(i + 11) * 460, py = 150 + h1(i + 22) * 400, r = 30 + h1(i + 33) * 70; g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, o.ray + '16'); g.addColorStop(1, o.ray + '00'); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
  if (o.bolts) for (let i = 0; i < 7; i++) { let a = i * .9 + .3, px = 276 + Math.cos(a) * 90, py = 350 + Math.sin(a) * 90; x.strokeStyle = '#ffe9b0'; x.shadowColor = '#ffb13d'; x.shadowBlur = 14; x.lineWidth = 2.6; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 9; k++) { px += Math.cos(a) * 26 + (h1(i * 9 + k) - .5) * 34; py += Math.sin(a) * 26 + (h1(i * 7 + k + 40) - .5) * 34; x.lineTo(px, py); } x.stroke(); }
  x.globalCompositeOperation = 'source-over'; x.shadowColor = o.ray; x.shadowBlur = 46; const s = o.sz; for (let k = 0; k < 2; k++) x.drawImage(o.img, 276 - s / 2, 350 - s / 2, s, s); x.shadowBlur = 0;
  for (let i = 0; i < 90; i++) { x.fillStyle = i % 3 ? '#ffd27acc' : '#ffffffcc'; const r = h1(i + 1) * 2.4; x.beginPath(); x.arc(46 + h1(i + 71) * 460, 150 + h1(i + 91) * 400, r, 0, 7); x.fill(); }
  g = x.createLinearGradient(0, 150, 0, 550); g.addColorStop(.6, '#0000'); g.addColorStop(1, '#000a'); x.fillStyle = g; x.fillRect(46, 150, 460, 400); x.restore();
  x.lineWidth = 8; x.strokeStyle = gold(146, 554); x.strokeRect(44, 148, 464, 404); x.lineWidth = 2; x.strokeStyle = '#0009'; x.strokeRect(50, 154, 452, 392);
  x.fillStyle = '#f0e2c2'; x.fillRect(38, 574, 476, 176); x.strokeStyle = gold(574, 750); x.lineWidth = 4; x.strokeRect(38, 574, 476, 176);
  x.fillStyle = '#23160a'; x.font = '19px VInter'; o.txt.forEach((l, i) => { x.font = i ? '18px VInter' : 'bold 19px VInter'; x.fillText(l, 52, 597 + i * 25, 448); }); x.fillRect(52, 716, 448, 1.5); x.font = 'bold 21px VInter'; x.textAlign = 'right'; x.fillText(o.st, 500, 734); return c;
}
function drawBack() { const c = document.createElement('canvas'); c.width = 552; c.height = 800; const x = c.getContext('2d'); let g = x.createRadialGradient(276, 400, 30, 276, 400, 500); g.addColorStop(0, '#5a2a10'); g.addColorStop(.5, '#2a1108'); g.addColorStop(1, '#0c0504'); x.fillStyle = g; x.fillRect(0, 0, 552, 800);
  x.strokeStyle = '#d9a441'; x.lineWidth = 14; x.strokeRect(10, 10, 532, 780); x.lineWidth = 3; x.strokeRect(34, 34, 484, 732); for (const [a, b, w] of [[190, 250, 8], [168, 228, 2.5], [120, 160, 3]]) { x.lineWidth = w; x.beginPath(); x.ellipse(276, 400, a, b, 0, 0, 7); x.stroke(); }
  for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283; x.lineWidth = i % 4 ? 1.5 : 4; x.beginPath(); x.moveTo(276 + 126 * Math.cos(a), 400 + 166 * Math.sin(a)); x.lineTo(276 + 162 * Math.cos(a), 400 + 220 * Math.sin(a)); x.stroke(); }
  x.font = '150px VCinzel'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f0cf7f'; x.fillText('V', 276, 412); return c; }

const goldG = (x, a, b, o = 0) => { const q = x.createLinearGradient(o, a, o * -1, b); q.addColorStop(0, '#fff2c0'); q.addColorStop(.35, '#e2ae4c'); q.addColorStop(.55, '#96631c'); q.addColorStop(.75, '#e9bb5c'); q.addColorStop(1, '#fbe3a0'); return q; };
// sachet : obsidienne et or, 1024 x 1711 (toute la feuille, soudures comprises)
function pack(I, front, o = {}) {
  const W = 1024, H = 1711, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); let g;
  g = x.createRadialGradient(512, 830, 60, 512, 830, 1050); [[0, front ? '#4a2c4e' : '#2a1c30'], [.32, front ? '#23142b' : '#1a111f'], [.7, '#100b12'], [1, '#080609']].forEach(k => g.addColorStop(...k)); x.fillStyle = g; x.fillRect(0, 0, W, H);
  // veines de pierre
  for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(${i % 3 ? '190,150,210' : '225,175,95'},${.05 + h1(i) * .08})`; x.lineWidth = .8 + h1(i + 4) * 2; let px = h1(i + 7) * W, py = h1(i + 9) * H; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 9; k++) { px += (h1(i * 9 + k) - .45) * 150; py += (h1(i * 7 + k + 30) - .4) * 130; x.lineTo(px, py); } x.stroke(); }
  if (front) { // rayons derrière le dragon
    x.save(); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 54; i++) { const a = h1(i + 5) * 6.283, w = .008 + h1(i + 6) * .05; g = x.createRadialGradient(512, 850, 120, 512, 850, 760); g.addColorStop(0, 'rgba(255,170,80,.26)'); g.addColorStop(1, 'rgba(255,120,40,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(512, 850); x.arc(512, 850, 780, a, a + w); x.fill(); } x.restore(); }
  const G = goldG(x, 0, H, 200); x.strokeStyle = G; x.lineJoin = 'miter';
  const box = (m, t, b, w, k) => { x.lineWidth = w; x.beginPath(); x.moveTo(m + k, t); x.lineTo(W - m - k, t); x.lineTo(W - m, t + k); x.lineTo(W - m, b - k); x.lineTo(W - m - k, b); x.lineTo(m + k, b); x.lineTo(m, b - k); x.lineTo(m, t + k); x.closePath(); x.stroke(); };
  box(58, 218, 1590, 9, 46); box(76, 236, 1572, 2.5, 42);
  x.fillStyle = G; x.fillRect(0, 100, W, 5); x.fillRect(0, H - 105, W, 5);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const dia = (a, b, r) => { x.beginPath(); x.moveTo(a, b - r); x.lineTo(a + r, b); x.lineTo(a, b + r); x.lineTo(a - r, b); x.fill(); };
  const ringD = (cy, R) => { x.strokeStyle = goldG(x, cy - R, cy + R, 300); x.lineWidth = 20; x.beginPath(); x.arc(512, cy, R, 0, 7); x.stroke(); x.lineWidth = 3; for (const r of [R - 24, R - 74]) { x.beginPath(); x.arc(512, cy, r, 0, 7); x.stroke(); } for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283; x.lineWidth = i % 4 ? 2.5 : 8; x.beginPath(); x.moveTo(512 + (R - 32) * Math.cos(a), cy + (R - 32) * Math.sin(a)); x.lineTo(512 + (R - 66) * Math.cos(a), cy + (R - 66) * Math.sin(a)); x.stroke(); } };
  if (front) {
    ringD(850, 372);
    x.save(); x.beginPath(); x.arc(512, 850, 292, 0, 7); x.clip(); if (o.art) { const im = o.art, k = 584 / Math.min(im.width, im.height); x.drawImage(im, 512 - im.width * k / 2, 850 - im.height * k / 2, im.width * k, im.height * k); g = x.createRadialGradient(512, 850, 150, 512, 850, 292); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000a'); x.fillStyle = g; x.fillRect(220, 558, 584, 584); } x.restore(); x.fillStyle = G;
    x.font = '142px VCinzel'; x.save(); x.shadowColor = '#000'; x.shadowBlur = 26; x.shadowOffsetY = 8; x.fillStyle = goldG(x, 285, 425); x.fillText('VERSUS', 512, 358, 800); x.restore(); x.lineWidth = 2; x.strokeStyle = '#fff3cf'; x.strokeText('VERSUS', 512, 358, 800);
    x.fillStyle = '#0b0709'; x.fillRect(150, 1318, 724, 104); x.strokeStyle = G; x.lineWidth = 5; x.strokeRect(150, 1318, 724, 104); x.font = '50px VCinzel'; x.fillStyle = '#ffe9b4'; x.fillText(o.name || 'Versus', 512, 1372, 660);
    x.fillStyle = G; for (const s of [-1, 1]) { dia(512 + s * 362, 1370, 24); dia(512 + s * 150, 1492, 9); } x.font = '34px VCinzel'; x.fillText('9 CARTES', 512, 1494);
  } else {
    ringD(760, 300); x.font = '330px VCinzel'; x.save(); x.shadowColor = '#000'; x.shadowBlur = 30; x.fillStyle = goldG(x, 620, 900); x.fillText('V', 512, 782); x.restore();
    x.fillStyle = '#f0d79c'; x.font = '44px VCinzel'; x.fillText(o.name || 'Versus', 512, 1190, 700); x.font = '30px VInter'; x.fillStyle = '#d8c39a'; ['7 communes, 1 rare et 1 brillante'].forEach((l, i) => x.fillText(l, 512, 1270 + i * 48)); x.fillStyle = G; dia(512, 1420, 22);
  }
  return c;
}
const list = I => {
  const M = ['#4a2510', '#a8662c', '#5c3012', '#b87634', '#3c1d0b'], ma = ['#04463f', '#1c9a8a', '#0a5f55', '#2bb3a0', '#033a34'], pi = ['#4a0f33', '#b03a80', '#661a48', '#c94d95', '#3c0a28'], ex = 'Carte d’exemple inventée pour cet aperçu.', D = 'Pour ton deck', S = 'Dans tes souhaits';
  return [
    ['drake', 'Dragon d’Obsidienne', 8, ['#2b1245', '#7a3fb0', '#3b1a63', '#8d54c2', '#241038'], ['#ffd98a', '#b14dff', '#3d1180', '#0c0420'], '#c07bff', 'dragon', 330, '[Dragon / Fusion / Effet]', 'ATK 3000   DEF 2500', 1, 1],
    ['aurore', 'Foudre d’Aurore', 8, ['#8f959c', '#f4f6f8', '#b9c0c7', '#ffffff', '#8b9199'], ['#ffffff', '#7dffc0', '#0d6a4a', '#03150f'], '#9dffd6', 'eclair', 300, '[Tonnerre / Synchro / Effet]', 'ATK 2800   DEF 2000', 1, 1],
    ['roi', 'Roi du Sceau', 7, ['#1c3f7a', '#6d9be0', '#2a559a', '#8bb4ee', '#17346a'], ['#fff3c4', '#5f8dff', '#1a2a86', '#060a26'], '#8db4ff', 'couronne', 300, '[Démon / Rituel / Effet]', 'ATK 2700   DEF 2400', 0, 1],
    ['lune', 'Lune Abyssale', 4, ['#050507', '#2c2c34', '#0b0b0e', '#3a3a44', '#040405'], ['#ffe9a8', '#c98a1c', '#2a1a4a', '#040208'], '#ffcf6a', 'lune', 290, '[Magicien / Xyz / Effet]', 'ATK 2500   DEF 2100', 0, 1],
    ['loup', 'Loup de Braise', 4, M, ['#ffce7a', '#d1491a', '#4a0f0a', '#140404'], '#ff8a3c', 'loup', 300, '[Bête / Effet]', 'ATK 1800   DEF 1000', 0, 0, '⭐', D],
    ['ame', 'Âme des Flammes', 4, M, ['#fff1b0', '#e8921c', '#5a2408', '#160702'], '#ffc14a', 'flamme', 290, '[Pyro / Effet]', 'ATK 1500   DEF 1700'],
    ['aile', 'Aile du Néant', 4, M, ['#bfe6ff', '#2f7bd6', '#0d2456', '#040814'], '#6fb8ff', 'aile', 300, '[Bête Ailée / Effet]', 'ATK 1200   DEF 400'],
    ['lames', 'Garde aux Deux Lames', 3, M, ['#e2f6ff', '#36a8ff', '#0a3a8a', '#020c22'], '#6cc6ff', 'epees', 310, '[Guerrier / Effet]', 'ATK 1400   DEF 1200'],
    ['golem', 'Veilleur de la Tour', 4, M, ['#fff0cf', '#c79a5a', '#4d3516', '#120b04'], '#ffdf9a', 'tour', 290, '[Rocher / Effet]', 'ATK 1000   DEF 2000'],
    ['magie', 'Appel du Brasier', 0, ma, ['#fffbd0', '#35e0b8', '#0a5a58', '#021a1a'], '#66ffd8', 'flamme', 290, '[Carte Magie]', '', 0, 0, '💛', S],
    ['sacre', 'Couronnement', 0, ma, ['#fff6d8', '#8fe05a', '#1d5a2a', '#04160a'], '#c8ff9a', 'couronne', 280, '[Carte Magie]', ''],
    ['piege', 'Tour des Maudits', 0, pi, ['#ffd6ec', '#e0368c', '#5a0a3e', '#18020f'], '#ff6db8', 'tour', 290, '[Carte Piège]', ''],
    ['voile', 'Voile du Néant', 0, pi, ['#e6dcff', '#7a3cff', '#1d0a4a', '#05020f'], '#b48cff', 'lune', 280, '[Carte Piège]', '']
  ].map(([k, name, lv, frame, sky, ray, im, sz, ty, st, bolts, star, mk, mark]) => ({ k, name, star, mk, mark: mark && mk + ' ' + mark, c: drawCard({ name, lv, frame, sky, ray, img: I['e_' + im], sz, txt: [ty, ex], st, bolts }) }));
};
return { back: drawBack, pack, list };
})();
