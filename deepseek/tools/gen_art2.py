import math, os
from PIL import Image, ImageDraw, ImageFilter
from art_lib import *

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'assets')


def lantern(path='enemy_lantern.png', face=False):
    W, H = 58, 76
    img = canvas(W, H)
    d = ImageDraw.Draw(img)
    cx = 29
    draw_line(d, [(cx, 0), (cx, 8)], INK, 2.2)
    draw_poly(d, [(cx - 9, 8), (cx + 9, 8), (cx + 7, 14), (cx - 7, 14)], INK)
    draw_poly(d, [(cx - 7, 9), (cx + 7, 9), (cx + 5.6, 12.6), (cx - 5.6, 12.6)], GOLD_D)
    draw_ellipse(d, cx, 40, 20, 27, VERM)
    for i, yy in enumerate((20, 29, 40, 51, 60)):
        w = math.sqrt(max(0.0, 1 - ((yy - 40) / 27.0) ** 2)) * 19.4
        draw_line(d, [(cx - w, yy), (cx + w * 0.5, yy + 1.6), (cx + w, yy)], (240, 186, 120, 255), 1.6)
    draw_ellipse(d, cx - 6, 30, 7, 12, (228, 96, 78, 255))
    draw_ellipse(d, cx + 8, 48, 6, 10, (150, 40, 36, 255))
    draw_ellipse(d, cx, 40, 10.5, 10.5, INK)
    blossom(d, cx, 40, 9.4, 0.4, GOLD_L, VERM, 5)
    draw_ellipse(d, cx, 40, 2.2, 2.2, VERM_D)
    draw_poly(d, [(cx - 9, 64), (cx + 9, 64), (cx + 7, 70), (cx - 7, 70)], INK)
    draw_poly(d, [(cx - 6.6, 65), (cx + 6.6, 65), (cx + 5.4, 68.6), (cx - 5.4, 68.6)], GOLD_D)
    for i in range(3):
        draw_line(d, [(cx + (i - 1) * 2.4, 70), (cx + (i - 1) * 3.4, 75)], VERM, 1.6)
    finish(img, os.path.join(OUT, path), (W, H), outline=1.4)


def kitsune(path='enemy_kitsune.png'):
    W, H = 58, 74
    img = canvas(W, H)
    d = ImageDraw.Draw(img)
    cx = 29
    draw_poly(d, [(cx - 24, 74), (cx - 20, 44), (cx - 9, 38), (cx + 9, 38), (cx + 20, 44), (cx + 24, 74)], INDIGO_D)
    draw_poly(d, [(cx - 21, 74), (cx - 17, 48), (cx - 4, 42), (cx - 4, 74)], (38, 48, 82, 255))
    draw_poly(d, [(cx - 8, 40), (cx, 52), (cx + 8, 40), (cx + 4, 40), (cx, 46), (cx - 4, 40)], CREAM)
    for sgn in (-1, 1):
        draw_poly(d, [(cx + sgn * 15, 50), (cx + sgn * 24, 62), (cx + sgn * 21, 66), (cx + sgn * 13, 55)], INDIGO_M)
        draw_ellipse(d, cx + sgn * 24, 64, 4, 3.4, SKIN)
    draw_poly(d, [(cx, 12), (cx - 17, 4), (cx - 13, 26), (cx - 5, 38), (cx + 5, 38), (cx + 13, 26),
                  (cx + 17, 4)], WHITE)
    draw_poly(d, [(cx - 17, 4), (cx - 11, 10), (cx - 13, 26), (cx - 8, 20), (cx - 5, 30), (cx - 3, 18)], VERM)
    draw_poly(d, [(cx + 17, 4), (cx + 11, 10), (cx + 13, 26), (cx + 8, 20), (cx + 5, 30), (cx + 3, 18)], VERM)
    for sgn in (-1, 1):
        draw_poly(d, [(cx + sgn * 7, 20), (cx + sgn * 15, 17), (cx + sgn * 15.6, 24), (cx + sgn * 7, 26)], INK)
        draw_ellipse(d, cx + sgn * 11.4, 21.6, 1.6, 1.9, GOLD_L)
        draw_line(d, [(cx + sgn * 6, 15), (cx + sgn * 11, 13), (cx + sgn * 15, 15)], VERM, 1.8)
    draw_poly(d, [(cx - 3.2, 30), (cx + 3.2, 30), (cx + 2, 36), (cx - 2, 36)], (30, 26, 40, 255))
    draw_line(d, [(cx - 10, 28), (cx - 2, 31)], VERM, 1.4)
    draw_line(d, [(cx + 10, 28), (cx + 2, 31)], VERM, 1.4)
    finish(img, os.path.join(OUT, path), (W, H), outline=1.4)


def dove(path='enemy_dove.png'):
    W, H = 62, 46
    img = canvas(W, H)
    d = ImageDraw.Draw(img)
    cx, cy = 31, 24
    for sgn in (-1, 1):
        wing = [(cx + sgn * 4, cy - 2), (cx + sgn * 14, cy - 12), (cx + sgn * 26, cy - 13),
                (cx + sgn * 21, cy - 4), (cx + sgn * 26, cy + 2), (cx + sgn * 14, cy + 4)]
        draw_poly(d, wing, WHITE)
        draw_poly(d, [(cx + sgn * 9, cy - 6), (cx + sgn * 18, cy - 10), (cx + sgn * 23, cy - 9.6),
                      (cx + sgn * 17, cy - 5)], (220, 216, 208, 255))
    draw_ellipse(d, cx, cy + 2, 11, 9.5, WHITE)
    draw_poly(d, [(cx - 9, cy + 8), (cx + 9, cy + 8), (cx + 6, cy + 15), (cx - 6, cy + 15)], (216, 212, 204, 255))
    draw_ellipse(d, cx, cy - 7, 5.6, 5.2, WHITE)
    draw_poly(d, [(cx - 2.4, cy - 10), (cx + 1.6, cy - 12.4), (cx + 2.6, cy - 9.4)], VERM)
    draw_ellipse(d, cx - 1.8, cy - 7.6, 1.2, 1.4, INK)
    draw_line(d, [(cx - 6, cy + 2), (cx - 15, cy + 5), (cx - 21, cy + 2)], VERM, 2.0)
    draw_line(d, [(cx - 6, cy + 4), (cx - 12, cy + 10), (cx - 17, cy + 10)], VERM, 1.6)
    draw_ellipse(d, cx + 7, cy + 3, 3.4, 5.4, (232, 228, 220, 255))
    finish(img, os.path.join(OUT, path), (W, H), outline=1.3)


def bullet_petal(path='b_petal.png'):
    W, H = 20, 12
    img = canvas(W, H)
    d = ImageDraw.Draw(img)
    cx, cy = 10, 6
    pts = []
    for i in range(41):
        t = i / 40 * math.pi * 2
        rr = 8.4 * (0.55 + 0.45 * math.sin(t))
        pts.append((cx + math.cos(t) * rr, cy + math.sin(t) * rr * 0.56))
    draw_poly(d, pts, BLOSSOM)
    draw_poly(d, [(cx - 7.4, cy), (cx, cy - 3.4), (cx + 7.4, cy), (cx, cy + 3.4)], BLOSSOM_D)
    draw_poly(d, [(cx - 5.6, cy - 0.6), (cx, cy - 2.6), (cx + 5.6, cy - 0.6), (cx, cy + 1.4)], BLOSSOM_L)
    draw_line(d, [(cx - 6, cy + 0.4), (cx + 5, cy - 1.2)], (255, 250, 252, 220), 0.8)
    finish(img, os.path.join(OUT, path), (W, H), outline=0.7)


def bullet_blossom(path='b_blossom.png'):
    W, H = 26, 26
    img = canvas(W, H)
    d = ImageDraw.Draw(img)
    cx, cy = 13, 13
    blossom(d, cx, cy, 24, 0.35, BLOSSOM, GOLD, 5)
    blossom(d, cx, cy, 13, 0.35, BLOSSOM_D, GOLD, 5)
    draw_ellipse(d, cx, cy, 4.6, 4.6, GOLD_L)
    draw_ellipse(d, cx, cy, 2.2, 2.2, VERM_D)
    finish(img, os.path.join(OUT, path), (W, H), outline=0.75)


def bullet_coin(path='b_coin.png'):
    W, H = 18, 18
    img = canvas(W, H)
    d = ImageDraw.Draw(img)
    cx, cy = 9, 9
    draw_ellipse(d, cx, cy, 8.2, 8.2, GOLD)
    draw_ellipse(d, cx, cy, 6.4, 6.4, GOLD_L)
    draw_ellipse(d, cx, cy, 8.2, 8.2, None, GOLD_D, 1.6)
    draw_poly(d, [(cx - 2.8, cy - 2.8), (cx + 2.8, cy - 2.8), (cx + 2.8, cy + 2.8), (cx - 2.8, cy + 2.8)], (60, 40, 22, 255))
    draw_line(d, [(cx - 5.4, cy - 4.6), (cx - 3.4, cy - 3)], (255, 244, 210, 255), 1.0)
    for a in range(0, 360, 90):
        r = math.radians(a + 45)
        draw_line(d, [(cx + math.cos(r) * 4.6, cy + math.sin(r) * 4.6),
                      (cx + math.cos(r) * 5.8, cy + math.sin(r) * 5.8)], GOLD_D, 1.0)
    finish(img, os.path.join(OUT, path), (W, H), outline=0.7)


def bullet_shard(path='b_shard.png'):
    W, H = 26, 12
    img = canvas(W, H)
    d = ImageDraw.Draw(img)
    cx, cy = 13, 6
    draw_poly(d, [(cx - 4, cy - 1.0), (cx + 12.4, cy), (cx - 4, cy + 1.0), (cx - 7, cy)], (250, 252, 255, 255))
    draw_poly(d, [(cx - 4, cy - 3.2), (cx + 12.4, cy), (cx - 4, cy - 1.0)], (196, 232, 246, 255))
    draw_poly(d, [(cx - 4, cy + 1.0), (cx + 12.4, cy), (cx - 4, cy + 3.2)], (120, 178, 206, 255))
    draw_poly(d, [(cx + 3.4, cy - 1.0), (cx + 11.4, cy), (cx + 3.4, cy + 1.0)], (255, 255, 255, 255))
    draw_poly(d, [(cx - 8.4, cy - 2.2), (cx - 5.6, cy - 2.2), (cx - 5.6, cy + 2.2), (cx - 8.4, cy + 2.2)], GOLD)
    draw_poly(d, [(cx - 12.6, cy - 1.6), (cx - 8.4, cy - 1.6), (cx - 8.4, cy + 1.6), (cx - 12.6, cy + 1.6)], (44, 36, 56, 255))
    finish(img, os.path.join(OUT, path), (W, H), outline=0.55)


def bullet_fan(path='b_fan.png'):
    W, H = 26, 20
    img = canvas(W, H)
    d = ImageDraw.Draw(img)
    cx, cy = 13, 18.6
    R = 16
    for i in range(9):
        a0 = math.pi + math.pi * (i / 9.0)
        a1 = math.pi + math.pi * ((i + 1) / 9.0)
        col = CREAM if i % 2 == 0 else (226, 96, 84, 255)
        draw_poly(d, [(cx, cy), (cx + math.cos(a0) * R, cy + math.sin(a0) * R),
                      (cx + math.cos(a1) * R, cy + math.sin(a1) * R)], col)
    for i in range(9):
        a = math.pi + math.pi * (i / 9.0)
        draw_line(d, [(cx, cy), (cx + math.cos(a) * R, cy + math.sin(a) * R)], GOLD_D, 0.8)
    draw_ellipse(d, cx, cy, 3.0, 3.0, GOLD_D)
    finish(img, os.path.join(OUT, path), (W, H), outline=0.7)


def bullet_pearl(path='b_pearl.png'):
    W, H = 16, 16
    img = canvas(W, H)
    d = ImageDraw.Draw(img)
    cx, cy = 8, 8
    draw_ellipse(d, cx, cy, 6.4, 6.4, (92, 74, 132, 255))
    draw_ellipse(d, cx, cy, 4.8, 4.8, (186, 160, 226, 255))
    draw_ellipse(d, cx, cy, 2.8, 2.8, (246, 240, 255, 255))
    finish(img, os.path.join(OUT, path), (W, H), outline=0.6)


def background(path='bg.png'):
    W, H = 480, 640
    img = canvas(W, H)
    d = ImageDraw.Draw(img)
    bands = [(0.00, (9, 12, 30)), (0.30, (15, 20, 44)), (0.62, (24, 31, 60)), (0.86, (34, 42, 74)), (1.00, (44, 53, 88))]
    for y in range(H):
        t = y / H
        c = bands[-1][1]
        for i in range(len(bands) - 1):
            a, ca = bands[i]
            b, cb = bands[i + 1]
            if a <= t <= b:
                k = (t - a) / (b - a)
                c = tuple(int(ca[j] + (cb[j] - ca[j]) * k) for j in range(3))
                break
        d.line(P((0, y), (W, y)), fill=c + (255,))

    gx, gy = 336, 132
    glow = Image.new('RGBA', img.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for r, a in ((176, 9), (146, 13), (116, 19), (92, 27)):
        draw_ellipse(gd, gx, gy, r, r, (238, 226, 194, a))
    glow = glow.filter(ImageFilter.GaussianBlur(14 * S))
    img.alpha_composite(glow)
    d = ImageDraw.Draw(img)
    draw_ellipse(d, gx, gy, 73, 73, (228, 218, 190, 255))
    draw_ellipse(d, gx, gy, 73, 73, None, (206, 192, 160, 255), 0.8)
    for (mx, my, mr) in ((306, 104, 13), (360, 156, 9), (318, 172, 6.5), (352, 100, 5.5)):
        draw_ellipse(d, mx, my, mr, mr, (224, 212, 180, 140))

    rnd = __import__('random').Random(5)
    for i in range(22):
        x = rnd.randint(0, W)
        y = rnd.randint(0, 360)
        r = rnd.choice((0.5, 0.6, 0.7))
        draw_ellipse(d, x, y, r, r, (214, 228, 250, rnd.randint(45, 95)))

    def mist(y0, thick, col, alpha):
        top, bot = [], []
        x = -10
        while x <= W + 10:
            yy = y0 + math.sin(x * 0.0135 + y0 * 0.01) * 7 + math.sin(x * 0.041) * 2.6
            top.append((x, yy))
            bot.append((x, yy + thick + math.sin(x * 0.021) * 3))
            x += 6
        blend_poly(img, top + bot[::-1], col + (alpha,))

    mist(102, 30, (120, 138, 190), 30)
    mist(146, 18, (132, 150, 198), 24)
    mist(226, 34, (108, 126, 178), 28)
    mist(272, 16, (124, 142, 192), 22)
    mist(318, 26, (100, 118, 170), 26)

    tx, ty = 84, 300
    col = (17, 22, 42, 255)
    draw_poly(d, [(tx - 40, ty), (tx - 31, ty), (tx - 28, ty + 96), (tx - 37, ty + 96)], col)
    draw_poly(d, [(tx + 31, ty), (tx + 40, ty), (tx + 37, ty + 96), (tx + 28, ty + 96)], col)
    draw_poly(d, [(tx - 58, ty - 7), (tx + 58, ty - 7), (tx + 54, ty + 2), (tx - 54, ty + 2)], col)
    draw_poly(d, [(tx - 48, ty + 20), (tx + 48, ty + 20), (tx + 46, ty + 27), (tx - 46, ty + 27)], col)
    draw_poly(d, [(tx - 3, ty - 14), (tx + 3, ty - 14), (tx + 3, ty - 1), (tx - 3, ty - 1)], col)

    for i, (yy, hh, cl) in enumerate(((392, 62, (22, 28, 51)), (440, 82, (27, 34, 60)), (492, 104, (32, 40, 69)))):
        pts = [(0, H)]
        x = 0
        while x <= W:
            y2 = yy - math.sin(x * 0.010 + i * 2.1) * hh * 0.42 - math.sin(x * 0.028 + i * 1.7) * hh * 0.18
            pts.append((x, y2))
            x += 10
        pts.append((W, H))
        draw_poly(d, pts, cl + (255,))

    for (lx, ly, sc) in ((56, 62, 0.72), (150, 46, 0.6), (436, 74, 0.66), (330, 44, 0.56)):
        d.line(P((lx, ly - 44), (lx, ly - 13 * sc)), fill=(36, 40, 68, 255), width=int(1.4 * S))
        draw_ellipse(d, lx, ly, 9 * sc, 13 * sc, (104, 52, 48, 255))
        draw_ellipse(d, lx, ly, 6 * sc, 10 * sc, (122, 64, 56, 255))
        d.line(P((lx - 8 * sc, ly - 4 * sc), (lx + 8 * sc, ly - 4 * sc)), fill=(64, 32, 32, 255), width=int(1.2 * S))
        d.line(P((lx - 8 * sc, ly + 4 * sc), (lx + 8 * sc, ly + 4 * sc)), fill=(64, 32, 32, 255), width=int(1.2 * S))
        draw_poly(d, [(lx - 4 * sc, ly - 16 * sc), (lx + 4 * sc, ly - 16 * sc), (lx + 4 * sc, ly - 11 * sc),
                      (lx - 4 * sc, ly - 11 * sc)], (30, 26, 40, 255))

    branch_art(d, W, 1, (18, 16, 32, 255), (118, 68, 88, 170))
    out = img.resize((W, H), Image.LANCZOS)
    out.save(os.path.join(OUT, path))


def branch_art(d, W, seed, wood, petalcol):
    rnd = __import__('random').Random(seed)

    def limb(pts, w0, w1):
        cur = []
        for i in range(len(pts) - 1):
            cur += bezier(pts[i], ((pts[i][0] * 2 + pts[i + 1][0]) / 3, pts[i][1] - 6),
                          ((pts[i][0] + pts[i + 1][0] * 2) / 3, pts[i + 1][1] + 6), pts[i + 1], 16)
        for i in range(len(cur) - 1):
            t = i / (len(cur) - 1)
            w = w0 + (w1 - w0) * t
            d.line(P(cur[i], cur[i + 1]), fill=wood, width=int(max(1.0, w) * S))
            draw_ellipse(d, *cur[i], w * 0.5, w * 0.5, wood)
        return cur

    main_l = limb([(-12, 60), (58, 100), (96, 168), (110, 250)], 9, 2.2)
    main_r = limb([(W + 12, 40), (W - 54, 96), (W - 88, 170), (W - 104, 252)], 8.4, 2.0)
    sub_l = limb([(58, 100), (128, 116), (186, 108)], 5.0, 1.4)
    sub_r = limb([(W - 54, 96), (W - 122, 128), (W - 172, 122)], 4.6, 1.3)
    limb([(30, 82), (6, 132), (-6, 176)], 4.2, 1.2)

    spots = []
    for cur in (main_l, main_r):
        for k in range(6, len(cur) - 4, 9):
            spots.append((cur[k][0] + rnd.randint(-10, 10), cur[k][1] + rnd.randint(-6, 14)))
    for cur in (sub_l, sub_r):
        for k in range(3, len(cur) - 2, 8):
            spots.append((cur[k][0] + rnd.randint(-8, 8), cur[k][1] + rnd.randint(-8, 10)))
    for (bx, by) in spots:
        blossom(d, bx, by, rnd.randint(6, 9), rnd.random() * 3, petalcol, (216, 128, 118, 210), 5)


def branches(path='bg_near.png'):
    W, H = 480, 800
    img = canvas(W, H)
    d = ImageDraw.Draw(img)
    branch_art(d, W, 3, (14, 13, 28, 255), (128, 74, 96, 210))
    out = img.resize((W, H), Image.LANCZOS)
    out.save(os.path.join(OUT, path))


if __name__ == '__main__':
    lantern(); kitsune(); dove()
    bullet_petal(); bullet_blossom(); bullet_coin(); bullet_shard(); bullet_fan(); bullet_pearl()
    background(); branches()
    print('ok')
