// Gestionnaire audio central de Versus : un seul endroit décide si un son joue, à quel volume, et sans saturer.
// Web Audio : sons décodés une fois, pistes de volume (interface, effets, musique), musique en boucle avec fondus enchaînés.
import { S, save } from './core.js';
import { SOUNDS, MUSIC, MUSIC_OLD, PAGE_MUSIC, OMBRE, CATS, LEGACY, DEFAULTS } from './audio-map.js';

const BASE = '/assets/audio/';
const VER = '1', BASE_VOL = .55; // volume de base moyen, quel que soit le réglage gardé sur le téléphone
let ac = null, buses = null, duck = null; const buf = new Map(), loading = new Map(), last = new Map(); let voices = [];
const MAX_VOICES = 12;
const DEV = /^(127\.0\.0\.1|localhost)$/.test(location.hostname); const devLog = [];

// ---------- réglages ----------
export function prefs() {
  S.data.settings ||= {}; let a = S.data.settings.audio;
  if (!a) { a = S.data.settings.audio = JSON.parse(JSON.stringify(DEFAULTS)); if (S.data.settings.sound === false) a.on.master = false; }
  a.on = { ...DEFAULTS.on, ...(a.on || {}) }; a.vol = { ...DEFAULTS.vol, ...(a.vol || {}) }; return a;
}
let syncT = 0;
export function setPref(kind, key, val) {
  const a = prefs(); a[kind][key] = val; a.t = Date.now(); save(); applyVolumes();
  if (kind === 'on' && (key === 'music' || key === 'master') && !val) stopMusic(.3);
  if (kind === 'on' && ((key === 'music' || key === 'master') && val || key === 'musicOld') && musicWanted) playMusic(musicWanted);
  clearTimeout(syncT); syncT = setTimeout(() => dispatchEvent(new CustomEvent('audio-prefs', { detail: a })), 1200);
}
export function resetPrefs() { S.data.settings.audio = { ...JSON.parse(JSON.stringify(DEFAULTS)), t: Date.now() }; save(); applyVolumes(); if (musicWanted) playMusic(musicWanted); dispatchEvent(new CustomEvent('audio-prefs', { detail: prefs() })); }
// réglages venus du compte en ligne (s'ils sont plus récents)
export function mergeRemote(r) { if (!r || !r.on) return; const a = prefs(); if ((r.t || 0) > (a.t || 0)) { S.data.settings.audio = { on: { ...DEFAULTS.on, ...r.on }, vol: { ...DEFAULTS.vol, ...r.vol }, t: r.t }; save(); applyVolumes(); if (!enabled('music')) stopMusic(.3); else if (musicWanted) playMusic(musicWanted); } }
export const enabled = cat => { const a = prefs(); return a.on.master && a.on[cat] !== false; };

// ---------- moteur ----------
function ctx() {
  if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return ac; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
  ac = new A(); const master = ac.createGain(); master.connect(ac.destination);
  // petit limiteur pour éviter la saturation quand plusieurs sons se superposent
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -10; comp.knee.value = 8; comp.ratio.value = 6; comp.attack.value = .003; comp.release.value = .2; comp.connect(master);
  buses = { master, ui: ac.createGain(), sfx: ac.createGain(), music: ac.createGain() };
  ['ui', 'sfx', 'music'].forEach(k => buses[k].connect(comp));
  duck = ac.createGain(); buses.music.disconnect(); buses.music.connect(duck).connect(comp);
  applyVolumes(); return ac;
}
function applyVolumes() {
  if (!buses) return; const v = prefs().vol, t = ac.currentTime;
  buses.master.gain.setTargetAtTime(v.master * BASE_VOL, t, .03); buses.ui.gain.setTargetAtTime(v.ui, t, .03); buses.sfx.gain.setTargetAtTime(v.sfx, t, .03); buses.music.gain.setTargetAtTime(v.music, t, .05);
}
// déblocage au premier toucher (obligatoire sur iPhone)
let warmed = false;
const unlock = () => { const a = ctx(); if (a && a.state === 'suspended') a.resume().catch(() => {}); if (!warmed) { warmed = true; preload(['ui']); } };
addEventListener('pointerdown', unlock, { capture: true, passive: true }); addEventListener('touchend', unlock, { capture: true, passive: true });

async function load(path) {
  if (buf.has(path)) return buf.get(path); if (loading.has(path)) return loading.get(path);
  const p = (async () => { const a = ctx(); if (!a) return null; const r = await fetch(BASE + path + '.mp3?v=' + VER); if (!r.ok) return null; const ab = await r.arrayBuffer(); return await new Promise((ok, ko) => a.decodeAudioData(ab, ok, ko)); })()
    .then(b => { if (b) buf.set(path, b); loading.delete(path); return b; }).catch(() => { loading.delete(path); return null; });
  loading.set(path, p); return p;
}
// précharger une catégorie (ex. au début d'un duel) pour que les sons partent sans attente
export function preload(cats) { if (!prefs().on.master) return; Object.keys(SOUNDS).filter(id => cats.includes(SOUNDS[id][1])).forEach(id => load(file(id))); }
const file = id => OMBRE.includes(id) && !prefs().on.musicOld ? 'ombre/' + id : SOUNDS[id][0];

// jouer un événement sonore
export async function play(id, opt = {}) {
  try {
    id = LEGACY[id] || id; const s = SOUNDS[id]; if (!s) return; const [, cat, gap = 80, vary = 0] = s, path = file(id);
    if (!enabled(cat)) return;
    const now = performance.now(); if (last.has(id) && now - last.get(id) < gap) return; last.set(id, now);
    const a = ctx(); if (!a || a.state !== 'running') { if (a) a.resume().catch(() => {}); }
    const b = buf.get(path) || await load(path); if (!b || !ac) return;
    if (performance.now() - now > 400 && !opt.late) return; // trop tard : on ne joue pas un son décalé
    if (ac.state !== 'running') { try { await Promise.race([ac.resume(), new Promise(r => setTimeout(r, 250))]); } catch (e) {} if (ac.state !== 'running') return; } // bloqué par le navigateur (avant le premier toucher) : on ne le garde pas pour plus tard
    if (DEV) devLog.push(id);
    const src = ac.createBufferSource(); src.buffer = b; src.playbackRate.value = 1 + (vary ? (Math.random() * 2 - 1) * vary : 0) + (opt.rate || 0);
    const g = ac.createGain(); g.gain.value = opt.vol ?? 1; src.connect(g).connect(buses[CATS[cat].bus]);
    voices = voices.filter(v => v.end > ac.currentTime); if (voices.length >= MAX_VOICES) { const o = voices.shift(); try { o.g.gain.setTargetAtTime(0, ac.currentTime, .02); o.src.stop(ac.currentTime + .1); } catch (e) {} }
    if (path.startsWith('ombre/') && b.duration > 4) { const t = ac.currentTime + (opt.delay || 0), g = duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(.4, t, .12); g.setTargetAtTime(1, t + b.duration * .55, .7); } // la musique s'efface un instant derrière les grands moments
    src.start(ac.currentTime + (opt.delay || 0)); voices.push({ src, g, end: ac.currentTime + b.duration / src.playbackRate.value });
  } catch (e) {}
}

// ---------- musique : menus, préparation, et 3 ambiances de duel, enchaînées en fondu ----------
let musicWanted = null, mcur = null;
export async function playMusic(level = 'calm') {
  musicWanted = level; if (!enabled('music')) return;
  const a = ctx(); if (!a) return; const track = () => (prefs().on.musicOld ? MUSIC_OLD : MUSIC)[level], m = track();
  if (!m) return stopMusic(1.2); // l'ancienne bande-son n'a rien pour les menus
  if (mcur && mcur.f === m.f) return;
  const b = await load(m.f); if (!b || musicWanted !== level || track() !== m || !enabled('music') || (mcur && mcur.f === m.f)) return;
  const d = m.d || b.duration, src = ac.createBufferSource(); src.buffer = b; src.loop = true; const g = ac.createGain(); g.gain.value = 0; src.connect(g).connect(buses.music);
  // boucle prise à l'intérieur de la marge : le silence ajouté par l'encodage MP3 n'est jamais entendu
  const from = m.d ? .25 : 0; if (m.d) { src.loopStart = from; src.loopEnd = from + d; }
  const t = ac.currentTime, sync = mcur && mcur.duel && level in MUSIC_OLD && mcur.d === d, t0 = sync ? mcur.t0 : t;
  src.start(t, from + (t - t0 + from) % d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 1.4);
  if (mcur) fadeOut(mcur, 2.4);
  mcur = { src, g, level, f: m.f, d, duel: level in MUSIC_OLD, t0 };
  // une musique décodée pèse ~23 Mo : on ne garde que la famille en cours (duel ou menus)
  const keep = mcur.duel ? Object.keys(MUSIC_OLD).map(k => (prefs().on.musicOld ? MUSIC_OLD : MUSIC)[k].f) : [m.f];
  for (const k of [...buf.keys()]) if (k.startsWith('music/') && !keep.includes(k)) buf.delete(k);
}
function fadeOut(o, s) { const t = ac.currentTime; o.g.gain.cancelScheduledValues(t); o.g.gain.setValueAtTime(o.g.gain.value, t); o.g.gain.linearRampToValueAtTime(0, t + s); try { o.src.stop(t + s + .1); } catch (e) {} }
// à chaque changement d'écran
export function pageMusic(page) { if (page === 'simplay') return; const l = page in PAGE_MUSIC ? PAGE_MUSIC[page] : 'menu'; if (l) playMusic(l); else stopMusic(1.2, true); }
export function stopMusic(fade = 1.5, forget = false) {
  if (forget) musicWanted = null; if (!mcur || !ac) return; fadeOut(mcur, fade); mcur = null;
}
export const musicLevel = () => musicWanted;
// l'appli passe en arrière-plan : on coupe la musique, on la reprend au retour
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); });

// ---------- sons de l'interface : une seule règle pour tous les boutons ----------
const BACK = /^(retour|annuler|fermer|non|quitter|plus tard|‹|×|\ue006)$/i;
function uiFamily(el) {
  if (el.dataset.sfx) return el.dataset.sfx;
  if (el.closest('#sim .hcd, #sim .scd, #sim .sz, #sim .pile')) return 'card_select';
  if (el.matches('.tgl, [role=switch]')) return el.classList.contains('on') || el.getAttribute('aria-checked') === 'true' ? 'ui_toggle_off' : 'ui_toggle_on';
  if (el.closest('[data-seg], nav, .nav, .tabs, [role=tab]')) return 'ui_tab';
  if (el.matches('[data-back], [data-close], .x, .back') || BACK.test((el.textContent || '').trim())) return 'ui_back';
  if (el.matches('.pick, [data-pk], [data-i]')) return 'ui_select';
  if (el.matches('[data-view]')) return 'ui_hover';
  if (el.matches('.pg:not(.dark):not(.sm)')) return 'ui_click_main';
  return 'ui_click';
}
document.addEventListener('click', e => {
  const el = e.target.closest('button, a[href], [role=button], [role=switch], summary'); if (!el || el.disabled) return;
  play(uiFamily(el));
}, true);
addEventListener('sheet-open', () => play('ui_open'));
addEventListener('sheet-close', () => play('ui_close'));
// carrousels qui s'arrêtent sur un élément
document.addEventListener('scrollend', e => { const t = e.target; if (t && t.nodeType === 1 && getComputedStyle(t).scrollSnapType.includes('x')) play('ui_scroll'); }, true);

// outils de test locaux (jamais actifs en ligne)
if (DEV) window.__audio = { log: devLog, bus: () => buses && Object.fromEntries(Object.entries(buses).map(([k, g]) => [k, +g.gain.value.toFixed(3)])), music: () => mcur && mcur.level, piste: () => mcur && { f: mcur.f, pos: (ac.currentTime - mcur.t0) % mcur.d, gain: +mcur.g.gain.value.toFixed(3), enMemoire: [...buf.keys()].filter(k => k.startsWith('music/')) }, sortie: () => buses.music, duck: () => duck && duck.gain.value, state: () => ac && ac.state };
