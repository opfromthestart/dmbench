// ===========================================================================
//  BACKGROUND
//  One baked 480x640 layer per scene, painted once at boot with hard pixels.
//  Each scene has its own motif (nested shells, spiral, threads, mirror
//  lattice, sound waves, doll wallpaper) so the six boss attacks never look
//  alike, and every one is kept dark and low-contrast so bullets read.
// ===========================================================================
const BG_STAGE = 0, BG_QUIET = 7;
const BAKED_BG = [];
let BG_READY = false;

const BG_BANDS = [
  [0x25, 0x15, 0x45], [0x20, 0x12, 0x3d], [0x1b, 0x0f, 0x35], [0x17, 0x0c, 0x2d],
  [0x13, 0x0a, 0x25], [0x10, 0x08, 0x1e], [0x0d, 0x06, 0x18], [0x0a, 0x04, 0x12],
];
// per-scene motif accent added on top of the band colour (kept subtle)
const BG_ACCENT = [
  [0x18, 0x10, 0x30], [0x22, 0x0e, 0x28], [0x0c, 0x20, 0x22], [0x20, 0x14, 0x28],
  [0x0e, 0x18, 0x2c], [0x24, 0x18, 0x14], [0x16, 0x0c, 0x30], [0x10, 0x14, 0x28],
];

function makeBg(kind) {
  const a = mkArt(VIEW_W, VIEW_H);
  const acc = BG_ACCENT[kind] || BG_ACCENT[BG_STAGE];
  for (let y = 0; y < VIEW_H; y++) {
    const gt = y / VIEW_H * (BG_BANDS.length - 1);
    const b0 = Math.min(BG_BANDS.length - 1, Math.floor(gt));
    const b1 = Math.min(BG_BANDS.length - 1, b0 + 1);
    const frac = gt - b0;
    const c0 = BG_BANDS[b0], c1 = BG_BANDS[b1];
    for (let x = 0; x < VIEW_W; x++) {
      // 2x2 ordered dither between bands
      const thr = ((((x >> 1) & 1) + ((y >> 1) & 1)) * 0.5);
      const col = frac > thr ? c1 : c0;
      let r = col[0], g = col[1], b = col[2];
      let motif = false;
      switch (kind) {
        case 0: {  // stage: nested doll shells opening above, a checkered floor below
          const d = Math.hypot(x - 240, y + 190);
          if (Math.abs((d % 56) - 28) < 1.2) motif = true;
          if (y > 520) {
            const fy = (y - 520) / 120;
            const cell = 26 + fy * 34;
            const ox = (x - 240) / cell + (y & 1);
            if (Math.abs(((ox % 1) + 1) % 1 - 0.5) > 0.47) motif = true;
          }
          break;
        }
        case 1: {  // A1 shells: big concentric rings
          const d = Math.hypot(x - 240, y - 160);
          if (Math.abs((d % 46) - 23) < 1.4) motif = true;
          break;
        }
        case 2: {  // A2 spiral
          const dx = x - 240, dy = y - 130;
          const d = Math.hypot(dx, dy);
          const ang = Math.atan2(dy, dx);
          const v = (d * 0.052 - ang * 2.4);
          if (Math.abs(((v % 1) + 1) % 1 - 0.5) < 0.07 && d > 20) motif = true;
          break;
        }
        case 3: {  // A3 threads: hanging lines of thread
          if (x % 26 < 2) motif = true;
          if (y % 74 < 1 && ((x / 26) | 0) % 2 === 0) motif = true;
          break;
        }
        case 4: {  // A4 mirror lattice
          if (Math.abs(x - 240) < 2) motif = true;
          const u = x - 240;
          if (Math.abs(((u + y) % 46 + 46) % 46 - 23) < 1.2) motif = true;
          if (Math.abs(((u - y) % 46 + 46) % 46 - 23) < 1.2) motif = true;
          break;
        }
        case 5: {  // A5 sound waves rolling up from below
          const d = Math.hypot(x - 240, y - 760);
          if (Math.abs((d % 48) - 24) < 1.4) motif = true;
          break;
        }
        case 6: {  // A6 nested doll wallpaper
          const rowH = 72, colW = 60;
          const row = (y / rowH) | 0;
          const off = (row & 1) ? colW / 2 : 0;
          const lx = ((x + off) % colW), ly = y % rowH;
          // nested arches: a rounded arch outline
          const ax = lx - colW / 2, ay = ly - rowH / 2;
          const dd = Math.hypot(ax * 0.72, ay * 0.9);
          if (Math.abs((dd % 15) - 7.5) < 1.3) motif = true;
          break;
        }
        default: { // quiet: soft rings and a few dust motes
          const d = Math.hypot(x - 240, y - 300);
          if (Math.abs((d % 88) - 44) < 1.2) motif = true;
          break;
        }
      }
      if (motif) { r += acc[0]; g += acc[1]; b += acc[2]; }
      // vignette keeps the middle of the field the brightest place to look
      const vx = (x - 240) / 240, vy = (y - 320) / 320;
      const vig = 1 - Math.min(0.5, (vx * vx + vy * vy) * 0.26);
      aSet(a, x, y, [Math.min(255, r * vig) | 0, Math.min(255, g * vig) | 0, Math.min(255, b * vig) | 0, 255]);
    }
  }
  return a;
}

function bakeBackgrounds() {
  if (BG_READY) return;
  for (let k = 0; k < 8; k++) BAKED_BG[k] = bakeCanvas(makeBg(k));
  BG_READY = true;
}

function bgKind() {
  if (dialogueState.active) return BG_QUIET;
  if (gameState === 'boss') return 1 + boss.phase;
  if (gameState === 'stage') return BG_STAGE;
  return BG_STAGE;
}

function renderBg(g) {
  const kind = bgKind();
  const bg = BAKED_BG[kind] || BAKED_BG[0];
  if (bg) g.drawImage(bg, 0, 0);
  // drifting dust motes (decorative, from a pure hash -- never from rng)
  const t = currentTick;
  for (let i = 0; i < 34; i++) {
    const h = i * 977;
    const x = (dhash(h + 1) * VIEW_W + t * (0.1 + dhash(h + 2) * 0.35)) % VIEW_W;
    const y = (dhash(h + 3) * VIEW_H + t * (0.25 + dhash(h + 4) * 0.5)) % VIEW_H;
    const s = 1 + ((i % 3) === 0 ? 1 : 0);
    g.fillStyle = css(PAL.violetL, 0.10 + dhash(h + 5) * 0.16);
    g.fillRect(x | 0, y | 0, s, s);
  }
}
