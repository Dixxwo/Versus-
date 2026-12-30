// Vitrine du profil : 3 cartes de ma collection, dans leur meilleure version, montrées à mes amis (envoyées avec l'avatar public)
import { S, esc, save, toast, sheet, closeSheet } from './core.js';
import { ensure, cname } from './cards.js';
import { vcard } from './ui.js';
import { FIN, NAMEF, lookCls, RFR } from './booster.js';
const rfr = r => RFR[r] || r;

export const N = 3;
const RANK = { fx: 5, scr: 4, ur: 3, sr: 2, r: 1 };
const rank = r => RANK[FIN(r)] || 0;
// meilleure version possédée d'une carte (rareté la plus forte)
const best = id => Object.keys(S.data.prints?.[id] || {}).sort((a, b) => rank(b) - rank(a))[0] || '';
export const mine = () => { const v = (S.data.profile.show || []).slice(0, N); while (v.length < N) v.push(null); return v.map(x => x && S.data.collection[x.id] ? x : null); };
// ce qui part avec l'avatar public : seulement des nombres et des noms de rareté connus
export const pub = () => mine().map(x => x ? { id: +x.id, r: String(x.r || '').slice(0, 40) } : null);
const clean = list => (Array.isArray(list) ? list : []).slice(0, N).map(x => x && Number.isInteger(+x.id) && +x.id > 0 ? { id: +x.id, r: typeof x.r === 'string' ? x.r.slice(0, 40) : '' } : null);

const tile = (x, i, own) => x
  ? `<button class="cg vit-c fin-${FIN(x.r) || 'n'}${lookCls(x.r)}" data-vit="${i}" aria-label="${esc(cname(x.id))}${x.r ? ' · ' + esc(rfr(x.r)) : ''}">${vcard(x.id, 'grid-vc', NAMEF(x.r))}</button>`
  : own ? `<button class="vit-c vit-e" data-vit="${i}" aria-label="Choisir une carte pour la vitrine"><span aria-hidden="true">＋</span><small>Ajouter</small></button>` : '';

// list : vitrine d'un ami (avatar.show) ou la mienne (own)
export function html(list, own) {
  const L = own ? mine() : clean(list); if (!own && !L.some(Boolean)) return '';
  return `<div class="vit${own ? ' own' : ''}" data-vl="${esc(JSON.stringify(L))}"><div class="vit-g">${L.map((x, i) => tile(x, i, own)).join('')}</div></div>`;
}
// noms et images des cartes chargés, puis la vitrine est redessinée (on la recherche dans la page : l'écran a pu être redessiné entre-temps)
export async function mount(root) {
  const first = (root || document).querySelector('.vit'); if (!first) return;
  const L = JSON.parse(first.dataset.vl || '[]'); await ensure(L.filter(Boolean).map(x => x.id)).catch(() => {});
  const box = document.querySelector('.vit'); if (!box) return; const own = box.classList.contains('own');
  box.querySelector('.vit-g').innerHTML = (own ? mine() : clean(JSON.parse(box.dataset.vl || '[]'))).map((x, i) => tile(x, i, own)).join('');
  (await import('./frcard.js')).hydrate(box);
}
document.addEventListener('click', e => {
  const b = e.target.closest('.vit [data-vit]'); if (!b || b.closest('#sheet')) return; const box = b.closest('.vit'), i = +b.dataset.vit;
  if (box.classList.contains('own')) return pick(i, () => { const v = document.querySelector('.vit.own'); if (v) { v.dataset.vl = JSON.stringify(mine()); mount(); } });
  const x = clean(JSON.parse(box.dataset.vl || '[]'))[i]; if (x) zoom(x);
});
function zoom(x) {
  const el = sheet(`<div class="vit-z"><div class="cg vit-zc fin-${FIN(x.r) || 'n'}${lookCls(x.r)}">${vcard(x.id, 'grid-vc', NAMEF(x.r))}</div><div class="gt h2 center">${esc(cname(x.id))}</div>${x.r ? `<div class="sb center">${esc(rfr(x.r))}</div>` : ''}</div>`);
  import('./frcard.js').then(m => m.hydrate(el));
}
// choisir une carte de ma collection pour la case i
async function pick(i, onChange) {
  const cur = mine()[i]; await ensure(Object.keys(S.data.collection || {}).map(Number)).catch(() => {});
  const all = Object.keys(S.data.collection || {}).map(id => ({ id: +id, r: best(id) })).sort((a, b) => rank(b.r) - rank(a.r) || cname(a.id).localeCompare(cname(b.id), 'fr'));
  if (!all.length) return toast('Ta collection est vide : ouvre un booster ou ajoute des cartes');
  const el = sheet(`<div class="gt h2 center" style="margin-bottom:8px">Ma vitrine · case ${i + 1}</div><p class="sb center" style="margin:0 0 10px">Tes amis voient ces 3 cartes sur ton profil, dans ta meilleure version.</p>
    <label class="search" style="margin-bottom:10px"><span class="sr">Chercher</span><input id="vq" type="search" placeholder="Chercher une carte…" autocomplete="off"></label><div class="vit-p" id="vl"></div>${cur ? '<button class="lnk danger" data-vx style="display:block;margin:12px auto 0">Vider cette case</button>' : ''}`);
  const list = el.querySelector('#vl');
  const draw = q => { const f = q ? all.filter(x => cname(x.id).toLowerCase().includes(q)) : all; list.innerHTML = f.slice(0, 60).map(x => `<button class="cg vit-pc fin-${FIN(x.r) || 'n'}${lookCls(x.r)}" data-pid="${x.id}" data-pr="${esc(x.r)}" aria-label="${esc(cname(x.id))}">${vcard(x.id, 'grid-vc', NAMEF(x.r))}</button>`).join('') || '<p class="sb center">Aucune carte</p>'; import('./frcard.js').then(m => m.hydrate(list)); };
  draw(''); el.querySelector('#vq').addEventListener('input', e => draw(e.target.value.trim().toLowerCase()));
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-pid]'), x = e.target.closest('[data-vx]'); if (!b && !x) return;
    const v = mine(); v[i] = b ? { id: +b.dataset.pid, r: b.dataset.pr } : null;
    S.data.profile.show = v; save(); closeSheet(); onChange?.();
    import('./online.js').then(m => m.syncAvatar?.()).catch(() => {}); // tes amis la voient à leur prochain passage
  });
}
