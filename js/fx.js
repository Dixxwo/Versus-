// Effets : sons synthétisés (désactivables), particules dorées, transitions
import { S } from './core.js';

/* ---------- sons : tout passe par le gestionnaire audio central (js/audio.js) ---------- */
import { play } from './audio.js';
export function sound(kind) { play(kind); }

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
    const duel = document.body.classList.contains('in-duel');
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
      g.beginPath(); g.arc(p.x * W, p.y * H, p.r * dpr, 0, 6.283);
      g.fillStyle = top ? `rgba(206,180,255,${p.a * tw})` : `rgba(246,214,140,${p.a * tw})`; g.shadowColor = top ? 'rgba(170,130,255,.9)' : 'rgba(240,207,127,.9)'; g.shadowBlur = 6 * dpr; g.fill();
    }
  };
  requestAnimationFrame(loop);
}
