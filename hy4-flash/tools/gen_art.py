"""Generate the cohesive 'neon candy' texture set for the Mesmerizer stage.

Run:  python3 tools/gen_art.py
All sprites are written as PNGs into ../assets.  build.py inlines them.
"""
import math, os, random
from PIL import Image, ImageDraw, ImageFilter
from art_lib import *

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'assets')
os.makedirs(OUT, exist_ok=True)


def P(name):
    return os.path.join(OUT, name + '.png')


# ---------------------------------------------------------------------------
#  BACKDROP
# ---------------------------------------------------------------------------
def background():
    w, h = 480, 640
    img = Image.new('RGBA', (w*S, h*S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # vertical gradient
    top = (26, 12, 54, 255)
    bot = (8, 5, 22, 255)
    for y in range(h*S):
        t = y / (h*S)
        c = tuple(int(top[i] + (bot[i] - top[i]) * t) for i in range(3)) + (255,)
        d.line([(0, y), (w*S, y)], fill=c)

    # concentric hypnotic rings, faint
    cx, cy = 240, 300
    for i, r in enumerate((70, 116, 166, 220, 280)):
        col = (60, 200, 195, 26) if i % 2 == 0 else (255, 96, 170, 22)
        ellipse(d, cx, cy, r, r, (0, 0, 0, 0), col, 2.2 if i % 2 == 0 else 1.4)
    spiral(d, cx, cy, 10, 250, 3.2, (90, 210, 205, 20), 2.0)

    # spotlight cones from the top
    for sx, col in ((92, (60, 220, 210, 22)), (240, (255, 110, 180, 20)), (388, (255, 214, 100, 18))):
        poly(d, [(sx, -10), (sx - 62, 470), (sx + 62, 470)], col)

    # little star specks (deterministic, no gameplay relevance)
    rr = random.Random(7)
    for _ in range(70):
        x, y = rr.randrange(w), rr.randrange(0, 470)
        r = rr.choice((0.6, 0.8, 1.1))
        col = rr.choice(((255, 246, 190, 90), (168, 255, 244, 80), (255, 168, 212, 80)))
        ellipse(d, x, y, r, r, col)

    # stage floor + equalizer silhouette
    poly(d, [(0, 566), (480, 566), (480, 640), (0, 640)], (12, 7, 30, 220))
    line(d, [(0, 566), (480, 566)], (70, 220, 210, 120), 1.6)
    rr = random.Random(19)
    x = 0
    while x < 480:
        bw = rr.randrange(7, 15)
        bh = rr.randrange(8, 46)
        col = rr.choice(((40, 190, 190, 90), (210, 70, 140, 80), (220, 175, 70, 80)))
        d.rectangle((sc(x), sc(640-bh), sc(x+bw-2), sc(640)), fill=col)
        x += bw + 2

    img = img.resize((w, h), Image.LANCZOS)
    img.save(P('bg'))
    return img


# ---------------------------------------------------------------------------
#  PLAYER - Kagamine Len, baton of freedom
# ---------------------------------------------------------------------------
def player():
    W, H = 54, 72
    img = canvas(W, H)
    d = ImageDraw.Draw(img)
    cx = 27

    # legs
    for sg in (-1, 1):
        tapered(d, (cx + sg*5, 46), (cx + sg*7, 64), 6.5, 5.5, NAVY)
        tapered(d, (cx + sg*7, 62), (cx + sg*7, 68), 6.0, 5.4, CREAM)
        ellipse(d, cx + sg*7, 68, 5.2, 2.6, INK)
        line(d, [(cx + sg*5, 50), (cx + sg*6, 61)], CYAN, 1.2)

    # torso jacket
    body = [(cx-11, 24), (cx-14, 36), (cx-11, 48), (cx+11, 48), (cx+14, 36), (cx+11, 24)]
    poly(d, body, CREAM, INK, 1.4)
    poly(d, [(cx-11, 24), (cx-4, 34), (cx-10, 47), (cx-13, 35)], CREAM_D)
    poly(d, [(cx+11, 24), (cx+4, 34), (cx+10, 47), (cx+13, 35)], CREAM_D)
    poly(d, [(cx-13, 35), (cx-11, 47), (cx+11, 47), (cx+13, 35), (cx+9, 39), (cx-9, 39)], NAVY)
    poly(d, [(cx-12, 44), (cx+12, 44), (cx+11, 48), (cx-11, 48)], GOLD)
    line(d, [(cx, 25), (cx, 47)], INK, 1.2)
    for y in (30, 35, 40):
        ellipse(d, cx+2.4, y, 1.2, 1.2, CYAN_D)

    # arms: left bent, right holds baton
    tapered(d, (cx-12, 28), (cx-18, 40), 5.2, 4.4, CREAM)
    tapered(d, (cx-18, 40), (cx-15, 50), 4.4, 4.0, SKIN)
    ellipse(d, cx-15, 50, 4.2, 4.2, SKIN, INK, 0.8)
    tapered(d, (cx+12, 28), (cx+21, 36), 5.2, 4.4, CREAM)
    tapered(d, (cx+21, 36), (cx+25, 30), 4.4, 4.0, SKIN)
    ellipse(d, cx+25, 30, 4.2, 4.2, SKIN, INK, 0.8)
    # baton
    line(d, [(cx+25, 30), (cx+40, 6)], GOLD_D, 3.2)
    line(d, [(cx+25, 30), (cx+40, 6)], GOLD_L, 1.8)
    spiral(d, cx+41, 5, 1.2, 7.0, 1.6, GOLD_L, 1.8)

    # neck + head
    poly(d, [(cx-3, 22), (cx+3, 22), (cx+3, 27), (cx-3, 27)], SKIN_S)
    ellipse(d, cx, 15, 13, 15, SKIN, INK, 1.0)
    # hair: spiky blond with cowlick
    hair = [(cx-14, 16), (cx-15, 4), (cx-7, -1), (cx+1, 0), (cx+9, 3), (cx+14, 11),
            (cx+13, 19), (cx+9, 10), (cx+6, 15), (cx+2, 8), (cx-3, 15), (cx-7, 9), (cx-11, 16)]
    poly(d, hair, GOLD, INK, 1.2)
    poly(d, [(cx-6, 1), (cx+1, 0), (cx+5, 3), (cx-1, 4)], GOLD_L)
    # ahoge
    line(d, [(cx+2, 0), (cx+4, -6), (cx-1, -9)], GOLD, 2.2)
    # headset
    arc(d, cx, 15, 15, 15, 190, 350, NAVY, 2.6)
    ellipse(d, cx-14, 16, 3.6, 5.2, CYAN, INK, 0.9)
    ellipse(d, cx+14, 16, 3.6, 5.2, CYAN, INK, 0.9)
    line(d, [(cx+14, 18), (cx+10, 25)], NAVY, 1.6)
    ellipse(d, cx+10, 25, 2.0, 2.0, MAG)
    # eyes
    for sg in (-1, 1):
        ex = cx + sg*5.6
        poly(d, [(ex-4, 15), (ex+4, 14.2), (ex+4.4, 19), (ex-3.6, 19.6)], WHITE, INK, 0.8)
        ellipse(d, ex+sg*0.5, 16.7, 2.2, 2.6, CYAN_D)
        ellipse(d, ex+sg*0.5, 16.8, 1.1, 1.7, INK)
        ellipse(d, ex-sg*1.0, 15.6, 0.9, 0.9, WHITE)
        line(d, [(ex-4.2, 13.8), (ex+4.2, 13.0)], INK, 1.1)
    ellipse(d, cx, 22, 1.5, 1.0, SKIN_S)

    finish(img, P('player'), (W, H), outline=0)


# ---------------------------------------------------------------------------
#  BOSS - Hatsune Miku as the Mesmerizer
# ---------------------------------------------------------------------------
def boss():
    W, H = 158, 190
    img = canvas(W, H)
    d = ImageDraw.Draw(img)
    cx = 79

    # spiral halo
    spiral(d, cx, 74, 18, 62, 2.2, (255, 110, 180, 150), 2.6)
    spiral(d, cx, 74, 14, 54, 2.2, (90, 240, 220, 170), 2.0, a0=2.1)

    # long twintails (behind body)
    for sg in (-1, 1):
        cur = bezier((cx+sg*18, 52), (cx+sg*58, 92), (cx+sg*74, 150), (cx+sg*54, 186), 28)
        for i in range(len(cur)-1):
            t = i / (len(cur)-1)
            w = 15 - 9*t
            tapered(d, cur[i], cur[i+1], w, w*0.96, CYAN)
        cur2 = bezier((cx+sg*20, 56), (cx+sg*54, 96), (cx+sg*68, 148), (cx+sg*50, 182), 24)
        for i in range(len(cur2)-1):
            t = i / (len(cur2)-1)
            tapered(d, cur2[i], cur2[i+1], 4.6-2.6*t, 4.4-2.6*t, CYAN_L)
        # magenta spiral bands
        for k in range(3):
            y = 96 + k*26
            x = cx + sg*(50 + k*5)
            ellipse(d, x, y, 8, 3.4, MAG, MAG_D, 0.9)
        ellipse(d, cx+sg*26, 64, 5.4, 4.6, GOLD, GOLD_D, 0.9)
        ellipse(d, cx+sg*26, 64, 2.4, 2.0, MAG)

    # legs
    for sg in (-1, 1):
        tapered(d, (cx+sg*8, 142), (cx+sg*9, 174), 10, 8.4, CREAM)
        tapered(d, (cx+sg*9, 170), (cx+sg*9, 184), 9, 8, INK)
        ellipse(d, cx+sg*9, 184, 8.4, 4.2, INK)

    # skirt
    poly(d, [(cx-26, 126), (cx+26, 126), (cx+36, 148), (cx-36, 148)], INK, GOLD, 1.2)
    for sg in (-1, 1):
        poly(d, [(cx+sg*8, 127), (cx+sg*16, 147), (cx+sg*24, 147), (cx+sg*16, 127)], NAVY)
    poly(d, [(cx-34, 145), (cx+34, 145), (cx+34, 148), (cx-34, 148)], MAG)

    # torso
    body = [(cx-22, 86), (cx-25, 124), (cx+25, 124), (cx+22, 86)]
    poly(d, body, CREAM, INK, 1.3)
    poly(d, [(cx-22, 86), (cx-8, 104), (cx-20, 122), (cx-25, 92)], CREAM_D)
    poly(d, [(cx+22, 86), (cx+8, 104), (cx+20, 122), (cx+25, 92)], CREAM_D)
    # teal tie
    poly(d, [(cx-6, 90), (cx+6, 90), (cx+4, 115), (cx, 124), (cx-4, 115)], CYAN, CYAN_D, 0.9)
    poly(d, [(cx-6, 90), (cx+6, 90), (cx+3, 96), (cx-3, 96)], MAG, MAG_D, 0.8)
    # collar
    poly(d, [(cx-22, 86), (cx-6, 96), (cx-16, 106), (cx-24, 94)], WHITE, INK, 0.8)
    poly(d, [(cx+22, 86), (cx+6, 96), (cx+16, 106), (cx+24, 94)], WHITE, INK, 0.8)

    # arms
    tapered(d, (cx-24, 92), (cx-40, 112), 8, 6.6, CREAM)
    tapered(d, (cx-40, 112), (cx-36, 130), 6.6, 6, SKIN)
    ellipse(d, cx-36, 130, 6, 6, SKIN, INK, 0.8)
    tapered(d, (cx+24, 92), (cx+40, 106), 8, 6.6, CREAM)
    tapered(d, (cx+40, 106), (cx+44, 90), 6.6, 6, SKIN)
    ellipse(d, cx+44, 90, 6, 6, SKIN, INK, 0.8)
    # microphone
    line(d, [(cx+44, 90), (cx+56, 70)], GOLD_D, 3.0)
    ellipse(d, cx+57, 68, 6.4, 5.4, INK, GOLD, 1.2)
    ellipse(d, cx+57, 68, 3.6, 3.0, (120, 120, 140, 255))
    for k in range(3):
        line(d, [(cx+53+k*2, 65), (cx+53+k*2, 71)], GOLD_L, 0.7)

    # neck + head
    poly(d, [(cx-4, 80), (cx+4, 80), (cx+4, 90), (cx-4, 90)], SKIN_S)
    ellipse(d, cx, 62, 26, 29, SKIN, INK, 1.2)
    # bangs
    bangs = [(cx-26, 58), (cx-25, 38), (cx-12, 28), (cx+12, 28), (cx+25, 38), (cx+26, 58),
             (cx+20, 46), (cx+15, 54), (cx+11, 40), (cx+5, 54), (cx, 39),
             (cx-6, 54), (cx-11, 40), (cx-16, 53), (cx-21, 45)]
    poly(d, bangs, CYAN, INK, 1.2)
    poly(d, [(cx-10, 30), (cx+10, 30), (cx+16, 35), (cx, 35), (cx-10, 33)], CYAN_L)
    for sg in (-1, 1):
        poly(d, [(cx+sg*24, 40), (cx+sg*29, 70), (cx+sg*24, 92), (cx+sg*18, 64), (cx+sg*16, 44)], CYAN, INK, 0.8)
    # headset
    arc(d, cx, 62, 28, 29, 188, 352, NAVY, 3.0)
    ellipse(d, cx-28, 62, 4.6, 7, MAG, INK, 0.9)
    ellipse(d, cx+28, 62, 4.6, 7, MAG, INK, 0.9)
    line(d, [(cx+28, 66), (cx+20, 78)], NAVY, 1.8)
    ellipse(d, cx+20, 78, 2.4, 2.4, CYAN)
    # hypnotic spiral eyes
    for sg in (-1, 1):
        ex = cx + sg*11
        ellipse(d, ex, 62, 8.2, 7.2, WHITE, INK, 1.0)
        spiral(d, ex, 62, 1.0, 6.2, 1.7, CYAN_D, 1.9)
        spiral(d, ex, 62, 1.0, 5.8, 1.7, MAG, 1.2, a0=1.6)
        ellipse(d, ex, 62, 1.6, 1.6, INK)
        line(d, [(ex-9, 54), (ex+8, 52.6)], INK, 1.8)
        for k in (-1, 0, 1):
            line(d, [(ex+sg*8+k*2, 55), (ex+sg*13+k*2, 51)], MAG, 1.0)
    # blush + mouth
    ellipse(d, cx-18, 72, 5.6, 2.8, (255, 150, 180, 130))
    ellipse(d, cx+18, 72, 5.6, 2.8, (255, 150, 180, 130))
    line(d, [(cx-3, 78), (cx, 80), (cx+3, 78)], MAG_D, 1.2)

    finish(img, P('boss'), (W, H), outline=0)


# ---------------------------------------------------------------------------
#  ENEMIES - recognisable objects
# ---------------------------------------------------------------------------
def enemy_note():
    W = H = 40
    img = canvas(W, H); d = ImageDraw.Draw(img)
    # wings
    for sg in (-1, 1):
        poly(d, [(20+sg*6, 24), (20+sg*18, 12), (20+sg*16, 28), (20+sg*5, 30)], WHITE, INK, 1.0)
        line(d, [(20+sg*7, 25), (20+sg*16, 17)], CYAN, 0.9)
    # note body
    ellipse(d, 17, 29, 8, 6, CYAN, INK, 1.4)
    ellipse(d, 15, 28, 3, 2.2, CYAN_L)
    poly(d, [(24, 29), (26, 8), (32, 6), (30, 26)], CYAN, INK, 1.2)
    poly(d, [(30, 6), (40, 11), (31, 16)], CYAN, INK, 1.2)
    # face
    ellipse(d, 15, 28, 1.3, 1.6, INK)
    ellipse(d, 19, 28, 1.3, 1.6, INK)
    line(d, [(15, 32), (19, 32)], MAG, 0.9)
    finish(img, P('e_note'), (W, H), outline=0)


def enemy_candy():
    W = H = 42
    img = canvas(W, H); d = ImageDraw.Draw(img)
    for sg in (-1, 1):
        poly(d, [(21+sg*10, 21), (21+sg*19, 15), (21+sg*17, 21), (21+sg*19, 27)], MAG_L, MAG_D, 1.0)
    ellipse(d, 21, 21, 11, 11, MAG, MAG_D, 1.6)
    ellipse(d, 18, 17, 4.4, 3.2, MAG_L)
    spiral(d, 21, 21, 1.5, 8, 1.4, GOLD_L, 2.0)
    # little wings
    for sg in (-1, 1):
        poly(d, [(21+sg*8, 14), (21+sg*16, 4), (21+sg*13, 15)], WHITE, INK, 0.9)
    ellipse(d, 18, 21, 1.3, 1.7, INK)
    ellipse(d, 24, 21, 1.3, 1.7, INK)
    finish(img, P('e_candy'), (W, H), outline=0)


def enemy_eye():
    W = H = 44
    img = canvas(W, H); d = ImageDraw.Draw(img)
    ellipse(d, 22, 22, 17, 13, WHITE, INK, 1.8)
    ellipse(d, 22, 22, 10, 10, CYAN, CYAN_D, 1.4)
    spiral(d, 22, 22, 1.2, 8.4, 1.9, MAG, 2.2)
    spiral(d, 22, 22, 1.2, 7.6, 1.9, INK, 1.1, a0=1.5)
    ellipse(d, 22, 22, 2.4, 2.4, INK)
    for sg in (-1, 1):
        line(d, [(22+sg*10, 12), (22+sg*17, 7)], MAG, 1.8)
    line(d, [(6, 22), (1, 22)], INK, 1.4)
    line(d, [(38, 22), (43, 22)], INK, 1.4)
    finish(img, P('e_eye'), (W, H), outline=0)


def enemy_watch():
    W = H = 52
    img = canvas(W, H); d = ImageDraw.Draw(img)
    # chain
    for i in range(6):
        ellipse(d, 26+i*1.2, 4+i*3.2, 2.2, 2.2, (0,0,0,0), GOLD, 1.1)
    ellipse(d, 26, 30, 18, 18, GOLD, GOLD_D, 2.0)
    ellipse(d, 26, 30, 14.5, 14.5, CREAM, INK, 1.2)
    for i in range(12):
        a = -math.pi/2 + i*math.pi/6
        r0 = 11.5 if i % 3 else 10.2
        line(d, [(26+math.cos(a)*r0, 30+math.sin(a)*r0), (26+math.cos(a)*13.2, 30+math.sin(a)*13.2)], INK, 1.2)
    line(d, [(26, 30), (26, 21)], INK, 2.0)
    line(d, [(26, 30), (33, 33)], MAG, 1.8)
    ellipse(d, 26, 30, 2.0, 2.0, MAG)
    ellipse(d, 26, 13, 3.0, 2.4, GOLD_L, GOLD_D, 0.9)
    finish(img, P('e_watch'), (W, H), outline=0)


def enemy_star():
    W = H = 38
    img = canvas(W, H); d = ImageDraw.Draw(img)
    for sg in (-1, 1):
        poly(d, [(19+sg*7, 18), (19+sg*17, 10), (19+sg*14, 21)], WHITE, INK, 0.9)
    star(d, 19, 19, 16, 7.2, GOLD, 5, -math.pi/2, GOLD_D, 1.4)
    star(d, 16, 15, 5.4, 2.4, GOLD_L, 5, -math.pi/2)
    ellipse(d, 16, 19, 1.3, 1.6, INK)
    ellipse(d, 22, 19, 1.3, 1.6, INK)
    line(d, [(16, 23), (22, 23)], MAG, 0.9)
    finish(img, P('e_star'), (W, H), outline=0)


# ---------------------------------------------------------------------------
#  BULLETS - bright, readable, each with its own silhouette
# ---------------------------------------------------------------------------
def bullet_star():
    W = H = 18
    img = canvas(W, H); d = ImageDraw.Draw(img)
    star(d, 9, 9, 8, 3.4, GOLD, 5, -math.pi/2, GOLD_D, 0.9)
    star(d, 8, 8, 3.6, 1.5, GOLD_L, 5, -math.pi/2)
    finish(img, P('b_star'), (W, H), glow_color=(255, 208, 90, 130), glow_radius=1.5)


def bullet_candy():
    W = H = 18
    img = canvas(W, H); d = ImageDraw.Draw(img)
    poly(d, [(3, 9), (0, 5), (1, 9), (0, 13)], MAG_L, MAG_D, 0.7)
    poly(d, [(15, 9), (18, 5), (17, 9), (18, 13)], MAG_L, MAG_D, 0.7)
    ellipse(d, 9, 9, 6.2, 6.2, MAG, MAG_D, 1.0)
    spiral(d, 9, 9, 0.8, 4.4, 1.3, GOLD_L, 1.4)
    finish(img, P('b_candy'), (W, H), glow_color=(255, 92, 168, 120), glow_radius=1.5)


def bullet_eye():
    W = H = 20
    img = canvas(W, H); d = ImageDraw.Draw(img)
    ellipse(d, 10, 10, 8.4, 7.2, WHITE, CYAN_D, 1.0)
    ellipse(d, 10, 10, 5.0, 5.0, CYAN, CYAN_D, 0.9)
    spiral(d, 10, 10, 0.8, 4.2, 1.6, MAG, 1.6)
    ellipse(d, 10, 10, 1.2, 1.2, INK)
    finish(img, P('b_eye'), (W, H), glow_color=(90, 230, 220, 110), glow_radius=1.5)


def bullet_note():
    W = H = 18
    img = canvas(W, H); d = ImageDraw.Draw(img)
    ellipse(d, 6, 13, 5, 4, CYAN, CYAN_D, 0.9)
    poly(d, [(10, 13), (11, 3), (15, 2), (14, 11)], CYAN, CYAN_D, 0.9)
    poly(d, [(14, 2), (18, 5), (14, 8)], CYAN, CYAN_D, 0.8)
    ellipse(d, 5, 12, 1.6, 1.2, CYAN_L)
    finish(img, P('b_note'), (W, H), glow_color=(90, 230, 220, 100), glow_radius=1.4)


def bullet_orb():
    W = H = 18
    img = canvas(W, H); d = ImageDraw.Draw(img)
    ellipse(d, 9, 9, 7.6, 7.6, GOLD, GOLD_D, 1.0)
    ellipse(d, 9, 9, 4.4, 4.4, GOLD_L)
    ellipse(d, 7.2, 7.2, 2.0, 2.0, WHITE)
    finish(img, P('b_orb'), (W, H), glow_color=(255, 214, 100, 120), glow_radius=1.6)


def bullet_shard():
    W = H = 16
    img = canvas(W, H); d = ImageDraw.Draw(img)
    poly(d, [(8, 0), (14, 8), (8, 16), (2, 8)], MAG, MAG_D, 1.0)
    poly(d, [(8, 2), (12, 8), (8, 11)], MAG_L)
    finish(img, P('b_shard'), (W, H), glow_color=(255, 92, 168, 110), glow_radius=1.4)


def bullet_bolt():
    W = H = 20
    img = canvas(W, H); d = ImageDraw.Draw(img)
    poly(d, [(11, 0), (4, 11), (9, 11), (6, 20), (16, 8), (11, 8), (15, 0)], GOLD, GOLD_D, 1.0)
    poly(d, [(11, 2), (7, 10), (10, 10), (9, 17), (13, 9), (10, 9)], GOLD_L)
    finish(img, P('b_bolt'), (W, H), glow_color=(255, 220, 110, 120), glow_radius=1.5)


def bullet_ring():
    W = H = 24
    img = canvas(W, H); d = ImageDraw.Draw(img)
    ellipse(d, 12, 12, 9.4, 9.4, (0,0,0,0), CYAN, 2.6)
    ellipse(d, 12, 12, 9.4, 9.4, (0,0,0,0), CYAN_L, 1.0)
    star(d, 12, 12, 3.2, 1.4, CYAN_L, 4, 0)
    finish(img, P('b_ring'), (W, H), glow_color=(90, 230, 220, 100), glow_radius=1.6)


def all_bullets():
    bullet_star(); bullet_candy(); bullet_eye(); bullet_note()
    bullet_orb(); bullet_shard(); bullet_bolt(); bullet_ring()


if __name__ == '__main__':
    background()
    player()
    boss()
    enemy_note(); enemy_candy(); enemy_eye(); enemy_watch(); enemy_star()
    all_bullets()
    print('generated textures in', OUT)
