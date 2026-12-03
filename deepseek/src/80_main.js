
// ============================================================================
//  STATE MACHINE / UPDATE / RENDER / LOOP
// ============================================================================
let state = 'loading';
let stageTime = 0;
let currentAttackName = 'Stage Start';
let gameoverT = 0;

function collide() {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i];
    let hit = false;
    for (const e of enemies) {
      const dx = s.x - e.x, dy = s.y - e.y;
      const rr = e.r * 0.9;
      if (dx * dx + dy * dy < rr * rr) { hitEnemy(e, s.dmg, s.x, s.y); hit = true; break; }
    }
    if (!hit && boss.active && boss.t > INTRO) {
      const dx = s.x - boss.x, dy = s.y - boss.y;
      const rr = boss.hitR || 44;
      if (dx * dx + dy * dy < rr * rr) { bossHit(s.dmg, s.x, s.y); hit = true; }
    }
    if (hit) shots.splice(i, 1);
  }

  if (player.invuln > 0 || player.dead) return;
  for (const b of bullets) {
    const dx = b.x - player.x, dy = b.y - player.y;
    const rr = b.r * 0.72 + player.hitbox;
    if (dx * dx + dy * dy < rr * rr) { playerHit(); return; }
  }
  if (boss.active) {
    const dx = boss.x - player.x, dy = (boss.y + 6) - player.y;
    const rr = 20 + player.hitbox;
    if (dx * dx + dy * dy < rr * rr) playerHit();
  }
}

function resetGame() {
  resetRng();
  currentTick = 0;
  stageTime = 0;
  isPaused = false;
  bullets.length = 0;
  shots.length = 0;
  fx.length = 0;
  enemies.length = 0;
  birds = [];
  resetPlayer();
  boss.active = false;
  boss.t = 0; boss.phase = 0; boss.hp = 0; boss.timer = 0;
  boss.x = 240; boss.y = 120;
  boss.spell = false;
  waveIndex = -1;
  waveName = '';
  banner = null;
  cardBanner = null;
  dialogueState.active = false;
  dialogueState.lineIndex = 0;
  dialogueState.timer = 0;
  dialogueState.held = false;
  shake = 0;
  gameoverT = 0;
  currentAttackName = 'Stage Start';
  state = 'stage';
  initDecor();
  if (audioOn) musicSet('stage');
}

function stageClear() {
  state = 'clear';
  gameoverT = 0;
  dissolveBullets();
  petalsFx(boss.x, boss.y, 60, 7);
  shockwave(boss.x, boss.y, 30, 260, '#f6d79a', 50);
  addShake(18);
  sfxSpell();
  musicSet('dialogue');
}

// ---------------------------------------------------------------- UPDATE
function update() {
  if (!imagesReady || state === 'loading') return;

  if (isPaused) return;

  if (dialogueState.active) {
    updateDialogue();
    return;
  }

  if (state === 'gameover' || state === 'clear') {
    gameoverT++;
    updateFx();
    updateDecor();
    updateBanner();
    if (shake > 0) shake *= 0.9;
    if (keys['r']) resetGame();
    return;
  }

  if (keys['r']) { resetGame(); return; }

  currentTick++;
  stageTime++;

  updatePlayer();
  if (state === 'stage') updateStage();
  else if (state === 'boss') updateBoss();
  updateEnemies();
  updateBullets();
  updateShots();
  updateDecor();
  updateFx();
  updateBanner();
  collide();

  if (shake > 0) shake *= 0.87;
}

// ---------------------------------------------------------------- RENDER
function render() {
  if (!imagesReady) { drawLoading(); return; }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true;

  ctx.save();
  if (shake > 0.4) {
    ctx.translate(Math.sin(currentTick * 1.73) * shake * 0.34, Math.cos(currentTick * 2.31) * shake * 0.34);
  }
  drawBackground();
  drawEnemies();
  drawShots();
  if (boss.active) drawBoss();
  drawPlayerBody();
  drawBullets();
  drawHitbox();
  drawFx();
  ctx.restore();

  if (state !== 'loading') drawHud();
  drawWaveBanner();
  drawCardBanner();
  if (state === 'stage' && !dialogueState.active) drawTitle();
  if (dialogueState.active) drawDialogue();
  if (isPaused) drawPause();
  if (state === 'gameover') drawGameOver();
  if (state === 'clear') drawClear();
}

// --- CORE LOOP (DO NOT MODIFY) ---
function loop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const delta = timestamp - lastTime;
  lastTime = timestamp;
  accumulator += delta;

  while (accumulator >= TICK_MS) {
    update();
    accumulator -= TICK_MS;
  }

  render();
  requestAnimationFrame(loop);
}

loadAssets();
resetGame();
requestAnimationFrame(loop);
