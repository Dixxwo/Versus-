// OGORS : monnaie gagnée en jouant. Le solde vit sur le serveur (Supabase) ; l'appli ne fait qu'afficher et demander.
import { esc, sheet, closeSheet, toast, confirmBox } from './core.js';
// online.js est chargé à la demande : il dépend de screens.js, qui charge ce module (sinon boucle d'imports)
const ON = () => import('./online.js');
const api = new Proxy({}, { get: (_, k) => async (...a) => (await ON()).api[k](...a) });
export const whoami = async () => (await ON()).whoami();

export const PRICE = 1000;
export const OG = { bal: null };
export const fmt = n => Number(n || 0).toLocaleString('fr-FR');
// solde négatif = Ogors illimités (compte créateur)
export const show = b => b == null ? '…' : b < 0 ? '∞' : fmt(b);
export const infinite = () => OG.bal != null && OG.bal < 0;
export const ogi = (cls = '') => `<img class="ogi ${cls}" src="img/ogor.webp" alt="" aria-hidden="true">`;
// compteur : se met à jour partout où il est affiché
export const chip = () => `<a href="#/ogors" class="ogc" aria-label="Mes Ogors, voir l’historique">${ogi()}<b class="num" data-ogbal>${show(OG.bal)}</b></a>`;
export function setBal(b) { OG.bal = +b; document.querySelectorAll('[data-ogbal]').forEach(e => e.textContent = show(OG.bal)); }
export async function refreshBal() { try { if (!(await whoami())) return null; setBal(await api.ogors()); return OG.bal; } catch (e) { return null; } }

// compteur qui monte jusqu'au nouveau solde
function countUp(el, from, to, ms) {
  if (to < 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = show(to); return; }
  const t0 = performance.now(); const step = t => { const k = Math.min(1, (t - t0) / ms), e = 1 - (1 - k) ** 3; el.textContent = fmt(Math.round(from + (to - from) * e)); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
}
// panneau de récompense de l'écran de fin : claim() demande la récompense au serveur, qui décide seul
export async function rewardInto(box, claim) {
  if (!box) return;
  box.innerHTML = `<div class="ogr-l">${ogi()}<span class="sb">Calcul des Ogors…</span></div>`;
  const line = (t, cls = '') => { box.innerHTML = `<div class="ogr-l ${cls}">${ogi()}<span class="sb">${t}</span></div>`; };
  try {
    if (!(await whoami())) return line('Connecte-toi à ton compte en ligne pour gagner des Ogors');
    let r; for (let i = 0; i < 8; i++) { r = await claim(); if (!r?.wait) break; await new Promise(f => setTimeout(f, 2000)); } // l'hôte enregistre la fin
    if (!r || r.wait) return line('Fin du duel pas encore enregistrée : aucun Ogor pour l’instant');
    const before = OG.bal != null && OG.bal >= 0 ? OG.bal : r.balance - (r.gained || 0); setBal(r.balance);
    if (r.quit) return line(`Abandon : aucun Ogor · Solde ${show(r.balance)}`, 'off');
    if (r.short) return line(`Duel trop court (moins de 2 minutes) : aucun Ogor · Solde ${show(r.balance)}`, 'off');
    if (r.early) return line(`Une récompense contre l’IA toutes les 3 minutes · Solde ${show(r.balance)}`, 'off');
    if (r.already || !r.gained) return line(`Déjà récompensé · Solde ${show(r.balance)}`, 'off');
    box.innerHTML = `<div class="ogr-w"><span class="ogr-burst" aria-hidden="true">${'<i></i>'.repeat(10)}</span>${ogi('big')}<div><div class="ogr-g">+${fmt(r.gained)} <small>OGORS</small></div><div class="sb">Solde actuel : <b class="num ogr-b">${show(before)}</b> OGORS</div></div></div>`;
    countUp(box.querySelector('.ogr-b'), before, r.balance, 1100);
  } catch (e) { line('Ogors indisponibles pour le moment (connexion ?)', 'off'); }
}
export const rewardSlot = () => '<div class="ogr" aria-live="polite"></div>';

// achat d'un booster : un numéro d'achat par booster, réutilisé si on réessaie (jamais deux déductions)
export async function buy(nonce, set) { const r = await api.ogorsBuy(nonce, set); setBal(r.balance); return r; }
// copies en trop d'un booster : 50 Ogors chacune (le serveur vérifie que le booster a bien été acheté)
export const DUPE = 50;
export async function dupes(nonce, n) { const r = await api.ogorsDupes(nonce, n); setBal(r.balance); return r; }

// historique des Ogors
const KIND = { dupe: '♻', cosmetic: '✨', gift: '💝', start: '🎁', match: '⚔', ai: '🤖', puzzle: '🧩', daily: '☀', booster: '🎴', album: '📚' };
export const page = {
  nav: 'coll',
  html: hdr => hdr('Mes Ogors', 'HISTORIQUE', 'back') + `<div class="ogp"><div class="pn ogp-top">${ogi('big')}<div class="grow"><div class="lab">SOLDE</div><div class="gt ogp-b num" data-ogbal>${show(OG.bal)}</div><div class="sb">${infinite() ? 'Ogors illimités (créateur) · ' : ''}1 booster = ${fmt(PRICE)} Ogors · gagnés en duel et dans les défis</div></div><a class="pg sm" href="#/booster">Boosters</a></div><div id="ogl" class="list"><p class="sb">Chargement…</p></div></div>`,
  mount: async () => {
    const el = document.getElementById('ogl'); if (!el) return;
    if (!(await whoami())) { el.innerHTML = '<div class="pn empty">Connecte-toi à ton compte en ligne pour gagner des Ogors. <a href="#/compte">Mon compte ›</a></div>'; return; }
    try { const [b, L] = await Promise.all([api.ogors(), api.ogorsTx()]); setBal(b); if (!document.body.contains(el)) return;
      el.innerHTML = L.length ? L.map(t => `<div class="pn row-p ogt"><span class="ogt-k" aria-hidden="true">${KIND[t.kind] || '•'}</span><div class="grow"><div class="nm">${esc(t.label || '')}</div><div class="sb">${new Date(t.created_at).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · solde ${infinite() ? '∞' : fmt(t.balance_after)}</div></div><b class="num ${t.amount < 0 ? 'loss' : 'win'}">${t.amount > 0 ? '+' : ''}${fmt(t.amount)}</b></div>`).join('') : '<div class="pn empty">Aucun mouvement pour l’instant</div>';
    } catch (e) { el.innerHTML = '<div class="pn empty">Impossible de charger l’historique (connexion ?)</div>'; }
  }
};

// créateur : donner des Ogors à un joueur (un numéro de don par envoi : jamais deux dons pour un double appui)
export function giveBtn() { return infinite() ? '<button class="pg md dark ogive" data-ogive>' + ogi() + ' Donner des Ogors</button>' : ''; }
export function giveSheet(p) {
  const nonce = crypto.randomUUID();
  const el = sheet(`<div class="center">${ogi('big')}<div class="gt h2" style="margin:6px 0 2px">Donner des Ogors</div><p class="sb" style="margin:0 0 12px">à ${esc(p.pseudo)}</p></div>
    <label class="fld"><span>Nombre d’Ogors</span><input class="inp num" id="ogn" type="number" inputmode="numeric" min="1" max="1000000" step="1" value="1000"></label>
    <div class="row" style="gap:6px;flex-wrap:wrap;justify-content:center;margin:8px 0 14px">${[1000, 5000, 10000, 50000].map(n => `<button class="chip" data-q="${n}">${fmt(n)}</button>`).join('')}</div>
    <button class="pg big" data-go style="width:100%">Donner</button>`);
  const inp = el.querySelector('#ogn');
  el.addEventListener('click', async e => { const q = e.target.closest('[data-q]'); if (q) inp.value = q.dataset.q;
    const g = e.target.closest('[data-go]'); if (!g) return; const n = Math.floor(+inp.value);
    if (!(n >= 1 && n <= 1e6)) return toast('Choisis un nombre entre 1 et 1 000 000');
    if (!await confirmBox(`Donner ${fmt(n)} Ogors à ${p.pseudo} ?`, 'Donner', false, 'Annuler')) return giveSheet(p);
    try { const r = await api.ogorsGrant(p.id, n, nonce); toast(r.already ? 'Don déjà envoyé' : `✓ ${fmt(n)} Ogors donnés à ${r.pseudo}`); } catch (er) { toast(er.message); } });
}
