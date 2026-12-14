# Le Sable de Minuit — idées pour la suite

Feuille de route du jeu incrémental `sable-de-minuit.html`. La page « 🔮 À venir » du jeu (⚙ → À venir) en montre une ligne par idée, sans détail : ce fichier garde le détail.

Modèle de structure : *Revolution Idle* (remises à zéro imbriquées, systèmes de côté débloqués au fil du temps). Son défaut à éviter : des phases où l'on reste bloqué trop longtemps.

## Déjà en place (version 1.1.0)

- **Couche 1 : le désert.** 12 strates, ouvriers, forage en temps réel, sabliers à couches de couleurs, entonnoir, gains hors ligne, histoire en 13 chapitres.
- **Tempête de sable** (1re remise à zéro). Possible dès la 3e strate, rapporte des Éclats de temps selon la profondeur (suite de Fibonacci) et un petit bonus selon les gains de la partie.
- **Étoiles.** 17 constellations (achat unique, dont les forets qui ouvrent les strates profondes) et 4 étoiles à niveaux rachetables sans fin.
- **Sauvegarde.** Fichier téléchargeable, code à copier, rappel hebdomadaire.

- Version 2.0 : un ouvrier nommé par strate (portrait, niveaux, paliers, bulles de dialogue, présentation dans le carnet), 36 améliorations à achat unique avec répliques et niveau de l'étal (effacées par la tempête), panneau Tempête façon « Renaissance » (gain en gros, dernière tempête, bonus avant ▶ après), menu toujours ouvert en bas.

## Prochaines couches de remise à zéro

1. **L'Éclipse → les Lunes** (2e couche). Efface les tempêtes, les Éclats et les constellations. Les Lunes multiplient tout et débloquent les systèmes de côté. Condition possible : un total d'Éclats gagnés, ou le premier Sablier d'étoile.
2. **Une 3e couche** plus tard (piste : « l'Aube », qui efface les Lunes). À concevoir quand l'Éclipse aura été jouée.

## Systèmes de côté

- **Le verre.** Faire fondre du sable dans un four pour fabriquer ses propres sabliers (formes et bonus nouveaux). Annoncé par le dernier chapitre de l'histoire.
- **Les géodes.** Pierres rares trouvées en creusant (à la main ou par les ouvriers), à collectionner, chacune avec un petit bonus permanent.
- **Les sabliers du zodiaque.** Douze sabliers spéciaux, un par signe, chacun avec un effet permanent ; à remplir avec des recettes précises.
- **Le catalogue des rêves.** Chaque type de sablier vendu débloque un rêve dans un catalogue ; des séries complètes donnent des bonus.
- **Les défis.** Parties avec une contrainte (sans entonnoir, une seule couleur, forage lent…) qui rapportent des récompenses uniques.

## À refaire

- Image de la **pioche** (`jeux/img/outils/o4.webp`) : elle ressemble à une hache. À régénérer avec Flux (Cloudflare) dans le même style que les autres outils, quand le quota du jour est disponible.
- Image du **rêveur** (le client des commandes, dans le ciel à côté de la lune) : aujourd'hui un petit dessin SVG fait main. À remplacer par une vraie image Flux (personnage en pyjama et bonnet de nuit, à moitié endormi, même style que les ouvriers), fond découpé.

## Idées en attente (à décider après avoir joué)

- **Vendre le sable en vrac.** Écouler à petit prix le sable qui s'accumule quand les ouvriers creusent plus vite que l'entonnoir ne verse (ex. le sable blond). Mis de côté le 14/12/2026 : à revoir quand le jeu aura été plus éprouvé.

## Règles d'équilibrage

- Le robot d'équilibrage (`jeux/tests/sim/robot.js`, voir la fiche du jeu) mesure la durée totale, les temps morts,
  le temps pour acheter et le ROI (`TTB=1`). Un trou de plus de ~15 min en jeu actif se corrige avant de publier.
- Un prix qui monte plus vite que le revenu crée un mur d'attente : le forage profond est rythmé par son **temps**
  (qui continue hors ligne), pas par son prix.
- Durée actuelle du jeu : ~30 h de jeu parfait jusqu'à la 12e strate (2.33.1), soit quelques jours pour un vrai joueur.
  C'est court pour un jeu de plusieurs mois : la longueur doit venir des prochaines couches (Éclipse, verre…).
- Une nouvelle couche ne se construit qu'après avoir joué la précédente au ressenti.
- Toute nouveauté garde les anciennes sauvegardes (champs par défaut dans `load()`, jamais d'effacement).

## Histoire

- Chapitres en place : Minuit, les 11 strates, la Tempête (interlude), l'Apprenti (fin).
- Piste : chaque nouvelle couche ajoute ses chapitres (l'Éclipse, le four à verre…), et le Marchand de sable se réveille peu à peu.
