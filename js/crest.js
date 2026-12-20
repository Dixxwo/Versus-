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

const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return '#' + [f(n >> 16), f(n >> 8 & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join(''); };
let uid = 0;
export const lum = hex => { const n = parseInt(hex.slice(1), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; };
// Blason complet (forme + couleur + emblème + liseré or)
const clean = c => { c = { ...DEF, ...(c && typeof c === 'object' ? c : {}) }; if (!/^#[0-9a-f]{6}$/i.test(c.c)) c.c = DEF.c; if (!SYMBOLS.some(s => s[0] === c.s)) c.s = DEF.s; if (!SHAPES.some(s => s[0] === c.f)) c.f = DEF.f; return c; };
export function crest(c = DEF, size = 64) {
  c = clean(c); const id = 'cr' + (++uid);
  const sh = SHAPES.find(s => s[0] === c.f) || SHAPES[0]; const sy = SYMBOLS.find(s => s[0] === c.s) || SYMBOLS[0];
  const shape = sh[3] === 'circle' ? '<circle cx="50" cy="58" r="48"' : `<path d="${sh[2]}" transform="translate(0 2)"`;
  const inner = sh[3] === 'circle' ? '<circle cx="50" cy="58" r="41"' : `<path d="${sh[2]}" transform="translate(0 2)"`;
  return `<svg class="crest" viewBox="-4 -2 108 122" width="${size}" height="${Math.round(size * 122 / 108)}" aria-hidden="true" style="--ce:${lum(c.c) > .55 ? shade(c.c, .5) : shade(c.c, -.45)}">
<defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(c.c, .22)}"/><stop offset=".55" stop-color="${c.c}"/><stop offset="1" stop-color="${shade(c.c, -.5)}"/></linearGradient>
<linearGradient id="${id}o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1c4"/><stop offset=".45" stop-color="#d9a64a"/><stop offset="1" stop-color="#7a5218"/></linearGradient>
<radialGradient id="${id}l" cx=".35" cy=".2" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
${shape} fill="url(#${id}o)" stroke="#2a1a08" stroke-width="1.5"/>
<g ${sh[3] === 'circle' ? '' : 'transform="translate(7.5 9.5) scale(.85)"'}>${inner} fill="url(#${id}g)"/>${inner} fill="url(#${id}l)"/></g>
<g transform="translate(19 ${c.f === 'etendard' ? 22 : c.f === 'losange' ? 28 : 26}) scale(${c.f === 'losange' ? .97 : 1})" fill="${lum(c.c) > .55 ? '#2a1a08' : '#fbe7b0'}" color="${lum(c.c) > .55 ? '#2a1a08' : '#fbe7b0'}" style="filter:drop-shadow(0 1.5px 0 rgba(0,0,0,.55))">${sy[2]}</g>
${c.t && false ? `<text x="50" y="${c.f === 'etendard' ? 96 : 102}" text-anchor="middle" font-family="Cinzel,serif" font-weight="700" font-size="13" fill="#2a1a08" letter-spacing="1">${String(c.t).replace(/[<&]/g, '')}</text>` : ''}</svg>`;
}
// Bannière large : couleur, motifs, blason, nom
export function banner(c, name, tag) {
  c = clean(c);
  return `<div class="tban" style="--tc:${c.c};--tc2:${shade(c.c, -.6)};--tc3:${shade(c.c, .25)}"><i class="tban-p" aria-hidden="true"></i>${crest(c, 70)}<div class="tban-t"><div class="lab">${tag ? '[' + String(tag).replace(/[<&]/g, '') + '] · ' : ''}ÉQUIPE</div><div class="tban-n">${String(name || 'Nom de l’équipe').replace(/[<&]/g, '')}</div></div></div>`;
}
