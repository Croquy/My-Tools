# Images générées (Flux, via Cloudflare)

Les images des jeux sont générées avec le modèle **Flux schnell** de Cloudflare Workers AI, par le skill
`image-gen` de Claude Code (script `generate.py`, option `--providers cloudflare`).
Ce fichier garde les consignes exactes, pour qu'une nouvelle image ait le même style que les anciennes.

## Quota

- Offre gratuite : 10 000 « neurons » par jour. En pratique, une quinzaine d'images (16 le 14/12/2026 avant le refus), parfois plus : 21 le 25/12/2026 sans aucun refus.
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

## Refaits le 15/12/2026 (4 images générées)

- Pioche (`jeux/img/outils/o4.webp`) : « classic mining pick, wooden shaft, symmetric double pointed iron pick head
  perpendicular to the shaft forming a T, no axe blade, diagonal, $S ». Le prompt « crescent » donnait encore une hache.
- Rêveur (`jeux/img/reveur.webp`, rond 160 px, vignette du ciel) : « sleepy young man in his twenties in striped lavender
  pajamas and a long floppy blue nightcap with a pompom, half-closed drowsy eyes, small yawn, holding a tiny pillow »
  + style portrait des ouvriers, fond violet nuit avec étoiles.

## Sable chill : tableaux détaillés (`jeux/img/sable/*.webp`, 47 images, 23/12/2026)

Style commun, ajouté à la fin (6 étapes, 1024 × 1024) :

```
colored sand art painting made of fine glittering sand grains, embossed relief, rich color gradients, vivid saturated colors, big bold subject filling the frame, soft studio light, no text
```

Le sujet doit être grand, sur un fond simple, avec 4 ou 5 familles de couleurs bien séparées. Les 6 premières (papillon, renard, planète rose, licorne,
paon, tortue des coraux) suivent le même modèle. Puis `tools/build-sable-tableaux.py <dossier> planche.png` recadre, découpe en familles et écrit
les fichiers du jeu ; la planche montre en haut l'image, en bas les familles.

- `cupcake` (Cupcake) : giant kawaii cupcake with swirled pink and lilac frosting, turquoise wrapper, red cherry, golden sprinkles, pastel mint background
- `meduse` (Méduse) : glowing jellyfish with long tentacles, pink and violet bell, turquoise light, deep blue sea, golden bubbles
- `dragon` (Dragon) : cute baby dragon, turquoise scales, violet wings, golden belly, orange sunset sky with pink clouds
- `lune` (Lune endormie) : big golden crescent moon above violet clouds, pink stars, deep blue night sky, turquoise aurora
- `colibri` (Colibri) : hummingbird with emerald and turquoise feathers drinking from a big magenta hibiscus flower, soft yellow background
- `phenix` (Phénix) : phoenix bird with spread wings, red orange and golden feathers, deep violet night background
- `chat` (Chat galaxie) : cute sitting cat with fur filled with a pink and violet galaxy, turquoise eyes, golden stars, indigo background
- `poissons` (Carpes koï) : two koi fish swimming in circle, orange and white scales, turquoise water, pink lotus petals
- `montgolfiere` (Montgolfière) : big hot air balloon with rainbow stripes, pink sunset clouds, violet mountains, turquoise lake
- `rose` (Bouquet de roses) : bouquet of big pink, red and yellow roses with emerald leaves, lilac background
- `champignons` (Forêt enchantée) : giant glowing red mushrooms with white dots in an enchanted forest, turquoise light, violet trees, golden fireflies
- `sucreries` (Pays des bonbons) : candy land with giant lollipops, pink swirl candy trees, turquoise river, yellow gummy stars, lilac sky
- `hibou` (Hibou) : colorful owl facing viewer, violet and turquoise feathers, big golden eyes, pink moon, dark blue background
- `chateau` (Château des nuages) : fairy tale castle with pink towers and blue roofs on clouds, golden sunset, violet sky
- `ara` (Perroquet) : scarlet macaw parrot, red yellow and blue feathers, emerald tropical leaves, pink flowers
- `baleine` (Baleine volante) : blue whale flying among pink clouds, golden stars, violet sky, turquoise belly
- `vitrail` (Vitrail floral) : stained glass window mandala with pink, turquoise, violet and golden petals, symmetrical
- `tournesol` (Tournesols) : big sunflowers with golden petals, brown hearts, emerald leaves, bright turquoise sky
- `fusee` (Fusée) : cute rocket flying past a ringed turquoise planet, red and white rocket, orange flames, violet space with golden stars
- `flamant` (Flamant rose) : pink flamingo in turquoise water, orange sunset, emerald palm leaves, violet reflections
- `glace` (Coupe glacée) : huge ice cream sundae with strawberry, pistachio and blueberry scoops, red cherry, golden waffle, lilac background
- `loup` (Loup lunaire) : wolf howling, blue and violet fur, giant golden moon, pink clouds, dark blue pine trees
- `phare` (Phare) : red and white lighthouse on emerald cliff, big turquoise waves, orange and pink sunset sky
- `licornebebe` (Bébé licorne) : cute baby unicorn sitting in a flower meadow, white fur, pink and turquoise mane, golden horn, soft lilac sky
- `nebuleuse` (Nébuleuse) : swirling pink and violet nebula with turquoise clouds and golden stars, deep blue space
- `cerisier` (Cerisier en fleurs) : pink cherry blossom branch with big flowers, turquoise sky, golden sun
- `panda` (Panda gourmand) : cute panda eating bamboo, black and white fur, emerald bamboo forest, pink sky
- `licornevol` (Licorne ailée) : winged unicorn flying in front of a rainbow, white body, violet and pink wings, golden horn, turquoise sky
- `spiralegal` (Galaxie spirale) : giant spiral galaxy with bright golden core, pink and violet arms, dark blue space, turquoise stars
- `orchidee` (Orchidées) : big violet and pink orchid flowers with golden hearts, emerald leaves, pale turquoise background
- `dauphin` (Dauphin) : blue dolphin jumping over turquoise waves, pink and orange sunset sky, golden sun
- `licornenuit` (Licorne des étoiles) : unicorn standing under a big golden moon, midnight blue starry sky, glowing pink and violet mane
- `planetes` (Bal des planètes) : several colorful planets, pink ringed planet, turquoise planet, golden planet, violet starry space
- `pivoine` (Pivoine) : one giant pink peony flower with layered petals, golden heart, emerald leaves, deep violet background
- `lapin` (Lapin fleuri) : cute white rabbit among pink tulips, green grass, turquoise sky
- `hippocampe` (Hippocampe) : orange and pink seahorse, violet corals, turquoise deep sea, golden bubbles
- `bouquetlune` (Fleurs de lune) : glowing blue and violet flowers under a golden crescent moon, dark blue night, emerald leaves
- `tigre` (Tigre) : majestic orange tiger face with black stripes, emerald jungle leaves, pink flowers
- `cygne` (Cygne) : white swan on a violet lake, pink water lilies, turquoise reflections, golden light
- `koala` (Koala) : cute grey koala hugging a branch, emerald leaves, pink sky, golden sun
- `chouettebb` (Petite chouette) : cute baby owl with turquoise and pink feathers, big golden eyes, violet night, blossoming branch

## Timbres cachés (`jeux/img/timbres/`, 21 images, 25/12/2026)

Préparées par `tools/build-timbres-caches.py` (détourage, planche des objets, fausse signature et fausse marque effacées).

Décors, style ajouté à la fin : `highly detailed storybook illustration, dense hidden object game scene, many small details everywhere, cluttered, wide view, rich soft colors, gouache texture, no text, no people`

- `serre` : victorian greenhouse overflowing with exotic plants, flower pots, shelves, watering cans, vines, tiled floor, wooden crates, pink and emerald and turquoise light
- `recif` : coral reef garden under the sea around a sunken wooden ship, colorful corals, anemones, shells, small fish, seaweed, treasure chests, turquoise and pink and violet light
- `biblio` : magical library at night, tall crooked bookshelves full of books, ladders, armchairs, rugs, lanterns, plants, round window with moon, violet and blue and warm pink light
- `bonbons` : whimsical candy shop interior, tall shelves full of glass jars of colorful sweets, giant lollipops, cakes on stands, wooden counter, macarons, pink and mint and lilac pastel light, checkered floor
- `foret` : enchanted forest village at dusk, mushroom houses with round doors and small lit windows, giant twisted trees, wooden bridges, glowing flowers, ferns, small stream with stones, turquoise and violet and pink light
- `grenier` : cozy attic full of old toys, wooden beams, rocking horse, open trunks, stacked suitcases, dollhouse, shelves, patchwork quilts, big round window with snowy night, blue and rose and warm lamp light
- `observatoire` : astronomer observatory in a tower among the stars, giant brass telescope, celestial globes, shelves of scrolls and books, star maps, spiral staircase, big open dome showing violet galaxy and planets, deep blue and pink light

Flux ajoute souvent de fausses signatures ou du faux texte malgré `no text` : zones à effacer dans `TEXTES` du script.

Objets sur fond blanc : la planche découpée marche (piste 1 plus bas), mais Flux mélange les objets entre eux dès qu'on en demande beaucoup (parapluie-gland, champignon-plume).
Compter 3 objets bons par planche de 4, et 5 ou 6 par planche de 9. Style : `separate small objects, wide empty space between them, plain pure white background, storybook gouache illustration, highly detailed, soft colors, no text, no shadow`.

Planches de la 0.2 (`o6` à `o12`, 9 objets demandés par planche, 6 à 8 utilisables) : fraise, toupie, cactus… ; champignon, cloche, bateau… ; dé, foulard, grenouille… ; ballon, guitare, cadenas… ; cerises, locomotive, poupée russe… ;
réveil, ancre, casquette… ; étoile de mer, robot, trèfle… Même style, avec `nine separate small objects arranged in a 3 by 3 grid, each object alone`. Choisir des objets sans rapport entre eux n'empêche pas les mélanges (un renard à pattes d'oiseau).
Planches de la 0.3 (`o13`, `o14`) : 14 objets gardés (pièce d'échecs, cerf-volant, bonhomme de neige, sous-marin, hérisson, hibou…).

**Décors plus nets que Flux** : agrandis 4 fois avec Real-ESRGAN (`RealESRGAN_x4plus_anime_6B.pth`, téléchargé depuis les releases GitHub de xinntao, chargé en Python par `spandrel` et `torch` version processeur : une minute par image),
réduits à 2048 px, puis mélangés à 80 % avec un agrandissement simple pour garder le grain. Fichiers `<décor>-net.png`. Ça ne coûte rien au quota Flux.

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
