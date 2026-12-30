"""One photo on stdin, JSON on stdout: the subject on the sand studio ground, and cut out for the 3D journey.

Only the background changes: the pixels of the people are never redrawn. When the subject fills or leaves the
frame, or the outline is doubtful, the answer is {"ok": false} and the site keeps the original photo.
Same recipe as tools/studio.py, which made the first photos of the maison.
"""
import base64, io, json, os, sys
import cv2, numpy as np, onnxruntime as rt
from PIL import Image, ImageOps

Image.MAX_IMAGE_PIXELS = 40_000_000
W, H = 1050, 1400

def masque(im):
    rt.disable_telemetry_events()
    o = rt.SessionOptions(); o.intra_op_num_threads = 1; o.inter_op_num_threads = 1; o.enable_cpu_mem_arena = False; o.enable_mem_pattern = False
    s = rt.InferenceSession(os.environ.get('MODELE', '/modele.onnx'), o, providers=['CPUExecutionProvider'])
    x = np.asarray(im.resize((1024, 1024), Image.LANCZOS)).astype('float32'); x = x / max(x.max(), 1e-6) - .5
    y = s.run(None, {s.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[0][0, 0]; y = (y - y.min()) / max(y.max() - y.min(), 1e-6)
    return np.asarray(Image.fromarray((y * 255).astype('uint8')).resize(im.size, Image.LANCZOS)).astype('float32') / 255

def propre(a):  # keep the main bodies, drop crumbs of background
    _, lab, st, _ = cv2.connectedComponentsWithStats((a > .45).astype('uint8'), connectivity=8)
    ok = np.zeros(len(st), bool); ok[1:] = st[1:, 4] > st[1:, 4].max(initial=0) * .2
    return a * cv2.dilate(ok[lab].astype('uint8'), np.ones((9, 9)))

def doute(a):  # why the original should stay, or an empty string
    p = a > .5; part = p.mean()
    if part < .04: return 'sujet introuvable'
    if part > .86: return 'gros plan'
    k = 600 / max(a.shape); q = cv2.resize(np.clip((a - .10) / .82, 0, 1), None, fx=k, fy=k, interpolation=cv2.INTER_AREA)  # soft patches, not the thin soft edge
    if cv2.morphologyEx(((q > .12) & (q < .88)).astype('uint8'), cv2.MORPH_OPEN, np.ones((5, 5))).sum() > (q > .5).sum() * .02: return 'contour incertain'
    if max(p[:, :3].any(1).mean(), p[:, -3:].any(1).mean()) > .16: return 'sujet coupe sur le cote'
    if p[:3].any(0).mean() > .10: return 'sujet coupe en haut'
    return ''

def b64(im, forme, **o): f = io.BytesIO(); im.save(f, forme, **o); return base64.b64encode(f.getvalue()).decode()

def studio(im, a):
    a = np.clip((a - .10) / .82, 0, 1); sur = a > .97
    # fringe: colour of the nearest certain pixel, so no trace of the old background stays on the edges
    _, lab = cv2.distanceTransformWithLabels((~sur).astype('uint8'), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.nonzero(sur); table = np.zeros((lab.max() + 1, 3), 'float32'); table[lab[ys, xs]] = im[ys, xs]
    t = np.clip((a - .5) / .47, 0, 1)[..., None]; im = im * t + table[lab] * (1 - t)
    ys, xs = np.nonzero(a > .5); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    bas = bool(y1 >= a.shape[0] - 6); im, a = im[y0:y1, x0:x1], a[y0:y1, x0:x1]; hh, ww = a.shape
    k = min((H * (.90 if bas else .85)) / hh, W * .84 / ww, 1.9); nw, nh = round(ww * k), round(hh * k); q = cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC
    c = np.clip(cv2.resize(a, (nw, nh), interpolation=q), 0, 1); f = np.clip(cv2.resize(im, (nw, nh), interpolation=q), 0, 255)
    yy, xx = np.mgrid[0:H, 0:W].astype('float32')
    d = np.clip(np.hypot((xx / W - .5) * 1.05, (yy / H - .42) * .95) / .72, 0, 1)[..., None] ** 1.5
    o = (np.array([233, 214, 196], 'float32') * (1 - d) + np.array([196, 172, 150], 'float32') * d) * (1 - .05 * np.clip((yy / H - .84) / .16, 0, 1)[..., None])
    X, Y = (W - nw) // 2, H - nh if bas else round(H * .945) - nh
    if not bas:  # contact shadow under the feet, then a long soft one
        p = np.zeros((H, W), 'float32'); p[min(H - 1, Y + nh - 5), X:X + nw] = c[-max(6, nh // 40):].max(0)
        s = cv2.GaussianBlur(p, (0, 0), sigmaX=16, sigmaY=6); l = cv2.GaussianBlur(p, (0, 0), sigmaX=70, sigmaY=20)
        o = o * (1 - np.clip(s / (s.max() + 1e-6) * .42 + l / (l.max() + 1e-6) * .20, 0, .55)[..., None] * np.array([.75, .86, .95], 'float32'))
    o[Y:Y + nh, X:X + nw] = f * c[..., None] + o[Y:Y + nh, X:X + nw] * (1 - c[..., None])
    o += np.random.default_rng(3).normal(0, 1.1, (H, W, 1)); fond = Image.fromarray(np.clip(o, 0, 255).astype('uint8'))
    seul = Image.fromarray(np.dstack([f, c * 255]).astype('uint8'), 'RGBA')
    return {'ok': True, 'ratio': round(nw / nh, 4), 'bas': bas, 'fond': b64(fond, 'JPEG', quality=88), 'mini': b64(fond.resize((480, 640), Image.LANCZOS), 'JPEG', quality=80), 'coupe': b64(seul, 'WEBP', quality=86, method=4)}

if __name__ == '__main__':
    im = ImageOps.exif_transpose(Image.open(sys.stdin.buffer)).convert('RGB'); im.thumbnail((1800, 1800), Image.LANCZOS)
    a = propre(masque(im)); r = doute(a)
    print(json.dumps({'ok': False, 'raison': r} if r else studio(np.asarray(im).astype('float32'), a)))
    print(r or 'ok', file=sys.stderr)
