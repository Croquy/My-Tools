# My Tools — consignes pour Claude

## Référentiel commun
Lire `PROJECT_GUIDELINES.md` du dépôt `croquy/Ref_coding` avant de coder
(et `charte/README.md` pour toute interface d'un projet perso).
Ce CLAUDE.md l'emporte en cas de désaccord. Le mode appli mobile est décrit là-bas (§ 9) avec son snippet `snippets/mobile-app-mode.js`.

## Mobile d'abord (Android)
- L'utilisateur joue et utilise ses outils sur un **Samsung Galaxy S23 Ultra** (Android), navigateur **Brave**, souvent via l'appli installée (PWA). Pas d'iPhone.
- Écran de référence pour les tests : environ **384 × 740 px CSS** (Chromium, `isMobile`, `hasTouch`).
- Brave peut être en mode « site pour ordinateur » (page rendue sur ~980 px puis réduite) : chaque page compense avec un `zoom` sur `body` quand `pointer:coarse` et `innerWidth > 1.4 × screen.width` (voir `pwa.js`, `jeux/sable.html`, `jeux/bar-de-minuit.html`).
- Les jeux doivent se comporter comme une **appli mobile** : tout tient dans l'écran, sans défilement de page ; le secondaire (boutique, aide, import…) va dans un panneau qui s'ouvre par-dessus.

## Pages déjà optimisées en mode appli
- `jeux/sable.html` (Sable chill) : plateau ajusté à la hauteur, bonus et navigation compacte en bas ; un écran d'accueil (ouvert à chaque chargement de la page, ↻ compris ; le bouton ↻ est dans l'accueil, plus dans l'écran de niveau) avec niveau du jour, calendrier, mode infini, création de niveau et tous les niveaux par pages de 20 ; 5 ★ par niveau, les bonus en font perdre (1 / 2 / 3), 4 ★ minimum pour débloquer le suivant (sauf calendrier et niveaux perso) ; icônes Phosphor duotone copiées en SVG dans la page.
- `jeux/bar-de-minuit.html` (Bar de Minuit) : commande + verre + étagère sur un écran, boutique dans un panneau « 🛒 Boutique ».
- `jeux/sable-de-minuit.html` (Le Sable de Minuit, incrémental) : désert (avec les sabliers posés en haut à gauche, dans le ciel) en haut, menu toujours ouvert en bas (onglets Ouvriers (en tête « Toi » : ton outil à niveaux ; le 1er ouvrier arrive quand il atteint le niveau 20), Forage, Sabliers (commande d'un rêveur fabriquée à la main + réputation qui multiplie les ventes, emplacements, formes ; la forme des sabliers est automatique), Mon étal (niveau de l'étal, améliorations à achat unique, achats permanents), Étoiles), pas de panneau par-dessus. Portraits des 12 ouvriers dans `jeux/img/ouvriers/` (générés avec Flux). Toute l'économie est dans `jeux/sable-de-minuit.js` (testée : `node --test jeux/tests/*.test.js`). Feuille de route : `docs/sable-de-minuit-a-venir.md`.
- `index.html` (accueil) : lanceur façon écran d'accueil de téléphone, tuiles 4 par ligne (icône + nom), descriptions masquées, tout sur un écran.

## Organisation du dépôt
- Racine : le socle commun (`index.html`, `style.css`, `gate.js`, `pwa.js`, `icons.js`, `sw.js`, `manifest.webmanifest`, `icons/`, `tools/`, `mot-de-passe.html`, config Firebase).
- Une page par catégorie de l'accueil : `enfant/` (comportement, aventure, quiz), `organisation/` (agenda, calendrier de garde, comptes, morning), `jeux/`, `projet/` (équipe, chiffrage).
- `docs/` pour les notes et feuilles de route, `archives/` pour les vieux brouillons non reliés.
- Une page dans un sous-dossier vise le socle avec `../` (ex. `../style.css`, `../gate.js`, `../index.html`). Pas de pages de renvoi depuis les anciennes adresses (décidé le 13/12/2026) : on passe par l'accueil.

## Divers
- Toute page garde `viewport-fit=cover` dans sa balise viewport (sans ça, l'appli installée sur Android affiche des bandes sur les côtés ; Sable de Minuit l'avait, les autres pas).
- Icônes : une seule bibliothèque, `icons.js` (Phosphor duotone, MIT), à charger avec `<script src="../icons.js"></script>` ; on écrit `<i data-ic="arrow-clockwise"></i>` (ou `MT.icon('lock')` en JS, et `MT.fillIcons()` après avoir ajouté du HTML). Jamais de caractère texte (↻, ✕…), de SVG recopié à la main ni d'emoji à la place d'une icône. Pour une icône qui manque : l'ajouter dans la liste de `tools/build-icons.js` et relancer le script (le fichier `icons.js` est généré, on ne le modifie pas à la main). Les pictos propres à un jeu (ouvriers, ressources…) restent dans le jeu.
- Textes des jeux : pas d'emoji décoratifs (cible, pointeurs, etc. : « ça fait années MSN »). Garder seulement ceux qui servent d'icône (🪙 pièces, 🔒 bloqué) ; un vrai pictogramme dessiné vaut mieux qu'un emoji.
- Mises à jour : `sw.js` revalide toujours auprès du serveur (`cache: 'no-cache'`), et `pwa.js` fournit `MT.refresh()` (bouton ↻ des jeux) et recharge tout seul la page au retour après 15 min d'absence ou un changement de jour (il appelle `save`/`saveState` de la page avant). Les jeux ont un bouton ↻, et pas de bouton vers l'accueil (demande de l'utilisateur). Chaque jeu est une appli installable à part : son propre manifeste `jeux/<jeu>.webmanifest` (id, nom, start_url, scope = la page) et ses icônes `icons/<jeu>-*.png`.
- Site servi par GitHub Pages depuis `main` (pas Firebase). Chemins relatifs (le site vit sous `/My-Tools/`).
- L'utilisateur autorise le merge direct sur `main`.
- Progression des jeux en `localStorage` uniquement.
- Sable de Minuit : à chaque nouvelle version, changer aussi le `?v=` du `<script src="sable-de-minuit.js?v=…">` (sinon le téléphone peut garder l'ancien moteur en cache 10 min).
