// ============================================================================
//  PLAYER — Kido Tsubomi. Move / shoot / focus ("Eye of Stillness") / bomb.
//  Hitbox is the tiny player.hitbox dot (shown while focusing), never player.r.
// ============================================================================
let lastHitSfx = -99;

function updatePlayer() {
  const p = player;
  if (p.invuln > 0) p.invuln--;

  // --- movement ---
  const focus = !!keys['shift'];
  const sp = focus ? p.focusSpeed : p.speed;
  let dx = 0, dy = 0;
  if (keys['arrowleft'] || keys['a']) dx -= 1;
  if (keys['arrowright'] || keys['d']) dx += 1;
  if (keys['arrowup'] || keys['w']) dy -= 1;
  if (keys['arrowdown'] || keys['s']) dy += 1;
  if (dx !== 0 && dy !== 0) { dx *= 0.7071; dy *= 0.7071; } // no diagonal speedup
  p.x = clamp(p.x + dx * sp, 10, W - 10);
  p.y = clamp(p.y + dy * sp, 26, H - 16);

  // --- shooting (hold Z/Space; autofire every 3 ticks) ---
  const shooting = !!keys['shoot'];
  if (shooting && p.shootCooldown <= 0) {
    p.shootCooldown = 3;
    const off = focus ? 2 : 6;
    const dmg = focus ? 6 : 4;
    shots.push({ x: p.x - off, y: p.y - 12, vy: -12, dmg, r: 5 });
    shots.push({ x: p.x + off, y: p.y - 12, vy: -12, dmg, r: 5 });
    if (currentTick % 9 === 0) SFX.shoot();
  }
  if (p.shootCooldown > 0) p.shootCooldown--;

  // --- bomb: X key, edge-triggered ---
  const bombHeld = !!keys['x'];
  if (bombHeld && !prevBomb && bombs > 0 && (state === ST.STAGE || state === ST.BOSS)) {
    prevBomb = true;
    useBomb();
  }
  if (!bombHeld) prevBomb = false;

  // --- shots fly & hit ---
  let w = 0;
  for (let i = 0; i < shots.length; i++) {
    const s = shots[i];
    s.y += s.vy;
    if (s.y < -20) continue;
    let hit = false;
    // vs stage enemies
    for (let j = 0; j < enemies.length; j++) {
      const e = enemies[j];
      if (e.dead) continue;
      if (circleCollide(s, e)) {
        damageEnemy(e, s.dmg);
        hit = true;
        break;
      }
    }
    // vs boss (only when vulnerable: not declaring / rewinding / dead)
    if (!hit && state === ST.BOSS && boss.active && boss.vuln && !boss.dying) {
      if (circleCollide(s, boss)) {
        boss.hp -= s.dmg;
        hit = true;
        if (currentTick - lastHitSfx > 5) { lastHitSfx = currentTick; SFX.hit(); }
        addFx({ type: 'p', x: s.x, y: s.y - 4, vx: rng.range(-1, 1), vy: rng.range(-2, -0.5), color: '#ffd94a', life: 10, size: 2 });
        if (boss.hp <= 0) { boss.hp = 0; endAttack(true); }
      }
    }
    if (!hit) shots[w++] = s;
  }
  shots.length = w;
}

function useBomb() {
  bombs--;
  SFX.bomb();
  bombFlash = 1;
  shake = Math.max(shake, 8);
  player.invuln = Math.max(player.invuln, 110);
  // "Eye of Stillness": the world holds its breath — bullets stop existing,
  // everything on screen takes a hit. Motivated, not arbitrary.
  for (let i = 0; i < bullets.length; i++) {
    const b = bullets[i];
    if (i < 220) addFx({ type: 'p', x: b.x, y: b.y, vx: rng.range(-1.5, 1.5), vy: rng.range(-1.5, 1.5), color: '#bfffdf', life: 16, size: 2 });
    score += 15;
  }
  bullets.length = 0;
  ringFx(player.x, player.y, '#bfffdf', 420, 34);
  ringFx(player.x, player.y, '#ffffff', 260, 24);
  for (const e of enemies) if (!e.dying) damageEnemy(e, 60);
  if (state === ST.BOSS && boss.active && boss.vuln && !boss.dying) {
    boss.hp -= 260;
    if (boss.hp <= 0) { boss.hp = 0; endAttack(true); }
  }
}

function killPlayer() {
  if (player.invuln > 0 || state !== ST.STAGE && state !== ST.BOSS) return;
  SFX.die();
  shake = Math.max(shake, 12);
  burst(player.x, player.y, '#bfffdf', 26, 5, 40);
  burst(player.x, player.y, '#ff8fc2', 14, 3.4, 34);
  ringFx(player.x, player.y, '#ffffff', 90, 22);
  // mercy: the field clears on death (standard danmaku fairness)
  for (let i = 0; i < bullets.length; i += 3) {
    const b = bullets[i];
    addFx({ type: 'p', x: b.x, y: b.y, vx: 0, vy: -0.6, color: '#8fd0ff', life: 14, size: 1.6 });
  }
  bullets.length = 0;
  if (player.lives <= 1) {
    player.lives = 0;
    state = ST.OVER; endT = 0;
    stopTrack();
    SFX.gameOver();
  } else {
    player.lives--;
    player.x = 240; player.y = 580;
    player.invuln = 150;
  }
}

function renderPlayer() {
  const p = player;
  if (state === ST.OVER) return;
  const blink = p.invuln > 0 && (currentTick % 8 < 3) && p.invuln < 1e8;
  if (!blink) {
    // focus aura
    if (keys['shift']) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      glowDotCtx(p.x, p.y, 30, 'rgba(140,255,200,0.20)');
      ctx.restore();
    }
    ctx.drawImage(SPR.player, p.x - 17, p.y - 26);
  }
  // hitbox dot (always shown while focusing; faintly while invuln-blinking)
  if (keys['shift'] || p.invuln > 0) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(currentTick * 0.06);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(p.x, p.y, 1.2, 0, TAU); ctx.fill();
  }
}

function renderShots() {
  for (let i = 0; i < shots.length; i++) {
    const s = shots[i];
    ctx.drawImage(SPR.lance, s.x - 7, s.y - 15);
  }
}