"""Extracts the outlines of the giant standing letters from Ojuju (OFL), for the 3D scene."""
import json
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.basePen import decomposeQuadraticSegment
f = instantiateVariableFont(TTFont('node_modules/@fontsource-variable/ojuju/files/ojuju-latin-wght-normal.woff2'), {'wght': 760})
gs, cmap, upm = f.getGlyphSet(), f.getBestCmap(), f['head'].unitsPerEm
out = {}
for ch in 'GRÂCE':
    p = DecomposingRecordingPen(gs); gs[cmap[ord(ch)]].draw(p)
    seg = []
    for op, args in p.value:
        if op == 'qCurveTo': seg += [('qCurveTo', q) for q in decomposeQuadraticSegment(args)]
        else: seg.append((op, args))
    out[ch] = {'l': gs[cmap[ord(ch)]].width / upm, 'c': [[op[0], [round(v / upm, 4) for pt in args for v in pt]] for op, args in seg]}
out['cap'] = f['OS/2'].sCapHeight / upm
json.dump(out, open('site/data/lettres.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print({k: (v['l'], len(v['c'])) if isinstance(v, dict) else v for k, v in out.items()}, {o[0] for v in out.values() if isinstance(v, dict) for o in v['c']})
