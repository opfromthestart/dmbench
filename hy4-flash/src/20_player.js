// ============================================================================
//  PLAYER - Kagamine Len
// ============================================================================

function updatePlayer() {
  if (player.dead > 0) { player.dead--; return; }

  let dx = 0, dy = 0;
  if (keys['arrowleft'] || keys['a']) dx -= 1;
  if (keys['arrowright'] || keys['d']) dx += 1;
  if (keys['arrowup'] || keys['w']) dy -= 1;
  if (keys['arrowdown'] || keys['s']) dy += 1;
  if (dx && dy) { const k = Math.SQRT1_2; dx *= k; dy *= k; }
  player.focused = !!(keys['shift']);
  const spd = player.focused ? player.focusSpeed : player.speed;
  player.x = clamp(player.x + dx * spd, BX0 + 10, BX1 - 10);
  player.y = clamp(player.y + dy * spd, BY0 + 130, BY1 - 16);

  if (player.invuln > 0) player.invuln--;
  if (player.shootCooldown > 0) player.shootCooldown--;

  if (keys['shoot'] && player.shootCooldown === 0) {
    if (player.focused) {
      shots.push({ x: player.x - 2.5, y: player.y - 12, vx: -0.5, vy: -12.5, r: 3, dmg: 2.7, spr: 'b_bolt' });
      shots.push({ x: player.x + 2.5, y: player.y - 12, vx:  0.5, vy: -12.5, r: 3, dmg: 2.7, spr: 'b_bolt' });
      player.shootCooldown = 5;
    } else {
      shots.push({ x: player.x - 9, y: player.y - 8, vx: -1.1, vy: -11.5, r: 3.4, dmg: 3.1, spr: 'b_star' });
      shots.push({ x: player.x + 9, y: player.y - 8, vx:  1.1, vy: -11.5, r: 3.4, dmg: 3.1, spr: 'b_star' });
      player.shootCooldown = 7;
    }
    sfxShoot();
  }

  if (bombPressed) { bombPressed = false; useBomb(); }
}

function updateShots() {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i];
    s.x += s.vx; s.y += s.vy;
    let gone = s.y < -20 || s.x < -20 || s.x > W + 20;
    if (!gone) {
      if (boss.active && boss.hp > 0 &&
          Math.abs(s.x - boss.x) < boss.r + s.r && Math.abs(s.y - boss.y) < boss.r + s.r) {
        damageBoss(s.dmg, s.x, s.y);
        gone = true;
      } else {
        for (const e of entities) {
          if (e.hp > 0 && Math.abs(s.x - e.x) < e.r * 0.8 + s.r && Math.abs(s.y - e.y) < e.r * 0.8 + s.r) {
            hitEnemy(e, s.dmg, s.x, s.y);
            gone = true;
            break;
          }
        }
      }
    }
    if (gone) shots.splice(i, 1);
  }
}

function damageBoss(dmg, sx, sy) {
  boss.hp -= dmg;
  boss.flash = 3;
  if (rng.next() < 0.35) spark(sx, sy, '#ffe9a8', 2, 1.6, { life: 7, sz: 1.5 });
}

function hitEnemy(e, dmg, sx, sy) {
  e.hp -= dmg;
  e.flash = 3;
  if (rng.next() < 0.4) spark(sx, sy, '#b8fff4', 2, 1.4, { life: 7, sz: 1.4 });
}

function useBomb() {
  if (player.bombs <= 0 || player.dead > 0) return;
  player.bombs--;
  player.invuln = Math.max(player.invuln, 150);
  for (const b of bullets) spark(b.x, b.y, '#fff2c0', 1, 1.3, { life: 9, sz: 1.8 });
  bullets = [];
  for (const e of entities) e.hp -= 42;
  if (boss.active) boss.hp -= 95;
  shockwave(player.x, player.y, 10, 480, '#b8fff4', 30);
  shockwave(player.x, player.y, 10, 340, '#ff9ad2', 24);
  flashScreen = 16;
  addShake(9);
  sfxBomb();
}

function playerHit() {
  if (player.invuln > 0 || player.dead > 0) return;
  player.lives--;
  player.dead = 70;
  player.invuln = 180;
  for (const b of bullets) {
    if ((b.x - player.x)**2 + (b.y - player.y)**2 < 120**2) b.life = 1;
  }
  burst(player.x, player.y, '#ff6aa8');
  flashScreen = 12;
  sfxDeath();
  if (player.lives <= 0) {
    state = 'gameover';
    bigText('GAME OVER', 'Press R to restart', 9999);
  }
}

function checkBulletCollisions() {
  const px = player.x, py = player.y, hr = player.hitbox;
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    const dx = b.x - px, dy = b.y - py;
    const d2 = dx*dx + dy*dy;
    if (d2 < (hr + b.r) ** 2) { playerHit(); return; }
    if (!b.grazed && d2 < 17*17 && player.invuln <= 0) {
      b.grazed = true;
      grazeCount++;
      spark(px + dx*0.5, py + dy*0.5, '#9ffff0', 1, 0.7, { life: 6, sz: 1.2 });
      if (grazeCount % 12 === 0) sfxGraze();
    }
  }
  for (const e of entities) {
    if (e.hp <= 0) continue;
    if ((e.x - px)**2 + (e.y - py)**2 < (e.r * 0.62 + hr) ** 2) { playerHit(); return; }
  }
  if (boss.active && boss.hp > 0 &&
      (boss.x - px)**2 + (boss.y - py)**2 < (boss.r * 0.55 + hr) ** 2) playerHit();
  for (const b of beams) if (beamHitsPlayer(b)) { playerHit(); return; }
}
