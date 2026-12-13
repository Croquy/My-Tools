# My Tools — consignes pour Claude

## Référentiel commun
Lire `PROJECT_GUIDELINES.md` du dépôt `croquy/Ref_coding` avant de coder
(et `charte/README.md` pour toute interface d'un projet perso).
Ce CLAUDE.md l'emporte en cas de désaccord. Le mode appli mobile est décrit là-bas (§ 9) avec son snippet `snippets/mobile-app-mode.js`.

## Mobile d'abord (Android)
- L'utilisateur joue et utilise ses outils sur un **Samsung Galaxy S23 Ultra** (Android), navigateur **Brave**, souvent via l'appli installée (PWA). Pas d'iPhone.
- Écran de référence pour les tests : environ **384 × 740 px CSS** (Chromium, `isMobile`, `hasTouch`).
- Brave peut être en mode « site pour ordinateur » (page rendue sur ~980 px puis réduite) : chaque page compense avec un `zoom` sur `body` quand `pointer:coarse` et `innerWidth > 1.4 × screen.width` (voir `pwa.js`, `sable.html`, `bar-de-minuit.html`).
- Les jeux doivent se comporter comme une **appli mobile** : tout tient dans l'écran, sans défilement de page ; le secondaire (boutique, aide, import…) va dans un panneau qui s'ouvre par-dessus.

## Pages déjà optimisées en mode appli
- `sable.html` (Sable chill) : plateau ajusté à la hauteur, bonus et navigation compacte en bas ; import d'image et aide dans le menu Niveaux.
- `bar-de-minuit.html` (Bar de Minuit) : commande + verre + étagère sur un écran, boutique dans un panneau « 🛒 Boutique ».
- `sable-de-minuit.html` (Le Sable de Minuit, incrémental) : désert + étal de sabliers sur un écran, achats dans trois panneaux (Creuseurs, Sabliers, Atelier). Toute l'économie est dans `sable-de-minuit.js` (testée : `node --test tests/*.test.js`).
- `index.html` (accueil) : lanceur façon écran d'accueil de téléphone, tuiles 4 par ligne (icône + nom), descriptions masquées, tout sur un écran.

## Divers
- Site servi par GitHub Pages depuis `main` (pas Firebase). Chemins relatifs (le site vit sous `/My-Tools/`).
- L'utilisateur autorise le merge direct sur `main`.
- Progression des jeux en `localStorage` uniquement.
