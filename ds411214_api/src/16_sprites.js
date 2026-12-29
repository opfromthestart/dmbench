// ===========================================================================
//  SPRITE BAKING  --  turn the RGBA buffers from 15_art.js into canvases once,
//  and expose drawSpr() (centred blit) for the renderer.
// ===========================================================================
const SPR = {};
let SPRITES_READY = false;

function bakeCanvas(a) {
  const c = document.createElement('canvas');
  c.width = a.w; c.height = a.h;
  const g = c.getContext('2d');
  if (g.createImageData && g.putImageData) {
    const img = g.createImageData(a.w, a.h);
    img.data.set(a.d);
    g.putImageData(img, 0, 0);
  } else {
    // fallback: run-length blit
    for (let y = 0; y < a.h; y++) {
      let x = 0;
      while (x < a.w) {
        const i = (y * a.w + x) * 4;
        if (a.d[i + 3] === 0) { x++; continue; }
        const r = a.d[i], gg = a.d[i + 1], b = a.d[i + 2], al = a.d[i + 3];
        let len = 1;
        while (x + len < a.w) {
          const j = (y * a.w + x + len) * 4;
          if (a.d[j] !== r || a.d[j + 1] !== gg || a.d[j + 2] !== b || a.d[j + 3] !== al) break;
          len++;
        }
        g.fillStyle = css([r, gg, b, al]);
        g.fillRect(x, y, len, 1);
        x += len;
      }
    }
  }
  return c;
}

function bakeSprites() {
  if (SPRITES_READY) return;
  const art = buildSprites();
  for (const k in art) SPR[k] = bakeCanvas(art[k]);
  SPRITES_READY = true;
}

// centred blit; `alpha` is a 0..1 multiplier on the sprite's own alpha
function drawSpr(g, name, cx, cy, alpha) {
  const s = SPR[name];
  if (!s) return;
  const ox = Math.round(cx - s.width / 2), oy = Math.round(cy - s.height / 2);
  if (alpha !== undefined && alpha < 1) {
    const p = g.globalAlpha;
    g.globalAlpha = p * alpha;
    g.drawImage(s, ox, oy);
    g.globalAlpha = p;
  } else {
    g.drawImage(s, ox, oy);
  }
}
function sprHalf(name) {
  const s = SPR[name];
  return s ? { w: s.width / 2, h: s.height / 2 } : { w: 8, h: 8 };
}
