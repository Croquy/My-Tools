# Images générées (Flux, via Cloudflare)

Les images des jeux sont générées avec le modèle **Flux schnell** de Cloudflare Workers AI, par le skill
`image-gen` de Claude Code (script `generate.py`, option `--providers cloudflare`).
Ce fichier garde les consignes exactes, pour qu'une nouvelle image ait le même style que les anciennes.

## Quota

- Offre gratuite : 10 000 « neurons » par jour. En pratique, une quinzaine d'images (16 le 14/12/2026 avant le refus).
- L'API ne dit pas ce qu'il reste : compter les images générées et le dire à l'utilisateur.
- Quand le quota est épuisé, l'erreur est un HTTP 429. Il revient le lendemain.
- Le filtre de Cloudflare refuse parfois un texte qu'il croit « NSFW » (âge, silhouette…) : reformuler sans ces mots.

## Après la génération

- Flux ne fait pas de fond transparent : on demande un **fond uni**, puis on recadre.
- Portraits (ouvriers, marchand) : carré centré sur le visage, **192 × 192 px**, en **WebP** (qualité ~80).
- Outils : carré, marge de 10 % retirée tout autour, **160 × 160 px**, en WebP.
- Les images doivent rester lisibles en petit (médaillons de 30 à 40 px dans le désert).
- Toujours montrer les essais à l'utilisateur avant de les mettre dans le jeu.

## Le Sable de Minuit : portraits des ouvriers (`jeux/img/ouvriers/o0.webp` à `o11.webp`)

Style commun, ajouté à la fin de chaque description (`$S`) :

```
anime style head and shoulders portrait, centered face looking at viewer, realistic anime proportions, calm friendly smile, soft cel shading, clean lineart, mobile game character portrait, plain flat background
```

L'utilisateur veut un style **manga adulte, mignon mais pas enfantin, jamais sexualisé**.

| Fichier | Ouvrier | Strate | Description |
|---|---|---|---|
| o0 | Tao | Sable blond | man in his twenties, messy dark brown hair, sand beige work jacket, cream scarf, shovel handle on shoulder, $S, pale beige background |
| o1 | Lili | Sable doré | woman in her twenties, golden blond ponytail, mustard yellow bandana, honey colored work shirt, $S, pale golden background |
| o2 | Bran | Ocre | man in his thirties, short beard, curly auburn hair, ochre orange work vest, goggles on forehead, $S, light ochre background |
| o3 | Maëlle | Terre rouge | woman in her twenties, long braided red hair, brick red jacket, leather gloves, $S, light terracotta background |
| o4 | Rosie | Sable rose | woman in her twenties, short pink bob haircut, rose pink overalls, white shirt, $S, light pink background |
| o5 | Gaspard | Argile grise | man in his forties, grey hair and stubble, slate grey work coat, miner helmet with lamp, $S, light grey background |
| o6 | Kaï | Basalte noir | man in his twenties, black spiky hair, black coat with silver buttons, red scarf, $S, dark charcoal background |
| o7 | Blanche | Gypse blanc | woman in her thirties, white short hair, white and cream lab coat, round glasses, $S, off white background |
| o8 | Elio | Azurite | man in his twenties, wavy blue hair, deep blue jacket with gold trim, crystal pendant, $S, light blue background |
| o9 | Jade | Malachite | woman in her twenties, long green hair, emerald green cloak, leaf hairpin, $S, light mint background |
| o10 | Iris | Améthyste | woman in her twenties, long violet hair, purple hooded mantle with star embroidery, amethyst earrings, $S, light lavender background |
| o11 | Sélène | Sable d'étoile | man in his twenties, silver white hair glowing softly, midnight blue cloak covered in tiny stars, crescent moon brooch, $S, deep night blue background with stars |

Ne jamais utiliser le prénom « Noé » (c'est le prénom du fils de l'utilisateur).

## Le marchand (`jeux/img/marchand.webp`)

Même style `$S` que les ouvriers : jeune marchand de nuit, foulard et gilet violets, petit pendentif sablier en laiton,
« night market vendor », fond violet foncé uni.

## Le Sable de Minuit : outils de « Toi » (`jeux/img/outils/o0.webp` à `o7.webp`)

Style commun (`$S`) :

```
cute mobile game item icon, anime style illustration, soft cel shading, single object centered with margin, whole object visible, plain flat dark violet background, no text
```

Un fichier par outil, dans l'ordre de `TOOLS` dans `jeux/sable-de-minuit.js` : mains nues, cuillère, petite pelle,
pelle, pioche, bêche en cristal, foreuse, pelle lunaire. Décrire l'objet de façon très concrète
(Flux confond facilement : la première pelle ressemblait à un marteau, la pioche à une hache).
Pour la pioche, préciser : « pickaxe, long wooden handle, metal head shaped like a crescent with two sharp points
on both sides, T shape, tilted 45 degrees ».

## À faire

- Pioche (`o4`) : elle ressemble encore à une hache, à refaire.
- Rêveur (le client des commandes, dans le ciel) : vraie image à faire pour remplacer le dessin SVG
  (pyjama, bonnet de nuit, à moitié endormi, même style `$S` que les ouvriers).

## Alternatives et sources d'images (décidé le 14/12/2026)

Le quota Flux (une quinzaine d'images par jour) ne suffit pas pour un jeu qui demande beaucoup d'images. Les moteurs (Unity, Godot) ne règlent rien : ils ne fournissent pas d'images, et réécrire les jeux serait lourd (export web de plusieurs dizaines de Mo, flux GitHub Pages cassé). On reste en HTML/JS.

Pistes, de la plus prometteuse à la moins sûre :

1. **Planche découpée** : une génération Flux = une planche de 10 à 12 objets sur fond uni, découpée ensuite en WebP. Le quota compte par image générée, pas par objet. Non testé : Flux schnell peut mal aligner la grille ou changer de style d'un objet à l'autre.
2. **Packs CC0** pour les objets neutres (liste plus bas). Un pack par jeu, pour garder un style cohérent. Style plutôt plat ou low poly : pas le rendu « cozy peint » des maquettes.
3. **File d'attente de prompts** : garder la liste des images à produire et générer chaque jour ce que le quota permet.
4. **Dessin par code** (SVG, canvas, formes 3D pré-rendues en sprites) pour tout ce qui est géométrique : étiquettes, briques, bobines, plaques.
5. **Autres générateurs gratuits** (Pollinations, Stable Horde, déjà dans le skill `image-gen`) : style différent de Flux, donc seulement pour des éléments secondaires, pas pour des personnages.
6. **Génération en local** (Stable Diffusion / ComfyUI) : seulement si l'utilisateur a un PC avec une carte graphique. À demander.

Règle de licence : **CC0 uniquement** (pas de crédit à gérer). Pour toute autre licence, noter la source et l'auteur dans la fiche du jeu.

### Banques d'images par jeu de la liste (`docs/idees-jeux.md`)

Les liens ont été testés le 14/12/2026 depuis la session Claude : certains sites (Kenney, Poly Pizza, itch.io) refusent les robots (403/429) mais existent ; à ouvrir depuis le téléphone.

| Jeu | Besoin | Où chercher |
|---|---|---|
| Atelier d'étiquettes | formes, papier, enveloppes, icônes | dessin SVG par code ; icônes : https://game-icons.net, https://www.svgrepo.com |
| Knit, Layer Peel, Bus Jam | bobines, plaques, véhicules, personnages simples | https://kenney.nl/assets (packs 2D et 3D de véhicules et d'objets), https://opengameart.org |
| Moon Cleaner | rover, drones, cristaux, décor lunaire | https://kenney.nl/assets (packs « space »), https://quaternius.com (modèles 3D à pré-rendre en sprites) |
| Bibliothèque vivante | livres, étagères, plantes, plumeau | https://quaternius.com (meubles et plantes), https://opengameart.org, https://kenney.nl/assets (packs de meubles) |
| Cozy Room Stickers | meubles, plantes, lampes, chat | https://quaternius.com/packs/ultimatefurniture.html (3D à pré-rendre en vue isométrique), https://kenney.nl/assets |
| Atelier de briques | briques, plaques de base | dessin SVG ou 3D par code (formes simples) |
| Harvest & Pack | légumes, fruits, tracteur | https://kenney.nl/assets (packs de nourriture), https://opengameart.org |
| Restauration, Bento, Pipe & Potion, Pâtisserie | nourriture, fioles, tuyaux, objets anciens | https://kenney.nl/assets, https://opengameart.org, https://openclipart.org |

Banques générales : https://kenney.nl/assets, https://quaternius.com, https://opengameart.org (filtrer sur CC0), https://itch.io/game-assets/free (vérifier la licence de chaque pack), https://openclipart.org, https://game-icons.net (licence CC BY 3.0 : crédit obligatoire), https://www.svgrepo.com (licences variables, à vérifier asset par asset), https://poly.pizza (modèles 3D, licences variables).

Les noms exacts des packs ne sont pas listés : à choisir à l'ouverture du site, pas de pack confirmé depuis la session.

### À faire : test de rendu du pack Quaternius « Ultimate Food »

- Pack : https://quaternius.com/packs/ultimatefood.html (103 modèles 3D, CC0, formats FBX, OBJ, Blend). Ce sont des modèles 3D, pas des images : il faut les « photographier » (rendu sur fond transparent, même cadrage et même lumière pour tous) avec Blender en ligne de commande ou Three.js.
- Objectif : voir si le rendu 2D convient à l'ambiance des jeux, avant de bâtir quoi que ce soit dessus. Faire d'abord une dizaine de sprites en WebP, à montrer à l'utilisateur.
- Bloqué le 14/12/2026 : le pack est sur Google Drive, qui refuse le téléchargement depuis la session (« Too many users have viewed or downloaded this file recently », quota levé en 24 h au plus). Rien n'a été téléchargé.
- Pour débloquer : soit l'utilisateur télécharge le pack dans son navigateur et le met dans le dépôt ou le joint à la conversation, soit on réessaie un autre jour, soit on teste d'abord avec un pack d'un autre site (OpenGameArt) pour valider la méthode.
- Aucun nouveau jeu n'est lancé pour l'instant (deux jeux en cours à éprouver) : ce test ne touche à aucun jeu existant.

