
// ============================================================================
//  PLAYER
// ============================================================================
let player = { x: 240, y: 550, r: 3, hitbox: 2.5, speed: 4.5, focusSpeed: 2.0, lives: 3, invuln: 0, shootCooldown: 0 };

function resetPlayer() {
  player.x = 240; player.y = 552;
  player.lives = 5;
  player.invuln = 90;
  player.shootCooldown = 0;
  player.dead = false;
}

function updatePlayer() {
  const foc = !!keys['shift'];
  const sp = foc ? player.focusSpeed : player.speed;
  let dx = 0, dy = 0;
  if (keys['arrowleft'] || keys['a']) dx -= 1;
  if (keys['arrowright'] || keys['d']) dx += 1;
  if (keys['arrowup'] || keys['w']) dy -= 1;
  if (keys['arrowdown'] || keys['s']) dy += 1;
  if (dx && dy) { dx *= 0.7071; dy *= 0.7071; }
  player.x = clamp(player.x + dx * sp, BX0 + 4, BX1 - 4);
  player.y = clamp(player.y + dy * sp, BY0 + 14, BY1 - 6);
  player.moving = !!(dx || dy);

  if (player.invuln > 0) player.invuln--;
  player.shootCooldown--;
  if ((keys['shoot'] || keys['z']) && player.shootCooldown <= 0) {
    player.shootCooldown = 4;
    if (foc) {
      fireShot(player.x - 5, player.y - 16, 0, -12.5, 9);
      fireShot(player.x + 5, player.y - 16, 0, -12.5, 9);
      fireShot(player.x - 11, player.y - 6, 0, -12, 6);
      fireShot(player.x + 11, player.y - 6, 0, -12, 6);
    } else {
      fireShot(player.x - 6, player.y - 16, -0.25, -12.5, 9);
      fireShot(player.x + 6, player.y - 16, 0.25, -12.5, 9);
      fireShot(player.x - 15, player.y - 4, -0.45, -12, 6);
      fireShot(player.x + 15, player.y - 4, 0.45, -12, 6);
    }
    if (currentTick % 3 === 0) {
      fx.push({ x: player.x, y: player.y - 18, vx: 0, vy: -1.4, col: '#ffe9b8', life: 9, max: 9, sz: 2.4, kind: 'dot' });
      sfxShoot();
    }
  }
}

function playerHit() {
  if (player.invuln > 0 || player.dead) return;
  player.lives--;
  player.invuln = 200;
  dissolveBullets();
  shockwave(player.x, player.y, 10, 96, '#ffffff', 22);
  petalsFx(player.x, player.y, 26, 4.4, PINK);
  sfxDeath();
  addShake(16);
  if (player.lives <= 0) {
    player.dead = true;
    state = 'gameover';
    gameoverT = 0;
    if (audioOn) musicSet('dialogue');
  }
}

let shake = 0;
function addShake(v) { shake = Math.min(22, shake + v); }
