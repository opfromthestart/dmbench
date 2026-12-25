// ============================================================================
//  LAGTRAIN — player, bombing, damage, run lifecycle
// ============================================================================
function initPlayer() {
  player.x = 240; player.y = 550;
  player.r = 3; player.hitbox = 2.5;
  player.speed = 4.5; player.focusSpeed = 2.0;
  player.lives = 3;
  player.invuln = 90;
  player.shootCooldown = 0;
  player.bombs = 3;
  player.bombCd = 0;
  player.focus = false;
  player.alive = true;
  player.deathT = 0;
  player.animT = 0;
  player.hitFlash = 0;
}

function resetWorld() {
  entities = [];
  bullets = [];
  pShots = [];
  particles = [];
  floaters = [];
  trainWarns = [];
  bulletSeq = 0; enemySeq = 0;
  G.wave = 0; G.waveT = 0;
  G.bossAtk = 0; G.bossT = 0;
  G.declareT = 0; G.declareTotal = 0; G.declareInfo = null;
  G.attacksCleared = 0; G.attacksCaptured = 0;
  G.score = 0; G.graze = 0; G.deaths = 0; G.bombsUsed = 0;
  G.hitFlash = 0; G.bombFlash = 0; G.shake = 0;
  G.clearT = 0; G.overT = 0;
  G.waveEvents = null;
  boss = { x: 240, y: 120, r: 24, hp: 0, maxHp: 0, phase: 0, timer: 0, active: false,
           invuln: 0, hitFlash: 0, visible: false, bob: 0, attackKey: '' };
  stageTime = 0;
  currentAttackName = 'Stage Start';
  dialogueState = { active: false, lineIndex: 0, timer: 0, lines: [] };
  initPlayer();
  // deterministic run start: every run uses the same gameplay PRNG stream
  rng.state = SEED;
  G.runTicks = 0;
}

function startRun() {
  resetWorld();
  G.practice = false;
  G.mode = 'stage';
  initStage();
  audioSetMode('stage');
  sfx('select');
}

function updatePlayer() {
  const left = keys['arrowleft'] || keys['a'];
  const right = keys['arrowright'] || keys['d'];
  const up = keys['arrowup'] || keys['w'];
  const down = keys['arrowdown'] || keys['s'];
  player.focus = !!keys['shift'];
  let mx = (right ? 1 : 0) - (left ? 1 : 0);
  let my = (down ? 1 : 0) - (up ? 1 : 0);
  if (mx && my) { mx *= 0.70710678; my *= 0.70710678; }
  const spd = player.focus ? player.focusSpeed : player.speed;
  player.x = clamp(player.x + mx * spd, 10, W - 10);
  player.y = clamp(player.y + my * spd, 18, H - 16);
  player.animT++;
  if (player.invuln > 0) player.invuln--;
  if (player.bombCd > 0) player.bombCd--;
  if (player.hitFlash > 0) player.hitFlash--;

  // bomb (X) — edge triggered
  if ((keys['x'] && !G.prevX) || press['x']) useBomb();
  G.prevX = !!keys['x'];

  // focused shot fires four converging shots; unfocused fires a wide spread
  const wantShoot = keys['shoot'] || keys['z'] || keys[' '] || press['z'] || press[' '];
  if (player.shootCooldown > 0) player.shootCooldown--;
  if (wantShoot && player.shootCooldown <= 0) {
    player.shootCooldown = 3;
    if (player.focus) {
      shootPlayerShot(player.x - 4, player.y - 10, 0, -12.5);
      shootPlayerShot(player.x - 9, player.y - 8, 0, -12.5);
      shootPlayerShot(player.x + 4, player.y - 10, 0, -12.5);
      shootPlayerShot(player.x + 9, player.y - 8, 0, -12.5);
    } else {
      shootPlayerShot(player.x - 3, player.y - 10, 0, -12.5);
      shootPlayerShot(player.x + 3, player.y - 10, 0, -12.5);
      shootPlayerShot(player.x - 8, player.y - 8, -2.1, -12.0);
      shootPlayerShot(player.x + 8, player.y - 8, 2.1, -12.0);
    }
    sfx('shot');
  }
}

function useBomb() {
  if (G.mode !== 'stage' && G.mode !== 'boss') return;
  if (player.bombs <= 0 || player.bombCd > 0) return;
  player.bombs--; G.bombsUsed++;
  player.bombCd = 110;
  player.invuln = Math.max(player.invuln, 120);
  G.bombFlash = 30; G.shake = 16;
  sfx('bomb');
  addRing(player.x, player.y, COL.warm, 28, 7.5, 3, 34);
  addRing(player.x, player.y, COL.cream, 18, 5.0, 2, 30);
  clearBullets(true);
  // bomb hurts every enemy and the boss
  for (const e of entities) {
    if (e.dead) continue;
    damageEnemy(e, 70);
  }
  if (G.mode === 'boss' && boss.active && G.declareT <= 0) damageBoss(110, boss.x, boss.y);
  addFloater(player.x, player.y - 28, 'BOMB!', COL.warm, 36);
}

function hitPlayer() {
  if (player.invuln > 0 || player.alive === false) return;
  if (G.mode !== 'stage' && G.mode !== 'boss') return;
  if (G.simGod) return;
  player.lives--;
  G.deaths++;
  G.hitFlash = 26;
  G.shake = 14;
  player.invuln = 160;
  sfx('death');
  addBurst(player.x, player.y, COL.red, 22, 3.2, 3, 30);
  addBurst(player.x, player.y, COL.cream, 12, 2.4, 2, 24);
  addRing(player.x, player.y, COL.pink, 18, 4.2, 2, 24);
  clearBullets(false);
  if (player.lives <= 0) {
    player.lives = 0;
    player.alive = false;
    G.mode = 'gameover';
    G.overT = 0;
    audioSetMode('over');
  } else {
    addFloater(player.x, player.y - 26, 'MISS', COL.red, 50);
  }
}

// --- enemy damage bookkeeping ---
const ENEMY_COLOR = {
  pigeon: COL.pale, passenger: COL.rain, semaphore: COL.amber, clock: COL.warm,
  luggage: COL.rust, gate: COL.pink, cloud: COL.mist, crane: COL.cream, teto: COL.red,
};
function damageEnemy(e, dmg) {
  if (e.dead || e.invuln) return;
  e.hp -= dmg;
  e.hitFlash = 3;
  if (e.hp <= 0) killEnemy(e);
  else if (e.hp < e.maxHp * 0.25 && !e.smoke) { e.smoke = true; addBurst(e.x, e.y, COL.mist, 4, 1.2, 2, 16); }
}
function killEnemy(e) {
  if (e.dead) return;
  e.dead = true;
  const c = ENEMY_COLOR[e.kind] || COL.warm;
  addBurst(e.x, e.y, c, 16, 2.8, 3, 26);
  addBurst(e.x, e.y, COL.cream, 8, 1.8, 2, 20);
  addRing(e.x, e.y, c, 12, 2.4, 2, 18);
  const pts = e.score || 150;
  G.score += pts;
  addFloater(e.x, e.y - 10, '+' + pts, c, 36);
  sfx('kill');
}
