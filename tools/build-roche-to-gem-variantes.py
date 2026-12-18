#!/usr/bin/env python3
"""Fabrique jeux/img/roche-to-gem/variantes.webp (4 variantes par minerai) et fee.webp (la fée du bonus) pour Roche to Gem.

Les images sont générées par l'utilisateur (planches IA découpées) : aucune contrainte de licence. Elles sont dans le dépôt privé
croquy/assets-packs, dossier croquy-generes/ (catalogue : CATALOGUE.md).

Usage :  python3 -I tools/build-roche-to-gem-variantes.py <dossier assets-packs cloné>
Disposition de variantes.webp (à garder identique dans jeux/roche-to-gem.html, constante VAR) : 4 colonnes (variantes) x 30 lignes
(paliers 0 à 9 : fer, cuivre, étain, argent, or, mithril, rubis, améthyste, opale, diamant ; puis 10 à 29, voir la liste), cellules de 112 x 112.
"""
import glob, os, sys
from PIL import Image

PACKS = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'jeux', 'img', 'roche-to-gem')
CELL = 112
TIERS = ['01-fer', '02-cuivre', '03-etain', '06-argent', '07-or', '09-mithril', '12-rubis', '14-amethyste', '20-opale', '15-diamant']
TIERS += ['31-quartz-rose', '16-topaze', '28-agate', '13-emeraude', '22-turquoise', '34-citrine', '17-grenat', '27-venin', '30-pepite', '18-aigue-marine', '26-spinelle', '32-labradorite', '19-tourmaline', '24-cristal-glace', '21-geode', '10-fer-noir', '33-obsidienne', '25-pierre-de-lune', '23-magma', '29-prisme']   # après le diamant, dans l'ordre des paliers 10 à 29
sheet = Image.new('RGBA', (CELL * 4, CELL * len(TIERS)), (0, 0, 0, 0))
for r, name in enumerate(TIERS):
    for c in range(4):
        im = Image.open(os.path.join(PACKS, 'croquy-generes', 'minerais', '%s-%d.png' % (name, c + 1))).convert('RGBA')
        im = im.crop(im.getbbox()); s = (CELL - 4) / max(im.size)
        im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
        sheet.paste(im, (c * CELL + (CELL - im.width) // 2, r * CELL + (CELL - im.height) // 2), im)
p = os.path.join(OUT, 'variantes.webp'); sheet.save(p, 'WEBP', quality=82, method=6); print(p, sheet.size, os.path.getsize(p) // 1024, 'Ko')
f = Image.open(os.path.join(PACKS, 'croquy-generes', 'personnages', 'fee.png')).convert('RGBA'); f = f.crop(f.getbbox())
f = f.resize((round(f.width * 160 / f.height), 160), Image.LANCZOS)
p = os.path.join(OUT, 'fee.webp'); f.save(p, 'WEBP', quality=85, method=6); print(p, f.size, os.path.getsize(p) // 1024, 'Ko')
