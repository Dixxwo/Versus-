# Maquettes validées du duel (façon Master Duel, style Versus)

Chaque écran validé par Dixxwo est rangé ici : une image `NN-nom.jpg` et sa fiche ci-dessous.
Quand on développe un écran du duel, suivre sa maquette validée (disposition, textes, ordre des étapes).
Pas d'images ni de logos de Konami : seulement la disposition et le fonctionnement.

| N° | Écran | Image | Statut |
|----|-------|-------|--------|
| 01 | Plateau 1 contre 1 en paysage | `../img/arene.webp` (décor) | validé, code v55 |
| 03 | Plateau 1v1 façon Master Duel : détail de carte à gauche, ATK/DEF sous les monstres, niveau ★, boutons ronds Réponses ON/AUTO + Journal, plaques LP, mains droites | aperçu 03 (gardé hors du dépôt, /home/claude/maq/sheets) | validé, code v56 |
| 05 | Activation et chaîne (1v1) : fenêtre en bas « L’effet de X est activé. Voulez-vous chaîner… » + carte + Annuler / Activer l’effet, languette ▾ ; plusieurs cartes cochables ‹ › ; lumière rouge en haut + bandeau ⏳ quand l’adversaire peut répondre, bleue en bas pour toi ; numéros de chaîne sur les cartes (rouge adversaire, bleu toi) + liste Chaîne à droite, sans nouvelle animation | aperçu 05 (gardé hors du dépôt, /home/claude/maq/sheets) | validé |
| 06 | Étapes 3 à 7 (1v1) : menu de carte en boutons ronds au-dessus de la carte ; sélections au centre (cartes en ligne + coche, position, choix d’effet) ; liste des phases à côté de la plaque + ruban qui glisse ; flèche d’attaque + dégâts en grand (LP x → y) ; écran VS au début ; Victoire / Défaite avec rayons | captures dans test/shots/etapes34.jpg, etapes57.jpg | codé v56, à valider |
| 04 | 2 contre 2 en paysage : choix B (ton duel en grand + aperçu du terrain du coéquipier, cibles des 2 adversaires listées avec 2A/2B) | aperçu 04 (gardé hors du dépôt, /home/claude/maq/sheets) | choisi, en attente (après le 1v1) |

## Écrans à refaire (d'après les références Master Duel envoyées le 21/12/2026)
Références gardées hors du dépôt (/home/claude/maq/refs, captures Konami : ne pas publier).
- Plateau : carte en détail à gauche (nom, niveau, ATK/DEF, type, texte), ATK/DEF au-dessus des monstres, plaque Tour/Phase, PV en coins, boutons Auto / Infos / Journal en bas à droite.
- Bandeau « L'adversaire peut activer une carte ou un effet » (sablier) pendant qu'il réfléchit.
- Activation : « L'effet de X est activé. Voulez-vous chaîner ? » + carte et texte + Annuler / Activer l'effet (fenêtre en bas, plateau visible, bouton pour réduire).
- Réponse rapide : plusieurs cartes cochables avec flèches, Annuler / Activer l'effet.
- Choix d'effet (cases à cocher) / choix d'option, OK.
- Chaîne : liste numérotée 1, 2… avec carte + « Activer l'effet de… » ; résolution de chaîne.
- Invocation spéciale / Fusion : choix des matériaux (coches, Suivant (n)), confirmation Oui / Non.
- Sélection de carte (Deck / Cimetière / Extra Deck, onglets, défilement), sélection de cible (coche sur la carte), choix de position (Attaque / Défense).
- Menu d'une carte en icônes rondes (Activer l'effet, Changer de position, Détails) ; actions (Invocation Normale, Poser, Changer de position, Annuler).
- Phases : plaque Tour/Main touchée → liste des phases ; bandeau « Changement de phase » ; « Mettre fin à votre Main Phase 1 ? ».
- Combat : déclaration d'attaque (flèche), calcul des dégâts (-1000, PV 8000 → 5000).
- Écran VS de début, Victoire / Défaite (Historique, Revoir, Retour), menu en duel (Pause, Paramètres, Historique, Abandonner), rappel de règle.


Règle : les duels 1v1 ET 2v2 se jouent seulement en paysage (message « Tourne ton téléphone » en portrait). Ordre : finir tout le 1v1, puis le 2v2.

## Prochaine étape (prévue samedi) : toute l'appli en paysage
Demande de Dixxwo (21/12/2026) : reconstruire l'appli pour le paysage, pas seulement l'étirer. Bien replacer les onglets et réorganiser chaque écran pour que ce soit agréable.
- Point de départ validé en aperçu : menu en colonne à gauche (Accueil, Decks, Palmarès, Social, Collection, Stats + bouton ⚔ au milieu), contenu sur 2 colonnes (essai : `maquettes/essai-paysage.css`, aperçu `appli_paysage.jpg` gardé hors du dépôt).
- À faire écran par écran : maquette → validation → code → aperçu → publication. Écrans : accueil, decks, éditeur de deck, collection, palmarès, stats, social (amis, équipes, messagerie, salles), profil, réglages, duel PV, historique, création de compte.
- À décider avec lui : l'appli reste-t-elle utilisable en portrait, ou tout en paysage avec « Tourne ton téléphone » ?
- Le duel (1v1, 2v2) est déjà en paysage (v58).

## À faire en premier samedi : attaque vers l'autre terrain (2v2)
Idée de Dixxwo : si j'attaque le monstre de l'adversaire qui n'est pas en face, l'écran passe sur le terrain de mon coéquipier (face à cet adversaire), mon monstre attaquant s'y affiche (« invité » au bord du terrain), puis la flèche d'attaque et le combat se jouent là. Les 4 joueurs voient la même chose sur ce terrain. Ensuite retour sur son propre terrain.

## Décisions du 26/12/2026 (aperçus ChatGPT en paysage)
- Style : on garde noir et or (touches de violet possibles, pas de passage au violet).
- À ne PAS reprendre : diamants et pièces (monnaies inventées), « valeur estimée » de la collection (pas pour l'instant), dragons Yeux Bleus / statues et avatar de Yugi (personnages Konami), tout élément décoratif inventé par ChatGPT.
- Tester / Analyse / Générer existent déjà dans le constructeur de deck : garder.
- À reprendre : logo V 3D + écran de chargement, accueil avec menu à gauche, decks en grandes cartes, palmarès avec blason, stats avec courbe et cercle, collection en éventail, salle d'attente Équipe 1 / Équipe 2, plateau lumineux (cases bleues chez toi, violettes chez l'adversaire).
- Références gardées hors du dépôt : /home/claude/maq/refs2.
- Plan d'audit : doc « Versus — Audit technique et plan d'intervention ». Sauvegarde : branche `sauvegarde-v59` (= v59 en ligne), travail sur la branche `refonte`.
