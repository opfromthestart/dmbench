
// ============================================================================
//  HUD / OVERLAYS / DIALOGUE BOX
// ============================================================================
let banner = null;

function bannerShow(name, i, n) { banner = { name, i, n, t: 0 }; }
function updateBanner() { if (banner) { banner.t++; if (banner.t > 150) banner = null; } }

function drawLives(xRight, y) {
  for (let i = 0; i < 5; i++) {
    const x = xRight - i * 18;
    const on = i < player.lives;
    ctx.globalAlpha = on ? 1 : 0.22;
    drawSprite('b_petal', x, y, on ? 0.85 : 0.7, 0.3, on ? 1 : 0.3);
    ctx.globalAlpha = 1;
  }
}

function drawStageHud() {
  ctx.fillStyle = 'rgba(9,7,20,0.78)';
  ctx.fillRect(0, 0, W, 26);
  ctx.fillStyle = 'rgba(224,177,84,0.85)';
  ctx.fillRect(0, 25, W, 1);

  ctx.fillStyle = 'rgba(224,177,84,0.35)';
  ctx.fillRect(0, 0, W * clamp(stageTime / STAGE_END, 0, 1), 1.6);

  ctx.font = `bold 11px ${F_MONO}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.fillText('STAGE 4', 12, 17);
  ctx.font = `13px ${F_SERIF}`;
  ctx.fillStyle = CREAM;
  ctx.fillText(waveName ? `WAVE ${waveIndex + 1} \u00b7 ${waveName}` : 'SENBONZAKURA', 78, 17);

  ctx.font = `10px ${F_MONO}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(244,234,214,0.55)';
  ctx.fillText('LIVES', 414, 17);
  ctx.textAlign = 'left';
  drawLives(462, 13);
}

function drawBossHud() {
  const atk = ATKS[boss.phase];
  ctx.fillStyle = 'rgba(9,7,20,0.82)';
  ctx.fillRect(0, 0, W, 62);
  ctx.fillStyle = 'rgba(224,177,84,0.8)';
  ctx.fillRect(0, 61, W, 1);

  ctx.font = `bold 10px ${F_MONO}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = boss.spell ? GOLD : '#d8574c';
  ctx.fillText(`ATTACK ${boss.phase + 1} / 6`, 12, 14);

  const secs = Math.ceil(boss.timer / 60);
  ctx.textAlign = 'right';
  ctx.font = `bold 14px ${F_MONO}`;
  ctx.fillStyle = secs <= 5 ? '#ff7a68' : CREAM;
  ctx.fillText(`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, 468, 15);

  ctx.textAlign = 'center';
  ctx.font = `italic 15px ${F_SERIF}`;
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 6;
  ctx.fillStyle = boss.spell ? GOLD : '#f0c8b0';
  ctx.fillText(currentAttackName, 240, 16);
  ctx.shadowBlur = 0;

  const bx = 12, bw = W - 24, by = 24, bh = 9;
  ctx.fillStyle = 'rgba(30,22,40,0.95)';
  roundRect(bx - 1, by - 1, bw + 2, bh + 2, 2);
  ctx.fill();
  const frac = clamp(boss.hp / boss.maxHp, 0, 1);
  const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  if (boss.spell) { g.addColorStop(0, '#f6d79a'); g.addColorStop(0.5, '#e0b154'); g.addColorStop(1, '#c8892f'); }
  else { g.addColorStop(0, '#e0716a'); g.addColorStop(0.5, '#cc3b33'); g.addColorStop(1, '#8e2620'); }
  ctx.fillStyle = g;
  ctx.fillRect(bx, by, bw * frac, bh);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(bx, by, bw * frac, 2);
  for (let i = 1; i < 6; i++) {
    ctx.fillStyle = 'rgba(9,7,20,0.55)';
    ctx.fillRect(bx + bw * frac, by + bh / 2, 0, 0);
    ctx.fillStyle = 'rgba(9,7,20,0.45)';
    ctx.fillRect(bx + (bw / 6) * i - 0.5, by, 1, bh);
  }
  ctx.strokeStyle = 'rgba(224,177,84,0.5)';
  ctx.lineWidth = 1;
  roundRect(bx - 1.5, by - 1.5, bw + 3, bh + 3, 2.5);
  ctx.stroke();

  ctx.font = `italic 11px ${F_SERIF}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(244,234,214,0.7)';
  ctx.fillText('HATSUNE MIKU', 12, 52);
  ctx.textAlign = 'left';
  ctx.font = `10px ${F_MONO}`;
  ctx.fillStyle = 'rgba(244,234,214,0.45)';
  ctx.fillText('LIVES', 300, 52);
  drawLives(468, 46);
}

function drawHud() {
  if (state === 'boss' && boss.active) drawBossHud();
  else drawStageHud();
}

function drawWaveBanner() {
  if (!banner) return;
  const t = banner.t;
  const a = t < 14 ? t / 14 : t > 120 ? 1 - (t - 120) / 30 : 1;
  if (a <= 0) return;
  const slide = t < 14 ? (1 - t / 14) * 40 : 0;
  ctx.save();
  ctx.globalAlpha = a * 0.95;
  ctx.textAlign = 'center';
  ctx.font = `12px ${F_MONO}`;
  ctx.fillStyle = 'rgba(224,177,84,0.9)';
  ctx.fillText(`W A V E   ${banner.i}   /   ${banner.n}`, 240 + slide, 96);
  ctx.font = `italic 26px ${F_SERIF}`;
  ctx.shadowColor = 'rgba(0,0,0,0.95)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = CREAM;
  ctx.fillText(banner.name, 240 + slide, 126);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(224,177,84,0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(150 + slide, 108);
  ctx.lineTo(330 + slide, 108);
  ctx.stroke();
  ctx.restore();
}

function drawCardBanner() {
  if (!cardBanner) return;
  const t = cardBanner.t;
  const inA = clamp(t / 14, 0, 1);
  const outA = t > 126 ? clamp(1 - (t - 126) / 24, 0, 1) : 1;
  const a = Math.min(inA, outA);
  if (a <= 0) return;
  const y = 268;
  const slide = (1 - inA) * 120;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(10,7,22,0.72)';
  ctx.fillRect(0, y - 30, W, 62);
  ctx.fillStyle = 'rgba(224,177,84,0.9)';
  ctx.fillRect(0, y - 30, W, 1.4);
  ctx.fillRect(0, y + 31, W, 1.4);

  ctx.textAlign = 'center';
  ctx.font = `11px ${F_MONO}`;
  ctx.fillStyle = 'rgba(224,177,84,0.95)';
  ctx.fillText(cardBanner.sub.toUpperCase().split('').join(' '), 240 + slide, y - 11);
  ctx.font = `italic 24px ${F_SERIF}`;
  ctx.shadowColor = 'rgba(255,180,140,0.6)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#fff2dc';
  ctx.fillText(cardBanner.name, 240 + slide, y + 17);
  ctx.shadowBlur = 0;

  for (let i = 0; i < 5; i++) {
    ctx.globalAlpha = a * 0.8;
    drawSprite('b_petal', 14 + i * 11, y - 44 - i * 3, 0.7, i * 0.7 + t * 0.02, a * 0.8);
    drawSprite('b_petal', W - 14 - i * 11, y - 44 - i * 3, 0.7, -i * 0.7 - t * 0.02, a * 0.8);
  }
  ctx.restore();
}

function drawDialogue() {
  const d = dialogueState;
  const line = d.lines[d.lineIndex];
  if (!line) return;
  const isMiku = line.who === 'MIKU';

  ctx.fillStyle = 'rgba(6,4,14,0.72)';
  ctx.fillRect(0, 0, W, H);

  const px = 18, py = 424, pw = W - 36, ph = 204;
  ctx.save();
  ctx.globalAlpha = 0.97;
  ctx.fillStyle = 'rgba(12,9,24,0.97)';
  roundRect(px, py, pw, ph, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(224,177,84,0.72)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(224,177,84,0.24)';
  ctx.lineWidth = 1;
  roundRect(px + 5, py + 5, pw - 10, ph - 10, 7);
  ctx.stroke();

  const cx = px + 76, cy = py + 92;
  const rg = ctx.createRadialGradient(cx, cy, 6, cx, cy, 86);
  rg.addColorStop(0, isMiku ? 'rgba(120,220,210,0.20)' : 'rgba(246,196,120,0.20)');
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(cx - 86, cy - 86, 172, 172);

  ctx.save();
  ctx.beginPath();
  roundRect(px + 10, py + 16, 128, 170, 8);
  ctx.clip();
  if (isMiku) drawSprite('boss_miku', cx, cy + 6, 0.66, 0, 1);
  else drawSprite('player_rin', cx, cy + 6, 1.62, 0, 1);
  ctx.restore();
  ctx.strokeStyle = 'rgba(224,177,84,0.45)';
  ctx.lineWidth = 1.2;
  roundRect(px + 10, py + 16, 128, 170, 8);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = `bold 15px ${F_SERIF}`;
  ctx.fillStyle = isMiku ? TEAL : '#f2c56a';
  ctx.fillText(isMiku ? 'HATSUNE MIKU' : 'KAGAMINE RIN', px + 152, py + 34);
  ctx.font = `10px ${F_MONO}`;
  ctx.fillStyle = 'rgba(244,234,214,0.4)';
  ctx.fillText(isMiku ? '\u00b7 owner of the thousand blossoms' : '\u00b7 the girl with two hands', px + 152, py + 50);

  const font = `15px ${F_SANS}`;
  const shown = line.text.slice(0, Math.floor(d.timer * 1.6));
  const rows = wrapText(line.text, pw - 180, font);
  ctx.font = font;
  ctx.fillStyle = CREAM;
  let remaining = shown.length;
  let yy = py + 78;
  for (const r of rows) {
    const part = r.slice(0, Math.max(0, remaining));
    ctx.fillText(part, px + 152, yy);
    remaining -= r.length + 1;
    yy += 23;
    if (remaining <= 0) break;
  }
  if (d.timer > lineFullTime(line)) {
    ctx.globalAlpha = 0.45 + 0.45 * Math.sin(currentTick * 0.16);
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.moveTo(px + pw - 28, py + ph - 26);
    ctx.lineTo(px + pw - 16, py + ph - 26);
    ctx.lineTo(px + pw - 22, py + ph - 18);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.font = `10px ${F_MONO}`;
    ctx.fillStyle = 'rgba(244,234,214,0.35)';
    ctx.textAlign = 'right';
    ctx.fillText('Z', px + pw - 34, py + ph - 18);
    ctx.textAlign = 'left';
  }
  ctx.font = `10px ${F_MONO}`;
  ctx.fillStyle = 'rgba(224,177,84,0.5)';
  ctx.textAlign = 'right';
  ctx.fillText(`${d.lineIndex + 1} / ${d.lines.length}`, px + pw - 14, py + 26);
  ctx.textAlign = 'left';
  ctx.restore();
}

function drawTitle() {
  const t = stageTime;
  if (t > 210) return;
  const a = t < 30 ? t / 30 : t > 160 ? 1 - (t - 160) / 50 : 1;
  ctx.save();
  ctx.globalAlpha = Math.max(0, a) * 0.95;
  ctx.textAlign = 'center';
  ctx.font = `13px ${F_MONO}`;
  ctx.fillStyle = 'rgba(224,177,84,0.95)';
  ctx.fillText('S T A G E   4', 240, 250);
  ctx.font = `italic 44px ${F_SERIF}`;
  ctx.shadowColor = 'rgba(255,160,140,0.55)';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#fff4e2';
  ctx.fillText('Senbonzakura', 240, 306);
  ctx.shadowBlur = 0;
  ctx.font = `italic 16px ${F_SERIF}`;
  ctx.fillStyle = 'rgba(246,179,196,0.85)';
  ctx.fillText('~ A Thousand Blossoms Bloom ~', 240, 338);
  ctx.strokeStyle = 'rgba(224,177,84,0.45)';
  ctx.beginPath();
  ctx.moveTo(150, 320);
  ctx.lineTo(330, 320);
  ctx.stroke();
  ctx.restore();
}

function drawPause() {
  ctx.fillStyle = 'rgba(6,4,16,0.66)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = `italic 34px ${F_SERIF}`;
  ctx.fillStyle = CREAM;
  ctx.fillText('Paused', 240, 300);
  ctx.font = `12px ${F_MONO}`;
  ctx.fillStyle = 'rgba(244,234,214,0.6)';
  ctx.fillText('P  \u2014  resume', 240, 336);
}

function drawGameOver() {
  ctx.fillStyle = 'rgba(6,3,12,0.8)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = `italic 46px ${F_SERIF}`;
  ctx.fillStyle = '#d8574c';
  ctx.shadowColor = 'rgba(216,87,76,0.6)';
  ctx.shadowBlur = 24;
  ctx.fillText('GAME OVER', 240, 286);
  ctx.shadowBlur = 0;
  ctx.font = `14px ${F_MONO}`;
  ctx.fillStyle = 'rgba(244,234,214,0.75)';
  ctx.fillText(`fell at  ${fmtTime(stageTime)}`, 240, 322);
  ctx.fillStyle = 'rgba(244,234,214,0.55)';
  ctx.font = `13px ${F_MONO}`;
  ctx.fillText('R  to restart', 240, 380);
  ctx.fillText('or refresh the page', 240, 402);
}

function drawClear() {
  ctx.fillStyle = 'rgba(6,3,12,0.78)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = `italic 44px ${F_SERIF}`;
  ctx.fillStyle = '#f6d79a';
  ctx.shadowColor = 'rgba(246,215,154,0.7)';
  ctx.shadowBlur = 26;
  ctx.fillText('STAGE CLEARED', 240, 274);
  ctx.shadowBlur = 0;
  ctx.font = `italic 18px ${F_SERIF}`;
  ctx.fillStyle = PINK;
  ctx.fillText('the blossoms keep falling', 240, 308);
  ctx.font = `14px ${F_MONO}`;
  ctx.fillStyle = 'rgba(244,234,214,0.8)';
  ctx.fillText(`time  ${fmtTime(stageTime)}`, 240, 350);
  ctx.fillText(`lives ${player.lives}`, 240, 372);
  ctx.fillStyle = 'rgba(244,234,214,0.55)';
  ctx.font = `13px ${F_MONO}`;
  ctx.fillText('R  to restart', 240, 424);
  for (let i = 0; i < 24; i++) {
    ctx.globalAlpha = 0.55;
    drawSprite('b_petal', 240 + Math.sin(i * 2.4 + currentTick * 0.01) * 200,
      200 + ((i * 37 + currentTick * 0.7) % 380), 0.8, currentTick * 0.01 + i, 0.5);
  }
  ctx.globalAlpha = 1;
}

function fmtTime(tk) {
  const s = Math.floor(tk / 60);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawLoading() {
  ctx.fillStyle = '#0a0a1a';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = `italic 28px ${F_SERIF}`;
  ctx.fillStyle = CREAM;
  ctx.fillText('Senbonzakura', 240, 300);
  ctx.font = `12px ${F_MONO}`;
  ctx.fillStyle = 'rgba(244,234,214,0.5)';
  ctx.fillText('loading...', 240, 330);
}
