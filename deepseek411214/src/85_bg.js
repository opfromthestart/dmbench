// ============================================================================
//  BACKGROUNDS: static layers are pre-rendered once; animated motifs (spiral,
//  carousel, vortex, kaleidoscope, spotlights, confetti) are drawn per frame.
// ============================================================================
const BG = { stage: null, title: null, boss: [], ready: false };

function bgCv(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
function fillGrad(g, x0, y0, x1, y1, stops) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  for (let i = 0; i < stops.length; i++) gr.addColorStop(stops[i][0], stops[i][1]);
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
}
function tileField(g, name, x0, y0, x1, y1, alpha) {
  const s = SPR[name];
  if (!s) return;
  g.save();
  g.globalAlpha = alpha;
  for (let y = y0; y < y1; y += s.h) {
    for (let x = x0; x < x1; x += s.w) drawSpr(g, name, x + s.w / 2, y + s.h / 2, {});
  }
  g.restore();
}
function vignette(g, a) {
  const vg = g.createLinearGradient(0, 0, 0, H);
  vg.addColorStop(0, 'rgba(6,3,16,' + a + ')');
  vg.addColorStop(0.28, 'rgba(6,3,16,0.06)');
  vg.addColorStop(0.8, 'rgba(6,3,16,0.12)');
  vg.addColorStop(1, 'rgba(6,3,16,' + a + ')');
  g.fillStyle = vg;
  g.fillRect(0, 0, W, H);
}

function makeStageBg() {
  const cv = bgCv(W, H);
  const g = cv.getContext('2d');
  fillGrad(g, 0, 0, 0, H, [[0, '#0b0622'], [0.35, '#1b0e3e'], [0.7, '#150a30'], [1, '#0a0620']]);
  // dim wall of TV screens
  tileField(g, 'tile_tv', 48, FIELD_TOP, W - 48, H, 0.3);
  const vg = g.createLinearGradient(0, 0, W, 0);
  vg.addColorStop(0, 'rgba(8,4,20,0.9)');
  vg.addColorStop(0.22, 'rgba(8,4,20,0.15)');
  vg.addColorStop(0.78, 'rgba(8,4,20,0.15)');
  vg.addColorStop(1, 'rgba(8,4,20,0.9)');
  g.fillStyle = vg;
  g.fillRect(0, 0, W, H);
  // velvet wings
  for (let y = 0; y < H; y += 64) {
    drawSpr(g, 'tile_curtain', 24, y + 32, {});
    drawSpr(g, 'tile_curtain', W - 24, y + 32, {});
  }
  g.fillStyle = '#180a20'; g.fillRect(46, 0, 3, H); g.fillRect(W - 49, 0, 3, H);
  g.fillStyle = '#c08a20'; g.fillRect(48, 0, 2, H); g.fillRect(W - 49, 0, 2, H);
  g.fillStyle = '#ffe89a'; g.fillRect(48, 0, 1, H); g.fillRect(W - 49, 0, 1, H);
  // tiny stars
  for (let i = 0; i < 70; i++) {
    const x = 58 + ((hash(i * 13 + 5) * (W - 116)) | 0);
    const y = FIELD_TOP + ((hash(i * 29 + 11) * (H - FIELD_TOP - 24)) | 0);
    g.globalAlpha = 0.2 + hash(i * 7) * 0.4;
    g.fillStyle = i % 3 === 0 ? '#7ff0e4' : (i % 3 === 1 ? '#9a7cff' : '#ffd24a');
    g.fillRect(x, y, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
  }
  g.globalAlpha = 1;
  return cv;
}

function makeTitleBg() {
  const cv = bgCv(W, H);
  const g = cv.getContext('2d');
  fillGrad(g, 0, 0, 0, H, [[0, '#170a36'], [0.45, '#2a1258'], [0.8, '#1a0a38'], [1, '#0d0624']]);
  // big slow spiral baked faintly into the center
  g.save();
  g.globalAlpha = 0.35;
  g.translate(240, 300);
  g.drawImage(SPR['spiral'].cv, -180, -180, 360, 360);
  g.restore();
  // curtains
  for (let y = 0; y < H; y += 64) {
    drawSpr(g, 'tile_curtain', 24, y + 32, {});
    drawSpr(g, 'tile_curtain', W - 24, y + 32, {});
    for (let x = 48; x < 96; x += 48) drawSpr(g, 'tile_curtain', x + 24, y + 32, { a: 0.85 });
    for (let x = W - 96; x < W - 48; x += 48) drawSpr(g, 'tile_curtain', x + 24, y + 32, { a: 0.85 });
  }
  // canopy
  for (let x = 0; x < W; x += 64) drawSpr(g, 'tile_canopy', x + 32, FIELD_TOP - 16, { a: 0.95 });
  g.fillStyle = '#ffd24a'; g.fillRect(0, FIELD_TOP + 1, W, 2);
  // floor lights row
  for (let i = 0; i < 16; i++) {
    const x = 30 + i * 28;
    g.fillStyle = i % 2 ? '#ffe89a' : '#ff7ab8';
    g.globalAlpha = 0.7;
    g.fillRect(x - 2, H - 14, 4, 4);
    g.globalAlpha = 1;
  }
  // stars
  for (let i = 0; i < 90; i++) {
    const x = 96 + ((hash(i * 17 + 3) * (W - 192)) | 0);
    const y = FIELD_TOP + ((hash(i * 37 + 9) * (H - FIELD_TOP - 40)) | 0);
    g.globalAlpha = 0.25 + hash(i * 5) * 0.5;
    g.fillStyle = i % 3 === 0 ? '#7ff0e4' : (i % 3 === 1 ? '#ffd24a' : '#ffb0d8');
    g.fillRect(x, y, 2, 2);
  }
  g.globalAlpha = 1;
  return cv;
}

function makeBossBg1() {
  const cv = bgCv(W, H);
  const g = cv.getContext('2d');
  fillGrad(g, 0, 0, 0, H, [[0, '#0a0520'], [0.5, '#1a0c38'], [1, '#0a0420']]);
  tileField(g, 'tile_tv', 0, FIELD_TOP - 8, W, H, 0.5);
  g.fillStyle = 'rgba(10,5,24,0.35)'; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(47,212,200,0.14)';
  for (let y = FIELD_TOP; y < H; y += 48) g.fillRect(0, y, W, 1);
  g.fillStyle = 'rgba(255,122,184,0.09)';
  for (let x = 0; x < W; x += 64) g.fillRect(x, 0, 1, H);
  vignette(g, 0.74);
  return cv;
}
function makeBossBg2() {
  const cv = bgCv(W, H);
  const g = cv.getContext('2d');
  fillGrad(g, 0, 0, 0, H, [[0, '#1a0830'], [0.5, '#2a0f44'], [1, '#12061e']]);
  // rays of the big top
  g.save();
  g.translate(240, 140);
  for (let i = 0; i < 16; i++) {
    const a = i * TAU / 16;
    g.fillStyle = i % 2 ? 'rgba(255,246,238,0.1)' : 'rgba(255,122,184,0.1)';
    g.beginPath(); g.moveTo(0, 0);
    g.lineTo(Math.cos(a) * 700, Math.sin(a) * 700);
    g.lineTo(Math.cos(a + TAU / 16) * 700, Math.sin(a + TAU / 16) * 700);
    g.closePath(); g.fill();
  }
  g.restore();
  // dotted ground
  g.fillStyle = 'rgba(255,210,74,0.1)';
  for (let y = FIELD_TOP; y < H; y += 24) for (let x = (y % 48 === 0 ? 0 : 12); x < W; x += 24) g.fillRect(x, y, 2, 2);
  vignette(g, 0.6);
  return cv;
}
function makeBossBg3() {
  const cv = bgCv(W, H);
  const g = cv.getContext('2d');
  fillGrad(g, 0, 0, 0, H, [[0, '#080418'], [1, '#12082a']]);
  const pal = [['#0a3a44', '#166a74'], ['#40101e', '#7a2434'], ['#261a4e', '#4a3080'], ['#4a3614', '#7a5c22'], ['#2e1a4a', '#6a3a66']];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 4; c++) {
      const x = 6 + c * 118, y = FIELD_TOP - 2 + r * 94, w = 110, h = 86;
      const p = pal[(r * 4 + c) % pal.length];
      g.fillStyle = '#100a26'; g.fillRect(x - 3, y - 3, w + 6, h + 6);
      g.fillStyle = p[0]; g.fillRect(x, y, w, h);
      const k = (r + c) % 4;
      if (k === 0) {
        for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? p[1] : p[0]; g.fillRect(x, y + i * 12, w, 12); }
      } else if (k === 1) {
        g.strokeStyle = p[1]; g.lineWidth = 3;
        for (let rr = 42; rr > 6; rr -= 9) { g.beginPath(); g.arc(x + w / 2, y + h / 2, rr, 0, TAU); g.stroke(); }
      } else if (k === 2) {
        g.drawImage(SPR['eye_big'].cv, x + w / 2 - 42, y + h / 2 - 42, 84, 84);
      } else {
        for (let i = 0; i < 50; i++) {
          g.fillStyle = p[1];
          g.globalAlpha = 0.3 + hash(i * 3 + r * 17 + c * 31) * 0.6;
          g.fillRect(x + ((hash(i + r * 7 + c * 3) * (w - 4)) | 0), y + ((hash(i * 7 + c * 5 + r) * (h - 4)) | 0), 3, 4);
        }
        g.globalAlpha = 1;
      }
      g.strokeStyle = '#2fd4c8'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    }
  }
  g.fillStyle = 'rgba(8,4,22,0.5)'; g.fillRect(0, 0, W, H);
  vignette(g, 0.66);
  return cv;
}
function makeBossBg4() {
  const cv = bgCv(W, H);
  const g = cv.getContext('2d');
  fillGrad(g, 0, 0, 0, H, [[0, '#1c0a2e'], [0.5, '#2a1040'], [1, '#12081e']]);
  // back wall panels
  g.fillStyle = 'rgba(255,122,184,0.06)';
  for (let x = 100; x < W - 100; x += 70) g.fillRect(x, FIELD_TOP, 2, H - FIELD_TOP);
  // gold stars
  for (let i = 0; i < 30; i++) {
    const x = 104 + ((hash(i * 11 + 3) * 272) | 0);
    const y = 100 + ((hash(i * 23 + 7) * 440) | 0);
    drawSpr(g, 'sparkle', x, y, { a: 0.25 + hash(i) * 0.4 });
  }
  // curtains: wide velvet wings
  for (let y = 0; y < H; y += 64) {
    for (let x = 0; x < 96; x += 48) drawSpr(g, 'tile_curtain', x + 24, y + 32, {});
    for (let x = W - 96; x < W; x += 48) drawSpr(g, 'tile_curtain', x + 24, y + 32, {});
  }
  // valance
  for (let x = 0; x < W; x += 64) drawSpr(g, 'tile_canopy', x + 32, FIELD_TOP + 14, { a: 0.95 });
  g.fillStyle = '#180a20'; g.fillRect(96, 0, 3, H); g.fillRect(W - 99, 0, 3, H);
  g.fillStyle = '#ffd24a'; g.fillRect(98, 0, 1, H); g.fillRect(W - 99, 0, 1, H);
  // stage floor boards at the bottom
  g.fillStyle = 'rgba(192,138,32,0.14)';
  for (let x = 100; x < W - 100; x += 18) g.fillRect(x, H - 64, 2, 64);
  g.fillStyle = 'rgba(255,210,74,0.2)'; g.fillRect(98, H - 66, W - 196, 2);
  vignette(g, 0.6);
  return cv;
}
function makeBossBg5() {
  const cv = bgCv(W, H);
  const g = cv.getContext('2d');
  fillGrad(g, 0, 0, 0, H, [[0, '#0a0420'], [0.45, '#20083c'], [1, '#0a0418']]);
  // radial speed spokes
  g.save();
  g.translate(240, 320);
  for (let i = 0; i < 40; i++) {
    const a = i * TAU / 40;
    g.strokeStyle = i % 2 ? 'rgba(47,212,200,0.1)' : 'rgba(255,90,110,0.1)';
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(Math.cos(a) * 80, Math.sin(a) * 80); g.lineTo(Math.cos(a) * 520, Math.sin(a) * 520); g.stroke();
  }
  g.restore();
  vignette(g, 0.7);
  return cv;
}
function makeBossBg6() {
  const cv = bgCv(W, H);
  const g = cv.getContext('2d');
  fillGrad(g, 0, 0, 0, H, [[0, '#12042a'], [0.45, '#2a0a3e'], [1, '#0c0420']]);
  // faint outer ring of eyes around the stage
  for (let i = 0; i < 10; i++) {
    const a = i * TAU / 10 + 0.3;
    const x = 240 + Math.cos(a) * 230, y = 320 + Math.sin(a) * 290;
    g.save(); g.globalAlpha = 0.3; g.translate(x, y); g.scale(0.55, 0.55);
    g.drawImage(SPR['eye_big'].cv, -56, -56); g.restore();
  }
  vignette(g, 0.66);
  return cv;
}

function buildBackgrounds() {
  if (BG.ready) return;
  BG.stage = makeStageBg();
  BG.title = makeTitleBg();
  BG.boss = [makeBossBg1(), makeBossBg2(), makeBossBg3(), makeBossBg4(), makeBossBg5(), makeBossBg6()];
  BG.ready = true;
}

// ---------------------------------------------------------------------------
//  ANIMATED MOTIFS
// ---------------------------------------------------------------------------
function drawSpiralAnimated(cx, cy, size, rot, alpha) {
  const s = SPR['spiral'];
  if (!s) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.drawImage(s.cv, -size / 2, -size / 2, size, size);
  ctx.restore();
}
function drawSpotlights(t, alpha, y1) {
  y1 = y1 || H;
  for (let k = 0; k < 3; k++) {
    const x0 = 70 + k * 170;
    const x1 = 240 + Math.sin(t * 0.006 + k * 2.1) * 190;
    ctx.save();
    ctx.globalAlpha = alpha;
    const grd = ctx.createLinearGradient(x0, FIELD_TOP, x1, y1);
    grd.addColorStop(0, k % 2 ? '#ffe89a' : '#ff9aa8');
    grd.addColorStop(1, 'rgba(255,232,154,0)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.moveTo(x0 - 9, FIELD_TOP);
    ctx.lineTo(x0 + 9, FIELD_TOP);
    ctx.lineTo(x1 + 76, y1);
    ctx.lineTo(x1 - 76, y1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
function drawCarouselLayer(cx, cy, rot, alpha) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.globalAlpha = alpha;
  for (let i = 0; i < 24; i++) {
    const a0 = i * TAU / 24, a1 = (i + 1) * TAU / 24;
    ctx.fillStyle = i % 2 ? '#6e1430' : '#9a88a0';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 430, a0, a1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = alpha * 0.9;
  ctx.strokeStyle = '#c08a20'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, 430, 0, TAU); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 250, 0, TAU); ctx.stroke();
  ctx.strokeStyle = '#8a6a20'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 120, 0, TAU); ctx.stroke();
  // carousel horses ride the ring
  ctx.globalAlpha = Math.min(1, alpha * 1.3);
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8;
    const hx = Math.cos(a) * 318, hy = Math.sin(a) * 318;
    drawSpr(ctx, 'e_horse', hx, hy, { rot: a + Math.PI / 2, s: 0.95 });
  }
  for (let i = 0; i < 36; i++) {
    const a = i * TAU / 36;
    ctx.fillStyle = i % 2 ? '#c8a040' : '#a04070';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 250, Math.sin(a) * 250, 5, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}
function drawVortexLayer(cx, cy, rot, scale, alpha) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;
  const cols = ['#2fd4c8', '#5a34a8', '#ff5a6e', '#9a7cff', '#0c6a72'];
  for (let i = 0; i < 14; i++) {
    const r = 390 - i * 27;
    ctx.strokeStyle = cols[i % 5];
    ctx.lineWidth = 12 - (i % 3) * 3;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  }
  ctx.globalAlpha = alpha * 0.55;
  ctx.strokeStyle = '#ffd24a';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const r = 80 + i * 50;
    for (let k = 0; k < 24; k++) {
      const a = k * TAU / 24 + i * 0.13;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(a) * (r - 13), Math.sin(a) * (r - 13));
      ctx.stroke();
    }
  }
  ctx.restore();
}
function drawKaleidoLayer(cx, cy, rot, alpha) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.rotate(i * TAU / 12);
    ctx.globalAlpha = alpha * 0.55;
    ctx.fillStyle = i % 2 ? '#d8304a' : '#5a34a8';
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(130, -64, 430, 0);
    ctx.quadraticCurveTo(130, 64, 0, 0);
    ctx.fill();
    ctx.globalAlpha = alpha * 0.4;
    ctx.fillStyle = i % 2 ? '#ff7ab8' : '#9a7cff';
    ctx.beginPath(); ctx.moveTo(46, 0);
    ctx.quadraticCurveTo(150, -34, 370, 0);
    ctx.quadraticCurveTo(150, 34, 46, 0);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = alpha * 0.45;
  ctx.strokeStyle = '#ffd24a';
  ctx.lineWidth = 3;
  for (let r = 110; r < 430; r += 80) {
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  }
  ctx.restore();
}

function renderAmbient() {
  const t = currentTick;
  for (let i = 0; i < 22; i++) {
    const x = (hash(i * 17 + 3) * W + Math.sin(t * 0.01 + i) * 30 + W) % W;
    const y = FIELD_TOP + ((hash(i * 31 + 7) * 600 + t * (0.3 + hash(i) * 0.35)) % 600);
    const c = ['#ffd24a', '#ff7ab8', '#2fd4c8', '#fff6ee', '#ff5a6e', '#9a7cff'][i % 6];
    ctx.globalAlpha = 0.4 + 0.3 * Math.sin(t * 0.05 + i * 1.3);
    ctx.fillStyle = c;
    const s = 2 + (i % 3);
    ctx.fillRect(Math.round(x), Math.round(y), s, s);
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 10; i++) {
    const x = 20 + hash(i * 41 + 9) * (W - 40);
    const y = FIELD_TOP + hash(i * 53 + 17) * (H - FIELD_TOP - 30);
    const a = 0.12 + 0.45 * Math.max(0, Math.sin(t * 0.04 + i * 2.1));
    drawSpr(ctx, 'sparkle', x, y, { a: a });
  }
}

function renderBossBg() {
  const i = clamp(bgPhase, 0, BG.boss.length - 1);
  ctx.drawImage(BG.boss[i], 0, 0);
  const t = currentTick;
  const tt = stageTime;
  if (i === 0) {
    // TV wall: rolling static bars + faint spiral
    for (let k = 0; k < 3; k++) {
      const y = FIELD_TOP + ((Math.floor(tt / 6) * 53 + k * 190) % (H - FIELD_TOP));
      ctx.fillStyle = k % 2 ? 'rgba(47,212,200,0.07)' : 'rgba(255,122,184,0.06)';
      ctx.fillRect(0, y, W, 10);
    }
    drawSpiralAnimated(240, 300, 330, tt * 0.004, 0.12);
  } else if (i === 1) {
    drawCarouselLayer(240, 320, tt * 0.0035, 0.32);
    ctx.fillStyle = 'rgba(8,4,22,0.5)'; ctx.fillRect(0, 0, W, H);
  } else if (i === 2) {
    const fi = Math.floor(tt / 14);
    ctx.fillStyle = 'rgba(255,90,110,' + (0.03 + 0.03 * (fi % 2)) + ')';
    ctx.fillRect(0, FIELD_TOP, W, H - FIELD_TOP);
    const bx = (hash(fi * 7) * W) | 0, by = FIELD_TOP + ((hash(fi * 13) * (H - FIELD_TOP)) | 0);
    ctx.fillStyle = 'rgba(127,240,228,0.07)'; ctx.fillRect(bx, by, 60, 14);
    ctx.fillStyle = 'rgba(255,210,74,0.06)'; ctx.fillRect((W - bx - 40 + W) % W, (by + 170) % H, 40, 10);
    ctx.fillStyle = 'rgba(8,4,22,0.34)'; ctx.fillRect(0, FIELD_TOP, W, H - FIELD_TOP);
    // moving scanline
    const sy = FIELD_TOP + ((tt * 1.6) % (H - FIELD_TOP));
    ctx.fillStyle = 'rgba(127,240,228,0.05)'; ctx.fillRect(0, sy, W, 3);
  } else if (i === 3) {
    drawSpotlights(tt, 0.1, H);
    // footlight cones along the stage floor
    for (let k = 0; k < 5; k++) {
      const x = 130 + k * 55;
      ctx.save();
      ctx.globalAlpha = 0.12 + 0.05 * Math.sin(tt * 0.06 + k);
      ctx.fillStyle = k % 2 ? '#ffe89a' : '#ff9aa8';
      ctx.beginPath();
      ctx.moveTo(x - 6, H - 4); ctx.lineTo(x + 6, H - 4); ctx.lineTo(x + 26, H - 90); ctx.lineTo(x - 26, H - 90);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  } else if (i === 4) {
    drawVortexLayer(240, 330, tt * 0.006, 1, 0.42);
    drawVortexLayer(240, 330, -tt * 0.004, 0.7 + 0.04 * Math.sin(tt * 0.05), 0.28);
    ctx.fillStyle = 'rgba(8,4,22,0.36)'; ctx.fillRect(0, 0, W, H);
  } else {
    drawKaleidoLayer(240, 320, tt * 0.0025, 0.5);
    const pulse = 1 + 0.06 * Math.sin(tt * 0.04);
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.translate(240, 300);
    ctx.scale(pulse, pulse);
    ctx.drawImage(SPR['eye_big'].cv, -70, -70, 140, 140);
    ctx.restore();
    ctx.fillStyle = 'rgba(8,4,22,0.32)'; ctx.fillRect(0, 0, W, H);
  }
}

function renderBackground() {
  const t = currentTick;
  if (gameState === 'title') {
    ctx.drawImage(BG.title, 0, 0);
    drawSpiralAnimated(240, 286, 330, t * 0.004, 0.2);
    drawSpotlights(t, 0.09, H);
    renderAmbient();
    return;
  }
  if (gameState === 'dialogue') {
    ctx.drawImage(BG.stage, 0, 0);
    drawSpiralAnimated(240, 300, 340, t * 0.003, 0.14);
    return;
  }
  if (gameState === 'boss' || ((gameState === 'clear' || gameState === 'dying') && bgPhase >= 0)) {
    renderBossBg();
    renderAmbient();
    return;
  }
  ctx.drawImage(BG.stage, 0, 0);
  drawSpiralAnimated(240, 300, 340, t * 0.003, 0.14);
  drawSpotlights(t, 0.08, H);
  renderAmbient();
}
