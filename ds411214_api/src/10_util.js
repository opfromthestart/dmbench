// ===========================================================================
//  UTIL: maths, colour, hard-edged pixel rasteriser, 5x7 pixel font
//  Nothing here reads the clock or rng, so it is safe to call from render().
// ===========================================================================
const TAU = Math.PI * 2;
const PI = Math.PI;

function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function lerp(a, b, t) { return a + (b - a) * t; }
function smoothstep(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
function sign(v) { return v < 0 ? -1 : (v > 0 ? 1 : 0); }
// shortest signed angle difference a->b
function angDelta(a, b) { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; }
// decorative hash (no gameplay randomness; pure function of its arguments)
function dhash(n) {
  n = (n | 0) ^ 0x9e3779b9;
  n = Math.imul(n ^ (n >>> 16), 0x21f0aaad);
  n = Math.imul(n ^ (n >>> 15), 0x735a2d97);
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
}

// hard-edged filled disc drawn from horizontal spans (no canvas antialiasing)
function glowDisc(g, x, y, r, col, alpha) {
  g.fillStyle = css(col, alpha);
  const x0 = Math.round(x), y0 = Math.round(y);
  const rr = r * r;
  for (let dy = -r; dy <= r; dy++) {
    const hw = Math.sqrt(Math.max(0, rr - dy * dy));
    if (hw < 1) continue;
    g.fillRect(Math.round(x0 - hw), y0 + dy, Math.round(hw * 2), 1);
  }
}

// ---- colour ----
function C(hex) {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255, 255];
}
function CA(hex, a) { const c = C(hex); c[3] = Math.round(a * 255); return c; }
function css(c, a) {
  const al = a === undefined ? c[3] / 255 : c[3] / 255 * a;
  return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + al.toFixed(3) + ')';
}

// ---- palette (one shared palette so every sprite sits in the same style) ----
const PAL = {
  ink: C('#140d20'), ink2: C('#2a1a3f'), ink3: C('#3d2a55'),
  n0: C('#0d0818'), n1: C('#150e26'), n2: C('#1e1436'), n3: C('#281b46'), n4: C('#352560'),
  teal: C('#39c5bb'), tealL: C('#8ff4e8'), tealD: C('#1f7d78'), tealDD: C('#10504f'),
  mint: C('#a4f06a'), mintL: C('#d6ffab'), mintD: C('#65ba36'), mintDD: C('#3b7a22'),
  pink: C('#ff5f7e'), pinkL: C('#ffb3c4'), pinkD: C('#c22b52'), pinkDD: C('#8a1a3a'),
  gold: C('#ffd75e'), goldL: C('#fff3b0'), goldD: C('#c8912a'), goldDD: C('#8a5f14'),
  orange: C('#ff9a3c'), orangeD: C('#c25f18'), orangeL: C('#ffd0a0'),
  violet: C('#9b6bff'), violetL: C('#c8aaff'), violetD: C('#5a34b8'), violetDD: C('#3a1f7a'),
  cream: C('#fff3d6'), white: C('#ffffff'), grey: C('#b9b3d6'), greyD: C('#6f6892'),
  blue: C('#6fb7ff'), blueL: C('#c8e6ff'), blueD: C('#2f6fd0'),
  red: C('#ff4a4a'), redL: C('#ffb0a0'), redD: C('#a81f2c'),
  skin: C('#ffd9b0'), skinD: C('#e0a279'), skinL: C('#fff0dc'),
  lime: C('#c9ff5e'), cyan: C('#7ff2ff'),
  magenta: C('#ff4fd8'), magentaL: C('#ffc2f4'),
  wood: C('#a35a2e'), woodD: C('#6e3a1c'), woodL: C('#d0874a'),
  steel: C('#dfe6f2'), steelD: C('#8f99b4'),
  rim: C('#ffe9f2'),          // bright rim used to outline enemy bullets
  rimD: C('#2b3a6b'),         // dark rim for the player's own shots
};

// ===========================================================================
//  PIXEL RASTERISER
//  Every sprite is a {w,h,d} buffer of RGBA bytes painted with hard-edged
//  primitives, then blitted to an offscreen canvas once at boot.  No canvas
//  antialiasing is ever involved, so the whole game shares one crisp pixel
//  style.
// ===========================================================================
function mkArt(w, h) { return { w: w, h: h, d: new Uint8ClampedArray(w * h * 4) }; }

function aSet(a, x, y, c) {
  x = x | 0; y = y | 0;
  if (x < 0 || y < 0 || x >= a.w || y >= a.h) return;
  const i = (y * a.w + x) * 4;
  if (c[3] === 255) { a.d[i] = c[0]; a.d[i + 1] = c[1]; a.d[i + 2] = c[2]; a.d[i + 3] = 255; }
  else {
    const sa = c[3] / 255, da = a.d[i + 3] / 255;
    const oa = sa + da * (1 - sa);
    if (oa <= 0) return;
    a.d[i] = (c[0] * sa + a.d[i] * da * (1 - sa)) / oa;
    a.d[i + 1] = (c[1] * sa + a.d[i + 1] * da * (1 - sa)) / oa;
    a.d[i + 2] = (c[2] * sa + a.d[i + 2] * da * (1 - sa)) / oa;
    a.d[i + 3] = oa * 255;
  }
}
function aGetA(a, x, y) {
  if (x < 0 || y < 0 || x >= a.w || y >= a.h) return 0;
  return a.d[(y * a.w + x) * 4 + 3];
}
function aRect(a, x, y, w, h, c) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) aSet(a, x + i, y + j, c);
}
function aSpan(a, y, x0, x1, c) { for (let x = x0; x <= x1; x++) aSet(a, x, y, c); }
function aEllipse(a, cx, cy, rx, ry, c) {
  if (rx <= 0 || ry <= 0) return;
  const y0 = Math.ceil(cy - ry), y1 = Math.floor(cy + ry);
  for (let y = y0; y <= y1; y++) {
    const t = (y - cy) / ry;
    const s = 1 - t * t;
    if (s < 0) continue;
    const hw = rx * Math.sqrt(s);
    aSpan(a, y, Math.round(cx - hw), Math.round(cx + hw), c);
  }
}
function aEllipseO(a, cx, cy, rx, ry, c, th) {
  th = th || 1;
  const y0 = Math.ceil(cy - ry), y1 = Math.floor(cy + ry);
  for (let y = y0; y <= y1; y++) {
    const t = (y - cy) / ry;
    const s = 1 - t * t;
    if (s < 0) continue;
    const hw = rx * Math.sqrt(s);
    aSet(a, Math.round(cx - hw), y, c); aSet(a, Math.round(cx + hw), y, c);
    if (th > 1) {
      for (let k = 1; k < th; k++) {
        const hw2 = (rx - k) * Math.sqrt(Math.max(0, 1 - ((y - cy) / Math.max(1, ry - k)) ** 2));
        aSet(a, Math.round(cx - hw2), y, c); aSet(a, Math.round(cx + hw2), y, c);
      }
    }
  }
}
function aLine(a, x0, y0, x1, y1, c, th) {
  th = th || 1;
  let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  let sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy, x = Math.round(x0), y = Math.round(y0);
  let guard = 0;
  while (guard++ < 4000) {
    if (th <= 1) aSet(a, x, y, c); else aEllipse(a, x, y, th / 2, th / 2, c);
    if (x === Math.round(x1) && y === Math.round(y1)) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
}
// thick curved stroke through points
function aPath(a, pts, c, th) {
  for (let i = 0; i + 1 < pts.length; i++) aLine(a, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], c, th);
}
// add a 1px ink silhouette outline around everything already drawn
function aOutline(a, c) {
  const src = a.d.slice();
  const op = (x, y) => (x < 0 || y < 0 || x >= a.w || y >= a.h) ? 0 : src[(y * a.w + x) * 4 + 3];
  for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
    if (op(x, y) > 0) continue;
    if (op(x - 1, y) > 200 || op(x + 1, y) > 200 || op(x, y - 1) > 200 || op(x, y + 1) > 200) aSet(a, x, y, c);
  }
}
// vertical gradient over already-opaque pixels (keeps alpha)
function aShadeDown(a, y0, y1, c, a0, a1) {
  for (let y = y0; y <= y1; y++) {
    const t = (y - y0) / Math.max(1, y1 - y0);
    const al = lerp(a0, a1, t);
    for (let x = 0; x < a.w; x++) {
      if (aGetA(a, x, y) < 200) continue;
      const cc = [c[0], c[1], c[2], Math.round(al * 255)];
      const i = (y * a.w + x) * 4;
      const sa = cc[3] / 255;
      a.d[i] = lerp(a.d[i], cc[0], sa);
      a.d[i + 1] = lerp(a.d[i + 1], cc[1], sa);
      a.d[i + 2] = lerp(a.d[i + 2], cc[2], sa);
    }
  }
}
// copy src into dst at dx,dy with horizontal flip option
function aBlit(dst, src, dx, dy, flip) {
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
    const i = (y * src.w + x) * 4;
    const al = src.d[i + 3];
    if (!al) continue;
    const sx = flip ? src.w - 1 - x : x;
    aSet(dst, dx + sx, dy + y, [src.d[i], src.d[i + 1], src.d[i + 2], al]);
  }
}

// ===========================================================================
//  5x7 PIXEL FONT  (rows are 5-bit numbers stored as one base32 char each)
//  digits 0-9 = 0..9, a..v = 10..31
// ===========================================================================
const FONT5 = {
  'A': 'ehhvhhh', 'B': 'uhhuhhu', 'C': 'fgggggf', 'D': 'sihhhio', 'E': 'vgguggv',
  'F': 'vgguggg', 'G': 'fggnhhf', 'H': 'hhhvhhh', 'I': 'v44444v', 'J': '722222i',
  'K': 'hikokih', 'L': 'ggggggv', 'M': 'hrlhhhh', 'N': 'hplljhh', 'O': 'ehhhhhe',
  'P': 'uhhuggg', 'Q': 'ehhhlid', 'R': 'uhhukih', 'S': 'fgge11u', 'T': 'v444444',
  'U': 'hhhhhhe', 'V': 'hhhhha4', 'W': 'hhhhlrh', 'X': 'hha4ahh', 'Y': 'hha4444',
  'Z': 'v1248gv',
  '0': 'ehjlphe', '1': '4c4444e', '2': 'eh168gv', '3': 'u11e11u', '4': '26aiv22',
  '5': 'vgu11he', '6': '68guhhe', '7': 'v124444', '8': 'ehhehhe', '9': 'ehhf12c',
  ' ': '0000000', '.': '00000cc', ',': '0000cc8', ':': '0cc0cc0', '-': '000e000',
  '/': '11248gg', '!': '4444404', '?': 'eh16404', "'": '4400000', '+': '044v440',
  '%': 'hi2489h', '(': '2488842', ')': '8422248', '>': 'g84248g', '<': '1248421',
  '=': '00v0v00', '*': '0level0', '_': '000000v', '[': 'e88888e', ']': 'e22222e',
  '"': '4400000', '^': '4860000', '~': '000epe0', '@': 'ehla5le', '$': 'e9vev9e',
  '&': 'eg8a9ak', '#': 'aavavva', '|': '4444444',
};
// pre-compute horizontal runs for each glyph: [[row, x0, len], ...]
const FONT_RUNS = {};
(function buildFontRuns() {
  for (const ch in FONT5) {
    const g = FONT5[ch];
    const runs = [];
    for (let r = 0; r < 7; r++) {
      const bits = parseInt(g[r], 32);
      let x = 0;
      while (x < 5) {
        if ((bits >> (4 - x)) & 1) {
          let len = 1;
          while (x + len < 5 && ((bits >> (4 - (x + len))) & 1)) len++;
          runs.push([r, x, len]);
          x += len;
        } else x++;
      }
    }
    FONT_RUNS[ch] = runs;
  }
})();
const FONTW = 5, FONTH = 7, FONTADV = 6;

function textWidth(str, scale) { scale = scale || 1; return str.length * FONTADV * scale - scale; }
function drawText(g, str, x, y, color, scale, shadow, alpha) {
  scale = scale || 1;
  str = String(str).toUpperCase();
  let cx = Math.round(x);
  const cy = Math.round(y);
  const shA = (alpha === undefined ? 1 : alpha) * 0.72;
  if (shadow !== false && shA > 0.01) {
    g.fillStyle = 'rgba(8,4,16,' + shA.toFixed(3) + ')';
    let sx = cx;
    for (let i = 0; i < str.length; i++) {
      const runs = FONT_RUNS[str[i]] || FONT_RUNS['?'];
      for (let k = 0; k < runs.length; k++) {
        const run = runs[k];
        g.fillRect(sx + (run[1] + 1) * scale, cy + (run[0] + 1) * scale, run[2] * scale, scale);
      }
      sx += FONTADV * scale;
    }
  }
  g.fillStyle = color;
  for (let i = 0; i < str.length; i++) {
    const runs = FONT_RUNS[str[i]] || FONT_RUNS['?'];
    for (let k = 0; k < runs.length; k++) {
      const run = runs[k];
      g.fillRect(cx + run[1] * scale, cy + run[0] * scale, run[2] * scale, scale);
    }
    cx += FONTADV * scale;
  }
}
function drawTextC(g, str, cxp, y, color, scale, shadow, alpha) {
  scale = scale || 1;
  drawText(g, str, cxp - textWidth(String(str), scale) / 2, y, color, scale, shadow, alpha);
}
function drawTextR(g, str, rx, y, color, scale, shadow, alpha) {
  scale = scale || 1;
  drawText(g, str, rx - textWidth(String(str), scale), y, color, scale, shadow, alpha);
}
