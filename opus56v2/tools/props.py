"""Enemies, bullets, items, effects and the road roller, all drawn in chalk."""
from chalk import *
from people import INK, SKIN, HAIR, HAIR_S, HAIR_L

W = '#f7f3e6'
LINE = '#1c1a18'


def cute(k, x, y, s=1.0, mood=0, gap=5):
    """little doodle face so every object reads as a character"""
    for d in (-1, 1):
        if mood == 1:
            k.stroke(P([(x + d * (gap + 2) * s, y - 2.5 * s), (x + d * (gap - 2) * s, y - .5 * s)], False), LINE, w=1.3 * s, p=1.2, wob=.2)
        k.fill(E(x + d * gap * s, y + 1.2 * s, 1.5 * s, 2.1 * s), LINE, p=1.3, wob=.1)
        k.fill(E(x + d * gap * s - .4, y + .4 * s, .6 * s, .7 * s), '#ffffff', p=1.4, wob=0)
    k.stroke(S([(x - 2 * s, y + 4.4 * s), (x, y + (5.6 if mood == 0 else 3.8) * s), (x + 2 * s, y + 4.4 * s)]), LINE, w=1.2 * s, p=1.2, wob=.2)


def out(k, path, w=1.5):
    k.stroke(path, LINE, w=w, p=1.1, wob=.4)


def plane():
    k = Chalk(46, 38, 5)
    top, bot = [(43, 19), (4, 4), (13, 17)], [(43, 19), (13, 21), (6, 34)]
    k.fill(P(top), '#ffffff', p=1.15, hatch=.4); k.fill(P(bot), '#cfe0ea', p=1.1, hatch=.4)
    k.fill(P([(43, 19), (13, 17), (9, 24), (15, 22)]), '#8fa9bb', p=1.1)
    for i in range(3):
        k.stroke(P([(12 + i * 7, 9 + i * 2.6), (20 + i * 7, 14 + i * 1.6)], False), '#e2574f' if i == 1 else '#6a88a0', w=1, p=.9)
    out(k, P(top)); out(k, P(bot)); k.halo(1.8)
    return k.image()


def calc():
    k = Chalk(50, 58, 5)
    k.fill(R(4, 4, 42, 50, 6), '#6f8fd8', p=1.05, hatch=.7)
    k.fill(R(38, 6, 7, 46, 3), '#4460a8', p=.9)
    k.fill(R(9, 9, 32, 15, 3), '#cdeccb', p=1.15); out(k, R(9, 9, 32, 15, 3), 1.2)
    cute(k, 25, 14.5, 1.05)
    for r in range(3):
        for c in range(4):
            col = ['#ffd24a', '#f7f3e6', '#f7f3e6', '#ff8a6a'][c]
            k.fill(R(9 + c * 8.3, 28 + r * 8, 6.4, 5.8, 1.6), col, p=1.15, wob=.3)
    out(k, R(4, 4, 42, 50, 6), 1.8); k.halo(1.8)
    return k.image()


def ruler():
    k = Chalk(28, 96, 5)
    k.fill(R(4, 4, 20, 88, 2.5), '#f0b862', p=1.1, hatch=1.4)
    k.fill(R(19, 5, 4, 86), '#c98434', p=.9)
    for i in range(14):
        k.stroke(P([(5, 9 + i * 6), (10 if i % 2 else 13, 9 + i * 6)], False), LINE, w=1, p=1.1, wob=.2)
    cute(k, 15.5, 44, .95, 1, 4)
    out(k, R(4, 4, 20, 88, 2.5), 1.7); k.halo(1.8)
    return k.image()


def setsq():
    k = Chalk(68, 62, 5)
    o = [(34, 4), (64, 56), (4, 56)]
    k.lay(lambda c: (P(o)(c), c.fill()), '#74d6c9', p=1.0, hatch=.9, alpha=.95)
    k.fill(P([(34, 4), (64, 56), (54, 50), (34, 17)]), '#3b9c95', p=.9)
    k.fill(P([(34, 24), (47, 47), (21, 47)]), '#21433d', p=1.2)
    out(k, P([(34, 24), (47, 47), (21, 47)]), 1.2)
    for i in range(8):
        k.stroke(P([(10 + i * 6.4, 56), (10 + i * 6.4, 52.4)], False), LINE, w=1, wob=.2)
    k.fill(E(29.5, 39.6, 1.8, 2.4), W, p=1.3, wob=0); k.fill(E(38.5, 39.6, 1.8, 2.4), W, p=1.3, wob=0)
    k.stroke(P([(31.5, 44), (36.5, 44)], False), W, w=1.1)
    out(k, P(o), 1.9); k.halo(1.8)
    return k.image()


def pencil():
    k = Chalk(26, 84, 5)
    k.fill(R(5, 4, 16, 9, 3), '#ff8fa3', p=1.1); k.fill(R(5, 12, 16, 6), '#c9ced2', p=1.1)
    k.fill(R(5, 18, 5.4, 44), '#ffe07a', p=1.1); k.fill(R(10.4, 18, 5.4, 44), '#ffc93c', p=1.1); k.fill(R(15.8, 18, 5.2, 44), '#d98f22', p=1.05)
    k.fill(P([(5, 62), (21, 62), (13, 81)]), '#f6d9b0', p=1.1); k.fill(P([(10.4, 74.5), (15.6, 74.5), (13, 81)]), '#2a2c33', p=1.3)
    cute(k, 13, 32, .95, 1, 3.6)
    out(k, P([(5, 7), (5, 62), (13, 81), (21, 62), (21, 7)], False), 1.6); out(k, R(5, 4, 16, 9, 3), 1.4); out(k, P([(5, 18), (21, 18)], False), 1.1); out(k, P([(5, 62), (21, 62)], False), 1)
    k.halo(1.8)
    return k.image()


def sharpener():
    k = Chalk(54, 44, 5)
    b = [(8, 8), (46, 8), (50, 24), (46, 38), (8, 38), (4, 24)]
    k.fill(P(b), '#ff7d6b', p=1.1, hatch=.5); k.fill(P([(8, 28), (49, 28), (46, 38), (8, 38)]), '#b9433b', p=.95)
    k.fill(P([(14, 12), (40, 12), (36, 20), (18, 20)]), '#dfe6ea', p=1.15); out(k, P([(14, 12), (40, 12), (36, 20), (18, 20)]), 1.1)
    k.fill(E(27, 16, 2, 2), '#69757c', p=1.2)
    cute(k, 27, 25, 1.1, 1, 7); out(k, P(b), 1.8); k.halo(1.8)
    return k.image()


def leg(pen):
    k = Chalk(16, 100, 5)
    k.fill(P([(4, 4), (12, 4), (10.4, 84), (5.6, 84)]), '#cdd9e0' if not pen else '#9fc4e8', p=1.1, hatch=1.5)
    k.fill(P([(9, 4), (12, 4), (10.4, 84), (8.4, 84)]), '#7c8f9b' if not pen else '#5c86b4', p=1)
    k.fill(P([(5.6, 82), (10.4, 82), (8, 97)]), '#eef4f7' if not pen else '#ff6f91', p=1.2)
    out(k, P([(4, 4), (12, 4), (10.4, 84), (8, 97), (5.6, 84)]), 1.4); k.halo(1.5)
    return k.image()


def hinge():
    k = Chalk(40, 44, 5)
    k.fill(R(16, 3, 8, 12, 3), '#ffd24a', p=1.1); out(k, R(16, 3, 8, 12, 3), 1.3)
    k.fill(E(20, 26, 14), '#e9f0f3', p=1.15, hatch=.6); k.fill(E(24, 31, 8, 7), '#a5b6c0', p=.6)
    cute(k, 20, 24, 1.25, 1, 5); out(k, E(20, 26, 14), 1.8); k.halo(1.8)
    return k.image()


def bell():
    k = Chalk(54, 56, 5)
    k.fill(E(27, 47, 5), '#b8651c', p=1.15); out(k, E(27, 47, 5), 1.3)
    b = [(27, 6), (39, 12), (42, 28), (50, 43), (27, 46), (4, 43), (12, 28), (15, 12)]
    m = k.fill(S(b, True), '#ffcf45', p=1.1, hatch=1)
    k.fill(S([(34, 6), (44, 12), (46, 30), (54, 46), (36, 46), (37, 26)], True), '#d5821f', p=.95, clip=m)
    k.stroke(S([(18, 16), (16, 28), (12, 38)]), HAIR_L, w=2.4, clip=m)
    k.stroke(S([(8, 39), (27, 42), (46, 39)]), '#a05a18', w=1.6)
    k.stroke(E(27, 5, 4), '#a05a18', w=2.2); cute(k, 26, 24, 1.3, 0, 6); out(k, S(b, True), 1.8); k.halo(1.8)
    return k.image()


def protractor():
    k = Chalk(78, 48, 5)
    d = lambda c: (c.new_sub_path(), c.arc(39, 42, 35, math.pi, 0), c.close_path())
    h = lambda c: (c.new_sub_path(), c.arc(39, 40, 15, math.pi, 0), c.close_path())
    m = k.fill(d, '#c49bf0', p=1.05, hatch=.8)
    k.fill(lambda c: (c.new_sub_path(), c.arc(39, 42, 35, -1.1, 0), c.line_to(39, 42), c.close_path()), '#8a5cc4', p=.8, clip=m)
    for i in range(1, 12):
        a = math.pi + i * math.pi / 12
        r = 28 if i % 3 else 25
        k.stroke(P([(39 + 33 * math.cos(a), 42 + 33 * math.sin(a)), (39 + r * math.cos(a), 42 + r * math.sin(a))], False), LINE, w=1, wob=.2)
    k.fill(h, '#f7f3e6', p=1.15); cute(k, 39, 31, 1.15, 0, 5); out(k, h, 1.2); out(k, d, 1.9); k.halo(1.8)
    return k.image()


def pidude():
    k = Chalk(58, 54, 5)
    bar = [(6, 16), (12, 8), (52, 8), (51, 16), (14, 18), (9, 22)]
    l1, l2 = [(19, 14), (25, 14), (22, 34), (15, 46), (9, 43), (16, 32)], [(35, 14), (42, 14), (40, 34), (44, 42), (51, 39), (47, 48), (38, 47), (34, 36)]
    for s in (l1, l2, bar):
        k.fill(S(s, True, .5), '#ff9ac0', p=1.12, hatch=.7)
    for s in (l1, l2, bar):
        k.stroke(S(s, True, .5), LINE, w=1.5, p=1.1, wob=.4)
    k.fill(S(bar, True, .5), '#ff9ac0', p=1.12, wob=.2); cute(k, 30, 10, 1.05, 0, 5.4); k.halo(1.8)
    return k.image()


def ball():
    k = Chalk(46, 46, 5)
    m = k.fill(E(23, 23, 19), '#f0654e', p=1.12, hatch=.8)
    k.fill(S([(38, 8), (44, 24), (34, 42), (16, 42), (30, 34)], True), '#a93329', p=.9, clip=m)
    k.stroke(S([(8, 10), (16, 22), (12, 38)]), '#ffc0a6', w=1.6, clip=m); k.stroke(S([(30, 5), (31, 16), (41, 24)]), '#ffc0a6', w=1.6, clip=m)
    k.fill(E(15, 12, 4.4, 3), '#ffe2d2', p=1.1, wob=.4); cute(k, 23, 22, 1.5, 1, 5); out(k, E(23, 23, 19), 1.9); k.halo(1.8)
    return k.image()


def sheet(score):
    k = Chalk(84, 104, 4)
    b = [(5, 7), (76, 4), (79, 96), (8, 100)]
    m = k.fill(P(b), '#fbf7ea', p=1.15, hatch=1.5); k.fill(P([(60, 5), (76, 4), (79, 96), (70, 97)]), '#c8d2cf', p=.6, clip=m)
    for i in range(6):
        y = 36 + i * 10
        k.stroke(P([(13, y), (71, y - 1)], False), '#b3c5d6', w=.9, p=.9)
        k.stroke(S([(15, y - 3), (22, y - 6), (28, y - 3), (36 + (i * 13) % 20, y - 5)]), '#55606e', w=1.2, p=.9)
        c = '#e5433c'
        if i % 2:
            k.stroke(P([(60, y - 7), (67, y - 1)], False), c, w=1.5); k.stroke(P([(67, y - 7), (60, y - 1)], False), c, w=1.5)
        else:
            k.stroke(E(63.5, y - 4, 3.6), c, w=1.4)
    k.stroke(text_path(score, 60, 11, 15, align=.5), '#e5433c', w=2.4); k.stroke(P([(46, 30), (74, 28)], False), '#e5433c', w=1.6)
    cute(k, 26, 16, 1.4, 1, 6); out(k, P(b), 1.8); k.halo(1.8)
    return k.image()


def redpen():
    k = Chalk(40, 128, 4)
    k.fill(R(9, 5, 22, 14, 5), '#7c1d22', p=1.1); k.fill(R(8, 17, 24, 74, 3), '#ef4a45', p=1.1, hatch=1.5)
    k.fill(R(25, 17, 7, 74, 2), '#a8262a', p=1); k.fill(R(11, 20, 3.4, 68, 1), '#ffb0a0', p=.9)
    k.fill(P([(8, 91), (32, 91), (24, 112), (16, 112)]), '#d8dfe2', p=1.1); k.fill(P([(16, 111), (24, 111), (20, 124)]), '#2a2c33', p=1.3)
    k.fill(E(20, 47, 10.5, 11), '#fff3e6', p=1.15); cute(k, 20, 45, 1.5, 1, 4.6); out(k, E(20, 47, 10.5, 11), 1.2)
    k.stroke(text_path('NG', 20, 70, 9, align=.5), '#fff3e6', w=1.7)
    out(k, P([(8, 18), (8, 91), (16, 112), (20, 124), (24, 112), (32, 91), (32, 18)], False), 1.9); out(k, R(9, 5, 22, 14, 5), 1.6); k.halo(2)
    return k.image()


def roller_front():
    """seen from the front: this is the side that comes at you"""
    k = Chalk(168, 178, 3)
    k.fill(R(48, 8, 72, 10, 4), '#e8902a', p=1.1); out(k, R(48, 8, 72, 10, 4), 1.8)
    for x in (54, 110):
        k.stroke(P([(x, 18), (x + (2 if x < 80 else -2), 60)], False), LINE, w=5.5); k.stroke(P([(x, 18), (x + (2 if x < 80 else -2), 60)], False), '#c9d2d6', w=3)
    k.fill(P([(40, 56), (128, 56), (138, 100), (30, 100)]), '#ffc62e', p=1.1, hatch=.7); k.fill(P([(34, 84), (134, 84), (138, 100), (30, 100)]), '#cc7d1c', p=.95)
    out(k, P([(40, 56), (128, 56), (138, 100), (30, 100)]), 2.2)
    for x in (50, 118):
        k.fill(E(x, 73, 9), '#fff6c8', p=1.2); out(k, E(x, 73, 9), 1.7); k.fill(E(x - 2, 70, 3), '#ffffff', p=1.3)
    for i in range(5):
        k.stroke(P([(68, 64 + i * 5), (100, 64 + i * 5)], False), '#7a4316', w=2)
    k.fill(R(10, 104, 148, 58, 7), '#9fb0ba', p=1.1, hatch=0)
    k.fill(R(12, 106, 144, 14, 5), '#eef4f7', p=.95); k.fill(R(12, 140, 144, 20, 6), '#5d6f7a', p=.95)
    for i in range(7):
        k.stroke(P([(18 + i * 22, 124), (32 + i * 22, 126)], False), '#d7e2e8', w=1.5, p=.8)
    out(k, R(10, 104, 148, 58, 7), 2.6)
    for x in (4, 154):
        k.fill(R(x, 94, 10, 46, 3), '#ffc62e', p=1.1); out(k, R(x, 94, 10, 46, 3), 1.8)
    for i in range(9):
        k.fill(P([(12 + i * 17, 168), (22 + i * 17, 168), (17 + i * 17, 175)]), '#ffd24a' if i % 2 else LINE, p=1)
    k.halo(2.4)
    return k.image()


def roller_side():
    """drives to the right"""
    k = Chalk(196, 128, 3)
    k.fill(R(40, 6, 74, 9, 4), '#e8902a', p=1.1); out(k, R(40, 6, 74, 9, 4), 1.8)
    for a, b in (((48, 15), (46, 58)), ((106, 15), (112, 56))):
        k.stroke(P([a, b], False), LINE, w=5); k.stroke(P([a, b], False), '#c9d2d6', w=2.8)
    k.fill(P([(56, 44), (72, 40), (74, 58), (54, 60)]), '#7c4a2a', p=1.1); out(k, P([(56, 44), (72, 40), (74, 58), (54, 60)]), 1.4)
    k.stroke(P([(98, 58), (90, 44)], False), LINE, w=3); k.stroke(P([(84, 47), (96, 41)], False), LINE, w=3.4)
    bd = [(24, 58), (112, 56), (140, 62), (146, 84), (20, 90)]
    k.fill(P(bd), '#ffc62e', p=1.1, hatch=.7); k.fill(P([(22, 78), (145, 74), (146, 84), (20, 90)]), '#cc7d1c', p=.95); out(k, P(bd), 2.2)
    k.stroke(text_path('RIN', 82, 63, 13, align=.5), '#7a3416', w=2.6)
    k.fill(E(138, 70, 5), '#fff6c8', p=1.2); out(k, E(138, 70, 5), 1.4)
    for x, y, r in ((44, 92, 29), (156, 88, 33)):
        k.fill(E(x, y, r), '#9fb0ba' if x > 100 else '#59636b', p=1.1, hatch=.4); k.fill(E(x + 4, y + 6, r * .72), '#5d6f7a' if x > 100 else '#363d43', p=.8)
        k.stroke(E(x, y, r * .72, a0=3.4, a1=5.2), '#eef4f7', w=3); k.fill(E(x, y, 7), '#ffc62e', p=1.15); out(k, E(x, y, 7), 1.6); out(k, E(x, y, r), 2.6)
    k.stroke(P([(156, 88), (146, 72)], False), LINE, w=7); k.stroke(P([(156, 88), (146, 72)], False), '#ffc62e', w=4)
    k.halo(2.4)
    return k.image()


# -- bullets -----------------------------------------------------------------
COL = [('#ff5d73', '#a3182f'), ('#ffb02e', '#a0560c'), ('#8fe36b', '#2f7a24'), ('#59d4ff', '#125f91'), ('#c58cff', '#5b2a9c'), ('#fff2c4', '#7d6a3a')]
# red, orange, green, blue, violet, white


def b_round(col, r, glyph=None, size=None):
    size = size or int(r * 2 + 8)
    k = Chalk(size, size, 6)
    c, d = COL[col]
    x = size / 2
    k.fill(E(x, x, r + .9), '#0d1512', p=1.4, wob=.2)
    k.fill(E(x, x, r), c, p=1.3, wob=.35)
    k.fill(E(x, x, r * .70), '#fffdf2', p=1.3, wob=.35)
    if glyph:
        h = r * 1.02
        k.stroke(text_path(glyph, x, x - h / 2, h, align=.5), d, w=max(1.5, r * .2), p=1.3, wob=.1)
    k.halo(1.2, strength=.6)
    return k.image()


def b_op(col, kind):
    k = Chalk(26, 26, 6)
    c, d = COL[col]
    pth = {'x': M(P([(7, 7), (19, 19)], False), P([(19, 7), (7, 19)], False)), '+': M(P([(13, 6), (13, 20)], False), P([(6, 13), (20, 13)], False)),
           '-': P([(5, 13), (21, 13)], False)}[kind]
    k.stroke(pth, '#0d1512', w=8.4, p=1.4, wob=.2); k.stroke(pth, c, w=6.4, p=1.3, wob=.3); k.stroke(pth, '#fffdf2', w=2.9, p=1.3, wob=.2)
    k.halo(1.2, strength=.6)
    return k.image()


def b_stick(col):  # stub of chalk, points right
    k = Chalk(30, 16, 6)
    c, d = COL[col]
    k.fill(R(3, 3.4, 23, 9.2, 3.4), '#0d1512', p=1.4, wob=.2); k.fill(R(4.2, 4.6, 20.6, 6.8, 2.6), c, p=1.3, wob=.3); k.fill(R(7, 6.2, 16, 3.4, 1.6), '#fffdf2', p=1.3, wob=.2)
    k.halo(1.1, strength=.6)
    return k.image()


def b_needle(col):  # pencil lead / compass point, points right
    k = Chalk(32, 16, 6)
    c, d = COL[col]
    k.fill(S([(3, 8), (12, 3), (29, 8), (12, 13)], True, .6), '#0d1512', p=1.4, wob=.2); k.fill(S([(4.6, 8), (12, 4.4), (26.6, 8), (12, 11.6)], True, .6), c, p=1.3, wob=.2); k.fill(S([(8, 8), (12.5, 6.2), (22, 8), (12.5, 9.8)], True, .6), '#fffdf2', p=1.3, wob=.1)
    k.halo(1.1, strength=.6)
    return k.image()


def b_petal(col):
    k = Chalk(24, 20, 6)
    c, d = COL[col]
    o = [(3, 10), (10, 3.4), (19, 4.6), (17, 10), (19, 15.4), (10, 16.6)]
    k.fill(S(o, True), '#0d1512', p=1.4, wob=.2)
    i = [(4.8, 10), (10.4, 5), (17, 6), (15, 10), (17, 14), (10.4, 15)]
    k.fill(S(i, True), c, p=1.3, wob=.2); k.fill(S([(7, 10), (11, 7.6), (14, 10), (11, 12.4)], True), '#fffdf2', p=1.3, wob=.1)
    k.halo(1.1, strength=.6)
    return k.image()


def b_slice(col):  # orange segment, rind faces right
    k = Chalk(24, 28, 6)
    c, d = COL[col]
    seg = lambda r: (lambda q: (q.new_sub_path(), q.arc(6, 14, r, -1.05, 1.05), q.close_path()))
    k.fill(seg(14.6), '#0d1512', p=1.4, wob=.2); k.fill(seg(13.2), c, p=1.3, wob=.2); k.fill(seg(11), '#fffdf2', p=1.3, wob=.1); k.fill(seg(9.4), c, p=1.1, wob=.1)
    for a in (-.45, .1, .6):
        k.stroke(P([(8, 14 + a), (6 + 8.6 * math.cos(a), 14 + 8.6 * math.sin(a))], False), '#fffdf2', w=1.1, p=1.2, wob=.1)
    k.halo(1.1, strength=.6)
    return k.image()


def b_tri(col):
    k = Chalk(22, 22, 6)
    c, d = COL[col]
    t = lambda r: P([(10 + r * math.cos(a), 11 + r * math.sin(a)) for a in (0, 2.094, 4.189)])
    k.fill(t(10), '#0d1512', p=1.4, wob=.2); k.fill(t(8.2), c, p=1.3, wob=.2); k.fill(t(4.4), '#fffdf2', p=1.3, wob=.1)
    k.halo(1.1, strength=.6)
    return k.image()


def b_block(col):
    k = Chalk(24, 24, 6)
    c, d = COL[col]
    k.fill(R(3, 3, 18, 18, 4), '#0d1512', p=1.4, wob=.2); k.fill(R(4.4, 4.4, 15.2, 15.2, 3), c, p=1.3, wob=.3, hatch=.8); k.fill(R(7.2, 7.2, 9.6, 9.6, 2), '#fffdf2', p=1.2, wob=.3)
    k.halo(1.1, strength=.6)
    return k.image()


def b_note(col):
    k = Chalk(26, 28, 6)
    c, d = COL[col]
    st = P([(14, 20), (14, 5), (21, 9)], False)
    k.stroke(st, '#0d1512', w=5, p=1.4, wob=.2); k.fill(E(10, 20, 7, 5.6, -.4), '#0d1512', p=1.4, wob=.2)
    k.stroke(st, c, w=3, p=1.3, wob=.2); k.fill(E(10, 20, 5.8, 4.4, -.4), c, p=1.3, wob=.2); k.fill(E(10, 20, 3.6, 2.5, -.4), '#fffdf2', p=1.3, wob=.1)
    k.halo(1.1, strength=.6)
    return k.image()


def tangerine():
    k = Chalk(36, 38, 6)
    m = k.fill(E(18, 21, 13.4, 12.6), '#ff9a2b', p=1.25, hatch=.8, wob=.4)
    k.fill(S([(29, 12), (33, 24), (22, 35), (10, 33), (22, 28)], True), '#cf5b12', p=.95, clip=m); k.fill(E(13, 16, 3.6, 2.6, -.5), '#ffe9b8', p=1.2)
    k.fill(E(18, 21, 6.4, 6), '#fff6dc', p=1.1, wob=.3)
    k.fill(S([(18, 9), (24, 3), (31, 5), (25, 10)], True), '#6fcf57', p=1.2, wob=.2); k.stroke(S([(18, 9), (24, 3), (31, 5), (25, 10)], True), LINE, w=1.1)
    out(k, E(18, 21, 13.4, 12.6), 1.8); k.halo(1.5)
    return k.image()


def leek():
    k = Chalk(74, 24, 5)
    k.fill(P([(4, 9), (30, 8), (30, 16), (4, 15)]), '#fbfaf0', p=1.2); k.fill(P([(28, 8), (48, 7), (48, 17), (28, 16)]), '#b9ec8f', p=1.2)
    for p in ([(46, 7), (70, 2), (60, 9), (47, 12)], [(47, 10), (72, 12), (60, 15), (47, 14)], [(46, 13), (66, 22), (56, 17), (47, 17)]):
        k.fill(P(p), '#46b04b', p=1.2, wob=.3); k.stroke(P(p), LINE, w=1.2)
    for i in range(3):
        k.stroke(S([(4, 10 + i * 2), (1.5, 9 + i * 3)]), '#fbfaf0', w=1)
    out(k, P([(47, 7), (28, 8), (4, 9), (4, 15), (28, 16), (47, 17)], False), 1.7); k.halo(1.5)
    return k.image()


def carrot():  # points right
    k = Chalk(48, 24, 5)
    for a in (-.5, 0, .5):
        k.stroke(S([(12, 12), (7, 12 + a * 8), (2, 12 + a * 16)]), LINE, w=4.4); k.stroke(S([(12, 12), (7, 12 + a * 8), (2, 12 + a * 16)]), '#6fd64f', w=2.6, p=1.2)
    b = [(11, 12), (13, 6), (22, 5.6), (45, 12), (22, 18.4), (13, 18)]
    k.fill(S(b, True, .7), '#ff8a33', p=1.25, hatch=1.4, wob=.3); k.fill(S([(16, 12), (20, 9.4), (36, 12), (20, 14.6)], True), '#fff0d8', p=1.1, wob=.3)
    out(k, S(b, True, .7), 1.6); k.halo(1.5)
    return k.image()


# -- items, effects, marks -----------------------------------------------------
def star(big=False):
    s = 24
    k = Chalk(s, s, 6)
    pts = [(s / 2 + (9.6 if i % 2 == 0 else 4.5) * math.sin(i * math.pi / 5), s / 2 + .6 - (9.6 if i % 2 == 0 else 4.5) * math.cos(i * math.pi / 5)) for i in range(10)]
    k.stroke(P(pts), '#0d1512', w=4.6, p=1.3, wob=.2); k.stroke(P(pts), '#ffe14d', w=2.3, p=1.25, wob=.3)
    return k.image()


def hanamaru(sz, w):
    """the teacher's flower-circle: full marks"""
    k = Chalk(sz, sz, 4)
    c, r = sz / 2, sz * .32
    sp = [(c + r * .72 * (t / 40) * math.cos(t * .32), c + r * .72 * (t / 40) * math.sin(t * .32)) for t in range(4, 41)]
    k.stroke(S(sp), '#ff4a4f', w=w)
    for i in range(8):
        a = i * math.pi / 4
        k.stroke(E(c + r * math.cos(a), c + r * math.sin(a), r * .4, a0=a - 1.75, a1=a + 1.75), '#ff4a4f', w=w)
    return k.image()


def mark(kind, sz=64, w=6, col='#ff4a4f'):
    k = Chalk(sz, sz, 4)
    m = sz * .16
    if kind == 'x':
        k.stroke(P([(m, m), (sz - m, sz - m)], False), col, w=w); k.stroke(P([(sz - m, m), (m, sz - m)], False), col, w=w)
    else:
        k.stroke(S([(sz / 2, m * .8), (m, sz * .4), (sz * .36, sz - m), (sz - m, sz * .62), (sz * .62, m), (sz * .42, m * .9)]), col, w=w)
    return k.image()


def puff(i):
    k = Chalk(40, 40, 3)
    r = np.random.default_rng(i + 5)
    for _ in range(16):
        a, d = r.random() * 6.28, r.random() * (7 + i * 4)
        k.fill(E(20 + d * math.cos(a), 20 + d * math.sin(a), 6 - i * 1.3 + r.random() * 2), '#f7f3e6', p=.62 - i * .1, wob=2)
    return k.image()


def eraser():
    k = Chalk(110, 46, 4)
    k.fill(R(4, 4, 102, 20, 5), '#5b7fd0', p=1.1, hatch=.6); k.fill(R(4, 24, 102, 16, 3), '#e9dfc6', p=1.1, hatch=1.5)
    k.fill(R(4, 34, 102, 6, 3), '#c8bda0', p=.9); k.stroke(P([(14, 9), (94, 9)], False), '#a9c2f2', w=2)
    out(k, R(4, 4, 102, 36, 5), 2); out(k, P([(4, 24), (106, 24)], False), 1.6); k.halo(2)
    return k.image()


def beam():
    """one tile of the chalk column used by the school bells (stretched down the lane)"""
    k = Chalk(84, 96, 4)
    k.fill(R(2, -4, 80, 104), '#f9d667', p=.85, hatch=0); k.fill(R(12, -4, 60, 104), '#fff4c4', p=1.05, hatch=0); k.fill(R(26, -4, 32, 104), '#ffffff', p=1.2, hatch=0)
    return k.image()


def lane():
    k = Chalk(84, 96, 4)
    k.stroke(P([(4, -4), (4, 100)], False), '#ffe08a', w=2.2); k.stroke(P([(80, -4), (80, 100)], False), '#ffe08a', w=2.2)
    for i in range(-3, 7):
        k.stroke(P([(8, i * 24 + 24), (76, i * 24 - 8)], False), '#ffe08a', w=1.6, p=.6)
    return k.image()


def shot(kind):
    k = Chalk(14, 30, 5) if kind == 0 else Chalk(16, 20, 5)
    if kind == 0:
        k.fill(S([(7, 2), (11, 10), (9, 27), (5, 27), (3, 10)], True), '#ffe14d', p=1.1); k.fill(S([(7, 5), (9, 11), (8, 22), (6, 22), (5, 11)], True), '#fffdf2', p=1.1)
    else:
        k.stroke(S([(8, 2), (8, 18)]), '#8fe4ff', w=5, p=1); k.stroke(S([(8, 4), (8, 16)]), '#fffdf2', w=2.2, p=1.1)
    return k.image()


def option():  # Len's bananas
    k = Chalk(24, 24, 6)
    b = [(5, 5), (8, 14), (18, 18), (20, 15), (12, 11), (8, 4)]
    k.fill(S(b, True), '#ffe14d', p=1.2, wob=.3); k.stroke(S([(7, 9), (11, 14), (18, 17)]), '#d3981e', w=1.6); out(k, S(b, True), 1.4); k.fill(E(6.4, 4.6, 1.6), '#7a4316', p=1.2); k.halo(1.4)
    return k.image()


if __name__ == '__main__':
    import sys
    ims = [plane(), calc(), ruler(), setsq(), pencil(), sharpener(), leg(0), leg(1), hinge(), bell(), protractor(), pidude(), ball(), sheet('0'), redpen(), roller_front(), roller_side(),
           b_round(0, 5), b_round(3, 5), b_round(3, 9.5, '7'), b_round(0, 9.5, '8'), b_round(4, 9.5, '3'), b_round(1, 15, '8'), b_op(0, 'x'), b_op(3, '+'), b_op(2, '-'),
           *[b_stick(i) for i in range(6)], *[b_needle(i) for i in range(3)], b_petal(0), b_petal(4), b_slice(1), b_tri(2), b_tri(3), b_block(5), b_block(3), b_note(3), b_note(2), tangerine(), leek(), carrot(),
           star(), hanamaru(28, 2.4), hanamaru(120, 6), mark('x'), mark('o'), puff(0), puff(1), puff(2), eraser(), beam(), lane(), shot(0), shot(1), option()]
    o = Image.new('RGBA', (640, 560), '#1d3a33')
    x = y = rh = 0
    for im in ims:
        if x + im.width > 640:
            x, y, rh = 0, y + rh + 3, 0
        o.alpha_composite(im, (x, y)); x += im.width + 3; rh = max(rh, im.height)
    o.resize((1280, 1120), 0).save(sys.argv[1])
