// ============================================================================
//  WORLD — backdrop, bullets, fx, items. All motion is a pure function of
//  ticks (or pre-seeded phases), so rendering never consumes RNG.
// ============================================================================

// fireflies: pre-seeded at build time; positions are pure functions of stageTime
const FIREFLIES = [];
function buildFireflies() {
  for (let i = 0; i < 26; i++) {
    FIREFLIES.push({ x0: rng.range(0, W), y0: rng.range(180, 620), ph: rng.range(0, TAU), sp: rng.range(0.2, 0.7), r: rng.range(30, 90) });
  }
}

const BULLET_SPR = {
  orb: 'b_orb', orbo: 'b_orbO', ringb: 'b_ring', note: 'b_note', drop: 'b_drop',
  shard: 'b_shard', snake: 'b_snake', gaze: 'b_gaze', spot: 'b_spot', star: 'b_star',
  heart: 'b_heart', haze: 'b_haze',
};
const ROTATED = { snake: 1, spot: 1, gaze: 1, shard: 1 };

function updateBullets() {
  let w = 0;
  for (let i = 0; i < bullets.length; i++) {
    const b = bullets[i];
    b.age++;
    if (b.age > b.life) continue;
    // type-specific motion
    if (b.type === 'gaze' && b.age < 85) {
      // homing gaze: curves toward the player, then locks straight (readable)
      const want = angTo(b.x, b.y, player.x, player.y);
      const cur = Math.atan2(b.vy, b.vx);
      let d = want - cur;
      while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
      const na = cur + clamp(d, -b.turn, b.turn);
      const sp = Math.hypot(b.vx, b.vy);
      b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp;
    } else if (b.type === 'haze') {
      b.x += Math.sin(b.age * 0.045 + (b.data ? b.data.ph : 0)) * 0.9;
    } else if (b.type === 'heart') {
      b.x += Math.sin(b.age * 0.03 + (b.data ? b.data.ph : 0)) * 0.5;
    } else if (b.type === 'snake' && b.data && b.data.swarm) {
      b.x += Math.sin(b.age * 0.05 + b.data.ph) * 1.1; // coherent lane weave
    }
    // mic-drop notes pop into a ring near the river (A3 mechanic)
    if (b.data && b.data.pop && b.age >= b.life - 1) {
      ring(b.x, b.y, 6, 2.2, rng.range(0, TAU), 'orbo', 4);
      addFx({ type: 'ring', x: b.x, y: b.y, color: '#ffe9b0', maxR: 34, life: 14 });
      continue;
    }
    b.x += b.vx; b.y += b.vy;
    // cull well off-screen (standard danmaku cleanup, never mid-screen)
    if (b.x < -50 || b.x > W + 50 || b.y < -60 || b.y > H + 50) continue;
    // collision with player
    if ((state === ST.STAGE || state === ST.BOSS) && player.invuln <= 0) {
      if (playerHitBy(b)) { killPlayer(); return; } // death clears the field: stop this pass
      grazeCheck(b);
    }
    bullets[w++] = b;
  }
  bullets.length = w;
}

function renderBullets() {
  for (let i = 0; i < bullets.length; i++) {
    const b = bullets[i];
    const spr = SPR[BULLET_SPR[b.type] || 'b_orb'];
    const s = spr.width / 2;
    if (ROTATED[b.type]) {
      ctx.save();
      ctx.translate(b.x, b.y);
      let a = Math.atan2(b.vy, b.vx);
      if (b.type === 'snake') a += Math.sin(b.age * 0.3) * 0.18; // wiggle
      ctx.rotate(a);
      ctx.drawImage(spr, -s, -s);
      ctx.restore();
    } else if (b.type === 'note' || b.type === 'star' || b.type === 'heart') {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(Math.sin(b.age * 0.08 + b.x * 0.01) * 0.35);
      ctx.drawImage(spr, -s, -s);
      ctx.restore();
    } else {
      ctx.drawImage(spr, b.x - s, b.y - s);
    }
  }
}

// --- FX ----------------------------------------------------------------------
function updateFx() {
  let w = 0;
  for (let i = 0; i < fx.length; i++) {
    const f = fx[i];
    f.age++;
    if (f.age >= f.life) continue;
    if (f.type === 'p') { f.x += f.vx; f.y += f.vy; f.vx *= 0.94; f.vy *= 0.94; f.vy += 0.06; }
    fx[w++] = f;
  }
  fx.length = w;
}
function renderFx() {
  for (let i = 0; i < fx.length; i++) {
    const f = fx[i];
    const t = f.age / f.life;
    if (f.type === 'p') {
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = f.color;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.size * (1 - t * 0.6), 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    } else if (f.type === 'ring') {
      ctx.globalAlpha = (1 - t) * 0.9;
      ctx.strokeStyle = f.color;
      ctx.lineWidth = 3 * (1 - t) + 1;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.maxR * t, 0, TAU); ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (f.type === 'graze') {
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
      const r = 4 + t * 9;
      ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, TAU); ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (f.type === 'flash') {
      ctx.globalAlpha = (1 - t) * 0.8;
      ctx.fillStyle = f.color || '#ffffff';
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
  }
}

// --- ITEMS -------------------------------------------------------------------
function updateItems() {
  let w = 0;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    it.age++;
    const d2 = dist2(it.x, it.y, player.x, player.y);
    if (d2 < 80 * 80) { // magnet
      const a = angTo(it.x, it.y, player.x, player.y);
      it.vx += Math.cos(a) * 0.9; it.vy += Math.sin(a) * 0.9;
    } else { it.vy += 0.05; it.vy = Math.min(it.vy, 2.2); }
    it.vx *= 0.96; it.vy *= 0.985;
    it.x += it.vx; it.y += it.vy;
    if (d2 < 14 * 14) { score += it.val; SFX.item(); continue; }
    if (it.y > H + 20 || it.age > 700) continue;
    items[w++] = it;
  }
  items.length = w;
}
function renderItems() {
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const pulse = 1 + Math.sin((stageTime + i * 17) * 0.2) * 0.18;
    ctx.drawImage(SPR.item, it.x - 7 * pulse, it.y - 7 * pulse, 14 * pulse, 14 * pulse);
  }
}

// --- BACKDROP ----------------------------------------------------------------
function renderBackground() {
  ctx.drawImage(bgSky, 0, 0);
  // far skyline, slow parallax
  const cx = -((stageTime * 0.12) % 240);
  ctx.drawImage(bgCity, cx, 316);
  ctx.drawImage(bgCity, cx + bgCity.width, 316);
  // train crossing the skyline every 40 s (pure function of stageTime)
  const cyc = Math.floor(stageTime / 2400);
  const tt = stageTime - cyc * 2400;
  if (tt < 330) {
    const dir = cyc % 2 === 0 ? 1 : -1;
    const tx = dir > 0 ? -160 + tt * 2.6 : W + 160 - tt * 2.6;
    ctx.fillStyle = '#180b20';
    ctx.fillRect(tx, 402, 130, 22);
    ctx.fillStyle = 'rgba(255,220,140,0.9)';
    for (let i = 0; i < 6; i++) ctx.fillRect(tx + 8 + i * 20, 407, 8, 6);
    glowDotCtx(dir > 0 ? tx + 132 : tx - 2, 412, 14, 'rgba(255,240,190,0.8)');
  }
  // near riverbank, faster parallax
  const bx = -((stageTime * 0.3) % 160);
  ctx.drawImage(bgBank, bx, 500);
  ctx.drawImage(bgBank, bx + bgBank.width, 500);
  ctx.fillStyle = '#160a1c';
  ctx.fillRect(0, 616, W, H - 616);
  // heat haze bands near the horizon (additive shimmer)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const y = 452 + i * 26 + Math.sin(stageTime * 0.02 + i * 2.1) * 7;
    ctx.globalAlpha = 0.05 + 0.02 * Math.sin(stageTime * 0.05 + i);
    ctx.fillStyle = '#ffb066';
    ctx.beginPath(); ctx.ellipse(W / 2, y, W * 0.62, 9 + i * 3, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // fireflies drifting over the whole scene
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < FIREFLIES.length; i++) {
    const f = FIREFLIES[i];
    const x = f.x0 + Math.sin(stageTime * 0.008 * f.sp + f.ph) * f.r;
    const y = f.y0 + Math.cos(stageTime * 0.006 * f.sp + f.ph * 1.7) * f.r * 0.6 - (stageTime * 0.05 % 40);
    const a = 0.25 + 0.2 * Math.sin(stageTime * 0.06 + f.ph * 3);
    ctx.globalAlpha = Math.max(0, a);
    glowDotCtx(x, y % H, 3.2, '#ffd94a');
  }
  ctx.restore();
  // boss-state stage lighting: two slow spotlight cones from the top corners
  if (state === ST.BOSS && boss.active) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let s = 0; s < 2; s++) {
      const ox = s === 0 ? 60 : W - 60;
      const a = Math.PI / 2 + Math.sin(stageTime * 0.013 + s * Math.PI) * 0.5 + (s === 0 ? 0.25 : -0.25);
      ctx.globalAlpha = 0.05;
      ctx.fillStyle = s === 0 ? '#ff8fc2' : '#8fd0ff';
      ctx.beginPath();
      ctx.moveTo(ox, -10);
      ctx.lineTo(ox + Math.cos(a - 0.09) * 760, Math.sin(a - 0.09) * 760);
      ctx.lineTo(ox + Math.cos(a + 0.09) * 760, Math.sin(a + 0.09) * 760);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}
// small helper: radial glow directly on the main ctx (backdrop only)
function glowDotCtx(x, y, r, col) {
  const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, col);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}