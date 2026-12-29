// ===========================================================================
//  PLAYER  --  GUMI and her two orbiting option dolls
//  The hitbox is a real 2.5px circle at her waist, drawn every frame as a
//  bright dot so the player can always see exactly what has to dodge.
// ===========================================================================
const SHOT_PERIOD = 5;

function resetPlayer() {
  player.x = 240; player.y = 556;
  // 4 lives: a hit costs one, GAME OVER offers Z to continue from the wave/shell
  player.lives = 4; player.invuln = 120; player.shootCooldown = 0;
  player.opts = [{ x: 218, y: 556 }, { x: 262, y: 556 }];
  playerFocus = false;
}

function updatePlayer() {
  const k = keys;
  const up = k['arrowup'] || k['w'], down = k['arrowdown'] || k['s'];
  const left = k['arrowleft'] || k['a'], right = k['arrowright'] || k['d'];
  playerFocus = !!k['shift'];

  const sp = playerFocus ? player.focusSpeed : player.speed;
  let dx = (right ? 1 : 0) - (left ? 1 : 0);
  let dy = (down ? 1 : 0) - (up ? 1 : 0);
  if (dx && dy) { dx *= 0.7071; dy *= 0.7071; }
  player.x = clamp(player.x + dx * sp, PLAYER_LEFT, PLAYER_RIGHT);
  player.y = clamp(player.y + dy * sp, PLAYER_TOP, PLAYER_BOT);

  // option dolls trail their slots
  const want = playerFocus ? 12 : 26;
  const oy = playerFocus ? -16 : -6;
  const bob = Math.sin(currentTick * 0.085) * 1.6;
  const slots = [
    { x: player.x - want, y: player.y + oy + bob },
    { x: player.x + want, y: player.y + oy - bob },
  ];
  for (let i = 0; i < 2; i++) {
    const o = player.opts[i];
    o.x += (slots[i].x - o.x) * 0.30;
    o.y += (slots[i].y - o.y) * 0.30;
  }

  if (player.shootCooldown > 0) player.shootCooldown--;
  if (player.invuln > 0) player.invuln--;
  const shooting = keys['shoot'] || keys['z'] || keys[' '] || autoShoot;
  if (shooting && player.shootCooldown <= 0) {
    player.shootCooldown = SHOT_PERIOD;
    fireShot(player.x - 5, player.y - 20, 0, -15, 1, 'needle');
    fireShot(player.x + 5, player.y - 20, 0, -15, 1, 'needle');
    fireShot(player.opts[0].x, player.opts[0].y - 12, playerFocus ? 0 : -0.85, -14, 1, 'bead');
    fireShot(player.opts[1].x, player.opts[1].y - 12, playerFocus ? 0 : 0.85, -14, 1, 'bead');
    sfx('shoot');
  }

  // ---- enemy bullets vs the 2.5px hitbox ---------------------------------
  const hb = player.hitbox;
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    const ddx = b.x - player.x, ddy = b.y - player.y;
    const d2 = ddx * ddx + ddy * ddy;
    const hr = hb + b.r;
    if (d2 < hr * hr) {
      if (player.invuln <= 0 && !godMode) { playerHit(b); return; }
    } else if (!b.grazed && player.invuln <= 0) {
      const gr = hr + 15;
      if (d2 < gr * gr) {
        b.grazed = true;
        grazeCount++; graze = grazeCount; score += 120;
        addSpark(b.x, b.y, 0, 0, PAL.cyan, 8);
        sfx('graze', { k: grazeCount & 7 });
      }
    }
  }
}

function playerHit(src) {
  lastHitType = src ? src.t : '?';
  lastHitAt = src ? (Math.round(src.age) + 't@' + Math.round(src.x) + ',' + Math.round(src.y)) : '';
  player.lives--;
  deathCount++;
  player.invuln = 210;
  hitFlash = 16; screenShake = 18;
  addRing(player.x, player.y, 8, 150, 26, PAL.cyan);
  burst(player.x, player.y, PAL.cyan, 14, 3.4, 32);
  sfx('hurt');
  // the shockwave absorbs the bullets around her, so a hit does not snowball
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    const dx = b.x - player.x, dy = b.y - player.y;
    if (dx * dx + dy * dy < 150 * 150) {
      addSpark(b.x, b.y, -dx * 0.03, -dy * 0.03, PAL.cyan, 14);
      removeBullet(i);
    }
  }
  if (player.lives <= 0) { deathClock = 56; }
}

function renderPlayer(g) {
  const blink = player.invuln > 0 && ((currentTick >> 2) & 1) === 0;
  if (!blink) {
    // thruster flame under her
    const f = 3 + Math.round(Math.sin(currentTick * 0.5) * 1.5 + 1.5);
    g.fillStyle = css(PAL.cyan, 0.85);
    g.fillRect(Math.round(player.x) - 2, Math.round(player.y) + 20, 4, f);
    g.fillStyle = css(PAL.white, 0.9);
    g.fillRect(Math.round(player.x) - 1, Math.round(player.y) + 20, 2, Math.max(1, f - 2));
    drawSpr(g, 'opt', player.opts[0].x, player.opts[0].y, 0.92);
    drawSpr(g, 'opt', player.opts[1].x, player.opts[1].y, 0.92);
    // the sprite sits a few pixels above the collision point so the reticle
    // lands on her coat, not on her face
    drawSpr(g, 'gumi', player.x, player.y - 5, playerFocus ? 1 : 0.96);
  }
}

// drawn after the bullets so nothing can ever hide the hitbox
function renderPlayerHitbox(g) {
  const x = Math.round(player.x), y = Math.round(player.y);
  // a tight dark seat so the reticle reads on the white coat and on bright
  // bullet clusters, then the 3x3 white core = the 2.5px collision circle
  g.fillStyle = css(PAL.ink, 0.92);
  g.fillRect(x - 2, y - 2, 5, 5);
  g.fillStyle = '#ffffff';
  g.fillRect(x - 1, y - 1, 3, 3);
  g.fillStyle = css(PAL.cyan, 0.95);
  g.fillRect(x - 1, y, 1, 1); g.fillRect(x + 1, y, 1, 1);
  g.fillRect(x, y - 1, 1, 1); g.fillRect(x, y + 1, 1, 1);
  if (playerFocus) {
    // rotating focus ring: 8 pips at r = 13
    const a0 = currentTick * 0.06;
    g.fillStyle = css(PAL.cyan, 0.85);
    for (let i = 0; i < 8; i++) {
      const a = a0 + i * TAU / 8;
      g.fillRect(Math.round(x + Math.cos(a) * 13) - 1, Math.round(y + Math.sin(a) * 13) - 1, 2, 2);
    }
    g.fillStyle = css(PAL.pinkL, 0.5);
    for (let i = 0; i < 4; i++) {
      const a = -a0 + i * TAU / 4 + 0.4;
      g.fillRect(Math.round(x + Math.cos(a) * 18), Math.round(y + Math.sin(a) * 18), 1, 1);
    }
  }
  if (player.invuln > 0) {
    const k = player.invuln / 210;
    const pulse = Math.sin(currentTick * 0.4);
    g.fillStyle = css(PAL.cyan, 0.3 + 0.3 * pulse * pulse);
    for (let i = 0; i < 12; i++) {
      const a = currentTick * 0.05 + i * TAU / 12;
      const r = 16 + (1 - k) * 10;
      g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 1, 1);
    }
  }
}
