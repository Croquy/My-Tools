# Brick Workshop

Jeu proposé par l'utilisateur à partir de POC d'une autre IA (15/12/2026). Les POC ont servi de maquette (règle
Ref_coding § 1) : la version 2 est reconstruite, avec la maquette en **vraie 3D** (Three.js).

Fichier : `jeux/brick-workshop.html`. Appli installable : `jeux/brick-workshop.webmanifest`, icônes `icons/brick-workshop-*.png`.
Three.js r187 + OrbitControls, en un seul module : `jeux/lib/three/three-bundle.min.js` (≈ 770 Ko, MIT, `LICENSE` à côté),
chargé par une `importmap` (`"three"`). Rangé dans le dépôt pour que l'appli marche sans réseau.
Pour le refaire : `npm i three esbuild`, entrée `export * from 'three'; export { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';`,
puis `esbuild --bundle --minify --format=esm`.

Sauvegarde : `localStorage['brickWorkshop3dSave']` (`coins`, `model` n°, `inv` par couleur, `up`, `built` = indices posés).
Au premier lancement, reprise de `brickWorkshopStudioSave` (version 1.1) : pièces, améliorations, bacs, n° de maquette.

## Écran (de haut en bas, tout tient sans défiler)
1. En-tête : ↻, nom de la maquette + %, barre, pièces.
2. Vue 3D : on tourne au doigt, on zoome à deux doigts (pas de déplacement latéral, on ne passe pas sous la plaque).
   Rotation lente automatique quand on ne touche plus pendant 6 s. Les briques à poser sont des fantômes transparents ;
   celles qu'on peut poser maintenant (stock + brique du dessous posée) pulsent.
3. 5 bacs (rouge, jaune, bleu, blanc, spécial) : touche un bac = pose la brique la plus basse possible de cette couleur.
4. Lavage : plateau en canvas 2D, on frotte la saleté ; Jet d'eau = nettoyage immédiat, recharge 20 s.
5. 3 améliorations : brosse (rayon), capacité des bacs (5 puis +3), valeur des pièces. Réinitialiser = deux touches.

## Règles
- Brique nettoyée : dans son bac (+12 × valeur) ; bac plein : revendue (+6 × valeur). 85 % de chances que la brique sale
  soit d'une couleur encore demandée par la maquette.
- Poser : +20 × valeur. Une brique se pose sur la plaque ou sur la brique juste en dessous (on construit de bas en haut).
- Maquette finie : +150 × n° × valeur, puis la suivante. 3 maquettes qui tournent : Phare côtier (16 briques),
  Serre botanique (21), Navette orbitale (16).

## Technique
- Toucher vs tourner : un appui de moins de 8 px et 500 ms = toucher → rayon (Raycaster) sur les fantômes.
- `fit()` : hauteur du body = `innerHeight / zoom` (mode ordinateur de Brave), `setPixelRatio(min(2,5, dpr × zoom))`.
- WebGL absent : message à la place de la vue, le reste du jeu marche (les bacs posent les briques).
- Testé (Playwright, WebGL logiciel) : Pixel 7, petit écran 360 × 560, mode ordinateur de Brave ; pas de défilement,
  frotter remplit les bacs, toucher la maquette pose une brique.

## Historique
- 1.0 : premier POC intégré (2D), corrigé (hauteur en mode ordinateur de Brave).
- 1.1 : POC « Studio Edition » (canvas isométrique), corrigé (verrou de fin de maquette, bac plein, recharge du jet,
  double touche pour réinitialiser, voile bleu d'Android, bouton pause retiré).
- 2.0 : reconstruction en vraie 3D (Three.js), maquettes en volume qu'on fait tourner.

## Images par seconde (23/12/2026)
2.1.0 : rendu 3D limité à 60 images/s, 30 si « Économie d'énergie » est activée dans un autre jeu (réglage commun, `Jeu.cadence()`) ; pas de bouton ici, le jeu n'a pas d'écran de réglages.
