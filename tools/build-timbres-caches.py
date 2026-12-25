#!/usr/bin/env python3
"""Timbres cachés : prépare les images du jeu (jeux/img/timbres/) à partir des images générées par Flux.

    python3 tools/build-timbres-caches.py <dossier>

<dossier> contient les décors (serre.jpg, recif.jpg, biblio.jpg, 1024 px) et les planches d'objets o1.jpg à o5.jpg (fond blanc).
Prompts : docs/images-flux.md. Sorties : un WebP par décor et objets.webp (planche de 6 colonnes, cases de 160 px, dans l'ordre d'OBJETS,
qui doit rester celui de jeux/timbres-caches.js). Ajouter un objet : une ligne en bas d'OBJETS, dans les deux fichiers.

Détourage : le fond blanc ET l'ombre grise peinte sous l'objet partent, en suivant depuis le bord les pixels clairs et peu colorés.
Un objet clair (parchemin, chaussette) demande une limite plus stricte ; un trou (anse, anneau) demande un point de départ dedans.
"""
import sys, os
from collections import deque
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

# nom, planche, cadre dans la planche (px), saturation max du fond, clarté min, trous (x, y dans la planche)
OBJETS = [
    ('theiere', 'o1', (370, 90, 650, 330), 40, 150, [(603, 195)]),
    ('cle', 'o1', (95, 480, 225, 620), 40, 150, [(183, 520)]),
    ('papillon', 'o1', (570, 430, 790, 620), 30, 170, []),
    ('montre', 'o1', (250, 520, 415, 750), 40, 150, [(330, 548)]),
    ('bougie', 'o1', (455, 680, 575, 910), 30, 170, []),
    ('lunettes', 'o2', (55, 140, 320, 270), 20, 190, []),
    ('parapluie', 'o2', (350, 130, 670, 540), 40, 150, []),
    ('parchemin', 'o2', (745, 420, 930, 650), 14, 215, []),
    ('violon', 'o2', (60, 700, 330, 950), 40, 150, []),
    ('chapeau', 'o3', (80, 170, 385, 430), 36, 150, []),
    ('canard', 'o3', (75, 460, 335, 790), 60, 150, []),
    ('pomme', 'o3', (710, 560, 930, 800), 40, 150, []),
    ('sablier', 'o4', (120, 55, 480, 850), 30, 170, [(190, 300), (440, 300)]),
    ('couronne', 'o4', (590, 680, 910, 960), 40, 150, [(750, 838)]),
    ('boussole', 'o4', (640, 310, 920, 680), 40, 150, []),
    ('escargot', 'o5', (110, 420, 410, 660), 30, 150, []),
    ('ourson', 'o5', (382, 350, 800, 950), 26, 243, []),
    ('appareil', 'o5', (670, 410, 900, 620), 14, 195, []),
]
CASE, COL = 160, 6


def detoure(im, sat, clair, trous):
    a = np.array(im).astype(int); H, W = a.shape[:2]
    hi, lo = a.max(2), a.min(2)
    libre = (hi - lo <= sat) & (lo >= clair)
    vu = np.zeros((H, W), bool); q = deque()
    for x in range(W): q += [(0, x), (H - 1, x)]
    for y in range(H): q += [(y, 0), (y, W - 1)]
    q += [(y, x) for x, y in trous]
    while q:
        y, x = q.popleft()
        if 0 <= y < H and 0 <= x < W and not vu[y, x] and libre[y, x]:
            vu[y, x] = True; q += [(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)]
    # le plus gros morceau, plus ceux qui ne touchent pas le cadre (un voisin coupé par le cadre est écarté)
    garde = np.zeros((H, W), bool); fait = vu.copy()
    for y0, x0 in zip(*np.nonzero(~vu)):
        if fait[y0, x0]: continue
        pile, m, bord = [(y0, x0)], [], False; fait[y0, x0] = True
        while pile:
            y, x = pile.pop(); m.append((y, x)); bord |= y in (0, H - 1) or x in (0, W - 1)
            for v, u in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= v < H and 0 <= u < W and not fait[v, u]: fait[v, u] = True; pile.append((v, u))
        if not bord and len(m) > 150:
            for y, x in m: garde[y, x] = True
    al = Image.fromarray((garde * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))
    r = im.convert('RGBA'); r.putalpha(al)
    return r.crop(al.getbbox())


def main(src):
    sortie = os.path.join(os.path.dirname(__file__), '..', 'jeux', 'img', 'timbres')
    ouvre = lambda n: Image.open(os.path.join(src, n + '.jpg')).convert('RGB')
    planche = Image.new('RGBA', (CASE * COL, CASE * -(-len(OBJETS) // COL)))
    for i, (nom, p, (x0, y0, x1, y1), sat, clair, trous) in enumerate(OBJETS):
        im = ouvre(p)
        if nom == 'appareil':                                        # fausse marque écrite par Flux sur l'appareil photo : effacée
            z = (745, 450, 832, 474); im.paste(im.crop(z).filter(ImageFilter.GaussianBlur(9)), z)
        if nom == 'appareil': im.paste('white', (0, 587, 1024, 1024))  # ombre aussi grise que le métal : coupée net
        if nom == 'ourson': im.paste('white', (668, 0, 1024, 660))     # l'appareil photo voisin mord sur le cadre
        s = detoure(im.crop((x0, y0, x1, y1)), sat, clair, [(x - x0, y - y0) for x, y in trous])
        s.thumbnail((CASE - 8, CASE - 8), Image.LANCZOS)
        planche.paste(s, (i % COL * CASE + (CASE - s.width) // 2, i // COL * CASE + (CASE - s.height) // 2))
    planche.save(os.path.join(sortie, 'objets.webp'), quality=88, method=6)
    for n in ('serre', 'recif', 'biblio'):
        im = ouvre(n)
        if n == 'biblio':                                            # fausse signature en bas à droite : recouverte par le plancher voisin
            m = Image.new('L', im.size); ImageDraw.Draw(m).rectangle((928, 962, 1006, 1023), fill=255); m = m.filter(ImageFilter.GaussianBlur(5))
            bout = im.copy(); bout.paste(im.crop((90, 955, 190, 1024)).transpose(Image.FLIP_LEFT_RIGHT), (918, 955)); im = Image.composite(bout, im, m)
        im.save(os.path.join(sortie, n + '.webp'), quality=84, method=6)


main(sys.argv[1])
