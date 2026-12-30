"""Margin doodles: Miku and Gumi as somebody drew them in the corner of the board."""
from chalk import *
from people import INK, SKIN

L = '#1c1a18'


def guest(who, flap=0, arm=0):
    mk = who == 'miku'
    k = Chalk(100, 100, 5)
    k.push(('translate', 50, 46), ('scale', 1.32, 1.32))
    f = flap * 1.8
    hair, sh, hi = ('#42cfc6', '#1f8f92', '#b6f7ee') if mk else ('#7ed957', '#3f9a33', '#d9ffba')
    ln = dict(w=1.2, p=1.1, wob=.3)
    if mk:  # twin tails down to the knees
        for s in (-1, 1):
            t = [(s * 9, -17), (s * 19, -18 - f), (s * 27, -4), (s * 28, 14 + f), (s * 24 + f, 28), (s * 20, 15), (s * 17, 0), (s * 11, -9)]
            m = k.fill(S(t, True), hair, p=1.1, hatch=1.3)
            k.fill(S([(s * 24, -8), (s * 28, 14 + f), (s * 24 + f, 28), (s * 21, 10)], True), sh, p=.9, clip=m)
            k.stroke(S([(s * 14, -14), (s * 21, -8), (s * 23, 6)]), hi, w=1.4, clip=m); k.stroke(S(t, True), L, **ln)
    for s in (-1, 1):
        a, b = (s * 3, 16), (s * 4, 27 + f * s * .6)
        k.stroke(P([a, b], False), L, w=5.4, wob=.2); k.stroke(P([a, b], False), '#2b2f38' if mk else SKIN, w=3.5, wob=.2, p=1.1)
        if not mk:
            k.stroke(P([(b[0], b[1] - 4), b], False), '#fff3d8', w=4.4, wob=.2, p=1.1)
    sk = [(-6, 9), (6, 9), (10.5 + f, 19), (3.6, 17.6), (0, 19), (-3.6, 17.6), (-10.5 - f, 19)]
    k.fill(P(sk), '#2f3646' if mk else '#ff9a3c', p=1.1); k.stroke(P([sk[2], sk[3], sk[4], sk[5], sk[6]], False), hair if mk else '#fff3d8', w=1.6, p=1.1); k.stroke(P(sk), L, **ln)
    for s in (-1, 1):
        up = arm and s == (1 if mk else -1)
        pts = [(s * 6, 6), (s * 13, 0), (s * 17, -9)] if up else [(s * 6, 6), (s * 11, 11 + f * .4), (s * 13, 15 - f)]
        k.stroke(S(pts), L, w=6.2, wob=.2); k.stroke(S(pts), '#3a4252' if mk else '#ff9a3c', w=4.3, wob=.2, p=1.1)
        k.fill(E(*pts[2], 2.3), SKIN, p=1.2, wob=.2); k.stroke(E(*pts[2], 2.3), L, w=.9)
    to = [(-6.5, 3), (6.5, 3), (7, 12), (-7, 12)]
    k.fill(P(to), '#b9c6cf' if mk else '#ff9a3c', p=1.15); k.stroke(P(to), L, **ln)
    k.fill(P([(-1.7, 4), (1.7, 4), (2.3, 11), (0, 13), (-2.3, 11)]), hair if mk else '#fff3d8', p=1.2, wob=.2)
    hx, hy = 0, -9
    bk = ([(-13, -8), (-12, 4), (-6, 7), (6, 7), (12, 4), (13, -8), (0, -14)] if mk else [(-13.5, -8), (-14.5, 4), (-16, 10 + f * .4), (-8, 9), (0, 8), (8, 9), (16, 10 - f * .4), (14.5, 4), (13.5, -8), (0, -15)])
    k.fill(S([(x, y + hy + 2) for x, y in bk], True), sh, p=1.1); k.stroke(S([(x, y + hy + 2) for x, y in bk], True), L, **ln)
    fc = [(-11.5, hy - 5), (-11, hy + 3), (-6.5, hy + 9), (0, hy + 11), (6.5, hy + 9), (11, hy + 3), (11.5, hy - 5), (0, hy - 12)]
    k.fill(S(fc, True), SKIN, p=1.15); k.stroke(S(fc, True), '#8a4a35', w=.8)
    for s in (-1, 1):
        ex, ey = s * 5.2, hy + 2.6
        k.fill(E(ex, ey, 2.7, 3.9), '#fdfbf4', p=1.3, wob=.1); k.fill(E(ex, ey + .2, 2.2, 3.5), '#14696e' if mk else '#2f7a24', p=1.3, wob=.1)
        k.fill(E(ex, ey + 1.6, 1.7, 1.8), hair, p=1.3, wob=.1); k.fill(E(ex - .8, ey - 1.4, .95, 1.1), '#ffffff', p=1.4, wob=0)
        k.stroke(S([(ex - 3, ey - 2.4), (ex, ey - 4.4), (ex + 3, ey - 2.6)]), INK, w=1.5, p=1.2, wob=.1); k.fill(E(s * 7.8, hy + 6, 2, 1.1), '#f27f74', p=.9, wob=.3)
    k.fill(S([(-2.4, hy + 6.4), (0, hy + 7), (2.4, hy + 6.4), (0, hy + 10)], True), '#8c2f2c', p=1.3, wob=.1)
    fr = ([(-13.5, 0), (-12, -13), (0, -18), (12, -13), (13.5, 0), (11.5, 7), (10, -2), (6.5, 0), (4, -6), (0, 0), (-4, -6), (-6.5, 0), (-10, -2), (-11.5, 7)] if mk else
          [(-14, 0), (-12.5, -13), (0, -18), (12.5, -13), (14, 0), (12.6, 9), (10, -1), (7, 1), (1, -7), (-3, -1), (-6, -4), (-9, 1), (-12.6, 9)])
    m = k.fill(S([(x, y + hy) for x, y in fr], True, .7), hair, p=1.15, hatch=1.2)
    k.stroke(S([(-8, hy - 10), (-1, hy - 12.6), (7, hy - 10.4)]), hi, w=1.7, clip=m); k.stroke(S([(x, y + hy) for x, y in fr], True, .7), L, w=1.1, p=1.1, wob=.3)
    if mk:
        for s in (-1, 1):
            k.fill(R(s * 11.5 - 2.6, hy - 11, 5.2, 7, 1.4), '#23262e', p=1.2, wob=.2); k.stroke(R(s * 11.5 - 2.6, hy - 11, 5.2, 7, 1.4), '#ff5d8a', w=1.3, p=1.2, wob=.2)
    else:  # red goggles pushed up on her head
        k.stroke(S([(-12.4, hy - 9), (0, hy - 13.6), (12.4, hy - 9)]), L, w=3.6)
        for s in (-1, 1):
            k.fill(E(s * 5, hy - 12.6, 4.8, 3.6), '#e8413c', p=1.2, wob=.2); k.fill(E(s * 5, hy - 12.6, 3, 2), '#ffd9c8', p=1.2, wob=.1); k.stroke(E(s * 5, hy - 12.6, 4.8, 3.6), L, w=1.1)
    k.halo(1.8)
    return k.image()
