"""Tiny pixel-art drawing helpers for the MESMERIZER sprite set.

Everything is drawn at native pixel resolution with hard edges, then an
automatic dark contour is added around opaque pixels, giving the whole set a
consistent 'neon sticker' look: saturated flats + dark plum outline.
"""
from PIL import Image, ImageDraw
import math

OUT = (24, 10, 32, 255)          # contour
P = {}                            # palette shortcuts


def hx(s, a=255):
    s = s.lstrip('#')
    return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), a)


# ---- shared palette -------------------------------------------------------
C = dict(
    out=hx('#180a20'),
    ink=hx('#0c0618'),
    plum=hx('#2a1858'),
    purple=hx('#3a2270'),
    violet=hx('#5a34a8'),
    lilac=hx('#9a7cff'),
    teal_d=hx('#0c6a72'),
    teal=hx('#17a0a0'),
    teal_l=hx('#2fd4c8'),
    teal_xl=hx('#7ff0e4'),
    red_d=hx('#8a1830'),
    red=hx('#d8304a'),
    red_l=hx('#ff5a6e'),
    red_xl=hx('#ff9aa8'),
    pink_d=hx('#c8407f'),
    pink=hx('#ff7ab8'),
    pink_l=hx('#ffb0d8'),
    gold_d=hx('#c08a20'),
    gold=hx('#ffd24a'),
    gold_l=hx('#ffe89a'),
    cream=hx('#fff6ee'),
    white=hx('#ffffff'),
    grey_d=hx('#5a4a6a'),
    grey=hx('#8a7a9a'),
    grey_l=hx('#c0b4d0'),
    skin_d=hx('#f0b498'),
    skin=hx('#ffd8c0'),
    skin_l=hx('#ffe8d8'),
    blue=hx('#4a6cff'),
    blue_l=hx('#8aa0ff'),
    green=hx('#4ad06a'),
)


class Art:
    def __init__(self, w, h, anchor=None):
        self.w, self.h = w, h
        self.img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.img)
        self.anchor = anchor or (w // 2, h // 2)

    # -- primitives --------------------------------------------------------
    def px(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.img.putpixel((int(x), int(y)), c)

    def rect(self, x0, y0, x1, y1, c):
        self.d.rectangle([int(x0), int(y0), int(x1), int(y1)], fill=c)

    def ell(self, cx, cy, rx, ry, c):
        self.d.ellipse([int(round(cx - rx)), int(round(cy - ry)),
                        int(round(cx + rx)), int(round(cy + ry))], fill=c)

    def circle(self, cx, cy, r, c):
        self.ell(cx, cy, r, r, c)

    def poly(self, pts, c):
        self.d.polygon([(int(round(x)), int(round(y))) for x, y in pts], fill=c)

    def line(self, pts, c, w=1):
        self.d.line([(int(round(x)), int(round(y))) for x, y in pts], fill=c, width=w)

    def arc(self, cx, cy, rx, ry, a0, a1, c, w=1):
        self.d.arc([int(cx - rx), int(cy - ry), int(cx + rx), int(cy + ry)], a0, a1, fill=c, width=w)

    def pie(self, cx, cy, rx, ry, a0, a1, c):
        self.d.pieslice([int(cx - rx), int(cy - ry), int(cx + rx), int(cy + ry)], a0, a1, fill=c)

    # -- effects -----------------------------------------------------------
    def outline(self, col=None, thresh=80):
        """Add a 1px contour around the opaque silhouette."""
        col = col or self.out_px
        src = self.img.load()
        w, h = self.w, self.h
        todo = []
        for y in range(h):
            for x in range(w):
                if src[x, y][3] >= thresh:
                    continue
                near = False
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3] >= thresh:
                        near = True
                        break
                if near:
                    todo.append((x, y))
        for x, y in todo:
            self.img.putpixel((x, y), col)

    out_px = (24, 10, 32, 255)

    def glow_outline(self, col, radius=1):
        """Soft halo of `col` around opaque pixels (drawn only where transparent)."""
        src = self.img.load()
        w, h = self.w, self.h
        todo = []
        for y in range(h):
            for x in range(w):
                if src[x, y][3] > 0:
                    continue
                for dx in range(-radius, radius + 1):
                    for dy in range(-radius, radius + 1):
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3] >= 128:
                            todo.append((x, y))
                            break
                    else:
                        continue
                    break
        for x, y in todo:
            self.img.putpixel((x, y), col)

    def shade_bottom(self, frac=0.25, col=(40, 10, 60, 70)):
        """Multiply-blend a darker band on the lower part of opaque pixels."""
        src = self.img.load()
        for y in range(int(self.h * (1 - frac)), self.h):
            for x in range(self.w):
                r, g, b, a = src[x, y]
                if a > 0 and not (r < 60 and g < 40 and b < 70):
                    src[x, y] = (max(0, int(r * 0.78)), max(0, int(g * 0.74)), max(0, int(b * 0.86)), a)

    def dither(self, x0, y0, x1, y1, c, step=2):
        for y in range(y0, y1):
            for x in range(x0, x1):
                if (x + y) % step == 0:
                    self.px(x, y, c)

    def save(self, path, scale=1):
        im = self.img
        if scale != 1:
            im = im.resize((self.w * scale, self.h * scale), Image.NEAREST)
        im.save(path)


# ---- character builders ---------------------------------------------------
def drill(a, cx, cy, r0, r1, n=6, step=None, drift=1.6,
          col=C['red'], hi=C['red_l'], dk=C['red_d'], xl=C['red_xl']):
    """Kasane Teto drill: a cone of overlapping spiral rings."""
    step = step if step is not None else r0 * 1.25
    off = 0.0
    for i in range(n):
        f = i / max(1, n - 1)
        r = r0 + (r1 - r0) * f
        y = cy + step * i
        off = drift * math.sin(i * 1.9)
        a.ell(cx + off, y, r, r * 0.74, col)
        a.arc(cx + off, y, r - 1, r * 0.74 - 1, 200, 330, hi, 1)
        a.arc(cx + off, y + 1, r - 1, r * 0.74 - 1, 20, 150, dk, 1)
        a.px(cx + off - r * 0.45, y - r * 0.3, xl)
        a.px(cx + off - r * 0.3, y - r * 0.45, xl)
    # pointed tip
    r = r1
    y_last = cy + step * (n - 1)
    a.poly([(cx + off - r * 0.55, y_last + r * 0.5),
            (cx + off + r * 0.55, y_last + r * 0.5),
            (cx + off * 1.2, y_last + r * 1.15)], dk)


def eye(a, cx, cy, w, h, iris, pupil=C['ink'], white=C['white'], lash=None, lid=None):
    a.ell(cx, cy, w, h, white)
    a.ell(cx, cy + h * 0.05, w * 0.62, h * 0.82, iris)
    a.ell(cx, cy + h * 0.1, w * 0.3, h * 0.5, pupil)
    a.rect(cx - w * 0.45, cy - h * 0.6, cx - w * 0.1, cy - h * 0.15, white)
    if lash:
        a.line([(cx - w, cy - h * 0.75), (cx - w * 0.2, cy - h)], lash, 1)
        a.line([(cx + w, cy - h * 0.75), (cx + w * 0.2, cy - h)], lash, 1)
    if lid:
        a.line([(cx - w, cy - h * 0.35), (cx, cy - h * 0.8), (cx + w, cy - h * 0.35)], lid, 1)


def heart_shape(a, cx, cy, r, col, hi=None, out=None):
    ir = int(math.ceil(r))
    for y in range(-ir, ir + 1):
        for x in range(-ir, ir + 1):
            # implicit heart
            fx = x / (r * 1.02)
            fy = -y / (r * 0.92) + 0.25
            v = (fx * fx + fy * fy - 0.32) ** 3 - fx * fx * fy * fy * fy
            if v <= 0 and abs(fx) < 1.1:
                if out:
                    a.px(cx + x, cy + y, out)
    if col is None:
        return
    for y in range(-ir, ir + 1):
        for x in range(-ir, ir + 1):
            fx = x / (r * 1.02)
            fy = -y / (r * 0.92) + 0.25
            v = (fx * fx + fy * fy - 0.32) ** 3 - fx * fx * fy * fy * fy
            if v <= 0:
                a.px(cx + x, cy + y, col)
    if hi:
        a.px(cx - r * 0.45, cy - r * 0.3, hi)
        a.px(cx - r * 0.45 + 1, cy - r * 0.3, hi)
        a.px(cx - r * 0.45, cy - r * 0.3 + 1, hi)


def star_shape(a, cx, cy, r, col, hi=None, points=5, rot=-90, inner=0.45):
    pts = []
    for i in range(points * 2):
        ang = math.radians(rot + i * 180 / points)
        rr = r if i % 2 == 0 else r * inner
        pts.append((cx + math.cos(ang) * rr, cy + math.sin(ang) * rr))
    a.poly(pts, col)
    if hi:
        a.px(cx - r * 0.25, cy - r * 0.3, hi)
        a.px(cx + r * 0.2, cy - r * 0.1, hi)


def text_px(a, x, y, col, rows):
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch == '#':
                a.px(x + i, y + j, col)
