// Cosmétiques : catalogue, ce qui est débloqué, et l'accès « tout débloqué » donné par le compte créateur (vérifié par le serveur).
import { S, esc, save, toast, sheet } from './core.js';

export const KINDS = [['ring', 'Anneaux d’avatar'], ['sleeve', 'Sleeves'], ['card', 'Effets sur les cartes'], ['arrow', 'Flèches d’attaque']];
export const RARE = { 0: 'Offert', 1: 'Commun', 2: 'Rare', 3: 'Épique', 4: 'Légendaire' };
// how : comment le débloquer (les quêtes et les défis donneront ces récompenses)
export const CATALOG = [
  ['ring-or', 'ring', 'Néon d’or', 1, 'Finir les Défis Débutant'], ['ring-feu', 'ring', 'Brasier', 1, 'Gagner 3 duels d’affilée'],
  ['ring-lianes', 'ring', 'Lianes sacrées', 1, 'Créer 5 decks'], ['ring-maree', 'ring', 'Marée', 2, 'Gagner 10 duels en ligne'],
  ['ring-orage', 'ring', 'Orage', 4, 'Gagner 10 duels d’affilée'], ['ring-runes', 'ring', 'Runes du Pharaon', 4, 'Finir tous les Défis'],
  ['sl-obsidienne', 'sleeve', 'Obsidienne et or', 0, ''], ['sl-magma', 'sleeve', 'Magma', 2, 'Gagner 5 duels d’affilée'],
  ['sl-abysses', 'sleeve', 'Abysses', 2, 'Gagner 25 duels en ligne'], ['sl-foret', 'sleeve', 'Forêt ancienne', 2, 'Avoir 100 cartes en collection'],
  ['sl-tempete', 'sleeve', 'Tempête', 3, 'Infliger 8000 dégâts d’un coup'], ['sl-pharaon', 'sleeve', 'Pharaon', 4, 'Finir les Défis Expert'],
  ['cd-feu', 'card', 'Feu', 2, 'Finir les Défis Intermédiaire'], ['cd-eau', 'card', 'Eau', 3, 'Gagner sans perdre un seul PV'],
  ['cd-foudre', 'card', 'Foudre', 3, 'Gagner au tour 2'], ['cd-lianes', 'card', 'Lianes', 3, 'Faire 5 Invocations Spéciales en un tour'],
  ['cd-neon', 'card', 'Néon rose', 3, 'Gagner avec moins de 1000 PV'],
  ['ar-flamme', 'arrow', 'Flamme', 2, 'Finir les Défis Avancé'], ['ar-torrent', 'arrow', 'Torrent', 3, 'Gagner 50 duels en ligne'],
  ['ar-eclair', 'arrow', 'Éclair', 4, 'Gagner 10 duels d’affilée'], ['ar-or', 'arrow', 'Néon d’or', 2, 'Gagner en 2 contre 2 avec un ami']
].map(([id, kind, name, rare, how]) => ({ id, kind, name, rare, how }));

const C = () => (S.data.cosmetics ||= { earned: [], equipped: {}, access: null });
export const allOpen = () => { const a = C().access; return !!(a && a.granted && a.enabled); };
export const owned = id => { const it = CATALOG.find(x => x.id === id); return !!it && (it.rare === 0 || allOpen() || C().earned.includes(id)); };
export const equipped = kind => { const id = C().equipped[kind]; return id && owned(id) ? id : null; }; // un objet repris (accès coupé) n'est plus porté

async function api() { const o = await import('./online.js'); return (await o.whoami()) ? o.api : null; }
export async function refreshAccess() { try { const a = await api(); if (a) { C().access = await a.cosMe(); save(); } } catch (e) {} return C().access; }

const tg = (act, v, on, lab) => `<button class="tgl ${on ? 'on' : ''}" data-cos="${act}" data-v="${esc(v)}" role="switch" aria-checked="${!!on}" aria-label="${esc(lab)}"><i></i></button>`;
function grid() {
  return KINDS.map(([k, lab]) => `<div class="lab" style="margin:14px 0 6px">${lab.toUpperCase()}</div><div class="cos-g">${CATALOG.filter(x => x.kind === k).map(x => { const o = owned(x.id), on = C().equipped[k] === x.id && o;
    return `<button class="pn cos-i ${o ? '' : 'lock'} ${on ? 'on' : ''}" data-cos="eq" data-v="${x.id}" ${o ? '' : 'aria-disabled="true"'}><span class="nm">${esc(x.name)}</span><span class="sb">${o ? (on ? 'Équipé' : 'Débloqué') : '🔒 ' + esc(x.how)}</span><span class="r r${x.rare}">${RARE[x.rare]}</span></button>`; }).join('')}</div>`).join('');
}
export async function openCosmetics() {
  const a = await refreshAccess(); let friends = [];
  if (a?.admin) { try { friends = await (await api()).cosGrants(); } catch (e) {} }
  const n = CATALOG.filter(x => owned(x.id)).length;
  const head = a?.admin ? `<div class="pn row-p"><div class="grow"><div class="nm" style="font-size:14px">Tout débloquer (créateur)</div><div class="sb">Coupe-le pour débloquer les cosmétiques comme tout le monde</div></div>${tg('all', '', a.enabled, 'Tout débloquer')}</div>
      <div class="lab" style="margin:14px 0 6px">DONNER L’ACCÈS À MES AMIS</div>${friends.length ? friends.map(f => `<div class="pn row-p"><div class="grow nm" style="font-size:14px">${esc(f.pseudo)}</div>${tg('fr', f.id, f.granted, 'Accès pour ' + f.pseudo)}</div>`).join('') : '<p class="sb">Aucun ami pour l’instant.</p>'}`
    : a?.granted ? `<div class="pn row-p"><div class="grow"><div class="nm" style="font-size:14px">Tout débloqué (accès offert)</div><div class="sb">Coupe-le pour les débloquer toi-même</div></div>${tg('all', '', a.enabled, 'Tout débloqué')}</div>` : '';
  const el = sheet(`<div class="gt h2 center">Mes cosmétiques</div><p class="sb center" style="margin:2px 0 12px">${n} sur ${CATALOG.length} débloqués</p><div style="max-height:62dvh;overflow:auto">${head}${grid()}</div>`);
  el.onclick = async e => { const b = e.target.closest('[data-cos]'); if (!b) return; const { cos } = b.dataset, v = b.dataset.v;
    if (cos === 'eq') { const it = CATALOG.find(x => x.id === v); if (!owned(v)) return toast(it.how); const eq = C().equipped; eq[it.kind] = eq[it.kind] === v ? null : v; save(); return openCosmetics(); }
    const on = !b.classList.contains('on'); b.disabled = true;
    try { const o = await api(); if (!o) return toast('Connecte-toi d’abord à ton compte en ligne');
      if (cos === 'all') await o.cosSetEnabled(on); else await o.cosGrant(v, on);
      toast(cos === 'all' ? (on ? 'Tout est débloqué' : 'Cosmétiques à débloquer') : (on ? 'Accès donné' : 'Accès retiré')); openCosmetics();
    } catch (err) { toast('Impossible pour le moment'); b.disabled = false; } };
}
