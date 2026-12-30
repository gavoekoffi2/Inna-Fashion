"""Original score of the site, synthesised from scratch (no sample, no licence).

12/8, F major, 100 dotted beats/min. Five loopable stems, mixed live by site/js/son.js:
air (pad), kora, balafon, pas (bass, calabash, shaker) and cloche (gankogui, Ewe standard bell).
Every stem is periodic: reverb tails wrap around, so any offset loops without a click.
"""
import sys, subprocess, pathlib
import numpy as np
from scipy.signal import lfilter, butter, sosfilt, fftconvolve
from scipy.io import wavfile

SR = 44100
PULSE = 0.2                      # one eighth of the 12/8 bar
BAR = 12 * PULSE
BARS = 16
L = int(round(BARS * BAR * SR))
rng = np.random.default_rng(2027)
OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'media/son')
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# Two bars per chord: Fadd9, Dm9, Bbmaj9, C9sus, Am7, Dm9, Bbmaj9, C6
CH = [dict(b=41, n=[53, 57, 60, 67, 69, 72, 76, 79]), dict(b=38, n=[50, 57, 60, 64, 69, 72, 77, 81]),
      dict(b=46, n=[53, 58, 60, 65, 70, 74, 77, 81]), dict(b=36, n=[52, 55, 60, 65, 67, 72, 74, 79]),
      dict(b=45, n=[52, 57, 60, 64, 69, 72, 76, 79]), dict(b=38, n=[53, 57, 62, 64, 69, 74, 76, 81]),
      dict(b=34, n=[53, 58, 62, 65, 69, 74, 77, 82]), dict(b=36, n=[55, 60, 64, 67, 69, 72, 76, 81])]
chord = lambda bar: CH[(bar // 2) % 8]

def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, order=2):
    return sosfilt(butter(order, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, order=2):
    return sosfilt(butter(order, f, 'high', fs=SR, output='sos'), x)

class Stem:
    def __init__(self): self.a = np.zeros((2, L))
    def add(self, t, x, gain=1.0, pan=0.0):
        i = int(t * SR); th = (pan + 1) * np.pi / 4
        idx = (i + np.arange(len(x))) % L
        np.add.at(self.a[0], idx, x * gain * np.cos(th)); np.add.at(self.a[1], idx, x * gain * np.sin(th))

def room(t60=2.4, dark=3200, pre=0.018):
    n = int(SR * t60 * 1.15); t = np.arange(n) / SR; out = []
    for _ in range(2):
        w = rng.standard_normal(n)
        r = lp(w, dark) * np.exp(-6.9 * t / t60) + 0.35 * hp(w, dark) * np.exp(-6.9 * t / (t60 * 0.42))
        r *= 1 - np.exp(-t / 0.012)
        for k in range(9):
            d = int(SR * (0.009 + 0.0085 * k + rng.random() * 0.006)); r[d] += (2.6 - k * 0.24) * rng.choice([-1, 1])
        out.append(np.concatenate([np.zeros(int(pre * SR)), r]))
    r = np.stack(out); return r / np.sqrt((r ** 2).sum(1, keepdims=True))
HALL, PLATE = room(3.2, 2600, .026), room(1.7, 4200)

def wet(a, ir, mix):          # circular convolution keeps the loop seamless
    F = np.fft.rfft(a, axis=1) * np.fft.rfft(np.stack([np.bincount(np.arange(ir.shape[1]) % L, c, L) for c in ir]), axis=1)
    return a * (1 - mix * 0.45) + np.fft.irfft(F, L, axis=1) * mix

# ---------- instruments ----------
_t = np.arange(int(.12 * SR)) / SR
BODY = sum(g * np.sin(2 * np.pi * f * _t + p) * np.exp(-_t / d) for f, g, d, p in
           [(118, .8, .030, 0), (196, 1., .024, .7), (305, .7, .018, 1.3), (472, .5, .012, 2.1), (810, .3, .008, .4), (1430, .2, .005, 1.9)])
BODY = np.concatenate([[1.0], BODY / np.abs(BODY).sum() * 1.6])

def pluck(m, vel=.8, dur=2.4, bright=.5, decay=1.0, pos=.17):
    f = hz(m); n = int(dur * SR); P = SR / f
    b = np.clip((.5 - .32 * bright - .06 * vel) * (150 / f) ** 1.15, .004, .5)   # string damping
    N = int(P - b); fr = P - b - N
    g = 10 ** (-3 / (f * (1.1 + 1.9 * decay) * (220 / f) ** .12 + 1e-9))   # t60 falls with pitch
    w = np.convolve([1 - b, b], [1 - fr, fr]) * g
    e = np.zeros(n); k = max(8, int(P)); ex = rng.uniform(-1, 1, k)
    ex = lp(np.concatenate([ex, np.zeros(32)]), min(17000, 1500 + 6500 * vel * (0.5 + bright)), 1)[:k]
    e[:k] = ex - ex.mean(); d = max(1, int(P * pos)); e[d:] -= .85 * e[:-d].copy()
    a = np.zeros(N + 3); a[0] = 1; a[N:N + 3] -= w
    y = lfilter([1], a, e)
    y = fftconvolve(y, BODY)[:n]
    nail = bp(rng.standard_normal(int(.012 * SR)), 1800, 6000) * np.exp(-np.arange(int(.012 * SR)) / (.0025 * SR))
    y[:len(nail)] += nail * .10 * vel
    y *= np.minimum(1, np.arange(n) / 24); y[-900:] *= np.linspace(1, 0, 900)
    return y / (np.abs(y).max() + 1e-9) * vel

def bala(m, vel=.7):
    f = hz(m); n = int(.95 * SR); t = np.arange(n) / SR; T = .34 * (300 / f) ** .5
    y = np.sin(2 * np.pi * f * t) * np.exp(-t / T) + .30 * vel * np.sin(2 * np.pi * f * 3.93 * t + .4) * np.exp(-t / (T * .28)) + .12 * vel * np.sin(2 * np.pi * f * 9.1 * t) * np.exp(-t / .018)
    buzz = bp(np.tanh(6 * y) - y, 900, 3800) * np.exp(-t / .11)       # calabash mirliton
    k = bp(rng.standard_normal(n), 500, 2600) * np.exp(-t / .006)
    y = y + .10 * buzz + .35 * k * vel
    y *= np.minimum(1, np.arange(n) / 30); y[-600:] *= np.linspace(1, 0, 600)
    return y * vel * .8

def swell(notes, dur, seedpan):
    n = int(dur * SR); t = np.arange(n) / SR; o = np.zeros((2, n))
    for q, m in enumerate(notes):
        for v in range(5):
            f = hz(m) * 2 ** (((v - 2) * 5.5 + rng.normal(0, 1)) / 1200); ph = rng.random() * 6.28
            vib = .0016 * np.sin(2 * np.pi * (4.4 + .3 * v) * t + ph)
            p = 2 * np.pi * f * (t + vib / 4.4) + ph
            x = sum(np.sin(h * p) * h ** -1.75 for h in range(1, 9) if h * f < 5200)
            pan = np.clip((v - 2) * .38 + seedpan * .2, -1, 1); th = (pan + 1) * np.pi / 4
            o[0] += x * np.cos(th); o[1] += x * np.sin(th)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.25
    return o * env / len(notes) / 5

def human(t, s=.006): return t + rng.normal(0, s)

# ---------- score ----------
def air():
    s = Stem()
    for c in range(8):
        d = 4 * BAR; o = swell([chord(c * 2)['b'] + 12] + chord(c * 2)['n'][1:5], d, (-1) ** c); i = int(((c * 2 - 1) * BAR) * SR)
        idx = (i + np.arange(o.shape[1])) % L; s.a[0][idx] += o[0]; s.a[1][idx] += o[1]
    br = np.stack([bp(rng.standard_normal(L), 380, 2100, 1) for _ in range(2)])       # breath of cloth
    e = .5 + .5 * np.sin(2 * np.pi * np.arange(L) / L * 4 - 1.2); s.a += br * e ** 2 * .012
    return wet(s.a, HALL, 1.1)

def kora():
    s = Stem()
    A = [(0, 0, .95), (2, 4, .55), (3, 5, .7), (4, 2, .42), (5, 6, .66), (6, 1, .8), (7, 4, .5), (8, 5, .64), (9, 3, .5), (10, 6, .6), (11, 4, .44)]
    B = [(0, 0, .95), (1, 3, .4), (2, 5, .6), (3, 6, .72), (5, 4, .52), (6, 1, .8), (7, 5, .52), (8, 7, .7), (9, 4, .46), (10, 5, .56), (11, 3, .42)]
    for bar in range(BARS):
        c = chord(bar)
        for p, k, v in (A if bar % 2 == 0 else B):
            if rng.random() < .07 and p not in (0, 6): continue
            m = c['n'][k]; s.add(human(bar * BAR + p * PULSE), pluck(m, v * rng.uniform(.88, 1.05), 2.6, .5, 1.0), .5, np.clip((m - 65) / 22, -.6, .6))
        s.add(human(bar * BAR), pluck(c['b'] + 12, .8, 3.0, .3, 1.25), .5, -.25)
    pent = [65, 67, 69, 72, 74, 77, 79, 81, 84, 86, 89]
    runs = {3: [10, 9, 8, 7, 8, 6, 5, 4], 7: [8, 7, 6, 7, 5, 4, 3, 2], 11: [9, 10, 8, 7, 6, 5, 6, 4], 15: [7, 8, 9, 8, 7, 6, 5, 3]}
    for bar, r in runs.items():
        for i, k in enumerate(r): s.add(human(bar * BAR + (3 + i) * PULSE, .004), pluck(pent[k], .72 - .03 * i, 2.2, .62, .9), .46, .28)
    # lyrical melody on the second half
    for bar, p, k, v in [(8, 0, 7, .8), (8, 5, 8, .66), (8, 9, 7, .6), (9, 0, 5, .74), (9, 6, 6, .6), (10, 0, 7, .8), (10, 3, 6, .6), (10, 6, 5, .7), (12, 0, 9, .82), (12, 5, 8, .66), (12, 9, 7, .62), (13, 0, 6, .74), (13, 6, 5, .62), (14, 0, 6, .76), (14, 6, 4, .66)]:
        s.add(human(bar * BAR + p * PULSE), pluck(pent[k], v, 3.0, .58, 1.2), .52, .2)
    return wet(s.a, PLATE, .5)

def balafon():
    s = Stem(); h1 = [0, 2, 3, 5, 6, 8, 9, 11]; h2 = [1, 4, 7, 10]
    for bar in range(BARS):
        n = chord(bar)['n']
        for i, p in enumerate(h1): s.add(human(bar * BAR + p * PULSE, .004), bala(n[[4, 6, 5, 4, 3, 5, 6, 5][i]], .74 if p in (0, 6) else .5), .5, -.34)
        for i, p in enumerate(h2): s.add(human(bar * BAR + p * PULSE, .004), bala(n[[2, 3, 2, 4][(i + bar) % 4]], .46), .46, .36)
        if bar % 4 == 3:
            for i in range(5): s.add(bar * BAR + (9.5 + i * .5) * PULSE, bala(n[3 + i % 4], .3 + .06 * i), .4, 0)
    return wet(s.a, PLATE, .42)

def pas():
    s = Stem(); n = int(.5 * SR); t = np.arange(n) / SR
    calebasse = (np.sin(2 * np.pi * (62 * t + 5.2 * (1 - np.exp(-t / .028)))) * np.exp(-t / .16) + .25 * lp(rng.standard_normal(n), 700) * np.exp(-t / .012)) * np.minimum(1, np.arange(n) / 40)
    tape = bp(rng.standard_normal(n), 900, 2600) * np.exp(-t / .028) + .5 * np.sin(2 * np.pi * 235 * t) * np.exp(-t / .05)
    for bar in range(BARS):
        c = chord(bar)
        for p, v in [(0, 1), (6, .72), (9, .42)]: s.add(human(bar * BAR + p * PULSE, .003), calebasse, .62 * v, 0)
        for p, v in [(3, .8), (8, .35), (9, .7), (11, .25)]: s.add(human(bar * BAR + p * PULSE, .004), tape, .16 * v, .22)
        for p in range(12):
            m = int(.075 * SR); e = np.arange(m) / m; g = hp(rng.standard_normal(m), 5200) * np.sin(np.pi * e) ** 1.6
            s.add(human(bar * BAR + p * PULSE, .003), g, (.052 if p % 3 == 0 else .030 if p % 3 == 2 else .017), -.3)
        for p, dn, v in [(0, 0, 1), (5, 7, .5), (6, 0, .8), (10, 12, .5)]:
            b = lp(pluck(c['b'] + dn, .9, 1.9, .12, 1.1, .3), 620); s.add(human(bar * BAR + p * PULSE, .004), b, .62 * v, 0)
    return wet(s.a, PLATE, .16)

def cloche():
    s = Stem(); n = int(.8 * SR); t = np.arange(n) / SR
    def fer(f, v): return sum(g * np.sin(2 * np.pi * f * r * t) * np.exp(-t / d) for r, g, d in [(1, 1, .2), (2.42, .5, .11), (3.9, .26, .06), (5.6, .14, .03)]) * v * np.minimum(1, np.arange(n) / 12)
    clap = lambda: sum(np.concatenate([np.zeros(int(d * SR)), bp(rng.standard_normal(int(.13 * SR)), 850, 3000) * np.exp(-np.arange(int(.13 * SR)) / (.022 * SR)), np.zeros(int((.03 - d) * SR) + 4)])[:int(.16 * SR)] for d in (0, .009, .019))
    for bar in range(BARS):
        for p in (0, 2, 4, 5, 7, 9, 11):                               # Ewe standard pattern
            s.add(human(bar * BAR + p * PULSE, .003), fer(523 if p == 0 else 784, .9 if p in (0, 7) else .6), .17, .42)
        for p in (3, 9): s.add(human(bar * BAR + p * PULSE, .006), clap(), .14, -.15)
    return wet(s.a, PLATE, .55)

OUT.mkdir(parents=True, exist_ok=True)
LEVEL = dict(air=-23, kora=-19.5, balafon=-22, pas=-19.5, cloche=-26)
mix = np.zeros((2, L))
for f in (air, kora, balafon, pas, cloche):
    x = f(); x = np.stack([hp(np.tile(c, 2), 32)[L:] for c in x])       # circular high-pass
    x *= 10 ** (LEVEL[f.__name__] / 20) / np.sqrt((x ** 2).mean())
    pk = np.abs(x).max(); x = np.tanh(x * 1.0) if pk > .9 else x; mix += x
    full = np.concatenate([x[:, -4410:], x, x[:, :8820]], 1)            # wrapped head and tail
    w = OUT / f'{f.__name__}.wav'; wavfile.write(w, SR, (np.clip(full, -1, 1).T * 32767).astype('int16'))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(w), '-c:a', 'libmp3lame', '-b:a', '80k', str(OUT / f'{f.__name__}.mp3')], check=True); w.unlink()
    print(f'{f.__name__:8} peak {pk:.2f}  rms {LEVEL[f.__name__]} dB', flush=True)
mix = mix / np.abs(mix).max() * .9
wavfile.write(OUT / 'ensemble.wav', SR, (np.tile(mix, 1).T * 32767).astype('int16'))
print('loop', L / SR, 's')
