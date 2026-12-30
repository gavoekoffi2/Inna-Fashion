"""Places the people photographed outdoors on the sand studio ground chosen for the maison.

Usage: python tools/studio.py <private media folder> <masks folder>
Only the background changes: the pixels of the people are never redrawn.
"""
import json, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image

G, M = Path(sys.argv[1]), Path(sys.argv[2]); OUT = Path('media/photo'); T = Path('media/tailles.json')
W, H = 1050, 1400
yy, xx = np.mgrid[0:H, 0:W].astype('float32')
d = np.clip(np.hypot((xx / W - .5) * 1.05, (yy / H - .42) * .95) / .72, 0, 1)[..., None] ** 1.5
FOND = np.array([233, 214, 196], 'float32') * (1 - d) + np.array([196, 172, 150], 'float32') * d
FOND = FOND * (1 - .05 * np.clip((yy / H - .84) / .16, 0, 1)[..., None])

def propre(a):  # keep the main bodies, drop crumbs of background
    b = (a > .45).astype('uint8'); n, lab, st, _ = cv2.connectedComponentsWithStats(b, connectivity=8)
    ok = np.zeros(n, bool); g = st[1:, 4].max(); ok[1:] = st[1:, 4] > g * .2
    z = cv2.dilate((ok[lab]).astype('uint8'), np.ones((9, 9))); return a * z

def calmer(im):  # one phone picture has burning reds: bring skin back towards brown, leave the dress alone
    l = cv2.cvtColor((im / 255).astype('float32'), cv2.COLOR_RGB2LAB); r = np.clip((l[..., 1] - 12) / 22, 0, 1) * np.clip((l[..., 2] + 4) / 14, 0, 1)
    l[..., 1] *= 1 - .52 * r; l[..., 2] = l[..., 2] * (1 - .10 * r) + 3 * r; return np.clip(cv2.cvtColor(l, cv2.COLOR_LAB2RGB), 0, 1) * 255

def studio(nom, src, alpha):
    im = np.asarray(Image.open(src).convert('RGB')).astype('float32'); im = calmer(im) if nom == '40' else im; a = np.asarray(Image.open(alpha).convert('L')).astype('float32') / 255
    if a.shape != im.shape[:2]: im = cv2.resize(im, a.shape[::-1], interpolation=cv2.INTER_AREA)
    a = propre(np.clip((a - .10) / .82, 0, 1)); sur = a > .97
    # fringe: colour of the nearest certain pixel, so no trace of the old background stays on the edges
    _, lab = cv2.distanceTransformWithLabels((~sur).astype('uint8'), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.nonzero(sur); table = np.zeros((lab.max() + 1, 3), 'float32'); table[lab[ys, xs]] = im[ys, xs]
    t = np.clip((a - .5) / .47, 0, 1)[..., None]; im = im * t + table[lab] * (1 - t)
    ys, xs = np.nonzero(a > .5); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    coupe = y1 >= a.shape[0] - 6; hh, ww = y1 - y0, x1 - x0
    k = min((H * (.90 if coupe else .85)) / hh, W * .84 / ww, 1.9); im, a = im[y0:y1, x0:x1], a[y0:y1, x0:x1]
    nw, nh = round(ww * k), round(hh * k); q = cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC
    im, a = cv2.resize(im * a[..., None], (nw, nh), interpolation=q), np.clip(cv2.resize(a, (nw, nh), interpolation=q), 0, 1)
    X, Y = (W - nw) // 2, H - nh if coupe else round(H * .945) - nh; o = FOND.copy()
    if nom == '1':  # a painted digit of the old wall, beside the dress: erase it along the slope of the veil, with a soft edge
        gy, gx = np.mgrid[0:nh, 0:nw]; gy, gx = gy + Y, gx + X; bord = np.interp(gy, [900, 1060, 1110, 1180], [747, 751, 752, 759])
        f = np.where((gy >= 900) & (gy < 1180) & (gx < 880), 1 - np.clip((gx - bord) / 3, 0, 1), 1).astype('float32'); a = a * f; im = im * f[..., None]
    if not coupe:  # contact shadow under the feet, then a long soft one
        pied = np.zeros((H, W), 'float32'); bas = a[-max(6, nh // 40):].max(0); pied[min(H - 1, Y + nh - 5), X:X + nw] = bas
        s = cv2.GaussianBlur(pied, (0, 0), sigmaX=16, sigmaY=6); s = s / (s.max() + 1e-6) * .42; l = cv2.GaussianBlur(pied, (0, 0), sigmaX=70, sigmaY=20); l = l / (l.max() + 1e-6) * .20
        o = o * (1 - np.clip(s + l, 0, .55)[..., None] * np.array([.75, .86, .95], 'float32'))
    z = o[Y:Y + nh, X:X + nw]; z[:] = np.clip(im[:z.shape[0]], 0, 255) + z * (1 - a[:z.shape[0], :, None])
    o += np.random.default_rng(3).normal(0, 1.1, (H, W, 1)); r = Image.fromarray(np.clip(o, 0, 255).astype('uint8'))
    r.save(OUT / f's{nom}.webp', quality=84, method=6); r.resize((480, 640), Image.LANCZOS).save(OUT / f's{nom}-p.webp', quality=78, method=6)
    tailles[f'photo/s{nom}'] = [W, H]; print(nom, 'coupe en bas' if coupe else 'en pied', round(k, 2))

tailles = json.loads(T.read_text())
if not sys.argv[3:]:
    c = Image.open('media/coupe/lagon.webp').convert('RGBA'); q = np.asarray(c).astype('float32')
    if not (OUT / 's40.webp').exists() or '--lagon' in sys.argv: q = np.dstack([calmer(q[..., :3]), q[..., 3]]); Image.fromarray(q.astype('uint8'), 'RGBA').save('media/coupe/lagon.webp', quality=88, method=6)
for n in [x for x in sys.argv[3:] if x[0] != '-'] or '1 2 4 5 6 8 11 13 14 15 16 18 19 20 40'.split(): studio(n, G / f'outils/grade{n}.jpg', M / f'm{n}.png')
if not sys.argv[3:] or '12' in sys.argv: studio('12', G / 'photos/p12.jpg', M / 'm12p.png')
T.write_text(json.dumps(tailles))
