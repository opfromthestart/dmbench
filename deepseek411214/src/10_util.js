// ============================================================================
//  UTILITIES: math, deterministic render-hash, sprite decoder, pixel font
// ============================================================================
const TAU = Math.PI * 2;
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function lerp(a, b, t) { return a + (b - a) * t; }
function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2; }
function easeOut(t) { return 1 - (1 - t) * (1 - t); }
function normAngle(a) { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; }
function dist2(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
// deterministic hash → [0,1): used ONLY for cosmetic animation (never gameplay)
function hash(n) {
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  n = Math.imul(n ^ (n >>> 12), 0x297a2d39);
  n ^= n >>> 15;
  return (n >>> 0) / 4294967296;
}

// ---------------------------------------------------------------------------
//  SPRITES: generated pixel data (src/15_sprites_data.js) decoded at boot
// ---------------------------------------------------------------------------
const SPR = {};
const SPR_ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_+*/=~@#!%^";
function buildSprites() {
  for (const name in SPRITE_DATA) {
    const d = SPRITE_DATA[name];
    const cv = document.createElement('canvas');
    cv.width = d.w; cv.height = d.h;
    const g = cv.getContext('2d');
    const id = g.createImageData(d.w, d.h);
    const data = id.data;
    const pal = d.pal;
    const palR = [], palG = [], palB = [];
    for (let i = 0; i < pal.length; i++) {
      const hex = pal[i];
      palR.push(parseInt(hex.slice(1, 3), 16));
      palG.push(parseInt(hex.slice(3, 5), 16));
      palB.push(parseInt(hex.slice(5, 7), 16));
    }
    let p = 0, idx = 0;
    const s = d.d, len = s.length;
    while (p < len) {
      const ch = s[p++];
      let n = 0;
      while (p < len) {
        const c = s.charCodeAt(p);
        if (c >= 48 && c <= 57) { n = n * 10 + (c - 48); p++; } else break;
      }
      const pi = SPR_ALPHA.indexOf(ch);
      if (pi > 0) {
        const r = palR[pi - 1], gg = palG[pi - 1], b = palB[pi - 1];
        for (let i = 0; i < n; i++) {
          const q = (idx + i) * 4;
          data[q] = r; data[q + 1] = gg; data[q + 2] = b; data[q + 3] = 255;
        }
      }
      idx += n;
    }
    g.putImageData(id, 0, 0);
    SPR[name] = { cv, w: d.w, h: d.h, ax: d.ax, ay: d.ay };
  }
}
// draw a sprite with its anchor at (x,y) on context g
function drawSpr(g, name, x, y, o) {
  const s = SPR[name];
  if (!s) return;
  const a = o && o.a !== undefined ? o.a : 1;
  const sc = o && o.s !== undefined ? o.s : 1;
  const rot = (o && o.rot) || 0;
  const px = Math.round(x), py = Math.round(y);
  if (a !== 1) { g.save(); g.globalAlpha = a; }
  if (rot) {
    g.save();
    g.translate(px, py);
    g.rotate(rot);
    g.drawImage(s.cv, -s.ax * sc, -s.ay * sc, s.w * sc, s.h * sc);
    g.restore();
  } else {
    g.drawImage(s.cv, px - Math.round(s.ax * sc), py - Math.round(s.ay * sc), s.w * sc, s.h * sc);
  }
  if (a !== 1) g.restore();
}

// ---------------------------------------------------------------------------
//  PIXEL FONT (5x7) — rendered through cached glyph atlases
// ---------------------------------------------------------------------------
const FONT = {
  'A': "01110,10001,10001,11111,10001,10001,10001", 'B': "11110,10001,10001,11110,10001,10001,11110",
  'C': "01110,10001,10000,10000,10000,10001,01110", 'D': "11110,10001,10001,10001,10001,10001,11110",
  'E': "11111,10000,10000,11110,10000,10000,11111", 'F': "11111,10000,10000,11110,10000,10000,10000",
  'G': "01110,10001,10000,10111,10001,10001,01111", 'H': "10001,10001,10001,11111,10001,10001,10001",
  'I': "11111,00100,00100,00100,00100,00100,11111", 'J': "00111,00010,00010,00010,00010,10010,01100",
  'K': "10001,10010,10100,11000,10100,10010,10001", 'L': "10000,10000,10000,10000,10000,10000,11111",
  'M': "10001,11011,10101,10101,10001,10001,10001", 'N': "10001,11001,10101,10011,10001,10001,10001",
  'O': "01110,10001,10001,10001,10001,10001,01110", 'P': "11110,10001,10001,11110,10000,10000,10000",
  'Q': "01110,10001,10001,10001,10101,10010,01101", 'R': "11110,10001,10001,11110,10100,10010,10001",
  'S': "01111,10000,10000,01110,00001,00001,11110", 'T': "11111,00100,00100,00100,00100,00100,00100",
  'U': "10001,10001,10001,10001,10001,10001,01110", 'V': "10001,10001,10001,10001,10001,01010,00100",
  'W': "10001,10001,10001,10101,10101,11011,10001", 'X': "10001,10001,01010,00100,01010,10001,10001",
  'Y': "10001,10001,01010,00100,00100,00100,00100", 'Z': "11111,00001,00010,00100,01000,10000,11111",
  '0': "01110,10001,10011,10101,11001,10001,01110", '1': "00100,01100,00100,00100,00100,00100,01110",
  '2': "01110,10001,00001,00010,00100,01000,11111", '3': "11110,00001,00001,01110,00001,00001,11110",
  '4': "00010,00110,01010,10010,11111,00010,00010", '5': "11111,10000,11110,00001,00001,10001,01110",
  '6': "00110,01000,10000,11110,10001,10001,01110", '7': "11111,00001,00010,00100,01000,01000,01000",
  '8': "01110,10001,10001,01110,10001,10001,01110", '9': "01110,10001,10001,01111,00001,00010,01100",
  '.': "00000,00000,00000,00000,00000,01100,01100", ',': "00000,00000,00000,00000,01100,00100,01000",
  '!': "00100,00100,00100,00100,00100,00000,00100", '?': "01110,10001,00001,00010,00100,00000,00100",
  ':': "00000,01100,01100,00000,01100,01100,00000", ';': "00000,01100,01100,00000,01100,00100,01000",
  "'": "00100,00100,01000,00000,00000,00000,00000", '"': "01010,01010,00000,00000,00000,00000,00000",
  '-': "00000,00000,00000,11111,00000,00000,00000", '+': "00000,00100,00100,11111,00100,00100,00000",
  '/': "00001,00010,00010,00100,01000,01000,10000", '(': "00010,00100,01000,01000,01000,00100,00010",
  ')': "01000,00100,00010,00010,00010,00100,01000", '[': "01110,01000,01000,01000,01000,01000,01110",
  ']': "01110,00010,00010,00010,00010,00010,01110", '%': "11001,11010,00010,00100,01000,01011,10011",
  '&': "01100,10010,10100,01000,10101,10010,01101", '*': "00000,00100,10101,01110,10101,00100,00000",
  '=': "00000,00000,11111,00000,11111,00000,00000", '<': "00010,00100,01000,10000,01000,00100,00010",
  '>': "01000,00100,00010,00001,00010,00100,01000", '_': "00000,00000,00000,00000,00000,00000,11111",
  '#': "01010,01010,11111,01010,11111,01010,01010", '~': "00000,00000,01000,10101,00010,00000,00000",
  '^': "00100,01110,10101,00100,00100,00100,00100", '@': "01110,10001,10111,10101,10111,10000,01111",
  ' ': "00000,00000,00000,00000,00000,00000,00000"
};
const CHAR_ORDER = Object.keys(FONT);
const CHAR_IDX = {};
CHAR_ORDER.forEach((c, i) => { CHAR_IDX[c] = i; });
const FONT_ATLAS = {};
function fontAtlas(color) {
  let at = FONT_ATLAS[color];
  if (at) return at;
  const cv = document.createElement('canvas');
  cv.width = CHAR_ORDER.length * 6; cv.height = 7;
  const g = cv.getContext('2d');
  g.fillStyle = color;
  for (let i = 0; i < CHAR_ORDER.length; i++) {
    const rows = FONT[CHAR_ORDER[i]].split(',');
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 5; x++) {
        if (rows[y].charCodeAt(x) === 49) g.fillRect(i * 6 + x, y, 1, 1);
      }
    }
  }
  FONT_ATLAS[color] = cv;
  return cv;
}
function textWidth(str, scale, spacing) {
  scale = scale || 1; spacing = spacing === undefined ? 1 : spacing;
  return String(str).length * (5 + spacing) * scale;
}
// draw pixel text; opts: {align:'left'|'center'|'right', a:alpha, shadow:'#hex', spacing:0|1}
function drawText(g, str, x, y, color, scale, opts) {
  str = String(str).toUpperCase();
  scale = scale || 1;
  opts = opts || {};
  const spacing = opts.spacing === undefined ? 1 : opts.spacing;
  const adv = (5 + spacing) * scale;
  let cx = x;
  if (opts.align === 'center') cx = x - (str.length * adv - spacing * scale) / 2;
  else if (opts.align === 'right') cx = x - (str.length * adv - spacing * scale);
  cx = Math.round(cx); y = Math.round(y);
  const a = opts.a === undefined ? 1 : opts.a;
  const draw = (col, ox, oy) => {
    const at = fontAtlas(col);
    for (let i = 0; i < str.length; i++) {
      const ci = CHAR_IDX[str[i]];
      if (ci === undefined || str[i] === ' ') continue;
      g.drawImage(at, ci * 6, 0, 5, 7, cx + i * adv + ox, y + oy, 5 * scale, 7 * scale);
    }
  };
  if (a !== 1) { g.save(); g.globalAlpha = a; }
  if (opts.shadow) {
    const sh = opts.shadow === true ? '#180a20' : opts.shadow;
    const o = Math.max(1, Math.round(scale / 2));
    draw(sh, o, o);
  }
  draw(color, 0, 0);
  if (a !== 1) g.restore();
  return str.length * adv;
}
function wrapText(str, maxChars) {
  const words = String(str).split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    if (!line.length) line = w;
    else if (line.length + 1 + w.length <= maxChars) line += ' ' + w;
    else { lines.push(line); line = w; }
  }
  if (line.length) lines.push(line);
  return lines;
}
function fmtTime(ticks) {
  const s = Math.max(0, Math.floor(ticks / TICK_RATE));
  const m = Math.floor(s / 60), ss = s % 60;
  return m + ':' + (ss < 10 ? '0' : '') + ss;
}
function fmtScore(n) {
  const s = String(Math.max(0, Math.floor(n)));
  return ('0000000' + s).slice(-7);
}
