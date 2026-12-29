// ===========================================================================
//  HUD + OVERLAYS
//  Top plate   : current attack name, boss phase + 6 phase pips, boss HP bar,
//                spell-card countdown (only while a boss attack is running).
//  Bottom plate: lives (hearts + number), score, graze, level clock.
//  Both plates are semi-transparent and sit outside the 14px the player can
//  actually reach, so nothing dangerous is ever hidden behind them.
// ===========================================================================
const HUD_TOP = 64, HUD_BOT = 596;

function fmtClock(ticks) {
  const s = Math.max(0, Math.floor(ticks / 60));
  const m = Math.floor(s / 60);
  const ss = s % 60;
  return m + ':' + (ss < 10 ? '0' : '') + ss;
}

function chunkyBar(g, x, y, w, h, frac, cFill, cBack) {
  g.fillStyle = css(PAL.n0, 0.92); g.fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle = css(cBack, 0.95); g.fillRect(x, y, w, h);
  const fw = Math.round(w * clamp(frac, 0, 1));
  if (fw > 0) {
    g.fillStyle = css(cFill, 1); g.fillRect(x, y, fw, h);
    g.fillStyle = css(PAL.white, 0.30); g.fillRect(x, y, fw, 1);
  }
}

function renderHUD(g) {
  // ---------- top plate ----------
  g.fillStyle = 'rgba(9,5,18,0.90)';
  g.fillRect(0, 0, VIEW_W, HUD_TOP);
  g.fillStyle = css(PAL.tealDD, 0.95);
  g.fillRect(0, HUD_TOP - 2, VIEW_W, 1);
  g.fillStyle = css(PAL.ink, 0.9);
  g.fillRect(0, HUD_TOP - 1, VIEW_W, 1);

  drawText(g, currentAttackName, 10, 6, '#ffe9c9', 2);

  const inBoss = gameState === 'boss' && boss.active;
  if (inBoss) {
    const atk = ATTACKS[boss.phase];
    const remain = Math.max(0, atk.dur - boss.timer);
    const secs = (remain / 60).toFixed(1);
    drawText(g, 'PHASE ' + (boss.phase + 1) + '/6 - ' + (atk.kind === 'S' ? 'SPELL' : 'NONSPELL'), 10, 26, css(PAL.grey), 1);
    // six phase pips
    for (let i = 0; i < 6; i++) {
      const px = 152 + i * 11, py = 25;
      g.fillStyle = css(PAL.n0, 0.9); g.fillRect(px - 1, py - 1, 10, 10);
      if (i < boss.phase) g.fillStyle = css(PAL.tealD, 0.95);
      else if (i === boss.phase) g.fillStyle = css(atk.kind === 'S' ? PAL.gold : PAL.pinkL, 0.95);
      else g.fillStyle = css(PAL.n3, 0.95);
      g.fillRect(px, py, 8, 8);
    }
    // spell-card countdown (only while the boss is fighting)
    drawTextR(g, secs, VIEW_W - 10, 4, remain < 300 ? '#ff9a3c' : '#fff3d6', 2);
    drawTextR(g, 'TIME', VIEW_W - 10, 28, css(PAL.grey), 1);
    // boss HP
    drawText(g, 'HP', 10, 44, css(PAL.grey), 1);
    const frac = boss.maxHp > 0 ? boss.hp / boss.maxHp : 0;
    chunkyBar(g, 34, 41, 372, 10, frac, atk.kind === 'S' ? PAL.pink : PAL.pinkD, PAL.n3);
    drawTextR(g, Math.max(0, Math.round(boss.hp)) + '/' + boss.maxHp, VIEW_W - 12, 43, '#ffe9c9', 1);
  } else {
    drawText(g, 'WAVE ' + (Math.max(0, waveIndex) + 1) + '/10', 10, 26, css(PAL.grey), 1);
    drawTextR(g, 'STAGE ' + fmtClock(stageTime), VIEW_W - 10, 6, '#fff3d6', 2);
    drawTextR(g, 'TICKS ' + stageTime, VIEW_W - 10, 28, css(PAL.grey), 1);
  }

  // ---------- bottom plate ----------
  g.fillStyle = 'rgba(9,5,18,0.90)';
  g.fillRect(0, HUD_BOT, VIEW_W, VIEW_H - HUD_BOT);
  g.fillStyle = css(PAL.tealDD, 0.95); g.fillRect(0, HUD_BOT, VIEW_W, 1);

  // lives
  const hearts = Math.min(4, Math.max(0, player.lives));
  for (let i = 0; i < 4; i++) {
    drawSpr(g, i < hearts ? 'heart' : 'heartEmpty', 20 + i * 19, HUD_BOT + 19);
  }
  drawText(g, 'LIVES ' + Math.max(0, player.lives), 10, HUD_BOT + 32, '#fff3d6', 1);

  // score / graze
  drawText(g, 'SCORE', 108, HUD_BOT + 8, css(PAL.grey), 1);
  drawText(g, String(score).padStart(8, '0'), 148, HUD_BOT + 8, '#ffe9c9', 1);
  drawText(g, 'GRAZE', 108, HUD_BOT + 24, css(PAL.grey), 1);
  drawText(g, String(grazeCount), 148, HUD_BOT + 24, '#a4f06a', 1);

  // level clock
  drawTextR(g, fmtClock(stageTime), VIEW_W - 12, HUD_BOT + 8, '#fff3d6', 2);
  drawTextR(g, 'LEVEL', VIEW_W - 12, HUD_BOT + 28, css(PAL.grey), 1);
}

// ---- banners -------------------------------------------------------------
function renderBanners(g) {
  if (bannerTimer <= 0) return;
  const a = bannerTimer > 100 ? (120 - bannerTimer) / 20 : Math.min(1, bannerTimer / 24);
  if (bannerKind === 2) {
    // spell card declaration: tag + name, below the boss so it never hides her
    g.fillStyle = css(PAL.gold, 0.30 * a);
    g.fillRect(0, 208, VIEW_W, 44);
    g.fillStyle = css(PAL.goldL, 0.85 * a);
    g.fillRect(0, 208, VIEW_W, 1); g.fillRect(0, 251, VIEW_W, 1);
    drawTextC(g, 'SPELL CARD ' + (boss.phase + 1) + '/6', VIEW_W / 2, 214, css(PAL.gold, a), 1, true, a);
    drawTextC(g, ATTACKS[boss.phase] ? ATTACKS[boss.phase].name : '', VIEW_W / 2, 226, css(PAL.cream, a), 2, true, a);
  } else if (bannerKind === 3) {
    // shell broken / shell held: a short result strip
    const held = bannerText.indexOf('HELD') >= 0;
    g.fillStyle = css(held ? PAL.n4 : PAL.gold, 0.26 * a);
    g.fillRect(0, 212, VIEW_W, 32);
    g.fillStyle = css(held ? PAL.grey : PAL.goldL, 0.8 * a);
    g.fillRect(0, 212, VIEW_W, 1); g.fillRect(0, 243, VIEW_W, 1);
    drawTextC(g, bannerText, VIEW_W / 2, 222, css(held ? PAL.cream : PAL.goldL, a), 2, true, a);
  } else if (bannerKind === 1) {
    g.fillStyle = css(PAL.pink, 0.22 * a);
    g.fillRect(0, 208, VIEW_W, 40);
    g.fillStyle = css(PAL.pinkL, 0.8 * a);
    g.fillRect(0, 208, VIEW_W, 1); g.fillRect(0, 247, VIEW_W, 1);
    drawTextC(g, 'NONSPELL ' + (boss.phase + 1) + '/6', VIEW_W / 2, 214, css(PAL.pinkL, a), 1, true, a);
    drawTextC(g, ATTACKS[boss.phase] ? ATTACKS[boss.phase].name : '', VIEW_W / 2, 226, css(PAL.cream, a), 2, true, a);
  } else {
    // wave banner, sliding in from the left
    const slide = Math.min(1, (120 - bannerTimer) / 14);
    const x = -120 + slide * 132;
    g.fillStyle = css(PAL.tealD, 0.55 * a);
    g.fillRect(x - 8, 78, 168, 26);
    g.fillStyle = css(PAL.tealL, 0.9 * a);
    g.fillRect(x - 8, 78, 168, 1); g.fillRect(x - 8, 103, 168, 1);
    drawText(g, 'WAVE ' + (waveIndex + 1) + ' - ' + waveName, x + 2, 85, css(PAL.cream, a), 2, true, a);
  }
}

// ---- overlays ------------------------------------------------------------
function veil(g, alpha) {
  g.fillStyle = 'rgba(6,3,12,' + alpha + ')';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
}

function renderTitle(g) {
  veil(g, 0.28);
  // frame
  g.fillStyle = css(PAL.tealDD, 0.85);
  g.fillRect(28, 82, 424, 2); g.fillRect(28, 296, 424, 2);
  // title
  const breathe = Math.sin(currentTick * 0.04) * 2;
  drawTextC(g, 'MATRYOSHKA', VIEW_W / 2, 104 + breathe, '#ffe9c9', 4);
  drawTextC(g, 'INNER LAYER / OUTER SHELL', VIEW_W / 2, 152, css(PAL.tealL), 2);
  drawTextC(g, 'SEED 42 - 5:00 STAGE', VIEW_W / 2, 180, css(PAL.grey), 1);

  const blink = (currentTick >> 4) & 1;
  drawTextC(g, 'PRESS ANY KEY TO START', VIEW_W / 2, 236, blink ? '#ffd75e' : '#c8912a', 2);
  drawTextC(g, 'GUMI  VS  MIKU, THE OUTER DOLL', VIEW_W / 2, 266, css(PAL.pinkL), 1);

  // hero art at the foot of the screen (kept clear of every text line)
  const hb = Math.sin(currentTick * 0.05) * 3;
  g.fillStyle = 'rgba(6,3,12,0.35)';
  g.fillRect(70, 566, 130, 4); g.fillRect(300, 566, 120, 4);
  drawSpr(g, 'gumi', 130, 528 + hb);
  drawSpr(g, 'opt', 96, 560 + hb * 0.6, 0.95);
  drawSpr(g, 'opt', 164, 560 + hb * 0.6, 0.95);
  drawSpr(g, 'miku', 356, 516 - hb);

  // controls
  const cy = 320;
  g.fillStyle = 'rgba(9,5,18,0.72)';
  g.fillRect(60, cy - 12, 360, 132);
  g.fillStyle = css(PAL.tealDD, 0.9);
  g.fillRect(60, cy - 12, 360, 1); g.fillRect(60, cy + 119, 360, 1);
  const rows = [
    ['ARROWS / WASD', 'MOVE'],
    ['Z / SPACE', 'SHOOT (HOLD)'],
    ['SHIFT', 'FOCUS: SLOW + TIGHT SHOT'],
    ['P', 'PAUSE'],
    ['M', 'MUTE'],
  ];
  for (let i = 0; i < rows.length; i++) {
    drawText(g, rows[i][0], 78, cy + i * 16, '#a4f06a', 1);
    drawText(g, rows[i][1], 200, cy + i * 16, '#f6f0ff', 1);
  }
  drawTextC(g, 'DEFEAT THE OUTER DOLL THROUGH ALL SIX SHELLS', VIEW_W / 2, cy + 100, css(PAL.pinkL), 1);
}

function renderPause(g) {
  veil(g, 0.62);
  drawTextC(g, 'PAUSED', VIEW_W / 2, 280, '#ffe9c9', 4);
  drawTextC(g, 'PRESS P TO RESUME', VIEW_W / 2, 340, '#a4f06a', 2);
  drawTextC(g, 'LEFT: MOVE   Z: SHOOT   SHIFT: FOCUS   M: MUTE', VIEW_W / 2, 372, css(PAL.grey), 1);
}

function renderOver(g) {
  veil(g, 0.72);
  drawTextC(g, 'GAME OVER', VIEW_W / 2, 210, '#ff5f7e', 4);
  const where = stageTime >= 7200
    ? 'SHELL ' + (boss.phase + 1) + ' OF 6 - ' + ATTACKS[boss.phase].name.toUpperCase()
    : 'WAVE ' + (Math.max(0, waveIndex) + 1) + ' OF 10 - ' + (WAVES[Math.max(0, waveIndex)] ? WAVES[Math.max(0, waveIndex)].name.toUpperCase() : '');
  drawTextC(g, where, VIEW_W / 2, 262, css(PAL.cream), 1);
  drawTextC(g, 'SCORE ' + score + '   GRAZE ' + grazeCount, VIEW_W / 2, 300, css(PAL.grey), 1);
  drawTextC(g, 'PRESS Z TO CONTINUE', VIEW_W / 2, 340, '#ffd75e', 2);
  drawTextC(g, 'PRESS R TO RESTART FROM THE TOP', VIEW_W / 2, 366, '#a4f06a', 1);
  drawTextC(g, 'OR REFRESH THE PAGE', VIEW_W / 2, 384, css(PAL.grey), 1);
}

function renderClear(g) {
  veil(g, 0.66);
  drawTextC(g, 'STAGE CLEARED', VIEW_W / 2, 196, '#a4f06a', 4);
  drawTextC(g, 'EVERY SHELL OPENED', VIEW_W / 2, 248, css(PAL.cream), 2);
  drawTextC(g, 'SCORE ' + score, VIEW_W / 2, 292, '#ffd75e', 2);
  drawTextC(g, 'GRAZE ' + grazeCount + '   LIVES LEFT ' + Math.max(0, player.lives), VIEW_W / 2, 320, css(PAL.grey), 1);
  drawTextC(g, 'LEVEL TIME ' + fmtClock(stageTime), VIEW_W / 2, 338, css(PAL.grey), 1);
  drawTextC(g, 'PRESS R TO PLAY AGAIN', VIEW_W / 2, 382, '#ffd75e', 2);
  drawTextC(g, 'OR REFRESH THE PAGE', VIEW_W / 2, 410, css(PAL.grey), 1);
}
