import math
import random
from PIL import Image, ImageDraw, ImageFilter, ImageChops

S = 4

INK = (23, 19, 37, 255)
INDIGO_D = (26, 35, 64, 255)
INDIGO_M = (45, 63, 107, 255)
INDIGO_L = (79, 103, 156, 255)
CREAM = (244, 234, 214, 255)
CREAM_D = (214, 197, 170, 255)
WHITE = (251, 247, 239, 255)
VERM = (204, 59, 51, 255)
VERM_D = (142, 38, 32, 255)
GOLD = (224, 177, 84, 255)
GOLD_L = (240, 208, 138, 255)
GOLD_D = (166, 120, 42, 255)
BLOSSOM = (246, 179, 196, 255)
BLOSSOM_D = (226, 115, 143, 255)
BLOSSOM_L = (253, 226, 234, 255)
TEAL = (63, 192, 180, 255)
TEAL_D = (36, 138, 132, 255)
TEAL_L = (137, 224, 214, 255)
SKIN = (247, 224, 203, 255)
SKIN_S = (228, 186, 164, 255)
HAIR_B = (247, 231, 168, 255)
HAIR_B_D = (214, 183, 108, 255)
PURPLE = (76, 54, 96, 255)


def canvas(w, h):
    return Image.new('RGBA', (int(w * S), int(h * S)), (0, 0, 0, 0))


def P(*pts):
    return [(x * S, y * S) for x, y in pts]


def draw_poly(d, pts, fill, outline=None, width=0):
    d.polygon(P(*pts), fill=fill, outline=outline, width=int(width * S))


def draw_ellipse(d, cx, cy, rx, ry, fill, outline=None, width=0):
    d.ellipse([(cx - rx) * S, (cy - ry) * S, (cx + rx) * S, (cy + ry) * S],
              fill=fill, outline=outline, width=int(width * S))


def draw_line(d, pts, fill, width=1.0):
    d.line(P(*pts), fill=fill, width=int(width * S), joint='curve')


def draw_arc(d, cx, cy, rx, ry, a0, a1, fill, width=1.0):
    d.arc([(cx - rx) * S, (cy - ry) * S, (cx + rx) * S, (cy + ry) * S],
          a0, a1, fill=fill, width=int(width * S))


def tapered(d, p0, p1, w0, w1, fill, seg=10):
    x0, y0 = p0
    x1, y1 = p1
    dx, dy = x1 - x0, y1 - y0
    ln = math.hypot(dx, dy) or 1e-6
    nx, ny = -dy / ln, dx / ln
    left, right = [], []
    for i in range(seg + 1):
        t = i / seg
        cx, cy = x0 + dx * t, y0 + dy * t
        w = (w0 + (w1 - w0) * t) * 0.5
        left.append((cx + nx * w, cy + ny * w))
        right.append((cx - nx * w, cy - ny * w))
    draw_poly(d, left + right[::-1], fill)


def bezier(p0, p1, p2, p3, n=24):
    out = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        x = u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0]
        y = u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1]
        out.append((x, y))
    return out


def ink_outline(img, radius=3, color=INK):
    mask = img.getchannel('A')
    k = max(3, int(round(radius * S)) * 2 + 1)
    grown = mask.filter(ImageFilter.MaxFilter(k))
    out = Image.new('RGBA', img.size, (0, 0, 0, 0))
    solid = Image.new('RGBA', img.size, color)
    out.paste(solid, (0, 0), grown)
    out.alpha_composite(img)
    return out


def grain(img, strength=7, seed=7):
    w, h = img.size
    rnd = random.Random(seed)
    px = img.load()
    noise = Image.new('L', (w, h))
    npx = noise.load()
    for y in range(h):
        for x in range(w):
            npx[x, y] = 128 + rnd.randint(-strength, strength) * 4
    n = noise.convert('RGBA')
    n.putalpha(26)
    n.putalpha(ImageChops.multiply(n.getchannel('A'), img.getchannel('A')))
    out = img.copy()
    out.alpha_composite(n)
    return out


def finish(img, path, size, outline=3, textured=True):
    out = ink_outline(img, outline) if outline else img
    out = out.resize(size, Image.LANCZOS)
    if textured:
        out = grain(out, 5, hash(path) & 0xFFFF)
    out.save(path)
    return out


def petal_shape(d, cx, cy, r, ang, fill, outline=None):
    pts = []
    for i in range(41):
        t = i / 40 * math.pi * 2
        rr = r * (0.55 + 0.45 * abs(math.sin(t * 1.0)))
        x = math.cos(t) * rr
        y = math.sin(t) * rr * 0.62
        xr = x * math.cos(ang) - y * math.sin(ang)
        yr = x * math.sin(ang) + y * math.cos(ang)
        pts.append((cx + xr, cy + yr))
    draw_poly(d, pts, fill, outline, 1.0 if outline else 0)


def blossom(d, cx, cy, r, ang, fill, core=GOLD, n=5.0, rot=None):
    rot = ang if rot is None else rot
    for i in range(int(n)):
        a = rot + i * (math.pi * 2 / n)
        px = cx + math.cos(a) * r * 0.52
        py = cy + math.sin(a) * r * 0.52
        pts = []
        for k in range(25):
            t = k / 24 * math.pi * 2
            rr = r * 0.5 * (0.62 + 0.38 * math.sin(t))
            x = math.cos(t) * rr
            y = math.sin(t) * rr * 0.9
            xr = x * math.cos(a) - y * math.sin(a)
            yr = x * math.sin(a) + y * math.cos(a)
            pts.append((px + xr, py + yr))
        draw_poly(d, pts, fill)
    draw_ellipse(d, cx, cy, r * 0.26, r * 0.26, core)


def blend_poly(img, pts, color):
    ov = Image.new('RGBA', img.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    od.polygon(P(*pts), fill=color)
    img.alpha_composite(ov)


def blend_ellipse(img, cx, cy, rx, ry, color):
    ov = Image.new('RGBA', img.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    draw_ellipse(od, cx, cy, rx, ry, color)
    img.alpha_composite(ov)
