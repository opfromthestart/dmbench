#!/usr/bin/env python3
"""LAGTRAIN pixel-art generator.

Draws every sprite / background of ds1214cascade at native 480x640 pixel scale
in a single 26-colour palette, writes preview PNGs to art/, and emits the
palette-RLE atlas to src/15_art_data.js (decoded synchronously at game load).
"""
import os, math, random
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
ART_DIR = os.path.join(ROOT, 'art')
os.makedirs(ART_DIR, exist_ok=True)

# palette letters a..z (must match src/20_art.js COL order)
PALETTE = {
    'a': '#0b0e17', 'b': '#141b2b', 'c': '#1d2a3f', 'd': '#2a3d58', 'e': '#3f5c7a',
    'f': '#61809c', 'g': '#93a9b8', 'h': '#c9d6da', 'i': '#f2eee2', 'j': '#ffd17a',
    'k': '#ff9f43', 'l': '#c76b2c', 'm': '#7a3f2b', 'n': '#4a2a22', 'o': '#d94f5c',
    'p': '#8c2f3f', 'q': '#ff7b8a', 'r': '#39c5bb', 's': '#1f8a8a', 't': '#12555e',
    'u': '#8ff2e6', 'v': '#6fb7d9', 'w': '#3a6ea5', 'x': '#f6c9a8', 'y': '#b77b62',
    'z': '#ffffff',
}
def rgb(hexs):
    hexs = hexs.lstrip('#')
    return (int(hexs[0:2], 16), int(hexs[2:4], 16), int(hexs[4:6], 16))
C = {k: rgb(v) for k, v in PALETTE.items()}
RGB2L = {rgb(v): k for k, v in PALETTE.items()}

# named shortcuts
INK = C['a']; NAVY = C['b']; NAVY2 = C['c']; SLATE = C['d']; STEEL = C['e']; FOG = C['f']
MIST = C['g']; PALE = C['h']; CREAM = C['i']; WARM = C['j']; AMBER = C['k']; RUST = C['l']
BROWN = C['m']; BROWN2 = C['n']; RED = C['o']; DRED = C['p']; PINK = C['q']; TEAL = C['r']
TEAL2 = C['s']; TEAL3 = C['t']; CYAN = C['u']; RAIN = C['v']; BLUE = C['w']; SKIN = C['x']
SKIN2 = C['y']; WHITE = C['z']

# 4x4 Bayer matrix for dithered gradients / glows
BAYER4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]

class Canv:
    def __init__(self, w, h, bg=None):
        self.w, self.h = w, h
        if bg is None:
            self.im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
            self.d = ImageDraw.Draw(self.im)
        else:
            self.im = Image.new('RGBA', (w, h), bg + (255,))
            self.d = ImageDraw.Draw(self.im)
    def px(self, x, y, c):
        x = int(x); y = int(y)
        if 0 <= x < self.w and 0 <= y < self.h:
            self.im.putpixel((x, y), c + (255,))
    def rect(self, x0, y0, x1, y1, c):
        self.d.rectangle([int(x0), int(y0), int(x1), int(y1)], fill=c + (255,))
    def frame(self, x0, y0, x1, y1, c):
        self.d.rectangle([int(x0), int(y0), int(x1), int(y1)], outline=c + (255,))
    def ell(self, x0, y0, x1, y1, c):
        self.d.ellipse([int(x0), int(y0), int(x1), int(y1)], fill=c + (255,))
    def eframe(self, x0, y0, x1, y1, c, w=1):
        self.d.ellipse([int(x0), int(y0), int(x1), int(y1)], outline=c + (255,), width=w)
    def poly(self, pts, c):
        self.d.polygon([(int(x), int(y)) for x, y in pts], fill=c + (255,))
    def line(self, x0, y0, x1, y1, c, w=1):
        self.d.line([int(x0), int(y0), int(x1), int(y1)], fill=c + (255,), width=int(w))
    def paste(self, other, ox, oy):
        self.im.alpha_composite(other.im, (int(ox), int(oy)))
    def dither_band(self, x0, x1, y0, y1, c_top, c_bot, size=4):
        """vertical dither blend from c_top to c_bot inside a rectangle"""
        for y in range(int(y0), int(y1)):
            t = (y - y0) / max(1, (y1 - y0 - 1))
            for x in range(int(x0), int(x1)):
                th = (BAYER4[y % 4][x % 4] + 0.5) / 16.0
                self.px(x, y, c_top if t < th else c_bot)
    def glow(self, cx, cy, r, cols, strength=1.0):
        """dithered radial glow: cols = [bright core .. dim outer]"""
        n = len(cols)
        for y in range(max(0, int(cy - r)), min(self.h, int(cy + r) + 1)):
            for x in range(max(0, int(cx - r)), min(self.w, int(cx + r) + 1)):
                d = math.hypot(x - cx, y - cy) / r
                if d >= 1:
                    continue
                p = ((1 - d) ** 1.6) * strength
                th = (BAYER4[y % 4][x % 4] + 0.5) / 16.0
                if p > th:
                    idx = min(n - 1, int(d * n))
                    self.im.putpixel((x, y), cols[idx] + (255,))
    def to_sprite(self):
        # compute tight bbox of non-transparent pixels
        bbox = self.im.getbbox()
        if bbox is None:
            return {'w': 1, 'h': 1, 'd': '.'}
        x0, y0, x1, y1 = bbox
        w, h = x1 - x0, y1 - y0
        rows = []
        for y in range(y0, y1):
            row = []
            run_c = None; run_n = 0
            for x in range(x0, x1):
                r, g, b, a = self.im.getpixel((x, y))
                if a == 0:
                    ch = '.'
                else:
                    ch = RGB2L.get((r, g, b))
                    if ch is None:
                        # snap to nearest palette colour
                        best = None; bd = 1e9
                        for k, col in C.items():
                            dd = (col[0] - r) ** 2 + (col[1] - g) ** 2 + (col[2] - b) ** 2
                            if dd < bd: bd = dd; best = k
                        ch = best
                if ch == run_c:
                    run_n += 1
                else:
                    if run_c is not None:
                        row.append(run_c + (str(run_n) if run_n > 1 else ''))
                    run_c = ch; run_n = 1
            if run_c is not None:
                row.append(run_c + (str(run_n) if run_n > 1 else ''))
            rows.append(''.join(row))
        return {'w': w, 'h': h, 'd': '/'.join(rows)}
    def save(self, name):
        self.im.save(os.path.join(ART_DIR, name + '.png'))

SPRITES = {}

def add(name, canv, save=True):
    if save:
        canv.save(name)
    SPRITES[name] = canv.to_sprite()

# ============================================================================
#  BULLETS  (bright cores + dark 1px outline -> readable over any backdrop)
# ============================================================================
def make_bullets():
    # drop: cyan teardrop pointing down
    c = Canv(11, 14)
    c.ell(1, 0, 9, 10, INK)
    c.poly([(2, 8), (10, 8), (6, 13), (5, 13)], INK)
    c.ell(2, 1, 8, 9, RAIN)
    c.poly([(3, 7), (9, 7), (6, 12), (5, 12)], RAIN)
    c.ell(3, 2, 6, 6, CYAN)
    c.px(4, 3, WHITE); c.px(3, 4, WHITE)
    c.px(5, 9, TEAL2)
    add('b_drop', c)

    # rain: fast slim streak pointing down
    c = Canv(8, 18)
    c.ell(1, 1, 6, 10, INK)
    c.rect(3, 6, 4, 16, INK)
    c.px(2, 16, INK); c.px(5, 16, INK)
    c.ell(2, 2, 5, 9, RAIN)
    c.rect(3, 6, 4, 15, RAIN)
    c.ell(2, 2, 4, 5, CYAN)
    c.px(3, 3, WHITE)
    add('b_rain', c)

    # tick: amber clock tick dot
    c = Canv(12, 12)
    c.ell(0, 0, 11, 11, INK)
    c.ell(1, 1, 10, 10, AMBER)
    c.ell(2, 2, 9, 9, WARM)
    c.ell(3, 3, 8, 8, CREAM)
    # clock hands
    c.line(5, 5, 5, 3, INK); c.line(5, 5, 7, 5, INK)
    c.px(4, 4, WHITE)
    add('b_tick', c)

    # gear: amber cog
    c = Canv(16, 16)
    for i in range(8):
        a = i * math.pi / 4
        c.ell(7 + math.cos(a) * 6 - 1, 7 + math.sin(a) * 6 - 1, 8 + math.cos(a) * 6 + 1, 8 + math.sin(a) * 6 + 1, INK)
    c.ell(1, 1, 14, 14, INK)
    for i in range(8):
        a = i * math.pi / 4
        c.ell(7 + math.cos(a) * 5.6 - 1, 7 + math.sin(a) * 5.6 - 1, 8 + math.cos(a) * 5.6 + 1, 8 + math.sin(a) * 5.6 + 1, AMBER)
    c.ell(2, 2, 13, 13, AMBER)
    c.ell(3, 3, 12, 12, WARM)
    c.ell(5, 5, 10, 10, CREAM)
    c.ell(6, 6, 9, 9, AMBER)
    c.ell(7, 7, 8, 8, INK)
    c.px(4, 4, WHITE); c.px(5, 4, WARM)
    add('b_gear', c)

    # rail: steel rail segment pointing down
    c = Canv(11, 16)
    c.rect(1, 0, 9, 15, INK)
    c.rect(2, 1, 8, 14, PALE)
    c.rect(3, 1, 5, 14, MIST)
    c.rect(2, 3, 8, 4, STEEL)
    c.rect(2, 11, 8, 12, STEEL)
    c.rect(4, 1, 6, 14, CREAM)
    c.rect(4, 5, 5, 9, FOG)
    c.px(3, 2, WHITE)
    add('b_rail', c)

    # ticket: pink ticket with notch
    c = Canv(14, 11)
    c.rect(0, 0, 13, 10, INK)
    c.rect(1, 1, 12, 9, RED)
    c.rect(1, 1, 12, 8, PINK)
    c.rect(2, 2, 11, 3, CREAM)
    c.rect(4, 1, 5, 9, CREAM)
    c.px(7, 4, DRED); c.px(8, 4, DRED); c.px(9, 4, DRED)
    c.px(7, 6, DRED); c.px(8, 6, DRED); c.px(9, 6, DRED)
    c.px(2, 2, WHITE)
    add('b_ticket', c)

    # spark: 4-point fast spark
    c = Canv(11, 11)
    c.poly([(5, 0), (7, 4), (10, 5), (7, 6), (5, 10), (4, 6), (0, 5), (4, 4)], INK)
    c.poly([(5, 1), (6, 4), (9, 5), (6, 5), (5, 9), (4, 5), (1, 5), (4, 4)], AMBER)
    c.rect(4, 4, 6, 6, CREAM)
    c.px(5, 5, WHITE)
    add('b_spark', c)

    # bubble: cyan bubble
    c = Canv(14, 14)
    c.ell(0, 0, 13, 13, INK)
    c.ell(1, 1, 12, 12, BLUE)
    c.ell(2, 2, 11, 11, RAIN)
    c.ell(3, 3, 9, 9, CYAN)
    c.ell(3, 3, 6, 6, WHITE)
    c.px(9, 9, TEAL)
    c.px(8, 10, TEAL2)
    add('b_bubble', c)

    # player note: teal-white music note shot
    c = Canv(10, 12)
    c.ell(1, 6, 7, 11, INK)
    c.rect(4, 1, 8, 6, INK)
    c.rect(7, 0, 8, 5, INK)
    c.ell(2, 7, 6, 10, TEAL)
    c.ell(3, 8, 5, 9, CYAN)
    c.rect(5, 2, 6, 6, TEAL)
    c.rect(7, 1, 7, 3, CYAN)
    c.px(8, 0, WHITE); c.px(5, 2, WHITE); c.px(3, 8, WHITE)
    add('b_note', c)

def make_icons():
    # heart
    c = Canv(15, 13)
    c.ell(0, 0, 8, 8, INK); c.ell(6, 0, 14, 8, INK)
    c.poly([(0, 5), (14, 5), (7, 12)], INK)
    c.ell(1, 1, 7, 7, RED); c.ell(7, 1, 13, 7, RED)
    c.poly([(1, 5), (13, 5), (7, 11)], RED)
    c.ell(3, 2, 5, 4, PINK)
    c.px(2, 2, WHITE); c.px(3, 2, WHITE)
    c.px(9, 9, DRED); c.px(10, 9, DRED); c.px(8, 10, DRED); c.px(9, 10, DRED)
    add('icon_heart', c)
    # empty heart
    c = Canv(15, 13)
    c.ell(0, 0, 8, 8, INK); c.ell(6, 0, 14, 8, INK)
    c.poly([(0, 5), (14, 5), (7, 12)], INK)
    c.ell(1, 1, 7, 7, NAVY2); c.ell(7, 1, 13, 7, NAVY2)
    c.poly([(1, 5), (13, 5), (7, 11)], NAVY2)
    c.ell(1, 1, 7, 7, INK); c.ell(7, 1, 13, 7, INK)
    c.ell(2, 2, 6, 6, NAVY2); c.ell(8, 2, 12, 6, NAVY2)
    c.poly([(2, 5), (12, 5), (7, 10)], NAVY2)
    add('icon_heart_empty', c)
    # bomb star
    c = Canv(14, 14)
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        r = 6.4 if i % 2 == 0 else 3.0
        pts.append((7 + math.cos(a) * r, 7 + math.sin(a) * r))
    c.poly([(7 + (p[0] - 7) * 1.22, 7 + (p[1] - 7) * 1.22) for p in pts], INK)
    c.poly(pts, AMBER)
    inner = [(7 + (p[0] - 7) * 0.6, 7 + (p[1] - 7) * 0.6) for p in pts]
    c.poly(inner, CREAM)
    c.px(6, 5, WHITE)
    add('icon_bomb', c)
    c = Canv(14, 14)
    c.poly([(7 + (p[0] - 7) * 1.22, 7 + (p[1] - 7) * 1.22) for p in pts], INK)
    c.poly(pts, NAVY2)
    c.poly(inner, NAVY2)
    add('icon_bomb_empty', c)

# ============================================================================
#  CHARACTERS
# ============================================================================
def make_yuki():
    c = Canv(32, 42)
    cx = 16
    # hair back (outline) + long back hair
    c.ell(cx - 10, 1, cx + 10, 21, INK)
    c.poly([(cx - 10, 10), (cx - 12, 30), (cx - 8, 32), (cx - 6, 20)], INK)
    c.poly([(cx + 10, 10), (cx + 12, 30), (cx + 8, 32), (cx + 6, 20)], INK)
    c.ell(cx - 9, 2, cx + 9, 20, NAVY2)
    c.poly([(cx - 9, 11), (cx - 11, 29), (cx - 8, 30), (cx - 6, 20)], NAVY2)
    c.poly([(cx + 9, 11), (cx + 11, 29), (cx + 8, 30), (cx + 6, 20)], NAVY2)
    # hair highlights
    c.line(cx - 7, 4, cx - 4, 3, SLATE); c.line(cx + 4, 3, cx + 7, 4, SLATE)
    # face
    c.ell(cx - 7, 6, cx + 7, 21, INK)
    c.ell(cx - 6, 7, cx + 6, 20, SKIN)
    # hair bangs over forehead
    c.ell(cx - 8, 2, cx + 8, 15, NAVY2)
    c.rect(cx - 8, 10, cx - 6, 14, NAVY2)
    c.rect(cx + 6, 10, cx + 8, 14, NAVY2)
    # bangs fringe
    c.poly([(cx - 7, 10), (cx - 4, 13), (cx - 1, 10), (cx + 2, 13), (cx + 5, 10), (cx + 7, 11), (cx + 7, 7), (cx - 7, 7)], NAVY2)
    c.line(cx - 6, 4, cx - 2, 3, SLATE); c.line(cx + 1, 3, cx + 5, 4, SLATE)
    # side locks framing face
    c.rect(cx - 8, 10, cx - 6, 22, INK); c.rect(cx - 7, 11, cx - 6, 21, NAVY2)
    c.rect(cx + 6, 10, cx + 8, 22, INK); c.rect(cx + 6, 11, cx + 7, 21, NAVY2)
    # eyes (big, dark, tired)
    c.rect(cx - 5, 12, cx - 3, 15, INK); c.rect(cx + 3, 12, cx + 5, 15, INK)
    c.px(cx - 5, 12, WHITE); c.px(cx + 3, 12, WHITE)
    c.px(cx - 4, 14, NAVY); c.px(cx + 4, 14, NAVY)
    c.line(cx - 5, 16, cx - 3, 16, SKIN2); c.line(cx + 3, 16, cx + 5, 16, SKIN2)
    # blush + mouth
    c.px(cx - 5, 17, PINK); c.px(cx + 5, 17, PINK)
    c.rect(cx - 1, 18, cx, 18, BROWN2)
    # red ribbons (twintail ties) at both sides
    c.rect(cx - 13, 18, cx - 10, 20, INK); c.rect(cx - 12, 19, cx - 10, 19, RED); c.px(cx - 12, 18, RED)
    c.rect(cx + 10, 18, cx + 13, 20, INK); c.rect(cx + 10, 19, cx + 12, 19, RED); c.px(cx + 12, 18, RED)
    # braids hanging
    for sx in (-12, 11):
        c.rect(cx + sx, 21, cx + sx + 2, 30, INK)
        for y in range(22, 29, 2):
            c.px(cx + sx + 1, y, NAVY2 if (y // 2) % 2 == 0 else SLATE)
        c.rect(cx + sx, 30, cx + sx + 2, 32, RED)
        c.px(cx + sx + 1, 33, NAVY2)
    # body: white sailor blouse with ink outline
    c.poly([(cx - 8, 21), (cx + 8, 21), (cx + 9, 31), (cx - 9, 31)], INK)
    c.poly([(cx - 7, 22), (cx + 7, 22), (cx + 8, 30), (cx - 8, 30)], CREAM)
    c.rect(cx - 8, 22, cx - 7, 30, PALE)
    # sleeves / arms
    c.poly([(cx - 13, 23), (cx - 8, 22), (cx - 7, 30), (cx - 11, 31)], INK)
    c.poly([(cx + 13, 23), (cx + 8, 22), (cx + 7, 30), (cx + 11, 31)], INK)
    c.poly([(cx - 12, 24), (cx - 8, 23), (cx - 8, 29), (cx - 11, 30)], CREAM)
    c.poly([(cx + 12, 24), (cx + 8, 23), (cx + 8, 29), (cx + 11, 30)], CREAM)
    c.rect(cx - 13, 31, cx - 11, 33, INK); c.rect(cx + 11, 31, cx + 13, 33, INK)
    c.px(cx - 12, 32, SKIN); c.px(cx + 12, 32, SKIN)
    # navy collar
    c.poly([(cx - 7, 22), (cx - 2, 22), (cx, 27), (cx - 5, 25)], INK)
    c.poly([(cx + 7, 22), (cx + 2, 22), (cx, 27), (cx + 5, 25)], INK)
    c.poly([(cx - 6, 23), (cx - 3, 23), (cx - 1, 26), (cx - 5, 24)], NAVY2)
    c.poly([(cx + 6, 23), (cx + 3, 23), (cx + 1, 26), (cx + 5, 24)], NAVY2)
    c.line(cx - 5, 24, cx - 2, 23, PALE); c.line(cx + 5, 24, cx + 2, 23, PALE)
    # red chest ribbon
    c.rect(cx - 1, 26, cx + 1, 30, INK)
    c.rect(cx - 3, 26, cx - 1, 28, RED); c.rect(cx + 2, 26, cx + 4, 28, RED); c.px(cx, 27, PINK)
    c.px(cx, 29, DRED)
    # skirt
    c.poly([(cx - 8, 31), (cx + 8, 31), (cx + 12, 38), (cx - 12, 38)], INK)
    c.poly([(cx - 7, 32), (cx + 7, 32), (cx + 10, 37), (cx - 10, 37)], NAVY2)
    c.line(cx - 6, 33, cx - 8, 37, SLATE); c.line(cx - 2, 33, cx - 3, 37, SLATE)
    c.line(cx + 2, 33, cx + 3, 37, SLATE); c.line(cx + 6, 33, cx + 8, 37, SLATE)
    c.line(cx - 10, 37, cx + 10, 37, SLATE)
    # legs/socks/shoes
    c.rect(cx - 6, 38, cx - 3, 40, INK); c.rect(cx + 3, 38, cx + 6, 40, INK)
    c.rect(cx - 6, 38, cx - 5, 39, CREAM); c.rect(cx + 4, 38, cx + 5, 39, CREAM)
    c.rect(cx - 7, 40, cx - 2, 41, INK); c.rect(cx + 2, 40, cx + 7, 41, INK)
    c.px(cx - 6, 40, BROWN); c.px(cx + 3, 40, BROWN)
    add('yuki_idle', c)

def miku_common(c, cx, frame):
    """Draw Miku body (shared by idle/cast/umbrella frames) on 56x68 canvas."""
    # twintails (flowing teal) behind body
    for side in (-1, 1):
        sx = cx + side * 17
        # big swooping tail
        c.poly([(sx - side * 3, 14), (sx + side * 8, 20), (sx + side * 10, 34), (sx + side * 6, 46),
                (sx + side * 2, 40), (sx + side * 3, 28), (sx - side * 2, 20)], INK)
        c.poly([(sx - side * 2, 15), (sx + side * 7, 21), (sx + side * 8, 34), (sx + side * 5, 43),
                (sx + side * 3, 38), (sx + side * 4, 28), (sx - side * 1, 20)], TEAL)
        # shading strand
        c.line(sx + side * 4, 22, sx + side * 5, 36, TEAL2)
        c.line(sx + side * 5, 24, sx + side * 6, 33, CYAN)
        c.line(sx + side * 2, 18, sx + side * 3, 26, TEAL2)
        c.px(sx + side * 6, 30, WHITE)
        # hair tie
        c.rect(sx - 2, 15, sx + 2, 18, INK)
        c.rect(sx - 1, 16, sx + 1, 17, DRED)
    # legs / thigh-high boots
    c.rect(cx - 8, 47, cx - 2, 61, INK); c.rect(cx + 2, 47, cx + 8, 61, INK)
    c.rect(cx - 7, 48, cx - 3, 52, SKIN); c.rect(cx + 3, 48, cx + 7, 52, SKIN)
    c.rect(cx - 8, 51, cx - 2, 61, NAVY2); c.rect(cx + 2, 51, cx + 8, 61, NAVY2)
    c.rect(cx - 8, 51, cx - 2, 52, TEAL); c.rect(cx + 2, 51, cx + 8, 52, TEAL)
    c.line(cx - 4, 54, cx - 4, 58, SLATE); c.line(cx + 4, 54, cx + 4, 58, SLATE)
    c.rect(cx - 9, 60, cx - 1, 63, INK); c.rect(cx + 1, 60, cx + 9, 63, INK)
    c.rect(cx - 8, 61, cx - 2, 62, SLATE); c.rect(cx + 2, 61, cx + 8, 62, SLATE)
    # skirt: dark with teal trim
    c.poly([(cx - 10, 36), (cx + 10, 36), (cx + 15, 48), (cx - 15, 48)], INK)
    c.poly([(cx - 9, 37), (cx + 9, 37), (cx + 13, 46), (cx - 13, 46)], NAVY2)
    c.line(cx - 13, 46, cx + 13, 46, TEAL)
    c.line(cx - 10, 47, cx + 10, 47, TEAL2)
    c.line(cx - 5, 38, cx - 8, 45, SLATE); c.line(cx + 5, 38, cx + 8, 45, SLATE)
    # torso: white blouse + navy conductor jacket open front
    c.poly([(cx - 9, 23), (cx + 9, 23), (cx + 11, 38), (cx - 11, 38)], INK)
    c.poly([(cx - 8, 24), (cx + 8, 24), (cx + 9, 37), (cx - 9, 37)], CREAM)
    # jacket sides
    c.poly([(cx - 9, 24), (cx - 4, 24), (cx - 5, 37), (cx - 10, 37)], NAVY2)
    c.poly([(cx + 9, 24), (cx + 4, 24), (cx + 5, 37), (cx + 10, 37)], NAVY2)
    c.line(cx - 4, 25, cx - 5, 36, TEAL); c.line(cx + 4, 25, cx + 5, 36, TEAL)
    # gold buttons
    c.px(cx - 6, 28, WARM); c.px(cx - 7, 32, WARM); c.px(cx + 6, 28, WARM); c.px(cx + 7, 32, WARM)
    # teal tie
    c.poly([(cx - 2, 24), (cx + 2, 24), (cx + 3, 29), (cx, 34), (cx - 3, 29)], INK)
    c.poly([(cx - 1, 25), (cx + 1, 25), (cx + 2, 29), (cx, 33), (cx - 2, 29)], TEAL)
    c.px(cx - 1, 26, CYAN); c.px(cx, 29, TEAL2)
    # arms + white gloves (varies by frame)
    if frame == 'cast':  # right arm raised high holding glowing baton
        c.poly([(cx + 9, 25), (cx + 14, 22), (cx + 22, 8), (cx + 25, 10), (cx + 17, 26), (cx + 10, 30)], INK)
        c.poly([(cx + 10, 26), (cx + 14, 24), (cx + 21, 11), (cx + 23, 12), (cx + 16, 26), (cx + 11, 29)], NAVY2)
        c.rect(cx + 21, 8, cx + 25, 11, CREAM)  # glove
        c.rect(cx + 23, 2, cx + 24, 9, INK)
        c.rect(cx + 23, 1, cx + 24, 6, WARM); c.px(cx + 24, 2, WHITE); c.px(cx + 23, 0, AMBER)
        # left arm down
        c.poly([(cx - 9, 25), (cx - 14, 28), (cx - 14, 38), (cx - 11, 39), (cx - 10, 32)], INK)
        c.poly([(cx - 10, 26), (cx - 13, 29), (cx - 13, 37), (cx - 11, 38), (cx - 10, 32)], NAVY2)
        c.rect(cx - 14, 38, cx - 11, 41, CREAM)
    elif frame == 'umb':  # holding a folded teal umbrella like a conductor's baton
        c.poly([(cx - 9, 25), (cx - 14, 29), (cx - 13, 39), (cx - 10, 40), (cx - 9, 32)], INK)
        c.poly([(cx - 10, 26), (cx - 13, 30), (cx - 12, 38), (cx - 10, 39), (cx - 9, 32)], NAVY2)
        c.rect(cx - 14, 39, cx - 11, 42, CREAM)
        c.poly([(cx + 9, 25), (cx + 14, 28), (cx + 19, 37), (cx + 16, 40), (cx + 11, 32)], INK)
        c.poly([(cx + 10, 26), (cx + 13, 29), (cx + 18, 37), (cx + 16, 39), (cx + 11, 32)], NAVY2)
        c.rect(cx + 15, 37, cx + 19, 41, CREAM)  # glove gripping
        # folded canopy + shaft
        c.line(cx + 20, 30, cx + 24, 56, INK)
        c.poly([(cx + 18, 30), (cx + 24, 32), (cx + 25, 48), (cx + 23, 52), (cx + 21, 46)], INK)
        c.poly([(cx + 19, 31), (cx + 23, 33), (cx + 24, 47), (cx + 23, 50), (cx + 21, 45)], TEAL)
        c.line(cx + 21, 34, cx + 22, 46, TEAL2)
        c.px(cx + 22, 33, CYAN); c.px(cx + 23, 50, WARM); c.px(cx + 24, 54, AMBER)
        c.px(cx + 19, 28, WARM); c.px(cx + 18, 29, WARM)
    else:  # idle (two variants: baton lowered left/right)
        c.poly([(cx - 9, 25), (cx - 14, 29), (cx - 13, 39), (cx - 10, 40), (cx - 9, 32)], INK)
        c.poly([(cx - 10, 26), (cx - 13, 30), (cx - 12, 38), (cx - 10, 39), (cx - 9, 32)], NAVY2)
        c.rect(cx - 14, 39, cx - 11, 42, CREAM)
        c.poly([(cx + 9, 25), (cx + 14, 27), (cx + 16, 36), (cx + 13, 38), (cx + 11, 31)], INK)
        c.poly([(cx + 10, 26), (cx + 13, 28), (cx + 15, 36), (cx + 13, 37), (cx + 11, 31)], NAVY2)
        c.rect(cx + 13, 37, cx + 16, 40, CREAM)
        if frame == 'idle1':
            c.rect(cx + 14, 32, cx + 15, 38, INK); c.rect(cx + 14, 32, cx + 15, 36, WARM)
        else:
            c.rect(cx - 14, 35, cx - 13, 41, INK); c.rect(cx - 14, 36, cx - 13, 40, WARM)
    # head
    c.ell(cx - 10, 4, cx + 10, 25, INK)
    c.ell(cx - 9, 5, cx + 9, 24, SKIN)
    # teal hair bangs
    c.ell(cx - 10, 2, cx + 10, 16, TEAL)
    c.poly([(cx - 9, 12), (cx - 6, 15), (cx - 3, 11), (cx, 15), (cx + 3, 11), (cx + 6, 15), (cx + 9, 12), (cx + 9, 6), (cx - 9, 6)], TEAL)
    c.line(cx - 7, 5, cx - 3, 4, CYAN); c.line(cx + 2, 4, cx + 6, 5, CYAN)
    c.line(cx - 7, 12, cx - 5, 14, TEAL2); c.line(cx + 5, 12, cx + 7, 14, TEAL2)
    # side locks
    c.rect(cx - 11, 9, cx - 9, 24, INK); c.rect(cx - 10, 10, cx - 9, 23, TEAL)
    c.rect(cx + 9, 9, cx + 11, 24, INK); c.rect(cx + 9, 10, cx + 10, 23, TEAL)
    c.px(cx - 10, 14, CYAN); c.px(cx + 9, 14, CYAN)
    # conductor cap
    c.poly([(cx - 10, 5), (cx - 8, 0), (cx + 8, 0), (cx + 10, 5)], INK)
    c.poly([(cx - 9, 4), (cx - 7, 1), (cx + 7, 1), (cx + 9, 4)], NAVY2)
    c.rect(cx - 9, 4, cx + 9, 5, WARM)
    c.line(cx - 10, 6, cx + 10, 6, SLATE)
    # cap emblem
    c.rect(cx - 2, 2, cx + 2, 3, INK); c.px(cx - 1, 2, TEAL); c.px(cx, 2, CYAN); c.px(cx + 1, 2, TEAL)
    # visor
    c.poly([(cx - 10, 6), (cx - 6, 8), (cx + 6, 8), (cx + 10, 6), (cx + 8, 9), (cx - 8, 9)], INK)
    # eyes: big teal with ink lash
    c.rect(cx - 6, 13, cx - 2, 17, INK); c.rect(cx + 2, 13, cx + 6, 17, INK)
    c.rect(cx - 5, 14, cx - 3, 16, TEAL); c.rect(cx + 3, 14, cx + 5, 16, TEAL)
    c.px(cx - 5, 14, WHITE); c.px(cx + 3, 14, WHITE)
    c.px(cx - 5, 15, CYAN); c.px(cx + 3, 15, CYAN)
    # lash line
    c.line(cx - 7, 12, cx - 2, 12, INK); c.line(cx + 2, 12, cx + 7, 12, INK)
    # blush + smile
    c.px(cx - 6, 19, PINK); c.px(cx - 5, 19, PINK); c.px(cx + 5, 19, PINK); c.px(cx + 6, 19, PINK)
    c.rect(cx - 1, 20, cx + 1, 21, DRED); c.px(cx, 21, PINK); c.px(cx - 3, 20, SKIN2); c.px(cx + 3, 20, SKIN2)

def make_miku():
    for frame, name in [('idle0', 'miku0'), ('idle1', 'miku1'), ('cast', 'miku_cast'), ('umb', 'miku_umb')]:
        c = Canv(58, 68)
        miku_common(c, 29, frame)
        add(name, c)

def make_teto():
    for fr in (0, 1):
        c = Canv(46, 56)
        cx = 23
        # red twin drills
        for side in (-1, 1):
            bx = cx + side * 12
            c.ell(bx - 5, 12, bx + 5, 26, INK)
            c.ell(bx - 4, 13, bx + 4, 25, RED)
            # spiral cone
            c.poly([(bx + side * 2, 18), (bx + side * 12, 26), (bx + side * 9, 38), (bx + side * 5, 42), (bx + side * 3, 32)], INK)
            c.poly([(bx + side * 2, 19), (bx + side * 10, 27), (bx + side * 8, 37), (bx + side * 5, 40), (bx + side * 3, 31)], RED)
            for k in range(3):
                c.line(bx + side * (4 + k * 2), 23 + k * 5, bx + side * (7 + k), 26 + k * 5, DRED)
                c.px(bx + side * (6 + k * 2), 24 + k * 5, PINK)
            c.px(bx + side * 10, 28, PINK)
        # body uniform
        c.poly([(cx - 9, 26), (cx + 9, 26), (cx + 11, 40), (cx - 11, 40)], INK)
        c.poly([(cx - 8, 27), (cx + 8, 27), (cx + 9, 39), (cx - 9, 39)], SLATE)
        c.poly([(cx - 7, 28), (cx + 7, 28), (cx, 36)], NAVY2)
        c.line(cx - 7, 28, cx, 36, RED); c.line(cx + 7, 28, cx, 36, RED)
        c.rect(cx - 1, 30, cx + 1, 38, RED)
        for y in (30, 34, 38):
            c.px(cx - 6, y, WARM); c.px(cx + 6, y, WARM)
        # arms
        c.poly([(cx - 9, 28), (cx - 15, 31), (cx - 13, 40), (cx - 10, 40), (cx - 9, 33)], INK)
        c.poly([(cx + 9, 28), (cx + 15, 31), (cx + 13, 40), (cx + 10, 40), (cx + 9, 33)], INK)
        c.poly([(cx - 10, 29), (cx - 14, 32), (cx - 12, 39), (cx - 10, 39), (cx - 9, 33)], SLATE)
        c.poly([(cx + 10, 29), (cx + 14, 32), (cx + 12, 39), (cx + 10, 39), (cx + 9, 33)], SLATE)
        c.rect(cx - 15, 40, cx - 12, 43, INK); c.rect(cx + 11, 40, cx + 14, 43, INK)
        c.px(cx - 14, 41, SKIN); c.px(cx + 12, 41, SKIN)
        # skirt
        c.poly([(cx - 9, 39), (cx + 9, 39), (cx + 13, 48), (cx - 13, 48)], INK)
        c.poly([(cx - 8, 40), (cx + 8, 40), (cx + 11, 47), (cx - 11, 47)], NAVY2)
        c.line(cx - 11, 46, cx + 11, 46, RED)
        # legs/boots
        c.rect(cx - 7, 48, cx - 2, 54, INK); c.rect(cx + 2, 48, cx + 7, 54, INK)
        c.rect(cx - 6, 48, cx - 3, 51, CREAM); c.rect(cx + 3, 48, cx + 6, 51, CREAM)
        c.rect(cx - 8, 53, cx - 1, 55, NAVY2); c.rect(cx + 1, 53, cx + 8, 55, NAVY2)
        # head
        c.ell(cx - 9, 4, cx + 9, 24, INK)
        c.ell(cx - 8, 5, cx + 8, 23, SKIN)
        # red hair
        c.ell(cx - 9, 2, cx + 9, 15, RED)
        c.poly([(cx - 8, 11), (cx - 5, 14), (cx - 2, 10), (cx + 1, 14), (cx + 4, 10), (cx + 7, 13), (cx + 8, 6), (cx - 8, 6)], RED)
        c.line(cx - 6, 4, cx - 2, 3, PINK); c.line(cx + 2, 3, cx + 6, 4, PINK)
        c.rect(cx - 10, 9, cx - 8, 23, INK); c.rect(cx - 9, 10, cx - 8, 22, RED)
        c.rect(cx + 8, 9, cx + 10, 23, INK); c.rect(cx + 8, 10, cx + 9, 22, RED)
        # small cap
        c.rect(cx - 6, 1, cx + 6, 4, INK); c.rect(cx - 5, 2, cx + 5, 3, NAVY2)
        c.px(cx, 2, WARM)
        # eyes: red
        c.rect(cx - 5, 13, cx - 2, 16, INK); c.rect(cx + 2, 13, cx + 5, 16, INK)
        c.rect(cx - 4, 14, cx - 3, 15, RED); c.rect(cx + 3, 14, cx + 4, 15, RED)
        c.px(cx - 4, 14, WHITE); c.px(cx + 3, 14, WHITE)
        c.line(cx - 6, 12, cx - 2, 12, INK); c.line(cx + 2, 12, cx + 6, 12, INK)
        c.px(cx - 5, 18, PINK); c.px(cx + 5, 18, PINK)
        c.rect(cx - 1, 19, cx + 1, 20, DRED)
        add('teto' + str(fr), c)

def make_pigeon():
    for fr in (0, 1):
        c = Canv(22, 18)
        # body
        c.ell(3, 6, 17, 15, INK)
        c.ell(4, 7, 16, 14, MIST)
        c.ell(5, 8, 12, 13, PALE)
        # head
        c.ell(13, 3, 20, 10, INK)
        c.ell(14, 4, 19, 9, PALE)
        c.px(17, 6, INK); c.px(18, 6, SKIN2)
        # beak
        c.poly([(19, 6), (21, 7), (19, 8)], AMBER)
        c.px(19, 7, INK)
        # eye
        c.px(17, 5, RED); c.px(16, 5, INK)
        # tail
        c.poly([(4, 8), (0, 10), (1, 13), (6, 12)], INK)
        c.poly([(4, 9), (1, 11), (2, 12), (5, 11)], STEEL)
        # wing
        if fr == 0:
            c.poly([(6, 6), (12, 2), (15, 5), (10, 10), (5, 10)], INK)
            c.poly([(7, 6), (12, 3), (14, 5), (10, 9), (6, 9)], STEEL)
            c.line(8, 5, 11, 4, FOG)
        else:
            c.poly([(6, 8), (10, 12), (14, 13), (10, 9), (5, 7)], INK)
            c.poly([(7, 8), (10, 11), (13, 12), (10, 9), (6, 8)], FOG)
            c.line(8, 9, 11, 11, STEEL)
        # wing white bar
        c.px(9, 8 if fr == 1 else 6, PALE)
        # feet
        c.px(10, 15, AMBER); c.px(12, 15, AMBER); c.px(10, 16, RED)
        add('pigeon' + str(fr), c)

def make_passenger():
    for fr in (0, 1):
        c = Canv(32, 44)
        cx = 16
        # umbrella canopy: wide red dome on a steel shaft
        canopy = [(16, 0), (7, 3), (3, 7), (1, 9), (2, 10), (5, 9), (8, 11), (11, 9), (14, 11), (16, 9),
                  (18, 11), (21, 9), (24, 11), (27, 9), (30, 10), (31, 9), (29, 7), (25, 3)]
        c.poly([(16 + (x - 16) * 1.06, 1 + (y - 5) * 1.12 if y > 5 else y - 1) for x, y in canopy], INK)
        c.poly(canopy, RED)
        c.poly([(16, 1), (8, 3), (4, 7), (2, 9), (5, 8), (8, 10), (11, 8), (14, 10), (16, 8)], PINK)
        c.poly([(16, 1), (10, 5), (6, 8), (12, 7), (15, 5)], DRED)
        c.line(16, 1, 16, 9, CREAM)
        c.line(10, 2, 9, 8, DRED); c.line(22, 2, 23, 8, DRED)
        c.px(16, 0, INK); c.px(16, 0, CREAM)
        # shaft + handle
        c.line(16, 9, 16, 23, INK)
        if fr == 1:
            c.line(16, 2, 18, 4, INK)
        # head / hood
        c.ell(cx - 5, 12, cx + 5, 22, INK)
        c.ell(cx - 4, 13, cx + 4, 21, SKIN2)
        c.ell(cx - 6, 10, cx + 6, 17, INK); c.ell(cx - 5, 11, cx + 5, 16, NAVY2)
        c.px(cx - 2, 17, INK); c.px(cx + 2, 17, INK)
        c.px(cx - 3, 19, PINK); c.px(cx + 3, 19, PINK)
        # scarf
        c.rect(cx - 5, 21, cx + 5, 23, INK); c.rect(cx - 4, 21, cx + 4, 22, TEAL)
        c.rect(cx + 3, 22, cx + 5, 26, INK); c.rect(cx + 4, 22, cx + 4, 25, TEAL)
        # coat
        c.poly([(cx - 7, 22), (cx + 7, 22), (cx + 8, 36), (cx - 8, 36)], INK)
        c.poly([(cx - 6, 23), (cx + 6, 23), (cx + 7, 35), (cx - 7, 35)], STEEL)
        c.line(cx, 23, cx, 35, INK)
        c.rect(cx - 6, 30, cx + 6, 31, RED)
        c.px(cx - 3, 26, WARM); c.px(cx - 3, 29, WARM); c.px(cx + 3, 26, WARM)
        # arm to umbrella shaft
        c.rect(cx + 4, 25, cx + 10, 27, INK); c.rect(cx + 5, 25, cx + 9, 26, STEEL)
        c.px(cx + 9, 26, SKIN2)
        # legs walk frames
        if fr == 0:
            c.rect(cx - 6, 36, cx - 3, 41, INK); c.rect(cx + 2, 36, cx + 5, 41, INK)
            c.rect(cx - 6, 36, cx - 4, 38, NAVY2); c.rect(cx + 2, 36, cx + 4, 38, NAVY2)
            c.rect(cx - 7, 41, cx - 2, 43, INK); c.rect(cx + 2, 41, cx + 7, 43, INK)
        else:
            c.rect(cx - 7, 36, cx - 4, 40, INK); c.rect(cx + 1, 36, cx + 4, 42, INK)
            c.rect(cx - 7, 36, cx - 5, 37, NAVY2); c.rect(cx + 1, 36, cx + 3, 38, NAVY2)
            c.rect(cx - 9, 40, cx - 4, 42, INK); c.rect(cx + 1, 42, cx + 6, 44, INK)
        # suitcase
        if fr == 0:
            c.rect(cx - 14, 30, cx - 9, 39, INK); c.rect(cx - 13, 31, cx - 10, 38, BROWN); c.px(cx - 12, 32, WARM)
        add('passenger' + str(fr), c)

def make_semaphore():
    c = Canv(34, 56)
    cx = 17
    # base/pole
    c.rect(cx - 3, 12, cx + 3, 52, INK); c.rect(cx - 2, 13, cx + 2, 51, STEEL); c.rect(cx - 2, 13, cx - 1, 51, FOG)
    c.poly([(cx - 8, 52), (cx + 8, 52), (cx + 10, 55), (cx - 10, 55)], INK)
    c.poly([(cx - 7, 52), (cx + 7, 52), (cx + 8, 54), (cx - 8, 54)], SLATE)
    # lamp housing at pivot (pivot at local (17,18) => y-10 from sprite center)
    c.ell(cx - 8, 4, cx + 8, 20, INK)
    c.ell(cx - 7, 5, cx + 7, 19, AMBER)
    c.ell(cx - 6, 6, cx + 6, 18, WARM)
    c.ell(cx - 4, 7, cx + 4, 15, CREAM)
    c.px(cx - 3, 8, WHITE); c.px(cx - 2, 8, WHITE)
    # red rim
    c.rect(cx - 7, 10, cx + 7, 11, RED); c.rect(cx - 7, 18, cx + 7, 19, DRED)
    # hazard stripes on base
    for i in range(4):
        c.rect(cx - 7 + i * 4, 46, cx - 5 + i * 4, 50, WARM)
    # signal plate
    c.rect(cx - 5, 26, cx + 5, 34, INK); c.rect(cx - 4, 27, cx + 4, 33, NAVY2)
    c.rect(cx - 2, 29, cx + 2, 31, TEAL)
    add('semaphore', c)

def make_clock_face():
    c = Canv(48, 48)
    cx = 24
    c.ell(0, 0, 47, 47, INK)
    c.ell(1, 1, 46, 46, BROWN)
    c.ell(2, 2, 45, 45, AMBER)
    c.ell(4, 4, 43, 43, INK)
    c.ell(5, 5, 42, 42, CREAM)
    c.ell(6, 6, 41, 41, WARM)
    c.ell(7, 7, 40, 40, CREAM)
    # ticks
    for i in range(12):
        a = i * math.pi / 6
        r0 = 14 if i % 3 else 12
        x0 = cx + math.cos(a) * r0; y0 = cx + math.sin(a) * r0
        x1 = cx + math.cos(a) * 17; y1 = cy = 24 + math.sin(a) * 17 if False else 24 + math.sin(a) * 17
        c.line(x0, y0, x1, y1, INK if i % 3 == 0 else BROWN)
    # inner ring
    c.eframe(10, 10, 38, 38, PALE)
    # numerals as tiny marks (12,3,6,9)
    for dx, dy in [(0, -13), (13, 0), (0, 13), (-13, 0)]:
        c.rect(cx + dx - 1, 24 + dy - 1, cx + dx + 1, 24 + dy + 1, BROWN)
    # center pivot
    c.ell(cx - 3, 21, cx + 3, 27, INK); c.ell(cx - 2, 22, cx + 2, 26, AMBER)
    # highlight
    c.px(10, 9, WHITE); c.px(11, 8, WHITE); c.px(12, 8, WHITE)
    add('clock_face', c)

def make_luggage():
    c = Canv(48, 30)
    # cart platform
    c.rect(2, 20, 46, 25, INK)
    c.rect(3, 21, 45, 24, SLATE)
    c.rect(3, 21, 45, 22, STEEL)
    # suitcase 1 (big, rust) with straps
    c.rect(7, 5, 27, 21, INK)
    c.rect(8, 6, 26, 20, RUST)
    c.rect(8, 6, 26, 8, BROWN)
    c.rect(8, 18, 26, 20, BROWN)
    c.rect(11, 5, 13, 21, BROWN2)
    c.rect(21, 5, 23, 21, BROWN2)
    c.rect(14, 3, 20, 6, INK); c.rect(15, 4, 19, 5, STEEL)
    c.px(9, 9, WARM); c.px(25, 9, WARM)
    # suitcase 2 (smaller, teal-ish steel) stacked behind/right
    c.rect(29, 9, 43, 21, INK)
    c.rect(30, 10, 42, 20, STEEL)
    c.rect(30, 10, 42, 12, FOG)
    c.rect(30, 18, 42, 20, SLATE)
    c.rect(34, 8, 38, 10, INK); c.rect(35, 9, 37, 9, MIST)
    c.rect(35, 13, 37, 17, TEAL2)
    c.px(31, 13, WARM)
    # wheels
    for wx in (8, 17, 31, 40):
        c.ell(wx - 3, 24, wx + 3, 30, INK)
        c.ell(wx - 2, 25, wx + 2, 29, NAVY2)
        c.px(wx, 27, MIST)
    # motion dust
    c.px(1, 27, FOG); c.px(3, 29, FOG)
    add('luggage', c)

def make_gate():
    c = Canv(36, 36)
    cx = 18
    # ticket machine body
    c.poly([(4, 6), (32, 6), (34, 30), (2, 30)], INK)
    c.poly([(5, 7), (31, 7), (32, 29), (4, 29)], CREAM)
    c.rect(4, 7, 32, 12, INK); c.rect(5, 8, 31, 11, RED)
    c.rect(6, 9, 30, 10, PINK)
    c.rect(7, 14, 21, 23, INK); c.rect(8, 15, 20, 22, NAVY2)
    c.rect(9, 16, 19, 17, TEAL); c.px(10, 19, WARM); c.px(13, 19, WARM)
    c.rect(23, 15, 30, 26, INK); c.rect(24, 16, 29, 25, STEEL)
    c.rect(25, 17, 28, 18, MIST); c.px(26, 21, INK); c.rect(25, 22, 28, 23, INK)
    # top sign
    c.rect(11, 1, 25, 6, INK); c.rect(12, 2, 24, 5, TEAL2); c.px(14, 3, CREAM); c.px(17, 3, CREAM); c.px(20, 3, CREAM)
    c.rect(17, 0, 19, 1, INK)
    # ticket slot mouth at bottom
    c.rect(8, 27, 28, 32, INK); c.rect(9, 28, 27, 31, NAVY2); c.rect(11, 29, 25, 30, INK)
    # pink ticket peeking out
    c.rect(14, 28, 21, 32, PINK); c.rect(15, 29, 20, 31, CREAM); c.px(17, 30, RED)
    # side turnstile arm
    c.rect(31, 20, 35, 23, INK); c.rect(32, 21, 34, 22, WARM)
    add('gate', c)

def make_cloud():
    for fr in (0, 1):
        c = Canv(96, 46)
        # cloud shape: layered bunks
        lumps = [(8, 20, 34, 42), (24, 10, 56, 42), (44, 4, 76, 40), (62, 12, 92, 42), (30, 20, 64, 46), (52, 22, 86, 46)]
        if fr == 1:
            lumps = [(10, 22, 36, 42), (26, 8, 58, 42), (46, 6, 78, 40), (60, 14, 90, 42), (28, 22, 62, 46), (54, 24, 88, 46)]
        for (x0, y0, x1, y1) in lumps:
            c.ell(x0 - 1, y0 - 1, x1 + 1, y1 + 1, INK)
        for (x0, y0, x1, y1) in lumps:
            c.ell(x0, y0, x1, y1, SLATE)
        for (x0, y0, x1, y1) in lumps:
            c.ell(x0 + 2, y0 + 2, x1 - 3, y1 - 6, STEEL)
        # highlights on top lumps
        c.ell(30, 12, 52, 24, FOG); c.ell(50, 8, 68, 18, FOG); c.ell(14, 24, 30, 32, FOG)
        c.ell(34, 14, 46, 20, MIST); c.ell(54, 10, 64, 15, MIST)
        # under-shadow
        c.rect(20, 40, 88, 44, NAVY2); c.rect(26, 43, 80, 45, NAVY2)
        # top shine
        c.px(48, 7, PALE); c.px(40, 13, PALE)
        add('cloud' + str(fr), c)

def make_crane():
    for fr in (0, 1):
        c = Canv(28, 22)
        # origami crane pointing right
        # body diamond
        c.poly([(3, 12), (14, 7), (25, 11), (15, 16)], INK)
        c.poly([(4, 12), (14, 8), (24, 11), (15, 15)], CREAM)
        c.poly([(5, 12), (14, 9), (20, 11), (14, 13)], PALE)
        if fr == 0:
            c.px(19, 10, PINK); c.px(20, 10, PINK)
        else:
            c.px(16, 9, PINK); c.px(17, 9, PINK)
        # head/neck (right) & tail (left)
        c.poly([(22, 11), (27, 6), (28, 7), (25, 12)], INK)
        c.poly([(23, 11), (27, 7), (27, 8), (24, 11)], CREAM)
        c.poly([(4, 12), (0, 7), (1, 12), (4, 14)], INK)
        c.poly([(3, 12), (1, 8), (2, 12), (4, 13)], PALE)
        # wing
        if fr == 0:
            c.poly([(10, 9), (14, 0), (21, 3), (17, 10)], INK)
            c.poly([(11, 8), (15, 1), (20, 4), (17, 9)], CREAM)
            c.line(15, 2, 18, 4, PINK)
            c.poly([(12, 8), (15, 4), (17, 6), (15, 9)], PALE)
        else:
            c.poly([(10, 11), (17, 16), (24, 15), (17, 12)], INK)
            c.poly([(11, 11), (17, 15), (22, 14), (17, 12)], CREAM)
            c.line(16, 13, 20, 14, PINK)
        # sad eyes
        c.px(23, 9, INK)
        add('crane' + str(fr), c)

def make_gear_orb():
    c = Canv(24, 24)
    cx = 12
    for i in range(8):
        a = i * math.pi / 4
        c.ell(cx + math.cos(a) * 9 - 2, cx + math.sin(a) * 9 - 2, cx + math.cos(a) * 9 + 2, cx + math.sin(a) * 9 + 2, INK)
    c.ell(2, 2, 21, 21, INK)
    for i in range(8):
        a = i * math.pi / 4
        c.ell(cx + math.cos(a) * 8.4 - 1, cx + math.sin(a) * 8.4 - 1, cx + math.cos(a) * 8.4 + 1, cx + math.sin(a) * 8.4 + 1, AMBER)
    c.ell(3, 3, 20, 20, AMBER)
    c.ell(4, 4, 19, 19, WARM)
    c.ell(6, 6, 17, 17, BROWN)
    c.ell(8, 8, 15, 15, INK)
    c.ell(9, 9, 14, 14, WARM)
    c.ell(11, 11, 12, 12, INK)
    c.px(6, 6, CREAM); c.px(7, 5, CREAM)
    add('gear_orb', c)

def make_train():
    c = Canv(72, 28)
    # body: cream upper, teal stripe, navy lower; nose on the right
    c.poly([(2, 6), (64, 6), (70, 12), (70, 22), (2, 22)], INK)
    c.poly([(3, 7), (63, 7), (68, 12), (68, 21), (3, 21)], CREAM)
    c.rect(3, 16, 68, 19, TEAL2)
    c.rect(3, 18, 68, 19, TEAL3)
    c.rect(3, 19, 68, 21, NAVY2)
    # roofline
    c.rect(3, 5, 64, 7, INK); c.rect(4, 6, 63, 6, SLATE)
    # windows
    for wx in (6, 18, 30, 42, 54):
        c.rect(wx, 9, wx + 9, 15, INK); c.rect(wx + 1, 10, wx + 8, 14, WARM)
        c.rect(wx + 1, 10, wx + 8, 11, CREAM)
        c.rect(wx + 4, 9, wx + 5, 15, INK)
        c.px(wx + 2, 13, AMBER)
    # front cab window
    c.poly([(65, 10), (68, 13), (68, 15), (65, 15)], INK); c.poly([(66, 11), (67, 13), (67, 14), (66, 14)], CYAN)
    # headlight
    c.ell(67, 16, 71, 20, INK); c.ell(68, 17, 70, 19, WARM); c.px(69, 18, WHITE)
    # stripe + doors
    c.rect(14, 7, 15, 20, INK); c.rect(26, 7, 27, 20, INK)
    # wheels
    for wx in (12, 24, 44, 56):
        c.ell(wx - 4, 20, wx + 4, 27, INK)
        c.ell(wx - 3, 21, wx + 3, 26, SLATE)
        c.px(wx, 23, MIST); c.px(wx - 1, 23, MIST)
    # undercarriage
    c.rect(4, 22, 60, 24, INK)
    add('train', c)

def make_portraits():
    # ---- Yuki portrait 84x104
    c = Canv(84, 104)
    c.rect(0, 0, 83, 103, DRED)
    # window glow background
    c.rect(6, 6, 77, 97, p if False else C['p'])
    c.rect(10, 10, 73, 93, BROWN2)
    c.dither_band(10, 74, 10, 40, BROWN2, DRED)
    # rain streaks on window
    for i in range(16):
        x = 12 + i * 4
        c.line(x, 12 + (i * 7) % 20, x - 2, 30 + (i * 5) % 16, C['p'])
    # long dark hair mass
    c.ell(10, 8, 74, 96, INK)
    c.poly([(12, 40), (6, 96), (24, 104), (30, 60)], INK)
    c.poly([(72, 40), (78, 96), (60, 104), (54, 60)], INK)
    c.ell(12, 10, 72, 92, NAVY2)
    c.poly([(13, 42), (8, 94), (24, 100), (29, 60)], NAVY2)
    c.poly([(71, 42), (76, 94), (60, 100), (55, 60)], NAVY2)
    # hair highlights
    for i in range(5):
        c.line(20 + i * 11, 14 + i, 18 + i * 11, 40 + i * 2, SLATE)
    c.line(22, 16, 24, 30, STEEL); c.line(58, 16, 56, 30, STEEL)
    # shoulders / blouse
    c.poly([(16, 86), (68, 86), (82, 104), (2, 104)], INK)
    c.poly([(18, 88), (66, 88), (78, 103), (6, 103)], CREAM)
    c.poly([(26, 88), (58, 88), (62, 104), (22, 104)], INK)
    c.poly([(28, 90), (56, 90), (59, 103), (25, 103)], PALE)
    # collar
    c.poly([(26, 88), (42, 104), (20, 104)], NAVY2)
    c.poly([(58, 88), (42, 104), (64, 104)], NAVY2)
    c.line(28, 90, 40, 102, PALE); c.line(56, 90, 44, 102, PALE)
    # red ribbon
    c.poly([(42, 96), (34, 92), (33, 100)], RED)
    c.poly([(42, 96), (50, 92), (51, 100)], RED)
    c.rect(40, 94, 44, 98, INK); c.rect(41, 95, 43, 97, PINK)
    # neck
    c.rect(36, 82, 48, 90, INK); c.rect(37, 82, 47, 89, SKIN2)
    # face
    c.ell(22, 24, 62, 78, INK)
    c.ell(24, 26, 60, 76, SKIN)
    # shading cheek
    c.rect(24, 48, 28, 68, SKIN2); c.rect(56, 44, 60, 70, SKIN2)
    # bangs (stop above the eyes)
    c.ell(20, 14, 64, 46, NAVY2)
    c.poly([(20, 32), (27, 41), (33, 30), (40, 41), (47, 30), (54, 41), (61, 32), (63, 38), (63, 24), (20, 24)], NAVY2)
    c.line(28, 20, 34, 16, SLATE); c.line(48, 16, 56, 20, SLATE); c.line(40, 14, 40, 22, SLATE)
    c.line(21, 33, 27, 40, INK); c.line(27, 40, 33, 30, INK); c.line(33, 30, 39, 40, INK)
    c.line(39, 40, 45, 30, INK); c.line(45, 30, 51, 40, INK); c.line(51, 40, 59, 32, INK)
    # side locks
    c.rect(16, 34, 26, 84, INK); c.rect(17, 36, 24, 82, NAVY2); c.line(20, 40, 18, 78, SLATE)
    c.rect(58, 34, 68, 84, INK); c.rect(60, 36, 67, 82, NAVY2); c.line(64, 40, 66, 78, SLATE)
    # ribbon ties
    c.rect(15, 80, 27, 86, INK); c.rect(16, 81, 26, 85, RED); c.px(20, 83, PINK)
    c.rect(57, 80, 69, 86, INK); c.rect(58, 81, 68, 85, RED); c.px(64, 83, PINK)
    # braids down front
    c.rect(18, 86, 30, 100, INK); c.rect(20, 88, 28, 99, NAVY2)
    c.line(22, 90, 26, 96, SLATE); c.line(26, 90, 22, 96, SLATE)
    # eyes: large, glassy, a little weary
    for ex in (30, 47):
        # sclera
        c.rect(ex + 1, 49, ex + 11, 61, INK)
        c.rect(ex + 2, 50, ex + 10, 60, CREAM)
        # iris + pupil
        c.rect(ex + 3, 51, ex + 9, 60, TEAL2)
        c.rect(ex + 4, 52, ex + 8, 59, NAVY2)
        c.rect(ex + 5, 53, ex + 7, 58, INK)
        c.rect(ex + 4, 52, ex + 6, 54, WHITE)
        c.px(ex + 8, 58, STEEL)
        # upper lash line only
        c.rect(ex, 47, ex + 12, 48, INK)
        c.px(ex - 1, 49, INK); c.px(ex + 12, 49, INK)
        # lower lid hint
        c.rect(ex + 2, 61, ex + 10, 61, SKIN2)
    # eyebrows (worried)
    c.line(30, 43, 39, 41, BROWN2); c.line(50, 41, 59, 43, BROWN2)
    # blush
    c.rect(26, 66, 32, 68, PINK); c.rect(52, 66, 58, 68, PINK)
    c.px(27, 67, SKIN2)
    # nose + small mouth
    c.px(42, 66, SKIN2); c.px(43, 67, SKIN2)
    c.rect(40, 71, 46, 72, BROWN2); c.px(39, 71, BROWN2); c.px(47, 71, BROWN2)
    # highlight on hair
    c.line(36, 20, 44, 20, STEEL); c.px(38, 21, CYAN); c.px(46, 21, CYAN)
    add('portrait_yuki', c)

    # ---- Miku portrait 84x104
    c = Canv(84, 104)
    c.rect(0, 0, 83, 103, TEAL3)
    c.rect(6, 6, 77, 97, TEAL3)
    c.dither_band(10, 74, 10, 50, TEAL3, NAVY2)
    # neon rings bg
    c.eframe(14, 12, 70, 68, TEAL2)
    c.eframe(20, 18, 64, 62, TEAL3)
    for i in range(12):
        a = i * math.pi / 6
        c.px(42 + math.cos(a) * 27, 40 + math.sin(a) * 27, TEAL)
    # twintails (sides)
    c.poly([(14, 28), (4, 40), (2, 74), (10, 96), (20, 88), (18, 60), (24, 42)], INK)
    c.poly([(15, 30), (6, 42), (4, 72), (10, 92), (17, 86), (16, 60), (21, 42)], TEAL)
    c.poly([(70, 28), (80, 40), (82, 74), (74, 96), (64, 88), (66, 60), (60, 42)], INK)
    c.poly([(69, 30), (78, 42), (80, 72), (74, 92), (67, 86), (68, 60), (63, 42)], TEAL)
    for i in range(4):
        c.line(10 + i * 3, 42 + i * 4, 8 + i * 3, 70 + i * 3, TEAL2)
        c.line(74 - i * 3, 42 + i * 4, 76 - i * 3, 70 + i * 3, TEAL2)
    c.line(12, 36, 8, 60, CYAN); c.line(72, 36, 76, 60, CYAN)
    c.px(10, 44, WHITE); c.px(74, 44, WHITE); c.px(8, 70, TEAL2); c.px(76, 70, TEAL2)
    # hair ties
    c.rect(12, 26, 22, 32, INK); c.rect(13, 27, 21, 31, DRED)
    c.rect(62, 26, 72, 32, INK); c.rect(63, 27, 71, 31, DRED)
    # shoulders: white blouse + navy jacket + teal tie
    c.poly([(16, 88), (68, 88), (82, 104), (2, 104)], INK)
    c.poly([(18, 90), (66, 90), (78, 103), (6, 103)], CREAM)
    c.poly([(10, 94), (30, 90), (32, 104), (4, 104)], NAVY2)
    c.poly([(74, 94), (54, 90), (52, 104), (80, 104)], NAVY2)
    c.line(30, 90, 31, 104, TEAL); c.line(54, 90, 53, 104, TEAL)
    c.px(22, 98, WARM); c.px(58, 98, WARM)
    c.poly([(42, 90), (36, 104), (48, 104)], INK)
    c.poly([(42, 92), (38, 103), (46, 103)], TEAL)
    c.line(42, 94, 40, 100, CYAN)
    # neck
    c.rect(36, 80, 48, 92, INK); c.rect(37, 82, 47, 91, SKIN2)
    # head
    c.ell(22, 22, 62, 78, INK)
    c.ell(24, 24, 60, 76, SKIN)
    c.rect(24, 48, 28, 66, SKIN2); c.rect(56, 44, 60, 68, SKIN2)
    # bangs (teal) + side locks
    c.ell(18, 12, 66, 52, TEAL)
    c.poly([(19, 36), (26, 46), (33, 33), (40, 46), (47, 33), (54, 46), (61, 34), (64, 40), (64, 24), (19, 24)], TEAL)
    c.line(26, 20, 34, 16, CYAN); c.line(48, 16, 56, 20, CYAN); c.line(38, 14, 46, 14, CYAN)
    c.line(20, 36, 26, 44, TEAL2); c.line(26, 44, 32, 33, TEAL2); c.line(32, 33, 39, 45, TEAL2)
    c.line(39, 45, 46, 33, TEAL2); c.line(46, 33, 53, 45, TEAL2)
    c.rect(14, 32, 24, 86, INK); c.rect(15, 34, 22, 84, TEAL); c.line(18, 40, 16, 78, CYAN)
    c.rect(60, 32, 70, 86, INK); c.rect(62, 34, 69, 84, TEAL); c.line(66, 40, 68, 78, CYAN)
    # conductor cap
    c.poly([(18, 24), (22, 6), (62, 6), (66, 24)], INK)
    c.poly([(20, 22), (24, 8), (60, 8), (64, 22)], NAVY2)
    c.rect(20, 20, 64, 26, INK)
    c.rect(21, 21, 63, 24, WARM)
    c.rect(21, 22, 63, 23, AMBER)
    c.px(42, 22, TEAL); c.px(40, 22, WHITE); c.px(44, 22, TEAL)
    c.poly([(14, 26), (22, 28), (62, 28), (70, 26), (64, 31), (20, 31)], INK)
    c.line(22, 28, 62, 28, SLATE)
    # emblem on cap
    c.rect(36, 10, 48, 17, INK); c.rect(37, 11, 47, 16, TEAL2)
    c.rect(40, 12, 44, 15, WARM); c.px(42, 13, WHITE)
    # eyes: big teal
    for ex in (28, 46):
        c.rect(ex, 50, ex + 12, 64, INK)
        c.rect(ex + 1, 52, ex + 11, 61, CREAM)
        c.rect(ex + 3, 52, ex + 9, 62, TEAL)
        c.rect(ex + 4, 53, ex + 8, 59, TEAL2)
        c.rect(ex + 4, 52, ex + 7, 54, CYAN)
        c.rect(ex + 4, 52, ex + 5, 53, WHITE)
        c.rect(ex + 7, 59, ex + 9, 61, TEAL2)
        c.line(ex - 1, 49, ex + 12, 48, INK); c.line(ex + 9, 48, ex + 13, 47, INK)
    # eyebrows (confident)
    c.line(28, 44, 37, 42, TEAL2); c.line(48, 42, 57, 44, TEAL2)
    # blush + open smile
    c.rect(24, 68, 30, 70, PINK); c.rect(54, 68, 60, 70, PINK)
    c.poly([(37, 71), (47, 71), (45, 76), (39, 76)], INK)
    c.poly([(39, 72), (45, 72), (44, 75), (40, 75)], PINK)
    c.rect(41, 72, 43, 73, CREAM)
    c.px(42, 66, SKIN2)
    add('portrait_miku', c)

# ============================================================================
#  BACKGROUNDS (480x640)
# ============================================================================
from PIL import ImageFont
try:
    FONT = ImageFont.load_default()
except Exception:
    FONT = None

def pixtext(c, x, y, s, col, scale=1):
    if FONT is None:
        return
    tmp = Image.new('RGBA', (len(s) * 7 + 4, 13), (0, 0, 0, 0))
    d = ImageDraw.Draw(tmp)
    d.text((1, 0), s, font=FONT, fill=col + (255,))
    if scale != 1:
        tmp = tmp.resize((tmp.width * scale, tmp.height * scale), Image.NEAREST)
    c.im.alpha_composite(tmp, (int(x), int(y)))

def grad_stops(c, stops):
    """Dithered vertical gradient. stops = [(y, color), ...]"""
    for y in range(c.h):
        # find segment
        seg = 0
        while seg < len(stops) - 1 and y >= stops[seg + 1][0]:
            seg += 1
        y0, c0 = stops[seg]
        if seg < len(stops) - 1:
            y1, c1 = stops[seg + 1]
            t = (y - y0) / max(1, (y1 - y0))
        else:
            c1 = c0; t = 0
        for x in range(c.w):
            th = (BAYER4[y % 4][x % 4] + 0.5) / 16.0
            col = c1 if t > th else c0
            c.im.putpixel((x, y), col + (255,))

def stars(c, n, x0, x1, y0, y1, rnd):
    for _ in range(n):
        x = rnd.randint(x0, x1); y = rnd.randint(y0, y1)
        col = rnd.choice([PALE, MIST, CREAM, FOG])
        c.px(x, y, col)
        if rnd.random() < 0.18:
            c.px(x - 1, y, FOG); c.px(x + 1, y, FOG); c.px(x, y - 1, MIST); c.px(x, y + 1, MIST)

def bg_cloud(c, cx, cy, w, h, col, hi, rnd, lumps=6):
    for i in range(lumps):
        t = i / max(1, lumps - 1)
        ex = cx - w / 2 + t * w
        ey = cy + math.sin(t * math.pi) * -h * 0.25
        rw = rnd.uniform(0.22, 0.4) * w
        rh = rnd.uniform(0.5, 1.0) * h
        c.ell(ex - rw, ey - rh, ex + rw, ey + rh, col)
    for i in range(lumps):
        t = i / max(1, lumps - 1)
        ex = cx - w / 2 + t * w
        ey = cy + math.sin(t * math.pi) * -h * 0.25
        rw = rnd.uniform(0.12, 0.22) * w
        rh = rnd.uniform(0.16, 0.3) * h
        if rnd.random() < 0.8:
            c.ell(ex - rw, ey - rh - rh * 0.5, ex + rw, ey - rh * 0.5, hi)

def hill(c, pts, col):
    pts = list(pts) + [(pts[-1][0], c.h), (pts[0][0], c.h)]
    c.poly(pts, col)

def town(c, x0, x1, base, rnd, col=NAVY, win=WARM):
    x = x0
    while x < x1:
        w = rnd.randint(10, 24)
        h = rnd.randint(14, 42)
        c.rect(x, base - h, x + w, base, col)
        if rnd.random() < 0.7:
            c.poly([(x - 1, base - h), (x + w // 2, base - h - rnd.randint(4, 10)), (x + w + 1, base - h)], col)
        # windows
        for wy in range(base - h + 4, base - 3, 7):
            for wx in range(x + 2, x + w - 2, 5):
                if rnd.random() < 0.38:
                    c.px(wx, wy, win if rnd.random() < 0.7 else AMBER)
                    if rnd.random() < 0.3:
                        c.px(wx + 1, wy, win)
        x += w + rnd.randint(0, 4)

def power_pole(c, x, top, col=NAVY2, hi=SLATE):
    c.rect(x - 1, top, x + 1, 470, col)
    c.rect(x - 1, top, x - 1, 470, hi)
    c.rect(x - 10, top + 6, x + 10, top + 8, col)
    c.rect(x - 8, top + 14, x + 8, top + 16, col)
    for dx in (-9, 9):
        c.rect(x + dx, top + 3, x + dx + 1, top + 7, col)
        c.rect(x + dx, top + 11, x + dx + 1, top + 15, col)

def wire(c, pts, col=NAVY2):
    # quadratic-ish sagging polyline between two points
    (x0, y0), (x1, y1), sag = pts
    prev = None
    for i in range(0, 65):
        t = i / 64.0
        x = x0 + (x1 - x0) * t
        y = y0 + (y1 - y0) * t + math.sin(t * math.pi) * sag
        if prev:
            c.line(prev[0], prev[1], x, y, col)
        prev = (x, y)

def rails(c, y0=584, base=INK, ballast=NAVY2, sleeper=BROWN2, rail_hi=PALE, rail_mid=STEEL, rail_lo=FOG):
    # ballast bed
    c.rect(0, y0, c.w, c.h, base)
    c.dither_band(0, c.w, y0, y0 + 14, base, ballast)
    # sleepers
    for i in range(0, 18):
        x = -10 + i * 29
        c.poly([(x, y0 + 12), (x + 18, y0 + 12), (x + 22, y0 + 18), (x + 4, y0 + 18)], sleeper)
        c.poly([(x + 20, y0 + 34), (x + 40, y0 + 34), (x + 46, y0 + 42), (x + 26, y0 + 42)], sleeper)
    # two rails (far & near) drawn as horizontal bands with sleepers crossing
    for ry, th in ((y0 + 22, 5), (y0 + 44, 6)):
        c.rect(0, ry, c.w, ry + th, INK)
        c.rect(0, ry + 1, c.w, ry + 2, rail_hi)
        c.rect(0, ry + 2, c.w, ry + th - 1, rail_mid)
        c.rect(0, ry + th - 1, c.w, ry + th, rail_lo)
        for sx in range(0, c.w, 64):
            c.px(sx + 12, ry + 1, WHITE); c.px(sx + 13, ry + 1, WHITE)

def puddle(c, cx, cy, rx, ry, rnd, cols):
    c.ell(cx - rx, cy - ry, cx + rx, cy + ry, cols[0])
    c.ell(cx - rx + 2, cy - ry + 1, cx + rx - 2, cy + ry - 1, cols[1])
    for _ in range(int(rx * 0.6)):
        x = rnd.randint(cx - rx + 3, cx + rx - 3)
        y = rnd.randint(cy - ry + 2, cy + ry - 2)
        if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 0.7:
            c.px(x, y, rnd.choice(cols[2:]))

def lamp_glow(c, x, y, r, core=CREAM):
    c.glow(x, y, r, [WARM, AMBER, RUST, BROWN], 0.85)
    c.ell(x - 4, y - 4, x + 4, y + 4, INK)
    c.ell(x - 3, y - 3, x + 3, y + 3, AMBER)
    c.ell(x - 2, y - 2, x + 2, y + 2, WARM)
    c.ell(x - 1, y - 1, x + 1, y + 1, core)

def cat_sitting(c, x, y, col=INK, eye=WARM):
    # small sitting cat silhouette (x,y = bottom centre)
    c.ell(x - 6, y - 10, x + 6, y, col)
    c.ell(x - 5, y - 18, x + 5, y - 8, col)
    c.poly([(x - 5, y - 16), (x - 4, y - 22), (x - 1, y - 17)], col)
    c.poly([(x + 5, y - 16), (x + 4, y - 22), (x + 1, y - 17)], col)
    c.line(x + 5, y - 3, x + 11, y - 8, col)
    c.line(x + 6, y - 2, x + 12, y - 5, col)
    c.px(x - 3, y - 14, eye); c.px(x + 3, y - 14, eye)

def bg_station():
    c = Canv(480, 640, NAVY)
    grad_stops(c, [(0, NAVY), (100, NAVY2), (210, SLATE), (300, NAVY2), (350, NAVY), (380, INK)])
    rnd = random.Random(11)
    stars(c, 70, 0, 479, 0, 170, rnd)
    # clouds
    bg_cloud(c, 120, 150, 190, 34, NAVY2, SLATE, rnd, 5)
    bg_cloud(c, 380, 120, 220, 30, NAVY2, SLATE, rnd, 5)
    bg_cloud(c, 250, 210, 260, 28, NAVY2, NAVY2, rnd, 6)
    # distant hills
    hill(c, [(0, 356), (60, 330), (140, 344), (230, 318), (320, 340), (400, 322), (480, 344)], NAVY2)
    hill(c, [(0, 380), (90, 356), (200, 372), (300, 350), (390, 366), (480, 352)], NAVY)
    # far town lights
    for i in range(26):
        x = rnd.randint(150, 470); y = rnd.randint(352, 372)
        c.px(x, y, rnd.choice([WARM, AMBER, RUST, WARM]))
    # wires + poles
    power_pole(c, 300, 190)
    power_pole(c, 470, 150)
    wire(c, ((300, 198), (480, 160), 24), NAVY2)
    wire(c, ((0, 196), (300, 198), 30), NAVY2)
    wire(c, ((300, 206), (480, 150), 22), NAVY2)
    # --- left: station house + clock tower ---
    # tower body
    c.rect(34, 232, 108, 340, INK)
    c.rect(37, 236, 105, 338, SLATE)
    c.rect(37, 236, 44, 338, STEEL)
    c.rect(98, 236, 105, 338, NAVY2)
    # tower roof
    c.poly([(30, 236), (71, 196), (112, 236)], INK)
    c.poly([(36, 233), (71, 200), (106, 233)], BROWN2)
    c.poly([(44, 230), (71, 204), (98, 230)], SLATE)
    c.rect(68, 186, 74, 202, INK); c.rect(69, 188, 73, 200, SLATE)
    c.px(71, 184, WARM); c.px(71, 185, AMBER)
    # clock dial
    c.ell(46, 238, 96, 288, INK)
    c.ell(48, 240, 94, 286, BROWN)
    c.ell(50, 242, 92, 284, CREAM)
    c.ell(52, 244, 90, 282, PALE)
    c.ell(53, 245, 89, 281, CREAM)
    for i in range(12):
        a = i * math.pi / 6
        c.line(71 + math.cos(a) * 14, 262 + math.sin(a) * 14, 71 + math.cos(a) * 18, 262 + math.sin(a) * 18, BROWN2 if i % 3 else INK)
    # hands at 5:00 (minute up, hour toward 5 o'clock = 150deg)
    c.line(71, 262, 71, 248, INK, 2)
    c.line(71, 262, 71 + math.cos(math.pi * 150 / 180) * 11, 262 + math.sin(math.pi * 150 / 180) * 11, INK, 3)
    c.ell(69, 260, 73, 264, BROWN)
    # tower windows
    for wy in (300, 320):
        c.rect(62, wy, 80, wy + 12, INK); c.rect(64, wy + 2, 78, wy + 11, NAVY2)
        c.rect(64, wy + 2, 70, wy + 11, WARM if wy == 300 else NAVY2)
        c.px(66, wy + 6, CREAM)
    # station house body
    c.poly([(0, 330), (0, 356), (200, 360), (240, 340), (210, 320), (120, 322)], INK)
    c.poly([(0, 334), (118, 326), (206, 324), (232, 340), (196, 354), (0, 350)], NAVY2)
    c.poly([(0, 340), (120, 332), (204, 330), (222, 340), (192, 348), (0, 344)], SLATE)
    c.rect(0, 352, 226, 472, INK)
    c.rect(2, 354, 222, 470, SLATE)
    c.rect(2, 354, 12, 470, NAVY2)
    c.rect(2, 462, 222, 470, NAVY2)
    # station windows (warm)
    for wx in (18, 54, 130, 168):
        c.rect(wx, 378, wx + 26, 420, INK)
        c.rect(wx + 2, 380, wx + 24, 418, WARM)
        c.rect(wx + 2, 380, wx + 24, 384, BROWN)
        c.rect(wx + 12, 380, wx + 14, 418, INK)
        c.rect(wx + 2, 398, wx + 24, 400, INK)
        c.rect(wx + 3, 382, wx + 8, 392, CREAM)
        c.px(wx + 6, 408, AMBER)
    # station sign board
    c.rect(84, 360, 126, 376, INK); c.rect(86, 362, 124, 374, NAVY2); pixtext(c, 88, 363, "5:00", CREAM)
    # door
    c.rect(88, 424, 124, 470, INK); c.rect(90, 426, 122, 470, BROWN2)
    c.rect(96, 432, 116, 448, NAVY2); c.rect(98, 434, 114, 446, WARM)
    c.px(118, 452, WARM)
    # canopy on right
    c.poly([(250, 66), (480, 52), (480, 74), (250, 84)], INK)
    c.poly([(254, 68), (480, 56), (480, 70), (254, 80)], NAVY2)
    c.line(254, 69, 480, 57, SLATE)
    c.rect(446, 76, 458, 472, INK); c.rect(448, 78, 456, 470, SLATE); c.rect(448, 78, 451, 470, STEEL)
    c.rect(262, 80, 270, 130, INK); c.rect(263, 82, 269, 128, STEEL)
    # hanging lamps
    lamp_glow(c, 420, 104, 52)
    lamp_glow(c, 330, 100, 42)
    # lamp post on platform left-mid
    c.rect(196, 380, 202, 472, INK); c.rect(197, 382, 201, 470, SLATE)
    lamp_glow(c, 199, 376, 40)
    # fence / bench right
    c.rect(316, 444, 380, 450, INK); c.rect(318, 446, 378, 449, BROWN)
    c.rect(322, 450, 326, 472, INK); c.rect(370, 450, 374, 472, INK)
    c.rect(316, 430, 380, 436, INK); c.rect(318, 432, 378, 435, BROWN)
    c.rect(322, 436, 326, 446, INK); c.rect(370, 436, 374, 446, INK)
    # platform
    c.rect(0, 470, 480, 586, INK)
    c.rect(0, 471, 480, 560, NAVY2)
    c.rect(0, 471, 480, 476, STEEL)
    c.rect(0, 476, 480, 479, SLATE)
    # floor tile seams
    for x in range(0, 480, 40):
        c.line(x, 480, x - 8, 558, NAVY2)
    c.rect(0, 558, 480, 564, BROWN)
    for x in range(0, 480, 16):
        c.rect(x + 2, 559, x + 10, 563, WARM if (x // 16) % 3 else AMBER)
    c.rect(0, 564, 480, 586, INK); c.rect(0, 566, 480, 584, NAVY)
    c.line(0, 566, 480, 566, SLATE)
    # puddles on platform
    puddle(c, 120, 520, 34, 8, rnd, [NAVY2, SLATE, STEEL, FOG, WARM])
    puddle(c, 300, 536, 46, 9, rnd, [NAVY2, TEAL3, TEAL2, CYAN, WARM])
    puddle(c, 410, 506, 28, 6, rnd, [NAVY2, SLATE, STEEL, WARM, AMBER])
    puddle(c, 60, 546, 24, 5, rnd, [NAVY2, SLATE, FOG, AMBER])
    # lamp reflections
    for i in range(40):
        x = rnd.randint(398, 442); y = rnd.randint(492, 556)
        if rnd.random() < 0.55:
            c.px(x, y, rnd.choice([AMBER, RUST, WARM, BROWN]))
    cat_sitting(c, 372, 556)
    # rails foreground
    rails(c, 584, INK, NAVY2, BROWN2)
    add('bg_station', c, save=True)

def bg_boss():
    c = Canv(480, 640, INK)
    grad_stops(c, [(0, INK), (90, NAVY), (210, NAVY2), (320, NAVY2), (400, DRED), (470, INK)])
    rnd = random.Random(23)
    stars(c, 60, 0, 479, 0, 140, rnd)
    bg_cloud(c, 90, 120, 170, 30, NAVY2, NAVY2, rnd, 5)
    bg_cloud(c, 400, 100, 180, 28, NAVY2, NAVY2, rnd, 5)
    # dark gothic arches at sides
    for side in (0, 1):
        x0 = 0 if side == 0 else 360
        c.poly([(x0, 60), (x0 + 60, 60), (x0 + 60, 96), (x0 + 34, 96), (x0 + 34, 300), (x0, 300)], INK)
        c.poly([(x0 + (10 if side else 10), 62), (x0 + 56, 62), (x0 + 56, 90), (x0 + 30, 90), (x0 + 30, 300), (x0 + 6, 300)], NAVY2)
        c.line(x0 + 30 if side == 0 else x0 + 30, 92, x0 + 30, 300, SLATE)
    # stained-glass side windows
    for wx in (52, 428):
        c.ell(wx - 26, 128, wx + 26, 180, INK)
        c.rect(wx - 26, 154, wx + 26, 300, INK)
        c.ell(wx - 23, 131, wx + 23, 177, TEAL3)
        c.rect(wx - 23, 154, wx + 23, 296, TEAL3)
        c.ell(wx - 18, 136, wx + 18, 172, TEAL2)
        c.rect(wx - 18, 154, wx + 18, 290, TEAL2)
        for k in range(5):
            c.rect(wx - 14, 160 + k * 26, wx + 14, 178 + k * 26, TEAL3 if k % 2 else NAVY2)
            c.px(wx - 8 + k * 4, 168 + k * 26, AMBER)
            c.px(wx + 6 - k * 3, 172 + k * 26, RAIN)
        c.line(wx, 132, wx, 296, INK); c.line(wx - 22, 190, wx + 22, 190, INK); c.line(wx - 22, 250, wx + 22, 250, INK)
    # pillars with lanterns
    for px in (20, 448):
        c.rect(px, 60, px + 12, 500, INK)
        c.rect(px + 2, 64, px + 10, 498, SLATE)
        c.rect(px + 2, 64, px + 4, 498, STEEL)
        c.rect(px - 4, 470, px + 16, 480, INK)
        c.rect(px - 2, 472, px + 14, 478, BROWN)
    lamp_glow(c, 38, 172, 46)
    lamp_glow(c, 442, 172, 46)
    # roof truss
    c.poly([(0, 0), (480, 0), (480, 40), (420, 40), (240, 74), (60, 40), (0, 40)], INK)
    c.poly([(20, 0), (460, 0), (460, 22), (240, 52), (20, 22)], NAVY2)
    c.line(60, 36, 240, 66, SLATE); c.line(420, 36, 240, 66, SLATE)
    # --- giant clock tower window behind the boss ---
    cx, cy = 240, 255
    for r, col in ((124, INK), (121, BROWN), (118, AMBER), (115, BROWN), (112, INK), (110, SLATE), (108, NAVY2)):
        c.ell(cx - r, cy - r, cx + r, cy + r, col)
    # gear teeth around rim
    for i in range(28):
        a = i * 2 * math.pi / 28
        x = cx + math.cos(a) * 127; y = cy + math.sin(a) * 127
        c.ell(x - 4, y - 4, x + 4, y + 4, BROWN)
        x2 = cx + math.cos(a) * 125; y2 = cy + math.sin(a) * 125
        c.ell(x2 - 2, y2 - 2, x2 + 2, y2 + 2, AMBER)
    # dial disc: dithered dark
    r = 108
    for y in range(cy - r, cy + r + 1):
        for x in range(cx - r, cx + r + 1):
            if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                d = math.hypot(x - cx, y - cy) / r
                th = (BAYER4[y % 4][x % 4] + 0.5) / 16
                if d > 0.82:
                    c.px(x, y, BROWN2 if d > 0.93 else (NAVY2 if th > d - 0.82 else NO if False else NAVY2))
                elif th > d:
                    c.px(x, y, NAVY2)
                else:
                    c.px(x, y, NAVY)
    # thin inner rings + faint tick marks
    c.eframe(cx - 100, cy - 100, cx + 100, cy + 100, BROWN2)
    c.eframe(cx - 92, cy - 92, cx + 92, cy + 92, NAVY2)
    for i in range(12):
        a = i * math.pi / 6
        c.line(cx + math.cos(a) * 90, cy + math.sin(a) * 90, cx + math.cos(a) * 104, cy + math.sin(a) * 104, BROWN2)
    # glass shine
    c.line(cx - 56, cy - 80, cx - 84, cy - 44, STEEL)
    c.px(cx - 60, cy - 78, FOG)
    # floor: dark flagstones with perspective + reflection
    c.rect(0, 500, 480, 586, INK)
    c.rect(0, 500, 480, 560, NAVY2)
    c.rect(0, 500, 480, 504, SLATE)
    for i in range(-6, 12):
        c.line(240 + i * 42, 504, 240 + i * 84, 560, NAVY)
    for y in (520, 540):
        c.line(0, y, 480, y, NAVY)
    # red carpet strip
    c.poly([(196, 504), (284, 504), (310, 584), (170, 584)], INK)
    c.poly([(200, 506), (280, 506), (304, 582), (176, 582)], DRED)
    c.line(204, 510, 186, 578, RED); c.line(276, 510, 294, 578, RED)
    # puddles / glow reflections
    puddle(c, 110, 540, 44, 9, rnd, [NAVY2, SLATE, STEEL, AMBER, WARM])
    puddle(c, 370, 548, 48, 10, rnd, [NAVY2, TEAL3, TEAL2, CYAN])
    puddle(c, 250, 566, 36, 6, rnd, [DRED, RED, AMBER, WARM, CREAM])
    # rails foreground
    rails(c, 584, INK, NAVY, BROWN2)
    # tiny glow reflections on rails
    for i in range(24):
        x = rnd.randint(60, 420)
        c.px(x, 606 + rnd.randint(0, 18), rnd.choice([AMBER, RUST, TEAL2, TEAL]))
    add('bg_boss', c, save=True)

def draw_rabbit_cloud(c, cx, cy, rnd):  # decorative cloud bank
    bg_cloud(c, cx, cy, 200, 30, SLATE, FOG, rnd, 5)

def bg_title():
    c = Canv(480, 640, NAVY)
    grad_stops(c, [(0, INK), (50, NAVY), (120, NAVY2), (200, SLATE), (270, STEEL), (320, RUST), (352, AMBER), (372, BROWN), (392, SLATE), (430, NAVY2), (470, INK), (640, INK)])
    rnd = random.Random(37)
    stars(c, 90, 0, 479, 0, 140, rnd)
    # moon with soft glow and craters
    c.glow(420, 58, 52, [PALE, MIST, STEEL, SLATE], 0.55)
    c.ell(400, 38, 440, 78, INK)
    c.ell(402, 40, 438, 76, CREAM)
    c.ell(404, 42, 436, 74, PALE)
    c.ell(408, 46, 417, 55, MIST); c.ell(424, 56, 432, 64, MIST)
    c.ell(414, 62, 420, 67, STEEL); c.px(410, 48, WHITE); c.px(411, 49, WHITE)
    # clouds
    bg_cloud(c, 100, 210, 240, 36, SLATE, STEEL, rnd, 6)
    bg_cloud(c, 380, 190, 250, 34, SLATE, STEEL, rnd, 6)
    bg_cloud(c, 220, 260, 300, 32, STEEL, FOG, rnd, 6)
    bg_cloud(c, 110, 300, 220, 26, RUST, AMBER, rnd, 5)
    bg_cloud(c, 390, 306, 220, 26, RUST, AMBER, rnd, 5)
    # distant hills
    hill(c, [(0, 360), (70, 332), (150, 348), (240, 322), (330, 344), (410, 328), (480, 348)], NAVY2)
    hill(c, [(0, 384), (100, 366), (220, 382), (320, 362), (420, 378), (480, 366)], NAVY)
    # far town
    town(c, 0, 130, 396, rnd)
    town(c, 360, 480, 400, rnd)
    # power poles + wires
    power_pole(c, 22, 300)
    power_pole(c, 462, 280)
    wire(c, ((22, 308), (462, 292), 24), NAVY2)
    wire(c, ((22, 316), (462, 300), 18), NAVY2)
    # clock tower (right of centre)
    c.rect(296, 268, 368, 470, INK)
    c.rect(300, 272, 364, 468, SLATE)
    c.rect(300, 272, 310, 468, STEEL)
    c.rect(356, 272, 364, 468, NAVY2)
    c.poly([(288, 272), (332, 214), (376, 272)], INK)
    c.poly([(296, 268), (332, 220), (368, 268)], BROWN2)
    c.poly([(306, 265), (332, 228), (358, 265)], DRED)
    c.rect(329, 198, 336, 222, INK); c.rect(330, 200, 335, 220, SLATE)
    c.px(332, 194, WARM); c.px(332, 195, AMBER); c.px(332, 196, WARM)
    # clock dial with warm backlight
    c.glow(332, 316, 48, [WARM, AMBER, RUST, BROWN], 0.65)
    c.ell(304, 288, 360, 344, INK)
    c.ell(306, 290, 358, 342, BROWN)
    c.ell(308, 292, 356, 340, AMBER)
    c.ell(310, 294, 354, 338, CREAM)
    c.ell(312, 296, 352, 336, WARM)
    c.ell(313, 297, 351, 335, CREAM)
    for i in range(12):
        a = i * math.pi / 6
        c.line(332 + math.cos(a) * 16, 316 + math.sin(a) * 16, 332 + math.cos(a) * 20, 316 + math.sin(a) * 20, BROWN2 if i % 3 else INK)
    # hands at 5:00
    c.line(332, 316, 332, 300, INK, 2)
    c.line(332, 316, 332 + math.cos(math.pi * 150 / 180) * 13, 316 + math.sin(math.pi * 150 / 180) * 13, INK, 3)
    c.ell(330, 314, 334, 318, BROWN)
    # tower lit windows
    for wy in (356, 386, 420):
        c.rect(320, wy, 344, wy + 18, INK); c.rect(322, wy + 2, 342, wy + 16, WARM if wy != 386 else NAVY2)
        c.rect(331, wy + 2, 333, wy + 16, INK)
        if wy != 386:
            c.rect(324, wy + 4, 329, wy + 12, CREAM)
    # station house (left)
    c.poly([(0, 356), (40, 340), (200, 336), (232, 356), (206, 374), (0, 374)], INK)
    c.poly([(0, 360), (44, 344), (196, 340), (224, 356), (200, 370), (0, 370)], NAVY2)
    c.poly([(0, 364), (50, 348), (192, 344), (214, 356), (194, 364), (0, 364)], DRED)
    c.rect(0, 372, 214, 472, INK)
    c.rect(2, 374, 210, 470, SLATE)
    c.rect(2, 374, 12, 470, STEEL)
    c.rect(2, 462, 210, 470, NAVY2)
    for wx in (18, 66, 118, 162):
        c.rect(wx, 390, wx + 32, 442, INK)
        c.rect(wx + 2, 392, wx + 30, 440, WARM)
        c.rect(wx + 2, 392, wx + 30, 396, RUST)
        c.rect(wx + 15, 392, wx + 17, 440, INK)
        c.rect(wx + 2, 414, wx + 30, 416, INK)
        c.rect(wx + 4, 394, wx + 11, 408, CREAM)
        c.rect(wx + 19, 420, wx + 27, 434, AMBER)
        # curtain silhouette
        c.rect(wx + 2, 392, wx + 8, 440, RUST)
    # station sign
    c.rect(74, 374, 142, 390, INK); c.rect(76, 376, 140, 388, NAVY2)
    pixtext(c, 79, 378, "LAGTRAIN", CREAM)
    # warm window spill glow on platform
    c.glow(60, 452, 70, [WARM, AMBER, RUST, BROWN], 0.35)
    # platform
    c.rect(0, 470, 480, 586, INK)
    c.rect(0, 471, 480, 560, SLATE)
    c.rect(0, 471, 480, 478, FOG)
    c.rect(0, 478, 480, 481, STEEL)
    for x in range(0, 480, 44):
        c.line(x, 482, x - 10, 558, NAVY2)
    c.rect(0, 558, 480, 564, BROWN)
    for x in range(0, 480, 16):
        c.rect(x + 2, 559, x + 10, 563, WARM if (x // 16) % 3 else AMBER)
    c.rect(0, 564, 480, 586, INK); c.rect(0, 566, 480, 584, NAVY)
    c.line(0, 566, 480, 566, SLATE)
    # lamp posts on platform
    c.rect(128, 356, 134, 472, INK); c.rect(129, 358, 133, 470, SLATE)
    lamp_glow(c, 131, 350, 46)
    c.rect(402, 338, 408, 472, INK); c.rect(403, 340, 407, 470, STEEL)
    lamp_glow(c, 405, 332, 56)
    # puddles / reflections
    puddle(c, 78, 512, 40, 9, rnd, [SLATE, STEEL, FOG, WARM, AMBER])
    puddle(c, 250, 536, 56, 10, rnd, [SLATE, TEAL3, TEAL2, CYAN, AMBER])
    puddle(c, 390, 520, 46, 9, rnd, [SLATE, STEEL, WARM, AMBER, CREAM])
    for i in range(60):
        x = rnd.randint(380, 432); y = rnd.randint(486, 556)
        if rnd.random() < 0.5:
            c.px(x, y, rnd.choice([AMBER, WARM, RUST, CREAM]))
    for i in range(40):
        x = rnd.randint(108, 154); y = rnd.randint(486, 556)
        if rnd.random() < 0.5:
            c.px(x, y, rnd.choice([AMBER, WARM, RUST]))
    # Yuki on the platform
    try:
        yk = Image.open(os.path.join(ART_DIR, 'yuki_idle.png')).convert('RGBA')
        c.im.alpha_composite(yk, (150, 492))
    except Exception:
        pass
    # red umbrella held by Yuki
    c.poly([(166, 482), (154, 486), (150, 491), (152, 492), (155, 490), (158, 492), (161, 490), (164, 492), (166, 490),
            (168, 492), (171, 490), (174, 492), (177, 490), (178, 492), (180, 487), (172, 483)], INK)
    c.poly([(166, 483), (155, 486), (152, 490), (155, 489), (158, 491), (161, 489), (164, 491), (166, 489),
            (168, 491), (171, 489), (174, 491), (177, 489), (178, 490), (179, 487), (172, 484)], RED)
    c.poly([(166, 484), (156, 487), (154, 489), (158, 488), (161, 490), (164, 488), (166, 487)], PINK)
    c.line(166, 484, 166, 491, CREAM); c.line(166, 491, 167, 502, STEEL)
    # cat on platform right
    cat_sitting(c, 356, 552)
    # pigeon pair on platform
    try:
        pg = Image.open(os.path.join(ART_DIR, 'pigeon0.png')).convert('RGBA')
        c.im.alpha_composite(pg, (250, 540))
    except Exception:
        pass
    # rails
    rails(c, 584, INK, NAVY2, BROWN2)
    add('bg_title', c, save=True)

def bg_clear():
    c = Canv(480, 640, NAVY2)
    grad_stops(c, [(0, NAVY2), (50, SLATE), (110, BLUE), (170, RAIN), (230, FOG), (275, PINK), (315, WARM), (350, CREAM), (420, MIST), (480, SLATE), (640, NAVY2)])
    rnd = random.Random(53)
    # sunrise sun
    c.glow(340, 336, 130, [CREAM, WARM, AMBER, PINK, RAIN], 0.9)
    c.ell(312, 308, 368, 364, CREAM)
    c.ell(316, 312, 364, 360, WARM)
    c.ell(322, 318, 358, 354, CREAM)
    # soft clouds (pink/cream)
    bg_cloud(c, 110, 160, 230, 36, SLATE, STEEL, rnd, 5)
    bg_cloud(c, 380, 130, 220, 32, SLATE, FOG, rnd, 5)
    bg_cloud(c, 220, 220, 260, 30, FOG, MIST, rnd, 6)
    bg_cloud(c, 120, 280, 210, 24, PINK, CREAM, rnd, 5)
    bg_cloud(c, 380, 290, 220, 24, PINK, WARM, rnd, 5)
    # birds
    for (bx, by) in ((150, 180), (172, 192), (130, 198), (210, 150)):
        c.line(bx - 4, by, bx, by - 3, INK); c.line(bx, by - 3, bx + 4, by, INK)
    # hills
    hill(c, [(0, 380), (70, 356), (150, 370), (240, 344), (330, 366), (410, 350), (480, 370)], SLATE)
    hill(c, [(0, 404), (100, 386), (220, 402), (320, 384), (420, 398), (480, 388)], DRED)
    hill(c, [(0, 420), (120, 406), (240, 420), (360, 406), (480, 416)], NAVY2)
    # town with warm sunrise rim
    town(c, 0, 100, 424, rnd, NAVY2, WARM)
    town(c, 380, 480, 428, rnd, NAVY2, WARM)
    # station house left
    c.poly([(0, 380), (40, 364), (170, 360), (196, 380), (172, 398), (0, 398)], INK)
    c.poly([(0, 384), (44, 368), (166, 364), (188, 380), (168, 394), (0, 394)], NAVY2)
    c.poly([(0, 388), (48, 372), (162, 368), (180, 380), (162, 390), (0, 390)], RUST)
    c.rect(0, 396, 180, 474, INK)
    c.rect(2, 398, 178, 472, SLATE)
    c.rect(2, 398, 10, 472, STEEL)
    c.rect(2, 398, 178, 404, WARM)
    for wx in (16, 58, 104, 140):
        c.rect(wx, 414, wx + 28, 456, INK)
        c.rect(wx + 2, 416, wx + 26, 454, WARM)
        c.rect(wx + 2, 416, wx + 26, 420, CREAM)
        c.rect(wx + 13, 416, wx + 15, 454, INK)
        c.rect(wx + 4, 418, wx + 9, 430, CREAM)
    # tower on right of house
    c.rect(210, 316, 268, 474, INK)
    c.rect(214, 320, 264, 472, SLATE)
    c.rect(214, 320, 222, 472, FOG)
    c.poly([(204, 320), (239, 276), (274, 320)], INK)
    c.poly([(210, 316), (239, 282), (268, 316)], RUST)
    c.poly([(216, 314), (239, 288), (262, 314)], DRED)
    c.rect(236, 264, 242, 292, INK); c.rect(237, 266, 241, 290, SLATE); c.px(239, 260, WARM)
    c.ell(215, 330, 263, 378, INK); c.ell(217, 332, 261, 376, BROWN); c.ell(219, 334, 259, 374, CREAM)
    c.ell(221, 336, 257, 372, WARM)
    for i in range(12):
        a = i * math.pi / 6
        c.line(239 + math.cos(a) * 12, 354 + math.sin(a) * 12, 239 + math.cos(a) * 16, 354 + math.sin(a) * 16, BROWN2 if i % 3 else INK)
    # clock hands: 5:00 with minute just ticked (5:01-ish)
    c.line(239, 354, 239, 341, INK, 2)
    c.line(239, 354, 239 + math.cos(math.pi * 150 / 180) * 10, 354 + math.sin(math.pi * 150 / 180) * 10, INK, 3)
    c.ell(237, 352, 241, 356, BROWN)
    # platform
    c.rect(0, 474, 480, 588, INK)
    c.rect(0, 475, 480, 562, STEEL)
    c.rect(0, 475, 480, 482, MIST)
    c.rect(0, 482, 480, 485, FOG)
    for x in range(0, 480, 44):
        c.line(x, 486, x - 10, 560, SLATE)
    c.rect(0, 560, 480, 566, BROWN)
    for x in range(0, 480, 16):
        c.rect(x + 2, 561, x + 10, 565, WARM if (x // 16) % 3 else AMBER)
    c.rect(0, 566, 480, 588, INK); c.rect(0, 568, 480, 586, NAVY2)
    c.line(0, 568, 480, 568, STEEL)
    # train arriving on the far track (right)
    tx = 268
    c.glow(tx - 8, 512, 60, [CREAM, WARM, AMBER, RUST], 0.85)
    # big train body spanning x 272..480, y 494..542
    c.poly([(tx, 496), (480, 490), (480, 540), (tx + 8, 542), (tx - 8, 522)], INK)
    c.poly([(tx + 2, 499), (480, 493), (480, 537), (tx + 8, 539), (tx - 4, 522)], CREAM)
    c.rect(tx + 4, 524, 480, 532, TEAL2)
    c.rect(tx + 4, 530, 480, 534, TEAL3)
    c.rect(tx + 6, 534, 480, 539, NAVY2)
    # windows
    for wx in range(tx + 22, 476, 30):
        c.rect(wx, 504, wx + 20, 524, INK); c.rect(wx + 2, 506, wx + 18, 522, WARM)
        c.rect(wx + 2, 506, wx + 18, 508, CREAM); c.rect(wx + 9, 506, wx + 11, 522, INK)
        c.px(wx + 5, 516, AMBER)
    # headlight + beam
    c.ell(tx - 10, 510, tx + 6, 528, INK); c.ell(tx - 8, 512, tx + 4, 526, WARM); c.ell(tx - 6, 514, tx + 2, 524, CREAM)
    c.glow(tx - 12, 521, 34, [WARM, AMBER, RUST, BROWN], 0.8)
    # wheels
    for wx in range(tx + 26, 470, 46):
        c.ell(wx - 8, 536, wx + 8, 550, INK); c.ell(wx - 5, 539, wx + 5, 547, SLATE); c.px(wx, 543, MIST)
    # train roof
    c.rect(tx + 6, 490, 480, 496, INK)
    # Yuki walking toward the train (on platform)
    try:
        yk = Image.open(os.path.join(ART_DIR, 'yuki_idle.png')).convert('RGBA')
        c.im.alpha_composite(yk, (128, 496))
    except Exception:
        pass
    # lamp posts
    c.rect(66, 350, 72, 476, INK); c.rect(67, 352, 71, 474, SLATE); lamp_glow(c, 69, 344, 44)
    c.rect(402, 320, 408, 476, INK); c.rect(403, 322, 407, 474, SLATE); lamp_glow(c, 405, 314, 54)
    # puddles / reflections
    puddle(c, 100, 520, 42, 9, rnd, [STEEL, FOG, MIST, WARM, CREAM])
    puddle(c, 250, 544, 52, 10, rnd, [STEEL, RAIN, CYAN, WARM, CREAM])
    puddle(c, 410, 546, 46, 9, rnd, [STEEL, TEAL2, TEAL, WARM, CREAM])
    for i in range(50):
        x = rnd.randint(20, 460); y = rnd.randint(488, 556)
        if rnd.random() < 0.4:
            c.px(x, y, rnd.choice([WARM, CREAM, MIST, CYAN]))
    # pigeons flying / on platform
    for (bx, by) in ((250, 430), (274, 418), (232, 412)):
        c.line(bx - 5, by, bx, by - 4, INK); c.line(bx, by - 4, bx + 5, by, INK)
        c.px(bx, by - 4, PALE)
    try:
        pg = Image.open(os.path.join(ART_DIR, 'pigeon0.png')).convert('RGBA')
        c.im.alpha_composite(pg, (330, 538))
    except Exception:
        pass
    # rails
    rails(c, 586, INK, NAVY2, BROWN2, CREAM, FOG, STEEL)
    add('bg_clear', c, save=True)

def bg_over():
    c = Canv(480, 640, INK)
    grad_stops(c, [(0, INK), (100, NAVY), (220, NAVY2), (310, DRED), (360, BROWN2), (420, NAVY), (480, INK), (640, INK)])
    rnd = random.Random(71)
    stars(c, 20, 0, 479, 0, 120, rnd)
    bg_cloud(c, 110, 120, 240, 36, NAVY2, NAVY2, rnd, 6)
    bg_cloud(c, 380, 90, 240, 34, NAVY2, NAVY2, rnd, 6)
    bg_cloud(c, 260, 190, 300, 32, NAVY, BROWN2, rnd, 6)
    # hills
    hill(c, [(0, 360), (80, 334), (170, 350), (260, 328), (350, 348), (430, 334), (480, 350)], NAVY2)
    hill(c, [(0, 388), (110, 368), (230, 384), (330, 366), (430, 382), (480, 372)], NAVY)
    # dead tree silhouette right
    c.rect(418, 340, 426, 480, INK)
    for (x0, y0, x1, y1) in [(420, 380, 396, 350), (420, 366, 448, 342), (422, 400, 466, 380), (420, 350, 408, 328)]:
        c.line(x0, y0, x1, y1, INK, 2)
        c.line(x1, y1, x1 + 6, y1 - 4, INK, 1)
        c.line(x1, y1, x1 - 4, y1 - 8, INK, 1)
    # broken station silhouette
    c.poly([(0, 360), (70, 336), (178, 340), (206, 360), (196, 376), (0, 376)], INK)
    c.poly([(0, 366), (72, 342), (172, 346), (192, 360), (176, 368), (0, 368)], NAVY2)
    c.rect(0, 374, 190, 478, INK)
    c.rect(2, 376, 186, 476, NAVY)
    c.rect(2, 376, 10, 476, NAVY2)
    # dead windows with a single dim one
    for i, wx in enumerate((16, 56, 100, 144)):
        c.rect(wx, 394, wx + 28, 442, INK)
        c.rect(wx + 2, 396, wx + 26, 440, NAVY2 if i != 2 else BROWN2)
        c.rect(wx + 13, 396, wx + 15, 440, INK)
        if i == 2:
            c.rect(wx + 4, 398, wx + 10, 412, RUST); c.px(wx + 6, 404, WARM)
        c.line(wx + 4, 400, wx + 9, 424, SLATE)
    # tower with stopped clock (centre-left)
    c.rect(248, 300, 320, 478, INK)
    c.rect(252, 304, 316, 476, NAVY)
    c.rect(252, 304, 260, 476, NAVY2)
    c.poly([(240, 304), (284, 250), (328, 304)], INK)
    c.poly([(248, 300), (284, 256), (320, 300)], NAVY2)
    c.poly([(258, 297), (284, 264), (310, 297)], DRED)
    c.rect(281, 240, 287, 264, INK); c.px(284, 236, DRED)
    # stopped clock face (dim, cracked)
    c.ell(256, 314, 304, 362, INK)
    c.ell(258, 316, 302, 360, BROWN2)
    c.ell(260, 318, 300, 358, SLATE)
    c.ell(262, 320, 298, 356, NAVY2)
    for i in range(12):
        a = i * math.pi / 6
        c.line(280 + math.cos(a) * 13, 338 + math.sin(a) * 13, 280 + math.cos(a) * 17, 338 + math.sin(a) * 17, BROWN)
    c.line(280, 338, 280, 325, PALE, 2)
    c.line(280, 338, 280 + math.cos(math.pi * 150 / 180) * 11, 338 + math.sin(math.pi * 150 / 180) * 11, PALE, 3)
    c.line(268, 326, 276, 338, INK); c.line(288, 330, 282, 344, INK)  # crack
    # dead lamp post
    c.rect(206, 356, 212, 480, INK); c.rect(207, 358, 211, 478, NAVY2)
    lamp_glow(c, 209, 350, 30)
    c.ell(202, 344, 216, 358, INK); c.ell(204, 346, 214, 356, BROWN2)
    # platform
    c.rect(0, 478, 480, 588, INK)
    c.rect(0, 479, 480, 564, NAVY2)
    c.rect(0, 479, 480, 484, SLATE)
    c.rect(0, 562, 480, 568, BROWN2)
    for x in range(0, 480, 16):
        if (x // 16) % 3:
            c.rect(x + 2, 563, x + 10, 567, BROWN)
    c.rect(0, 568, 480, 588, INK); c.rect(0, 570, 480, 586, NAVY)
    # bench
    c.rect(300, 512, 390, 520, INK); c.rect(302, 514, 388, 519, BROWN2)
    c.rect(300, 496, 390, 504, INK); c.rect(302, 498, 388, 503, BROWN2)
    c.rect(306, 504, 311, 512, INK); c.rect(380, 504, 385, 512, INK)
    c.rect(306, 520, 311, 548, INK); c.rect(380, 520, 385, 548, INK)
    # dark red puddles
    puddle(c, 120, 534, 46, 10, rnd, [NAVY2, BROWN2, DRED, RED, RUST])
    puddle(c, 340, 548, 54, 10, rnd, [NAVY2, BROWN2, DRED, RED])
    puddle(c, 240, 520, 30, 6, rnd, [NAVY2, SLATE, DRED])
    # cat alone on bench
    cat_sitting(c, 350, 512, INK, DRED)
    # rails
    rails(c, 586, INK, NAVY, BROWN2, FOG, SLATE, FOG)
    add('bg_over', c, save=True)



# ============================================================================
#  MAIN
# ============================================================================
if __name__ == '__main__':
    make_bullets(); make_icons(); make_yuki(); make_miku(); make_teto()
    make_pigeon(); make_passenger(); make_semaphore(); make_clock_face()
    make_luggage(); make_gate(); make_cloud(); make_crane(); make_gear_orb()
    make_train(); make_portraits()
    bg_station(); bg_boss(); bg_title(); bg_clear(); bg_over()
    print('sprites:', len(SPRITES))
    # write JS atlas
    out = ['// (generated by tools/gen_art.py — do not edit by hand)']
    out.append('const ART_PALETTE = [')
    for i, L in enumerate('abcdefghijklmnopqrstuvwxyz'):
        out.append("  '%s',%s" % (PALETTE[L], '' if i < 25 else ''))
    out.append('];')
    out.append('const ART = {')
    for name in sorted(SPRITES):
        sp = SPRITES[name]
        out.append('  %s: { w: %d, h: %d, d: "%s" },' % ('"' + name + '"', sp['w'], sp['h'], sp['d']))
    out.append('};')
    js = '\n'.join(out) + '\n'
    with open(os.path.join(ROOT, 'src', '15_art_data.js'), 'w') as f:
        f.write(js)
    print('atlas bytes:', len(js))

