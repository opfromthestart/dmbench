// ============================================================================
//  PLAYER: Kasane Teto (movement, focus, shots, hitbox, collision, render)
// ============================================================================
function resetPlayer() {
  player.x = 240; player.y = 560;
  player.lives = 3; player.invuln = 90; player.shootCooldown = 0;
  player.focus = false; player.graze = 0; player.score = 0;
  player.shotT = 0; player.hitFlash = 0; player.deadT = 0;
  player.bombs = 3; player.bombT = 0;
}
function useBomb() {
  if (player.bombs <= 0 || player.bombT > 0 || player.deadT > 0) return;
  player.bombs--;
  player.bombT = 100;
  player.invuln = Math.max(player.invuln, 150);
  clearBullets(player.x, player.y, 230);
  ringBurst(player.x, player.y, '#fff6ee', 14, 240, 34);
  ringBurst(player.x, player.y, '#7ff0e4', 10, 170, 26);
  ringBurst(player.x, player.y, '#ff7ab8', 8, 120, 20);
  sparkBurst(player.x, player.y, 30, '#ffe89a', 5, 32, 3);
  confettiBurst(player.x, player.y, 18);
  shake = Math.max(shake, 14);
  flashT = Math.max(flashT, 8);
  sfx('bigboom');
  sfx('fizz');
  // damage everything on the field
  for (let i = 0; i < entities.length; i++) {
    const e = entities[i];
    if (!e.dead) hurtEnemy(e, 160);
  }
  if (boss.active && !boss.dead) hurtBoss(700);
}
function updatePlayer() {
  if (player.invuln > 0) player.invuln--;
  if (player.hitFlash > 0) player.hitFlash--;
  const f = !!keys.focus;
  player.focus = f;
  let dx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  let dy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
  if (dx && dy) { dx *= 0.70710678; dy *= 0.70710678; }
  const sp = f ? player.focusSpeed : player.speed;
  player.x += dx * sp;
  player.y += dy * sp;
  if (player.x < 14) player.x = 14;
  if (player.x > W - 14) player.x = W - 14;
  if (player.y < FIELD_TOP + 16) player.y = FIELD_TOP + 16;
  if (player.y > FIELD_BOTTOM - 8) player.y = FIELD_BOTTOM - 8;
  if (player.shootCooldown > 0) player.shootCooldown--;
  if (player.bombT > 0) player.bombT--;
  const shooting = keys.shoot || keys.z;
  player.shotT++;
  if (shooting && player.shootCooldown <= 0) {
    firePlayerShots();
    player.shootCooldown = 3;
  }
  if (shooting && player.shotT % 6 === 0) sfx('shot');
}
function firePlayerShots() {
  const focused = player.focus;
  const offs = focused ? [-7, -2.4, 2.4, 7] : [-19, -7, 7, 19];
  const spr = focused ? 's_note_f' : 's_note';
  for (let i = 0; i < 4; i++) {
    spawnShot(player.x + offs[i], player.y - 12, -Math.PI / 2, 13.5, 2, spr);
  }
}
function collidePlayerBullets() {
  const px = player.x, py = player.y, hr = player.hitbox;
  const grazeR = 15;
  for (let i = 0; i < MAX_BULLETS; i++) {
    const b = bullets[i];
    if (!b.on) continue;
    const dx = b.x - px, dy = b.y - py;
    const d2 = dx * dx + dy * dy;
    const rr = b.r + hr;
    if (d2 < rr * rr) {
      if (player.invuln <= 0 && !GOD) { playerHit(); }
    } else if (!b.grazed) {
      const gr = rr + grazeR;
      if (d2 < gr * gr) {
        b.grazed = true;
        grazeBullet(b);
      }
    }
  }
}
function grazeBullet(b) {
  player.graze++;
  player.score += 60;
  if (player.graze % 2 === 0) spawnPart(b.x, b.y, (prand() - 0.5) * 1.5, -0.6, 14, 1.8, '#7ff0e4', 1, 0);
  if (player.graze % 3 === 0) sfx('graze');
}
function playerHit() {
  if (player.invuln > 0 || GOD) return;
  player.lives--;
  player.invuln = 150;
  player.hitFlash = 30;
  shake = Math.max(shake, 15);
  flashT = Math.max(flashT, 6);
  clearBullets(player.x, player.y, 125);
  sparkBurst(player.x, player.y, 22, '#ff5a6e', 4.5, 26, 3);
  ringBurst(player.x, player.y, '#ff9aa8', 10, 110, 26);
  sfx('playerHit');
  if (player.lives <= 0) {
    gameState = 'dying';
    stateT = 0;
    player.deadT = 0;
    clearAllBullets();
    sfx('death');
  }
}
function renderPlayer() {
  const px = Math.round(player.x), py = Math.round(player.y);
  // ground shadow
  ctx.fillStyle = 'rgba(8,4,20,0.5)';
  ctx.beginPath();
  ctx.ellipse(px, py + 20, 15, 5, 0, 0, TAU);
  ctx.fill();
  let alpha = 1;
  if (player.invuln > 0) alpha = (Math.floor(currentTick / 4) % 2 === 0) ? 1 : 0.45;
  // focus aura
  if (player.focus) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = '#7ff0e4';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(px, py + 1, 14, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 0.35;
    ctx.setLineDash([2, 4]);
    ctx.beginPath();
    ctx.arc(px, py + 1, 20, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  drawSpr(ctx, 'teto', px, py + 1, { a: alpha });
  // graze ring hint while focused
  if (player.focus) {
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = '#ffb0d8';
    ctx.lineWidth = 1;
    ctx.setLineDash([1, 3]);
    ctx.beginPath();
    ctx.arc(px, py + 1, 18, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  // spell-bomb flash ring
  if (player.bombT > 0) {
    const k = player.bombT / 100;
    ctx.save();
    ctx.globalAlpha = 0.7 * k;
    ctx.strokeStyle = '#fff6ee';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px, py + 1, 40 + (1 - k) * 190, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 0.4 * k;
    ctx.strokeStyle = '#7ff0e4';
    ctx.beginPath();
    ctx.arc(px, py + 1, 26 + (1 - k) * 130, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
  // invulnerability shield
  if (player.invuln > 0 && player.invuln < 140) {
    ctx.save();
    ctx.globalAlpha = 0.3 + 0.2 * Math.sin(currentTick * 0.3);
    ctx.strokeStyle = '#ffd24a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, py + 1, 22, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}
// hitbox marker is drawn ABOVE bullets so it is never hidden:
// white core + red ring at exactly the 2.6px collision radius; focus adds ticks.
function renderHitbox() {
  const px = Math.round(player.x), py = Math.round(player.y);
  ctx.save();
  ctx.globalAlpha = 0.95;
  ctx.strokeStyle = '#d8304a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(px, py + 1, 4.2, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(px, py + 1, 2.6, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ff5a6e';
  ctx.beginPath();
  ctx.arc(px, py + 1, 0.9, 0, TAU);
  ctx.fill();
  if (player.focus) {
    const a = currentTick * 0.06;
    for (let i = 0; i < 4; i++) {
      const an = a + i * Math.PI / 2;
      ctx.fillStyle = '#7ff0e4';
      ctx.fillRect(Math.round(px + Math.cos(an) * 9) - 1, Math.round(py + 1 + Math.sin(an) * 9) - 1, 2, 2);
    }
  }
  ctx.restore();
}
