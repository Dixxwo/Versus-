// Défis : une situation imposée, réussis l'objectif ce tour. L'adversaire joue en premier sans rien faire, puis c'est ton tour.
// Ajouter un défi = ajouter une fiche ici, puis la vérifier : python3 labo/tests/defis_verifier.py (une solution doit exister, et aucune sans les cartes en main).
// Champs : goal 'win' (défaut : PV adverses à 0) | 'clear' (aucun monstre adverse à la fin du tour) ; react : l'adversaire active ses cartes dès qu'il le peut ;
//          extra : ton Extra Deck ; info : ce que tu sais du jeu adverse (cartes posées).
// Chaque défi est vérifié par le moteur (labo/tests/defis.mjs) : une solution existe vraiment.
export const LEVELS = ['Débutant', 'Intermédiaire', 'Avancé', 'Expert', 'Maître'];
const OJAMA = 42941100; // carte piochée : 0 ATK, sans effet, elle ne change jamais la solution
const DM = 46986414, BEWD = 89631139, SKULL = 70781052, CYBER = 70095154, ELF = 15025844;
const JINZO = 77585513, ALEX = 43096270, SANGAN = 26202165, JUNK = 63977008, SPEED = 9365703, JWAR = 60800381, STARDUST = 44508094, UTOPIA = 84013237, BEUD = 23995346;
const POLY = 24094653, KNIVES = 63391643, HARPIE = 18144507, MST = 5318639, MIRROR = 44095762, TORRENT = 53582587, SAKU = 56120475, VORTEX = 69162969, CONTROL = 98045062, DMA = 2314238;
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
  // --- nouveaux défis ---
  { id: 'd13', lvl: 0, t: 'Mille lames', opp: 2500, mine: [{ c: DM, z: 'm', s: 2 }], theirs: [{ c: BEWD, z: 'm', s: 2 }], hand: [KNIVES] },
  { id: 'd14', lvl: 0, t: 'Coup de plumeau', opp: 2500, mine: [{ c: DM, z: 'm', s: 2 }], theirs: [{ c: MIRROR, z: 's', s: 1, p: 'set' }, { c: SAKU, z: 's', s: 3, p: 'set' }], hand: [HARPIE], react: true, info: 'Cartes posées : Force de Miroir et Armure de Sakuretsu.' },
  { id: 'd15', lvl: 1, t: 'Fusion légendaire', opp: 4500, mine: [{ c: BEWD, z: 'm', s: 2 }], hand: [BEWD, BEWD, POLY], extra: [BEUD] },
  { id: 'd16', lvl: 1, t: 'Premier Synchro', opp: 2300, mine: [{ c: SPEED, z: 'g' }], hand: [JUNK], extra: [JWAR] },
  { id: 'd17', lvl: 1, t: 'Rang 4', opp: 100, mine: [{ c: ALEX, z: 'm', s: 2 }], theirs: [{ c: JINZO, z: 'm', s: 2 }], hand: [ALEX], extra: [UTOPIA] },
  { id: 'd18', lvl: 2, t: 'Typhon', opp: 3000, mine: [{ c: BEWD, z: 'm', s: 2 }], theirs: [{ c: MIRROR, z: 's', s: 2, p: 'set' }], hand: [MST], react: true, info: 'Carte posée : Force de Miroir.' },
  { id: 'd19', lvl: 2, t: 'Sous contrôle', opp: 3000, mine: [{ c: ELF, z: 'm', s: 2 }], theirs: [{ c: BEWD, z: 'm', s: 2 }], hand: [CONTROL] },
  { id: 'd20', lvl: 2, t: 'Terrain vague', goal: 'clear', opp: 8000, mine: [{ c: BEWD, z: 'm', s: 2 }], theirs: [{ c: JINZO, z: 'm', s: 1 }, { c: SKULL, z: 'm', s: 2 }, { c: SANGAN, z: 'm', s: 3, p: 'set' }], hand: [VORTEX, HINO] },
  { id: 'd21', lvl: 3, t: 'Le bon Synchro', opp: 3300, mine: [{ c: SANGAN, z: 'm', s: 1 }, { c: SPEED, z: 'g' }], hand: [JUNK], extra: [STARDUST, JWAR] },
  { id: 'd22', lvl: 3, t: 'Hommage', opp: 3000, mine: [{ c: BEWD, z: 'g' }], theirs: [{ c: TORRENT, z: 's', s: 2, p: 'set' }], hand: [ALEX, REBORN], react: true, info: 'Carte posée : Hommage Torrentiel.' },
  { id: 'd23', lvl: 4, t: 'Le verrou de Jinzo', opp: 5400, mine: [{ c: BEWD, z: 'm', s: 2 }], theirs: [{ c: MIRROR, z: 's', s: 1, p: 'set' }, { c: SAKU, z: 's', s: 3, p: 'set' }, { c: JINZO, z: 'g' }], hand: [REBORN], react: true, info: 'Cartes posées : Force de Miroir et Armure de Sakuretsu.' },
  { id: 'd24', lvl: 4, t: 'Magie noire', opp: 5000, mine: [{ c: DM, z: 'm', s: 1 }, { c: BEWD, z: 'g' }], theirs: [{ c: MIRROR, z: 's', s: 2, p: 'set' }, { c: JINZO, z: 'm', s: 2 }], hand: [DMA, REBORN, KNIVES], react: true, info: 'Carte posée : Force de Miroir.' },
];
// ordre de jeu : par niveau, puis dans l'ordre de la liste (un nouveau défi se range à son niveau)
export const ORDER = [...PUZZLES].sort((a, b) => a.lvl - b.lvl);
// Défi du jour : le même pour tout le monde, choisi chaque jour parmi tous les défis (la liste grandit avec les nouveaux défis)
export const dayKey = (d = new Date()) => d.toLocaleDateString('fr-CA', { timeZone: 'Europe/Paris' }); // AAAA-MM-JJ, jour de Paris
export function dailyPuzzle(key = dayKey()) { let h = 2166136261; for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return ORDER[h % ORDER.length]; }
export const goalText = p => p.goal === 'clear' ? 'Détruis tous les monstres adverses ce tour' : 'Inflige ' + p.opp.toLocaleString('fr-FR') + ' points de dégâts ce tour';
// réponse de l'adversaire d'un défi : il passe toujours, sauf « react » : il active la première carte possible
export function puzzleAnswer(p, ask, T, RT, safe) {
  if (p.react) {
    if (ask.type === T.SELECT_CHAIN && ask.selects?.length) return { type: RT.SELECT_CHAIN, index: 0 };
    if (ask.type === T.SELECT_EFFECTYN) return { type: RT.SELECT_EFFECTYN, yes: true };
  }
  return ask.type === T.SELECT_CHAIN ? { type: RT.SELECT_CHAIN, index: null } : safe(ask);
}
// objectif atteint à la fin de ton tour (la victoire par PV est gérée par le moteur)
export const goalMet = (p, duel) => p.goal === 'clear' && !duel.side(0).m.some(Boolean);
// équipe 0 = l'adversaire (il commence et ne fait rien), équipe 1 = toi
export function puzzleOpts(p) {
  const f = (list, player) => (list || []).map(x => ({ player, code: x.c, zone: x.z, seq: x.s ?? 0, pos: x.p || 'atk' }));
  return { seed: 4242, lp: [p.opp, p.me || 8000], decks: [{ main: Array(30).fill(OJAMA), extra: [] }, { main: Array(30).fill(OJAMA), extra: p.extra || [] }], field: [...f(p.theirs, 0), ...f(p.mine, 1)], hand: p.hand, handTeam: 1 };
}
export const cardsOf = p => [...new Set([OJAMA, ELF, ...(p.hand || []), ...(p.extra || []), ...(p.mine || []).map(x => x.c), ...(p.theirs || []).map(x => x.c)])];
