"""Chalk renderer: cairo makes the shapes, numpy turns them into chalk on slate.

Every mark is a mask that gets (1) nudged by a noise field so edges wobble and
(2) thresholded against the board's tooth so the slate shows through the grain.
"""
import math
import cairo
import numpy as np
from PIL import Image

SS = 3  # supersampling
_rng = np.random.default_rng(39)


def _blur(a, r):
    """cheap separable box blur x2, wraps at the edges (so tiles stay seamless)"""
    r = int(r)
    if r < 1:
        return a
    for _ in range(2):
        for ax in (0, 1):
            c = np.cumsum(np.concatenate([np.take(a, range(-r - 1, 0), axis=ax), a,
                                          np.take(a, range(0, r), axis=ax)], axis=ax), axis=ax)
            n = a.shape[ax]
            hi = np.take(c, range(2 * r + 1, 2 * r + 1 + n), axis=ax)
            lo = np.take(c, range(0, n), axis=ax)
            a = (hi - lo) / (2 * r + 1)
    return a


def norm(a):
    a = a - a.mean()
    a = a / (a.std() + 1e-9)
    return np.clip(a * 0.22 + 0.5, 0, 1)


N = 1536
_w = _rng.random((N, N))
TOOTH = norm(_blur(_w, 1) * 0.65 + _blur(np.roll(_w, 77, 0), 2) * 0.9)
WX = (norm(_blur(_rng.random((N, N)), 5)) - 0.5) * 2
WY = (norm(_blur(_rng.random((N, N)), 5)) - 0.5) * 2
LOW = norm(_blur(_rng.random((N, N)), 40))


def tiled(a, h, w, oy=0, ox=0):
    return a[np.ix_((np.arange(h) + oy) % N, (np.arange(w) + ox) % N)]


def hexc(c):
    c = c.lstrip('#')
    return tuple(int(c[i:i + 2], 16) / 255 for i in (0, 2, 4))


class Chalk:
    def __init__(self, w, h, ss=SS):
        self.w, self.h, self.ss = w, h, ss
        self.W, self.H = int(w * ss), int(h * ss)
        self.rgb = np.zeros((self.H, self.W, 3))
        self.a = np.zeros((self.H, self.W))
        self.n = 0
        self.tf = []

    # -- transforms -------------------------------------------------------
    def push(self, *ops):
        self.tf.append(ops)

    def pop(self):
        self.tf.pop()

    def _ctx(self):
        s = cairo.ImageSurface(cairo.FORMAT_A8, self.W, self.H)
        c = cairo.Context(s)
        c.scale(self.ss, self.ss)
        for ops in self.tf:
            for op in ops:
                getattr(c, op[0])(*op[1:])
        c.set_line_cap(cairo.LINE_CAP_ROUND)
        c.set_line_join(cairo.LINE_JOIN_ROUND)
        c.set_source_rgba(1, 1, 1, 1)
        return s, c

    def _mask(self, s):
        s.flush()
        b = np.frombuffer(s.get_data(), np.uint8).reshape(self.H, s.get_stride())[:, :self.W]
        return b.astype(np.float64) / 255

    # -- compositing ------------------------------------------------------
    def put(self, m, color, alpha=1.0):
        col = np.array(hexc(color)) if isinstance(color, str) else color
        m = np.clip(m * alpha, 0, 1)
        out = m + self.a * (1 - m)
        k = np.where(out > 1e-6, m / np.maximum(out, 1e-6), 0)[..., None]
        self.rgb = self.rgb * (1 - k) + col * k
        self.a = out

    def lay(self, draw, color, p=0.8, wob=1.0, hatch=None, rough=1.0, alpha=1.0, solid=False, clip=None):
        """draw(ctx) paints a mask; p = chalk pressure 0..1 (1 = nearly solid)"""
        self.n += 1
        s, c = self._ctx()
        draw(c)
        m = self._mask(s)
        if clip is not None:
            m = m * clip
        if solid:
            self.put(m, color, alpha)
            return m
        oy, ox = (self.n * 131) % N, (self.n * 257) % N
        if wob:
            k = wob * self.ss * 1.1
            yy, xx = np.mgrid[0:self.H, 0:self.W]
            yy = np.clip(yy + tiled(WY, self.H, self.W, oy, ox) * k, 0, self.H - 1).astype(int)
            xx = np.clip(xx + tiled(WX, self.H, self.W, ox, oy) * k, 0, self.W - 1).astype(int)
            m = m[yy, xx]
        tooth = tiled(TOOTH, self.H, self.W, oy, ox)
        low = tiled(LOW, self.H, self.W, ox, oy)
        press = p + (low - 0.5) * 0.35
        if hatch is not None:
            yy, xx = np.mgrid[0:self.H, 0:self.W]
            t = (xx * math.cos(hatch) + yy * math.sin(hatch)) / self.ss
            t = t + (tiled(WX, self.H, self.W, oy, ox)) * 1.6
            press = press + 0.16 * np.sin(t * 2 * math.pi / 3.4)
        dep = np.clip((press * 1.25 - tooth * rough) * 3.2 + 0.25, 0, 1)
        tint = np.array(hexc(color)) if isinstance(color, str) else np.array(color)
        shade = 1 + (low - 0.5)[..., None] * 0.22 + (tooth - 0.5)[..., None] * 0.10
        self.put(m * dep, np.clip(tint * shade, 0, 1), alpha)
        return m

    # -- conveniences -----------------------------------------------------
    def fill(self, path, color, **k):
        return self.lay(lambda c: (path(c), c.fill()), color, **k)

    def stroke(self, path, color, w=2.0, **k):
        k.setdefault('p', 0.95)
        k.setdefault('wob', 0.6)
        return self.lay(lambda c: (c.set_line_width(w), path(c), c.stroke()), color, **k)

    def halo(self, r=2.0, color='#0b1a17', strength=0.85):
        """dark slate halo behind everything drawn so far, for contrast"""
        m = _blur(np.pad(self.a, 12), max(1, int(r * self.ss * 0.5)))[12:-12, 12:-12]
        m = np.clip(m * 2.6, 0, 1) * strength
        rgb, a = self.rgb, self.a
        col = np.array(hexc(color))
        out = a + m * (1 - a)
        k = np.where(out > 1e-6, a / np.maximum(out, 1e-6), 0)[..., None]
        self.rgb = rgb * k + col * (1 - k)
        self.a = out

    def image(self):
        """box-downsample (premultiplied) to 1x"""
        s = self.ss
        h, w = self.H // s, self.W // s
        a = self.a[:h * s, :w * s]
        pm = (self.rgb[:h * s, :w * s] * a[..., None]).reshape(h, s, w, s, 3).mean((1, 3))
        al = a.reshape(h, s, w, s).mean((1, 3))
        rgb = np.where(al[..., None] > 1e-4, pm / np.maximum(al[..., None], 1e-4), 0)
        out = np.dstack([np.clip(rgb, 0, 1), np.clip(al, 0, 1)])
        return Image.fromarray((out * 255 + 0.5).astype(np.uint8), 'RGBA')


# -- path helpers -----------------------------------------------------------
def spline(c, pts, closed=False, tension=0.5):
    """Catmull-Rom through pts"""
    n = len(pts)
    g = (lambda i: pts[i % n]) if closed else (lambda i: pts[max(0, min(n - 1, i))])
    c.move_to(*pts[0])
    for i in range(n if closed else n - 1):
        p0, p1, p2, p3 = g(i - 1), g(i), g(i + 1), g(i + 2)
        k = tension / 3 * 2
        c.curve_to(p1[0] + (p2[0] - p0[0]) * k / 2, p1[1] + (p2[1] - p0[1]) * k / 2,
                   p2[0] - (p3[0] - p1[0]) * k / 2, p2[1] - (p3[1] - p1[1]) * k / 2, *p2)
    if closed:
        c.close_path()


def S(pts, closed=False, tension=1.0):
    return lambda c: spline(c, pts, closed, tension)


def P(pts, closed=True):
    def f(c):
        c.move_to(*pts[0])
        for p in pts[1:]:
            c.line_to(*p)
        if closed:
            c.close_path()
    return f


def E(x, y, rx, ry=None, rot=0, a0=0, a1=2 * math.pi):
    ry = rx if ry is None else ry

    def f(c):
        c.save()
        c.translate(x, y)
        c.rotate(rot)
        c.scale(rx, ry)
        c.new_sub_path()
        c.arc(0, 0, 1, a0, a1)
        c.restore()
    return f


def R(x, y, w, h, r=0):
    def f(c):
        if r <= 0:
            c.rectangle(x, y, w, h)
            return
        c.new_sub_path()
        c.arc(x + w - r, y + r, r, -math.pi / 2, 0)
        c.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
        c.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
        c.arc(x + r, y + r, r, math.pi, 1.5 * math.pi)
        c.close_path()
    return f


def M(*fs):
    """several paths as one mark"""
    def f(c):
        for g in fs:
            g(c)
    return f


# -- hand-written stroke font (own design, 0..6 wide, 0..10 tall, y down) ------
G = {
    'A': (6.4, [[(0, 10), (3, 0), (6.2, 10)], [(1.2, 6.6), (5, 6.4)]]),
    'B': (6, [[(.6, 0), (.4, 10)], [(.5, .2), (4.4, .6), (4.4, 4), (.6, 4.7), (5.2, 5.6), (5, 9.4), (.4, 9.9)]]),
    'C': (6, [[(5.6, 1.6), (3.4, 0), (.8, 2.4), (.4, 6), (2, 9.6), (4.4, 9.8), (5.8, 8.2)]]),
    'D': (6.2, [[(.6, 0), (.5, 10)], [(.5, .1), (4, .8), (5.8, 4.6), (4.4, 8.8), (.5, 10)]]),
    'E': (5.4, [[(.6, .1), (.4, 10)], [(.6, .1), (5, 0)], [(.4, 9.9), (5.2, 9.7)], [(.6, 4.8), (4.2, 4.7)]]),
    'F': (5.2, [[(.6, .1), (.4, 10)], [(.6, .1), (5, 0)], [(.6, 4.9), (4, 4.8)]]),
    'G': (6.4, [[(5.6, 1.6), (3.4, 0), (.8, 2.4), (.4, 6), (2, 9.6), (4.6, 9.6), (5.8, 7.6), (5.8, 5.6)], [(3.4, 5.6), (6.2, 5.5)]]),
    'H': (6.2, [[(.5, 0), (.4, 10)], [(5.6, 0), (5.7, 10)], [(.5, 5), (5.6, 4.8)]]),
    'I': (2.4, [[(1.2, 0), (1.2, 10)]]),
    'J': (5, [[(4, 0), (4.1, 7.4), (2.6, 9.9), (.6, 8.6)]]),
    'K': (6, [[(.5, 0), (.4, 10)], [(5.2, 0), (.6, 5.6)], [(2, 4.4), (5.7, 10)]]),
    'L': (5, [[(.6, 0), (.4, 10)], [(.4, 9.9), (4.9, 9.7)]]),
    'M': (7.6, [[(.4, 10), (1, 0)], [(1, 0), (3.8, 7.2)], [(3.8, 7.2), (6.6, 0)], [(6.6, 0), (7.2, 10)]]),
    'N': (6.4, [[(.4, 10), (.6, 0)], [(.6, 0), (5.6, 10)], [(5.6, 10), (5.8, 0)]]),
    'O': (6.6, [[(3.4, 0), (.7, 2.2), (.4, 6.6), (2.8, 10), (5.6, 8), (6, 3.6), (3.4, 0)]]),
    'P': (5.8, [[(.6, 0), (.4, 10)], [(.5, .2), (4.6, .5), (5.2, 3.2), (3.6, 5.2), (.5, 5.6)]]),
    'Q': (6.8, [[(3.4, 0), (.7, 2.2), (.4, 6.6), (2.8, 10), (5.6, 8), (6, 3.6), (3.4, 0)], [(3.8, 7), (6.6, 10.6)]]),
    'R': (6, [[(.6, 0), (.4, 10)], [(.5, .2), (4.6, .5), (5, 3), (3.4, 5), (.5, 5.4)], [(2.6, 5.4), (5.7, 10)]]),
    'S': (5.6, [[(5, 1.4), (3, 0), (.8, 1.6), (1.4, 4), (4.2, 5.4), (5.1, 7.8), (2.8, 10), (.4, 8.6)]]),
    'T': (6, [[(0, .2), (6, 0)], [(3, .1), (2.9, 10)]]),
    'U': (6.2, [[(.5, 0), (.5, 7), (2.6, 9.9), (5.2, 8), (5.7, 0)]]),
    'V': (6, [[(.2, 0), (3, 10)], [(3, 10), (5.8, 0)]]),
    'W': (8, [[(.2, 0), (2, 10)], [(2, 10), (4, 3)], [(4, 3), (6, 10)], [(6, 10), (7.8, 0)]]),
    'X': (6, [[(.4, 0), (5.6, 10)], [(5.6, 0), (.4, 10)]]),
    'Y': (6, [[(.2, 0), (3, 5)], [(5.8, 0), (3, 5), (2.8, 10)]]),
    'Z': (6, [[(.4, .2), (5.5, 0)], [(5.5, 0), (.4, 9.9)], [(.4, 9.9), (5.7, 9.7)]]),
    'a': (5, [[(4.2, 4.6), (2, 4), (.5, 6.6), (1.4, 9.8), (3.6, 9), (4.2, 5)], [(4.3, 4), (4.3, 8.6), (5, 9.9)]]),
    'b': (5, [[(.6, 0), (.6, 9.8)], [(.6, 5.8), (2.8, 4), (4.6, 6), (3.8, 9.6), (.6, 9.4)]]),
    'c': (4.6, [[(4.2, 5), (2.4, 3.9), (.5, 6.6), (1.6, 9.8), (4.2, 9)]]),
    'd': (5, [[(4.3, 5), (2, 4), (.5, 6.8), (1.6, 9.9), (4.2, 8.6)], [(4.4, 0), (4.4, 10)]]),
    'e': (4.8, [[(.6, 6.9), (4.2, 6.5), (3.4, 4.2), (1.4, 4.4), (.5, 7), (1.8, 9.9), (4.4, 9)]]),
    'f': (3.8, [[(3.6, .6), (2, .2), (1.4, 2.6), (1.3, 10)], [(.1, 4.4), (3.2, 4.2)]]),
    'g': (5, [[(4.2, 4.8), (2, 4), (.5, 6.6), (1.6, 9.2), (4.2, 8)], [(4.3, 4), (4.3, 11), (2.6, 13), (.6, 12)]]),
    'h': (5, [[(.6, 0), (.5, 10)], [(.6, 6), (2.8, 4), (4.3, 5.8), (4.4, 10)]]),
    'i': (2, [[(1, 4), (1, 10)], [(1, 1.4), (1.05, 1.7)]]),
    'j': (2.8, [[(1.9, 4), (1.9, 11.4), (.2, 12.8)], [(1.9, 1.4), (1.95, 1.7)]]),
    'k': (4.8, [[(.6, 0), (.5, 10)], [(4, 4), (.7, 7.2)], [(1.8, 6.4), (4.5, 10)]]),
    'l': (2.2, [[(1, 0), (1, 9), (1.8, 9.9)]]),
    'm': (7.4, [[(.5, 4), (.5, 10)], [(.5, 6), (2.2, 4), (3.5, 5.8), (3.5, 10)], [(3.5, 6), (5.2, 4), (6.7, 5.8), (6.8, 10)]]),
    'n': (5, [[(.5, 4), (.5, 10)], [(.5, 6), (2.8, 4), (4.3, 5.8), (4.4, 10)]]),
    'o': (5, [[(2.5, 4), (.5, 6), (1.2, 9.6), (3.8, 9.4), (4.5, 6.2), (2.5, 4)]]),
    'p': (5, [[(.6, 4), (.5, 13)], [(.6, 5.6), (2.8, 4), (4.6, 6.2), (3.6, 9.6), (.6, 9.2)]]),
    'q': (5, [[(4.2, 4.8), (2, 4), (.5, 6.6), (1.6, 9.6), (4.2, 8.4)], [(4.3, 4), (4.4, 13)]]),
    'r': (4, [[(.6, 4), (.5, 10)], [(.6, 6.4), (2.2, 4.2), (3.8, 4.6)]]),
    's': (4.4, [[(3.9, 4.8), (2, 4), (.7, 5.4), (3.6, 7.6), (3.4, 9.6), (.5, 9.4)]]),
    't': (3.8, [[(1.5, 1), (1.4, 8.6), (3.4, 9.6)], [(.1, 4.2), (3.3, 4)]]),
    'u': (5, [[(.5, 4), (.6, 8.6), (2.4, 9.9), (4.2, 8)], [(4.3, 4), (4.4, 10)]]),
    'v': (4.6, [[(.3, 4), (2.3, 10)], [(2.3, 10), (4.3, 4)]]),
    'w': (6.6, [[(.3, 4), (1.7, 10)], [(1.7, 10), (3.3, 5.4)], [(3.3, 5.4), (4.9, 10)], [(4.9, 10), (6.3, 4)]]),
    'x': (4.8, [[(.4, 4), (4.4, 10)], [(4.3, 4), (.4, 10)]]),
    'y': (4.8, [[(.4, 4), (2.5, 9.4)], [(4.5, 4), (1.4, 12.8)]]),
    'z': (4.6, [[(.4, 4.2), (4.2, 4)], [(4.2, 4), (.4, 9.9)], [(.4, 9.9), (4.4, 9.7)]]),
    '0': (5.8, [[(2.9, 0), (.6, 2.6), (.6, 7.2), (2.7, 10), (5, 7.6), (5.2, 2.8), (2.9, 0)]]),
    '1': (3.8, [[(.7, 2.2), (2.4, 0)], [(2.4, 0), (2.3, 10)]]),
    '2': (5.6, [[(.6, 2.2), (2.4, 0), (4.8, 1.6), (4, 5), (.5, 9.8)], [(.5, 9.8), (5.3, 9.6)]]),
    '3': (5.4, [[(.7, 1), (3, 0), (4.7, 2), (2.2, 4.6), (4.9, 6.6), (3.6, 9.8), (.5, 9)]]),
    '4': (5.8, [[(3.8, 0), (.4, 6.8)], [(.4, 6.8), (5.5, 6.6)], [(4, 3.4), (3.9, 10)]]),
    '5': (5.6, [[(4.9, 0), (1.2, .2)], [(1.2, .2), (.9, 4.4)], [(.9, 4.4), (3.6, 3.9), (5.1, 6.6), (3.6, 9.8), (.5, 9.2)]]),
    '6': (5.6, [[(4.3, .2), (1.4, 3.4), (.6, 7.4), (2.6, 10), (4.9, 8), (4, 5), (.8, 6.4)]]),
    '7': (5.4, [[(.5, .2), (5, 0)], [(5, 0), (2, 10)]]),
    '8': (5.6, [[(4.6, 1.4), (2.6, 0), (.9, 2), (4.2, 5.6), (4.8, 8), (2.7, 10), (.6, 8), (1.6, 5.4), (4.6, 1.4)]]),
    '9': (5.6, [[(4.7, 3), (2.6, 0), (.7, 2.6), (2.2, 5.2), (4.7, 3), (4.4, 10)]]),
    '.': (2, [[(.9, 9.6), (1, 9.9)]]), ',': (2.2, [[(1.2, 9.4), (.6, 11.4)]]),
    '!': (2.2, [[(1.1, 0), (1, 6.8)], [(1, 9.6), (1.05, 9.9)]]),
    '?': (5, [[(.6, 2), (2.6, 0), (4.4, 2), (2.6, 4.8), (2.4, 6.8)], [(2.4, 9.6), (2.45, 9.9)]]),
    "'": (1.8, [[(1, 0), (.8, 2.4)]]), '"': (3.2, [[(.8, 0), (.7, 2.4)], [(2.2, 0), (2.1, 2.4)]]),
    '-': (4.4, [[(.6, 5.6), (3.8, 5.5)]]), '+': (5.4, [[(2.7, 2.8), (2.7, 8.6)], [(.2, 5.7), (5.2, 5.6)]]),
    '=': (5.2, [[(.4, 4.4), (4.8, 4.3)], [(.4, 7.2), (4.8, 7.1)]]),
    '*': (5.2, [[(.7, 3.4), (4.4, 8)], [(4.4, 3.4), (.7, 8)]]),
    '/': (5, [[(4.6, 0), (.3, 10.4)]]), ':': (2, [[(1, 4.4), (1.05, 4.7)], [(1, 9), (1.05, 9.3)]]),
    '(': (3, [[(2.6, -.4), (.7, 3), (.7, 7.4), (2.6, 11)]]), ')': (3, [[(.4, -.4), (2.3, 3), (2.3, 7.4), (.4, 11)]]),
    '<': (4.6, [[(4.2, 2), (.5, 5.6)], [(.5, 5.6), (4.2, 9.2)]]), '>': (4.6, [[(.4, 2), (4.1, 5.6)], [(4.1, 5.6), (.4, 9.2)]]),
    '%': (7, [[(6, 0), (1, 10)], [(1.6, .4), (.5, 2), (1.8, 3.4), (2.8, 1.8), (1.6, .4)], [(5.4, 6.6), (4.2, 8.2), (5.6, 9.8), (6.6, 8.2), (5.4, 6.6)]]),
    '~': (6, [[(.4, 6.4), (2, 4.8), (4, 6.6), (5.6, 5)]]), ' ': (3.4, []),
}


def text_width(t, h, gap=1.5):
    return sum(G[ch][0] + gap for ch in t) * h / 10 - gap * h / 10


def text_path(t, x, y, h, gap=1.5, align=0):
    """path for a line of text; y = top of caps, h = cap height"""
    k = h / 10
    x = x - text_width(t, h, gap) * align

    def f(c):
        cx = x
        for ch in t:
            w, strokes = G[ch]
            for s in strokes:
                spline(c, [(cx + px * k, y + py * k) for px, py in s], False, 1.0)
            cx += (w + gap) * k
    return f
