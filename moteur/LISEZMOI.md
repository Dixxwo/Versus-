# Moteur de duel de Versus

Versus utilise le moteur open source d'EDOPro (ygopro-core, licence AGPL-3.0), compilé en WebAssembly avec l'enveloppe ocgcore-wasm (licence MIT).

## Version modifiée pour le 2 contre 2 européen (Tag Duel TCG)

- Base : ygopro-core, commit 1e3bcfd95560eea7bddd00ef79a13b247d9a6585, et ocgcore-wasm 0.1.7.
- Modification : `versus-tcg-tag.patch`, qui ajoute l'option `DUEL_TCG_TAG` (0x2000000000). Sans cette option, le moteur se comporte exactement comme avant : 8 duels de test donnent les mêmes messages, un par un.
- Avec l'option :
  - chaque duelliste a son propre terrain (les zones du coéquipier sont rangées après les zones normales : Monstres 7 à 13, Magie/Piège 8 à 12, Terrain 13), y compris sa propre zone Magie de Terrain et ses zones Pendule ; les zones du coéquipier comptent comme les mêmes types de zones (Zone Monstre Principale, Zone Monstre Extra, Zone Magie/Piège, Zone Terrain) ;
  - ordre des tours 1A, 2A, 1B, 2B ; face-à-face 1A contre 2B et 1B contre 2A ;
  - pas de Battle Phase pendant les 3 premiers tours ;
  - on n'attaque qu'avec ses propres monstres ;
  - les mains des deux coéquipiers restent en jeu : le coéquipier peut répondre avec sa main pendant le tour adverse, mais seul le duelliste qui joue lance des actions ; limite de 6 cartes par duelliste ; un effet utilise le Deck et l'Extra Deck du duelliste à qui est la carte ;
  - pendant un effet, « votre main / Deck / Extra Deck » = ceux du duelliste qui active ; ceux de l'adversaire = l'adversaire choisi (bits 28-29 de la réponse d'activation : 1 = A, 2 = B), sinon celui d'en face ;
  - le propriétaire renvoyé par le moteur (QUERY_OWNER) vaut équipe + 2 × duelliste : 0 = 1A, 1 = 2A, 2 = 1B, 3 = 2B.
- Compilation : Emscripten 3.1.69 avec clang 19 (`build-sync.sh`), puis `node scripts/build-lib.js` dans ocgcore-wasm.
- Le résultat compilé se trouve dans `sim/dist2/` ; l'appli l'utilise pour le 1 contre 1 et le 2 contre 2 depuis la v47.

## v107 : option `DUEL_TCG_TAG2` (0x4000000000)

Activée par `opts.tv: 2` (js/sim/engine.js) pour toutes les nouvelles parties 2 contre 2. Sans elle, les anciennes parties enregistrées se relisent à l'identique.

- « votre Terrain / Deck / main » = ceux du duelliste à qui est l'effet, aussi pendant la vérification d'activation (`tcg_view` : échange léger des listes, remis en place à la fin). Avant, un effet pouvait ne pas être proposé (le moteur regardait le Deck ou les zones du coéquipier).
- Une carte invoquée ou posée par un effet arrive chez le duelliste à qui est l'effet (`tcg_dest`), même si la carte est à son coéquipier ; un jeton appartient à celui qui le crée.
- Un effet qui s'exécute au milieu d'un autre remet ensuite les Decks et mains du premier (`tcg_save` / `tcg_reload`).
- `remove_card` retire toujours la bonne carte (avant : carte fantôme, puis gel de la partie).
- `count(10 + équipe, DECK)` = duelliste dont le terrain est dans les zones normales (`duel.frame(équipe)`).
- Outils : Emscripten 3.1.69 (`git clone -b 3.1.69`, puis `bootstrap.py`), clang 19 (apt), binaryen 119 (GitHub) ; `build-sync.sh`, puis `pack-engine.sh <wasm> <ancienne> <nouvelle version>`.

## t52 (v108)
Drapeau `DUEL_TCG_TAG3` (0x8000000000, `opts.tv >= 3`), à ajouter aux deux précédents. Voir CLAUDE.md, v108. Le 1 contre 1 et les anciennes parties 2 contre 2 donnent exactement le même résultat qu'avant.
