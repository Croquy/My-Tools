# My Tools — consignes pour Claude

Les outils du quotidien. **Les jeux sont dans `croquy/crogame`** depuis le 26/12/2026 (https://croquy.github.io/crogame/) : ici, il ne reste que
la tuile « Crogame » de l'accueil. Même domaine, donc `localStorage` et caches partagés : ne jamais vider `localStorage` en entier (les parties
sont dedans), et `sw.js` n'efface que les caches `mytools-*`.

Ce fichier donne les règles communes et le sommaire. Le détail de chaque outil est dans sa fiche (`docs/`) :
**lire la fiche de l'outil avant d'y toucher, et la tenir à jour** quand son fonctionnement change.

## Référentiel commun
Lire `PROJECT_GUIDELINES.md` du dépôt `croquy/Ref_coding` avant de coder (et `charte/README.md` pour toute interface).
On y trouve aussi les règles qui valent pour tous les projets de l'utilisateur (mobile Android, emoji, dictée vocale…).
Ce CLAUDE.md l'emporte en cas de désaccord. Le mode appli mobile est décrit là-bas (§ 9), avec `snippets/mobile-app-mode.js`.

## Sommaire

| Outil | Page | Fiche |
|---|---|---|
| Accueil (lanceur façon écran de téléphone, tuiles 4 par ligne) | `index.html` | — |
| Enfant : comportement, aventure, quiz | `enfant/` | pas encore de fiche |
| Organisation : agenda (+ variantes), calendrier de garde, comptes, carnet, morning | `organisation/` | pas encore de fiche |
| Projet : équipe, chiffrage | `projet/` | pas encore de fiche |

Quand on crée ou change beaucoup un outil sans fiche, lui en écrire une (`docs/<outil>.md`) et l'ajouter ici.

## Publier
- L'utilisateur autorise le merge direct sur `main` : **publier sans attendre sa validation** (décidé le 16/12/2026).
- Utiliser **`tools/publier.sh "Titre" [page] [patch|minor|major]`** : il monte la `VERSION` de la page (et les `?v=` de
  ses scripts), lance les tests, fait branche + pull request + fusion, attend le déploiement et vérifie la page en ligne.
  Mode d'emploi en tête du script. Mettre l'attribution de la session dans `PUBLIER_PIED`.
- Les outils n'ont pas de `VERSION` (le script sait la monter si une page en a une).
- **Une seule session de travail à la fois sur le dépôt.** Si une autre session publie en parallèle, toujours repartir du
  `main` à jour juste avant de publier (le script le fait) ; ne jamais forcer un push.
  Ne jamais recopier des fichiers d'une branche sur `main` (`git checkout <branche> -- …`) sans avoir d'abord fusionné `origin/main` dans cette
  branche : le 23/12/2026, ça a écrasé Sable chill 1.3.0, publié entre-temps par une autre session. Contrôle : `git diff origin/main --stat` ne doit montrer que ses propres changements.
- Site servi par GitHub Pages depuis `main` (pas Firebase). Chemins relatifs (le site vit sous `/My-Tools/`).
  Un déploiement Pages peut planter côté GitHub (délai dépassé) : relancer le workflow.

## Mobile d'abord (Android)
- Appareil de l'utilisateur : **Samsung Galaxy S23 Ultra**, navigateur **Brave**, souvent l'appli installée (PWA). Pas d'iPhone.
- Écran de référence pour les tests : environ **384 × 740 px CSS** (Playwright : `devices['Pixel 7']`).
- Brave peut être en mode « site pour ordinateur » (page rendue sur ~980 px puis réduite) : chaque page compense avec un
  `zoom` sur `body` quand `pointer:coarse` et `innerWidth > 1.4 × screen.width` (voir `pwa.js`).
- **Piège déjà rencontré plusieurs fois (dernier : Brick Workshop 1.0.1)** : avec ce zoom, une hauteur en `100vh`/`100dvh`
  est multipliée par le zoom et le bas de la page sort de l'écran. Caler la hauteur sur `innerHeight / zoom`
  (voir `cale()` dans `index.html` de `croquy/crogame`). Tester chaque page dans ce mode avant de publier : Playwright
  `viewport 980 × 2040`, `screen 384 × 800`, `hasTouch: true` (en plus de `devices['Pixel 7']`).
- Pas de voile bleu au toucher sur Android : `-webkit-tap-highlight-color: transparent` dans chaque page (vécu : Brick
  Workshop, l'atelier se couvrait d'un voile bleu pendant qu'on frottait, pris pour une pause).

## Organisation du dépôt
- Racine : le socle commun (`index.html`, `style.css`, `gate.js`, `pwa.js`, `icons.js`, `sw.js`, `manifest.webmanifest`,
  `icons/`, `tools/`, `mot-de-passe.html`, config Firebase).
- Une page par catégorie de l'accueil : `enfant/`, `organisation/`, `projet/`.
- `docs/` : fiches des outils ; `archives/` : vieux brouillons non reliés.
- `tools/` : `publier.sh`, `build-icons.js` (génère `icons.js`).
- Une page dans un sous-dossier vise le socle avec `../`. Pas de pages de renvoi depuis les anciennes adresses
  (décidé le 13/12/2026) : on passe par l'accueil.

## Règles communes des pages
- Toute page garde `viewport-fit=cover` dans sa balise viewport (sinon l'appli installée affiche des bandes sur Android).
- Icônes : une seule bibliothèque, `icons.js` (Phosphor regular, MIT : trait seul, intérieur transparent, jamais duotone), chargée avec `<script src="../icons.js"></script>` ;
  `<i data-ic="arrow-clockwise"></i>` (ou `MT.icon('lock')` en JS, puis `MT.fillIcons()` après avoir ajouté du HTML).
  Jamais de caractère texte (↻, ✕…) ni d'emoji à la place d'une icône. Icône manquante : l'ajouter dans
  `tools/build-icons.js` et relancer le script (`icons.js` est généré).
- Pas d'emoji décoratifs dans les textes (« ça fait années MSN »). On garde ceux qui servent d'icône (🪙 pièces, 🔒 bloqué).
- Mises à jour : `sw.js` revalide toujours auprès du serveur (`cache: 'no-cache'`) ; `pwa.js` fournit `MT.refresh()`
  et recharge la page au retour après 15 min d'absence ou un changement de jour (il appelle
  `save`/`saveState` de la page avant).
