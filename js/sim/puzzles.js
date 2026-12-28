// Défis : une situation imposée, gagne ce tour. L'adversaire joue en premier sans rien faire, puis c'est ton tour.
// Chaque défi est vérifié par le moteur (labo/tests/defis.mjs) : une solution existe vraiment.
export const LEVELS = ['Débutant', 'Intermédiaire', 'Avancé', 'Expert'];
const OJAMA = 42941100; // carte piochée : 0 ATK, sans effet, elle ne change jamais la solution
const DM = 46986414, BEWD = 89631139, SKULL = 70781052, CYBER = 70095154, ELF = 15025844;
const AXE = 40619825, RAIGEKI = 12580477, OOKAZI = 19523799, HINO = 46130346, REBORN = 83764718, COH = 4031928, LIMITER = 23171610, MEGA = 22046459, RUSH = 70046172;
// mine / theirs : { c: carte, z: 'm' monstre | 's' Magie-Piège | 'g' cimetière, s: case, p: 'atk' | 'def' | 'set' }
export const PUZZLES = [
  { id: 'd1', lvl: 0, t: 'Coup de hache', opp: 3000, mine: [{ c: DM, z: 'm', s: 2 }], hand: [AXE] },
  { id: 'd2', lvl: 0, t: 'Place nette', opp: 3000, mine: [{ c: BEWD, z: 'm', s: 2 }], theirs: [{ c: ELF, z: 'm', s: 2 }], hand: [RAIGEKI] },
  { id: 'd3', lvl: 0, t: 'Brûlure', opp: 3300, mine: [{ c: SKULL, z: 'm', s: 2 }], hand: [OOKAZI] },
  { id: 'd4', lvl: 1, t: 'Retour du dragon', opp: 3000, theirs: [{ c: BEWD, z: 'g' }], hand: [REBORN] },
  { id: 'd5', lvl: 1, t: 'Changement de camp', opp: 5500, mine: [{ c: DM, z: 'm', s: 2 }], theirs: [{ c: BEWD, z: 'm', s: 2 }], hand: [COH] },
  { id: 'd6', lvl: 1, t: 'Feu à volonté', opp: 4300, mine: [{ c: SKULL, z: 'm', s: 2 }], hand: [OOKAZI, HINO, HINO] },
  { id: 'd7', lvl: 2, t: 'Sans limite', opp: 8000, mine: [{ c: CYBER, z: 'm', s: 1 }, { c: CYBER, z: 'm', s: 3 }], hand: [LIMITER] },
  { id: 'd8', lvl: 2, t: 'Dos au mur', opp: 6000, me: 1000, mine: [{ c: BEWD, z: 'm', s: 2 }], hand: [MEGA] },
  { id: 'd9', lvl: 2, t: 'Le bon ordre', opp: 2100, theirs: [{ c: BEWD, z: 'm', s: 2 }], hand: [CYBER, RAIGEKI] },
  { id: 'd10', lvl: 3, t: 'Tout ou rien', opp: 1200, mine: [{ c: DM, z: 'm', s: 2 }], theirs: [{ c: SKULL, z: 'm', s: 2 }], hand: [AXE, RUSH] },
  { id: 'd11', lvl: 3, t: 'Renaissance', opp: 5500, mine: [{ c: DM, z: 'm', s: 2 }, { c: BEWD, z: 'g' }], theirs: [{ c: ELF, z: 'm', s: 2 }], hand: [RAIGEKI, REBORN] },
  { id: 'd12', lvl: 3, t: 'Cœur et éclair', opp: 6500, mine: [{ c: DM, z: 'm', s: 1 }], theirs: [{ c: BEWD, z: 'm', s: 1 }, { c: SKULL, z: 'm', s: 3 }], hand: [COH, AXE, RAIGEKI] },
];
// équipe 0 = l'adversaire (il commence et ne fait rien), équipe 1 = toi
export function puzzleOpts(p) {
  const f = (list, player) => (list || []).map(x => ({ player, code: x.c, zone: x.z, seq: x.s ?? 0, pos: x.p || 'atk' }));
  return { seed: 4242, lp: [p.opp, p.me || 8000], decks: [{ main: Array(30).fill(OJAMA), extra: [] }, { main: Array(30).fill(OJAMA), extra: [] }], field: [...f(p.theirs, 0), ...f(p.mine, 1)], hand: p.hand, handTeam: 1 };
}
export const cardsOf = p => [...new Set([OJAMA, ELF, ...(p.hand || []), ...(p.mine || []).map(x => x.c), ...(p.theirs || []).map(x => x.c)])];
