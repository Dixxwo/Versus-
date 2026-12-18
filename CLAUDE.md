# Versus — appli de suivi de duels Yu-Gi-Oh! (PWA)

- Répondre en français, court et honnête. Outils et services gratuits uniquement.
- Appli statique sans build : `index.html`, `app.css`, `js/*.js` (modules ES), `img/`, `fonts/`, `sw.js`.
- Données locales dans IndexedDB (`js/core.js`). Cartes : API YGOPRODeck via le Worker (`worker/index.js` : `/api/search`, `/api/cards`, `/api/archetypes`, `/card-img/{small|big}/{id}.jpg`).
- Hébergement : Worker Cloudflare qui lit les fichiers de ce dépôt (public) et les met en cache.
- Design : obsidienne et or, éléments découpés dans les maquettes (panneaux en border-image, plaques en image de fond). Respecter prefers-reduced-motion. Mobile 390 px d'abord.
- Prochaine étape : comptes Supabase (projet `versus`, pmnqqkbhlufwjnzimrfm) pour pseudo, amis, équipes, salles de duel en direct.
