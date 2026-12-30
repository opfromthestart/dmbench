"""Regenerates ../assets and the frame tables between the ART markers in ../index.html.

Only needed if you want to change the art: the game itself has no build step.
    python3 make_art.py
"""
import json
import os
import re
from chalk import *
import props as p
from people import len_frames, rin_frames, len_portrait, rin_portrait
from guests import guest
import boards

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'assets')
os.makedirs(OUT, exist_ok=True)
sp = {}
for i, im in enumerate(len_frames()): sp[f'len{i}'] = im
for i, im in enumerate(rin_frames()): sp[f'rin{i}'] = im
for w in ('miku', 'gumi'):
    sp[w + '0'], sp[w + '1'], sp[w + '2'] = guest(w), guest(w, 1), guest(w, 1, 1)
for n in ('plane', 'calc', 'ruler', 'setsq', 'pencil', 'sharpener', 'hinge', 'bell', 'protractor', 'pidude', 'ball', 'redpen', 'tangerine', 'leek', 'carrot', 'star', 'eraser', 'beam', 'lane', 'option'):
    sp[n] = getattr(p, n)()
sp['rollerF'], sp['rollerS'] = p.roller_front(), p.roller_side()
sp['leg0'], sp['leg1'] = p.leg(0), p.leg(1)
for i, s in enumerate(('0', '12', '39')): sp[f'sheet{i}'] = p.sheet(s)
for c in range(6):
    sp[f'dot{c}'] = p.b_round(c, 5.6); sp[f'orb{c}'] = p.b_round(c, 9)
    sp[f'stick{c}'], sp[f'needle{c}'], sp[f'petal{c}'] = p.b_stick(c), p.b_needle(c), p.b_petal(c)
    sp[f'tri{c}'], sp[f'block{c}'], sp[f'note{c}'], sp[f'slice{c}'] = p.b_tri(c), p.b_block(c), p.b_note(c), p.b_slice(c)
    sp[f'x{c}'], sp[f'plus{c}'], sp[f'dash{c}'] = p.b_op(c, 'x'), p.b_op(c, '+'), p.b_op(c, '-')
for d in range(10): sp[f'n{d}'] = p.b_round([5, 3, 2, 4, 0, 1, 3, 2, 0, 4][d], 9.5, str(d))
for n, c, r in (('8', 0, 16), ('4', 1, 13), ('2', 2, 10), ('1', 3, 8), ('0', 0, 16)): sp['big' + n] = p.b_round(c, r, n)
sp['stamp'], sp['hanamaru'] = p.hanamaru(30, 2.4), p.hanamaru(150, 7)
sp['markX'], sp['markO'] = p.mark('x'), p.mark('o', 72)
for i in range(3): sp[f'puff{i}'] = p.puff(i)
sp['shot0'], sp['shot1'] = p.shot(0), p.shot(1)
sp['logo'], sp['desks'] = boards.logo(), boards.desks()

# shelf packing, tallest first
W, x, y, rh, fr = 1024, 0, 0, 0, {}
items = sorted(sp.items(), key=lambda t: -t[1].height)
for n, im in items:
    if x + im.width > W: x, y, rh = 0, y + rh + 2, 0
    fr[n] = [x, y, im.width, im.height]; x += im.width + 2; rh = max(rh, im.height)
at = Image.new('RGBA', (W, y + rh))
for n, im in items: at.paste(im, fr[n][:2])
at.save(os.path.join(OUT, 'sprites.png'), optimize=True)

# handwriting: one white atlas, tinted at load time
SIZES = {10: 1.35, 13: 1.7, 18: 2.4, 30: 4.2}
font, x, y, rh, cells = {}, 0, 0, 0, []
for h, w in SIZES.items():
    font[h] = {}
    for ch in G:
        gw = int(G[ch][0] * h / 10 + 8)
        gh = int(h * 1.45 + 8)
        if x + gw > 1024: x, y, rh = 0, y + rh, 0
        cells.append((h, w, ch, x, y, gw, gh)); font[h][ch] = [x, y, gw, round((G[ch][0] + 1.6) * h / 10, 1)]
        x += gw; rh = max(rh, gh)
    x, y, rh = 0, y + rh, 0
fa = Image.new('RGBA', (1024, y))
for h, w, ch, cx, cy, gw, gh in cells:
    k = Chalk(gw, gh, 5)
    k.stroke(text_path(ch, 4, 4, h), '#ffffff', w=w, p=1.05, wob=.35)
    fa.paste(k.image(), (cx, cy))
fa.save(os.path.join(OUT, 'font.png'), optimize=True)

L = [len_portrait('calm', 'smile'), len_portrait('sad', 'open'), len_portrait('angry', 'shout'), len_portrait('soft', 'grin')]
R_ = [rin_portrait('sad', 'flat', (0, 2)), rin_portrait('angry', 'shout'), rin_portrait('sad', 'frown', (-3, 0)), rin_portrait('angry', 'grin'), rin_portrait('soft', 'smile')]
for n, fs in (('len', L), ('rin', R_)):
    o = Image.new('RGBA', (270 * len(fs), 330))
    for i, im in enumerate(fs): o.paste(im, (270 * i, 0))
    o.save(os.path.join(OUT, f'{n}.webp'), quality=90, method=6)
boards.slate().save(os.path.join(OUT, 'board.webp'), quality=82, method=6)
for n in ('scrawl', 'light', 'bg_exam', 'bg_rose', 'bg_road'):
    getattr(boards, n)().save(os.path.join(OUT, n + '.webp'), quality=82, method=6)

js = '/*ART*/const FR=' + json.dumps(fr, separators=(',', ':')) + ';\nconst FONT=' + json.dumps(font, separators=(',', ':')) + ';/*ART-END*/'
html = os.path.join(HERE, '..', 'index.html')
if os.path.exists(html):
    s = open(html).read()
    s2 = re.sub(r'/\*ART\*/.*?/\*ART-END\*/', lambda m: js, s, flags=re.S)
    if s2 != s: open(html, 'w').write(s2)
print(len(sp), 'sprites', at.size, 'font', fa.size)
