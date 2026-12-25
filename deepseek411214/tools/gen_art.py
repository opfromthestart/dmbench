#!/usr/bin/env python3
"""Generate the MESMERIZER sprite set.

Writes:
  assets/<name>.png        master images (for review / documentation)
  assets/_sheet_*.png      contact sheets (3x) for visual review
  src/15_sprites_data.js   RLE-encoded pixel data embedded in index.html
"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from art_lib import Art, C, hx, drill, eye, heart_shape, star_shape, text_px

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
ASSETS = os.path.join(ROOT, 'assets')
os.makedirs(ASSETS, exist_ok=True)

SPRITES = {}       # name -> Art
GROUPS = {'chars': [], 'enemies': [], 'bullets': [], 'ui': [], 'bg': []}


def reg(group, name, a):
    SPRITES[name] = a
    GROUPS[group].append(name)
    return a


# ===========================================================================
# CHARACTERS
# ===========================================================================
def make_teto():
    a = Art(48, 60, anchor=(24, 34))
    # --- drills (behind) ---
    drill(a, 7.0, 15, 3.8, 5.8, n=7, step=4.5, drift=1.0, col=C['red'], hi=C['red_l'])
    drill(a, 41.0, 15, 3.8, 5.8, n=7, step=4.5, drift=-1.0, col=C['red'], hi=C['red_l'])
    # --- legs / boots ---
    a.rect(17, 47, 21, 53, C['grey_d'])
    a.rect(27, 47, 31, 53, C['grey_d'])
    a.rect(16, 52, 22, 56, C['ink'])
    a.rect(26, 52, 32, 56, C['ink'])
    a.rect(17, 48, 17, 51, C['grey'])
    a.rect(27, 48, 27, 51, C['grey'])
    # --- skirt (red with cream trim) ---
    a.poly([(16, 36), (32, 36), (36, 47), (12, 47)], C['red'])
    a.poly([(16, 36), (19, 36), (16, 47), (12, 47)], C['red_d'])
    a.poly([(29, 36), (32, 36), (36, 47), (32, 47)], C['red_d'])
    a.rect(12, 45, 36, 47, C['cream'])
    a.rect(14, 40, 34, 40, C['red_l'])
    a.rect(13, 47, 35, 48, C['pink_l'])
    # --- torso ---
    a.poly([(18, 29), (30, 29), (32, 37), (16, 37)], C['cream'])
    a.poly([(18, 29), (21, 29), (18, 37), (16, 37)], C['grey_l'])
    a.rect(23, 30, 25, 36, C['red'])
    # bow at collar
    a.poly([(24, 31), (19, 28), (19, 33)], C['red_l'])
    a.poly([(24, 31), (29, 28), (29, 33)], C['red_l'])
    a.circle(24, 31, 1.4, C['red_d'])
    # --- arms ---
    a.poly([(18, 30), (15, 30), (11, 41), (14, 42)], C['cream'])
    a.poly([(30, 30), (33, 30), (37, 41), (34, 42)], C['cream'])
    a.circle(12.5, 42.5, 2.2, C['skin'])
    a.circle(35.5, 42.5, 2.2, C['skin'])
    a.rect(11, 39, 14, 40, C['red'])
    a.rect(34, 39, 37, 40, C['red'])
    # --- head ---
    a.circle(24, 21, 10.5, C['skin'])
    a.ell(24, 22, 10.5, 8.5, C['skin'])
    # hair cap + fringe
    a.ell(24, 14, 11.5, 6.6, C['red'])
    a.poly([(12.5, 14), (14, 20), (16, 14)], C['red'])
    a.poly([(35.5, 14), (34, 20), (32, 14)], C['red'])
    a.poly([(16, 14), (18, 18), (20, 14)], C['red'])
    a.poly([(20, 14), (22, 18), (24, 14)], C['red'])
    a.poly([(26, 14), (28, 18), (30, 14)], C['red'])
    a.arc(24, 13, 9.5, 4.8, 200, 340, C['red_l'], 1)
    # side locks in front of the ears
    a.poly([(13, 17), (16, 18), (15, 29), (12, 26)], C['red'])
    a.poly([(35, 17), (32, 18), (33, 29), (36, 26)], C['red'])
    a.poly([(14, 19), (15.5, 19), (15, 27), (13.4, 25)], C['red_l'])
    a.poly([(34, 19), (32.5, 19), (33, 27), (34.6, 25)], C['red_l'])
    # ahoge
    a.line([(24, 8), (27, 3), (30, 4)], C['red'], 1)
    a.px(27, 3, C['red_l'])
    # eyes
    eye(a, 19.5, 22.5, 3.0, 3.6, C['red_l'], lash=C['red_d'])
    eye(a, 28.5, 22.5, 3.0, 3.6, C['red_l'], lash=C['red_d'])
    # brows
    a.line([(17, 18.5), (22, 19.5)], C['red_d'])
    a.line([(26, 19.5), (31, 18.5)], C['red_d'])
    # mouth (determined little smile)
    a.line([(22.5, 27), (24, 28), (25.5, 27)], C['red_d'])
    a.px(21, 25.5, C['skin_d']); a.px(27, 25.5, C['skin_d'])
    a.outline()
    reg('chars', 'teto', a)


def make_miku():
    a = Art(84, 104, anchor=(42, 56))
    # --- twin tails (behind) ---
    for sx in (-1, 1):
        x = 42 + sx * 26
        # tailies: long tapered teal shapes with lighter streak
        a.poly([(x - 7, 34), (x + 7, 34), (x + 16 + sx * 2, 78), (x + 8 + sx * 3, 98),
                (x - 2 + sx * 2, 92), (x - 8 + sx * 2, 70)], C['teal'])
        a.poly([(x - 2, 36), (x + 4, 36), (x + 13 + sx * 2, 78), (x + 6 + sx * 3, 94),
                (x + 1 + sx * 2, 84), (x - 3 + sx * 2, 64)], C['teal_l'])
        a.poly([(x + 6, 38), (x + 10, 40), (x + 16 + sx * 2, 72), (x + 12 + sx * 2, 86)], C['teal_d'])
        # hair tie
        a.rect(x - 7, 32, x + 7, 37, C['red'])
        a.rect(x - 6, 33, x + 6, 34, C['red_l'])
        a.rect(x - 2, 33, x + 2, 36, C['ink'])
    # --- legs / boots ---
    a.rect(32, 84, 39, 100, C['ink'])
    a.rect(45, 84, 52, 100, C['ink'])
    a.rect(31, 97, 41, 102, C['grey_d'])
    a.rect(44, 97, 54, 102, C['grey_d'])
    a.rect(33, 85, 35, 94, C['grey_d'])
    a.rect(46, 85, 48, 94, C['grey_d'])
    # --- skirt: red ringmaster skirt with cream stripes ---
    a.poly([(28, 62), (56, 62), (64, 86), (20, 86)], C['red'])
    for i in range(6):
        x0 = 26 + i * 6
        a.poly([(x0, 63), (x0 + 2.6, 63), (x0 + 5.4, 86), (x0 + 1.6, 86)], C['cream'])
    a.poly([(28, 62), (33, 62), (26, 86), (20, 86)], C['red_d'])
    a.poly([(51, 62), (56, 62), (64, 86), (58, 86)], C['red_d'])
    a.rect(19, 83, 65, 87, C['cream'])
    a.rect(20, 87, 64, 89, C['pink_l'])
    # --- torso: white blouse, teal collar, red bow ---
    a.poly([(30, 46), (54, 46), (58, 63), (26, 63)], C['cream'])
    a.poly([(30, 46), (36, 46), (33, 63), (26, 63)], C['grey_l'])
    a.poly([(48, 46), (54, 46), (58, 63), (51, 63)], C['grey_l'])
    # collar
    a.poly([(32, 46), (42, 55), (36, 58), (28, 50)], C['teal_l'])
    a.poly([(52, 46), (42, 55), (48, 58), (56, 50)], C['teal_l'])
    # bow tie
    a.poly([(42, 54), (33, 49), (33, 60)], C['red'])
    a.poly([(42, 54), (51, 49), (51, 60)], C['red'])
    a.circle(42, 54, 3.2, C['red_l'])
    a.circle(42, 54, 1.4, C['gold'])
    # buttons
    a.px(42, 64, C['red']); a.px(42, 68, C['red'])
    # cuffs / belt
    a.rect(25, 60, 59, 63, C['teal_d'])
    a.rect(41, 60, 43, 63, C['gold'])
    # --- arms ---
    # left arm on hip
    a.poly([(30, 48), (24, 50), (18, 60), (24, 63)], C['cream'])
    a.poly([(20, 60), (26, 59), (27, 63), (21, 65)], C['grey_l'])
    a.circle(19, 63, 3.2, C['skin'])
    # right arm holding microphone
    a.poly([(54, 48), (60, 50), (68, 58), (64, 63)], C['cream'])
    a.circle(67, 60, 3.4, C['skin'])
    # microphone
    a.circle(70, 54, 5, C['grey_l'])
    a.circle(70, 54, 3.2, C['grey'])
    a.rect(69, 58, 72, 66, C['grey_d'])
    a.rect(68, 57, 73, 59, C['gold'])
    a.px(68, 52, C['white'])
    # --- head ---
    a.circle(42, 34, 18, C['skin'])
    a.ell(42, 36, 17, 13.5, C['skin'])
    # hair: teal cap + long fringe
    a.ell(42, 23, 20, 13, C['teal'])
    a.poly([(22, 24), (26, 36), (29, 24)], C['teal'])
    a.poly([(62, 24), (58, 36), (55, 24)], C['teal'])
    a.poly([(27, 25), (30, 34), (34, 25)], C['teal'])
    a.poly([(34, 25), (37, 33), (41, 25)], C['teal'])
    a.poly([(41, 25), (45, 33), (49, 25)], C['teal'])
    a.poly([(49, 25), (53, 34), (57, 25)], C['teal'])
    a.arc(42, 22, 17, 9, 200, 340, C['teal_l'], 2)
    a.arc(42, 25, 15, 7, 205, 250, C['teal_xl'], 1)
    # side locks in front of ears
    a.poly([(24, 30), (28, 31), (26, 50), (22, 46)], C['teal'])
    a.poly([(60, 30), (56, 31), (58, 50), (62, 46)], C['teal'])
    a.poly([(25, 32), (27, 33), (25, 46), (24, 44)], C['teal_l'])
    a.poly([(59, 32), (57, 33), (59, 46), (60, 44)], C['teal_l'])
    # ahoge
    a.line([(42, 10), (45, 3), (50, 4)], C['teal'], 1)
    a.line([(43, 9), (46, 4)], C['teal_l'], 1)
    # eyes: big teal, sly lashes
    eye(a, 34, 36, 4.6, 5.4, C['teal_l'], lash=C['teal_d'])
    eye(a, 50, 36, 4.6, 5.4, C['teal_l'], lash=C['teal_d'])
    a.line([(28, 29), (36, 30)], C['teal_d'])
    a.line([(48, 30), (56, 29)], C['teal_d'])
    # smile
    a.line([(38, 45), (42, 47), (46, 45)], C['red_d'])
    a.px(40, 48, C['pink'])
    a.px(44, 48, C['pink'])
    a.px(33, 42, C['skin_d']); a.px(51, 42, C['skin_d'])
    a.outline()
    reg('chars', 'miku', a)


def portrait(kind):
    """Dialogue busts, 124x148."""
    a = Art(124, 148)
    if kind.startswith('teto'):
        # drills
        drill(a, 17, 40, 10, 16, n=5, step=13, drift=3.0, col=C['red'], hi=C['red_l'])
        drill(a, 107, 40, 10, 16, n=5, step=13, drift=-3.0, col=C['red'], hi=C['red_l'])
        # shoulders / outfit
        a.poly([(34, 108), (90, 108), (104, 148), (20, 148)], C['cream'])
        a.poly([(34, 108), (50, 108), (42, 148), (20, 148)], C['grey_l'])
        a.poly([(74, 108), (90, 108), (104, 148), (82, 148)], C['grey_l'])
        a.poly([(48, 104), (62, 128), (52, 136), (38, 114)], C['red'])
        a.poly([(76, 104), (62, 128), (72, 136), (86, 114)], C['red'])
        a.circle(62, 126, 6, C['red_l'])
        a.poly([(40, 116), (50, 115), (54, 124), (43, 125)], C['red_d'])
        a.poly([(84, 116), (74, 115), (70, 124), (81, 125)], C['red_d'])
        a.rect(56, 136, 68, 148, C['red'])
        # head
        a.circle(62, 66, 34, C['skin'])
        a.ell(62, 70, 34, 28, C['skin'])
        # hair cap + fringe
        a.ell(62, 40, 39, 26, C['red'])
        for i, x in enumerate((26, 38, 48, 58, 70, 82, 94)):
            tip = 62 + (6 if i % 2 else 10)
            a.poly([(x - 7, 42), (x + 7, 42), (x + 1, tip), (x - 4, tip)], C['red'])
        a.arc(62, 38, 33, 18, 200, 340, C['red_l'], 2)
        a.arc(62, 44, 30, 15, 210, 260, C['red_xl'], 1)
        a.line([(62, 14), (70, 4), (78, 7)], C['red'], 2)
        a.line([(64, 14), (71, 6)], C['red_l'], 1)
        # brows
        if kind == 'teto_angry':
            a.line([(36, 58), (52, 64)], C['red_d'], 2)
            a.line([(88, 58), (72, 64)], C['red_d'], 2)
            eye(a, 44, 72, 9, 10, C['red_l'], lash=C['red_d'])
            eye(a, 80, 72, 9, 10, C['red_l'], lash=C['red_d'])
            # open mouth (shouting)
            a.poly([(52, 92), (72, 92), (68, 102), (56, 102)], C['red_d'])
            a.poly([(56, 94), (68, 94), (66, 98), (58, 98)], C['pink'])
            a.rect(58, 92, 66, 93, C['cream'])
        else:
            a.line([(35, 59), (53, 62)], C['red_d'], 2)
            a.line([(89, 59), (71, 62)], C['red_d'], 2)
            eye(a, 44, 72, 9.5, 11, C['red_l'], lash=C['red_d'])
            eye(a, 80, 72, 9.5, 11, C['red_l'], lash=C['red_d'])
            a.line([(52, 94), (62, 98), (73, 93)], C['red_d'], 2)
            a.px(64, 100, C['pink'])
        a.px(34, 84, C['skin_d']); a.px(38, 85, C['skin_d'])
        a.px(86, 85, C['skin_d']); a.px(90, 84, C['skin_d'])
        a.px(54, 80, C['skin_l'])
        a.outline()
    else:
        # twin tails
        for sx in (-1, 1):
            x = 62 + sx * 46
            a.poly([(x - 14, 46), (x + 14, 46), (x + 26 + sx * 4, 108), (x + 16 + sx * 6, 142),
                    (x - 4 + sx * 4, 136), (x - 16 + sx * 4, 100)], C['teal'])
            a.poly([(x - 4, 50), (x + 8, 50), (x + 22 + sx * 4, 108), (x + 12 + sx * 5, 134),
                    (x + 2 + sx * 4, 118), (x - 6 + sx * 4, 86)], C['teal_l'])
            a.poly([(x + 12, 52), (x + 20, 56), (x + 26 + sx * 4, 100), (x + 20 + sx * 4, 124)], C['teal_d'])
            a.rect(x - 14, 44, x + 14, 53, C['red'])
            a.rect(x - 12, 46, x + 12, 47, C['red_l'])
            a.rect(x - 4, 46, x + 4, 51, C['ink'])
            a.px(x - 8, 60, C['teal_xl']); a.px(x - 6, 70, C['teal_xl'])
        # shoulders
        a.poly([(36, 110), (88, 110), (100, 148), (24, 148)], C['cream'])
        a.poly([(36, 110), (50, 110), (42, 148), (24, 148)], C['grey_l'])
        a.poly([(74, 110), (88, 110), (100, 148), (82, 148)], C['grey_l'])
        a.poly([(44, 108), (62, 124), (52, 132), (36, 116)], C['teal_l'])
        a.poly([(80, 108), (62, 124), (72, 132), (88, 116)], C['teal_l'])
        a.rect(58, 140, 66, 148, C['red'])
        a.rect(38, 140, 86, 148, C['teal_d'])
        a.rect(60, 140, 64, 148, C['gold'])
        # head
        a.circle(62, 68, 34, C['skin'])
        a.ell(62, 72, 34, 27, C['skin'])
        # hair
        a.ell(62, 42, 40, 26, C['teal'])
        for i, x in enumerate((26, 38, 50, 62, 74, 86, 96)):
            tip = 64 + (8 if i % 2 else 3)
            a.poly([(x - 7, 44), (x + 8, 44), (x + 2, tip), (x - 3, tip)], C['teal'])
        a.arc(62, 40, 34, 18, 200, 340, C['teal_l'], 2)
        a.arc(62, 46, 30, 14, 210, 260, C['teal_xl'], 1)
        a.line([(62, 16), (70, 5), (79, 8)], C['teal'], 2)
        a.line([(64, 15), (71, 7)], C['teal_l'], 1)
        # side locks
        a.poly([(24, 56), (32, 58), (28, 100), (20, 92)], C['teal'])
        a.poly([(100, 56), (92, 58), (96, 100), (104, 92)], C['teal'])
        a.poly([(26, 60), (30, 62), (27, 92), (24, 86)], C['teal_l'])
        a.poly([(98, 60), (94, 62), (97, 92), (100, 86)], C['teal_l'])
        if kind == 'miku_hypno':
            # spiral eyes
            for cx in (44, 80):
                a.circle(cx, 74, 11, C['cream'])
                for k, col in ((10, C['teal']), (7, C['teal_l']), (4, C['teal_d']), (1.5, C['ink'])):
                    a.arc(cx, 74, k, k, 0, 300, col, 1)
                a.line([(cx, 74), (cx + 6, 69)], C['teal_d'])
            a.line([(35, 58), (53, 60)], C['teal_d'], 2)
            a.line([(89, 58), (71, 60)], C['teal_d'], 2)
            # wide grin
            a.poly([(46, 92), (78, 92), (74, 104), (50, 104)], C['red_d'])
            a.rect(50, 92, 74, 94, C['cream'])
            a.poly([(52, 98), (72, 98), (68, 102), (56, 102)], C['pink'])
        elif kind == 'miku_smug':
            # closed happy-eye crescents
            a.line([(34, 72), (44, 66), (54, 72)], C['teal_d'], 3)
            a.line([(70, 72), (80, 66), (90, 72)], C['teal_d'], 3)
            a.line([(36, 76), (44, 80), (52, 76)], C['teal'], 1)
            a.line([(72, 76), (80, 80), (88, 76)], C['teal'], 1)
            a.line([(35, 57), (53, 55)], C['teal_d'], 2)
            a.line([(89, 57), (71, 55)], C['teal_d'], 2)
            a.line([(50, 92), (62, 98), (76, 90)], C['red_d'], 2)
            a.px(62, 100, C['pink']); a.px(66, 99, C['pink'])
        else:
            a.line([(35, 57), (53, 60)], C['teal_d'], 2)
            a.line([(89, 57), (71, 60)], C['teal_d'], 2)
            eye(a, 44, 72, 9.5, 11, C['teal_l'], lash=C['teal_d'])
            eye(a, 80, 72, 9.5, 11, C['teal_l'], lash=C['teal_d'])
            a.line([(52, 93), (62, 98), (73, 92)], C['red_d'], 2)
        a.px(34, 86, C['skin_d']); a.px(38, 87, C['skin_d'])
        a.px(86, 87, C['skin_d']); a.px(90, 86, C['skin_d'])
        a.px(54, 82, C['skin_l'])
        a.outline()
    name = kind + '_p'
    reg('chars', name, a)


# ===========================================================================
# ENEMIES
# ===========================================================================
def make_enemies():
    # ---- CRT television ---------------------------------------------------
    a = Art(48, 46, anchor=(24, 24))
    a.line([(18, 10), (11, 2)], C['grey_l']); a.line([(30, 10), (37, 2)], C['grey_l'])
    a.circle(11, 2, 1.6, C['red_l']); a.circle(37, 2, 1.6, C['red_l'])
    a.rect(6, 10, 42, 38, C['purple'])
    a.rect(6, 10, 42, 12, C['violet'])
    a.rect(6, 10, 8, 38, C['violet'])
    a.rect(40, 12, 42, 38, C['plum'])
    a.rect(10, 14, 34, 33, C['teal_d'])
    a.rect(11, 15, 33, 32, C['ink'])
    # static lines
    for i in range(9):
        a.rect(12 + (i * 5) % 18, 16 + i * 1.8, 12 + (i * 5) % 18 + 3, 16.8 + i * 1.8, C['teal'])
    # hypnotic eye on screen
    eye(a, 22, 23, 6.5, 5.0, C['red_l'], lash=None)
    a.line([(15, 17), (22, 19), (29, 17)], C['teal_l'])
    # knobs + grille
    a.circle(38, 18, 2.2, C['gold']); a.circle(38, 18, 1.0, C['gold_d'])
    a.circle(38, 25, 2.2, C['grey']); a.circle(38, 25, 1.0, C['grey_d'])
    for i in range(4):
        a.rect(37, 29 + i * 2, 40, 30 + i * 2, C['grey_d'])
    # feet
    a.rect(10, 38, 16, 42, C['grey_d']); a.rect(32, 38, 38, 42, C['grey_d'])
    a.px(12, 12, C['lilac']); a.px(13, 12, C['lilac'])
    a.outline()
    reg('enemies', 'e_tv', a)

    # ---- boombox ----------------------------------------------------------
    a = Art(48, 44, anchor=(24, 24))
    a.rect(16, 4, 32, 7, C['gold_d']); a.rect(16, 4, 32, 5, C['gold'])
    a.rect(18, 7, 30, 10, C['grey_d'])
    a.rect(6, 10, 42, 38, C['red_d'])
    a.rect(6, 10, 42, 12, C['red'])
    a.rect(6, 10, 8, 38, C['red'])
    a.rect(40, 12, 42, 38, C['purple'])
    for cx in (16, 32):
        a.circle(cx, 25, 9.5, C['grey_d'])
        a.circle(cx, 25, 7.5, C['ink'])
        a.circle(cx, 25, 5, C['grey'])
        a.circle(cx, 25, 2.6, C['gold'])
        a.px(cx - 3, 21, C['white']); a.px(cx - 4, 22, C['grey_l'])
    a.rect(22, 13, 26, 16, C['teal_l'])
    a.rect(23, 14, 25, 15, C['ink'])
    for i in range(3):
        a.px(21 + i * 3, 34, C['gold'])
    a.rect(8, 38, 12, 41, C['grey_d']); a.rect(36, 38, 40, 41, C['grey_d'])
    a.outline()
    reg('enemies', 'e_speaker', a)

    # ---- card soldier -----------------------------------------------------
    a = Art(32, 44, anchor=(16, 24))
    # legs
    a.rect(11, 32, 14, 41, C['cream']); a.rect(18, 32, 21, 41, C['cream'])
    a.rect(10, 39, 15, 42, C['ink']); a.rect(17, 39, 22, 42, C['ink'])
    a.rect(11, 33, 14, 34, C['red'])
    a.rect(18, 33, 21, 34, C['red'])
    # arms
    a.line([(8, 20), (2, 24)], C['cream'], 2); a.line([(24, 20), (30, 24)], C['cream'], 2)
    a.circle(2, 25, 2.2, C['white']); a.circle(30, 25, 2.2, C['white'])
    # card body
    a.rect(7, 5, 25, 34, C['red'])
    a.rect(9, 7, 23, 32, C['cream'])
    a.rect(7, 5, 25, 7, C['red_l'])
    a.rect(7, 32, 25, 34, C['red_d'])
    # suit
    a.circle(16, 15, 4.2, C['red'])
    a.poly([(16, 26), (11.5, 18), (20.5, 18)], C['red'])
    a.rect(15, 24, 17, 29, C['red'])
    a.px(14, 13, C['red_l'])
    # face
    eye(a, 13, 18, 2.0, 2.6, C['red_l']); eye(a, 19, 18, 2.0, 2.6, C['red_l'])
    a.line([(14, 23), (16, 24), (18, 23)], C['red_d'])
    a.px(11, 12, C['gold']); a.px(21, 12, C['gold'])
    a.outline()
    reg('enemies', 'e_card', a)

    # ---- lollipop drone ---------------------------------------------------
    a = Art(32, 44, anchor=(16, 24))
    # wings
    a.ell(6, 11, 5, 3.2, C['cream']); a.ell(26, 11, 5, 3.2, C['cream'])
    a.ell(5, 10, 3, 1.6, C['white']); a.ell(27, 10, 3, 1.6, C['white'])
    # stick
    a.rect(15, 24, 17, 42, C['cream'])
    for y in range(26, 42, 4):
        a.rect(15, y, 17, y + 1, C['pink'])
    # candy head
    a.circle(16, 14, 11.5, C['pink_d'])
    a.circle(16, 14, 10.5, C['pink'])
    a.arc(16, 14, 8, 8, 20, 200, C['white'], 2)
    a.arc(16, 14, 5.5, 5.5, 180, 340, C['white'], 2)
    a.arc(16, 14, 3, 3, 20, 200, C['white'], 1)
    a.px(10, 7, C['pink_l']); a.px(11, 6, C['pink_l']); a.px(12, 6, C['pink_l'])
    # cute face
    eye(a, 12, 14, 1.8, 2.2, C['violet'], pupil=C['ink'])
    eye(a, 20, 14, 1.8, 2.2, C['violet'], pupil=C['ink'])
    a.line([(14, 19), (16, 20), (18,19)], C['red_d'])
    a.px(9, 17, C['red_l']); a.px(23, 17, C['red_l'])
    a.outline()
    reg('enemies', 'e_lolli', a)

    # ---- carousel horse ---------------------------------------------------
    a = Art(60, 52, anchor=(30, 28))
    # tail
    a.poly([(12, 26), (3, 18), (1, 24), (6, 30), (11, 32)], C['teal'])
    a.poly([(11, 27), (5, 22), (4, 25), (8, 29)], C['teal_l'])
    # legs (gallop)
    for pts, col in (([(20, 38), (14, 47), (11, 48), (12, 44), (17, 37)], C['cream']),
                     ([(24, 39), (22, 47), (19, 49), (19, 45), (22, 38)], C['grey_l']),
                     ([(38, 38), (44, 46), (48, 47), (46, 43), (40, 36)], C['cream']),
                     ([(41, 37), (49, 42), (53, 42), (50, 38), (43, 34)], C['grey_l'])):
        a.poly(pts, col)
    # hooves
    a.rect(10, 47, 14, 50, C['purple']); a.rect(18, 48, 22, 51, C['purple'])
    a.rect(46, 46, 50, 49, C['purple']); a.rect(51, 41, 55, 44, C['purple'])
    # body
    a.ell(30, 29, 18, 10.5, C['cream'])
    a.ell(30, 32, 16, 7, C['grey_l'])
    a.ell(33, 25, 12, 6, C['white'])
    # neck + head
    a.poly([(40, 26), (48, 12), (54, 15), (47, 32)], C['cream'])
    a.ell(51, 12, 9, 6.5, C['cream'])
    a.poly([(55, 8), (60, 6), (58, 13), (53, 12)], C['grey_l'])
    # ears
    a.poly([(47, 7), (48, 1), (51, 6)], C['cream'])
    # mane
    a.poly([(45, 8), (38, 14), (33, 22), (37, 23), (42, 16), (48, 11)], C['gold'])
    a.line([(44, 10), (39, 17), (35, 22)], C['gold_l'])
    a.poly([(43, 9), (36, 16), (32, 24), (34, 24), (39, 18), (45, 12)], C['pink'])
    # eye + nostril
    a.circle(52, 11, 1.8, C['ink']); a.px(52, 10, C['white'])
    a.px(56, 8, C['cream'])
    # saddle
    a.poly([(24, 24), (38, 24), (40, 34), (22, 34)], C['red'])
    a.rect(24, 24, 38, 26, C['red_l'])
    a.rect(22, 32, 40, 35, C['gold'])
    a.rect(29, 27, 33, 31, C['gold_l'])
    a.px(27, 28, C['cream']); a.px(35, 28, C['cream'])
    a.outline()
    reg('enemies', 'e_horse', a)

    # ---- marionette -------------------------------------------------------
    a = Art(36, 52, anchor=(18, 28))
    # hat (jester)
    a.poly([(18, 9), (4, 1), (12, 12)], C['red'])
    a.poly([(18, 9), (32, 1), (24, 12)], C['teal'])
    a.circle(4, 2, 2.0, C['gold']); a.circle(32, 2, 2.0, C['gold'])
    a.px(4, 1, C['gold_l']); a.px(32, 1, C['gold_l'])
    a.poly([(11, 11), (25, 11), (22, 7), (14, 7)], C['gold'])
    # arms
    a.line([(11, 26), (4, 34)], C['cream'], 2); a.line([(25, 26), (32, 34)], C['cream'], 2)
    a.circle(3.5, 35, 2.6, C['white']); a.circle(32.5, 35, 2.6, C['white'])
    # body: harlequin diamond suit
    a.poly([(10, 22), (26, 22), (28, 40), (8, 40)], C['cream'])
    for j in range(3):
        for i in range(3):
            x = 12 + i * 5 + (2.5 if j % 2 else 0)
            y = 25 + j * 5
            col = C['red'] if (i + j) % 2 == 0 else C['teal']
            a.poly([(x, y - 2.6), (x + 2.6, y), (x, y + 2.6), (x - 2.6, y)], col)
    a.rect(8, 38, 28, 41, C['gold_d'])
    # legs
    a.poly([(13, 41), (17, 41), (14, 49), (11, 49)], C['grey_d'])
    a.poly([(19, 41), (23, 41), (25, 49), (22, 49)], C['grey_d'])
    a.poly([(11, 48), (15, 48), (13, 51), (9, 51)], C['red'])
    a.poly([(21, 48), (25, 48), (27, 51), (23, 51)], C['red'])
    # head
    a.circle(18, 17, 9, C['skin'])
    a.ell(18, 18, 9, 7.5, C['skin'])
    # hair fringe
    a.ell(18, 11, 9.5, 4.5, C['purple'])
    a.poly([(10, 11), (12, 15), (14, 11)], C['purple'])
    a.poly([(16, 11), (18, 15), (20, 11)], C['purple'])
    a.poly([(22, 11), (24, 15), (26, 11)], C['purple'])
    # eyes: button X's
    a.line([(12, 16), (15, 19)], C['ink']); a.line([(15, 16), (12, 19)], C['ink'])
    a.line([(21, 16), (24, 19)], C['ink']); a.line([(24, 16), (21, 19)], C['ink'])
    # painted cheeks and smile
    a.px(10, 21, C['red_l']); a.px(11, 21, C['red_l'])
    a.px(25, 21, C['red_l']); a.px(26, 21, C['red_l'])
    a.line([(15, 22), (18, 24), (21, 22)], C['red_d'])
    a.outline()
    reg('enemies', 'e_puppet', a)

    # ---- spotlight lamp ---------------------------------------------------
    a = Art(40, 44, anchor=(20, 24))
    a.rect(16, 2, 24, 5, C['grey_d']); a.rect(16, 2, 24, 3, C['grey_l'])
    a.rect(19, 5, 21, 11, C['grey_d'])
    # ring / yoke
    a.arc(20, 16, 15, 10, 180, 360, C['grey'], 2)
    # barrel
    a.poly([(8, 12), (32, 12), (35, 30), (5, 30)], C['grey_d'])
    a.poly([(9, 13), (15, 13), (13, 29), (7, 29)], C['grey'])
    a.poly([(26, 13), (32, 13), (34, 29), (28, 29)], C['ink'])
    a.rect(6, 28, 34, 32, C['grey'])
    # barn doors
    a.poly([(8, 12), (2, 6), (4, 22), (7, 22)], C['ink'])
    a.poly([(32, 12), (38, 6), (36, 22), (33, 22)], C['ink'])
    # lens
    a.circle(20, 21, 9, C['gold_d'])
    a.circle(20, 21, 7.4, C['gold'])
    a.circle(20, 21, 5.0, C['gold_l'])
    a.circle(20, 21, 2.6, C['white'])
    a.px(15, 17, C['cream']); a.px(16, 16, C['cream'])
    # red tab
    a.rect(18, 33, 22, 37, C['red'])
    a.outline()
    reg('enemies', 'e_lamp', a)

    # ---- microphone (mini boss) -------------------------------------------
    a = Art(60, 70, anchor=(30, 38))
    # side bows
    a.poly([(14, 42), (2, 34), (2, 50)], C['red'])
    a.poly([(46, 42), (58, 34), (58, 50)], C['red'])
    a.circle(14, 42, 3.4, C['red_l']); a.circle(46, 42, 3.4, C['red_l'])
    # handle
    a.poly([(24, 46), (36, 46), (33, 68), (27, 68)], C['grey_d'])
    a.poly([(26, 46), (30, 46), (29, 68), (27, 68)], C['grey'])
    a.rect(23, 44, 37, 50, C['gold'])
    a.rect(25, 45, 35, 46, C['gold_l'])
    # star emblem
    star_shape(a, 30, 57, 5.5, C['gold'], C['gold_l'])
    # head dome
    a.circle(30, 26, 20, C['grey_d'])
    a.circle(30, 26, 18, C['grey_l'])
    a.pie(30, 26, 18, 18, 180, 360, C['grey'])
    # mesh grid
    for i in range(-3, 4):
        a.line([(30 + i * 4.6, 9), (30 + i * 4.6, 43)], C['grey_d'])
        a.line([(13, 26 + i * 4.6), (47, 26 + i * 4.6)], C['grey_d'])
    a.circle(30, 26, 18, C['grey_d'])
    a.circle(30, 26, 16, C['grey_d'])
    for i in range(-3, 4):
        for j in range(-3, 4):
            if i * i + j * j <= 9:
                a.px(30 + i * 4.2, 26 + j * 4.2, C['ink'])
    a.circle(30, 26, 17, C['grey_l'])
    for i in range(-3, 4):
        for j in range(-3, 4):
            if i * i + j * j <= 10:
                a.px(30 + i * 4.0, 26 + j * 4.0, C['grey_d'])
    # highlight
    a.arc(30, 26, 14, 14, 200, 290, C['white'], 2)
    a.px(21, 17, C['cream']); a.px(22, 15, C['cream'])
    # ring at base of head
    a.ell(30, 45, 20, 5, C['gold'])
    a.ell(30, 44, 20, 4, C['gold_l'])
    a.ell(30, 44, 14, 2.4, C['gold_d'])
    a.outline()
    reg('enemies', 'e_mic', a)


# ===========================================================================
# BULLETS & SHOTS
# ===========================================================================
def make_bullets():
    # --- hypnotic orb (small) ---
    a = Art(16, 16)
    a.circle(8, 8, 7.2, C['out'])
    a.circle(8, 8, 6.2, C['violet'])
    a.arc(8, 8, 4.6, 4.6, 0, 260, C['lilac'], 2)
    a.circle(8, 8, 3.4, C['teal'])
    a.arc(8, 8, 2.2, 2.2, 160, 20, C['teal_l'], 1)
    a.circle(8, 8, 1.6, C['white'])
    a.px(5, 5, C['teal_xl'])
    reg('bullets', 'b_orb', a)

    # --- big eye orb ---
    a = Art(28, 28)
    a.circle(14, 14, 13, C['out'])
    a.circle(14, 14, 12, C['red_d'])
    a.circle(14, 14, 11, C['red'])
    a.arc(14, 14, 10.4, 10.4, 190, 330, C['red_l'], 2)
    a.circle(14, 14, 8.2, C['cream'])
    a.circle(14, 14, 5.6, C['teal'])
    a.circle(14, 14, 3.6, C['teal_d'])
    a.circle(14, 14, 2.0, C['ink'])
    a.px(11, 10, C['white']); a.px(12, 9, C['white'])
    a.px(16, 11, C['teal_xl'])
    reg('bullets', 'b_orb_big', a)

    # --- candy ---
    a = Art(16, 16)
    a.circle(8, 8, 7.2, C['pink_d'])
    a.circle(8, 8, 6.2, C['pink'])
    a.arc(8, 8, 4.6, 4.6, 30, 210, C['white'], 2)
    a.arc(8, 8, 2.6, 2.6, 200, 20, C['white'], 1)
    a.circle(8, 8, 1.6, C['pink_l'])
    a.px(5, 5, C['white'])
    reg('bullets', 'b_candy', a)

    # --- star ---
    a = Art(16, 16)
    star_shape(a, 8, 8, 7.6, C['out'])
    star_shape(a, 8, 8, 6.4, C['gold'])
    star_shape(a, 8, 8, 3.6, C['gold_l'])
    a.circle(8, 8, 1.4, C['white'])
    a.px(4, 5, C['cream'])
    reg('bullets', 'b_star', a)

    # --- playing card ---
    a = Art(14, 18)
    a.rect(1, 1, 13, 17, C['out'])
    a.rect(2, 2, 12, 16, C['red'])
    a.rect(3, 3, 11, 15, C['cream'])
    a.poly([(7, 5), (10.5, 9), (7, 13), (3.5, 9)], C['red'])
    a.px(6, 8, C['red_xl']); a.px(7, 8, C['red_l'])
    a.px(2, 2, C['red_xl']); a.px(11, 2, C['red_xl'])
    reg('bullets', 'b_card', a)

    # --- music note ---
    a = Art(16, 16)
    a.ell(6, 12, 4.0, 3.0, C['out'])
    a.ell(6, 12, 3.0, 2.2, C['teal_l'])
    a.rect(8, 3, 10, 12, C['out'])
    a.rect(9, 4, 9, 11, C['teal_l'])
    a.poly([(9, 3), (14, 5), (14, 8), (9, 6)], C['out'])
    a.poly([(10, 4), (13, 5.4), (13, 7), (10, 5.8)], C['teal_xl'])
    a.px(5, 11, C['white'])
    reg('bullets', 'b_note', a)

    # --- rice (fast aimed shot: warm orange) ---
    a = Art(8, 12)
    a.poly([(4, 0), (7.4, 6), (4, 11), (0.6, 6)], C['out'])
    a.poly([(4, 1.4), (6.4, 6), (4, 9.6), (1.6, 6)], hx('#ff8a3a'))
    a.poly([(4, 3.0), (5.2, 6), (4, 9.0), (2.8, 6)], hx('#ffe0b0'))
    a.px(4, 6, C['white'])
    reg('bullets', 'b_rice', a)

    # --- eye ---
    a = Art(20, 20)
    a.circle(10, 10, 9.6, C['out'])
    a.circle(10, 10, 8.6, C['cream'])
    a.circle(10, 10, 5.8, C['red'])
    a.circle(10, 10, 4.2, C['red_l'])
    a.circle(10, 10, 2.2, C['ink'])
    a.px(7, 6, C['white']); a.px(8, 5, C['white'])
    a.px(12, 8, C['red_xl'])
    a.line([(4, 6), (7, 8)], C['red_d'])
    a.line([(16, 6), (13, 8)], C['red_d'])
    reg('bullets', 'b_eye', a)

    # --- heart ---
    a = Art(16, 16)
    heart_shape(a, 8, 8, 7.4, C['out'])
    heart_shape(a, 8, 8, 6.2, C['red'])
    heart_shape(a, 8, 8, 4.8, C['pink'])
    a.circle(8, 8.4, 2.3, C['pink_l'])
    a.circle(8, 8.6, 1.5, C['white'])
    a.px(4, 4, C['white']); a.px(5, 4, C['white']); a.px(4, 5, C['white'])
    reg('bullets', 'b_heart', a)

    # --- spade ---
    a = Art(16, 16)
    a.circle(8, 6.4, 5.4, C['out'])
    a.poly([(8, 15), (1.6, 8.4), (14.4, 8.4)], C['out'])
    a.rect(6.6, 9, 9.4, 14, C['out'])
    a.circle(8, 6.4, 4.2, C['violet'])
    a.poly([(8, 13), (3.2, 8.6), (12.8, 8.6)], C['violet'])
    a.rect(7.2, 9.4, 8.8, 12.6, C['violet'])
    a.circle(8, 6.6, 2.0, C['lilac'])
    a.circle(8, 6.8, 1.0, C['white'])
    reg('bullets', 'b_spade', a)

    # --- tiny TV ---
    a = Art(16, 16)
    a.line([(3, 3), (1, 0)], C['grey_l']); a.line([(13, 3), (15, 0)], C['grey_l'])
    a.rect(1, 3, 15, 13, C['out'])
    a.rect(2, 4, 14, 12, C['purple'])
    a.rect(3, 5, 11, 11, C['ink'])
    a.rect(4, 6, 6, 7, C['teal_l']); a.rect(7, 6, 10, 7, C['teal'])
    a.rect(4, 8, 8, 9, C['teal']); a.rect(9, 8, 10, 9, C['teal_l'])
    a.rect(12, 6, 13, 7, C['gold']); a.rect(12, 9, 13, 10, C['gold'])
    a.rect(3, 13, 5, 14, C['grey_d']); a.rect(11, 13, 13, 14, C['grey_d'])
    reg('bullets', 'b_tv', a)

    # --- small microphone ---
    a = Art(14, 22)
    a.circle(7, 6, 6.2, C['out'])
    a.circle(7, 6, 5.2, C['grey_l'])
    a.circle(7, 6, 3.0, C['grey'])
    for i in range(-1, 2):
        a.px(7 + i * 2.4, 6, C['grey_d']); a.px(7, 6 + i * 2.4, C['grey_d'])
    a.px(4, 3, C['white']); a.px(5, 2, C['white'])
    a.rect(6, 11, 8, 19, C['out'])
    a.rect(6.4, 12, 7.6, 18, C['grey'])
    a.rect(5, 11, 9, 13, C['gold'])
    a.rect(5, 17, 9, 19, C['gold_d'])
    a.circle(7, 21, 1.6, C['out'])
    reg('bullets', 'b_mic', a)

    # --- confetti ---
    a = Art(8, 8)
    a.poly([(4, 0), (7, 4), (4, 7), (1, 4)], C['out'])
    a.poly([(4, 1.4), (6, 4), (4, 5.6), (2, 4)], C['gold'])
    a.px(3, 3, C['cream'])
    reg('bullets', 'b_confetti', a)

    # --- lollipop bullet ---
    a = Art(16, 20)
    a.rect(6, 12, 10, 19, C['out'])
    a.rect(7, 12, 9, 18, C['cream'])
    a.circle(8, 8, 7.6, C['out'])
    a.circle(8, 8, 6.6, C['pink'])
    a.arc(8, 8, 4.6, 4.6, 30, 210, C['white'], 2)
    a.arc(8, 8, 2.4, 2.4, 200, 20, C['white'], 1)
    a.circle(8, 8, 1.6, C['white'])
    reg('bullets', 'b_lolli', a)

    # --- player shots: blue-white needles (never used by enemy bullets) ---
    a = Art(8, 16)
    a.poly([(4, 0), (6, 3), (6, 13), (2, 13), (2, 3)], C['out'])
    a.poly([(4, 1.6), (5.2, 4), (5.2, 12), (2.8, 12), (2.8, 4)], C['blue'])
    a.rect(3.5, 4, 4.4, 12, C['white'])
    for y in range(13, 16):
        if y % 2 == 0:
            a.rect(3, y, 5, y, C['blue_l'])
        else:
            a.px(4, y, C['blue'])
    a.px(3, 5, C['blue_l']); a.px(4, 4, C['blue_l'])
    reg('bullets', 's_note', a)

    a = Art(8, 16)
    a.poly([(4, 0), (7, 3), (7, 13), (1, 13), (1, 3)], C['out'])
    a.poly([(4, 1.6), (6.2, 4), (6.2, 12), (1.8, 12), (1.8, 4)], C['blue_l'])
    a.rect(3, 4, 5, 12, C['white'])
    for y in range(13, 16):
        if y % 2 == 0:
            a.rect(2, y, 6, y, C['blue_l'])
        else:
            a.px(3, y, C['blue']); a.px(5, y, C['blue'])
    a.px(2, 5, C['white']); a.px(5, 4, C['white'])
    reg('bullets', 's_note_f', a)


# ===========================================================================
# UI ICONS
# ===========================================================================
def make_ui():
    a = Art(14, 13)
    heart_shape(a, 7, 7, 6.4, C['out'])
    heart_shape(a, 7, 7, 5.4, C['red'])
    heart_shape(a, 7, 6.4, 3.0, C['red_l'])
    a.px(4, 4, C['red_xl']); a.px(4, 3, C['cream'])
    reg('ui', 'ic_heart', a)

    a = Art(14, 13)
    heart_shape(a, 7, 7, 6.4, C['out'])
    heart_shape(a, 7, 7, 5.4, C['plum'])
    heart_shape(a, 7, 7, 3.8, C['purple'])
    reg('ui', 'ic_heart_e', a)

    a = Art(12, 12)
    star_shape(a, 6, 6, 5.8, C['out'])
    star_shape(a, 6, 6, 4.8, C['gold'])
    star_shape(a, 6, 6, 2.6, C['gold_l'])
    a.px(4, 4, C['white'])
    reg('ui', 'ic_star', a)

    a = Art(12, 12)
    star_shape(a, 6, 6, 5.8, C['out'])
    star_shape(a, 6, 6, 4.8, C['plum'])
    star_shape(a, 6, 6, 2.2, C['purple'])
    reg('ui', 'ic_star_off', a)

    # cursor triangle for dialogue
    a = Art(10, 10)
    a.poly([(1, 1), (9, 5), (1, 9)], C['out'])
    a.poly([(2.4, 3), (7, 5), (2.4, 7)], C['gold'])
    reg('ui', 'ic_arrow', a)


# ===========================================================================
# BACKGROUND TILES
# ===========================================================================
def make_bg():
    # --- CRT wall tile ---
    a = Art(64, 48)
    a.rect(0, 0, 63, 47, hx('#140a2e'))
    a.rect(2, 2, 29, 45, C['plum'])
    a.rect(2, 2, 29, 4, C['purple'])
    a.rect(4, 6, 27, 42, C['ink'])
    a.rect(5, 7, 26, 41, hx('#102a3c'))
    for i in range(10):
        for j in range(4):
            c = C['teal'] if (i + j) % 3 else C['teal_l']
            if ((i * 7 + j * 5) % 4) == 0:
                a.rect(6 + i * 2, 9 + j * 8, 7 + i * 2, 10 + j * 8, c)
    a.circle(16, 24, 6.5, C['teal_d'])
    a.circle(16, 24, 4.6, C['teal'])
    a.circle(16, 24, 2.2, C['ink'])
    a.px(14, 21, C['teal_xl'])
    a.rect(1, 1, 29, 1, C['violet'])
    a.rect(1, 45, 29, 45, C['ink'])
    a.rect(33, 2, 62, 45, C['plum'])
    a.rect(33, 2, 62, 4, C['purple'])
    a.rect(35, 6, 60, 42, C['ink'])
    a.rect(36, 7, 59, 41, hx('#2a1038'))
    # magenta screen with hypno rings
    for r, col in ((9, C['pink_d']), (6, C['red']), (3, C['pink']), (1.2, C['pink_l'])):
        a.arc(48, 24, r, r, 0, 300, col, 1)
    a.px(40, 12, C['pink_l']); a.px(41, 11, C['pink_l'])
    a.rect(32, 1, 62, 1, C['violet'])
    a.rect(32, 45, 62, 45, C['ink'])
    reg('bg', 'tile_tv', a)

    # --- velvet curtain tile (vertical folds) ---
    a = Art(48, 64)
    for x in range(48):
        s = math.sin(x / 48.0 * math.pi * 4)
        if s > 0.35:
            col = C['red']
        elif s > -0.2:
            col = C['red_d']
        else:
            col = hx('#5e1028')
        for y in range(64):
            if (x + y) % 9 == 0 and s > 0.35:
                col2 = C['red_l']
            else:
                col2 = col
            a.px(x, y, col2)
    # gold hem at the top
    a.rect(0, 0, 47, 2, C['gold_d'])
    a.rect(0, 0, 47, 0, C['gold'])
    a.rect(0, 3, 47, 3, C['ink'])
    reg('bg', 'tile_curtain', a)

    # --- big hypnotic spiral ---
    a = Art(160, 160)
    cx = cy = 79.5
    for y in range(160):
        for x in range(160):
            dx, dy = x - cx, y - cy
            r = math.hypot(dx, dy)
            if r > 78:
                continue
            ang = math.atan2(dy, dx)
            v = math.sin(ang * 3 + r * 0.16)
            if v > 0.45:
                col = C['lilac']
            elif v > -0.1:
                col = C['violet']
            elif v > -0.55:
                col = C['purple']
            else:
                col = C['plum']
            a.px(x, y, col)
    for r in (78, 62):
        a.arc(cx, cy, r, r, 0, 360, C['lilac'])
    reg('bg', 'spiral', a)

    # --- giant eye ---
    a = Art(112, 112)
    a.ell(56, 56, 54, 40, C['out'])
    a.ell(56, 56, 51, 37, C['cream'])
    a.ell(56, 56, 48, 34, C['white'])
    # veins
    for sx in (-1, 1):
        a.line([(56 + sx * 44, 56), (56 + sx * 30, 48)], C['red_l'])
        a.line([(56 + sx * 42, 62), (56 + sx * 32, 66)], C['red_l'])
        a.line([(56 + sx * 16, 24), (56 + sx * 22, 34)], C['red_l'])
    a.circle(56, 56, 26, C['teal_d'])
    a.circle(56, 56, 23, C['teal'])
    for r in range(22, 4, -3):
        a.arc(56, 56, r, r, 0, 360, C['teal_l'] if r % 2 else C['teal'])
    a.circle(56, 56, 11, C['ink'])
    a.circle(56, 56, 7, C['purple'])
    a.circle(56, 56, 4, C['ink'])
    a.circle(44, 44, 6, C['white'])
    a.circle(42, 42, 3, C['cream'])
    a.ell(56, 56, 52, 38, C['out'])
    a.ell(56, 56, 53, 39, C['out'])
    # erase inside of the ring again to keep sclera bright
    a.ell(56, 56, 51, 37, C['white'])
    a.ell(56, 56, 48, 34, C['cream'])
    a.ell(56, 56, 46, 32, C['white'])
    # redraw veins + iris on top
    for sx in (-1, 1):
        a.line([(56 + sx * 43, 56), (56 + sx * 29, 48)], C['red_l'])
        a.line([(56 + sx * 40, 64), (56 + sx * 31, 68)], C['red_l'])
        a.line([(56 + sx * 15, 26), (56 + sx * 21, 35)], C['red_l'])
    a.circle(56, 56, 26, C['teal_d'])
    a.circle(56, 56, 23, C['teal'])
    for r in range(22, 4, -3):
        a.arc(56, 56, r, r, 0, 360, C['teal_l'] if r % 2 else C['teal'])
    a.circle(56, 56, 11, C['ink'])
    a.circle(56, 56, 7, C['purple'])
    a.circle(56, 56, 4, C['ink'])
    a.circle(44, 44, 6, C['white'])
    a.circle(42, 42, 3, C['cream'])
    # eyelid
    a.arc(56, 56, 52, 38, 180, 360, C['out'], 3)
    a.arc(56, 56, 52, 38, 0, 180, C['out'], 2)
    reg('bg', 'eye_big', a)

    # --- sparkle ---
    a = Art(8, 8)
    a.rect(3, 0, 4, 7, C['gold_l']); a.rect(0, 3, 7, 4, C['gold_l'])
    a.rect(3, 2, 4, 5, C['white']); a.rect(2, 3, 5, 4, C['white'])
    a.px(3, 3, C['white'])
    reg('bg', 'sparkle', a)

    # --- title emblem: TV-flower? use a wide stage canopy tile ---
    a = Art(64, 32)
    for x in range(0, 64, 8):
        a.poly([(x, 0), (x + 8, 0), (x + 4, 28), (x - 4, 28)], C['red'] if (x // 8) % 2 else C['cream'])
    a.rect(0, 26, 63, 31, C['gold_d'])
    a.rect(0, 26, 63, 27, C['gold'])
    a.rect(0, 31, 63, 31, C['ink'])
    reg('bg', 'tile_canopy', a)


# ===========================================================================
# BUILD
# ===========================================================================
def build():
    make_teto()
    make_miku()
    for k in ('teto', 'teto_angry', 'miku', 'miku_smug', 'miku_hypno'):
        portrait(k)
    make_enemies()
    make_bullets()
    make_ui()
    make_bg()

    for name, a in SPRITES.items():
        a.save(os.path.join(ASSETS, name + '.png'))

    # ---- contact sheets (3x) ----
    def sheet(names, path, cols, scale=3, pad=6):
        ims = [(n, SPRITES[n].img.resize((SPRITES[n].w * scale, SPRITES[n].h * scale), Image.NEAREST))
               for n in names]
        cw = max(im.width for _, im in ims) + pad * 2
        ch = max(im.height for _, im in ims) + pad * 2
        rows = (len(ims) + cols - 1) // cols
        out = Image.new('RGB', (cols * cw, rows * ch), (14, 8, 30))
        for i, (n, im) in enumerate(ims):
            x = (i % cols) * cw + (cw - im.width) // 2
            y = (i // cols) * ch + (ch - im.height) // 2
            out.paste(im, (x, y), im)
        out.save(path)

    sheet(GROUPS['chars'], os.path.join(ASSETS, '_sheet_chars.png'), 3, scale=2)
    sheet(GROUPS['enemies'], os.path.join(ASSETS, '_sheet_enemies.png'), 4, scale=3)
    sheet(GROUPS['bullets'] + GROUPS['ui'], os.path.join(ASSETS, '_sheet_bullets.png'), 6, scale=4)
    sheet(GROUPS['bg'], os.path.join(ASSETS, '_sheet_bg.png'), 3, scale=2)

    # ---- RLE encode to JS ----
    ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_+*/=~@#!%^"
    assert len(ALPHA) == 64

    def encode(a):
        px = a.img.load()
        pal = []
        cmap = {}
        runs = []
        for y in range(a.h):
            for x in range(a.w):
                c = px[x, y]
                if c[3] < 128:
                    idx = 0
                else:
                    key = (c[0], c[1], c[2])
                    if key not in cmap:
                        cmap[key] = len(pal) + 1
                        pal.append('#%02x%02x%02x' % key)
                    idx = cmap[key]
                runs.append(idx)
        out = []
        i = 0
        n = len(runs)
        while i < n:
            j = i
            while j < n and runs[j] == runs[i]:
                j += 1
            out.append(ALPHA[runs[i]] + str(j - i))
            i = j
        assert len(pal) < 63, (len(pal), 'palette too big for', [k for k, v in SPRITES.items() if v is a])
        return pal, ''.join(out)

    lines = []
    lines.append('// --- GENERATED SPRITE DATA (tools/gen_art.py) -------------------------------')
    lines.append('// Each sprite: w/h = size, ax/ay = anchor (hitbox centre / draw origin),')
    lines.append('// pal = palette, d = flat RLE run list (char = palette index, digits = count,')
    lines.append('// index 0 = transparent). Decoded at boot into offscreen canvases.')
    lines.append('const SPRITE_DATA = {')
    for name in SPRITES:
        a = SPRITES[name]
        pal, d = encode(a)
        lines.append('  %s: { w: %d, h: %d, ax: %d, ay: %d, pal: [%s], d: "%s" },' % (
            name, a.w, a.h, a.anchor[0], a.anchor[1],
            ','.join('"%s"' % c for c in pal), d))
    lines.append('};')
    out_path = os.path.join(ROOT, 'src', '15_sprites_data.js')
    with open(out_path, 'w') as f:
        f.write('\n'.join(lines) + '\n')

    total = sum(len(encode(SPRITES[n])[1]) for n in SPRITES)
    print('sprites: %d, payload: %.1f KB' % (len(SPRITES), total / 1024))
    for g, names in GROUPS.items():
        print(' %-8s %s' % (g, ' '.join(names)))


if __name__ == '__main__':
    build()
