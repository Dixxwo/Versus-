# « Le Sceau des Pharaons », la bande-son de Versus

Musique originale (thème, harmonie, rythmes : `partitions.py`), jouée par de vrais instruments enregistrés :
[VSCO-2-CE](https://github.com/sgossner/VSCO-2-CE) et [VCSL](https://github.com/sgossner/VCSL), domaine public (CC0). Le chœur est synthétisé (`orchestre.py`).

Sons d’invocation, de début et de fin de duel : `evenements.py` (instants d’impact imposés par `js/sim/anim.js`).
Cartes, combat, magies, interface : `bruitages.py` (papier et pierre synthétisés, reste joué par l’orchestre).

Refaire les morceaux, dans un dossier de travail hors du dépôt (1,2 Go d'échantillons) :
1. enregistrer les listes de fichiers `https://api.github.com/repos/sgossner/VSCO-2-CE/git/trees/HEAD?recursive=1` en `vsco.json` et `…/VCSL/…` en `vcsl.json` ;
2. `node echantillons.js` (télécharge dans `ech/`), puis `python accord.py` (mesure la note réelle de chaque échantillon) ;
3. `VERSUS_ECH=<dossier>/ech python partitions.py <sortie> [menu arene duel_calme duel_combat duel_danger]` (numpy, scipy, soundfile, lameenc).

Un morceau modifié prend un NOUVEAU nom de fichier (le Worker garde `assets/` 7 jours). La durée exacte de chaque boucle est dans `js/audio-map.js`.
Ancienne bande-son : `assets/audio/music/duel_*.mp3`, réactivable dans Paramètres audio.
