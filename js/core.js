// Versus — noyau : stockage, utilitaires, routeur
export const $ = (s, r = document) => r.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const pct = (a, b) => b ? Math.round(a * 100 / b) : 0;
export const fmtDate = d => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
export const fmtNum = n => Number(n).toLocaleString('fr-FR');

/* ---------- IndexedDB ---------- */
let dbp;
function db() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open('versus', 1);
    r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('kv'); d.createObjectStore('cards', { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode); const s = t.objectStore(store); let out;
    const r = fn(s); if (r) r.onsuccess = () => { out = r.result; };
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error);
  });
}
export const kvGet = k => tx('kv', 'readonly', s => s.get(k));
export const kvSet = (k, v) => tx('kv', 'readwrite', s => s.put(v, k));
export const cardGet = id => tx('cards', 'readonly', s => s.get(Number(id)));
export const cardsPut = list => tx('cards', 'readwrite', s => { list.forEach(c => s.put(c)); });
export const cardsAll = () => tx('cards', 'readonly', s => s.getAll());

/* ---------- état ---------- */
const DEFAULT = () => ({
  v: 1, onboarded: false, created: Date.now(),
  profile: { pseudo: '', avatar: { kind: 'portrait', id: 'rival', ring: 0 } },
  decks: [], collection: {}, matches: [], opponents: [], wishlistDone: {}, badges: {}, settings: { sound: true }
});
export const S = { data: DEFAULT(), cards: new Map() };
export async function load() {
  try {
    const d = await kvGet('state');
    if (d) S.data = Object.assign(DEFAULT(), d);
    // les duels contre l'IA ne comptent pas dans les stats : on retire ceux enregistrés avant
    if (S.data.matches?.some(m => m.sim && !m.online)) { S.data.matches = S.data.matches.filter(m => !(m.sim && !m.online)); kvSet('state', S.data).catch(() => {}); }
    const all = await cardsAll(); all.forEach(c => S.cards.set(c.id, c));
  } catch (e) { console.warn('stockage indisponible', e); }
  try { navigator.storage?.persist?.(); } catch (e) {}
}
let saveT;
export function save() {
  clearTimeout(saveT);
  saveT = setTimeout(() => kvSet('state', S.data).catch(e => toast('Sauvegarde impossible : ' + e.message)), 150);
}
export function resetAll() { S.data = DEFAULT(); return kvSet('state', S.data); }

/* ---------- toast / sheet ---------- */
export function toast(msg) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
}
export function sheet(html, onMount, lock) { // lock : une question du duel ne se ferme pas d'un toucher à côté (il faut répondre)
  const had = !!document.getElementById('sheet'); document.getElementById('sheet')?.remove(); if (!had) dispatchEvent(new Event('sheet-open'));
  const ov = document.createElement('div'); ov.className = 'ov' + (lock ? ' lock' : ''); ov.id = 'sheet';
  ov.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${lock ? '' : '<div class="grab"></div>'}${html}</div>`;
  if (!lock) ov.addEventListener('click', e => { if (e.target === ov) closeSheet(); });
  document.body.appendChild(ov);
  if (!lock) dragClose(ov.firstElementChild);
  onMount && onMount(ov.firstElementChild);
  const f = matchMedia('(orientation:landscape) and (pointer:coarse)').matches ? null : ov.querySelector('input,select,textarea'); // téléphone couché : le clavier cacherait toute la fiche
  f && setTimeout(() => f.focus(), 250);
  return ov.firstElementChild;
}
// Glisser la fiche vers le bas (depuis la poignée ou quand elle est en haut) pour la fermer ; pas depuis une carte qui s'incline (.tilt)
function dragClose(sh) {
  let y0 = null, dy = 0;
  sh.addEventListener('touchstart', e => { const onGrab = e.target.closest('.grab'); if (!onGrab && sh.scrollTop > 0) return; if (e.target.closest('input,textarea,select,button,.stepper,.tilt')) return; y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
  sh.addEventListener('touchmove', e => { if (y0 == null) return; dy = e.touches[0].clientY - y0; if (dy <= 0) { sh.style.transform = ''; return; } if (e.cancelable) e.preventDefault(); sh.classList.add('drag'); sh.style.transform = `translateY(${dy}px)`; }, { passive: false });
  sh.addEventListener('touchend', () => { if (y0 == null) return; y0 = null; sh.classList.remove('drag');
    if (dy > 110) { sh.style.transition = 'transform .2s ease-in'; sh.style.transform = 'translateY(110%)'; setTimeout(closeSheet, 190); }
    else { sh.style.transition = 'transform .25s cubic-bezier(.2,.8,.2,1)'; sh.style.transform = ''; } });
}
export function closeSheet() { const el = document.getElementById('sheet'); if (el) { el.remove(); dispatchEvent(new Event('sheet-close')); } }
export function confirmBox(text, okLabel = 'Confirmer', danger = false, noLabel = 'Annuler') {
  return new Promise(res => {
    const el = sheet(`<div class="center" style="padding:6px 0 14px"><div class="gt h3" style="margin-bottom:10px">${esc(text)}</div></div>
      <div class="row"><button class="pg dark md" data-x="no" data-sfx="ui_back">${esc(noLabel)}</button><button class="pg md ${danger ? 'red' : ''}" data-x="ok" data-sfx="ui_confirm">${esc(okLabel)}</button></div>`);
    el.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (!b) return; closeSheet(); res(b.dataset.x === 'ok'); });
  });
}

/* ---------- vibrations ---------- */
export const buzz = (ms = 12) => { try { navigator.vibrate?.(ms); } catch (e) {} };
