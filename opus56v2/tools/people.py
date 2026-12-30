"""Rin and Len: dialogue portraits and in-game sprites, same faces and palette."""
from chalk import *

INK = '#1b1512'
SKIN, SKIN_S, SKIN_L = '#fcdcc2', '#eaa585', '#fff0e0'
HAIR, HAIR_S, HAIR_D, HAIR_L = '#ffd24a', '#eb9d2c', '#b8651c', '#fff3b0'
BLUE, BLUE_D, BLUE_L = '#2f93c9', '#174a78', '#9be8f5'


def mir(pts, cx):
    return [(2 * cx - x, y) for x, y in pts]


def eye(k, x, y, s, w=30, h=33, look=(0, 0), mood='calm', lash=3.4):
    """s = +1 for the eye on the viewer's right (outer corner to the right)"""
    lid = {'calm': 0.0, 'sad': 0.10, 'angry': 0.12, 'soft': 0.06, 'smile': 0}[mood]
    if mood == 'smile':  # happy closed arc
        k.stroke(S([(x - w * .5, y + 4), (x - w * .1, y - 6), (x + w * .5, y + 3)] if s > 0 else
                   [(x - w * .5, y + 3), (x + w * .1, y - 6), (x + w * .5, y + 4)]), INK, w=lash)
        return
    top = y - h * (.5 - lid)
    # sclera
    scl = [(x - s * w * .42, y - h * .10), (x - s * w * .2, top + 3), (x + s * w * .22, top + 2),
           (x + s * w * .48, y - h * .12), (x + s * w * .36, y + h * .34), (x, y + h * .47), (x - s * w * .32, y + h * .33)]
    m = k.fill(S(scl, True), '#fdfbf4', p=1.1, wob=.3)
    k.fill(S([(x - s * w * .42, y - h * .10), (x - s * w * .2, top + 2), (x + s * w * .22, top + 1), (x + s * w * .48, y - h * .12),
              (x + s * w * .2, y - h * .2), (x - s * w * .2, y - h * .2)], True), '#a9bcd6', p=.8, wob=.3, clip=m)
    ix, iy = x + look[0], y + 1 + look[1]
    k.fill(E(ix, iy, w * .36, h * .46), BLUE_D, p=1.1, wob=.3, clip=m)
    k.fill(E(ix, iy + h * .10, w * .31, h * .34), BLUE, p=1.1, wob=.3, clip=m)
    k.fill(E(ix, iy + h * .22, w * .23, h * .2), BLUE_L, p=1.0, wob=.3, clip=m)
    k.fill(E(ix, iy - h * .02, w * .13, h * .2), '#0d2338', p=1.2, wob=.2, clip=m)
    k.fill(E(ix - w * .13, iy - h * .17, w * .12, h * .12), '#ffffff', p=1.3, wob=.1)
    k.fill(E(ix + w * .14, iy + h * .2, w * .06, h * .06), '#ffffff', p=1.3, wob=.1)
    # upper lash: a tapered wedge with a flick at the outer corner
    dy = {'angry': 4, 'sad': -3}.get(mood, 0)
    up = [(x - s * w * .52, y - h * .06 + dy * .6), (x - s * w * .24, top + 1), (x + s * w * .2, top - 1.5),
          (x + s * w * .56, y - h * .16), (x + s * w * .74, y - h * .20 - dy * .3),
          (x + s * w * .52, y - h * .02), (x + s * w * .2, top + lash), (x - s * w * .22, top + lash + .4)]
    k.fill(S(up, True), INK, p=1.2, wob=.3)
    k.stroke(S([(x + s * w * .5, y + h * .1), (x + s * w * .34, y + h * .38), (x + s * w * .06, y + h * .48)]), '#6b3a2a', w=1.2, alpha=.8)
    k.stroke(S([(x - s * w * .3, top - 4.5), (x + s * w * .14, top - 6.5), (x + s * w * .5, top - 1)]), '#a8603f', w=1.1, alpha=.7)


def brow(k, x, y, s, mood, w=24):
    a, b = {'calm': (0, 0), 'sad': (-6, 4), 'angry': (7, -4), 'soft': (-3, 2), 'smile': (-3, 0)}[mood]
    k.stroke(S([(x - s * w * .5, y + a), (x, y - 3 + (a + b) * .2), (x + s * w * .5, y + b)]), '#7a3f12', w=3.0, p=1.1)


def brows(k, cx, cy, mood):
    for s in (-1, 1):
        brow(k, cx + s * 24, cy - 21, s, mood)


def mouth(k, x, y, kind):
    if kind == 'flat':
        k.stroke(S([(x - 7, y), (x, y + 1), (x + 7, y - .5)]), '#8c3b30', w=1.9)
    elif kind == 'frown':
        k.stroke(S([(x - 8, y + 3), (x, y - 1.5), (x + 8, y + 3)]), '#8c3b30', w=2)
    elif kind == 'smile':
        k.stroke(S([(x - 10, y - 2), (x, y + 4), (x + 10, y - 2)]), '#8c3b30', w=2)
    elif kind in ('open', 'grin', 'shout'):
        w, h = {'open': (7, 9), 'grin': (12, 11), 'shout': (11, 15)}[kind]
        m = k.fill(S([(x - w, y - 2), (x, y - (0 if kind == 'grin' else 4)), (x + w, y - 2), (x + w * .6, y + h * .7), (x, y + h), (x - w * .6, y + h * .7)], True), '#7a2226', p=1.2, wob=.3)
        k.fill(E(x, y + h * .85, w * .7, h * .4), '#f08a80', p=1, wob=.3, clip=m)
        if kind == 'grin':
            k.fill(R(x - w, y - 3, 2 * w, 4), '#fff8ec', p=1.1, wob=.2, clip=m)


def face(k, cx, cy, mood, mth, look=(0, 0), blush=1.0):
    pts = [(cx - 47, cy - 30), (cx - 46, cy + 8), (cx - 37, cy + 32), (cx - 16, cy + 50), (cx, cy + 56),
           (cx + 16, cy + 50), (cx + 37, cy + 32), (cx + 46, cy + 8), (cx + 47, cy - 30), (cx, cy - 58)]
    m = k.fill(S(pts, True), SKIN, p=1.0, wob=.5, hatch=.9)
    k.fill(S([(cx - 50, cy - 40), (cx + 50, cy - 40), (cx + 49, cy - 12), (cx + 20, cy - 20), (cx, cy - 15), (cx - 22, cy - 21), (cx - 49, cy - 10)], True), SKIN_S, p=.72, hatch=.8, clip=m)
    k.fill(S([(cx + 48, cy - 10), (cx + 38, cy + 32), (cx + 14, cy + 53), (cx + 30, cy + 26), (cx + 40, cy)], True), SKIN_S, p=.55, hatch=.8, clip=m)
    k.stroke(S(pts[1:8]), '#8a4a35', w=1.7)
    for s in (-1, 1):
        k.fill(E(cx + s * 31, cy + 21, 10, 5.5), '#f27f74', p=.62 * blush, hatch=-.8, wob=1.2, clip=m)
        for i in range(3):
            k.stroke(P([(cx + s * 31 - 5 + i * 4, cy + 23), (cx + s * 31 - 2 + i * 4, cy + 18)], False), '#e2574f', w=1.0, alpha=.7 * blush)
        eye(k, cx + s * 23, cy + 3, s, look=look, mood=mood)
    k.stroke(P([(cx - 1, cy + 19), (cx + 1.5, cy + 21.5)], False), '#c06a4c', w=1.8)
    mouth(k, cx, cy + 34, mth)


def lock(k, pts, shade=None, line=True, col=HAIR, light=None):
    """one hair clump: base fill, shaded side, highlight strokes, dark outline"""
    m = k.fill(S(pts, True), col, p=1.0, wob=.6, hatch=1.2)
    if shade:
        k.fill(S(shade, True), HAIR_S, p=.85, wob=.8, hatch=1.4, clip=m)
    if light:
        for l in light:
            k.stroke(S(l), HAIR_L, w=2.6, p=.8, clip=m)
    if line:
        k.stroke(S(pts, True), '#7a4316', w=1.6)
    return m


def headset(k, cx, cy, col='#f4efe2', acc='#ff8a3c'):
    for s in (-1, 1):
        k.fill(R(cx + s * 53 - 8, cy - 6, 16, 32, 7), '#2b2f38', p=1.1)
        k.fill(R(cx + s * 56 - 5, cy - 2, 10, 24, 5), col, p=1.05)
        k.fill(R(cx + s * 57 - 2.4, cy + 3, 5, 14, 2), acc, p=1.1)


def rin_portrait(mood='calm', mth='flat', look=(0, 0)):
    k = Chalk(270, 330)
    cx, cy = 135, 150
    # back hair: chin-length bob that flicks outward
    back = [(cx, cy - 76), (cx + 40, cy - 66), (cx + 64, cy - 30), (cx + 67, cy + 14), (cx + 70, cy + 46), (cx + 88, cy + 62),
            (cx + 62, cy + 66), (cx + 58, cy + 80), (cx + 40, cy + 70), (cx, cy + 62), (cx - 40, cy + 70), (cx - 58, cy + 80),
            (cx - 62, cy + 66), (cx - 88, cy + 62), (cx - 70, cy + 46), (cx - 67, cy + 14), (cx - 64, cy - 30), (cx - 40, cy - 66)]
    k.fill(S(back, True), HAIR_S, p=1.0, hatch=1.4)
    k.fill(S([(cx - 46, cy + 10), (cx + 46, cy + 10), (cx + 52, cy + 74), (cx, cy + 66), (cx - 52, cy + 74)], True), HAIR_D, p=.95, hatch=1.4)
    k.stroke(S(back, True), '#6b3710', w=1.8)
    # neck, dark sailor uniform
    k.fill(P([(cx - 15, cy + 44), (cx + 15, cy + 44), (cx + 30, cy + 92), (cx, cy + 132), (cx - 30, cy + 92)]), SKIN_S, p=1.0, hatch=.7)
    k.fill(P([(cx - 14, cy + 60), (cx + 14, cy + 60), (cx + 24, cy + 92), (cx, cy + 128), (cx - 24, cy + 92)]), SKIN, p=.85, hatch=.7)
    body = [(cx - 22, cy + 82), (cx - 62, cy + 98), (cx - 86, cy + 122), (cx - 98, cy + 182), (cx + 98, cy + 182), (cx + 86, cy + 122), (cx + 62, cy + 98), (cx + 22, cy + 82), (cx, cy + 118)]
    mb = k.fill(P(body), '#39466f', p=1.0, hatch=.6)
    k.fill(P([(cx + 40, cy + 100), (cx + 88, cy + 122), (cx + 98, cy + 182), (cx + 62, cy + 182)]), '#222b4a', p=.9, hatch=.6, clip=mb)
    k.stroke(S([(cx - 66, cy + 136), (cx - 60, cy + 160), (cx - 62, cy + 182)]), '#1a2038', w=2)
    k.stroke(S([(cx + 66, cy + 136), (cx + 60, cy + 160), (cx + 62, cy + 182)]), '#1a2038', w=2)
    for s in (-1, 1):
        col = [(cx + s * 17, cy + 78), (cx + s * 52, cy + 92), (cx + s * 66, cy + 126), (cx + s * 30, cy + 140), (cx, cy + 128)]
        k.fill(P(col), '#4d5f94', p=1.0, hatch=.5)
        k.stroke(P([(cx + s * 24, cy + 88), (cx + s * 48, cy + 97), (cx + s * 59, cy + 122), (cx + s * 29, cy + 133), (cx + s * 6, cy + 124)], False), '#f6f2e6', w=2.0)
        k.stroke(P(col), '#141a30', w=1.6)
    # scarf
    for s in (-1, 1):
        t = [(cx + s * 3, cy + 128), (cx + s * 20, cy + 134), (cx + s * 34, cy + 176), (cx + s * 12, cy + 168)]
        k.fill(S(t, True), '#f2643d', p=1.0, hatch=1)
        k.stroke(S(t, True), '#7a2415', w=1.5)
    k.fill(E(cx, cy + 130, 10, 8), '#ff8553', p=1.1)
    k.stroke(E(cx, cy + 130, 10, 8), '#7a2415', w=1.6)
    face(k, cx, cy, mood, mth, look)
    # bangs: centre clumps, then long side locks with hair clips
    for pts, sh, li in [
        ([(cx - 4, cy - 74), (cx - 34, cy - 62), (cx - 54, cy - 26), (cx - 52, cy + 4), (cx - 40, cy - 14), (cx - 32, cy - 8), (cx - 22, cy - 26), (cx - 6, cy - 44)],
         [(cx - 54, cy - 20), (cx - 52, cy + 4), (cx - 40, cy - 14), (cx - 32, cy - 8), (cx - 28, cy - 24), (cx - 44, cy - 30)], [[(cx - 40, cy - 48), (cx - 24, cy - 58), (cx - 10, cy - 62)]]),
        ([(cx + 4, cy - 74), (cx + 36, cy - 62), (cx + 55, cy - 26), (cx + 53, cy + 6), (cx + 42, cy - 12), (cx + 30, cy - 16), (cx + 20, cy - 30), (cx + 4, cy - 46)],
         [(cx + 55, cy - 20), (cx + 53, cy + 6), (cx + 42, cy - 12), (cx + 30, cy - 16), (cx + 28, cy - 30), (cx + 44, cy - 32)], [[(cx + 40, cy - 48), (cx + 26, cy - 58), (cx + 12, cy - 62)]]),
        ([(cx - 24, cy - 72), (cx + 18, cy - 74), (cx + 26, cy - 40), (cx + 14, cy - 14), (cx + 6, cy - 26), (cx - 4, cy - 9), (cx - 14, cy - 24), (cx - 26, cy - 14), (cx - 30, cy - 40)],
         [(cx - 28, cy - 28), (cx - 26, cy - 14), (cx - 14, cy - 24), (cx - 4, cy - 9), (cx + 6, cy - 26), (cx + 14, cy - 14), (cx + 20, cy - 30), (cx, cy - 34)],
         [[(cx - 22, cy - 52), (cx - 4, cy - 56), (cx + 16, cy - 52)], [(cx - 14, cy - 44), (cx + 6, cy - 47)]]),
    ]:
        lock(k, pts, sh, light=li)
    for s in (-1, 1):
        side = [(cx + s * 44, cy - 50), (cx + s * 60, cy - 28), (cx + s * 62, cy + 14), (cx + s * 60, cy + 44), (cx + s * 74, cy + 60), (cx + s * 52, cy + 58), (cx + s * 44, cy + 34), (cx + s * 48, cy)]
        lock(k, side, [(cx + s * 58, cy + 10), (cx + s * 60, cy + 44), (cx + s * 74, cy + 60), (cx + s * 52, cy + 58), (cx + s * 50, cy + 30)], light=[[(cx + s * 52, cy - 22), (cx + s * 54, cy + 4)]])
        for i, (dx, dy) in enumerate([(33, -27), (39, -19)]):
            a, b = (cx + s * (dx - 7), cy + dy - 4), (cx + s * (dx + 9), cy + dy + 3)
            k.stroke(P([a, b], False), '#5b3a1c', w=5.4)
            k.stroke(P([a, b], False), '#fffdf4', w=3.4, p=1.2)
    brows(k, cx, cy, mood)
    headset(k, cx, cy)
    k.stroke(S([(cx - 56, cy - 6), (cx - 50, cy - 48), (cx, cy - 80), (cx + 50, cy - 48), (cx + 56, cy - 6)]), '#2b2f38', w=5.6)
    k.stroke(S([(cx - 56, cy - 6), (cx - 50, cy - 48), (cx, cy - 80), (cx + 50, cy - 48), (cx + 56, cy - 6)]), '#f4efe2', w=3)
    # the big white bow
    for s in (-1, 1):
        loop = [(cx + s * 4, cy - 82), (cx + s * 16, cy - 118), (cx + s * 48, cy - 142), (cx + s * 70, cy - 126), (cx + s * 62, cy - 96), (cx + s * 32, cy - 78)]
        m = k.fill(S(loop, True), '#fdfaf0', p=1.1, hatch=.6)
        k.fill(S([(cx + s * 8, cy - 80), (cx + s * 36, cy - 96), (cx + s * 66, cy - 112), (cx + s * 62, cy - 94), (cx + s * 32, cy - 76)], True), '#a9bccb', p=.75, hatch=.6, clip=m)
        k.stroke(S([(cx + s * 12, cy - 88), (cx + s * 28, cy - 108), (cx + s * 46, cy - 122)]), '#8799a8', w=1.5)
        k.stroke(S(loop, True), '#33424a', w=1.8)
    k.fill(E(cx, cy - 82, 11, 9), '#fdfaf0', p=1.15)
    k.stroke(E(cx, cy - 82, 11, 9), '#33424a', w=1.8)
    k.halo(2.4)
    return k.image()


def len_portrait(mood='calm', mth='smile', look=(0, 0)):
    k = Chalk(270, 330)
    cx, cy = 135, 150
    # ponytail peeking out behind, back hair
    lock(k, [(cx + 30, cy - 66), (cx + 64, cy - 92), (cx + 92, cy - 88), (cx + 78, cy - 78), (cx + 96, cy - 62), (cx + 74, cy - 62), (cx + 78, cy - 44), (cx + 52, cy - 50)],
         [(cx + 50, cy - 60), (cx + 74, cy - 62), (cx + 78, cy - 44), (cx + 52, cy - 50)])
    k.stroke(S([(cx + 38, cy - 70), (cx + 46, cy - 60), (cx + 50, cy - 50)]), '#2b2f38', w=5)
    back = [(cx, cy - 78), (cx + 42, cy - 68), (cx + 64, cy - 32), (cx + 62, cy + 6), (cx + 76, cy + 26), (cx + 58, cy + 28), (cx + 60, cy + 50), (cx + 40, cy + 40),
            (cx, cy + 40), (cx - 40, cy + 40), (cx - 60, cy + 50), (cx - 58, cy + 28), (cx - 76, cy + 26), (cx - 62, cy + 6), (cx - 64, cy - 32), (cx - 42, cy - 68)]
    k.fill(S(back, True), HAIR_S, p=1.0, hatch=1.4)
    k.stroke(S(back, True), '#6b3710', w=1.8)
    k.fill(P([(cx - 16, cy + 40), (cx + 16, cy + 40), (cx + 30, cy + 92), (cx, cy + 132), (cx - 30, cy + 92)]), SKIN_S, p=1.0, hatch=.7)
    k.fill(P([(cx - 15, cy + 62), (cx + 15, cy + 62), (cx + 24, cy + 92), (cx, cy + 128), (cx - 24, cy + 92)]), SKIN, p=.85, hatch=.7)
    # white sailor shirt, black collar with yellow trim, yellow tie
    body = [(cx - 24, cy + 82), (cx - 68, cy + 97), (cx - 94, cy + 122), (cx - 104, cy + 182), (cx + 104, cy + 182), (cx + 94, cy + 122), (cx + 68, cy + 97), (cx + 24, cy + 82), (cx, cy + 118)]
    mb = k.fill(P(body), '#f7f3e8', p=1.05, hatch=.6)
    k.fill(P([(cx + 44, cy + 98), (cx + 94, cy + 122), (cx + 104, cy + 182), (cx + 64, cy + 182)]), '#a7b9c4', p=.8, hatch=.6, clip=mb)
    k.fill(P([(cx - 104, cy + 182), (cx - 94, cy + 122), (cx - 84, cy + 130), (cx - 86, cy + 182)]), '#a7b9c4', p=.7, hatch=.6, clip=mb)
    k.stroke(S([(cx - 70, cy + 138), (cx - 63, cy + 160), (cx - 66, cy + 182)]), '#5c6b74', w=2)
    k.stroke(S([(cx + 70, cy + 138), (cx + 63, cy + 160), (cx + 66, cy + 182)]), '#5c6b74', w=2)
    k.stroke(P(body, False), '#33424a', w=1.6)
    for s in (-1, 1):
        col = [(cx + s * 18, cy + 76), (cx + s * 56, cy + 91), (cx + s * 70, cy + 126), (cx + s * 32, cy + 142), (cx, cy + 128)]
        k.fill(P(col), '#2f3646', p=1.0, hatch=.5)
        k.stroke(P([(cx + s * 25, cy + 87), (cx + s * 52, cy + 97), (cx + s * 63, cy + 122), (cx + s * 31, cy + 134), (cx + s * 6, cy + 124)], False), '#ffd24a', w=2.2)
        k.stroke(P(col), '#11151d', w=1.6)
    tie = [(cx - 9, cy + 130), (cx + 9, cy + 130), (cx + 15, cy + 172), (cx, cy + 186), (cx - 15, cy + 172)]
    k.fill(P(tie), '#ffd24a', p=1.05, hatch=1)
    k.stroke(P(tie), '#7a4316', w=1.6)
    k.fill(P([(cx - 11, cy + 118), (cx + 11, cy + 118), (cx + 8, cy + 134), (cx - 8, cy + 134)]), '#ffe07a', p=1.1)
    k.stroke(P([(cx - 11, cy + 118), (cx + 11, cy + 118), (cx + 8, cy + 134), (cx - 8, cy + 134)]), '#7a4316', w=1.6)
    face(k, cx, cy, mood, mth, look, blush=.7)
    # spiky, side-swept fringe
    for pts, sh, li in [
        ([(cx + 10, cy - 78), (cx + 40, cy - 64), (cx + 58, cy - 30), (cx + 60, cy + 8), (cx + 50, cy - 8), (cx + 44, cy + 2), (cx + 36, cy - 18), (cx + 22, cy - 30), (cx + 8, cy - 50)],
         [(cx + 58, cy - 20), (cx + 60, cy + 8), (cx + 50, cy - 8), (cx + 44, cy + 2), (cx + 36, cy - 18), (cx + 44, cy - 30)], [[(cx + 22, cy - 58), (cx + 40, cy - 46), (cx + 48, cy - 32)]]),
        ([(cx + 6, cy - 80), (cx - 30, cy - 70), (cx - 56, cy - 36), (cx - 62, cy + 6), (cx - 50, cy - 8), (cx - 44, cy + 4), (cx - 38, cy - 16), (cx - 26, cy - 6), (cx - 22, cy - 28), (cx - 4, cy - 50)],
         [(cx - 57, cy - 20), (cx - 62, cy + 6), (cx - 50, cy - 8), (cx - 44, cy + 4), (cx - 38, cy - 16), (cx - 26, cy - 6), (cx - 26, cy - 24), (cx - 44, cy - 30)], [[(cx - 46, cy - 40), (cx - 32, cy - 56), (cx - 12, cy - 64)]]),
        ([(cx - 18, cy - 76), (cx + 26, cy - 70), (cx + 30, cy - 40), (cx + 20, cy - 12), (cx + 10, cy - 28), (cx - 2, cy - 5), (cx - 8, cy - 26), (cx - 20, cy - 16), (cx - 24, cy - 44)],
         [(cx - 22, cy - 30), (cx - 20, cy - 16), (cx - 8, cy - 26), (cx - 2, cy - 5), (cx + 10, cy - 28), (cx + 20, cy - 12), (cx + 26, cy - 32), (cx + 2, cy - 36)],
         [[(cx - 16, cy - 56), (cx + 4, cy - 58), (cx + 20, cy - 52)], [(cx - 8, cy - 47), (cx + 10, cy - 48)]]),
        ([(cx - 10, cy - 76), (cx - 16, cy - 98), (cx + 2, cy - 86), (cx + 16, cy - 100), (cx + 20, cy - 76)], None, None),
    ]:
        lock(k, pts, sh, light=li)
    brows(k, cx, cy, mood)
    headset(k, cx, cy, acc='#ffd24a')
    k.stroke(S([(cx - 56, cy - 6), (cx - 52, cy - 46), (cx, cy - 82), (cx + 52, cy - 46), (cx + 56, cy - 6)]), '#2b2f38', w=6)
    k.stroke(S([(cx - 56, cy - 6), (cx - 52, cy - 46), (cx, cy - 82), (cx + 52, cy - 46), (cx + 56, cy - 6)]), '#565d6c', w=2.6)
    k.stroke(S([(cx - 55, cy + 24), (cx - 44, cy + 42), (cx - 22, cy + 45)]), '#2b2f38', w=2.6)
    k.fill(E(cx - 20, cy + 45, 4.5, 3.4), '#ffd24a', p=1.1)
    k.halo(2.4)
    return k.image()


# -- in-game sprites -----------------------------------------------------------
def chibi(who, lean=0, arm=0, flap=0, sc=1.0, mood='calm', size=(60, 70), ss=6, extra=None, cy=None):
    """who: 'len' | 'rin'. Same hair, bow/ponytail, headset and uniform as the portraits."""
    rin = who == 'rin'
    k = Chalk(int(size[0] * sc), int(size[1] * sc), ss)
    k.push(('scale', sc, sc), ('translate', size[0] / 2, size[1] / 2 - 2 if cy is None else cy), ('rotate', lean * .16))
    ln = dict(w=1.15, p=1.1, wob=.3)
    L = '#2a1a12'
    fl = 1.5 * flap
    hx, hy = lean * 1.2, -9
    if extra:
        extra(k, 'back')
    if not rin:  # ponytail
        pt = [(hx + 7, hy - 11), (hx + 16, hy - 18 + fl), (hx + 24, hy - 15 + fl), (hx + 19, hy - 12), (hx + 25, hy - 8 + fl), (hx + 17, hy - 8), (hx + 11, hy - 6)]
        k.fill(S(pt, True), HAIR, p=1.1, wob=.4); k.stroke(S(pt, True), L, **ln)
        k.stroke(P([(hx + 9, hy - 12), (hx + 12, hy - 7)], False), '#2b2f38', w=2.2)
    # legs, trailing with the lean
    for s in (-1, 1):
        a, b = (s * 3, 17), (s * 4 - lean * 3, 26 + fl * s)
        k.stroke(P([a, b], False), L, w=5.2, wob=.2); k.stroke(P([a, b], False), SKIN if not rin else '#2b3458', w=3.4, wob=.2, p=1.1)
        k.stroke(P([(b[0], b[1] - 1), (b[0], b[1] + 1.4)], False), '#23262e', w=5, wob=.2, p=1.2)
    # lower body
    if rin:
        sk = [(-6, 9), (6, 9), (11 - lean * 2 + fl, 20), (4, 18.5), (0, 20), (-4, 18.5), (-11 - lean * 2 - fl, 20)]
        k.fill(P(sk), '#39466f', p=1.1); k.stroke(P(sk), L, **ln)
    else:
        sk = [(-6, 10), (6, 10), (7.5, 19), (.6, 19), (0, 16), (-.6, 19), (-7.5, 19)]
        k.fill(P(sk), '#2f3646', p=1.1); k.stroke(P(sk), L, **ln)
    # arms
    shirt = '#4d5f94' if rin else '#f7f3e8'
    for s in (-1, 1):
        if arm and s == 1:
            pts = [(6, 6), (13, 0 - arm * 3), (17, -5 - arm * 6)]
        else:
            pts = [(s * 6, 6), (s * 11 - lean, 11 + fl * .4), (s * 13 - lean * 2, 15 - fl)]
        k.stroke(S(pts), L, w=6, wob=.2); k.stroke(S(pts), shirt, w=4.2, wob=.2, p=1.1)
        k.fill(E(*pts[2], 2.2), SKIN, p=1.2, wob=.2); k.stroke(E(*pts[2], 2.2), L, w=.9)
    # torso, collar, tie / scarf
    to = [(-6.5, 3), (6.5, 3), (7, 12), (-7, 12)]
    k.fill(P(to), shirt, p=1.15); k.stroke(P(to), L, **ln)
    co = [(-7.5, 2.4), (7.5, 2.4), (6, 7), (0, 9), (-6, 7)]
    k.fill(P(co), '#39466f' if rin else '#2f3646', p=1.2); k.stroke(P(co[2:] + co[:1], False), '#f6f2e6' if rin else HAIR, w=.9, p=1.2)
    if rin:
        for s in (-1, 1):
            k.fill(P([(0, 7), (s * 5, 13.4), (s * 1.4, 13)]), '#f2643d', p=1.2, wob=.3)
        k.fill(E(0, 7.6, 2.1), '#ff8553', p=1.2, wob=.2)
    else:
        k.fill(P([(-1.8, 6.4), (1.8, 6.4), (2.7, 13), (0, 15), (-2.7, 13)]), HAIR, p=1.2, wob=.3); k.stroke(P([(-1.8, 6.4), (1.8, 6.4), (2.7, 13), (0, 15), (-2.7, 13)]), L, w=.8)
    # back hair
    bk = ([(-13, -9), (-14, 2), (-18, 9 + fl * .5), (-10, 9), (0, 7), (10, 9), (18, 9 - fl * .5), (14, 2), (13, -9), (0, -16)] if rin else
          [(-13, -9), (-13, 1), (-17, 5 + fl * .4), (-9, 7), (0, 5), (9, 7), (17, 5 - fl * .4), (13, 1), (13, -9), (0, -16)])
    bk = [(x + hx, y + hy + 4) for x, y in bk]
    k.fill(S(bk, True), HAIR_S, p=1.1, hatch=1.3); k.stroke(S(bk, True), L, **ln)
    # face
    fc = [(hx - 11.5, hy - 5), (hx - 11, hy + 3), (hx - 6.5, hy + 9), (hx, hy + 11), (hx + 6.5, hy + 9), (hx + 11, hy + 3), (hx + 11.5, hy - 5), (hx, hy - 12)]
    k.fill(S(fc, True), SKIN, p=1.15); k.stroke(S(fc, True), '#8a4a35', w=.8)
    for s in (-1, 1):
        ex, ey = hx + s * 5.2 + lean * .8, hy + 2.6
        if mood == 'hurt':
            k.stroke(P([(ex - s * 2.4, ey - 2.4), (ex + s * 1.6, ey), (ex - s * 2.4, ey + 2.4)], False), L, w=1.3, p=1.2)
        else:
            k.fill(E(ex, ey, 2.7, 3.9), '#fdfbf4', p=1.3, wob=.1)
            k.fill(E(ex, ey + .2, 2.2, 3.5), BLUE_D, p=1.3, wob=.1)
            k.fill(E(ex, ey + 1.6, 1.7, 1.8), '#4db8e0', p=1.3, wob=.1)
            k.fill(E(ex - .8, ey - 1.4, .95, 1.1), '#ffffff', p=1.4, wob=0)
            k.stroke(S([(ex - 3, ey - 2.4), (ex, ey - 4.4), (ex + 3, ey - 2.6)]), INK, w=1.5, p=1.2, wob=.1)
        k.fill(E(hx + s * 7.8, hy + 6, 2, 1.1), '#f27f74', p=.9, wob=.3)
    mo = {'calm': [(-1.6, 7.3), (0, 7.9), (1.6, 7.3)], 'sad': [(-1.8, 8.2), (0, 7.2), (1.8, 8.2)]}.get(mood)
    if mo:
        k.stroke(S([(hx + x + lean * .8, hy + y) for x, y in mo]), '#8c3b30', w=1.0, p=1.2)
    else:
        k.fill(E(hx + lean * .8, hy + 7.8, 2, 1.9), '#8c2f2c', p=1.3, wob=.1)
    # fringe
    fr = ([(-13.5, -2), (-12, -13), (0, -18), (12, -13), (13.5, -2), (15, 8), (10.5, 5), (10, -3), (6, -1), (3, -6), (-.5, -1.2), (-4, -6), (-7, -1.4), (-10, -4), (-10.5, 5), (-15, 8)] if rin else
          [(-14, 2), (-12.5, -12), (-3, -18), (-4, -22), (1, -19), (5, -22), (5, -17), (12, -12), (14, 2), (10.5, -2), (9, 1), (6, -5), (3, -7), (0, -.6), (-3, -6), (-6, -1), (-8, -4), (-10.5, 1)])
    fr = [(x + hx, y + hy) for x, y in fr]
    m = k.fill(S(fr, True, .7), HAIR, p=1.15, hatch=1.2)
    k.fill(S([(hx - 13, hy - 4), (hx + 13, hy - 4), (hx + 15, hy + 8), (hx - 15, hy + 8)], True), HAIR_S, p=.6, clip=m)
    k.stroke(S([(hx - 8, hy - 10), (hx - 1, hy - 12.6), (hx + 7, hy - 10.4)]), HAIR_L, w=1.7, clip=m, p=1.0)
    k.stroke(S(fr, True, .7), L, w=1.1, p=1.1, wob=.3)
    # headset
    bc = '#f4efe2' if rin else '#565d6c'
    k.stroke(S([(hx - 13.5, hy), (hx - 11.5, hy - 11), (hx, hy - 17.6), (hx + 11.5, hy - 11), (hx + 13.5, hy)]), '#23262e', w=2.2, wob=.2)
    k.stroke(S([(hx - 13.5, hy), (hx - 11.5, hy - 11), (hx, hy - 17.6), (hx + 11.5, hy - 11), (hx + 13.5, hy)]), bc, w=1.1, p=1.2, wob=.2)
    for s in (-1, 1):
        k.fill(R(hx + s * 13.6 - 2.3, hy - 2, 4.6, 7.6, 2), '#23262e', p=1.2, wob=.2)
        k.fill(R(hx + s * 14 - 1.2, hy - .4, 2.4, 4.4, 1.1), '#ff8a3c' if rin else HAIR, p=1.3, wob=.1)
    if rin:
        for s in (-1, 1):
            for dy in (0, 2.6):
                k.stroke(P([(hx + s * 6.5, hy - 7.4 + dy), (hx + s * 11, hy - 5.8 + dy)], False), '#fffdf4', w=1.3, p=1.3, wob=.1)
            lp = [(hx + s * .5, hy - 17), (hx + s * 5, hy - 28 - fl), (hx + s * 13, hy - 31 - fl), (hx + s * 17, hy - 25), (hx + s * 9, hy - 17)]
            mm = k.fill(S(lp, True), '#fdfaf0', p=1.2, wob=.4)
            k.fill(S([(hx + s * 3, hy - 17), (hx + s * 11, hy - 23), (hx + s * 17, hy - 24), (hx + s * 9, hy - 16)], True), '#a9bccb', p=.9, clip=mm)
            k.stroke(S(lp, True), '#33424a', w=1.1, p=1.1, wob=.3)
        k.fill(E(hx, hy - 17.4, 2.8, 2.2), '#fdfaf0', p=1.2, wob=.2); k.stroke(E(hx, hy - 17.4, 2.8, 2.2), '#33424a', w=1)
    if extra:
        extra(k, 'front')
    k.halo(1.6)
    return k.image()


def rin_chalk(arm):
    """the oversized stick of chalk she writes with"""
    def f(k, layer):
        if layer != 'front':
            return
        x, y = (17, -5 - arm * 6) if arm else (13, 14)
        a, b = ((x - 4, y + 7), (x + 7, y - 13)) if arm else ((x - 9, y + 4), (x + 9, y - 3))
        k.stroke(P([a, b], False), '#33424a', w=6.4, wob=.2)
        k.stroke(P([a, b], False), '#fffdf4', w=4.6, wob=.3, p=1.15)
        k.stroke(P([(a[0] + .8, a[1] + .4), (b[0] + .8, b[1] + .4)], False), '#b9c8cf', w=1.2, wob=.2)
        k.fill(E(x, y, 2.4), SKIN, p=1.2, wob=.2); k.stroke(E(x, y, 2.4), '#2a1a12', w=.9)
    return f


def len_frames():
    return [chibi('len', 0, 0, 0), chibi('len', 0, 0, 1), chibi('len', -1), chibi('len', 1), chibi('len', 0, 0, 0, mood='hurt')]


def rin_frames():
    f = lambda **a: chibi('rin', sc=1.55, size=(68, 78), cy=45, ss=5, **a)
    return [f(flap=0, mood='sad', extra=rin_chalk(0)), f(flap=1, mood='sad', extra=rin_chalk(0)),
            f(arm=1, mood='shout', extra=rin_chalk(1)), f(arm=1, flap=1, lean=.6, mood='shout', extra=rin_chalk(1)),
            f(flap=1, mood='hurt', extra=rin_chalk(0))]


if __name__ == '__main__':
    import sys
    sheet = Image.new('RGBA', (270 * 4, 330), '#1d3a33')
    for i, im in enumerate([len_portrait('calm', 'smile'), len_portrait('sad', 'open'), rin_portrait('sad', 'frown', (0, 1)), rin_portrait('angry', 'shout')]):
        sheet.alpha_composite(im, (i * 270, 0))
    s2 = Image.new('RGBA', (540, 130), '#1d3a33')
    x = 0
    for im in len_frames():
        s2.alpha_composite(im, (x, 10)); x += im.width - 10
    for im in rin_frames():
        if x + im.width < 560: s2.alpha_composite(im, (x, 2)); x += im.width - 26
    s2 = s2.resize((1080, 260), 0)
    out = Image.new('RGBA', (1080, 590)); out.paste(sheet, (0, 0)); out.paste(s2, (0, 330))
    out.save(sys.argv[1])
