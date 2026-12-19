// Effets : sons synthétisés (désactivables), particules dorées, transitions
import { S } from './core.js';

/* ---------- sons : générés en direct, aucun fichier à télécharger ---------- */
let ac;
const on = () => S.data.settings?.sound !== false;
function ctx() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); } if (ac.state === 'suspended') ac.resume(); return ac; }
function tone(f, t0, dur, type = 'sine', vol = .12, f2) {
  const a = ctx(); if (!a) return; const o = a.createOscillator(), g = a.createGain(); const t = a.currentTime + t0;
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .02);
}
function noise(t0, dur, vol = .08, hp = 1200) {
  const a = ctx(); if (!a) return; const n = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate); const d = n.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol;
  s.buffer = n; s.connect(f).connect(g).connect(a.destination); s.start(a.currentTime + t0);
}
export function sound(kind) {
  if (!on()) return; try {
    if (kind === 'tap') tone(880, 0, .06, 'triangle', .05);
    else if (kind === 'card') { noise(0, .12, .06, 2500); tone(520, .02, .08, 'triangle', .04); }
    else if (kind === 'hit') { tone(180, 0, .25, 'sawtooth', .08, 60); noise(0, .15, .07, 600); }
    else if (kind === 'heal') { tone(660, 0, .18, 'sine', .07); tone(990, .08, .22, 'sine', .06); }
    else if (kind === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .12, .5, 'triangle', .08));
    else if (kind === 'lose') [392, 330, 262].forEach((f, i) => tone(f, i * .18, .55, 'sine', .07));
    else if (kind === 'coin') { tone(1400, 0, .08, 'square', .03); tone(2100, .07, .2, 'triangle', .05); }
    else if (kind === 'badge') [784, 988, 1319].forEach((f, i) => tone(f, i * .09, .35, 'triangle', .07));
  } catch (e) {}
}

/* ---------- particules dorées : canvas léger, en pause en duel et en arrière-plan ---------- */
export function particles() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = document.createElement('canvas'); cv.id = 'dust'; cv.setAttribute('aria-hidden', 'true'); document.body.insertBefore(cv, document.getElementById('frame'));
  const g = cv.getContext('2d'); let W, H, dpr, P = [];
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; };
  size(); addEventListener('resize', size);
  const N = Math.round(Math.min(46, innerWidth / 9));
  const mk = () => ({ x: Math.random(), y: Math.random(), r: .6 + Math.random() * 1.8, s: .00012 + Math.random() * .00035, w: Math.random() * 6.28, a: .25 + Math.random() * .55 });
  for (let i = 0; i < N; i++) P.push(mk());
  let last = 0, mode = '';
  const loop = t => {
    requestAnimationFrame(loop);
    if (document.hidden || t - last < 33) return; // ~30 i/s suffit
    const dt = Math.min(60, t - last); last = t;
    const duel = document.body.classList.contains('in-duel'); const sp = !duel && document.body.dataset.page === 'splash';
    if ((duel ? 'd' : 'n') !== mode) { mode = duel ? 'd' : 'n'; P.forEach(p => { p.y = Math.random(); }); }
    g.clearRect(0, 0, W, H);
    for (const p of P) {
      p.w += dt * .0012; p.x += Math.sin(p.w) * .00012 * dt;
      let top = false, fade = 1;
      if (duel) {
        // en duel : chaque moitié a ses poussières, qui montent vers le milieu du point de vue de chaque joueur
        if (p.side == null) p.side = Math.random() < .5 ? 't' : 'b';
        top = p.side === 't';
        if (top) { p.y += p.s * dt * 1.2; if (p.y > .44) { p.y = -.02; p.x = Math.random(); } fade = Math.min(1, (.44 - p.y) / .12); }
        else { p.y -= p.s * dt * 1.2; if (p.y < .56) { p.y = 1.02; p.x = Math.random(); } fade = Math.min(1, (p.y - .56) / .12); }
      } else { p.y -= p.s * dt; if (p.y < -.02) { p.y = 1.02; p.x = Math.random(); } }
      const tw = (.6 + .4 * Math.sin(p.w * 2.3)) * fade;
      g.beginPath(); g.arc(p.x * W, p.y * H, p.r * dpr * (sp ? 2 : 1), 0, 6.283);
      g.fillStyle = top ? `rgba(206,180,255,${p.a * tw})` : sp ? `rgba(255,236,180,${Math.min(1, p.a * tw * 1.5)})` : `rgba(246,214,140,${p.a * tw})`; g.shadowColor = top ? 'rgba(170,130,255,.9)' : sp ? 'rgba(255,200,90,1)' : 'rgba(240,207,127,.9)'; g.shadowBlur = (sp ? 14 : 6) * dpr; g.fill();
    }
  };
  requestAnimationFrame(loop);
}
