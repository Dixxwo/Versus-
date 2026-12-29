// Blasons d'équipe : 10 emblèmes, 4 formes, couleurs. Tout en SVG, sans image externe.
export const SYMBOLS = [
  ['dragon', 'Dragon', '<path d="M14 21L9 5l13 11 8-2 2-11 5 12 8 3 13 6 3 6-12 2 9 8-15 0-6 11-15 7 2-14-8-9z"/><path d="M38 22l7 1-5 3z" fill="var(--ce)"/><path d="M48 33l2 3 2-3M43 33l2 3 2-3" fill="var(--ce)"/>'],
  ['epees', 'Épées croisées', '<g transform="rotate(42 32 32)"><path d="M29.5 9L32 3l2.5 6v31h-5z"/><rect x="20" y="40" width="24" height="4.5" rx="2"/><rect x="30" y="44" width="4" height="10"/><circle cx="32" cy="57.5" r="3.6"/></g><g transform="rotate(-42 32 32)"><path d="M29.5 9L32 3l2.5 6v31h-5z"/><rect x="20" y="40" width="24" height="4.5" rx="2"/><rect x="30" y="44" width="4" height="10"/><circle cx="32" cy="57.5" r="3.6"/></g>'],
  ['couronne', 'Couronne', '<path d="M10 44l-2-24 12 10 12-18 12 18 12-10-2 24z"/><rect x="10" y="47" width="44" height="6" rx="2"/><circle cx="8" cy="18" r="3"/><circle cx="32" cy="10" r="3.4"/><circle cx="56" cy="18" r="3"/><circle cx="32" cy="36" r="3.4" fill="var(--ce)"/>'],
  ['flamme', 'Flamme', '<path d="M32 6c3 10 14 15 14 30a14 14 0 0 1-28 0c0-7 3-11 7-15 0 5 2 8 5 9-2-9 0-17 2-24z"/><path d="M32 30c2 5 7 7 7 13a7 7 0 0 1-14 0c0-4 3-6 4-9 1 2 2 3 3 3-1-3-1-5 0-7z" fill="var(--ce)"/>'],
  ['eclair', 'Éclair', '<path d="M37 4L14 36h14l-5 24 27-35H35z"/>'],
  ['lune', 'Lune et étoile', '<path d="M38 8a24 24 0 1 0 18 40A20 20 0 0 1 38 8z"/><path d="M44 18l2.6 6.2 6.6.5-5 4.3 1.6 6.5-5.8-3.5-5.8 3.5 1.6-6.5-5-4.3 6.6-.5z"/>'],
  ['tour', 'Forteresse', '<path d="M12 56V22h7v5h6v-5h7v5h6v-5h7v5h6v-5h7v34H38V44a6 6 0 0 0-12 0v12z" transform="translate(-3 0)"/><path d="M29 8h8l-4 7z"/><rect x="30.6" y="12" width="2.8" height="10" transform="translate(-1 0)"/>'],
  ['loup', 'Loup', '<path d="M12 8l12 12h16L52 8l-2 20 4 8-10 6-6 14h-12l-6-14-10-6 4-8z"/><path d="M22 32l7 3-6 2zM42 32l-7 3 6 2z" fill="var(--ce)"/><path d="M28 48h8l-4 4z" fill="var(--ce)"/>'],
  ['aile', 'Aile de phénix', '<path d="M8 50C10 30 24 12 52 8c-6 5-9 9-10 13 5-2 9-2 12-1-6 3-10 6-12 10 4-1 8 0 10 1-7 2-12 5-15 9 3 0 6 1 8 3-9 1-17 4-24 9z"/><path d="M8 50l10-12" fill="none" stroke="var(--ce)" stroke-width="2"/>'],
  ['cartes', 'Éventail de cartes', '<g stroke="var(--ce)" stroke-width="2"><rect x="13" y="14" width="20" height="30" rx="3" transform="rotate(-22 23 48)"/><rect x="22" y="10" width="20" height="30" rx="3"/><rect x="31" y="14" width="20" height="30" rx="3" transform="rotate(22 41 48)"/></g><path d="M32 18l4 7-4 7-4-7z" fill="var(--ce)"/>']
];
export const SHAPES = [
  ['ecu', 'Écu', 'M50 4h42v44c0 30-22 50-42 62C30 98 8 78 8 48V4z'],
  ['rond', 'Médaillon', 'M50 6a50 50 0 1 1 0 0.01zM50 6A50 50 0 1 0 50.01 6z', 'circle'],
  ['losange', 'Losange', 'M50 2l46 56-46 56L4 58z'],
  ['etendard', 'Étendard', 'M10 4h80v104L50 88 10 108z']
];
export const COLORS = ['#c62f3b', '#e0782a', '#e5b84a', '#3aa564', '#1f9aa8', '#2f6fd6', '#7046c9', '#c23f9b', '#5b6470', '#20232a'];
export const DEF = { s: 'dragon', f: 'ecu', c: '#c62f3b', t: '' };

export const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return '#' + [f(n >> 16), f(n >> 8 & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join(''); };
export const lum = hex => { const n = parseInt(hex.slice(1), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; };
// Blason complet (forme + couleur + emblème + liseré or)
const clean = c => { c = { ...DEF, ...(c && typeof c === 'object' ? c : {}) }; if (!/^#[0-9a-f]{6}$/i.test(c.c)) c.c = DEF.c; if (!SYMBOLS.some(s => s[0] === c.s)) c.s = DEF.s; if (!SHAPES.some(s => s[0] === c.f)) c.f = DEF.f; return c; };
// Blason complet, en couches rendues avec Blender (img/crest) : plaque d'or ciselée, champ émaillé teinté à la couleur
// de l'équipe (masque + ombrage en « overlay »), emblème en or massif (onyx sur les champs clairs)
const EY = { ecu: 25, rond: 28.5, losange: 32, etendard: 22 }; // haut de l'emblème, en % de la hauteur
export function crest(c = DEF, size = 64) {
  c = clean(c); const f = c.f, light = lum(c.c) > .55;
  return `<span class="crest crest3" style="--cc:${c.c};width:${size}px" aria-hidden="true"><img class="cr-p" src="/img/crest/plaque-${f}.webp" alt="" draggable="false">`
    + `<i class="cr-c" style="-webkit-mask-image:url(/img/crest/champ-${f}.webp);mask-image:url(/img/crest/champ-${f}.webp)"></i><img class="cr-s" src="/img/crest/champ-${f}.webp" alt="" draggable="false">`
    + `<img class="cr-e${light ? ' onyx' : ''}" src="/img/crest/embleme-${c.s}${light ? '-onyx' : ''}.webp" alt="" draggable="false" style="top:${EY[f]}%${f === 'losange' ? ';width:42%;left:29%' : ''}"></span>`;
}
// Bannière large : couleur, motifs, blason, nom
export function banner(c, name, tag) {
  c = clean(c);
  return `<div class="tban" style="--tc:${c.c};--tc2:${shade(c.c, -.6)};--tc3:${shade(c.c, .25)}"><i class="tban-p" aria-hidden="true"></i>${crest(c, 70)}<div class="tban-t"><div class="lab">${tag ? '[' + String(tag).replace(/[<&]/g, '') + '] · ' : ''}ÉQUIPE</div><div class="tban-n">${String(name || 'Nom de l’équipe').replace(/[<&]/g, '')}</div></div></div>`;
}
