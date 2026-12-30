// Carte centrale : chaque événement du jeu -> son fichier audio et sa catégorie.
// Catégories (interrupteurs) : ui, cards, combat, effects, summons, music, transitions, endings.
// Pistes de volume : ui (interface), sfx (effets de jeu), music.
export const CATS = {
  ui: { label: 'Sons de l’interface', sub: 'Clics, boutons, menus, navigation', bus: 'ui' },
  cards: { label: 'Sons des cartes', sub: 'Pioche, manipulation, déplacement, pose', bus: 'sfx' },
  combat: { label: 'Sons de combat', sub: 'Attaques, impacts, destructions, dégâts', bus: 'sfx' },
  effects: { label: 'Sons des effets', sub: 'Magies, Pièges, effets de monstres, chaînes', bus: 'sfx' },
  summons: { label: 'Sons des invocations', sub: 'Normale, Spéciale, Fusion, Synchro, Xyz, Lien, Rituel', bus: 'sfx' },
  music: { label: 'Musique', sub: 'Menus, préparation et duels', bus: 'music' },
  transitions: { label: 'Sons des transitions', sub: 'Lancement, chargement, changements d’écran, début de duel', bus: 'sfx' },
  endings: { label: 'Victoire et défaite', sub: 'Sons de fin de duel', bus: 'sfx' }
};

// [fichier (dans assets/audio/), catégorie, écart minimum entre deux lectures (ms), variation de hauteur (±)]
export const SOUNDS = {
  // interface
  ui_click: ['ui/ui_click', 'ui', 60, .04], ui_click_main: ['ui/ui_click_main', 'ui', 120, .02], ui_hover: ['ui/ui_hover', 'ui', 60, .05],
  ui_confirm: ['ui/ui_confirm', 'ui', 200], ui_back: ['ui/ui_back', 'ui', 80, .03], ui_open: ['ui/ui_open', 'ui', 150], ui_close: ['ui/ui_close', 'ui', 150],
  ui_toggle_on: ['ui/ui_toggle_on', 'ui', 80], ui_toggle_off: ['ui/ui_toggle_off', 'ui', 80], ui_select: ['ui/ui_select', 'ui', 80, .02],
  ui_notify: ['ui/ui_notify', 'ui', 800], ui_error: ['ui/ui_error', 'ui', 300], ui_tab: ['ui/ui_tab', 'ui', 70, .03], ui_scroll: ['ui/ui_scroll', 'ui', 90, .05],
  // cartes
  card_draw: ['cards/card_draw', 'cards', 70, .05], card_to_hand: ['cards/card_to_hand', 'cards', 120, .03], card_select: ['cards/card_select', 'cards', 60, .05],
  card_move: ['cards/card_move', 'cards', 60, .06], card_place: ['cards/card_place', 'cards', 120, .03], card_gy: ['cards/card_gy', 'cards', 120, .03],
  card_banish: ['cards/card_banish', 'cards', 150, .02], card_destroy: ['cards/card_destroy', 'cards', 120, .03], card_flip_up: ['cards/card_flip_up', 'cards', 100, .03],
  card_flip_down: ['cards/card_flip_down', 'cards', 100, .03], card_activate: ['cards/card_activate', 'effects', 150], card_equip: ['cards/card_equip', 'cards', 150],
  card_remove: ['cards/card_remove', 'cards', 120, .03], card_shuffle: ['cards/card_shuffle', 'cards', 400], card_to_deck: ['cards/card_to_deck', 'cards', 100, .04],
  card_reveal: ['cards/card_reveal', 'cards', 300],
  // invocations
  sum_normal: ['cards/sum_normal', 'summons', 150], sum_special: ['cards/sum_special', 'summons', 150], sum_big: ['cards/sum_big', 'summons', 300],
  sum_fusion: ['summons/sum_fusion', 'summons', 300], sum_synchro: ['summons/sum_synchro', 'summons', 300], sum_xyz: ['summons/sum_xyz', 'summons', 300],
  sum_link: ['summons/sum_link', 'summons', 300], sum_ritual: ['summons/sum_ritual', 'summons', 300], monster_appear: ['summons/monster_appear', 'summons', 150],
  mass_destroy: ['summons/mass_destroy', 'combat', 500],
  // combat
  atk_declare: ['combat/atk_declare', 'combat', 200], atk_launch: ['combat/atk_launch', 'combat', 200], atk_energy: ['combat/atk_energy', 'combat', 200],
  atk_clash: ['combat/atk_clash', 'combat', 200], atk_destroy: ['combat/atk_destroy', 'combat', 150], atk_direct: ['combat/atk_direct', 'combat', 200],
  dmg_small: ['combat/dmg_small', 'combat', 150], dmg_big: ['combat/dmg_big', 'combat', 300], lp_down: ['combat/lp_down', 'combat', 200], lp_up: ['combat/lp_up', 'combat', 200],
  destroy_epic: ['combat/destroy_epic', 'combat', 400], atk_effect: ['combat/atk_effect', 'combat', 200], atk_negate: ['combat/atk_negate', 'combat', 200],
  battle_end: ['combat/battle_end', 'combat', 500],
  // effets
  act_spell: ['magic/act_spell', 'effects', 150], act_trap: ['magic/act_trap', 'effects', 150], act_effect: ['magic/act_effect', 'effects', 150],
  chain_link: ['magic/chain_link', 'effects', 120], chain_resolve: ['magic/chain_resolve', 'effects', 120], negate: ['magic/negate', 'effects', 150],
  // identité, transitions, fins
  logo: ['brand/logo', 'transitions', 2000], logo_whoosh: ['brand/logo_whoosh', 'transitions', 2000], loading: ['brand/loading', 'transitions', 4000],
  transition: ['brand/transition', 'transitions', 400], duel_start: ['brand/duel_start', 'transitions', 3000],
  victory: ['victory-defeat/victory', 'endings', 3000], defeat: ['victory-defeat/defeat', 'endings', 3000], draw_game: ['victory-defeat/draw_game', 'endings', 3000]
};

// Bande-son « Le Trône d'Ombre » (partition et effets : labo/audio3/abysse.py). d = durée exacte de la boucle (s) ; chaque fichier porte 0,5 s de musique en plus de chaque côté.
// Les trois musiques de duel ont la même durée : on passe de l'une à l'autre sans perdre la mesure.
export const MUSIC = {
  menu: { f: 'music/ombre/menu', d: 2919724 / 44100 }, arene: { f: 'music/ombre/arene', d: 2646000 / 44100 },
  calm: { f: 'music/ombre/duel_calme', d: 2646000 / 44100 }, intense: { f: 'music/ombre/duel_combat', d: 2646000 / 44100 }, danger: { f: 'music/ombre/duel_danger', d: 2646000 / 44100 }
};
// effets du Trône d'Ombre (assets/audio/ombre/), à la place de ceux de SOUNDS sauf si « Ancienne bande-son » est choisie ; mêmes instants d'impact (IMPACT dans sim/anim.js)
// tous les sons, sauf l'identité (logo, chargement, transition), qui garde ses fichiers
export const OMBRE = Object.keys(SOUNDS).filter(id => !['logo', 'logo_whoosh', 'loading', 'transition'].includes(id));
// l'ancienne bande-son (duels seulement), au choix dans Paramètres audio
export const MUSIC_OLD = { calm: { f: 'music/duel_calm' }, intense: { f: 'music/duel_intense' }, danger: { f: 'music/duel_danger' } };
// musique de chaque écran ; menu par défaut, null = silence (compteur de PV d'un vrai duel, spectateur) ; le duel simulé gère la sienne
export const PAGE_MUSIC = { sim: 'arene', train: 'arene', simon: 'arene', salle: 'arene', room: 'arene', new: 'arene', lp: null, duel: null, live: null };

// anciens noms de sons de l'appli -> nouveaux événements
export const LEGACY = { tap: 'ui_click', card: 'card_move', hit: 'dmg_small', heal: 'lp_up', win: 'victory', lose: 'defeat', coin: 'ui_notify', badge: 'ui_confirm' };

export const DEFAULTS = { on: { master: true, ui: true, cards: true, combat: true, effects: true, summons: true, music: true, musicOld: false, transitions: true, endings: true }, vol: { master: .85, ui: .55, sfx: .85, music: .4 } };
