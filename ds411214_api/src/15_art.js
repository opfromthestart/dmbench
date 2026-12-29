// ===========================================================================
//  PIXEL ART  --  every sprite in the game, authored in "logical" pixels and
//  upscaled x2 so the whole picture shares one chunky pixel style.
//  Palette roles (kept strict so colour means something):
//    cyan / mint / cream ... the PLAYER and everything she owns
//    pink / orange / gold / violet / teal ... enemies, the boss, her bullets
//  Enemy bullets get a pale `rim` outline so they pop off a dark playfield;
//  the player's own shots are thin cyan with a dark rim.
//  No DOM here: buildSprites() returns {name:{w,h,d}} RGBA buffers, which
//  16_sprites.js bakes to canvases at boot.
// ===========================================================================

// --- shape helpers ---------------------------------------------------------
function aScale(a, k) {
  const o = mkArt(a.w * k, a.h * k);
  for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
    const i = (y * a.w + x) * 4;
    if (a.d[i + 3] === 0) continue;
    const c = [a.d[i], a.d[i + 1], a.d[i + 2], a.d[i + 3]];
    for (let j = 0; j < k; j++) for (let i2 = 0; i2 < k; i2++) aSet(o, x * k + i2, y * k + j, c);
  }
  return o;
}
// filled egg: widens from wTop at yTop to wBot at yBot, rounded base
function aEgg(a, cx, yTop, yBot, wTop, wBot, c) {
  const n = Math.max(1, yBot - yTop);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    let w = lerp(wTop, wBot, Math.pow(t, 0.62));
    const cut = Math.max(0, t - 0.80) / 0.20;
    w *= Math.sqrt(Math.max(0, 1 - cut * cut));
    if (w > 0.4) aSpan(a, yTop + i, Math.round(cx - w), Math.round(cx + w), c);
  }
}
function aRRect(a, x, y, w, h, r, c) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const dx = Math.min(i, w - 1 - i), dy = Math.min(j, h - 1 - j);
    if (dx < r && dy < r) {
      const ddx = r - dx, ddy = r - dy;
      if (ddx * ddx + ddy * ddy > r * r + 0.5) continue;
    }
    aSet(a, x + i, y + j, c);
  }
}
function aStar(a, cx, cy, rOut, rIn, points, c, rot) {
  rot = rot || 0;
  const pts = [];
  for (let i = 0; i < points * 2; i++) {
    const ang = rot + i * PI / points;
    const rr = (i % 2 === 0) ? rOut : rIn;
    pts.push([cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr]);
  }
  for (let y = Math.floor(cy - rOut); y <= Math.ceil(cy + rOut); y++) {
    const xs = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      if ((p[1] <= y && q[1] > y) || (q[1] <= y && p[1] > y)) {
        xs.push(p[0] + (y - p[1]) / (q[1] - p[1]) * (q[0] - p[0]));
      }
    }
    xs.sort((u, v) => u - v);
    for (let i = 0; i + 1 < xs.length; i += 2) aSpan(a, y, Math.round(xs[i]), Math.round(xs[i + 1]), c);
  }
}
// tapered vertical spike (rice / needle bullets): widest at `mid`, points at both ends
function aSpike(a, cx, y0, y1, w, c) {
  const n = y1 - y0;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const ww = w * Math.pow(Math.sin(t * PI), 0.55);
    aSpan(a, y0 + i, Math.round(cx - ww), Math.round(cx + ww), c);
  }
}

// pad the buffer by 1px, add the rim/silhouette outline, then scale x2:
// padding is what lets a sprite's widest row keep a closed outline.
function aPad(a, pad) {
  const o = mkArt(a.w + pad * 2, a.h + pad * 2);
  aBlit(o, a, pad, pad, false);
  return o;
}
function finish(a, rim) {
  const p = aPad(a, 1);
  aOutline(p, rim);
  return aScale(p, 2);
}

// ===========================================================================
//  CHARACTERS
// ===========================================================================
// GUMI -- the player.  Logical 16x19, front-facing chibi: green bob with side
// locks, amber goggles pushed up on the forehead, white coat with a mint
// collar and a dark belt seam, skirt, arms.
function artGumi() {
  const a = mkArt(18, 22);
  const cx = 8;
  // back hair + side locks
  aEllipse(a, 2.6, 8, 2.2, 4.2, PAL.mintD);
  aEllipse(a, 13.4, 8, 2.2, 4.2, PAL.mintD);
  aEllipse(a, cx, 6, 5.4, 5, PAL.mintD);
  // legs / skirt
  aRRect(a, 5, 18, 7, 4, 1, PAL.mintD);
  aRect(a, 6, 20, 2, 2, PAL.cream); aRect(a, 9, 20, 2, 2, PAL.cream);
  // arms (shoulders out from the coat)
  aRect(a, 2, 13, 2, 5, PAL.cream); aRect(a, 13, 13, 2, 5, PAL.cream);
  aRect(a, 2, 17, 2, 1, PAL.skin); aRect(a, 13, 17, 2, 1, PAL.skin);
  // coat: shoulders then a flared skirt shape
  aRRect(a, 4, 12, 9, 4, 2, PAL.white);
  aEgg(a, cx, 14, 19, 4.4, 5.4, PAL.white);
  aRect(a, 5, 18, 7, 1, PAL.grey);
  // mint collar + seam + pocket
  aRect(a, 6, 12, 5, 1, PAL.mint);
  aRect(a, 8, 13, 1, 5, PAL.greyD);
  aRect(a, 10, 15, 2, 1, PAL.mintD);
  // head + chin line
  aEllipse(a, cx, 8, 4.2, 4, PAL.skin);
  aRect(a, 5, 11, 7, 1, PAL.skinD);
  // bangs
  aEllipse(a, cx, 4.6, 5, 2.6, PAL.mint);
  aSet(a, 3, 6, PAL.mint); aSet(a, 4, 6, PAL.mint);
  aSet(a, 11, 6, PAL.mint); aSet(a, 12, 6, PAL.mint);
  aSet(a, cx, 3, PAL.mintL); aSet(a, cx - 1, 3, PAL.mintL);
  // goggles: gold strap + two amber lenses pushed up on the hairline
  aRect(a, 2, 3, 13, 1, PAL.goldD);
  aRRect(a, 2, 1, 5, 3, 1, PAL.gold);
  aRRect(a, 10, 1, 5, 3, 1, PAL.gold);
  aRect(a, 3, 2, 2, 1, PAL.goldL); aRect(a, 11, 2, 2, 1, PAL.goldL);
  aSet(a, 4, 3, PAL.goldD); aSet(a, 12, 3, PAL.goldD);
  // eyes + blush + mouth
  aRect(a, 6, 8, 1, 2, PAL.ink); aRect(a, 10, 8, 1, 2, PAL.ink);
  aSet(a, 6, 8, PAL.mintD); aSet(a, 10, 8, PAL.mintD);
  aSet(a, 5, 10, PAL.pink); aSet(a, 11, 10, PAL.pink);
  aRect(a, 7, 10, 3, 1, PAL.pinkD);
  return finish(a, PAL.ink);
}

// MIKU as the OUTER DOLL -- the boss.  Logical 32x38 matryoshka-shelled idol:
// teal twin-tails with gold ties, a clean 1px zigzag crack down the shell and
// a flat doll silhouette painted on the apron.
function artMiku() {
  const a = mkArt(32, 38);
  const cx = 16;
  // twin tails (behind)
  aPath(a, [[7, 6], [3, 11], [2, 17], [5, 22], [2, 27]], PAL.tealD, 4);
  aPath(a, [[25, 6], [29, 11], [30, 17], [27, 22], [30, 27]], PAL.tealD, 4);
  aPath(a, [[7, 7], [4, 12], [3, 17], [6, 21]], PAL.teal, 2);
  aPath(a, [[25, 7], [28, 12], [29, 17], [26, 21]], PAL.teal, 2);
  aPath(a, [[4, 13], [3, 17]], PAL.tealL, 1);
  aPath(a, [[28, 13], [29, 17]], PAL.tealL, 1);
  // gold hair ties with a pink bead
  aRect(a, 5, 4, 4, 3, PAL.gold); aRect(a, 23, 4, 4, 3, PAL.gold);
  aSet(a, 6, 5, PAL.pink); aSet(a, 24, 5, PAL.pink);
  aSet(a, 5, 4, PAL.goldL); aSet(a, 23, 4, PAL.goldL);
  // shell body: a real egg (narrow shoulders, wide round base)
  aEgg(a, cx, 20, 36, 5.2, 11.0, PAL.cream);
  aEgg(a, cx, 23, 36, 3.6, 8.4, PAL.white);
  // painted apron panel with a flat doll silhouette on it
  aEgg(a, cx + 1, 26, 36, 2.6, 5.6, PAL.teal);
  aRect(a, cx - 3, 35, 9, 1, PAL.tealL);
  aEllipse(a, cx + 1, 30, 2.0, 1.8, PAL.pinkL);
  aEgg(a, cx + 1, 30.5, 35, 1.2, 2.6, PAL.pink);
  // the shell crack: a clean 2px zigzag down the left of the shell
  for (let y = 21; y <= 36; y++) {
    const wob = Math.round(Math.sin((y - 21) * 0.8) * 2.0);
    aSet(a, cx - 6 + wob, y, PAL.ink2);
    aSet(a, cx - 5 + wob, y, PAL.ink2);
    if (y === 21 || y === 36) { aSet(a, cx - 7 + wob, y, PAL.gold); aSet(a, cx - 4 + wob, y, PAL.gold); }
  }
  // bodice + tie
  aRect(a, 12, 20, 9, 3, PAL.ink2);
  aRect(a, 15, 20, 3, 4, PAL.pink);
  aSet(a, 16, 24, PAL.pinkDD); aSet(a, 15, 21, PAL.pinkL);
  // head
  aEllipse(a, cx, 13.5, 7, 7, PAL.skin);
  aRect(a, 11, 19, 11, 1, PAL.skinD);
  // hair cap + bangs
  aEllipse(a, cx, 9.5, 8.6, 5.4, PAL.teal);
  aEllipse(a, cx, 6.4, 6.6, 3.2, PAL.tealL);
  aEllipse(a, 10, 11, 2, 2.6, PAL.teal); aEllipse(a, 22, 11, 2, 2.6, PAL.teal);
  aRect(a, 12, 8, 3, 2, PAL.teal); aRect(a, 17, 8, 3, 2, PAL.teal);
  aSet(a, 16, 5, PAL.tealL);
  // eyes
  aRect(a, 11, 12, 2, 3, PAL.ink); aRect(a, 19, 12, 2, 3, PAL.ink);
  aSet(a, 11, 13, PAL.teal); aSet(a, 20, 13, PAL.teal);
  aSet(a, 12, 13, PAL.tealL); aSet(a, 19, 14, PAL.tealL);
  aRect(a, 11, 11, 3, 1, PAL.tealD); aRect(a, 18, 11, 3, 1, PAL.tealD);
  // blush + mouth
  aSet(a, 10, 17, PAL.pink); aSet(a, 21, 17, PAL.pink);
  aRect(a, 15, 17, 3, 1, PAL.pinkD); aSet(a, 14, 16, PAL.pinkD); aSet(a, 18, 16, PAL.pinkD);
  return finish(a, PAL.ink);
}

// ===========================================================================
//  ENEMIES  --  recognisable objects: matryoshka dolls, a gramophone, a sewing
//  spool, a mirror frame, a spinning top, pale "inner twin" dolls.
// ===========================================================================
function matryoshka(w, h, kerchief, dress, apron, opts) {
  opts = opts || {};
  const a = mkArt(w, h);
  const cx = (w - 1) / 2;
  const headR = Math.min(w * 0.36, h * 0.25);
  const headY = headR + 1;
  aEgg(a, cx, headY + headR * 0.45, h - 1, headR * 0.62, w * 0.46, dress);
  if (apron) aEgg(a, cx, headY + headR * 1.2, h - 2.5, headR * 0.4, w * 0.28, apron);
  aEllipse(a, cx, headY, headR, headR, PAL.skin);
  // kerchief cap, symmetric
  aEllipse(a, cx, headY - headR * 0.55, headR * 1.02, headR * 0.72, kerchief);
  const bx0 = Math.round(cx - headR), bx1 = Math.round(cx + headR);
  aRect(a, bx0, Math.round(headY - 1.6), bx1 - bx0 + 1, 1, kerchief);
  aSet(a, Math.round(cx), Math.round(headY - headR - 0.6), PAL.gold);
  if (opts.face !== false) {
    const ey = Math.round(headY + (opts.eyeY === undefined ? 0 : opts.eyeY));
    const ex = Math.max(1, Math.round(headR * 0.45));
    aRect(a, Math.round(cx) - ex, ey, 1, 2, PAL.ink);
    aRect(a, Math.round(cx) + ex, ey, 1, 2, PAL.ink);
    aSet(a, Math.round(cx) - ex - 1, ey + 2, PAL.pink);
    aSet(a, Math.round(cx) + ex + 1, ey + 2, PAL.pink);
    aSet(a, Math.round(cx), ey + 2, PAL.pinkD);
  }
  return finish(a, PAL.ink);
}
function artDoll() { return matryoshka(13, 16, PAL.red, PAL.pinkD, PAL.cream); }
function artDollV() { return matryoshka(13, 16, PAL.violet, PAL.violetD, PAL.violetL); }
function artDollG() { return matryoshka(13, 16, PAL.gold, PAL.goldD, PAL.cream); }
function artTwin() { return matryoshka(12, 15, PAL.grey, PAL.greyD, PAL.cream); }

// Gramophone: solid wooden cabinet (3/4 box) with a turntable and crank, and a
// flared gold bell horn opening up-right.  Logical 20x20.
function artGramo() {
  const a = mkArt(20, 20);
  // cabinet top face (lighter) then front face
  for (let i = 0; i < 4; i++) aRect(a, 3 + i, 12 - i, 12, 1, i < 2 ? PAL.woodL : PAL.wood);
  aRect(a, 2, 13, 13, 6, PAL.woodD);
  aRect(a, 3, 14, 11, 4, PAL.wood);
  aRect(a, 3, 14, 11, 1, PAL.woodL);
  aRect(a, 2, 18, 13, 1, PAL.ink2);
  // turntable disc, label, tonearm
  aEllipse(a, 7, 16, 3.6, 1.8, PAL.ink);
  aEllipse(a, 7, 16, 1.4, 0.8, PAL.gold);
  aLine(a, 11, 14, 8, 16, PAL.steel, 1);
  aSet(a, 11, 13, PAL.steelD);
  // crank on the right side
  aRect(a, 15, 15, 3, 1, PAL.greyD); aRect(a, 17, 12, 1, 4, PAL.grey);
  aSet(a, 17, 12, PAL.steel);
  // horn: thin neck curving up-right, then a flared bell
  aPath(a, [[8, 13], [10, 11], [12, 9]], PAL.goldD, 3);
  for (let i = 0; i <= 9; i++) {
    const t = i / 9;
    const hx = lerp(12.5, 16.5, t);
    const hy = lerp(9.5, 4.5, t);
    const r = lerp(1.1, 4.6, t * t * 0.6 + t * 0.4);
    aEllipse(a, hx, hy, r * 0.72, r, PAL.gold);
  }
  // bell mouth (dark inside, gold lip)
  aEllipse(a, 17, 3.6, 3.2, 4.2, PAL.goldL);
  aEllipse(a, 17.4, 3.6, 2.1, 3.1, PAL.ink2);
  aSet(a, 15, 1, PAL.cream); aSet(a, 19, 6, PAL.goldL);
  return finish(a, PAL.ink);
}

// Sewing spool (pink thread, wooden caps) with a steel needle and a thread
// tail running from the spool to the needle's eye.  Logical 14x18.
function artSpool() {
  const a = mkArt(14, 18);
  aRect(a, 3, 5, 6, 8, PAL.pink);
  for (let y = 6; y < 13; y += 2) aRect(a, 3, y, 6, 1, PAL.pinkD);
  aRect(a, 3, 5, 1, 8, PAL.pinkL);
  aRect(a, 1, 3, 10, 2, PAL.woodD); aRect(a, 1, 13, 10, 2, PAL.woodD);
  aRect(a, 2, 3, 8, 1, PAL.woodL); aRect(a, 2, 13, 8, 1, PAL.woodL);
  // steel needle: 1px shaft, eye at the top (dark pixel), point at the bottom
  aRect(a, 12, 3, 1, 12, PAL.steel);
  aSet(a, 12, 4, PAL.steelD);              // the eye
  aSet(a, 12, 15, PAL.white); aSet(a, 12, 16, PAL.white);
  aSet(a, 13, 3, PAL.steelD);
  // thread tail from the spool to the eye
  aPath(a, [[9, 7], [10, 5], [11, 4]], PAL.pinkL, 1);
  return finish(a, PAL.ink);
}

// Ornate standing mirror: gold frame on a foot with bead ornaments, pale glass
// with two diagonal streaks and a simple tinted bust reflected in it.
// Logical 15x19.
function artMirror() {
  const a = mkArt(15, 19);
  aRect(a, 7, 14, 1, 3, PAL.goldD);
  aRect(a, 4, 17, 7, 2, PAL.goldD);
  aSet(a, 4, 17, PAL.gold); aSet(a, 10, 17, PAL.gold);
  aEllipse(a, 7, 8, 6, 7.2, PAL.goldD);
  aEllipse(a, 7, 8, 5, 6.2, PAL.gold);
  aEllipse(a, 7, 8, 4, 5.2, PAL.blueL);
  aEllipse(a, 7, 8.5, 3.2, 4.2, PAL.blue);
  // bead ornaments on the frame
  aSet(a, 7, 1, PAL.goldL); aSet(a, 4, 3, PAL.goldL); aSet(a, 10, 3, PAL.goldL);
  aSet(a, 2, 9, PAL.goldL); aSet(a, 12, 9, PAL.goldL);
  // reflected bust (head + shoulders), flat silhouette
  aEllipse(a, 7, 7, 2.0, 2.0, PAL.teal);
  aEgg(a, 7, 8, 12, 1.6, 3.0, PAL.tealD);
  aRect(a, 5, 12, 5, 1, PAL.tealD);
  // glass glints
  aLine(a, 4, 7, 6, 4, PAL.white, 1);
  aLine(a, 5, 12, 7, 13, PAL.white, 1);
  return finish(a, PAL.ink);
}

// Spinning top: knob, striped conical body, steel point.  Logical 13x15.
function artTop() {
  const a = mkArt(13, 15);
  const cx = 6;
  for (let y = 4; y <= 11; y++) {
    const t = (y - 4) / 7;
    const hw = 5.2 * Math.pow(1 - t, 0.72);
    aSpan(a, y, Math.round(cx - hw), Math.round(cx + hw), ((y >> 1) & 1) ? PAL.pink : PAL.gold);
  }
  aRect(a, 1, 4, 11, 1, PAL.pinkD);
  aRect(a, 4, 4, 5, 1, PAL.pinkL);
  aEllipse(a, cx, 4, 5.4, 2.4, PAL.orange);
  aEllipse(a, cx, 3, 4.4, 1.4, PAL.gold);
  aRect(a, 6, 0, 1, 3, PAL.goldD); aRect(a, 5, 0, 3, 1, PAL.gold);
  aRect(a, cx, 12, 1, 3, PAL.steel); aSet(a, cx, 12, PAL.white);
  return finish(a, PAL.ink);
}

// ===========================================================================
//  BULLETS  --  warm bodies + pale rim so they read on a dark field.  Shapes
//  (not just colours) distinguish the types; none of them has a face, so no
//  bullet can be mistaken for an enemy doll.
// ===========================================================================
function artBDoll() {          // 9x10 -> 18x20 : the matryoshka bullet
  const a = mkArt(9, 10);
  const cx = 4;
  aEgg(a, cx, 4, 10, 2.4, 3.6, PAL.pinkD);
  aEgg(a, cx, 5.5, 9.5, 1.5, 2.4, PAL.cream);
  aEllipse(a, cx, 3.6, 3.0, 2.8, PAL.pinkL);
  aEllipse(a, cx, 1.8, 3.2, 1.8, PAL.pink);
  aSet(a, cx, 0, PAL.gold);
  aRect(a, cx - 2, 2, 1, 1, PAL.white);
  return finish(a, PAL.rim);
}
function artBDollBig() {       // 13x14 -> 26x28 : the big nesting-shell bullet
  const a = mkArt(13, 14);
  const cx = 6;
  aEgg(a, cx, 4, 14, 3.4, 5.8, PAL.red);
  aEgg(a, cx, 5, 13, 2.4, 4.2, PAL.gold);
  aEgg(a, cx, 6, 12, 1.5, 2.8, PAL.cream);
  aEllipse(a, cx, 3, 3.6, 2.6, PAL.gold);
  aRect(a, cx - 3, 2, 1, 1, PAL.white);
  aSet(a, cx, 0, PAL.orange);
  return finish(a, PAL.rim);
}
function artBRice() {          // 5x12 -> 10x24 : sewing-needle spike
  const a = mkArt(5, 12);
  aSpike(a, 2, 0, 11, 2.0, PAL.gold);
  aSpike(a, 2, 1.5, 9.5, 0.9, PAL.cream);
  aSet(a, 2, 5, PAL.white);
  return finish(a, PAL.rim);
}
function artBOrb() {           // 7x7 -> 14x14
  const a = mkArt(7, 7);
  aEllipse(a, 3, 3, 2.8, 2.8, PAL.magenta);
  aEllipse(a, 3, 3, 1.9, 1.9, PAL.magentaL);
  aSet(a, 2, 2, PAL.white);
  return finish(a, PAL.rim);
}
function artBStar() {          // 9x9 -> 18x18
  const a = mkArt(9, 9);
  aStar(a, 4, 4.2, 4.0, 1.9, 5, PAL.gold, -PI / 2);
  aStar(a, 4, 4.2, 2.3, 1.1, 5, PAL.goldL, -PI / 2);
  aRect(a, 3, 3, 2, 2, PAL.white);
  return finish(a, PAL.rim);
}
function artBNote() {          // 9x11 -> 18x22 : a music note
  const a = mkArt(9, 11);
  aEllipse(a, 3, 8, 2.6, 2.0, PAL.violet);
  aEllipse(a, 3, 8, 1.5, 1.0, PAL.violetL);
  aSet(a, 2, 7, PAL.white);
  aRect(a, 5, 1, 1, 7, PAL.violet);
  aRect(a, 6, 1, 3, 1, PAL.violet);
  aRect(a, 8, 2, 1, 2, PAL.violet);
  aRect(a, 6, 2, 1, 1, PAL.violetL);
  return finish(a, PAL.rim);
}
function artBShard() {         // 7x9 -> 14x18 : thread shard (true rhombus)
  const a = mkArt(7, 9);
  const cx = 3;
  for (let y = 0; y < 9; y++) {
    const hw = Math.min(y, 8 - y) * 0.78;
    if (hw < 0.4) { aSet(a, cx, y, PAL.cream); continue; }
    aSpan(a, y, Math.round(cx - hw), Math.round(cx + hw), PAL.cream);
  }
  // facets: bright upper-left, shaded lower-right
  aLine(a, 3, 2, 1, 4, PAL.white, 1);
  aLine(a, 3, 2, 3, 5, PAL.white, 1);
  aLine(a, 4, 5, 2, 7, PAL.violetL, 1);
  aLine(a, 5, 4, 3, 7, PAL.violetL, 1);
  return finish(a, PAL.rim);
}
function artBRing() {          // 13x13 -> 26x26 : hollow ring
  const a = mkArt(13, 13);
  for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) {
    const d = Math.hypot(x - 6, y - 6);
    if (d > 5.6 || d < 2.9) continue;
    if (d > 4.8) { aSet(a, x, y, PAL.goldL); continue; }
    aSet(a, x, y, d < 3.7 ? PAL.white : PAL.gold);
  }
  return finish(a, PAL.rim);
}
function artBPetal() {         // 7x11 -> 14x22 : a petal / quill leaf
  const a = mkArt(7, 11);
  const cx = 3;
  for (let y = 0; y < 11; y++) {
    const t = y / 10;
    const s = Math.pow(Math.sin(t * PI), 0.65);
    const wl = 2.4 * s, wr = 1.5 * s;
    if (s < 0.15) { aSet(a, cx, y, PAL.blueL); continue; }
    aSpan(a, y, Math.round(cx - wl), Math.round(cx + wr), PAL.blue);
  }
  // rachis + vein
  aLine(a, cx, 1, cx, 9, PAL.white, 1);
  aLine(a, cx - 1, 4, cx - 2, 6, PAL.blueL, 1);
  aLine(a, cx + 1, 6, cx + 2, 8, PAL.blueD, 1);
  return finish(a, PAL.rim);
}

// ===========================================================================
//  PLAYER SHOTS + HUD  --  thin, luminous, no dark caps: light, not objects.
// ===========================================================================
function artNeedle() {         // 4x12 -> 8x24 : thin cyan talisman
  const a = mkArt(4, 12);
  aSpike(a, 1.5, 0, 11, 1.5, PAL.cyan);
  aSpan(a, 1, 1, 2, PAL.white);
  aSet(a, 2, 0, PAL.white);
  aRect(a, 1, 4, 1, 6, PAL.white);
  return finish(a, PAL.rimD);
}
function artBead() {           // 5x5 -> 10x10
  const a = mkArt(5, 5);
  aEllipse(a, 2, 2, 2.1, 2.1, PAL.cyan);
  aSet(a, 2, 2, PAL.white);
  aSet(a, 1, 1, PAL.blueL);
  return finish(a, PAL.rimD);
}
function artOpt() {            // 8x10 -> 16x20 : the option doll
  const a = mkArt(8, 10);
  const cx = 3;
  aEgg(a, cx, 4, 9, 2.2, 3.2, PAL.mintDD);
  aEgg(a, cx, 5, 9, 1.2, 2.0, PAL.cream);
  aEllipse(a, cx, 3.4, 2.8, 2.6, PAL.skin);
  aEllipse(a, cx, 1.8, 2.8, 1.6, PAL.mint);
  aSet(a, cx, 0, PAL.gold);
  aRect(a, cx - 1, 3, 1, 2, PAL.mintDD);
  aRect(a, cx + 1, 3, 1, 2, PAL.mintDD);
  aSet(a, cx, 5, PAL.pink);
  return finish(a, PAL.ink);
}
function heartShape(a, c) {
  aRect(a, 1, 1, 2, 2, c); aRect(a, 4, 1, 2, 2, c);
  aRect(a, 1, 2, 5, 2, c);
  aRect(a, 2, 4, 3, 1, c);
  aSet(a, 3, 5, c);
}
function artHeart() {          // 7x7 -> 14x14
  const a = mkArt(7, 7);
  heartShape(a, PAL.pink);
  aRect(a, 2, 2, 1, 1, PAL.pinkL);
  aSet(a, 3, 1, PAL.cream);
  return finish(a, PAL.ink);
}
function artHeartEmpty() {     // 7x7 -> 14x14 : a hollow grey heart
  const a = mkArt(7, 7);
  heartShape(a, PAL.greyD);
  aRect(a, 2, 2, 3, 2, PAL.n2);
  aSet(a, 3, 4, PAL.n2);
  return finish(a, PAL.grey);
}
function artStarIcon() {       // 7x7 -> 14x14
  const a = mkArt(7, 7);
  aStar(a, 3, 3.2, 3.2, 1.6, 5, PAL.gold, -PI / 2);
  aSet(a, 3, 3, PAL.goldL);
  return finish(a, PAL.ink);
}

// ===========================================================================
//  Build every sprite once.
// ===========================================================================
function buildSprites() {
  const S = {};
  S.gumi = artGumi();
  S.miku = artMiku();
  S.doll = artDoll();
  S.dollV = artDollV();
  S.dollG = artDollG();
  S.twin = artTwin();
  S.gramo = artGramo();
  S.spool = artSpool();
  S.mirror = artMirror();
  S.top = artTop();
  S.bDoll = artBDoll();
  S.bDollBig = artBDollBig();
  S.bRice = artBRice();
  S.bOrb = artBOrb();
  S.bStar = artBStar();
  S.bNote = artBNote();
  S.bShard = artBShard();
  S.bRing = artBRing();
  S.bPetal = artBPetal();
  S.needle = artNeedle();
  S.bead = artBead();
  S.opt = artOpt();
  S.heart = artHeart();
  S.heartEmpty = artHeartEmpty();
  S.star = artStarIcon();
  return S;
}
