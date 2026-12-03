import math, sys, os
from PIL import Image, ImageDraw, ImageFilter
from art_lib import *

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'assets')


def soft_blush(img, cx, cy, rx, ry, color=(236, 150, 160, 96)):
    ov = Image.new('RGBA', img.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    draw_ellipse(od, cx, cy, rx, ry, color)
    ov = ov.filter(ImageFilter.GaussianBlur(3 * S))
    img.alpha_composite(ov)


def boss_miku():
    W, H = 180, 216
    img = canvas(W, H)
    d = ImageDraw.Draw(img)
    cx = 90

    for sgn in (-1, 1):
        cur = bezier((cx + sgn * 20, 46), (cx + sgn * 62, 90), (cx + sgn * 78, 150), (cx + sgn * 52, 214), 30)
        for i in range(len(cur) - 1):
            t = i / (len(cur) - 1)
            w = 31 - 19 * t
            tapered(d, cur[i], cur[i + 1], w, w * 0.93, TEAL)
        cur2 = bezier((cx + sgn * 24, 54), (cx + sgn * 56, 100), (cx + sgn * 66, 156), (cx + sgn * 46, 206), 26)
        for i in range(len(cur2) - 1):
            t = i / (len(cur2) - 1)
            tapered(d, cur2[i], cur2[i + 1], 8 - 5 * t, 7 - 5 * t, TEAL_D)
        cur3 = bezier((cx + sgn * 16, 50), (cx + sgn * 46, 88), (cx + sgn * 58, 140), (cx + sgn * 44, 190), 20)
        for i in range(len(cur3) - 1):
            tapered(d, cur3[i], cur3[i + 1], 4.5, 2.5, TEAL_L)
        draw_ellipse(d, cx + sgn * 27, 63, 8, 6.6, VERM)
        draw_ellipse(d, cx + sgn * 27, 63, 3.4, 2.6, GOLD)

    for sgn in (-1, 1):
        hx, hy = cx + sgn * 44, 148
        tip = (cx + sgn * 96, 26)
        dx, dy = tip[0] - hx, tip[1] - hy
        ln = math.hypot(dx, dy)
        ux, uy = dx / ln, dy / ln
        px, py = -uy, ux
        g0x, g0y = hx + ux * 16, hy + uy * 16
        draw_poly(d, [(g0x + px * 5, g0y + py * 5), (tip[0] + px * 1.4, tip[1] + py * 1.4),
                      (tip[0] - px * 1.2, tip[1] - py * 1.2), (g0x - px * 5, g0y - py * 5)],
                  (226, 236, 246, 255))
        draw_poly(d, [(g0x + px * 5, g0y + py * 5), (tip[0] + px * 1.4, tip[1] + py * 1.4),
                      (tip[0] - px * 2.6, tip[1] - py * 2.6), (g0x - px * 1.0, g0y - py * 1.0)],
                  (148, 176, 200, 255))
        draw_line(d, [(g0x + px * 3.4, g0y + py * 3.4), (tip[0] + px * 1.0, tip[1] + py * 1.0)], (255, 255, 255, 255), 0.9)
        draw_line(d, [(g0x + px * 10.5, g0y + py * 10.5), (g0x - px * 10.5, g0y - py * 10.5)], GOLD, 4.2)
        draw_line(d, [(g0x + px * 10.5, g0y + py * 10.5), (g0x - px * 10.5, g0y - py * 10.5)], GOLD_L, 1.6)
        draw_poly(d, [(g0x - ux * 3 + px * 4.2, g0y - uy * 3 + py * 4.2),
                      (g0x - ux * 27 + px * 3.6, g0y - uy * 27 + py * 3.6),
                      (g0x - ux * 27 - px * 3.6, g0y - uy * 27 - py * 3.6),
                      (g0x - ux * 3 - px * 4.2, g0y - uy * 3 - py * 4.2)], INK)
        for k in range(3):
            bx0, by0 = g0x - ux * (7 + k * 6.4), g0y - uy * (7 + k * 6.4)
            draw_line(d, [(bx0 + px * 4.0, by0 + py * 4.0), (bx0 - px * 4.0, by0 - py * 4.0)], GOLD, 1.3)
        draw_ellipse(d, g0x - ux * 28, g0y - uy * 28, 3.6, 3.6, GOLD_D)

    for sgn in (-1, 1):
        tapered(d, (cx + sgn * 11, 146), (cx + sgn * 13, 176), 23, 18, WHITE)
        tapered(d, (cx + sgn * 13, 176), (cx + sgn * 14, 206), 17, 15, VERM_D)
        draw_ellipse(d, cx + sgn * 14, 204, 10, 5.4, INK)
        tapered(d, (cx + sgn * 11.4, 167), (cx + sgn * 12.4, 173), 19.5, 19.5, VERM)

    body = [(cx - 30, 98), (cx - 26, 130), (cx - 17, 149), (cx + 17, 149), (cx + 26, 130), (cx + 30, 98),
            (cx + 15, 87), (cx - 15, 87)]
    draw_poly(d, body, CREAM)
    draw_poly(d, [(cx - 30, 98), (cx - 26, 130), (cx - 17, 149), (cx - 20, 149), (cx - 21, 100)], CREAM_D)
    draw_poly(d, [(cx + 30, 98), (cx + 26, 130), (cx + 17, 149), (cx + 20, 149), (cx + 21, 100)], CREAM_D)
    draw_poly(d, [(cx - 25, 128), (cx - 17, 148), (cx + 17, 148), (cx + 25, 128), (cx + 22, 126),
                  (cx + 15, 143), (cx - 15, 143), (cx - 22, 126)], VERM)
    draw_poly(d, [(cx - 22, 131), (cx + 22, 131), (cx + 20, 135), (cx - 20, 135)], GOLD)
    draw_poly(d, [(cx - 15, 87), (cx - 3, 112), (cx - 13, 131), (cx - 21, 102)], (250, 244, 232, 255))
    draw_poly(d, [(cx + 15, 87), (cx + 3, 112), (cx + 13, 131), (cx + 21, 102)], (250, 244, 232, 255))
    draw_line(d, [(cx - 15, 89), (cx - 2, 112), (cx - 12, 129)], VERM, 2.6)
    draw_line(d, [(cx + 15, 89), (cx + 2, 112), (cx + 12, 129)], VERM, 2.6)
    draw_poly(d, [(cx - 21, 102), (cx - 13, 131), (cx - 7, 131), (cx - 15, 108)], VERM)
    draw_poly(d, [(cx + 21, 102), (cx + 13, 131), (cx + 7, 131), (cx + 15, 108)], VERM)
    for i, yy in enumerate((106, 118, 130)):
        draw_ellipse(d, cx + (2.6 if i % 2 else -2.6), yy, 2.2, 2.2, GOLD)
    for sgn in (-1, 1):
        draw_ellipse(d, cx + sgn * 28, 93, 11, 7, GOLD)
        draw_ellipse(d, cx + sgn * 28, 93, 6, 3.4, GOLD_L)
        draw_line(d, [(cx + sgn * 22, 96), (cx + sgn * 34, 96)], GOLD_D, 1.2)
    blossom(d, cx, 99, 12, 0.3, VERM, GOLD, 5)
    blossom(d, cx, 99, 5.6, 0.75, (224, 106, 96, 255), VERM_D, 5)

    for sgn in (-1, 1):
        tapered(d, (cx + sgn * 28, 97), (cx + sgn * 43, 118), 15.5, 12, CREAM)
        draw_line(d, [(cx + sgn * 29, 99), (cx + sgn * 42, 117)], CREAM_D, 1.6)
        tapered(d, (cx + sgn * 43, 118), (cx + sgn * 48, 134), 11, 10, SKIN)
        draw_ellipse(d, cx + sgn * 48, 135, 7.6, 6.4, SKIN)
        draw_ellipse(d, cx + sgn * 48, 135, 3.6, 3.0, INK)

    draw_poly(d, [(cx - 8, 72), (cx + 8, 72), (cx + 9, 90), (cx - 9, 90)], SKIN_S)
    draw_ellipse(d, cx, 50, 24, 27, SKIN)

    bangs = [(cx - 24, 44), (cx - 23, 26), (cx - 8, 19), (cx + 9, 20), (cx + 23, 29), (cx + 24, 46),
             (cx + 19, 38), (cx + 15, 45), (cx + 11, 33), (cx + 6, 46), (cx + 1, 31),
             (cx - 5, 45), (cx - 10, 32), (cx - 14, 44), (cx - 19, 36)]
    draw_poly(d, bangs, TEAL)
    draw_poly(d, [(cx - 8, 20), (cx + 10, 20.5), (cx + 17, 25), (cx + 2, 26), (cx - 8, 24)], TEAL_L)
    for sgn in (-1, 1):
        draw_poly(d, [(cx + sgn * 23, 38), (cx + sgn * 27, 58), (cx + sgn * 23, 84), (cx + sgn * 18, 66),
                      (cx + sgn * 16, 44)], TEAL)
        draw_poly(d, [(cx + sgn * 23, 40), (cx + sgn * 25, 60), (cx + sgn * 22, 72), (cx + sgn * 20, 54)], TEAL_D)

    for sgn in (-1, 1):
        ex = cx + sgn * 10
        draw_poly(d, [(ex - 6.2, 50), (ex + 6.2, 48.4), (ex + 6.6, 55), (ex - 5.8, 56.2)], WHITE)
        draw_ellipse(d, ex + sgn * 0.6, 52.2, 3.7, 4.3, TEAL)
        draw_ellipse(d, ex + sgn * 0.6, 52.4, 1.8, 2.5, INK)
        draw_ellipse(d, ex - 1.4, 50.2, 1.3, 1.3, WHITE)
        draw_line(d, [(ex - 7, 47.4), (ex - 1, 45.8), (ex + 6.6, 47.2)], INK, 2.6)
        draw_line(d, [(ex - 6.6, 58.2), (ex, 59.6), (ex + 6.6, 58.4)], INK, 1.1)
        draw_line(d, [(cx + sgn * 5, 42.6), (cx + sgn * 13, 41.0), (cx + sgn * 17, 42.8)], TEAL_D, 1.6)
    soft_blush(img, cx - 16, 58, 5.2, 2.8)
    soft_blush(img, cx + 16, 58, 5.2, 2.8)
    draw_poly(d, [(cx - 2.6, 64.6), (cx + 2.6, 64.6), (cx + 1.6, 66.6), (cx - 1.6, 66.6)], (176, 66, 78, 255))
    draw_line(d, [(cx - 3.4, 63.4), (cx + 3.4, 63.4)], (176, 66, 78, 255), 0.9)

    for sgn in (-1, 1):
        blossom(d, cx + sgn * 21, 31, 8.8, 0.6, BLOSSOM, GOLD)
        blossom(d, cx + sgn * 14, 25, 6.2, 1.1, BLOSSOM_D, GOLD)
    draw_poly(d, [(cx - 10, 19), (cx - 4, 8), (cx, 18), (cx + 5, 7), (cx + 10, 19)], VERM)
    draw_ellipse(d, cx, 17, 3.2, 3.2, GOLD)

    finish(img, os.path.join(OUT, 'boss_miku.png'), (W, H), outline=1.5)


def player_rin():
    W, H = 56, 72
    img = canvas(W, H)
    d = ImageDraw.Draw(img)
    cx = 28

    for sgn in (-1, 1):
        cur = bezier((cx + sgn * 7, 44), (cx + sgn * 17, 54), (cx + sgn * 21, 62), (cx + sgn * 25, 71), 12)
        for i in range(len(cur) - 1):
            t = i / (len(cur) - 1)
            tapered(d, cur[i], cur[i + 1], 7 - 3.6 * t, 6 - 3.2 * t, VERM)
    for sgn in (-1, 1):
        tapered(d, (cx + sgn * 6, 50), (cx + sgn * 6, 60), 11, 10, (250, 244, 232, 255))
        tapered(d, (cx + sgn * 6, 60), (cx + sgn * 6, 66), 10, 9, VERM_D)
        draw_ellipse(d, cx + sgn * 6, 67, 6, 3.2, INK)
        tapered(d, (cx + sgn * 6, 57), (cx + sgn * 6, 59.6), 11.6, 11.6, VERM)
    draw_poly(d, [(cx - 13, 38), (cx + 13, 38), (cx + 12, 51), (cx - 12, 51)], INDIGO_D)
    draw_line(d, [(cx, 40), (cx, 51)], INDIGO_M, 1.4)
    body = [(cx - 12, 20), (cx - 15, 30), (cx - 12, 41), (cx + 12, 41), (cx + 15, 30), (cx + 12, 20)]
    draw_poly(d, body, CREAM)
    draw_poly(d, [(cx - 12, 39), (cx + 12, 39), (cx + 11, 44), (cx - 11, 44)], VERM)
    draw_poly(d, [(cx - 11, 42), (cx + 11, 42), (cx + 10, 43.4), (cx - 10, 43.4)], GOLD)
    draw_poly(d, [(cx - 12, 20), (cx - 4, 32), (cx - 10, 40), (cx - 14, 28)], (250, 244, 232, 255))
    draw_poly(d, [(cx + 12, 20), (cx + 4, 32), (cx + 10, 40), (cx + 14, 28)], (250, 244, 232, 255))
    draw_line(d, [(cx - 11, 22), (cx - 3, 32), (cx - 9, 38)], VERM, 1.6)
    draw_line(d, [(cx + 11, 22), (cx + 3, 32), (cx + 9, 38)], VERM, 1.6)
    for sgn in (-1, 1):
        tapered(d, (cx + sgn * 12, 22), (cx + sgn * 19, 30), 7.4, 5.8, CREAM)
        tapered(d, (cx + sgn * 19, 30), (cx + sgn * 23, 37), 5.8, 4.4, SKIN)
        draw_ellipse(d, cx + sgn * 23, 38, 3.4, 3.0, SKIN)
    draw_poly(d, [(cx - 6, 16), (cx + 6, 16), (cx + 6, 22), (cx - 6, 22)], SKIN_S)
    draw_ellipse(d, cx, 13, 11.6, 12.6, SKIN)
    draw_poly(d, [(cx - 8, 17), (cx + 8, 17), (cx + 6, 23), (cx - 6, 23)], (243, 214, 192, 255))
    bangs = [(cx - 12, 12), (cx - 11, 3), (cx - 3, -0.6), (cx + 7, 0), (cx + 12, 6), (cx + 12, 15),
             (cx + 8, 8), (cx + 4, 12), (cx - 1, 6), (cx - 5, 13), (cx - 9, 8)]
    draw_poly(d, bangs, HAIR_B)
    draw_poly(d, [(cx - 4, 0.4), (cx + 7, 1), (cx + 10, 4.4), (cx - 2, 4)], (253, 245, 200, 255))
    for sgn in (-1, 1):
        draw_poly(d, [(cx + sgn * 11, 8), (cx + sgn * 14, 16), (cx + sgn * 12, 24), (cx + sgn * 9, 16)], HAIR_B)
    for sgn in (-1, 1):
        ex = cx + sgn * 4.6
        draw_ellipse(d, ex, 14.4, 2.0, 2.4, (58, 44, 66, 255))
        draw_ellipse(d, ex - 0.6, 13.6, 0.7, 0.7, WHITE)
        draw_line(d, [(ex - 2.6, 11.4), (ex + 2.6, 11.2)], INK, 1.2)
    soft_blush(img, cx - 7.5, 16.4, 2.4, 1.4)
    soft_blush(img, cx + 7.5, 16.4, 2.4, 1.4)
    draw_poly(d, [(cx - 1.4, 18.4), (cx + 1.4, 18.4), (cx + 0.9, 19.6), (cx - 0.9, 19.6)], (198, 74, 74, 255))
    draw_poly(d, [(cx - 1, 1), (cx - 11, -3.4), (cx - 9.6, 5.4), (cx - 1, 3.2)], WHITE)
    draw_poly(d, [(cx + 1, 1), (cx + 11, -3.4), (cx + 9.6, 5.4), (cx + 1, 3.2)], WHITE)
    draw_poly(d, [(cx - 6, 1.4), (cx - 9.4, -0.6), (cx - 8.8, 4), (cx - 6, 3)], (216, 208, 196, 255))
    draw_poly(d, [(cx + 6, 1.4), (cx + 9.4, -0.6), (cx + 8.8, 4), (cx + 6, 3)], (216, 208, 196, 255))
    draw_ellipse(d, cx, 1.6, 2.6, 2.6, VERM)
    draw_ellipse(d, cx, 1.6, 1.2, 1.2, GOLD_L)
    finish(img, os.path.join(OUT, 'player_rin.png'), (W, H), outline=1.1)


if __name__ == '__main__':
    boss_miku()
    player_rin()
    print('ok')
