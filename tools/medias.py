"""Builds the web media from the private, already graded photos. Output: media/ (never committed).

Usage: python tools/medias.py <private media folder> <extra masks folder>
"""
import sys, pathlib, json, subprocess
import numpy as np, cv2
from PIL import Image

G, M = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
OUT = pathlib.Path('media'); (OUT / 'coupe').mkdir(parents=True, exist_ok=True); (OUT / 'photo').mkdir(exist_ok=True); (OUT / 'film').mkdir(exist_ok=True)
rgb = lambda p: np.array(Image.open(p).convert('RGB'))
info = {}

def cut(name, img, alpha, height, erase=()):
    """Trim, clean the edge colour and save a transparent cut-out."""
    if alpha.shape != img.shape[:2]: alpha = cv2.resize(alpha, img.shape[1::-1], interpolation=cv2.INTER_AREA)
    a = alpha.astype('float32') / 255
    for x0, y0, x1, y1 in erase: a[y0:y1, x0:x1] = 0
    a = np.clip((a - .06) / .88, 0, 1)
    n, lab, st, _ = cv2.connectedComponentsWithStats((a > .4).astype('uint8'))      # drop stray specks
    keep = np.isin(lab, [i for i in range(1, n) if st[i, 4] > st[1:, 4].max() * .02])
    a *= cv2.dilate(keep.astype('uint8'), np.ones((9, 9))) > 0
    solid = (a > .97).astype('uint8')                                              # bleed solid colour under the soft edge
    fg = img.astype('float32') * solid[..., None]; w = solid.astype('float32')
    b, bw = cv2.GaussianBlur(fg, (0, 0), 3), cv2.GaussianBlur(w, (0, 0), 3)
    est = b / np.maximum(bw, 1e-3)[..., None]; mix = ((1 - solid) * np.clip(bw * 6, 0, 1))[..., None] * .8
    c = img * (1 - mix) + est * mix
    ys, xs = np.where(a > .05); p = 6
    y0, y1, x0, x1 = max(0, ys.min() - p), ys.max() + p, max(0, xs.min() - p), xs.max() + p
    o = Image.fromarray(np.dstack([np.clip(c, 0, 255), a * 255]).astype('uint8')[y0:y1, x0:x1], 'RGBA')
    if o.height > height: o = o.resize((round(o.width * height / o.height), height), Image.LANCZOS)
    o.save(OUT / 'coupe' / f'{name}.webp', quality=86, alpha_quality=92, method=6)
    info[name] = [o.width, o.height]; print('coupe', name, o.size, flush=True)

gr = lambda n: rgb(G / f'outils/grade{n}.jpg')
mk = lambda n: np.array(Image.open(M / f'm{n}.png').convert('L'))
al = lambda n: np.array(Image.open(G / f'photos/alpha{n}.png').convert('L'))
cut('vert-or', gr(21), al(21), 1280)
cut('vert-or-buste', gr(20), mk(20), 1129)
cut('bleu-royal', *(lambda i: (np.array(i.convert('RGB')), np.array(i)[..., 3]))(Image.open(G / 'outils/hero22.png').convert('RGBA')), 1500)
cut('feuillage', gr(10), al(10), 1700)
cut('ivoire', gr(13), mk(13), 1080)
cut('sac-vigne', gr(23), al(23), 1400)
cut('sac-bogolan', rgb(G / 'photos/p24.jpg'), al(24), 1300)
cut('epaule', gr(19), mk(19), 1700)
cut('terre-nuit', gr(11), mk(11), 1700)
cut('noir-or', gr(5), mk(5), 1080)
cut('complices', gr(2), mk(2), 1080)
cut('vert-graphique', gr(38), mk(38), 1164)
cut('lagon', gr(40), mk(40), 1121)
cut('cuivree', gr(8), mk(8), 1200)
g28, m28 = gr(28), mk(28)
h, w = m28.shape; m28 = m28.copy(); m28[int(h * .70):] = 0
Y, X = np.mgrid[0:h, 0:w]                                                         # the satin flower alone, without the hair
sat = cv2.cvtColor(g28, cv2.COLOR_RGB2HSV)[..., 1]; red = ((g28[..., 0].astype(int) - g28[..., 2]) > 40) & (g28[..., 0] > 110)
f = cv2.morphologyEx((red & (m28 > 100) & (X < w * .74)).astype('uint8') * 255, cv2.MORPH_CLOSE, np.ones((41, 41)))
f = cv2.GaussianBlur(cv2.morphologyEx(f, cv2.MORPH_OPEN, np.ones((25, 25))), (0, 0), 2)
cut('fleur-corail', g28, f, 700)

# ---- framed photos: studio prints, graded pictures, and safe crops ----
def photo(name, img, box=None, long=1500):
    im = Image.fromarray(img)
    if box: im = im.crop(box)
    im.thumbnail((long, long), Image.LANCZOS); im.save(OUT / 'photo' / f'{name}.webp', quality=82, method=6)
    t = im.copy(); t.thumbnail((640, 640), Image.LANCZOS); t.save(OUT / 'photo' / f'{name}-p.webp', quality=78, method=6)
    info['photo/' + name] = [im.width, im.height]; print('photo', name, im.size, flush=True)
for n in ('03', '10', '12', '21', '22', '23', '24', '38', '39'): photo('p' + n, rgb(G / f'photos/p{n}.jpg'))
for n in (1, 2, 4, 5, 8, 11, 13, 14, 15, 16, 18, 19, 20, 25, 26, 27, 28, 40): photo(f'g{n}', gr(n))
photo('creatrice', gr(41), (189, 0, 1040, 720))
photo('broderie', rgb(G / 'photos/p22.jpg'), (1310, 962, 1895, 1840))
photo('duo-fleuri', gr(6), (70, 235, 610, 830))                                    # children: the dresses only, no face
json.dump(info, open(OUT / 'tailles.json', 'w'), indent=0)
