// ============================================================================
//  HUD, DIALOGUE BOX, STATE OVERLAYS
// ============================================================================

function txt(s, x, y, size, col, align) {
  ctx.font = `bold ${size}px 'Courier New', monospace`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = col;
  ctx.fillText(s, x, y);
}

function panel(x, y, w, h, a) {
  ctx.fillStyle = `rgba(9,6,24,${a == null ? 0.72 : a})`;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(120,240,230,0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function drawHearts(x, y, n) {
  for (let i = 0; i < Math.max(3, n); i++) {
    ctx.save();
    ctx.translate(x + i * 15, y);
    ctx.globalAlpha = i < n ? 1 : 0.22;
    ctx.fillStyle = '#ff6aa8';
    ctx.beginPath();
    ctx.moveTo(0, 3); ctx.bezierCurveTo(-7, -3, -4, -8, 0, -4);
    ctx.bezierCurveTo(4, -8, 7, -3, 0, 3);
    ctx.fill();
    ctx.restore();
  }
}

function drawBombs(x, y, n) {
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.globalAlpha = i < n ? 1 : 0.2;
    ctx.translate(x + i*14, y);
    ctx.rotate(Math.PI/4);
    ctx.fillStyle = '#ffe07a';
    ctx.fillRect(-4, -4, 8, 8);
    ctx.fillStyle = '#fff6d0';
    ctx.fillRect(-2, -2, 4, 4);
    ctx.restore();
  }
}

function drawStageHud() {
  panel(0, 0, W, 22, 0.72);
  txt('LIFE', 8, 15, 11, '#bff8ef');
  drawHearts(42, 11, player.lives);
  txt('BOMB', 114, 15, 11, '#bff8ef');
  drawBombs(150, 11, player.bombs);
  txt('GRAZE ' + String(grazeCount).padStart(3, '0'), 210, 15, 11, '#cfc6e8');
  const prog = clamp(stageTime / STAGE_END, 0, 1);
  txt('STAGE ' + Math.round(prog*100) + '%', 472, 15, 11, '#cfc6e8', 'right');
  ctx.fillStyle = 'rgba(120,240,230,0.18)';
  ctx.fillRect(210, 19, 150, 2);
  ctx.fillStyle = '#6ff0e2';
  ctx.fillRect(210, 19, 150 * prog, 2);

  if (state === 'stage') {
    txt('WAVE ' + Math.max(1, waveIndex+1) + ' / 10  -  ' + waveName, 240, 37, 12, '#ffd9ee', 'center');
  }
  txt('Z shoot   Shift focus   X bomb   P pause   M mute', 240, H - 8, 10, 'rgba(210,205,235,0.62)', 'center');
}

function drawBossHud() {
  // boss health bar
  panel(0, 0, W, 24, 0.78);
  const frac = clamp(boss.hp / Math.max(1, boss.maxHp), 0, 1);
  ctx.fillStyle = 'rgba(255,120,180,0.16)';
  ctx.fillRect(6, 4, W - 12, 6);
  const g = ctx.createLinearGradient(6, 0, W - 6, 0);
  g.addColorStop(0, '#6ff0e2'); g.addColorStop(1, '#ff6aa8');
  ctx.fillStyle = g;
  ctx.fillRect(6, 4, (W - 12) * frac, 6);
  txt('MIKU', 8, 20, 11, '#bff8ef');
  txt('LIFE', 58, 20, 11, '#bff8ef');
  drawHearts(92, 16, player.lives);
  txt('BOMB', 172, 20, 11, '#bff8ef');
  drawBombs(208, 16, player.bombs);
  txt('PHASE ' + (boss.phase + 1) + ' / 6', 268, 20, 11, '#cfc6e8');
  const left = Math.max(0, Math.ceil((boss.attackDur - boss.timer) / 60));
  txt(currentAttackSub === 'spell' ? 'TIME ' + left + 's' : 'PRESS ' + left + 's', 472, 20, 11, '#ffd9ee', 'right');

  // attack name plate
  ctx.fillStyle = 'rgba(9,6,24,0.62)';
  ctx.fillRect(0, 26, W, 18);
  txt(currentAttackName, 240, 39, 12, '#ffe9b8', 'center');

  // countdown ring during spells
  if (currentAttackSub === 'spell') {
    const p = clamp(1 - boss.timer / boss.attackDur, 0, 1);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(24, H - 34, 12, 0, Math.PI*2); ctx.stroke();
    ctx.strokeStyle = p > 0.3 ? '#6ff0e2' : '#ff6aa8';
    ctx.beginPath(); ctx.arc(24, H - 34, 12, -Math.PI/2, -Math.PI/2 + p*Math.PI*2); ctx.stroke();
  }
  txt('Z shoot   Shift focus   X bomb   P pause', 240, H - 8, 10, 'rgba(210,205,235,0.62)', 'center');
}

function drawBanner() {
  if (!banner.t) return;
  const a = clamp(banner.t / 26, 0, 1);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(8,5,20,0.68)';
  ctx.fillRect(0, 250, W, 58);
  ctx.strokeStyle = 'rgba(120,240,230,0.5)';
  ctx.beginPath(); ctx.moveTo(40, 250); ctx.lineTo(W-40, 250);
  ctx.moveTo(40, 308); ctx.lineTo(W-40, 308); ctx.stroke();
  txt(banner.text, 240, 277, 20, '#ffffff', 'center');
  if (banner.sub) txt(banner.sub, 240, 298, 12, '#ffd9ee', 'center');
  ctx.restore();
}

function drawCardBanner() {
  if (!cardBanner.t) return;
  const a = clamp(cardBanner.t / 30, 0, 1);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(20,6,36,0.78)';
  ctx.fillRect(0, 220, W, 70);
  txt(cardBanner.text, 240, 246, 14, '#ff8ac6', 'center');
  txt(cardBanner.sub, 240, 274, 15, '#ffffff', 'center');
  ctx.restore();
}

function drawDialogue() {
  ctx.fillStyle = 'rgba(6,4,18,0.62)';
  ctx.fillRect(0, 0, W, H);
  const boxY = 388, boxH = 224;
  panel(16, boxY, W - 32, boxH, 0.9);
  const d = dialogueState;
  const line = d.lines[d.lineIndex] || d.lines[d.lines.length - 1];
  const isMiku = line.who === 'MIKU';
  // portrait frame
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(28, boxY + 30, 92, 110);
  ctx.strokeStyle = isMiku ? 'rgba(255,138,198,0.7)' : 'rgba(111,240,226,0.7)';
  ctx.strokeRect(28.5, boxY + 30.5, 91, 109);
  if (IMG[isMiku ? 'boss' : 'player'] && IMG[isMiku ? 'boss' : 'player'].width) {
    ctx.save();
    ctx.beginPath(); ctx.rect(29, boxY + 31, 90, 108); ctx.clip();
    spr(isMiku ? 'boss' : 'player', 74, boxY + 92, isMiku ? 0.62 : 1.35, 0, 1);
    ctx.restore();
  }
  txt(isMiku ? 'HATSUNE MIKU' : 'KAGAMINE LEN', 136, boxY + 24, 13, isMiku ? '#ff8ac6' : '#6ff0e2');
  // typed text with word wrap
  const full = line.text;
  const chars = Math.floor(d.timer / 2.2);
  const shown = full.slice(0, Math.min(full.length, chars));
  const words = shown.split(' ');
  const rows = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > 37) { if (cur) rows.push(cur); cur = w; }
    else cur = (cur ? cur + ' ' : '') + w;
  }
  if (cur) rows.push(cur);
  rows.slice(0, 4).forEach((row, i) => txt(row, 136, boxY + 62 + i * 22, 14, '#f6efdc'));
  if (chars >= full.length) {
    txt((d.lineIndex + 1) + ' / ' + d.lines.length + '   Z / Space to continue',
        136, boxY + boxH - 14, 11, 'rgba(200,195,225,0.7)');
  }
}

function drawGameOver() {
  ctx.fillStyle = 'rgba(8,3,14,0.74)';
  ctx.fillRect(0, 0, W, H);
  txt('GAME OVER', 240, 290, 40, '#ff6aa8', 'center');
  txt('The spiral got you this time.', 240, 326, 14, '#e8d9ee', 'center');
  txt('Press R to restart', 240, 366, 16, '#8ff5e8', 'center');
}

function drawClear() {
  ctx.fillStyle = 'rgba(6,10,18,0.55)';
  ctx.fillRect(0, 0, W, H);
  txt('STAGE CLEARED', 240, 286, 34, '#8ff5e8', 'center');
  txt('You broke the loop.', 240, 322, 15, '#ffe9b8', 'center');
  txt('GRAZE ' + grazeCount + '    LIVES ' + player.lives, 240, 352, 13, '#e8d9ee', 'center');
  txt('Press R to play again', 240, 392, 15, '#ff8ac6', 'center');
}

function drawPause() {
  ctx.fillStyle = 'rgba(6,4,18,0.55)';
  ctx.fillRect(0, 0, W, H);
  txt('PAUSED', 240, 320, 34, '#ffffff', 'center');
  txt('Press P to resume', 240, 352, 14, '#8ff5e8', 'center');
}

function drawUI() {
  if (isPaused) { drawPause(); return; }
  if (state === 'stage') drawStageHud();
  else if (state === 'boss') drawBossHud();
  else if (state === 'dialogue') { drawDialogue(); return; }
  if (state === 'stage' || state === 'boss') { drawCardBanner(); drawBanner(); }
  if (state === 'gameover') drawGameOver();
  if (state === 'clear') drawClear();
}
