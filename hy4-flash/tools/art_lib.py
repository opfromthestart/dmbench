"""Small drawing helpers shared by the texture generators.

Every sprite is drawn at Sx supersampling and downsampled with LANCZOS so the
in-game result has smooth, clean edges.  The style is deliberately flat and
graphic: heavy ink contours, bright candy colours, tiny highlight strokes.
"""
import math
from PIL import Image, ImageDraw, ImageFilter

S = 3

# --- palette -----------------------------------------------------------------
INK      = (20, 12, 40, 255)
INK_SOFT = (44, 28, 74, 255)
CREAM    = (255, 247, 231, 255)
CREAM_D  = (232, 214, 196, 255)
WHITE    = (255, 255, 255, 255)
CYAN     = (58, 224, 210, 255)
CYAN_L   = (168, 255, 244, 255)
CYAN_D   = (20, 132, 140, 255)
MAG      = (255, 92, 168, 255)
MAG_L    = (255, 168, 212, 255)
MAG_D    = (166, 38, 106, 255)
GOLD     = (255, 210, 90, 255)
GOLD_L   = (255, 246, 190, 255)
GOLD_D   = (196, 138, 36, 255)
SKIN     = (255, 216, 192, 255)
SKIN_S   = (238, 180, 160, 255)
VIOLET   = (104, 60, 168, 255)
VIOLET_D = (58, 30, 106, 255)
NAVY     = (30, 26, 74, 255)
RED      = (232, 74, 72, 255)


def sc(v):
    return v * S


def canvas(w, h):
    return Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0))


def _pts(pts):
    return [(sc(x), sc(y)) for x, y in pts]


def poly(d, pts, fill, outline=None, width=1.0):
    p = _pts(pts)
    d.polygon(p, fill=fill)
    if outline:
        d.line(p + [p[0]], fill=outline, width=max(1, int(sc(width))), joint='curve')


def ellipse(d, cx, cy, rx, ry, fill, outline=None, width=1.0):
    box = (sc(cx - rx), sc(cy - ry), sc(cx + rx), sc(cy + ry))
    d.ellipse(box, fill=fill)
    if outline:
        d.ellipse(box, outline=outline, width=max(1, int(sc(width))))


def arc(d, cx, cy, rx, ry, a0, a1, fill, width=1.0):
    box = (sc(cx - rx), sc(cy - ry), sc(cx + rx), sc(cy + ry))
    d.arc(box, a0, a1, fill=fill, width=max(1, int(sc(width))))


def line(d, pts, fill, width=1.0):
    d.line(_pts(pts), fill=fill, width=max(1, int(sc(width))), joint='curve')


def tapered(d, a, b, wa, wb, fill):
    dx, dy = b[0] - a[0], b[1] - a[1]
    ln = math.hypot(dx, dy) or 1
    px, py = -dy / ln, dx / ln
    poly(d, [(a[0] + px * wa, a[1] + py * wa),
             (b[0] + px * wb, b[1] + py * wb),
             (b[0] - px * wb, b[1] - py * wb),
             (a[0] - px * wa, a[1] - py * wa)], fill)


def bezier(p0, p1, p2, p3, n=24):
    out = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        out.append((u*u*u*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t*t*t*p3[0],
                    u*u*u*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t*t*t*p3[1]))
    return out


def star(d, cx, cy, r_out, r_in, fill, n=5, rot=-math.pi/2, outline=None, width=1.0):
    pts = []
    for i in range(n * 2):
        a = rot + i * math.pi / n
        r = r_out if i % 2 == 0 else r_in
        pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    poly(d, pts, fill, outline, width)
    return pts


def spiral(d, cx, cy, r0, r1, turns, fill, width=1.0, a0=0.0, n=140):
    pts = []
    for i in range(n + 1):
        t = i / n
        a = a0 + turns * 2 * math.pi * t
        r = r0 + (r1 - r0) * t
        pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    line(d, pts, fill, width)


def glow(img, color, radius=3):
    """Add a soft outer glow behind the opaque sprite."""
    a = img.getchannel('A').filter(ImageFilter.GaussianBlur(radius * S))
    layer = Image.new('RGBA', img.size, color)
    layer.putalpha(a.point(lambda v: int(v * 0.45)))
    layer.alpha_composite(img)
    return layer


def finish(img, path, size, outline=0, outline_color=INK, glow_color=None, glow_radius=3):
    """Downsample, optionally add an outline, and save."""
    if outline:
        a = img.getchannel('A')
        expanded = a.filter(ImageFilter.MaxFilter(int(outline * S * 2 + 1)))
        edge = Image.new('RGBA', img.size, outline_color)
        edge.putalpha(expanded.point(lambda v: v if v < 250 else 0))
        edge.alpha_composite(img)
        img = edge
    img = img.resize(size, Image.LANCZOS)
    if glow_color:
        img = glow(img, glow_color, glow_radius)
    img.save(path)
    return img
