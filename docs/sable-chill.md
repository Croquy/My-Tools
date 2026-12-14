# Sable chill (puzzle de blocs qui aspirent le sable)

Page : `jeux/sable.html` · appli installable : `jeux/sable-chill.webmanifest`.

- Un tableau de sable coloré ; on fait glisser des blocs qui aspirent le sable de leur couleur.
- Écran d'accueil, ouvert à chaque chargement (le bouton ↻ est dedans) : niveau du jour, calendrier (le mois précédent reste
  jouable les premiers jours), mode infini, création de niveau à partir d'une image, tous les niveaux par pages de 20.
- 5 ★ par niveau ; les bonus en font perdre (1 / 2 / 3) ; 4 ★ minimum pour débloquer le suivant (sauf calendrier et niveaux perso).
- Un nouveau type de bloc ou de mécanisme tous les 20 niveaux environ ; la notice les liste dans l'ordre d'apparition.
- Les blocs ont une bouille (endormis tant qu'on ne les a pas touchés, repus, ennuyés…).
- Génération des niveaux dans un Worker, avec une file (le niveau ouvert passe devant les vignettes), un cache dans le
  `localStorage` (`sable-gen`, effacé tout seul quand le générateur change) et la préparation à l'avance du niveau
  suivant, du jour et du lendemain.
- Progression en `localStorage`.
