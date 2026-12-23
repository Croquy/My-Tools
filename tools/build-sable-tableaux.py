#!/usr/bin/env python3
"""Tableaux détaillés de Sable chill.
Usage : tools/build-sable-tableaux.py <dossier d'images> [planche.png]
Le dossier contient des images carrées et une liste `liste.json` : [["fichier","Nom affiché",nb de couleurs], ...] (ordre = ordre dans le jeu).
Pour chaque image :
 - jeux/img/sable/<fichier>.webp : ce qu'on voit (252 x 216, toutes les nuances) ;
 - jeux/sable-tableaux.js : la couleur de jeu de chaque grain (5 ou 6 familles), compressée. C'est elle qui dit quel bloc aspire quoi.
"""
import sys, json, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from skimage.color import rgb2lab, lab2rgb
W, H = 252, 216
A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
src = sys.argv[1]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'jeux')
os.makedirs(root + '/img/sable', exist_ok=True)

def familles(rgb, k):
    lab = rgb2lab(rgb / 255.).reshape(-1, 3)
    f = lab * [.55, 1, 1]                       # la teinte compte plus que la lumière : un rose clair et un rose foncé = « rose »
    rng = np.random.default_rng(3)
    c = [f[rng.integers(len(f))]]
    while len(c) < k + 3:
        d = np.min([((f - x) ** 2).sum(1) for x in c], 0)
        c.append(f[rng.choice(len(f), p=d / d.sum())])
    c = np.array(c)
    for _ in range(30):
        l = np.argmin([((f - x) ** 2).sum(1) for x in c], 0)
        c = np.array([f[l == i].mean(0) if (l == i).any() else c[i] for i in range(len(c))])
    while True:                                 # réunit les familles trop proches ou trop petites
        n = np.bincount(l, minlength=len(c)).astype(float)
        D = np.sqrt(((c[:, None] - c[None]) ** 2).sum(2)); np.fill_diagonal(D, 1e9)
        cost = D * np.sqrt(np.minimum(n[:, None], n[None]) / len(f) / .08)
        i, j = np.unravel_index(cost.argmin(), cost.shape)
        if len(c) <= k and D[i, j] > 24 and n.min() / len(f) >= .035: break
        if len(c) <= 3: break
        c[i] = (c[i] * n[i] + c[j] * n[j]) / (n[i] + n[j]); l[l == j] = i
        c = np.delete(c, j, 0); l[l > j] -= 1
    for _ in range(3):                          # une famille qui couvre presque tout est coupée en deux (fond et sujet, clair et foncé)
        n = np.bincount(l, minlength=len(c)); g = n.argmax()
        if n[g] < .42 * len(l) or len(c) >= k: break
        x = lab[l == g] * [.9, 1.3, 1.3]; t = x[:, 0] + x[:, 2] * .5
        q = np.array([x[t <= np.percentile(t, 25)].mean(0), x[t >= np.percentile(t, 75)].mean(0)])
        for _ in range(20):
            z = np.argmin([((x - y) ** 2).sum(1) for y in q], 0); q = np.array([x[z == i].mean(0) for i in (0, 1)])
        if np.linalg.norm(q[0] - q[1]) < 11 or np.bincount(z, minlength=2).min() < .05 * len(l): break
        w = np.where(l == g)[0]; l[w[z == 1]] = len(c); c = np.vstack([c, c[g]])
    while len(c) > 3:                           # deux blocs de couleurs presque pareilles seraient confondus
        m = np.array([np.median(lab[l == i], 0) for i in range(len(c))]); D = np.sqrt(((m[:, None] - m[None]) ** 2).sum(2)); np.fill_diagonal(D, 1e9)
        i, j = np.unravel_index(D.argmin(), D.shape)
        if D[i, j] > 17: break
        l[l == j] = i; l[l > j] -= 1; c = np.delete(c, j, 0)
    L = l.reshape(H, W)
    for _ in range(2):                          # contours lissés
        L = np.argmax([nd.uniform_filter((L == i).astype(float), 13) for i in range(len(c))], 0)
    for i in range(len(c)):                     # les miettes rejoignent ce qui les entoure
        z, m = nd.label(L == i)
        for q in range(1, m + 1):
            M = z == q
            if M.sum() < 500:
                b = nd.binary_dilation(M) & ~M
                L[M] = np.bincount(L[b]).argmax()
    u = np.unique(L)
    return np.searchsorted(u, L), len(u)

out, vues = [], []
for fic, nom, k in json.load(open(src + '/liste.json')):
    im = Image.open(f'{src}/{fic}.jpg').convert('RGB'); s = im.width; h = round(s * H / W)
    im = im.crop((0, (s - h) // 2, s, (s - h) // 2 + h)).resize((W, H), Image.LANCZOS)
    a = np.asarray(im).astype(float)
    L, n = familles(a, k)
    pal = []
    lab = rgb2lab(a / 255.)
    for i in range(n):
        m = np.median(lab[L == i], 0); m[1:] *= 1.18; m[0] = np.clip(m[0], 30, 94)
        pal.append((lab2rgb(m[None, None])[0, 0] * 255).round().astype(int))
    rle, v, r = '', L.ravel(), 0
    while r < len(v):
        e = r
        while e < len(v) and v[e] == v[r] and e - r < 640: e += 1
        q = e - r - 1; rle += A[v[r] * 10 + q // 64] + A[q % 64]; r = e
    im.save(f'{root}/img/sable/{fic}.webp', quality=88, method=6)
    out.append(dict(k=fic, n=nom, p=['#%02x%02x%02x' % tuple(p) for p in pal], d=rle))
    vues.append((a.astype(np.uint8), np.array(pal, np.uint8)[L]))
    print(nom, n, 'couleurs', len(rle), 'octets', np.bincount(L.ravel()) * 100 // L.size)
with open(root + '/sable-tableaux.js', 'w') as f:
    f.write('// Généré par tools/build-sable-tableaux.py : ne pas modifier à la main.\nself.TABLEAUX=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
if len(sys.argv) > 2:
    P = Image.new('RGB', (len(vues) * W * 2, H * 4))
    for i, (a, b) in enumerate(vues):
        for j, x in enumerate((a, b)): P.paste(Image.fromarray(x).resize((W * 2, H * 2), 0), (i * W * 2, j * H * 2))
    P.save(sys.argv[2])
