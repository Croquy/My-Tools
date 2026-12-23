#!/usr/bin/env python3
"""Motifs abstraits de Sable chill (mandalas, spirales, rosaces, agates…), dessinés par le calcul : aucune image à générer.
Usage : tools/build-sable-motifs.py [planche.png]
Écrit jeux/img/sable/m<n>.webp (ce qu'on voit) et jeux/sable-motifs.js (la famille de couleur de chaque grain, même format que
sable-tableaux.js). Ajouter un motif : une ligne dans LISTE (à la fin, sinon tous les niveaux changent de dessin).
"""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
W, H, Z = 252, 216, 3
A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
Y, X = np.mgrid[0:H * Z, 0:W * Z]
X = (X - W * Z / 2) / (H * Z / 2); Y = (Y - H * Z / 2) / (H * Z / 2)      # le demi-côté vertical vaut 1
R = np.hypot(X, Y); T = np.arctan2(Y, X)
hx = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
# fond, puis 4 couleurs franches
PAL = {
 'licorne': '#6b4fc4 #ff8ecb #7fdcf2 #ffe08a #f6efff', 'galaxie': '#2b2470 #8a4de8 #ff5fb8 #45c8ee #ffd36b',
 'lagon': '#0e6f8f #39d0c8 #b9f3e4 #ff9fc0 #ffd98a', 'bonbon': '#ff6fae #fff0f7 #8b6cf0 #6fe0d2 #ffcf5c',
 'fleurs': '#3f9b78 #ff9ec4 #ffd9e6 #c07be8 #ffe07a', 'couchant': '#7a2f8f #ff6b6b #ffa94d #ffe29a #f29ac8',
 'aurore': '#1f3a7a #43e0b0 #7db4ff #d08bff #f7f3a6', 'pourpre': '#5a1f7d #e056b8 #ff9fd6 #9b8cff #ffd0a0',
 'foret': '#1d6b5a #7fdc8c #d8f59a #ff9fb8 #ffe28a', 'royal': '#1c3f9c #4fb3ff #e9f4ff #b06cf0 #ffc94d'}

class Toile:
    """Des formes posées les unes sur les autres : chacune a une couleur, un bombé et un dégradé."""
    def __init__(s, pal, graine):
        s.c = [hx(h) for h in PAL[pal].split()]; s.r = np.random.default_rng(graine)
        s.f = np.zeros(X.shape, int); s.h = np.zeros(X.shape); s.t = .5 + .35 * np.cos(R * 3); s.o = np.zeros(X.shape); s.n = 0
    def pose(s, d, coul, bombe=.05, t=None, filet=.007):
        """d : distance au bord, positive à l'intérieur."""
        m = d > 0; s.n += .02
        s.f[m] = coul; b = np.clip(d / bombe, 0, 1); s.h[m] = (s.n + np.sqrt(1 - (1 - b) ** 2) * bombe * .9)[m]
        s.t[m] = (np.clip(d / (bombe * 2.2), 0, 1) if t is None else np.clip(t, 0, 1))[m]
        s.o[m] = 0
        if filet: s.o = np.maximum(s.o, np.clip(1.6 - np.abs(d) / filet, 0, 1))
    def rendu(s):
        c = np.array(s.c)[s.f]; t = s.t[..., None]; hsv = c / 255
        fonce = hsv ** 1.7 * .62; clair = 1 - (1 - hsv) * .5
        im = np.where(t < .5, fonce + (hsv - fonce) * t * 2, hsv + (clair - hsv) * (t - .5) * 2)
        o = s.o[..., None]; im = im * (1 - o) + np.array([1., .84, .5]) * o          # filets dorés
        h = nd.gaussian_filter(s.h + s.o * .012, 1.6); gy, gx = np.gradient(h, 2 / (H * Z)); n = np.sqrt(gx ** 2 + gy ** 2 + 1)
        l = (-.5 * gx - .62 * gy + .6) / n; l = l / .6
        im = im * np.clip(.42 + .58 * l, .35, 1.4)[..., None] + np.clip(l - 1.18, 0, 1)[..., None] * .5
        ao = nd.gaussian_filter(s.h, 9) - s.h; im *= (1 - np.clip(ao * 5, 0, .4))[..., None]
        g = s.r.random(X.shape); im += (nd.gaussian_filter(g - .5, .7) * .22)[..., None]; im[g > .9985] += .4       # grain et paillettes
        im = (np.clip(im, 0, 1) * 255).reshape(H, Z, W, Z, 3).mean((1, 3))
        return im.astype('uint8'), s.f.reshape(H, Z, W, Z)[:, 1, :, 1]

def petales(n, r0, r1, larg=1., rot=0., pointe=1.):
    """Distance au bord d'une couronne de n pétales allant de r0 à r1."""
    a = (T + rot) % (2 * np.pi / n) - np.pi / n; x = R * np.cos(a) - r0; y = np.abs(R * np.sin(a)); L = r1 - r0
    u = np.clip(x / L, 0, 1); w = larg * np.sin(np.pi * u ** (.8 * pointe)) ** .8 * min(L * .5, np.pi / n * (r0 + r1) * .55)
    return np.where((x > 0) & (x < L), w - y, -1.) * .8, u
def disque(r): return r - R
def feston(n, r, amp, rot=0): return r + amp * np.abs(np.cos((T + rot) * n / 2)) - R
def perles(n, r, t, rot=0):
    a = (T + rot) % (2 * np.pi / n) - np.pi / n; return t - np.hypot(R * np.cos(a) - r, R * np.sin(a))
def bruit(g, e, o=1): 
    r = g.random((int(H * Z / 8) + 1, int(W * Z / 8) + 1)); b = nd.zoom(nd.gaussian_filter(r, e, mode='wrap'), 8, order=1)[:H * Z, :W * Z]; return (b - b.mean()) / b.std()

def mandala(s, n, v):
    s.pose(feston(n * 2, 1.02, .1), 1, .06, .3 + .5 * np.cos(T * n * 2) ** 2 * R)
    d, u = petales(n, .5, 1.12, 1.05, 0, .9); s.pose(d, 2, .09, 1 - u * .8)
    d, u = petales(n, .56, .98, .55, 0, .9); s.pose(d, 4, .05, u)
    d, u = petales(n, .34, .9, .8, np.pi / n, 1.1); s.pose(d, 3 if v % 2 else 1, .07, 1 - u * .7)
    s.pose(feston(n, .52, .07), 0, .05, R * 1.6)
    d, u = petales(n, .16, .54, 1.1, 0); s.pose(d, 3 if v % 2 == 0 else 1, .06, 1.1 - u)
    s.pose(perles(n, .6, .035, np.pi / n), 4, .03)
    s.pose(disque(.21), 4, .06); d, u = petales(8, .02, .2, .9); s.pose(d, 2, .03, u); s.pose(disque(.06), 4, .05)
def dentelle(s, n, v):
    for i, (r, c) in enumerate([(1.13, 1), (.9, 2), (.68, 3), (.46, 1), (.27, 4)]):
        s.pose(feston(n, r - .06, .09, np.pi / n * (i % 2)), c, .07, .2 + .8 * np.abs(np.sin((T + np.pi / n * (i % 2 + 1)) * n / 2)))
        s.pose(perles(n, r - .1, .03 + .01 * (r > .5), np.pi / n * (i % 2 + 1)), 4 if c != 4 else 2, .03)
        s.pose(perles(n * 3, r - .19, .013, 0), 0, .01, filet=0) if r > .5 else 0
    d, u = petales(6, .02, .2, 1); s.pose(d, 2, .04, u)
def spirale(s, n, v):
    k = 2.2 + v % 3 * .5; a = (T + k * np.log(R + .06) * 1.5) % (2 * np.pi); b = a / (2 * np.pi) * n; i = b.astype(int); f = b - i
    d = np.minimum(f, 1 - f) * R * 2 * np.pi / n * .45
    for j in range(n): s.pose(np.where(i == j, d, -1), [1, 2, 3, 4][j % (4 if n % 4 == 0 else 3)], .07, .15 + f)
    # perles le long des bras
    q = (np.log(R + .06) * 5) % 1 - .5; p = np.hypot((f - .5) * 2 * np.pi / n, q / 5 * 1.6) * (R + .02); s.pose(np.where(R > .16, .045 * np.sqrt(R) * 1.1 - p, -1), 4, .03)
    s.pose(disque(.14), 4, .08)
def tournesol(s, n, v):
    a = np.pi * (3 - 5 ** .5); N = 150; k = np.arange(1, N); r = .092 * np.sqrt(k); th = k * a; D = np.full(X.shape, 9.); I = np.zeros(X.shape, int)
    for q, (rr, t) in enumerate(zip(r, th)):
        e = np.hypot(X - rr * np.cos(t), Y - rr * np.sin(t)) / (.045 + rr * .055); m = e < D; D[m] = e[m]; I[m] = q
    d = (1 - D) * .06; bande = (I % n); s.f[D < 2.2] = np.array([1, 2, 3, 4])[bande % 4][D < 2.2]
    for j in range(n): s.pose(np.where(bande == j, d, -1), j % 4 + 1, .05, 1.1 - D * .8)
def agate(s, n, v):
    b = bruit(s.r, 7) * .11 + bruit(s.r, 3) * .035; r = np.hypot(X * .82 - .12 * (v % 3 - 1), Y) + b; q = r * n; i = np.floor(q).astype(int); f = q - i
    for j in range(max(0, i.min()), i.max() + 1): s.pose(np.where(i == j, np.minimum(f, 1 - f) / n, -1), [4, 1, 2, 0, 3][j % 5], .05, .5 + .5 * np.sin(f * 9 + j), .006)
def ecailles(s, n, v):
    q = 2.6 / n
    for l in range(-1, 2 * n + 2):
        cy = -1.25 + l * q * .55; ox = q / 2 * (l % 2); x = (X + ox + 9 * q) % q - q / 2; col = np.floor((X + ox + 9 * q) / q).astype(int); d0 = np.hypot(x, Y - cy); coul = (col + l * (v % 2 + 1) // 1) % 4 + 1
        for j in range(1, 5):
            m = np.where(coul == j, q * .56 - d0, -1); s.pose(m, j, .05, .25 + .75 * (np.sin(d0 / q * 32) * .5 + .5), .008)
            s.pose(np.where(coul == j, q * .2 - d0, -1), j % 4 + 1, .04)
def kaleido(s, n, v):
    a = np.abs((T + np.pi / n) % (2 * np.pi / n) - np.pi / n); x, y = R * np.cos(a), R * np.sin(a); g = s.r; p = g.random((11, 2)) * [1.35, .62] ; c = np.arange(11) % 4 + 1; g.shuffle(c)
    D = np.stack([np.hypot(x - q[0], y - q[1]) for q in p]); o = np.sort(D, 0); i = D.argmin(0); d = (o[1] - o[0]) / 2
    for j in range(11): s.pose(np.where(i == j, d, -1), c[j], .06, 1 - o[0] * 2.4, .009)
    dd, u = petales(n, .02, .34, 1); s.pose(dd, 4, .05, u); s.pose(disque(.08), 2, .05)
def rosace(s, n, v):
    s.pose(disque(1.06), 0, .05); 
    for k, (r0, r1, c, rot, m) in enumerate([(.66, 1.0, 1, 0, 2), (.66, 1.0, 2, np.pi / n / 2, 2), (.3, .68, 3, 0, 1), (.3, .62, 4, np.pi / n, 1)]):
        d, u = petales(n * m, r0, r1, 1.25, rot, .7); s.pose(d, c, .05, 1 - u * .8, .012)
    s.pose(perles(n, .83, .05, np.pi / n * .0), 3, .04); s.pose(disque(.3), 1, .06, R * 3); d, u = petales(n, .04, .29, 1.1); s.pose(d, 2, .04, u); s.pose(disque(.07), 4, .05)
def parterre(s, n, v):
    """Des fleurs de toutes les tailles, les petites dessous."""
    global R, T
    R0, T0 = R, T; g = s.r; P = []
    for q in range(4000):
        r = [.56, .44, .34, .24][min(3, len(P) // 3)]; x, y = g.uniform(-1.15, 1.15), g.uniform(-.98, .98)
        if all(np.hypot(x - a, y - b) > (r + c) * .86 for a, b, c in P): P.append((x, y, r))
        if len(P) >= 9 + n: break
    for k, (x, y, r) in enumerate(P[::-1]):
        R = np.hypot(X - x, Y - y); T = np.arctan2(Y - y, X - x) + k; c = k % 4 + 1; m = 5 + (k + v) % 4
        d, u = petales(m, r * .1, r * 1.05, 1.5, np.pi / m, .75); s.pose(d, c, r * .16, 1 - u * .75)
        d, u = petales(m, r * .1, r * .95, 1.4, 0, .75); s.pose(d, c, r * .16, 1.1 - u * .7)
        d, u = petales(m, r * .08, r * .5, 1.2, 0, .8); s.pose(d, c % 4 + 1, r * .1, u)
        s.pose(disque(r * .17), 4 if c % 4 != 3 else 2, r * .12)
    R, T = R0, T0
def etoile(s, n, v):
    for r, c, rot in [(1.25, 1, 0), (1.0, 2, .5), (.78, 3, 0), (.55, 4, .5), (.34, 1, 0)]:
        a = np.abs((T + rot * 2 * np.pi / n) % (2 * np.pi / n) - np.pi / n); d = (r * .62 + (r * .38) * (a / (np.pi / n)) ** 1.0 - R) * .8
        s.pose(d, c, .08, .25 + .75 * ((T + rot * 2 * np.pi / n) % (np.pi / n) / (np.pi / n)), .01)
    d, u = petales(n, .02, .2, 1); s.pose(d, 3, .04, u)

F = dict(mandala=mandala, dentelle=dentelle, spirale=spirale, tournesol=tournesol, agate=agate, ecailles=ecailles, kaleido=kaleido, rosace=rosace, parterre=parterre, etoile=etoile)
NOM = dict(mandala='Mandala', dentelle='Dentelle', spirale='Spirale', tournesol='Perles en spirale', agate='Agate', ecailles='Écailles', kaleido='Kaléidoscope', rosace='Rosace', parterre='Parterre', etoile='Étoile')
SUF = dict(licorne='licorne', galaxie='galaxie', lagon='du lagon', bonbon='bonbon', fleurs='en fleurs', couchant='du couchant', aurore='d’aurore', pourpre='pourpre', foret='des fées', royal='royale')
N = dict(mandala=[8, 10, 12, 6], dentelle=[10, 12, 14, 8], spirale=[8, 4, 6, 12], tournesol=[5, 8, 3, 13], agate=[7, 6, 8, 7], ecailles=[5, 6, 4, 5], kaleido=[6, 8, 5, 10], rosace=[8, 6, 10, 12], parterre=[5, 3, 8, 6], etoile=[8, 6, 10, 12])
gen, pal = list(F), list(PAL)
LISTE = [(gen[i % 10], pal[(i * 3 + [0, 4, 7, 1][i // 10]) % 10], N[gen[i % 10]][i // 10], i) for i in range(40)]

def main():
    ici = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'jeux'); out = []; ims = []
    os.makedirs(ici + '/img/sable', exist_ok=True)
    for g, p, n, i in LISTE:
        s = Toile(p, 100 + i); F[g](s, n, i // 10); im, fam = s.rendu()
        # carte de jeu : zones simplifiées, miettes retirées, numéros resserrés
        S = np.stack([nd.gaussian_filter((fam == c).astype(float), 3.2) for c in range(5)]); L = S.argmax(0)
        for c in range(5):
            l, k = nd.label(L == c); sz = nd.sum(L == c, l, range(1, k + 1)) if k else []
            for q, a in enumerate(sz):
                if a < 170: S[c][l == q + 1] = -1
        L = S.argmax(0); part = np.bincount(L.ravel(), minlength=5) / L.size
        while (part[part > 0] < .04).any():
            c = np.where(part > 0, part, 9).argmin(); S[c] = -2; L = S.argmax(0); part = np.bincount(L.ravel(), minlength=5) / L.size
        ids = [c for c in range(5) if part[c] > 0]; M = np.searchsorted(ids, L); cols = ['#%02x%02x%02x' % tuple(int(v) for v in s.c[c]) for c in ids]
        k = 'm%d' % i; Image.fromarray(im).save(f'{ici}/img/sable/{k}.webp', quality=86, method=6); v = M.ravel(); d = ''; a = 0
        while a < len(v):
            b = a
            while b < len(v) and v[b] == v[a] and b - a < 640: b += 1
            d += A[v[a] * 10 + (b - a - 1) // 64] + A[(b - a - 1) % 64]; a = b
        out.append(dict(k=k, n=NOM[g] + ' ' + SUF[p], p=cols, d=d))
        if len(sys.argv) > 1: ims.append(np.vstack([im, np.array([hx(c) for c in cols])[M].astype('uint8')]))
    open(ici + '/sable-motifs.js', 'w').write('// Généré par tools/build-sable-motifs.py, ne pas modifier à la main.\nself.MOTIFS=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(len(out), 'motifs', len(json.dumps(out)) // 1024, 'Ko')
    if ims: Image.fromarray(np.vstack([np.hstack(ims[r:r + 10]) for r in range(0, len(ims), 10)])).save(sys.argv[1])
if __name__ == '__main__': main()
