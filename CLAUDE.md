# Versus — appli de suivi de duels Yu-Gi-Oh! (PWA)

- Répondre en français, court et honnête. Outils et services gratuits uniquement.
- Appli statique sans build : `index.html`, `app.css`, `js/*.js` (modules ES), `img/`, `fonts/`, `sw.js`.
- Données locales dans IndexedDB (`js/core.js`). Cartes : API YGOPRODeck via le Worker (`worker/index.js` : `/api/search`, `/api/cards`, `/api/archetypes`, `/card-img/{small|big}/{id}.jpg`).
- Hébergement : Worker Cloudflare qui lit les fichiers de ce dépôt (public) et les met en cache.
- Design : obsidienne et or, éléments découpés dans les maquettes (panneaux en border-image, plaques en image de fond). Respecter prefers-reduced-motion. Mobile 390 px d'abord.
- Prochaine étape : comptes Supabase (projet `versus`, pmnqqkbhlufwjnzimrfm) pour pseudo, amis, équipes, salles de duel en direct.
- En ligne : https://versus.drahondamien.workers.dev (Worker Cloudflare `versus`, code dans `worker/index.js`, sans gabarits `${}` pour pouvoir l'envoyer par l'outil Cloudflare). Mise à jour : pousser sur `main` ; les fichiers texte se rafraîchissent en ~1 min, les images sont en cache 7 jours (changer `VERSION` dans le Worker et le `?v=` de index.html pour forcer).
- Simulateur contre l'IA : `js/sim/` (engine.js = moteur EDOPro ocgcore WebAssembly, ai.js = IA Facile/Novice/Expert, ui.js = plateau). Données dans `sim/` (cartes, textes, 13 600 scripts compressés, licences AGPL/MIT). L'IA ne doit jamais lire les cartes cachées de l'adversaire.
- En ligne : comptes pseudo + mot de passe sans e-mail (fonction Supabase `signup`), amis, salles 1v1/2v2 avec PV en direct (`js/online.js`).
- Worker : il a un secret `SAVEFR_TOKEN` (clé limitée qui enregistre dans Supabase le français trouvé sur Yugipedia). À chaque redéploiement, garder ce secret (metadata `keep_bindings: ["secret_text"]`). Base de cartes Supabase : tables `cards`, `card_texts`, `card_images`, `card_sets`, synchro chaque nuit par la fonction `sync-cards` (pg_cron).
- Animations et rythme du duel : `js/sim/anim.js` (metteur en scène unique : scènes dans l'ordre du moteur, file d'attente, vitesses Lentes/Normales/Rapides). Le moteur reste seul juge des règles.
- Messagerie et decks entre amis (`js/chat.js`) : tables Supabase `chats`, `chat_members`, `messages`, `deck_requests`, `shared_decks` (deck masqué = contenu jamais envoyé) ; fonctions `open_dm`, `team_chat`, `my_chats`, `mark_read`, `pseudo_free` ; aides RLS dans le schéma `app` (`is_friend`, `is_member`). Pastille rouge de Social = demandes d'ami + invitations + messages non lus.
- Moteur 2 contre 2 : `sim/dist2/` (nom du .wasm versionné), recompiler avec `/home/claude/build-sync.sh` puis `/home/claude/pack-engine.sh <version>` (tous les fichiers du moteur prennent un nom versionné, `engine-<version>.js` est chargé par engine.js : le Worker garde `sim/` 7 jours en cache) ; tests dans `labo/tests/tag*.html`.
- Moteur 2 contre 2 : `count(2 + 2 × équipe + duelliste, DECK|EXTRA)` donne le nombre de cartes de chaque duelliste (même rangé) ; les animations trouvent le propriétaire de chaque carte (`tagOwners` dans ui.js) et volent vers SA pile / SA main. Audit des animations : `/home/claude/test/audit_anim.py`.
- Maquettes du duel façon Master Duel : `maquettes/` (README = liste des écrans validés). Chaque écran validé est la référence à suivre pour le développer.
