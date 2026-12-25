// ============================================================================
//  UI: HUD, banners, title, pause, game over / stage clear overlays
// ============================================================================
const GOLD = '#ffd24a', GOLD_L = '#ffe89a', CREAM = '#fff6ee', PINK = '#ff7ab8', PINK_L = '#ffb0d8';
const TEAL = '#2fd4c8', TEAL_L = '#7ff0e4', RED = '#ff5a6e', RED_L = '#ff9aa8';
const GREY = '#8a7a9a', GREY_L = '#c0b4d0', DARK = '#180a20';

function drawFrame() {
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#180a20';
  ctx.fillRect(0, FIELD_TOP - 2, W, 2);
  ctx.fillRect(0, FIELD_BOTTOM, W, 2);
  ctx.fillStyle = '#c08a20';
  ctx.fillRect(48, FIELD_TOP - 2, W - 96, 1);
  ctx.fillRect(48, FIELD_BOTTOM, W - 96, 1);
  ctx.fillStyle = '#ffe89a';
  ctx.fillRect(48, FIELD_TOP - 2, 40, 1);
  ctx.fillRect(W - 88, FIELD_TOP - 2, 40, 1);
  ctx.fillRect(48, FIELD_BOTTOM, 40, 1);
  ctx.fillRect(W - 88, FIELD_BOTTOM, 40, 1);
  ctx.restore();
}

function renderHUD() {
  const inBoss = gameState === 'boss' || gameState === 'clear' || (gameState === 'dying' && boss.phase >= 0);
  // ---- top band ----
  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = '#0a0618';
  ctx.fillRect(0, 0, W, FIELD_TOP);
  ctx.globalAlpha = 1;
  // row 1: lives (left) + score (right)
  for (let i = 0; i < 3; i++) {
    drawSpr(ctx, i < player.lives ? 'ic_heart' : 'ic_heart_e', 18 + i * 18, 8, {});
  }
  // bombs: teal stars next to the hearts
  for (let i = 0; i < 3; i++) {
    drawSpr(ctx, i < player.bombs ? 'ic_star' : 'ic_star_off', 78 + i * 13, 8, { a: i < player.bombs ? 1 : 0.7 });
  }
  drawText(ctx, 'SCORE ' + fmtScore(player.score), 472, 4, CREAM, 1, { align: 'right', shadow: true });
  // row 2: boss HP bar (boss) or stage progress bar (stage)
  const bx = 118, by = 19, bw = 244, bh = 8;
  ctx.fillStyle = DARK; ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
  ctx.fillStyle = '#241238'; ctx.fillRect(bx, by, bw, bh);
  if (inBoss && boss.maxHp > 0) {
    const ratio = clamp(boss.hp / boss.maxHp, 0, 1);
    ctx.fillStyle = boss.declT > 0 ? '#c8407f' : RED;
    ctx.fillRect(bx, by, Math.round(bw * ratio), bh);
    ctx.fillStyle = boss.declT > 0 ? PINK : RED_L;
    ctx.fillRect(bx, by, Math.round(bw * ratio), 2);
    ctx.fillStyle = 'rgba(24,10,32,0.6)';
    for (let i = 1; i < 10; i++) ctx.fillRect(bx + Math.round(bw * i / 10), by, 1, bh);
    // sub-phase ticks for spell cards
    const A = BOSS_ATTACKS[boss.phase];
    if (A && A.subs) {
      ctx.fillStyle = 'rgba(255,210,74,0.9)';
      for (let i = 1; i < A.subs.length; i++) {
        const x = bx + Math.round(bw * clamp(A.subs[i][0] / A.dur, 0, 1));
        ctx.fillRect(x, by + bh - 3, 1, 3);
      }
    }
  } else {
    const ratio = clamp(stageTime / STAGE_END, 0, 1);
    ctx.fillStyle = TEAL;
    ctx.fillRect(bx, by, Math.round(bw * ratio), bh);
    ctx.fillStyle = TEAL_L;
    ctx.fillRect(bx, by, Math.round(bw * ratio), 2);
    ctx.fillStyle = 'rgba(24,10,32,0.55)';
    for (let i = 1; i < 10; i++) ctx.fillRect(bx + Math.round(bw * i / 10), by, 1, bh);
  }
  // pips at left of row 3: phase stars (boss) / wave squares (stage)
  if (inBoss) {
    for (let i = 0; i < 6; i++) {
      const on = i < boss.phase;
      const cur = i === boss.phase;
      if (cur) drawSpr(ctx, 'ic_star', 20 + i * 13, 41, { s: 1 + 0.14 * Math.sin(currentTick * 0.18) });
      else drawSpr(ctx, on ? 'ic_star' : 'ic_star_off', 20 + i * 13, 41, { a: on ? 0.65 : 0.9 });
    }
  } else {
    for (let i = 0; i < WAVES.length; i++) {
      const cur = i === waveIndex;
      const done = i < waveIndex;
      ctx.fillStyle = cur ? (Math.floor(currentTick / 10) % 2 ? GOLD_L : GOLD) : (done ? 'rgba(255,210,74,0.45)' : 'rgba(90,74,106,0.8)');
      ctx.fillRect(14 + i * 9, 38, 6, 6);
    }
  }
  // row 3: attack / wave name (centre)
  const nm = currentAttackName;
  drawText(ctx, nm, 262, 34, CREAM, 2, { align: 'center', shadow: true, spacing: nm.length > 24 ? 0 : 1 });
  // right column: countdown + label (boss) or wave counter (stage)
  if (inBoss && boss.active) {
    const A = BOSS_ATTACKS[boss.phase];
    const ptc = Math.max(0, boss.atkT - (A ? A.decl : 0));
    const rem = Math.max(0, (A ? A.dur : 0) - ptc) / TICK_RATE;
    const isS = A && A.kind === 'S';
    drawText(ctx, rem.toFixed(1), 472, 15, isS ? GOLD : TEAL_L, 2, { align: 'right', shadow: true, spacing: 0 });
    drawText(ctx, isS ? 'SPELL' : 'NONSPELL', 472, 32, isS ? PINK_L : TEAL, 1, { align: 'right', shadow: true });
  } else if (!inBoss) {
    drawText(ctx, 'WAVE ' + (waveIndex + 1) + '/10', 472, 32, GOLD_L, 1, { align: 'right', shadow: true });
  }
  ctx.restore();
  // ---- bottom band ----
  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = '#0a0618';
  ctx.fillRect(0, FIELD_BOTTOM + 2, W, H - FIELD_BOTTOM - 2);
  ctx.globalAlpha = 1;
  drawText(ctx, 'GRAZE ' + ('000000' + player.graze).slice(-6), 10, 624, TEAL_L, 1, { shadow: true });
  drawText(ctx, 'TIME ' + fmtTime(Math.min(stageTime, BOSS_END)), 240, 624, GOLD_L, 1, { align: 'center', shadow: true });
  drawText(ctx, player.focus ? 'FOCUS' : '', 396, 624, GOLD_L, 1, { shadow: true });
  drawText(ctx, 'SEED ' + SEED, 472, 624, GREY, 1, { align: 'right', shadow: true });
  ctx.restore();
}

// ---------------------------------------------------------------------------
//  BANNERS
// ---------------------------------------------------------------------------
function renderBanners() {
  if (bannerT <= 0) return;
  const t = bannerT;
  const dur = bannerKind === 'sub' ? 96 : (bannerKind === 'spell' ? 116 : (bannerKind === 'attack' ? 86 : (bannerKind === 'bossintro' ? 150 : 130)));
  const a = Math.min(1, (dur - t) / 10 + 0.15, t / 12);
  ctx.save();
  ctx.globalAlpha = clamp(a, 0, 1);
  if (bannerKind === 'wave') {
    const y = 200;
    ctx.fillStyle = 'rgba(14,8,32,0.82)';
    ctx.fillRect(70, y, 340, 42);
    ctx.fillStyle = '#180a20'; ctx.fillRect(68, y - 2, 344, 46);
    ctx.fillStyle = GOLD; ctx.fillRect(70, y, 340, 2); ctx.fillRect(70, y + 40, 340, 2);
    drawText(ctx, bannerSub, 240, y + 6, GOLD_L, 1, { align: 'center' });
    drawText(ctx, bannerName, 240, y + 20, CREAM, 2, { align: 'center', shadow: true, spacing: bannerName.length > 24 ? 0 : 1 });
  } else if (bannerKind === 'bossintro') {
    const y = 196;
    ctx.fillStyle = 'rgba(14,8,32,0.86)';
    ctx.fillRect(60, y, 360, 50);
    ctx.fillStyle = '#180a20'; ctx.fillRect(58, y - 2, 364, 54);
    ctx.fillStyle = PINK; ctx.fillRect(60, y, 360, 2); ctx.fillRect(60, y + 48, 360, 2);
    drawText(ctx, bannerSub, 240, y + 7, GOLD_L, 1, { align: 'center' });
    drawText(ctx, bannerName, 240, y + 22, PINK_L, 2, { align: 'center', shadow: true });
  } else if (bannerKind === 'attack') {
    const y = 190;
    ctx.fillStyle = 'rgba(10,6,24,0.85)';
    ctx.fillRect(50, y, 380, 50);
    ctx.fillStyle = TEAL; ctx.fillRect(50, y, 380, 2); ctx.fillRect(50, y + 48, 380, 2);
    drawText(ctx, bannerSub, 240, y + 7, TEAL_L, 1, { align: 'center' });
    drawText(ctx, bannerName, 240, y + 22, CREAM, 2, { align: 'center', shadow: true, spacing: bannerName.length > 24 ? 0 : 1 });
  } else if (bannerKind === 'spell') {
    const y = 186;
    // glowing declaration panel
    ctx.fillStyle = 'rgba(18,6,34,0.9)';
    ctx.fillRect(24, y, 432, 78);
    ctx.fillStyle = PINK; ctx.fillRect(24, y, 432, 3); ctx.fillRect(24, y + 75, 432, 3);
    ctx.fillStyle = GOLD; ctx.fillRect(24, y + 5, 432, 1); ctx.fillRect(24, y + 70, 432, 1);
    drawText(ctx, 'SPELL CARD', 240, y + 12, GOLD, 2, { align: 'center', shadow: true });
    drawText(ctx, bannerName, 240, y + 38, PINK_L, 2, { align: 'center', shadow: true, spacing: bannerName.length > 24 ? 0 : 1 });
    drawText(ctx, 'DECLARATION', 240, y + 60, CREAM, 1, { align: 'center', a: 0.75 });
    // corner stars
    drawSpr(ctx, 'ic_star', 36, y + 14, {}); drawSpr(ctx, 'ic_star', 444, y + 14, {});
    drawSpr(ctx, 'ic_star', 36, y + 64, {}); drawSpr(ctx, 'ic_star', 444, y + 64, {});
  } else if (bannerKind === 'sub') {
    const y = 64;
    ctx.fillStyle = 'rgba(10,6,24,0.78)';
    ctx.fillRect(120, y, 240, 24);
    ctx.fillStyle = 'rgba(255,210,74,0.9)';
    ctx.fillRect(120, y, 240, 1); ctx.fillRect(120, y + 23, 240, 1);
    drawText(ctx, bannerSub + '  ' + bannerName, 240, y + 9, GOLD_L, 1, { align: 'center', shadow: true });
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
//  TITLE
// ---------------------------------------------------------------------------
function renderTitle() {
  const t = currentTick;
  // sky furniture behind the logo
  ctx.save();
  drawSpiralAnimated(240, 290, 300, t * 0.004, 0.18);
  // characters
  drawSpr(ctx, 'teto', 118 + Math.sin(t * 0.03) * 4, 392, { s: 2.4 });
  drawSpr(ctx, 'miku', 366 + Math.sin(t * 0.03 + 1) * 4, 380, { s: 2.3 });
  // ground glow strip
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#ff7ab8';
  ctx.fillRect(84, 430, 312, 2);
  ctx.globalAlpha = 1;
  ctx.restore();
  // title
  drawText(ctx, 'MESMERIZER', 240 + 3, 78 + 3, DARK, 4, { align: 'center', spacing: 2 });
  drawText(ctx, 'MESMERIZER', 240, 78, PINK_L, 4, { align: 'center', spacing: 2 });
  drawText(ctx, 'MESMERIZER', 240, 76, RED, 4, { align: 'center', spacing: 2 });
  // highlight on the top edge of the letters
  ctx.save();
  ctx.globalAlpha = 0.35;
  drawText(ctx, 'MESMERIZER', 240, 74, GOLD_L, 4, { align: 'center', spacing: 2 });
  ctx.restore();
  drawText(ctx, '~ MIDNIGHT HYPNOSIS HOUR ~', 240, 118, GOLD_L, 1, { align: 'center', spacing: 2, shadow: true });
  drawText(ctx, 'KASANE TETO  VS  HATSUNE MIKU', 240, 134, CREAM, 1, { align: 'center', spacing: 1, shadow: true });
  // menu panel
  ctx.save();
  ctx.globalAlpha = 0.82;
  ctx.fillStyle = '#0e0820';
  ctx.fillRect(64, 452, 352, 156);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PINK; ctx.fillRect(64, 452, 352, 2); ctx.fillRect(64, 606, 352, 2);
  ctx.fillStyle = DARK; ctx.fillRect(62, 450, 356, 160);
  ctx.fillStyle = '#0e0820'; ctx.fillRect(64, 452, 352, 154);
  const blink = Math.floor(t / 26) % 2 === 0;
  drawText(ctx, 'PRESS Z TO START', 240, 464, blink ? GOLD : GOLD_L, 2, { align: 'center', shadow: true, spacing: 1 });
  const rows = [
    ['ARROWS / WASD', 'MOVE'],
    ['Z / SPACE', 'SHOOT · CONFIRM'],
    ['SHIFT', 'FOCUS (SLOW · HITBOX)'],
    ['X', 'SPELL BOMB (CLEAR BULLETS)'],
    ['P / M / R', 'PAUSE · MUTE · RESTART']
  ];
  for (let i = 0; i < rows.length; i++) {
    drawText(ctx, rows[i][0], 86, 494 + i * 15, TEAL_L, 1, {});
    drawText(ctx, rows[i][1], 236, 494 + i * 15, CREAM, 1, {});
  }
  ctx.restore();
  drawText(ctx, '10 WAVES · 12 LINES · 6 ATTACKS · ~5:00 · SEED 42', 240, 620, GREY_L, 1, { align: 'center', shadow: true });
}

// ---------------------------------------------------------------------------
//  PAUSE / CLEAR / GAME OVER
// ---------------------------------------------------------------------------
function renderPause() {
  ctx.save();
  ctx.fillStyle = 'rgba(8,4,22,0.66)';
  ctx.fillRect(0, FIELD_TOP, W, FIELD_BOTTOM - FIELD_TOP);
  drawText(ctx, 'PAUSED', 240, 250, GOLD, 4, { align: 'center', shadow: true, spacing: 2 });
  drawText(ctx, 'P — RESUME', 240, 320, CREAM, 2, { align: 'center', shadow: true });
  drawText(ctx, 'ARROWS / WASD MOVE   Z SHOOT   SHIFT FOCUS   X BOMB', 240, 366, GREY_L, 1, { align: 'center' });
  drawText(ctx, 'M MUTE   R RESTART ON END SCREENS', 240, 382, GREY_L, 1, { align: 'center' });
  drawText(ctx, 'THE CLOCK IS FROZEN', 240, 420, TEAL_L, 1, { align: 'center' });
  ctx.restore();
}
function renderClear() {
  const t = stateT;
  const a = clamp(t / 30, 0, 1);
  ctx.save();
  ctx.fillStyle = 'rgba(10,4,24,' + (0.72 * a) + ')';
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = a;
  // gold frame
  ctx.fillStyle = GOLD; ctx.fillRect(40, 200, 400, 2); ctx.fillRect(40, 200, 2, 190); ctx.fillRect(438, 200, 2, 190); ctx.fillRect(40, 388, 400, 2);
  drawText(ctx, 'STAGE CLEARED!', 240, 216, GOLD_L, 3, { align: 'center', shadow: true, spacing: 1 });
  drawText(ctx, 'THE BROADCAST IS OFF THE AIR', 240, 252, PINK_L, 1, { align: 'center', shadow: true, spacing: 1 });
  const lines = [
    ['TIME', fmtTime(clearTime)],
    ['SCORE', fmtScore(player.score)],
    ['GRAZE', String(player.graze)],
    ['LIVES', player.lives + ' / 3']
  ];
  for (let i = 0; i < lines.length; i++) {
    drawText(ctx, lines[i][0], 130, 276 + i * 18, TEAL_L, 1, {});
    drawText(ctx, lines[i][1], 350, 276 + i * 18, CREAM, 2, { align: 'right', shadow: true, spacing: 0 });
  }
  drawText(ctx, 'MESMERIZER: INFINITE HYPNOSIS — CAPTURED', 240, 356, GOLD, 1, { align: 'center', shadow: true });
  drawText(ctx, 'REFRESH (F5) TO PLAY AGAIN', 240, 420, CREAM, 2, { align: 'center', shadow: true, spacing: 1 });
  drawText(ctx, 'OR PRESS R TO RESTART', 240, 448, TEAL_L, 1, { align: 'center', shadow: true });
  ctx.restore();
}
function renderOver() {
  const t = stateT;
  const a = clamp(t / 24, 0, 1);
  ctx.save();
  ctx.fillStyle = 'rgba(14,2,12,' + (0.78 * a) + ')';
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = a;
  ctx.fillStyle = RED; ctx.fillRect(60, 204, 360, 2); ctx.fillRect(60, 372, 360, 2);
  drawText(ctx, 'GAME OVER', 240, 220, RED, 4, { align: 'center', shadow: true, spacing: 2 });
  drawText(ctx, 'THE SPIRAL KEEPS SPINNING...', 240, 266, PINK_L, 1, { align: 'center', shadow: true, spacing: 1 });
  drawText(ctx, 'TIME ' + fmtTime(stageTime) + '   SCORE ' + fmtScore(player.score), 240, 282, CREAM, 1, { align: 'center', shadow: true });
  const blink = Math.floor(t / 24) % 2 === 0;
  drawText(ctx, 'PRESS Z TO CONTINUE', 240, 314, blink ? GOLD : GOLD_L, 2, { align: 'center', shadow: true, spacing: 1 });
  drawText(ctx, overFrom === 'boss' ? 'RETRY THIS ATTACK' : 'RETRY THIS WAVE', 240, 340, TEAL_L, 1, { align: 'center', shadow: true });
  drawText(ctx, 'REFRESH (F5) TO PLAY AGAIN', 240, 392, CREAM, 2, { align: 'center', shadow: true, spacing: 1 });
  drawText(ctx, 'OR PRESS R TO RESTART FROM THE START', 240, 420, TEAL_L, 1, { align: 'center', shadow: true });
  ctx.restore();
}
