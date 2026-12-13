# My Tools — consignes pour Claude

## Mobile d'abord (Android)
- L'utilisateur joue et utilise ses outils sur un **Samsung Galaxy S23 Ultra** (Android), navigateur **Brave**, souvent via l'appli installée (PWA). Pas d'iPhone.
- Écran de référence pour les tests : environ **384 × 740 px CSS** (Chromium, `isMobile`, `hasTouch`).
- Brave peut être en mode « site pour ordinateur » (page rendue sur ~980 px puis réduite) : chaque page compense avec un `zoom` sur `body` quand `pointer:coarse` et `innerWidth > 1.4 × screen.width` (voir `pwa.js`, `sable.html`, `bar-de-minuit.html`).
- Les jeux doivent se comporter comme une **appli mobile** : tout tient dans l'écran, sans défilement de page ; le secondaire (boutique, aide, import…) va dans un panneau qui s'ouvre par-dessus.

## Pages déjà optimisées en mode appli
- `sable.html` (Sable chill) : plateau ajusté à la hauteur, bonus et navigation compacte en bas ; import d'image et aide dans le menu Niveaux.
- `bar-de-minuit.html` (Bar de Minuit) : commande + verre + étagère sur un écran, boutique dans un panneau « 🛒 Boutique ».
- `index.html` : compensation du mode ordinateur seulement.

## Divers
- Site servi par GitHub Pages depuis `main` (pas Firebase). Chemins relatifs (le site vit sous `/My-Tools/`).
- L'utilisateur autorise le merge direct sur `main`.
- Progression des jeux en `localStorage` uniquement.
