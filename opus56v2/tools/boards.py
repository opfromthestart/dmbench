"""Backgrounds. Kept dark and low-contrast on purpose: bullets must win."""
from chalk import *
from chalk import _blur
rng = np.random.default_rng(1925)
FONT = '/usr/share/fonts/noto-cjk/NotoSansCJK-Medium.ttc'


def slate(w=480, h=960, base='#1c3932'):
    b = np.array(hexc(base))
    n1 = norm(_blur(rng.random((h, w)), 60)) - .5
    n2 = norm(_blur(rng.random((h, w)), 14)) - .5
    st = rng.random((h, w))
    kx = 41
    st = sum(np.roll(st, i, 1) for i in range(-kx, kx + 1)) / (2 * kx + 1)  # wiping streaks
    yy, xx = np.mgrid[0:h, 0:w]
    sh = (28 * np.sin(xx / w * math.pi) + 10 * np.sin(yy / h * 4 * math.pi)).astype(int)
    st = norm(st)[(yy + sh) % h, xx] - .5
    gr = norm(rng.random((h, w))) - .5
    v = 1 + n1 * .34 + n2 * .16 + st * .30 + gr * .10
    img = b[None, None] * v[..., None] + np.array([.5, .55, .5]) * np.clip(n1 + st * .6 - .05, 0, 1)[..., None] * .16
    return Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8), 'RGB')


def scrawl():
    """a night's worth of working-out, half rubbed off"""
    w, h = 480, 1280
    k = Chalk(w, h, 2)
    lines = [('a*x + b = ?', 40, 60, 26, 0), ('7 + 5 = 12', 300, 30, 18, 3), ('100 - 99 = me', 250, 150, 20, 5), ('x = x', 60, 235, 30, 1), ('why?', 330, 260, 36, 0),
             ('3.14159265', 36, 330, 16, 3), ('sin(A) / a', 270, 400, 24, 5), ('show your work', 40, 470, 18, 1), ('8 / 2 (2+2)', 300, 530, 20, 5), ('who asked?', 44, 610, 24, 0),
             ('RIN  RIN  RIN', 250, 680, 20, 1), ('0 0 0 0 0', 60, 760, 28, 0), ('y = a / x', 290, 800, 26, 3), ('see me after class', 40, 900, 18, 0), ('1 + 1 = 1', 300, 960, 26, 1), ('correct?', 60, 1060, 26, 5), ('x*x + y*y = r*r', 210, 1130, 18, 3), ('again.', 50, 1200, 24, 1)]
    cs = ['#ff9d9d', '#ffd27a', '#a8e896', '#9fdcf5', '#cdaef5', '#f2efe0']
    for t, x, y, s, c in lines:
        k.stroke(text_path(t, x, y, s), cs[c], w=max(1.8, s / 9), p=.72, wob=1)
    g = lambda path, c, w=1.8: k.stroke(path, cs[c], w=w, p=.7, wob=1)
    g(P([(120, 190), (200, 120), (220, 200)]), 3); g(E(400, 210, 34), 1); g(P([(400, 210), (434, 210)], False), 1)
    g(P([(30, 440), (220, 440)], False), 5); g(P([(40, 380), (40, 450)], False), 5); g(S([(40 + i * 5, 415 - 20 * math.sin(i * .45)) for i in range(36)]), 2)
    g(S([(400, 640), (380, 600), (420, 580), (450, 610), (430, 650), (400, 640)]), 0); g(P([(415, 650), (412, 700)], False), 2)
    g(E(140, 700, 24), 5); g(P([(122, 684), (118, 664), (134, 678)], False), 5); g(P([(158, 684), (162, 664), (146, 678)], False), 5); g(P([(132, 696), (133, 700)], False), 5); g(P([(147, 696), (148, 700)], False), 5)
    g(P([(300, 870), (400, 870), (350, 930)]), 5); g(E(130, 990, 40), 3); g(E(130, 990, 22), 3); g(P([(80, 990), (180, 990)], False), 3); g(P([(130, 940), (130, 1040)], False), 3)
    g(P([(250, 690), (400, 694)], False), 0, 3)
    a = k.a
    wipe = np.clip(tiled(LOW, a.shape[0], a.shape[1]) * 1.9 - .35, .12, 1)
    k.a = a * wipe * .30
    return k.image()


def light():
    """late sun through the classroom windows, thrown across the board"""
    w, h, s = 480, 640, 2
    k = Chalk(w, h, s)
    pane = lambda x, y, pw, ph: P([(x, y), (x + pw, y + pw * .22), (x + pw - ph * .42, y + ph + pw * .22), (x - ph * .42, y + ph)])
    m = np.zeros((h * s, w * s))
    for col in range(3):
        for row in range(3):
            sf, c = k._ctx()
            pane(150 + col * 128, -60 + row * 210 + col * 28, 112, 190)(c); c.fill()
            m += k._mask(sf)
    m = _blur(np.pad(m, 40), 7)[40:-40, 40:-40] * (0.8 + 0.4 * tiled(LOW, h * s, w * s))
    k.rgb[:] = hexc('#ffb25e'); k.a = np.clip(m, 0, 1) * .34
    return k.image()


def bg_exam():
    k = Chalk(480, 640, 2)
    for i in range(0, 481, 32):
        k.stroke(P([(i, 0), (i, 640)], False), '#8fb4d8', w=1.2, p=.55, alpha=.5)
    for i in range(0, 641, 32):
        k.stroke(P([(0, i), (480, i)], False), '#8fb4d8', w=1.2, p=.55, alpha=.5)
    for x, y, s, a in ((70, 90, 150, -.2), (300, 60, 210, .15), (120, 330, 240, .1), (340, 390, 170, -.25)):
        k.push(('translate', x, y), ('rotate', a)); k.stroke(text_path('?', 0, 0, s), '#bcd8f5', w=s / 9, p=.6, wob=1.6); k.pop()
    k.a *= .30
    return k.image()


def bg_rose():
    k = Chalk(600, 600, 2)
    for r in range(50, 300, 50):
        k.stroke(E(300, 300, r), '#f5b8cf', w=1.5, p=.65, alpha=.7)
    for i in range(24):
        a = i * math.pi / 12
        k.stroke(P([(300 + 50 * math.cos(a), 300 + 50 * math.sin(a)), (300 + 280 * math.cos(a), 300 + 280 * math.sin(a))], False), '#f5b8cf', w=1.3 if i % 2 else 2, p=.55, alpha=.6)
    for i in range(12):
        a = i * math.pi / 6
        k.stroke(text_path(str(i * 30), 300 + 270 * math.cos(a), 294 + 270 * math.sin(a), 11, align=.5), '#f5b8cf', w=1.6, p=.7)
    k.a *= .30
    return k.image()


def bg_road():
    """sunset over the road home; opaque, seamless vertically"""
    im = np.asarray(slate(480, 640, '#33282b')).astype(float) / 255
    g = np.zeros((640, 480, 3))
    x = np.abs(np.linspace(-1, 1, 480))[None, :, None]
    g += np.array(hexc('#5c2f22')) * np.clip(x - .15, 0, 1) * .7
    im = np.clip(im + g, 0, 1)
    k = Chalk(480, 640, 2)
    for x0 in (160, 320):
        for i in range(4):
            k.stroke(P([(x0, i * 160 + 30), (x0, i * 160 + 110)], False), '#ffdba0', w=6, p=.7)
    for x0 in (10, 470):
        k.stroke(P([(x0, -10), (x0, 650)], False), '#ffdba0', w=3, p=.7)
    k.a *= .22
    base = Image.fromarray((im * 255).astype(np.uint8), 'RGB').convert('RGBA')
    base.alpha_composite(k.image())
    return base.convert('RGB')


def jp(k, text, x, y, size, color, w=0):
    """Japanese lettering (Noto Sans CJK, OFL), pushed through the chalk filter"""
    from PIL import ImageDraw, ImageFont
    s = k.ss
    im = Image.new('L', (k.W, k.H), 0)
    ImageDraw.Draw(im).text((x * s, y * s), text, font=ImageFont.truetype(FONT, int(size * s)), fill=255)
    m = np.asarray(im).astype(float) / 255
    k.n += 1
    yy, xx = np.mgrid[0:k.H, 0:k.W]
    yy = np.clip(yy + tiled(WY, k.H, k.W) * s, 0, k.H - 1).astype(int); xx = np.clip(xx + tiled(WX, k.H, k.W) * s, 0, k.W - 1).astype(int)
    dep = np.clip((1.05 - tiled(TOOTH, k.H, k.W)) * 3.2 + .1, 0, 1)
    k.put(m[yy, xx] * dep, color)


def logo():
    k = Chalk(440, 150, 4)
    k.stroke(text_path("THE LOST ONE'S", 220, 10, 27, align=.5, gap=1.9), '#ffe9a8', w=4.2, p=.95)
    for col, w, d in (('#0d1512', 13, 0), ('#ff7a4d', 10, 0), ('#fffdf2', 5.4, 0)):
        k.stroke(text_path('BLACKBOARD', 220, 52, 48, align=.5, gap=1.9), col, w=w, p=1.0 if d == 0 else .8)
    k.stroke(S([(22, 114), (120, 110), (260, 115), (418, 109)]), '#ff7a4d', w=3)
    jp(k, '放課後の黒板', 152, 119, 22, '#cdeffa')
    k.halo(2)
    return k.image()


def desks():
    """a row of empty chalk-line desks for the title and the ending"""
    k = Chalk(480, 130, 3)
    for i in range(3):
        x = 14 + i * 160
        for path in (P([(x + 14, 40), (x + 112, 40), (x + 128, 62), (x, 62)]), R(x + 2, 62, 124, 12)):
            k.fill(path, '#c98f52', p=.62, hatch=.3); k.stroke(path, '#f7e3bf', w=2)
        for a, b in (((x + 8, 74), (x + 6, 128)), ((x + 120, 74), (x + 122, 128)), ((x + 26, 74), (x + 26, 112)), ((x + 102, 74), (x + 102, 112))):
            k.stroke(P([a, b], False), '#cfdbe0', w=3)
        k.stroke(R(x + 34, 14, 60, 22, 4), '#c98f52', w=2.4); k.stroke(P([(x + 40, 36), (x + 40, 40)], False), '#cfdbe0', w=2.4); k.stroke(P([(x + 88, 36), (x + 88, 40)], False), '#cfdbe0', w=2.4)
    k.halo(2, strength=.6)
    return k.image()


if __name__ == '__main__':
    import sys
    o = Image.new('RGB', (480 * 4, 640))
    a = slate().convert('RGBA'); a.alpha_composite(scrawl().crop((0, 0, 480, 960))); a.alpha_composite(light()); a.alpha_composite(logo(), (20, 60)); a.alpha_composite(desks(), (0, 500)); o.paste(a.convert('RGB').crop((0, 0, 480, 640)), (0, 0))
    b = slate().convert('RGBA'); b.alpha_composite(bg_exam()); o.paste(b.convert('RGB').crop((0, 0, 480, 640)), (480, 0))
    c = slate().convert('RGBA'); c.alpha_composite(bg_rose().crop((60, 0, 540, 600)), (0, 40)); 
    from guests import guest
    for i, g in enumerate([guest('miku'), guest('miku', 1, 1), guest('gumi'), guest('gumi', 1, 1)]): c.alpha_composite(g, (20 + i * 110, 500))
    o.paste(c.convert('RGB').crop((0, 0, 480, 640)), (960, 0)); o.paste(bg_road(), (1440, 0)); o.save(sys.argv[1])
